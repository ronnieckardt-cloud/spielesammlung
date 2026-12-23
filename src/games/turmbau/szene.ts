import * as THREE from 'three';
import { nachbearbeitungBauen } from '../laufen/effekte';
import { schattenEinrichten, umgebungBauen } from '../laufen/licht';
import { rng } from '../../core/rng';
import { inselBauen } from './insel3d';
import { HOEHE, etappeFuer, hoehe, laufendes } from './logik';
import type { Meldung, Turm } from './logik';
import { himmelFuer } from './stile';
import { stockbauBauen } from './stock3d';

/** Tower Stack in 3-D. Nur Darstellung: Sie bekommt den Turm gereicht und zeigt ihn, Regeln stehen in `logik.ts`. */
export type Szene = {
  zeichnen: (t: Turm, dt: number) => void;
  melden: (m: Meldung, t: Turm) => void;
  anbau: (t: Turm) => void;
  groesse: (b: number, h: number) => void;
  aufraeumen: () => void;
};

const SICHT = 26;
/** Blick von schräg oben über Eck: Beide Richtungen, aus denen ein Stockwerk kommt, sind gleich gut zu sehen. */
const NEIGUNG = 0.5;
/** So viele Einheiten sieht man links und rechts der Mitte. */
const HALB = 3.75;

