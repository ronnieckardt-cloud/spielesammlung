import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import { kugel, kuppel, platz, reif } from './epochen3d';
import type { Phase } from './gelenk3d';
import { haut } from './gelenk3d';
import { mensch } from './leute3d';
import { boot, strich } from './schiffe3d';
import type { Epoche } from './waren';

/** Käpt’n Krähes Bande und die Wachtürme. Man erkennt die Bande an der Kleidung: lila-schwarz geringelt, gelbes Kopftuch, Augenbinde. */
const H = Math.PI / 2;
const [LILA, DUNKEL, GELB] = ['#6a4a8f', '#2a2433', '#f2c23c'];

export function raeuber(b: Bauer, e: Epoche, chef: boolean, ph: Phase) {
  mensch(b, e, 0, ph, { hut: false, ringel: [LILA, DUNKEL] });
  const h = (q: Parameters<typeof haut>[0], f: string, art: 'stoff' | 'lack' | 'glas' = 'stoff', n = 12, falten = 0) => b.rein(haut(q, n, 'y', 2, falten), f, art);
  h([[1, 0.168, 0.134], [0.92, 0.17, 0.137]], GELB); h([[0.94, 0.05, 0.03, 0.15, 0.06], [0.72, 0.03, 0.02, 0.19, 0.07]], GELB, 'stoff', 6);
  if (e === 4) { h([[1.52, 0.11, 0.11], [1.62, 0.145, 0.15], [1.75, 0.15, 0.155], [1.86, 0.1, 0.1], [1.89, 0.03, 0.03]], LILA, 'lack', 14); h([[1.62, 0.1, 0.05, 0, 0.115], [1.72, 0.1, 0.05, 0, 0.12]], '#f7d06a', 'glas', 10); }
  else {
    // Die Augenbinde sagt „Bande“, auch von weit oben.
    h([[1.645, 0.105, 0.119], [1.7, 0.107, 0.121]], DUNKEL); for (const s of [-1, 1]) b.kugel(0.02, '#fcfcfa', 'glatt', [s * 0.041, 1.672, 0.115], [1.1, 0.8, 0.6]);
    if (!chef) { h([[1.7, 0.118, 0.13, 0, -0.008], [1.79, 0.105, 0.118, 0, -0.01], [1.86, 0.05, 0.055, 0, -0.012]], GELB); for (const s of [-1, 1]) b.rein(haut([[0, 0.012, 0.02], [0.17, 0.035, 0.012]], 6), GELB, 'stoff', [0.03 * s, 1.72, -0.13], [2.5, 0, s * 0.4]); b.kugel(0.03, GELB, 'stoff', [0, 1.73, -0.135]); }
  }
  if (chef) {
    // Käpt’n Krähe: großer Hut mit Feder, langer Mantel mit Kragen.
    if (e < 4) { h([[1.755, 0.2, 0.26], [1.79, 0.29, 0.3], [1.8, 0.27, 0.28]], DUNKEL, 'stoff', 18); h([[1.79, 0.125, 0.133], [1.93, 0.105, 0.112], [1.95, 0.04, 0.04]], DUNKEL); h([[1.79, 0.13, 0.138], [1.83, 0.126, 0.134]], GELB); }
    strich(b, [0.12, 1.84, -0.03], [0.34, 2.25, -0.3], 0.045, LILA, 'stoff', 5, 0.01);
    h([[1.5, 0.12, 0.1, 0, -0.03], [1.36, 0.2, 0.09, 0, -0.065], [1.05, 0.2, 0.07, 0, -0.12], [0.35, 0.3, 0.11, 0, -0.2]], DUNKEL, 'stoff', 16, 0.05); h([[1.6, 0.13, 0.1, 0, -0.05], [1.47, 0.12, 0.11, 0, -0.02]], LILA);
  }
}

