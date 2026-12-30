import * as THREE from 'three';
import { Bauer, ton } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { auto, block, fenster, hecke, kugel, kuppel, mansarde, platz, reif, schlot, stumpf, tuer } from './epochen3d';
import { bluetenbaum, eiche, mensch } from './natur3d';
import { flaeche, strich } from './schiffe3d';
import { wachturm } from './feinde3d';
import type { Art, Epoche } from './waren';

/** Steinbruch, Kakao, Strom, Öl, Sport und die Wunderwerke. Was sich dreht oder bewegt (Rad, Rotor, Pumpe, Kabine), ist ein eigenes Netz. */
const H = Math.PI / 2;
const [WEISS, EISEN, GOLD, HOLZ, LICHT] = ['#f6efdc', '#3b4146', '#e2ad3b', '#a87b4f', '#5fe6e0'];

/** Holzgerüst um eine Baustelle, mit Leiter und Baumaterial. */
function geruest(b: Bauer, w: number, t: number, h: number, metall = false) {
  const f = metall ? '#aab4b8' : '#a07b50';
  const s: Stoff = metall ? 'lack' : 'holz';
  const nx = Math.max(1, Math.round(w / 2.4));
  const nz = Math.max(1, Math.round(t / 2.4));
  for (let i = 0; i <= nx; i++) for (const z of [-t / 2, t / 2]) b.kasten(-w / 2 + (w * i) / nx, h / 2, z, 0.12, h, 0.12, f, s);
  for (let i = 1; i < nz; i++) for (const x of [-w / 2, w / 2]) b.kasten(x, h / 2, -t / 2 + (t * i) / nz, 0.12, h, 0.12, f, s);
  for (let y = 1.9; y < h; y += 1.9) { for (const z of [-t / 2, t / 2]) b.kasten(0, y, z, w + 0.2, 0.08, 0.45, metall ? '#c9a55c' : '#b48c5c', 'holz'); for (const x of [-w / 2, w / 2]) b.kasten(x, y, 0, 0.45, 0.08, t + 0.2, metall ? '#c9a55c' : '#b48c5c', 'holz'); }
  for (const x of [-0.2, 0.2]) b.kasten(w / 2 - 0.9 + x, Math.min(h, 3.8) / 2, t / 2 + 0.36, 0.06, Math.min(h, 3.8), 0.06, HOLZ, 'holz', 0, -0.06); for (let y = 0.3; y < Math.min(h, 3.8); y += 0.4) b.kasten(w / 2 - 0.9, y, t / 2 + 0.38, 0.42, 0.05, 0.05, HOLZ, 'holz');
}
function stapel(b: Bauer, x: number, z: number, f: string, art: Stoff) { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j > 1 ? 1 : 0); i++) b.kasten(x + (i - 1) * 0.52, 0.32 + j * 0.27, z, 0.48, 0.25, 0.7, ton(f, [1, 0.92, 1.05][(i + j) % 3]!), art); }
/** Ein anderes Netz an eine Stelle setzen. */
function dazu(b: Bauer, x: number, y: number, z: number, g: number, bau: (b: Bauer) => void, art: Stoff = 'laub', dreh = 0) {
  const m = new Bauer(0, true); bau(m);
  const q = m.eins(); const c = q.attributes['color']!; const n = c.count;
  const topf = new Map<string, number[]>();
  for (let i = 0; i < n; i += 3) { const k = `#${new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString()}`; const t = topf.get(k); if (t) t.push(i, i + 1, i + 2); else topf.set(k, [i, i + 1, i + 2]); }
  for (const [k, t] of topf) { const h = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) { const v = q.attributes[a]!; h.setAttribute(a, new THREE.Float32BufferAttribute(t.flatMap((i) => [v.getX(i), v.getY(i), v.getZ(i)]), 3)); } b.rein(h, k, art, [x, y, z], [0, dreh, 0], [g, g, g]); }
  q.dispose();
}
const leute = (b: Bauer, e: Epoche, x: number, z: number, wer: 0 | 1 | 2 | 3, dreh = 0, y = 0.06, g = 0.8) => dazu(b, x, y, z, g, (m) => mensch(m, e, wer), 'stoff', dreh);

function huette(b: Bauer, e: Epoche, x: number, z: number, w: number, t: number, f = '#c9a878') {
  if (e > 0) { block(b, e, { x, z, w, t, stock: 1, dach: true, f: e === 1 ? '#f0cf9a' : undefined }); return; }
  b.kasten(x, 0.85, z, w, 1.7, t, f, 'putz'); for (const s of [-1, 1]) for (const d of [-1, 1]) b.kasten(x + (s * w) / 2, 0.85, z + (d * t) / 2, 0.16, 1.7, 0.16, '#5d3c26', 'holz'); b.kasten(x, 1.7, z, w + 0.12, 0.14, t + 0.12, '#5d3c26', 'holz');
  stumpf(b, x, 1.76, z, w + 0.6, t + 0.6, 0.2, t * 0.4, 1.3, '#a8854a', 'fell'); b.kasten(x, 0.7, z + t / 2 + 0.03, 0.6, 1.3, 0.06, '#6e4427', 'holz'); b.kasten(x + w / 2 + 0.03, 0.95, z, 0.06, 0.5, 0.5, '#57788a', 'fensterlicht');
}