export function szeneBauen(leinwand: HTMLCanvasElement, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(SICHT, 1, 1, 900);
  let spiegel = umgebungBauen(renderer);
  szene.environment = spiegel?.texture ?? null;
  const hemi = new THREE.HemisphereLight('#ffffff', '#8890b0', 0.5);
  const sonne = new THREE.DirectionalLight('#ffffff', 3);
  schattenEinrichten(sonne);
  Object.assign(sonne.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 60 });
  sonne.shadow.mapSize.set(2048, 2048);
  const nebel = new THREE.Fog('#ffffff', 40, 90);
  szene.fog = nebel;
  szene.add(hemi, sonne, sonne.target);

  // --- Himmel: ein Verlauf hinter allem, nachts mit Sternen, die beim Steigen langsam mitziehen ---
  const himmelStoff = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, fog: false,
    uniforms: { oben: { value: new THREE.Color() }, unten: { value: new THREE.Color() }, nacht: { value: 0 }, zug: { value: 0 }, aspekt: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform vec3 oben, unten; uniform float nacht, zug, aspekt;
      float w(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float sterne(vec2 p, float dichte){
        vec2 z = floor(p); vec2 f = fract(p) - .5; float a = w(z);
        vec2 o = vec2(w(z + 7.), w(z + 19.)) * .6 - .3;
        return step(1. - dichte, a) * smoothstep(.09 + .07 * w(z + 3.), 0., length(f - o));
      }
      void main(){
        vec3 f = mix(unten, oben, smoothstep(0., 1., vUv.y));
        vec2 p = vec2(vUv.x * aspekt, vUv.y);
        float s = sterne(p * 26. + vec2(0., zug * .35), .3) + .6 * sterne(p * 44. + vec2(3., zug * .2), .3);
        f += vec3(1., .97, .9) * s * nacht * 1.4;
        gl_FragColor = vec4(f, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const himmelGeo = new THREE.PlaneGeometry(2, 2);
  const himmel = new THREE.Mesh(himmelGeo, himmelStoff);
  himmel.frustumCulled = false;
  himmel.renderOrder = -10;
  szene.add(himmel);

  const insel = inselBauen();
  szene.add(insel.mesh);
  const bau = stockbauBauen();
  const turmGruppe = new THREE.Group();
  szene.add(turmGruppe);

  // --- Wolken: weiche Ballen seitlich und hinter dem Turm ---
  const z = rng(3);
  const hinten = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);
  const quer = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
  const wolkenGeo = new THREE.IcosahedronGeometry(1, 3);
  const wolkenStoff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.22, envMapIntensity: 0.6 });
  const wolken = Array.from({ length: 22 }, (_, i) => {
    const s = i % 2 ? 1 : -1;
    const weit = 5 + z.zahl() * 9;
    return { s, weit, seite: s * (3.6 + z.zahl() * 3.2 + weit * 0.12), y: 5 + i * 1.75 + z.zahl(), gross: 0.8 + z.zahl() * 0.7, ballen: Array.from({ length: 6 }, (_, k) => [(k - 2.5) * 0.62, z.zahl() * 0.35 - (Math.abs(k - 2.5) > 1.6 ? 0.18 : 0), z.zahl() * 0.6 - 0.3, 0.5 + z.zahl() * 0.35 - Math.abs(k - 2.5) * 0.09] as const) };
  });
  const wolkenNetz = new THREE.InstancedMesh(wolkenGeo, wolkenStoff, wolken.length * 6);
  wolkenNetz.frustumCulled = false;
  szene.add(wolkenNetz);

  // --- Planeten: ab der Nacht, alle zwanzig Einheiten einer ---
  const planetGeo = new THREE.SphereGeometry(1, 40, 28);
  const ringGeo = new THREE.RingGeometry(1.45, 2.15, 64);
  const planetStoffe: THREE.Material[] = [];
  const planeten = [['#ff9a5a', 0], ['#6ad0c8', 1], ['#c58bff', 0], ['#ffd76a', 1], ['#ff7aa8', 0], ['#7ab0ff', 1]].map(([f, ring], i) => {
    const m = new THREE.MeshStandardMaterial({ color: f as string, roughness: 0.7, fog: false, emissive: f as string, emissiveIntensity: 0.12 });
    planetStoffe.push(m);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(planetGeo, m));
    if (ring) {
      const r = new THREE.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false });
      planetStoffe.push(r);
      const n = new THREE.Mesh(ringGeo, r);
      n.rotation.set(1.2, 0.4, 0);
      g.add(n);
    }
    g.userData = { s: i % 2 ? 1 : -1, versatz: i * 17, gross: 1.1 + ((i * 5) % 4) * 0.35 };
    szene.add(g);
    return g;
  });

  // --- Rahmen, der bei „genau" aufgeht ---
  const rahmenStoff = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false });
  const leisteGeo = new THREE.BoxGeometry(1, 1, 1);
  const rahmen = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(leisteGeo, rahmenStoff);
    m.visible = false;
    szene.add(m);
    return m;
  });
  let rahmenZeit = 9;
  let rahmenMass = { x: 0, y: 0, z: 0, b: 1, t: 1, serie: 1 };

  // --- Funken: fester Vorrat, reihum benutzt ---
  const FUNKEN = 120;
  const funkenGeo = new THREE.BoxGeometry(0.11, 0.11, 0.03);
  const funkenStoff = new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.25, fog: false });
  const funken = new THREE.InstancedMesh(funkenGeo, funkenStoff, FUNKEN);
  funken.frustumCulled = false;
  szene.add(funken);
  const flug = Array.from({ length: FUNKEN }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, rest: 0 }));
  let naechster = 0;
  const farbe = new THREE.Color();
  for (let i = 0; i < FUNKEN; i++) funken.setColorAt(i, farbe.set('#ffffff'));
  const streuen = (x: number, y: number, q: number, b: number, t: number, anzahl: number, farben: readonly string[], wucht: number) => {
    if (ruhig) return;
    for (let i = 0; i < anzahl; i++) {
      // Vom Rand der Fläche nach außen, nicht aus der Mitte: Dort säße das Stockwerk davor.
      const w = z.zahl() * 6.2832;
      const g = Math.max(Math.abs(Math.cos(w)), Math.abs(Math.sin(w)));
      Object.assign(flug[naechster]!, { x: x + (Math.cos(w) / g) * (b / 2), y, z: q + (Math.sin(w) / g) * (t / 2), vx: Math.cos(w) * wucht * (0.6 + z.zahl()), vz: Math.sin(w) * wucht * (0.6 + z.zahl()), vy: wucht * (0.8 + z.zahl()), rest: 0.7 + z.zahl() * 0.4 });
      funken.setColorAt(naechster, farbe.set(farben[i % farben.length]!));
      naechster = (naechster + 1) % FUNKEN;
    }
    funken.instanceColor!.needsUpdate = true;
  };

  // --- Fahne für das Ende ---
  const fahne = new THREE.Group();
  const mastGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.3, 10).translate(0, 0.65, 0);
  const tuchGeo = new THREE.PlaneGeometry(0.75, 0.42, 10, 1).translate(0.4, 1.06, 0);
  const mastStoff = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4, fog: false });
  const tuchStoff = new THREE.MeshStandardMaterial({ color: '#ff3b5c', roughness: 0.7, side: THREE.DoubleSide, fog: false });
  const tuch = new THREE.Mesh(tuchGeo, tuchStoff);
  tuch.rotation.y = 0.7;
  fahne.add(new THREE.Mesh(mastGeo, mastStoff), tuch);
  fahne.visible = false;
  szene.add(fahne);

  const nach = nachbearbeitungBauen(renderer, szene, kamera, (s) => {
    sonne.castShadow = s >= 2;
    renderer.shadowMap.enabled = s >= 2;
    szene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true;
    });
  }, ruhig, '__turmQualitaet', { staerke: 0.3, schwelle: 1.3 });

  // --- Zustand der Anzeige ---
  /** Mitte jedes Stockwerks im Muster seiner Wand, siehe `von` in der Logik. */
  const muster: { u: number; v: number }[] = [];
  const netze: THREE.Mesh[] = [];
  let lauf: THREE.Mesh | null = null;
  let laufNr = -1;
  const fallend: { m: THREE.Mesh; vx: number; vy: number; vz: number; dx: number; dz: number }[] = [];
  let setzZeit = 9;
  let anbauZeit = 9;
  let blickY = 0;
  let ort = { x: 0, z: 0 };
  let abstand = 0;
  let winkel = 0;
  let endeZeit = 0;
  let uhr = 0;
  let aspekt = 1;
  const oben = new THREE.Color();
  const unten = new THREE.Color();
  const licht = new THREE.Color();
  let kraft = 3;
  let nacht = 0;
  let ersterBlick = true;
  const h = new THREE.Object3D();
  const weg = (m: THREE.Mesh) => {
    m.parent?.remove(m);
    m.geometry.dispose();
  };

  /** Was der Turm hat und das Bild noch nicht: beim Start, nach dem Prüfhaken, nach jedem Absetzen. */
  const angleichen = (t: Turm) => {
    for (let i = netze.length; i < t.stock.length; i++) {
      const s = t.stock[i]!;
      const p = (muster[i] ??= { u: 0, v: 0 });
      const m = bau.netz(i, s.b, s.t, p.u, p.v);
      m.position.set(s.x, i * HOEHE, s.z);
      turmGruppe.add(m);
      netze.push(m);
    }
    if (laufNr === t.stock.length || t.vorbei) return;
    if (lauf) weg(lauf);
    laufNr = t.stock.length;
    const o = t.stock[laufNr - 1]!;
    const p = muster[laufNr - 1]!;
    lauf = bau.netz(laufNr, o.b, o.t, p.u, p.v);
    szene.add(lauf);
    bau.vorbereiten(laufNr);
  };

  const fallenLassen = (nr: number, r: { x: number; z: number; b: number; t: number; vx: number; vz: number }, u: number, v: number) => {
    const m = bau.netz(nr, r.b, r.t, u, v);
    m.position.set(r.x, nr * HOEHE, r.z);
    szene.add(m);
    fallend.push({ m, vx: r.vx * 1.5, vz: r.vz * 1.5, vy: 0.3, dx: r.vz * 1.7, dz: -r.vx * 1.7 });
  };

  const melden: Szene['melden'] = (m, t) => {
    if (m.art === 'gesetzt') {
      const s = t.stock[m.nr]!;
      const p = muster[m.nr - 1] ?? { u: 0, v: 0 };
      muster[m.nr] = { u: p.u + s.x - m.von.x, v: p.v + s.z - m.von.z };
      for (const r of m.reste) fallenLassen(m.nr, r, p.u + r.x - m.von.x, p.v + r.z - m.von.z);
      setzZeit = 0;
      const y = (m.nr + 0.02) * HOEHE;
      if (m.genau) {
        rahmenZeit = 0;
        rahmenMass = { x: s.x, y, z: s.z, b: s.b, t: s.t, serie: t.serie };
        streuen(s.x, y, s.z, s.b, s.t, 8 + 5 * Math.min(5, t.serie), ['#ffffff', '#ffe58a', '#9be7ff'], 1.5);
      } else streuen(s.x, y, s.z, s.b, s.t, 7, ['#e8dfd0', '#c9bda8'], 0.7);
    } else if (m.art === 'daneben') {
      const p = muster[m.rest.nr - 1] ?? { u: 0, v: 0 };
      fallenLassen(m.rest.nr, m.rest, p.u, p.v);
      if (lauf) weg(lauf);
      lauf = null;
    } else if (m.art === 'etappe') {
      const s = t.stock[t.stock.length - 1]!;
      streuen(s.x, t.stock.length * HOEHE, s.z, s.b, s.t, 60, ['#ff5a5f', '#ffd23f', '#3ddc97', '#4cc9f0', '#c77dff'], 2.4);
    }
  };

  const anbau = (t: Turm) => {
    const i = t.stock.length - 1;
    weg(netze[i]!);
    netze.length = i;
    laufNr = -1;
    anbauZeit = 0;
    const s = t.stock[i]!;
    streuen(s.x, (i + 0.5) * HOEHE, s.z, s.b, s.t, 26, ['#8ef0b0', '#ffffff'], 1.4);
  };

  const zeichnen = (t: Turm, dt: number) => {
    uhr += dt;
    angleichen(t);
    const n = hoehe(t);
    const spitze = t.stock[n]!;
    const f = (rate: number) => (ersterBlick || ruhig ? 1 : 1 - Math.exp(-dt * rate));

    // --- Stockwerke ---
    setzZeit += dt;
    anbauZeit += dt;
    if (lauf) {
      const l = laufendes(t);
      lauf.position.set(l.x, (n + 1) * HOEHE, l.z);
    }
    const neu = netze[n]!;
    const stauch = ruhig || setzZeit > 0.22 ? 0 : Math.sin((setzZeit / 0.22) * Math.PI) * 0.12;
    const wachs = ruhig || anbauZeit > 0.35 ? 1 : 0.75 + 0.25 * (1 - Math.pow(1 - anbauZeit / 0.35, 3)) + Math.sin((anbauZeit / 0.35) * Math.PI) * 0.06;
    neu.scale.set(wachs * (1 + stauch * 0.25), 1 - stauch, wachs * (1 + stauch * 0.25));
    for (let i = fallend.length - 1; i >= 0; i--) {
      const r = fallend[i]!;
      r.vy -= 13 * dt;
      r.m.position.x += r.vx * dt;
      r.m.position.y += r.vy * dt;
      r.m.position.z += r.vz * dt;
      r.m.rotation.x += r.dx * dt;
      r.m.rotation.z += r.dz * dt;
      if (r.m.position.y < Math.max(-14, blickY - 22)) {
        weg(r.m);
        fallend.splice(i, 1);
      }
    }

    // --- Rahmen ---
    rahmenZeit += dt;
    const ra = rahmenZeit / 0.6;
    rahmenStoff.opacity = ra < 1 ? 1 - ra * ra : 0;
    rahmen.forEach((m, i) => {
      m.visible = ra < 1;
      if (ra >= 1) return;
      const e = 0.08 + (ruhig ? 0.1 : (1 - Math.pow(1 - ra, 2)) * (0.25 + 0.14 * Math.min(5, rahmenMass.serie)));
      const [b, q] = [rahmenMass.b + 2 * e, rahmenMass.t + 2 * e];
      const s = i % 2 ? 1 : -1;
      if (i < 2) {
        m.position.set(rahmenMass.x, rahmenMass.y, rahmenMass.z + (s * q) / 2);
        m.scale.set(b + 0.1, 0.06, 0.1);
      } else {
        m.position.set(rahmenMass.x + (s * b) / 2, rahmenMass.y, rahmenMass.z);
        m.scale.set(0.1, 0.06, q + 0.1);
      }
    });

    // --- Funken ---
    for (let i = 0; i < FUNKEN; i++) {
      const p = flug[i]!;
      if (p.rest > 0) {
        p.rest -= dt;
        p.vy -= 5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      h.position.set(p.x, p.y, p.z);
      h.rotation.set(p.rest * 9, i + p.rest * 7, 0);
      h.scale.setScalar(p.rest > 0 ? Math.min(1, p.rest * 2.4) : 0);
      h.updateMatrix();
      funken.setMatrixAt(i, h.matrix);
    }
    funken.instanceMatrix.needsUpdate = true;

    // --- Himmel und Licht ---
    const ziel = himmelFuer(etappeFuer(n + 1));
    const k = f(1.1);
    oben.lerp(farbe.set(ziel.oben), k);
    unten.lerp(farbe.set(ziel.unten), k);
    licht.lerp(farbe.set(ziel.licht), k);
    kraft += (ziel.kraft - kraft) * k;
    nacht += (ziel.nacht - nacht) * k;
    himmelStoff.uniforms['oben']!.value.copy(oben);
    himmelStoff.uniforms['unten']!.value.copy(unten);
    himmelStoff.uniforms['nacht']!.value = nacht;
    himmelStoff.uniforms['zug']!.value = blickY;
    himmelStoff.uniforms['aspekt']!.value = aspekt;
    nebel.color.copy(unten).lerp(oben, 0.25);
    sonne.color.copy(licht);
    sonne.intensity = kraft;
    hemi.color.copy(unten).lerp(farbe.set('#ffffff'), 0.5);
    hemi.groundColor.copy(oben).lerp(farbe.set('#ffffff'), 0.25);
    hemi.intensity = 0.75 + nacht * 0.7;
    szene.environmentIntensity = 0.75;
    bau.nachts(nacht);
    wolkenStoff.color.copy(unten).lerp(farbe.set('#ffffff'), 0.7 - nacht * 0.35);
    wolkenStoff.emissive.copy(wolkenStoff.color);

    // --- Kamera ---
    endeZeit = t.vorbei ? endeZeit + dt : 0;
    const hoch = (n + 1) * HOEHE;
    const tan = Math.tan((SICHT * Math.PI) / 360);
    const nah = Math.max(HALB / (tan * aspekt), 5.2 / tan);
    const zeigen = t.vorbei && endeZeit > 0.7;
    // Am Ende den ganzen Turm ins Bild holen, mit der Insel, solange er nicht zu hoch dafür ist.
    const ganz = Math.min(hoch, 42);
    const zielAbstand = zeigen ? Math.max(nah, (ganz * 0.5 + 5.4) / tan, 7.2 / (tan * aspekt)) : nah;
    const zielY = zeigen ? hoch - ganz / 2 + 0.7 : hoch - 1.4;
    const rate = zeigen ? 2.2 : 5;
    blickY += (zielY - blickY) * f(rate);
    abstand += (zielAbstand - abstand) * f(rate);
    ort = { x: ort.x + (spitze.x - ort.x) * f(3), z: ort.z + (spitze.z - ort.z) * f(3) };
    if (zeigen && !ruhig) winkel += dt * 0.22;
    const w = Math.PI / 4 + winkel;
    kamera.position.set(ort.x + Math.sin(w) * Math.cos(NEIGUNG) * abstand, blickY + Math.sin(NEIGUNG) * abstand, ort.z + Math.cos(w) * Math.cos(NEIGUNG) * abstand);
    kamera.lookAt(ort.x, blickY, ort.z);
    nebel.near = abstand + 12;
    nebel.far = abstand + 60;
    sonne.target.position.set(ort.x, Math.max(0, blickY), ort.z);
    sonne.position.copy(sonne.target.position).add(h.position.set(9, 22, 3));

    // --- Wolken und Planeten ---
    // Im Weltall gibt es keine Wolken mehr: Sie schrumpfen mit der Dämmerung weg.
    const dichte = Math.min(1, Math.max(0, (0.8 - nacht) * 4));
    wolken.forEach((v, i) => {
      const s = v.seite + (ruhig ? 0 : Math.sin(uhr * 0.12 + i) * 0.5);
      v.ballen.forEach(([bx, by, bz, r], j) => {
        h.position.copy(hinten).multiplyScalar(v.weit + bz * v.gross).addScaledVector(quer, s + bx * v.gross);
        // Weiter hinten liegt alles höher im Bild, die Neigung wird herausgerechnet.
        h.position.y = v.y + by * v.gross - v.weit * Math.tan(NEIGUNG);
        h.rotation.set(0, 0, 0);
        h.scale.set(r * v.gross, r * v.gross * 0.78, r * v.gross).multiplyScalar(dichte);
        h.updateMatrix();
        wolkenNetz.setMatrixAt(i * 6 + j, h.matrix);
      });
    });
    wolkenNetz.instanceMatrix.needsUpdate = true;
    wolkenNetz.visible = dichte > 0;
    const umlauf = planeten.length * 17;
    for (const g of planeten) {
      const u = g.userData as { s: number; versatz: number; gross: number };
      // Sie ziehen langsamer vorbei als der Turm: So wirken sie weit weg.
      const y = ((((u.versatz - blickY * 0.6) % umlauf) + umlauf) % umlauf) - umlauf / 2;
      g.position.copy(hinten).multiplyScalar(24).addScaledVector(quer, u.s * (5.6 * Math.max(0.75, aspekt * 1.5)));
      g.position.y = blickY + y - 24 * Math.tan(NEIGUNG);
      g.scale.setScalar(u.gross * Math.max(0, nacht * 2 - 1));
      g.visible = nacht > 0.55 && !zeigen;
      g.rotation.y = uhr * 0.05;
    }

    fahne.visible = zeigen && n > 0;
    if (fahne.visible) {
      const s = ruhig ? 1 : Math.min(1, (endeZeit - 0.7) * 3);
      fahne.position.set(spitze.x, hoch, spitze.z);
      fahne.scale.setScalar(s * Math.max(1, abstand / nah) * 0.9);
      const p = tuchGeo.attributes['position']!;
      for (let i = 0; i < p.count; i++) p.setZ(i, ruhig ? 0 : Math.sin(uhr * 5 - p.getX(i) * 7) * 0.09 * p.getX(i));
      p.needsUpdate = true;
    }
    ersterBlick = false;
    const info = (globalThis as { __turmInfo?: Record<string, number> }).__turmInfo;
    if (info) {
      renderer.info.autoReset = false;
      renderer.info.reset();
    }
    nach.rendern(dt, { tempo: 0, turbo: 0 });
    if (info) Object.assign(info, { dreiecke: renderer.info.render.triangles, aufrufe: renderer.info.render.calls, stufe: nach.stufe() });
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
    anbau,
    groesse: (b, hh) => {
      aspekt = b / Math.max(1, hh);
      kamera.aspect = aspekt;
      kamera.updateProjectionMatrix();
      ersterBlick = true;
      nach.groesse(b, hh);
    },
    aufraeumen: () => {
      leinwand.removeEventListener('webglcontextrestored', wieder);
      for (const m of [...netze, ...fallend.map((r) => r.m), ...(lauf ? [lauf] : [])]) weg(m);
      insel.aufraeumen();
      bau.aufraeumen();
      spiegel?.dispose();
      nach.aufraeumen();
      for (const x of [himmelStoff, himmelGeo, wolkenGeo, wolkenStoff, wolkenNetz, planetGeo, ringGeo, ...planetStoffe, rahmenStoff, leisteGeo, funkenGeo, funkenStoff, funken, mastGeo, tuchGeo, mastStoff, tuchStoff]) x.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
