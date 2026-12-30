import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { EIGEN, HAAR, HAUT, haut, istGrob, teil, type Gelenk, type Phase, type Schnitt } from './gelenk3d';
import { mensch } from './leute3d';
import { pflanzen } from './gruen3d';
import type { Epoche } from './waren';

/** Was auf Straßen und Feldern fährt, je Zeitalter: Handkarren, Pferdewagen, Kutsche, Oldtimer, Lieferwagen, Schwebewagen. Vorn ist +z. */
const H = Math.PI / 2;
const [HOLZ, DUNKEL, REIFEN, CHROM, LICHT, SCHEIBE] = ['#a87b4f', '#5d3c26', '#191b1d', '#c9d0d3', '#5fe6e0', '#2c3d48'];
type V = [number, number, number];

/** Rad um (x, r, z). Rollt mit dem Weg, darum braucht es Speichen: Ohne sie sähe man die Drehung nicht. */
function rad(b: Bauer, ph: Phase, x: number, z: number, r: number, art: 'holz' | 'draht' | 'reifen', breit = 0.1) {
  const g: Gelenk = { y: r, z, rad: r };
  const t = (geo: THREE.BufferGeometry, f: string, s: Stoff, p: V = [x, r, z], d: V = [0, 0, 0]) => teil(b, null, ph === null ? g : undefined, geo, f, s, p, d);
  const ring = (rr: number, dick: number, f: string, s: Stoff, ecken: number, platt = 1) => { const q = new THREE.TorusGeometry(rr, dick, 6, ecken); q.scale(1, 1, platt); t(q, f, s, [x, r, z], [0, H, 0]); };
  if (istGrob()) { t(new THREE.CylinderGeometry(r, r, 0.07, 10), art === 'holz' ? '#6b4a30' : REIFEN, art === 'holz' ? 'holz' : 'glatt', undefined, [0, 0, H]); if (art !== 'holz') t(new THREE.CylinderGeometry(r * 0.6, r * 0.6, breit + 0.03, 7), art === 'draht' ? '#efe6cf' : '#8d979c', 'lack', undefined, [0, 0, H]); return; }
  if (art === 'holz') {
    ring(r - 0.03, 0.036, '#6b4a30', 'holz', 18, 1.15); ring(r, 0.012, '#4c4640', 'glatt', 18, 3);
    t(new THREE.CylinderGeometry(0.075, 0.075, breit + 0.08, 9), DUNKEL, 'holz', undefined, [0, 0, H]);
    for (let i = 0; i < 5; i++) t(new THREE.CylinderGeometry(0.02, 0.02, (r - 0.04) * 2, 5), HOLZ, 'holz', undefined, [(i / 5) * Math.PI, 0, 0]);
  } else if (art === 'draht') {
    ring(r - 0.045, 0.045, REIFEN, 'glatt', 18); ring(r - 0.1, 0.014, '#efe6cf', 'lack', 16, 2);
    t(new THREE.CylinderGeometry(0.045, 0.045, breit + 0.05, 9), '#d9b45a', 'lack', undefined, [0, 0, H]);
    for (let i = 0; i < 6; i++) t(new THREE.BoxGeometry(0.02, (r - 0.1) * 2, 0.018), '#efe6cf', 'lack', undefined, [(i / 6) * Math.PI, 0, 0]);
  } else {
    t(haut([[-breit / 2, r * 0.9, r * 0.9], [-breit / 2 + 0.02, r, r], [breit / 2 - 0.02, r, r], [breit / 2, r * 0.9, r * 0.9]], 18), REIFEN, 'glatt', [x, r, z], [0, 0, H]);
    for (const s of [-1, 1]) { t(new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.012, 14), '#565d62', 'lack', [x + (s * breit) / 2, r, z], [0, 0, H]); for (let i = 0; i < 5; i++) { const w = (i / 5) * Math.PI * 2; t(new THREE.BoxGeometry(0.014, r * 0.56, r * 0.2), CHROM, 'lack', [x + s * (breit / 2 + 0.008), r + Math.cos(w) * r * 0.32, z + Math.sin(w) * r * 0.32], [w, 0, 0]); } }
  }
}

