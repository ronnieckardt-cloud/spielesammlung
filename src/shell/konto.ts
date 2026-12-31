import {
  ausgangErledigt,
  ausgangLesen,
  eigenenServerwertMerken,
  sitzungLesen,
  sitzungSchreiben,
} from './speicher';
import type { GespeicherteSitzung } from './speicher';
import * as server from './server';

/**
 * Die Klammer zwischen Speicher und Server.
 *
 * `server.ts` kennt nur HTTP und fasst nichts Bleibendes an, `speicher.ts`
 * kennt nur `localStorage` und nichts vom Netz. Hier kommt beides zusammen:
 * Sitzung halten, erneuern, Ergebnisse nachreichen.
 *
 * **Grundsatz: `localStorage` ist die maßgebliche Quelle, der Server ist ein
 * Spiegel.** Kein Spielablauf wartet je auf das Netz. Wer nicht angemeldet
 * ist, bekommt genau die App von vorher.
 */

export type Konto = { name: string; benutzerId: string };

let sitzung: GespeicherteSitzung | null = null;
const horcher = new Set<(konto: Konto | null) => void>();

function melden(): void {
  const konto = sitzung ? { name: sitzung.name, benutzerId: sitzung.benutzerId } : null;
  for (const h of horcher) h(konto);
}

/** Beim Start einmal aufrufen. */
export function kontoLaden(): Konto | null {
  sitzung = sitzungLesen();
  return sitzung ? { name: sitzung.name, benutzerId: sitzung.benutzerId } : null;
}

export function kontoBeobachten(rueckruf: (konto: Konto | null) => void): () => void {
  horcher.add(rueckruf);
  return () => {
    horcher.delete(rueckruf);
  };
}

export function angemeldet(): boolean {
  return sitzung !== null;
}

function uebernehmen(neu: GespeicherteSitzung | null): void {
  sitzung = neu;
  sitzungSchreiben(neu);
  melden();
}

/**
 * Gibt ein gültiges Zugriffsmerkmal zurück, oder null.
 *
 * Erneuert selbst, wenn es abgelaufen ist. Wird die Erneuerung abgelehnt,
 * wird still abgemeldet und die **lokalen Daten bleiben unangetastet** —
 * ein Kind soll nie vor einer Meldung stehen, die es nicht auflösen kann.
 */
let erneuerung: Promise<GespeicherteSitzung | null> | null = null;
async function gueltigeSitzung(): Promise<GespeicherteSitzung | null> {
  if (!sitzung) return null;
  if (sitzung.laeuftAb > Date.now()) return sitzung;

  // Zwei gleichzeitige Erneuerungen würden sich gegenseitig ungültig machen: Der Server nimmt jedes Merkmal nur einmal.
  erneuerung ??= server.erneuern(sitzung).finally(() => { erneuerung = null; });
  try {
    const erneuert = await erneuerung;
    if (erneuert !== sitzung) uebernehmen(erneuert);
    return erneuert;
  } catch {
    // Kein Netz oder Server gestört: angemeldet bleiben, später wieder.
    return null;
  }
}

/**
 * Ein neues Passwort setzen und sich damit gleich anmelden.
 *
 * Der zweite Schritt ist wichtig: Wer sein Passwort vergessen hat, will
 * spielen, nicht Formulare ausfüllen. Nach dem Setzen ist er drin.
 *
 * Schlägt ausgerechnet die Anmeldung danach fehl, gilt dieselbe Regel wie
 * beim Registrieren — es braucht einen eigenen Satz, sonst rätselt man,
 * warum das neue Passwort angeblich nicht stimmt.
 */
export async function passwortNeuSetzen(
  name: string,
  code: string,
  passwort: string,
): Promise<void> {
  await server.passwortNeuSetzen(name, code, passwort);
  try {
    await anmelden(name, passwort);
  } catch {
    throw new Error(
      `Das neue Passwort steht, ${name}! Die Anmeldung hat nur gerade nicht geklappt. ` +
        'Tipp unten auf „Ich habe schon ein Konto" und melde dich damit an.',
    );
  }
}

