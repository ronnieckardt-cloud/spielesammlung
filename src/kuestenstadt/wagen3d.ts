import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Autos aus Seitenrissen.
 *
 * Ein Wagen wird gebaut wie ein Blechteil: **Seitenumriss mit echten Radausschnitten**, quer
 * ausgezogen, fein unterteilt und dann gebogen — bauchig zur Mitte, schmaler an Bug und Heck.
 * Erst diese Biegung lässt Spiegelungen über die Flanke *wandern*; an einer ebenen Platte steht
 * die Spiegelung still, und genau daran erkennt man Klötzchenautos.
 *
 * Eigene Entwürfe, keine echten Marken. Nase zeigt nach −z.
 */

export type Teil = 'lack' | 'glas' | 'chrom' | 'gummi' | 'dunkel' | 'rot' | 'weiss' | 'holz' | 'innen' | 'haut' | 'hemd';
type P = readonly [number, number];

const B = 1.92;

/** Wie stark die Breite an einer Stelle eingezogen ist (1 = volle Breite). */
function taille(laengs: number, y: number): number {
  const bauch = Math.min(1, Math.abs(y - 0.7) / 0.42);
  const ende = Math.max(0, (Math.abs(laengs) - 1.7) / 0.9);
  return (1 - 0.055 * bauch * bauch) * (1 - 0.075 * ende * ende);
}

function biegen(geo: THREE.BufferGeometry, knick = 0.6): THREE.BufferGeometry {
  const p = geo.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * taille(p.getZ(i), p.getY(i)));
  return toCreasedNormals(geo, knick);
}

/** Umriss (längs nach vorn, Höhe) quer ausziehen. */
function blech(umriss: readonly P[], breite: number, fase: number, bogen: readonly number[] = [], x0 = 0, radR = 0.43) {
  const form = new THREE.Shape();
  umriss.forEach(([l, y], i) => {
    if (i === 0) form.moveTo(l, y);
    else form.lineTo(l, y);
    // Radausschnitte liegen auf der ersten Kante (Schweller, von hinten nach vorn).
    if (i === 0) {
      for (const m of bogen) {
        const dy = Math.max(0, 0.36 - y);
        const halb = Math.sqrt(radR * radR - dy * dy);
        form.lineTo(m - halb, y);
        form.absarc(m, 0.36, radR, Math.PI + Math.asin(dy / radR), -Math.asin(dy / radR), true);
      }
    }
  });
  form.closePath();
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(form, {
    depth: Math.max(0.01, breite - fase * 2), curveSegments: fein ? 14 : 6,
    bevelEnabled: fase > 0, bevelSize: fase, bevelThickness: fase, bevelSegments: fein ? 3 : 1, bevelOffset: -fase,
  });
  g.translate(0, 0, -(breite - fase * 2) / 2);
  g.rotateY(Math.PI / 2); // längs (+x) → −z
  g.translate(x0, 0, 0);
  if (fein) g = new TessellateModifier(0.24, 5).modify(g);
  else if (g.index) g = g.toNonIndexed();
  return g;
}

/** Aufbau: Umriss mit nach oben zunehmendem Einzug. */
function kabinenteil(umriss: readonly P[], breite: number, gurt: number, dach: number, fase = 0.03) {
  const g = blech(umriss, breite, fase);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(1, (p.getY(i) - gurt) / (dach - gurt)));
    p.setX(i, p.getX(i) * (1 - 0.17 * t));
  }
  return toCreasedNormals(g, 0.5);
}

/**
 * Feinheit der Körper, die gerade gebaut werden.
 *
 * Der eigene Wagen steht den ganzen Weg über groß im Bild und darf 37.000 Dreiecke haben. Bei
 * rund 180 anderen Wagen in Sichtweite waren das zusammen fast vier Millionen je Bild — für ein
 * iPad viel zu viel, und aus zehn Metern sieht man davon nichts.
 */
let fein = true;

type Sammler = Map<Teil, THREE.BufferGeometry[]>;

function rad(): Record<'gummi' | 'chrom' | 'dunkel', THREE.BufferGeometry> {
  const dreh = (punkte: P[]) => {
    const g = new THREE.LatheGeometry(punkte.map(([r, h]) => new THREE.Vector2(r, h)), fein ? 36 : 16);
    g.rotateZ(-Math.PI / 2);
    return g;
  };
  const reifen = dreh([
    [0.235, -0.1], [0.3, -0.118], [0.345, -0.1], [0.36, -0.07], [0.363, 0], [0.36, 0.07], [0.345, 0.1], [0.3, 0.118], [0.235, 0.1],
  ]);
  // Felge außen auf +x: Bett, Lochkreis und gewölbte Radkappe.
  const felge = dreh([[0.24, 0.1], [0.225, 0.095], [0.205, 0.05], [0.13, 0.045], [0.12, 0.085], [0.07, 0.115], [0, 0.12]]);
  const rueck = dreh([[0, -0.06], [0.24, -0.09]]);
  const loecher = Array.from({ length: fein ? 10 : 0 }, (_, i) => {
    const g = new THREE.CylinderGeometry(0.019, 0.019, 0.012, 8);
    g.rotateZ(Math.PI / 2);
    const w = (i / 10) * Math.PI * 2;
    g.translate(0.05, Math.cos(w) * 0.168, Math.sin(w) * 0.168);
    return g;
  });
  return { gummi: reifen, chrom: felge, dunkel: zusammen([rueck, ...loecher]) };
}

