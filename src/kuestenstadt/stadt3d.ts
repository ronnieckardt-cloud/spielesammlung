import * as THREE from 'three';
import { rng } from '../core/rng';
import { Bauer } from './bauer';
import { FAHRBAHN, HAUSFRONT, L, MAUERN, MAUER_X, ORT, QUERSTRASSEN, QUER_HALB, SPERRE_X, TURM, bodenhoehe, type Haus } from './ort';
import type { Flaeche, Texturen } from './texturen';
import { wagenBauen, type Teil, type WagenArt } from './wagen3d';

/**
 * Ein 240-Meter-Stück Palm Drive, fünfmal hintereinander aufgestellt.
 *
 * Alle Kopien teilen sich dieselben Körper und Werkstoffe; im Speicher liegt das Stück einmal.
 */

type Stoff =
  | 'putz' | 'glatt' | 'glas' | 'laden' | 'metall' | 'stoff' | 'schild' | 'gehweg' | 'gras' | 'asphalt'
  | 'fahrbahn' | 'zebra' | 'holz' | 'turm' | 'busch' | 'lampe' | 'neon';

export type Werkstoffe = ReturnType<typeof werkstoffeBauen>;

export function werkstoffeBauen(t: Texturen) {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const belag = (f: Flaeche, rauh: number, relief = 1) =>
    std({ map: f.map, normalMap: f.normalMap, roughness: rauh, normalScale: new THREE.Vector2(relief, relief) });
  const auflage = (map: THREE.Texture) =>
    std({ map, transparent: true, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false });
  const s = {
    putz: belag(t.putz, 0.88, 0.5),
    glatt: std({ roughness: 0.6 }),
    // Fensterglas: dahinter ein Zimmer, davor der gespiegelte Himmel.
    glas: std({ map: t.fenster, emissiveMap: t.fensterLicht, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.06, metalness: 0.42, envMapIntensity: 1.5 }),
    laden: std({ map: t.fenster, emissiveMap: t.fensterLicht, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.04, metalness: 0.3, envMapIntensity: 1.3 }),
    metall: std({ roughness: 0.32, metalness: 0.85 }),
    stoff: std({ roughness: 0.92, side: THREE.DoubleSide }),
    schild: std({ map: t.schild, emissiveMap: t.schildLicht, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5 }),
    gehweg: belag(t.gehweg, 0.86, 0.8),
    gras: belag(t.gras, 0.95, 0.9),
    asphalt: belag(t.asphalt, 0.8, 0.9),
    fahrbahn: auflage(t.fahrbahn),
    zebra: auflage(t.zebra),
    holz: std({ map: t.rinde, roughness: 0.75 }),
    turm: std({ map: t.turm, emissiveMap: t.turmLicht, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.22, metalness: 0.55 }),
    busch: std({ map: t.gras.map, normalMap: t.gras.normalMap, roughness: 0.95 }),
    lampe: std({ color: 0xfff2dc, emissive: 0xffc98a, emissiveIntensity: 0, roughness: 0.4 }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
  } satisfies Record<Stoff, THREE.Material>;
  return s;
}

const GESCHOSS = 3.4;
const WEISS = 0xfbf8f1;

/** Ein Hotel im Stil der dreißiger Jahre: Fensterbänder, Augenbrauen-Simse, Mittelturm mit Leuchtschrift. */
function hausBauen(b: Bauer<Stoff>, h: Haus, w: ReturnType<typeof rng>) {
  const x0 = HAUSFRONT;
  const hoehe = h.stock * GESCHOSS;
  const von = h.z - h.laenge / 2;
  const T = h.tiefe;
  const EG = 3.9;
  const oben = hoehe + 0.5;

  // Baukörper; die Front selbst entsteht aus Pfeilern und Brüstungen davor.
  b.kasten('putz', x0 + 0.45 + (T - 0.45) / 2, oben / 2, h.z, T - 0.45, oben, h.laenge - 0.02, h.farbe);
  b.kasten('putz', x0 + 0.24, oben + 0.35, h.z, 0.5, 0.75, h.laenge, h.farbe);
  b.kasten('glatt', x0 + 0.18, oben + 0.76, h.z, 0.72, 0.12, h.laenge + 0.1, WEISS);
  for (const s of [-1, 1]) b.kasten('putz', x0 + T / 2, oben + 0.3, h.z + s * (h.laenge / 2 - 0.12), T, 0.6, 0.24, h.farbe);
  for (let i = 0; i < 4; i++) {
    b.kasten('metall', x0 + 4 + w.zahl() * (T - 7), oben + 0.7, von + 3 + w.zahl() * (h.laenge - 6), 1.6, 1.3, 2, 0xb8bcbd);
  }

  const felder = Math.max(4, Math.round(h.laenge / 3.3));
  const fb = h.laenge / felder;
  const mitte = h.art === 0 ? Math.floor(felder / 2) : -1;

  const zimmer = () => {
    const i = w.ganzzahl(16);
    const u = (i % 4) / 4;
    const v = 1 - Math.floor(i / 4) / 4;
    return [u + 0.004, v - 0.246, u + 0.246, v - 0.004] as const;
  };

  for (let i = 0; i < felder; i++) {
    const z = von + (i + 0.5) * fb;
    const breit = fb - (h.art === 2 ? 1.3 : 0.75);

    // --- Erdgeschoss: Schaufenster ---
    const xg = x0 + 0.32;
    if (i !== mitte) {
      b.viereck('laden', [[xg, 0.55, z - breit / 2], [xg, 0.55, z + breit / 2], [xg, 3.05, z + breit / 2], [xg, 3.05, z - breit / 2]], zimmer());
      b.kasten('putz', x0 + 0.24, 0.27, z, 0.5, 0.55, fb, h.farbe);
      b.kasten('glatt', x0 + 0.2, 0.56, z, 0.3, 0.07, breit, WEISS);
      b.kasten('metall', xg - 0.03, 1.8, z, 0.05, 2.5, 0.05, 0x2c3032);
      b.kasten('metall', xg - 0.03, 2.5, z, 0.05, 0.05, breit, 0x2c3032);
      // Markise, gestreift
      const m0 = 3.12;
      const m1 = 2.55;
      const aus = 1.35;
      if (h.art !== 2) {
        const st = 8;
        for (let k = 0; k < st; k++) {
          const a = z - breit / 2 + (k / st) * breit;
          const c = a + breit / st;
          const f = k % 2 ? WEISS : h.akzent;
          b.viereck('stoff', [[x0 - aus, m1, a], [x0 - aus, m1, c], [x0, m0, c], [x0, m0, a]], undefined, f);
          b.viereck('stoff', [[x0 - aus, m1 - 0.22, a], [x0 - aus, m1 - 0.22, c], [x0 - aus, m1, c], [x0 - aus, m1, a]], undefined, f);
        }
      }
    } else {
      // Eingang mit Vordach
      b.viereck('laden', [[xg, 0.02, z - 1.2], [xg, 0.02, z + 1.2], [xg, 2.8, z + 1.2], [xg, 2.8, z - 1.2]], zimmer());
      for (const d of [-1.2, 0, 1.2]) b.kasten('metall', xg - 0.04, 1.4, z + d, 0.07, 2.8, 0.07, 0xc9a45c);
      b.kasten('glatt', x0 - 0.85, 3.15, z, 2.2, 0.26, fb + 1.2, WEISS);
      b.kasten('neon', x0 - 1.96, 3.15, z, 0.03, 0.06, fb + 1.1, h.akzent);
    }
    b.kasten('putz', x0 + 0.24, 1.95, z - fb / 2, 0.5, EG, fb - breit, h.farbe);
    b.kasten('putz', x0 + 0.24, 3.5, z, 0.5, 0.86, fb, h.farbe);

    // --- Obergeschosse ---
    for (let g = 1; g < h.stock; g++) {
      const y0 = 0.5 + g * GESCHOSS;
      const yb = y0 + 0.8;
      const yt = y0 + 2.55;
      if (i === mitte) continue;
      const tuer = h.art === 1;
      const yu = tuer ? y0 + 0.06 : yb;
      b.viereck('glas', [[xg, yu, z - breit / 2], [xg, yu, z + breit / 2], [xg, yt, z + breit / 2], [xg, yt, z - breit / 2]], zimmer());
      for (const d of [-breit / 2 + 0.03, 0, breit / 2 - 0.03]) {
        b.kasten('glatt', xg - 0.04, (yu + yt) / 2, z + d, 0.07, yt - yu, 0.06, WEISS);
      }
      b.kasten('glatt', xg - 0.04, yt - 0.03, z, 0.07, 0.07, breit, WEISS);
      b.kasten('glatt', xg - 0.04, yu + (yt - yu) * 0.68, z, 0.06, 0.05, breit, WEISS);
      // Pfeiler und Sturz
      b.kasten('putz', x0 + 0.24, y0 + 1.55, z - fb / 2, 0.5, GESCHOSS, fb - breit, h.farbe);
      b.kasten('putz', x0 + 0.24, y0 + 2.95, z, 0.5, 0.82, breit + 0.02, h.farbe);
      if (!tuer) {
        b.kasten('putz', x0 + 0.24, y0 + 0.35, z, 0.5, 0.9, breit + 0.02, h.farbe);
        b.kasten('glatt', x0 - 0.02, yb - 0.02, z, 0.2, 0.09, breit + 0.16, WEISS);
      } else {
        // Balkon mit Glasbrüstung
        b.kasten('glatt', x0 - 0.62, y0 - 0.02, z, 1.4, 0.16, fb - 0.3, WEISS);
        b.kasten('metall', x0 - 1.28, y0 + 1.05, z, 0.05, 0.05, fb - 0.3, 0xe8eaea);
        for (let k = 0; k <= 8; k++) {
          b.kasten('metall', x0 - 1.28, y0 + 0.55, z - (fb - 0.34) / 2 + (k / 8) * (fb - 0.34), 0.025, 1, 0.025, 0xe8eaea);
        }
        if (w.zahl() < 0.5) {
          b.kasten('stoff', x0 - 0.7, y0 + 0.3, z + 0.4, 0.5, 0.1, 0.5, h.akzent);
          b.kasten('stoff', x0 - 0.48, y0 + 0.58, z + 0.4, 0.07, 0.5, 0.5, h.akzent);
        }
      }
    }
    if (h.art === 2) {
      // Arkade vor dem Erdgeschoss
      b.kasten('glatt', x0 - 0.12, 1.7, z - fb / 2, 0.5, 3.4, 0.55, WEISS);
      b.kasten('glatt', x0 - 0.2, 3.45, z, 0.75, 0.34, fb, WEISS);
    }
  }
  b.kasten('putz', x0 + 0.24, oben / 2, von + h.laenge - 0.1, 0.5, oben, 0.34, h.farbe);

  // Augenbrauen: durchlaufende Simse über jedem Geschoss. Ihr Schatten macht die Fassade.
  for (let g = 1; g < h.stock; g++) {
    if (h.art === 1) continue;
    const y = 0.5 + g * GESCHOSS + 2.68;
    b.kasten('glatt', x0 - 0.22, y, h.z, 0.62, 0.11, h.laenge - 0.5, WEISS);
  }
  b.kasten('glatt', x0 - 0.02, 3.95, h.z, 0.24, 0.14, h.laenge, h.akzent);

  if (h.art === 0) {
    const z = von + (mitte + 0.5) * fb;
    b.kasten('putz', x0 + 0.1, (oben + 2.6 + 3.3) / 2, z, 0.95, oben + 2.6 - 3.3, fb, h.farbe);
    for (const d of [-fb * 0.32, 0, fb * 0.32]) {
      b.kasten('glatt', x0 - 0.42, (oben + 3.6 + 4) / 2, z + d, 0.18, oben + 3.6 - 4, 0.24, WEISS);
      b.kasten('neon', x0 - 0.53, (oben + 3.2 + 4.4) / 2, z + d, 0.03, oben + 3.2 - 4.4, 0.05, h.akzent);
    }
    b.kasten('glatt', x0 + 0.1, oben + 2.66, z, 1.2, 0.16, fb + 0.3, WEISS);
  }
  // Seitenwände: An den Querstraßen sieht man sie ganz, dort wäre blanker Putz eine Attrappe.
  for (const s of [-1, 1]) {
    const zs = h.z + (s * h.laenge) / 2;
    for (let g = 1; g < h.stock; g++) {
      const y = 0.5 + g * GESCHOSS + 1.65;
      for (let x = x0 + 2.4; x < x0 + T - 1.4; x += 3.3) {
        const za = zs + s * 0.03;
        const [l, r] = s > 0 ? [x - 0.75, x + 0.75] : [x + 0.75, x - 0.75];
        b.viereck('glas', [[l, y - 0.85, za], [r, y - 0.85, za], [r, y + 0.85, za], [l, y + 0.85, za]], zimmer());
        b.kasten('glatt', x, y - 0.9, zs + s * 0.05, 1.74, 0.1, 0.2, WEISS);
        b.kasten('glatt', x, y + 0.9, zs + s * 0.05, 1.74, 0.1, 0.14, WEISS);
        for (const d of [-0.8, 0, 0.8]) b.kasten('glatt', x + d, y, zs + s * 0.04, 0.07, 1.8, 0.1, WEISS);
      }
    }
    b.kasten('glatt', x0 + T / 2, 3.95, zs, T, 0.14, 0.12, h.akzent);
  }
  // Senkrechte Leuchtfahne quer zur Straße, von beiden Seiten lesbar.
  const sz = h.art === 0 ? von + 1.2 : h.z;
  const sh = Math.min(7.6, hoehe - 3.6);
  const sy = 4.4 + sh / 2;
  const sb = sh / 8;
  const u = h.schild / 6;
  const X = x0 - 0.45 - sb;
  b.kasten('metall', x0 - 0.3 - sb / 2, sy, sz, sb + 0.3, sh + 0.1, 0.24, 0x3a3e41);
  b.viereck('schild', [[X, sy - sh / 2, sz + 0.13], [X + sb, sy - sh / 2, sz + 0.13], [X + sb, sy + sh / 2, sz + 0.13], [X, sy + sh / 2, sz + 0.13]], [u, 0, u + 1 / 6, 1]);
  b.viereck('schild', [[X + sb, sy - sh / 2, sz - 0.13], [X, sy - sh / 2, sz - 0.13], [X, sy + sh / 2, sz - 0.13], [X + sb, sy + sh / 2, sz - 0.13]], [u, 0, u + 1 / 6, 1]);

  // Café vor dem Haus
  if (h.art !== 1) {
    for (let z = von + 3; z < von + h.laenge - 3; z += 4.6) {
      if (w.zahl() < 0.3) continue;
      const x = x0 - 0.95;
      b.koerper('glatt', new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18), x, 0.88, z, WEISS);
      b.koerper('metall', new THREE.CylinderGeometry(0.03, 0.16, 0.74, 10), x, 0.5, z, 0x8d9294);
      for (const s of [-1, 1]) {
        b.kasten('holz', x, 0.6, z + s * 0.72, 0.42, 0.05, 0.42, 0xd9b48a);
        b.kasten('holz', x, 0.88, z + s * 0.92, 0.42, 0.52, 0.04, 0xd9b48a);
        for (const q of [-0.17, 0.17]) b.kasten('metall', x + q, 0.36, z + s * 0.72, 0.03, 0.46, 0.36, 0x54595c);
      }
    }
  }
}