export async function registrieren(name: string, passwort: string, code: string): Promise<void> {
  await server.registrieren(name, passwort, code);
  try {
    await anmelden(name, passwort);
  } catch {
    // Heikelster Moment der ganzen Anmeldung: Das Konto **existiert** jetzt,
    // nur die Anmeldung danach ging schief. Ohne eigenen Hinweis stünde da
    // „hat nicht geklappt", der zweite Versuch liefe wieder auf
    // „Diesen Namen hat schon jemand" — und das Kind wäre ratlos.
    throw new Error(
      `Dein Konto ist fertig, ${name}! Die Anmeldung hat nur gerade nicht geklappt. ` +
        'Tipp unten auf „Ich habe schon ein Konto" und melde dich an.',
    );
  }
}

export async function anmelden(name: string, passwort: string): Promise<Konto> {
  const neu = await server.anmelden(name, passwort);
  uebernehmen(neu);
  // Was offline aufgelaufen ist, geht direkt mit hoch.
  void abgleichen();
  return { name: neu.name, benutzerId: neu.benutzerId };
}

export function abmelden(): void {
  uebernehmen(null);
}

/**
 * Schickt alles ab, was in der Warteschlange liegt.
 *
 * Läuft still: Fehler werden geschluckt, der Eintrag bleibt dann einfach für
 * den nächsten Versuch liegen. Weil jeder Eintrag einen eigenen Schlüssel
 * hat und der Server darauf eine Eindeutigkeitsregel, ist ein zweiter
 * Versuch völlig ungefährlich.
 */
let laeuft = false;
export async function abgleichen(): Promise<void> {
  // Die Sperre **vor** dem ersten `await` setzen. Dahinter wäre sie
  // wirkungslos: Start, Netzrückkehr und Rundenende können in derselben
  // Millisekunde auslösen, und beide Läufe kämen an der Prüfung vorbei.
  if (laeuft) return;
  laeuft = true;
  try {
    const gueltig = await gueltigeSitzung();
    if (!gueltig) return;

    for (const eintrag of ausgangLesen()) {
      try {
        const ergebnis = await server.ergebnisMelden(gueltig, eintrag);
        ausgangErledigt(eintrag.schluessel);
        if (ergebnis) eigenenServerwertMerken(eintrag.spiel, ergebnis.bestwert);
      } catch (e) {
        // Lehnt der Server genau diesen Eintrag ab (etwa ein Spiel, das er noch nicht kennt), dürfen die übrigen
        // trotzdem hoch. Ohne diese Unterscheidung hielte ein einziger Eintrag die ganze Schlange auf.
        if (e instanceof server.ServerFehler) continue;
        // Netz weg — beim nächsten Mal wieder.
        break;
      }
    }
  } finally {
    laeuft = false;
  }
}

/**
 * Meldet **eine bestimmte** Runde und gibt ihren Platz zurück.
 *
 * Wird direkt am Rundenende gerufen, damit der Dialog „Platz 3 von 8"
 * zeigen kann. Der Schlüssel kommt aus `ergebnisEintragen` — „irgendein
 * Eintrag dieses Spiels" wäre falsch, wenn in der Schlange noch eine ältere
 * Runde liegt, die offline aufgelaufen ist.
 *
 * Klappt es nicht, bleibt der Eintrag in der Warteschlange und der Dialog
 * zeigt eben keinen Platz — mehr passiert nicht.
 */
