import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { bewegt, haut } from './gelenk3d';
import { pflanzen, type GruenModell } from './gruen3d';
import { strich } from './schiffe3d';
import * as A from './antike3d';
import * as U from './steinzeit3d';
import type { Epoche } from './waren';

/**
 * Kleinigkeiten, an denen man eine Zeit erkennt: Firstziegel und Storchennest, Fallrohre und Zahnfries, Kaminköpfe und Fahrräder, Klimageräte und Antennen,
 * Glasbrüstungen und hängende Gärten. Kein Haus braucht sie, aber ohne sie sehen alle aus wie Bauklötze.
 */
type P = [number, number, number];
const H = Math.PI / 2;
const [HOLZ, BALKEN, EISEN, MESSING, KUPFER, WEISS, LICHT] = ['#a87b4f', '#5d3c26', '#33383c', '#c9a24a', '#8a5a3c', '#f6efdc', '#5fe6e0'];

/** Fallrohr mit Schellen und Bogen am Fuß. */
export function fallrohr(b: Bauer, x: number, z: number, h: number, f = KUPFER) {
  b.rolle(0.045, 0.045, h - 0.25, f, 'lack', [x, h / 2 + 0.1, z], [0, 0, 0], 6); strich(b, [x, 0.22, z], [x + 0.06, 0.06, z + 0.14], 0.045, f, 'lack', 5); for (let y = 0.8; y < h; y += 1.5) b.kasten(x, y, z, 0.13, 0.05, 0.13, ton(f, 0.7), 'lack'); b.rolle(0.09, 0.05, 0.14, f, 'lack', [x, h - 0.05, z], [0, 0, 0], 6);
}
/** Halbrunde Firstziegel, einer schuppig über dem anderen. */
export function first(b: Bauer, x: number, y: number, z: number, lang: number, quer: boolean, f: string, d = 0.15) {
  const n = Math.max(3, Math.round(lang / 0.42));
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * (lang / n); b.rein(new THREE.CylinderGeometry(d, d * 1.18, (lang / n) * 1.12, 7, 1, true, 0, Math.PI), ton(f, 0.82 + ((i * 7) % 5) * 0.06), 'dach', [x + (quer ? 0 : o), y, z + (quer ? o : 0)], quer ? [H, 0, 0] : [H, 0, H], [1, 1, 1]); }
}
/** Schleppgaube nach rechts: `x` ist die Dachhaut auf Höhe der Fensterbank. */
export function gaubeRechts(b: Bauer, x: number, y: number, z: number, f: string, balken: string, putz: string) {
  b.kasten(x - 0.42, y + 0.36, z, 0.9, 0.74, 0.86, putz, 'putz'); for (const s of [-1, 1]) b.kasten(x + 0.02, y + 0.36, z + s * 0.39, 0.1, 0.76, 0.1, balken, 'holz'); for (const h of [0.02, 0.7]) b.kasten(x + 0.02, y + h, z, 0.1, 0.09, 0.88, balken, 'holz'); b.kasten(x + 0.02, y + 0.37, z, 0.06, 0.54, 0.62, '#a9c4c2', 'fensterlicht'); b.kasten(x + 0.05, y + 0.37, z, 0.04, 0.54, 0.05, balken, 'holz'); b.kasten(x + 0.05, y + 0.37, z, 0.04, 0.05, 0.62, balken, 'holz');
  b.rein(new THREE.BoxGeometry(1.28, 0.1, 1.16), f, 'dach', [x - 0.38, y + 0.98, z], [0, 0, -0.42]);
}
/** Windbretter am Giebel: zwei Bretter, die sich oben kreuzen. */
export function windbrett(b: Bauer, x: number, y: number, z: number, w: number, h: number, quer: boolean, f: string) {
  for (const s of [-1, 1]) { const l = Math.hypot(w / 2, h) + 0.42; const a = Math.atan2(h, w / 2); const [o, u] = [(s * w) / 4 + s * 0.12 * Math.cos(a), y + h / 2 - 0.12 * Math.sin(a)]; b.rein(new THREE.BoxGeometry(l, 0.17, 0.06), f, 'holz', quer ? [x + o, u, z] : [x, u, z + o], quer ? [0, 0, -s * a] : [0, -H, -s * a]); }
}
/** Zahnfries unter dem Gesims, vorn und rechts. */
export function zahnfries(b: Bauer, x: number, y: number, z: number, w: number, t: number, f: string, g = 0.13, weit = 0.34) {
  const [n, m] = [Math.round(w / weit), Math.round(t / weit)];
  for (let i = 0; i <= n; i++) b.kasten(x - w / 2 + (w * i) / n, y, z + t / 2 + 0.06, g, g * 1.1, 0.14, f, 'glatt'); for (let i = 0; i <= m; i++) b.kasten(x + w / 2 + 0.06, y, z - t / 2 + (t * i) / m, 0.14, g * 1.1, g, f, 'glatt');
}
/** Eckquader, abwechselnd lang und kurz. */
export function eckquader(b: Bauer, x: number, z: number, h: number, f: string) { for (let i = 0, y = 0.2; y < h - 0.2; i++, y += 0.42) b.kasten(x - (i % 2 ? 0.08 : 0.17), y + 0.18, z - (i % 2 ? 0.17 : 0.08), i % 2 ? 0.2 : 0.42, 0.34, i % 2 ? 0.42 : 0.2, f, 'platten'); }
export function blumenkasten(b: Bauer, x: number, y: number, z: number, seite: 'x' | 'z', w = 0.6, f = '#7a4a2c', bluete: GruenModell = 'kasten') { const v = seite === 'z'; b.kasten(x + (v ? 0 : 0.12), y, z + (v ? 0.12 : 0), v ? w : 0.2, 0.16, v ? 0.2 : w, f, 'holz'); pflanzen(b, bluete, x + (v ? 0 : 0.12), y + 0.05, z + (v ? 0.12 : 0), w, 0.75, v ? 0 : H, 0.8); }
/** Efeu an der Wand, aus Feldern von einem Meter. */
export function efeu(b: Bauer, x: number, y: number, z: number, w: number, h: number, seite: 'x' | 'z') { pflanzen(b, 'ranke', x, y, z, w, h, seite === 'z' ? 0 : H, 1); }
/** Schild am Arm, je nach Laden mit eigenem Zeichen. */
export function schild(b: Bauer, x: number, y: number, z: number, was: number, f: string, modern = false) {
  const arm = modern ? '#dfe3e3' : EISEN;
  strich(b, [x, y + 0.36, z], [x, y + 0.36, z + 0.72], 0.022, arm, 'lack', 5); strich(b, [x, y + 0.62, z], [x, y + 0.38, z + 0.5], 0.014, arm, 'lack', 4);
  bewegt(b, { art: 'x', p: [y + 0.34, z + 0.45], tempo: 0, weite: 0 }, () => { for (const o of [0.24, 0.62]) strich(b, [x, y + 0.36, z + o], [x, y + 0.26, z + o], 0.008, arm, 'lack', 3); b.kasten(x, y, z + 0.43, 0.05, 0.5, 0.52, f, 'holz'); b.kasten(x, y, z + 0.43, 0.035, 0.56, 0.58, MESSING, 'lack'); });
  const g = '#f6e3a8';
  for (const s of [1]) { const o = x + s * 0.035; const q = z + 0.43;
    if (was === 0) { b.rein(new THREE.TorusGeometry(0.11, 0.035, 5, 12), g, 'lack', [o, y - 0.02, q], [0, H, 0], [1.2, 0.8, 0.6]); }
    else if (was === 1) { b.kasten(o, y - 0.02, q, 0.02, 0.16, 0.22, g, 'lack'); b.kasten(o, y - 0.15, q + 0.06, 0.02, 0.1, 0.12, g, 'lack'); }
    else if (was === 2) { b.rolle(0.13, 0.13, 0.02, g, 'lack', [o, y, q], [0, 0, H], 14); b.kasten(o + 0.012, y + 0.03, q, 0.01, 0.1, 0.014, '#2b2522', 'glatt'); b.kasten(o + 0.012, y, q + 0.035, 0.01, 0.014, 0.08, '#2b2522', 'glatt'); }
    else { b.kasten(o, y - 0.03, q - 0.04, 0.02, 0.2, 0.05, g, 'lack'); b.rein(new THREE.SphereGeometry(0.07, 8, 6), g, 'lack', [o, y + 0.08, q + 0.05], [0, 0, 0], [0.3, 1, 1]); } }
}
export function storchennest(b: Bauer, x: number, y: number, z: number) {
  b.rolle(0.46, 0.32, 0.24, '#7a5f3c', 'rinde', [x, y + 0.12, z], [0, 0, 0], 11); for (let i = 0; i < 11; i++) { const w = i * 0.6; strich(b, [x + Math.cos(w) * 0.34, y + 0.14, z + Math.sin(w) * 0.34], [x + Math.cos(w + 0.9) * 0.58, y + 0.2 + (i % 3) * 0.05, z + Math.sin(w + 0.9) * 0.58], 0.016, ['#8a6d46', '#6a5233'][i % 2]!, 'rinde', 3); }
  // Zwei Störche, einer klappert.
  for (const [o, w] of [[-0.12, 0.5], [0.16, -0.4]] as const) {
    const dreh = (g: THREE.BufferGeometry, f: string, art: Stoff = 'glatt') => { g.rotateY(w); b.rein(g, f, art, [x + o, y + 0.2, z + o]); };
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.012, 0.012, 0.4, 4); g.translate(s * 0.04, 0.2, 0); dreh(g, '#d8402f'); }
    dreh(haut([[-0.34, 0.03, 0.03, 0, 0.5], [-0.15, 0.1, 0.1, 0, 0.52], [0.08, 0.11, 0.12, 0, 0.52], [0.2, 0.06, 0.07, 0, 0.58]], 8, 'z'), '#fbfaf5'); dreh(haut([[-0.42, 0.02, 0.03, 0, 0.49], [-0.22, 0.09, 0.06, 0, 0.55], [-0.05, 0.1, 0.05, 0, 0.58]], 8, 'z'), '#1f2224');
    const hals = new THREE.CylinderGeometry(0.03, 0.045, 0.36, 6); hals.rotateX(0.25); hals.translate(0, 0.74, 0.22); dreh(hals, '#fbfaf5'); const kopf = new THREE.SphereGeometry(0.05, 7, 5); kopf.translate(0, 0.93, 0.28); dreh(kopf, '#fbfaf5'); const schnabel = new THREE.ConeGeometry(0.022, 0.3, 5); schnabel.rotateX(H + 0.25); schnabel.translate(0, 0.89, 0.46); dreh(schnabel, '#d8402f');
  }
}
export function wetterhahn(b: Bauer, x: number, y: number, z: number) {
  b.rolle(0.018, 0.026, 0.9, EISEN, 'lack', [x, y + 0.45, z], [0, 0, 0], 5); for (const d of [0, H]) b.rein(new THREE.BoxGeometry(0.42, 0.02, 0.02), EISEN, 'lack', [x, y + 0.5, z], [0, d, 0]);
  bewegt(b, { art: 'pendel', p: [x, y + 0.9], tempo: 0.7, weite: 0.05 }, () => { b.viereck([x - 0.26, y + 0.82, z], [x + 0.12, y + 0.78, z], [x + 0.2, y + 1.06, z], [x - 0.36, y + 1.14, z], MESSING, 'lack'); b.viereck([x + 0.12, y + 0.78, z], [x - 0.26, y + 0.82, z], [x - 0.36, y + 1.14, z], [x + 0.2, y + 1.06, z], MESSING, 'lack'); b.kugel(0.07, MESSING, 'lack', [x + 0.22, y + 1.1, z], [1, 1, 0.4]); b.kasten(x + 0.22, y + 1.19, z, 0.1, 0.05, 0.02, '#c9402e', 'glatt'); b.kasten(x + 0.31, y + 1.1, z, 0.08, 0.03, 0.02, '#e2ad3b', 'glatt'); });
}
/** Tontöpfe auf dem Kamin, wie sie um 1900 überall standen. */
export function kamintoepfe(b: Bauer, x: number, y: number, z: number, n = 2) { for (let i = 0; i < n; i++) b.rolle(0.07, 0.095, 0.3, '#b8643f', 'ziegel', [x + (i - (n - 1) / 2) * 0.22, y + 0.15, z], [0, 0, 0], 7); }
export function fahrrad(b: Bauer, x: number, z: number, dreh: number, f: string, y = 0) {
  const g = new THREE.Vector3(); const [c, s] = [Math.cos(dreh), Math.sin(dreh)];
  const o = (u: number, h: number, q = 0): P => { g.set(x + u * c + q * s, y + h, z - u * s + q * c); return [g.x, g.y, g.z]; };
  const r = (p: P, q: P, d: number, k: string, art: Stoff = 'lack') => strich(b, p, q, d, k, art, 5);
  for (const u of [-0.5, 0.5]) { b.rein(new THREE.TorusGeometry(0.31, 0.022, 5, 16), '#1d2022', 'glatt', o(u, 0.33), [0, dreh, 0]); for (let i = 0; i < 4; i++) b.rein(new THREE.BoxGeometry(0.6, 0.006, 0.006), '#cfd6d8', 'lack', o(u, 0.33), [0, dreh, i * 0.785]); }
  r(o(-0.5, 0.33), o(-0.08, 0.32), 0.014, f); r(o(-0.5, 0.33), o(-0.2, 0.72), 0.012, f); r(o(-0.08, 0.32), o(-0.22, 0.8), 0.018, f); r(o(-0.08, 0.32), o(0.36, 0.72), 0.02, f); r(o(-0.19, 0.7), o(0.35, 0.78), 0.018, f); r(o(0.5, 0.33), o(0.34, 0.88), 0.016, f); r(o(0.34, 0.9, -0.24), o(0.34, 0.9, 0.24), 0.013, '#aab2b5'); b.kasten(o(-0.24, 0.84)[0], y + 0.85, o(-0.24, 0.84)[2], 0.24, 0.05, 0.12, '#3a2519', 'fell', dreh); b.rolle(0.07, 0.07, 0.02, '#8d979c', 'lack', o(-0.08, 0.32, 0.04), [H, 0, -dreh], 9);
}
export function klima(b: Bauer, x: number, y: number, z: number, g = 1) {
  b.kasten(x, y + 0.3 * g, z, 0.9 * g, 0.55 * g, 0.6 * g, '#dfe3e2', 'lack'); b.kasten(x, y + 0.03, z, 0.96 * g, 0.06, 0.66 * g, '#6b757a', 'glatt'); b.rolle(0.21 * g, 0.21 * g, 0.03, '#4a5256', 'glatt', [x, y + 0.59 * g, z], [0, 0, 0], 12);
  bewegt(b, { art: 'y', p: [x, z], tempo: 7, weite: 0 }, () => { for (const d of [0, 1.05, 2.1]) b.rein(new THREE.BoxGeometry(0.36 * g, 0.012, 0.07 * g), '#aab4b8', 'lack', [x, y + 0.615 * g, z], [0, d, 0]); }); for (let i = 0; i < 4; i++) b.kasten(x, y + (0.15 + i * 0.1) * g, z + 0.305 * g, 0.7 * g, 0.03, 0.02, '#aab4b8', 'glatt');
}
export function schuessel(b: Bauer, x: number, y: number, z: number, g = 1) { b.rolle(0.025, 0.03, 0.5 * g, '#8d979c', 'lack', [x, y + 0.25 * g, z], [0, 0, 0], 5); b.rein(new THREE.SphereGeometry(0.36 * g, 14, 5, 0, Math.PI * 2, 0, 0.95), '#eef1f0', 'lack', [x + 0.1 * g, y + 0.42 * g, z - 0.1 * g], [2.3, 0, 0.35]); strich(b, [x, y + 0.5 * g, z], [x + 0.1 * g, y + 0.68 * g, z + 0.32 * g], 0.012, '#8d979c', 'lack', 4); b.kugel(0.04, '#4a5256', 'lack', [x + 0.1 * g, y + 0.68 * g, z + 0.32 * g]); }
export function lueftung(b: Bauer, x: number, y: number, z: number, h = 0.5) { b.rolle(0.1, 0.1, h, '#c9cfcf', 'lack', [x, y + h / 2, z], [0, 0, 0], 8); b.rein(new THREE.ConeGeometry(0.18, 0.12, 9), '#aab4b8', 'lack', [x, y + h + 0.08, z]); }
export function fernsehantenne(b: Bauer, x: number, y: number, z: number, h = 1.2) { b.rolle(0.015, 0.02, h, '#8d979c', 'lack', [x, y + h / 2, z], [0, 0, 0], 4); b.kasten(x, y + h, z, 0.015, 0.015, 0.8, '#8d979c', 'lack'); for (let i = 0; i < 6; i++) b.kasten(x, y + h, z - 0.36 + i * 0.145, 0.5 - i * 0.05, 0.012, 0.012, '#8d979c', 'lack'); }
export function gelaender(b: Bauer, x: number, y: number, z: number, w: number, t: number, f = '#cfd6d8') { for (const [px, pz, bw, bt] of [[x, z + t / 2, w, 0.03], [x + w / 2, z, 0.03, t], [x, z - t / 2, w, 0.03], [x - w / 2, z, 0.03, t]] as const) for (const h of [0.28, 0.52]) b.kasten(px, y + h, pz, bw, 0.03, bt, f, 'lack'); for (const a of [-0.5, 0, 0.5]) for (const c of [-0.5, 0, 0.5]) if (a || c) b.kasten(x + a * w, y + 0.26, z + c * t, 0.035, 0.52, 0.035, f, 'lack'); }

