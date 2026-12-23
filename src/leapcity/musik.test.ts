import { describe, expect, it } from 'vitest';
import { noten, STUECKE, stueckFuer, type Stueck } from './musik';

const alle = Object.keys(STUECKE) as Stueck[];
describe('Die Musik', () => {
  it('schreibt bei gleicher Lage immer dieselben Noten', () => { for (const s of alle) for (let t = 0; t < 20; t++) expect(noten(s, t, { schwung: 0.6 })).toEqual(noten(s, t, { schwung: 0.6 })); });
  it('bleibt im Takt und in spielbaren Lagen', () => {
    for (const s of alle) for (let t = 0; t < 34; t++) for (const k of [0, 0.4, 1]) for (const n of noten(s, t, { schwung: k })) {
      expect(n.s).toBeGreaterThanOrEqual(0); expect(n.s).toBeLessThan(STUECKE[s].schlaege); expect(n.l).toBeGreaterThan(0); expect(n.l).toBeLessThanOrEqual(1);
      if (n.i === 'bass') { expect(n.n).toBeGreaterThanOrEqual(24); expect(n.n).toBeLessThanOrEqual(60); }
      if (['tasten', 'zupf', 'orgel', 'pfeife', 'flaeche'].includes(n.i)) { expect(n.n).toBeGreaterThanOrEqual(38); expect(n.n).toBeLessThanOrEqual(96); }
    }
  });
  it('wird mit mehr Schwung voller, nie leerer', () => { for (const s of alle) for (let t = 2; t < 18; t++) expect(noten(s, t, { schwung: 1 }).length).toBeGreaterThanOrEqual(noten(s, t, { schwung: 0 }).length); });
  it('spielt nie so viele Töne auf einmal, dass ein altes iPad stolpert', () => { for (const s of alle) for (let t = 0; t < 34; t++) { const l = noten(s, t, { schwung: 1 }).filter((n) => !['kick', 'snare', 'hat', 'offen', 'schnipp'].includes(n.i)); for (let q = 0; q < STUECKE[s].schlaege; q += 0.25) expect(l.filter((n) => n.s <= q && n.s + n.d > q).length, `${s} ${t} ${q}`).toBeLessThanOrEqual(12); } });
  it('hat auf der Eins immer eine Trommel, sobald der Beat läuft', () => { for (const s of alle) for (let t = 2; t < 34; t++) expect(noten(s, t, { schwung: 0.5 }).some((n) => n.i === 'kick' && n.s < 0.1), `${s} ${t}`).toBe(true); });
  it('wählt nach Ort, Tageszeit und Gefahr', () => {
    expect(stueckFuer({ x: 0, z: 0, nacht: false, kampf: false, park: false })).toBe('altstadt');
    expect(stueckFuer({ x: -260, z: 0, nacht: false, kampf: false, park: false })).toBe('theater');
    expect(stueckFuer({ x: 160, z: 160, nacht: false, kampf: false, park: true })).toBe('park');
    expect(stueckFuer({ x: 160, z: 160, nacht: true, kampf: false, park: true })).toBe('nacht');
    expect(stueckFuer({ x: 0, z: 0, nacht: true, kampf: true, park: false })).toBe('kampf');
  });
});