function kegelschirm(b: Bauer<Stoff>, x: number, y: number, z: number, farbe: number) {
  b.koerper('metall', new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), x, y + 1.15, z, 0xdddddd);
  const g = new THREE.ConeGeometry(1.25, 0.5, 8, 1, true);
  const c = g.toNonIndexed();
  c.computeVertexNormals();
  b.koerper('stoff', c, x, y + 2.35, z, farbe);
}

/** Palmenkrone: gebogene, in der Mitte gefaltete Wedel. */
function kroneBauen(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const w = rng(12);
  const WEDEL = 24;
  const T = 8;
  for (let i = 0; i < WEDEL; i++) {
    const dreh = i * 2.399 + w.zahl() * 0.3;
    // Junge Wedel stehen auf, alte hängen.
    const alt = i / WEDEL;
    let steigung = 1.15 - alt * 1.55;
    const lang = 3.1 + w.zahl() * 0.7 - Math.abs(alt - 0.5) * 0.8;
    let r = 0.05;
    let y = 0;
    const basis = pos.length / 3;
    for (let k = 0; k <= T; k++) {
      const t = k / T;
      const breite = 0.62 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t + 0.18)));
      const falte = 0.26 * breite * (1 - t * 0.4);
      for (const s of [-1, 0, 1]) {
        const q = s * breite;
        const h = y - Math.abs(s) * falte;
        pos.push(Math.cos(dreh) * r - Math.sin(dreh) * q, h, Math.sin(dreh) * r + Math.cos(dreh) * q);
        uv.push(0.5 + s * 0.5, t);
      }
      r += Math.cos(steigung) * (lang / T);
      y += Math.sin(steigung) * (lang / T);
      steigung -= 0.2 + t * 0.12;
    }
    for (let k = 0; k < T; k++) {
      for (const s of [0, 1]) {
        const a = basis + k * 3 + s;
        idx.push(a, a + 1, a + 4, a, a + 4, a + 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // Normalen wie auf einer Kugel um den Ansatz: So wird die Krone als Ganzes beleuchtet, statt
  // dass jeder zweite Wedel schwarz erscheint.
  const nor = pos.map((_, i) => (i % 3 === 1 ? pos[i]! * 0.5 + 1.3 : pos[i]! * 0.55));
  for (let i = 0; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i]!, nor[i + 1]!, nor[i + 2]!);
    nor[i]! /= l;
    nor[i + 1]! /= l;
    nor[i + 2]! /= l;
  }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export const TYPEN: readonly WagenArt[] = ['limousine', 'kombi', 'flach'];

export type WagenStoffe = Record<Teil, THREE.Material>;

export function wagenStoffe(lack: THREE.Color | null, t: Texturen): WagenStoffe {
  return {
    // Klarlack über Grundfarbe: Die zweite, glatte Schicht spiegelt den Himmel scharf.
    lack: lack
      ? new THREE.MeshPhysicalMaterial({ color: lack, roughness: 0.42, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.2 })
      : new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.35, envMapIntensity: 1.15 }),
    glas: new THREE.MeshStandardMaterial({ color: 0x12181b, roughness: 0.03, metalness: 0.5, envMapIntensity: 1.6, transparent: true, opacity: lack ? 0.62 : 0.93 }),
    chrom: new THREE.MeshStandardMaterial({ color: 0xe6e8e8, roughness: 0.13, metalness: 1, envMapIntensity: 1.25 }),
    gummi: new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.9 }),
    dunkel: new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.75 }),
    rot: new THREE.MeshStandardMaterial({ color: 0xa3101a, roughness: 0.22, emissive: 0xff0804, emissiveIntensity: 0.12 }),
    weiss: new THREE.MeshStandardMaterial({ color: 0xf5f7f6, roughness: 0.12, metalness: 0.2, emissive: 0xfff0d0, emissiveIntensity: 0.1 }),
    holz: new THREE.MeshStandardMaterial({ map: t.rinde, color: 0xb98a5e, roughness: 0.8 }),
    innen: new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.85 }),
    haut: new THREE.MeshStandardMaterial({ color: 0xc98f68, roughness: 0.7 }),
    hemd: new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.85 }),
  };
}

