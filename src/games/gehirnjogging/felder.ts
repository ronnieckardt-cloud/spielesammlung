import { rng } from '../../core/rng';
import { stufeFuerLevel } from './stufe';

/** „Merk dir die Felder" — ein paar Felder leuchten auf, danach tippt man sie nach. */
export type FelderAufgabe = { seite: number; leuchtet: readonly number[]; zeigenMs: number };

const STUFEN = [
  { seite: 3, anzahl: 3 },
  { seite: 4, anzahl: 4 },
  { seite: 4, anzahl: 5 },
  { seite: 4, anzahl: 6 },
  { seite: 5, anzahl: 7 },
  { seite: 5, anzahl: 8 },
] as const;

export function felderAufgabe(saat: number, level: number): FelderAufgabe {
  const { seite, anzahl } = STUFEN[stufeFuerLevel(level)]!;
  const alle = Array.from({ length: seite * seite }, (_, i) => i);
  const leuchtet = rng(saat).mischen(alle).slice(0, anzahl).sort((a, b) => a - b);
  return { seite, leuchtet, zeigenMs: 1100 + anzahl * 150 };
}

/** „Der Reihe nach" — Zahlen in der richtigen Folge antippen. */
export type ReiheAufgabe = {
  tafeln: readonly { text: string; wert: number }[];
  abwaerts: boolean;
};

export function reiheAufgabe(saat: number, level: number): ReiheAufgabe {
  const z = rng(saat);
  const stufe = stufeFuerLevel(level);
  const anzahl = [5, 6, 7, 8, 8, 9][stufe]!;
  const max = [20, 50, 99, 99, 99, 99][stufe]!;
  const werte = new Map<number, string>();
  while (werte.size < anzahl) {
    // Ab Stufe 4 ist ein Teil der Tafeln eine kleine Malaufgabe: erst rechnen, dann ordnen.
    if (stufe >= 4 && z.zahl() < 0.4) {
      const a = z.bereich(2, 9);
      const b = z.bereich(2, 9);
      if (!werte.has(a * b)) werte.set(a * b, `${a} × ${b}`);
    } else {
      const n = z.bereich(1, max);
      if (!werte.has(n)) werte.set(n, `${n}`);
    }
  }
  return {
    tafeln: z.mischen([...werte].map(([wert, text]) => ({ wert, text }))),
    abwaerts: stufe >= 2 && z.zahl() < 0.5,
  };
}

/** Die Tafeln in der Reihenfolge, in der sie angetippt werden müssen. */
export function reihenfolge({ tafeln, abwaerts }: ReiheAufgabe): number[] {
  return tafeln
    .map((_, i) => i)
    .sort((a, b) => (tafeln[a]!.wert - tafeln[b]!.wert) * (abwaerts ? -1 : 1));
}
