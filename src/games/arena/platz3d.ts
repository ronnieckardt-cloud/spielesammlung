import * as THREE from 'three';
import { rng } from '../../core/rng';
import type { Zufall } from '../../core/rng';
import { Knete, lackBauen } from './knete';
import { ORTE_DATEN } from './orte';
import type { Ort } from './orte';
import { BREITE, HALB_B, HALB_L, LAENGE } from './raum';
import type { Raum } from './raum';

const P = 96;

/** Weicher Fleck, auch in Safari: `ctx.filter` gibt es dort nicht, einen Schlagschatten von außerhalb des Bilds schon. */
function weich(c: CanvasRenderingContext2D, x: number, y: number, b: number, h: number, rund: number, unschaerfe: number, farbe: string) {
  c.save();
  c.shadowColor = farbe;
  c.shadowBlur = unschaerfe;
  c.shadowOffsetX = 5000;
  c.beginPath();
  c.roundRect(x - 5000, y, b, h, rund);
  c.fill();
  c.restore();
}

function wasserPfad(c: CanvasRenderingContext2D, felder: Uint8Array, dehnen: number) {
  c.beginPath();
  felder.forEach((f, i) => {
    if (f !== 2) return;
    const [s, r] = [i % BREITE, Math.floor(i / BREITE)];
    c.roundRect(s * P - dehnen, r * P - dehnen, P + 2 * dehnen, P + 2 * dehnen, P * 0.4);
    // Verbindungen zu den Nachbarn, damit aus Feldern ein Teich wird.
    if (s < BREITE - 1 && felder[i + 1] === 2) c.rect(s * P + P * 0.5, r * P - dehnen, P, P + 2 * dehnen);
    if (felder[i + BREITE] === 2) c.rect(s * P - dehnen, r * P + P * 0.5, P + 2 * dehnen, P);
  });
}

