import { describe, expect, it } from 'vitest';
import { rng } from '../core/rng';
import { ausKastenSchieben } from '../abenteuer/logik';
import { autoAmStart, steckt, type Auto } from './fahren';
import {
  FUSS_OST, FUSS_RADIUS, MUSCHELN, RENNEN, aussteigen, autoKaesten, autoRufen, darfAussteigen, darfEinsteigen, fussTakt, muschelBei,
  muschelnBereinigen, verkehrFuerFuss, type Fuss, type FussEingabe,
} from './fuss';
import { FAHRBAHN, HAUSFRONT, L, SPERRE_X, WASSERKANTE, bodenhoehe, hindernisseNah } from './ort';
import { SPUREN, WAGEN_LAENGE, nahe, verkehrAmStart, verkehrKaesten, verkehrTakt } from './verkehr';

const DT = 1 / 60;
const bei = (x: number, z: number, mehr: Partial<Fuss> = {}): Fuss =>
  ({ x, z, y: bodenhoehe(x, z), vy: 0, amBoden: true, blick: 0, kam: 0, v: 0, phase: 0, ...mehr });
const auto = (x: number, z: number, mehr: Partial<Auto> = {}): Auto => ({ ...autoAmStart(), x, z, ...mehr });
const gehen = (f: Fuss, e: Partial<FussEingabe>, s: number, dt = DT) => {
  for (let t = 0; t < s - 1e-9; t += dt) f = fussTakt(f, { x: 0, y: 0, springen: false, ...e }, dt, hindernisseNah(f.z));
  return f;
};

describe('Laufen', () => {
  it('geht dorthin, wohin der Stick auf dem Bild zeigt', () => {
    expect(gehen(bei(-30, 60), { y: -1 }, 1).z).toBeLessThan(56);
    expect(gehen(bei(-30, 60), { y: 1 }, 1).z).toBeGreaterThan(64);
    expect(gehen(bei(-30, 60), { x: 1 }, 0.6).x).toBeGreaterThan(-29);
    expect(gehen(bei(-40, 60), { x: -1 }, 0.6).x).toBeLessThan(-41);
  });
  it('dreht die Kamera seitlich mit, beim Umkehren nicht', () => {
    expect(gehen(bei(-36, 60), { x: 1 }, 1).kam).toBeLessThan(-1);
    expect(Math.abs(gehen(bei(-30, 60), { y: 1 }, 2).kam)).toBeLessThan(1e-6);
  });
  it('geht halb gedrückt, rennt voll gedrückt und steht ohne Daumen', () => {
    const halb = gehen(bei(-30, 60), { y: -0.5 }, 1);
    expect(halb.v).toBeGreaterThan(1.2);
    expect(halb.v).toBeLessThan(2.6);
    const voll = gehen(bei(-30, 60), { y: -1 }, 1);
    expect(voll.v).toBeCloseTo(RENNEN, 1);
    expect(gehen(voll, {}, 0.5).v).toBe(0);
  });
  it('kommt nur mit einem Sprung auf die Strandmauer', () => {
    expect(gehen(bei(-20.8, 40, { kam: Math.PI / 2, blick: Math.PI / 2 }), { y: -1 }, 2).x).toBeGreaterThan(-22.4);
    let f = bei(-21.6, 40, { kam: Math.PI / 2, blick: Math.PI / 2 });
    f = gehen(f, { springen: true }, DT);
    let oben = 0;
    for (let i = 0; i < 90; i++) {
      f = gehen(f, { y: f.x > -22.5 ? -0.6 : 0 }, DT);
      oben = Math.max(oben, f.y);
      if (f.amBoden && i > 20) break;
    }
    expect(oben).toBeGreaterThan(0.85);
    expect(f.y).toBeCloseTo(0.75, 2);
  });
  it('landet nach jedem Sprung wieder und springt nicht in der Luft', () => {
    let f = bei(-30, 60);
    let hoch = 0;
    for (let i = 0; i < 40; i++) {
      f = gehen(f, { springen: true }, DT);
      hoch = Math.max(hoch, f.y - bodenhoehe(f.x, f.z));
    }
    expect(hoch).toBeLessThan(1.2);
    expect(gehen(f, {}, 1.5)).toMatchObject({ amBoden: true, vy: 0 });
  });
  it('ist bei jeder Bildrate gleich schnell', () => {
    const a = gehen(bei(-30, 60), { y: -1 }, 4, 1 / 30);
    const b = gehen(bei(-30, 60), { y: -1 }, 4, 1 / 60);
    expect(Math.abs(a.z - b.z)).toBeLessThan(0.3);
  });
});

