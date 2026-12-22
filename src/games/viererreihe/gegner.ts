import { rng, saatAus } from '../../core/rng';
import { SPALTEN, ZEILEN } from './logik';
import type { Feld, Spieler, Stufe } from './logik';

/**
 * Die Computergegner für Drop Four.
 *
 * Verfahren: Minimax mit Alpha-Beta-Beschneidung. Gerechnet wird auf **einem** flachen
 * Brett, in das Steine gesetzt und wieder herausgenommen werden. Die erste Fassung
 * kopierte je Zug das ganze Feld; damit war bei sechs Halbzügen Schluss.
 *
 * Alles rein und ohne React, damit es sich ohne Browser testen lässt.
 */

/** Bewertung einer sicher gewonnenen Stellung. */
const SIEG = 1_000_000;

export type Art = {
  name: string;
  spruch: string;
  /** So viele Halbzüge denkt er voraus. */
  tiefe: number;
  /**
   * Um so viel darf ein Zug schlechter sein und trotzdem gewählt werden. Ohne
   * Streuung spielt er bei gleicher Lage immer dieselbe Partie.
   */
  nachsicht: number;
  /**
   * Wie oft er gar nicht aufpasst und irgendwohin setzt. Ein Gegner, der jeden
   * Dreier blockt, ist für ein Kind am Anfang schon nicht zu schlagen — den
   * eigenen Vierer lässt aber keiner liegen, das wirkte kaputt.
   */
  traeumt: number;
  /** Rechnet weiter, solange es wenig kostet — das Endspiel dann bis zum Schluss. */
  gruendlich?: boolean;
};

export const GEGNERARTEN: Record<Stufe, Art> = {
  winzig: { name: 'Pip', spruch: 'Träumt gern mal vor sich hin.', tiefe: 2, nachsicht: 40, traeumt: 0.6 },
  locker: { name: 'Nela', spruch: 'Passt meistens auf.', tiefe: 2, nachsicht: 30, traeumt: 0.22 },
  leicht: { name: 'Bruno', spruch: 'Übersieht keinen Dreier, plant aber nicht.', tiefe: 2, nachsicht: 30, traeumt: 0 },
  mittel: { name: 'Zara', spruch: 'Denkt zwei Züge voraus.', tiefe: 4, nachsicht: 0, traeumt: 0 },
  schwer: { name: 'Kubo', spruch: 'Denkt vier Züge voraus und stellt Fallen.', tiefe: 8, nachsicht: 0, traeumt: 0 },
  meister: { name: 'Orakel', spruch: 'Sieht fünf Züge voraus. Viel Glück.', tiefe: 10, nachsicht: 0, traeumt: 0, gruendlich: true },
};

const GEGNER = (wer: Spieler): Spieler => (wer === 0 ? 1 : 0);

/**
 * Alle 69 Vierer-Fenster des Bretts, einmal vorab berechnet.
 *
 * Die Stellungsbewertung läuft im innersten Teil der Suche und wird
 * zehntausendfach aufgerufen — die Fensterliste bei jedem Aufruf neu
 * aufzubauen wäre der teuerste Einzelposten überhaupt.
 */
const FENSTER: Int8Array = (() => {
  const richtungen = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 1, y: -1 },
  ];
  const alle: { x: number; y: number }[][] = [];
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < SPALTEN; x++) {
      for (const r of richtungen) {
        const fenster = [0, 1, 2, 3].map((i) => ({ x: x + r.x * i, y: y + r.y * i }));
        if (fenster.every((p) => p.x >= 0 && p.x < SPALTEN && p.y >= 0 && p.y < 6)) {
          alle.push(fenster);
        }
      }
    }
  }
  return Int8Array.from(alle.flat().map((p) => p.y * SPALTEN + p.x));
})();

/**
 * Stellungsbewertung aus Sicht von `ich`. Positiv heißt gut für `ich`.
 *
 * Gezählt wird über Vierer-Fenster: Ein Fenster mit drei eigenen Steinen
 * und einer Lücke ist viel wert, eines mit gemischten Farben gar nichts
 * (dort kann nie eine Viererreihe entstehen).
 *
 * Die Drohungen des Gegners wiegen **etwas** schwerer als die eigenen Chancen. Mit
 * dem früheren großen Übergewicht (80 gegen 50) spielte er umso verzagter, je weiter
 * er vorausdachte.
 */
export function bewerten(feld: Feld, ich: Spieler): number {
  return brettWert(brettAus(feld), ich);
}

/** Leere Zelle auf dem flachen Brett. */
const LEER = 2;

function brettAus(feld: Feld): Int8Array {
  const b = new Int8Array(SPALTEN * ZEILEN);
  for (let y = 0; y < ZEILEN; y++) for (let x = 0; x < SPALTEN; x++) b[y * SPALTEN + x] = feld[y]![x] ?? LEER;
  return b;
}

/** Durch wie viele Fenster eine Zelle läuft — in der Mitte des Bretts am meisten. */
const LINIEN = new Int8Array(SPALTEN * ZEILEN);
for (const feld of FENSTER) LINIEN[feld] = LINIEN[feld]! + 1;

