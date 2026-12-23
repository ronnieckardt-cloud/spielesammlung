import { rng } from '../../core/rng';
import { absetzen, anbauen, anbauMoeglich, hoehe, neuerTurm, tempo, verlangsamen, versatz, zeitlupeMoeglich } from './logik';
import type { Turm } from './logik';

/**
 * Ein Testspieler, der genau weiß, wann das Stockwerk mittig steht, aber wie ein Mensch danebentippt:
 * `streuung` ist die Standardabweichung seines Tippens in Sekunden.
 */
export type Joker = 'nie' | 'klug' | 'sofort';

/** Weg, bei dem das Stockwerk zum ersten Mal genau über dem Turm steht. */
export function mitte(nr: number): number {
  const v = (w: number) => { const { dx, dz } = versatz(nr, w); return dx || dz; };
  let a = 0;
  const start = Math.sign(v(0));
  while (Math.sign(v(a)) === start) a += 0.05;
  let u = a - 0.05;
  for (let i = 0; i < 30; i++) {
    const m = (u + a) / 2;
    if (Math.sign(v(m)) === start) u = m;
    else a = m;
  }
  return (u + a) / 2;
}

export function spielen(saat: number, streuung: number, joker: Joker = 'klug', grenze = 200): Turm {
  const z = rng(saat).zahl;
  const t = neuerTurm();
  while (!t.vorbei && hoehe(t) < grenze) {
    const o = t.stock[t.stock.length - 1]!;
    const klein = Math.min(o.b, o.t);
    if (joker === 'sofort' && t.joker) anbauen(t);
    if (joker === 'klug' && t.joker) {
      if (klein <= 2.2 && anbauMoeglich(t)) anbauen(t);
      else if (t.joker === 3 && zeitlupeMoeglich(t)) verlangsamen(t);
    }
    const normal = Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(6.2832 * z());
    t.weg = Math.max(0, mitte(t.stock.length) + normal * streuung * tempo(t));
    absetzen(t, () => undefined);
  }
  return t;
}
