/**
 * Abbiegen, ohne den Finger zu heben.
 *
 * `core/useInput` löst je Wisch einmal aus. In einem Labyrinth biegt man alle
 * ein bis zwei Sekunden ab — da ist das Neuansetzen der halbe Zeitverlust.
 * Hier wandert der Ankerpunkt mit: Jede deutliche Strecke in eine **andere**
 * Richtung zählt, dieselbe Richtung nicht noch einmal.
 */
import type { Richtung } from './logik';

export type Wisch = { x: number; y: number; zuletzt: Richtung | null };
const WEG = 16;

export function wischen(w: Wisch, x: number, y: number): { wisch: Wisch; richtung: Richtung | null } {
  const dx = x - w.x;
  const dy = y - w.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < WEG) return { wisch: w, richtung: null };
  // Fast genau diagonal heißt: noch unentschieden, weiter abwarten.
  if (Math.abs(Math.abs(dx) - Math.abs(dy)) < WEG * 0.25) return { wisch: w, richtung: null };
  const richtung: Richtung = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  return { wisch: { x, y, zuletzt: richtung }, richtung: richtung === w.zuletzt ? null : richtung };
}
