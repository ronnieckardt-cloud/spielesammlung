import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ETAPPE_LAENGE, HOEHE, etappeFuer } from './logik';
import { STILE, stilFuer } from './stile';
import type { StilName } from './stile';

/** Ein Stockwerk: vier Wände mit gemalten Fenstern, darüber ein Sims. Alle Bilder sind im Code gezeichnet. */
const SIMS = 0.13;
const RAND = 0.06;
const N = 256;

type Malen = (g: CanvasRenderingContext2D, l: CanvasRenderingContext2D) => void;

/** Fenster mit Rahmen; `l` ist das Bild, das nachts leuchtet. */
function fenster(g: CanvasRenderingContext2D, l: CanvasRenderingContext2D, rahmen: string, x = 78, y = 44, b = 100, h = 134, rund = 0) {
  const form = (c: CanvasRenderingContext2D, e: number) => {
    c.beginPath();
    c.roundRect(x - e, y - e, b + 2 * e, h + 2 * e, rund ? [rund + e, rund + e, 4, 4] : 5);
    c.fill();
  };
  g.fillStyle = 'rgba(40,20,20,.28)';
  g.save();
  g.translate(5, 7);
  form(g, 13);
  g.restore();
  g.fillStyle = rahmen;
  form(g, 12);
  const v = g.createLinearGradient(x, y, x + b, y + h);
  v.addColorStop(0, '#7fb8dc');
  v.addColorStop(0.45, '#3d6d95');
  v.addColorStop(1, '#234766');
  g.fillStyle = v;
  form(g, 0);
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.moveTo(x + 12, y + h * 0.55);
  g.lineTo(x + b * 0.6, y + 6);
  g.lineTo(x + b * 0.85, y + 6);
  g.lineTo(x + 12, y + h * 0.8);
  g.fill();
  l.fillStyle = '#ffce7a';
  form(l, 0);
  for (const c of [g, l]) {
    c.fillStyle = c === g ? rahmen : '#000';
    c.fillRect(x + b / 2 - 4, y, 8, h);
    c.fillRect(x, y + h * 0.42, b, 7);
  }
}

const MALER: Record<StilName, Malen> = {
  ziegel: (g, l) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    for (let r = 0; r < 16; r++)
      for (let i = -1; i < 8; i++) {
        const x = i * 32 + (r % 2 ? 16 : 0);
        g.fillStyle = `rgba(110,40,20,${0.1 + (((i * 7 + r * 13) % 5) + 5) % 5 * 0.045})`;
        g.fillRect(x + 1.5, r * 16 + 1.5, 29, 13);
      }
    fenster(g, l, '#fff6e8');
    g.fillStyle = '#6b3a22';
    g.fillRect(64, 192, 128, 20);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = '#2f9e44';
      g.beginPath();
      g.arc(70 + i * 14.5, 189, 10, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle = ['#ff4d6d', '#ffd43b', '#ffffff'][i % 3]!;
      g.beginPath();
      g.arc(76 + i * 21, 184 + (i % 2) * 5, 6, 0, 7);
      g.fill();
    }
  },
  fachwerk: (g, l) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    g.strokeStyle = '#8a4b2a';
    g.lineWidth = 20;
    g.strokeRect(0, 0, N, N);
    g.lineWidth = 15;
    for (const [a, b, c, d] of [[8, 250, 62, 130], [248, 250, 194, 130], [0, 128, 66, 128], [190, 128, 256, 128]]) {
      g.beginPath();
      g.moveTo(a!, b!);
      g.lineTo(c!, d!);
      g.stroke();
    }
    fenster(g, l, '#7a3f22', 78, 50, 100, 124);
    for (const x of [44, 188]) {
      g.fillStyle = '#2b8a6b';
      g.fillRect(x, 46, 24, 132);
      g.fillStyle = 'rgba(0,0,0,.18)';
      for (let i = 0; i < 9; i++) g.fillRect(x + 3, 52 + i * 14, 18, 5);
    }
  },
  glas: (g, l) => {
    const v = g.createLinearGradient(0, 0, N, N);
    v.addColorStop(0, '#ffffff');
    v.addColorStop(0.5, '#b4cede');
    v.addColorStop(1, '#e6f4fa');
    g.fillStyle = v;
    g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath();
    g.moveTo(20, N);
    g.lineTo(120, 0);
    g.lineTo(160, 0);
    g.lineTo(60, N);
    g.fill();
    g.fillStyle = '#35566e';
    for (const x of [0, 82, 168, 250]) g.fillRect(x, 0, 7, N);
    g.fillRect(0, 160, N, 6);
    l.fillStyle = '#9fd8ff';
    l.fillRect(12, 8, 66, 148);
    l.fillRect(180, 8, 66, 148);
  },
  eis: (g, l) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    for (let r = 0; r < 4; r++)
      for (let i = -1; i < 4; i++) {
        const x = i * 86 + (r % 2 ? 43 : 0);
        const v = g.createLinearGradient(x, r * 64, x + 80, r * 64 + 60);
        v.addColorStop(0, '#ffffff');
        v.addColorStop(1, '#9fcfe8');
        g.fillStyle = v;
        g.beginPath();
        g.roundRect(x + 3, r * 64 + 3, 80, 58, 9);
        g.fill();
      }
    fenster(g, l, '#ffffff', 82, 58, 92, 124, 46);
  },
  gold: (g, l) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    g.strokeStyle = 'rgba(140,80,0,.45)';
    g.lineWidth = 6;
    g.strokeRect(14, 14, N - 28, N - 28);
    g.fillStyle = 'rgba(140,80,0,.3)';
    for (const x of [30, 226])
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(x, 46 + i * 41, 7, 0, 7);
        g.fill();
      }
    fenster(g, l, '#fff3c4', 82, 52, 92, 140, 46);
  },
  neon: (g, l) => {
    g.fillStyle = '#c8c4e8';
    g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(20,10,60,.35)';
    for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 3, N);
    fenster(g, l, '#1b1440', 60, 60, 136, 108);
    for (const c of [g, l]) {
      c.strokeStyle = '#ff4fd8';
      c.lineWidth = 7;
      c.strokeRect(42, 42, 172, 144);
      c.fillStyle = '#2de2ff';
      c.fillRect(0, 214, N, 9);
    }
  },
  bonbon: (g, l) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(255,60,130,.32)';
    for (let i = -4; i < 5; i++) {
      g.beginPath();
      g.moveTo(i * 64, N);
      g.lineTo(i * 64 + 32, N);
      g.lineTo(i * 64 + 32 + N, 0);
      g.lineTo(i * 64 + N, 0);
      g.fill();
    }
    fenster(g, l, '#ffffff', 74, 62, 108, 108, 54);
  },
};

