import * as THREE from 'three';

/**
 * Die Oberflächen von Florianville: Putz, Ziegel, Dachpfannen, Pflaster, Gras, Stoff …
 *
 * **Ein Werkstoff für die ganze Stadt.** Alle Muster liegen übereinander in einer Texturreihe, und jeder Eckpunkt trägt
 * die Nummer seines Musters. So lassen sich Hauswand, Dach und Fensterbank zu einem einzigen Körper verschmelzen, und
 * trotzdem hat jede Fläche ihre eigene Struktur. Die Farbe kommt aus dem Eckpunkt, das Muster liefert nur Helligkeit
 * und Relief.
 *
 * Matt, mit Absicht: Nur Lack und Glas bekommen einen Hauch Himmel an der Kante. Alles ist im Code gerechnet, keine
 * Bilddateien.
 */

export const ARTEN = ['glatt', 'putz', 'ziegel', 'dach', 'schiefer', 'holz', 'asphalt', 'platten', 'pflaster', 'gras', 'laub', 'stein', 'stoff', 'rinde', 'glas', 'fensterlicht', 'lack', 'leuchte', 'sand', 'fell'] as const;
export type Art = (typeof ARTEN)[number];
export const NUMMER = Object.fromEntries(ARTEN.map((a, i) => [a, i])) as Record<Art, number>;
/** Wie viele Meter eine Kachel des Musters misst. */
const KACHEL: Record<Art, number> = { glatt: 3, putz: 2.2, ziegel: 1.8, dach: 2, schiefer: 2, holz: 1.6, asphalt: 2.6, platten: 2, pflaster: 1.6, gras: 2.4, laub: 1.05, stein: 2.4, stoff: 0.13, rinde: 0.9, glas: 3, fensterlicht: 3, lack: 3, leuchte: 3, sand: 2.4, fell: 0.42 };
const N = 256;

