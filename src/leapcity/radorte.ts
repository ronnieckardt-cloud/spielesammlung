import { rng } from '../core/rng';
import { DINGE, dingeNah } from './dinge';
import { amBoden, type Kuerplatz, type Ort, type Rennen } from './orte';
import { LINIENBAU, SEKTIONSBAU, aufzug, linieTeile, steg, teilOrt, type LinieBau, type SektionBau } from './radbau';
import { GRENZE, grund, nahe, type Ort2 } from './stadt';

/** Aufgaben fürs Trial-Rad — rein. Tore stehen auf den Hindernissen; ein Tor gilt, wenn das Rad dort steht oder darüberrollt. */
export type Tor = Ort & { /** Umkreis, in dem es gilt. */ r: number; /** Fahrtrichtung hindurch. */ blick: number };
export type Sektion = { id: string; name: string; start: Ort; blick: number; tore: Tor[]; frist: number; schwer: 1 | 2 | 3; /** Dachlinie: Oben auf dem ersten Haus geht es los. */ oben: Ort | null };
const richtung = (a: Ort, b: Ort) => Math.atan2(b.z - a.z, b.x - a.x);
const mitBlick = (start: Ort, tore: (Ort & { r: number })[]): Tor[] => tore.map((t, i) => ({ ...t, blick: richtung(i ? tore[i - 1]! : start, t) }));

function sektion(s: SektionBau): Sektion {
  const [c, q] = [Math.cos(s.w), Math.sin(s.w)];
  const [x, z] = [s.x + s.start[0] * c - s.start[1] * q, s.z + s.start[0] * q + s.start[1] * c];
  const start = { x, y: grund(x, z), z };
  const tore = s.teile.filter((p) => !p.deko).map((p) => { const g = teilOrt(s, p); const d = p.bis ? p.bis * (g.b / 2 - 0.7) : 0; return { x: g.x + Math.cos(g.w) * d, y: g.y1, z: g.z + Math.sin(g.w) * d, r: 1.15 }; });
  return { id: s.id, name: s.name, start, blick: s.w, tore: mitBlick(start, tore), frist: s.schwer === 1 ? 75 : s.schwer === 2 ? 90 : 105, schwer: s.schwer, oben: null };
}
function linie(l: LinieBau): Sektion {
  const a = aufzug(l);
  const teile = linieTeile(l);
  const tore: (Ort & { r: number })[] = l.haeuser.map((_, i) => { const s = steg(l, i); const d = Math.hypot(s.bx - s.ax, s.bz - s.az); const q = i === l.haeuser.length - 1 ? 1 : 1 - 1.3 / d; return { x: s.ax + (s.bx - s.ax) * q, y: s.y, z: s.az + (s.bz - s.az) * q, r: 1.6 }; });
  const k = teile.find((t) => t.art === 'kissen')!;
  tore.push({ x: k.x, y: k.y1, z: k.z, r: 5 });
  return { id: l.id, name: l.name, start: a.unten, blick: a.blick, tore: mitBlick(a.oben, tore), frist: 80, schwer: l.huerden.length > 1 ? 3 : 2, oben: a.oben };
}
export const SEKTIONEN: readonly Sektion[] = SEKTIONSBAU.map(sektion);
export const LINIEN: readonly Sektion[] = LINIENBAU.map(linie);
/** Wer daneben tritt, steht wieder am letzten geschafften Tor und schaut schon zum nächsten. */
export function stelle(q: Sektion, zahl: number): Ort & { blick: number } { const o = zahl > 0 ? q.tore[zahl - 1]! : q.oben ?? q.start; const n = q.tore[Math.min(zahl, q.tore.length - 1)]!; return { x: o.x, y: o.y, z: o.z, blick: zahl === 0 && !q.oben ? q.blick : richtung(o, n) }; }
/** Fünf Füße sind das Ende, wie im echten Trial. */
export const FUSS_MAX = 5;
export const sektionSterne = (fuss: number) => (fuss === 0 ? 3 : fuss <= 2 ? 2 : fuss < FUSS_MAX ? 1 : 0);