/** Wert eines Fensters nach eigenen und fremden Steinen; gemischte zählen nichts. */
const MEINE = [0, 0, 10, 50, 0];
const SEINE = [0, 0, -10, -55, 0];

/**
 * Wie viel eine Lücke in einem Dreier wert ist. Am Ende füllen sich die Spalten
 * abwechselnd, und dann bekommt der Anfangende (der Mensch) die ungeraden Zeilen von
 * unten, der Zweite die geraden. Ohne diese Unterscheidung brachte Vorausdenken fast
 * nichts: Sechs Halbzüge gewannen gegen vier nur so oft, wie sie verloren.
 */
function zeilenwert(feld: number, wer: Spieler): number {
  const vonUnten = ZEILEN - Math.floor(feld / SPALTEN);
  if (vonUnten === 1) return 1;
  return vonUnten % 2 === (wer === 0 ? 1 : 0) ? 2.5 : 0.8;
}

function brettWert(b: Int8Array, ich: Spieler): number {
  let wert = 0;
  for (let i = 0; i < b.length; i++) {
    if (b[i] === ich) wert += LINIEN[i]!;
    else if (b[i] !== LEER) wert -= LINIEN[i]!;
  }
  for (let i = 0; i < FENSTER.length; i += 4) {
    let meine = 0;
    let seine = 0;
    let luecke = 0;
    for (let k = 0; k < 4; k++) {
      const feld = FENSTER[i + k]!;
      const wer = b[feld];
      if (wer === ich) meine++;
      else if (wer !== LEER) seine++;
      else luecke = feld;
    }
    if (seine === 0) wert += meine === 3 ? MEINE[3]! * zeilenwert(luecke, ich) : MEINE[meine]!;
    else if (meine === 0) wert += seine === 3 ? SEINE[3]! * zeilenwert(luecke, GEGNER(ich)) : SEINE[seine]!;
  }
  return wert;
}

/** Macht der Stein an (x, y) vier? Er muss schon liegen. */
function macht4(b: Int8Array, x: number, y: number, wer: Spieler): boolean {
  for (let r = 0; r < 4; r++) {
    const dx = r === 1 ? 0 : 1;
    const dy = r === 0 ? 0 : r === 3 ? -1 : 1;
    let zahl = 1;
    for (let px = x + dx, py = y + dy; px < SPALTEN && py >= 0 && py < ZEILEN && b[py * SPALTEN + px] === wer; px += dx, py += dy) zahl++;
    for (let px = x - dx, py = y - dy; px >= 0 && py >= 0 && py < ZEILEN && b[py * SPALTEN + px] === wer; px -= dx, py -= dy) zahl++;
    if (zahl >= 4) return true;
  }
  return false;
}

function landung(b: Int8Array, x: number): number {
  for (let y = ZEILEN - 1; y >= 0; y--) if (b[y * SPALTEN + x] === LEER) return y;
  return -1;
}

/**
 * Zugreihenfolge: von der Mitte nach außen. Alpha-Beta beschneidet umso mehr, je
 * früher der beste Zug geprüft wird — hier ist das fast immer ein mittlerer.
 */
const REIHENFOLGE = [3, 2, 4, 1, 5, 0, 6];

/**
 * Schon gerechnete Stellungen. Verschiedene Zugfolgen führen ständig auf dasselbe
 * Brett; ohne dieses Gedächtnis rechnete der Meister jede davon neu und brauchte bis
 * zu 2,5 Sekunden. Gilt nur für **einen** Zug und wird davor geleert.
 */
type Eintrag = { tiefe: number; wert: number; grenze: -1 | 0 | 1; x: number };
const gedaechtnis = new Map<number, Eintrag>();
/** Gezählte Stellungen: ein Maß für den Aufwand, das auf jedem Gerät dieselbe Partie ergibt — eine Uhr nicht. */
let knoten = 0;
/** Unter diesem Aufwand geht es noch zwei Halbzüge tiefer. */
const NOCH_TIEFER = 45_000;

/** Zweierpotenz je Zelle; 42 Zellen plus Belegung passen genau in eine Zahl. */
const KENNZAHL = (b: Int8Array): number => {
  let k = 0;
  for (let x = 0; x < SPALTEN; x++) {
    // Je Spalte sieben Bit: die Steine von unten nach oben, darüber eine Eins als Deckel.
    let spalte = 1;
    for (let y = 0; y < ZEILEN; y++) {
      const wer = b[y * SPALTEN + x]!;
      if (wer !== LEER) spalte = spalte * 2 + wer;
    }
    k = k * 128 + spalte;
  }
  return k;
};

/**
 * Minimax mit Alpha-Beta, aus Sicht dessen, der am Zug ist (Negamax).
 *
 * Ein Sieg wird um die Resttiefe erhöht: Ein Sieg in zwei Zügen ist mehr wert als
 * derselbe in vier — sonst schiebt der Computer ihn beliebig vor sich her.
 */
