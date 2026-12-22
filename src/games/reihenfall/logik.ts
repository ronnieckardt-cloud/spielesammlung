import { schritt } from '../../core/rng';

/**
 * Reihenfall: fallende Vierlinge, wie das Original — aber mit eigenem Namen
 * und eigenen Farben. Reine Logik, kein React, testbar ohne Klick.
 */

export const BREITE = 10;
export const HOEHE = 20;
export const SPERR_VERZOEGERUNG = 0.5; // Sekunden Zeit zum Verschieben/Drehen nach dem Aufsetzen
export const MAX_SPERR_VERLAENGERUNGEN = 15; // Deckel, damit man nicht endlos schweben kann
export const VORSCHAU_ANZAHL = 3;

export type Zelle = number | null; // null = leer, sonst Farbindex (0..6, ein Teiltyp je Farbe)
export type Feld = readonly (readonly Zelle[])[]; // feld[y][x], y=0 oben

export type TeilTyp = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
export type Drehlage = 0 | 1 | 2 | 3; // 0=Start, 1=im Uhrzeigersinn, 2=180°, 3=gegen den Uhrzeigersinn

export type Versatz = { dx: number; dy: number };
export type Punkt = { x: number; y: number };

export type Stein = {
  typ: TeilTyp;
  lage: Drehlage;
  x: number; // Position der Bounding-Box im Feld
  y: number;
};

export type Aktion =
  | 'links'
  | 'rechts'
  | 'drehenUhr'
  | 'drehenGegenUhr'
  | 'weichFallen'
  | 'hartFallen'
  | 'halten';

export type Zustand = {
  feld: Feld;
  aktuell: Stein | null;
  haltePosition: TeilTyp | null;
  halteBenutzt: boolean;
  /** Immer mindestens VORSCHAU_ANZAHL Einträge — die nächsten Teile, in Zugreihenfolge. */
  warteschlange: readonly TeilTyp[];
  /** Rest des aktuellen 7er-Beutels, noch nicht in die Warteschlange gezogen. */
  beutel: readonly TeilTyp[];
  punkte: number;
  zeilenGesamt: number;
  level: number;
  sperrZeitRest: number;
  sperrVerlaengerungenUebrig: number;
  fallzeitRest: number;
  vorbei: boolean;
  saat: number;
  /** Aufeinanderfolgende Vierfach-Löschungen, für den Bonus. */
  vierfachStreak: number;
  /**
   * Die zuletzt gelöschten Zeilen — nur zum Anzeigen, die Logik liest das
   * nie zurück. Der Inhalt wird **vor** dem Entfernen gesichert, sonst
   * wüsste die Anzeige nicht mehr, welche Farben da eben noch lagen.
   *
   * `tick` zählt bei jeder Löschung hoch. Ohne ihn wäre eine zweite
   * Löschung derselben Zeile mit denselben Farben von der ersten nicht zu
   * unterscheiden, und die Animation liefe kein zweites Mal an.
   */
  geloescht: Geloescht;
  /** Wie viele Löschungen kurz hintereinander kamen, siehe `KOMBO_PAUSE`. */
  kombo: number;
  /** Steine ohne volle Zeile seit der letzten Löschung. */
  ohneZeile: number;
  /** Vorrat an Räumern: Einer nimmt die untersten Reihen weg. */
  raeumer: number;
  /** War die letzte gelungene Bewegung eine Drehung? Nur dann kann ein Stein „eingedreht" sein. */
  zuletztGedreht: boolean;
  /** Zählt die Steine — die Anzeige merkt daran, dass ein neuer dran ist. */
  steinNummer: number;
  /** Was gerade passiert ist, nur für Anzeige und Ton. `tick` zählt hoch. */
  ereignis: Ereignis;
  /** Die Bahn des letzten harten Falls, nur für den Lichtschweif. */
  fall: { tick: number; spalten: readonly { x: number; von: number; bis: number }[]; farbe: number };
};

