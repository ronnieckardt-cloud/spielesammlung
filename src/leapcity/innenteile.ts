import * as THREE from 'three';
import type { Bau, V } from './innenbau';
import { bildEcken, seiten, type BildId } from './gemaelde';
import { Form, ton } from './form3d';
import { I } from './innenstoff';

/** Bauteile, die in jedem Haus vorkommen: gerahmte Bilder, Regale, Gesimse, Fenster. */
export const [BLAU, HELLBLAU, WEISS, GOLD] = ['#a9bfd6', '#bccfe2', '#e6e2d8', '#e2b45c'];
export const [G, O] = [I.gold, Math.PI / 2];
/** Blickwinkel → Drehung, mit der die Vorderseite (+z) dorthin zeigt. */
export const vorn = (blick: number) => blick - O;

/** Bild im Rahmen. Vorn ist +z, der Nullpunkt liegt in der Mitte auf der Wand. */
export function bild(b: Bau, id: BildId, h: number, rahmen: 'gold' | 'schwarz', oval0 = false) {
  const w = h * seiten(id); const [u0, v0, u1, v1] = bildEcken(id); const d = rahmen === 'gold' ? 0.13 : 0.07;
  const [f, k] = rahmen === 'gold' ? [GOLD, G] : ['#1c1613', I.holzlack];
  b.kasten(0, 0, 0.02, w + d, h + d, 0.04, f, k);
  if (oval0) { for (let i = 0; i < 28; i++) { const [p, q] = [(i / 28) * 6.2832, ((i + 1) / 28) * 6.2832]; const e = (a: number): V => [Math.cos(a) * w * 0.46, Math.sin(a) * h * 0.46, 0.046]; const m = (a: number): V => [(u0 + u1) / 2 + Math.cos(a) * (u1 - u0) * 0.46, (v0 + v1) / 2 + Math.sin(a) * (v1 - v0) * 0.46, 1]; const c: V = [0, 0, 0.046]; const mc: V = [(u0 + u1) / 2, (v0 + v1) / 2, 1]; b.viereck([c, e(p), e(q), c], [0, 0, 1], '#ffffff', I.bild, [mc, m(p), m(q), mc]); } }
  else b.viereck([[-w / 2, -h / 2, 0.045], [w / 2, -h / 2, 0.045], [w / 2, h / 2, 0.045], [-w / 2, h / 2, 0.045]], [0, 0, 1], '#ffffff', I.bild, [[u0, v0, 1], [u1, v0, 1], [u1, v1, 1], [u0, v1, 1]]);
  for (const s of [-1, 1]) { b.kasten(0, s * (h / 2 + d * 0.3), 0.05, w + d * 1.3, d * 0.55, 0.05, f, k); b.kasten(s * (w / 2 + d * 0.3), 0, 0.05, d * 0.55, h + d * 1.3, 0.05, f, k); }
}
/**
 * Ein Regal oder ein offener Bogen, aus senkrechten Streifen: So lässt es sich um das Oval biegen. Vorn ist +z bei z = 0.
 */
