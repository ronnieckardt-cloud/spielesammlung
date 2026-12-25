import * as THREE from 'three';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Form } from './form3d';

/**
 * Karosserien. Ein Wagen entsteht wie ein Blechteil: Seitenriss mit echten Radausschnitten, quer ausgezogen, fein unterteilt und
 * dann gebogen. Erst die Biegung lässt Spiegelungen über die Flanke wandern, an ebenen Platten erkennt man Klötzchenautos.
 * Alles Aufgesetzte (Fugen, Griffe, Lampen, Schrift) geht durch dieselbe Biegung und liegt deshalb immer genau an. +x ist vorn.
 */
type P = readonly [number, number];
type Biegung = (x: number, y: number, z: number) => [number, number, number];
/** Dieselben Kennzahlen wie `M` in ding3d; hier noch einmal, damit die Dateien sich nicht im Kreis laden. Ab 20: trägt die Farbe des einzelnen Wagens. */
const M = { matt: 0, glas: 1, metall: 2, licht: 4, lack: 10, rueck: 12 } as const;
const FARBE = 20 + M.lack;
const T = Math.PI / 2;
const DUNKEL = '#101214';
const GLAS = '#0d1418';
/** Ab gut vierzig Metern reicht eine einfachere Fassung, sonst kostete der Verkehr mehr als die Häuser. */
let grob = false; let sparsam = false;
export function fuerDieFerne<T>(bau: () => T): T { grob = true; try { return bau(); } finally { grob = false; } }
const auf01 = (v: number) => Math.max(0, Math.min(1, v));

function biegen(g: THREE.BufferGeometry, b: Biegung, knick = 0.7) {
  const p = g.attributes['position']!;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...b(p.getX(i), p.getY(i), p.getZ(i)));
  return toCreasedNormals(g, knick);
}
type Bogen = { x: number; y: number; r: number };
/** Seitenriss, quer ausgezogen. Radausschnitte liegen auf der ersten Kante: Schweller, von hinten nach vorn. */
function blech(riss: readonly P[], breit: number, rund: number, b: Biegung, boegen: readonly Bogen[] = [], zelle = 0.3, z0 = 0) {
  const s = new THREE.Shape();
  riss.forEach(([x, y], i) => {
    if (i) s.lineTo(x, y); else { s.moveTo(x, y); for (const q of boegen) { const d = q.y - y; const h = Math.sqrt(q.r * q.r - d * d); s.lineTo(q.x - h, y); s.absarc(q.x, q.y, q.r, Math.PI + Math.asin(d / q.r), -Math.asin(d / q.r), true); } }
  });
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.005, breit - rund * 2), bevelEnabled: rund > 0, bevelSize: rund, bevelThickness: rund, bevelOffset: -rund, bevelSegments: grob ? 1 : 2, curveSegments: grob ? 5 : 9 });
  g.translate(0, 0, z0 - (breit - rund * 2) / 2);
  return biegen(new TessellateModifier(grob ? zelle * 2.2 : sparsam ? zelle * 1.7 : zelle, 10).modify(g), b);
}
/** Ein Zeichenstift, der alles, was er auflegt, mitbiegt. */
function stift(f: Form, b: Biegung) {
  const fuge = grob ? 1.2 : 0.3;
  const kasten = (x: number, y: number, z: number, l: number, h: number, t: number, farbe: string) => { const g = new THREE.BoxGeometry(l, h, t, Math.ceil(l / fuge), Math.ceil(h / fuge), Math.ceil(t / fuge)).toNonIndexed(); g.translate(x, y, z); f.rein(biegen(g, b, 0.5), farbe); return self; };
  const kugel = (r: number, farbe: string, p: readonly [number, number, number], s: readonly [number, number, number], n = 12) => { const g = new THREE.SphereGeometry(r, grob ? 6 : n, grob ? 4 : Math.ceil(n * 0.7)).toNonIndexed(); g.scale(...s); g.translate(...p); f.rein(biegen(g, b, 3), farbe); return self; };
  const platte = (riss: readonly P[], z: number, dick: number, farbe: string) => { f.rein(blech(riss, dick, 0, b, [], 0.4, z), farbe); return self; };
  const self = { kasten, kugel, platte };
  return self;
}
/** Zum Weiterreichen an Hilfen, die nur `kasten` kennen, etwa die Klötzchenschrift. */
export const alsForm = (f: Form, b: Biegung) => { const s = stift(f, b); return { kasten: s.kasten } as unknown as Form; };