function bodenMalen(raum: Raum, o: Ort, z: Zufall): THREE.CanvasTexture {
  const bild = document.createElement('canvas');
  bild.width = BREITE * P;
  bild.height = LAENGE * P;
  const c = bild.getContext('2d')!;
  const [w, h] = [bild.width, bild.height];
  for (let r = 0; r < LAENGE; r++) for (let s = 0; s < BREITE; s++) {
    c.fillStyle = o.boden[(r + s) % 2]!;
    c.fillRect(s * P, r * P, P, P);
  }
  const punkt = () => [z.zahl() * w, z.zahl() * h] as const;
  if (raum.ort === 0) {
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const [x, y] = punkt();
      c.strokeStyle = z.zahl() < 0.5 ? 'rgba(48,120,30,.22)' : 'rgba(214,255,150,.35)';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (z.zahl() - 0.5) * 9, y - 7 - z.zahl() * 9);
      c.stroke();
    }
    for (let i = 0; i < 46; i++) {
      const [x, y] = punkt();
      const f = z.waehlen(['#ffffff', '#ffe45c', '#ff9ccb']);
      for (let k = 0; k < 5; k++) {
        c.fillStyle = f;
        c.beginPath();
        c.arc(x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 4, 0, 7);
        c.fill();
      }
      c.fillStyle = f === '#ffe45c' ? '#ff9d2e' : '#ffd23f';
      c.beginPath();
      c.arc(x, y, 3.4, 0, 7);
      c.fill();
    }
  } else if (raum.ort === 1) {
    for (let i = 0; i < 90; i++) {
      const [x, y] = punkt();
      const l = 50 + z.zahl() * 120;
      c.lineWidth = 4;
      c.lineCap = 'round';
      for (const [f, v] of [['rgba(190,130,50,.2)', 0], ['rgba(255,250,225,.55)', 5]] as const) {
        c.strokeStyle = f;
        c.beginPath();
        c.moveTo(x, y + v);
        c.bezierCurveTo(x + l * 0.3, y - 16 + v, x + l * 0.6, y + 16 + v, x + l, y + v);
        c.stroke();
      }
    }
    for (let i = 0; i < 26; i++) {
      const [x, y] = punkt();
      c.fillStyle = z.waehlen(['#ff8f7a', '#fff6e8', '#f7a8c4', '#c98f4e']);
      c.beginPath();
      const zacken = 5;
      const dr = z.zahl() * 6;
      for (let k = 0; k < zacken * 2; k++) {
        const q = k % 2 ? 5 : 13;
        c.lineTo(x + Math.cos(dr + (k * Math.PI) / zacken) * q, y + Math.sin(dr + (k * Math.PI) / zacken) * q);
      }
      c.closePath();
      c.fill();
    }
  } else if (raum.ort === 2) {
    c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const [x, y] = punkt();
      const a = z.zahl() * 6.28;
      c.strokeStyle = 'rgba(255,255,255,.75)';
      c.lineWidth = 2 + z.zahl() * 3;
      c.beginPath();
      c.arc(x, y, 90 + z.zahl() * 240, a, a + 0.5 + z.zahl() * 0.6);
      c.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const [x, y] = punkt();
      weich(c, x, y, 60 + z.zahl() * 80, 40 + z.zahl() * 40, 30, 26, 'rgba(255,255,255,.95)');
    }
  } else {
    c.strokeStyle = 'rgba(170,140,255,.28)';
    c.lineWidth = 3;
    for (let r = 0; r <= LAENGE; r++) { c.beginPath(); c.moveTo(0, r * P); c.lineTo(w, r * P); c.stroke(); }
    for (let s = 0; s <= BREITE; s++) { c.beginPath(); c.moveTo(s * P, 0); c.lineTo(s * P, h); c.stroke(); }
    for (let i = 0; i < 260; i++) {
      const [x, y] = punkt();
      c.save();
      c.translate(x, y);
      c.rotate(z.zahl() * 6);
      c.globalAlpha = 0.75;
      c.fillStyle = z.waehlen(['#ff5aa8', '#ffd23f', '#38e1ff', '#7cf07a']);
      c.fillRect(-6, -2.5, 12, 5);
      c.restore();
    }
  }
  // Teiche: Ufersaum, dann eine dunkle Grube. Das Wasser liegt als eigene Fläche darüber.
  c.fillStyle = o.rand;
  c.save();
  c.globalAlpha = 0.75;
  wasserPfad(c, raum.felder, 9);
  c.fill();
  c.restore();
  c.fillStyle = o.wasser[0];
  wasserPfad(c, raum.felder, 0);
  c.fill();
  // Klötze stehen im eigenen Schatten, der Rand ist etwas dunkler: So sitzt alles auf dem Boden, auch ohne echte Schatten.
  raum.felder.forEach((f, i) => {
    if (f === 1) weich(c, (i % BREITE) * P - 6, Math.floor(i / BREITE) * P - 2, P + 12, P + 14, 20, 26, 'rgba(20,15,50,.5)');
  });
  for (const [x, y, b, q] of [[-60, -60, w + 120, 60], [-60, h, w + 120, 60], [-60, -60, 60, h + 120], [w, -60, 60, h + 120]] as const) weich(c, x, y, b, q, 0, 60, 'rgba(20,15,50,.55)');
  const t = new THREE.CanvasTexture(bild);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function wasserMaske(raum: Raum): THREE.CanvasTexture {
  const bild = document.createElement('canvas');
  bild.width = BREITE * P;
  bild.height = LAENGE * P;
  const c = bild.getContext('2d')!;
  c.fillStyle = '#fff';
  wasserPfad(c, raum.felder, -5);
  c.fill();
  return new THREE.CanvasTexture(bild);
}

