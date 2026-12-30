/** Der Ton zum Vorspann, mit dem Klang des Spiels gerechnet. Nur Werkzeug: `werkzeuge/film/goldhafen-ton.html` ruft diese Datei auf, das Spiel nie. */
import { bandBauen, type Laut } from '../klang';
import { BOGEN, LIEDER, noten, type Stueck } from '../musik';
import type { Epoche } from '../waren';
import { DAUER, SCHLAEGE, SCHLAG, beginn } from './schnitt';

/** Welches Zeitalter in welchem Takt spielt, welcher Takt des Lieds dran ist und wie voll. */
const TAKTE: readonly (readonly [Epoche, number, number])[] = [
  [0, 0, 0.3], [0, 7, 0.3], // Ankunft: nur die Laute
  [0, 0, 0.6], // Holzfäller: Die Melodie beginnt
  [0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1], // Dorf, Hafen, Mühle
  [1, 8, 1], [2, 9, 1], [3, 10, 1], [4, 11, 1], // je Zeitalter ein Takt
  [3, 12, 1], [4, 13, 1], // Wunderwerke
  [4, 14, 1], [4, 15, 1],
];
/** Auf welchem Schlag was zu hören ist. */
const LAUTE: (readonly [number, Laut, number, number])[] = [
  [0, 'wasser', 1, 0], [3, 'wasser', 1, 0], [1.5, 'glocke', 0.7, -5], [5.5, 'wasser', 0.8, 0],
  [8, 'axt', 1, 0], [8.75, 'axt', 1, 0], [9.5, 'fall', 1, 0],
  ...Array.from({ length: 23 }, (_, i) => [12 + i / 2, 'tak', 0.75 + (i % 2 ? 0 : 0.25), (i % 12 > 5 ? [0, 2, 4, 7, 9, 12] : [-5, -3, 0, 2, 4, 7])[i % 6]!] as const),
  [24, 'glocke', 0.9, 0], [24.5, 'wasser', 1, 0], [25.5, 'glocke', 0.6, 0],
  ...[32.3, 36, 40, 44].map((s) => [s - 0.8, 'wind', 1, 0] as const),
  [48, 'tak', 1, 0], [50, 'tak', 1, 2], [52, 'tak', 1, 4], [54, 'wind', 0.7, 0],
  ...[0.4, 1.3, 2.2, 3.1, 4].map((s) => [beginn('schluss') + s / SCHLAG, 'knall', 1, 0] as const),
];
(globalThis as unknown as { __ton: unknown }).__ton = async (): Promise<number[][]> => {
  const rate = 44100;
  const vor = 0.05;
  const c = new OfflineAudioContext(2, Math.ceil((DAUER + vor) * rate), rate);
  const band = bandBauen(c, c.destination);
  TAKTE.forEach(([e, takt, voll], i) => { for (const n of noten(e, takt, voll)) if (i * 4 + n.s < SCHLAEGE) band.note(n, vor + (i * 4 + n.s) * SCHLAG, SCHLAG); });
  for (const [s, l, v, h] of LAUTE) band.laut(l, vor + s * SCHLAG, v, h);
  const b = await c.startRendering();
  const d = [0, 1].map((i) => b.getChannelData(i).subarray(Math.floor(vor * rate)));
  let spitze = 0; for (const q of d) for (const v of q) spitze = Math.max(spitze, Math.abs(v));
  return d.map((q) => Array.from(q, (v) => Math.round((v / spitze) * 0.9 * 32767)));
};
/** Hörprobe eines Lieds, so wie es im Spiel klingt. */
(globalThis as unknown as { __probe: unknown }).__probe = async (stueck: Stueck, e: Epoche): Promise<number[][]> => {
  const [rate, lied] = [44100, LIEDER[stueck]];
  const schlag = 60 / lied.bpm;
  const c = new OfflineAudioContext(2, Math.ceil((24 * lied.schlaege * schlag + 2) * rate), rate);
  const band = bandBauen(c, c.destination);
  for (let t = 0; t < 24; t++) for (const n of noten(e, t < 4 ? t : t - 4, BOGEN.voll(t < 4 ? t : t < 20 ? t + (t > 11 ? 12 : 0) : 38), stueck)) band.note(n, 0.05 + (t * lied.schlaege + n.s) * schlag, schlag);
  const b = await c.startRendering();
  return [0, 1].map((i) => Array.from(b.getChannelData(i), (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)));
};
