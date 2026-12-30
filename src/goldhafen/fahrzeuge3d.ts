import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { bewegt, EIGEN, HAAR, HAUT, haut, istGrob, teil, type Gelenk, type Phase, type Schnitt } from './gelenk3d';
import { mensch } from './leute3d';
import { pflanzen } from './gruen3d';
import { strich } from './schiffe3d';
import type { Epoche } from './waren';

/** Was auf Straßen und Feldern fährt, je Zeitalter: Handkarren, Pferdewagen, Kutsche, Oldtimer, Lieferwagen, Schwebewagen. Vorn ist +z. */
const H = Math.PI / 2;
const [HOLZ, DUNKEL, REIFEN, CHROM, LICHT, SCHEIBE] = ['#a87b4f', '#5d3c26', '#191b1d', '#c9d0d3', '#5fe6e0', '#2c3d48'];
type V = [number, number, number];

/** Rad um (x, r, z). Rollt mit dem Weg, darum braucht es Speichen: Ohne sie sähe man die Drehung nicht. */
function rad(b: Bauer, ph: Phase, x: number, z: number, r: number, art: 'scheibe' | 'holz' | 'draht' | 'reifen', breit = 0.1) {
  const g: Gelenk = { y: r, z, rad: r };
  const t = (geo: THREE.BufferGeometry, f: string, s: Stoff, p: V = [x, r, z], d: V = [0, 0, 0]) => teil(b, null, ph === null ? g : undefined, geo, f, s, p, d);
  const ring = (rr: number, dick: number, f: string, s: Stoff, ecken: number, platt = 1) => { const q = new THREE.TorusGeometry(rr, dick, 6, ecken); q.scale(1, 1, platt); t(q, f, s, [x, r, z], [0, H, 0]); };
  if (art === 'scheibe') {
    // Die ersten Räder waren aus Bohlen: volle Scheiben, mit Leisten zusammengehalten.
    t(new THREE.CylinderGeometry(r, r, 0.1, istGrob() ? 10 : 20), '#9a7248', 'holz', undefined, [0, 0, H]); if (istGrob()) return; for (const s of [-1, 1]) { for (const o of [-0.4, 0.4]) t(new THREE.BoxGeometry(0.03, 0.09, r * 1.5), '#6b4a30', 'holz', [x + s * 0.06, r + o * r, z], [0, 0, 0]); for (const o of [-0.33, 0.33]) t(new THREE.BoxGeometry(0.012, r * 1.8, 0.015), '#4a3422', 'holz', [x + s * 0.052, r, z + o * r]); } t(new THREE.CylinderGeometry(0.09, 0.09, breit + 0.14, 9), DUNKEL, 'holz', undefined, [0, 0, H]); return;
  }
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

/** Ochse oder Esel. Beide ziehen, der Ochse langsam und stark, der Esel mit langen Ohren. */
export function zugtier(b: Bauer, ph: Phase, x: number, z: number, art: 'ochse' | 'esel', f = art === 'ochse' ? '#9a6a42' : '#8d8478') {
  const o = art === 'ochse'; const g0 = o ? 1 : 0.86; const m = ton(f, 0.5);
  const t = (geo: THREE.BufferGeometry, k: string, s: Stoff = 'fell', g?: Gelenk, p: V = [0, 0, 0], d: V = [0, 0, 0]) => { geo.scale(g0, g0, g0); teil(b, ph, g, geo, k, s, [x + p[0] * g0, p[1] * g0, z + p[2] * g0], d); };
  const b0 = o ? 1.16 : 0.88;
  t(haut([[-0.74, 0.06, 0.08, 0, 1.12], [-0.64, 0.22 * b0, 0.24 * b0, 0, 1.06], [-0.3, 0.26 * b0, 0.29 * b0, 0, 1], [0.1, 0.26 * b0, 0.3 * b0, 0, 0.99], [0.42, 0.24 * b0, 0.31 * b0, 0, 1.04], [0.62, 0.15, 0.2, 0, 1.12]], 12, 'z'), f, 'fell', undefined, [0, 0, 0], [0, 0, 0]);
  t(haut([[-0.14, 0.15 * b0, 0.2 * b0], [0.2, 0.11 * b0, 0.15 * b0], [0.42, 0.08, 0.11]], 10), f, 'fell', undefined, [0, 1.14, 0.52], [o ? 1.15 : 0.62, 0, 0]);
  const [ky, kz] = o ? [1.3, 0.98] : [1.62, 0.84]; t(haut([[-0.14, 0.09, 0.09], [0, 0.115 * b0, 0.12], [0.2, 0.085 * b0, 0.095, 0, -0.02], [0.36, 0.075 * b0, 0.075, 0, -0.03], [0.42, 0.045, 0.045, 0, -0.03]], 10, 'z'), f, 'fell', undefined, [0, ky, kz], [0.5, 0, 0]); t(haut([[0.32, 0.078 * b0, 0.078, 0, -0.03], [0.43, 0.05, 0.05, 0, -0.03]], 9, 'z'), o ? '#e2cfb0' : '#efe9dc', 'fell', undefined, [0, ky, kz], [0.5, 0, 0]);
  for (const s of [-1, 1]) { t(new THREE.SphereGeometry(0.019, 6, 4), '#17110d', 'glatt', undefined, [s * 0.098, ky + 0.02, kz + 0.08]); if (o) { t(new THREE.ConeGeometry(0.03, 0.12, 5), f, 'fell', undefined, [s * 0.16, ky + 0.06, kz - 0.06], [0, 0, -s * 1.7]); for (const [px, py, d, l, r] of [[0.13, 0.13, 1.15, 0.16, 0.034], [0.245, 0.21, 0.35, 0.18, 0.024]] as const) t(new THREE.CylinderGeometry(r * 0.6, r, l, 6), '#efe6d0', 'glatt', undefined, [s * px, ky + py, kz - 0.07], [0, 0, -s * d]); } else t(haut([[0, 0.022, 0.03], [0.14, 0.035, 0.03], [0.3, 0.006, 0.01]], 6), f, 'fell', undefined, [s * 0.055, ky + 0.09, kz - 0.08], [-0.2, 0, -s * 0.22]); }
  t(haut([[0, 0.022, 0.022], [-0.5, 0.016, 0.016, 0, -0.06]], 6), f, 'fell', undefined, [0, 1.1, -0.74]); t(haut([[0, 0.02, 0.02], [-0.1, 0.05, 0.05], [-0.2, 0.01, 0.01]], 6), m, 'fell', undefined, [0, 0.62, -0.8]);
  for (const [i, [bx, bz]] of ([[-0.15, 0.4], [0.15, -0.46], [0.15, 0.4], [-0.15, -0.46]] as const).entries()) { const h = bz < 0; const g: Gelenk = { y: 0.92 * g0, z: z + bz * g0, knie: 0.45 * g0, weite: 0.32, beugt: 0.65, takt: 3.3 / g0, versatz: i * H }; t(haut([[1, 0.1 * b0, (h ? 0.17 : 0.13) * b0], [0.72, 0.075 * b0, 0.09 * b0], [0.46, 0.052, 0.06], [0.2, 0.038, 0.045], [0.1, 0.05, 0.056]], 8), f, 'fell', g, [bx, 0, bz]); t(haut([[0.11, 0.052, 0.058], [0, 0.062, 0.072, 0, 0.015]], 8), '#2a2019', 'glatt', g, [bx, 0, bz]); }
}
/** Augen, Nase und Mund. Ohne sie starrt einen beim Heranzoomen eine Puppe an. */
const gesicht = (b: Bauer, x: number, y: number, z: number, g: number) => { for (const s of [-1, 1]) { b.rein(new THREE.SphereGeometry(0.017 * g, 6, 5), '#fbfaf6', 'glatt', [x + s * 0.041 * g, y + 0.03 * g, z - 0.008], [0, 0, 0], [1.15, 0.85, 0.6]); b.rein(new THREE.SphereGeometry(0.0105 * g, 5, 4), '#2a201b', 'glatt', [x + s * 0.041 * g, y + 0.029 * g, z + 0.003]); } b.rein(new THREE.ConeGeometry(0.018 * g, 0.05 * g, 5), '#c98f6c', 'glatt', [x, y, z + 0.008], [-0.35, 0, 0]); b.kasten(x, y - 0.055 * g, z - 0.004, 0.05 * g, 0.009, 0.01, '#a4574a', 'glatt'); };
/** Jemand sitzt: Oberkörper, Kopf und Hut, die Beine nach vorn. */
function fahrer(b: Bauer, e: Epoche, ph: Phase, x: number, y: number, z: number, hut: string, gr = 0.92, beine = true) {
  const f = (k: string) => (e === -2 && k === EIGEN) ? '#8a5a34' : (ph === null ? k : k === HAUT ? '#e2ad86' : k === HAAR ? '#4a3020' : '#4f7f9f');
  const h = (q: Schnitt[], k: string, s: Stoff = 'stoff', n = 9) => { const g = haut(q, n); g.scale(gr, gr, gr); b.rein(g, k, s, [x, y, z]); };
  h([[0, 0.17, 0.13], [0.2, 0.15, 0.115], [0.42, 0.19, 0.12], [0.54, 0.16, 0.095], [0.6, 0.05, 0.05]], f(EIGEN));
  for (const s of [-1, 1]) {
    if (beine) { const bein = haut([[-0.02, 0.085, 0.085], [0.36, 0.07, 0.07]], 7, 'z'); bein.scale(gr, gr, gr); b.rein(bein, e < 0 ? '#d8a07a' : '#4a4038', 'stoff', [x + s * 0.09 * gr, y + 0.06, z]); }
    const arm = haut([[0, 0.055, 0.055], [0.5, 0.04, 0.04]], 7, 'z'); arm.scale(gr, gr, gr); b.rein(arm, f(EIGEN), 'stoff', [x + s * 0.2 * gr, y + 0.47 * gr, z], [0.62, -s * 0.25, 0]);
  }
  h([[0.58, 0.045, 0.045], [0.66, 0.07, 0.085, 0, 0.012], [0.76, 0.1, 0.112], [0.87, 0.095, 0.108], [0.94, 0.03, 0.03]], f(HAUT), 'glatt', 10);
  if (!istGrob()) gesicht(b, x, y + 0.78 * gr, z + 0.108 * gr, gr);
  h([[0.72, 0.105, 0.07, 0, -0.045], [0.88, 0.102, 0.112, 0, -0.012], [0.96, 0.04, 0.045, 0, -0.01]], f(HAAR), 'fell');
  if (e >= 0 && e < 3) { const g = new THREE.CylinderGeometry(0.2, 0.21, 0.014, 14); g.scale(gr, gr, gr); b.rein(g, hut, 'stoff', [x, y + 0.88 * gr, z]); h([[0.88, 0.115, 0.12], [e === 2 ? 1.04 : 1, 0.1, 0.105], [e === 2 ? 1.05 : 1.01, 0.03, 0.03]], hut); }
}
/** Dunkler Bogen über dem Rad. */
const kotfluegel = (b: Bauer, x: number, y: number, z: number, r: number, f: string, breit = 0.17) => { if (istGrob()) return; const g = new THREE.TorusGeometry(r, 0.02, 4, 12, Math.PI); g.scale(1, 1, breit / 0.04); b.rein(g, f, 'lack', [x, y, z], [0, H, 0]); };
const lampen = (b: Bauer, x: number, y: number, z: number, f: string, r = 0.06) => { for (const s of [-1, 1]) b.rein(new THREE.SphereGeometry(r, 8, 6), f, 'leuchte', [x * s, y, z], [0, 0, 0], [1, 0.8, 0.5]); };

/** Der Karren jedes Betriebs. Die Ladung ist ein eigenes Netz (`ladung`), weil er oft leer heimfährt. */
export function karren(b: Bauer, e: Epoche, ph: Phase) {
  if (e === -2) {
    // Stangenschleife: zwei lange Äste, dazwischen ein Geflecht. Dafür braucht es keine Räder.
    const zieht = (s: number): Gelenk => ({ y: 1.4, knie: 1.14, ruhe: 0.22, beugt: -0.35, versatz: s }); mensch(b, -2, 2, ph, { arme: [zieht(0), zieht(1)], z: 1.15 });
    for (const s of [-1, 1]) strich(b, [s * 0.3, 1.02, 1.05], [s * 0.52, 0.05, -1.7], 0.04, '#7d5a3a', 'rinde', 6, 0.05); for (let i = 0; i < 7; i++) { const u = 0.32 + i * 0.09; strich(b, [-0.3 - 0.22 * u - 0.06, 1.04 - 0.97 * u, 1.05 - 2.75 * u], [0.3 + 0.22 * u + 0.06, 1.04 - 0.97 * u, 1.05 - 2.75 * u], 0.028, i % 2 ? '#a07c50' : '#8a6840', 'rinde', 5); }
    b.rein(haut([[-0.85, 0.4, 0.03], [0.55, 0.34, 0.03]], 8, 'z', 4), '#b98a56', 'fell', [0, 0.5, -0.42], [-0.34, 0, 0]); return;
  }
  if (e === -1) {
    zugtier(b, ph, 0, 1.5, 'esel'); for (const s of [-1, 1]) strich(b, [s * 0.3, 0.95, 1.85], [s * 0.42, 0.72, -0.1], 0.03, HOLZ, 'holz', 5); b.kasten(0, 0.72, -0.55, 0.98, 0.08, 1.5, HOLZ, 'holz'); for (const s of [-1, 1]) { b.kasten(s * 0.5, 0.95, -0.55, 0.05, 0.05, 1.5, DUNKEL, 'holz'); for (let i = 0; i < 6; i++) b.kasten(s * 0.5, 0.84, -1.2 + i * 0.26, 0.04, 0.2, 0.05, HOLZ, 'holz'); rad(b, ph, s * 0.64, -0.55, 0.48, 'holz'); } b.kasten(0, 0.9, -1.28, 0.98, 0.3, 0.05, EIGEN, 'holz'); b.rolle(0.035, 0.035, 1.26, DUNKEL, 'holz', [0, 0.48, -0.55], [0, 0, H], 6); return;
  }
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
  // Schwebelaster: eine Kanzel aus Glas, dahinter der Kasten zwischen zwei Schwebekufen.
  b.rein(haut([[-1.44, 0.4, 0.36, 0, 0.98], [-1.34, 0.52, 0.5, 0, 0.98], [0.42, 0.54, 0.54, 0, 0.98], [0.52, 0.5, 0.5, 0, 0.96]], 20, 'z', 4), '#f4f7f7', 'lack'); b.rein(haut([[0.5, 0.47, 0.3, 0, 0.72], [1, 0.46, 0.24, 0, 0.68], [1.4, 0.32, 0.12, 0, 0.62], [1.5, 0.16, 0.05, 0, 0.6]], 18, 'z', 3), '#f4f7f7', 'lack');
  b.rein(haut([[0.5, 0.45, 0.42, 0, 1.06], [0.84, 0.43, 0.36, 0, 1], [1.18, 0.34, 0.2, 0, 0.88], [1.38, 0.2, 0.08, 0, 0.76]], 18, 'z', 2.8), '#3f9fb4', 'glas'); for (const s of [-1, 1]) strich(b, [s * 0.16, 1.41, 0.52], [s * 0.12, 0.86, 1.34], 0.018, '#f4f7f7', 'lack', 5); b.rein(new THREE.TorusGeometry(0.5, 0.03, 5, 22), '#33424b', 'lack', [0, 0.98, 0.49], [0, 0, 0], [1.02, 1.02, 1]);
  for (const s of [-1, 1]) {
    b.kasten(s * 0.545, 0.98, -0.45, 0.02, 0.56, 1.5, EIGEN, 'lack'); for (const z of [-1.05, -0.45, 0.15]) b.kasten(s * 0.552, 0.98, z, 0.02, 0.7, 0.03, '#cfd8da', 'lack'); b.kasten(s * 0.56, 1.3, -0.45, 0.02, 0.03, 1.6, LICHT, 'leuchte'); b.kasten(s * 0.56, 0.98, -0.75, 0.02, 0.2, 0.34, '#f4f7f7', 'lack'); b.kasten(s * 0.565, 0.98, -0.75, 0.02, 0.09, 0.22, LICHT, 'leuchte');
    b.rein(haut([[-1.35, 0.06, 0.05], [-1.15, 0.14, 0.1], [0.9, 0.14, 0.1], [1.2, 0.05, 0.04]], 12, 'z', 3), '#33424b', 'lack', [s * 0.42, 0.38, 0]); b.rein(haut([[-1.1, 0.09, 0.02], [0.9, 0.09, 0.02]], 8, 'z'), LICHT, 'leuchte', [s * 0.42, 0.285, 0]); for (const z of [-0.8, 0.5]) { b.rolle(0.09, 0.09, 0.03, '#dfe7e8', 'lack', [s * 0.42, 0.49, z], [0, 0, 0], 10); strich(b, [s * 0.42, 0.4, z], [s * 0.38, 0.72, z], 0.045, '#cfd8da', 'lack', 6); }
    b.kasten(s * 0.4, 0.98, -1.42, 0.05, 0.4, 0.04, '#ff6a8a', 'leuchte');
  }
  for (const z of [-0.95, 0]) { b.rein(haut([[0, 0.2, 0.2], [0.05, 0.16, 0.16], [0.07, 0.06, 0.06]], 14), '#33424b', 'lack', [0, 1.5, z]); b.rein(new THREE.TorusGeometry(0.19, 0.012, 4, 16), LICHT, 'leuchte', [0, 1.52, z], [H, 0, 0]); } lampen(b, 0.24, 0.68, 1.4, '#eafcff', 0.055); b.kasten(0, 0.62, 1.49, 0.3, 0.02, 0.03, LICHT, 'leuchte');
}

/** Das große Gefährt jeder Zeit: Planwagen, Postkutsche, Omnibus, Gelenkbus im Kleinen, Schwebebahn ohne Schiene. */
function omnibus(b: Bauer, e: Epoche, ph: Phase) {
  if (e < 2) {
    for (const s of [-1, 1]) pferd(b, ph, s * 0.36, 1.95, s > 0 ? '#6e4426' : e ? '#3b2a20' : '#8a5f3a');
    b.kasten(0, 0.72, 0.4, 0.14, 0.1, 3, DUNKEL, 'holz');
    if (!e) {
      // Planwagen: Bretterkasten, darüber die Plane auf Bögen.
      b.kasten(0, 0.92, -0.2, 1.06, 0.1, 2.3, HOLZ, 'holz'); for (const s of [-1, 1]) { for (const y of [1.06, 1.24]) b.kasten(s * 0.54, y, -0.2, 0.06, 0.16, 2.3, ton(HOLZ, y > 1.1 ? 1.05 : 0.88), 'holz'); for (const z of [-1.2, -0.45, 0.3, 0.9]) b.kasten(s * 0.58, 1.12, z, 0.05, 0.44, 0.09, DUNKEL, 'holz'); }
      b.rein(haut([[-1.42, 0.44, 0.5, 0, 1.58], [-1.38, 0.56, 0.62, 0, 1.56], [-0.8, 0.58, 0.68, 0, 1.56], [-0.2, 0.57, 0.65, 0, 1.56], [0.4, 0.58, 0.68, 0, 1.56], [0.86, 0.57, 0.64, 0, 1.58], [0.92, 0.45, 0.5, 0, 1.6]], 20, 'z', 2.6, 0.012), '#efe4c8', 'stoff'); for (const z of [-1.4, -0.8, -0.2, 0.4, 0.9]) b.rein(new THREE.TorusGeometry(0.585, 0.018, 4, 16, Math.PI), '#c9b07c', 'holz', [0, 1.62, z], [0, 0, 0], [1, 1.06, 1]);
      b.rolle(0.36, 0.36, 0.02, '#4a3a2a', 'stoff', [0, 1.62, 0.93], [H, 0, 0], 16); for (const s of [-1, 1]) { b.rein(haut([[0, 0.12, 0.12], [0.1, 0.15, 0.15], [0.26, 0.15, 0.15], [0.36, 0.12, 0.12]], 10), '#8a5a34', 'holz', [s * 0.7, 0.72, 0.15]); strich(b, [s * 0.62, 0.9, -1], [s * 0.66, 0.5, -1.1], 0.02, '#c9b07c', 'stoff', 4); }
      b.kasten(0, 1.12, 1.06, 0.9, 0.07, 0.34, DUNKEL, 'holz'); fahrer(b, 0, ph, 0, 1.16, 1.02, '#c9a458');
    } else {
      // Postkutsche: gelb, mit Gepäck auf dem Dach und einem Posthorn auf dem Schlag.
      b.rein(haut([[-1.28, 0.34, 0.36, 0, 1.36], [-1.16, 0.52, 0.56, 0, 1.36], [-0.4, 0.56, 0.62, 0, 1.33], [0.42, 0.52, 0.56, 0, 1.36], [0.54, 0.36, 0.38, 0, 1.38]], 20, 'z', 4), '#e2ad3b', 'lack'); b.kasten(0, 1.96, -0.38, 1.12, 0.07, 1.86, '#2b2522', 'fell'); for (const s of [-1, 1]) { b.kasten(s * 0.55, 2.08, -0.38, 0.03, 0.03, 1.8, '#d9b45a', 'lack'); for (const z of [-0.85, 0.08]) { b.kasten(s * 0.545, 1.56, z, 0.03, 0.44, 0.44, '#2b2522', 'lack'); b.kasten(s * 0.555, 1.56, z, 0.03, 0.36, 0.36, '#ffe2a0', 'fensterlicht'); } b.kasten(s * 0.562, 1.32, -0.38, 0.03, 1, 0.46, '#c98f22', 'lack'); b.kasten(s * 0.57, 1.6, -0.38, 0.03, 0.36, 0.34, '#ffe2a0', 'fensterlicht'); b.rein(new THREE.TorusGeometry(0.09, 0.022, 5, 12), '#2b2522', 'lack', [s * 0.585, 1.15, -0.38], [0, H, 0]); b.kasten(s * 0.6, 0.72, -0.38, 0.24, 0.04, 0.34, DUNKEL, 'holz'); b.rein(new THREE.CylinderGeometry(0.06, 0.04, 0.2, 6), '#ffd98a', 'leuchte', [s * 0.58, 1.72, 0.55]); }
      for (const [x, z, w, h, t, f] of [[-0.2, -0.9, 0.6, 0.34, 0.5, '#8a5a34'], [0.28, -0.35, 0.44, 0.28, 0.6, '#6e3f2a'], [-0.25, -0.2, 0.4, 0.24, 0.5, '#4a5a4a']] as const) { b.kasten(x, 2 + h / 2, z, w, h, t, f, 'fell'); for (const s of [-1, 1]) b.kasten(x + s * w * 0.28, 2 + h / 2, z, 0.04, h + 0.015, t + 0.015, '#d9b45a', 'lack'); } b.rolle(0.13, 0.13, 0.5, '#b5563f', 'stoff', [0.2, 2.12, -1], [0, 0, H], 10);
      b.kasten(0, 1.35, 0.86, 0.9, 0.08, 0.4, '#7a2f34', 'stoff'); b.kasten(0, 1.02, 1.12, 0.86, 0.06, 0.42, DUNKEL, 'holz', 0, -0.35); fahrer(b, 1, ph, -0.18, 1.39, 0.82, '#2b2522'); fahrer(b, 1, ph, 0.22, 1.39, 0.82, '#4a3324', 0.86);
    }
    for (const [z, r] of [[-1.02, 0.54], [0.78, 0.42]] as const) { b.rolle(0.035, 0.035, 1.24, DUNKEL, 'holz', [0, r, z], [0, 0, H], 6); for (const s of [-1, 1]) rad(b, ph, s * 0.68, z, r, 'holz', 0.12); } return;
  }
  if (e === 2) {
    // Doppeldecker mit offenem Oberdeck und Wendeltreppe hinten.
    b.rein(haut([[-1.5, 0.5, 0.5, 0, 0.98], [-1.46, 0.54, 0.54, 0, 0.98], [0.72, 0.54, 0.54, 0, 0.98], [0.76, 0.5, 0.5, 0, 0.98]], 20, 'z', 7), '#3f6a55', 'lack'); b.rein(haut([[0.76, 0.3, 0.27, 0, 0.78], [1.5, 0.26, 0.24, 0, 0.76], [1.54, 0.24, 0.22, 0, 0.76]], 14, 'z', 4), '#2f4f40', 'lack'); b.kasten(0, 0.78, 1.56, 0.42, 0.42, 0.05, '#d9b45a', 'lack'); for (let i = 0; i < 6; i++) b.kasten(-0.15 + i * 0.06, 0.78, 1.59, 0.02, 0.36, 0.02, '#2b2522', 'glatt'); b.kasten(0, 1.02, -0.36, 1.1, 0.05, 2.2, '#f3ead4', 'lack'); b.kasten(0, 0.62, -0.36, 1.1, 0.03, 2.2, '#d9b45a', 'lack');
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { b.kasten(s * 0.54, 1.24, -1.18 + i * 0.52, 0.03, 0.34, 0.42, '#f3ead4', 'lack'); b.kasten(s * 0.55, 1.24, -1.18 + i * 0.52, 0.03, 0.28, 0.36, '#bcd8dc', 'fensterlicht'); } b.kasten(s * 0.54, 1.78, -0.36, 0.04, 0.4, 2.2, '#3f6a55', 'lack'); b.kasten(s * 0.565, 1.78, -0.36, 0.02, 0.26, 1.7, '#f3ead4', 'glatt'); b.kasten(s * 0.578, 1.78, -0.36, 0.012, 0.1, 1.3, '#a8322a', 'glatt'); b.kasten(s * 0.54, 2.02, -0.36, 0.035, 0.035, 2.24, '#d9b45a', 'lack'); }
    b.kasten(0, 1.56, -0.36, 1.12, 0.07, 2.26, '#f3ead4', 'lack'); b.kasten(0, 1.78, 0.74, 1.08, 0.4, 0.04, '#3f6a55', 'lack'); for (let i = 0; i < 3; i++) { const z = -1 + i * 0.6; for (const s of [-1, 1]) { b.kasten(s * 0.25, 1.75, z, 0.4, 0.05, 0.26, HOLZ, 'holz'); b.kasten(s * 0.25, 1.88, z - 0.13, 0.4, 0.24, 0.04, HOLZ, 'holz'); } } fahrer(b, 2, ph, -0.25, 1.78, -0.4, '#c9402e', 0.86); fahrer(b, 2, ph, 0.25, 1.78, 0.2, '#2b2522', 0.86); fahrer(b, 2, ph, 0.22, 1.78, -1, '#4a5a7a', 0.86);
    strich(b, [0.5, 0.5, -1.62], [-0.45, 1.6, -1.62], 0.035, '#33383c', 'lack', 5); for (let i = 0; i < 6; i++) b.kasten(0.44 - i * 0.17, 0.58 + i * 0.19, -1.62, 0.18, 0.03, 0.26, '#33383c', 'lack'); fahrer(b, 2, ph, 0, 0.98, 0.78, '#2b2522', 0.84); lampen(b, 0.4, 0.9, 1.4, '#ffe9b0', 0.09);
    for (const z of [-0.95, 1.1]) for (const s of [-1, 1]) { rad(b, ph, s * 0.5, z, 0.36, 'draht', 0.12); kotfluegel(b, s * 0.52, 0.38, z, 0.42, '#1f2426'); } return;
  }
  if (e === 3) {
    b.rein(haut([[-1.72, 0.48, 0.58, 0, 1.0], [-1.66, 0.55, 0.66, 0, 1.0], [1.58, 0.55, 0.66, 0, 1.0], [1.7, 0.5, 0.58, 0, 0.98]], 22, 'z', 7), '#f4f6f6', 'lack'); for (const s of [-1, 1]) b.kasten(s * 0.555, 0.68, 0, 0.02, 0.26, 3.2, EIGEN, 'lack'); for (const s of [-1, 1]) { b.kasten(s * 0.55, 1.2, 0, 0.02, 0.5, 3, SCHEIBE, 'glas'); for (let i = 0; i < 6; i++) b.kasten(s * 0.562, 1.2, -1.25 + i * 0.5, 0.015, 0.5, 0.035, '#1d2226', 'lack'); b.kasten(s * 0.58, 1.3, 1.62, 0.12, 0.2, 0.05, '#1d2226', 'lack'); b.kasten(s * 0.4, 0.66, -1.72, 0.1, 0.2, 0.03, '#ff4a30', 'leuchte'); }
    for (const z of [-0.35, 1.15]) { b.kasten(0.562, 0.92, z, 0.02, 1, 0.46, '#5f7f8d', 'glas'); b.kasten(0.575, 0.92, z, 0.012, 1, 0.025, '#1d2226', 'lack'); } b.kasten(0, 1.16, 1.68, 0.94, 0.62, 0.06, SCHEIBE, 'glas', 0, -0.06); b.kasten(0, 1.55, 1.64, 0.8, 0.13, 0.06, '#17191c', 'lack'); b.kasten(0, 1.55, 1.675, 0.6, 0.07, 0.02, '#ffb02c', 'leuchte'); b.kasten(0, 1.55, -1.68, 0.4, 0.11, 0.03, '#ffb02c', 'leuchte');
    b.kasten(0, 1.72, -0.6, 0.8, 0.12, 1, '#dfe3e2', 'lack'); b.kasten(0, 1.72, 0.7, 0.7, 0.09, 0.7, '#1f3f74', 'lack'); lampen(b, 0.4, 0.55, 1.7, '#fff6da', 0.075); b.kasten(0, 0.4, 1.7, 0.9, 0.1, 0.05, '#1d2226', 'glatt'); for (const z of [-1.05, 1]) for (const s of [-1, 1]) { rad(b, ph, s * 0.5, z, 0.27, 'reifen', 0.15); kotfluegel(b, s * 0.555, 0.28, z, 0.32, '#1d2226', 0.05); } return;
  }
  // Schwebebahn ohne Schiene: drei Glaskapseln, verbunden durch weiche Bälge.
  for (const [z, spitz] of [[1.15, 1], [0, 0], [-1.15, -1]] as const) {
    b.rein(haut([[-0.54, spitz < 0 ? 0.24 : 0.5, spitz < 0 ? 0.2 : 0.46, 0, 1.02], [-0.42, spitz < 0 ? 0.42 : 0.54, spitz < 0 ? 0.4 : 0.52, 0, 1.02], [0, 0.55, 0.54, 0, 1.02], [0.42, spitz > 0 ? 0.42 : 0.54, spitz > 0 ? 0.4 : 0.52, 0, 1.02], [0.54, spitz > 0 ? 0.24 : 0.5, spitz > 0 ? 0.2 : 0.46, 0, 1.02]], 22, 'z', 3), '#f4f7f7', 'lack', [0, 0, z]);
    for (const s of [-1, 1]) { b.rein(haut([[-0.38, 0.02, 0.14], [0, 0.02, 0.2], [0.38, 0.02, 0.14]], 10, 'z', 4), '#3f9fb4', 'glas', [s * 0.54, 1.12, z]); b.kasten(s * 0.545, 0.72, z, 0.03, 0.05, 0.8, EIGEN, 'lack'); b.rein(haut([[-0.4, 0.06, 0.04], [-0.3, 0.12, 0.08], [0.3, 0.12, 0.08], [0.4, 0.06, 0.04]], 10, 'z', 3), '#33424b', 'lack', [s * 0.36, 0.42, z]); b.rein(haut([[-0.32, 0.08, 0.015], [0.32, 0.08, 0.015]], 7, 'z'), LICHT, 'leuchte', [s * 0.36, 0.34, z]); } b.kasten(0, 1.57, z, 0.5, 0.03, 0.7, '#7fb04f', 'gras');
  }
  for (const z of [-0.575, 0.575]) for (let i = 0; i < 3; i++) b.rein(new THREE.TorusGeometry(0.46, 0.03, 5, 20), '#4a5a62', 'stoff', [0, 1.02, z - 0.05 + i * 0.05]);
  b.rein(haut([[0, 0.3, 0.16], [0.2, 0.22, 0.1]], 12, 'z', 3), '#3f9fb4', 'glas', [0, 1.12, 1.62]); lampen(b, 0.2, 0.88, 1.66, '#eafcff', 0.05); b.kasten(0, 1.34, 1.6, 0.4, 0.06, 0.05, '#ffd27a', 'leuchte'); for (const s of [-1, 1]) b.kasten(s * 0.18, 0.95, -1.7, 0.12, 0.03, 0.04, '#ff6a8a', 'leuchte');
}

