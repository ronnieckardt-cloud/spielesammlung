import type { Einstellungen } from '../core/types';
import { fortschrittBereinigen, type Fortschritt } from './fortschritt';
import { avatarBereinigen, type AvatarKonfig } from './avatar';

/**
 * Der einzige Ort im Projekt, der localStorage anfassen darf.
 *
 * Spiele bekommen ihre Punkte über onScore/onGameOver zurückgemeldet und
 * wissen nichts von Speicherung. Später kann hier zusätzlich eine
 * geräteübergreifende Bestenliste andocken, ohne dass ein Spiel sich ändert.
 */

const PRAEFIX = 'spielesammlung:';
const EINTRAEGE_PRO_SPIEL = 5;

export type Eintrag = { punkte: number; datum: string };

function lesen<T>(schluessel: string, standard: T): T {
  try {
    const roh = localStorage.getItem(PRAEFIX + schluessel);
    return roh === null ? standard : (JSON.parse(roh) as T);
  } catch {
    // Privater Modus oder voller Speicher — dann eben ohne.
    return standard;
  }
}

function schreiben(schluessel: string, wert: unknown): void {
  try {
    localStorage.setItem(PRAEFIX + schluessel, JSON.stringify(wert));
  } catch {
    /* absichtlich still */
  }
}

export function bestenlisteLesen(spielId: string): Eintrag[] {
  const liste = lesen<Eintrag[]>(`beste:${spielId}`, []);
  return Array.isArray(liste) ? liste : [];
}

/**
 * Die beste je erreichte Punktzahl.
 *
 * Seit es Konten gibt, ist das das Maximum aus dem, was auf **diesem** Gerät
 * liegt, und dem, was der Server für dieses Konto kennt. Die Bedeutung
 * ändert sich damit (Bestwert über alle Geräte statt nur über dieses), die
 * Signatur nicht — für Block Bursts Startbildschirm bleibt alles wie es
 * war, die Zahl wird nur richtiger.
 */
export function bestwert(spielId: string): number {
  const oertlich = bestenlisteLesen(spielId)[0]?.punkte ?? 0;
  const vomServer = lesen<Record<string, number>>(EIGENE_SERVERWERTE, {})[spielId] ?? 0;
  return Math.max(oertlich, vomServer);
}

/**
 * Trägt ein Ergebnis ein und gibt die neue Liste zurück.
 *
 * Schreibt zusätzlich in die **Ausgangsschlange**. Das ist der Kern des
 * Offline-Versprechens: Die Runde ist sofort gespeichert, ob mit Netz oder
 * ohne, und der Absender räumt die Schlange später ab. Kein Spielablauf
 * wartet je auf den Server.
 *
 * Der mitgegebene `schluessel` ist der Ausgangs-Schlüssel **genau dieser**
 * Runde. Der Rahmen braucht ihn, um am Rundenende den Platz für sie zu
 * erfragen — „irgendein Eintrag dieses Spiels aus der Schlange" wäre falsch,
 * wenn dort noch eine ältere Runde liegt, die offline aufgelaufen ist.
 */
export function ergebnisEintragen(
  spielId: string,
  punkte: number,
): { liste: Eintrag[]; schluessel: string } {
  const datum = new Date().toISOString();
  const liste = [...bestenlisteLesen(spielId), { punkte, datum }]
    .sort((a, b) => b.punkte - a.punkte)
    .slice(0, EINTRAEGE_PRO_SPIEL);
  schreiben(`beste:${spielId}`, liste);
  const schluessel = neuerSchluessel();
  ausgangAnhaengen({ spiel: spielId, punkte, gespieltAm: datum, schluessel });
  return { liste, schluessel };
}

// ---------------------------------------------------------------------
// Anmeldung
// ---------------------------------------------------------------------

const SITZUNG = 'sitzung';
const AUSGANG = 'ausgang';
const EIGENE_SERVERWERTE = 'serverbestwerte';
const SERVERLISTE = 'serverliste';

/** Was von der Anmeldung übrig bleibt, wenn die App geschlossen wird. */
export type GespeicherteSitzung = {
  zugriffsmerkmal: string;
  erneuerungsmerkmal: string;
  laeuftAb: number;
  benutzerId: string;
  name: string;
};

