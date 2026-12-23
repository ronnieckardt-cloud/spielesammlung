import * as THREE from 'three';
import { Bauer, ton } from './bauer';
import type { Art, Werkstoffe } from './oberflaechen';

/**
 * Die Leute von Florianville, und Struppi.
 *
 * Gebaut wie Zeichentrickfiguren: große Kugelaugen, überzeichnete Formen, und **jede ist schon am Umriss zu erkennen**
 * (Kurt eine Tonne auf dünnen Beinen, Frau Brummel klein mit riesigem Dutt …). Alles eigene Erfindungen.
 *
 * Jeder Körper ist **ein** Stück mit Knochen darin: Ellbogen und Knie biegen sich, statt wie bei einer Gliederpuppe
 * aneinanderzustoßen, und es kostet einen einzigen Zeichenaufruf. Die Figur schaut nach +z.
 */

type Frisur = 'kurz' | 'zopf' | 'lang' | 'dutt' | 'locken' | 'stoppel' | 'tolle' | 'kranz';
export type Hut = 'kappe' | 'stroh' | 'kapitaen' | 'muetze' | 'helm' | 'krone' | 'zylinder' | 'koch' | 'ente' | 'propeller' | 'pirat';
export type Aussehen = {
  haut: string; haar: string; oben: string; unten: string; schuh?: string;
  frisur: Frisur;
  art?: 'shirt' | 'hoodie' | 'kleid' | 'overall' | 'jacke';
  streifen?: string; hut?: Hut; hutfarbe?: string;
  bart?: boolean | 'schnauz'; brille?: boolean; rucksack?: string; schuerze?: string; gross?: number;
  /** Bauchumfang, Beinlänge, Kopfgröße, Kopfbreite, Nasengröße, je um 1. */
  rund?: number; bein?: number; kopf?: number; breit?: number; nase?: number;
  sprossen?: boolean; wimpern?: boolean; schaerpe?: string;
};
export type Figur = { gruppe: THREE.Group; teile: Record<Glied, THREE.Object3D>; netz: THREE.SkinnedMesh; phase: number; gross: number };
const GLIEDER = ['innen', 'rumpf', 'kopf', 'lid', 'mund', 'armL', 'armR', 'unterL', 'unterR', 'beinL', 'beinR', 'wadeL', 'wadeR'] as const;
type Glied = (typeof GLIEDER)[number];
type P3 = [number, number, number];

const HUEFTE = 0.74;
const KNIE = 0.4;
const SCHULTER = 1.12;
const ELLBOGEN = 0.87;
const ARMWEITE = 0.2;
const BEINWEITE = 0.088;
const HALS = 1.25;
/** Kopfmitte über dem Hals. */
const K = 0.225;
const AUGE: P3 = [0.074, K + 0.018, 0.168];
const glatt = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Kurve durch Stützpunkte [y, Wert…], weich. */
function profil(p: readonly (readonly number[])[], y: number): number[] {
  let i = 1;
  while (i < p.length - 1 && p[i]![0]! < y) i++;
  const [a, b] = [p[i - 1]!, p[i]!];
  const t = glatt(0, 1, (y - a[0]!) / (b[0]! - a[0]!)) * 0.5 + Math.max(0, Math.min(1, (y - a[0]!) / (b[0]! - a[0]!))) * 0.5;
  return a.slice(1).map((v, k) => v + (b[k + 1]! - v) * t);
}

/** 1 = nah, 0.5 = fern: Weiter weg sieht niemand jede Strähne. */
let fein = 1;
/** Eine Haut über ein Raster aus Punkten. `rundum`: Die letzte Spalte schließt an die erste an. */
function haut(n: number, m: number, f: (i: number, j: number) => P3, rundum: boolean): THREE.BufferGeometry {
  if (fein < 1) n = Math.max(4, Math.round(n * fein));
  const p: number[] = [];
  const idx: number[] = [];
  const spalten = rundum ? n : n + 1;
  for (let j = 0; j <= m; j++) for (let i = 0; i < spalten; i++) p.push(...f(i / n, j / m));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const [a, b] = [j * spalten + i, j * spalten + ((i + 1) % spalten)];
    idx.push(a, b, b + spalten, a, b + spalten, a + spalten);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Ein Schlauch durch Punkte mit wechselnder Dicke. `flach` staucht ihn in Richtung `zu` (vom Kopf weg). */
function schlauch(punkte: readonly P3[], r: readonly number[], n = 6, flach = 1, zu?: THREE.Vector3): THREE.BufferGeometry {
  const v = punkte.map((q) => new THREE.Vector3(...q));
  const m = punkte.length - 1;
  const [q, s] = [new THREE.Vector3(), new THREE.Vector3()];
  return haut(n, m, (u, w) => {
    const j = Math.round(w * m);
    const t = v[Math.min(m, j + 1)]!.clone().sub(v[Math.max(0, j - 1)]!).normalize();
    const auf = zu ? v[j]!.clone().sub(zu).normalize() : new THREE.Vector3(0.31, 0.2, 1);
    s.crossVectors(auf, t).normalize();
    q.crossVectors(t, s).normalize();
    const a = u * Math.PI * 2;
    const c = v[j]!.clone().addScaledVector(s, Math.cos(a) * r[j]!).addScaledVector(q, Math.sin(a) * r[j]! * flach);
    return [c.x, c.y, c.z];
  }, true);
}

/** Sammelt Teile mit ihren Knochen ein. */
class Koerper {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private u: number[] = []; private a: number[] = []; private si: number[] = []; private sw: number[] = [];
  dazu(b: Bauer, wiegen: Glied | ((x: number, y: number, z: number) => [Glied, Glied, number])): this {
    const g = b.eins();
    const [p, n, c, u, a] = ['position', 'normal', 'color', 'aUv', 'aArt'].map((k) => g.attributes[k]!.array as Float32Array) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    for (let i = 0; i < p.length; i++) { this.p.push(p[i]!); this.n.push(n[i]!); this.c.push(c[i]!); }
    for (const v of u) this.u.push(v);
    for (const v of a) this.a.push(v);
    for (let i = 0; i < p.length; i += 3) {
      const [k, l, t] = typeof wiegen === 'string' ? [wiegen, wiegen, 0] as const : wiegen(p[i]!, p[i + 1]!, p[i + 2]!);
      this.si.push(GLIEDER.indexOf(k), GLIEDER.indexOf(l), 0, 0);
      this.sw.push(1 - t, t, 0, 0);
    }
    g.dispose();
    return this;
  }
  fertig(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const s = (k: string, d: number[], w: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, w));
    s('position', this.p, 3); s('normal', this.n, 3); s('color', this.c, 3); s('aUv', this.u, 2); s('aArt', this.a, 1); s('skinWeight', this.sw, 4);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    return g;
  }
}
const B = () => new Bauer(0, true);

// --- Kopf ---

/** Kopffläche in Richtung (x, y, z): oben rund, unten schmaler, mit Backen. Kopfmitte ist der Ursprung. */
function kopfpunkt(a: Aussehen, x: number, y: number, z: number, ab = 0): P3 {
  const l = Math.hypot(x, y, z) || 1;
  [x, y, z] = [x / l, y / l, z / l];
  const unten = glatt(0.1, -0.95, y);
  const breit = (a.breit ?? 1) * (0.222 + Math.exp(-(((y + 0.35) / 0.3) ** 2)) * 0.012) * (1 - unten * 0.13);
  const tief = 0.22 * (1 - unten * 0.05);
  // Kinn: vorn unten ein kleiner Vorsprung.
  const kinn = Math.exp(-(((y + 0.82) / 0.22) ** 2)) * Math.max(0, z + 0.35) * 0.05;
  return [x * (breit + ab), y * (0.248 + ab), z * (tief + ab) + kinn];
}
/** Tiefe der Gesichtsfläche an der Stelle (x, y), beide von der Kopfmitte. */
function gesicht(a: Aussehen, x: number, y: number, ab = 0): P3 {
  let [dx, dy] = [x / 0.22, y / 0.248];
  for (let i = 0; i < 6; i++) {
    const p = kopfpunkt(a, dx, dy, Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy)));
    dx += (x - p[0]) / 0.22;
    dy += (y - p[1]) / 0.248;
  }
  const p = kopfpunkt(a, dx, dy, Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy)), ab);
  return [p[0], p[1] + K, p[2]];
}

