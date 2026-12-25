import { rng } from '../core/rng';
import { dingeNah, type Ding } from './dinge';
import { PLAETZE, STRASSEN, WEGE, bodenHoehe, glaetten, grund, nahe, ort, type Weg } from './stadt';

/** Verkehr und Fußgänger — rein. Niemand kommt je zu Schaden: Autos halten vor dem Helden, Passanten laufen um ihn herum. */
export type WagenArt = 'auto' | 'taxi' | 'lieferwagen' | 'bus' | 'kutsche';
export type Wagen = { weg: number; richtung: 1 | -1; s: number; v: number; art: WagenArt; ton: number };
export const LAENGE: Record<WagenArt, number> = { auto: 4.3, taxi: 4.5, lieferwagen: 5.8, bus: 9.5, kutsche: 6.6 };
/** Woraus ein Wagen für die Bewegung besteht: Mitte, Länge, Breite, Unterkante, Oberkante. Haube und Kabine einzeln, damit man auch auf der Motorhaube steht. */
export const AUFBAU: Record<WagenArt, readonly (readonly [number, number, number, number, number])[]> = {
  auto: [[0, 4.3, 1.8, 0.2, 0.93], [-0.65, 2, 1.34, 0.9, 1.45]], taxi: [[0, 4.3, 1.8, 0.2, 0.93], [-0.75, 2.4, 1.34, 0.9, 1.49]],
  lieferwagen: [[0, 5.7, 2, 0.25, 1.15], [-0.85, 4, 1.84, 1.1, 2.47]], bus: [[0, 9.4, 2.5, 0.25, 3.02]], kutsche: [[-1.4, 2.8, 1.5, 0.4, 1.5], [2.05, 2.2, 1.4, 0.6, 1.62]],
};
const TEMPO: Record<WagenArt, number> = { auto: 10, taxi: 10.5, lieferwagen: 9, bus: 8.5, kutsche: 2.7 };

/** Welt-Ort eines Wagens. Es herrscht Rechtsverkehr. */
export function wagenOrt(w: Wagen): { x: number; y: number; z: number; blick: number } {
  const g = WEGE[w.weg]!;
  const o = ort(g, w.richtung > 0 ? w.s : g.lang - w.s, g.rund ? 0 : 2.35, w.richtung);
  return { ...o, y: bodenHoehe(o.x, o.z, 2) };
}
export function verkehrAmStart(n = 48): Wagen[] {
  const je = Math.ceil(n / 6);
  return WEGE.flatMap((g, weg) => g.rund ? [0, 1, 2].map((i): Wagen => ({ weg, richtung: 1, s: 40 + (i / 3) * g.lang, v: 2, art: 'kutsche', ton: i })) : ([1, -1] as const).flatMap((richtung) => Array.from({ length: je }, (_, i): Wagen => { const k = weg * 20 + i + (richtung > 0 ? 0 : 10); return { weg, richtung, s: ((i + 0.5) / je) * g.lang, v: 6, art: k % 9 === 4 ? 'bus' : k % 5 === 1 ? 'lieferwagen' : k % 7 === 2 ? 'taxi' : 'auto', ton: k % 7 }; })));
}
export function verkehrTakt(alle: readonly Wagen[], held: { x: number; y: number; z: number } | null, dtRoh: number): Wagen[] {
  const dt = Math.min(0.05, dtRoh);
  return alle.map((w) => {
    const g = WEGE[w.weg]!;
    let frei = 60;
    for (const o of alle) if (o !== w && o.weg === w.weg && o.richtung === w.richtung) { const d = o.s - w.s; if (d > 0 && d < 60) frei = Math.min(frei, d - (LAENGE[o.art] + LAENGE[w.art]) / 2 - 2.5); }
    const o = held ? wagenOrt(w) : null;
    if (held && o && held.y < o.y + 2.2) {
      const [c, s] = [Math.cos(o.blick), Math.sin(o.blick)];
      const [dx, dz] = [held.x - o.x, held.z - o.z];
      const [vor, q] = [dx * c + dz * s, dz * c - dx * s];
      if (Math.abs(q) < 2.3 && vor > -1 && vor < 40) frei = Math.min(frei, vor - LAENGE[w.art] / 2 - 2.4);
    }
    const soll = Math.max(0, Math.min(TEMPO[w.art], frei * 0.9));
    const v = Math.max(0, w.v + Math.max(-16 * dt, Math.min(4 * dt, soll - w.v)));
    let s = w.s + v * dt;
    // Draußen im Wald ist die Fahrt zu Ende, und auf der anderen Seite kommt der Nächste herein.
    if (s > g.lang - 1) s = 0;
    return { ...w, s, v };
  });
}
/** Autos in der Nähe, zum Draufstehen und Dagegenlaufen. */
export const wagenNah = (alle: readonly Wagen[], h: { x: number; z: number }, r: number) => alle.flatMap((w) => { const o = wagenOrt(w); return Math.abs(o.x - h.x) < r && Math.abs(o.z - h.z) < r ? [{ ...o, w }] : []; });

