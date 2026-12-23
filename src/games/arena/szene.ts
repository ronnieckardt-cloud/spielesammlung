import * as THREE from 'three';
import { rng } from '../../core/rng';
import { nachbearbeitungBauen } from '../laufen/effekte';
import { schattenEinrichten, umgebungBauen } from '../laufen/licht';
import { formenFreigeben, gegnerBewegen, gegnerfigur, heldBauen, heldBewegen } from './figuren3d';
import type { Figur } from './figuren3d';
import { BOMBE_R, begleiter, sicht, sprungRadius } from './logik';
import type { HeldArt, Lauf, Meldung } from './logik';
import { ORTE_DATEN } from './orte';
import { ortBauen, raum3dBauen } from './platz3d';
import type { Platz3d, Raum3d } from './platz3d';
import { HALB_B, HALB_L } from './raum';
import type { Raum } from './raum';

/** Arena Brawler in 3-D. Nur Darstellung: Sie bekommt den Lauf gereicht und zeigt ihn, Regeln stehen in `logik.ts`. */
export type Szene = {
  zeichnen: (l: Lauf, dt: number, auswahl: boolean) => void;
  melden: (m: Meldung, l: Lauf) => void;
  groesse: (b: number, h: number, unten: number) => void;
  aufraeumen: () => void;
};

const SICHT = 28;
/** Blickwinkel über dem Boden. Steiler sieht man die Figuren nur noch von oben, flacher verdecken Klötze den Weg. */
const NEIGUNG = 0.96;

const MARKEN = 16;
const FUNKEN = 170;
const TEILE = 90;
const KLECKSE = 110;
const KUGELN = 160;

