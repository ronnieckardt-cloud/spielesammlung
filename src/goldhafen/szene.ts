import * as THREE from 'three';
import { werkstoffeBauen } from '../abenteuer/oberflaechen';
import { nachbearbeitungBauen } from '../games/laufen/effekte';
import { saatAus } from '../core/rng';
import { KARTE, MEER, N, feldAn, hoehe, inselAn, nr } from './karte';
import { bereit, gebietFelder, mitte, routeFuer, saft, type Abgeleitet, type Bau, type Welt } from './logik';
import { istDa, reichweite } from './gefahr';
import { festPlatz, walOrt } from './laune';
import { helferPlatz } from './feinde';
import { REIHE, erobert, festung, type Gefecht } from './eroberung';
import { schlachtBauen, type Befehl } from './schlacht3d';
import { blattstoff } from './blatt';
import { gehstoff, durchscheinstoff } from './gelenk3d';
import type { GruenModell } from './gruen3d';
import { SCHAF_TAKT } from './tiere3d';
import { ortVon, unterwegs, verkehrTakt, type Fahrt } from './verkehr';
import { TiefenPass } from '../leapcity/tiefe';
import { rauchBauen } from './rauch3d';
import { FELD, epocheFuer, modellBauen, modellFuer, rauchVon, wandelbar, type Modell } from './modelle3d';
import { gelaendeBauen, meerBauen, strassenBauen } from './gelaende3d';
import { NABE } from './epochen3d';
import { PUMPE, RAD_NABE, RAD_R, ROTOR } from './wunder3d';
import { BAU, ZEITEN, WUNDER, type Art, type Epoche } from './waren';

/**
 * Goldhafen — die Darstellung. Bekommt die fertige Welt gereicht und stellt sie dar, kennt keine einzige Spielregel.
 *
 * Alles Gleiche liegt in einem `Schwarm`: ein Zeichenaufruf für hundert Häuser derselben Sorte.
 */
export type Blick = { x: number; z: number; weit: number; /** Nur im Vorspann: Die Kamera steht frei. */ frei?: { von: [number, number, number]; nach: [number, number, number]; fov: number } };
export type Geist = { art: Art; x: number; y: number; ok: boolean; /** Beim Umziehen: so sieht das Gebäude gerade aus. */ wie?: Bau; felder?: readonly number[]; /** Weiße Felder: Hier beginnt eine Straße. */ start?: readonly number[] } | null;
export type Szene = {
  zeichnen: (w: Welt, a: Abgeleitet, b: Blick, geist: Geist, gewaehlt: Bau | null, dt: number, lauf: number) => void;
  groesseAendern: (b: number, h: number) => void;
  /** Bildpunkt zu Feld (mit Bruchteil) und, falls getroffen, dem Gebäude dort. */
  zeigt: (px: number, py: number, w: Welt) => { x: number; y: number; bau: Bau | null; treibgut: boolean };
  boden: (px: number, py: number) => { x: number; z: number };
  bilder: (e: Epoche) => Partial<Record<Art, string>>;
  /** Je Zeitalter ein kleines Straßenbild. */
  zeitbilder: () => string[];
  /** Über dieser Stelle, sonst über dem neuesten Wunderwerk. */
  feuerwerk: (ort?: { x: number; y: number }) => void;
  /** Gleich kommt eine ganz andere Stadt: Nichts wächst aus dem Boden, nichts fährt aus der alten hinüber. */
  wechseln: () => void;
  /** Blaue Pfeile über diesen Gebäuden: Die kann man gerade aufrüsten. */
  hervorheben: (ids: ReadonlySet<number>) => void;
  /** Eine Eroberung ist im Gang, oder `null`. */
  gefecht: (g: Gefecht | null, b?: Befehl) => void;
  /** Lebt die Stadt, oder steht alles still? */
  beleben: (an: boolean) => void;
  aufraeumen: () => void;
};

const WEISS = new THREE.Color(1, 1, 1);
class Schwarm {
  netz: THREE.InstancedMesh;
  private zahl = 0;
  /** `gruen`: Was am Gebäude wächst, braucht seinen eigenen Werkstoff und fährt als zweiter Schwarm mit. */
  private bei?: Schwarm;
  /** Wie weit jede Figur schon gelaufen ist. Daraus rechnet die Grafikkarte Schritte und Räder (`gelenk3d.ts`). */
  private gang?: Float32Array;
  private gangAttr?: THREE.InstancedBufferAttribute;
  constructor(private szene: THREE.Object3D, private geo: THREE.BufferGeometry, private stoff: THREE.Material, private schatten = true, platz = 16, private stueck = false, gruen?: THREE.Material) { this.netz = this.neu(platz); const g = geo.userData['gruen'] as THREE.BufferGeometry | undefined; if (gruen && g) this.bei = new Schwarm(szene, g, gruen, schatten, platz, stueck); }
  private neu(platz: number) {
    const n = new THREE.InstancedMesh(this.geo, this.stoff, platz);
    if (this.geo.userData['geht']) { const alt = this.gang; this.gang = new Float32Array(platz); if (alt) this.gang.set(alt); this.gangAttr = new THREE.InstancedBufferAttribute(this.gang, 1); this.geo.setAttribute('aWeg', this.gangAttr); }
    n.count = 0; n.frustumCulled = this.stueck; n.castShadow = this.schatten; n.receiveShadow = true;
    this.szene.add(n);
    return n;
  }
  leeren() { this.zahl = 0; this.bei?.leeren(); }
  ablegen() { this.netz.dispose(); this.bei?.ablegen(); }
  /** Ohne Weg läuft alles, was kein Lebewesen ist, nach der Uhr: Fahnen, Fackeln, Ruder. */
  dazu(m: THREE.Matrix4, farbe?: THREE.Color, weg = this.geo.userData['uhr'] ? -1 : 0) {
    this.bei?.dazu(m, farbe);
    if (this.zahl >= this.netz.instanceMatrix.count) {
      const alt = this.netz;
      this.netz = this.neu(alt.instanceMatrix.count * 2);
      (this.netz.instanceMatrix.array as Float32Array).set(alt.instanceMatrix.array as Float32Array);
      if (alt.instanceColor) { this.netz.setColorAt(0, WEISS); (this.netz.instanceColor!.array as Float32Array).set(alt.instanceColor.array as Float32Array); }
      this.szene.remove(alt); alt.dispose();
    }
    if (farbe || this.netz.instanceColor) this.netz.setColorAt(this.zahl, farbe ?? WEISS);
    if (this.gang) this.gang[this.zahl] = weg < 0 && weg !== -1 && weg !== -2 ? (weg % 5000) + 5000 : weg % 5000;
    this.netz.setMatrixAt(this.zahl++, m);
  }
  fertig() { this.bei?.fertig(); this.netz.count = this.zahl; this.netz.visible = this.zahl > 0; this.netz.instanceMatrix.needsUpdate = true; if (this.gangAttr) this.gangAttr.needsUpdate = true; if (this.netz.instanceColor) this.netz.instanceColor.needsUpdate = true; if (this.stueck && this.zahl) this.netz.computeBoundingSphere(); }
}

/** Kleidung und Lack in den Farben der Zeit. Jede Figur behält ihre. */
const KLEIDER = ['#7a3f34', '#3f6178', '#5f7a3f', '#b8862f', '#6a4a6e', '#2f6a62', '#a85a3a', '#45507a', '#8a6a48', '#a34a5a', '#4a6f8f', '#c2a25a'].map((f) => new THREE.Color(f));
const LACKE = ['#a8322a', '#2f6a9a', '#e6e4dc', '#2b2f36', '#d99a2a', '#3f7a5a', '#8d979c', '#7a2f4a', '#e8742f'].map((f) => new THREE.Color(f));
/** Die meisten Schafe sind cremeweiß, ab und zu ist ein braunes oder schwarzes dabei. */
const WOLLE = ['#f1ebdc', '#e9e0cc', '#f5f1e6', '#ded2ba', '#efe7d6', '#f1ebdc', '#e6dcc6', '#8a6a4c', '#f3eee0', '#4a403a', '#e9e0cc'].map((f) => new THREE.Color(f));
const kleid = (i: number) => KLEIDER[(i * 7 + (i >> 2)) % KLEIDER.length]!;
const lack = (i: number) => LACKE[(i * 5 + (i >> 3)) % LACKE.length]!;
const KARREN_GR = 1;
const streu = (a: number, b: number, k = 0) => saatAus(a, b, k) / 4294967296;
/** Blick von vorn rechts oben, immer aus derselben Richtung. */
const RICHTUNG = new THREE.Vector3(0.62, 1.02, 0.78).normalize();

/** Sieben Farben als halber Ring, an den Rändern weich. */
function regenbogenBauen(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const [innen, aussen, n, m] = [46, 58, 72, 14];
  const [ort, farbe, reihe]: [number[], number[], number[]] = [[], [], []];
  const f = new THREE.Color();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const [w, u] = [(i / n) * Math.PI, j / m];
    const r = innen + (aussen - innen) * u;
    ort.push(Math.cos(w) * r, Math.sin(w) * r, 0);
    f.setHSL(0.78 - u * 0.78, 0.95, 0.55); f.multiplyScalar(Math.sin(u * Math.PI) * Math.min(1, Math.sin(w) * 3)); farbe.push(f.r, f.g, f.b);
    if (i < n && j < m) { const a = i * (m + 1) + j; reihe.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3)); g.setIndex(reihe);
  const k = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, depthTest: false }));
  k.visible = false; k.renderOrder = 8; k.frustumCulled = false;
  return k;
}