export type Ereignis = {
  tick: number;
  /** `rettung`: Der Stapel war oben, ein Räumer sprang von selbst ein. */
  art: 'keins' | 'abgelegt' | 'zeilen' | 'raeumer' | 'rettung';
  zeilen: number;
  eingedreht: boolean;
  raeumerDazu: boolean;
  levelNeu: boolean;
};

/**
 * So viele Reihen nimmt ein Räumer weg — selbst eingesetzt mehr, als wenn er
 * im letzten Moment von allein einspringt. Mit gleichen Zahlen war Warten
 * immer besser (gemessen mit `bot.ts`), der Knopf also überflüssig.
 */
export const RAEUMER_REIHEN = 5;
export const RETTUNG_REIHEN = 3;
export const RAEUMER_START = 1;
export const RAEUMER_MAX = 3;
/**
 * So viele Steine ohne volle Zeile verzeiht die Kombo. Im Vorbild reißt sie
 * beim ersten — das schaffen nur Profis, und die Anzeige bliebe für alle
 * anderen für immer leer.
 */
export const KOMBO_PAUSE = 1;
/** Ab dieser Kombo gibt es einen Räumer, einmal je Kombo. */
export const KOMBO_FUER_RAEUMER = 4;
const KOMBO_DECKEL = 5;

/** Siehe `Zustand.geloescht`. */
export type Geloescht = {
  tick: number;
  zeilen: readonly { y: number; farben: readonly Zelle[] }[];
};

export const FARB_INDEX: Record<TeilTyp, number> = { I: 0, O: 1, T: 2, S: 3, Z: 4, J: 5, L: 6 };
const ALLE_TEILE: readonly TeilTyp[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/**
 * Formen im SRS-Stil (Standard-Drehsystem): pro Teil vier Lagen, jede als
 * vier Versatz-Zellen in einer festen Bounding-Box. y wächst nach unten.
 */
export const FORMEN: Record<TeilTyp, Record<Drehlage, readonly Versatz[]>> = {
  I: {
    0: [{ dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 3, dy: 1 }],
    1: [{ dx: 2, dy: 0 }, { dx: 2, dy: 1 }, { dx: 2, dy: 2 }, { dx: 2, dy: 3 }],
    2: [{ dx: 0, dy: 2 }, { dx: 1, dy: 2 }, { dx: 2, dy: 2 }, { dx: 3, dy: 2 }],
    3: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }, { dx: 1, dy: 3 }],
  },
  O: {
    0: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }],
    1: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }],
    2: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }],
    3: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }],
  },
  T: {
    0: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }],
    1: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 1, dy: 2 }],
    2: [{ dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 1, dy: 2 }],
    3: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }],
  },
  S: {
    0: [{ dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }],
    1: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 2, dy: 2 }],
    2: [{ dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 0, dy: 2 }, { dx: 1, dy: 2 }],
    3: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }],
  },
  Z: {
    0: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }],
    1: [{ dx: 2, dy: 0 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 1, dy: 2 }],
    2: [{ dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }, { dx: 2, dy: 2 }],
    3: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 0, dy: 2 }],
  },
  J: {
    0: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }],
    1: [{ dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }],
    2: [{ dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 2, dy: 2 }],
    3: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 0, dy: 2 }, { dx: 1, dy: 2 }],
  },
  L: {
    0: [{ dx: 2, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }],
    1: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }, { dx: 2, dy: 2 }],
    2: [{ dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }, { dx: 0, dy: 2 }],
    3: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }],
  },
};

