/**
 * Die Musik von Weimar als Straßen-Beat — rein, ohne Ton. Unter jedem Stück liegt ein Werk, das zur Stadt gehört und längst frei ist:
 * Bach war hier Organist, Beethoven hat Schillers „Freude“ vertont. Diese Datei schreibt nur Noten; `klang.ts` spielt sie.
 */
export type Stueck = 'altstadt' | 'theater' | 'park' | 'nacht' | 'jagd';
export type Instrument = 'kick' | 'snare' | 'hat' | 'offen' | 'schnipp' | 'bass' | 'tasten' | 'zupf' | 'flaeche' | 'orgel' | 'pfeife';
/** `s` und `d` in Schlägen, `n` als MIDI-Nummer, `l` Lautstärke 0 bis 1. */
export type Note = { s: number; i: Instrument; n: number; d: number; l: number };
export type Lage = { /** Schwung 0 bis 1: Je schneller Flo unterwegs ist, desto voller der Beat. */ schwung: number };
export const NAMEN: Record<Stueck, string> = { altstadt: 'Bach im Hinterhof', theater: 'Götterfunken', park: 'Sonntag an der Ilm', nacht: 'Nachtwächter', jagd: 'Toccata auf Beton' };
export const STUECKE: Record<Stueck, { bpm: number; /** Schläge je Takt. */ schlaege: number; takte: number; swing: number }> = {
  altstadt: { bpm: 88, schlaege: 4, takte: 16, swing: 0.17 },
  theater: { bpm: 94, schlaege: 4, takte: 16, swing: 0.12 },
  park: { bpm: 80, schlaege: 3, takte: 16, swing: 0 },
  nacht: { bpm: 82, schlaege: 4, takte: 16, swing: 0.14 },
  jagd: { bpm: 100, schlaege: 4, takte: 8, swing: 0.06 },
};
// Präludium C-Dur, BWV 846: je Takt Bass, Mittelstimme und drei obere Töne
const PRAELUDIUM = [[60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76], [60, 64, 69, 76, 81], [60, 62, 66, 69, 74], [59, 62, 67, 74, 79], [59, 60, 64, 67, 72], [57, 60, 64, 67, 72], [50, 57, 62, 66, 72], [55, 59, 62, 67, 71], [55, 58, 64, 67, 73], [53, 57, 62, 69, 74], [53, 56, 62, 65, 71], [52, 55, 60, 67, 72], [43, 50, 55, 59, 65]] as const;
// Präludium c-Moll, BWV 847: oberer Ton und die Wechselnote darunter
const NACHT = [[72, 63, 62, 60, 36], [68, 65, 64, 60, 36], [71, 65, 63, 62, 36], [72, 67, 65, 63, 36], [75, 68, 67, 63, 36], [74, 66, 64, 62, 36], [74, 67, 66, 62, 35], [71, 65, 63, 62, 43]] as const;
// „Freude, schöner Götterfunken“ in Vierteln: Tonhöhe und Länge
const FREUDE: readonly (readonly (readonly [number, number])[])[] = [
  [[78, 1], [78, 1], [79, 1], [81, 1]], [[81, 1], [79, 1], [78, 1], [76, 1]], [[74, 1], [74, 1], [76, 1], [78, 1]], [[78, 1.5], [76, 0.5], [76, 2]],
  [[78, 1], [78, 1], [79, 1], [81, 1]], [[81, 1], [79, 1], [78, 1], [76, 1]], [[74, 1], [74, 1], [76, 1], [78, 1]], [[76, 1.5], [74, 0.5], [74, 2]],
  [[76, 1], [76, 1], [78, 1], [74, 1]], [[76, 1], [78, 0.5], [79, 0.5], [78, 1], [74, 1]], [[76, 1], [78, 0.5], [79, 0.5], [78, 1], [76, 1]], [[74, 1], [76, 1], [69, 2]],
  [[78, 1], [78, 1], [79, 1], [81, 1]], [[81, 1], [79, 1], [78, 1], [76, 1]], [[74, 1], [74, 1], [76, 1], [78, 1]], [[76, 1.5], [74, 0.5], [74, 2]],
];
const FREUDE_AKK = [[47, 62, 66, 69, 73], [43, 59, 62, 66, 69], [50, 62, 66, 69, 76], [45, 61, 64, 69, 71]] as const;
// „Jesus bleibet meine Freude“, BWV 147: die Triolen der Oberstimme
const JESUS = [[0, 67, 69, 71, 74, 72, 72, 76, 74], [74, 79, 78, 79, 74, 71, 67, 69, 71], [72, 74, 76, 74, 72, 71, 69, 71, 67], [66, 67, 69, 62, 66, 69, 72, 71, 69], [71, 67, 69, 71, 74, 72, 72, 76, 74], [74, 79, 78, 79, 74, 71, 67, 69, 71], [64, 74, 72, 71, 69, 67, 62, 67, 66], [67, 71, 74, 79, 0, 0, 0, 0, 0]] as const;
const JESUS_AKK = [[43, 59, 62, 66], [40, 59, 62, 67], [36, 60, 64, 71], [38, 60, 66, 69], [43, 59, 62, 66], [40, 59, 62, 67], [36, 60, 64, 71], [43, 59, 62, 69]] as const;
// Toccata und Fuge d-Moll, BWV 565: der Ruf vom Anfang und das Thema der Fuge
const RUF: readonly (readonly [number, number, number])[] = [[0, 81, 0.12], [0.125, 79, 0.12], [0.25, 81, 1.4], [2, 79, 0.12], [2.125, 77, 0.12], [2.25, 76, 0.12], [2.375, 74, 0.12], [2.5, 73, 0.45], [3, 74, 0.95]];
const FUGE = [81, 79, 81, 77, 81, 76, 81, 74, 81, 73, 81, 74, 81, 76, 81, 77];
const JAGD_AKK = [[38, 57, 62, 65], [38, 57, 62, 65], [34, 58, 62, 65], [33, 57, 61, 67]] as const;

