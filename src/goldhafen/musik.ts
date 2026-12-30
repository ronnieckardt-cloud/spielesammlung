import type { Epoche } from './waren';

/**
 * Die Musik von Goldhafen — rein, ohne Ton, alles eigens geschrieben. Jedes Zeitalter hat sein eigenes Lied: ein Seemannslied mit Laute und Flöte, ein Menuett mit
 * Cembalo und Geige, einen Ragtime mit Klavier und Horn, ein Poplied mit E-Piano und Schlagzeug, eine weite Sternenmusik mit Glas und Synthesizer. Dazwischen kommt das
 * Hafenlied, das durch alle Zeiten dasselbe bleibt und nur die Instrumente wechselt, und nachts ein Walzer.
 */
export type Instrument = 'rahmentrommel' | 'rassel' | 'knochenfloete' | 'leier' | 'laute' | 'floete' | 'cembalo' | 'geige' | 'klavier' | 'horn' | 'epiano' | 'leit' | 'synth' | 'glas' | 'flaeche' | 'bass' | 'trommel' | 'schelle' | 'kick' | 'snare' | 'hat';
/** `s` und `d` in Schlägen ab Taktanfang, `n` als MIDI-Nummer, `l` Lautstärke 0 bis 1. */
export type Note = { s: number; i: Instrument; n: number; d: number; l: number };
export const TAKTE = 16;
export type Stueck = 'hafen' | 'abend' | 'feuer' | 'saeulen' | 'see' | 'menuett' | 'dampf' | 'heute' | 'sterne';
/** Melodie je Takt als Tonhöhe und Länge, null ist eine Pause. Akkord je Takt: Bass und drei Töne darüber. */
type Lied = { name: string; schlaege: 3 | 4; bpm: number; melodie: readonly (readonly (readonly [number, number])[])[]; akkorde: readonly (readonly [number, number, number, number])[] };
const MELODIE: Lied['melodie'] = [
  [[74, 1], [79, 1.5], [81, 0.5], [83, 1]], [[81, 1], [79, 0.5], [78, 0.5], [76, 1], [74, 1]], [[76, 1], [79, 1], [84, 1], [83, 0.5], [81, 0.5]], [[83, 1.5], [81, 0.5], [81, 2]],
  [[74, 1], [79, 1.5], [81, 0.5], [83, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1], [76, 1]], [[74, 0.5], [78, 0.5], [81, 1], [84, 1], [81, 1]], [[79, 3], [0, 1]],
  [[76, 0.5], [78, 0.5], [79, 1], [83, 1], [79, 1]], [[78, 1.5], [76, 0.5], [74, 2]], [[76, 0.5], [78, 0.5], [79, 1], [84, 1], [88, 1]], [[86, 1.5], [83, 0.5], [83, 2]],
  [[83, 1], [79, 0.5], [81, 0.5], [83, 1], [88, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1], [76, 1]], [[78, 0.5], [79, 0.5], [81, 1], [86, 1], [84, 1]], [[83, 1], [79, 2], [0, 1]],
];
const AKKORDE: Lied['akkorde'] = [
  [43, 59, 62, 67], [38, 57, 62, 66], [36, 60, 64, 67], [38, 57, 62, 66], [43, 59, 62, 67], [36, 60, 64, 67], [38, 60, 62, 66], [43, 59, 62, 67],
  [40, 59, 64, 67], [47, 59, 62, 66], [36, 60, 64, 67], [43, 59, 62, 67], [40, 59, 64, 67], [36, 60, 64, 67], [38, 60, 62, 66], [43, 59, 62, 67],
];
const [DM, C, AM, F, B, G, EM, GH, A, BM, D7, D] = [[38, 57, 62, 65], [36, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [46, 58, 62, 65], [43, 59, 62, 67], [40, 59, 64, 67], [47, 59, 62, 67], [45, 57, 61, 64], [47, 59, 62, 66], [38, 57, 60, 66], [38, 57, 62, 66]] as const;
export const LIEDER: Record<Stueck, Lied> = {
  hafen: { name: 'Das Hafenlied', schlaege: 4, bpm: 84, melodie: MELODIE, akkorde: AKKORDE },
  // Fünf Töne reichen (D, F, G, A, C): Mehr hatte eine Flöte aus einem Vogelknochen nicht.
  feuer: {
    name: 'Am ersten Feuer', schlaege: 4, bpm: 88, akkorde: [DM, DM, C, DM, F, C, G, DM, DM, F, G, DM, F, C, G, DM],
    melodie: [
      [[74, 1.5], [77, 0.5], [79, 1], [77, 1]], [[74, 3], [0, 1]], [[72, 1.5], [74, 0.5], [77, 1], [74, 1]], [[69, 3], [0, 1]],
      [[77, 1], [79, 0.5], [81, 1.5], [79, 1]], [[79, 1], [77, 0.5], [74, 0.5], [72, 2]], [[74, 1], [79, 1], [77, 0.5], [74, 0.5], [72, 1]], [[74, 3], [0, 1]],
      [[81, 1.5], [84, 0.5], [81, 1], [79, 1]], [[81, 2], [77, 1], [0, 1]], [[79, 1.5], [81, 0.5], [79, 1], [77, 1]], [[74, 3], [0, 1]],
      [[81, 0.5], [79, 0.5], [77, 1], [81, 1], [84, 1]], [[84, 1], [81, 0.5], [79, 0.5], [77, 1], [79, 1]], [[77, 1], [74, 1], [72, 1], [74, 1]], [[74, 4]],
    ],
  },
  saeulen: {
    name: 'Unter weißen Säulen', schlaege: 4, bpm: 80, akkorde: [EM, D, C, D, EM, D, C, EM, G, D, C, G, EM, D, C, EM],
    melodie: [
      [[76, 1], [79, 1], [83, 1.5], [81, 0.5]], [[81, 1], [78, 1], [74, 2]], [[76, 1], [79, 0.5], [78, 0.5], [76, 1], [72, 1]], [[74, 2], [78, 2]],
      [[76, 1], [79, 1], [83, 1.5], [84, 0.5]], [[86, 1], [83, 0.5], [81, 0.5], [78, 2]], [[79, 1], [78, 0.5], [76, 0.5], [79, 1], [78, 1]], [[76, 3], [0, 1]],
      [[83, 1.5], [81, 0.5], [79, 1], [83, 1]], [[81, 1.5], [83, 0.5], [81, 2]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1], [76, 1]], [[79, 3], [0, 1]],
      [[83, 1], [88, 1.5], [86, 0.5], [83, 1]], [[81, 1], [83, 0.5], [81, 0.5], [78, 2]], [[76, 0.5], [78, 0.5], [79, 1], [81, 1], [78, 1]], [[76, 4]],
    ],
  },
  see: {
    name: 'Alle Mann an Deck', schlaege: 4, bpm: 96, akkorde: [DM, C, DM, AM, DM, C, F, DM, F, C, DM, AM, B, C, A, DM],
    melodie: [
      [[69, 1], [74, 1], [74, 0.5], [76, 0.5], [77, 1]], [[76, 1], [72, 1], [67, 1], [72, 1]], [[74, 1], [77, 1], [81, 1], [79, 0.5], [77, 0.5]], [[76, 2], [69, 2]],
      [[69, 1], [74, 1], [74, 0.5], [76, 0.5], [77, 1]], [[79, 1], [76, 1], [72, 1], [76, 1]], [[77, 1], [81, 0.5], [79, 0.5], [77, 1], [76, 1]], [[74, 3], [0, 1]],
      [[81, 1.5], [81, 0.5], [84, 1], [81, 1]], [[79, 1.5], [79, 0.5], [79, 1], [76, 1]], [[77, 1], [81, 1], [86, 1], [84, 0.5], [81, 0.5]], [[81, 2], [76, 2]],
      [[74, 1], [77, 1], [82, 1], [81, 0.5], [79, 0.5]], [[79, 1], [76, 1], [72, 1], [79, 1]], [[81, 1], [79, 0.5], [77, 0.5], [76, 1], [73, 1]], [[74, 3], [0, 1]],
    ],
  },
  menuett: {
    name: 'Menuett im Schlossgarten', schlaege: 3, bpm: 120, akkorde: [G, D, EM, BM, C, G, D, G, D, G, C, D, G, C, D, G],
    melodie: [
      [[83, 1], [79, 0.5], [81, 0.5], [83, 1]], [[81, 1], [78, 1], [74, 1]], [[79, 1], [76, 0.5], [78, 0.5], [79, 1]], [[78, 2], [74, 1]],
      [[76, 1], [79, 0.5], [78, 0.5], [76, 1]], [[74, 1], [83, 1], [79, 1]], [[81, 0.5], [79, 0.5], [78, 0.5], [76, 0.5], [78, 1]], [[79, 3]],
      [[78, 1], [81, 1], [86, 1]], [[83, 1.5], [81, 0.5], [79, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1]], [[81, 3]],
      [[83, 0.5], [84, 0.5], [86, 1], [83, 1]], [[84, 0.5], [83, 0.5], [81, 0.5], [79, 0.5], [76, 1]], [[78, 1], [81, 0.5], [79, 0.5], [78, 1]], [[79, 3]],
    ],
  },
  dampf: {
    name: 'Volldampf voraus', schlaege: 4, bpm: 112, akkorde: [C, C, F, C, D7, G, G, C, AM, EM, F, C, D7, G, G, C],
    melodie: [
      [[76, 0.5], [79, 1], [76, 0.5], [79, 0.5], [76, 0.5], [72, 1]], [[79, 0.5], [84, 1], [79, 0.5], [76, 2]], [[81, 0.5], [84, 1], [81, 0.5], [77, 0.5], [81, 0.5], [84, 1]], [[79, 3], [0, 1]],
      [[78, 0.5], [81, 1], [78, 0.5], [74, 0.5], [78, 0.5], [81, 1]], [[79, 0.5], [83, 1], [79, 0.5], [74, 2]], [[71, 0.5], [74, 0.5], [77, 0.5], [74, 0.5], [79, 1], [77, 1]], [[76, 3], [0, 1]],
      [[81, 1.5], [76, 0.5], [72, 1], [76, 1]], [[83, 1.5], [79, 0.5], [76, 2]], [[81, 0.5], [84, 1], [81, 0.5], [77, 1], [81, 1]], [[79, 1.5], [76, 0.5], [72, 2]],
      [[78, 0.5], [81, 1], [84, 0.5], [81, 1], [78, 1]], [[83, 0.5], [86, 1], [83, 0.5], [79, 1], [77, 1]], [[83, 1], [81, 0.5], [79, 0.5], [77, 0.5], [74, 0.5], [71, 1]], [[72, 1], [79, 1], [84, 2]],
    ],
  },
  heute: {
    name: 'Sonntag in der Stadt', schlaege: 4, bpm: 90, akkorde: [F, C, DM, B, F, C, B, C, DM, B, F, C, DM, B, C, F],
    melodie: [
      [[72, 0.5], [77, 0.5], [81, 1.5], [79, 0.5], [77, 1]], [[79, 1.5], [76, 0.5], [72, 2]], [[74, 0.5], [77, 0.5], [81, 1.5], [84, 0.5], [81, 1]], [[82, 1.5], [81, 0.5], [77, 2]],
      [[72, 0.5], [77, 0.5], [81, 1.5], [84, 0.5], [81, 1]], [[79, 1], [81, 0.5], [79, 0.5], [76, 2]], [[74, 1], [77, 1], [82, 1], [81, 0.5], [77, 0.5]], [[79, 3], [0, 1]],
      [[81, 1], [81, 0.5], [79, 0.5], [77, 1], [74, 1]], [[77, 1], [77, 0.5], [79, 0.5], [74, 2]], [[81, 1], [84, 1], [81, 0.5], [79, 0.5], [77, 1]], [[76, 1], [79, 2], [72, 1]],
      [[81, 1], [86, 1.5], [84, 0.5], [81, 1]], [[82, 1], [86, 1], [82, 0.5], [81, 0.5], [77, 1]], [[79, 1.5], [76, 0.5], [79, 1], [84, 1]], [[81, 1], [77, 3]],
    ],
  },
  sterne: {
    name: 'Über den Wolken', schlaege: 4, bpm: 74, akkorde: [AM, F, C, G, AM, F, DM, EM, F, G, AM, EM, F, G, EM, AM],
    melodie: [
      [[76, 3], [81, 1]], [[81, 2], [84, 2]], [[79, 3], [76, 1]], [[74, 4]], [[76, 2], [84, 2]], [[81, 3], [77, 1]], [[86, 2], [81, 2]], [[83, 4]],
      [[84, 1.5], [81, 0.5], [77, 2]], [[83, 1.5], [79, 0.5], [74, 2]], [[84, 1], [88, 2], [84, 1]], [[83, 3], [79, 1]], [[81, 1], [84, 1], [86, 1], [84, 1]], [[83, 2], [79, 2]], [[76, 1], [79, 1], [83, 2]], [[81, 4]],
    ],
  },
  abend: {
    name: 'Abend am Kai', schlaege: 3, bpm: 78, akkorde: [C, GH, AM, EM, F, C, DM, G, C, GH, AM, EM, F, C, G, C],
    melodie: [
      [[67, 1], [72, 1], [76, 1]], [[74, 2], [71, 1]], [[72, 1], [76, 1], [81, 1]], [[79, 2], [76, 1]],
      [[77, 1], [81, 1], [79, 0.5], [77, 0.5]], [[76, 2], [72, 1]], [[74, 1], [77, 1], [76, 0.5], [74, 0.5]], [[74, 3]],
      [[67, 1], [72, 1], [76, 1]], [[79, 2], [74, 1]], [[76, 1], [81, 1], [84, 1]], [[83, 2], [79, 1]],
      [[81, 1], [79, 0.5], [77, 0.5], [76, 0.5], [77, 0.5]], [[79, 1], [76, 1], [72, 1]], [[74, 1], [76, 0.5], [74, 0.5], [71, 1]], [[72, 3]],
    ],
  },
};
const STIMME: Record<Epoche, Instrument> = { [-2]: 'knochenfloete', [-1]: 'leier', 0: 'floete', 1: 'geige', 2: 'horn', 3: 'leit', 4: 'glas' };

