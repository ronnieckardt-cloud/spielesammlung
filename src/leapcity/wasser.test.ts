import { describe, expect, it } from 'vitest';
import { ANFANG, BOOTSTEMPO, FAHRRINNE, TREIBT, heldAmStart, takt, type Eingabe, type Ereignis, type Held } from './bewegung';
import { DINGE, baeumeNah } from './dinge';
import { TEICHE, WASSER, beckenBoden, bodenHoehe, grund, nahe, teichBei, teichTiefe } from './stadt';
import { FELSEN, ILM_LANG, PFEILER, STEGE, ZEHNER, aufDerIlm, spiegel, sprungnote, stroemung } from './wasser';

const [TEICH, BAD] = [TEICHE[0]!, TEICHE[1]!];
/** Lässt Flo laufen: Die Steuerung bekommt ihn und die Zeit. */
function lauf(h: Held, sek: number, wie: (h: Held, t: number) => Partial<Eingabe>, ende?: (h: Held) => boolean) {
  const was: Ereignis[] = []; const uhr = { rest: 0 }; let t = 0;
  for (; t < sek && !ende?.(h); t += 1 / 60) { const q = takt(h, { x: 0, z: 0, knopf: false, ...wie(h, t) }, ANFANG, 1 / 60, uhr); h = q.h; was.push(...q.ereignisse.map((w) => w.was)); }
  return { h, was, t };
}
const nach = (h: Held, x: number, z: number) => { const l = Math.hypot(x - h.x, z - h.z) || 1; return { x: (x - h.x) / l, z: (z - h.z) / l }; };