/** Einer allein unterwegs: Reiter, Reiter, Radfahrer, Roller, Schwebebrett. */
function zweirad(b: Bauer, e: Epoche, ph: Phase) {
  if (e < 2) {
    pferd(b, ph, 0, 0, e ? '#e6dcc8' : '#7a4a28', false); const f = (k: string) => (ph === null ? k : k === HAUT ? '#e2ad86' : '#4f7f9f');
    b.rein(haut([[-0.34, 0.19, 0.06], [-0.1, 0.25, 0.05], [0.16, 0.2, 0.07]], 12, 'z', 3), '#5a2f1e', 'fell', [0, 1.38, 0]); b.rein(haut([[-0.42, 0.262, 0.2], [0.2, 0.258, 0.2]], 14, 'z'), e ? '#33508a' : '#8c3b2c', 'stoff', [0, 1.18, 0]); fahrer(b, e, ph, 0, 1.42, -0.06, e ? '#2b2522' : '#c9a458', 1.02);
    // Die Beine liegen am Pferd an, statt nach vorn zu zeigen.
    for (const s of [-1, 1]) { b.rein(haut([[0, 0.075, 0.085], [-0.42, 0.06, 0.07, 0, 0.06], [-0.44, 0.065, 0.075, 0, 0.06], [-0.78, 0.045, 0.055, 0, -0.02]], 9), e ? '#e0d5bb' : '#4a4038', 'stoff', [s * 0.27, 1.45, 0.08]); b.rein(haut([[-0.4, 0.066, 0.078, 0, 0.06], [-0.8, 0.05, 0.06, 0, -0.02]], 9), '#2e231b', 'fell', [s * 0.27, 1.45, 0.08]); b.kasten(s * 0.27, 0.62, 0.12, 0.09, 0.06, 0.22, '#2e231b', 'fell'); strich(b, [s * 0.1, 1.72, 0.36], [s * 0.09, 1.68, 0.98], 0.012, '#3a2519', 'fell', 4); }
    if (!e) for (const s of [-1, 1]) b.rein(haut([[-0.16, 0.06, 0.12], [0, 0.09, 0.15], [0.16, 0.06, 0.12]], 9, 'z', 3), '#a87b4f', 'stoff', [s * 0.29, 1.12, -0.4]); else b.rein(haut([[1.95, 0.15, 0.1, 0, -0.08], [1.5, 0.3, 0.12, 0, -0.26], [1.25, 0.34, 0.12, 0, -0.4]], 14, 'y', 2, 0.05), f(EIGEN), 'stoff', [0, 0.02, -0.06]);
    return;
  }
  if (e === 4) {
    b.rein(haut([[-0.72, 0.1, 0.02, 0, 0.36], [-0.5, 0.19, 0.035, 0, 0.32], [0.5, 0.19, 0.035, 0, 0.32], [0.75, 0.08, 0.02, 0, 0.4]], 14, 'z', 3), EIGEN, 'lack'); b.rein(haut([[-0.5, 0.13, 0.012, 0, 0.275], [0.5, 0.13, 0.012, 0, 0.275]], 10, 'z', 3), LICHT, 'leuchte'); for (const z of [-0.42, 0.42]) b.rein(new THREE.TorusGeometry(0.13, 0.03, 6, 14), '#33424b', 'lack', [0, 0.28, z], [H, 0, 0]);
    const m = new Bauer(0, true); mensch(m, 4, 2, 0, { steht: true, arme: [{ y: 1.4, knie: 1.14, beugt: -0.5, weite: 0, takt: 1, ruhe: 0.5 }, { y: 1.4, knie: 1.14, beugt: -0.6, weite: 0, takt: 1, ruhe: -0.7 }] }); b.aufnehmen(m.eins(), 0, 0.35, 0, 0.92, 0.9, '#ffffff'); return;
  }
  // Fahrrad um 1900 oder Lastenrad von heute: Der Fahrer sitzt aufrecht, die Pedale drehen sich nicht sichtbar mit.
  const alt = e === 2; const f = alt ? '#1f2426' : EIGEN; const r = 0.33; for (const z of [-0.52, alt ? 0.55 : 0.95]) rad(b, ph, 0, z, r, alt ? 'draht' : 'reifen', 0.05);
  const st = (p: V, q: V, d = 0.02) => strich(b, p, q, d, f, 'lack', 6); st([0, 0.33, -0.52], [0, 0.3, 0.02]); st([0, 0.3, 0.02], [0, 0.86, -0.16]); st([0, 0.33, -0.52], [0, 0.74, -0.12], 0.014); st([0, 0.74, -0.12], [0, 0.82, 0.38]); st([0, 0.3, 0.02], [0, 0.72, 0.4], 0.026); st([0, 1.02, 0.34], [0, 0.33, alt ? 0.55 : 0.52], 0.02); strich(b, [-0.24, 1.04, 0.3], [0.24, 1.04, 0.3], 0.016, CHROM, 'lack', 6); for (const s of [-1, 1]) strich(b, [s * 0.24, 1.04, 0.3], [s * 0.27, 1.02, 0.16], 0.022, '#2b1f18', 'fell', 6); b.rein(haut([[-0.14, 0.09, 0.03], [0.02, 0.07, 0.03], [0.14, 0.025, 0.02]], 9, 'z'), '#4a2f1e', 'fell', [0, 0.9, -0.17]); b.rein(new THREE.SphereGeometry(0.05, 8, 6), '#fff3cf', 'leuchte', [0, 0.9, alt ? 0.46 : 0.5]);
  if (!alt) { b.kasten(0, 0.56, 0.62, 0.42, 0.34, 0.5, '#b98555', 'holz'); b.kasten(0, 0.72, 0.62, 0.36, 0.04, 0.44, '#4a3a2a', 'holz'); for (let i = 0; i < 4; i++) b.kugel(0.075, ['#c9402e', '#7fa84f', '#e2ad3b', '#7fa84f'][i]!, 'glatt', [-0.1 + (i % 2) * 0.2, 0.78, 0.52 + Math.floor(i / 2) * 0.2]); strich(b, [0, 0.33, 0.95], [0, 0.42, 0.4], 0.024, f, 'lack', 5); } else { b.kasten(0, 0.78, -0.5, 0.2, 0.02, 0.34, EISENRAD, 'lack'); b.kasten(0, 0.9, -0.5, 0.26, 0.2, 0.3, '#b58a4c', 'fell'); }
  const k = (c: string) => (ph === null ? c : c === HAUT ? '#e2ad86' : c === HAAR ? '#4a3020' : '#b5563f'); const y0 = 0.93; const t = (q: Schnitt[], c: string, art: Stoff = 'stoff', n = 10, p: V = [0, 0, 0], d: V = [0, 0, 0]) => b.rein(haut(q, n), c, art, p, d);
  t([[0, 0.15, 0.12, 0, -0.14], [0.2, 0.135, 0.105, 0, -0.1], [0.44, 0.17, 0.11, 0, -0.03], [0.56, 0.13, 0.085, 0, 0], [0.61, 0.05, 0.05, 0, 0.01]], alt ? k(EIGEN) : '#3d5f7a', 'stoff', 12, [0, y0, 0]);
  for (const s of [-1, 1]) { const w: Gelenk = { y: y0, z: -0.12, knie: 0.5, weite: 0.24, beugt: 0, ruhe: 0, takt: 3, versatz: s > 0 ? 0 : Math.PI }; const bein = (p: V, q: V, d: number, d2: number, c: string) => { const [a, z2] = [new THREE.Vector3(...p), new THREE.Vector3(...q)]; const l = a.distanceTo(z2); const g = new THREE.CylinderGeometry(d2, d, l, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), z2.clone().sub(a).normalize())); const m = a.add(z2).multiplyScalar(0.5); teil(b, ph, w, g, c, 'stoff', [m.x, m.y, m.z]); }; const kx = s * 0.12; bein([kx * 0.7, y0 + 0.02, -0.12], [kx, 0.72, 0.28], 0.085, 0.062, alt ? '#5a4a3c' : '#2b3440'); bein([kx, 0.72, 0.28], [kx, 0.3, 0.1], 0.058, 0.04, alt ? '#e9dfc8' : '#2b3440'); teil(b, ph, w, new THREE.BoxGeometry(0.075, 0.06, 0.2), alt ? '#2e231b' : '#f0efe9', 'glatt', [kx, 0.26, 0.14]); strich(b, [s * 0.17, y0 + 0.5, 0], [s * 0.25, y0 + 0.24, 0.1], 0.05, alt ? k(EIGEN) : '#3d5f7a', 'stoff', 7, 0.042); strich(b, [s * 0.25, y0 + 0.24, 0.1], [s * 0.26, y0 + 0.13, 0.22], 0.036, k(HAUT), 'glatt', 7, 0.032); }
  t([[0.58, 0.045, 0.045, 0, 0.01], [0.66, 0.07, 0.085, 0, 0.03], [0.76, 0.1, 0.112, 0, 0.02], [0.87, 0.095, 0.108, 0, 0.02], [0.94, 0.03, 0.03, 0, 0.02]], k(HAUT), 'glatt', 12, [0, y0, 0]); t([[0.72, 0.105, 0.07, 0, -0.025], [0.88, 0.102, 0.112, 0, 0.008], [0.96, 0.04, 0.045, 0, 0.01]], k(HAAR), 'fell', 12, [0, y0, 0]);
  if (!istGrob()) gesicht(b, 0, y0 + 0.78, 0.136, 1);
  if (alt) { t([[0.87, 0.12, 0.13, 0, 0.01], [0.93, 0.13, 0.145, 0, 0.02], [0.97, 0.05, 0.06, 0, 0.01]], '#6e5a44', 'stoff', 12, [0, y0, 0]); } else { t([[0.86, 0.118, 0.15, 0, 0.01], [0.93, 0.11, 0.135, 0, 0.005], [1, 0.05, 0.07, 0, 0]], '#e2453c', 'lack', 14, [0, y0, 0]); for (const s of [-1, 0, 1]) b.kasten(s * 0.05, y0 + 0.96, 0.01, 0.018, 0.05, 0.2, '#22272a', 'glatt'); }
}
const EISENRAD = '#33383c';

