import * as THREE from 'three';
import { rng } from '../core/rng';

/**
 * Die Blatttafel: sechzehn Kästchen mit Laub, Nadelzweigen, Wedeln, Ähren, Gras und Blumen, im Code gemalt. Aus kleinen Karten mit diesen Bildern besteht alles, was in
 * Goldhafen wächst. Eine Karte kostet zwei Dreiecke und zeigt dreißig Blätter.
 */
export type Zelle = 'laub' | 'birke' | 'bluete' | 'tanne' | 'kiefer' | 'palme' | 'weizen' | 'gras' | 'margerite' | 'mohn' | 'kornblume' | 'dotter' | 'lavendel' | 'rinde' | 'birkenrinde' | 'erde' | 'breit' | 'farn' | 'efeu' | 'schilf' | 'stoppel' | 'halme';
/** Spalte, Zeile, Breite, Höhe in Vierteln der Tafel. */
export const ZELLE: Record<Zelle, readonly [number, number, number, number]> = {
  laub: [0, 0, 1, 1], birke: [1, 0, 1, 1], bluete: [2, 0, 1, 1], tanne: [3, 0, 1, 1],
  kiefer: [0, 1, 1, 1], palme: [1, 1, 1, 1], weizen: [2, 1, 1, 1], gras: [3, 1, 1, 1],
  margerite: [0, 2, 0.5, 0.5], mohn: [0.5, 2, 0.5, 0.5], kornblume: [0, 2.5, 0.5, 0.5], dotter: [0.5, 2.5, 0.5, 0.5],
  lavendel: [1, 2, 1, 1], rinde: [2, 2, 0.5, 1], birkenrinde: [2.5, 2, 0.5, 1], erde: [3, 2, 1, 1],
  breit: [0, 3, 1, 1], farn: [1, 3, 1, 1], efeu: [2, 3, 1, 1], schilf: [3, 3, 0.5, 1], stoppel: [3.5, 3, 0.5, 0.5], halme: [3.5, 3.5, 0.5, 0.5],
};
type Stift = CanvasRenderingContext2D;
const KANTE = 512;