/** Das Boot der Bande: dunkel, mit lila Segel und einer Krähe darauf. */
export function raubboot(b: Bauer, e: Epoche) {
  boot(b, e);
  if (e < 3) {
    strich(b, [0, 0.4, 0.5], [0, 4.6, 0.4], 0.07, '#4a3426', 'holz', 6); strich(b, [-1.4, 4, 0.45], [1.4, 4, 0.45], 0.05, '#4a3426', 'holz', 5);
    for (const [y, w] of [[3.55, 2.6], [2.9, 2.7], [2.25, 2.6]] as const) b.kasten(0, y, 0.56 + (3.55 - y) * 0.12, w, 0.66, 0.06, y === 2.9 ? DUNKEL : LILA, 'stoff', 0, 0.12);
    b.rein(new THREE.SphereGeometry(0.3, 9, 6), GELB, 'stoff', [0, 2.95, 0.66], [0, 0, 0], [1.2, 0.8, 0.2]); for (const s of [-1, 1]) strich(b, [s * 0.15, 2.9, 0.68], [s * 0.95, 3.3, 0.64], 0.13, GELB, 'stoff', 5, 0.02);
  } else { strich(b, [0, 0.8, -1.4], [0, 3.1, -1.6], 0.05, '#4a4f55', 'lack', 6); b.kasten(0.55, 2.75, -1.6, 1.1, 0.65, 0.05, LILA, 'stoff'); b.kasten(0.55, 2.75, -1.56, 0.5, 0.2, 0.05, GELB, 'stoff'); }
}
export function beutesack(b: Bauer) { b.rein(new THREE.SphereGeometry(0.36, 9, 7), '#c9b184', 'stoff', [0, 1.35, -0.42], [0, 0, 0], [1, 1.05, 0.85], ton('#c9b184', 0.7)); b.rolle(0.08, 0.13, 0.2, '#b59a6a', 'stoff', [0.12, 1.72, -0.34], [0.3, 0, -0.4], 7); b.rolle(0.1, 0.1, 0.05, '#7a5234', 'stoff', [0.1, 1.66, -0.35], [0.3, 0, -0.4], 7); }

