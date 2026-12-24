import * as THREE from 'three';
import { Form } from './form3d';

/** Drohne und die Katze, die gerettet werden will. */
const T = Math.PI / 2;
export const GRUND = (rau: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rau, envMapIntensity: 0.8 });
/** Die Katze, die auf dem Dach wartet, und die Drohne mit ihrer Kabelrolle. */
export function katzeBauen(): THREE.Mesh {
  const f = new Form(); const [a, b] = ['#d98a3f', '#f2e3c8'];
  // Sitzt aufrecht, der Schwanz liegt um die Pfoten.
  f.haut([[0, 0.03, -0.1], [0, 0.16, -0.08], [0, 0.32, 0.02], [0, 0.4, 0.05]], [[0.1, 0.1, 0.1], [0.105, 0.1, 0.1], [0.07, 0.07, 0.07], [0.045, 0.05, 0.05]], a, 14).kugel(0.085, a, [0, 0.47, 0.07], [1.05, 0.92, 0.95], [0, 0, 0], 14).kugel(0.035, b, [0, 0.445, 0.14], [1.2, 0.8, 0.8], [0, 0, 0], 10).kugel(0.01, '#c4606a', [0, 0.462, 0.166], [1, 0.8, 1], [0, 0, 0], 6);
  for (const s of [-1, 1]) { f.rein(new THREE.ConeGeometry(0.032, 0.08, 5), a, [s * 0.05, 0.56, 0.06], [0, 0, -s * 0.2]).kugel(0.016, '#2c4a1e', [s * 0.036, 0.485, 0.139], [1, 1.1, 0.6], [0, 0, 0], 8).rolle(0.026, 0.03, 0.26, b, [s * 0.05, 0.14, 0.07], [0.05, 0, 0], 8).kugel(0.034, b, [s * 0.05, 0.025, 0.09], [1, 0.7, 1.4], [0, 0, 0], 8).kugel(0.075, a, [s * 0.075, 0.08, -0.06], [0.75, 1, 1.3], [0, 0, 0], 9); }
  f.haut([[0, 0.05, -0.19], [0.13, 0.04, -0.17], [0.19, 0.035, -0.02], [0.12, 0.035, 0.13]], [[0.028, 0.028, 0.028], [0.03, 0.03, 0.03], [0.028, 0.028, 0.028], [0.018, 0.018, 0.018]], a, 8);
  const m = new THREE.Mesh(f.fertig(), GRUND(0.8));
  m.castShadow = true;
  return m;
}
export function drohneBauen(): THREE.Group {
  const g = new THREE.Group();
  const f = new Form().kugel(0.55, '#3b4248', [0, 0, 0], [1.3, 0.5, 1]).kugel(0.2, '#ff8a3c', [0, -0.05, 0.5]).rolle(0.34, 0.34, 0.5, '#e0a21c', [0, -0.6, 0], [0, 0, T], 18).rolle(0.46, 0.46, 0.06, '#d8d2c2', [-0.28, -0.6, 0], [0, 0, T], 18).rolle(0.46, 0.46, 0.06, '#d8d2c2', [0.28, -0.6, 0], [0, 0, T], 18);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) f.rein(new THREE.BoxGeometry(1.1, 0.08, 0.1), '#9aa1a5', [x * 0.6, 0.1, z * 0.5], [0, -Math.atan2(z * 0.5, x * 0.6), 0]).rein(new THREE.TorusGeometry(0.42, 0.04, 6, 22), '#ff8a3c', [x * 1.05, 0.16, z * 0.88], [T, 0, 0]);
  g.add(new THREE.Mesh(f.fertig(), GRUND(0.45)));
  const r = new THREE.Mesh(new Form().rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [1.05, 0.17, 0.88]).rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [-1.05, 0.17, 0.88]).rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [1.05, 0.17, -0.88]).rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [-1.05, 0.17, -0.88]).fertig(), new THREE.MeshBasicMaterial({ color: '#cfd8dc', transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  g.add(r);
  return g;
}
