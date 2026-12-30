import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../core/rng';
import type { Bauer } from '../abenteuer/bauer';
import { ZELLE, type Zelle } from './blatt';

/** Alles, was wächst: Karten mit Bildern aus der Blatttafel (`blatt.ts`) und Stämme als Röhren. Rechnet nur Netze, braucht also keinen Browser. */
type V = [number, number, number];
const PI2 = Math.PI * 2;
const kreuz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const farbe = new THREE.Color();

class Gewaechs {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private u: number[] = [];
  readonly r: () => number;
  constructor(saat: number) { this.r = rng(saat * 7919 + 13).zahl; }
  /** Vier Ecken gegen den Uhrzeiger ab unten links. `hell` unten und oben, `n` die Richtung, aus der das Licht zählt. */
  karte(a: V, b: V, c: V, d: V, z: Zelle, n: V | readonly [V, V, V, V], unten: V, oben: V, teil: readonly [number, number, number, number] = [0, 0, 1, 1]) {
    const [sx, sy, sb, sh] = ZELLE[z];
    const rand = z === 'erde' ? 0.012 : 0.004;
    const [u0, u1] = [(sx + sb * teil[0]) / 4 + rand, (sx + sb * teil[2]) / 4 - rand];
    const [v0, v1] = [(sy + sh * teil[1]) / 4 + rand, (sy + sh * teil[3]) / 4 - rand * 0.4];
    const viele = Array.isArray(n[0]) ? (n as readonly [V, V, V, V]) : ([n, n, n, n] as [V, V, V, V]);
    const e = [[a, u0, v1, unten, viele[0]], [b, u1, v1, unten, viele[1]], [c, u1, v0, oben, viele[2]], [d, u0, v0, oben, viele[3]]] as const;
    for (const i of [0, 1, 2, 0, 2, 3]) { const [q, u, v, f, m] = e[i]!; this.p.push(...q); this.u.push(u, v); this.c.push(...f); this.n.push(...m); }
  }
  /** Eine Karte um einen Mittelpunkt, `dir` ist ihre Flächenrichtung. */
  tupf(o: V, dir: V, g: number, z: Zelle, n: V, f: V, roll = this.r() * PI2, hoch = g) {
    const hilf: V = Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    const s = norm(kreuz(hilf, dir)); const t = kreuz(dir, s);
    const [cr, sr] = [Math.cos(roll) / 2, Math.sin(roll) / 2];
    const x: V = [(s[0] * cr + t[0] * sr) * g, (s[1] * cr + t[1] * sr) * g, (s[2] * cr + t[2] * sr) * g];
    const y: V = [(t[0] * cr - s[0] * sr) * hoch, (t[1] * cr - s[1] * sr) * hoch, (t[2] * cr - s[2] * sr) * hoch];
    const e = (i: number, j: number): V => [o[0] + x[0] * i + y[0] * j, o[1] + x[1] * i + y[1] * j, o[2] + x[2] * i + y[2] * j];
    const dunkel: V = [f[0] * 0.86, f[1] * 0.86, f[2] * 0.86];
    this.karte(e(-1, -1), e(1, -1), e(1, 1), e(-1, 1), z, n, dunkel, f);
  }
  /** Stamm oder Ast durch mehrere Punkte. */
  rohr(punkte: readonly V[], radien: readonly number[], z: Zelle = 'rinde', ecken = 6, f: V = [1, 1, 1]) {
    for (let i = 0; i + 1 < punkte.length; i++) {
      const [p, q] = [punkte[i]!, punkte[i + 1]!];
      const d = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      const s = norm(kreuz(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)); const t = kreuz(d, s);
      const e = (o: V, k: number, r: number): [V, V] => { const w = (k / ecken) * PI2; const n: V = [s[0] * Math.cos(w) + t[0] * Math.sin(w), s[1] * Math.cos(w) + t[1] * Math.sin(w), s[2] * Math.cos(w) + t[2] * Math.sin(w)]; return [[o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r], n]; };
      const fuss: V = i ? f : [f[0] * 0.62, f[1] * 0.62, f[2] * 0.62];
      for (let k = 0; k < ecken; k++) { const [a, na] = e(p, k, radien[i]!); const [b, nb] = e(p, k + 1, radien[i]!); const [c, nc] = e(q, k + 1, radien[i + 1]!); const [g, ng] = e(q, k, radien[i + 1]!); this.karte(a, b, c, g, z, [na, nb, nc, ng], fuss, f, [k / ecken, 0.02, (k + 1) / ecken, 0.98]); }
    }
  }
  /** Eine Krone aus Ballen: außen helle Büschel, innen dunkle, oben im Licht. */
  krone(ballen: readonly (readonly [x: number, y: number, z: number, r: number, flach?: number])[], zahl: number, g: number, z: Zelle, f: string, tief = 0.42) {
    farbe.set(f);
    const grund: V = [farbe.r, farbe.g, farbe.b];
    const alle = ballen.reduce((s, q) => s + q[3] * q[3], 0);
    const [yMin, yMax] = [Math.min(...ballen.map((q) => q[1] - q[3])), Math.max(...ballen.map((q) => q[1] + q[3]))];
    const mitte: V = [0, yMin + (yMax - yMin) * 0.35, 0];
    for (const q of ballen) {
      const n = Math.max(5, Math.round((zahl * q[3] * q[3]) / alle));
      for (let i = 0; i < n; i++) {
        const h = 1 - ((i + 0.5) / n) * 1.86; const w = i * 2.39996 + q[0] * 9 + q[3];
        const k = Math.sqrt(Math.max(0, 1 - h * h));
        const dir: V = norm([Math.cos(w) * k, h, Math.sin(w) * k]);
        const tiefe = i % 4 === 3 ? 0.42 : 0.72 + this.r() * 0.26;
        const o: V = [q[0] + dir[0] * q[3] * tiefe, q[1] + dir[1] * q[3] * tiefe * (q[4] ?? 0.85), q[2] + dir[2] * q[3] * tiefe];
        const aus = norm([o[0] - mitte[0] + dir[0] * 0.7, o[1] - mitte[1] + dir[1] * 0.7 + 0.25, o[2] - mitte[2] + dir[2] * 0.7]);
        const blick = norm([dir[0] + (this.r() - 0.5) * 1.1, dir[1] + 0.35 + (this.r() - 0.5) * 0.8, dir[2] + (this.r() - 0.5) * 1.1]);
        // Unten und innen kommt wenig Licht an.
        const licht = tief + (1.12 - tief) * Math.min(1, ((o[1] - yMin) / (yMax - yMin)) * 0.62 + Math.max(0, tiefe - 0.4) * 0.62) + (this.r() - 0.5) * 0.14;
        this.tupf(o, blick, g * (0.82 + this.r() * 0.4), z, aus, [grund[0] * licht, grund[1] * licht, grund[2] * licht]);
      }
    }
  }
  /** Halme, Ähren, Blumen: aufrechte Karten, über Kreuz. */
  steht(x: number, z: number, b: number, h: number, bild: Zelle, dreh: number, f: V = [1, 1, 1], lehnt = 0) {
    const [c, s] = [Math.cos(dreh) * b * 0.5, Math.sin(dreh) * b * 0.5];
    const [lx, lz] = [-Math.sin(dreh) * lehnt * h, Math.cos(dreh) * lehnt * h];
    this.karte([x - c, 0, z - s], [x + c, 0, z + s], [x + c + lx, h, z + s + lz], [x - c + lx, h, z - s + lz], bild, [0.1, 0.95, 0.2], [f[0] * 0.5, f[1] * 0.5, f[2] * 0.5], f);
  }
  boden(b: number, y: number, z: Zelle, f: V) { this.karte([-b, y, b], [b, y, b], [b, y, -b], [-b, y, -b], z, [0, 1, 0], f, f); }
  netz(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.userData['blatt'] = true;
    return g;
  }
}
const pflanze = (saat: number, tu: (g: Gewaechs) => void) => () => { const g = new Gewaechs(saat); tu(g); return g.netz(); };

