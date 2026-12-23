import * as THREE from 'three';
import { inFlaeche, inPolygon, boden, LOCH_R } from './physik';
import type { Boden } from './physik';
import type { Bahn, Flaeche, Punkt } from './bahnen';
import type { OrtBild } from './orte';

/**
 * Die Bahn als Körper: Rasen mit Relief, Banden, Wasser, Eis, Strom, Loch.
 *
 * Der Rasen ist ein feines Gitter über `boden()` — **derselben** Funktion, mit der der Ball rollt. Was man sieht, ist
 * also genau das, worauf er rollt. In der Szene liegt `v` (nach vorn) auf −z.
 */
const RASTER = 0.1;
const PIXEL = 88;
const BANDE_B = 0.2;
const BANDE_H = 0.2;

export type Sammler = { <T extends { dispose: () => void }>(x: T): T };

const kasten = (p: readonly Punkt[]) => {
  const xs = p.map((q) => q[0]);
  const vs = p.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), v0: Math.min(...vs), v1: Math.max(...vs) };
};
const formPfad = (f: Flaeche): Punkt[] =>
  f.form.art === 'eck' ? [...f.form.punkte] : Array.from({ length: 40 }, (_, i) => {
    const k = f.form as { x: number; v: number; r: number };
    const w = (i / 40) * Math.PI * 2;
    return [k.x + Math.cos(w) * k.r, k.v + Math.sin(w) * k.r] as const;
  });

