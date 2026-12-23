import * as THREE from 'three';
import { rng } from '../core/rng';
import { ton, type Bauer } from './bauer';
import type { Art } from './oberflaechen';
import type { Haus, Ladenart, Seite } from './welt';

const RAHMEN = '#f7f0e2';
const STEIN = '#b9b0a2';
const TUEREN = ['#2f7f86', '#9c3f4f', '#3f6fa8', '#b8692a', '#5b7a45', '#6b4f86'];

type Fassade = (u: number, y: number, d: number, su: number, sy: number, sd: number, f: string, art?: Art) => void;

/** Rechnet Angaben „so weit seitlich, so hoch, so weit vor der Wand" in Weltkoordinaten um. */
export function fassade(b: Bauer, h: { x: number; z: number; breite: number; tiefe: number }, seite: Seite): Fassade {
  return (u, y, d, su, sy, sd, f, art = 'glatt') => {
    if (seite === 's') b.kasten(h.x + u, y, h.z + h.tiefe / 2 + d, su, sy, sd, f, art);
    else if (seite === 'n') b.kasten(h.x - u, y, h.z - h.tiefe / 2 - d, su, sy, sd, f, art);
    else if (seite === 'o') b.kasten(h.x + h.breite / 2 + d, y, h.z - u, sd, sy, su, f, art);
    else b.kasten(h.x - h.breite / 2 - d, y, h.z + u, sd, sy, su, f, art);
  };
}

function fenster(w: Fassade, u: number, y: number, breit: number, hoch: number, laden: string | null, warm: boolean, kasten: string | null, fern = false) {
  const f = 0.09;
  if (fern) {
    w(u, y, 0.02, breit + 0.3, hoch + 0.3, 0.08, RAHMEN);
    w(u, y, 0.05, breit, hoch, 0.08, '#8fb4c4', warm ? 'fensterlicht' : 'glas');
    w(u, y, 0.08, 0.07, hoch, 0.06, RAHMEN);
    if (laden) for (const s of [-1, 1]) w(u + s * (breit / 2 + 0.36), y, 0.06, 0.44, hoch + 0.1, 0.06, laden, 'holz');
    return;
  }
  // Leibung dunkel, Glas zurückgesetzt, Rahmen davor: Die Tiefe macht aus einem aufgeklebten Rechteck ein Fenster.
  w(u, y, 0.01, breit + 0.3, hoch + 0.3, 0.06, ton(RAHMEN, 0.92), 'putz');
  w(u, y, 0.02, breit, hoch, 0.07, warm ? '#8fb4c4' : '#7c9fb3', warm ? 'fensterlicht' : 'glas');
  // Vorhang, halb zugezogen.
  w(u - breit * 0.36, y + 0.02, 0.055, breit * 0.2, hoch * 0.94, 0.02, '#e9dcc6', 'stoff');
  w(u + breit * 0.36, y + 0.02, 0.055, breit * 0.2, hoch * 0.94, 0.02, '#e9dcc6', 'stoff');
  for (const s of [-1, 1]) {
    w(u + (s * (breit + f)) / 2, y, 0.07, f, hoch + f, 0.09, RAHMEN);
    w(u, y + (s * (hoch + f)) / 2, 0.07, breit + f * 2, f, 0.09, RAHMEN);
  }
  w(u, y, 0.07, 0.055, hoch, 0.06, RAHMEN);
  w(u, y + hoch * 0.18, 0.07, breit, 0.05, 0.06, RAHMEN);
  w(u, y - hoch / 2 - 0.15, 0.13, breit + 0.42, 0.1, 0.26, STEIN, 'stein');
  w(u, y + hoch / 2 + 0.2, 0.07, breit + 0.36, 0.16, 0.12, ton(STEIN, 1.25), 'stein');
  if (laden) {
    for (const s of [-1, 1]) {
      const x = u + s * (breit / 2 + 0.36);
      w(x, y, 0.06, 0.44, hoch + 0.1, 0.06, laden, 'holz');
      w(x, y + hoch * 0.36, 0.1, 0.44, 0.07, 0.03, ton(laden, 0.8));
      w(x, y - hoch * 0.36, 0.1, 0.44, 0.07, 0.03, ton(laden, 0.8));
    }
  }
  if (kasten) {
    w(u, y - hoch / 2 - 0.02, 0.24, breit + 0.1, 0.2, 0.22, '#8a5a3a', 'holz');
    for (let i = 0; i < 5; i++) {
      const x = u + ((i - 2) * breit) / 4.6;
      w(x, y - hoch / 2 + 0.14, 0.24, 0.2, 0.16, 0.2, '#5f9a4a', 'laub');
      w(x + 0.03, y - hoch / 2 + 0.25, 0.27, 0.1, 0.1, 0.1, kasten);
    }
  }
}

