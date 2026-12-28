import { ANFANG, type Koennen, type P3 } from './bewegung';
import type { Auftrag } from './auftrag';
import { PARCOURS, bahnOrt, type Parcours } from './parkour';

/**
 * Rennen gegen Freunde — rein, getestet. Die Federsohlen sind dabei aus: klassischer Parkour, von Mauer zu Mauer. Beide laufen mit denselben
 * Fähigkeiten, egal welche Stufe sie haben. Wer gewinnt, entscheidet der Server aus den beiden Zeiten.
 */
export const KLASSISCH: Koennen = { ...ANFANG, sprung: 0.65, luftspruenge: 0 };
export const EINSAETZE = [0, 20, 50] as const;
export type Einsatzhoehe = (typeof EINSAETZE)[number];
/** Mehr Tore hat keine Strecke. */
export const TORE_MAX = 40;
/** So lange wartet eine Herausforderung auf Antwort, und so lange hat man für die Strecke. */
export const ANTWORT_FRIST = 45;
export const LAUF_FRIST = 120;
export const RENNEN_ID = 'u-rennen';
export const strecke = (id: string): Parcours => PARCOURS.find((q) => q.id === id) ?? PARCOURS[0]!;
/** Beide stehen nebeneinander an der Linie. `seite` ist −1 oder 1. */
export function startplatz(id: string, seite: number): P3 & { blick: number } { const p = strecke(id); const o = bahnOrt(p.bau, -36.6, seite * 1.15); return { x: o.x, y: p.start.y, z: o.z, blick: p.blick }; }
export const rennauftragGegen = (id: string, name: string): Auftrag => ({ id: RENNEN_ID, titel: `Gegen ${name}`, start: strecke(id).start, xp: 0, stufen: [{ art: 'parcours', ziel: 'Hin, um die Fahne und zurück', parcours: strecke(id), frist: LAUF_FRIST }] });
/** Wer liegt vorn? Erst zählen die Tore, dann der Weg zum nächsten. */
export function vorn(id: string, ich: { tore: number; ort: P3 }, er: { tore: number; ort: P3 }): 'ich' | 'er' | 'gleich' {
  const tore = strecke(id).tore; const rest = (q: { tore: number; ort: P3 }) => { const t = tore[Math.min(q.tore, tore.length - 1)]!; return Math.hypot(t.x - q.ort.x, t.z - q.ort.z); };
  const d = (ich.tore - er.tore) * 100 - (rest(ich) - rest(er));
  return Math.abs(d) < 1 ? 'gleich' : d > 0 ? 'ich' : 'er';
}
/** Was der Server sagt. `null` als Zeit heißt: nicht angekommen. */
export type Rennergebnis = { id: string; name: string; strecke: string; einsatz: number; ich: number | null; er: number | null; sieg: boolean | null };
/** Der Verlierer zahlt nie mehr, als er hat, und niemand verliert Erfahrung. Der Gewinn kommt nicht aus seiner Tasche, sondern gilt fest. */
export function rennlohn(q: Pick<Rennergebnis, 'sieg' | 'einsatz' | 'ich'>, taler: number): { xp: number; taler: number } {
  if (q.sieg === null) return { xp: q.ich === null ? 0 : 20, taler: 0 };
  return q.sieg ? { xp: 60, taler: q.einsatz + 5 } : { xp: q.ich === null ? 0 : 25, taler: -Math.min(taler, q.einsatz) };
}
/** Setzen darf nur, wer es auch bezahlen könnte. */
export const setzbar = (taler: number): Einsatzhoehe[] => EINSAETZE.filter((n) => n <= taler);
