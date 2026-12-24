import { describe, expect, it } from 'vitest';
import { PAD_AUS, PAD_TASTEN, TASTE, naechster, padTakt, stick, type PadRoh } from './pad';

const roh = (an: number[] = [], axes = [0, 0, 0, 0]): PadRoh => ({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: an.includes(i), value: Number(an.includes(i)) })) });
describe('Controller', () => {
  it('hält einen leicht verzogenen Stick für losgelassen und erreicht trotzdem vollen Ausschlag', () => {
    expect(stick(0.1, -0.12)).toEqual([0, 0]);
    expect(Math.hypot(...stick(0.7, 0.68))).toBeCloseTo(1);
    expect(stick(NaN, 0)).toEqual([0, 0]);
  });
  it('meldet Drücken und Loslassen genau einmal, auch wenn der Controller ausgeht', () => {
    let p = padTakt(PAD_AUS, roh([0]), 0.016); expect([...p.neu]).toEqual([0]);
    p = padTakt(p, roh([0]), 0.016); expect(p.neu.size).toBe(0);
    p = padTakt(p, null, 0.016); expect([...p.losgelassen]).toEqual([0]); expect(p.an).toBe(false);
    expect(padTakt(p, null, 0.016).losgelassen.size).toBe(0);
  });
  it('geht im Menü einen Schritt je Druck und wiederholt erst nach einer Pause', () => {
    let p = padTakt(PAD_AUS, roh([TASTE.runter]), 0.016); expect(p.schritt).toEqual([0, 1]);
    let n = 0; for (let i = 0; i < 20; i++) { p = padTakt(p, roh([TASTE.runter]), 0.016); if (p.schritt) n++; } expect(n).toBe(0);
    for (let i = 0; i < 25; i++) { p = padTakt(p, roh([TASTE.runter]), 0.016); if (p.schritt) n++; } expect(n).toBeGreaterThan(1);
  });
  it('legt nichts auf die Sticks: Der Nimbus kann sie nicht drücken', () => { for (const i of [10, 11]) { expect(PAD_TASTEN[i]).toBeUndefined(); expect(Object.values(TASTE)).not.toContain(i); } });
  it('findet im Menü den Knopf, der in der Richtung liegt', () => {
    const l = [{ x: 0, y: 0, b: 300, h: 50 }, { x: 0, y: 60, b: 140, h: 50 }, { x: 160, y: 60, b: 140, h: 50 }, { x: 260, y: -60, b: 48, h: 48 }];
    expect(naechster(l, 1, [1, 0])).toBe(2); expect(naechster(l, 2, [0, -1])).toBe(0); expect(naechster(l, 0, [0, -1])).toBe(3); expect(naechster(l, 1, [0, 1])).toBe(-1); expect(naechster([], 0, [0, 1])).toBe(-1);
  });
});