/** Ein Blatt mit Mittelrippe, Spitze in Richtung `w`. */
function blatt(c: Stift, x: number, y: number, l: number, b: number, w: number, f: string, rippe?: string) {
  c.save(); c.translate(x, y); c.rotate(w);
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.25, -b, l * 0.75, -b * 0.8, l, 0); c.bezierCurveTo(l * 0.75, b * 0.8, l * 0.25, b, 0, 0);
  c.fillStyle = f; c.fill();
  if (rippe) { c.strokeStyle = rippe; c.lineWidth = Math.max(1, b * 0.16); c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.9, 0); c.stroke(); }
  c.restore();
}
const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(0)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`;
const linie = (c: Stift, f: string, w: number, ...p: number[]) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0]!, p[1]!); if (p.length > 4) c.quadraticCurveTo(p[2]!, p[3]!, p[4]!, p[5]!); else c.lineTo(p[2]!, p[3]!); c.stroke(); };

/** Ein Zweigbüschel: hinten dunkle Blätter, vorn helle. Der Rand franst aus, sonst sähe man das Viereck. */
function bueschel(c: Stift, r: () => number, o: { h: [number, number]; s: number; l: [number, number]; lang: number; breit: number; zahl: number; bluete?: [string, number] }) {
  const M = KANTE / 2;
  for (let i = 0; i < 9; i++) { const w = (i / 9) * Math.PI * 2 + r(); linie(c, 'hsl(28 30% 24%)', 5, M, M, M + Math.cos(w) * 70, M + Math.sin(w) * 70 - 10, M + Math.cos(w) * 165, M + Math.sin(w) * 165); }
  for (let i = 0; i < o.zahl; i++) {
    const t = i / o.zahl;
    const w = i * 2.39996 + r() * 0.8;
    const d = Math.sqrt(r()) * (KANTE * 0.4) * (0.72 + 0.28 * Math.sin(w * 3 + 1));
    const [x, y] = [M + Math.cos(w) * d, M + Math.sin(w) * d];
    const l = o.lang * (0.7 + r() * 0.6);
    const hell = o.l[0] + (o.l[1] - o.l[0]) * (t * 0.75 + r() * 0.25);
    blatt(c, x, y, l, l * o.breit, w + (r() - 0.5) * 2, hsl(o.h[0] + (o.h[1] - o.h[0]) * r(), o.s * (0.8 + r() * 0.35), hell), hsl(o.h[1], o.s * 0.7, hell + 9));
    if (o.bluete && t > 0.35 && r() < o.bluete[1]) for (let k = 0; k < 5; k++) blatt(c, x, y, 17, 8, k * 1.257 + w, o.bluete[0].replace('L', (80 + r() * 13).toFixed(0)));
  }
}
function halme(c: Stift, r: () => number, B: number, H: number, zahl: number, tu: (x: number, y: number, w: number, i: number) => void, f: (i: number) => string, dick = 4) {
  for (let i = 0; i < zahl; i++) {
    const x0 = B * (0.16 + 0.68 * ((i + r()) / zahl)); const h = H * (0.62 + r() * 0.3); const n = (r() - 0.5) * B * 0.34 + (x0 - B / 2) * 0.3;
    linie(c, f(i), dick, x0, H, x0 + n * 0.2, H - h * 0.6, x0 + n, H - h);
    tu(x0 + n, H - h, Math.atan2(-h * 0.4, n * 0.8), i);
  }
}

const MALEN: Record<Zelle, (c: Stift, r: () => number, B: number, H: number) => void> = {
  laub: (c, r) => bueschel(c, r, { h: [72, 106], s: 38, l: [19, 48], lang: 62, breit: 0.27, zahl: 170 }),
  birke: (c, r) => bueschel(c, r, { h: [66, 92], s: 42, l: [27, 55], lang: 38, breit: 0.36, zahl: 240 }),
  bluete: (c, r) => bueschel(c, r, { h: [88, 108], s: 32, l: [30, 48], lang: 36, breit: 0.32, zahl: 230, bluete: ['hsl(342 74% L%)', 1] }),
  efeu: (c, r) => bueschel(c, r, { h: [100, 128], s: 40, l: [15, 36], lang: 52, breit: 0.5, zahl: 190 }),
  breit: (c, r) => bueschel(c, r, { h: [92, 124], s: 46, l: [18, 42], lang: 118, breit: 0.24, zahl: 62 }),
  tanne: (c, r) => {
    // Ein Zweig, vom Stamm (links) zur Spitze (rechts), mit Seitenzweigen voller Nadeln.
    const nadeln = (x0: number, y0: number, x1: number, y1: number, l: number, hell: number) => { const n = Math.hypot(x1 - x0, y1 - y0) / 4.2; const w = Math.atan2(y1 - y0, x1 - x0); linie(c, 'hsl(26 32% 22%)', 5, x0, y0, x1, y1); for (let i = 0; i < n; i++) { const t = i / n; const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; for (const s of [-1, 1]) { const q = w + s * (0.75 + r() * 0.45); const m = l * (0.75 + r() * 0.4) * (1.05 - t * 0.35); linie(c, hsl(104 + r() * 30, 30 + r() * 12, hell + r() * 13 + t * 7), 3.4, x, y, x + Math.cos(q) * m, y + Math.sin(q) * m); } } };
    const M = KANTE / 2;
    for (const hell of [13, 22]) for (let i = 0; i < 11; i++) { const t = 0.04 + i * 0.082; const l = 200 * (1 - t * 0.78) * (0.85 + r() * 0.25); for (const s of [-1, 1]) { const x = 14 + t * 470; nadeln(x, M, x + l * 0.62, M + s * l * (hell > 20 ? 0.86 : 1), 26, hell); } }
    nadeln(6, M, 500, M, 30, 24);
  },
  kiefer: (c, r) => { const M = KANTE / 2; for (let k = 0; k < 26; k++) { const w0 = k * 2.4; const d = Math.sqrt(k / 26) * 165; const [x, y] = [M + Math.cos(w0) * d, M + Math.sin(w0) * d]; for (let i = 0; i < 46; i++) { const w = r() * 6.283; const l = 46 + r() * 34; linie(c, hsl(92 + r() * 34, 28 + r() * 14, 14 + (k / 26) * 14 + r() * 16), 3, x, y, x + Math.cos(w) * l, y + Math.sin(w) * l); } } },
  palme: (c, r) => { const M = KANTE / 2; for (let i = 0; i < 62; i++) { const t = i / 62; const x = 10 + t * 470; const l = 175 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.14) * Math.PI), 0.55) + 26; for (const s of [-1, 1]) blatt(c, x, M, l * (0.9 + r() * 0.2), 8.5, s * (1.05 - t * 0.62) + (r() - 0.5) * 0.1, hsl(84 + r() * 26, 44, 24 + r() * 17), 'hsl(80 44% 46%)'); } linie(c, 'hsl(62 42% 42%)', 9, 4, M, 480, M); },
  farn: (c, r) => { const M = KANTE / 2; for (let i = 0; i < 34; i++) { const t = i / 34; const l = 170 * (1 - t) + 16; for (const s of [-1, 1]) { const w = s * 1.12; const x = 12 + t * 480; for (let k = 0; k < l / 13; k++) { const q = (k * 13) / l; blatt(c, x + Math.cos(w) * k * 13, M + Math.sin(w) * k * 13, 30 * (1 - q * 0.6), 7, w + (k % 2 ? 0.9 : -0.9), hsl(92 + r() * 20, 42, 24 + r() * 18)); } } } linie(c, 'hsl(70 30% 34%)', 6, 4, M, 500, M); },
  weizen: (c, r, B, H) => {
    halme(c, r, B, H, 26, () => {}, () => hsl(46 + r() * 10, 48, 36 + r() * 14), 5);
    for (let i = 0; i < 9; i++) blatt(c, B * (0.2 + r() * 0.6), H * (0.55 + r() * 0.3), 150, 7, -1.1 - r() * 0.9, hsl(54 + r() * 14, 42, 40 + r() * 12));
    halme(c, r, B, H * 1.02, 20, (x, y, w) => {
      // Die Ähre: zwei Reihen Körner und lange Grannen.
      for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const d = k * 9.5; const [gx, gy] = [x + Math.cos(w) * d, y + Math.sin(w) * d]; linie(c, hsl(45, 60, 66), 1.7, gx, gy, gx + Math.cos(w + s * 0.22) * 58, gy + Math.sin(w + s * 0.22) * 58); blatt(c, gx, gy, 21, 7.5, w + s * 0.55, hsl(39 + r() * 7, 66, 46 + r() * 20), hsl(43, 70, 76)); }
    }, () => hsl(45 + r() * 6, 54, 48 + r() * 12), 4.5);
  },
  gras: (c, r, B, H) => { for (let i = 0; i < 74; i++) { const x = B * (0.12 + r() * 0.76); const h = H * (0.4 + r() * 0.55) * (1 - Math.abs(x / B - 0.5) * 0.7); const n = (x - B / 2) * (0.5 + r() * 0.5) + (r() - 0.5) * 110; const b = 6 + r() * 6; const hell = 22 + (i / 74) * 20 + r() * 8; const g = c.createLinearGradient(0, H, 0, H - h); g.addColorStop(0, hsl(88, 42, hell * 0.5)); g.addColorStop(1, hsl(76 + r() * 24, 50, hell + 9)); c.fillStyle = g; c.beginPath(); c.moveTo(x - b, H); c.quadraticCurveTo(x - b * 0.6 + n * 0.25, H - h * 0.6, x + n, H - h); c.quadraticCurveTo(x + b * 0.8 + n * 0.3, H - h * 0.55, x + b, H); c.fill(); } },
  margerite: (c, r, B, H) => blume(c, r, B, H, (x, y) => { for (let k = 0; k < 11; k++) blatt(c, x, y, 27, 6, k * 0.571, hsl(48, 30, 92 + r() * 6)); punkt(c, x, y, 9, '#f0b92e'); }),
  mohn: (c, r, B, H) => blume(c, r, B, H, (x, y) => { for (let k = 0; k < 5; k++) blatt(c, x, y, 31, 17, k * 1.257 + r(), hsl(6 + r() * 8, 80, 44 + r() * 14)); punkt(c, x, y, 6, '#2a1c1c'); }),
  kornblume: (c, r, B, H) => blume(c, r, B, H, (x, y) => { for (let k = 0; k < 13; k++) blatt(c, x, y, 24, 5, k * 0.483, hsl(222 + r() * 16, 66, 52 + r() * 18)); punkt(c, x, y, 6, '#5a3f96'); }),
  dotter: (c, r, B, H) => blume(c, r, B, H, (x, y) => { for (let k = 0; k < 6; k++) blatt(c, x, y, 21, 10, k * 1.047, hsl(47 + r() * 5, 92, 54 + r() * 10)); punkt(c, x, y, 5, '#c98a1c'); }),
  lavendel: (c, r, B, H) => halme(c, r, B, H, 26, (x, y, w) => { for (let k = 0; k < 13; k++) for (const s of [-1, 0, 1]) blatt(c, x - Math.cos(w) * k * 11, y - Math.sin(w) * k * 11, 17, 7, w + s * 1.1, hsl(258 + r() * 22, 46, 46 + r() * 24)); }, () => hsl(88 + r() * 14, 26, 38 + r() * 10), 4),
  schilf: (c, r, B, H) => { for (let i = 0; i < 16; i++) blatt(c, B * (0.3 + r() * 0.4), H, H * (0.55 + r() * 0.4), 8, -Math.PI / 2 + (r() - 0.5) * 0.62, hsl(74 + r() * 18, 36, 28 + r() * 18)); for (let i = 0; i < 4; i++) { const [x, y] = [B * (0.28 + i * 0.15), H * (0.12 + r() * 0.16)]; linie(c, 'hsl(66 30% 40%)', 5, B * 0.5, H, x, y); linie(c, 'hsl(24 46% 26%)', 17, x, y + 12, x + (x - B / 2) * -0.06, y + 74); } },
  stoppel: (c, r, B, H) => { for (let i = 0; i < 34; i++) { const x = B * (0.06 + r() * 0.88); linie(c, hsl(43 + r() * 9, 46, 46 + r() * 20), 7, x, H, x + (r() - 0.5) * 26, H * (0.3 + r() * 0.4)); } },
  halme: (c, r, B, H) => halme(c, r, B, H, 24, () => {}, () => hsl(84 + r() * 18, 46, 28 + r() * 20), 7),
  rinde: (c, r, B, H) => { c.fillStyle = 'hsl(30 18% 30%)'; c.fillRect(0, 0, B, H); for (let i = 0; i < 150; i++) { const x = r() * B; const y = r() * H; linie(c, hsl(28 + r() * 14, 15, 16 + r() * 34), 3 + r() * 8, x, y, x + (r() - 0.5) * 16, y + 40, x + (r() - 0.5) * 10, y + 50 + r() * 90); } },
  birkenrinde: (c, r, B, H) => { c.fillStyle = 'hsl(42 18% 84%)'; c.fillRect(0, 0, B, H); for (let i = 0; i < 90; i++) { const [x, y] = [r() * B, r() * H]; linie(c, hsl(30, 10, i % 4 ? 62 + r() * 18 : 18), 3 + r() * (i % 4 ? 4 : 10), x, y, x + 14 + r() * 50, y + (r() - 0.5) * 5); } },
  erde: (c, r, B, H) => { c.fillStyle = 'hsl(28 38% 26%)'; c.fillRect(0, 0, B, H); for (let i = 0; i < 1500; i++) { c.fillStyle = hsl(24 + r() * 12, 34, 15 + r() * 24); c.beginPath(); c.arc(r() * B, r() * H, 3 + r() * 9, 0, 7); c.fill(); } for (let i = 0; i < 90; i++) { const [x, y, w] = [r() * B, r() * H, r() * 3]; linie(c, 'hsl(44 40% 50%)', 2.5, x, y, x + Math.cos(w) * 22, y + Math.sin(w) * 22); } },
};
const punkt = (c: Stift, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
function blume(c: Stift, r: () => number, B: number, H: number, kopf: (x: number, y: number) => void) {
  for (let i = 0; i < 16; i++) blatt(c, B * (0.3 + r() * 0.4), H, H * (0.2 + r() * 0.26), 7, -Math.PI / 2 + (r() - 0.5) * 1.5, hsl(92 + r() * 16, 40, 24 + r() * 16));
  for (let i = 0; i < 6; i++) { const [x, y] = [B * (0.17 + ((i * 0.37) % 1) * 0.66), H * (0.16 + ((i * 0.61) % 1) * 0.42)]; linie(c, 'hsl(96 36% 30%)', 5, B * 0.5 + (x - B / 2) * 0.3, H, x, H * 0.7, x, y); kopf(x, y); }
}

/** Malt die Tafel. Durchsichtige Punkte bekommen die mittlere Farbe ihres Kästchens, sonst hätte jedes Blatt von Weitem einen schwarzen Rand. */
export function blatttafel(): THREE.DataTexture {
  const G = KANTE * 4;
  const daten = new Uint8Array(G * G * 4);
  const leinwand = document.createElement('canvas');
  for (const [name, [sx, sy, sb, sh]] of Object.entries(ZELLE) as [Zelle, readonly [number, number, number, number]][]) {
    const [B, H] = [sb * KANTE, sh * KANTE];
    leinwand.width = B; leinwand.height = H;
    const c = leinwand.getContext('2d', { willReadFrequently: true })!;
    c.lineJoin = 'round';
    MALEN[name](c, rng(`blatt-${name}`).zahl, B, H);
    const q = c.getImageData(0, 0, B, H).data;
    let [r, g, b, n] = [0, 0, 0, 0];
    for (let i = 0; i < q.length; i += 16) if (q[i + 3]! > 200) { r += q[i]!; g += q[i + 1]!; b += q[i + 2]!; n++; }
    [r, g, b] = [r / n, g / n, b / n];
    const [x0, y0] = [sx * KANTE, sy * KANTE];
    // Unten darf ein Halm den Rand berühren, an den übrigen Seiten bleibt ein Saum frei: Sonst färbt das Nachbarkästchen ab.
    for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
      const [i, z] = [(y * B + x) * 4, ((y0 + y) * G + x0 + x) * 4];
      const a = q[i + 3]!;
      const k = a / 255;
      daten[z] = q[i]! * k + r * (1 - k); daten[z + 1] = q[i + 1]! * k + g * (1 - k); daten[z + 2] = q[i + 2]! * k + b * (1 - k); daten[z + 3] = a;
    }
  }
  const t = new THREE.DataTexture(daten, G, G);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** Der Werkstoff dazu: beidseitig, die Normale zeigt immer aus der Krone heraus, dazu scheint etwas Licht durch die Blätter. */
export function blattstoff(uni: Record<string, { value: unknown }>): THREE.MeshLambertMaterial {
  const s = new THREE.MeshLambertMaterial({ map: blatttafel(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.36, alphaToCoverage: true });
  s.onBeforeCompile = (p) => {
    p.uniforms['uZeit'] = uni['uZeit']!; p.uniforms['uWolken'] = uni['uWolken']!; p.uniforms['uReihe'] = uni['uReihe']!;
    p.vertexShader = p.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uZeit; varying vec3 vOrt; varying float vHoch;')
      .replace('#include <project_vertex>', `vec4 ort = vec4(transformed, 1.);
