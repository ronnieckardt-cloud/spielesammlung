/**
 * Das Wetter — rein, aus einer mitlaufenden Uhr. Eine Fassung Regen dauert gut zwei Minuten, danach trocknet die Stadt
 * langsam ab und ein Regenbogen steht am Himmel. Nie Gewitter: keine Blitze, kein plötzlicher Knall.
 */
export const WETTER_DAUER = 150;
export type Wetter = { regen: number; wolken: number; nass: number; bogen: number };

function wuerfel(n: number): number {
  const v = Math.sin(n * 91.17 + 4.3) * 43758.5453;
  return v - Math.floor(v);
}
/** Regnet es im Abschnitt `n`? Der erste ist immer trocken, zwei nasse folgen nie aufeinander. */
export function regenAbschnitt(n: number): boolean {
  if (n <= 0) return false;
  return wuerfel(n) < 0.42 && !(wuerfel(n - 1) < 0.42 && n > 1);
}
const weich = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function wetter(uhr: number): Wetter {
  const n = Math.floor(uhr / WETTER_DAUER);
  const s = uhr - n * WETTER_DAUER;
  if (regenAbschnitt(n)) {
    return {
      wolken: weich(0, 16, s) * (1 - weich(WETTER_DAUER - 16, WETTER_DAUER, s)),
      regen: weich(12, 26, s) * (1 - weich(WETTER_DAUER - 26, WETTER_DAUER - 8, s)),
      nass: weich(14, 40, s), bogen: 0,
    };
  }
  // Danach: abtrocknen, und der Regenbogen kommt und geht.
  if (regenAbschnitt(n - 1)) return { regen: 0, wolken: 0, nass: 1 - weich(8, 80, s), bogen: weich(2, 14, s) * (1 - weich(55, 80, s)) };
  return { regen: 0, wolken: 0, nass: 0, bogen: 0 };
}
/** Wie das Wetter gleich wird — für Professor Pfiffig. */
export const vorhersage = (uhr: number): 'nass' | 'trocken' => (regenAbschnitt(Math.floor(uhr / WETTER_DAUER) + 1) ? 'nass' : 'trocken');
