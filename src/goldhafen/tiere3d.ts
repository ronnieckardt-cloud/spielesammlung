import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { EIGEN, haut, istGrob, teil, type Gelenk, type Phase } from './gelenk3d';

/** Schafe, Lämmer und Rehe. Alle schauen nach +z. Die Wolle nimmt die Farbe an, die jedes Tier mitbringt, das Gesicht bleibt dunkel. */
type P = [number, number, number];
export const SCHAF_TAKT = 9;

/** Wolle: eine rundliche Form, aus der überall Locken hervorstehen. Die Locken sitzen auf einer Spirale, so entsteht nie ein Raster. */
function wolle([rx, ry, rz]: P, locken: number, hoch: number, fein: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, istGrob() ? 8 : fein, istGrob() ? 6 : Math.round(fein * 0.7));
  const p = g.attributes['position']!;
  const mitten = Array.from({ length: locken }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / locken; const r = Math.sqrt(1 - y * y); return new THREE.Vector3(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r); });
  const weit = 2.35 / Math.sqrt(locken);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let nah = 9;
    for (const m of mitten) nah = Math.min(nah, m.distanceTo(v));
    const k = 1 - hoch + hoch * 1.35 * Math.sqrt(Math.max(0, 1 - (nah / weit) ** 2));
    // Ein Schaf ist oben flach und trägt den Bauch tief.
    const rund = v.y > 0 ? 1 - 0.12 * v.y * v.y : 1;
    p.setXYZ(i, v.x * rx * k, v.y * ry * k * rund, v.z * rz * k);
  }
  g.computeVertexNormals();
  // Vorne und hinten an der Naht liegen zwei Ecken auf demselben Fleck, sie brauchen dieselbe Richtung.
  const nor = g.attributes['normal']!;
  const [breit, reihen] = [g.parameters.widthSegments, g.parameters.heightSegments];
  for (let j = 0; j <= reihen; j++) { const [a, b] = [j * (breit + 1), j * (breit + 1) + breit]; v.set(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize(); nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

const DUNKEL = '#3a312b';
function schafBauen(b: Bauer, ph: Phase, frisst: boolean, lamm = false) {
  const t = (geo: THREE.BufferGeometry, f: string, art: Stoff, p: P = [0, 0, 0], d: P = [0, 0, 0], g?: Gelenk) => teil(b, ph, g, geo, f, art, p, d);
  const fell = lamm ? '#f6f2e8' : EIGEN;
  const [gr, bein] = lamm ? [0.6, 0.29] : [1, 0.33];
  const y = bein + 0.2 * gr;
  t(wolle([0.33 * gr, 0.32 * gr, 0.48 * gr], lamm ? 40 : 64, 0.2, lamm ? 24 : 38), fell, 'putz', [0, y + 0.03, -0.02]);
  // Diagonale Beine gehen zusammen. So steht es gerade da, sobald der Weg zu Ende ist.
  for (const [i, [x, z]] of ([[-0.14, 0.25], [0.14, -0.27], [0.14, 0.25], [-0.14, -0.27]] as const).entries()) {
    const g: Gelenk | undefined = frisst ? undefined : { y, z: z * gr, knie: bein * 0.52, weite: 0.36, beugt: 0.7, takt: SCHAF_TAKT / Math.sqrt(gr), versatz: i < 2 ? 0 : Math.PI };
    t(haut([[y, 0.06 * gr, 0.085 * gr], [bein * 0.72, 0.034, 0.042], [bein * 0.5, 0.029, 0.034], [bein * 0.2, 0.022, 0.026], [bein * 0.13, 0.027, 0.032]], 7), DUNKEL, 'fell', [x * gr, 0, z * gr], [0, 0, 0], g);
    t(haut([[bein * 0.14, 0.028, 0.034, 0, 0.004], [0, 0.036, 0.046, 0, 0.012]], 6), '#1c1715', 'glatt', [x * gr, 0, z * gr], [0, 0, 0], g);
  }
  // Der Kopf rupft: Er hängt am Hals und nickt. Wer schaut, hält ihn still.
  const k = lamm ? 0.78 : 1;
  const [hy, hz] = [y + 0.12 * gr, 0.33 * gr];
  const nickt: Gelenk | undefined = frisst ? { y: hy, z: hz, weite: 0.09, takt: 1, versatz: 0 } : undefined;
  const [kopf, neigt]: [P, number] = frisst ? [[0, lamm ? 0.13 : 0.16, hz + 0.3 * gr], 1.05] : [[0, y + 0.31 * gr, hz + 0.18 * gr], 0.34];
  const halsLang = Math.hypot(kopf[1] - hy, kopf[2] - hz);
  t(haut([[-0.05, 0.13 * gr, 0.15 * gr], [halsLang * 0.6, 0.085 * gr, 0.1 * gr], [halsLang, 0.07 * k, 0.08 * k]], 10), DUNKEL, 'fell', [0, hy, hz], [Math.atan2(kopf[2] - hz, kopf[1] - hy), 0, 0], nickt);
  // Der Kragen: Die Wolle reicht bis zur halben Höhe des Halses.
  const kragen = new THREE.Vector3(0, hy, hz).lerp(new THREE.Vector3(...kopf), frisst ? 0.24 : 0.34);
  t(wolle([0.18 * gr, 0.23 * gr, 0.18 * gr], 26, 0.2, lamm ? 14 : 22), fell, 'putz', kragen.toArray() as P, [Math.atan2(kopf[2] - hz, kopf[1] - hy), 0, 0], nickt);
  const m = new THREE.Matrix4().makeRotationX(neigt).setPosition(...kopf);
  const an = (x: number, py: number, z: number): P => new THREE.Vector3(x * k, py * k, z * k).applyMatrix4(m).toArray() as P;
  t(haut([[-0.1, 0.05 * k, 0.06 * k, 0, 0], [-0.02, 0.083 * k, 0.09 * k, 0, 0.004], [0.08 * k, 0.07 * k, 0.078 * k, 0, -0.004], [0.19 * k, 0.048 * k, 0.052 * k, 0, -0.012], [0.235 * k, 0.03 * k, 0.034 * k, 0, -0.014]], 10, 'z'), DUNKEL, 'fell', kopf, [neigt, 0, 0], nickt);
  t(new THREE.SphereGeometry(0.03 * k, 7, 5).scale(1.15, 0.7, 0.5), '#1a1412', 'lack', an(0, 0.004, 0.232), [neigt, 0, 0], nickt);
  if (!lamm) t(wolle([0.09, 0.055, 0.085], 12, 0.25, 14), EIGEN, 'putz', an(0, 0.085, -0.015), [neigt, 0, 0], nickt);
  for (const s of [-1, 1]) {
    t(new THREE.SphereGeometry(1, 7, 5).scale(0.085 * k, 0.018 * k, 0.036 * k), DUNKEL, 'fell', an(s * 0.135, 0.03, -0.02), [neigt, 0, s * -0.32], nickt);
    t(new THREE.SphereGeometry(0.017 * k, 7, 5), '#0f0c0a', 'lack', an(s * 0.07, 0.03, 0.075), [0, 0, 0], nickt); t(new THREE.SphereGeometry(0.0062 * k, 4, 3), '#f6f2e6', 'leuchte', an(s * 0.082, 0.038, 0.082), [0, 0, 0], nickt);
  }
  t(wolle([0.045 * gr, 0.1 * gr, 0.045 * gr], 9, 0.22, 10), fell, 'putz', [0, y - 0.01, -0.45 * gr], [-0.25, 0, 0]);
}
export const schaf = (b: Bauer) => schafBauen(b, null, false);
export const schafFrisst = (b: Bauer) => schafBauen(b, null, true);
export const lamm = (b: Bauer) => schafBauen(b, null, false, true);
/** Zum festen Aufstellen, etwa zwischen Sonnenkollektoren. */
export const schafSteht = (b: Bauer) => schafBauen(b, 0, true);

/** Reh: schlank, hohe Beine, weißer Spiegel. Es äst oder hebt den Kopf. */
export function reh(b: Bauer, schaut: boolean) {
  const [f, hell] = ['#a8683a', '#ecdcc4'];
  const t = (geo: THREE.BufferGeometry, k: string, art: Stoff = 'fell', p: P = [0, 0, 0], d: P = [0, 0, 0], s: P = [1, 1, 1], unten?: string) => b.rein(geo, k, art, p, d, s, unten);
  t(haut([[-0.47, 0.03, 0.05, 0, 0.9], [-0.4, 0.125, 0.15, 0, 0.88], [-0.22, 0.165, 0.185, 0, 0.87], [0.05, 0.145, 0.17, 0, 0.84], [0.3, 0.15, 0.2, 0, 0.86], [0.42, 0.09, 0.12, 0, 0.92]], 11, 'z'), f, 'fell', [0, 0, 0], [0, 0, 0], [1, 1, 1], '#d2a06e');
  t(new THREE.SphereGeometry(0.1, 8, 6), hell, 'fell', [0, 0.9, -0.43], [0, 0, 0], [0.95, 1.1, 0.5]);
  for (const [x, z] of [[-0.09, 0.29], [0.09, 0.33], [-0.1, -0.33], [0.1, -0.29]] as const) {
    const h = z < 0;
    t(haut([[0.86, h ? 0.07 : 0.055, h ? 0.12 : 0.08], [0.62, 0.042, h ? 0.062 : 0.048, 0, h ? -0.02 : 0], [0.42, 0.025, 0.03, 0, h ? -0.05 : 0], [0.38, 0.027, 0.032, 0, h ? -0.05 : 0], [0.08, 0.018, 0.021, 0, 0]], 7), ton(f, 0.92), 'fell', [x, 0, z]); t(haut([[0.09, 0.02, 0.024], [0, 0.026, 0.036, 0, 0.012]], 6), '#2a2019', 'glatt', [x, 0, z]);
  }
  const [hy, hz, ky, kz] = schaut ? [0.95, 0.34, 1.42, 0.52] : [0.9, 0.36, 0.24, 0.82];
  t(haut([[-0.04, 0.095, 0.14], [Math.hypot(ky - hy, kz - hz) * 0.5, 0.062, 0.085], [Math.hypot(ky - hy, kz - hz), 0.045, 0.058]], 9), f, 'fell', [0, hy, hz], [Math.atan2(kz - hz, ky - hy), 0, 0]);
  const n = schaut ? 0.25 : 1.15;
  const m = new THREE.Matrix4().makeRotationX(n).setPosition(0, ky, kz);
  const an = (x: number, y: number, z: number): P => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray() as P;
  t(haut([[-0.08, 0.035, 0.045], [0, 0.068, 0.074], [0.09, 0.055, 0.058, 0, -0.006], [0.2, 0.034, 0.036, 0, -0.014], [0.24, 0.02, 0.024, 0, -0.015]], 9, 'z'), f, 'fell', [0, ky, kz], [n, 0, 0]);
  t(new THREE.SphereGeometry(0.021, 6, 5), '#17110d', 'lack', an(0, -0.008, 0.238));
  for (const s of [-1, 1]) {
    t(new THREE.SphereGeometry(1, 7, 6), ton(f, 0.85), 'fell', an(s * 0.1, 0.105, -0.05), [n - 0.2, 0, -s * 0.75], [0.034, 0.1, 0.02]); t(new THREE.SphereGeometry(0.015, 6, 5), '#0f0c0a', 'lack', an(s * 0.058, 0.02, 0.06));
    if (schaut) for (const [h, z, w] of [[0.2, -0.02, 0.2], [0.09, 0.06, -0.5]] as const) t(new THREE.CylinderGeometry(0.004, 0.012, h, 5), '#e6d5b0', 'glatt', an(s * 0.035, 0.07 + h / 2, z), [n + w * -0.6, 0, -s * 0.22]);
  }
}
