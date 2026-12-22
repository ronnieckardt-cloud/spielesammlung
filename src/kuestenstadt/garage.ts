import { MUSCHELN } from './fuss';
import type { WagenArt } from './wagen3d';

/**
 * Die Garage: Autos und Lacke, die man mit den Sternen der Aufträge freischaltet. Rein.
 *
 * **Alle Wagen fahren sich gleich.** Die Fristen sind mit einem Fahrverhalten geeicht; ein schnelleres
 * Auto machte die Sterne der anderen wertlos. Hier geht es darum, wer man sein möchte.
 */
export const WAGEN: readonly { art: WagenArt; name: string; ab: number }[] = [
  { art: 'pickup', name: 'Palmero', ab: 0 },
  { art: 'kombi', name: 'Strandkombi', ab: 5 },
  { art: 'limousine', name: 'Laguna', ab: 12 },
  { art: 'flach', name: 'Keil 88', ab: 22 },
];

/** `ab` = Sterne; der Goldlack kostet stattdessen alle Muscheln. */
export const LACKE: readonly { name: string; farbe: number; ab: number }[] = [
  { name: 'Türkis', farbe: 0x12a89c, ab: 0 },
  { name: 'Koralle', farbe: 0xe8553f, ab: 2 },
  { name: 'Sonnengelb', farbe: 0xf2b21b, ab: 4 },
  { name: 'Himmelblau', farbe: 0x3f8fd6, ab: 7 },
  { name: 'Flamingo', farbe: 0xf07aa6, ab: 10 },
  { name: 'Mitternacht', farbe: 0x1a2140, ab: 15 },
  { name: 'Perlweiß', farbe: 0xf3f0e6, ab: 20 },
  { name: 'Muschelgold', farbe: 0xd9a020, ab: -1 },
];

export type Wahl = { wagen: number; lack: number };

export const wagenOffen = (i: number, sterne: number) => (WAGEN[i]?.ab ?? Infinity) <= sterne;
export function lackOffen(i: number, sterne: number, muscheln: number): boolean {
  const l = LACKE[i];
  if (!l) return false;
  return l.ab < 0 ? muscheln >= MUSCHELN.length : l.ab <= sterne;
}

/** Gespeicherte Wahl, nie etwas Gesperrtes. */
export function wahlBereinigen(roh: unknown, sterne: number, muscheln: number): Wahl {
  const q = ((roh as { garage?: unknown } | null)?.garage ?? {}) as Partial<Wahl>;
  const zahl = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0);
  const wagen = zahl(q.wagen);
  const lack = zahl(q.lack);
  return { wagen: wagenOffen(wagen, sterne) ? wagen : 0, lack: lackOffen(lack, sterne, muscheln) ? lack : 0 };
}

/** Was mit diesem Ergebnis neu dazugekommen ist — für die Meldung danach. */
export function neuFrei(vorher: number, nachher: number): string[] {
  return [...WAGEN, ...LACKE].filter((d) => d.ab > vorher && d.ab <= nachher).map((d) => d.name);
}
