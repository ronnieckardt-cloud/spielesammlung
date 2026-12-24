import { describe, expect, it } from 'vitest';
import { GANZ, HOCH, NAH, schieben, umOrt, zoomen } from './kartenblatt';
import { KARTE } from './stadt';

describe('Stadtplan', () => {
  it('hält beim Zoomen den Punkt unter dem Finger fest', () => {
    const v = umOrt(0, 0);
    for (const mal of [1.3, 2, 0.8]) for (const [u, w] of [[0.5, 0.5], [0.2, 0.7]] as const) { const n = zoomen(v, mal, u, w); expect(n.x0 + n.b * u).toBeCloseTo(v.x0 + v.b * u, 5); expect(n.z0 + n.b * HOCH * w).toBeCloseTo(v.z0 + v.b * HOCH * w, 5); }
  });
  it('verlässt nie die Karte und hat eine nächste und eine fernste Stufe', () => {
    for (const v of [zoomen(GANZ, 0.1), zoomen(umOrt(9999, -9999), 99), schieben(umOrt(0, 0), -50, 80), umOrt(-9999, 9999)]) {
      expect(v.b).toBeGreaterThanOrEqual(NAH); expect(v.x0).toBeGreaterThanOrEqual(KARTE.x0); expect(v.x0 + v.b).toBeLessThanOrEqual(KARTE.x1 + 1e-6); expect(v.z0).toBeGreaterThanOrEqual(KARTE.z0); expect(v.z0 + v.b * HOCH).toBeLessThanOrEqual(KARTE.z1 + 1e-6);
    }
  });
});