/** Wandtritte im SRS-Stil, y nach unten (das Feld-Koordinatensystem). */
const KICKS_JLSTZ: Record<string, readonly Versatz[]> = {
  '0-1': [{ dx: 0, dy: 0 }, { dx: -1, dy: 0 }, { dx: -1, dy: -1 }, { dx: 0, dy: 2 }, { dx: -1, dy: 2 }],
  '1-0': [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 0, dy: -2 }, { dx: 1, dy: -2 }],
  '1-2': [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 0, dy: -2 }, { dx: 1, dy: -2 }],
  '2-1': [{ dx: 0, dy: 0 }, { dx: -1, dy: 0 }, { dx: -1, dy: -1 }, { dx: 0, dy: 2 }, { dx: -1, dy: 2 }],
  '2-3': [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: -1 }, { dx: 0, dy: 2 }, { dx: 1, dy: 2 }],
  '3-2': [{ dx: 0, dy: 0 }, { dx: -1, dy: 0 }, { dx: -1, dy: 1 }, { dx: 0, dy: -2 }, { dx: -1, dy: -2 }],
  '3-0': [{ dx: 0, dy: 0 }, { dx: -1, dy: 0 }, { dx: -1, dy: 1 }, { dx: 0, dy: -2 }, { dx: -1, dy: -2 }],
  '0-3': [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: -1 }, { dx: 0, dy: 2 }, { dx: 1, dy: 2 }],
};

const KICKS_I: Record<string, readonly Versatz[]> = {
  '0-1': [{ dx: 0, dy: 0 }, { dx: -2, dy: 0 }, { dx: 1, dy: 0 }, { dx: -2, dy: 1 }, { dx: 1, dy: -2 }],
  '1-0': [{ dx: 0, dy: 0 }, { dx: 2, dy: 0 }, { dx: -1, dy: 0 }, { dx: 2, dy: -1 }, { dx: -1, dy: 2 }],
  '1-2': [{ dx: 0, dy: 0 }, { dx: -1, dy: 0 }, { dx: 2, dy: 0 }, { dx: -1, dy: -2 }, { dx: 2, dy: 1 }],
  '2-1': [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: -2, dy: 0 }, { dx: 1, dy: 2 }, { dx: -2, dy: -1 }],
  '2-3': [{ dx: 0, dy: 0 }, { dx: 2, dy: 0 }, { dx: -1, dy: 0 }, { dx: 2, dy: -1 }, { dx: -1, dy: 2 }],
  '3-2': [{ dx: 0, dy: 0 }, { dx: -2, dy: 0 }, { dx: 1, dy: 0 }, { dx: -2, dy: 1 }, { dx: 1, dy: -2 }],
  '3-0': [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: -2, dy: 0 }, { dx: 1, dy: 2 }, { dx: -2, dy: -1 }],
  '0-3': [{ dx: 0, dy: 0 }, { dx: -1, dy: 0 }, { dx: 2, dy: 0 }, { dx: -1, dy: -2 }, { dx: 2, dy: 1 }],
};

function kickTabelle(typ: TeilTyp, von: Drehlage, nach: Drehlage): readonly Versatz[] {
  if (typ === 'O') return [{ dx: 0, dy: 0 }];
  const schluessel = `${von}-${nach}`;
  const tabelle = typ === 'I' ? KICKS_I : KICKS_JLSTZ;
  return tabelle[schluessel] ?? [{ dx: 0, dy: 0 }];
}

export function leeresFeld(): Feld {
  return Array.from({ length: HOEHE }, () => Array.from({ length: BREITE }, () => null));
}

export function zellenVonStein(stein: Stein): readonly Punkt[] {
  return FORMEN[stein.typ][stein.lage].map((v) => ({ x: stein.x + v.dx, y: stein.y + v.dy }));
}

export function kollidiert(feld: Feld, stein: Stein): boolean {
  return zellenVonStein(stein).some(({ x, y }) => {
    if (x < 0 || x >= BREITE || y >= HOEHE) return true;
    if (y < 0) return false; // oberhalb des sichtbaren Felds ist immer frei
    return feld[y]![x] !== null;
  });
}

export function bewegen(feld: Feld, stein: Stein, dx: number, dy: number): Stein | null {
  const neu = { ...stein, x: stein.x + dx, y: stein.y + dy };
  return kollidiert(feld, neu) ? null : neu;
}

