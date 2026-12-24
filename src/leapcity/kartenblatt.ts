import { KARTE } from './stadt';

/** Ausschnitt des Stadtplans — rein, getestet: linke obere Ecke und Breite in Metern. Jeder Ausschnitt ist drei zu vier, wie ganz Weimar. */
export type Blatt = { x0: number; z0: number; b: number };
export const HOCH = 4 / 3;
export const GANZ: Blatt = { x0: KARTE.x0, z0: KARTE.z0, b: KARTE.x1 - KARTE.x0 };
/** So nah geht es heran: 150 Meter füllen die Breite. */
export const NAH = 150;
export const UMKREIS = 520;
export const imPlan = (v: Blatt): Blatt => {
  const b = Math.max(NAH, Math.min(GANZ.b, v.b));
  return { b, x0: Math.max(KARTE.x0, Math.min(KARTE.x1 - b, v.x0)), z0: Math.max(KARTE.z0, Math.min(KARTE.z1 - b * HOCH, v.z0)) };
};
export const umOrt = (x: number, z: number, b = UMKREIS): Blatt => imPlan({ b, x0: x - b / 2, z0: z - (b * HOCH) / 2 });
/** Größer oder kleiner, wobei der Punkt (u, w) des Blattes, beides 0 bis 1, unter dem Finger bleibt. */
export const zoomen = (v: Blatt, mal: number, u = 0.5, w = 0.5): Blatt => {
  const b = Math.max(NAH, Math.min(GANZ.b, v.b / mal));
  return imPlan({ b, x0: v.x0 + (v.b - b) * u, z0: v.z0 + (v.b - b) * HOCH * w });
};
/** Verschieben um einen Anteil der Blattbreite und -höhe: Der Plan folgt dem Finger. */
export const schieben = (v: Blatt, du: number, dw: number): Blatt => imPlan({ ...v, x0: v.x0 - du * v.b, z0: v.z0 - dw * v.b * HOCH });