function zusammen(teile: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const gleich = teile.map((t) => {
    const g = t.index ? t.toNonIndexed() : t;
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    g.morphAttributes = {};
    return g;
  });
  return mergeGeometries(gleich)!;
}

export type WagenArt = 'pickup' | 'limousine' | 'kombi' | 'flach';

const ACHSE = 1.52;

export function wagenBauen(art: WagenArt, mitRaedern: boolean, eigener = art === 'pickup') {
  fein = eigener;
  const s: Sammler = new Map();
  const zu = (t: Teil, ...g: THREE.BufferGeometry[]) => s.set(t, [...(s.get(t) ?? []), ...g]);
  const kiste = (t: Teil, x: number, y: number, l: number, sx: number, sy: number, sl: number, r = 0.02) => {
    const g = fein || Math.min(sx, sy, sl) > 0.09
      ? new RoundedBoxGeometry(sx, sy, sl, fein ? 2 : 1, Math.min(r, sx / 2.01, sy / 2.01, sl / 2.01))
      : new THREE.BoxGeometry(sx, sy, sl);
    g.translate(x, y, -l);
    zu(t, g);
  };
  const BOGEN = [-ACHSE, ACHSE];

  const pickup = art === 'pickup';
  const flach = art === 'flach';
  const gurt = flach ? 0.86 : art === 'kombi' ? 1.06 : 0.98;
  const dach = flach ? 1.24 : art === 'kombi' ? 1.74 : pickup ? 1.52 : 1.43;

  if (pickup) {
    // Vorbau bis hinter die Kabine, dahinter Bordwände — die Ladefläche ist wirklich offen.
    zu('lack', biegen(blech(
      [[-0.62, 0.3], [2.42, 0.34], [2.54, 0.5], [2.56, 0.86], [2.44, 0.94], [0.9, 1.0], [-0.62, 1.0]], B, 0.035, [ACHSE],
    )));
    for (const seite of [-1, 1]) {
      zu('lack', biegen(blech(
        [[-2.52, 0.34], [-0.6, 0.3], [-0.6, 1.0], [-2.52, 1.0]], 0.13, 0.03, [-ACHSE], seite * (B / 2 - 0.065),
      )));
    }
    zu('lack', biegen(blech([[-2.55, 0.4], [-2.44, 0.4], [-2.44, 1.0], [-2.55, 1.0]], B - 0.1, 0.02)));
    kiste('holz', 0, 0.63, -1.53, B - 0.3, 0.04, 1.82, 0.004);
    for (let i = -3; i <= 3; i++) kiste('chrom', i * 0.225, 0.656, -1.53, 0.022, 0.014, 1.8, 0.004);
    kiste('dunkel', 0, 0.5, -1.53, B - 0.26, 0.2, 1.8);
    kiste('chrom', -B / 2 + 0.08, 1.012, -1.55, 0.05, 0.03, 1.86, 0.012);
    kiste('chrom', B / 2 - 0.08, 1.012, -1.55, 0.05, 0.03, 1.86, 0.012);
    kiste('chrom', 0, 1.008, -2.5, B - 0.24, 0.026, 0.07, 0.01);
  } else {
    const heckH = art === 'kombi' ? gurt : gurt - 0.02;
    zu('lack', biegen(blech(
      [[-2.3, 0.3], [2.28, 0.3], [2.4, 0.48], [2.42, gurt - 0.2], [2.25, gurt - 0.1], [0.95, gurt], [-1.6, gurt + 0.02], [-2.36, heckH], [-2.42, 0.7], [-2.4, 0.45]],
      B, 0.05, BOGEN,
    )));
  }

  // --- Kabine ---
  const K: { glas: P[]; a: P[]; c: P[]; dach: P[]; b: number } = pickup
    ? {
        glas: [[-0.56, gurt], [0.78, gurt], [0.18, dach], [-0.44, dach]],
        a: [[0.7, gurt], [0.84, gurt], [0.24, dach + 0.02], [0.14, dach + 0.02]],
        c: [[-0.6, gurt], [-0.3, gurt], [-0.34, dach + 0.02], [-0.5, dach + 0.02]],
        dach: [[-0.52, dach - 0.02], [0.26, dach - 0.02], [0.2, dach + 0.05], [-0.46, dach + 0.05]], b: 99,
      }
    : art === 'kombi'
      ? {
          glas: [[-2.2, gurt], [1.1, gurt], [0.42, dach], [-2.02, dach]],
          a: [[1.0, gurt], [1.18, gurt], [0.48, dach + 0.02], [0.36, dach + 0.02]],
          c: [[-2.28, gurt], [-1.9, gurt], [-1.84, dach + 0.02], [-2.08, dach + 0.02]],
          dach: [[-2.1, dach - 0.02], [0.52, dach - 0.02], [0.42, dach + 0.05], [-2.02, dach + 0.05]], b: -0.32,
        }
      : {
          glas: [[-1.62, gurt], [1.02, gurt], [0.24, dach], [-0.92, dach]],
          a: [[0.92, gurt], [1.1, gurt], [0.3, dach + 0.02], [0.18, dach + 0.02]],
          c: [[-1.72, gurt], [-1.24, gurt], [-0.8, dach + 0.02], [-1.0, dach + 0.02]],
          dach: [[-1.02, dach - 0.02], [0.34, dach - 0.02], [0.24, dach + 0.045], [-0.92, dach + 0.045]], b: -0.36,
        };
  const kb = B - 0.2;
  zu('glas', kabinenteil(K.glas, kb, gurt, dach));
  const seitlich = (umriss: P[]) => {
    for (const seite of [-1, 1]) {
      const g = blech(umriss, 0.06, 0.012);
      const p = g.attributes.position!;
      for (let i = 0; i < p.count; i++) {
        const t = Math.max(0, Math.min(1, (p.getY(i) - gurt) / (dach - gurt)));
        p.setX(i, (p.getX(i) + seite * (kb / 2 - 0.016)) * (1 - 0.17 * t));
      }
      zu('lack', toCreasedNormals(g, 0.5));
    }
  };
  seitlich(K.a);
  seitlich(K.c);
  if (K.b < 9) seitlich([[K.b - 0.05, gurt], [K.b + 0.05, gurt], [K.b + 0.04, dach + 0.02], [K.b - 0.04, dach + 0.02]]);
  zu('lack', kabinenteil(K.dach, kb + 0.05, gurt, dach, 0.03));
  // Heckscheiben-Rahmen unten und oben
  kiste('chrom', 0, gurt + 0.012, K.glas[0]![0] - 0.02, kb - 0.04, 0.03, 0.03, 0.01);
  kiste('chrom', 0, gurt + 0.008, K.glas[1]![0] + 0.03, kb - 0.04, 0.025, 0.05, 0.01);

  // --- Fugen, Griffe, Zierleiste: dünn aufgelegt, dem Bauch folgend ---
  const an = (l: number, y: number) => (B / 2) * taille(l, y);
  for (const seite of [-1, 1]) {
    for (const l of pickup ? [0.72, -0.58] : [0.85, -0.36, -1.2]) {
      kiste('dunkel', seite * (an(l, 0.7) - 0.004), 0.68, l, 0.012, gurt - 0.42, 0.012, 0.003);
    }
    for (const l of pickup ? [-0.4] : [-0.18, -1.02]) {
      kiste('chrom', seite * (an(l, 0.86) + 0.012), gurt - 0.13, l, 0.03, 0.028, 0.17, 0.012);
    }
    kiste('chrom', seite * (an(0, 0.62) + 0.002), 0.6, 0, 0.016, 0.03, 2.06, 0.006);
    kiste('dunkel', seite * (an(0, 0.33) - 0.05), 0.3, 0, 0.1, 0.12, 2.1, 0.03);
    // Spiegel
    kiste(pickup ? 'chrom' : 'lack', seite * (B / 2 + 0.09), gurt + 0.12, K.a[0]![0] - 0.1, 0.17, 0.12, 0.09, 0.035);
    kiste('dunkel', seite * (B / 2 - 0.02), gurt + 0.07, K.a[0]![0] - 0.1, 0.14, 0.025, 0.04, 0.01);
    // Radhaus
    for (const m of BOGEN) kiste('dunkel', seite * (B / 2 - 0.24), 0.5, m, 0.3, 0.52, 0.94, 0.12);
  }
  kiste('dunkel', 0, 0.36, 0, B - 0.5, 0.2, 4.5, 0.05);

  // --- Bug ---
  const bug = pickup ? 2.555 : 2.41;
  if (pickup) {
    kiste('chrom', 0, 0.47, bug + 0.05, B - 0.02, 0.17, 0.15, 0.06);
    kiste('dunkel', 0, 0.72, bug - 0.02, 1.5, 0.24, 0.05);
    for (let i = -7; i <= 7; i++) kiste('chrom', i * 0.066, 0.72, bug + 0.01, 0.018, 0.21, 0.02, 0.006);
    for (const x of [-0.7, 0.7]) {
      for (const [t, r, l] of [['chrom', 0.115, 0.0], ['weiss', 0.092, 0.018]] as const) {
        const g = new THREE.CylinderGeometry(r, r, 0.05, 28);
        g.rotateX(Math.PI / 2);
        g.translate(x, 0.72, -(bug + l));
        zu(t, g);
      }
    }
  } else {
    kiste('dunkel', 0, 0.42, bug - 0.03, 1.3, 0.16, 0.06, 0.03);
    kiste('dunkel', 0, gurt - 0.27, bug - 0.02, 0.9, 0.09, 0.05, 0.03);
    for (const x of [-0.68, 0.68]) kiste('weiss', x, gurt - 0.25, bug - 0.07, 0.38, 0.12, 0.12, 0.045);
  }

  // --- Heck ---
  const heck = pickup ? -2.555 : -2.415;
  if (pickup) {
    kiste('chrom', 0, 0.45, heck - 0.07, B, 0.17, 0.17, 0.06);
    kiste('dunkel', 0, 0.36, heck - 0.02, 1.5, 0.1, 0.2);
    for (const x of [-1, 1]) {
      kiste('chrom', x * 0.845, 0.74, heck + 0.03, 0.17, 0.4, 0.08, 0.025);
      for (const y of [0.63, 0.74, 0.85]) kiste('rot', x * 0.845, y, heck - 0.012, 0.125, 0.095, 0.03, 0.012);
    }
    kiste('chrom', 0, 0.955, heck + 0.0, 1.42, 0.022, 0.02, 0.008);
    kiste('chrom', 0, 0.56, heck + 0.0, 1.42, 0.022, 0.02, 0.008);
    kiste('chrom', 0, 0.925, heck - 0.01, 0.2, 0.035, 0.04, 0.014);
  } else {
    kiste('dunkel', 0, 0.42, heck + 0.03, 1.4, 0.17, 0.1, 0.04);
    for (const x of [-0.7, 0.7]) kiste('rot', x, gurt - 0.2, heck + 0.05, 0.42, 0.14, 0.12, 0.04);
    kiste('chrom', 0, 0.6, heck + 0.005, 0.5, 0.12, 0.03, 0.01);
  }
  for (const x of pickup ? [-0.52, 0.52] : [0.56]) {
    const g = new THREE.CylinderGeometry(0.042, 0.042, 0.22, 14);
    g.rotateX(Math.PI / 2);
    g.translate(x, 0.28, -(heck - 0.04));
    zu('chrom', g);
  }

  // --- Innenraum: Sitze, Lenkrad, jemand am Steuer ---
  kiste('innen', 0, gurt + 0.02, pickup ? -0.32 : -0.45, 1.3, 0.42, 0.16, 0.07);
  kiste('dunkel', 0, gurt - 0.02, 0.55, 1.4, 0.12, 0.3, 0.05);
  const lenkrad = new THREE.TorusGeometry(0.16, 0.018, fein ? 8 : 4, fein ? 20 : 10);
  lenkrad.rotateX(-0.45);
  lenkrad.translate(-0.38, gurt + 0.1, -0.3);
  zu('dunkel', lenkrad);
  const kopf = new THREE.SphereGeometry(0.115, fein ? 16 : 10, fein ? 12 : 7);
  kopf.scale(0.9, 1.15, 1);
  kopf.translate(-0.38, gurt + (flach ? 0.22 : 0.33), 0.08);
  const rumpf = new THREE.CapsuleGeometry(0.2, 0.2, 4, 12);
  rumpf.rotateZ(Math.PI / 2);
  rumpf.scale(1, 1, 0.7);
  rumpf.translate(-0.38, gurt + (flach ? -0.02 : 0.08), 0.12);
  // Eigene Teile, damit geparkte Wagen sie weglassen können.
  zu('haut', kopf);
  zu('hemd', rumpf);

  const einRad = rad();
  if (mitRaedern) {
    for (const seite of [-1, 1]) {
      for (const m of BOGEN) {
        for (const t of ['gummi', 'chrom', 'dunkel'] as const) {
          const g = einRad[t].clone();
          if (seite < 0) g.rotateY(Math.PI);
          g.translate(seite * (B / 2 - 0.15), 0.363, -m);
          zu(t, g);
        }
      }
    }
  }

  const teile = new Map<Teil, THREE.BufferGeometry>();
  for (const [t, g] of s) teile.set(t, zusammen(g));
  return { teile, rad: einRad, achse: ACHSE, spur: B / 2 - 0.15, heck, dach };
}