/** Ein fester Würfel aus zwei Zahlen: kleine Unregelmäßigkeiten, die jedes Mal gleich ausfallen. */
const streu = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

export function noten(stueck: Stueck, nr: number, lage: Lage): Note[] {
  const S = STUECKE[stueck];
  const takt = ((nr % S.takte) + S.takte) % S.takte;
  const l: Note[] = [];
  const k = Math.max(0, Math.min(1, lage.schwung));
  // Auf den ersten Takten eines Durchgangs ist es ruhig, damit das Stück atmet.
  const neu = nr < 2;
  const luecke = takt === S.takte - 1;
  const sw = (s: number) => { const q = Math.round(s * 4) % 2; return s + (q ? S.swing * 0.25 : 0); };
  const n = (i: Instrument, s: number, note: number, d: number, laut: number, gerade = false) => l.push({ s: Math.max(0, (gerade ? s : sw(s)) + (streu(nr * 16 + s * 4, note) - 0.5) * 0.012), i, n: note, d, l: Math.min(1, laut * (0.92 + 0.16 * streu(nr + 3, s * 7 + note))) });
  const beat = (kicks: readonly number[], snares: readonly number[], hats: number, geister: readonly number[] = []) => {
    if (neu) return;
    const still = luecke && k < 0.5;
    for (const s of kicks) if (!still || s === 0) n('kick', s, 36, 0.5, s === 0 ? 1 : 0.85);
    for (const s of snares) n('snare', s, 38, 0.3, 0.9);
    if (k > 0.3) for (const s of geister) n('snare', s, 38, 0.1, 0.16);
    const schritt = hats;
    for (let s = 0; s < S.schlaege - 1e-6; s += schritt) if (!still) n('hat', s, 42, 0.1, Math.abs(s % 1) < 0.01 ? 0.5 : 0.32 + 0.12 * streu(s * 4, takt));
    if (k > 0.55) n('offen', S.schlaege - 0.5, 46, 0.4, 0.32);
    if (luecke) for (const s of [0.5, 0.75, 1]) n('snare', S.schlaege - s, 38, 0.2, 0.3 + (1 - s) * 0.5);
  };
  switch (stueck) {
    case 'altstadt': {
      const a = PRAELUDIUM[takt]!;
      const folge = [0, 1, 2, 3, 4, 2, 3, 4];
      for (let i = 0; i < 16; i++) n('tasten', i / 4, a[folge[i % 8]!]!, i % 8 < 2 ? 1.6 : 0.55, (i % 8 === 0 ? 0.5 : 0.34) + (i % 8 === 4 ? 0.12 : 0));
      const b = a[0] > 54 ? a[0] - 24 : a[0] - 12;
      if (!neu) { n('bass', 0, b, 1.2, 0.85); n('bass', 1.75, b, 0.4, 0.6); n('bass', 2.5, b + (takt % 2 ? 7 : 12), 0.8, 0.7); if (k > 0.35) n('bass', 3.75, b - 2 + (takt % 3), 0.25, 0.5); }
      beat(takt % 2 ? [0, 0.75, 2.5] : [0, 2.5, 2.75], [1, 3], k > 0.45 ? 0.25 : 0.5, [1.75, 3.25]);
      if (k > 0.25 && takt >= 8) for (const q of [2, 3, 4]) n('flaeche', 0, a[q]! - (a[q]! > 74 ? 12 : 0), 3.9, 0.3);
      if (k > 0.7) for (const [s, q] of [[0.5, 4], [1.5, 3], [2.25, 4], [3.5, 2]] as const) n('zupf', s, a[q]! + 12, 0.3, 0.3);
      break;
    }
    case 'theater': {
      const a = FREUDE_AKK[takt % 4]!;
      for (const s of [0, 1.5, 2.75]) for (const q of a.slice(1)) n('tasten', s, q, s ? 0.6 : 1.3, 0.24);
      let s = 0;
      for (const [note, d] of FREUDE[takt]!) { n(takt >= 8 && k > 0.4 ? 'pfeife' : 'zupf', s, note, d * 0.85, 0.6, true); if (k > 0.6) n('zupf', s + 0.5, note - 12, 0.3, 0.28); s += d; }
      if (!neu) { n('bass', 0, a[0] - 12 + (a[0] < 45 ? 12 : 0), 1.1, 0.9); n('bass', 1.5, a[0] - 12 + (a[0] < 45 ? 12 : 0), 0.4, 0.7); n('bass', 2.75, a[0] - 5 + (a[0] < 45 ? 12 : 0), 0.9, 0.75); }
      beat([0, 1.5, 2.75], [1, 3], k > 0.35 ? 0.25 : 0.5, [0.75, 2.25]);
      if (!neu) for (const q of [1, 3]) n('schnipp', q, 60, 0.2, 0.35);
      break;
    }
    case 'park': {
      const a = JESUS_AKK[takt % 8]!;
      const zweite = takt >= 8;
      JESUS[takt % 8]!.forEach((note, i) => { if (note) n(zweite ? 'zupf' : 'tasten', i / 3, note + (zweite ? 12 : 0), 0.42, i % 3 === 0 ? 0.52 : 0.38, true); });
      for (const q of a.slice(1)) n(k > 0.3 || zweite ? 'flaeche' : 'tasten', 0, q, 2.8, 0.22, true);
      n('bass', 0, a[0], 1.4, 0.8, true); n('bass', 2, a[0] + 7, 0.8, 0.55, true);
      if (!neu) { n('kick', 0, 36, 0.4, 0.8, true); if (k > 0.3) n('kick', 5 / 3, 36, 0.3, 0.6, true); n('snare', 2, 38, 0.3, 0.45, true); for (let i = 0; i < 9; i++) if (k > 0.45 || i % 3 !== 1) n('hat', i / 3, 42, 0.08, i % 3 === 0 ? 0.34 : 0.2, true); }
      break;
    }
    case 'nacht': {
      const [hoch, w1, w2, tief, b] = NACHT[takt % 8]!;
      [hoch, w1, w2, w1, tief, w1, w2, w1].forEach((note, i) => { for (const h of [0, 2]) n('tasten', h + i / 4, note, i === 0 ? 1.4 : 0.35, i === 0 ? 0.55 : 0.3); });
      if (!neu) { n('bass', 0, b, 2.6, 0.95); if (takt % 2) n('bass', 3.25, b + 12, 0.5, 0.5); }
      if (takt >= 8) for (const q of [hoch, w1, tief]) n('flaeche', 0, q - 12, 3.9, 0.3);
      // Halbes Tempo: Der Schlag kommt erst auf der Drei, dazwischen rollen die Becken.
      beat(takt % 2 ? [0, 1.75] : [0, 0.75], [2], 0.5, [3.75]);
      if (k > 0.3 && !neu) for (let i = 0; i < 6; i++) n('hat', 3 + i / 6, 42, 0.05, 0.16 + i * 0.03, true);
      break;
    }
    case 'jagd': {
      const a = JAGD_AKK[takt % 4]!;
      if (takt === 0 || takt === 4) for (const [s, note, d] of RUF) { n('orgel', s, note - (takt ? 12 : 0), d, 0.75, true); n('orgel', s, note - 12 - (takt ? 12 : 0), d, 0.6, true); }
      else FUGE.forEach((note, i) => n('orgel', i / 4, note - (takt % 2 ? 12 : 0) + (takt % 4 === 3 && note === 77 ? -1 : 0), 0.2, i % 2 ? 0.55 : 0.38));
      for (const s of [0, 0.75, 1.5, 2.5, 3.25]) n('bass', s, a[0], 0.5, 0.95);
      if (takt % 2 === 0) for (const q of a.slice(1)) n('flaeche', 0, q, 7.5, 0.24);
      for (const s of takt % 2 ? [0, 0.75, 2, 2.5] : [0, 0.5, 2.25, 2.5]) n('kick', s, 36, 0.5, 1);
      for (const s of [1, 3]) { n('snare', s, 38, 0.3, 1); n('schnipp', s, 60, 0.2, 0.5); }
      for (let s = 0; s < 4; s += 0.25) n('hat', s, 42, 0.08, s % 0.5 ? 0.24 : 0.4);
      break;
    }
  }
  return l.filter((q) => q.s < S.schlaege).sort((x, y) => x.s - y.s);
}
/** Welches Stück gerade passt. Tag und Ort bestimmen es, eine Jagd gegen die Uhr geht immer vor. */
export function stueckFuer(o: { x: number; z: number; nacht: boolean; jagd: boolean; park: boolean }): Stueck {
  if (o.jagd) return 'jagd';
  if (o.nacht) return 'nacht';
  if (o.park) return 'park';
  return o.x < -175 ? 'theater' : 'altstadt';
}