/** Kachelbares Wertrauschen aus fester Saat. `p` = Zellen je Kachel. */
function rauschen(saat: number) {
  const tafel = new Float32Array(4096);
  let s = saat * 7919 + 17;
  for (let i = 0; i < 4096; i++) {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    tafel[i] = s / 0x7fffffff;
  }
  const w = (i: number, j: number, p: number) => tafel[(((i % p) + p) % p) * 73 + (((j % p) + p) % p) * 151 + p * 11 & 4095]!;
  const eins = (u: number, v: number, p: number) => {
    const [x, y] = [u * p, v * p];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    let [a, b] = [x - i, y - j];
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    return (w(i, j, p) * (1 - a) + w(i + 1, j, p) * a) * (1 - b) + (w(i, j + 1, p) * (1 - a) + w(i + 1, j + 1, p) * a) * b;
  };
  /** Gestreckt: `p` Zellen quer, `l` Zellen längs. */
  const lang = (u: number, v: number, p: number, l: number) => {
    const [x, y] = [u * p, v * l];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    let [a, b] = [x - i, y - j];
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const z = (m: number, n: number) => tafel[((((m % p) + p) % p) * 73 + (((n % l) + l) % l) * 151 + p * 11) & 4095]!;
    return (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b;
  };
  /** Mehrere Größen übereinander, Ergebnis um 0. */
  const viel = (u: number, v: number, p: number, n = 4) => {
    let [summe, g, ges] = [0, 1, 0];
    for (let k = 0; k < n; k++) {
      summe += (eins(u, v, p << k) - 0.5) * g;
      ges += g;
      g *= 0.55;
    }
    return summe / ges;
  };
  return { eins, viel, lang, w };
}
const stufe = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Je Muster: [Höhe, Helligkeit um 1]. Die Höhe wird zum Relief. */
type Muster = (u: number, v: number) => readonly [number, number];
function muster(): Record<Art, Muster> {
  const r = rauschen(3);
  const q = rauschen(11);
  const eben: Muster = (u, v) => [0, 1 + r.viel(u, v, 6) * 0.05];
  const steine = (reihen: number, spalten: number, fuge: number, versatz: number, streu: number, rund: number): Muster => (u, v) => {
    const y = v * reihen;
    const j = Math.floor(y);
    const x = u * spalten + (j % 2) * versatz;
    const i = Math.floor(x);
    const rand = Math.min(x - i, 1 - (x - i)) / spalten;
    const randY = Math.min(y - j, 1 - (y - j)) / reihen;
    // Runde Ecken: Abstand zum Rand über beide Achsen zusammen.
    const e = Math.min(1, Math.min(rand, randY) / fuge) - (rund > 0 ? Math.max(0, 1 - Math.hypot(Math.min(rand, rund), Math.min(randY, rund)) / (rund * 0.9)) : 0);
    const stein = stufe(0.15, 0.85, e + q.viel(u, v, 24, 2) * 0.35);
    const ton = 1 + (r.w(i, j, spalten * reihen > 200 ? 31 : 29) - 0.5) * streu;
    return [stein * 0.8 + q.viel(u, v, 32, 3) * 0.35, stein * ton * (1 + q.viel(u, v, 20) * 0.16) + (1 - stein) * 0.78];
  };
  const ziegel = steine(12, 5, 0.012, 0.5, 0.26, 0);
  const pflaster = steine(10, 10, 0.022, 0.5, 0.3, 0.032);
  const platten = steine(4, 4, 0.01, 0, 0.12, 0);
  return {
    glatt: eben, glas: eben, fensterlicht: eben, leuchte: eben,
    lack: () => [0, 1],
    putz: (u, v) => {
      const h = r.viel(u, v, 40, 3) + q.viel(u, v, 9, 2) * 0.5;
      return [h * 0.62, 1 + r.viel(u, v, 5, 5) * 0.16 + h * 0.06];
    },
    ziegel: (u, v) => ziegel(u, v),
    dach: (u, v) => {
      // Pfannen: Wölbung quer, jede Reihe liegt mit einer Kante auf der nächsten.
      const y = v * 7;
      const j = Math.floor(y);
      const x = u * 8;
      const i = Math.floor(x);
      const wolbung = Math.sin((x - i) * Math.PI);
      const ab = y - j;
      const kante = stufe(0, 0.13, ab);
      const ton = 1 + (r.w(i, j, 29) - 0.5) * 0.24;
      return [wolbung * 1.5 + (1 - ab) * 1.6 * kante, ton * (0.72 + 0.28 * kante) * (0.84 + wolbung * 0.18) * (1 + q.viel(u, v, 16) * 0.2)];
    },
    schiefer: (u, v) => {
      const y = v * 9;
      const j = Math.floor(y);
      const x = u * 8 + (j % 2) * 0.5;
      const i = Math.floor(x);
      const ab = y - j;
      const spalt = stufe(0, 0.07, Math.min(x - i, 1 - (x - i)));
      const kante = stufe(0, 0.1, ab);
      return [(1 - ab) * kante * 1.1 + spalt * 0.5 + q.viel(u, v, 30, 2) * 0.4, (1 + (r.w(i, j, 29) - 0.5) * 0.3) * (0.74 + 0.26 * kante * spalt) * (1 + q.viel(u, v, 18) * 0.16)];
    },
    holz: (u, v) => {
      // Bretter stehen senkrecht (u quer), die Maserung läuft mit.
      const x = u * 8;
      const i = Math.floor(x);
      const spalt = stufe(0, 0.08, Math.min(x - i, 1 - (x - i)));
      const zelle = r.w(i, 3, 29);
      const maser = Math.sin((u * 60 + q.viel(u * 1, v, 4, 3) * 26 + zelle * 9) * 2.2);
      return [spalt * 0.9 + maser * 0.12, (1 + (zelle - 0.5) * 0.24) * (0.62 + 0.38 * spalt) * (1 + maser * 0.045 + q.viel(u, v, 12) * 0.14)];
    },
    asphalt: (u, v) => {
      const korn = r.eins(u, v, 128);
      const grob = q.eins(u, v, 64);
      return [korn * 0.3 + grob * 0.16, 0.98 + (korn - 0.5) * 0.26 + (korn > 0.86 ? 0.2 : 0) + q.viel(u, v, 4, 4) * 0.22];
    },
    platten: (u, v) => platten(u, v),
    pflaster: (u, v) => pflaster(u, v),
    gras: (u, v) => {
      // Halme: dünne, leicht geneigte Striche in zwei Lagen.
      const a = r.eins((u + v * 0.25) % 1, v, 128) * r.eins(u, v, 32);
      const b = q.eins(u, (v + u * 0.25) % 1, 100);
      const h = Math.max(a * 1.3, b * 0.7);
      return [h * 1.2, 0.78 + h * 0.42 + q.viel(u, v, 4, 4) * 0.34];
    },
    laub: (u, v) => {
      // Blätter als überlappende Schuppen.
      let hoch = 0;
      let ton = 0.8;
      for (let k = 0; k < 2; k++) {
        const p = 9 + k * 4;
        const x = u * p;
        const y = v * p;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const i = Math.floor(x) + a;
          const j = Math.floor(y) + b;
          const z1 = r.w(i, j, p);
          const z2 = q.w(i, j, p);
          const w = z1 * 6.28;
          const dx = x - i - 0.5 - (z1 - 0.5) * 0.8;
          const dy = y - j - 0.5 - (z2 - 0.5) * 0.8;
          const la = dx * Math.cos(w) + dy * Math.sin(w);
          const qu = -dx * Math.sin(w) + dy * Math.cos(w);
          const d = 1 - Math.hypot(la / 0.72, qu / 0.36);
          if (d > 0) {
            const h = 0.4 + z2 * 0.6 + Math.min(0.25, d);
            if (h > hoch) {
              hoch = h;
              ton = 0.78 + z2 * 0.36 + (Math.abs(qu) < 0.03 ? 0.1 : 0);
            }
          }
        }
      }
      return [hoch * 1.5, hoch > 0 ? ton : 0.55];
    },
    stein: (u, v) => {
      const h = r.viel(u, v, 7, 6);
      return [h * 3, 1 + h * 0.34 + (q.eins(u, v, 96) - 0.5) * 0.16];
    },
    stoff: (u, v) => {
      // Gewebe: über und unter, dazu ein Hauch Unregelmäßigkeit.
      const x = Math.sin(u * Math.PI * 2 * 16);
      const y = Math.sin(v * Math.PI * 2 * 16);
      const f = x * y > 0 ? Math.abs(x) : Math.abs(y);
      return [f * 0.32, 0.93 + f * 0.09 + r.viel(u, v, 8) * 0.1];
    },
    rinde: (u, v) => {
      const h = 1 - Math.abs(r.viel(u, v * 0.999, 6, 5) * 3 + Math.sin(u * 6.283 * 7 + q.viel(u, v, 3, 3) * 7) * 0.5);
      return [h * 1.4, 0.82 + h * 0.2 + q.viel(u, v, 16) * 0.2];
    },
    fell: (u, v) => {
      // Feine Haare in Büscheln: quer dicht, längs gestreckt. Keine Wirbel, die sahen aus wie Holz.
      const x = u + Math.sin(v * 6.283) * 0.012;
      const h = r.lang(x, v, 90, 5) * 0.5 + q.lang(x, v, 44, 3) * 0.6 + r.lang(x, v, 14, 2) * 0.5;
      return [h * 0.75, 0.66 + h * 0.42];
    },
    sand: (u, v) => {
      const k = r.eins(u, v, 128);
      return [k * 0.4 + r.viel(u, v, 10, 4) * 1.2, 1 + (k - 0.5) * 0.2 + r.viel(u, v, 5, 4) * 0.2 + (q.eins(u, v, 80) > 0.9 ? -0.16 : 0)];
    },
  };
}