/** Ein Rad um die z-Achse, Außenseite bei +z. `bus`: Stahlfelge mit Radmuttern statt Leichtmetall. */
export function radForm(f: Form, r: number, breit: number, bus = false, n = 20) {
  const dreh = (p: P[], farbe: string) => f.rein(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a * r, b * breit)), n).rotateX(T), farbe);
  f.marke = M.matt; dreh([[0.66, -0.5], [0.9, -0.5], [0.98, -0.38], [1, -0.15], [1, 0.15], [0.98, 0.38], [0.9, 0.5], [0.72, 0.52], [0.66, 0.42]], '#1b1c1e');
  dreh([[0.68, 0.05], [0, 0.05]], '#0b0c0d');
  f.marke = M.metall;
  if (bus) {
    dreh([[0.68, 0.46], [0.62, 0.42], [0.56, 0.12], [0.3, 0.16], [0.27, 0.36], [0.2, 0.4], [0, 0.4]], '#b4babd');
    for (let i = 0; i < 10; i++) { const a = i * 0.6283; f.rolle(0.045 * r, 0.045 * r, 0.05, '#7d8488', [Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, breit * 0.17], [T, 0, 0], 6); }
  } else {
    dreh([[0.69, 0.5], [0.64, 0.46], [0.6, 0.1]], '#c6ccd0');
    f.rolle(r * 0.4, r * 0.4, 0.02, '#6b7175', [0, 0, breit * 0.1], [T, 0, 0], 14);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = i * 1.2566 + s * 0.15; f.rein(new THREE.BoxGeometry(r * 0.52, r * 0.085, breit * 0.16), '#c6ccd0', [Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, breit * 0.36], [0, 0, a - s * 0.12]); }
    f.rolle(r * 0.13, r * 0.15, breit * 0.22, '#aab0b4', [0, 0, breit * 0.36], [T, 0, 0], 10);
  }
}
export const RAD = { auto: { r: 0.33, b: 0.22, x: [1.36, -1.34], z: 0.755 }, lieferwagen: { r: 0.36, b: 0.24, x: [1.93, -1.78], z: 0.85 }, bus: { r: 0.48, b: 0.3, x: [2.35, -2.75], z: 1.07 } } as const;
function raeder(f: Form, w: (typeof RAD)[keyof typeof RAD]) {
  for (const x of w.x) for (const s of [-1, 1]) { const q = new Form(); radForm(q, w.r, w.b, w.r > 0.4, 16); const g = q.fertig(); const mk = g.attributes['marke']!; if (s < 0) g.rotateY(Math.PI); g.translate(x, w.r, s * w.z); f.roh(g, mk.array); }
}
/** Was man im Radkasten sieht: Dunkel. */
const kasten4 = (f: Form, w: (typeof RAD)[keyof typeof RAD], r: number, innen: number) => { f.marke = M.matt; for (const x of w.x) f.rolle(r, r, innen * 2, '#08090a', [x, w.r, 0], [T, 0, 0], 18); };
/** Kennzeichen mit blauem Feld; `x` ist die Fläche, vor der es sitzt. */
function schild(s: ReturnType<typeof stift>, f: Form, x: number, y: number) { const v = Math.sign(x); f.marke = M.matt; s.kasten(x, y, 0, 0.014, 0.12, 0.54, '#1a1b1d').kasten(x + v * 0.006, y, 0, 0.014, 0.1, 0.52, '#eceae4').kasten(x + v * 0.011, y, v * -0.235, 0.012, 0.09, 0.035, '#1f4fb0'); for (let i = 0; i < 6; i++) s.kasten(x + v * 0.011, y, v * (-0.16 + i * 0.07 + (i > 1 ? 0.025 : 0)), 0.012, 0.058, 0.03 + (i % 3) * 0.006, '#1c1c1e'); }