export function rotieren(feld: Feld, stein: Stein, richtung: 1 | -1): Stein | null {
  const neueLage = (((stein.lage + richtung) % 4) + 4) % 4 as Drehlage;
  for (const versatz of kickTabelle(stein.typ, stein.lage, neueLage)) {
    const kandidat: Stein = { ...stein, lage: neueLage, x: stein.x + versatz.dx, y: stein.y + versatz.dy };
    if (!kollidiert(feld, kandidat)) return kandidat;
  }
  return null;
}

export function geisterStein(feld: Feld, stein: Stein): Stein {
  let aktuell = stein;
  for (;;) {
    const naechster = bewegen(feld, aktuell, 0, 1);
    if (!naechster) return aktuell;
    aktuell = naechster;
  }
}

export function steinEinbetten(feld: Feld, stein: Stein, farbe: number): Feld {
  const neu = feld.map((zeile) => [...zeile]);
  for (const { x, y } of zellenVonStein(stein)) {
    if (y >= 0 && y < HOEHE && x >= 0 && x < BREITE) neu[y]![x] = farbe;
  }
  return neu;
}

export function volleZeilen(feld: Feld): number[] {
  const ergebnis: number[] = [];
  for (let y = 0; y < HOEHE; y++) if (feld[y]!.every((z) => z !== null)) ergebnis.push(y);
  return ergebnis;
}

export function zeilenEntfernen(feld: Feld, zeilen: readonly number[]): Feld {
  if (zeilen.length === 0) return feld;
  const zeilenSet = new Set(zeilen);
  const rest = feld.filter((_, y) => !zeilenSet.has(y));
  const neueLeer: Zelle[][] = Array.from({ length: zeilen.length }, () => Array(BREITE).fill(null));
  return [...neueLeer, ...rest];
}

const PUNKTE_PRO_ZEILEN: Record<number, number> = { 1: 100, 2: 300, 3: 500, 4: 1200 };
const VIERFACH_BONUS_PRO_STUFE = 400;

/** 1/2/3/4 Zeilen ungleich gewichtet, plus Bonus für mehrere Vierfachlöschungen hintereinander. */
export function punkteFuerZeilen(anzahl: number, level: number, vierfachStreakNachher: number): number {
  if (anzahl === 0) return 0;
  let punkte = (PUNKTE_PRO_ZEILEN[anzahl] ?? 0) * level;
  if (anzahl === 4 && vierfachStreakNachher > 1) {
    punkte += VIERFACH_BONUS_PRO_STUFE * level * (vierfachStreakNachher - 1);
  }
  return punkte;
}

/** Zuschlag ab der zweiten Löschung einer Kombo. */
export function punkteFuerKombo(kombo: number, level: number): number {
  return 50 * Math.max(0, Math.min(kombo, KOMBO_DECKEL) - 1) * level;
}

/** Eindrehen lohnt sich auch ohne volle Zeile ein wenig — so probiert man es überhaupt aus. */
export function punkteFuerEindrehen(zeilen: number, level: number): number {
  return (zeilen === 0 ? 50 : 300 * zeilen) * level;
}

/**
 * „Eingedreht": Der Stein kam mit einer Drehung an seinen Platz und kommt
 * dort weder zur Seite noch nach oben wieder heraus. Gilt für alle Teile,
 * nicht nur für das T — eine Regel, die man sehen kann, statt einer Ausnahme.
 */
export function istEingedreht(feld: Feld, stein: Stein, zuletztGedreht: boolean): boolean {
  if (!zuletztGedreht || stein.typ === 'O') return false;
  return !bewegen(feld, stein, -1, 0) && !bewegen(feld, stein, 1, 0) && !bewegen(feld, stein, 0, -1);
}

export function punkteFuerHartesFallen(zellen: number): number {
  return Math.max(0, zellen) * 2;
}

export function punkteFuerWeichesFallen(zellen: number): number {
  return Math.max(0, zellen) * 1;
}

export function levelFuerZeilen(zeilenGesamt: number): number {
  return Math.floor(zeilenGesamt / 10) + 1;
}

