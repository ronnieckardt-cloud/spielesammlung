import { describe, expect, it } from 'vitest';
import { saatAus } from '../../core/rng';
import { andersAufgabe, drehen, spiegeln } from './anders';
import type { Zelle } from './anders';
import { felderAufgabe, reiheAufgabe, reihenfolge } from './felder';
import { zeichenAufgabe } from './zeichen';

/** Dieselben Saaten wie im Spiel. */
const faelle = <T,>(f: (saat: number, level: number) => T, je = 12): { level: number; a: T }[] =>
  Array.from({ length: 40 }, (_, l) => l + 1).flatMap((level) =>
    Array.from({ length: je }, (_, i) => ({ level, a: f(saatAus('gehirnjogging', level, i), level) })),
  );

/** Unabhängig von Lage und Drehung, aber nicht von der Spiegelung. */
function kennung(f: readonly Zelle[]): string {
  return [0, 1, 2, 3]
    .map((n) => {
      const d = drehen(f, n);
      const x = Math.min(...d.map((z) => z[0]));
      const y = Math.min(...d.map((z) => z[1]));
      return d.map((z) => `${z[0] - x}${z[1] - y}`).sort().join('-');
    })
    .sort()[0]!;
}

describe('Welche ist anders?', () => {
  it('hat genau eine, die aus der Reihe tanzt', () => {
    for (const { level, a } of faelle(andersAufgabe)) {
      const lage = (f: readonly Zelle[]) => f.map(String).sort().join('|');
      const andere = a.figuren.filter((_, i) => i !== a.anders);
      const sie = a.figuren[a.anders]!;
      if (a.gedreht) {
        expect(new Set(andere.map(kennung)).size, `Level ${level}`).toBe(1);
        expect(kennung(sie), `Level ${level}`).not.toBe(kennung(andere[0]!));
        expect(kennung(spiegeln(sie))).toBe(kennung(andere[0]!));
      } else {
        expect(new Set(andere.map(lage)).size).toBe(1);
        expect(lage(sie), `Level ${level}`).not.toBe(lage(andere[0]!));
      }
    }
  });
});

describe('Welches Zeichen fehlt?', () => {
  it('stimmt mit genau einem der vier Zeichen', () => {
    for (const { a } of faelle(zeichenAufgabe)) {
      const [rechnung, ergebnis] = a.rechts.split(' = ');
      const passt = a.antworten.map((zeichen) => {
        const js = `${a.links} ${zeichen} ${rechnung}`.replace('−', '-').replace('×', '*').replace('÷', '/');
        // Eigene Rechnung mit Punkt vor Strich, nicht die des Erzeugers.
        return Math.abs(Number(new Function(`return ${js}`)()) - Number(ergebnis)) < 1e-9;
      });
      expect(passt.filter(Boolean)).toHaveLength(1);
      expect(passt[a.richtig]).toBe(true);
    }
  });
});

describe('Felder und Reihenfolge', () => {
  it('leuchtet verschiedene Felder an, die es gibt', () => {
    for (const { a } of faelle(felderAufgabe)) {
      expect(new Set(a.leuchtet).size).toBe(a.leuchtet.length);
      expect(Math.max(...a.leuchtet)).toBeLessThan(a.seite * a.seite);
      // Nie mehr als die Hälfte: Sonst merkte man sich besser die dunklen.
      expect(a.leuchtet.length).toBeLessThanOrEqual((a.seite * a.seite) / 2);
    }
  });

  it('hat lauter verschiedene Werte, die Reihenfolge ist also eindeutig', () => {
    for (const { a } of faelle(reiheAufgabe)) {
      const werte = reihenfolge(a).map((i) => a.tafeln[i]!.wert);
      for (let i = 1; i < werte.length; i++) {
        if (a.abwaerts) expect(werte[i]).toBeLessThan(werte[i - 1]!);
        else expect(werte[i]).toBeGreaterThan(werte[i - 1]!);
      }
      for (const { text, wert } of a.tafeln) {
        const [x, y] = text.split(' × ').map(Number);
        expect(y === undefined ? x : x! * y).toBe(wert);
      }
    }
  });
});
