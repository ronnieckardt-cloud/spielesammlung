import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import type { Art } from './waren';

/**
 * Alle Häuser, Schiffe und Leute von Goldhafen, aus einfachen Körpern zusammengesetzt.
 *
 * Ein Feld ist drei Meter breit, jedes Modell steht mit seiner Mitte im Ursprung. Die Kamera schaut immer von vorn rechts,
 * die schönen Seiten sind deshalb +z und +x.
 */
export const FELD = 3;
const [PUTZ, HOLZ, BALKEN, STEIN, ZIEGELROT, PFANNEN, STROH, SCHIEFER, GOLD] = ['#efe3c8', '#a87b4f', '#5d3c26', '#b3a893', '#b0573c', '#b9502f', '#c9a55c', '#4f6a80', '#e2ad3b'];
const [PI, H] = [Math.PI, Math.PI / 2];

/** Satteldach mit richtigen Platten und geschlossenen Giebeln. `quer`: der First läuft nach vorn statt zur Seite. */
function dach(b: Bauer, x: number, y: number, z: number, w: number, t: number, h: number, f: string, art: Stoff, giebel: string, giebelArt: Stoff, quer = false, ue = 0.32) {
  const [win, lang] = [Math.atan2(h, t / 2), Math.hypot(h, t / 2) + ue];
  const dreh = quer ? H : 0;
  for (const s of [1, -1]) {
    const mitte = t / 4 + (ue / 2) * Math.cos(win);
    const oz = s * mitte;
    b.kasten(x + (quer ? oz : 0), y + h / 2 - (ue / 2) * Math.sin(win) + 0.07, z + (quer ? 0 : oz), w + ue * 1.6, 0.16, lang, f, art, dreh, s * win);
  }
  b.kasten(x, y + h + 0.1, z, quer ? 0.24 : w + ue * 1.7, 0.18, quer ? w + ue * 1.7 : 0.24, ton(f, 0.8), 'glatt');
  for (const s of [1, -1]) {
    const [p, q, r] = quer
      ? ([[x - (s * t) / 2, y, z + (s * w) / 2], [x + (s * t) / 2, y, z + (s * w) / 2], [x, y + h, z + (s * w) / 2]] as const)
      : ([[x + (s * w) / 2, y, z + (s * t) / 2], [x + (s * w) / 2, y, z - (s * t) / 2], [x + (s * w) / 2, y + h, z]] as const);
    b.viereck(p, q, r, r, giebel, giebelArt);
  }
}
/** Zeltdach auf rechteckigem Grund. */
function spitz(b: Bauer, x: number, y: number, z: number, w: number, t: number, h: number, f: string, art: Stoff, ue = 0.25) {
  const [a, c] = [w / 2 + ue, t / 2 + ue];
  const o = [x, y + h, z] as const;
  const e = [[x - a, y, z + c], [x + a, y, z + c], [x + a, y, z - c], [x - a, y, z - c]] as const;
  for (let i = 0; i < 4; i++) b.viereck(e[i]!, e[(i + 1) % 4]!, o, o, f, art);
  b.kasten(x, y - 0.02, z, a * 2, 0.1, c * 2, ton(f, 0.75), 'glatt');
}
function fenster(b: Bauer, x: number, y: number, z: number, seite: 'x' | 'z', w = 0.55, h = 0.75, rahmen = '#f4ecd9', laden?: string) {
  const v = seite === 'z';
  b.kasten(x, y, z, v ? w + 0.16 : 0.1, h + 0.16, v ? 0.1 : w + 0.16, rahmen, 'glatt');
  b.kasten(x + (v ? 0 : 0.04), y, z + (v ? 0.04 : 0), v ? w : 0.1, h, v ? 0.1 : w, '#5f7f8d', 'fensterlicht');
  b.kasten(x + (v ? 0 : 0.07), y, z + (v ? 0.07 : 0), v ? 0.06 : 0.08, h, v ? 0.08 : 0.06, rahmen, 'glatt');
  if (laden) for (const s of [-1, 1]) b.kasten(x + (v ? s * (w * 0.5 + 0.2) : 0.03), y, z + (v ? 0.03 : s * (w * 0.5 + 0.2)), v ? 0.24 : 0.08, h + 0.08, v ? 0.08 : 0.24, laden, 'holz');
}
function tuer(b: Bauer, x: number, z: number, seite: 'x' | 'z', f = '#6e4427', w = 0.7, h = 1.35) {
  const v = seite === 'z';
  b.kasten(x, h / 2, z, v ? w + 0.24 : 0.12, h + 0.14, v ? 0.12 : w + 0.24, '#e5d7b8', 'glatt');
  b.kasten(x + (v ? 0 : 0.05), h / 2, z + (v ? 0.05 : 0), v ? w : 0.12, h, v ? 0.12 : w, f, 'holz');
  b.kasten(x + (v ? 0 : 0.28), 0.06, z + (v ? 0.28 : 0), v ? w + 0.4 : 0.5, 0.14, v ? 0.5 : w + 0.4, STEIN, 'stein');
}
/** Fachwerk auf den beiden sichtbaren Seiten einer Wand. */
function fachwerk(b: Bauer, x: number, y: number, z: number, w: number, h: number, t: number, f = BALKEN) {
  const d = 0.13;
  for (const [v, l, fx, fz] of [[true, w, x, z + t / 2], [false, t, x + w / 2, z]] as const) {
    const s = (a: number, c: number, lb: number, lh: number) => b.kasten(fx + (v ? a : 0), y + c, fz + (v ? 0 : a), v ? lb : 0.1, lh, v ? 0.1 : lb, f, 'holz');
    s(0, d / 2, l + 0.1, d); s(0, h - d / 2, l + 0.1, d); s(0, h * 0.5, l, d * 0.8);
    const n = Math.max(2, Math.round(l / 1.25));
    for (let i = 0; i <= n; i++) s(-l / 2 + (l * i) / n, h / 2, d, h);
  }
}
function schornstein(b: Bauer, x: number, y: number, z: number, h = 1.1, f = ZIEGELROT) { b.kasten(x, y + h / 2, z, 0.42, h, 0.42, f, 'ziegel'); b.kasten(x, y + h, z, 0.54, 0.12, 0.54, ton(f, 0.75), 'stein'); }
function fass(b: Bauer, x: number, z: number, y = 0, f = '#8a5a34') { b.rolle(0.24, 0.24, 0.6, f, 'holz', [x, y + 0.3, z], [0, 0, 0], 9); b.rolle(0.27, 0.27, 0.07, '#4c4640', 'glatt', [x, y + 0.42, z], [0, 0, 0], 9); }
function kiste(b: Bauer, x: number, z: number, g = 0.55, y = 0, f = '#b98b57') { b.kasten(x, y + g / 2, z, g, g, g, f, 'holz', x * 3); }
function sack(b: Bauer, x: number, z: number, f = '#d8c79f', y = 0) { b.kugel(0.26, f, 'stoff', [x, y + 0.24, z], [1, 1.15, 0.9]); }
function staemme(b: Bauer, x: number, z: number, lang = 2.2, n = 3) {
  for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) b.rolle(0.17, 0.17, lang, '#7d5a3a', 'rinde', [x, 0.17 + r * 0.3, z + (i - (n - r - 1) / 2) * 0.36], [0, 0, H], 8);
}
function zaun(b: Bauer, x0: number, z0: number, x1: number, z1: number, f = '#94704a') {
  const l = Math.hypot(x1 - x0, z1 - z0);
  const w = -Math.atan2(z1 - z0, x1 - x0);
  for (const y of [0.32, 0.6]) b.kasten((x0 + x1) / 2, y, (z0 + z1) / 2, l, 0.07, 0.05, f, 'holz', w);
  const n = Math.max(1, Math.round(l / 1.2));
  for (let i = 0; i <= n; i++) b.kasten(x0 + ((x1 - x0) * i) / n, 0.38, z0 + ((z1 - z0) * i) / n, 0.1, 0.76, 0.1, f, 'holz');
}
/** Ein Körper mit Wänden und Sockel. */
function wand(b: Bauer, x: number, y: number, z: number, w: number, h: number, t: number, f: string, art: Stoff) { b.kasten(x, y + h / 2, z, w, h, t, f, art); if (y === 0) b.kasten(x, 0.12, z, w + 0.14, 0.3, t + 0.14, STEIN, 'stein'); }
/** Vorplatz, damit kein Haus auf blankem Gras steht. */
function platz(b: Bauer, w: number, t: number, f: string, art: Stoff) { b.kasten(0, -0.12, 0, w * FELD - 0.25, 0.36, t * FELD - 0.25, f, art); }
/** Kleine Kugel mit wenigen Flächen, für alles, was es zu Hunderten gibt. */
function perle(b: Bauer, r: number, f: string, art: Stoff, x: number, y: number, z: number, unten?: string, fein = 5) { b.rein(new THREE.SphereGeometry(r, fein + 1, fein - 1), f, art, [x, y, z], [0, x, 0], [1, 1, 1], unten); }
function busch(b: Bauer, x: number, z: number, r = 0.4, f = '#5f8a3c') { perle(b, r, ton(f, 1.12), 'laub', x, r * 0.7, z, ton(f, 0.62), 7); }

