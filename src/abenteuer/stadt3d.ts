import * as THREE from 'three';
import { rng } from '../core/rng';
import { Bauer, ton } from './bauer';
import { hausBauen, markise } from './haus3d';
import type { Art, Werkstoffe } from './oberflaechen';
import { KARUSSELL, RAD, gondel, pferd } from './rummel';
import { BRUECKE_X, PFEILER, SEGLER } from './boot';
import { inselBauen } from './insel3d';
import { zierdeBauen } from './zierde3d';
import { FAHRBAHN, GEHWEG, RING, STRASSEN, type Baumart, type Haus, type Zone } from './welt';

/**
 * Die ganze Stadt aus den Daten von `stadt.ts`: Boden, Straßen, Häuser, alles, was herumsteht, und was dahinter liegt.
 * Fest Stehendes wird je Stadtstück zu einem Körper verschmolzen, Bäume und Gras sind Instanzen. Einzeln bleibt nur,
 * was sich bewegt.
 */

const STEIN = '#b9b0a2';
const HOLZ = '#a9784e';
const METALL = '#59626c';
const WEISS = '#f1ede0';
const GRUEN = ['#6b9a4c', '#7aa853', '#5c8c46', '#86ac58'];
const UFER = 54.6;

/** Dunkel an Hauswänden, trocken an Wegrändern: eine Karte über den ganzen Boden. */
function bodenkarte(zone: Zone): THREE.DataTexture {
  const n = 512;
  const d = new Uint8Array(n * n * 4);
  const ao = new Float32Array(n * n);
  const dick = [...zone.haeuser, ...zone.sperren.filter((s) => s.art !== 'wasser' && s.art !== 'teich' && s.art !== 'tor')];
  const m = 160 / n;
  for (const k of dick) {
    const rand = Math.min(2.4, 0.5 + k.hoehe * 0.32);
    const [i0, i1] = [k.x - k.breite / 2 - rand, k.x + k.breite / 2 + rand].map((x) => Math.round((x + 80) / m)) as [number, number];
    const [j0, j1] = [k.z - k.tiefe / 2 - rand, k.z + k.tiefe / 2 + rand].map((z) => Math.round((z + 80) / m)) as [number, number];
    for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) {
      const [x, z] = [i * m - 80, j * m - 80];
      const w = Math.hypot(Math.max(0, Math.abs(x - k.x) - k.breite / 2), Math.max(0, Math.abs(z - k.z) - k.tiefe / 2));
      ao[j * n + i] = Math.max(ao[j * n + i]!, 0.42 * (1 - w / rand) ** 2 * (w < rand ? 1 : 0));
    }
  }
  for (const b of zone.baeume) {
    const r = 2 * b.groesse;
    for (let j = Math.round((b.z - r + 80) / m); j <= (b.z + r + 80) / m; j++) for (let i = Math.round((b.x - r + 80) / m); i <= (b.x + r + 80) / m; i++) {
      const w = Math.hypot(i * m - 80 - b.x, j * m - 80 - b.z) / r;
      if (w < 1 && i >= 0 && j >= 0 && i < n && j < n) ao[j * n + i] = Math.max(ao[j * n + i]!, 0.26 * (1 - w * w));
    }
  }
  const wege = [...STRASSEN, ...zone.flaechen.filter((f) => f.art !== 'rasen')];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, z] = [i * m - 80, j * m - 80];
    let trocken = 0;
    for (const s of wege) {
      const w = Math.hypot(Math.max(0, Math.abs(x - s.x) - s.breite / 2), Math.max(0, Math.abs(z - s.z) - s.tiefe / 2));
      if (w < 2.6) trocken = Math.max(trocken, 1 - w / 2.6);
    }
    d.set([255 * (1 - ao[j * n + i]!), 255 * trocken * 0.7, 0, 255], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function flach(b: Bauer, x: number, z: number, breite: number, tiefe: number, y: number, f: string, art: Art) {
  b.viereck([x - breite / 2, y, z + tiefe / 2], [x + breite / 2, y, z + tiefe / 2], [x + breite / 2, y, z - tiefe / 2], [x - breite / 2, y, z - tiefe / 2], f, art);
}

function bodenBauen(b: Bauer, zone: Zone) {
  // Wiese in Stücken: ein einziges Riesenviereck hätte in der Ferne zu grobe Muster-Ableitungen.
  for (let x = -160; x < 56; x += 24) for (let z = -160; z < 100; z += 20) {
    const r = Math.min(UFER, x + 24);
    b.viereck([x, 0, z + 20], [r, 0, z + 20], [r, 0, z], [x, 0, z], '#86a95e', 'gras');
  }
  for (const s of STRASSEN) flach(b, s.x, s.z, s.breite, s.tiefe, 0.02, '#8d8f94', 'asphalt');
  // Gehwege mit Bordstein: je Block ein Rahmen, dazu einer außen um den Ring.
  const rahmen = (x0: number, z0: number, x1: number, z1: number, innen: boolean) => {
    const g = GEHWEG;
    const [mx, mz, bx, bz] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
    const v = innen ? 1 : -1;
    const [lx, lz] = innen ? [bx, bz - g * 2] : [bx + g * 2, bz];
    for (const s of [-1, 1]) {
      flach(b, mx, mz + (s * bz) / 2 - s * v * (g / 2), lx, g, 0.07, '#c3bcae', 'platten');
      flach(b, mx + (s * bx) / 2 - s * v * (g / 2), mz, g, lz, 0.07, '#c3bcae', 'platten');
      b.kasten(mx, 0.05, mz + (s * bz) / 2, bx, 0.11, 0.2, '#d8d2c4', 'stein').kasten(mx + (s * bx) / 2, 0.05, mz, 0.2, 0.11, bz, '#d8d2c4', 'stein');
      // Rinne aus Pflaster an der Kante.
      flach(b, mx, mz + (s * bz) / 2 + s * v * 0.26, bx + (innen ? 0.7 : -0.7), 0.34, 0.03, '#8f8b84', 'pflaster');
      flach(b, mx + (s * bx) / 2 + s * v * 0.26, mz, 0.34, bz + (innen ? 0.7 : -0.7), 0.031, '#8f8b84', 'pflaster');
    }
  };
  const [i, a] = [FAHRBAHN, RING - FAHRBAHN];
  rahmen(i, -a, a, -i, true);
  rahmen(i, i, a, a, true);
  rahmen(-a, i, -i, a, true);
  rahmen(-a, -a, -i, -i, true);
  rahmen(-RING - FAHRBAHN, -RING - FAHRBAHN, RING + FAHRBAHN, RING + FAHRBAHN, false);

  // Fahrbahnmarkierung.
  for (let w = 8.5; w < 36; w += 2.6) for (const s of [-1, 1]) {
    flach(b, s * w, 0, 1.3, 0.14, 0.03, WEISS, 'asphalt');
    flach(b, 0, s * w, 0.14, 1.3, 0.03, WEISS, 'asphalt');
  }
  for (let w = -40; w <= 40; w += 2.6) {
    if (Math.abs(w) < 6) continue;
    for (const s of [-1, 1]) {
      flach(b, w, s * RING, 1.3, 0.14, 0.03, WEISS, 'asphalt');
      flach(b, s * RING, w, 0.14, 1.3, 0.03, WEISS, 'asphalt');
    }
  }
  const zebra = (x: number, z: number, quer: boolean) => {
    for (let k = 0; k < 7; k++) {
      const o = -3.6 + k * 1.2;
      flach(b, quer ? x : x + o, quer ? z + o : z, quer ? 1.8 : 0.58, quer ? 0.58 : 1.8, 0.032, WEISS, 'asphalt');
    }
  };
  for (const s of [-1, 1]) {
    zebra(s * 6.1, 0, true);
    zebra(0, s * 6.1, false);
    zebra(s * 36, 0, true);
    zebra(0, s * 36, false);
    zebra(0, s * RING, true);
    zebra(s * RING, 0, false);
  }
  // Gullydeckel und Flicken: Kleinkram, der eine Straße alt genug aussehen lässt.
  for (const [x, z] of [[3.6, -14], [-3.6, 20], [16, 3.5], [-24, -3.5], [38.6, 20], [-38.6, -14], [18, -38.6]] as const) b.rolle(0.36, 0.36, 0.02, '#5a5b60', 'platten', [x, 0.03, z]);
  for (const [x, z, p, q] of [[2, -24, 1.6, 2.4], [-20, 2, 2.6, 1.4], [41, -10, 1.8, 2.8], [-10, 43, 3, 1.5], [28, -1.6, 2, 1.2]] as const) flach(b, x, z, p, q, 0.024, '#7c7e84', 'asphalt');

  for (const f of zone.flaechen) {
    const [farbe, art, y] = { platten: ['#c9c2b3', 'platten', 0.045], pflaster: ['#b3a795', 'pflaster', 0.05], sand: ['#d6bd8c', 'sand', 0.03], steg: ['#a88058', 'holz', 0.08], rasen: ['#7cab58', 'gras', 0.03] }[f.art] as [string, Art, number];
    if (f.art === 'steg') {
      b.kasten(f.x, 0.02, f.z, f.breite, 0.14, f.tiefe, farbe, 'holz');
      for (let x = f.x - f.breite / 2 + 0.4; x < f.x + f.breite / 2; x += 1.6) for (const s of [-1, 1]) b.rolle(0.13, 0.13, 2, '#7a5a3c', 'rinde', [x, -0.2, f.z + s * (f.tiefe / 2 - 0.1)], [0, 0, 0], 8);
      continue;
    }
    if (f.art === 'sand') {
      // Kein Lineal: Die Kante eines Trampelpfads läuft in Wellen.
      const [n, m] = [Math.max(2, Math.round(f.breite / 0.5)), Math.max(2, Math.round(f.tiefe / 0.5))];
      const p = (i: number, j: number): [number, number, number] => {
        const [x, zz] = [f.x - f.breite / 2 + (i / n) * f.breite, f.z + f.tiefe / 2 - (j / m) * f.tiefe];
        const w = (a: number) => Math.sin(a * 1.1) * 0.12 + Math.sin(a * 2.3 + 1) * 0.07;
        return [x + (i === 0 ? w(zz) : i === n ? -w(zz + 5) : 0), y, zz + (j === 0 ? w(x + 2) : j === m ? -w(x + 9) : 0)];
      };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.viereck(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), farbe, art);
      continue;
    }
    flach(b, f.x, f.z, f.breite, f.tiefe, y, farbe, art);
    if (f.art === 'pflaster' && f.breite > 10) for (const s of [-1, 1]) {
      flach(b, f.x, f.z + s * (f.tiefe / 2 - 0.25), f.breite, 0.5, y + 0.006, '#cfc7b8', 'platten');
      flach(b, f.x + s * (f.breite / 2 - 0.25), f.z, 0.5, f.tiefe, y + 0.007, '#cfc7b8', 'platten');
    }
  }
}

