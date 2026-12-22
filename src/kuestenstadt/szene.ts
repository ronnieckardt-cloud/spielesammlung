import * as THREE from 'three';
import { nachbearbeitungBauen } from '../games/laufen/effekte';
import type { Auto, Eingabe } from './fahren';
import { V_MAX } from './fahren';
import { ZEITEN, himmelBacken } from './himmel';
import { L, WASSERKANTE, bodenhoehe, hindernisseNah } from './ort';
import { TYPEN, stadtBauen, wagenStoffe } from './stadt3d';
import { texturenBauen } from './texturen';
import { zieleBauen, type Markierung } from './ziel3d';
import { SPUREN, nahe, type Mensch, type Wagen } from './verkehr';
import { heldBauen } from './held3d';
import { MUSCHELN, type Fuss } from './fuss';
import { wagenBauen, type WagenArt } from './wagen3d';

/**
 * Palm Drive — Kamera, Licht, Wasser und alles Bewegte.
 *
 * Anders als Florianville ist das **kein** Cartoon: physikalische Werkstoffe, ein gerechneter
 * Himmel als Lichtquelle, tief stehende Sonne. Nur dieser Ordner, nachgeladen, im selben
 * `three`-Brocken wie Dash City.
 */

export type Bild = { auto: Auto; eingabe: Eingabe; verkehr: readonly Wagen[]; menschen: readonly Mensch[]; marken: readonly Markierung[]; kisten: number; fuss: Fuss | null; gefunden: ReadonlySet<number> };
export type Szene = {
  zeichnen: (b: Bild, dt: number) => void;
  zeitSetzen: (z: 'tag' | 'abend') => void;
  wagenSetzen: (art: WagenArt, lack: number) => void;
  groesseAendern: (b: number, h: number) => void;
  aufraeumen: () => void;
};

const HAUT = [0xf0c8a4, 0xd9a47c, 0xa9744f, 0x7a4e34, 0xe6b48e];
const HEMD = [0xffffff, 0xe2574c, 0x2f5f8f, 0xf0c75e, 0x2fa39a, 0x33363b, 0xf2a7b8, 0x8fb7d9];
const HOSE = [0x2d3a52, 0xc9b48a, 0x54616b, 0x22252a, 0xe9e4d8];
const HAAR = [0x1d1712, 0x4a3020, 0x8a6236, 0x2a2523, 0xc9a869];