/** Was sonst auf den Straßen fährt. `v` sind vier Bauarten: zwei kleine, der Omnibus und einer allein. */
export function gefaehrt(b: Bauer, e: Epoche, v: 0 | 1 | 2 | 3, ph: Phase) {
  if (e < 0) {
    if (v === 3) {
      if (e === -2) { // Zwei Leute tragen ihre Beute an einer Stange heim.
        for (const [z, w] of [[0.85, 0], [-0.85, 2]] as const) mensch(b, -2, w, ph, { z, arme: [{ y: 1.4, knie: 1.14, weite: 0.35, beugt: -0.3, takt: 4.2 }, { y: 1.4, knie: 1.14, ruhe: -0.6, beugt: -1.7 }] }); strich(b, [0.2, 1.5, 1.35], [0.2, 1.5, -1.35], 0.03, '#7d5a3a', 'rinde', 5); for (let i = 0; i < 4; i++) b.rein(haut([[-0.42, 0.012, 0.09], [-0.3, 0.035, 0.03], [0, 0.07, 0.1], [0.24, 0.02, 0.03]], 8), i % 2 ? '#8fa9b4' : '#a9bcc4', 'lack', [0.2, 1.18, -0.5 + i * 0.33]); return; }
      // Reiter mit wehendem Umhang, ohne Sattel und Steigbügel: Die gab es noch nicht.
      pferd(b, ph, 0, 0, '#e6dcc8', false); b.rein(haut([[-0.32, 0.262, 0.2], [0.22, 0.258, 0.2]], 14, 'z'), '#a63a2c', 'stoff', [0, 1.14, 0]); fahrer(b, e, ph, 0, 1.4, 0, '#a63a2c', 0.95, false); for (const s of [-1, 1]) { b.rein(haut([[0, 0.08, 0.09], [-0.42, 0.055, 0.065, 0, 0.08]], 9), '#e2ad86', 'glatt', [s * 0.25, 1.44, 0.02], [0, 0, s * 0.16]); b.rein(haut([[0, 0.055, 0.065], [-0.42, 0.036, 0.042, 0, -0.06]], 8), '#e2ad86', 'glatt', [s * 0.315, 1.04, 0.1]); b.rein(haut([[-0.08, 0.035, 0.03], [0.06, 0.045, 0.035], [0.16, 0.03, 0.02]], 7, 'z'), '#8a5a34', 'glatt', [s * 0.315, 0.6, 0.05]); strich(b, [s * 0.12, 1.72, 0.42], [s * 0.07, 1.72, 1.05], 0.009, '#3a2519', 'fell', 3); }
      b.rein(haut([[0, 0.14, 0.03], [-0.35, 0.22, 0.035, 0, -0.14], [-0.75, 0.3, 0.03, 0, -0.42]], 12, 'y', 2, 0.1), '#a63a2c', 'stoff', [0, 1.95, -0.13]); return;
    }
    if (e === -2 || v === 2) {
      // Ochsenwagen: in der Steinzeit mit Scheibenrädern, in der Antike mit Speichen und Sonnendach.
      zugtier(b, ph, e === -2 ? 0 : -0.36, 1.75, 'ochse'); if (e === -1) zugtier(b, ph, 0.36, 1.75, 'ochse', '#d8c4a0'); b.kasten(0, 1.3, 2.05, e === -2 ? 0.7 : 1.3, 0.1, 0.12, DUNKEL, 'holz'); strich(b, [0, 1.2, 2.05], [0, 0.72, -0.2], 0.05, HOLZ, 'holz', 6); b.kasten(0, 0.78, -0.7, 1.1, 0.09, 1.9, HOLZ, 'holz');
      if (e === -2) { for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.rolle(0.028, 0.034, 0.55, '#7d5a3a', 'rinde', [s * 0.52, 1.05, -1.55 + i * 0.34], [0, 0, -s * 0.12], 5); for (const y of [0.95, 1.1, 1.25]) strich(b, [s * 0.54, y, -1.62], [s * 0.54, y, 0.22], 0.03, y === 1.1 ? '#8a6840' : '#a07c50', 'rinde', 4); rad(b, ph, s * 0.72, -0.7, 0.52, 'scheibe'); } b.rolle(0.045, 0.045, 1.5, DUNKEL, 'holz', [0, 0.52, -0.7], [0, 0, H], 7); for (const [i, f] of ['#8a5a34', '#d8c4a0', '#5e4230'].entries()) b.rolle(0.2, 0.2, 0.95, f, 'fell', [0, 1.02 + (i === 2 ? 0.3 : 0), -1.25 + i * 0.42], [0, 0, H], 10); fahrer(b, e, ph, 0, 0.98, -0.05, '#8a5a34'); return; }
      for (const s of [-1, 1]) { b.kasten(s * 0.55, 1, -0.7, 0.05, 0.36, 1.9, EIGEN, 'lack'); b.kasten(s * 0.56, 1.18, -0.7, 0.07, 0.05, 1.92, '#e2ad3b', 'lack'); for (const z of [-1.5, 0.1]) { b.rolle(0.03, 0.03, 1.25, HOLZ, 'holz', [s * 0.5, 1.75, z], [0, 0, 0], 5); } for (const z of [-1.25, -0.1]) rad(b, ph, s * 0.7, z, 0.44, 'holz'); } b.rein(haut([[-1.7, 0.6, 0.05, 0, 2.36], [-0.7, 0.66, 0.07, 0, 2.44], [0.3, 0.6, 0.05, 0, 2.36]], 14, 'z', 3), '#f6efdc', 'stoff'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.kasten(s * 0.62, 2.28, -1.5 + i * 0.33, 0.02, 0.14, 0.2, i % 2 ? '#a63a2c' : '#e2ad3b', 'stoff'); fahrer(b, e, ph, -0.2, 0.98, -0.05, '#8a5a34'); fahrer(b, e, ph, 0.2, 0.86, -0.95, '#8a5a34', 0.84); for (const z of [-1.25, -0.1]) b.rolle(0.035, 0.035, 1.4, DUNKEL, 'holz', [0, 0.44, z], [0, 0, H], 6); return;
    }
    // Streitwagen ohne Streit: zwei Pferde, ein leichter Korb, der Lenker steht.
    for (const s of [-1, 1]) pferd(b, ph, s * 0.34, 1.35, v ? (s > 0 ? '#3b2a20' : '#6e4426') : '#e6dcc8', false); b.kasten(0, 1.35, 1.75, 1.15, 0.07, 0.1, DUNKEL, 'holz'); strich(b, [0, 1.3, 1.75], [0, 0.62, -0.3], 0.045, HOLZ, 'holz', 6); b.kasten(0, 0.62, -0.75, 0.95, 0.07, 0.8, HOLZ, 'holz');
    for (let i = 0; i < 9; i++) { const w = (i - 4) * 0.36; b.kasten(Math.sin(w) * 0.5, 0.98 - Math.abs(i - 4) * 0.03, -0.75 + Math.cos(w) * 0.42, 0.2, 0.7 - Math.abs(i - 4) * 0.06, 0.04, i % 3 === 1 ? '#e2ad3b' : EIGEN, 'lack', w); } b.rolle(0.035, 0.035, 1.3, DUNKEL, 'holz', [0, 0.46, -0.85], [0, 0, H], 6); for (const s of [-1, 1]) rad(b, ph, s * 0.62, -0.85, 0.46, 'holz');
    { const m = new Bauer(0, true); mensch(m, e, v ? 0 : 2, ph === null ? 0.3 : ph, { steht: true, hut: v === 1, arme: [{ y: 1.4, knie: 1.14, ruhe: -0.6, beugt: -0.7 }, { y: 1.4, knie: 1.14, ruhe: -0.6, beugt: -0.7 }] }); b.aufnehmen(m.eins(), 0, 0.64, -0.85, 0.9); } for (const s of [-1, 1]) strich(b, [s * 0.18, 1.55, -0.35], [s * 0.34, 1.72, 2.1], 0.01, '#3a2519', 'fell', 3); return;
  }
  if (v === 2) { omnibus(b, e, ph); return; }
  if (v === 3) { zweirad(b, e, ph); return; }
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
  // Gleiter: flacher Körper mit gläserner Kanzel, zwei Schweberinge an jeder Seite.
  b.rein(haut([[-1.14, 0.1, 0.05, 0, 0.7], [-0.95, 0.34, 0.16, 0, 0.67], [-0.4, 0.42, 0.21, 0, 0.62], [0.3, 0.41, 0.2, 0, 0.59], [0.85, 0.3, 0.13, 0, 0.55], [1.16, 0.08, 0.04, 0, 0.51]], 22, 'z', 2.5), EIGEN, 'lack'); b.rein(haut([[-0.9, 0.35, 0.03, 0, 0.53], [0.8, 0.31, 0.03, 0, 0.46], [1.12, 0.12, 0.02, 0, 0.48]], 14, 'z', 3), '#eef2f3', 'lack');
  b.rein(haut([[-0.7, 0.14, 0.04, 0, 0.84], [-0.35, 0.31, 0.2, 0, 0.84], [0.1, 0.33, 0.23, 0, 0.8], [0.5, 0.25, 0.14, 0, 0.72], [0.76, 0.1, 0.03, 0, 0.66]], 20, 'z', 2.3), '#3f9fb4', 'glas'); b.rein(haut([[-0.72, 0.03, 0.03, 0, 0.88], [-0.35, 0.035, 0.03, 0, 1.03], [0.1, 0.035, 0.03, 0, 1.015], [0.5, 0.03, 0.025, 0, 0.855], [0.78, 0.02, 0.02, 0, 0.67]], 7, 'z'), '#f4f7f7', 'lack');
  for (const s of [-1, 1]) {
    for (const z of [-0.62, 0.52]) { b.rein(new THREE.TorusGeometry(0.2, 0.05, 7, 18), '#33424b', 'lack', [s * 0.46, 0.44, z], [H, 0, 0], [1, 1.15, 1]); b.rein(new THREE.TorusGeometry(0.17, 0.016, 5, 18), LICHT, 'leuchte', [s * 0.46, 0.4, z], [H, 0, 0], [1, 1.15, 1]); if (ph === null) bewegt(b, { art: 'y', p: [s * 0.46, z], tempo: 11 * s, weite: 0 }, () => { for (const d of [0, H]) b.rein(new THREE.BoxGeometry(0.3, 0.012, 0.04), '#dfe7e8', 'lack', [s * 0.46, 0.45, z], [0, d, 0.2]); }); }
    b.rein(haut([[-0.95, 0.012, 0.03, 0, 0.6], [0.2, 0.012, 0.035, 0, 0.57], [0.85, 0.012, 0.02, 0, 0.52]], 6, 'z'), '#f4f7f7', 'lack', [s * 0.4, 0, 0]); if (v) b.rein(haut([[-1.16, 0.012, 0.08, 0, 0.2], [-0.72, 0.018, 0.17]], 7, 'z', 3), EIGEN, 'lack', [s * 0.33, 0.86, 0], [0, 0, -s * 0.25]); b.kasten(s * 0.2, 0.69, -1.02, 0.2, 0.03, 0.05, '#ff6a8a', 'leuchte');
  }
  if (!v) { b.kasten(0, 1.05, -0.2, 0.34, 0.025, 0.03, LICHT, 'leuchte'); b.rein(haut([[-1.02, 0.42, 0.012, 0, 0.94], [-0.88, 0.42, 0.018, 0, 0.94]], 8, 'z', 4), '#f4f7f7', 'lack'); for (const s of [-1, 1]) b.kasten(s * 0.3, 0.84, -0.95, 0.025, 0.2, 0.08, '#f4f7f7', 'lack'); } lampen(b, 0.17, 0.55, 1.07, '#eafcff', 0.045);
}