/** Büsche, Kisten, Bänke, Buden: alles, was im Weg stehen kann. */
function dingeBauen(b: Bauer, l: Bauer, zone: Zone) {
  const z = rng('dinge');
  const q = () => z.zahl();
  const busch = (x: number, y: number, zz: number, r: number, f = GRUEN[Math.floor(q() * 4)]!) => l.rein(new THREE.IcosahedronGeometry(r, 1), ton(f, 1.06), 'laub', [x, y, zz], [q() * 6, q() * 6, 0], [1, 0.92, 1], ton(f, 0.62));
  const bluete = (x: number, y: number, zz: number, f: string) => {
    b.rolle(0.012, 0.012, y, '#5c8c46', 'glatt', [x, y / 2, zz], [0, 0, 0], 4).kugel(0.075, f, 'glatt', [x, y, zz], [1, 0.6, 1]).kugel(0.032, '#f3d36a', 'glatt', [x, y + 0.035, zz]);
  };
  const BLUETEN = ['#e0708f', '#f0c040', '#f7f0e2', '#a87cc8', '#e0613f'];

  for (const s of zone.sperren) {
    const { x, z: zz, breite: br, tiefe: t, hoehe: h } = s;
    const laengs = br >= t;
    const lang = laengs ? br : t;
    const f = s.farbe ?? '#3f7fb8';
    switch (s.art) {
      case 'zaun': {
        for (const y of [0.36, 0.8]) b.kasten(x, y, zz, laengs ? lang : 0.06, 0.1, laengs ? 0.06 : lang, '#e6dfcf', 'holz');
        for (let d = -lang / 2 + 0.1; d < lang / 2; d += 0.24) {
          const [px, pz] = [x + (laengs ? d : 0), zz + (laengs ? 0.05 : d)];
          b.kasten(px, 0.52, pz, laengs ? 0.15 : 0.04, 0.96, laengs ? 0.04 : 0.15, '#f5efe1', 'holz').kasten(px, 1.0, pz, 0.106, 0.106, 0.04, '#f5efe1', 'holz');
        }
        const zurWand = Math.sign(zz);
        for (let d = -lang / 2 + 0.2; d < lang / 2; d += 0.26) bluete(x + d + q() * 0.1, 0.24 + q() * 0.22, zz + zurWand * (0.3 + q() * 0.5), BLUETEN[Math.floor(q() * 5)]!);
        for (let d = -lang / 2 + 0.4; d < lang / 2; d += 0.8) busch(x + d, 0.15, zz + zurWand * (0.45 + q() * 0.3), 0.22 + q() * 0.08);
        break;
      }
      case 'hecke':
        for (let d = -lang / 2 + 0.35; d <= lang / 2 - 0.2; d += 0.55) for (const y of [0.42, 1.12]) {
          const o = (q() - 0.5) * 0.12;
          busch(x + (laengs ? d : o), y, zz + (laengs ? o : d), 0.52 + q() * 0.08, GRUEN[2]!);
        }
        break;
      case 'tonnen':
        for (const [v, c] of [[-1, '#4f7f58'], [1, '#52688a']] as const) {
          const px = x + v * 0.56;
          b.kasten(px, 0.62, zz, 0.92, 1.1, 0.95, c, 'stoff').kasten(px, 1.22, zz, 1.02, 0.13, 1.08, ton(c, 0.7), 'glatt').kasten(px, 1.13, zz + 0.53, 0.5, 0.06, 0.08, '#2b2d36');
          b.kasten(px, 0.72, zz + 0.48, 0.42, 0.32, 0.02, WEISS, 'glatt');
          for (const r of [-0.3, 0.3]) b.rolle(0.1, 0.1, 0.08, '#2b2d36', 'glatt', [px + r, 0.1, zz + 0.46], [0, 0, Math.PI / 2], 10);
        }
        break;
      case 'kiste': {
        const c = s.farbe ?? HOLZ;
        if (h > 2) {
          // Hohe „Kisten" sind Container oder Stapel: Jede Lage ist einzeln zu sehen.
          const n = Math.round(h / 1.2);
          for (let k = 0; k < n; k++) kistenLage(b, x, (k + 0.5) * (h / n), zz, br, h / n, t, k % 2 && !s.farbe ? ton(c, 0.88) : c, !!s.farbe);
        } else kistenLage(b, x, h / 2, zz, br, h, t, c, !!s.farbe && h > 1);
        break;
      }
      case 'bank': {
        const n = laengs;
        const latte = (d: number, y: number, kipp: number) => (n ? b.kasten(x, y, zz + d, br, 0.05, 0.14, '#b07c4e', 'holz', 0, kipp) : b.kasten(x + d, y, zz, 0.14, 0.05, t, '#b07c4e', 'holz'));
        for (const d of [-0.18, 0, 0.18]) latte(d, 0.5, 0);
        const lehne = zz < -40 || !n ? -1 : -1;
        for (const y of [0.72, 0.9]) { if (n) b.kasten(x, y, zz + lehne * 0.31, br, 0.13, 0.05, '#b07c4e', 'holz', 0, 0.12); else b.kasten(x + (x < 0 ? -0.31 : 0.31), y, zz, 0.05, 0.13, t, '#b07c4e', 'holz'); }
        for (const e of [-1, 1]) n ? b.kasten(x + e * (br / 2 - 0.2), 0.26, zz, 0.08, 0.5, 0.5, METALL) : b.kasten(x, 0.26, zz + e * (t / 2 - 0.2), 0.5, 0.5, 0.08, METALL);
        break;
      }
      case 'stand': {
        b.kasten(x, 0.5, zz + 0.3, br - 0.3, 1, t - 0.8, '#a9784e', 'holz').kasten(x, 1.02, zz + 0.3, br - 0.1, 0.07, t - 0.6, '#c79a68', 'holz');
        for (const e of [-1, 1]) for (const g of [-1, 1]) b.rolle(0.05, 0.05, 2.5, '#e6dfcf', 'holz', [x + e * (br / 2 - 0.12), 1.25, zz + g * (t / 2 - 0.12)], [0, 0, 0], 8);
        markise(b, x, 3, zz - 0.1, br + 0.5, t / 2 + 0.75, f);
        markise(b, x, 3, zz - 0.12, br + 0.5, 0.05, f);
        // Auslage in schrägen Steigen.
        const ware = f === '#3f8f5f' ? [['#d2504a', 0.1], ['#e0a030', 0.1], ['#7aa853', 0.1]] : f === '#e0523f' ? [['#c98a45', 0.13], ['#e6c98a', 0.12], ['#a9603a', 0.11]] : [['#e0708f', 0.09], ['#a87cc8', 0.09], ['#f7f0e2', 0.09]];
        ware.forEach(([c, r], k) => {
          const px = x + (k - 1) * (br / 3.2);
          b.kasten(px, 1.12, zz + 0.42, br / 3.6, 0.12, 0.8, '#8a5a3a', 'holz', 0, 0.22);
          for (let i = 0; i < 12; i++) b.kugel(r as number, ton(c as string, 0.9 + q() * 0.25), 'glatt', [px - 0.32 + (i % 4) * 0.21, 1.27 - Math.floor(i / 4) * 0.055, zz + 0.2 + Math.floor(i / 4) * 0.22]);
        });
        b.kasten(x + br / 2 - 0.45, 1.22, zz + 0.05, 0.34, 0.34, 0.26, '#6d737a', 'lack');
        break;
      }
      case 'brunnen': {
        b.rein(new THREE.CylinderGeometry(2.2, 2.3, 0.72, 8, 1, true), STEIN, 'stein', [x, 0.36, zz], [0, Math.PI / 8, 0]);
        b.rein(new THREE.TorusGeometry(2.12, 0.16, 6, 8), '#d3ccbd', 'stein', [x, 0.74, zz], [Math.PI / 2, 0, Math.PI / 8]);
        b.rolle(0.42, 0.6, 0.9, STEIN, 'stein', [x, 0.5, zz], [0, 0, 0], 12).rolle(0.95, 0.3, 0.3, '#d3ccbd', 'stein', [x, 1.05, zz], [0, 0, 0], 16);
        break;
      }
      case 'bude': {
        const ost = x > 48;
        b.kasten(x, h / 2, zz, br, h, t, f, 'holz').kasten(x, 0.15, zz, br + 0.12, 0.3, t + 0.12, STEIN, 'stein');
        b.kasten(x, h + 0.08, zz, br + 0.5, 0.18, t + 0.5, WEISS, 'holz');
        b.rein(new THREE.ConeGeometry(Math.max(br, t) * 0.78, 1, 4), ton(f, 0.85), 'schiefer', [x, h + 0.66, zz], [0, Math.PI / 4, 0], [1, 1, t / br]);
        b.kasten(x, 1.65, zz + t / 2 + 0.02, br - 0.7, 1.05, 0.05, '#33303a').kasten(x, 1.1, zz + t / 2 + 0.16, br - 0.4, 0.08, 0.42, '#c79a68', 'holz');
        markise(b, x, 2.75, zz + t / 2, br + 0.3, 0.95, f);
        for (let i = 0; i < 5; i++) b.kugel(0.13, ost ? '#4f9fc8' : ['#f7a8c0', '#ffffff', '#a8d8f0'][i % 3]!, 'laub', [x - 0.9 + i * 0.45, 1.5, zz + t / 2 + 0.1], [1, 1.25, 1]);
        for (let i = 0; i < 9; i++) b.kugel(0.055, ['#ffd98a', '#ff9a8a', '#a8e0ff'][i % 3]!, 'leuchte', [x - br / 2 + (i * br) / 8, h - 0.05, zz + t / 2 + 0.28]);
        break;
      }
      case 'teich':
        break;
      case 'rutsche':
        if (h > 1) {
          b.kasten(x, h - 0.06, zz, br, 0.12, t, '#d8a24a', 'holz');
          for (const e of [-1, 1]) for (const g of [-1, 1]) b.rolle(0.07, 0.07, 2.9, '#b07c4e', 'holz', [x + e * 0.75, 1.45, zz + g * 0.75], [0, 0, 0], 8);
          b.rein(new THREE.ConeGeometry(1.45, 0.9, 4), '#c8503f', 'schiefer', [x, 3.3, zz], [0, Math.PI / 4, 0]);
          for (let i = 0; i < 4; i++) b.kasten(x + 0.95, 0.2 + i * 0.3, zz, 0.3, 0.06, 0.7, '#b07c4e', 'holz');
        } else {
          b.viereck([x - 0.42, 0.22, zz + 1.5], [x + 0.42, 0.22, zz + 1.5], [x + 0.42, 1.3, zz - 1.55], [x - 0.42, 1.3, zz - 1.55], '#4f9fc8', 'lack');
          for (const e of [-1, 1]) b.viereck([x + e * 0.44, 0.15, zz + 1.5], [x + e * 0.46, 0.15, zz + 1.5], [x + e * 0.46, 1.5, zz - 1.55], [x + e * 0.44, 1.5, zz - 1.55], '#3f86a8', 'lack').rein(new THREE.CylinderGeometry(0.05, 0.05, 3.25, 8), '#3f7f9f', 'lack', [x + e * 0.45, 0.84, zz], [-1.23, 0, 0]);
          // Schaukel daneben.
          for (const e of [-1, 1]) for (const g of [-1, 1]) b.rein(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), '#c8503f', 'lack', [x + 3.2 + e * 1.3, 1.25, zz + g * 0.45], [-g * 0.33, 0, 0]);
          b.rolle(0.06, 0.06, 2.8, '#c8503f', 'lack', [x + 3.2, 2.5, zz], [0, 0, Math.PI / 2], 8);
        }
        break;
      case 'findling':
        b.rein(new THREE.IcosahedronGeometry(1, 2), '#a39c90', 'stein', [x, h * 0.42, zz], [0.4, 0.7, 0.2], [br * 0.56, h * 0.58, t * 0.6], '#7a756c');
        break;
      case 'tor':
        if (br > 1) b.rolle(0.07, 0.07, 2.2, WEISS, 'lack', [x + (x > 0 ? -0.55 : 0.55), 1.1, zz], [0, 0, 0], 10);
        else {
          const v = x > 0 ? -1 : 1;
          b.rolle(0.07, 0.07, t, WEISS, 'lack', [x + v * 1.25, 2.2, zz], [Math.PI / 2, 0, 0], 10);
          // Netz aus dünnen Schnüren.
          for (let i = 0; i <= 14; i++) b.kasten(x, 1.1, zz - t / 2 + (i * t) / 14, 0.02, 2.2, 0.02, '#e6e6e0').kasten(x + v * 0.62, 2.2, zz - t / 2 + (i * t) / 14, 1.25, 0.02, 0.02, '#e6e6e0');
          for (let i = 0; i <= 7; i++) b.kasten(x, i * 0.31, zz, 0.02, 0.02, t, '#e6e6e0').kasten(x + v * i * 0.18, 2.2, zz, 0.02, 0.02, t, '#e6e6e0');
        }
        break;
      case 'baumhaus': baumhaus(b, x, zz, br, t, h); break;
      case 'rathaus': rathaus(b, x, zz, br, t); break;
      case 'bahnhof': bahnhof(b, x, zz, br, t, h); break;
      case 'turm': leuchtturm(b, x, zz); break;
      case 'trampolin': {
        b.rein(new THREE.TorusGeometry(br / 2 - 0.1, 0.12, 10, 36), '#3f7fb8', 'lack', [x, h - 0.06, zz], [Math.PI / 2, 0, 0]).rolle(br / 2 - 0.16, br / 2 - 0.16, 0.05, '#2f2f3a', 'stoff', [x, h - 0.05, zz], [0, 0, 0], 32);
        b.rein(new THREE.RingGeometry(0.42, 0.56, 28), '#f0c040', 'stoff', [x, h - 0.018, zz], [-Math.PI / 2, 0, 0]);
        for (let i = 0; i < 24; i++) b.kapsel(0.018, 0.12, '#c9ced2', 'lack', [x + Math.sin(i * 0.2618) * (br / 2 - 0.2), h - 0.03, zz + Math.cos(i * 0.2618) * (br / 2 - 0.2)], [Math.PI / 2, 0, -i * 0.2618]);
        for (let i = 0; i < 6; i++) b.rolle(0.05, 0.06, h, '#8d97a0', 'lack', [x + Math.sin(i * 1.047) * (br / 2 - 0.12), h / 2, zz + Math.cos(i * 1.047) * (br / 2 - 0.12)], [0, 0, 0], 8);
        break;
      }
      case 'hydrant':
        b.rolle(0.15, 0.18, 0.5, '#d2453a', 'lack', [x, 0.3, zz], [0, 0, 0], 16).rolle(0.24, 0.24, 0.07, '#b83a30', 'lack', [x, 0.06, zz], [0, 0, 0], 16).rolle(0.2, 0.2, 0.05, '#b83a30', 'lack', [x, 0.56, zz], [0, 0, 0], 16).kugel(0.17, '#d2453a', 'lack', [x, 0.6, zz], [1, 0.95, 1]).rolle(0.05, 0.05, 0.1, '#e6b93c', 'lack', [x, 0.79, zz], [0, 0, 0], 6);
        for (const e of [-1, 1]) b.rolle(0.08, 0.08, 0.14, '#e6b93c', 'lack', [x + e * 0.19, 0.42, zz], [0, 0, Math.PI / 2], 10);
        b.rolle(0.1, 0.1, 0.12, '#e6b93c', 'lack', [x, 0.38, zz + 0.18], [Math.PI / 2, 0, 0], 12).kugel(0.022, '#26242c', 'glatt', [x - 0.055, 0.62, zz + 0.155]).kugel(0.022, '#26242c', 'glatt', [x + 0.055, 0.62, zz + 0.155]);
        break;
      case 'tisch': {
        b.rolle(0.5, 0.5, 0.05, WEISS, 'holz', [x, 0.76, zz], [0, 0, 0], 24).rolle(0.04, 0.04, 2.5, '#d9d2c2', 'lack', [x, 1.25, zz], [0, 0, 0], 8).rolle(0.26, 0.3, 0.05, METALL, 'glatt', [x, 0.03, zz], [0, 0, 0], 16);
        for (let i = 0; i < 8; i++) {
          const [a, e] = [i * 0.7854, (i + 1) * 0.7854];
          const p = (w: number, rr: number, y: number): [number, number, number] => [x + Math.sin(w) * rr, y, zz + Math.cos(w) * rr];
          b.viereck(p(a, 1.35, 2.2), p(e, 1.35, 2.2), [x, 2.75, zz], [x, 2.75, zz], i % 2 ? WEISS : f, 'stoff').viereck(p(a, 1.36, 2.04), p(e, 1.36, 2.04), p(e, 1.35, 2.2), p(a, 1.35, 2.2), i % 2 ? WEISS : f, 'stoff');
        }
        b.rolle(0.06, 0.045, 0.12, WEISS, 'glatt', [x - 0.2, 0.85, zz + 0.15], [0, 0, 0], 12).kugel(0.06, '#f3a8c0', 'glatt', [x - 0.2, 0.93, zz + 0.15]).kugel(0.05, '#fff2cc', 'glatt', [x - 0.17, 0.99, zz + 0.15]).kugel(0.022, '#d2453a', 'lack', [x - 0.17, 1.045, zz + 0.15]).rolle(0.045, 0.04, 0.1, '#7a4a30', 'glatt', [x + 0.18, 0.83, zz - 0.05], [0, 0, 0], 12);
        break;
      }
      default: break;
    }
  }
  // Ein paar Kübel und Blumen, wo es sonst kahl wäre.
  for (const [x, zz] of [[-5.6, -47.6], [5.6, -47.6], [18.6, -18.6], [35.2, -35.2], [49, -6], [49, 26], [-49, 11], [-6, 6.6], [16.8, -8.2]] as const) {
    b.rolle(0.46, 0.34, 0.6, '#b8694a', 'stein', [x, 0.3, zz], [0, 0, 0], 16).rolle(0.42, 0.42, 0.04, '#5a4433', 'sand', [x, 0.6, zz], [0, 0, 0], 16);
    busch(x, 0.78, zz, 0.34);
    for (let i = 0; i < 7; i++) b.kugel(0.075, BLUETEN[(i + Math.abs(Math.round(x))) % 5]!, 'glatt', [x + Math.sin(i * 0.9) * 0.27, 0.9 + (i % 3) * 0.07, zz + Math.cos(i * 0.9) * 0.27]);
  }
}