/** Eine Strecke am Boden durch die Gassen: an jeder Ecke ein Ring und auf langen Geraden dazwischen. */
export function radstrecke(p: readonly Ort2[], abstand = 42): Ort[] {
  const e: Ort[] = [];
  for (let i = 1; i < p.length; i++) { const [[ax, az], [bx, bz]] = [p[i - 1]!, p[i]!]; const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / abstand)); for (let k = 1; k <= n; k++) { const o = amBoden(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n); e.push({ ...o, y: o.y + 2.4 }); } }
  return e;
}
const rennen = (id: string, name: string, p: readonly Ort2[], tempo = 10.4): Rennen => { const ringe = radstrecke(p); const start = amBoden(...p[0]!); return { id, name, start, ringe, gold: Math.round(ringe.reduce((s, r, i) => { const v = i ? ringe[i - 1]! : start; return s + Math.hypot(r.x - v.x, r.z - v.z); }, 0) / tempo + 1.5) }; };
export const RADRENNEN: readonly Rennen[] = [
  rennen('m-0', 'Die Kaufstraße hinauf', [[-6, -14], [-14, -30], [-34, -72], [-52, -124], [-98, -140], [-104, -164], [-84, -190], [-92, -262]], 9.6),
  rennen('m-1', 'Vom Theater zum Markt', [[-250, 14], [-240, 20], [-196, 56], [-140, 78], [-64, 74], [-40, 72], [-18, 66], [-6, 30], [-4, 14]]),
  rennen('m-2', 'Goethes Heimweg', [[-28, 186], [-10, 184], [40, 158], [92, 128], [108, 110], [150, 92], [176, 50], [172, -40], [184, -80]]),
  rennen('m-3', 'Abfahrt am Horn', [[366, 230], [356, 110], [352, 0], [316, -80], [262, -100], [262, -20], [268, 60], [282, 170], [252, 152]], 11.2),
  rennen('m-4', 'Der lange Graben', [[-268, -176], [-190, -236], [-92, -262], [10, -246], [92, -214], [128, -196]], 11),
];
/** Shows: vierzig Sekunden Tricks, Rampen und Hinterrad. Geeicht mit einem Testfahrer (`radkuerLauf`). */
export const RADSHOWS: readonly Kuerplatz[] = ([
  ['Marktshow', -12, 2.6, 9000], ['Theatersprung', -281, 4.4, 9500], ['Rampen am Frauenplan', -46, 189, 9000], ['Schlossplatz-Session', 98, -97, 8500], ['Goetheplatz-Session', -297, -150, 9500], ['Parkrampe', 179, 47, 9500],
] as const).map(([name, x, zz, gold], i) => ({ id: `v-${i}`, name, ort: amBoden(x, zz), marken: [2000, 5000, gold] }));

/** Dreißig goldene Ventilkappen auf Kisten, Mauern, Autos und Containern: alles, wo man mit dem Rad hinaufkommt. */
export const KAPPEN: readonly (Ort & { id: string })[] = (() => {
  const w = rng('ventilkappen');
  const e: Ort[] = [];
  const weg = (o: Ort, r: number) => e.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > r);
  const ziele = DINGE.filter((d) => ['kiste', 'karren', 'auto', 'mauer', 'kuebel', 'bank'].includes(d.art) && d.haus === -1 && d.y0 < grund(d.x, d.z) + 0.3 && d.y1 - grund(d.x, d.z) < 1.75 && Math.max(Math.abs(d.x), Math.abs(d.z)) < GRENZE - 12);
  // Rundherum muss Platz zum Anlaufen sein, und darüber darf nichts hängen.
  const offen = (d: (typeof ziele)[number]) => [0, 1, 2, 3].filter((i) => { const a = Math.atan2(d.s, d.c) + (i * Math.PI) / 2; const r = (i % 2 ? d.t : d.b) / 2 + 1.7; const [x, z] = [d.x + Math.cos(a) * r, d.z + Math.sin(a) * r]; return nahe(x, z, 0.5).length === 0 && dingeNah(x, z, 0.5).length === 0; }).length >= 2 && !dingeNah(d.x, d.z, 0.3).some((q) => q !== d && q.y1 > d.y1);
  for (const [art, n] of [['karren', 5], ['auto', 7], ['mauer', 7], ['kiste', 8], ['bank', 2], ['kuebel', 3]] as const) { let k = 0; for (const d of w.mischen(ziele.filter((q) => q.art === art))) { if (k >= n) break; const o = { x: d.x, y: d.y1, z: d.z }; if (weg(o, 52) && offen(d)) { e.push(o); k++; } } }
  return e.slice(0, 30).map((o, i) => ({ ...o, id: `kappe-${i}` }));
})();
