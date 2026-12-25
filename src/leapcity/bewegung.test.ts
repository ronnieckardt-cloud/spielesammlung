import { describe, expect, it } from 'vitest';
import { bildzeit } from '../core/bildzeit';
import { ANFANG, KEINE, ausDemWasser, heldAmStart, imBild, landeOrt, standHoehe, takt, type Eingabe, type Ereignis, type Held, type Uhr } from './bewegung';
import { rennen } from './bot';
import { BAEUME, DAECHER, DINGE, SEILE, STANGEN, dingeNah, first } from './dinge';
import { koerperAmStart, koerperTakt } from './koerper';
import { SZENEN } from './orte';
import { HAEUSER, ILM, PLAETZE, PLAETZE_ALT, STRASSEN, WASSER, abstand, bodenHoehe, dachHoehe, grund, imWasser, lokal, nahe, strahl, welt } from './stadt';

const lauf = (h: Held, s: number, e: (h: Held, t: number) => Partial<Eingabe>, dt = 1 / 60) => {
  const uhr = { rest: 0 };
  const was: Ereignis[] = [];
  let hoch = h.y;
  for (let t = 0; t < s; t += dt) { const r = takt(h, { ...KEINE, ...e(h, t) }, ANFANG, dt, uhr); h = r.h; hoch = Math.max(hoch, h.y); was.push(...r.ereignisse.map((q) => q.was)); }
  return { h, was, hoch };
};
const markt = heldAmStart({ x: 6, y: 0, z: 4, modus: 'boden' });

describe('Weimar', () => {
  it('hat freie Straßen und Plätze, und die Ilm fließt nur unter Brücken', () => {
    for (const s of STRASSEN) for (let i = 1; i < s.p.length; i++) for (let t = 0; t <= 1; t += 0.1) {
      const [x, z] = [s.p[i - 1]![0] + (s.p[i]![0] - s.p[i - 1]![0]) * t, s.p[i - 1]![1] + (s.p[i]![1] - s.p[i - 1]![1]) * t];
      expect(nahe(x, z, 0.5).filter((h) => h.art !== 'bruecke' && h.art !== 'kirche'), `${s.name} ${x.toFixed(0)},${z.toFixed(0)}`).toHaveLength(0);
      expect(bodenHoehe(x, z, 2), `${s.name} ${x.toFixed(0)},${z.toFixed(0)}`).toBeGreaterThan(WASSER);
    }
    for (const p of PLAETZE) expect(nahe(p.x, p.z, 4).filter((h) => h.art !== 'kirche')).toHaveLength(0);
    for (const [x, z] of ILM.slice(1, -1)) expect(imWasser(x, z)).toBe(true);
    expect(abstand([[0, 0], [10, 0]], 5, 3).d).toBeCloseTo(3);
  });
  it('stellt alles auf festen Grund', () => {
    expect(DINGE.length).toBeGreaterThan(2000);
    expect(BAEUME.length).toBeGreaterThan(1200);
    for (const b of BAEUME) expect(nahe(b.x, b.z, 0.2)).toHaveLength(0);
  });
  it('findet mit dem Strahl dasselbe wie schrittweises Abtasten, auch bei schrägen Dächern', () => {
    let getroffen = 0;
    for (let n = 0; n < 60; n++) {
      const [x, z] = [PLAETZE[n % 9]!.x + (n % 7), PLAETZE[n % 9]!.z + (n % 5)];
      const [a, s] = [n * 0.77, 0.04 + (n % 7) * 0.07];
      const d = [Math.cos(a) * Math.cos(s), Math.sin(s), Math.sin(a) * Math.cos(s)] as const;
      const y = grund(x, z) + 3;
      if (bodenHoehe(x, z) > y) continue;
      const t = strahl(x, y, z, ...d, 90);
      let grob = Infinity;
      for (let w = 0; w < 90; w += 0.05) { const [px, py, pz] = [x + d[0] * w, y + d[1] * w, z + d[2] * w]; if (nahe(px, pz, 0).some((h) => py > h.y0 && py < dachHoehe(h, ...lokal(h, px, pz)))) { grob = w; break; } }
      if (grob < 0.2) continue;
      if (t) { getroffen++; expect(Math.abs(t.weit - grob)).toBeLessThan(0.11); } else expect(grob).toBe(Infinity);
    }
    expect(getroffen).toBeGreaterThan(20);
  });
  it('spannt Wimpelleinen bergab, und wer sich dranhängt, kommt unten an', () => {
    expect(SEILE.length).toBeGreaterThan(25);
    for (const s of SEILE) {
      expect(s.ay).toBeGreaterThan(s.by);
      const [dx, dz] = [(s.bx - s.ax) / s.lang, (s.bz - s.az) / s.lang];
      const r = lauf(heldAmStart({ x: s.ax + dx * 1.5, y: s.ay - 2.2, z: s.az + dz * 1.5, modus: 'luft' }), 0.1, () => ({}));
      expect(r.h.modus, `Seil ${s.nr}`).toBe('seil');
      expect(lauf(r.h, s.lang / 8 + 2, () => ({})).was, `Seil ${s.nr}`).toContain('seilende');
    }
  });
});