function kistenLage(b: Bauer, x: number, y: number, z: number, br: number, h: number, t: number, f: string, blech: boolean) {
  if (blech) {
    b.kasten(x, y, z, br, h - 0.02, t, f, 'holz');
    for (const e of [-1, 1]) {
      b.kasten(x, y + e * (h / 2 - 0.06), z, br + 0.05, 0.11, t + 0.05, ton(f, 0.8), 'lack');
      b.kasten(x + e * (br / 2 - 0.05), y, z + t / 2, 0.11, h, 0.06, ton(f, 0.8), 'lack');
    }
    return;
  }
  b.kasten(x, y, z, br - 0.08, h - 0.04, t - 0.08, ton(f, 0.86), 'holz');
  for (const e of [-1, 1]) {
    b.kasten(x, y + e * (h / 2 - 0.07), z, br, 0.13, t, f, 'holz');
    for (const g of [-1, 1]) b.kasten(x + e * (br / 2 - 0.07), y, z + g * (t / 2 - 0.07), 0.14, h, 0.14, f, 'holz');
  }
}

function baumhaus(b: Bauer, x: number, z: number, br: number, t: number, h: number) {
  b.kasten(x, h - 0.08, z, br, 0.16, t, '#b98a5c', 'holz');
  for (const e of [-1, 1]) for (const g of [-1, 1]) b.rolle(0.1, 0.12, h, '#8a6040', 'rinde', [x + e * (br / 2 - 0.15), h / 2, z + g * (t / 2 - 0.15)], [0, 0, 0], 8);
  // Hütte hinten, vorn ein Geländer mit Lücke.
  b.kasten(x - 0.2, h + 0.85, z - t / 2 + 0.35, br - 0.9, 1.7, 0.12, '#a9784e', 'holz').kasten(x - br / 2 + 0.3, h + 0.85, z - 0.55, 0.12, 1.7, 1.9, '#a9784e', 'holz');
  b.viereck([x - br / 2 - 0.2, h + 1.55, z + 0.6], [x + br / 2 - 0.3, h + 1.55, z + 0.6], [x + br / 2 - 0.3, h + 2.35, z - t / 2], [x - br / 2 - 0.2, h + 2.35, z - t / 2], '#6f9a5a', 'schiefer');
  b.kasten(x - 0.2, h + 1, z - t / 2 + 0.43, 0.7, 0.6, 0.06, '#ffe2a0', 'leuchte');
  for (let i = 0; i < 5; i++) b.kasten(x - br / 2 + 0.12, h + 0.35, z + 0.5 + i * 0.25, 0.05, 0.6, 0.08, '#c79a68', 'holz');
  b.rolle(0.02, 0.02, 1.5, '#8a6040', 'holz', [x + br / 2 - 0.1, h + 0.75, z - t / 2 + 0.1], [0, 0, 0], 6).viereck([x + br / 2 - 0.1, h + 1.1, z - t / 2 + 0.1], [x + br / 2 + 0.6, h + 1.28, z - t / 2 + 0.1], [x + br / 2 + 0.6, h + 1.28, z - t / 2 + 0.1], [x + br / 2 - 0.1, h + 1.48, z - t / 2 + 0.1], '#d8523c', 'stoff');
}