/** Malt die Bahn von oben: Mähstreifen, Sand, Abschlag. Weiche Kanten gibt es dadurch umsonst. */
function rasenBild(bahn: Bahn, o: OrtBild, k: ReturnType<typeof kasten>, rausch: (x: number, v: number) => number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = Math.ceil((k.x1 - k.x0) * PIXEL);
  c.height = Math.ceil((k.v1 - k.v0) * PIXEL);
  const g = c.getContext('2d')!;
  const X = (x: number) => (x - k.x0) * PIXEL;
  const Y = (v: number) => (k.v1 - v) * PIXEL;
  // Diagonale Mähstreifen
  g.fillStyle = o.rasen[0];
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = o.rasen[1];
  const S = 0.8 * PIXEL;
  for (let i = -30; i < 60; i += 2) {
    g.beginPath();
    g.moveTo(i * S, 0);
    g.lineTo((i + 1) * S, 0);
    g.lineTo((i + 1) * S - c.height, c.height);
    g.lineTo(i * S - c.height, c.height);
    g.fill();
  }
  const fuellen = (p: readonly Punkt[]) => {
    g.beginPath();
    p.forEach(([x, v], i) => (i ? g.lineTo(X(x), Y(v)) : g.moveTo(X(x), Y(v))));
    g.closePath();
    g.fill();
  };
  for (const f of bahn.flaechen ?? []) {
    const p = formPfad(f);
    if (f.art === 'sand') {
      g.save();
      g.shadowColor = 'rgba(40,30,10,.55)';
      g.shadowBlur = 9;
      g.fillStyle = o.sand;
      fuellen(p);
      g.restore();
      // Rechenspuren
      g.save();
      g.beginPath();
      p.forEach(([x, v], i) => (i ? g.lineTo(X(x), Y(v)) : g.moveTo(X(x), Y(v))));
      g.clip();
      const b = kasten(p);
      g.lineWidth = 2;
      for (let v = b.v0; v < b.v1; v += 0.11) {
        for (const [d, farbe] of [[0, 'rgba(110,80,35,.28)'], [0.035, 'rgba(255,250,225,.4)']] as const) {
          g.strokeStyle = farbe;
          g.beginPath();
          for (let x = b.x0; x <= b.x1 + 0.1; x += 0.1) g.lineTo(X(x), Y(v + d + Math.sin(x * 3) * 0.06));
          g.stroke();
        }
      }
      g.restore();
    } else if (f.art === 'wasser') {
      g.fillStyle = o.wasserGrund;
      fuellen(p);
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 5;
      g.stroke();
    }
  }
  // Schanzen: warnfarbene Streifen, damit man die Kante liest.
  for (const h of bahn.hoehen ?? []) if (h.art === 'schanze') {
    const l = X(h.x - h.breite / 2);
    const b = h.breite * PIXEL;
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(l, Y(h.bis), b, (h.bis - h.von) * PIXEL);
    for (let i = 0; i < 3; i++) {
      const m = X(h.x);
      const y = Y(h.von + 0.45 + i * ((h.bis - h.von - 0.5) / 3));
      g.strokeStyle = `rgba(255,255,255,${0.35 + i * 0.2})`;
      g.lineWidth = 9;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(m - 34, y + 17);
      g.lineTo(m, y - 12);
      g.lineTo(m + 34, y + 17);
      g.stroke();
    }
  }
  // Abschlag und Kranz um das Loch
  const [sx, sv] = bahn.start;
  g.fillStyle = 'rgba(0,0,0,.28)';
  g.beginPath();
  g.roundRect(X(sx) - 46, Y(sv) - 30, 92, 60, 12);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.75)';
  g.lineWidth = 3;
  g.stroke();
  const [lx, lv] = bahn.loch;
  const kranz = g.createRadialGradient(X(lx), Y(lv), LOCH_R * PIXEL, X(lx), Y(lv), LOCH_R * PIXEL * 2.6);
  kranz.addColorStop(0, 'rgba(255,255,255,.34)');
  kranz.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = kranz;
  g.beginPath();
  g.arc(X(lx), Y(lv), LOCH_R * PIXEL * 2.6, 0, 7);
  g.fill();
  // Körnung: Filz ist nie ganz gleichmäßig.
  const bild = g.getImageData(0, 0, c.width, c.height);
  const d = bild.data;
  // Gefälle liest man von schräg oben kaum. Deshalb wird Hohes heller, Tiefes dunkler, und Höhenlinien zeigen die Form.
  const bergig = (bahn.hoehen ?? []).some((h) => h.art !== 'schanze');
  const b0: Boden = { h: 0, gx: 0, gv: 0 };
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    let n = 0.93 + rausch(x / PIXEL, y / PIXEL) * 0.15;
    if (bergig) {
      boden(bahn, k.x0 + x / PIXEL, k.v1 - y / PIXEL, b0, false);
      const steil = Math.hypot(b0.gx, b0.gv);
      const stufe = b0.h / 0.09 + 0.5;
      const linie = Math.abs(stufe - Math.round(stufe)) * 0.09;
      n *= 1 + b0.h * 0.75;
      if (steil > 0.05 && linie < steil * 0.02) n *= 1.38;
    }
    d[i] = d[i]! * n;
    d[i + 1] = d[i + 1]! * n;
    d[i + 2] = d[i + 2]! * n;
  }
  g.putImageData(bild, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Punkte entlang eines Rings alle `s` Meter, mit der Richtung nach außen an jeder Stelle. */
function ringpunkte(p: readonly Punkt[], s: number, aussen: number) {
  const n = p.length;
  let flaeche = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % n]!;
    flaeche += a[0] * b[1] - b[0] * a[1];
  });
  const dreh = (flaeche > 0 ? 1 : -1) * aussen;
  const normale = (i: number) => {
    const a = p[(i + n) % n]!;
    const b = p[(i + 1 + n) % n]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [((b[1] - a[1]) / l) * dreh, (-(b[0] - a[0]) / l) * dreh] as const;
  };
  const gehrung = (i: number) => {
    const a = normale(i - 1);
    const b = normale(i);
    const m = [a[0] + b[0], a[1] + b[1]] as const;
    const q = Math.max(0.35, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [m[0] / q, m[1] / q] as const;
  };
  const aus: { x: number; v: number; nx: number; nv: number; ex: number; ev: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[i]!;
    const b = p[(i + 1) % n]!;
    const ga = gehrung(i);
    const gb = gehrung(i + 1);
    const [ex, ev] = normale(i);
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / s));
    for (let j = 0; j <= k; j++) {
      const t = j / k;
      aus.push({ x: a[0] + (b[0] - a[0]) * t, v: a[1] + (b[1] - a[1]) * t, nx: ga[0] + (gb[0] - ga[0]) * t, nv: ga[1] + (gb[1] - ga[1]) * t, ex, ev });
    }
  }
  return aus;
}

