import type { Bauer } from '../abenteuer/bauer';
import { bewegt, fluegelschlag, haut } from './gelenk3d';
import * as THREE from 'three';

type P = [number, number, number];
type Kleid = { bauch: string; ruecken: string; spitze: string; schnabel: string; kopf: string; beine: string; weit: number; tief: number };
const MOEWE: Kleid = { bauch: '#fbfcfb', ruecken: '#a9b4ba', spitze: '#23282c', schnabel: '#f0b030', kopf: '#fdfdfb', beine: '#f0a04a', weit: 1.25, tief: 0.3 };
const TAUBE: Kleid = { bauch: '#9aa3b0', ruecken: '#c3c9d0', spitze: '#4b525c', schnabel: '#5a5148', kopf: '#5f7078', beine: '#c9655a', weit: 0.72, tief: 0.32 };
const WEISS: Kleid = { ...TAUBE, bauch: '#f4f3ef', ruecken: '#fbfaf6', spitze: '#d9d4c8', kopf: '#f7f5f0', schnabel: '#d99a8a' };

function rumpf(b: Bauer, k: Kleid, y = 0, z = 0, neigung = 0) {
  const [d, e]: [P, P] = [[neigung, 0, 0], [0, y, z]];
  b.rein(haut([[-0.34, 0.02, 0.012, 0, 0.015], [-0.22, 0.07, 0.05, 0, 0.005], [-0.06, 0.115, 0.1, 0, -0.01], [0.1, 0.12, 0.11, 0, -0.012], [0.2, 0.09, 0.09, 0, 0.005], [0.26, 0.066, 0.07, 0, 0.03]], 10, 'z'), k.bauch, 'glatt', e, d);
  b.rein(haut([[0.2, 0.05, 0.05, 0, 0.02], [0.27, 0.07, 0.072, 0, 0.045], [0.34, 0.068, 0.066, 0, 0.052], [0.39, 0.04, 0.038, 0, 0.044], [0.41, 0.022, 0.024, 0, 0.038]], 9, 'z'), k.kopf, 'glatt', e, d);
  b.rein(haut([[0.4, 0.02, 0.022, 0, 0.038], [0.47, 0.014, 0.017, 0, 0.034], [0.51, 0.006, 0.006, 0, 0.022]], 5, 'z'), k.schnabel, 'lack', e, d);
  const m = new THREE.Matrix4().makeRotationX(neigung).setPosition(0, y, z);
  for (const s of [-1, 1]) { const q = new THREE.Vector3(s * 0.058, 0.066, 0.355).applyMatrix4(m); b.kugel(0.012, '#14171a', 'lack', [q.x, q.y, q.z]); }
  // Schwanz: ein kleiner Fächer
  const f = (i: number, r: number): P => { const w = (i - 2) * 0.2; const q = new THREE.Vector3(Math.sin(w) * r, 0.018, -0.26 - Math.cos(w) * r).applyMatrix4(m); return [q.x, q.y, q.z]; };
  for (let i = 0; i < 4; i++) { b.viereck(f(i, 0.02), f(i, 0.24), f(i + 1, 0.24), f(i + 1, 0.02), k.bauch, 'glatt'); b.viereck(f(i + 1, 0.02), f(i + 1, 0.24), f(i, 0.24), f(i, 0.02), k.bauch, 'glatt'); }
}
/** Ein Flügel ist schmal, vorn dick, hinten aus Federn, die Handschwingen liegen weiter hinten. Er schlägt in der Grafikkarte, die Hand folgt dem Arm. */
function fluegel(b: Bauer, k: Kleid, s: number) {
  const n = 9;
  const stelle = (u: number, v: number, hoch: number): P => { const x = 0.06 + u * k.weit; const knick = u < 0.42 ? u / 0.42 : 1 - (u - 0.42) / 0.58; const vorn = 0.12 + knick * 0.1 - Math.max(0, u - 0.42) * 0.42 * k.weit; const breit = k.tief * (u < 0.42 ? 1 - u * 0.25 : 0.9 * Math.pow(1 - (u - 0.42) / 0.62, 0.75)); return [s * x, 0.035 + knick * 0.03 + hoch * (1 - v) * (1 - u) + Math.sin(v * 3.1) * 0.012, vorn - v * breit]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const [u0, u1, v0, v1] = [i / n, (i + 1) / n, j / 3, (j + 1) / 3];
    const [f, u] = [i > 6 ? k.spitze : j === 2 ? k.bauch : k.ruecken, i > 6 ? k.spitze : k.bauch];
    const q = [stelle(u0, v0, 0.018), stelle(u1, v0, 0.018), stelle(u1, v1, 0.018), stelle(u0, v1, 0.018)] as const;
    const t = [stelle(u0, v0, -0.012), stelle(u1, v0, -0.012), stelle(u1, v1, -0.012), stelle(u0, v1, -0.012)] as const;
    if (s > 0) { b.viereck(q[3], q[2], q[1], q[0], f, 'glatt'); b.viereck(t[0], t[1], t[2], t[3], u, 'glatt'); } else { b.viereck(q[0], q[1], q[2], q[3], f, 'glatt'); b.viereck(t[3], t[2], t[1], t[0], u, 'glatt'); }
  }
}
function fliegt(b: Bauer, k: Kleid) { rumpf(b, k); for (const s of [-1, 1]) fluegelschlag(b, { schulter: 0.06, hand: 0.06 + k.weit * 0.42, weite: k === MOEWE ? 0.5 : 0.95 }, () => fluegel(b, k, s)); }
export const moewe = (b: Bauer) => fliegt(b, MOEWE);
export const taube = (b: Bauer) => fliegt(b, TAUBE);
export const taubeWeiss = (b: Bauer) => fliegt(b, WEISS);

