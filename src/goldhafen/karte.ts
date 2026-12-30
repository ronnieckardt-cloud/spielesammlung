import { saatAus } from '../core/rng';

/**
 * Das Meer und seine sieben Inseln — rein gerechnet, auf jedem Gerät gleich. Auf den letzten vieren sitzt Käpt’n Krähe, bis man sie ihm abnimmt (`eroberung.ts`).
 * Neue Inseln kommen immer ans Ende und weit genug weg: An den alten darf sich kein Feld ändern, sonst stünden Häuser im Wasser (`eroberung.test.ts`).
 *
 * Alles hängt an einer einzigen Zahl: `ufer(x, y)` sagt, wie viele Felder man vom Strand entfernt ist (im Meer negativ).
 * Daraus folgen Höhe, Feldart und Wassertiefe. So können Bild und Regeln nie auseinanderlaufen.
 */
export const N = 96;
export type Feld = 'wasser' | 'strand' | 'gras' | 'wald' | 'lehm' | 'berg';
export type InselArt = { name: string; kurz: string; x: number; y: number; r: number; berge: [number, number, number][]; lehm: [number, number, number][]; wald: number; sued?: boolean; /** Wie stark Krähes Bande hier ist, 1 bis 4. */ kraehe?: 1 | 2 | 3 | 4; sagt: string };
export const INSELN: readonly InselArt[] = [
  { name: 'Heimatinsel', kurz: 'Heimat', x: 38, y: 50, r: 25, berge: [[25, 38, 6]], lehm: [[50, 34, 3.2], [23, 58, 2.8]], wald: 0.5, sagt: 'Wald, Wiesen und Lehm' },
  { name: 'Eiseninsel', kurz: 'Eisen', x: 78, y: 22, r: 13.5, berge: [[80, 17, 5.5], [73, 23, 3.4]], lehm: [], wald: 0.62, sagt: 'Eisen in den Bergen' },
  { name: 'Gewürzinsel', kurz: 'Gewürz', x: 80, y: 74, r: 14, berge: [[86, 70, 3.2]], lehm: [], wald: 0.42, sued: true, sagt: 'Nur hier wachsen Gewürze' },
  { name: 'Muschelinsel', kurz: 'Muschel', x: 13, y: 85, r: 8.6, berge: [], lehm: [], wald: 0.46, kraehe: 1, sagt: 'Reiche Fischgründe' },
  { name: 'Nebelinsel', kurz: 'Nebel', x: 86.5, y: 48.5, r: 7.6, berge: [], lehm: [], wald: 0.56, kraehe: 2, sagt: 'Hier kommen alle Händler vorbei' },
  { name: 'Donnerinsel', kurz: 'Donner', x: 56, y: 9.8, r: 8.2, berge: [[52, 7.5, 2.6]], lehm: [], wald: 0.4, kraehe: 3, sagt: 'Harter Fels und gute Bergleute' },
  { name: 'Kräheninsel', kurz: 'Krähen', x: 15, y: 13, r: 8.8, berge: [[19.5, 9.5, 2.4]], lehm: [], wald: 0.5, kraehe: 4, sagt: 'Käpt’n Krähes Versteck' },
];

const streu = (x: number, y: number, k: number) => saatAus(x, y, k) / 4294967296;
const weich = (t: number) => t * t * (3 - 2 * t);
/** Glattes Rauschen, 0 bis 1. */
export function rausch(x: number, y: number, k: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [weich(x - i), weich(y - j)];
  const [a, b, c, d] = [streu(i, j, k), streu(i + 1, j, k), streu(i, j + 1, k), streu(i + 1, j + 1, k)];
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

export function ufer(x: number, y: number): number {
  let best = -99;
  INSELN.forEach((q, i) => {
    const [dx, dy] = [x - q.x, y - q.y];
    const w = Math.atan2(dy, dx);
    const buchten = 0.8 + 0.3 * rausch(Math.cos(w) * 2.3 + 9, Math.sin(w) * 2.3 + 9, 40 + i) + 0.08 * rausch(Math.cos(w) * 7 + 20, Math.sin(w) * 7 + 20, 50 + i);
    best = Math.max(best, q.r * buchten - Math.hypot(dx, dy));
  });
  return best;
}
/** Wie hoch der Berg an dieser Stelle ist, 0 = keiner. */
export function berg(x: number, y: number): number {
  let h = 0;
  for (const q of INSELN) for (const [bx, by, r] of q.berge) {
    const d = Math.hypot(x - bx, y - by) / r;
    if (d < 1) h = Math.max(h, weich(1 - d) * r * (0.75 + 0.55 * rausch(x * 0.8, y * 0.8, 7)));
  }
  return h;
}
export const MEER = -0.9;
/** Geländehöhe in Metern. Das bebaubare Land ist eben, damit jedes Haus gerade steht. */
export function hoehe(x: number, y: number): number {
  const s = ufer(x, y);
  if (s <= 0) return Math.max(-5, MEER + s * 0.5);
  if (s < 1.6) return MEER * (1 - weich(s / 1.6));
  return berg(x, y) * 1.9;
}
export const LAND_AB = 1.5;

export type Karte = { feld: Feld[]; insel: Int8Array; tiefe: Float32Array };
export const nr = (x: number, y: number) => y * N + x;
export const drin = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;

function karteRechnen(): Karte {
  const feld: Feld[] = new Array(N * N);
  const insel = new Int8Array(N * N).fill(-1);
  const tiefe = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [mx, my, i] = [x + 0.5, y + 0.5, nr(x, y)];
    const s = ufer(mx, my);
    tiefe[i] = s;
    if (s > 0.1) insel[i] = INSELN.reduce((b, q, k) => (Math.hypot(mx - q.x, my - q.y) / q.r < Math.hypot(mx - INSELN[b]!.x, my - INSELN[b]!.y) / INSELN[b]!.r ? k : b), 0);
    const q = INSELN[Math.max(0, insel[i]!)]!;
    const eckig = Math.max(berg(x, y), berg(x + 1, y), berg(x, y + 1), berg(x + 1, y + 1));
    feld[i] = s < 0.1 ? 'wasser' : s < LAND_AB ? 'strand' : eckig > 0.12 ? 'berg'
      : q.lehm.some(([a, b, r]) => Math.hypot(mx - a, my - b) < r * (0.75 + 0.4 * rausch(mx, my, 3))) ? 'lehm'
        : rausch(mx * 0.17, my * 0.17, 5) * 0.75 + rausch(mx * 0.6, my * 0.6, 6) * 0.25 > 1 - q.wald && streu(x, y, 8) > 0.14 ? 'wald' : 'gras';
  }
  return { feld, insel, tiefe };
}
export const KARTE = karteRechnen();
export const KRAEHENINSELN = INSELN.flatMap((q, i) => (q.kraehe ? [i] : []));
export const feldAn = (x: number, y: number): Feld => (drin(x, y) ? KARTE.feld[nr(x, y)]! : 'wasser');
export const inselAn = (x: number, y: number): number => (drin(x, y) ? KARTE.insel[nr(x, y)]! : -1);
