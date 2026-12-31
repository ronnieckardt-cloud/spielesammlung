/**
 * Der Zugang zum Server (Supabase).
 *
 * **Ohne die Supabase-Bibliothek.** Gebraucht werden genau vier Endpunkte,
 * und `@supabase/supabase-js` brächte Realtime, Storage und Functions mit,
 * die hier niemand benutzt. Der entscheidende Grund ist aber ein anderer:
 * Die Bibliothek legt ihre Sitzung in eigenen `localStorage`-Schlüsseln ab
 * und bringt einen eigenen Erneuerungs-Zeitgeber mit. Das bricht die
 * Projektregel, dass `speicher.ts` der einzige Ort ist, der `localStorage`
 * anfassen darf. Man müsste ihr also ohnehin einen eigenen Speicher
 * unterschieben — und hätte dann die Bibliothek *und* den Eigenbau.
 *
 * Diese Datei fasst **keinen** Speicher an. Sie bekommt das Zugriffsmerkmal
 * gereicht und gibt Daten zurück; alles Bleibende macht `speicher.ts`.
 *
 * Die Spiele wissen von alldem nichts. Sie melden ihr Ergebnis wie bisher
 * über `onGameOver`, und die Hülle entscheidet, was damit passiert.
 * `GameApi`/`GameProps` bleiben unverändert.
 */

const URL_BASIS = 'https://wotdzumntewqmwrtykyb.supabase.co';

/**
 * Der öffentliche Schlüssel. Der gehört ins ausgelieferte JavaScript — er
 * ist genau dafür gedacht und verrät nichts. Was jemand damit tun darf,
 * entscheiden allein die Zugriffsregeln in der Datenbank.
 */
const OEFFENTLICHER_SCHLUESSEL = 'sb_publishable_Vg-LOTrjkbhR--mBbWUjCg_ByOTOkfQ';

/**
 * Aus dem Spielernamen wird eine Adresse gebildet.
 *
 * Supabase kennt Passwörter nur zusammen mit einer E-Mail-Adresse — einen
 * reinen Benutzernamen gibt es dort nicht. Also erfinden wir eine. Das Kind
 * sieht sie nie; es tippt nur seinen Namen.
 *
 * Die Domain ist bewusst eine eigene und nicht die von FitHold: In dieser
 * Datenbank liegen beide Apps, und so ist auf einen Blick zu sehen, welches
 * Konto zu Flow Games gehört.
 */
const NAMENS_DOMAIN = 'spieler.klarvorteil.de';

export type Sitzung = {
  zugriffsmerkmal: string;
  erneuerungsmerkmal: string;
  /** Wann das Zugriffsmerkmal abläuft, als Zeitstempel in Millisekunden. */
  laeuftAb: number;
  benutzerId: string;
  name: string;
};

export type Bestenlisteneintrag = {
  name: string;
  punkte: number;
  platz: number;
  /** Gehört der Eintrag der angemeldeten Person? */
  ich: boolean;
};

/** Ein Treppchenplatz — wie oben, plus die Spiel-id. */
export type Spitzeneintrag = Bestenlisteneintrag & { spiel: string };

/** Der eigene Platz in einem Spiel, auch außerhalb des Treppchens. */
export type EigenerPlatz = { spiel: string; punkte: number; platz: number };

/** Eine Zeile der Gesamtwertung über alle Spiele. */
export type Gesamteintrag = {
  name: string;
  /** Platzierungspunkte, nicht Spielpunkte — siehe Ansicht `spiel_gesamtwertung`. */
  punkte: number;
  gespielteSpiele: number;
  siege: number;
  ich: boolean;
};

/**
 * Umlaute und Sonderzeichen fest auf ASCII abbilden.
 *
 * Muss verlässlich sein: Aus „Jörg" muss **immer** dieselbe Adresse werden,
 * sonst kommt er nach einem Browserwechsel nicht mehr in sein Konto.
 */
