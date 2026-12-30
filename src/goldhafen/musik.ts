import type { Epoche } from './waren';

/**
 * Das Goldhafen-Lied — rein, ohne Ton, eigens geschrieben. Es ist in allen fünf Zeitaltern dasselbe Lied: 1500 mit Laute und Flöte, 1700 mit Cembalo und
 * Geige, 1900 mit Klavier und Horn, heute mit E-Piano und Schlagzeug, 2200 mit Glas und Synthesizer. So hört man die Zeit vergehen und bleibt doch zu Hause.
 */
export type Instrument = 'laute' | 'floete' | 'cembalo' | 'geige' | 'klavier' | 'horn' | 'epiano' | 'leit' | 'synth' | 'glas' | 'flaeche' | 'bass' | 'trommel' | 'schelle' | 'kick' | 'snare' | 'hat';
/** `s` und `d` in Schlägen ab Taktanfang, `n` als MIDI-Nummer, `l` Lautstärke 0 bis 1. */
export type Note = { s: number; i: Instrument; n: number; d: number; l: number };
export const TAKTE = 16;

/** Melodie je Takt: Tonhöhe und Länge. Null ist eine Pause. */
export const MELODIE: readonly (readonly (readonly [number, number])[])[] = [
  [[74, 1], [79, 1.5], [81, 0.5], [83, 1]], [[81, 1], [79, 0.5], [78, 0.5], [76, 1], [74, 1]], [[76, 1], [79, 1], [84, 1], [83, 0.5], [81, 0.5]], [[83, 1.5], [81, 0.5], [81, 2]],
  [[74, 1], [79, 1.5], [81, 0.5], [83, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1], [76, 1]], [[74, 0.5], [78, 0.5], [81, 1], [84, 1], [81, 1]], [[79, 3], [0, 1]],
  [[76, 0.5], [78, 0.5], [79, 1], [83, 1], [79, 1]], [[78, 1.5], [76, 0.5], [74, 2]], [[76, 0.5], [78, 0.5], [79, 1], [84, 1], [88, 1]], [[86, 1.5], [83, 0.5], [83, 2]],
  [[83, 1], [79, 0.5], [81, 0.5], [83, 1], [88, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1], [76, 1]], [[78, 0.5], [79, 0.5], [81, 1], [86, 1], [84, 1]], [[83, 1], [79, 2], [0, 1]],
];
/** Akkord je Takt: Bass und drei Töne darüber. */
export const AKKORDE: readonly (readonly [number, number, number, number])[] = [
  [43, 59, 62, 67], [38, 57, 62, 66], [36, 60, 64, 67], [38, 57, 62, 66], [43, 59, 62, 67], [36, 60, 64, 67], [38, 60, 62, 66], [43, 59, 62, 67],
  [40, 59, 64, 67], [47, 59, 62, 66], [36, 60, 64, 67], [43, 59, 62, 67], [40, 59, 64, 67], [36, 60, 64, 67], [38, 60, 62, 66], [43, 59, 62, 67],
];
const STIMME: Record<Epoche, Instrument> = { 0: 'floete', 1: 'geige', 2: 'horn', 3: 'leit', 4: 'glas' };

/** Die Noten eines Takts. `voll` 0 bis 1: Im Spiel ist es meist ruhig, nur jeder zweite Durchgang hat die Melodie. */
export function noten(e: Epoche, nr: number, voll = 1): Note[] {
  const t = ((nr % TAKTE) + TAKTE) % TAKTE;
  const [bass, ...drei] = AKKORDE[t]!;
  const [a, b, c] = drei as [number, number, number];
  const l: Note[] = [];
  const n = (i: Instrument, s: number, ton: number, d: number, laut: number) => l.push({ s, i, n: ton, d, l: laut });
  if (voll > 0.4) { let s = 0; for (const [ton, d] of MELODIE[t]!) { if (ton) n(STIMME[e], s, ton - (e === 2 ? 12 : 0), d * 0.94, s % 2 ? 0.46 : 0.56); s += d; } }
  switch (e) {
    case 0: {
      [bass + 12, a, b, c, b, a, c, b].forEach((q, i) => n('laute', i / 2, q, 1.2, i ? 0.32 : 0.46));
      if (voll > 0.7) { n('trommel', 0, 45, 0.4, 0.5); n('trommel', 2, 45, 0.3, 0.34); n('trommel', 3.5, 50, 0.2, 0.24); for (const s of [1, 3]) n('schelle', s, 90, 0.2, 0.2); }
      break;
    }
    case 1: {
      for (let i = 0; i < 16; i++) n('cembalo', i / 4, [a, c, b, c, a + 12, c, b, c][i % 8]!, 0.4, i % 4 ? 0.15 : 0.26);
      n('bass', 0, bass, 1.8, 0.5); n('bass', 2, bass + (t % 2 ? 7 : 12), 1.8, 0.4);
      if (voll > 0.7) for (const q of [a, b]) n('geige', 0, q, 3.9, 0.16);
      break;
    }
    case 2: {
      n('klavier', 0, bass, 0.9, 0.6); n('klavier', 2, bass + (bass > 40 ? -5 : 7), 0.9, 0.5);
      for (const s of [1, 3]) for (const q of [a, b, c]) n('klavier', s, q, 0.5, 0.26);
      if (voll > 0.6) { for (const s of [1, 3]) n('snare', s, 38, 0.1, 0.16); for (const s of [0, 2]) n('kick', s, 36, 0.3, 0.36); n('klavier', 3.5, c + 12, 0.3, 0.2); }
      break;
    }
    case 3: {
      for (const s of [0, 1.5, 3]) for (const q of [a, b, c]) n('epiano', s, q, s === 3 ? 0.8 : 1.2, 0.24);
      n('bass', 0, bass, 1.2, 0.7); n('bass', 1.75, bass, 0.5, 0.5); n('bass', 2.5, bass + 12, 0.9, 0.5);
      if (voll > 0.5) { for (const s of [0, 1.75, 2.5]) n('kick', s, 36, 0.3, s ? 0.55 : 0.75); for (const s of [1, 3]) n('snare', s, 38, 0.2, 0.42); for (let i = 0; i < 8; i++) n('hat', i / 2, 42, 0.06, i % 2 ? 0.22 : 0.14); }
      break;
    }
    case 4: {
      for (let i = 0; i < 16; i++) n('synth', i / 4, [a, b, c, a + 12, c, b, c, b + 12][i % 8]!, 0.3, 0.16 + (i % 4 ? 0 : 0.1));
      for (const q of [a - 12, b, c]) n('flaeche', 0, q, 4.1, 0.2);
      n('bass', 0, bass, 3.6, 0.55);
      if (voll > 0.5) { for (const s of [0, 2]) n('kick', s, 36, 0.4, 0.55); for (const s of [0.5, 1.5, 2.5, 3.5]) n('hat', s, 42, 0.05, 0.16); n('snare', 3, 38, 0.2, 0.2); }
    }
  }
  return l;
}
