import { describe, expect, it } from 'vitest';
import { AUFNAHMEN } from './aufnahmen';
import { aufnahme, laeufer, SPALTEN, springer, sprungStand, tiefe, tiefster, type AufnahmeName } from './aufnahme';
import { ABLAEUFE, ablaeufeBacken } from './posen';

/** Was im Kreis läuft; Sprung und Rolle sind Stücke mit Anfang und Ende. */
const alle = (Object.keys(AUFNAHMEN) as AufnahmeName[]).filter((n) => !('einmal' in AUFNAHMEN[n]));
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

describe('Springen und Abrollen', () => {
  const f = springer();
  it('geht vom Absprung über den höchsten Punkt bis zum Aufsetzen, nie zurück', () => {
    let alt = -1; for (let v = 30; v > -40; v -= 0.5) { const t = sprungStand(v); expect(t).toBeGreaterThanOrEqual(alt); alt = t; }
    expect(sprungStand(0)).toBeCloseTo(0.45); expect(sprungStand(14)).toBeLessThan(0.05); expect(sprungStand(-12)).toBeGreaterThan(0.9);
  });
  it('springt ohne Ruck, ob aus dem Lauf oder aus dem Stand', () => {
    for (const vh of [0, 2.5, 8]) for (const s of [false, true]) { let alt: Float32Array | null = null; for (let v = 13; v > -16; v -= 0.4) { const z = f.sprung(v, vh, s).slice(); expect(z.every(Number.isFinite)).toBe(true); if (alt) for (let k = 3; k < SPALTEN; k++) expect(Math.abs(z[k]! - alt[k]!), `${vh} ${v} ${k}`).toBeLessThan(0.5); alt = z; } }
  });
  it('rollt einmal ganz über die Schulter, ohne im Boden zu stecken oder zu schweben', () => {
    let [flach, kopfunter] = [9, false]; let alt: Float32Array | null = null;
    for (let i = 0; i <= 80; i++) {
      const z = f.rolle(i / 80, false).slice();
      expect(z[1]! - tiefster(z), String(i)).toBeGreaterThan(-0.03); expect(z[1]! - tiefster(z), String(i)).toBeLessThan(0.04);
      flach = Math.min(flach, z[1]!); if (Math.hypot(z[3]!, z[4]!, z[5]!) > 2.6 && Math.hypot(z[3]!, z[4]!, z[5]!) < 3.7) kopfunter = true;
      if (alt) for (let k = 3; k < SPALTEN; k++) expect(Math.abs(z[k]! - alt[k]!), `${i} ${k}`).toBeLessThan(0.45); alt = z;
    }
    expect(kopfunter).toBe(true); expect(flach).toBeLessThan(0.3);
    // Danach steht er wieder: eine ganze Umdrehung weiter, die Hüfte oben.
    expect(Math.hypot(alt![3]!, alt![4]!, alt![5]!)).toBeGreaterThan(5); expect(alt![1]!).toBeGreaterThan(0.75);
  });
  it('geht auch über die andere Schulter: gespiegelt ist alles gleich hoch', () => {
    for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const a = f.rolle(t, false).slice(); const b = f.rolle(t, true).slice(); expect(tiefster(b)).toBeCloseTo(tiefster(a), 3); expect(b[32]).toBeCloseTo(a[33]!, 6); expect(b[4]).toBeCloseTo(-a[4]!, 6); }
  });
});