/** Breiteste Form in der Startlage — der I-Stein mit vier Zellen. */
export const MAX_TEIL_BREITE = 4;

/**
 * Kantenlänge einer Zelle in den kleinen Kästen für „Halten" und „Nächste".
 *
 * Die Kästen hatten vorher eine **feste** Zellgröße von 11 Pixeln. Der
 * I-Stein ist vier Zellen breit und brauchte damit 4 × 11 + 3 × 2 = 50
 * Pixel — in einem 36 Pixel breiten Kasten ragte er sichtbar heraus und lag
 * über den Nachbarkästen.
 *
 * Gerechnet wird immer mit der **breitesten** Form, nicht mit der des
 * gezeigten Teils: So stehen alle sieben Teile im selben Maßstab
 * nebeneinander, wie in einer echten Vorschau. Sonst wäre der O-Stein
 * doppelt so groß wie der I-Stein.
 */
export function miniZellgroesse(kastenPx: number, luecke: number): number {
  const platz = kastenPx - (MAX_TEIL_BREITE - 1) * luecke;
  return Math.max(1, Math.floor(platz / MAX_TEIL_BREITE));
}

/**
 * Sekunden pro Feld Fallzeit. Bis Level 12 gleichmäßig schneller, danach
 * sanft weiter: Mit dem früheren festen Sockel von 0,1 s änderte sich ab dort
 * gar nichts mehr.
 */
export function fallintervallFuerLevel(level: number): number {
  if (level <= 12) return 1 - (level - 1) * 0.08;
  return Math.max(0.03, 0.12 * 0.85 ** (level - 12));
}

function steinErzeugen(typ: TeilTyp): Stein {
  const form = FORMEN[typ][0];
  const minDy = Math.min(...form.map((v) => v.dy));
  const breite = Math.max(...form.map((v) => v.dx)) + 1;
  return { typ, lage: 0, x: Math.floor((BREITE - breite) / 2), y: -minDy };
}

function beutelMischen(saat: number): { beutel: readonly TeilTyp[]; saat: number } {
  const gemischt = [...ALLE_TEILE];
  let s = saat;
  for (let i = gemischt.length - 1; i > 0; i--) {
    const e = schritt(s);
    s = e.saat;
    const j = Math.floor(e.wert * (i + 1));
    [gemischt[i], gemischt[j]] = [gemischt[j] as TeilTyp, gemischt[i] as TeilTyp];
  }
  return { beutel: gemischt, saat: s };
}

/** Füllt die Warteschlange auf mindestens VORSCHAU_ANZAHL + 1 Einträge auf. */
function nachfuellen(
  beutel: readonly TeilTyp[],
  warteschlange: readonly TeilTyp[],
  saat: number,
): { beutel: readonly TeilTyp[]; warteschlange: readonly TeilTyp[]; saat: number } {
  let b = beutel;
  const w = [...warteschlange];
  let s = saat;
  while (w.length < VORSCHAU_ANZAHL + 1) {
    if (b.length === 0) {
      const neu = beutelMischen(s);
      b = neu.beutel;
      s = neu.saat;
    }
    w.push(b[0]!);
    b = b.slice(1);
  }
  return { beutel: b, warteschlange: w, saat: s };
}

function ausWarteschlangeZiehen(z: Pick<Zustand, 'beutel' | 'warteschlange' | 'saat'>): {
  typ: TeilTyp;
  beutel: readonly TeilTyp[];
  warteschlange: readonly TeilTyp[];
  saat: number;
} {
  const [typ, ...rest] = z.warteschlange;
  const aufgefuellt = nachfuellen(z.beutel, rest, z.saat);
  return { typ: typ!, ...aufgefuellt };
}

