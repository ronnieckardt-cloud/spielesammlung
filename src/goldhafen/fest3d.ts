import * as THREE from 'three';
import { ton, type Bauer } from '../abenteuer/bauer';
import { bewegt, haut } from './gelenk3d';
import { strich } from './schiffe3d';
import { saeule } from './antike3d';
import { feuerstelle, schnitzpfahl } from './steinzeit3d';
import type { Epoche } from './waren';

/** Alles, was nur manchmal zu sehen ist: Wimpel, Festplatz und Wale. */
type P = [number, number, number];
const H = Math.PI / 2;
const BUNTE = ['#d9402e', '#f2c23c', '#2f7fb0', '#3f9a5a', '#e8742f', '#8a4fa0'];

/** Zwei Masten links und rechts der Straße, dazwischen eine durchhängende Schnur. Bis 1700 Wimpel, ab 1900 Glühlampen dazu, 2200 schwebende Lichter. */
export function wimpel(b: Bauer, e: Epoche) {
  const BUNT = e === -2 ? ['#b5432a', '#efe6d0', '#3f7f8a', '#e8952a'] : e === -1 ? ['#a63a2c', '#d9a441', '#2f6590', '#f6efdc'] : BUNTE;
  const hoch = 4.1;
  const mast = e < 2 ? '#8a6240' : e < 4 ? '#3a4046' : '#eef2f2';
  for (const s of [-1, 1]) {
    const x = s * 1.62;
    b.rolle(0.045, 0.07, hoch, mast, e < 2 ? 'holz' : 'lack', [x, hoch / 2, 0], [0, 0, 0], 7);
    b.kugel(0.09, e < 4 ? '#e2ad3b' : '#5fe6e0', e < 4 ? 'lack' : 'leuchte', [x, hoch + 0.05, 0]);
    // Ein Band windet sich um den Mast.
    for (let i = 0; i < 9; i++) { const [u, v] = [i * 0.9, (i + 1) * 0.9]; strich(b, [x + Math.cos(u) * 0.075, 0.5 + i * 0.38, Math.sin(u) * 0.075], [x + Math.cos(v) * 0.075, 0.5 + (i + 1) * 0.38, Math.sin(v) * 0.075], 0.028, BUNT[(s > 0 ? 0 : 2) + 0]!, 'stoff', 4); }
  }
  const ort = (u: number): P => [(u * 2 - 1) * 1.6, hoch - 0.1 - Math.sin(u * Math.PI) * 0.62, 0];
  for (let i = 0; i < 10; i++) strich(b, ort(i / 10), ort((i + 1) / 10), 0.014, '#e9dfc8', 'stoff', 4);
  for (let i = 0; i < 9; i++) {
    const p = ort((i + 0.7) / 9.4);
    if (e === 4) { b.kugel(0.11, i % 2 ? '#ff9ad5' : '#8ff0ea', 'leuchte', [p[0], p[1] - 0.1 + (i % 2) * 0.16, 0]); continue; }
    if (e >= 2 && i % 2) { b.rolle(0.03, 0.04, 0.07, '#3a4046', 'lack', [p[0], p[1] - 0.05, 0], [0, 0, 0], 6); b.kugel(0.085, i % 4 === 1 ? '#ffe08a' : '#ff9a6a', 'leuchte', [p[0], p[1] - 0.15, 0]); continue; }
    if (e === -1) { for (let j = 0; j < 4; j++) b.kugel(0.055, j % 2 ? '#6d8a36' : '#87a548', 'laub', [p[0] + (j - 1.5) * 0.08, p[1] - 0.03 - (j % 2) * 0.05, 0], [1, 0.7, 0.8]); if (i % 2) continue; }
    const [f, w, h] = [BUNT[i % BUNT.length]!, e === -2 ? 0.06 : 0.13, e === -2 ? 0.42 : 0.36];
    // Beide Seiten, damit der Wimpel von überall Farbe zeigt.
    b.viereck([p[0] - w, p[1], 0], [p[0], p[1] - h, 0.05], [p[0], p[1] - h, 0.05], [p[0] + w, p[1], 0], f, 'stoff'); b.viereck([p[0] + w, p[1], 0], [p[0], p[1] - h, 0.05], [p[0], p[1] - h, 0.05], [p[0] - w, p[1], 0], f, 'stoff');
  }
}