function suchen(b: Int8Array, tiefe: number, alpha: number, beta: number, wer: Spieler, ich: Spieler): number {
  knoten++;
  if (tiefe === 0) return wer === ich ? brettWert(b, ich) : -brettWert(b, ich);

  // Zuerst nach einem sofortigen Vierer sehen: Das spart den ganzen Ast darunter.
  let frei = 0;
  for (const x of REIHENFOLGE) {
    const y = landung(b, x);
    if (y < 0) continue;
    frei++;
    b[y * SPALTEN + x] = wer;
    const sieg = macht4(b, x, y, wer);
    b[y * SPALTEN + x] = LEER;
    if (sieg) return SIEG + tiefe;
  }
  if (frei === 0) return 0; // unentschieden

  const merken = tiefe >= 3;
  const k = merken ? KENNZAHL(b) : 0;
  const alt = merken ? gedaechtnis.get(k) : undefined;
  if (alt && alt.tiefe === tiefe) {
    if (alt.grenze === 0) return alt.wert;
    if (alt.grenze === 1 && alt.wert >= beta) return alt.wert;
    if (alt.grenze === -1 && alt.wert <= alpha) return alt.wert;
  }

  const alphaVorher = alpha;
  let beste = -Infinity;
  let besterX = -1;
  // Was hier schon einmal der beste Zug war, zuerst prüfen.
  const zuerst = alt ? alt.x : -1;
  for (let n = zuerst < 0 ? 0 : -1; n < SPALTEN; n++) {
    const x = n < 0 ? zuerst : REIHENFOLGE[n]!;
    if (n >= 0 && x === zuerst) continue;
    const y = landung(b, x);
    if (y < 0) continue;
    b[y * SPALTEN + x] = wer;
    const wert = -suchen(b, tiefe - 1, -beta, -alpha, GEGNER(wer), ich);
    b[y * SPALTEN + x] = LEER;
    if (wert > beste) {
      beste = wert;
      besterX = x;
    }
    if (wert > alpha) alpha = wert;
    if (alpha >= beta) break;
  }
  if (merken) {
    gedaechtnis.set(k, { tiefe, wert: beste, grenze: beste <= alphaVorher ? -1 : beste >= beta ? 1 : 0, x: besterX });
  }
  return beste;
}

/**
 * Der Zug des Computers.
 *
 * `saat` macht die Auswahl wiederholbar — `Math.random` ist im Projekt unerwünscht.
 */
export function besterZug(feld: Feld, ich: Spieler, stufe: Stufe, saat: number): number | null {
  const art = GEGNERARTEN[stufe];
  const b = brettAus(feld);
  const spalten = REIHENFOLGE.filter((x) => landung(b, x) >= 0);
  if (spalten.length === 0) return null;
  const zufall = rng(saatAus('viererreihe-zug', saat));

  for (const x of spalten) {
    const i = landung(b, x) * SPALTEN + x;
    b[i] = ich;
    const sieg = macht4(b, x, (i - x) / SPALTEN, ich);
    b[i] = LEER;
    if (sieg) return x;
  }

  if (art.traeumt > 0 && zufall.zahl() < art.traeumt) return spalten[zufall.ganzzahl(spalten.length)]!;

  gedaechtnis.clear();
  knoten = 0;
  // Flach vorrechnen: Das kostet fast nichts und verrät die guten Züge für die tiefe Suche.
  for (let t = 4; t < art.tiefe; t += 2) suchen(b, t, -Infinity, Infinity, ich, ich);
  let tiefe = art.tiefe;
  if (art.gruendlich) {
    const leer = b.reduce((n, wer) => n + (wer === LEER ? 1 : 0), 0);
    while (tiefe < leer && knoten < NOCH_TIEFER) {
      suchen(b, tiefe, -Infinity, Infinity, ich, ich);
      if (knoten < NOCH_TIEFER) tiefe += 2;
    }
    tiefe = Math.min(tiefe, leer);
  }

  // Ohne Streuung reicht ein enges Suchfenster: Ein Zug muss nur besser sein als der
  // bisher beste. Mit Streuung braucht es die genauen Werte aller Züge.
  let alpha = -Infinity;
  const werte = spalten.map((x) => {
    const i = landung(b, x) * SPALTEN + x;
    b[i] = ich;
    const wert = -suchen(b, tiefe - 1, -Infinity, art.nachsicht > 0 ? Infinity : -alpha, GEGNER(ich), ich);
    b[i] = LEER;
    if (wert > alpha) alpha = wert;
    return wert;
  });

  const beste = Math.max(...werte);
  // Eine nötige Abwehr nie verstreuen.
  const schwelle = Math.abs(beste) >= SIEG ? 0 : art.nachsicht;
  const infrage = art.nachsicht > 0 ? spalten.filter((_, i) => werte[i]! >= beste - schwelle) : [spalten[werte.indexOf(beste)]!];
  return infrage[zufall.ganzzahl(infrage.length)]!;
}
