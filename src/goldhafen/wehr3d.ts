import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import { platz, reif } from './epochen3d';
import { schuessel } from './feinheiten3d';
import { bewegt, haut, type Schnitt } from './gelenk3d';
import { mensch } from './leute3d';
import { fahne } from './maschinen3d';
import { strich } from './schiffe3d';
import type { Epoche } from './waren';

/** Die Wachtürme: in jedem Zeitalter anders gebaut, immer mit jemandem darauf und einer Spritze, die nur Wasser kann. */
const H = Math.PI / 2;
const [HOLZ, BALKEN, EISEN, MESSING, LICHT, GLAS] = ['#a87b4f', '#6e4a2c', '#33383c', '#d9a441', '#5fe6e0', '#33424b'];

/** Eine Wache steht da und hält Ausschau, eine Hand an der Spritze. */
function wache(b: Bauer, e: Epoche, x: number, y: number, z: number, dreh: number, hut: string) {
  const m = new Bauer(0, true); const g = 0.9;
  mensch(m, e, 0, 0, { hut: false, steht: true, arme: [{ y: 1.4, knie: 1.14, beugt: -0.7, weite: 0, takt: 1, ruhe: -0.75 }, { y: 1.4, knie: 1.14, beugt: -1.9, weite: 0, takt: 1, ruhe: -0.5 }] });
  const h = (q: Schnitt[], f: string, art: 'lack' | 'stoff' | 'glas' = 'lack', n = 12) => m.rein(haut(q, n), f, art);
  if (e === 0) { h([[1.74, 0.15, 0.16, 0, -0.005], [1.77, 0.12, 0.13, 0, -0.005], [1.88, 0.09, 0.1, 0, -0.01], [1.94, 0.02, 0.02, 0, -0.01]], '#aeb8bc'); h([[1.38, 0.19, 0.13], [1.1, 0.17, 0.13], [0.86, 0.19, 0.15]], hut, 'stoff', 14); }
  else if (e === 1) { h([[1.76, 0.115, 0.125], [1.98, 0.1, 0.105], [2.02, 0.06, 0.06]], '#22262c', 'stoff'); h([[1.76, 0.12, 0.13], [1.8, 0.119, 0.129]], MESSING); for (const s of [-1, 1]) m.rein(new THREE.BoxGeometry(0.04, 0.5, 0.012), '#f6f1e2', 'stoff', [s * 0.03, 1.22, 0.135], [0, 0, s * 0.5]); }
  else if (e === 2) { h([[1.72, 0.17, 0.2, 0, -0.03], [1.76, 0.125, 0.14, 0, -0.01], [1.88, 0.1, 0.11], [1.93, 0.03, 0.05]], MESSING); m.rein(new THREE.BoxGeometry(0.02, 0.1, 0.24), MESSING, 'lack', [0, 1.92, -0.01]); }
  else if (e === 3) { h([[1.74, 0.125, 0.15], [1.8, 0.118, 0.13], [1.88, 0.07, 0.08], [1.9, 0.02, 0.02]], '#f2c83c'); h([[1.42, 0.2, 0.135], [1.1, 0.172, 0.13], [0.95, 0.172, 0.13]], '#f28a2c', 'stoff', 14); h([[1.2, 0.182, 0.138], [1.14, 0.18, 0.138]], '#f4f6f6'); }
  else { h([[1.5, 0.12, 0.12], [1.62, 0.145, 0.155], [1.76, 0.15, 0.16], [1.88, 0.1, 0.1], [1.91, 0.02, 0.02]], '#f4f6f6'); h([[1.6, 0.1, 0.05, 0, 0.12], [1.73, 0.1, 0.05, 0, 0.125]], LICHT, 'glas', 10); }
  b.aufnehmen(m.eins(), x, y, z, g, dreh, hut);
}
/** Eine Spritze auf ihrem Fuß. `l` ist die Rohrlänge. */
function spritze(b: Bauer, y: number, f: string, l: number, dick: number, extra?: () => void) {
  b.rolle(0.16, 0.24, 0.42, ton(f, 0.75), 'lack', [0, y + 0.2, 0.1], [0, 0, 0], 12); for (const s of [-1, 1]) b.kasten(s * 0.15, y + 0.5, 0.12, 0.05, 0.36, 0.22, ton(f, 0.85), 'lack');
  b.rein(haut([[-0.34, dick * 0.7, dick * 0.7], [-0.3, dick * 1.25, dick * 1.25], [0.1, dick * 1.15, dick * 1.15], [l - 0.12, dick * 0.72, dick * 0.72], [l - 0.1, dick, dick], [l, dick, dick], [l + 0.01, dick * 0.6, dick * 0.6]], 14, 'z'), f, 'lack', [0, y + 0.62, 0.1], [-0.32, 0, 0]);
  for (const o of [0, 0.3]) b.rein(new THREE.TorusGeometry(dick * 1.2 - o * 0.06, 0.018, 5, 14), MESSING, 'lack', [0, y + 0.62 + o * 0.31, 0.1 + o * 0.95], [-0.32, 0, 0]); extra?.();
}
const fass = (b: Bauer, x: number, y: number, z: number, g = 1, voll = true) => { b.rein(haut([[0, 0.24, 0.24], [0.16, 0.3, 0.3], [0.44, 0.3, 0.3], [0.62, 0.24, 0.24]], 13), '#8a5a34', 'holz', [x, y, z], [0, 0, 0], [g, g, g]); for (const o of [0.12, 0.48]) b.rein(new THREE.TorusGeometry(0.292 * g, 0.016, 4, 14), '#4c4640', 'lack', [x, y + o * g, z], [H, 0, 0]); if (voll) b.rolle(0.21 * g, 0.21 * g, 0.02, '#4fa3bf', 'glas', [x, y + 0.625 * g, z], [0, 0, 0], 13); };
const eimer = (b: Bauer, x: number, y: number, z: number, f: string) => { b.rolle(0.12, 0.09, 0.2, f, 'lack', [x, y + 0.1, z], [0, 0, 0], 9); b.rein(new THREE.TorusGeometry(0.11, 0.01, 4, 9, Math.PI), EISEN, 'lack', [x, y + 0.2, z]); };
const leiter = (b: Bauer, x: number, z: number, y0: number, y1: number, f: string, art: 'holz' | 'lack') => { for (const s of [-0.19, 0.19]) b.kasten(x, (y0 + y1) / 2, z + s, 0.06, y1 - y0, 0.05, f, art); for (let y = y0 + 0.2; y < y1; y += 0.3) b.kasten(x, y, z, 0.05, 0.05, 0.38, ton(f, 1.12), art); };
/** Geländer im Kreis. */
const rundgang = (b: Bauer, r: number, y: number, f: string, h = 0.5, n = 14) => { for (const o of [h * 0.5, h]) b.rein(new THREE.TorusGeometry(r, 0.022, 4, 28), f, 'lack', [0, y + o, 0], [H, 0, 0]); for (let i = 0; i < n; i++) { const w = (i * Math.PI * 2) / n; b.rolle(0.018, 0.018, h, f, 'lack', [Math.sin(w) * r, y + h / 2, Math.cos(w) * r], [0, 0, 0], 4); } };

