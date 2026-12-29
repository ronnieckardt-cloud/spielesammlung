import { tuerlichterBauen } from './tuerlicht3d';
import * as THREE from 'three';
import { nachbearbeitungBauen } from '../games/laufen/effekte';
import { wartend, auftritteVon, type Auftrag, type Lauf } from './auftrag';
import { TREIBT, tempo, type Ereignis, type Held } from './bewegung';
import { SEILE, seilPunkt } from './dinge';
import { radBauen } from './rad3d';
import { lack, modell } from './raeder';
import { TEILE_SERIE, TEILPLAETZE, type Teile } from './radteile';
import { KAPPEN } from './radorte';
import { drohneBauen, katzeBauen } from './figuren3d';
import { blasterBauen } from './blaster3d';
import { type BlasterId, type TinteId } from './blaster';
import { federForm, raufBauen } from './rauf3d';
import { hiebBild, STURZ_BILDER, type HiebId } from './raufposen';
import { kampfAnfang, WERTE as RAUFWERTE, offen, steht, type Gegner, type Helfer, type KraftId, type Liegender, type WaffeId } from './gauner';
import { Form } from './form3d';
import { heldBauen, type Zusatz } from './held3d';
import type { Koerper } from './koerper';
import type { Bande } from './banden';
import { wirkungBauen } from './wirkung3d';
import { wagenStrahl, type Wagen } from './leben';
import { denkmaelerBauen, lebenBauen, type Auftritt } from './leben3d';
import { lichtBauen } from './licht3d';
import { BLAETTER, SEITEN, SPRUNGRINGE, TALER, type Ort, type Sprung } from './orte';
import { innenBauen, type Innen } from './innen3d';
import { SCHAETZE, raumBei } from './raeume';
import { bodenHoehe, grund, strahl, teichBei } from './stadt';
import { spiegel } from './wasser';
import { fussballBauen, mannschaft } from './fussball3d';
import { versteckBauen } from './versteck3d';
import { paddelForm, wasserBauen } from './wasser3d';
import { stadtBauen } from './stadt3d';
import type { Outfit } from './kleider';
import { dampfBauen, fontaenenBauen, laubfallBauen, sammelBauen, schneefallBauen } from './schmuck3d';
import { uniBauen } from './stoffe3d';
import { TiefenPass } from './tiefe';
import type { FreundBild } from './freunde';
import { freundeZeigen } from './freunde3d';

export { leuteBestellen } from './leute3d';
export type Bild = {
  /** Freunde, die gerade auch hier sind. */ freunde: readonly FreundBild[]; /** Rennen ohne Federsohlen. */ klassisch: boolean;
  /** Am Bratwurststand steht die Kamera fest hinter dem Tresen, und Flo ist man selbst. */ fest: { von: Ort; nach: Ort; fov: number; leute: readonly Auftritt[] } | null; /** Wohin der Schuss beim Fußball gerade zeigt. */ schuss: { x: number; z: number } | null;
  held: Held; /** Von welchem Steg das Kajak stammt, in dem er sitzt. */ steg?: number; zusatz: Zusatz; /** Wer k. o. am Boden liegt. */ liegen: readonly Liegender[]; /** Eine Bande, die durch die Straßen zieht. */ bande: Bande | null; wagen: readonly Wagen[]; koerper: readonly Koerper[]; uhr: number; tag: number; regen: number; dunkel: number; /** Schnee liegt, die Lichter hängen. */ winter: boolean;
  lauf: Lauf | null; /** Der nächste Teil der Geschichte: Wer ihn erzählt, steht schon da. */ naechster: Auftrag | null; ziele: Ort[]; /** Blätter und Seiten, die schon gefunden sind. */ gefunden: ReadonlySet<string>; talerWeg: ReadonlySet<number>;
  /** Wer gerade etwas sagt. */ spricht: string | null; waffe: WaffeId; /** Waffenmodus: was Flo in der Hand hat, welche Farbe drin ist, und ob die Drohne dabei ist. */ blaster: { id: BlasterId; tinte: TinteId; drohne: boolean } | null; gier: number; nick: number; dt: number; menue: boolean; /** In der Umkleide: welcher Teil des Bildes für Flo frei bleibt. */ umkleide: { oben: number; links: number; /** Beim Aussuchen der Kappe rückt das Gesicht heran. */ kopf?: boolean } | null; /** Mit wem Flo gerade redet: Dann rücken beide ins Bild, über die Sprechkarte. */ partner: Ort | null; angebote: Ort[]; spruenge: readonly Sprung[]; /** Landepunkt des nächsten Sprungs. */ lande: (Ort & { wand: boolean; /** Auf dem Rad: Da kommt man nur mit einem Fuß an. */ fuss?: boolean }) | null; /** Bühne des Bauaufzugs. */ korb: Ort | null; /** Was Flo gerade in der Hand hält. */ hand: 'wurst' | 'eis' | 'paket' | 'bild' | 'kopf' | 'pokal' | 'kloeppel' | 'mappe' | 'feder' | null;
};
/** Was ein Gegner gerade tut, als Haltung. */
/** Was so groß ist, dass Flo es mit beiden Händen vor sich trägt. */
const zweihaendig = (q: string | null) => !!q && ['paket', 'bild', 'kopf', 'pokal', 'kloeppel', 'mappe', 'feder'].includes(q);
function ganoveStellen(g: Gegner, uhr: number): Auftritt {
  const v = Math.hypot(g.vx, g.vz);
  const grund = { id: g.art === 'chef' ? 'glatze' : g.art === 'zoff' ? 'punk' : g.art, nr: g.art === 'chef' ? 2 : g.art === 'zoff' ? 1 : g.farbe, groesse: g.art === 'chef' ? 1.17 : g.art === 'zoff' ? 1.06 : 1, redet: false, ort: { x: g.x, y: g.y, z: g.z }, blick: g.blick };
  const hieb: HiebId = g.art === 'punk' || g.art === 'bluete' ? 'wurf' : (g.nr + Math.round(g.leben)) % 2 ? 'hiebA' : 'hiebB';
  if (g.schiesst && g.zustand !== 'taumelt' && g.zustand !== 'sitzt') return { ...grund, ablauf: 'zielt', bild: uhr * 10 };
  switch (g.zustand) {
    case 'wartet': return { ...grund, ablauf: 'droht' };
    case 'ansage': return g.art === 'zoff' ? { ...grund, ablauf: 'holtaus', bild: Math.min(15, (g.uhr / RAUFWERTE.zoff.ansage) * 16) } : { ...grund, ablauf: hieb, bild: hiebBild(hieb, 'ansage', g.uhr / RAUFWERTE[g.art].ansage) };
    case 'schlag': return g.art === 'chef' ? { ...grund, ablauf: 'rennt', bild: uhr * v * 8 } : g.art === 'zoff' ? { ...grund, ablauf: 'holtaus', bild: 4 } : { ...grund, ablauf: hieb, bild: hiebBild(hieb, 'schlag', g.uhr / 0.2) };
    case 'erholt': return g.art === 'zoff' ? { ...grund, ablauf: 'rauft' } : { ...grund, ablauf: hieb, bild: hiebBild(hieb, 'erholt', g.uhr / 0.55) };
    case 'taumelt': return g.uhr < 0 ? { ...grund, ablauf: 'benommen', bild: uhr * 26 + g.nr * 9 } : { ...grund, ablauf: g.seite > 0 ? 'getroffenL' : 'getroffenR', bild: Math.min(15, (g.uhr / 0.45) * 15) };
    // Mal nach hinten, mal vornüber, und dann liegt er da.
    case 'sitzt': { const wie = g.nr % 3 ? 'Rueck' : 'Vor'; const n = g.uhr * 32; return n < STURZ_BILDER - 1 ? { ...grund, ablauf: `stuerzt${wie}`, bild: n } : { ...grund, ablauf: `liegt${wie}`, bild: uhr * 11 + g.nr * 7 }; }
    default: return v > 0.5 && v < 1.5 ? { ...grund, ablauf: g.nr % 2 ? 'gehtStolz' : 'gehtLocker', tempo: v } : v > 2.4 ? { ...grund, ablauf: 'rennt', bild: uhr * v * 10 + g.nr * 5 } : { ...grund, ablauf: 'rauft' };
  }
}
/** Wer Flo hilft, haut mit denselben Bewegungen zu. */
function helferStellen(q: Helfer, uhr: number): Auftritt {
  const v = Math.hypot(q.vx, q.vz);
  const grund = { id: q.id, nr: q.nr, redet: false, ort: { x: q.x, y: q.y, z: q.z }, blick: q.blick };
  const hieb: HiebId = q.nr % 2 ? 'hiebA' : 'hiebB';
  if (q.zustand === 'haut') return q.uhr < 0.26 ? { ...grund, ablauf: hieb, bild: hiebBild(hieb, 'ansage', q.uhr / 0.26) } : q.uhr < 0.42 ? { ...grund, ablauf: hieb, bild: hiebBild(hieb, 'schlag', (q.uhr - 0.26) / 0.16) } : { ...grund, ablauf: hieb, bild: hiebBild(hieb, 'erholt', (q.uhr - 0.42) / 0.8) };
  return v > 2 ? { ...grund, ablauf: 'rennt', bild: uhr * v * 10 + q.nr * 5 } : { ...grund, ablauf: 'rauft' };
}
/** Welches Rad gerade dasteht. */
export type Radwahl = { modell: string; lack: string; teile: Teile };

/**
 * three.js sucht das Programm eines Werkstoffs neu, sobald das nächste Ding anders gebaut ist als das vorige: mit Knochen, als
 * Schwarm, mit eigener Farbe. Teilen sich alle denselben, geschieht das sechzigmal je Bild. Hier bekommt jede Bauart ihren eigenen.
 */
function bauartenTrennen(szene: THREE.Scene, stoff: THREE.Material) {
  const [stoffe, tiefen] = [new Map<string, THREE.Material>(), new Map<string, THREE.MeshDepthMaterial>()];
  szene.traverse((q) => {
    const m = q as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean; instanceColor?: unknown };
    if (!m.isMesh) return;
    // Manche Schwärme bekommen ihre Farbe erst beim ersten Auto. Weiß von Anfang an ändert nichts und hält die Bauart fest.
    if (m.isInstancedMesh && m.material === stoff && !m.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((m as unknown as THREE.InstancedMesh).instanceMatrix.count * 3).fill(1), 3);
    const art = `${m.isInstancedMesh ? 'schwarm' : ''}${m.instanceColor ? 'bunt' : ''}${m.isSkinnedMesh ? 'knochen' : ''}`;
    const w = m.material as THREE.MeshStandardMaterial;
    if (w === stoff) {
      const k = art + (m.geometry.attributes['color']?.itemSize === 4 ? 4 : 3);
      if (k !== '4') { let s = stoffe.get(k); if (!s) { s = stoff.clone(); s.onBeforeCompile = stoff.onBeforeCompile; s.customProgramCacheKey = stoff.customProgramCacheKey; stoffe.set(k, s); } m.material = s; }
    }
    if (art && m.castShadow && !m.customDepthMaterial && !Array.isArray(m.material) && !w.map && !w.alphaMap) { let d = tiefen.get(art); if (!d) tiefen.set(art, (d = new THREE.MeshDepthMaterial())); m.customDepthMaterial = d; }
  });
}

/**
 * Zeichnet einmal alles mit, was gerade nicht zu sehen ist. Das Gerät übersetzt jede Oberfläche beim ersten Gebrauch, und das
 * dauert auf einem iPad länger als mehrere Bilder: Der erste Sprung, der erste Regen, das erste Aufsteigen hingen daran.
 */