export function neuesSpiel(saat: number): Zustand {
  const start = nachfuellen([], [], saat);
  const gezogen = ausWarteschlangeZiehen(start);
  return {
    feld: leeresFeld(),
    aktuell: steinErzeugen(gezogen.typ),
    haltePosition: null,
    halteBenutzt: false,
    warteschlange: gezogen.warteschlange,
    beutel: gezogen.beutel,
    saat: gezogen.saat,
    punkte: 0,
    zeilenGesamt: 0,
    level: 1,
    sperrZeitRest: SPERR_VERZOEGERUNG,
    sperrVerlaengerungenUebrig: MAX_SPERR_VERLAENGERUNGEN,
    fallzeitRest: fallintervallFuerLevel(1),
    vorbei: false,
    vierfachStreak: 0,
    geloescht: { tick: 0, zeilen: [] },
    kombo: 0,
    ohneZeile: 0,
    raeumer: RAEUMER_START,
    zuletztGedreht: false,
    steinNummer: 1,
    ereignis: { tick: 0, art: 'keins', zeilen: 0, eingedreht: false, raeumerDazu: false, levelNeu: false },
    fall: { tick: 0, spalten: [], farbe: 0 },
  };
}

/** Die untersten Reihen wegnehmen. Der fallende Stein weicht nach oben aus, falls ihm etwas entgegenkommt. */
function raeumen(z: Zustand, art: 'raeumer' | 'rettung'): Zustand {
  const anzahl = art === 'raeumer' ? RAEUMER_REIHEN : RETTUNG_REIHEN;
  const zeilen = Array.from({ length: anzahl }, (_, i) => HOEHE - anzahl + i);
  const feld = zeilenEntfernen(z.feld, zeilen);
  let aktuell = z.aktuell;
  while (aktuell && kollidiert(feld, aktuell)) aktuell = { ...aktuell, y: aktuell.y - 1 };
  return {
    ...z,
    feld,
    aktuell,
    raeumer: z.raeumer - 1,
    zuletztGedreht: false,
    sperrZeitRest: SPERR_VERZOEGERUNG,
    geloescht: { tick: z.geloescht.tick + 1, zeilen: zeilen.map((y) => ({ y, farben: z.feld[y]! })) },
    ereignis: { tick: z.ereignis.tick + 1, art, zeilen: 0, eingedreht: false, raeumerDazu: false, levelNeu: false },
  };
}

/** Geht nur, wenn einer da ist und unten überhaupt etwas liegt — sonst wäre er verschenkt. */
export function kannRaeumen(z: Zustand): boolean {
  return !z.vorbei && z.raeumer > 0 && z.feld[HOEHE - 1]!.some((c) => c !== null);
}

export function raeumerEinsetzen(z: Zustand): Zustand {
  return kannRaeumen(z) ? raeumen(z, 'raeumer') : z;
}