function kopfBauen(k: Koerper, a: Aussehen) {
  const b = B();
  const mitte = new THREE.Vector3(0, K, 0);
  const auf = (p: P3): P3 => [p[0], p[1] + K, p[2]];
  const rot = ton(a.haut, 0.8);
  // Schädel und Hals.
  b.rein(haut(30, 22, (u, v) => {
    const [w, t] = [u * Math.PI * 2, (1 - v) * Math.PI];
    return auf(kopfpunkt(a, Math.sin(w) * Math.sin(t), Math.cos(t), Math.cos(w) * Math.sin(t)));
  }, true), a.haut, 'glatt', [0, 0, 0], [0, 0, 0], [1, 1, 1], ton(a.haut, 0.9));
  for (const s of [-1, 1]) {
    // Ohr mit Muschel.
    const o = kopfpunkt(a, s, -0.08, -0.12);
    b.kugel(0.052, a.haut, 'glatt', [o[0] + s * 0.012, o[1] + K, o[2]], [0.5, 1.05, 0.8], [0, s * 0.35, 0]).kugel(0.03, rot, 'glatt', [o[0] + s * 0.027, o[1] + K, o[2] + 0.012], [0.4, 1.05, 0.8], [0, s * 0.35, 0]);
    // Kugelauge mit Punktpupille. Sie schauen ein wenig zur Mitte.
    const [ax, ay, az] = [s * AUGE[0], AUGE[1], AUGE[2]];
    b.rein(new THREE.SphereGeometry(0.075, 24, 18), '#fffef9', 'glatt', [ax, ay, az]);
    const vor = (r: number, dx: number, dy: number): P3 => { const l = Math.hypot(dx, dy, 1); return [ax + (dx / l) * r, ay + (dy / l) * r, az + r / l]; };
    b.rein(new THREE.SphereGeometry(0.0195, 16, 10), '#17161c', 'glatt', vor(0.0685, -s * 0.13, -0.02), [0, -s * 0.13, 0], [1, 1, 0.5]);
    // Braue als Bogen.
    const br = [-1, -0.5, 0, 0.5, 1].map((t): P3 => { const q = gesicht(a, s * 0.082 + t * 0.052, 0.122 - t * t * 0.018 + t * s * -0.006, 0.014); return q; });
    b.rein(schlauch(br, [0.004, 0.0135, 0.016, 0.0135, 0.004], 7), a.haar === '#f2ede4' ? '#d9d3c6' : ton(a.haar, 0.82), 'stoff');
    const w = gesicht(a, s * 0.135, -0.075, -0.01);
    b.kugel(0.036, misch(a.haut, '#f0604a', 0.24), 'glatt', w, [1.1, 0.8, 0.42], [0, s * 0.7, 0]);
    if (a.sprossen) for (const [x, y] of [[0.1, -0.06], [0.125, -0.05], [0.118, -0.08], [0.148, -0.066]] as const) b.kugel(0.006, ton(a.haut, 0.66), 'glatt', gesicht(a, s * x, y, 0.001));
  }
  // Nase: dick, rund, bei jedem anders groß.
  const nr = 0.036 * (a.nase ?? 1);
  const n = gesicht(a, 0, -0.05);
  b.rein(new THREE.CapsuleGeometry(nr, nr * 0.9, 8, 18), ton(a.haut, 0.95), 'glatt', [0, n[1], n[2] + nr * 0.75], [Math.PI / 2 - 0.12, 0, 0]);
  if (a.brille) {
    for (const s of [-1, 1]) {
      b.rein(new THREE.TorusGeometry(0.079, 0.0085, 8, 26), '#33303a', 'lack', [s * 0.082, AUGE[1], 0.222]);
      b.rein(schlauch([[s * 0.16, AUGE[1] + 0.01, 0.215], [s * 0.225, AUGE[1] + 0.008, 0.1], [s * 0.236, AUGE[1], -0.02]], [0.007, 0.007, 0.007], 5), '#33303a', 'lack');
    }
  }
  haareBauen(b, a, mitte, auf);
  if (a.bart) bartBauen(b, a, mitte, auf);
  if (a.hut) hutBauen(b, a, auf);
  k.dazu(verschoben(b, HALS), 'kopf');

  // Lider sitzen auf einem eigenen Knochen: Er dreht sich, die Figur blinzelt.
  const l = B();
  for (const s of [-1, 1]) {
    l.rein(new THREE.SphereGeometry(0.0785, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), ton(a.haut, 0.93), 'glatt', [s * AUGE[0], AUGE[1], AUGE[2]]);
    if (a.wimpern) for (const w of [-0.55, 0, 0.55]) l.rein(new THREE.ConeGeometry(0.0055, 0.034, 5).rotateX(Math.PI / 2 - 0.5), '#2a2228', 'glatt', [s * AUGE[0] + Math.sin(w + s * 0.25) * 0.08, AUGE[1] + 0.006, AUGE[2] + Math.cos(w + s * 0.25) * 0.08], [0, w + s * 0.25, 0]);
  }
  k.dazu(verschoben(l, HALS), 'lid');

  // Der Mund: ein offenes Lachen mit Zähnen und Zunge. Beim Reden geht er auf und zu.
  const m = B();
  const my = -0.118;
  const mund = (x: number, t: number, ab: number): P3 => gesicht(a, x, my + (x / 0.07) ** 2 * 0.02 - t * 0.05 * Math.sqrt(Math.max(0, 1 - (x / 0.07) ** 2)), ab);
  const lage = (von: number, bis: number, breit: number, f: string, ab: number) => m.rein(haut(12, 3, (u, v) => mund((u * 2 - 1) * breit, bis + (von - bis) * v, ab), false), f, 'glatt');
  lage(0, 1, 0.068, '#7d2a33', 0.004);
  lage(0, 0.3, 0.058, '#fffdf6', 0.0065);
  lage(0.68, 0.98, 0.04, '#e88a90', 0.0065);
  const rand = Array.from({ length: 21 }, (_, i): P3 => { const x = Math.cos((i / 10) * Math.PI) * 0.07; return mund(x, i <= 10 ? 0 : 1, 0.005); });
  m.rein(schlauch(rand, rand.map(() => 0.0045), 5), ton(a.haut, 0.62), 'glatt');
  k.dazu(verschoben(m, HALS), 'mund');
}
/** Hebt einen fertigen Bauer an: Der Kopf wird um den Hals herum entworfen. */
function verschoben(b: Bauer, y: number): Bauer {
  return Object.assign(Object.create(b) as Bauer, { eins: () => { const g = b.eins(); g.translate(0, y, 0); return g; } });
}

const zufall = (i: number) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
/** Mischt zwei Farben. */
function misch(a: string, b: string, t: number): string {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
}

function haareBauen(b: Bauer, a: Aussehen, mitte: THREE.Vector3, auf: (p: P3) => P3) {
  const h = a.haar;
  const mitHut = !!a.hut && a.hut !== 'krone' && a.hut !== 'ente';
  // Wirbel leicht hinten oben; w = Richtung (0 = vorn), t = Winkel vom Wirbel weg.
  const kipp = 0.3;
  const richtung = (w: number, t: number): P3 => {
    const [x, y, z] = [Math.sin(w) * Math.sin(t), Math.cos(t), Math.cos(w) * Math.sin(t)];
    return [x, y * Math.cos(kipp) + z * Math.sin(kipp), z * Math.cos(kipp) - y * Math.sin(kipp)];
  };
  const ansatz = (w: number) => { const c = Math.cos(w); return c > 0 ? 1.62 - c * 0.6 : 1.62 - c * 0.42; };
  const punkt = (w: number, t: number, ab: number) => auf(kopfpunkt(a, ...richtung(w, t), ab));
  const kappe = (ab: number, f = h, bis = 1) => b.rein(haut(26, 9, (u, v) => punkt(-u * Math.PI * 2, 0.02 + v * ansatz(u * Math.PI * 2) * bis, ab * (1 - v * v * 0.7)), true), f, 'fell');
  /** Eine Strähne: flach am Kopf, in der Mitte am breitesten, vorn spitz. */
  const locke = (w: number, von: number, bis: number, breit: number, ab: number, drall = 0, spitze = ab * 0.5) => {
    // Unter dem Hut liegt das Haar an, sonst stößt es durch.
    if (mitHut) [von, ab, spitze, breit] = [Math.max(von, 0.82), 0.002, 0.012, breit * (Math.cos(w) > 0.2 ? 0.55 : 1)];
    const p = Array.from({ length: 6 }, (_, i) => { const u = i / 5; return punkt(w + drall * u * u, (von + (bis - von) * u) * ansatz(w), ab * (1 - u) + spitze * u); });
    b.rein(schlauch(p, [0.3, 0.85, 1, 0.9, 0.6, 0.06].map((k) => k * breit), 6, 0.5, mitte), ton(h, 0.9 + zufall(w * 9 + von * 5) * 0.24), 'fell');
  };
  const kranz = (n: number, von: number, bis: number, breit: number, ab: number, drall = 0) => {
    if (fein < 1) [n, breit] = [Math.ceil(n * 0.6), breit * 1.5];
    for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2 + zufall(i) * 0.12; locke(w, von, bis * (0.94 + zufall(i + 40) * 0.12), breit * (0.9 + zufall(i + 9) * 0.3), ab, drall); } };

  if (a.frisur === 'kranz') {
    // Glatze mit Haarkranz.
    for (let i = 0; i < 15; i++) locke(1.15 + (i / 14) * (Math.PI * 2 - 2.3), 0.62, 1.06, 0.05, 0.022, 0.1);
    return;
  }
  kappe(mitHut ? 0.008 : a.frisur === 'locken' ? 0.02 : 0.012);
  if (a.frisur === 'stoppel') { kranz(20, 0.55, 1.03, 0.032, 0.012); return; }
  if (a.frisur === 'kurz') {
    if (!mitHut) { kranz(9, 0.02, 0.62, 0.062, 0.03, 0.25); kranz(14, 0.32, 0.9, 0.054, 0.028, 0.2); }
    kranz(18, 0.6, 1.06, 0.044, 0.022, 0.14);
    if (!mitHut) for (let i = 0; i < 5; i++) locke(-0.5 + i * 0.25, 0.5, 1.16, 0.04, 0.045, 0.3, 0.02);
  }
  if (a.frisur === 'tolle') {
    kranz(18, 0.5, 1.05, 0.042, 0.018, 0.1);
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.035; b.rein(schlauch([auf([x, 0.18, 0.15]), auf([x * 1.12, 0.235, 0.215]), auf([x * 1.2, 0.3, 0.225]), auf([x * 1.2 + 0.01, 0.345 - x * x * 3, 0.165]), auf([x * 1.15 + 0.015, 0.345 - x * x * 3, 0.07]), auf([x * 1.05 + 0.01, 0.3 - x * x * 2, -0.03]), auf([x, 0.24, -0.11])], [0.016, 0.03, 0.036, 0.038, 0.036, 0.028, 0.005], 7), ton(h, 0.9 + zufall(i) * 0.25), 'fell'); }
  }
  if (a.frisur === 'locken') for (let i = 0; i < 74; i += fein < 1 ? 2 : 1) {
    const [w, q] = [i * 2.39996, (i + 0.5) / 74];
    const t = Math.acos(1 - q * 1.62);
    if (t > ansatz(w) * 1.02 || (mitHut && t < 1)) continue;
    b.kugel((0.052 + zufall(i) * 0.022) * (fein < 1 ? 1.35 : 1), ton(h, 0.86 + zufall(i + 5) * 0.3), 'fell', punkt(w, t, 0.034), [1, 1, 1], [i, i * 2, 0]);
  }
  if (a.frisur === 'zopf' || a.frisur === 'lang') {
    if (!mitHut) kranz(16, 0.05, 0.8, 0.05, 0.024, 0.3);
    kranz(20, 0.5, 1.05, 0.045, 0.02, 0.22);
    if (!mitHut) for (let i = 0; i < 7; i++) locke(-0.62 + i * 0.2, 0.55, 1.12, 0.036, 0.034, -0.12, 0.012);
  }
  if (a.frisur === 'lang') for (let i = 0; i < 15; i++) {
    const w = 1.45 + (i / 14) * (Math.PI * 2 - 2.9);
    const o = punkt(w, 1.35, 0.02);
    const [x, z] = [o[0] * 1.06, o[2] * 1.05];
    b.rein(schlauch([o, [x * 1.08, 0.09, z * 1.06], [x * 1.12, -0.03, z * 0.98 - 0.02], [x * 1.04 + Math.sin(i) * 0.012, -0.13 - zufall(i) * 0.03, z * 0.95 - 0.015]], [0.045, 0.05, 0.043, 0.008], 6, 0.65, mitte), ton(h, 0.88 + zufall(i) * 0.25), 'fell');
  }
  if (a.frisur === 'zopf') for (const s of [-1, 1]) {
    // Geflochten: Knoten an Knoten, abwechselnd gekippt.
    b.rein(new THREE.TorusGeometry(0.028, 0.013, 8, 14), '#e5588a', 'stoff', [s * 0.222, 0.13, -0.05], [Math.PI / 2, 0, s * 0.5]);
    for (let i = 0; i < 6; i++) b.kugel(0.043 - i * 0.003, ton(h, i % 2 ? 1.08 : 0.94), 'fell', [s * (0.24 + i * 0.012), 0.09 - i * 0.045, -0.045 + (i % 2 ? 0.008 : -0.008)], [1, 0.8, 0.9], [0, 0, (i % 2 ? 1 : -1) * 0.5]);
    b.rein(new THREE.TorusGeometry(0.02, 0.01, 8, 12), '#e5588a', 'stoff', [s * 0.31, -0.175, -0.045], [Math.PI / 2, 0, 0]).rein(new THREE.ConeGeometry(0.032, 0.07, 8), h, 'fell', [s * 0.315, -0.215, -0.045]);
  }
  if (a.frisur === 'dutt') {
    // Alles nach oben gekämmt, darauf ein gewaltiger Dutt.
    for (let i = 0; i < 20; i++) locke((i / 20) * Math.PI * 2, 1.04, 0.05, 0.05, 0.014, 0.35, 0.03);
    const m = auf([0, 0.33, -0.07]);
    for (let i = 0; i < 12; i++) { const w = (i / 12) * 6.283; b.rein(schlauch([0, 1, 2, 3, 4].map((j): P3 => { const t = (j / 4) * Math.PI; const q = w + t * 0.5; return [m[0] + Math.sin(q) * Math.sin(t) * 0.12, m[1] - Math.cos(t) * 0.1, m[2] + Math.cos(q) * Math.sin(t) * 0.12]; }), [0.01, 0.042, 0.05, 0.042, 0.008], 6), ton(h, 0.9 + (i % 3) * 0.1), 'fell'); }
    b.kugel(0.1, h, 'fell', m).kugel(0.095, ton(h, 1.08), 'fell', [m[0], m[1] + 0.085, m[2]], [1, 0.72, 1]).rein(schlauch([[m[0] - 0.19, m[1] + 0.05, m[2] + 0.04], [m[0] + 0.19, m[1] - 0.05, m[2] - 0.04]], [0.007, 0.007], 6), '#c8453a', 'lack').kugel(0.016, '#e6b93c', 'lack', [m[0] - 0.19, m[1] + 0.05, m[2] + 0.04]);
  }
}

