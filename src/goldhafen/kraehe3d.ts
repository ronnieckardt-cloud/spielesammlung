import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import type { Sorte } from './eroberung';
import { EIGEN, bewegt, flamme, haut, teil, type Gelenk, type Phase, type Schnitt } from './gelenk3d';
import { mensch } from './leute3d';
import { fahne } from './maschinen3d';
import { strich } from './schiffe3d';
import type { Epoche } from './waren';

/** Käpt’n Krähes Lager und die Mannschaft, die es erobert. Ausgerüstet mit allem, was spritzt oder trocken hält, jede Zeit auf ihre Art. */
const H = Math.PI / 2;
const [LILA, DUNKEL, GELB, BLAU] = ['#6a4a8f', '#2a2433', '#f2c23c', '#2f74b8'];
type P = readonly [number, number, number];
type Stoff = Parameters<Bauer['rein']>[2];
const Z = (r: number, r2: number, h: number, n = 9) => new THREE.CylinderGeometry(r, r2, h, n);
const K = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const RING = (r: number, d: number, n = 14, bogen = Math.PI * 2) => new THREE.TorusGeometry(r, d, 5, n, bogen);
const KUGEL = (r: number, n = 10) => new THREE.SphereGeometry(r, n, Math.max(5, n - 3));

/**
 * Die Mannschaft. `EIGEN` am Überwurf ist die Farbe der Seite: blau für die eigenen Leute, grün für Verbündete.
 * Jede Sorte hat ihren eigenen Umriss: Spritze mit Tank, großer Schild, Bänder und ein Wimpel am Rücken.
 */