export type Regal = { bogen?: boolean; offen?: boolean; tief?: number; pfosten?: number; fach?: number; versatz?: number; farbe?: string };
export function regal(b: Bau, breit: number, h: number, o: Regal = {}) {
  const f = o.farbe ?? BLAU; const tief = o.tief ?? 0.34; const pf = o.pfosten ?? 0.2; const halb = breit / 2 - pf; const oben = h - 0.42; const stich = o.bogen ? Math.min(halb * 0.75, 1.05) : 0;
  const kante = (x: number) => (Math.abs(x) >= halb ? 0 : oben - stich + stich * Math.sqrt(Math.max(0, 1 - (x / halb) ** 2)));
  const n = Math.max(4, Math.ceil(breit / 0.34)); const xs = [...new Set([-breit / 2, ...Array.from({ length: n + 1 }, (_, i) => -halb + (2 * halb * i) / n), breit / 2])];
  const sockel = o.offen ? 0 : 0.34;
  const q = (x0: number, x1: number, y0: number, y1: number, zz: number, farbe: string, m: number) => b.viereck([[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]], [0, 0, 1], farbe, m, [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]]);
  for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1] = [xs[i]!, xs[i + 1]!]; const [a0, a1] = [kante(x0 + 1e-5), kante(x1 - 1e-5)]; const zu = Math.abs((x0 + x1) / 2) >= halb;
    if (zu) q(x0, x1, 0, h, 0, f, I.matt);
    else {
      b.viereck([[x0, a0, 0], [x1, a1, 0], [x1, h, 0], [x0, h, 0]], [0, 0, 1], f, I.matt, [[x0, a0, 1], [x1, a1, 1], [x1, h, 1], [x0, h, 1]]);
      // Goldene Leiste entlang der Öffnung, dahinter die Laibung
      b.viereck([[x0, a0, 0.012], [x1, a1, 0.012], [x1, a1 + 0.035, 0.012], [x0, a0 + 0.035, 0.012]], [0, 0, 1], GOLD, G, [[x0, a0, 1], [x1, a1, 1], [x1, a1 + 0.04, 1], [x0, a0 + 0.04, 1]]);
      b.viereck([[x0, a0, 0], [x1, a1, 0], [x1, a1, -tief], [x0, a0, -tief]], [0, -1, 0], ton(f, 0.9), I.matt, [[x0, 0, 1], [x1, 0, 1], [x1, tief, 1], [x0, tief, 1]]);
      if (sockel) { q(x0, x1, 0, sockel, 0, f, I.matt); b.viereck([[x0, sockel, 0], [x1, sockel, 0], [x1, sockel, -tief], [x0, sockel, -tief]], [0, 1, 0], f, I.matt, [[x0, 0, 1], [x1, 0, 1], [x1, tief, 1], [x0, tief, 1]]); }
      if (!o.offen) {
        const fach = o.fach ?? 0.47; const v = o.versatz ?? 0; const top = Math.max(a0, a1);
        b.viereck([[x0, sockel, -0.15], [x1, sockel, -0.15], [x1, top, -0.15], [x0, top, -0.15]], [0, 0, 1], '#ffffff', I.buecher, [[x0 + v, 0, fach], [x1 + v, 0, fach], [x1 + v, top - sockel, fach], [x0 + v, top - sockel, fach]]);
        for (let y = sockel + fach; y < top - 0.1; y += fach) { q(x0, x1, y - 0.028, y + 0.004, -0.03, ton(f, 0.96), I.matt); b.viereck([[x0, y + 0.004, -0.03], [x1, y + 0.004, -0.03], [x1, y + 0.004, -0.15], [x0, y + 0.004, -0.15]], [0, 1, 0], f, I.matt, [[x0, 0, 1], [x1, 0, 1], [x1, 0.1, 1], [x0, 0.1, 1]]); b.viereck([[x0, y - 0.028, -0.03], [x1, y - 0.028, -0.03], [x1, y - 0.028, -0.15], [x0, y - 0.028, -0.15]], [0, -1, 0], ton(f, 0.6), I.matt, [[x0, 0, 1], [x1, 0, 1], [x1, 0.1, 1], [x0, 0.1, 1]]); }
      }
    }
    // Sockelleiste und Kranz laufen durch
    for (const [y0, y1, v, c, m] of [...(o.offen && !zu ? [] : [[0, 0.16, 0.045, ton(f, 0.95), I.matt], [0.16, 0.18, 0.05, GOLD, G]] as const), [h - 0.3, h - 0.275, 0.03, GOLD, G], [h - 0.16, h, 0.07, HELLBLAU, I.matt]] as const) { q(x0, x1, y0, y1, v, c, m); b.viereck([[x0, y1, v], [x1, y1, v], [x1, y1, 0], [x0, y1, 0]], [0, 1, 0], c, m, [[x0, 0, 1], [x1, 0, 1], [x1, v, 1], [x0, v, 1]]); b.viereck([[x0, y0, v], [x1, y0, v], [x1, y0, 0], [x0, y0, 0]], [0, -1, 0], c, m, [[x0, 0, 1], [x1, 0, 1], [x1, v, 1], [x0, v, 1]]); }
  }
  for (const s of o.offen && pf <= 0.06 ? [] : [-1, 1]) {
    const x = s * halb; const y = oben - stich; b.viereck([[x, 0, 0], [x, y, 0], [x, y, -tief], [x, 0, -tief]], [-s, 0, 0], ton(f, 0.88), I.matt, [[0, 0, 1], [0, y, 1], [tief, y, 1], [tief, 0, 1]]);
    if (pf > 0.3) feld(b, s * (breit / 2 - pf / 2), 0.3 + (h - 0.9) / 2, pf - 0.16, h - 1.3);
  }
}
/** Goldene Linie um ein Wandfeld. */
export function feld(b: Bau, x: number, y: number, br: number, h: number, zz = 0.006) { for (const s of [-1, 1]) { b.kasten(x, y + (s * h) / 2, zz, br, 0.018, 0.014, GOLD, G); b.kasten(x + (s * br) / 2, y, zz, 0.018, h, 0.014, GOLD, G); } }
/** Ein Gesims: `profil` sind Punkte [hinaus, hoch], gezogen an einem Weg entlang. */
export type Wegpunkt = { x: number; z: number; nx: number; nz: number };
export function gesims(b: Bau, weg: readonly Wegpunkt[], profil: readonly (readonly [number, number, string, number])[], rund = true) {
  let l = 0;
  for (let i = 0; i < weg.length - 1; i++) {
    const [p, q] = [weg[i]!, weg[i + 1]!]; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 1e-4) continue;
    for (let j = 0; j < profil.length - 1; j++) {
      const [a, y0, f, m] = profil[j]!; const [c, y1] = profil[j + 1]!; const s = Math.hypot(c - a, y1 - y0) || 1; const [ho, hy] = [(y1 - y0) / s, -(c - a) / s];
      const e = (w: Wegpunkt, o: number, y: number): V => [w.x - w.nx * o, y, w.z - w.nz * o]; const n = (w: Wegpunkt): V => [-w.nx * ho, hy, -w.nz * ho];
      b.viereck([e(p, a, y0), e(q, a, y0), e(q, c, y1), e(p, c, y1)], n(p), f, m, [[l, y0, 1], [l + d, y0, 1], [l + d, y0 + s, 1], [l, y0 + s, 1]], rund ? [n(p), n(q), n(q), n(p)] : undefined);
    }
    l += d;
  }
}
/** Goldenes Muschelwerk: Schnörkel, die sich um ein Blatt rollen, wie an jedem Pfeiler im Saal. */
export function rocaille(): Form {
  const f = new Form(); f.marke = G; const h = (p: readonly V[], r: number) => f.haut(p, p.map((_, i) => { const k = r * (0.5 + 0.5 * Math.sin(((i + 0.6) / p.length) * 3)); return [k, k * 0.8, k * 0.8] as const; }), GOLD, 6);
  for (const s of [-1, 1]) { h([[0, -0.36, 0.04], [s * 0.13, -0.18, 0.1], [s * 0.1, 0.03, 0.14], [s * 0.2, 0.17, 0.12], [s * 0.27, 0.06, 0.1], [s * 0.2, 0.01, 0.12]], 0.05); h([[s * 0.02, -0.12, 0.12], [s * 0.05, 0.1, 0.17], [s * 0.13, 0.28, 0.16], [s * 0.05, 0.33, 0.15]], 0.045); }
  for (let i = -2; i <= 2; i++) f.kugel(0.05, GOLD, [i * 0.055, 0.12 + 0.06 * Math.cos(i), 0.1], [0.6, 2.2, 0.8], [0, 0, -i * 0.28], 7); f.kugel(0.055, GOLD, [0, -0.14, 0.12], [1, 1.5, 0.8], [0, 0, 0], 8);
  return f;
}
/** Gedrechselte Säule aus Radien. */
export const drehen = (r: readonly (readonly [number, number])[], n = 9) => new THREE.LatheGeometry(r.map(([a, y]) => new THREE.Vector2(a, y)), n);
/** Fenster in eine Wand, deren Vorderseite +z ist: Laibung, Rahmen, Sprossen, dahinter der Blick hinaus. */
export function fenster(b: Bau, br: number, h: number, aus: BildId, rahmen: string, tief = 0.34, reihen = 3, spalten = 2) {
  const [u0, v0, u1, v1] = bildEcken(aus);
  b.viereck([[-br / 2, 0, -tief], [br / 2, 0, -tief], [br / 2, h, -tief], [-br / 2, h, -tief]], [0, 0, 1], '#ffffff', I.fenster, [[u0, v0, 0], [u1, v0, 0], [u1, v1, 1], [u0, v1, 1]]);
  for (const s of [-1, 1]) b.viereck([[s * br * 0.5, 0, 0], [s * br * 0.5, h, 0], [s * br * 0.5, h, -tief], [s * br * 0.5, 0, -tief]], [-s, 0, 0], rahmen, I.matt, [[0, 0, 1], [0, h, 1], [tief, h, 1], [tief, 0, 1]]);
  b.flaeche(-br / 2, -tief, br / 2, 0, h, false, rahmen, I.matt); b.kasten(0, -0.02, -tief / 2 + 0.05, br + 0.16, 0.05, tief + 0.14, rahmen, I.matt);
  for (const s of [-1, 1]) { b.kasten(s * (br / 2 - 0.045), h / 2, -tief + 0.04, 0.09, h, 0.06, rahmen, I.matt); b.kasten(0, s > 0 ? h - 0.045 : 0.045, -tief + 0.04, br, 0.09, 0.06, rahmen, I.matt); b.kasten(s * (br / 2 + 0.06), h / 2, 0.012, 0.12, h + 0.12, 0.05, rahmen, I.matt); } b.kasten(0, h + 0.06, 0.012, br + 0.24, 0.12, 0.05, rahmen, I.matt);
  for (let i = 1; i < spalten; i++) b.kasten(-br / 2 + (br * i) / spalten, h / 2, -tief + 0.045, i * 2 === spalten ? 0.09 : 0.035, h, 0.05, rahmen, I.matt);
  for (let i = 1; i < reihen; i++) b.kasten(0, (h * i) / reihen, -tief + 0.04, br, 0.035, 0.04, rahmen, I.matt);
}
/** Quer stehende Wände bekommen ihre Richtung als Winkel der Normale. */
export const anWand = (b: Bau, x: number, y: number, z: number, nx: number, nz: number, bau: () => void) => b.an(x, y, z, vorn(Math.atan2(nz, nx)), bau);
