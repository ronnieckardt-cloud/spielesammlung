import { describe, expect, it } from 'vitest';
import { rng } from '../../core/rng';
import { AB_LANG, AB_VIER, liedBauen } from './lied';
import { druecken, loslassen, neueRunde, notenZeit, sek, takt, zuenden } from './logik';
import type { Runde } from './logik';

const LEVEL = Array.from({ length: 40 }, (_, i) => i + 1);
const still = () => {};

/** Ein Spieler mit einem Daumen, der im Schnitt um `streuung` Sekunden danebenliegt. */
function spielen(level: number, streuung: number, feuer: (r: Runde) => boolean = () => false): Runde {
  const r = neueRunde(level);
  const z = rng(level * 77 + 5);
  const plan = r.lied.noten.flatMap((n, i) => {
    const fehler = (z.zahl() + z.zahl() + z.zahl() - 1.5) * 2 * streuung;
    const an = notenZeit(r.lied, i) + fehler;
    return [{ t: an, spur: n.spur, an: true }, { t: an + (n.lang ? sek(r.lied, n.laenge) + 0.02 : 0.07), spur: n.spur, an: false }];
  }).sort((a, b) => a.t - b.t);
  let k = 0;
  while (!r.vorbei) {
    takt(r, 1 / 60, still);
    while (k < plan.length && plan[k]!.t <= r.zeit) {
      const p = plan[k++]!;
      if (p.an) druecken(r, p.spur, still);
      else loslassen(r, p.spur, still);
    }
    if (feuer(r)) zuenden(r);
  }
  return r;
}

describe('Lieder', () => {
  const lieder = LEVEL.map(liedBauen);

  it('sind mit einem Daumen spielbar: genug Zeit zwischen den Tönen, auch nach langen', () => {
    for (const l of lieder)
      l.noten.slice(1).forEach((n, k) => {
        const v = l.noten[k]!;
        expect(sek(l, n.schlag - v.schlag), `Level ${l.level}`).toBeGreaterThan(0.21);
        if (v.lang) expect(sek(l, n.schlag - v.schlag - v.laenge)).toBeGreaterThan(0.4);
      });
  });

  it('dauern rund eine Dreiviertelminute und sind bei gleicher Nummer gleich', () => {
    for (const l of lieder) {
      expect(sek(l, l.schlaege)).toBeGreaterThan(33);
      expect(sek(l, l.schlaege)).toBeLessThan(52);
    }
    expect(liedBauen(9)).toEqual(lieder[8]);
  });

  it('werden dichter und bringen Neues einzeln', () => {
    const dichte = (l: (typeof lieder)[number]) => l.noten.length / sek(l, l.schlaege);
    const mittel = (a: number, b: number) => lieder.slice(a, b).reduce((s, l) => s + dichte(l), 0) / (b - a);
    expect(mittel(5, 10)).toBeGreaterThan(mittel(0, 4) * 1.2);
    expect(mittel(20, 40)).toBeGreaterThan(mittel(5, 10) * 1.15);
    expect(lieder.slice(0, AB_LANG - 1).some((l) => l.noten.some((n) => n.lang))).toBe(false);
    expect(lieder.slice(AB_LANG - 1).every((l) => l.noten.some((n) => n.lang))).toBe(true);
    for (const l of lieder) expect(new Set(l.noten.map((n) => n.spur)).size).toBe(l.level < AB_VIER ? 3 : 4);
  });

  it('legen tiefe Töne nach links und hohe nach rechts', () => {
    for (const l of lieder)
      for (const a of l.noten) for (const b of l.noten) if (a.midi < b.midi) expect(a.spur).toBeLessThanOrEqual(b.spur);
  });
});

describe('Spiel', () => {
  it('ist in jedem Level fehlerfrei zu schaffen, und kein Ergebnis übersteigt die Obergrenze des Servers', () => {
    for (const l of LEVEL) {
      const r = spielen(l, 0, () => true);
      expect(r, `Level ${l}`).toMatchObject({ gewonnen: true, zahl: { verpasst: 0, gut: 0 } });
      expect(r.punkte).toBeLessThan(30000);
    }
  });

  it('trägt einen ungenauen Spieler durch die ersten Level, einen sehr ungenauen nicht durch die späten', () => {
    expect(LEVEL.slice(0, 10).filter((l) => spielen(l, 0.07).gewonnen).length).toBeGreaterThanOrEqual(9);
    expect(LEVEL.slice(20).filter((l) => spielen(l, 0.17).gewonnen).length).toBeLessThan(5);
  });

  it('belohnt Genauigkeit', () => {
    for (const l of [2, 8, 20]) expect(spielen(l, 0.01).punkte).toBeGreaterThan(spielen(l, 0.07).punkte * 1.15);
  });

  it('lässt blindes Trommeln auf allen Tasten scheitern', () => {
    for (const l of [1, 5, 12, 25]) {
      const r = neueRunde(l);
      for (let k = 0; !r.vorbei; k++) {
        takt(r, 1 / 60, still);
        if (k % 7 === 0) druecken(r, (k / 7) % r.lied.spuren, still);
      }
      expect(r.gewonnen, `Level ${l}`).toBe(false);
    }
  });

  it('gibt für das Feuerwerk doppelte Punkte, aber nur mit vollem Vorrat', () => {
    expect(zuenden(neueRunde(1))).toBe(false);
    expect(spielen(8, 0, () => true).punkte).toBeGreaterThan(spielen(8, 0).punkte * 1.1);
  });

  it('straft Prellen nicht und zählt zu früh losgelassene lange Töne als Treffer ohne Zuschlag', () => {
    const r = neueRunde(AB_LANG);
    const i = r.lied.noten.findIndex((n) => n.lang);
    r.lied.noten.forEach((_, k) => k < i && (r.wertung[k] = 'perfekt'));
    r.zeit = notenZeit(r.lied, i);
    const spur = r.lied.noten[i]!.spur;
    druecken(r, spur, still);
    const { punkte } = r;
    takt(r, 0.05, still);
    druecken(r, spur, still);
    expect(r.serie).toBe(1);
    loslassen(r, spur, still);
    expect(r).toMatchObject({ punkte, serie: 1 });
  });
});
