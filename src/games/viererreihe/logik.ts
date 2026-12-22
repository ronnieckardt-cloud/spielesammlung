/**
 * Drop Four: Steine in Spalten fallen lassen, vier in einer Reihe gewinnt.
 * Das erste Spiel der Sammlung, bei dem ein Gegner zurückspielt — die
 * Rechenkunst des Computers steht getrennt in `gegner.ts`.
 *
 * Der Name ist bewusst nicht „Vier gewinnt": Das ist in Deutschland ein
 * geschützter Handelsname für genau dieses Spiel. Dieselbe Überlegung wie
 * bei Pair Up.
 *
 * Reine Logik, kein React.
 */

export const SPALTEN = 7;
export const ZEILEN = 6;

/** 0 = Mensch, 1 = Computer, null = leer. */
export type Spieler = 0 | 1;
export type Zelle = Spieler | null;
/** `feld[y][x]`, y = 0 ist **oben**. */
export type Feld = readonly (readonly Zelle[])[];
export type Punkt = { x: number; y: number };

/** Sechs Gegner, vom Anfänger bis zum Meister — ihre Eigenarten stehen in `gegner.ts`. */
export const STUFEN = ['winzig', 'locker', 'leicht', 'mittel', 'schwer', 'meister'] as const;
export type Stufe = (typeof STUFEN)[number];

export type Zustand = {
  feld: Feld;
  amZug: Spieler;
  gewinner: Spieler | null;
  /** Die vier Steine, die den Sieg bringen — für die Hervorhebung. */
  gewinnlinie: readonly Punkt[] | null;
  unentschieden: boolean;
  /** Züge des Menschen, für die Punktewertung. */
  zuege: number;
  stufe: Stufe;
  vorbei: boolean;
  punkte: number;
  /** Zuletzt gelegter Stein — die Anzeige lässt ihn hineinfallen. */
  letzter: Punkt | null;
  /** Wie oft sich noch ein Zug zurücknehmen lässt. */
  joker: number;
  /** Der Stand vor dem letzten eigenen Zug. */
  davor: Zustand | null;
  /**
   * Der Computer hat vier, aber es ist noch ein Rückgängig da. Die Partie ist
   * dann noch nicht zu Ende — sonst verfiele es genau in dem Augenblick, in dem
   * man es braucht. `aufgeben` beendet sie.
   */
  letzteChance: boolean;
};

export function leeresFeld(): Feld {
  return Array.from({ length: ZEILEN }, () => Array<Zelle>(SPALTEN).fill(null));
}

export function neuesSpiel(stufe: Stufe): Zustand {
  return {
    feld: leeresFeld(),
    // Der Mensch fängt immer an. Das ist ein kleiner Vorteil, und genau den
    // soll ein Kind gegen einen rechnenden Gegner auch haben.
    amZug: 0,
    gewinner: null,
    gewinnlinie: null,
    unentschieden: false,
    zuege: 0,
    stufe,
    vorbei: false,
    punkte: 0,
    letzter: null,
    joker: 1,
    davor: null,
    letzteChance: false,
  };
}

/** In welcher Zeile ein Stein in dieser Spalte landen würde, sonst null. */
export function einwurfZeile(feld: Feld, x: number): number | null {
  if (x < 0 || x >= SPALTEN) return null;
  for (let y = ZEILEN - 1; y >= 0; y--) {
    if (feld[y]![x] === null) return y;
  }
  return null;
}

/** Alle Spalten, in die noch ein Stein passt. */
export function moeglicheSpalten(feld: Feld): number[] {
  const spalten: number[] = [];
  for (let x = 0; x < SPALTEN; x++) if (einwurfZeile(feld, x) !== null) spalten.push(x);
  return spalten;
}

/** Die vier Richtungen, in denen eine Viererreihe liegen kann. */
const RICHTUNGEN: readonly Punkt[] = [
  { x: 1, y: 0 }, // waagerecht
  { x: 0, y: 1 }, // senkrecht
  { x: 1, y: 1 }, // diagonal ab
  { x: 1, y: -1 }, // diagonal auf
];

/**
 * Prüft nur von der zuletzt gelegten Stelle aus — eine Viererreihe kann
 * ohne den neuen Stein gar nicht entstanden sein. Das ganze Feld abzusuchen
 * wäre bei jedem Zug der Rechenkunst deutlich teurer.
 */
export function gewinnlinieAb(feld: Feld, x: number, y: number): Punkt[] | null {
  const wer = feld[y]?.[x];
  if (wer === null || wer === undefined) return null;

  for (const richtung of RICHTUNGEN) {
    const linie: Punkt[] = [{ x, y }];
    // In beide Richtungen weiterzählen, solange dieselbe Farbe liegt.
    for (const vorzeichen of [1, -1]) {
      let px = x + richtung.x * vorzeichen;
      let py = y + richtung.y * vorzeichen;
      while (feld[py]?.[px] === wer) {
        linie.push({ x: px, y: py });
        px += richtung.x * vorzeichen;
        py += richtung.y * vorzeichen;
      }
    }
    if (linie.length >= 4) {
      // Sortiert, damit die Anzeige die Linie sauber zeichnen kann.
      linie.sort((a, b) => a.x - b.x || a.y - b.y);
      return linie;
    }
  }
  return null;
}