function dachBauen(b: Bauer, h: Haus) {
  const v = 0.55;
  const [x0, x1, z0, z1] = [h.x - h.breite / 2 - v, h.x + h.breite / 2 + v, h.z - h.tiefe / 2 - v, h.z + h.tiefe / 2 + v];
  const y = h.hoehe - 0.05;
  const art: Art = h.farbe === '#8ecbae' || h.farbe === '#a9c0e0' || h.wand === 'ziegel' ? 'schiefer' : 'dach';
  const f = h.dachfarbe;
  const hell = ton(f, 1.12);
  const d = 0.17;
  const rinne = '#8d8f92';
  // Dachkasten: eine helle Traufe rundum, darunter ein schmales Gesims.
  b.kasten(h.x, y - 0.06, h.z, h.breite + v * 2, 0.16, h.tiefe + v * 2, RAHMEN, 'holz');
  b.kasten(h.x, y - 0.24, h.z, h.breite + 0.3, 0.22, h.tiefe + 0.3, ton(RAHMEN, 0.94), 'stein');
  b.kasten(h.x, y + 0.03, z1 + 0.06, h.breite + v * 2, 0.12, 0.14, rinne);
  if (h.dach === 'sattel') {
    const hoch = h.tiefe * 0.46;
    const m = h.z;
    b.viereck([x0, y + d, z1], [x1, y + d, z1], [x1, y + hoch + d, m], [x0, y + hoch + d, m], f, art);
    b.viereck([x1, y + d, z0], [x0, y + d, z0], [x0, y + hoch + d, m], [x1, y + hoch + d, m], f, art);
    for (const [x, s] of [[h.x - h.breite / 2, -1], [h.x + h.breite / 2, 1]] as const) {
      const [a, e] = s > 0 ? [z1 - v, z0 + v] : [z0 + v, z1 - v];
      b.viereck([x, y, a], [x, y, e], [x, y + hoch - 0.2, m], [x, y + hoch - 0.2, m], h.farbe, h.wand === 'putz' ? 'putz' : h.wand);
      const xr = x + s * v;
      const [p, q] = s > 0 ? [z1, z0] : [z0, z1];
      // Ortgang: das helle Brett am Giebelrand.
      b.viereck([xr, y - 0.08, p], [xr, y + d, p], [xr, y + hoch + d, m], [xr, y + hoch - 0.14, m], RAHMEN, 'holz');
      b.viereck([xr, y + d, q], [xr, y - 0.08, q], [xr, y + hoch - 0.14, m], [xr, y + hoch + d, m], RAHMEN, 'holz');
      b.rolle(0.34, 0.34, 0.12, RAHMEN, 'glatt', [x + s * 0.02, y + hoch * 0.45, m], [0, 0, Math.PI / 2], 14).rolle(0.25, 0.25, 0.14, '#7c9fb3', 'fensterlicht', [x + s * 0.02, y + hoch * 0.45, m], [0, 0, Math.PI / 2], 14);
    }
    b.kasten(h.x, y + hoch + d + 0.02, m, h.breite + v * 2 + 0.06, 0.16, 0.3, hell, 'stein');
  } else if (h.dach === 'giebel') {
    const hoch = h.breite * 0.5;
    const m = h.x;
    b.viereck([x1, y + d, z1], [x1, y + d, z0], [m, y + hoch + d, z0], [m, y + hoch + d, z1], f, art);
    b.viereck([x0, y + d, z0], [x0, y + d, z1], [m, y + hoch + d, z1], [m, y + hoch + d, z0], f, art);
    const zg = z1 - v;
    b.viereck([x0 + v, y, zg], [x1 - v, y, zg], [m, y + hoch - 0.2, zg], [m, y + hoch - 0.2, zg], h.farbe, h.wand === 'putz' ? 'putz' : h.wand);
    b.viereck([x0, y - 0.08, z1], [m, y + hoch - 0.16, z1], [m, y + hoch + d, z1], [x0, y + d, z1], RAHMEN, 'holz');
    b.viereck([m, y + hoch - 0.16, z1], [x1, y - 0.08, z1], [x1, y + d, z1], [m, y + hoch + d, z1], RAHMEN, 'holz');
    b.kasten(m, y + hoch + d + 0.02, h.z, 0.3, 0.16, h.tiefe + v * 2 + 0.06, hell, 'stein');
    fenster(fassade(b, h, 's'), 0, y + hoch * 0.36, 0.95, 1.05, null, true, null);
  } else {
    const hoch = Math.min(h.breite, h.tiefe) * 0.42;
    const e = h.tiefe / 2 + v;
    const [l, r] = [x0 + e, x1 - e];
    const m = h.z;
    const o = y + hoch + d;
    b.viereck([x0, y + d, z1], [x1, y + d, z1], [r, o, m], [l, o, m], f, art);
    b.viereck([x1, y + d, z0], [x0, y + d, z0], [l, o, m], [r, o, m], f, art);
    b.viereck([x1, y + d, z1], [x1, y + d, z0], [r, o, m], [r, o, m], f, art);
    b.viereck([x0, y + d, z0], [x0, y + d, z1], [l, o, m], [l, o, m], f, art);
    b.kasten(h.x, o + 0.02, m, Math.max(0.4, r - l) + 0.2, 0.16, 0.3, hell, 'stein');
  }
}

