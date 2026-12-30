import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { brocken, fels, haufen } from './fels3d';
import { bewegt, haut, schlotMerken } from './gelenk3d';
import { pflanzen } from './gruen3d';
import { mensch } from './leute3d';
import { flaeche, strich } from './schiffe3d';
import type { Art } from './waren';

/**
 * Goldhafen vor 5000 Jahren: Hütten aus Pfosten, Flechtwerk, Lehm und Schilf, alles mit Seilen gebunden statt genagelt.
 * Vorbilder sind die Pfahlbauten am Bodensee und die Langhäuser der ersten Bauern. Metall gibt es nirgends.
 */
const H = Math.PI / 2;
const [PFOSTEN, LEHM, SCHILF, SEIL, KNOCHEN] = ['#6f5238', '#b8976a', '#ac9560', '#d6c08a', '#efe6d0'];
const FELLE = ['#8a5a34', '#b98a56', '#5e4230', '#d8c4a0'];
type P = [number, number, number];

const boden = (b: Bauer, w: number, t: number, f = '#9a8258') => { b.kasten(0, -0.14, 0, w * 3 - 0.3, 0.36, t * 3 - 0.3, f, 'sand'); };
const stamm = (b: Bauer, p: P, q: P, r = 0.08, f = PFOSTEN) => strich(b, p, q, r, f, 'rinde', 6, r * 0.88);
/** Kleine Kugel mit wenigen Flächen, für alles, was in Körben liegt. */
const korn = (b: Bauer, r: number, f: string, art: Stoff, x: number, y: number, z: number) => b.rein(new THREE.SphereGeometry(r, 6, 4), f, art, [x, y, z], [0, x * 9, 0]);
/** Seilwicklung um eine Verbindung. */
const bindung = (b: Bauer, x: number, y: number, z: number, r = 0.12) => { for (const o of [-0.035, 0.035]) b.rein(new THREE.TorusGeometry(r, 0.022, 3, 8), SEIL, 'stoff', [x, y + o, z], [H, 0, 0]); };
/** Dach aus Schilf in Lagen, mit gekreuzten Stangen am Giebel. `quer`: Der First läuft nach vorn. */
function schilfdach(b: Bauer, x: number, y: number, z: number, w: number, t: number, h: number, quer = false, f = SCHILF) {
  const win = Math.atan2(h, t / 2); const lang = Math.hypot(h, t / 2) + 0.55; const n = 4;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    // Jede Lage liegt etwas über der darunter: So läuft der Regen ab, und man sieht, dass es Schilf ist.
    const u = (i + 0.5) / n; const o = s * (t / 2 + 0.38 - u * (t / 2 + 0.34)); const yy = y - 0.3 + u * (h + 0.32) + 0.05 * i;
    b.kasten(x + (quer ? o : 0), yy, z + (quer ? 0 : o), w + 0.55 - i * 0.05, 0.15, lang / n + 0.16, ton(f, [0.86, 1, 0.92, 1.06][i]!), 'fell', quer ? H : 0, s * win);
  }
  b.rolle(0.15, 0.15, w + 0.6, ton(f, 0.78), 'fell', [x, y + h + 0.16, z], quer ? [H, 0, 0] : [0, 0, H], 8);
  for (const e of [-1, 1]) {
    const g = e * (w / 2 + 0.24);
    for (const s of [-1, 1]) { const [a, c]: [number, number] = [s * (t / 2 + 0.2), -s * 0.34]; const p = (q: number, yy: number): P => (quer ? [x + q, yy, z + g] : [x + g, yy, z + q]); stamm(b, p(a, y - 0.08), p(c, y + h + 0.72), 0.055); }
    bindung(b, x + (quer ? 0 : g), y + h + 0.24, z + (quer ? g : 0), 0.11);
  }
}
/** Wand aus Flechtwerk mit Lehm, oben schließt ein Giebel an. */
function lehmhaus(b: Bauer, x: number, y: number, z: number, w: number, h: number, t: number, first: number, quer = false, f = LEHM) {
  b.kasten(x, y + h / 2, z, w, h, t, f, 'putz'); b.kasten(x, y + 0.2, z, w + 0.04, 0.4, t + 0.04, ton(f, 0.8), 'putz');
  for (const s of [-1, 1]) { const q = quer ? w : t; const g = (quer ? t : w) / 2; const p = (a: number, yy: number): P => (quer ? [x + a, yy, z + s * g] : [x + s * g, yy, z - a]); b.viereck(p(-s * q / 2, y + h), p(s * q / 2, y + h), p(0, y + h + first), p(0, y + h + first), ton(f, 0.93), 'putz'); }
  const [nz, nx] = [Math.max(2, Math.round(w / 1.05)), Math.max(2, Math.round(t / 1.05))];
  for (let i = 0; i <= nz; i++) stamm(b, [x - w / 2 + (w * i) / nz, y - 0.05, z + t / 2 + 0.03], [x - w / 2 + (w * i) / nz, y + h + 0.06, z + t / 2 + 0.03], 0.075);
  for (let i = 0; i < nx; i++) stamm(b, [x + w / 2 + 0.03, y - 0.05, z - t / 2 + (t * i) / nx], [x + w / 2 + 0.03, y + h + 0.06, z - t / 2 + (t * i) / nx], 0.075);
  // Wo der Lehm abgeplatzt ist, sieht man die geflochtenen Ruten.
  for (const [px, py] of [[-0.28, 0.62], [0.34, 0.4]] as const) for (let i = 0; i < 4; i++) b.kasten(x + px * w, y + h * py + i * 0.07 - 0.1, z + t / 2 + 0.012, 0.42 - Math.abs(i - 1.5) * 0.1, 0.045, 0.03, ['#8d6a42', '#a37f52'][i % 2]!, 'rinde');
  (quer ? schilfdach(b, x, y + h, z, t, w, first, true) : schilfdach(b, x, y + h, z, w, t, first));
}
/** Türöffnung mit einem Fell davor, das zur Seite gerafft ist. */
function felltuer(b: Bauer, x: number, y: number, z: number, h = 1.25, f = FELLE[0]!) {
  b.kasten(x, y + h / 2, z + 0.02, 0.78, h, 0.06, '#1f1712', 'glatt'); for (const s of [-1, 1]) stamm(b, [x + s * 0.45, y, z + 0.07], [x + s * 0.45, y + h + 0.12, z + 0.07], 0.07); stamm(b, [x - 0.6, y + h + 0.04, z + 0.08], [x + 0.6, y + h + 0.04, z + 0.08], 0.07);
  flaeche(b, (u, v) => { const o = v < 0.4 ? 0.34 + v * 0.3 : 0.46 + (v - 0.4) * 0.5; return [x - 0.4 + u * o * 0.95, y + 0.06 + v * (h - 0.06), z + 0.1 + Math.sin(u * 9) * 0.03]; }, 6, 4, (i) => ton(f, i % 2 ? 1 : 0.9), 'fell');
}
/** Tierhaut auf einem Rahmen, zum Trocknen gespannt. */
function gespannt(b: Bauer, x: number, z: number, dreh: number, f: string, g = 1) {
  const [c, s] = [Math.cos(dreh), Math.sin(dreh)]; const p = (a: number, y: number, v = 0): P => [x + (a * c + v * s) * g, y * g, z + (-a * s + v * c) * g];
  for (const k of [-1, 1]) stamm(b, p(k * 0.62, 0, 0.1), p(k * 0.55, 1.75, -0.12), 0.05 * g); for (const y of [0.32, 1.6]) stamm(b, p(-0.78, y, 0.07 - y * 0.11), p(0.78, y, 0.07 - y * 0.11), 0.042 * g);
  const form = (u: number) => 0.3 + 0.13 * Math.abs(Math.cos(u * Math.PI * 1.02)) + (u < 0.12 || u > 0.88 ? 0.05 : 0);
  flaeche(b, (u, v) => { const y = 0.45 + u * 1.02; return p((v * 2 - 1) * form(u), y, 0.09 - y * 0.12); }, 8, 4, (i, j) => (j === 0 || j === 3 ? ton(f, 0.78) : ton(f, 1 + (i % 2) * 0.05)), 'fell');
  for (const u of [0.04, 0.35, 0.65, 0.96]) for (const k of [-1, 1]) { const y = 0.45 + u * 1.02; strich(b, p(k * form(u), y, 0.09 - y * 0.12), p(k * 0.59, y + (u > 0.5 ? 0.08 : -0.06), 0.08 - y * 0.12), 0.01 * g, SEIL, 'stoff', 3); }
}
const topf = (b: Bauer, x: number, y: number, z: number, g = 1, f = '#7a5038') => { b.rein(haut([[0, 0.06, 0.06], [0.08, 0.16, 0.16], [0.2, 0.2, 0.2], [0.32, 0.15, 0.15], [0.36, 0.16, 0.16], [0.4, 0.19, 0.19], [0.36, 0.13, 0.13], [0.3, 0.12, 0.12]], 9), f, 'glatt', [x, y, z], [0, 0, 0], [g, g, g]); for (const h of [0.24, 0.28]) b.rein(new THREE.TorusGeometry((0.19 - (h - 0.24) * 0.6) * g, 0.012 * g, 3, 8), KNOCHEN, 'glatt', [x, y + h * g, z], [H, 0, 0]); };
const korb = (b: Bauer, x: number, y: number, z: number, g: number, voll: string, art: Stoff = 'laub') => { for (let i = 0; i < 4; i++) b.rolle((0.24 + i * 0.022) * g, (0.225 + i * 0.022) * g, 0.085 * g, i % 2 ? '#b98f55' : '#9c7440', 'fell', [x, y + (0.05 + i * 0.08) * g, z], [0, 0, 0], 9); for (let i = 0; i < 6; i++) korn(b, 0.095 * g, ton(voll, 0.9 + (i % 3) * 0.1), art, x + Math.cos(i * 1.05) * 0.14 * g, y + 0.36 * g, z + Math.sin(i * 1.05) * 0.14 * g); };
/** Ring aus Steinen, Holzscheite, züngelnde Flammen. */
export function feuerstelle(b: Bauer, x: number, z: number, r = 0.6, gross = 1) {
  b.rolle(r * 0.9, r, 0.06, '#3a332c', 'sand', [x, 0.09, z], [0, 0, 0], 14);
  for (let i = 0; i < 9; i++) { const w = i * 0.698; fels(b, x + Math.cos(w) * r, 0.1, z + Math.sin(w) * r, [0.17, 0.13, 0.15], 300 + i, { farbe: '#8f887a', fein: 1, moos: 0 }); }
  for (let i = 0; i < 5; i++) { const w = i * 1.257; stamm(b, [x + Math.cos(w) * r * 0.75, 0.13, z + Math.sin(w) * r * 0.75], [x - Math.cos(w) * 0.05, 0.42 * gross, z - Math.sin(w) * 0.05], 0.06, i % 2 ? '#4a3628' : '#6f5238'); }
  for (let i = 0; i < 6; i++) { const w = i * 1.05; const h = (0.55 + ((i * 5) % 3) * 0.2) * gross; const d = i ? 0.17 * gross : 0; bewegt(b, { art: 'hub', p: [0, 0], tempo: 5 + (i % 3) * 1.3, weite: 0.13 * gross, versatz: i * 1.7 }, () => b.rein(haut([[0, 0.03, 0.03], [h * 0.25, 0.13 * gross, 0.13 * gross], [h * 0.6, 0.075 * gross, 0.075 * gross, 0.03], [h, 0.008, 0.008, -0.02]], 7), ['#ffd45a', '#ff9a2c', '#ff6a1c'][i % 3]!, 'leuchte', [x + Math.cos(w) * d, 0.16, z + Math.sin(w) * d])); }
  schlotMerken(b, x, 1.1 * gross, z);
}
const wer = (b: Bauer, x: number, z: number, w: 0 | 1 | 2 | 3, dreh = 0, y = 0.05, x2: Parameters<typeof mensch>[4] = { steht: true }) => { const m = new Bauer(0, true); mensch(m, -2, w, x * 3 + z, x2); b.aufnehmen(m.eins(), x, y, z, 0.8, dreh); };
/** Scheite, sauber gestapelt. */
const scheite = (b: Bauer, x: number, z: number, n = 4, lang = 1, dreh = 0) => { for (let r = 0; r < 3; r++) for (let i = 0; i < n - r; i++) { const o = (i - (n - r - 1) / 2) * 0.24; b.rolle(0.11, 0.12, lang, ['#7d5a3a', '#6b4c30', '#8a6844'][(i + r) % 3]!, 'rinde', [x + Math.sin(dreh) * o, 0.17 + r * 0.2, z + Math.cos(dreh) * o], [0, dreh, H], 7); } };
/** Ein Zaun aus Pfählen und Weidenruten. */
export function flechtzaun(b: Bauer, x0: number, z0: number, x1: number, z1: number, h = 0.62) {
  const l = Math.hypot(x1 - x0, z1 - z0); const n = Math.max(2, Math.round(l / 0.55)); const at = (i: number): P => [x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n]; const [qx, qz] = [(-(z1 - z0) / l) * 0.05, ((x1 - x0) / l) * 0.05];
  for (let i = 0; i <= n; i++) { const [x, , z] = at(i); b.rolle(0.04, 0.05, h + 0.2 + (i % 3) * 0.05, PFOSTEN, 'rinde', [x, (h + 0.2) / 2, z], [0, 0, (i % 2 ? 1 : -1) * 0.03], 5); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const s = (i + r) % 2 ? 1 : -1; const [p, q] = [at(i), at(i + 1)]; const y = 0.14 + r * (h / 4.2); strich(b, [p[0] - qx * s, y, p[2] - qz * s], [q[0] + qx * s, y + 0.02, q[2] + qz * s], 0.036, r % 2 ? '#a07c50' : '#8a6840', 'rinde', 4); }
}
/** Einbaum: außen Rinde und Holz, innen dunkel ausgebrannt. */
export function einbaum(b: Bauer, x: number, y: number, z: number, l = 3.4, dreh = 0, f = '#8a6440') {
  const [c, s] = [Math.cos(dreh), Math.sin(dreh)]; const w = (u: number) => 0.34 * Math.pow(Math.max(0.02, Math.sin(Math.PI * (0.05 + u * 0.9))), 0.4);
  const ort = (a: number, h: number, u: number): P => { const v = (u - 0.5) * l; return [x + a * c + v * s, y + h, z - a * s + v * c]; };
  const heben = (u: number) => 0.2 * Math.pow(Math.abs(u - 0.5) * 2, 3);
  flaeche(b, (u, v) => { const a = (v - 0.5) * Math.PI; return ort(Math.sin(a) * w(u), 0.38 - Math.cos(a) * 0.38 + heben(u), u); }, 14, 8, (i, j) => ton(f, 0.9 + ((i * 3 + j) % 3) * 0.08), 'rinde', 0);
  flaeche(b, (u, v) => { const a = (v - 0.5) * Math.PI * 0.94; const k = 0.8; return ort(Math.sin(a) * w(u) * k, 0.385 - Math.cos(a) * 0.29 + heben(u), u); }, 14, 6, (i) => (i < 1 || i > 12 ? '#a37c50' : '#4d3826'), 'holz', 0);
  for (const k of [-1, 1]) for (let i = 0; i < 12; i++) { const [p, q] = [i / 12, (i + 1) / 12]; strich(b, ort(k * w(p) * 0.92, 0.39 + heben(p), p), ort(k * w(q) * 0.92, 0.39 + heben(q), q), 0.035, '#b98f60', 'holz', 4); }
}
const paddel = (b: Bauer, p: P, q: P) => { strich(b, p, q, 0.025, '#b98f60', 'holz', 5); const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]].map((v) => v * 0.22) as P; strich(b, q, [q[0] + d[0], q[1] + d[1], q[2] + d[2]], 0.085, '#a87b4f', 'holz', 4, 0.03); };
/** Geschnitzter Pfahl mit Gesicht, obenauf ein Kauz. Er steht am Hafen und am Feuerplatz. */
function schnitzpfahl(b: Bauer, x: number, z: number, h = 3) {
  b.rolle(0.19, 0.23, h, '#8a6440', 'rinde', [x, h / 2, z], [0, 0, 0], 10); for (const y of [h * 0.35, h * 0.62, h - 0.12]) b.rolle(0.225, 0.225, 0.1, ['#b5432a', '#e2ad3b', '#2f6a78'][Math.round(y) % 3]!, 'glatt', [x, y, z], [0, 0, 0], 10);
  const y = h * 0.8; for (const s of [-1, 1]) { b.kugel(0.06, KNOCHEN, 'glatt', [x + s * 0.08, y + 0.08, z + 0.18], [1, 1, 0.5]); b.kugel(0.028, '#1f1712', 'glatt', [x + s * 0.08, y + 0.08, z + 0.21]); } b.kasten(x, y - 0.02, z + 0.21, 0.07, 0.2, 0.07, '#a37c50', 'holz'); b.kasten(x, y - 0.18, z + 0.19, 0.2, 0.05, 0.05, '#b5432a', 'glatt');
  // Obenauf ein geschnitzter Kauz mit runden Augen und Schnabel.
  b.rolle(0.25, 0.25, 0.07, '#8a6440', 'holz', [x, h + 0.03, z], [0, 0, 0], 10); b.rein(haut([[0, 0.13, 0.12], [0.18, 0.18, 0.16], [0.34, 0.14, 0.13], [0.42, 0.16, 0.14], [0.52, 0.12, 0.11], [0.58, 0.04, 0.04]], 9), '#a37c50', 'rinde', [x, h + 0.05, z]);
  for (const s of [-1, 1]) { b.kugel(0.055, '#e2ad3b', 'glatt', [x + s * 0.065, h + 0.5, z + 0.11], [1, 1, 0.5]); b.kugel(0.026, '#1f1712', 'glatt', [x + s * 0.065, h + 0.5, z + 0.14]); strich(b, [x + s * 0.08, h + 0.56, z + 0.03], [x + s * 0.13, h + 0.7, z + 0.01], 0.035, '#8a6440', 'holz', 4, 0.008); b.rein(haut([[0, 0.05, 0.09], [0.3, 0.04, 0.07]], 6), '#8a6440', 'rinde', [x + s * 0.17, h + 0.08, z - 0.01], [0, 0, s * -0.12]); }
  strich(b, [x, h + 0.45, z + 0.14], [x, h + 0.38, z + 0.2], 0.03, '#d98b2f', 'glatt', 4, 0.008);
}