export function feldVoll(feld: Feld): boolean {
  return feld[0]!.every((zelle) => zelle !== null);
}

/** Einen Stein setzen, ohne Regelprüfung — für die Rechenkunst in `gegner.ts`. */
export function feldMitStein(feld: Feld, x: number, y: number, wer: Spieler): Feld {
  return feld.map((zeile, zy) => (zy === y ? zeile.map((z, zx) => (zx === x ? wer : z)) : zeile));
}

export const GRUNDPUNKTE: Record<Stufe, number> = {
  winzig: 50, locker: 90, leicht: 150, mittel: 400, schwer: 900, meister: 1300,
};
/**
 * Zuschlag je gespartem Zug. So bemessen, dass ein Sieg immer mehr bringt als jeder
 * Sieg gegen einen schwächeren Gegner — daran liest der Startbildschirm ab, wen man
 * schon geschlagen hat, ohne dass das Spiel selbst etwas speichern müsste.
 */
const ZUGPUNKTE: Record<Stufe, number> = {
  winzig: 1, locker: 2, leicht: 4, mittel: 10, schwer: 23, meister: 5,
};

/**
 * Punkte einer Partie. Ein Sieg auf der schweren Stufe muss deutlich mehr
 * wert sein als einer auf der leichten — sonst lohnt es sich, immer auf
 * „leicht" zu spielen, und die Bestenliste sagt nichts mehr aus.
 *
 * Ein schneller Sieg zählt zusätzlich: Mit vier Zügen geht es frühestens,
 * mit 21 ist das Feld voll.
 */
export function punkteFuer(stufe: Stufe, zuege: number, ergebnis: 'gewonnen' | 'verloren' | 'unentschieden', mitHilfe = false): number {
  if (ergebnis === 'verloren') return 0;
  const grund = GRUNDPUNKTE[stufe];
  if (ergebnis === 'unentschieden') return Math.round(grund / 3);
  // Wer zurückgenommen hat, bekommt den Sieg, aber nicht den Zuschlag fürs Tempo.
  const zuegeBonus = mitHilfe ? 0 : Math.max(0, 21 - zuege) * ZUGPUNKTE[stufe];
  return grund + zuegeBonus;
}

/**
 * Einen Stein einwerfen. Gibt den Zustand unverändert zurück, wenn der Zug
 * nicht erlaubt ist — die Anzeige muss also nichts selbst prüfen.
 */
export function einwerfen(z: Zustand, x: number): Zustand {
  if (z.vorbei || z.letzteChance) return z;
  const y = einwurfZeile(z.feld, x);
  if (y === null) return z;

  const wer = z.amZug;
  const feld = feldMitStein(z.feld, x, y, wer);
  const linie = gewinnlinieAb(feld, x, y);
  const zuege = wer === 0 ? z.zuege + 1 : z.zuege;
  const letzter = { x, y };
  const davor = wer === 0 ? { ...z, davor: null } : z.davor;

  if (linie && wer === 1 && z.joker > 0) {
    return { ...z, feld, letzter, zuege, davor, gewinner: 1, gewinnlinie: linie, letzteChance: true };
  }

  if (linie) {
    return {
      ...z,
      feld,
      letzter,
      davor,
      zuege,
      gewinner: wer,
      gewinnlinie: linie,
      vorbei: true,
      punkte: punkteFuer(z.stufe, zuege, wer === 0 ? 'gewonnen' : 'verloren', z.joker === 0),
    };
  }

  if (feldVoll(feld)) {
    return {
      ...z,
      feld,
      letzter,
      davor,
      zuege,
      unentschieden: true,
      vorbei: true,
      punkte: punkteFuer(z.stufe, zuege, 'unentschieden'),
    };
  }

  return { ...z, feld, letzter, davor, zuege, amZug: wer === 0 ? 1 : 0 };
}

export function kannZurueck(z: Zustand): boolean {
  return z.joker > 0 && z.davor !== null && !z.vorbei && (z.amZug === 0 || z.letzteChance);
}

/** Nimmt den letzten eigenen Zug samt Antwort des Computers zurück. */
export function zurueck(z: Zustand): Zustand {
  if (!kannZurueck(z)) return z;
  return { ...z.davor!, joker: z.joker - 1, davor: null };
}

/** Schlägt die letzte Chance aus — erst dann ist die Partie verloren. */
export function aufgeben(z: Zustand): Zustand {
  if (!z.letzteChance) return z;
  return { ...z, letzteChance: false, vorbei: true, punkte: 0 };
}
