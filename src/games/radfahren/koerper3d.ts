import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Gewachsene Formen statt Grundkörper.
 *
 * Die Vorgängerfassung steckte Zylinder und Kugeln ineinander. Das sieht aus jeder Entfernung nach Gliederpuppe
 * aus: Ein Oberschenkel ist kein Kegel, ein Rahmenrohr kein Stock. Hier entsteht jede Form als **Haut über
 * Querschnitten**: eine Folge von Ringen, jeder mit eigener Tiefe vorn und hinten und eigener Breite. Damit
 * laufen Brust, Taille und Hüfte ineinander, und eine Wade ist hinten dicker als vorn.
 */

export type Ring = {
  mitte: THREE.Vector3;
  /** Richtung der Bahn an dieser Stelle. */
  tangente: THREE.Vector3;
  /** Wohin „vorn" zeigt; wird rechtwinklig zur Bahn gerichtet. */
  vorn: THREE.Vector3;
  rVorn: number;
  rHinten: number;
  rSeite: number;
};

const _t = new THREE.Vector3();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _da = new THREE.Vector3();
const _di = new THREE.Vector3();
const _n = new THREE.Vector3();

/** Eine Haut mit fester Zahl Ringe, die je Bild neu geformt werden kann. */
export class Haut {
  readonly geo = new THREE.BufferGeometry();
  private readonly lage: Float32Array;
  private readonly norm: Float32Array;