function bartBauen(b: Bauer, a: Aussehen, mitte: THREE.Vector3, auf: (p: P3) => P3) {
  const h = a.haar;
  if (a.bart) {
    if (a.bart !== 'schnauz') {
      b.rein(haut(24, 6, (u, v) => { const w = (u * 2 - 1) * 1.75; const y = -0.42 + v * -0.55 + Math.cos(w) * -0.16 * (1 - v); return auf(kopfpunkt(a, Math.sin(w), y * 1.5, Math.cos(w), 0.012 + Math.sin(u * Math.PI) * 0.02)); }, false), h, 'fell');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) {
        const w = ((i + r * 0.5) / 12.5 - 0.5) * (3.1 - r * 0.5);
        const o = auf(kopfpunkt(a, Math.sin(w), -0.62 - r * 0.5 - Math.cos(w) * 0.2, Math.cos(w), 0.016));
        b.rein(schlauch([o, [o[0] * 1.03, o[1] - 0.045, o[2] + 0.02], [o[0] * 0.86, o[1] - 0.095 - Math.cos(w) * 0.025, o[2] + 0.012]], [0.034, 0.036, 0.005], 6, 0.7, mitte), ton(h, 0.88 + zufall(i + r * 20) * 0.26), 'fell');
      }
    }
    for (const s of [-1, 1]) { const p = [0, 0.05, 0.095, 0.13].map((x, i) => gesicht(a, s * x, -0.096 - i * i * 0.003, 0.014 + (i === 1 ? 0.012 : 0))); b.rein(schlauch(p, [0.02, 0.03, 0.022, 0.004], 7, 0.8, mitte), ton(h, 0.96), 'fell'); }
  }
}

