import type { Kraft } from './kraefte';
import { rng } from '../../core/rng';
import { DT, HELDEN, naechsterRaum, neuerLauf, sicht, sprungRadius, superLos, takt, waehlen, zielSuchen } from './logik';
import type { Eingabe, HeldArt, Lauf } from './logik';
import { BREITE, HALB_B, HALB_L, feldMitte, feldNr } from './raum';

/**
 * Ein Testspieler. Er sieht, was auch der Spieler sieht (Kugeln, Ansagen, Gegner), entscheidet nur alle `reaktion`
 * Sekunden neu und kennt keine Zukunft. `mut: 'steht'` läuft nie, `'laeuft'` bleibt nie stehen: So fällt auf, wenn eine
 * Hälfte der Regel überflüssig wird.
 */
export type Bot = { reaktion: number; mut?: 'steht' | 'laeuft'; lieblinge?: readonly Kraft[]; ohneKraefte?: boolean };

function gefahr(l: Lauf, x: number, z: number, t: number): number {
  let g = 0;
  for (const s of l.schuesse) {
    if (s.eigen) continue;
    const d = Math.hypot(s.x + s.vx * t - x, s.z + s.vz * t - z);
    if (d < 0.75) g += (0.75 - d) * 14;
  }
  for (const f of l.gegner) {
    const d = Math.hypot(f.x - x, f.z - z);
    if (f.phase !== 'kommt' && f.hoch < 0.4 && f.phase !== 'taumel') {
      const nah = f.r + (f.tun === 'jagd' ? 1.3 : 0.75);
      if (d < nah) g += (nah - d) * 7;
    }
    if (f.tun === 'sprung' && (f.phase === 'ansage' || f.phase === 'tat')) {
      const r = sprungRadius(f) + 0.45;
      const e = Math.hypot(f.zielX - x, f.zielZ - z);
      if (e < r) g += (r - e) * 9 + 2;
    }
    if (f.tun === 'sturm' && (f.phase === 'ansage' || f.phase === 'tat')) {
      const v = (x - f.x) * f.vx + (z - f.z) * f.vz;
      const q = Math.abs((x - f.x) * f.vz - (z - f.z) * f.vx);
      if (v > -0.5 && q < f.r + 0.6) g += (f.r + 0.6 - q) * 9 + 1;
    }
  }
  return g;
}

/** Das nächste Feld auf dem kürzesten Weg zum Tor. */
function zumTor(l: Lauf): Eingabe {
  const f = l.raum.felder;
  const schritte = new Map([[4, 0]]);
  const schlange = [4];
  const nachbarn = (n: number) => [n % BREITE ? n - 1 : -1, n % BREITE < BREITE - 1 ? n + 1 : -1, n - BREITE, n + BREITE].filter((k) => k >= 0 && k < f.length && !f[k]);
  for (const n of schlange) for (const k of nachbarn(n)) if (!schritte.has(k)) { schritte.set(k, schritte.get(n)! + 1); schlange.push(k); }
  const da = feldNr(l.held.x, l.held.z);
  if (da === 4) return { x: 0, z: -HALB_L };
  return feldMitte(nachbarn(da).sort((a, b) => schritte.get(a)! - schritte.get(b)!)[0] ?? 4);
}

export function botEingabe(l: Lauf, b: Bot, laune: number): Eingabe {
  const h = l.held;
  if (l.phase === 'offen') {
    const n = zumTor(l);
    return { x: n.x - h.x, z: n.z - h.z };
  }
  if (b.mut === 'steht') return { x: 0, z: 0 };
  const tempo = HELDEN[h.art].tempo;
  const ziel = zielSuchen(l);
  let best: Eingabe = { x: 0, z: 0 };
  let wert = Infinity;
  for (let i = b.mut === 'laeuft' ? 1 : 0; i <= 12; i++) {
    const w = ((i - 1) / 12) * 6.2832;
    const [ex, ez] = i ? [Math.sin(w), Math.cos(w)] : [0, 0];
    let g = i ? 0.35 : 0;
    for (const t of [0.12, 0.28, 0.45, 0.65]) {
      const [x, z] = [h.x + ex * tempo * t, h.z + ez * tempo * t];
      const f = feldNr(x, z);
      if (Math.abs(x) > HALB_B - 0.3 || Math.abs(z) > HALB_L - 0.3 || f < 0 || l.raum.felder[f]) g += 1.4;
      g += gefahr(l, x, z, t);
      if (t > 0.6 && ziel) {
        const d = Math.hypot(ziel.x - x, ziel.z - z);
        const gut = Math.min(4.2, HELDEN[h.art].reichweite - 0.6);
        g += Math.max(0, d - HELDEN[h.art].reichweite) * 1.2 + Math.abs(d - gut) * 0.05;
        if (!sicht(l, x, z, ziel.x, ziel.z)) g += 0.6 + d * 0.12;
      }
    }
    g += Math.sin(i * 7.3 + laune) * 0.04;
    if (g < wert) [wert, best] = [g, { x: ex, z: ez }];
  }
  return best;
}

export function spielen(art: HeldArt, saat: number, b: Bot, hoechstens = 25, ab = 1): Lauf {
  const l = neuerLauf(art, saat, ab);
  const z = rng(saat + 77);
  let e: Eingabe = { x: 0, z: 0 };
  let uhr = 0;
  const nichts = () => {};
  for (let i = 0; i < 60 * 1200 && l.phase !== 'vorbei' && l.raum.nr <= hoechstens; i++) {
    if ((uhr -= DT) <= 0) {
      uhr = b.reaktion * (0.7 + z.zahl() * 0.6);
      e = botEingabe(l, b, l.zeit);
      if (l.held.super >= 1) superLos(l, nichts);
    }
    takt(l, e, DT + 1e-9, nichts);
    if (l.phase === 'wahl') {
      const k = b.lieblinge?.find((x) => l.wahl.includes(x)) ?? l.wahl[z.ganzzahl(3)]!;
      waehlen(l, k);
      if (b.ohneKraefte) l.kraefte[k]--;
    }
    if (l.phase === 'durch') naechsterRaum(l, nichts);
  }
  return l;
}