/** Wachturm: Ausguck, Wasserfass und eine Spritze, die mit der Zeit immer besser wird. */
export function wachturm(b: Bauer, e: Epoche) {
  platz(b, 1, 1, e === 4 ? '#e4eaec' : e === 3 ? '#b9bdbb' : '#a89c86', e < 3 ? 'pflaster' : 'platten');
  const spritze = (y: number, f: string, l = 1.1) => { b.rolle(0.2, 0.26, 0.3, f, 'lack', [0, y, 0.25], [0, 0, 0], 10); strich(b, [0, y + 0.18, 0.2], [0.35, y + 0.5, 0.25 + l], 0.1, f, 'lack', 8, 0.06); b.rolle(0.1, 0.08, 0.12, '#f4f6f6', 'lack', [0.37, y + 0.52, 0.3 + l], [H * 0.8, 0, -0.3], 8); };
  if (e === 0) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) strich(b, [x * 0.95, 0, z * 0.95], [x * 0.7, 5, z * 0.7], 0.11, '#6e4a2c', 'holz', 6);
    for (const y of [1.4, 3]) for (const s of [-1, 1]) { strich(b, [-0.9, y - 0.8, s * 0.88], [0.8, y + 0.8, s * 0.78], 0.06, '#8a6038', 'holz'); strich(b, [s * 0.88, y - 0.8, -0.9], [s * 0.78, y + 0.8, 0.8], 0.06, '#8a6038', 'holz'); }
    b.kasten(0, 5, 0, 2.2, 0.16, 2.2, '#a87b4f', 'holz'); for (const s of [-1, 1]) { b.kasten(s * 1.05, 5.45, 0, 0.08, 0.7, 2.1, '#8a6038', 'holz'); b.kasten(0, 5.45, s * 1.05, 2.1, 0.7, 0.08, '#8a6038', 'holz'); for (const t of [-1, 1]) b.kasten(s * 0.95, 6.1, t * 0.95, 0.12, 2, 0.12, '#6e4a2c', 'holz'); }
    b.rein(new THREE.ConeGeometry(1.95, 1.4, 4), '#c9a54a', 'fell', [0, 7.75, 0], [0, Math.PI / 4, 0], [1, 1, 1], '#96752f');
    b.rolle(0.42, 0.42, 0.7, '#8a5a34', 'holz', [-0.5, 5.45, -0.45], [0, 0, 0], 11); b.rolle(0.36, 0.36, 0.04, '#4fa3bf', 'glas', [-0.5, 5.82, -0.45], [0, 0, 0], 11); spritze(5.3, '#b98b3f');
    for (let y = 0.3; y < 5; y += 0.42) b.kasten(1.02, y, 0, 0.06, 0.07, 0.55, '#a87b4f', 'holz');
  } else if (e === 1) {
    b.rolle(0.95, 1.2, 5.2, '#d8cbb0', 'stein', [0, 2.6, 0], [0, 0, 0], 14); b.rolle(1.3, 1.02, 0.6, '#c6b797', 'stein', [0, 5.4, 0], [0, 0, 0], 14); for (let i = 0; i < 9; i++) { const w = (i * Math.PI * 2) / 9; b.kasten(Math.sin(w) * 1.14, 5.95, Math.cos(w) * 1.14, 0.5, 0.55, 0.26, '#d8cbb0', 'stein', w); }
    b.kasten(0, 0.8, 1.14, 0.7, 1.5, 0.12, '#7a4a2a', 'holz'); for (const y of [2.4, 3.9]) { b.kasten(0, y, 1.08, 0.44, 0.84, 0.1, '#f6efdc', 'glatt'); b.kasten(0, y, 1.12, 0.3, 0.66, 0.08, '#33424b', 'fensterlicht'); };
    spritze(5.8, '#c9772f', 1.3); strich(b, [-0.6, 5.7, -0.5], [-0.6, 8.2, -0.5], 0.05, '#6e4a2c'); b.kasten(-0.05, 7.85, -0.5, 1.1, 0.6, 0.05, '#3f7fa5', 'stoff');
  } else if (e === 2) {
    b.rolle(0.85, 1.05, 4.6, '#a5553d', 'ziegel', [0, 2.3, 0], [0, 0, 0], 12); b.rolle(1.25, 1.25, 1.7, '#4f6f5c', 'lack', [0, 5.4, 0], [0, 0, 0], 16); for (const y of [4.75, 5.4, 6.05]) reif(b, 1.27, 0.05, '#c9a24a', 'lack', 0, y, 0);
    b.rein(new THREE.ConeGeometry(1.45, 0.8, 16), '#3f5a4b', 'lack', [0, 6.65, 0]); b.rolle(1.6, 1.6, 0.1, '#3b4146', 'lack', [0, 4.5, 0], [0, 0, 0], 16);
    for (const y of [1.6, 3.2]) { b.kasten(0, y, 0.98, 0.5, 0.86, 0.1, '#f6efdc', 'glatt'); b.kasten(0, y, 1.02, 0.36, 0.7, 0.08, '#33424b', 'fensterlicht'); } spritze(4.5, '#d9a441', 1.6); b.kasten(0, 0.75, 1, 0.7, 1.4, 0.12, '#7a2f2a', 'holz');
  } else if (e === 3) {
    b.rolle(0.5, 0.65, 4.6, '#f4f6f6', 'lack', [0, 2.3, 0], [0, 0, 0], 14); b.rolle(0.52, 0.6, 0.7, '#e2453c', 'lack', [0, 2.6, 0], [0, 0, 0], 14);
    b.rolle(1.35, 1.05, 1.3, '#7fc0dc', 'glas', [0, 5.2, 0], [0, 0, 0], 12); b.rolle(1.4, 1.4, 0.16, '#f4f6f6', 'lack', [0, 4.55, 0], [0, 0, 0], 16); b.rolle(1.42, 1.36, 0.24, '#e2453c', 'lack', [0, 5.95, 0], [0, 0, 0], 16);
    strich(b, [-0.5, 6, -0.4], [-0.5, 7.9, -0.4], 0.04, '#aab4b8', 'lack'); b.kasten(0.3, 6.35, -0.3, 1.1, 0.12, 0.2, '#f4f6f6', 'lack', 0.6); spritze(4.7, '#e2453c', 1.4);
  } else {
    b.rolle(0.35, 0.95, 5.2, '#f4f6f6', 'lack', [0, 2.6, 0], [0, 0, 0], 18); reif(b, 1.05, 0.09, '#5fe6e0', 'leuchte', 0, 3.2, 0); reif(b, 1.4, 0.07, '#5fe6e0', 'leuchte', 0, 5.6, 0);
    kugel(b, 0.85, '#8fe0ea', 'glas', 0, 6, 0); kuppel(b, 0.9, '#f4f6f6', 'lack', 0, 6.35, 0, 0.6); spritze(5.4, '#e8eef0', 1.4);
  }
}
