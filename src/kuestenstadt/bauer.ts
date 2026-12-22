import * as THREE from 'three';

/**
 * Sammelt viele Einzelteile je Werkstoff in **einem** Körper.
 *
 * Eine Häuserzeile besteht aus mehreren tausend Kästen. Einzeln gezeichnet stünde das Bild; so
 * sind es ein gutes Dutzend Zeichenaufrufe. Die Texturkoordinaten laufen in **Metern**, damit Putz
 * auf einem schmalen Sims dieselbe Körnung hat wie auf der ganzen Wand.
 */
type Sammlung = { pos: number[]; nor: number[]; uv: number[]; col: number[]; idx: number[] };
type UvBox = readonly [number, number, number, number];

const SEITEN = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
] as const;

export class Bauer<S extends string> {
  private teile = new Map<S, Sammlung>();
  private f = new THREE.Color();

  private hole(stoff: S): Sammlung {
    let s = this.teile.get(stoff);
    if (!s) this.teile.set(stoff, (s = { pos: [], nor: [], uv: [], col: [], idx: [] }));
    return s;
  }

  /** Kasten um seinen Mittelpunkt. `meter`: wie viele Meter eine Texturkachel misst. */
  kasten(
    stoff: S, x: number, y: number, z: number, sx: number, sy: number, sz: number,
    farbe: number = 0xffffff, meter = 3,
  ): void {
    const t = this.hole(stoff);
    this.f.set(farbe);
    const h = [sx / 2, sy / 2, sz / 2] as const;
    for (const s of SEITEN) {
      const basis = t.pos.length / 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const p = [0, 1, 2].map((k) => (s.n[k]! + s.u[k]! * a + s.v[k]! * b) * h[k]!) as [number, number, number];
        t.pos.push(x + p[0], y + p[1], z + p[2]);
        t.nor.push(...s.n);
        const w = [x + p[0], y + p[1], z + p[2]];
        t.uv.push(
          (w[0]! * s.u[0] + w[1]! * s.u[1] + w[2]! * s.u[2]) / meter,
          (w[0]! * s.v[0] + w[1]! * s.v[1] + w[2]! * s.v[2]) / meter,
        );
        t.col.push(this.f.r, this.f.g, this.f.b);
      }
      t.idx.push(basis, basis + 1, basis + 2, basis, basis + 2, basis + 3);
    }
  }

  /** Viereck aus vier Ecken (gegen den Uhrzeigersinn von vorn gesehen) mit eigenem Bildausschnitt. */
  viereck(stoff: S, ecken: readonly (readonly [number, number, number])[], uv: UvBox = [0, 0, 1, 1], farbe = 0xffffff): void {
    const t = this.hole(stoff);
    this.f.set(farbe);
    const [a, b, c] = ecken.map((e) => new THREE.Vector3(...e)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const basis = t.pos.length / 3;
    const [u0, v0, u1, v1] = uv;
    ecken.forEach((e, i) => {
      t.pos.push(...e);
      t.nor.push(n.x, n.y, n.z);
      t.uv.push(i === 1 || i === 2 ? u1 : u0, i >= 2 ? v1 : v0);
      t.col.push(this.f.r, this.f.g, this.f.b);
    });
    t.idx.push(basis, basis + 1, basis + 2, basis, basis + 2, basis + 3);
  }

  koerper(stoff: S, geo: THREE.BufferGeometry, x: number, y: number, z: number, farbe = 0xffffff): void {
    const t = this.hole(stoff);
    this.f.set(farbe);
    const basis = t.pos.length / 3;
    const p = geo.attributes.position!;
    const n = geo.attributes.normal!;
    const u = geo.attributes.uv!;
    for (let i = 0; i < p.count; i++) {
      t.pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      t.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      t.uv.push(u.getX(i), u.getY(i));
      t.col.push(this.f.r, this.f.g, this.f.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) t.idx.push(basis + geo.index.getX(i));
    else for (let i = 0; i < p.count; i++) t.idx.push(basis + i);
  }

  fertig(): Map<S, THREE.BufferGeometry> {
    const aus = new Map<S, THREE.BufferGeometry>();
    for (const [stoff, t] of this.teile) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(t.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3));
      g.setIndex(t.idx);
      aus.set(stoff, g);
    }
    return aus;
  }
}