// --- Personenwagen ---
const autoBug: Biegung = (x, y, z) => {
  const t = Math.min(1.1, Math.abs(z) / 0.9);
  const e = Math.max(0, (Math.abs(x) - 1.3) / 0.85);
  const u = Math.max(-1, Math.min(1.1, (y - 0.6) / 0.38));
  return [x - Math.sign(x) * 0.17 * t * t * Math.min(1, e) ** 1.5, y + 0.035 * (1 - t * t) * auf01((y - 0.68) / 0.2), z * (1 - 0.055 * u * u) * (1 - 0.09 * e * e)];
};
/** `bau`: 0 Stufenheck, 1 Kombi, 2 Kompaktwagen. `stehend`: mit fest angebauten Rädern, fürs Parken. */
export function autoForm(f: Form, bau = 0, stehend = true): void {
  // Geparkt steht oft ein ganzes Dutzend in einer Straße.
  sparsam = stehend; try { bauen(f, bau, stehend); } finally { sparsam = false; }
}
function bauen(f: Form, bau: number, stehend: boolean) {
  const g0 = 0.9;
  const dach = [1.41, 1.45, 1.43][bau]!;
  const w = RAD.auto;
  const s = stift(f, autoBug);
  const hoch: P[] = [[1.02, 0.94], [1.5, 0.9], [1.85, 0.83], [2.06, 0.73]];
  const heck: P[] = bau ? [[-1.95, 0.97], [-2.08, 0.93], [-2.13, 0.76]] : [[-1.7, 0.98], [-2.04, 0.96], [-2.13, 0.88], [-2.12, 0.7]];
  f.marke = FARBE; f.rein(blech([[-2.02, 0.27], [2.0, 0.24], [2.11, 0.34], [2.15, 0.5], [2.13, 0.64], ...[...hoch].reverse(), [-1.0, 0.97], ...heck, [-2.16, 0.55], [-2.13, 0.36]], 1.8, 0.05, autoBug, [{ x: w.x[1], y: w.r, r: 0.4 }, { x: w.x[0], y: w.r, r: 0.4 }]), '#ffffff');
  kasten4(f, w, 0.405, 0.63); f.kasten(0, 0.26, 0, 3.7, 0.14, 1.45, '#141618');

  // Kabine: nach oben schmaler, Front- und Heckscheibe leicht gewölbt
  const hinten = [-0.98, -1.72, -1.4][bau]!; const fuss = [-1.72, -2.0, -1.93][bau]!;
  const mitte = (1.08 + fuss) / 2;
  const kab: Biegung = (x, y, z) => { const h = auf01((y - g0) / (dach - g0)); const t = Math.abs(z) / 0.8; return [mitte + (x - mitte) * (1 - 0.085 * t * t), y + 0.045 * (1 - t * t) * h, z * (1 - 0.2 * h) * (1 - 0.05 * ((x - mitte) / 1.5) ** 2)]; };
  const k = stift(f, kab);
  f.marke = M.glas; f.rein(blech([[fuss, g0], [1.08, g0], [0.72, 1.17], [0.34, dach - 0.03], [0.05, dach], [hinten + 0.2, dach], [hinten, dach - 0.03], [(hinten + fuss) / 2 - 0.04, 1.17]], 1.58, 0.03, kab), GLAS);
  f.marke = FARBE;
  f.rein(blech([[hinten - 0.04, dach - 0.045], [hinten + 0.2, dach - 0.02], [0.05, dach - 0.02], [0.37, dach - 0.055], [0.33, dach], [0.05, dach + 0.03], [hinten + 0.2, dach + 0.03], [hinten - 0.02, dach]], 1.63, 0.015, kab), '#ffffff');
  const saeule = (u0: number, u1: number, o0: number, o1: number) => { for (const z of [-1, 1]) k.platte([[u0, g0], [u1, g0], [o1, dach], [o0, dach]], z * 0.782, 0.05, '#ffffff'); };
  saeule(1.0, 1.1, 0.28, 0.36);
  if (bau === 1) { saeule(-1.16, -1.07, -1.06, -0.98); saeule(-2.02, -1.84, -1.76, -1.62); } else if (bau === 2) saeule(-1.95, -1.4, -1.43, -1.14); else saeule(-1.75, -1.4, -1.02, -0.86);
  f.marke = M.matt; for (const z of [-1, 1]) { k.platte([[-0.41, g0], [-0.32, g0], [-0.33, dach - 0.03], [-0.4, dach - 0.03]], z * 0.788, 0.03, DUNKEL); k.kasten((1.0 + fuss) / 2 + 0.05, g0 + 0.055, z * 0.8, 1.0 - fuss - 0.25, 0.022, 0.03, DUNKEL); }
  // Scheibenwischer und Antennenflosse
  for (const z of [0.05, 0.55]) f.rein(new THREE.BoxGeometry(0.5, 0.012, 0.016), DUNKEL, [0.93, 1.03, z - 0.3], [0, 0.95, -0.42]);
  f.marke = FARBE; f.rein(new THREE.ConeGeometry(0.035, 0.1, 6), '#ffffff', [hinten + 0.28, dach + 0.1, 0], [0, 0, 0.7], [2.2, 1, 0.7]);

  for (const z of [-1, 1]) {
    f.marke = M.matt;
    for (const [x, y0, y1] of [[0.74, 0.33, 0.94], [-0.36, 0.33, 0.95], [-1.08, 0.72, 0.95]] as const) s.kasten(x, (y0 + y1) / 2, z * 0.9, 0.011, y1 - y0, 0.012, DUNKEL);
    s.kasten(0.02, 0.29, z * 0.9, 1.86, 0.085, 0.03, '#17181a').kasten(0.19, 0.335, z * 0.899, 1.1, 0.01, 0.012, DUNKEL);
    f.marke = M.metall; for (const x of [0.5 - 0.7, -0.93]) s.kasten(x, 0.845, z * 0.915, 0.17, 0.026, 0.03, '#c9cfd1');
    // Außenspiegel
    f.marke = M.matt; f.kasten(0.86, 0.99, z * 0.87, 0.07, 0.03, 0.14, DUNKEL); f.marke = FARBE; f.kugel(0.1, '#ffffff', [0.86, 1.05, z * 0.985], [0.62, 0.72, 1.05], [0, 0, 0], 10); f.marke = M.metall; f.kasten(0.81, 1.05, z * 0.985, 0.012, 0.09, 0.15, '#aebbc2');
    // Scheinwerfer: dunkles Gehäuse, zwei Linsen, Tagfahrlicht; außen der Blinker
    f.marke = M.matt; s.kugel(0.1, '#0c0e10', [2.045, 0.655, z * 0.66], [0.95, 0.78, 2.1], 14);
    f.marke = M.metall; for (const q of [0.56, 0.72]) s.kugel(0.062, '#dfe5e8', [2.095, 0.66, z * q], [0.75, 0.85, 1], 10);
    f.marke = M.licht; for (const q of [0.56, 0.72]) s.kugel(0.042, '#fff4da', [2.125, 0.66, z * q], [0.7, 1, 1], 8); s.kasten(2.115, 0.592, z * 0.65, 0.03, 0.014, 0.32, '#ffffff');
    f.marke = M.matt; s.kasten(1.97, 0.655, z * 0.86, 0.12, 0.05, 0.03, '#d9862a').kasten(2.12, 0.385, z * 0.68, 0.06, 0.1, 0.2, '#0c0e10');
    f.marke = M.licht; s.kugel(0.035, '#fff0d0', [2.145, 0.385, z * 0.68], [0.6, 1, 1], 8);
    // Rücklichter
    f.marke = M.rueck; if (bau) s.kasten(-2.09, 0.83, z * 0.77, 0.1, 0.24, 0.2, '#c8261a'); else s.kasten(-2.1, 0.8, z * 0.7, 0.08, 0.13, 0.36, '#c8261a');
    f.marke = M.metall; s.kasten(-2.115, bau ? 0.76 : 0.775, z * 0.7, 0.07, 0.03, bau ? 0.05 : 0.2, '#e8e8e6'); f.rolle(0.032, 0.032, 0.14, '#8f979b', [-2.08, 0.27, z * 0.5], [0, 0, T], 10);
  }
  // Bug: Kühlergrill mit Lamellen, Lufteinlass. Heck: Klappenfuge, Stoßfänger
  f.marke = M.matt; s.kasten(2.128, 0.6, 0, 0.04, 0.14, 0.78, '#090a0b').kasten(2.125, 0.35, 0, 0.05, 0.1, 1.1, '#090a0b').kasten(-2.12, 0.38, 0, 0.07, 0.14, 1.3, '#17181a').kasten(-2.15, 0.49, 0, 0.012, 0.01, 1.5, DUNKEL);
  if (bau) s.kasten(-2.13, 0.73, 0, 0.02, 0.011, 1.1, DUNKEL); for (const z of [-1, 1]) { s.kasten(-2.13, 0.71, z * 0.53, 0.02, 0.4, 0.011, DUNKEL); for (let i = 0; i < 3; i++) { const [a, b] = [hoch[i]!, hoch[i + 1]!]; const g = new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.012, 0.011).toNonIndexed(); g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z * 0.74); f.rein(biegen(g, autoBug, 0.5), DUNKEL); } }
  f.marke = M.metall; for (let i = 0; i < 4; i++) s.kasten(2.15, 0.555 + i * 0.03, 0, 0.014, 0.01, 0.74, '#aeb5b9'); s.kugel(0.04, '#dfe4e6', [2.16, 0.6, 0], [0.45, 1, 1], 10); s.kasten(-2.15, bau ? 0.85 : 0.86, 0, 0.02, 0.022, 0.4, '#c9cfd1');
  schild(s, f, 2.17, 0.45); schild(s, f, -2.165, 0.62);
  if (stehend) raeder(f, w);
}