describe('Niemand wird angefahren', () => {
  it('auch nicht, wer zehn Minuten lang blind über die Straße irrt', () => {
    const w = rng(41);
    for (const saat of [0, 1, 2]) {
      let v = verkehrAmStart();
      let f = bei(3.5 - saat * 3.5, 60);
      let e: FussEingabe = { x: 0, y: -1, springen: false };
      let engste = 99;
      for (let i = 0; i < 60 * 200; i++) {
        if (i % 35 === 0) e = { x: w.zahl() * 2 - 1, y: w.zahl() * 2 - 1, springen: w.zahl() < 0.2 };
        // Bleibt in Straßennähe, damit wirklich etwas passieren könnte.
        if (Math.abs(f.x) > 8.5) { f = { ...f, kam: f.x > 0 ? Math.PI / 2 : -Math.PI / 2 }; e = { x: 0, y: -1, springen: false }; }
        v = verkehrTakt(v, { x: f.x, z: f.z, vz: 0, zuFuss: true }, DT);
        f = fussTakt(f, e, DT, [...hindernisseNah(f.z), ...verkehrFuerFuss(v, f.z)]);
        for (const a of v) {
          const dx = Math.max(0, Math.abs(f.x - SPUREN[a.spur]!.x) - 0.95);
          const dz = Math.max(0, Math.abs(f.z - nahe(a.z, f.z)) - WAGEN_LAENGE / 2);
          engste = Math.min(engste, Math.hypot(dx, dz));
        }
      }
      expect(engste, `Saat ${saat}`).toBeGreaterThan(0.2);
    }
  }, 120000);
  it('hält der Verkehr für jemanden auf der Spur und rollt danach weiter', () => {
    let v = verkehrAmStart();
    for (let i = 0; i < 60 * 25; i++) v = verkehrTakt(v, { x: 1.9, z: 60, vz: 0, zuFuss: true }, DT);
    expect(v.some((a) => a.spur === 1 && a.v < 0.3)).toBe(true);
    for (let i = 0; i < 60 * 20; i++) v = verkehrTakt(v, { x: 12, z: 60, vz: 0, zuFuss: true }, DT);
    expect(v.every((a) => a.v > 4)).toBe(true);
  });
  it('lässt sich die Straße überqueren', () => {
    for (let start = 0; start < 12; start++) {
      let v = verkehrAmStart();
      let f = bei(9, 120, { kam: Math.PI / 2, blick: Math.PI / 2 });
      for (let i = 0; i < start * 90; i++) v = verkehrTakt(v, { x: 20, z: 120, vz: 0, zuFuss: true }, DT);
      let s = 0;
      while (f.x > -9.5 && s < 25) {
        v = verkehrTakt(v, { x: f.x, z: f.z, vz: 0, zuFuss: true }, DT);
        f = fussTakt(f, { x: 0, y: -1, springen: false }, DT, [...hindernisseNah(f.z), ...verkehrFuerFuss(v, f.z)]);
        s += DT;
      }
      expect(s, `Start ${start}`).toBeLessThan(20);
    }
  });
});