/** Kopfbedeckungen, um dieselbe Kopfform herum. */
export function hutBauen(b: Bauer, a: Aussehen, auf: (p: P3) => P3) {
  const f = a.hutfarbe ?? '#c0453d';
  // Mützen sitzen im Nacken: Die Brauen gehören zum Gesicht.
  const kipp = a.hut === 'kappe' || a.hut === 'muetze' || a.hut === 'helm' || a.hut === 'propeller' || a.hut === 'pirat' ? -0.44 : -0.26;
  const ort = (x: number, y: number, z: number): P3 => auf([x, y * Math.cos(kipp) - z * Math.sin(kipp), y * Math.sin(kipp) + z * Math.cos(kipp)]);
  const schale = (ab: number, bis: number, farbe: string, art: Art = 'stoff', hoch = 1) => b.rein(haut(26, 10, (u, v) => {
    const [w, t] = [-u * Math.PI * 2, 0.01 + v * bis];
    const q = kopfpunkt(a, Math.sin(w) * Math.sin(t), Math.cos(t), Math.cos(w) * Math.sin(t), ab);
    return ort(q[0], q[1] * hoch, q[2]);
  }, true), farbe, art);
  const ring = (ab: number, t: number, r: number, farbe: string, art: Art = 'stoff') => {
    const p = Array.from({ length: 29 }, (_, i): P3 => { const w = (-i / 28) * Math.PI * 2; const q = kopfpunkt(a, Math.sin(w) * Math.sin(t), Math.cos(t), Math.cos(w) * Math.sin(t), ab); return ort(...q); });
    b.rein(schlauch(p, p.map(() => r), 7), farbe, art);
  };
  const dreh = (p: [number, number][], farbe: string, art: Art, y: number) => b.rein(new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), 28), farbe, art, ort(0, y, -0.01), [kipp, 0, 0], [(a.breit ?? 1) * 1.05, 1, 1.05]);
  switch (a.hut) {
    case 'kappe': {
      schale(0.042, 1.42, f);
      ring(0.04, 1.4, 0.009, ton(f, 0.82));
      for (let i = 0; i < 6; i++) { const w = i * 1.047; b.rein(schlauch([0.1, 0.5, 0.9, 1.35].map((t): P3 => ort(...kopfpunkt(a, Math.sin(w) * Math.sin(t), Math.cos(t), Math.cos(w) * Math.sin(t), 0.043))), [0.004, 0.004, 0.004, 0.004], 4), ton(f, 0.8), 'stoff'); }
      for (const o of [0, -0.012]) b.rein(haut(14, 5, (u, v) => {
        const w = (o ? 1 - u * 2 : u * 2 - 1) * 1.15;
        const q = kopfpunkt(a, Math.sin(w) * 0.985, 0.17, Math.cos(w) * 0.985, 0.038);
        const l = v * 0.135 * Math.cos(w * 1.1);
        return ort(q[0] + Math.sin(w) * l * 0.35, q[1] + o - (w * w) * 0.012 - v * v * 0.075, q[2] + l);
      }, false), o ? ton(f, 0.6) : ton(f, 0.88), 'stoff');
      b.kugel(0.018, ton(f, 1.25), 'stoff', ort(0, 0.283, 0), [1, 0.6, 1]);
      break;
    }
    case 'stroh':
      b.rein(haut(36, 5, (u, v) => { const w = -u * Math.PI * 2; const r = 0.2 + v * 0.27; return ort(Math.sin(w) * r, 0.115 + Math.sin(w * 3 + 1) * 0.014 * v - v * v * 0.02, Math.cos(w) * r); }, true), f, 'stoff').rein(haut(36, 5, (u, v) => { const w = u * Math.PI * 2; const r = 0.2 + v * 0.268; return ort(Math.sin(w) * r, 0.107 + Math.sin(w * 3 + 1) * 0.014 * v - v * v * 0.02, Math.cos(w) * r); }, true), ton(f, 0.75), 'stoff');
      dreh([[0.236, 0], [0.225, 0.1], [0.19, 0.16], [0.1, 0.18], [0.001, 0.176]], f, 'stoff', 0.11);
      dreh([[0.24, 0], [0.24, 0.05], [0.234, 0.052]], '#c0453d', 'stoff', 0.115);
      for (let i = 0; i < 5; i++) b.kugel(0.024, i ? '#f7f0e2' : '#f0c040', 'glatt', ort(0.19 + (i ? Math.cos(i * 1.57) * 0.03 : 0.012), 0.15 + (i ? Math.sin(i * 1.57) * 0.03 : 0), 0.14), [1, 1, 0.7]);
      break;
    case 'kapitaen':
      dreh([[0.238, 0], [0.24, 0.07], [0.3, 0.13], [0.29, 0.165], [0.15, 0.2], [0.001, 0.2]], '#f6f3ea', 'stoff', 0.105);
      dreh([[0.243, 0], [0.245, 0.065], [0.24, 0.068]], '#26304a', 'stoff', 0.1);
      b.rein(haut(14, 4, (u, v) => { const w = (u * 2 - 1) * 1.05; const l = v * 0.1 * Math.cos(w); return ort(Math.sin(w) * 0.236 * (a.breit ?? 1), 0.103 - v * 0.028, Math.cos(w) * 0.236 + l); }, false), '#1b2030', 'lack');
      b.rein(schlauch([ort(-0.17, 0.125, 0.19), ort(0, 0.118, 0.255), ort(0.17, 0.125, 0.19)], [0.008, 0.008, 0.008], 6), '#e6b93c', 'lack').kugel(0.03, '#e6b93c', 'lack', ort(0, 0.195, 0.262), [1, 1.1, 0.4]);
      break;
    case 'muetze':
      schale(0.044, 1.3, f, 'stoff', 1.1);
      ring(0.044, 1.3, 0.034, ton(f, 0.82));
      for (let i = 0; i < 14; i++) b.kugel(0.034, i % 2 ? '#f7f0e2' : ton(f, 1.3), 'fell', ort(Math.sin(i * 2.4) * 0.035, 0.345 + Math.cos(i * 1.7) * 0.03, Math.cos(i * 2.4) * 0.035));
      break;
    case 'helm':
      schale(0.045, 1.42, f, 'lack', 1.04);
      ring(0.045, 1.42, 0.012, '#33303a', 'lack');
      for (const s of [-1, 1]) {
        b.rein(new THREE.TorusGeometry(0.062, 0.018, 8, 20), '#4a4650', 'glatt', ort(s * 0.072, 0.17, 0.225), [-0.75, s * 0.2, 0]).kugel(0.058, '#a9d3e0', 'glas', ort(s * 0.072, 0.165, 0.215), [1, 1, 0.45], [-0.75, s * 0.2, 0]);
        b.rein(schlauch([ort(s * 0.232, 0.06, 0.03), ort(s * 0.22, -0.09, 0.05), ort(s * 0.12, -0.235, 0.08)], [0.009, 0.009, 0.009], 5), '#33303a', 'stoff');
      }
      ring(0.05, 1.12, 0.012, '#4a4650');
      break;
    case 'krone':
      dreh([[0.205, 0], [0.225, 0.09], [0.22, 0.09], [0.198, 0]], '#f0c040', 'lack', 0.16);
      for (let i = 0; i < 8; i++) { const w = i * 0.7854; b.rein(new THREE.ConeGeometry(0.05, 0.1, 4), '#f0c040', 'lack', ort(Math.sin(w) * 0.222, 0.29, Math.cos(w) * 0.222), [0, w, 0], [1, 1, 0.35]).kugel(0.017, '#fff2c0', 'lack', ort(Math.sin(w) * 0.226, 0.345, Math.cos(w) * 0.226)).kugel(0.021, ['#d8523c', '#3f7fb8', '#4f9360'][i % 3]!, 'glas', ort(Math.sin(w) * 0.226, 0.2, Math.cos(w) * 0.226)); }
      break;
    case 'zylinder':
      dreh([[0.36, 0.02], [0.35, 0], [0.24, 0], [0.225, 0.02], [0.215, 0.2], [0.25, 0.4], [0.24, 0.41], [0.001, 0.41]], '#2f2b38', 'stoff', 0.12);
      dreh([[0.36, 0.021], [0.235, 0.021]], '#2f2b38', 'stoff', 0.12);
      dreh([[0.232, 0], [0.224, 0.08]], '#c0453d', 'stoff', 0.15);
      break;
    case 'koch':
      dreh([[0.236, 0], [0.24, 0.13], [0.235, 0.13]], '#fbf8f0', 'stoff', 0.1);
      for (let i = 0; i < 9; i++) { const w = i * 0.698; b.kugel(0.115, i % 2 ? '#fbf8f0' : '#f1ede2', 'stoff', ort(Math.sin(w) * 0.17, 0.31, Math.cos(w) * 0.17), [1, 1.05, 1]); }
      b.kugel(0.17, '#fbf8f0', 'stoff', ort(0, 0.36, 0));
      break;
    case 'ente':
      b.kugel(0.15, '#f6c92e', 'lack', ort(0, 0.33, -0.03), [0.95, 0.78, 1.25]).kugel(0.1, '#f6c92e', 'lack', ort(0, 0.47, 0.08)).kugel(0.05, '#e0702e', 'lack', ort(0, 0.455, 0.185), [1.1, 0.45, 1]).rein(new THREE.ConeGeometry(0.06, 0.13, 10), '#f6c92e', 'lack', ort(0, 0.4, -0.22), [-0.9, 0, 0]);
      for (const s of [-1, 1]) b.kugel(0.02, '#1b1a22', 'lack', ort(s * 0.052, 0.5, 0.155)).kugel(0.08, '#eab820', 'lack', ort(s * 0.135, 0.35, -0.04), [0.4, 0.7, 1.3]);
      break;
    case 'propeller':
      for (let i = 0; i < 6; i++) b.rein(haut(6, 8, (u, v) => { const [w, t] = [-(i + u) * 1.0472, 0.01 + v * 1.38]; return ort(...kopfpunkt(a, Math.sin(w) * Math.sin(t), Math.cos(t), Math.cos(w) * Math.sin(t), 0.044)); }, false), ['#d8523c', '#f0c040', '#3f7fb8'][i % 3]!, 'stoff');
      ring(0.044, 1.38, 0.014, '#f7f0e2');
      b.rolle(0.012, 0.012, 0.1, '#59626c', 'lack', ort(0, 0.33, 0));
      for (const s of [-1, 1]) b.rein(new THREE.SphereGeometry(0.1, 12, 6), '#d8523c', 'lack', ort(s * 0.1, 0.385, 0), [s * 0.35, 0.4, 0], [1, 0.12, 0.35]);
      b.kugel(0.022, '#f0c040', 'lack', ort(0, 0.39, 0));
      break;
    case 'pirat':
      schale(0.044, 1.3, '#2f2b38');
      for (const s of [-1, 1]) b.rein(haut(20, 6, (u, v) => { const x = (u * 2 - 1) * 0.36; return ort(x, 0.12 + v * (0.24 - x * x * 1.1) + Math.abs(x) * 0.08, s * (0.235 - x * x * 1.1 + v * 0.02)); }, false), '#2f2b38', 'stoff', [0, 0, 0], [0, 0, 0]);
      b.kugel(0.045, '#fbf8f0', 'glatt', ort(0, 0.25, 0.27), [1, 0.95, 0.35]).kasten(0, ort(0, 0.2, 0)[1], 0.31, 0.05, 0.03, 0.02, '#fbf8f0');
      for (const s of [-1, 1]) b.kugel(0.012, '#2f2b38', 'glatt', ort(s * 0.017, 0.252, 0.285)).rein(schlauch([ort(-0.08, 0.19 + s * 0.02, 0.27), ort(0.08, 0.19 - s * 0.02, 0.27)], [0.011, 0.011], 6), '#fbf8f0', 'glatt');
      break;
    default: break;
  }
}

// --- Körper ---

const RUMPF = [[0.6, 0.15, 0.12, 0], [0.68, 0.168, 0.13, -0.006], [0.76, 0.165, 0.122, -0.002], [0.86, 0.156, 0.116, 0.004], [0.96, 0.168, 0.124, 0.006], [1.05, 0.182, 0.126, 0.004], [1.11, 0.18, 0.115, 0], [1.165, 0.145, 0.095, -0.004], [1.2, 0.085, 0.07, -0.004], [1.23, 0.062, 0.06, 0], [1.3, 0.06, 0.06, 0]] as const;