describe('Flo', () => {
  it('springt umso höher und weiter, je länger man hält', () => {
    const w = [0.05, 0.2, 0.35, 0.6].map((d) => { const r = lauf(markt, 1.2 + d, (_, t) => ({ knopf: t > 0.1 && t < 0.1 + d })); return r.hoch; });
    for (let i = 1; i < w.length; i++) expect(w[i]!).toBeGreaterThan(w[i - 1]!);
    expect(w[3]!).toBeGreaterThan(9);
  });
  it('kommt mit dem zweiten Sprung höher', () => {
    const einer = lauf(markt, 2, (_, t) => ({ knopf: t < 0.5 }));
    const zwei = lauf(markt, 2.5, (_, t) => ({ knopf: t < 0.5 || (t > 1 && t < 1.1) }));
    expect(zwei.was).toContain('luftsprung');
    expect(zwei.hoch).toBeGreaterThan(einer.hoch + 2);
  });
  it('läuft Wände hoch und oben über die Traufe aufs Dach', () => {
    let gut = 0;
    const haeuser = DAECHER.filter((h) => h.art === 'putz' && h.h < 13 && h.dach === 'sattel').slice(0, 40);
    for (const h of haeuser) {
      const [x, z] = welt(h, 0, h.t / 2 + 3);
      const [zx, zz] = [(h.x - x) / Math.hypot(h.x - x, h.z - z), (h.z - z) / Math.hypot(h.x - x, h.z - z)];
      if (nahe(x, z, 0.6).length || dingeNah(x, z, 0.6).length) { gut++; continue; }
      const r = lauf(heldAmStart({ x, y: grund(x, z), z, modus: 'boden' }), 5, (q) => ({ x: q.y > h.h ? 0 : zx, z: q.y > h.h ? 0 : zz }));
      if (r.h.y > h.h - 0.5) gut++;
    }
    expect(gut / haeuser.length).toBeGreaterThan(0.85);
  });
  it('rutscht auf sehr steilen Dächern und steht auf gewöhnlichen', () => {
    const steht = DAECHER.filter((h) => h.dach === 'sattel' && !h.name).slice(0, 30);
    for (const h of steht) { const r = lauf(heldAmStart({ x: h.x, y: first(h), z: h.z, modus: 'boden' }), 1, () => ({})); expect(Math.hypot(r.h.x - h.x, r.h.z - h.z)).toBeLessThan(1.5); }
    const spitz = DAECHER.find((h) => h.dach === 'spitz')!;
    const [x, z] = welt(spitz, spitz.b * 0.28, 0);
    const r = lauf(heldAmStart({ x, y: bodenHoehe(x, z), z, modus: 'boden' }), 1.5, () => ({}));
    expect(r.h.y).toBeLessThan(bodenHoehe(x, z) - 2);
  });
  it('schwingt an Fahnenstangen und fliegt beim Loslassen davon', () => {
    let [gehangen, geflogen] = [0, 0];
    for (const s of STANGEN.slice(0, 60)) {
      const [px, pz] = [s.x + s.ax * s.lang * 0.6, s.z + s.az * s.lang * 0.6];
      const [qx, qz] = [-s.az, s.ax];
      const r = lauf(heldAmStart({ x: px - qx * 1.4, y: s.y - 2.4, z: pz - qz * 1.4, vx: qx * 9, vz: qz * 9, vy: 1, modus: 'luft' }), 0.7, () => ({ knopf: true }));
      if (!r.was.includes('stange')) continue;
      gehangen++;
      // Loslassen und noch einmal tippen: Dann fliegt er ab.
      const e = lauf(r.h, 1.2, (_, t) => ({ knopf: t > 0.1 }));
      if (r.h.modus !== 'stange' || e.was.includes('schwung')) geflogen++;
    }
    expect(gehangen).toBeGreaterThan(40);
    expect(geflogen).toBe(gehangen);
  });
  it('federt auf Schirmen und Markisen, je tiefer der Fall, desto höher', () => {
    const d = DINGE.filter((q) => q.art === 'schirm' && nahe(q.x, q.z, 3).length === 0)[0]!;
    const hoch = [4, 10].map((f) => { const r = lauf(heldAmStart({ x: d.x, y: d.y1 + f, z: d.z, modus: 'luft' }), 0.6 + f * 0.09, () => ({})); expect(r.was).toContain('feder'); let h = r.h; const uhr = { rest: 0 }; let m = h.y; for (let i = 0; i < 55; i++) { h = takt(h, KEINE, ANFANG, 1 / 60, uhr).h; m = Math.max(m, h.y); if (h.vy < 0) break; } return m; });
    expect(hoch[1]!).toBeGreaterThan(hoch[0]!);
  });
  it('schwimmt, wenn er in die Ilm fällt, und findet notfalls den nächsten trockenen Fleck', () => {
    const r = lauf(heldAmStart({ x: 222, y: 2, z: 60, modus: 'luft' }), 3, () => ({}));
    expect(r.was).toContain('wasser'); expect(r.h.modus).toBe('schwimmt');
    const o = ausDemWasser(r.h); expect(imWasser(o.x, o.z)).toBe(false); expect(o.modus).toBe('boden');
  });
  it('zeigt mit dem Landering, wo er wirklich landet', () => {
    for (const vx of [6, 14, 22]) {
      const h = heldAmStart({ x: 0, y: 0.1, z: -4, vx, vy: 16, modus: 'luft' });
      const o = landeOrt(h, KEINE, ANFANG)!;
      const uhr = { rest: 0 };
      let q = h;
      for (let i = 0; i < 400 && q.modus === 'luft'; i++) q = takt(q, KEINE, ANFANG, 1 / 60, uhr).h;
      expect(Math.hypot(q.x - o.x, q.z - o.z)).toBeLessThan(1.2);
    }
  });
  it('bewegt sich bei jeder Bildrate gleich', () => {
    const e = (_: Held, t: number) => ({ x: -0.6, z: 0.8, knopf: t > 0.8 && t < 1.2 });
    const [a, b] = [lauf(markt, 2.4, e, 1 / 30).h, lauf(markt, 2.4, e, 1 / 120).h];
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1.6);
  });
  it('steckt nach blindem Herumlaufen nie in einem Haus', () => {
    for (const saat of [7, 7919, 15838, 39595, 47514]) {
      let h: Held = markt;
      const uhr = { rest: 0 };
      let n = saat;
      const w = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
      let e: Eingabe = KEINE;
      for (let i = 0; i < 5000; i++) {
        if (i % 20 === 0) { const a = w() * 6.28; e = { x: Math.cos(a), z: Math.sin(a), knopf: w() < 0.55, rolle: w() < 0.06, ueber: w() < 0.3 }; }
        h = takt(h, e, ANFANG, 1 / 30, uhr).h;
        if (!Number.isFinite(h.x + h.y + h.z + h.vx + h.vy + h.vz)) throw new Error('keine Zahl');
        for (const q of nahe(h.x, h.z, -0.12)) if (!(h.y > dachHoehe(q, ...lokal(q, h.x, h.z)) - 0.9 || h.y + 1.6 < q.y0 + 0.2)) throw new Error(`Haus ${q.nr} bei ${h.x.toFixed(1)},${h.y.toFixed(1)},${h.z.toFixed(1)}, ${h.modus}`);
      }
    }
  });
  it('kommt von jedem Platz zu jedem anderen', () => {
    const o = PLAETZE_ALT.map((p) => ({ name: p.name, ...SZENEN[PLAETZE.indexOf(p)]! }));
    for (const a of o) for (const b of o) if (a !== b) {
      const start = heldAmStart({ x: a.x, y: standHoehe(a.x, a.z, 2), z: a.z, modus: 'boden' });
      expect(rennen(start, b, 75, { nah: 9 }).da, `${a.name} → ${b.name}`).toBe(true);
    }
  });
});