function klotz(ort: number, z: Zufall, k: Knete, x: number, y: number, q: number) {
  const dreh = (z.zahl() - 0.5) * 0.07;
  if (ort === 0) {
    // Holzwürfel mit bunten Seiten
    const f = z.waehlen(['#ff5a5f', '#ffb81f', '#2f9bff', '#a259ff', '#ff7ab8']);
    k.kasten([0.96, 0.84, 0.96], '#f3c98b', [x, y + 0.42, q], 0.09, [0, dreh, 0]);
    k.kasten([0.7, 0.03, 0.7], f, [x, y + 0.84, q], 0.014, [0, dreh, 0]);
    k.kasten([0.7, 0.58, 0.03], f, [x, y + 0.42, q + 0.475], 0.014, [0, 0, 0]);
    if (z.zahl() < 0.5) k.rolle(0.2, 0.2, 0.03, '#fff3dc', [x, y + 0.86, q]);
    else k.kasten([0.36, 0.03, 0.12], '#fff3dc', [x, y + 0.86, q], 0.012, [0, 0.785, 0]).kasten([0.36, 0.03, 0.12], '#fff3dc', [x, y + 0.86, q], 0.012, [0, -0.785, 0]);
    k.rolle(0.18, 0.18, 0.03, '#fff3dc', [x, y + 0.42, q + 0.49], [Math.PI / 2, 0, 0]);
  } else if (ort === 1) {
    // Sandburg
    k.rolle(0.4, 0.5, 0.6, '#eebd6d', [x, y + 0.3, q], [0, dreh * 5, 0], 26);
    k.rolle(0.43, 0.4, 0.13, '#f8cf86', [x, y + 0.64, q], [0, 0, 0], 26);
    for (let i = 0; i < 6; i++) k.kasten([0.16, 0.15, 0.12], '#f8cf86', [x + Math.sin(i * 1.047) * 0.34, y + 0.76, q + Math.cos(i * 1.047) * 0.34], 0.03, [0, i * 1.047, 0]);
    k.kasten([0.16, 0.24, 0.05], '#9a6426', [x, y + 0.24, q + 0.45], 0.04, [-0.15, 0, 0]);
    if (z.zahl() < 0.45) {
      k.rolle(0.018, 0.018, 0.55, '#fff6e8', [x, y + 0.95, q]);
      k.kasten([0.28, 0.17, 0.02], z.waehlen(['#ff4f6d', '#2f9bff', '#1fd1a0']), [x + 0.15, y + 1.13, q], 0.008);
    }
  } else if (ort === 2) {
    // Eisblock mit Schneehaube
    k.kasten([0.95, 0.76, 0.95], '#84cdf5', [x, y + 0.38, q], 0.1, [0, dreh, 0]);
    k.kasten([0.6, 0.4, 0.02], '#c6ecff', [x - 0.05, y + 0.36, q + 0.47], 0.009);
    k.kugel(0.53, '#ffffff', [x, y + 0.76, q], [1, 0.32, 1]);
    k.kugel(0.2, '#ffffff', [x + 0.24, y + 0.68, q + 0.36], [1, 0.8, 0.6]).kugel(0.16, '#ffffff', [x - 0.24, y + 0.7, q + 0.38], [1, 0.9, 0.6]);
  } else {
    // Geschenk
    const [f, b] = z.waehlen([['#ff3f8e', '#ffe08a'], ['#19c8e8', '#ffffff'], ['#ffb81f', '#e5304f'], ['#5fe06a', '#ffffff']] as const);
    k.kasten([0.92, 0.72, 0.92], f, [x, y + 0.36, q], 0.05, [0, dreh, 0]);
    k.kasten([0.98, 0.16, 0.98], f, [x, y + 0.74, q], 0.05, [0, dreh, 0]);
    k.kasten([0.17, 0.85, 1], b, [x, y + 0.42, q], 0.02, [0, dreh, 0]).kasten([1, 0.85, 0.17], b, [x, y + 0.42, q], 0.02, [0, dreh, 0]);
    for (const s of [-1, 1]) k.reif(0.13, 0.05, b, [x + s * 0.14, y + 0.92, q], [0.5, s * 0.5, 0]);
  }
}

