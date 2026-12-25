/**
 * Die Federn unter Flos Sohlen — rein. Ein gedämpfter Schwinger: Beim Aufladen ganz zusammengedrückt, beim Absprung schnellen sie heraus,
 * federn nach und stauchen sich beim Aufsetzen wieder.
 */
export type Feder = { /** Länge in Metern unter der Sohle. */ lang: number; v: number; /** Streckt (> 0) oder staucht (< 0) die ganze Figur. */ zug: number };
export const FEDER_NEU: Feder = { lang: 0, v: 0, zug: 0 };
/** Länge in der Luft, sobald sie ausgeschwungen haben, und das Äußerste, was die Spirale hergibt. */
export const FEDER_RUHE = 0.13;
export const FEDER_LANG = 0.32;
const [HART, ZAEH] = [420, 13];
export function federTakt(f: Feder, w: { luft: boolean; /** Gerade abgesprungen, 0…1 nach Kraft. */ stoss: number; /** Gerade aufgesetzt, 0…1. */ aufprall: number; vy: number; ruhig: boolean }, dt: number): Feder {
  let { lang, v, zug } = f;
  if (w.stoss > 0) { lang = 0.02; v = 3.4 + 3 * w.stoss; }
  // In kleinen Schritten, sonst schwingt es bei einem Ruckler auf.
  for (let rest = Math.min(0.1, dt); rest > 0; rest -= 1 / 240) {
    const s = Math.min(rest, 1 / 240);
    if (w.luft) { v += ((FEDER_RUHE - lang) * HART - v * ZAEH) * s; lang = Math.max(0.015, Math.min(FEDER_LANG, lang + v * s)); }
    else { lang = Math.max(0, lang - 2.6 * s); v = 0; }
  }
  const soll = w.ruhig ? 0 : w.luft ? Math.min(0.055, Math.abs(w.vy) * 0.0022) : 0;
  zug = w.aufprall > 0 && !w.ruhig ? -0.1 * w.aufprall : zug + (soll - zug) * (1 - Math.exp(-(zug < 0 ? 13 : 7) * dt));
  return { lang, v, zug };
}