export function szeneBauen(leinwand: HTMLCanvasElement, ruhig: boolean, start: 'tag' | 'abend'): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(55, 1, 0.25, 3200);
  const nebel = new THREE.FogExp2(0xffffff, 0.0021);
  szene.fog = nebel;

  const sonne = new THREE.DirectionalLight(0xffffff, 4);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 190 });
  sonne.shadow.bias = -0.0004;
  sonne.shadow.normalBias = 0.045;
  szene.add(sonne, sonne.target);

  const t = texturenBauen();
  const stadt = stadtBauen(t);
  for (const k of stadt.kopien) szene.add(k);

  // --- Meer ---
  const meerGeo = new THREE.PlaneGeometry(2600, 5200);
  meerGeo.rotateX(-Math.PI / 2);
  const meerStoff = new THREE.MeshStandardMaterial({
    color: 0x0a5f74, roughness: 0.13, metalness: 0.08, normalMap: t.wellen, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 1.15,
  });
  const zeitWert = { value: 0 };
  meerStoff.onBeforeCompile = (s) => {
    s.uniforms.uZeit = zeitWert;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWelt = (modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWelt; uniform float uZeit;')
      // Zum Ufer hin türkis und hell — flaches Wasser über Sand.
      .replace('#include <map_fragment>', `#include <map_fragment>
        float tief = smoothstep(${(WASSERKANTE + 3).toFixed(1)}, ${(WASSERKANTE - 60).toFixed(1)}, vWelt.x);
        diffuseColor.rgb = mix(vec3(.16,.52,.5)*(.35+diffuseColor.g*1.7), diffuseColor.rgb, sqrt(tief));`)
      // Zwei gegenläufige Wellenlagen; in der Ferne flacher, sonst flimmert der Horizont.
      .replace('#include <normal_fragment_maps>', `
        vec2 q = vWelt.xz;
        vec3 n1 = texture2D(normalMap, q*.045 + uZeit*vec2(.011,.006)).xyz*2.-1.;
        vec3 n2 = texture2D(normalMap, q*.13 - uZeit*vec2(.008,.017)).xyz*2.-1.;
        float fern = 1./(1.+length(vViewPosition)*.006);
        vec3 nw = normalize(vec3((n1.xy+n2.xy*.7)*normalScale.x*(.25+fern), 1.));
        normal = normalize((viewMatrix*vec4(nw.x, nw.z, -nw.y, 0.)).xyz);`);
  };
  const meer = new THREE.Mesh(meerGeo, meerStoff);
  meer.position.set(WASSERKANTE + 4 - 1300, -0.5, 0);
  szene.add(meer);

  const gischt: THREE.Mesh[] = [];
  t.gischt.wrapS = THREE.ClampToEdgeWrapping;
  for (let i = 0; i < 2; i++) {
    const karte = t.gischt.clone();
    karte.repeat.set(1, 60);
    karte.offset.y = i * 0.37;
    const g = new THREE.PlaneGeometry(9, 900);
    g.rotateX(-Math.PI / 2);
    const netz = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: karte, transparent: true, depthWrite: false, roughness: 0.9 }));
    netz.rotation.z = -0.02;
    szene.add(netz);
    gischt.push(netz);
  }

  // --- Das eigene Auto ---
  const eigen = wagenStoffe(new THREE.Color(0x12a89c), t);
  const wagen = new THREE.Group();
  const aufbau = new THREE.Group();
  const huelle = new THREE.Group();
  wagen.add(aufbau);
  aufbau.add(huelle);
  let modell = wagenBauen('pickup', false);
  const heckStoff = new THREE.MeshStandardMaterial({ map: t.heck, transparent: true, roughness: 0.3 });
  const schildStoff = new THREE.MeshStandardMaterial({ map: t.kennzeichen, transparent: true, roughness: 0.5 });
  const huelleBauen = (art: WagenArt) => {
    for (const k of [...huelle.children]) {
      (k as THREE.Mesh).geometry.dispose();
      huelle.remove(k);
    }
    modell = wagenBauen(art, false, true);
    for (const [teil, geo] of modell.teile) {
      const netz = new THREE.Mesh(geo, eigen[teil]);
      netz.castShadow = teil !== 'glas';
      netz.receiveShadow = true;
      if (teil === 'haut' || teil === 'hemd') netz.name = 'fahrer';
      huelle.add(netz);
    }
    const beschriften = (m: THREE.Material, b: number, h: number, y: number, z: number) => {
      const netz = new THREE.Mesh(new THREE.PlaneGeometry(b, h), m);
      netz.position.set(0, y, z);
      huelle.add(netz);
    };
    if (art === 'pickup') {
      beschriften(heckStoff, 1.2, 0.225, 0.76, 2.562);
      beschriften(schildStoff, 0.36, 0.18, 0.46, 2.716);
    } else beschriften(schildStoff, 0.4, 0.2, 0.6, -modell.heck + 0.03);
  };
  huelleBauen('pickup');
  // --- Fracht: drei Kisten auf der Ladefläche ---
  const kistenStoff = new THREE.MeshStandardMaterial({ color: 0xd9a766, roughness: 0.85 });
  const bandStoff = new THREE.MeshStandardMaterial({ color: 0xd2362f, roughness: 0.7 });
  const KISTENPLATZ = [[-0.36, 0.75], [0.36, 0.85], [0.02, 1.62]] as const;
  const kisten = KISTENPLATZ.map((_, i) => {
    const k = new THREE.Group();
    const h = i === 2 ? 0.5 : 0.58;
    for (const [geo, stoff] of [
      [new THREE.BoxGeometry(0.62, h, 0.62), kistenStoff], [new THREE.BoxGeometry(0.635, h + 0.015, 0.1), bandStoff],
    ] as const) {
      const n = new THREE.Mesh(geo, stoff);
      n.castShadow = true;
      n.receiveShadow = true;
      k.add(n);
    }
    k.rotation.y = (i - 1) * 0.12;
    aufbau.add(k);
    return k;
  });
  const kistenStellen = (art: WagenArt) => kisten.forEach((k, i) => {
    const h = i === 2 ? 0.5 : 0.58;
    const [x, z] = KISTENPLATZ[i]!;
    // Der Pickup hat eine Ladefläche, die anderen nehmen die Kisten aufs Dach.
    if (art === 'pickup') k.position.set(x, 0.66 + h / 2, z);
    else k.position.set(i === 2 ? 0 : x * 0.95, modell.dach + h / 2 + (i === 2 ? 0.57 : 0), 0.35);
  });
  kistenStellen('pickup');
  const zieleZeigen = zieleBauen(szene);
  const raeder = [-1, 1].flatMap((seite) =>
    [modell.achse, -modell.achse].map((l) => {
      const lenker = new THREE.Group();
      lenker.position.set(seite * modell.spur, 0.363, -l);
      const rad = new THREE.Group();
      const innen = new THREE.Group();
      if (seite < 0) innen.rotation.y = Math.PI;
      for (const teil of ['gummi', 'chrom', 'dunkel'] as const) {
        const netz = new THREE.Mesh(modell.rad[teil], eigen[teil]);
        netz.castShadow = true;
        innen.add(netz);
      }
      rad.add(innen);
      lenker.add(rad);
      wagen.add(lenker);
      return { lenker, rad, vorn: l > 0 };
    }),
  );
  const fleck = new THREE.Mesh(stadt.fleckGeo, stadt.fleckStoff);
  fleck.position.y = 0.025;
  wagen.add(fleck);
  szene.add(wagen);

  // --- Die eigene Figur und die goldenen Muscheln ---
  const held = heldBauen();
  held.gruppe.visible = false;
  szene.add(held.gruppe);
  const heldFleck = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2), stadt.fleckStoff);
  szene.add(heldFleck);
  const goldStoff = new THREE.MeshStandardMaterial({ color: 0xffc53a, roughness: 0.22, metalness: 0.85, envMapIntensity: 1.5, emissive: 0xff9a00, emissiveIntensity: 0.28, side: THREE.DoubleSide });
  const muschelNetz = new THREE.InstancedMesh(muschelGeo(), goldStoff, MUSCHELN.length);
  muschelNetz.frustumCulled = false;
  muschelNetz.castShadow = true;
  szene.add(muschelNetz);

  // --- Verkehr ---
  const PLAETZE = 14;
  const verkehrNetze = stadt.modelle.map((m) =>
    [...m.teile].map(([teil, geo]) => {
      const netz = new THREE.InstancedMesh(geo, stadt.parkStoffe[teil], PLAETZE);
      netz.frustumCulled = false;
      netz.castShadow = teil !== 'glas';
      netz.receiveShadow = true;
      if (teil === 'lack') for (let i = 0; i < PLAETZE; i++) netz.setColorAt(i, new THREE.Color(1, 1, 1));
      szene.add(netz);
      return { teil, netz };
    }),
  );
  const verkehrFlecken = new THREE.InstancedMesh(stadt.fleckGeo, stadt.fleckStoff, PLAETZE * TYPEN.length);
  verkehrFlecken.frustumCulled = false;
  szene.add(verkehrFlecken);

  // --- Menschen: Gliederpuppen mit echten Proportionen, je Körperteil eine Sorte Instanzen ---
  const M = 64;
  const glied = (r: number, l: number) => {
    const g = new THREE.CapsuleGeometry(r, l, 2, 7);
    g.translate(0, -l / 2, 0);
    return g;
  };
  const rumpfG = new THREE.CapsuleGeometry(0.155, 0.36, 3, 10);
  rumpfG.scale(1.18, 1, 0.74);
  const kopfG = new THREE.SphereGeometry(0.105, 12, 9);
  kopfG.scale(0.88, 1.18, 1);
  const haarG = new THREE.SphereGeometry(0.117, 12, 7, 0, Math.PI * 2, 0, 1.75);
  haarG.rotateX(-0.5);
  haarG.scale(0.92, 1.1, 1.02);
  const beckenG = new THREE.CapsuleGeometry(0.14, 0.1, 4, 12);
  beckenG.scale(1.12, 1, 0.8);
  const TEILE = {
    rumpf: rumpfG, becken: beckenG, kopf: kopfG, haar: haarG, hals: new THREE.CylinderGeometry(0.048, 0.055, 0.12, 10),
    obL: glied(0.075, 0.36), obR: glied(0.075, 0.36), unL: glied(0.054, 0.36), unR: glied(0.054, 0.36),
    arL: glied(0.046, 0.25), arR: glied(0.046, 0.25), haL: glied(0.036, 0.25), haR: glied(0.036, 0.25),
    fuL: new THREE.BoxGeometry(0.09, 0.07, 0.25), fuR: new THREE.BoxGeometry(0.09, 0.07, 0.25),
  };
  const menschStoff = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  type Tn = keyof typeof TEILE;
  const koerper = Object.fromEntries(
    Object.entries(TEILE).map(([name, geo]) => {
      const netz = new THREE.InstancedMesh(geo, menschStoff, M);
      netz.frustumCulled = false;
      netz.castShadow = true;
      for (let i = 0; i < M; i++) netz.setColorAt(i, new THREE.Color(1, 1, 1));
      szene.add(netz);
      return [name, netz];
    }),
  ) as unknown as Record<Tn, THREE.InstancedMesh>;
  let gefaerbt = false;

  // --- Staub und Reifenspuren ---
  const RAUCH = 40;
  const rauch = Array.from({ length: RAUCH }, () => {
    const netz = new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchBild(), transparent: true, depthWrite: false, opacity: 0 }));
    netz.visible = false;
    szene.add(netz);
    return { netz, alter: 1, vx: 0, vz: 0 };
  });
  let rauchNr = 0;
  let rauchZeit = 0;
  const SPUR = 400;
  const spurGeo = new THREE.PlaneGeometry(0.21, 1);
  spurGeo.rotateX(-Math.PI / 2);
  const spur = new THREE.InstancedMesh(
    spurGeo,
    new THREE.MeshBasicMaterial({ color: 0x08080a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    SPUR,
  );
  spur.frustumCulled = false;
  const leer = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < SPUR; i++) spur.setMatrixAt(i, leer);
  szene.add(spur);
  let spurNr = 0;
  const letzteSpur: { x: number; z: number }[] = [];

  const nach = nachbearbeitungBauen(
    renderer, szene, kamera, (stufe) => { sonne.castShadow = stufe >= 3; }, ruhig, '__kuesteQualitaet',
    { staerke: 0.26, schwelle: 2 },
  );

  // --- Tageszeit ---
  let himmel: ReturnType<typeof himmelBacken> | null = null;
  let zeit = start;
  const richtung = new THREE.Vector3();
  const zeitSetzen = (z: 'tag' | 'abend') => {
    zeit = z;
    const w = ZEITEN[z];
    himmel?.aufraeumen();
    himmel = himmelBacken(renderer, w);
    szene.background = himmel.bild;
    szene.environment = himmel.umgebung;
    szene.environmentIntensity = w.umgebung;
    nebel.color.copy(w.dunst);
    sonne.color.copy(w.sonnenfarbe);
    sonne.intensity = w.sonnenkraft;
    richtung.copy(w.sonne);
    meerStoff.color.set(w.wasser);
    renderer.toneMappingExposure = w.belichtung;
    const l = w.lichter;
    stadt.stoffe.glas.emissiveIntensity = l * 0.9;
    stadt.stoffe.laden.emissiveIntensity = l * 1.6 + 0.12;
    stadt.stoffe.schild.emissiveIntensity = l * 2.6;
    stadt.stoffe.turm.emissiveIntensity = l * 0.9;
    stadt.stoffe.lampe.emissiveIntensity = l * 5;
    stadt.stoffe.neon.color.setScalar(l ? 3.2 : 0.9);
    for (const s of [eigen, stadt.parkStoffe]) {
      (s.weiss as THREE.MeshStandardMaterial).emissiveIntensity = l ? 3.4 : 0.1;
      (s.rot as THREE.MeshStandardMaterial).emissiveIntensity = l ? 0.55 : 0.12;
    }
  };
  zeitSetzen(start);
  // Nach einem App-Wechsel kann iOS den Zeichenkontext wegnehmen. three.js stellt Körper und
  // Bilder selbst wieder her, gerechnete Bilder (Himmel, Spiegelung) nicht.
  const wieder = () => zeitSetzen(zeit);
  leinwand.addEventListener('webglcontextrestored', wieder);

  const o = new THREE.Object3D();
  const p = new THREE.Object3D();
  const farbe = new THREE.Color();
  const kamZiel = new THREE.Vector3();
  let ersterBlick = true;
  let laufzeit = 0;
  let kamBlick = 0;
  let nick = 0;
  let roll = 0;
  let vAlt = 0;
  let seitenverhaeltnis = 1;
  let kamAb = 2;
  let kamHoehe = 0;

  const zeichnen = (b: Bild, dt: number) => {
    laufzeit += dt;
    zeitWert.value = laufzeit;
    const a = b.auto;
    const y = bodenhoehe(a.x, a.z);
    const vorX = -Math.sin(a.blick);
    const vorZ = -Math.cos(a.blick);

    // Stadtstücke um das Auto herum aufreihen
    const mz = b.fuss ? b.fuss.z : a.z;
    const stueck = Math.floor(mz / L);
    stadt.kopien.forEach((k, i) => k.position.set(0, 0, (stueck + i - 2) * L));
    meer.position.z = Math.round(mz / 100) * 100;
    gischt.forEach((g, i) => {
      const w = laufzeit * 0.42 + i * Math.PI;
      g.position.set(WASSERKANTE + 1.2 + Math.sin(w) * 2.1, -0.42 + i * 0.012, Math.round(mz / 15) * 15);
      (g.material as THREE.MeshStandardMaterial).opacity = 0.62 + 0.38 * Math.cos(w);
    });

    // --- Eigenes Auto ---
    wagen.position.set(a.x, y, a.z);
    wagen.rotation.y = a.blick;
    const weich = Math.min(1, dt * 9);
    const schub = dt > 0 ? (a.v - vAlt) / dt : 0;
    vAlt = a.v;
    nick += (Math.max(-0.035, Math.min(0.045, schub * 0.0032)) - nick) * weich;
    roll += (Math.max(-0.06, Math.min(0.06, a.lenk * a.v * 0.0125 - a.rutsch * 0.004)) - roll) * weich;
    const holpern = y < 0.1 && a.x < -22 ? Math.sin(laufzeit * 31) * 0.012 * Math.min(1, Math.abs(a.v) / 10) : 0;
    aufbau.rotation.set(nick, 0, roll);
    aufbau.position.y = holpern + Math.sin(laufzeit * 23) * 0.0012;
    for (const r of raeder) {
      r.rad.rotation.x -= (a.v * dt) / 0.363;
      if (r.vorn) r.lenker.rotation.y = -a.lenk * 1.05;
    }
    const bremst = b.eingabe.bremse > 0 || b.eingabe.handbremse;
    (eigen.rot as THREE.MeshStandardMaterial).emissiveIntensity = bremst ? 2.6 : zeit === 'abend' ? 0.55 : 0.12;

    const fuss = b.fuss;
    for (const k of huelle.children) if (k.name === 'fahrer') k.visible = !fuss;
    held.gruppe.visible = heldFleck.visible = fuss !== null;
    if (fuss) {
      held.stellen(fuss, dt, laufzeit);
      heldFleck.position.set(fuss.x, bodenhoehe(fuss.x, fuss.z) + 0.02, fuss.z);
    }
    const bei = fuss ? fuss.z : a.z;
    MUSCHELN.forEach((m, i) => {
      const da = !b.gefunden.has(i);
      o.position.set(m.x, (m.y > 0 ? m.y : bodenhoehe(m.x, m.z)) + 0.42 + (ruhig ? 0 : Math.sin(laufzeit * 2 + i) * 0.05), m.z + Math.round((bei - m.z) / L) * L);
      o.rotation.set(0, ruhig ? i : laufzeit * 1.6 + i, 0);
      o.scale.setScalar(da ? 1 : 0);
      o.updateMatrix();
      muschelNetz.setMatrixAt(i, o.matrix);
    });
    muschelNetz.instanceMatrix.needsUpdate = true;

    kisten.forEach((k, i) => { k.visible = i < b.kisten; });
    zieleZeigen(b.marken, laufzeit, ruhig);

    // --- Rauch und Spuren beim Rutschen ---
    const rutscht = Math.abs(a.rutsch) > 2.4 || (b.eingabe.handbremse && Math.abs(a.v) > 5);
    const imSand = a.x < -23 && Math.abs(a.v) > 4;
    rauchZeit += dt;
    [-1, 1].forEach((s, i) => {
      const x = a.x - vorX * modell.achse + -vorZ * s * modell.spur;
      const z = a.z - vorZ * modell.achse + vorX * s * modell.spur;
      const l = letzteSpur[i];
      if (rutscht && !imSand && l) {
        const d = Math.hypot(x - l.x, z - l.z);
        if (d > 0.25 && d < 3) {
          o.position.set((x + l.x) / 2, y + 0.016, (z + l.z) / 2);
          o.rotation.set(0, Math.atan2(x - l.x, z - l.z), 0);
          o.scale.set(1, 1, d * 1.06);
          o.updateMatrix();
          spur.setMatrixAt(spurNr, o.matrix);
          spurNr = (spurNr + 1) % SPUR;
          spur.instanceMatrix.needsUpdate = true;
        }
        if (d > 0.25) letzteSpur[i] = { x, z };
      } else letzteSpur[i] = { x, z };
      if ((rutscht || imSand) && rauchZeit > 0.045) {
        const r = rauch[rauchNr]!;
        rauchNr = (rauchNr + 1) % RAUCH;
        r.alter = 0;
        r.vx = a.vx * 0.12 + Math.sin(rauchNr * 7.3) * 0.8;
        r.vz = a.vz * 0.12 + Math.cos(rauchNr * 5.1) * 0.8;
        r.netz.position.set(x, y + 0.25, z);
        r.netz.material.color.set(imSand ? 0xd8c199 : 0xdadcdd);
        r.netz.material.rotation = rauchNr;
      }
    });
    if (rauchZeit > 0.045) rauchZeit = 0;
    for (const r of rauch) {
      if (r.alter >= 1) continue;
      r.alter = Math.min(1, r.alter + dt / 1.1);
      r.netz.visible = r.alter < 1;
      r.netz.position.x += r.vx * dt;
      r.netz.position.z += r.vz * dt;
      r.netz.position.y += dt * 0.7;
      r.netz.scale.setScalar(0.7 + r.alter * 2.6);
      r.netz.material.opacity = 0.4 * (1 - r.alter) * Math.min(1, r.alter * 8);
    }

    // --- Verkehr ---
    const zaehler = [0, 0, 0];
    let nr = 0;
    for (const w of b.verkehr) {
      const i = zaehler[w.typ]!++;
      if (i >= PLAETZE) continue;
      const s = SPUREN[w.spur]!;
      o.position.set(s.x, 0, nahe(w.z, mz));
      o.rotation.set(w.bremst ? -0.012 : 0, s.richtung < 0 ? 0 : Math.PI, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      for (const { teil, netz } of verkehrNetze[w.typ]!) {
        netz.setMatrixAt(i, o.matrix);
        if (teil === 'lack') netz.setColorAt(i, farbe.set(w.farbe));
      }
      o.position.y = 0.022;
      o.updateMatrix();
      verkehrFlecken.setMatrixAt(nr++, o.matrix);
    }
    verkehrFlecken.count = nr;
    verkehrFlecken.instanceMatrix.needsUpdate = true;
    verkehrNetze.forEach((teile, typ) => {
      for (const { teil, netz } of teile) {
        netz.count = Math.min(PLAETZE, zaehler[typ]!);
        netz.instanceMatrix.needsUpdate = true;
        if (teil === 'lack' && netz.instanceColor) netz.instanceColor.needsUpdate = true;
      }
    });

    // --- Menschen ---
    b.menschen.forEach((m, i) => {
      if (i >= M) return;
      const z = nahe(m.z, mz);
      const s = Math.sin(m.phase);
      const c = Math.cos(m.phase);
      const weit = 0.42 + m.flucht * 0.45;
      const groesse = 0.94 + (m.look % 13) * 0.01;
      p.position.set(m.x, bodenhoehe(m.x, z) + Math.abs(c) * 0.025, z);
      p.rotation.set(0, m.richtung > 0 ? 0 : Math.PI, 0);
      p.scale.setScalar(groesse);
      p.updateMatrix();
      const setzen = (teil: Tn, x: number, yy: number, zz: number, rx = 0) => {
        o.position.set(x, yy, zz);
        o.rotation.set(rx, 0, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        o.matrix.premultiply(p.matrix);
        koerper[teil].setMatrixAt(i, o.matrix);
      };
      const lehn = m.flucht * 0.25;
      setzen('becken', 0, 0.93, 0);
      setzen('rumpf', 0, 1.24, Math.sin(lehn) * 0.2, lehn);
      setzen('hals', 0, 1.5, lehn * 0.4);
      setzen('kopf', 0, 1.635, lehn * 0.5);
      setzen('haar', 0, 1.655, lehn * 0.5 - 0.012);
      for (const [q, h, ob, un, fu, ar, ha] of [[-1, s, 'obL', 'unL', 'fuL', 'arL', 'haL'], [1, -s, 'obR', 'unR', 'fuR', 'arR', 'haR']] as const) {
        const huefte = -h * weit;
        const knie = Math.max(0.06, (q < 0 ? c : -c) * weit * 1.3 + 0.12);
        const kx = q * 0.085;
        const ky = 0.9 - Math.cos(huefte) * 0.41;
        const kz = -Math.sin(huefte) * 0.41;
        const u = huefte + knie;
        setzen(ob, kx, 0.9, 0, huefte);
        setzen(un, kx, ky, kz, u);
        setzen(fu, kx, ky - Math.cos(u) * 0.42, kz - Math.sin(u) * 0.42 + 0.05, u * 0.6);
        const sch = h * weit * 0.85 - m.flucht * 0.2;
        const ax = q * 0.215;
        const ay = 1.42 - Math.cos(sch) * 0.28;
        const az = -Math.sin(sch) * 0.28 + lehn * 0.3;
        const beug = sch - 0.25 - m.flucht * 1.1;
        setzen(ar, ax, 1.42, lehn * 0.3, sch);
        setzen(ha, ax, ay, az, beug);
      }
      if (!gefaerbt) {
        const k = m.look;
        const haut = HAUT[k % 5]!;
        const hemd = HEMD[(k >> 2) % 8]!;
        const hose = HOSE[(k >> 4) % 5]!;
        const kurz = k % 3 !== 0;
        const f = (teil: Tn, w: number) => koerper[teil].setColorAt(i, farbe.set(w));
        f('rumpf', hemd); f('becken', hose); f('kopf', haut); f('hals', haut); f('haar', HAAR[(k >> 3) % 5]!);
        f('obL', hose); f('obR', hose); f('unL', kurz ? haut : hose); f('unR', kurz ? haut : hose);
        f('arL', hemd); f('arR', hemd); f('haL', haut); f('haR', haut); f('fuL', 0xf0f0ee); f('fuR', 0xf0f0ee);
      }
    });
    for (const n of Object.values(koerper)) {
      n.instanceMatrix.needsUpdate = true;
      if (!gefaerbt && n.instanceColor) n.instanceColor.needsUpdate = true;
    }
    gefaerbt = true;

    // Sichtpunkt: das Auto oder, zu Fuß, die Figur.
    const fx = fuss ? fuss.x : a.x;
    const fz = fuss ? fuss.z : a.z;

    // --- Kamera: hängt weich am Heck, schaut bei Tempo weiter voraus ---
    const tempo = Math.abs(a.v) / V_MAX;
    // Beim Driften folgt der Blick der **Fahrt**, nicht der Nase: So sieht man, wohin es geht.
    let zielBlick = a.blick - Math.atan2(a.rutsch, Math.max(6, Math.abs(a.v))) * 0.55;
    if (ersterBlick) kamBlick = zielBlick;
    let d = zielBlick - kamBlick;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    kamBlick += d * Math.min(1, dt * (3.2 + tempo * 2.5));
    zielBlick = kamBlick;
    const hoch = seitenverhaeltnis < 1;
    const weit = (hoch ? 7.4 : 6.5) + tempo * 1.2;
    const kx = a.x + Math.sin(kamBlick) * weit;
    const kz = a.z + Math.cos(kamBlick) * weit;
    kamera.position.set(Math.min(kx, a.x > 14 ? kx : 13.9), Math.max(0.6, y + (hoch ? 2.75 : 2.2)), kz);
    kamZiel.set(a.x - Math.sin(kamBlick) * 5, y + (hoch ? 1.0 : 1.15), a.z - Math.cos(kamBlick) * 5);
    let fovSoll = (hoch ? 62 : 47) + (ruhig ? 0 : tempo * 11);
    if (fuss) {
      const s = Math.sin(fuss.kam);
      const c = Math.cos(fuss.kam);
      const nah = hindernisseNah(fuss.z, 6).filter((k) => k.hoehe > 2.5 && k.breite > 1);
      // Vor einer Hauswand rückt die Kamera heran, statt im Zimmer zu stehen.
      let ab = 0.6;
      const soll = hoch ? 4.6 : 4;
      while (ab < soll && !nah.some((k) => Math.abs(fuss.x + s * (ab + 0.5) - k.x) < k.breite / 2 + 0.3 && Math.abs(fuss.z + c * (ab + 0.5) - k.z) < k.tiefe / 2 + 0.3)) ab += 0.2;
      kamAb += (ab - kamAb) * (ab < kamAb ? 1 : Math.min(1, dt * 4));
      kamHoehe += (fuss.y - kamHoehe) * Math.min(1, dt * 7);
      kamera.position.set(fuss.x + s * kamAb, kamHoehe + 1.75 + (soll - kamAb) * 0.12, fuss.z + c * kamAb);
      kamZiel.set(fuss.x - s * 2, kamHoehe + (hoch ? 1.05 : 1.2), fuss.z - c * 2);
      fovSoll = hoch ? 60 : 48;
      kamBlick = a.blick;
    } else {
      kamHoehe = y;
      kamAb = 2;
    }
    if (!fuss && a.stoss > 0.05 && !ruhig) {
      kamera.position.y += Math.sin(laufzeit * 61) * a.stoss * 0.07;
      kamera.position.x += Math.cos(laufzeit * 53) * a.stoss * 0.07;
    }
    kamera.lookAt(kamZiel);
    const fov = fovSoll;
    if (Math.abs(kamera.fov - fov) > 0.01) {
      kamera.fov += (fov - kamera.fov) * (ersterBlick ? 1 : Math.min(1, dt * 3));
      kamera.updateProjectionMatrix();
    }
    ersterBlick = false;

    // Schattenausschnitt wandert mit, auf das Pixelraster gerundet — sonst flimmern die Kanten.
    const raster = 76 / 2048;
    const sx = Math.round((fuss ? fx - Math.sin(fuss.kam) * 12 : fx + vorX * 20) / raster) * raster;
    const sz = Math.round((fuss ? fz - Math.cos(fuss.kam) * 12 : fz + vorZ * 20) / raster) * raster;
    sonne.target.position.set(sx, 0, sz);
    sonne.position.set(sx + richtung.x * 95, richtung.y * 95, sz + richtung.z * 95);

    if ((globalThis as { __kuesteInfo?: object }).__kuesteInfo) {
      (globalThis as { __kuesteInfo?: object }).__kuesteInfo = { ...renderer.info.render, netze: netzeZaehlen(szene) };
    }
    nach.rendern(dt, { tempo: Math.max(0, tempo - 0.5) * 1.6, turbo: 0 });
  };

  return {
    zeichnen,
    zeitSetzen,
    wagenSetzen: (art, lack) => {
      (eigen.lack as THREE.MeshPhysicalMaterial).color.set(lack);
      huelleBauen(art);
      kistenStellen(art);
    },
    groesseAendern: (b, h) => {
      seitenverhaeltnis = b / h;
      kamera.aspect = b / h;
      kamera.updateProjectionMatrix();
      nach.groesse(b, h);
    },
    aufraeumen: () => {
      leinwand.removeEventListener('webglcontextrestored', wieder);
      szene.traverse((teil) => {
        const n = teil as THREE.Mesh;
        n.geometry?.dispose();
        const m = n.material as THREE.Material | undefined;
        m?.dispose();
      });
      for (const wert of Object.values(t)) {
        if (wert instanceof THREE.Texture) wert.dispose();
        else {
          wert.map.dispose();
          wert.normalMap.dispose();
        }
      }
      himmel?.aufraeumen();
      sonne.shadow.dispose();
      nach.aufraeumen();
      // Siehe Dash City: Ohne das bleibt der Zeichenkontext liegen.
      renderer.forceContextLoss();
      renderer.dispose();
    },
  };
}

/** Jakobsmuschel: ein gewölbter Fächer mit Rippen. */
function muschelGeo(): THREE.BufferGeometry {
  const R = 26;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let seite = 0; seite < 2; seite++) {
    const basis = pos.length / 3;
    for (let i = 0; i <= R; i++) {
      const w = (i / R - 0.5) * 2.5;
      const rippe = Math.cos((i / R) * Math.PI * 2 * 6.5);
      for (let k = 0; k <= 5; k++) {
        const q = k / 5;
        const r = 0.33 * q * (1 + rippe * 0.045 * q);
        const wolb = Math.sin(q * Math.PI * 0.86) * 0.085 + rippe * 0.012 * q;
        pos.push(Math.sin(w) * r, Math.cos(w) * r - 0.14, (seite ? -1 : 1) * wolb);
      }
    }
    for (let i = 0; i < R; i++) {
      for (let k = 0; k < 5; k++) {
        const a = basis + i * 6 + k;
        if (seite) idx.push(a, a + 1, a + 7, a, a + 7, a + 6);
        else idx.push(a, a + 7, a + 1, a, a + 6, a + 7);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Nur für die Messung: die teuersten Netze (Dreiecke × Instanzen). */
function netzeZaehlen(s: THREE.Scene) {
  let summe = 0;
  s.traverse((o) => {
    const n = o as THREE.InstancedMesh;
    if (!n.geometry) return;
    const g = n.geometry;
    summe += ((g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (n.isInstancedMesh ? n.count : 1);
  });
  return Math.round(summe);
}

let rauchCache: THREE.Texture | null = null;
function rauchBild(): THREE.Texture {
  if (rauchCache) return rauchCache;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const x = 64 + Math.cos(i * 2.4) * (i * 1.3);
    const y = 64 + Math.sin(i * 2.4) * (i * 1.3);
    const v = g.createRadialGradient(x, y, 0, x, y, 26);
    v.addColorStop(0, 'rgba(255,255,255,0.16)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
  }
  rauchCache = new THREE.CanvasTexture(c);
  return rauchCache;
}