export function kaempfer(b: Bauer, e: Epoche, s: Sorte, ph: Phase) {
  const haelt = (ruhe: number, beugt: number): Gelenk => ({ y: 1.4, knie: 1.14, beugt, weite: 0, takt: 1, ruhe });
  const takt = 4.2;
  const arme: [Gelenk, Gelenk] | undefined = s === 'spritzer' ? [haelt(-0.95, -0.55), haelt(-0.42, -1.05)] : s === 'schild' ? [haelt(-0.9, -0.5), haelt(-0.65, -0.9)] : undefined;
  mensch(b, e, s === 'spritzer' && (e === -2 || e > 2) ? 1 : s === 'schild' ? 0 : 2, ph, { hut: false, arme });
  const r = (g: THREE.BufferGeometry, f: string, art: Stoff = 'lack', p: P = [0, 0, 0], d: P = [0, 0, 0], k: P = [1, 1, 1]) => b.rein(g, f, art, p, d, k);
  const h = (q: Schnitt[], f: string, art: Stoff = 'stoff', n = 12, falten = 0) => r(haut(q, n, 'y', 2, falten), f, art);
  // Überwurf in der Farbe der Seite, mit weißem Saum: Man soll sofort sehen, wer zu wem gehört.
  h([[1.455, 0.11, 0.09], [1.36, 0.2, 0.142], [1.1, 0.18, 0.142], [0.82, 0.215, 0.18]], EIGEN, 'stoff', 16, 0.05); h([[0.85, 0.219, 0.186], [0.79, 0.221, 0.188]], '#f6f1e2', 'stoff', 16, 0.05); h([[1.06, 0.186, 0.15], [1, 0.19, 0.155]], '#5a3a26', 'fell');
  if (s === 'laeufer') {
    h([[1.74, 0.119, 0.129, 0, -0.01], [1.79, 0.116, 0.126, 0, -0.01]], EIGEN);
    bewegt(b, { art: 'wimpel', p: [0, -0.12], tempo: 7, weite: 0.05 }, () => { for (const [x, l] of [[-0.03, 0.42], [0.03, 0.34]] as const) for (const u of [0, 1]) { const [p, q] = u ? [x + 0.03, x - 0.03] : [x - 0.03, x + 0.03]; b.viereck([p, 1.76, -0.13], [q, 1.76, -0.13], [q * 1.4, 1.62, -0.13 - l], [p * 1.4, 1.62, -0.13 - l], '#f6f1e2', 'stoff'); } });
    // Ein langer Wimpel am Rücken, damit man die Schnellen im Getümmel findet.
    strich(b, [0, 1.05, -0.17], [0, 2.75, -0.42], 0.018, e < 3 ? '#8a6440' : '#dfe3e3', e < 3 ? 'holz' : 'lack', 5);
    bewegt(b, { art: 'wimpel', p: [0, -0.4], tempo: 6, weite: 0.12 }, () => { for (const u of [0, 1]) for (let i = 0; i < 4; i++) { const [a, c] = [i / 4, (i + 1) / 4]; const [y, z] = [(t: number) => 2.68 - t * 0.12, (t: number) => -0.42 - t * 0.85]; const [p, q] = [0.24 * (1 - a * 0.8), 0.24 * (1 - c * 0.8)]; const f = i % 2 ? '#f6f1e2' : EIGEN; if (u) b.viereck([0, y(a) - p, z(a)], [0, y(c) - q, z(c)], [0, y(c) + q, z(c)], [0, y(a) + p, z(a)], f, 'stoff'); else b.viereck([0, y(c) - q, z(c)], [0, y(a) - p, z(a)], [0, y(a) + p, z(a)], [0, y(c) + q, z(c)], f, 'stoff'); } });
    for (const s2 of [-1, 1]) teil(b, ph, { y: 1.4, knie: 1.14, weite: 0.42, beugt: -0.38, takt, versatz: s2 > 0 ? Math.PI : 0 }, haut([[0.99, 0.047, 0.052, s2 * 0.243], [0.93, 0.045, 0.05, s2 * 0.246]], 8), '#f6f1e2', 'stoff');
    return;
  }
  if (s === 'spritzer') {
    h([[1.71, 0.118, 0.13, 0, -0.008], [1.78, 0.114, 0.124, 0, -0.01], [1.86, 0.06, 0.066, 0, -0.012], [1.87, 0.02, 0.02, 0, -0.012]], EIGEN); r(KUGEL(0.032, 7), EIGEN, 'stoff', [0, 1.72, -0.14]); for (const q of [-1, 1]) r(haut([[0, 0.012, 0.02], [0.16, 0.034, 0.012]], 6), EIGEN, 'stoff', [0.03 * q, 1.71, -0.14], [2.5, 0, q * 0.4]);
    if (e === -2) { // Ein Wasserbalg aus Leder unter dem Arm, vorn ein Rohr aus Holunder
      r(haut([[-0.3, 0.04, 0.04], [-0.2, 0.13, 0.12], [0.05, 0.16, 0.15], [0.2, 0.09, 0.08], [0.26, 0.05, 0.05]], 11, 'z', 2, 0.04), '#9a6a3c', 'fell', [0.05, 1.08, 0.25]); r(Z(0.035, 0.045, 0.62, 7), '#c9b27a', 'rinde', [0.05, 1.12, 0.78], [H - 0.1, 0, 0]); for (const z of [0.46, 0.52]) r(RING(0.055, 0.014, 8), '#e2cfa8', 'stoff', [0.05, 1.1, z]); r(KUGEL(0.13), '#7a4f30', 'fell', [-0.05, 1.15, -0.24], [0, 0, 0], [1, 1.35, 0.8]);
    } else if (e === -1) { // Kolbenspritze aus Bronze, wie sie die Griechen erfunden haben
      r(haut([[-0.32, 0.085, 0.085], [-0.28, 0.1, 0.1], [0.3, 0.1, 0.1], [0.4, 0.04, 0.04], [0.72, 0.028, 0.028], [0.74, 0.04, 0.04]], 13, 'z'), '#c9953a', 'lack', [0.04, 1.1, 0.35]); r(Z(0.02, 0.02, 0.4, 6), '#8a5a34', 'holz', [0.04, 1.1, -0.1], [H, 0, 0]); r(Z(0.03, 0.03, 0.22, 7), '#8a5a34', 'holz', [0.04, 1.1, -0.28], [0, 0, H]); for (const z of [0.1, 0.55]) r(RING(0.1, 0.018), '#e8bd62', 'lack', [0.04, 1.1, z]);
      r(haut([[-0.3, 0.03, 0.03], [-0.16, 0.12, 0.11], [0.08, 0.13, 0.12], [0.2, 0.05, 0.05], [0.26, 0.07, 0.07]], 11), '#c26a40', 'glatt', [0, 1.2, -0.27]);
    } else if (e === 0) { // Stockspritze aus Holz und ein Fässchen auf dem Rücken
      r(Z(0.075, 0.085, 0.75, 10), '#a87b4f', 'holz', [0.04, 1.1, 0.42], [H, 0, 0]); for (const z of [0.14, 0.42, 0.7]) r(RING(0.088, 0.014), '#4c4640', 'lack', [0.04, 1.1, z]); r(Z(0.022, 0.04, 0.24, 7), '#d9a441', 'lack', [0.04, 1.1, 0.9], [H, 0, 0]); r(Z(0.02, 0.02, 0.36, 6), '#6e4a2c', 'holz', [0.04, 1.1, -0.1], [H, 0, 0]); r(Z(0.028, 0.028, 0.2, 7), '#6e4a2c', 'holz', [0.04, 1.1, -0.27], [0, 0, H]);
      r(haut([[-0.22, 0.13, 0.12], [0, 0.17, 0.15], [0.22, 0.13, 0.12]], 12), '#8a5a34', 'holz', [0, 1.2, -0.29]); for (const y of [1.08, 1.32]) r(RING(0.158, 0.014), '#4c4640', 'lack', [0, y, -0.29], [H, 0, 0], [1, 0.9, 1]);
    } else if (e === 1) { // Messingspritze mit Hebel, Lederschlauch zum Kupferkessel
      r(haut([[-0.2, 0.06, 0.06], [-0.16, 0.1, 0.1], [0.25, 0.09, 0.09], [0.35, 0.045, 0.045], [0.8, 0.032, 0.032], [0.82, 0.055, 0.055], [0.88, 0.055, 0.055]], 14, 'z'), '#d9a441', 'lack', [0.04, 1.1, 0.24]); strich(b, [0.04, 1.2, 0.2], [0.04, 1.42, 0.02], 0.018, '#6e4a2c', 'holz', 5); r(KUGEL(0.035, 7), '#8c3b2c', 'lack', [0.04, 1.43, 0.01]);
      r(haut([[-0.26, 0.15, 0.13], [0.12, 0.16, 0.14], [0.22, 0.08, 0.07], [0.28, 0.09, 0.08]], 13), '#b8683a', 'lack', [0, 1.18, -0.28]); for (const y of [0.98, 1.26]) r(RING(0.16, 0.012), '#e2ad3b', 'lack', [0, y, -0.28], [H, 0, 0], [1, 0.88, 1]); strich(b, [0.16, 1.02, -0.22], [0.26, 0.92, 0.05], 0.028, '#5a3a26', 'fell', 6); strich(b, [0.26, 0.92, 0.05], [0.06, 1.05, 0.15], 0.028, '#5a3a26', 'fell', 6);
    } else if (e === 2) { // Feuerwehrspritze mit rotem Tank
      r(haut([[-0.1, 0.05, 0.05], [0, 0.06, 0.06], [0.5, 0.034, 0.034], [0.52, 0.05, 0.05], [0.62, 0.05, 0.05]], 13, 'z'), '#d9a441', 'lack', [0.04, 1.1, 0.4]); r(RING(0.06, 0.016), '#a8322a', 'lack', [0.04, 1.16, 0.42], [H, 0, 0]);
      r(Z(0.15, 0.15, 0.5, 14), '#a8322a', 'lack', [0, 1.18, -0.29]); r(KUGEL(0.15), '#a8322a', 'lack', [0, 1.43, -0.29], [0, 0, 0], [1, 0.45, 1]); r(Z(0.04, 0.04, 0.07, 8), '#d9a441', 'lack', [0, 1.52, -0.29]); for (const y of [1.02, 1.34]) r(RING(0.152, 0.013), '#d9a441', 'lack', [0, y, -0.29], [H, 0, 0]); strich(b, [0.14, 0.98, -0.24], [0.27, 0.88, 0.1], 0.03, '#c9a26c', 'stoff', 6); strich(b, [0.27, 0.88, 0.1], [0.06, 1.08, 0.34], 0.03, '#c9a26c', 'stoff', 6);
    } else if (e === 3) { // Die größte Wasserspritze aus dem Spielzeugladen
      r(haut([[-0.26, 0.06, 0.08], [-0.2, 0.075, 0.12], [0.35, 0.07, 0.1], [0.45, 0.045, 0.045], [0.75, 0.04, 0.04]], 12, 'z', 3), '#3fae6a', 'lack', [0.04, 1.1, 0.25]); r(K(0.07, 0.2, 0.09), '#f28a2c', 'lack', [0.04, 0.95, 0.12], [0.3, 0, 0]); r(Z(0.06, 0.06, 0.12, 12), '#f28a2c', 'lack', [0.04, 1.1, 1], [H, 0, 0]);
      for (const x of [-0.05, 0.13]) { r(Z(0.075, 0.075, 0.34, 12), '#8fdcf2', 'glas', [x, 1.28, 0.2], [H, 0, 0]); r(Z(0.05, 0.075, 0.06, 12), '#f2c83c', 'lack', [x, 1.28, 0.4], [H, 0, 0]); } r(haut([[0.96, 0.15, 0.09, 0, -0.24], [1.4, 0.15, 0.09, 0, -0.24]], 12, 'y', 4), '#2f7fa5', 'lack'); r(K(0.2, 0.26, 0.02), '#bfe9f7', 'glas', [0, 1.2, -0.345]);
    } else { // Eine Wasserkugel schwebt im Lichtring
      r(haut([[-0.2, 0.05, 0.06], [0.2, 0.06, 0.075], [0.3, 0.09, 0.09], [0.34, 0.06, 0.06]], 12, 'z', 3), '#f4f6f6', 'lack', [0.04, 1.1, 0.25]); r(RING(0.14, 0.022, 18), '#5fe6e0', 'leuchte', [0.04, 1.1, 0.72]); r(KUGEL(0.11, 12), '#8fdcf2', 'glas', [0.04, 1.1, 0.72]); for (const q of [-1, 1]) strich(b, [0.04 + q * 0.06, 1.1, 0.52], [0.04 + q * 0.13, 1.1, 0.72], 0.014, '#f4f6f6', 'lack', 5);
      r(haut([[0.98, 0.14, 0.07, 0, -0.22], [1.42, 0.12, 0.06, 0, -0.21]], 12, 'y', 3), '#f4f6f6', 'lack'); r(KUGEL(0.09, 12), '#8fdcf2', 'glas', [0, 1.2, -0.3]);
    }
    return;
  }
  // --- Schildträger: ein Helm oder was dafür gilt, davor der Schild ---
  if (e === -2) { h([[1.74, 0.14, 0.15, 0, -0.008], [1.86, 0.11, 0.12, 0, -0.01], [1.93, 0.03, 0.03, 0, -0.01]], '#b58a4c', 'fell', 14, 0.05); h([[1.735, 0.146, 0.156, 0, -0.008], [1.775, 0.144, 0.154, 0, -0.008]], EIGEN); }
  else if (e === -1) { h([[1.7, 0.122, 0.135, 0, -0.012], [1.8, 0.118, 0.128, 0, -0.01], [1.88, 0.06, 0.065, 0, -0.01], [1.89, 0.02, 0.02, 0, -0.01]], '#d0a04a', 'lack', 14); r(haut([[-0.2, 0.02, 0.05], [0, 0.025, 0.11], [0.18, 0.02, 0.05]], 7, 'z'), EIGEN, 'fell', [0, 1.95, -0.02]); }
  else if (e === 0) h([[1.745, 0.21, 0.22, 0, -0.005], [1.77, 0.125, 0.135, 0, -0.008], [1.88, 0.09, 0.1, 0, -0.01], [1.93, 0.02, 0.02, 0, -0.01]], '#aeb8bc', 'lack', 16);
  else if (e === 1) { h([[1.76, 0.118, 0.13, 0, -0.008], [1.99, 0.1, 0.108, 0, -0.008], [2.02, 0.04, 0.04, 0, -0.008]], '#22262c', 'stoff', 14); h([[1.77, 0.122, 0.134, 0, -0.008], [1.82, 0.119, 0.13, 0, -0.008]], '#d9a441', 'lack', 14); r(KUGEL(0.04, 8), EIGEN, 'fell', [0, 2.04, 0.08], [0, 0, 0], [1, 1.6, 1]); }
  else if (e === 2) { h([[1.73, 0.17, 0.2, 0, -0.03], [1.765, 0.125, 0.14, 0, -0.01], [1.88, 0.1, 0.11], [1.93, 0.03, 0.05]], '#d9a441', 'lack', 14); r(K(0.02, 0.1, 0.24), '#d9a441', 'lack', [0, 1.92, -0.01]); }
  else if (e === 3) { h([[1.74, 0.128, 0.15, 0, -0.005], [1.82, 0.122, 0.138, 0, -0.008], [1.9, 0.07, 0.08, 0, -0.01], [1.915, 0.02, 0.02, 0, -0.01]], '#f6f1e2', 'lack', 14); for (const x of [-0.05, 0.05]) r(K(0.025, 0.02, 0.2), EIGEN, 'lack', [x, 1.905, -0.01]); }
  else { h([[1.6, 0.115, 0.12, 0, -0.03], [1.72, 0.13, 0.14, 0, -0.015], [1.85, 0.1, 0.11, 0, -0.01], [1.9, 0.02, 0.02, 0, -0.01]], '#f4f6f6', 'lack', 14); r(RING(0.133, 0.012, 16), '#5fe6e0', 'leuchte', [0, 1.76, -0.012], [H, 0, 0], [1, 1.06, 1]); }
  const [sx, sy, sz] = [-0.02, 1.02, 0.55];
  /** Eine gewölbte Platte: Höhe, Breite, Farbe. */
  const platte = (hoch: number, breit: number, f: string, art: Stoff, ecke = 2, bauch = 0.09, n = 16) => r(haut([[-hoch, breit * 0.45, 0.02, 0, -bauch], [-hoch * 0.8, breit * 0.82, 0.03, 0, -bauch * 0.45], [0, breit, 0.035], [hoch * 0.8, breit * 0.82, 0.03, 0, -bauch * 0.45], [hoch, breit * 0.45, 0.02, 0, -bauch]], n, 'y', ecke), f, art, [sx, sy, sz]);
  if (e === -2) { platte(0.62, 0.42, '#b58a4c', 'fell', 2.4); for (let i = -2; i < 3; i++) { r(K(0.76 - Math.abs(i) * 0.07, 0.035, 0.04), '#8a6440', 'rinde', [sx, sy + i * 0.21, sz + 0.03]); } for (const x of [-0.18, 0, 0.18]) r(K(0.035, 1, 0.04), '#c9a45c', 'rinde', [sx + x, sy, sz + 0.045]); r(KUGEL(0.13), EIGEN, 'stoff', [sx, sy, sz + 0.06], [0, 0, 0], [1, 1, 0.4]); }
  else if (e === -1) { platte(0.66, 0.4, EIGEN, 'lack', 4, 0.05); for (const y of [-0.6, 0.6]) r(K(0.62, 0.05, 0.03), '#e2ad3b', 'lack', [sx, sy + y * 0.93, sz + 0.01]); r(KUGEL(0.12), '#e2ad3b', 'lack', [sx, sy, sz + 0.05], [0, 0, 0], [1, 1, 0.6]); for (let i = 0; i < 8; i++) r(K(0.035, 0.3, 0.015), '#f6e2a8', 'lack', [sx + Math.sin(i * 0.785) * 0.22, sy + Math.cos(i * 0.785) * 0.22, sz + 0.045], [0, 0, -i * 0.785]); }
  else if (e === 0) { r(haut([[-0.72, 0.03, 0.02, 0, -0.03], [-0.3, 0.3, 0.035], [0.25, 0.42, 0.035], [0.52, 0.42, 0.03, 0, -0.01], [0.56, 0.38, 0.015, 0, -0.015]], 14, 'y', 3), '#a87b4f', 'holz', [sx, sy, sz]); r(haut([[-0.6, 0.03, 0.02, 0, -0.02], [-0.26, 0.23, 0.035], [0.24, 0.34, 0.035], [0.45, 0.34, 0.03, 0, -0.005]], 14, 'y', 3), EIGEN, 'lack', [sx, sy, sz + 0.02]); for (const o of [0.08, 0.28]) for (let i = 0; i < 4; i++) r(RING(0.075, 0.018, 8, Math.PI), '#f6f1e2', 'lack', [sx - 0.2 + i * 0.135, sy + o - (i % 2 ? 0 : 0.0), sz + 0.055], [0, 0, i % 2 ? Math.PI : 0]); }
  else if (e === 1 || e === 2) { // Ein großer Schirm. Gegen Wasser gibt es nichts Besseres.
    const n = 10; const R = e === 1 ? 0.78 : 0.86; const mitte: P = [sx, sy + 0.12, sz + 0.5];
    const rand = (i: number, k: number): P => { const w = (i / n) * Math.PI * 2; return [mitte[0] + Math.sin(w) * R * k, mitte[1] + Math.cos(w) * R * k, mitte[2] - 0.36 * k * k]; };
    for (let i = 0; i < n; i++) { const f = i % 2 ? '#f6f1e2' : EIGEN; for (const [a, c] of [[0, 0.55], [0.55, 1]] as const) { b.viereck(rand(i, a), rand(i, c), rand(i + 1, c), rand(i + 1, a), f, 'stoff'); b.viereck(rand(i + 1, a), rand(i + 1, c), rand(i, c), rand(i, a), i % 2 ? '#d8d2c0' : '#2c4a66', 'stoff'); } strich(b, rand(i, 0.5), rand(i, 1.03), 0.012, e === 1 ? '#6e4a2c' : '#33383c', e === 1 ? 'holz' : 'lack', 4); }
    r(Z(0.018, 0.018, 0.8, 6), '#6e4a2c', 'holz', [mitte[0], mitte[1], mitte[2] - 0.35], [H, 0, 0]); r(new THREE.ConeGeometry(0.035, 0.12, 7), '#d9a441', 'lack', [mitte[0], mitte[1], mitte[2] + 0.05], [H, 0, 0]);
  } else if (e === 3) { // Ein Surfbrett
    r(haut([[-0.95, 0.05, 0.02, 0, 0.1], [-0.8, 0.2, 0.035, 0, 0.06], [-0.2, 0.31, 0.045], [0.4, 0.29, 0.045], [0.8, 0.14, 0.035, 0, 0.05], [0.95, 0.02, 0.02, 0, 0.1]], 14, 'y', 2.4), '#f6f1e2', 'lack', [sx, sy + 0.1, sz + 0.05]); for (const [y, f] of [[0.32, EIGEN], [0.12, '#f2c83c'], [-0.08, EIGEN]] as const) r(haut([[-0.075, 0.306, 0.05], [0.075, 0.306, 0.05]], 14, 'y', 2.4), f, 'lack', [sx, sy + y, sz + 0.05]); r(K(0.02, 1.5, 0.012), '#8a5a34', 'holz', [sx, sy + 0.1, sz + 0.1]); }
  else { r(haut([[-0.72, 0.1, 0.02, 0, -0.1], [-0.55, 0.36, 0.02, 0, -0.05], [0, 0.47, 0.025], [0.55, 0.36, 0.02, 0, -0.05], [0.72, 0.1, 0.02, 0, -0.1]], 18), '#8fe0ea', 'glas', [sx, sy + 0.05, sz + 0.08]); r(RING(0.6, 0.025, 26), '#5fe6e0', 'leuchte', [sx, sy + 0.05, sz + 0.05], [0, 0, 0], [0.8, 1.18, 1]); r(KUGEL(0.1, 12), EIGEN, 'lack', [sx, sy + 0.05, sz + 0.1], [0, 0, 0], [1, 1, 0.6]); r(RING(0.13, 0.014, 16), '#f4f6f6', 'lack', [sx, sy + 0.05, sz + 0.12]); }
}

