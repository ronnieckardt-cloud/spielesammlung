/**
 * Bildhauerei: Körper als Abstandsfeld, daraus ein feines Netz — rein, ohne three.js.
 *
 * Ein Abstandsfeld sagt für jeden Punkt, wie weit es zur Oberfläche ist (innen negativ). Zwei Felder lassen sich **weich**
 * verschmelzen: Nase und Wange, Ärmel und Schulter gehen ineinander über, statt aneinanderzustoßen. Genau das können Kugeln
 * und Röhren nicht, und daran erkennt man eine Gliederpuppe.
 */
export type Feld = (x: number, y: number, z: number) => number;
export type Netz = { ort: Float32Array; normale: Float32Array; index: Uint32Array };

export const klemm = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const sanft = (a: number, b: number, v: number) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Weiche Vereinigung: `k` ist die Breite der Naht in Metern. */
export const weich = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - (h * h) / (4 * k) : Math.min(a, b); };
/** Weich ausschneiden. */
export const ohne = (a: number, b: number, k: number) => -weich(-a, b, k);
export const ei = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const [a, b, c] = [x / rx, y / ry, z / rz];
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const [d, e, f] = [a / rx, b / ry, c / rz];
  return (k0 * (k0 - 1)) / (Math.sqrt(d * d + e * e + f * f) || 1e-9);
};
export const kapsel = (x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, ra: number, rb = ra) => {
  const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, x - ax, y - ay, z - az];
  const t = klemm((ux * vx + uy * vy + uz * vz) / (ux * ux + uy * uy + uz * uz));
  return Math.hypot(vx - ux * t, vy - uy * t, vz - uz * t) - (ra + (rb - ra) * t);
};
/** Kasten mit runden Kanten. */
export const kiste = (x: number, y: number, z: number, bx: number, by: number, bz: number, r: number) => {
  const [a, b, c] = [Math.abs(x) - bx + r, Math.abs(y) - by + r, Math.abs(z) - bz + r];
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c)) - r;
};
const wurf = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function rauschen(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let [u, v, w] = [x - i, y - j, z - k];
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = wurf(i, j, k) * (1 - u) + wurf(i + 1, j, k) * u; const b = wurf(i, j + 1, k) * (1 - u) + wurf(i + 1, j + 1, k) * u;
  const c = wurf(i, j, k + 1) * (1 - u) + wurf(i + 1, j, k + 1) * u; const d = wurf(i, j + 1, k + 1) * (1 - u) + wurf(i + 1, j + 1, k + 1) * u;
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
}
/** Kurve aus Stützstellen als Nachschlagetafel: viel schneller als jedes Mal zu rechnen. */
export function kurve(p: readonly (readonly number[])[]): (s: number, spalte: number) => number {
  const [von, bis, n, m] = [p[0]![0]!, p.at(-1)![0]!, 220, p[0]!.length - 1];
  const t = new Float32Array((n + 2) * m);
  for (let i = 0; i <= n + 1; i++) {
    const s = von + ((bis - von) * Math.min(i, n)) / n;
    let a = 0;
    while (a < p.length - 2 && p[a + 1]![0]! < s) a++;
    const [q0, q1, q2, q3] = [p[Math.max(0, a - 1)]!, p[a]!, p[a + 1]!, p[Math.min(p.length - 1, a + 2)]!];
    const h = q2[0]! - q1[0]!; const u = klemm((s - q1[0]!) / h);
    for (let c = 0; c < m; c++) {
      const [d1, d2] = [q2[0]! - q0[0]! ? ((q2[c + 1]! - q0[c + 1]!) / (q2[0]! - q0[0]!)) * h : 0, q3[0]! - q1[0]! ? ((q3[c + 1]! - q1[c + 1]!) / (q3[0]! - q1[0]!)) * h : 0];
      t[i * m + c] = q1[c + 1]! * (2 * u ** 3 - 3 * u * u + 1) + d1 * (u ** 3 - 2 * u * u + u) + q2[c + 1]! * (3 * u * u - 2 * u ** 3) + d2 * (u ** 3 - u * u);
    }
  }
  return (s, c) => { const f = klemm((s - von) / (bis - von)) * n; const i = f | 0; const w = f - i; return t[i * m + c]! * (1 - w) + t[(i + 1) * m + c]! * w; };
}

/**
 * Oberflächennetz eines Feldes. Erst grobe Würfel, und nur wo die Oberfläche hindurchgehen kann, fein: So kostet ein
 * Kopf mit zwei Millimetern Auflösung Sekundenbruchteile statt Sekunden.
 */
