import * as THREE from 'three';
import { rng } from '../core/rng';
import type { Bauer } from '../abenteuer/bauer';
import { NUMMER } from '../abenteuer/oberflaechen';

/**
 * Felsen. Eine runde Kugel wird an rund zehn Ebenen abgeschlagen, so entstehen Bruchflächen und Kanten wie an echtem Stein. Waagerechte Bänke machen
 * daraus geschichtetes Gestein, und wo es oben flach ist, wächst Moos.
 */
export type Fels = { farbe?: string; moos?: number; baenke?: number; fein?: number; bruch?: number; erz?: string };
export function fels(b: Bauer, x: number, y: number, z: number, [sx, sy, sz]: readonly [number, number, number], saat: number, o: Fels = {}) {
  const w = rng(saat * 7919 + 13).zahl;
  const g = new THREE.IcosahedronGeometry(1, o.fein ?? 4);
  const p = g.attributes['position']!;
  const ebenen: [THREE.Vector3, number][] = [];
  for (let i = 0; i < 11; i++) { const h = w() * 1.7 - 0.7; const a = i * 2.4 + w() * 1.2; const r = Math.sqrt(Math.max(0, 1 - h * h)); ebenen.push([new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r).normalize(), 0.62 + w() * 0.3 * (o.bruch ?? 1)]); }
  const v = new THREE.Vector3();
  const versatz = w() * 9;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const [ox, oy, oz] = [v.x, v.y, v.z];
    for (const [n, d] of ebenen) { const u = v.dot(n) - d; if (u > 0) v.addScaledVector(n, -u); }
    // Eine kleine Unruhe, überall dieselbe an derselben Stelle: Sonst rissen die Kanten auf.
    const k = 1 + 0.035 * Math.sin(ox * 9 + versatz) * Math.sin(oy * 11 + versatz * 2) + 0.03 * Math.sin(oz * 13 - ox * 7 + versatz);
    v.multiplyScalar(k);
    if (o.baenke) { const s = v.y * o.baenke + 0.35 * Math.sin(v.x * 2 + versatz); const f = s - Math.floor(s); const ein = f < 0.24 ? -0.075 * (1 - f / 0.24) : 0.03; v.x *= 1 + ein; v.z *= 1 + ein; }
    p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
  }
  g.computeVertexNormals();
  const n = p.count;
  const nor = g.attributes['normal']!;
  // Zwischen glatt und kantig: Jede Ecke mischt die Richtung ihrer Nachbarn mit der eigenen Fläche. Ganz kantig sähe es nach gefaltetem Papier aus.
  const nachbarn = new Map<string, THREE.Vector3>();
  const ecke = (i: number) => `${Math.round((p.getX(i) / sx) * 500)},${Math.round((p.getY(i) / sy) * 500)},${Math.round((p.getZ(i) / sz) * 500)}`;
  for (let i = 0; i < n; i++) { const k = ecke(i); v.fromBufferAttribute(nor, i); const q = nachbarn.get(k); if (q) q.add(v); else nachbarn.set(k, v.clone()); }
  const kante = new THREE.Vector3();
  for (let i = 0; i < n; i++) { kante.fromBufferAttribute(nor, i).multiplyScalar(0.42).addScaledVector(v.copy(nachbarn.get(ecke(i))!).normalize(), 0.58).normalize(); nor.setXYZ(i, kante.x, kante.y, kante.z); }
  const [farbe, uv, art] = [new Float32Array(n * 3), new Float32Array(n * 2), new Float32Array(n).fill(NUMMER.stein)];
  const [grund, moos, erz, c, hell] = [new THREE.Color(o.farbe ?? '#978f7f'), new THREE.Color('#6b8438'), new THREE.Color(o.erz ?? '#ffffff'), new THREE.Color(), new THREE.Color(0.74, 0.71, 0.62)];
  for (let i = 0; i < n; i++) {
    const [x1, y1, z1] = [p.getX(i) / sx, p.getY(i) / sy, p.getZ(i) / sz];
    const oben = nachbarn.get(ecke(i))!.y / Math.max(1e-5, nachbarn.get(ecke(i))!.length());
    const fleck = Math.sin(x1 * 3.1 + versatz * 3) * Math.sin(z1 * 2.7 + versatz) + 0.5 * Math.sin(y1 * 9 + x1 * 5) + 0.25 * Math.sin(x1 * 17 + z1 * 13 + versatz);
    c.copy(grund).multiplyScalar(0.96 + 0.09 * fleck + 0.1 * oben);
    // Jede Gesteinsbank hat ihren eigenen Ton, helle Flechten sitzen dazwischen.
    if (o.baenke) c.multiplyScalar(0.93 + 0.14 * Math.abs(Math.sin(Math.floor(y1 * o.baenke + 0.35 * Math.sin(x1 * 2 + versatz)) * 2.3 + versatz)));
    c.lerp(hell, Math.max(0, Math.sin(x1 * 8 + versatz) * Math.sin(z1 * 9 + y1 * 6) - 0.55) * 0.9);
    if (o.erz) c.lerp(erz, THREE.MathUtils.smoothstep(Math.sin(x1 * 5 + y1 * 7 + versatz) * Math.sin(y1 * 6 - z1 * 5), 0.5, 0.75) * 0.75);
    if (o.moos !== 0) c.lerp(moos, 0.85 * THREE.MathUtils.smoothstep(oben + fleck * 0.22 + (o.moos ?? 0.5) * 0.5, 0.86, 1.12) * THREE.MathUtils.smoothstep(y1, 0, 0.3));
    // Am Fuß ist es dunkler, dort liegt der Fels im eigenen Schatten.
    const t = 0.62 + 0.38 * THREE.MathUtils.smoothstep(y1, -0.15, 0.5);
    farbe.set([c.r * t, c.g * t, c.b * t], i * 3);
  }
  for (let i = 0; i < n; i += 3) {
    const [ax, ay, az] = [nor.getX(i), nor.getY(i), nor.getZ(i)].map(Math.abs) as [number, number, number];
    for (let k = i; k < i + 3; k++) uv.set(ay >= ax && ay >= az ? [p.getX(k), p.getZ(k)] : ax >= az ? [p.getZ(k), p.getY(k)] : [p.getX(k), p.getY(k)], k * 2);
  }
  // Was unter der Erde liegt, wird gar nicht erst gebaut.
  const bleibt: number[] = [];
  for (let i = 0; i < n; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) + y > -0.05) bleibt.push(i, i + 1, i + 2);
  const neu = new THREE.BufferGeometry();
  const nimm = (q: ArrayLike<number>, s: number) => { const r = new Float32Array(bleibt.length * s); bleibt.forEach((i, j) => { for (let k = 0; k < s; k++) r[j * s + k] = q[i * s + k]!; }); return new THREE.BufferAttribute(r, s); };
  neu.setAttribute('position', nimm(p.array, 3)); neu.setAttribute('normal', nimm(nor.array, 3)); neu.setAttribute('color', nimm(farbe, 3)); neu.setAttribute('aUv', nimm(uv, 2)); neu.setAttribute('aArt', nimm(art, 1));
  g.dispose();
  b.aufnehmen(neu, x, y, z, 1, saat * 1.7);
}