const FARBEN = ['#efe3c8', '#e8cfa6', '#dfe0d2', '#ecd0bd'];
function siedler(b: Bauer, v: number) {
  platz(b, 2, 2, '#a98e62', 'sand');
  wand(b, 0, 0, -0.3, 3.5, 1.7, 2.8, v ? '#b08558' : HOLZ, 'holz');
  dach(b, 0, 1.7, -0.3, 3.5, 2.8, 1.5, v ? '#c39d56' : STROH, 'fell', ton(HOLZ, 0.9), 'holz', v === 1, 0.42);
  tuer(b, v ? 0 : -0.7, 1.1, 'z'); fenster(b, v ? 1.1 : 0.8, 1, 1.1, 'z', 0.5, 0.5, '#7a5533'); fenster(b, 1.75, 1, -0.3, 'x', 0.5, 0.5, '#7a5533');
  schornstein(b, -1, 2.1, -0.9, 1.2, '#9a8f7d');
  if (v) { staemme(b, -1.9, 1.9, 1.3, 2); fass(b, 2.1, 1.3); } else { zaun(b, -2.5, 2.5, 0.2, 2.5); busch(b, 2.1, 1.9, 0.36); busch(b, -2, 1.9, 0.3, '#7b9a44'); }
}
function buerger(b: Bauer, v: number) {
  platz(b, 2, 2, '#b7a27a', 'pflaster');
  const f = FARBEN[v ? 3 : 0]!;
  wand(b, 0, 0, -0.2, 3.9, 1.8, 3.3, STEIN, 'stein');
  b.kasten(0, 2.75, -0.2, 4.1, 1.9, 3.5, f, 'putz'); fachwerk(b, 0, 1.8, -0.2, 4.1, 1.9, 3.5, v ? '#7a3f2a' : BALKEN);
  dach(b, 0, 3.7, -0.2, v ? 3.5 : 4.1, v ? 4.1 : 3.5, 1.9, v ? '#a8472c' : PFANNEN, 'dach', f, 'putz', v === 1);
  tuer(b, -0.9, 1.45, 'z', v ? '#3f6a55' : '#7b3f2a'); fenster(b, 0.75, 1, 1.45, 'z', 0.7, 0.7); fenster(b, 1.95, 1, -0.2, 'x', 0.7, 0.7);
  for (const x of [-1.35, 0, 1.35]) fenster(b, x, 2.8, 1.55, 'z', 0.5, 0.7);
  for (const z of [-1.2, 0.8]) fenster(b, 2.05, 2.8, z, 'x', 0.5, 0.7);
  if (v) fenster(b, 0, 4.4, 1.55, 'z', 0.45, 0.6);
  schornstein(b, -1.1, 4.5, -1, 1.3); b.kasten(0.75, 0.5, 1.6, 0.9, 0.16, 0.24, '#8a5a34', 'holz'); for (const x of [0.5, 0.75, 1]) b.kugel(0.11, ['#d8503c', '#e8b83c', '#d86a94'][Math.round(x * 4) % 3]!, 'laub', [x, 0.64, 1.62]);
  busch(b, 2.3, 2.1, 0.35);
}
function haendler(b: Bauer, v: number) {
  platz(b, 2, 2, '#b3aa98', 'pflaster');
  const f = v ? '#c98a5e' : '#b56a4c';
  wand(b, 0, 0, -0.1, 4.4, 2.1, 3.9, '#d9cdb2', 'platten');
  b.kasten(0, 3.75, -0.1, 4.3, 3.3, 3.8, f, 'ziegel');
  for (const y of [2.1, 3.75, 5.4]) b.kasten(0, y, -0.1, 4.55, 0.16, 4.05, '#e9dfc6', 'glatt');
  dach(b, 0, 5.45, -0.1, v ? 3.8 : 4.3, v ? 4.3 : 3.8, 2.2, v ? '#8f3f2c' : '#a6492d', 'dach', f, 'ziegel', v === 1);
  tuer(b, 0, 1.85, 'z', '#2f5560', 0.9, 1.6);
  for (const x of [-1.45, 1.45]) { fenster(b, x, 1.15, 1.85, 'z', 0.75, 0.9); }
  for (const y of [2.95, 4.55]) { for (const x of [-1.4, 0, 1.4]) fenster(b, x, y, 1.8, 'z', 0.55, 0.95, '#f4ecd9', y < 4 ? '#4f7a5f' : undefined); for (const z of [-1.3, 0, 1.2]) fenster(b, 2.15, y, z, 'x', 0.55, 0.95); }
  fenster(b, 2.2, 1.15, 0.4, 'x', 0.75, 0.9);
  if (!v) { b.kasten(0, 6, 1.35, 1.1, 1.2, 1, '#e9dfc6', 'putz'); dach(b, 0, 6.6, 1.1, 1.5, 1.1, 0.6, '#a6492d', 'dach', '#e9dfc6', 'putz', true, 0.14); fenster(b, 0, 6.05, 1.86, 'z', 0.45, 0.65); } else fenster(b, 0, 6.2, 1.8, 'z', 0.6, 0.8);
  schornstein(b, -1.5, 6.2, -1, 1.4); schornstein(b, 1.5, 6.2, -1.1, 1.3);
}
function kaufmann(b: Bauer, v: number) {
  platz(b, 2, 2, '#c5bda9', 'platten');
  const [f, d] = v ? ['#e6d2a8', '#50708a'] : ['#ded8c8', SCHIEFER];
  wand(b, 0, 0, -0.1, 4.8, 2.4, 4.3, '#cbbf9f', 'platten');
  b.kasten(0, 4.7, -0.1, 4.6, 4.6, 4.1, f, 'putz');
  for (const [y, k] of [[2.4, 4.95], [4.65, 4.8], [7, 5]] as const) b.kasten(0, y, -0.1, k, 0.2, k - 0.5, '#f6efdc', 'glatt');
  for (const x of [-2.25, 2.25]) b.kasten(x, 4.7, 1.98, 0.28, 4.5, 0.12, '#f6efdc', 'glatt');
  b.kasten(2.32, 4.7, 1.85, 0.12, 4.5, 0.28, '#f6efdc', 'glatt');
  spitz(b, 0, 7.1, -0.1, 4.6, 4.1, 2.3, d, 'schiefer', 0.3);
  tuer(b, 0, 2.05, 'z', '#7a2f34', 1, 1.75);
  for (const x of [-0.75, 0.75]) b.rolle(0.11, 0.13, 2.1, '#f6efdc', 'glatt', [x, 1.05, 2.5], [0, 0, 0], 10);
  b.kasten(0, 2.2, 2.4, 2, 0.2, 0.75, '#f6efdc', 'glatt'); for (let i = 0; i < 7; i++) b.kasten(-0.9 + i * 0.3, 2.55, 2.72, 0.06, 0.5, 0.06, '#3a3a3d', 'glatt'); b.kasten(0, 2.8, 2.72, 1.95, 0.07, 0.08, '#3a3a3d', 'glatt');
  for (const x of [-1.6, 1.6]) fenster(b, x, 1.3, 2.05, 'z', 0.8, 1.1);
  for (const y of [3.55, 5.8]) { for (const x of [-1.45, 0, 1.45]) fenster(b, x, y, 1.95, 'z', 0.62, 1.25); for (const z of [-1.4, 0, 1.3]) fenster(b, 2.3, y, z, 'x', 0.62, 1.25); }
  fenster(b, 2.4, 1.3, 0.2, 'x', 0.8, 1.1);
  b.kasten(0, 7.7, 1.55, 1.1, 1.1, 0.9, f, 'putz'); dach(b, 0, 8.2, 1.3, 1.2, 1.1, 0.6, d, 'schiefer', f, 'putz', true, 0.12); fenster(b, 0, 7.75, 2, 'z', 0.5, 0.7);
  schornstein(b, -1.4, 7.6, -0.9, 1.5, '#c9bda2'); b.kugel(0.17, GOLD, 'lack', [0, 9.5, -0.1]);
}