export function szeneBauen(leinwand: HTMLCanvasElement, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(SICHT, 1, 1, 160);
  let spiegel = umgebungBauen(renderer);
  szene.environment = spiegel?.texture ?? null;
  const hemi = new THREE.HemisphereLight();
  const sonne = new THREE.DirectionalLight('#ffffff', 3);
  schattenEinrichten(sonne);
  Object.assign(sonne.shadow.camera, { left: -8, right: 8, top: 11, bottom: -11, near: 1, far: 50 });
  sonne.shadow.mapSize.set(2048, 2048);
  sonne.position.set(-7, 17, 6);
  const nebel = new THREE.Fog('#ffffff', 40, 80);
  szene.fog = nebel;
  szene.background = new THREE.Color();
  szene.add(hemi, sonne, sonne.target);
  const z = rng(11);
  const weg: { dispose: () => void }[] = [];
  const merke = <T extends { dispose: () => void }>(x: T): T => { weg.push(x); return x; };
  const h = new THREE.Object3D();
  const farbe = new THREE.Color();

  const nach = nachbearbeitungBauen(renderer, szene, kamera, (s) => {
    sonne.castShadow = s >= 2;
    renderer.shadowMap.enabled = s >= 2;
    szene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true;
    });
  }, ruhig, '__arenaQualitaet', { staerke: 0.38, schwelle: 1.15 });

  const instanzen = (geo: THREE.BufferGeometry, stoff: THREE.Material, n: number, schatten = false) => {
    const m = new THREE.InstancedMesh(merke(geo), merke(stoff), n);
    m.frustumCulled = false;
    m.castShadow = schatten;
    h.scale.setScalar(0);
    h.updateMatrix();
    for (let i = 0; i < n; i++) { m.setMatrixAt(i, h.matrix); m.setColorAt(i, farbe.set('#ffffff')); }
    szene.add(merke(m));
    return m;
  };
  const leinwandbild = (g: number, malen: (c: CanvasRenderingContext2D) => void) => {
    const b = document.createElement('canvas');
    b.width = b.height = g;
    malen(b.getContext('2d')!);
    const t = merke(new THREE.CanvasTexture(b));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // --- Weiche Bodenschatten: gelten auf jeder Stufe und zeigen, wo jemand landet ---
  const fleckBild = leinwandbild(64, (c) => {
    const v = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    v.addColorStop(0.55, 'rgba(255,255,255,.6)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = v;
    c.fillRect(0, 0, 64, 64);
  });
  const flach = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const schatten = instanzen(flach(), new THREE.MeshBasicMaterial({ map: fleckBild, color: '#120c33', transparent: true, opacity: 0.42, depthWrite: false, fog: false }), 40);
  schatten.renderOrder = 2;

  // --- Farbkleckse: bleiben liegen, bis der Raum wechselt ---
  const klecksBild = leinwandbild(128, (c) => {
    c.fillStyle = '#fff';
    const zz = rng(5);
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const w = (i / 40) * 6.2832;
      const r = 30 + 9 * Math.sin(w * 5) + 6 * Math.sin(w * 8 + 1);
      c.lineTo(64 + Math.cos(w) * r, 64 + Math.sin(w) * r);
    }
    c.fill();
    for (let i = 0; i < 9; i++) {
      const w = zz.zahl() * 6.28;
      const r = 44 + zz.zahl() * 12;
      c.beginPath();
      c.arc(64 + Math.cos(w) * r, 64 + Math.sin(w) * r, 3 + zz.zahl() * 4, 0, 7);
      c.fill();
    }
  });
  const kleckse = instanzen(flach(), new THREE.MeshStandardMaterial({ map: klecksBild, transparent: true, alphaTest: 0.35, roughness: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), KLECKSE);
  kleckse.renderOrder = 1;
  kleckse.receiveShadow = true;
  let klecksNr = 0;
  const klecksen = (x: number, zz: number, g: number, f: string) => {
    // Nicht über den Zaun hinaus.
    const r = g / 2;
    h.position.set(Math.max(-HALB_B + r * 0.8, Math.min(HALB_B - r * 0.8, x)), 0.016 + (klecksNr % 20) * 0.0004, Math.max(-HALB_L + r * 0.8, Math.min(HALB_L - r * 0.8, zz)));
    h.rotation.set(0, z.zahl() * 6.28, 0);
    h.scale.set(g, 1, g * (0.8 + z.zahl() * 0.4));
    h.updateMatrix();
    kleckse.setMatrixAt(klecksNr % KLECKSE, h.matrix);
    kleckse.setColorAt(klecksNr % KLECKSE, farbe.set(f));
    klecksNr++;
    kleckse.instanceMatrix.needsUpdate = true;
    kleckse.instanceColor!.needsUpdate = true;
  };
  const wischen = () => {
    h.scale.setScalar(0);
    h.updateMatrix();
    for (let i = 0; i < KLECKSE; i++) kleckse.setMatrixAt(i, h.matrix);
    kleckse.instanceMatrix.needsUpdate = true;
    klecksNr = 0;
  };

  // --- Kugeln: eigene rund und länglich, fremde mit Stacheln. Form, nicht nur Farbe. ---
  const eigene = instanzen(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.12, envMapIntensity: 0.8 }), KUGELN);
  const fremdKern = instanzen(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2f55').multiplyScalar(1.5), toneMapped: false, fog: false }), KUGELN);
  const fremdHof = instanzen(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: '#3a0520', side: THREE.BackSide, fog: false }), KUGELN);
  const fremdGlanz = instanzen(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff2a8', toneMapped: false, fog: false }), KUGELN);

  // --- Farbspritzer, Schrauben und Zahnräder ---
  const tropfen = instanzen(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.08 }), FUNKEN);
  const zahnrad = new THREE.Shape();
  for (let i = 0; i < 32; i++) {
    const r = i % 4 < 2 ? 0.15 : 0.11;
    zahnrad.lineTo(Math.cos((i / 32) * 6.2832) * r, Math.sin((i / 32) * 6.2832) * r);
  }
  const loch = new THREE.Path();
  loch.absarc(0, 0, 0.05, 0, 7, true);
  zahnrad.holes.push(loch);
  const teile = instanzen(new THREE.ExtrudeGeometry(zahnrad, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.4, envMapIntensity: 1.2 }), TEILE, true);
  type Flug = { x: number; y: number; z: number; vx: number; vy: number; vz: number; rest: number; g: number };
  const leer = (): Flug => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, rest: 0, g: 0 });
  const tropfenFlug = Array.from({ length: FUNKEN }, leer);
  const teileFlug = Array.from({ length: TEILE }, leer);
  let [tNr, sNr] = [0, 0];
  const spritzen = (x: number, y: number, zz: number, n: number, wucht: number, f: readonly string[], g = 0.075) => {
    if (ruhig) return;
    for (let i = 0; i < n; i++) {
      const w = z.zahl() * 6.2832;
      const v = wucht * (0.35 + z.zahl() * 0.8);
      Object.assign(tropfenFlug[tNr]!, { x, y, z: zz, vx: Math.cos(w) * v, vz: Math.sin(w) * v, vy: wucht * (0.5 + z.zahl() * 0.8), rest: 0.35 + z.zahl() * 0.35, g: g * (0.6 + z.zahl() * 0.8) });
      tropfen.setColorAt(tNr, farbe.set(f[i % f.length]!));
      tNr = (tNr + 1) % FUNKEN;
    }
    tropfen.instanceColor!.needsUpdate = true;
  };
  const zerlegen = (x: number, zz: number, n: number, f: readonly string[]) => {
    if (ruhig) return;
    for (let i = 0; i < n; i++) {
      const w = z.zahl() * 6.2832;
      const v = 1.4 + z.zahl() * 2.6;
      Object.assign(teileFlug[sNr]!, { x, y: 0.4, z: zz, vx: Math.cos(w) * v, vz: Math.sin(w) * v, vy: 3 + z.zahl() * 3, rest: 1.1 + z.zahl() * 0.7, g: 0.7 + z.zahl() * 0.7 });
      teile.setColorAt(sNr, farbe.set(f[i % f.length]!));
      sNr = (sNr + 1) % TEILE;
    }
    teile.instanceColor!.needsUpdate = true;
  };

  // --- Ansagen am Boden: 0 Kreis, 1 Bahn, 2 Ring um den Gegner, 3 Zielring des Helden ---
  const markenGeo = merke(flach());
  const marken = Array.from({ length: MARKEN }, () => {
    const s = merke(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { p: { value: 0 }, art: { value: 0 }, mass: { value: new THREE.Vector2(1, 1) }, farbe: { value: new THREE.Color('#ff3020') } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform float p, art; uniform vec2 mass; uniform vec3 farbe;
        void main(){
          vec2 q = (vUv - .5) * 2.; float a = 0.;
          if (art < .5) { float r = length(q); float e = .07 / mass.x * 2.; a = r < p ? .5 : .2; a = max(a, smoothstep(1. - e * 1.4, 1. - e, r)); a *= 1. - smoothstep(.98, 1., r); }
          else if (art < 1.5) { vec2 m = (vUv - .5) * mass; float rand = step(mass.x * .5 - .06, abs(m.x)); float vor = vUv.y;
            float zacke = fract(vor * mass.y * .9 + abs(m.x) * .9 - 0.); a = (vor < p ? .34 : .14) + step(zacke, .3) * .26 + rand * .6; a *= smoothstep(0., .04, vor); }
          else if (art < 2.5) { float r = length(q); a = smoothstep(p - .16, p, r) * (1. - smoothstep(p, p + .04, r)) * .95 + (1. - smoothstep(0., p, r)) * .12; }
          else { float r = length(q); float w = atan(q.y, q.x); a = smoothstep(.72, .76, r) * (1. - smoothstep(.94, .98, r)) * step(.32, fract(w * .6366)); }
          if (a < .01) discard;
          gl_FragColor = vec4(farbe, a);
          #include <colorspace_fragment>
        }`,
    }));
    const m = new THREE.Mesh(markenGeo, s);
    m.visible = false;
    m.renderOrder = 3;
    m.frustumCulled = false;
    szene.add(m);
    return m;
  });
  let markeNr = 0;
  const marke = (art: number, x: number, zz: number, b: number, l: number, p: number, dreh = 0, f = '#ff2a18') => {
    const m = marken[markeNr];
    if (!m) return;
    markeNr++;
    m.visible = true;
    m.position.set(x, 0.03 + markeNr * 0.0008, zz);
    m.rotation.y = dreh;
    m.scale.set(b, 1, l);
    const u = m.material.uniforms;
    u['p']!.value = p;
    u['art']!.value = art;
    u['mass']!.value.set(b, l);
    u['farbe']!.value.set(f);
  };

  // --- Lebensbalken ---
  const balkenGeo = new THREE.PlaneGeometry(1, 1);
  const balkenH = instanzen(balkenGeo, new THREE.MeshBasicMaterial({ color: '#1a1433', depthTest: false, transparent: true, opacity: 0.85, fog: false, toneMapped: false }), 24);
  const balkenV = instanzen(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, fog: false, toneMapped: false }), 24);
  balkenH.renderOrder = 8;
  balkenV.renderOrder = 9;

  // --- Wellen (Superkraft, Landung) und Blitze ---
  const wellenGeo = merke(new THREE.TorusGeometry(1, 0.07, 8, 56).rotateX(-Math.PI / 2));
  const wellen = Array.from({ length: 6 }, () => {
    const s = merke(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    const m = new THREE.Mesh(wellenGeo, s);
    m.visible = false;
    szene.add(m);
    return { m, s, zeit: 9, r: 1, dauer: 0.4 };
  });
  let welleNr = 0;
  const welle = (x: number, zz: number, r: number, f: string, dauer = 0.4) => {
    const w = wellen[welleNr++ % wellen.length]!;
    w.m.position.set(x, 0.12, zz);
    w.s.color.set(f);
    Object.assign(w, { zeit: 0, r, dauer });
  };
  const blitzGeo = merke(new THREE.BoxGeometry(1, 1, 1));
  const blitzStoff = merke(new THREE.MeshBasicMaterial({ color: new THREE.Color('#9be8ff').multiplyScalar(1.6), toneMapped: false, fog: false }));
  const blitze = Array.from({ length: 24 }, () => {
    const m = new THREE.Mesh(blitzGeo, blitzStoff);
    m.visible = false;
    szene.add(m);
    return { m, rest: 0 };
  });
  let blitzNr = 0;

  // --- Einzelstücke: Herzen, Begleiter, Seifenblase, Farbbombe, Sterne ---
  const herzForm = new THREE.Shape();
  herzForm.moveTo(0, -0.22);
  herzForm.bezierCurveTo(-0.42, 0.08, -0.22, 0.36, 0, 0.16);
  herzForm.bezierCurveTo(0.22, 0.36, 0.42, 0.08, 0, -0.22);
  const herzStoff = new THREE.MeshStandardMaterial({ roughness: 0.25, emissive: '#ff2040', emissiveIntensity: 0.4, color: '#ff4060' });
  const herzNetz = instanzen(new THREE.ExtrudeGeometry(herzForm, { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }).translate(0, 0, -0.05), herzStoff, 6, true);
  const begleitNetz = instanzen(new THREE.SphereGeometry(0.2, 18, 14), new THREE.MeshStandardMaterial({ roughness: 0.15, emissive: '#ffffff', emissiveIntensity: 0.25 }), 3, true);
  ['#ff5aa8', '#ffd23f', '#38e1ff'].forEach((f, i) => begleitNetz.setColorAt(i, farbe.set(f)));
  const blaseStoff = merke(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n, v; void main(){ float f = pow(1. - max(0., dot(normalize(n), normalize(v))), 2.2); vec3 c = .6 + .4 * cos(6.28 * (f * 1.3 + vec3(0., .33, .67))); gl_FragColor = vec4(c, .08 + f * .85); }',
  }));
  const blase = new THREE.Mesh(merke(new THREE.SphereGeometry(0.85, 30, 22)), blaseStoff);
  blase.visible = false;
  szene.add(blase);
  const bombe = new THREE.Mesh(merke(new THREE.SphereGeometry(0.34, 20, 14)), merke(new THREE.MeshStandardMaterial({ color: '#38b6ff', roughness: 0.2, emissive: '#1b74ff', emissiveIntensity: 0.5 })));
  bombe.castShadow = true;
  bombe.visible = false;
  szene.add(bombe);
  const sterne = instanzen(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: '#ffe45c', toneMapped: false }), 24);

  // --- Was gerade steht ---
  let ort: Platz3d | null = null;
  let ortNr = -1;
  let raum: Raum3d | null = null;
  let raumVon: Raum | null = null;
  let held: (Figur & { farbe: string }) | null = null;
  let heldArt: HeldArt | null = null;
  const figuren = new Map<number, Figur>();
  let uhr = 0;
  let tempo = 0;
  let schuss = 0;
  let blick = 0;
  let offen = 0;
  let jubel = 0;
  let umfallen = 0;
  let wackel = 0;
  let nah = 1;
  let erstes = true;
  let aspekt = 1;
  let bildHoehe = 700;
  let unten = 0;
  const zielOrt = new THREE.Vector3();
  const kameraOrt = new THREE.Vector3();

  const heldTauschen = (art: HeldArt) => {
    if (held) { szene.remove(held.gruppe); held.stoff.dispose(); }
    held = heldBauen(art);
    heldArt = art;
    held.gruppe.scale.setScalar(1.26);
    held.gruppe.rotation.order = 'YXZ';
    umfallen = 0;
    szene.add(held.gruppe);
  };
  const figurWeg = (id: number) => {
    const f = figuren.get(id);
    if (!f) return;
    szene.remove(f.gruppe);
    f.stoff.dispose();
    figuren.delete(id);
  };
  const raumTauschen = (l: Lauf) => {
    if (l.raum.ort !== ortNr) {
      if (ort) { szene.remove(ort.gruppe); ort.aufraeumen(); }
      ortNr = l.raum.ort;
      ort = ortBauen(ortNr);
      szene.add(ort.gruppe);
      const o = ORTE_DATEN[ortNr]!;
      (szene.background as THREE.Color).set(o.himmel);
      nebel.color.set(o.himmel);
      hemi.color.set(o.hemiOben);
      hemi.groundColor.set(o.hemiUnten);
      hemi.intensity = o.hemi;
      sonne.color.set(o.sonne);
      sonne.intensity = o.kraft;
      szene.environmentIntensity = o.spiegel;
    }
    if (raum) { szene.remove(raum.gruppe); raum.aufraeumen(); }
    raum = raum3dBauen(l.raum);
    raumVon = l.raum;
    szene.add(raum.gruppe);
    wischen();
    for (const id of [...figuren.keys()]) figurWeg(id);
    offen = 0;
  };

  const FARBEN: Record<string, readonly string[]> = {
    maus: ['#8f9bff', '#ffb3cf', '#ffc23a'], ente: ['#ffd21f', '#ff7a1f', '#ffffff'], auto: ['#f0323c', '#2b2f4a', '#c7d0e6'], frosch: ['#5fd23c', '#eaffc4', '#ffc23a'],
    puppe: ['#ff3f8e', '#ffd23f', '#fff3d0'], kreisel: ['#7a4dff', '#2fe0d0', '#ffc23a'], boss: ['#ffc21f', '#9fb2cf', '#ff4f6d', '#4cc9f0'],
  };
  const ruetteln = (wie: number) => { if (!ruhig) wackel = Math.max(wackel, wie); };

  const melden: Szene['melden'] = (m, l) => {
    const eigen = held?.farbe ?? '#ffffff';
    if (m.art === 'schuss') schuss = 1;
    else if (m.art === 'treffer') {
      spritzen(m.x, 0.5, m.z, m.stark ? 9 : 4, m.stark ? 3 : 2, m.stark ? [eigen, '#ffffff'] : [eigen]);
      if (z.zahl() < 0.4) klecksen(m.x + (z.zahl() - 0.5) * 0.8, m.z + (z.zahl() - 0.5) * 0.8, 0.35 + z.zahl() * 0.3, eigen);
    } else if (m.art === 'klatsch') spritzen(m.x, 0.45, m.z, 4, 1.6, m.eigen ? [eigen] : ['#ff2f55', '#fff2a8'], 0.06);
    else if (m.art === 'besiegt') {
      const boss = m.wer === 'boss';
      klecksen(m.x, m.z, boss ? 4 : m.r * 3.4, eigen);
      if (boss) for (let i = 0; i < 6; i++) klecksen(m.x + (z.zahl() - 0.5) * 5, m.z + (z.zahl() - 0.5) * 5, 1.2, i % 2 ? eigen : '#ffd23f');
      spritzen(m.x, 0.5, m.z, boss ? 60 : 12, boss ? 5.5 : 3, [eigen, ...FARBEN[m.wer]!], boss ? 0.13 : 0.09);
      zerlegen(m.x, m.z, boss ? 40 : 7, FARBEN[m.wer]!);
      ruetteln(boss ? 0.5 : 0.07);
      if (boss) { welle(m.x, m.z, 5, '#ffffff', 0.8); welle(m.x, m.z, 3, '#ffd23f', 0.6); }
    } else if (m.art === 'autsch') {
      ruetteln(0.22);
      spritzen(m.x, 0.7, m.z, 12, 2.6, ['#ff4060', '#ffffff']);
    } else if (m.art === 'landung') {
      if (m.r > 0) { welle(m.x, m.z, Math.max(0.6, m.r), '#fff1d6', 0.3); ruetteln(m.r > 1.2 ? 0.2 : 0.05); }
      spritzen(m.x, 0.1, m.z, 5, 1.6, ['#fff6e0', '#e8dcc4'], 0.07);
    } else if (m.art === 'super') {
      welle(m.x, m.z, m.r, eigen, 0.45);
      welle(m.x, m.z, m.r * 0.7, '#ffffff', 0.35);
      klecksen(m.x, m.z, m.r * 2.1, eigen);
      spritzen(m.x, 0.4, m.z, 40, 5, [eigen, '#ffffff'], 0.13);
      ruetteln(0.3);
    } else if (m.art === 'kette') {
      if (ruhig) return;
      const n = 4;
      let [ax, az] = [m.x, m.z];
      for (let i = 1; i <= n; i++) {
        const e = i === n ? 0 : 0.35;
        const [bx, bz] = [m.x + ((m.x2 - m.x) * i) / n + (z.zahl() - 0.5) * e, m.z + ((m.z2 - m.z) * i) / n + (z.zahl() - 0.5) * e];
        const b = blitze[blitzNr++ % blitze.length]!;
        b.rest = 0.13;
        b.m.position.set((ax + bx) / 2, 0.55, (az + bz) / 2);
        b.m.rotation.y = Math.atan2(bx - ax, bz - az);
        b.m.scale.set(0.055, 0.055, Math.hypot(bx - ax, bz - az));
        [ax, az] = [bx, bz];
      }
    } else if (m.art === 'schild') { spritzen(l.held.x, 0.7, l.held.z, 20, 3, ['#ffffff', '#9be8ff', '#ffb3f0']); welle(l.held.x, l.held.z, 1.4, '#ffffff', 0.35); }
    else if (m.art === 'heilt') spritzen(l.held.x, 0.8, l.held.z, 10, 2, ['#ff7090', '#ffffff']);
    else if (m.art === 'raumfrei') jubel = 1;
  };

  const setze = (m: THREE.InstancedMesh, i: number) => { h.updateMatrix(); m.setMatrixAt(i, h.matrix); };
  const rest = (m: THREE.InstancedMesh, von: number) => {
    m.count = von;
    m.visible = von > 0;
    m.instanceMatrix.needsUpdate = true;
  };

  const zeichnen: Szene['zeichnen'] = (l, dt, auswahl) => {
    uhr += dt;
    if (raumVon !== l.raum) raumTauschen(l);
    if (heldArt !== l.held.art) heldTauschen(l.held.art);
    const e = l.held;
    const f = held!;
    const weich = (rate: number) => (erstes ? 1 : 1 - Math.exp(-dt * rate));

    // --- Held ---
    tempo += ((e.laeuft && !auswahl ? 1 : 0) - tempo) * weich(14);
    schuss = Math.max(0, schuss - dt * 7);
    const soll = auswahl ? 0.25 : e.blick;
    const d = Math.atan2(Math.sin(soll - blick), Math.cos(soll - blick));
    blick += d * weich(auswahl ? 7 : 20);
    heldBewegen(f, e, uhr, tempo, schuss, ruhig);
    f.gruppe.position.set(e.x, 0, e.z);
    // Aus: Der Held plumpst auf den Rücken und sieht Sterne.
    umfallen = l.phase === 'vorbei' && !auswahl ? Math.min(1, umfallen + dt * 2.4) : 0;
    const kipp = umfallen < 0.7 ? (umfallen / 0.7) ** 2 : 1 - Math.sin(((umfallen - 0.7) / 0.3) * Math.PI) * 0.09;
    f.gruppe.rotation.set(-1.42 * kipp, blick, 0);
    f.gruppe.position.y = 0.28 * kipp;
    blase.visible = e.schild;
    blase.position.set(e.x, 0.68, e.z);
    if (!ruhig) blase.scale.set(1 + Math.sin(uhr * 3) * 0.03, 1 + Math.cos(uhr * 3.4) * 0.03, 1);

    markeNr = 0;
    let sn = 0;
    const schattenAn = (x: number, zz: number, g: number) => {
      h.position.set(x, 0.022, zz);
      h.rotation.set(0, 0, 0);
      h.scale.set(g, 1, g);
      if (sn < 40) setze(schatten, sn++);
    };
    schattenAn(e.x, e.z, 1.15);
    if (!auswahl) marke(3, e.x, e.z, 1.35, 1.35, 0, ruhig ? 0 : uhr * 0.8, e.rausch > 0 ? '#fff27a' : f.farbe);

    // --- Gegner ---
    const da = new Set<number>();
    let bn = 0;
    let stn = 0;
    if (!auswahl) for (const g of l.gegner) {
      da.add(g.id);
      let fig = figuren.get(g.id);
      if (!fig) {
        fig = gegnerfigur(g);
        figuren.set(g.id, fig);
        szene.add(fig.gruppe);
      }
      gegnerBewegen(fig, g, uhr, ruhig);
      if (umfallen > 0) {
        // Am Ende treten alle einen Schritt zurück, sonst sieht man den Helden unter ihnen gar nicht.
        const ab = Math.hypot(g.x - e.x, g.z - e.z) || 1;
        const s = (Math.max(0, 1.5 + g.r - ab) * umfallen) / ab;
        fig.gruppe.position.x += (g.x - e.x) * s;
        fig.gruppe.position.z += (g.z - e.z) * s;
        continue;
      }
      schattenAn(g.x, g.z, g.r * 2.7 * (1 - Math.min(0.6, g.hoch * 0.1)));
      const p = 1 - Math.max(0, g.uhr) / g.dauer;
      if (g.phase === 'kommt') marke(2, g.x, g.z, g.r * 4, g.r * 4, 0.95 - 0.5 * Math.min(1, Math.max(0, p)), 0, '#fff6d0');
      if (g.tun === 'sprung' && (g.phase === 'ansage' || g.phase === 'tat') && sprungRadius(g)) {
        const r = sprungRadius(g);
        marke(0, g.zielX, g.zielZ, r * 2, r * 2, g.phase === 'ansage' ? p * 0.35 : 0.35 + p * 0.65);
      }
      if (g.phase === 'ansage') {
        if (g.tun === 'sturm') {
          let w = 0.5;
          while (w < 16 && sicht(l, g.x, g.z, g.x + g.vx * w, g.z + g.vz * w, true) && Math.abs(g.x + g.vx * w) < HALB_B && Math.abs(g.z + g.vz * w) < HALB_L) w += 0.25;
          marke(1, g.x + (g.vx * w) / 2, g.z + (g.vz * w) / 2, g.r * 2.1, w, p, g.blick + Math.PI);
        } else if (g.tun === 'schuss') marke(1, g.x + Math.sin(g.blick) * 1.3, g.z + Math.cos(g.blick) * 1.3, 0.34, 2.2, p, g.blick + Math.PI);
        else if (g.tun === 'faecher') for (const s of [-0.6, -0.3, 0, 0.3, 0.6]) marke(1, g.x + Math.sin(g.blick + s) * 1.9, g.z + Math.cos(g.blick + s) * 1.9, 0.36, 2.4, p, g.blick + s + Math.PI);
        else if (g.tun !== 'jagd' && g.tun !== 'sprung') marke(2, g.x, g.z, g.r * 5.6, g.r * 5.6, 0.3 + p * 0.62);
      }
      if (g.leben < g.maxLeben && g.art !== 'boss' && bn < 24) {
        const b = 0.85;
        h.position.set(g.x, g.hoch + 1.15 * (g.r / 0.42), g.z);
        h.quaternion.copy(kamera.quaternion);
        h.scale.set(b + 0.07, 0.17, 1);
        setze(balkenH, bn);
        h.translateX(-b / 2);
        h.scale.set(b * Math.max(0.02, g.leben / g.maxLeben), 0.1, 1);
        setze(balkenV, bn);
        balkenV.setColorAt(bn, farbe.set('#ff5a4a'));
        bn++;
      }
      if (g.phase === 'taumel') for (let i = 0; i < 3 && stn < 24; i++) {
        const w = uhr * 5 + i * 2.09;
        h.position.set(g.x + Math.cos(w) * g.r, 1.05 * (g.r / 0.42), g.z + Math.sin(w) * g.r);
        h.rotation.set(0, w, 0);
        h.scale.setScalar(g.r > 0.7 ? 1.8 : 1);
        setze(sterne, stn++);
      }
    }
    if (umfallen > 0.6) for (let i = 0; i < 4 && stn < 24; i++) {
      const w = (ruhig ? 0 : uhr * 4) + i * 1.571;
      h.position.set(e.x - Math.sin(blick) * 1.05 + Math.cos(w) * 0.5, 0.95, e.z - Math.cos(blick) * 1.05 + Math.sin(w) * 0.5);
      h.rotation.set(0, w, 0);
      h.scale.setScalar(1.5);
      setze(sterne, stn++);
    }
    for (const id of [...figuren.keys()]) if (!da.has(id)) figurWeg(id);
    rest(balkenH, bn);
    rest(balkenV, bn);
    if (bn) balkenV.instanceColor!.needsUpdate = true;
    rest(sterne, stn);

    // --- Kugeln ---
    let [en, fn] = [0, 0];
    farbe.set(f.farbe);
    for (const s of l.schuesse) {
      if (s.eigen) {
        if (en >= KUGELN) continue;
        h.position.set(s.x, 0.5, s.z);
        h.rotation.set(0, Math.atan2(s.vx, s.vz), 0);
        const g = s.stark ? 0.24 : 0.155;
        h.scale.set(g, g, g * 1.7);
        eigene.setColorAt(en, s.stark ? new THREE.Color('#ffffff') : farbe);
        setze(eigene, en++);
      } else {
        if (fn >= KUGELN) continue;
        h.position.set(s.x, 0.5, s.z);
        h.rotation.set(ruhig ? 0 : uhr * 5, ruhig ? 0 : uhr * 7, 0);
        h.scale.setScalar(s.r * 1.15);
        setze(fremdKern, fn);
        h.scale.setScalar(s.r * 1.5);
        setze(fremdHof, fn);
        h.scale.setScalar(s.r * 0.5);
        h.position.y += s.r * 0.85;
        setze(fremdGlanz, fn++);
        schattenAn(s.x, s.z, 0.55);
      }
    }
    rest(eigene, en);
    if (en) eigene.instanceColor!.needsUpdate = true;
    for (const m of [fremdKern, fremdHof, fremdGlanz]) rest(m, fn);
    rest(schatten, sn);
    for (let i = markeNr; i < MARKEN; i++) marken[i]!.visible = false;

    // --- Fliegendes ---
    tropfenFlug.forEach((p, i) => {
      if (p.rest > 0) { p.rest -= dt; p.vy -= 11 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; }
      h.position.set(p.x, p.y, p.z);
      h.rotation.set(0, 0, 0);
      h.scale.setScalar(p.rest > 0 ? p.g * Math.min(1, p.rest * 5) : 0);
      setze(tropfen, i);
    });
    tropfen.instanceMatrix.needsUpdate = true;
    teileFlug.forEach((p, i) => {
      if (p.rest > 0) {
        p.rest -= dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.08) { p.y = 0.08; p.vy = Math.abs(p.vy) * 0.42; p.vx *= 0.6; p.vz *= 0.6; }
      }
      const liegt = Math.abs(p.vy) < 0.5 && p.y < 0.12;
      h.position.set(p.x, p.y, p.z);
      h.rotation.set(liegt ? Math.PI / 2 : p.rest * 9 + i, liegt ? 0 : p.rest * 7, 0);
      h.scale.setScalar(p.rest > 0 ? p.g * Math.min(1, p.rest * 3) : 0);
      setze(teile, i);
    });
    teile.instanceMatrix.needsUpdate = true;
    for (const w of wellen) {
      w.zeit += dt;
      const p = w.zeit / w.dauer;
      w.m.visible = p < 1;
      if (p < 1) { w.m.scale.setScalar(w.r * (ruhig ? 1 : 0.25 + 0.75 * (1 - (1 - p) ** 2))); w.s.opacity = (1 - p) * 0.95; }
    }
    for (const b of blitze) b.m.visible = (b.rest -= dt) > 0;
    l.herzen.forEach((p, i) => {
      h.position.set(p.x, 0.5 + (ruhig ? 0 : Math.sin(uhr * 4 + i) * 0.08), p.z);
      h.rotation.set(-0.5, ruhig ? 0 : Math.sin(uhr * 2.4) * 0.7, 0);
      h.scale.setScalar(1.25);
      if (i < 6) setze(herzNetz, i);
    });
    rest(herzNetz, Math.min(6, l.herzen.length));
    const beg = auswahl ? [] : begleiter(l);
    beg.forEach((p, i) => { h.position.set(p.x, 0.5, p.z); h.rotation.set(0, 0, 0); h.scale.setScalar(1); setze(begleitNetz, i); });
    rest(begleitNetz, beg.length);
    const bo = l.bomben[0];
    bombe.visible = !!bo;
    if (bo) {
      const p = 1 - bo.uhr / 0.45;
      bombe.position.set(bo.vonX + (bo.x - bo.vonX) * p, 0.6 + Math.sin(p * Math.PI) * 2.6, bo.vonZ + (bo.z - bo.vonZ) * p);
      bombe.scale.setScalar(1 + p * 0.5);
      marke(0, bo.x, bo.z, BOMBE_R * 2, BOMBE_R * 2, p, 0, f.farbe);
    }

    // --- Platz ---
    const auf = l.phase === 'offen' || l.phase === 'durch' ? 1 : 0;
    offen += (auf - offen) * weich(5);
    jubel = Math.max(l.phase === 'offen' ? 0.35 : 0, jubel - dt * 0.45);
    ort!.zeichnen(uhr, offen, auswahl ? 0.25 : jubel, ruhig);
    raum!.zeichnen(ruhig ? 0 : uhr);

    // --- Kamera: am Anfang dicht vor dem Helden, im Spiel über dem ganzen Platz ---
    nah += ((auswahl ? 1 : 0) - nah) * weich(auswahl ? 6 : 3.4);
    const tan = Math.tan((SICHT * Math.PI) / 360);
    const nutz = Math.max(0.45, (bildHoehe - unten) / bildHoehe);
    const abstand = Math.max((HALB_B + 0.42) / (tan * aspekt) + 3.2, ((LAENGE_SICHT / 2) * Math.sin(NEIGUNG)) / (tan * nutz) + 1.6);
    // Die Bildmitte liegt um die halbe Leiste nach unten versetzt, damit der Platz über den Knöpfen steht.
    const versatz = ((1 - nutz) * abstand * tan) / Math.sin(NEIGUNG);
    zielOrt.set(e.x * 0.05, 0, 0.15 + versatz + e.z * 0.03);
    kameraOrt.set(zielOrt.x, Math.sin(NEIGUNG) * abstand, zielOrt.z + Math.cos(NEIGUNG) * abstand);
    const s = nah * nah * (3 - 2 * nah);
    if (s > 0.0005) {
      const w = 0.32;
      const ab = Math.max(7.6, 3.7 / aspekt);
      const zy = 0.7 - ab * tan * 0.3;
      h.position.set(e.x, zy + Math.sin(w) * ab, e.z + Math.cos(w) * ab);
      kameraOrt.lerp(h.position, s);
      zielOrt.lerp(h.position.set(e.x, zy, e.z), s);
    }
    wackel = Math.max(0, wackel - dt * 1.3);
    kamera.position.copy(kameraOrt);
    if (wackel > 0) kamera.position.add(h.position.set((z.zahl() - 0.5) * wackel, 0, (z.zahl() - 0.5) * wackel));
    kamera.lookAt(zielOrt);
    nebel.near = abstand + 9;
    nebel.far = abstand + 34;
    erstes = false;

    const info = (globalThis as { __arenaInfo?: Record<string, number> }).__arenaInfo;
    if (info) { renderer.info.autoReset = false; renderer.info.reset(); }
    nach.rendern(dt, { tempo: 0, turbo: 0 });
    if (info) Object.assign(info, { dreiecke: renderer.info.render.triangles, aufrufe: renderer.info.render.calls, stufe: nach.stufe(), geometrien: renderer.info.memory.geometries });
  };

  /** Die Spiegelung lebt nur im Grafikspeicher und ist nach einem App-Wechsel womöglich weg. */
  const wieder = () => {
    spiegel?.dispose();
    spiegel = umgebungBauen(renderer);
    szene.environment = spiegel?.texture ?? null;
  };
  leinwand.addEventListener('webglcontextrestored', wieder);

  return {
    zeichnen,
    melden,
    groesse: (b, hh, u) => {
      aspekt = b / Math.max(1, hh);
      bildHoehe = Math.max(1, hh);
      unten = u;
      kamera.aspect = aspekt;
      kamera.updateProjectionMatrix();
      nach.groesse(b, hh);
    },
    aufraeumen: () => {
      leinwand.removeEventListener('webglcontextrestored', wieder);
      for (const id of [...figuren.keys()]) figurWeg(id);
      held?.stoff.dispose();
      ort?.aufraeumen();
      raum?.aufraeumen();
      formenFreigeben();
      weg.forEach((w) => w.dispose());
      spiegel?.dispose();
      nach.aufraeumen();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** So viele Einheiten in der Tiefe müssen immer ins Bild: der Platz, das Tor und ein Streifen Tribüne. */
const LAENGE_SICHT = 17.6;