/** Rechnet die Texturreihe: Helligkeit, Relief in x und y. */
function reiheBauen(): THREE.DataArrayTexture {
  const daten = new Uint8Array(N * N * 4 * ARTEN.length);
  const m = muster();
  const hoehe = new Float32Array(N * N);
  ARTEN.forEach((art, nr) => {
    const ab = nr * N * N * 4;
    const f = m[art];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const [h, t] = f(i / N, j / N);
      hoehe[j * N + i] = h;
      daten[ab + (j * N + i) * 4] = Math.max(0, Math.min(255, t * 128));
      daten[ab + (j * N + i) * 4 + 3] = 255;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = hoehe[j * N + ((i + 1) % N)]! - hoehe[j * N + ((i + N - 1) % N)]!;
      const dy = hoehe[((j + 1) % N) * N + i]! - hoehe[((j + N - 1) % N) * N + i]!;
      daten[ab + (j * N + i) * 4 + 1] = Math.max(0, Math.min(255, 128 - dx * 110));
      daten[ab + (j * N + i) * 4 + 2] = Math.max(0, Math.min(255, 128 - dy * 110));
    }
  });
  const t = new THREE.DataArrayTexture(daten, N, N, ARTEN.length);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export type Werkstoffe = ReturnType<typeof werkstoffeBauen>;