function rumpfBauen(k: Koerper, a: Aussehen) {
  const d = a.rund ?? 1;
  const kleid = a.art === 'kleid';
  /** Körperfläche: Höhe, Winkel (0 = vorn), Abstand. Der Bauch wölbt sich nach vorn. */
  const ober = (y: number, w: number, ab = 0): P3 => {
    let [rx, rz, oz] = profil(RUMPF, y) as [number, number, number];
    const bauch = Math.exp(-(((y - 0.86) / 0.17) ** 2)) + (y < 0.86 ? 0.35 * glatt(0.5, 0.8, y) : 0);
    const mehr = (d - 1) * Math.min(1, bauch);
    rx *= 1 + mehr;
    rz *= 1 + mehr * 1.45;
    oz += mehr * 0.075;
    if (kleid && y < 0.86) {
      // Der Rock schwingt in Falten aus.
      const t = (0.86 - y) / 0.42;
      const f = 1 + Math.cos(w * 9) * 0.045 * t;
      rx = (rx + t * 0.12) * f;
      rz = (rz + t * 0.13) * f;
    }
    const [s, c] = [Math.sin(w), Math.cos(w)];
    const q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.88;
    return [q(s) * (rx + ab), y, q(c) * (rz + ab) + oz];
  };
  const b = B();
  /** Stoff um den Körper, von Winkel `von` bis `bis`; an den Rändern umgeschlagen. */
  const stoff = (y0: number, y1: number, f: string, ab: number, von = 0, bis = Math.PI * 2, art: Art = 'stoff', saum = true, zeilen = 8) => {
    const rundum = bis - von > 6.28;
    const n = Math.max(4, Math.round((bis - von) * 5));
    b.rein(haut(n, zeilen, (u, v) => {
      const rand = saum && (v === 0 || v === 1 || (!rundum && (u === 0 || u === 1)));
      const v2 = saum ? Math.max(0, Math.min(1, (v - 1 / zeilen) / (1 - 2 / zeilen))) : v;
      return ober(y0 + (y1 - y0) * v2, von + u * (bis - von), rand ? -0.004 : ab);
    }, rundum), f, art);
  };
  const [oben, unten] = [a.oben, a.unten];
  // Hals und Haut unter allem.
  stoff(1.17, 1.3, a.haut, 0, 0, Math.PI * 2, 'glatt', false, 5);
  if (kleid) {
    stoff(0.44, 1.19, oben, 0.006, 0, Math.PI * 2, 'stoff', true, 16);
    stoff(0.44, 0.475, ton(oben, 0.8), 0.011);
    stoff(0.84, 0.885, ton(oben, 0.72), 0.012);
  } else {
    stoff(0.6, 0.84, unten, 0.002, 0, Math.PI * 2, 'stoff', false);
    if (a.streifen) {
      const [n, y0, y1] = [9, 0.775, 1.185];
      for (let i = 0; i < n; i++) stoff(y0 + (i * (y1 - y0)) / n, y0 + ((i + 1) * (y1 - y0)) / n, i % 2 && i < 8 ? a.streifen : oben, 0.008, 0, Math.PI * 2, 'stoff', false, 2);
      stoff(0.768, 0.79, ton(oben, 0.85), 0.012);
    } else stoff(0.765, 1.19, oben, 0.008, 0, Math.PI * 2, 'stoff', true, 12);
  }
  // Bündchen am Hals.
  b.rein(schlauch(Array.from({ length: 21 }, (_, i): P3 => { const p = ober(1.19, (i / 20) * Math.PI * 2, 0.012); return [p[0], p[1] - Math.cos((i / 20) * Math.PI * 2) * 0.012, p[2]]; }), Array(21).fill(0.013) as number[], 6), ton(oben, 0.82), 'stoff');
  const band = (p: P3[], r: number, f: string) => b.rein(schlauch(p, p.map(() => r), 6), f, 'stoff');
  if (a.art === 'hoodie') {
    stoff(0.765, 0.81, ton(oben, 0.82), 0.014);
    stoff(0.83, 0.95, ton(oben, 0.88), 0.018, -0.75, 0.75);
    b.rein(haut(16, 6, (u, v) => { const w = 1.0 + u * (Math.PI * 2 - 2); const p = ober(1.165, w, 0.02 + Math.sin(v * Math.PI) * 0.035); return [p[0], 1.13 + v * 0.1 + Math.cos(w) * -0.03, p[2] + Math.cos(w) * Math.sin(v * Math.PI) * 0.03]; }, false), ton(oben, 0.92), 'stoff');
    for (const s of [-1, 1]) band([ober(1.15, s * 0.3, 0.02), ober(1.07, s * 0.26, 0.02), ober(1.0, s * 0.24, 0.018)], 0.006, '#f7f0e2');
  }
  if (a.art === 'jacke') {
    stoff(0.74, 1.2, ton(oben, 0.96), 0.02, 0.24, Math.PI * 2 - 0.24, 'stoff', true, 12);
    stoff(0.735, 0.775, ton(oben, 0.78), 0.024, 0.24, Math.PI * 2 - 0.24);
    for (const s of [-1, 1]) {
      b.rein(haut(5, 4, (u, v) => ober(1.2 - v * 0.1, s * (0.12 + u * 0.4 * (1 - v * 0.6)), 0.026), false), ton(oben, 0.82), 'stoff').rein(haut(5, 4, (u, v) => ober(1.2 - v * 0.1, s * (0.52 - 0.24 * v - u * 0.4 * (1 - v * 0.6)), 0.026), false), ton(oben, 0.82), 'stoff');
      for (let i = 0; i < 4; i++) b.kugel(0.011, '#e6b93c', 'lack', ober(0.82 + i * 0.08, s * 0.34, 0.023), [1, 1, 0.5]);
      stoff(0.8, 0.87, ton(oben, 0.84), 0.025, s > 0 ? 0.6 : Math.PI * 2 - 1.15, s > 0 ? 1.15 : Math.PI * 2 - 0.6);
    }
  }
  if (a.art === 'overall') {
    stoff(0.64, 0.9, unten, 0.014, 0, Math.PI * 2, 'stoff', true, 8);
    stoff(0.86, 1.075, unten, 0.017, -0.72, 0.72);
    stoff(0.93, 1.02, ton(unten, 0.84), 0.022, -0.36, 0.36);
    stoff(0.875, 0.9, ton(unten, 0.8), 0.02);
    for (const s of [-1, 1]) {
      band([ober(1.05, s * 0.6, 0.02), ober(1.13, s * 0.75, 0.022), [s * 0.105, 1.195, 0.02], [s * 0.095, 1.18, -0.05], ober(1.08, Math.PI - s * 0.5, 0.02), ober(0.9, Math.PI - s * 0.3, 0.016)], 0.017, unten);
      b.kugel(0.017, '#e6b93c', 'lack', ober(1.055, s * 0.58, 0.032), [1, 1, 0.5]);
    }
    b.kapsel(0.007, 0.07, '#d8523c', 'glatt', ober(1.0, -0.2, 0.03)).kapsel(0.007, 0.05, '#e6b93c', 'glatt', ober(1.005, -0.08, 0.03));
  }
  if (a.schuerze) {
    stoff(kleid ? 0.5 : 0.56, 0.885, a.schuerze, 0.02, -1.05, 1.05);
    stoff(0.87, 1.06, a.schuerze, 0.018, -0.62, 0.62);
    stoff(0.865, 0.89, ton(a.schuerze, 0.85), 0.024);
    stoff(0.63, 0.75, ton(a.schuerze, 0.92), 0.028, -0.5, 0.5);
    for (const s of [-1, 1]) band([ober(1.045, s * 0.55, 0.02), ober(1.13, s * 0.7, 0.018), [s * 0.08, 1.2, -0.01]], 0.009, ton(a.schuerze, 0.85));
  }
  if (a.schaerpe) {
    // Schärpe quer über die Brust, wie sie nur Bürgermeisterinnen tragen.
    for (const [w0, w1] of [[-0.95, 0.95], [Math.PI - 0.95, Math.PI + 0.95]] as const) b.rein(haut(16, 2, (u, v) => { const t = w0 > 1 ? 1 - u : u; return ober(1.12 - t * 0.33 + (v - 0.5) * 0.07, w0 + u * (w1 - w0), 0.028); }, false), a.schaerpe, 'stoff');
    b.kugel(0.036, '#e6b93c', 'lack', ober(0.83, 0.8, 0.04), [1, 1, 0.45], [0, 0.8, 0]);
  }
  if (a.rucksack) {
    const r = a.rucksack;
    const z = ober(1, Math.PI, 0)[2] - 0.075;
    const kissen = (y: number, zz: number, br: number, h: number, t: number, f: string) => b.rein(haut(20, 12, (u, v) => {
      const [w, q] = [u * Math.PI * 2, (v - 0.5) * Math.PI];
      const e = (x: number) => Math.sign(x) * Math.abs(x) ** 0.5;
      return [e(Math.sin(w)) * e(Math.cos(q)) * br, y + e(Math.sin(q)) * h, zz + e(Math.cos(w)) * e(Math.cos(q)) * t];
    }, true), f, 'stoff');
    kissen(0.985, z, 0.135, 0.165, 0.075, r);
    kissen(1.075, z - 0.008, 0.14, 0.09, 0.082, ton(r, 0.9));
    kissen(0.905, z - 0.075, 0.095, 0.062, 0.032, ton(r, 0.86));
    kissen(0.955, z - 0.078, 0.098, 0.022, 0.036, ton(r, 0.74));
    for (const s of [-1, 1]) {
      b.kasten(s * 0.06, 1.0, z - 0.09, 0.022, 0.12, 0.012, ton(r, 0.62), 'stoff').kasten(s * 0.06, 0.985, z - 0.098, 0.034, 0.026, 0.01, '#e6b93c', 'lack');
      kissen(0.93, z + 0.02, 0.0, 0, 0, r);
      band([[s * 0.09, 1.12, z + 0.06], [s * 0.105, 1.19, -0.01], ober(1.13, s * 0.72, 0.02), ober(1.02, s * 0.85, 0.02), ober(0.93, s * 1.3, 0.02), [s * 0.12, 0.88, z + 0.05]], 0.018, ton(r, 0.72));
    }
    b.rein(new THREE.TorusGeometry(0.032, 0.01, 6, 14), ton(r, 0.62), 'stoff', [0, 1.165, z + 0.01]);
    b.kugel(0.026, '#ffd23c', 'lack', [0.055, 0.9, z - 0.108], [1, 1, 0.4]).rolle(0.028, 0.028, 0.03, '#3f8f7a', 'stoff', [0, 0.8, z - 0.02], [0, 0, Math.PI / 2]).rolle(0.045, 0.045, 0.24, '#4f9f88', 'stoff', [0, 0.79, z - 0.01], [0, 0, Math.PI / 2], 14);
  }
  k.dazu(b, (_x, y) => (kleid && y < 0.8 ? ['rumpf', 'innen', glatt(0.8, 0.6, y)] : ['rumpf', 'innen', glatt(0.76, 0.62, y)]));
}

