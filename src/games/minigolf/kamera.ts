import type { Bahn } from './bahnen';

/**
 * Wo die Kamera steht. Rein gerechnet, damit sich prüfen lässt, dass Ball und Loch wirklich im Bild sind.
 *
 * Sie schaut immer in dieselbe Richtung (nach vorn) und verschiebt sich nur. Drehte sie sich mit dem Zielen mit,
 * verschöbe sich unter dem Finger, was „links" heißt.
 */
export const NEIGUNG = 0.92;
/** Senkrechtes Sichtfeld in Grad. */
export const SICHTFELD = 38;
export type Ausschnitt = { x: number; y: number; v: number; abstand: number };

/** Wo ein Punkt der Welt im Bild landet, −1 bis 1. */
export function imBild(a: Ausschnitt, aspekt: number, x: number, y: number, v: number): [number, number] {
  const s = Math.sin(NEIGUNG);
  const c = Math.cos(NEIGUNG);
  const dv = v - a.v;
  const dy = y - a.y;
  const tief = a.abstand + dv * c - dy * s;
  const t = Math.tan((SICHTFELD * Math.PI) / 360);
  return [(x - a.x) / (tief * t * aspekt), (dv * s + dy * c) / (tief * t)];
}

/** Kleinster Ausschnitt, in dem alle Punkte zwischen `unten` und `oben` (−1 bis 1) liegen. */
function passend(punkte: readonly (readonly [number, number, number])[], aspekt: number, oben: number, unten: number, rand: number, min: number, max: number): Ausschnitt {
  const xs = punkte.map((p) => p[0]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = punkte[0]![1];
  const vs = punkte.map((p) => p[2]);
  const [v0, v1] = [Math.min(...vs), Math.max(...vs)];
  let best: Ausschnitt = { x, y, v: v0, abstand: max };
  for (let d = min; d <= max; d += 0.25) {
    // Verschiebung so, dass der unterste Punkt genau auf der unteren Grenze sitzt.
    let lo = v0 - 2;
    let hi = v1 + 14;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      const tiefster = Math.min(...punkte.map((p) => imBild({ x, y, v: m, abstand: d }, aspekt, ...p)[1]));
      if (tiefster > unten) lo = m;
      else hi = m;
    }
    best = { x, y, v: lo, abstand: d };
    if (punkte.every((p) => {
      const [bx, by] = imBild(best, aspekt, ...p);
      return Math.abs(bx) <= rand && by <= oben;
    })) return best;
  }
  return best;
}

const breiteBei = (bahn: Bahn, v: number): [number, number] => {
  const s: number[] = [];
  bahn.rand.forEach((a, i) => {
    const b = bahn.rand[(i + 1) % bahn.rand.length]!;
    if (a[1] > v !== b[1] > v) s.push(a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]));
  });
  return s.length ? [Math.min(...s), Math.max(...s)] : [-1, 1];
};

/** Bis hierher reicht das Bild nach oben: Darüber liegen die Anzeigen, die auf jedem Gerät gleich viele Pixel hoch sind. */
export const obereGrenze = (hoehe: number) => Math.min(0.66, 1 - 200 / hoehe);

/** Beim Spielen: Ball unten im Bild, das Loch oben, die Banden seitlich mit drin. */
export function spielAusschnitt(bahn: Bahn, aspekt: number, ball: { x: number; y: number; v: number }, oben = 0.66): Ausschnitt {
  const [lx, lv] = bahn.loch;
  const punkte: [number, number, number][] = [[ball.x, ball.y, ball.v], [lx, 0.4, lv]];
  const [a, b] = [Math.min(ball.v, lv), Math.max(ball.v, lv)];
  for (let i = 0; i <= 6; i++) {
    const v = a + ((b - a) * i) / 6;
    for (const x of breiteBei(bahn, v)) punkte.push([x, 0, v]);
  }
  return passend(punkte, aspekt, oben, -0.56, 0.93, 6.5, 26);
}

/** Zu Beginn: die ganze Bahn. */
export function uebersicht(bahn: Bahn, aspekt: number): Ausschnitt {
  return passend(bahn.rand.map(([x, v]) => [x, 0, v] as const), aspekt, 0.72, -0.72, 0.92, 8, 32);
}