function kontor(b: Bauer) {
  // Der Sockel reicht unter Wasser: Das Kontor steht halb am Strand.
  b.kasten(0, -1.35, 0, 8.9, 2.7, 8.9, '#a89c86', 'stein'); b.kasten(0, 0.02, 0, 8.7, 0.12, 8.7, '#bcae92', 'pflaster');
  wand(b, -1.2, 0, -1.6, 5.4, 2.3, 4.2, STEIN, 'stein');
  b.kasten(-1.2, 3.4, -1.6, 5.6, 2.2, 4.4, PUTZ, 'putz'); fachwerk(b, -1.2, 2.3, -1.6, 5.6, 2.2, 4.4);
  dach(b, -1.2, 4.5, -1.6, 5.6, 4.4, 2.3, PFANNEN, 'dach', PUTZ, 'putz');
  b.kasten(-1.2, 1, 0.55, 1.7, 2, 0.14, '#6e4427', 'holz'); for (const x of [-3, 0.7]) fenster(b, x, 1.3, 0.52, 'z', 0.7, 0.7);
  for (const x of [-3.2, -1.85, -0.5, 0.85]) fenster(b, x, 3.45, 0.62, 'z', 0.5, 0.75, '#f4ecd9', '#8c3b2c');
  for (const z of [-2.8, -0.6]) fenster(b, 1.62, 3.45, z, 'x', 0.5, 0.75);
  b.kasten(2.6, 3.4, -2.9, 1.9, 6.8, 1.9, '#d8cbb0', 'platten'); b.kasten(2.6, 6.9, -2.9, 2.2, 0.25, 2.2, '#efe6cf', 'glatt'); spitz(b, 2.6, 7, -2.9, 1.9, 1.9, 2.4, SCHIEFER, 'schiefer');
  fenster(b, 2.6, 5.8, -1.95, 'z', 0.6, 0.9); fenster(b, 3.55, 5.8, -2.9, 'x', 0.6, 0.9);
  b.rolle(0.04, 0.04, 1.8, '#d9d2c0', 'glatt', [2.6, 10, -2.9], [0, 0, 0], 6); b.kasten(3.15, 10.5, -2.9, 1.1, 0.6, 0.04, '#c9402e', 'stoff');
  // Kran und Waren
  b.rolle(0.2, 0.28, 3.4, BALKEN, 'holz', [2.7, 1.7, 2.2], [0, 0, 0], 8); b.kasten(3.6, 3.5, 2.6, 3.4, 0.2, 0.2, BALKEN, 'holz', -0.4); b.rolle(0.03, 0.03, 1.6, '#3a332b', 'glatt', [5, 2.7, 3.2], [0, 0, 0], 5); kiste(b, 5, 3.2, 0.7, 1.4);
  for (const [x, z, g] of [[-3.4, 2.4, 0.8], [-2.5, 2.7, 0.6], [-3.1, 3.4, 0.6]] as const) kiste(b, x, z, g); kiste(b, -3.3, 2.5, 0.55, 0.8);
  fass(b, -1.2, 3.2); fass(b, -0.6, 3.4); fass(b, -0.9, 2.8); sack(b, 0.5, 3.2); sack(b, 0.95, 3.4); sack(b, 0.75, 2.9);
}
function markt(b: Bauer) {
  platz(b, 3, 3, '#bba98a', 'pflaster');
  const stand = (x: number, z: number, f: string, waren: string) => {
    for (const [i, j] of [[-0.9, -0.6], [0.9, -0.6], [-0.9, 0.6], [0.9, 0.6]] as const) b.kasten(x + i, 0.9, z + j, 0.09, 1.8, 0.09, BALKEN, 'holz');
    for (let i = 0; i < 6; i++) b.kasten(x - 0.95 + i * 0.38, 1.98, z + 0.05, 0.38, 0.09, 1.75, i % 2 ? '#f3ead4' : f, 'stoff', 0, 0.3);
    b.kasten(x, 0.45, z + 0.35, 1.9, 0.85, 0.7, '#a87b4f', 'holz');
    for (let i = 0; i < 5; i++) perle(b, 0.16, waren, 'laub', x - 0.7 + i * 0.35, 1, z + 0.35);
  };
  stand(-2.7, -2.6, '#c2452f', '#d85a3a'); stand(0.2, -2.9, '#3f7fa5', '#e3b448'); stand(3, -2.4, '#4f8a4a', '#7fae48'); stand(-3, 1.4, '#d49a2f', '#c9793f'); stand(2.9, 2.6, '#8c4a86', '#a33f52');
  // Brunnen
  b.rolle(1.05, 1.15, 0.7, STEIN, 'stein', [0, 0.35, 0.3], [0, 0, 0], 16); b.rolle(0.9, 0.9, 0.05, '#5fa3b5', 'glas', [0, 0.68, 0.3], [0, 0, 0], 16);
  b.rolle(0.16, 0.2, 1.7, STEIN, 'stein', [0, 0.95, 0.3], [0, 0, 0], 10); b.rolle(0.55, 0.2, 0.25, STEIN, 'stein', [0, 1.7, 0.3], [0, 0, 0], 12); b.kugel(0.2, GOLD, 'lack', [0, 1.98, 0.3]);
  fass(b, -1.6, 3.2); kiste(b, -1, 3.4); sack(b, 1.2, 3.4); sack(b, 1.6, 3.1);
}
function holzfaeller(b: Bauer) {
  platz(b, 2, 2, '#8d7650', 'sand');
  wand(b, -0.8, 0, -0.9, 3.1, 1.8, 2.7, '#8f653f', 'holz'); dach(b, -0.8, 1.8, -0.9, 3.1, 2.7, 1.4, '#6b7a4a', 'schiefer', '#8f653f', 'holz', false, 0.4);
  tuer(b, -1.4, 0.45, 'z'); fenster(b, 0, 1, 0.45, 'z', 0.5, 0.5, '#6b4a2c'); schornstein(b, -1.8, 2.2, -1.4, 1.1, '#9a8f7d');
  staemme(b, 0.4, 1.9, 2.8, 4); staemme(b, 1.9, -1.6, 1.4, 3);
  b.rolle(0.3, 0.34, 0.5, '#8a6844', 'rinde', [-1.7, 0.25, 1.7], [0, 0, 0], 9); b.kasten(-1.55, 0.75, 1.7, 0.06, 0.7, 0.06, '#c49a63', 'holz', 0, 0.5); b.kasten(-1.55, 0.6, 1.6, 0.08, 0.22, 0.34, '#8d979c', 'lack');
}
function fischer(b: Bauer) {
  b.kasten(0, -1.2, 0, 5.6, 2.4, 5.6, '#9a8258', 'holz');
  wand(b, -0.6, 0, -0.8, 3.4, 1.9, 2.9, '#7e9aa3', 'holz'); dach(b, -0.6, 1.9, -0.8, 3.4, 2.9, 1.5, '#9c6b45', 'schiefer', '#8fabb3', 'holz');
  tuer(b, -1.2, 0.65, 'z', '#e6dcc4'); fenster(b, 0.3, 1.05, 0.65, 'z', 0.6, 0.6); fenster(b, 1.1, 1.05, -0.8, 'x', 0.6, 0.6); schornstein(b, -1.5, 2.3, -1.3, 1.1, '#9a8f7d');
  // Trockengestell mit Fischen, Netz, Boot
  for (const x of [-2.2, 0.9]) b.kasten(x, 0.75, 2, 0.1, 1.5, 0.1, BALKEN, 'holz'); b.kasten(-0.65, 1.45, 2, 3.3, 0.08, 0.08, BALKEN, 'holz');
  for (let i = 0; i < 7; i++) b.kugel(0.12, '#a9bcc4', 'lack', [-1.9 + i * 0.42, 1.15, 2], [0.6, 2, 0.5]);
  b.kapsel(0.42, 1.3, '#b5503a', 'holz', [2.1, 0.3, 1.2], [H, 0, 0], [1, 1, 0.75]); b.kapsel(0.32, 1.2, '#e8d9b8', 'holz', [2.1, 0.47, 1.2], [H, 0, 0], [1, 1, 0.55]);
  fass(b, 1.9, -1.9); fass(b, 1.4, -2.2);
}
function schaefer(b: Bauer) {
  platz(b, 2, 2, '#8fa054', 'gras');
  wand(b, -0.7, 0, -1, 3.4, 1.7, 2.5, '#c8bda0', 'stein'); dach(b, -0.7, 1.7, -1, 3.4, 2.5, 1.4, STROH, 'fell', '#a87b4f', 'holz', false, 0.4);
  tuer(b, -1.3, 0.25, 'z', '#5a7a4a'); fenster(b, 0.2, 1, 0.25, 'z', 0.5, 0.5);
  zaun(b, -2.6, 2.6, 2.6, 2.6); zaun(b, 2.6, 2.6, 2.6, -2.4); zaun(b, -2.6, 2.6, -2.6, 0.5);
  b.rolle(0.55, 0.55, 0.7, '#d9bb6a', 'fell', [1.8, 0.55, -1.4], [H, 0, 0.4], 12); b.kasten(0.4, 0.2, 1.9, 1.4, 0.3, 0.5, HOLZ, 'holz');
}
function weberei(b: Bauer) {
  platz(b, 2, 2, '#b7a27a', 'pflaster');
  wand(b, -0.2, 0, -0.5, 4.2, 2.2, 3.4, '#e4cfa9', 'putz'); fachwerk(b, -0.2, 0, -0.5, 4.2, 2.2, 3.4); dach(b, -0.2, 2.2, -0.5, 4.2, 3.4, 1.9, '#5c7f6c', 'schiefer', '#e4cfa9', 'putz');
  tuer(b, -1.2, 1.2, 'z', '#8c4a86'); for (const x of [0, 1.2]) fenster(b, x, 1.2, 1.2, 'z', 0.8, 0.9); fenster(b, 1.9, 1.2, -0.5, 'x', 0.8, 0.9);
  // Stoffbahnen auf der Leine
  for (const x of [-2.2, 2.4]) b.kasten(x, 1, 2.2, 0.1, 2, 0.1, BALKEN, 'holz');
  (['#c2452f', '#e2b13f', '#3f7fa5', '#f0e6cf'] as const).forEach((f, i) => b.kasten(-1.65 + i * 1.15, 1.2, 2.2, 0.95, 1.35, 0.05, f, 'stoff'));
  b.kasten(0.1, 1.92, 2.2, 4.6, 0.05, 0.05, '#4a3a2a', 'glatt'); schornstein(b, -1.5, 2.9, -1.2, 1.2);
}
function kapelle(b: Bauer) {
  platz(b, 2, 3, '#a5aa76', 'gras');
  wand(b, 0, 0, -0.9, 3.6, 3, 5.4, '#ece4d0', 'putz'); dach(b, 0, 3, -0.9, 5.4, 3.6, 2.3, PFANNEN, 'dach', '#ece4d0', 'putz', true);
  b.kasten(0, 3.3, 2.4, 2, 6.6, 2, '#ddd2b8', 'platten'); b.kasten(0, 6.65, 2.4, 2.3, 0.22, 2.3, '#f3ead4', 'glatt'); spitz(b, 0, 6.75, 2.4, 2, 2, 3.4, SCHIEFER, 'schiefer');
  b.kugel(0.16, GOLD, 'lack', [0, 10.25, 2.4]); b.kasten(0, 10.6, 2.4, 0.08, 0.6, 0.08, GOLD, 'lack');
  tuer(b, 0, 3.4, 'z', '#6e3a26', 0.95, 1.8); b.rolle(0.42, 0.42, 0.12, '#f3ead4', 'glatt', [0, 4.1, 3.42], [H, 0, 0], 18); b.rolle(0.34, 0.34, 0.14, '#3d4c66', 'fensterlicht', [0, 4.1, 3.44], [H, 0, 0], 18);
  fenster(b, 0, 5.7, 3.38, 'z', 0.55, 0.95); fenster(b, 1, 5.7, 2.4, 'x', 0.55, 0.95);
  for (const z of [-2.9, -1.3, 0.3]) { fenster(b, 1.8, 1.7, z, 'x', 0.5, 1.5); b.kasten(1.95, 1.2, z + 0.8, 0.4, 2.4, 0.3, '#ddd2b8', 'platten'); }
  busch(b, -2.2, 3.5, 0.45); busch(b, 2.2, 3.5, 0.45); busch(b, 2.4, -3.4, 0.5);
}
function lehmgrube(b: Bauer) {
  platz(b, 2, 2, '#a5673f', 'sand');
  for (const [r, y] of [[1.9, 0.09], [1.5, 0.12], [1.05, 0.15]] as const) b.rolle(r, r, 0.08, ton('#8a4d2c', 1.25 - y * 3.4), 'sand', [0.5, y, 0.7], [0, 0, 0], 18);
  b.kasten(-1.6, 1, -1.7, 2, 1.8, 1.6, HOLZ, 'holz'); dach(b, -1.6, 1.9, -1.7, 2, 1.6, 0.8, '#8a6a45', 'schiefer', HOLZ, 'holz');
  b.kasten(0.9, 1.2, -1.2, 0.14, 2.4, 0.14, BALKEN, 'holz'); b.kasten(0.9, 2.3, -0.1, 0.14, 0.14, 2.4, BALKEN, 'holz'); b.rolle(0.02, 0.02, 1.2, '#3a332b', 'glatt', [0.9, 1.7, 0.8], [0, 0, 0], 5); b.rolle(0.25, 0.2, 0.4, '#8a5a34', 'holz', [0.9, 1, 0.8], [0, 0, 0], 9);
  b.kugel(0.7, '#a85f38', 'sand', [-1.6, 0.15, 1.5], [1.2, 0.7, 1]); b.kugel(0.5, '#9a5532', 'sand', [2.1, 0.1, -2], [1, 0.8, 1]);
}
function ziegelei(b: Bauer) {
  platz(b, 2, 2, '#a88866', 'sand');
  wand(b, -0.6, 0, -1, 3.6, 2, 2.8, '#b56a4c', 'ziegel'); dach(b, -0.6, 2, -1, 3.6, 2.8, 1.4, '#8c4f35', 'dach', '#b56a4c', 'ziegel');
  b.rolle(0.38, 0.62, 5.6, '#a5553a', 'ziegel', [1.9, 2.8, -1.7], [0, 0, 0], 12); b.rolle(0.48, 0.48, 0.24, '#8a4530', 'stein', [1.9, 5.6, -1.7], [0, 0, 0], 12);
  b.kugel(1, '#a85c40', 'ziegel', [1.5, 0.2, 1.1], [1, 1.1, 1]); b.kasten(1.5, 0.45, 2.02, 0.7, 0.8, 0.3, '#2b1d17', 'glatt'); b.kasten(1.5, 0.25, 2.1, 0.5, 0.3, 0.2, '#ff8a2a', 'leuchte');
  tuer(b, -1.4, 0.4, 'z'); fenster(b, 0.1, 1.1, 0.4, 'z', 0.6, 0.6);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.kasten(-1.9 + i * 0.56, 0.2 + j * 0.34, 1.9, 0.5, 0.3, 0.8, ['#bf6242', '#b35638'][(i + j) % 2]!, 'ziegel');
}
function hof(b: Bauer) {
  platz(b, 3, 2, '#b39a66', 'sand');
  wand(b, -2, 0, -0.8, 3.6, 2, 3, PUTZ, 'putz'); fachwerk(b, -2, 0, -0.8, 3.6, 2, 3); dach(b, -2, 2, -0.8, 3.6, 3, 1.7, STROH, 'fell', PUTZ, 'putz', false, 0.4);
  tuer(b, -2.7, 0.7, 'z', '#4f7a5f'); fenster(b, -1.3, 1.1, 0.7, 'z', 0.6, 0.6, '#f4ecd9', '#4f7a5f');
  wand(b, 2.3, 0, -0.9, 3.2, 2.6, 3.2, '#a8482f', 'holz'); dach(b, 2.3, 2.6, -0.9, 3.2, 3.2, 1.9, '#8a7a5a', 'schiefer', '#a8482f', 'holz', true);
  b.kasten(2.3, 1.05, 0.74, 1.7, 2.1, 0.1, '#e9dfc6', 'holz'); b.kasten(2.3, 1.05, 0.78, 1.45, 1.85, 0.1, '#7e3423', 'holz'); b.kasten(2.3, 3.4, 0.74, 0.8, 0.8, 0.1, '#3a261a', 'holz');
  b.rolle(0.5, 0.5, 0.8, '#dcb95c', 'fell', [0.1, 0.5, 1.9], [0, 0, H], 12); b.rolle(0.5, 0.5, 0.8, '#d2ad50', 'fell', [-1, 0.5, 2.2], [0, 0.5, H], 12); zaun(b, -4.1, 2.6, -1.8, 2.6); zaun(b, 1.4, 2.6, 4.1, 2.6);
}
function muehle(b: Bauer) {
  platz(b, 2, 2, '#a5aa76', 'gras');
  b.rolle(1.35, 1.95, 5, '#eee5cf', 'putz', [0, 2.5, -0.2], [0, 0, 0], 12); b.rolle(2.05, 2.1, 0.5, STEIN, 'stein', [0, 0.25, -0.2], [0, 0, 0], 12);
  b.rolle(0.15, 1.6, 1.5, '#8c4f35', 'dach', [0, 5.75, -0.2], [0, 0, 0], 12); b.kasten(0, 5.3, 1.1, 0.3, 0.3, 1.2, BALKEN, 'holz');
  tuer(b, 0, 1.75, 'z'); fenster(b, 0, 2.9, 1.4, 'z', 0.5, 0.7); fenster(b, 1.55, 2.4, -0.2, 'x', 0.5, 0.7); b.rolle(1.9, 1.9, 0.12, '#8a6844', 'holz', [0, 3.6, -0.2], [0, 0, 0], 14);
  sack(b, 1.9, 1.7); sack(b, 2.2, 1.3); sack(b, 1.8, 1.2); busch(b, -2.2, 2, 0.4);
}
/** Die Flügel drehen sich eigens. Achse zeigt nach vorn, Nabe im Ursprung. */
function fluegel(b: Bauer) {
  b.rolle(0.22, 0.22, 0.4, BALKEN, 'holz', [0, 0, 0], [H, 0, 0], 10);
  for (let i = 0; i < 4; i++) {
    const w = i * H;
    const q = (a: number, r: number): [number, number] => [Math.cos(w) * r - Math.sin(w) * a, Math.sin(w) * r + Math.cos(w) * a];
    const teil = (a: number, r: number, l: number, h: number, f: string, art: Stoff, z: number) => { const [x, y] = q(a, r); const g = new THREE.BoxGeometry(l, h, 0.05); b.rein(g, f, art, [x, y, z], [0, 0, w]); };
    teil(0, 1.7, 3.2, 0.12, BALKEN, 'holz', 0.1); teil(0.38, 1.95, 2.5, 0.6, '#f4ecd9', 'stoff', 0.08); for (let k = 0; k < 5; k++) teil(0.38, 0.8 + k * 0.58, 0.05, 0.7, BALKEN, 'holz', 0.13);
  }
}
function schule(b: Bauer) {
  platz(b, 3, 2, '#c2b594', 'pflaster');
  wand(b, 0, 0, -0.6, 7.2, 3.2, 3.8, '#e8d3a2', 'putz'); for (const y of [0.4, 3.2]) b.kasten(0, y, -0.6, 7.4, 0.18, 4, '#f6efdc', 'glatt');
  dach(b, 0, 3.25, -0.6, 7.2, 3.8, 1.9, '#a6492d', 'dach', '#e8d3a2', 'putz');
  b.kasten(0, 2.5, 1.4, 2.3, 5, 0.5, '#f0e2bd', 'putz'); dach(b, 0, 5, 1.1, 1.6, 2.3, 1, '#a6492d', 'dach', '#f0e2bd', 'putz', true, 0.15);
  tuer(b, 0, 1.68, 'z', '#2f5560', 1.1, 1.9); b.rolle(0.36, 0.36, 0.1, '#fbf6e8', 'glatt', [0, 4.2, 1.7], [H, 0, 0], 18); b.kasten(0, 4.3, 1.78, 0.05, 0.24, 0.04, '#2b2b2b', 'glatt'); b.kasten(0.08, 4.2, 1.78, 0.18, 0.05, 0.04, '#2b2b2b', 'glatt');
  for (const x of [-2.9, -1.8, 1.8, 2.9]) fenster(b, x, 1.8, 1.32, 'z', 0.7, 1.5); for (const z of [-1.5, 0.2]) fenster(b, 3.62, 1.8, z, 'x', 0.7, 1.5);
  b.kasten(0, 6.2, -0.6, 0.9, 1.2, 0.9, '#f6efdc', 'glatt'); spitz(b, 0, 6.8, -0.6, 0.9, 0.9, 1, SCHIEFER, 'schiefer', 0.15); b.kugel(0.24, GOLD, 'lack', [0, 6.2, -0.1]);
  busch(b, -3.8, 2.2, 0.4); busch(b, 3.8, 2.2, 0.4); b.kasten(-2.4, 0.4, 2.3, 1.4, 0.1, 0.4, HOLZ, 'holz');
}
function mine(b: Bauer) {
  platz(b, 2, 2, '#8f8877', 'stein');
  b.kugel(2.3, '#8a8478', 'stein', [-0.3, 0, -1], [1.15, 1.35, 0.9]); b.kugel(1.4, '#7d776c', 'stein', [1.6, 0, -1.6], [1, 1.1, 1]);
  for (const x of [-1.2, 0.6]) b.kasten(x, 1, 1.15, 0.28, 2, 0.28, BALKEN, 'holz'); b.kasten(-0.3, 2.05, 1.15, 2.4, 0.3, 0.32, BALKEN, 'holz'); b.kasten(-0.3, 0.95, 0.95, 1.6, 1.9, 0.3, '#17130f', 'glatt');
  for (const x of [-0.65, 0.05]) b.kasten(x, 0.1, 2, 0.08, 0.08, 1.7, '#5b5550', 'lack'); for (let i = 0; i < 4; i++) b.kasten(-0.3, 0.05, 1.4 + i * 0.42, 1.1, 0.07, 0.16, BALKEN, 'holz');
  b.kasten(-0.3, 0.55, 2.1, 0.95, 0.55, 0.8, '#6b4a30', 'holz'); for (const [x, z] of [[-0.5, 2], [-0.1, 2.2], [-0.3, 1.95]] as const) b.kugel(0.24, '#9a5a40', 'stein', [x, 0.88, z]);
  b.kugel(0.4, '#9a5a40', 'stein', [1.9, 0.15, 1.7]); b.kugel(0.3, '#8f5139', 'stein', [2.3, 0.1, 1.2]); b.kasten(-1.45, 1.75, 1.35, 0.2, 0.3, 0.2, '#ffcf6a', 'leuchte');
}
function schmiede(b: Bauer) {
  platz(b, 2, 2, '#948a7a', 'pflaster');
  wand(b, -0.7, 0, -0.9, 3.5, 2.1, 3, '#a39a89', 'stein'); dach(b, -0.7, 2.1, -0.9, 3.5, 3, 1.6, '#4d5560', 'schiefer', '#a39a89', 'stein');
  b.kasten(-1.8, 3, -1.6, 0.9, 5.2, 0.9, '#8a8172', 'stein'); b.kasten(-1.8, 5.6, -1.6, 1.1, 0.2, 1.1, '#6d665a', 'stein');
  for (const [x, z] of [[1.4, 1.9], [2.4, 1.9], [2.4, -1.6]] as const) b.kasten(x, 1, z, 0.16, 2, 0.16, BALKEN, 'holz'); b.kasten(1.8, 2.05, 0.1, 1.8, 0.14, 4.4, '#5a4a3a', 'schiefer', 0, 0);
  b.kasten(1.9, 0.4, -0.7, 0.9, 0.8, 0.9, '#6d665a', 'stein'); b.kasten(1.9, 0.86, -0.7, 0.6, 0.16, 0.6, '#ff7a1c', 'leuchte');
  b.rolle(0.22, 0.28, 0.5, '#6e4a2e', 'rinde', [1.8, 0.25, 0.8], [0, 0, 0], 9); b.kasten(1.8, 0.62, 0.8, 0.75, 0.22, 0.26, '#3c4247', 'lack');
  tuer(b, -1, 0.6, 'z', '#5a3a22', 0.9, 1.5); fenster(b, 0.3, 1.2, 0.6, 'z', 0.5, 0.6); fass(b, -2.3, 1.6); for (let i = 0; i < 3; i++) b.kasten(-0.6 + i * 0.3, 0.45, 1.6, 0.05, 0.9, 0.05, '#8d979c', 'lack', 0, 0.25);
}
function plantage(b: Bauer) {
  platz(b, 3, 2, '#b08a56', 'sand');
  for (const x of [-3.4, -0.6]) for (const z of [-2.2, 0.6]) b.rolle(0.1, 0.1, 1.1, BALKEN, 'holz', [x, 0.5, z], [0, 0, 0], 7);
  b.kasten(-2, 1, -0.8, 3.6, 0.14, 3.4, '#9a7146', 'holz'); b.kasten(-2, 1.95, -1, 3, 1.8, 2.5, '#c9a266', 'holz'); dach(b, -2, 2.85, -1, 3, 2.5, 1.5, '#a9a04c', 'fell', '#c9a266', 'holz', false, 0.6);
  tuer(b, -2.4, 0.3, 'z'); fenster(b, -1.2, 2, 0.28, 'z', 0.5, 0.6); for (let i = 0; i < 3; i++) b.kasten(-3.2 + i * 0.01, 0.25 + i * 0.28, 1.6 - i * 0.3, 1, 0.12, 0.35, '#9a7146', 'holz');
  for (let i = 0; i < 3; i++) { b.kasten(1.3 + i * 1.15, 0.5, -0.9, 1, 0.1, 2.4, '#8f6a42', 'holz'); b.kasten(1.3 + i * 1.15, 0.58, -0.9, 0.85, 0.07, 2.2, ['#b8431f', '#d98b1f', '#7d4a22'][i]!, 'sand'); }
  sack(b, 1.2, 1.7, '#c6783a'); sack(b, 1.75, 1.9, '#b8431f'); sack(b, 2.4, 1.6, '#d9a13a'); kiste(b, 3.4, 1.8);
}
function theater(b: Bauer) {
  platz(b, 3, 3, '#cfc6b0', 'platten');
  wand(b, 0, 0, -1, 7.4, 5, 5.8, '#e2c9a0', 'putz'); b.kasten(0, 5.05, -1, 7.8, 0.3, 6.2, '#f6efdc', 'glatt'); b.kasten(0, 6, -1.8, 5.4, 1.8, 3.8, '#d6bb8f', 'putz'); spitz(b, 0, 6.9, -1.8, 5.4, 3.8, 1.5, '#5f8f7c', 'schiefer', 0.3);
  for (let i = 0; i < 6; i++) b.rolle(0.24, 0.28, 3.7, '#f6efdc', 'glatt', [-2.75 + i * 1.1, 2.35, 3], [0, 0, 0], 12);
  for (let i = 0; i < 4; i++) b.kasten(0, 0.12 + i * 0.13, 3.7 - i * 0.22, 7, 0.14, 0.9, '#ddd3bb', 'platten');
  b.kasten(0, 4.35, 2.7, 6.6, 0.4, 1.7, '#f6efdc', 'glatt'); dach(b, 0, 4.55, 2.5, 1.9, 6.6, 1.4, '#5f8f7c', 'schiefer', '#efe2c2', 'putz', true, 0.12); b.kugel(0.32, GOLD, 'lack', [0, 5, 3.5], [1, 1, 0.4]);
  for (const x of [-1.65, 0, 1.65]) { b.kasten(x, 1.5, 1.92, 0.95, 2, 0.12, '#8a2f2c', 'holz'); } for (const x of [-2.2, 2.2]) b.kasten(x, 3, 1.95, 0.7, 1.9, 0.06, '#b8322c', 'stoff');
  for (const z of [-3, -1.4, 0.2]) { fenster(b, 3.72, 1.7, z, 'x', 0.8, 1.5); fenster(b, 3.72, 3.9, z, 'x', 0.8, 1); }
  for (const s of [-1, 1]) { busch(b, s * 3.9, 3.8, 0.45); b.rolle(0.05, 0.06, 1.8, '#33373a', 'glatt', [s * 3.3, 0.9, 4.1], [0, 0, 0], 7); b.kugel(0.2, '#ffe2a0', 'leuchte', [s * 3.3, 1.9, 4.1]); }
}
function speicher(b: Bauer) {
  platz(b, 2, 2, '#a99b80', 'pflaster');
  wand(b, 0, 0, -0.4, 4.4, 2.4, 3.8, '#a8553d', 'ziegel'); b.kasten(0, 3.7, -0.4, 4.4, 2.6, 3.8, '#a8553d', 'ziegel'); fachwerk(b, 0, 2.4, -0.4, 4.4, 2.6, 3.8);
  dach(b, 0, 5, -0.4, 3.8, 4.4, 2.6, '#7d4330', 'dach', '#a8553d', 'ziegel', true);
  b.kasten(0, 1, 1.55, 1.7, 2, 0.12, '#6e4427', 'holz'); for (const y of [3.6, 5.9]) b.kasten(0, y, 1.55, 1, 1.2, 0.12, '#4f7a5f', 'holz'); b.kasten(0, 7.2, 2, 0.16, 0.16, 1.4, BALKEN, 'holz'); b.rolle(0.02, 0.02, 2.4, '#3a332b', 'glatt', [0, 6, 2.6], [0, 0, 0], 5); kiste(b, 0, 2.6, 0.6, 4.2);
  for (const x of [-1.5, 1.5]) fenster(b, x, 3.6, 1.55, 'z', 0.45, 0.6); kiste(b, -1.9, 2.2, 0.7); kiste(b, -1.2, 2.4, 0.5); fass(b, 1.7, 2.1); fass(b, 2.2, 1.9); fass(b, 2, 2.4);
}
function brunnen(b: Bauer) {
  platz(b, 1, 1, '#b7a27a', 'pflaster');
  b.rolle(0.8, 0.86, 0.8, STEIN, 'stein', [0, 0.4, 0], [0, 0, 0], 14); b.rolle(0.64, 0.64, 0.05, '#4d8fa5', 'glas', [0, 0.78, 0], [0, 0, 0], 14);
  for (const x of [-0.72, 0.72]) b.kasten(x, 1.2, 0, 0.12, 1.7, 0.12, BALKEN, 'holz'); dach(b, 0, 2, 0, 1.5, 1.1, 0.55, PFANNEN, 'dach', BALKEN, 'holz', false, 0.15); b.rolle(0.09, 0.09, 1.4, HOLZ, 'holz', [0, 1.6, 0], [0, 0, H], 8);
}
function garten(b: Bauer) {
  platz(b, 2, 2, '#8bab4e', 'gras'); b.kasten(0, 0.08, 0, 5.4, 0.06, 0.8, '#d3c096', 'sand'); b.kasten(0, 0.08, 0, 0.8, 0.06, 5.4, '#d3c096', 'sand');
  const f = ['#e0556a', '#f0c33e', '#8a5fc0', '#f2f0e4'];
  for (const [i, [x, z]] of ([[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]] as const).entries()) {
    b.kasten(x, 0.12, z, 2, 0.2, 2, '#6f4f34', 'sand');
    for (let k = 0; k < 16; k++) { const [a, c] = [x - 0.75 + (k % 4) * 0.5, z - 0.75 + Math.floor(k / 4) * 0.5]; perle(b, 0.22, '#5b8a3a', 'laub', a, 0.28, c, undefined, 4); perle(b, 0.14, f[(i + k) % 4]!, 'laub', a, 0.48, c, undefined, 4); }
  }
  b.rolle(0.5, 0.6, 0.5, STEIN, 'stein', [0, 0.3, 0], [0, 0, 0], 12); b.rolle(0.12, 0.2, 1, STEIN, 'stein', [0, 1, 0], [0, 0, 0], 10); b.kugel(0.3, '#e8dfca', 'stein', [0, 1.7, 0]);
}
/** Der Leuchtturm wächst mit jedem Bauabschnitt, darunter bleibt das Gerüst stehen, bis er fertig ist. */
function leuchtturm(b: Bauer, stufe: number) {
  platz(b, 3, 3, '#c9bf9f', 'platten');
  for (const [r, y] of [[4, 0.3], [3.5, 0.8]] as const) b.rolle(r, r + 0.15, 0.55, '#d8ccb0', 'platten', [0, y, 0], [0, PI / 8, 0], 8);
  if (stufe > 0) { b.rolle(2.1, 2.6, 5, '#f1e8d2', 'platten', [0, 3.5, 0], [0, 0, 0], 20); b.rolle(2.3, 2.3, 0.3, GOLD, 'lack', [0, 6, 0], [0, 0, 0], 20); b.kasten(0, 2, 2.4, 1.2, 2, 0.5, '#6e2f34', 'holz'); for (const s of [-1, 1]) b.rolle(0.18, 0.2, 2.4, '#f6efdc', 'glatt', [s * 0.95, 2.2, 2.75], [0, 0, 0], 10); b.kasten(0, 3.5, 2.7, 2.6, 0.3, 0.8, '#f6efdc', 'glatt'); }
  if (stufe > 1) { b.rolle(1.7, 2.1, 5, '#b8452f', 'putz', [0, 8.6, 0], [0, 0, 0], 20); b.rolle(1.95, 1.95, 0.3, GOLD, 'lack', [0, 11.1, 0], [0, 0, 0], 20); fenster(b, 0, 8.4, 1.95, 'z', 0.6, 1.1); fenster(b, 1.95, 8.4, 0, 'x', 0.6, 1.1); }
  if (stufe > 2) { b.rolle(1.4, 1.7, 4.4, '#f1e8d2', 'putz', [0, 13.4, 0], [0, 0, 0], 20); b.rolle(2.1, 1.5, 0.5, '#d8ccb0', 'platten', [0, 15.7, 0], [0, 0, 0], 20); for (let i = 0; i < 16; i++) b.kasten(Math.cos((i * PI) / 8) * 1.95, 16.3, Math.sin((i * PI) / 8) * 1.95, 0.08, 0.8, 0.08, '#33373a', 'glatt'); b.rein(new THREE.TorusGeometry(1.95, 0.06, 6, 28), '#33373a', 'glatt', [0, 16.7, 0], [H, 0, 0]); fenster(b, 0, 13, 1.62, 'z', 0.5, 0.9); }
  if (stufe > 3) { b.rolle(1.1, 1.1, 1.9, '#ffe9a8', 'leuchte', [0, 16.9, 0], [0, 0, 0], 16); for (let i = 0; i < 8; i++) b.kasten(Math.cos((i * PI) / 4) * 1.14, 16.9, Math.sin((i * PI) / 4) * 1.14, 0.1, 1.9, 0.1, GOLD, 'lack'); b.kugel(1.5, GOLD, 'lack', [0, 17.8, 0], [1, 0.95, 1]); b.kugel(0.24, GOLD, 'lack', [0, 19.5, 0]); b.rolle(0.05, 0.05, 1.6, GOLD, 'lack', [0, 20, 0], [0, 0, 0], 6); }
  else {
    const h = 4 + stufe * 4.6;
    for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) b.kasten(x, h / 2, z, 0.16, h, 0.16, '#a07b50', 'holz');
    for (let y = 2.4; y < h; y += 2.4) for (const s of [-3, 3]) { b.kasten(0, y, s, 6.1, 0.1, 0.4, '#b48c5c', 'holz'); b.kasten(s, y, 0, 0.4, 0.1, 6.1, '#b48c5c', 'holz'); }
    staemme(b, 0, 3.9, 2.4, 3);
  }
}

