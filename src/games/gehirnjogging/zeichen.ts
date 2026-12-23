import { rng } from '../../core/rng';
import { stufeFuerLevel } from './stufe';

/** „Welches Zeichen fehlt?" — 7 □ 3 = 21. */
export type ZeichenAufgabe = {
  links: string;
  rechts: string;
  antworten: readonly ['+', '−', '×', '÷'];
  richtig: 0 | 1 | 2 | 3;
};

const RECHNEN = [
  (a: number, b: number) => a + b,
  (a: number, b: number) => a - b,
  (a: number, b: number) => a * b,
  (a: number, b: number) => a / b,
] as const;

const GROESSE = [10, 12, 15, 20, 12, 20] as const;

export function zeichenAufgabe(saat: number, level: number): ZeichenAufgabe {
  const z = rng(saat);
  const stufe = stufeFuerLevel(level);
  const max = GROESSE[stufe]!;
  for (;;) {
    // Ganz unten nur Plus und Minus als Lösung, die anderen stehen aber schon zur Auswahl.
    const richtig = z.ganzzahl(stufe === 0 ? 2 : 4) as 0 | 1 | 2 | 3;
    const b = z.bereich(2, richtig >= 2 ? Math.min(max, 12) : max);
    const a = richtig === 3 ? b * z.bereich(2, 10) : z.bereich(2, max);
    const wert = RECHNEN[richtig](a, b);
    // Nie negativ, und nur **ein** Zeichen darf stimmen (2 + 2 = 2 × 2 wäre unfair).
    if (wert < 0 || RECHNEN.filter((f) => f(a, b) === wert).length !== 1) continue;
    const dazu = stufe >= 4 ? z.bereich(2, 15) : 0;
    return {
      links: `${a}`,
      rechts: dazu ? `${b} + ${dazu} = ${wert + dazu}` : `${b} = ${wert}`,
      antworten: ['+', '−', '×', '÷'],
      richtig,
    };
  }
}
