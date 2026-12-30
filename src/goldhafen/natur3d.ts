import * as THREE from 'three';
import { saatAus } from '../core/rng';
import { Bauer, ton } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import type { Epoche } from './waren';

/** Bäume, Pflanzen, Menschen und das, was am Straßenrand steht. Alles steht zu Hunderten herum, also zählt jede Fläche. */
const H = Math.PI / 2;
const zufall = (a: number, b: number) => saatAus(a, b, 77) / 4294967296;

/** Ein Laubballen: Kugel mit unregelmäßiger Oberfläche, oben im Licht, unten im eigenen Schatten. */
function ballen(b: Bauer, r: number, f: string, x: number, y: number, z: number, saat: number, flach = 0.85, fein = 1) {
  const g = new THREE.IcosahedronGeometry(r, fein);
  const p = g.attributes['position']!;
  const n = g.attributes['normal']!;
  for (let i = 0; i < p.count; i++) {
    // Gleiche Ecke, gleiche Beule: Sonst reißt die Kugel auf.
    const [q, u, v] = [Math.round((p.getX(i) / r) * 50), Math.round((p.getY(i) / r) * 50), Math.round((p.getZ(i) / r) * 50)];
    const k = 0.8 + zufall(q * 131 + u * 17 + 9999, v * 7 + saat * 977 + 9999) * 0.42;
    n.setXYZ(i, p.getX(i) / r, p.getY(i) / r + 0.15, p.getZ(i) / r);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * flach, p.getZ(i) * k);
  }
  b.rein(g, ton(f, 1.24), 'laub', [x, y, z], [0, saat, 0], [1, 1, 1], ton(f, 0.46));
}
function ast(b: Bauer, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number, f: string) {
  const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()));
  b.rein(new THREE.CylinderGeometry(r1, r0, v.length(), 5, 1, true), f, 'rinde', [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [e.x, e.y, e.z]);
}
/** Einzelne Blattbüschel, die aus dem Laub herausstehen. Ohne sie sieht jede Krone von Weitem wie ein Ball aus. */
function zweige(b: Bauer, r: number, f: string, x: number, y: number, z: number, n: number, saat: number, flach = 0.85) {
  for (let i = 0; i < n; i++) {
    const [w, h] = [i * 2.4 + saat, 1 - ((i + 0.5) / n) * 1.55];
    const q = Math.sqrt(Math.max(0, 1 - h * h));
    const g = r * (0.24 + zufall(i, saat) * 0.16);
    const [ex, ey, ez] = [x + Math.cos(w) * q * r * 1.02, y + h * r * flach, z + Math.sin(w) * q * r * 1.02];
    const [tx, tz] = [-Math.sin(w) * g, Math.cos(w) * g];
    const [ax, az] = [Math.cos(w) * g * 0.9, Math.sin(w) * g * 0.9];
    const k = ton(f, 0.98 + h * 0.3 + (i % 3) * 0.06);
    b.viereck([ex + tx - ax * 0.4, ey + g * 0.1, ez + tz - az * 0.4], [ex + ax * 1.1, ey - g * 0.2, ez + az * 1.1], [ex - tx - ax * 0.4, ey, ez - tz - az * 0.4], [ex - ax * 0.6, ey + g * 0.55, ez - az * 0.6], k, 'laub');
  }
}
export function eiche(b: Bauer) { const s = '#6b4c30'; ast(b, 0, 0, 0, 0.03, 1.2, 0, 0.21, 0.13, s); ast(b, 0, 0.9, 0, 0.62, 1.75, 0.2, 0.09, 0.05, s); ast(b, 0, 0.95, 0, -0.55, 1.8, -0.1, 0.09, 0.05, s); for (let i = 0; i < 3; i++) ast(b, Math.cos(i * 2.1) * 0.3, 0, Math.sin(i * 2.1) * 0.3, 0, 0.35, 0, 0.09, 0.05, s); const f = '#5f8c36'; ballen(b, 0.95, f, 0, 2.35, -0.05, 1); ballen(b, 0.68, f, 0.72, 1.9, 0.28, 2); ballen(b, 0.66, f, -0.68, 1.98, 0.12, 3); ballen(b, 0.52, f, 0.1, 1.85, 0.68, 4, 0.85, 0); zweige(b, 0.95, f, 0, 2.35, -0.05, 14, 1); zweige(b, 0.68, f, 0.72, 1.9, 0.28, 9, 2); zweige(b, 0.66, f, -0.68, 1.98, 0.12, 9, 3); }
export function linde(b: Bauer) { const s = '#5d4430'; ast(b, 0, 0, 0, 0, 1.2, 0, 0.16, 0.11, s); const f = '#4e8038'; ballen(b, 0.86, f, 0, 1.75, 0, 5, 0.95); ballen(b, 0.72, f, 0.08, 2.65, 0, 6, 1); ballen(b, 0.42, f, -0.05, 3.35, 0, 7, 1.1, 0); zweige(b, 0.86, f, 0, 1.75, 0, 12, 5, 0.95); zweige(b, 0.72, f, 0.08, 2.65, 0, 11, 6, 1); }
/** Rotbuche: hoher grauer Stamm, die Krone sitzt weit oben. */
export function buche(b: Bauer) { const s = '#8f8676'; ast(b, 0, 0, 0, 0.05, 2.3, 0, 0.15, 0.1, s); ast(b, 0, 1.6, 0, 0.5, 2.5, 0.1, 0.06, 0.03, s); const f = '#6f963a'; ballen(b, 0.9, f, 0.05, 2.95, 0, 41, 0.8); ballen(b, 0.62, f, 0.6, 2.6, 0.15, 42, 0.8, 0); ballen(b, 0.66, f, -0.5, 3.35, 0, 43, 0.85, 0); zweige(b, 0.9, f, 0.05, 2.95, 0, 15, 44, 0.8); zweige(b, 0.64, f, -0.5, 3.35, 0, 8, 45, 0.85); }
/** Kiefer: roter Stamm, dunkle Schirme in mehreren Etagen. */
export function kiefer(b: Bauer) { const s = '#a8623a'; ast(b, 0, 0, 0, 0.12, 2.1, 0, 0.14, 0.1, '#7a5038'); ast(b, 0.12, 2, 0, -0.05, 3.7, 0, 0.1, 0.05, s); for (const [x, y, z, r, k] of [[0.62, 2.55, 0.12, 0.5, 1], [-0.62, 3, -0.1, 0.52, 2], [0.35, 3.35, 0.2, 0.44, 3], [-0.05, 3.9, 0, 0.58, 4]] as const) { ast(b, 0.05, y - 0.35, 0, x, y - 0.06, z, 0.05, 0.03, s); ballen(b, r, '#44703a', x, y, z, 50 + k, 0.42, 0); zweige(b, r, '#4c7a40', x, y + 0.02, z, 9, 60 + k, 0.4); } }
export function birke(b: Bauer) { const s = '#e9e4d8'; ast(b, 0, 0, 0, 0.1, 2.3, 0.03, 0.1, 0.05, s); for (const [y, w] of [[0.5, 0], [0.95, 2], [1.4, 4]] as const) b.kasten(0.05 + Math.cos(w) * 0.07, y, Math.sin(w) * 0.07, 0.09, 0.05, 0.09, '#3f3a34', 'glatt'); const f = '#8fae44'; ballen(b, 0.56, f, 0.08, 2.1, 0, 8, 1.15, 0); ballen(b, 0.48, f, 0.16, 2.95, 0, 9, 1.2, 0); ballen(b, 0.36, f, -0.35, 1.75, 0.15, 10, 1, 0); zweige(b, 0.6, f, 0.08, 2.1, 0, 14, 8, 1.2); zweige(b, 0.5, f, 0.16, 2.95, 0, 11, 9, 1.2); }
export function bluetenbaum(b: Bauer, f: string) { const s = '#5d4030'; ast(b, 0, 0, 0, 0, 0.95, 0, 0.13, 0.09, s); ast(b, 0, 0.8, 0, 0.45, 1.4, 0.1, 0.06, 0.04, s); ast(b, 0, 0.8, 0, -0.4, 1.45, 0, 0.06, 0.04, s); ballen(b, 0.72, f, 0, 1.85, 0, 11); ballen(b, 0.52, f, 0.52, 1.55, 0.18, 12, 0.85, 0); ballen(b, 0.5, f, -0.5, 1.6, 0.1, 13, 0.85, 0); zweige(b, 0.72, f, 0, 1.85, 0, 12, 11); }
export function tanne(b: Bauer) {
  b.rolle(0.08, 0.15, 0.8, '#5d4029', 'rinde', [0, 0.4, 0], [0, 0, 0], 5);
  for (let i = 0; i < 7; i++) {
    const [r, h, y] = [1.08 - i * 0.142, 0.82 - i * 0.035, 0.84 + i * 0.46];
    const n = i < 4 ? 13 : 9;
    const g = new THREE.ConeGeometry(r, h, n, 1, true);
    const p = g.attributes['position']!;
    // Zweige: jede zweite Ecke länger und tiefer, dazu etwas Unregelmäßigkeit, damit kein Baum wie gedrechselt aussieht.
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const w = Math.round(((Math.atan2(p.getX(k), p.getZ(k)) + Math.PI * 2) / (Math.PI * 2)) * n) % n; const u = zufall(w, i * 7); const kurz = w % 2 ? 0.62 + u * 0.12 : 0.98 + u * 0.16; p.setXYZ(k, p.getX(k) * kurz, p.getY(k) + (w % 2 ? 0.17 : -0.1 - u * 0.06), p.getZ(k) * kurz); }
    g.computeVertexNormals();
    b.rein(g, ton('#3f7040', 1.03 + i * 0.045), 'laub', [0, y, 0], [0, i * 0.9, 0], [1, 1, 1], '#1c3f25');
  }
}
/** Was unter den Bäumen wächst und liegt. */
export function farn(b: Bauer) { for (let i = 0; i < 8; i++) { const w = i * 0.785 + 0.2; const [c, s] = [Math.cos(w), Math.sin(w)]; const l = 0.5 + (i % 3) * 0.12; for (const [r0, r1, y0, y1, d0, d1] of [[0.03, l * 0.55, 0.05, 0.36, 0.05, 0.13], [l * 0.55, l, 0.36, 0.2, 0.13, 0.01]] as const) b.viereck([c * r0 + s * d0, y0, s * r0 - c * d0], [c * r1 + s * d1, y1, s * r1 - c * d1], [c * r1 - s * d1, y1, s * r1 + c * d1], [c * r0 - s * d0, y0, s * r0 + c * d0], i % 2 ? '#5f8f3a' : '#4f7f34', 'laub'); } }
export function totholz(b: Bauer) { b.rolle(0.15, 0.2, 2.1, '#6e5338', 'rinde', [0, 0.17, 0], [0.05, 0, H], 8); b.rolle(0.155, 0.155, 0.02, '#cfa873', 'holz', [-1.05, 0.12, 0], [0, 0, H], 8); ast(b, 0.4, 0.2, 0, 0.75, 0.62, 0.2, 0.05, 0.02, '#6e5338'); for (const x of [-0.6, -0.1, 0.35]) b.rein(new THREE.SphereGeometry(0.17, 6, 4), '#7f9f3f', 'laub', [x, 0.28, 0.02], [0, x, 0], [1.3, 0.4, 0.8]); for (const [x, z] of [[-0.35, 0.2], [0.1, 0.22]] as const) b.rolle(0.09, 0.03, 0.05, '#d9843a', 'glatt', [x, 0.2, z], [0.4, 0, 0], 6); }
/** Reh, das am Waldrand äst: Kopf unten oder oben. */
export function reh(b: Bauer, schaut: boolean) { const f = '#a8683a'; b.kapsel(0.2, 0.5, f, 'fell', [0, 0.82, 0], [H, 0, 0], [0.9, 1, 1.05]); b.rein(new THREE.SphereGeometry(0.12, 7, 5), '#f3e8d6', 'fell', [0, 0.86, -0.42]); for (const [x, z] of [[-0.11, 0.26], [0.11, 0.26], [-0.11, -0.28], [0.11, -0.28]] as const) b.rolle(0.045, 0.025, 0.66, ton(f, 0.86), 'fell', [x, 0.33, z], [0, 0, 0], 5); const [y, z] = schaut ? [1.38, 0.52] : [0.32, 0.72]; ast(b, 0, 0.92, 0.3, 0, y, z, 0.11, 0.065, f); b.kapsel(0.085, 0.17, f, 'fell', [0, y + 0.02, z + 0.1], [schaut ? H - 0.15 : 0.35, 0, 0]); for (const s of [-1, 1]) { b.viereck([s * 0.05, y + 0.06, z + 0.02], [s * 0.2, y + 0.18, z - 0.02], [s * 0.1, y + 0.2, z - 0.02], [s * 0.04, y + 0.1, z], f, 'fell'); b.viereck([s * 0.04, y + 0.1, z], [s * 0.1, y + 0.2, z - 0.02], [s * 0.2, y + 0.18, z - 0.02], [s * 0.05, y + 0.06, z + 0.02], f, 'fell'); b.rolle(0.012, 0.02, 0.2, '#e6d5b0', 'glatt', [s * 0.05, y + 0.2, z], [-0.2, 0, -s * 0.25], 4); } }
export function strauch(b: Bauer) { ballen(b, 0.42, '#5a8a3a', 0, 0.3, 0, 21, 0.8, 0); ballen(b, 0.32, '#668f3c', 0.36, 0.22, 0.14, 22, 0.8, 0); zweige(b, 0.42, '#5a8a3a', 0, 0.3, 0, 8, 21); for (let i = 0; i < 5; i++) b.kasten(Math.cos(i * 1.3) * 0.32, 0.42 + (i % 2) * 0.12, Math.sin(i * 1.3) * 0.32 + 0.1, 0.07, 0.07, 0.07, '#d8483a', 'laub'); }
export function grasbusch(b: Bauer) { for (let i = 0; i < 9; i++) { const w = i * 0.75; const r = 0.08 + (i % 3) * 0.06; const [x, z, h] = [Math.cos(w) * r, Math.sin(w) * r, 0.36 + (i % 4) * 0.12]; b.viereck([x - 0.045, 0, z + 0.02], [x + 0.045, 0, z - 0.02], [x * 2.4, h, z * 2.4], [x * 2.4, h, z * 2.4], '#6f9438', 'gras', '#c3cd6c'); } }
export function wiesenblume(b: Bauer, f: string) {
  for (let i = 0; i < 6; i++) {
    const [x, z, h] = [Math.cos(i * 2.4) * 0.11 * i, Math.sin(i * 2.4) * 0.11 * i, 0.32 + (i % 3) * 0.09];
    b.viereck([x - 0.02, 0, z], [x + 0.02, 0, z], [x + 0.015, h, z], [x - 0.015, h, z], '#5f8330', 'laub');
    for (let k = 0; k < 5; k++) { const w = k * 1.257 + i; b.viereck([x, h, z], [x + Math.cos(w - 0.4) * 0.09, h + 0.035, z + Math.sin(w - 0.4) * 0.09], [x + Math.cos(w) * 0.13, h + 0.03, z + Math.sin(w) * 0.13], [x + Math.cos(w + 0.4) * 0.09, h + 0.035, z + Math.sin(w + 0.4) * 0.09], f, 'laub'); }
    b.kasten(x, h + 0.035, z, 0.055, 0.04, 0.055, '#f0c33e', 'laub');
  }
}
export function lavendel(b: Bauer) { for (let i = 0; i < 9; i++) { const [x, z, h] = [Math.cos(i * 2.4) * 0.09 * Math.sqrt(i) * 1.4, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i) * 1.4, 0.34 + (i % 3) * 0.08]; b.kasten(x, h / 2, z, 0.02, h, 0.02, '#7d9a58', 'laub'); b.kasten(x, h + 0.06, z, 0.06, 0.2, 0.06, i % 2 ? '#8f74c4' : '#7a5fb4', 'laub', i); } }
export function pilz(b: Bauer) { for (const [x, z, g] of [[0, 0, 1], [0.24, 0.12, 0.7], [-0.12, 0.22, 0.55]] as const) { b.rolle(0.05 * g, 0.07 * g, 0.22 * g, '#efe6d2', 'glatt', [x, 0.11 * g, z], [0, 0, 0], 5); b.rein(new THREE.SphereGeometry(0.16 * g, 8, 4, 0, Math.PI * 2, 0, H), '#c9402e', 'glatt', [x, 0.2 * g, z]); } }
export function brocken(b: Bauer, f = '#978f7f') { for (const [r, x, y, z, s] of [[0.55, 0, 0.16, 0, 31], [0.32, 0.62, 0.08, 0.3, 32], [0.2, -0.5, 0.05, 0.36, 33]] as const) { const g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes['position']!; for (let i = 0; i < p.count; i++) { const k = 0.78 + zufall(Math.round((p.getX(i) / r) * 40) * 91 + 9999, Math.round((p.getY(i) / r) * 40) * 13 + Math.round((p.getZ(i) / r) * 40) + s * 997 + 9999) * 0.44; p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); b.rein(g, ton(f, 1.1), 'stein', [x, y, z], [0, s, 0], [1, 1, 1], ton(f, 0.62)); } }