// --- Lieferwagen ---
const vanBug: Biegung = (x, y, z) => { const t = Math.min(1.1, Math.abs(z)); const e = auf01((Math.abs(x) - 1.9) / 0.95); const h = auf01((y - 1.05) / 1.4); return [x - Math.sign(x) * (x > 0 ? 0.24 : 0.07) * t * t * e ** 1.5, y + 0.03 * (1 - t * t) * auf01((y - 2.3) / 0.12), z * (1 - 0.1 * h * h) * (1 - 0.05 * auf01((0.6 - y) / 0.3)) * (x > 0 ? 1 - 0.08 * e * e : 1)]; };
type Schrift = (f: Form, text: string, x: number, y: number, z: number, punkt: number, seite: 'links' | 'rechts' | 'vorn' | 'hinten', farbe: string) => void;
export function lieferwagenForm(f: Form, schrift: Schrift) {
  const w = RAD.lieferwagen; const s = stift(f, vanBug);
  f.marke = FARBE; f.rein(blech([[-2.78, 0.34], [2.72, 0.3], [2.84, 0.42], [2.87, 0.62], [2.83, 0.92], [2.68, 1.07], [2.2, 1.24], [1.52, 2.13], [1.28, 2.34], [0.95, 2.44], [-2.66, 2.44], [-2.79, 2.34], [-2.83, 1.2], [-2.83, 0.5]], 2, 0.07, vanBug, [{ x: w.x[1], y: w.r, r: 0.44 }, { x: w.x[0], y: w.r, r: 0.44 }], 0.42), '#ffffff');
  kasten4(f, w, 0.445, 0.72); f.kasten(0, 0.32, 0, 5.2, 0.14, 1.65, '#141618');
  // Frontscheibe als Platte vor der Schräge
  f.marke = M.glas; f.rein(blech([[2.22, 1.25], [2.19, 1.235], [1.5, 2.14], [1.55, 2.14]], 1.8, 0, vanBug, [], 0.35), GLAS);
  for (const z of [-1, 1]) {
    f.marke = M.glas; s.platte([[0.78, 1.28], [2.02, 1.28], [1.42, 2.04], [0.78, 2.04]], z * 1.0, 0.02, GLAS);
    f.marke = M.matt; for (const [x, y0, y1] of [[2.12, 0.86, 1.2], [0.7, 0.42, 2.12], [-0.72, 0.42, 2.12]] as const) s.kasten(x, (y0 + y1) / 2, z * 1.0, 0.014, y1 - y0, 0.014, DUNKEL);
    s.kasten(1.78, 1.24, z * 1.0, 0.06, 0.05, 0.02, DUNKEL).kasten(0.02, 0.62, z * 1.005, 2.7, 0.15, 0.03, '#1a1b1d').kasten(-2.53, 0.62, z * 1.005, 0.5, 0.15, 0.03, '#1a1b1d').kasten(-1.5, 1.24, z * 1.0, 1.5, 0.045, 0.02, DUNKEL);
    s.kasten(0.6, 1.18, z * 1.015, 0.05, 0.16, 0.03, DUNKEL).kasten(0.92, 1.16, z * 1.015, 0.17, 0.05, 0.03, DUNKEL);
    f.marke = M.matt; f.kasten(1.92, 1.42, z * 1.03, 0.05, 0.05, 0.2, DUNKEL).kugel(0.13, '#191b1d', [1.92, 1.5, z * 1.16], [0.5, 1.35, 0.8], [0, 0, 0], 10); f.marke = M.metall; f.kasten(1.862, 1.5, z * 1.16, 0.012, 0.26, 0.15, '#aebbc2');
    // Laderaum mit Aufschrift
    f.marke = M.matt; s.platte([[-2.55, 1.42], [0.52, 1.42], [0.52, 2.02], [-2.55, 2.02]], z * 1.0, 0.012, '#ece6d6'); schrift(alsForm(f, vanBug), 'EILPOST', -1.0, 1.72, z * 1.008, 0.055, z > 0 ? 'rechts' : 'links', '#8c2f28');
    f.marke = M.matt; s.kugel(0.13, '#0c0e10', [2.72, 0.86, z * 0.74], [0.9, 1.15, 1.5], 12); f.marke = M.metall; s.kugel(0.085, '#dfe5e8', [2.79, 0.87, z * 0.74], [0.8, 1, 1.1], 10); f.marke = M.licht; s.kugel(0.058, '#fff4da', [2.835, 0.87, z * 0.74], [0.7, 1, 1], 8);
    f.marke = M.matt; s.kasten(2.6, 0.86, z * 0.985, 0.13, 0.08, 0.02, '#d9862a'); f.marke = M.rueck; s.kasten(-2.8, 1.12, z * 0.93, 0.09, 0.52, 0.12, '#c8261a'); f.marke = M.metall; s.kasten(-2.81, 0.94, z * 0.93, 0.09, 0.1, 0.1, '#e8e8e6');
    f.marke = M.glas; s.kasten(-2.835, 1.78, z * 0.42, 0.012, 0.46, 0.6, GLAS);
  }
  f.marke = M.matt; s.kasten(2.86, 0.5, 0, 0.06, 0.24, 1.86, '#1a1b1d').kasten(2.84, 0.8, 0, 0.06, 0.16, 0.95, '#090a0b').kasten(-2.86, 0.5, 0, 0.08, 0.17, 1.9, '#1a1b1d').kasten(-2.835, 1.42, 0, 0.012, 1.75, 0.014, DUNKEL).kasten(-2.845, 1.2, 0.12, 0.03, 0.2, 0.04, DUNKEL);
  f.marke = M.metall; for (let i = 0; i < 4; i++) s.kasten(2.872, 0.745 + i * 0.036, 0, 0.014, 0.012, 0.9, '#aeb5b9');
  f.marke = M.matt; for (const z of [0.05, 0.75]) f.rein(new THREE.BoxGeometry(0.75, 0.014, 0.018), DUNKEL, [2.12, 1.4, z - 0.4], [0, 0.85, -0.6]);
  schild(s, f, 2.9, 0.5); schild(s, f, -2.845, 0.82);
}