function gliederBauen(k: Koerper, a: Aussehen) {
  const kurz = a.art === 'shirt' || !a.art || a.art === 'overall' || a.art === 'kleid';
  const oben = a.art === 'jacke' ? ton(a.oben, 0.96) : a.oben;
  const breit = Math.max(1, 1 + ((a.rund ?? 1) - 1) * 0.25);
  for (const s of [1, -1] as const) {
    const S = s > 0 ? 'L' : 'R';
    const x = s * ARMWEITE * breit;
    const rohr = (b: Bauer, p: readonly (readonly [number, number, number, number?])[], f: string, art: Art, n = 11) => b.rein(schlauch(p.map(([y, , dx, dz]): P3 => [x + s * dx, y, dz ?? 0]), p.map((q) => q[1]), n), f, art);
    // --- Arm: läuft oben in die Schulter hinein ---
    const arm = B();
    rohr(arm, [[1.13, 0.04, -0.05], [1.1, 0.05, -0.012], [1.0, 0.044, 0], [0.9, 0.039, 0.002], [0.85, 0.038, 0.003], [0.78, 0.041, 0.003, 0.002], [0.71, 0.034, 0.002, 0.004], [0.66, 0.028, 0, 0.005]], a.haut, 'glatt');
    if (kurz) {
      rohr(arm, [[1.14, 0.03, -0.12], [1.146, 0.048, -0.09], [1.142, 0.06, -0.058], [1.126, 0.067, -0.03], [1.1, 0.069, -0.011], [1.06, 0.067, -0.001], [1.02, 0.065, 0.001], [0.985, 0.068, 0.004], [0.965, 0.069, 0.005], [0.965, 0.045, 0.005]], oben, 'stoff', 14);
      rohr(arm, [[0.99, 0.0705, 0.004], [0.968, 0.0725, 0.005], [0.962, 0.06, 0.005]], a.streifen ?? ton(oben, 0.82), 'stoff', 14);
    } else {
      rohr(arm, [[1.14, 0.03, -0.12], [1.146, 0.048, -0.09], [1.142, 0.06, -0.058], [1.126, 0.067, -0.03], [1.1, 0.069, -0.011], [1.06, 0.067, -0.001], [1.02, 0.065, 0.001], [0.93, 0.056, 0.002], [0.87, 0.057, 0.003], [0.8, 0.056, 0.003], [0.71, 0.052, 0.002, 0.004], [0.685, 0.046, 0.001, 0.005], [0.68, 0.03, 0.001, 0.005]], oben, 'stoff', 14);
      rohr(arm, [[0.715, 0.05, 0.002, 0.004], [0.708, 0.055, 0.002, 0.004], [0.682, 0.053, 0.001, 0.005], [0.676, 0.04, 0.001, 0.005]], ton(oben, 0.8), 'stoff', 14);
    }
    // Hand: Ballen, drei Finger und Daumen, wie es sich für Zeichentrick gehört, Daumen nach vorn.
    arm.kugel(0.04, a.haut, 'glatt', [x - s * 0.001, 0.625, 0.006], [0.68, 1.12, 1.02]);
    for (let i = 0; i < 3; i++) {
      const z = -0.024 + i * 0.025;
      const l = [0.048, 0.06, 0.054][i]!;
      arm.rein(schlauch([[x, 0.6, z], [x + s * 0.001, 0.6 - l * 0.55, z + 0.002], [x - s * 0.008, 0.6 - l, z + 0.004], [x - s * 0.013, 0.592 - l, z + 0.005]], [0.0155, 0.0165, 0.0145, 0.002], 7), a.haut, 'glatt');
    }
    arm.rein(schlauch([[x, 0.635, 0.03], [x - s * 0.006, 0.61, 0.052], [x - s * 0.011, 0.585, 0.058], [x - s * 0.013, 0.576, 0.058]], [0.016, 0.0165, 0.014, 0.002], 7), a.haut, 'glatt');
    k.dazu(arm, (px, y) => {
      if (y > 0.95) return [`arm${S}`, 'rumpf', Math.min(0.85, glatt(ARMWEITE * breit - 0.035, ARMWEITE * breit - 0.12, Math.abs(px)))];
      return [`arm${S}`, `unter${S}`, glatt(ELLBOGEN + 0.055, ELLBOGEN - 0.055, y)];
    });

    // --- Bein ---
    const bein = B();
    const bx = s * BEINWEITE;
    const hose = (p: readonly (readonly [number, number, number?])[], f: string, n = 14) => bein.rein(schlauch(p.map(([y, , dz]): P3 => [bx * (y > 0.6 ? 0.92 : 1), y, dz ?? 0]), p.map((q) => q[1]), n), f, 'stoff');
    if (a.art === 'kleid') {
      hose([[0.7, 0.07], [0.5, 0.062], [0.4, 0.052, 0.004], [0.28, 0.054, -0.006], [0.12, 0.038], [0.07, 0.036]], a.unten);
    } else {
      hose([[0.79, 0.05], [0.75, 0.084], [0.66, 0.094], [0.54, 0.083], [0.44, 0.072, 0.004], [0.39, 0.071, 0.006], [0.32, 0.071, -0.003], [0.2, 0.066, -0.004], [0.1, 0.068], [0.075, 0.069], [0.075, 0.04]], a.unten);
      hose([[0.125, 0.066], [0.12, 0.074], [0.08, 0.075], [0.074, 0.062]], ton(a.unten, 0.82));
      // Taschennaht und Kniefalten.
      bein.rein(schlauch([[bx + s * 0.05, 0.74, 0.07], [bx + s * 0.075, 0.7, 0.045]], [0.005, 0.005], 5), ton(a.unten, 0.7), 'stoff');
    }
    const schuh = a.schuh ?? '#d9d4c8';
    bein.rolle(0.043, 0.043, 0.07, '#f3ecdd', 'stoff', [bx, 0.085, -0.004]);
    // Schuh: Kappe, Schaft, Zunge, Sohle, Schnürsenkel.
    bein.rein(haut(18, 8, (u, v) => {
      const [w, q] = [u * Math.PI * 2, v * Math.PI * 0.5];
      const lang = Math.cos(w) > 0 ? 0.135 : 0.075;
      return [bx + Math.sin(w) * (0.056 + (Math.cos(w) > 0 ? 0.006 : 0)) * Math.cos(q), 0.022 + Math.sin(q) * (0.066 + (Math.cos(w) > 0 ? 0 : 0.03)), Math.cos(w) * lang * Math.cos(q) + 0.012];
    }, true), schuh, 'stoff');
    bein.rolle(0.05, 0.056, 0.05, schuh, 'stoff', [bx, 0.092, -0.008]).rein(new THREE.TorusGeometry(0.048, 0.009, 6, 16), ton(schuh, 0.8), 'stoff', [bx, 0.116, -0.008], [Math.PI / 2, 0, 0]);
    bein.rein(haut(20, 3, (u, v) => { const w = u * Math.PI * 2; const l = Math.cos(w) > 0 ? 0.144 : 0.082; const r = [0.92, 1, 1, 0.9][Math.round(v * 3)]!; return [bx + Math.sin(w) * 0.066 * r, [0.002, 0.004, 0.026, 0.03][Math.round(v * 3)]!, Math.cos(w) * l * r + 0.012]; }, true), '#f7f3ea', 'glatt');
    bein.kugel(0.05, ton(schuh, 1.12), 'glatt', [bx, 0.034, 0.105], [1.05, 0.62, 0.72]);
    for (let i = 0; i < 3; i++) bein.kapsel(0.0055, 0.04, '#ffffff', 'glatt', [bx, 0.098 - i * 0.012, 0.036 + i * 0.022], [0, 0, Math.PI / 2]);
    k.dazu(bein, (_px, y) => [`bein${S}`, `wade${S}`, glatt(KNIE + 0.06, KNIE - 0.06, y)]);
  }
}

const vorrat = new Map<string, THREE.BufferGeometry>();
function form(a: Aussehen, grob = false): THREE.BufferGeometry {
  const s = JSON.stringify(a) + (grob ? '-' : '');
  let g = vorrat.get(s);
  if (!g) {
    const k = new Koerper();
    fein = grob ? 0.5 : 1;
    kopfBauen(k, a);
    rumpfBauen(k, a);
    gliederBauen(k, a);
    fein = 1;
    vorrat.set(s, (g = k.fertig()));
  }
  return g;
}
export function figurenFreigeben() {
  for (const g of vorrat.values()) g.dispose();
  vorrat.clear();
}

/** Tauscht nah und fern gegen die feine oder grobe Fassung. Beide hängen an denselben Knochen. */
export function figurFein(f: Figur, a: Aussehen, nah: boolean) {
  const g = form(a, !nah);
  if (f.netz.geometry !== g) f.netz.geometry = g;
}

export function figurBauen(a: Aussehen, w: Werkstoffe): Figur {
  const gruppe = new THREE.Group();
  gruppe.scale.setScalar(a.gross ?? 1);
  const knochen = GLIEDER.map(() => new THREE.Bone());
  const t = Object.fromEntries(GLIEDER.map((g, i) => [g, knochen[i]!])) as unknown as Figur['teile'];
  const an = (kind: Glied, eltern: Glied, x: number, y: number, z = 0) => {
    t[kind].position.set(x, y, z);
    t[eltern].add(t[kind]);
  };
  const breit = Math.max(1, 1 + ((a.rund ?? 1) - 1) * 0.25);
  an('rumpf', 'innen', 0, HUEFTE);
  an('kopf', 'rumpf', 0, HALS - HUEFTE);
  an('lid', 'kopf', 0, AUGE[1], AUGE[2]);
  an('mund', 'kopf', 0, K - 0.118, 0.19);
  for (const [S, s] of [['L', 1], ['R', -1]] as const) {
    an(`arm${S}`, 'rumpf', s * ARMWEITE * breit, SCHULTER - HUEFTE);
    an(`unter${S}`, `arm${S}`, 0, ELLBOGEN - SCHULTER);
    an(`bein${S}`, 'innen', s * BEINWEITE, HUEFTE);
    an(`wade${S}`, `bein${S}`, 0, KNIE - HUEFTE);
  }
  const netz = new THREE.SkinnedMesh(form(a), w.ding);
  netz.castShadow = netz.receiveShadow = true;
  netz.add(t.innen);
  netz.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(knochen));
  gruppe.add(netz);
  // Kurze Beine, großer Kopf: Die Knochen werden nach dem Anbinden gestreckt.
  const bein = a.bein ?? 1;
  for (const S of ['L', 'R'] as const) t[`bein${S}`].scale.y = bein;
  t.kopf.scale.setScalar(a.kopf ?? 1);
  t.innen.userData['hoch'] = HUEFTE * (bein - 1);
  for (const S of ['L', 'R'] as const) t[`bein${S}`].userData['bein'] = bein;
  return { gruppe, teile: t, netz, phase: 0, gross: a.gross ?? 1 };
}

export type Haltung = { tempo: number; luft?: number; ruhig: boolean; uhr: number; nr?: number; winkt?: number; jubel?: boolean; sitzt?: boolean; redet?: boolean; schirm?: boolean };