// --- Natur ---
function laubbaum(b: Bauer, v: number) {
  const f = ['#5f8f36', '#4f8038', '#7a9a3a'][v]!;
  b.rolle(0.1, 0.17, 1.3, '#6b4c30', 'rinde', [0, 0.65, 0], [0, 0, 0], 6);
  const g = (r: number, x: number, y: number, z: number) => b.rein(new THREE.SphereGeometry(r, 7, 5), ton(f, 1.18), 'laub', [x, y, z], [v, y, 0], [1, 0.9, 1], ton(f, 0.55));
  g(1, 0, 2, 0); g(0.68, 0.55, 1.75, 0.3); g(0.62, -0.42, 2.45, 0.05);
}
function tanne(b: Bauer) { b.rolle(0.1, 0.16, 0.9, '#5d4029', 'rinde', [0, 0.45, 0], [0, 0, 0], 6); for (const [r, y, h] of [[1, 1.25, 1.5], [0.78, 2.1, 1.3], [0.52, 2.95, 1.2]] as const) b.rein(new THREE.ConeGeometry(r, h, 8), '#41703f', 'laub', [0, y, 0], [0, y, 0], [1, 1, 1], '#274a2c'); }
function palme(b: Bauer) {
  for (let i = 0; i < 5; i++) b.rolle(0.13 - i * 0.01, 0.16 - i * 0.01, 0.75, '#9a7a52', 'rinde', [i * i * 0.03, 0.35 + i * 0.68, 0], [0, 0, -0.06 * i], 7);
  for (let i = 0; i < 8; i++) { const w = (i / 8) * PI * 2; const g = new THREE.PlaneGeometry(1.9, 0.5, 5, 1); const p = g.attributes['position']!; for (let k = 0; k < p.count; k++) { const x = p.getX(k) + 0.95; p.setZ(k, 0.32 * Math.sin((x / 1.9) * PI * 0.62) - (x * x) * 0.3); p.setY(k, p.getY(k) * (1 - Math.abs(x / 1.9 - 0.35) * 1.2)); p.setX(k, x); } g.rotateX(-H); g.computeVertexNormals(); b.rein(g, '#6f9f3c', 'laub', [0.48, 3.45, 0], [0, w, 0]); }
  b.kugel(0.14, '#7a5230', 'rinde', [0.6, 3.3, 0.12]); b.kugel(0.14, '#7a5230', 'rinde', [0.38, 3.28, -0.1]);
}
function kornfeld(b: Bauer) { b.kasten(0, 0.02, 0, 2.95, 0.1, 2.95, '#a8803f', 'sand'); for (let i = 0; i < 6; i++) b.kasten(0, 0.34, -1.25 + i * 0.5, 2.8, 0.62, 0.26, i % 2 ? '#e2b94c' : '#d9ab3f', 'fell'); }
function gewuerzfeld(b: Bauer) { b.kasten(0, 0.02, 0, 2.95, 0.1, 2.95, '#8a5a38', 'sand'); for (let i = 0; i < 9; i++) { const [x, z] = [-0.95 + (i % 3) * 0.95, -0.95 + Math.floor(i / 3) * 0.95]; perle(b, 0.36, '#4f8a45', 'laub', x, 0.32, z, '#2f5a30'); perle(b, 0.1, '#d8452c', 'laub', x + 0.2, 0.52, z + 0.18, undefined, 3); perle(b, 0.1, '#e8902c', 'laub', x - 0.16, 0.56, z + 0.16, undefined, 3); } }
function schaf(b: Bauer) { b.kugel(0.42, '#f3efe4', 'fell', [0, 0.62, 0], [1.25, 0.9, 0.9]); b.kugel(0.19, '#3b342e', 'fell', [0.6, 0.76, 0], [1.2, 1, 0.8]); for (const [x, z] of [[-0.28, -0.18], [-0.28, 0.18], [0.28, -0.18], [0.28, 0.18]] as const) b.kasten(x, 0.18, z, 0.09, 0.38, 0.09, '#3b342e', 'glatt'); }

