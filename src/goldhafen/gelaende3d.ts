import * as THREE from 'three';
import { NUMMER, type Art as Stoff } from '../abenteuer/oberflaechen';
import { INSELN, KARTE, MEER, N, berg, feldAn, hoehe, nr, rausch, ufer } from './karte';
import { FELD } from './modelle3d';
import type { Epoche } from './waren';

/** Inseln, Meer und Straßen. */
const c = (h: string) => new THREE.Color(h);
const [SAND, SANDNASS, TIEF, GRAS, GRASHELL, GRASWARM, LEHM, FELS, FELSHELL, SCHNEE, WALD] = ['#e6d2a0', '#c4a873', '#2f6d74', '#7fa045', '#97b552', '#b3b25a', '#a9653e', '#8c8577', '#b1a994', '#e8e6de', '#4f5f2c'].map(c) as THREE.Color[];
const stufe = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function farbe(x: number, y: number, z: THREE.Color): THREE.Color {
  const s = ufer(x, y);
  z.copy(TIEF).lerp(SANDNASS!, stufe(-5, -0.4, s)).lerp(SAND!, stufe(-0.2, 0.5, s));
  const gras = stufe(0.95, 1.75, s + (rausch(x * 1.4, y * 1.4, 12) - 0.5) * 0.9);
  if (gras <= 0) return z;
  const g = GRAS!.clone().lerp(GRASHELL!, rausch(x * 0.22, y * 0.22, 13)).lerp(GRASWARM!, stufe(0.55, 0.85, rausch(x * 0.13 + 7, y * 0.13, 14)) * 0.7);
  for (const q of INSELN) for (const [a, b, r] of q.lehm) g.lerp(LEHM!, stufe(1.05, 0.72, Math.hypot(x - a, y - b) / (r * (0.75 + 0.4 * rausch(x, y, 3)))));
  // Waldboden: dunkler und erdiger, mit weichem Rand.
  let w = 0;
  for (const [a, b] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]] as const) if (feldAn(Math.floor(x + a), Math.floor(y + b)) === 'wald') w += 0.2;
  if (w) g.lerp(WALD!, w * (0.55 + 0.35 * rausch(x * 0.9, y * 0.9, 21)));
  const h = berg(x, y);
  if (h > 0) g.lerp(FELS!, stufe(0.05, 0.8, h)).lerp(FELSHELL!, stufe(2, 5, h) * 0.7).lerp(SCHNEE!, stufe(5, 6.6, h));
  return z.lerp(g, gras);
}
export function gelaendeBauen(): THREE.BufferGeometry {
  const [p, n, f, u, a]: number[][] = [[], [], [], [], []] as unknown as number[][];
  const T = new THREE.Color();
  const ecke = (x: number, y: number, art: Stoff) => {
    const e = 0.35;
    const v = new THREE.Vector3(hoehe(x - e, y) - hoehe(x + e, y), 2 * e * FELD, hoehe(x, y - e) - hoehe(x, y + e)).normalize();
    farbe(x, y, T);
    p!.push(x * FELD, hoehe(x, y), y * FELD); n!.push(v.x, v.y, v.z); f!.push(T.r, T.g, T.b); u!.push(x * FELD, y * FELD); a!.push(NUMMER[art]);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (KARTE.tiefe[nr(x, y)]! < -7) continue;
    const q = feldAn(x, y);
    const art: Stoff = q === 'berg' ? 'stein' : q === 'gras' || q === 'wald' ? 'gras' : 'sand';
    const t = q === 'berg' || q === 'strand' || Math.abs(KARTE.tiefe[nr(x, y)]! - 1.4) < 1.6 ? 2 : 1;
    for (let j = 0; j < t; j++) for (let i = 0; i < t; i++) {
      const [x0, y0, x1, y1] = [x + i / t, y + j / t, x + (i + 1) / t, y + (j + 1) / t];
      ecke(x0, y1, art); ecke(x1, y1, art); ecke(x1, y0, art); ecke(x0, y1, art); ecke(x1, y0, art); ecke(x0, y0, art);
    }
  }
  const g = new THREE.BufferGeometry();
  ([['position', p, 3], ['normal', n, 3], ['color', f, 3], ['aUv', u, 2], ['aArt', a, 1]] as const).forEach(([name, d, k]) => g.setAttribute(name, new THREE.Float32BufferAttribute(d!, k)));
  return g;
}

