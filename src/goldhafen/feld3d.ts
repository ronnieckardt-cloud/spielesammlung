import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import { flechtzaun } from './steinzeit3d';
import type { Epoche } from './waren';

/** Was rings um ein Feld steht: Zaun, Vogelscheuche, Garben und Ballen. Alles nach der Mode der Zeit. */
const H = Math.PI / 2;

/** Ein Stück Zaun, drei Meter entlang x. */
export function feldzaun(b: Bauer, e: Epoche) {
  if (e === -2) { flechtzaun(b, -1.5, 0, 1.5, 0, 0.55); return; }
  if (e === -1) { for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) b.kasten(-1.3 + i * 0.43 + (j % 2) * 0.12, 0.12 + j * 0.19, 0, 0.4, 0.18, 0.34 - j * 0.04, ton('#cfc3a4', 0.88 + ((i * 3 + j * 5) % 5) * 0.045), 'stein', ((i + j) % 3 - 1) * 0.08); return; }
  if (e < 2) {
    // Gespaltene Latten, von Hand gesetzt: kein Pfosten steht ganz gerade.
    for (const [x, k] of [[-1.45, 0.05], [-0.05, -0.06]] as const) b.rolle(0.045, 0.06, 0.95, '#7d6046', 'rinde', [x, 0.44, 0], [k, 0, k * 1.4], 5);
    for (const [y, k] of [[0.34, 0.02], [0.68, -0.025]] as const) for (const s of [-0.75, 0.72]) b.rolle(0.032, 0.04, 1.58, y > 0.5 ? '#8c6e50' : '#7a5d42', 'rinde', [s, y, 0.05], [0, 0, H + k * (s > 0 ? 1 : -1)], 4);
  } else if (e < 4) {
    for (const x of [-1.45, 0]) b.kasten(x, 0.48, 0, 0.08, 0.98, 0.08, e === 2 ? '#8a6a4a' : '#a9aaa2', 'holz');
    for (const y of [0.32, 0.58, 0.84]) b.kasten(0, y, 0, 3, 0.018, 0.018, '#6f7478', 'glatt');
  } else for (const x of [-1.45, 0]) { b.rolle(0.035, 0.05, 0.7, '#f0f3f3', 'lack', [x, 0.35, 0], [0, 0, 0], 6); b.rolle(0.05, 0.05, 0.04, '#5fe6e0', 'leuchte', [x, 0.72, 0], [0, 0, 0], 6); }
}
export function vogelscheuche(b: Bauer) {
  b.rolle(0.04, 0.05, 1.75, '#7a5d42', 'rinde', [0, 0.86, 0], [0.03, 0, 0.04], 5); b.rolle(0.03, 0.035, 1.35, '#7a5d42', 'rinde', [0, 1.28, 0], [0, 0, H + 0.05], 5);
  b.rein(new THREE.CylinderGeometry(0.15, 0.3, 0.72, 9, 3), '#7a3f34', 'stoff', [0, 1.08, 0], [0, 0, 0.04], [1, 1, 0.7], '#54291f');
  for (const s of [-1, 1]) { b.rein(new THREE.CylinderGeometry(0.1, 0.075, 0.46, 7), '#7a3f34', 'stoff', [s * 0.34, 1.27, 0], [0, 0, H]); for (let i = 0; i < 5; i++) b.rolle(0.008, 0.016, 0.2, '#e0c06a', 'fell', [s * 0.65, 1.25 + (i - 2) * 0.02, (i - 2) * 0.022], [0, (i - 2) * 0.25, H + (i - 2) * 0.12], 4); }
  b.kugel(0.17, '#d9c08a', 'stoff', [0, 1.6, 0], [0.95, 1.1, 0.95]); for (const s of [-1, 1]) b.kugel(0.022, '#2a201b', 'glatt', [s * 0.06, 1.63, 0.155]);
  b.rein(new THREE.CylinderGeometry(0.31, 0.34, 0.03, 12), '#a98548', 'fell', [0, 1.73, 0], [0.08, 0, 0.1]); b.rein(new THREE.ConeGeometry(0.18, 0.28, 10), '#b18d4f', 'fell', [0, 1.87, 0], [0.08, 0, 0.1]);
}
/** Geerntetes: erst Garben, die gegeneinander lehnen, ab 1900 Ballen aus der Presse. */
export function erntehaufen(b: Bauer, e: Epoche) {
  if (e < 2) { for (let i = 0; i < 6; i++) { const w = i * 1.047; b.rein(new THREE.CylinderGeometry(0.2, 0.14, 0.95, 7, 2), i % 2 ? '#dcb95c' : '#cfa849', 'fell', [Math.cos(w) * 0.24, 0.46, Math.sin(w) * 0.24], [Math.sin(w) * -0.26, 0, Math.cos(w) * 0.26], [1, 1, 1], ton('#cfa849', 0.65)); } b.rein(new THREE.ConeGeometry(0.42, 0.4, 9), '#e3c36c', 'fell', [0, 1.02, 0]); return; }
  if (e === 2) { for (const [x, y, d] of [[-0.42, 0.22, 0], [0.42, 0.22, 0.1], [0, 0.66, 0.3]] as const) { b.kasten(x, y, 0, 0.8, 0.42, 0.46, '#d9b657', 'fell', d); for (const s of [-0.2, 0.2]) b.kasten(x + s, y, 0, 0.03, 0.44, 0.48, '#8a6a34', 'glatt', d); } return; }
  b.rein(new THREE.CylinderGeometry(0.6, 0.6, 0.95, 20), e === 4 ? '#eef3ee' : '#d9b657', e === 4 ? 'lack' : 'fell', [0, 0.6, 0], [0, 0.4, H]); for (const s of [-1, 1]) b.rein(new THREE.CylinderGeometry(0.34, 0.34, 0.96, 16), e === 4 ? '#5fe6e0' : '#c29c44', e === 4 ? 'leuchte' : 'fell', [s * 0.012, 0.6, 0], [0, 0.4, H]);
}