/** Zaun ringsum, Tor, Zuschauer und die Landschaft draußen. `bauteil` 1 leuchtet nachts. */
function umbau(ort: number, z: Zufall, k: Knete, licht: Knete) {
  const [bx, bz] = [HALB_B + 0.22, HALB_L + 0.22];
  const latte = (x: number, q: number, i: number, quer: boolean, tief = 1) => {
    if (ort === 0) k.kasten([quer ? 0.4 : 0.14, 0.62 * tief, quer ? 0.14 : 0.4], i % 2 ? '#fff8ec' : '#ffe3b8', [x, 0.31 * tief, q], 0.06);
    else if (ort === 1) k.rolle(0.13, 0.14, (0.55 + z.zahl() * 0.18) * tief, i % 2 ? '#b97b3c' : '#cf9450', [x, 0.3 * tief, q], [0, 0, 0], 10);
    else if (ort === 2) k.kasten([0.46, (0.42 + z.zahl() * 0.12) * tief, 0.46], i % 2 ? '#ffffff' : '#d8efff', [x, 0.22 * tief, q], 0.13);
    else {
      k.kasten([quer ? 0.5 : 0.2, 0.42 * tief, quer ? 0.2 : 0.5], i % 2 ? '#e5304f' : '#fff1e0', [x, 0.21 * tief, q], 0.05);
      licht.kugel(0.085, ['#ffd23f', '#ff5aa8', '#38e1ff', '#7cf07a'][i % 4]!, [x, 0.5 * tief, q]);
    }
  };
  for (let i = 0; i <= 30; i++) for (const s of [-1, 1]) latte(s * bx, -HALB_L + i * 0.5, i + (s > 0 ? 1 : 0), false);
  for (let i = 0; i < 19; i++) {
    const x = -HALB_B + i * 0.5;
    if (Math.abs(x) > 1.2) latte(x, -bz, i, true);
    latte(x, bz, i, true, 0.7);
  }
  // Tor
  const [torF, torD] = [['#ff5a5f', '#c93040'], ['#1fb8a6', '#12806f'], ['#3c8dff', '#1f5fc4'], ['#ff3f8e', '#b81c66']][ort] as [string, string];
  for (const s of [-1, 1]) {
    k.kasten([0.42, 1.5, 0.42], torF, [s * 1.18, 0.75, -bz], 0.08);
    k.kasten([0.52, 0.16, 0.52], '#fff4dc', [s * 1.18, 1.52, -bz], 0.05);
    licht.kugel(0.19, '#ffd97a', [s * 1.18, 1.74, -bz]);
  }
  // Gang hinter dem Tor
  k.kasten([2, 0.04, 3.4], '#fff0cf', [0, -0.005, -bz - 1.6], 0.01);
  for (let i = 0; i < 4; i++) k.kasten([1.7, 0.03, 0.34], torD, [0, 0.02, -bz - 0.6 - i * 0.8], 0.01);

  // Tribünen links und rechts vom Tor, bunte Kegelmännchen darauf
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) k.kasten([3.3, 0.36 + r * 0.32, 0.72], r % 2 ? torF : torD, [s * 3.3, (0.36 + r * 0.32) / 2, -bz - 0.75 - r * 0.74], 0.05);

  // Landschaft
  const baum = (x: number, q: number, g: number) => {
    if (ort === 0) {
      k.rolle(0.09 * g, 0.13 * g, 0.7 * g, '#9a6236', [x, 0.35 * g, q], [0, 0, 0], 10);
      const f = z.waehlen(['#3fae3a', '#58c244', '#2f9a4d']);
      k.kugel(0.55 * g, f, [x, 1.05 * g, q]).kugel(0.38 * g, f, [x + 0.33 * g, 0.86 * g, q + 0.14 * g]).kugel(0.36 * g, f, [x - 0.32 * g, 0.9 * g, q + 0.1 * g]);
      if (z.zahl() < 0.5) for (let i = 0; i < 5; i++) k.kugel(0.07 * g, '#ff4f5d', [x + Math.cos(i * 1.3) * 0.42 * g, (1 + Math.sin(i * 2.1) * 0.25) * g, q + 0.35 * g]);
    } else if (ort === 1) {
      const n = (z.zahl() - 0.5) * 0.5;
      for (let i = 0; i < 5; i++) k.rolle((0.09 - i * 0.008) * g, (0.12 - i * 0.008) * g, 0.34 * g, i % 2 ? '#b98149' : '#a06c38', [x + n * i * i * 0.05 * g, (0.17 + i * 0.32) * g, q], [0, 0, -n * i * 0.1], 9);
      const tx = x + n * 0.95 * g;
      for (let i = 0; i < 7; i++) {
        const w = i * 0.898 + n;
        k.kugel(0.5 * g, i % 2 ? '#2fae5a' : '#46c76b', [tx + Math.sin(w) * 0.42 * g, 1.62 * g, q + Math.cos(w) * 0.42 * g], [0.26, 0.09, 1], [0.42, w, 0]);
      }
      for (let i = 0; i < 3; i++) k.kugel(0.09 * g, '#7a4b22', [tx + Math.sin(i * 2.1) * 0.13 * g, 1.52 * g, q + Math.cos(i * 2.1) * 0.13 * g]);
    } else if (ort === 2) {
      k.rolle(0.09 * g, 0.12 * g, 0.4 * g, '#7d5636', [x, 0.2 * g, q], [0, 0, 0], 10);
      for (let i = 0; i < 3; i++) {
        k.rein(new THREE.ConeGeometry((0.62 - i * 0.15) * g, 0.62 * g, 18), '#2e8f78', [x, (0.6 + i * 0.36) * g, q]);
        k.rein(new THREE.ConeGeometry((0.45 - i * 0.12) * g, 0.42 * g, 18), '#ffffff', [x, (0.72 + i * 0.36) * g, q]);
      }
    } else {
      // Kleine Zelte
      const f = z.waehlen(['#ff3f8e', '#7a4dff', '#19c8e8', '#ff9a1f']);
      for (let i = 0; i < 10; i++) k.rein(new THREE.CylinderGeometry(0.62 * g, 0.62 * g, 0.7 * g, 4, 1, true, i * 0.6283, 0.6283), i % 2 ? '#fff1e0' : f, [x, 0.35 * g, q]);
      for (let i = 0; i < 10; i++) k.rein(new THREE.CylinderGeometry(0.02, 0.76 * g, 0.62 * g, 4, 1, true, i * 0.6283, 0.6283), i % 2 ? f : '#fff1e0', [x, 1 * g, q]);
      licht.kugel(0.09 * g, '#ffe08a', [x, 1.36 * g, q]);
    }
  };
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) baum(s * (bx + 1.25 + z.zahl() * 0.9), -7 + i * 1.9 + z.zahl() * 0.5, 0.9 + z.zahl() * 0.35);
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) baum(s * (bx + 3.2 + z.zahl() * 9), -11 + i * 1.5 + z.zahl(), 0.9 + z.zahl() * 0.6);
  for (let i = 0; i < 22; i++) baum((i - 10.5) * 1.35 + z.zahl() * 0.5, -bz - 4 - z.zahl() * 1.2 - (i % 2) * 1.6, 1 + z.zahl() * 0.45);
  for (let i = 0; i < 16; i++) baum((i - 7.5) * 1.5 + z.zahl() * 0.5, bz + 5.6 + z.zahl() * 0.8, 0.8 + z.zahl() * 0.3);
  for (let i = 0; i < 26; i++) {
    const [x, q] = [(z.zahl() - 0.5) * 15, bz + 0.8 + z.zahl() * 4];
    if (ort === 0) k.kugel(0.22 + z.zahl() * 0.18, z.waehlen(['#4cb83c', '#62c74b', '#cfd6df']), [x, 0.08, q], [1.2, 0.7, 1]);
    else if (ort === 1) k.kugel(0.12 + z.zahl() * 0.12, z.waehlen(['#ff9d85', '#fff3e0', '#d9b27c']), [x, 0.04, q], [1.2, 0.6, 1]);
    else if (ort === 2) k.kugel(0.35 + z.zahl() * 0.35, '#ffffff', [x, 0.02, q], [1.3, 0.5, 1]);
    else licht.kugel(0.07, z.waehlen(['#ffd23f', '#ff5aa8', '#38e1ff', '#7cf07a']), [x, 0.08, q]);
  }
}