// --- Stadtbus ---
const busBug: Biegung = (x, y, z) => { const t = Math.min(1.05, Math.abs(z) / 1.25); const e = auf01((Math.abs(x) - 3.9) / 0.85); const h = auf01((y - 1.15) / 1.8); return [x - Math.sign(x) * (x > 0 ? 0.34 : 0.1) * t * t * e * e, y + 0.04 * (1 - t * t) * auf01((y - 2.85) / 0.1), z * (1 - 0.045 * h * h) * (x > 0 ? 1 - 0.05 * e * e : 1)]; };
export function busForm(f: Form, schrift: Schrift) {
  const w = RAD.bus; const s = stift(f, busBug); const F = 4.72;
  f.marke = FARBE; f.rein(blech([[-4.6, 0.3], [4.55, 0.28], [4.68, 0.4], [F, 0.75], [F - 0.02, 1.2], [4.6, 2.7], [4.48, 2.92], [4.3, 2.98], [-4.5, 2.98], [-4.66, 2.86], [-4.7, 1.3], [-4.7, 0.5]], 2.5, 0.1, busBug, [{ x: w.x[1], y: w.r, r: 0.57 }, { x: w.x[0], y: w.r, r: 0.57 }], 0.55), '#ffffff');
  kasten4(f, w, 0.575, 0.9); f.kasten(0, 0.32, 0, 8.9, 0.16, 2.1, '#141618');
  const glas = (x0: number, x1: number, z: number) => { f.marke = M.glas; s.platte([[x0 + 0.06, 1.3], [x1 - 0.06, 1.3], [x1, 1.36], [x1, 2.46], [x1 - 0.06, 2.52], [x0 + 0.06, 2.52], [x0, 2.46], [x0, 1.36]], z * 1.25, 0.03, GLAS); };
  const naht = (x: number, y0: number, y1: number, z: number, breit = 0.045) => s.kasten(x, (y0 + y1) / 2, z * 1.262, breit, y1 - y0, 0.02, '#17191b');
  for (const z of [-1, 1]) {
    // Fensterband, auf der rechten Seite von zwei Türen unterbrochen
    const baender: [number, number][] = z > 0 ? [[-4.35, -0.95], [0.5, 3.22]] : [[-4.35, 4.3]];
    for (const [a, b] of baender) { glas(a, b, z); f.marke = M.matt; const n = Math.round((b - a) / 1.35); for (let i = 1; i < n; i++) naht(a + ((b - a) * i) / n, 1.3, 2.52, z); for (let i = 0; i < n; i++) if (i % 2 === 0) s.kasten(a + ((b - a) * (i + 0.5)) / n, 2.16, z * 1.262, (b - a) / n - 0.1, 0.025, 0.02, '#17191b'); }
    f.marke = M.matt;
    // Zierstreifen und Schweller in Creme, unterbrochen, wo die Räder und Türen sind
    for (const [a, b] of (z > 0 ? [[-4.5, -0.95], [0.5, 3.22]] : [[-4.5, 4.35]]) as [number, number][]) s.kasten((a + b) / 2, 1.14, z * 1.252, b - a, 0.1, 0.016, '#ece4d0');
    for (const [a, b] of (z > 0 ? [[-4.5, -3.35], [-2.15, -0.95], [0.5, 1.75]] : [[-4.5, -3.35], [-2.15, 1.75], [2.95, 4.4]]) as [number, number][]) { s.kasten((a + b) / 2, 0.42, z * 1.252, b - a, 0.22, 0.016, '#ece4d0'); for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.1))) s.kasten(x, 0.7, z * 1.25, 0.012, 0.78, 0.012, '#3a1014'); }
    f.marke = M.licht; for (const x of [-3.9, -1.5, 1.3]) s.kasten(x, 0.62, z * 1.256, 0.09, 0.035, 0.012, '#ff9a2a');
    // Scheinwerfer, Rücklichter, Spiegel
    f.marke = M.matt; s.kasten(F - 0.02, 0.78, z * 0.92, 0.07, 0.24, 0.5, '#0c0e10'); f.marke = M.metall; for (const q of [0.8, 1.02]) s.kugel(0.095, '#dfe5e8', [F + 0.01, 0.78, z * q], [0.5, 1, 1], 12); f.marke = M.licht; for (const q of [0.8, 1.02]) s.kugel(0.066, '#fff4da', [F + 0.035, 0.78, z * q], [0.5, 1, 1], 10);
    f.marke = M.rueck; for (const y of [0.85, 1.05]) s.kugel(0.085, '#c8261a', [-4.7, y, z * 1.02], [0.5, 1, 1], 12); s.kasten(-4.66, 2.78, z * 0.95, 0.05, 0.06, 0.2, '#c8261a'); f.marke = M.licht; s.kugel(0.07, '#ff9a2a', [-4.7, 1.24, z * 1.02], [0.5, 1, 1], 10);
    f.marke = M.matt; f.rein(new THREE.TorusGeometry(0.3, 0.024, 6, 10, 2.4), '#17191b', [4.52, 2.42, z * 1.18], [0, z * -0.55, -0.4]).kasten(4.76, 2.18, z * 1.34, 0.11, 0.46, 0.24, '#17191b'); f.marke = M.metall; f.kasten(4.7, 2.18, z * 1.34, 0.012, 0.4, 0.2, '#aebbc2');
  }
  // Zwei Doppeltüren: vorn beim Fahrer, in der Mitte
  for (const [a, b] of [[3.34, 4.32], [-0.83, 0.38]] as const) { f.marke = M.matt; s.kasten((a + b) / 2, 1.46, 1.253, b - a, 2.16, 0.02, '#17191b'); f.marke = M.glas; const m = (a + b) / 2; for (const [p, q] of [[a + 0.06, m - 0.035], [m + 0.035, b - 0.06]] as const) s.kasten((p + q) / 2, 1.46, 1.262, q - p, 1.96, 0.02, GLAS); f.marke = M.metall; for (const q of [-0.09, 0.09]) s.kasten(m + q, 1.35, 1.285, 0.022, 0.75, 0.022, '#d8b04a'); }
  // Bug: große Scheibe, darüber die Zielanzeige
  f.marke = M.glas; f.rein(blech([[4.725, 1.1], [4.75, 1.1], [4.63, 2.86], [4.6, 2.86]], 2.3, 0, busBug, [], 0.35), GLAS);
  f.marke = M.matt; s.kasten(4.655, 2.69, 0, 0.02, 0.3, 1.9, '#050607').kasten(F + 0.01, 0.42, 0, 0.05, 0.24, 2.3, '#1a1b1d').kasten(F + 0.01, 0.76, 0, 0.03, 0.2, 1.05, '#ece4d0'); f.marke = M.metall; s.kugel(0.075, '#dfe4e6', [F + 0.03, 0.77, 0], [0.35, 1, 1], 12);
  const g = alsForm(f, busBug); f.marke = M.licht; schrift(g, '1 BAHNHOF', 4.672, 2.69, 0, 0.03, 'vorn', '#ffb338'); schrift(g, '1', -4.715, 2.6, 0.75, 0.03, 'hinten', '#ffb338');
  f.marke = M.matt; s.kasten(2.0, 2.66, 1.262, 1.4, 0.2, 0.012, '#050607'); f.marke = M.licht; schrift(g, '1 BAHNHOF', 2.0, 2.66, 1.27, 0.021, 'rechts', '#ffb338');
  f.marke = M.matt; for (const z of [-0.62, 0.62]) f.rein(new THREE.BoxGeometry(0.018, 1.05, 0.02), '#0a0b0c', [4.73, 1.5, z * 0.72], [z * 1.15, 0, 0.06]);
  // Heck: Scheibe, Motorklappe mit Lüftung
  f.marke = M.glas; s.kasten(-4.69, 2.08, 0, 0.03, 0.84, 1.9, GLAS); f.marke = M.matt; s.kasten(-4.7, 0.98, 0, 0.02, 0.72, 1.5, '#7c1e26').kasten(-4.71, 0.42, 0, 0.06, 0.2, 2.3, '#1a1b1d'); for (let i = 0; i < 7; i++) s.kasten(-4.712, 1.1 + i * 0.032, 0, 0.012, 0.014, 1.3, '#16080a');
  schild(s, f, F + 0.045, 0.45); schild(s, f, -4.75, 0.72);
  // Dach: Klimagerät, Luken
  f.marke = M.matt; f.rein(blech([[-2.6, 2.95], [0.2, 2.95], [0.02, 3.2], [-0.2, 3.24], [-2.2, 3.24], [-2.42, 3.2]], 1.75, 0.05, (x, y, z) => [x, y, z], [], 1), '#d4d7d6'); for (const x of [-1.8, -0.6]) f.rolle(0.32, 0.32, 0.03, '#2a2d2f', [x, 3.25, 0], [0, 0, 0], 18); for (const x of [1.4, 3.2]) f.kasten(x, 3.03, 0, 0.7, 0.07, 0.7, '#c4c8c8');
}