/** Die Mitte des Festplatzes: Maibaum, Pavillon, Karussell, Bühne, Lichtbrunnen. Alles passt auf ein Feld. */
export function festmitte(b: Bauer, e: Epoche) {
  const BUNT = BUNTE;
  if (e === -2) {
    // Ein großes Feuer, ringsum Trommeln und bemalte Pfähle.
    feuerstelle(b, 0, 0, 0.85, 1.9); for (let i = 0; i < 4; i++) { const w = i * H + 0.785; const [x, z] = [Math.cos(w) * 1.32, Math.sin(w) * 1.32]; if (i % 2) { b.rolle(0.24, 0.2, 0.5, '#8a6440', 'rinde', [x, 0.25, z], [0, 0, 0], 12); b.rolle(0.25, 0.25, 0.03, '#e9d9b8', 'fell', [x, 0.51, z], [0, 0, 0], 12); for (let j = 0; j < 6; j++) strich(b, [x + Math.cos(j * 1.05) * 0.24, 0.5, z + Math.sin(j * 1.05) * 0.24], [x + Math.cos(j * 1.05 + 0.5) * 0.21, 0.08, z + Math.sin(j * 1.05 + 0.5) * 0.21], 0.012, '#d6c08a', 'stoff', 3); } else schnitzpfahl(b, x, z, 2.6); }
    return;
  }
  if (e === -1) {
    // Rundtempelchen mit Kränzen, in der Mitte eine goldene Leier.
    b.rein(new THREE.CylinderGeometry(1.42, 1.48, 0.2, 28), '#f4efe2', 'platten', [0, 0.1, 0]); for (let i = 0; i < 7; i++) { const w = i * 0.8976 + 0.45; saeule(b, Math.sin(w) * 1.15, 0.2, Math.cos(w) * 1.15, 2.2, 0.1, '#a63a2c'); for (let j = 0; j < 5; j++) { const u = w + 0.15 + j * 0.15; b.kugel(0.075, j % 2 ? '#6d8a36' : j === 2 ? '#d8536a' : '#87a548', 'laub', [Math.sin(u) * 1.17, 2.12 - Math.sin((j + 0.5) / 5 * Math.PI) * 0.22, Math.cos(u) * 1.17]); } }
    b.rein(new THREE.TorusGeometry(1.18, 0.13, 6, 28), '#f4efe2', 'glatt', [0, 2.5, 0], [H, 0, 0]); b.rein(new THREE.ConeGeometry(1.5, 0.75, 20), '#c0603c', 'dach', [0, 2.95, 0]); b.kugel(0.14, '#e2ad3b', 'lack', [0, 3.38, 0]); b.rolle(0.3, 0.36, 0.5, '#d8ceb8', 'platten', [0, 0.45, 0], [0, 0, 0], 14);
    bewegt(b, { art: 'y', p: [0, 0], tempo: 0.6, weite: 0 }, () => { b.rein(haut([[0, 0.2, 0.06], [0.16, 0.24, 0.07], [0.26, 0.18, 0.05]], 12), '#e2ad3b', 'lack', [0, 0.72, 0]); for (const s of [-1, 1]) { strich(b, [s * 0.17, 0.92, 0], [s * 0.32, 1.2, 0], 0.035, '#e2ad3b', 'lack', 6); strich(b, [s * 0.32, 1.2, 0], [s * 0.24, 1.62, 0], 0.032, '#e2ad3b', 'lack', 6); } strich(b, [-0.32, 1.5, 0], [0.32, 1.5, 0], 0.028, '#8a5a34', 'holz', 6); for (let i = -2; i < 3; i++) strich(b, [i * 0.05, 0.85, 0.03], [i * 0.07, 1.5, 0.03], 0.007, '#fff7df', 'glatt', 3); }); return;
  }
  b.rein(new THREE.CylinderGeometry(1.42, 1.46, 0.12, 28), e < 2 ? '#b98a58' : e < 4 ? '#8f8a82' : '#e8eeee', e < 2 ? 'holz' : 'stein', [0, 0.06, 0]);
  if (e === 0) {
    b.rolle(0.07, 0.12, 7.2, '#e9dcc0', 'holz', [0, 3.6, 0], [0, 0, 0], 9);
    for (let i = 0; i < 26; i++) { const [u, v] = [i * 0.62, (i + 1) * 0.62]; const r = 0.12 - i * 0.0016; strich(b, [Math.cos(u) * r, 0.3 + i * 0.24, Math.sin(u) * r], [Math.cos(v) * r, 0.3 + (i + 1) * 0.24, Math.sin(v) * r], 0.035, '#d9402e', 'stoff', 4); }
    for (const [y, r] of [[6.1, 0.75], [5.2, 0.5]] as const) { b.rein(new THREE.TorusGeometry(r, 0.12, 7, 22), '#4a8a3a', 'fell', [0, y, 0], [H, 0, 0]); for (let i = 0; i < 9; i++) b.kugel(0.075, BUNT[i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 5]!, 'glatt', [Math.cos(i * 0.698) * r, y + 0.08, Math.sin(i * 0.698) * r]); }
    b.kugel(0.17, '#e2ad3b', 'lack', [0, 7.3, 0]);
    // Die Bänder laufen von oben zu den Tänzern und drehen sich mit ihnen.
    bewegt(b, { art: 'y', p: [0, 0], tempo: 0.55, weite: 0 }, () => { for (let i = 0; i < 8; i++) { const w = (i * Math.PI) / 4; strich(b, [0, 6, 0], [Math.cos(w) * 1.7, 1.35, Math.sin(w) * 1.7], 0.03, BUNT[i % BUNT.length]!, 'stoff', 4); } });
  } else if (e === 1) {
    for (let i = 0; i < 6; i++) { const w = i * 1.0472; b.rolle(0.07, 0.09, 2.5, '#f6efdc', 'glatt', [Math.cos(w) * 1.2, 1.35, Math.sin(w) * 1.2], [0, 0, 0], 9); b.kugel(0.11, '#e2ad3b', 'lack', [Math.cos(w) * 1.2, 2.66, Math.sin(w) * 1.2]); }
    b.rein(new THREE.ConeGeometry(1.62, 1.15, 12), '#a8322a', 'stoff', [0, 3.2, 0]); for (let i = 0; i < 6; i++) { const w = i * 1.0472 + 0.26; strich(b, [0, 3.8, 0], [Math.cos(w) * 1.6, 2.66, Math.sin(w) * 1.6], 0.09, '#f6e3a8', 'stoff', 4); }
    b.kugel(0.16, '#e2ad3b', 'lack', [0, 3.9, 0]);
    for (let i = 0; i < 3; i++) { const w = i * 2.09 + 0.5; b.rein(haut([[0, 0.12, 0.05], [0.18, 0.15, 0.05], [0.3, 0.09, 0.045], [0.42, 0.13, 0.05], [0.56, 0.05, 0.04]], 9), '#9c5a2c', 'lack', [Math.cos(w) * 0.55, 0.62, Math.sin(w) * 0.55], [-0.3, -w, 0]); }
  } else if (e === 2) {
    b.rolle(0.12, 0.16, 3.4, '#e2ad3b', 'lack', [0, 1.8, 0], [0, 0, 0], 10);
    bewegt(b, { art: 'y', p: [0, 0], tempo: 0.6, weite: 0 }, () => {
      for (let i = 0; i < 12; i++) { const [u, v] = [(i * Math.PI) / 6, ((i + 1) * Math.PI) / 6]; const f = i % 2 ? '#f6efdc' : '#c9402e'; b.viereck([Math.cos(v) * 1.55, 3.3, Math.sin(v) * 1.55], [Math.cos(u) * 1.55, 3.3, Math.sin(u) * 1.55], [0, 4.2, 0], [0, 4.2, 0], f, 'stoff'); b.viereck([Math.cos(u) * 1.55, 3.3, Math.sin(u) * 1.55], [Math.cos(v) * 1.55, 3.3, Math.sin(v) * 1.55], [Math.cos(v) * 1.55, 3.02, Math.sin(v) * 1.55], [Math.cos(u) * 1.55, 3.02, Math.sin(u) * 1.55], f, 'stoff'); b.kugel(0.05, '#ffe08a', 'leuchte', [Math.cos(u) * 1.57, 3.02, Math.sin(u) * 1.57]); }
      for (let i = 0; i < 6; i++) { const w = i * 1.0472; const [x, z, y] = [Math.cos(w) * 1.15, Math.sin(w) * 1.15, 1.05 + (i % 2) * 0.28]; b.rolle(0.022, 0.022, 3, '#e2ad3b', 'lack', [x, 1.7, z], [0, 0, 0], 5); const f = ['#f3ead8', '#7a4a2c', '#2f3338'][i % 3]!; const d: P = [0, -w, 0];
        b.rein(haut([[-0.32, 0.09, 0.12], [-0.1, 0.13, 0.15], [0.18, 0.12, 0.15], [0.3, 0.07, 0.12, 0, 0.08]], 8, 'z'), f, 'lack', [x, y, z], d); const q = (a: number, h: number): P => [x + Math.sin(-w) * a, y + h, z + Math.cos(-w) * a]; strich(b, q(0.26, 0.08), q(0.42, 0.4), 0.075, f, 'lack', 6); strich(b, q(0.4, 0.4), q(0.58, 0.3), 0.055, f, 'lack', 6); for (const [a, k] of [[0.2, 0.36], [0.12, 0.05], [-0.2, -0.38], [-0.14, -0.06]] as const) strich(b, q(a, -0.08), q(k, -0.38), 0.032, f, 'lack', 5); b.rein(new THREE.SphereGeometry(0.13, 7, 5), '#c9402e', 'stoff', [x, y + 0.13, z], d, [1, 0.4, 0.9]); }
    });
    b.kugel(0.16, '#e2ad3b', 'lack', [0, 4.28, 0]);
  } else if (e === 3) {
    b.kasten(0, 0.45, -0.2, 2.6, 0.7, 1.7, '#2b2f36', 'glatt'); b.kasten(0, 0.82, -0.2, 2.5, 0.05, 1.6, '#4a4f58', 'holz');
    for (const s of [-1, 1]) { for (const z of [-0.95, 0.55]) b.rolle(0.05, 0.05, 3.3, '#a9b1b8', 'lack', [s * 1.25, 1.8, z], [0, 0, 0], 6); b.kasten(s * 1.05, 1.5, 0.5, 0.42, 1.3, 0.36, '#15181c', 'glatt'); for (const y of [1.2, 1.75]) b.rolle(0.15, 0.17, 0.05, '#3a4046', 'lack', [s * 1.05, y, 0.69], [H, 0, 0], 12); }
    b.kasten(0, 3.42, -0.2, 2.8, 0.12, 1.75, '#e2453c', 'stoff', 0, 0.05); b.kasten(0, 2.1, -0.98, 2.3, 1.7, 0.08, '#24405e', 'glatt'); b.rein(new THREE.TorusGeometry(0.5, 0.06, 6, 24), '#ff9ad5', 'leuchte', [0, 2.15, -0.92]); b.rein(new THREE.SphereGeometry(0.22, 10, 8), '#ffe08a', 'leuchte', [0, 2.15, -0.92], [0, 0, 0], [1, 1, 0.3]);
    for (let i = 0; i < 5; i++) { b.rolle(0.09, 0.12, 0.2, '#15181c', 'lack', [(i - 2) * 0.5, 3.24, 0.5], [0.5, 0, 0], 8); b.kugel(0.08, ['#ff7a6a', '#ffe08a', '#8ff0ea', '#ff9ad5', '#a9e6a2'][i]!, 'leuchte', [(i - 2) * 0.5, 3.14, 0.56]); }
    b.rolle(0.012, 0.014, 0.75, '#c4ccd2', 'lack', [0, 1.2, 0.35], [0, 0, 0], 5); b.kugel(0.04, '#15181c', 'glatt', [0, 1.6, 0.36]); b.rolle(0.2, 0.2, 0.18, '#d9402e', 'lack', [-0.55, 1.05, -0.5], [0, 0, 0], 12); b.rolle(0.2, 0.2, 0.02, '#f6efdc', 'glatt', [-0.55, 1.15, -0.5], [0, 0, 0], 12);
  } else {
    b.rein(new THREE.TorusGeometry(1.2, 0.09, 8, 34), '#5fe6e0', 'leuchte', [0, 0.16, 0], [H, 0, 0]);
    b.rein(new THREE.CylinderGeometry(0.5, 0.85, 0.5, 18), '#eef2f2', 'lack', [0, 0.35, 0]);
    bewegt(b, { art: 'y', p: [0, 0], tempo: 0.5, weite: 0 }, () => {
      for (let i = 0; i < 40; i++) { const u = i / 40; const [w, r] = [u * 12, 0.25 + Math.sin(u * Math.PI) * 1.05]; b.kugel(0.05 + (i % 3) * 0.02, ['#8ff0ea', '#ff9ad5', '#ffe08a'][i % 3]!, 'leuchte', [Math.cos(w) * r, 0.9 + u * 3.4, Math.sin(w) * r]); }
      const stern = Array.from({ length: 10 }, (_, i): P => { const w = (i * Math.PI) / 5; const r = i % 2 ? 0.28 : 0.68; return [Math.sin(w) * r, 4.9 + Math.cos(w) * r, 0]; });
      for (let i = 0; i < 10; i++) { const [p, q] = [stern[i]!, stern[(i + 1) % 10]!]; b.viereck(q, p, [0, 4.9, 0.16], [0, 4.9, 0.16], '#ffd86b', 'leuchte'); b.viereck(p, q, [0, 4.9, -0.16], [0, 4.9, -0.16], '#ffd86b', 'leuchte'); }
    });
  }
}