/** Pferd, Schulterhöhe 1,45 m, Nase nach +z. Die vier Beine gehen im Viertakt. */
export function pferd(b: Bauer, ph: Phase, x: number, z: number, f = '#6e4426', geschirr = true) {
  const m = ton(f, 0.42);
  const t = (geo: THREE.BufferGeometry, k: string, s: Stoff = 'fell', g?: Gelenk, p: V = [x, 0, z], d: V = [0, 0, 0]) => teil(b, ph, g, geo, k, s, p, d);
  t(haut([[-0.72, 0.05, 0.07, 0, 1.2], [-0.62, 0.19, 0.24, 0, 1.16], [-0.38, 0.245, 0.285, 0, 1.13], [0, 0.23, 0.27, 0, 1.08], [0.36, 0.225, 0.29, 0, 1.11], [0.56, 0.17, 0.25, 0, 1.17], [0.68, 0.06, 0.1, 0, 1.2]], 12, 'z'), f);
  // Hals und Kopf stehen schräg, darum ein eigener Körper, der gekippt wird.
  t(haut([[-0.1, 0.125, 0.21], [0.25, 0.1, 0.165], [0.52, 0.078, 0.115], [0.66, 0.06, 0.08]], 10), f, 'fell', undefined, [x, 1.22, z + 0.5], [0.62, 0, 0]);
  t(haut([[-0.12, 0.055, 0.07], [0, 0.092, 0.115], [0.2, 0.068, 0.085, 0, -0.012], [0.36, 0.052, 0.06, 0, -0.02], [0.44, 0.035, 0.038, 0, -0.025]], 10, 'z'), f, 'fell', undefined, [x, 1.76, z + 0.88], [0.62, 0, 0]);
  for (const s of [-1, 1]) { t(new THREE.ConeGeometry(0.03, 0.12, 5), f, 'fell', undefined, [x + s * 0.045, 1.9, z + 0.83], [-0.1, 0, -s * 0.15]); t(new THREE.SphereGeometry(0.018, 6, 4), '#17110d', 'glatt', undefined, [x + s * 0.082, 1.76, z + 0.93]); }
  t(haut([[-0.02, 0.03, 0.05], [0.3, 0.035, 0.075], [0.62, 0.03, 0.06], [0.74, 0.02, 0.03]], 7), m, 'fell', undefined, [x, 1.4, z + 0.42], [0.62, 0, 0]);
  t(haut([[0, 0.035, 0.035], [-0.2, 0.06, 0.055, 0, -0.06], [-0.55, 0.055, 0.05, 0, -0.1], [-0.78, 0.015, 0.015, 0, -0.08]], 8), m, 'fell', undefined, [x, 1.28, z - 0.69]);
  for (const [i, [bx, bz]] of ([[-0.13, 0.42], [0.13, -0.46], [0.13, 0.42], [-0.13, -0.46]] as const).entries()) {
    const hinten = bz < 0;
    const g: Gelenk = { y: 1.02, z: z + bz, knie: 0.5, weite: 0.36, beugt: 0.75, takt: 3.1, versatz: i * H };
    t(haut([[1.08, hinten ? 0.1 : 0.085, hinten ? 0.17 : 0.12], [0.8, 0.075, hinten ? 0.11 : 0.085], [0.54, 0.048, 0.056], [0.48, 0.05, 0.058], [0.22, 0.034, 0.04], [0.12, 0.045, 0.052, 0, 0.01]], 8), f, 'fell', g, [x + bx, 0, z + bz]);
    t(haut([[0.13, 0.044, 0.052, 0, 0.012], [0, 0.058, 0.07, 0, 0.022]], 8), '#2a2019', 'glatt', g, [x + bx, 0, z + bz]);
  }
  if (!geschirr) return;
  const ring = new THREE.TorusGeometry(0.235, 0.035, 6, 14); ring.scale(0.86, 1.15, 1); t(ring, '#3a2519', 'fell', undefined, [x, 1.2, z + 0.5], [-0.35, 0, 0]);
  for (const s of [-1, 1]) t(new THREE.CylinderGeometry(0.022, 0.026, 1.9, 5), HOLZ, 'holz', undefined, [x + s * 0.3, 0.98, z - 0.35], [H - 0.04, 0, 0]);
  const gurt = new THREE.TorusGeometry(0.27, 0.014, 4, 14); gurt.scale(0.88, 1.03, 2.4); t(gurt, '#3a2519', 'fell', undefined, [x, 1.09, z + 0.12]);
}

/** Jemand sitzt: Oberkörper, Kopf und Hut, die Beine nach vorn. */
function fahrer(b: Bauer, e: Epoche, ph: Phase, x: number, y: number, z: number, hut: string, gr = 0.92) {
  const f = (k: string) => (ph === null ? k : k === HAUT ? '#e2ad86' : k === HAAR ? '#4a3020' : '#4f7f9f');
  const h = (q: Schnitt[], k: string, s: Stoff = 'stoff', n = 9) => { const g = haut(q, n); g.scale(gr, gr, gr); b.rein(g, k, s, [x, y, z]); };
  h([[0, 0.17, 0.13], [0.2, 0.15, 0.115], [0.42, 0.19, 0.12], [0.54, 0.16, 0.095], [0.6, 0.05, 0.05]], f(EIGEN));
  for (const s of [-1, 1]) {
    const bein = haut([[-0.02, 0.085, 0.085], [0.36, 0.07, 0.07]], 7, 'z'); bein.scale(gr, gr, gr); b.rein(bein, '#4a4038', 'stoff', [x + s * 0.09 * gr, y + 0.06, z]);
    const arm = haut([[0, 0.055, 0.055], [0.5, 0.04, 0.04]], 7, 'z'); arm.scale(gr, gr, gr); b.rein(arm, f(EIGEN), 'stoff', [x + s * 0.2 * gr, y + 0.47 * gr, z], [0.62, -s * 0.25, 0]);
  }
  h([[0.58, 0.045, 0.045], [0.66, 0.07, 0.085, 0, 0.012], [0.76, 0.1, 0.112], [0.87, 0.095, 0.108], [0.94, 0.03, 0.03]], f(HAUT), 'glatt', 10);
  h([[0.72, 0.105, 0.07, 0, -0.045], [0.88, 0.102, 0.112, 0, -0.012], [0.96, 0.04, 0.045, 0, -0.01]], f(HAAR), 'fell');
  if (e < 3) { const g = new THREE.CylinderGeometry(0.2, 0.21, 0.014, 14); g.scale(gr, gr, gr); b.rein(g, hut, 'stoff', [x, y + 0.88 * gr, z]); h([[0.88, 0.115, 0.12], [e === 2 ? 1.04 : 1, 0.1, 0.105], [e === 2 ? 1.05 : 1.01, 0.03, 0.03]], hut); }
}
/** Dunkler Bogen über dem Rad. */
const kotfluegel = (b: Bauer, x: number, y: number, z: number, r: number, f: string, breit = 0.17) => { if (istGrob()) return; const g = new THREE.TorusGeometry(r, 0.02, 4, 12, Math.PI); g.scale(1, 1, breit / 0.04); b.rein(g, f, 'lack', [x, y, z], [0, H, 0]); };
const lampen = (b: Bauer, x: number, y: number, z: number, f: string, r = 0.06) => { for (const s of [-1, 1]) b.rein(new THREE.SphereGeometry(r, 8, 6), f, 'leuchte', [x * s, y, z], [0, 0, 0], [1, 0.8, 0.5]); };

