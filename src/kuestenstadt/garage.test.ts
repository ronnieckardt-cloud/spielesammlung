import { describe, expect, it } from 'vitest';
import { ARTEN, STUFEN } from './auftrag';
import { MUSCHELN } from './fuss';
import { LACKE, WAGEN, lackOffen, neuFrei, wagenOffen, wahlBereinigen } from './garage';

describe('Garage', () => {
  it('hat von Anfang an ein Auto und einen Lack, und alles ist erreichbar', () => {
    expect(wagenOffen(0, 0)).toBe(true);
    expect(lackOffen(0, 0, 0)).toBe(true);
    const alle = ARTEN.length * STUFEN * 3;
    // Mit zwei Sternen je Auftrag ist alles zu haben — drei überall soll niemand müssen.
    WAGEN.forEach((_, i) => expect(wagenOffen(i, (alle * 2) / 3)).toBe(true));
    LACKE.forEach((_, i) => expect(lackOffen(i, (alle * 2) / 3, MUSCHELN.length)).toBe(true));
  });
  it('gibt den Goldlack nur für alle Muscheln', () => {
    const gold = LACKE.findIndex((l) => l.ab < 0);
    expect(lackOffen(gold, 45, MUSCHELN.length - 1)).toBe(false);
    expect(lackOffen(gold, 0, MUSCHELN.length)).toBe(true);
  });
  it('fällt bei Gesperrtem und Unsinn auf den Anfang zurück', () => {
    expect(wahlBereinigen({ garage: { wagen: 3, lack: 5 } }, 45, 0)).toEqual({ wagen: 3, lack: 5 });
    expect(wahlBereinigen({ garage: { wagen: 3, lack: 5 } }, 4, 0)).toEqual({ wagen: 0, lack: 0 });
    for (const roh of [null, {}, { garage: { wagen: -1, lack: 'x' } }, { garage: { wagen: 99, lack: 1.5 } }]) {
      expect(wahlBereinigen(roh, 45, 20)).toEqual({ wagen: 0, lack: 0 });
    }
  });
  it('meldet genau das neu Freigeschaltete', () => {
    expect(neuFrei(0, 1)).toEqual([]);
    expect(neuFrei(1, 5)).toEqual(['Strandkombi', 'Koralle', 'Sonnengelb']);
  });
});