/** Die gelbe Krähe, flach auf Stoff: Kopf mit Schnabel, Rumpf, zwei gespreizte Flügel. `x`, `y` ist ihre Mitte, `s` ihre halbe Breite. */
function kraehe(b: Bauer, x: number, y: number, z: number, s: number) {
  for (const u of [1, -1]) {
    const q = (p: readonly [number, number][], f = GELB) => { const l = u > 0 ? p : [...p].reverse(); const e = l.map(([i, j]): P => [x + i * s, y + j * s, z + u * 0.015]); b.viereck(e[0]!, e[1]!, e[2]!, e[3]!, f, 'stoff'); };
    q([[-0.16, -0.55], [0.16, -0.55], [0.2, 0.3], [-0.2, 0.3]]); q([[-0.15, 0.25], [0.15, 0.25], [0.15, 0.55], [-0.15, 0.55]]); q([[0.13, 0.32], [0.42, 0.38], [0.13, 0.5], [0.12, 0.42]]);
    for (const l of [-1, 1]) for (const [a, c, t] of [[0.2, 0.55, 0.1], [0.55, 0.95, -0.18]] as const) { const w: [number, number][] = [[l * a, -0.2 + a * 0.2], [l * c, t], [l * c, 0.3 + c * 0.22], [l * a, 0.22 + a * 0.3]]; q(l > 0 ? w : [w[3]!, w[2]!, w[1]!, w[0]!]); }
    q([[0.02, 0.42], [0.08, 0.42], [0.08, 0.48], [0.02, 0.48]], DUNKEL);
  }
}
/** Das Tuch von Krähes Fahne. Die Stange steht bei x = 0, die Oberkante liegt auf y = 0: So lässt es sich am Mast herablassen. */
export const kraehentuch = (b: Bauer) => tuch(b, LILA, DUNKEL, (z) => kraehe(b, 1.45, -0.86, z, 0.92));
/** Die Fahne einer Stadt: ihre Farbe, weiß gestreift, darauf ein Anker. */
export const stadttuch = (b: Bauer) => tuch(b, '#f6f1e2', EIGEN, (z) => anker(b, 1.4, -0.87, z, 0.62));
function anker(b: Bauer, x: number, y: number, z: number, s: number) {
  for (const u of [1, -1]) {
    const q = (p: readonly [number, number][]) => { const e = (u > 0 ? p : [...p].reverse()).map(([i, j]): P => [x + i * s, y + j * s, z + u * 0.015]); b.viereck(e[0]!, e[1]!, e[2]!, e[3]!, '#24405e', 'stoff'); };
    q([[-0.09, -0.85], [0.09, -0.85], [0.09, 0.6], [-0.09, 0.6]]); q([[-0.38, 0.22], [0.38, 0.22], [0.38, 0.38], [-0.38, 0.38]]); q([[-0.2, 0.6], [0.2, 0.6], [0.2, 0.92], [-0.2, 0.92]]);
    q([[-0.75, -0.3], [-0.05, -0.92], [0, -0.68], [-0.55, -0.2]]); q([[0.05, -0.92], [0.75, -0.3], [0.55, -0.2], [0, -0.68]]);
  }
}
function tuch(b: Bauer, mitte: string, rand: string, zeichen: (z: number) => void) {
  const [B, T] = [2.9, 1.75];
  bewegt(b, { art: 'fahne', p: [0, 0], tempo: 4.2, weite: 0.1 }, () => {
    const n = 8;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const [x, x2] = [0.05 + (i / n) * B, 0.05 + ((i + 1) / n) * B]; const [y, y2] = [-T + (j / 3) * T, -T + ((j + 1) / 3) * T]; const zack = (q: number, o: number) => (o < -T + 0.01 ? o + (q % 2 ? 0.14 : 0) : o); const f = j === 1 ? mitte : rand; const e: P[] = [[x, zack(i, y), 0], [x2, zack(i + 1, y), 0], [x2, y2, 0], [x, y2, 0]]; b.viereck(e[0]!, e[1]!, e[2]!, e[3]!, f, 'stoff'); b.viereck(e[1]!, e[0]!, e[3]!, e[2]!, f === EIGEN ? f : ton(f, 0.85), 'stoff'); }
    zeichen(0);
  });
}
export const MAST_HOCH = 7.4;
export function kraehenmast(b: Bauer, e: Epoche) {
  const [f, art] = e < 2 ? ['#6e4a2c', 'holz' as const] : ['#dfe3e3', 'lack' as const];
  b.rolle(0.075, 0.13, MAST_HOCH + 0.2, f, art, [0, MAST_HOCH / 2, 0], [0, 0, 0], 9); b.kugel(0.16, GELB, e === 4 ? 'leuchte' : 'lack', [0, MAST_HOCH + 0.2, 0]);
  for (let i = 0; i < 7; i++) { const w = i * 0.8976; b.rein(new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.06), i % 2 ? '#9a9184' : '#877e72', 'stein', [Math.sin(w) * 0.52, 0.16, Math.cos(w) * 0.52], [w, i, 0]); }
  strich(b, [0.09, 0.9, 0.05], [0.09, MAST_HOCH, 0.05], 0.014, '#e8dcc0', 'stoff', 3); b.kasten(0.12, 1, 0.05, 0.06, 0.2, 0.06, '#4c4640', 'lack');
}
/** Die erbeutete Fahne auf dem Rücken des Trägers. */
export const fahnenlast = (b: Bauer) => last(b, LILA, DUNKEL, GELB);
export const stadtlast = (b: Bauer) => last(b, '#f6f1e2', EIGEN, null);
function last(b: Bauer, f1: string, f2: string, zeichen: string | null) { strich(b, [0.18, 0.75, 0.1], [0.1, 3.5, -0.4], 0.035, '#6e4a2c', 'holz', 6); const m = b; bewegt(m, { art: 'wimpel', p: [0.12, -0.38], tempo: 6, weite: 0.12 }, () => { const n = 5; for (let i = 0; i < n; i++) { const [z, z2] = [-0.38 - (i / n) * 1.5, -0.38 - ((i + 1) / n) * 1.5]; const f = i % 2 ? f2 : f1; b.viereck([0.11, 2.45, z], [0.11, 2.4, z2], [0.11, 3.35, z2], [0.11, 3.4, z], f, 'stoff'); b.viereck([0.11, 2.4, z2], [0.11, 2.45, z], [0.11, 3.4, z], [0.11, 3.35, z2], f, 'stoff'); } if (zeichen) for (const s of [-1, 1]) b.rein(new THREE.SphereGeometry(0.24, 9, 6), zeichen, 'stoff', [0.11 + s * 0.02, 2.92, -1.1], [0, 0, 0], [0.08, 0.8, 1.5]); }); }
export function stadtmast(b: Bauer, e: Epoche) { fahne(b, 0, 0, 5.4, e); for (let i = 0; i < 6; i++) b.rein(new THREE.DodecahedronGeometry(0.2), '#a39a8a', 'stein', [Math.sin(i * 1.05) * 0.3, 0.1, Math.cos(i * 1.05) * 0.3], [i, i, 0]); }