export function werkstoffeBauen() {
  const reihe = reiheBauen();
  /** Gemeinsam für alle Werkstoffe: Nacht, Himmelsfarbe, wo der Held im Bild steht. */
  const uni = {
    uReihe: { value: reihe },
    uKachel: { value: ARTEN.map((a) => 1 / KACHEL[a]) },
    uNacht: { value: 0 },
    uHimmel: { value: new THREE.Color('#d6ebf2') },
    /** Bildpunkt des Helden, seine Tiefe, Radius des Gucklochs. */
    uHeld: { value: new THREE.Vector4(0, 0, 1e6, 0) },
    uBoden: { value: null as THREE.Texture | null },
    uZeit: { value: 0 },
    /** Wolkenschatten, die übers Land ziehen. 0 = keine. */
    uWolken: { value: 0 },
    /** 1 = lange Glasfronten zerfallen nachts in einzelne Zimmer, und nicht in jedem brennt Licht. */
    uZimmer: { value: 0 },
    /** Wie nass die Stadt ist und wie stark es gerade regnet. */
    uNass: { value: 0 },
    uRegen: { value: 0 },
  };
  /**
   * `loch`: Steht etwas zwischen Kamera und Held, wird es dort durchlässig gerastert. Vorher rückte die Kamera
   * davor auf und klebte einem hinter jedem Haus im Nacken.
   * `wind`: Laub und Gras wiegen sich ein wenig.
   */
  const bauen = (o: { loch?: boolean; wind?: number; beidseitig?: boolean } = {}) => {
    const s = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.beidseitig ? THREE.DoubleSide : THREE.FrontSide });
    // Körper ohne Rückseite werfen mit der Vorderseite Schatten (siehe `bauer.ts`).
    s.shadowSide = THREE.FrontSide;
    s.onBeforeCompile = (p) => {
      Object.assign(p.uniforms, uni);
      p.vertexShader = p.vertexShader
        .replace('#include <common>', `#include <common>
attribute float aArt; attribute vec2 aUv; flat varying float vArt; varying vec2 vMuster; varying vec3 vWelt; varying vec3 vWeltN; uniform float uZeit;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vArt = aArt; vMuster = aUv;`)
        .replace('#include <project_vertex>', `vec4 weltP = vec4(transformed, 1.); vec3 weltN = objectNormal;
#ifdef USE_INSTANCING
weltP = instanceMatrix * weltP; weltN = mat3(instanceMatrix) * weltN;
#endif
weltP = modelMatrix * weltP; vWeltN = normalize(mat3(modelMatrix) * weltN);
${o.wind ? `float wehen = sin(uZeit * 1.3 + weltP.x * .6 + weltP.z * .4) * ${o.wind.toFixed(3)} * smoothstep(.0, 2.2, transformed.y); weltP.x += wehen; weltP.z += wehen * .5;` : ''}
vWelt = weltP.xyz;
vec4 mvPosition = viewMatrix * weltP; gl_Position = projectionMatrix * mvPosition;`);
      p.fragmentShader = p.fragmentShader
        .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
flat varying float vArt; varying vec2 vMuster; varying vec3 vWelt; varying vec3 vWeltN;
uniform sampler2DArray uReihe; uniform float uKachel[${ARTEN.length}]; uniform float uNacht; uniform vec3 uHimmel; uniform vec4 uHeld; uniform sampler2D uBoden; uniform float uNass, uRegen;
uniform float uZeit, uWolken, uZimmer;
float raster(vec2 p){ vec2 q = floor(mod(p, 4.)); float a = mod(q.x * 2. + q.y * 3., 4.); return (a * 4. + mod(q.x + q.y * 2., 4.) + .5) / 16.; }`)
        .replace('#include <map_fragment>', `
int art = int(vArt + .5);
${o.loch ? `if (vWelt.y > 1.25 && vViewPosition.z < uHeld.z - 1.1) {
  float weit = distance(gl_FragCoord.xy, uHeld.xy) / max(1., uHeld.w);
  if (raster(gl_FragCoord.xy) > smoothstep(.45, 1., weit)) discard; }` : ''}
vec4 mu = texture(uReihe, vec3(vMuster * uKachel[art], vArt));
float ton = mu.r * 2.;
// Dieselbe Reihe noch einmal ganz groß: Ohne diese Flecken sähe man, dass sich das Muster wiederholt.
ton *= .84 + .32 * texture(uReihe, vec3(vMuster * .043, 11.)).r;
// Aus der Nähe kommt eine zweite, feinere Körnung dazu, sonst wird jede Fläche beim Herangehen weich.
float nahe = smoothstep(11., 3., vViewPosition.z);
vec4 mi = texture(uReihe, vec3(vMuster * 1.9, 11.));
bool koernig = art != 0 && art != 12 && art < 14 || art == 18;
if (koernig) ton *= mix(1., .72 + .56 * mi.r, nahe * .75);
// Wind und Wetter: Laufspuren an Wänden, Moos am Sockel und auf alten Dächern.
if (abs(vWeltN.y) < .3 && (art == 1 || art == 2 || art == 5 || art == 11) && vWelt.y > .02) {
  float lauf = texture(uReihe, vec3((vWelt.x + vWelt.z) * .42, vWelt.y * .025, 11.)).r;
  ton *= .93 + .16 * smoothstep(.3, .62, lauf);
  float moos = smoothstep(.75, .0, vWelt.y + (lauf - .5) * 1.4) * .34;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.7, .82, .56), moos); }