export function haus(b: Bauer, v: number) {
  boden(b, 2, 2);
  if (v) {
    // Zwei runde Hütten mit Kegeldach, dazwischen der Platz zum Arbeiten.
    const rund = (x: number, z: number, r: number, h: number) => {
      b.rein(new THREE.CylinderGeometry(r, r * 1.03, h, 20, 1, true), LEHM, 'putz', [x, h / 2, z]); for (let i = 0; i < 14; i++) { const w = i * 0.449 + 0.1; if (Math.cos(w) > 0.93) continue; stamm(b, [x + Math.sin(w) * r * 1.02, 0, z + Math.cos(w) * r * 1.02], [x + Math.sin(w) * r, h + 0.05, z + Math.cos(w) * r], 0.06); }
      for (let i = 0; i < 4; i++) { const u = i / 4; b.rein(new THREE.CylinderGeometry((r + 0.55) * (1 - u - 0.22), (r + 0.5) * (1 - u) + 0.03, (r * 1.55) / 3.4, 20, 1), ton(SCHILF, [0.84, 1, 0.9, 1.05][i]!), 'fell', [x, h - 0.12 + u * r * 1.5 + 0.2, z]); }
      const o = h + r * 1.56; for (let i = 0; i < 5; i++) stamm(b, [x, o - 0.35, z], [x + Math.cos(i * 1.257) * 0.22, o + 0.45, z + Math.sin(i * 1.257) * 0.22], 0.035); bindung(b, x, o - 0.02, z, 0.15);
    };
    rund(-0.7, -0.8, 1.55, 1.35); felltuer(b, -0.55, 0.02, 0.78, 1.15, FELLE[1]); schlotMerken(b, -0.7, 4, -0.8); rund(1.85, -1.5, 0.8, 0.95);
    gespannt(b, 1.85, 0.9, 0.35, FELLE[1]!); feuerstelle(b, 0.55, 1.95, 0.42, 0.8); topf(b, -1.6, 0.05, 1.5); topf(b, -2, 0.05, 1.85, 0.75, '#8f6242'); korb(b, -1.2, 0.05, 2.1, 0.9, '#b5432a'); wer(b, -0.35, 1.9, 1, 1.2); return;
  }
  // Rechteckiges Haus auf niedrigen Pfosten, wie sie am Bodensee standen.
  for (const x of [-1.95, -0.65, 0.65, 1.95]) for (const z of [-1.75, 0.95]) stamm(b, [x, -0.1, z], [x, 0.5, z], 0.11); for (let i = 0; i < 10; i++) b.rolle(0.09, 0.09, 4.4, ['#8a6844', '#75563a', '#987450'][i % 3]!, 'rinde', [0, 0.46, -1.75 + i * 0.36], [0, 0, H], 6);
  lehmhaus(b, 0, 0.54, -0.55, 3.5, 1.3, 2.4, 1.9); felltuer(b, -0.7, 0.54, 0.66, 1.15); b.kasten(0.85, 1.35, 0.68, 0.42, 0.32, 0.05, '#1f1712', 'glatt'); for (const s of [-1, 1]) stamm(b, [0.85 + s * 0.26, 1.12, 0.71], [0.85 + s * 0.26, 1.58, 0.71], 0.04);
  for (let i = 0; i < 3; i++) stamm(b, [-1.05, 0.14 + i * 0.17, 1.72 - i * 0.2], [-0.35, 0.14 + i * 0.17, 1.72 - i * 0.2], 0.07); schlotMerken(b, 0.9, 3.9, -0.5);
  scheite(b, 1.6, 1.9, 5, 1.1); topf(b, -2, 0.05, 1.55); topf(b, -2.35, 0.05, 1.95, 0.7, '#8f6242'); korb(b, -1.6, 0.05, 2.2, 0.85, '#6f8a3a'); for (let i = 0; i < 6; i++) b.rein(haut([[0, 0.02, 0.02], [0.2, 0.05, 0.03], [0.4, 0.01, 0.01]], 6), ['#c9a55c', '#8fa05a'][i % 2]!, 'fell', [1 + i * 0.2, 1.55, 0.82], [Math.PI, 0, 0]); pflanzen(b, 'strauch', 2.45, 0, 0.6, 0.5, 0.6, 2);
}

