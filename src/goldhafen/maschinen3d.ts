import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { bewegt, haut } from './gelenk3d';
import { fels } from './fels3d';
import { moeweSitzt, tauben } from './voegel3d';
import { strich } from './schiffe3d';
import type { Art, Epoche } from './waren';

/** Was sich an den Gebäuden bewegt, solange dort gearbeitet wird. Kommt zum fertigen Gebäude dazu, damit dessen Bauplan schlicht bleibt. */
const H = Math.PI / 2;
const [HOLZ, BALKEN, EISEN, STAHL, LICHT] = ['#a87b4f', '#5d3c26', '#3b4146', '#b4bec2', '#5fe6e0'];

/** Tuch aus kleinen Feldern: Nur so kann es Falten werfen. Beide Seiten sind sichtbar. */
function tuch(b: Bauer, ecke: (u: number, v: number) => [number, number, number], nu: number, nv: number, f: (u: number, v: number) => string) {
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [p, q, r, s] = [ecke(i / nu, j / nv), ecke((i + 1) / nu, j / nv), ecke((i + 1) / nu, (j + 1) / nv), ecke(i / nu, (j + 1) / nv)]; const k = f((i + 0.5) / nu, (j + 0.5) / nv); b.viereck(p, q, r, s, k, 'stoff'); b.viereck(q, p, s, r, ton(k, 0.88), 'stoff'); }
}
/** Mast mit Fahne. Drei Streifen und ein Schiffchen aus Gold: Goldhafens Farben. */
export function fahne(b: Bauer, x: number, z: number, h: number, e: Epoche, farben: readonly [string, string, string] = ['#2f6a9a', '#f6efdc', '#e2ad3b'], y = 0) {
  b.rolle(0.035, 0.055, h, e < 2 ? BALKEN : '#dfe3e3', e < 2 ? 'holz' : 'lack', [x, y + h / 2, z], [0, 0, 0], 6); b.kugel(0.07, '#e2ad3b', 'lack', [x, y + h + 0.04, z]);
  bewegt(b, { art: 'fahne', p: [x, z], tempo: 4.4, weite: 0.13 }, () => tuch(b, (u, v) => [x + 0.04 + u * 1.35, y + h - 0.85 + v * 0.78 - u * 0.1, z], 7, 3, (_, v) => farben[2 - Math.floor(v * 3)]!));
}
function wimpelkette(b: Bauer, x0: number, x1: number, y: number, z: number) {
  const f = ['#c2452f', '#e2ad3b', '#3f7fa5', '#4f8a5a', '#f6efdc'];
  const n = Math.round(Math.abs(x1 - x0) / 0.42);
  const hoch = (t: number) => y - Math.sin(t * Math.PI) * 0.45;
  for (let i = 0; i < n; i++) { const [t, q] = [i / n, (i + 1) / n]; strich(b, [x0 + (x1 - x0) * t, hoch(t), z], [x0 + (x1 - x0) * q, hoch(q), z], 0.012, '#4a3a2a', 'glatt', 3); }
  bewegt(b, { art: 'tuch', p: [y, 0], tempo: 3.6, weite: 0.14 }, () => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const [x, h] = [x0 + (x1 - x0) * t, hoch(t)]; const k = f[i % 5]!; b.viereck([x, h - 0.42, z], [x, h - 0.42, z], [x + 0.15, h, z], [x - 0.15, h, z], k, 'stoff'); b.viereck([x, h - 0.42, z], [x, h - 0.42, z], [x - 0.15, h, z], [x + 0.15, h, z], ton(k, 0.85), 'stoff'); } });
}
/** Kreissäge, durch die ein Stamm hin- und herfährt. */
function saege(b: Bauer, x: number, z: number, e: Epoche) {
  b.kasten(x, 0.55, z, 1.7, 0.08, 0.66, e < 3 ? HOLZ : '#dfe3e3', e < 3 ? 'holz' : 'lack'); for (const s of [-1, 1]) for (const k of [-1, 1]) b.kasten(x + s * 0.76, 0.27, z + k * 0.26, 0.08, 0.54, 0.08, e < 3 ? BALKEN : EISEN, e < 3 ? 'holz' : 'lack');
  bewegt(b, { art: 'z', p: [x, 0.66], tempo: 9 }, () => { b.rolle(0.42, 0.42, 0.025, STAHL, 'lack', [x, 0.66, z], [H, 0, 0], 20); for (let i = 0; i < 14; i++) { const w = (i / 14) * Math.PI * 2; b.kasten(x + Math.cos(w) * 0.43, 0.66 + Math.sin(w) * 0.43, z, 0.06, 0.06, 0.022, '#8d979c', 'lack'); } b.rolle(0.09, 0.09, 0.06, '#c2452f', 'lack', [x, 0.66, z], [H, 0, 0], 8); });
  bewegt(b, { art: 'hub', p: [0.5, 0], tempo: 0.9, weite: 0 }, () => { b.rolle(0.13, 0.15, 1.2, '#8a6440', 'rinde', [x - 0.25, 0.73, z - 0.02], [0, 0, H], 9); for (const s of [-1, 1]) b.rolle(0.13, 0.13, 0.01, '#dcb98a', 'holz', [x - 0.25 + s * 0.61, 0.73, z - 0.02], [0, 0, H], 9); });
}
/** Ausleger, der sich langsam dreht, mit einer Last, die auf und ab geht. */
function kran(b: Bauer, x: number, z: number, h: number, e: Epoche, last: (y: number, lx: number, lz: number) => void) {
  const [f, art]: [string, Stoff] = e < 2 ? ['#7a5234', 'holz'] : e === 2 ? [EISEN, 'lack'] : e === 3 ? ['#e8b02c', 'lack'] : ['#f4f6f5', 'lack'];
  b.rolle(0.09, 0.13, h, f, art, [x, h / 2, z], [0, 0, 0], 8);
  bewegt(b, { art: 'y', p: [x, z], tempo: 0.42, weite: 0 }, () => {
    strich(b, [x - 0.7, h - 0.12, z], [x + 1.5, h + 0.12, z], 0.06, f, art, 6); strich(b, [x, h + 0.55, z], [x + 1.4, h + 0.13, z], 0.018, '#4a3a2a', 'glatt', 3); b.rolle(0.05, 0.05, 0.6, f, art, [x, h + 0.28, z], [0, 0, 0], 6); b.kasten(x - 0.75, h - 0.24, z, 0.34, 0.34, 0.34, '#8d877c', 'stein'); strich(b, [x + 1.4, h + 0.1, z], [x + 1.4, h - 1.2, z], 0.014, '#d8c8a0', 'glatt', 3);
    last(h - 1.3, x + 1.4, z);
  });
}
function foerderrad(b: Bauer, x: number, y: number, z: number, r: number, f: string) {
  bewegt(b, { art: 'z', p: [x, y], tempo: 1.9 }, () => { b.rein(new THREE.TorusGeometry(r, 0.05, 6, 22), f, 'lack', [x, y, z]); for (let i = 0; i < 4; i++) b.rein(new THREE.BoxGeometry(r * 2, 0.045, 0.04), f, 'lack', [x, y, z], [0, 0, i * 0.785]); b.rolle(0.1, 0.1, 0.14, '#2b2f31', 'lack', [x, y, z], [H, 0, 0], 8); });
}
function huehner(b: Bauer, stellen: readonly (readonly [number, number, number])[]) {
  stellen.forEach(([x, z, w], i) => bewegt(b, { art: 'y', p: [x + 0.25, z], tempo: 0.5 + i * 0.13, weite: 0.012, versatz: i }, () => {
    const f = ['#fbf6ea', '#a8602f', '#e8d9b8'][i % 3]!; const [c, s] = [Math.cos(w), Math.sin(w)];
    b.rein(haut([[-0.17, 0.03, 0.05, 0, 0.28], [-0.08, 0.09, 0.09, 0, 0.2], [0.05, 0.085, 0.09, 0, 0.19], [0.12, 0.045, 0.06, 0, 0.27], [0.15, 0.035, 0.04, 0, 0.34], [0.19, 0.015, 0.02, 0, 0.34]], 8, 'z'), f, 'fell', [x, 0, z], [0, w, 0]);
    b.kasten(x + s * 0.15, 0.39, z + c * 0.15, 0.02, 0.05, 0.06, '#d8402f', 'glatt', w); b.kasten(x + s * 0.21, 0.335, z + c * 0.21, 0.025, 0.02, 0.05, '#e8a02c', 'glatt', w); for (const k of [-1, 1]) b.rolle(0.008, 0.008, 0.13, '#e8a02c', 'glatt', [x + c * k * 0.035, 0.06, z - s * k * 0.035], [0, 0, 0], 4);
  }));
}
/** Schmetterlinge kreisen über den Beeten. */
function falter(b: Bauer, mitten: readonly (readonly [number, number])[]) {
  mitten.forEach(([x, z], i) => bewegt(b, { art: 'y', p: [x, z], tempo: 0.9 + i * 0.17, weite: 0.22, versatz: i * 2 }, () => { const [px, y, pz] = [x + 0.55 + i * 0.1, 1 + i * 0.12, z]; const f = ['#f2c83c', '#f6f0e4', '#e8742f', '#8fb0ec'][i % 4]!; for (const s of [-1, 1]) for (const um of [0, 1]) { const p: [number, number, number][] = [[px, y, pz - 0.07], [px, y, pz + 0.07], [px + s * 0.13, y + 0.09, pz + 0.1], [px + s * 0.11, y + 0.08, pz - 0.08]]; if (um) p.reverse(); b.viereck(p[0]!, p[1]!, p[2]!, p[3]!, f, 'stoff'); } }));
}
function wasser(b: Bauer, x: number, y: number, z: number, h: number, weit: number) {
  for (let i = 0; i < 10; i++) { const w = i * 0.628; bewegt(b, { art: 'hub', p: [0, Math.sin(w) * weit * 0.3], tempo: 5 + (i % 3) * 0.6, weite: h, versatz: i * 1.9 }, () => b.kugel(0.05 + (i % 3) * 0.015, '#dff3fb', 'glas', [x + Math.cos(w) * weit, y, z + Math.sin(w) * weit])); }
  bewegt(b, { art: 'hub', p: [0, 0], tempo: 6, weite: h * 0.18 }, () => b.rein(haut([[y, 0.05, 0.05], [y + h * 0.8, 0.035, 0.035], [y + h, 0.1, 0.1], [y + h * 1.05, 0.02, 0.02]], 8), '#e6f6fc', 'glas', [x, 0, z]));
}
/** Wäsche auf der Leine zwischen zwei Pfosten. */
function waesche(b: Bauer, x0: number, x1: number, z: number, e: Epoche) {
  for (const x of [x0, x1]) b.rolle(0.035, 0.045, 1.35, e < 3 ? BALKEN : '#dfe3e3', 'holz', [x, 0.67, z], [0, 0, 0], 5); strich(b, [x0, 1.3, z], [x1, 1.3, z], 0.01, '#e8e0cc', 'glatt', 3);
  const f = ['#fbf6ea', '#8fb4d0', '#f0c9b0', '#fbf6ea', '#c9705f'];
  bewegt(b, { art: 'tuch', p: [1.3, 0], tempo: 3.1, weite: 0.16 }, () => { const n = Math.floor((x1 - x0) / 0.42); for (let i = 0; i < n; i++) { const x = x0 + 0.1 + (i * (x1 - x0 - 0.1)) / n; const l = [0.6, 0.42, 0.72, 0.5][i % 4]!; tuch(b, (u, v) => [x + u * 0.33, 1.3 - l * (1 - v), z], 2, 3, () => f[i % 5]!); } });
}
/** Frisch gefärbter Stoff hängt vor der Weberei zum Trocknen. */
export function stoffbahnen(b: Bauer, z: number) { bewegt(b, { art: 'tuch', p: [1.9, 0], tempo: 2.6, weite: 0.13 }, () => ['#c2452f', '#e2b13f', '#3f7fa5', '#f0e6cf'].forEach((f, i) => tuch(b, (u, v) => [-2.1 + i * 1.15 + u * 0.95, 0.52 + v * 1.38, z], 4, 5, () => f))); }
const kiste = (b: Bauer, x: number, y: number, z: number, g: number, e: Epoche) => { b.kasten(x, y + g / 2, z, g, g, g, e === 4 ? '#8ff0ea' : e === 3 ? '#c9925a' : HOLZ, e === 4 ? 'leuchte' : 'holz'); if (e < 3) for (const s of [-1, 1]) b.kasten(x, y + g / 2 + s * g * 0.4, z, g * 1.03, 0.05, g * 1.03, BALKEN, 'holz'); };