function einrasten(z: Zustand): Zustand {
  if (!z.aktuell) return z;
  const eingebettet = steinEinbetten(z.feld, z.aktuell, FARB_INDEX[z.aktuell.typ]);
  const zeilen = volleZeilen(eingebettet);
  const feld = zeilenEntfernen(eingebettet, zeilen);

  const zeilenGesamt = z.zeilenGesamt + zeilen.length;
  const level = levelFuerZeilen(zeilenGesamt);
  /*
   * Die Serie reißt nur durch eine **kleinere** Löschung. Früher setzte sie
   * jeder Stein ohne volle Zeile zurück — zwischen zwei Vierfachen liegen
   * aber immer mindestens zehn solche Steine, der Bonus kam also nie vor.
   */
  const vierfachStreak = zeilen.length === 4 ? z.vierfachStreak + 1 : zeilen.length > 0 ? 0 : z.vierfachStreak;
  const eingedreht = istEingedreht(z.feld, z.aktuell, z.zuletztGedreht);
  const ohneZeile = zeilen.length > 0 ? 0 : z.ohneZeile + 1;
  const kombo = zeilen.length > 0 ? z.kombo + 1 : ohneZeile > KOMBO_PAUSE ? 0 : z.kombo;
  const punkte =
    z.punkte +
    punkteFuerZeilen(zeilen.length, z.level, vierfachStreak) +
    (eingedreht ? punkteFuerEindrehen(zeilen.length, z.level) : 0) +
    (zeilen.length > 0 ? punkteFuerKombo(kombo, z.level) : 0);
  const verdient =
    zeilen.length === 4 ||
    (eingedreht && zeilen.length > 0) ||
    (zeilen.length > 0 && kombo === KOMBO_FUER_RAEUMER);
  const raeumer = verdient ? Math.min(RAEUMER_MAX, z.raeumer + 1) : z.raeumer;

  const gezogen = ausWarteschlangeZiehen(z);
  const neuerStein = steinErzeugen(gezogen.typ);
  const voll = kollidiert(feld, neuerStein);
  // Ein Räumer rettet von selbst: Er soll nicht in dem Augenblick verfallen, in dem man ihn braucht.
  const vorbei = voll && raeumer === 0;

  const danach: Zustand = {
    ...z,
    feld,
    aktuell: vorbei ? null : neuerStein,
    haltePosition: z.haltePosition,
    halteBenutzt: false,
    warteschlange: gezogen.warteschlange,
    beutel: gezogen.beutel,
    saat: gezogen.saat,
    punkte,
    zeilenGesamt,
    level,
    sperrZeitRest: SPERR_VERZOEGERUNG,
    sperrVerlaengerungenUebrig: MAX_SPERR_VERLAENGERUNGEN,
    fallzeitRest: fallintervallFuerLevel(level),
    vorbei,
    vierfachStreak,
    // Nur bei einer echten Löschung neu setzen. Bei einem Zug ohne volle
    // Zeile bleibt der alte Eintrag stehen, sein `tick` ändert sich nicht —
    // die Anzeige lässt die Animation dann einfach auslaufen, statt sie bei
    // jedem einzelnen abgelegten Stein neu zu starten.
    geloescht:
      zeilen.length > 0
        ? {
            tick: z.geloescht.tick + 1,
            zeilen: zeilen.map((y) => ({ y, farben: eingebettet[y]! })),
          }
        : z.geloescht,
    kombo,
    ohneZeile,
    raeumer,
    zuletztGedreht: false,
    steinNummer: z.steinNummer + 1,
    ereignis: {
      tick: z.ereignis.tick + 1,
      art: zeilen.length > 0 ? 'zeilen' : 'abgelegt',
      zeilen: zeilen.length,
      eingedreht,
      raeumerDazu: raeumer > z.raeumer,
      levelNeu: level > z.level,
    },
  };
  return voll && !vorbei ? raeumen(danach, 'rettung') : danach;
}

function verlaengereWennAmBoden(z: Zustand): Zustand {
  if (!z.aktuell) return z;
  const amBoden = bewegen(z.feld, z.aktuell, 0, 1) === null;
  if (!amBoden) return z;
  if (z.sperrVerlaengerungenUebrig <= 0) return z; // Deckel erreicht — Zeit läuft ungebremst weiter
  return { ...z, sperrZeitRest: SPERR_VERZOEGERUNG, sperrVerlaengerungenUebrig: z.sperrVerlaengerungenUebrig - 1 };
}

function haltenAnwenden(z: Zustand): Zustand {
  if (!z.aktuell || z.halteBenutzt) return z;
  // Oben ist kein Platz für den anderen Stein: Dann bleibt alles, wie es ist, statt ihn im Stapel stecken zu lassen.
  if (kollidiert(z.feld, steinErzeugen(z.haltePosition ?? z.warteschlange[0]!))) return z;

  if (z.haltePosition === null) {
    const gezogen = ausWarteschlangeZiehen(z);
    return {
      ...z,
      aktuell: steinErzeugen(gezogen.typ),
      haltePosition: z.aktuell.typ,
      halteBenutzt: true,
      warteschlange: gezogen.warteschlange,
      beutel: gezogen.beutel,
      saat: gezogen.saat,
      sperrZeitRest: SPERR_VERZOEGERUNG,
      sperrVerlaengerungenUebrig: MAX_SPERR_VERLAENGERUNGEN,
      fallzeitRest: fallintervallFuerLevel(z.level),
      zuletztGedreht: false,
      steinNummer: z.steinNummer + 1,
    };
  }

  return {
    ...z,
    aktuell: steinErzeugen(z.haltePosition),
    haltePosition: z.aktuell.typ,
    halteBenutzt: true,
    sperrZeitRest: SPERR_VERZOEGERUNG,
    sperrVerlaengerungenUebrig: MAX_SPERR_VERLAENGERUNGEN,
    fallzeitRest: fallintervallFuerLevel(z.level),
    zuletztGedreht: false,
    steinNummer: z.steinNummer + 1,
  };
}