function rathaus(b: Bauer, x: number, z: number, br: number, t: number) {
  const vorn = z + t / 2;
  const wand = '#ecd9b4';
  b.kasten(x, 3.7, z, br, 7.4, t, wand, 'putz').kasten(x, 0.4, z, br + 0.3, 0.8, t + 0.3, STEIN, 'stein');
  for (const y of [3.75, 7.35]) b.kasten(x, y, z, br + 0.36, 0.26, t + 0.36, '#d3ccbd', 'stein');
  // Walmdach mit Schiefer.
  const [h0, h1] = [7.45, 10.4];
  b.viereck([x - br / 2 - 0.5, h0, vorn + 0.5], [x + br / 2 + 0.5, h0, vorn + 0.5], [x + br / 2 - 3.6, h1, z], [x - br / 2 + 3.6, h1, z], '#54677d', 'schiefer');
  b.viereck([x + br / 2 + 0.5, h0, vorn + 0.5], [x + br / 2 + 0.5, h0, z - t / 2 - 0.5], [x + br / 2 - 3.6, h1, z], [x + br / 2 - 3.6, h1, z], '#54677d', 'schiefer');
  b.viereck([x - br / 2 - 0.5, h0, z - t / 2 - 0.5], [x - br / 2 - 0.5, h0, vorn + 0.5], [x - br / 2 + 3.6, h1, z], [x - br / 2 + 3.6, h1, z], '#54677d', 'schiefer');
  for (let i = 0; i < 9; i++) {
    const px = x + (i - 4) * 2.15;
    if (i !== 4) for (const y of [2.1, 5.55]) {
      b.kasten(px, y, vorn + 0.02, 1.35, 2.35, 0.06, '#d3ccbd', 'stein').kasten(px, y, vorn + 0.05, 1.02, 2, 0.06, '#8fb4c4', (i + Math.round(y)) % 3 ? 'fensterlicht' : 'glas');
      b.rolle(0.51, 0.51, 0.07, '#8fb4c4', 'fensterlicht', [px, y + 1, vorn + 0.05], [Math.PI / 2, 0, 0], 18);
      b.kasten(px, y, vorn + 0.09, 0.06, 2.3, 0.06, WEISS).kasten(px, y + 0.35, vorn + 0.09, 1.02, 0.06, 0.06, WEISS).kasten(px, y - 1.1, vorn + 0.15, 1.5, 0.12, 0.3, STEIN, 'stein');
    }
    if (i % 2 === 0 && i !== 4) b.kasten(px + 1.07, 3.7, vorn + 0.06, 0.28, 7.2, 0.14, '#d9c6a0', 'stein');
  }
  // Der Turm mit Uhr. Zifferblatt und Zeiger kommen bewegt dazu.
  b.kasten(x, 7, vorn - 1.1, 4.4, 14, 3.4, ton(wand, 1.05), 'putz');
  for (const e of [-1, 1]) for (let y = 0.6, i = 0; y < 13.6; y += 0.62, i++) b.kasten(x + e * (2.2 - (i % 2 ? 0.24 : 0.15)), y, vorn + 0.58, i % 2 ? 0.52 : 0.36, 0.54, 0.16, '#d3ccbd', 'stein');
  b.kasten(x, 10, vorn - 1.1, 4.8, 0.24, 3.8, '#d3ccbd', 'stein').kasten(x, 14, vorn - 1.1, 5, 0.34, 4, '#d3ccbd', 'stein');
  b.rein(new THREE.ConeGeometry(3.3, 4.2, 4), '#54677d', 'schiefer', [x, 16.2, vorn - 1.1], [0, Math.PI / 4, 0], [1, 1, 0.8]);
  b.rolle(0.05, 0.05, 1.6, '#e6b93c', 'lack', [x, 18.8, vorn - 1.1], [0, 0, 0], 6).kugel(0.2, '#e6b93c', 'lack', [x, 18.4, vorn - 1.1]);
  for (const e of [-0.75, 0.75]) b.kasten(x + e, 8.4, vorn + 0.62, 0.7, 1.5, 0.06, '#8fb4c4', 'fensterlicht').kasten(x + e, 8.4, vorn + 0.66, 0.05, 1.5, 0.05, WEISS);
  // Portal mit Säulen, Stufen und Balkon.
  const p = vorn + 0.6;
  b.kasten(x, 1.6, p + 0.03, 2.1, 3, 0.1, '#6b4630', 'holz').kasten(x, 1.6, p + 0.09, 0.06, 3, 0.06, '#4a3020');
  for (const e of [-1, 1]) {
    b.kugel(0.07, '#e6b93c', 'lack', [x + e * 0.16, 1.5, p + 0.14]).rolle(0.2, 0.23, 3.2, '#e2dac9', 'stein', [x + e * 1.45, 1.75, p + 0.75], [0, 0, 0], 16).kasten(x + e * 1.45, 3.4, p + 0.75, 0.62, 0.2, 0.62, '#d3ccbd', 'stein').kasten(x + e * 1.45, 0.25, p + 0.75, 0.62, 0.3, 0.62, '#d3ccbd', 'stein');
  }
  b.kasten(x, 3.62, p + 0.5, 3.8, 0.26, 1.3, '#d3ccbd', 'stein');
  for (let i = 0; i <= 8; i++) b.rolle(0.07, 0.09, 0.6, '#e2dac9', 'stein', [x - 1.7 + i * 0.425, 4.05, p + 1.02], [0, 0, 0], 8);
  b.kasten(x, 4.38, p + 1.02, 3.8, 0.13, 0.26, '#d3ccbd', 'stein');
  for (const [f, e] of [['#d8523c', -1], ['#3f7fb8', 1]] as const) b.rolle(0.03, 0.03, 2, '#8a6040', 'holz', [x + e * 1.5, 5.6, p + 1.05], [0.5, 0, 0], 6).viereck([x + e * 1.5 - 0.3, 4.75, p + 1.5], [x + e * 1.5 + 0.3, 4.75, p + 1.5], [x + e * 1.5 + 0.3, 6.1, p + 1.55], [x + e * 1.5 - 0.3, 6.1, p + 1.55], f, 'stoff');
}

function bahnhof(b: Bauer, x: number, z: number, br: number, t: number, h: number) {
  const o = x + br / 2;
  b.kasten(x, h / 2, z, br, h, t, '#b5654c', 'ziegel').kasten(x, 0.3, z, br + 0.2, 0.6, t + 0.2, STEIN, 'stein').kasten(x, h, z, br + 0.8, 0.22, t + 0.8, WEISS, 'holz');
  b.viereck([x - br / 2 - 0.5, h + 0.1, z + t / 2 + 0.5], [o + 0.5, h + 0.1, z + t / 2 + 0.5], [x, h + 2.6, z + t / 2 - 2.6], [x, h + 2.6, z + t / 2 - 2.6], '#4b6f80', 'schiefer');
  b.viereck([o + 0.5, h + 0.1, z + t / 2 + 0.5], [o + 0.5, h + 0.1, z - t / 2 - 0.5], [x, h + 2.6, z - t / 2 + 2.6], [x, h + 2.6, z + t / 2 - 2.6], '#4b6f80', 'schiefer');
  b.viereck([x - br / 2 - 0.5, h + 0.1, z - t / 2 - 0.5], [x - br / 2 - 0.5, h + 0.1, z + t / 2 + 0.5], [x, h + 2.6, z + t / 2 - 2.6], [x, h + 2.6, z - t / 2 + 2.6], '#4b6f80', 'schiefer');
  for (let i = 0; i < 5; i++) {
    const pz = z + (i - 2) * 2.6;
    b.kasten(o + 0.02, 1.9, pz, 0.08, 2.5, 1.6, WEISS, 'holz').kasten(o + 0.05, 1.9, pz, 0.08, 2.2, 1.3, i === 2 ? '#3f5a4a' : '#8fb4c4', i === 2 ? 'holz' : 'fensterlicht').kasten(o + 0.1, 1.9, pz, 0.05, 2.2, 0.06, WEISS);
  }
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * 2.1;
    b.kasten(px, 1.9, z + t / 2 + 0.02, 1.4, 1.7, 0.08, WEISS, 'holz').kasten(px, 1.9, z + t / 2 + 0.05, 1.1, 1.4, 0.08, '#8fb4c4', 'fensterlicht').kasten(px, 1.9, z + t / 2 + 0.1, 0.06, 1.4, 0.05, WEISS);
  }
  // Vordach auf Pfeilern, Schild mit Lok.
  b.viereck([o, 3.5, z + t / 2 - 0.4], [o + 1.7, 3.2, z + t / 2 - 0.4], [o + 1.7, 3.2, z - t / 2 + 0.4], [o, 3.5, z - t / 2 + 0.4], '#5f8a94', 'schiefer');
  b.kasten(o + 1.7, 3.12, z, 0.1, 0.28, t - 0.8, WEISS, 'holz');
  for (let i = 0; i < 4; i++) b.rolle(0.07, 0.07, 3.1, METALL, 'glatt', [o + 1.55, 1.55, z + (i - 1.5) * 4], [0, 0, 0], 8);
}

function leuchtturm(b: Bauer, x: number, z: number) {
  const n = 5;
  const r = (y: number) => 2.05 - (y / 11.4) * 0.85;
  for (let i = 0; i < n; i++) {
    const [y0, y1] = [(i * 11.4) / n, ((i + 1) * 11.4) / n];
    b.rolle(r(y1), r(y0), y1 - y0, i % 2 ? '#f3ede0' : '#c94f3f', 'putz', [x, (y0 + y1) / 2, z], [0, 0, 0], 28);
  }
  b.rolle(2.5, 2.7, 0.7, STEIN, 'stein', [x, 0.35, z], [0, 0, 0], 28);
  b.kasten(x, 1.5, z + 1.98, 1.05, 2.1, 0.2, WEISS, 'holz').kasten(x, 1.45, z + 2.06, 0.8, 1.9, 0.12, '#3f6fa8', 'holz').kugel(0.05, '#e6b93c', 'lack', [x + 0.28, 1.4, z + 2.15]);
  for (const y of [4.4, 7.4]) b.kasten(x, y, z + r(y) - 0.02, 0.62, 0.9, 0.12, WEISS, 'holz').kasten(x, y, z + r(y) + 0.03, 0.42, 0.7, 0.1, '#8fb4c4', 'fensterlicht');
  b.rolle(1.75, 1.35, 0.35, '#d3ccbd', 'stein', [x, 11.5, z], [0, 0, 0], 28);
  for (let i = 0; i < 18; i++) b.rolle(0.03, 0.03, 0.8, METALL, 'glatt', [x + Math.sin(i * 0.349) * 1.62, 12.05, z + Math.cos(i * 0.349) * 1.62], [0, 0, 0], 5);
  b.rein(new THREE.TorusGeometry(1.62, 0.045, 6, 30), METALL, 'glatt', [x, 12.45, z], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) b.rolle(0.05, 0.05, 1.5, WEISS, 'glatt', [x + Math.sin(i * 0.785) * 0.88, 12.4, z + Math.cos(i * 0.785) * 0.88], [0, 0, 0], 5);
  b.rein(new THREE.ConeGeometry(1.2, 1, 20), '#c94f3f', 'schiefer', [x, 13.65, z]).kugel(0.14, '#e6b93c', 'lack', [x, 14.2, z]);
}

// --- Bäume ---