/** Felsblöcke am Strand und auf der Wiese: ein großer, daneben, was von ihm abgebrochen ist. */
export function brocken(b: Bauer, f = '#978f7f') {
  fels(b, 0, 0.16, 0, [0.74, 0.62, 0.62], 31, { farbe: f, baenke: 2.4, moos: 0.35 });
  fels(b, 0.68, 0.06, 0.32, [0.34, 0.28, 0.3], 32, { farbe: f, fein: 2, moos: 0.2 }); fels(b, -0.58, 0.04, 0.42, [0.22, 0.17, 0.2], 33, { farbe: f, fein: 2, moos: 0 });
  for (const [x, z, r] of [[0.95, 0.02, 0.07], [0.42, 0.68, 0.09], [-0.32, 0.72, 0.06]] as const) b.rein(new THREE.IcosahedronGeometry(r, 0), f, 'stein', [x, r * 0.3, z], [x, z * 3, 0], [1.2, 0.7, 1]);
}
/** Der Berg über einem Stollen: drei Felsen ineinander, davor Geröll. */
export function felsberg(b: Bauer, x: number, z: number, r: number, h: number, farbe: string, saat: number, erz?: string) {
  fels(b, x, 0, z, [r, h, r * 0.8], saat, { farbe, baenke: 3.4, fein: 7, moos: 0.45, ...(erz ? { erz } : {}) });
  fels(b, x + r * 0.72, 0, z - r * 0.12, [r * 0.58, h * 0.66, r * 0.6], saat + 1, { farbe, baenke: 2.8, moos: 0.4 }); fels(b, x - r * 0.78, 0, z + r * 0.12, [r * 0.45, h * 0.46, r * 0.5], saat + 2, { farbe, baenke: 2.2, moos: 0.4 });
  for (let i = 0; i < 5; i++) fels(b, x + r * (0.62 + (i % 3) * 0.16), 0.02, z + r * (0.62 + i * 0.09), [0.13 + (i % 3) * 0.05, 0.1 + (i % 2) * 0.05, 0.13], saat + 5 + i, { farbe, fein: 2, moos: 0 });
}
/** Ein Haufen Kohle oder Erz aus lauter Brocken. */
export function haufen(b: Bauer, x: number, z: number, r: number, h: number, farbe: string, saat: number) {
  b.rein(new THREE.ConeGeometry(r, h, 10), farbe, 'stein', [x, h / 2, z]);
  for (let i = 0; i < 16; i++) { const [w, k] = [i * 2.4, Math.sqrt((i + 0.5) / 16)]; const g = 0.13 + ((i * 7) % 5) * 0.03; fels(b, x + Math.cos(w) * r * k * 0.95, h * (1 - k) + 0.05, z + Math.sin(w) * r * k * 0.95, [g * 1.2, g, g], saat + i, { farbe, fein: 1, moos: 0 }); }
}