// --- Leute und Karren. Etwas zu groß gezeichnet, sonst sieht man sie aus der Höhe nicht. ---
function mensch(b: Bauer, f: string, hose: string, rock: boolean) {
  b.rolle(rock ? 0.17 : 0.18, rock ? 0.34 : 0.2, 0.75, rock ? f : hose, 'stoff', [0, 0.4, 0], [0, 0, 0], 9); b.kapsel(0.22, 0.38, f, 'stoff', [0, 1.05, 0], [0, 0, 0], [1, 1, 0.8]);
  for (const s of [-1, 1]) b.kapsel(0.075, 0.42, f, 'stoff', [s * 0.28, 1.02, 0.05], [0.25, 0, s * 0.16]);
  b.kugel(0.19, '#e2ad86', 'glatt', [0, 1.58, 0]); if (rock) { b.kugel(0.2, '#7a4a2c', 'fell', [0, 1.64, -0.07], [1.05, 1, 0.95]); b.kugel(0.09, '#7a4a2c', 'fell', [0, 1.8, -0.14]); b.kasten(0, 0.5, 0.27, 0.3, 0.62, 0.05, '#f4ecd9', 'stoff', 0, -0.2); } else { b.rolle(0.32, 0.34, 0.06, '#c9a55c', 'fell', [0, 1.68, 0], [0, 0, 0], 12); b.rolle(0.16, 0.2, 0.2, '#c9a55c', 'fell', [0, 1.78, 0], [0, 0, 0], 10); }
}
function karren(b: Bauer) {
  mensch(b, '#a8452f', '#4a4038', false);
  b.kasten(0, 0.72, 1.5, 1.05, 0.12, 1.6, HOLZ, 'holz'); for (const s of [-1, 1]) { b.kasten(s * 0.52, 0.92, 1.5, 0.07, 0.36, 1.6, HOLZ, 'holz'); b.rolle(0.42, 0.42, 0.1, '#6b4a30', 'holz', [s * 0.64, 0.42, 1.6], [0, 0, H], 14); b.kasten(s * 0.36, 0.86, 0.45, 0.06, 0.06, 0.9, BALKEN, 'holz'); }
}
function ladung(b: Bauer) { kiste(b, -0.22, 1.2, 0.46, 0.78); kiste(b, 0.24, 1.25, 0.4, 0.78, '#c79a62'); sack(b, 0, 1.85, '#d8c79f', 0.76); sack(b, 0.28, 1.8, '#cdb88c', 0.76); }

