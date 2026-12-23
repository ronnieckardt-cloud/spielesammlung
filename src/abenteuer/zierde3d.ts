import * as THREE from 'three';
import { rng } from '../core/rng';
import { type Bauer, ton } from './bauer';
import type { Zone } from './welt';

/** Der Kleinkram, der eine Stadt bewohnt aussehen lässt: Efeu, Fahrräder, Briefkästen, Wäsche, Wimpel, Katzen, Gartenzwerge. */
export function zierdeBauen(b: Bauer, l: Bauer, zone: Zone) {
  const z = rng('zierde');
  const q = () => z.zahl();
  const GRUEN = ['#5c8c46', '#6b9a4c', '#4f7c3c'];

  // Efeu klettert an einigen Südwänden hoch.
  for (const [i, h] of zone.haeuser.entries()) {
    if (i % 3 !== 1 || h.z > 36) continue;
    const vorn = h.z + h.tiefe / 2;
    const seite = i % 2 ? 1 : -1;
    for (let k = 0; k < 90; k++) {
      const t = q();
      const x = h.x + seite * (h.breite / 2 - 0.12 - q() * q() * (1.5 - t * 1.1));
      const g = 0.1 + q() * 0.08;
      l.rein(new THREE.IcosahedronGeometry(g, 0), GRUEN[k % 3]!, 'laub', [x, t * Math.min(6.2, h.hoehe * 0.85), vorn + 0.08 + q() * 0.06], [q() * 6, q() * 6, 0], [1.2, 1.2, 0.5]);
    }
  }

  // Fahrräder an der Wand.
  const rad = (x: number, zz: number, f: string) => {
    for (const s of [-0.5, 0.5]) {
      b.rein(new THREE.TorusGeometry(0.32, 0.028, 6, 24), '#2f2f38', 'glatt', [x + s, 0.35, zz], [0.08, 0, 0]);
      for (let k = 0; k < 6; k++) b.rolle(0.006, 0.006, 0.62, '#c9ced2', 'lack', [x + s, 0.35, zz], [0.08, 0, k * 0.5236], 4);
    }
    const st = (x0: number, y0: number, x1: number, y1: number, r = 0.022, c = f) => b.rolle(r, r, Math.hypot(x1 - x0, y1 - y0), c, 'lack', [x + (x0 + x1) / 2, (y0 + y1) / 2, zz], [0, 0, -Math.atan2(x1 - x0, y1 - y0)], 7);
    st(-0.5, 0.35, -0.12, 0.33); st(-0.12, 0.33, -0.2, 0.78); st(-0.5, 0.35, -0.18, 0.7); st(-0.18, 0.7, 0.33, 0.76); st(-0.12, 0.33, 0.36, 0.68); st(0.5, 0.35, 0.33, 0.92);
    b.kugel(0.09, '#5a3a28', 'stoff', [x - 0.21, 0.82, zz], [1.4, 0.45, 0.9]).kapsel(0.02, 0.34, '#2f2f38', 'glatt', [x + 0.31, 0.95, zz], [Math.PI / 2, 0, 0]).kasten(x + 0.5, 0.82, zz, 0.26, 0.2, 0.3, '#b98a5c', 'holz');
  };
  rad(7.9, -8.2, '#d2504a'); rad(-26.8, -8.15, '#3f7fb8'); rad(35.2, -32, '#4f9360'); rad(-51.6, 6.4, '#e0a82e'); rad(-34.5, -51.2, '#8a64a8');

  // Briefkästen, gelb und mit Klappe.
  for (const [x, zz] of [[6.2, -8.6], [-6.4, 21.6], [35.4, -7.2], [-49.2, -9.4], [14, -50.8]] as const) {
    b.rolle(0.05, 0.05, 0.8, '#4a4f58', 'glatt', [x, 0.4, zz], [0, 0, 0], 8).kasten(x, 1.05, zz, 0.46, 0.55, 0.34, '#f0b92e', 'lack').rein(new THREE.CylinderGeometry(0.23, 0.23, 0.34, 16, 1, false, 0, Math.PI), '#f0b92e', 'lack', [x, 1.32, zz], [Math.PI / 2, -Math.PI / 2, 0]).kasten(x, 1.2, zz + 0.18, 0.32, 0.05, 0.02, '#3a3428').kasten(x, 0.98, zz + 0.18, 0.2, 0.14, 0.01, '#f7f0e2');
  }

  // Wäscheleine im Garten hinter dem Ahornweg.
  for (const [x0, x1, zz] of [[-23.2, -18.6, -22.6], [20.6, 25, -19.2]] as const) {
    for (const x of [x0, x1]) b.rolle(0.05, 0.06, 2.2, '#c79a68', 'holz', [x, 1.1, zz], [0, 0, 0], 8).kasten(x, 2.1, zz, 0.08, 0.08, 0.7, '#c79a68', 'holz');
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.7) / n) * (x1 - x0);
      const y = 2.06 - Math.sin(((i + 0.7) / n) * Math.PI) * 0.14;
      const f = ['#f7f3e8', '#e0708f', '#5f8fc0', '#f7f3e8', '#e0a82e'][i]!;
      if (i % 2) b.kasten(x, y - 0.3, zz, 0.42, 0.55, 0.03, f, 'stoff').kasten(x - 0.27, y - 0.14, zz, 0.2, 0.2, 0.03, f, 'stoff').kasten(x + 0.27, y - 0.14, zz, 0.2, 0.2, 0.03, f, 'stoff');
      else if (i === 2) { b.kasten(x, y - 0.08, zz, 0.36, 0.14, 0.03, f, 'stoff'); for (const s of [-0.1, 0.1]) b.kasten(x + s, y - 0.42, zz, 0.15, 0.6, 0.03, f, 'stoff'); } else b.kasten(x, y - 0.36, zz, 0.6, 0.7, 0.02, f, 'stoff');
      for (const s of [-0.15, 0.15]) b.kasten(x + s, y, zz, 0.025, 0.09, 0.05, '#a9784e', 'holz');
    }
    for (let i = 0; i < 12; i++) { const [a, e] = [i / 12, (i + 1) / 12]; const y = (t: number) => 2.08 - Math.sin(t * Math.PI) * 0.14; b.rolle(0.008, 0.008, (x1 - x0) / 12 + 0.01, '#e9e2d2', 'glatt', [x0 + ((a + e) / 2) * (x1 - x0), (y(a) + y(e)) / 2, zz], [0, 0, Math.PI / 2 + Math.atan2(y(e) - y(a), (x1 - x0) / 12)], 4); }
  }

  // Wimpelketten über Markt und Rummelplatz.
  const kette = (a: [number, number, number], e: [number, number, number], n: number, tief: number) => {
    const p = (t: number): [number, number, number] => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * tief, a[2] + (e[2] - a[2]) * t];
    const F = ['#d8523c', '#e0a82e', '#4f9360', '#3f7fb8', '#e0708f'];
    for (let i = 0; i < n; i++) {
      const [u, v] = [p(i / n), p((i + 0.8) / n)];
      const m = p((i + 0.4) / n);
      const spitz: [number, number, number] = [m[0], m[1] - 0.36, m[2]];
      b.viereck(spitz, v, u, u, F[i % 5]!, 'stoff').viereck(spitz, u, v, v, F[i % 5]!, 'stoff');
      const w = p((i + 1) / n);
      const l3 = Math.hypot(w[0] - u[0], w[2] - u[2]);
      b.kasten((u[0] + w[0]) / 2, (u[1] + w[1]) / 2 + 0.01, (u[2] + w[2]) / 2, l3, 0.018, 0.018, '#f7f0e2', 'glatt', -Math.atan2(w[2] - u[2], w[0] - u[0]));
    }
  };
  for (const [x, zz] of [[18.6, -30.8], [35.2, -30.8], [18.6, -20.2], [35.2, -20.2], [18.8, 20], [35.2, 20], [18.8, 34.4], [35.2, 34.4]] as const) b.rolle(0.05, 0.08, 4.6, '#e6dfcf', 'holz', [x, 2.3, zz], [0, 0, 0], 8).kugel(0.1, '#e0a82e', 'lack', [x, 4.65, zz]);
  kette([18.6, 4.5, -30.8], [35.2, 4.5, -30.8], 22, 0.7);
  kette([18.6, 4.5, -20.2], [35.2, 4.5, -20.2], 22, 0.7);
  kette([18.8, 4.5, 20], [35.2, 4.5, 34.4], 28, 0.9);
  kette([35.2, 4.5, 20], [18.8, 4.5, 34.4], 28, 0.9);

  // Katzen: eine auf dem Zaun, eine auf den Mülltonnen, eine auf dem Kai. Sie tun, was Katzen tun.
  const katze = (x: number, y: number, zz: number, f: string) => {
    b.kugel(0.15, f, 'fell', [x, y + 0.15, zz], [0.85, 1.05, 1]).kugel(0.11, f, 'fell', [x, y + 0.36, zz + 0.05]);
    for (const s of [-1, 1]) b.rein(new THREE.ConeGeometry(0.04, 0.08, 4), f, 'fell', [x + s * 0.06, y + 0.46, zz + 0.04]).kugel(0.034, '#fffef9', 'glatt', [x + s * 0.04, y + 0.38, zz + 0.135]).kugel(0.012, '#17161c', 'glatt', [x + s * 0.036, y + 0.38, zz + 0.166]).kugel(0.04, '#f7f0e2', 'fell', [x + s * 0.05, y + 0.03, zz + 0.14]);
    b.kugel(0.014, '#e0708f', 'glatt', [x, y + 0.345, zz + 0.158]);
    for (let i = 0; i < 6; i++) b.kugel(0.036, ton(f, 0.9), 'fell', [x + 0.13 + Math.sin(i * 0.5) * 0.07, y + 0.05 - i * 0.045, zz - 0.02 + i * 0.01]);
  };
  katze(-15.4, 1.02, -6.6, '#e09a4e');
  katze(-7.8, 1.28, 7.6, '#4a4650');
  katze(54.2, 0.16, 20, '#d9d2c6');

  // Gartenzwerge: Einer fällt aus der Reihe.
  const zwerg = (x: number, zz: number, f: string, dreh: number) => {
    b.rolle(0.09, 0.13, 0.22, f, 'glatt', [x, 0.13, zz], [0, 0, 0], 12).kugel(0.085, '#f0c3a0', 'glatt', [x, 0.31, zz]).rein(new THREE.ConeGeometry(0.095, 0.26, 12), '#d2453a', 'glatt', [x, 0.48, zz], [-0.1, 0, dreh]).kugel(0.08, '#f7f3ea', 'fell', [x, 0.25, zz + 0.04], [1, 1.2, 0.7]).kugel(0.022, '#e69a84', 'glatt', [x, 0.31, zz + 0.085]);
    for (const s of [-1, 1]) b.kugel(0.012, '#26242c', 'glatt', [x + s * 0.03, 0.335, zz + 0.075]);
  };
  zwerg(-13.6, -7.5, '#3f7fb8', 0); zwerg(-13.1, -7.45, '#4f9360', 0.06); zwerg(-12.5, -7.3, '#e0a82e', -0.5); zwerg(14.2, -7.4, '#8a64a8', 0.1); zwerg(-14, 7.6, '#3f7fb8', 0);

  // Plakatsäule, Zeitungsständer, Wegweiser.
  b.rolle(0.5, 0.54, 2.4, '#e9dfc8', 'putz', [18.4, 1.2, -8], [0, 0, 0], 22).rolle(0.62, 0.62, 0.12, '#4f7358', 'lack', [18.4, 2.45, -8], [0, 0, 0], 22).rein(new THREE.ConeGeometry(0.6, 0.45, 22), '#4f7358', 'lack', [18.4, 2.72, -8]).kugel(0.09, '#e6b93c', 'lack', [18.4, 2.98, -8]);
  for (const [a, y, f, h] of [[-0.5, 1.6, '#e0708f', 0.8], [0.35, 1.5, '#5f8fc0', 1], [-0.2, 0.72, '#e0a82e', 0.6], [0.95, 0.8, '#4f9360', 0.7]] as const) b.rein(new THREE.CylinderGeometry(0.525, 0.525, h, 8, 1, true, a, 0.62), f, 'glatt', [18.4, y, -8]).rein(new THREE.CylinderGeometry(0.532, 0.532, h * 0.18, 8, 1, true, a + 0.08, 0.46), '#f7f0e2', 'glatt', [18.4, y + h * 0.26, -8]).rein(new THREE.CylinderGeometry(0.532, 0.532, h * 0.34, 8, 1, true, a + 0.16, 0.3), ton(f, 0.6), 'glatt', [18.4, y - h * 0.12, -8]);
  const pfosten = (x: number, zz: number, arme: readonly (readonly [number, string])[]) => {
    b.rolle(0.06, 0.07, 2.9, '#8a6040', 'holz', [x, 1.45, zz], [0, 0, 0], 8).kugel(0.1, '#8a6040', 'holz', [x, 2.95, zz]);
    arme.forEach(([w, f], i) => b.kasten(x + Math.cos(w) * 0.5, 2.6 - i * 0.32, zz + 0.04 - Math.sin(w) * 0.5, 1, 0.24, 0.06, f, 'holz', w));
  };
  pfosten(6.6, 7.4, [[0, '#e6c98a'], [3.14, '#c9dfe6'], [0.5, '#e8b4a0']]);
  pfosten(49.6, 5, [[0, '#c9dfe6'], [3.14, '#e6c98a']]);
}