export type Platz3d = { gruppe: THREE.Group; zeichnen: (uhr: number, offen: number, jubel: number, ruhig: boolean) => void; aufraeumen: () => void };

/** Umbau und Zuschauer bleiben für alle fünf Räume eines Orts stehen, nur Boden und Klötze wechseln. */
export function ortBauen(ort: number): Platz3d {
  const o = ORTE_DATEN[ort]!;
  const z = rng(900 + ort);
  const gruppe = new THREE.Group();
  const [k, licht] = [new Knete(), new Knete()];
  umbau(ort, z, k, licht);
  const stoff = lackBauen(0.62, 0.12);
  const lichtStoff = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  lichtStoff.color.setScalar(o.nacht ? 2.1 : 1.05);
  const bau = new THREE.Mesh(k.fertig(), stoff);
  bau.castShadow = bau.receiveShadow = true;
  const lampen = new THREE.Mesh(licht.fertig(), lichtStoff);
  const landGeo = new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2).translate(0, -0.03, -8);
  const landStoff = new THREE.MeshStandardMaterial({ color: o.umland, roughness: 1, envMapIntensity: 0.3 });
  const land = new THREE.Mesh(landGeo, landStoff);
  land.receiveShadow = true;
  gruppe.add(bau, lampen, land);

  // Torflügel
  const fluegel = [-1, 1].map((s) => {
    const f = new Knete();
    const farbe = ['#ffb25a', '#d99a55', '#a8dcff', '#8d6bff'][ort]!;
    for (let i = 0; i < 4; i++) f.kasten([0.22, 0.95 + (i % 2) * 0.08, 0.12], i % 2 ? farbe : '#fff4dc', [-s * (0.13 + i * 0.235), 0.5, 0], 0.04);
    f.kasten([0.95, 0.1, 0.16], '#6b4a8c', [-s * 0.48, 0.32, 0], 0.03).kasten([0.95, 0.1, 0.16], '#6b4a8c', [-s * 0.48, 0.74, 0], 0.03);
    const m = new THREE.Mesh(f.fertig(), stoff);
    m.castShadow = true;
    m.position.set(s * 0.97, 0, -HALB_L - 0.22);
    gruppe.add(m);
    return m;
  });
  // Leuchtender Pfeil im offenen Tor
  const pfeilForm = new THREE.Shape([[-0.5, 0], [0, 0.55], [0.5, 0], [0.5, -0.32], [0, 0.23], [-0.5, -0.32]].map(([x, y]) => new THREE.Vector2(x, y)));
  const pfeilGeo = new THREE.ShapeGeometry(pfeilForm).rotateX(-Math.PI / 2);
  const pfeilStoff = new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, depthWrite: false, toneMapped: false });
  const pfeile = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(pfeilGeo, pfeilStoff);
    gruppe.add(m);
    return m;
  });

  // Zuschauer: kleine Kegelmännchen, hüpfen, wenn ein Raum geschafft ist
  const mann = new Knete();
  mann.drehen([[0, 0], [0.2, 0], [0.19, 0.12], [0.1, 0.36], [0, 0.38]], '#ffffff');
  const leute = new THREE.InstancedMesh(mann.fertig(), stoff, 60);
  const kopf = new Knete();
  kopf.kugel(0.15, '#ffe0bd', [0, 0.47, 0]).kugel(0.025, '#1b1e33', [-0.05, 0.49, 0.14]).kugel(0.025, '#1b1e33', [0.05, 0.49, 0.14]);
  const koepfe = new THREE.InstancedMesh(kopf.fertig(), stoff, 60);
  const plaetze = Array.from({ length: 60 }, (_, i) => {
    const r = Math.floor(i / 10) % 3;
    const s = i < 30 ? -1 : 1;
    return { x: s * (1.95 + (i % 10) * 0.3 + (z.zahl() - 0.5) * 0.08), y: 0.36 + r * 0.32, z: -HALB_L - 0.97 - r * 0.74, takt: z.zahl() * 6 };
  });
  const c = new THREE.Color();
  plaetze.forEach((_, i) => leute.setColorAt(i, c.set(z.waehlen(['#ff5a5f', '#ffd23f', '#3ddc97', '#4cc9f0', '#c77dff', '#ff9a3c']))));
  leute.castShadow = koepfe.castShadow = true;
  gruppe.add(leute, koepfe);
  const h = new THREE.Object3D();

  return {
    gruppe,
    zeichnen: (uhr, offen, jubel, ruhig) => {
      fluegel.forEach((f, i) => (f.rotation.y = (i ? 1 : -1) * offen * 1.9));
      pfeilStoff.opacity = offen * 0.9;
      pfeile.forEach((p, i) => {
        p.visible = offen > 0.01;
        const v = ruhig ? 0 : (uhr * 0.7) % 1;
        p.position.set(0, 0.05, -HALB_L + 1.5 - (i + v) * 0.75);
        p.scale.setScalar(0.75);
      });
      plaetze.forEach((p, i) => {
        const hub = ruhig ? 0 : Math.abs(Math.sin(uhr * (2 + jubel * 7) + p.takt)) * (0.04 + jubel * 0.34);
        h.position.set(p.x, p.y + hub, p.z);
        h.rotation.set(0, Math.sin(uhr + p.takt) * 0.3, 0);
        h.updateMatrix();
        leute.setMatrixAt(i, h.matrix);
        koepfe.setMatrixAt(i, h.matrix);
      });
      leute.instanceMatrix.needsUpdate = koepfe.instanceMatrix.needsUpdate = true;
    },
    aufraeumen: () => {
      for (const m of [bau, lampen, ...fluegel, leute, koepfe]) m.geometry.dispose();
      for (const x of [stoff, lichtStoff, landGeo, landStoff, pfeilGeo, pfeilStoff, leute, koepfe]) x.dispose();
    },
  };
}

