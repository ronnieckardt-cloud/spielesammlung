import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { kugel, kuppel, reif } from './epochen3d';
import { mensch } from './leute3d';
import { bewegt, haut, schautSich } from './gelenk3d';
import type { Epoche } from './waren';

/** Schiffe aus fünf Jahrhunderten. Bug zeigt nach +z, Wasserlinie bei y = 0. Rümpfe und Segel sind gewölbte Flächen mit Planken und Nähten. */
const H = Math.PI / 2;
type P = readonly [number, number, number];

/**
 * Gewölbte Fläche aus einer Formel. Jede Zelle darf ihre eigene Farbe haben, das Licht läuft trotzdem glatt darüber:
 * Die Richtungen werden für das ganze Netz gerechnet und erst dann nach Farben zerlegt.
 */
export function flaeche(b: Bauer, f: (u: number, v: number) => P, nu: number, nv: number, farbe: (i: number, j: number) => string, art: Stoff, seiten: 1 | -1 | 0 = 0) {
  const ecke: P[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) ecke.push(f(i / nu, j / nv));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ecke.flat(), 3));
  const n = nu + 1;
  const index: number[] = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * n + i; index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
  g.setIndex(index); g.computeVertexNormals();
  const r = g.attributes['normal']!;
  const topf = new Map<string, number[]>();
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c = farbe(i, j); if (!c) continue; const a = j * n + i; topf.set(c, [...(topf.get(c) ?? []), a, a + 1, a + n + 1, a, a + n + 1, a + n]); }
  for (const s of seiten === 0 ? [1, -1] : [seiten]) for (const [c, q] of topf) {
    const [p, m]: [number[], number[]] = [[], []];
    for (let k = 0; k < q.length; k += 3) for (const e of s > 0 ? [q[k]!, q[k + 1]!, q[k + 2]!] : [q[k]!, q[k + 2]!, q[k + 1]!]) { p.push(...ecke[e]!); m.push(r.getX(e) * s, r.getY(e) * s, r.getZ(e) * s); }
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3));
    b.rein(h, c, art);
  }
  g.dispose();
}
/** Stange oder Seil zwischen zwei Punkten. */
export function strich(b: Bauer, p: P, q: P, r: number, f: string, art: Stoff = 'holz', ecken = 4, r2 = r) {
  const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)];
  const d = c.clone().sub(a);
  const l = d.length();
  const w = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  b.rolle(r2, r, l, f, art, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [w.x, w.y, w.z], ecken);
}