/** Ein Zeichen als kleines Modell statt Schrift: Das versteht auch, wer noch nicht liest. */
function ladenschild(b: Bauer, art: Ladenart, x: number, y: number, z: number) {
  b.kasten(x, y, z, 1.5, 0.95, 0.1, '#5a3b28', 'holz').kasten(x, y, z + 0.03, 1.32, 0.77, 0.1, '#f3e6c8', 'holz');
  const v = z + 0.14;
  if (art === 'brot') {
    b.kapsel(0.13, 0.42, '#c98a45', 'sand', [x, y, v], [0, 0, 1.25]);
    for (const i of [-1, 0, 1]) b.kasten(x + i * 0.14, y + i * 0.05, v + 0.11, 0.035, 0.16, 0.04, '#f1d29a');
  } else if (art === 'eis') {
    b.rein(new THREE.ConeGeometry(0.15, 0.42, 12), '#d79a55', 'ziegel', [x, y - 0.15, v], [Math.PI, 0, 0]);
    b.kugel(0.17, '#f7a8c0', 'glatt', [x - 0.09, y + 0.12, v]).kugel(0.17, '#fff3dc', 'glatt', [x + 0.1, y + 0.13, v]).kugel(0.16, '#8fd6b8', 'glatt', [x, y + 0.27, v]);
  } else if (art === 'blume') {
    for (let i = 0; i < 6; i++) b.kugel(0.11, '#e5588a', 'glatt', [x + Math.cos(i * 1.047) * 0.17, y + Math.sin(i * 1.047) * 0.17, v], [1, 1, 0.4]);
    b.kugel(0.1, '#ffd23c', 'glatt', [x, y, v + 0.04]);
  } else if (art === 'buch') {
    b.kasten(x - 0.2, y, v, 0.38, 0.46, 0.06, '#c0453d', 'stoff', 0.2).kasten(x + 0.2, y, v, 0.38, 0.46, 0.06, '#c0453d', 'stoff', -0.2);
    b.kasten(x - 0.19, y + 0.01, v + 0.05, 0.33, 0.4, 0.05, '#fffaf0', 'glatt', 0.2).kasten(x + 0.19, y + 0.01, v + 0.05, 0.33, 0.4, 0.05, '#fffaf0', 'glatt', -0.2);
  } else if (art === 'fisch') {
    b.kugel(0.2, '#4f9fc8', 'schiefer', [x - 0.06, y, v], [1.7, 0.85, 0.5]).rein(new THREE.ConeGeometry(0.2, 0.26, 3), '#3f86a8', 'glatt', [x + 0.38, y, v], [0, 0, Math.PI / 2], [1, 1, 0.4]).kugel(0.035, '#ffffff', 'glatt', [x - 0.27, y + 0.05, v + 0.08]);
  } else {
    b.kasten(x, y, v, 0.62, 0.12, 0.08, '#8f98a3', 'stein', 0, 0);
    for (const s of [-1, 1]) b.rein(new THREE.TorusGeometry(0.12, 0.05, 8, 14, 4.7), '#8f98a3', 'stein', [x + s * 0.36, y, v], [0, 0, s > 0 ? -2.35 : 0.8]);
  }
}