/** Glastür von heute: Rahmen, zwei Flügel, Griffe, Vordach und Fußmatte. */
export function eingang(b: Bauer, z: number, w: number, h: number) {
  b.kasten(0, h / 2, z, w + 0.16, h + 0.08, 0.26, '#22292e', 'lack'); for (const s of [-1, 1]) { b.kasten((s * w) / 4, h * 0.42 + 0.06, z + 0.13, w / 2 - 0.1, h * 0.8, 0.04, '#8fc0cf', 'fensterlicht'); b.kasten(s * 0.09, h * 0.42, z + 0.18, 0.03, 0.55, 0.04, '#dfe3e3', 'lack'); } b.kasten(0, h * 0.92, z + 0.13, w - 0.1, h * 0.12, 0.04, '#8fc0cf', 'fensterlicht');
  b.kasten(0, h + 0.1, z + 0.42, w + 0.5, 0.08, 0.9, '#eef0ee', 'lack'); for (const s of [-1, 1]) { strich(b, [s * (w / 2 + 0.1), h + 0.12, z + 0.75], [s * (w / 2 + 0.1), h + 0.62, z + 0.12], 0.014, '#aab4b8', 'lack', 4); b.kasten(s * (w / 2 + 0.22), 1.25, z + 0.16, 0.07, 0.24, 0.07, '#fff0c4', 'leuchte'); } b.kasten(0, 0.08, z + 0.5, w, 0.03, 0.6, '#5a4a40', 'stoff');
}
/** Glasbrüstung mit Handlauf. */
export function bruestung(b: Bauer, x: number, y: number, z: number, w: number) { b.kasten(x, y + 0.24, z, w, 0.44, 0.025, '#a9d3df', 'glas'); b.kasten(x, y + 0.48, z, w + 0.04, 0.035, 0.05, '#e6eaea', 'lack'); const n = Math.max(2, Math.round(w / 0.6)); for (let i = 0; i <= n; i++) b.kasten(x - w / 2 + (w * i) / n, y + 0.24, z, 0.03, 0.48, 0.04, '#aab4b8', 'lack'); }
export function balkonmoebel(b: Bauer, x: number, y: number, z: number, nr: number) { const f = ['#d8536a', '#2f7fa5', '#e2ad3b'][nr % 3]!; b.rolle(0.15, 0.15, 0.02, '#f4f6f6', 'lack', [x, y + 0.36, z], [0, 0, 0], 12); b.rolle(0.015, 0.015, 0.36, '#aab4b8', 'lack', [x, y + 0.18, z], [0, 0, 0], 5); for (const s of [-1, 1]) { b.kasten(x + s * 0.32, y + 0.22, z, 0.24, 0.03, 0.24, f, 'lack'); b.kasten(x + s * 0.44, y + 0.38, z, 0.025, 0.3, 0.24, f, 'lack'); for (const u of [-0.09, 0.09]) b.kasten(x + s * 0.32 + u, y + 0.1, z, 0.02, 0.2, 0.2, '#aab4b8', 'lack'); } }