const BELAG: Record<Epoche, { hell: string; rand: string; art: Stoff; linie?: string }> = {
  [-2]: { hell: '#a88c5e', rand: '#93a05a', art: 'sand' }, [-1]: { hell: '#d9ceb2', rand: '#a89a78', art: 'platten' }, 0: { hell: '#c2b191', rand: '#8d7d62', art: 'pflaster' }, 1: { hell: '#cfc3a4', rand: '#a3937a', art: 'platten' }, 2: { hell: '#94897a', rand: '#c9bda2', art: 'pflaster' },
  3: { hell: '#5b5f61', rand: '#c3c3bb', art: 'asphalt', linie: '#eceae0' }, 4: { hell: '#e6ecea', rand: '#a9c7a0', art: 'platten', linie: '#5fe6e0' },
};
/** Straßen: je Feld eine Pflasterfläche, die an offenen Seiten etwas zurückspringt, dazu ein Randstein. */
export function strassenBauen(wege: ReadonlySet<number>, e: Epoche = 0): THREE.BufferGeometry {
  const [p, n, f, u, a]: number[][] = [[], [], [], [], []] as unknown as number[][];
  const q = BELAG[e];
  const [HELL, RAND] = [c(q.hell), c(q.rand)];
  const flaeche = (x0: number, z0: number, x1: number, z1: number, h: number, k: THREE.Color, art: Stoff = q.art) => {
    for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]] as const) { p!.push(x, hoch(x / FELD, z / FELD) + h, z); n!.push(0, 1, 0); f!.push(k.r, k.g, k.b); u!.push(x, z); a!.push(NUMMER[art]); }
  };
  /** Am Strand fällt der Boden zwischen den Ecken ungleich ab. Die Straße liegt dort wie ein Steg etwas höher, sonst taucht sie im Sand unter. */
  const hoch = (x: number, y: number) => { const q = hoehe(x, y); return q > -0.02 ? 0 : Math.max(-0.75, q) * 0.8 + 0.06; };
  for (const i of wege) {
    const [x, y] = [i % N, Math.floor(i / N)];
    const da = (dx: number, dy: number) => wege.has(nr(x + dx, y + dy));
    const [l, r, o, un] = [da(-1, 0), da(1, 0), da(0, -1), da(0, 1)];
    const [x0, x1, z0, z1] = [x * FELD, (x + 1) * FELD, y * FELD, (y + 1) * FELD];
    flaeche(x0 + (l ? 0 : 0.16), z0 + (o ? 0 : 0.16), x1 - (r ? 0 : 0.16), z1 - (un ? 0 : 0.16), 0.05, RAND, e === 4 || e === -2 ? 'gras' : e > 1 ? 'platten' : q.art);
    flaeche(x0 + (l ? 0 : 0.36), z0 + (o ? 0 : 0.36), x1 - (r ? 0 : 0.36), z1 - (un ? 0 : 0.36), 0.075, HELL);
    if (q.linie) {
      // Mittellinie nur auf geraden Stücken, an Kreuzungen hört sie auf wie in echt.
      const [mx, mz, art] = [(x0 + x1) / 2, (z0 + z1) / 2, e === 4 ? 'leuchte' : 'glatt'] as const;
      const quer = l && r && !o && !un; const laengs = o && un && !l && !r;
      const [lang, dick] = e === 4 ? [1.5, 0.05] : [0.75, 0.07];
      if (quer) flaeche(mx - lang, mz - dick, mx + lang, mz + dick, 0.09, c(q.linie), art);
      if (laengs) flaeche(mx - dick, mz - lang, mx + dick, mz + lang, 0.09, c(q.linie), art);
    }
  }
  const g = new THREE.BufferGeometry();
  ([['position', p, 3], ['normal', n, 3], ['color', f, 3], ['aUv', u, 2], ['aArt', a, 1]] as const).forEach(([name, d, k]) => g.setAttribute(name, new THREE.Float32BufferAttribute(d!, k)));
  return g;
}

