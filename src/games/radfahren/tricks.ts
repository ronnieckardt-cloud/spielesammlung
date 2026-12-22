/**
 * Tricks in der Luft — rein, ohne Browser.
 *
 * Ein Wisch startet einen Trick, und der braucht seine Zeit. **Das ist die ganze Entscheidung:** Der lange
 * Trick bringt mehr, aber wer beim Aufsetzen noch mittendrin ist, landet hart und verliert den Flow. Ein
 * verpatzter Trick ist nie ein Sturz — sonst würde niemand einen probieren.
 *
 * Nach oben zu wischen bleibt der Absprung. Ein zu später Absprung soll nie aus Versehen ein Trick werden.
 */
export type TrickArt = 'freihand' | 'superman' | 'whip';
export type Wischrichtung = 'hoch' | 'runter' | 'links' | 'rechts';

export const TRICKS: Record<TrickArt, { name: string; dauer: number; punkte: number; wisch: Wischrichtung; pfeil: string }> = {
  freihand: { name: 'Freihändig', dauer: 0.4, punkte: 20, wisch: 'runter', pfeil: '↓' },
  superman: { name: 'Superman', dauer: 0.58, punkte: 45, wisch: 'links', pfeil: '←' },
  whip: { name: 'Tailwhip', dauer: 0.78, punkte: 80, wisch: 'rechts', pfeil: '→' },
};
export const TRICK_ARTEN = Object.keys(TRICKS) as TrickArt[];

export const trickFuer = (r: Wischrichtung): TrickArt | null => TRICK_ARTEN.find((a) => TRICKS[a].wisch === r) ?? null;

/** Ab diesem Anteil sind Hände und Füße praktisch wieder am Rad: Der Trick zählt. */
export const TRICK_FAST_FERTIG = 0.85;

/** Punkte eines Sprungs: Summe der Tricks, mal Anteil für mehrere, mal Flow. */
export function trickGewinn(arten: readonly TrickArt[], flow: number): number {
  const summe = arten.reduce((n, a) => n + TRICKS[a].punkte, 0);
  return Math.round(summe * (1 + 0.5 * Math.max(0, arten.length - 1)) * Math.max(1, flow));
}

const weich = (t: number) => t * t * (3 - 2 * t);

/** Wie weit die Haltung ausgefahren ist (0 → 1 → 0), aus dem Fortschritt 0…1. */
export function trickBogen(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  return t < 0.32 ? weich(t / 0.32) : t > 0.68 ? weich((1 - t) / 0.32) : 1;
}

/** Drehung des Rades beim Tailwhip, 0 bis 2π. */
export const whipDrehung = (t: number): number => weich(Math.max(0, Math.min(1, (t - 0.12) / 0.76))) * Math.PI * 2;
