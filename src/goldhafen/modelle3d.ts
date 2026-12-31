import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import * as E from './epochen3d';
import * as A from './antike3d';
import * as U from './steinzeit3d';
import * as W from './wunder3d';
import * as F from './feinde3d';
import * as Kr from './kraehe3d';
import * as Fa from './fahrzeuge3d';
import * as Fe from './feld3d';
import * as L from './leute3d';
import { brocken, fels, felsberg } from './fels3d';
import * as Fn from './feinheiten3d';
import * as Fz from './fest3d';
import * as Ti from './tiere3d';
import * as Vo from './voegel3d';
import { maschine, stoffbahnen } from './maschinen3d';
import { gelenkeAnhaengen, inGrob, schloteVon, schlotMerken } from './gelenk3d';
import * as Sch from './schiffe3d';
import * as Na from './natur3d';
import { GRUEN, bepflanzung, istGruen, pflanzen, type GruenModell } from './gruen3d';
import { BAU, type Epoche } from './waren';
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
  // Pfannen bekommen runde Firstziegel, Stroh und Schiefer eine glatte Kappe. Am Giebel sitzt ein Windbrett.
  if (art === 'dach') Fn.first(b, x, y + h + 0.06, z, w + ue * 1.7, quer, f, 0.17); else b.kasten(x, y + h + 0.1, z, quer ? 0.24 : w + ue * 1.7, 0.18, quer ? w + ue * 1.7 : 0.24, ton(f, 0.8), 'glatt');
  const vorn = w / 2 + ue * 0.8 + 0.02;
  Fn.windbrett(b, x + (quer ? 0 : vorn), y + 0.02, z + (quer ? vorn : 0), t + 0.1, h, quer, art === 'fell' ? '#7a5c30' : ton(f, 0.62));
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
function schornstein(b: Bauer, x: number, y: number, z: number, h = 1.1, f = ZIEGELROT) { schlotMerken(b, x, y + h + 0.1, z); b.kasten(x, y + h / 2, z, 0.42, h, 0.42, f, 'ziegel'); b.kasten(x, y + h, z, 0.54, 0.12, 0.54, ton(f, 0.75), 'stein'); }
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
function busch(b: Bauer, x: number, z: number, r = 0.4) { pflanzen(b, 'strauch', x, 0, z, r * 1.7, r * 1.9, x * 2 + z); }

