import * as THREE from 'three';
import { NUMMER, type Art } from './oberflaechen';

type P = readonly [number, number, number];
type Eimer = { p: number[]; n: number[]; c: number[]; u: number[]; a: number[] };

const farbspeicher = new Map<string, THREE.Color>();
function farbe(f: string): THREE.Color {
  let c = farbspeicher.get(f);
  if (!c) farbspeicher.set(f, (c = new THREE.Color(f)));
  return c;
}
/** Eine Farbe heller (k > 1) oder dunkler. */
export function ton(f: string, k: number): string {
  const n = parseInt(f.slice(1), 16);
  const q = (v: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `#${((q(n >> 16) << 16) | (q((n >> 8) & 255) << 8) | q(n & 255)).toString(16).padStart(6, '0')}`;
}

/**
 * Sammelt gefärbte Flächen und backt sie je Stadtstück zu einem Körper zusammen.
 *
 * **Nordseiten und Unterseiten werden gar nicht erst gebaut** (`ganz` aus): Die Kamera schaut immer nach Norden und sieht
 * sie nie. Das spart gut ein Drittel aller Dreiecke. Die Muster liegen in Metern auf der Fläche, auf Dächern entlang
 * der Neigung.
 */
export class Bauer {
  private eimer = new Map<string, Eimer>();
  constructor(private stueck = 0, private ganz = false) {}

  private fuer(x: number, z: number): Eimer {
    const s = this.stueck ? `${Math.floor(x / this.stueck)},${Math.floor(z / this.stueck)}` : '';
    let e = this.eimer.get(s);
    if (!e) this.eimer.set(s, (e = { p: [], n: [], c: [], u: [], a: [] }));
    return e;
  }

  /** Teile, die in zwei Richtungen dünner sind als das hier (Meter), werden gar nicht erst gebaut. */
  mindest = 0;
  /** Wie viele Ecken schon gebaut sind. */
  get zahl(): number { let n = 0; for (const e of this.eimer.values()) n += e.a.length; return n; }

  /** Ein Viereck gegen den Uhrzeigersinn, von außen gesehen. */
  viereck(a: P, b: P, c: P, d: P, f: string, art: Art, oben?: string): this {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(nx, ny, nz) || 1;
    const n: P = [nx / l, ny / l, nz / l];
    if (!this.ganz && (n[2] < -0.75 || n[1] < -0.9)) return this;
    const e = this.fuer((a[0] + c[0]) / 2, (a[2] + c[2]) / 2);
    const [w, h] = achsen(n);
    const [cu, co] = [farbe(f), farbe(oben ?? f)];
    for (const [q, k] of [[a, cu], [b, cu], [c, co], [a, cu], [c, co], [d, co]] as const) {
      e.p.push(q[0], q[1], q[2]);
      e.n.push(n[0], n[1], n[2]);
      e.c.push(k.r, k.g, k.b);
      e.u.push(q[0] * w[0] + q[1] * w[1] + q[2] * w[2], q[0] * h[0] + q[1] * h[1] + q[2] * h[2]);
      e.a.push(NUMMER[art]);
    }
    return this;
  }

  /** Quader, `y` ist die Mitte. `dreh` um die Hochachse, `kipp` um x davor. */
  kasten(x: number, y: number, z: number, b: number, h: number, t: number, f: string, art: Art = 'glatt', dreh = 0, kipp = 0): this {
    if (this.mindest && [b, h, t].sort((p, q) => p - q)[1]! < this.mindest) return this;
    const [cd, sd, ck, sk] = [Math.cos(dreh), Math.sin(dreh), Math.cos(kipp), Math.sin(kipp)];
    const q = (a: number, c: number, d: number): P => {
      const [px, y0, z0] = [(a * b) / 2, (c * h) / 2, (d * t) / 2];
      const [py, pz] = [y0 * ck - z0 * sk, y0 * sk + z0 * ck];
      return [x + px * cd + pz * sd, y + py, z - px * sd + pz * cd];
    };
    this.viereck(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), f, art);
    this.viereck(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), f, art);
    this.viereck(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1), f, art);
    this.viereck(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), f, art);
    this.viereck(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1), f, art);
    this.viereck(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), f, art);
    return this;
  }

  /** Beliebiger Körper aus three.js. Gekrümmtes bekommt sein Muster über die jeweils größte Achse. */
  rein(geo: THREE.BufferGeometry, f: string, art: Art, p: P = [0, 0, 0], dreh: P = [0, 0, 0], s: P = [1, 1, 1], unten?: string): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)), new THREE.Vector3(...s)));
    const [pos, nor] = [g.attributes['position']!, g.attributes['normal']!];
    g.computeBoundingBox();
    const [y0, y1] = [g.boundingBox!.min.y, g.boundingBox!.max.y];
    if (this.mindest) { const k = g.boundingBox!; if ([k.max.x - k.min.x, y1 - y0, k.max.z - k.min.z].sort((q, r) => q - r)[1]! < this.mindest * 1.6) { g.dispose(); return this; } }
    const e = this.fuer(p[0], p[2]);
    const [co, cu] = [farbe(f), farbe(unten ?? f)];
    for (let i = 0; i < pos.count; i += 3) {
      const [ax, ay, az] = [0, 1, 2].map((k) => Math.abs(k === 0 ? nor.getX(i) + nor.getX(i + 1) + nor.getX(i + 2) : k === 1 ? nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2) : nor.getZ(i) + nor.getZ(i + 1) + nor.getZ(i + 2))) as [number, number, number];
      for (let k = i; k < i + 3; k++) {
        const [x, y, z] = [pos.getX(k), pos.getY(k), pos.getZ(k)];
        e.p.push(x, y, z);
        e.n.push(nor.getX(k), nor.getY(k), nor.getZ(k));
        const m = unten ? (y - y0) / Math.max(1e-5, y1 - y0) : 1;
        e.c.push(cu.r + (co.r - cu.r) * m, cu.g + (co.g - cu.g) * m, cu.b + (co.b - cu.b) * m);
        if (ay >= ax && ay >= az) e.u.push(x, z);
        else if (ax >= az) e.u.push(z, y);
        else e.u.push(x, y);
        e.a.push(NUMMER[art]);
      }
    }
    g.dispose();
    return this;
  }
  /** Setzt ein schon gebautes Netz samt Farben und Mustern an eine Stelle. `eigen` ersetzt reines Weiß. */
  aufnehmen(g: THREE.BufferGeometry, x: number, y: number, z: number, gr = 1, dreh = 0, eigen?: string): this {
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dreh), new THREE.Vector3(gr, gr, gr)));
    const e = this.fuer(x, z);
    const von = e.c.length;
    for (const [name, ziel] of [['position', e.p], ['normal', e.n], ['color', e.c], ['aUv', e.u], ['aArt', e.a]] as const) { const q = g.attributes[name]!.array; for (let i = 0; i < q.length; i++) ziel.push(q[i]!); }
    if (eigen) { const f = farbe(eigen); for (let i = von; i < e.c.length; i += 3) if (Math.min(e.c[i]!, e.c[i + 1]!, e.c[i + 2]!) > 0.995) { e.c[i] = f.r; e.c[i + 1] = f.g; e.c[i + 2] = f.b; } }
    g.dispose();
    return this;
  }
  rolle(r1: number, r2: number, h: number, f: string, art: Art, p: P, dreh: P = [0, 0, 0], ecken = 14) {
    return this.rein(new THREE.CylinderGeometry(r1, r2, h, ecken), f, art, p, dreh);
  }
  kugel(r: number, f: string, art: Art, p: P, s: P = [1, 1, 1], dreh: P = [0, 0, 0], unten?: string) {
    return this.rein(new THREE.SphereGeometry(r, r > 0.2 ? 18 : r > 0.07 ? 11 : 7, r > 0.2 ? 13 : r > 0.07 ? 8 : 5), f, art, p, dreh, s, unten);
  }
  kapsel(r: number, l: number, f: string, art: Art, p: P, dreh: P = [0, 0, 0], s: P = [1, 1, 1]) {
    return this.rein(new THREE.CapsuleGeometry(r, l, r > 0.05 ? 4 : 2, r > 0.05 ? 11 : 6), f, art, p, dreh, s);
  }

  fertig(): THREE.BufferGeometry[] {
    const r = [...this.eimer.values()].map((e) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(e.c, 3));
      g.setAttribute('aUv', new THREE.Float32BufferAttribute(e.u, 2));
      g.setAttribute('aArt', new THREE.Float32BufferAttribute(e.a, 1));
      return g;
    });
    this.eimer.clear();
    return r;
  }
  eins(): THREE.BufferGeometry {
    return this.fertig()[0] ?? new THREE.BufferGeometry();
  }
}

/** Waagerechte und Falllinie einer Fläche: So liegen Dachpfannen in Reihen und Ziegel nie schief. */
function achsen(n: P): [P, P] {
  if (Math.abs(n[1]) > 0.999) return [[1, 0, 0], [0, 0, 1]];
  const l = Math.hypot(n[2], n[0]);
  const w: P = [n[2] / l, 0, -n[0] / l];
  return [w, [n[1] * w[2] - n[2] * w[1], n[2] * w[0] - n[0] * w[2], n[0] * w[1] - n[1] * w[0]]];
}