/** `fein`: nahe Bäume. Die fernen bekommen ein Viertel der Flächen, das sieht dort niemand. */
function baumformen(fein: boolean): Record<Baumart, THREE.BufferGeometry[]> {
  const z = rng('baum');
  const q = () => z.zahl();
  const krone = (l: Bauer, x: number, y: number, zz: number, r: number, hoch = 0.9) => {
    // Kein glatter Ball: Jeder Eckpunkt wandert ein Stück, dazu stehen Blattbüschel über den Rand.
    const g = new THREE.IcosahedronGeometry(r, fein ? 2 : 1);
    const p = g.attributes['position']!;
    for (let i = 0; i < p.count; i++) {
      const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 1 + Math.sin(a * 5.1 / r + b * 3.3 / r) * Math.sin(c * 4.7 / r + a) * 0.13;
      p.setXYZ(i, a * k, b * k, c * k);
    }
    g.computeVertexNormals();
    // Weiche Normalen aus der Kugel: Mit den echten sähe die Krone facettiert aus.
    const n = g.attributes['normal']!;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    l.rein(g, '#ffffff', 'laub', [x, y, zz], [0, q() * 6, 0], [1, hoch, 1], '#8b948f');
    if (!fein) return;
    for (let i = 0; i < 46; i++) {
      const w = q() * 6.283;
      const v = -0.45 + q() * 1.4;
      const s = Math.sqrt(Math.max(0, 1 - Math.min(1, v) ** 2));
      const m = r * (0.13 + q() * 0.05);
      // Ein Blatt: eine Raute, in der Mitte leicht geknickt.
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute([0, -m, 0, m * 0.55, 0, m * 0.2, 0, m * 1.2, 0, 0, -m, 0, 0, m * 1.2, 0, -m * 0.55, 0, m * 0.2], 3));
      g2.computeVertexNormals();
      l.rein(g2, q() < 0.4 ? '#ffffff' : '#d8dfca', 'glatt', [x + Math.sin(w) * s * r * 1.04, y + v * r * hoch, zz + Math.cos(w) * s * r * 1.04], [-0.9 + q() * 1.2, w + (q() - 0.5), q() * 6]);
    }
  };
  const bau = (f: (h: Bauer, l: Bauer) => void) => {
    const [h, l] = [new Bauer(0, true), new Bauer(0, true)];
    f(h, l);
    return [h.eins(), l.eins()];
  };
  const stamm = (h: Bauer, hoch: number, dick: number) => {
    h.rolle(dick * 0.62, dick, hoch, '#8a6446', 'rinde', [0, hoch / 2, 0], [0, 0, 0], 10).rolle(dick, dick * 1.7, 0.3, '#7a573c', 'rinde', [0, 0.12, 0], [0, 0, 0], 10);
    for (const [w, k] of [[0.6, 0.7], [2.7, 0.8], [4.6, 0.62]] as const) h.rolle(dick * 0.25, dick * 0.4, hoch * 0.5, '#80603f', 'rinde', [Math.sin(w) * hoch * 0.14, hoch * (k + 0.16), Math.cos(w) * hoch * 0.14], [Math.cos(w) * 0.7, 0, -Math.sin(w) * 0.7], 7);
  };
  return {
    rund: bau((h, l) => {
      stamm(h, 2.3, 0.2);
      krone(l, 0, 3.15, 0, 1.2);
      krone(l, 0.72, 2.65, 0.25, 0.82);
      krone(l, -0.72, 2.7, 0.15, 0.85);
      krone(l, 0.05, 2.6, 0.72, 0.8);
      krone(l, 0.1, 3.95, -0.1, 0.78);
    }),
    breit: bau((h, l) => {
      stamm(h, 2.2, 0.27);
      krone(l, 0, 3.3, -0.2, 1.3, 0.78);
      krone(l, 1.25, 2.95, 0.1, 1, 0.75);
      krone(l, -1.25, 3, 0, 1.05, 0.75);
      krone(l, 0.5, 2.85, 0.95, 0.95, 0.72);
      krone(l, -0.55, 2.9, 0.9, 0.9, 0.72);
      krone(l, 0.3, 3.9, -0.1, 0.9, 0.7);
    }),
    hoch: bau((h, l) => {
      stamm(h, 1.6, 0.17);
      krone(l, 0, 2.3, 0, 0.82, 1.3);
      krone(l, 0.08, 3.6, 0, 0.78, 1.45);
      krone(l, -0.04, 4.9, 0, 0.56, 1.6);
    }),
    tanne: bau((h, l) => {
      h.rolle(0.13, 0.2, 1.2, '#7a573c', 'rinde', [0, 0.5, 0], [0, 0, 0], 8);
      for (let i = 0; i < 5; i++) {
        const r = 1.35 - i * 0.24;
        l.rein(new THREE.ConeGeometry(r, 1.25, 13, 2), '#e8f0e0', 'laub', [0, 1.35 + i * 0.68, 0], [0, i * 0.7, 0], [1, 1, 1], '#7c877f');
        if (fein) for (let k = 0; k < 11; k++) l.rein(new THREE.ConeGeometry(0.17, 0.42, 4), '#eef4e6', 'laub', [Math.sin(k * 0.571 + i) * r * 0.95, 0.83 + i * 0.68, Math.cos(k * 0.571 + i) * r * 0.95], [Math.cos(k * 0.571 + i) * 2.1, 0, -Math.sin(k * 0.571 + i) * 2.1]);
      }
    }),
  };
}

const LAUB: Record<Baumart, string[]> = { rund: ['#7fae4f', '#6f9f4a', '#92b456'], breit: ['#769a48', '#86a850', '#6b9150'], hoch: ['#7da35a', '#8bab58', '#6d9a55'], tanne: ['#55805a', '#4d7752', '#5f8a60'] };

/** Die Bahn fährt ebenerdig und klettert zur Brücke übers Wasser hinauf. */
export function gleisHoehe(x: number, z: number): number {
  const t = Math.abs(z) > 66 ? Math.max(0, Math.min(1, (x - 16) / 40)) : x > 60 ? 1 : 0;
  return t * t * (3 - 2 * t) * 3.36;
}

