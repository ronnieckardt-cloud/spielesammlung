import * as THREE from 'three';

/** Sammelt gefärbte Körper zu einem Netz. `leucht` landet in einem zweiten Netz, das nachts strahlt. */
type P = readonly [number, number, number];
const FARBEN = new Map<string, THREE.Color>();
const farbe = (f: string) => { let c = FARBEN.get(f); if (!c) FARBEN.set(f, (c = new THREE.Color(f))); return c; };
export class Form {
  private p: number[] = [];
  private n: number[] = [];
  private c: number[] = [];
  private g: number[] = [];
  /** Kennzahl je Eckpunkt, zum Beispiel für Beine, die der Shader bewegt. */
  marke = 0;
  rein(geo: THREE.BufferGeometry, f: string, p: P = [0, 0, 0], r: P = [0, 0, 0], s: P = [1, 1, 1], unten?: string): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const [a, b, c0, c1] = [g.attributes['position']!, g.attributes['normal']!, farbe(unten ?? f), farbe(f)];
    g.computeBoundingBox();
    const [y0, y1] = [g.boundingBox!.min.y, g.boundingBox!.max.y];
    for (let i = 0; i < a.count; i++) {
      this.p.push(a.getX(i), a.getY(i), a.getZ(i)); this.n.push(b.getX(i), b.getY(i), b.getZ(i));
      const m = unten ? (a.getY(i) - y0) / Math.max(1e-5, y1 - y0) : 1;
      this.c.push(c0.r + (c1.r - c0.r) * m, c0.g + (c1.g - c0.g) * m, c0.b + (c1.b - c0.b) * m);
      this.g.push(this.marke);
    }
    g.dispose();
    return this;
  }
  kasten(x: number, y: number, z: number, b: number, h: number, t: number, f: string, dreh = 0) { return this.rein(new THREE.BoxGeometry(b, h, t), f, [x, y, z], [0, dreh, 0]); }
  rolle(r1: number, r2: number, h: number, f: string, p: P, r: P = [0, 0, 0], n = 12) { return this.rein(new THREE.CylinderGeometry(r1, r2, h, n), f, p, r); }
  kugel(r: number, f: string, p: P, s: P = [1, 1, 1], d: P = [0, 0, 0], n = 14) { return this.rein(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), f, p, d, s); }
  /** Eine Haut über Ringen entlang einer Linie: `r` = [seitlich, vorn, hinten]. */
  haut(punkte: readonly P[], r: readonly (readonly [number, number, number])[], f: string, n = 16, unten?: string): this {
    const k = new THREE.CatmullRomCurve3(punkte.map((q) => new THREE.Vector3(...q)));
    const reihen = (punkte.length - 1) * 5;
    const pos: number[] = [];
    const idx: number[] = [];
    const vorn = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i <= reihen; i++) {
      const t = i / reihen;
      const m = k.getPoint(t);
      const tan = k.getTangent(t);
      const v = vorn.clone().addScaledVector(tan, -vorn.dot(tan)).normalize();
      const s = new THREE.Vector3().crossVectors(tan, v);
      const u = t * (r.length - 1);
      const a = Math.min(r.length - 2, Math.floor(u));
      const w = u - a;
      const g = w * w * (3 - 2 * w);
      const q = [0, 1, 2].map((d) => r[a]![d]! + (r[a + 1]![d]! - r[a]![d]!) * g) as [number, number, number];
      for (let j = 0; j <= n; j++) {
        const b = (j / n) * Math.PI * 2;
        const [c, d] = [Math.cos(b), Math.sin(b)];
        const l = m.clone().addScaledVector(v, c * (c > 0 ? q[1] : q[2])).addScaledVector(s, d * q[0]);
        pos.push(l.x, l.y, l.z);
        if (i < reihen && j < n) { const e = i * (n + 1) + j; idx.push(e, e + 1, e + n + 1, e + 1, e + n + 2, e + n + 1); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // Naht schließen: erste und letzte Spalte teilen sich die Normale.
    const nn = geo.attributes['normal']!;
    for (let i = 0; i <= reihen; i++) { const [a, b] = [i * (n + 1), i * (n + 1) + n]; const q = new THREE.Vector3(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, q.x, q.y, q.z); nn.setXYZ(b, q.x, q.y, q.z); }
    return this.rein(geo, f, [0, 0, 0], [0, 0, 0], [1, 1, 1], unten);
  }
  /** Ein schon gefärbtes Netz unverändert dazunehmen. */
  roh(g: THREE.BufferGeometry, marken: ArrayLike<number>): this {
    const [a, b, c] = [g.attributes['position']!, g.attributes['normal']!, g.attributes['color']!];
    for (let i = 0; i < a.count; i++) { this.p.push(a.getX(i), a.getY(i), a.getZ(i)); this.n.push(b.getX(i), b.getY(i), b.getZ(i)); this.c.push(c.getX(i), c.getY(i), c.getZ(i)); this.g.push(marken[i]!); }
    g.dispose();
    return this;
  }
  get leer() { return this.p.length === 0; }
  fertig(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('marke', new THREE.Float32BufferAttribute(this.g, 1));
    g.computeBoundingSphere();
    return g;
  }
}
/** Heller (k > 1) oder dunkler. */
export const ton = (f: string, k: number) => { const c = new THREE.Color(f); if (k > 1) c.lerp(new THREE.Color('#ffffff'), k - 1); else c.multiplyScalar(k); return `#${c.getHexString()}`; };