/** Ein Buckelwal, gut acht Meter lang, der Bauch gefurcht und hell. Er schaut nach +z. */
export function wal(b: Bauer) {
  const [dunkel, hell] = ['#33495a', '#d3dbdc'];
  b.rein(haut([[-3.9, 0.1, 0.14, 0, 0.25], [-3.2, 0.24, 0.3, 0, 0.18], [-2, 0.62, 0.68, 0, 0.06], [-0.4, 1.08, 1.05], [1, 1.2, 1.12, 0, -0.02], [2.3, 1.05, 0.92, 0, -0.06], [3.3, 0.72, 0.56, 0, -0.08], [4, 0.3, 0.2, 0, -0.06], [4.15, 0.08, 0.06, 0, -0.05]], 18, 'z'), dunkel, 'lack');
  // Der helle Bauch mit den Furchen liegt ein Stück tiefer und breiter als der Rumpf.
  b.rein(haut([[-1.4, 0.4, 0.3, 0, -0.42], [0, 0.88, 0.62, 0, -0.52], [1.4, 1, 0.68, 0, -0.54], [2.7, 0.84, 0.5, 0, -0.44], [3.7, 0.42, 0.24, 0, -0.28], [4, 0.12, 0.08, 0, -0.2]], 16, 'z'), hell, 'glatt');
  for (let i = -3; i <= 3; i++) strich(b, [i * 0.2, -1.2 + Math.abs(i) * 0.05, -0.2], [i * 0.15, -0.72 + Math.abs(i) * 0.02, 3.4], 0.025, '#a9b6ba', 'glatt', 4);
  b.rein(haut([[0, 0.06, 0.42], [0.22, 0.05, 0.24, 0, -0.1], [0.4, 0.02, 0.06, 0, -0.26]], 8), ton(dunkel, 0.85), 'lack', [0, 1.02, -1.3]);
  for (const s of [-1, 1]) {
    // Lange Brustflossen, ein Drittel so lang wie der ganze Wal.
    b.rein(haut([[0, 0.08, 0.36], [1, 0.07, 0.3, 0, -0.12], [2, 0.05, 0.2, 0, -0.35], [2.6, 0.02, 0.06, 0, -0.55]], 9), dunkel, 'lack', [s * 0.95, -0.45, 1.7], [0, 0, s * -2.05]);
    b.rein(haut([[0, 0.07, 0.34], [0.7, 0.06, 0.36, 0, -0.18], [1.35, 0.03, 0.12, 0, -0.55]], 9), dunkel, 'lack', [s * 0.05, 0.28, -3.8], [0, 0, s * -H]);
    b.kugel(0.075, '#10161a', 'lack', [s * 0.9, -0.12, 2.75]); b.kugel(0.022, '#ffffff', 'leuchte', [s * 0.955, -0.09, 2.79]);
  }
  for (let i = 0; i < 9; i++) b.kugel(0.05 + (i % 3) * 0.015, '#8fa0a8', 'glatt', [((i % 3) - 1) * 0.3, 0.62 - Math.floor(i / 3) * 0.13, 2.7 + Math.floor(i / 3) * 0.42]);
  b.kasten(-0.09, 1.0, 1.75, 0.08, 0.05, 0.22, '#1d2a33', 'glatt', 0.2); b.kasten(0.09, 1.0, 1.75, 0.08, 0.05, 0.22, '#1d2a33', 'glatt', -0.2);
}