/** Die Noten eines Takts. `voll` 0 bis 1: Im Spiel ist es meist ruhig, und die Melodie setzt auch einmal aus. */
export function noten(e: Epoche, nr: number, voll = 1, stueck: Stueck = 'hafen'): Note[] {
  const lied = LIEDER[stueck];
  const S = lied.schlaege;
  const t = ((nr % TAKTE) + TAKTE) % TAKTE;
  const [bass, a, b, c] = lied.akkorde[t]!;
  const l: Note[] = [];
  const n = (i: Instrument, s: number, ton: number, d: number, laut: number) => { if (s < S) l.push({ s, i, n: ton, d: Math.min(d, S - s + 0.6), l: laut }); };
  if (voll > 0.4) { let s = 0; for (const [ton, d] of lied.melodie[t]!) { if (ton) n(STIMME[e], s, ton - (e === 2 || e === -1 ? 12 : 0), d * 0.94, s % 2 ? 0.46 : 0.56); s += d; } }
  // Der Walzer trägt sich selbst: Bass auf der Eins, Akkord auf zwei und drei. Schlagzeug bekommt er nie.
  const walzer = S === 3;
  switch (e) {
    case -2: {
      // Nur Trommel, Rassel und Knochenflöte. Akkorde kannte die Steinzeit nicht: Ein tiefer Ton summt mit, mehr nicht.
      for (const [s, h] of (walzer ? [[0, 0.7], [1.5, 0.34], [2, 0.4]] : [[0, 0.8], [1.5, 0.4], [2, 0.6], [3, 0.34], [3.5, 0.42]]) as [number, number][]) n('rahmentrommel', s, s ? 47 : 41, 0.6, h * (0.5 + voll * 0.5));
      if (voll > 0.5) for (let i = 0; i < S * 2; i++) n('rassel', i / 2, 90, 0.1, i % 2 ? 0.2 : 0.1);
      if (t % 4 === 0) n('flaeche', 0, bass + 12, S * 0.95, 0.13);
      if (voll > 0.8 && t % 4 === 3) for (let i = 0; i < 4; i++) n('rahmentrommel', S - 1 + i / 4, 50, 0.2, 0.3 + i * 0.1);
      break;
    }
    case -1: {
      // Leier in gebrochenen Quinten, dazu Handtrommel und kleine Becken.
      const auf = walzer ? [a, c, b + 12, c, b, c] : [a, c, b + 12, c, a + 12, c, b, c];
      auf.forEach((q, i) => n('leier', i / 2, q, 1.6, i ? 0.24 : 0.38));
      n('leier', 0, bass + 12, 2.6, 0.4);
      if (voll > 0.5) { n('rahmentrommel', 0, 45, 0.5, 0.42); if (!walzer) { n('rahmentrommel', 1.5, 52, 0.3, 0.24); n('rahmentrommel', 2.5, 45, 0.4, 0.34); } }
      if (voll > 0.7) for (const s of walzer ? [1, 2] : [1, 3]) n('schelle', s, 84, 0.3, 0.16);
      if (voll > 0.8 && !walzer) n('floete', 0, c + 12, S - 0.2, 0.12);
      break;
    }
    case 0: {
      if (walzer) { n('laute', 0, bass + 12, 2.4, 0.5); [a, b, c, b].forEach((q, i) => n('laute', 1 + i / 2, q, 1, 0.3)); break; }
      [bass + 12, a, b, c, b, a, c, b].forEach((q, i) => n('laute', i / 2, q, 1.2, i ? 0.32 : 0.46));
      if (voll > 0.7) { n('trommel', 0, 45, 0.4, 0.5); n('trommel', 2, 45, 0.3, 0.34); n('trommel', 3.5, 50, 0.2, 0.24); for (const s of [1, 3]) n('schelle', s, 90, 0.2, 0.2); }
      break;
    }
    case 1: {
      if (walzer) for (const s of [0, 1, 2]) for (const q of s ? [a, b, c] : [a]) n('cembalo', s, q, 0.8, s ? 0.18 : 0.26);
      else for (let i = 0; i < S * 4; i++) n('cembalo', i / 4, [a, c, b, c, a + 12, c, b, c][i % 8]!, 0.4, i % 4 ? 0.15 : 0.26);
      n('bass', 0, bass, walzer ? 2.7 : 1.8, 0.5); if (!walzer) n('bass', 2, bass + (t % 2 ? 7 : 12), 1.8, 0.4);
      if (voll > 0.7) for (const q of [a, b]) n('geige', 0, q, S - 0.1, 0.16);
      break;
    }
    case 2: {
      n('klavier', 0, bass, 0.9, 0.6); if (!walzer) n('klavier', 2, bass + (bass > 40 ? -5 : 7), 0.9, 0.5);
      for (const s of walzer ? [1, 2] : [1, 3]) for (const q of [a, b, c]) n('klavier', s, q, 0.5, 0.26);
      if (voll > 0.6 && !walzer) { for (const s of [1, 3]) n('snare', s, 38, 0.1, 0.16); for (const s of [0, 2]) n('kick', s, 36, 0.3, 0.36); n('klavier', 3.5, c + 12, 0.3, 0.2); }
      break;
    }
    case 3: {
      for (const s of walzer ? [0, 1.5] : [0, 1.5, 3]) for (const q of [a, b, c]) n('epiano', s, q, s === 3 ? 0.8 : 1.2, 0.24);
      n('bass', 0, bass, walzer ? 2.6 : 1.2, 0.7); if (!walzer) { n('bass', 1.75, bass, 0.5, 0.5); n('bass', 2.5, bass + 12, 0.9, 0.5); }
      if (voll > 0.5 && !walzer) { for (const s of [0, 1.75, 2.5]) n('kick', s, 36, 0.3, s ? 0.55 : 0.75); for (const s of [1, 3]) n('snare', s, 38, 0.2, 0.42); for (let i = 0; i < 8; i++) n('hat', i / 2, 42, 0.06, i % 2 ? 0.22 : 0.14); }
      break;
    }
    case 4: {
      for (let i = 0; i < (walzer ? S * 2 : S * 4); i++) n('synth', i / (walzer ? 2 : 4), [a, b, c, a + 12, c, b, c, b + 12][i % 8]!, 0.3, 0.16 + (i % 4 ? 0 : 0.1));
      for (const q of [a - 12, b, c]) n('flaeche', 0, q, S + 0.1, 0.2);
      n('bass', 0, bass, S - 0.4, 0.55);
      if (voll > 0.5 && !walzer) { for (const s of [0, 2]) n('kick', s, 36, 0.4, 0.55); for (const s of [0.5, 1.5, 2.5, 3.5]) n('hat', s, 42, 0.05, 0.16); n('snare', 3, 38, 0.2, 0.2); }
    }
  }
  return l;
}

/** Das Lied des Zeitalters. */
export const EIGENES: Record<Epoche, Stueck> = { [-2]: 'feuer', [-1]: 'saeulen', 0: 'see', 1: 'menuett', 2: 'dampf', 3: 'heute', 4: 'sterne' };
/** Was als Nächstes kommt: am Tag meist das eigene Lied, dazwischen Hafenlied und Walzer. Nachts nur der Walzer. */
export const naechstesStueck = (nr: number, nacht: boolean, e: Epoche): Stueck => (nacht ? 'abend' : nr % 4 === 1 ? 'hafen' : nr % 4 === 3 ? 'abend' : EIGENES[e]);
/** Wie voll der Takt klingt: Vorspiel, Melodie, die zweite Hälfte mit allen, Nachspiel. Danach ist Pause, nur das Meer rauscht. */
export const BOGEN = { takte: 40, pause: 5, voll: (takt: number) => (takt < 4 ? 0.3 : takt < 20 ? 0.55 : takt < 36 ? 0.85 : 0.3) } as const;
