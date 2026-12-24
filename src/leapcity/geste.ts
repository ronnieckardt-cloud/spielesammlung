import { trickAus, trickWisch, type TrickArt } from './tricks';

/**
 * Der Daumen auf TRICK — rein.
 *
 * Es soll sofort losgehen, obwohl erst die Bewegung sagt, was gemeint ist. Deshalb dreht Flo gleich beim Aufsetzen den Trick, den der
 * Stick wählt, und ein Wisch macht daraus im Flug den großen. Nur bei ruhigem Stick wartet das Spiel einen Augenblick: Ein Tipp ist
 * dann der Griff, ein liegender Daumen der gehaltene Trick. Bleibt der Daumen nach einem Trick liegen, streckt sich Flo danach aus.
 */
export type Geste = { /** Bewegt seit dem Aufsetzen, in Bildpunkten. */ dx: number; dy: number; seit: number; lage: 'neu' | 'wartet' | 'dreht' | 'haelt'; /** Der Daumen ist schon wieder oben. */ los: boolean; gewischt: boolean };
type Wahl = { art: TrickArt; seite: number };
export const WISCH = 16;
/** Ab hier gilt ein ruhiger Daumen als Halten. */
export const LIEGT = 0.16;
export const gesteAb = (): Geste => ({ dx: 0, dy: 0, seit: 0, lage: 'neu', los: false, gewischt: false });

/** Ein Bild. `druck` beginnt einen Trick, `wird` verwandelt den eben begonnenen. `frei`: Es dreht sich nichts, und zum Halten reicht die Zeit. */
export function gestenTakt(alt: Geste, vorn: number, quer: number, frei: boolean, dt: number): { g: Geste | null; druck: Wahl | null; wird: Wahl | null } {
  const g: Geste = { ...alt, seit: alt.seit + dt };
  let [druck, wird]: [Wahl | null, Wahl | null] = [null, null];
  const wisch = !g.gewischt && g.lage !== 'haelt' && Math.hypot(g.dx, g.dy) >= WISCH;
  if (g.lage === 'neu' && !wisch) { const w = trickAus(vorn, quer); if (w.art === 'griff') g.lage = 'wartet'; else { druck = w; g.lage = 'dreht'; } }
  if (wisch) { const w = trickWisch(g.dx, g.dy); if (g.lage === 'dreht') wird = w; else druck = w; g.lage = 'dreht'; g.gewischt = true; }
  else if (g.lage === 'wartet') { if (g.los) druck = { art: 'griff', seite: 1 }; else if (g.seit > LIEGT) { druck = { art: 'halten', seite: 1 }; g.lage = 'haelt'; } }
  else if (g.lage === 'dreht' && !g.los && !druck && g.seit > 0.3 && frei) { druck = { art: 'halten', seite: 1 }; g.lage = 'haelt'; }
  return { g: g.los ? null : g, druck, wird };
}
