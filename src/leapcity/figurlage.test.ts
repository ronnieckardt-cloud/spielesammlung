import { describe, expect, it } from 'vitest';
import { ANFANG, KEINE, heldAmStart, takt, type Held } from './bewegung';
import { STEIL, figurLage } from './figurlage';
import { HAEUSER, dachHoehe, grund, lokal, nahe, ueberstand, welt } from './stadt';
import { dingeNah } from './dinge';

/** Jedes dritte erreichbare Haus der Altstadt geradewegs hinauf. */
const wege = HAEUSER.filter((h) => h.nr % 3 === 0 && h.ebenen.length > 0 && h.h - h.y0 < 16 && Math.abs(h.x) < 300 && Math.abs(h.z) < 300 && h.y0 <= grund(h.x, h.z) + 0.5).flatMap((h) => {
  const [x, z] = welt(h, h.b * 0.1, h.t / 2 + 2.2);
  if (nahe(x, z, 0.6).length || dingeNah(x, z, 0.8).length || nahe(x + (x - h.x) * 0.3, z + (z - h.z) * 0.3, 0.5).length) return [];
  const [ux, uz] = [h.s, -h.c];
  const l: Held[] = [];
  let q = heldAmStart({ x, z, y: grund(x, z), modus: 'boden', blick: Math.atan2(uz, ux) });
  const uhr = { rest: 0 };
  for (let i = 0, oben = 0; i < 420 && oben < 50; i++) { q = takt(q, { ...KEINE, x: ux, z: uz }, ANFANG, 1 / 60, uhr).h; if (q.modus === 'boden' && q.y > h.h - 0.5) oben++; if ((oben && q.modus === 'boden') || (q.modus === 'kante' && q.kante!.haus === h)) l.push(structuredClone({ ...q, kante: q.kante && { ...q.kante }, wand: null })); }
  return [{ h, l }];
});
describe('Wo Flo zu sehen ist', () => {
  it('findet genug Dächer, auch steile', () => { expect(wege.length).toBeGreaterThan(40); expect(wege.filter((w) => w.l.some((q) => figurLage(q).steil)).length).toBeGreaterThan(8); });
  it('hängt mit Kopf und Brust vor dem Dachüberstand, nicht darin', () => {
    for (const { h, l } of wege) for (const q of l) if (q.modus === 'kante' && q.kante!.zieht <= 0) {
      const o = figurLage(q); const [lx, lz] = lokal(h, o.x, o.z); const [ux, uz] = ueberstand(h);
      const vorn = Math.abs(q.kante!.nx * h.c + q.kante!.nz * h.s) > 0.5 ? Math.abs(lx) - h.b / 2 - ux : Math.abs(lz) - h.t / 2 - uz;
      expect(vorn, `Haus ${h.nr} ${h.dach}`).toBeGreaterThan(0.2);
    }
  });
  it('steckt auf dem Dach nie mit der Brust in den Ziegeln', () => {
    for (const { h, l } of wege) for (const q of l) if (q.modus === 'boden') {
      const { x, y, z, steil } = figurLage(q); const w = Math.hypot(1, steil?.st ?? 0);
      const [px, py, pz] = steil ? [x + (steil.gx / w) * 1.2, y + (steil.st / w) * 1.2, z + (steil.gz / w) * 1.2] : [x, y + 1.2, z];
      for (const k of nahe(px, pz, 0)) expect(py - dachHoehe(k, ...lokal(k, px, pz)), `Haus ${h.nr} ${h.dach}`).toBeGreaterThan(0.25);
    }
    expect(STEIL).toBeGreaterThan(1);
  });
});