/** Nadelbaum: Quirle aus hängenden Zweigen, nach oben kürzer und steiler. */
function nadelbaum(g: Gewaechs, h: number, breit: number, f: V, quirle: number) {
  g.rohr([[0, 0, 0], [0.02, h * 0.5, 0], [0, h * 0.97, 0]], [0.17, 0.1, 0.02]);
  for (let i = 0; i < quirle; i++) {
    const t = i / (quirle - 1);
    const y = h * (0.13 + t * 0.8);
    const l = breit * (1 - Math.pow(t, 1.15) * 0.86) * (0.9 + g.r() * 0.16);
    const n = Math.max(4, Math.round(8 - t * 4));
    for (let k = 0; k < n; k++) {
      const w = (k / n) * PI2 + i * 1.3 + (g.r() - 0.5) * 0.35;
      const m = l * (0.84 + g.r() * 0.3);
      const [c, s] = [Math.cos(w), Math.sin(w)];
      const faellt = m * (0.34 - t * 0.62);
      const b = m * 0.52;
      const licht = 0.62 + t * 0.42 + (g.r() - 0.5) * 0.16;
      const [vorn, innen]: [V, V] = [[f[0] * licht, f[1] * licht, f[2] * licht], [f[0] * licht * 0.42, f[1] * licht * 0.42, f[2] * licht * 0.42]];
      const [quer, hoch]: [V, number] = [[-s * b, 0, c * b], y + 0.05];
      const nn = norm([c * 0.75, 0.8, s * 0.75]);
      // Das Bild liegt längs: links der Stamm, rechts die Spitze. Darum sind hier die Ecken gedreht.
      const [a1, a2]: [V, V] = [[quer[0] * 0.75, hoch, quer[2] * 0.75], [-quer[0] * 0.75, hoch, -quer[2] * 0.75]];
      const [e1, e2]: [V, V] = [[c * m + quer[0], hoch - faellt - 0.04, s * m + quer[2]], [c * m - quer[0], hoch - faellt - 0.04, s * m - quer[2]]];
      laengs(g, a1, a2, e1, e2, 'tanne', nn, innen, vorn);
    }
  }
}
/** Karte, deren Bild von a (Ansatz) nach e (Spitze) läuft. */
function laengs(g: Gewaechs, a1: V, a2: V, e1: V, e2: V, z: Zelle, n: V, innen: V, vorn: V, von = 0, bis = 1) {
  const h = g as unknown as { p: number[]; n: number[]; c: number[]; u: number[] };
  const [sx, sy, sb, sh] = ZELLE[z];
  const [u0, u1, v0, v1] = [(sx + sb * von) / 4 + 0.003, (sx + sb * bis) / 4 - 0.003, sy / 4 + 0.003, (sy + sh) / 4 - 0.003];
  const e = [[a1, u0, v0, innen], [e1, u1, v0, vorn], [e2, u1, v1, vorn], [a2, u0, v1, innen]] as const;
  for (const i of [0, 1, 2, 0, 2, 3]) { const [q, u, v, f] = e[i]!; h.p.push(...q); h.u.push(u, v); h.c.push(...f); h.n.push(...n); }
}
/** Wedel: gebogen, aus drei Stücken. */
function wedel(g: Gewaechs, o: V, w: number, l: number, b: number, auf: number, faellt: number, z: Zelle, f: V) {
  const [c, s] = [Math.cos(w), Math.sin(w)];
  const punkt = (t: number): V => [o[0] + c * l * t * (1 - t * 0.12), o[1] + auf * t - faellt * t * t, o[2] + s * l * t * (1 - t * 0.12)];
  for (let i = 0; i < 3; i++) {
    const [p, q] = [punkt(i / 3), punkt((i + 1) / 3)];
    const e = (r: V, k: number): V => [r[0] - s * b * k, r[1], r[2] + c * b * k];
    const hell = (t: number): V => { const k = 0.6 + t * 0.5; return [f[0] * k, f[1] * k, f[2] * k]; };
    laengs(g, e(p, 1), e(p, -1), e(q, 1), e(q, -1), z, norm([c * 0.4, 1, s * 0.4]), hell(i / 3), hell((i + 1) / 3), i / 3, (i + 1) / 3);
  }
}

