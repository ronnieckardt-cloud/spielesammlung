import * as THREE from 'three';
import type { Zone } from './welt';
import type { Spieler } from './logik';
import type { Auto } from './fahrzeug';
import type { Verkehr } from './verkehr';
import type { Ball } from './ball';
import type { Ding } from './geschichte';
import { KURIER_RINGE } from './kurier';
import { Bauer } from './bauer';
import { werkstoffeBauen } from './oberflaechen';
import { stadtBauen } from './stadt3d';
import { extrasBauen, type ExtraBild } from './extras3d';
import { HUETE } from './spass';
import type { Wetter } from './wetter';
import { LEUTE, figurBauen, figurFein, figurBewegen, figurenFreigeben, passant, struppiBauen } from './leute3d';
import { LACKE, autoBauen, autosFreigeben, kegelStoff, ringeBauen, spurenBauen } from './auto3d';
import { stimmung, uhrzeit } from './tageszeit';
import { nachbearbeitungBauen } from '../games/laufen/effekte';

/**
 * Florianville — die Darstellung.
 *
 * Wird von `AbenteuerSeite.tsx` nachgeladen, teilt sich den `three`-Brocken mit den anderen 3-D-Spielen und enthält
 * **keine** Spielregeln: Sie bekommt je Bild einen fertigen Zustand gereicht (`Bild`) und stellt ihn dar.
 *
 * Der Stil ist gebaut wie ein Bilderbuch: kräftige, matte Farben, feine Muster auf jeder Fläche, weiches Licht. Glanz
 * nur auf Lack, Glas und Wasser, und auch dort wenig.
 */

export type Modus = 'fuss' | 'auto' | 'boot' | 'rad' | 'karussell';
export type Bild = {
  spieler: Spieler;
  auto: Auto;
  imAuto: boolean;
  /** Wie man gerade unterwegs ist. */
  modus: Modus;
  extra: ExtraBild;
  wetter: Wetter;
  /** Uhr für Riesenrad und Karussell, dieselbe wie in der Logik. */
  rummel: number;
  hut: string | null;
  winkt: boolean;
  /** Zählt jeden Sprung auf dem Trampolin. */
  huepfer: number;
  lack: string;
  /** Ringe der laufenden Kuriertour und der nächste davon, oder `null`. */
  ringe: readonly { x: number; z: number }[];
  ring: number | null;
  verkehr: Verkehr;
  ball: Ball;
  hund: { x: number; z: number; blick: number; tempo: number; sitzt: boolean; froh: boolean; da: boolean; y?: number };
  gesammelt: ReadonlySet<string>;
  dinge: readonly { id: string; ding: Ding | 'werkzeug'; x: number; y: number; z: number }[];
  marker: Readonly<Record<string, string | null>>;
  /** Tageszeit 0 bis 1. */
  zeit: number;
  turm: boolean;
  /** Sekunden, die noch gefeiert wird. */
  feier: number;
  /** Klingt nach dem Hupen von 1 ab: Wer in der Nähe steht, winkt. */
  hupe: number;
  redetMit: string | null;
};
export type Szene = { zeichnen: (b: Bild, dt: number) => void; groesseAendern: (breite: number, hoehe: number) => void; aufraeumen: () => void };

/** Wo der Leuchtturm steht, für den Schluss der Geschichte. */
const TURM = { x: 58.6, z: -30.8 };