/** Schräge Strebe in der Wandebene: Erst die Kreuze und Streben machen Fachwerk zu Fachwerk. */
function strebe(b: Bauer, x: number, y: number, z: number, seite: 'x' | 'z', lang: number, win: number, f = BALKEN) { b.rein(new THREE.BoxGeometry(0.12, lang, 0.09), f, 'holz', [x, y, z], seite === 'z' ? [0, 0, win] : [0, H, win]); }
/** Kleine bleiverglaste Fenster dicht nebeneinander, in dunklem Holz: So sahen Fenster um 1500 aus. */
function butzen(b: Bauer, x: number, y: number, z: number, seite: 'x' | 'z', n: number, h = 0.62) {
  const v = seite === 'z'; const w = n * 0.36;
  b.kasten(x, y, z, v ? w + 0.14 : 0.12, h + 0.14, v ? 0.12 : w + 0.14, '#4a3020', 'holz');
  for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * 0.36; b.kasten(x + (v ? d : 0.05), y, z + (v ? 0.05 : d), v ? 0.28 : 0.1, h, v ? 0.1 : 0.28, '#8d9a78', 'fensterlicht'); b.kasten(x + (v ? d : 0.09), y, z + (v ? 0.09 : d), v ? 0.28 : 0.04, 0.035, v ? 0.04 : 0.28, '#4a3020', 'glatt'); }
}
/** Ein Stockwerk mit Balken, Streben und Fensterreihe auf beiden sichtbaren Seiten. */
function stockwerk(b: Bauer, y: number, z: number, w: number, h: number, t: number, putz: string, balken: string, nz: number, nx: number) {
  b.kasten(0, y + h / 2, z, w, h, t, putz, 'putz');
  const [fz, fx, d] = [z + t / 2 + 0.03, w / 2 + 0.03, 0.15];
  for (const c of [d / 2, h - d / 2]) { b.kasten(0, y + c, fz, w + 0.14, d, 0.13, balken, 'holz'); b.kasten(fx, y + c, z, 0.13, d, t + 0.14, balken, 'holz'); }
  b.kasten(0, y + h * 0.36, fz, w, 0.1, 0.1, balken, 'holz'); b.kasten(fx, y + h * 0.36, z, 0.1, 0.1, t, balken, 'holz');
  for (let i = 0; i <= nz; i++) b.kasten(-w / 2 + (w * i) / nz, y + h / 2, fz, d, h, 0.12, balken, 'holz');
  for (let i = 0; i <= nx; i++) b.kasten(fx, y + h / 2, z - t / 2 + (t * i) / nx, 0.12, h, d, balken, 'holz');
  for (let i = 0; i < nz; i++) { const m = -w / 2 + (w * (i + 0.5)) / nz; if (i === 0 || i === nz - 1) strebe(b, m, y + h / 2, fz, 'z', h * 1.08, i ? -0.5 : 0.5, balken); else butzen(b, m, y + h * 0.62, fz, 'z', Math.max(2, Math.floor((w / nz - 0.2) / 0.36))); }
  for (let i = 0; i < nx; i++) { const m = z - t / 2 + (t * (i + 0.5)) / nx; if (i === 0) strebe(b, fx, y + h / 2, m, 'x', h * 1.08, 0.45, balken); else butzen(b, fx, y + h * 0.62, m, 'x', Math.max(2, Math.floor((t / nx - 0.2) / 0.36))); }
  // Balkenköpfe unter dem Überhang
  for (let i = 0; i <= nz * 2; i++) b.kasten(-w / 2 + (w * i) / (nz * 2), y - 0.08, fz - 0.06, 0.13, 0.16, 0.24, ton(balken, 0.85), 'holz');
}
/** Fachwerk im Giebeldreieck nach vorn: Kehlbalken, Pfosten, Streben und eine Luke. */
function giebelwerk(b: Bauer, y: number, z: number, w: number, h: number, balken: string) {
  for (const k of [0.02, 0.36, 0.68]) b.kasten(0, y + h * k + 0.07, z, w * (1 - k) - 0.1, 0.13, 0.1, balken, 'holz');
  b.kasten(0, y + h * 0.8, z, 0.14, h * 0.32, 0.1, balken, 'holz');
  for (const s of [-1, 1]) { b.kasten(s * w * 0.17, y + h * 0.33, z, 0.13, h * 0.62, 0.1, balken, 'holz'); strebe(b, s * w * 0.32, y + h * 0.19, z, 'z', h * 0.4, s * 0.55, balken); }
  butzen(b, 0, y + h * 0.2, z + 0.02, 'z', 2, h * 0.2); butzen(b, 0, y + h * 0.52, z + 0.02, 'z', 2, h * 0.17);
}
function siedler(b: Bauer, v: number) {
  platz(b, 2, 2, '#a98e62', 'sand');
  // Lehmwände zwischen dunklen Balken, darüber ein hohes Strohdach, das fast bis zur Tür reicht.
  const lehm = v ? '#dcc79c' : '#e6d6b2';
  wand(b, 0, 0, -0.3, 3.6, 1.6, 2.9, lehm, 'putz'); fachwerk(b, 0, 0, -0.3, 3.6, 1.6, 2.9, '#54371f'); for (const s of [-1, 1]) strebe(b, s * 1.45, 0.8, 1.2, 'z', 1.6, s * 0.4, '#54371f');
  dach(b, 0, 1.55, -0.3, v ? 2.9 : 3.6, v ? 3.6 : 2.9, 2.5, v ? '#b8944c' : '#c4a158', 'fell', lehm, 'putz', v === 1, 0.55);
  b.kasten(0, 4.15, -0.3, v ? 0.5 : 4.3, 0.2, v ? 3.7 : 0.5, '#94763c', 'fell');
  if (v) giebelwerk(b, 1.55, 1.2, 3.4, 2.3, '#54371f');
  tuer(b, v ? 0 : -0.75, 1.2, 'z', '#5d3a20', 0.8, 1.35); butzen(b, v ? 1.2 : 0.75, 0.95, 1.22, 'z', 2, 0.5); butzen(b, 1.84, 0.95, -0.3, 'x', 2, 0.5);
  b.kasten(-0.9, 3.7, -0.7, 0.5, 1.7, 0.5, '#9a8f7d', 'stein'); b.kasten(-0.9, 4.6, -0.7, 0.62, 0.12, 0.62, '#7d7466', 'stein');
  Fn.blumenkasten(b, v ? 1.2 : 0.75, 0.6, 1.24, 'z', 0.7);
  if (v) { staemme(b, -1.9, 2.1, 1.3, 2); fass(b, 2.2, 1.7); } else { zaun(b, -2.5, 2.5, 0.2, 2.5); zaun(b, 1.3, 2.5, 2.5, 2.5); b.kasten(1.9, 0.12, 1.9, 1.1, 0.16, 0.7, '#6f4f34', 'sand'); for (let i = 0; i < 6; i++) pflanzen(b, i % 2 ? 'farn' : 'strauch', 1.5 + (i % 3) * 0.38, 0.18, 1.7 + Math.floor(i / 3) * 0.36, 0.26, 0.4, i); }
}
function buerger(b: Bauer, v: number) {
  platz(b, 2, 2, '#b7a27a', 'pflaster');
  const [putz, balken, pf] = v ? ['#ecd0a8', '#6e2f22', '#96402a'] : ['#f0e6cc', '#4a2f1d', '#a84a2e'];
  // Unten schmaler Stein, oben ragt das Fachwerk über die Straße: Grund kostete Steuern, Luft nicht.
  wand(b, 0, 0, -0.3, 3.7, 1.75, 3.2, '#b5aa94', 'stein');
  stockwerk(b, 1.8, -0.15, 4.2, 1.75, 3.7, putz, balken, 4, 3);
  dach(b, 0, 3.55, -0.15, 3.7, 4.2, 3.1, pf, 'dach', putz, 'putz', true, 0.34); giebelwerk(b, 3.55, 1.74, 4, 2.9, balken); if (v) Fn.gaubeRechts(b, 1.75, 4.3, -0.5, pf, balken, putz);
  tuer(b, -0.95, 1.3, 'z', '#5d3a20', 0.85, 1.45); butzen(b, 0.7, 1, 1.32, 'z', 4, 0.6); butzen(b, 1.87, 1, -0.3, 'x', 3, 0.6);
  schornstein(b, 1.1, 4.6, -1.1, 1.7, '#9a8f7d');
  b.kasten(-0.05, 2.1, 1.95, 0.06, 0.06, 0.7, '#2b2522', 'glatt'); b.kasten(-0.05, 1.75, 2.2, 0.06, 0.5, 0.5, v ? '#3f6a55' : '#c9902f', 'holz');
  if (v) { fass(b, 1.8, 2); fass(b, 2.2, 1.7); Fn.efeu(b, 1.9, 0, 0.6, 1.5, 3.1, 'x'); } else { kiste(b, 1.9, 2, 0.5); sack(b, 2.3, 1.7); Fn.wetterhahn(b, 0, 6.75, 1.6); } busch(b, -2.3, 2.1, 0.3);
  for (const x of [-1.35, 1.35]) Fn.blumenkasten(b, x, 2.33, 1.72, 'z', 0.95);
}
function haendler(b: Bauer, v: number) {
  platz(b, 2, 2, '#b3aa98', 'pflaster');
  const [putz, balken, pf] = v ? ['#f0dcb4', '#3f2a1c', '#8a3b28'] : ['#e6c9a4', '#74301f', '#9c452c'];
  wand(b, 0, 0, -0.35, 3.9, 2, 3.4, '#c4b698', 'platten');
  for (const [x, w] of [[-1.05, 1.1], [1.05, 1.1]] as const) { b.kasten(x, 0.9, 1.37, w, 1.5, 0.1, '#3a261a', 'holz'); b.kasten(x, 1.7, 1.37, w + 0.2, 0.2, 0.16, '#d8ccb0', 'platten'); }
  b.kasten(1.05, 0.75, 1.75, 1.3, 0.12, 0.7, HOLZ, 'holz'); for (let i = 0; i < 4; i++) perle(b, 0.13, ['#c2452f', '#e3b448', '#7fae48', '#8c4a86'][i]!, 'stoff', 0.6 + i * 0.3, 0.92, 1.75);
  b.kasten(1.05, 1.95, 1.85, 1.5, 0.08, 1.05, v ? '#3f7fa5' : '#c2452f', 'stoff', 0, 0.32);
  stockwerk(b, 2.05, -0.2, 4.3, 1.75, 3.8, putz, balken, 5, 3); stockwerk(b, 3.85, -0.1, 4.65, 1.65, 4.1, putz, balken, 5, 3);
  dach(b, 0, 5.5, -0.1, 4.1, 4.65, 3.6, pf, 'dach', putz, 'putz', true, 0.34); giebelwerk(b, 5.5, 2, 4.4, 3.4, balken); for (const z of v ? [-1.25, 0.75] : [-0.25]) Fn.gaubeRechts(b, 2, 6.25, z, pf, balken, putz);
  b.kasten(0, 8, 2.35, 0.16, 0.16, 0.9, BALKEN, 'holz'); b.rolle(0.02, 0.02, 1.2, '#3a332b', 'glatt', [0, 7.4, 2.7], [0, 0, 0], 4);
  schornstein(b, -1.3, 6.8, -1.2, 1.9, '#a5654a'); fass(b, -2.2, 2); kiste(b, -1.6, 2.2, 0.5);
  Fn.schild(b, -0.1, 2.55, 1.75, v ? 2 : 3, v ? '#2f5f8a' : '#7a4a1f'); if (v) Fn.storchennest(b, 0, 9.02, -0.4); else Fn.wetterhahn(b, 0, 9.2, 1.9); for (const x of [-1.7, 1.7]) Fn.blumenkasten(b, x, 2.58, 1.74, 'z', 0.8); for (const x of [-0.9, 0.9]) Fn.blumenkasten(b, x, 4.38, 1.98, 'z', 0.8);
  if (v) Fn.efeu(b, 1.98, 0, -1, 1.6, 2.6, 'x');
}
function kaufmann(b: Bauer, v: number) {
  platz(b, 2, 2, '#c5bda9', 'platten');
  if (v) {
    // Patrizierhaus: Sandstein unten, drei auskragende Geschosse, dazu ein Erkerturm an der Ecke.
    wand(b, -0.1, 0, -0.35, 4.2, 2.1, 3.7, '#cdbb94', 'platten'); tuer(b, -0.6, 1.5, 'z', '#5a2c22', 1, 1.65); butzen(b, 0.7, 1.15, 1.52, 'z', 3, 0.8); butzen(b, 2.02, 1.15, -0.6, 'x', 4, 0.8);
    stockwerk(b, 2.15, -0.25, 4.5, 1.7, 4, '#f3e8cf', '#3f2a1c', 5, 3); stockwerk(b, 3.9, -0.2, 4.75, 1.6, 4.2, '#f3e8cf', '#3f2a1c', 5, 3);
    dach(b, 0, 5.5, -0.2, 4.75, 4.2, 3.3, '#8a3b28', 'dach', '#f3e8cf', 'putz', false, 0.32);
    for (const x of [-1.2, 0.5]) { b.kasten(x, 6.35, 1.25, 0.95, 1, 0.9, '#f3e8cf', 'putz'); butzen(b, x, 6.35, 1.72, 'z', 2, 0.55); dach(b, x, 6.85, 1.15, 1.1, 0.95, 0.9, '#8a3b28', 'dach', '#f3e8cf', 'putz', true, 0.14); }
    b.rolle(0.2, 0.85, 0.7, '#cdbb94', 'platten', [2.15, 2, 1.7], [0, 0, 0], 8); b.rolle(0.85, 0.85, 4.1, '#f3e8cf', 'putz', [2.15, 4.35, 1.7], [0, 0, 0], 8); for (const y of [2.4, 4.1, 6.35]) b.rolle(0.92, 0.92, 0.16, '#3f2a1c', 'holz', [2.15, y, 1.7], [0, 0, 0], 8); for (const y of [3.3, 5.2]) { butzen(b, 2.15, y, 2.5, 'z', 2, 0.8); butzen(b, 2.95, y, 1.7, 'x', 2, 0.8); }
    b.rein(new THREE.ConeGeometry(1.12, 2.7, 8), '#4a5f6e', 'schiefer', [2.15, 7.75, 1.7]); b.kugel(0.14, GOLD, 'lack', [2.15, 9.15, 1.7]); schornstein(b, -1.6, 7, -1, 1.9, '#a5654a');
    Fn.schild(b, 0.2, 2.6, 1.6, 2, '#5a2c22'); Fn.wetterhahn(b, 2.15, 9.2, 1.7); for (const x of [-1.6, 0]) Fn.blumenkasten(b, x, 2.7, 1.78, 'z', 0.9); Fn.efeu(b, 2.04, 0, -1.3, 1.5, 3.4, 'x');
    return;
  }
  // Backsteingotik: ein Treppengiebel mit hohen spitzen Blenden.
  const [f, hell] = ['#a4492f', '#eadfc6'];
  wand(b, 0, 0, -0.2, 4.5, 6, 4, f, 'ziegel'); for (const y of [2.15, 4.1, 6]) b.kasten(0, y, -0.2, 4.62, 0.16, 4.12, '#7d3423', 'ziegel');
  dach(b, 0, 6, -0.45, 3.7, 4.5, 3.4, '#8c3f2a', 'dach', f, 'ziegel', true, 0.2);
  for (let i = 0; i < 6; i++) { const w = 4.7 - i * 0.78; b.kasten(0, 6 + i * 0.68 + 0.34, 1.62, w, 0.68, 0.42, f, 'ziegel'); for (const s of [-1, 1]) b.kasten(s * (w / 2 - 0.2), 6.75 + i * 0.68, 1.62, 0.46, 0.13, 0.54, hell, 'platten'); }
  const spitzbogen = (x: number, y: number, w: number, h: number, fuell: string, art: Stoff) => { b.kasten(x, y, 1.84, w, h, 0.06, fuell, art); b.viereck([x - w / 2, y + h / 2, 1.87], [x + w / 2, y + h / 2, 1.87], [x, y + h / 2 + w * 0.8, 1.87], [x, y + h / 2 + w * 0.8, 1.87], fuell, art); };
  for (const x of [-0.95, 0, 0.95]) { spitzbogen(x, 7.1, 0.5, 1, hell, 'putz'); b.kasten(x, 6.95, 1.89, 0.24, 0.6, 0.05, '#4d5a4a', 'fensterlicht'); } spitzbogen(0, 8.75, 0.42, 0.6, hell, 'putz');
  for (const y of [3, 5]) { for (const x of [-1.5, -0.5, 0.5, 1.5]) { spitzbogen(x, y, 0.66, 0.95, hell, 'putz'); b.kasten(x, y - 0.05, 1.89, 0.44, 0.8, 0.05, '#6d7a62', 'fensterlicht'); b.kasten(x, y - 0.05, 1.92, 0.05, 0.8, 0.04, '#4a3020', 'glatt'); } for (const z of [-1.4, -0.2, 1]) butzen(b, 2.28, y, z, 'x', 2, 0.9); }
  spitzbogen(0, 1.05, 1.5, 1.7, hell, 'platten'); b.kasten(0, 0.95, 1.92, 1.1, 1.8, 0.1, '#5a2c22', 'holz'); for (const x of [-1.6, 1.6]) butzen(b, x, 1.2, 1.82, 'z', 2, 0.8); butzen(b, 2.28, 1.2, 0, 'x', 3, 0.8);
  schornstein(b, -1.2, 7.4, -1.4, 1.8, '#8c3f2a'); b.kasten(0, 10.5, 1.62, 0.05, 0.8, 0.05, '#2b2522', 'glatt'); b.kasten(0.28, 10.75, 1.62, 0.5, 0.28, 0.04, GOLD, 'lack');
}

