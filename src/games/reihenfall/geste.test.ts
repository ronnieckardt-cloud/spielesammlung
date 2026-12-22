import { describe, expect, it } from 'vitest';
import { gesteBeenden, gesteBeginnen, gesteBewegen, neuerSteinUnterFinger } from './geste';
import type { Aktion } from './logik';

/** Ein Finger auf einer Bahn: [x, y, ms]. Zellgröße 24 Pixel. */
function finger(bahn: readonly (readonly [number, number, number])[], neuNach = -1): Aktion[] {
  const [a, ...rest] = bahn;
  let g = gesteBeginnen(a![0], a![1], a![2]);
  const liste: Aktion[] = [];
  rest.forEach(([x, y, t], i) => {
    if (i === neuNach) g = neuerSteinUnterFinger(g);
    const e = gesteBewegen(g, x, y, t, 24);
    g = e.geste;
    liste.push(...e.aktionen);
  });
  const e = bahn[bahn.length - 1]!;
  return [...liste, ...gesteBeenden(g, e[0], e[1], e[2] + 5)];
}
const zug = (dx: number, dy: number, ms: number, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => [100 + (dx * i) / n, 100 + (dy * i) / n, (ms * i) / n] as const);

describe('Der Stein hängt am Finger', () => {
  it('rückt je Zellbreite eine Spalte, auch bei schnellem Zug', () => {
    expect(finger(zug(100, 0, 400))).toEqual(Array(4).fill('rechts'));
    expect(finger(zug(-125, 6, 120, 2))).toEqual(Array(5).fill('links'));
  });
  it('kommt mit dem Finger zurück', () => {
    expect(finger([[100, 100, 0], [150, 100, 100], [100, 100, 200]])).toEqual(['rechts', 'rechts', 'links', 'links']);
  });
  it('dreht beim Antippen, auch mit leicht zitterndem Finger, aber nicht beim langen Liegen', () => {
    expect(finger([[100, 100, 0], [104, 97, 80]])).toEqual(['drehenUhr']);
    expect(finger([[100, 100, 0], [101, 100, 900]])).toEqual([]);
  });
  it('zieht langsam nach unten Feld für Feld und lässt dabei nie fallen', () => {
    expect(finger(zug(0, 120, 900))).toEqual(Array(5).fill('weichFallen'));
  });
  it('lässt beim Schnipsen nach unten ganz fallen', () => {
    const a = finger(zug(6, 110, 110, 5));
    expect(a[a.length - 1]).toBe('hartFallen');
    expect(a).not.toContain('links');
    expect(a).not.toContain('rechts');
  });
  it('lässt nach seitlichem Ziehen nicht aus Versehen fallen', () => {
    expect(finger([...zug(100, 0, 300), [204, 135, 340]])).not.toContain('hartFallen');
  });
  it('legt beim Wisch nach oben genau einmal beiseite', () => {
    expect(finger(zug(5, -160, 200))).toEqual(['halten']);
  });
  it('reißt den nächsten Stein nicht mit nach unten, lässt ihn aber seitlich führen', () => {
    expect(finger(zug(0, 240, 900), 5).filter((a) => a === 'weichFallen').length).toBeLessThan(6);
    expect(finger([[100, 100, 0], [100, 130, 100], [100, 200, 200], [160, 200, 400]], 1)).toEqual(['weichFallen', 'rechts', 'rechts']);
  });
});