export function stadtBauen(szene: THREE.Scene, zone: Zone, w: Werkstoffe) {
  const zufall = rng(4711);
  const q = () => zufall.zahl();
  w.uni.uBoden.value = bodenkarte(zone);

  const boden = new Bauer(48);
  const fest = new Bauer(34);
  const gruen = new Bauer(34);
  bodenBauen(boden, zone);
  zone.haeuser.forEach((h, i) => hausBauen(fest, h, i));
  dingeBauen(fest, gruen, zone);
  zierdeBauen(fest, gruen, zone);
  inselBauen(fest, gruen);

  // --- Laternen ---
  for (const l of zone.laternen) {
    fest.rolle(0.055, 0.075, 3.7, '#3f4a4a', 'glatt', [l.x, 1.95, l.z], [0, 0, 0], 8).rolle(0.12, 0.17, 0.4, '#3f4a4a', 'glatt', [l.x, 0.25, l.z], [0, 0, 0], 10);
    fest.rolle(0.21, 0.14, 0.42, '#ffe2a0', 'leuchte', [l.x, 4.02, l.z], [0, 0, 0], 8).rein(new THREE.ConeGeometry(0.3, 0.26, 8), '#3f4a4a', 'glatt', [l.x, 4.36, l.z]).kugel(0.05, '#3f4a4a', 'glatt', [l.x, 4.52, l.z]);
    fest.rolle(0.16, 0.16, 0.05, '#3f4a4a', 'glatt', [l.x, 3.8, l.z], [0, 0, 0], 8);
  }

  // --- Hinter der Stadt: Häuserreihen, Wälder, Bahndamm ---
  const fern: Haus[] = [];
  const F: [string, string][] = [['#e9c98a', '#9a5a45'], ['#b9cbb5', '#5a7080'], ['#dba48a', '#8a5040'], ['#b5c3d8', '#5a6a85'], ['#e3bccb', '#8a5a6a'], ['#ead9bd', '#9a6248']];
  const reihe = (x: number, z: number, tuer: Haus['tuer']) => {
    const [f, d] = F[Math.floor(q() * 6)]!;
    const g = 1 + Math.floor(q() * 3);
    fern.push({ x, z, breite: 8.5 + q() * 2, tiefe: 8, geschosse: g, hoehe: g * 3.2, farbe: f, dachfarbe: d, tuer, wand: q() < 0.25 ? 'ziegel' : 'putz', dach: q() < 0.35 ? 'giebel' : q() < 0.2 ? 'walm' : 'sattel' });
  };
  for (let x = -62; x <= 50; x += 12.5) {
    reihe(x + q() * 2, -78 - q() * 3, 's');
    reihe(x + 6 + q() * 2, -93 - q() * 4, 's');
  }
  for (let z = -62; z < 40; z += 12.5) reihe(-78 - q() * 3, z + q() * 2, 'o');
  fern.forEach((h, i) => hausBauen(fest, h, 100 + i, true));

  // Bahndamm mit Schwellen, im Osten als Brücke übers Wasser.
  const GLEIS = 69;
  const damm = (x: number, z: number, br: number, t: number, bruecke: boolean) => {
    fest.kasten(x, bruecke ? 3.6 : 0.2, z, br, bruecke ? 0.55 : 0.5, t, bruecke ? '#b5a894' : '#9a9184', bruecke ? 'stein' : 'sand');
    const laengs = br > t;
    const lang = Math.max(br, t);
    for (const s of [-0.55, 0.55]) fest.kasten(x + (laengs ? 0 : s), bruecke ? 4 : 0.55, z + (laengs ? s : 0), laengs ? br : 0.09, 0.12, laengs ? 0.09 : t, '#8d8f92', 'lack');
    for (let d = -lang / 2; d < lang / 2; d += 1.1) fest.kasten(x + (laengs ? d : 0), bruecke ? 3.92 : 0.47, z + (laengs ? 0 : d), laengs ? 0.3 : 1.9, 0.08, laengs ? 1.9 : 0.3, '#7a5a44', 'holz');
  };
  damm(-27, -GLEIS, 84, 2.6, false);
  // Im Norden steigt der Damm an, damit Boote unter der Brücke durchpassen.
  for (let x = 15; x < 61; x += 2) {
    const y = gleisHoehe(x + 1, -GLEIS);
    fest.kasten(x + 1, y / 2 + 0.1, -GLEIS, 2.02, y + 0.5, 3 + y * 0.5, y > 2 ? '#a99c88' : '#9a9184', y > 2 ? 'stein' : 'sand').kasten(x + 1, y + 0.44, -GLEIS, 0.3, 0.08, 1.9, '#7a5a44', 'holz');
    for (const s of [-0.55, 0.55]) fest.kasten(x + 1, y + 0.53, -GLEIS + s, 2.04, 0.12, 0.09, '#8d8f92', 'lack');
  }
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * (Math.PI / 2);
    fest.kasten(60 + Math.sin(a) * 9, 3.6, -60 - Math.cos(a) * 9, 1.9, 0.55, 2.6, '#b5a894', 'stein', -a);
  }
  // Brückenpfeiler mit runden Bögen dazwischen und einem Geländer.
  for (const z of PFEILER) {
    fest.kasten(BRUECKE_X, 1.4, z, 2.5, 4.4, 1.5, '#a99c88', 'stein').kasten(BRUECKE_X, -0.1, z, 3, 0.7, 2, '#968a78', 'stein').kasten(BRUECKE_X, 3.2, z, 2.8, 0.3, 1.9, '#c4b8a4', 'stein');
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI; fest.kasten(BRUECKE_X, 2.55 + Math.sin(a) * 0.72, z + 4.5 - Math.cos(a) * 3.7, 2.4, 0.34, 1.62, '#b5a894', 'stein', 0, Math.PI / 2 - a > 0 ? (Math.PI / 2 - a) * -0.35 : (Math.PI / 2 - a) * -0.35); }
  }
  for (let z = -60; z < 62; z += 1.5) for (const s of [-1.2, 1.2]) fest.rolle(0.03, 0.03, 0.8, METALL, 'glatt', [BRUECKE_X + s, 4.25, z], [0, 0, 0], 5);
  for (const s of [-1.2, 1.2]) fest.kasten(BRUECKE_X + s, 4.65, 0, 0.07, 0.07, 122, METALL);
  damm(-GLEIS, 0, 2.6, GLEIS * 2 - 10, false);
  damm(GLEIS, 0, 2.6, GLEIS * 2 - 10, true);

  // --- Kai: Mauer, Poller, Ringe ---
  fest.kasten(UFER + 0.05, -0.55, 0, 0.7, 1.3, 260, '#a99c88', 'stein').kasten(UFER - 0.1, 0.09, 0, 0.9, 0.16, 260, '#cfc7b8', 'stein');
  for (let z = -60; z < 62; z += 6) if (Math.abs(z - 9) > 3 && Math.abs(z + 30.6) > 5) fest.rolle(0.16, 0.2, 0.5, '#4a4f58', 'glatt', [UFER - 0.5, 0.3, z], [0, 0, 0], 12).kugel(0.21, '#4a4f58', 'glatt', [UFER - 0.5, 0.56, z], [1, 0.6, 1]);
  fest.kasten(58, -0.55, -30.6, 7.4, 1.25, 9.4, '#a99c88', 'stein');
  // Parkrand, Teichufer, Wegsteine.
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283;
    fest.rein(new THREE.IcosahedronGeometry(0.42 + q() * 0.16, 1), ['#a9a294', '#b8b0a0', '#968f84'][i % 3]!, 'stein', [-28 + Math.cos(a) * 3.75, 0.08, 25 + Math.sin(a) * 3.75], [q() * 6, q() * 6, 0], [1, 0.65, 1]);
  }
  for (let i = 0; i < 26; i++) {
    const a = q() * 6.283;
    gruen.rein(new THREE.ConeGeometry(0.035, 0.9 + q() * 0.5, 4), '#7f9a4a', 'glatt', [-28 + Math.cos(a) * 3.3, 0.4, 25 + Math.sin(a) * 3.3], [0, 0, (q() - 0.5) * 0.25]);
  }

  const setzen = (g: THREE.BufferGeometry, stoff: THREE.Material, wirft = true) => {
    const m = new THREE.Mesh(g, stoff);
    m.castShadow = wirft;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    szene.add(m);
    return m;
  };
  for (const g of boden.fertig()) setzen(g, w.ding, false);
  for (const g of fest.fertig()) setzen(g, w.haus);
  for (const g of gruen.fertig()) setzen(g, w.laub);

  // --- Bäume: je Art zwei Instanzkörper (Holz und Laub) ---
  const baeume = zone.baeume.map((b) => ({ ...b, art: b.art ?? ('rund' as Baumart), dreh: q() * 6 }));
  const arten: Baumart[] = ['rund', 'breit', 'hoch', 'tanne'];
  const streu = (x: number, z: number, g = 0.9 + q() * 0.5) => baeume.push({ x, z, groesse: g, art: arten[Math.floor(q() * 4)]!, dreh: q() * 6 });
  for (let x = -62; x < 54; x += 5.2) { streu(x + q() * 2, -64.5 - q() * 1.6, 0.8 + q() * 0.3); streu(x + q() * 3, -86 - q() * 2); }
  for (let z = -58; z < 60; z += 5.4) { streu(-64.4 - q() * 1.5, z + q() * 2, 0.85 + q() * 0.3); }
  for (let i = 0; i < 46; i++) streu(-120 + q() * 170, -104 - q() * 24, 1.3 + q() * 0.7);
  const formen = { nah: baumformen(true), fern: baumformen(false) };
  const o = new THREE.Object3D();
  const farbe = new THREE.Color();
  for (const art of arten) {
    // Nah und fern getrennt: So fällt der ferne Teil beim Zeichnen weg, wenn er nicht im Bild ist.
    for (const nah of [true, false]) {
      const liste = baeume.filter((b) => b.art === art && (Math.max(Math.abs(b.x), Math.abs(b.z)) < 63) === nah);
      if (!liste.length) continue;
      formen[nah ? 'nah' : 'fern'][art].forEach((g, teil) => {
        const m = new THREE.InstancedMesh(g, teil ? w.laub : w.ding, liste.length);
        liste.forEach((b, i) => {
          o.position.set(b.x, 0, b.z);
          o.rotation.y = b.dreh;
          o.scale.set(b.groesse, b.groesse * (0.94 + ((i * 7) % 5) * 0.035), b.groesse);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          const l = LAUB[art];
          m.setColorAt(i, teil ? farbe.set(l[i % l.length]!) : farbe.set('#ffffff'));
        });
        m.castShadow = nah;
        m.receiveShadow = true;
        m.computeBoundingSphere();
        szene.add(m);
      });
    }
  }

  // --- Gras und Wiesenblumen ---
  const halm = new Bauer(0, true);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    const [x, z] = [Math.sin(a) * 0.09, Math.cos(a) * 0.09];
    const h = 0.26 + (i % 3) * 0.07;
    halm.viereck([x - 0.022, 0, z], [x + 0.022, 0, z], [x * 2.4 + 0.004, h, z * 2.4], [x * 2.4 - 0.004, h, z * 2.4], '#8fa06a', 'glatt', '#ffffff');
  }
  const blume = new Bauer(0, true);
  blume.rolle(0.012, 0.012, 0.3, '#6f8a5a', 'glatt', [0, 0.15, 0], [0, 0, 0], 4);
  for (let i = 0; i < 5; i++) blume.kugel(0.045, '#ffffff', 'glatt', [Math.sin(i * 1.257) * 0.05, 0.31, Math.cos(i * 1.257) * 0.05], [1, 0.4, 1]);
  blume.kugel(0.03, '#d8b040', 'glatt', [0, 0.325, 0]);
  const frei = (x: number, z: number) =>
    x < 47.6 && !STRASSEN.some((s) => Math.abs(x - s.x) < s.breite / 2 + 1.8 && Math.abs(z - s.z) < s.tiefe / 2 + 1.8) &&
    !zone.flaechen.some((f) => f.art !== 'rasen' && Math.abs(x - f.x) < f.breite / 2 + 0.1 && Math.abs(z - f.z) < f.tiefe / 2 + 0.1) &&
    !zone.haeuser.some((h) => Math.abs(x - h.x) < h.breite / 2 + 0.2 && Math.abs(z - h.z) < h.tiefe / 2 + 0.2) &&
    !zone.sperren.some((s) => s.art !== 'zaun' && Math.abs(x - s.x) < s.breite / 2 + 0.2 && Math.abs(z - s.z) < s.tiefe / 2 + 0.2);
  const stuecke = new Map<string, { gras: THREE.Vector4[]; blumen: THREE.Vector4[] }>();
  for (let i = 0; i < 15000; i++) {
    const [x, z] = [(q() - 0.5) * 124, (q() - 0.5) * 124];
    if (!frei(x, z)) continue;
    const s = `${Math.floor(x / 32)},${Math.floor(z / 32)}`;
    let e = stuecke.get(s);
    if (!e) stuecke.set(s, (e = { gras: [], blumen: [] }));
    // Blumen stehen in Nestern, nicht gleichmäßig verteilt.
    const nest = Math.sin(x * 0.7) * Math.cos(z * 0.6 + 1) > 0.55;
    (nest && i % 3 === 0 ? e.blumen : e.gras).push(new THREE.Vector4(x, z, 0.75 + q() * 0.8, q()));
  }
  for (const f of zone.flaechen) if (f.art === 'sand') for (let d = 0; d < (f.breite + f.tiefe) * 2; d += 0.24) {
    const [a, b] = [f.breite, f.breite + f.tiefe];
    const [px, pz] = d < a ? [d, 0] : d < b ? [f.breite, d - a] : d < b + a ? [d - b, f.tiefe] : [0, d - b - a];
    const [x, z] = [f.x - f.breite / 2 + px + (q() - 0.5) * 0.4, f.z - f.tiefe / 2 + pz + (q() - 0.5) * 0.4];
    if (zone.flaechen.some((g) => g !== f && Math.abs(x - g.x) < g.breite / 2 && Math.abs(z - g.z) < g.tiefe / 2)) continue;
    stuecke.get(`${Math.floor(x / 32)},${Math.floor(z / 32)}`)?.gras.push(new THREE.Vector4(x, z, 0.5 + q() * 0.5, q()));
  }
  const [gh, gb] = [halm.eins(), blume.eins()];
  const BUNT = ['#f7f3e6', '#f0cf60', '#e58ca4', '#b596d6', '#f7f3e6'];
  for (const e of stuecke.values()) for (const [g, liste, istGras] of [[gh, e.gras, true], [gb, e.blumen, false]] as const) {
    if (!liste.length) continue;
    const m = new THREE.InstancedMesh(g, w.gras, liste.length);
    liste.forEach((v, i) => {
      o.position.set(v.x, 0, v.y);
      o.rotation.y = v.w * 6.28;
      o.scale.setScalar(v.z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, farbe.set(istGras ? ['#8db95c', '#7aa950', '#9cbf66'][i % 3]! : BUNT[Math.floor(v.w * 5)]!));
    });
    m.receiveShadow = true;
    m.computeBoundingSphere();
    szene.add(m);
  }

  // --- Wasser: See im Osten, Teich, Brunnen ---
  const wasserStoff = (tief: string, hell: string) => {
    const s = new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uZeit: w.uni.uZeit, uHimmel: w.uni.uHimmel, uNacht: w.uni.uNacht, uReihe: w.uni.uReihe, tief: { value: new THREE.Color(tief) }, hell: { value: new THREE.Color(hell) } },
      fog: true,
      vertexShader: `varying vec3 vW; #include <fog_pars_vertex>
void main(){ vec4 p = modelMatrix * vec4(position,1.); vW = p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>
}`.replace('; #include <fog_pars_vertex>', ';\n#include <fog_pars_vertex>').replace('; #include <fog_vertex>', ';\n#include <fog_vertex>'),
      fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uReihe; uniform float uZeit, uNacht; uniform vec3 uHimmel, tief, hell; varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
