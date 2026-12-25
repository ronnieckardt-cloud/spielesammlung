import { rng } from '../core/rng';
import { HAEUSER, ILM, WASSER, abstand } from './stadt';
import { FELSEN, ILM_LANG, STEGE, aufDerIlm } from './wasser';

/** Kajak-Slalom auf der Ilm — rein, getestet: Tore, Treibholz, Enten und goldene Blätter, dazu Punkte und Serie. */
export type SlalomDing = { art: 'tor' | 'stamm' | 'ente' | 'blatt'; /** Meter flussabwärts und neben der Mitte. */ s: number; quer: number; /** Tor: halbe Breite. Sonst: wie weit es hin und her treibt. */ weit: number; takt: number; phase: number };
export type Kurs = { id: string; name: string; steg: number; ab: number; bis: number; schwer: 1 | 2 | 3; dinge: readonly SlalomDing[]; marken: readonly [number, number, number] };
export type Slalom = { s: number; quer: number; punkte: number; serie: number; tore: number; weg: number[]; uhr: number; /** Was eben geschah, für Ton und Bild. */ was: 'tor' | 'vorbei' | 'treffer' | 'quak' | 'blatt' | null };
export const TOR_PUNKTE = 10;
export const BLATT_PUNKTE = 25;
export const FAKTOR = 5;
const ABZUG = 15;

/** Wo auf dem Fluss: Meter seit dem Südrand und Meter rechts der Mitte. */
export function lageAufDerIlm(x: number, z: number): { s: number; quer: number } {
  const { i } = abstand(ILM, x, z); const [a, b] = [ILM[i]!, ILM[i + 1]!]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  let s = 0; for (let k = 0; k < i; k++) s += Math.hypot(ILM[k + 1]![0] - ILM[k]![0], ILM[k + 1]![1] - ILM[k]![1]);
  return { s: s + Math.max(0, Math.min(l, (x - a[0]) * ux + (z - a[1]) * uz)), quer: -(x - a[0]) * uz + (z - a[1]) * ux };
}
const BRUECKEN = HAEUSER.filter((h) => h.art === 'bruecke').map((h) => ({ s: lageAufDerIlm(h.x, h.z).s, d: Math.hypot(h.x - aufDerIlm(lageAufDerIlm(h.x, h.z).s).x, h.z - aufDerIlm(lageAufDerIlm(h.x, h.z).s).z) })).filter((q) => q.d < 12).map((q) => q.s);
const FELS_S = FELSEN.map((q) => ({ ...lageAufDerIlm(q.x, q.z), r: q.r }));
const felsNah = (s: number, quer: number, vor: number, breit: number) => FELS_S.some((q) => Math.abs(q.s - s) < vor && Math.abs(q.quer - quer) < breit + q.r);

export const querVon = (d: SlalomDing, uhr: number) => (d.art === 'stamm' || d.art === 'ente' ? d.quer + d.weit * Math.sin(uhr * d.takt + d.phase) : d.quer);
export const ortVon = (d: SlalomDing, uhr: number) => { const o = aufDerIlm(d.s, querVon(d, uhr)); return { ...o, y: WASSER }; };