/** Das Meer kennt über ein kleines Bild an jeder Stelle den Abstand zum Ufer: daher Türkis im Flachen und Schaum am Strand. */
export function meerBauen(uni: { uReihe: { value: THREE.Texture }; uZeit: { value: number }; uNacht: { value: number } }) {
  const K = N * 2;
  const d = new Uint8Array(K * K * 4);
  for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) d.set([Math.max(0, Math.min(255, 128 + ufer((x + 0.5) / 2, (y + 0.5) / 2) * 12)), 0, 0, 255], (y * K + x) * 4);
  const tiefe = new THREE.DataTexture(d, K, K);
  tiefe.magFilter = tiefe.minFilter = THREE.LinearFilter;
  tiefe.needsUpdate = true;
  const stoff = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...uni, uTiefe: { value: tiefe }, uSonne: { value: new THREE.Vector3(-0.5, 0.7, 0.3) }, uLicht: { value: new THREE.Color(1, 1, 1) }, uDunst: { value: new THREE.Color('#bcd9e0') } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uReihe; uniform sampler2D uTiefe; uniform float uZeit, uNacht; uniform vec3 uSonne, uLicht, uDunst; varying vec3 vW;
void main(){
  vec2 q = vW.xz; vec2 k = q / ${(N * FELD).toFixed(1)};
  float s = (k.x < 0. || k.y < 0. || k.x > 1. || k.y > 1.) ? -10. : (texture2D(uTiefe, k).r * 255. - 128.) / 12.;
  float weit = distance(cameraPosition, vW);
  vec2 n1 = texture(uReihe, vec3(q * .021 + uZeit * vec2(.008, .005), 11.)).gb - .502, n2 = texture(uReihe, vec3(q * .057 - uZeit * vec2(.007, .013), 11.)).gb - .502;
  vec3 n = normalize(vec3((n1.x + n2.x * .8) * 2.2, 1., (n1.y + n2.y * .8) * 2.2) * vec3(1. / (1. + weit * .006), 1., 1. / (1. + weit * .006)));
  vec3 flach = vec3(.12, .52, .50), mittel = vec3(.045, .30, .38), tiefb = vec3(.022, .135, .235);
  float t = clamp(-s / 7.5, 0., 1.);
  vec3 f = mix(flach, mittel, smoothstep(0., .42, t)); f = mix(f, tiefb, smoothstep(.3, 1., t));
  float fleck = texture(uReihe, vec3(q * .0042 + .3, 11.)).r; f *= .8 + fleck * .4;
  vec3 v = normalize(cameraPosition - vW);
  float rand = pow(1. - max(dot(n, v), 0.), 4.);
  f = mix(f, vec3(.55, .74, .84), .08 + rand * .55);
  float glanz = pow(max(dot(n, normalize(v + normalize(uSonne))), 0.), 180.);
  // Schaum: zwei Streifen, die langsam auf den Strand laufen, und ein fester Saum.
  float w1 = texture(uReihe, vec3(q * .05, 11.)).r - .5;
  float lauf = fract(-s * .55 + w1 * .9 - uZeit * .09);
  float schaum = smoothstep(.13, .0, abs(lauf - .5)) * smoothstep(-2.4, -.3, s) * smoothstep(.25, .55, texture(uReihe, vec3(q * .19 + uZeit * .01, 11.)).r + .12);
  schaum = max(schaum * .75, smoothstep(-.42, .05, s + w1 * .8 + sin(uZeit * .7 + q.x * .2) * .1) * .8);
  float deck = mix(.42, 1., smoothstep(.0, .38, t)); deck = max(deck, schaum) * smoothstep(.5, .15, s);
  vec3 farbe = mix(f, vec3(.93, .97, .96), schaum) * uLicht + glanz * uLicht * .9;
  farbe = mix(farbe, uDunst, smoothstep(170., 420., weit));
  gl_FragColor = vec4(farbe, deck);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const netz = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), stoff);
  netz.position.set((N * FELD) / 2, MEER, (N * FELD) / 2);
  netz.renderOrder = 1;
  return { netz, stoff, aufraeumen: () => { netz.geometry.dispose(); stoff.dispose(); tiefe.dispose(); } };
}
