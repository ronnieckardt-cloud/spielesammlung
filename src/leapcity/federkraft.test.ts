import { describe, expect, it } from 'vitest';
import { FEDER_LANG, FEDER_NEU, FEDER_RUHE, federTakt } from './federkraft';

const flug = { luft: true, stoss: 0, aufprall: 0, vy: 5, ruhig: false };
describe('Federn unter den Sohlen', () => {
  it('schnellen beim Absprung heraus, federn nach und kommen zur Ruhe', () => {
    let f = federTakt(FEDER_NEU, { ...flug, stoss: 1 }, 1 / 60); let [mehr, weniger] = [0, 9];
    for (let i = 0; i < 120; i++) { f = federTakt(f, flug, 1 / 60); mehr = Math.max(mehr, f.lang); if (i > 6) weniger = Math.min(weniger, f.lang); }
    expect(mehr).toBeGreaterThan(FEDER_RUHE * 1.6); expect(mehr).toBeLessThanOrEqual(FEDER_LANG); expect(weniger).toBeLessThan(FEDER_RUHE); expect(f.lang).toBeCloseTo(FEDER_RUHE, 2);
  });
  it('sind am Boden nach einem Augenblick ganz verschwunden', () => { let f = { ...FEDER_NEU, lang: FEDER_LANG }; for (let i = 0; i < 10; i++) f = federTakt(f, { ...flug, luft: false }, 1 / 60); expect(f.lang).toBe(0); });
  it('bleiben bei jeder Bildrate im Rahmen, auch nach einem Ruckler', () => { for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.1, 2]) { let f = federTakt(FEDER_NEU, { ...flug, stoss: 1 }, dt); for (let i = 0; i < 80; i++) { f = federTakt(f, flug, dt); expect(f.lang).toBeGreaterThanOrEqual(0); expect(f.lang).toBeLessThanOrEqual(FEDER_LANG); } } });
  it('stauchen die Figur beim Aufsetzen nur leicht, und bei „weniger Bewegung“ gar nicht', () => {
    expect(federTakt(FEDER_NEU, { ...flug, luft: false, aufprall: 1 }, 0.016).zug).toBeCloseTo(-0.1); expect(federTakt(FEDER_NEU, { ...flug, luft: false, aufprall: 1, ruhig: true }, 0.016).zug).toBe(0);
  });
});
