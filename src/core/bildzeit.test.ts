import { describe, expect, it } from 'vitest';
import { bildzeit } from './bildzeit';

const lauf = (abstaende: number[]) => { const f = bildzeit(); return abstaende.map((q) => f(q / 1000)); };
const summe = (l: number[]) => l.reduce((a, b) => a + b, 0);

describe('bildzeit', () => {
  it('macht aus gerundeten Zeitstempeln wieder gleichmäßige Bilder', () => {
    const l = lauf(Array.from({ length: 300 }, (_, i) => (i % 3 === 0 ? 16 : 17)));
    expect(new Set(l).size).toBe(1);
    expect(l[0]).toBeCloseTo(1 / 60, 12);
  });
  it('lässt feste Schritte dadurch gleich oft fallen', () => {
    const f = bildzeit(); let rest = 0; const zahl = new Set<number>();
    for (let i = 0; i < 600; i++) { rest += f((i % 3 === 0 ? 16 : 17) / 1000); let n = 0; while (rest >= 1 / 120) { rest -= 1 / 120; n++; } zahl.add(n); }
    expect([...zahl]).toEqual([2]);
  });
  it('kennt auch 120 und 30 Bilder je Sekunde', () => {
    expect(new Set(lauf([8, 8, 9, 8, 8, 9])).size).toBe(1);
    expect(lauf([33, 33, 34])[2]).toBeCloseTo(1 / 30, 12);
  });
  it('geht auf keinem Bildschirm falsch: Die Summe stimmt immer', () => {
    for (const ms of [6.94, 10, 11.1, 13.3, 16.6, 16.9, 20, 27.5]) { const l = lauf(Array.from({ length: 500 }, () => ms)); expect(Math.abs(summe(l) - ms / 2), String(ms)).toBeLessThan(0.006); }
  });
  it('reicht lange Pausen und Unsinn durch', () => { expect(lauf([500])[0]).toBeCloseTo(0.5, 2); expect(lauf([0, -5])).toEqual([0, 0]); });
});