describe('Ein- und Aussteigen', () => {
  const stellen = [auto(5.1, 40), auto(-30, 60, { blick: 1.1 }), auto(18, 120, { blick: -1.57 }), auto(12.6, 60), auto(-12, 80, { blick: 2.5 })];
  it('stellt einen auf freien Boden, in Reichweite der Tür', () => {
    for (const a of stellen) {
      const kaesten = [...hindernisseNah(a.z), ...autoKaesten(a)];
      const f = aussteigen(a, kaesten)!;
      expect(f).not.toBeNull();
      expect(darfEinsteigen(f, a)).toBe(true);
      for (const k of kaesten) expect(ausKastenSchieben(f.x, f.z, FUSS_RADIUS, k)).toBeNull();
    }
  });
  it('geht nur im Stehen und nicht in den fließenden Verkehr', () => {
    expect(darfAussteigen(auto(0, 0, { v: 6 }))).toBe(false);
    const a = auto(5.1, 40);
    const links = { spur: 1, z: 44, v: 15, wunsch: 15, typ: 0, farbe: 0, bremst: false };
    const f = aussteigen(a, [...autoKaesten(a), ...verkehrFuerFuss([links], 40)])!;
    expect(f.x).toBeGreaterThan(6);
  });
  it('ruft das Auto an einen freien Platz neben den Fahrspuren', () => {
    const v = verkehrAmStart();
    for (let z = 0; z < L; z += 7) {
      for (const x of [-45, -28, -15, -11, 3, 12.5, 24]) {
        if (hindernisseNah(z).some((k) => ausKastenSchieben(x, z, FUSS_RADIUS, k))) continue;
        const kaesten = [...hindernisseNah(z, 40), ...verkehrKaesten(v, z)];
        const a = autoRufen(bei(x, z), kaesten);
        expect(a, `${x} ${z}`).not.toBeNull();
        expect(steckt(a!.x, a!.z, a!.blick, kaesten)).toBe(0);
        expect(Math.min(...SPUREN.map((s) => Math.abs(s.x - a!.x)))).toBeGreaterThan(2);
        expect(Math.hypot(a!.x - x, a!.z - z)).toBeLessThan(32);
      }
    }
  });
});

describe('Goldene Muscheln', () => {
  it('sind alle zu Fuß erreichbar — die auf der Mauer nur im Sprung', () => {
    // Flutfüllung über das ganze Stück, in halben Metern; die Mauer gilt als überspringbar.
    const G = 0.4;
    const spalten = Math.ceil((FUSS_OST - WASSERKANTE) / G);
    const zeilen = Math.round(L / G);
    const offen = new Uint8Array(spalten * zeilen);
    for (let j = 0; j < zeilen; j++) {
      const z = j * G;
      const nah = hindernisseNah(z, 2).filter((k) => k.hoehe > 0.8);
      for (let i = 0; i < spalten; i++) {
        const x = WASSERKANTE + 1 + i * G;
        if (x < FUSS_OST && nah.every((k) => ausKastenSchieben(x, z, FUSS_RADIUS, k) === null)) offen[j * spalten + i] = 1;
      }
    }
    const stapel = [Math.round(20 / G) * spalten + Math.round((-30 - WASSERKANTE - 1) / G)];
    while (stapel.length) {
      const n = stapel.pop()!;
      if (offen[n] !== 1) continue;
      offen[n] = 2;
      const i = n % spalten;
      const j = (n - i) / spalten;
      if (i > 0) stapel.push(n - 1);
      if (i < spalten - 1) stapel.push(n + 1);
      stapel.push(((j + 1) % zeilen) * spalten + i, ((j + zeilen - 1) % zeilen) * spalten + i);
    }
    MUSCHELN.forEach((m, nr) => {
      const i = Math.round((m.x - WASSERKANTE - 1) / G);
      const j = Math.round(m.z / G) % zeilen;
      expect(offen[j * spalten + i], `Muschel ${nr}`).toBe(2);
      const unten = m.y === 0 ? bodenhoehe(m.x, m.z) : 0.14;
      expect(muschelBei(bei(m.x, m.z + L, { y: unten }), new Set())).toBe(m.y === 0 ? nr : -1);
      if (m.y > 0) expect(muschelBei(bei(m.x, m.z, { y: 0.75 }), new Set())).toBe(nr);
    });
  });
  it('liegen nie auf der Fahrbahn und nie im Haus', () => {
    for (const m of MUSCHELN) {
      expect(Math.abs(m.x)).toBeGreaterThan(FAHRBAHN);
      expect(m.x).toBeLessThan(SPERRE_X);
      if (m.x > HAUSFRONT) expect(m.x).toBeLessThan(FUSS_OST);
    }
  });
  it('zählen nur einmal, und der Speicher verträgt Unsinn', () => {
    const m = MUSCHELN[0]!;
    expect(muschelBei(bei(m.x, m.z), new Set([0]))).toBe(-1);
    expect(muschelnBereinigen({ muscheln: [3, 3, 'x', -1, 99, 2.5, 7] })).toEqual([3, 7]);
    expect(muschelnBereinigen(null)).toEqual([]);
  });
});