/** Ein Vogel, der dasteht: Flügel angelegt. */
function steht(b: Bauer, k: Kleid) {
  rumpf(b, k, 0.25, 0, -0.28);
  for (const s of [-1, 1]) {
    b.rein(haut([[-0.44, 0.008, 0.01, 0, 0], [-0.3, 0.02, 0.035, 0, 0], [-0.1, 0.035, 0.075, 0, 0], [0.1, 0.03, 0.07, 0, 0], [0.17, 0.012, 0.03, 0, 0]], 7, 'z'), k.ruecken, 'glatt', [s * 0.1, 0.27, 0.0], [-0.22, s * 0.1, 0]); b.rein(haut([[-0.5, 0.005, 0.006, 0, 0], [-0.32, 0.016, 0.026, 0, 0], [-0.26, 0.01, 0.02, 0, 0]], 5, 'z'), k.spitze, 'glatt', [s * 0.1, 0.27, 0.0], [-0.22, s * 0.1, 0]);
    b.rolle(0.011, 0.011, 0.17, k.beine, 'glatt', [s * 0.045, 0.09, -0.01], [0, 0, 0], 4); b.kasten(s * 0.045, 0.008, 0.03, 0.07, 0.012, 0.09, k.beine, 'glatt');
  }
}
/** Möwen sitzen am Hafen auf allem, was hoch genug ist. */
export const moeweSitzt = (b: Bauer, x: number, y: number, z: number, dreh: number) => void b.aufnehmen(teilBauer(b, (q) => steht(q, MOEWE)), x, y, z, 0.85, dreh);
/** Tauben picken auf dem Marktplatz. Sie trippeln dabei im Kreis. */
export function tauben(b: Bauer, x: number, z: number, n: number) {
  for (let i = 0; i < n; i++) { const [w, r] = [i * 2.4, 0.35 + (i % 3) * 0.3]; const [px, pz] = [x + Math.cos(w) * r, z + Math.sin(w) * r]; bewegt(b, { art: 'y', p: [px + 0.12, pz], tempo: (i % 2 ? 1 : -1) * (0.35 + i * 0.05), weite: 0.008, versatz: i }, () => { const g = teilBauer(b, (q) => steht(q, i % 4 === 3 ? WEISS : TAUBE)); b.aufnehmen(g, px, 0.02, pz, 0.62, w * 1.7); }); }
}
function teilBauer(b: Bauer, tu: (q: Bauer) => void): THREE.BufferGeometry { const q = new (b.constructor as new (s: number, g: boolean) => Bauer)(0, true); tu(q); return q.eins(); }