#ifdef USE_INSTANCING
ort = instanceMatrix * ort;
#endif
ort = modelMatrix * ort;
float hoch = max(0., transformed.y);
float boe = sin(uZeit * .55 + ort.x * .045 + ort.z * .06) * .5 + .5;
float w1 = sin(uZeit * 1.6 + ort.x * .5 + ort.z * .37), w2 = sin(uZeit * 4.3 + ort.x * 2.1 + ort.y * 1.7 + ort.z * 1.9);
float stark = min(1., hoch * .42) * (.35 + boe);
ort.x += (w1 * .075 + w2 * .02) * stark; ort.z += (w1 * .04 - w2 * .022) * stark; ort.y += w2 * .014 * stark;
vOrt = ort.xyz; vHoch = hoch;
vec4 mvPosition = viewMatrix * ort; gl_Position = projectionMatrix * mvPosition;`);
    p.fragmentShader = p.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uReihe; uniform float uZeit, uWolken; varying vec3 vOrt; varying float vHoch;')
      .replace('#include <map_fragment>', `vec4 bild = texture2D(map, vMapUv);
// Kleine Bilder der Tafel sind dünner als das große. Ohne Ausgleich würden Bäume in der Ferne kahl.
vec2 gx = dFdx(vMapUv) * ${(KANTE * 4).toFixed(1)}, gy = dFdy(vMapUv) * ${(KANTE * 4).toFixed(1)};
bild.a *= 1. + max(0., .5 * log2(max(dot(gx, gx), dot(gy, gy)))) * .27;
diffuseColor *= bild;
if (uWolken > 0.) diffuseColor.rgb *= 1. - uWolken * smoothstep(.5, .6, texture(uReihe, vec3(vOrt.xz * .0021 + uZeit * vec2(.0016, .0007), 11.)).r);`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      // Gegen das Licht leuchten Blätter gelbgrün.
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
outgoingLight += diffuseColor.rgb * vec3(1.05, 1.1, .5) * directionalLights[0].color * .09 * pow(max(0., .5 - .5 * dot(normal, directionalLights[0].direction)), 1.5) * smoothstep(0., .4, vHoch);
#endif
#include <opaque_fragment>`);
  };
  return s;
}
