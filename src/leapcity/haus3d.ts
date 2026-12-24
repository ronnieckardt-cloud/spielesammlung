import * as THREE from 'three';
import { HAEUSER, richtung, welt, type Art, type Ebene, type Haus } from './stadt';
import { KARTENUV } from './boden3d';
import { einbauen, mitSonne, type Uni } from './stoffe3d';

/**
 * Weimars Häuser: Körper und Oberfläche. Wände und Dächer entstehen aus denselben Ebenen, über die Flo läuft. Putz, Fachwerk,
 * Fenster mit Zimmern dahinter, Läden und Ziegel zeichnet der Shader, in Metern gerechnet und ohne Bilddatei.
 */
const ARTNR: Record<Art, number> = { putz: 0, fachwerk: 1, klassik: 2, quader: 3, kirche: 4, bauhaus: 5, turm: 6, villa: 7, bruecke: 8, schuppen: 9, platte: 10, orangerie: 11, halle: 12 };
/** Welcher Teil des Hauses: Wand vorn, links, hinten, rechts · Ziegel · Flachdach · Werkstein · Holz · Zink · Firstziegel. */
const T = { ziegel: 4, flach: 5, stein: 6, holz: 7, zink: 8, first: 9 } as const;
type P2 = [number, number];
type P3 = [number, number, number];

class Netz {
  p: number[] = []; n: number[] = []; i: number[] = []; l: number[] = []; idx: number[] = [];
  /** Ein ebenes Vieleck ohne Einbuchtung. */
  flaeche(e: P3[], n: P3, info: readonly number[], lage: (readonly [number, number, number, number])[]) {
    const a = this.p.length / 3;
    e.forEach((q, k) => { this.p.push(...q); this.n.push(...n); this.i.push(...info); this.l.push(...lage[k]!); });
    // Zeigt es zur falschen Seite, wird es umgedreht.
    const [u, v] = [[e[1]![0] - e[0]![0], e[1]![1] - e[0]![1], e[1]![2] - e[0]![2]], [e[e.length - 1]![0] - e[0]![0], e[e.length - 1]![1] - e[0]![1], e[e.length - 1]![2] - e[0]![2]]] as [P3, P3];
    const w = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    for (let k = 1; k < e.length - 1; k++) this.idx.push(a, ...(w > 0 ? [a + k, a + k + 1] : [a + k + 1, a + k]));
  }
  fertig() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('info', new THREE.Float32BufferAttribute(this.i, 4)); g.setAttribute('lage', new THREE.Float32BufferAttribute(this.l, 4));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}
const hoehe = (e: readonly Ebene[], h: number, lx: number, lz: number) => { let y = Infinity; for (const [a, p, q] of e) y = Math.min(y, a + p * lx + q * lz); return y === Infinity ? h : y; };
/** Schneidet ein Vieleck an einer Geraden: Behalten wird, wo `a + p·x + q·z ≤ 0`. */
function schneiden(v: P2[], a: number, p: number, q: number): P2[] {
  const erg: P2[] = [];
  for (let i = 0; i < v.length; i++) {
    const [s, e] = [v[i]!, v[(i + 1) % v.length]!];
    const [ds, de] = [a + p * s[0] + q * s[1], a + p * e[0] + q * e[1]];
    if (ds <= 1e-6) erg.push(s);
    if ((ds < -1e-6 && de > 1e-6) || (ds > 1e-6 && de < -1e-6)) { const t = ds / (ds - de); erg.push([s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t]); }
  }
  return erg;
}

