import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import type { Phase } from './gelenk3d';
import { haut } from './gelenk3d';
import { mensch } from './leute3d';
import { boot, strich } from './schiffe3d';
import type { Epoche } from './waren';

/** Käpt’n Krähes Bande. Man erkennt die Bande an der Kleidung: lila-schwarz geringelt, gelbes Kopftuch, Augenbinde. */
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