export function szeneBauen(leinwand: HTMLCanvasElement, zone: Zone, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  // Neutral statt ACES: Die filmische Kurve wäscht kräftige Farben aus.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.info.autoReset = false;
  const szene = new THREE.Scene();
  const w = werkstoffeBauen();

  // --- Himmel: Verlauf, gemalte Wolken, Sonne, Mond und Sterne auf einer Kuppel ---
  const himmel = {
    oben: { value: new THREE.Color() }, unten: { value: new THREE.Color() }, sonne: { value: new THREE.Color() },
    wolken: { value: 0 }, bogen: { value: 0 }, nacht: w.uni.uNacht, uZeit: w.uni.uZeit, uReihe: w.uni.uReihe, licht: { value: new THREE.Vector3(0, 0.4, -1) },
  };
  const kuppel = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: himmel, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vR; void main(){ vR = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uReihe; uniform vec3 oben, unten, sonne, licht; uniform float nacht, uZeit, wolken, bogen; varying vec3 vR;
void main(){ vec3 r = normalize(vR); float h = max(0., r.y);
 vec3 c = mix(unten, oben, pow(smoothstep(0., .62, h), .7));
 float n = max(0., dot(r, normalize(licht)));
 c += sonne * (pow(n, 24.) * .16 + smoothstep(.9988, .9993, n) * mix(.9, .75, nacht)) * smoothstep(-.02, .05, r.y);
 if (nacht > .3 && r.y > .03) { vec2 q = r.xz / (r.y + .55) * 46.; vec2 z = floor(q); float s = fract(sin(dot(z, vec2(12.9, 78.2))) * 43758.5); vec2 o = fract(q) - .5 - (vec2(fract(s * 17.), fract(s * 31.)) - .5) * .7;
   c += vec3(.95, .96, 1.) * step(.86, s) * smoothstep(.075, .0, length(o)) * (nacht - .3) * 1.1 * smoothstep(.03, .2, r.y); }
 vec2 p = r.xz / (r.y + .22) * .2; p.x += uZeit * .0011;
 float w1 = texture(uReihe, vec3(p, 11.)).r * 2. - 1.; float w2 = texture(uReihe, vec3(p * 2.7 + .3, 11.)).r * 2. - 1.;
 float wolke = smoothstep(.02 - wolken * .75, .2 - wolken * .45, w1 + w2 * .4) * smoothstep(.02, .16, r.y);
 vec3 weiss = mix(mix(vec3(1.), sonne, .35), mix(oben, unten, .8), nacht * .9);
 weiss *= mix(vec3(1.), vec3(.62, .67, .74), wolken);
 c = mix(c, weiss * mix(1., .8, smoothstep(.1, .36, w1)), wolke * mix(.72, .94, wolken));
 if (bogen > .01) { vec3 m = normalize(vec3(.12, -.34, -1.)); float g = (acos(dot(r, m)) - .62) / .075;
   vec3 f = clamp(abs(fract(g * .78 + vec3(.0, .667, .333)) * 6. - 3.) - 1., 0., 1.);
   c = mix(c, mix(vec3(1.), f, .75), bogen * .5 * smoothstep(0., .16, g) * smoothstep(1., .84, g) * smoothstep(.0, .1, r.y)); }
 gl_FragColor = vec4(c, 1.);
 #include <colorspace_fragment>
}`.replace(' #include', '\n#include'),
    }),
  );
  kuppel.renderOrder = -2;
  szene.add(kuppel);
  const nebel = new THREE.Fog(0xd6ebf2, 60, 178);
  szene.fog = nebel;

  /*
   * 62 Grad senkrecht: Auf einem Hochformat-Handy zählt das **waagerechte** Sichtfeld, und davon bleibt nur rund ein
   * Drittel übrig. Enger, und die Häuser links und rechts wären aus dem Bild.
   */
  const kamera = new THREE.PerspectiveCamera(62, 1, 0.2, 420);

  // --- Licht: ein weicher Himmel und eine Sonne von links vorn, denn die Kamera sieht immer die Südseiten ---
  const grund = new THREE.HemisphereLight(0xffffff, 0x9a9070, 1.5);
  const sonne = new THREE.DirectionalLight(0xffffff, 2.8);
  const SONNE = new THREE.Vector3(-17, 27, 15);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  const sk = sonne.shadow.camera;
  sk.left = sk.bottom = -26;
  sk.right = sk.top = 26;
  sk.near = 1;
  sk.far = 90;
  sonne.shadow.bias = -0.0008;
  sonne.shadow.normalBias = 0.045;
  sonne.shadow.radius = 3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  szene.add(grund, sonne, sonne.target);

  const nach = nachbearbeitungBauen(renderer, szene, kamera, (stufe) => { sonne.castShadow = stufe >= 2; }, ruhig, '__stadtQualitaet', { staerke: 0.28, schwelle: 1.25, vignette: 0.2 });

  const stadt = stadtBauen(szene, zone, w);

  const extras = extrasBauen(szene, w, ruhig);

  // --- Lichtpfützen unter den Laternen ---
  const scheibe = (farben: [number, string][]) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [a, f] of farben) v.addColorStop(a, f);
    g.fillStyle = v;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const eben = (g: number) => new THREE.PlaneGeometry(g, g).rotateX(-Math.PI / 2);
  const pfuetzenStoff = new THREE.MeshBasicMaterial({ map: scheibe([[0, 'rgba(255,214,140,0.9)'], [0.45, 'rgba(255,196,110,0.32)'], [1, 'rgba(255,180,90,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const pfuetzen = new THREE.InstancedMesh(eben(8.4), pfuetzenStoff, zone.laternen.length);
  const o = new THREE.Object3D();
  zone.laternen.forEach((l, i) => {
    o.position.set(l.x, 0.1, l.z);
    o.updateMatrix();
    pfuetzen.setMatrixAt(i, o.matrix);
  });
  szene.add(pfuetzen);

  // --- Dinge zum Aufheben ---
  const netz = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, w.ding);
    m.castShadow = true;
    return m;
  };
  const sternForm = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 0.17 : 0.34;
    if (i) sternForm.lineTo(Math.cos(a) * r, -Math.sin(a) * r);
    else sternForm.moveTo(Math.cos(a) * r, -Math.sin(a) * r);
  }
  sternForm.closePath();
  const sternGeo = new Bauer(0, true).rein(new THREE.ExtrudeGeometry(sternForm, { depth: 0.07, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }).translate(0, 0, -0.035), '#f2b630', 'leuchte').eins();
  const sterne = new Map(zone.sammelstuecke.map((s) => {
    const m = netz(sternGeo);
    m.position.set(s.x, s.y, s.z);
    szene.add(m);
    return [s.id, m] as const;
  }));
  const B = () => new Bauer(0, true);
  const dinggeo: Record<string, () => THREE.BufferGeometry> = {
    apfel: () => B().kugel(0.24, '#d2453a', 'glatt', [0, 0, 0], [1, 0.92, 1], [0, 0, 0], '#e0902e').rolle(0.015, 0.02, 0.14, '#6b4a30', 'rinde', [0.02, 0.26, 0], [0, 0, -0.3], 6).kugel(0.08, '#7aa853', 'laub', [0.1, 0.28, 0], [1.2, 0.25, 0.7], [0, 0, 0.4]).eins(),
    birne: () => B().kugel(0.24, '#fff0c0', 'leuchte', [0, 0.12, 0]).rolle(0.12, 0.17, 0.12, '#fff0c0', 'leuchte', [0, -0.1, 0], [Math.PI, 0, 0]).rolle(0.12, 0.1, 0.2, '#a9afb4', 'schiefer', [0, -0.24, 0]).kugel(0.05, '#33363f', 'glatt', [0, -0.35, 0]).eins(),
    spiegel: () => B().rein(new THREE.TorusGeometry(0.27, 0.055, 10, 28), '#c9973a', 'lack').rolle(0.26, 0.26, 0.03, '#cfe4ec', 'glas', [0, 0, 0], [Math.PI / 2, 0, 0], 28).rolle(0.035, 0.05, 0.3, '#c9973a', 'lack', [0, -0.44, 0]).eins(),
    kabel: () => { const b = B(); for (let i = 0; i < 4; i++) b.rein(new THREE.TorusGeometry(0.24, 0.035, 8, 26), i % 2 ? '#d2504a' : '#c0453d', 'stoff', [0, i * 0.055 - 0.08, 0], [Math.PI / 2 + (i % 2) * 0.08, 0, 0]); return b.kasten(0.24, 0.1, 0.1, 0.12, 0.1, 0.16, '#33363f').eins(); },
    lampion: () => B().kugel(0.27, '#f0603f', 'leuchte', [0, 0, 0], [1, 0.86, 1], [0, 0, 0], '#ffb04a').rolle(0.1, 0.1, 0.06, '#3a3028', 'glatt', [0, 0.23, 0]).rolle(0.1, 0.1, 0.06, '#3a3028', 'glatt', [0, -0.23, 0]).rein(new THREE.TorusGeometry(0.08, 0.012, 6, 16), '#3a3028', 'glatt', [0, 0.32, 0]).rolle(0.02, 0.035, 0.16, '#f0b92e', 'stoff', [0, -0.33, 0]).eins(),
    noten: () => { const b = B().rolle(0.12, 0.12, 0.5, '#f7eccb', 'stoff', [0, 0, 0], [0, 0, 1.2], 18).rolle(0.03, 0.03, 0.66, '#8a5a36', 'holz', [0, 0, 0], [0, 0, 1.2]).kugel(0.06, '#3a2f2a', 'glatt', [0.1, 0.3, 0], [1.2, 0.85, 0.6]).rolle(0.012, 0.012, 0.3, '#3a2f2a', 'glatt', [0.16, 0.45, 0]).kasten(0.23, 0.57, 0, 0.16, 0.05, 0.03, '#3a2f2a'); return b.rein(new THREE.TorusGeometry(0.125, 0.018, 6, 20), '#d2453a', 'stoff', [0, 0, 0], [0, Math.PI / 2 - 0.37, 0]).eins(); },
    kurbel: () => B().rolle(0.035, 0.035, 0.42, '#f0c040', 'leuchte', [0, 0, 0]).rolle(0.035, 0.035, 0.24, '#f0c040', 'leuchte', [0.1, 0.2, 0], [0, 0, Math.PI / 2]).kugel(0.07, '#d2453a', 'lack', [0.23, 0.2, 0], [1.4, 1, 1]).rolle(0.035, 0.035, 0.2, '#f0c040', 'leuchte', [-0.09, -0.2, 0], [0, 0, Math.PI / 2]).eins(),
    spur: () => {
      const b = B();
      for (const [x, z, d] of [[-0.24, 0.3, 0.2], [0.2, -0.1, -0.1], [-0.18, -0.55, 0.15]] as const) b.kugel(0.13, '#ffd98a', 'leuchte', [x, -0.24, z], [0.72, 0.08, 1.2], [0, d, 0]).kugel(0.09, '#ffd98a', 'leuchte', [x, -0.24, z + 0.24], [0.8, 0.08, 0.9], [0, d, 0]);
      for (let i = 0; i < 14; i++) b.kugel(0.028, ['#ffe9b0', '#bfe8ff', '#ffc4e0'][i % 3]!, 'leuchte', [Math.sin(i * 2.4) * 0.5, -0.1 + (i % 5) * 0.17, Math.cos(i * 2.4) * 0.5]);
      return b.eins();
    },
    'wz-schluessel': () => B().kasten(0, 0, 0, 0.12, 0.55, 0.06, '#9aa5ad', 'lack').rein(new THREE.TorusGeometry(0.13, 0.05, 8, 18, 4.6), '#9aa5ad', 'lack', [0, 0.36, 0], [0, 0, 2.4]).rein(new THREE.TorusGeometry(0.1, 0.045, 8, 18), '#9aa5ad', 'lack', [0, -0.33, 0]).eins(),
    'wz-zange': () => { const b = B(); for (const s of [-1, 1]) b.kapsel(0.05, 0.34, '#d2504a', 'stoff', [s * 0.1, -0.2, 0], [0, 0, s * 0.2]).kapsel(0.05, 0.18, '#7f8a93', 'lack', [s * 0.05, 0.16, 0], [0, 0, -s * 0.25]); return b.kugel(0.07, '#59626c', 'lack', [0, 0.02, 0]).eins(); },
    'wz-hammer': () => B().rolle(0.04, 0.05, 0.6, '#b98a5c', 'holz', [0, -0.1, 0]).rolle(0.13, 0.13, 0.4, '#33363f', 'glatt', [0, 0.24, 0], [0, 0, Math.PI / 2], 18).rolle(0.135, 0.135, 0.06, '#d2504a', 'glatt', [0.12, 0.24, 0], [0, 0, Math.PI / 2], 18).eins(),
  };
  const dingvorrat = new Map<string, { m: THREE.Mesh; gesehen: boolean }>();
  // Eine sanfte Lichtsäule steht über allem, was zur Geschichte gehört.
  const saeulenStoff = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(1., .8, .36, pow(1. - h, 1.8) * .42); }',
  });
  const saeulen = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 5, 24, 1, true).translate(0, 2.5, 0), saeulenStoff);
    m.visible = false;
    szene.add(m);
    return m;
  });

  // --- Zeichen über den Köpfen: Formen, keine Farben, immer zur Kamera gedreht ---
  const markerBilder = new Map<string, THREE.Texture>();
  for (const zeichen of ['!', '?', '✓']) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff6df';
    g.beginPath();
    g.arc(64, 58, 48, 0, 7);
    g.moveTo(48, 98);
    g.lineTo(64, 124);
    g.lineTo(80, 98);
    g.fill();
    g.fillStyle = zeichen === '✓' ? '#4f9360' : '#d8523c';
    g.beginPath();
    g.arc(64, 58, 38, 0, 7);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = '900 58px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(zeichen, 64, 62);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    markerBilder.set(zeichen, t);
  }
  const schildBauen = () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    m.visible = false;
    m.renderOrder = 5;
    szene.add(m);
    return m;
  };
  const schildZeigen = (m: THREE.Mesh, zeichen: string | null, x: number, y: number, z: number) => {
    m.visible = zeichen !== null;
    if (!zeichen) return;
    const s = m.material as THREE.MeshBasicMaterial;
    const b = markerBilder.get(zeichen)!;
    if (s.map !== b) {
      s.map = b;
      s.needsUpdate = true;
    }
    m.position.set(x, y + (ruhig ? 0 : Math.sin(uhr * 2.6) * 0.07), z);
    m.quaternion.copy(kamera.quaternion);
  };

  // --- Leute, Struppi, Autos ---
  const npcs = zone.npcs.map((n, i) => {
    const a = LEUTE[n.id] ?? LEUTE['leo']!;
    const f = figurBauen(a, w);
    // Beide Fassungen gleich anlegen, sonst ruckelt es beim ersten Näherkommen.
    figurFein(f, a, false);
    f.gruppe.position.set(n.x, 0, n.z);
    f.gruppe.rotation.y = -n.blick + Math.PI / 2;
    szene.add(f.gruppe);
    return { n, a, f, i, schild: schildBauen(), hoehe: 2.35 * (LEUTE[n.id]?.gross ?? 1) + 0.15 };
  });
  const held = figurBauen(LEUTE['held']!, w);
  szene.add(held.gruppe);
  const struppi = struppiBauen(w);
  szene.add(struppi.gruppe);
  const struppiSchild = schildBauen();
  const kegel = kegelStoff();
  const wagen = autoBauen(w, kegel, 'klein', LACKE[0]!, true);
  szene.add(wagen.gruppe);
  let lack = LACKE[0]!;
  const fremde: ReturnType<typeof autoBauen>[] = [];
  const passanten: { f: ReturnType<typeof figurBauen>; a: ReturnType<typeof passant>; schirm: THREE.Mesh }[] = [];
  let hut: string | null = null;
  let huepfer = 0;
  const spuren = spurenBauen();
  const ringe = ringeBauen(KURIER_RINGE);
  szene.add(spuren.gruppe, ringe.gruppe);

  // Der Ball mit Fünfecken.
  const ballBau = B().kugel(0.32, '#f7f4ea', 'stoff', [0, 0, 0]);
  const t0 = (1 + Math.sqrt(5)) / 2;
  for (const [a, b, c] of [[0, 1, t0], [0, 1, -t0], [0, -1, t0], [0, -1, -t0], [1, t0, 0], [1, -t0, 0], [-1, t0, 0], [-1, -t0, 0], [t0, 0, 1], [t0, 0, -1], [-t0, 0, 1], [-t0, 0, -1]] as const) {
    const l = Math.hypot(a, b, c);
    const r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a / l, b / l, c / l)));
    ballBau.rolle(0.095, 0.11, 0.03, '#33363f', 'stoff', [(a / l) * 0.307, (b / l) * 0.307, (c / l) * 0.307], [r.x, r.y, r.z], 5);
  }
  const ball = netz(ballBau.eins());
  szene.add(ball);

  // Weicher Fleck unter allem, was sich bewegt: Er bleibt neben dem echten Schatten, weil er im Sprung zeigt, wo man landet.
  const fleckStoff = new THREE.MeshBasicMaterial({ map: scheibe([[0, 'rgba(30,26,40,0.5)'], [0.5, 'rgba(30,26,40,0.24)'], [1, 'rgba(30,26,40,0)']]), transparent: true, depthWrite: false });
  const FLECKEN = 60;
  const flecken = new THREE.InstancedMesh(eben(1), fleckStoff, FLECKEN);
  flecken.frustumCulled = false;
  szene.add(flecken);
  let fleckNr = 0;
  const fleck = (x: number, y: number, z: number, breit: number, lang = breit, blick = 0) => {
    if (fleckNr >= FLECKEN) return;
    o.position.set(x, y + 0.095, z);
    o.rotation.set(0, -blick + Math.PI / 2, 0);
    o.scale.set(breit, 1, lang);
    o.updateMatrix();
    flecken.setMatrixAt(fleckNr++, o.matrix);
  };

  // --- Funkeln beim Aufheben und Feuerwerk am Ende ---
  const FUNKEN = 420;
  const funkenOrt = new Float32Array(FUNKEN * 3).fill(-999);
  const funkenFarbe = new Float32Array(FUNKEN * 3);
  const funken = Array.from({ length: FUNKEN }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, alter: 9, dauer: 1, schwer: 1 }));
  const funkenGeo = new THREE.BufferGeometry();
  funkenGeo.setAttribute('position', new THREE.BufferAttribute(funkenOrt, 3));
  funkenGeo.setAttribute('color', new THREE.BufferAttribute(funkenFarbe, 3));
  const funkenNetz = new THREE.Points(funkenGeo, new THREE.PointsMaterial({ size: 0.34, map: scheibe([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  funkenNetz.frustumCulled = false;
  szene.add(funkenNetz);
  let funkenNr = 0;
  let wurf = 5;
  const z01 = () => (wurf = (Math.imul(wurf, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const FARBEN = ['#ffd36a', '#ff9a8a', '#9ad8ff', '#c7f09a', '#e6b0ff'].map((f) => new THREE.Color(f));
  const funkeln = (x: number, y: number, z: number, n: number, kraft: number, dauer: number, schwer: number, f: THREE.Color) => {
    if (ruhig) return;
    for (let i = 0; i < n; i++) {
      const q = funken[funkenNr]!;
      const a = z01() * 6.283;
      const u = z01() * 2 - 1;
      const s = Math.sqrt(1 - u * u) * kraft * (0.75 + z01() * 0.3);
      const [vx, vy, vz] = [Math.cos(a) * s, u * kraft * 0.9 + schwer * 0.2, Math.sin(a) * s];
      // Ein Stück vom Mittelpunkt weg: Alle auf einem Fleck addierten sich zu einer hellen Scheibe.
      Object.assign(q, { x: x + vx * 0.16, y: y + vy * 0.16, z: z + vz * 0.16, vx, vy, vz, alter: 0, dauer: dauer * (0.7 + z01() * 0.5), schwer });
      funkenFarbe.set([f.r, f.g, f.b], funkenNr * 3);
      funkenNr = (funkenNr + 1) % FUNKEN;
    }
    funkenGeo.attributes['color']!.needsUpdate = true;
  };

  let uhr = 0;
  let weit = 0;
  const redeOrt = new THREE.Vector3();
  let salve = 0;
  let schonDa: Set<string> | null = null;
  const kameraZiel = new THREE.Vector3(zone.spawn.x, 1.4, zone.spawn.z);
  kamera.position.set(zone.spawn.x, 4, zone.spawn.z + 7);
  let erstesBild = true;
  const [c1, c2, vektor, puffer] = [new THREE.Color(), new THREE.Color(), new THREE.Vector3(), new THREE.Vector2()];

  const zeichnen = (b: Bild, dt: number) => {
    uhr += dt;
    fleckNr = 0;
    const s = b.spieler;
    const hier = b.imAuto ? b.auto : s;

    // --- Tageszeit ---
    const st = stimmung(b.zeit);
    // Die Farben sind so gemeint, wie sie auf dem Bildschirm stehen sollen.
    const auf = (z: THREE.Color, f: readonly [number, number, number]) => z.setRGB(f[0], f[1], f[2], THREE.SRGBColorSpace);
    auf(himmel.oben.value, st.oben);
    auf(himmel.unten.value, st.unten);
    auf(himmel.sonne.value, st.sonne);
    himmel.licht.value.set(-0.28 + Math.sin(b.zeit * 6.283) * 0.42, 0.24 + Math.abs(Math.cos(b.zeit * 6.283)) * 0.3, -1);
    auf(nebel.color, st.dunst);
    auf(sonne.color, st.sonne);
    const truebe = b.wetter.wolken;
    himmel.wolken.value = truebe;
    himmel.bogen.value = b.wetter.bogen * (1 - st.nacht);
    // Unter Wolken wird das Licht weicher und kühler, nicht einfach dunkel.
    sonne.intensity = st.staerke * (1 - truebe * 0.72);
    auf(grund.color, st.schattenfarbe);
    grund.groundColor.set('#a89a78').lerp(c1.set('#5a6290'), st.nacht);
    grund.intensity = st.grund * (1 + truebe * 0.22);
    for (const [z, k] of [[himmel.oben.value, 0.7], [himmel.unten.value, 0.6], [nebel.color, 0.6], [grund.color, 0.35]] as const) z.lerp(c1.setRGB(0.56, 0.62, 0.69, THREE.SRGBColorSpace).multiplyScalar(1 - st.nacht * 0.72), truebe * k);
    nebel.near = 60 - truebe * 26;
    nebel.far = 178 - truebe * 44;
    w.uni.uNass.value = b.wetter.nass;
    w.uni.uRegen.value = b.wetter.regen;
    w.uni.uNacht.value = st.nacht;
    w.uni.uZeit.value = ruhig ? 0 : uhr;
    w.uni.uHimmel.value.copy(himmel.unten.value);
    pfuetzenStoff.opacity = st.nacht * 0.62;
    pfuetzen.visible = st.nacht > 0.05;
    kegel.opacity = st.nacht * 0.6;

    stadt.bewegen(uhr, dt, uhrzeit(b.zeit), st.nacht, c2.copy(nebel.color), b.turm, ruhig, b.rummel);

    // --- Der Held ---
    held.gruppe.visible = !b.imAuto;
    if (!b.imAuto) {
      const faehrtMit = b.modus !== 'fuss';
      held.gruppe.position.set(s.x, s.y, s.z);
      held.gruppe.rotation.y = -s.blick + Math.PI / 2;
      if (b.modus === 'boot') held.gruppe.position.set(s.x - Math.cos(s.blick) * 0.55, -0.62 + (ruhig ? 0 : Math.sin(uhr * 1.5) * 0.05), s.z - Math.sin(s.blick) * 0.55);
      if (b.hut !== hut) figurFein(held, { ...LEUTE['held']!, hut: HUETE.find((h) => h.id === (hut = b.hut))?.hut ?? 'kappe' }, true);
      figurBewegen(held, { tempo: faehrtMit ? 0 : s.tempo, uhr, ruhig, sitzt: faehrtMit, winkt: b.winkt ? 1 : 0, ...(s.amBoden || faehrtMit ? {} : { luft: s.steigen }), jubel: b.feier > 0 && !faehrtMit && s.tempo < 0.2 }, dt);
      const hoch = Math.min(1, s.y / 3);
      if (!faehrtMit) fleck(s.x, s.amBoden ? s.y : 0, s.z, 1.15 - hoch * 0.4);
    }

    // --- Leute ---
    const fest = b.extra.fest && b.feier > 0;
    for (const p of npcs) {
      // Beim Fest tanzt die ganze Stadt vor dem Rathaus.
      const a = (p.i / (npcs.length - 1)) * Math.PI;
      const [nx, nz] = fest ? [-Math.cos(a) * 5.6 + (p.i % 2 ? 0.5 : 0), -51.2 + Math.sin(a) * -0.4 + (p.i % 2) * 1.5] : [p.n.x, p.n.z];
      const d = Math.hypot(nx - hier.x, nz - hier.z);
      p.f.gruppe.visible = d < 46;
      if (!p.f.gruppe.visible) {
        p.schild.visible = false;
        continue;
      }
      p.f.gruppe.position.set(nx, 0, nz);
      figurFein(p.f, p.a, d < 15);
      // Wer angesprochen wird, dreht sich zu einem um.
      const zu = fest ? Math.PI / 2 + (ruhig ? 0 : Math.sin(uhr * 2.4 + p.i) * 0.7) : d < 3.4 ? Math.atan2(hier.z - nz, hier.x - nx) : p.n.blick;
      let dreh = -zu + Math.PI / 2 - p.f.gruppe.rotation.y;
      while (dreh > Math.PI) dreh -= Math.PI * 2;
      while (dreh < -Math.PI) dreh += Math.PI * 2;
      p.f.gruppe.rotation.y += dreh * Math.min(1, dt * 6);
      const redet = b.redetMit === p.n.id;
      figurBewegen(p.f, { tempo: 0, uhr, ruhig, nr: p.i, redet, winkt: redet ? 0 : d < 9 ? b.hupe : 0, jubel: b.feier > 0 && !redet }, dt);
      fleck(nx, 0, nz, 1.2);
      schildZeigen(p.schild, fest ? null : (b.marker[p.n.id] ?? null), nx, p.hoehe, nz);
    }
    b.verkehr.leute.forEach((l, i) => {
      let p = passanten[i];
      if (!p) {
        const a = passant(l.nr);
        p = { a, f: figurBauen(a, w), schirm: extras.schirmBauen(l.nr) };
        figurFein(p.f, a, false);
        p.schirm.position.set(-0.24, 0.98, 0.4);
        p.schirm.rotation.set(-0.12, 0, 0.1);
        p.f.gruppe.add(p.schirm);
        szene.add(p.f.gruppe);
        passanten.push(p);
      }
      const nah = Math.hypot(l.x - hier.x, l.z - hier.z) < 40 && l.z < hier.z + 8;
      p.f.gruppe.visible = nah;
      if (!nah) return;
      figurFein(p.f, p.a, Math.hypot(l.x - hier.x, l.z - hier.z) < 12);
      const schirm = b.wetter.regen > 0.3;
      p.schirm.visible = schirm;
      p.f.gruppe.position.set(l.x, 0.07, l.z);
      p.f.gruppe.rotation.y = -l.blick + Math.PI / 2;
      figurBewegen(p.f, { tempo: l.tempo, uhr, ruhig, nr: i, schirm, winkt: schirm ? 0 : Math.max(b.hupe, l.staunt), jubel: b.feier > 0 && !schirm && l.tempo < 0.3 }, dt);
      fleck(l.x, 0, l.z, 1.1);
    });

    // --- Struppi ---
    struppi.gruppe.visible = b.hund.da;
    if (b.hund.da) {
      struppi.gruppe.position.set(b.hund.x, b.hund.y ?? 0, b.hund.z);
      struppi.gruppe.rotation.y = -b.hund.blick + Math.PI / 2;
      struppi.bewegen(b.hund.tempo, uhr, dt, b.hund.sitzt, b.hund.froh, ruhig);
      if (b.hund.y === undefined) fleck(b.hund.x, 0, b.hund.z, 0.8, 1.3, b.hund.blick);
    }
    schildZeigen(struppiSchild, b.hund.da ? (b.marker['struppi'] ?? null) : null, b.hund.x, 1.55, b.hund.z);

    // --- Autos ---
    if (b.lack !== lack) wagen.lackieren((lack = b.lack));
    wagen.zeigen(b.auto, dt);
    fleck(b.auto.x, 0, b.auto.z, 2.5, 4.3, b.auto.blick);
    spuren.zeigen(b.auto, dt, b.imAuto);
    b.verkehr.wagen.forEach((v, i) => {
      let m = fremde[i];
      if (!m) {
        m = autoBauen(w, kegel, v.art, LACKE[v.farbe % LACKE.length]!);
        szene.add(m.gruppe);
        fremde.push(m);
      }
      const nah = Math.hypot(v.x - hier.x, v.z - hier.z) < 85 && v.z < hier.z + 14;
      m.gruppe.visible = nah;
      m.zeigen(v, dt);
      m.licht.visible = st.nacht > 0.05;
      if (nah) fleck(v.x, 0, v.z, 2.6, v.art === 'bus' ? 7.4 : 4.8, v.blick);
    });
    wagen.licht.visible = st.nacht > 0.05 && b.imAuto;
    ringe.zeigen(b.ring, uhr, b.imAuto ? b.auto : null, b.ringe);

    // --- Ball ---
    ball.position.set(b.ball.x, b.ball.y, b.ball.z);
    ball.rotation.z -= (b.ball.vx * dt) / 0.32;
    ball.rotation.x += (b.ball.vz * dt) / 0.32;
    fleck(b.ball.x, 0, b.ball.z, 0.75 - Math.min(0.3, b.ball.y * 0.12));

    // --- Sterne ---
    if (!schonDa) schonDa = new Set(b.gesammelt);
    for (const q of zone.sammelstuecke) {
      const m = sterne.get(q.id)!;
      const weg = b.gesammelt.has(q.id);
      if (weg && !schonDa.has(q.id)) {
        schonDa.add(q.id);
        funkeln(q.x, q.y, q.z, 22, 2.6, 0.7, 3, FARBEN[0]!);
      }
      m.visible = !weg && Math.abs(q.x - hier.x) < 60 && Math.abs(q.z - hier.z) < 70 && kamera.position.z - q.z > 4.2;
      if (!m.visible) continue;
      m.rotation.y = ruhig ? 0.3 : uhr * 1.6;
      m.position.y = q.y + (ruhig ? 0 : Math.sin(uhr * 2 + q.x) * 0.1);
    }

    // --- Fundstücke ---
    for (const d of dingvorrat.values()) d.gesehen = false;
    b.dinge.forEach((d, i) => {
      let e = dingvorrat.get(d.id);
      if (!e) {
        const art = d.ding === 'werkzeug' ? d.id : d.ding;
        e = { m: netz(dinggeo[art]!()), gesehen: true };
        szene.add(e.m);
        dingvorrat.set(d.id, e);
      }
      e.gesehen = true;
      e.m.visible = true;
      e.m.position.set(d.x, d.ding === 'spur' ? d.y + 0.06 : d.y + 0.15 + (ruhig ? 0 : Math.sin(uhr * 2.2 + i) * 0.07), d.z);
      if (d.ding !== 'spur') e.m.rotation.y = ruhig ? 0.4 : uhr * 1.1;
      const sa = saeulen[i];
      if (sa) {
        sa.visible = true;
        sa.position.set(d.x, 0, d.z);
      }
    });
    for (let i = b.dinge.length; i < saeulen.length; i++) saeulen[i]!.visible = false;
    for (const [id, d] of dingvorrat) if (!d.gesehen) {
      funkeln(d.m.position.x, d.m.position.y, d.m.position.z, 26, 2.8, 0.8, 3, FARBEN[4]!);
      szene.remove(d.m);
      d.m.geometry.dispose();
      dingvorrat.delete(id);
    }

    // --- Spaß und Wetter ---
    if (b.huepfer !== huepfer) {
      huepfer = b.huepfer;
      extras.federt();
    }
    extras.zeigen(b.extra, uhr, dt, vektor.set(kamera.position.x, 0, kamera.position.z - 9), hier);

    // --- Feuerwerk über dem Hafen, beim Fest über dem Rathaus ---
    if (b.feier > 0 && !ruhig) {
      salve -= dt;
      if (salve <= 0) {
        // Gut eine Rakete je Sekunde, weich verglühend — kein Blitzgewitter.
        salve = 0.85;
        funkeln((fest ? -9 : 47) + z01() * (fest ? 18 : 14), 15 + z01() * 7, (fest ? -70 : -44) + z01() * 8, 60, 6.5, 1.7, 2.4, FARBEN[Math.floor(z01() * 5)]!);
      }
    }
    funken.forEach((q, i) => {
      if (q.alter < q.dauer) {
        q.alter += dt;
        q.vy -= q.schwer * dt;
        const br = Math.max(0, 1 - 1.4 * dt);
        q.vx *= br;
        q.vy *= br;
        q.vz *= br;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        funkenOrt.set(q.alter < q.dauer ? [q.x, q.y, q.z] : [0, -999, 0], i * 3);
      }
    });
    funkenGeo.attributes['position']!.needsUpdate = true;
    flecken.count = fleckNr;
    flecken.instanceMatrix.needsUpdate = true;

    /*
     * --- Kamera ---
     *
     * Feste Blickrichtung, sie dreht sich nicht mit der Figur: Der Stick ist weltbezogen („oben" heißt Norden). Drehte
     * die Kamera mit, verschöbe sich beim Laufen, was „oben" bedeutet, und man könnte nicht mehr gezielt abbiegen.
     * Im Auto rückt sie höher und weiter weg und schaut voraus: Voraussicht ist dort Reaktionszeit.
     */
    const glatt = erstesBild ? 1 : b.redetMit ? 0 : Math.min(1, dt * 6);
    const blickhoehe = b.modus === 'rad' ? Math.min(1, s.y / 9) : 0;
    weit += (({ fuss: 0, auto: 1, boot: 0.9, rad: 0.7, karussell: 0.55 })[b.modus] - weit) * (erstesBild ? 1 : Math.min(1, dt * 3));
    erstesBild = false;
    const voraus = b.imAuto ? b.auto.tempo * 0.3 : b.modus === 'boot' ? s.tempo * 0.35 : 0;
    const zx = s.x + Math.cos(s.blick) * voraus;
    const zz = s.z + Math.sin(s.blick) * voraus;
    kamera.position.x += (zx - kamera.position.x) * glatt;
    kamera.position.z += (zz + 6.3 + weit * 3.9 - kamera.position.z) * glatt;
    kamera.position.y += (s.y + 3.5 + weit * (b.modus === 'rad' ? -1.4 : b.modus === 'karussell' ? 0.5 : 3.7) - kamera.position.y) * glatt;
    kameraZiel.x += (zx - kameraZiel.x) * glatt;
    kameraZiel.y += (s.y + 1.7 - weit * 0.5 - blickhoehe * 1.6 - kameraZiel.y) * glatt;
    kameraZiel.z += (zz - kameraZiel.z) * glatt;
    /*
     * Im Gespräch rückt sie zur Seite und tiefer: Sonst stünde man mit dem Rücken vor dem Gesicht, das gerade spricht.
     */
    const partner = b.redetMit === 'struppi' ? b.hund : b.redetMit ? zone.npcs.find((n) => n.id === b.redetMit) : undefined;
    if (partner) redeOrt.set((s.x + partner.x) / 2, 0, (s.z + partner.z) / 2);
    kamera.position.lerp(vektor.set(redeOrt.x + 2.5, 1.95, redeOrt.z + 3.7), partner ? Math.min(1, dt * 5) : 0);
    if (partner) kameraZiel.lerp(vektor.set(redeOrt.x - 0.15, b.redetMit === 'struppi' ? 0.55 : 0.8, redeOrt.z - 0.3), Math.min(1, dt * 7));
    // Der große Moment gehört dem Leuchtturm: Die Kamera tritt zurück und schaut hinauf.
    if (b.feier > 32 && !partner && Math.hypot(s.x - TURM.x, s.z - TURM.z) < 16) {
      kamera.position.lerp(vektor.set(59.6, 2, -8), Math.min(1, dt * 9));
      kameraZiel.lerp(vektor.set(kamera.aspect > 1 ? 56.6 : 57.9, 7.6, TURM.z), Math.min(1, dt * 9));
    }
    if (fest && b.feier > 24 && !partner) {
      const t = Math.min(1, dt * 3);
      kamera.position.lerp(vektor.set(s.x * 0.3 + (ruhig ? 0 : Math.sin(uhr * 0.25) * 2), 3.1, -37.6), t);
      kameraZiel.lerp(vektor.set(0, 3.4, -53), t);
    }
    kamera.lookAt(kameraZiel);
    kamera.updateMatrixWorld();
    kuppel.position.set(kamera.position.x, 0, kamera.position.z);

    // Der Schattenwürfel wandert in ganzen Schattenpunkten mit, sonst flimmern die Kanten.
    const raster = 52 / 2048;
    const mx = Math.round(s.x / raster) * raster;
    const mz = Math.round((s.z - 7) / raster) * raster;
    sonne.target.position.set(mx, 0, mz);
    sonne.position.set(mx + SONNE.x, SONNE.y, mz + SONNE.z);

    // Das Guckloch: Wo steht der Held im Bild, wie tief, wie groß?
    vektor.set(s.x, s.y + 1, s.z).applyMatrix4(kamera.matrixWorldInverse);
    const tiefe = -vektor.z;
    vektor.applyMatrix4(kamera.projectionMatrix);
    renderer.getDrawingBufferSize(puffer);
    w.uni.uHeld.value.set((vektor.x * 0.5 + 0.5) * puffer.x, (vektor.y * 0.5 + 0.5) * puffer.y, tiefe, ((b.imAuto ? 3.8 : 2.6) / tiefe / Math.tan((kamera.fov * Math.PI) / 360)) * puffer.y * 0.5);

    renderer.info.reset();
    nach.rendern(dt, { tempo: b.imAuto ? Math.max(0, b.auto.tempo / 11.5 - 0.7) * 0.6 : 0, turbo: 0 });
    const info = (globalThis as { __stadtInfo?: Record<string, unknown> }).__stadtInfo;
    if (info) Object.assign(info, { rufe: renderer.info.render.calls, dreiecke: renderer.info.render.triangles, stufe: nach.stufe() });
  };

  const groesseAendern = (breite: number, hoehe: number) => {
    kamera.aspect = breite / hoehe;
    // Im Querformat ist waagerecht Platz genug, dort darf das Bild enger sein.
    kamera.fov = kamera.aspect > 1 ? 50 : 62;
    kamera.updateProjectionMatrix();
    nach.groesse(breite, hoehe);
  };

  const aufraeumen = () => {
    szene.traverse((teil) => {
      const n = teil as THREE.Mesh;
      n.geometry?.dispose();
      const m = n.material as THREE.Material | undefined;
      (m as { map?: THREE.Texture | null } | undefined)?.map?.dispose();
      m?.dispose();
    });
    extras.aufraeumen();
    figurenFreigeben();
    autosFreigeben();
    w.aufraeumen();
    sonne.shadow.dispose();
    nach.aufraeumen();
    // `dispose()` allein gibt den Zeichenkontext nicht frei, und Browser erlauben nur wenige gleichzeitig.
    renderer.forceContextLoss();
    renderer.dispose();
  };
  return { zeichnen, groesseAendern, aufraeumen };
}
