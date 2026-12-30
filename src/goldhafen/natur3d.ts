import * as THREE from 'three';
import { Bauer } from '../abenteuer/bauer';

/** Totholz, Tiere, Steine, Menschen und das, was am Straßenrand steht. Was wächst, steht in `gruen3d.ts`. */
const H = Math.PI / 2;

function ast(b: Bauer, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number, f: string) {
  const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()));
  b.rein(new THREE.CylinderGeometry(r1, r0, v.length(), 5, 1, true), f, 'rinde', [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [e.x, e.y, e.z]);
}
export function totholz(b: Bauer) { b.rolle(0.15, 0.2, 2.1, '#6e5338', 'rinde', [0, 0.17, 0], [0.05, 0, H], 8); b.rolle(0.155, 0.155, 0.02, '#cfa873', 'holz', [-1.05, 0.12, 0], [0, 0, H], 8); ast(b, 0.4, 0.2, 0, 0.75, 0.62, 0.2, 0.05, 0.02, '#6e5338'); for (const x of [-0.6, -0.1, 0.35]) b.rein(new THREE.SphereGeometry(0.17, 6, 4), '#7f9f3f', 'laub', [x, 0.28, 0.02], [0, x, 0], [1.3, 0.4, 0.8]); for (const [x, z] of [[-0.35, 0.2], [0.1, 0.22]] as const) b.rolle(0.09, 0.03, 0.05, '#d9843a', 'glatt', [x, 0.2, z], [0.4, 0, 0], 6); }
export function pilz(b: Bauer) { for (const [x, z, g] of [[0, 0, 1], [0.24, 0.12, 0.7], [-0.12, 0.22, 0.55]] as const) { b.rolle(0.05 * g, 0.07 * g, 0.22 * g, '#efe6d2', 'glatt', [x, 0.11 * g, z], [0, 0, 0], 5); b.rein(new THREE.SphereGeometry(0.16 * g, 8, 4, 0, Math.PI * 2, 0, H), '#c9402e', 'glatt', [x, 0.2 * g, z]); } }