function hausBauen(N: Netz, h: Haus) {
  const [B, Q] = [h.b / 2, h.t / 2];
  const info = [ARTNR[h.art] + (h.laden ? 20 : 0) + h.ziegel * 40, h.ton, h.nr, h.h - h.y0];
  const allein = h.art === 'villa' || h.art === 'schuppen' || !!h.name;
  const w = (lx: number, y: number, lz: number): P3 => { const [x, z] = welt(h, lx, lz); return [x, y, z]; };
  const nv = (nx: number, ny: number, nz: number): P3 => { const [x, z] = richtung(h, nx, nz); return [x, ny, z]; };
  /** Ein Balken oder Gesims: alle sechs Seiten, in Hausmaßen. */
  const quader = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, teil: number, unten = true) => {
    const f = (e: P3[], n: P3, u: number) => N.flaeche(e.map((q) => w(q[0], q[1], q[2])), nv(...n), info, e.map((q) => [u ? q[2] : q[0], q[1] - h.y0 + (n[1] ? q[2] : 0), h.b, teil] as const));
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], 0); f([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], 0);
    f([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], 1); f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], 1);
    f([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], 0); if (unten) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], 0);
  };
  if (h.art === 'bruecke') { brueckeBauen(h, quader, N, w, nv, info); return; }

  // --- Wände: unten gerade, oben folgen sie dem Dach ---
  const seiten: [number, (t: number) => P2, number, P3][] = [[0, (t) => [t, Q], B, [0, 0, 1]], [1, (t) => [-B, t], Q, [-1, 0, 0]], [2, (t) => [-t, -Q], B, [0, 0, -1]], [3, (t) => [B, -t], Q, [1, 0, 0]]];
  for (const [nr, ort, halb, n] of seiten) {
    const y = (t: number) => { const [x, z] = ort(t); return hoehe(h.ebenen, h.h, x, z); };
    const knick = [-halb, halb];
    for (let i = 0; i < h.ebenen.length; i++) for (let j = i + 1; j < h.ebenen.length; j++) {
      const [a, b] = [h.ebenen[i]!, h.ebenen[j]!];
      const [o, r] = [ort(0), ort(1)];
      const g = (e: Ebene, q: P2) => e[0] + e[1] * q[0] + e[2] * q[1];
      const [d0, d1] = [g(a, o) - g(b, o), g(a, r) - g(b, r)];
      const t = d0 / (d0 - d1);
      if (Number.isFinite(t) && Math.abs(t) < halb - 0.01 && Math.abs(g(a, ort(t)) - y(t)) < 0.001) knick.push(t);
    }
    const k = [...new Set(knick.map((t) => Math.round(t * 1000) / 1000))].sort((a, b) => b - a);
    const unten = h.y0 - 1.2;
    const e: [number, number][] = [[-halb, unten], [halb, unten], ...k.map((t) => [t, y(t)] as [number, number])];
    N.flaeche(e.map(([t, yy]) => { const [x, z] = ort(t); return w(x, yy, z); }), nv(...n), info, e.map(([t, yy]) => [t + halb, yy - h.y0, halb * 2, nr] as const));
  }

  // --- Dach: jede Fläche aus dem Grundriss geschnitten ---
  if (h.art === 'platte') balkoneBauen(h, quader);
  if (h.ebenen.length === 0) {
    N.flaeche([[-B, -Q], [B, -Q], [B, Q], [-B, Q]].map(([x, z]) => w(x!, h.h, z!)), [0, 1, 0], info, [[-B, -Q], [B, -Q], [B, Q], [-B, Q]].map(([x, z]) => [x!, z!, h.b, T.flach] as const));
    for (const s of [-1, 1]) { quader(-B - 0.06, B + 0.06, h.h - 0.3, h.h + 0.16, s * Q - 0.14, s * Q + 0.14, T.stein); quader(s * B - 0.14, s * B + 0.14, h.h - 0.3, h.h + 0.16, -Q, Q, T.stein); }
    return;
  }
  const [ux, uz] = h.art === 'turm' && h.dach !== 'spitz' ? [0.3, 0.3] : allein ? [0.48, 0.48] : h.dach === 'giebel' ? [0.08, 0.34] : [0.08, 0.46];
  const [X, Z] = [B + ux, Q + uz];
  h.ebenen.forEach((e, i) => {
    let v: P2[] = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    h.ebenen.forEach((f, j) => { if (i !== j) v = schneiden(v, e[0] - f[0] + (i > j && e[0] === f[0] && e[1] === f[1] && e[2] === f[2] ? 1 : 0), e[1] - f[1], e[2] - f[2]); });
    if (v.length < 3) return;
    const st = Math.hypot(e[1], e[2]);
    const [gx, gz] = st > 1e-6 ? [e[1] / st, e[2] / st] : [1, 0];
    const lang = Math.hypot(1, st);
    const y = (q: P2) => e[0] + e[1] * q[0] + e[2] * q[1];
    const lage = v.map((q) => [-q[0] * gz + q[1] * gx, (q[0] * gx + q[1] * gz) * lang, h.b, st < 0.01 ? T.flach : T.ziegel] as const);
    N.flaeche(v.map((q) => w(q[0], y(q), q[1])), nv(-e[1] / lang, 1 / lang, -e[2] / lang), info, lage);
    // Untersicht und Stirnbrett: Das Dach hat eine Dicke.
    N.flaeche(v.map((q) => w(q[0], y(q) - 0.17, q[1])), nv(e[1] / lang, -1 / lang, e[2] / lang), info, v.map((q) => [q[0], q[1], h.b, T.holz] as const));
    v.forEach((a, k) => {
      const b = v[(k + 1) % v.length]!;
      const g = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (g < 0.02) return;
      const aussen = [[-X, 0], [X, 0], [-Z, 1], [Z, 1]].find(([m, q]) => Math.abs(a[q!]! - m!) < 1e-4 && Math.abs(b[q!]! - m!) < 1e-4);
      const [ya, yb] = [y(a), y(b)];
      if (aussen) {
        const nn: P3 = aussen[1] === 0 ? [Math.sign(aussen[0]!), 0, 0] : [0, 0, Math.sign(aussen[0]!)];
        N.flaeche([w(a[0], ya - 0.18, a[1]), w(b[0], yb - 0.18, b[1]), w(b[0], yb + 0.02, b[1]), w(a[0], ya + 0.02, a[1])], nv(...nn), info, [[0, 0, h.b, T.holz], [g, 0, h.b, T.holz], [g, 0.2, h.b, T.holz], [0, 0.2, h.b, T.holz]]);
        // Waagerechte Kante unten: Hier läuft die Regenrinne.
        if (Math.abs(ya - yb) < 0.01 && st > 0.2 && (e[1] * nn[0] + e[2] * nn[2]) < 0) {
          const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])]; const [z0, z1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
          quader(x0 + Math.min(0, nn[0]) * 0.14, x1 + Math.max(0, nn[0]) * 0.14, ya - 0.15, ya - 0.02, z0 + Math.min(0, nn[2]) * 0.14, z1 + Math.max(0, nn[2]) * 0.14, T.zink);
          if (h.art !== 'schuppen' && nn[2] !== 0) { const px = (h.nr % 2 ? 1 : -1) * (B - 0.16); quader(px - 0.05, px + 0.05, h.y0, h.h - 0.1, nn[2] * (Q + 0.06) - 0.05, nn[2] * (Q + 0.06) + 0.05, T.zink, false); }
        }
      } else {
        // Grate und Firste bekommen ihre eigene Reihe Hohlziegel.
        const j = h.ebenen.findIndex((f, m) => m > i && Math.abs(f[0] + f[1] * a[0] + f[2] * a[1] - ya) < 1e-3 && Math.abs(f[0] + f[1] * b[0] + f[2] * b[1] - yb) < 1e-3);
        if (j < 0) return;
        const [qx, qz] = [-(b[1] - a[1]) / g, (b[0] - a[0]) / g];
        const breit = 0.15;
        for (const s of [-1, 1]) {
          const u = (q: P2, yy: number): P3 => { const r: P2 = [q[0] + qx * breit * s, q[1] + qz * breit * s]; return w(r[0], Math.min(yy, hoehe(h.ebenen, h.h, r[0], r[1])) + 0.02, r[1]); };
          const ny = 0.7;
          N.flaeche([w(a[0], ya + 0.1, a[1]), w(b[0], yb + 0.1, b[1]), u(b, yb), u(a, ya)], nv(qx * s * 0.7, ny, qz * s * 0.7), info, [[0, 0, h.b, T.first], [g, 0, h.b, T.first], [g, breit, h.b, T.first], [0, breit, h.b, T.first]]);
        }
      }
    });
  });

  // --- Werkstein: Sockel, Gurt, Traufgesims ---
  if (h.art === 'schuppen') return;
  const rund = allein ? [1, -1] : [1];
  const eben = h.dach !== 'giebel';
  for (const s of rund) {
    const z = (d: number) => [Math.min(s * Q, s * (Q + d)), Math.max(s * Q, s * (Q + d))] as const;
    if (h.art !== 'bauhaus' && eben) { quader(-B, B, h.h - 0.5, h.h - 0.24, ...z(0.14), T.stein); quader(-B, B, h.h - 0.24, h.h - 0.02, ...z(0.3), T.stein); }
    if (!h.laden || s < 0) quader(-B, B, h.y0 - 1.2, h.y0 + 0.55, ...z(0.07), T.stein);
    if (h.art === 'klassik' || h.art === 'villa' || (h.art === 'putz' && h.nr % 3 === 0)) { const eg = egHoehe(h); if (h.h - h.y0 > eg + 2) quader(-B, B, h.y0 + eg - 0.12, h.y0 + eg + 0.1, ...z(0.11), T.stein); }
  }
  if (allein) for (const s of [1, -1]) {
    const x = (d: number) => [Math.min(s * B, s * (B + d)), Math.max(s * B, s * (B + d))] as const;
    if (h.art !== 'bauhaus' && (h.dach !== 'sattel' && h.dach !== 'pult')) quader(...x(0.3), h.h - 0.24, h.h - 0.02, -Q, Q, T.stein);
    quader(...x(0.07), h.y0 - 1.2, h.y0 + 0.55, -Q, Q, T.stein);
  }
}
/** Balkone in senkrechten Reihen: Bodenplatte und Brüstung. Der Lange Jakob hat dazu eine Klinke aus Lisenen über die ganze Höhe. */
function balkoneBauen(h: Haus, quader: Quader) {
  const [B, Q] = [h.b / 2, h.t / 2];
  const achsen = Math.max(1, Math.floor(h.b / 3));
  const ax = h.b / achsen;
  const n = Math.max(1, Math.floor((h.h - h.y0 - 2.8) / 2.8 + 0.45));
  const og = (h.h - h.y0 - 2.8) / n;
  if (h.b < 15) return;
  const jakob = h.name === 'Langer Jakob';
  for (let a = 0; a < achsen; a++) {
    if (jakob ? a % 4 !== 1 && a % 4 !== 2 : a % 6 !== 1 && a % 6 !== 4) continue;
    const x = -B + (a + 0.5) * ax;
    for (let s = 1; s <= n; s++) for (const v of jakob ? [1, -1] : [1]) {
      const y = h.y0 + 2.8 + (s - 1) * og;
      const [z0, z1] = v > 0 ? [Q, Q + 1.15] : [-Q - 1.15, -Q];
      quader(x - ax * 0.46, x + ax * 0.46, y - 0.12, y + 0.04, z0, z1, T.flach);
      const [f0, f1] = v > 0 ? [Q + 1.05, Q + 1.15] : [-Q - 1.15, -Q - 1.05];
      quader(x - ax * 0.46, x + ax * 0.46, y + 0.1, y + 1, f0, f1, T.stein);
      for (const u of [-1, 1]) quader(x + u * ax * 0.46 - 0.04, x + u * ax * 0.46 + 0.04, y + 0.1, y + 1, z0, z1, T.stein);
    }
  }
}
/** Höhe des Erdgeschosses; dieselbe Zahl steht im Shader. */
const egHoehe = (h: Haus) => (h.laden ? 3.7 : h.art === 'klassik' ? 4 : h.art === 'villa' ? 4.1 : 3.2);