export function szeneBauen(leinwand: HTMLCanvasElement, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.info.autoReset = false;
  const szene = new THREE.Scene();
  const w3 = werkstoffeBauen();
  const gruenstoff = blattstoff(w3.uni);
  const lebt = gehstoff(w3.ding);
  const durch = durchscheinstoff(w3.ding);
  const stoffVon = (g: THREE.BufferGeometry) => (g.userData['blatt'] ? gruenstoff : g.userData['geht'] ? lebt : w3.ding);
  {
    // Helle und warme Flecken auf dem Boden, damit die Wiese nicht wie ein Teppich aussieht.
    const K = 128;
    const d = new Uint8Array(K * K * 4);
    for (let i = 0; i < K * K; i++) { const [x, y] = [(i % K) / K, Math.floor(i / K) / K]; const q = 0.5 + 0.25 * Math.sin(x * 25.1 + Math.sin(y * 18.8) * 2) + 0.25 * Math.sin(y * 31.4 + Math.sin(x * 12.6) * 3); d.set([238 + q * 17, q * 90, 0, 255], i * 4); }
    const t = new THREE.DataTexture(d, K, K);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    w3.uni.uBoden.value = t;
  }
  const dunst = new THREE.Color('#bcd9e0');
  szene.background = dunst;
  szene.fog = new THREE.Fog(dunst, 190, 460);
  const kamera = new THREE.PerspectiveCamera(32, 1, 4, 700);
  const grund = new THREE.HemisphereLight(0xdcecff, 0x9c8a62, 1.55);
  const sonne = new THREE.DirectionalLight(0xffedd0, 3);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  sonne.shadow.bias = -0.0007; sonne.shadow.normalBias = 0.07; sonne.shadow.radius = 2.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  szene.add(grund, sonne, sonne.target);

  /** Modelle entstehen erst, wenn ihr Zeitalter dran ist. Alle fünf auf einmal kosteten beim Laden nur Zeit und Speicher. */
  const koerper = new Map<string, THREE.BufferGeometry>();
  const name = (m: Modell, e: Epoche, fern = false) => `${m}${fern ? '~' : ''}${epocheFuer(m, e) && wandelbar(m) ? `@${epocheFuer(m, e)}` : ''}`;
  const geo = (m: Modell, e: Epoche = 0, fern = false) => { const k = name(m, e, fern); let g = koerper.get(k); if (!g) { koerper.set(k, (g = modellBauen(m, wandelbar(m) ? epocheFuer(m, e) : 0, fern))); g.computeBoundingBox(); } return g; };
  const hochVon = (art: Art, stufe: number, id: number, e: Epoche) => geo(modellFuer(art, stufe, id), e).boundingBox!.max.y;
  const schwarm = new Map<string, Schwarm>();
  const S = (m: Modell, e: Epoche = 0, fern = false) => { const k = name(m, e, fern); let s = schwarm.get(k); if (!s) schwarm.set(k, (s = new Schwarm(szene, geo(m, e, fern), stoffVon(geo(m, e, fern)), m !== 'pfeil' && m !== 'ruf', 16, false, gruenstoff))); return s; };

  const land = new THREE.Mesh(gelaendeBauen(), w3.ding);
  land.receiveShadow = true;
  szene.add(land);
  const meer = meerBauen(w3.uni);
  szene.add(meer.netz);
  const strasse = new THREE.Mesh(new THREE.BufferGeometry(), w3.ding);
  strasse.receiveShadow = true; strasse.frustumCulled = false;
  szene.add(strasse);

  // --- Vorschau beim Bauen: durchsichtiges Modell, Felder darunter, Umkreis ---
  const geistStoff = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.82, emissive: 0x000000 });
  const geistNetz = new THREE.Mesh(geo('haus0a'), geistStoff);
  geistNetz.visible = false; geistNetz.renderOrder = 5;
  const kachel = (deck: number) => new THREE.InstancedMesh(new THREE.PlaneGeometry(FELD * 0.94, FELD * 0.94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: deck, depthWrite: false, toneMapped: false }), 420);
  const kacheln = kachel(0.45);
  kacheln.frustumCulled = false; kacheln.renderOrder = 4; kacheln.count = 0;
  const ringStoff = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2), ringStoff);
  ring.visible = false; ring.renderOrder = 4;
  const welleStoff = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, depthWrite: false, toneMapped: false });
  const welle = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 96).rotateX(-Math.PI / 2), welleStoff);
  welle.visible = false; welle.renderOrder = 6;
  szene.add(geistNetz, kacheln, ring, welle);

  // --- Rauch und Feuerwerk ---
  const kugel = new THREE.IcosahedronGeometry(1, 1);
  const rauch = rauchBauen(700);
  const funken = new THREE.InstancedMesh(kugel, new THREE.MeshBasicMaterial({ toneMapped: false }), 420);
  funken.frustumCulled = false; funken.visible = false;
  /** Wasser: Strahlen der Wachtürme, Eimer, Spritzer. Und die Flammen, die davon ausgehen. */
  const tropfen = new THREE.InstancedMesh(kugel, new THREE.MeshLambertMaterial({ color: 0xbfe9f7, emissive: 0x2f7f9f, transparent: true, opacity: 0.88 }), 420);
  const flammen = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1.6, 7).translate(0, 0.7, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 120);
  const regen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 2.8, 0.14), new THREE.MeshBasicMaterial({ color: 0xcfe2ec, transparent: true, opacity: 0.5, depthWrite: false }), 700);
  for (const q of [tropfen, flammen, regen]) { q.frustumCulled = false; q.count = 0; }
  regen.renderOrder = 7;
  let grau = 0;
  szene.add(rauch.netz, funken, tropfen, flammen, regen);
  let feuer = -1; let feuerOrt: { x: number; y: number } | null = null;
  /** Blütenblätter, Konfetti und Glühwürmchen: ein Schwarm für alles, was durch die Luft treibt. */
  const blatt = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 420);
  const wurm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xe8ff8a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 260);
  for (const q of [blatt, wurm]) { q.frustumCulled = false; q.count = 0; szene.add(q); }
  wurm.renderOrder = 6;
  const bogen = regenbogenBauen(); szene.add(bogen);
  let [bluehtAuf, daemmert] = [0, 0];
  /** Himmel mit Wolken, Sonne und Sternen. Im Spiel schaut man immer nach unten, gebaut wird er deshalb erst für den Vorspann. */
  let himmel: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> | null = null;
  const himmelBauen = () => {
    himmel = new THREE.Mesh(new THREE.SphereGeometry(480, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { uRand: { value: new THREE.Color() }, uOben: { value: new THREE.Color() }, uSonne: { value: new THREE.Color() }, uNacht: { value: 0 }, uZeit: { value: 0 } },
      vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 v; uniform vec3 uRand, uOben, uSonne; uniform float uNacht, uZeit;
        float w(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(w(i), w(i + vec2(1., 0.)), f.x), mix(w(i + vec2(0., 1.)), w(i + vec2(1.)), f.x), f.y); }
        float wolke(vec2 p) { return r(p) * .5 + r(p * 2.1 + 3.) * .27 + r(p * 4.3 + 7.) * .14 + r(p * 8.7) * .09; }
        void main() { vec3 d = normalize(v); float h = max(d.y, 0.);
          vec3 c = mix(uRand, uOben, pow(smoothstep(0., .62, h), .6));
          float s = max(dot(d, normalize(vec3(-.72, .2, -.62))), 0.);
          c += uSonne * (pow(s, 6.) * .28 + pow(s, 60.) * .35);
          vec2 p = d.xz / (h + .16) * 1.5 + vec2(uZeit * .012, 0.);
          float n = wolke(p); float dicht = smoothstep(.5, .74, n) * smoothstep(.015, .16, h);
          float licht = clamp(.62 + (n - wolke(p + vec2(-.16, -.12))) * 2.6, 0., 1.);
          vec3 wo = mix(mix(uRand, uOben, .45) * .86, vec3(1., .985, .96) * mix(vec3(1.), uSonne + .55, .5), licht);
          c = mix(c, wo * mix(1., .3, uNacht), dicht * mix(.92, .5, uNacht));
          vec2 q = vec2(atan(d.x, d.z) * 70., d.y * 90.); float st = step(.985, w(floor(q))) * smoothstep(.42, .1, length(fract(q) - .5));
          c += vec3(.9, .95, 1.) * st * uNacht * (1. - dicht) * smoothstep(.04, .3, h);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    himmel.frustumCulled = false; himmel.renderOrder = -5; szene.add(himmel);
  };

  /** Das Gerät ist mit dem vollen Bild überfordert: Gebäude ohne Kleinteile. */
  let schlicht = false; let schaden = '';
  // In Ecken, unter Traufen und zwischen Häusern kommt wenig Himmel an, dort wird es dunkler. Erst das stellt die Häuser fest auf den Boden.
  const ECKEN = { ort: new THREE.Vector3(0, 1, 0), farbe: new THREE.Color(0, 0, 0), kraft: 0, dunkel: 0.9 };
  const nach = nachbearbeitungBauen(renderer, szene, kamera, (s) => { sonne.castShadow = s >= 2; if (schlicht !== s < 2) { schlicht = s < 2; schaden = '-'; } }, ruhig, '__goldQualitaet', { staerke: 0.22, schwelle: 1.25, vignette: 0.22, fluessig: true, nachSzene: () => new TiefenPass(kamera, ECKEN) });

  // --- Bäume: feste Plätze, wer überbaut wird, fehlt einfach ---
  const baeume: { feld: number; in: Schwarm; mat: THREE.Matrix4; farbe?: THREE.Color }[] = [];
  /** Kein Baum hat genau das Grün seines Nachbarn: mal wärmer, mal kühler, mal dunkler, in Flecken wie im echten Wald. */
  const gruen = (x: number, y: number, k: number) => { const [a, w] = [streu(x, y, 90 + k), Math.sin(x * 0.31 + 1) * Math.cos(y * 0.27)]; const h = 0.82 + a * 0.34; return new THREE.Color(h * (1.02 + w * 0.16 + (a - 0.5) * 0.2), h * (1 + w * 0.03), h * (0.95 - w * 0.12)); };
  const KLEIN = new Set<Modell>(['grasbusch', 'blume0', 'blume1', 'blume2', 'schilf', 'brocken', 'strauch', 'lavendel', 'pilz', 'farn']);
  /** Wald in Stücken von zwölf Feldern: Was nicht im Bild ist, wird gar nicht erst gezeichnet. */
  const wald = new Map<string, Schwarm>();
  const waldstueck = (m: Modell, x: number, y: number) => { const k = `${m}${Math.floor(x / 12)},${Math.floor(y / 12)}`; let q = wald.get(k); if (!q) wald.set(k, (q = new Schwarm(szene, geo(m), stoffVon(geo(m)), !KLEIN.has(m), 32, true))); return q; };
  const [M, Q, P, G] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const HOCH = new THREE.Vector3(0, 1, 0);
  const stell = (x: number, y: number, z: number, dreh = 0, gr = 1, hoch = gr) => M.compose(P.set(x, y, z), Q.setFromAxisAngle(HOCH, dreh), G.set(gr, hoch, gr));
  /** Im Wald stehen immer ein paar Bäume derselben Sorte beisammen. */
  const ART: Modell[] = ['baum0', 'tanne', 'buche', 'baum1', 'kiefer'];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = nr(x, y);
    const f = KARTE.feld[i]!;
    const sued = inselAn(x, y) === 2;
    const n = f === 'wald' ? 3 : f === 'strand' && sued && streu(x, y, 21) > 0.9 ? 1 : f === 'gras' && streu(x, y, 22) > 0.965 ? 1 : f === 'berg' && streu(x, y, 23) > 0.82 && hoehe(x + 0.5, y + 0.5) < 5 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const [a, b, c] = [streu(x, y, 30 + k), streu(x, y, 40 + k), streu(x, y, 50 + k)];
      // Drei Gesellschaften: Palmen im Süden, Nadelwald am Berg, Mischwald daheim, an dessen Rand Birken und Obstbäume.
      const licht = f === 'gras' || (feldAn(x + 1, y) === 'gras' || feldAn(x, y + 1) === 'gras');
      const m: Modell = sued ? (c > 0.3 ? 'palme' : 'baum1') : f === 'berg' || inselAn(x, y) === 1 ? (c > 0.42 ? 'tanne' : c > 0.18 ? 'kiefer' : 'baum2') : licht && c < 0.16 ? (a > 0.5 ? 'baum3' : 'baum4') : licht && c < 0.36 ? 'baum2' : ART[(Math.floor(streu(x >> 2, y >> 2, 17) * 3) + (c > 0.72 ? 1 : 0) + (c > 0.9 ? 1 : 0)) % 5]!;
      const [px, pz] = [x + 0.25 + a * 0.5 + (n > 1 ? (k - 1) * 0.3 : 0), y + (n > 1 ? ((k * 0.37 + b * 0.62) % 1) * 0.92 + 0.04 : 0.2 + b * 0.6)];
      baeume.push({ feld: i, in: waldstueck(m, x, y), farbe: m === 'baum3' || m === 'baum4' ? undefined : gruen(x, y, k), mat: stell(px * FELD, hoehe(px, pz) - 0.05, pz * FELD, a * 6, (k === 2 && n > 1 ? 0.5 : 0.85) + b * 0.45, (k === 2 && n > 1 ? 0.45 : 0.82) + streu(x, y, 55 + k) * 0.5).clone() });
    }
  }

  /** Rehe am Waldrand, dort wo Wiese an Wald grenzt. */
  const rehe: number[] = [];
  for (let i = 0; i < N * N; i++) { const [x, y] = [i % N, Math.floor(i / N)]; if (KARTE.feld[i] === 'gras' && inselAn(x, y) !== 2 && x > 0 && y > 0 && [nr(x - 1, y), nr(x, y - 1)].some((j) => KARTE.feld[j] === 'wald') && streu(x, y, 88) > 0.95) rehe.push(i); }
  // Büschel, Blumen, Steine und Schilf. Sie verschwinden, wo gebaut wird.
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = nr(x, y);
    const f = KARTE.feld[i]!;
    const nass = f === 'wasser' && KARTE.tiefe[i]! > -1.4;
    if (f !== 'gras' && f !== 'strand' && f !== 'wald' && !nass) continue;
    // Blumen wachsen in Flecken, nicht gleichmäßig verstreut.
    const bunt = Math.sin(x * 0.55 + Math.sin(y * 0.41) * 2) * Math.cos(y * 0.47 + 1.3);
    const n = f === 'gras' ? (bunt > 0.35 ? 4 : 2) : f === 'wald' ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const [a, b, c] = [streu(x, y, 60 + k), streu(x, y, 70 + k), streu(x, y, 80 + k)];
      const m: Modell | null = f === 'gras' ? (bunt > 0.35 && k ? (['blume0', 'blume1', 'blume2', 'lavendel'] as const)[Math.floor(streu(x >> 2, y >> 2, 9) * 4)]! : c > 0.95 ? 'brocken' : c > 0.87 ? 'strauch' : c > 0.3 ? 'grasbusch' : null) : f === 'wald' ? (inselAn(x, y) === 2 ? (c > 0.6 ? 'farn' : null) : c > 0.86 ? 'grasbusch' : c > 0.5 ? 'farn' : c > 0.4 ? 'strauch' : c < 0.035 ? 'totholz' : c < 0.09 ? 'pilz' : null) : nass ? (c > 0.86 ? 'brocken' : null) : c > 0.93 ? 'brocken' : c < 0.13 && KARTE.tiefe[i]! < 0.7 ? 'schilf' : null;
      if (!m) continue;
      const [px, pz] = [x + a, y + b];
      baeume.push({ feld: i, in: waldstueck(m, x, y), farbe: m === 'brocken' || m === 'totholz' || m.startsWith('blume') || m === 'lavendel' ? undefined : gruen(x, y, 5 + k), mat: stell(px * FELD, hoehe(px, pz) - 0.03, pz * FELD, c * 40, (m === 'brocken' ? 0.7 + a * 1.1 : 1.15 + b * 0.7)).clone() });
    }
  }
  // Weicher dunkler Saum, wo Häuser und Bäume den Boden berühren. Ohne ihn stehen sie wie ausgeschnitten auf der Wiese.
  const saumBild = (() => { const k = 64; const d = new Uint8Array(k * k * 4); for (let i = 0; i < k * k; i++) { const [u, v] = [Math.abs((i % k) + 0.5 - k / 2) / (k / 2), Math.abs(Math.floor(i / k) + 0.5 - k / 2) / (k / 2)]; const r = Math.hypot(Math.max(0, u - 0.62), Math.max(0, v - 0.62)) / 0.38; d.set([18, 24, 12, Math.round(150 * Math.pow(Math.max(0, 1 - r), 1.7))], i * 4); } const t = new THREE.DataTexture(d, k, k); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
  const saum = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: saumBild, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), 900);
  saum.frustumCulled = false; saum.count = 0; saum.renderOrder = 1;
  // Lichtpfützen unter den Laternen, nur nachts.
  const scheinBild = (() => { const k = 64; const d = new Uint8Array(k * k * 4); for (let i = 0; i < k * k; i++) { const r = Math.hypot((i % k) + 0.5 - k / 2, Math.floor(i / k) + 0.5 - k / 2) / (k / 2); const h = Math.round(255 * Math.pow(Math.max(0, 1 - r), 2)); d.set([h, h, h, 255], i * 4); } const t = new THREE.DataTexture(d, k, k); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const scheinStoff = new THREE.MeshBasicMaterial({ map: scheinBild, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
  const schein = new THREE.InstancedMesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), scheinStoff, 260);
  schein.frustumCulled = false; schein.count = 0; schein.renderOrder = 2; schein.visible = false;
  szene.add(saum, schein);

  // --- Zeitalter: Beim Wechsel läuft ein Ring vom Kontor aus durch die Stadt, und was er berührt, baut sich um ---
  let zeitalter: Epoche = 0;
  let wandel: { von: Epoche; seit: number } | null = null;
  const WANDEL_TEMPO = 9;
  let kern = { x: 0, y: 0 };
  /** Jedes Haus zeigt sein eigenes Zeitalter. Wer zurückreist, sieht es höchstens so alt, wie er gerade schaut. */
  const epocheVon = (b: Bau): Epoche => { const jetzt = Math.min(b.zeit, zeitalter) as Epoche; if (!wandel) return jetzt; const m = mitte(b); return b.insel === 0 && Math.hypot(m.x - kern.x, m.y - kern.y) > (zeit - wandel.seit) * WANDEL_TEMPO ? (Math.min(b.zeit, wandel.von) as Epoche) : jetzt; };
  let hervor: ReadonlySet<number> = new Set();

  let fassung = -1;
  /** Wann ein Gebäude zum ersten Mal zu sehen war: Neue wachsen kurz aus dem Boden. */
  const geboren = new Map<string, number>();
  let zeit = 0;
  let waechst = 0;
  let ersteRunde = true;
  let hausWege: number[][] = [];
  const fahrten: Fahrt[] = []; let laufVor = 0;
  const furche = new Map<number, { von: number; n: number; quer: boolean }>();
  const beweglich = new Set<Modell>(['spritzer', 'schild', 'laeufer', 'kraehentuch', 'fahnenlast', 'turmbanner', 'stadttuch', 'stadtlast', 'stadtbanner', 'turmzu', 'wasserbombe', 'raeuber0', 'raeuber1', 'pflug', 'raubboot', 'beutesack', 'fluegel', 'mensch0', 'mensch1', 'mensch2', 'mensch3', 'mensch4', 'mensch5', 'mensch6', 'mensch7', 'karren', 'ladung', 'schiff', 'haendlerschiff', 'boot', 'treibgut', 'pfeil', 'ruf', 'schaf', 'schafFrisst', 'lamm', 'reh0', 'reh1', 'pkw0', 'pkw1', 'pkw2', 'pkw3', 'flieger', 'moewe', 'taube', 'taubeWeiss', 'rad', 'gondel', 'rotor', 'pumpe', 'kabine', 'axt', 'hacke', 'faellbaum', 'stumpf', 'zeitpfeil', 'wimpel', 'festmitte', 'wal']);
  /** Weit herausgezoomt laufen einfachere Figuren herum. Bei rund sechzig Metern sieht man keinen Unterschied mehr. */
  let fern = false;
  const L = (m: Modell, e: Epoche = 0) => S(m, e, fern);
  const istBewegt = (k: string) => beweglich.has(k.split(/[@~]/)[0] as Modell);

  /** Wo Krähe sein Lager hat, wächst kein Baum. */
  let gerodet: ReadonlySet<number> = new Set();
  function waldBauen(w: Welt, a: Abgeleitet) {
    for (const q of wald.values()) q.leeren();
    gerodet = new Set(REIHE.flatMap((i) => (erobert(w, i) ? [] : [...festung(i).felder])));
    for (const b of baeume) if (!gerodet.has(b.feld) && !a.belegt[b.feld] && !w.wege.has(b.feld)) b.in.dazu(b.mat, b.farbe);
    for (const q of wald.values()) q.fertig();
  }
  /** Häuser, Felder und Laternen stehen nur im Speicher der Grafikkarte, wenn sie im Bild sein können. Wer die Kamera schiebt, bekommt alle paar Meter eine neue Auswahl. */
  let sicht = { x: 0, z: 0, r: 0 };
  const sichtbar = (x: number, z: number, rand = 0) => Math.hypot(x - sicht.x, z - sicht.z) < sicht.r + rand;
  /** Wie weit der Wind eine Wolke schon getragen hat. Alle treiben gemeinsam, jede schlingert ein wenig für sich. */
  const wind = (t: number, k: number, uhr: number) => t * t * 3.4 + t * 1.5 + Math.sin(t * 6 + uhr * 0.5 + k * 0.8) * 0.3 * t;
  /** Fünf Felder Rand: Schatten und schnelle Wagen sollen nicht am Bildrand aufspringen. */
  const imBild = (i: number) => sichtbar(((i % N) + 0.5) * FELD, (Math.floor(i / N) + 0.5) * FELD, 5);
  const [RUINE, DUERR] = [new THREE.Color(0.42, 0.38, 0.36), new THREE.Color(0.74, 0.58, 0.44)];
  /** Das Korn wächst: Saat, grüne Halme, lange reif, dann ein Stoppelfeld. Jeder Hof ist woanders im Jahr. */
  const KORN = [0, 1, 1, 2, 2, 2, 2, 3];
  const ZAUN = [[0, -1, 0], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, Math.PI / 2]] as const;
  let ernte = 0;
  function aufbauen(w: Welt, a: Abgeleitet) {
    const duerr = istDa(w, 'ernte') ? DUERR : undefined;
    for (const [k, q] of schwarm) if (!istBewegt(k)) q.leeren();
    let dunkel = 0;
    const da = new Set<string>();
    waechst = 0;
    schlacht.lager(w, a, zeitalter, schlicht);
    for (const b of w.bauten) {
      const e = epocheVon(b);
      const key = `${b.id}-${b.stufe}-${e}`;
      da.add(key);
      if (!geboren.has(key)) geboren.set(key, ersteRunde ? -9 : zeit);
      const alter = Math.min(1, (zeit - geboren.get(key)!) / 0.45);
      if (alter < 1) waechst++;
      const s = ruhig || alter >= 1 ? 1 : 1 - Math.pow(1 - alter, 3) + Math.sin(alter * Math.PI) * 0.12;
      const m = mitte(b);
      if (!sichtbar(m.x * FELD, m.y * FELD, WUNDER[b.art] ? 25 : 0)) continue;
      if (dunkel < 900 && b.art !== 'garten') saum.setMatrixAt(dunkel++, M.compose(P.set(m.x * FELD + 0.25, 0.035, m.y * FELD - 0.15), Q.identity(), G.set(BAU[b.art].b * FELD + 2.3, 1, BAU[b.art].t * FELD + 2.3)));
      if (b.kaputt) { Q.setFromEuler(new THREE.Euler(0.035, 0, b.id % 2 ? 0.05 : -0.05)); S(modellFuer(b.art, b.stufe, b.id), e, schlicht).dazu(M.compose(P.set(m.x * FELD, -0.05, m.y * FELD), Q, G.set(1, 0.95, 1)), RUINE, -2); continue; }
      S(modellFuer(b.art, b.stufe, b.id), e, schlicht).dazu(stell(m.x * FELD, 0, m.y * FELD, 0, 0.7 + 0.3 * Math.min(1, s), Math.max(0.02, s)), undefined, b.pause || (BAU[b.art].gruppe === 'waren' && !a.tuer.has(b.id)) ? -2 : -1);
    }
    for (const k of geboren.keys()) if (!da.has(k)) geboren.delete(k);
    const erstes = new Map<number, number>();
    a.gebiet.forEach((id, i) => { if (id && !erstes.has(id) && streu(i, id, 2) > 0.6) erstes.set(id, i); });
    a.gebiet.forEach((id, i) => {
      const b = id ? a.finde.get(id) : undefined;
      if (!b || !sichtbar((i % N) * FELD, Math.floor(i / N) * FELD)) return;
      if (b.art !== 'hof' && b.art !== 'plantage' && b.art !== 'kakaogarten') return;
      const [x, y] = [i % N, Math.floor(i / N)];
      const [px, pz] = [(x + 0.5) * FELD, (y + 0.5) * FELD];
      const stand = b.art === 'hof' ? KORN[(ernte + b.id * 3) % KORN.length]! : 0;
      S(b.art === 'hof' ? (`korn${stand}` as GruenModell) : b.art === 'plantage' ? 'gewuerzfeld' : 'kakaofeld').dazu(stell(px, 0, pz, b.art === 'hof' && b.id % 2 ? Math.PI / 2 : 0, 1, duerr ? 0.62 : 0.92 + streu(x, y, 7) * 0.2), duerr);
      const e = epocheVon(b);
      // Ein Zaun rings um das ganze Feld, nicht um jedes Stück davon.
      for (const [dx, dy, w] of ZAUN) { const j = nr(x + dx, y + dy); if (a.gebiet[j] !== id && !a.belegt[j]) S('feldzaun', e).dazu(stell(px + dx * 1.44, 0, pz + dy * 1.44, w, 1)); }
      if (b.art === 'hof' && stand === 3 && streu(x, y, 3) > 0.35) S('erntehaufen', e).dazu(stell(px + (streu(x, y, 4) - 0.5) * 1.4, 0.05, pz + (streu(x, y, 5) - 0.5) * 1.4, i, 1));
      if (i === erstes.get(id) && b.art !== 'kakaogarten' && e < 4) S('vogelscheuche').dazu(stell(px + 0.3, 0.05, pz - 0.2, 0.5 + (id % 3) * 0.2, 1.1));
    });
    // Laternen am Straßenrand, immer an einer freien Kante.
    let lampen = 0;
    for (const i of w.wege) {
      const [x, y] = [i % N, Math.floor(i / N)];
      const was = (x * 2 + y * 3) % 7;
      if ((was && was !== 3 && was !== 5) || lampen >= 260 || !sichtbar(x * FELD, y * FELD) || hoehe(x + 0.5, y + 0.5) < -0.02) continue;
      const kante = ([[0, -1], [-1, 0], [0, 1], [1, 0]] as const).find(([p, q]) => !w.wege.has(nr(x + p, y + q)));
      if (!kante) continue;
      const [lx, lz] = [(x + 0.5 + kante[0] * 0.41) * FELD, (y + 0.5 + kante[1] * 0.41) * FELD];
      if (was) { if ((x + y) % 2) S(`zier${Math.floor(streu(x, y, 61) * 4)}` as Modell, zeitalter).dazu(stell(lx, 0.05, lz, Math.atan2(-kante[0], -kante[1]), 1)); continue; }
      S('laterne', zeitalter).dazu(stell(lx, 0.05, lz, Math.atan2(kante[1], -kante[0]), 1), undefined, -1);
      schein.setMatrixAt(lampen++, stell(lx, 0.13, lz));
    }
    schein.count = lampen; schein.instanceMatrix.needsUpdate = true;
    saum.count = dunkel; saum.instanceMatrix.needsUpdate = true;
    for (const [k, q] of schwarm) if (!istBewegt(k)) q.fertig();
    ersteRunde = false;
  }
  function wegeAufbauen(w: Welt, a: Abgeleitet) {
    eigene.clear();
    a.gebiet.forEach((id, i) => { if (id) { const q = eigene.get(id); if (q) q.push(i); else eigene.set(id, [i]); } });
    // Auf der längsten Reihe jedes Ackers fährt der Pflug hin und her.
    furche.clear();
    for (const [id, f] of eigene) {
      if (a.finde.get(id)?.art !== 'hof') continue;
      const da = new Set(f);
      let beste: { von: number; n: number; quer: boolean } | undefined;
      for (const i of f) for (const [d, quer] of [[1, false], [N, true]] as const) { if (da.has(i - d)) continue; let n = 1; while (da.has(i + d * n)) n++; if (n > 1 && n > (beste?.n ?? 0)) beste = { von: i, n, quer }; }
      if (beste) furche.set(id, beste);
    }
    strasse.geometry.dispose();
    strasse.geometry = strassenBauen(w.wege, zeitalter);
    hausWege = w.bauten.flatMap((b) => {
      const t = a.tuer.get(b.id);
      if (b.art !== 'haus' || t === undefined) return [];
      const weg = [t];
      while (a.weit[weg[weg.length - 1]!]! > 0 && weg.length < 60) weg.push(a.naechstes[weg[weg.length - 1]!]!);
      return weg.length > 2 ? [weg] : [];
    });
  }
  /** Stelle auf einem Weg von Feld zu Feld, mit Blickrichtung. `seite` hält Fußgänger am Rand. */
  function aufWeg(weg: readonly number[], t: number, zurueck: boolean, seite: number, gr = 1.15) {
    const i = Math.max(0, Math.min(weg.length - 2, Math.floor(t)));
    const [p, q] = [weg[i]!, weg[i + 1] ?? weg[i]!];
    const k = weg.length < 2 ? 0 : Math.max(0, Math.min(1, t - i));
    const [dx, dy] = [(q % N) - (p % N), Math.floor(q / N) - Math.floor(p / N)];
    const r = zurueck ? -1 : 1;
    const [x, y] = [(p % N) + 0.5 + dx * k - dy * r * seite, Math.floor(p / N) + 0.5 + dy * k + dx * r * seite];
    return stell(x * FELD, Math.min(0, hoehe(x, y)) + 0.08, y * FELD, Math.atan2(dx * r, dy * r), gr);
  }
  const seePos = (p: readonly number[], weit: number) => {
    let rest = weit;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay, bx, by] = [p[i]! % N, Math.floor(p[i]! / N), p[i + 1]! % N, Math.floor(p[i + 1]! / N)];
      const l = Math.hypot(bx - ax, by - ay);
      if (rest <= l || i === p.length - 2) { const k = Math.min(1, rest / l); return { x: ax + 0.5 + (bx - ax) * k, y: ay + 0.5 + (by - ay) * k, w: Math.atan2(bx - ax, by - ay) }; }
      rest -= l;
    }
    return null;
  };
  /** Schiffe drehen weich, statt an jedem Knick umzuspringen. */
  const kurs = new Map<string, number>();
  const schaukeln = (name: string, x: number, y: number, ziel: number, dt: number, gr = 1) => {
    const alt = kurs.get(name) ?? ziel;
    const d = Math.atan2(Math.sin(ziel - alt), Math.cos(ziel - alt));
    const w = alt + d * Math.min(1, dt * 1.2);
    kurs.set(name, w);
    const t = ruhig ? 0 : zeit;
    Q.setFromEuler(new THREE.Euler(Math.sin(t * 0.9 + x) * 0.025, w, Math.sin(t * 0.7 + y) * 0.045, 'YXZ'));
    return M.compose(P.set(x * FELD, MEER + Math.sin(t * 1.1 + x) * 0.07, y * FELD), Q, G.set(gr, gr, gr));
  };
  const SCHIFF_GR: Record<Epoche, number> = { [-2]: 1.1, [-1]: 1, 0: 1, 1: 0.92, 2: 0.95, 3: 0.95, 4: 0.95 };
  /** Wie viele Haushalte einen Wagen haben. */
  const WAGEN: Record<Epoche, number> = { [-2]: 0.1, [-1]: 0.2, 0: 0.16, 1: 0.3, 2: 0.5, 3: 0.8, 4: 0.8 };
  let haendlerWeg: { x: number; y: number; w: number } | null = null;

  /** Kielwasser: ein helles V hinter allem, was fährt. */
  let wellen = 0;
  let ohneZeichen = false;
  const gischtBild = (() => { const [k, l] = [64, 128]; const d = new Uint8Array(k * l * 4); for (let i = 0; i < k * l; i++) { const [u, v] = [Math.abs((i % k) + 0.5 - k / 2) / (k / 2), 1 - Math.floor(i / k) / l]; const arm = Math.exp(-Math.pow((u - (0.16 + v * 0.72)) / (0.05 + v * 0.09), 2)); const mitteQ = Math.exp(-Math.pow(u / (0.14 + v * 0.16), 2)) * 0.65; const riss = 0.55 + 0.45 * Math.sin(v * 46 + Math.sin(u * 17) * 2) * Math.sin(u * 23 + v * 9); d.set([236, 246, 246, Math.round(255 * Math.min(1, (arm + mitteQ) * riss * Math.pow(1 - v, 0.8) * Math.min(1, v * 14)))], i * 4); } const t = new THREE.DataTexture(d, k, l); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
  const gischt = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: gischtBild, transparent: true, depthWrite: false, opacity: 0.8 }), 40);
  gischt.frustumCulled = false; gischt.count = 0; gischt.renderOrder = 2; szene.add(gischt);
  /** `lang` ist die Länge des Schiffs, das V beginnt am Bug und läuft weit nach hinten. */
  const kielwasser = (x: number, y: number, dreh: number, lang: number, breit: number) => { if (wellen >= 40) return; const z = lang * 1.7; gischt.setMatrixAt(wellen++, M.compose(P.set(x * FELD + Math.sin(dreh) * (lang * 0.5 - z / 2), MEER + 0.09, y * FELD + Math.cos(dreh) * (lang * 0.5 - z / 2)), Q.setFromAxisAngle(HOCH, dreh), G.set(breit * (1 + (ruhig ? 0 : Math.sin(zeit * 2.3 + x) * 0.05)), 1, z))); };
  const AXT = new THREE.Euler();
  let laeuftGerade: Gefecht | null = null; let befehl: Befehl = { wer: 'alle', ziel: null };
  /** In den Gassen einer Stadt stehen die Leute oft hinter Häusern. Beim Gefecht sieht man sie dort trotzdem. */
  const schatten = new Map<Schwarm, THREE.InstancedMesh>();
  const KAEMPFT = /^(spritzer|schild|laeufer|stadttuch|stadtlast)/;
  const durchscheinen = (an: boolean) => {
    if (!an) { for (const n of schatten.values()) n.visible = false; return; }
    for (const [k, q] of schwarm) {
      if (!KAEMPFT.test(k)) continue;
      let n = schatten.get(q);
      if (!n || n.instanceMatrix !== q.netz.instanceMatrix) {
        if (n) szene.remove(n);
        n = new THREE.InstancedMesh(q.netz.geometry, durch, 0); n.instanceMatrix = q.netz.instanceMatrix; n.frustumCulled = false; n.renderOrder = 3; szene.add(n); schatten.set(q, n);
      }
      n.instanceColor = q.netz.instanceColor; n.count = q.netz.count; n.visible = q.netz.visible;
    }
  };
  const schlacht = schlachtBauen({ szene, kamera, tropfen, S, L, stell, sichtbar, schaukeln, kielwasser, seePos });
  /**
   * Ein Schaf läuft ein Stück, bleibt stehen, rupft Gras, schaut auf und läuft weiter. Wohin, steht schon fest: Jeder Abschnitt hat seinen Platz auf der Wiese,
   * deshalb braucht es dafür keinen gemerkten Zustand.
   */
  function schafWandert(i: number, kind: 0 | 1, nr: number) {
    const dauer = (kind ? 6 : 15) + (nr % 4) * 1.7;
    const uhr = ruhig ? 0.6 * dauer : zeit + i * 5.3 + kind * 3;
    const k = Math.floor(uhr / dauer);
    const t = (uhr / dauer) % 1;
    const wo = (q: number): [number, number] => { const [x, z] = [0.5 + (streu(i, q, 41) - 0.5) * 0.74, 0.5 + (streu(i, q, 42) - 0.5) * 0.74]; return kind ? [x + (streu(i, q, 43) - 0.5) * 0.3, z + 0.18] : [x, z]; };
    const [[x0, z0], [x1, z1], [xa, za]] = [wo(k), wo(k + 1), wo(k - 1)];
    const lang = Math.hypot(x1 - x0, z1 - z0) * FELD;
    const geht = Math.min(0.7, lang / (kind ? 1.5 : 0.75) / dauer);
    const s = Math.min(1, t / geht);
    const [vor, ziel] = [Math.atan2(x0 - xa, z0 - za), Math.atan2(x1 - x0, z1 - z0)];
    const um = Math.atan2(Math.sin(ziel - vor), Math.cos(ziel - vor));
    const dreh = vor + um * THREE.MathUtils.smoothstep(s, 0, 0.3);
    // Die Schrittzahl geht auf, sonst zuckten die Beine beim Anhalten.
    const weg = s < 1 ? (Math.max(1, Math.round((lang * SCHAF_TAKT) / Math.PI)) * Math.PI / SCHAF_TAKT) * s : 0;
    const huepft = kind && s < 1 ? Math.abs(Math.sin(s * lang * 4)) * 0.16 : 0;
    const frisst = !kind && s === 1 && Math.sin(uhr * 0.55 + nr) > -0.55;
    const m = stell(((i % N) + x0 + (x1 - x0) * s) * FELD, huepft, (Math.floor(i / N) + z0 + (z1 - z0) * s) * FELD, dreh, kind ? 1.05 : 1.12 + (nr % 3) * 0.06);
    if (kind) S('lamm', 0, fern).dazu(m, undefined, weg * 0.775); else S(frisst ? 'schafFrisst' : 'schaf', 0, fern).dazu(m, WOLLE[(i * 7 + nr) % WOLLE.length]!, frisst ? 1 + uhr * 3 : weg);
  }

  /** Wo gearbeitet wird, sieht man es: Holzfäller fällen, im Bruch wird gehackt, auf dem Feld gejätet, Räder drehen sich. */
  function arbeiten(w: Welt, b: Bau, m: { x: number; y: number }, laeuft: boolean) {
    const [x, z] = [m.x * FELD, m.y * FELD];
    const e = epocheVon(b);
    const t = ruhig ? 0 : zeit;
    const teil = (n: Modell, o: readonly [number, number, number], rx: number, ry: number, rz: number, g = 1) => S(n, e).dazu(M.compose(P.set(x + o[0], o[1], z + o[2]), Q.setFromEuler(AXT.set(rx, ry, rz, 'XYZ')), G.set(g, g, g)));
    if (b.art === 'windrad') { teil('rotor', ROTOR, 0, 0, (b.pause ? 0 : t * 1.5) + b.id); return; }
    if (b.art === 'oelpumpe') { teil('pumpe', PUMPE, 0, 0, laeuft ? Math.sin(t * 1.6 + b.id) * 0.22 : 0.1); return; }
    if (b.art === 'riesenrad' && b.stufe >= 2) {
      const an = b.stufe > 2 ? t * 0.14 * (0.35 + 0.65 * saft(w)) : 0;
      teil('rad', RAD_NABE, 0, 0, an);
      if (b.stufe > 2) for (let i = 0; i < 12; i++) { const u = an + (i * Math.PI) / 6; teil('gondel', [RAD_NABE[0] + Math.cos(u) * RAD_R, RAD_NABE[1] + Math.sin(u) * RAD_R, RAD_NABE[2]], 0, 0, ruhig ? 0 : Math.sin(t * 0.9 + i) * 0.05); }
      return;
    }
    if (b.art === 'sternenlift' && b.stufe > 2) { for (let i = 0; i < 2; i++) { const u = (t * 0.05 + i * 0.5) % 1; const k = u < 0.5 ? u * 2 : 2 - u * 2; teil('kabine', [0, 10.8 + k * k * 48, 0], 0, t * 0.3, 0); } return; }
    if (!laeuft || !sichtbar(x, z, 12)) return;
    const takt = ruhig ? 1.5 : t * 5.2 + b.id * 1.7;
    if (b.art === 'holz') {
      const f = eigene.get(b.id);
      if (!f?.length) return;
      // Ein Baum wächst heran, wird gefällt und kippt, dann ist der nächste dran. Bei „weniger Bewegung“ steht er einfach da.
      const runde = 13;
      const u = ruhig ? 0.4 : ((t + b.id * 3.7) % runde) / runde;
      const i = f[Math.floor((t + b.id * 3.7) / runde + b.id) % f.length]!;
      const [fx, fz] = [((i % N) + 0.5) * FELD, (Math.floor(i / N) + 0.92) * FELD];
      const y = hoehe(fx / FELD, fz / FELD);
      const wuchs = Math.min(1, u * 5);
      const kipp = u > 0.86 ? Math.min(1, Math.pow((u - 0.86) / 0.09, 2)) * 1.45 : 0;
      S('stumpf').dazu(stell(fx, y, fz, 0, 1));
      S('faellbaum').dazu(M.compose(P.set(fx, y + 0.25, fz), Q.setFromEuler(ohneZeichen ? AXT.set(0, 0.5, kipp, 'ZYX') : AXT.set(kipp, 0.5, 0, 'XYZ')), G.setScalar((0.3 + wuchs * 0.8) * (u > 0.97 ? (1 - u) / 0.03 : 1))));
      const dran = u > 0.2 && u < 0.86;
      L('axt', e).dazu(stell(fx + 1.05, y, fz + 0.3, -1.85, 1.05), kleid(b.id), dran ? takt : 1.5);
      return;
    }
    if (GRAEBT.has(b.art)) { L('hacke', e).dazu(stell(x + (b.id % 2 ? 0.4 : -0.5), 0.07, z + BAU[b.art].t * 1.5 - 0.9, 2.6 + (b.id % 3) * 0.3, 1), kleid(b.id), takt); return; }
    if (b.art === 'hof' || b.art === 'plantage' || b.art === 'kakaogarten') {
      const f = eigene.get(b.id);
      if (!f?.length) return;
      const q = furche.get(b.id);
      const reif = KORN[(ernte + b.id * 3) % KORN.length]!;
      // Gepflügt wird nach der Ernte und vor der Saat. Ab 1900 holt die Maschine auch das reife Korn.
      if (b.art === 'hof' && q && (reif === 3 || reif === 0 || (e > 1 && reif === 2))) {
        const lang = Math.max(0.6, q.n - 1.1) * FELD;
        const tempo = e < 2 ? 1 : 1.7;
        const wende = 1.6;
        const runde = lang / tempo + wende;
        const u = ruhig ? 1 : t + b.id * 3;
        const hin = Math.floor(u / runde) % 2 === 0;
        const v = u % runde;
        const s = Math.min(1, (v * tempo) / lang);
        const dreh = Math.max(0, (v - lang / tempo) / wende);
        const spur = (((Math.floor(u / runde) * 0.31) % 1) - 0.5) * 1.3;
        const [ax, az] = [((q.von % N) + 0.55) * FELD, (Math.floor(q.von / N) + 0.55) * FELD];
        const lage = (hin ? s : 1 - s) * lang;
        const w = (q.quer ? 0 : Math.PI / 2) + (hin ? 0 : Math.PI) + dreh * Math.PI;
        const weg = (Math.floor(u / runde) * lang + s * lang + dreh * 2) / 0.95;
        L('pflug', e).dazu(stell(ax + (q.quer ? spur + 1.2 : lage), 0.06 + (e === 4 ? 0.5 + Math.sin(u * 2) * 0.06 : 0), az + (q.quer ? lage : spur + 1.2), w, 0.95), kleid(b.id), weg);
        if (e > 1) return;
      }
      for (let k = 0; k < 2; k++) { const i = f[(Math.floor(t / 9 + k * 5) + b.id * 3) % f.length]!; L('hacke', e).dazu(stell(((i % N) + 0.3 + k * 0.4) * FELD, 0.05, (Math.floor(i / N) + 0.5) * FELD, k * 2.4 + b.id, 1), kleid(b.id * 3 + k), takt + k * 2); }
    }
  }
  const GRAEBT = new Set<Art>(['steinbruch', 'lehmgrube', 'mine', 'kohlemine', 'kupfermine', 'kristallmine', 'sandgrube']);
  /** Die Felder, die einem Betrieb gehören. */
  const eigene = new Map<number, number[]>();

  /** Räuber, Wasserstrahlen und Feuer. */
  function gefahr(w: Welt, a: Abgeleitet, dt: number) {
    let [nass, heiss] = [0, 0];
    const t = ruhig ? 0 : zeit;
    const platsch = (x: number, y: number, z: number, u: number, k0: number, n = 9) => { for (let k = 0; k < n && nass < 420; k++) { const c = k * 2.4 + k0; const r = u * (1.4 + (k % 3) * 0.5); tropfen.setMatrixAt(nass++, stell(x + Math.cos(c) * r, y + u * 2.4 - u * u * 4.2 + (k % 2) * 0.2, z + Math.sin(c) * r, 0, 0.17 * (1 - u * 0.7))); } };
    const z = w.raub;
    if (z && w.not) {
      const an = w.not.kommt > 0 ? w.not.kommt / 30 : 0;
      const [bx, by] = [z.boot.x, z.boot.y];
      const [lx, ly] = [(z.land % N) + 0.5, Math.floor(z.land / N) + 0.5];
      const l = Math.hypot(bx - lx, by - ly) || 1;
      // Aus der offenen See heran, mit dem Bug voran.
      const [ox, oy] = [bx + ((bx - lx) / l) * an * 22, by + ((by - ly) / l) * an * 22];
      const kursZ = Math.atan2(lx - bx, ly - by);
      S('raubboot', zeitalter).dazu(schaukeln('raub', ox, oy, kursZ, dt, 1.25));
      if (an > 0 && !ruhig) kielwasser(ox, oy, kursZ, 6, 3.4);
      // Verbündete kommen hinterher und legen sich daneben.
      w.freunde.forEach((_, i) => { const o = helferPlatz(z, i); const vor = Math.max(0, an * 1.25 - 0.1); S('schiff', zeitalter).dazu(schaukeln(`freund${i}`, o.x + ((bx - lx) / l) * vor * 26, o.y + ((by - ly) / l) * vor * 26, kursZ, dt, 0.72)); if (vor > 0.02 && !ruhig) kielwasser(o.x + ((bx - lx) / l) * vor * 26, o.y + ((by - ly) / l) * vor * 26, kursZ, 8, 4.5); });
      if (!an) z.leute.forEach((r, i) => {
        if (r.weg_ || r.schritt < 0) return;
        const s = Math.max(0, Math.min(r.weg.length - 2, Math.floor(r.schritt)));
        const [p, q] = [r.weg[s]!, r.weg[s + 1] ?? r.weg[s]!];
        const rueck = r.heim ? -1 : 1;
        const dreh = Math.atan2(((q % N) - (p % N)) * rueck, (Math.floor(q / N) - Math.floor(p / N)) * rueck);
        const tritt = t * (r.mut <= 0 ? 2.6 : 1.5) + i;
        const seit = ((i % 3) - 1) * 0.22;
        const [x, y] = [r.x + seit * Math.cos(dreh), r.y - seit * Math.sin(dreh)];
        const h = Math.max(-0.4, Math.min(0, hoehe(x, y))) + 0.06 + Math.abs(Math.cos(tritt * 4.2)) * 0.05;
        // Etwas größer als die Leute der Stadt, damit der Finger sie trifft. Wer nass wird, schüttelt sich.
        const m = stell(x * FELD, h, y * FELD, dreh + (r.nass > 0 && !ruhig ? Math.sin(zeit * 26) * 0.35 : 0), 1.55);
        S(i ? 'raeuber0' : 'raeuber1', zeitalter).dazu(m, kleid(i), tritt);
        if (r.ware) S('beutesack').dazu(m);
        if (r.nass > 0) platsch(x * FELD, 1.6, y * FELD, 1 - r.nass / 0.5, i, 7);
      });
      for (const s of z.strahlen) {
        const [sx, sz] = [s.x * FELD, s.y * FELD];
        const turm = s.von > 0 ? a.finde.get(s.von) : undefined;
        const m = turm ? mitte(turm) : s.von < 0 ? helferPlatz(z, -1 - s.von) : null;
        const ab = turm?.art === 'wachturm' ? 5.8 : 2.4;
        if (m) { const [ax, az] = [m.x * FELD, m.y * FELD]; for (let k = 0; k < 16 && nass < 420; k++) { const u = k / 15 - Math.max(0, s.alter - 0.25) * 4 * (1 - k / 15); tropfen.setMatrixAt(nass++, stell(ax + (sx - ax) * u, ab * (1 - u) + 1.2 * u + Math.sin(u * Math.PI) * 2.6, az + (sz - az) * u, 0, 0.13 + u * 0.13)); } }
        else for (let k = 0; k < 8 && nass < 420; k++) tropfen.setMatrixAt(nass++, stell(sx + Math.cos(k * 2.4) * 0.3, 5.5 - s.alter * 11 + k * 0.28, sz + Math.sin(k * 2.4) * 0.3, 0, 0.2));
      }
    }
    if (w.not && w.not.kommt <= 0) for (const k of Object.keys(w.not.brennt)) {
      const b = a.finde.get(+k); if (!b) continue;
      const m = mitte(b); const h = Math.min(6, hochVon(b.art, b.stufe, b.id, epocheVon(b)));
      const kraft = 0.55 + w.not.brennt[+k]! * 0.22;
      for (let i = 0; i < 9 && heiss < 120; i++) { const [u, v] = [i * 2.4, 0.4 + (i % 3) * 0.75]; const zuck = 1 + Math.sin(t * (5 + (i % 4)) + i * 2) * 0.22; flammen.setColorAt(heiss, FARBE.set(i % 3 === 0 ? '#ffe07a' : i % 3 === 1 ? '#ff9a3c' : '#f2602a')); flammen.setMatrixAt(heiss++, stell(m.x * FELD + Math.cos(u) * v, h * (i % 2 ? 0.5 : 0.8), m.y * FELD + Math.sin(u) * v, u, kraft * (1.15 - (i % 3) * 0.2), kraft * zuck * 1.5)); }
    }
    tropfen.count = nass; tropfen.instanceMatrix.needsUpdate = true;
    flammen.count = heiss; flammen.instanceMatrix.needsUpdate = true; if (flammen.instanceColor) flammen.instanceColor.needsUpdate = true;
  }
  /** Festplatz mit Tänzern, Wimpel über den Straßen, Konfetti. Und was man nur manchmal sieht: Wale, Blüten, Glühwürmchen, ein Regenbogen. */
  let platzMerk: { f: number; ort: { x: number; y: number } | null } = { f: -1, ort: null };
  function schoenes(w: Welt, a: Abgeleitet, b: Blick, dt: number) {
    const t = ruhig ? 0 : zeit;
    const q = w.staunen?.art;
    let n = 0;
    const FARBEN = q === 'blueten' ? ['#f7b8cc', '#ffffff', '#f29ab8', '#fbdce6'] : ['#e2453c', '#f2c83c', '#2f8fc0', '#4aa35a', '#ff9ad5'];
    bluehtAuf += ((q === 'blueten' || w.fest ? 1 : 0) - bluehtAuf) * Math.min(1, dt * 0.8);
    const ort = w.fest ? (platzMerk.f === a.fassung ? platzMerk.ort : (platzMerk = { f: a.fassung, ort: festPlatz(w, a) }).ort) : null;
    if (ort) {
      const [x, z] = [ort.x * FELD, ort.y * FELD];
      S('festmitte', zeitalter).dazu(stell(x, 0.04, z, 0.5, 1));
      // Zwei Kreise tanzen gegeneinander.
      for (let i = 0; i < 15; i++) {
        const aussen = i >= 6;
        const [r, wie] = aussen ? [3.5, 9] : [2.05, 6];
        const u = (i / wie) * Math.PI * 2 + t * (aussen ? -0.32 : 0.5);
        const [dx, dz] = [x + Math.cos(u) * r, z + Math.sin(u) * r];
        if (a.belegt[nr(Math.floor(dx / FELD), Math.floor(dz / FELD))]) continue;
        L(`mensch${[0, 5, 2, 4, 1, 6, 3, 7][i % 8]!}` as Modell, zeitalter).dazu(stell(dx, 0.1 + Math.abs(Math.sin(t * 4 + i)) * 0.14, dz, (aussen ? Math.PI : 0) - u + Math.sin(t * 2 + i) * 0.25, 1.12), kleid(i * 3), t * (aussen ? 1.1 : 1.02));
      }
      let k = 0;
      for (const i of w.wege) { const [wx, wy] = [i % N, Math.floor(i / N)]; if (k > 26 || (wx + wy * 2) % 4 || Math.hypot(wx - ort.x, wy - ort.y) > 15 || !imBild(i)) continue; const quer = w.wege.has(i + N) && w.wege.has(i - N); if (!quer && !(w.wege.has(i + 1) && w.wege.has(i - 1))) continue; k++; S('wimpel', zeitalter).dazu(stell((wx + 0.5) * FELD, 0.02, (wy + 0.5) * FELD, quer ? 0 : Math.PI / 2, 1)); }
    }
    if (bluehtAuf > 0.02 && !ruhig) {
      const [mx, mz, r] = ort && q !== 'blueten' ? [ort.x * FELD, ort.y * FELD, 20] : [b.x, b.z, Math.min(55, b.weit * 0.6)];
      const viele = Math.round(420 * bluehtAuf);
      for (; n < viele; n++) {
        const [u, v, k] = [streu(n, 11), streu(n, 12), streu(n, 13)];
        const f = (t * (0.07 + k * 0.05) + u * 7) % 1;
        Q.setFromEuler(AXT.set(t * (1 + k * 2) + n, t * 1.3 + n * 2, Math.sin(t * 2 + n), 'XYZ'));
        blatt.setMatrixAt(n, M.compose(P.set(mx + (u - 0.5) * 2 * r + Math.sin(t * 0.8 + n) * 1.6 + f * 7, 17 * (1 - f) + 0.2, mz + (v - 0.5) * 2 * r + Math.cos(t * 0.6 + n * 2) * 1.3), Q, G.setScalar((q === 'blueten' ? 1.25 : 1) * Math.min(1, (1 - f) * 8, f * 12))));
        blatt.setColorAt(n, FARBE.set(FARBEN[n % FARBEN.length]!));
      }
      if (blatt.instanceColor) blatt.instanceColor.needsUpdate = true;
    }
    blatt.count = n; blatt.instanceMatrix.needsUpdate = true;
    // Glühwürmchen schweben am Boden und gehen langsam an und aus, jedes für sich.
    wurm.count = daemmert > 0.05 ? 260 : 0;
    for (let i = 0; i < wurm.count; i++) { const [u, v] = [streu(i, 21), streu(i, 22)]; const r = Math.min(46, b.weit * 0.55); const an = Math.pow(Math.max(0, Math.sin(t * (0.9 + (i % 5) * 0.12) + i * 1.7)), 2); wurm.setMatrixAt(i, M.compose(P.set(b.x + (u - 0.5) * 2 * r + Math.sin(t * 0.35 + i) * 1.8, 0.7 + (i % 6) * 0.38 + Math.sin(t * 0.6 + i * 2) * 0.35, b.z + (v - 0.5) * 2 * r + Math.cos(t * 0.3 + i * 3) * 1.8), kamera.quaternion, G.setScalar((0.16 + b.weit * 0.0045) * an * (daemmert / 0.62)))); }
    wurm.instanceMatrix.needsUpdate = wurm.count > 0;
    const stoff = bogen.material;
    stoff.opacity += ((q === 'regenbogen' ? 0.75 : 0) - stoff.opacity) * Math.min(1, dt * 0.6);
    bogen.visible = stoff.opacity > 0.01;
    if (bogen.visible) {
      // Er wandert mit dem Blick, wie ein echter: So sieht ihn jeder ganz, auf dem Handy und auf dem Tablet.
      const hh = b.weit * Math.tan((kamera.fov * Math.PI) / 360); const r = Math.min(hh * kamera.aspect * 0.94, hh * 1.15);
      const d = (hh * 0.62 - r * 0.7) / 0.7; const l = Math.hypot(RICHTUNG.x, RICHTUNG.z);
      bogen.scale.setScalar(r / 58); bogen.position.set(b.x - (RICHTUNG.x / l) * d, 0, b.z - (RICHTUNG.z / l) * d); bogen.rotation.y = Math.atan2(RICHTUNG.x, RICHTUNG.z);
    }
    if (q === 'wal') {
      const o = walOrt(a);
      for (let i = 0; i < 3; i++) {
        const gr = [1.25, 1.05, 0.55][i]!;
        const u = ruhig ? 0.42 : ((t / 9 + i * 0.36) % 1);
        // Auftauchen, blasen, mit rundem Rücken wieder hinab.
        const bogenH = Math.sin(Math.min(1, u / 0.7) * Math.PI);
        const [wx, wz] = [o.x * FELD + (i - 1) * 7 + u * 9 - 4, o.y * FELD + (i % 2) * 6 + u * 4];
        if (u < 0.74) S('wal').dazu(M.compose(P.set(wx, MEER - 3.1 * gr + bogenH * 3.2 * gr, wz), Q.setFromEuler(AXT.set(Math.cos(Math.min(1, u / 0.7) * Math.PI) * -0.5, 1.15, 0, 'YXZ')), G.setScalar(gr)));
        const blas = (u - 0.24) / 0.22;
        if (blas > 0 && blas < 1 && !ruhig) for (let k = 0; k < 12; k++) { const f = k / 12; rauch.wolke(wx + 1.6 * gr + Math.sin(k * 2.4) * f * 1.1, MEER + 1.2 * gr + f * 5.5 * gr * Math.min(1, blas * 3), wz + 0.7 * gr + Math.cos(k * 2.4) * f, (0.3 + f * 1.1) * gr * (1 - blas * 0.4), 0.35 + blas * 0.5, k + i, k, 1, 0.8 * (1 - blas)); }
        if (bogenH > 0.2 && !ruhig) kielwasser(wx / FELD, wz / FELD, 1.15, 9 * gr, 6 * gr);
      }
    }
  }

  /** Regen fällt immer rings um die Stelle, auf die man schaut. */
  function wetter(w: Welt, b: Blick, dt: number) {
    const soll = w.not?.art === 'sturm' ? (w.not.kommt > 0 ? 0.55 * (1 - w.not.kommt / 30) : 1) : 0;
    grau += (soll - grau) * Math.min(1, dt * 0.9);
    regen.count = ruhig || !istDa(w, 'sturm') ? 0 : 700;
    if (!regen.count) return;
    const r = Math.min(70, b.weit * 0.6);
    for (let i = 0; i < 700; i++) { const [u, v] = [streu(i, 1), streu(i, 2)]; const f = (zeit * (1.5 + streu(i, 3) * 0.4) + streu(i, 4)) % 1; Q.setFromEuler(AXT.set(0, 0, 0.24, 'XYZ')); regen.setMatrixAt(i, M.compose(P.set(b.x + (u - 0.5) * 2 * r + (f - 0.5) * 7, 28 * (1 - f), b.z + (v - 0.5) * 2 * r), Q, G.set(1, 1, 1))); }
    regen.instanceMatrix.needsUpdate = true;
  }

  function bewegtes(w: Welt, a: Abgeleitet, b: Blick, dt: number, lauf: number) {
    for (const [k, q] of schwarm) if (istBewegt(k)) q.leeren();
    const ze = zeitalter;
    wellen = 0; rauch.beginne();
    gefahr(w, a, dt);
    schlacht.bewegen(w, a, laeuftGerade, befehl, zeitalter, zeit, dt, ruhig);
    schoenes(w, a, b, dt);
    for (const b of w.bauten) {
      const m = mitte(b);
      const laeuft = !b.pause && !b.kaputt && a.tuer.has(b.id);
const [bx, bz] = [m.x * FELD, m.y * FELD];
      const nah = !ruhig && sichtbar(bx, bz, 14);
      if (nah && w.not?.brennt[b.id] && w.not.kommt <= 0) for (let k = 0; k < 16; k++) { const t = (zeit * 0.2 + k / 16) % 1; const [wx, wz] = [Math.sin(k * 5.1) * 0.7, Math.cos(k * 3.7) * 0.5]; rauch.wolke(bx + wx + wind(t, k, zeit), 3 + t * 11, bz + wz, (0.8 + t * 3) * Math.min(1, t * 9), t, k * 1.9 + t * (k % 2 ? 1.4 : -1.4), k, 0.2 + t * 0.42, 0.95); }
      if (b.art === 'muehle') { Q.setFromEuler(new THREE.Euler(0, 0, ruhig ? 0.4 : (laeuft ? zeit * 0.7 : 0.4) + b.id)); const e = epocheVon(b); const q = NABE[e]; S('fluegel', e).dazu(M.compose(P.set(m.x * FELD + q[0], q[1], m.y * FELD + q[2]), Q, G.set(1, 1, 1))); }
      if (b.karre && imBild(b.karre.weg[Math.max(0, Math.min(b.karre.weg.length - 1, Math.floor(b.karre.weit)))]!)) { L('karren', ze).dazu(aufWeg(b.karre.weg, Math.max(0, b.karre.weit), b.karre.heim, 0.14, KARREN_GR), ze > 1 ? lack(b.id) : kleid(b.id), ((b.karre.heim ? -1 : 1) * b.karre.weit * FELD) / KARREN_GR); if (b.karre.ladung > 0 || Object.values(b.karre.rein).some((n) => n! > 0)) S('ladung', ze).dazu(M); }
      if (nah && laeuft) {
        const r = rauchVon(b.art, epocheVon(b));
        const wohnt = b.art === 'haus';
        // In jedem zweiten Haus brennt gerade der Ofen.
        if (r || (wohnt && Math.sin(b.id * 2.7 + zeit * 0.02) > 0)) {
          const schlote = (geo(modellFuer(b.art, b.stufe, b.id), epocheVon(b)).userData['schlote'] as [number, number, number][] | undefined)?.slice(0, wohnt ? 1 : 2) ?? (r ? [r] : []);
          const [grau, dick, wie] = b.art === 'dampfwerk' ? [0.34, 1.5, 11] : b.art === 'stahlwerk' ? [0.5, 1.4, 11] : b.art === 'kohlemine' || b.art === 'ziegelei' || b.art === 'schmiede' ? [0.66, 1, 9] : wohnt ? [0.95, 0.62, 10] : [0.9, 0.9, 8];
          schlote.forEach((q, nr) => { for (let k = 0; k < wie; k++) { const v = k + b.id * 3 + nr * 7; const t = (zeit * (0.13 + (b.id % 3) * 0.012) + k / wie + b.id * 0.37) % 1; rauch.wolke(bx + q[0] + wind(t, v, zeit) * 0.6 * dick, q[1] + (1 - (1 - t) * (1 - t)) * 4.6 * dick, bz + q[2] + Math.sin(t * 5 + v) * 0.14 * t, (0.26 + t * 1.1) * dick * Math.min(1, t * 12 + 0.6), t, v * 1.9 + t * (v % 2 ? 1.6 : -1.6), v, grau + t * (1 - grau) * 0.8, (wohnt ? 0.7 : 0.88) * Math.min(1, t * 30 + 0.2)); } });
        }
      }
      arbeiten(w, b, m, laeuft);
      const h = Math.min(24, hochVon(b.art, b.stufe, b.id, epocheVon(b))) + 1.3;
      const auf = ruhig ? 0 : Math.sin(zeit * 3 + b.id) * 0.22;
      if (ohneZeichen) { /* Im Vorspann schwebt nichts über den Häusern. */ }
      else if (b.kaputt) S('ruf').dazu(stell(m.x * FELD, h + auf, m.y * FELD, Math.PI / 4, 1.3));
      else if (!a.tuer.has(b.id) && !BAU[b.art].ohneWeg) S('ruf').dazu(stell(m.x * FELD, h + auf, m.y * FELD, Math.PI / 4, 1.3));
      else if (hervor.has(b.id)) S('zeitpfeil').dazu(stell(m.x * FELD, h + auf, m.y * FELD, 0.67, 1.3));
      else if (bereit(w, a, b)) S('pfeil').dazu(stell(m.x * FELD, h + auf, m.y * FELD, 0.67, 1.25));
      if (b.art === 'fischer' && laeuft) { const f: number[] = []; gebietFelder('fischer', b.x, b.y, (i) => { if (KARTE.tiefe[i]! < -1.6) f.push(i); }); if (f.length) { const i = f[b.id % f.length]!; const t = ruhig ? 0 : zeit * 0.12 + b.id; S('boot', ze).dazu(schaukeln(`b${b.id}`, (i % N) + 0.5 + Math.cos(t) * 0.7, Math.floor(i / N) + 0.5 + Math.sin(t) * 0.7, Math.PI - t, dt)); if (!ruhig) kielwasser((i % N) + 0.5 + Math.cos(t) * 0.7, Math.floor(i / N) + 0.5 + Math.sin(t) * 0.7, Math.PI - t, 4.6, 2.6); } }
    }
    // Schafe grasen auf den Wiesen, die der Schäferei gehören.
    const schafe = new Map<number, number>();
    a.gebiet.forEach((id, i) => {
      if (!id || a.finde.get(id)?.art !== 'schaefer') return;
      const n = schafe.get(id) ?? 0;
      if (n > 6 || i % 3) return;
      schafe.set(id, n + 1);
if (!imBild(i)) return;
      schafWandert(i, 0, n);
      // Zu jedem zweiten Schaf gehört ein Lamm, das um die Mutter herumspringt.
      if (n % 2) schafWandert(i, 1, n);
    });
    // Rehe äsen, schauen kurz auf und gehen erst weg, wenn dort gebaut wird.
    for (const i of rehe) if (imBild(i) && !gerodet.has(i) && !a.belegt[i] && !w.wege.has(i) && ![1, -1, N, -N].some((d) => w.wege.has(i + d) || a.belegt[i + d])) for (let k = 0; k < 1 + (i % 2); k++) { const t = (ruhig ? 0 : zeit * 0.11) + i * 0.7 + k * 2.3; S(Math.sin(t * 5) > 0.35 ? 'reh1' : 'reh0').dazu(stell(((i % N) + 0.5 + Math.sin(t * 0.5) * 0.25 + k * 0.35) * FELD, 0, (Math.floor(i / N) + 0.5 + Math.cos(t * 0.4) * 0.25) * FELD, i + k * 2 + Math.sin(t * 0.5) * 0.6, k ? 0.8 : 1)); }
    // Leute: aus dem Haus zum Markt und wieder heim.
    // Bei Sturm, Schnupfen und wenn Räuber da sind, bleiben die meisten daheim.
    // Wird in der Stadt gekämpft, sind alle drinnen.
    const leer = !!laeuftGerade?.gegen;
    const leute = leer ? 0 : Math.floor(Math.min(70, Math.floor(hausWege.length * 1.6)) * (w.not && w.not.kommt <= 0 && w.not.art !== 'ernte' && w.not.art !== 'strom' ? 0.35 : 1));
    for (let i = 0; i < leute; i++) {
      const weg = hausWege[i % hausWege.length]!;
      const lang = weg.length - 1;
      const t = (lauf * (0.42 + (i % 5) * 0.05) + i * 7.3) % (lang * 2 + 5);
      if (t > lang * 2) continue;
      const wer = [0, 5, 2, 1, 7, 4, 1, 6, 3, 5, 0, 6, 4][i % 13]!;
      if (!imBild(weg[Math.floor(t < lang ? t : lang * 2 - t)]!)) continue;
      const gr = 1.12 + (i % 4) * 0.03;
      const tritt = ruhig ? 0 : (t * FELD) / gr;
      aufWeg(weg, t < lang ? t : lang * 2 - t, t >= lang, 0.24 + (i % 3) * 0.03, gr);
      // Bei jedem Schritt hebt sich der Körper ein wenig.
      M.elements[13]! += ruhig ? 0 : Math.abs(Math.cos((tritt * 4.2) / (wer % 4 === 3 ? 0.68 : 1))) * 0.035;
      L(`mensch${wer}` as Modell, ze).dazu(M, kleid(i), tritt);
    }
    for (const s of w.schiffe) {
      const p = s.nach > 0 ? routeFuer(a, s.von, s.nach) : [];
      const o = p.length > 1 ? seePos(p, s.weit) : null;
      const h = a.hafen[0];
      const i = w.schiffe.indexOf(s);
      if (o && (s.laeuft || s.weit > 0)) S('schiff', ze).dazu(schaukeln(s.name, o.x + (s.weit < 2 ? i * 1.2 * (1 - s.weit / 2) : 0), o.y, o.w + (s.heim ? Math.PI : 0), dt, SCHIFF_GR[ze])), s.weit > 0 && s.liegt <= 0 && kielwasser(o.x, o.y, kurs.get(s.name) ?? 0, 11, 6);
      else if (h != null) S('schiff', ze).dazu(schaukeln(s.name, (h % N) + 0.5 + i * 1.6, Math.floor(h / N) + 0.8, Math.PI / 2, dt, SCHIFF_GR[ze]));
    }
    // Der Händler kommt aus dem Süden und fährt auch wieder dorthin.
    const h = a.hafen[0];
    if (h != null) {
      const [hx, hy] = [(h % N) + 0.5 - 2.6, Math.floor(h / N) + 1.6];
      const z = w.haendler;
      const weit = z.da ? 0 : z.zeit < 12 ? z.zeit / 12 : z.zeit > 68 ? (80 - z.zeit) / 12 : 1.01;
      if (weit <= 1) { const k = weit * weit; haendlerWeg = { x: hx + k * 26, y: hy + k * 30, w: weit < 0.02 ? Math.PI / 2 : z.zeit < 12 ? Math.atan2(-26, -30) : Math.atan2(26, 30) }; S('haendlerschiff', ze).dazu(schaukeln('haendler', haendlerWeg.x, haendlerWeg.y, haendlerWeg.w, dt, SCHIFF_GR[ze] * 1.1)); if (weit > 0.03) kielwasser(haendlerWeg.x, haendlerWeg.y, kurs.get('haendler') ?? 0, 12, 6.5); }
    }
    if (w.treibgut) { const i = w.treibgut.feld; S('treibgut').dazu(schaukeln('gut', (i % N) + 0.5, Math.floor(i / N) + 0.5, zeit * 0.3, dt, 1.7)); S('pfeil').dazu(stell(((i % N) + 0.5) * FELD, 3.2 + (ruhig ? 0 : Math.sin(zeit * 3) * 0.2), (Math.floor(i / N) + 0.5) * FELD, 0.67, 0.95)); M.compose(P.set(((i % N) + 0.5) * FELD, 3.4, (Math.floor(i / N) + 0.5) * FELD), Q.setFromEuler(new THREE.Euler(Math.PI, 0, 0)), G.set(1, 1, 1)); }
    // Verkehr: ein paar Wagen auf denselben Wegen, immer auf ihrer Seite.
    const wagen = leer ? 0 : Math.min(26, Math.floor(hausWege.length * WAGEN[ze]));
    fahrten.length = Math.min(fahrten.length, wagen);
    for (let i = 0; i < wagen; i++) {
      const weg = hausWege[(i * 5 + 2) % hausWege.length]!;
      const tempo = 0.9 + Math.max(-1, ze) * 0.22 + (i % 3) * 0.1;
      const f = fahrten[i];
      if (!f) fahrten.push({ weg, tempo, t: (i * 11.7) % ((weg.length - 1) * 2 + 9) });
      // Nach einem Umbau führt der Weg vielleicht anders: Dann beginnt er von daheim.
      else if (f.weg !== weg) { if (f.weg.length !== weg.length || f.weg.some((q, k) => q !== weg[k])) f.t = (weg.length - 1) * 2 + 1; f.weg = weg; f.tempo = tempo; }
    }
    const vorne = w.bauten.flatMap((b) => (b.karre && b.karre.weit > 0 && b.karre.weg.length > 1 ? [ortVon(b.karre.weg, b.karre.weit, b.karre.heim, 0.14)] : []));
    verkehrTakt(fahrten, ruhig ? 0 : Math.max(0, Math.min(0.5, lauf - laufVor)), vorne); laufVor = lauf;
    fahrten.forEach((f, i) => {
      if (!unterwegs(f)) return;
      const lang = f.weg.length - 1; const da = f.t < lang ? f.t : lang * 2 - f.t;
      if (!imBild(f.weg[Math.floor(da)]!)) return;
      // Um 1500 fährt niemand Kutsche: Da sind nur Planwagen und Reiter unterwegs.
      const art = ze === 0 || ze === -2 ? (i % 2 ? 'pkw2' : 'pkw3') : (['pkw0', 'pkw3', 'pkw1', 'pkw2', 'pkw0', 'pkw1', 'pkw3'] as const)[i % 7]!;
      L(art, ze).dazu(aufWeg(f.weg, da, f.t >= lang, 0.15, 0.95), lack(i * 7 + 3), (f.t * FELD) / 0.95);
    });
    // Hoch oben: Möwen am Hafen, ab 1700 ein Fluggerät der Zeit.
    if (a.hafen[0] != null) {
      const [hx, hy] = [(a.hafen[0] % N) * FELD, Math.floor(a.hafen[0] / N) * FELD];
      const platz = w.bauten.find((q) => q.art === 'station');
      const [fx, fy] = platz ? [mitte(platz).x * FELD, mitte(platz).y * FELD] : [hx, hy - 48];
      const t = ruhig ? 0 : zeit;
      // Ein paar Schläge, dann gleiten sie wieder. In der Kurve legen sie sich hinein.
      const schlag = (i: number, je: number, dauer: number, ruht: number) => { const q = (t + i * 1.7) / dauer; return 0.55 + 2 * Math.PI * je * (Math.floor(q) + THREE.MathUtils.smootherstep(q % 1, 0, 1 - ruht)); };
      const vogel = (m: Modell, i: number, u: number, mx: number, mz: number, r: number, hoch: number, gr: number, phase: number, neigt: number) => { const [x, z] = [mx + Math.cos(u) * r, mz + Math.sin(u) * r * 0.7]; if (!sichtbar(x, z, 20)) return; Q.setFromEuler(AXT.set(Math.sin(t * 0.7 + i) * 0.08, Math.atan2(-Math.sin(u), Math.cos(u) * 0.7), neigt, 'YXZ')); S(m).dazu(M.compose(P.set(x, hoch, z), Q, G.setScalar(gr)), undefined, phase); };
      for (let i = 0; i < 11; i++) vogel('moewe', i, t * (0.13 + (i % 4) * 0.025) + i * 2.4, hx, hy + 6, 13 + (i % 5) * 6.5, 9 + (i % 4) * 2.6 + Math.sin(t * 0.4 + i * 2) * 1.6, 1.35, schlag(i, 5 + (i % 3), 6 + (i % 4), 0.55), 0.32);
      // Ein Schwarm Tauben kreist dicht beieinander über dem Markt und legt sich gemeinsam in die Kurve.
      const markt = w.bauten.find((q) => q.art === 'markt');
      if (markt) { const c = mitte(markt); const u0 = t * 0.34; for (let i = 0; i < 16; i++) vogel(i % 5 === 2 ? 'taubeWeiss' : 'taube', i, u0 - (i % 6) * 0.055 - Math.sin(i * 7.3) * 0.02, c.x * FELD, c.y * FELD, 15 + (i % 4) * 0.95 + Math.sin(t * 0.8 + i) * 0.4, 14.5 + Math.sin(u0 * 1.7) * 1.8 + ((i * 5) % 7) * 0.22, 1.05, schlag(i * 0.3, 14, 3.4, 0.22), 0.42 + Math.sin(u0 * 2) * 0.12); }
      if (ze > 0) for (let i = 0; i < [0, 2, 1, 1, 6][ze]!; i++) { const u = t * [0, 0.018, 0.035, 0.11, 0.1][ze]! * (1 + i * 0.13) + i * 2.1 + 0.6; const r = [0, 62, 70, 85, 40][ze]! + i * 9; const hoch = [0, 24, 26, 27, 19][ze]! + (i % 3) * 2.5; Q.setFromEuler(new THREE.Euler(0, ze === 1 ? 0.6 : Math.atan2(-Math.sin(u), Math.cos(u) * 0.7), ze === 3 ? 0.22 : 0, 'YXZ')); S('flieger', ze).dazu(M.compose(P.set(fx + Math.cos(u) * r, hoch + Math.sin(t * 0.5 + i) * 0.7, fy + Math.sin(u) * r * 0.7), Q, G.setScalar(ze === 4 ? 1.05 : 1.3))); }
    }
    for (const [k, q] of schwarm) if (istBewegt(k)) q.fertig();
    durchscheinen(!!laeuftGerade?.gegen);
    rauch.fertig(sonne, grund);
    gischt.count = wellen; gischt.instanceMatrix.needsUpdate = true;
  }

  const FARBE = new THREE.Color();
  let geistMerk = '';
  function vorschau(a: Abgeleitet, g: Geist, gewaehlt: Bau | null) {
    const b = g ?? gewaehlt;
    const merk = g ? `${g.art}${g.x},${g.y},${g.ok},${g.wie?.id ?? ''},${g.felder?.join() ?? ''},${g.start?.length ?? 0},${a.fassung},${zeitalter}` : gewaehlt ? `w${gewaehlt.id},${a.fassung}` : '';
    if (merk === geistMerk) return;
    geistMerk = merk;
    geistNetz.visible = !!g && g.art !== 'weg'; ring.visible = false;
    let n = 0;
    const auf = (i: number, f: string) => { if (n >= 420) return; const [x, y] = [(i % N) + 0.5, Math.floor(i / N) + 0.5]; kacheln.setMatrixAt(n, stell(x * FELD, Math.max(MEER, hoehe(x, y)) + 0.16, y * FELD)); kacheln.setColorAt(n++, FARBE.set(f)); };
    if (b) {
      const m = mitte(b);
      if (g && g.art !== 'weg') {
        geistNetz.geometry = geo(modellFuer(g.art, g.wie?.stufe ?? 0, g.wie?.id ?? 0), g.wie ? epocheVon(g.wie) : zeitalter);
        geistNetz.position.set(m.x * FELD, 0.05, m.y * FELD);
        geistStoff.emissive.set(g.ok ? 0x123a10 : 0x6a1208);
        for (let y = 0; y < BAU[g.art].t; y++) for (let x = 0; x < BAU[g.art].b; x++) auf(nr(g.x + x, g.y + y), g.ok ? '#7fe05a' : '#ff5a3c');
      }
      if (g?.start) for (const i of g.start) auf(i, '#ffffff');
      if (g?.felder) for (const i of g.felder) auf(i, g.ok ? '#ffe28a' : '#ff5a3c');
      const q = BAU[b.art].gebiet;
      if (q) gebietFelder(b.art, b.x, b.y, (i) => { if (KARTE.feld[i] === q.feld && !a.belegt[i] && a.naechstes[i] === -1 && (g ? !a.gebiet[i] : a.gebiet[i] === (gewaehlt as Bau).id)) auf(i, '#ffd257'); });
      const r = b.art === 'wachturm' ? reichweite(g ? g.wie ?? ({ zeit: zeitalter } as Bau) : (gewaehlt as Bau)) : BAU[b.art].umkreis;
      if (r) { ring.visible = true; ring.position.set(m.x * FELD, 0.4, m.y * FELD); ring.scale.setScalar(r * FELD); }
      if (gewaehlt && !g) for (let y = 0; y < BAU[b.art].t; y++) for (let x = 0; x < BAU[b.art].b; x++) auf(nr(b.x + x, b.y + y), '#ffffff');
    }
    kacheln.count = n; kacheln.instanceMatrix.needsUpdate = true;
    if (kacheln.instanceColor) kacheln.instanceColor.needsUpdate = true;
  }

  const strahl = new THREE.Raycaster();
  const eben = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let [breite, hoeheB] = [1, 1];
  const boden = (px: number, py: number) => { strahl.setFromCamera(new THREE.Vector2((px / breite) * 2 - 1, 1 - (py / hoeheB) * 2), kamera); const p = strahl.ray.intersectPlane(eben, new THREE.Vector3()); return { x: p?.x ?? 0, z: p?.z ?? 0 }; };
  const tag = new THREE.Color();

  type Stueck = [THREE.BufferGeometry, number, number, number];
  /** Kleines Fotostudio auf derselben Leinwand. Danach stimmt ihre Größe wieder. */
  function atelier(bw: number, bh: number, tu: (auge: THREE.PerspectiveCamera, netze: (q: Stueck[]) => void, knips: () => string) => void) {
    const studio = new THREE.Scene();
    const licht = new THREE.DirectionalLight(0xffefd6, 3); licht.position.set(-3, 6, 4);
    studio.add(licht, new THREE.HemisphereLight(0xe4f0ff, 0xa89878, 1.9));
    const auge = new THREE.PerspectiveCamera(26, bw / bh, 1, 200);
    const blatt = document.createElement('canvas'); blatt.width = bw; blatt.height = bh;
    const stift = blatt.getContext('2d')!;
    const gruppe = new THREE.Group(); studio.add(gruppe);
    const [wolken, nachts] = [w3.uni.uWolken.value, w3.uni.uNacht.value];
    w3.uni.uWolken.value = 0; w3.uni.uNacht.value = 0;
    renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(bw, bh, false); renderer.setClearColor(0, 0);
    tu(auge, (q) => { gruppe.clear(); for (const [g, x, y, z] of q) for (const k of [g, g.userData['gruen'] as THREE.BufferGeometry | undefined]) if (k) { const n = new THREE.Mesh(k, k !== g ? gruenstoff : stoffVon(k)); n.position.set(x, y, z); gruppe.add(n); } }, () => { renderer.render(studio, auge); stift.clearRect(0, 0, bw, bh); stift.drawImage(renderer.domElement, 0, 0); return blatt.toDataURL('image/png'); });
    w3.uni.uWolken.value = wolken; w3.uni.uNacht.value = nachts;
    // Die Nachbearbeitung merkt sich die alte Größe und täte sonst nichts: Das Spiel bliebe so grob wie die kleinen Fotos.
    if (breite > 1) { nach.groesse(breite, hoeheB - 1); nach.groesse(breite, hoeheB); }
  }

  return {
    zeichnen(w, a, b, geist, gewaehlt, dt, lauf) {
      zeit += dt; ohneZeichen = !!b.frei; fern = !b.frei && b.weit > (schlicht ? 40 : 62);
      w3.uni.uZeit.value = ruhig ? 0 : zeit;
      // Ein Tag dauert acht Minuten, die Nacht ist kurz und nie wirklich dunkel. Fenster und Leuchtturm leuchten dann.
      const uhr = ruhig ? 0.2 : (((globalThis as { __goldTag?: number }).__goldTag ?? lauf / 480 + 0.12) % 1);
      const nachtUhr = Math.max(0, Math.min(1, (Math.abs(uhr - 0.5) * -1 + 0.5 - 0.36) / 0.08)) * 0.85;
      daemmert += ((w.staunen?.art === 'gluehen' && !ruhig ? 0.62 : 0) - daemmert) * Math.min(1, dt * 0.7);
      const nacht = Math.max(nachtUhr, daemmert);
      const abend = Math.max(0, 1 - Math.abs(Math.abs(uhr - 0.5) - 0.17) / 0.09);
      w3.uni.uNacht.value = nacht;
      sonne.color.setRGB(1, 0.92 - abend * 0.24 - nacht * 0.25, 0.8 - abend * 0.42 + nacht * 0.1).lerp(tag.setRGB(0.5, 0.65, 1), nacht);
      wetter(w, b, dt);
      sonne.intensity = (3 - nacht * 1.9) * (1 - grau * 0.72); grund.intensity = (1.55 - nacht * 0.62) * (1 - grau * 0.2);
      grund.color.setRGB(0.86 - nacht * 0.4, 0.92 - nacht * 0.32, 1);
      dunst.setRGB(0.52 + abend * 0.2, 0.7 - abend * 0.12, 0.78 - abend * 0.18).lerp(tag.setRGB(0.05, 0.09, 0.18), nacht).lerp(tag.setRGB(0.3, 0.37, 0.42), grau * 0.7 * (1 - nacht));
      (meer.stoff.uniforms['uDunst']!.value as THREE.Color).copy(dunst);
      (meer.stoff.uniforms['uLicht']!.value as THREE.Color).setRGB(1, 1 - abend * 0.12, 1 - abend * 0.2).multiplyScalar((1 - nacht * 0.62) * (1 - grau * 0.45));

      if (ersteRunde) zeitalter = w.ansicht;
      else if (w.ansicht !== zeitalter) {
        const k = w.bauten.find((q) => q.art === 'kontor');
        if (k) kern = mitte(k);
        wandel = ruhig ? null : { von: zeitalter, seit: zeit }; zeitalter = w.ansicht; fassung = -1;
      }
      if (wandel) { const r = (zeit - wandel.seit) * WANDEL_TEMPO; welle.visible = true; welle.position.set(kern.x * FELD, 0.5, kern.y * FELD); welle.scale.setScalar(Math.max(0.1, r * FELD)); welleStoff.opacity = 0.85 * Math.max(0, 1 - r / 48); if (r > 60) { wandel = null; welle.visible = false; } waechst = Math.max(1, waechst); }
      w3.uni.uWolken.value = ruhig ? 0 : 0.2 * (1 - nacht);
      w3.uni.uZimmer.value = zeitalter >= 3 ? 1 : 0;
      schein.visible = nacht > 0.05 && !istDa(w, 'strom'); scheinStoff.color.set(zeitalter === 4 ? 0x7fe6e0 : zeitalter === 3 ? 0xffe9c4 : 0xffc46a).multiplyScalar(nacht * 0.55);
      const r0 = b.frei ? 260 : b.weit * 0.72 + 34;
      const versetzt = Math.hypot(b.x - sicht.x, b.z - sicht.z) > 12 || Math.abs(r0 - sicht.r) > 9;
      if (versetzt) sicht = { x: b.x, z: b.z, r: r0 };
      const merk = w.bauten.reduce((s, q) => (q.kaputt || q.pause ? `${s}${q.id}${q.kaputt ? 'k' : 'p'},` : s), `${istDa(w, 'ernte') ? 'e' : ''}${(ernte = ruhig ? 1 : Math.floor(lauf / 45))}`);
      const neuerSchaden = merk !== schaden; schaden = merk;
      if (a.fassung !== fassung) { fassung = a.fassung; wegeAufbauen(w, a); waldBauen(w, a); aufbauen(w, a); } else if (waechst || versetzt || neuerSchaden) aufbauen(w, a);
      bewegtes(w, a, b, dt, lauf);
      vorschau(a, geist, gewaehlt);
      kamera.position.set(b.x, 0, b.z).addScaledVector(RICHTUNG, b.weit);
      kamera.lookAt(b.x, 0, b.z);
      const fov = b.frei?.fov ?? (breite < hoeheB ? 40 : 32);
      if (kamera.fov !== fov) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
      if (b.frei) {
        kamera.position.set(...b.frei.von); kamera.lookAt(...b.frei.nach);
        if (kamera.far < 900) { kamera.far = 900; kamera.updateProjectionMatrix(); }
        if (!himmel) himmelBauen();
        const u = himmel!.material.uniforms;
        himmel!.position.copy(kamera.position);
        (u['uRand']!.value as THREE.Color).copy(dunst); (u['uOben']!.value as THREE.Color).setRGB(0.13 + abend * 0.16, 0.36 - abend * 0.06, 0.72 - abend * 0.08).lerp(tag.setRGB(0.012, 0.025, 0.075), nacht);
        (u['uSonne']!.value as THREE.Color).setRGB(1, 0.8 - abend * 0.3, 0.55 - abend * 0.35).multiplyScalar(1 - nacht); u['uNacht']!.value = nacht; u['uZeit']!.value = zeit;
      }
      // Der Schatten wandert in ganzen Schritten mit, sonst flimmern die Kanten beim Schieben.
      const gr = Math.max(26, Math.min(95, b.weit * 0.52));
      const sk = sonne.shadow.camera;
      if (Math.abs(sk.right - gr) > gr * 0.04) { sk.left = sk.bottom = -gr; sk.right = sk.top = gr; sk.near = 1; sk.far = 260; sk.updateProjectionMatrix(); }
      const schritt = (gr * 2) / 2048 * 8;
      sonne.target.position.set(Math.round(b.x / schritt) * schritt, 0, Math.round(b.z / schritt) * schritt);
      sonne.position.copy(sonne.target.position).add(P.set(-78, 92 - abend * 30, 44));
      (meer.stoff.uniforms['uSonne']!.value as THREE.Vector3).set(-78, 92 - abend * 30, 44).normalize();
      if (feuer >= 0) {
        feuer += dt;
        const t = w.bauten.filter((q) => BAU[q.art].wunder).pop();
        const m = feuerOrt ?? (t && !b.frei ? mitte(t) : { x: b.x / FELD, y: b.z / FELD });
        const gross = b.frei ? 2.4 : 1;
        for (let i = 0; i < 420; i++) {
          const r = Math.floor(i / 60); const s = feuer - 0.4 - r * 0.9; const k = s % 6.3;
          if (s < 0 || k > 2) { funken.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; }
          const [u, v] = [i * 2.39996, Math.acos(1 - (2 * ((i % 60) + 0.5)) / 60)]; const weit = 9 * gross * (1 - Math.exp(-k * 2.2));
          funken.setMatrixAt(i, stell(m.x * FELD + (streu(r, 3) - 0.5) * 34 * gross * 1.2 + Math.cos(u) * Math.sin(v) * weit, (b.frei ? 27 : 26) + streu(r, 4) * 10 * (b.frei ? 1.6 : 1) + Math.cos(v) * weit - k * k * 1.6, m.y * FELD + (streu(r, 5) - 0.5) * 34 + Math.sin(u) * Math.sin(v) * weit, 0, 0.3 * gross * 0.8 * (1 - k / 2) + (b.frei ? 0 : 0.06 * (1 - k / 2))));
          funken.setColorAt(i, FARBE.setHSL(streu(r, 6), 0.9, 0.62));
        }
        funken.instanceMatrix.needsUpdate = true; if (funken.instanceColor) funken.instanceColor.needsUpdate = true;
        funken.visible = !ruhig && feuer < 16; if (feuer > 16) feuer = -1;
      }
      renderer.info.reset();
      nach.rendern(dt, { tempo: 0, turbo: 0 });
      const info = (globalThis as { __goldInfo?: Record<string, number> }).__goldInfo;
      if (info) Object.assign(info, { dreiecke: renderer.info.render.triangles, aufrufe: renderer.info.render.calls });
    },
    groesseAendern(b, h) { breite = b; hoeheB = h; kamera.aspect = b / h; kamera.fov = b < h ? 40 : 32; kamera.updateProjectionMatrix(); nach.groesse(b, h); },
    boden,
    zeigt(px, py, w) {
      const p = boden(px, py);
      let bau: Bau | null = null;
      let nah = 1e9;
      const kiste = new THREE.Box3();
      const wo = new THREE.Vector3();
      for (const b of w.bauten) {
        const q = BAU[b.art];
        kiste.min.set(b.x * FELD, -1, b.y * FELD); kiste.max.set((b.x + q.b) * FELD, Math.max(1.5, Math.min(14, hochVon(b.art, b.stufe, b.id, epocheVon(b)) * 0.8)), (b.y + q.t) * FELD);
        if (strahl.ray.intersectBox(kiste, wo)) { const d = wo.distanceTo(strahl.ray.origin); if (d < nah) { nah = d; bau = b; } }
      }
      const g = w.treibgut?.feld;
      const treibgut = g !== undefined && strahl.ray.distanceToPoint(wo.set(((g % N) + 0.5) * FELD, 1, (Math.floor(g / N) + 0.5) * FELD)) < 3.4;
      return { x: p.x / FELD, y: p.z / FELD, bau, treibgut };
    },
    /** Kleine Bilder für das Baumenü: dieselben Modelle wie im Spiel, je Zeitalter einmal fotografiert. */
    bilder(e) {
      const r: Partial<Record<Art, string>> = {};
      atelier(168, 168, (auge, netze, knips) => {
        for (const art of Object.keys(BAU) as Art[]) {
          if (art === 'weg') continue;
          const g = geo(modellFuer(art, WUNDER[art]?.length ?? 0), e);
          netze([[g, 0, 0, 0], ...(art === 'windrad' ? [[geo('rotor', e), ...ROTOR] as Stueck] : art === 'riesenrad' ? [[geo('rad', e), ...RAD_NABE] as Stueck] : art === 'oelpumpe' ? [[geo('pumpe', e), ...PUMPE] as Stueck] : []), ...(art === 'muehle' ? [[geo('fluegel', e), ...NABE[e]] as Stueck] : [])]);
          const h = art === 'riesenrad' ? 15.5 : Math.min(art === 'sternenlift' ? 22 : 99, Math.max(1, g.boundingBox!.max.y)); const gr = Math.max(BAU[art].b, BAU[art].t) * FELD;
          auge.position.set(0, h * 0.4, 0).addScaledVector(P.set(0.6, 0.62, 0.8).normalize(), Math.max(gr * 2.55, h * 2.75)); auge.lookAt(0, h * 0.38, 0);
          r[art] = knips();
        }
      });
      return r;
    },
    zeitbilder() {
      const r: string[] = [];
      atelier(480, 200, (auge, netze, knips) => {
        for (const e of ZEITEN) {
          netze([[geo('haus3a', e), -6.4, 0, 0], [geo('haus2b', e), 0, 0, -1], ...(e < 0 ? [[geo(e === -2 ? 'jaeger' : 'olivenhain', e), 6.6, 0, -1.5] as [THREE.BufferGeometry, number, number, number]] : [[geo('muehle', e), 6.6, 0, -1.5], [geo('fluegel', e), 6.6 + NABE[e][0], NABE[e][1], -1.5 + NABE[e][2]]] as [THREE.BufferGeometry, number, number, number][]), [geo('karren', e), 3.2, 0, 3.2], [geo('mensch0', e), -2.6, 0, 3.6], [geo('mensch1', e), -1.7, 0, 3.8], [geo('mensch3', e), -1, 0, 3.9], [geo('haus1b', e), -12.6, 0, -1], [geo('haus0a', e), 12.8, 0, -1], [geo('baum0'), 10, 0, 2.5], [geo('baum1'), -9.6, 0, 2.6]]);
          auge.position.set(7, 9.5, 27); auge.lookAt(0, 3.7, 0);
          r.push(knips());
        }
      });
      return r;
    },
    feuerwerk(ort) { feuer = 0; feuerOrt = ort ?? null; },
    wechseln() { ersteRunde = true; fassung = -1; wandel = null; welle.visible = false; geboren.clear(); fahrten.length = 0; kurs.clear(); eigene.clear(); furche.clear(); hervor = new Set(); laufVor = 0; feuer = -1; funken.visible = false; },
    hervorheben(ids) { hervor = ids; },
    beleben(an) { ruhig = !an; },
    gefecht(g, b) { laeuftGerade = g; if (b) befehl = b; },
    aufraeumen() {
      schlacht.aufraeumen(); nach.aufraeumen(); meer.aufraeumen(); w3.aufraeumen(); rauch.weg();
      for (const g of koerper.values()) { (g.userData['gruen'] as THREE.BufferGeometry | undefined)?.dispose(); g.dispose(); }
      saumBild.dispose(); gischtBild.dispose(); gischt.dispose(); scheinBild.dispose(); saum.dispose(); schein.dispose(); scheinStoff.dispose();
      for (const s of [...schwarm.values(), ...wald.values()]) s.ablegen();
      for (const s of [w3.haus, w3.ding, w3.laub, w3.gras, gruenstoff, lebt, durch]) s.dispose();
      gruenstoff.map?.dispose();
      himmel?.geometry.dispose(); himmel?.material.dispose();
      for (const q of [blatt, wurm, bogen]) { q.geometry.dispose(); q.material.dispose(); }
      land.geometry.dispose(); strasse.geometry.dispose(); kugel.dispose(); flammen.geometry.dispose(); regen.geometry.dispose(); sonne.shadow.map?.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