export const NEUBAU: Record<Extract<Art, 'steinbruch' | 'kakaogarten' | 'schokohaus' | 'dampfwerk' | 'oelpumpe' | 'raffinerie' | 'windrad' | 'solarpark' | 'sportpark' | 'wachturm'>, (b: Bauer, e: Epoche) => void> = {
  wachturm,
  /** Abgestufte Felswand, Kran, behauene Blöcke. */
  steinbruch(b, e) {
    platz(b, 2, 2, '#a89c86', 'sand');
    const fels = ['#a39a89', '#8f8676', '#b0a694'];
    for (const [x, y, z, w, h, t, i] of [[-1.2, 0.9, -2, 3, 2, 1.7, 0], [-1.9, 2.1, -2.2, 1.8, 1.6, 1.2, 1], [0.6, 0.65, -2.2, 1.6, 1.4, 1.2, 2], [-2.3, 0.6, -0.6, 1, 1.2, 1.5, 1], [-0.2, 1.7, -2.5, 1.4, 1.3, 0.7, 2]] as const) { b.kasten(x, y, z, w, h, t, fels[i]!, 'stein', 0.05 * i); b.kasten(x + 0.1, y + h / 2 + 0.05, z, w * 0.9, 0.12, t * 0.9, '#7f9a4c', 'gras', 0.05 * i); for (let k = 0; k < 3; k++) b.kasten(x - w * 0.3 + k * w * 0.28, y - 0.1, z + t / 2 + 0.02, 0.05, h * 0.7, 0.05, ton(fels[i]!, 0.6), 'stein'); }
    for (const [x, z, g, d] of [[0.2, -0.5, 0.75, 0.2], [1.1, -0.2, 0.6, 0.6], [0.5, 0.4, 0.5, 1.1], [-1, 0.5, 0.62, 0.35]] as const) b.kasten(x, g * 0.4, z, g * 1.3, g * 0.8, g, '#cfc6b2', 'platten', d);
    stapel(b, 1.7, 1.9, '#cfc6b2', 'platten');
    if (e < 2) { strich(b, [2.1, 0, -1.2], [2.1, 3.2, -1.2], 0.1, '#7a5234', 'holz', 6); strich(b, [2.4, 2.6, -1.4], [0.5, 3.9, -0.6], 0.08, '#7a5234', 'holz', 6); strich(b, [0.5, 3.85, -0.6], [0.5, 1.7, -0.6], 0.02, '#d8c8a0', 'stoff', 3); b.kasten(0.5, 1.4, -0.6, 0.7, 0.5, 0.5, '#cfc6b2', 'platten', 0.4); b.rolle(0.5, 0.5, 0.12, '#8a5a34', 'holz', [2.1, 0.9, -1], [H, 0, 0], 12); }
    else if (e < 4) { b.kasten(1.3, 0.55, 0.3, 1.1, 0.7, 1.4, '#e2a03b', 'lack', 0.5); b.kasten(1.2, 1.15, 0.15, 0.7, 0.6, 0.7, '#e2a03b', 'lack', 0.5); strich(b, [0.9, 1, 0], [0.1, 2.2, -0.9], 0.09, '#e2a03b', 'lack', 6); strich(b, [0.1, 2.2, -0.9], [-0.5, 1.1, -1], 0.08, '#e2a03b', 'lack', 6); b.kasten(-0.5, 0.95, -1, 0.5, 0.4, 0.4, EISEN, 'lack', 0.5); for (const s of [-0.5, 0.5]) b.kasten(1.3 + s, 0.22, 0.3 - s * 0.5, 0.3, 0.44, 1.6, '#22262a', 'lack', 0.5); }
    else { b.rolle(0.7, 0.9, 0.5, '#f4f6f5', 'lack', [1.3, 0.5, 0.2], [0, 0, 0], 16); kugel(b, 0.5, '#7fd0e0', 'glas', 1.3, 0.9, 0.2); strich(b, [1.3, 1, 0], [-0.6, 1.2, -1.2], 0.05, '#ff9d5a', 'leuchte', 6); }
    huette(b, e, -1.5, 1.7, 1.7, 1.3); leute(b, e, 0.1, 1.3, 0, 2.4); leute(b, e, -0.5, -0.4, 2, 3.4);
  },
  kakaogarten(b, e) {
    platz(b, 3, 2, '#7a5236', 'sand');
    const pflanze = (x: number, z: number, g: number) => { b.rolle(0.05 * g, 0.07 * g, 1.1 * g, '#6b4a30', 'rinde', [x, 0.55 * g, z], [0, 0, 0], 5); for (let i = 0; i < 7; i++) { const w = i * 0.9; strich(b, [x, 1.05 * g, z], [x + Math.cos(w) * 0.6 * g, (1.35 - (i % 3) * 0.16) * g, z + Math.sin(w) * 0.6 * g], 0.15 * g, i % 2 ? '#4a7a2f' : '#5f8f38', 'laub', 4, 0.03); } for (let i = 0; i < 4; i++) kugel(b, 0.11 * g, ['#c9702f', '#a8402a', '#d99a35'][i % 3]!, 'lack', x + Math.cos(i * 1.6) * 0.14 * g, (0.5 + i * 0.16) * g, z + Math.sin(i * 1.6) * 0.14 * g, [0.8, 1.5, 0.8], 6); };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if (!(i > 2 && j === 0)) pflanze(-3.8 + i * 1.65 + (j % 2) * 0.3, -2 + j * 1.75, 0.9 + ((i * 3 + j) % 3) * 0.12);
    if (e < 4) huette(b, e, 3, -1.7, 2.2, 1.8); else { kuppel(b, 1.4, '#7fd0e0', 'glas', 3, 0.1, -1.6, 0.9); reif(b, 1.42, 0.08, '#f4f6f5', 'lack', 3, 0.15, -1.6); }
    for (const [x, z] of [[3.7, 1.9], [3, 2.2], [3.5, 1.2]] as const) { b.rolle(0.32, 0.24, 0.35, '#b98b57', 'stoff', [x, 0.24, z], [0, 0, 0], 9); kugel(b, 0.28, '#8a4a2a', 'lack', x, 0.4, z, [1, 0.5, 1], 8); }
    leute(b, e, 1.9, 1, 1, -0.6); leute(b, e, -1.4, 0.7, 0, 1.2);
  },
  /** Die Küche riecht man schon am Schild: eine angebissene Tafel. */
  schokohaus(b, e) {
    platz(b, 2, 2, e < 3 ? '#cbb992' : '#c9ccca', 'platten');
    const h = block(b, e, { x: -0.3, z: -0.6, w: 4.4, t: 3.4, stock: 2, f: e === 1 ? '#e9c9b4' : e === 2 ? '#8a4a38' : undefined, dachfarbe: '#6b3a26' });
    if (e < 4) tuer(b, -0.3, 1.12, '#5a2f1e');
    b.kasten(0.95, 2.1, 1.25, 1.3, 0.95, 0.12, '#5a3220', 'lack'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (i !== 2 || j) b.kasten(0.55 + i * 0.4, 1.88 + j * 0.42, 1.34, 0.34, 0.35, 0.1, '#7a4630', 'lack');
    if (e === 2) schlot(b, 1.95, -1.8, 6.6); if (e < 2) { b.rolle(0.5, 0.42, 0.6, '#b8743a', 'lack', [1.9, 0.5, 1.6], [0, 0, 0], 14); b.rolle(0.44, 0.44, 0.05, '#4a2616', 'lack', [1.9, 0.8, 1.6], [0, 0, 0], 14); strich(b, [1.9, 0.8, 1.6], [2.2, 1.6, 1.4], 0.03, '#e8d2a0'); } else { for (const x of [1.6, 2.3]) { b.rolle(0.4, 0.4, 1.5, '#c9d0d2', 'lack', [x, 0.85, 1.5], [0, 0, 0], 14); kuppel(b, 0.4, '#8a4a2a', 'lack', x, 1.6, 1.5, 0.7, 12); } strich(b, [1.6, 1.8, 1.5], [1.6, h * 0.5, 0.6], 0.07, '#b8743a', 'lack', 6); }
    for (const x of [-2.1, -1.55]) { b.kasten(x, 0.36, 2, 0.48, 0.5, 0.48, '#c79a62', 'holz', x); b.kasten(x, 0.63, 2, 0.36, 0.06, 0.36, '#5a3220', 'lack', x); } leute(b, e, 0.7, 2.1, 1, 0.3); leute(b, e, 0, 2.3, 3, 1.4);
  },
  /** Kohlekraftwerk: Kesselhaus, Kohlenhaufen, zwei dicke Schlote, Strommast. */
  dampfwerk(b, e) {
    platz(b, 3, 2, '#8d877c', 'pflaster');
    const modern = e > 2;
    block(b, 2, { x: -1.3, z: -0.8, w: 5, t: 3.2, stock: 2, f: modern ? '#9fa8ac' : '#a5553d', dach: false });
    for (let i = 0; i < 4; i++) stumpf(b, -3.1 + i * 1.22, 3.9, -0.8, 1.2, 3.4, 0.15, 3.4, 0.9, '#5a6468', 'schiefer');
    for (const x of [2.1, 3.6]) { schlot(b, x, -1.7, 8.4, 0.62, modern ? '#d9dcdc' : '#8f4636'); if (modern) for (const y of [7.6, 6.4]) b.rolle(0.5, 0.52, 0.5, '#c9402e', 'lack', [x, y, -1.7], [0, 0, 0], 14); }
    b.rein(new THREE.ConeGeometry(1.35, 1.1, 9), '#22201f', 'stein', [2.7, 0.55, 1.2]); b.rein(new THREE.ConeGeometry(0.9, 0.7, 8), '#2b2826', 'stein', [3.7, 0.35, 1.9]);
    strich(b, [2.3, 0.7, 0.9], [0.9, 2.6, -0.1], 0.18, '#6e5a44', 'holz', 4);
    b.rolle(0.55, 0.55, 2.2, '#c9b48a', 'lack', [-2.6, 0.9, 1.5], [0, 0, H], 16); for (const x of [-3.4, -2.6, -1.8]) reif(b, 0.57, 0.05, EISEN, 'lack', x, 0.9, 1.5, [0, H, 0]);
    strommast(b, 0.4, 1.9, 4.6); leute(b, e, 1.5, 2.1, 2, 1.8); leute(b, e, -0.7, 2, 0, 0.4);
  },
  /** Nickende Pumpe, Tank und Rohre. Der Balken selbst ist ein eigenes Netz. */
  oelpumpe(b, e) {
    platz(b, 2, 2, '#c2ad7e', 'sand'); b.kasten(-0.5, 0.2, 0, 3.4, 0.3, 1.5, '#b9bdbb', 'platten');
    for (const s of [-0.35, 0.35]) { strich(b, [-0.9, 0.3, s], [-0.4, 2.5, s * 0.4], 0.08, '#c2452f', 'lack', 6); strich(b, [0.1, 0.3, s], [-0.4, 2.5, s * 0.4], 0.08, '#c2452f', 'lack', 6); }
    b.kasten(0.9, 0.75, 0, 0.9, 0.8, 0.9, e === 4 ? '#f4f6f5' : '#3f6f5f', 'lack'); b.rolle(0.35, 0.35, 0.2, EISEN, 'lack', [0.9, 0.9, 0.55], [H, 0, 0], 14); b.rolle(0.1, 0.14, 0.9, EISEN, 'lack', [-1.95, 0.6, 0], [0, 0, 0], 8);
    b.rolle(0.85, 0.85, 1.5, '#e6e8e6', 'lack', [1.7, 0.85, -1.7], [0, 0, 0], 20); kuppel(b, 0.85, '#d5d9d8', 'lack', 1.7, 1.6, -1.7, 0.3, 18); b.rolle(0.87, 0.87, 0.16, e === 4 ? LICHT : '#c2452f', e === 4 ? 'leuchte' : 'lack', [1.7, 1.2, -1.7], [0, 0, 0], 20);
    strich(b, [-1.95, 0.5, 0], [-1.95, 0.5, -1.7], 0.09, '#8d979c', 'lack', 7); strich(b, [-1.95, 0.5, -1.7], [1, 0.5, -1.7], 0.09, '#8d979c', 'lack', 7); for (const [x, z] of [[-1.9, 1.9], [-1.4, 2], [-1.65, 1.6]] as const) { b.rolle(0.22, 0.22, 0.6, '#2f5f8a', 'lack', [x, 0.35, z], [0, 0, 0], 12); reif(b, 0.225, 0.02, WEISS, 'lack', x, 0.45, z); }
    huette(b, 3, 1.6, 1.7, 1.5, 1.2); leute(b, 3, -0.3, 1.7, 0, 2.6);
  },
  raffinerie(b, e) {
    platz(b, 3, 2, '#b4b8b6', 'platten'); const f = e === 4 ? '#f4f6f5' : '#d5dbdc';
    for (const [x, h, r] of [[-3.4, 7.2, 0.45], [-2.3, 5.6, 0.55], [-1.2, 8.4, 0.38]] as const) { b.rolle(r, r, h, f, 'lack', [x, h / 2, -1.5], [0, 0, 0], 16); kuppel(b, r, f, 'lack', x, h, -1.5, 0.7, 14); for (let y = 1.6; y < h; y += 1.5) { reif(b, r + 0.24, 0.04, '#e2a03b', 'lack', x, y, -1.5); b.rolle(r + 0.26, r + 0.26, 0.04, '#8d979c', 'glatt', [x, y - 0.25, -1.5], [0, 0, 0], 16); } b.rolle(r * 1.02, r * 1.02, 0.3, e === 4 ? LICHT : '#c2452f', e === 4 ? 'leuchte' : 'lack', [x, h * 0.86, -1.5], [0, 0, 0], 16); }
    for (let i = 0; i < 4; i++) { strich(b, [-4, 1.1 + i * 0.35, -0.6 + i * 0.12], [1.2, 1.1 + i * 0.35, -0.6 + i * 0.12], 0.07, ['#8d979c', '#c9b48a', '#4f8a9a', '#8d979c'][i]!, 'lack', 7); } for (const x of [-3.6, -1.8, 0]) b.kasten(x, 1.1, -0.45, 0.1, 2.2, 0.6, '#6b757a', 'glatt');
    for (const [x, z] of [[2.1, -1.4], [3.7, -1.4], [2.9, 0]] as const) { b.rolle(0.72, 0.72, 1.7, '#eef0ee', 'lack', [x, 0.95, z], [0, 0, 0], 20); kuppel(b, 0.72, '#dfe3e2', 'lack', x, 1.8, z, 0.28, 18); for (let i = 0; i < 7; i++) b.kasten(x + Math.cos(i * 0.35 + 0.2) * 0.76, 0.3 + i * 0.24, z + Math.sin(i * 0.35 + 0.2) * 0.76, 0.26, 0.05, 0.26, '#8d979c', 'glatt', i * 0.35); }
    kugel(b, 0.9, '#eef0ee', 'lack', -2.6, 1.35, 1.2, [1, 1, 1], 20); for (let i = 0; i < 5; i++) strich(b, [-2.6 + Math.cos(i * 1.257) * 0.8, 0, 1.2 + Math.sin(i * 1.257) * 0.8], [-2.6 + Math.cos(i * 1.257) * 0.75, 1.2, 1.2 + Math.sin(i * 1.257) * 0.75], 0.05, '#8d979c', 'lack', 5);
    block(b, 3, { x: 0.2, z: 1.5, w: 2.2, t: 1.6, stock: 1 }); for (let i = 0; i < 6; i++) b.kasten(2.6 + (i % 3) * 0.55, 0.3 + Math.floor(i / 3) * 0.44, 2, 0.5, 0.42, 0.6, ['#e2453c', '#f2c83c', '#2f8f7e', '#e0608a', '#5f8fe0', '#e2a03b'][i]!, 'lack'); leute(b, 3, 1.8, 2.1, 2, 0.8); leute(b, 3, -1.2, 1.9, 0, 5);
  },
  windrad(b, e) { b.rolle(0.55, 0.65, 0.16, '#b9bdbb', 'platten', [0, 0.06, 0], [0, 0, 0], 16); b.rolle(0.15, 0.32, 10.4, e === 4 ? '#ffffff' : '#f2f4f3', 'lack', [0, 5.2, 0], [0, 0, 0], 14); b.kapsel(0.32, 0.85, '#f2f4f3', 'lack', [0, 10.5, -0.1], [H, 0, 0], [1, 1, 0.95]); if (e === 4) reif(b, 0.34, 0.04, LICHT, 'leuchte', 0, 3, 0); b.kasten(0.3, 0.6, 0.25, 0.08, 0.7, 0.36, '#8d979c', 'glatt'); for (let i = 0; i < 5; i++) kugel(b, 0.09, ['#fbf6ea', '#e2503c', '#f2c83c'][i % 3]!, 'laub', Math.cos(i * 2.2) * 0.95, 0.2, Math.sin(i * 2.2) * 0.95, [1, 1, 1], 5); },
  solarpark(b, e) {
    platz(b, 3, 2, '#7fa04c', 'gras');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const [x, z] = [-3.3 + i * 1.62, -1.9 + j * 1.9]; if (i === 4 && j === 2) continue; b.kasten(x, 0.75, z, 1.5, 0.06, 1.15, e === 4 ? '#2f4f9f' : '#1f3566', 'lack', 0, 0.55); for (let k = 0; k < 3; k++) b.kasten(x - 0.5 + k * 0.5, 0.79, z, 0.025, 0.03, 1.1, '#9fb8d8', 'lack', 0, 0.55); b.kasten(x, 0.785, z, 1.46, 0.03, 0.025, '#9fb8d8', 'lack', 0, 0.55); b.kasten(x, 0.75, z, 1.58, 0.045, 1.22, '#d5dbdc', 'lack', 0, 0.55); for (const s of [-0.6, 0.6]) b.kasten(x + s, 0.35, z - 0.2, 0.07, 0.8, 0.07, '#8d979c', 'glatt'); }
    b.kasten(3.5, 0.75, 2, 1, 1.4, 0.8, '#d5dbdc', 'glatt'); b.kasten(3.5, 0.9, 2.42, 0.5, 0.6, 0.04, '#e2a03b', 'lack'); for (const [x, z] of [[-4.1, 0.9], [2.4, 2.4], [4, -0.9]] as const) dazu(b, x, 0.02, z, 0.9, schaefchen, 'fell', x);
  },
  sportpark(b, e) {
    platz(b, 3, 3, '#b5553a', 'glatt'); b.kasten(0, 0.1, 0.5, 7.4, 0.06, 5.2, '#5f9a3c', 'gras'); for (let i = 0; i < 6; i++) if (i % 2) b.kasten(-3.1 + i * 1.24, 0.135, 0.5, 1.24, 0.02, 5.2, '#6fab45', 'gras');
    const linie = (x: number, z: number, w: number, t: number) => b.kasten(x, 0.155, z, w, 0.02, t, '#ffffff', 'glatt');
    for (const z of [-1.95, 2.95]) linie(0, z, 6.9, 0.07); for (const x of [-3.45, 0, 3.45]) linie(x, 0.5, 0.07, 4.9); reif(b, 0.8, 0.035, '#ffffff', 'glatt', 0, 0.15, 0.5); for (const s of [-1, 1]) { linie(s * 2.65, 0.5, 0.06, 2.4); for (const z of [-0.7, 1.7]) linie(s * 3.05, z, 0.8, 0.06); for (const z of [-0.2, 1.2]) b.rolle(0.045, 0.045, 0.85, '#ffffff', 'lack', [s * 3.5, 0.55, z], [0, 0, 0], 6); b.kasten(s * 3.5, 0.97, 0.5, 0.08, 0.08, 1.48, '#ffffff', 'lack'); flaeche(b, (u, v) => [s * (3.5 + 0.45 * v), 0.95 - v * 0.8, -0.2 + u * 1.4], 7, 4, (i, j) => ((i + j) % 2 ? '#e8eef0' : ''), 'stoff'); }
    for (const z of [-2.35, 3.35]) linie(0, z, 7.8, 0.05);
    // Tribüne mit Zuschauern unter einem geschwungenen Dach
    for (let i = 0; i < 4; i++) { b.kasten(0, 0.3 + i * 0.32, -2.9 - i * 0.4, 7.2, 0.6 + i * 0.64, 0.42, '#c9ccca', 'platten'); for (let k = 0; k < 14; k++) { const x = -3.3 + k * 0.51; b.kasten(x, 0.68 + i * 0.64, -2.86 - i * 0.4, 0.34, 0.14, 0.3, ['#2f7fa5', '#f2f4f3'][(k + i) % 2]!, 'lack'); if ((k * 7 + i * 5) % 5 < 3) { b.kasten(x, 0.92 + i * 0.64, -2.9 - i * 0.4, 0.22, 0.34, 0.18, ['#e2453c', '#f2c83c', '#2f8f7e', '#e0608a', '#f4f6f6'][(k * 3 + i) % 5]!, 'stoff'); kugel(b, 0.1, ['#efbf9a', '#c98f68', '#8d5a3c'][(k + i) % 3]!, 'glatt', x, 1.18 + i * 0.64, -2.9 - i * 0.4, [1, 1, 1], 6); } } }
    flaeche(b, (u, v) => [-3.9 + u * 7.8, 4.1 + Math.sin(u * Math.PI) * 0.7 - v * 0.35, -4.4 + v * 2], 16, 3, (i) => (e === 4 ? '#7fd0e0' : i % 4 === 0 ? '#2f7fa5' : '#f6f8f8'), 'lack'); for (const x of [-3.6, -1.2, 1.2, 3.6]) strich(b, [x, 0, -4.35], [x, 4.4, -4.3], 0.09, '#8d979c', 'lack', 7);
    for (const [x, z] of [[-4, -2], [4, -2], [-4, 3.9], [4, 3.9]] as const) { b.rolle(0.06, 0.1, 5, '#8d979c', 'lack', [x, 2.5, z], [0, 0, 0], 7); b.kasten(x, 5.05, z, 0.9, 0.5, 0.14, '#fff6d8', 'leuchte', x > 0 ? -0.6 : 0.6, 0.3); }
    for (const [x, z, d, w] of [[-1.6, 0.2, 1, 0], [-0.5, 1.4, 2.4, 2], [1.4, -0.4, 4.6, 0], [2.2, 1.3, 5, 3], [-2.9, 0.6, 1.5, 2]] as const) leute(b, 3, x, z, w, d, 0.14, 0.62); kugel(b, 0.1, '#ffffff', 'lack', -0.75, 0.25, 0.8, [1, 1, 1], 8);
  },
};
function schaefchen(b: Bauer) { b.kugel(0.32, '#f3efe4', 'fell', [0, 0.46, 0], [1.25, 0.9, 0.9]); b.kugel(0.14, '#3b342e', 'fell', [0.45, 0.56, 0], [1.2, 1, 0.8]); for (const [x, z] of [[-0.2, 0.13], [0.2, 0.13], [-0.2, -0.13], [0.2, -0.13]] as const) b.rolle(0.035, 0.035, 0.3, '#3b342e', 'glatt', [x, 0.15, z], [0, 0, 0], 5); }
export function strommast(b: Bauer, x: number, z: number, h: number) { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) strich(b, [x + u * 0.4, 0, z + v * 0.4], [x + u * 0.1, h, z + v * 0.1], 0.045, '#7f888c', 'lack', 4); for (let i = 0; i < 4; i++) { const [y0, y1] = [(h * i) / 4, (h * (i + 1)) / 4]; const w = (y: number) => 0.4 - (0.3 * y) / h; for (const v of [-1, 1]) { strich(b, [x - w(y0), y0, z + v * w(y0)], [x + w(y1), y1, z + v * w(y1)], 0.025, '#7f888c', 'lack', 3); strich(b, [x + v * w(y0), y0, z - w(y0)], [x + v * w(y1), y1, z + w(y1)], 0.025, '#7f888c', 'lack', 3); } } for (const [y, w] of [[h * 0.82, 1.1], [h * 0.98, 0.8]] as const) { b.kasten(x, y, z, w * 2, 0.07, 0.07, '#7f888c', 'lack'); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.rolle(0.06, 0.06, 0.05, '#8a5a3a', 'lack', [x + s * w * 0.95, y - 0.1 - k * 0.09, z], [0, 0, 0], 7); } }

