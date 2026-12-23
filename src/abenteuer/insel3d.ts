import * as THREE from 'three';
import { rng } from '../core/rng';
import { type Bauer, ton } from './bauer';
import { BOJEN, INSEL, INSEL_DINGE } from './boot';

/** Die Möweninsel draußen im Meer: Strand, Palmen, ein altes Wrack, eine Schatzkiste — und die Bojen der Regatta. */
export function inselBauen(b: Bauer, l: Bauer) {
  const z = rng('insel');
  const q = () => z.zahl();
  const { x, z: zz, r } = INSEL;
  // Strand: ein flacher Kuchen mit welligem Rand, der ins Wasser ausläuft.
  const rand = (a: number) => 1 + Math.sin(a * 3 + 1) * 0.045 + Math.sin(a * 7) * 0.025;
  const ring = (a: number, rr: number, y: number): [number, number, number] => [x + Math.sin(a) * rr * rand(a), y, zz + Math.cos(a) * rr * rand(a)];
  const n = 56;
  for (let i = 0; i < n; i++) {
    const [a, e] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    for (const [r0, y0, r1, y1, f] of [[r + 3, -0.62, r + 0.3, -0.12, '#b9a47c'], [r + 0.3, -0.12, r - 1.4, 0.03, '#dcc592'], [r - 1.4, 0.03, 5.6, 0.04, '#e6d2a2'], [5.6, 0.04, 0.01, 0.04, '#e6d2a2']] as const) b.viereck(ring(a, r0, y0), ring(e, r0, y0), ring(e, r1, y1), ring(a, r1, y1), f, 'sand');
    // Wiese in der Mitte.
    b.viereck(ring(a, 5.2 + Math.sin(a * 5) * 0.5, 0.055), ring(e, 5.2 + Math.sin(e * 5) * 0.5, 0.055), ring(e, 0.01, 0.055), ring(a, 0.01, 0.055), '#86a95e', 'gras');
  }
  // Palmen: gebogener Stamm aus Ringen, gefiederte Wedel.
  for (const [i, p] of INSEL_DINGE.slice(0, 3).entries()) {
    const [neig, dreh] = [0.9 + q() * 0.5, i * 2.1 + 0.4];
    let [px, pz] = [p.x, p.z];
    for (let k = 0; k < 14; k++) {
      const t = k / 13;
      px = p.x + Math.sin(dreh) * neig * t * t * 1.6;
      pz = p.z + Math.cos(dreh) * neig * t * t * 1.6;
      b.rolle(0.15 - t * 0.05, 0.2 - t * 0.06, 0.4, k % 2 ? '#a8845c' : '#947250', 'rinde', [px, 0.18 + k * 0.36, pz], [Math.cos(dreh) * t * 0.35, 0, -Math.sin(dreh) * t * 0.35], 10);
    }
    const oben = 5;
    for (let w = 0; w < 11; w++) {
      const a = (w / 11) * 6.283 + i;
      const lang = 2.3 + q() * 0.5;
      const pkt = (t: number): [number, number, number] => [px + Math.sin(a) * lang * t, oben + 0.35 * Math.sin(t * 2.2) - t * t * 1.5, pz + Math.cos(a) * lang * t];
      for (let k = 0; k < 9; k++) {
        const [u, v] = [pkt(k / 9), pkt((k + 1) / 9)];
        const br = 0.42 * Math.sin(((k + 1.2) / 10.5) * Math.PI);
        for (const s of [-1, 1]) l.viereck(u, v, [v[0] + Math.cos(a) * br * s, v[1] - br * 0.5, v[2] - Math.sin(a) * br * s], [u[0] + Math.cos(a) * br * s * 0.7, u[1] - br * 0.55, u[2] - Math.sin(a) * br * s * 0.7], ['#7da64a', '#6b9440', '#8fb556'][(w + k) % 3]!, 'glatt');
      }
    }
    for (let k = 0; k < 4; k++) b.kugel(0.15, '#7a5232', 'rinde', [px + Math.sin(k * 1.6) * 0.2, oben - 0.12, pz + Math.cos(k * 1.6) * 0.2]);
  }
  // Das Wrack: ein halber Rumpf, die Planken stehen offen.
  const w = INSEL_DINGE[3]!;
  for (let k = 0; k < 9; k++) {
    const t = (k / 8) * 2 - 1;
    const h = 1.5 + t * t * 0.55;
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) if (!(s > 0 && (k + j) % 4 === 1)) b.kasten(w.x + t * 2, 0.24 + j * (h / 4), w.z + s * (0.5 + Math.sin((j + 1) * 0.5) * 0.55) * (1 - t * t * 0.55), 0.55, h / 4 + 0.03, 0.09, ['#8a6446', '#7a5639', '#997050'][(k + j) % 3]!, 'holz', 0, s * (0.5 - j * 0.12));
    if (k % 2 === 0) b.kasten(w.x + t * 1.9, h * 0.5, w.z + 1.12 * (1 - t * t * 0.55), 0.12, h + 0.3, 0.12, '#5f432c', 'holz', 0, 0.12);
  }
  b.kasten(w.x, 1.86, w.z, 2.4, 0.08, 0.9, '#a07a56', 'holz').rolle(0.09, 0.12, 3.4, '#8a6446', 'holz', [w.x - 0.5, 2.6, w.z], [0.1, 0, 0.32], 10);
  b.viereck([w.x - 1.1, 2.6, w.z + 0.2], [w.x + 0.3, 2.5, w.z + 0.35], [w.x - 0.3, 3.7, w.z + 0.25], [w.x - 1.05, 4, w.z + 0.2], '#e9dfc8', 'stoff');
  // Schatzkiste, halb im Sand, Treibgut, Muscheln, Seesterne.
  const [kx, kz] = [x - 6.8, zz + 4.4];
  b.kasten(kx, 0.25, kz, 1, 0.5, 0.66, '#8a5a36', 'holz', 0.4).kasten(kx - 0.05, 0.75, kz - 0.32, 1, 0.5, 0.12, '#7a4e2e', 'holz', 0.4, -0.35).kasten(kx, 0.27, kz, 1.03, 0.1, 0.69, '#e6b93c', 'lack', 0.4);
  for (let i = 0; i < 22; i++) b.kugel(0.075, i % 5 ? '#f0c040' : ['#d2504a', '#4f9fc8'][i % 2]!, 'lack', [kx + (q() - 0.5) * 0.75, 0.52 + q() * 0.09, kz + (q() - 0.5) * 0.4], [1, 0.45, 1], [q(), 0, q()]);
  for (let i = 0; i < 26; i++) {
    const a = q() * 6.283;
    const p = ring(a, r - 1.6 - q() * 3, 0.06);
    if (i % 5 === 0) for (let k = 0; k < 5; k++) b.kapsel(0.035, 0.12, '#e07a4e', 'sand', [p[0] + Math.sin(k * 1.257 + a) * 0.09, 0.07, p[2] + Math.cos(k * 1.257 + a) * 0.09], [Math.PI / 2, 0, -(k * 1.257 + a)]);
    else b.kugel(0.07 + q() * 0.05, ['#f3d9c8', '#f7f0e2', '#e6b8b0'][i % 3]!, 'glatt', p, [1, 0.45, 0.8], [0, a, 0]);
  }
  for (const [a, rr, g] of [[0.7, 9.4, 0.9], [2.4, 9.8, 1.2], [2.7, 10.4, 0.7], [4.1, 9.9, 1], [5.6, 10, 1.1]] as const) b.rein(new THREE.IcosahedronGeometry(g, 1), '#9d9688', 'stein', ring(a, rr + 1.2, 0), [q() * 6, q() * 6, 0], [1.1, 0.6, 0.9], '#6b665c');
  for (let i = 0; i < 9; i++) {
    const p = ring(i * 0.7, 4.6, 0.3);
    l.rein(new THREE.IcosahedronGeometry(0.42 + q() * 0.15, 1), ton('#6b9a4c', 1.05), 'laub', p, [q() * 6, 0, 0], [1.1, 0.8, 1.1], '#4c7038');
    b.kugel(0.09, ['#e0708f', '#f0c040'][i % 2]!, 'glatt', [p[0] + 0.2, 0.66, p[2] + 0.25]);
  }
  // Bojen: rot-weiß, die erste mit Zielflagge.
  BOJEN.forEach((p, i) => {
    b.rolle(0.5, 0.62, 0.5, '#d2453a', 'lack', [p.x, -0.25, p.z], [0, 0, 0], 18).rolle(0.3, 0.5, 0.5, '#f7f0e2', 'lack', [p.x, 0.2, p.z], [0, 0, 0], 18).rolle(0.12, 0.3, 0.5, '#d2453a', 'lack', [p.x, 0.68, p.z], [0, 0, 0], 18).kugel(0.13, '#ffe2a0', 'leuchte', [p.x, 1.02, p.z]);
    if (i && i < BOJEN.length - 1) return;
    b.rolle(0.025, 0.025, 1.4, '#e9e2d2', 'lack', [p.x, 1.6, p.z], [0, 0, 0], 6);
    for (let u = 0; u < 4; u++) for (let v = 0; v < 3; v++) b.kasten(p.x + 0.12 + u * 0.2, 2.2 - v * 0.17, p.z, 0.2, 0.17, 0.02, (u + v) % 2 ? '#26242c' : '#f7f5ee', 'stoff');
  });
}
