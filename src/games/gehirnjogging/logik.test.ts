import { describe, it, expect } from 'vitest';
import {
  ARTEN,
  AUFGABEN_PRO_LEVEL,
  aufgabeAbschliessen,
  naechsteAufgabe,
  neuesLevel,
  punkteFuerAntwort,
} from './logik';

describe('neuesLevel', () => {
  it('mischt alle Sorten und bringt nie zweimal dieselbe hintereinander', () => {
    for (let level = 1; level <= 60; level++) {
      const arten = neuesLevel(level).aufgaben.map((a) => a.art);
      expect(arten).toHaveLength(AUFGABEN_PRO_LEVEL);
      expect(new Set(arten).size).toBe(ARTEN.length);
      arten.forEach((a, i) => expect(a).not.toBe(arten[i - 1]));
    }
  });

  it('ist deterministisch: gleiche Levelnummer ergibt dieselben Aufgaben', () => {
    expect(neuesLevel(42)).toEqual(neuesLevel(42));
    expect(neuesLevel(42).aufgaben).not.toEqual(neuesLevel(43).aufgaben);
  });
});

describe('punkteFuerAntwort', () => {
  it('gibt bei falscher Antwort null Punkte', () => {
    expect(punkteFuerAntwort(false, 0, 1)).toBe(0);
  });

  it('belohnt Serie und Tempo, beides gedeckelt', () => {
    expect(punkteFuerAntwort(true, 1, 0)).toBe(6);
    expect(punkteFuerAntwort(true, 3, 0)).toBe(8);
    expect(punkteFuerAntwort(true, 50, 0)).toBe(12);
    expect(punkteFuerAntwort(true, 1, 1)).toBe(10);
    expect(punkteFuerAntwort(true, 1, 7)).toBe(10);
    expect(punkteFuerAntwort(true, 1, -3)).toBe(6);
  });
});

describe('aufgabeAbschliessen', () => {
  it('setzt das Ergebnis und zählt Punkte, richtige Antworten und Serie hoch', () => {
    const z1 = aufgabeAbschliessen(neuesLevel(1), true);
    expect(z1.ergebnis).toBe(true);
    expect(z1.verlauf).toEqual([true]);
    expect(z1.serie).toBe(1);
    expect(z1.punkte).toBe(6);

    const z2 = aufgabeAbschliessen(z1, false);
    // Zweiter Aufruf auf derselben Aufgabe ist ein No-op — erst naechsteAufgabe schaltet weiter.
    expect(z2).toEqual(z1);
  });

  it('setzt die Serie bei einer falschen Antwort zurück', () => {
    let z = neuesLevel(1);
    z = aufgabeAbschliessen(z, true);
    z = naechsteAufgabe(z);
    z = aufgabeAbschliessen(z, false);
    expect(z.serie).toBe(0);
    expect(z.verlauf).toEqual([true, false]);
  });
});

describe('naechsteAufgabe', () => {
  it('ist ein No-op, solange die aktuelle Aufgabe noch kein Ergebnis hat', () => {
    const z = neuesLevel(1);
    expect(naechsteAufgabe(z)).toEqual(z);
  });

  it('schaltet nach einem Ergebnis weiter und setzt es für die neue Aufgabe zurück', () => {
    let z = neuesLevel(1);
    z = aufgabeAbschliessen(z, true);
    z = naechsteAufgabe(z);
    expect(z.index).toBe(1);
    expect(z.ergebnis).toBeNull();
    expect(z.vorbei).toBe(false);
  });

  it('meldet die Runde nach der letzten Aufgabe als vorbei', () => {
    let z = neuesLevel(1);
    for (let i = 0; i < AUFGABEN_PRO_LEVEL; i++) {
      z = aufgabeAbschliessen(z, true);
      z = naechsteAufgabe(z);
    }
    expect(z.vorbei).toBe(true);
    expect(z.verlauf).toHaveLength(AUFGABEN_PRO_LEVEL);
  });
});