// --- Schiffe: Bug zeigt nach +z, Wasserlinie bei y = 0 ---
function rumpf(b: Bauer, l: number, w: number, h: number, f: string, streif: string) {
  const n = 12;
  const quer = (i: number) => { const t = i / n; const breit = (w / 2) * Math.pow(Math.sin(Math.min(1, 0.32 + t * 0.95) * PI * 0.5 + (t > 0.55 ? (t - 0.55) * 2.6 : 0)), 0.8); return { z: -l / 2 + l * t, b: t === 1 ? 0.03 : Math.max(0.05, breit), o: h * (0.72 + 1.1 * Math.pow(Math.abs(t - 0.42) * 1.6, 2.2)) }; };
  for (let i = 0; i < n; i++) {
    const [p, q] = [quer(i), quer(i + 1)];
    for (const s of [1, -1]) {
      const e = (r: typeof p, k: number, y: number) => [s * r.b * k, y, r.z] as const;
      const v = (a: readonly [number, number, number], c: readonly [number, number, number], d: readonly [number, number, number], g: readonly [number, number, number], farbe: string) => (s > 0 ? b.viereck(a, d, g, c, farbe, 'holz') : b.viereck(a, c, g, d, farbe, 'holz'));
      v(e(p, 0.55, -0.9), e(p, 0.92, 0.2), e(q, 0.55, -0.9), e(q, 0.92, 0.2), ton(f, 0.75)); v(e(p, 0.92, 0.2), e(p, 1, p.o * 0.72), e(q, 0.92, 0.2), e(q, 1, q.o * 0.72), f); v(e(p, 1, p.o * 0.72), e(p, 1.02, p.o), e(q, 1, q.o * 0.72), e(q, 1.02, q.o), streif);
    }
    b.viereck([-p.b, p.o * 0.72, p.z], [-q.b, q.o * 0.72, q.z], [q.b, q.o * 0.72, q.z], [p.b, p.o * 0.72, p.z], '#b98f5e', 'holz');
  }
  const heck = quer(0); b.viereck([-heck.b, -0.6, heck.z], [-heck.b, heck.o, heck.z], [heck.b, heck.o, heck.z], [heck.b, -0.6, heck.z], f, 'holz');
}
function segel(b: Bauer, x: number, y: number, z: number, w: number, h: number, f: string, streif?: string) {
  for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(w, h, 6, 5); const p = g.attributes['position']!; for (let i = 0; i < p.count; i++) { const [u, v] = [p.getX(i) / w, p.getY(i) / h]; p.setZ(i, (0.25 - u * u) * 2.2 * (1 - v * 0.7) * 0.9 + s * 0.02); p.setX(i, p.getX(i) * (1 - (v + 0.5) * 0.16)); } if (s < 0) { const q = g.index!; for (let i = 0; i < q.count; i += 3) { const t = q.getX(i); q.setX(i, q.getX(i + 1)); q.setX(i + 1, t); } } g.computeVertexNormals(); b.rein(g, f, 'stoff', [x, y, z]); if (streif) b.rein(new THREE.CircleGeometry(h * 0.24, 20), streif, 'stoff', [x, y, z + 0.52 + s * 0.06], [0, s > 0 ? 0 : PI, 0]); }
  b.rolle(0.07, 0.07, w + 0.5, BALKEN, 'holz', [x, y + h / 2, z], [0, 0, H], 7); b.rolle(0.06, 0.06, w * 1.08 + 0.3, BALKEN, 'holz', [x, y - h / 2, z], [0, 0, H], 7);
}
function schiff(b: Bauer, f: string, streif: string, tuch: string, zeichen: string) {
  rumpf(b, 9.5, 2.9, 1.5, f, streif);
  b.kasten(0, 1.9, -3.8, 2.3, 1.2, 1.7, f, 'holz'); b.kasten(0, 2.55, -3.8, 2.5, 0.12, 1.9, streif, 'holz'); for (const x of [-0.6, 0.6]) b.kasten(x, 1.95, -4.68, 0.5, 0.5, 0.08, '#ffd98a', 'fensterlicht');
  for (const [z, h] of [[1.6, 7.2], [-1.5, 8.2]] as const) b.rolle(0.09, 0.15, h, BALKEN, 'holz', [0, h / 2 + 0.8, z], [0, 0, 0], 8);
  segel(b, 0, 3.6, 1.75, 3.6, 2.5, tuch); segel(b, 0, 6.2, 1.75, 2.7, 1.9, tuch); segel(b, 0, 4, -1.35, 4.2, 2.9, tuch, zeichen); segel(b, 0, 7, -1.35, 3.1, 2.1, tuch);
  b.rolle(0.05, 0.1, 3, BALKEN, 'holz', [0, 2.3, 5.4], [H - 0.35, 0, 0], 7); b.viereck([0, 2.9, 6.3], [0, 7, 1.9], [0, 2.4, 2.3], [0, 2.4, 2.3], tuch, 'stoff'); b.viereck([0, 2.4, 2.3], [0, 7, 1.9], [0, 2.9, 6.3], [0, 2.9, 6.3], tuch, 'stoff');
  b.kasten(0, 9.2, -1.95, 0.04, 0.5, 0.9, zeichen, 'stoff'); kiste(b, 0.5, 0.1, 0.6, 1.1); kiste(b, -0.5, -0.2, 0.6, 1.1); fass(b, 0.4, 3, 1.15);
}
function treibgut(b: Bauer) { b.kasten(0, 0.15, 0, 1.1, 0.8, 0.8, '#a8733f', 'holz', 0.3, 0.12); for (const x of [-0.35, 0.35]) b.kasten(x, 0.17, 0, 0.1, 0.86, 0.86, GOLD, 'lack', 0.3, 0.12); b.kapsel(0.12, 0.9, '#8a5a34', 'holz', [0.8, 0, 0.7], [H, 0.6, 0]); }
function boot(b: Bauer) { rumpf(b, 3.6, 1.3, 0.6, '#3f7fa5', '#f0e6cf'); mensch(b, '#d49a2f', '#4a4038', false); b.rolle(0.04, 0.06, 3, BALKEN, 'holz', [0, 1.9, 0.7], [0, 0, 0], 6); segel(b, 0, 2.5, 0.75, 1.5, 1.3, '#f0e6cf'); }
function pfeil(b: Bauer) { b.kasten(0, -0.35, 0, 0.5, 0.9, 0.3, '#ffc93c', 'leuchte'); b.viereck([-0.8, 0.05, 0.15], [0.8, 0.05, 0.15], [0, 1, 0.15], [0, 1, 0.15], '#ffd75e', 'leuchte'); b.viereck([0.8, 0.05, -0.15], [-0.8, 0.05, -0.15], [0, 1, -0.15], [0, 1, -0.15], '#e8a92c', 'leuchte'); b.viereck([0.8, 0.05, 0.15], [0.8, 0.05, -0.15], [0, 1, -0.15], [0, 1, 0.15], '#e8a92c', 'leuchte'); }
function ruf(b: Bauer) { b.rolle(0.3, 0.16, 0.95, '#e8482f', 'leuchte', [0, 0.45, 0], [0, 0, 0], 12); b.kugel(0.21, '#e8482f', 'leuchte', [0, -0.35, 0]); }