/** Eine einzelne Eingabe verarbeiten — Bewegen, Drehen, Fallen, Halten. */
export function aktionAnwenden(z: Zustand, aktion: Aktion): Zustand {
  if (z.vorbei || !z.aktuell) return z;

  if (aktion === 'halten') return haltenAnwenden(z);

  if (aktion === 'hartFallen') {
    const ziel = geisterStein(z.feld, z.aktuell);
    const zellen = ziel.y - z.aktuell.y;
    const oben = new Map<number, number>();
    for (const p of zellenVonStein(z.aktuell)) oben.set(p.x, Math.min(p.y, oben.get(p.x) ?? HOEHE));
    return einrasten({
      ...z,
      aktuell: ziel,
      zuletztGedreht: z.zuletztGedreht && zellen === 0,
      punkte: z.punkte + punkteFuerHartesFallen(zellen),
      fall: {
        tick: z.fall.tick + 1,
        spalten: [...oben].map(([x, y]) => ({ x, von: Math.max(0, y), bis: Math.max(0, y) + zellen })),
        farbe: FARB_INDEX[z.aktuell.typ],
      },
    });
  }

  if (aktion === 'weichFallen') {
    const runter = bewegen(z.feld, z.aktuell, 0, 1);
    if (!runter) return z;
    return verlaengereWennAmBoden({
      ...z,
      aktuell: runter,
      zuletztGedreht: false,
      punkte: z.punkte + punkteFuerWeichesFallen(1),
      fallzeitRest: fallintervallFuerLevel(z.level),
    });
  }

  const neuerStein =
    aktion === 'links'
      ? bewegen(z.feld, z.aktuell, -1, 0)
      : aktion === 'rechts'
        ? bewegen(z.feld, z.aktuell, 1, 0)
        : aktion === 'drehenUhr'
          ? rotieren(z.feld, z.aktuell, 1)
          : rotieren(z.feld, z.aktuell, -1);

  if (!neuerStein) return z;
  const gedreht = aktion === 'drehenUhr' || aktion === 'drehenGegenUhr';
  return verlaengereWennAmBoden({ ...z, aktuell: neuerStein, zuletztGedreht: gedreht });
}

/**
 * Zeit vergehen lassen: Schwerkraft und Lock-Delay. Wird jeden Spieltakt
 * mit der vergangenen Zeit aufgerufen.
 */
export function zeitFortschritt(z: Zustand, dt: number): Zustand {
  if (z.vorbei || !z.aktuell) return z;

  const amBoden = bewegen(z.feld, z.aktuell, 0, 1) === null;

  if (!amBoden) {
    let stein = z.aktuell;
    let fallzeitRest = z.fallzeitRest - dt;
    while (fallzeitRest <= 0) {
      const naechster = bewegen(z.feld, stein, 0, 1);
      if (!naechster) {
        fallzeitRest = 0;
        break;
      }
      stein = naechster;
      fallzeitRest += fallintervallFuerLevel(z.level);
    }
    const gefallen = stein !== z.aktuell;
    return {
      ...z,
      aktuell: stein,
      fallzeitRest,
      zuletztGedreht: z.zuletztGedreht && !gefallen,
      sperrZeitRest: SPERR_VERZOEGERUNG,
    };
  }

  const sperrZeitRest = z.sperrZeitRest - dt;
  if (sperrZeitRest > 0) return { ...z, sperrZeitRest };
  return einrasten(z);
}
