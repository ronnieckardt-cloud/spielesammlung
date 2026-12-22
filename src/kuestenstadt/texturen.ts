import * as THREE from 'three';
import { rng } from '../core/rng';

/**
 * Alle Oberflächen, im Code gerechnet. Keine Bilddateien — wie überall im Projekt.
 *
 * Realismus kommt hier aus zwei Dingen: **Relief** (Normalenkarten aus demselben Höhenfeld wie die
 * Farbe) und **Schmutz**. Eine makellose Fläche erkennt das Auge sofort als künstlich.
 */

/** Kachelbares Rauschen: Gitter mit umlaufenden Rändern, mehrere Oktaven. */
function rauschfeld(n: number, zellen: number, oktaven: number, saat: number): Float32Array {
  const w = rng(saat);
  const aus = new Float32Array(n * n);
  let a = 0.5;
  let summe = 0;
  for (let o = 0; o < oktaven; o++) {
    const g = zellen << o;
    if (g > n) break;
    const gitter = Float32Array.from({ length: g * g }, () => w.zahl());
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * g;
      const iy = Math.floor(fy);
      const ty = fy - iy;
      const sy = ty * ty * (3 - 2 * ty);
      const z0 = iy * g;
      const z1 = ((iy + 1) % g) * g;
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * g;
        const ix = Math.floor(fx);
        const tx = fx - ix;
        const sx = tx * tx * (3 - 2 * tx);
        const jx = (ix + 1) % g;
        const o0 = gitter[z0 + ix]! + (gitter[z0 + jx]! - gitter[z0 + ix]!) * sx;
        const u0 = gitter[z1 + ix]! + (gitter[z1 + jx]! - gitter[z1 + ix]!) * sx;
        aus[y * n + x]! += a * (o0 + (u0 - o0) * sy);
      }
    }
    summe += a;
    a *= 0.55;
  }
  for (let i = 0; i < aus.length; i++) aus[i]! /= summe;
  return aus;
}

