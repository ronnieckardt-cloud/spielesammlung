import { rng } from '../../core/rng';
import { stufeFuerLevel } from './stufe';

/**
 * „Welche ist anders?" — lauter gleiche Figuren, eine tanzt aus der Reihe.
 *
 * Unten ist sie gedreht, dann gespiegelt. Ab Stufe 3 sind **alle** beliebig gedreht und nur
 * eine ist gespiegelt: Dann hilft kein Überfliegen mehr, man muss im Kopf drehen.
 */
export type Zelle = readonly [number, number];

export type AndersAufgabe = {
  spalten: number;
  /** Je Figur die belegten Zellen in einem Feld von 3 × 3. */
  figuren: readonly (readonly Zelle[])[];
  anders: number;
  gedreht: boolean;
};

/** Keine davon ist mit ihrem Spiegelbild zur Deckung zu bringen — sonst gäbe es nichts zu finden. */
const FORMEN: readonly (readonly Zelle[])[] = [
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[0, 0], [0, 1], [0, 2], [1, 2]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 1]],
];

const STUFEN = [
  { spalten: 3, zeilen: 2, gespiegelt: false, gedreht: false },
  { spalten: 3, zeilen: 3, gespiegelt: true, gedreht: false },
  { spalten: 4, zeilen: 4, gespiegelt: true, gedreht: false },
  { spalten: 3, zeilen: 2, gespiegelt: true, gedreht: true },
  { spalten: 3, zeilen: 3, gespiegelt: true, gedreht: true },
  { spalten: 4, zeilen: 3, gespiegelt: true, gedreht: true },
] as const;

export const drehen = (f: readonly Zelle[], mal: number): Zelle[] =>
  f.map((z) => {
    let [x, y] = z;
    for (let i = 0; i < mal % 4; i++) [x, y] = [2 - y, x];
    return [x, y] as const;
  });

export const spiegeln = (f: readonly Zelle[]): Zelle[] => f.map(([x, y]) => [2 - x, y] as const);

export function andersAufgabe(saat: number, level: number): AndersAufgabe {
  const z = rng(saat);
  const { spalten, zeilen, gespiegelt, gedreht } = STUFEN[stufeFuerLevel(level)]!;
  const anzahl = spalten * zeilen;
  const grund = drehen(z.waehlen(FORMEN), z.ganzzahl(4));
  const anders = z.ganzzahl(anzahl);
  const figuren = Array.from({ length: anzahl }, (_, i) => {
    const form = i === anders ? (gespiegelt ? spiegeln(grund) : drehen(grund, 1)) : grund;
    return gedreht ? drehen(form, z.ganzzahl(4)) : form;
  });
  return { spalten, figuren, anders, gedreht };
}