/** Das Wunder der Steinzeit: ein Kreis, der die Sonne misst. Vorbild ist Stonehenge, hier halb so groß. 0 ist das Fundament, 3 ist fertig. */
export function steinkreis(b: Bauer, stufe: number) {
  b.rein(new THREE.CylinderGeometry(5.75, 5.85, 0.16, 44), '#86a04a', 'gras', [0, 0.03, 0]); b.rein(new THREE.TorusGeometry(5.35, 0.24, 6, 48), '#cfc7b2', 'sand', [0, 0.02, 0], [H, 0, 0], [1, 1, 0.75]); b.rein(new THREE.CylinderGeometry(3.6, 3.7, 0.05, 36), '#a08c5e', 'sand', [0, 0.13, 0]);
  const [n, r, hoch] = [12, 3.35, 2.75]; const ort = (i: number, k = r): [number, number, number] => { const w = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(w) * k, Math.cos(w) * k, w]; };
  const stein = (x: number, z: number, w: number, br: number, h: number, t: number, saat: number, kipp = 0) => { b.rein(haut([[-0.25, br * 0.54, t * 0.56], [h * 0.25, br * 0.52, t * 0.5, ((saat % 3) - 1) * 0.03], [h * 0.7, br * 0.5, t * 0.48, ((saat % 5) - 2) * 0.02], [h - 0.05, br * 0.45, t * 0.42], [h, br * 0.38, t * 0.34]], 14, 'y', 3.4), ['#a7a293', '#9a958a', '#b0a996'][saat % 3]!, 'stein', [x, 0.1, z], [kipp, w, 0], [1, 1, 1], '#7f7b6c'); for (let i = 0; i < 2; i++) b.rein(new THREE.SphereGeometry(0.13 + (saat % 3) * 0.04, 6, 4), i ? '#8f8f68' : '#b3ae90', 'stein', [x + Math.sin(w + (i ? 0.4 : -0.5)) * t * 0.5, 0.35 + ((saat * 7 + i * 5) % 9) * 0.2, z + Math.cos(w + (i ? 0.4 : -0.5)) * t * 0.5], [0, w, 0], [1.2, 0.8, 0.22]); };
  const sturz = (x: number, y: number, z: number, w: number, l: number, saat: number) => b.rein(haut([[-l / 2, 0.24, 0.17], [-l / 2 + 0.08, 0.3, 0.22], [l / 2 - 0.08, 0.3, 0.22], [l / 2, 0.24, 0.17]], 12, 'z', 3.6), ['#aaa596', '#9f9a8d'][saat % 2]!, 'stein', [x, y, z], [0, w + H, 0], [1, 1, 1], '#7f7b6c');
  // Bauleute ziehen einen Stein auf Rollen heran.
  const schlitten = (x: number, z: number) => { for (let i = 0; i < 5; i++) b.rolle(0.13, 0.13, 1.5, '#8a6844', 'rinde', [x + 0.55 * i - 1, 0.24, z], [H, 0, 0], 8); b.kasten(x, 0.44, z, 2.5, 0.12, 1.1, '#7d5a3a', 'rinde'); b.rein(haut([[-1.15, 0.36, 0.24], [-1.05, 0.44, 0.3], [1.05, 0.42, 0.29], [1.15, 0.34, 0.22]], 14, 'z', 3.4), '#aaa596', 'stein', [x, 0.8, z], [0, H, 0]); for (const s of [-0.3, 0.3]) { strich(b, [x + 1.2, 0.6, z + s], [x + 2.9, 0.98, z + s * 1.6], 0.025, SEIL, 'stoff', 4); wer(b, x + 2.5, z + s * 1.9, s > 0 ? 0 : 2, H, 0.08, { steht: true, arme: [{ y: 1.4, knie: 1.14, ruhe: 0.5, beugt: -0.4 }, { y: 1.4, knie: 1.14, ruhe: 0.5, beugt: -0.4 }] }); } };
  if (stufe < 1) {
    for (let i = 0; i < n; i++) { const [x, z] = ort(i); b.rolle(0.045, 0.05, 0.9, PFOSTEN, 'rinde', [x, 0.5, z], [0, 0, 0], 5); b.rolle(0.32, 0.36, 0.05, '#5e4a30', 'sand', [x * 1.0, 0.17, z], [0, 0, 0], 10); const [u, v] = ort(i + 1); strich(b, [x, 0.8, z], [u, 0.8, v], 0.014, SEIL, 'stoff', 3); }
    schlitten(-1.4, 4.35); wer(b, 0.4, 0.3, 1, 2.6); stamm(b, [0, 0, 0], [0, 1.6, 0], 0.06); haufen(b, 4.2, -2.6, 0.7, 0.6, '#cfc7b2', 401); return;
  }
  const steht = stufe === 1 ? 6 : n;
  for (let i = 0; i < steht; i++) { const [x, z, w] = ort(i + 3); stein(x, z, w, 0.98, hoch, 0.62, i + 1); }
  if (stufe === 1) {
    for (let i = steht; i < n; i++) { const [x, z] = ort(i + 3); b.rolle(0.5, 0.56, 0.05, '#5e4a30', 'sand', [x, 0.17, z], [0, 0, 0], 12); }
    // Ein Stein wird gerade aufgerichtet.
    const [x, z, w] = ort(steht + 3); b.rein(haut([[0, 0.5, 0.32], [2.6, 0.42, 0.28]], 12, 'y', 3.4), '#aaa596', 'stein', [x, 0.15, z], [-0.75, w, 0]); for (const s of [-0.4, 0.4]) strich(b, [x + s, 1.9, z - 0.3], [x + s * 2, 0.6, z + 2.4], 0.022, SEIL, 'stoff', 4);
    schlitten(-0.4, 4.45); wer(b, 1.1, 0.4, 1, 0.4); return;
  }
  // Die fünf Tore im Inneren, das höchste hinten.
  const tor = (w: number, k: number, h: number, saat: number) => { const [x, z] = [Math.sin(w) * k, Math.cos(w) * k]; for (const s of [-0.55, 0.55]) stein(x + Math.cos(w) * s, z - Math.sin(w) * s, w, 0.72, h, 0.52, saat + (s > 0 ? 1 : 0)); sturz(x, h + 0.3, z, w, 1.95, saat); };
  if (stufe === 2) {
    for (let i = 0; i < 4; i++) { const [p, q] = [ort(i + 3), ort(i + 4)]; sturz((p[0] + q[0]) / 2, hoch + 0.3, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 1.85, i); }
    tor(Math.PI, 1.9, 3.3, 21);
    // Rampe aus Erde und Bohlen: So kam der Deckstein nach oben.
    const [x, z] = ort(8); for (const y of [0.4, 1.1, 1.8, 2.5]) for (let j = 0; j < 3; j++) { b.rolle(0.13, 0.13, 1.9, '#8a6844', 'rinde', [x * 1.18, y, z * 1.18 + (j - 1) * 0.55], [0, 0, H], 7); b.rolle(0.13, 0.13, 1.5, '#75563a', 'rinde', [x * 1.18 + (j - 1) * 0.7, y + 0.3, z * 1.18], [H, 0, 0], 7); }
    schlitten(-1, 4.5); return;
  }
  for (let i = 0; i < n; i++) { const [p, q] = [ort(i), ort(i + 1)]; const w = p[2] + Math.PI / n; sturz((p[0] + q[0]) / 2, hoch + 0.3, (p[1] + q[1]) / 2, w, 1.85, i); }
  tor(Math.PI, 1.95, 3.7, 21); for (const s of [-1, 1]) { tor(Math.PI + s * 1.05, 2, 3.2, 24 + s); tor(Math.PI + s * 2.02, 2.05, 2.7, 28 + s); }
  // Altarstein in der Mitte, davor der Weg der Sonne mit dem Fersenstein.
  b.rein(haut([[-0.8, 0.3, 0.16], [0.8, 0.28, 0.14]], 12, 'z', 3.4), '#8f8a99', 'stein', [0, 0.28, 0.1], [0, H, 0]); b.rolle(0.34, 0.4, 0.05, '#ffdf8a', 'leuchte', [0, 0.46, 0.1], [0, 0, 0], 16);
  for (let i = 0; i < 5; i++) b.kasten(0, 0.14, 1.7 + i * 0.85, 1.1, 0.05, 0.6, '#cbbf9a', 'platten', (i % 2) * 0.05); stein(0.9, 5.1, 0.3, 0.8, 1.7, 0.6, 33, 0.12);
  for (const s of [-1, 1]) { const [x, z] = [s * 2.3, 4.75]; stamm(b, [x, 0, z], [x, 1.5, z], 0.06); b.rolle(0.15, 0.09, 0.24, '#6b4a30', 'rinde', [x, 1.55, z], [0, 0, 0], 8); bewegt(b, { art: 'hub', p: [0, 0], tempo: 6, weite: 0.08, versatz: s }, () => b.rein(haut([[0, 0.05, 0.05], [0.14, 0.11, 0.11], [0.45, 0.01, 0.01]], 7), '#ffb03a', 'leuchte', [x, 1.65, z])); }
  for (const [x, z, m] of [[-4.6, 1.2, 'blume0'], [4.5, 1.6, 'blume2'], [-4.4, -2, 'blume2'], [4.6, -1.6, 'blume0'], [-3, 4.1, 'grasbusch'], [3.2, 3.9, 'grasbusch'], [1.5, -4.6, 'blume0']] as const) pflanzen(b, m, x, 0.1, z, 0.9);
}

