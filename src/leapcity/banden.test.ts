import { describe, expect, it } from 'vitest';
import { auftragTakt, laufAnfang, type Lauf } from './auftrag';
import { SORTEN, TATEN, bandeTakt, bandeWeit, bandenauftrag, neueBande, type Bande } from './banden';
import { STRASSEN, grund, nahe } from './stadt';

describe('Banden in der Stadt', () => {
  const schiller = STRASSEN.find((s) => s.name === 'Schillerstraße')!.p[0]!;
  it('lässt die allererste durch die Schillerstraße laufen', () => {
    expect(neueBande(0, { x: schiller[0] + 20, z: schiller[1] + 30 })!.strasse).toBe('Schillerstraße');
  });
  it('findet überall in der Stadt bald eine, in Sichtweite, aber nie direkt vor der Nase', () => {
    let [da, alle] = [0, 0];
    for (const s of STRASSEN) for (const [x, z] of s.p) { alle++; const b = neueBande(1 + (alle % 9), { x, z }); if (!b) continue; da++; expect(bandeWeit(b, { x, z })).toBeGreaterThan(24); }
    expect(da / alle).toBeGreaterThan(0.75);
  });
  it('geht auf dem Boden und nie durch Häuser', () => {
    for (let nr = 0; nr < 12; nr++) {
      const s = STRASSEN[(nr * 5) % STRASSEN.length]!; const h = { x: s.p[0]![0], y: 50, z: s.p[0]![1] };
      let b: Bande | null = neueBande(nr, h); let schlecht = 0;
      for (let i = 0; i < 1500 && b; i++) { b = bandeTakt(b, h, 1 / 20); for (const g of b?.leute ?? []) if (nahe(g.x, g.z, 0.1).some((q) => q.art !== 'bruecke') || Math.abs(g.y - grund(g.x, g.z)) > 1.2) schlecht++; }
      expect(schlecht, s.name).toBe(0);
    }
  });
  it('bleibt stehen, wenn man herankommt, tut aber nichts von allein; auf Wunsch wird daraus eine Rauferei an Ort und Stelle', () => {
    let b = neueBande(0, { x: schiller[0], z: schiller[1] })!; const g = b.leute[0]!; const h = { x: g.x + 3, y: g.y, z: g.z };
    for (let i = 0; i < 200; i++) b = bandeTakt(b, h, 1 / 30)!;
    expect(b.steht).toBe(true); expect(b.leute.every((q) => q.zustand === 'wartet')).toBe(true);
    const { a, kampf } = bandenauftrag(b, h); expect(kampf.leute.map((q) => [q.x, q.z])).toEqual(b.leute.map((q) => [q.x, q.z]));
    // Liegen alle, ist der Auftrag geschafft.
    const l: Lauf = { ...laufAnfang(a), aktiv: true, kampf: { ...kampf, leute: kampf.leute.map((q) => ({ ...q, zustand: 'sitzt' as const, uhr: 9 })) } };
    let [q, m]: [Lauf, string | null] = [l, null]; for (let i = 0; i < 200 && !m; i++) { const n = auftragTakt(q, h as never, {} as never, 1 / 30, 1); q = n.l; m = n.meldung; }
    expect(m).toBe('geschafft');
  });
  it('hat für jede Bande einen guten Grund', () => { for (const q of TATEN) { expect(q.grund.length).toBeGreaterThan(20); expect(q.danach.length).toBeGreaterThan(15); } for (const s of SORTEN) { expect(s.leute.length).toBeLessThanOrEqual(4); } });
});