export type Stockbau = ReturnType<typeof stockbauBauen>;

export function stockbauBauen() {
  const stoffe = new Map<string, THREE.MeshStandardMaterial>();
  const bilder: THREE.Texture[] = [];
  let nacht = 0;
  const bild = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    bilder.push(t);
    return t;
  };
  const leucht = (n: StilName) => (n === 'neon' ? 0.5 + nacht * 1.3 : nacht * 0.95);
  const wand = (n: StilName) => {
    const da = stoffe.get(n);
    if (da) return da;
    const s = STILE.find((x) => x.name === n)!;
    const [a, b] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: N, height: N }));
    const l = b!.getContext('2d')!;
    l.fillRect(0, 0, N, N);
    MALER[n](a!.getContext('2d')!, l);
    const m = new THREE.MeshStandardMaterial({ map: bild(a!), emissiveMap: bild(b!), emissive: '#ffffff', emissiveIntensity: leucht(n), vertexColors: true, roughness: s.rau, metalness: s.metall });
    stoffe.set(n, m);
    return m;
  };
  const simsStoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });

  const faerben = (g: THREE.BufferGeometry, farbe: string) => {
    const c = new THREE.Color(farbe);
    const n = g.attributes['position']!.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    return g;
  };

  /** Ursprung in der Mitte unten. `u`, `v`: Mitte im Muster der Wand. */
  const netz = (nr: number, b: number, t: number, u: number, v: number) => {
    const stil = stilFuer(etappeFuer(nr));
    const h = HOEHE - SIMS;
    const ort: number[] = [];
    const uv: number[] = [];
    const normal: number[] = [];
    const seite = (ax: number, az: number, bx: number, bz: number, ua: number, ub: number, nx: number, nz: number) => {
      ort.push(ax, 0, az, bx, 0, bz, bx, h, bz, ax, 0, az, bx, h, bz, ax, h, az);
      uv.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
      for (let i = 0; i < 6; i++) normal.push(nx, 0, nz);
    };
    const [x, z] = [b / 2, t / 2];
    const [m, n] = [u + 1.5, v + 1.5];
    seite(-x, z, x, z, m - x, m + x, 0, 1);
    seite(x, -z, -x, -z, m + x, m - x, 0, -1);
    seite(x, z, x, -z, -(n + z), -(n - z), 1, 0);
    seite(-x, -z, -x, z, n - z, n + z, -1, 0);
    const w = new THREE.BufferGeometry();
    w.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
    w.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    faerben(w, stil.toene[nr % stil.toene.length]!);
    const sims = new THREE.BoxGeometry(b + 2 * RAND, SIMS, t + 2 * RAND).translate(0, HOEHE - SIMS / 2, 0).toNonIndexed();
    faerben(sims, stil.sims);
    // Das Dach etwas heller als der Sims: So sieht man die Fläche, auf die das nächste Stockwerk gehört.
    const boden = new THREE.BoxGeometry(b, 0.02, t).translate(0, HOEHE, 0).toNonIndexed();
    faerben(boden, stil.toene[(nr + 1) % stil.toene.length]!);
    const geo = mergeGeometries([w, mergeGeometries([sims, boden])!], true)!;
    for (const g of [w, sims, boden]) g.dispose();
    const mesh = new THREE.Mesh(geo, [wand(stil.name), simsStoff]);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };

  return {
    netz,
    /** Den nächsten Stil schon vorher zeichnen, damit der Etappenwechsel nicht hakt. */
    vorbereiten: (nr: number) => wand(stilFuer(etappeFuer(nr + ETAPPE_LAENGE / 2)).name),
    nachts: (n: number) => {
      nacht = n;
      for (const [k, m] of stoffe) m.emissiveIntensity = leucht(k as StilName);
    },
    aufraeumen: () => {
      for (const x of [...stoffe.values(), ...bilder, simsStoff]) x.dispose();
    },
  };
}