  /** `kante` 2 = rund, größer = kastiger. */
  constructor(readonly ringe: number, readonly seiten: number, private readonly kante = 2, private readonly falten?: (s: number, w: number) => number) {
    const zahl = ringe * (seiten + 1);
    this.lage = new Float32Array(zahl * 3);
    this.norm = new Float32Array(zahl * 3);
    const uv = new Float32Array(zahl * 2);
    const idx: number[] = [];
    for (let i = 0; i < ringe; i++) {
      for (let k = 0; k <= seiten; k++) {
        const n = i * (seiten + 1) + k;
        uv[n * 2] = k / seiten;
        uv[n * 2 + 1] = i / (ringe - 1);
        if (i < ringe - 1 && k < seiten) idx.push(n, n + 1, n + seiten + 1, n + 1, n + seiten + 2, n + seiten + 1);
      }
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.norm, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
  }

  formen(ring: (i: number) => Ring): void {
    const K = this.seiten + 1;
    const L = this.lage;
    for (let i = 0; i < this.ringe; i++) {
      const r = ring(i);
      _t.copy(r.tangente).normalize();
      _v.copy(r.vorn).addScaledVector(_t, -r.vorn.dot(_t));
      if (_v.lengthSq() < 1e-8) _v.set(-_t.y, _t.x, 0);
      _v.normalize();
      _s.crossVectors(_t, _v);
      for (let k = 0; k < K; k++) {
        const w = (k / this.seiten) * Math.PI * 2;
        const c = Math.cos(w);
        const s = Math.sin(w);
        const e = 2 / this.kante;
        const cc = Math.sign(c) * Math.abs(c) ** e;
        const ss = Math.sign(s) * Math.abs(s) ** e;
        const f = this.falten ? 1 + this.falten(i / (this.ringe - 1), w) : 1;
        const a = cc * (c > 0 ? r.rVorn : r.rHinten) * f;
        const b = ss * r.rSeite * f;
        const n = (i * K + k) * 3;
        L[n] = r.mitte.x + _v.x * a + _s.x * b;
        L[n + 1] = r.mitte.y + _v.y * a + _s.y * b;
        L[n + 2] = r.mitte.z + _v.z * a + _s.z * b;
      }
    }
    // Normalen aus den Nachbarn im Gitter: glatt über die Naht hinweg.
    for (let i = 0; i < this.ringe; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(this.ringe - 1, i + 1);
      for (let k = 0; k < K; k++) {
        const kv = k === 0 ? this.seiten - 1 : k - 1;
        const kn = k === this.seiten ? 1 : k + 1;
        const a = (i * K + kv) * 3;
        const b = (i * K + kn) * 3;
        const c = (i0 * K + k) * 3;
        const d = (i1 * K + k) * 3;
        _da.set(L[b]! - L[a]!, L[b + 1]! - L[a + 1]!, L[b + 2]! - L[a + 2]!);
        _di.set(L[d]! - L[c]!, L[d + 1]! - L[c + 1]!, L[d + 2]! - L[c + 2]!);
        _n.crossVectors(_da, _di);
        if (_n.lengthSq() < 1e-16) _n.copy(_di).multiplyScalar(i === 0 ? -1 : 1);
        _n.normalize();
        const n = (i * K + k) * 3;
        this.norm[n] = _n.x;
        this.norm[n + 1] = _n.y;
        this.norm[n + 2] = _n.z;
      }
    }
    this.geo.getAttribute('position').needsUpdate = true;
    this.geo.getAttribute('normal').needsUpdate = true;
  }
}

/** Tabelle aus Stützstellen `[s, …Werte]`, weich verbunden (Catmull-Rom). */
export function tabelle(zeilen: readonly (readonly number[])[]): (s: number) => number[] {
  return (s) => {
    let i = 0;
    while (i < zeilen.length - 2 && s > zeilen[i + 1]![0]!) i++;
    const a = zeilen[i]!;
    const b = zeilen[i + 1]!;
    const v = zeilen[Math.max(0, i - 1)]!;
    const n = zeilen[Math.min(zeilen.length - 1, i + 2)]!;
    const h = b[0]! - a[0]!;
    const t = Math.max(0, Math.min(1, (s - a[0]!) / h));
    return a.slice(1).map((_, k) => {
      const j = k + 1;
      const ma = v === a ? (b[j]! - a[j]!) : ((b[j]! - v[j]!) / (b[0]! - v[0]!)) * h;
      const mb = n === b ? (b[j]! - a[j]!) : ((n[j]! - a[j]!) / (n[0]! - a[0]!)) * h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[j]! + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b[j]! + (t3 - t2) * mb;
    });
  };
}

export const v3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

/** Ein fest geformtes Rohr durch Punkte. `profil` liefert je Stelle (0 bis 1) Höhe vorn, hinten, Seite. */
export function rohr(
  punkte: readonly THREE.Vector3[],
  profil: number | ((t: number) => readonly number[]),
  opt: { ringe?: number; seiten?: number; kante?: number; vorn?: THREE.Vector3; zu?: boolean; spannung?: number } = {},
): THREE.BufferGeometry {
  const kurve = new THREE.CatmullRomCurve3([...punkte], false, 'catmullrom', opt.spannung ?? 0.5);
  const n = opt.ringe ?? Math.max(2, (punkte.length - 1) * 8);
  const zu = opt.zu ?? true;
  // Je Ende zwei Ringe extra: Mitte und Kante. Die doppelte Kante hält den Deckel flach statt rund.
  const h = new Haut(n + (zu ? 4 : 0), opt.seiten ?? 14, opt.kante ?? 2);
  const vorn = opt.vorn ?? v3(0, 0, 1);
  h.formen((j) => {
    const i = zu ? Math.max(0, Math.min(n - 1, j - 2)) : j;
    const t = i / (n - 1);
    const p = typeof profil === 'number' ? [profil, profil, profil] : profil(t);
    const f = zu && (j === 0 || j === n + 3) ? 0.0001 : 1;
    return { mitte: kurve.getPoint(t), tangente: kurve.getTangent(t), vorn, rVorn: p[0]! * f, rHinten: p[1]! * f, rSeite: p[2]! * f };
  });
  if (zu) h.geo.computeVertexNormals();
  return h.geo;
}

/** Sammelt feste Teile und verschmilzt sie je Werkstoff zu einem Körper. */
export class Teile {
  private readonly je = new Map<THREE.Material, THREE.BufferGeometry[]>();
  dazu(stoff: THREE.Material, geo: THREE.BufferGeometry, setzen?: (g: THREE.BufferGeometry) => void): this {
    setzen?.(geo);
    const roh = geo.index ? geo.toNonIndexed() : geo;
    for (const n of Object.keys(roh.attributes)) if (!['position', 'normal', 'uv'].includes(n)) roh.deleteAttribute(n);
    if (roh !== geo) geo.dispose();
    const l = this.je.get(stoff);
    if (l) l.push(roh);
    else this.je.set(stoff, [roh]);
    return this;
  }
  nach(gruppe: THREE.Object3D): THREE.Mesh[] {
    return [...this.je].map(([stoff, geos]) => {
      const m = new THREE.Mesh(mergeGeometries(geos)!, stoff);
      geos.forEach((g) => g.dispose());
      gruppe.add(m);
      return m;
    });
  }
}

/** Zylinder quer zur Fahrtrichtung (Achse z). */
export const scheibe = (r: number, breite: number, x = 0, y = 0, z = 0, seiten = 28, r2 = r) =>
  new THREE.CylinderGeometry(r, r2, breite, seiten).rotateX(Math.PI / 2).translate(x, y, z);