function leinwand(b: number, h: number) {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

function alsTextur(c: HTMLCanvasElement, farbe = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (farbe) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function malen(n: number, farbe: (i: number, x: number, y: number) => readonly [number, number, number]) {
  const { c, g } = leinwand(n, n);
  const d = g.createImageData(n, n);
  for (let y = 0, i = 0; y < n; y++) {
    for (let x = 0; x < n; x++, i++) {
      const [r, gr, b] = farbe(i, x, y);
      d.data[i * 4] = r;
      d.data[i * 4 + 1] = gr;
      d.data[i * 4 + 2] = b;
      d.data[i * 4 + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0);
  return c;
}

function relief(h: Float32Array, n: number, kraft: number) {
  return alsTextur(
    malen(n, (_, x, y) => {
      const dx = (h[y * n + ((x + 1) % n)]! - h[y * n + ((x - 1 + n) % n)]!) * kraft;
      const dy = (h[((y + 1) % n) * n + x]! - h[((y - 1 + n) % n) * n + x]!) * kraft;
      const l = 1 / Math.hypot(dx, dy, 1);
      return [(-dx * l * 0.5 + 0.5) * 255, (dy * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255];
    }),
    false,
  );
}

export type Flaeche = { map: THREE.Texture; normalMap: THREE.Texture };

export function texturenBauen() {
  const N = 512;
  const w = rng(99);

  const grob = rauschfeld(N, 4, 5, 1);
  const fein = rauschfeld(N, 64, 3, 2);
  const korn = Float32Array.from({ length: N * N }, () => w.zahl());

  // --- Asphalt: Splittkörner in Teer, dazu großflächig hellere Stellen ---
  const asphaltH = fein.map((v, i) => v * 0.6 + korn[i]! * 0.5);
  const asphalt: Flaeche = {
    map: alsTextur(malen(N, (i) => {
      const k = korn[i]!;
      const v = 62 + (grob[i]! - 0.5) * 34 + (k > 0.9 ? 34 : k < 0.12 ? -16 : 0) + (fein[i]! - 0.5) * 24;
      return [v * 1.01, v, v * 0.98];
    })),
    normalMap: relief(asphaltH, N, 1.6),
  };

  // --- Gehweg: Betonplatten mit Fugen und Flecken ---
  const plattenH = new Float32Array(N * N);
  const platteTon = Array.from({ length: 16 }, () => 0.93 + w.zahl() * 0.12);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const px = x % 128;
      const py = y % 128;
      const rand = Math.min(px, 127 - px, py, 127 - py);
      plattenH[y * N + x] = Math.min(1, rand / 3) + fein[y * N + x]! * 0.12 + korn[y * N + x]! * 0.05;
    }
  }
  const gehweg: Flaeche = {
    map: alsTextur(malen(N, (i, x, y) => {
      const t = platteTon[(x >> 7) + (y >> 7) * 4]!;
      const fuge = plattenH[i]! < 0.75 ? 0.62 : 1;
      const v = (186 + (grob[i]! - 0.5) * 60 + (korn[i]! - 0.5) * 16) * t * fuge;
      return [v * 1.02, v * 0.97, v * 0.9];
    })),
    normalMap: relief(plattenH, N, 2.2),
  };

  // --- Putz: feinkörnig, mit senkrechten Laufspuren ---
  const putz: Flaeche = {
    map: alsTextur(malen(N, (i, x, y) => {
      const lauf = grob[((y >> 3) % N) * N + x]! - 0.5;
      const v = 240 + (grob[i]! - 0.5) * 26 + lauf * 18 + (korn[i]! - 0.5) * 8;
      return [v, v * 0.993, v * 0.98];
    })),
    normalMap: relief(fein.map((v, i) => v + korn[i]! * 0.16), N, 1.1),
  };

  // --- Sand: Windrippel und Fußspuren ---
  const sandH = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      sandH[i] = Math.sin((x / N) * Math.PI * 2 * 14 + grob[i]! * 16) * 0.16 + grob[i]! * 1.4 + korn[i]! * 0.08;
    }
  }
  const sand: Flaeche = {
    map: alsTextur(malen(N, (i) => {
      const v = 1 + (sandH[i]! - 0.75) * 0.2 + (korn[i]! - 0.5) * 0.14;
      return [Math.min(255, 226 * v), 203 * v, 163 * v];
    })),
    normalMap: relief(sandH, N, 3.2),
  };

  // --- Rasen ---
  const grasL = leinwand(N, N);
  grasL.g.fillStyle = '#4c6b2c';
  grasL.g.fillRect(0, 0, N, N);
  for (let i = 0; i < 26000; i++) {
    const h = 72 + w.zahl() * 34;
    grasL.g.strokeStyle = `hsl(${h} ${32 + w.zahl() * 24}% ${18 + w.zahl() * 26}%)`;
    const x = w.zahl() * N;
    const y = w.zahl() * N;
    grasL.g.beginPath();
    grasL.g.moveTo(x, y);
    grasL.g.lineTo(x + (w.zahl() - 0.5) * 5, y - 3 - w.zahl() * 6);
    grasL.g.stroke();
  }
  const gras: Flaeche = { map: alsTextur(grasL.c), normalMap: relief(fein, N, 3) };

  // --- Wellen: zwei überlagerte Rauschfelder ---
  const w1 = rauschfeld(N, 6, 5, 31);
  const w2 = rauschfeld(N, 14, 4, 32);
  const wellen = relief(w1.map((v, i) => (1 - Math.abs(v * 2 - 1)) * 0.8 + w2[i]! * 0.5), N, 5);

  // --- Fahrbahnbelag über dem Asphalt: Markierung, Ölspuren, Risse, Flicken ---
  // 18,4 m breit, 24 m lang.
  const FB = 1024;
  const FH = 1336;
  const m = FB / 18.4;
  const { c: fahrC, g: fg } = leinwand(FB, FH);
  const X = (x: number) => (x + 9.2) * m;
  for (const x of [5.1, 1.9, -1.9, -5.1]) {
    for (const [d, a] of [[-0.8, 0.16], [0.8, 0.16], [0, 0.22]] as const) {
      const v = fg.createLinearGradient(X(x + d - 0.42), 0, X(x + d + 0.42), 0);
      v.addColorStop(0, 'rgba(18,17,16,0)');
      v.addColorStop(0.5, `rgba(18,17,16,${a})`);
      v.addColorStop(1, 'rgba(18,17,16,0)');
      fg.fillStyle = v;
      fg.fillRect(X(x + d - 0.42), 0, 0.84 * m, FH);
    }
  }
  for (let i = 0; i < 5; i++) {
    fg.fillStyle = `rgba(${i % 2 ? '24,24,25' : '96,94,90'},${0.24 + w.zahl() * 0.2})`;
    fg.fillRect(X(-8 + w.zahl() * 14), 60 + w.zahl() * (FH - 300), (1 + w.zahl() * 1.6) * m, (1 + w.zahl() * 2.6) * m);
  }
  fg.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    let x = w.zahl() * FB;
    let y = 60 + w.zahl() * (FH - 320);
    fg.strokeStyle = `rgba(16,16,17,${0.45 + w.zahl() * 0.3})`;
    fg.lineWidth = 1.6 + w.zahl() * 2.4;
    fg.beginPath();
    fg.moveTo(x, y);
    const quer = w.zahl() < 0.4;
    for (let k = 0; k < 16; k++) {
      x += quer ? 6 + w.zahl() * 14 : (w.zahl() - 0.5) * 18;
      y += quer ? (w.zahl() - 0.5) * 16 : 5 + w.zahl() * 11;
      fg.lineTo(x, y);
    }
    fg.stroke();
  }
  const strich = (x: number, y: number, b: number, h: number, farbe: string) => {
    fg.fillStyle = farbe;
    fg.fillRect(X(x - b / 2), y * m, b * m, h * m);
  };
  for (const x of [-0.13, 0.13]) strich(x, 0, 0.12, 24, 'rgba(226,166,38,0.92)');
  for (const s of [-1, 1]) {
    for (const y of [1, 13]) strich(s * 3.5, y, 0.13, 4, 'rgba(236,234,226,0.9)');
    strich(s * 6.85, 0, 0.1, 24, 'rgba(236,234,226,0.8)');
  }
  // Abrieb: die Farbe blättert — Löcher in der Markierung, nicht graue Flecken darauf.
  fg.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 9000; i++) {
    fg.fillStyle = `rgba(0,0,0,${w.zahl() * 0.6})`;
    fg.fillRect(w.zahl() * FB, w.zahl() * FH, 1 + w.zahl() * 3, 1 + w.zahl() * 4);
  }
  fg.globalCompositeOperation = 'source-over';
  const fahrbahn = alsTextur(fahrC);

  // --- Zebrastreifen, 3 m tief ---
  const { c: zC, g: zg } = leinwand(1024, 170);
  for (let x = 14; x < 1024; x += 62) {
    zg.fillStyle = 'rgba(238,236,228,0.92)';
    zg.fillRect(x, 4, 34, 162);
  }
  zg.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 3500; i++) {
    zg.fillStyle = `rgba(0,0,0,${w.zahl() * 0.7})`;
    zg.fillRect(w.zahl() * 1024, w.zahl() * 170, 1 + w.zahl() * 4, 1 + w.zahl() * 4);
  }
  const zebra = alsTextur(zC);

  // --- Zimmer hinter den Fenstern: 4 × 4 verschiedene ---
  const Z = 128;
  const fenster = leinwand(Z * 4, Z * 4);
  const fensterLicht = leinwand(Z * 4, Z * 4);
  fensterLicht.g.fillStyle = '#000';
  fensterLicht.g.fillRect(0, 0, Z * 4, Z * 4);
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * Z;
    const y = Math.floor(i / 4) * Z;
    const g = fenster.g;
    const an = w.zahl() < 0.55;
    const v = g.createLinearGradient(0, y, 0, y + Z);
    v.addColorStop(0, '#1b2127');
    v.addColorStop(1, '#3a3f42');
    g.fillStyle = v;
    g.fillRect(x, y, Z, Z);
    const art = i % 4;
    const stoffF = ['#d8cfbd', '#c9d2d4', '#b98f72', '#e6e0d2'][w.ganzzahl(4)]!;
    if (art < 2) {
      const b = Z * (0.16 + w.zahl() * 0.2);
      for (const kante of [x, x + Z - b]) {
        for (let q = 0; q < b; q += 5) {
          g.fillStyle = stoffF;
          g.globalAlpha = 0.55 + 0.4 * Math.abs(Math.sin(q));
          g.fillRect(kante + q, y, 5, Z);
        }
      }
      g.globalAlpha = 1;
    } else if (art === 2) {
      const h = Z * (0.3 + w.zahl() * 0.6);
      for (let q = 0; q < h; q += 6) {
        g.fillStyle = q % 12 ? '#cfcabd' : '#aaa598';
        g.fillRect(x, y + q, Z, 4.5);
      }
    }
    if (an) {
      const l = fensterLicht.g;
      const r = l.createRadialGradient(x + Z / 2, y + Z * 0.35, 4, x + Z / 2, y + Z * 0.4, Z * 0.75);
      r.addColorStop(0, '#ffd9a0');
      r.addColorStop(1, '#7a4a20');
      l.fillStyle = r;
      l.fillRect(x, y, Z, Z);
      l.globalCompositeOperation = 'multiply';
      l.drawImage(fenster.c, x, y, Z, Z, x, y, Z, Z);
      l.drawImage(fenster.c, x, y, Z, Z, x, y, Z, Z);
      l.globalCompositeOperation = 'source-over';
      l.globalAlpha = 0.55;
      l.fillStyle = r;
      l.fillRect(x, y, Z, Z);
      l.globalAlpha = 1;
    }
  }

  // --- Glasfassade der Türme im Hintergrund ---
  const turmL = leinwand(256, 256);
  const turmLicht = leinwand(256, 256);
  turmLicht.g.fillStyle = '#000';
  turmLicht.g.fillRect(0, 0, 256, 256);
  turmL.g.fillStyle = '#cfd3d2';
  turmL.g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const h = 34 + w.zahl() * 26;
      turmL.g.fillStyle = `hsl(${200 + w.zahl() * 14} 28% ${h}%)`;
      turmL.g.fillRect(x * 32 + 2, y * 32 + 8, 29, 23);
      if (w.zahl() < 0.42) {
        turmLicht.g.fillStyle = `hsl(${32 + w.zahl() * 14} 90% ${40 + w.zahl() * 30}%)`;
        turmLicht.g.fillRect(x * 32 + 2, y * 32 + 8, 29, 23);
      }
    }
  }

  // --- Palmwedel ---
  const { c: wedelC, g: pg } = leinwand(128, 512);
  for (let s = 0; s < 512; s += 6) {
    const t = s / 512;
    const lang = 62 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.92)), 0.55) * (0.88 + w.zahl() * 0.2);
    for (const seite of [-1, 1]) {
      pg.strokeStyle = `hsl(${74 + w.zahl() * 22} ${34 + w.zahl() * 18}% ${20 + w.zahl() * 20}%)`;
      pg.lineWidth = 3;
      pg.beginPath();
      pg.moveTo(64, 512 - s);
      pg.quadraticCurveTo(64 + seite * lang * 0.5, 512 - s - 8, 64 + seite * lang, 512 - s - 30 - w.zahl() * 8);
      pg.stroke();
    }
  }
  pg.strokeStyle = '#8c8a4a';
  pg.lineWidth = 5;
  pg.beginPath();
  pg.moveTo(64, 512);
  pg.lineTo(64, 24);
  pg.stroke();
  const wedel = alsTextur(wedelC);
  wedel.wrapS = wedel.wrapT = THREE.ClampToEdgeWrapping;

  // --- Rinde ---
  const rinde = alsTextur(malen(128, (_, x, y) => {
    const ring = Math.sin((y / 128) * Math.PI * 2 * 6) * 14;
    const v = 128 + ring + (korn[y * N + x]! - 0.5) * 44;
    return [v, v * 0.9, v * 0.77];
  }));

  // --- Leuchtschriften: erfundene Namen, je eine senkrechte Fahne ---
  const NAMEN = ['PALOMA', 'SOLARIO', 'CORALINE', 'BELMAR', 'AZURRA', 'LAGUNA'];
  const { c: schildC, g: sg } = leinwand(128 * 6, 1024);
  const { c: schildL, g: sl } = leinwand(128 * 6, 1024);
  sl.fillStyle = '#000';
  sl.fillRect(0, 0, 768, 1024);
  NAMEN.forEach((name, i) => {
    const ton = ['#ff4f8b', '#35d6d0', '#ffb347', '#6fb7ff', '#ff6a4d', '#a58bff'][i]!;
    sg.fillStyle = '#f4efe6';
    sg.fillRect(i * 128, 0, 128, 1024);
    for (const [g, breit] of [[sg, 0], [sl, 1]] as const) {
      g.strokeStyle = ton;
      g.lineWidth = 7;
      g.strokeRect(i * 128 + 12, 12, 104, 1000);
      g.fillStyle = breit ? ton : '#23282d';
      g.font = '900 108px "Arial Narrow", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const schritt = 940 / name.length;
      [...name].forEach((b, k) => g.fillText(b, i * 128 + 64, 46 + schritt * (k + 0.5), 92));
    }
  });

  // --- Heckklappen-Schriftzug und Kennzeichen ---
  const { c: heckC, g: hg } = leinwand(512, 96);
  hg.font = '700 74px Georgia, serif';
  hg.textAlign = 'center';
  hg.textBaseline = 'middle';
  hg.fillStyle = '#f2f4f4';
  [...'PALMERO'].forEach((b, i) => hg.fillText(b, 46 + i * 70, 52));
  const { c: kennC, g: kg } = leinwand(256, 128);
  kg.fillStyle = '#f7f5ee';
  kg.fillRect(0, 0, 256, 128);
  kg.fillStyle = '#d8652f';
  kg.font = '700 24px Georgia, serif';
  kg.textAlign = 'center';
  kg.fillText('Palm Coast', 128, 26);
  kg.fillStyle = '#1f4a3c';
  kg.font = '700 66px "Arial Narrow", Arial, sans-serif';
  kg.fillText('FLO 026', 128, 92, 232);
  kg.strokeStyle = '#1f4a3c';
  kg.lineWidth = 5;
  kg.strokeRect(4, 4, 248, 120);

  // --- Gischt am Ufer ---
  const gischtF = rauschfeld(256, 8, 5, 71);
  const { c: gischtC, g: gg } = leinwand(256, 256);
  const gd = gg.createImageData(256, 256);
  for (let y = 0, i = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++, i++) {
      const u = x / 256;
      const kante = Math.exp(-Math.pow((u - 0.72 - (gischtF[i]! - 0.5) * 0.3) * 13, 2));
      const netz = Math.max(0, 1 - Math.abs(gischtF[i]! - 0.5) * 16) * Math.max(0, 0.75 - Math.abs(u - 0.42) * 2);
      gd.data[i * 4] = gd.data[i * 4 + 1] = gd.data[i * 4 + 2] = 255;
      gd.data[i * 4 + 3] = Math.min(1, kante + netz * 0.8) * 235;
    }
  }
  gg.putImageData(gd, 0, 0);

  // --- Weicher Schattenfleck ---
  const { c: fleckC, g: fk } = leinwand(64, 128);
  fk.filter = 'blur(7px)';
  fk.fillStyle = '#000';
  fk.fillRect(14, 16, 36, 96);

  return {
    asphalt, gehweg, putz, sand, gras, wellen, fahrbahn, zebra,
    fenster: alsTextur(fenster.c), fensterLicht: alsTextur(fensterLicht.c),
    turm: alsTextur(turmL.c), turmLicht: alsTextur(turmLicht.c),
    wedel, rinde, schild: alsTextur(schildC), schildLicht: alsTextur(schildL),
    heck: alsTextur(heckC), kennzeichen: alsTextur(kennC), gischt: alsTextur(gischtC), fleck: alsTextur(fleckC),
  };
}

export type Texturen = ReturnType<typeof texturenBauen>;