export async function ergebnisMelden(
  schluessel: string,
): Promise<{ platz: number; teilnehmer: number } | null> {
  const gueltig = await gueltigeSitzung();
  if (!gueltig) return null;

  const eintrag = ausgangLesen().find((e) => e.schluessel === schluessel);
  if (!eintrag) return null;

  try {
    const ergebnis = await server.ergebnisMelden(gueltig, eintrag);
    ausgangErledigt(eintrag.schluessel);
    // Was sonst noch liegen geblieben ist, geht gleich mit hoch — jetzt ist
    // erwiesenermaßen Netz da.
    void abgleichen();
    if (ergebnis) {
      eigenenServerwertMerken(eintrag.spiel, ergebnis.bestwert);
      return { platz: ergebnis.platz, teilnehmer: ergebnis.teilnehmer };
    }
  } catch {
    /* bleibt in der Warteschlange */
  }
  return null;
}

// ---------------------------------------------------------------------
// Duelle
// ---------------------------------------------------------------------

export type Duell = server.Duell;

/**
 * Duelle laufen bewusst **nicht** über die Ausgangsschlange.
 *
 * Ein Duellergebnis ohne Netz nachzureichen klingt erst gut, wäre aber
 * heikel: Der Gegner sähe tagelang „hat noch nicht gespielt", obwohl längst
 * gespielt wurde. Ein Duell braucht deshalb im Moment des Meldens Netz —
 * und wenn keins da ist, sagt die App das offen, statt so zu tun als ob.
 * Die normale Bestenliste dagegen ist weiterhin voll offline-fähig.
 */
export async function duelleHolen(): Promise<Duell[] | null> {
  const gueltig = await gueltigeSitzung();
  if (!gueltig) return null;
  try {
    return await server.duelleHolen(gueltig);
  } catch {
    return null;
  }
}

export async function duellStarten(spiel: string, gegnerName: string): Promise<Duell> {
  const gueltig = await gueltigeSitzung();
  if (!gueltig) throw new Error('Dafür musst du angemeldet sein.');
  return await server.duellStarten(gueltig, spiel, gegnerName);
}

export async function duellMelden(duellId: string, punkte: number): Promise<Duell | null> {
  const gueltig = await gueltigeSitzung();
  if (!gueltig) return null;
  try {
    return await server.duellMelden(gueltig, duellId, punkte);
  } catch {
    return null;
  }
}

export async function spielerNamenHolen(): Promise<string[]> {
  const gueltig = await gueltigeSitzung();
  if (!gueltig) return [];
  try {
    return await server.spielerNamenHolen(gueltig);
  } catch {
    return [];
  }
}

export type Bestenlisten = {
  gesamt: server.Gesamteintrag[];
  spitze: server.Spitzeneintrag[];
  eigene: server.EigenerPlatz[];
};

/**
 * Alles, was die Bestenlisten-Seite braucht — in **drei** Anfragen
 * nebeneinander statt in sechzehn hintereinander.
 *
 * Gibt `null` zurück, wenn niemand angemeldet ist oder das Netz nicht
 * mitspielt. Die Seite zeigt dann den zuletzt geholten Stand.
 */