/** Was auf dem Karren liegt, passend zu dessen Ladefläche. Ab 1900 sitzt das meiste im geschlossenen Kasten. */
export function ladung(b: Bauer, e: Epoche) {
  const kiste = (x: number, y: number, z: number, g: number, f = '#b98a57', d = 0.1) => { b.kasten(x, y + g / 2, z, g, g, g, f, 'holz', d); for (const s of [-1, 1]) { b.kasten(x, y + g / 2 + s * g * 0.42, z, g * 1.04, g * 0.1, g * 1.04, ton(f, 0.72), 'holz', d); } };
  const sack = (x: number, y: number, z: number, d = 0) => { b.rein(haut([[0, 0.14, 0.12], [0.1, 0.18, 0.15], [0.26, 0.15, 0.13], [0.33, 0.05, 0.05], [0.38, 0.08, 0.07]], 9), '#d3c094', 'stoff', [x, y, z], [0, d, 0.06], [1, 1, 1], '#a3906a'); };
  if (e === -2) { for (const [y, z, f] of [[0.68, -0.15, '#8a5a34'], [0.52, -0.6, '#d8c4a0'], [0.95, -0.38, '#5e4230']] as const) b.rolle(0.15, 0.15, 0.68, f, 'fell', [0, y, z], [0, 0, H], 9); b.rolle(0.18, 0.13, 0.26, '#a07c50', 'fell', [0.05, 0.4, -1.02], [-0.3, 0, 0], 9); for (let i = 0; i < 4; i++) b.kugel(0.07, '#dcb95c', 'fell', [0.05 + Math.cos(i * 1.6) * 0.08, 0.54, -1.02 + Math.sin(i * 1.6) * 0.08]); return; }
  if (e === -1) { for (let i = 0; i < 6; i++) { const [x, z] = [-0.28 + (i % 3) * 0.28, -0.95 + Math.floor(i / 3) * 0.42]; b.rein(haut([[0, 0.05, 0.05], [0.16, 0.1, 0.1], [0.36, 0.125, 0.125], [0.5, 0.05, 0.05], [0.58, 0.045, 0.045], [0.62, 0.07, 0.07]], 10), i % 2 ? '#c26a40' : '#d08a58', 'glatt', [x, 0.76, z]); } sack(0, 0.76, 0.02); return; }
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
    if (e < 0) { zugtier(b, ph, 0, 1.2, 'ochse', e === -1 ? '#d8c4a0' : undefined); for (const s of [-1, 1]) strich(b, [s * 0.26, 1, 1.7], [s * 0.1, 0.55, 0.2], 0.02, '#d6c08a', 'stoff', 4); } else pferd(b, ph, 0, 1.2, '#8a5a34');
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