/** Feldfrucht: dicht in Reihen, am Rand etwas lockerer. */
function reihen(g: Gewaechs, tu: (x: number, z: number, i: number) => void, spalten: number, zeilen: number) {
  for (let j = 0; j < zeilen; j++) for (let i = 0; i < spalten; i++) tu(-1.42 + ((i + 0.5) / spalten) * 2.84 + (g.r() - 0.5) * 0.16, -1.42 + ((j + 0.5) / zeilen) * 2.84 + (g.r() - 0.5) * 0.1, j * spalten + i);
}
const halbhell = (g: Gewaechs, r: number, gr: number, b: number): V => { const k = 0.86 + g.r() * 0.3; return [r * k, gr * k, b * k]; };

export const GRUEN = {
  baum0: pflanze(1, (g) => { g.rohr([[0, 0, 0], [0.06, 1, 0.03], [0.02, 1.9, 0]], [0.27, 0.17, 0.12], 'rinde', 7); for (const [x, y, z] of [[0.85, 2.3, 0.25], [-0.8, 2.4, -0.15], [0.1, 2.5, -0.8], [-0.1, 2.35, 0.75]] as V[]) g.rohr([[0.03, 1.35, 0], [x * 0.55, 1.95, z * 0.55], [x, y, z]], [0.1, 0.07, 0.03], 'rinde', 5); g.krone([[0, 2.85, 0, 1.02], [0.95, 2.45, 0.3, 0.78], [-0.92, 2.5, -0.15, 0.8], [0.12, 2.4, -0.95, 0.74], [-0.08, 2.35, 0.92, 0.74], [0.25, 3.45, 0.1, 0.66]], 128, 1.02, 'laub', '#ffffff'); }),
  baum1: pflanze(2, (g) => { g.rohr([[0, 0, 0], [0.03, 1.2, 0], [0, 2.8, 0]], [0.2, 0.13, 0.05]); g.krone([[0, 1.75, 0, 0.92, 1], [0.12, 2.55, 0.05, 0.84, 1], [-0.06, 3.35, 0, 0.62, 1.1]], 96, 0.92, 'laub', '#dff0c4'); }),
  baum2: pflanze(3, (g) => { g.rohr([[0, 0, 0], [0.12, 1.5, 0.05], [0.05, 3.5, 0]], [0.12, 0.085, 0.03], 'birkenrinde'); for (const [x, y, z] of [[0.6, 2.4, 0.2], [-0.55, 2.7, -0.2]] as V[]) g.rohr([[0.1, 1.7, 0.04], [x, y, z]], [0.05, 0.02], 'birkenrinde', 4); g.krone([[0.1, 2.5, 0.05, 0.66, 1.15], [-0.2, 3.25, 0, 0.55, 1.15], [0.45, 2.1, 0.25, 0.46, 1.1], [-0.4, 2.3, -0.25, 0.46, 1.1]], 84, 0.74, 'birke', '#ffffff', 0.55); }),
  baum3: pflanze(4, (g) => { g.rohr([[0, 0, 0], [0.05, 0.9, 0], [0.4, 1.6, 0.1]], [0.16, 0.11, 0.04]); g.rohr([[0.05, 0.85, 0], [-0.45, 1.65, -0.1]], [0.09, 0.03], 'rinde', 5); g.krone([[0, 1.95, 0, 0.82], [0.62, 1.7, 0.2, 0.56], [-0.6, 1.75, -0.1, 0.56]], 82, 0.74, 'bluete', '#ffffff', 0.66); }),
  baum4: pflanze(5, (g) => { g.rohr([[0, 0, 0], [-0.04, 0.95, 0], [-0.3, 1.7, 0.1]], [0.16, 0.11, 0.04]); g.rohr([[0, 0.8, 0], [0.42, 1.6, -0.1]], [0.09, 0.03], 'rinde', 5); g.krone([[0, 1.9, 0, 0.85], [0.55, 1.75, -0.25, 0.56], [-0.5, 1.7, 0.3, 0.56]], 82, 0.74, 'bluete', '#fdf6ff', 0.66); }),
  /** Ölbaum: knorriger Stamm, silbriges Laub in lockeren Ballen. */
  olive: pflanze(33, (g) => { g.rohr([[0, 0, 0], [0.1, 0.45, 0.04], [0.02, 0.95, 0]], [0.24, 0.16, 0.13], 'rinde', 7, [1.15, 1.1, 1]); for (const [x, y, z] of [[0.62, 1.6, 0.12], [-0.55, 1.65, -0.2], [0.05, 1.8, 0.45]] as V[]) g.rohr([[0.02, 0.9, 0], [x * 0.5, 1.25, z * 0.5], [x, y, z]], [0.1, 0.07, 0.025], 'rinde', 5, [1.15, 1.1, 1]); g.krone([[0.6, 1.75, 0.1, 0.62, 0.72], [-0.58, 1.8, -0.2, 0.6, 0.72], [0.05, 1.95, 0.5, 0.56, 0.7], [0.05, 2.2, -0.1, 0.6, 0.72]], 104, 0.62, 'laub', '#dfe6d6', 0.5); }),
  /** Zypresse: eine schmale dunkle Säule. */
  zypresse: pflanze(34, (g) => { g.rohr([[0, 0, 0], [0, 1, 0]], [0.14, 0.09]); g.krone([[0, 0.95, 0, 0.42, 1.5], [0.02, 1.7, 0, 0.46, 1.5], [-0.02, 2.5, 0, 0.4, 1.6], [0.01, 3.25, 0, 0.29, 1.8], [0, 3.85, 0, 0.15, 2.4]], 118, 0.5, 'laub', '#a9c08a', 0.42); }),
  buche: pflanze(6, (g) => { g.rohr([[0, 0, 0], [0.05, 1.6, 0], [0, 3, 0]], [0.18, 0.13, 0.07], 'rinde', 6, [1.5, 1.45, 1.4]); for (const [x, y, z] of [[0.7, 2.8, 0.1], [-0.6, 2.95, 0.2]] as V[]) g.rohr([[0.03, 1.8, 0], [x, y, z]], [0.07, 0.03], 'rinde', 4, [1.5, 1.45, 1.4]); g.krone([[0.05, 3.25, 0, 0.98], [0.72, 2.8, 0.15, 0.66], [-0.65, 2.9, -0.1, 0.68], [0, 3.95, 0, 0.55]], 104, 0.96, 'laub', '#eef3a8'); }),
  kiefer: pflanze(7, (g) => { g.rohr([[0, 0, 0], [0.12, 1.9, 0], [-0.05, 3.9, 0]], [0.17, 0.12, 0.05], 'rinde', 6, [1.55, 1.05, 0.8]); const l: [number, number, number, number, number][] = [[0.72, 2.6, 0.12, 0.56, 0.5], [-0.7, 3.05, -0.1, 0.6, 0.5], [0.35, 3.45, 0.3, 0.5, 0.55], [-0.05, 4.05, -0.05, 0.62, 0.6], [0.1, 3.1, -0.65, 0.46, 0.5]]; for (const [x, y, z] of l) g.rohr([[0.04, y - 0.45, 0], [x, y - 0.12, z]], [0.06, 0.03], 'rinde', 4, [1.4, 1, 0.8]); g.krone(l, 88, 0.86, 'kiefer', '#ffffff', 0.5); }),
  tanne: pflanze(8, (g) => nadelbaum(g, 4.4, 1.28, [1, 1.02, 1], 11)),
  faellbaum: pflanze(8, (g) => nadelbaum(g, 4.4, 1.28, [1, 1.02, 1], 11)),
  palme: pflanze(9, (g) => { g.rohr([[0, 0, 0], [0.12, 1.1, 0], [0.38, 2.3, 0.05], [0.55, 3.35, 0.08]], [0.2, 0.14, 0.12, 0.1], 'rinde', 7, [1.5, 1.35, 1.1]); for (let i = 0; i < 13; i++) { const w = i * 2.39996; const jung = i > 9; wedel(g, [0.55, 3.35, 0.08], w, jung ? 1.35 : 1.85 + g.r() * 0.3, 0.42, jung ? 1.5 : 0.75, jung ? 0.95 : 1.5 + g.r() * 0.35, 'palme', [1, 1.02, 0.95]); } for (let i = 0; i < 4; i++) g.tupf([0.55 + Math.cos(i * 1.6) * 0.17, 3.2, 0.08 + Math.sin(i * 1.6) * 0.17], [Math.cos(i * 1.6), 0.1, Math.sin(i * 1.6)], 0.26, 'rinde', [Math.cos(i * 1.6), 0.4, Math.sin(i * 1.6)], [1.3, 0.95, 0.6]); }),
  strauch: pflanze(10, (g) => { g.krone([[0, 0.32, 0, 0.48, 0.8], [0.42, 0.26, 0.16, 0.36, 0.8], [-0.36, 0.24, -0.12, 0.34, 0.8]], 34, 0.56, 'laub', '#e6f2d0', 0.45); for (let i = 0; i < 3; i++) g.tupf([Math.cos(i * 2.2) * 0.34, 0.5 + i * 0.05, Math.sin(i * 2.2) * 0.3], [0.2, 0.9, 0.4], 0.36, 'bluete', [0, 1, 0.2], [1, 0.95, 0.98]); }),
  hecke: pflanze(11, (g) => g.krone([[-0.9, 0.42, 0, 0.48, 0.95], [-0.3, 0.44, 0, 0.48, 0.95], [0.3, 0.42, 0, 0.48, 0.95], [0.9, 0.44, 0, 0.48, 0.95]], 64, 0.52, 'efeu', '#ffffff', 0.45)),
  /** Efeu und wilder Wein an der Wand: ein Meter im Quadrat, unten dicht, oben in Ranken. Schaut nach +z. */
  ranke: pflanze(30, (g) => { for (let i = 0; i < 30; i++) { const y = Math.pow(g.r(), 1.25); const x = (g.r() - 0.5) * (1 - y * 0.45) + Math.sin(y * 5) * 0.12; const l = 0.55 + y * 0.5 + (g.r() - 0.5) * 0.3; g.tupf([x, y * 0.95 + 0.04, 0.05 + g.r() * 0.07], [(g.r() - 0.5) * 0.7, 0.35, 1], 0.36, 'efeu', [x * 0.4, 0.35, 0.9], [l * 0.95, l, l * 0.85]); } }),
  /** Ein Meter Balkonkasten mit Geranien. */
  kasten: pflanze(31, (g) => { for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.145; g.tupf([x, 0.1 + (i % 2) * 0.05, 0.03], [(g.r() - 0.5) * 0.6, 0.7, 0.8], 0.34, 'laub', [0, 0.8, 0.6], [0.9, 1, 0.75]); g.tupf([x + 0.05, 0.17 + (i % 3) * 0.03, 0.09], [0, 0.5, 1], 0.24, i % 3 === 2 ? 'margerite' : 'mohn', [0, 0.8, 0.6], [1.1, 1, 1.05]); } }),
  /** Ein Meter Hängepflanzen, die über die Kante fallen. */
  haengend: pflanze(32, (g) => { for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 0.088; const y = i % 3 === 0 ? 0.1 : -0.12 * (i % 3) - g.r() * 0.16; const l = 0.75 + (y + 0.4) * 0.7; g.tupf([x, y, 0.07 + g.r() * 0.05], [(g.r() - 0.5) * 0.6, 0.45, 1], 0.33, i % 4 === 1 ? 'laub' : 'efeu', [0, 0.6, 0.8], [l, l * 1.05, l * 0.85]); } }),
  grasbusch: pflanze(12, (g) => { for (let i = 0; i < 3; i++) g.steht((g.r() - 0.5) * 0.2, (g.r() - 0.5) * 0.2, 0.78, 0.6, 'gras', i * 1.05 + 0.3, [1, 1, 0.9], 0.1); }),
  blume0: pflanze(13, (g) => { for (let i = 0; i < 4; i++) g.steht((g.r() - 0.5) * 0.7, (g.r() - 0.5) * 0.7, 0.56, 0.5, i === 3 ? 'dotter' : 'margerite', i * 0.9 + 0.3, [1.05, 1.05, 1.05], 0.12); }),
  blume1: pflanze(14, (g) => { for (let i = 0; i < 4; i++) g.steht((g.r() - 0.5) * 0.7, (g.r() - 0.5) * 0.7, 0.56, 0.54, 'mohn', i * 0.9 + 0.3, [1.05, 1.05, 1.05], 0.12); }),
  blume2: pflanze(15, (g) => { for (let i = 0; i < 4; i++) g.steht((g.r() - 0.5) * 0.7, (g.r() - 0.5) * 0.7, 0.56, 0.52, i === 3 ? 'margerite' : 'kornblume', i * 0.9 + 0.3, [1.05, 1.05, 1.05], 0.12); }),
  lavendel: pflanze(16, (g) => { for (let i = 0; i < 4; i++) g.steht((g.r() - 0.5) * 0.5, (g.r() - 0.5) * 0.5, 0.72, 0.56, 'lavendel', i * 0.8, [1.05, 1, 1.08], 0.12); }),
  farn: pflanze(17, (g) => { for (let i = 0; i < 9; i++) wedel(g, [0, 0.04, 0], i * 0.698 + g.r() * 0.3, 0.68 + g.r() * 0.2, 0.17, 0.62, 0.55, 'farn', [1, 1, 1]); }),
  schilf: pflanze(18, (g) => { for (let i = 0; i < 6; i++) g.steht((g.r() - 0.5) * 0.6, (g.r() - 0.5) * 0.6, 0.62, 1.25 + g.r() * 0.35, 'schilf', i * 0.7, [1, 1, 0.95], 0.08); }),
  /** Korn in vier Zuständen: Saat, grün, reif, abgeerntet. */
  korn0: pflanze(20, (g) => { g.boden(1.51, 0.05, 'erde', [1.15, 1.1, 1]); reihen(g, (x, z) => g.steht(x, z, 0.42, 0.24, 'halme', (g.r() - 0.5) * 0.7, halbhell(g, 1.05, 1.15, 0.8), 0.15), 7, 7); }),
  korn1: pflanze(21, (g) => { g.boden(1.51, 0.05, 'erde', [0.9, 0.9, 0.85]); reihen(g, (x, z, i) => g.steht(x, z, 0.62, 0.66 + g.r() * 0.1, 'halme', (g.r() - 0.5) * 0.9 + (i % 3 === 0 ? 1.4 : 0), halbhell(g, 1, 1.12, 0.72), 0.14), 8, 8); }),
  korn2: pflanze(22, (g) => { g.boden(1.51, 0.05, 'erde', [0.8, 0.75, 0.65]); reihen(g, (x, z, i) => g.steht(x, z, 0.72, 0.86 + g.r() * 0.16, 'weizen', (g.r() - 0.5) * 0.9 + (i % 3 === 0 ? 1.4 : 0), halbhell(g, 1.02, 0.98, 0.86), 0.1 + g.r() * 0.12), 8, 9); }),
  korn3: pflanze(23, (g) => { g.boden(1.51, 0.05, 'erde', [1.35, 1.2, 0.95]); reihen(g, (x, z) => g.steht(x, z, 0.5, 0.2, 'stoppel', (g.r() - 0.5) * 0.6, halbhell(g, 1.05, 1, 0.9), 0.1), 7, 8); }),
  gewuerzfeld: pflanze(24, (g) => { g.boden(1.51, 0.05, 'erde', [1.05, 0.95, 0.9]); reihen(g, (x, z, i) => { g.krone([[x, 0.34, z, 0.36, 0.95]], 13, 0.46, 'breit', '#f4ffdc', 0.5); g.tupf([x + 0.12, 0.62, z + 0.1], [0.1, 0.9, 0.4], 0.3, i % 2 ? 'mohn' : 'dotter', [0, 1, 0.2], [1.1, 1.05, 1]); }, 3, 3); }),
  kakaofeld: pflanze(25, (g) => { g.boden(1.51, 0.05, 'erde', [0.95, 0.85, 0.8]); for (const [x, z] of [[-0.74, -0.7], [0.72, -0.74], [-0.7, 0.74], [0.75, 0.7]] as const) { g.rohr([[x, 0, z], [x + 0.05, 1.25, z]], [0.08, 0.05], 'rinde', 5); g.krone([[x, 1.45, z, 0.62, 0.72]], 20, 0.8, 'breit', '#e6f6c8', 0.45); for (let k = 0; k < 3; k++) g.tupf([x + Math.cos(k * 2.1) * 0.12, 0.72 + k * 0.17, z + Math.sin(k * 2.1) * 0.12], [Math.cos(k * 2.1), 0, Math.sin(k * 2.1)], 0.2, 'rinde', [Math.cos(k * 2.1), 0.3, Math.sin(k * 2.1)], [3.4, 1.7, 0.5], 0.3, 0.32); } }),
} satisfies Record<string, () => THREE.BufferGeometry>;
export type GruenModell = keyof typeof GRUEN;
const fertige = new Map<GruenModell, THREE.BufferGeometry>();
const einmal = (m: GruenModell) => { let g = fertige.get(m); if (!g) fertige.set(m, (g = GRUEN[m]())); return g; };

/** Was an einem Gebäude wächst. Der `Bauer` kennt nur feste Körper, darum merkt sich diese Liste die Pflanzen dazu, und die Szene zeichnet sie an derselben Stelle. */
const BEET = new WeakMap<Bauer, THREE.BufferGeometry[]>();
export function pflanzen(b: Bauer, m: GruenModell, x: number, y: number, z: number, gr = 1, hoch = gr, dreh = 0, tief = gr) {
  const g = einmal(m).clone();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dreh), new THREE.Vector3(gr, hoch, tief)));
  const l = BEET.get(b); if (l) l.push(g); else BEET.set(b, [g]);
}
export function bepflanzung(b: Bauer): THREE.BufferGeometry | undefined {
  const l = BEET.get(b);
  if (!l) return undefined;
  const g = mergeGeometries(l); for (const q of l) q.dispose(); BEET.delete(b);
  return g;
}
export const istGruen = (m: string): m is GruenModell => Object.hasOwn(GRUEN, m);
