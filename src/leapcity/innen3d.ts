import * as THREE from 'three';
import { Bau, type V } from './innenbau';
import { bildEcken, seiten, type BildId } from './gemaelde';
import { Form, ton } from './form3d';
import { moebelForm } from './moebel3d';
import { I, innenStoff, innenUni, lichterSetzen, spiegelBacken, type Lichtquelle } from './innenstoff';
import { BOGEN_AB, FENSTER, FENSTER_X, MOEBEL, REGAL_X, SAAL, STOCK, TUEREN, ZIMMER, oval, raumBei, type RaumId } from './raeume';
import { statueForm } from './leute3d';
import { P } from './posen';
import { DARSTELLER, type Typ } from './typen';

/**
 * Die Häuser von innen, nach Fotos der Räume gebaut. Der Grundriss kommt aus `raeume.ts`, hier steht nur, wie es aussieht.
 * Je Haus ein Netz, dazu eins für die Abgüsse, die erst fertig werden, wenn die Nebenprozesse geliefert haben.
 */
const [BLAU, HELLBLAU, WEISS, GOLD] = ['#a9bfd6', '#bccfe2', '#e6e2d8', '#e2b45c'];
const [G, O] = [I.gold, Math.PI / 2];
/** Blickwinkel → Drehung, mit der die Vorderseite (+z) dorthin zeigt. */
const vorn = (blick: number) => blick - O;
const SCHAUEN = new Set(['stuhl', 'lehnstuhl', 'hocker']);