/** Bewegt die Gelenke. `tempo` in Metern je Sekunde. */
export function figurBewegen(f: Figur, h: Haltung, dt: number) {
  const t = f.teile;
  const hoch = (t.innen.userData['hoch'] as number | undefined) ?? 0;
  // Schrittlänge wächst mit dem Tempo: So rutschen die Füße nicht über den Boden.
  const schritt = 0.62 + h.tempo * 0.115;
  f.phase += (h.tempo * dt * Math.PI) / (schritt * f.gross);
  const p = f.phase;
  const nr = h.nr ?? 0;
  const kraft = Math.min(1, h.tempo / 1.2);
  const rennt = Math.max(0, Math.min(1, (h.tempo - 4) / 3));
  const s = Math.sin(p);
  const weit = (0.52 + rennt * 0.42) * kraft;
  const atem = h.ruhig ? 0 : Math.sin(h.uhr * 1.7 + nr * 1.9);
  // Blinzeln alle paar Sekunden, jeder in seinem Takt. Der Mund geht beim Reden auf und zu.
  const zu = h.ruhig ? 0 : Math.max(0, 1 - Math.abs(((h.uhr + nr * 1.37) % (3.1 + (nr % 4) * 0.6)) - 0.1) / 0.09);
  t.lid.rotation.x = -0.86 + Math.min(1, zu) * 1.4;
  t.mund.scale.y = h.redet && !h.ruhig ? 0.45 + Math.abs(Math.sin(h.uhr * 8.3) * Math.sin(h.uhr * 3.1 + 1)) * 0.95 : h.jubel ? 1.25 : 0.72;
  t.unterR.rotation.z = 0;
  if (h.sitzt) {
    for (const [S, v] of [['L', 1], ['R', -1]] as const) {
      t[`bein${S}`].rotation.set(-1.45, 0, v * 0.08);
      t[`wade${S}`].rotation.x = 1.4;
      t[`arm${S}`].rotation.set(-0.55, 0, v * 0.12);
      t[`unter${S}`].rotation.x = -0.75;
    }
    t.rumpf.rotation.set(0.02 + atem * 0.01, 0, 0);
    t.kopf.rotation.set(0, h.ruhig ? 0 : Math.sin(h.uhr * 0.6) * 0.4, 0);
    t.innen.position.y = 0;
    if (h.winkt || h.jubel) {
      t.armR.rotation.set(0, 0, -2.6);
      t.unterR.rotation.set(0, 0, h.ruhig ? 0 : Math.sin(h.uhr * 7) * 0.4);
      if (h.jubel) t.armL.rotation.set(0, 0, 2.6);
    }
    return;
  }
  if (h.luft !== undefined) {
    const steigt = h.luft > 0;
    t.beinL.rotation.x = -0.95;
    t.wadeL.rotation.x = 1.25;
    t.beinR.rotation.x = steigt ? 0.35 : -0.1;
    t.wadeR.rotation.x = 0.55;
    t.armL.rotation.set(-0.7, 0, 0.9);
    t.armR.rotation.set(-0.7, 0, -0.9);
    t.unterL.rotation.x = t.unterR.rotation.x = -0.6;
    t.rumpf.rotation.set(0.14, 0, 0);
    t.kopf.rotation.set(-0.1, 0, 0);
    t.innen.position.y = hoch;
    return;
  }
  for (const [seite, v] of [['L', 1], ['R', -1]] as const) {
    const q = s * v;
    // Das Knie beugt sich, während das Bein nach vorn schwingt, und streckt sich zum Aufsetzen.
    const beuge = Math.max(0, Math.cos(p) * v);
    t[`bein${seite}`].rotation.set(-q * weit, 0, 0);
    t[`wade${seite}`].rotation.x = kraft * (0.12 + beuge * (0.75 + rennt * 0.75));
    t[`arm${seite}`].rotation.set(q * weit * 0.95, 0, v * (0.13 + rennt * 0.08) + (1 - kraft) * v * atem * 0.02);
    t[`unter${seite}`].rotation.x = -0.22 - kraft * 0.25 - rennt * 1.05;
  }
  // Im Stehen verlagert man das Gewicht; die Füße bleiben, die Hüfte wandert.
  const wiege = h.ruhig ? 0 : (1 - kraft) * Math.sin(h.uhr * 0.55 + nr * 2.1);
  t.rumpf.rotation.set(kraft * 0.04 + rennt * 0.17, s * 0.13 * kraft + wiege * 0.06, wiege * 0.035);
  t.rumpf.scale.y = 1 + atem * 0.006;
  t.kopf.rotation.set(-rennt * 0.12 + atem * 0.015, -s * 0.1 * kraft + (1 - kraft) * Math.sin(h.uhr * 0.5 + nr * 2.3) * (h.ruhig || h.redet ? 0 : 0.28), -wiege * 0.05);
  t.innen.position.y = hoch - 0.004 + Math.abs(Math.cos(p)) * (0.03 + rennt * 0.05) * kraft - rennt * 0.03;
  if (h.redet && !h.ruhig) {
    // Wer redet, redet mit den Händen.
    t.armL.rotation.set(-0.45 + Math.sin(h.uhr * 2.3) * 0.18, 0, 0.25);
    t.unterL.rotation.x = -1.2 + Math.sin(h.uhr * 3.1) * 0.3;
    t.armR.rotation.set(-0.35 + Math.sin(h.uhr * 1.9 + 2) * 0.18, 0, -0.25);
    t.unterR.rotation.x = -1.1 + Math.sin(h.uhr * 2.7 + 1) * 0.3;
    t.kopf.rotation.x += Math.sin(h.uhr * 3.3) * 0.05;
  }
  if (h.schirm) {
    t.armR.rotation.set(-0.95, 0, -0.1);
    t.unterR.rotation.x = -1.15;
  }
  if (h.winkt && h.winkt > 0) {
    t.armR.rotation.set(0, 0, -2.5);
    t.unterR.rotation.set(0, 0, h.ruhig ? 0 : Math.sin(h.uhr * 7) * 0.4);
  }
  if (h.jubel) {
    t.armL.rotation.set(0, 0, 2.6 + atem * 0.1);
    t.armR.rotation.set(0, 0, -2.6 - atem * 0.1);
    if (!h.ruhig) t.innen.position.y += Math.abs(Math.sin(h.uhr * 5 + nr)) * 0.16;
  }
}

/** Jede Figur hat einen eigenen Umriss: Größe, Bauch, Beine, Kopf und Nase sind überzeichnet, nicht zufällig. */
export const LEUTE: Record<string, Aussehen> = {
  held: { haut: '#f2c49c', haar: '#f08a2c', oben: '#2f86d8', unten: '#3b4a6b', frisur: 'kurz', streifen: '#f7f0e2', rucksack: '#d9643a', schuh: '#c8453a', hut: 'kappe', hutfarbe: '#c8453a', sprossen: true, kopf: 1.1 },
  nachbarin: { haut: '#f2c49c', haar: '#a58fd6', oben: '#a8568a', unten: '#8a7a9a', frisur: 'dutt', art: 'kleid', brille: true, schuerze: '#f3e6d2', rund: 1.2, bein: 0.8, gross: 0.92, kopf: 1.14, nase: 1.25, breit: 1.08, wimpern: true, schuh: '#6b4a3a' },
  mechaniker: { haut: '#d8a27a', haar: '#d9702e', oben: '#cdb98f', unten: '#3f5f8a', frisur: 'stoppel', art: 'overall', bart: true, hut: 'kappe', hutfarbe: '#3f5f8a', rund: 1.62, bein: 0.82, gross: 1.12, nase: 1.6, breit: 1.12, schuh: '#4a3a30' },
  leo: { haut: '#e9b48c', haar: '#35b0a0', oben: '#4f9f6a', unten: '#8a6a48', frisur: 'locken', art: 'hoodie', gross: 0.86, kopf: 1.2, sprossen: true, nase: 0.8, schuh: '#3f6fa8' },
  paula: { haut: '#a9714a', haar: '#e8609a', oben: '#e8a52f', unten: '#2f6f73', frisur: 'zopf', art: 'jacke', hut: 'helm', hutfarbe: '#d9643a', bein: 1.14, rund: 0.92, wimpern: true, breit: 0.94, schuh: '#f3e3c3' },
  wilma: { haut: '#f2c49c', haar: '#e0523f', oben: '#6f9f5a', unten: '#e6d8c0', frisur: 'lang', art: 'kleid', hut: 'stroh', hutfarbe: '#ead9b0', schuerze: '#f7f0e2', rund: 1.42, bein: 0.92, breit: 1.12, wimpern: true, nase: 1.1, schuh: '#6b4a3a' },
  knut: { haut: '#d8a27a', haar: '#f2ede4', oben: '#2c3a5c', unten: '#3a3f4d', frisur: 'stoppel', art: 'jacke', bart: true, hut: 'kapitaen', rund: 1.4, gross: 1.16, nase: 1.9, breit: 1.06, bein: 0.94, schuh: '#2b2a2e' },
  mimi: { haut: '#8a5a3c', haar: '#4fc3d8', oben: '#e6b93c', unten: '#7a5a9a', frisur: 'zopf', art: 'overall', gross: 0.8, kopf: 1.22, schuh: '#d2504a', hut: 'helm', hutfarbe: '#e6b93c', nase: 0.75, wimpern: true },
  emil: { haut: '#e9b48c', haar: '#3f63c8', oben: '#d2504a', unten: '#f3e6d2', frisur: 'tolle', streifen: '#ffffff', bein: 1.24, rund: 0.88, gross: 0.98, breit: 0.92, nase: 1.3, schuh: '#2f3440' },
  ada: { haut: '#7a4e36', haar: '#7d4fb8', oben: '#3f6f9a', unten: '#33405e', frisur: 'locken', art: 'jacke', schaerpe: '#d8523c', brille: true, wimpern: true, bein: 1.08, gross: 1.04, nase: 1.1, schuh: '#2b2a2e' },
  pfiff: { haut: '#f0c9ac', haar: '#f2ede4', oben: '#f4f1e8', unten: '#7a6a5a', frisur: 'kranz', art: 'jacke', bart: 'schnauz', brille: true, bein: 1.04, rund: 0.96, gross: 1.02, kopf: 1.16, breit: 0.98, nase: 1.7, schuh: '#6b4a3a' },
};
const HAUT = ['#f2c49c', '#d8a27a', '#a9714a', '#7a4e36', '#f0c9ac'];
const HAAR = ['#3f63c8', '#d9702e', '#4f9f5a', '#e8609a', '#c9c2d6', '#7d4fb8', '#f0b93a'];
const OBEN = ['#c9694f', '#5f8fc0', '#7a9f5a', '#d9a441', '#9a6fa8', '#4f8f8a', '#d98aa0', '#8a7a68'];
const UNTEN = ['#46506b', '#6b5a48', '#3f5f5a', '#7a6a8a', '#8a8f98', '#594a5a'];
export function passant(nr: number): Aussehen {
  const w = <T,>(l: readonly T[], k: number) => l[(nr * k + Math.floor(nr / 3)) % l.length]!;
  const frisur = w(['kurz', 'lang', 'locken', 'dutt', 'tolle', 'zopf', 'kranz'] as const, 5);
  const frau = frisur === 'lang' || frisur === 'dutt' || frisur === 'zopf';
  return {
    haut: w(HAUT, 3), haar: w(HAAR, 5), oben: w(OBEN, 3), unten: w(UNTEN, 5), frisur,
    art: w(frau ? (['kleid', 'jacke', 'hoodie', 'kleid'] as const) : (['hoodie', 'shirt', 'jacke', 'overall', 'shirt'] as const), 2), gross: 0.86 + ((nr * 7) % 5) * 0.06,
    rund: [1, 1.35, 0.9, 1.1, 1.55][(nr * 3) % 5]!, bein: [1, 0.84, 1.16, 1.02][(nr * 5) % 4]!, nase: [1, 1.5, 0.8, 1.9, 1.2][(nr * 2) % 5]!, breit: [1, 1.1, 0.93][nr % 3]!, kopf: 1 + ((nr * 3) % 4) * 0.05,
    ...(frau ? { wimpern: true } : {}), ...(nr % 4 === 1 && frisur !== 'dutt' ? { hut: 'muetze' as const, hutfarbe: w(OBEN, 5) } : nr % 7 === 2 ? { hut: 'kappe' as const, hutfarbe: w(OBEN, 1) } : {}),
    ...(nr % 5 === 3 ? { rucksack: w(OBEN, 7) } : {}), ...(nr % 6 === 4 ? { brille: true } : {}), ...(!frau && nr % 3 === 0 ? { bart: nr % 2 ? true : ('schnauz' as const) } : {}), ...(nr % 5 === 0 ? { sprossen: true } : {}),
    schuh: w(['#d9d4c8', '#4a3a30', '#3f6fa8', '#c8453a'], 3),
  };
}