function bauen(id: string, name: string, steg: number, ab: number, bis: number, schwer: 1 | 2 | 3): Kurs {
  const z = rng(`slalom-${id}`); const dinge: SlalomDing[] = []; let quer = 0; const breit = [0, 2.3, 2, 1.75][schwer]!;
  for (let s = ab; s < bis - 14; s += [0, 19, 17, 15.5][schwer]! + z.zahl() * 4) {
    if (BRUECKEN.some((q) => Math.abs(q - s) < 11)) continue;
    let neu = 0; let gut = false;
    for (let n = 0; n < 30 && !gut; n++) { neu = (z.zahl() * 2 - 1) * 4.4; gut = Math.abs(neu - quer) > 1.6 && Math.abs(neu - quer) < [0, 4.2, 5.4, 6.4][schwer]! && !felsNah(s, neu, 5, breit + 0.5); }
    if (!gut) continue;
    dinge.push({ art: 'tor', s, quer: neu, weit: breit, takt: 0, phase: 0 });
    // Zwischen zwei Toren treibt etwas, oder ein Blatt lockt vom geraden Weg weg.
    const mitte = s - 8; const w = z.zahl();
    if (dinge.length > 2 && !BRUECKEN.some((q) => Math.abs(q - mitte) < 9)) {
      if (w < 0.2 + schwer * 0.14) dinge.push({ art: z.zahl() < 0.62 ? 'stamm' : 'ente', s: mitte, quer: (z.zahl() * 2 - 1) * 1.5, weit: 1.6 + z.zahl() * 2.2, takt: 0.5 + schwer * 0.16 + z.zahl() * 0.3, phase: z.zahl() * 6 });
      else if (w > 0.66) { const q = Math.max(-5.4, Math.min(5.4, (quer + neu) / 2 + (z.zahl() < 0.5 ? -2.4 : 2.4))); if (!felsNah(mitte, q, 3, 1.2)) dinge.push({ art: 'blatt', s: mitte, quer: q, weit: 0, takt: 0, phase: 0 }); }
    }
    quer = neu;
  }
  dinge.sort((a, b) => a.s - b.s);
  const n = dinge.filter((d) => d.art === 'tor').length; const voll = Array.from({ length: n }, (_, i) => TOR_PUNKTE * Math.min(FAKTOR, i + 1)).reduce((a, b) => a + b, 0) + dinge.filter((d) => d.art === 'blatt').length * BLATT_PUNKTE;
  const m = (t: number) => Math.round((voll * t) / 10) * 10;
  return { id, name, steg, ab, bis, schwer, dinge, marken: [m(0.24), m(0.5), m(0.78)] };
}
export const KURSE: readonly Kurs[] = [
  bauen('b-s1', 'Parkwelle', 1, 805, 1080, 1),
  bauen('b-s2', 'Wilde Ilm', 0, 500, 880, 2),
  bauen('b-s3', 'Kirschbacher Stromschnelle', 2, 960, Math.min(1420, ILM_LANG - 150), 3),
];
/** Die Eilpost der Geschichte: vom Park bis nach Kirschbach, breite Tore. */
export const EILPOST: Kurs = bauen('b-post', 'Eilpost', 1, 805, 1215, 1);

export const slalomAnfang = (x: number, z: number): Slalom => ({ ...lageAufDerIlm(x, z), punkte: 0, serie: 0, tore: 0, weg: [], uhr: 0, was: null });
/** Ein Schritt: Welche Tore sind durchfahren, was hat das Kajak berührt? `rums`: Es ist gegen Fels, Pfeiler oder Ufer gestoßen. */
export function slalomTakt(alt: Slalom, kurs: Kurs, x: number, z: number, rums: boolean, dt: number): { q: Slalom; fertig: boolean } {
  const o = lageAufDerIlm(x, z); const q: Slalom = { ...alt, ...o, weg: alt.weg, uhr: alt.uhr + dt, was: null };
  if (rums && q.serie > 0) q.serie = 0;
  kurs.dinge.forEach((d, i) => {
    if (Math.abs(d.s - o.s) > 14 || q.weg.includes(i)) return;
    const da = querVon(d, q.uhr);
    if (d.art === 'tor') {
      if (alt.s >= d.s || o.s < d.s) return;
      const durch = Math.abs(o.quer - da) < d.weit; q.weg = [...q.weg, i]; q.serie = durch ? q.serie + 1 : 0;
      if (durch) { q.tore += 1; q.punkte += TOR_PUNKTE * Math.min(FAKTOR, q.serie); } q.was = durch ? 'tor' : 'vorbei';
    } else if (d.art === 'blatt') { if (Math.hypot(d.s - o.s, da - o.quer) < 1.9) { q.weg = [...q.weg, i]; q.punkte += BLATT_PUNKTE; q.was = 'blatt'; } }
    else if (Math.abs(d.s - o.s) < 1.5 && Math.abs(da - o.quer) < (d.art === 'stamm' ? 1.75 : 1.3)) { q.weg = [...q.weg, i]; q.punkte = Math.max(0, q.punkte - ABZUG); q.serie = 0; q.was = d.art === 'stamm' ? 'treffer' : 'quak'; }
  });
  return { q, fertig: o.s >= kurs.bis };
}
/** Das nächste Tor, damit Pfeil und Licht dorthin zeigen. */
export const naechstesTor = (kurs: Kurs, q: Slalom | null) => kurs.dinge.find((d, i) => d.art === 'tor' && !(q?.weg.includes(i)) && d.s > (q?.s ?? 0)) ?? null;
export const stegVon = (k: Kurs) => STEGE[k.steg]!;