const HAUT = ['#efbf9a', '#c98f68', '#8d5a3c', '#e2ad86'];
/**
 * Ein Mensch von knapp zwei Metern. `wer`: 0 Mann, 1 Frau, 2 noch ein Mann, 3 Kind. `schritt` sagt, welches Bein vorn ist:
 * Die Szene wechselt zwischen beiden Haltungen, so laufen die Leute wirklich, ohne dass sich ein einziges Netz verformen muss.
 */
export function mensch(b: Bauer, e: Epoche, wer: 0 | 1 | 2 | 3, schritt: 0 | 1 = 0, hut = true) {
  const g = wer === 3 ? 0.7 : 1;
  const frau = wer === 1;
  const haut = HAUT[(wer + e) % 4]!;
  const [ober, hose, zier] = ([
    [['#4f7f9f', '#5a4a38', '#8a5a34'], ['#b5563f', '#8d3f30', '#f4ecd9'], ['#6f8a4a', '#4a4038', '#8a5a34'], ['#d49a2f', '#6b5a44', '#f4ecd9']],
    [['#7a2f4a', '#e6dcc4', '#e2ad3b'], ['#5f8fb0', '#5f8fb0', '#f7efe0'], ['#2f5560', '#d9cdb2', '#e2ad3b'], ['#c9705f', '#e6dcc4', '#f7efe0']],
    [['#3f444c', '#2e3138', '#7a2f34'], ['#6a4a7a', '#573c66', '#f4ecd9'], ['#6e5a44', '#3a3a3d', '#c9b48a'], ['#2f4f74', '#3a3a3d', '#f4f6f6']],
    [['#2f8f7e', '#33425c', '#f4f6f6'], ['#e0608a', '#3d4f74', '#f4f6f6'], ['#e2a03b', '#4a4f55', '#33424b'], ['#5f8fe0', '#8a5a34', '#f2c83c']],
    [['#f2f5f6', '#c9d6da', '#5fe6e0'], ['#e4dcf8', '#cfc4ec', '#ff9ac8'], ['#dff0e6', '#bcd6c8', '#ffd27a'], ['#fff0c8', '#e6d6a8', '#5fe6e0']],
  ] as const)[e]![wer]!;
  const k = (x: number, y: number, z: number, w: number, h: number, t: number, f: string, art: Stoff = 'stoff', kipp = 0, dreh = 0) => b.kasten(x * g, y * g, z * g, w * g, h * g, t * g, f, art, dreh, kipp);
  const ro = (r1: number, r2: number, h: number, f: string, x: number, y: number, z: number, n = 8, art: Stoff = 'stoff') => b.rolle(r1 * g, r2 * g, h * g, f, art, [x * g, y * g, z * g], [0, 0, 0], n);
  const ku = (r: number, f: string, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], art: Stoff = 'glatt', fein = 9) => b.rein(new THREE.SphereGeometry(r * g, fein, Math.max(4, fein - 3)), f, art, [x * g, y * g, z * g], [0, 0, 0], s);
  const rock = frau && e < 3;
  // Beine und Arme: gegengleich, wie beim Gehen.
  for (const s of [-1, 1]) {
    const vor = (s > 0) === (schritt === 0) ? 1 : -1;
    if (!rock) { k(s * 0.1, 0.45, vor * 0.12, 0.15, 0.78, 0.17, e === 1 && !frau ? '#f0e9da' : hose, 'stoff', -vor * 0.32); if (e === 1 && !frau) k(s * 0.1, 0.68, vor * 0.06, 0.18, 0.36, 0.2, hose, 'stoff', -vor * 0.26); }
    k(s * 0.1, 0.06, vor * (rock ? 0.14 : 0.25) + 0.04, 0.15, 0.12, 0.28, e === 4 ? '#dfe7e8' : '#33281f', 'glatt');
    k(s * 0.29, 1.12, -vor * 0.09, 0.12, 0.56, 0.14, ober, 'stoff', vor * 0.36); ku(0.075, haut, s * 0.29, 0.86, -vor * 0.18, [1, 1.1, 1], 'glatt', 6);
  }
  if (rock) { b.rein(new THREE.CylinderGeometry(0.19 * g, (e === 1 ? 0.52 : 0.36) * g, 0.86 * g, 11), ober, 'stoff', [0, 0.5 * g, schritt ? 0.02 : -0.02], [0, 0, 0], [1, 1, e === 2 ? 1.15 : 1], ton(ober, 0.75)); if (e < 2) k(0, 0.48, e === 1 ? 0.33 : 0.27, 0.32, 0.72, 0.05, zier, 'stoff', -0.28); }
  b.rein(new THREE.CylinderGeometry(0.23 * g, 0.19 * g, 0.62 * g, 9), ober, 'stoff', [0, 1.13 * g, 0], [0, 0, 0], [1, 1, 0.68], ton(ober, 0.82));
  ro(0.2, 0.2, 0.06, e === 4 ? zier : '#4a3426', 0, 0.86, 0, 9);
  if (e === 0 && !frau) k(0, 0.78, 0, 0.42, 0.2, 0.3, ober);
  if (e === 1 && !frau) { k(0, 0.72, -0.1, 0.44, 0.5, 0.14, ober, 'stoff', 0.16); k(0, 1.24, 0.15, 0.13, 0.3, 0.05, '#fbf6ea'); }
  if (e === 2 && !frau) { k(0, 0.76, -0.08, 0.42, 0.44, 0.16, ober, 'stoff', 0.08); k(0, 1.26, 0.155, 0.11, 0.26, 0.04, '#f7f4ec'); k(0, 1.3, 0.18, 0.13, 0.06, 0.03, zier); }
  if (e === 3) { k(0, 1.18, 0.155, 0.16, 0.14, 0.03, zier); if (wer !== 0) k(0, 1.12, -0.21, 0.3, 0.42, 0.14, wer === 3 ? '#e2453c' : '#4a4f55'); }
  if (e === 4) { k(0, 1.12, 0.16, 0.05, 0.5, 0.03, zier, 'leuchte'); ro(0.17, 0.2, 0.07, zier, 0, 1.45, 0, 9, 'leuchte'); }
  // Kopf mit Augen und Nase, damit man sieht, wohin jemand schaut.
  ro(0.07, 0.08, 0.12, haut, 0, 1.48, 0, 6, 'glatt'); ku(0.19, haut, 0, 1.66, 0.01, [0.92, 1.06, 0.98], 'glatt', 10);
  for (const s of [-1, 1]) k(s * 0.065, 1.68, 0.183, 0.035, 0.05, 0.02, '#2a201b', 'glatt'); k(0, 1.635, 0.2, 0.035, 0.05, 0.04, ton(haut, 0.92), 'glatt');
  const haar = ['#5a3a22', '#a8622f', '#2b221c', '#d9ad5a'][(wer + e * 3) % 4]!;
  ku(0.2, haar, 0, 1.71, -0.045, [0.98, 0.98, 0.95], 'fell', 9);
  if (!hut) return;
  if (e === 0) { if (frau) { ku(0.21, zier, 0, 1.73, -0.05, [1, 0.95, 1], 'stoff', 9); } else if (wer !== 3) { ro(0.36, 0.38, 0.04, '#d2ae62', 0, 1.79, 0, 12, 'fell'); ro(0.17, 0.2, 0.17, '#c9a55c', 0, 1.88, 0, 9, 'fell'); } }
  if (e === 1) { if (frau) { ku(0.17, '#efe9dc', 0, 1.88, -0.05, [1, 1.2, 1], 'fell', 8); ku(0.21, '#efe9dc', 0, 1.72, -0.06, [1, 1, 0.95], 'fell', 8); } else { ku(0.21, '#efe9dc', 0, 1.7, -0.06, [1.05, 0.95, 0.95], 'fell', 8); b.rein(new THREE.CylinderGeometry(0.38 * g, 0.34 * g, 0.09 * g, 3), '#2b2522', 'stoff', [0, 1.85 * g, 0], [0, Math.PI, 0]); ro(0.17, 0.19, 0.14, '#2b2522', 0, 1.9, 0, 9); } }
  if (e === 2) { if (frau) { ro(0.36, 0.36, 0.04, zier, 0, 1.82, 0.02, 12); ro(0.17, 0.2, 0.12, zier, 0, 1.88, 0, 9); ku(0.08, '#c9402e', 0.16, 1.9, 0.08, [1, 1, 1], 'laub', 5); } else if (wer === 0) { ro(0.27, 0.27, 0.03, '#1f1d1c', 0, 1.81, 0, 12); ro(0.18, 0.17, 0.3, '#1f1d1c', 0, 1.97, 0, 11); ro(0.18, 0.18, 0.05, '#7a2f34', 0, 1.85, 0, 11); } else { ro(0.21, 0.2, 0.09, '#6e5a44', 0, 1.84, -0.01, 9); k(0, 1.81, 0.2, 0.26, 0.03, 0.14, '#5a4836'); } }
  if (e === 3) { if (frau) k(0, 1.6, -0.17, 0.2, 0.36, 0.1, haar, 'fell'); if (wer === 3) { ro(0.19, 0.2, 0.1, '#e2453c', 0, 1.83, -0.01, 9); k(0, 1.8, 0.2, 0.22, 0.03, 0.16, '#e2453c'); } }
  if (e === 4) { ku(0.255, '#c9f2f4', 0, 1.68, 0, [1, 1, 1], 'glas', 9); }
}

