import { rng } from '../core/rng';
/**
 * Wer sich wann von selbst meldet — rein, getestet. Ronni und Flo: „Man hat gerade eine beendet oder nicht mal beendet, kommt die nächste.“
 * Tim, die kleinen Ereignisse und die Banden hatten jeder eine eigene Uhr und wussten nichts voneinander. Jetzt gibt es nur noch eine Uhr:
 * Sie läuft nur, solange Flo wirklich frei herumläuft, und fängt nach allem, was passiert ist, wieder bei null an.
 */
export type Melder = 'tim' | 'ereignis' | 'bande';
/** So lange gehört die Stadt nach jeder Aufgabe erst einmal Flo allein. */
export const PAUSE = 150;
/** Ist Tim längst überfällig, reicht ihm eine kurze Lücke: Wer dauernd kleine Dinge macht, hörte sonst nie von ihm. */
export const UEBERFAELLIG = 180;
export const KURZE_PAUSE = 40;
/** Und so lange dauert es mindestens, bis dieselbe Sorte noch einmal drankommt. */
export const ABSTAND: Readonly<Record<Melder, number>> = { tim: 400, ereignis: 660, bande: 450 };
export type Ruhe = { frei: number; seit: Readonly<Record<Melder, number>>; marke: string };
export const ruheAnfang = (): Ruhe => ({ frei: 0, seit: { tim: 1e6, ereignis: 1e6, bande: 1e6 }, marke: '' });
/** `marke` ist der laufende Auftrag samt Stufe, `offen` heißt: Er wartet nur, gerade läuft dort nichts. */
export function ruheTakt(t: Ruhe, q: { marke: string; offen: boolean; belegt: boolean }, dt: number): Ruhe {
  const seit = { tim: t.seit.tim + dt, ereignis: t.seit.ereignis + dt, bande: t.seit.bande + dt };
  if (q.marke !== t.marke || q.belegt || (q.marke && !q.offen)) return { frei: 0, seit, marke: q.marke };
  // Wer ein Kapitel offen hat, ist unterwegs: Dort dauert es dreimal so lange.
  return { frei: t.frei + (q.marke ? dt / 3 : dt), seit, marke: q.marke };
}
export const istDran = (t: Ruhe, wer: Melder, /** So lange wartet er schon, in Sekunden. */ wartet = 0) => t.frei >= (wartet > UEBERFAELLIG ? KURZE_PAUSE : PAUSE) && t.seit[wer] >= ABSTAND[wer];
export const gemeldet = (t: Ruhe, wer: Melder): Ruhe => ({ ...t, frei: 0, seit: { ...t.seit, [wer]: 0 } });
/** Runde um Runde neu gemischt: Alles kommt einmal dran, bevor etwas zum zweiten Mal kommt, und nie zweimal hintereinander. */
export function reihum(name: string, anzahl: number, nr: number): number {
  const liste = Array.from({ length: anzahl }, (_, i) => i); const runde = (k: number) => rng(`${name}-${k}`).mischen(liste);
  const k = Math.floor(nr / anzahl); const l = runde(k);
  if (k > 0 && anzahl > 2 && l[0] === runde(k - 1)[anzahl - 1]) [l[0], l[1]] = [l[1]!, l[0]!];
  return l[nr % anzahl]!;
}