export function vernetzen(f: Feld, von: readonly [number, number, number], bis: readonly [number, number, number], h: number): Netz {
  const W = 4;
  const [bx, by, bz] = [0, 1, 2].map((i) => Math.ceil((bis[i]! - von[i]!) / h / W)) as [number, number, number];
  const [nx, ny, nz] = [bx * W + 1, by * W + 1, bz * W + 1];
  const feld = new Float32Array(nx * ny * nz).fill(NaN);
  const zelle = new Int32Array(nx * ny * nz).fill(-1);
  const da = new Uint8Array(bx * by * bz);
  const [x0, y0, z0] = von;
  const reich = h * W * 0.5 * 1.7321 * 1.45;
  const S = nx;
  const T = nx * ny;
  for (let c = 0; c < bz; c++) for (let b = 0; b < by; b++) for (let a = 0; a < bx; a++) {
    if (Math.abs(f(x0 + (a + 0.5) * W * h, y0 + (b + 0.5) * W * h, z0 + (c + 0.5) * W * h)) > reich) continue;
    da[a + bx * (b + by * c)] = 1;
    for (let k = 0; k <= W; k++) for (let j = 0; j <= W; j++) for (let i = 0; i <= W; i++) { const [p, q, r] = [a * W + i, b * W + j, c * W + k]; const n = p + S * q + T * r; if (Number.isNaN(feld[n]!)) feld[n] = f(x0 + p * h, y0 + q * h, z0 + r * h); }
  }
  const ort: number[] = [];
  const index: number[] = [];
  const e = new Float64Array(8);
  const KANTEN = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  const jeZelle = (tun: (p: number, q: number, r: number, n: number) => void) => { for (let c = 0; c < bz; c++) for (let b = 0; b < by; b++) for (let a = 0; a < bx; a++) if (da[a + bx * (b + by * c)]) for (let k = 0; k < W; k++) for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const [p, q, r] = [a * W + i, b * W + j, c * W + k]; tun(p, q, r, p + S * q + T * r); } };
  jeZelle((p, q, r, n) => {
    let maske = 0;
    for (let i = 0; i < 8; i++) { e[i] = feld[n + (i & 1) + (i & 2 ? S : 0) + (i & 4 ? T : 0)]!; if (e[i]! < 0) maske |= 1 << i; }
    if (maske === 0 || maske === 255) return;
    let [sx, sy, sz, m] = [0, 0, 0, 0];
    for (let i = 0; i < 24; i += 2) { const [u, v] = [KANTEN[i]!, KANTEN[i + 1]!]; const [a, b] = [e[u]!, e[v]!]; if (a < 0 === b < 0) continue; const t = a / (a - b); sx += (u & 1) + ((v & 1) - (u & 1)) * t; sy += ((u >> 1) & 1) + (((v >> 1) & 1) - ((u >> 1) & 1)) * t; sz += (u >> 2) + ((v >> 2) - (u >> 2)) * t; m++; }
    zelle[n] = ort.length / 3;
    ort.push(x0 + (p + sx / m) * h, y0 + (q + sy / m) * h, z0 + (r + sz / m) * h);
  });
  jeZelle((p, q, r, n) => {
    const innen = feld[n]! < 0;
    const viereck = (a: number, b: number, c: number, d: number, um: boolean) => { const [i, j, k, l] = [zelle[a]!, zelle[b]!, zelle[c]!, zelle[d]!]; if (i < 0 || j < 0 || k < 0 || l < 0) return; if (um) index.push(i, j, k, i, k, l); else index.push(i, k, j, i, l, k); };
    if (q > 0 && r > 0 && innen !== feld[n + 1]! < 0) viereck(n - S - T, n - T, n, n - S, innen);
    if (p > 0 && r > 0 && innen !== feld[n + S]! < 0) viereck(n - 1 - T, n - 1, n, n - T, innen);
    if (p > 0 && q > 0 && innen !== feld[n + T]! < 0) viereck(n - 1 - S, n - S, n, n - 1, innen);
  });
  // Auf die wahre Oberfläche ziehen; die Steigung des Feldes ist zugleich die Normale.
  const o = Float32Array.from(ort);
  const nor = new Float32Array(o.length);
  const d = h * 0.6;
  for (let i = 0; i < o.length; i += 3) {
    const [x, y, z] = [o[i]!, o[i + 1]!, o[i + 2]!];
    const [a, b, c, g] = [f(x + d, y - d, z - d), f(x - d, y - d, z + d), f(x - d, y + d, z - d), f(x + d, y + d, z + d)];
    const [gx, gy, gz] = [a - b - c + g, -a - b + c + g, -a + b - c + g];
    const l = Math.hypot(gx, gy, gz) || 1;
    const w = klemm(((a + b + c + g) / 4) / Math.max(0.35, l / (4 * d)), -h * 0.6, h * 0.6) * 0.85;
    o[i] = x - (gx / l) * w; o[i + 1] = y - (gy / l) * w; o[i + 2] = z - (gz / l) * w;
    nor[i] = gx / l; nor[i + 1] = gy / l; nor[i + 2] = gz / l;
  }
  return { ort: o, normale: nor, index: Uint32Array.from(index) };
}