type Rumpf = { l: number; w: number; h: number; /** So viel höher sind Bug und Heck. */ bug: number; heck: number; f: string; streif: string; unten: string; deck?: string; glatt?: boolean; spitz?: number; planken?: number };
/** Wie breit und wie hoch die Bordwand an der Stelle t ist, 0 = Heck, 1 = Bug. */
const breite = (q: Rumpf, t: number) => (q.w / 2) * (t < 0.5 ? 0.74 + 0.26 * Math.sin((t / 0.5) * H) : Math.pow(Math.max(0, Math.cos(Math.pow((t - 0.5) / 0.5, q.spitz ?? 1.9) * H)), 0.72));
const bord = (q: Rumpf, t: number) => q.h + (t > 0.45 ? q.bug * Math.pow((t - 0.45) / 0.55, 2) : q.heck * Math.pow((0.45 - t) / 0.45, 2));
function rumpf(b: Bauer, q: Rumpf) {
  const [nu, nv] = [20, q.planken ?? 9];
  const tief = 0.75;
  for (const s of [1, -1]) {
    flaeche(b, (u, v) => {
      const o = bord(q, u);
      const y = -tief + (o + tief) * v;
      // Unten rund, auf halber Höhe am breitesten, oben leicht eingezogen.
      const k = Math.pow(Math.min(1, v / 0.55), 0.55) * (v > 0.6 && !q.glatt ? 1 - (v - 0.6) * 0.22 : 1);
      const vor = Math.pow(u, 7) * v * q.l * 0.075;
      return [s * Math.max(0.02, breite(q, u) * k), y, -q.l / 2 + q.l * u * 0.95 + vor];
    }, nu, nv, (i, j) => {
      const v = (j + 0.5) / nv;
      const y = -tief + (q.h + tief) * v;
      if (y < 0.12) return q.unten;
      if (j === nv - 1 || (!q.glatt && j === nv - 4)) return q.streif;
      return q.glatt ? q.f : ton(q.f, [1, 0.9, 1.06, 0.95][(i * 3 + j * 5) % 4]!);
    }, q.glatt ? 'lack' : 'holz', s > 0 ? -1 : 1);
    // Reling innen, damit man von oben eine Wand sieht und nicht hindurch.
    flaeche(b, (u, v) => [s * Math.max(0.01, breite(q, u) * (q.glatt ? 0.97 : 0.87)), bord(q, u) - 0.34 * (1 - v), -q.l / 2 + q.l * u * 0.95 + Math.pow(u, 7) * q.l * 0.06], nu, 1, () => ton(q.f, 0.72), 'holz', s > 0 ? 1 : -1);
  }
  flaeche(b, (u, v) => [(v * 2 - 1) * Math.max(0.01, breite(q, u) * 0.93), bord(q, u) - 0.32, -q.l / 2 + q.l * u * 0.95 + Math.pow(u, 7) * q.l * 0.06], nu, 8, (_, j) => (q.glatt ? q.deck ?? '#8d5a48' : j % 2 ? '#c69a66' : '#b98b57'), q.glatt ? 'glatt' : 'holz', 1);
  // Spiegel am Heck
  const [w, o] = [breite(q, 0), bord(q, 0)];
  flaeche(b, (u, v) => { const k = Math.pow(Math.min(1, v / 0.55), 0.55) * (v > 0.6 && !q.glatt ? 1 - (v - 0.6) * 0.22 : 1); return [(u * 2 - 1) * w * k, -tief + (o + tief) * v, -q.l / 2]; }, 6, nv, (_, j) => (-tief + (o + tief) * ((j + 0.5) / nv) < 0.12 ? q.unten : j === nv - 1 ? q.streif : q.f), q.glatt ? 'lack' : 'holz', -1);
}
/** Rahsegel: gebläht, mit Nähten, Streifen und einer Rah oben. Der Wind kommt von achtern. */
function rahsegel(b: Bauer, y: number, z: number, w: number, h: number, f: string, streif?: string, wappen?: string) {
  const bauch = 0.24 * w;
  const tuch = (u: number, v: number, vor = 0.06): P => { const k = w * (0.84 + 0.16 * (1 - v)); return [(u - 0.5) * k, y + h * v + Math.sin(u * Math.PI) * (1 - v) * 0.16 * h * (1 - v), z + Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 0.86 + 0.14) * Math.PI) * bauch + vor]; };
  flaeche(b, tuch, 10, 7, (i) => (streif && (i === 2 || i === 7) ? streif : i % 2 ? f : ton(f, 0.955)), 'stoff');
  // Die Sonne von Goldhafen, aufs gewölbte Tuch gelegt.
  if (wappen) { const [rx, ry] = [0.17, (0.17 * w) / h]; for (const vor of [0.085, 0.035]) flaeche(b, (u, v) => { const q = v * (Math.floor(u * 24 + 0.01) % 2 ? 1 : 0.8); return tuch(0.5 + Math.cos(u * Math.PI * 2) * rx * q, 0.5 + Math.sin(u * Math.PI * 2) * ry * q, vor); }, 24, 3, (_, k) => (k === 0 ? '#e2ad3b' : wappen), 'stoff'); }
  strich(b, [-w * 0.52, y + h, z], [w * 0.52, y + h, z], 0.055, '#5d3c26', 'holz', 6);
  for (const s of [-1, 1]) strich(b, [s * w * 0.42, y, z + 0.06], [s * w * 0.4, y - 0.9, z - 0.8], 0.012, '#d8c8a0', 'stoff', 3);
}
/** Dreieckssegel zwischen drei Punkten, nach +x gewölbt. */
function dreieck(b: Bauer, p: P, q: P, r: P, f: string, bauch = 0.35) {
  flaeche(b, (u, v) => { const a = u * (1 - v); const k = Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05)) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.05)) * bauch; return [r[0] * v + p[0] * a + q[0] * (1 - v) * (1 - u) + k, r[1] * v + p[1] * a + q[1] * (1 - v) * (1 - u), r[2] * v + p[2] * a + q[2] * (1 - v) * (1 - u)]; }, 6, 6, (_, j) => (j % 2 ? f : ton(f, 0.955)), 'stoff');
}
/** Mast mit Mastkorb und Wanten: die Strickleitern links und rechts, an denen man ein Segelschiff erkennt. */
function mast(b: Bauer, q: Rumpf, z: number, h: number, korb = true, wimpel = '#c9402e') {
  const t = (z + q.l / 2) / (q.l * 0.95);
  const [u, w] = [bord(q, t) - 0.3, breite(q, t) * 0.92];
  b.rolle(0.045, 0.11, h, '#7a5234', 'holz', [0, u + h / 2, z], [0, 0, 0], 8);
  const o = u + h * 0.68;
  for (const s of [-1, 1]) {
    const fuss = [-0.45, -0.15, 0.15].map((d): P => [s * w, u + 0.3, z - 0.12 + d]);
    for (const p of fuss) strich(b, p, [s * 0.07, o, z], 0.013, '#3a2c20', 'stoff', 3);
    for (let k = 1; k < 9; k++) { const m = k / 9; const [x, y] = [s * (w + (0.07 - w) * m), u + 0.3 + (o - u - 0.3) * m]; strich(b, [x, y, z - 0.12 - 0.45 * (1 - m)], [x, y, z - 0.12 + 0.15 * (1 - m)], 0.01, '#3a2c20', 'stoff', 3); }
  }
  if (korb) { b.rolle(0.26, 0.19, 0.2, '#8a5a34', 'holz', [0, o, z], [0, 0, 0], 10); reif(b, 0.26, 0.02, '#5d3c26', 'holz', 0, o + 0.1, z); }
  bewegt(b, { art: 'wimpel', p: [0, z], tempo: 5, weite: 0.16 }, () => flaeche(b, (a, v) => [Math.sin(a * 6) * 0.12 * a, u + h + 0.02 + (v - 0.5) * 0.3 * (1 - a * 0.85), z + a * 1.2], 8, 2, () => wimpel, 'stoff'));
}
const heckfenster = (b: Bauer, z: number, y: number, w: number, n: number, gold: string) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n); b.kasten(x, y, z, (w / n) * 0.72, 0.42, 0.06, gold, 'lack'); b.kasten(x, y, z - 0.03, (w / n) * 0.5, 0.32, 0.06, '#ffd98a', 'fensterlicht'); b.kasten(x, y, z - 0.065, 0.02, 0.32, 0.02, gold, 'lack'); } };
function reling(b: Bauer, x: number, y: number, z0: number, z1: number, f: string) { const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 0.32)); for (let i = 0; i <= n; i++) b.rolle(0.025, 0.035, 0.32, f, 'holz', [x, y + 0.16, z0 + ((z1 - z0) * i) / n], [0, 0, 0], 5); b.kasten(x, y + 0.34, (z0 + z1) / 2, 0.08, 0.05, Math.abs(z1 - z0) + 0.1, f, 'holz'); }
function fracht(b: Bauer, y: number, z: number, e: Epoche) { b.kasten(0, y + 0.1, z, 1, 0.2, 1.1, '#6b4a30', 'holz'); for (let i = -2; i < 3; i++) b.kasten(i * 0.2, y + 0.21, z, 0.05, 0.03, 1.1, '#3a2c20', 'holz'); if (e < 2) { for (const [x, d] of [[0.62, 0.75], [-0.66, 0.6], [0.7, -0.7]] as const) { b.rolle(0.16, 0.16, 0.4, '#8a5a34', 'holz', [x, y + 0.2, z + d], [0, 0, 0], 9); b.rolle(0.175, 0.175, 0.05, '#3b4146', 'glatt', [x, y + 0.27, z + d], [0, 0, 0], 9); } b.kasten(-0.6, y + 0.2, z - 0.72, 0.42, 0.4, 0.42, '#c79a62', 'holz', 0.3); b.kugel(0.18, '#d8c79f', 'stoff', [0.35, y + 0.34, z], [1, 0.9, 1]); } }

/** Die Mannschaft: ein kleiner Bauer für sich, damit man Leute an Deck stellen und verkleinern kann. */
function matrose(b: Bauer, e: Epoche, x: number, y: number, z: number, wer: 0 | 1 | 2, dreh = 0, rudert = false) { const m = new Bauer(0, true); mensch(m, e, wer, x * 5 + z * 3); const tu = () => b.aufnehmen(m.eins(), x, y, z, 0.66, dreh); if (rudert) bewegt(b, { art: 'schwing', p: [y + 0.55, z], tempo: 2.6, weite: 0.16, versatz: 1.2 }, tu); else schautSich(b, x, z, tu); }