/** Ein Stück Palisade, drei Meter in x-Richtung. */
export function pfahlwand(b: Bauer, e: Epoche) {
  const w = (i: number, k: number) => ((i * k) % 7) / 7;
  if (e <= 0) {
    const n = 9;
    if (e === -1) { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) b.kasten(-1.125 + i * 0.75 + (j ? 0.16 : 0) - 0.05, 0.2 + j * 0.38, 0, 0.72, 0.36, 0.52, ton('#c9bda2', 0.88 + w(i + j * 3, 3) * 0.16), 'stein'); }
    for (let i = 0; i < n; i++) { const x = -1.5 + (i + 0.5) / n * 3; const hoch = 2.2 + w(i, 3) * 0.32; const f = ton(e === -2 ? '#8a6a48' : '#94693f', 0.86 + w(i, 5) * 0.26); b.rolle(0.155, 0.17, hoch, f, 'rinde', [x, hoch / 2, 0], [0, 0, 0], 7); b.rein(new THREE.ConeGeometry(0.155, 0.36, 7), ton('#d9b47e', 0.92 + w(i, 2) * 0.1), 'holz', [x, hoch + 0.17, 0]); }
    for (const y of [0.95, 1.8]) for (const z of [-0.17, 0.17]) { b.kasten(0, y, z, 3, 0.13, 0.09, e === -2 ? '#6b4a30' : '#6e4a2c', 'holz'); if (e === -2) for (const x of [-1, 0, 1]) b.rein(RING(0.2, 0.03, 8), '#d6c08a', 'stoff', [x, y, 0], [0, H, 0]); }
    if (e === 0) for (const x of [-0.9, 0.6]) { b.rein(haut([[-0.34, 0.02, 0.03], [-0.1, 0.2, 0.05], [0.16, 0.24, 0.05], [0.24, 0.23, 0.04]], 9, 'y', 3), x < 0 ? LILA : DUNKEL, 'holz', [x, 1.42, 0.25]); b.kugel(0.06, GELB, 'lack', [x, 1.46, 0.31]); }
  } else if (e < 3) {
    // Ziegelsockel mit Bohlen darüber.
    b.kasten(0, 0.5, 0, 3, 1, 0.42, e === 1 ? '#c9bda2' : '#a5553d', e === 1 ? 'stein' : 'ziegel'); b.kasten(0, 1.05, 0, 3, 0.12, 0.54, '#dccfae', 'platten');
    for (let i = 0; i < 7; i++) { const f = ton('#7a5a3c', 0.86 + w(i, 3) * 0.26); const x = -1.285 + i * 0.4286; b.kasten(x, 1.75, 0, 0.39, 1.35 + w(i, 5) * 0.14, 0.12, f, 'holz'); }
    for (const y of [1.4, 2.12]) b.kasten(0, y, 0.09, 3, 0.09, 0.05, '#33383c', 'lack'); if (e === 2) for (let i = 0; i < 6; i++) b.rein(new THREE.ConeGeometry(0.06, 0.36, 5), '#33383c', 'lack', [-1.25 + i * 0.5, 2.62, 0]);
  } else if (e === 3) {
    // Wellblech, gestapelte Reifen und ein bisschen Farbe.
    for (let i = 0; i < 12; i++) b.kasten(-1.375 + i * 0.25, 1.15, i % 2 ? 0.05 : -0.03, 0.25, 2.15, 0.06, i < 6 ? '#8a6fae' : '#4a5560', 'lack'); for (const x of [-1.45, 0, 1.45]) b.kasten(x, 1.2, -0.12, 0.12, 2.4, 0.12, '#f2c83c', 'lack'); b.kasten(0, 2.28, 0, 3, 0.1, 0.16, '#33383c', 'lack');
    for (const [x, y] of [[-0.8, 0.14], [-0.8, 0.42], [-0.1, 0.14], [0.75, 0.14], [0.75, 0.42], [0.75, 0.7]] as const) b.rein(new THREE.TorusGeometry(0.3, 0.13, 6, 14), '#23262a', 'glatt', [x, y, 0.5], [H, 0, 0]);
  } else {
    for (const x of [-1.38, 1.38]) { b.rein(haut([[0, 0.2, 0.2], [0.1, 0.16, 0.16], [2.2, 0.1, 0.1], [2.5, 0.03, 0.03]], 12), '#4a4356', 'lack', [x, 0, 0]); b.rein(RING(0.13, 0.03, 12), GELB, 'leuchte', [x, 1.9, 0], [H, 0, 0]); }
    b.kasten(0, 1.2, 0, 2.7, 1.7, 0.05, '#b79ae0', 'glas'); for (const y of [0.35, 0.92, 1.48, 2.05]) b.kasten(0, y, 0, 2.7, 0.05, 0.09, '#a06bff', 'leuchte'); b.kasten(0, 0.12, 0, 3, 0.24, 0.4, '#3a3446', 'lack');
  }
}
/** Eckpfosten: hält zwei Wände zusammen, die nach +x und nach +z gehen. */
export function pfahlecke(b: Bauer, e: Epoche) {
  if (e <= 0) { for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as const) { b.rolle(0.21, 0.23, 2.9, ton('#7d5836', 0.95 + x), 'rinde', [x, 1.45, z], [0, 0, 0], 8); b.rein(new THREE.ConeGeometry(0.21, 0.42, 8), '#d9b47e', 'holz', [x, 3.1, z]); } for (const y of [1, 2.3]) b.rein(RING(0.46, 0.05, 14), e === -2 ? '#d6c08a' : '#4c4640', e === -2 ? 'stoff' : 'lack', [0, y, 0], [H, 0, 0]); for (const [dx, dz] of [[1, 0], [0, 1]] as const) for (let i = 0; i < 3; i++) b.rolle(0.15, 0.165, 2.2, '#8a6640', 'rinde', [dx * (0.62 + i * 0.32), 1.1, dz * (0.62 + i * 0.32)], [0, 0, 0], 6); }
  else if (e < 3) { b.kasten(0, 1.4, 0, 0.9, 2.8, 0.9, e === 1 ? '#c9bda2' : '#a5553d', e === 1 ? 'stein' : 'ziegel'); b.kasten(0, 2.88, 0, 1.08, 0.18, 1.08, '#dccfae', 'platten'); b.kugel(0.3, e === 1 ? '#c9bda2' : '#33383c', e === 1 ? 'stein' : 'lack', [0, 3.2, 0]); for (const [dx, dz] of [[1, 0], [0, 1]] as const) b.kasten(dx * 0.98, 1.1, dz * 0.98, dx ? 1.05 : 0.4, 2.2, dz ? 1.05 : 0.4, '#7a5a3c', 'holz'); }
  else if (e === 3) { b.kasten(0, 1.3, 0, 2.2, 2.5, 2.2, LILA, 'lack'); for (let i = 0; i < 8; i++) for (const s of [0, 1]) b.kasten(s ? 1.12 : -0.95 + i * 0.27, 1.3, s ? -0.95 + i * 0.27 : 1.12, s ? 0.05 : 0.09, 2.3, s ? 0.09 : 0.05, ton(LILA, 0.8), 'lack'); kraehe(b, -0.05, 1.35, 1.17, 0.7); }
  else { b.rein(haut([[0, 0.6, 0.6], [0.3, 0.5, 0.5], [2.6, 0.3, 0.3], [3.2, 0.06, 0.06]], 16), '#4a4356', 'lack'); for (const y of [0.8, 1.6, 2.4]) b.rein(RING(0.5 - y * 0.06, 0.04, 18), y === 1.6 ? GELB : '#a06bff', 'leuchte', [0, y, 0], [H, 0, 0]); for (const [dx, dz] of [[1, 0], [0, 1]] as const) b.kasten(dx * 0.95, 1.2, dz * 0.95, dx ? 1.1 : 0.05, 1.7, dz ? 1.1 : 0.05, '#b79ae0', 'glas'); }
}
/** Das offene Tor: zwei Pfosten, ein Balken mit Krähes Zeichen darauf. Hindurch geht es in z-Richtung. */
export function kraehentor(b: Bauer, e: Epoche) {
  const [f, art] = ([['#7d5836', 'rinde'], ['#c9bda2', 'stein'], ['#7d5836', 'rinde'], ['#c9bda2', 'stein'], ['#a5553d', 'ziegel'], [GELB, 'lack'], ['#4a4356', 'lack']] as const)[e + 2]!;
  for (const x of [-1.3, 1.3]) { if (e <= 0 && e !== -1) b.rolle(0.21, 0.25, 4.2, f, art, [x, 2.1, 0], [0, 0, 0], 9); else b.kasten(x, 2.1, 0, 0.44, 4.2, 0.5, f, art); b.kugel(0.24, e === 4 ? '#a06bff' : GELB, e === 4 ? 'leuchte' : 'lack', [x, 4.4, 0]); }
  b.kasten(0, 3.75, 0, 3.3, 0.34, 0.4, e > 2 ? '#33383c' : '#5a3f28', e > 2 ? 'lack' : 'holz');
  // Zerfranstes Banner quer über den Durchgang, hoch genug für jeden Hut.
  bewegt(b, { art: 'tuch', p: [3.6, 0], tempo: 2.4, weite: 0.1 }, () => { for (let i = 0; i < 6; i++) { const x = -0.98 + i * 0.327; const l = 0.75 + (i % 2) * 0.16; for (const s of [1, -1]) { const e2: P[] = [[x, 3.6 - l, 0.23], [x + 0.327, 3.6 - l, 0.23], [x + 0.327, 3.6, 0.23], [x, 3.6, 0.23]]; if (s > 0) b.viereck(e2[0]!, e2[1]!, e2[2]!, e2[3]!, i % 2 ? LILA : DUNKEL, 'stoff'); else b.viereck(e2[1]!, e2[0]!, e2[3]!, e2[2]!, i % 2 ? LILA : DUNKEL, 'stoff'); } } });
  b.kasten(0, 4.35, 0, 1.5, 0.95, 0.09, DUNKEL, 'holz'); kraehe(b, 0, 4.36, 0, 0.62); b.kasten(0, 4.35, 0, 1.44, 0.89, 0.093, LILA, 'holz');
}
/** Zelt mit Vorräten davor. Hier trocknen Krähes Leute ihre Sachen. */
export function kraehenzelt(b: Bauer, e: Epoche) {
  if (e === -2) { for (let i = 0; i < 9; i++) { const w = i * 0.698 + 0.35; strich(b, [Math.sin(w) * 1.25, 0, Math.cos(w) * 1.25], [-Math.sin(w) * 0.16, 2.75, -Math.cos(w) * 0.16], 0.04, '#8a6440', 'rinde', 5); } b.rein(new THREE.CylinderGeometry(0.1, 1.28, 2.35, 11, 1), '#a87a4c', 'fell', [0, 1.17, 0]); b.rein(new THREE.CylinderGeometry(0.72, 0.98, 0.55, 11, 1, true), LILA, 'fell', [0, 0.85, 0]); b.kasten(0, 0.55, 1.02, 0.6, 1.05, 0.14, '#33261c', 'glatt'); }
  else if (e < 3) {
    const n = 12; const y = (k: number) => 1.35 + k * 1.35;
    for (let i = 0; i < n; i++) { const [a, c] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]; const p = (w: number, r: number, h: number): P => [Math.sin(w) * r, h, Math.cos(w) * r]; const f = i % 2 ? LILA : i % 4 ? '#efe3c8' : DUNKEL; if (i !== 0 && i !== n - 1) b.viereck(p(a, 1.25, 0), p(c, 1.25, 0), p(c, 1.18, y(0)), p(a, 1.18, y(0)), f, 'stoff'); for (const [k, l, r, r2] of [[0, 0.4, 1.32, 0.6], [0.4, 1, 0.6, 0.03]] as const) b.viereck(p(a, r, y(k)), p(c, r, y(k)), p(c, r2, y(l)), p(a, r2, y(l)), f, 'stoff'); b.viereck(p(a, 1.32, 1.12), p(c, 1.32, 1.12), p(c, 1.33, 1.36), p(a, 1.33, 1.36), i % 2 ? GELB : LILA, 'stoff'); }
    b.rolle(0.8, 0.8, 1.3, '#231d2b', 'glatt', [0, 0.65, 0], [0, 0, 0], 12); b.rolle(0.03, 0.03, 0.7, '#6e4a2c', 'holz', [0, 2.95, 0], [0, 0, 0], 5); b.viereck([0, 3, 0.02], [0.6, 3.1, 0.02], [0, 3.28, 0.02], [0, 3.28, 0.02], GELB, 'stoff');
  } else if (e === 3) { b.rein(new THREE.SphereGeometry(1.25, 14, 8, 0, Math.PI * 2, 0, H), LILA, 'stoff', [0, 0, 0], [0, 0, 0], [1, 1.25, 1]); for (const w of [0.785, 2.356]) b.rein(RING(1.27, 0.035, 18, Math.PI), GELB, 'lack', [0, 0, 0], [0, w, 0], [1, 1.25, 1]); b.rein(haut([[0, 0.5, 0.1], [0.7, 0.42, 0.1], [1.05, 0.1, 0.08]], 12), '#231d2b', 'glatt', [0, 0, 1.12], [-0.2, 0, 0]); }
  else { b.rein(new THREE.SphereGeometry(1.2, 18, 10, 0, Math.PI * 2, 0, H), '#4a4356', 'lack', [0, 0.25, 0]); b.rein(RING(1.2, 0.06, 24), '#a06bff', 'leuchte', [0, 0.28, 0], [H, 0, 0]); b.rein(haut([[0, 0.42, 0.1], [0.75, 0.34, 0.1], [0.95, 0.1, 0.08]], 12), '#b79ae0', 'glas', [0, 0.25, 1.1], [-0.15, 0, 0]); b.kugel(0.12, GELB, 'leuchte', [0, 1.5, 0]); }
  const kiste = (x: number, z: number, g: number, f: string) => { b.kasten(x, g / 2, z, g, g, g, f, e < 3 ? 'holz' : 'lack'); for (const y of [0.12, 0.88]) b.kasten(x, g * y, z, g * 1.06, g * 0.12, g * 1.06, ton(f, 0.75), e < 3 ? 'holz' : 'lack'); };
  kiste(1.15, 0.95, 0.5, e < 3 ? '#a87b4f' : '#f2c83c'); kiste(1.22, 0.42, 0.4, e < 3 ? '#8a6038' : '#4a5560'); b.rein(haut([[0, 0.17, 0.17], [0.25, 0.22, 0.22], [0.5, 0.17, 0.17]], 11), e < 3 ? '#8a5a34' : '#2f7fa5', e < 3 ? 'holz' : 'lack', [-1.15, 0, 0.95]); b.rolle(0.15, 0.15, 0.02, '#4fa3bf', 'glas', [-1.15, 0.5, 0.95], [0, 0, 0], 11);
}
/** Was im Lager herumsteht: zertretene Erde, ein Feuer mit Kessel, Bänke, eine Wäscheleine mit Ringelhemden. Alles so niedrig, dass man darüberlaufen kann. */
export function lagerplatz(b: Bauer, e: Epoche) {
  for (const [x, z, r, f] of [[0, 0, 5.6, '#a58a5c'], [3.2, 3, 3.6, '#a0855a'], [-3.4, 2.4, 3.4, '#a98e60'], [2.6, -3.4, 3.4, '#a58a5c'], [-2.8, -3.2, 3.6, '#9d8258'], [0.4, 0.6, 3.2, '#927850']] as const) b.rolle(r, r, 0.02, f, 'sand', [x, 0.012 + (r < 3.3 ? 0.012 : r < 4 ? 0.004 : 0), z], [0, 0, 0], 20);
  const [fx, fz] = [3.1, 3.3];
  for (let i = 0; i < 9; i++) { const w = i * 0.698; b.rein(new THREE.DodecahedronGeometry(0.2), i % 2 ? '#8f887a' : '#7d766a', 'stein', [fx + Math.cos(w) * 0.8, 0.12, fz + Math.sin(w) * 0.8], [w, i, 0]); }
  if (e < 3) { for (let i = 0; i < 4; i++) { const w = i * 1.57 + 0.4; strich(b, [fx + Math.cos(w) * 0.6, 0.12, fz + Math.sin(w) * 0.6], [fx - Math.cos(w) * 0.05, 0.42, fz - Math.sin(w) * 0.05], 0.07, '#5a4230', 'rinde', 6); } flamme(b, fx, 0.16, fz, 1.15); for (const s of [-1, 1]) strich(b, [fx + s * 1.05, 0, fz], [fx + s * 0.95, 1.75, fz], 0.05, '#6e4a2c', 'holz', 5); strich(b, [fx - 1.05, 1.68, fz], [fx + 1.05, 1.68, fz], 0.04, '#6e4a2c', 'holz', 5); strich(b, [fx, 1.68, fz], [fx, 1.42, fz], 0.015, '#33383c', 'lack', 4); b.rein(haut([[0, 0.12, 0.12], [0.1, 0.26, 0.26], [0.3, 0.27, 0.27], [0.42, 0.22, 0.22]], 12), '#33383c', 'lack', [fx, 1, fz]); }
  else { b.rolle(0.55, 0.6, 0.3, '#33383c', 'lack', [fx, 0.2, fz], [0, 0, 0], 14); if (e === 3) flamme(b, fx, 0.34, fz, 0.8, 4); else { b.rein(new THREE.SphereGeometry(0.42, 14, 9), '#ff9a5a', 'leuchte', [fx, 0.75, fz]); b.rein(RING(0.62, 0.03, 20), '#a06bff', 'leuchte', [fx, 0.75, fz], [H, 0, 0]); } }
  for (const [w, l] of [[0.6, 1.5], [2.5, 1.3], [4.3, 1.5]] as const) b.rein(Z(0.16, 0.17, l, 8), e < 3 ? '#7d5a3a' : '#4a5560', e < 3 ? 'rinde' : 'lack', [fx + Math.cos(w) * 1.7, 0.17, fz + Math.sin(w) * 1.7], [H, 0, w]);
  // Geringelte Hemden auf der Leine: Hier wird man öfter nass.
  const [y, z] = [2.1, -4.6];
  for (const x of [-2.6, 2.4]) strich(b, [x, 0, z], [x, 2.25, z], 0.06, '#6e4a2c', 'holz', 6); strich(b, [-2.6, y, z], [2.4, y, z], 0.014, '#e8dcc0', 'stoff', 3);
  bewegt(b, { art: 'tuch', p: [y, 0], tempo: 2.6, weite: 0.16 }, () => { for (let k = 0; k < 4; k++) { const x = -2.1 + k * 1.1; for (let i = 0; i < 5; i++) { const f = i % 2 ? DUNKEL : LILA; const o = y - i * 0.17; const br = i === 1 ? 0.42 : 0.28; for (const s of [1, -1]) { const q: P[] = [[x - br, o - 0.17, z], [x + br, o - 0.17, z], [x + br, o, z], [x - br, o, z]]; if (s < 0) q.reverse(); b.viereck(q[0]!, q[1]!, q[2]!, q[3]!, f, 'stoff'); } } } });
  for (const [x, zz, g] of [[-4.4, 1.2, 0.62], [-4.5, 0.4, 0.48], [-4.35, 0.9, 0.4]] as const) { const h = g === 0.4 ? 0.82 : g / 2; b.kasten(x, h, zz, g, g, g, e < 3 ? '#8a6038' : LILA, e < 3 ? 'holz' : 'lack', g); b.kasten(x, h, zz, g * 1.05, g * 0.14, g * 1.05, GELB, 'lack', g); }
}
/** Krähes Banner am Wachturm. Zugedreht hängt dort das Blau der Stadt. */
const banner = (b: Bauer, f: string, f2: string, zeichen: boolean) => {
  bewegt(b, { art: 'tuch', p: [4.6, 0], tempo: 2, weite: 0.05 }, () => { for (const [x, z, d] of [[0, 1.34, 0], [1.34, 0, 1]] as const) for (let i = 0; i < 4; i++) { const o = -0.52 + i * 0.26; const l = 1.75 + (i === 1 || i === 2 ? 0.2 : 0); const e: P[] = d ? [[x, 4.6 - l, o + 0.26], [x, 4.6 - l, o], [x, 4.6, o], [x, 4.6, o + 0.26]] : [[o, 4.6 - l, z], [o + 0.26, 4.6 - l, z], [o + 0.26, 4.6, z], [o, 4.6, z]]; b.viereck(e[0]!, e[1]!, e[2]!, e[3]!, i % 2 ? f : f2, 'stoff'); } if (zeichen) kraehe(b, 0, 3.75, 1.36, 0.48); });
  b.kasten(0, 4.62, 1.34, 1.2, 0.07, 0.07, '#5a3f28', 'holz'); b.kasten(1.34, 4.62, 0, 0.07, 0.07, 1.2, '#5a3f28', 'holz');
};
export const turmbanner = (b: Bauer) => banner(b, LILA, DUNKEL, true);
export const stadtbanner = (b: Bauer) => banner(b, EIGEN, '#f6f1e2', false);
export function turmzu(b: Bauer) { banner(b, BLAU, '#f6f1e2', false); b.rein(RING(0.34, 0.06, 16), '#d8402f', 'lack', [0, 3.75, 1.42]); for (let i = 0; i < 2; i++) b.rein(K(0.62, 0.07, 0.05), '#d8402f', 'lack', [0, 3.75, 1.42], [0, 0, i * H]); b.kugel(0.08, '#f6f1e2', 'lack', [0, 3.75, 1.45]); }
export function wasserbombe(b: Bauer, _: Epoche) { b.rein(new THREE.SphereGeometry(0.5, 14, 10), '#5fc3ea', 'glas'); b.rein(new THREE.ConeGeometry(0.14, 0.2, 8), '#3f93c4', 'glatt', [0, 0.55, 0], [Math.PI, 0, 0]); b.kugel(0.13, '#e8f8ff', 'lack', [-0.2, 0.22, 0.32]); }