// --- Fußgänger: eine reine Funktion der Zeit, ohne eigenen Zustand ---
export type Haltung = 'geht' | 'steht' | 'redet' | 'schaut' | 'sitzt';
export type Mensch = { nr: number; x: number; y: number; z: number; blick: number; tempo: number; haltung: Haltung };
type Plan = { nr: number; weg: Weg; quer: number; tempo: number; ab: number; takt: number; pause: number; reihe: number } | { nr: number; x: number; z: number; blick: number; haltung: Haltung; reihe: number };
const platzFrei = (x: number, z: number, r = 0.35) => grund(x, z) > -5 && nahe(x, z, r).every((h) => h.art === 'bruecke') && dingeNah(x, z, r).every((d) => d.y0 > 1.9);
function planen(): Plan[] {
  const z = rng('leute');
  const l: Plan[] = [];
  let nr = 0;
  for (const s of STRASSEN) {
    const w = glaetten(s.p, 2);
    const n = Math.round((w.lang / (s.art === 'pflaster' ? 7.5 : s.art === 'weg' ? 24 : 19)) * (s.name === 'Schillerstraße' ? 1.7 : 1));
    for (let i = 0; i < n; i++) {
      const quer = s.art === 'asphalt' ? (z.zahl() < 0.5 ? -1 : 1) * (s.b / 2 + 0.75) : (z.zahl() - 0.5) * (s.b - 2.6);
      // Wer unterwegs an etwas stieße, geht einen kürzeren Weg oder bleibt weg.
      let [a, b] = [0, 0]; let [ab, best] = [0, 0];
      for (let q = 2; q < w.lang - 2; q++) { const o = ort(w, q, quer); if (platzFrei(o.x, o.z)) { b = q; if (b - a > best) { best = b - a; ab = a; } } else a = q + 1; }
      if (best < 14) continue;
      const stueck: Weg = { x: w.x.slice(ab + 1, ab + best), z: w.z.slice(ab + 1, ab + best), n: best - 1, lang: best - 2 };
      l.push({ nr: nr++, weg: stueck, quer, tempo: 0.95 + z.zahl() * 0.6, ab: z.zahl() * 1000, takt: 22 + z.zahl() * 26, pause: 3 + z.zahl() * 5, reihe: z.zahl() });
    }
  }
  for (const p of PLAETZE) {
    // Grüppchen: zwei oder drei, die einander zugewandt sind.
    for (let i = 0; i < Math.round(p.r / 4.2); i++) {
      const [a, r] = [z.zahl() * Math.PI * 2, (0.2 + z.zahl() * 0.62) * p.r];
      const [mx, mz] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
      const n = 1 + z.ganzzahl(3);
      const dreh = z.zahl() * 6;
      for (let q = 0; q < n; q++) { const w = dreh + (q / n) * Math.PI * 2; const [x, zz] = n === 1 ? [mx, mz] : [mx + Math.cos(w) * 0.72, mz + Math.sin(w) * 0.72]; if (platzFrei(x, zz)) l.push({ nr: nr++, x, z: zz, blick: n === 1 ? z.zahl() * 6.28 : w + Math.PI, haltung: n === 1 ? (z.zahl() < 0.6 ? 'schaut' : 'steht') : q === 0 || z.zahl() < 0.4 ? 'redet' : 'steht', reihe: z.zahl() }); }
    }
    for (let i = 0; i < Math.round(p.r / 5); i++) { const a = z.zahl() * Math.PI; const r = p.r * (0.45 + z.zahl() * 0.35); const w = glaetten([[p.x - Math.cos(a) * r, p.z - Math.sin(a) * r], [p.x + Math.cos(a + 0.6) * r * 0.4, p.z + Math.sin(a + 0.6) * r * 0.4], [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r]], 3); let gut = true; for (let q = 0; q < w.lang; q++) { const o = ort(w, q, 0); if (!platzFrei(o.x, o.z)) gut = false; } if (gut && w.lang > 12) l.push({ nr: nr++, weg: w, quer: 0, tempo: 0.9 + z.zahl() * 0.5, ab: z.zahl() * 1000, takt: 20 + z.zahl() * 20, pause: 4 + z.zahl() * 6, reihe: z.zahl() }); }
  }
  return l;
}
export const LEUTE: readonly Plan[] = planen();
export function menschenNah(h: { x: number; y?: number; z: number }, uhr: number, r = 75, voll = 1, wagen: readonly { x: number; z: number; blick: number; w: Wagen }[] = []): Mensch[] {
  const erg: Mensch[] = [];
  for (const p of LEUTE) {
    if (p.reihe > voll) continue;
    let m: Mensch;
    if ('weg' in p) {
      // Hin und her, und alle Weile bleibt jemand stehen und schaut sich um.
      const t = uhr + p.ab;
      const steht = t % p.takt > p.takt - p.pause;
      const geht = (Math.floor(t / p.takt) * (p.takt - p.pause) + Math.min(t % p.takt, p.takt - p.pause)) * p.tempo;
      const u = geht % (p.weg.lang * 2);
      const vor = u < p.weg.lang;
      const o = ort(p.weg, vor ? u : p.weg.lang * 2 - u, p.quer);
      if (Math.abs(o.x - h.x) > r || Math.abs(o.z - h.z) > r) continue;
      m = { nr: p.nr, x: o.x, y: 0, z: o.z, blick: o.blick + (vor ? 0 : Math.PI), tempo: steht ? 0 : p.tempo, haltung: steht ? 'schaut' : 'geht' };
    } else {
      if (Math.abs(p.x - h.x) > r || Math.abs(p.z - h.z) > r) continue;
      m = { nr: p.nr, x: p.x, y: 0, z: p.z, blick: p.blick, tempo: 0, haltung: p.haltung };
    }
    const d = Math.hypot(m.x - h.x, m.z - h.z);
    if (d > r) continue;
    if (d < 1.1 && (h.y ?? 0) < 2.2) { m.x = h.x + ((m.x - h.x) / (d || 1)) * 1.1; m.z = h.z + ((m.z - h.z) / (d || 1)) * 1.1; }
    for (const w of wagen) { const [c, s] = [Math.cos(w.blick), Math.sin(w.blick)]; const [dx, dz] = [m.x - w.x, m.z - w.z]; const [a, q] = [dx * c + dz * s, dz * c - dx * s]; const uq = 1.4 - Math.abs(q); if (Math.abs(a) < LAENGE[w.w.art] / 2 + 0.6 && uq > 0) { const n = (Math.sign(q) || 1) * uq; m.x -= s * n; m.z += c * n; } }
    m.y = bodenHoehe(m.x, m.z, 1.5);
    erg.push(m);
  }
  return erg;
}

