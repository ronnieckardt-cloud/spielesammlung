import { describe, expect, it } from 'vitest';
import { AUFNAHMEN } from './aufnahmen';
import { aufnahme, laeufer, SPALTEN, tiefe, type AufnahmeName } from './aufnahme';
import { ABLAEUFE, ablaeufeBacken } from './posen';

const alle = Object.keys(AUFNAHMEN) as AufnahmeName[];
const zeile = (n: AufnahmeName, i: number) => { const a = aufnahme(n); return a.d.subarray((i % a.bilder) * SPALTEN, ((i % a.bilder) + 1) * SPALTEN); };
const grad = (w: number) => (w * 180) / Math.PI;

describe('Aufnahmen echter Menschen', () => {
  it('sind vollständig, und jede Zahl ist eine Drehung, die ein Körper kann', () => {
    for (const n of alle) {
      const a = aufnahme(n);
      expect(a.d.length, n).toBe(a.bilder * SPALTEN);
      for (let i = 0; i < a.bilder; i++) {
        const z = zeile(n, i);
        for (const k of [32, 33]) { expect(z[k], n).toBeGreaterThanOrEqual(0); expect(grad(z[k]!), n).toBeLessThan(145); }
        for (const k of [30, 31]) { expect(z[k], n).toBeLessThan(0.05); expect(grad(z[k]!), n).toBeGreaterThan(-165); }
      }
    }
  });
  it('laufen ohne Ruck im Kreis: Das letzte Bild geht so weich ins erste über wie jedes andere', () => {
    for (const n of alle) {
      const a = aufnahme(n); let [groesster, naht] = [0, 0];
      for (let i = 0; i < a.bilder; i++) { const [p, q] = [zeile(n, i), zeile(n, i + 1)]; let s = 0; for (let k = 3; k < SPALTEN; k++) s = Math.max(s, Math.abs(q[k]! - p[k]!)); if (i === a.bilder - 1) naht = s; else groesster = Math.max(groesster, s); }
      expect(naht, n).toBeLessThan(groesster * 1.25 + 0.02);
    }
  });
  it('stehen auf dem Boden: Kein Fuß steckt darin, und beim Gehen schwebt niemand', () => {
    for (const n of alle) for (let i = 0; i < aufnahme(n).bilder; i++) { const z = zeile(n, i); const luft = z[1]! - tiefe(z); expect(luft, n).toBeGreaterThan(-1e-4); if (!['rennt', 'sprintet', 'trabt'].includes(n)) expect(luft, `${n} ${i}`).toBeLessThan(0.045); }
  });
  it('beginnen alle im selben Augenblick des Schritts, sonst ließen sie sich nicht mischen', () => {
    for (const n of alle) { const a = aufnahme(n); if (!a.weg) continue; let vorn = 0; for (let i = 0; i < a.bilder; i++) if (zeile(n, i)[18]! < zeile(n, vorn)[18]!) vorn = i; expect(vorn, n).toBe(0); expect(zeile(n, 0)[21], n).toBeGreaterThan(zeile(n, 0)[18]!); }
  });
  it('mischt Tempo für Tempo ohne Sprung, und Flo versinkt dabei nie', () => {
    const l = laeufer(); let vorher: Float32Array | null = null;
    for (let i = 0; i < 1500; i++) {
      const v = 6 - 6 * Math.cos(i / 240); const d = l.bild(v, 1 / 60, i / 60);
      expect(d[1]! - tiefe(d)).toBeGreaterThan(-1e-3);
      if (vorher) for (let k = 0; k < SPALTEN; k++) expect(Math.abs(d[k]! - vorher[k]!), `Zahl ${k} bei ${v.toFixed(1)} m/s`).toBeLessThan(0.42);
      vorher = d.slice();
    }
  });
  it('steckt richtig im Bild für die Grafikkarte', () => {
    const { bild, ab } = ablaeufeBacken();
    expect((bild.image.data as Float32Array).every(Number.isFinite)).toBe(true);
    expect(ab.gehtEcht.takt).toBeCloseTo(ABLAEUFE.gehtEcht.bilder / aufnahme('geht').weg);
  });
});