export function markise(b: Bauer, x: number, y: number, z: number, breit: number, tief: number, farbe: string) {
  const n = Math.max(4, Math.round(breit / 0.42));
  for (let i = 0; i < n; i++) {
    const [a, e] = [x - breit / 2 + (i * breit) / n, x - breit / 2 + ((i + 1) * breit) / n];
    const f = i % 2 ? '#fbf3e4' : farbe;
    b.viereck([a, y - 0.5, z + tief], [e, y - 0.5, z + tief], [e, y, z], [a, y, z], f, 'stoff');
    b.viereck([a, y - 0.74, z + tief], [e, y - 0.74, z + tief], [e, y - 0.5, z + tief], [a, y - 0.5, z + tief], f, 'stoff');
  }
}

/** `fern`: Häuser, an die man nie herankommt, sparen sich den Kleinkram. */
export function hausBauen(b: Bauer, h: Haus, nr: number, fern = false) {
  const z = rng(`haus${nr}`);
  const wandart: Art = h.wand;
  const w = h.wand === 'holz' ? ton(h.farbe, 1.12) : h.farbe;
  b.kasten(h.x, h.hoehe / 2, h.z, h.breite, h.hoehe, h.tiefe, w, wandart);
  // Sockel und Ecksteine.
  b.kasten(h.x, 0.27, h.z, h.breite + 0.18, 0.54, h.tiefe + 0.18, STEIN, 'stein');
  if (h.wand === 'putz' && !fern) {
    for (const s of [-1, 1]) for (let y = 0.8, i = 0; y < h.hoehe - 0.5; y += 0.46, i++) {
      const g = i % 2 ? 0.5 : 0.34;
      b.kasten(h.x + s * (h.breite / 2 - g / 2 + 0.04), y, h.z + h.tiefe / 2 - 0.1, g, 0.4, 0.3, ton(STEIN, 1.3), 'stein');
    }
  }
  // Stockwerksband.
  for (let g = 1; g < h.geschosse; g++) b.kasten(h.x, g * 3.2 + 0.02, h.z, h.breite + 0.14, 0.18, h.tiefe + 0.14, ton(RAHMEN, 0.95), 'stein');
  dachBauen(b, h);

  const laden = h.wand === 'ziegel' ? '#3f5a4a' : ton(h.dachfarbe, 0.92);
  const blumen = [null, '#e5588a', '#ffd23c', '#d2504a'];
  // Die Tür: im Norden sähe sie niemand, dann ist im Süden die Gartentür.
  const vorn: Seite = h.tuer === 'n' ? 's' : h.tuer;
  for (const seite of ['s', 'o', 'w'] as const) {
    const wand = fassade(b, h, seite);
    const lang = seite === 's' ? h.breite : h.tiefe;
    for (let g = 0; g < h.geschosse; g++) {
      const y = 1.72 + g * 3.2;
      const mitTuer = g === 0 && seite === vorn;
      const mitLaden = g === 0 && seite === 's' && h.laden;
      if (mitLaden && h.laden) {
        const werk = h.laden === 'werkstatt';
        const u = werk ? -1.3 : -1.55;
        if (werk) {
          // Rolltor, halb offen: dahinter Dunkel und ein Regal.
          wand(u, 1.45, 0.02, 4.4, 2.7, 0.08, '#2b2a2e');
          wand(u, 2.35, 0.08, 4.4, 0.95, 0.1, '#9aa5ad', 'schiefer');
          wand(u, 1.0, 0.07, 3.6, 0.08, 0.05, '#8a5a3a', 'holz');
          for (let i = 0; i < 6; i++) wand(u - 1.5 + i * 0.6, 1.2, 0.08, 0.26, 0.32, 0.06, ['#d2504a', '#e0a030', '#3f86a8'][i % 3]!);
          for (const s of [-1, 1]) wand(u + s * 2.3, 1.45, 0.08, 0.22, 2.9, 0.16, RAHMEN, 'holz');
        } else {
          wand(u, 1.45, 0.03, 4.3, 1.9, 0.08, '#8fb4c4', 'fensterlicht');
          for (let i = -2; i <= 2; i++) wand(u + i * 1.06, 1.45, 0.08, 0.1, 1.95, 0.1, ton(h.dachfarbe, 0.9), 'holz');
          for (const s of [-1, 1]) wand(u, 1.45 + s * 0.98, 0.08, 4.45, 0.13, 0.12, ton(h.dachfarbe, 0.9), 'holz');
          wand(u, 0.42, 0.12, 4.4, 0.3, 0.24, '#8a5a3a', 'holz');
          for (let i = 0; i < 7; i++) wand(u - 1.8 + i * 0.6, 0.76, 0.07, 0.32, 0.36 + (i % 3) * 0.12, 0.05, ['#d2504a', '#f3e3c3', '#e0a030', '#5f9a4a'][i % 4]!);
          markise(b, h.x + u, 2.92, h.z + h.tiefe / 2 + 0.05, 4.7, 1.15, h.laden === 'brot' ? '#c0653a' : h.laden === 'eis' ? '#e58fae' : h.laden === 'buch' ? '#3f6fa8' : h.laden === 'fisch' ? '#3f86a8' : '#5b8a4a');
        }
        ladenschild(b, h.laden, h.x + (werk ? 2.9 : 2.2), 3.1, h.z + h.tiefe / 2 + 0.12);
      }
      const n = lang > 8 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * (lang / n) * 0.98;
        if (mitLaden && (u < 1 || h.laden === 'werkstatt')) continue;
        if (mitTuer && (mitLaden ? u > 1 : i === Math.floor((n - 1) / 2))) continue;
        fenster(wand, u, y, 1.12, 1.35, g === 0 && seite !== 's' ? null : laden, z.zahl() < 0.62, z.zahl() < 0.4 ? blumen[1 + Math.floor(z.zahl() * 3)]! : null, fern);
      }
      if (mitTuer) {
        const u = mitLaden ? (h.laden === 'werkstatt' ? 2.7 : lang * 0.33) : (Math.floor((n - 1) / 2) - (n - 1) / 2) * (lang / n) * 0.98;
        const f = TUEREN[nr % TUEREN.length]!;
        wand(u, 1.3, 0.04, 1.5, 2.55, 0.14, RAHMEN, 'holz');
        wand(u, 1.22, 0.1, 1.12, 2.3, 0.1, f, 'holz');
        wand(u, 1.85, 0.16, 0.7, 0.62, 0.04, '#8fb4c4', 'fensterlicht');
        wand(u, 0.75, 0.16, 0.72, 0.8, 0.04, ton(f, 0.82), 'holz');
        wand(u + 0.42, 1.2, 0.2, 0.08, 0.08, 0.1, '#e6b93c', 'lack');
        wand(u, 0.09, 0.5, 1.9, 0.18, 0.95, STEIN, 'stein');
        if (!mitLaden) {
          wand(u, 2.86, 0.45, 2, 0.12, 0.95, h.dachfarbe, 'dach');
          for (const s of [-1, 1]) wand(u + s * 0.86, 2.6, 0.32, 0.09, 0.5, 0.6, RAHMEN, 'holz');
        }
        // Lampe neben der Tür und eine Fußmatte.
        wand(u - 1, 2.1, 0.16, 0.16, 0.28, 0.2, '#ffe2a0', 'leuchte');
        wand(u, 0.19, 0.55, 0.8, 0.03, 0.5, '#8a6a48', 'stoff');
      }
    }
  }
  // Schornstein mit Kappe, Regenrohr, Balkon bei den hohen.
  const sx = h.x + h.breite * (z.zahl() < 0.5 ? -0.27 : 0.27);
  const sz = h.z - h.tiefe * 0.16;
  b.kasten(sx, h.hoehe + 2.1, sz, 0.8, 3.4, 0.7, '#a9604a', 'ziegel').kasten(sx, h.hoehe + 3.85, sz, 1, 0.16, 0.9, STEIN, 'stein');
  for (const s of [-0.18, 0.18]) b.rolle(0.12, 0.14, 0.34, '#8a4a33', 'glatt', [sx + s, h.hoehe + 4.1, sz], [0, 0, 0], 8);
  b.rolle(0.06, 0.06, h.hoehe - 0.2, '#8d8f92', 'glatt', [h.x + h.breite / 2 + 0.12, h.hoehe / 2, h.z + h.tiefe / 2 + 0.08], [0, 0, 0], 8);
  if (h.geschosse >= 3 && !h.laden) {
    const wand = fassade(b, h, 's');
    wand(0, 3.35, 0.6, 3.2, 0.16, 1.2, STEIN, 'stein');
    for (let i = 0; i <= 10; i++) wand(-1.55 + i * 0.31, 3.85, 1.15, 0.05, 0.85, 0.05, '#4a5058');
    wand(0, 4.3, 1.15, 3.24, 0.08, 0.1, '#4a5058');
  }
}