/** 1500: rundliche Karavelle mit hohem Heck, drei Masten und einem Lateinersegel hinten. */
function karavelle(b: Bauer, haendler: boolean) {
  const [f, streif, tuch, z] = haendler ? ['#7a4630', '#e2ad3b', '#f0d392', '#8f2f34'] as const : ['#9a6a42', '#2f6a78', '#f8f1df', '#c9402e'] as const;
  const q: Rumpf = { l: 9.4, w: 3.1, h: 1.15, bug: 0.75, heck: 1.15, f, streif, unten: '#4a3a2c' };
  rumpf(b, q);
  // Achterkastell mit Fenstern, Vorderkastell mit Zinnen
  b.kasten(0, 2.3, -3.75, 2.05, 0.9, 1.5, f, 'holz'); b.kasten(0, 2.78, -3.75, 2.3, 0.1, 1.75, streif, 'holz'); heckfenster(b, -4.72, 1.75, 1.7, 3, '#e2ad3b');
  for (const s of [-1, 1]) { reling(b, s * 1.05, 2.82, -4.5, -3, streif); b.kasten(s * 1.04, 2.3, -3.7, 0.05, 0.4, 0.42, '#ffd98a', 'fensterlicht'); }
  b.kasten(0, 2.35, -2.97, 0.55, 0.75, 0.06, '#5d3c26', 'holz'); for (let i = 0; i < 4; i++) b.kasten(0.75, 1.15 + i * 0.4, -2.5 - i * 0.16, 0.5, 0.06, 0.2, '#c69a66', 'holz');
  b.kasten(0, 1.92, 3.15, 1.35, 0.5, 0.95, f, 'holz'); b.kasten(0, 2.2, 3.15, 1.6, 0.09, 1.2, streif, 'holz'); for (const s of [-1, 1]) reling(b, s * 0.7, 2.24, 2.7, 3.6, streif);
  strich(b, [0, 1.7, 3.6], [0, 2.9, 6], 0.09, '#7a5234', 'holz', 7, 0.045);
  mast(b, q, 2, 6.2, false, z); mast(b, q, -0.35, 8.2, true, z); mast(b, q, -3.1, 5, false, z);
  rahsegel(b, 2.9, 2.1, 2.9, 2.5, tuch, haendler ? z : undefined); rahsegel(b, 5.75, 2.1, 1.9, 1.3, tuch);
  rahsegel(b, 2.75, -0.25, 3.9, 3.2, tuch, haendler ? z : undefined, haendler ? undefined : z); rahsegel(b, 6.35, -0.25, 2.5, 1.6, tuch);
  dreieck(b, [0.1, 3.2, -4.6], [0.1, 6.7, -3.6], [0.1, 3.4, -1.9], tuch, 0.5); strich(b, [0.08, 7, -4.1], [0.08, 3.3, -1.7], 0.05, '#5d3c26');
  dreieck(b, [0, 2.75, 5.7], [0, 6.6, 2.1], [0, 2.7, 3], tuch, 0.4);
  strich(b, [0, 2.9, 6], [0, 7.5, 2], 0.014, '#3a2c20', 'stoff', 3); strich(b, [0, 7.4, 2], [0, 8.6, -0.35], 0.014, '#3a2c20', 'stoff', 3); strich(b, [0, 8.6, -0.35], [0, 5.9, -3.1], 0.014, '#3a2c20', 'stoff', 3);
  fracht(b, 0.86, 0.75, 0); b.kasten(0, 3.05, -4.55, 0.22, 0.3, 0.22, '#ffd98a', 'leuchte'); b.rein(new THREE.ConeGeometry(0.2, 0.18, 6), '#e2ad3b', 'lack', [0, 3.28, -4.55]);
  matrose(b, 0, 0.5, 2.83, -3.6, 0, 0.3); matrose(b, 0, -0.6, 0.86, -1.3, 2, 1.8); matrose(b, 0, 0.55, 0.9, 1.7, 0, -1.4);
  anker(b, 1.15, 1.35, 3.1);
}
function anker(b: Bauer, x: number, y: number, z: number) { for (const s of [-1, 1]) { b.rolle(0.035, 0.035, 0.6, '#2c3033', 'lack', [s * x, y, z], [0, 0, 0], 5); b.rein(new THREE.TorusGeometry(0.2, 0.035, 5, 10, Math.PI), '#2c3033', 'lack', [s * x, y - 0.12, z], [Math.PI, H, 0]); } }
/** 1700: langer Ostindienfahrer, vergoldetes Heck mit zwei Fensterreihen, dreimal drei Segel und drei Klüver. */
function indienfahrer(b: Bauer, haendler: boolean) {
  const [f, streif, tuch, z] = haendler ? ['#2b3a44', '#e2ad3b', '#f6e2b4', '#c9402e'] as const : ['#6e3f2c', '#e2ad3b', '#fbf5e6', '#2f6a78'] as const;
  const q: Rumpf = { l: 11.4, w: 3.2, h: 1.35, bug: 0.6, heck: 1.25, f, streif, unten: '#7a5a3a', planken: 11 };
  rumpf(b, q);
  b.kasten(0, 2.55, -4.65, 2.1, 0.85, 1.7, f, 'holz'); b.kasten(0, 3.02, -4.65, 2.35, 0.1, 1.95, streif, 'lack'); heckfenster(b, -5.75, 1.55, 1.9, 5, streif); heckfenster(b, -5.75, 2.3, 1.9, 5, streif);
  b.rein(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 18, 1, false, 0, Math.PI), streif, 'lack', [0, 2.75, -5.6], [H, 0, H]);
  for (const s of [-1, 1]) { reling(b, s * 1.08, 3.06, -5.5, -3.8, '#f6efdc'); kugel(b, 0.13, '#ffd98a', 'leuchte', s * 0.75, 3.55, -5.55); b.rolle(0.03, 0.03, 0.5, streif, 'lack', [s * 0.75, 3.25, -5.55], [0, 0, 0], 5); for (let i = 0; i < 6; i++) b.kasten(s * (breite(q, 0.24 + i * 0.085) * 0.965), 0.98, -2.9 + i * 0.95, 0.07, 0.3, 0.34, i % 2 ? '#ffd98a' : '#f6efdc', i % 2 ? 'fensterlicht' : 'glatt'); }
  b.kasten(0, 1.95, 3.9, 1.3, 0.42, 1, f, 'holz'); b.kasten(0, 2.18, 3.9, 1.5, 0.08, 1.2, streif, 'lack');
  strich(b, [0, 1.85, 4.4], [0, 3.2, 7.3], 0.1, '#7a5234', 'holz', 7, 0.04); kugel(b, 0.2, streif, 'lack', 0, 1.75, 5.55, [0.8, 1.2, 1.4], 8);
  mast(b, q, 2.75, 7.8, true, z); mast(b, q, -0.2, 9.2, true, z); mast(b, q, -3.2, 7, true, z);
  for (const [mz, y, g] of [[2.85, 2.7, 0.92], [-0.1, 2.75, 1.08]] as const) { rahsegel(b, y, mz, 3.5 * g, 2.5 * g, tuch, undefined, mz < 0 ? z : undefined); rahsegel(b, y + 2.75 * g, mz, 2.8 * g, 1.9 * g, tuch); rahsegel(b, y + 4.85 * g, mz, 2 * g, 1.25 * g, tuch); }
  rahsegel(b, 5.3, -3.1, 2.3, 1.5, tuch); rahsegel(b, 7.05, -3.1, 1.7, 1, tuch); flaeche(b, (u, v) => [0.12 + Math.sin(u * Math.PI) * 0.35, 3.45 + v * (2.1 - u * 0.5), -3.25 - u * 2.2], 6, 5, (i) => (i % 2 ? tuch : ton(tuch, 0.955)), 'stoff'); strich(b, [0.1, 3.4, -3.2], [0.1, 3.4, -5.7], 0.05, '#5d3c26'); strich(b, [0.1, 5.6, -3.2], [0.1, 5.1, -5.6], 0.05, '#5d3c26');
  for (let i = 0; i < 3; i++) dreieck(b, [0, 2.2 + i * 0.45, 5.1 + i * 0.95], [0, 5.2 + i * 1.5, 2.9], [0, 2.4 + i * 0.4, 3.5 + i * 0.75], tuch, 0.35);
  for (const [p, r] of [[[0, 3.2, 7.3], [0, 9, 2.75]], [[0, 9, 2.75], [0, 10.1, -0.2]], [[0, 10.1, -0.2], [0, 8.2, -3.2]], [[0, 8.2, -3.2], [0, 3.1, -5.6]]] as [P, P][]) strich(b, p, r, 0.014, '#3a2c20', 'stoff', 3);
  fracht(b, 1.04, 1.2, 1); fracht(b, 1.06, -1.7, 1); b.kapsel(0.22, 1.1, '#f6efdc', 'holz', [0.55, 1.35, 0.1], [H, 0, 0], [1, 1, 0.7]);
  matrose(b, 1, 0.4, 3.07, -4.4, 0, 0.2); matrose(b, 1, -0.5, 1.05, -2.6, 2, 2); matrose(b, 1, -0.75, 1.05, 0.5, 0, 1.4); anker(b, 1.05, 1.6, 4.1);
  flaeche(b, (u, v) => [Math.sin(u * 7) * 0.12, 3.6 + v * 0.9, -5.7 - u * 1.4], 8, 3, (_, j) => (j === 1 ? '#f6efdc' : z), 'stoff'); strich(b, [0, 3, -5.7], [0, 4.6, -5.75], 0.03, '#5d3c26');
}
/** 1900: Dampfer mit gegliedertem Aufbau, Bullaugen, Rettungsbooten und zwei Schornsteinen. */
function dampfschiff(b: Bauer, haendler: boolean) {
  const [f, streif, schlot] = haendler ? ['#5a2320', '#f0dfb8', '#e2ad3b'] as const : ['#1f2c36', '#f4ecd9', '#c2452f'] as const;
  const q: Rumpf = { l: 12.4, w: 3.1, h: 1.55, bug: 0.55, heck: 0.35, f, streif, unten: '#8f2f2a', glatt: true, deck: '#b98b57', spitz: 2.3 };
  rumpf(b, q);
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const t = 0.12 + i * 0.058; b.rein(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 9), '#e2ad3b', 'lack', [s * breite(q, t), 0.95, -6.2 + 11.8 * t], [0, 0, H]); b.rein(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 9), '#ffe2a0', 'fensterlicht', [s * breite(q, t), 0.95, -6.2 + 11.8 * t], [0, 0, H]); }
  const deck = (y: number, z0: number, z1: number, w: number) => { b.kasten(0, y, (z0 + z1) / 2, w, 0.72, z1 - z0, '#f7f2e6', 'glatt'); const n = Math.round((z1 - z0) / 0.55); for (const s of [-1, 1]) for (let i = 0; i < n; i++) b.kasten((s * w) / 2, y + 0.04, z0 + 0.3 + (i * (z1 - z0 - 0.6)) / (n - 1), 0.05, 0.34, 0.3, '#ffe2a0', 'fensterlicht'); b.kasten(0, y + 0.4, (z0 + z1) / 2, w + 0.5, 0.08, z1 - z0 + 0.5, '#c69a66', 'holz'); for (const s of [-1, 1]) { reling(b, s * (w / 2 + 0.2), y + 0.42, z0 - 0.2, z1 + 0.2, '#f7f2e6'); } };
  deck(1.62, -3.6, 2.6, 2.1); deck(2.45, -2.9, 1.9, 1.7); b.kasten(0, 3.2, 1.35, 1.6, 0.62, 0.9, '#f7f2e6', 'glatt'); b.kasten(0, 3.26, 1.82, 1.4, 0.34, 0.05, '#33424b', 'glas'); b.kasten(0, 3.55, 1.35, 1.9, 0.08, 1.2, '#a8733f', 'holz');
  for (const z of [0.1, -1.6]) { b.rolle(0.36, 0.42, 2.5, schlot, 'lack', [0, 3.9, z], [-0.1, 0, 0], 16); b.rolle(0.39, 0.39, 0.42, '#1b1c1e', 'lack', [0, 5.05, z - 0.13], [-0.1, 0, 0], 16); b.rolle(0.4, 0.4, 0.12, '#f7f2e6', 'lack', [0, 4.55, z - 0.07], [-0.1, 0, 0], 16); for (const s of [-1, 1]) strich(b, [0, 5, z - 0.1], [s * 0.95, 2.9, z + 0.6], 0.012, '#2c3033', 'glatt', 3); }
  for (const s of [-1, 1]) for (const z of [-2.2, -0.8, 0.6]) { b.kapsel(0.17, 0.75, '#fbf6ea', 'lack', [s * 1.08, 3.05, z], [H, 0, 0], [1, 1, 0.85]); b.kasten(s * 1.08, 3.16, z, 0.24, 0.04, 0.9, '#c2452f', 'stoff'); for (const d of [-0.35, 0.35]) strich(b, [s * 0.85, 2.85, z + d], [s * 1.12, 3.55, z + d], 0.025, '#f7f2e6', 'glatt'); }
  for (const [z, h] of [[4, 5.6], [-4.4, 5]] as const) { b.rolle(0.045, 0.09, h, '#a8733f', 'holz', [0, 1.4 + h / 2, z], [-0.04, 0, 0], 7); strich(b, [0, 1.4 + h * 0.85, z], [0, 1.9, z + (z > 0 ? 1.9 : -1.2)], 0.014, '#2c3033', 'glatt', 3); strich(b, [0, 2, z], [0, 3.6, z - 1.4], 0.04, '#a8733f', 'holz'); for (const s of [-1, 1]) strich(b, [0, 1.4 + h * 0.8, z], [s * 0.95, 1.6, z - 0.3], 0.013, '#2c3033', 'glatt', 3); }
  strich(b, [0, 6.6, 3.9], [0, 5.9, -4.5], 0.012, '#2c3033', 'glatt', 3); for (let i = 1; i < 12; i++) flaeche(b, (u, v) => [0, 6.55 - i * 0.055 - v * 0.3 * (1 - u), 3.8 - i * 0.68 + u * 0.22], 1, 1, () => ['#c9402e', '#f2c83c', '#2f7fa5', '#fbf6ea'][i % 4]!, 'stoff');
  fracht(b, 1.35, 3.3, 2); fracht(b, 1.3, -4.9 + 1, 2); for (const s of [-1, 1]) { b.rolle(0.14, 0.09, 0.42, '#f7f2e6', 'lack', [s * 0.6, 2.95, -2.5], [0, 0, 0], 8); kugel(b, 0.15, '#f7f2e6', 'lack', s * 0.6, 3.15, -2.44, [1, 0.8, 1.2], 8); }
  matrose(b, 2, 0.5, 2.88, 2.1, 0, 0.1); matrose(b, 2, -0.6, 1.35, 3.8, 2, 1.8); matrose(b, 2, 0.9, 2.08, -3.4, 1, 1.2); anker(b, 1, 1.5, 4.6);
}
/** Heute: Containerschiff mit Wulstbug, gestapelten Kisten, Brücke mit Flügeln und einem Kran. */
function containerschiff(b: Bauer, haendler: boolean) {
  const [f, streif] = haendler ? ['#8f2a34', '#f4f6f6'] as const : ['#1f5f8f', '#f4f6f6'] as const;
  const q: Rumpf = { l: 13.4, w: 3.5, h: 1.6, bug: 0.75, heck: 0.1, f, streif, unten: '#b23a2c', glatt: true, deck: '#7d4a3a', spitz: 3 };
  rumpf(b, q); b.kapsel(0.34, 0.8, '#b23a2c', 'lack', [0, -0.25, 6.3], [H, 0, 0]);
  const farbe = ['#c2452f', '#2f7fa5', '#e2a03b', '#4f8a5a', '#d9dee0', '#7a4a8a', '#e06a3a'];
  const nieder = [3, 4, 4, 3, 2];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < nieder[i]! - ((i + k) % 3 === 0 ? 1 : 0); j++) {
    if (i === 4 && k !== 1 && j) continue;
    const c = farbe[(i * 5 + k * 3 + j * 2) % 7]!; const [x, y, z] = [(k - 1) * (i === 4 ? 0.8 : 0.98), 1.64 + j * 0.74, -2 + i * 1.62];
    b.kasten(x, y, z, 0.92, 0.7, 1.5, c, 'lack');
    for (let r = 0; r < 7; r++) { b.kasten(x + 0.465, y, z - 0.63 + r * 0.21, 0.02, 0.58, 0.07, ton(c, 0.82), 'lack'); if (j === nieder[i]! - 1) b.kasten(x, y + 0.355, z - 0.63 + r * 0.21, 0.8, 0.02, 0.07, ton(c, 0.88), 'lack'); }
    b.kasten(x - 0.22, y, z + 0.76, 0.03, 0.62, 0.02, ton(c, 0.6), 'lack'); b.kasten(x + 0.22, y, z + 0.76, 0.03, 0.62, 0.02, ton(c, 0.6), 'lack');
  }
  b.kasten(0, 3.2, -4.3, 2.5, 3.4, 1.5, '#f4f6f6', 'glatt'); for (let j = 0; j < 4; j++) { for (let i = 0; i < 5; i++) b.kasten(-0.92 + i * 0.46, 2 + j * 0.68, -3.53, 0.26, 0.3, 0.05, '#ffe9b8', 'fensterlicht'); for (const z of [-4.7, -4.3, -3.9]) b.kasten(1.26, 2 + j * 0.68, z, 0.05, 0.3, 0.24, '#ffe9b8', 'fensterlicht'); b.kasten(0, 2.3 + j * 0.68, -4.3, 2.58, 0.04, 1.58, '#c9d0d2', 'glatt'); }
  b.kasten(0, 5.2, -4.2, 3.3, 0.68, 1.1, '#f4f6f6', 'glatt'); b.kasten(0, 5.28, -3.63, 3.2, 0.36, 0.05, '#22343d', 'glas'); b.kasten(1.66, 5.28, -4.2, 0.05, 0.36, 0.9, '#22343d', 'glas'); b.kasten(0, 5.6, -4.2, 3.4, 0.08, 1.25, '#c9d0d2', 'glatt');
  b.rolle(0.05, 0.07, 1.4, '#f4f6f6', 'lack', [0, 6.3, -4.2], [0, 0, 0], 6); b.kasten(0, 6.7, -4.2, 0.9, 0.08, 0.14, '#c2452f', 'lack', 0.5); kugel(b, 0.2, '#f4f6f6', 'lack', 0.7, 5.85, -4.4, [1, 1, 1], 9);
  b.kasten(0, 3.4, -5.5, 0.95, 3.4, 0.7, f, 'lack'); b.kasten(0, 4.7, -5.5, 1, 0.5, 0.75, streif, 'lack'); b.rolle(0.16, 0.16, 0.5, '#22262a', 'lack', [0, 5.3, -5.5], [0, 0, 0], 9);
  b.rolle(0.13, 0.17, 1.5, '#e2a03b', 'lack', [0, 2.6, 5.35], [0, 0, 0], 9); strich(b, [0, 3.3, 5.35], [0, 4.2, 3.3], 0.09, '#e2a03b', 'lack', 6); for (const s of [-1, 1]) { b.kapsel(0.2, 0.6, '#e06a2c', 'lack', [s * 1.42, 2.6, -4.9], [H, 0, 0]); for (let i = 0; i < 12; i++) b.rolle(0.015, 0.015, 0.4, '#f4f6f6', 'glatt', [s * breite(q, 0.08 + i * 0.07) * 0.96, bord(q, 0.08 + i * 0.07) + 0.18, -6.7 + 12.7 * (0.08 + i * 0.07)], [0, 0, 0], 4); }
  matrose(b, 3, 0.5, 1.55, 4.6, 0, 0.3); matrose(b, 3, -0.7, 1.5, -3.2, 2, 1.4); anker(b, 1.1, 1.5, 5);
}
/** 2200: Tragflügelschiff, das auf leuchtenden Kufen über dem Wasser gleitet. */
function gleiter(b: Bauer, haendler: boolean) {
  const [f, licht] = haendler ? ['#ffe6b4', '#ffb060'] as const : ['#f6f8f8', '#5fe6e0'] as const;
  const form = (u: number): [number, number] => { const k = Math.sin(Math.pow(u, 0.72) * Math.PI); return [1.55 * Math.pow(Math.max(0, k), 0.6) + 0.02, 0.85 * Math.pow(Math.max(0, k), 0.75) + 0.01]; };
  flaeche(b, (u, v) => { const [w, h] = form(u); const a = v * Math.PI * 2; return [Math.cos(a) * w, 1.55 + Math.sin(a) * h * (Math.sin(a) > 0 ? 1 : 0.7) + u * 0.3, -5.8 + u * 11.6]; }, 22, 20, (i, j) => (j > 1 && j < 8 && i > 9 && i < 17 ? '#2f5f74' : j === 9 || j === 0 ? licht : f), 'lack', -1);
  flaeche(b, (u, v) => { const [w, h] = form(0.42 + u * 0.32); const a = Math.PI * (0.12 + v * 0.76); return [Math.cos(a) * w * 1.01, 1.58 + Math.sin(a) * h * 1.06 + (0.42 + u * 0.32) * 0.3, -5.8 + (0.42 + u * 0.32) * 11.6]; }, 8, 10, () => '#7fd0e0', 'glas', -1);
  for (const s of [-1, 1]) {
    flaeche(b, (u, v) => { const k = Math.sin(u * Math.PI); return [s * (2.35 + Math.cos(v * Math.PI * 2) * 0.24 * k), 0.42 + Math.sin(v * Math.PI * 2) * 0.24 * k + u * u * 0.25, -4 + u * 7.6]; }, 12, 8, () => f, 'lack', -1);
    b.kasten(s * 2.35, 0.16, -0.3, 0.14, 0.06, 5.6, licht, 'leuchte');
    for (const z of [-1.9, 1.3]) { flaeche(b, (u, v) => [s * (0.9 + u * 1.4), 1.3 - u * 0.75 + (v - 0.5) * 0.12, z + (v - 0.5) * 0.9 - u * 0.3], 5, 1, () => f, 'lack'); }
    b.rolle(0.3, 0.38, 1.3, '#c9d6da', 'lack', [s * 0.95, 1.7, -4.9], [H, 0, 0], 14); b.rolle(0.28, 0.28, 0.06, licht, 'leuchte', [s * 0.95, 1.7, -5.58], [H, 0, 0], 14);
    flaeche(b, (u, v) => [s * (0.5 + v * 0.35), 2.3 + v * 1.5, -5.3 + u * (1.5 - v * 0.8) - v * 0.5], 3, 3, (_, j) => (j === 2 ? licht : f), 'lack');
  }
  for (let i = 0; i < 4; i++) { b.kapsel(0.32, 0.5, haendler ? '#ff9d5a' : '#e8eef0', 'lack', [0, 2.55 - i * 0.05, -3.9 + i * 0.95], [0, 0, H], [1, 1, 1]); b.kasten(0, 2.87 - i * 0.05, -3.9 + i * 0.95, 0.5, 0.03, 0.1, licht, 'leuchte'); }
  kuppel(b, 0.22, licht, 'leuchte', 0, 2.55, 3.1, 0.7, 10); matrose(b, 4, 0, 1.95, 1.7, 0, 0);
}
/** Vor 5000 Jahren: ein großer Einbaum mit Auslegern aus Schilfbündeln, sechs Leute paddeln. In der Mitte liegt, was getauscht wird. */
function urboot(b: Bauer, haendler: boolean, l = 7.2, leute = 3) {
  const w = (u: number) => 0.62 * Math.pow(Math.max(0.02, Math.sin(Math.PI * (0.05 + u * 0.9))), 0.42); const heb = (u: number) => 0.75 * Math.pow(Math.abs(u - 0.5) * 2, 4);
  const ort = (a: number, h: number, u: number): P => [a, h, (u - 0.5) * l];
  flaeche(b, (u, v) => { const a = (v - 0.5) * Math.PI; return ort(Math.sin(a) * w(u), 0.55 - Math.cos(a) * 0.95 + heb(u), u); }, 18, 9, (i, j) => ton('#8a6440', 0.88 + ((i * 3 + j) % 4) * 0.07), 'rinde', 0); flaeche(b, (u, v) => { const a = (v - 0.5) * Math.PI * 0.94; return ort(Math.sin(a) * w(u) * 0.84, 0.56 - Math.cos(a) * 0.5 + heb(u), u); }, 18, 6, () => '#5a4028', 'holz', 0);
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const [p, q] = [i / 16, (i + 1) / 16]; strich(b, ort(s * w(p) * 0.94, 0.57 + heb(p), p), ort(s * w(q) * 0.94, 0.57 + heb(q), q), 0.055, i % 4 === 1 ? '#b5432a' : '#b98f60', 'holz', 5); }
  for (const s of [-1, 1]) { for (const z of [-1.3, 1.3]) strich(b, [0, 0.72, z], [s * 1.75, 0.3, z], 0.045, '#7d5a3a', 'rinde', 5); b.rein(new THREE.CylinderGeometry(0.15, 0.15, 3.6, 9), '#c9ad68', 'fell', [s * 1.75, 0.16, 0], [H, 0, 0]); for (const z of [-1.5, -0.5, 0.5, 1.5]) b.rein(new THREE.TorusGeometry(0.16, 0.025, 4, 10), '#8a6840', 'stoff', [s * 1.75, 0.16, z]); }
  for (const s of [-1, 1]) kugel(b, 0.18, '#7d5a3a', 'rinde', 0, 0.8, s * l * 0.488, [0.75, 3.1, 0.6], 10);
  // Am Bug ein geschnitzter Elchkopf.
  strich(b, [0, 1.2, l * 0.47], [0, 2.05, l * 0.53], 0.12, '#8a6440', 'holz', 8, 0.09); kugel(b, 0.17, '#a37c50', 'holz', 0, 2.1, l * 0.55, [0.8, 0.9, 1.7], 10); for (const s of [-1, 1]) { strich(b, [s * 0.06, 2.2, l * 0.53], [s * 0.42, 2.55, l * 0.5], 0.03, '#efe6d0', 'glatt', 5); strich(b, [s * 0.26, 2.4, l * 0.515], [s * 0.3, 2.75, l * 0.5], 0.022, '#efe6d0', 'glatt', 4, 0.008); kugel(b, 0.03, '#1f1712', 'glatt', s * 0.12, 2.16, l * 0.6, [1, 1, 1], 6); }
  if (haendler) for (const [z, f, y] of [[-0.55, '#8a5a34', 0.6], [0, '#d8c4a0', 0.6], [0.5, '#5e4230', 0.6], [-0.25, '#b98a56', 0.86]] as const) b.rolle(0.2, 0.2, 0.8, f, 'fell', [0, y, z], [0, 0, H], 9); else for (let i = 0; i < 6; i++) b.kugel(0.09, '#e8952a', 'lack', [(i % 3 - 1) * 0.2, 0.62, (i > 2 ? 0.2 : -0.1)]);
  for (let i = 0; i < leute; i++) { const z = l * (-0.33 + (i * 0.66) / Math.max(1, leute - 1)); matrose(b, -2, 0, 0.42, z, (i % 3) as 0 | 1 | 2, 0, true); for (const s of i % 2 ? [1] : [-1]) bewegt(b, { art: 'schwing', p: [1.25, z + 0.25], tempo: 2.6, weite: 0.42 }, () => { strich(b, [s * 0.25, 1.35, z + 0.25], [s * 0.98, 0.1, z - 0.05], 0.025, '#b98f60', 'holz', 5); b.rein(new THREE.SphereGeometry(0.15, 8, 6), '#a87b4f', 'holz', [s * 1.04, -0.02, z - 0.08], [0, 0, s * 0.5], [0.8, 1.5, 0.2]); }); }
}
/** Römischer Frachtsegler: bauchig, hinten ein Schwanenhals, ein großes Segel und zwei Steuerruder. Ohne `haendler` mit Ruderreihen. */
function frachtsegler(b: Bauer, haendler: boolean) {
  const [f, streif, tuch, z] = haendler ? ['#8f5a34', '#2f6590', '#f3e3b8', '#a63a2c'] as const : ['#a87246', '#a63a2c', '#f8f1df', '#2f6590'] as const; const q: Rumpf = { l: 9, w: haendler ? 3.3 : 2.5, h: 1.05, bug: 1.05, heck: 1.25, f, streif, unten: '#4a3a2c', spitz: 2.3 }; rumpf(b, q);
  // Schwanenhals am Heck, Auge am Bug
  { const p: P[] = [[0, 1.9, -4.35], [0, 2.7, -4.75], [0, 3.35, -4.65], [0, 3.6, -4.3], [0, 3.45, -4]]; for (let i = 0; i < 4; i++) strich(b, p[i]!, p[i + 1]!, 0.16 - i * 0.02, '#f1e6cc', 'glatt', 8, 0.14 - i * 0.02); kugel(b, 0.17, '#f1e6cc', 'glatt', 0, 3.42, -3.92, [0.8, 0.9, 1.3], 9); b.rein(new THREE.ConeGeometry(0.06, 0.26, 6), '#e2ad3b', 'lack', [0, 3.36, -3.66], [H, 0, 0]); } strich(b, [0, 1.75, 4.1], [0, 2.75, 4.85], 0.12, f, 'holz', 7, 0.07); kugel(b, 0.13, '#e2ad3b', 'lack', 0, 2.82, 4.9); for (const s of [-1, 1]) { kugel(b, 0.2, '#fbfaf6', 'glatt', s * 0.62, 1.15, 3.35, [0.4, 0.8, 1.2], 9); kugel(b, 0.09, '#1f1712', 'glatt', s * 0.7, 1.15, 3.4, [0.5, 1, 1], 7); }
  b.kasten(0, 1.75, -3.1, 1.7, 1.1, 1.4, '#f1e6cc', 'putz'); b.kasten(0, 2.36, -3.1, 1.95, 0.12, 1.65, '#c0603c', 'dach'); b.kasten(0, 1.6, -2.38, 0.5, 0.8, 0.05, '#7a4630', 'holz'); for (const s of [-1, 1]) { b.kasten(s * 0.86, 1.85, -3.1, 0.05, 0.3, 0.34, '#4d5f66', 'fensterlicht'); reling(b, s * 1.05, 1.45, -4.1, -2.4, streif); strich(b, [s * 1.35, 2, -3.7], [s * 1.6, -0.35, -4.5], 0.05, '#a87b4f', 'holz', 6); b.kasten(s * 1.6, -0.1, -4.45, 0.07, 0.9, 0.42, '#a87b4f', 'holz', 0, 0.3); }
  mast(b, q, 0.4, 7, false, z); rahsegel(b, 2.7, 0.5, 5, 3.7, tuch, haendler ? z : undefined, haendler ? undefined : z); for (const s of [-1, 1]) strich(b, [s * 2.4, 6.4, 0.45], [s * 0.9, 1.5, -2.2], 0.014, '#3a2c20', 'stoff', 3); strich(b, [0, 8.1, 0.4], [0, 2.7, 4.8], 0.016, '#3a2c20', 'stoff', 3); strich(b, [0, 8.1, 0.4], [0, 3.2, -4.5], 0.016, '#3a2c20', 'stoff', 3);
  for (let i = 0; i < 12; i++) { const [x, zz] = [(i % 4 - 1.5) * 0.42, 1.4 + Math.floor(i / 4) * 0.45]; b.rein(haut([[0, 0.05, 0.05], [0.18, 0.12, 0.12], [0.42, 0.15, 0.15], [0.56, 0.055, 0.055], [0.66, 0.05, 0.05], [0.7, 0.08, 0.08]], 9), i % 3 ? '#c26a40' : '#d08a58', 'glatt', [x, 0.78, zz]); }
  if (!haendler) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bewegt(b, { art: 'schwing', p: [0.95, -1.7 + i * 0.62], tempo: 2.4, weite: 0.3, versatz: i * 0.12 }, () => strich(b, [s * 1, 0.95, -1.7 + i * 0.62], [s * 2.6, -0.1, -2 + i * 0.62], 0.032, '#c69a66', 'holz', 5, 0.06));
  matrose(b, -1, 0.6, 0.86, -1.6, 0, 0.5); matrose(b, -1, -0.7, 0.86, -0.6, 2, 1.4); matrose(b, -1, 0.3, 1.1, 3.3, 2, 0.2);
}
export function schiff(b: Bauer, e: Epoche, haendler: boolean) { if (e === -2) { urboot(b, haendler); return; } if (e === -1) { frachtsegler(b, haendler); return; } [karavelle, indienfahrer, dampfschiff, containerschiff, gleiter][e]!(b, haendler); }