void main(){ vec2 a = texture(uReihe, vec3(vW.xz * .11 + uZeit * vec2(.012,.02), 1.)).gb - .5; vec2 b = texture(uReihe, vec3(vW.xz * .047 - uZeit * vec2(.014,.006), 11.)).gb - .5;
vec3 n = normalize(vec3((a.x + b.x) * .9, 1., (a.y + b.y) * .9)); vec3 v = normalize(cameraPosition - vW);
float f = pow(1. - max(0., dot(n, v)), 3.);
vec3 c = mix(mix(tief, hell, .5 + (a.x + b.y) * 2.2), uHimmel, .16 + f * .55); c *= mix(1., .5, uNacht);
c += vec3(1., .95, .85) * smoothstep(.985, 1., dot(n, normalize(v + vec3(-.4, .75, .35)))) * .5;
gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
    });
    return s;
  };
  const seeStoff = wasserStoff('#3f7f97', '#69a9b5');
  const see = new THREE.Mesh(new THREE.PlaneGeometry(200, 340).rotateX(-Math.PI / 2), seeStoff);
  see.position.set(UFER + 100, -0.42, -40);
  const teich = new THREE.Mesh(new THREE.CircleGeometry(3.75, 40).rotateX(-Math.PI / 2), seeStoff);
  teich.position.set(-28, 0.06, 25);
  const becken = new THREE.Mesh(new THREE.CircleGeometry(2.05, 8, Math.PI / 8).rotateX(-Math.PI / 2), seeStoff);
  becken.position.set(27, 0.6, -25.5);
  szene.add(see, teich, becken);

  // Hügel am Horizont, nach hinten immer blasser.
  const huegelStoff = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const huegel = (r: number, hoch: number, nr: number) => {
    const [p, c, idx]: [number[], number[], number[]] = [[], [], []];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 1.25 + Math.PI * 0.87;
      const h = hoch * (0.55 + 0.3 * Math.sin(a * 5 + nr * 2) + 0.16 * Math.sin(a * 13 + nr) + 0.07 * Math.sin(a * 31));
      p.push(Math.cos(a) * r, -4, Math.sin(a) * r, Math.cos(a) * r, Math.max(1, h), Math.sin(a) * r);
      c.push(0.72, 0.72, 0.72, 1, 1, 1);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, huegelStoff.clone());
    (m.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
    m.frustumCulled = false;
    m.renderOrder = -1;
    szene.add(m);
    return m;
  };
  const huegel1 = huegel(172, 34, 1);
  const huegel2 = huegel(150, 20, 4);

  const beweglich = bewegtesBauen(szene, w);
  return {
    /** `licht`: Himmelsfarbe unten, damit die Hügel im Dunst stehen. */
    bewegen: (zeit: number, dt: number, stunde: number, nacht: number, dunst: THREE.Color, turm: boolean, ruhig: boolean, rummel: number) => {
      (huegel1.material as THREE.MeshBasicMaterial).color.set('#86a6a4').lerp(dunst, 0.55).multiplyScalar(1 - nacht * 0.62);
      (huegel2.material as THREE.MeshBasicMaterial).color.set('#7f9f6c').lerp(dunst, 0.3).multiplyScalar(1 - nacht * 0.78);
      beweglich(zeit, dt, stunde, nacht, turm, ruhig, rummel);
    },
  };
}