/** Was am Straßenrand steht, je Zeitalter zwei Dinge. */
export function zier(b: Bauer, e: Epoche, v: 0 | 1) {
  const blumen = (y: number, r: number) => { ballen(b, r, '#5b8a3a', 0, y, 0, 41, 0.7, 0); for (let i = 0; i < 9; i++) b.kasten(Math.cos(i * 2.4) * r * 0.75, y + r * 0.42 + (i % 3) * 0.06, Math.sin(i * 2.4) * r * 0.75, 0.11, 0.11, 0.11, ['#e0556a', '#f0c33e', '#f6f0e4'][i % 3]!, 'laub', i); };
  if (e === 0) { if (v) { b.kasten(0, 0.28, 0, 0.9, 0.5, 0.6, '#a87b4f', 'holz'); for (const x of [-0.2, 0.22]) b.rein(new THREE.SphereGeometry(0.2, 7, 5), '#d8c79f', 'stoff', [x, 0.62, 0]); } else { for (const [x, z, y] of [[-0.25, 0, 0], [0.3, 0.08, 0], [0.02, 0.04, 0.6]] as const) { b.rolle(0.25, 0.25, 0.58, '#8a5a34', 'holz', [x, y + 0.29, z], [0, 0, 0], 9); b.rolle(0.27, 0.27, 0.06, '#4c4640', 'glatt', [x, y + 0.42, z], [0, 0, 0], 9); } } return; }
  if (e === 1) { if (v) { b.rolle(0.42, 0.3, 0.5, '#cfc3a4', 'platten', [0, 0.32, 0], [0, 0, 0], 8); blumen(0.68, 0.4); } else { b.kasten(0, 0.42, 0, 1.5, 0.1, 0.45, '#cfc3a4', 'platten'); for (const x of [-0.55, 0.55]) b.kasten(x, 0.2, 0, 0.2, 0.4, 0.4, '#b9ae98', 'platten'); } return; }
  if (e === 2) { if (v) { b.rolle(0.42, 0.42, 1.9, '#e6dcc0', 'putz', [0, 1, 0], [0, 0, 0], 14); b.rein(new THREE.SphereGeometry(0.52, 14, 6, 0, Math.PI * 2, 0, H), '#3f6f5f', 'lack', [0, 1.95, 0], [0, 0, 0], [1, 0.7, 1]); for (const [w, y, f] of [[0.3, 1.3, '#c9402e'], [1.6, 1, '#2f6a78'], [0.9, 0.7, '#e2ad3b'], [-0.6, 1.1, '#6a4a7a']] as const) b.kasten(Math.sin(w) * 0.41, y, Math.cos(w) * 0.41, 0.42, 0.5, 0.05, f, 'glatt', w); } else { b.kasten(0, 0.65, 0, 0.5, 1.3, 0.42, '#b8322c', 'lack'); b.kasten(0, 1.34, 0, 0.58, 0.12, 0.5, '#8f2622', 'lack'); b.kasten(0, 1, 0.22, 0.32, 0.06, 0.03, '#1f1d1c', 'glatt'); } return; }
  if (e === 3) { if (v) { b.kasten(0, 0.46, 0, 1.5, 0.08, 0.42, '#b98555', 'holz'); b.kasten(0, 0.78, -0.2, 1.5, 0.4, 0.07, '#b98555', 'holz', 0, -0.15); for (const x of [-0.6, 0.6]) b.kasten(x, 0.24, 0, 0.08, 0.46, 0.4, '#4a4f52', 'lack'); b.rolle(0.18, 0.16, 0.6, '#3f8a4a', 'lack', [1.05, 0.32, 0], [0, 0, 0], 9); } else { b.rolle(0.05, 0.06, 2.5, '#c9cdcb', 'lack', [0, 1.25, 0], [0, 0, 0], 6); b.kasten(0, 2.2, 0.06, 0.7, 0.7, 0.05, '#2f7fa5', 'lack'); b.kasten(0, 2.2, 0.09, 0.2, 0.44, 0.03, '#f4f6f6', 'glatt'); } return; }
  if (v) { b.rolle(0.5, 0.36, 0.34, '#f4f6f5', 'lack', [0, 0.5, 0], [0, 0, 0], 14); blumen(0.78, 0.42); b.rolle(0.52, 0.52, 0.04, '#5fe6e0', 'leuchte', [0, 0.3, 0], [0, 0, 0], 14); } else { b.rolle(0.3, 0.36, 0.3, '#f4f6f5', 'lack', [0, 0.15, 0], [0, 0, 0], 12); b.kasten(0, 1.35, 0, 0.9, 1.3, 0.05, '#7fe9ec', 'glas'); b.kasten(0, 1.55, 0.04, 0.55, 0.08, 0.03, '#5fe6e0', 'leuchte'); b.kasten(0, 1.3, 0.04, 0.55, 0.08, 0.03, '#ff9ac8', 'leuchte'); }
}