/** Fischerboote: bis 1700 mit Segel und Netz, dann Kutter, zuletzt ein Gleitboot. */
export function boot(b: Bauer, e: Epoche) {
  if (e === -2) { urboot(b, false, 4.6, 2); return; }
  if (e === 4) { flaeche(b, (u, v) => { const k = Math.pow(Math.max(0, Math.sin(Math.pow(u, 0.7) * Math.PI)), 0.6); const a = v * Math.PI * 2; return [Math.cos(a) * 0.75 * k, 0.5 + Math.sin(a) * 0.42 * k + u * 0.15, -1.9 + u * 3.8]; }, 14, 12, (i, j) => (j === 0 || j === 5 ? '#5fe6e0' : i > 6 && j < 5 ? '#4f9fb4' : '#f6f8f8'), 'lack', -1); matrose(b, 4, 0, 0.55, -0.4, 0); reif(b, 0.5, 0.05, '#ffb060', 'leuchte', 0, 0.9, -1.4); return; }
  if (e > 1) {
    const f = e === 2 ? '#2f5f4f' : '#c2452f';
    const q: Rumpf = { l: 5, w: 1.9, h: 0.75, bug: 0.6, heck: 0.1, f, streif: '#f4f6f6', unten: '#7a2f2a', glatt: true, deck: '#b98b57' };
    rumpf(b, q); b.kasten(0, 1.1, 0.65, 1, 1.15, 1.1, '#f7f2e6', 'glatt'); b.kasten(0, 1.35, 1.22, 0.86, 0.4, 0.05, '#33424b', 'glas'); b.kasten(0.52, 1.35, 0.65, 0.05, 0.4, 0.75, '#33424b', 'glas'); b.kasten(0, 1.72, 0.65, 1.2, 0.09, 1.35, f, 'lack');
    b.rolle(0.035, 0.05, 2.4, '#a8733f', 'holz', [0, 1.7, -0.9], [0, 0, 0], 6); for (const s of [-1, 1]) { strich(b, [0, 1.2, -0.9], [s * 1.5, 2.6, -1.1], 0.03, '#a8733f'); flaeche(b, (u, v) => [s * (0.3 + u * 1.2) , 2.45 * u + 0.75 * (1 - u) + 0.35 - v * 0.9 * u, -1.1 + Math.sin(u * 5 + v * 3) * 0.06], 5, 4, (i, j) => ((i + j) % 2 ? '#4f8a7a' : '#5f9f8c'), 'stoff'); }
    for (const [x, z] of [[0.4, -1.6], [-0.35, -1.9]] as const) { b.kasten(x, 0.68, z, 0.4, 0.3, 0.3, '#2f7fa5', 'glatt'); b.kasten(x, 0.84, z, 0.34, 0.05, 0.24, '#c9d6da', 'lack'); } matrose(b, e, -0.55, 0.5, -0.6, 2, -1.2); return;
  }
  const q: Rumpf = { l: 4.4, w: 1.6, h: 0.5, bug: 0.5, heck: 0.25, f: e > 0 ? '#c9d0c0' : e ? '#2f6590' : '#a8733f', streif: e > 0 ? '#2f6a78' : e ? '#f6efdc' : '#3f7fa5', unten: '#5a4632', planken: 7 };
  rumpf(b, q); for (const z of [-1.3, -0.3, 1]) b.kasten(0, 0.42, z, 1.15, 0.06, 0.24, '#c69a66', 'holz');
  b.rolle(0.035, 0.055, 3.6, '#7a5234', 'holz', [0, 2.1, 0.7], [0, 0, 0], 6); const t = e ? '#f3ead2' : '#c98a4a'; if (e < 0) for (const s of [-1, 1]) { kugel(b, 0.14, '#fbfaf6', 'glatt', s * 0.5, 0.62, 1.45, [0.4, 0.8, 1.2], 8); kugel(b, 0.06, '#1f1712', 'glatt', s * 0.55, 0.62, 1.48, [0.5, 1, 1], 6); }
  flaeche(b, (u, v) => [0.06 + Math.sin(u * Math.PI) * 0.3, 0.95 + v * (2.4 - u * 0.75), 0.62 - u * 1.75], 6, 6, (i) => (i % 2 ? t : ton(t, 0.95)), 'stoff'); strich(b, [0.05, 3.4, 0.65], [0.05, 2.55, -1.2], 0.03, '#5d3c26'); dreieck(b, [0, 0.95, 2.1], [0, 3.5, 0.7], [0, 0.95, 0.85], t, 0.2);
  flaeche(b, (u, v) => [0.85 + v * 0.12, 0.62 - v * 0.75, -1.5 + u * 1.3], 5, 4, (i, j) => ((i + j) % 2 ? '#b8a67c' : '#a08f68'), 'stoff'); for (let i = 0; i < 4; i++) kugel(b, 0.07, '#c9402e', 'lack', 0.92, 0.6, -1.4 + i * 0.36, [1, 1, 1], 6);
  b.rolle(0.2, 0.16, 0.24, '#a87b4f', 'holz', [-0.3, 0.42, 0.35], [0, 0, 0], 9); for (let i = 0; i < 4; i++) b.kapsel(0.045, 0.16, '#9fb8c4', 'lack', [-0.32 + (i % 2) * 0.09, 0.56, 0.3 + i * 0.04], [H, i, 0]); matrose(b, e, -0.12, 0.42, -1, 0, 0.5);
}
/** Kleines Boot auf dem Trockenen, mit Bänken und Rudern. */
export function ruderboot(b: Bauer, x: number, y: number, z: number, f: string) {
  const w = (u: number) => 0.46 * Math.pow(Math.sin(Math.PI * (0.16 + u * 0.84)), 0.7);
  for (const s of [1, -1]) for (const innen of [0, 1]) flaeche(b, (u, v) => [x + s * w(u) * (innen ? 0.86 : 1) * Math.pow(v, 0.55), y + v * (0.42 + u * u * 0.14) + innen * 0.05 * (1 - v), z - 1.05 + u * 2.1], 9, 4, (_, j) => (innen ? '#d9b27c' : j === 3 ? '#f6efdc' : f), 'holz', (s > 0) === !innen ? -1 : 1);
  b.kasten(x, y + 0.25, z - 1.05, 0.44, 0.34, 0.05, f, 'holz'); for (const d of [-0.5, 0.15]) b.kasten(x, y + 0.32, z + d, 0.72, 0.05, 0.16, '#a87b4f', 'holz');
  for (const s of [-1, 1]) { strich(b, [x + s * 0.2, y + 0.42, z - 0.8], [x + s * 0.12, y + 0.46, z + 0.75], 0.025, '#c69a66'); b.kasten(x + s * 0.2, y + 0.42, z - 0.9, 0.12, 0.03, 0.32, '#c69a66', 'holz'); }
}