if (art == 3 || art == 4) { float fl = texture(uReihe, vec3(vMuster * .11 + .37, 11.)).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .3, .13), smoothstep(.56, .72, fl) * .4); }
bool boden = vWeltN.y > .85 && vWelt.y < .3;
if (boden) { vec3 k = texture2D(uBoden, vWelt.xz / 160. + .5).rgb; ton *= k.r; if (art == 9) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.24, 1.04, .72), k.g); }
else ton *= mix(.74, 1., smoothstep(-.1, .95, vWelt.y));
if (uWolken > 0.) ton *= 1. - uWolken * smoothstep(.5, .6, texture(uReihe, vec3(vWelt.xz * .0021 + uZeit * vec2(.0016, .0007), 11.)).r);
diffuseColor.rgb *= ton;
float pfuetze = 0.;
if (uNass > .01 && vWeltN.y > .6) {
  bool hart = art == 6 || art == 7 || art == 8;
  if (boden && hart) { float mulde = texture(uReihe, vec3(vWelt.xz * .034, 11.)).r + (mu.r - .5) * -.1; pfuetze = smoothstep(.525, .555, mulde) * smoothstep(.25, .7, uNass); }
  diffuseColor.rgb *= mix(1., boden ? (hart ? .62 : .8) : .82, uNass) * (1. - pfuetze * .45); }
float glasig = art == 14 || art == 15 ? 1. : art == 16 ? .5 : 0.;`)
        .replace('#include <normal_fragment_maps>', `
{ vec2 n2 = (mu.gb - .502) * 2.;
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMuster), s1 = dFdy(vMuster);
  vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float d = max(dot(T, T), dot(B, B)); float sk = d == 0. ? 0. : inversesqrt(d);
  if (koernig) n2 += (mi.gb - .502) * nahe * .9;
  n2 *= 1. - pfuetze;
  normal = normalize(normal + (T * n2.x + B * n2.y) * sk * 1.15);
  // Tropfen ziehen Ringe in den Pfützen.
  if (pfuetze > .1 && uRegen > .02 && uZeit > 0.) { for (int k = 0; k < 2; k++) {
    vec2 q = vWelt.xz * 1.7 + float(k) * 3.7; vec2 zelle = floor(q); float z = fract(sin(dot(zelle, vec2(12.9, 78.2)) + float(k)) * 43758.5);
    float t = fract(uZeit * .8 + z); vec2 d = fract(q) - .5 - (vec2(fract(z * 17.), fract(z * 31.)) - .5) * .5; float l = length(d);
    float ring = sin((l - t * .4) * 60.) * smoothstep(.05, .0, abs(l - t * .4)) * (1. - t);
    normal = normalize(normal + (viewMatrix * vec4(d.x, 0., d.y, 0.)).xyz / max(l, .02) * ring * .5 * uRegen); } } }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float kante = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.);
  totalEmissiveRadiance += uHimmel * (glasig * (.1 + kante * .5) + kante * .06) * (1. - uNacht * .5);
  if (uNass > .01 && vWeltN.y > .3) totalEmissiveRadiance += uHimmel * (pfuetze * (.13 + kante * .8) + uNass * kante * .34) * (1. - uNacht * .55);
  float licht = 1.;
  if (art == 15 && uZimmer > 0.) { vec3 q = floor(vec3(vWelt.x * 1.03 + vWelt.z * .97, vWelt.y * 1.0, vWelt.x * .93 - vWelt.z * 1.07) * vec3(.72, .62, .72) + .013); float z = fract(sin(dot(q, vec3(12.9, 78.2, 37.7))) * 43758.5); licht = mix(1., z < .38 ? .06 : .5 + z * .55, uZimmer); }
  if (art == 15) totalEmissiveRadiance += vec3(1.5, .92, .42) * uNacht * licht * (.75 + .25 * smoothstep(-1., 1., sin(vWelt.y * 2.)));
  if (art == 17) totalEmissiveRadiance += diffuseColor.rgb * (.45 + uNacht * 2.1); }`);
    };
    s.customProgramCacheKey = () => `stadt-${o.loch ? 1 : 0}-${o.wind ?? 0}`;
    return s;
  };
  return {
    uni,
    haus: bauen({ loch: true }),
    ding: bauen(),
    laub: bauen({ loch: true, wind: 0.05, beidseitig: true }),
    gras: bauen({ wind: 0.03, beidseitig: true }),
    aufraeumen: () => {
      reihe.dispose();
      uni.uBoden.value?.dispose();
    },
  };
}