type Quader = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, teil: number, unten?: boolean) => void;
/** Steinerne Bogenbrücke: gemauerte Bögen, Fahrbahn, Brüstung. */
function brueckeBauen(h: Haus, quader: Quader, N: Netz, w: (x: number, y: number, z: number) => P3, nv: (x: number, y: number, z: number) => P3, info: number[]) {
  const [B, Q] = [h.b / 2, h.t / 2];
  const boegen = h.name === 'Naturbrücke' ? 1 : 3;
  const weit = (h.b - 5) / boegen;
  const [fuss, scheitel] = [h.y0 - 1.5, h.h - 1];
  const n = 14;
  for (let i = 0; i < boegen; i++) {
    const mx = -B + 2.5 + weit * (i + 0.5);
    const r = weit / 2 - 0.9;
    const punkt = (k: number): P2 => { const a = Math.PI * (k / n); return [mx - Math.cos(a) * r, fuss + (scheitel - fuss) * Math.sin(a) ** 0.8]; };
    for (let k = 0; k < n; k++) {
      const [a, b] = [punkt(k), punkt(k + 1)];
      for (const s of [-1, 1]) N.flaeche([w(a[0], a[1], s * Q), w(b[0], b[1], s * Q), w(b[0], h.h, s * Q), w(a[0], h.h, s * Q)], nv(0, 0, s), info, [[a[0] + B, a[1] - h.y0, h.b, 0], [b[0] + B, b[1] - h.y0, h.b, 0], [b[0] + B, h.h - h.y0, h.b, 0], [a[0] + B, h.h - h.y0, h.b, 0]]);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      N.flaeche([w(a[0], a[1], -Q), w(b[0], b[1], -Q), w(b[0], b[1], Q), w(a[0], a[1], Q)], nv((b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0), info, [[0, k * 0.8, h.b, 0], [0, k * 0.8 + 0.8, h.b, 0], [h.t, k * 0.8 + 0.8, h.b, 0], [h.t, k * 0.8, h.b, 0]]);
    }
  }
  // Pfeiler und Widerlager
  for (let i = 0; i <= boegen; i++) { const x = -B + 2.5 + weit * i; const [x0, x1] = [i === 0 ? -B : x - 0.9, i === boegen ? B : x + 0.9]; for (const s of [-1, 1]) N.flaeche([w(x0, fuss, s * Q), w(x1, fuss, s * Q), w(x1, h.h, s * Q), w(x0, h.h, s * Q)], nv(0, 0, s), info, [[x0 + B, fuss - h.y0, h.b, 0], [x1 + B, fuss - h.y0, h.b, 0], [x1 + B, h.h - h.y0, h.b, 0], [x0 + B, h.h - h.y0, h.b, 0]]); if (i && i < boegen) quader(x - 1, x + 1, fuss, h.y0 + 2.4, -Q - 0.6, Q + 0.6, T.stein); }
  N.flaeche([w(-B, h.h, -Q), w(B, h.h, -Q), w(B, h.h, Q), w(-B, h.h, Q)], [0, 1, 0], info, [[-B, -Q, h.b, T.flach], [B, -Q, h.b, T.flach], [B, Q, h.b, T.flach], [-B, Q, h.b, T.flach]]);
  const hoch = h.name === 'Naturbrücke' ? 0.16 : 0.34;
  for (const s of [-1, 1]) quader(-B, B, h.h - 0.32, h.h + hoch, s * Q - 0.16, s * Q + 0.2, T.stein);
}

/** Aufschriften für Läden und Wahrzeichen: ein Bild mit 64 Zeilen Text. */
export const LADENNAMEN = ['Bäckerei Rose', 'Buchhandlung', 'Hofapotheke', 'Ginkgo-Laden', 'Eiscafé', 'Blumen', 'Klavierbau', 'Zwiebel & Co', 'Antiquariat', 'Schuhmacher', 'Weinstube', 'Café Lotte', 'Goldschmied', 'Hüte & Kappen', 'Kaffeerösterei', 'Fahrrad-Werk', 'Feinkost', 'Papier & Feder', 'Friseur', 'Spielzeug', 'Uhrmacherei', 'Teestube', 'Schallplatten', 'Zum Schwan', 'Konditorei', 'Bilderrahmen', 'Naturkost', 'Töpferei', 'Optiker', 'Stoffe & Garn', 'Käseladen', 'Zauberlehrling'];
const GROSS = ['RATHAUS', 'HOTEL ELEFANT', 'NATIONALTHEATER', 'BIBLIOTHEK', 'bauhaus museum', 'MUSIKHOCHSCHULE', 'NEUES MUSEUM', 'WEIMARHALLE', 'KASSETURM', 'SPRUNGBRETT', 'ROSTBRATWURST', 'EISCAFÉ', 'GOETHES WOHNHAUS', 'SCHILLERS HAUS', 'WITTUMSPALAIS', 'BAUHAUS-UNIVERSITÄT', 'POLIZEI', 'HAUPTBAHNHOF', 'ATRIUM', 'SCHWANSEEBAD', 'KAUFHALLE', 'LANGER JAKOB', 'ORANGERIE', 'FADENWERK'];
export const schildZeile = (name: string) => 32 + GROSS.indexOf(name);
export function schilderBild(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...LADENNAMEN, ...GROSS].forEach((t, i) => {
    const [x, y] = [(i % 4) * 512 + 256, Math.floor(i / 4) * 64 + 34];
    g.font = i < 32 ? `${['600', 'italic 600', '700'][i % 3]} 46px ${['Georgia, serif', '"Times New Roman", serif', '"Trebuchet MS", system-ui, sans-serif'][i % 3]}` : t === 'bauhaus museum' ? '700 46px "Century Gothic", "Trebuchet MS", system-ui, sans-serif' : '700 44px Georgia, "Times New Roman", serif';
    g.fillText(t, x, y, 490);
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  return t;
}

/** `info` = Art, Farbton, Hausnummer, Wandhöhe; `lage` = Meter entlang, Meter hoch, Breite der Wand, Teil. */
export function hausStoff(u: Uni, schilder: THREE.Texture, licht: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.3 });
  einbauen(m, { ...u, uSchild: { value: schilder }, uLa: { value: licht } } as Uni, 'attribute vec4 info; attribute vec4 lage; varying vec4 vInfo; varying vec4 vLage;', 'vInfo = info; vLage = lage;', /* glsl */ `
varying vec4 vInfo; varying vec4 vLage; uniform sampler2D uSchild, uLa; uniform vec3 uSonne;
vec3 putz(float t){ return t < .5 ? vec3(.74,.55,.27) : t < 1.5 ? vec3(.78,.7,.53) : t < 2.5 ? vec3(.7,.47,.38) : t < 3.5 ? vec3(.5,.57,.42) : t < 4.5 ? vec3(.63,.62,.58) : t < 5.5 ? vec3(.66,.38,.26) : t < 6.5 ? vec3(.66,.56,.41) : vec3(.8,.78,.71); }
// Nie durch fast null teilen, und nie das Vorzeichen verlieren.
float sicher(float v){ return v < 0. ? min(v, -1e-3) : max(v, 1e-3); }
float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float bogen(vec2 p, float w, float h){ p.y -= h - w; return p.y > 0. ? length(p) - w : max(abs(p.x) - w, -p.y - (h - w)); }
float spitzbogen(vec2 p, float w, float h){ float r = w * 1.7; p.x = abs(p.x); p.y -= h - sqrt(r * r - (r - w) * (r - w)); return p.y > 0. ? length(p + vec2(r - w, 0.)) - r : p.x - w; }
float an2(float d, float w){ return 1. - smoothstep(-w, w, d); }
// Schlagschatten eines Vorsprungs der Tiefe e auf der Wand: der Kasten, verwischt in Richtung weg von der Sonne.
float wurf(vec2 p, vec2 c, vec2 b, vec2 so, float e){ vec2 h = so * e * .5; return an2(box(p - c + h, b + abs(h)), .012 + e * .06); }`, /* glsl */ `
float code = floor(vInfo.x + .5); float zieg = floor(code / 40.); code -= zieg * 40.; float laden = step(19.5, code); float art = code - laden * 20.;
float tn = floor(vInfo.y + .5), nr = floor(vInfo.z + .5), hoch = floor(vInfo.w * 100. + .5) / 100., teil = floor(vLage.w + .5), breit = floor(vLage.z * 100. + .5) / 100.;
vec3 S = normalize(vWelt - cameraPosition); vec3 N0 = normalize(vWeltN); vec3 dr = vec3(dot(S, vec3(N0.z, 0., -N0.x)), S.y, max(.02, -dot(S, N0)));
vec2 L = vLage.xy; float fern = length(vWelt - cameraPosition); float fw = max(fwidth(L.x), fwidth(L.y)) + .0008; float nah = clamp(1.6 - fw * 18., 0., 1.); float z1 = h1(vec2(nr, 3.)), z2 = h1(vec2(nr, 17.)), z3 = h1(vec2(nr, 41.));
vec3 grund = putz(tn) * (.76 + .18 * z1); if (art == 7.) grund = mix(grund, vec3(.48,.25,.17), step(.72, z2)); if (art == 9.) grund = mix(vec3(.3,.21,.14), putz(tn) * .8, step(.55, z2));
if (art == 3. || art == 6.) grund = tn < .5 ? vec3(.6,.54,.43) : tn < 1.5 ? vec3(.54,.48,.38) : tn < 2.5 ? vec3(.7,.6,.42) : vec3(.62,.6,.55); if (art == 4.) grund = tn < .5 ? vec3(.66,.62,.53) : vec3(.72,.66,.54); if (art == 5.) grund = tn < .5 ? vec3(.62,.61,.59) : vec3(.76,.74,.68); if (art == 8.) grund = vec3(.5,.45,.36); if (art == 11.) grund = vec3(.77,.6,.3); if (art == 12.) grund = tn < .5 ? vec3(.63,.58,.47) : tn < 1.5 ? vec3(.7,.66,.56) : vec3(.62,.62,.58);
vec3 akz = tn < .5 ? vec3(.62,.36,.2) : tn < 1.5 ? vec3(.62,.45,.16) : tn < 2.5 ? vec3(.24,.4,.5) : tn < 3.5 ? vec3(.33,.45,.28) : tn < 4.5 ? vec3(.5,.24,.2) : vec3(.78,.55,.16);
if (art == 10.) grund = tn < .5 ? vec3(.72,.67,.56) : tn < 1.5 ? vec3(.72,.62,.41) : tn < 2.5 ? vec3(.56,.6,.6) : tn < 3.5 ? vec3(.68,.6,.5) : tn < 4.5 ? vec3(.62,.61,.58) : vec3(.74,.73,.69);
vec3 stein = mix(vec3(.66,.58,.44), vec3(.78,.75,.68), step(.5, z3)); if (art == 2. && tn > 5.5) stein = vec3(.74,.66,.5); if (art == 10.) stein = mix(akz, grund, .25); if (art == 12.) stein = grund * 1.08;
vec3 fg = grund;
if (teil == 4. || teil == 9.) {
  // --- Ziegel: Biberschwänze, Schiefer oder Kupferbahnen ---
  float slang = teil == 9. ? 1. : 0.;
  if (zieg == 3.) { float b = L.x / .62; float f = fract(b); fg = mix(vec3(.24,.42,.35), vec3(.36,.56,.47), viel(L * vec2(1.1, .35) + nr)); fg = mix(fg, vec3(.2,.16,.1), smoothstep(.6, .85, viel(L * vec2(2.2, .22) + 9.)) * .55); float na = 1. - smoothstep(.02, .06 + fw, min(f, 1. - f)); fg *= 1. - .3 * na * nah; gHoch += na * .03 * nah; gRau = .55; }
  else {
    vec2 mass = zieg == 2. ? vec2(.24, .2) : vec2(.19, .165); vec2 q = slang > .5 ? vec2(L.y / .3, L.x / .36) : L / mass; float reihe = floor(q.y); q.x += mod(reihe, 2.) * .5; vec2 id = vec2(floor(q.x), reihe); vec2 f = fract(q);
    // Unten rund: Wo der eigene Ziegel aufhört, sieht man schon den der Reihe darunter.
    float rand = zieg == 2. ? abs(f.x - .5) * .9 : (1. - sqrt(max(0., 1. - pow(abs(f.x - .5) * 1.9, 2.)))) * .55; float drunter = step(f.y, rand) * (1. - slang); if (drunter > .5) { id = vec2(floor(q.x + (f.x > .5 ? .5 : -.5)) , reihe - 1.); }
    float zu = h1(id + nr); vec3 a = zieg == 2. ? vec3(.105,.12,.145) : zieg == 1. ? vec3(.2,.1,.07) : vec3(.29,.105,.055); vec3 b = zieg == 2. ? vec3(.17,.185,.205) : zieg == 1. ? vec3(.29,.155,.1) : vec3(.41,.19,.105); float mi = mix(.5, zu, nah); fg = mix(a, b, mi); fg = mix(fg, a * .55, step(.9, zu) * nah);
    // Ausgebesserte Felder, Moos, Ruß, helle Laufspuren vom Regen
    float flick = step(.8, h1(floor(L / vec2(2.7, 1.9)) + nr)); fg = mix(fg, fg * 1.28 + vec3(.02,.01,0.), flick * .55); float mo = viel(L * .55 + nr * 1.7); fg = mix(fg, vec3(.14,.16,.07), smoothstep(.56, .78, mo) * .5 * (zieg == 2. ? .5 : 1.)); fg *= .78 + .42 * viel(L * vec2(.8, .16) + nr);
    float kante2 = smoothstep(0., .24, f.y - rand * (1. - slang)); fg *= mix(1., mix(.5, 1.05, kante2), nah * (1. - drunter)); fg *= mix(1., .55, drunter * nah); float fu = smoothstep(.0, .06, min(f.x, 1. - f.x)); fg *= mix(1., .78 + .22 * fu, nah);
    gHoch += ((1. - f.y) * .022 - drunter * .02 + (zu - .5) * .008) * nah; gRau = zieg == 2. ? .5 : .82; if (slang > .5) fg *= .82;
  }
  float pf = uNass * .5; fg *= 1. - .35 * uNass; gRau = mix(gRau, .3, uNass * .8); gGlas = pf * .12;
} else if (teil == 5.) {
  vec2 W = vWelt.xz; if (art == 8.) { vec2 q = W / vec2(.24, .17); q.x += mod(floor(q.y), 2.) * .5; vec2 f = fract(q); fg = vec3(.34,.32,.29) * (.75 + .5 * h1(floor(q))) * mix(1., smoothstep(0., .12, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))) * .6 + .5, nah); } else { fg = mix(vec3(.36,.35,.32), vec3(.5,.48,.44), viel(W * .4)) * (1. + (h1(floor(W * 9.)) - .5) * .5 * nah); fg = mix(fg, vec3(.2,.26,.12), smoothstep(.6, .8, viel(W * .3 + 20.)) * .6); }
  fg *= 1. - .4 * uNass; gRau = mix(.92, .3, uNass);
} else if (teil == 6.) { fg = stein * (.82 + .3 * viel(L * 3.)); float fu = 1. - smoothstep(.0, .012 + fw, abs(fract(L.x / 1.3 + .5) - .5) * 1.3); fg *= 1. - .3 * fu * nah; fg *= .75 + .3 * smoothstep(-.5, 1., L.y); if (art == 5.) fg = grund * .9; }
else if (teil == 7.) { fg = mix(vec3(.2,.12,.07), vec3(.6,.57,.5), step(.55, z2)); if (art == 1. || art == 9.) fg = vec3(.17,.1,.06); fg *= .8 + .4 * rausch(L * vec2(3., 30.)); }
else if (teil == 8.) { fg = zieg == 3. ? vec3(.3,.46,.38) : vec3(.36,.38,.4) * (.85 + .3 * viel(L * 4.)); gRau = .45; }
else if (art == 8.) {
  // --- Brückenmauer ---
  vec2 z = L / vec2(.95, .46); z.x += mod(floor(z.y), 2.) * .5; vec2 zf = fract(z); float fu = max(1. - smoothstep(0., .03, min(zf.x, 1. - zf.x)), 1. - smoothstep(0., .06, min(zf.y, 1. - zf.y))); fg = grund * (.7 + .5 * h1(floor(z))) * (.7 + .5 * viel(L * 1.3)); fg *= 1. - .45 * fu * nah; gHoch -= fu * .03 * nah; fg = mix(fg, vec3(.13,.17,.07), smoothstep(.5, .75, viel(L * .7 + 5.)) * smoothstep(4.5, 0., L.y) * .8);
} else {
  // --- Wände ---
  bool gieb = L.y > hoch + .02; float eg = laden > .5 && teil == 0. ? 3.7 : art == 10. ? 2.8 : art > 10.5 ? 0. : art == 2. ? 4. : art == 7. ? 4.1 : art == 4. || art == 6. ? 0. : 3.2;
  float og = art == 10. ? 2.8 : art > 10.5 ? hoch - eg : art == 2. ? 3.7 : art == 1. ? 2.7 : art == 3. ? 4.1 : art == 7. ? 3.3 : art == 5. ? 3.9 : art == 6. ? 5.2 : art == 9. ? 3.4 : 2.95;
  float n = max(1., floor((hoch - eg) / og + .45)); og = art == 4. ? hoch : (hoch - eg) / n;
  float ax = art == 10. ? 3. : art == 11. ? 3.1 : art == 12. ? (tn > .5 && tn < 1.5 ? 4. : 5.2) : art == 1. ? 1.95 : art == 2. ? 2.75 : art == 3. ? 3.1 : art == 4. ? 4.6 : art == 5. ? (tn < .5 ? 5.4 : 3.5) : art == 6. ? 99. : art == 7. ? 2.85 : art == 9. ? 4.4 : 2.45; float an = max(1., floor(breit / ax)); ax = breit / an;
  float stock = L.y < eg ? 0. : 1. + floor((L.y - eg) / og); float unten = stock < .5 ? 0. : eg + (stock - 1.) * og; float sh = stock < .5 ? eg : og;
  float cx = floor(L.x / ax); vec2 m = vec2(L.x - (cx + .5) * ax, L.y - unten); vec2 id = vec2(cx, stock) + teil * 31.;
  vec2 fm = art == 10. ? vec2(mod(cx, 6.) == 1. || mod(cx, 6.) == 4. ? 2.1 : 1.75, 1.38) : art == 11. ? vec2(2., 3.7) : art == 12. ? (tn > 1.5 ? vec2(2.6, 1.1) : tn > .5 ? vec2(3.2, hoch - eg - 2.4) : vec2(2.3, hoch - 6.6)) : art == 1. ? vec2(.92, 1.24) : art == 2. ? vec2(1.14, stock > .5 && stock < 1.5 ? 2.2 : 1.8) : art == 3. ? vec2(1.5, 2.3) : art == 5. ? (tn < .5 ? vec2(1.1, 2.6) : vec2(2.6, 2.5)) : art == 6. ? vec2(.72, 1.5) : art == 7. ? vec2(1.12, 1.9) : art == 9. ? vec2(.8, .8) : vec2(1.02, 1.55);
  float brust = art == 11. ? .5 : art == 12. ? (tn > 1.5 ? hoch - eg - 1.9 : tn > .5 ? .5 : 4.2) : art == 5. ? .7 : art == 6. ? 1.8 : art == 9. ? 1.6 : art == 7. && stock < .5 ? 1.5 : .86; vec2 fmitte = vec2(0., brust + fm.y * .5); bool bg = (art == 2. && stock < .5) || art == 11.;
  // Struktur des Putzes und Flecken, wo er abgeplatzt ist
  // Sonne in Wandmaßen: Damit wirft jede Nische, jede Sohlbank und jeder Laden seinen Schatten.
  vec3 so3 = vec3(dot(uSonne, vec3(N0.z, 0., -N0.x)), uSonne.y, dot(uSonne, N0)); vec2 sk = clamp(so3.xy / max(.03, so3.z), -5., 5.);
  float korn = .5 + (rausch(L * 26.) - .5) * .5 * clamp(1.7 - fw * 40., 0., 1.) + (rausch(L * 61.) - .5) * .5 * clamp(1.7 - fw * 95., 0., 1.); fg *= 1. + (korn - .5) * .16; gHoch += korn * .0035;
  if (art == 0. || art == 9.) { float ab = smoothstep(.66, .69, viel(L * .5 + nr * 2.3) + .12 * smoothstep(2.4, .2, L.y)) * step(.8, z3) * step(L.y, 3.4); vec2 z = L / vec2(.26, .085); z.x += mod(floor(z.y), 2.) * .5; vec2 zf = fract(z); vec3 zs = vec3(.42,.2,.13) * (.75 + .5 * h1(floor(z))) * (1. - .4 * step(min(zf.x * 3., zf.y), .13) * nah); fg = mix(fg, zs, ab); gHoch -= ab * .02 * nah; }
  float blocks = 0.;
  if (art == 3. || art == 6. || art == 4. || (art == 12. && tn < 1.5)) { vec2 z = L / (art == 12. ? vec2(1.3, .74) : art == 4. ? vec2(.62, .34) : vec2(.98, .46)); z.x += mod(floor(z.y), 2.) * .5 + h1(vec2(floor(z.y), nr)) * .2; vec2 zf = fract(z); float fu = max(1. - smoothstep(0., .025, min(zf.x, 1. - zf.x)), 1. - smoothstep(0., .05, min(zf.y, 1. - zf.y))); float st = art == 4. ? .35 : 1.; fg *= mix(1., .82 + .36 * h1(floor(z) + nr), st); fg *= 1. - .3 * fu * nah * st; gHoch -= fu * .018 * nah * st; }
  if (art == 2. && L.y < eg && laden < .5) { float r = fract(L.y / .42); float fu = 1. - smoothstep(0., .1, min(r, 1. - r)); fg = mix(grund, stein, .55) * (.9 + .2 * h1(vec2(floor(L.y / .42), floor(L.x / 1.1 + mod(floor(L.y / .42), 2.) * .5)))); fg *= 1. - .35 * fu * nah; gHoch -= fu * .04 * nah; }
  // Eckquader
  if ((art == 2. || art == 7. || (art == 0. && z2 > .7)) && !gieb) { float r = floor(L.y / .44); float w = mix(.42, .66, mod(r, 2.)); float e = step(min(L.x, breit - L.x), w); float fu = 1. - smoothstep(0., .06, min(fract(L.y / .44), 1. - fract(L.y / .44))); fg = mix(fg, stein * (.85 + .25 * h1(vec2(r, nr))) * (1. - .35 * fu * nah), e); gHoch += e * .025 * (1. - fu) * nah; }
  // Betonplatten mit Fugen, jede dritte Achse in der Hausfarbe, unten der Sockel aus Waschbeton
  if (art == 10.) { fg = mix(grund, vec3(.6,.59,.56), .25 * viel(L * .4)) * (.94 + .1 * h1(vec2(cx, stock) + nr)); bool lo = tn > 4.5 ? mod(cx, 4.) == 1. || mod(cx, 4.) == 2. : mod(cx, 6.) == 1. || mod(cx, 6.) == 4.; if (lo && breit > 15.) fg = mix(fg, akz, .72); if (breit < 15. && tn < 4.5) fg = mix(fg, akz, .5 * step(abs(L.x - breit * .5), 1.6)); float fu = max(1. - smoothstep(.0, .03 + fw, ax * .5 - abs(m.x)), 1. - smoothstep(0., .03 + fw, min(m.y, sh - m.y))); fg *= 1. - .34 * fu * nah; gHoch -= fu * .02 * nah; if (L.y < .9) fg = vec3(.34,.33,.31) * (.7 + .6 * mix(.5, h1(floor(L * 22.)), nah)); fg *= 1. - .16 * smoothstep(.5, .8, rausch(vec2(L.x * 1.7 + nr, L.y * .09))); }
  // Das bunte Haus: unten Schriftzüge und Flächen aus der Sprühdose, oben eine gemalte Sonne
  if (art == 0. && tn > 7.5 && !gieb) { vec2 q = L * vec2(.62, .8); float fl = viel(q + nr); float fr = fract(fl * 3.4 + rausch(q * 1.7) * .8); vec3 bunt = .5 + .42 * cos(6.283 * (floor(fl * 5. + rausch(q * .9 + 4.) * 3.) * .23 + vec3(.02, .36, .7))); bunt = mix(bunt, vec3(.05), step(abs(fr - .5), .045) * .85); float ho = 3.1 + (rausch(vec2(L.x * .9, 3.)) - .5) * 1.5; fg = mix(fg, bunt * .8, smoothstep(ho + .1, ho - .1, L.y)); if (teil == 0.) { vec2 so = L - vec2(breit * .5, 7.4); float r = length(so), wi = atan(so.y, so.x); float st = step(r, 2.2 + .55 * step(.0, sin(wi * 14.))) ; vec3 sc = r < 1.35 ? vec3(.82,.58,.1) : r < 1.5 ? vec3(.1,.07,.05) : vec3(.74,.27,.1); fg = mix(fg, sc, st); } }
  // --- Fachwerk: Ständer, Rähme, Riegel, Streben ---
  if ((art == 1. && L.y > eg) || (art == 0. && gieb && z3 > .72)) {
    fg = mix(vec3(.74,.67,.54), putz(tn), .25) * (.92 + .16 * korn); float y2 = mod(L.y - eg, og); float bal = min(abs(abs(m.x) - ax * .5), abs(abs(m.x) - fm.x * .5 - .1)) - .085; bal = min(bal, min(y2, og - y2) - .13); bal = min(bal, max(abs(m.y - brust + .07) - .07, -99.)); bal = min(bal, max(abs(m.y - brust - fm.y - .07) - .07, abs(m.x) - ax * .5));
    float ec = min(cx, an - 1. - cx); if (ec < .5 || h1(vec2(cx, nr)) > .8) { float s2 = cx < an * .5 ? 1. : -1.; float st = abs((m.x * s2 + ax * .5) * 1.9 - (og - y2) * .0 - (y2 - .1)) / 2.15 - .075; bal = min(bal, max(st, abs(m.x) - ax * .5)); }
    if (gieb) bal = min(bal, abs(abs(L.x - breit * .5) - (L.y - hoch) * .55) / 1.14 - .08);
    float ho = an2(bal, .012 + fw); vec3 hz = mix(vec3(.13,.065,.035), z1 < .4 ? vec3(.3,.09,.05) : vec3(.2,.13,.08), .5) * (.75 + .5 * rausch(L * vec2(18., 3.) + nr)); fg = mix(fg, hz, ho); gHoch += ho * .035 * nah; fg *= 1. - .25 * an2(abs(bal - .03) - .02, .02) * nah;
  }
  // --- Öffnung ---
  bool fen = true; float ecke = L.x;
  if (gieb) { fen = abs(cx + .5 - an * .5) < (stock < 1.5 + n ? .9 : .6) && L.y < hoch + og * 1.6; if (art == 4. || art == 2.) fen = false; }
  if (L.y > hoch - .35 && !gieb) fen = false; if (brust + fm.y > sh - .25) fm.y = max(.5, sh - .25 - brust), fmitte.y = brust + fm.y * .5; if (teil == 1. || teil == 3.) if (h1(id + nr) > .62 && art != 2. && art != 5. && art != 4. && art < 9.5) fen = false; if (art == 9.) fen = h1(id + nr) > .62 && !gieb && tn != 4.; if (art == 10. && breit < 13.) fen = false; if (art == 12. && gieb) fen = false; if (art == 5. && tn < .5) fen = h1(id * 1.3 + nr) > .6 && stock < .5 || h1(id * 2.1 + nr) > .84;
  float dF = art == 4. ? spitzbogen(m - vec2(0., 2.8), .95, hoch - 5.) : bg ? bogen(m - vec2(0., brust), fm.x * .5, fm.y + .25) : box(m - fmitte, fm * .5); if (art == 4. && (m.y < 2.8 || an < 1.5)) dF = max(dF, 2.8 - m.y); if (!fen) dF = 9.;
  // Haustür oder Tor
  float tuer = 9.; float dcol = h1(vec2(nr, 23.)); bool tor = z2 > .66 && art < 8.5; if (stock < .5 && laden < .5 && teil == 0. && art != 4. && art != 6. && art < 10.5 && !gieb) { float dc = floor(h1(vec2(nr, 5.)) * an); if (cx == dc) { dF = 9.; float tw = tor && ax > 2.3 ? 1.05 : .62; tuer = tor ? bogen(m, tw, 3.) : box(m - vec2(0., 1.25), vec2(tw, 1.25)); } } if (art == 4. && teil == 1. && cx == 0. && !gieb) { dF = 9.; tuer = spitzbogen(vec2(L.x - breit * .5, L.y), 1.1, 3.6); }
  if (art == 9. && teil == 0. && !gieb) { tuer = tn == 4. ? box(vec2(mod(L.x, 3.0667) - 1.5333, L.y - 1.12), vec2(1.24, 1.12)) : box(vec2(L.x - breit * .5, L.y - 1.2), vec2(1.1, 1.2)); if (tuer < .2) dF = 9.; }
  float wk = fw * .8; float klein = clamp(fw * 9., 0., 1.);
  // Fasche, Sohlbank, Verdachung, Läden
  bool rahm = art != 1. && art != 5. && art != 9. && art != 10. && art != 12.; if (rahm) { float fa = art == 2. || art == 7. ? .2 : .14; float ra = an2(min(dF, tuer) - fa, wk) ; fg = mix(fg, stein * (.9 + .2 * viel(L * 5.)), ra); gHoch += ra * .02 * nah; fg *= 1. - .22 * an2(abs(min(dF, tuer) - fa - .015) - .015, .012) * nah; }
  if (fen && art != 4. && art != 12.) { float so = box(m - vec2(0., brust - .07), vec2(fm.x * .5 + .2, .06)); float s2 = an2(so, wk); fg = mix(fg, art == 1. ? vec3(.2,.12,.07) : stein * 1.12, s2); gHoch += s2 * .04 * nah; gSchatt *= 1. - wurf(m, vec2(0., brust - .07), vec2(fm.x * .5 + .2, .06), sk, .13) * (1. - s2); }
  if (fen && art == 2. && stock > .5 && stock < 1.5) { float o2 = brust + fm.y; float gl = box(m - vec2(0., o2 + .34), vec2(fm.x * .5 + .3, .07)); float dre = max(abs(m.x) * .42 + m.y - o2 - .78, o2 + .38 - m.y); float v2 = an2(mod(cx, 2.) < .5 ? min(gl, dre) : gl, wk); fg = mix(fg, stein * 1.1, v2); gHoch += v2 * .05 * nah; gSchatt *= 1. - wurf(m, vec2(0., o2 + .34), vec2(fm.x * .5 + .3, .07), sk, .24) * (1. - v2); }
  bool lad = (art == 0. && z1 > .42) || art == 1.; vec3 lf = z2 < .34 ? vec3(.1,.22,.15) : z2 < .6 ? vec3(.25,.14,.09) : z2 < .82 ? vec3(.2,.29,.34) : vec3(.5,.48,.42);
  if (lad && fen && dF > 0. && laden * step(stock, .5) < .5) { float sw = min(fm.x * .5, ax * .5 - fm.x * .5 - .1); float sx = abs(m.x) - fm.x * .5 - .04 - sw * .5; float s3 = an2(box(vec2(sx, m.y - fmitte.y), vec2(sw * .5, fm.y * .5)), wk) * step(.24, sw); float la = fract(m.y / .075); float innen2 = step(abs(sx), sw * .5 - .06) * step(abs(m.y - fmitte.y), fm.y * .5 - .08) * step(.05, abs(m.y - fmitte.y)); vec3 lc = lf * (.85 + .3 * rausch(L * vec2(4., 20.))); lc *= mix(1., .62 + .6 * la, innen2 * nah); fg = mix(fg, lc, s3); gHoch += s3 * (.03 + innen2 * la * .012) * nah; fg *= 1. - .3 * an2(abs(box(vec2(sx, m.y - fmitte.y), vec2(sw * .5, fm.y * .5)) - .02) - .02, .02) * nah; if (sw > .24) { float mx2 = fm.x * .5 + .04 + sw * .5; gSchatt *= 1. - max(wurf(m, vec2(mx2, fmitte.y), vec2(sw * .5, fm.y * .5), sk, .07), wurf(m, vec2(-mx2, fmitte.y), vec2(sw * .5, fm.y * .5), sk, .07)) * (1. - s3); } }
  // Regenfahnen, Schmutz unten, Schatten unter der Traufe
  fg *= 1. - .2 * smoothstep(.45, .8, rausch(vec2(L.x * 2.4 + nr, L.y * .13))) * smoothstep(hoch * .2, hoch, L.y); fg *= .84 + .28 * viel(L * .23 + nr); fg *= mix(.66, 1., smoothstep(-.4, 1.7, L.y + viel(L * 1.4) * .9)); if (!gieb && art != 5. && art != 10.) fg *= 1. - .34 * smoothstep(hoch - 1.4, hoch - .2, L.y);
  if (!gieb && art != 5. && art != 10. && (teil == 0. || teil == 2.)) gSchatt *= 1. - smoothstep(26., 46., fern) * smoothstep(hoch - .46 * sk.y - .25, hoch - .46 * sk.y + .1, L.y);
  if (art == 5. && tn < .5) { float li = abs(fract(L.y / 1.05) - .5) * 1.05; float s2 = an2(li - .025, wk); fg *= 1. - .3 * s2; gLicht += vec3(.9,.95,1.) * s2 * uNacht * 1.1 * step(3.6, L.y); fg *= .93 + .1 * h1(floor(L / vec2(2.7, 1.05))); }
  // --- Glas, Rahmen, Zimmer ---
  float tief = art == 5. ? .16 : art == 10. ? .13 : art == 12. ? .45 : art == 4. ? .4 : .24; vec2 mv = m + dr.xy / dr.z * tief; float dV = art == 4. ? max(spitzbogen(mv - vec2(0., 2.8), .95, hoch - 5.), 2.8 - mv.y) : bg ? bogen(mv - vec2(0., brust), fm.x * .5, fm.y + .25) : box(mv - fmitte, fm * .5); float loch = an2(dF, wk); float fenster = mix(an2(dV, wk) * loch, loch, klein);
  vec2 ls = mv + sk * tief; float lS = art == 4. ? max(spitzbogen(ls - vec2(0., 2.8), .95, hoch - 5.), 2.8 - ls.y) : bg ? bogen(ls - vec2(0., brust), fm.x * .5, fm.y + .25) : box(ls - fmitte, fm * .5); float sonnig = mix(an2(lS, .03), .45, klein);
  if (loch > .003) {
    fg = mix(fg, mix(stein, grund, .4) * (dr.y > 0. ? .42 : .8) * (.8 + .3 * step(mv.y, brust)), loch * (1. - fenster)); gSchatt = mix(gSchatt, .55, loch * (1. - fenster));
    vec2 g = clamp((mv - vec2(-fm.x * .5, brust)) / fm, 0., 1.); if (art == 4.) g = vec2(clamp(mv.x / 1.9 + .5, 0., 1.), clamp((mv.y - 2.8) / (hoch - 5.), 0., 1.));
    float zu = h1(id + nr * 7.3), ze = h1(id * 1.7 + nr); float brennt = step(mix(1.2, .52, uNacht), zu) * (1. - uDunkel);
    if (art == 4.) {
      // Zwei Bahnen, darin Medaillons übereinander, ringsum kleinteiliges Glas mit hellem Randstreifen.
      vec2 q0 = vec2((abs(g.x - .5) - .25) * 1.9, mv.y - 2.8); float feld = floor(q0.y / 1.35); vec2 me = vec2(q0.x, q0.y - (feld + .5) * 1.35); float rr = length(me * vec2(1., .82)); float wi = atan(me.y, me.x);
      vec2 kz = q0 / vec2(.16, .2); kz.x += mod(floor(kz.y), 2.) * .5; vec2 kf = abs(fract(kz) - .5); float ks = h1(floor(kz) + id * 3.); float blei = smoothstep(.4, .47, max(kf.x, kf.y)); vec3 gl = ks < .5 ? vec3(.03,.09,.34) : ks < .72 ? vec3(.02,.2,.24) : ks < .88 ? vec3(.36,.03,.05) : vec3(.55,.36,.06);
      if (rr < .4) { float st = floor((wi + 3.1416) * 1.274); float sf = abs(fract((wi + 3.1416) * 1.274) - .5); float hs = h1(vec2(st, feld) + id); gl = rr < .17 ? mix(vec3(.62,.44,.14), vec3(.6,.5,.38), step(.5, hs)) : hs < .4 ? vec3(.5,.04,.05) : hs < .7 ? vec3(.04,.1,.45) : vec3(.05,.28,.12); blei = max(max(smoothstep(.45, .49, sf) * step(.17, rr), an2(abs(rr - .17) - .008, .008)), an2(abs(rr - .39) - .012, .01)); }
      float rs = .41 - abs(q0.x); if (rs < .07) { gl = mod(floor(q0.y / .22), 2.) < .5 ? vec3(.62,.55,.4) : vec3(.42,.05,.05); blei = max(an2(abs(rs - .068) - .006, .006), smoothstep(.44, .48, abs(fract(q0.y / .22) - .5))); }
      blei = max(blei * nah, an2(abs(mod(q0.y, 1.35) - .675) - .655, .01) * 0. + an2(.02 - abs(mod(q0.y + .675, 1.35) - .675), .01) * .8);
      fg = mix(fg, mix(gl * .3 + .012, vec3(.02), blei), fenster); gSchatt = mix(gSchatt, sonnig, fenster); float mw = abs(g.x - .5) - .04; float mass = fenster * max(an2(mw, .008), an2(rs + .012, .01)); fg = mix(fg, stein * .85, mass * step(g.y, .76));
      gLicht += fenster * gl * vec3(1.3,1.1,.85) * uNacht * 2.6 * (1. - uDunkel) * (1. - blei) * (1. - mass); gGlas = fenster * (1. - mass) * (1. - blei) * (.35 + .4 * h1(floor(kz) + 5.)); gRau = .3; }
    else {
      // Der Blick läuft hinter dem Glas weiter, bis er Boden, Decke oder Wand des Zimmers trifft.
      vec3 gr = vec3(ax, sh, 3. + 2. * ze); vec3 o3 = vec3(clamp(mv.x + ax * .5, .02, ax - .02), clamp(mv.y, .02, sh - .02), 0.); vec3 tt = vec3((dr.x > 0. ? gr.x - o3.x : -o3.x) / sicher(dr.x), (dr.y > 0. ? gr.y - o3.y : -o3.y) / sicher(dr.y), gr.z / dr.z); float tm = min(tt.x, min(tt.y, tt.z)); vec3 hp = o3 + dr * tm; vec3 tap = mix(vec3(.6,.53,.42), .46 + .16 * cos(6.283 * (ze * .55 + vec3(0., .12, .3))), .5); vec3 zi;
      if (tm == tt.y) zi = dr.y > 0. ? vec3(.74) - .14 * step(.86, fract(hp.z * 1.4)) : vec3(.3,.18,.1) * (.85 + .3 * step(.5, fract(hp.x * 3.))); else if (tm == tt.z) { zi = tap * .85; vec2 q3 = hp.xy / gr.xy; zi = mix(zi, .3 + .16 * cos(6.283 * (zu + vec3(.1, .25, .45))), kante(.2, .46, q3.x, .01) * kante(.48, .72, q3.y, .01)); float mb = step(q3.y, .22 + .34 * h1(vec2(floor(q3.x * 4.), nr) + id)); zi = mix(zi, vec3(.17,.1,.06) + .1 * h1(id + floor(q3.x * 4.)), mb); } else zi = tap * .7;
      zi *= .35 + .65 * exp(-hp.z * .25); float lp = exp(-3. * length((hp - vec3(gr.x * .5, gr.y, gr.z * .5)) * vec3(.5, .9, .4))); zi = mix(zi, tap * .42, klein);
      // Gardine, Sprossen, Blumenkasten
      float ga = step(.3, zu) * (step(g.x, .2 + .06 * sin(g.y * 5. + zu * 9.)) + step(.8 - .06 * sin(g.y * 4. + zu * 5.), g.x)); ga = min(1., ga) * (art == 5. || art > 10.5 ? 0. : 1.); vec3 gd = vec3(.72,.69,.62) * (.75 + .25 * sin(g.x * 70. * (1. - klein))); if (art == 11.) { float bl = viel(mv * 2.3 + id * 5.); zi = mix(zi, mix(vec3(.05,.13,.03), vec3(.22,.36,.08), bl), smoothstep(.35, .55, bl) * smoothstep(1., .25, g.y)); float fr3 = step(.93, h1(floor(mv * 7.) + id)); zi = mix(zi, vec3(.95,.45,.04), fr3 * smoothstep(1., .25, g.y)); } vec3 innen = mix(zi * .26, gd * .8, ga);
      float br = art == 5. || art == 12. ? .04 : .055; float ra = max(br - min(mv.x + fm.x * .5, fm.x * .5 - mv.x), br - min(mv.y - brust, brust + fm.y - mv.y)); if (art == 12.) { vec2 sp = abs(fract(vec2((mv.y - brust) / 1.55, mv.x / .8 + .5)) - .5); ra = max(ra, max(.035 - (.5 - sp.x) * 1.55, .025 - (.5 - sp.y) * .8)); } else if (art == 10.) { ra = max(ra, .035 - abs(mv.x - fm.x * .14)); } else if (art != 5.) { ra = max(ra, .035 - abs(mv.x)); float re = art == 1. ? 3. : 3.; vec2 sp = abs(fract(vec2(g.y * re, g.x * 4.)) - .5); ra = max(ra, .02 - (.5 - sp.x) * fm.y / re); if (z3 > .5 || art == 1.) ra = max(ra, .014 - (.5 - sp.y) * fm.x / 4.); } else ra = max(ra, .025 - abs(abs(mv.x) - fm.x * .17));
      float rh = an2(-ra, wk + .003); vec3 rf = art == 5. || art == 12. ? vec3(.12) : art == 10. || art == 11. ? vec3(.76,.75,.71) : z1 < .25 ? vec3(.26,.15,.09) : z1 < .4 ? vec3(.12,.2,.17) : vec3(.74,.72,.66);
      fg = mix(fg, innen, fenster); fg = mix(fg, rf, fenster * rh * (1. - klein * .5)); gSchatt = mix(gSchatt, sonnig * mix(mix(.3, .9, ga), 1., rh), fenster); gGlas = fenster * (1. - rh) * (1. - .35 * ga); vec3 lampe = mix(vec3(1.,.68,.36), vec3(1.,.82,.58), ze) * (.5 + .7 * zu); gLicht += fenster * brennt * lampe * (1. - rh * .9) * mix(zi * (.8 + 1.6 * lp) + lp * .5, vec3(.5), ga * .7) * uNacht * 1.35; gRau = mix(.9, .1, gGlas);
      if ((art == 0. || art == 1. || art == 7.) && stock > .5 && h1(id * 3.1 + nr) > .58) { float bk = box(m - vec2(0., brust + .06), vec2(fm.x * .5, .1)); }
    }
  }
  if ((art == 0. || art == 1. || art == 7.) && fen && stock > .5 && h1(id * 3.1 + nr) > .6 && !gieb) { vec2 b2 = m - vec2(0., brust + .1); float bl = box(b2 - vec2(0., .06), vec2(fm.x * .5 + .02, .12)) - .06 * rausch(L * 22.) ; float ka2 = box(b2 + vec2(0., .08), vec2(fm.x * .5, .07)); float r = h1(floor(L * 21.) + nr); vec3 bf = r > .62 ? (z3 < .5 ? vec3(.72,.06,.07) : vec3(.78,.2,.42)) : r > .56 ? vec3(.85,.8,.75) : vec3(.08,.2,.05) * (.6 + r); float b3 = an2(bl, wk); fg = mix(fg, bf, b3); float k3 = an2(ka2, wk); fg = mix(fg, vec3(.3,.15,.09), k3); gGlas *= 1. - max(b3, k3); gLicht *= 1. - max(b3, k3); gHoch += b3 * .05 * nah; }
  if (tuer < 3.) { float t2 = an2(tuer, wk); vec2 q = tor || art == 4. ? m : m; if (art == 4. || art == 9.) q = vec2(art == 9. && tn == 4. ? mod(L.x, 3.0667) - 1.5333 : L.x - breit * .5, L.y); vec3 hz = dcol < .3 ? vec3(.24,.12,.06) : dcol < .55 ? vec3(.1,.2,.15) : dcol < .8 ? vec3(.14,.2,.28) : vec3(.36,.1,.07); if (art == 9.) { hz = vec3(.2,.14,.09); if (tn == 4.) { float gz = h1(vec2(floor(L.x / 3.0667), nr)); hz = gz < .3 ? vec3(.12,.27,.2) : gz < .55 ? vec3(.36,.17,.1) : gz < .8 ? vec3(.2,.27,.36) : vec3(.45,.42,.34); hz *= .8 + .25 * step(.5, fract(L.x * 5.)); } } hz *= .8 + .4 * rausch(L * vec2(24., 2.5)); vec2 fe = vec2(abs(q.x) - (tor || art == 4. ? .5 : .3), mod(q.y, .82) - .41); float fu = box(fe, vec2(tor || art == 4. ? .3 : .19, .28)); hz *= 1. - .5 * an2(abs(fu) - .015, .01) * nah; hz *= 1. - .6 * an2(abs(q.x) - .012, .006); hz = mix(hz, vec3(.7,.5,.18), an2(length(q - vec2(.1, 1.05)) - .035, .01)); fg = mix(fg, hz, t2); gHoch -= t2 * .05 * nah + an2(fu, .02) * t2 * -.015 * nah; fg *= 1. - .3 * t2 * smoothstep(-.12, 0., tuer); gRau = mix(gRau, .5, t2); gGlas *= 1. - t2; }
  // --- Laden im Erdgeschoss ---
  if (laden > .5 && teil == 0. && L.y < 3.7) {
    float ln = max(1., floor(breit / 5.6)); float lb = breit / ln; float li = floor(L.x / lb); float ln2 = li + nr * 3.; vec2 s = vec2(L.x - (li + .5) * lb, L.y); float z4 = h1(vec2(ln2, 9.)); vec3 hf = z4 < .2 ? vec3(.08,.19,.14) : z4 < .4 ? vec3(.3,.07,.06) : z4 < .6 ? vec3(.1,.15,.24) : z4 < .8 ? vec3(.27,.17,.1) : vec3(.56,.52,.43); bool rundb = h1(vec2(ln2, 2.)) > .55;
    fg = stein * (.8 + .25 * viel(L * 2.)) * .92; float tw = .55, sw = lb * .5 - .5; float seite = h1(vec2(ln2, 6.)) < .5 ? 1. : -1.; s.x *= seite; float dT = box(s - vec2(-sw + .62, 1.2), vec2(tw, 1.2)); float mx = .62; float hb = sw - .72; float dS = rundb ? bogen(s - vec2(mx, .55), hb, 2.35) : box(s - vec2(mx, 1.72), vec2(hb, 1.12)); if (hb > 1.7 && !rundb) dS = max(dS, .07 - abs(s.x - mx)); float d2 = min(dS, dT);
    float holz = an2(min(box(s - vec2(0., 1.5), vec2(sw + .12, 1.5)), 9.), wk) * (rundb ? 0. : 1.); fg = mix(fg, hf * (.85 + .3 * rausch(L * vec2(20., 3.))), holz); float ram = an2(d2 - .09, wk); fg = mix(fg, hf * 1.25, ram); gHoch += ram * .025 * nah;
    float ol = an2(d2, wk); vec2 sv = s + vec2(dr.x * seite, dr.y) / dr.z * .16; float dV2 = min(rundb ? bogen(sv - vec2(mx, .55), hb, 2.35) : box(sv - vec2(mx, 1.72), vec2(hb, 1.12)), box(sv - vec2(-sw + .62, 1.2), vec2(tw - .09, 1.1))); float gl = mix(an2(dV2, wk) * ol, ol, klein); fg = mix(fg, hf * .4, ol * (1. - gl));
    vec3 go = vec3(clamp(L.x - li * lb, .02, lb - .02), L.y, 0.); vec3 gt = vec3((dr.x > 0. ? lb - go.x : -go.x) / sicher(dr.x), (dr.y > 0. ? 3.4 - go.y : -go.y) / sicher(dr.y), 3.2 / dr.z); float gm = min(gt.x, min(gt.y, gt.z)); vec3 gp = go + dr * gm; vec3 ware;
    if (gm == gt.y) ware = dr.y > 0. ? vec3(.8,.74,.62) : vec3(.4,.26,.16) * (.85 + .3 * step(.5, fract(gp.z * 1.5 + gp.x))); else { vec2 rg = gm == gt.z ? gp.xy : gp.zy; vec2 ri = floor(rg * vec2(3.2, 1.8)); vec2 rf = fract(rg * vec2(3.2, 1.8)); vec3 di = mix(vec3(.42,.3,.2), .32 + .26 * cos(6.283 * (h1(ri + ln2) + vec3(0., .33, .67))), .5) * (.55 + .7 * h1(ri + 2.)); float da = step(rf.y, .35 + .5 * h1(ri + 9.)) * step(.1, rf.x) * step(rf.x, .88); ware = mix(vec3(.5,.36,.22) * .6, di, da * step(.4, rg.y) * step(rg.y, 2.7)); ware = mix(ware, vec3(.3,.18,.1), step(rf.y, .08)); }
    ware *= .35 + .65 * exp(-gp.z * .3);
    // Auslage gleich hinter der Scheibe
    vec2 au = vec2(go.x, go.y) + dr.xy / dr.z * .55; vec2 ai = vec2(floor(au.x / .42), 0.); float ah = .75 + .7 * h1(ai + ln2 * 2.); float axx = abs(fract(au.x / .42) - .5) * .42; float st = step(axx, .16 * (.6 + .4 * h1(ai + 7.))) * step(au.y, ah + .25) * step(.62, au.y); ware = mix(ware, mix(vec3(.4,.3,.2), .3 + .28 * cos(6.283 * (h1(ai + ln2 * 3.) + vec3(0., .33, .67))), .6), st * .85); ware = mix(ware, vec3(.62,.5,.34), step(au.y, .62));
    fg = mix(fg, ware * .55, gl); gGlas = gl * .8; gRau = mix(.8, .1, gl); gLicht *= 1. - holz; gLicht += gl * vec3(1.,.8,.52) * ware * mix(.12, 1.2, uNacht) * (1. - uDunkel);
    // Schild mit Namen
    float sy = 3.27; vec2 sq = vec2((L.x - (li + .5) * lb), L.y - sy); float sb = min(sw + .1, 2.6); float sd = an2(box(sq, vec2(sb, .27)), wk); fg = mix(fg, hf * (z4 > .8 ? .4 : 1.05), sd); gHoch += sd * .04 * nah; float ze = floor(h1(vec2(ln2, 31.)) * 31.99); vec2 uv = vec2(mod(ze, 4.) * .25 + .125 + sq.x / sb * .12, 1. - (floor(ze / 4.) + .5 - sq.y / .27 * .42) / 16.); float tx = texture2D(uSchild, uv).r * step(abs(sq.x), sb) * step(abs(sq.y), .25); fg = mix(fg, vec3(.86,.72,.4), tx); gLicht += tx * vec3(1.,.8,.45) * uNacht * .8 * (1. - uDunkel); gGlas *= 1. - sd;
    fg *= mix(.72, 1., smoothstep(0., .5, L.y)); fg *= 1. - .25 * an2(abs(L.x - li * lb) - .02, .01);
  }
  gRau = mix(gRau, gRau * .6, uNass * (1. - gGlas)); fg *= 1. - .22 * uNass * (1. - gGlas);
}
// Laternen werfen ihr Licht auch an die Wände.
if (uNacht > .02 && L.y < 9.) { float li = texture2D(uLa, ${KARTENUV('vWelt.xz')}).b; gLicht += fg * vec3(1.,.7,.38) * li * exp(-abs(vWelt.y - 3.2) * .3) * 1.5 * uNacht * (1. - uDunkel) * step(teil, 3.5); }
diffuseColor.rgb = fg;`, /* glsl */ `
if (gGlas > .01) { vec3 r = reflect(sicht, nw); r.y = abs(r.y); float fr = .05 + .95 * pow(1. - max(0., -dot(sicht, nw)), 4.);
  // Alte Scheiben sind nie ganz eben: Das Spiegelbild verzieht sich von Fenster zu Fenster.
  vec2 z = floor(vLage.xy / vec2(1.2, 2.9)); r = normalize(r + (vec3(h1(z), h1(z + 7.), h1(z + 13.)) - .5) * (nw.y > .5 ? 0. : .09) + (rausch(vLage.xy * 3.) - .5) * .03);
  // Unten spiegelt sich die Häuserzeile gegenüber, erst darüber der Himmel.
  vec3 zeile = mix(vec3(.2,.17,.135), vec3(.34,.29,.23), step(.5, h1(floor(vec2(r.x / max(.05, abs(r.z)) * 2.4, 3.))))) * uHell * (1. - uNacht * .85); vec3 bild = mix(zeile, himmel(r), smoothstep(.3, .42, r.y));
  gLicht += bild * gGlas * (.09 + fr * .75); }`);
  return mitSonne(m, u, 0, 'liegt');
}

const STUECK = 110;
/** Alle Häuser, in Stücken von 110 Metern. */
export function haeuserBauen(stoff: THREE.Material): THREE.Mesh[] {
  const st = new Map<string, Netz>();
  for (const h of HAEUSER) { const k = `${Math.floor(h.x / STUECK)},${Math.floor(h.z / STUECK)}`; let n = st.get(k); if (!n) st.set(k, (n = new Netz())); hausBauen(n, h); }
  return [...st.values()].map((n) => { const m = new THREE.Mesh(n.fertig(), stoff); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; });
}