/** Der Karren jedes Betriebs. Die Ladung ist ein eigenes Netz (`ladung`), weil er oft leer heimfährt. */
export function karren(b: Bauer, e: Epoche, ph: Phase) {
  if (e === 0) {
    const schiebt = (s: number): Gelenk => ({ y: 1.4, knie: 1.14, ruhe: -0.42, beugt: -0.55, versatz: s });
    mensch(b, 0, 2, ph, { arme: [schiebt(0), schiebt(1)] });
    b.kasten(0, 0.62, 1.42, 0.92, 0.07, 1.3, HOLZ, 'holz');
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) b.kasten(s * 0.47, 0.76 + i * 0.16, 1.42, 0.045, 0.13, 1.32, i ? HOLZ : '#93683f', 'holz');
    for (const s of [-1, 1]) { for (const z of [0.82, 1.42, 2.02]) b.kasten(s * 0.5, 0.8, z, 0.05, 0.42, 0.06, DUNKEL, 'holz'); b.rolle(0.024, 0.028, 1.1, DUNKEL, 'holz', [s * 0.33, 0.76, 0.42], [H - 0.16, 0, 0], 6); rad(b, ph, s * 0.6, 1.5, 0.44, 'holz'); }
    b.kasten(0, 0.84, 2.06, 0.92, 0.3, 0.05, HOLZ, 'holz'); b.rolle(0.03, 0.03, 1.2, DUNKEL, 'holz', [0, 0.44, 1.5], [0, 0, H], 6);
    return;
  }
  if (e === 1) {
    pferd(b, ph, 0, 1.75);
    b.kasten(0, 0.78, -0.3, 1, 0.08, 2.1, HOLZ, 'holz'); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.kasten(s * 0.54, 0.95 + i * 0.17, -0.3, 0.045, 0.14, 2.12, i ? EIGEN : ton(HOLZ, 0.85), i ? 'lack' : 'holz');
    for (const s of [-1, 1]) for (const z of [-1.3, -0.3, 0.7]) b.kasten(s * 0.57, 0.98, z, 0.05, 0.46, 0.06, DUNKEL, 'holz');
    b.kasten(0, 1.2, 0.62, 1.05, 0.07, 0.36, DUNKEL, 'holz'); fahrer(b, 1, ph, 0, 1.24, 0.6, '#2b2522');
    for (const [z, r] of [[-0.95, 0.46], [0.5, 0.36]] as const) { b.rolle(0.035, 0.035, 1.3, DUNKEL, 'holz', [0, r, z], [0, 0, H], 6); for (const s of [-1, 1]) rad(b, ph, s * 0.68, z, r, 'holz'); }
    return;
  }
  if (e === 2) {
    b.kasten(0, 0.5, 0.1, 0.5, 0.12, 2.9, '#2b2f31', 'glatt');
    b.rein(haut([[0.92, 0.34, 0.27, 0, 0.8], [1.3, 0.31, 0.25, 0, 0.79], [1.62, 0.28, 0.23, 0, 0.77]], 14, 'z', 4), EIGEN, 'lack'); b.kasten(0, 0.78, 1.64, 0.5, 0.42, 0.05, '#d9b45a', 'lack'); for (let i = 0; i < 6; i++) b.kasten(-0.19 + i * 0.076, 0.78, 1.67, 0.025, 0.36, 0.02, '#4c4640', 'glatt');
    b.rein(haut([[0.12, 0.52, 0.4, 0, 0.95], [0.86, 0.5, 0.36, 0, 0.93], [0.95, 0.4, 0.28, 0, 0.85]], 14, 'z', 5), EIGEN, 'lack'); b.kasten(0, 0.98, 0.42, 1.09, 0.36, 0.5, '#2a2320', 'stoff');
    fahrer(b, 2, ph, -0.2, 0.98, 0.42, '#5a4836', 0.82); b.kasten(0, 1.62, 0.95, 0.9, 0.42, 0.02, '#a9ccd6', 'glas'); b.rein(haut([[0, 0.56, 0.03, 0, 1.98], [0.55, 0.58, 0.05, 0, 2], [1.08, 0.56, 0.03, 0, 1.97]], 12, 'z', 4), '#2a2623', 'stoff'); for (const s of [-1, 1]) for (const z of [0.1, 0.95]) b.rolle(0.018, 0.018, 0.85, '#d9b45a', 'lack', [s * 0.48, 1.55, z], [0, 0, 0], 5);
    b.kasten(0, 0.7, -0.78, 1.12, 0.08, 1.7, HOLZ, 'holz'); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.kasten(s * 0.55, 0.82 + i * 0.13, -0.78, 0.04, 0.1, 1.7, i % 2 ? HOLZ : '#93683f', 'holz'); for (const z of [-1.55, -0.78, 0]) b.kasten(s * 0.58, 0.95, z, 0.04, 0.5, 0.06, DUNKEL, 'holz'); }
    lampen(b, 0.36, 0.95, 1.6, '#ffe2a0', 0.09);
    for (const z of [-0.95, 1.18]) for (const s of [-1, 1]) { rad(b, ph, s * 0.54, z, 0.38, 'draht'); kotfluegel(b, s * 0.56, 0.4, z, 0.45, '#24282a'); }
    return;
  }
  if (e === 3) {
    // Kastenwagen: eine glatte Haut von der Motorhaube bis zum Heck.
    b.rein(haut([[-1.42, 0.5, 0.62, 0, 1.02], [-1.36, 0.54, 0.68, 0, 1.02], [0.35, 0.54, 0.68, 0, 1.02], [0.72, 0.53, 0.6, 0, 0.95], [1.12, 0.51, 0.34, 0, 0.68], [1.44, 0.47, 0.26, 0, 0.6], [1.52, 0.4, 0.16, 0, 0.56]], 18, 'z', 5), '#eef1f1', 'lack', [0, -0.02, 0]);
    b.rein(haut([[0.62, 0.45, 0.2, 0, 1.36], [0.9, 0.44, 0.16, 0, 1.18], [1.14, 0.42, 0.05, 0, 1.03]], 12, 'z', 5), SCHEIBE, 'glas'); for (const s of [-1, 1]) { b.rein(haut([[0.02, 0.012, 0.15, 0, 1.33], [0.5, 0.012, 0.15, 0, 1.33], [0.74, 0.012, 0.07, 0, 1.25]], 8, 'z', 4), SCHEIBE, 'glas', [s * 0.54, 0, 0]); b.kasten(s * 0.545, 0.78, -0.55, 0.012, 0.3, 1.45, EIGEN, 'lack'); b.kasten(s * 0.6, 1.18, 0.78, 0.09, 0.15, 0.06, '#2b3236', 'lack'); b.kasten(s * 0.545, 1, -0.1, 0.014, 1, 0.014, '#a9b2b5', 'glatt'); b.kasten(s * 0.5, 0.86, -1.44, 0.05, 0.3, 0.02, '#ff5a3c', 'leuchte'); }
    b.kasten(0, 0.47, 1.5, 0.84, 0.09, 0.08, '#2b3236', 'glatt'); b.kasten(0, 1, -1.43, 0.014, 1.1, 0.02, '#a9b2b5', 'glatt'); b.kasten(0, 0.42, -1.46, 1, 0.1, 0.06, '#2b3236', 'glatt'); lampen(b, 0.36, 0.68, 1.45, '#fff3cf', 0.075);
    for (const z of [-0.92, 0.98]) for (const s of [-1, 1]) { rad(b, ph, s * 0.47, z, 0.29, 'reifen', 0.17); kotfluegel(b, s * 0.5, 0.3, z, 0.33, '#22272a', 0.1); }
    return;
  }
  b.rein(haut([[-1.4, 0.34, 0.3, 0, 0.95], [-1.25, 0.52, 0.48, 0, 0.95], [0.4, 0.55, 0.52, 0, 0.95], [1, 0.48, 0.4, 0, 0.85], [1.42, 0.2, 0.14, 0, 0.7]], 18, 'z', 3), '#f4f7f7', 'lack'); b.rein(haut([[0.45, 0.46, 0.36, 0, 1.12], [0.95, 0.42, 0.28, 0, 1.02], [1.3, 0.26, 0.12, 0, 0.86]], 14, 'z', 3), '#4fb4c8', 'glas');
  for (const s of [-1, 1]) { b.kasten(s * 0.545, 0.92, -0.45, 0.02, 0.5, 1.2, EIGEN, 'lack'); b.rein(haut([[-1.2, 0.05, 0.02], [0, 0.09, 0.03], [1, 0.05, 0.02]], 8, 'z'), LICHT, 'leuchte', [s * 0.36, 0.36, 0]); }
  b.kasten(0, 0.42, -0.1, 0.8, 0.06, 2, '#33424b', 'lack'); lampen(b, 0.22, 0.75, 1.32, '#eafcff', 0.06);
}

