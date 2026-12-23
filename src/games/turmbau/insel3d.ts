import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../../core/rng';

/** Die schwebende Insel, auf der der Turm steht: Wiese, Weg, Häuschen und Bäume in einem einzigen Netz. */
export function inselBauen() {
  const z = rng(7);
  const teile: THREE.BufferGeometry[] = [];
  const c = new THREE.Color();
  const dazu = (g: THREE.BufferGeometry, farbe: string, x = 0, y = 0, tz = 0, dreh = 0) => {
    const n = (g.index ? g.toNonIndexed() : g).rotateY(dreh).translate(x, y, tz);
    n.deleteAttribute('uv');
    c.set(farbe);
    const anzahl = n.attributes['position']!.count;
    n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: anzahl }, () => [c.r, c.g, c.b]).flat(), 3));
    teile.push(n);
  };
  // Boden: Rasenscheibe mit runder Kante, darunter Erde und Fels, nach unten spitz.
  const R = 8.4;
  const umriss = (r: number, w: number) => r * (1 + 0.05 * Math.sin(w * 3 + 1) + 0.035 * Math.sin(w * 7));
  const scheibe = (oben: number, unten: number, h: number, y: number, farbe: string, zack = 0) => {
    const g = new THREE.CylinderGeometry(oben, unten, h, 44, 1);
    const p = g.attributes['position']!;
    for (let i = 0; i < p.count; i++) {
      const [x, q] = [p.getX(i), p.getZ(i)];
      const w = Math.atan2(q, x);
      const f = umriss(1, w) * (1 + zack * Math.sin(w * 11) * (p.getY(i) < 0 ? 1 : 0));
      p.setX(i, x * f);
      p.setZ(i, q * f);
    }
    g.computeVertexNormals();
    dazu(g, farbe, 0, y - h / 2);
  };
  scheibe(R, R + 0.12, 0.35, 0, '#6cc04a');
  scheibe(R + 0.1, R - 0.7, 0.8, -0.35, '#a8703f', 0.03);
  scheibe(R - 0.7, 4.6, 2.2, -1.15, '#8d7f78', 0.08);
  scheibe(4.6, 1.1, 2.6, -3.35, '#776b68', 0.14);
  // Platz und Wege
  dazu(new THREE.CylinderGeometry(3, 3, 0.05, 44), '#e9dcc0', 0, 0.02);
  for (const w of [0, 1.5708, 3.1416, 4.7124]) dazu(new THREE.BoxGeometry(5.6, 0.04, 1), '#e9dcc0', Math.cos(w) * 5.2, 0.015, -Math.sin(w) * 5.2, w);
  // Häuschen
  const dach = ['#e4572e', '#3a86c8', '#f2a541', '#7b5ea7', '#2a9d8f'];
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * 6.2832 + 0.26;
    const r = i % 2 ? 6.9 : 5.1;
    const [x, q] = [Math.cos(w) * r, Math.sin(w) * r];
    const [b, h, t] = [z.bereich(9, 13) / 10, z.bereich(7, 14) / 10, z.bereich(9, 12) / 10];
    const d = Math.round(-w / 1.5708) * 1.5708;
    dazu(new THREE.BoxGeometry(b, h, t), i % 3 ? '#fff4e2' : '#ffe0c2', x, h / 2, q, d);
    dazu(new THREE.ConeGeometry(Math.max(b, t) * 0.82, 0.62, 4).rotateY(0.7854), dach[i % dach.length]!, x, h + 0.31, q, d);
    // Fenster und Türen als flache Kästchen, die aus der Wand ragen
    for (const s of [-1, 1]) {
      dazu(new THREE.BoxGeometry(0.2, 0.26, t + 0.04).translate(s * b * 0.24, 0, 0), '#4d7ea8', x, h * 0.62, q, d);
      dazu(new THREE.BoxGeometry(b + 0.04, 0.26, 0.2).translate(0, 0, s * t * 0.24), '#4d7ea8', x, h * 0.62, q, d);
    }
  }
  // Bäume zwischen den Häusern
  for (let i = 0; i < 34; i++) {
    const w = z.zahl() * 6.2832;
    const r = 4 + z.zahl() * 4;
    const [x, q] = [Math.cos(w) * r, Math.sin(w) * r];
    const naheHaus = Array.from({ length: 12 }, (_, k) => k).some((k) => {
      const v = (k / 12) * 6.2832 + 0.26;
      const s = k % 2 ? 6.9 : 5.1;
      return Math.hypot(x - Math.cos(v) * s, q - Math.sin(v) * s) < 1.15;
    });
    if (naheHaus || Math.min(Math.abs(x), Math.abs(q)) < 0.8 || r > 7.7) continue;
    const g = 0.7 + z.zahl() * 0.5;
    dazu(new THREE.CylinderGeometry(0.05 * g, 0.08 * g, 0.4 * g, 7), '#7a5230', x, 0.2 * g, q);
    if (i % 3) {
      dazu(new THREE.IcosahedronGeometry(0.42 * g, 2), i % 2 ? '#3f9b46' : '#57b04c', x, 0.72 * g, q);
      dazu(new THREE.IcosahedronGeometry(0.28 * g, 2), '#6cc257', x + 0.2 * g, 0.95 * g, q + 0.1);
    } else for (let k = 0; k < 3; k++) dazu(new THREE.ConeGeometry((0.42 - k * 0.1) * g, 0.5 * g, 10), k % 2 ? '#2f8a52' : '#277a48', x, (0.5 + k * 0.3) * g, q);
  }
  const geo = mergeGeometries(teile)!;
  teile.forEach((t) => t.dispose());
  const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, stoff);
  mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, aufraeumen: () => { geo.dispose(); stoff.dispose(); } };
}