function alsAdresse(name: string): string {
  const ersetzt = name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${ersetzt}@${NAMENS_DOMAIN}`;
}

/** Ein Fehler, dessen Text einem Kind etwas sagt. */
export class ServerFehler extends Error {
  status = 0;
}

async function anfragen(pfad: string, optionen: RequestInit & { merkmal?: string } = {}) {
  const { merkmal, ...rest } = optionen;
  const antwort = await fetch(`${URL_BASIS}${pfad}`, {
    ...rest,
    headers: {
      apikey: OEFFENTLICHER_SCHLUESSEL,
      'Content-Type': 'application/json',
      // Ohne Anmeldung gilt der öffentliche Schlüssel als Merkmal — die
      // Zugriffsregeln lassen damit ohnehin nichts durch.
      Authorization: `Bearer ${merkmal ?? OEFFENTLICHER_SCHLUESSEL}`,
      ...(rest.headers ?? {}),
    },
  });

  if (!antwort.ok) {
    let text = `Fehler ${antwort.status}`;
    try {
      const inhalt = (await antwort.json()) as { message?: string; error_description?: string };
      text = inhalt.message ?? inhalt.error_description ?? text;
    } catch {
      /* Antwort war kein JSON — dann bleibt es beim Statuscode. */
    }
    throw Object.assign(new ServerFehler(text), { status: antwort.status });
  }
  return antwort.status === 204 ? null : await antwort.json();
}

function alsSitzung(roh: Record<string, unknown>, name: string): Sitzung {
  return {
    zugriffsmerkmal: String(roh.access_token),
    erneuerungsmerkmal: String(roh.refresh_token),
    // Etwas früher als nötig erneuern, damit kein Aufruf mitten im Ablauf
    // in einen abgelaufenen Zugang läuft.
    laeuftAb: Date.now() + (Number(roh.expires_in) - 60) * 1000,
    benutzerId: String((roh.user as { id?: string } | undefined)?.id ?? ''),
    name,
  };
}

/**
 * Ein neues Konto anlegen.
 *
 * Läuft über eine Funktion auf dem Server, nicht direkt gegen Supabase.
 * Zwei Gründe: Nur mit dem Dienstschlüssel lässt sich ein Konto **ohne
 * Bestätigungsmail** anlegen (die Adresse ist ja erfunden, niemand bekäme
 * je eine Mail) — und der Dienstschlüssel darf niemals ins ausgelieferte
 * JavaScript. Dort wird auch der Einladungscode geprüft.
 */
export async function registrieren(name: string, passwort: string, code: string): Promise<void> {
  const antwort = await fetch(`${URL_BASIS}/functions/v1/spiel-registrieren`, {
    method: 'POST',
    headers: { apikey: OEFFENTLICHER_SCHLUESSEL, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, passwort, code }),
  });
  const inhalt = (await antwort.json().catch(() => ({}))) as { fehler?: string };
  if (!antwort.ok) {
    throw new ServerFehler(inhalt.fehler ?? 'Das hat gerade nicht geklappt.');
  }
}

/**
 * Ein neues Passwort setzen, wenn das alte vergessen wurde.
 *
 * **Es gibt hier kein „Passwort vergessen" per Mail** — die Adresse
 * (`name@spieler.klarvorteil.de`) ist erfunden, niemand bekäme je eine
 * Nachricht. Genau darauf weist der Abschnitt „Anmeldung und Bestenliste"
 * in CLAUDE.md seit jeher hin: „Wer sich abmeldet und das Passwort nicht
 * mehr weiß, kommt nicht zurück." Der Fall ist eingetreten.
 *
 * An die Stelle der Mail tritt der **Einladungscode**: Ihn kennen nur die
 * Eltern, ein neues Passwort ist damit bewusst eine Erwachsenen-Handlung.
 * Ein Kind kann sich weder selbst noch einem anderen Kind ein Passwort
 * setzen.
 *
 * Läuft wie die Registrierung über eine Funktion auf dem Server — der
 * Dienstschlüssel, der so etwas darf, gehört niemals ins ausgelieferte
 * JavaScript.
 */
export async function passwortNeuSetzen(
  name: string,
  code: string,
  passwort: string,
): Promise<void> {
  const antwort = await fetch(`${URL_BASIS}/functions/v1/spiel-passwort-neu`, {
    method: 'POST',
    headers: { apikey: OEFFENTLICHER_SCHLUESSEL, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, code, passwort }),
  });
  const inhalt = (await antwort.json().catch(() => ({}))) as { fehler?: string };
  if (!antwort.ok) {
    throw new ServerFehler(inhalt.fehler ?? 'Das hat gerade nicht geklappt.');
  }
}

export async function anmelden(name: string, passwort: string): Promise<Sitzung> {
  const roh = (await anfragen('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email: alsAdresse(name), password: passwort }),
  })) as Record<string, unknown>;
  const sitzung = alsSitzung(roh, name);
  // Der eingetippte Name kann in der Groß-/Kleinschreibung abweichen —
  // maßgeblich ist der im Profil hinterlegte.
  return { ...sitzung, name: (await eigenerName(sitzung)) ?? name };
}

/** Holt den im Profil hinterlegten Namen. */
async function eigenerName(sitzung: Sitzung): Promise<string | null> {
  const zeilen = (await anfragen(
    `/rest/v1/spiel_profil?id=eq.${sitzung.benutzerId}&select=name`,
    { merkmal: sitzung.zugriffsmerkmal },
  )) as { name: string }[];
  return zeilen[0]?.name ?? null;
}

/**
 * Sitzung erneuern. Wird sie abgelehnt, ist sie endgültig verloren — dann
 * still abmelden und die lokalen Daten unangetastet lassen. Ein Kind soll
 * nie vor einer Fehlermeldung stehen, die es nicht auflösen kann.
 */
export async function erneuern(sitzung: Sitzung): Promise<Sitzung | null> {
  // Nur eine echte Ablehnung heißt „verloren“. Ist bloß das Netz weg oder der Server gestört, fliegt der Fehler weiter und die Sitzung bleibt.
  try {
    const roh = (await anfragen('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: sitzung.erneuerungsmerkmal }),
    })) as Record<string, unknown>;
    return alsSitzung(roh, sitzung.name);
  } catch (e) {
    if (e instanceof ServerFehler && (e.status === 400 || e.status === 401 || e.status === 403)) return null;
    throw e;
  }
}

/** Ein Ergebnis melden. Gibt Platz und Teilnehmerzahl zurück. */
export async function ergebnisMelden(
  sitzung: Sitzung,
  eintrag: { spiel: string; punkte: number; gespieltAm: string; schluessel: string },
): Promise<{ platz: number; teilnehmer: number; bestwert: number } | null> {
  const zeilen = (await anfragen('/rest/v1/rpc/spiel_ergebnis_melden', {
    method: 'POST',
    merkmal: sitzung.zugriffsmerkmal,
    body: JSON.stringify({
      p_spiel: eintrag.spiel,
      p_punkte: eintrag.punkte,
      p_gespielt_am: eintrag.gespieltAm,
      p_schluessel: eintrag.schluessel,
    }),
  })) as { platz: number; teilnehmer: number; bestwert: number }[];
  return zeilen[0] ?? null;
}

/**
 * Die besten Drei **aller** Spiele auf einmal.
 *
 * Bewusst eine einzige Abfrage statt vierzehn: Die Bestenlisten-Seite zeigt
 * je Spiel ein kurzes Treppchen, und vierzehn Anfragen hintereinander wären
 * auf einem Handy im Funkloch eine halbe Ewigkeit.
 *
 * Der Filter `platz=lte.3` läuft im Ansichts-Ergebnis, nicht davor —
 * Postgres schiebt keine Bedingung durch eine Fensterfunktion. Die Plätze
 * stimmen also, es sind wirklich die drei Besten je Spiel.
 */
export async function spitzenreiterHolen(sitzung: Sitzung): Promise<Spitzeneintrag[]> {
  const zeilen = (await anfragen(
    '/rest/v1/spiel_bestenliste?platz=lte.3&select=spiel,name,punkte,platz,spieler' +
      '&order=spiel.asc,platz.asc&limit=200',
    { merkmal: sitzung.zugriffsmerkmal },
  )) as { spiel: string; name: string; punkte: number; platz: number; spieler: string }[];

  return zeilen.map((z) => ({
    spiel: z.spiel,
    name: z.name,
    punkte: z.punkte,
    platz: z.platz,
    ich: z.spieler === sitzung.benutzerId,
  }));
}

/** Die eigenen Plätze je Spiel — auch die außerhalb des Treppchens. */
export async function eigenePlaetzeHolen(sitzung: Sitzung): Promise<EigenerPlatz[]> {
  return (await anfragen(
    `/rest/v1/spiel_bestenliste?spieler=eq.${sitzung.benutzerId}&select=spiel,punkte,platz`,
    { merkmal: sitzung.zugriffsmerkmal },
  )) as EigenerPlatz[];
}

// ---------------------------------------------------------------------
// Duelle
// ---------------------------------------------------------------------

export type Duell = {
  id: string;
  spiel: string;
  /** Beide spielen genau dieses Level — das macht das Duell fair. */
  level: number;
  herausforderer: string;
  herausfordererName: string;
  gegner: string;
  gegnerName: string;
  punkteHerausforderer: number | null;
  punkteGegner: number | null;
  erstelltAm: string;
};

type DuellRoh = {
  id: string;
  spiel: string;
  level: number;
  herausforderer: string;
  herausforderer_name: string;
  gegner: string;
  gegner_name: string;
  punkte_herausforderer: number | null;
  punkte_gegner: number | null;
  erstellt_am: string;
};

function alsDuell(r: DuellRoh): Duell {
  return {
    id: r.id,
    spiel: r.spiel,
    level: r.level,
    herausforderer: r.herausforderer,
    herausfordererName: r.herausforderer_name,
    gegner: r.gegner,
    gegnerName: r.gegner_name,
    punkteHerausforderer: r.punkte_herausforderer,
    punkteGegner: r.punkte_gegner,
    erstelltAm: r.erstellt_am,
  };
}

/** Alle Duelle, an denen man selbst beteiligt ist. */
export async function duelleHolen(sitzung: Sitzung): Promise<Duell[]> {
  const zeilen = (await anfragen('/rest/v1/spiel_duell_liste?select=*&order=erstellt_am.desc&limit=40', {
    merkmal: sitzung.zugriffsmerkmal,
  })) as DuellRoh[];
  return zeilen.map(alsDuell);
}

/**
 * Ein Duell starten.
 *
 * Das Level würfelt der **Server**. Käme es aus der App, könnte man sich
 * sein Lieblingslevel aussuchen und dem Gegner ein schweres geben.
 */
export async function duellStarten(
  sitzung: Sitzung,
  spiel: string,
  gegnerName: string,
): Promise<Duell> {
  const roh = (await anfragen('/rest/v1/rpc/spiel_duell_starten', {
    method: 'POST',
    merkmal: sitzung.zugriffsmerkmal,
    body: JSON.stringify({ p_spiel: spiel, p_gegner_name: gegnerName }),
  })) as DuellRoh;
  return alsDuell(roh);
}

/** Sein Ergebnis für ein Duell eintragen. Jede Seite genau einmal. */
export async function duellMelden(
  sitzung: Sitzung,
  duellId: string,
  punkte: number,
): Promise<Duell> {
  const roh = (await anfragen('/rest/v1/rpc/spiel_duell_melden', {
    method: 'POST',
    merkmal: sitzung.zugriffsmerkmal,
    body: JSON.stringify({ p_duell: duellId, p_punkte: punkte }),
  })) as DuellRoh;
  return alsDuell(roh);
}

/** Die Namen aller Mitspieler — für die Gegnerwahl. */
export async function spielerNamenHolen(sitzung: Sitzung): Promise<string[]> {
  const zeilen = (await anfragen('/rest/v1/spiel_profil?select=id,name&order=name.asc&limit=100', {
    merkmal: sitzung.zugriffsmerkmal,
  })) as { id: string; name: string }[];
  return zeilen.filter((z) => z.id !== sitzung.benutzerId).map((z) => z.name);
}

/** Die Gesamtwertung über alle Spiele, nach Platzierungspunkten. */
export async function gesamtwertungHolen(sitzung: Sitzung): Promise<Gesamteintrag[]> {
  const zeilen = (await anfragen(
    '/rest/v1/spiel_gesamtwertung?select=spieler,name,punkte,gespielte_spiele,siege' +
      '&order=punkte.desc&limit=20',
    { merkmal: sitzung.zugriffsmerkmal },
  )) as {
    spieler: string;
    name: string;
    punkte: number;
    gespielte_spiele: number;
    siege: number;
  }[];

  return zeilen.map((z) => ({
    name: z.name,
    punkte: z.punkte,
    gespielteSpiele: z.gespielte_spiele,
    siege: z.siege,
    ich: z.spieler === sitzung.benutzerId,
  }));
}

// ---------------------------------------------------------------------
// Spielstände
// ---------------------------------------------------------------------

export type Serverstand = { gesichert: boolean; stand: unknown; fassung: number };

/** Holt den Stand, der im Konto liegt, oder `null`, wenn es noch keinen gibt. */
export async function spielstandHolen(sitzung: Sitzung, spiel: string): Promise<Serverstand | null> {
  const q = (await anfragen(`/rest/v1/spiel_spielstand?spieler=eq.${sitzung.benutzerId}&spiel=eq.${spiel}&select=stand,fassung`, { merkmal: sitzung.zugriffsmerkmal })) as { stand: unknown; fassung: number }[];
  return q[0] ? { gesichert: true, ...q[0] } : null;
}

/**
 * Sichert nur, wenn wir den Stand kennen, der im Konto liegt (`fassung`). Sonst kommt der von dort zurück, und die App führt beide zusammen:
 * So überschreibt ein altes Gerät nie ein neueres. `vorher` legt den bisherigen auf jeden Fall in den Verlauf.
 */
export async function spielstandSichern(sitzung: Sitzung, spiel: string, stand: unknown, fassung: number | null, vorher: boolean): Promise<Serverstand> {
  const q = (await anfragen('/rest/v1/rpc/spiel_spielstand_sichern', { method: 'POST', merkmal: sitzung.zugriffsmerkmal, keepalive: true, body: JSON.stringify({ p_spiel: spiel, p_stand: stand, p_fassung: fassung, p_vorher: vorher }) })) as Serverstand[];
  if (!q[0]) throw new ServerFehler('Keine Antwort');
  return q[0];
}

export async function spielstandVerlauf(sitzung: Sitzung, spiel: string): Promise<{ stand: unknown; gesichert_am: string }[]> {
  return (await anfragen(`/rest/v1/spiel_spielstand_verlauf?spieler=eq.${sitzung.benutzerId}&spiel=eq.${spiel}&select=stand,gesichert_am&order=gesichert_am.desc&limit=30`, { merkmal: sitzung.zugriffsmerkmal })) as { stand: unknown; gesichert_am: string }[];
}

// ---------------------------------------------------------------------
// LEAP CITY: Verstecken gegen Freunde
// ---------------------------------------------------------------------

/** Ein Versteck in Weimar. Der Ort kommt erst mit `versteckSuchen`: Vorher verrät ihn auch der Server nicht. */
export type FremdesVersteck = { id: string; name: string; revier: string; am: string; gefunden: boolean | null; sekunden: number | null };
export type VersteckSuche = { name: string; gefunden: boolean; sekunden: number };
export type VersteckLage = { meins: { revier: string; am: string; sucher: VersteckSuche[] } | null; andere: FremdesVersteck[] };
export type VersteckOrt = { revier: string; x: number; y: number; z: number; blick: number; tarnung: string | null };
const rufe = (sitzung: Sitzung, was: string, body: object = {}) => anfragen(`/rest/v1/rpc/spiel_versteck_${was}`, { method: 'POST', merkmal: sitzung.zugriffsmerkmal, body: JSON.stringify(body) });

export const versteckLage = async (s: Sitzung) => (await rufe(s, 'lage')) as VersteckLage;
/** Was seit dem letzten Nachsehen am eigenen Versteck geschah. Jedes Ergebnis kommt genau einmal. */
export const versteckNeues = async (s: Sitzung) => (await rufe(s, 'neues')) as VersteckSuche[];
export const versteckSuchen = async (s: Sitzung, id: string) => (await rufe(s, 'suchen', { p_id: id })) as VersteckOrt;
export const versteckMelden = async (s: Sitzung, id: string, gefunden: boolean, sekunden: number) => { await rufe(s, 'melden', { p_id: id, p_gefunden: gefunden, p_sekunden: sekunden }); };
export const versteckLegen = async (s: Sitzung, o: VersteckOrt) => { await rufe(s, 'legen', { p_revier: o.revier, p_x: o.x, p_y: o.y, p_z: o.z, p_blick: o.blick, p_tarnung: o.tarnung }); };

// ---------------------------------------------------------------------
// Wer gerade online ist
// ---------------------------------------------------------------------

/** `wo` ist die Kennung eines Spiels oder Bereichs, `was` ein Kürzel darin. Der Server nimmt nur Kleinbuchstaben, Ziffern und Striche an. */
export type Ort = { wo: string; was: string; level: number; stufe: number };
export type Anwesend = Ort & { name: string };
/** Sagt Bescheid, wo man ist, und bekommt alle anderen, die in den letzten achtzig Sekunden da waren. `null` heißt: Ich bin weg. */
export const onlineMelden = async (s: Sitzung, o: Ort | null) => (await anfragen('/rest/v1/rpc/spiel_online_melden', { method: 'POST', merkmal: s.zugriffsmerkmal, keepalive: true, body: JSON.stringify(o ? { p_wo: o.wo, p_was: o.was, p_level: o.level, p_stufe: o.stufe } : { p_wo: null }) })) as Anwesend[];

// ---------------------------------------------------------------------
// LEAP CITY: Freunde live sehen und Rennen gegeneinander
// ---------------------------------------------------------------------

export const leitungsAdresse = (): string => `${URL_BASIS.replace('https', 'wss')}/realtime/v1/websocket?apikey=${OEFFENTLICHER_SCHLUESSEL}&vsn=1.0.0`;
export type RennAnfrage = { id: string; name: string; strecke: string; einsatz: number };
/** `start` sind die Sekunden bis zum Startschuss, gemessen vom Server. */
export type MeinRennen = RennAnfrage & { stand: 'offen' | 'laeuft' | 'nein' | 'fertig'; start: number | null };
export type RennLage = { eingang: RennAnfrage | null; meins: MeinRennen | null; fertig: (RennAnfrage & { ich: number | null; er: number | null; sieg: boolean | null })[] };
const rennen = (s: Sitzung, was: string, body: object = {}) => anfragen(`/rest/v1/rpc/spiel_rennen_${was}`, { method: 'POST', merkmal: s.zugriffsmerkmal, body: JSON.stringify(body) });
export const rennenNeues = async (s: Sitzung) => (await rennen(s, 'neues')) as RennLage;
export const rennenFordern = async (s: Sitzung, name: string, strecke: string, einsatz: number) => (await rennen(s, 'fordern', { p_name: name, p_strecke: strecke, p_einsatz: einsatz })) as string;
export const rennenAntworten = async (s: Sitzung, id: string, ja: boolean) => (await rennen(s, 'antworten', { p_id: id, p_ja: ja })) as RennLage;
export const rennenMelden = async (s: Sitzung, id: string, zeit: number | null) => (await rennen(s, 'melden', { p_id: id, p_zeit: zeit })) as RennLage;

// ---------------------------------------------------------------------
// Goldhafen: Inseln besuchen, Waren schicken und tauschen, sich verbünden
// ---------------------------------------------------------------------

/** Alle Antworten prüft erst `goldhafen/nachbarn.ts`. */
const hafen = (s: Sitzung, was: string, body: object = {}) => anfragen(`/rest/v1/rpc/spiel_hafen_${was}`, { method: 'POST', merkmal: s.zugriffsmerkmal, body: JSON.stringify(body) }) as Promise<unknown>;
export const hafenLage = (s: Sitzung) => hafen(s, 'lage');
/** Alles, was inzwischen angekommen ist. Jede Sendung kommt genau einmal. */
export const hafenPost = (s: Sitzung) => hafen(s, 'post');
export const hafenBesuch = (s: Sitzung, name: string) => hafen(s, 'besuch', { p_name: name });
export const hafenSchicken = (s: Sitzung, name: string, ware: string, menge: number, will: string | null, willMenge: number | null) => hafen(s, 'schicken', { p_name: name, p_ware: ware, p_menge: menge, p_will: will, p_will_menge: willMenge });
export const hafenAntworten = (s: Sitzung, id: string, ja: boolean) => hafen(s, 'antworten', { p_id: id, p_ja: ja });
export const hafenBund = (s: Sitzung, name: string, ja: boolean) => hafen(s, 'bund', { p_name: name, p_ja: ja });
/** Streit unter früheren Verbündeten. Ob ein Angriff erlaubt ist und was es zu holen gibt, entscheidet der Server. Neuigkeiten kommen genau einmal. */
export const hafenFehde = (s: Sitzung) => hafen(s, 'fehde');
export const hafenAngriff = async (s: Sitzung, name: string, insel: number) => (await hafen(s, 'angriff', { p_name: name, p_insel: insel })) as string;
export type HafenAusgang = { art: 'verloren' } | { art: 'geraubt'; kennt: readonly string[]; geld: boolean } | { art: 'besetzt'; wache: number; gold: number; waren: Record<string, number> };
export const hafenAusgang = (s: Sitzung, id: string, q: HafenAusgang) => hafen(s, 'ausgang', { p_id: id, p_art: q.art, ...(q.art === 'geraubt' ? { p_kennt: q.kennt, p_geld: q.geld } : q.art === 'besetzt' ? { p_wache: q.wache, p_gold: q.gold, p_waren: q.waren } : {}) });
export const hafenBefreit = (s: Sitzung, insel: number) => hafen(s, 'befreit', { p_insel: insel });
export const hafenAbzug = (s: Sitzung, name: string, insel: number) => hafen(s, 'abzug', { p_name: name, p_insel: insel });