function aufwaermen(szene: THREE.Scene, zeichnen: () => void) {
  const zurueck: (() => void)[] = [];
  const da = new Set<string>();
  szene.traverse((q) => {
    const m = q as THREE.Mesh & { isInstancedMesh?: boolean; isLine?: boolean; isPoints?: boolean };
    if (!m.isMesh && !m.isLine && !m.isPoints) return;
    const k = `${[m.material].flat().map((w) => w.uuid).join()}|${m.isInstancedMesh ?? false}`;
    if (da.has(k)) return;
    da.add(k);
    const [sicht, rand] = [m.frustumCulled, { ...m.geometry.drawRange }];
    m.frustumCulled = false; m.geometry.setDrawRange(0, 0);
    zurueck.push(() => { m.frustumCulled = sicht; m.geometry.setDrawRange(rand.start, rand.count); });
    for (let o: THREE.Object3D | null = m; o; o = o.parent) if (!o.visible) { const w = o; w.visible = true; zurueck.push(() => { w.visible = false; }); }
  });
  zeichnen();
  for (const z of zurueck.reverse()) z();
}

export async function szeneBauen(leinwand: HTMLCanvasElement, outfit: Outfit, o: { ruhig: boolean; /** Ist das Laden zuletzt gescheitert, geht es sparsamer los. */ hoechstens?: 1 | 2 | 3; fortschritt?: (t: number) => void }) {
  const atem = async (t: number) => { o.fortschritt?.(t); await new Promise((q) => setTimeout(q, 0)); };
  // Geglättet wird im Zwischenbild der Nachbearbeitung, die Leinwand selbst braucht es nicht noch einmal (100 MB auf einem iPad).
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(66, 1, 0.3, 3700);
  const u = uniBauen();
  const licht = lichtBauen(renderer, szene, u);
  const { kuppel, sonne, strahlen } = licht;
  // Nachts trägt der Held sein eigenes kleines Licht, sonst verschwände er vor dunklen Wänden.
  const laterne = new THREE.PointLight('#ffd6a0', 0, 16, 1.6);
  szene.add(laterne);

  const vorDerStadt = new Set(szene.children);
  const stadt = await stadtBauen(szene, u, atem);
  denkmaelerBauen(szene, stadt.dingStoff);
  /** Alles, was draußen steht: Drinnen wird davon nichts gezeichnet. */
  const draussen = szene.children.filter((q) => !vorDerStadt.has(q));
  let innen: Innen | null = null;
  let drinWar = false;
  let gesehen: boolean[] = [];
  await atem(0.9);
  const leben = lebenBauen(szene, u, stadt.dingStoff);
  const fussball = fussballBauen(szene);
  const wasser = wasserBauen(szene, u, stadt.dingStoff);
  const paddel = (() => { const f = new Form(); paddelForm(f); const m = new THREE.Mesh(f.fertig(), stadt.dingStoff); m.castShadow = true; m.visible = false; szene.add(m); return m; })();
  let taucht = 0;
  let weg = false;
  let warm = false;
  const abgelegt: ReturnType<typeof heldBauen>[] = [];
  let held = heldBauen(outfit, u);
  szene.add(held.wurzel);
  let rad: ReturnType<typeof radBauen> | null = null;
  let radwahl: Radwahl = { modell: 'twenty', lack: 'nacht', teile: TEILE_SERIE };
  const aufstellen = (w: Radwahl) => { if (rad && w.modell === radwahl.modell && w.lack === radwahl.lack && TEILPLAETZE.every((q) => w.teile[q.id] === radwahl.teile[q.id])) return; if (rad) { szene.remove(rad.wurzel); rad.aufraeumen(); } radwahl = w; rad = radBauen(modell(w.modell), lack(w.lack), u, w.teile); szene.add(rad.wurzel); };
  const fleck = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0.4 } }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float k; void main(){ gl_FragColor = vec4(0., 0., 0., k * pow(max(0., 1. - length(q)), 1.4)); }' }));
  szene.add(fleck);

  const hell = (farbe: string, k: number, durch = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).multiplyScalar(k), transparent: true, opacity: durch, depthWrite: false, blending: THREE.AdditiveBlending });
  // --- Landering: zeigt vor dem Sprung, wo man ankommt ---
  const lande = new THREE.Group();
  const landeStoff = hell('#ffc45a', 1.5, 0.9);
  landeStoff.depthTest = false;
  lande.add(new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 40), landeStoff), new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), landeStoff));
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.2, 3), landeStoff); p.position.set(Math.cos(i * Math.PI / 2) * 1.2, Math.sin(i * Math.PI / 2) * 1.2, 0); p.rotation.z = i * Math.PI / 2 + Math.PI; lande.add(p); }
  // Ein Kreuz im Ring: Diese Landung kostet einen Fuß.
  const kreuz = new THREE.Group(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.17), landeStoff); p.rotation.z = s * Math.PI / 4; kreuz.add(p); } lande.add(kreuz);
  const pfeile = lande.children.slice(2, 6);
  lande.renderOrder = 20; lande.visible = false; szene.add(lande);
  // Lichtspur der Federsohlen: ein Band je Fuß
  const SP = 26;
  const spur = [0, 1].map(() => { const g = new THREE.BufferGeometry(); const p = new Float32Array(SP * 6); const c = new Float32Array(SP * 6); g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(c, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(Array.from({ length: SP - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()); const n = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); n.frustumCulled = false; szene.add(n); return { g, p, c, o: Array.from({ length: SP }, () => new THREE.Vector4(0, -99, 0, 0)) }; });
  const spurFarbe = new THREE.Color(outfit.sohle);
  const rolle = new THREE.Mesh(new Form().rolle(0.11, 0.11, 0.07, '#e8a52c', [0, 0, 0], [0, 0, Math.PI / 2], 16).kasten(0, -0.16, 0, 0.03, 0.34, 0.05, '#2b3034').fertig(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.5 }));
  rolle.visible = false; szene.add(rolle);

  // --- Teilchen: ein Ringspeicher für Staub, Funken, Zahnräder ---
  const P = 260;
  const tp = Array.from({ length: P }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, alter: 9, dauer: 1, g: 0, s: 0 }));
  const teil = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), P);
  teil.frustumCulled = false;
  for (let i = 0; i < P; i++) teil.setColorAt(i, new THREE.Color('#fff'));
  szene.add(teil);
  let tn = 0;
  let wurf = 1;
  const z = () => { wurf = (wurf * 16807) % 2147483647; return wurf / 2147483647; };
  const streuen = (x: number, y: number, zz: number, n: number, farbe: string, k: { v?: number; hoch?: number; s?: number; g?: number; dauer?: number; hell?: number } = {}) => {
    if (o.ruhig) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = z() * 6.28; const t = tp[tn]!; const r = (0.4 + z() * 0.6) * (k.v ?? 4); Object.assign(t, { x, y, z: zz, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: (k.hoch ?? 3) * (0.3 + z()), alter: 0, dauer: (k.dauer ?? 0.7) * (0.6 + z() * 0.6), g: k.g ?? 12, s: (k.s ?? 0.09) * (0.5 + z()) }); teil.setColorAt(tn, new THREE.Color(farbe).multiplyScalar(k.hell ?? 1)); tn = (tn + 1) % P; }
    teil.instanceColor!.needsUpdate = true;
  };

  const wirkung = wirkungBauen(szene, u); let [korn, vorher] = [0, 0];

  // --- Regen und Fahrtwind: Striche um die Kamera ---
  const linien = (n: number, farbe: string, additiv: boolean) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: farbe, transparent: true, opacity: 0, depthWrite: false, ...(additiv ? { blending: THREE.AdditiveBlending } : {}) })); l.frustumCulled = false; szene.add(l); return { l, p: Array.from({ length: n }, () => new THREE.Vector3((z() - 0.5) * 40, z() * 26, (z() - 0.5) * 40)) }; };
  const regen = linien(700, '#b9cfdd', false);
  const wind = linien(46, '#ffffff', true);

  // --- Sammelsachen, Ringe, Wegweiser ---
  const sammel = sammelBauen(szene);
  const ringe = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(6.6, i ? 0.13 : 0.24, 10, 56), hell(i ? '#ffd9a0' : '#ffb648', i ? 0.8 : 1.9, i ? 0.4 : 1))); if (!i) { const h = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.7, 8, 56), hell('#ff9a2a', 0.4, 0.25)); g.add(h); } g.visible = false; szene.add(g); return g; });
  const saeule = (farbe: string) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(farbe) } }, vertexShader: 'varying vec2 q; varying vec3 n, v; void main(){ q = uv; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); v = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 q; varying vec3 n, v; uniform vec3 c; void main(){ float k = abs(dot(normalize(n.xz), normalize(v.xz))); gl_FragColor = vec4(c, pow(1. - q.y, 2.6) * k * k * k * .3 * smoothstep(3., 9., -v.z)); }' }); const s = new THREE.Group(); s.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 70, 20, 1, true).translate(0, 35, 0), m)); const r = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.09, 6, 40).rotateX(Math.PI / 2), hell(farbe, 1.5)); r.position.y = 0.15; s.add(r); s.visible = false; szene.add(s); return s; };
  const saeulen = Array.from({ length: 5 }, () => saeule('#ffb648'));
  const lockend = Array.from({ length: 4 }, () => saeule('#6fe8ff'));
  /** Zielscheibe einer Sprungprobe: drei Ringe, die Mitte zählt am meisten. */
  const scheibe = () => { const g = new THREE.Group(); SPRUNGRINGE.forEach((r, i) => { const m = hell(['#ffe08a', '#ff9a3c', '#ff5d4a'][i]!, 1.4, 0.95); const fl = hell(['#ffe08a', '#ff9a3c', '#ff5d4a'][i]!, 0.5, 0.35); g.add(new THREE.Mesh(new THREE.RingGeometry(r - 0.1, r, 48).rotateX(-Math.PI / 2), m)); g.add(new THREE.Mesh(new THREE.RingGeometry(i ? SPRUNGRINGE[i - 1]! : 0, r - 0.1, 48).rotateX(-Math.PI / 2), fl)); }); g.traverse((q) => { const n = q as THREE.Mesh; if (n.material) { (n.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide; } }); g.visible = false; szene.add(g); return g; };
  const scheiben = Array.from({ length: 3 }, scheibe);
  const tuerlichter = tuerlichterBauen(); szene.add(tuerlichter.gruppe);
  const absprung = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 36).rotateX(-Math.PI / 2), hell('#6fe8ff', 1.6)); absprung.visible = false; szene.add(absprung);
  /** Tore einer Trial-Sektion: ein Ring auf dem Hindernis und darüber ein Pfeil, der nach unten zeigt. Das nächste kräftig, das übernächste blass. */
  const tore = [0, 1].map((i) => { const g = new THREE.Group(); const m = hell(i ? '#6fe8ff' : '#ffb648', i ? 0.7 : 1.7, i ? 0.55 : 1); const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, i ? 0.9 : 0.98, 40).rotateX(-Math.PI / 2), m); m.side = THREE.DoubleSide; g.add(ring); const p = new THREE.Mesh(new THREE.ConeGeometry(i ? 0.16 : 0.26, i ? 0.3 : 0.46, 4).rotateX(Math.PI), m); p.name = 'pfeil'; g.add(p); if (!i) { const s = saeule('#ffb648'); s.scale.set(0.42, 0.5, 0.42); s.visible = true; s.children[1]!.visible = false; szene.remove(s); g.add(s); } g.visible = false; szene.add(g); return g; });
  // Die Bühne des Bauaufzugs, die nach oben fährt
  const korb = new THREE.Mesh((() => { const f = new Form(); f.kasten(0, -0.05, 0, 1.9, 0.09, 1.9, '#7d8489'); for (const s of [-1, 1]) for (const y of [0.55, 1.05]) f.rolle(0.022, 0.022, 1.85, '#e0b32d', [s * 0.92, y, 0], [Math.PI / 2, 0, 0], 6); for (const s of [-1, 1]) for (const q of [-0.9, 0.9]) f.rolle(0.022, 0.022, 1.05, '#e0b32d', [s * 0.92, 0.52, q], [0, 0, 0], 6); return f.fertig(); })(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 })); korb.castShadow = true; korb.visible = false; szene.add(korb);
  const mahnmal = szene.getObjectByName('mahnmal');
  const raufen = raufBauen(szene);
  const blaster = blasterBauen(szene);
  const verstecke = versteckBauen(szene);
  const freunde = freundeZeigen(szene, u);
  const katze = katzeBauen(); katze.visible = false; szene.add(katze);
  const drohne = drohneBauen(); drohne.visible = false; szene.add(drohne);
  // --- Was rollt ---
  // Gedreht statt mit `haut`: Deren Ringe fallen zusammen, wenn die Achse genau nach vorn zeigt. Fässer hatten deshalb nur Reifen und Deckel.
  const gedreht = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 26).rotateX(Math.PI / 2);
  const ROLLFORM = {
    fass: (() => { const f = new Form(); f.rein(gedreht([[0.36, -0.55], [0.4, -0.42], [0.43, -0.28], [0.445, -0.14], [0.45, 0], [0.445, 0.14], [0.43, 0.28], [0.4, 0.42], [0.36, 0.55]]), '#8a5a30', [0, 0, 0]); for (const s of [-0.42, -0.2, 0.2, 0.42]) f.rein(new THREE.TorusGeometry(0.44 - Math.abs(s) * 0.12, 0.018, 5, 26), '#4a4e52', [0, 0, s]); for (const s of [-1, 1]) f.rein(new THREE.CircleGeometry(0.35, 20), '#6b4322', [0, 0, s * 0.56], [0, s > 0 ? 0 : Math.PI, 0]); return f.fertig(); })(),
    zwiebel: (() => { const f = new Form(); f.rein(gedreht([[0.05, -0.4], [0.13, -0.37], [0.2, -0.33], [0.29, -0.25], [0.35, -0.14], [0.375, -0.02], [0.365, 0.09], [0.3, 0.2], [0.2, 0.28], [0.12, 0.35], [0.07, 0.43], [0.045, 0.53], [0.03, 0.62]]), '#c07a34', [0, 0, 0]); for (let i = 0; i < 7; i++) f.rein(new THREE.CylinderGeometry(0.006, 0.002, 0.14, 4), '#d8c79a', [Math.cos(i) * 0.03, Math.sin(i) * 0.03, -0.45], [Math.PI / 2 + Math.cos(i * 2) * 0.5, 0, Math.sin(i * 3) * 0.5]); return f.fertig(); })(),
  };
  const rollStoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.8 });
  rollStoff.customProgramCacheKey = () => 'leaprollt';
  rollStoff.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sorte; varying vec3 vR; flat varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position; vS = sorte;');
    // Fass: Dauben. Zwiebel: feine Längsstreifen der Schale.
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; flat varying float vS;').replace('#include <color_fragment>', `#include <color_fragment>
      if (vS < .5) { float a = atan(vR.y, vR.x) * 2.86; diffuseColor.rgb *= (.75 + .4 * fract(sin(floor(a) * 12.9) * 43758.)) * (.6 + .4 * smoothstep(0., .07, abs(fract(a) - .5) * 2. < .93 ? 1. : 0.)); }
      else { float a = atan(vR.y, vR.x); diffuseColor.rgb *= .78 + .3 * sin(a * 34. + sin(vR.z * 9.) * .6) + .15 * sin(a * 9.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .5, .22), smoothstep(.34, .6, vR.z)); }`);
  };
  const sorten = ['fass', 'zwiebel'] as const;
  const rollend = sorten.map((a, i) => { const g = ROLLFORM[a]; g.setAttribute('sorte', new THREE.Float32BufferAttribute(new Float32Array(g.attributes['position']!.count).fill(i), 1)); const n = new THREE.InstancedMesh(g, rollStoff, 24); n.frustumCulled = false; n.castShadow = n.receiveShadow = true; n.count = 0; szene.add(n); return n; });
  // --- Was man trägt ---
  const haltbar = (bau: (f: Form) => void) => { const f = new Form(); bau(f); const n = new THREE.Mesh(f.fertig(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); n.castShadow = true; n.visible = false; szene.add(n); return n; };
  const inHand = {
    wurst: haltbar((f) => { f.kugel(0.1, '#d9a45e', [0, 0, 0], [0.62, 0.52, 0.95], [0, 0, 0], 12).kugel(0.095, '#ecc78a', [0, 0.012, 0], [0.5, 0.42, 0.95], [0, 0, 0], 10).rein(new THREE.CapsuleGeometry(0.021, 0.25, 4, 9), '#8e4a22', [0, 0.036, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) f.kugel(0.009, '#e8b820', [Math.sin(i * 2) * 0.01, 0.06, -0.1 + i * 0.025], [1, 0.6, 1.4], [0, 0, 0], 6); }),
    eis: haltbar((f) => { f.rein(new THREE.ConeGeometry(0.036, 0.15, 12), '#d59a55', [0, 0, 0], [Math.PI, 0, 0]).kugel(0.046, '#7a3f8f', [0, 0.1, 0], [1, 0.95, 1], [0, 0, 0], 12).kugel(0.042, '#f6ead0', [0.012, 0.155, 0.004], [1, 0.95, 1], [0, 0, 0], 12).rein(new THREE.BoxGeometry(0.025, 0.07, 0.004), '#e8a24a', [-0.03, 0.18, 0], [0, 0, 0.4]); }),
    bild: haltbar((f) => { const g = '#c9973a'; f.kasten(0, 0, 0, 0.62, 0.46, 0.03, '#2456a8').kasten(0, 0.24, 0, 0.7, 0.05, 0.06, g).kasten(0, -0.24, 0, 0.7, 0.05, 0.06, g).kasten(-0.33, 0, 0, 0.05, 0.5, 0.06, g).kasten(0.33, 0, 0, 0.05, 0.5, 0.06, g); for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; f.kugel(0.036, '#17357a', [0.05 + Math.cos(a) * 0.082, 0.06 + Math.sin(a) * 0.082, s * 0.017], [1, 1, 0.2], [0, 0, 0], 8); } f.kugel(0.085, '#5b9bf0', [0.05, 0.06, s * 0.021], [1, 1, 0.16], [0, 0, 0], 14).kugel(0.1, '#5b9bf0', [-0.09, -0.08, s * 0.017], [1.5, 0.75, 0.12], [0, 0, 0], 14); for (const x of [0.025, 0.08]) f.kugel(0.011, '#ffffff', [x, 0.078, s * 0.036], [1, 1.2, 0.4], [0, 0, 0], 8); f.rein(new THREE.TorusGeometry(0.028, 0.006, 5, 12, Math.PI), '#17357a', [0.052, 0.045, s * 0.035], [0, 0, Math.PI]); } }),
    pokal: haltbar((f) => { const g = '#e2ac34'; f.kasten(0, -0.16, 0, 0.15, 0.09, 0.15, '#3a2a20').kasten(0, -0.16, 0.077, 0.1, 0.045, 0.004, '#f2d98a').rolle(0.055, 0.03, 0.03, g, [0, -0.1, 0], [0, 0, 0], 18).rolle(0.018, 0.018, 0.09, g, [0, -0.05, 0], [0, 0, 0], 10).rein(new THREE.LatheGeometry([[0.02, 0], [0.075, 0.03], [0.105, 0.09], [0.115, 0.18], [0.122, 0.2], [0.106, 0.19], [0.095, 0.09], [0.01, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 24), g, [0, -0.01, 0]); for (const s of [-1, 1]) f.rein(new THREE.TorusGeometry(0.055, 0.011, 7, 16, Math.PI * 1.25), g, [s * 0.115, 0.095, 0], [0, 0, s > 0 ? -1.95 : 1.2]); f.kugel(0.045, '#f4efe4', [0, 0.17, 0], [1, 1, 1], [0, 0, 0], 14); }),
    // Der Klöppel der Rathausglocke: ein Stück Eisen, so schwer, dass man beide Hände braucht.
    kloeppel: haltbar((f) => { const g = '#5b5f63'; f.rolle(0.022, 0.03, 0.52, g, [0.02, 0, 0], [0, 0, Math.PI / 2], 12).kugel(0.085, '#6d7276', [0.31, 0, 0], [1.1, 1, 1], [0, 0, 0], 18).rolle(0.03, 0.022, 0.12, g, [0.43, 0, 0], [0, 0, Math.PI / 2], 10).rein(new THREE.TorusGeometry(0.045, 0.014, 8, 18), '#8b6a3a', [-0.28, 0, 0]); }),
    // Die Mappe mit Goethes Gedicht: rotes Leder, eine Schleife, und ein Blatt schaut heraus.
    feder: haltbar((f) => { federForm(f); }),
    mappe: haltbar((f) => { f.kasten(0.02, 0.035, 0, 0.36, 0.27, 0.012, '#f1e6c8').kasten(0, 0, 0.012, 0.38, 0.28, 0.012, '#7c2a26').kasten(0, 0, -0.012, 0.38, 0.28, 0.012, '#7c2a26').kasten(0, 0, 0, 0.03, 0.286, 0.04, '#d9b45a'); for (const s of [-1, 1]) f.kugel(0.026, '#d9b45a', [s * 0.03, 0.02, 0.022], [1.2, 0.7, 0.4], [0, 0, s * 0.5], 10); }),
    // Juno aus Goethes Wohnhaus: ein Kopf aus Gips, größer als ein echter.
    kopf: haltbar((f) => { const g = '#aaa496'; f.kugel(0.17, g, [0, 0.02, 0], [0.86, 1.12, 0.95], [0, 0, 0], 22).rolle(0.075, 0.1, 0.16, g, [0, -0.2, -0.02], [0.1, 0, 0], 16).rolle(0.13, 0.14, 0.03, '#8f897b', [0, -0.285, -0.01], [0, 0, 0], 20).rein(new THREE.ConeGeometry(0.02, 0.085, 6), g, [0, 0.015, 0.163], [-0.22, 0, 0], [1, 1, 0.8]).rein(new THREE.TorusGeometry(0.15, 0.022, 7, 26, Math.PI), '#9c9687', [0, 0.075, 0.03], [-0.5, 0, 0], [1, 1, 1]); for (const s of [-1, 1]) { f.kugel(0.021, '#c4beb0', [s * 0.054, 0.045, 0.137], [1.3, 0.75, 0.5], [0, 0, 0], 10).kasten(s * 0.056, 0.078, 0.142, 0.062, 0.01, 0.02, '#8a8476', 0); for (let i = 0; i < 7; i++) f.kugel(0.042, i % 2 ? g : '#99937f', [s * (0.05 + i * 0.016), 0.17 - i * 0.045, 0.075 - i * 0.024], [1, 0.8, 1], [0, 0, 0], 10); } f.kugel(0.03, '#9c9687', [0, -0.062, 0.138], [1.25, 0.5, 0.6], [0, 0, 0], 10).kugel(0.07, g, [0, 0.07, -0.17], [1, 0.9, 0.8], [0, 0, 0], 12); }),
    paket: haltbar((f) => { f.kasten(0, 0, 0, 0.36, 0.26, 0.28, '#b98a56').kasten(0, 0, 0, 0.365, 0.265, 0.05, '#e6d3a8').kasten(0, 0, 0, 0.05, 0.268, 0.285, '#c8452e').kugel(0.035, '#c8452e', [0, 0.15, 0], [1.6, 0.8, 1], [0, 0, 0], 8); }),
  };

  // Die Kiste voller geklauter Fahrradklingeln, der Deckel halb offen.
  const klingelkiste = haltbar((f) => {
    const [h1, h2] = ['#9a6b3e', '#6f4a2a'];
    f.kasten(0, 0.27, 0, 1.1, 0.5, 0.7, h1); for (const s of [-1, 1]) f.kasten(s * 0.5, 0.27, 0, 0.09, 0.56, 0.76, h2);
    f.rein(new THREE.BoxGeometry(1.12, 0.06, 0.74), h1, [0, 0.72, -0.3], [-0.95, 0, 0]);
    for (let i = 0; i < 26; i++) { const [x, z] = [((i * 0.618) % 1) * 0.86 - 0.43, ((i * 0.381 + 0.13) % 1) * 0.5 - 0.25]; const y = 0.53 + ((i * 7) % 5) * 0.02; f.rein(new THREE.SphereGeometry(0.075, 12, 7, 0, 6.3, 0, 1.5), ['#d8dde0', '#e0b040', '#c8452e', '#3f86b8'][i % 4]!, [x, y, z], [Math.sin(i * 3) * 0.7, 0, Math.cos(i * 5) * 0.7]).kugel(0.014, '#4a4f55', [x, y + 0.078, z], [1, 1, 1], [0, 0, 0], 6); }
  });

  // --- Luft: Rauch, Dampf, fallendes Laub, Brunnen ---
  const dampf = dampfBauen(szene, stadt.rauch);
  const laubfall = laubfallBauen(szene);
  const schneefall = schneefallBauen(szene);
  fontaenenBauen(szene, u);
  // Tauben sitzen in Schwärmen auf den Plätzen und fliegen auf, sobald jemand hineinrennt.
  // Körper, Kopf, Schwanz und zwei Flügel, die im Sitzen anliegen.
  const vogelGeo = (() => { const f = new Form(); f.haut([[0, 0.1, -0.62], [0, 0.14, -0.3], [0, 0.2, 0], [0, 0.34, 0.26], [0, 0.52, 0.36], [0, 0.56, 0.46]], [[0.1, 0.02, 0.02], [0.13, 0.07, 0.07], [0.2, 0.17, 0.17], [0.14, 0.13, 0.13], [0.085, 0.09, 0.09], [0.02, 0.02, 0.02]], '#7f8a96', 8).rein(new THREE.ConeGeometry(0.03, 0.12, 5).rotateX(Math.PI / 2), '#c9a27a', [0, 0.54, 0.5]); f.marke = 1; for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * 0.17, 0.24, 0.24, s * 0.17, 0.2, -0.36, s * 0.75, 0.24, 0.16, s * 0.17, 0.2, -0.36, s * 0.8, 0.22, -0.3, s * 0.75, 0.24, 0.16, s * 0.75, 0.24, 0.16, s * 0.8, 0.22, -0.3, s * 1.4, 0.24, -0.12], 3)); g.computeVertexNormals(); f.rein(g, '#a9b2ba'); } return f.fertig(); })();
  const falten = new THREE.InstancedBufferAttribute(new Float32Array(114), 1); vogelGeo.setAttribute('falten', falten);
  const vogelStoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const vUhr = { value: 0 };
  vogelStoff.onBeforeCompile = (s) => { s.uniforms['vUhr'] = vUhr; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float vUhr; attribute float marke, falten;').replace('#include <begin_vertex>', `#include <begin_vertex>
    if (marke > .5) { float a = abs(position.x) - .17; float s = sign(position.x); vec3 zu = vec3(s * (.2 - a * .06), position.y - a * .08, position.z * .8 - a * .34); vec3 auf = position + vec3(0., a * sin(vUhr * 9. + float(gl_InstanceID)) * .7, 0.); transformed = mix(auf, zu, falten); }`); };
  const SCHWAERME: readonly (readonly [number, number])[] = [[6, -4], [-262, 14], [-28, 184], [-64, -146], [84, 52], [-130, 70], [-262, -14], [-40, 196], [20, 40], [90, -86]];
  const JE = 9;
  const voegel = new THREE.InstancedMesh(vogelGeo, vogelStoff, SCHWAERME.length * JE + 24); voegel.frustumCulled = false; voegel.castShadow = true; szene.add(voegel);
  const flug = SCHWAERME.map(() => 99);

  // --- Fundstücke in den Häusern: ein aufgeschlagenes, leuchtendes Buch ---
  const offene = (raum: string, weg: ReadonlySet<string>) => SCHAETZE.filter((q) => q.raum === raum && !weg.has(q.id));
  const funde = Array.from({ length: 6 }, () => { const g = new THREE.Group(); const f = new Form(); for (const s of [-1, 1]) f.rein(new THREE.BoxGeometry(0.2, 0.03, 0.28), '#fff3cf', [s * 0.098, 0.02, 0], [0, 0, s * 0.28]).rein(new THREE.BoxGeometry(0.22, 0.015, 0.31), '#b5722a', [s * 0.102, -0.005, 0], [0, 0, s * 0.28]); g.add(new THREE.Mesh(f.fertig(), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.35, 1) }))); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.012, 6, 40).rotateX(Math.PI / 2), hell('#ffc45a', 1.9)); g.add(ring); g.rotation.order = 'YXZ'; g.children[0]!.rotation.x = 0.75; g.visible = false; szene.add(g); return g; });
  let stufe = 3;
  const nach = nachbearbeitungBauen(renderer, szene, kamera, (s) => { stufe = s; const an = s >= 2; if (sonne.castShadow !== an) sonne.castShadow = an; }, o.ruhig, '__leapQualitaet', { staerke: 0.4, schwelle: 1.05, vignette: 0.34, hoechstens: o.hoechstens ?? 3, fluessig: true, nachSzene: () => new TiefenPass(kamera, strahlen) });

  const [k0, k1, blick] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const zielpunkt = new THREE.Vector3();
  const gegenueber = new THREE.Vector3();
  let gespraech = 0;
  let abstand = 6;
  let roll = 0;
  let ruettel = 0;
  /** Federn der Kamera: `weite` reißt das Bild beim Absprung kurz auf, `senk` geht bei der Landung in die Knie. */
  let [weite, senk, senkV] = [0, 0, 0];
  let freude = 0;
  /** Wie nah die Kamera in der Umkleide am Gesicht ist, 0 bis 1. */
  let nahe = 0;
  let erst = true;
  const obj = new THREE.Object3D();
  const [achse, dq] = [new THREE.Vector3(), new THREE.Quaternion()];

  function zeichnen(b: Bild) {
    const { held: h, dt } = b;
    const v3 = tempo(h);
    // Flo lacht, wenn etwas gelingt, in der Umkleide und zwischendurch im Gespräch.
    freude = Math.max(0, freude - dt);
    const zusatz = { ...b.zusatz, flach: b.klassisch, redet: b.spricht === 'Flo', lacht: b.menue ? b.uhr % 9 > 3 : b.partner ? b.uhr % 7 < 2.8 : freude > 0 };
    stadt.jahreszeit(b.winter);
    const drin = b.menue ? null : raumBei(h.x, h.z);
    const { nacht } = licht.stellen({ ...b, innen: !!drin || drinWar, ruhe: b.menue || (!!drin || (b.spricht !== null && b.partner !== null)) });
    laterne.intensity = nacht * 14;
    if (drin && !innen) { innen = innenBauen(renderer); szene.add(innen.gruppe); }
    innen?.zeigen(drin, Math.max(0, Math.min(1, 1.12 - nacht)) * (1 - b.regen * 0.25), o.ruhig ? 0 : b.uhr);
    if (!!drin !== drinWar) { drinWar = !!drin; if (drin) { gesehen = draussen.map((q) => q.visible); for (const q of draussen) q.visible = false; } else draussen.forEach((q, i) => { q.visible = gesehen[i]!; }); kuppel.visible = !drin; kamera.far = drin ? 90 : 3700; kamera.near = drin ? 0.12 : 0.3; erst = true; }
    const faktor = Math.min(1, v3 / 45);

    if (h.rad && !rad) aufstellen(radwahl);
    if (rad) rad.wurzel.visible = !!h.rad;
    const sitz = h.rad && rad ? rad.stellen(h, zusatz.trick, dt) : null;
    // Beim Abrollen liegt das Rad daneben, und Flo macht seine Rolle allein.
    if (sitz && h.rad!.liegt <= 0) held.stellen(h, { ...zusatz, trick: null, sitz }, dt, b.uhr);
    else if (sitz) { const q = Math.min(1, (1.2 - h.rad!.liegt) * 2.2); held.stellen({ ...h, x: h.x + Math.sin(h.blick) * 0.7 + Math.cos(h.blick) * q * 0.9, z: h.z - Math.cos(h.blick) * 0.7 + Math.sin(h.blick) * q * 0.9, modus: 'boden', dauer: 9 }, { ...zusatz, trick: null, salto: 0, rolle: Math.max(0, 1 - (1.2 - h.rad!.liegt) / 0.55) }, dt, b.uhr); }
    else held.stellen(h, zweihaendig(b.hand) ? { ...zusatz, traegt: true, ruhig: o.ruhig } : { ...zusatz, ruhig: o.ruhig }, dt, b.uhr);
    // --- Kamera ---
    const st0 = b.lauf?.a.stufen[b.lauf.stufe];
    zielpunkt.set(h.x, h.y + 1.5, h.z);
    gespraech += ((b.partner ? 1 : 0) - gespraech) * (erst ? 1 : 1 - Math.exp(-3.5 * dt));
    if (b.partner) gegenueber.set((h.x + b.partner.x) / 2, (h.y + b.partner.y) / 2 + 1.38, (h.z + b.partner.z) / 2);
    if (gespraech > 0.002) zielpunkt.lerp(gegenueber, gespraech); else gespraech = 0;
    const zuZweit = Math.max(3.2, (Math.hypot(gegenueber.x - h.x, gegenueber.z - h.z) * 1.2 + (h.rad ? 2.9 : 1.1)) / (0.93 * kamera.aspect));
    const cn = Math.cos(b.nick);
    k1.set(-Math.cos(b.gier) * cn, -Math.sin(b.nick), -Math.sin(b.gier) * cn);
    nahe += ((b.umkleide?.kopf ? 1 : 0) - nahe) * (erst ? 1 : 1 - Math.exp(-6 * dt));
    const wunsch = (globalThis as { __leapNah?: number }).__leapNah ?? (b.umkleide ? (h.rad ? 2.1 : 1.9) / (Math.min(b.umkleide.oben, kamera.aspect * b.umkleide.links * (h.rad ? 1.02 : 1.7)) * 0.8 * 2 * Math.tan(0.4538)) * (1 - 0.72 * nahe) : b.menue ? 5.2 : drin ? (h.modus === 'boden' ? 3.5 : 4.3) + faktor * 2 : h.rad ? 6 + faktor * 6 + (h.modus === 'luft' ? 0.5 : 0) + (st0?.art === 'sektion' ? 0.7 : 0) : st0?.art === 'fussball' ? 10.5 : h.modus === 'boden' ? 5.4 + faktor * 2 : h.modus === 'wand' ? 8 : 6.6 + faktor * 5);
    const soll = wunsch + (zuZweit - wunsch) * gespraech;
    const s = strahl(zielpunkt.x, zielpunkt.y, zielpunkt.z, k1.x, k1.y, k1.z, soll + 0.6);
    let frei = s ? Math.max(1.1, s.weit - 0.55) : soll;
    if (!drin) { const w = wagenStrahl(zielpunkt, k1.x, k1.y, k1.z, soll + 0.4, b.wagen); if (w < soll + 0.4) frei = Math.min(frei, Math.max(1.1, w - 0.3)); }
    if (k1.y < 0) { const gr = bodenHoehe(h.x, h.z, h.y + 1); frei = Math.min(frei, Math.max(1.2, (zielpunkt.y - gr - 0.35) / -k1.y)); }
    // Heran geht sie sofort, zurück lässt sie sich Zeit: So zuckt sie nie durch eine Wand.
    abstand = frei < abstand ? frei : abstand + (frei - abstand) * (1 - Math.exp(-3.2 * dt));
    kamera.position.copy(zielpunkt).addScaledVector(k1, abstand);
    if (kamera.position.y < bodenHoehe(kamera.position.x, kamera.position.z, kamera.position.y + 1) + 0.3) kamera.position.y = bodenHoehe(kamera.position.x, kamera.position.z, kamera.position.y + 1) + 0.3;
    // Etwas über den Kopf hinaus schauen: Die Figur steht im unteren Drittel, der Weg liegt frei.
    blick.copy(zielpunkt).addScaledVector(k1, -8); blick.y += b.menue ? 0.1 : h.modus === 'wand' ? -0.9 : 0.75 * (1 - gespraech);
    if (b.umkleide) { blick.y = h.y + 0.98 + nahe * 0.24; kamera.position.y = h.y + 1.12 + nahe * 0.17; } else if (b.menue) { k0.set(-Math.sin(b.gier), 0, Math.cos(b.gier)); blick.addScaledVector(k0, kamera.aspect > 1 ? -2.2 : 0); blick.y += kamera.aspect > 1 ? 0 : -1.1; }
    weite *= Math.exp(-3.4 * dt); senkV += (-senk * 170 - senkV * 15) * dt; senk += senkV * dt;
    if (!o.ruhig && !b.menue) kamera.position.y += Math.max(-0.42, senk);
    ruettel = Math.max(0, ruettel - dt * 3);
    if (ruettel > 0 && !o.ruhig) { kamera.position.y += Math.sin(b.uhr * 61) * ruettel * 0.12; kamera.position.x += Math.cos(b.uhr * 53) * ruettel * 0.08; }
    // Im Wasser bleibt sie über dem Spiegel, bis er wirklich taucht. Dann geht sie mit hinunter und nie durch die Beckenwand.
    const wspiegel = h.modus === 'schwimmt' || h.modus === 'boot' ? spiegel(h.x, h.z) : null;
    if (wspiegel !== null) {
      const tief = h.modus === 'schwimmt' ? wspiegel - TREIBT - h.y : 0;
      if (tief < 0.75) kamera.position.y = Math.max(kamera.position.y, wspiegel + 0.45);
      else { kamera.position.y = Math.min(kamera.position.y, wspiegel - 0.3); for (let n = 0; n < 12 && abstand > 1.2 && (spiegel(kamera.position.x, kamera.position.z) === null || grund(kamera.position.x, kamera.position.z) > kamera.position.y - 0.3); n++) { abstand -= 0.35; const y = kamera.position.y; kamera.position.copy(zielpunkt).addScaledVector(k1, abstand); kamera.position.y = Math.min(y + 0.1, wspiegel - 0.3); } blick.y = Math.min(blick.y, h.y + 1.1); }
    }
    kamera.up.set(0, 1, 0);
    kamera.lookAt(blick);
    const quer = h.modus === 'wand' && h.wand && !o.ruhig && Math.hypot(h.vx, h.vz) > Math.abs(h.vy) ? Math.sign(-h.wand.nx * -Math.sin(b.gier) - h.wand.nz * Math.cos(b.gier)) * -0.14 : 0;
    roll += (quer - roll) * (1 - Math.exp(-3 * dt));
    kamera.rotateZ(roll);
    const hoch = b.umkleide ? 52 : (kamera.aspect < 0.8 ? (drin ? 76 : 68) : drin ? 66 : 58) * (1 - gespraech) + 50 * gespraech;
    const fov = hoch + (o.ruhig ? 0 : faktor * faktor * 18 + weite);
    kamera.fov += (fov - kamera.fov) * (erst ? 1 : 1 - Math.exp(-4 * dt));
    // Der freie Teil des Bildes liegt nicht in der Mitte: Der Ausschnitt rückt, die Kamera bleibt gerade stehen.
    if (b.umkleide) kamera.setViewOffset(kamera.aspect, 1, (kamera.aspect * (1 - b.umkleide.links)) / 2, (1 - b.umkleide.oben) / 2 - 0.02, kamera.aspect, 1); else if (gespraech) kamera.setViewOffset(kamera.aspect, 1, 0, 0.17 * gespraech, kamera.aspect, 1); else if (kamera.view?.enabled) kamera.clearViewOffset();
    kamera.updateProjectionMatrix();
    if (b.fest) { kamera.position.set(b.fest.von.x, b.fest.von.y, b.fest.von.z); blick.set(b.fest.nach.x, b.fest.nach.y, b.fest.nach.z); kamera.lookAt(blick); kamera.fov = b.fest.fov; if (kamera.view?.enabled) kamera.clearViewOffset(); kamera.updateProjectionMatrix(); erst = true; }
    held.wurzel.visible = abstand > 0.9 && !b.fest && !b.lauf?.versteck?.tarnung;
    freunde.stellen(b.freunde, kamera.position, h, b.uhr, dt, o.ruhig, b.klassisch);
    held.fein(abstand < 3.4 || !!b.umkleide || gespraech > 0.3);
    u.uHeld.value.set(h.x, h.y + 1.1, h.z);

    // --- Licht folgt dem Helden ---
    if (drin) licht.drinnen(h, nacht); else licht.folgen(h.x + Math.cos(b.gier) * 22, h.z + Math.sin(b.gier) * 22);
    const boden = bodenHoehe(h.x, h.z, h.y + 0.5);
    const ab = h.y - boden;
    fleck.visible = ab < 40 && h.modus !== 'schwimmt' && h.modus !== 'boot' && h.modus !== 'wand' && boden > -2;
    fleck.position.set(h.x, boden + 0.05, h.z); fleck.scale.setScalar(1 + ab * 0.05); fleck.material.uniforms['k']!.value = 0.85 * Math.max(0.12, 1 - ab / 40);
    // In der Umkleide und im Gespräch wird dasselbe Licht zum Fotolicht: weich von vorn, seitlich über der Kamera.
    const foto = b.umkleide ? 1 : gespraech * 0.7;
    if (drin) laterne.intensity = 0.5 + nacht * 2;
    laterne.intensity += (7 - laterne.intensity) * foto; laterne.color.setRGB(1, (drin ? 0.86 : 0.67) + (drin ? 0.05 : 0.24) * foto, (drin ? 0.7 : 0.35) + (drin ? 0.1 : 0.45) * foto);
    laterne.position.set(h.x - Math.cos(b.gier + foto * 0.55) * (1.6 + foto * 0.7), h.y + 2.6 - foto * 0.6, h.z - Math.sin(b.gier + foto * 0.55) * (1.6 + foto * 0.7));

    // Am Stand hängt eine Lampe unter dem Dach: Die Kunden sollen freundlich aussehen, auch abends.
    // Der Scheinwerfer nimmt die Lampe, die nachts ohnehin bei Flo ist: Jede weitere hieße, alle Werkstoffe neu zu übersetzen.
    if (h.rad && !drin && !b.umkleide && radwahl.teile.extra === 'lampe') { laterne.intensity *= 2.1; laterne.color.setRGB(1, 0.9, 0.7); laterne.position.set(h.x + Math.cos(h.blick) * 5.2, h.y + 2.1, h.z + Math.sin(h.blick) * 5.2); }
    if (b.fest) { const f = b.fest; laterne.intensity = 9 + nacht * 5; laterne.color.setRGB(1, 0.9, 0.76); laterne.position.set(f.von.x + (f.nach.x - f.von.x) * 1.1, f.von.y + 0.75, f.von.z + (f.nach.z - f.von.z) * 1.1); fleck.visible = false; }

    // --- Landering, Spur, Rolle ---
    lande.visible = !!b.lande;
    { const f = !!b.lande?.fuss; kreuz.visible = f; for (const q of pfeile) q.visible = !f; landeStoff.color.set(f ? '#ff4a35' : '#ffc45a').multiplyScalar(1.5); }
    if (b.lande) { lande.position.set(b.lande.x, b.lande.y + (b.lande.wand ? 0 : 0.06), b.lande.z); if (b.lande.wand) lande.lookAt(kamera.position); else lande.rotation.set(-Math.PI / 2, 0, b.uhr * 0.9); lande.scale.setScalar(Math.max(h.rad ? 0.72 : 1, kamera.position.distanceTo(lande.position) * 0.045)); }
    const zug = h.rad ? 0 : Math.max(0, Math.min(1, (v3 - 12) / 12)) * (h.modus === 'boden' ? 0.2 : 1);
    { const [l, rr] = held.fuesse(new THREE.Vector3(), new THREE.Vector3()); [l, rr].forEach((ort, i) => { const q = spur[i]!; const w = q.o.pop()!; w.set(ort.x, ort.y, ort.z, zug); if (Math.hypot(q.o[0]!.x - w.x, q.o[0]!.y - w.y, q.o[0]!.z - w.z) > 9) q.o.forEach((a) => a.set(ort.x, ort.y, ort.z, 0)); q.o.unshift(w); q.o.forEach((a, k) => { const n = q.o[Math.min(SP - 1, k + 1)]!; const f0 = (1 - k / SP) ** 1.6; const d = 0.05 * f0; blick.set(a.x - n.x, a.y - n.y, a.z - n.z).cross(new THREE.Vector3(a.x - kamera.position.x, a.y - kamera.position.y, a.z - kamera.position.z)).normalize().multiplyScalar(d); q.p.set([a.x - blick.x, a.y - blick.y, a.z - blick.z, a.x + blick.x, a.y + blick.y, a.z + blick.z], k * 6); const c = a.w * f0 * 0.9; q.c.set([spurFarbe.r * c, spurFarbe.g * c, spurFarbe.b * c, spurFarbe.r * c, spurFarbe.g * c, spurFarbe.b * c], k * 6); }); q.g.attributes['position']!.needsUpdate = q.g.attributes['color']!.needsUpdate = true; }); }
    rolle.visible = !!h.seil;
    if (h.seil) { const s2 = SEILE[h.seil.nr]!; const p = seilPunkt(s2, Math.min(1, h.seil.t)); rolle.position.set(p.x, p.y + 0.08, p.z); rolle.rotation.y = Math.PI / 2 - h.blick; }

    // --- Teilchen ---
    tp.forEach((t, i) => { t.alter += dt; const w = 1 - t.alter / t.dauer; if (w > 0) { t.vy -= t.g * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; obj.position.set(t.x, t.y, t.z); obj.rotation.set(t.alter * 7, i, t.alter * 5); obj.scale.setScalar(t.s * Math.min(1, w * 2) * Math.max(0, Math.min(1, (obj.position.distanceTo(kamera.position) - 1.2) / 3))); } else obj.scale.setScalar(0); obj.updateMatrix(); teil.setMatrixAt(i, obj.matrix); });
    teil.instanceMatrix.needsUpdate = true;
    obj.rotation.set(0, 0, 0);

    // --- Regen und Wind ---
    const striche2 = (q: typeof regen, vx: number, vy: number, vz: number, lang: number, durch: number, r: number, hoehe: number) => {
      const m = q.l.material as THREE.LineBasicMaterial;
      m.opacity = durch; q.l.visible = durch > 0.01;
      if (!q.l.visible) return;
      const p = q.l.geometry.attributes['position']!;
      q.p.forEach((t, i) => { t.x += vx * dt; t.y += vy * dt; t.z += vz * dt; const um = (a: number, c: number, w: number) => ((((a - c + w / 2) % w) + w) % w) + c - w / 2; t.set(um(t.x, kamera.position.x, r), um(t.y, kamera.position.y, hoehe), um(t.z, kamera.position.z, r)); p.setXYZ(i * 2, t.x, t.y, t.z); p.setXYZ(i * 2 + 1, t.x + vx * lang, t.y + vy * lang, t.z + vz * lang); });
      p.needsUpdate = true;
    };
    striche2(regen, 3, -26, 1, 0.03, drin || o.ruhig || b.winter ? 0 : b.regen * 0.42, 40, 26);
    striche2(wind, 0, 0, 0, 0, 0, 34, 24);
    if (!o.ruhig && v3 > (h.rad ? 9 : 20) && !b.menue) { const w = h.rad ? Math.min(1, (v3 - 9) / 14) : Math.min(1, (v3 - 20) / 30); const m = wind.l.material as THREE.LineBasicMaterial; wind.l.visible = true; m.opacity = w * 0.32; const p = wind.l.geometry.attributes['position']!; wind.p.forEach((t, i) => { const um = (a: number, c: number, r: number) => ((((a - c + r / 2) % r) + r) % r) + c - r / 2; t.set(um(t.x, kamera.position.x, 34), um(t.y, kamera.position.y, 24), um(t.z, kamera.position.z, 34)); const nah = Math.hypot(t.x - kamera.position.x, t.y - kamera.position.y, t.z - kamera.position.z) < 4 ? 0 : 0.055; p.setXYZ(i * 2, t.x, t.y, t.z); p.setXYZ(i * 2 + 1, t.x - h.vx * nah, t.y - h.vy * nah, t.z - h.vz * nah); }); p.needsUpdate = true; }

    wirkung.stellen(kamera.position, bodenHoehe, !!drin, stufe, dt);
    // Schnell auf dem Rad: Hinter dem Hinterrad fliegen Körner, beim Bremsen auf Pflaster Funken.
    if (h.rad && h.modus === 'boden' && !o.ruhig && !drin && (korn += dt) > 0.07) {
      const v4 = Math.hypot(h.vx, h.vz); korn = 0; const [hx, hz] = [h.x - Math.cos(h.blick) * 0.52, h.z - Math.sin(h.blick) * 0.52];
      if (vorher - v4 > 0.9 && v4 > 5) streuen(hx, h.y + 0.04, hz, 5, '#ffb648', { v: 2.6, hoch: 1.6, s: 0.03, hell: 3, dauer: 0.35, g: 9 });
      else if (v4 > 8) streuen(hx, h.y + 0.04, hz, 1, '#a9a196', { v: 1, hoch: 1.8, s: 0.04, g: 7, dauer: 0.5 });
      vorher = v4;
    }

    // --- Dinge der Welt ---
    if (!drin) stadt.stellen(kamera.position, h, stufe);
    kamera.getWorldDirection(k0);
    const st = b.lauf?.a.stufen[b.lauf.stufe] ?? null;
    const auftritte: Auftritt[] = auftritteVon(b.lauf, b.naechster, b.uhr, b.menue || b.held.rad ? null : b.held).map((a) => ({ ...a }));
    const kampf = b.lauf?.kampf ?? wartend(b.lauf) ?? (b.bande ? { ...kampfAnfang(), leute: b.bande.leute } : null);
    if (b.bande && kampf?.leute !== b.bande.leute) for (const g of b.bande.leute) if (g.art !== 'hund') auftritte.push(ganoveStellen(g, b.uhr));
    for (const g of kampf?.leute ?? []) if (g.art !== 'hund') auftritte.push(ganoveStellen(g, b.uhr));
    for (const q of kampf?.helfer ?? []) auftritte.push(helferStellen(q, b.uhr));
    blaster.bande(b.lauf?.kampf?.leute ?? wartend(b.lauf)?.leute ?? b.bande?.leute ?? [], !!b.blaster);
    blaster.fliegen(b.lauf?.kampf ?? null, b.blaster?.tinte ?? 'orange');
    { const f = b.lauf?.kampf?.feuer; const da = !!b.blaster && !!zusatz.rauf?.blaster && !(b.lauf!.kampf!.schlag > 0) && held.wurzel.visible && h.modus !== 'wand' && h.modus !== 'kante'; const [l, r] = held.haende(k0, k1); blaster.halten(b.blaster?.id ?? 'klecks', b.blaster?.tinte ?? 'orange', da, l, r, h.blick, zusatz.rauf?.blaster === 'zielt', f ? Math.exp(-f.seit * 16) : 0, f?.schuesse ?? 0); kamera.getWorldDirection(k0); }
    blaster.drohne(!!b.blaster?.drohne && !b.menue && !b.umkleide && !b.fest && !b.partner && ['boden', 'luft', 'ueber', 'wand', 'kante', 'seil', 'stange'].includes(h.modus), h, b.uhr, dt, o.ruhig);
    for (const q of b.liegen) auftritte.push(ganoveStellen({ ...q.g, uhr: 99, vx: 0, vz: 0 }, b.uhr));
    if (b.fest) auftritte.push(...b.fest.leute);
    { const kick = st?.art === 'fussball' ? b.lauf!.kick ?? null : null; if (kick) auftritte.push(...mannschaft(kick, b.uhr)); fussball.stellen(kick, h, b.schuss, b.uhr); }
    auftritte.push(...verstecke.stellen((st?.art === 'versteck' && b.lauf!.versteck) || null, st?.art === 'versteck' ? st.spiel : null, h, b.uhr));
    raufen.stellen(kampf, b.uhr, o.ruhig, b.liegen);
    raufen.kraft(kampf, h, b.uhr, o.ruhig);
    const kiste = [0, 1, 2].map((i) => b.lauf?.a.stufen[b.lauf.stufe - i]).find((q) => q?.art === 'schleichen'); klingelkiste.visible = !!kiste; if (kiste?.art === 'schleichen') { klingelkiste.position.set(kiste.ort.x, kiste.ort.y, kiste.ort.z); }
    raufen.lauschen(st?.art === 'schleichen' ? st.lauscher : [], b.lauf?.d ?? 0);
    raufen.inDieHand(b.waffe, held.rechteHand, !!zusatz.rauf && held.wurzel.visible);
    const statisten = (globalThis as { __leapKamera?: { leute?: Auftritt[] } }).__leapKamera?.leute; if (statisten) auftritte.push(...statisten);
    katze.visible = false;
    if (st?.art === 'retten') st.von.forEach((q, i) => {
      if (b.lauf!.erledigt.includes(i)) return;
      const dran = b.lauf!.traegt === i;
      const [c, s2] = [Math.cos(h.blick), Math.sin(h.blick)];
      if (b.lauf!.a.titel.startsWith('Katze')) { katze.visible = true; if (dran) { katze.position.set(h.x + s2 * 0.2, h.y + 1.42 * held.wurzel.scale.y, h.z - c * 0.2); katze.rotation.y = Math.PI / 2 - h.blick; } else { katze.position.set(q.x, q.y, q.z); katze.rotation.y = Math.atan2(h.x - q.x, h.z - q.z); } }
      else auftritte.push(dran ? { id: 'Dachdecker', nr: i, redet: false, ablauf: 'huckepack', blick: h.blick, ort: { x: h.x - c * 0.26, y: h.y + 0.02, z: h.z - s2 * 0.26 } } : { id: 'Dachdecker', nr: i, redet: false, ablauf: 'winkt', ort: q });
    });
    const voll = (b.regen > 0.5 ? 0.55 : nacht > 0.8 ? 0.65 : 1) * [0.4, 0.6, 0.85, 1][stufe]!;
    leben.stellen(h, kamera.position, k0, b.wagen, b.uhr, dt, voll, auftritte, b.fest ? [b.fest.nach, ...b.fest.leute.map((q) => q.ort)] : b.partner ? [h, b.partner] : b.umkleide ? [h] : [], b.spricht);
    sammel.stellen({ blaetter: BLAETTER, seiten: (globalThis as { __leapKamera?: object }).__leapKamera ? [] : SEITEN, taler: TALER, kappen: h.rad ? KAPPEN : [] }, h, kamera.position, b.uhr, b.gefunden, b.talerWeg, b.menue);
    rollend.forEach((n, i) => { let k = 0; n.visible = !b.fest; for (const q of b.koerper) if (q.art === sorten[i] && k < 24 && Math.abs(q.x - h.x) < 130 && Math.abs(q.z - h.z) < 130) { obj.position.set(q.x, q.y, q.z); obj.quaternion.setFromAxisAngle(achse.set(0, 1, 0), Math.atan2(q.rz, -q.rx)); const l = Math.hypot(q.rx, q.rz); if (l > 0.01) obj.quaternion.premultiply(dq.setFromAxisAngle(achse.set(q.rz / l, 0, -q.rx / l), q.dreh)); obj.scale.setScalar(1); obj.updateMatrix(); n.setMatrixAt(k++, obj.matrix); } n.count = k; n.instanceMatrix.needsUpdate = true; });
    obj.quaternion.identity();
    ringe.forEach((g, i) => { const q = st?.art === 'ringe' ? st.ringe[b.lauf!.zahl + i] : undefined; g.visible = !!q; if (!q || st?.art !== 'ringe') return; const nr = b.lauf!.zahl + i; const vor = st.ringe[nr + 1] ?? null; const von = nr > 0 ? st.ringe[nr - 1]! : h; g.position.set(q.x, q.y, q.z); g.rotation.y = nr === 0 && vor ? Math.atan2(vor.x - q.x, vor.z - q.z) : Math.atan2(q.x - von.x, q.z - von.z); });
    const mit = st?.art === 'ringe' || st?.art === 'jagd' || st?.art === 'sprung' || (st?.art === 'sektion' && b.lauf!.zahl > 0) ? [] : b.ziele;
    saeulen.forEach((g, i) => { const q = mit[i]; g.visible = !!q && Math.hypot(q.x - h.x, q.z - h.z) > (drin ? 1.6 : 5); if (q) { g.position.set(q.x, q.y, q.z); g.scale.set(drin ? 0.45 : 1, drin ? 0.09 : 1, drin ? 0.45 : 1); } });
    tuerlichter.stellen(h, b.uhr, o.ruhig, !drin && !b.menue && !b.fest);
    lockend.forEach((g, i) => { const q = b.angebote[i]; g.visible = !!q && Math.hypot(q.x - h.x, q.z - h.z) > 9; if (q) g.position.set(q.x, q.y, q.z); });
    const probe = st?.art === 'sprung' ? [st.sprung] : b.spruenge;
    scheiben.forEach((g, i) => { const q = probe[i]; g.visible = !!q; if (q) { g.position.set(q.nach.x, q.nach.y + 0.12, q.nach.z); g.scale.setScalar(1); } });
    absprung.visible = st?.art === 'sprung' && !b.lauf!.fliegt;
    if (st?.art === 'sprung') absprung.position.set(st.sprung.von.x, st.sprung.von.y + 0.1, st.sprung.von.z);
    tore.forEach((g, i) => { const q = st?.art === 'sektion' ? st.sektion.tore[b.lauf!.zahl + i] : undefined; g.visible = !!q; if (!q) return; const gross = q.r / 1.15; g.position.set(q.x, q.y + 0.04, q.z); g.children[0]!.scale.setScalar(gross); const p = g.getObjectByName('pfeil')!; p.position.y = 2.35 + Math.sin(b.uhr * 3.2) * 0.12; p.rotation.y = b.uhr * 1.2; });
    korb.visible = !!b.korb; if (b.korb) korb.position.set(b.korb.x, b.korb.y, b.korb.z);
    if (st?.art === 'rollen') { const g = scheiben[0]!; g.visible = true; g.position.set(st.nach.x, st.nach.y + 0.06, st.nach.z); g.scale.setScalar(st.r / SPRUNGRINGE[2]); }
    drohne.visible = st?.art === 'jagd' && !st.wer;
    if (st?.art === 'jagd') { const d = b.lauf!.drohne ?? st.weg[0]!; k0.set(d.x, d.y, d.z); drohne.rotation.y = drohne.position.distanceTo(k0) > 0.02 ? Math.atan2(k0.x - drohne.position.x, k0.z - drohne.position.z) : drohne.rotation.y; drohne.position.copy(k0); drohne.position.y += Math.sin(b.uhr * 3) * 0.2; }
    for (const n of Object.values(inHand)) n.visible = false;
    if (b.hand) { const n = inHand[b.hand]; n.visible = held.wurzel.visible; const [l, r] = held.haende(k0, k1); if (zweihaendig(b.hand)) n.position.copy(l).lerp(r, 0.5); else n.position.copy(r); n.position.y += b.hand === 'kopf' ? 0.2 : b.hand === 'paket' ? 0.1 : b.hand === 'mappe' ? -0.04 : 0.05; n.rotation.y = Math.PI / 2 - h.blick; }

    // --- Luft ---
    dampf.stellen(kamera.position, b.uhr, u.uHell.value * (1 - nacht * 0.75));
    laubfall.stellen(kamera.position, b.uhr, drin || o.ruhig || b.menue || b.winter ? 0 : 1 - b.regen);
    schneefall.stellen(kamera.position, b.uhr, drin || !b.winter ? 0 : (0.4 + b.regen * 0.6) * (o.ruhig ? 0.35 : 1), nacht);
    vUhr.value = b.uhr;
    // Gezählt wird nur, was nah genug ist: Weit weg sieht eine Taube niemand, rechnen müsste man sie trotzdem.
    let da = 0;
    SCHWAERME.forEach(([sx, sz], g) => {
      const d = Math.hypot(h.x - sx, h.z - sz);
      flug[g]! += dt;
      if (d < 7 && h.y < bodenHoehe(sx, sz, 3) + 4 && flug[g]! > 14) flug[g] = 0;
      const t = flug[g]!;
      if (d < 75) for (let i = 0; i < JE; i++) {
        const k = da++;
        const [px, pz] = [sx + Math.sin(i * 2.4) * (1 + (i % 3)), sz + Math.cos(i * 2.4) * (1 + (i % 4) * 0.8)];
        const hebt = t < 14 ? Math.sin((Math.min(14, Math.max(0, t - i * 0.05)) / 14) * Math.PI) : 0;
        const a = b.uhr * 0.9 + i * 0.4 + g;
        const weit = hebt * (9 + (i % 4) * 2);
        obj.position.set(px + Math.cos(a) * weit, bodenHoehe(sx, sz, 3) + 0.02 + hebt * (9 + (i % 3)), pz + Math.sin(a) * weit);
        obj.rotation.set(hebt > 0.02 ? 0 : Math.max(0, Math.sin(b.uhr * 1.6 + i * 2)) * 0.5, hebt > 0.02 ? -a : i * 2.1 + Math.floor(b.uhr * 0.3 + i * 0.4) * 0.8, hebt > 0.02 ? 0.25 : 0, 'YXZ');
        obj.scale.setScalar(0.3); falten.setX(k, hebt > 0.02 ? 0 : 1);
        obj.updateMatrix(); voegel.setMatrixAt(k, obj.matrix);
      }
    });
    // Der Taubenschwarm: Sie flattern jedem um den Kopf, solange er wirkt. Am Anfang kommen sie von oben, am Ende ziehen sie wieder ab.
    if (kampf?.wirkt?.art === 'tauben') { const t = kampf.wirkt.t; const hoch = Math.max(0, 0.7 - t) * 9 + Math.max(0, t - 5.3) * 12; const je = Math.min(7, Math.floor(18 / Math.max(1, offen(kampf)))); for (const g of kampf.leute) if (steht(g)) for (let i = 0; i < je && da < 88; i++) { const a = b.uhr * (o.ruhig ? 1 : 4.2) * (g.nr % 2 ? 1 : -1) + (i / je) * 6.28 + g.nr; const r = 0.58 + (i % 3) * 0.2; obj.position.set(g.x + Math.cos(a) * r, g.y + (g.art === 'hund' ? 0.9 : 1.72) + (i % 3 - 1) * 0.22 + Math.sin(b.uhr * 5 + i * 2 + g.nr) * 0.12 + hoch, g.z + Math.sin(a) * r); obj.rotation.set(0, g.nr % 2 ? -a : -a + Math.PI, 0.3, 'YXZ'); obj.scale.setScalar(0.42); obj.updateMatrix(); falten.setX(da, 0); voegel.setMatrixAt(da++, obj.matrix); } }
    if (nacht <= 0.8) for (let i = 0; i < 24; i++) { const g = i % 3; const a = b.uhr * (0.1 + g * 0.02) + i * 0.19 + g; const r = 60 + g * 22 + (i % 7) * 3; const [cx, cz] = [[190, 90], [-40, -100], [-180, 60]][g]!; obj.position.set(cx! + Math.cos(a) * r, 44 + g * 9 + Math.sin(a * 2 + i) * 5, cz! + Math.sin(a) * r); obj.rotation.set(0, -a, 0.25); obj.scale.setScalar(0.6); if (obj.position.distanceTo(kamera.position) > 150) continue; obj.updateMatrix(); falten.setX(da, 0); voegel.setMatrixAt(da++, obj.matrix); }
    voegel.count = da; obj.rotation.order = 'XYZ';
    voegel.instanceMatrix.needsUpdate = falten.needsUpdate = true;
    obj.rotation.set(0, 0, 0);
    kuppel.position.copy(kamera.position);
    wasser.stellen(h, o.ruhig ? 0 : b.uhr, dt, !!drin, o.ruhig, b.steg ?? -1);
    { const sl = st?.art === 'slalom' && !drin ? st : null; wasser.spiel(sl?.kurs ?? null, b.lauf?.slalom ?? null, st?.art === 'suchen' && b.lauf!.a.id === 'b-teich' ? st.orte.filter((_, i) => !b.lauf!.erledigt.includes(i)) : [], h, o.ruhig ? 0 : b.uhr); }
    paddel.visible = h.modus === 'boot' && held.wurzel.visible;
    if (paddel.visible) { const [l, r2] = held.haende(k0, k1); paddel.position.copy(l).lerp(r2, 0.5); paddel.quaternion.setFromUnitVectors(achse.set(1, 0, 0), k1.sub(k0).normalize()); }
    // Unter Wasser liegt alles im Blau: Der Dunst wird dicht, der Himmel verschwindet.
    const sp2 = drin ? null : spiegel(kamera.position.x, kamera.position.z); taucht = sp2 !== null && kamera.position.y < sp2 ? 1 : 0;
    if (!drin) kuppel.visible = !taucht;
    if (taucht && szene.fog instanceof THREE.FogExp2) { const klar = teichBei(kamera.position.x, kamera.position.z)?.name === 'Schwanseebad'; szene.fog.density = klar ? 0.055 : 0.15; szene.fog.color.set(klar ? '#1d7f9e' : '#2c4a35').multiplyScalar(1 - nacht * 0.8); szene.background = szene.fog.color; } else if (szene.background) szene.background = null;
    // Beim Drehen des Introfilms (werkzeuge/film) führt der Film die Kamera, und nichts Gemaltes schwebt im Bild.
    const film = (globalThis as { __leapKamera?: { von: [number, number, number]; nach: [number, number, number]; fov: number } }).__leapKamera;
    // Der Glockenturm von Buchenwald ist keine Kulisse: weder für einen Vorspann noch hinter einer Rauferei.
    if (mahnmal) mahnmal.visible = !film && !/^[fxy]-/.test(b.lauf?.a.id ?? '');
    if (film) { kamera.position.set(...film.von); kamera.lookAt(...film.nach); kamera.fov = film.fov; kamera.updateProjectionMatrix(); kuppel.position.copy(kamera.position); for (const g of [lande, absprung, ...saeulen, ...lockend, ...scheiben, ...tore, ...ringe, ...((film as { tuer?: boolean }).tuer ? [] : [tuerlichter.gruppe])]) g.visible = false; }
    funde.forEach((g, i) => { const q = drin ? offene(drin, b.gefunden)[i] : undefined; g.visible = !!q; if (q) { g.position.set(q.x, q.y + 0.1 + (o.ruhig ? 0 : Math.sin(b.uhr * 2.2 + i) * 0.07), q.z); g.rotation.y = b.uhr * 0.9 + i; } });
    renderer.toneMappingExposure = drin ? 1.06 + nacht * 0.12 : 1.06 + nacht * 0.25 + b.dunkel * 0.5;
    erst = false;
    if (!warm && !drin) { warm = true; aufwaermen(szene, () => nach.rendern(0.05, { tempo: 0, turbo: 0 })); }
    nach.rendern(dt, { tempo: Math.max(0, faktor - 0.35) * 0.9, turbo: 0 });
    for (const q of abgelegt.splice(0)) q.aufraeumen();
    const info = (globalThis as { __leapInfo?: Record<string, number> }).__leapInfo;
    if (info) { renderer.info.autoReset = false; renderer.info.reset(); renderer.render(szene, kamera); Object.assign(info, { dreiecke: renderer.info.render.triangles, aufrufe: renderer.info.render.calls, stufe: nach.stufe() }); renderer.info.autoReset = true; }
  }
  // Beim App-Wechsel kann der Zeichenkontext verloren gehen; Himmel und Stadtschatten müssen dann neu gerechnet werden.
  const wieder = () => { licht.neuBacken(); innen?.neu(); };
  leinwand.addEventListener('webglcontextrestored', wieder);

  return {
    zeichnen,
    /** Stellt die Leute von Weimar auf. Dauert ein paar Sekunden, deshalb in kleinen Happen. */
    async vorbereiten(weiter?: (t: number) => void) { await leben.vorbereiten(weiter); if (weg) return; if (!rad) { aufstellen(radwahl); (rad as ReturnType<typeof radBauen> | null)!.wurzel.visible = false; } bauartenTrennen(szene, stadt.dingStoff); },
    jubel: () => { freude = 2.4; leben.beeindruckt(); },
    groesse(b: number, h: number) { kamera.aspect = b / h; kamera.updateProjectionMatrix(); nach.groesse(b, h); },
    /** Stellt ein anderes Rad hin. */
    rad: aufstellen,
    /** Der Vorige geht erst nach dem nächsten Bild: Bis dahin leihen sich beide dieselben übersetzten Oberflächen, und das Umziehen stockt nicht. */
    anziehen(a: Outfit) { szene.remove(held.wurzel); abgelegt.push(held); held = heldBauen(a, u); szene.add(held.wurzel); spurFarbe.set(a.sohle); outfit = a; },
    bewegt(was: Ereignis, h: Held, kraft: number) {
      if (was === 'perfekt' || was === 'feder' || was === 'schwung') weite = 9; else if (was === 'gross' || was === 'wandsprung' || was === 'luftsprung') weite = Math.max(weite, 6);
      if (was === 'landung' || was === 'punkt' || was === 'kissen' || was === 'rolle' || was === 'hart' || was === 'sauber') senkV -= 0.6 + kraft * 5;
      if (was === 'gross' || was === 'luftsprung' || was === 'wandsprung') streuen(h.x, h.y + 0.1, h.z, 9, '#ffc45a', { v: 3.5, hoch: 1.5, s: 0.05, hell: 2, dauer: 0.4, g: 4 });
      // Ein Lichtreif in der Farbe der Sohlen beim Abstoßen, ein Staubring beim Aufkommen.
      if (was === 'gross' || was === 'perfekt' || was === 'feder' || was === 'luftsprung' || was === 'wandsprung') wirkung.ring(h.x, h.y, h.z, was === 'perfekt' ? 2.6 : 1.9, outfit.sohle, { glut: true, kraft: 0.9, dauer: 0.42 });
      if (was === 'gross' || was === 'perfekt') wirkung.ring(h.x, h.y, h.z, 1.7, '#c9bfae', { kraft: 0.55, dauer: 0.55 });
      if ((was === 'landung' || was === 'rolle' || was === 'hart' || was === 'sauber' || was === 'punkt') && kraft > 0.12) wirkung.ring(h.x, h.y, h.z, 1.1 + kraft * 2.6, '#c9bfae', { kraft: 0.5 + kraft * 0.4, dauer: 0.45 + kraft * 0.3 });
      if ((was === 'hart' || (was === 'landung' && kraft > 0.6)) && !h.rad) streuen(h.x, h.y + 0.05, h.z, 12, outfit.sohle, { v: 4.5, hoch: 2.2, s: 0.035, hell: 2.4, dauer: 0.4, g: 9 });
      if (h.rad && (was === 'landung' || was === 'stoss') && kraft > 0.25) streuen(h.x, h.y + 0.05, h.z, 14, '#ffb648', { v: 5, hoch: 2, s: 0.03, hell: 3, dauer: 0.4, g: 9 });
      if (was === 'perfekt') streuen(h.x, h.y + 0.3, h.z, 18, '#ffd98a', { v: 6, hoch: 3, s: 0.06, hell: 2.2, dauer: 0.5, g: 5 });
      if (was === 'laub') streuen(h.x, h.y + 0.5, h.z, 34, '#c9852a', { v: 5, hoch: 7, s: 0.1, g: 7, dauer: 1.3 });
      if (was === 'feder') streuen(h.x, h.y + 0.1, h.z, 12, '#f4efe2', { v: 4, hoch: 3, s: 0.07, g: 8 });
      if (was === 'stange' || was === 'schwung') streuen(h.x, h.y + 2, h.z, 8, '#ffd27a', { v: 3, hoch: 1, s: 0.05, hell: 2 });
      if (was === 'gross') streuen(h.x, h.y, h.z, 9, '#b5ada0', { v: 4, hoch: 1.4, s: 0.09, g: 5 });
      if (was === 'seil') streuen(h.x, h.y + 2.1, h.z, 8, '#ffd27a', { v: 3, hoch: 1, s: 0.05, hell: 2 });
      if (was === 'landung' || was === 'rolle') { streuen(h.x, h.y + 0.1, h.z, 5 + Math.round(kraft * 14), '#a9a196', { v: 2 + kraft * 5, hoch: 1.2, s: 0.09, g: 5 }); if (kraft > 0.55) ruettel = kraft; }
      if (was === 'punkt') streuen(h.x, h.y + 0.08, h.z, 10, '#ffd98a', { v: 3.2, hoch: 1.4, s: 0.05, hell: 1.8, dauer: 0.4, g: 5 });
      if (was === 'pogo') streuen(h.x - Math.cos(h.blick) * 0.5, h.y + 0.05, h.z - Math.sin(h.blick) * 0.5, 4, '#a9a196', { v: 1.6, hoch: 0.8, s: 0.06, g: 6 });
      if (was === 'stoppie') streuen(h.x + Math.cos(h.blick) * 0.5, h.y + 0.05, h.z + Math.sin(h.blick) * 0.5, 16, '#d9d4c8', { v: 2.6, hoch: 1.2, s: 0.1, g: 3, dauer: 0.9 });
      if (was === 'fuss') streuen(h.x, h.y + 0.08, h.z, 8, '#a9a196', { v: 2.4, hoch: 1.2, s: 0.08, g: 6 });
      if (was === 'abgang') { streuen(h.x, h.y + 0.2, h.z, 26, '#a9a196', { v: 5, hoch: 2.4, s: 0.13, g: 6, dauer: 1 }); ruettel = 1; }
      if (was === 'stoss') { streuen(h.x + Math.cos(h.blick) * 0.7, h.y + 0.5, h.z + Math.sin(h.blick) * 0.7, 6 + Math.round(kraft * 10), '#ffd27a', { v: 3, hoch: 2, s: 0.05, hell: 1.6, dauer: 0.35 }); ruettel = Math.max(ruettel, kraft * 0.6); }
      if (was === 'kissen') { streuen(h.x, h.y + 0.2, h.z, 34, '#eef2f0', { v: 7, hoch: 3, s: 0.12, g: 5, dauer: 0.9 }); ruettel = 0.5; }
      if (was === 'wand') streuen(h.x, h.y + 1, h.z, 5, '#a9a196', { v: 2, hoch: 1, s: 0.07, g: 6 });
      if (was === 'wasser') { const s = spiegel(h.x, h.z) ?? h.y; const k = 0.35 + kraft; streuen(h.x, s + 0.05, h.z, Math.round(20 + kraft * 50), '#d5eef2', { v: 2 + 5 * k, hoch: 3 + 8 * k, s: 0.11, g: 16 }); for (let i = 0; i < 3; i++) wasser.ring(h.x, s, h.z, 1.4 + i * 1.3 * k); if (kraft > 0.5) ruettel = Math.max(ruettel, kraft * 0.5); }
      if (was === 'raus') streuen(h.x, h.y + 0.6, h.z, 16, '#d5eef2', { v: 1.8, hoch: 1.4, s: 0.06, g: 12, dauer: 0.7 });
      if (was === 'zug') streuen(h.x - Math.sin(h.blick) * h.bein * 0.9, h.y + 0.1, h.z + Math.cos(h.blick) * h.bein * 0.9, 9, '#d5eef2', { v: 1.6, hoch: 2.4, s: 0.07, g: 14, dauer: 0.6 });
      if (was === 'rums') { streuen(h.x + Math.cos(h.blick) * 1.7, h.y + 0.15, h.z + Math.sin(h.blick) * 1.7, 12, '#d5eef2', { v: 3, hoch: 3, s: 0.08, g: 14 }); ruettel = Math.max(ruettel, kraft * 0.7); }
    },
    /** Farbe spritzt, und auf dem Boden bleibt ein Fleck. */
    klecks(x: number, y: number, zz: number, farbe: string, dick: number) { streuen(x, y, zz, Math.round(6 + dick * 60), farbe, { v: 2 + dick * 12, hoch: 1.6 + dick * 8, s: 0.05 + dick * 0.22, hell: 1.1, dauer: 0.45, g: 11 }); if (dick > 0.2) ruettel = Math.max(ruettel, 0.35); const u = bodenHoehe(x, zz, y + 0.3); if (dick > 0.05 && y - u < 2.6) blaster.fleck(x, u, zz, farbe, dick); },
    /** Der Moment, in dem Flo seine Kraft zündet. */
    kraftFunken(art: KraftId, h: { x: number; y: number; z: number }) {
      if (art === 'stampf') { for (const f of ['#a9a196', '#c9b08a']) streuen(h.x, h.y + 0.1, h.z, 34, f, { v: 9, hoch: 3.4, s: 0.13, g: 8, dauer: 1 }); ruettel = 1.3; }
      if (art === 'wirbel') { streuen(h.x, h.y + 0.9, h.z, 40, '#ffd766', { v: 9, hoch: 2, s: 0.08, hell: 2, dauer: 0.7, g: 3 }); ruettel = 0.4; }
      if (art === 'zeit') streuen(h.x, h.y + 0.9, h.z, 26, '#8fe3ff', { v: 4, hoch: 3, s: 0.07, hell: 1.8, dauer: 1.3, g: 0.5 });
      if (art === 'herz') streuen(h.x, h.y + 0.9, h.z, 30, '#ffc45a', { v: 3, hoch: 5, s: 0.08, hell: 2, dauer: 1.1, g: 3 });
      if (art === 'tauben') streuen(h.x, h.y + 2.4, h.z, 26, '#e6ebee', { v: 4, hoch: 2, s: 0.09, hell: 1, dauer: 1.6, g: 1.2 });
    },
    funken(x: number, y: number, zz: number, art: 'kern' | 'aua' | 'taler' | 'konfetti' | 'wolke' | 'staub' | 'schlag', menge = 1) {
      if (art === 'schlag') streuen(x, y, zz, Math.round(14 * menge), '#ffb14a', { v: 3.4, hoch: 2.6, s: 0.032, hell: 2.4, dauer: 0.42, g: 11 });
      // Ein Schlag auf die Jacke staubt. Mehr nicht: keine Sterne, kein Konfetti.
      if (art === 'staub') { streuen(x, y, zz, 8, '#a89c8a', { v: 1.9, hoch: 1.1, s: 0.03, hell: 0.6, dauer: 0.32, g: 3 }); ruettel = Math.max(ruettel, 0.2); }
      if (art === 'wolke') for (const f of ['#8d929c', '#b9bdc6', '#6b7079']) streuen(x, y, zz, 26, f, { v: 2.4, hoch: 2, s: 0.085, hell: 0.8, dauer: 0.75, g: 1 });
      if (art === 'kern') streuen(x, y, zz, 22, '#ffc45a', { v: 5, hoch: 5, s: 0.09, hell: 2, dauer: 0.9, g: 5 });
      if (art === 'taler') streuen(x, y, zz, 6, '#ffd766', { v: 2.5, hoch: 3, s: 0.05, hell: 2, dauer: 0.5, g: 6 });
      if (art === 'konfetti') for (const f of ['#ff5d4a', '#ffd23f', '#5ac8a8', '#5aa0ff']) streuen(x, y, zz, 12, f, { v: 5, hoch: 9, s: 0.08, hell: 1.2, dauer: 1.6, g: 9 });
      if (art === 'aua') { streuen(x, y, zz, 8, '#ff7a4a', { v: 4, hoch: 3, s: 0.08 }); ruettel = 0.6; }
    },
    aufraeumen() { weg = true; for (const q of abgelegt.splice(0)) q.aufraeumen(); leinwand.removeEventListener('webglcontextrestored', wieder); raufen.aufraeumen(); blaster.aufraeumen(); freunde.aufraeumen(); innen?.aufraeumen(); stadt.aufraeumen(); wasser.aufraeumen(); leben.aufraeumen(); rad?.aufraeumen(); held.aufraeumen(); licht.aufraeumen(); szene.traverse((q) => { const n = q as THREE.Mesh; if (n.geometry) { n.geometry.dispose(); for (const m of [n.material].flat()) m?.dispose(); } }); nach.aufraeumen(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