describe('Schwimmen', () => {
  it('kommt vom Beckenrand hinein, schwimmt hinüber und steigt auf der anderen Seite aus', () => {
    for (const [ax, az, bx, bz] of [[BAD.x, BAD.z - 14, BAD.x, BAD.z + 15], [BAD.x + 12, BAD.z + 15, BAD.x + 9, BAD.z - 14.5], [BAD.x - 27, BAD.z + 4, BAD.x + 20, BAD.z - 14.5]] as const) {
      const r = lauf(heldAmStart({ x: ax, y: 0, z: az, modus: 'boden' }), 40, (h) => nach(h, bx, bz), (h) => Math.hypot(h.x - bx, h.z - bz) < 1.2);
      expect(r.was).toContain('wasser'); expect(r.was).toContain('raus'); expect(r.h.modus).toBe('boden'); expect(r.t).toBeLessThan(30);
    }
  });
  it('schwimmt durch die Ilm und steigt am anderen Ufer aus der Böschung', () => {
    for (const s of [420, 700, 860, 1150]) {
      const m = aufDerIlm(s); const [nx, nz] = [Math.sin(m.blick), -Math.cos(m.blick)]; const [a, b] = [{ x: m.x + nx * 16, z: m.z + nz * 16 }, { x: m.x - nx * 17, z: m.z - nz * 17 }];
      const r = lauf(heldAmStart({ ...a, y: bodenHoehe(a.x, a.z, 9), modus: 'boden' }), 40, (h) => nach(h, b.x, b.z), (h) => Math.hypot(h.x - b.x, h.z - b.z) < 2);
      expect(r.was, `${s}`).toContain('wasser'); expect(Math.hypot(r.h.x - b.x, r.h.z - b.z), `${s}`).toBeLessThan(2); expect(r.h.modus).toBe('boden');
    }
  });
  it('treibt oben, taucht bis auf den Grund und kommt wieder hoch', () => {
    for (const q of [{ x: TEICH.x, z: TEICH.z }, { x: BAD.x + 18, z: BAD.z }]) {
      const s = spiegel(q.x, q.z)!; const h0 = lauf(heldAmStart({ ...q, y: s + 1, modus: 'luft' }), 4, () => ({})).h;
      expect(h0.modus).toBe('schwimmt'); expect(h0.y).toBeCloseTo(s - TREIBT, 1);
      const u = lauf(h0, 3, () => ({ tauch: true })).h; expect(u.y).toBeCloseTo(grund(q.x, q.z) + 0.12, 1);
      expect(lauf(u, 5, () => ({})).h.y).toBeCloseTo(s - TREIBT, 1);
    }
  });
  it('bleibt nach einem Sprung vom Zehner heil und springt mit dem Knopf aus dem Wasser', () => {
    const r = lauf(heldAmStart({ ...ZEHNER, x: ZEHNER.x - 3.6, modus: 'luft' }), 3, () => ({}));
    expect(r.was).toContain('wasser'); expect(r.was).not.toContain('hart'); expect(r.h.modus).toBe('schwimmt');
    expect(lauf(r.h, 0.3, (_, t) => ({ knopf: t < 0.1 })).was).toContain('sprung');
  });
  it('kommt mit blindem Zappeln überall wieder heraus und nie unter die Erde', () => {
    for (let saat = 1; saat <= 14; saat++) {
      let z = saat * 7919; const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647;
      const m = saat % 3 === 0 ? { x: TEICH.x, z: TEICH.z } : saat % 3 === 1 ? { x: BAD.x, z: BAD.z } : aufDerIlm(330 + saat * 90);
      let e: Partial<Eingabe> = {}; let tief = 0;
      lauf(heldAmStart({ x: m.x, z: m.z, y: spiegel(m.x, m.z)! + 2, modus: 'luft' }), 40, (h, t) => { if (Math.floor(t * 60) % 40 === 0) { const a = zufall() * 7; e = { x: Math.cos(a), z: Math.sin(a), tauch: zufall() < 0.3, knopf: zufall() < 0.3 }; } if (h.y < grund(h.x, h.z) - 0.3 || !Number.isFinite(h.x)) tief++; return e; });
      expect(tief, `${saat}`).toBe(0);
    }
  });
});
describe('Becken und Teich', () => {
  it('hat im Bad einen echten Beckenboden, tief unterm Turm und flach am anderen Ende', () => {
    expect(BAD.y - beckenBoden(BAD.x + 20)).toBeGreaterThan(4); expect(BAD.y - beckenBoden(BAD.x - 20)).toBeLessThan(1.5);
    expect(grund(BAD.x + 24.5, BAD.z)).toBeLessThan(-4); expect(grund(BAD.x + 25.5, BAD.z)).toBeCloseTo(0, 1);
  });
  it('ist kein Oval: Das Ufer des Teichs hat Buchten', () => {
    const r = Array.from({ length: 24 }, (_, i) => { let q = 0; const a = (i / 24) * Math.PI * 2; while (teichTiefe(TEICH, TEICH.x + Math.cos(a) * q, TEICH.z + Math.sin(a) * q) > 0) q += 0.2; return q; });
    expect(Math.max(...r) / Math.min(...r)).toBeGreaterThan(1.5); expect(teichBei(TEICH.x, TEICH.z)).toBe(TEICH);
  });
  it('lässt einen ohne Leiter von Plattform zu Plattform bis auf den Zehner springen', () => {
    const p = DINGE.filter((d) => d.art === 'turm' && d.ton > 0).sort((a, b) => a.y1 - b.y1);
    expect(p.map((d) => d.y1)).toEqual([3, 5, 7.5, 10]);
    let von = { x: -441, y: 0, z: -222.4 };
    for (const d of p) {
      let da = false;
      for (const halt of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) { if (da) break; const r = lauf(heldAmStart({ ...von, modus: 'boden', dauer: 9 }), 4, (h, t) => { if (t < halt) return { knopf: true }; const [x, z] = [(d.x + 1 - h.x) * 0.9 - h.vx * 0.35, (d.z - h.z) * 0.9 - h.vz * 0.35]; const l = Math.max(1, Math.hypot(x, z)); return { x: x / l, z: z / l }; }, (h) => h.modus === 'boden' && h.dauer > 0.2 && Math.abs(h.y - d.y1) < 0.05); if (Math.abs(r.h.y - d.y1) < 0.06) { da = true; von = { x: r.h.x, y: d.y1, z: r.h.z }; } }
      expect(da, `${d.y1} m`).toBe(true);
    }
  });
});
describe('Kanu', () => {
  it('fährt die ganze Ilm hinunter, unter allen Brücken hindurch und an allen Felsen vorbei', () => {
    const o = STEGE[0]!.boot; let s = 470; let fest = 0;
    const r = lauf(heldAmStart({ ...o, y: WASSER, modus: 'boot' }), 260, (h) => {
      // Immer ein Stück voraus zielen, den Felsen aus dem Weg.
      while (s < ILM_LANG - 220 && Math.hypot(aufDerIlm(s).x - h.x, aufDerIlm(s).z - h.z) < 11) s += 1;
      let q = 0; for (const f of FELSEN) { const d = Math.hypot(f.x - h.x, f.z - h.z); const m = aufDerIlm(s); if (d < 16 && Math.hypot(f.x - m.x, f.z - m.z) < 12) { const st = stroemung(f.x, f.z); q = st.seite > 0 ? -4 : 4; } }
      if (Math.hypot(h.vx, h.vz) < 0.4) fest++; const ziel = aufDerIlm(s, q); return nach(h, ziel.x, ziel.z);
    }, () => s >= ILM_LANG - 221);
    expect(s).toBeGreaterThanOrEqual(ILM_LANG - 221); expect(r.h.modus).toBe('boot'); expect(fest).toBeLessThan(240); expect(r.t).toBeLessThan(230);
  });
  it('kommt nie an Land, auch mit Vollgas gegen das Ufer', () => {
    for (let i = 0; i < 12; i++) { const m = aufDerIlm(320 + i * 90); const a = i * 1.7; const r = lauf(heldAmStart({ x: m.x, z: m.z, y: WASSER, modus: 'boot', blick: a }), 6, () => ({ x: Math.cos(a), z: Math.sin(a), knopf: i % 2 > 0 })).h; expect(stroemung(r.x, r.z).d).toBeLessThan(FAHRRINNE + 0.6); }
  });
  it('wird mit dem Knopf schneller, aber nicht beliebig', () => {
    const m = aufDerIlm(600); const f = (z: boolean) => { let v = 0; lauf(heldAmStart({ x: m.x, z: m.z, y: WASSER, modus: 'boot', blick: m.blick }), 5, (h, t) => { v = Math.max(v, Math.hypot(h.vx, h.vz)); return { x: Math.cos(m.blick), z: Math.sin(m.blick), knopf: z && Math.floor(t * 8) % 2 === 0 }; }); return v; };
    expect(f(true)).toBeGreaterThan(f(false) * 1.15); expect(f(true)).toBeLessThan(BOOTSTEMPO * 1.55);
  });
  it('hat Stege, die an Land beginnen, frei sind und am Wasser enden', () => {
    for (const q of STEGE) { const l = { x: q.x - Math.cos(q.w) * (q.lang / 2 + 0.6), z: q.z - Math.sin(q.w) * (q.lang / 2 + 0.6) }; expect(grund(l.x, l.z), q.name).toBeGreaterThan(WASSER + 0.7); expect(spiegel(q.boot.x, q.boot.z)).toBe(WASSER); expect(nahe(q.x, q.z, 2), q.name).toHaveLength(0); expect(baeumeNah(l.x, l.z, 1), q.name).toHaveLength(0); expect(q.lang).toBeLessThan(19); }
    expect(FELSEN.length).toBeGreaterThan(12); for (const f of FELSEN) expect(PFEILER.some((p) => Math.hypot(p.x - f.x, p.z - f.z) < 4)).toBe(false);
  });
});
it('gibt für hohe Sprünge mit verschiedenen Tricks mehr Punkte, für halbe Tricks fast keine', () => {
  expect(sprungnote(10, ['salto', 'schraube'], false)).toBe(9.5); expect(sprungnote(10, ['salto', 'salto'], false)).toBeLessThan(sprungnote(10, ['salto', 'schraube'], false)); expect(sprungnote(3, [], false)).toBeLessThan(2.5); expect(sprungnote(10, ['salto'], true)).toBe(1);
});