// --- Wunderwerke: 0 ist das Fundament, 3 ist fertig ---
function schloss(b: Bauer, stufe: number) {
  const [putz, dach] = ['#f3dfae', '#4f7f86'];
  platz(b, 4, 3, '#d8ccb0', 'platten'); b.kasten(0, 0.3, -2, 11, 0.6, 4.2, '#c9bd9f', 'platten');
  if (stufe < 1) { for (const [x, z, w, t] of [[0, -3.9, 10.4, 0.3], [0, -0.1, 10.4, 0.3], [-5.1, -2, 0.3, 3.8], [5.1, -2, 0.3, 3.8], [-1.8, -2, 0.3, 3.8], [1.8, -2, 0.3, 3.8]] as const) b.kasten(x, 0.9, z, w, 0.7, t, '#b9ae98', 'stein'); geruest(b, 11.2, 4.6, 3); stapel(b, -3, 2.6, '#cfc6b2', 'platten'); stapel(b, 2.6, 3, '#b5553a', 'ziegel'); leute(b, 1, -1, 2, 0, 1); leute(b, 1, 0.6, 2.4, 2, 4); return; }
  const wand = (x: number, z: number, w: number, t: number, s: number, f = putz) => {
    const h = 1.95; const y0 = 0.6;
    b.kasten(x, y0 + (h * s) / 2, z, w, h * s, t, f, 'putz'); for (let i = 0; i <= s; i++) b.kasten(x, y0 + h * i, z, w + (i === s ? 0.36 : 0.14), i === s ? 0.26 : 0.12, t + (i === s ? 0.36 : 0.14), WEISS, 'glatt');
    const n = Math.max(1, Math.round(w / 1.05)); for (let i = 0; i < s; i++) { for (let k = 0; k < n; k++) { const u = x + (k - (n - 1) / 2) * (w / n); fenster(b, u, y0 + h * i + h * 0.53, z + t / 2 + 0.02, 'z', 0.46, h * 0.58, WEISS, true); if (i === s - 1) b.kasten(u, y0 + h * i + h * 0.93, z + t / 2 + 0.06, 0.62, 0.1, 0.12, GOLD, 'lack'); } const m = Math.max(1, Math.round(t / 1.2)); for (let k = 0; k < m; k++) fenster(b, x + w / 2 + 0.02, y0 + h * i + h * 0.53, z + (k - (m - 1) / 2) * (t / m), 'x', 0.46, h * 0.58, WEISS, true); }
    for (let k = 0; k <= n; k += Math.max(1, Math.floor(n / 3))) b.kasten(x - w / 2 + (w * k) / n, y0 + (h * s) / 2, z + t / 2 + 0.05, 0.16, h * s, 0.14, WEISS, 'glatt');
    return y0 + h * s;
  };
  const hs = wand(0, -2, 3.6, 3.6, stufe > 1 ? 3 : 2);
  for (const s of [-1, 1]) wand(s * 3.4, -2.2, 3.4, 3, stufe > 1 ? 2 : 1);
  // Freitreppe und Portal
  for (let i = 0; i < 4; i++) b.kasten(0, 0.12 + i * 0.13, 0.95 - i * 0.24, 3 - i * 0.24, 0.26, 0.5, '#e6dcc4', 'platten'); for (const x of [-1.2, -0.45, 0.45, 1.2]) { b.rolle(0.13, 0.15, 1.9, WEISS, 'glatt', [x, 1.55, 0.15], [0, 0, 0], 12); b.kasten(x, 2.55, 0.15, 0.36, 0.12, 0.36, GOLD, 'lack'); } b.kasten(0, 2.68, 0.1, 3, 0.18, 0.75, WEISS, 'glatt'); b.kasten(0, 1.4, -0.16, 0.8, 1.6, 0.1, '#7a2f34', 'holz');
  if (stufe < 2) { geruest(b, 11.2, 4.6, 5.6); stapel(b, -3.4, 2.8, '#b5553a', 'ziegel'); stapel(b, 3, 3, '#cfc6b2', 'platten'); leute(b, 1, 1.6, 2.4, 0, 1); leute(b, 1, -1.8, 2, 2, 4); return; }
  for (const s of [-1, 1]) { mansarde(b, s * 3.4, 4.6, -2.2, 3.4, 3, 1.9, dach, 'schiefer'); for (const d of [-0.9, 0.9]) { b.kasten(s * 3.4 + d, 5.15, -0.85, 0.6, 0.7, 0.5, WEISS, 'glatt'); b.kasten(s * 3.4 + d, 5.15, -0.58, 0.34, 0.46, 0.05, '#ffd98a', 'fensterlicht'); b.kasten(s * 3.4 + d, 5.58, -0.83, 0.76, 0.12, 0.6, GOLD, 'lack'); } }
  mansarde(b, 0, hs, -2, 3.6, 3.6, 1.6, dach, 'schiefer');
  if (stufe < 3) { geruest(b, 4.6, 4.9, 9); stapel(b, -3.4, 2.8, '#cfc6b2', 'platten'); leute(b, 1, 2, 2.4, 0, 1); leute(b, 1, -2, 2.6, 2, 4); return; }
  // Turm mit Uhr, Laterne und goldener Kuppel
  b.rolle(1.05, 1.15, 2, putz, 'putz', [0, hs + 2, -2], [0, 0, 0], 16); for (let i = 0; i < 8; i++) { const w = (i * Math.PI) / 4; b.rolle(0.09, 0.09, 1.9, WEISS, 'glatt', [Math.cos(w) * 1.14, hs + 2, -2 + Math.sin(w) * 1.14], [0, 0, 0], 8); } b.rolle(1.3, 1.25, 0.2, WEISS, 'glatt', [0, hs + 3.05, -2], [0, 0, 0], 20); b.rolle(0.55, 0.55, 0.08, '#f6efdc', 'glatt', [0, hs + 2.2, -0.86], [H, 0, 0], 20); b.kasten(0, hs + 2.34, -0.8, 0.05, 0.32, 0.03, '#22262a', 'glatt'); b.kasten(0.1, hs + 2.2, -0.8, 0.22, 0.05, 0.03, '#22262a', 'glatt'); reif(b, 0.56, 0.05, GOLD, 'lack', 0, hs + 2.2, -0.84, [0, 0, 0]);
  kuppel(b, 1.2, GOLD, 'lack', 0, hs + 3.15, -2, 1.05, 22); for (let i = 0; i < 6; i++) b.rolle(0.05, 0.05, 0.8, WEISS, 'glatt', [Math.cos(i * 1.047) * 0.3, hs + 4.7, -2 + Math.sin(i * 1.047) * 0.3], [0, 0, 0], 6); kuppel(b, 0.42, GOLD, 'lack', 0, hs + 5.05, -2, 1, 14); strich(b, [0, hs + 5.4, -2], [0, hs + 7, -2], 0.04, GOLD, 'lack', 5); flaeche(b, (u, v) => [0.03 + u * 1.1, hs + 6.4 + v * 0.55 + Math.sin(u * 6) * 0.06, -2 + Math.sin(u * 6) * 0.1], 8, 2, () => '#c9402e', 'stoff');
  for (const x of [-4.9, -1.95, 1.95, 4.9]) { b.rolle(0.05, 0.07, 0.6, GOLD, 'lack', [x, 6.6, -2.2], [0, 0, 0], 6); kugel(b, 0.14, GOLD, 'lack', x, 6.95, -2.2, [1, 1, 1], 9); }
  // Schlossgarten: Rasen, Buchs, Rosen, Springbrunnen
  for (const s of [-1, 1]) { b.kasten(s * 3.6, 0.1, 2.6, 3.8, 0.1, 3, '#6f9c3f', 'gras'); hecke(b, s * 3.6, 1.15, 3.8, 0.28); hecke(b, s * 3.6, 4.05, 3.8, 0.28); hecke(b, s * 5.4, 2.6, 0.28, 2.8); for (const [x, z] of [[2.1, 1.5], [2.1, 3.7], [5.1, 1.5], [5.1, 3.7]] as const) { b.rein(new THREE.ConeGeometry(0.34, 1.5, 9), '#4a7a35', 'laub', [s * x, 0.9, z]); } for (let i = 0; i < 20; i++) kugel(b, 0.1, ['#e0608a', '#c9402e', '#fbf6ea', '#e2ad3b'][i % 4]!, 'laub', s * 3.6 + Math.cos(i * 0.314) * 0.95, 0.24, 2.6 + Math.sin(i * 0.314) * 0.75, [1, 1, 1], 5); kugel(b, 0.4, '#5b8a3a', 'laub', s * 3.6, 0.35, 2.6, [1, 1, 1], 9); }
  b.rolle(1.15, 1.25, 0.4, '#e6dcc4', 'platten', [0, 0.22, 2.8], [0, 0, 0], 24); b.rolle(1, 1, 0.06, '#7fc0d4', 'glas', [0, 0.42, 2.8], [0, 0, 0], 24); b.rolle(0.12, 0.2, 0.9, '#e6dcc4', 'stein', [0, 0.8, 2.8], [0, 0, 0], 10); b.rolle(0.5, 0.2, 0.18, '#e6dcc4', 'stein', [0, 1.28, 2.8], [0, 0, 0], 16); kugel(b, 0.17, GOLD, 'lack', 0, 1.52, 2.8); leute(b, 1, 1.4, 1.7, 1, 0.6); leute(b, 1, 1.85, 1.75, 0, 0.3); leute(b, 1, -1.5, 3.6, 3, 2);
}
/** Das Rad selbst dreht sich in der Szene, `rad3d`. Hier stehen Bock, Bahnhof und Buden. */
function riesenrad(b: Bauer, stufe: number) {
  platz(b, 4, 2, '#c9bfa6', 'platten'); b.kasten(0, 0.35, -0.6, 7, 0.6, 2.6, '#9a4f3a', 'ziegel'); b.kasten(0, 0.68, -0.6, 7.2, 0.1, 2.8, '#d8ccb0', 'platten');
  const f = '#2f5f6a';
  if (stufe > 0) { const h = 8.4; for (const z of [-1.7, 0.5]) for (const s of [-1, 1]) { strich(b, [s * 3, 0.6, z], [s * 0.12, h, z * 0.45 - 0.33], 0.16, f, 'lack', 8, 0.1); strich(b, [s * 1.95, 3.3, z * 0.79 - 0.1], [-s * 1, 5.9, z * 0.6 - 0.2], 0.05, f, 'lack', 5); } for (const z of [-1.55, 0.33]) b.kasten(0, 3.3, z * 0.8 - 0.1, 3.9, 0.12, 0.12, f, 'lack'); b.rolle(0.34, 0.34, 1.7, GOLD, 'lack', [0, h, -0.6], [H, 0, 0], 16); }
  if (stufe < 3) { geruest(b, 7.4, 3.6, 4 + stufe * 2.2, true); stapel(b, -4.6, 1.8, '#8d979c', 'lack'); stapel(b, 4.4, 2, '#b5553a', 'ziegel'); leute(b, 2, 3, 2.2, 0, 1); leute(b, 2, -2.6, 2.2, 2, 4); return; }
  for (const [x, c] of [[-4.7, '#c9402e'], [4.7, '#2f7fa5']] as const) { b.kasten(x, 0.75, 1.3, 1.7, 1.4, 1.3, WEISS, 'glatt'); b.kasten(x, 0.95, 1.97, 1.3, 0.6, 0.06, '#ffd98a', 'fensterlicht'); for (let i = 0; i < 6; i++) b.kasten(x - 0.85 + i * 0.34, 1.62, 1.55, 0.34, 0.08, 1.9, i % 2 ? '#fbf6ea' : c, 'stoff', 0, 0.22); stumpf(b, x, 1.5, 1.1, 2, 1.5, 0.2, 0.2, 0.9, c, 'stoff'); kugel(b, 0.13, GOLD, 'lack', x, 2.45, 1.1); }
  for (let i = 0; i < 5; i++) b.kasten(0, 0.1 + i * 0.13, 1.75 - i * 0.24, 2.2, 0.22, 0.4, '#d8ccb0', 'platten'); for (const s of [-1, 1]) { b.rolle(0.05, 0.08, 2.7, EISEN, 'lack', [s * 2.4, 1.35, 2.3], [0, 0, 0], 7); kugel(b, 0.2, '#ffe2a0', 'leuchte', s * 2.4, 2.8, 2.3, [1, 1.1, 1], 9); } for (let i = 0; i < 13; i++) kugel(b, 0.08, i % 2 ? '#ffe2a0' : '#ff9d5a', 'leuchte', -2.4 + i * 0.4, 2.55 - Math.sin((i / 12) * Math.PI) * 0.4, 2.3, [1, 1, 1], 5);
  leute(b, 2, -1.4, 2.4, 1, 3.4); leute(b, 2, -0.9, 2.5, 3, 3.1); leute(b, 2, 1.2, 2.3, 0, 2.6); leute(b, 2, 3.3, 2.2, 1, 1.4);
}
export const RAD_NABE: [number, number, number] = [0, 8.4, -0.6];
/** Zwei Reifen aus Fachwerk, 24 Speichen, Lichterkette. Die Gondeln hängen einzeln daran, damit sie gerade bleiben. */
export function rad3d(b: Bauer) {
  const [r, f] = [6.9, '#f4ecd9'];
  for (const z of [-0.55, 0.55]) { b.rein(new THREE.TorusGeometry(r, 0.1, 6, 60), f, 'lack', [0, 0, z]); b.rein(new THREE.TorusGeometry(r * 0.72, 0.05, 5, 48), '#c9402e', 'lack', [0, 0, z]); for (let i = 0; i < 24; i++) { const w = (i * Math.PI) / 12; strich(b, [Math.cos(w) * 0.4, Math.sin(w) * 0.4, z * 1.2], [Math.cos(w) * r, Math.sin(w) * r, z], 0.03, '#e6dcc4', 'lack', 4); const v = w + Math.PI / 24; if (i % 2) strich(b, [Math.cos(w) * r * 0.72, Math.sin(w) * r * 0.72, z], [Math.cos(v) * r, Math.sin(v) * r, z], 0.025, '#e6dcc4', 'lack', 3); } }
  for (let i = 0; i < 24; i++) { const w = (i * Math.PI) / 12; strich(b, [Math.cos(w) * r, Math.sin(w) * r, -0.55], [Math.cos(w) * r, Math.sin(w) * r, 0.55], 0.05, f, 'lack', 5); }
  for (let i = 0; i < 48; i++) { const w = (i * Math.PI) / 24; kugel(b, 0.09, i % 2 ? '#ffe2a0' : '#ffb45a', 'leuchte', Math.cos(w) * (r + 0.02), Math.sin(w) * (r + 0.02), 0.68, [1, 1, 1], 5); }
  b.rolle(0.5, 0.5, 1.5, GOLD, 'lack', [0, 0, 0], [H, 0, 0], 18); for (let i = 0; i < 12; i++) strich(b, [0, 0, 0.72], [Math.cos(i * 0.5236) * 0.9, Math.sin(i * 0.5236) * 0.9, 0.66], 0.05, GOLD, 'lack', 4, 0.02);
}
export const RAD_R = 6.9;
export function gondel(b: Bauer) { b.kasten(0, -0.98, 0, 0.92, 0.7, 0.86, '#c9402e', 'lack'); b.kasten(0, -0.98, 0, 0.96, 0.12, 0.9, GOLD, 'lack'); b.kasten(0, -0.48, 0, 0.86, 0.36, 0.8, '#bfe0e6', 'glas'); for (const x of [-0.42, 0.42]) for (const z of [-0.39, 0.39]) b.kasten(x, -0.45, z, 0.06, 0.42, 0.06, WEISS, 'lack'); stumpf(b, 0, -0.26, 0, 1.08, 1, 0.2, 0.2, 0.26, '#2f5f6a', 'lack'); b.kasten(0, 0, 0, 0.06, 0.3, 0.06, EISEN, 'lack'); }