export async function bestenlistenHolen(): Promise<Bestenlisten | null> {
  const gueltig = await gueltigeSitzung();
  if (!gueltig) return null;
  try {
    const [gesamt, spitze, eigene] = await Promise.all([
      server.gesamtwertungHolen(gueltig),
      server.spitzenreiterHolen(gueltig),
      server.eigenePlaetzeHolen(gueltig),
    ]);
    return { gesamt, spitze, eigene };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------
// Spielstände im Konto
// ---------------------------------------------------------------------

export const kontoJetzt = (): Konto | null => (sitzung ? { name: sitzung.name, benutzerId: sitzung.benutzerId } : null);
/** Wirft, wenn das Netz fehlt: Wer das ruft, muss „noch nicht gesichert“ von „es gibt keinen“ unterscheiden können. */
async function sitzungOderFehler(): Promise<GespeicherteSitzung> { const q = await gueltigeSitzung(); if (!q) throw new Error('Nicht erreichbar'); return q; }
export const spielstandHolen = async (spiel: string) => server.spielstandHolen(await sitzungOderFehler(), spiel);
export const spielstandSichern = async (spiel: string, stand: unknown, fassung: number | null, vorher = false) => server.spielstandSichern(await sitzungOderFehler(), spiel, stand, fassung, vorher);
export const spielstandVerlauf = async (spiel: string) => server.spielstandVerlauf(await sitzungOderFehler(), spiel);

// ---------------------------------------------------------------------
// LEAP CITY: Verstecken gegen Freunde
// ---------------------------------------------------------------------

export type { VersteckLage, VersteckOrt, VersteckSuche, FremdesVersteck } from './server';
/** Wie beim Duell braucht es hier in diesem Moment Netz. Fehlt es, kommt ein Fehler mit einem Satz für die Anzeige. */
async function mitSitzung<T>(tun: (s: server.Sitzung) => Promise<T>): Promise<T> {
  const s = await gueltigeSitzung();
  if (!s) throw new Error('Dafür musst du angemeldet sein.');
  try { return await tun(s); } catch (f) { throw f instanceof server.ServerFehler ? f : new Error('Gerade ist kein Netz da. Versuch es gleich noch einmal.'); }
}
export const versteckLage = () => mitSitzung(server.versteckLage);
export const versteckNeues = () => mitSitzung(server.versteckNeues);
export const versteckSuchen = (id: string) => mitSitzung((s) => server.versteckSuchen(s, id));
export const versteckMelden = (id: string, gefunden: boolean, sekunden: number) => mitSitzung((s) => server.versteckMelden(s, id, gefunden, sekunden));
export const versteckLegen = (o: server.VersteckOrt) => mitSitzung((s) => server.versteckLegen(s, o));

export const onlineMelden = async (o: server.Ort | null) => server.onlineMelden(await sitzungOderFehler(), o);

// ---------------------------------------------------------------------
// LEAP CITY: Freunde live sehen und Rennen gegeneinander
// ---------------------------------------------------------------------

export type { RennAnfrage, RennLage, MeinRennen } from './server';
/** Für die dauernde Leitung. Ohne Anmeldung oder Netz gibt es keine. */
export const leitungsMerkmal = async (): Promise<string | null> => (await gueltigeSitzung())?.zugriffsmerkmal ?? null;
export const rennenNeues = () => mitSitzung(server.rennenNeues);
export const rennenFordern = (name: string, strecke: string, einsatz: number) => mitSitzung((s) => server.rennenFordern(s, name, strecke, einsatz));
export const rennenAntworten = (id: string, ja: boolean) => mitSitzung((s) => server.rennenAntworten(s, id, ja));
export const rennenMelden = (id: string, zeit: number | null) => mitSitzung((s) => server.rennenMelden(s, id, zeit));

// ---------------------------------------------------------------------
// Goldhafen: Inseln besuchen, Waren schicken und tauschen, sich verbünden
// ---------------------------------------------------------------------

export const hafenLage = () => mitSitzung(server.hafenLage);
export const hafenPost = () => mitSitzung(server.hafenPost);
export const hafenBesuch = (name: string) => mitSitzung((s) => server.hafenBesuch(s, name));
export const hafenSchicken = (name: string, ware: string, menge: number, will: string | null = null, willMenge: number | null = null) => mitSitzung((s) => server.hafenSchicken(s, name, ware, menge, will, willMenge));
export const hafenAntworten = (id: string, ja: boolean) => mitSitzung((s) => server.hafenAntworten(s, id, ja));
export const hafenBund = (name: string, ja: boolean) => mitSitzung((s) => server.hafenBund(s, name, ja));
export const hafenFehde = () => mitSitzung(server.hafenFehde);
export const hafenAngriff = (name: string, insel: number) => mitSitzung((s) => server.hafenAngriff(s, name, insel));
export const hafenAusgang = (id: string, q: server.HafenAusgang) => mitSitzung((s) => server.hafenAusgang(s, id, q));
export const hafenBefreit = (insel: number) => mitSitzung((s) => server.hafenBefreit(s, insel));
export const hafenAbzug = (name: string, insel: number) => mitSitzung((s) => server.hafenAbzug(s, name, insel));
