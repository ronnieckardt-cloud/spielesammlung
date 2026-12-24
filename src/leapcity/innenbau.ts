import * as THREE from 'three';
import type { Form } from './form3d';

/** Sammelt Flächen für den Werkstoff der Innenräume. Jede Fläche kennt ihre Maße in Metern, ihren Stoff und ihr Zimmer. */
export type V = readonly [number, number, number];
const FARBEN = new Map<string, THREE.Color>();
const farbe = (f: string) => { let c = FARBEN.get(f); if (!c) FARBEN.set(f, (c = new THREE.Color(f))); return c; };
export type Loch = { u0: number; u1: number; v0: number; v1: number };
export class Bau {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private q: number[] = []; private k: number[] = []; private i: number[] = [];
  raum = 0;
  /** Biegt alles, was gebaut wird, an einer Linie entlang (die Regale im Oval). */
  biegen: ((p: V, n: V) => readonly [V, V]) | null = null;
  private m = new THREE.Matrix4(); private nm = new THREE.Matrix3(); private v = new THREE.Vector3();
  /** Alles, was `bau` hinzufügt, wird verschoben und gedreht. `w` ist ein Winkel wie im Grundriss. */
  an(x: number, y: number, z: number, w: number, bau: () => void) { const alt = this.m; this.m = alt.clone().multiply(new THREE.Matrix4().makeRotationY(-w).setPosition(x, y, z)); this.nm.getNormalMatrix(this.m); bau(); this.m = alt; this.nm.getNormalMatrix(alt); }
  private punkt(p: V, n: V, f: THREE.Color, m: V, marke: number) {
    this.v.set(...p).applyMatrix4(this.m); let a: V = [this.v.x, this.v.y, this.v.z];
    this.v.set(...n).applyMatrix3(this.nm).normalize(); let e: V = [this.v.x, this.v.y, this.v.z];
    if (this.biegen) [a, e] = this.biegen(a, e);
    this.p.push(...a); this.n.push(...e);
    this.c.push(f.r, f.g, f.b); this.q.push(m[0], m[1], m[2]); this.k.push(marke, this.raum);
    return this.k.length / 2 - 1;
  }
  /** Ein Viereck, das nach `hin` zeigt, ganz gleich, in welcher Reihenfolge die Ecken kommen. */
  viereck(e: readonly [V, V, V, V], hin: V, f: string, marke: number, m: readonly [V, V, V, V], normalen?: readonly [V, V, V, V]) {
    const [a, b, c2, d] = e;
    // Aus den Diagonalen: So stimmt es auch, wenn zwei Ecken zusammenfallen.
    const [ux, uy, uz, wx, wy, wz] = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2], d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let n: V = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    const um = n[0] * hin[0] + n[1] * hin[1] + n[2] * hin[2] < 0;
    if (um) n = [-n[0], -n[1], -n[2]];
    const c = farbe(f);
    const ab = this.k.length / 2;
    for (let i = 0; i < 4; i++) this.punkt(e[i]!, normalen ? normalen[i]! : n, c, m[i]!, marke);
    for (const i of um ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) this.i.push(ab + i);
  }
  kasten(x: number, y: number, z: number, b: number, h: number, t: number, f: string, marke: number, w = 0) {
    this.an(x, y, z, w, () => {
      const [i, j, k] = [b / 2, h / 2, t / 2];
      const s = (e: readonly [V, V, V, V], hin: V, br: number, ho: number) => this.viereck(e, hin, f, marke, [[0, 0, ho], [br, 0, ho], [br, ho, ho], [0, ho, ho]]);
      s([[-i, -j, k], [i, -j, k], [i, j, k], [-i, j, k]], [0, 0, 1], b, h); s([[i, -j, -k], [-i, -j, -k], [-i, j, -k], [i, j, -k]], [0, 0, -1], b, h);
      s([[i, -j, k], [i, -j, -k], [i, j, -k], [i, j, k]], [1, 0, 0], t, h); s([[-i, -j, -k], [-i, -j, k], [-i, j, k], [-i, j, -k]], [-1, 0, 0], t, h);
      s([[-i, j, k], [i, j, k], [i, j, -k], [-i, j, -k]], [0, 1, 0], b, t); s([[-i, -j, -k], [i, -j, -k], [i, -j, k], [-i, -j, k]], [0, -1, 0], b, t);
    });
  }
  /** Ein Körper aus `form3d`; dort gibt `marke` den Stoff an. */
  form(f: Form, s = 1) { this.netz(f.fertig(), new THREE.Matrix4().makeScale(s, s, s)); }
  netz(g: THREE.BufferGeometry, m: THREE.Matrix4, stoff?: { farbe: string; marke: number }) {
    const alt = this.m; this.m = alt.clone().multiply(m); this.nm.getNormalMatrix(this.m);
    const [p, n, c, k] = [g.attributes['position']!, g.attributes['normal']!, g.attributes['color'], g.attributes['marke']];
    const f = new THREE.Color(); const fest = stoff ? farbe(stoff.farbe) : null;
    const ab = this.k.length / 2;
    for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; this.punkt([x, y, z], [n.getX(i), n.getY(i), n.getZ(i)], fest ?? f.setRGB(c!.getX(i), c!.getY(i), c!.getZ(i)), [x, y + z, 1], stoff ? stoff.marke : k!.getX(i)); }
    if (g.index) for (let j = 0; j < g.index.count; j++) this.i.push(ab + g.index.getX(j)); else for (let j = 0; j < p.count; j++) this.i.push(ab + j);
    g.dispose(); this.m = alt; this.nm.getNormalMatrix(alt);
  }
  /** Eine senkrechte Wand mit Löchern: `ort` macht aus Metern entlang der Wand einen Punkt im Raum. */
  wand(ort: (u: number) => readonly [number, number], hin: V, u0: number, u1: number, v0: number, v1: number, loecher: readonly Loch[], f: string, marke: number, hoch = v1 - v0) {
    const kanten = (a: number, b: number, l: readonly number[]) => [...new Set([a, ...l.filter((q) => q > a && q < b), b])].sort((x, y) => x - y);
    const us = kanten(u0, u1, loecher.flatMap((q) => [q.u0, q.u1])); const vs = kanten(v0, v1, loecher.flatMap((q) => [q.v0, q.v1]));
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
      const [a, b, c, d] = [us[i]!, us[i + 1]!, vs[j]!, vs[j + 1]!]; const [mu, mv] = [(a + b) / 2, (c + d) / 2];
      if (loecher.some((q) => mu > q.u0 && mu < q.u1 && mv > q.v0 && mv < q.v1)) continue;
      const [p, q] = [ort(a), ort(b)];
      this.viereck([[p[0], c, p[1]], [q[0], c, q[1]], [q[0], d, q[1]], [p[0], d, p[1]]], hin, f, marke, [[a, c - v0, hoch], [b, c - v0, hoch], [b, d - v0, hoch], [a, d - v0, hoch]]);
    }
  }
  /** Waagerechte Fläche; `mx`, `mz` sind der Nullpunkt für das Muster. */
  flaeche(x0: number, z0: number, x1: number, z1: number, y: number, oben: boolean, f: string, marke: number, mx = 0, mz = 0) { this.viereck([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, oben ? 1 : -1, 0], f, marke, [[x0 - mx, z0 - mz, 1], [x1 - mx, z0 - mz, 1], [x1 - mx, z1 - mz, 1], [x0 - mx, z1 - mz, 1]]); }
  get leer() { return this.p.length === 0; }
  fertig(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    // Klein verpackt: Richtungen und Farben brauchen keine vier Bytes je Zahl. Ein ganzes Haus passt so in rund dreißig Megabyte.
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('mass', new THREE.Float32BufferAttribute(this.q, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, (n) => Math.round(n * 127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(this.c, (n) => Math.round(Math.min(1, n) * 65535)), 3, true));
    g.setAttribute('sorte', new THREE.BufferAttribute(Uint8Array.from(this.k), 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