// --- Struppi ---

export type HundFigur = { gruppe: THREE.Group; bewegen: (tempo: number, uhr: number, dt: number, sitzt: boolean, froh: boolean, ruhig: boolean) => void };
export function struppiBauen(w: Werkstoffe): HundFigur {
  const [fell, hell, dunkel] = ['#c08f56', '#f6e8cf', '#7d5534'];
  const netz = (b: Bauer, eltern: THREE.Object3D, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(b.eins(), w.ding);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    eltern.add(m);
    return m;
  };
  const gruppe = new THREE.Group();
  const leib = new THREE.Group();
  leib.position.y = 0.42;
  gruppe.add(leib);
  const oben = new THREE.Vector3(0, -3, 0);
  // Rumpf aus einem Guss: tiefe Brust, schmale Taille.
  const k = B();
  k.rein(haut(18, 12, (u, v) => {
    const a = u * Math.PI * 2;
    const [r, y] = profil([[0, 0.02, 0.03], [0.08, 0.125, 0.015], [0.25, 0.15, 0], [0.5, 0.135, 0.01], [0.75, 0.17, -0.025], [0.93, 0.13, 0.02], [1, 0.03, 0.05]], v) as [number, number];
    return [Math.sin(a) * r * 0.95, y - Math.cos(a) * r, -0.36 + v * 0.72];
  }, true), fell, 'fell', [0, 0, 0], [0, 0, 0], [1, 1, 1], '#e6cda2');
  k.rein(haut(12, 5, (u, v) => { const a = (u - 0.5) * 2.3; const r = 0.162 - Math.abs(v - 0.5) * 0.05; return [Math.sin(a) * r * 0.97 + 0.02, 0.012 + Math.cos(a) * r, -0.24 + v * 0.3]; }, false), dunkel, 'fell');
  k.rein(schlauch([[0, -0.02, 0.22], [0, 0.09, 0.3], [0, 0.17, 0.33]], [0.13, 0.112, 0.09], 14), fell, 'fell');
  k.kugel(0.1, hell, 'fell', [0, 0.0, 0.29], [0.95, 1.15, 0.8]);
  // Ein heller Latz aus Zotteln.
  const zottel = (x: number, y: number, z: number, dx: number, dy: number, dz: number, f: string, r = 0.034) => k.rein(schlauch([[x, y, z], [x + dx * 0.5, y + dy * 0.5, z + dz * 0.5], [x + dx, y + dy, z + dz]], [r, r * 0.9, 0.003], 5, 0.7, oben), f, 'fell');
  for (let i = 0; i < 15; i++) zottel(((i * 7) % 15 - 7) * 0.0135, 0.05 - (i % 4) * 0.045, 0.335 - (i % 4) * 0.012, ((i * 7) % 15 - 7) * 0.003, -0.085, -0.012, i % 3 ? hell : '#efdcb8', 0.034);
  netz(k, leib, 0, 0, 0);

  const h = B();
  h.rein(new THREE.SphereGeometry(0.155, 22, 16), fell, 'fell', [0, 0.07, 0], [0, 0, 0], [1.05, 0.98, 1]);
  h.rein(haut(16, 8, (u, v) => { const a = u * Math.PI * 2; const [r, y] = profil([[0, 0.1, 0.03], [0.5, 0.082, 0.005], [0.85, 0.072, 0.0], [1, 0.02, 0.005]], v) as [number, number]; return [Math.sin(a) * r, y - Math.cos(a) * r * 0.8, 0.07 + v * 0.17]; }, true), hell, 'fell');
  for (const s of [-1, 1]) {
    h.kugel(0.058, hell, 'fell', [s * 0.036, -0.018, 0.195], [1, 0.82, 1.05]);
    h.rein(new THREE.SphereGeometry(0.05, 18, 12), '#fffef9', 'glatt', [s * 0.058, 0.115, 0.115]).rein(new THREE.SphereGeometry(0.024, 14, 8), '#2a1d16', 'glatt', [s * 0.054, 0.115, 0.154]).kugel(0.0075, '#ffffff', 'leuchte', [s * 0.054 + 0.01, 0.127, 0.175]);
    h.rein(new THREE.SphereGeometry(0.053, 16, 7, 0, 6.2832, 0, 1.2), s > 0 ? dunkel : fell, 'fell', [s * 0.058, 0.115, 0.115], [-0.35, 0, s * -0.25]);
    h.rein(schlauch([[s * 0.095, 0.17, 0.125], [s * 0.05, 0.187, 0.14]], [0.006, 0.013], 5), dunkel, 'fell');
  }
  h.kugel(0.075, dunkel, 'fell', [0.075, 0.115, 0.09], [1.1, 1.2, 0.8]).rein(new THREE.SphereGeometry(0.036, 14, 10), '#2a2026', 'lack', [0, 0.035, 0.248], [0, 0, 0], [1.25, 0.9, 0.9]);
  // Heraushängende Zunge, Schopf und Halsband mit Marke.
  h.rein(haut(6, 5, (u, v) => { const x = (u - 0.5) * 0.05 * (1 - v * v * 0.35); return [x, -0.062 - v * v * 0.06, 0.2 + v * 0.035]; }, false), '#ee7f92', 'glatt').rein(haut(6, 5, (u, v) => { const x = (0.5 - u) * 0.05 * (1 - v * v * 0.35); return [x, -0.066 - v * v * 0.06, 0.198 + v * 0.035]; }, false), '#d8687c', 'glatt');
  for (let i = 0; i < 7; i++) h.rein(schlauch([[(i - 3) * 0.018, 0.2, -0.01], [(i - 3) * 0.026, 0.243, 0.03], [(i - 3) * 0.034, 0.222, 0.085]], [0.02, 0.022, 0.002], 6, 0.8), i % 3 ? fell : dunkel, 'fell');
  h.rein(new THREE.TorusGeometry(0.115, 0.022, 8, 24), '#c8453a', 'stoff', [0, -0.065, -0.05], [1.15, 0, 0]).rein(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 16), '#e6b93c', 'lack', [0, -0.145, 0.055], [1.4, 0, 0]);
  const kopf = netz(h, leib, 0, 0.2, 0.36);
  const ohren = [-1, 1].map((s) => netz(B().rein(haut(12, 7, (u, v) => { const a = u * Math.PI * 2; const [br] = profil([[0, 0.028], [0.35, 0.056], [0.75, 0.066], [1, 0.012]], v) as [number]; return [Math.cos(a) * 0.016 + s * v * v * 0.02, 0.01 - v * 0.19, Math.sin(a) * br]; }, true), dunkel, 'fell'), kopf, s * 0.14, 0.17, 0.0));
  const schwanz = netz(B().rein(schlauch([[0, 0, 0], [0, 0.09, 0.02], [0, 0.18, 0.0], [0, 0.26, -0.06], [0, 0.29, -0.13]], [0.034, 0.042, 0.05, 0.045, 0.004], 9), fell, 'fell').rein(schlauch([[0, 0.2, -0.012], [0, 0.265, -0.065], [0, 0.295, -0.14]], [0.05, 0.05, 0.004], 9), hell, 'fell'), leib, 0, 0.07, -0.33);
  const beine = [[-0.085, 0.22], [0.085, 0.22], [-0.09, -0.23], [0.09, -0.23]].map(([x, z], i) => netz(B()
    .rein(schlauch(i < 2 ? [[0, 0.08, 0], [0, -0.02, 0.005], [0, -0.16, 0.002], [0, -0.3, 0], [0, -0.35, 0.008]] : [[0, 0.09, 0.02], [0, -0.02, 0.03], [0, -0.14, -0.015], [0, -0.22, -0.03], [0, -0.35, 0.0]], i < 2 ? [0.05, 0.066, 0.046, 0.042, 0.045] : [0.06, 0.088, 0.055, 0.038, 0.044], 11), fell, 'fell')
    .rein(new THREE.SphereGeometry(0.056, 14, 9), hell, 'fell', [0, -0.375, 0.022], [0, 0, 0], [0.95, 0.72, 1.25]).kugel(0.022, hell, 'fell', [-0.026, -0.383, 0.077]).kugel(0.022, hell, 'fell', [0, -0.383, 0.084]).kugel(0.022, hell, 'fell', [0.026, -0.383, 0.077]), leib, x!, 0, z!));
  let phase = 0;
  return {
    gruppe,
    bewegen: (tempo, uhr, dt, sitzt, froh, ruhig) => {
      phase += tempo * dt * 3.4;
      const a = Math.min(1, tempo / 1.5) * (0.5 + Math.min(1, tempo / 7) * 0.4);
      beine.forEach((b, i) => { b.rotation.x = sitzt ? (i > 1 ? -1.35 : 0.42) : Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
      leib.position.y = sitzt ? 0.37 : 0.42 + Math.abs(Math.sin(phase)) * 0.05 * a;
      leib.rotation.x = sitzt ? -0.42 : 0;
      kopf.rotation.set(sitzt ? 0.35 : 0, ruhig ? 0 : Math.sin(uhr * 0.7) * 0.2 * (tempo < 0.3 ? 1 : 0), ruhig ? 0 : Math.sin(uhr * 0.45) * 0.12);
      for (const [i, o] of ohren.entries()) o.rotation.set(tempo * 0.09, 0, (i ? 1 : -1) * (0.3 + Math.abs(Math.sin(phase)) * 0.25 * a));
      // Wedeln: gut ein Schlag je Sekunde, bei Freude weiter ausgeholt.
      schwanz.rotation.set(-0.7, 0, ruhig ? 0.2 : Math.sin(uhr * (froh ? 9 : 5)) * (froh ? 0.75 : 0.3));
    },
  };
}
