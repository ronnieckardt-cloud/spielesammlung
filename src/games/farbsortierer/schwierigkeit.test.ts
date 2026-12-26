import { describe, it, expect } from 'vitest';
import {
  extraRoehrchenFuerLevel,
  farbenFuerLevel,
  istGeloest,
  istKnobelLevel,
  leereRoehrchenFuerLevel,
  loesbar,
  neuesLevel,
} from './logik';

/**
 * Die Schwierigkeit muss über Level 5 hinaus weiter steigen. Vorher war die
 * Farbzahl ab Level 5 gedeckelt und danach änderte sich nichts mehr.
 */
describe('Schwierigkeitsverlauf', () => {
  it('gibt nur in Knobel-Leveln ein einziges leeres Röhrchen', () => {
    for (const l of [1, 5, 9, 11, 14]) expect(leereRoehrchenFuerLevel(l)).toBe(2);
    for (const l of [10, 15, 20]) expect(leereRoehrchenFuerLevel(l)).toBe(1);
  });

  it('nimmt ab Level 15 die Notbremse weg', () => {
    expect(extraRoehrchenFuerLevel(1)).toBe(1);
    expect(extraRoehrchenFuerLevel(14)).toBe(1);
    expect(extraRoehrchenFuerLevel(15)).toBe(0);
  });

  it('bekommt außerhalb der Knobel-Level nie weniger Farben', () => {
    let vorige = 0;
    for (let level = 1; level <= 30; level++) {
      if (istKnobelLevel(level)) continue;
      const farben = farbenFuerLevel(level);
      expect(farben).toBeGreaterThanOrEqual(vorige);
      vorige = farben;
    }
    expect(vorige).toBe(8);
  });

  it('verlangt später deutlich mehr Züge', () => {
    expect(neuesLevel(1).par).toBeLessThan(12);
    expect(neuesLevel(16).par).toBeGreaterThan(18);
  });

  it('ändert sich zwischen Level 5 und 20 spürbar', () => {
    const bei = (l: number) =>
      `${farbenFuerLevel(l)}/${leereRoehrchenFuerLevel(l)}/${extraRoehrchenFuerLevel(l)}`;
    expect(bei(5)).not.toBe(bei(20));
  });

  it('erzeugt für Level 1 bis 30 lösbare Bretter mit der richtigen Röhrchenzahl', () => {
    for (let level = 1; level <= 30; level++) {
      const z = neuesLevel(level);
      expect(z.roehrchen).toHaveLength(farbenFuerLevel(level) + leereRoehrchenFuerLevel(level));
      expect(istGeloest(z.roehrchen)).toBe(false);
      expect(loesbar(z.roehrchen), `Level ${level} ist nicht lösbar`).toBe(true);
    }
  }, 180000);

  it('gleiche Levelnummer ergibt weiterhin dasselbe Rätsel', () => {
    expect(neuesLevel(9)).toEqual(neuesLevel(9));
    expect(neuesLevel(20)).toEqual(neuesLevel(20));
  });
});