/** Alle Wagen in der Nähe als Dinge zum Draufspringen. Aus `nr` lässt sich ablesen, zu welchem Wagen eines gehört. */
export function fahrendeDinge(alle: readonly Wagen[], h: { x: number; z: number }, r = 14): Ding[] {
  return alle.flatMap((w, i) => { const o = wagenOrt(w); if (Math.abs(o.x - h.x) > r || Math.abs(o.z - h.z) > r) return []; const [c, s] = [Math.cos(o.blick), Math.sin(o.blick)]; return AUFBAU[w.art].map(([m, b, t, y0, y1]): Ding => ({ art: 'auto', x: o.x + c * m, z: o.z + s * m, b, t, c, s, y0: o.y + y0, y1: o.y + y1, nr: -1 - i, ton: 0, haus: -1 })); });
}
/** Auf welchem Wagen steht er? −1: auf keinem. */
export function traegerVon(h: { x: number; y: number; z: number; modus: string }, dinge: readonly Ding[]): number {
  if (h.modus !== 'boden') return -1;
  const d = dinge.find((q) => { const [dx, dz] = [h.x - q.x, h.z - q.z]; return Math.abs(h.y - q.y1) < 0.14 && Math.abs(dx * q.c + dz * q.s) < q.b / 2 + 0.3 && Math.abs(dz * q.c - dx * q.s) < q.t / 2 + 0.3; });
  return d ? -1 - d.nr : -1;
}
type Lage = { x: number; y: number; z: number; blick: number };
/** Wer oben steht, fährt mit: dieselbe Stelle auf dem Dach, nur ein Bild später. */
export function mitgenommen<T extends Lage>(h: T, alt: Lage, neu: Lage): T {
  const w = neu.blick - alt.blick; const [c, s] = [Math.cos(w), Math.sin(w)]; const [dx, dz] = [h.x - alt.x, h.z - alt.z];
  return { ...h, x: neu.x + dx * c - dz * s, y: h.y + neu.y - alt.y, z: neu.z + dx * s + dz * c, blick: h.blick + w };
}
/** Wie weit ein Blick kommt, bis er auf einen Wagen trifft. Sonst steckte die Kamera im Bus. */
export function wagenStrahl(o: { x: number; y: number; z: number }, dx: number, dy: number, dz: number, weit: number, alle: readonly Wagen[]): number {
  let best = weit;
  for (const d of fahrendeDinge(alle, o, weit + 7)) {
    const [px, pz] = [o.x - d.x, o.z - d.z];
    let [t0, t1] = [0, best];
    for (const [p, v, h] of [[px * d.c + pz * d.s, dx * d.c + dz * d.s, d.b / 2 + 0.25], [pz * d.c - px * d.s, dz * d.c - dx * d.s, d.t / 2 + 0.25], [o.y - (d.y0 + d.y1) / 2, dy, (d.y1 - d.y0) / 2 + 0.2]] as const) {
      if (Math.abs(v) < 1e-6) { if (Math.abs(p) > h) t1 = -1; continue; }
      const [a, b] = [(-h - p) / v, (h - p) / v]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 <= t1 && t0 > 0) best = t0;
  }
  return best;
}