/** Bild im Rahmen. Vorn ist +z, der Nullpunkt liegt in der Mitte auf der Wand. */
function bild(b: Bau, id: BildId, h: number, rahmen: 'gold' | 'schwarz', oval0 = false) {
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
type Regal = { bogen?: boolean; offen?: boolean; tief?: number; pfosten?: number; fach?: number; versatz?: number; farbe?: string };
function regal(b: Bau, breit: number, h: number, o: Regal = {}) {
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
function feld(b: Bau, x: number, y: number, br: number, h: number, zz = 0.006) { for (const s of [-1, 1]) { b.kasten(x, y + (s * h) / 2, zz, br, 0.018, 0.014, GOLD, G); b.kasten(x + (s * br) / 2, y, zz, 0.018, h, 0.014, GOLD, G); } }
/** Ein Gesims: `profil` sind Punkte [hinaus, hoch], gezogen an einem Weg entlang. */
type Wegpunkt = { x: number; z: number; nx: number; nz: number };
function gesims(b: Bau, weg: readonly Wegpunkt[], profil: readonly (readonly [number, number, string, number])[], rund = true) {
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
const ovalWeg = (n = 14, aus = 0): Wegpunkt[] => { const l: Wegpunkt[] = []; for (const u of [1, -1]) for (let i = 0; i <= n * 2; i++) { const w = -O + (Math.PI * i) / (n * 2); const q = oval(Math.abs(w) > O - 1e-6 ? O - 1e-7 : Math.abs(w), aus); l.push({ x: u * q.x, z: Math.sign(w || 1) * u * q.z, nx: u * q.nx, nz: Math.sign(w || 1) * u * q.nz }); } l.push(l[0]!); return l; };
/** Goldenes Muschelwerk: Schnörkel, die sich um ein Blatt rollen, wie an jedem Pfeiler im Saal. */
function rocaille(): Form {
  const f = new Form(); f.marke = G; const h = (p: readonly V[], r: number) => f.haut(p, p.map((_, i) => { const k = r * (0.5 + 0.5 * Math.sin(((i + 0.6) / p.length) * 3)); return [k, k * 0.8, k * 0.8] as const; }), GOLD, 6);
  for (const s of [-1, 1]) { h([[0, -0.36, 0.04], [s * 0.13, -0.18, 0.1], [s * 0.1, 0.03, 0.14], [s * 0.2, 0.17, 0.12], [s * 0.27, 0.06, 0.1], [s * 0.2, 0.01, 0.12]], 0.05); h([[s * 0.02, -0.12, 0.12], [s * 0.05, 0.1, 0.17], [s * 0.13, 0.28, 0.16], [s * 0.05, 0.33, 0.15]], 0.045); }
  for (let i = -2; i <= 2; i++) f.kugel(0.05, GOLD, [i * 0.055, 0.12 + 0.06 * Math.cos(i), 0.1], [0.6, 2.2, 0.8], [0, 0, -i * 0.28], 7); f.kugel(0.055, GOLD, [0, -0.14, 0.12], [1, 1.5, 0.8], [0, 0, 0], 8);
  return f;
}
/** Gedrechselte Säule aus Radien. */
const drehen = (r: readonly (readonly [number, number])[], n = 9) => new THREE.LatheGeometry(r.map(([a, y]) => new THREE.Vector2(a, y)), n);
/** Fenster in eine Wand, deren Vorderseite +z ist: Laibung, Rahmen, Sprossen, dahinter der Blick hinaus. */
function fenster(b: Bau, br: number, h: number, aus: BildId, rahmen: string, tief = 0.34, reihen = 3, spalten = 2) {
  const [u0, v0, u1, v1] = bildEcken(aus);
  b.viereck([[-br / 2, 0, -tief], [br / 2, 0, -tief], [br / 2, h, -tief], [-br / 2, h, -tief]], [0, 0, 1], '#ffffff', I.fenster, [[u0, v0, 0], [u1, v0, 0], [u1, v1, 1], [u0, v1, 1]]);
  for (const s of [-1, 1]) b.viereck([[s * br * 0.5, 0, 0], [s * br * 0.5, h, 0], [s * br * 0.5, h, -tief], [s * br * 0.5, 0, -tief]], [-s, 0, 0], rahmen, I.matt, [[0, 0, 1], [0, h, 1], [tief, h, 1], [tief, 0, 1]]);
  b.flaeche(-br / 2, -tief, br / 2, 0, h, false, rahmen, I.matt); b.kasten(0, -0.02, -tief / 2 + 0.05, br + 0.16, 0.05, tief + 0.14, rahmen, I.matt);
  for (const s of [-1, 1]) { b.kasten(s * (br / 2 - 0.045), h / 2, -tief + 0.04, 0.09, h, 0.06, rahmen, I.matt); b.kasten(0, s > 0 ? h - 0.045 : 0.045, -tief + 0.04, br, 0.09, 0.06, rahmen, I.matt); b.kasten(s * (br / 2 + 0.06), h / 2, 0.012, 0.12, h + 0.12, 0.05, rahmen, I.matt); } b.kasten(0, h + 0.06, 0.012, br + 0.24, 0.12, 0.05, rahmen, I.matt);
  for (let i = 1; i < spalten; i++) b.kasten(-br / 2 + (br * i) / spalten, h / 2, -tief + 0.045, i * 2 === spalten ? 0.09 : 0.035, h, 0.05, rahmen, I.matt);
  for (let i = 1; i < reihen; i++) b.kasten(0, (h * i) / reihen, -tief + 0.04, br, 0.035, 0.04, rahmen, I.matt);
}
/** Quer stehende Wände bekommen ihre Richtung als Winkel der Normale. */
const anWand = (b: Bau, x: number, y: number, z: number, nx: number, nz: number, bau: () => void) => b.an(x, y, z, vorn(Math.atan2(nz, nx)), bau);

// ---------------------------------------------------------------- Rokokosaal
const SAALRAUM = 1;
function saalBauen(b: Bau): Lichtquelle[] {
  const S = SAAL; const licht: Lichtquelle[] = []; b.raum = SAALRAUM;
  // Boden mit den schwarzen Bändern
  b.flaeche(S.x0, -S.z, S.x1, S.z, 0, true, '#54382a', I.saalboden);
  // Außenwände mit Fenstern
  for (const v of [-1, 1]) {
    const loecher = FENSTER_X.flatMap((x) => [{ u0: x - 1.25, u1: x + 1.25, v0: 0.9, v1: 4.5 }, { u0: x - 1.25, u1: x + 1.25, v0: 6.5, v1: 9.7 }]);
    b.wand((u) => [u, v * S.z], [0, 0, -v], S.x0, S.x1, 0, S.decke, loecher, HELLBLAU, I.matt);
    for (const x of FENSTER_X) for (const [y0, y1] of [[0.9, 4.5], [6.5, 9.7]] as const) { anWand(b, x, y0, v * S.z, 0, -v, () => fenster(b, 2.5, y1 - y0, v > 0 ? 'garten' : 'platz', WEISS, 0.42, 4, 4)); licht.push({ x: 1200 + x, y: (y0 + y1) / 2, z: v * (S.z - 0.1), nx: 0, ny: -0.12, nz: -v, raum: SAALRAUM, tag: y0 > 5 ? 9 : 11, nacht: 0 }); }
    for (const x of REGAL_X) for (const [y0, h] of [[0, S.unter], [S.empore, S.decke - S.empore]] as const) { anWand(b, x, y0, v * 8.9, 0, -v, () => { regal(b, 5.8, h, { versatz: x * 3 + y0 * 7 + v * 31, tief: 0.4 }); b.kasten(0, h / 2, 0.01, 0.1, h - 0.6, 0.03, BLAU, I.matt); }); for (const s of [-1, 1]) b.viereck([[x + s * 2.9, y0, v * 8.9], [x + s * 2.9, y0, v * S.z], [x + s * 2.9, y0 + h, v * S.z], [x + s * 2.9, y0 + h, v * 8.9]], [s, 0, 0], BLAU, I.matt, [[0, 0, 1], [0.9, 0, 1], [0.9, h, 1], [0, h, 1]]); }
  }
  // Stirnseiten
  b.wand((u) => [S.x0, u], [1, 0, 0], -S.z, S.z, 0, S.decke, [], HELLBLAU, I.matt); b.wand((u) => [S.x1, u], [-1, 0, 0], -S.z, S.z, 0, S.decke, [], HELLBLAU, I.matt);
  for (const v of [-1, 1]) for (const [y0, h] of [[0, S.unter], [S.empore, S.decke - S.empore]] as const) { anWand(b, -17.2, y0, v * 4.6, 1, 0, () => regal(b, 5.6, h, { versatz: 60 * v + y0 * 3 })); for (const s of [-1, 1]) b.kasten(-17.6, y0 + h / 2, v * 4.6 + s * 2.79, 0.8, h, 0.02, BLAU, I.matt); }
  // Eingangstür: zwei Flügel mit goldenen Feldern
  b.an(S.x0, 0, 0, -O, () => { b.kasten(0, 1.75, 0.03, 2.5, 3.5, 0.06, WEISS, I.matt); for (const s of [-1, 1]) { b.kasten(s * 0.6, 1.7, 0.07, 1.14, 3.3, 0.05, BLAU, I.matt); feld(b, s * 0.6, 2.35, 0.8, 1.6, 0.1); feld(b, s * 0.6, 0.8, 0.8, 0.9, 0.1); b.kasten(s * 0.09, 1.6, 0.13, 0.03, 0.16, 0.05, GOLD, G); b.kasten(s * 1.32, 1.8, 0.06, 0.16, 3.7, 0.12, WEISS, I.matt); } b.kasten(0, 3.68, 0.08, 2.9, 0.2, 0.18, WEISS, I.matt); });
  b.an(S.x0, 4.3, 0, -O, () => bild(b, 'amalia', 1.05, 'gold')); b.an(S.x0, 7.7, 0, -O, () => bild(b, 'rom', 1.5, 'gold'));
  // Halbhohe Regale am Eingang, von beiden Seiten voll
  for (const v of [-1, 1]) { for (const s of [-1, 1]) anWand(b, -14.8 + s * 0.4, 0, v * 3.4, s, 0, () => regal(b, 3, 2.6, { versatz: s * 9 + v * 77, tief: 0.3 })); b.kasten(-14.8, 2.58, v * 3.4, 0.94, 0.05, 3.1, HELLBLAU, I.matt); for (const s of [-1, 1]) b.kasten(-14.8, 1.3, v * 3.4 + s * 1.49, 0.8, 2.6, 0.02, BLAU, I.matt); }
  // Pfeilerreihe vor der Treppe; auf der Achse die dunkelgrüne Nische mit dem Großherzog
  for (const [m, br] of [[-3.65, 3.9], [2.45, 1.5]] as const) anWand(b, 15.8, 0, m, -1, 0, () => regal(b, br, S.unter, { versatz: m * 13, bogen: br > 2 }));
  b.an(15.8, 0, 0, O, () => { b.kasten(0, S.unter / 2, -0.15, 3.4, S.unter, 0.3, '#1f4a4c', I.matt); b.an(0, 2.55, 0.01, 0, () => bild(b, 'carlaugust', 2.7, 'gold')); for (const s of [-1, 1]) { b.kasten(s * 1.62, S.unter / 2, 0.06, 0.2, S.unter, 0.14, BLAU, I.matt); b.kasten(s * 1.5, S.unter / 2, 0.1, 0.03, S.unter, 0.05, GOLD, G); } b.kasten(0, S.unter - 0.2, 0.08, 3.5, 0.4, 0.16, BLAU, I.matt); });
  b.kasten(16.35, S.unter / 2, -1.2, 0.5, S.unter, 8.8, BLAU, I.matt);
  // Das Oval: gerade Regale, gebogene Regale, dazwischen offene Bögen
  const teil = (p0: readonly (readonly [number, number])[], nx0: (t: number) => readonly [number, number], bau: () => void, len: number) => {
    // Von vorn gesehen läuft x nach rechts; liegt die Linie andersherum, wird sie umgedreht.
    const [ax, az] = nx0(0.5); const [e0, e1] = [p0[0]!, p0[p0.length - 1]!]; const um = (e1[0] - e0[0]) * az - (e1[1] - e0[1]) * ax < 0; const p = um ? [...p0].reverse() : p0; const nx = um ? (t: number) => nx0(1 - t) : nx0;
    // Biegt alles, was `bau` entlang x aufstellt, an der Linie `p` entlang.
    const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1])); const g = l[l.length - 1]!;
    const an = (x: number) => { const u = Math.max(0, Math.min(g, (x / len + 0.5) * g)); let i = 0; while (i < l.length - 2 && l[i + 1]! < u) i++; const k = (u - l[i]!) / (l[i + 1]! - l[i]! || 1); return { x: p[i]![0] + (p[i + 1]![0] - p[i]![0]) * k, z: p[i]![1] + (p[i + 1]![1] - p[i]![1]) * k, t: (i + k) / (p.length - 1) }; };
    b.biegen = (q, n) => { const a = an(q[0]); const [vx, vz] = nx(a.t); const [tx, tz] = [vz, -vx]; return [[a.x + vx * q[2], q[1], a.z + vz * q[2]], [tx * n[0] + vx * n[2], n[1], tz * n[0] + vz * n[2]]]; }; bau(); b.biegen = null;
  };
  for (const v of [-1, 1]) {
    for (const s of [-1, 1]) { anWand(b, 0, 0, v * (S.halb + (s > 0 ? 0 : S.tief)), 0, -v * s, () => { for (const u of [-1, 1]) b.an(u * 1.65, 0, 0, 0, () => regal(b, 3.3, S.unter, { bogen: true, pfosten: 0.32, versatz: u * 21 + v * 5 + s * 47 })); }); }
    for (const u of [-1, 1]) {
      // Kopfseite der geraden Regale: Pfeiler mit Bildern
      anWand(b, u * 3.3, 0, v * (S.halb + S.tief / 2), u, 0, () => { b.kasten(0, S.unter / 2, -0.02, S.tief, S.unter, 0.04, BLAU, I.matt); feld(b, 0, 0.85, S.tief - 0.4, 0.95); feld(b, 0, 3.95, S.tief - 0.4, 0.8); b.kasten(0, 0.09, 0.03, S.tief, 0.18, 0.06, HELLBLAU, I.matt); b.an(0, 2.35, 0.005, 0, () => bild(b, u * v > 0 ? 'rotmantel' : 'greis', 1.12, 'gold', u * v < 0)); });
      const pkt = (aus: number, vonW: number, bisW: number, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const w = vonW + ((bisW - vonW) * i) / n; const q = oval(Math.min(O - 1e-7, w), aus); return [u * q.x, v * q.z] as const; });
      const norm = (vonW: number, bisW: number, s: number) => (t: number) => { const q = oval(Math.min(O - 1e-7, vonW + (bisW - vonW) * t)); return [-u * q.nx * s, -v * q.nz * s] as const; };
      for (const s of [1, -1]) { const len = s > 0 ? 6 : 8.4; const [w0, w1] = [BOGEN_AB, O]; teil(pkt(s > 0 ? 0 : S.tief, w0, w1), norm(w0, w1, s), () => { for (const k of [-1, 1]) b.an((k * len) / 4, 0, 0, 0, () => regal(b, len / 2, S.unter, { bogen: true, pfosten: 0.3, versatz: k * 33 + u * 7 + v * 57 + s * 3 })); }, len); }
      // Wangen des gebogenen Regals am Durchgang
      for (const [w, sx] of [[BOGEN_AB, 1], [O - 1e-7, 0]] as const) { const [p, q] = [oval(w), oval(w, S.tief)]; b.viereck([[u * p.x, 0, v * p.z], [u * q.x, 0, v * q.z], [u * q.x, S.unter, v * q.z], [u * p.x, S.unter, v * p.z]], sx ? [u * p.nz, 0, -v * p.nx] : [-u, 0, 0], BLAU, I.matt, [[0, 0, 1], [S.tief, 0, 1], [S.tief, S.unter, 1], [0, S.unter, 1]]); }
      // Offene Bögen zwischen geradem und gebogenem Regal
      for (const s of [-1, 1]) anWand(b, u * 5.05, 0, v * (S.halb + (s > 0 ? 0 : S.tief)), 0, -v * s, () => regal(b, 3.5, S.unter, { offen: true, bogen: true, pfosten: 0.06, tief: S.tief / 2 }));
    }
  }
  // Die beiden großen Bögen auf der Achse
  for (const u of [-1, 1]) { const p = Array.from({ length: 13 }, (_, i) => { const w = -BOGEN_AB + (2 * BOGEN_AB * i) / 12; const q = oval(Math.abs(w)); return { x: u * q.x, z: Math.sign(w || 1) * q.z, nx: -u * q.nx, nz: -Math.sign(w || 1) * q.nz }; }); const l = p; teil(l.map((q) => [q.x, q.z] as const), (t) => { const i = Math.min(11, Math.floor(t * 12)); const k = t * 12 - i; return [l[i]!.nx + (l[i + 1]!.nx - l[i]!.nx) * k, l[i]!.nz + (l[i + 1]!.nz - l[i]!.nz) * k] as const; }, () => regal(b, 4.4, S.unter, { offen: true, bogen: true, pfosten: 0.12, tief: S.tief }), 4.4); }
  // Oben spannen sich Bögen von Pfeiler zu Pfeiler
  const hh = S.decke - S.empore;
  for (const v of [-1, 1]) for (const s of [-1, 1]) {
    for (const [m, br] of [[-5.25, 3.3], [0, 7.2], [5.25, 3.3]] as const) anWand(b, m, S.empore, v * (S.halb + 0.75 + s * -0.16), 0, -v * s, () => regal(b, br, hh, { offen: true, bogen: true, pfosten: 0.12, tief: 0.32 }));
    for (const u of [-1, 1]) teil(Array.from({ length: 13 }, (_, i) => { const q = oval(Math.min(O - 1e-7, 0.52 + ((O - 0.52) * i) / 12), 0.75 - s * 0.16); return [u * q.x, v * q.z] as const; }), (t) => { const q = oval(Math.min(O - 1e-7, 0.52 + (O - 0.52) * t)); return [-u * q.nx * s, -v * q.nz * s] as const; }, () => b.an(0, S.empore, 0, 0, () => regal(b, 5, hh, { offen: true, bogen: true, pfosten: 0.12, tief: 0.32 })), 5);
  }
  for (const u of [-1, 1]) for (const s of [-1, 1]) teil(Array.from({ length: 13 }, (_, i) => { const w = -0.52 + (1.04 * i) / 12; const q = oval(Math.abs(w), 0.75 - s * 0.16); return [u * q.x, Math.sign(w || 1) * q.z] as const; }), (t) => { const w = -0.52 + 1.04 * t; const q = oval(Math.abs(w)); return [-u * q.nx * s, -Math.sign(w || 1) * q.nz * s] as const; }, () => b.an(0, S.empore, 0, 0, () => regal(b, 4.2, hh, { offen: true, bogen: true, pfosten: 0.12, tief: 0.32 })), 4.2);
  for (const z of [5.4, 1.6]) anWand(b, S.x1 - 0.32, S.empore, z, -1, 0, () => regal(b, 3.7, hh, { versatz: z * 41 }));
  // Emporenkante, darüber und darunter Gesims
  const weg = ovalWeg();
  gesims(b, weg, [[0, S.unter - 0.02, HELLBLAU, I.matt], [0.1, S.unter + 0.03, HELLBLAU, I.matt], [0.1, S.unter + 0.13, GOLD, G], [0.12, S.unter + 0.15, BLAU, I.matt], [0.05, S.unter + 0.22, BLAU, I.matt], [0.05, S.empore - 0.1, GOLD, G], [0.14, S.empore - 0.06, HELLBLAU, I.matt], [0.16, S.empore, HELLBLAU, I.matt], [0, S.empore + 0.004, HELLBLAU, I.matt]]);
  // Platten mit dem ovalen Loch
  const halbAn = (x: number) => { const a = Math.abs(x); return a <= S.gerade ? S.halb : a >= S.gerade + S.bogen ? 0 : S.halb * Math.sqrt(1 - ((a - S.gerade) / S.bogen) ** 2); };
  const xs = [...new Set([S.x0, -15, ...Array.from({ length: 49 }, (_, i) => { const k = -1 + i / 24; return Math.sign(k) * (S.gerade + S.bogen * Math.sin((Math.abs(k) * O))) ; }), -S.gerade, S.gerade, 14, S.treppe, S.x1])].sort((p, q) => p - q);
  const platte = (y: number, oben: boolean, f: string, m: number, loch: boolean) => { for (let i = 0; i < xs.length - 1; i++) { const [x0, x1] = [xs[i]!, xs[i + 1]!]; for (const v of [-1, 1]) { const [a, c] = [halbAn(x0 + 1e-6), halbAn(x1 - 1e-6)]; const zu = loch && x0 >= S.treppe - 0.01; const q = (za: number, zb: number, zc: number, zd: number) => b.viereck([[x0, y, za], [x1, y, zb], [x1, y, zc], [x0, y, zd]], [0, oben ? 1 : -1, 0], f, m, [[x0, za, 1], [x1, zb, 1], [x1, zc, 1], [x0, zd, 1]]); if (zu && v < 0) { q(-S.z, -S.z, -7.2, -7.2); q(-1, -1, 0, 0); } else q(v * a, v * c, v * S.z, v * S.z); } } };
  platte(S.unter, false, WEISS, I.stuck, true); platte(S.empore, true, '#61432e', I.dielen, true); platte(S.decke, false, WEISS, I.stuck, false);
  // Rand des Treppenlochs
  b.wand((u) => [S.treppe, u], [1, 0, 0], -7.2, -1, S.unter, S.empore, [], WEISS, I.matt); b.wand((u) => [u, -1], [0, 0, -1], S.treppe, S.x1, S.unter, S.empore, [], WEISS, I.matt); b.wand((u) => [u, -7.2], [0, 0, 1], S.treppe, S.x1, S.unter, S.empore, [], WEISS, I.matt);
  // Deckengesims, Kehle und das große Gemälde
  gesims(b, weg, [[0, S.decke, HELLBLAU, I.matt], [0.12, S.decke + 0.05, GOLD, G], [0.14, S.decke + 0.1, WEISS, I.stuck], [0.1, S.decke + 0.5, WEISS, I.stuck], [0.25, S.decke + 0.95, WEISS, I.stuck], [0.55, S.decke + 1.3, WEISS, I.stuck], [0.95, S.decke + 1.5, GOLD, G], [1.02, S.decke + 1.53, WEISS, I.stuck], [1.3, S.decke + 1.55, WEISS, I.stuck]]);
  { const [y, k] = [S.decke + 1.56, 48]; const [u0, v0, u1, v1] = bildEcken('genius'); const e = (i: number, r: number): readonly [V, V] => { const a = (i / k) * 6.28319; const q = oval(Math.min(O - 1e-7, Math.acos(Math.min(1, Math.abs(Math.cos(a))))), 0); const [sx, sz] = [Math.sign(Math.cos(a)) || 1, Math.sign(Math.sin(a)) || 1]; const [x, z] = [sx * q.x * r, sz * q.z * r]; return [[x, y, z], [(u0 + u1) / 2 + (z / 3.55) * 0.5 * (u1 - u0), (v0 + v1) / 2 + (x / 11.4) * 0.5 * (v1 - v0), 1]]; };
    // Ringsum Stuck, in der Mitte das Bild: ein Oval für sich, quer zur Länge des Saals
    for (let i = 0; i < k; i++) { const [a, c] = [e(i, 0.9), e(i + 1, 0.9)]; b.viereck([[0, y, 0], a[0], c[0], [0, y, 0]], [0, -1, 0], WEISS, I.stuck, [[0, 0, 1], [a[0][0], a[0][2], 1], [c[0][0], c[0][2], 1], [0, 0, 1]]); }
    for (let i = 0; i < k; i++) { const [p, q] = [(i / k) * 6.28319, ((i + 1) / k) * 6.28319]; const [ra, rb] = [4.1, 2.35]; const pt = (w: number, r = 1): V => [Math.cos(w) * ra * r, y - 0.03, Math.sin(w) * rb * r]; const uv = (w: number): V => [(u0 + u1) / 2 + Math.cos(w) * (u1 - u0) * 0.5, (v0 + v1) / 2 - Math.sin(w) * (v1 - v0) * 0.5, 1]; const m: V = [(u0 + u1) / 2, (v0 + v1) / 2, 1]; b.viereck([[0, y - 0.03, 0], pt(p), pt(q), [0, y - 0.03, 0]], [0, -1, 0], '#ffffff', I.bild, [m, uv(p), uv(q), m]); b.viereck([pt(p), pt(q), pt(q, 1.05), pt(p, 1.05)].map((r) => [r[0], y - 0.05, r[2]] as V) as unknown as [V, V, V, V], [0, -1, 0], GOLD, G, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]); } }
  // Stuckranken in der Kehle
  for (let i = 0; i < 20; i++) { const w = -Math.PI + (i / 20) * 6.28319; const q = oval(Math.min(O - 1e-7, Math.acos(Math.abs(Math.cos(w)))), -0.35); const [sx, sz] = [Math.cos(w) < 0 ? -1 : 1, Math.sin(w) < 0 ? -1 : 1]; b.an(sx * q.x, S.decke + 0.85, sz * q.z, vorn(Math.atan2(-sz * q.nz, -sx * q.nx)), () => { const f = rocaille(); b.netz(f.fertig(), new THREE.Matrix4().makeScale(1.1, 1.1, 0.7), { farbe: WEISS, marke: I.stuck }); }); }
  // Muschelwerk unter der Emporenkante, Lampen an langen Armen
  const orte: [number, number, number, number][] = [];
  for (const v of [-1, 1]) for (const u of [-1, 1]) { orte.push([u * 3.3, v * S.halb, 0, -v], [u * 6.8, v * S.halb, 0, -v]); for (const w of [1.02, BOGEN_AB]) { const q = oval(w); orte.push([u * q.x, v * q.z, -u * q.nx, -v * q.nz]); } } for (const v of [-1, 1]) orte.push([0, v * S.halb, 0, -v]);
  orte.forEach(([x, z, nx, nz]) => anWand(b, x, S.unter - 0.42, z, nx, nz, () => b.form(rocaille(), 1.25)));
  for (const v of [-1, 1]) for (const u of [-1, 1]) anWand(b, u * 5, S.empore + 0.95, v * (S.halb + 0.1), 0, -v, () => { const f = new Form(); f.marke = I.metall; f.haut([[0, 0, 0], [0, 0.42, 0.2], [0, 0.5, 0.75], [0, 0.32, 1.1]], [[0.014, 0.014, 0.014], [0.012, 0.012, 0.012], [0.012, 0.012, 0.012], [0.012, 0.012, 0.012]], '#6a5630', 6); f.rolle(0.05, 0.05, 0.08, '#8a6a30', [0, 0.28, 1.1]); f.marke = I.lampe; f.rolle(0.045, 0.045, 0.24, '#fff1d0', [0, 0.12, 1.1]).kugel(0.045, '#fff1d0', [0, 0, 1.1]); b.form(f); });
  for (const v of [-1, 1]) for (const x of [-5, 5]) licht.push({ x: 1200 + x, y: S.empore + 1, z: v * 2.5, nx: 0, ny: -1, nz: 0, raum: SAALRAUM, tag: -1, nacht: 9 });
  for (const v of [-1, 1]) for (const x of [-13, 0, 13]) { licht.push({ x: 1200 + x, y: S.unter - 0.5, z: v * 7, nx: 0, ny: -1, nz: 0, raum: SAALRAUM, tag: -1, nacht: 7 }); b.an(x, S.unter, v * 7, 0, () => { const f = new Form(); f.marke = I.metall; f.rolle(0.012, 0.012, 0.4, '#8a6a30', [0, -0.2, 0], [0, 0, 0], 6); f.marke = I.lampe; f.kugel(0.13, '#fff1d0', [0, -0.48, 0], [1, 0.9, 1], [0, 0, 0], 14); b.form(f); }); }
  // Oben brennt das Licht am Gemälde
  licht.push({ x: 1200, y: S.empore + 1.4, z: 0, nx: 0, ny: 1, nz: 0, raum: SAALRAUM, tag: 6, nacht: 0 }, { x: 1200, y: S.decke - 0.6, z: 0, nx: 0, ny: -1, nz: 0, raum: SAALRAUM, tag: -1, nacht: 12 });
  // Treppe
  for (let i = 0; i < 28; i++) { const [y, z] = [((i + 1) * S.empore) / 28, 2.8 - (i + 0.5) * (10 / 28)]; b.kasten((S.treppe + S.x1) / 2, y - 0.02, z, S.x1 - S.treppe, 0.04, 0.39, '#7a4c2a', I.holz); b.kasten((S.treppe + S.x1) / 2, y - 0.12, z + 0.17, S.x1 - S.treppe, 0.2, 0.02, BLAU, I.matt); }
  return licht;
}

