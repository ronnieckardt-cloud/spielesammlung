/**
 * Jedes Level ein eigenes Labyrinth, aus der Levelnummer gebaut.
 *
 * Die Gänge liegen auf den ungeraden Koordinaten eines Gitters von 17 × 19,
 * dazwischen stehen Wände. Gebaut wird nur die linke Hälfte, die rechte ist
 * ihr Spiegelbild. Drei Zusagen, die `erzeuger.test.ts` für viele Level prüft:
 *
 * - alles hängt zusammen,
 * - **keine Sackgasse** — wer hineinläuft und verfolgt wird, wäre sonst
 *   verloren, ohne etwas falsch gemacht zu haben,
 * - jeder Gang ist genau ein Feld breit. Im alten Labyrinth gab es große
 *   Hallen, in denen man sich weder verstecken noch jemanden abschneiden konnte.
 */
import { rng, saatAus } from '../../core/rng';
import { labyrinthParsen } from './labyrinth';
import type { Labyrinth } from './labyrinth';

export const SPALTEN = 17;
export const REIHEN = 19;
const KNOTEN_X = 4; // linke Hälfte: x = 1, 3, 5, 7
const KNOTEN_Y = 9;
/** Reihe des Tunnels und der Geister (als Knotenreihe). */
const MITTE = 4;
const START = 6;

type Kante = readonly [number, number, number, number]; // Zelle zwischen zwei Knoten: x, y und die beiden Knotennummern

const nr = (c: number, r: number) => r * KNOTEN_X + c;

function alleKanten(): Kante[] {
  const liste: Kante[] = [];
  for (let r = 0; r < KNOTEN_Y; r++) {
    for (let c = 0; c < KNOTEN_X; c++) {
      if (c + 1 < KNOTEN_X) liste.push([2 * c + 2, 2 * r + 1, nr(c, r), nr(c + 1, r)]);
      if (r + 1 < KNOTEN_Y) liste.push([2 * c + 1, 2 * r + 2, nr(c, r), nr(c, r + 1)]);
      // Über die Spiegelachse zum eigenen Gegenstück.
      if (c === KNOTEN_X - 1) liste.push([8, 2 * r + 1, nr(c, r), nr(c, r)]);
    }
  }
  return liste;
}

function versuch(saat: number): { zeilen: string[]; pfeiler: number } {
  const zufall = rng(saat);
  const kanten = alleKanten();
  for (let i = kanten.length - 1; i > 0; i--) {
    const j = Math.floor(zufall.zahl() * (i + 1));
    [kanten[i], kanten[j]] = [kanten[j]!, kanten[i]!];
  }
  const offen = new Set<Kante>();
  // Immer offen: die beiden Querverbindungen bei den Geistern und die am Start.
  for (const k of kanten) if (k[0] === 8 && [MITTE - 1, MITTE, START].includes((k[1] - 1) / 2)) offen.add(k);

  // Spannbaum: erst einmal hängt alles zusammen.
  const gruppe = Array.from({ length: KNOTEN_X * KNOTEN_Y }, (_, i) => i);
  const wurzel = (i: number): number => (gruppe[i] === i ? i : (gruppe[i] = wurzel(gruppe[i]!)));
  for (const k of kanten) {
    const [a, b] = [wurzel(k[2]), wurzel(k[3])];
    if (a !== b) {
      gruppe[a] = b;
      offen.add(k);
    }
  }
  const grad = (n: number) =>
    [...offen].filter((k) => k[2] === n || k[3] === n).length + (n === nr(0, MITTE) ? 1 : 0); // der Tunnel zählt mit
  // Dann jede Sackgasse aufbrechen.
  for (let n = 0; n < gruppe.length; n++) {
    while (grad(n) < 2) {
      const neu = kanten.filter((k) => !offen.has(k) && (k[2] === n || k[3] === n));
      // Am liebsten zu einem Knoten, der selbst noch eine Verbindung braucht: So bleiben die Gänge lang.
      neu.sort((a, b) => grad(a[2] === n ? a[3] : a[2]) - grad(b[2] === n ? b[3] : b[2]));
      offen.add(neu[0]!);
    }
  }
  // Ein paar Abkürzungen mehr, damit man an einer Ecke immer eine Wahl hat.
  let mehr = 5;
  for (const k of kanten) if (mehr > 0 && !offen.has(k) && grad(k[2]) < 3 && grad(k[3]) < 3) (offen.add(k), mehr--);

  const feld = Array.from({ length: REIHEN }, () => Array<string>(SPALTEN).fill('#'));
  const setzen = (x: number, y: number, c: string) => {
    feld[y]![x] = c;
    feld[y]![SPALTEN - 1 - x] = c;
  };
  for (let r = 0; r < KNOTEN_Y; r++) for (let c = 0; c < KNOTEN_X; c++) setzen(2 * c + 1, 2 * r + 1, '.');
  for (const [x, y] of offen) setzen(x, y, '.');
  setzen(0, 2 * MITTE + 1, '.');
  for (const r of [MITTE - 1, MITTE]) {
    setzen(7, 2 * r + 1, 'G');
    setzen(8, 2 * r + 1, ' ');
  }
  setzen(1, 3, 'o');
  setzen(1, REIHEN - 4, 'o');
  feld[2 * START + 1]![8] = 'P';

  // Pfeiler: einzelne Wandpunkte ohne Nachbarn. Sie sehen aus wie ein Versehen.
  let pfeiler = 0;
  for (let y = 2; y < REIHEN - 1; y += 2)
    for (let x = 2; x < SPALTEN - 1; x += 2)
      if ([feld[y - 1]![x], feld[y + 1]![x], feld[y]![x - 1], feld[y]![x + 1]].every((c) => c !== '#')) pfeiler++;
  return { zeilen: feld.map((z) => z.join('')), pfeiler };
}

const fertig = new Map<number, Labyrinth>();

export function labyrinthFuerLevel(level: number): Labyrinth {
  const da = fertig.get(level);
  if (da) return da;
  let bestes = versuch(saatAus('geisterjagd-labyrinth', level, 0));
  for (let i = 1; i < 25 && bestes.pfeiler > 0; i++) {
    const v = versuch(saatAus('geisterjagd-labyrinth', level, i));
    if (v.pfeiler < bestes.pfeiler) bestes = v;
  }
  const labyrinth = labyrinthParsen(bestes.zeilen);
  fertig.set(level, labyrinth);
  return labyrinth;
}