describe('Lose Dinge', () => {
  it('rollen weg, kommen zur Ruhe, bleiben auf dem Boden und stecken nie ineinander', () => {
    let k = koerperAmStart();
    expect(k.length).toBeGreaterThan(20);
    const q = k.find((w) => w.art === 'fass' && Math.hypot(w.x, w.z) < 420)!;
    const held = { x: q.x - 0.6, y: q.y - 0.3, z: q.z, vx: 12, vy: 0, vz: 0 };
    let r = koerperTakt(k, held, 1 / 30);
    expect(r.stoesse.length).toBeGreaterThan(0);
    k = r.k;
    for (let i = 0; i < 900; i++) { r = koerperTakt(k, { x: k[q.nr]!.x + 20, y: 0, z: k[q.nr]!.z, vx: 0, vy: 0, vz: 0 }, 1 / 30); k = r.k; for (const w of k) expect(Number.isFinite(w.x + w.y + w.z)).toBe(true); }
    const n = k[q.nr]!;
    expect(Math.hypot(n.x - q.x, n.z - q.z)).toBeGreaterThan(2);
    expect(n.ruht).toBe(true);
  });
});

describe('Bild', () => {
  it('rückt auch mit den gerundeten Zeitstempeln eines iPhones in jedem Bild gleich weit', () => {
    const glatt = bildzeit();
    let h = heldAmStart({ x: 0, z: 16, modus: 'boden', vz: -11, blick: -Math.PI / 2 });
    const uhr: Uhr = { rest: 0.0041 };
    let alt = imBild(h, uhr);
    const wege: number[] = [];
    for (let i = 0; i < 55; i++) { h = takt(h, { x: 0, z: -1, knopf: false }, ANFANG, glatt((i % 3 === 0 ? 16 : 17) / 1000), uhr).h; const b = imBild(h, uhr); if (i > 30) wege.push(Math.hypot(b.x - alt.x, b.z - alt.z)); alt = b; }
    expect(Math.max(...wege) / Math.min(...wege)).toBeLessThan(1.02);
  });
  it('gleitet auch bei krummen Bildzeiten, statt zu springen', () => {
    let h = heldAmStart({ x: 0, z: 16, modus: 'boden', vz: -11, blick: -Math.PI / 2 });
    const uhr: Uhr = { rest: 0 };
    let alt = imBild(h, uhr);
    const tempi: number[] = [];
    for (let i = 0; i < 55; i++) { const dt = 0.014 + 0.007 * ((i * 7) % 5) / 5; h = takt(h, { x: 0, z: -1, knopf: false }, ANFANG, dt, uhr).h; const b = imBild(h, uhr); if (i > 30) tempi.push(Math.hypot(b.x - alt.x, b.z - alt.z) / dt); alt = b; }
    expect(Math.max(...tempi) / Math.min(...tempi)).toBeLessThan(1.05);
  });
  it('zeigt einen Versetzten sofort am neuen Ort', () => { const h = heldAmStart({ x: 50, z: 0, modus: 'boden' }); expect(imBild(h, { rest: 0, vor: { x: 0, y: 0, z: 0, blick: 0 } })).toBe(h); });
});

describe('Landen auf Dächern', () => {
  it('wirft niemanden vom Dach, auch nicht nach einem tiefen Fall', () => {
    for (const k of HAEUSER.filter((q) => q.name || q.nr % 6 === 0)) for (const hoch of [3, 6, 11]) {
      let h = heldAmStart({ x: k.x + 0.5, z: k.z + 0.5, y: bodenHoehe(k.x, k.z) + hoch });
      const uhr = { rest: 0 };
      for (let i = 0; i < 80; i++) { const v = h; h = takt(h, KEINE, ANFANG, 1 / 60, uhr).h; expect(Math.hypot(h.x - v.x, h.z - v.z), `${k.nr} ${k.name ?? ''} ${k.dach} ${hoch}`).toBeLessThan(1.5); }
    }
  });
});