/** Riesenrad, Karussell, Zug, Boote, Uhr, Wasserstrahl, Leuchtfeuer, Möwen und Enten. */
function bewegtesBauen(szene: THREE.Scene, w: Werkstoffe) {
  const B = () => new Bauer(0, true);
  const netz = (b: Bauer, eltern: THREE.Object3D = szene) => {
    const m = new THREE.Mesh(b.eins(), w.haus);
    m.castShadow = m.receiveShadow = true;
    eltern.add(m);
    return m;
  };
  const BUNT = ['#d8523c', '#e0a82e', '#4f9360', '#3f7fb8', '#8a64a8', '#e0708f'];

  // Riesenrad: Die Lage der Gondeln steht in `rummel.ts`, denn man kann mitfahren.
  const gestell = B();
  for (const s of [-1, 1]) for (const e of [-1, 1]) gestell.rein(new THREE.CylinderGeometry(0.13, 0.18, 8.9, 10), '#e9e2d2', 'lack', [RAD.x + e * 1.95, 4, RAD.z + s * 0.95], [0, 0, e * 0.45]);
  gestell.rolle(0.3, 0.3, 2.4, '#c94f3f', 'lack', [RAD.x, RAD.y, RAD.z], [Math.PI / 2, 0, 0], 18).kasten(RAD.x, 0.25, RAD.z, 9, 0.5, 2.6, '#a9784e', 'holz');
  gestell.kasten(RAD.x - 3.4, 1.3, RAD.z + 0.9, 1.3, 2.1, 0.8, '#c94f3f', 'holz').kasten(RAD.x - 3.4, 1.7, RAD.z + 1.32, 0.9, 0.6, 0.05, '#ffe2a0', 'leuchte');
  netz(gestell);
  const kranz = B();
  for (const s of [-0.6, 0.6]) {
    kranz.rein(new THREE.TorusGeometry(RAD.r, 0.1, 8, 60), '#e9e2d2', 'lack', [0, 0, s]).rein(new THREE.TorusGeometry(RAD.r * 0.55, 0.06, 6, 40), '#e9e2d2', 'lack', [0, 0, s]);
    for (let i = 0; i < 12; i++) kranz.rein(new THREE.CylinderGeometry(0.05, 0.05, RAD.r, 6), '#e9e2d2', 'lack', [(Math.sin(i * 0.5236) * RAD.r) / 2, (Math.cos(i * 0.5236) * RAD.r) / 2, s], [0, 0, -i * 0.5236]);
    for (let i = 0; i < 36; i++) kranz.kugel(0.09, ['#ffd98a', '#ff9a8a', '#a8e0ff'][i % 3]!, 'leuchte', [Math.sin(i * 0.1745) * RAD.r, Math.cos(i * 0.1745) * RAD.r, s * 1.2]);
  }
  for (let i = 0; i < 12; i++) kranz.kasten(Math.sin(i * 0.5236) * RAD.r, Math.cos(i * 0.5236) * RAD.r, 0, 0.09, 0.09, 1.3, '#e9e2d2', 'lack');
  const rad = netz(kranz);
  rad.position.set(RAD.x, RAD.y, RAD.z);
  const gondeln = Array.from({ length: 12 }, (_, i) => {
    const f = BUNT[i % 6]!;
    const g = netz(B().rein(new THREE.CylinderGeometry(0.72, 0.52, 0.6, 14, 1, true), f, 'lack', [0, -1.07, 0]).rein(new THREE.CylinderGeometry(0.7, 0.5, 0.6, 14, 1, true).scale(-1, 1, 1), ton(f, 0.7), 'holz', [0, -1.07, 0]).rolle(0.52, 0.5, 0.05, '#a9784e', 'holz', [0, -1.35, 0]).kasten(0, -1.0, -0.32, 0.9, 0.06, 0.34, '#c79a68', 'holz').rein(new THREE.ConeGeometry(0.95, 0.36, 12), ton(f, 1.25), 'stoff', [0, 0.35, 0]).rolle(0.03, 0.03, 1.1, '#e9e2d2', 'lack', [0.62, -0.32, 0], [0, 0, 0], 5).rolle(0.03, 0.03, 1.1, '#e9e2d2', 'lack', [-0.62, -0.32, 0], [0, 0, 0], 5).rein(new THREE.TorusGeometry(0.72, 0.05, 6, 16), '#f3ead6', 'lack', [0, -0.74, 0], [Math.PI / 2, 0, 0]));
    return g;
  });

  // Karussell.
  const K = KARUSSELL;
  const sockel = B();
  sockel.rolle(3, 3.05, 0.35, '#c79a68', 'holz', [K.x, 0.18, K.z], [0, 0, 0], 32);
  netz(sockel);
  const kar = B();
  kar.rolle(0.5, 0.6, 2.7, '#f3ead6', 'lack', [0, 1.5, 0], [0, 0, 0], 16);
  for (let i = 0; i < 16; i++) {
    const [a, e] = [i * 0.3927, (i + 1) * 0.3927];
    const f = i % 2 ? '#f7f0e2' : '#c94f3f';
    kar.viereck([Math.sin(a) * 3.15, 2.85, Math.cos(a) * 3.15], [Math.sin(e) * 3.15, 2.85, Math.cos(e) * 3.15], [0, 4.1, 0], [0, 4.1, 0], f, 'stoff');
    kar.viereck([Math.sin(a) * 3.16, 2.5, Math.cos(a) * 3.16], [Math.sin(e) * 3.16, 2.5, Math.cos(e) * 3.16], [Math.sin(e) * 3.16, 2.86, Math.cos(e) * 3.16], [Math.sin(a) * 3.16, 2.86, Math.cos(a) * 3.16], i % 2 ? '#e0a82e' : '#f7f0e2', 'stoff');
    kar.kugel(0.08, '#ffd98a', 'leuchte', [Math.sin(a) * 3.2, 2.5, Math.cos(a) * 3.2]);
  }
  kar.kugel(0.2, '#e6b93c', 'lack', [0, 4.2, 0]);
  const dreh = netz(kar);
  dreh.position.set(K.x, 0.3, K.z);
  const pferde = Array.from({ length: 6 }, (_, i) => {
    const f = ['#f7f0e2', '#b98a5c', '#e6d2b0'][i % 3]!;
    const c = BUNT[i % 6]!;
    const p = B().kapsel(0.2, 0.42, f, 'glatt', [0, 0.95, 0], [Math.PI / 2, 0, 0]).kapsel(0.11, 0.3, f, 'glatt', [0, 1.25, 0.34], [0.6, 0, 0]).kapsel(0.09, 0.18, f, 'glatt', [0, 1.45, 0.52], [1.9, 0, 0]).kasten(0, 1.1, 0, 0.42, 0.1, 0.34, c, 'stoff').kapsel(0.05, 0.3, ton(c, 0.8), 'stoff', [0, 1.36, 0.27], [0.6, 0, 0]).kapsel(0.05, 0.3, ton(c, 0.8), 'stoff', [0, 0.85, -0.42], [-0.3, 0, 0]).rolle(0.025, 0.025, 2.4, '#e6b93c', 'lack', [0, 1.5, 0], [0, 0, 0], 6);
    for (const [x, z, k] of [[-0.12, 0.26, -0.7], [0.12, 0.26, -0.3], [-0.12, -0.26, 0.6], [0.12, -0.26, 0.3]] as const) p.kapsel(0.05, 0.36, f, 'glatt', [x, 0.62, z], [k, 0, 0]);
    const g = netz(p, dreh);
    g.position.set(Math.sin(i * 1.047) * 2.1, 0, Math.cos(i * 1.047) * 2.1);
    g.rotation.y = i * 1.047 + Math.PI / 2;
    return g;
  });

  // Der Zug: Lok und vier Wagen auf einer Runde um die ganze Stadt.
  const GLEIS = 69;
  const lok = B();
  lok.kasten(0, 0.75, -0.9, 1.7, 0.3, 4.4, '#33363f', 'glatt').rolle(0.62, 0.62, 2.5, '#3f7f58', 'lack', [0, 1.5, 0.35], [Math.PI / 2, 0, 0], 20).rolle(0.66, 0.66, 0.2, '#2f3440', 'lack', [0, 1.5, 1.62], [Math.PI / 2, 0, 0], 20);
  lok.kasten(0, 1.75, -1.75, 1.7, 1.7, 1.5, '#3f7f58', 'lack').kasten(0, 2.68, -1.75, 2, 0.16, 1.9, '#2f3440', 'lack').rolle(0.17, 0.13, 0.7, '#2f3440', 'lack', [0, 2.3, 1.15], [0, 0, 0], 12).rolle(0.24, 0.18, 0.16, '#e6b93c', 'lack', [0, 2.68, 1.15], [0, 0, 0], 12).kugel(0.26, '#e6b93c', 'lack', [0, 2.12, 0.2], [1, 0.8, 1]);
  for (const s of [-1, 1]) {
    lok.kasten(s * 0.87, 1.95, -1.75, 0.04, 0.8, 0.95, '#8fb4c4', 'fensterlicht');
    for (const z of [-2.2, -1.2, -0.1, 0.9]) lok.rolle(0.42, 0.42, 0.14, '#c94f3f', 'lack', [s * 0.82, 0.6, z], [0, 0, Math.PI / 2], 16);
    lok.kugel(0.13, '#ffe2a0', 'leuchte', [s * 0.45, 1.05, 1.75]);
  }
  const zug = [netz(lok), ...[0, 1, 2, 3].map((i) => {
    const f = ['#c94f3f', '#e0a82e', '#c94f3f', '#e0a82e'][i]!;
    const b = B().kasten(0, 0.75, 0, 1.6, 0.25, 4.6, '#33363f', 'glatt').kasten(0, 1.6, 0, 1.75, 1.5, 4.5, f, 'holz').kasten(0, 2.45, 0, 1.95, 0.22, 4.75, '#4a4f58', 'schiefer');
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.kasten(s * 0.885, 1.85, -1.6 + k * 1.07, 0.04, 0.7, 0.75, '#8fb4c4', 'fensterlicht');
    for (const s of [-1, 1]) for (const z of [-1.6, 1.6]) b.rolle(0.36, 0.36, 0.14, '#2f3440', 'lack', [s * 0.78, 0.55, z], [0, 0, Math.PI / 2], 14);
    return netz(b);
  })];
  const gleis = (weg: number) => {
    const g = GLEIS;
    const r = 9;
    const gerade = 2 * (g - r);
    const bogen = (Math.PI / 2) * r;
    let s = ((weg % (4 * (gerade + bogen))) + 4 * (gerade + bogen)) % (4 * (gerade + bogen));
    const seite = Math.floor(s / (gerade + bogen));
    s -= seite * (gerade + bogen);
    let [x, z, a] = [0, 0, 0];
    if (s < gerade) [x, z, a] = [-g + r + s, -g, 0];
    else {
      a = (s - gerade) / r;
      [x, z] = [g - r + Math.sin(a) * r, -g + r - Math.cos(a) * r];
    }
    const w = (seite * Math.PI) / 2;
    return { x: x * Math.cos(w) - z * Math.sin(w), z: x * Math.sin(w) + z * Math.cos(w), blick: a + w };
  };

  // Boote.
  const boote = SEGLER.map(({ x, z }, i) => {
    const f = ['#c94f3f', '#f3ead6', '#e0a82e', '#4f9360', '#3f7fb8'][i]!;
    const dr = [2.1, 4, 1.2, 5.2, 0.6][i]!;
    const g = new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, Math.PI / 2, Math.PI / 2);
    const b = B().rein(g, f, 'holz', [0, 0.45, 0], [0, 0, 0], [0.95, 0.75, 2.4]).rein(new THREE.TorusGeometry(1, 0.07, 6, 30), '#f7f0e2', 'holz', [0, 0.46, 0], [Math.PI / 2, 0, 0], [0.95, 2.4, 1]);
    b.kasten(0, 0.3, 0, 1.6, 0.06, 3.6, '#a9784e', 'holz').kasten(0, 0.5, -0.5, 1.5, 0.08, 0.35, '#c79a68', 'holz');
    b.rolle(0.05, 0.06, 4.6, '#c79a68', 'holz', [0, 2.6, 0.3], [0, 0, 0], 8).viereck([0.04, 0.9, 0.2], [0.04, 0.9, -1.9], [0.04, 4.6, 0.2], [0.04, 4.6, 0.2], '#f7f0e2', 'stoff').viereck([0.03, 0.9, -1.9], [0.03, 0.9, 0.2], [0.03, 4.6, 0.2], [0.03, 4.6, 0.2], '#f7f0e2', 'stoff');
    const m = netz(b);
    m.position.set(x, -0.4, z);
    m.rotation.y = dr;
    return m;
  });
  const enten = [0, 2.2, 4.1].map((v, i) => {
    const m = netz(B().kugel(0.2, i ? '#f3e6d2' : '#8a6a48', 'stoff', [0, 0.12, 0], [0.85, 0.7, 1.3]).kugel(0.12, i ? '#f3e6d2' : '#3f7f58', 'glatt', [0, 0.34, 0.2]).kugel(0.06, '#e0902e', 'glatt', [0, 0.32, 0.33], [1, 0.5, 1.3]).kugel(0.09, i ? '#e6d6bc' : '#7a5a3c', 'stoff', [0, 0.18, -0.26], [0.7, 0.7, 1.3]));
    return { m, v };
  });

  // Rathausuhr.
  const uhr = new THREE.Group();
  uhr.position.set(0, 11.9, -52.34);
  const blatt = B().rolle(1.25, 1.25, 0.12, '#f7f0e2', 'leuchte', [0, 0, 0], [Math.PI / 2, 0, 0], 36).rein(new THREE.TorusGeometry(1.27, 0.12, 8, 40), '#8a6a3a', 'lack', [0, 0, 0.04]);
  for (let i = 0; i < 12; i++) blatt.kasten(Math.sin(i * 0.5236) * 1.02, Math.cos(i * 0.5236) * 1.02, 0.08, i % 3 ? 0.07 : 0.13, i % 3 ? 0.07 : 0.2, 0.03, '#33363f');
  netz(blatt, uhr);
  const zeiger = [[0.62, 0.11], [0.95, 0.075]].map(([l, b]) => netz(B().kasten(0, l! / 2 - 0.08, 0.12, b!, l!, 0.03, '#33363f'), uhr));
  szene.add(uhr);

  // Wasserstrahlen am Marktbrunnen: Tropfen als Instanzen.
  const tropfen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 5), new THREE.MeshBasicMaterial({ color: '#dff2f6', transparent: true, opacity: 0.8 }), 72);
  tropfen.frustumCulled = false;
  szene.add(tropfen);
  const o = new THREE.Object3D();

  // Leuchtfeuer: Lampe und zwei Strahlen, dunkel, bis die Geschichte zu Ende ist.
  const feuer = new THREE.Group();
  feuer.position.set(58.6, 12.4, -30.8);
  const linse = netz(B().kugel(0.55, '#fff0c0', 'leuchte', [0, 0, 0], [1, 1.2, 1]), feuer);
  const strahlStoff = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { staerke: { value: 0 } },
    vertexShader: 'varying float vL; varying vec3 vN, vV; void main(){ vL = position.x; vec4 p = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float staerke; varying float vL; varying vec3 vN, vV; void main(){ float k = pow(abs(dot(normalize(vN), normalize(vV))), 2.); gl_FragColor = vec4(1., .9, .66, staerke * k * pow(1. - vL / 46., 1.6)); }',
  });
  for (const s of [0, Math.PI]) {
    const g = new THREE.CylinderGeometry(4.6, 0.3, 46, 28, 1, true).rotateZ(-Math.PI / 2).translate(23, 0, 0);
    const m = new THREE.Mesh(g, strahlStoff);
    m.rotation.y = s;
    feuer.add(m);
  }
  szene.add(feuer);

  // Möwen: zwei Flügel, ein Bauch.
  const moewen = Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Group();
    netz(B().kapsel(0.08, 0.3, '#f7f5ee', 'glatt', [0, 0, 0], [Math.PI / 2, 0, 0]).kugel(0.08, '#f7f5ee', 'glatt', [0, 0.05, 0.26]).kugel(0.03, '#e0902e', 'glatt', [0, 0.04, 0.35], [0.7, 0.6, 1.6]), g);
    const fl = [-1, 1].map((s) => netz(B().viereck([0, 0, 0.12], [s * 0.8, 0.05, -0.05], [s * 0.8, 0.05, -0.14], [0, 0, -0.12], '#e9ebe8', 'glatt').viereck([s * 0.8, 0.05, -0.05], [0, 0, 0.12], [0, 0, -0.12], [s * 0.8, 0.05, -0.14], '#d5dadb', 'glatt'), g));
    szene.add(g);
    return { g, fl, i };
  });

  return (zeit: number, dt: number, stunde: number, nacht: number, turm: boolean, ruhig: boolean, rummel: number) => {
    const t = ruhig ? 0 : zeit;
    rad.rotation.z = -gondel(0, rummel).winkel;
    gondeln.forEach((g, i) => {
      const o = gondel(i, rummel);
      g.position.set(o.x, o.y, o.z);
      g.rotation.z = ruhig ? 0 : Math.sin(rummel * 0.9 + i) * 0.03;
    });
    dreh.rotation.y = rummel * 0.45;
    pferde.forEach((p, i) => { p.position.y = pferd(i, rummel).y - 0.3; });
    // Zug: 9 m/s, eine Runde dauert rund eine Minute.
    zug.forEach((v, i) => {
      const p = gleis(t * 9 - (i ? 0.6 : 0) - i * 5);
      v.position.set(p.x, 0.06 + gleisHoehe(p.x, p.z), p.z);
      v.rotation.set(0, -p.blick + Math.PI / 2, 0);
    });
    boote.forEach((b, i) => {
      b.position.y = -0.42 + Math.sin(t * 0.8 + i * 2) * 0.05;
      b.rotation.z = Math.sin(t * 0.7 + i) * 0.04;
    });
    enten.forEach(({ m, v }) => {
      const a = v + t * 0.12;
      m.position.set(-28 + Math.cos(a) * 2.1, 0.06, 25 + Math.sin(a * 1.0) * 1.9);
      m.rotation.y = -a;
    });
    zeiger[0]!.rotation.z = -(stunde / 12) * 6.2832;
    zeiger[1]!.rotation.z = -(stunde % 1) * 6.2832;
    for (let i = 0; i < 72; i++) {
      const u = (t * 0.75 + i / 9) % 1;
      const a = (i % 8) * 0.785;
      o.position.set(27 + Math.sin(a) * u * 1.5, 1.25 + u * 2.1 - u * u * 2.75, -25.5 + Math.cos(a) * u * 1.5);
      o.scale.setScalar(1 - u * 0.35);
      o.updateMatrix();
      tropfen.setMatrixAt(i, o.matrix);
    }
    tropfen.instanceMatrix.needsUpdate = true;
    linse.visible = turm;
    const s = strahlStoff.uniforms['staerke']!;
    s.value += ((turm ? 0.05 + nacht * 0.26 : 0) - (s.value as number)) * Math.min(1, dt * 1.5);
    feuer.visible = (s.value as number) > 0.004;
    // Eine Umdrehung in zwölf Sekunden: ein wandernder Strahl, kein Blinken.
    feuer.rotation.y = ruhig ? 0.6 : zeit * 0.52;
    for (const { g, fl, i } of moewen) {
      const a = t * (0.16 + i * 0.018) + i * 1.7;
      g.position.set(59 + Math.cos(a) * (8 + i * 2), 8 + i * 1.3 + Math.sin(t * 0.5 + i) * 0.7, -14 + i * 9 + Math.sin(a) * 9);
      g.rotation.y = -a;
      const s2 = Math.sin(t * 6 + i * 2) * 0.35 * (Math.sin(t * 0.7 + i) > -0.2 ? 1 : 0.15);
      fl[0]!.rotation.z = -s2;
      fl[1]!.rotation.z = s2;
      g.visible = nacht < 0.7;
    }
  };
}