export function sitzungLesen(): GespeicherteSitzung | null {
  const s = lesen<GespeicherteSitzung | null>(SITZUNG, null);
  return s && typeof s.erneuerungsmerkmal === 'string' ? s : null;
}

export function sitzungSchreiben(sitzung: GespeicherteSitzung | null): void {
  if (sitzung) schreiben(SITZUNG, sitzung);
  else {
    try {
      localStorage.removeItem(PRAEFIX + SITZUNG);
    } catch {
      /* absichtlich still */
    }
  }
}

// ---------------------------------------------------------------------
// Ausgangsschlange
// ---------------------------------------------------------------------

/** Eine Runde, die noch zum Server soll. */
export type AusgangsEintrag = {
  spiel: string;
  punkte: number;
  gespieltAm: string;
  /**
   * Eindeutig je Runde und Gerät. Der Server hat darauf eine
   * Eindeutigkeitsregel — dadurch ist ein Wiederholungsversuch völlig
   * ungefährlich, egal wie oft der Absender es probiert.
   */
  schluessel: string;
};

/** Mehr als das hebt niemand auf — sonst wächst die Schlange endlos. */
const AUSGANG_MAX = 200;

function neuerSchluessel(): string {
  // `crypto.randomUUID` gibt es in allen Zielbrowsern; der Rückfall ist nur
  // für sehr alte Umgebungen und muss nicht schön sein.
  return typeof crypto?.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

export function ausgangLesen(): AusgangsEintrag[] {
  const liste = lesen<AusgangsEintrag[]>(AUSGANG, []);
  return Array.isArray(liste) ? liste : [];
}

function ausgangAnhaengen(eintrag: AusgangsEintrag): void {
  // Ältesten zuerst verwerfen: Eine alte Runde zu verlieren tut weniger weh
  // als die gerade gespielte.
  schreiben(AUSGANG, [...ausgangLesen(), eintrag].slice(-AUSGANG_MAX));
}

export function ausgangErledigt(schluessel: string): void {
  schreiben(
    AUSGANG,
    ausgangLesen().filter((e) => e.schluessel !== schluessel),
  );
}

// ---------------------------------------------------------------------
// Was vom Server kam
// ---------------------------------------------------------------------

/** Merkt sich den eigenen Bestwert je Spiel, damit `bestwert` ihn kennt. */
export function eigenenServerwertMerken(spielId: string, punkte: number): void {
  const alle = lesen<Record<string, number>>(EIGENE_SERVERWERTE, {});
  if ((alle[spielId] ?? 0) >= punkte) return;
  schreiben(EIGENE_SERVERWERTE, { ...alle, [spielId]: punkte });
}

/**
 * Die zuletzt geholte Bestenliste, mit Zeitstempel.
 *
 * Damit steht offline „Stand: gestern 18:04" da statt eines hängenden
 * Ladekreisels. Es ist immer etwas zu sehen.
 *
 * Bewusst hier und nicht im Service Worker: Der steigt bei fremden Adressen
 * ohnehin aus, und Bestenlisten dürfen auch gar nicht in seinen Speicher —
 * sonst liefert er nach einem Update alte Ranglisten aus.
 */
export function serverlisteLesen<T>(schluessel: string): { stand: string; daten: T } | null {
  const alle = lesen<Record<string, { stand: string; daten: T }>>(SERVERLISTE, {});
  return alle[schluessel] ?? null;
}

export function serverlisteSchreiben<T>(schluessel: string, daten: T): void {
  const alle = lesen<Record<string, unknown>>(SERVERLISTE, {});
  schreiben(SERVERLISTE, { ...alle, [schluessel]: { stand: new Date().toISOString(), daten } });
}

export function bestenlisteLoeschen(spielId?: string): void {
  try {
    if (spielId) {
      localStorage.removeItem(`${PRAEFIX}beste:${spielId}`);
      return;
    }
    for (const schluessel of Object.keys(localStorage)) {
      if (schluessel.startsWith(`${PRAEFIX}beste:`)) localStorage.removeItem(schluessel);
    }
    // Beim großen Aufräumen muss auch das Weiterspielen-Angebot weg —
    // sonst bietet die Startseite nach dem „alles löschen" weiter ein
    // Spiel an, zu dem es gar keine Daten mehr gibt.
    localStorage.removeItem(`${PRAEFIX}${ZULETZT}`);
    // Auch der Levelstand: Level 12 zu behalten, während alle Punkte
    // gelöscht sind, wäre derselbe Widerspruch wie beim Fortschritt.
    localStorage.removeItem(`${PRAEFIX}${LEVELSTAND}`);
    localStorage.removeItem(`${PRAEFIX}${PALMDRIVE}`);
    // LEAP CITY und Goldhafen bleiben ausdrücklich stehen: Das sind Wochen an Fortschritt, kein Punktestand, und dort gibt es „Neues Spiel“ mit Sicherung.
    // Ebenso die noch nicht abgeschickten Runden und alles, was vom Server
    // kam — sonst tauchen die gelöschten Werte gleich wieder auf.
    localStorage.removeItem(`${PRAEFIX}${AUSGANG}`);
    localStorage.removeItem(`${PRAEFIX}${EIGENE_SERVERWERTE}`);
    localStorage.removeItem(`${PRAEFIX}${SERVERLISTE}`);
    // Und der Fortschritt. Stufe 12 zu behalten, während alle Punkte weg
    // sind, wäre ein Widerspruch — die Stufe ist ja aus genau diesen Runden
    // entstanden.
    localStorage.removeItem(`${PRAEFIX}${FORTSCHRITT}`);
    // Und der Avatar: Ohne Fortschritt keine Stufe, ohne Stufe keine
    // freigeschalteten Teile — ein „Gold"-Körper ohne die Stufe, die ihn
    // freigeschaltet hat, wäre unverdient stehengeblieben.
    localStorage.removeItem(`${PRAEFIX}${AVATAR}`);
    // Die Sitzung bleibt ausdrücklich stehen: „Bestenliste löschen" darf
    // nicht heimlich abmelden. Abmelden ist eine eigene Handlung.
  } catch {
    /* absichtlich still */
  }
}

// ---------------------------------------------------------------------
// Fortschritt
// ---------------------------------------------------------------------

const FORTSCHRITT = 'fortschritt';

/**
 * Der gespeicherte Fortschritt — Erfahrung, Stufe, Statistik, Erfolge.
 *
 * Geht **immer** durch `fortschrittBereinigen`. Der Speicher kann aus einer
 * älteren Fassung stammen, von Hand verändert oder halb geschrieben worden
 * sein; ein fehlendes Feld darf nicht die halbe Startseite weiß werden
 * lassen. Das ist derselbe Grund, aus dem `bestenlisteLesen` auf `Array`
 * prüft, nur konsequenter.
 */
export function fortschrittLesen(): Fortschritt {
  return fortschrittBereinigen(lesen<unknown>(FORTSCHRITT, null));
}

// ---------------------------------------------------------------------
// Avatar
// ---------------------------------------------------------------------

const AVATAR = 'avatar';

/**
 * Der gespeicherte Avatar — geht **immer** durch `avatarBereinigen`.
 *
 * `stufe` kommt vom Aufrufer statt hier selbst gelesen zu werden: Dieser
 * Speicher-Baustein soll nichts über `fortschritt.ts` wissen müssen, um
 * unabhängig testbar zu bleiben (dieselbe Trennung wie überall sonst in
 * dieser Datei — sie speichert, sie rechnet nicht).
 */
export function avatarLesen(stufe: number): AvatarKonfig {
  return avatarBereinigen(lesen<unknown>(AVATAR, null), stufe);
}

export function avatarSchreiben(konfig: AvatarKonfig): void {
  schreiben(AVATAR, konfig);
}

export function fortschrittSchreiben(stand: Fortschritt): void {
  schreiben(FORTSCHRITT, stand);
}

// ---------------------------------------------------------------------
// Florianville
// ---------------------------------------------------------------------

const ABENTEUER = 'abenteuer';

/**
 * Der Weltzustand des Abenteuers: gefundene Sterne und Missionsstand.
 *
 * Bewusst **roh** als `unknown` durchgereicht. Dieser Ordner ist der
 * einzige, der `localStorage` anfassen darf — er soll aber nicht wissen
 * müssen, wie eine Mission aufgebaut ist. Das Prüfen und Zurechtbiegen
 * macht `abenteuer/mission.ts`, wo die Regeln stehen.
 */
export function abenteuerLesen(): unknown {
  return lesen<unknown>(ABENTEUER, null);
}

export function abenteuerSchreiben(stand: unknown): void {
  schreiben(ABENTEUER, stand);
}

const PALMDRIVE = 'palmdrive';

/** Sterne der Aufträge in Palm Drive — roh, geprüft wird in `kuestenstadt/auftrag.ts`. */
export function palmDriveLesen(): unknown {
  return lesen<unknown>(PALMDRIVE, null);
}

export function palmDriveSchreiben(stand: unknown): void {
  schreiben(PALMDRIVE, stand);
}

const GOLDHAFEN = 'goldhafen';

/** Die Stadt in Goldhafen — roh, geprüft wird in `goldhafen/stand.ts`. */
export const goldhafenLesen = (): unknown => lesen<unknown>(GOLDHAFEN, null);
export const goldhafenSchreiben = (stand: unknown): void => schreiben(GOLDHAFEN, stand);
/** Was nur dieses Gerät angeht: Vorspann schon gesehen, Musik an oder aus. */
/** `belebt`: Bewegen sich Vögel, Feuer, Leute und Maschinen? Eigener Schalter, denn „weniger Bewegung“ übernimmt die App vom Gerät, und dann stand die ganze Stadt still. */
export type GoldhafenGeraet = { film: boolean; musik: boolean; belebt: boolean };
export function goldhafenGeraetLesen(): GoldhafenGeraet { const q = lesen<Partial<GoldhafenGeraet> | null>('goldhafen-geraet', null); return { film: q?.film === true, musik: q?.musik !== false, belebt: q?.belebt !== false }; }
export const goldhafenGeraetSchreiben = (q: GoldhafenGeraet): void => schreiben('goldhafen-geraet', q);

const LEAPCITY = 'leapcity';

/** Spielstand von LEAP CITY — roh, geprüft wird in `leapcity/stand.ts`. */
export function leapCityLesen(): unknown {
  return lesen<unknown>(LEAPCITY, null);
}

export function leapCitySchreiben(stand: unknown): void {
  schreiben(LEAPCITY, stand);
}

/** Wem der Spielstand auf diesem Gerät gehört. Meldet sich jemand anderes an, werden die beiden nicht vermischt. */
/**
 * Bricht iOS die Seite beim Laden ab (zu wenig Speicher), merkt das niemand außer dem nächsten Start: `offen` steht dann noch.
 * Jeder gescheiterte Start macht den nächsten eine Stufe sparsamer, acht gute Starts nehmen eine Stufe zurück.
 */
type Startversuch = { offen: boolean; spar: number; gut: number };
const startversuch = (): Startversuch => { const q = lesen<Partial<Startversuch> | null>(`${LEAPCITY}-start`, null) ?? {}; return { offen: q.offen === true, spar: Math.max(0, Math.min(2, Number(q.spar) || 0)), gut: Number(q.gut) || 0 }; };
export function leapCityStartBeginnt(): number {
  const q = startversuch();
  const spar = q.offen ? Math.min(2, q.spar + 1) : q.spar;
  schreiben(`${LEAPCITY}-start`, { offen: true, spar, gut: q.offen ? 0 : q.gut });
  return spar;
}
/** Es läuft (`gut`), oder jemand ist von selbst gegangen. Beides ist kein Absturz. */
export function leapCityStartVorbei(gut: boolean): void {
  const q = startversuch();
  if (!q.offen) return;
  const zahl = gut ? q.gut + 1 : q.gut;
  schreiben(`${LEAPCITY}-start`, { offen: false, spar: zahl >= 8 ? Math.max(0, q.spar - 1) : q.spar, gut: zahl >= 8 ? 0 : zahl });
}
export const leapCityBesitzer = (): string | null => { const q = lesen<unknown>(`${LEAPCITY}-besitzer`, null); return typeof q === 'string' ? q : null; };
export const leapCityBesitzerSetzen = (id: string): void => schreiben(`${LEAPCITY}-besitzer`, id);

const LEVELSTAND = 'levelstand';

/**
 * Wie weit ein Kind in einem Level-Spiel gekommen ist.
 *
 * **Der Grund, warum es das gibt**, ist eine Rückmeldung von Ronni: „Bei
 * Flow Link geht es nicht ins nächste Level. Nach dem ersten Level ist
 * Schluss." Nachgestellt: Innerhalb einer Sitzung ging es sehr wohl weiter
 * — die nächste Levelnummer stand aber in einer **Modul-Variablen** im
 * jeweiligen Spiel. Die ist beim Schließen der App weg, und beim nächsten
 * Öffnen fing man wieder bei Level 1 an. Das betraf acht Spiele: Color
 * Pour, Quiz Time, Brain Blitz, Word Play, Pair Up, Even Cut, Flow Link
 * und Box Push.
 *
 * Absichtlich **nicht** aus der Bestenliste abgeleitet: Dort überleben nur
 * die fünf besten Ergebnisse, ein schwaches Level fällt wieder heraus —
 * derselbe Grund, aus dem `zuletztGespielt` einen eigenen Schlüssel hat.
 */
export function levelMerken(spielId: string, level: number): void {
  if (!Number.isFinite(level) || level < 1) return;
  const alle = lesen<Record<string, number>>(LEVELSTAND, {});
  schreiben(LEVELSTAND, { ...alle, [spielId]: Math.floor(level) });
}

/** Das zuletzt erreichte Level, oder 1 beim ersten Mal. */
export function levelLesen(spielId: string): number {
  const alle = lesen<Record<string, number>>(LEVELSTAND, {});
  if (typeof alle !== 'object' || alle === null) return 1;
  const wert = alle[spielId];
  // Der Speicher ist nicht vertrauenswürdig — ältere Fassung, halb
  // geschrieben, von Hand verändert. Ein kaputter Wert darf kein Spiel
  // in eine unsinnige Levelnummer schicken (Brain Blitz stürzte bei 0
  // sogar ab).
  return typeof wert === 'number' && Number.isFinite(wert) && wert >= 1 ? Math.floor(wert) : 1;
}

const ZULETZT = 'zuletzt';

/**
 * Welches Spiel zuletzt geöffnet wurde — Grundlage der Weiterspielen-Karte
 * auf der Startseite.
 *
 * Das `datum` in der Bestenliste taugt dafür **nicht**: Dort überleben nur
 * die fünf besten Ergebnisse, eine schwache Runde von gestern fliegt also
 * wieder raus. Deshalb ein eigener Schlüssel.
 */
export function zuletztGespieltMerken(spielId: string): void {
  const { [spielId]: _alterEintrag, ...uebrige } = lesen<Record<string, string>>(ZULETZT, {});
  // Erst raus, dann wieder rein: Dadurch steht das zuletzt geöffnete Spiel
  // immer an letzter Stelle. Ein bloßes Überschreiben ließe es an seinem
  // alten Platz — und genau dieser Platz entscheidet unten den Gleichstand.
  schreiben(ZULETZT, { ...uebrige, [spielId]: new Date().toISOString() });
}

/** Die id des zuletzt geöffneten Spiels, oder `undefined` beim ersten Start. */
export function zuletztGespielt(): string | undefined {
  const alle = lesen<Record<string, string>>(ZULETZT, {});
  if (typeof alle !== 'object' || alle === null) return undefined;
  // `reverse` vor dem Sortieren: Zwei Zeitstempel können auf die
  // Millisekunde gleich sein. `sort` ist stabil, die Reihenfolge davor
  // entscheidet dann — und die zuletzt eingetragene id soll gewinnen.
  return Object.entries(alle)
    .reverse()
    .sort((a, b) => b[1].localeCompare(a[1]))[0]?.[0];
}

export function einstellungenLesen(): Einstellungen {
  const standard: Einstellungen = {
    sound: true,
    reducedMotion:
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  const gespeichert = lesen<Partial<Einstellungen>>('einstellungen', {});
  return {
    sound: typeof gespeichert.sound === 'boolean' ? gespeichert.sound : standard.sound,
    reducedMotion:
      typeof gespeichert.reducedMotion === 'boolean'
        ? gespeichert.reducedMotion
        : standard.reducedMotion,
  };
}

export function einstellungenSchreiben(einstellungen: Einstellungen): void {
  schreiben('einstellungen', einstellungen);
}