export type Raum3d = { gruppe: THREE.Group; zeichnen: (uhr: number) => void; aufraeumen: () => void };

export function raum3dBauen(raum: Raum): Raum3d {
  const o = ORTE_DATEN[raum.ort]!;
  const z = rng(raum.nr * 31 + 5);
  const gruppe = new THREE.Group();
  const bild = bodenMalen(raum, o, z);
  const geo = new THREE.PlaneGeometry(BREITE, LAENGE).rotateX(-Math.PI / 2);
  const stoff = new THREE.MeshStandardMaterial({ map: bild, roughness: raum.ort === 2 ? 0.25 : 0.85, envMapIntensity: raum.ort === 2 ? 0.7 : 0.35 });
  const boden = new THREE.Mesh(geo, stoff);
  boden.receiveShadow = true;
  gruppe.add(boden);
  const weg: { dispose: () => void }[] = [bild, geo, stoff];

  const k = new Knete();
  let klotzStoff: THREE.Material | null = null;
  if (raum.felder.includes(1)) {
    raum.felder.forEach((f, i) => { if (f === 1) klotz(raum.ort, z, k, (i % BREITE) - HALB_B + 0.5, 0, Math.floor(i / BREITE) - HALB_L + 0.5); });
    const m = new THREE.Mesh(k.fertig(), (klotzStoff = lackBauen(raum.ort === 2 ? 0.18 : 0.5, raum.ort === 2 ? 0.7 : 0.25)));
    m.castShadow = m.receiveShadow = true;
    gruppe.add(m);
    weg.push(m.geometry, klotzStoff);
  }
  let wasser: THREE.ShaderMaterial | null = null;
  if (raum.felder.includes(2)) {
    const maske = wasserMaske(raum);
    wasser = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { maske: { value: maske }, uhr: { value: 0 }, tief: { value: new THREE.Color(o.wasser[0]) }, hell: { value: new THREE.Color(o.wasser[1]) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D maske; uniform float uhr; uniform vec3 tief, hell;
        // Lichtnetz auf dem Wasser: der Abstand zur nächsten Zelle, zweimal übereinander.
        vec2 h(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5); }
        float netz(vec2 p){ vec2 g = floor(p), f = fract(p); float a = 9., b = 9.;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec2 q = h(g + o); q = .5 + .4 * sin(uhr * .9 + 6.283 * q); float d = length(o + q - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
          return 1. - smoothstep(0., .13, b - a); }
        void main(){
          float m = texture2D(maske, vUv).a; if (m < .02) discard;
          float oben = 1. - texture2D(maske, vUv + vec2(0., .012)).a;
          vec2 p = vUv * vec2(9., 15.);
          vec3 f = mix(tief, hell, .16 + .55 * netz(p * 1.5) + .12 * netz(p * .8 + 3.));
          f = mix(f, tief * .55, oben * .8);
          gl_FragColor = vec4(f, m);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, wasser);
    m.position.y = 0.012;
    gruppe.add(m);
    weg.push(maske, wasser);
  }
  return {
    gruppe,
    zeichnen: (uhr) => { if (wasser) wasser.uniforms['uhr']!.value = uhr; },
    aufraeumen: () => weg.forEach((w) => w.dispose()),
  };
}