/** Was sonst auf den Straßen fährt. `v` sind zwei Bauarten. */
export function gefaehrt(b: Bauer, e: Epoche, v: 0 | 1, ph: Phase) {
  if (e < 2) {
    // Kutsche: bauchiger Kasten zwischen großen Hinterrädern, Kutscher auf dem Bock.
    pferd(b, ph, 0, 1.75, v ? '#3b2a20' : '#b9a892');
    b.rein(haut([[-0.92, 0.3, 0.32, 0, 1.24], [-0.8, 0.45, 0.46, 0, 1.22], [-0.2, 0.5, 0.52, 0, 1.18], [0.24, 0.45, 0.46, 0, 1.22], [0.34, 0.32, 0.34, 0, 1.24]], 16, 'z', 4), EIGEN, 'lack');
    b.rein(haut([[-0.98, 0.4, 0.05, 0, 1.7], [-0.3, 0.53, 0.09, 0, 1.73], [0.4, 0.42, 0.05, 0, 1.7]], 14, 'z', 4), '#2b2522', 'fell');
    for (const s of [-1, 1]) { b.kasten(s * 0.47, 1.4, -0.28, 0.06, 0.36, 0.4, '#ffe2a0', 'fensterlicht'); b.kasten(s * 0.49, 1.17, -0.28, 0.03, 0.9, 0.5, '#e2ad3b', 'lack'); b.kasten(s * 0.495, 1, -0.28, 0.035, 0.4, 0.44, EIGEN, 'lack'); b.rein(new THREE.CylinderGeometry(0.045, 0.03, 0.14, 6), '#ffd98a', 'leuchte', [s * 0.5, 1.5, 0.34]); }
    b.kasten(0, 0.62, -0.1, 0.16, 0.1, 2.1, DUNKEL, 'holz'); b.kasten(0, 1.08, 0.66, 0.8, 0.07, 0.36, '#7a2f34', 'stoff'); b.kasten(0, 0.82, 0.92, 0.76, 0.06, 0.4, DUNKEL, 'holz', 0, -0.35); fahrer(b, 1, ph, 0, 1.12, 0.62, '#2b2522');
    for (const [z, r] of [[-0.8, 0.52], [0.68, 0.36]] as const) { b.rolle(0.03, 0.03, 1.1, DUNKEL, 'holz', [0, r, z], [0, 0, H], 6); for (const s of [-1, 1]) rad(b, ph, s * 0.6, z, r, 'holz'); }
    return;
  }
  if (e === 2) {
    // Oldtimer: lange Haube, geschwungene Kotflügel, Trittbrett. Einmal offen, einmal mit Verdeck.
    b.rein(haut([[-1.06, 0.3, 0.24, 0, 0.74], [-0.95, 0.4, 0.31, 0, 0.77], [-0.2, 0.44, 0.31, 0, 0.77], [0.22, 0.38, 0.29, 0, 0.77], [0.32, 0.27, 0.24, 0, 0.76], [0.95, 0.23, 0.21, 0, 0.74]], 16, 'z', 4), EIGEN, 'lack');
    b.kasten(0, 0.75, 0.97, 0.4, 0.42, 0.05, '#d9b45a', 'lack'); for (let i = 0; i < 5; i++) b.kasten(-0.14 + i * 0.07, 0.75, 1, 0.022, 0.35, 0.015, '#4c4640', 'glatt'); b.rein(new THREE.ConeGeometry(0.02, 0.09, 6), '#d9b45a', 'lack', [0, 1, 0.97]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.kasten(s * 0.262, 0.78, 0.45 + i * 0.1, 0.012, 0.2, 0.025, '#1f1d1c', 'glatt');
    lampen(b, 0.31, 0.86, 0.95, '#ffe2a0', 0.085); b.kasten(0, 1.2, 0.27, 0.74, 0.34, 0.015, '#a9ccd6', 'glas', 0, -0.12);
    fahrer(b, 2, ph, -0.18, v ? 0.72 : 0.86, -0.12, '#3a3230', v ? 0.74 : 0.8);
    if (v) { b.rein(haut([[-0.98, 0.34, 0.2, 0, 1.18], [-0.86, 0.42, 0.34, 0, 1.26], [0.12, 0.43, 0.34, 0, 1.27], [0.26, 0.42, 0.24, 0, 1.32]], 14, 'z', 5), '#2a2623', 'stoff'); for (const s of [-1, 1]) for (const z of [-0.6, -0.12]) b.kasten(s * 0.43, 1.3, z, 0.02, 0.26, 0.34, '#8fb4c0', 'glas'); }
    else { b.kasten(0, 0.98, -0.62, 0.72, 0.3, 0.16, '#6a3a28', 'fell', 0, -0.2); b.rein(haut([[-1.1, 0.4, 0.06, 0, 1.08], [-0.92, 0.43, 0.1, 0, 1.12], [-0.76, 0.41, 0.05, 0, 1.1]], 12, 'z', 4), '#2a2623', 'stoff'); }
    for (const s of [-1, 1]) { b.kasten(s * 0.5, 0.42, 0, 0.2, 0.04, 0.9, '#24282a', 'lack'); for (const z of [-0.72, 0.72]) { rad(b, ph, s * 0.5, z, 0.34, 'draht'); kotfluegel(b, s * 0.52, 0.36, z, 0.42, '#24282a', 0.19); } }
    return;
  }
  if (e === 3) {
    // Zwei Wagen von heute: v = 0 der Kleine mit steilem Heck, v = 1 die Limousine.
    const l = v ? 1.16 : 1;
    const unten: Schnitt[] = [[-1.04 * l, 0.36, 0.14, 0, 0.5], [-0.98 * l, 0.42, 0.22, 0, 0.51], [-0.5 * l, 0.455, 0.235, 0, 0.51], [0.3, 0.455, 0.23, 0, 0.5], [0.72 * l, 0.44, 0.185, 0, 0.47], [0.98 * l, 0.4, 0.14, 0, 0.44], [1.06 * l, 0.32, 0.09, 0, 0.42]];
    b.rein(haut(unten, 18, 'z', 4.5), EIGEN, 'lack');
    const glas: Schnitt[] = v ? [[-0.86, 0.33, 0.04, 0, 0.72], [-0.52, 0.375, 0.19, 0, 0.85], [0.08, 0.375, 0.2, 0, 0.86], [0.56, 0.35, 0.04, 0, 0.7]] : [[-0.92, 0.34, 0.07, 0, 0.74], [-0.78, 0.375, 0.2, 0, 0.87], [0.1, 0.375, 0.21, 0, 0.87], [0.55, 0.35, 0.04, 0, 0.7]];
    b.rein(haut(glas, 14, 'z', 4.5), SCHEIBE, 'glas'); const [z0, z1] = v ? [-0.5, 0.1] : [-0.8, 0.12]; b.rein(haut([[z0 - 0.04, 0.34, 0.008, 0, 1.045], [z0 + 0.1, 0.365, 0.018, 0, 1.065], [z1 - 0.05, 0.365, 0.018, 0, 1.07], [z1 + 0.08, 0.34, 0.008, 0, 1.05]], 12, 'z', 5), EIGEN, 'lack');
    for (const s of [-1, 1]) { for (const [z, k] of [[z0 - 0.02, 0.24], [-0.2, 0.05], [0.3, -0.72]] as const) b.kasten(s * 0.367, 0.87, z, 0.03, 0.38, 0.045, EIGEN, 'lack', 0, k); b.kasten(s * 0.44, 0.76, 0.34, 0.1, 0.07, 0.05, EIGEN, 'lack'); b.kasten(s * 0.458, 0.52, -0.2, 0.008, 0.36, 0.012, '#1f2426', 'glatt'); b.kasten(s * 0.462, 0.62, -0.32, 0.012, 0.025, 0.1, CHROM, 'lack'); b.kasten(s * 0.44, 0.31, 0, 0.05, 0.07, 1.1, '#22272a', 'glatt'); b.kasten(s * 0.34, 0.57, -1.03 * l, 0.15, 0.08, 0.03, '#ff4a30', 'leuchte'); b.rein(haut([[0.86 * l, 0.02, 0.03], [1.02 * l, 0.06, 0.035]], 7, 'z', 3), '#fff6da', 'leuchte', [s * 0.3, 0.51, 0]); }
    b.kasten(0, 0.4, 1.04 * l, 0.42, 0.1, 0.05, '#1f2426', 'glatt'); b.kasten(0, 0.5, -1.045 * l, 0.26, 0.07, 0.02, '#f2f3ee', 'glatt'); b.kasten(0, 0.36, 1.07 * l, 0.22, 0.05, 0.015, '#f2f3ee', 'glatt');
    for (const s of [-1, 1]) for (const z of [-0.64 * l, 0.66 * l]) { rad(b, ph, s * 0.4, z, 0.215, 'reifen', 0.13); kotfluegel(b, s * 0.425, 0.23, z, 0.255, '#191c1e', 0.08); }
    if (v) return;
    for (const s of [-1, 1]) b.kasten(s * 0.3, 1.11, -0.35, 0.025, 0.025, 0.7, CHROM, 'lack'); return;
  }
  b.rein(haut([[-1.05, 0.12, 0.08, 0, 0.72], [-0.7, 0.4, 0.24, 0, 0.68], [0.1, 0.46, 0.27, 0, 0.64], [0.75, 0.36, 0.18, 0, 0.58], [1.12, 0.1, 0.05, 0, 0.5]], 18, 'z', 2.6), EIGEN, 'lack'); b.rein(haut([[-0.62, 0.2, 0.06, 0, 0.9], [-0.25, 0.33, 0.22, 0, 0.9], [0.25, 0.32, 0.22, 0, 0.86], [0.72, 0.16, 0.06, 0, 0.72]], 16, 'z', 2.4), '#4fb4c8', 'glas');
  for (const s of [-1, 1]) { b.rein(haut([[-0.8, 0.1, 0.03], [-0.5, 0.13, 0.05], [0.5, 0.13, 0.05], [0.8, 0.1, 0.03]], 10, 'z'), '#33424b', 'lack', [s * 0.42, 0.42, 0]); b.rein(haut([[-0.7, 0.07, 0.015], [0.7, 0.07, 0.015]], 8, 'z'), LICHT, 'leuchte', [s * 0.42, 0.365, 0]); if (v) b.rein(haut([[-1.1, 0.015, 0.1, 0, 0.14], [-0.75, 0.02, 0.16]], 7, 'z'), EIGEN, 'lack', [s * 0.36, 0.86, 0]); }
  b.kasten(0, 0.62, -1.02, 0.5, 0.04, 0.05, '#ff6a8a', 'leuchte'); lampen(b, 0.18, 0.56, 1.02, '#eafcff', 0.05);
}

/** Was auf dem Karren liegt, passend zu dessen Ladefläche. Ab 1900 sitzt das meiste im geschlossenen Kasten. */
export function ladung(b: Bauer, e: Epoche) {
  const kiste = (x: number, y: number, z: number, g: number, f = '#b98a57', d = 0.1) => { b.kasten(x, y + g / 2, z, g, g, g, f, 'holz', d); for (const s of [-1, 1]) { b.kasten(x, y + g / 2 + s * g * 0.42, z, g * 1.04, g * 0.1, g * 1.04, ton(f, 0.72), 'holz', d); } };
  const sack = (x: number, y: number, z: number, d = 0) => { b.rein(haut([[0, 0.14, 0.12], [0.1, 0.18, 0.15], [0.26, 0.15, 0.13], [0.33, 0.05, 0.05], [0.38, 0.08, 0.07]], 9), '#d3c094', 'stoff', [x, y, z], [0, d, 0.06], [1, 1, 1], '#a3906a'); };
  if (e === 0) { kiste(-0.2, 0.66, 1.15, 0.4); kiste(0.22, 0.66, 1.12, 0.34, '#c79a62', -0.1); sack(-0.18, 0.66, 1.72); sack(0.2, 0.66, 1.7, 1); sack(0.02, 0.92, 1.66, 2); return; }
  if (e === 1) { b.rolle(0.24, 0.24, 0.52, '#8a5a34', 'holz', [-0.2, 1.08, -0.95], [0, 0, 0], 12); b.rolle(0.25, 0.25, 0.05, '#4c4640', 'glatt', [-0.2, 1.2, -0.95], [0, 0, 0], 12); kiste(0.24, 0.82, -0.9, 0.42); sack(-0.25, 0.82, -0.35); sack(0.18, 0.82, -0.3, 1); sack(-0.05, 1.06, -0.38, 2); sack(0.28, 0.82, 0.08, 1.4); pflanzen(b, 'strauch', -0.22, 0.86, 0.08, 0.3, 0.45); return; }
  if (e === 2) { kiste(-0.24, 0.74, -1.25, 0.44); kiste(0.24, 0.74, -1.22, 0.42, '#c79a62', -0.08); kiste(0.02, 1.17, -1.25, 0.36, '#a87b4f', 0.2); for (const [x, z] of [[-0.24, -0.6], [0.2, -0.62]] as const) { b.rolle(0.2, 0.2, 0.46, '#7a4a2c', 'holz', [x, 0.97, z], [0, 0, 0], 12); b.rolle(0.21, 0.21, 0.05, '#4c4640', 'glatt', [x, 1.05, z], [0, 0, 0], 12); } sack(0, 0.74, -0.14, 0.6); return; }
  // Heute und morgen fährt oben etwas mit, sonst sähe man keinen Unterschied zwischen vollem und leerem Wagen.
  const [y, f, a] = e === 3 ? [1.69, '#c9925a', 'holz' as Stoff] : [1.44, '#8ff0ea', 'leuchte' as Stoff];
  for (const [x, z, g] of [[-0.2, -0.9, 0.3], [0.2, -0.85, 0.26], [0, -0.42, 0.32]] as const) { b.kasten(x, y + g / 2, z, g, g, g, f, a, x); if (e === 3) b.kasten(x, y + g / 2, z, g * 1.02, g * 1.02, 0.05, '#e8dcc0', 'glatt', x); }
}

/** Was den Acker bestellt: Pferd mit Pflug, Dampftraktor, Traktor, Feldrobotter. */
export function pflug(b: Bauer, e: Epoche, ph: Phase) {
  if (e < 2) {
    pferd(b, ph, 0, 1.2, '#8a5a34');
    b.rolle(0.045, 0.05, 1.5, DUNKEL, 'holz', [0, 0.5, -0.45], [H + 0.08, 0, 0], 6); for (const s of [-1, 1]) b.rolle(0.022, 0.03, 0.98, HOLZ, 'holz', [s * 0.14, 0.73, -1.38], [-0.94, 0, s * 0.16], 5); b.rein(haut([[-0.3, 0.1, 0.13, 0.06, 0.16], [0.1, 0.06, 0.12, 0, 0.12], [0.34, 0.01, 0.02, 0, 0.03]], 7, 'z', 3), '#8d979c', 'lack', [0, 0, -0.9]);
    const g = (s: number): Gelenk => ({ y: 1.4, knie: 1.14, ruhe: -0.45, beugt: -0.6, versatz: s });
    mensch(b, e, 2, ph, { arme: [g(0), g(1)], z: -2.15 });
    return;
  }
  const r3 = (x: number, z: number, r: number, breit: number, f: string) => { rad(b, ph, x, z, r, 'reifen', breit); if (ph === null && !istGrob()) for (let i = 0; i < 14; i++) { const w = (i / 14) * Math.PI * 2; teil(b, ph, { y: r, z, rad: r }, new THREE.BoxGeometry(breit * 0.94, 0.05, 0.07), REIFEN, 'glatt', [x, r + Math.cos(w) * r, z + Math.sin(w) * r], [w, 0, 0]); } b.rolle(r * 0.5, r * 0.5, breit + 0.03, f, 'lack', [x, r, z], [0, 0, H], 12); };
  if (e === 2) {
    b.rolle(0.32, 0.32, 1.7, '#2f3a35', 'lack', [0, 1.05, 0.3], [H, 0, 0], 18); for (const z of [-0.3, 0.35, 1]) b.rolle(0.335, 0.335, 0.05, '#c9a24a', 'lack', [0, 1.05, z], [H, 0, 0], 18); b.rein(haut([[1.2, 0.12, 0.12], [1.95, 0.1, 0.1], [2.05, 0.17, 0.17], [2.12, 0.15, 0.15]], 12), '#1f2422', 'glatt', [0, 0, 0.98]); b.kasten(0, 0.95, -0.75, 0.8, 0.12, 0.7, '#7a2f34', 'lack'); fahrer(b, 2, ph, 0, 1.02, -0.72, '#5a4836', 0.86); b.kasten(0, 2.12, -0.4, 1.1, 0.06, 1.5, '#7a2f34', 'lack'); for (const s of [-1, 1]) for (const z of [-1.05, 0.25]) b.rolle(0.02, 0.02, 1.1, '#2f3a35', 'lack', [s * 0.48, 1.56, z], [0, 0, 0], 5);
    for (const s of [-1, 1]) { r3(s * 0.62, -0.45, 0.68, 0.26, '#a8402a'); r3(s * 0.5, 1, 0.38, 0.18, '#a8402a'); }
  } else if (e === 3) {
    b.rein(haut([[0, 0.26, 0.26, 0, 0.92], [0.3, 0.27, 0.28, 0, 0.94], [1.05, 0.23, 0.24, 0, 0.92], [1.2, 0.18, 0.18, 0, 0.9]], 14, 'z', 4.5), '#3f8f46', 'lack'); b.kasten(0, 0.9, 1.21, 0.3, 0.3, 0.03, '#1f2426', 'glatt'); lampen(b, 0.13, 1.03, 1.2, '#fff3cf', 0.05); b.kasten(0, 1.35, -0.32, 0.72, 0.72, 0.72, SCHEIBE, 'glas'); b.rein(haut([[-0.75, 0.4, 0.03, 0, 1.76], [-0.32, 0.43, 0.06, 0, 1.78], [0.12, 0.4, 0.03, 0, 1.76]], 12, 'z', 5), '#3f8f46', 'lack'); for (const s of [-1, 1]) for (const z of [-0.68, 0.04]) b.kasten(s * 0.36, 1.36, z, 0.05, 0.78, 0.05, '#3f8f46', 'lack'); b.kasten(0, 0.72, -0.35, 0.7, 0.4, 0.8, '#3f8f46', 'lack'); b.rolle(0.03, 0.03, 0.55, '#2b3236', 'glatt', [0.2, 1.35, 0.75], [0, 0, 0], 6);
    for (const s of [-1, 1]) { r3(s * 0.54, -0.42, 0.56, 0.26, '#f2c83c'); r3(s * 0.46, 0.85, 0.34, 0.2, '#f2c83c'); }
    b.kasten(0, 0.42, -1.35, 1.5, 0.07, 0.1, '#c2452f', 'lack'); b.kasten(0, 0.5, -1.05, 0.1, 0.08, 0.6, '#2b3236', 'glatt'); for (let i = 0; i < 5; i++) b.rein(haut([[-0.12, 0.05, 0.12, 0, 0.2], [0.14, 0.01, 0.02, 0, 0.04]], 6, 'z', 3), '#a9b2b5', 'lack', [-0.6 + i * 0.3, 0, -1.35]);
  } else {
    b.rein(haut([[-0.55, 0.3, 0.1, 0, 1], [-0.2, 0.55, 0.2, 0, 1], [0.35, 0.5, 0.18, 0, 0.98], [0.62, 0.2, 0.08, 0, 0.95]], 16, 'z', 3), '#f4f7f7', 'lack'); b.rein(new THREE.SphereGeometry(0.16, 12, 8), LICHT, 'leuchte', [0, 1, 0.52], [0, 0, 0], [1.6, 0.6, 0.5]);
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { b.kasten(s * 0.6, 1.02, z * 0.7, 0.5, 0.05, 0.09, '#dfe7e8', 'lack', s * z > 0 ? -0.6 : 0.6); const g = new THREE.TorusGeometry(0.3, 0.035, 6, 18); b.rein(g, '#f4f7f7', 'lack', [s * 0.85, 1.05, z], [H, 0, 0]); b.rolle(0.27, 0.27, 0.015, LICHT, 'leuchte', [s * 0.85, 1.05, z], [0, 0, 0], 14); }
    for (let i = 0; i < 5; i++) b.rolle(0.012, 0.03, 0.6, '#c9f7f4', 'glas', [-0.4 + i * 0.2, 0.55, -0.05], [0, 0, 0], 5);
  }
}