export function wachturm(b: Bauer, e: Epoche) {
  platz(b, 1, 1, e === 4 ? '#e4eaec' : e === 3 ? '#b9bdbb' : '#a89c86', e < 3 ? 'pflaster' : 'platten');
  if (e === 0) {
    // Holzturm auf Steinsockeln, mit Stroh gedeckt.
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.kasten(x * 0.95, 0.16, z * 0.95, 0.42, 0.34, 0.42, '#a39a8a', 'stein'); strich(b, [x * 0.95, 0.2, z * 0.95], [x * 0.72, 5, z * 0.72], 0.115, BALKEN, 'holz', 7); }
    for (const [y, k] of [[1.35, 0.89], [3.15, 0.81]] as const) for (const s of [-1, 1]) { strich(b, [-k, y - 0.85, s * k], [k - 0.08, y + 0.85, s * (k - 0.08)], 0.055, '#8a6038', 'holz', 5); strich(b, [k, y - 0.85, s * k], [-k + 0.08, y + 0.85, s * (k - 0.08)], 0.055, '#8a6038', 'holz', 5); strich(b, [s * k, y - 0.85, -k], [s * (k - 0.08), y + 0.85, k - 0.08], 0.055, '#8a6038', 'holz', 5); }
    for (const y of [2.25, 4.75]) for (const s of [-1, 1]) { const k = 0.86 - y * 0.03 + 0.06; b.kasten(0, y, s * k, 1.8, 0.14, 0.12, BALKEN, 'holz'); b.kasten(s * k, y, 0, 0.12, 0.14, 1.8, BALKEN, 'holz'); }
    for (let i = 0; i < 8; i++) b.kasten(-1.05 + i * 0.3, 5, 0, 0.28, 0.1, 2.4, ton(HOLZ, 0.88 + (i % 3) * 0.1), 'holz');
    // Brüstung aus einzelnen Brettern, vorn etwas niedriger: Dort steht die Spritze.
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const o = -1 + i * 0.286; const f = ton('#8a6038', 0.88 + ((i * 5) % 4) * 0.08); b.kasten(s * 1.12, 5.42, o, 0.06, 0.78 + (i % 3) * 0.04, 0.25, f, 'holz'); b.kasten(o, s > 0 ? 5.3 : 5.42, s * 1.12, 0.25, s > 0 ? 0.52 : 0.8, 0.06, f, 'holz'); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.kasten(s * 1.02, 6.15, t * 1.02, 0.13, 2.2, 0.13, BALKEN, 'holz');
    for (const [r, y, h, f] of [[1.95, 7.32, 0.62, '#c9a54a'], [1.55, 7.72, 0.7, '#d2ae55'], [1.05, 8.2, 0.9, '#c49c42']] as const) b.rein(new THREE.CylinderGeometry(r * 0.45, r, h, 4), f, 'fell', [0, y, 0], [0, H / 2, 0], [1, 1, 1], '#8d6d2c'); b.kugel(0.13, '#7a5c30', 'holz', [0, 8.72, 0]);
    fass(b, -0.68, 5.05, -0.6); eimer(b, 0.7, 5.05, -0.72, '#8a5a34'); spritze(b, 5.05, '#b98b3f', 1.15, 0.085); wache(b, 0, -0.05, 5.05, -0.55, 0, '#8c3b2c');
    b.rein(haut([[0, 0.15, 0.15], [0.06, 0.12, 0.12], [0.2, 0.08, 0.08], [0.24, 0.03, 0.03]], 10), MESSING, 'lack', [0.78, 6.6, 0.75]); strich(b, [0.78, 6.84, 0.75], [0.78, 7.15, 0.75], 0.015, EISEN, 'lack', 4);
    leiter(b, 1.06, 0.1, 0, 5, HOLZ, 'holz'); fass(b, -0.25, 0.06, 0.1); fass(b, 0.42, 0.06, -0.15, 0.85); eimer(b, 0.2, 0.06, 0.62, '#8a5a34');
    for (const [x, f] of [[-0.5, '#8c3b2c'], [0.45, '#2f5f8a']] as const) { b.rein(haut([[-0.3, 0.02, 0.05], [-0.1, 0.17, 0.05], [0.12, 0.2, 0.05], [0.2, 0.19, 0.04]], 10, 'y', 3), f, 'holz', [x, 2.2, 1]); b.kugel(0.05, '#aeb8bc', 'lack', [x, 2.24, 1.06], [1, 1, 0.6]); }
  } else if (e === 1) {
    // Rundturm aus Quadern mit Zinnenkranz auf Kragsteinen.
    b.rolle(1.14, 1.3, 0.7, '#b8ab90', 'stein', [0, 0.35, 0], [0, 0, 0], 18); b.rolle(0.95, 1.12, 4.6, '#d8cbb0', 'stein', [0, 2.9, 0], [0, 0, 0], 18); for (const y of [2.1, 3.9]) b.rolle(1.06 - y * 0.012, 1.08 - y * 0.012, 0.12, '#c6b797', 'platten', [0, y, 0], [0, 0, 0], 18);
    for (let i = 0; i < 16; i++) { const w = (i * Math.PI) / 8; b.kasten(Math.sin(w) * 1.08, 4.98, Math.cos(w) * 1.08, 0.16, 0.34, 0.36, '#b9ab8c', 'stein', w); } b.rolle(1.32, 1.28, 0.34, '#cfc0a0', 'stein', [0, 5.3, 0], [0, 0, 0], 18);
    for (let i = 0; i < 10; i++) { const w = ((i + 0.5) * Math.PI) / 5; if (Math.cos(w) > 0.9) continue; b.kasten(Math.sin(w) * 1.18, 5.78, Math.cos(w) * 1.18, 0.5, 0.64, 0.24, '#d8cbb0', 'stein', w); b.kasten(Math.sin(w) * 1.18, 6.13, Math.cos(w) * 1.18, 0.56, 0.08, 0.32, '#b9ab8c', 'platten', w); } for (let i = 0; i < 10; i++) { const w = (i * Math.PI) / 5; b.kasten(Math.sin(w) * 1.18, 5.58, Math.cos(w) * 1.18, 0.4, 0.24, 0.2, '#cfc0a0', 'stein', w); }
    b.kasten(0, 0.85, 1.22, 0.96, 1.6, 0.14, '#c6b797', 'platten'); b.kasten(0, 0.8, 1.27, 0.68, 1.4, 0.12, '#7a4a2a', 'holz'); b.rolle(0.34, 0.34, 0.12, '#7a4a2a', 'holz', [0, 1.5, 1.27], [H, 0, 0], 14); for (const y of [0.5, 1.15]) b.kasten(0, y, 1.34, 0.6, 0.06, 0.02, EISEN, 'lack'); b.kugel(0.04, MESSING, 'lack', [0.22, 0.8, 1.36]); b.kasten(0, 0.1, 1.42, 1, 0.16, 0.3, '#b9ae98', 'platten');
    for (const y of [2.95, 4.35]) { b.kasten(0, y, 1.0, 0.5, 0.86, 0.12, '#c6b797', 'platten'); b.kasten(0, y, 1.04, 0.3, 0.62, 0.1, GLAS, 'fensterlicht'); b.kasten(0, y, 1.1, 0.03, 0.62, 0.02, EISEN, 'lack'); b.kasten(0, y, 1.1, 0.3, 0.03, 0.02, EISEN, 'lack'); } b.kasten(1.02, 3.3, 0, 0.1, 0.7, 0.2, GLAS, 'fensterlicht');
    for (const s of [-1, 1]) { strich(b, [s * 0.62, 1.85, 1.02], [s * 0.62, 1.95, 1.32], 0.02, EISEN, 'lack', 4); b.kasten(s * 0.62, 1.72, 1.32, 0.15, 0.24, 0.15, '#ffd98a', 'leuchte'); b.kasten(s * 0.62, 1.87, 1.32, 0.2, 0.05, 0.2, EISEN, 'lack'); }
    spritze(b, 5.5, '#c9772f', 1.35, 0.115, () => { for (const s of [-1, 1]) { b.rein(new THREE.TorusGeometry(0.22, 0.035, 5, 14), '#7a4a2a', 'holz', [s * 0.27, 5.72, 0.1], [0, H, 0]); for (let i = 0; i < 4; i++) b.rein(new THREE.BoxGeometry(0.03, 0.42, 0.03), HOLZ, 'holz', [s * 0.27, 5.72, 0.1], [i * 0.785, 0, 0]); } });
    fass(b, -0.62, 5.48, -0.35, 0.9); wache(b, 1, 0.45, 5.48, -0.35, -0.15, '#2f5f8a'); fahne(b, -0.85, -0.55, 3.1, 1, ['#2f6a9a', '#f6efdc', '#e2ad3b'], 5.4);
  } else if (e === 2) {
    // Feuerwache: Ziegelturm mit Laufgang, Wasserbehälter und Glocke.
    b.kasten(0, 0.35, 0, 2.3, 0.7, 2.3, '#b9ae98', 'platten'); b.kasten(0, 2.55, 0, 1.9, 3.8, 1.9, '#a5553d', 'ziegel'); for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 8; i++) b.kasten(x * 0.9, 0.95 + i * 0.46, z * 0.9, i % 2 ? 0.34 : 0.24, 0.36, i % 2 ? 0.24 : 0.34, '#dccfae', 'platten');
    for (const [y, k] of [[4.3, 2.1], [4.46, 2.3]] as const) b.kasten(0, y, 0, k, 0.16, k, '#dccfae', 'platten'); for (let i = 0; i < 6; i++) { const o = -0.88 + i * 0.35; b.kasten(o, 4.14, 1, 0.16, 0.2, 0.16, '#dccfae', 'platten'); b.kasten(1, 4.14, o, 0.16, 0.2, 0.16, '#dccfae', 'platten'); }
    // Rotes Tor mit Schlauchwagen davor, darüber Rundbogenfenster und Uhr.
    b.kasten(0, 1.05, 0.98, 1.24, 1.9, 0.1, '#dccfae', 'platten'); for (const s of [-1, 1]) { b.kasten(s * 0.26, 1, 1.03, 0.5, 1.7, 0.08, '#a8322a', 'holz'); b.kasten(s * 0.26, 1.48, 1.075, 0.34, 0.42, 0.02, GLAS, 'fensterlicht'); b.kasten(s * 0.06, 0.95, 1.09, 0.03, 0.2, 0.03, MESSING, 'lack'); }
    for (const [x, z, d] of [[0, 0.98, 0], [0.98, 0, H]] as const) { b.kasten(x, 2.85, z, d ? 0.08 : 0.7, 1.1, d ? 0.7 : 0.08, '#dccfae', 'glatt'); b.kasten(x + (d ? 0.03 : 0), 2.8, z + (d ? 0 : 0.03), d ? 0.08 : 0.5, 0.92, d ? 0.5 : 0.08, GLAS, 'fensterlicht'); b.kasten(x + (d ? 0.08 : 0), 2.8, z + (d ? 0 : 0.08), d ? 0.02 : 0.03, 0.92, d ? 0.03 : 0.02, '#f6efdc', 'glatt'); b.kasten(x + (d ? 0.08 : 0), 2.85, z + (d ? 0 : 0.08), d ? 0.02 : 0.5, 0.03, d ? 0.5 : 0.02, '#f6efdc', 'glatt'); }
    b.rolle(0.3, 0.3, 0.08, '#fbf6e8', 'fensterlicht', [0, 3.75, 0.99], [H, 0, 0], 20); b.rein(new THREE.TorusGeometry(0.31, 0.035, 5, 20), MESSING, 'lack', [0, 3.75, 1.02]); b.kasten(0, 3.84, 1.045, 0.025, 0.18, 0.01, '#1d1a18', 'glatt'); b.kasten(0.06, 3.75, 1.045, 0.14, 0.025, 0.01, '#1d1a18', 'glatt');
    rundgang(b, 1.22, 4.55, EISEN, 0.52, 16); b.rolle(1.28, 1.28, 0.07, '#3b4146', 'lack', [0, 4.56, 0], [0, 0, 0], 24);
    for (let i = 0; i < 4; i++) { const w = i * H + H / 2; strich(b, [Math.sin(w) * 0.6, 4.55, Math.cos(w) * 0.6 - 0.35], [Math.sin(w) * 0.5, 6.5, Math.cos(w) * 0.5 - 0.35], 0.045, EISEN, 'lack', 5); } b.rolle(0.72, 0.72, 1.3, '#4f6f5c', 'lack', [0, 7.1, -0.35], [0, 0, 0], 20); for (const y of [6.55, 7.1, 7.65]) reif(b, 0.735, 0.03, MESSING, 'lack', 0, y, -0.35); b.rein(haut([[0, 0.84, 0.84], [0.3, 0.4, 0.4], [0.42, 0.1, 0.1], [0.55, 0.12, 0.12], [0.72, 0.01, 0.01]], 20), '#3f5a4b', 'lack', [0, 7.75, -0.35]);
    leiter(b, 0.78, -0.35, 4.6, 7.6, EISEN, 'lack'); strich(b, [-0.5, 6.5, -0.2], [-0.3, 4.9, 0.05], 0.05, MESSING, 'lack', 6); spritze(b, 4.6, MESSING, 1.35, 0.1); wache(b, 2, 0.5, 4.6, 0.3, -0.25, '#33425c');
    b.rein(new THREE.TorusGeometry(0.24, 0.05, 6, 16), '#c9a26c', 'stoff', [-0.98, 1.35, 0.4], [0, H, 0]); b.rein(new THREE.TorusGeometry(0.15, 0.05, 6, 14), '#c9a26c', 'stoff', [-0.98, 1.35, 0.4], [0, H, 0]); for (const x of [-0.95, 0.95]) eimer(b, x, 0.06, 1.2, '#b8322c');
  } else if (e === 3) {
    // Hafenwacht: Kanzel mit schrägem Glas, Radar und Wasserwerfer.
    b.rolle(1.1, 1.2, 0.3, '#8d979c', 'platten', [0, 0.15, 0], [0, 0, 0], 20); b.rolle(0.46, 0.6, 4.4, '#f4f6f6', 'lack', [0, 2.4, 0], [0, 0, 0], 18); for (const y of [1.4, 2.9]) b.rolle(0.612 - (y + 0.11) * 0.032, 0.612 - (y - 0.51) * 0.032, 0.62, '#e2453c', 'lack', [0, y, 0], [0, 0, 0], 18);
    b.kasten(0, 0.95, 0.56, 0.6, 1.35, 0.12, '#33424b', 'lack'); b.kasten(0, 1.3, 0.63, 0.3, 0.34, 0.02, '#bfe3ee', 'fensterlicht'); leiter(b, 0.62, 0, 0.3, 4.4, '#aab4b8', 'lack'); for (let y = 2.3; y < 4.4; y += 0.6) b.rein(new THREE.TorusGeometry(0.32, 0.015, 4, 12, Math.PI), '#aab4b8', 'lack', [0.62, y, 0], [H, 0, -H]);
    b.rolle(1.3, 0.5, 0.42, '#dfe3e3', 'lack', [0, 4.45, 0], [0, 0, 0], 22); b.rolle(1.32, 1.32, 0.07, '#8d979c', 'lack', [0, 4.68, 0], [0, 0, 0], 24); rundgang(b, 1.27, 4.7, '#f2c83c', 0.5, 16);
    b.rolle(0.98, 0.72, 1.25, '#6fb0cc', 'fensterlicht', [0, 5.45, -0.16], [0, 0, 0], 10); for (let i = 0; i < 10; i++) { const w = (i * Math.PI) / 5; strich(b, [Math.sin(w) * 0.73, 4.83, Math.cos(w) * 0.73 - 0.16], [Math.sin(w) * 0.99, 6.08, Math.cos(w) * 0.99 - 0.16], 0.03, '#f4f6f6', 'lack', 4); } b.rolle(0.8, 0.8, 0.05, '#e2453c', 'lack', [0, 5, -0.16], [0, 0, 0], 20); b.rolle(1.12, 1.02, 0.2, '#f4f6f6', 'lack', [0, 6.15, -0.16], [0, 0, 0], 20); b.rolle(1.13, 1.13, 0.06, '#e2453c', 'lack', [0, 6.2, -0.16], [0, 0, 0], 20);
    b.rolle(0.05, 0.05, 0.5, '#aab4b8', 'lack', [0.2, 6.5, -0.2], [0, 0, 0], 6); bewegt(b, { art: 'y', p: [0.2, -0.2], tempo: 1.7, weite: 0 }, () => { b.rein(haut([[-0.62, 0.05, 0.09], [0, 0.08, 0.14], [0.62, 0.05, 0.09]], 8, 'z', 4), '#f4f6f6', 'lack', [0.2, 6.8, -0.2], [0, H, 0]); b.kasten(0.2, 6.8, -0.13, 1.1, 0.05, 0.03, '#e2453c', 'lack'); }); b.rolle(0.012, 0.02, 1.8, '#aab4b8', 'lack', [-0.55, 7.1, -0.55], [0, 0, 0], 4); b.kugel(0.05, '#ff5a3c', 'leuchte', [-0.55, 8.02, -0.55]); schuessel(b, -0.4, 6.25, 0.15, 0.7);
    for (const s of [-1, 1]) { b.rein(haut([[0, 0.1, 0.1], [0.16, 0.13, 0.13]], 10, 'z'), '#33424b', 'lack', [s * 0.8, 6.35, 0.5], [0.4, 0, 0]); b.rolle(0.11, 0.11, 0.02, '#fff6d0', 'leuchte', [s * 0.8, 6.285, 0.655], [H + 0.4, 0, 0], 12); }
    b.rein(new THREE.TorusGeometry(0.2, 0.055, 7, 18), '#f4f6f6', 'lack', [-0.5, 1.9, 0.34], [0, -0.95, 0]); for (let i = 0; i < 4; i++) b.rein(new THREE.TorusGeometry(0.2, 0.058, 6, 5, 0.5), '#e2453c', 'lack', [-0.5, 1.9, 0.34], [0, -0.95, i * H]);
    b.rolle(0.16, 0.22, 0.34, '#8f2622', 'lack', [0, 4.88, 0.9], [0, 0, 0], 12); b.rein(haut([[-0.2, 0.1, 0.1], [0, 0.15, 0.15], [0.7, 0.085, 0.085], [0.78, 0.12, 0.12], [0.95, 0.12, 0.12], [0.96, 0.07, 0.07]], 14, 'z'), '#e2453c', 'lack', [0, 5.18, 0.85], [-0.35, 0, 0]); wache(b, 3, 0.72, 4.72, 0.72, 0.35, '#2f7fa5');
    b.kasten(-0.92, 0.35, 0.95, 0.34, 0.6, 0.34, '#e2453c', 'lack'); strich(b, [-0.92, 0.55, 1.1], [-0.5, 0.1, 1.2], 0.045, '#f2c83c', 'stoff', 6); strich(b, [-0.5, 0.1, 1.2], [0.1, 0.08, 1.05], 0.045, '#f2c83c', 'stoff', 6);
  } else {
    // Küstenwächter: schlanker Schaft, schwebende Ringe, zwei Drohnen, darüber ein leichter Schirm aus Licht.
    b.rein(haut([[0, 1.15, 1.15], [0.12, 1.1, 1.1], [0.4, 0.62, 0.62], [1.6, 0.36, 0.36], [3.6, 0.28, 0.28], [4.5, 0.42, 0.42], [4.85, 0.95, 0.95], [5, 1.22, 1.22], [5.12, 1.2, 1.2]], 26), '#f4f6f6', 'lack', [0, 0, 0]); for (const [r, y, d] of [[1.12, 0.14, 0.02], [0.35, 1.9, 0.03], [0.31, 2.9, 0.03], [1.225, 5.04, 0.03]] as const) reif(b, r, d, LICHT, 'leuchte', 0, y, 0); for (let i = 0; i < 3; i++) { const w = i * 2.094 + 0.5; b.rein(haut([[0.05, 0.05, 0.62], [1.2, 0.04, 0.3], [2.6, 0.02, 0.06]], 8, 'y', 3), '#e6ecee', 'lack', [Math.sin(w) * 0.5, 0, Math.cos(w) * 0.5], [0, w, 0]); }
    b.kasten(0, 0.85, 0.52, 0.5, 1.2, 0.1, '#7fd0e0', 'fensterlicht'); rundgang(b, 1.17, 5.1, '#dfe7e8', 0.42, 12); b.rein(haut([[5.1, 0.66, 0.66], [5.4, 0.72, 0.72], [5.95, 0.62, 0.62], [6.3, 0.3, 0.3], [6.4, 0.04, 0.04]], 22), '#8fe0ea', 'glas', [0, 0, -0.25]); for (let i = 0; i < 3; i++) b.rein(new THREE.TorusGeometry(0.73, 0.02, 4, 20, Math.PI), '#f4f6f5', 'lack', [0, 5.42, -0.25], [0, i * 1.047, 0], [1, 1.3, 1]); b.rolle(0.03, 0.05, 0.8, '#e6ecee', 'lack', [0, 6.75, -0.25], [0, 0, 0], 6); b.kugel(0.09, '#ffd27a', 'leuchte', [0, 7.2, -0.25]);
    bewegt(b, { art: 'y', p: [0, 0], tempo: 0.8, weite: 0.05 }, () => { for (const s of [-1, 1]) { const [x, y] = [s * 1.12, 7.1 + s * 0.2]; b.rein(haut([[-0.07, 0.05, 0.05], [0, 0.17, 0.17], [0.07, 0.08, 0.08]], 12), '#f4f6f6', 'lack', [x, y, 0]); b.kugel(0.06, '#ff9ac8', 'leuchte', [x, y - 0.05, s * 0.12]); for (const u of [-1, 1]) for (const w of [-1, 1]) { b.rein(new THREE.TorusGeometry(0.08, 0.014, 4, 10), '#33424b', 'lack', [x + u * 0.18, y + 0.03, w * 0.18], [H, 0, 0]); b.rolle(0.07, 0.07, 0.006, LICHT, 'glas', [x + u * 0.18, y + 0.03, w * 0.18], [0, 0, 0], 9); } } });
    bewegt(b, { art: 'hub', p: [0, 0], tempo: 0.7, weite: 0.18 }, () => { reif(b, 0.62, 0.05, '#f4f6f6', 'lack', 0, 3.4, 0); reif(b, 0.62, 0.025, '#ffd27a', 'leuchte', 0, 3.33, 0); });
    b.rolle(0.16, 0.2, 0.24, '#33424b', 'lack', [0, 5.24, 0.86], [0, 0, 0], 14); b.rein(haut([[-0.18, 0.08, 0.08], [0, 0.15, 0.15], [0.5, 0.09, 0.09], [0.86, 0.07, 0.07], [0.87, 0.03, 0.03]], 14, 'z', 3), '#f4f6f6', 'lack', [0, 5.48, 0.8], [-0.35, 0, 0]); for (const o of [0.3, 0.5, 0.7]) b.rein(new THREE.TorusGeometry(0.125 - o * 0.03, 0.016, 5, 14), LICHT, 'leuchte', [0, 5.48 + o * 0.343, 0.8 + o * 0.94], [-0.35, 0, 0]); wache(b, 4, 0.75, 5.12, 0.55, 0.4, '#5fe6e0');
  }
}
