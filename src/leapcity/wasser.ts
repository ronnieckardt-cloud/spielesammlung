import { rng } from '../core/rng';
import { HAEUSER, ILM, WASSER, abstand, einsortieren, grund, teichBei, zumRand, type Kasten } from './stadt';

/** Alles, was mit Wasser zu tun hat und sich nicht bewegt — rein: Wasserspiegel, Brückenpfeiler, Felsen, Stege, Noten fürs Springen. */
/** Wie hoch das Wasser hier steht, oder null an Land. */
export function spiegel(x: number, z: number): number | null { const q = teichBei(x, z); return q ? q.y : grund(x, z) < WASSER ? WASSER : null; }

/** Unter den Bögen fährt und schwimmt man hindurch. Fest sind nur die Pfeiler; dieselben Maße wie im Bild (`brueckeBauen`). */
export const PFEILER: readonly Kasten[] = HAEUSER.filter((h) => h.art === 'bruecke').flatMap((h) => {
  const n = h.name === 'Naturbrücke' ? 1 : 3; const weit = (h.b - 5) / n;
  return Array.from({ length: n + 1 }, (_, i): Kasten => { const [von, bis] = i === 0 ? [-h.b / 2, -h.b / 2 + 3.4] : i === n ? [h.b / 2 - 3.4, h.b / 2] : [-h.b / 2 + 2.5 + weit * i - 1, -h.b / 2 + 2.5 + weit * i + 1]; const m = (von + bis) / 2; return { x: h.x + m * h.c, z: h.z + m * h.s, b: bis - von, t: h.t + 1.2, c: h.c, s: h.s }; });
});
/** Richtung der Strömung: Die Ilm fließt nach Norden. */
export function stroemung(x: number, z: number): { x: number; z: number; d: number; seite: number } {
  const { d, i, seite } = abstand(ILM, x, z); const [a, b] = [ILM[i]!, ILM[i + 1]!]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: (b[0] - a[0]) / l, z: (b[1] - a[1]) / l, d, seite };
}
/** Ein Punkt auf der Ilm: Meter flussabwärts vom Südrand der Karte, und wie weit rechts der Mitte. */
export function aufDerIlm(s: number, quer = 0): { x: number; z: number; blick: number } {
  let i = 0; let rest = s; const lang = (k: number) => Math.hypot(ILM[k + 1]![0] - ILM[k]![0], ILM[k + 1]![1] - ILM[k]![1]);
  while (i < ILM.length - 2 && rest > lang(i)) { rest -= lang(i); i++; }
  const [a, b, l] = [ILM[i]!, ILM[i + 1]!, lang(i)]; const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { x: a[0] + ux * rest - uz * quer, z: a[1] + uz * rest + ux * quer, blick: Math.atan2(uz, ux) };
}
export const ILM_LANG = ILM.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - ILM[i]![0], q[1] - ILM[i]![1]), 0);

/** Stege: Hier liegt ein Kanu. Der Steg führt vom Ufer der Stadt bis ans tiefe Wasser. */
export type Steg = { id: string; name: string; x: number; z: number; /** Blick vom Land aufs Wasser. */ w: number; lang: number; /** Wo das Kanu liegt. */ boot: { x: number; z: number; blick: number } };
const UFER = -4.35;
export const STEGE: readonly Steg[] = ([['k-sued', 'Oberweimar', 470], ['k-park', 'Park an der Ilm', 772], ['k-schloss', 'Stadtschloss', 925], ['k-nord', 'Kirschbach', 1240]] as const).map(([id, name, s]) => {
  const m = aufDerIlm(s); const [nx, nz] = [Math.sin(m.blick), -Math.cos(m.blick)];
  // Links der Strömung liegt die Stadt. Der Steg beginnt, wo die Böschung hoch genug ist.
  let r = 8; while (r < 26 && grund(m.x + nx * r, m.z + nz * r) < UFER) r += 0.25;
  const lang = r - 5.4; const mitte = 5.4 + lang / 2;
  return { id, name, x: m.x + nx * mitte, z: m.z + nz * mitte, w: Math.atan2(-nz, -nx), lang, boot: { x: m.x + nx * 4.2, z: m.z + nz * 4.2, blick: m.blick } };
});
export const STEG_HOCH = UFER + 0.02;

/** Felsen im Fluss: Slalom fürs Kanu. Nie an einer Brücke, nie an einem Steg, und immer bleibt eine Seite frei. */
export type Fels = { x: number; z: number; r: number; hoch: number; w: number };
export const FELSEN: readonly Fels[] = (() => {
  const z = rng('ilm-felsen'); const l: Fels[] = [];
  for (let s = 300; s < ILM_LANG - 260; s += 26 + z.zahl() * 20) {
    const quer = (z.zahl() < 0.5 ? -1 : 1) * (1.2 + z.zahl() * 4.2); const o = aufDerIlm(s, quer); const r = 0.7 + z.zahl() * 0.7;
    if (zumRand(o.x, o.z) < 20 || HAEUSER.some((h) => h.art === 'bruecke' && Math.hypot(h.x - o.x, h.z - o.z) < 32) || STEGE.some((q) => Math.hypot(q.boot.x - o.x, q.boot.z - o.z) < 14)) continue;
    l.push({ x: o.x, z: o.z, r, hoch: 0.25 + z.zahl() * 0.5, w: z.zahl() * 6 });
  }
  return l;
})();
export const felsenNah = einsortieren(FELSEN.map((q) => ({ ...q, b: q.r * 2, t: q.r * 2, c: 1, s: 0 })));

// --- Springen ---
/** Der Sprungturm: von hier aus geht es hinunter. */
export const ZEHNER = { x: -445.6, y: 10, z: -203.4 };
/** Note für einen Sprung ins Wasser, null bis zehn, halbe Punkte: Höhe bringt die Hälfte, saubere Tricks den Rest. Wer mitten im Trick aufkommt, macht einen Bauchplatscher. */
export function sprungnote(tief: number, teile: readonly string[], offen: boolean, /** Was er heute schon gezeigt hat, beeindruckt keinen mehr. */ schon: readonly string[] = []): number {
  if (offen) return 1;
  const verschieden = new Set(teile.filter((q) => !schon.includes(q))).size;
  return Math.min(10, Math.round((Math.min(5.5, tief * 0.55) + Math.min(4.5, verschieden * 2 + (teile.length - verschieden) * 0.5)) * 2) / 2);
}