const BAUPLAENE = {
  haus0a: (b: Bauer) => siedler(b, 0), haus0b: (b: Bauer) => siedler(b, 1), haus1a: (b: Bauer) => buerger(b, 0), haus1b: (b: Bauer) => buerger(b, 1),
  haus2a: (b: Bauer) => haendler(b, 0), haus2b: (b: Bauer) => haendler(b, 1), haus3a: (b: Bauer) => kaufmann(b, 0), haus3b: (b: Bauer) => kaufmann(b, 1),
  kontor, markt, holz: holzfaeller, fischer, schaefer, weberei, kapelle, lehmgrube, ziegelei, hof, muehle, schule, mine, schmiede, plantage, theater, speicher, brunnen, garten,
  leuchtturm0: (b: Bauer) => leuchtturm(b, 0), leuchtturm1: (b: Bauer) => leuchtturm(b, 1), leuchtturm2: (b: Bauer) => leuchtturm(b, 2), leuchtturm3: (b: Bauer) => leuchtturm(b, 3), leuchtturm4: (b: Bauer) => leuchtturm(b, 4),
  fluegel, baum0: (b: Bauer) => laubbaum(b, 0), baum1: (b: Bauer) => laubbaum(b, 1), baum2: (b: Bauer) => laubbaum(b, 2), tanne, palme, kornfeld, gewuerzfeld, schaf,
  mann: (b: Bauer) => mensch(b, '#4f7f9f', '#4a4038', false), frau: (b: Bauer) => mensch(b, '#b5563f', '#4a4038', true), karren, ladung,
  schiff: (b: Bauer) => schiff(b, '#8a5a34', '#2f6a78', '#f4ecd9', '#c9402e'), haendlerschiff: (b: Bauer) => schiff(b, '#6e3f2c', '#d9a13a', '#e9c06a', '#7a2f34'), boot, treibgut, pfeil, ruf,
} satisfies Record<string, (b: Bauer) => void>;
export type Modell = keyof typeof BAUPLAENE;
export const MODELLE = Object.keys(BAUPLAENE) as Modell[];
/** Was sich dreht oder fährt, braucht alle Seiten. Häuser stehen immer gleich zur Kamera, ihre Rückwand sieht nie jemand. */
const RUNDUM = new Set<Modell>(['fluegel', 'schaf', 'mann', 'frau', 'karren', 'ladung', 'schiff', 'haendlerschiff', 'boot', 'treibgut', 'pfeil', 'ruf', 'baum0', 'baum1', 'baum2', 'tanne', 'palme']);
export function modellBauen(m: Modell): THREE.BufferGeometry { const b = new Bauer(0, RUNDUM.has(m)); BAUPLAENE[m](b); return b.eins(); }
export function modellFuer(art: Art, stufe = 0, id = 0): Modell {
  if (art === 'haus') return `haus${stufe as 0 | 1 | 2 | 3}${id % 2 ? 'b' : 'a'}`;
  if (art === 'leuchtturm') return `leuchtturm${stufe as 0 | 1 | 2 | 3 | 4}`;
  return art === 'weg' ? 'brunnen' : art;
}
/** Woher es raucht, für Betriebe mit Schornstein. Meter vom Mittelpunkt. */
export const RAUCH: Partial<Record<Art, [number, number, number]>> = { ziegelei: [1.9, 5.9, -1.7], schmiede: [-1.8, 5.9, -1.6], weberei: [-1.5, 4.2, -1.2], holz: [-1.8, 3.4, -1.4], fischer: [-1.5, 3.5, -1.3] };