function fernsehturm(b: Bauer, stufe: number) {
  platz(b, 3, 3, '#c9ccca', 'platten'); b.rolle(3.4, 3.6, 0.5, '#d9dcdc', 'platten', [0, 0.3, 0], [0, 0, 0], 28);
  const y1 = 13.4;
  if (stufe > 0) { const h = stufe > 1 ? 24 : 9; flaeche(b, (u, v) => { const w = u * Math.PI * 2; const r = 1.05 + 1.5 * Math.pow(1 - Math.min(1, (v * h) / 7), 3) - (v * h) * 0.018; return [Math.cos(w) * r, 0.5 + v * h * (stufe > 1 ? y1 / 24 : 1), Math.sin(w) * r]; }, 24, 14, (_, j) => (j % 5 === 4 ? '#c9d0d2' : '#e9ecec'), 'putz', -1); }
  if (stufe > 1) {
    // Der Korb: drei Ringe mit Fenstern, oben das drehende Café
    b.rolle(2.9, 0.9, 1.4, '#d5dbdc', 'lack', [0, y1 + 0.5, 0], [0, 0, 0], 32); b.rolle(3.05, 3.05, 0.75, '#22343d', 'glas', [0, y1 + 1.55, 0], [0, 0, 0], 32); b.rolle(3.2, 3.2, 0.14, '#f4f6f6', 'lack', [0, y1 + 1.98, 0], [0, 0, 0], 32); b.rolle(2.7, 2.7, 0.7, '#ffe9b8', 'fensterlicht', [0, y1 + 2.4, 0], [0, 0, 0], 32); b.rolle(2.4, 2.95, 0.3, '#c2452f', 'lack', [0, y1 + 2.9, 0], [0, 0, 0], 32); b.rolle(1.2, 2.3, 0.7, '#d5dbdc', 'lack', [0, y1 + 3.4, 0], [0, 0, 0], 28); for (let i = 0; i < 24; i++) b.kasten(Math.cos(i * 0.2618) * 3.07, y1 + 1.55, Math.sin(i * 0.2618) * 3.07, 0.09, 0.75, 0.09, '#f4f6f6', 'lack', -i * 0.2618);
  }
  if (stufe > 2) { for (let i = 0; i < 6; i++) b.rolle(0.34 - i * 0.05, 0.4 - i * 0.05, 1.25, i % 2 ? '#f4f6f6' : '#c2452f', 'lack', [0, y1 + 4.3 + i * 1.25, 0], [0, 0, 0], 10); kugel(b, 0.16, '#ff5a3c', 'leuchte', 0, y1 + 11.4, 0); for (const y of [4.5, 5.6]) for (const s of [-1, 1]) { b.rolle(0.38, 0.38, 0.14, '#f4f6f6', 'lack', [s * 0.55, y1 + y, 0.3], [H, s * 0.5, 0], 14); }
    b.kasten(0, 1.35, 2.9, 3.4, 1.7, 1.5, '#dfe5e6', 'lack'); b.kasten(0, 1.35, 3.67, 3.1, 1.3, 0.06, '#57788a', 'fensterlicht'); b.kasten(0, 2.3, 3, 3.9, 0.14, 2.1, '#c2452f', 'lack'); for (const [x, z] of [[-3.7, -3], [3.7, -3], [-3.7, 3.3], [3.7, 3.3], [-3.9, 0], [3.9, 0]] as const) dazu(b, x, 0.08, z, 0.7, (m) => bluetenbaum(m, '#f0b8c8')); leute(b, 3, 1.4, 4.1, 1, 0.8); leute(b, 3, -1.2, 4, 3, 3); leute(b, 3, -1.7, 4.1, 0, 2.4); auto(b, 2.9, 1.5, '#f2c83c', 1.1); }
  else { geruest(b, 5.4, 5.4, [4, 9.5, 15.2][stufe]!, true); b.kasten(3.6, 6, -3.4, 0.4, 12, 0.4, '#e2a03b', 'lack'); b.kasten(1.2, 12, -3.4, 7, 0.34, 0.34, '#e2a03b', 'lack'); strich(b, [-1.6, 11.9, -3.4], [-1.6, 8, -3.4], 0.02, EISEN, 'glatt', 3); b.kasten(4.1, 11.4, -3.4, 0.9, 0.9, 0.7, '#b9bdbb', 'platten'); stapel(b, -3.2, 3.4, '#8d979c', 'lack'); leute(b, 3, 2.4, 3.8, 0, 1); leute(b, 3, -1, 3.9, 2, 4); }
}
/** Hier hört die Welt oben nicht auf: Das Seil läuft aus dem Bild, die Kabine fährt daran (eigenes Netz). */
function sternenlift(b: Bauer, stufe: number) {
  platz(b, 3, 3, '#dfe7e8', 'platten'); b.rolle(4, 4.2, 0.4, '#f4f6f5', 'lack', [0, 0.25, 0], [0, 0, 0], 32); reif(b, 3.8, 0.09, LICHT, 'leuchte', 0, 0.46, 0);
  if (stufe > 0) for (let i = 0; i < 3; i++) { const w = i * 2.094 + 0.52; flaeche(b, (u, v) => { const r = 3.5 - 2.7 * Math.pow(u, 0.55); const q = w + (v - 0.5) * 0.75 * (1 - u * 0.5); return [Math.cos(q) * r, 0.4 + u * 8.6, Math.sin(q) * r]; }, 12, 4, (_, j) => (j === 0 || j === 3 ? '#c9d6da' : '#f6f8f8'), 'lack'); strich(b, [Math.cos(w) * 3.55, 0.6, Math.sin(w) * 3.55], [Math.cos(w) * 1, 8.2, Math.sin(w) * 1], 0.06, LICHT, 'leuchte', 5); }
  if (stufe > 1) { b.rolle(1.9, 1.1, 0.7, '#f6f8f8', 'lack', [0, 9.2, 0], [0, 0, 0], 28); b.rolle(1.95, 1.95, 0.22, LICHT, 'leuchte', [0, 9.6, 0], [0, 0, 0], 28); b.rolle(1.3, 1.85, 0.5, '#e6ecee', 'lack', [0, 9.95, 0], [0, 0, 0], 28); for (let i = 0; i < 6; i++) dazu(b, Math.cos(i * 1.047) * 2.9, 0.4, Math.sin(i * 1.047) * 2.9, 0.55, i % 2 ? eiche : (m) => bluetenbaum(m, '#cfc4ec')); }
  if (stufe > 2) { b.rolle(0.09, 0.09, 60, '#bff6f4', 'leuchte', [0, 40, 0], [0, 0, 0], 8); for (let i = 0; i < 9; i++) reif(b, 0.75 - i * 0.04, 0.05, i % 2 ? '#f6f8f8' : LICHT, i % 2 ? 'lack' : 'leuchte', 0, 11.2 + i * 1.7, 0); for (const s of [-1, 1]) { b.kapsel(0.5, 1, '#f6f8f8', 'lack', [s * 2.9, 0.9, 2.2], [0, 0, H]); b.kasten(s * 2.9, 1, 2.7, 1.1, 0.3, 0.06, '#2f5f74', 'glas'); } leute(b, 4, 0.6, 3.4, 0, 2.6); leute(b, 4, -0.6, 3.5, 1, 3.4); leute(b, 4, 1.4, 3.6, 3, 2.9); kugel(b, 0.3, '#ffd27a', 'leuchte', 0, 0.8, 3.1); }
  else { geruest(b, 6, 6, [3.4, 9.4, 11.4][stufe]!, true); leute(b, 4, 2.6, 3.8, 0, 1); leute(b, 4, -2, 3.9, 2, 4); }
}
export function kabine(b: Bauer) { b.kapsel(0.62, 0.55, '#f6f8f8', 'lack', [0, 0, 0]); b.rolle(0.65, 0.65, 0.42, '#2f5f74', 'glas', [0, 0.12, 0], [0, 0, 0], 18); b.rolle(0.66, 0.66, 0.1, '#ffd27a', 'leuchte', [0, -0.28, 0], [0, 0, 0], 18); }
export function rotor(b: Bauer) { b.rolle(0.2, 0.26, 0.4, '#e6e9e8', 'lack', [0, 0, 0], [H, 0, 0], 12); for (let i = 0; i < 3; i++) { const w = i * 2.094; const [c, s] = [Math.cos(w), Math.sin(w)]; flaeche(b, (u, v) => { const r = 0.15 + u * 3.9; const t = (v - 0.4) * (0.62 * (1 - u * 0.78)) * (u < 0.08 ? 0.45 : 1); return [c * r - s * t, s * r + c * t, 0.05 + t * 0.35 * (1 - u)]; }, 10, 2, (k) => (k > 8 ? '#c2452f' : '#f6f8f7'), 'lack'); } }
export const ROTOR: [number, number, number] = [0, 10.5, 0.62];
/** Pferdekopf der Ölpumpe, Drehpunkt in der Mitte. */
export function pumpe(b: Bauer) { b.kasten(0, 0, 0, 3.3, 0.26, 0.22, '#e2a03b', 'lack'); b.rein(new THREE.CylinderGeometry(0.62, 0.62, 0.26, 16, 1, false, -0.8, 1.6), '#e2a03b', 'lack', [-1.35, 0, 0], [H, -H, 0]); b.kasten(1.35, -0.25, 0, 0.5, 0.7, 0.34, EISEN, 'lack'); strich(b, [-1.6, -0.2, 0], [-1.6, -1.7, 0], 0.03, '#c9d0d2', 'lack', 4); }
export const PUMPE: [number, number, number] = [-0.4, 2.6, 0];

export const WUNDERBAU = { schloss, riesenrad, fernsehturm, sternenlift } as const;
/** Was sich im Steinbruch, im Wald und auf dem Feld bewegt: ein Arbeiter mit Werkzeug, zwei Haltungen im Wechsel. */
export function arbeiter(b: Bauer, e: Epoche, was: 'axt' | 'hacke' | 'netz', schlag: 0 | 1) {
  mensch(b, e, was === 'hacke' ? 2 : 0, schlag);
  const [p, q]: [[number, number, number], [number, number, number]] = schlag ? [[0.28, 1, 0.25], [0.2, 0.7, 1]] : [[0.28, 1.25, 0.1], [0.22, 2.1, -0.35]];
  strich(b, p, q, 0.035, HOLZ, 'holz', 5); b.kasten(q[0], q[1], q[2], 0.07, was === 'axt' ? 0.3 : 0.1, was === 'axt' ? 0.2 : 0.5, '#aab4b8', 'lack');
}
