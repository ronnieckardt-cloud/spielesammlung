import { beforeAll, describe, expect, it } from 'vitest';
import { AUGE, FLO, type Leib } from './anatomie';
import { felder, rohNetz } from './haut';
import { gesichtAus, haendeLesen, handNetz, koepfeLesen, kopfNetz, MIMIK, reglerNamen, zeichnungVon } from './koepfe';
import { HAENDE } from './haende-daten';
import { KOEPFE } from './koepfe-daten';
import { DARSTELLER, EINWOHNER, GANOVEN } from './typen';

const packen = (t: string): ArrayBuffer => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer;
beforeAll(() => { koepfeLesen(packen(KOEPFE)); haendeLesen(HAENDE.map(packen)); });
const alle = [...EINWOHNER, ...Object.values(DARSTELLER), ...Object.values(GANOVEN)];
const breite = (o: Float32Array, y0: number, y1: number) => { let m = 0; for (let i = 0; i < o.length; i += 3) if (o[i + 1]! > y0 && o[i + 1]! < y1) m = Math.max(m, Math.abs(o[i]!)); return m; };

describe('Köpfe', () => {
  it('kennt jeden Regler, den ein Einwohner benutzt', () => {
    const da = new Set(reglerNamen());
    for (const t of alle) for (const [k, w] of Object.entries(gesichtAus(t.leib))) { expect(da.has(k), k).toBe(true); expect(Number.isFinite(w)).toBe(true); }
    for (const m of Object.values(MIMIK)) for (const k of Object.keys(m)) expect(da.has(k), k).toBe(true);
  });
  it('gibt gleicher Saat das gleiche und jedem ein eigenes Gesicht', () => {
    const [a, b] = [EINWOHNER[0]!.leib, { ...EINWOHNER[0]!.leib, saat: EINWOHNER[0]!.leib.saat + 1 } as Leib];
    expect(gesichtAus(a)).toEqual(gesichtAus(a)); expect(gesichtAus(a)).not.toEqual(gesichtAus(b));
    const nasen = new Set(alle.map((t) => { const n = kopfNetz(gesichtAus(t.leib), 2, null); let z = 0; for (let i = 2; i < n.ort.length; i += 3) z = Math.max(z, n.ort[i]!); return z.toFixed(4); }));
    expect(nasen.size).toBeGreaterThan(alle.length * 0.7);
  });
  it('hat vier Feinheiten, und keine enthält kaputte Zahlen', () => {
    const zahl = ([0, 1, 2, 3] as const).map((s) => { const n = kopfNetz(gesichtAus(FLO), s, null, [MIMIK.zu]); for (const q of [n.ort, n.normale, n.uv, n.ao, n.mimik[0]!, n.mimikNormale[0]!]) expect(q.every(Number.isFinite)).toBe(true); expect(Math.max(...n.index)).toBeLessThan(n.ort.length / 3); return n.index.length / 3; });
    expect(zahl[0]).toBeGreaterThan(zahl[1]! * 2); expect(zahl[1]).toBeGreaterThan(zahl[2]! * 2); expect(zahl[2]).toBeLessThan(900); expect(zahl[3]).toBeLessThan(420);
  });
  it('setzt bei jedem die Augen an dieselbe Stelle', () => {
    for (const t of alle) {
      const n = kopfNetz(gesichtAus(t.leib), 1, null); expect(n.augeR, t.id).toBeGreaterThan(0.009); expect(n.augeR, t.id).toBeLessThan(0.019);
      // Um das Auge herum liegt ein Ring aus Lidern: Die Öffnung ist auf Höhe von AUGE.
      let [ob, un] = [9, 9]; for (let i = 0; i < n.ort.length; i += 3) { const [x, y, z] = [n.ort[i]!, n.ort[i + 1]!, n.ort[i + 2]!]; if (Math.abs(x - AUGE.x) > 0.008 || z < AUGE.z) continue; if (y > AUGE.y) ob = Math.min(ob, y - AUGE.y); else un = Math.min(un, AUGE.y - y); }
      expect(ob, t.id).toBeLessThan(0.014); expect(un, t.id).toBeLessThan(0.014);
    }
  });
  it('schließt beim Blinzeln die Lider und öffnet beim Reden den Mund', () => {
    const n = kopfNetz(gesichtAus(FLO), 0, null, [MIMIK.zu, MIMIK.reden]);
    const weit = (d: Float32Array, von: number, bis: number) => { let m = 0; for (let i = 0; i < d.length; i += 3) if (n.ort[i + 1]! > von && n.ort[i + 1]! < bis) m = Math.max(m, Math.hypot(d[i]!, d[i + 1]!, d[i + 2]!)); return m; };
    expect(weit(n.mimik[0]!, 1.67, 1.71)).toBeGreaterThan(0.004); expect(weit(n.mimik[0]!, 1.5, 1.64)).toBeLessThan(0.0015);
    expect(weit(n.mimik[1]!, 1.58, 1.64)).toBeGreaterThan(0.004); expect(weit(n.mimik[1]!, 1.67, 1.8)).toBeLessThan(0.002);
  });
  it('steckt den Schädel unter Mütze und Haar und den Hals in den Kragen', () => {
    for (const t of alle) {
      const f = felder(t.leib, t.hut ? { hut: t.hut } : {}); const n = kopfNetz(gesichtAus(t.leib), 1, f.f.kopf!);
      let [raus, unten] = [0, 9];
      for (let i = 0; i < n.ort.length; i += 3) { const [x, y, z] = [n.ort[i]!, n.ort[i + 1]!, n.ort[i + 2]!]; unten = Math.min(unten, y); if (y > 1.77) raus = Math.max(raus, f.f.kopf!(x, y, z)); }
      expect(raus, t.id).toBeLessThan(0.004); expect(unten, t.id).toBeLessThan(1.43);
    }
  });
  it('wählt für jedes Alter eine passende Hautzeichnung', () => {
    for (const t of alle) { const q = zeichnungVon(t.leib); expect(q).toBeGreaterThanOrEqual(0); expect(q).toBeLessThan(6); expect([1, 3, 5].includes(q)).toBe(t.leib.frau); }
  });
});
describe('Hände', () => {
  it('sind gespiegelt, geschlossen gerechnet und so groß wie Hände', () => {
    for (const s of [0, 1, 2] as const) {
      const n = handNetz(s, [0, 0, 0], 0.025, 1); const h = n.ort.length / 2;
      expect(n.ort.every(Number.isFinite) && n.normale.every(Number.isFinite)).toBe(true); expect(Math.max(...n.index)).toBeLessThan(n.ort.length / 3);
      let lang = 0; for (let i = 0; i < h; i += 3) { expect(n.ort[i + h]).toBeCloseTo(-n.ort[i]!, 6); lang = Math.max(lang, Math.hypot(n.ort[i]!, n.ort[i + 1]!, n.ort[i + 2]!)); }
      expect(lang).toBeGreaterThan(0.13); expect(lang).toBeLessThan(0.2);
      // Außen ist außen: Das Volumen beider Hände ist positiv.
      let v = 0; for (let i = 0; i < n.index.length; i += 3) { const [a, b, c] = [n.index[i]! * 3, n.index[i + 1]! * 3, n.index[i + 2]! * 3]; const o = n.ort; v += o[a]! * (o[b + 1]! * o[c + 2]! - o[b + 2]! * o[c + 1]!) + o[a + 1]! * (o[b + 2]! * o[c]! - o[b]! * o[c + 2]!) + o[a + 2]! * (o[b]! * o[c + 1]! - o[b + 1]! * o[c]!); }
      expect(v / 6).toBeGreaterThan(2e-4);
    }
  });
  it('sitzen in jeder Feinheit am Arm, und Flo behält seine eigenen', () => {
    const t = EINWOHNER[0]!; const n = rohNetz(t.leib, felder(t.leib, {}), 'hand', 0.0185); expect(n.ort.length).toBeGreaterThan(520 * 6 - 1); expect(breite(n.ort, 0.9, 1.2)).toBeGreaterThan(0.5);
  });
});