// ---------------------------------------------------------------- Goethes Wohnhaus
type Kleid = { wand: string; muster: number; boden: string; bodenart: number; decke: string; leiste: string };
const KLEID: Readonly<Record<string, Kleid>> = {
  urbino: { wand: '#8a9c8a', muster: I.urbino, boden: '#5c3f2a', bodenart: I.dielen, decke: '#dcd8cc', leiste: '#e4dcc6' },
  juno: { wand: '#7291b2', muster: I.juno, boden: '#604029', bodenart: I.dielen, decke: '#cfcdc4', leiste: '#e2d8be' },
  gelb: { wand: '#dcb452', muster: I.gelb, boden: '#604029', bodenart: I.dielen, decke: '#e6e0d0', leiste: '#ece3cb' },
  decken: { wand: '#a9b7a0', muster: I.gelb, boden: '#5c3f2a', bodenart: I.dielen, decke: '#ece8dc', leiste: '#ece6d6' },
  majolika: { wand: '#8fb0b4', muster: I.gelb, boden: '#5c3f2a', bodenart: I.dielen, decke: '#e2ded0', leiste: '#ece6d6' },
  sammlung: { wand: '#b39a84', muster: I.gelb, boden: '#5c3f2a', bodenart: I.dielen, decke: '#e2ded0', leiste: '#ece6d6' },
  treppe: { wand: '#dccfae', muster: I.matt, boden: '#b0a894', bodenart: I.stuck, decke: '#ece8dc', leiste: '#b9ae96' },
  buesten: { wand: '#44597e', muster: I.gelb, boden: '#523826', bodenart: I.dielen, decke: '#dcd8cc', leiste: '#b0694a' },
  garten: { wand: '#a8bca6', muster: I.gelb, boden: '#6a4a32', bodenart: I.dielen, decke: '#e6e2d6', leiste: '#ece6d6' },
  arbeit: { wand: '#a3b096', muster: I.wand, boden: '#aca28c', bodenart: I.hell, decke: '#e4e0d2', leiste: '#c9bd9f' },
  kammer: { wand: '#b4ae88', muster: I.wand, boden: '#c4b9a0', bodenart: I.hell, decke: '#e4e0d2', leiste: '#d2c6a8' },
  buecher: { wand: '#c6bfa8', muster: I.matt, boden: '#b8ab8e', bodenart: I.hell, decke: '#e4e0d2', leiste: '#d2c6a8' },
};
/** Wo die Wand dünn ist, liegt ihre Oberfläche eine halbe Wandstärke im Zimmer. Hier stehen die Seiten ohne diesen Versatz: x0, x1, z0, z1. */
const MASSIV: Readonly<Record<string, string>> = { urbino: 'wn', juno: 'n', gelb: 'n', decken: 'n', majolika: 'n', sammlung: 'on', treppe: 'ws', buesten: 'o', garten: 's', arbeit: 's', kammer: 'os', buecher: 'won' };
export const innenrand = (id: string) => { const q = ZIMMER.find((r) => r.id === id)!; const m = MASSIV[id]!; return { x0: q.x0 - 1200 + (m.includes('w') ? 0 : 0.2), x1: q.x1 - 1200 - (m.includes('o') ? 0 : 0.2), z0: q.z0 - 400 + (m.includes('n') ? 0 : 0.2), z1: q.z1 - 400 - (m.includes('s') ? 0 : 0.2) }; };
function goetheBauen(b: Bau): Lichtquelle[] {
  const licht: Lichtquelle[] = [];
  ZIMMER.forEach((q, nr) => {
    const k = KLEID[q.id]!; const r = innenrand(q.id); const raum = 10 + nr; b.raum = raum; const y1 = q.y + q.h; const treppe = q.id === 'treppe';
    const [mx, mz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const quer = nx === 0; const fest = quer ? (nz > 0 ? r.z0 : r.z1) : nx > 0 ? r.x0 : r.x1; const [u0, u1] = quer ? [r.x0, r.x1] : [r.z0, r.z1];
      const tueren = TUEREN.filter((t) => t.quer === quer && Math.abs((quer ? t.z - 400 : t.x - 1200) - fest) < 0.3).map((t) => ({ u: quer ? t.x - 1200 : t.z - 400, t })).filter((t) => t.u > u0 && t.u < u1);
      const fen = FENSTER.filter((f) => f.x > 1100 && raumBei(f.x, f.z) === 'goethe' && (quer ? f.nz === -nz && Math.abs(f.z - 400 - fest) < 0.3 && f.x - 1200 > u0 && f.x - 1200 < u1 : f.nx === -nx && Math.abs(f.x - 1200 - fest) < 0.3 && f.z - 400 > u0 && f.z - 400 < u1));
      b.wand((u) => (quer ? [u, fest] : [fest, u]), [nx, 0, nz], u0, u1, q.y, y1, [...tueren.map(({ u, t }) => ({ u0: u - t.b / 2, u1: u + t.b / 2, v0: t.y, v1: t.y + t.h })), ...fen.map((f) => { const u = quer ? f.x - 1200 : f.z - 400; return { u0: u - f.b / 2, u1: u + f.b / 2, v0: f.y0, v1: f.y1 }; })], k.wand, k.muster);
      for (const f of fen) {
        const [x, z] = quer ? [f.x - 1200, fest] : [fest, f.z - 400];
        anWand(b, x, f.y0, z, nx, nz, () => { fenster(b, f.b, f.y1 - f.y0, f.nz < 0 ? 'platz' : 'garten', k.leiste); if (['juno', 'gelb', 'urbino'].includes(q.id)) for (const s of [-1, 1]) { const st = new Form(); st.marke = I.stoff; for (let i = 0; i < 4; i++) { const x = s * (f.b / 2 + 0.02 + i * 0.075); st.haut([[x, f.y1 - f.y0 + 0.2, 0.09], [x - s * 0.03 * i, 1.15, 0.1 + (i & 1) * 0.02], [x + s * 0.01 * i, -0.62, 0.09]], [[0.05, 0.05, 0.035], [0.038, 0.045, 0.035], [0.05, 0.045, 0.035]], '#e4dcc8', 8); } b.form(st); } });
        licht.push({ x: 1200 + x + nx * 0.05, y: (f.y0 + f.y1) / 2, z: 400 + z + nz * 0.05, nx, ny: -0.1, nz, raum, tag: 2.7 * f.b * (f.y1 - f.y0) * (treppe ? 0.9 : 0.36), nacht: 0 });
      }
      // Türrahmen, jede Seite im Licht ihres Zimmers
      for (const { u, t } of tueren) anWand(b, quer ? u : fest, t.y, quer ? fest : u, nx, nz, () => { const kl = k.leiste; for (const s of [-1, 1]) { b.kasten(s * (t.b / 2 + 0.08), t.h / 2 + 0.05, 0.02, 0.2, t.h + 0.1, 0.09, kl, q.id === 'buesten' ? I.marmor : I.matt); b.kasten(s * (t.b / 2 + 0.17), t.h / 2 + 0.08, 0.03, 0.04, t.h + 0.2, 0.12, ton(kl, 1.15), q.id === 'buesten' ? I.marmor : I.matt); b.viereck([[s * t.b * 0.5, 0, 0], [s * t.b * 0.5, t.h, 0], [s * t.b * 0.5, t.h, -0.2], [s * t.b * 0.5, 0, -0.2]], [-s, 0, 0], kl, I.matt, [[0, 0, 1], [0, t.h, 1], [0.2, t.h, 1], [0.2, 0, 1]]); } b.kasten(0, t.h + 0.08, 0.02, t.b + 0.36, 0.2, 0.09, kl, q.id === 'buesten' ? I.marmor : I.matt); b.kasten(0, t.h + 0.2, 0.04, t.b + 0.5, 0.06, 0.16, ton(kl, 1.15), I.matt); b.flaeche(-t.b / 2, -0.2, t.b / 2, 0, t.h, false, kl, I.matt); b.flaeche(-t.b / 2, -0.2, t.b / 2, 0, 0.003, true, '#5e3a22', I.holz); });
      // Sockelleiste mit Lücken an den Türen, Gesims unter der Decke
      let ab = u0; for (const e of [...tueren.map(({ u, t }) => [u - t.b / 2 - 0.19, u + t.b / 2 + 0.19] as const).sort((c, d) => c[0] - d[0]), [u1, u1] as const]) { const [m, l] = [(ab + e[0]) / 2, e[0] - ab]; if (l > 0.02) anWand(b, quer ? m : fest, q.y, quer ? fest : m, nx, nz, () => { b.kasten(0, 0.1, 0.012, l, 0.2, 0.03, k.leiste, q.id === 'buesten' ? I.marmor : I.matt); }); ab = e[1]; }
      const w: Wegpunkt[] = [u0, u1].map((u) => ({ x: quer ? u : fest, z: quer ? fest : u, nx: -nx, nz: -nz })); gesims(b, w, [[0, y1 - 0.26, k.decke, I.stuck], [0.04, y1 - 0.24, k.decke, I.stuck], [0.05, y1 - 0.17, k.decke, I.stuck], [0.15, y1 - 0.08, k.decke, I.stuck], [0.17, y1 - 0.03, k.decke, I.stuck], [0.26, y1, k.decke, I.stuck]], false);
    }
    // Decke mit Rahmen und Rosette
    b.flaeche(r.x0, r.z0, r.x1, r.z1, y1, false, k.decke, I.stuck, mx, mz);
    if (!['kammer', 'buecher', 'arbeit'].includes(q.id)) for (const d of q.id === 'decken' ? [0.7, 0.95, 1.7] : [0.75, 0.9]) for (const s of [-1, 1]) { b.kasten(mx, y1 - 0.02, s > 0 ? r.z1 - d : r.z0 + d, r.x1 - r.x0 - d * 2, 0.05, 0.07, ton(k.decke, 0.94), I.stuck); b.kasten(s > 0 ? r.x1 - d : r.x0 + d, y1 - 0.02, mz, 0.07, 0.05, r.z1 - r.z0 - d * 2, ton(k.decke, 0.94), I.stuck); }
    if (['juno', 'gelb', 'decken', 'urbino'].includes(q.id)) b.an(mx, y1, mz, 0, () => { const f = new Form(); f.marke = I.stuck; const c = ton(k.decke, 0.92); for (const [rr, d] of [[0.95, 0.045], [0.62, 0.035], [0.2, 0.05]] as const) f.rein(new THREE.TorusGeometry(rr, d, 6, 44), c, [0, -0.02, 0], [O, 0, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; f.kugel(0.13, c, [Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42], [1.4, 0.3, 0.55], [0, -a, 0], 8).kugel(0.09, c, [Math.cos(a + 0.26) * 0.78, -0.02, Math.sin(a + 0.26) * 0.78], [1, 0.35, 0.8], [0, -a, 0], 7); } b.form(f, q.id === 'decken' ? 1.25 : 1); });
    // Böden
    if (treppe) {
      b.flaeche(r.x0, 3.5, r.x1, r.z1, 0, true, k.boden, k.bodenart); b.flaeche(r.x0, r.z0, r.x1, 3.5, STOCK, true, k.boden, k.bodenart); b.flaeche(-5, 3.5, r.x1, 9.5, STOCK, true, k.boden, k.bodenart);
      b.wand((u) => [-5, u], [-1, 0, 0], 3.5, 9.5, 0, STOCK, [], '#cfc4a6', I.matt); b.wand((u) => [u, 9.5], [0, 0, 1], -5, r.x1, 0, STOCK, [], '#cfc4a6', I.matt); for (const [nx, x] of [[1, r.x0], [-1, r.x1]] as const) b.wand((u) => [x, u], [nx, 0, 0], 3.5, r.z1, 0, STOCK, [], k.wand, I.matt); b.wand((u) => [u, r.z1], [0, 0, -1], r.x0, r.x1, 0, STOCK, [], k.wand, I.matt);
      // Die Treppe steigt so flach, wie Goethe sie nach seiner Italienreise bauen ließ.
      for (let i = 0; i < 16; i++) { const [y, z] = [((i + 1) * STOCK) / 16, 9.5 - (i + 0.5) * 0.375]; b.kasten(-6.9, y / 2, z, 3.8, y, 0.376, '#bdb39a', I.stuck); b.kasten(-6.9, y - 0.02, z + 0.02, 3.8, 0.045, 0.42, '#8a6a48', I.holz); }
      b.an(-6.9, 0, r.z1, Math.PI, () => { b.kasten(0, 1.45, 0.05, 1.9, 2.9, 0.1, '#5c4028', I.holz); for (const s of [-1, 1]) for (const y of [0.75, 2.05]) b.kasten(s * 0.46, y, 0.11, 0.7, 1.05, 0.04, '#6e4c30', I.holz); for (const s of [-1, 1]) b.kasten(s * 1.06, 1.5, 0.06, 0.2, 3.1, 0.14, k.leiste, I.matt); b.kasten(0, 3.05, 0.06, 2.4, 0.2, 0.16, k.leiste, I.matt); b.kasten(0.12, 1.35, 0.15, 0.05, 0.14, 0.05, GOLD, G); });
      b.an(-2.2, STOCK + 0.004, 0.95, 0, () => b.viereck([[-0.95, 0, 0.3], [0.95, 0, 0.3], [0.95, 0, -0.3], [-0.95, 0, -0.3]], [0, 1, 0], '#c69a62', I.salve, [[-0.95, -0.3, 1], [0.95, -0.3, 1], [0.95, 0.3, 1], [-0.95, 0.3, 1]]));
    } else { b.flaeche(r.x0, r.z0, r.x1, r.z1, q.y, true, k.boden, k.bodenart, 0, r.z0); if (k.bodenart === I.dielen) for (const s of [-1, 1]) { b.kasten(mx, q.y - 0.004, s > 0 ? r.z1 - 1 : r.z0 + 1, r.x1 - r.x0 - 1.9, 0.014, 0.2, ton(k.boden, 0.8), I.holz); b.kasten(s > 0 ? r.x1 - 1 : r.x0 + 1, q.y - 0.004, mz, 0.2, 0.014, r.z1 - r.z0 - 1.9, ton(k.boden, 0.8), I.holz); } }
    // Abends brennt in jedem Zimmer ein Licht.
    licht.push({ x: 1200 + mx, y: y1 - 1.1, z: 400 + mz, nx: 0, ny: -1, nz: 0, raum, tag: -1, nacht: 9 });
    b.an(mx, y1, mz, 0, () => { if (q.id === 'buecher') return; const f = new Form(); f.marke = I.metall; f.rolle(0.012, 0.012, 0.7, '#7a5c2a', [0, -0.35, 0], [0, 0, 0], 6); f.rein(new THREE.TorusGeometry(0.28, 0.014, 6, 30), '#8a6a30', [0, -0.78, 0], [O, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.0472; f.marke = I.metall; f.rolle(0.03, 0.02, 0.03, '#8a6a30', [Math.cos(a) * 0.28, -0.76, Math.sin(a) * 0.28], [0, 0, 0], 8); f.marke = I.gips; f.rolle(0.012, 0.012, 0.12, '#f3ecd8', [Math.cos(a) * 0.28, -0.69, Math.sin(a) * 0.28], [0, 0, 0], 6); f.marke = I.lampe; f.kugel(0.018, '#ffd890', [Math.cos(a) * 0.28, -0.61, Math.sin(a) * 0.28], [1, 1.9, 1], [0, 0, 0], 7); } b.form(f); });
  });
  // Bilder: [Zimmer, Seite, Ort entlang der Wand, Höhe der Mitte über dem Boden, Bild, Bildhöhe, Rahmen]
  const haengen = (id: string, seite: 'n' | 's' | 'w' | 'o', u: number, y: number, was: BildId, h: number, rahmen: 'gold' | 'schwarz' = 'gold') => { const r = innenrand(id); b.raum = 10 + ZIMMER.findIndex((q) => q.id === id); const [x, z, nx, nz] = seite === 'n' ? [u, r.z0, 0, 1] : seite === 's' ? [u, r.z1, 0, -1] : seite === 'w' ? [r.x0, u, 1, 0] : [r.x1, u, -1, 0]; anWand(b, x, STOCK + y, z, nx, nz, () => bild(b, was, h, rahmen)); };
  haengen('juno', 's', -10.8, 2.35, 'hochzeit', 1.5, 'schwarz'); haengen('juno', 's', -6.9, 2.3, 'tempel', 0.85, 'schwarz'); haengen('juno', 'o', -5.2, 3.52, 'putten', 0.68, 'schwarz'); haengen('juno', 'o', -2.9, 2.75, 'see', 0.62, 'schwarz'); haengen('juno', 'w', -5.2, 3.52, 'putten', 0.68, 'schwarz'); haengen('juno', 'w', -2.4, 2.4, 'rom', 0.8, 'schwarz');
  for (const s of [-1, 1]) { b.raum = 10 + ZIMMER.findIndex((q) => q.id === 'juno'); anWand(b, -10.8 + s * 1.98, STOCK + 2.35, -0.2, 0, -1, () => { const f = new Form(); f.marke = I.stoff; for (let i = -2; i <= 2; i++) f.haut([[i * 0.075, 0.95, 0.09], [i * 0.07, 0, 0.1 + (i & 1) * 0.02], [i * 0.085, -0.98, 0.09]], [[0.05, 0.05, 0.04], [0.045, 0.05, 0.04], [0.055, 0.05, 0.04]], '#1f4a34', 8); b.form(f); }); }
  haengen('urbino', 's', -18, 2.5, 'herzog', 1.5); haengen('urbino', 'w', -4.8, 2.3, 'tempel', 0.95); haengen('urbino', 'o', -2.4, 2.3, 'see', 0.8);
  haengen('gelb', 's', 1.4, 2.4, 'rom', 1.1); haengen('gelb', 'w', -2.4, 2.35, 'see', 0.75); haengen('gelb', 'o', -2.2, 2.35, 'tempel', 0.75); haengen('decken', 's', 7.2, 2.35, 'see', 1); haengen('decken', 'o', -2.4, 2.3, 'blatt', 0.8); haengen('majolika', 'w', -2.4, 2.3, 'rom', 0.75); haengen('sammlung', 's', 19.4, 2.35, 'farbkreis', 1.1, 'schwarz'); haengen('sammlung', 's', 17.2, 2.3, 'blatt', 0.75, 'schwarz'); haengen('sammlung', 's', 22, 2.3, 'tempel', 0.8); haengen('sammlung', 'o', -5, 2.3, 'greis', 1);
  haengen('garten', 'w', 12, 2, 'amalia', 0.95); haengen('garten', 'o', 14, 2, 'rom', 0.7); haengen('kammer', 'w', 13.6, 2, 'blatt', 0.5, 'schwarz'); haengen('arbeit', 'n', 9.6, 2.1, 'blatt', 0.55, 'schwarz');
  // Spiegel mit Goldrahmen zwischen den Fenstern des Arbeitszimmers, Pflanzen auf den Fensterbrettern
  b.raum = 10 + ZIMMER.findIndex((q) => q.id === 'arbeit'); anWand(b, 11.8, STOCK + 2.05, 16.4, 0, -1, () => { b.kasten(0, 0, 0.03, 0.72, 1.25, 0.06, GOLD, G); b.kasten(0, 0, 0.066, 0.56, 1.08, 0.01, '#cfd8dc', I.glas); });
  for (const x of [9.7, 10.3, 13.4, 13.9]) b.an(x, STOCK + 0.85, 16.36, 0, () => { const f = new Form(); f.marke = I.stuck; f.rolle(0.1, 0.075, 0.16, '#a8563a', [0, 0.08, 0]); f.marke = I.matt; for (let i = 0; i < 16; i++) { const a = i * 2.4; f.kugel(0.075, ['#5f8a3e', '#47702e', '#7fa04c'][i % 3]!, [Math.cos(a) * 0.08, 0.24 + i * 0.016, Math.sin(a) * 0.08], [1, 0.35, 0.7], [0, a, 0.5], 6); } b.form(f); });
  return licht;
}

// ---------------------------------------------------------------- Abgüsse
const ohne = (t: Typ): Typ => { const q = { ...t }; delete q.extras; delete q.hut; return q; };
const kurz = (t: Typ, l: Partial<Typ['leib']>): Typ => ({ ...ohne(t), leib: { ...t.leib, ...l } });
type Kopf = 'goethe' | 'schiller' | 'liszt' | 'dame' | 'antik' | 'zeus';
const KOEPFE: Readonly<Record<Kopf, Typ>> = { goethe: kurz(DARSTELLER.Goethe, { haar: 'kurz' }), schiller: ohne(DARSTELLER.Schiller), liszt: kurz(DARSTELLER.Wieland, { oben: 'kleid', haar: 'locken' }), dame: kurz(DARSTELLER['Anna Amalia'], { haar: 'dutt' }), antik: kurz(DARSTELLER.Mika, { oben: 'kleid', haar: 'locken', alter: 0 }), zeus: kurz(DARSTELLER.Schiller, { oben: 'kleid', alter: 0.9, breit: 1.1 }) };
/** Behält nur, was `darf` erlaubt: So wird aus einer ganzen Figur eine Büste. */
function schneiden(g: THREE.BufferGeometry, darf: (x: number, y: number, z: number) => boolean): THREE.BufferGeometry {
  const [p, n] = [g.attributes['position']!, g.attributes['normal']!]; const [pp, nn]: [number[], number[]] = [[], []];
  for (let i = 0; i < p.count; i += 3) { let ja = true; for (let j = 0; j < 3; j++) ja &&= darf(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); if (ja) for (let j = 0; j < 3; j++) { pp.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); nn.push(n.getX(i + j), n.getY(i + j), n.getZ(i + j)); } }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.dispose(); return e;
}
const GIPS = { farbe: '#efece4', marke: I.gips }; const BRONZE = { farbe: '#6a5236', marke: I.bronze };
/** Sockel, wie sie im Saal vor den Regalen stehen. */
function sockel(b: Bau, br: number, h: number, f = WEISS, m: number = I.matt) { b.kasten(0, 0.1, 0, br, 0.2, br, f, m); b.kasten(0, 0.23, 0, br - 0.07, 0.06, br - 0.07, f, m); b.kasten(0, h / 2 + 0.1, 0, br - 0.13, h - 0.2, br - 0.13, f, m); b.kasten(0, h - 0.07, 0, br - 0.05, 0.06, br - 0.05, f, m); b.kasten(0, h - 0.02, 0, br, 0.05, br, f, m); }
async function gipse(raum: RaumId, b: Bau) {
  const holen = new Map<Kopf, THREE.BufferGeometry>();
  const [mx, mz] = raum === 'saal' ? [1200, 0] : [1200, 400];
  const ort = (x: number, y: number, z: number) => (raum === 'saal' ? SAALRAUM : 10 + Math.max(0, ZIMMER.findIndex((q) => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1 && y > q.y - 1)));
  const kopf = async (k: Kopf) => { if (!holen.has(k)) holen.set(k, schneiden(await statueForm(KOEPFE[k], P({ al: [0, 0.02, 0], ar: [0, 0.02, 0] }), I.gips, '#ffffff', 0.72), (x, y) => y > 1.3 + Math.abs(x) * 0.32 && Math.abs(x) < 0.21)); return holen.get(k)!; };
  const bueste = (g: THREE.BufferGeometry, h: number, s: number, st = GIPS) => { b.netz(g.clone(), new THREE.Matrix4().makeScale(s, s, s).setPosition(0, h - 1.2 * s, 0), st); const f = new Form(); f.marke = st.marke; f.rein(drehen([[0.001, 0], [0.115, 0], [0.115, 0.03], [0.07, 0.05], [0.055, 0.09], [0.09, 0.13], [0.15, 0.2], [0.12, 0.24], [0.001, 0.25]], 22), st.farbe, [0, h, 0], [0, 0, 0], [s, s * 0.72, s]); b.form(f); };
  let i = 0;
  for (const m of MOEBEL) {
    if (raumBei(m.x, m.z) !== raum) continue;
    const reihe: readonly Kopf[] = ['goethe', 'schiller', 'liszt', 'dame', 'antik', 'zeus'];
    b.raum = ort(m.x, m.y0, m.z); const an = (bau: () => void) => b.an(m.x - mx, m.y0, m.z - mz, vorn(m.w), bau);
  // `an` läuft sofort, Figuren kommen aber erst später: Deshalb wird erst geholt, dann gestellt.
    if (['bueste', 'goethebueste', 'schillerbueste', 'zeus', 'antinous'].includes(m.stueck)) { const k: Kopf = m.stueck === 'goethebueste' ? 'goethe' : m.stueck === 'schillerbueste' ? 'schiller' : m.stueck === 'zeus' ? 'zeus' : m.stueck === 'antinous' ? 'antik' : reihe[i++ % 6]!; const g = await kopf(k); const gross = m.stueck === 'zeus' || m.stueck === 'antinous'; const hs = gross ? 1.25 : 1.4; an(() => { sockel(b, m.b, hs, raum === 'saal' ? WEISS : '#a9b2bb'); bueste(g, hs, gross ? 2 : 1.45); }); }
    else if (m.stueck === 'juno') {
      const g = schneiden(await statueForm(KOEPFE.dame, P({}), I.gips, '#ffffff', 1.5), (x, y, z) => y > 1.47 && (y > 1.555 || Math.hypot(x, z) < 0.068));
      an(() => {
        b.kasten(0, 0.1, 0, 1.05, 0.2, 1.05, '#8ba0b8', I.matt); b.kasten(0, 0.62, 0, 0.92, 0.9, 0.92, '#8ba0b8', I.matt); b.kasten(0, 0.6, 0.465, 0.66, 0.66, 0.02, '#7c92ac', I.matt); b.kasten(0, 1.1, 0, 1.05, 0.08, 1.05, '#8ba0b8', I.matt);
        const s = 4.3; const y = (q: number) => 1.42 + (q - 1.5) * s; b.netz(g, new THREE.Matrix4().makeScale(s, s, s).setPosition(0, 1.42 - 1.5 * s, 0), GIPS);
        const f = new Form(); f.marke = I.gips; const c = GIPS.farbe; f.rein(drehen([[0.001, 0], [0.42, 0], [0.42, 0.05], [0.33, 0.09], [0.3, 0.15], [0.34, 0.19], [0.3, 0.24], [0.27, 0.34], [0.25, 0.5]], 34), c, [0, 1.14, 0]);
        // Das hohe Diadem: vorn am höchsten, an den Schläfen läuft es aus. Unten ein Perlenrand, darüber ein Kranz von Blättern.
        const p = (a: number, h: number): V => { const r = 0.35 + h * 0.16; return [Math.sin(a) * r * 0.98, y(1.735) + h - Math.abs(a) * 0.05, Math.cos(a) * r * 1.12 - 0.02]; }; const hoch = (a: number) => 0.06 + 0.34 * Math.cos(a * 0.92) ** 0.7;
        for (let j = 0; j < 30; j++) { const [a0, a1] = [-1.6 + (j * 3.2) / 30, -1.6 + ((j + 1) * 3.2) / 30]; for (const innen of [0, 1]) { const q = (a: number, h: number): V => { const e = p(a, h); return innen ? [e[0] * 0.9, e[1], e[2] * 0.9] : e; }; const n = (a: number): V => (innen ? [-Math.sin(a), 0, -Math.cos(a)] : [Math.sin(a), 0.15, Math.cos(a)]); const m: V = [a0, 0, 1]; b.viereck([q(a0, 0), q(a1, 0), q(a1, hoch(a1)), q(a0, hoch(a0))], n(a0), c, I.gips, [m, m, m, m], [n(a0), n(a1), n(a1), n(a0)]); } const [e0, e1, i0, i1] = [p(a0, hoch(a0)), p(a1, hoch(a1)), p(a0, hoch(a0)), p(a1, hoch(a1))]; const m: V = [0, 0, 1]; b.viereck([e0, e1, [i1[0] * 0.9, i1[1], i1[2] * 0.9], [i0[0] * 0.9, i0[1], i0[2] * 0.9]], [0, 1, 0], c, I.gips, [m, m, m, m]); }
        for (let j = -10; j <= 10; j++) { const a = j * 0.15; const [q, o] = [p(a, 0.03), p(a, hoch(a) * 0.55)]; f.kugel(0.03, c, q, [1, 1, 1], [0, 0, 0], 8); if (!(j % 2)) f.kugel(0.05, c, o, [0.7, 1.7, 0.4], [0, a, 0], 8); f.kugel(0.026, c, p(a, hoch(a)), [1.2, 0.8, 1], [0, 0, 0], 7); }
        // Gescheiteltes, gewelltes Haar und eine lange Locke hinter jedem Ohr
        for (const s2 of [-1, 1]) { for (let j = 0; j < 4; j++) { const d = j * 0.05; f.haut([[s2 * 0.03, y(1.728) + d, 0.4 - d * 0.6], [s2 * 0.17, y(1.713) + d, 0.37 - d * 0.6], [s2 * 0.3, y(1.68) + d, 0.23 - d * 0.6], [s2 * 0.35, y(1.65) + d, 0.05 - d * 0.6]], [[0.026, 0.026, 0.026], [0.038, 0.038, 0.038], [0.032, 0.032, 0.032], [0.036, 0.036, 0.036]], c, 7); } for (let j = 0; j < 3; j++) f.haut(Array.from({ length: 6 }, (_, i): V => [s2 * (0.31 - i * 0.018 + 0.02 * Math.sin(i * 2 + j)), y(1.65) - i * 0.12, -0.06 - j * 0.07 + 0.025 * Math.cos(i * 2 + j)]), Array.from({ length: 6 }, (_, i) => { const r = 0.05 - i * 0.006; return [r, r, r] as const; }), c, 7); }
        b.form(f);
      });
    }
    else if (m.stueck === 'torso') { const g = schneiden(await statueForm(KOEPFE.antik, P({}), I.gips, '#ffffff', 0.9), (x, y) => y > 0.86 && y < 1.44 && Math.abs(x) < 0.165); an(() => { sockel(b, 0.7, 1.1, '#a9b2bb'); b.netz(g, new THREE.Matrix4().makeScale(1.7, 1.7, 1.7).setPosition(0, 1.1 - 0.84 * 1.7, 0), GIPS); }); }
    else if (m.stueck === 'ildefonso') { const g = await Promise.all([statueForm(KOEPFE.antik, P({ rumpf: -0.03, dreh: 0.1, kopfdreh: 0.3, nick: 0.15, al: [-0.1, 0.5, -0.5], ar: [-0.4, 0.2, -1.1], bl: [-0.1, 0.05, 0.2] }), I.gips, '#ffffff', 0.72), statueForm(KOEPFE.liszt, P({ rumpf: 0.03, kopfdreh: -0.3, nick: 0.2, al: [-0.5, 0.1, -1.2], ar: [0.1, 0.4, -0.5], br: [-0.15, 0.05, 0.25] }), I.gips, '#ffffff', 0.72)]); an(() => { b.kasten(0, 0.35, 0, 1, 0.7, 1.45, '#a9b2bb', I.stuck); g.forEach((q, j) => b.netz(q, new THREE.Matrix4().makeRotationY(j ? -0.25 : 0.25).setPosition(j ? 0.36 : -0.36, 0.7, 0), GIPS)); }); }
    else if (m.stueck === 'rundtisch' && m.b > 1.9) {
      // Die kleine Siegesgöttin auf ihrer Kugel
      const g = await statueForm(kurz(DARSTELLER['Anna Amalia'], { haar: 'dutt', breit: 0.8 }), P({ rumpf: 0.12, nick: 0.1, al: [-1.5, 0.35, -0.5], ar: [-0.5, 0.4, -0.5], bl: [-0.15, 0.03, 0.2], br: [0.2, 0.03, 0.3] }), I.gips, '#ffffff', 0.6);
      b.an(m.x - mx, m.y1, m.z - mz, -0.6, () => { const f = new Form(); f.marke = I.gips; const c = GIPS.farbe; f.kasten(0, 0.04, 0, 0.26, 0.08, 0.26, c).kugel(0.125, c, [0, 0.2, 0], [1, 1, 1], [0, 0, 0], 22); for (const s of [-1, 1]) for (let j = 0; j < 7; j++) f.haut([[s * 0.03, 0.74 - j * 0.012, -0.05], [s * (0.09 + j * 0.006), 0.9 - j * 0.035, -0.11], [s * (0.1 + j * 0.02), 1.12 - j * 0.075, -0.15]], [[0.012, 0.006, 0.006], [0.02, 0.006, 0.006], [0.004, 0.003, 0.003]], c, 6); b.form(f); b.netz(g, new THREE.Matrix4().makeScale(0.37, 0.37, 0.37).setPosition(0, 0.32, 0), GIPS); });
    }
    else if (m.stueck === 'knabe') { const g = await statueForm(kurz(DARSTELLER.Mika, { oben: 'kleid', haar: 'kurz' }), P({ rumpf: -0.06, nick: -0.35, al: [-2.2, 0.25, -0.35], ar: [-2.2, 0.25, -0.35], bl: [-0.08, 0.04, 0.1] }), I.bronze, '#ffffff', 0.72); an(() => { sockel(b, 0.8, 0.75, '#b0a894', I.stuck); b.netz(g, new THREE.Matrix4().makeTranslation(0, 0.75, 0), BRONZE); }); }
  }
}
function feste(raum: RaumId, b: Bau) {
  const [mx, mz] = raum === 'saal' ? [1200, 0] : [1200, 400]; let n = 0;
  const baluster = drehen([[0.03, 0], [0.055, 0.03], [0.03, 0.08], [0.06, 0.22], [0.062, 0.3], [0.028, 0.46], [0.034, 0.52], [0.055, 0.56], [0.03, 0.6]], 8);
  for (const m of MOEBEL) {
    if (raumBei(m.x, m.z) !== raum) continue;
    n++; const h = m.y1 - m.y0;
    b.raum = raum === 'saal' ? SAALRAUM : 10 + Math.max(0, ZIMMER.findIndex((q) => m.x >= q.x0 && m.x < q.x1 && m.z >= q.z0 && m.z < q.z1));
    b.an(m.x - mx, m.y0, m.z - mz, SCHAUEN.has(m.stueck) ? vorn(m.w) : m.w, () => {
      if (m.stueck === 'gelaender' || m.stueck === 'balustrade') {
        const saal = m.stueck === 'gelaender'; const [f, l] = saal ? [BLAU, m.b] : ['#5a4632', m.b];
        b.kasten(0, 0.06, 0, l, 0.12, 0.2, f, saal ? I.matt : I.holz); b.kasten(0, h - 0.05, 0, l, 0.1, 0.24, saal ? HELLBLAU : f, saal ? I.matt : I.holzlack); if (saal) for (const s of [-1, 1]) b.kasten(0, h - 0.11, s * 0.1, l, 0.02, 0.012, GOLD, G);
        const z = Math.max(1, Math.round(l / 0.3)); for (let i = 0; i < z; i++) { const g = baluster.clone(); b.netz(g, new THREE.Matrix4().makeScale(1, (h - 0.22) / 0.6, 1).setPosition(-l / 2 + ((i + 0.5) * l) / z, 0.12, 0), { farbe: saal ? WEISS : '#d8ccb0', marke: I.gips }); }
      } else if (m.stueck === 'pfeiler') {
        const hh = SAAL.decke - SAAL.empore; b.kasten(0, hh / 2, 0, m.b, hh, m.t, BLAU, I.matt); b.kasten(0, 0.12, 0, m.b + 0.1, 0.24, m.t + 0.1, HELLBLAU, I.matt); b.kasten(0, hh - 0.2, 0, m.b + 0.12, 0.4, m.t + 0.12, HELLBLAU, I.matt); b.kasten(0, hh - 0.44, 0, m.b + 0.05, 0.03, m.t + 0.05, GOLD, G);
        for (let i = 0; i < 4; i++) b.an(0, 0, 0, i * O, () => { feld(b, 0, 2.3, m.b - 0.2, 3.3, m.t / 2 + 0.004); b.an(0, hh - 0.72, m.t / 2, 0, () => b.form(rocaille(), 0.7)); });
      } else if (m.stueck === 'buecherregal') { for (const s of [0, Math.PI]) b.an(0, 0, 0, s, () => b.an(0, 0, m.t / 2, 0, () => { b.viereck([[-m.b / 2, 0.1, -0.03], [m.b / 2, 0.1, -0.03], [m.b / 2, h, -0.03], [-m.b / 2, h, -0.03]], [0, 0, 1], '#ffffff', I.buecher, [[n * 9 + s, 0, 0.41], [n * 9 + s + m.b, 0, 0.41], [n * 9 + s + m.b, h - 0.1, 0.41], [n * 9 + s, h - 0.1, 0.41]]); for (let y = 0.08; y < h + 0.05; y += 0.41) b.kasten(0, y, -0.01, m.b, 0.035, 0.06, '#8a6a44', I.holz); })); for (const s of [-1, 1]) b.kasten((s * m.b) / 2, h / 2, 0, 0.05, h, m.t + 0.02, '#8a6a44', I.holz); b.kasten(0, h, 0, m.b, 0.04, m.t, '#8a6a44', I.holz); }
      else if (m.stueck === 'hund') { const f = new Form(); f.marke = I.bronze; const c = BRONZE.farbe; f.kasten(0, 0.06, 0, 1.05, 0.12, 0.5, '#8f8672'); f.haut([[-0.34, 0.36, 0], [-0.12, 0.42, 0], [0.14, 0.52, 0], [0.26, 0.62, 0]], [[0.13, 0.14, 0.13], [0.12, 0.13, 0.12], [0.13, 0.17, 0.14], [0.09, 0.11, 0.1]], c, 14); f.haut([[0.22, 0.56, 0], [0.33, 0.74, 0], [0.38, 0.86, 0]], [[0.08, 0.09, 0.09], [0.06, 0.07, 0.07], [0.06, 0.06, 0.07]], c, 12); f.haut([[0.33, 0.88, 0], [0.45, 0.86, 0], [0.58, 0.82, 0]], [[0.06, 0.065, 0.06], [0.045, 0.05, 0.045], [0.022, 0.025, 0.022]], c, 10); for (const s of [-1, 1]) { f.haut([[0.36, 0.92, s * 0.05], [0.3, 0.98, s * 0.075], [0.26, 0.9, s * 0.09]], [[0.02, 0.02, 0.02], [0.024, 0.014, 0.014], [0.008, 0.008, 0.008]], c, 7); f.haut([[0.2, 0.5, s * 0.08], [0.24, 0.3, s * 0.08], [0.24, 0.14, s * 0.08], [0.32, 0.13, s * 0.08]], [[0.05, 0.05, 0.05], [0.032, 0.032, 0.032], [0.028, 0.028, 0.028], [0.03, 0.02, 0.02]], c, 8); f.haut([[-0.3, 0.38, s * 0.1], [-0.14, 0.27, s * 0.13], [-0.3, 0.16, s * 0.12], [-0.12, 0.14, s * 0.12]], [[0.09, 0.09, 0.09], [0.06, 0.06, 0.06], [0.035, 0.035, 0.035], [0.028, 0.022, 0.022]], c, 9); } f.haut([[-0.42, 0.32, 0], [-0.52, 0.18, 0.08], [-0.4, 0.14, 0.2]], [[0.03, 0.03, 0.03], [0.022, 0.022, 0.022], [0.01, 0.01, 0.01]], c, 7); b.form(f); }
      else { const f = moebelForm(m.stueck, m.b, m.t, h, n); if (f && !f.leer) b.form(f); }
    });
  }
  baluster.dispose();
}

export type Innen = { gruppe: THREE.Group; /** Baut das Haus, wenn es noch nicht steht. Welches Haus gezeigt wird; `null` heißt draußen. */ zeigen: (raum: RaumId | null, tag: number) => void; fertig: () => Promise<void>; dreiecke: () => number; aufraeumen: () => void; /** Nach einem verlorenen Zeichenkontext. */ neu: () => void };
/** Weiche dunkle Flecken unter allem, was auf dem Boden steht. Ohne sie schweben Tische und Sockel. */
function fleckenBauen(raum: RaumId): THREE.Mesh {
  const [p, a]: [number[], number[]] = [[], []];
  for (const m of MOEBEL) {
    if (raumBei(m.x, m.z) !== raum || ['gelaender', 'balustrade', 'treppe', 'pfeiler'].includes(m.stueck)) continue;
    const beine = ['stuhl', 'hocker', 'esstisch', 'rundtisch', 'schreibtisch', 'lesetisch', 'fluegel', 'langpult'].includes(m.stueck); const [w, r] = [beine ? 0.42 : 0.62, beine ? 0.3 : 0.24];
    const xs = [-m.b / 2 - r, -m.b / 2 + r * 0.5, m.b / 2 - r * 0.5, m.b / 2 + r]; const zs = [-m.t / 2 - r, -m.t / 2 + r * 0.5, m.t / 2 - r * 0.5, m.t / 2 + r]; const punkt = (i: number, j: number) => { p.push(m.x + m.c * xs[i]! - m.s * zs[j]!, m.y0 + 0.012, m.z + m.s * xs[i]! + m.c * zs[j]!); a.push(0, 0, 0, i > 0 && i < 3 && j > 0 && j < 3 ? w : 0); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const eck = (i === 0) === (j === 0) && i !== 1 && j !== 1; const [q, e, s, t] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]] as const; for (const [k, l] of eck ? [q, e, s, q, s, t] : [q, e, t, e, s, t]) punkt(k!, l!); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 4));
  const n = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })); n.renderOrder = 1; return n;
}
export function innenBauen(renderer: THREE.WebGLRenderer): Innen {
  const gruppe = new THREE.Group(); const u = innenUni(); const stoff = innenStoff(u); let spiegel = spiegelBacken(renderer); stoff.envMap = spiegel.bild;
  const leeren = (g: THREE.Group) => g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); if (o.material !== stoff) (o.material as THREE.Material).dispose(); } });
  // Es steht immer nur ein Haus: Gebaut wird es hinter der schwarzen Blende, das vorige wird abgeräumt.
  let da: { raum: RaumId; g: THREE.Group; fertig: Promise<void> } | null = null;
  const bauen = (raum: RaumId) => {
    const b = new Bau(); const licht = raum === 'saal' ? saalBauen(b) : goetheBauen(b); feste(raum, b);
    const netz = new THREE.Mesh(b.fertig(), stoff); netz.position.set(1200, 0, raum === 'saal' ? 0 : 400); netz.receiveShadow = true;
    const g = new THREE.Group(); g.add(netz, fleckenBauen(raum)); gruppe.add(g); lichterSetzen(u, licht);
    const fertig = (async () => { const c = new Bau(); await gipse(raum, c); if (c.leer || da?.g !== g) return; const n = new THREE.Mesh(c.fertig(), stoff); n.position.copy(netz.position); n.receiveShadow = true; g.add(n); })();
    da = { raum, g, fertig };
  };
  return {
    gruppe, fertig: () => da?.fertig ?? Promise.resolve(),
    zeigen(raum, tag) { gruppe.visible = !!raum; if (!raum) return; u.uTag.value = tag; stoff.envMapIntensity = 0.12 + 0.55 * tag; if (raum !== da?.raum) { if (da) { gruppe.remove(da.g); leeren(da.g); } bauen(raum); } },
    dreiecke: () => { let n = 0; gruppe.traverse((o) => { if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n; },
    neu() { spiegel.aufraeumen(); spiegel = spiegelBacken(renderer); stoff.envMap = spiegel.bild; },
    aufraeumen() { spiegel.aufraeumen(); if (da) leeren(da.g); u.uBilder.value.dispose(); stoff.dispose(); },
  };
}