/** Eine Leiste entlang eines Rings. `quer`: Querschnitt als (nach außen, hoch, Farbe 0 = Seite, 1 = Oberseite). */
function leiste(bahn: Bahn, ring: readonly Punkt[], quer: readonly (readonly [number, number, number])[], unten: number): THREE.BufferGeometry {
  const punkte = ringpunkte(ring, 0.25, 1);
  const Q = quer.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const far: number[] = [];
  const idx: number[] = [];
  let weg = 0;
  punkte.forEach((p, i) => {
    const vor = punkte[i - 1];
    if (vor) weg += Math.hypot(p.x - vor.x, p.v - vor.v);
    const h = boden(bahn, p.x, p.v, undefined, true).h;
    quer.forEach(([a, y, f]) => {
      pos.push(p.x + p.nx * a, y < -5 ? unten : h + y, -(p.v + p.nv * a));
      uv.push(weg * 0.8, (a + y) * 1.5);
      far.push(f, f, f);
    });
    if (vor && Math.hypot(p.x - vor.x, p.v - vor.v) > 1e-6) for (let q = 0; q < Q - 1; q++) {
      const b = (i - 1) * Q + q;
      idx.push(b, b + 1, b + Q, b + 1, b + Q + 1, b + Q);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('ton', new THREE.Float32BufferAttribute(far, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const umriss = (p: readonly Punkt[]) => new THREE.Shape(p.map(([x, v]) => new THREE.Vector2(x, v)));
/** Flache Form auf der Bahn: im Grundriss gezeichnet, dann hingelegt. */
const liegend = (p: readonly Punkt[], y: number) => new THREE.ShapeGeometry(umriss(p), 24).rotateX(-Math.PI / 2).translate(0, y, 0);

export function pfeilBild(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#fff';
  g.lineWidth = 20;
  g.lineJoin = 'round';
  g.beginPath();
  // Läuft über den Rand hinaus, damit die Kachel nahtlos ist.
  for (const o of [-128, 0, 128]) {
    g.moveTo(24, 92 + o);
    g.lineTo(64, 46 + o);
    g.lineTo(104, 92 + o);
  }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export type Bahn3D = { gruppe: THREE.Group; tief: number; aktualisieren: (uhr: number, dt: number) => void };

export function bahnBauen(bahn: Bahn, o: OrtBild, bilder: { gras: readonly [THREE.Texture, THREE.Texture]; fels: readonly [THREE.Texture, THREE.Texture]; wasser: THREE.Texture; pfeil: THREE.Texture }, rausch: (x: number, v: number) => number, merke: Sammler, ruhig: boolean): Bahn3D {
  const gruppe = new THREE.Group();
  const k = kasten(bahn.rand);
  const zug: ((uhr: number, dt: number) => void)[] = [];
  const netz = (g: THREE.BufferGeometry, m: THREE.Material, wirft = true) => {
    const n = new THREE.Mesh(g, m);
    n.castShadow = wirft;
    n.receiveShadow = true;
    gruppe.add(n);
    return n;
  };

  // --- Rasen ---
  const nass = (bahn.flaechen ?? []).filter((f) => f.art === 'wasser');
  let tief = 0;
  const xs: number[] = [];
  const vs: number[] = [];
  for (let x = k.x0 - RASTER; x < k.x1 + RASTER * 2; x += RASTER) xs.push(x);
  for (let v = k.v0 - RASTER; v < k.v1 + RASTER * 2; v += RASTER) vs.push(v);
  for (const h of bahn.hoehen ?? []) if (h.art === 'schanze') vs.push(h.bis, h.bis + 0.004);
  vs.sort((a, b) => a - b);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const uv1: number[] = [];
  for (const v of vs) for (const x of xs) {
    const b = boden(bahn, x, v);
    const w = nass.some((f) => inFlaeche(f, x, v));
    tief = Math.min(tief, b.h);
    pos.push(x, b.h - (w ? 0.24 : 0), -v);
    const l = Math.hypot(b.gx, b.gv, 1);
    nor.push(-b.gx / l, 1 / l, b.gv / l);
    uv.push((x - k.x0) / (k.x1 - k.x0), (v - k.v0) / (k.v1 - k.v0));
    uv1.push(x / 1.3, v / 1.3);
  }
  const idx: number[] = [];
  const nah = (x: number, v: number) => inPolygon(bahn.rand, x, v);
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1, v0, v1] = [xs[i]!, xs[i + 1]!, vs[j]!, vs[j + 1]!];
    if (!nah(x0, v0) && !nah(x1, v0) && !nah(x0, v1) && !nah(x1, v1)) continue;
    const a = j * xs.length + i;
    idx.push(a, a + 1, a + xs.length, a + 1, a + xs.length + 1, a + xs.length);
  }
  const geo = merke(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
  geo.setIndex(idx);
  const filz = merke(new THREE.MeshStandardMaterial({ map: merke(rasenBild(bahn, o, k, rausch)), normalMap: bilder.gras[1], roughness: 0.95 }));
  filz.normalScale.set(0.35, 0.35);
  filz.onBeforeCompile = (s) => {
    // Das Loch ist ein echtes Loch: Der Rasen wird dort nicht gezeichnet.
    s.uniforms['uLoch'] = { value: new THREE.Vector3(bahn.loch[0], -bahn.loch[1], LOCH_R) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOrt; uniform vec3 uLoch;').replace('void main() {', 'void main() {\nif (distance(vOrt, uLoch.xy) < uLoch.z) discard;');
  };
  netz(geo, filz);

  // --- Banden ---
  const unten = tief - 0.4;
  const holz = merke(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, normalMap: bilder.gras[1] }));
  holz.normalScale.set(0.12, 0.12);
  const farben = (hell: string, dunkel: string) => (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> }) => {
    s.uniforms['uHell'] = { value: new THREE.Color(hell) };
    s.uniforms['uDunkel'] = { value: new THREE.Color(dunkel) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ton; varying float vTon;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTon = ton.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTon; uniform vec3 uHell, uDunkel;').replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(uDunkel, uHell, vTon);');
  };
  holz.onBeforeCompile = farben(o.bandeOben, o.bande);
  const H = BANDE_H;
  const B = BANDE_B;
  netz(merke(leiste(bahn, bahn.rand, [[0, -0.3, 0], [0, H - 0.05, 0.25], [0.03, H - 0.01, 1], [0.07, H, 1], [B - 0.06, H, 1], [B - 0.02, H - 0.02, 1], [B, H - 0.06, 0.2], [B, -9, 0]], unten)), holz);

  // --- Inseln ---
  const inselStoff = merke(new THREE.MeshStandardMaterial({ color: new THREE.Color(o.insel).multiplyScalar(1.5), roughness: 0.85, map: bilder.fels[0], normalMap: bilder.fels[1] }));
  for (const p of bahn.inseln ?? []) {
    const mitte = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length] as [number, number], [0, 0] as [number, number]);
    const h = boden(bahn, mitte[0], mitte[1]).h;
    const g = merke(new THREE.ExtrudeGeometry(umriss(p), { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 3 }).rotateX(-Math.PI / 2).translate(0, h, 0));
    netz(g, inselStoff);
  }

  // --- Wasser, Eis, Strom ---
  for (const f of bahn.flaechen ?? []) {
    const p = formPfad(f);
    const b = kasten(p);
    // Wasser steht so hoch wie der tiefste Rand, sonst flösse es.
    const h = Math.min(boden(bahn, b.x0, b.v0 + 0.05).h, boden(bahn, b.x1, b.v1).h);
    if (f.art === 'wasser') {
      const bild = merke(bilder.wasser.clone());
      bild.repeat.set(0.7, 0.7);
      const m = merke(new THREE.MeshStandardMaterial({ color: o.wasserTon, roughness: 0.06, metalness: 0.1, normalMap: bild, transparent: true, opacity: 0.82, emissive: o.wasserTon, emissiveIntensity: o.glut * 0.35 }));
      m.normalScale.set(0.5, 0.5);
      netz(merke(liegend(p, h - 0.05)), m, false);
      if (!ruhig) zug.push((u) => bild.offset.set(u * 0.03, Math.sin(u * 0.4) * 0.05));
    } else if (f.art === 'eis') {
      const m = merke(new THREE.MeshStandardMaterial({ color: '#a9d8f2', roughness: 0.07, metalness: 0.05, normalMap: bilder.wasser, transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.normalScale.set(0.1, 0.1);
      netz(merke(liegend(p, h + 0.006)), m, false);
    } else if (f.art === 'strom') {
      const bild = merke(bilder.pfeil.clone());
      const w = f.richtung ?? 0;
      bild.rotation = w - Math.PI / 2;
      bild.repeat.set(1.5, 1.5);
      const m = merke(new THREE.MeshStandardMaterial({ color: '#ffffff', alphaMap: bild, transparent: true, opacity: 0.8, roughness: 0.4, emissive: '#7fe0ff', emissiveIntensity: 0.35 + o.glut * 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false }));
      m.alphaMap = bild;
      const grund = merke(new THREE.MeshStandardMaterial({ color: '#12507a', transparent: true, opacity: 0.86, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
      netz(merke(liegend(p, h + 0.004)), grund, false);
      netz(merke(liegend(p, h + 0.008)), m, false);
      zug.push((u) => bild.offset.set(0, -((u * 1.1) % 1)));
    }
  }
  // --- Schanzenkante: ein Balken, der die Abbruchstelle zeigt ---
  for (const h of bahn.hoehen ?? []) if (h.art === 'schanze') {
    const oben = boden(bahn, h.x, h.bis).h;
    const g = merke(new THREE.BoxGeometry(h.breite, h.hoch + 0.3, 0.05).translate(h.x, oben - (h.hoch + 0.3) / 2 - 0.004, -h.bis - 0.02));
    netz(g, merke(new THREE.MeshStandardMaterial({ color: o.akzent, roughness: 0.5, emissive: o.akzent, emissiveIntensity: o.glut * 0.4 })));
  }

  // --- Loch: Becher mit hellem Rand ---
  const [lx, lv] = bahn.loch;
  const lh = boden(bahn, lx, lv).h;
  const becher = merke(new THREE.CylinderGeometry(LOCH_R, LOCH_R, 0.34, 40, 1, true).translate(lx, lh - 0.17, -lv));
  netz(becher, merke(new THREE.MeshStandardMaterial({ color: '#e8e8e8', side: THREE.BackSide, roughness: 0.5 })), false);
  netz(merke(new THREE.CircleGeometry(LOCH_R, 32).rotateX(-Math.PI / 2).translate(lx, lh - 0.33, -lv)), merke(new THREE.MeshStandardMaterial({ color: '#0a0a0a' })), false);
  netz(merke(new THREE.TorusGeometry(LOCH_R, 0.014, 8, 48).rotateX(Math.PI / 2).translate(lx, lh + 0.002, -lv)), merke(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.15 + o.glut * 0.6 })), false);

  return { gruppe, tief: unten, aktualisieren: (u, dt) => zug.forEach((z) => z(u, dt)) };
}