function kontor(b: Bauer) {
  // Der Sockel reicht unter Wasser: Das Kontor steht halb am Strand.
  b.kasten(0, -1.35, 0, 8.9, 2.7, 8.9, '#a89c86', 'stein'); b.kasten(0, 0.02, 0, 8.7, 0.12, 8.7, '#bcae92', 'pflaster');
  wand(b, -1.2, 0, -1.6, 5.4, 2.3, 4.2, STEIN, 'stein');
  b.kasten(-1.2, 3.4, -1.6, 5.6, 2.2, 4.4, PUTZ, 'putz'); fachwerk(b, -1.2, 2.3, -1.6, 5.6, 2.2, 4.4);
  dach(b, -1.2, 4.5, -1.6, 5.6, 4.4, 3.1, '#a3462c', 'dach', PUTZ, 'putz');
  b.kasten(-1.2, 1, 0.55, 1.7, 2, 0.14, '#6e4427', 'holz'); for (const x of [-3, 0.7]) fenster(b, x, 1.3, 0.52, 'z', 0.7, 0.7);
  for (const x of [-3.2, -1.85, -0.5, 0.85]) fenster(b, x, 3.45, 0.62, 'z', 0.5, 0.75, '#f4ecd9', '#8c3b2c');
  for (const z of [-2.8, -0.6]) fenster(b, 1.62, 3.45, z, 'x', 0.5, 0.75);
  b.kasten(2.6, 3.4, -2.9, 1.9, 6.8, 1.9, '#d8cbb0', 'platten'); b.kasten(2.6, 6.9, -2.9, 2.2, 0.25, 2.2, '#efe6cf', 'glatt'); spitz(b, 2.6, 7, -2.9, 1.9, 1.9, 3.6, SCHIEFER, 'schiefer');
  fenster(b, 2.6, 5.8, -1.95, 'z', 0.6, 0.9); fenster(b, 3.55, 5.8, -2.9, 'x', 0.6, 0.9);
  b.rolle(0.04, 0.04, 1.8, '#d9d2c0', 'glatt', [2.6, 11.1, -2.9], [0, 0, 0], 6); b.kasten(3.15, 11.6, -2.9, 1.1, 0.6, 0.04, '#c9402e', 'stoff');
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
  Sch.ruderboot(b, 2.05, 0.1, 1.1, '#b5503a');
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
  wand(b, -0.2, 0, -0.5, 4.2, 2.2, 3.4, '#e4cfa9', 'putz'); fachwerk(b, -0.2, 0, -0.5, 4.2, 2.2, 3.4); dach(b, -0.2, 2.2, -0.5, 4.2, 3.4, 2.7, '#5c7f6c', 'schiefer', '#e4cfa9', 'putz');
  tuer(b, -1.2, 1.2, 'z', '#8c4a86'); for (const x of [0, 1.2]) fenster(b, x, 1.2, 1.2, 'z', 0.8, 0.9); fenster(b, 1.9, 1.2, -0.5, 'x', 0.8, 0.9);
  // Stoffbahnen auf der Leine
  for (const x of [-2.2, 2.4]) b.kasten(x, 1, 2.2, 0.1, 2, 0.1, BALKEN, 'holz');
  stoffbahnen(b, 2.2);
  b.kasten(0.1, 1.92, 2.2, 4.6, 0.05, 0.05, '#4a3a2a', 'glatt'); schornstein(b, -1.5, 2.9, -1.2, 1.2);
}
function kapelle(b: Bauer) {
  platz(b, 2, 3, '#a5aa76', 'gras');
  wand(b, 0, 0, -0.9, 3.4, 3.2, 5.4, '#cbbf9f', 'platten'); dach(b, 0, 3.2, -0.9, 5.4, 3.4, 3.2, '#8c4530', 'dach', '#cbbf9f', 'platten', true, 0.24);
  b.kasten(0, 3.3, 2.4, 2, 6.6, 2, '#ddd2b8', 'platten'); b.kasten(0, 6.65, 2.4, 2.3, 0.22, 2.3, '#f3ead4', 'glatt'); spitz(b, 0, 6.75, 2.4, 1.9, 1.9, 5.2, SCHIEFER, 'schiefer', 0.12);
  b.kugel(0.16, GOLD, 'lack', [0, 12, 2.4]); b.kasten(0, 12.35, 2.4, 0.08, 0.6, 0.08, GOLD, 'lack');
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
  wand(b, 0, 0, -0.6, 7, 2, 3.4, '#bfb397', 'stein'); stockwerk(b, 2.05, -0.5, 7.4, 1.8, 3.7, '#efe2c0', '#4a2f1d', 7, 3);
  dach(b, 0, 3.85, -0.5, 7.4, 3.7, 3, '#96432b', 'dach', '#efe2c0', 'putz', false, 0.34);
  for (const x of [-2.4, 2.4]) { b.kasten(x, 4.8, 0.95, 1.1, 1.1, 0.9, '#efe2c0', 'putz'); butzen(b, x, 4.8, 1.42, 'z', 2, 0.6); dach(b, x, 5.35, 0.85, 1.1, 1.1, 0.95, '#96432b', 'dach', '#efe2c0', 'putz', true, 0.14); }
  tuer(b, 0, 1.12, 'z', '#2f5560', 1.2, 1.6); for (const x of [-2.6, -1.3, 1.3, 2.6]) butzen(b, x, 1.15, 1.12, 'z', 2, 0.85); for (const z of [-1.4, 0]) butzen(b, 3.52, 1.15, z, 'x', 3, 0.7);
  for (const [x, z] of [[-0.4, -0.9], [0.4, -0.9], [-0.4, -0.1], [0.4, -0.1]] as const) b.kasten(x, 7.3, z, 0.12, 1.2, 0.12, BALKEN, 'holz'); spitz(b, 0, 7.9, -0.5, 1, 1, 1.7, SCHIEFER, 'schiefer', 0.18); b.kugel(0.26, GOLD, 'lack', [0, 7.35, -0.5]);
  busch(b, -3.8, 2.2, 0.4); busch(b, 3.8, 2.2, 0.4); b.kasten(-2.4, 0.4, 2.3, 1.4, 0.1, 0.4, HOLZ, 'holz');
}
function mine(b: Bauer) {
  platz(b, 2, 2, '#8f8877', 'stein');
  felsberg(b, -0.3, -0.9, 2.2, 3, '#8a8478', 21, '#b0603c');
  for (const x of [-1.2, 0.6]) b.kasten(x, 1, 1.15, 0.28, 2, 0.28, BALKEN, 'holz'); b.kasten(-0.3, 2.05, 1.15, 2.4, 0.3, 0.32, BALKEN, 'holz'); b.kasten(-0.3, 0.95, 0.95, 1.6, 1.9, 0.3, '#17130f', 'glatt');
  for (const x of [-0.65, 0.05]) b.kasten(x, 0.1, 2, 0.08, 0.08, 1.7, '#5b5550', 'lack'); for (let i = 0; i < 4; i++) b.kasten(-0.3, 0.05, 1.4 + i * 0.42, 1.1, 0.07, 0.16, BALKEN, 'holz');
  b.kasten(-0.3, 0.55, 2.1, 0.95, 0.55, 0.8, '#6b4a30', 'holz'); for (const [x, z] of [[-0.5, 2], [-0.1, 2.2], [-0.3, 1.95]] as const) fels(b, x, 0.88, z, [0.24, 0.2, 0.22], x * 10 + 40, { farbe: '#9a5a40', fein: 1, moos: 0 });
  fels(b, 1.9, 0.15, 1.7, [0.46, 0.36, 0.4], 41, { farbe: '#9a5a40', moos: 0 }); fels(b, 2.3, 0.1, 1.1, [0.3, 0.24, 0.3], 42, { farbe: '#8f5139', fein: 1, moos: 0 }); b.kasten(-1.45, 1.75, 1.35, 0.2, 0.3, 0.2, '#ffcf6a', 'leuchte');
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
  // Ein hölzernes Rundtheater, wie es sie um 1600 gab: drei Ränge im Kreis, in der Mitte der offene Himmel über der Bühne.
  platz(b, 3, 3, '#bba77c', 'sand');
  const [n, r] = [14, 3.9];
  b.rein(new THREE.CylinderGeometry(r, r, 5.4, n, 1, true), '#efe2c0', 'putz', [0, 2.7, 0]); b.rein(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 0.7, n, 1, true), '#a08f74', 'stein', [0, 0.35, 0]);
  const innen = new THREE.CylinderGeometry(2.5, 2.5, 5, n, 1, true); innen.scale(-1, 1, 1); innen.computeVertexNormals(); b.rein(innen, '#6a4a30', 'holz', [0, 2.9, 0]);
  for (let i = 0; i < n; i++) { const w = (i / n) * PI * 2; const m = w + PI / n; const [c, s] = [Math.sin(w), Math.cos(w)]; b.kasten(c * r, 2.7, s * r, 0.2, 5.4, 0.2, '#4a2f1d', 'holz', w); for (const y of [2, 3.75, 5.3]) b.kasten(Math.sin(m) * r * 0.978, y, Math.cos(m) * r * 0.978, 1.74, 0.16, 0.14, '#4a2f1d', 'holz', m); for (const y of [2.9, 4.6]) if (Math.cos(m) > -0.3 || Math.sin(m) > 0.4) { b.kasten(Math.sin(m) * r * 0.985, y, Math.cos(m) * r * 0.985, 0.7, 0.62, 0.1, '#4a3020', 'holz', m); b.kasten(Math.sin(m) * r * 0.997, y, Math.cos(m) * r * 0.997, 0.56, 0.5, 0.1, '#8d9a78', 'fensterlicht', m); } }
  // Strohdach als Ring
  b.rein(new THREE.CylinderGeometry(3.1, 4.4, 1.5, n * 2, 1, true), '#c4a158', 'fell', [0, 6.1, 0]); const ab = new THREE.CylinderGeometry(3.1, 2.3, 1.2, n * 2, 1, true); ab.scale(-1, 1, 1); ab.computeVertexNormals(); b.rein(ab, '#a5854a', 'fell', [0, 6.25, 0]);
  // Bühne im Hof mit eigenem Dach und Fahne
  b.kasten(0, 1.3, -0.9, 3.4, 0.3, 2, '#a8733f', 'holz'); b.kasten(0, 4.9, -1.5, 2.6, 2.6, 1.6, '#efe2c0', 'putz'); dach(b, 0, 6.2, -1.5, 1.7, 2.7, 1.7, '#96432b', 'dach', '#efe2c0', 'putz', true, 0.2); b.rolle(0.04, 0.05, 2.2, BALKEN, 'holz', [0, 8.8, -1.4], [0, 0, 0], 5); b.kasten(0.55, 9.5, -1.4, 1.1, 0.65, 0.04, '#c9402e', 'stoff');
  b.kasten(0, 1.2, 3.95, 1.7, 2.3, 0.3, '#d8c9a4', 'platten'); b.kasten(0, 1.05, 4.05, 1.2, 1.95, 0.26, '#5a2c22', 'holz'); for (const s of [-1, 1]) { b.kasten(s * 1.3, 2.4, 4, 0.5, 2, 0.05, s > 0 ? '#c9402e' : '#2f6a78', 'stoff'); fass(b, s * 3.6, 3.7); }
}
function speicher(b: Bauer) {
  platz(b, 2, 2, '#a99b80', 'pflaster');
  wand(b, 0, 0, -0.4, 4.4, 2.4, 3.8, '#a8553d', 'ziegel'); b.kasten(0, 3.7, -0.4, 4.4, 2.6, 3.8, '#a8553d', 'ziegel'); fachwerk(b, 0, 2.4, -0.4, 4.4, 2.6, 3.8);
  dach(b, 0, 5, -0.4, 3.8, 4.4, 2.6, '#7d4330', 'dach', '#a8553d', 'ziegel', true);
  b.kasten(0, 1, 1.55, 1.7, 2, 0.12, '#6e4427', 'holz'); for (const y of [3.6, 5.9]) b.kasten(0, y, 1.55, 1, 1.2, 0.12, '#4f7a5f', 'holz'); b.kasten(0, 7.2, 2, 0.16, 0.16, 1.4, BALKEN, 'holz');
  for (const x of [-1.5, 1.5]) fenster(b, x, 3.6, 1.55, 'z', 0.45, 0.6); kiste(b, -1.9, 2.2, 0.7); kiste(b, -1.2, 2.4, 0.5); fass(b, 1.7, 2.1); fass(b, 2.2, 1.9); fass(b, 2, 2.4);
}
function brunnen(b: Bauer) {
  platz(b, 1, 1, '#b7a27a', 'pflaster');
  b.rolle(0.8, 0.86, 0.8, STEIN, 'stein', [0, 0.4, 0], [0, 0, 0], 14); b.rolle(0.64, 0.64, 0.05, '#4d8fa5', 'glas', [0, 0.78, 0], [0, 0, 0], 14);
  for (const x of [-0.72, 0.72]) b.kasten(x, 1.2, 0, 0.12, 1.7, 0.12, BALKEN, 'holz'); dach(b, 0, 2, 0, 1.5, 1.1, 0.55, PFANNEN, 'dach', BALKEN, 'holz', false, 0.15); b.rolle(0.09, 0.09, 1.4, HOLZ, 'holz', [0, 1.6, 0], [0, 0, H], 8);
}
function garten(b: Bauer) {
  platz(b, 2, 2, '#8bab4e', 'gras'); b.kasten(0, 0.08, 0, 5.4, 0.06, 0.8, '#d3c096', 'sand'); b.kasten(0, 0.08, 0, 0.8, 0.06, 5.4, '#d3c096', 'sand');
  const f = ['blume1', 'blume0', 'lavendel', 'blume2'] as const;
  for (const [i, [x, z]] of ([[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]] as const).entries()) {
    b.kasten(x, 0.12, z, 2, 0.2, 2, '#6f4f34', 'sand');
    for (let k = 0; k < 9; k++) pflanzen(b, f[i]!, x - 0.68 + (k % 3) * 0.68, 0.2, z - 0.68 + Math.floor(k / 3) * 0.68, 1.05, 1, k * 0.7);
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
/** Kakaobäumchen in zwei Reihen, mit bunten Früchten am Stamm. */
function stumpfBaum(b: Bauer) { b.rolle(0.19, 0.25, 0.32, '#6b4c30', 'rinde', [0, 0.14, 0], [0, 0, 0], 9); b.rolle(0.18, 0.18, 0.02, '#d9b27c', 'holz', [0, 0.31, 0], [0, 0, 0], 9); for (let i = 0; i < 5; i++) b.rolle(0.13, 0.13, 1.5, '#7d5a3a', 'rinde', [-0.95 + (i % 3) * 0.28 + (i > 2 ? 0.14 : 0), 0.14 + (i > 2 ? 0.24 : 0), -0.2], [H, 0, 0], 7); for (let i = 0; i < 6; i++) b.kasten(0.3 + Math.cos(i * 2.1) * 0.35, 0.03, Math.sin(i * 2.1) * 0.35, 0.12, 0.03, 0.06, '#e2c08c', 'holz', i); }
function zeitpfeil(b: Bauer) { for (const [y, f] of [[0, '#4fb8e0'], [-0.62, '#8fd8f0']] as const) for (const s of [1, -1]) b.viereck([-0.75, y, s * 0.12], [0.75, y, s * 0.12], [0, y + 0.78, s * 0.12], [0, y + 0.78, s * 0.12], f, 'leuchte'); }

// --- Leute und Karren. Etwas zu groß gezeichnet, sonst sieht man sie aus der Höhe nicht. ---

// --- Schiffe stehen in `schiffe3d.ts` ---
function treibgut(b: Bauer) { b.kasten(0, 0.15, 0, 1.1, 0.8, 0.8, '#a8733f', 'holz', 0.3, 0.12); for (const x of [-0.35, 0.35]) b.kasten(x, 0.17, 0, 0.1, 0.86, 0.86, GOLD, 'lack', 0.3, 0.12); b.kapsel(0.12, 0.9, '#8a5a34', 'holz', [0.8, 0, 0.7], [H, 0.6, 0]); }
function pfeil(b: Bauer) { b.kasten(0, -0.35, 0, 0.5, 0.9, 0.3, '#ffc93c', 'leuchte'); b.viereck([-0.8, 0.05, 0.15], [0.8, 0.05, 0.15], [0, 1, 0.15], [0, 1, 0.15], '#ffd75e', 'leuchte'); b.viereck([0.8, 0.05, -0.15], [-0.8, 0.05, -0.15], [0, 1, -0.15], [0, 1, -0.15], '#e8a92c', 'leuchte'); b.viereck([0.8, 0.05, 0.15], [0.8, 0.05, -0.15], [0, 1, -0.15], [0, 1, 0.15], '#e8a92c', 'leuchte'); }
function ruf(b: Bauer) { b.rolle(0.3, 0.16, 0.95, '#e8482f', 'leuchte', [0, 0.45, 0], [0, 0, 0], 12); b.kugel(0.21, '#e8482f', 'leuchte', [0, -0.35, 0]); }

/** Die vier Bauabschnitte eines Wunderwerks. */
const WUNDERBAU = { ...W.WUNDERBAU, steinkreis: U.steinkreis, gaerten: A.gaerten };
function stufen<K extends keyof typeof WUNDERBAU>(k: K) { return Object.fromEntries([0, 1, 2, 3].map((i) => [`${k}${i}`, (b: Bauer) => WUNDERBAU[k](b, i)])) as Record<`${K}${0 | 1 | 2 | 3}`, (b: Bauer) => void>; }
/** Was lebt oder rollt. Diese Netze tragen Gelenke, siehe `gelenk3d.ts`. */
const LEBT = {
  mensch0: (b: Bauer, e: Epoche) => L.mensch(b, e, 0, null), mensch1: (b: Bauer, e: Epoche) => L.mensch(b, e, 1, null), mensch2: (b: Bauer, e: Epoche) => L.mensch(b, e, 2, null), mensch3: (b: Bauer, e: Epoche) => L.mensch(b, e, 3, null),
  mensch4: (b: Bauer, e: Epoche) => L.mensch(b, e, 0, null, { zwei: true }), mensch5: (b: Bauer, e: Epoche) => L.mensch(b, e, 1, null, { zwei: true }), mensch6: (b: Bauer, e: Epoche) => L.mensch(b, e, 2, null, { zwei: true }), mensch7: (b: Bauer, e: Epoche) => L.mensch(b, e, 3, null, { zwei: true }),
  axt: (b: Bauer, e: Epoche) => L.arbeiter(b, e, 'axt', null), hacke: (b: Bauer, e: Epoche) => L.arbeiter(b, e, 'hacke', null),
  raeuber0: (b: Bauer, e: Epoche) => F.raeuber(b, e, false, null), raeuber1: (b: Bauer, e: Epoche) => F.raeuber(b, e, true, null),
  spritzer: (b: Bauer, e: Epoche) => Kr.kaempfer(b, e, 'spritzer', null), schild: (b: Bauer, e: Epoche) => Kr.kaempfer(b, e, 'schild', null), laeufer: (b: Bauer, e: Epoche) => Kr.kaempfer(b, e, 'laeufer', null),
  karren: (b: Bauer, e: Epoche) => Fa.karren(b, e, null), pkw0: (b: Bauer, e: Epoche) => Fa.gefaehrt(b, e, 0, null), pkw1: (b: Bauer, e: Epoche) => Fa.gefaehrt(b, e, 1, null), pkw2: (b: Bauer, e: Epoche) => Fa.gefaehrt(b, e, 2, null), pkw3: (b: Bauer, e: Epoche) => Fa.gefaehrt(b, e, 3, null), pflug: (b: Bauer, e: Epoche) => Fa.pflug(b, e, null), ladung: Fa.ladung,
  wimpel: Fz.wimpel, festmitte: Fz.festmitte, wal: Fz.wal,
  schaf: Ti.schaf, schafFrisst: Ti.schafFrisst, lamm: Ti.lamm,
};
/** Vor 1500: Steinzeit und Antike haben ihre eigenen Baupläne. */
function urzeit(b: Bauer, art: Art, e: Epoche) { (e === -2 ? U.BAUTEN[art] ?? A.BAUTEN[art] : A.BAUTEN[art])?.(b); }
const BAUPLAENE = {
  haus0a: (b: Bauer) => siedler(b, 0), haus0b: (b: Bauer) => siedler(b, 1), haus1a: (b: Bauer) => buerger(b, 0), haus1b: (b: Bauer) => buerger(b, 1),
  haus2a: (b: Bauer) => haendler(b, 0), haus2b: (b: Bauer) => haendler(b, 1), haus3a: (b: Bauer) => kaufmann(b, 0), haus3b: (b: Bauer) => kaufmann(b, 1),
  kontor, markt, holz: holzfaeller, fischer, schaefer, weberei, kapelle, lehmgrube, ziegelei, hof, muehle, schule, mine, schmiede, plantage, theater, speicher, brunnen, garten,
  leuchtturm0: (b: Bauer) => leuchtturm(b, 0), leuchtturm1: (b: Bauer) => leuchtturm(b, 1), leuchtturm2: (b: Bauer) => leuchtturm(b, 2), leuchtturm3: (b: Bauer) => leuchtturm(b, 3), leuchtturm4: (b: Bauer) => leuchtturm(b, 4),
  ...stufen('steinkreis'), ...stufen('gaerten'), jaeger: (b: Bauer) => urzeit(b, 'jaeger', -2), werkbank: (b: Bauer) => urzeit(b, 'werkbank', -2), toepferei: (b: Bauer) => urzeit(b, 'toepferei', -1), olivenhain: (b: Bauer) => urzeit(b, 'olivenhain', -1),
  ...stufen('schloss'), ...stufen('riesenrad'), ...stufen('fernsehturm'), ...stufen('sternenlift'), rad: W.rad3d, gondel: W.gondel, rotor: W.rotor, pumpe: W.pumpe, kabine: W.kabine,
  steinbruch: (b: Bauer) => W.NEUBAU.steinbruch(b, 0), kakaogarten: (b: Bauer) => W.NEUBAU.kakaogarten(b, 1), schokohaus: (b: Bauer) => W.NEUBAU.schokohaus(b, 1), dampfwerk: (b: Bauer) => W.NEUBAU.dampfwerk(b, 2), oelpumpe: (b: Bauer) => W.NEUBAU.oelpumpe(b, 3), raffinerie: (b: Bauer) => W.NEUBAU.raffinerie(b, 3), windrad: (b: Bauer) => W.NEUBAU.windrad(b, 3), solarpark: (b: Bauer) => W.NEUBAU.solarpark(b, 3), sportpark: (b: Bauer) => W.NEUBAU.sportpark(b, 3), wachturm: (b: Bauer) => W.NEUBAU.wachturm(b, 0),
  raubboot: (b: Bauer) => F.raubboot(b, 0), beutesack: F.beutesack,
  kraehentuch: Kr.kraehentuch, fahnenlast: Kr.fahnenlast, turmbanner: Kr.turmbanner, stadttuch: Kr.stadttuch, stadtlast: Kr.stadtlast, stadtbanner: Kr.stadtbanner, turmzu: Kr.turmzu, wasserbombe: (b: Bauer) => Kr.wasserbombe(b, 0), kraehenmast: (b: Bauer) => Kr.kraehenmast(b, 0), stadtmast: (b: Bauer) => Kr.stadtmast(b, 0), pfahlwand: (b: Bauer) => Kr.pfahlwand(b, 0), pfahlecke: (b: Bauer) => Kr.pfahlecke(b, 0), kraehentor: (b: Bauer) => Kr.kraehentor(b, 0), kraehenzelt: (b: Bauer) => Kr.kraehenzelt(b, 0), lagerplatz: (b: Bauer) => Kr.lagerplatz(b, 0),
  fluegel, totholz: Na.totholz, reh0: (b: Bauer) => Ti.reh(b, false), reh1: (b: Bauer) => Ti.reh(b, true), feldzaun: (b: Bauer) => Fe.feldzaun(b, 0), vogelscheuche: Fe.vogelscheuche, erntehaufen: (b: Bauer) => Fe.erntehaufen(b, 0), stumpf: stumpfBaum, zeitpfeil,
  zier0: (b: Bauer) => Fn.zier(b, 0, 0), zier1: (b: Bauer) => Fn.zier(b, 0, 1), zier2: (b: Bauer) => Fn.zier(b, 0, 2), zier3: (b: Bauer) => Fn.zier(b, 0, 3),
  schiff: (b: Bauer) => Sch.schiff(b, 0, false), haendlerschiff: (b: Bauer) => Sch.schiff(b, 0, true), boot: (b: Bauer) => Sch.boot(b, 0), treibgut, pfeil, ruf,
  laterne: (b: Bauer) => E.laterne(b, 0), flieger: (b: Bauer) => E.flieger(b, 0),
  pilz: Na.pilz, brocken: (b: Bauer) => brocken(b), moewe: Vo.moewe, taube: Vo.taube, taubeWeiss: Vo.taubeWeiss,
  sandgrube: (b: Bauer) => E.gebaeudeAb1700(b, 'sandgrube', 1, 0, 0), glashuette: (b: Bauer) => E.gebaeudeAb1700(b, 'glashuette', 1, 0, 0), station: (b: Bauer) => E.gebaeudeAb1700(b, 'station', 1, 0, 0), kohlemine: (b: Bauer) => E.gebaeudeAb1700(b, 'kohlemine', 2, 0, 0), stahlwerk: (b: Bauer) => E.gebaeudeAb1700(b, 'stahlwerk', 2, 0, 0), kupfermine: (b: Bauer) => E.gebaeudeAb1700(b, 'kupfermine', 3, 0, 0), technikwerk: (b: Bauer) => E.gebaeudeAb1700(b, 'technikwerk', 3, 0, 0), kristallmine: (b: Bauer) => E.gebaeudeAb1700(b, 'kristallmine', 4, 0, 0), kraftwerk: (b: Bauer) => E.gebaeudeAb1700(b, 'kraftwerk', 4, 0, 0),
} satisfies Record<string, (b: Bauer) => void>;
export type Modell = keyof typeof BAUPLAENE | keyof typeof LEBT | GruenModell;
const lebt = (m: Modell): m is keyof typeof LEBT => Object.hasOwn(LEBT, m);
export const MODELLE = [...Object.keys(BAUPLAENE), ...Object.keys(LEBT), ...Object.keys(GRUEN)] as Modell[];
/** Was sich dreht oder fährt, braucht alle Seiten. Häuser stehen immer gleich zur Kamera, ihre Rückwand sieht nie jemand. */
const RUNDUM = new Set<Modell>(['lagerplatz', 'kraehentuch', 'fahnenlast', 'turmbanner', 'stadttuch', 'stadtlast', 'stadtbanner', 'turmzu', 'wasserbombe', 'kraehenmast', 'stadtmast', 'pfahlwand', 'pfahlecke', 'kraehentor', 'kraehenzelt', 'wimpel', 'festmitte', 'wal', 'feldzaun', 'vogelscheuche', 'erntehaufen', 'raubboot', 'beutesack', 'fluegel', 'rad', 'gondel', 'rotor', 'pumpe', 'kabine', 'totholz', 'reh0', 'reh1', 'stumpf', 'zeitpfeil', 'schaf', 'schafFrisst', 'lamm', 'zier0', 'zier1', 'zier2', 'zier3', 'schiff', 'haendlerschiff', 'boot', 'treibgut', 'pfeil', 'ruf', 'pilz', 'flieger', 'brocken', 'moewe', 'taube', 'taubeWeiss', 'laterne']);
/** Ab 1700 sieht dasselbe Ding anders aus. Was hier fehlt (Bäume, Felder, Schafe, der Leuchtturm), bleibt in jeder Zeit gleich. */
const SPAETER: Partial<Record<Modell, (b: Bauer, e: Epoche) => void>> = {
  feldzaun: Fe.feldzaun, erntehaufen: Fe.erntehaufen, zier0: (b, e) => Fn.zier(b, e, 0), zier1: (b, e) => Fn.zier(b, e, 1), zier2: (b, e) => Fn.zier(b, e, 2), zier3: (b, e) => Fn.zier(b, e, 3), fluegel: E.fluegelAb1700, laterne: E.laterne, flieger: E.flieger,
  raubboot: F.raubboot, kraehenmast: Kr.kraehenmast, stadtmast: Kr.stadtmast, pfahlwand: Kr.pfahlwand, pfahlecke: Kr.pfahlecke, kraehentor: Kr.kraehentor, kraehenzelt: Kr.kraehenzelt, lagerplatz: Kr.lagerplatz,
  schiff: (b, e) => Sch.schiff(b, e, false), haendlerschiff: (b, e) => Sch.schiff(b, e, true), boot: Sch.boot,
};
const GEBAEUDE = new Set<string>(['kontor', 'markt', 'holz', 'fischer', 'schaefer', 'weberei', 'kapelle', 'lehmgrube', 'ziegelei', 'hof', 'muehle', 'schule', 'mine', 'schmiede', 'plantage', 'theater', 'speicher', 'brunnen', 'garten', 'sandgrube', 'glashuette', 'station', 'kohlemine', 'stahlwerk', 'kupfermine', 'technikwerk', 'kristallmine', 'kraftwerk', 'steinbruch', 'kakaogarten', 'schokohaus', 'dampfwerk', 'oelpumpe', 'raffinerie', 'windrad', 'solarpark', 'sportpark', 'wachturm', 'jaeger', 'werkbank', 'toepferei', 'olivenhain'] satisfies Art[]);
/** Was es noch gar nicht gab, sieht auch beim Zurückreisen aus wie in seinem ersten Zeitalter. */
export const epocheFuer = (m: Modell, e: Epoche): Epoche => (GEBAEUDE.has(m) && m !== 'kontor' ? (Math.min(BAU[m as Art].bis ?? 4, Math.max(e, BAU[m as Art].epoche ?? 0)) as Epoche) : e);
const haus = (m: Modell) => /^haus(\d)([ab])$/.exec(m);
export const wandelbar = (m: Modell) => GEBAEUDE.has(m) || !!haus(m) || lebt(m) || !!SPAETER[m];
/** Was an einem Gebäude wächst, hängt als zweites Netz unter `userData.gruen`: Es braucht einen anderen Werkstoff. */
export function modellBauen(m: Modell, e: Epoche = 0, fern = false): THREE.BufferGeometry {
  if (istGruen(m)) return GRUEN[m]();
  const b = new Bauer(0, lebt(m) || RUNDUM.has(m));
  // Auf schwachen Geräten fallen an Gebäuden alle Leisten, Sprossen und Schellen weg.
  if (fern && !lebt(m)) b.mindest = 0.11;
  const h = haus(m);
  if (lebt(m)) { if (fern) inGrob(() => LEBT[m](b, e)); else LEBT[m](b, e); } else if (e < 0 && h) { if (e === -2) U.haus(b, h[2] === 'b' ? 1 : 0); else A.haus(b, Math.min(1, Number(h[1])), h[2] === 'b' ? 1 : 0); } else if (e < 0 && GEBAEUDE.has(m)) urzeit(b, m as Art, e); else if (e === 0) BAUPLAENE[m](b); else if (h) E.gebaeudeAb1700(b, 'haus', e, Number(h[1]), h[2] === 'b' ? 1 : 0); else if (m in W.NEUBAU) W.NEUBAU[m as keyof typeof W.NEUBAU](b, e); else if (GEBAEUDE.has(m)) E.gebaeudeAb1700(b, m as Art, e, 0, 0); else (SPAETER[m] ?? BAUPLAENE[m])(b, e);
  const wunder = /^(schloss)(\d)$/.exec(m);
  if (h) maschine(b, 'haus', e, Number(h[1]), h[2] === 'b' ? 1 : 0); else if (wunder) maschine(b, 'schloss', e, Number(wunder[2])); else if (GEBAEUDE.has(m)) maschine(b, m as Art, e);
  const schlote = schloteVon(b);
  const g = b.eins();
  // Der höchste zuerst: Bei einer Fabrik ist das der Schlot, nicht der Kamin im Büro.
  if (schlote.length) g.userData['schlote'] = schlote.sort((p, q) => q[1] - p[1]);
  gelenkeAnhaengen(b, g);
  if (!lebt(m)) g.userData['uhr'] = true;
  const gruen = bepflanzung(b);
  if (gruen) g.userData['gruen'] = gruen;
  return g;
}
export function modellFuer(art: Art, stufe = 0, id = 0): Modell {
  if (art === 'haus') return `haus${stufe as 0 | 1 | 2 | 3}${id % 2 ? 'b' : 'a'}`;
  if (art === 'leuchtturm') return `leuchtturm${stufe as 0 | 1 | 2 | 3 | 4}`;
  if (art === 'schloss' || art === 'riesenrad' || art === 'fernsehturm' || art === 'sternenlift' || art === 'steinkreis' || art === 'gaerten') return `${art}${Math.min(3, stufe) as 0 | 1 | 2 | 3}`;
  return art === 'weg' ? 'brunnen' : art;
}
/** Woher es raucht, für Betriebe mit Schornstein. Meter vom Mittelpunkt. */
export const rauchVon = (art: Art, e: Epoche) => (e < 0 ? RAUCH_FRUEH : e ? E.RAUCH_AB1700[e] : RAUCH)[art];
/** Vor 1500 merkt sich jeder Bauplan seine Rauchstellen selbst, hier steht nur, wo es raucht. */
const RAUCH_FRUEH: Partial<Record<Art, [number, number, number]>> = Object.fromEntries((['markt', 'hof', 'fischer', 'jaeger', 'kontor', 'holz', 'toepferei', 'werkbank'] satisfies Art[]).map((k) => [k, [0, 3, 0]]));
const RAUCH: Partial<Record<Art, [number, number, number]>> = { ziegelei: [1.9, 5.9, -1.7], schmiede: [-1.8, 5.9, -1.6], weberei: [-1.5, 4.2, -1.2], holz: [-1.8, 3.4, -1.4], fischer: [-1.5, 3.5, -1.3] };