export function stadtBauen(t: Texturen) {
  const stoffe = werkstoffeBauen(t);
  const b = new Bauer<Stoff>();
  const w = rng(314);

  // --- Böden ---
  const flaeche = (stoff: Stoff, x0: number, x1: number, z0: number, z1: number, y: number, meter: number, farbe = 0xffffff) =>
    b.viereck(stoff, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [x0 / meter, -z1 / meter, x1 / meter, -z0 / meter], farbe);
  flaeche('asphalt', -FAHRBAHN, FAHRBAHN, 0, L, 0, 4);
  for (let z = 0; z < L; z += 24) flaeche('fahrbahn', -FAHRBAHN, FAHRBAHN, z, z + 24, 0.006, 1e9);
  for (const q of QUERSTRASSEN) {
    for (const [a, c] of q === 0 ? [[0, QUER_HALB], [L - QUER_HALB, L]] as const : [[q - QUER_HALB, q + QUER_HALB]] as const) {
      flaeche('asphalt', FAHRBAHN, 150, a, c, 0, 4);
    }
  }
  // Die Fahrbahn-Auflage braucht die ganze Kachel, nicht Meter.
  for (const q of [0, 120]) {
    const a = q + QUER_HALB;
    const c = q + 120 - QUER_HALB;
    flaeche('gehweg', FAHRBAHN + 0.16, HAUSFRONT + 0.4, a, c, 0.14, 5);
    flaeche('gehweg', HAUSFRONT + 0.4, 150, a, c, 0.139, 5, 0xc9c4ba);
    b.kasten('glatt', FAHRBAHN + 0.08, 0.04, (a + c) / 2, 0.17, 0.2, c - a, 0xc3beb4);
    for (const z of [a, c]) b.kasten('glatt', 30, 0.04, z, 42, 0.2, 0.17, 0xc3beb4);
    for (const z of [a - 3.4, c + 0.4]) {
      const zz = z < 0 ? z + L : z;
      b.viereck('zebra', [[-FAHRBAHN, 0.012, zz + 3], [FAHRBAHN, 0.012, zz + 3], [FAHRBAHN, 0.012, zz], [-FAHRBAHN, 0.012, zz]]);
    }
  }
  b.kasten('glatt', -FAHRBAHN - 0.08, 0.04, L / 2, 0.17, 0.2, L, 0xc3beb4);
  flaeche('gehweg', -13, -FAHRBAHN - 0.16, 0, L, 0.14, 5);
  flaeche('gras', MAUER_X, -13, 0, L, 0.142, 5);
  for (const q of QUERSTRASSEN) {
    for (const [a, c] of q === 0 ? [[0, 4], [L - 4, L]] as const : [[q - 4, q + 4]] as const) flaeche('gehweg', MAUER_X - 3, -13, a, c, 0.15, 5, 0xf2d9c2);
  }

  // --- Häuser und Türme dahinter ---
  for (const h of ORT.haeuser) hausBauen(b, h, w);
  for (let i = 0; i < 9; i++) {
    const hoch = 32 + w.zahl() * 62;
    const x = 58 + (i % 3) * 34 + w.zahl() * 10;
    // Nie auf der Querstraße: Die läuft sichtbar zwischen den Türmen weiter.
    const z = (i < 5 ? 26 + i * 17 : 148 + (i - 5) * 23) + w.zahl() * 3;
    const br = 15 + w.zahl() * 10;
    const ti = 15 + w.zahl() * 9;
    const f = [0xffffff, 0xf3e6d2, 0xdfeaf0, 0xf7ddd0][i % 4]!;
    b.kasten('turm', x, hoch / 2, z, br, hoch, ti, f, 14);
    for (let y = 4; y < hoch; y += 6.8) b.kasten('glatt', x - 0.3, y, z, br + 1.6, 0.35, ti + 1, WEISS);
    b.kasten('glatt', x, hoch + 1.4, z, br * 0.5, 2.8, ti * 0.5, 0xd4d6d4);
  }

  // --- Strandmauer, Promenade, Hecken, Bänke, Papierkörbe ---
  for (const m of MAUERN) {
    b.kasten('putz', m.x, 0.4, m.z, m.breite, 0.52, m.tiefe, 0xe9d9be);
    b.kasten('glatt', m.x, 0.7, m.z, m.breite + 0.14, 0.1, m.tiefe + 0.1, 0xf6ead6);
  }
  const ballen = new THREE.IcosahedronGeometry(1, 2);
  for (let z = 12; z < L - 8; z += 1.05) {
    if (z % 40 < 14) continue;
    const g = ballen.clone();
    const r = 0.42 + w.zahl() * 0.13;
    g.rotateY(w.zahl() * 6);
    g.scale(r * 1.05, r * 0.95, r * 1.25);
    b.koerper('busch', g, -13.6, 0.42, z, w.zahl() < 0.14 ? 0xff9fc0 : 0xb9d79a);
  }
  for (let z = 8; z < L; z += 20) {
    for (const [x, y, dx] of [[-14.6, 0.6, 0], [-14.88, 0.92, 1]] as const) {
      b.kasten('holz', x, y, z, dx ? 0.06 : 0.55, dx ? 0.5 : 0.06, 1.8, 0xd0a074);
    }
    for (const s of [-0.75, 0.75]) b.kasten('metall', -14.6, 0.36, z + s, 0.5, 0.46, 0.06, 0x2d3133);
    b.koerper('metall', new THREE.CylinderGeometry(0.25, 0.22, 0.85, 14), 9.9, 0.56, z + 5.2, 0x2f6d63);
  }

  // --- Ende der Querstraßen: Tröge mit Hecke, davor eine rot-weiße Schranke ---
  for (const q of QUERSTRASSEN) {
    for (let d = -13.5; d <= 13.6; d += 3) {
      const z = (q + d + L) % L;
      b.kasten('putz', SPERRE_X, 0.42, z, 1.3, 0.84, 2.6, 0xe9d9be);
      b.kasten('glatt', SPERRE_X, 0.86, z, 1.42, 0.09, 2.72, 0xf6ead6);
      for (const s of [-0.8, 0, 0.8]) {
        const g = ballen.clone();
        g.rotateY(w.zahl() * 6);
        g.scale(0.55, 0.5 + w.zahl() * 0.14, 0.6);
        b.koerper('busch', g, SPERRE_X, 1.12, z + s, w.zahl() < 0.2 ? 0xff9fc0 : 0xb9d79a);
      }
    }
    for (let i = 0; i < 12; i++) {
      b.kasten('glatt', SPERRE_X - 1.1, 0.95, (q - 6.05 + i * 1.1 + L) % L, 0.07, 0.28, 1.1, i % 2 ? WEISS : 0xd2362f);
    }
    for (const d of [-5.6, 0, 5.6]) b.kasten('metall', SPERRE_X - 1.04, 0.5, (q + d + L) % L, 0.07, 1, 0.09, 0xb9bdbe);
  }

  // --- Laternen ---
  for (const l of ORT.laternen) {
    const s = Math.sign(l.x);
    b.koerper('metall', new THREE.CylinderGeometry(0.06, 0.11, 6.6, 12), l.x, 3.4, l.z, 0xe8ebe9);
    b.koerper('metall', new THREE.CylinderGeometry(0.17, 0.2, 0.7, 12), l.x, 0.48, l.z, 0xe8ebe9);
    b.kasten('metall', l.x - s * 0.8, 6.72, l.z, 1.8, 0.07, 0.09, 0xe8ebe9);
    b.kasten('metall', l.x - s * 1.6, 6.7, l.z, 0.7, 0.1, 0.28, 0xe8ebe9);
    b.kasten('lampe', l.x - s * 1.6, 6.63, l.z, 0.6, 0.05, 0.22);
  }

  // --- Strand: Schirme, Liegen, Rettungsturm ---
  const BUNT = [0xe2574c, 0x2fa39a, 0xf0b23a, 0x3b7fb5, 0xffffff, 0xd9547e];
  for (let i = 0; i < 46; i++) {
    // Der Streifen an der Mauer bleibt frei: Dort führen Rennen und Lieferungen entlang.
    const x = -36.5 - w.zahl() * 9;
    const z = 6 + w.zahl() * (L - 12);
    if (Math.abs(z - TURM.z) < 7 || Math.abs(z - 120) < 8) continue;
    const y = bodenhoehe(x, z);
    const f = BUNT[w.ganzzahl(BUNT.length)]!;
    kegelschirm(b, x, y, z, f);
    for (const s of [-0.85, 0.85]) {
      b.kasten('stoff', x + 0.1, y + 0.32, z + s, 1.5, 0.08, 0.6, f);
      b.kasten('stoff', x + 0.92, y + 0.52, z + s, 0.12, 0.5, 0.6, f);
      b.kasten('glatt', x + 0.1, y + 0.15, z + s, 1.3, 0.24, 0.06, WEISS);
    }
  }
  const ty = bodenhoehe(TURM.x, TURM.z);
  for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) b.kasten('holz', TURM.x + x, ty + 0.9, TURM.z + z, 0.2, 1.8, 0.2, 0xe9d6b8);
  b.kasten('holz', TURM.x, ty + 1.85, TURM.z, 4.2, 0.14, 4.2, 0xe9d6b8);
  for (let i = 0; i < 9; i++) b.kasten('glatt', TURM.x + 0.2, ty + 3, TURM.z - 1.2 + i * 0.3, 2.4, 2.2, 0.3, i % 2 ? 0xffd45e : 0xf26a8d);
  b.kasten('glas', TURM.x - 1.02, ty + 3.3, TURM.z, 0.06, 0.9, 1.7);
  b.kasten('glatt', TURM.x, ty + 4.2, TURM.z, 3.6, 0.16, 3.6, 0x2fa39a);
  b.kasten('glatt', TURM.x, ty + 4.34, TURM.z, 2.6, 0.16, 2.6, WEISS);
  for (const s of [-2, 2]) b.kasten('glatt', TURM.x, ty + 2.6, TURM.z + s, 4.2, 0.08, 0.08, WEISS);
  b.koerper('glatt', new THREE.CylinderGeometry(0.03, 0.03, 2, 6), TURM.x, ty + 5.3, TURM.z, WEISS);
  b.kasten('stoff', TURM.x, ty + 6, TURM.z + 0.45, 0.02, 0.5, 0.9, 0x35a853);

  const gruppe = new THREE.Group();
  for (const [stoff, geo] of b.fertig()) {
    if (stoff === 'fahrbahn') {
      // Eigene Bildkoordinaten: jede 24-m-Bahn zeigt das ganze Bild einmal.
      const p = geo.attributes.position!;
      const u = geo.attributes.uv!;
      for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + FAHRBAHN) / (2 * FAHRBAHN), -p.getZ(i) / 24);
    }
    const netz = new THREE.Mesh(geo, stoffe[stoff]);
    netz.castShadow = !['asphalt', 'gehweg', 'gras', 'fahrbahn', 'zebra', 'neon', 'turm'].includes(stoff);
    netz.receiveShadow = stoff !== 'neon';
    gruppe.add(netz);
  }

  // --- Sandfläche: gewölbt, mit Gefälle ---
  const sandGeo = new THREE.PlaneGeometry(36, L, 36, 96);
  sandGeo.rotateX(-Math.PI / 2);
  sandGeo.translate(MAUER_X - 18, 0, L / 2);
  const sp = sandGeo.attributes.position!;
  const su = sandGeo.attributes.uv!;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i);
    const welle = Math.sin((z / L) * Math.PI * 2 * 9 + x * 0.6) * Math.sin(x * 0.45 + (z / L) * Math.PI * 2 * 4) * 0.045;
    sp.setY(i, bodenhoehe(x, 60) - 0.02 + (x < MAUER_X - 2 ? welle : 0));
    su.setXY(i, x / 6, z / 6);
  }
  sandGeo.computeVertexNormals();
  const sandStoff = new THREE.MeshStandardMaterial({ map: t.sand.map, normalMap: t.sand.normalMap, roughness: 0.95 });
  // Zum Wasser hin wird der Sand nass: dunkler und spiegelnd.
  sandStoff.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNass;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNass = smoothstep(-44.5, -49., position.x);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNass;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(1., .5, vNass);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, vNass);');
  };
  const sand = new THREE.Mesh(sandGeo, sandStoff);
  sand.receiveShadow = true;
  gruppe.add(sand);

  // --- Palmen ---
  const o = new THREE.Object3D();
  const biegung = 0.9;
  const stammKurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(biegung * 0.12, 0.33, 0), new THREE.Vector3(biegung * 0.45, 0.68, 0), new THREE.Vector3(biegung, 1, 0),
  ]);
  const stammGeo = new THREE.TubeGeometry(stammKurve, 10, 0.17, 10);
  const stp = stammGeo.attributes.position!;
  const stu = stammGeo.attributes.uv!;
  for (let i = 0; i < stp.count; i++) {
    const m = stammKurve.getPointAt(Math.min(1, stu.getX(i)));
    const dick = 1.25 - stu.getX(i) * 0.6 + Math.max(0, 0.08 - stu.getX(i)) * 7;
    stp.setXYZ(i, m.x + (stp.getX(i) - m.x) * dick, m.y, stp.getZ(i) * dick);
    stu.setXY(i, stu.getY(i) * 2, stu.getX(i) * 5);
  }
  stammGeo.computeVertexNormals();
  const n = ORT.palmen.length;
  const staemme = new THREE.InstancedMesh(stammGeo, new THREE.MeshStandardMaterial({ map: t.rinde, color: 0xd8cbb8, roughness: 0.95 }), n);
  const kronenStoff = new THREE.MeshStandardMaterial({ map: t.wedel, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, color: 0xf0f4d8 });
  const kronen = new THREE.InstancedMesh(kroneBauen(), kronenStoff, n);
  ORT.palmen.forEach((p, i) => {
    o.position.set(p.x, 0, p.z);
    o.rotation.set(0, p.dreh, 0);
    o.scale.set(1, p.hoehe, 1);
    o.updateMatrix();
    staemme.setMatrixAt(i, o.matrix);
    o.position.set(p.x + Math.cos(p.dreh) * biegung, p.hoehe, p.z - Math.sin(p.dreh) * biegung);
    o.rotation.set(0, p.dreh * 3, 0);
    o.scale.setScalar(0.92 + (p.hoehe - 6) * 0.05);
    o.updateMatrix();
    kronen.setMatrixAt(i, o.matrix);
  });
  for (const k of [staemme, kronen]) {
    k.castShadow = true;
    k.receiveShadow = true;
    gruppe.add(k);
  }

  // --- Geparkte Wagen ---
  const parkStoffe = wagenStoffe(null, t);
  const fleckStoff = new THREE.MeshBasicMaterial({ map: t.fleck, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 });
  const fleckGeo = new THREE.PlaneGeometry(3.1, 6.4);
  fleckGeo.rotateX(-Math.PI / 2);
  const modelle = TYPEN.map((art) => wagenBauen(art, true));
  modelle.forEach((modell, typ) => {
    const stellen = ORT.geparkt.filter((p) => p.typ === typ);
    for (const [teil, geo] of modell.teile) {
      if (teil === 'haut' || teil === 'hemd') continue; // Hier sitzt niemand.
      const netz = new THREE.InstancedMesh(geo, parkStoffe[teil], stellen.length);
      stellen.forEach((p, i) => {
        o.position.set(p.x, 0, p.z);
        o.rotation.set(0, p.x > 0 ? 0 : Math.PI, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        netz.setMatrixAt(i, o.matrix);
        if (teil === 'lack') netz.setColorAt(i, new THREE.Color(p.farbe));
      });
      netz.castShadow = teil !== 'glas';
      netz.receiveShadow = true;
      gruppe.add(netz);
    }
  });
  const flecken = new THREE.InstancedMesh(fleckGeo, fleckStoff, ORT.geparkt.length);
  ORT.geparkt.forEach((p, i) => {
    o.position.set(p.x, 0.02, p.z);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1);
    o.updateMatrix();
    flecken.setMatrixAt(i, o.matrix);
  });
  gruppe.add(flecken);

  // --- Fünf Kopien hintereinander ---
  const kopien = [gruppe, ...Array.from({ length: 4 }, () => gruppe.clone())];
  return { kopien, stoffe, modelle, parkStoffe, fleckGeo, fleckStoff };
}
