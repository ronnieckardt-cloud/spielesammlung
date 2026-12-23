import { NEIGUNG } from './kamera';

/**
 * Vom Finger zum Schlag. Zurückziehen und loslassen, wie bei einer Schleuder: Der Ball fliegt in die Gegenrichtung.
 *
 * Gezogen wird irgendwo auf dem Bild, nicht am Ball. Der liegt weit unten, darunter wäre kaum Platz zum Ziehen, und
 * der Daumen läge genau auf dem, was man sehen will.
 */
/** Kürzer gezogen heißt: abgebrochen. */
export const ZUG_MIN = 16;
export function zugZuSchlag(dx: number, dy: number, hoehe: number): { winkel: number; kraft: number } | null {
  const l = Math.hypot(dx, dy);
  if (l < ZUG_MIN) return null;
  const voll = Math.max(120, Math.min(210, hoehe * 0.3));
  // Die Kamera schaut schräg herab, das staucht alles nach hinten. Zurückgerechnet liegt der Pfeil genau auf dem Zug.
  return { winkel: Math.atan2(dy / Math.sin(NEIGUNG), -dx), kraft: Math.min(1, (l - ZUG_MIN) / (voll - ZUG_MIN)) };
}