/** Was in der Steinzeit gebaut wird. */
export const BAUTEN: Partial<Record<Art, (b: Bauer) => void>> = {
  /** Bootsplatz: Halle auf Pfählen, halb über dem Wasser, davor liegen Einbäume. */
  kontor(b) {
    for (const x of [-4, -2, 0, 2, 4]) for (const z of [-3.9, -1.3, 1.3, 3.9]) stamm(b, [x, -2.7, z], [x, 0.02, z], 0.16); for (let i = 0; i < 24; i++) b.rolle(0.17, 0.17, 8.8, ['#8a6844', '#75563a', '#987450'][i % 3]!, 'rinde', [0, -0.12, -4.1 + i * 0.36], [0, 0, H], 6);
    lehmhaus(b, -1.1, 0.05, -1.9, 5.6, 1.6, 3.4, 2.7); felltuer(b, -1.1, 0.05, -0.18, 1.35, FELLE[2]); schlotMerken(b, 0.6, 4.6, -1.9); for (const x of [-3, 0.8]) { b.kasten(x, 1.05, -0.17, 0.5, 0.36, 0.05, '#1f1712', 'glatt'); stamm(b, [x - 0.36, 0.84, -0.12], [x + 0.36, 0.84, -0.12], 0.04); }
    // Geweih am Giebel
    for (const s of [-1, 1]) { strich(b, [2.05, 3.1, -1.9 + s * 0.05], [2.2, 3.5, -1.9 + s * 0.42], 0.045, KNOCHEN, 'glatt', 5, 0.03); for (const u of [0.2, 0.42]) strich(b, [2.1, 3.1 + u * 0.95, -1.9 + s * u], [2.2, 3.1 + u * 0.95 + 0.32, -1.9 + s * (u + 0.05)], 0.028, KNOCHEN, 'glatt', 4, 0.008); }
    schnitzpfahl(b, 3.4, -3.2, 5.2); schnitzpfahl(b, 3.5, 3.4, 3); einbaum(b, 1.9, 0.06, 1.4, 3.6, 0.35); einbaum(b, 3.2, 0.06, 0.4, 3.2, 0.2, '#75563a'); paddel(b, [0.9, 0.12, 1.2], [0.5, 0.1, 2.7]);
    for (const [x, z, f] of [[-3.4, 1.5, 0], [-2.6, 1.9, 1], [-3.3, 2.5, 3]] as const) flaeche(b, (u, v) => [x + (u - 0.5) * 1.1, 0.12 + Math.sin(u * 7 + v * 5) * 0.03 + 0.05, z + (v - 0.5) * 0.75], 5, 4, (i, j) => ton(FELLE[f]!, 0.92 + ((i + j) % 2) * 0.12), 'fell'); korb(b, -1.7, 0.06, 1.7, 1.1, '#e8952a', 'lack'); korb(b, -1, 0.06, 2.3, 1, '#c9a55c'); topf(b, -0.3, 0.06, 1.7, 1.2); topf(b, -2, 0.06, 2.9); wer(b, 0, 3.2, 0, 0.4);
  },
  /** Feuerplatz: In der Mitte brennt es, ringsum liegen auf Fellen die Dinge zum Tauschen. */
  markt(b) {
    boden(b, 3, 3, '#a38a5e'); feuerstelle(b, 0, 0.1, 0.95, 1.5);
    for (let i = 0; i < 6; i++) { const w = i * 1.047 + 0.52; const [x, z] = [Math.sin(w) * 2.15, 0.1 + Math.cos(w) * 2.15]; b.rolle(0.2, 0.22, 1.5, '#8a6844', 'rinde', [x, 0.24, z], [0, w, H], 8); }
    const auslage = (x: number, z: number, d: number, f: number, was: () => void) => { const [c, s] = [Math.cos(d), Math.sin(d)]; flaeche(b, (u, v) => { const [a, q] = [(u - 0.5) * 1.7, (v - 0.5) * 1.15]; const rund = 1 - 0.12 * Math.sin(u * 9) * Math.sin(v * 7); return [x + (a * c + q * s) * rund, 0.13 + Math.sin(u * 6) * 0.02, z + (-a * s + q * c) * rund]; }, 6, 4, (i, j) => ton(FELLE[f]!, 0.92 + ((i + j) % 2) * 0.1), 'fell', 1); was(); };
    auslage(-3.1, 2.7, 0.4, 1, () => { for (let i = 0; i < 7; i++) korn(b, 0.09 + (i % 3) * 0.02, '#e8952a', 'lack', -3.6 + (i % 4) * 0.3, 0.2, 2.5 + Math.floor(i / 4) * 0.34); }); auslage(0, 3.6, 0, 3, () => { for (const [x, g] of [[-0.55, 0.8], [0, 1], [0.5, 0.7]] as const) topf(b, x, 0.14, 3.55, g); }); auslage(3.1, 2.7, -0.4, 2, () => { for (let i = 0; i < 4; i++) { b.rolle(0.02, 0.026, 0.62, '#a37c50', 'holz', [2.65 + i * 0.3, 0.2, 2.75], [H, 0, 0.2], 5); b.rein(haut([[-0.1, 0.03, 0.04], [0, 0.07, 0.05], [0.13, 0.09, 0.012]], 8, 'z'), '#6d7a72', 'lack', [2.7 + i * 0.3, 0.24, 2.45], [0, H, 0]); } });
    const dachlein = (x: number, z: number, f: string) => { for (const s of [-1, 1]) { stamm(b, [x + s * 1.1, 0, z + 0.6], [x + s * 1.1, 1.72, z + 0.6], 0.07); stamm(b, [x + s * 1.1, 0, z - 0.7], [x + s * 1.1, 2.1, z - 0.7], 0.07); bindung(b, x + s * 1.1, 1.6, z + 0.6); } flaeche(b, (u, v) => [x + (u - 0.5) * 2.5, 1.62 + v * 0.5 - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.16, z + 0.75 - v * 1.6], 7, 5, (i, j) => ton(f, 0.9 + ((i * 2 + j) % 3) * 0.08), 'fell'); };
    dachlein(-2.8, -2.8, FELLE[1]!); korb(b, -3.4, 0.05, -2.6, 1.2, '#b5432a'); korb(b, -2.7, 0.05, -2.5, 1.1, '#6f8a3a'); korb(b, -2, 0.05, -2.6, 1.1, '#c9a55c'); dachlein(2.8, -2.8, FELLE[0]!); for (let i = 0; i < 4; i++) b.rolle(0.16, 0.16, 1, FELLE[i]!, 'fell', [2.3 + i * 0.36, 0.22, -2.6], [H, 0, 0], 9);
    schnitzpfahl(b, 0, -3.5, 3.6); wer(b, -2, 1.7, 1, 0.9); wer(b, 1.9, 2, 0, -0.5); gespannt(b, 3.8, 0.2, -0.9, FELLE[3]!);
  },
  /** Holzsammler: Mit Steinbeilen fällt man Bäume, dahinter wird ein Einbaum ausgehöhlt. */
  holz(b) {
    boden(b, 2, 2, '#8d7650'); lehmhaus(b, -1, 0.02, -1.2, 2.7, 1.1, 2, 1.5, false, '#a5875c'); felltuer(b, -1, 0.02, -0.18, 1.02); schlotMerken(b, -0.4, 3, -1.2);
    scheite(b, 1.7, -1.6, 5, 1.7, 0.1); einbaum(b, 0.6, 0.12, 2, 3.6, H, '#8a6844'); for (const x of [-0.8, 2]) b.rolle(0.12, 0.12, 0.9, '#6b4c30', 'rinde', [x, 0.12, 2], [H, 0, 0], 7); for (let i = 0; i < 9; i++) b.kasten(-0.4 + (i % 5) * 0.5, 0.06, 1.2 + (i % 3) * 0.12, 0.14, 0.03, 0.08, '#dcb98a', 'holz', i);
    b.rolle(0.3, 0.34, 0.5, '#8a6844', 'rinde', [1.6, 0.25, 0.2], [0, 0, 0], 9); b.rolle(0.028, 0.034, 0.85, '#a37c50', 'holz', [1.8, 0.75, 0.2], [0, 0, -0.55], 6); b.rein(haut([[-0.14, 0.05, 0.06], [0.04, 0.05, 0.08], [0.2, 0.012, 0.1]], 8, 'z'), '#6d7a72', 'lack', [1.6, 0.52, 0.22], [H, 0, 0]);
    wer(b, 0.2, 1.1, 0, 0.3, 0.05, { steht: true, arme: [{ y: 1.4, knie: 1.14, ruhe: -0.9, beugt: -0.6 }, { y: 1.4, knie: 1.14, ruhe: -0.9, beugt: -0.6 }] });
  },
  /** Pfahlbau über dem Wasser, mit Fischgestell und Einbaum. */
  fischer(b) {
    for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const z of [-2.4, 0, 2.4]) stamm(b, [x, -2.4, z], [x * 0.98, 0.05, z], 0.13); for (let i = 0; i < 16; i++) b.rolle(0.16, 0.16, 5.5, ['#8a6844', '#75563a', '#987450'][i % 3]!, 'rinde', [0, -0.1, -2.6 + i * 0.35], [0, 0, H], 6);
    lehmhaus(b, -0.6, 0.06, -1.1, 3, 1.25, 2.2, 1.8, true, '#a88c62'); felltuer(b, -0.6, 0.06, 0.04, 1.15, FELLE[3]); schlotMerken(b, -0.6, 3.5, -1.1);
    for (const x of [-2.3, 0.5]) { stamm(b, [x - 0.3, 0, 1.75], [x + 0.1, 1.7, 1.95], 0.05); stamm(b, [x + 0.3, 0, 2.15], [x - 0.1, 1.7, 1.95], 0.05); bindung(b, x, 1.55, 1.95, 0.1); } for (const y of [1.55, 1]) stamm(b, [-2.6, y, 1.95], [0.8, y, 1.95], 0.035); for (let i = 0; i < 12; i++) b.rein(haut([[-0.2, 0.01, 0.05], [-0.12, 0.025, 0.02], [0.05, 0.05, 0.07], [0.2, 0.01, 0.02]], 7), i % 3 ? '#a9bcc4' : '#c9a58a', 'lack', [-2.3 + (i % 6) * 0.5, i < 6 ? 1.3 : 0.76, 1.97]);
    einbaum(b, 1.9, 0.08, 0.2, 3.4, 0.12); paddel(b, [1.5, 0.5, -0.7], [2.2, 0.5, 0.6]); flaeche(b, (u, v) => [1.1 + u * 1.3, 1.35 - v * 1.1 + Math.sin(u * Math.PI) * -0.18, -2.1 + Math.sin(u * 8 + v * 4) * 0.05], 7, 6, (i, j) => ((i + j) % 2 ? '#c9b484' : '#a08f68'), 'stoff'); for (const x of [1.1, 2.4]) stamm(b, [x, 0, -2.1], [x, 1.45, -2.1], 0.05); korb(b, 0.75, 0.08, 1.1, 0.9, '#a9bcc4', 'lack'); wer(b, 1.1, 2.3, 2, 0.9);
  },
  /** Ackerhof: Langhaus, Kornspeicher auf Stelzen und der Mahlstein davor. */
  hof(b) {
    boden(b, 3, 2, '#a89060'); lehmhaus(b, -1.5, 0.02, -0.9, 5, 1.35, 2.5, 2.1); felltuer(b, -2.3, 0.02, 0.36, 1.2, FELLE[1]); felltuer(b, 0.1, 0.02, 0.36, 1.2, FELLE[2]); schlotMerken(b, -1.5, 3.9, -0.9);
    for (const x of [2.2, 3.7]) for (const z of [-1.9, -0.5]) { stamm(b, [x, 0, z], [x, 1.05, z], 0.1); b.rolle(0.26, 0.26, 0.07, '#a7a293', 'stein', [x, 1.08, z], [0, 0, 0], 10); } b.kasten(2.95, 1.2, -1.2, 2, 0.14, 1.9, '#75563a', 'rinde'); b.kasten(2.95, 1.75, -1.2, 1.7, 0.95, 1.6, '#a37f52', 'rinde'); schilfdach(b, 2.95, 2.22, -1.2, 1.7, 1.6, 1.2); b.kasten(2.95, 1.7, -0.38, 0.5, 0.6, 0.05, '#1f1712', 'glatt'); for (let i = 0; i < 4; i++) stamm(b, [2.7, 0.2 + i * 0.26, 0.42 - i * 0.18], [3.2, 0.2 + i * 0.26, 0.42 - i * 0.18], 0.035);
    // Mahlstein: Körner darauf, der Läufer geht hin und her.
    b.rein(haut([[-0.42, 0.18, 0.1], [0, 0.26, 0.16], [0.42, 0.2, 0.14]], 12, 'z', 3), '#a7a293', 'stein', [0.9, 0.2, 1.6], [0.1, 0, 0]); bewegt(b, { art: 'hub', p: [0, 0.28], tempo: 3.4, weite: 0 }, () => b.rein(haut([[-0.2, 0.05, 0.05], [0, 0.08, 0.07], [0.2, 0.05, 0.05]], 9, 'z'), '#8d897c', 'stein', [0.9, 0.42, 1.5], [0, H, 0])); b.rolle(0.34, 0.3, 0.05, '#efe0b8', 'sand', [0.9, 0.1, 2.25], [0, 0, 0], 12);
    wer(b, 0.9, 1.05, 1, 0, -0.32, { steht: true, arme: [{ y: 1.4, knie: 1.14, ruhe: -0.8, beugt: -0.5 }, { y: 1.4, knie: 1.14, ruhe: -0.8, beugt: -0.5 }] }); korb(b, 1.7, 0.05, 1.8, 1.1, '#dcb95c', 'fell'); korb(b, 2.2, 0.05, 2.2, 0.9, '#dcb95c', 'fell'); topf(b, 0, 0.05, 1.7, 1.2); topf(b, -0.5, 0.05, 2.1); flechtzaun(b, -4.2, 2.6, -1.2, 2.6); flechtzaun(b, 2.9, 2.6, 4.2, 2.6);
    for (let i = 0; i < 5; i++) b.rein(new THREE.CylinderGeometry(0.17, 0.1, 0.85, 7, 2), i % 2 ? '#dcb95c' : '#cfa849', 'fell', [-3.7 + i * 0.42, 0.45, 1.5], [0.16, 0, (i - 2) * 0.06], [1, 1, 1], '#8f7430');
  },
  /** Feuersteingrube: helle Kreide mit dunklen Bändern, unten wird mit Geweihhacken gegraben. */
  steinbruch(b) {
    boden(b, 2, 2, '#cfc8b4'); fels(b, -1.2, 0, -1.7, [1.7, 2.1, 1.1], 71, { farbe: '#e6e0d0', baenke: 3.6, moos: 0.5 }); fels(b, 0.8, 0, -2, [1.2, 1.5, 0.8], 72, { farbe: '#ded7c5', baenke: 3, moos: 0.45 }); fels(b, -2.3, 0, -0.3, [0.6, 1, 0.8], 73, { farbe: '#e6e0d0', baenke: 2.6, moos: 0.4 });
    for (let i = 0; i < 9; i++) fels(b, -1.9 + i * 0.36, 0.55 + (i % 2) * 0.55, -0.72 - (i > 5 ? 0.5 : 0), [0.17, 0.1, 0.12], 420 + i, { farbe: '#3c4247', fein: 1, moos: 0 });
    b.rolle(0.95, 0.8, 0.08, '#8d8674', 'sand', [0.5, 0.09, 0.5], [0, 0, 0], 18); b.rein(new THREE.TorusGeometry(0.98, 0.16, 6, 20), '#d9d2bf', 'sand', [0.5, 0.08, 0.5], [H, 0, 0]); b.rolle(0.8, 0.8, 0.02, '#4a443a', 'sand', [0.5, 0.14, 0.5], [0, 0, 0], 18); for (const s of [-0.18, 0.18]) stamm(b, [0.9 + s, -0.1, 0.4], [1.35 + s, 1.4, -0.1], 0.045); for (let i = 0; i < 4; i++) stamm(b, [0.8 + i * 0.12, 0.25 + i * 0.32, 0.32 - i * 0.11], [1.2 + i * 0.12, 0.25 + i * 0.32, 0.32 - i * 0.11], 0.03);
    haufen(b, 2, 1.7, 0.62, 0.55, '#454b50', 440); for (const s of [0, 1]) { strich(b, [-0.6 + s * 0.4, 0.05, 2.1], [-0.9 + s * 0.4, 0.75, 1.7], 0.035, KNOCHEN, 'glatt', 5); strich(b, [-0.9 + s * 0.4, 0.75, 1.7], [-0.6 + s * 0.4, 0.95, 1.6], 0.028, KNOCHEN, 'glatt', 5, 0.008); }
    lehmhaus(b, -1.7, 0.02, 1.5, 1.6, 0.85, 1.3, 1.1, false, '#a5875c'); korb(b, 1.2, 0.05, 2.1, 1, '#454b50', 'lack'); wer(b, 0.3, 1.5, 0, 2.8, 0.05, { steht: true, arme: [{ y: 1.4, knie: 1.14, ruhe: -1.2, beugt: -0.5 }, { y: 1.4, knie: 1.14, ruhe: -1.2, beugt: -0.5 }] });
  },
  /** Jägerlager: Zelte aus Häuten, Felle auf Rahmen, daneben wacht der Hund. */
  jaeger(b) {
    boden(b, 2, 2, '#8f7d52');
    const zelt = (x: number, z: number, r: number, h: number, f: string) => { b.rein(new THREE.CylinderGeometry(0.16, r, h, 14, 4, true), f, 'fell', [x, h / 2, z], [0, 0.2, 0], [1, 1, 1], ton(f, 0.75)); for (let i = 0; i < 7; i++) { const w = i * 0.898 + 0.3; stamm(b, [x + Math.sin(w) * r * 1.02, 0, z + Math.cos(w) * r * 1.02], [x - Math.sin(w) * 0.26, h + 0.6, z - Math.cos(w) * 0.26], 0.035); } bindung(b, x, h + 0.04, z, 0.2); for (const y of [0.42, 0.62]) b.rein(new THREE.TorusGeometry(r * (1 - y) + 0.16 * y + 0.02, 0.028, 4, 22), y > 0.5 ? '#b5432a' : KNOCHEN, 'glatt', [x, h * y, z], [H, 0, 0]); const t = r * 0.8; b.viereck([x - 0.34, 0.05, z + r * 0.99], [x + 0.34, 0.05, z + r * 0.99], [x + 0.05, h * 0.52, z + t * 0.66], [x - 0.05, h * 0.52, z + t * 0.66], '#1f1712', 'glatt'); };
    zelt(-1, -1, 1.45, 3, '#c9a878'); schlotMerken(b, -1, 3.4, -1); zelt(1.7, -1.7, 0.95, 2.1, '#a98256'); gespannt(b, -1.75, 1.75, 0.25, FELLE[0]!); gespannt(b, 0, 1.95, -0.15, FELLE[1]!); gespannt(b, 2.2, 0.5, -0.7, FELLE[3]!, 0.85);
    for (let i = 0; i < 3; i++) b.rolle(0.17, 0.17, 0.95, FELLE[i]!, 'fell', [1.3 + i * 0.34, 0.2, 2.3], [H, 0, 0], 9); for (const s of [0, 1, 2]) { strich(b, [2.5, 0, 1.5], [2.2 + s * 0.2, 1.9, 1.3], 0.02, '#a37c50', 'holz', 5); b.rein(new THREE.ConeGeometry(0.045, 0.2, 5), '#454b50', 'lack', [2.19 + s * 0.2, 2, 1.29]); }
    hund(b, 0.95, 1.1, -0.5); wer(b, 0.4, 0.55, 0, 0.5);
  },
  /** Steinschleifer: ein offenes Dach, darunter fliegen die Funken. */
  werkbank(b) {
    boden(b, 2, 2, '#9a8a68'); for (const x of [-1.9, 0.9]) for (const z of [-1.9, 0.3]) { stamm(b, [x, 0, z], [x, 1.95, z], 0.1); bindung(b, x, 1.9, z, 0.13); } schilfdach(b, -0.5, 2, -0.8, 3, 2.5, 1.5); b.kasten(-0.5, 0.85, -1.9, 2.8, 1.7, 0.1, '#a37f52', 'rinde');
    b.rolle(0.26, 0.28, 2, '#8a6844', 'rinde', [-0.6, 0.55, -0.3], [0, 0, H], 9); b.kasten(-0.6, 0.8, -0.3, 1.9, 0.05, 0.42, '#b98f60', 'holz'); for (const x of [-1.3, 0.1]) b.rolle(0.12, 0.14, 0.5, PFOSTEN, 'rinde', [x, 0.25, -0.3], [0, 0, 0], 7);
    const beil = (x: number, y: number, z: number, d: number) => { b.rolle(0.022, 0.028, 0.72, '#a37c50', 'holz', [x, y, z], [H, 0, d], 6); b.rein(haut([[-0.1, 0.035, 0.04], [0, 0.06, 0.045], [0.15, 0.085, 0.01]], 9, 'z'), '#5f7a6c', 'lack', [x + Math.sin(d) * 0.3 + 0.06, y + 0.02, z - 0.26], [0, H, 0]); }; for (let i = 0; i < 4; i++) beil(-1.25 + i * 0.4, 0.86, -0.3, 0.2);
    // Schleifstein mit Wasser und der Schlagplatz: Bei jedem Schlag springen Funken.
    b.rein(haut([[-0.4, 0.2, 0.14], [0, 0.28, 0.18], [0.4, 0.2, 0.14]], 12, 'z', 3), '#b5a88e', 'stein', [1.9, 0.24, -0.7], [0, 0.3, 0]); topf(b, 2.4, 0.05, -0.1, 1, '#8f6242'); b.rolle(0.32, 0.36, 0.5, '#8a6844', 'rinde', [0.6, 0.25, 1.6], [0, 0, 0], 10); fels(b, 0.6, 0.58, 1.6, [0.17, 0.13, 0.15], 460, { farbe: '#3c4247', fein: 1, moos: 0 });
    bewegt(b, { art: 'hub', p: [0, 0], tempo: 5.2, weite: 0.32 }, () => { b.rein(new THREE.SphereGeometry(0.1, 8, 6), '#a7a293', 'stein', [0.6, 0.8, 1.6], [0, 0, 0], [1, 1.3, 1]); }); for (let i = 0; i < 5; i++) bewegt(b, { art: 'hub', p: [0, (i - 2) * 0.12], tempo: 5.2, weite: 0.3 + (i % 3) * 0.12, versatz: 0.5 + i * 0.1 }, () => b.kugel(0.016, '#ffd27a', 'leuchte', [0.6 + (i - 2) * 0.12, 0.7, 1.68]));
    wer(b, 0.6, 1.05, 2, 0, 0.02, { steht: true, arme: [{ y: 1.4, knie: 1.14, ruhe: -0.7, beugt: -0.9 }, { y: 1.4, knie: 1.14, ruhe: -0.5, beugt: -1.2 }] }); haufen(b, -1.9, 1.7, 0.55, 0.45, '#454b50', 470); for (let i = 0; i < 12; i++) b.kasten(0.1 + (i % 5) * 0.28, 0.06, 1.95 + Math.floor(i / 5) * 0.22, 0.1, 0.02, 0.06, '#5b6267', 'lack', i); korb(b, -0.7, 0.05, 2.2, 1, '#5b6267', 'lack'); scheite(b, 2.1, 2.1, 3, 0.9, 0.4);
  },
  /** Ausguck aus vier Stämmen, oben Wasserschläuche und ein Schleuderarm mit Schöpfkorb. */
  wachturm(b) {
    boden(b, 1, 1); for (const x of [-1, 1]) for (const z of [-1, 1]) { stamm(b, [x * 1.02, -0.1, z * 1.02], [x * 0.72, 4.5, z * 0.72], 0.13); fels(b, x * 1.02, 0.05, z * 1.02, [0.26, 0.18, 0.24], 480 + x * 2 + z, { farbe: '#a29b8a', fein: 1, moos: 0.2 }); bindung(b, x * 0.75, 4.05, z * 0.75, 0.17); }
    for (const [y, k] of [[1.3, 0.93], [3, 0.82]] as const) for (const s of [-1, 1]) { stamm(b, [-k, y - 0.75, s * k], [k - 0.08, y + 0.75, s * (k - 0.08)], 0.06); stamm(b, [k, y - 0.75, s * k], [-k + 0.08, y + 0.75, s * (k - 0.08)], 0.06); stamm(b, [s * k, y - 0.75, -k], [s * (k - 0.08), y + 0.75, k - 0.08], 0.06); bindung(b, 0, y, s * k, 0.1); }
    for (let i = 0; i < 9; i++) b.rolle(0.13, 0.13, 2.3, ['#8a6844', '#75563a', '#987450'][i % 3]!, 'rinde', [0, 4.35, -1.04 + i * 0.26], [0, 0, H], 6); for (const s of [-1, 1]) { for (const y of [4.75, 5.05]) { stamm(b, [-1.1, y, s * 1.05], [1.1, y, s * 1.05], 0.05); stamm(b, [s * 1.05, y, -1.1], [s * 1.05, y, 1.1], 0.05); } for (const t of [-1, 1]) stamm(b, [s * 1.02, 4.3, t * 1.02], [s * 0.98, 6.3, t * 0.98], 0.07); }
    for (let i = 0; i < 4; i++) { const u = i / 4; b.rein(new THREE.CylinderGeometry(1.75 * (1 - u - 0.2) + 0.02, 1.75 * (1 - u) + 0.04, 0.56, 4), ton(SCHILF, [0.85, 1, 0.92, 1.05][i]!), 'fell', [0, 6.4 + u * 1.6, 0], [0, H / 2, 0]); } for (let i = 0; i < 4; i++) stamm(b, [0, 7.7, 0], [Math.cos(i * H + 0.4) * 0.2, 8.45, Math.sin(i * H + 0.4) * 0.2], 0.03);
    // Schleuderarm: Der Korb taucht ins Fass und wirft das Wasser im Bogen.
    stamm(b, [0.35, 4.45, 0.55], [0.35, 5.35, 0.55], 0.07); strich(b, [0.35, 5.15, -0.35], [0.35, 5.75, 1.5], 0.045, '#a37c50', 'holz', 6); b.rolle(0.2, 0.12, 0.2, '#9c7440', 'fell', [0.35, 5.85, 1.55], [0.4, 0, 0], 9); b.rolle(0.15, 0.15, 0.02, '#5fb0c8', 'glas', [0.35, 5.93, 1.52], [0.4, 0, 0], 9);
    for (const x of [-0.75, -0.35]) { b.rein(haut([[0, 0.03, 0.03], [0.12, 0.17, 0.15], [0.42, 0.14, 0.13], [0.52, 0.04, 0.04]], 10), '#8a5a34', 'fell', [x, 4.75, 1.12]); } b.rolle(0.28, 0.24, 0.45, '#75563a', 'rinde', [0.6, 4.7, -0.6], [0, 0, 0], 11); b.rolle(0.24, 0.24, 0.02, '#4fa3bf', 'glas', [0.6, 4.93, -0.6], [0, 0, 0], 11);
    wer(b, -0.35, 0.1, 0, 0, 4.48, { steht: true, arme: [{ y: 1.4, knie: 1.14, beugt: -1.9, ruhe: -0.5 }, { y: 1.4, knie: 1.14, beugt: -0.5, ruhe: -1 }] }); for (const s of [-0.19, 0.19]) stamm(b, [1.12, 0, s + 0.1], [1.0, 4.4, s + 0.1], 0.04); for (let y = 0.3; y < 4.3; y += 0.36) stamm(b, [1.11 - y * 0.03, y, -0.12], [1.11 - y * 0.03, y, 0.32], 0.028);
  },
};
/** Der Hund war das erste Tier, das beim Menschen blieb. */
export function hund(b: Bauer, x: number, z: number, dreh = 0, f = '#a8794a') {
  const m = new Bauer(0, true); const t = (g: THREE.BufferGeometry, k: string, p: P, d: P = [0, 0, 0]) => m.rein(g, k, 'fell', p, d);
  t(haut([[-0.36, 0.09, 0.1, 0, 0.5], [-0.2, 0.12, 0.13, 0, 0.48], [0.1, 0.13, 0.16, 0, 0.47], [0.28, 0.1, 0.13, 0, 0.52]], 10, 'z'), f, [0, 0, 0]); t(haut([[-0.08, 0.07, 0.09], [0.08, 0.1, 0.1], [0.16, 0.06, 0.06, 0, -0.02], [0.3, 0.04, 0.04, 0, -0.04]], 10, 'z'), f, [0, 0.74, 0.34]); t(haut([[0, 0.08, 0.09], [0.24, 0.07, 0.08]], 8), f, [0, 0.5, 0.26], [0.5, 0, 0]);
  for (const s of [-1, 1]) { t(new THREE.ConeGeometry(0.04, 0.12, 5), ton(f, 0.7), [s * 0.065, 0.87, 0.34]); m.kugel(0.014, '#1f1712', 'glatt', [s * 0.05, 0.77, 0.5]); for (const l of [-0.26, 0.2]) t(haut([[0, 0.035, 0.045, 0, 0.02], [0.2, 0.03, 0.035], [0.45, 0.05, 0.06]], 7), ton(f, 0.9), [s * 0.075, 0, l]); } m.kugel(0.024, '#1f1712', 'glatt', [0, 0.72, 0.64]);
  t(haut([[0, 0.035, 0.035], [0.2, 0.045, 0.045, 0, -0.06], [0.36, 0.015, 0.015, 0, -0.02]], 7), f, [0, 0.55, -0.34], [-0.7, 0, 0]); b.aufnehmen(m.eins(), x, 0.04, z, 1, dreh);
}
/** Steine und ein paar Findlinge für den Straßenrand. */
export const findling = (b: Bauer) => brocken(b, '#a29b8a');
export { topf, korb, gespannt, schnitzpfahl, scheite, stamm, bindung, paddel, wer as jemand, FELLE, SEIL, KNOCHEN };