export function maschine(b: Bauer, art: Art, e: Epoche, stufe = 0, v = 0) {
  // Vor 1500 bringt jeder Bauplan seine Bewegung selbst mit.
  if (e < 0) return;
  switch (art) {
    case 'kontor': moeweSitzt(b, 4.1, 0.08, 0.6, 1.2); moeweSitzt(b, 3.7, 0.08, 1.1, 2.6); fahne(b, -4, 3.9, 5.4, e); fahne(b, 3.4, 3.9, 5.4, e, ['#3f8f7a', '#f6efdc', '#e2ad3b']); break;
    case 'fischer': moeweSitzt(b, 0.6, 1.49, 2, 0.7); moeweSitzt(b, 2.3, 0, 2.3, -2.2); break;
    case 'markt': for (const x of [-4.1, 4.1]) b.rolle(0.045, 0.06, 3.4, e < 3 ? BALKEN : '#dfe3e3', 'holz', [x, 1.7, 4.1], [0, 0, 0], 6); wimpelkette(b, -4.1, 0, 3.35, 4.1); wimpelkette(b, 0, 4.1, 3.35, 4.1); b.rolle(0.045, 0.06, 3.4, e < 3 ? BALKEN : '#dfe3e3', 'holz', [0, 1.7, 4.1], [0, 0, 0], 6); wasser(b, 3.4, e ? 0.5 : 0.75, 1.3, 0.75, 0.32); tauben(b, 0.5, 1.4, 5); break;
    case 'schule': fahne(b, 2.7, 2.6, 3.9, e); break;
    case 'theater': fahne(b, -4.05, 4.05, 4.3, e, ['#7a2f4a', '#e2ad3b', '#7a2f4a']); fahne(b, 3.4, 4.05, 4.3, e, ['#7a2f4a', '#e2ad3b', '#7a2f4a']); break;
    case 'sportpark': fahne(b, -4, 2.6, 4, e); fahne(b, 3.4, 2.6, 4, e, ['#3f8f7a', '#f6efdc', '#e2ad3b']); break;
    case 'schloss': if (stufe > 2) { fahne(b, -5.6, 4.2, 5.4, 1, ['#7a2f4a', '#e2ad3b', '#7a2f4a']); fahne(b, 5, 4.2, 5.4, 1, ['#7a2f4a', '#e2ad3b', '#7a2f4a']); } break;
    case 'holz': if (e < 4) saege(b, e === 3 ? 0.75 : 1.75, 2.3, e); break;
    case 'lehmgrube': case 'steinbruch': if (e < 3) kran(b, art === 'steinbruch' ? 1.6 : -0.6, art === 'steinbruch' ? 0.4 : 1.7, 2.9, e, (y, x, z) => (art === 'steinbruch' ? b.kasten(x, y, z, 0.5, 0.36, 0.42, '#cfc6b2', 'platten') : b.rolle(0.2, 0.15, 0.32, '#8a5a34', 'holz', [x, y, z], [0, 0, 0], 9))); break;
    case 'schmiede': {
      // Der Schwanzhammer fällt auf glühendes Eisen.
      const [x, z] = e ? [0.4, 1.9] : [1.8, 0.8];
      b.kasten(x, 0.76, z, 0.34, 0.06, 0.1, '#ff8a2a', 'leuchte'); for (const s of [-1, 1]) b.kasten(x + s * 0.3, 0.95, z - 0.22, 0.07, 1.5, 0.07, e < 2 ? BALKEN : EISEN, 'holz'); b.kasten(x, 1.72, z - 0.22, 0.72, 0.09, 0.09, e < 2 ? BALKEN : EISEN, 'holz');
      bewegt(b, { art: 'hub', p: [0, 0], tempo: 5.4, weite: 0.5 }, () => { b.kasten(x, 0.92, z, 0.24, 0.26, 0.24, '#565d62', 'lack'); b.kasten(x, 1.25, z - 0.08, 0.07, 0.42, 0.07, '#8d979c', 'lack'); });
      for (let i = 0; i < 5; i++) bewegt(b, { art: 'hub', p: [0, (i - 2) * 0.16], tempo: 5.4, weite: 0.35 + (i % 3) * 0.12, versatz: 0.5 + i * 0.1 }, () => b.kugel(0.016, '#ffd27a', 'leuchte', [x + (i - 2) * 0.13, 0.78, z + 0.06]));
      break;
    }
    case 'ziegelei': b.rolle(0.42, 0.46, 0.5, HOLZ, 'holz', [0.62, 0.25, 2.3], [0, 0, 0], 14); b.rolle(0.38, 0.38, 0.03, '#a5673f', 'sand', [0.62, 0.5, 2.3], [0, 0, 0], 14); bewegt(b, { art: 'y', p: [0.62, 2.3], tempo: 1.4, weite: 0 }, () => { b.rolle(0.03, 0.03, 0.85, e < 2 ? BALKEN : EISEN, 'holz', [0.62, 0.85, 2.3], [0, 0, 0], 6); b.kasten(0.62, 1.22, 2.3, 1.2, 0.06, 0.07, e < 2 ? BALKEN : EISEN, 'holz'); b.kasten(0.62, 0.56, 2.3, 0.66, 0.14, 0.03, HOLZ, 'holz'); }); break;
    case 'hof': if (e < 4) huehner(b, [[-3.6, 2.1, 0.6], [-2.9, 2.35, 2.2], [0.9, 2.3, 4], [0.5, 1.7, 1]]); if (e === 1 || e === 2) { b.rolle(0.05, 0.12, 4.6, e === 1 ? BALKEN : '#8d979c', 'holz', [3.9, 2.3, 2.1], [0, 0, 0], 6); bewegt(b, { art: 'z', p: [3.9, 4.6], tempo: 1.6 }, () => { b.rolle(0.09, 0.09, 0.2, EISEN, 'lack', [3.9, 4.6, 2.28], [H, 0, 0], 8); for (let i = 0; i < 12; i++) { const w = i * 0.5236; b.kasten(3.9 + Math.cos(w) * 0.55, 4.6 + Math.sin(w) * 0.55, 2.3, 0.2, 0.2, 0.02, '#e6e2d4', 'lack'); } b.rein(new THREE.TorusGeometry(0.42, 0.015, 4, 18), EISEN, 'lack', [3.9, 4.6, 2.3]); b.rein(new THREE.TorusGeometry(0.66, 0.015, 4, 18), EISEN, 'lack', [3.9, 4.6, 2.3]); }); } break;
    case 'mine': case 'kohlemine': if (art === 'kohlemine') { for (const z of [-1.4, -0.8]) foerderrad(b, 1.85, 5.9, z, 0.62, e === 4 ? '#eef2f3' : '#a8402a'); bewegt(b, { art: 'hub', p: [0, 0], tempo: 0.8, weite: 3.1 }, () => { b.kasten(1.85, 0.9, -1.1, 0.8, 1, 0.8, e === 4 ? LICHT : '#5a6468', e === 4 ? 'leuchte' : 'lack'); strich(b, [1.85, 1.4, -1.1], [1.85, 2.5, -1.1], 0.02, '#2b2f31', 'glatt', 4); }); } else if (e > 1) { foerderrad(b, 1.9, 5.5, -0.75, 0.62, e === 4 ? '#eef2f3' : '#a8402a'); }
      bewegt(b, { art: 'hub', p: [0, 0.9], tempo: 0.7, weite: 0 }, () => { const x = art === 'mine' ? -0.3 : -0.7; b.kasten(x + 0.02, 0.42, 1.5, 0.72, 0.42, 0.6, e < 2 ? '#7a5234' : '#6b757a', e < 2 ? 'holz' : 'lack'); for (let i = 0; i < 5; i++) fels(b, x + ((i % 3) - 1) * 0.2, 0.66, 1.4 + (i % 2) * 0.24, [0.16, 0.13, 0.15], 60 + i, { farbe: art === 'mine' ? '#9a5a40' : '#22201f', fein: 1, moos: 0 }); for (const s of [-1, 1]) for (const k of [-1, 1]) b.rolle(0.1, 0.1, 0.05, '#2b2f31', 'lack', [x + s * 0.38, 0.12, 1.5 + k * 0.2], [0, 0, H], 9); }); break;
    case 'speicher': if (e < 3) { b.kasten(0, 5.5, 1.95, 0.16, 0.16, 1.2, BALKEN, 'holz'); bewegt(b, { art: 'z', p: [0, 5.32], tempo: 1.4 }, () => { b.rolle(0.16, 0.16, 0.07, EISEN, 'lack', [0, 5.32, 2.45], [H, 0, 0], 12); b.kasten(0, 5.32, 2.49, 0.28, 0.04, 0.03, '#8d979c', 'lack'); }); strich(b, [0.15, 5.3, 2.45], [0.15, 0.4, 2.45], 0.014, '#d8c8a0', 'glatt', 3); bewegt(b, { art: 'hub', p: [0, 0], tempo: 0.55, weite: 3.5 }, () => { kiste(b, 0.12, 0.25, 2.45, 0.62, e); strich(b, [0.12, 0.87, 2.45], [0.15, 1.3, 2.45], 0.02, '#d8c8a0', 'glatt', 3); }); } else bewegt(b, { art: 'hub', p: [0, 0.35], tempo: 0.8, weite: 0.9 }, () => kiste(b, 0.2, 0.25, 2.2, 0.6, e)); break;
    case 'brunnen': if (e) wasser(b, 0, e === 1 ? 0.75 : 0.7, 0, 0.8, 0.3); else bewegt(b, { art: 'hub', p: [0, 0], tempo: 0.9, weite: 0.62 }, () => { b.rolle(0.17, 0.13, 0.26, '#8a5a34', 'holz', [0, 0.8, 0], [0, 0, 0], 9); strich(b, [0, 0.94, 0], [0, 1.0, 0], 0.012, '#d8c8a0', 'glatt', 3); }); break;
    case 'garten': falter(b, [[-1.5, -1.5], [1.5, -1.4], [-1.4, 1.5], [1.6, 1.5]]); if (e === 0 || e === 2) wasser(b, 0, e ? 0.4 : 1.7, 0, 0.5, 0.26); break;
    case 'kapelle': falter(b, [[-2, 2.2], [2.1, 2.1]]); break;
    case 'schokohaus': if (e < 2) bewegt(b, { art: 'y', p: [1.9, 1.6], tempo: 2.2, weite: 0 }, () => { strich(b, [2.12, 0.75, 1.6], [2.3, 1.7, 1.6], 0.035, '#e8d2a0', 'holz', 5); }); break;
    case 'dampfwerk': {
      const [x, z] = [0.4, 1.9]; b.kasten(x, 0.2, z, 2, 0.4, 0.8, '#8d877c', 'platten'); b.rolle(0.3, 0.3, 0.7, '#3f6f5f', 'lack', [x - 0.6, 0.75, z], [0, 0, H], 16); for (const s of [-1, 1]) b.rolle(0.33, 0.33, 0.06, '#c9a24a', 'lack', [x - 0.6 + s * 0.33, 0.75, z], [0, 0, H], 16);
      bewegt(b, { art: 'z', p: [x + 0.5, 0.95], tempo: 3.2 }, () => { b.rein(new THREE.TorusGeometry(0.68, 0.075, 6, 26), '#a8322a', 'lack', [x + 0.5, 0.95, z + 0.1]); for (let i = 0; i < 3; i++) b.rein(new THREE.BoxGeometry(1.3, 0.08, 0.06), '#a8322a', 'lack', [x + 0.5, 0.95, z + 0.1], [0, 0, i * 1.047]); b.rolle(0.12, 0.12, 0.22, STAHL, 'lack', [x + 0.5, 0.95, z + 0.1], [H, 0, 0], 10); });
      break;
    }
    case 'oelpumpe': case 'windrad': case 'solarpark': break;
    case 'raffinerie': case 'stahlwerk': { const [x, y, z] = art === 'raffinerie' ? [4.05, 5.2, 0.9] : [2.9, 1.24, 1.6]; if (art === 'raffinerie') b.rolle(0.08, 0.12, 5.2, '#8d979c', 'lack', [x, 2.6, z], [0, 0, 0], 8); for (let i = 0; i < 4; i++) bewegt(b, { art: 'hub', p: [0, 0.05], tempo: 6 + i, weite: 0.22, versatz: i * 1.7 }, () => b.rein(new THREE.ConeGeometry(0.13 - i * 0.02, 0.5 - i * 0.05, 7), ['#ff7a1c', '#ffa53a', '#ffd27a', '#ff9a3a'][i]!, 'leuchte', [x + ((i % 2) - 0.5) * 0.12, y + 0.22, z + (i > 1 ? 0.07 : -0.07)])); break; }
    case 'sandgrube': case 'kupfermine': if (art === 'kupfermine' || e < 3) kran(b, -1.6, art === 'sandgrube' ? -1.4 : -1.6, 3, e, (y, x, z) => b.rolle(0.24, 0.16, 0.3, '#8d979c', 'lack', [x, y, z], [0, 0, 0], 8)); break;
    case 'technikwerk': { const [x, z] = [-3.6, 2.2]; b.rolle(0.3, 0.36, 0.4, '#dfe3e3', 'lack', [x, 0.25, z], [0, 0, 0], 14); bewegt(b, { art: 'y', p: [x, z], tempo: 0.9, weite: 0 }, () => { strich(b, [x, 0.4, z], [x + 0.25, 1.15, z], 0.09, '#e8702f', 'lack', 7); strich(b, [x + 0.25, 1.15, z], [x + 0.95, 0.95, z], 0.07, '#e8702f', 'lack', 7); b.kugel(0.12, '#33424b', 'lack', [x + 0.25, 1.15, z]); b.kasten(x + 1, 0.8, z, 0.2, 0.3, 0.2, '#33424b', 'lack'); kiste(b, x + 1, 0.42, z, 0.26, e); }); break; }
    case 'kraftwerk': bewegt(b, { art: 'y', p: [0, 0], tempo: 0.7, weite: 0.2 }, () => { for (let i = 0; i < 6; i++) b.kugel(0.13, i % 2 ? LICHT : '#ffd27a', 'leuchte', [Math.cos(i * 1.047) * 2.5, 3.4, Math.sin(i * 1.047) * 2.5]); }); break;
    case 'station': if (e === 1) for (const x of [-3.9, 3.4]) fahne(b, x, 3.9, 3.6, e, ['#3f8f7a', '#f6efdc', '#e2ad3b']); else if (e < 4) { const [x, z] = [-3.9, 3.6]; b.rolle(0.04, 0.05, 2.8, '#dfe3e3', 'lack', [x, 1.4, z], [0, 0, 0], 6); bewegt(b, { art: 'fahne', p: [x, z], tempo: 5, weite: 0.1 }, () => tuch(b, (u, w) => { const r = 0.24 * (1 - u * 0.45); return [x + 0.05 + u * 1.3, 2.65 + (w - 0.5) * r * 2, z]; }, 8, 2, (u) => (Math.floor(u * 5) % 2 ? '#f6f8f8' : '#e2453c'))); } break;
    case 'wachturm': break;
    case 'haus': if (stufe < 2 && e < 3 && v) waesche(b, 0.9, 2.7, 2.62, e); break;
    default: break;
  }
}