/** Straßenrand: Vier Dinge je Zeitalter. Sie schauen nach +z, zur Straße hin. */
export function zier(b: Bauer, e: Epoche, v: 0 | 1 | 2 | 3) {
  const k = (x: number, y: number, z: number, w: number, h: number, t: number, f: string, art: Stoff = 'holz', d = 0, kipp = 0) => b.kasten(x, y, z, w, h, t, f, art, d, kipp);
  const bunt = (y: number, r: number) => { for (let i = 0; i < 5; i++) pflanzen(b, (['blume1', 'blume0', 'blume2', 'lavendel', 'strauch'] as const)[i]!, i === 4 ? 0 : Math.cos(i * 1.7) * r * 0.45, y, i === 4 ? 0 : Math.sin(i * 1.7) * r * 0.45, i === 4 ? 0.42 : 0.7); };
  const fass = (x: number, y: number, z: number, liegt = false) => { const d: P = liegt ? [0, 0, H] : [0, 0, 0]; b.rein(haut([[-0.3, 0.19, 0.19], [-0.1, 0.245, 0.245], [0.1, 0.245, 0.245], [0.3, 0.19, 0.19]], 12), '#8a5a34', 'holz', [x, y, z], d); for (const o of [-0.2, 0.2]) b.rein(new THREE.TorusGeometry(0.23, 0.014, 4, 14), '#4c4640', 'lack', liegt ? [x - o, y, z] : [x, y + o, z], liegt ? [0, H, 0] : [H, 0, 0]); };
  const lehne = (f: string, gestell: string) => { for (let i = 0; i < 4; i++) k(0, 0.45, -0.12 + i * 0.1, 1.5, 0.035, 0.08, ton(f, 0.94 + (i % 2) * 0.1)); for (let i = 0; i < 3; i++) k(0, 0.62 + i * 0.13, -0.22 - i * 0.03, 1.5, 0.1, 0.035, ton(f, 0.95 + (i % 2) * 0.08), 'holz', 0, -0.16); for (const s of [-0.62, 0.62]) { strich(b, [s, 0, -0.18], [s, 0.95, -0.32], 0.03, gestell, 'lack', 5); strich(b, [s, 0, 0.2], [s, 0.44, 0.17], 0.03, gestell, 'lack', 5); strich(b, [s, 0.66, -0.26], [s, 0.66, 0.2], 0.026, gestell, 'lack', 5); strich(b, [s, 0.66, 0.2], [s, 0.42, 0.18], 0.022, gestell, 'lack', 5); } };
  if (e === -2) {
    if (v === 0) { U.topf(b, -0.3, 0, 0, 1.2); U.topf(b, 0.25, 0, 0.12, 0.9, '#8f6242'); U.korb(b, 0.75, 0, -0.05, 1, '#c9a55c'); }
    else if (v === 1) U.gespannt(b, 0, 0, 0.1, '#b98a56');
    else if (v === 2) { U.schnitzpfahl(b, 0, 0, 2.5); for (let i = 0; i < 5; i++) b.rein(new THREE.IcosahedronGeometry(0.15 + (i % 3) * 0.03, 0), '#a29b8a', 'stein', [Math.cos(i * 1.26) * 0.4, 0.08, Math.sin(i * 1.26) * 0.4], [i, i, 0]); }
    else { U.scheite(b, 0, 0, 4, 1.1); }
    return;
  }
  if (e === -1) {
    if (v === 0) { A.amphore(b, -0.4, 0, 0, 1.1); A.amphore(b, 0, 0, 0.15, 0.95, '#d08a58'); A.amphore(b, 0.42, 0, -0.05, 1.05); }
    else if (v === 1) { k(0, 0.44, 0, 1.6, 0.12, 0.5, '#f4efe2', 'platten'); for (const x of [-0.55, 0.55]) k(x, 0.2, 0, 0.2, 0.4, 0.42, '#d8ceb8', 'platten'); pflanzen(b, 'lavendel', 1.05, 0, 0, 0.9); pflanzen(b, 'lavendel', -1.05, 0, 0.05, 0.8); }
    else if (v === 2) A.statue(b, 0, 0, 0, '#2f6590', 0.62);
    else { b.rolle(0.24, 0.27, 1.3, '#d8ceb8', 'platten', [0, 0.65, 0], [0, 0, 0], 14); b.kugel(0.24, '#d8ceb8', 'platten', [0, 1.3, 0], [1, 0.4, 1]); for (let i = 0; i < 3; i++) k((i - 1) * 0.07, 0.95, 0.245, 0.025, 0.2, 0.02, '#a63a2c', 'glatt'); k(0, 0.7, 0.25, 0.2, 0.03, 0.02, '#a63a2c', 'glatt'); A.zypresse(b, 0.7, -0.1, 0.5); }
    return;
  }
  if (e === 0) {
    if (v === 0) { fass(-0.26, 0.3, 0); fass(0.3, 0.3, 0.06); fass(0.02, 0.86, 0.02); fass(0.72, 0.24, 0.28, true); }
    else if (v === 1) { k(-0.2, 0.26, 0, 0.62, 0.5, 0.52, '#a87b4f'); for (const s of [-1, 1]) { k(-0.2, 0.26 + s * 0.2, 0.27, 0.64, 0.07, 0.03, BALKEN); k(-0.2 + s * 0.28, 0.26, 0.27, 0.06, 0.5, 0.03, BALKEN); } for (const [x, y, z, d] of [[0.42, 0.2, 0.04, 0], [0.8, 0.17, 0.22, 1.1], [-0.2, 0.66, 0, 0.6]] as const) { b.rein(haut([[-0.2, 0.17, 0.15], [0, 0.22, 0.19], [0.16, 0.15, 0.13], [0.21, 0.05, 0.05], [0.27, 0.09, 0.08]], 10), '#d3c098', 'stoff', [x, y, z], [0, d, 0]); strich(b, [x - 0.05, y + 0.21, z], [x + 0.05, y + 0.21, z], 0.05, '#7a5234', 'stoff', 6); } }
    else if (v === 2) { // Tränke mit Schwengelpumpe
      k(0.25, 0.26, 0.05, 1.3, 0.1, 0.56, HOLZ); for (const s of [-1, 1]) { k(0.25, 0.38, 0.05 + s * 0.26, 1.3, 0.28, 0.06, ton(HOLZ, 0.9)); k(0.25 + s * 0.63, 0.38, 0.05, 0.06, 0.28, 0.5, HOLZ); k(0.25 + s * 0.45, 0.1, 0.05, 0.1, 0.22, 0.5, BALKEN); } k(0.25, 0.46, 0.05, 1.2, 0.02, 0.46, '#5fa9c0', 'glas');
      k(-0.7, 0.7, 0, 0.2, 1.4, 0.2, BALKEN); strich(b, [-0.7, 0.95, 0], [-0.36, 0.86, 0.02], 0.045, EISEN, 'lack', 6); bewegt(b, { art: 'pendel', p: [-0.7, 1.3], tempo: 1.6, weite: 0.22 }, () => strich(b, [-0.55, 1.34, 0.12], [-1.2, 1.12, 0.12], 0.028, HOLZ, 'holz', 5)); }
    else { // Wegweiser und Bündel Reisig
      k(0, 1.05, 0, 0.13, 2.1, 0.13, BALKEN); for (const [y, d, l] of [[1.86, 0.35, 0.95], [1.55, -0.5, 0.85], [1.26, 2.9, 0.7]] as const) { k(Math.cos(d) * l * 0.42, y, -Math.sin(d) * l * 0.42 + 0.08, l, 0.2, 0.05, '#c9a26c', 'holz', d); k(Math.cos(d) * l * 0.42, y, -Math.sin(d) * l * 0.42 + 0.112, l * 0.6, 0.035, 0.01, '#4a3020', 'glatt', d); } for (let i = 0; i < 9; i++) strich(b, [-0.75 + (i % 3) * 0.07, 0.07 + Math.floor(i / 3) * 0.08, -0.2], [-0.62 + (i % 3) * 0.05, 0.08 + Math.floor(i / 3) * 0.09, 0.45], 0.03, ['#7a5a38', '#8f6b45', '#5f452b'][i % 3]!, 'rinde', 4); pflanzen(b, 'blume0', 0.35, 0, 0.1, 0.7); }
    return;
  }
  if (e === 1) {
    if (v === 0) { k(0, 0.44, 0, 1.6, 0.1, 0.5, '#d8cbab', 'platten'); k(0, 0.37, 0, 1.45, 0.06, 0.4, '#b9ae98', 'platten'); for (const x of [-0.55, 0.55]) { b.rein(haut([[0, 0.17, 0.2], [0.08, 0.14, 0.17], [0.22, 0.1, 0.13], [0.34, 0.16, 0.2]], 8, 'y', 4), '#cfc3a4', 'platten', [x, 0, 0]); } }
    else if (v === 1) { b.rein(haut([[0, 0.24, 0.24], [0.1, 0.22, 0.22], [0.16, 0.12, 0.12], [0.26, 0.12, 0.12], [0.36, 0.3, 0.3], [0.56, 0.4, 0.4], [0.62, 0.44, 0.44], [0.66, 0.42, 0.42]], 14), '#cfc3a4', 'platten', [0, 0, 0]); bunt(0.6, 0.42); for (const s of [-1, 1]) b.rein(new THREE.TorusGeometry(0.1, 0.025, 5, 10), '#cfc3a4', 'platten', [s * 0.42, 0.48, 0]); }
    else if (v === 2) { // Sockel mit Putte
      k(0, 0.15, 0, 0.8, 0.3, 0.8, '#cfc3a4', 'platten'); k(0, 0.65, 0, 0.56, 0.7, 0.56, '#d8cbab', 'platten'); k(0, 1.04, 0, 0.72, 0.1, 0.72, '#cfc3a4', 'platten'); const f = '#e6dcc4';
      b.rein(haut([[0, 0.2, 0.2], [0.1, 0.16, 0.16], [0.4, 0.13, 0.11], [0.62, 0.17, 0.13], [0.74, 0.07, 0.06]], 12, 'y', 2, 0.05), f, 'stein', [0, 1.09, 0]); b.kugel(0.13, f, 'stein', [0, 1.95, 0.01]); b.rein(new THREE.SphereGeometry(0.14, 9, 6), ton(f, 0.9), 'stein', [0, 2, -0.02]); strich(b, [0.15, 1.75, 0], [0.32, 2.05, 0.1], 0.045, f, 'stein', 6); strich(b, [-0.15, 1.75, 0], [-0.26, 1.5, 0.12], 0.045, f, 'stein', 6); b.rein(new THREE.ConeGeometry(0.09, 0.24, 8), MESSING, 'lack', [0.35, 2.17, 0.12]); }
    else { // Schwengelpumpe aus Gusseisen
      k(0, 0.06, 0, 0.9, 0.12, 0.9, '#b9ae98', 'platten'); b.rein(haut([[0.1, 0.17, 0.17], [0.2, 0.12, 0.12], [1.1, 0.1, 0.1], [1.16, 0.15, 0.15], [1.24, 0.15, 0.15], [1.42, 0.06, 0.06], [1.5, 0.07, 0.07], [1.56, 0.02, 0.02]], 12), '#3f6a55', 'lack', [-0.1, 0, -0.1]); strich(b, [-0.1, 0.9, -0.1], [-0.06, 0.82, 0.22], 0.04, '#3f6a55', 'lack', 7); bewegt(b, { art: 'pendel', p: [-0.1, 1.2], tempo: 1.4, weite: 0.2 }, () => { strich(b, [0, 1.24, -0.1], [0.55, 1, -0.1], 0.022, EISEN, 'lack', 5); b.kugel(0.045, MESSING, 'lack', [0.56, 1, -0.1]); }); b.rolle(0.2, 0.15, 0.28, HOLZ, 'holz', [-0.04, 0.26, 0.28], [0, 0, 0], 11); b.rolle(0.17, 0.17, 0.02, '#5fa9c0', 'glas', [-0.04, 0.37, 0.28], [0, 0, 0], 11); }
    return;
  }
  if (e === 2) {
    if (v === 1) { // Litfaßsäule
      b.rolle(0.5, 0.54, 0.24, '#8d877c', 'platten', [0, 0.12, 0], [0, 0, 0], 16); b.rolle(0.42, 0.42, 1.75, '#e6dcc0', 'putz', [0, 1.1, 0], [0, 0, 0], 18); b.rolle(0.5, 0.44, 0.12, '#3f6f5f', 'lack', [0, 2.02, 0], [0, 0, 0], 18); b.rein(haut([[0, 0.5, 0.5], [0.12, 0.44, 0.44], [0.3, 0.2, 0.2], [0.4, 0.06, 0.06], [0.5, 0.07, 0.07], [0.58, 0.01, 0.01]], 16), '#3f6f5f', 'lack', [0, 2.08, 0]);
      for (const [w, y, f, g] of [[0.35, 1.45, '#c9402e', 0.62], [1.55, 1.32, '#2f6a78', 0.8], [0.95, 0.72, '#e2ad3b', 0.55], [-0.55, 0.95, '#f3ead4', 0.8], [2.2, 0.75, '#6a4a7a', 0.5]] as const) { const p = (d: number): P => [Math.sin(w) * d, y, Math.cos(w) * d]; b.kasten(...p(0.425), 0.44, g, 0.03, f, 'glatt', w); b.kasten(p(0.44)[0], y + g * 0.28, p(0.44)[2], 0.32, 0.06, 0.02, ton(f, f > '#d' ? 0.4 : 1.7), 'glatt', w); b.kasten(p(0.44)[0], y - g * 0.12, p(0.44)[2], 0.22, g * 0.34, 0.02, ton(f, f > '#d' ? 0.65 : 1.35), 'glatt', w); } }
    else if (v === 0) { b.rein(haut([[0, 0.28, 0.24], [0.12, 0.28, 0.24], [0.14, 0.23, 0.19], [1.2, 0.23, 0.19], [1.24, 0.29, 0.25], [1.32, 0.29, 0.25], [1.42, 0.14, 0.12]], 14, 'y', 5), '#b8322c', 'lack', [0, 0, 0]); k(0, 1.05, 0.2, 0.3, 0.05, 0.03, '#17130f', 'glatt'); k(0, 0.75, 0.2, 0.26, 0.3, 0.015, '#f3ead4', 'glatt'); b.rein(new THREE.TorusGeometry(0.06, 0.018, 5, 10, Math.PI), MESSING, 'lack', [0, 0.48, 0.2]); }
    else if (v === 2) { // Fahrradständer
      strich(b, [-0.75, 0.5, -0.16], [0.75, 0.5, -0.16], 0.025, EISEN, 'lack', 5); for (const s of [-0.75, 0.75]) strich(b, [s, 0, -0.16], [s, 0.5, -0.16], 0.025, EISEN, 'lack', 5); fahrrad(b, -0.12, 0, 0.06, '#2b2522'); fahrrad(b, 0.16, 0.34, -0.1, '#7a2f2a'); }
    else { // Uhr am Mast
      b.rein(haut([[0, 0.18, 0.18], [0.3, 0.14, 0.14], [0.4, 0.07, 0.07], [2.1, 0.05, 0.05], [2.2, 0.1, 0.1], [2.28, 0.05, 0.05]], 10), EISEN, 'lack', [0, 0, 0]); b.rolle(0.34, 0.34, 0.16, EISEN, 'lack', [0, 2.58, 0], [H, 0, 0], 20); b.rolle(0.29, 0.29, 0.18, '#fff6d8', 'fensterlicht', [0, 2.58, 0], [H, 0, 0], 20); k(0, 2.66, 0.1, 0.025, 0.18, 0.01, '#1d1a18', 'glatt'); k(0.07, 2.56, 0.1, 0.16, 0.025, 0.01, '#1d1a18', 'glatt'); b.kugel(0.05, MESSING, 'lack', [0, 2.96, 0]); }
    return;
  }
  if (e === 3) {
    if (v === 1) { lehne('#b98555', '#4a4f52'); b.rein(haut([[0, 0.16, 0.16], [0.62, 0.19, 0.19], [0.66, 0.2, 0.2], [0.72, 0.1, 0.1]], 12), '#3f7a4a', 'lack', [1.08, 0, 0]); b.rolle(0.11, 0.11, 0.02, '#17130f', 'glatt', [1.08, 0.725, 0], [0, 0, 0], 10); }
    else if (v === 0) { b.rolle(0.035, 0.035, 2.5, '#c9cdcb', 'lack', [0, 1.25, 0], [0, 0, 0], 7); b.rein(haut([[-0.02, 0.33, 0.33], [0.02, 0.33, 0.33]], 14, 'z', 6), '#1f6fa5', 'lack', [0, 2.2, 0.05]); k(-0.06, 2.2, 0.08, 0.07, 0.42, 0.02, '#fafafa', 'glatt'); b.rein(new THREE.TorusGeometry(0.09, 0.034, 5, 12, Math.PI), '#fafafa', 'glatt', [-0.02, 2.31, 0.08], [0, 0, -H]); // Ladesäule daneben
      b.rein(haut([[0, 0.17, 0.13], [1.25, 0.15, 0.11], [1.35, 0.1, 0.07]], 12, 'y', 5), '#f1f3f2', 'lack', [0.62, 0, 0]); k(0.62, 1.05, 0.115, 0.2, 0.2, 0.02, '#2fae6a', 'leuchte'); strich(b, [0.75, 0.85, 0.05], [0.86, 0.35, 0.12], 0.018, '#22272a', 'glatt', 5); strich(b, [0.86, 0.35, 0.12], [0.7, 0.62, 0.14], 0.018, '#22272a', 'glatt', 5); }
    else if (v === 2) { for (const x of [-0.7, 0, 0.7]) b.rein(new THREE.TorusGeometry(0.3, 0.02, 5, 12, Math.PI), '#aab4b8', 'lack', [x, 0.42, -0.1], [0, H, 0]); fahrrad(b, -0.18, 0.02, H + 0.12, '#2f7fa5'); fahrrad(b, 0.5, 0.02, H - 0.06, '#d8402f'); }
    else { // Bushaltestelle
      for (const s of [-0.95, 0.95]) { k(s, 1.1, -0.35, 0.06, 2.2, 0.06, '#5a6468', 'lack'); k(s, 1.1, 0, 0.03, 1.7, 0.62, '#a9d3df', 'glas'); } k(0, 1.15, -0.36, 1.9, 1.7, 0.03, '#a9d3df', 'glas'); k(0, 2.22, 0.02, 2.2, 0.08, 1, '#33424b', 'lack'); k(0, 2.27, 0.02, 2.1, 0.03, 0.9, '#7fa84f', 'gras'); k(0, 0.46, -0.16, 1.4, 0.06, 0.32, '#b98555'); k(0, 0.24, -0.16, 0.08, 0.44, 0.2, '#5a6468', 'lack'); k(-0.55, 1.25, -0.33, 0.6, 0.9, 0.04, '#f2c83c', 'leuchte'); k(-0.55, 1.35, -0.3, 0.42, 0.3, 0.02, '#c9402e', 'glatt'); }
    return;
  }
  const ring = (r: number, y: number, f = LICHT, d = 0.02) => b.rein(new THREE.TorusGeometry(r, d, 5, 22), f, 'leuchte', [0, y, 0], [H, 0, 0]);
  if (v === 1) { b.rein(haut([[0, 0.2, 0.2], [0.1, 0.3, 0.3], [0.4, 0.5, 0.5], [0.5, 0.52, 0.52], [0.54, 0.47, 0.47]], 18), '#f4f6f5', 'lack', [0, 0.08, 0]); ring(0.3, 0.1); ring(0.515, 0.56, '#ffd27a', 0.014); bunt(0.58, 0.5); pflanzen(b, 'baum3', 0, 0.5, 0, 0.42, 0.45); }
  else if (v === 0) { // Hologramm: Der Stadtplan dreht sich in der Luft
    b.rein(haut([[0, 0.34, 0.34], [0.1, 0.3, 0.3], [0.5, 0.16, 0.16], [0.72, 0.24, 0.24], [0.76, 0.2, 0.2]], 16), '#f4f6f5', 'lack', [0, 0, 0]); ring(0.21, 0.78); b.rein(new THREE.ConeGeometry(0.5, 0.9, 16, 1, true), '#7fe9ec', 'glas', [0, 1.2, 0], [Math.PI, 0, 0]); bewegt(b, { art: 'y', p: [0, 0], tempo: 0.7, weite: 0.03 }, () => { b.rolle(0.46, 0.46, 0.015, '#7fe9ec', 'leuchte', [0, 1.5, 0], [0, 0, 0], 18); for (const [x, z, h] of [[0.1, 0.1, 0.42], [-0.16, 0.06, 0.28], [0.02, -0.2, 0.34], [0.24, -0.1, 0.2], [-0.22, -0.18, 0.16], [-0.04, 0.28, 0.14]] as const) b.kasten(x, 1.5 + h / 2, z, 0.1, h, 0.1, ['#9ff4f0', '#ffd27a', '#c3a8f0'][Math.round(h * 20) % 3]!, 'leuchte'); }); }
  else if (v === 2) { // Schwebende Bank
    b.rein(haut([[-0.85, 0.12, 0.04], [-0.7, 0.26, 0.07], [0.7, 0.26, 0.07], [0.85, 0.12, 0.04]], 12, 'z', 3), '#f4f6f5', 'lack', [0, 0.46, 0], [0, H, 0]); b.kasten(0, 0.54, 0, 1.4, 0.03, 0.4, '#d9b48f', 'holz'); b.kasten(0, 0.36, 0, 1.3, 0.025, 0.2, LICHT, 'leuchte'); b.kasten(0, 0.03, 0, 1.4, 0.05, 0.4, '#dfe7e8', 'lack'); b.rein(haut([[-0.7, 0.03, 0.14], [0.7, 0.03, 0.14]], 8, 'z', 3), '#e6ecee', 'lack', [0, 0.78, -0.2], [0, H, 0]); for (const s of [-0.5, 0.5]) strich(b, [s, 0.5, -0.18], [s, 0.7, -0.21], 0.02, '#cfd6d8', 'lack', 5); }
  else { // Algensäule: reinigt die Luft und leuchtet
    b.rolle(0.34, 0.4, 0.22, '#f4f6f5', 'lack', [0, 0.11, 0], [0, 0, 0], 16); b.rolle(0.27, 0.27, 1.9, '#7fd8a0', 'glas', [0, 1.17, 0], [0, 0, 0], 16); b.rolle(0.34, 0.3, 0.2, '#f4f6f5', 'lack', [0, 2.2, 0], [0, 0, 0], 16); ring(0.31, 0.25, '#8ff5b0'); ring(0.31, 2.08, '#8ff5b0'); for (let i = 0; i < 8; i++) bewegt(b, { art: 'hub', p: [Math.sin(i) * 0.06, 0], tempo: 1.1 + (i % 3) * 0.3, weite: 1.4, versatz: i * 2 }, () => b.kugel(0.04 + (i % 3) * 0.015, '#d9ffe6', 'leuchte', [Math.cos(i * 2.4) * 0.27, 0.45, Math.sin(i * 2.4) * 0.27])); pflanzen(b, 'grasbusch', 0, 2.26, 0, 0.7); }
}
export { WEISS, MESSING };
