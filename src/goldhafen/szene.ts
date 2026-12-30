import * as THREE from 'three';
import { werkstoffeBauen } from '../abenteuer/oberflaechen';
import { nachbearbeitungBauen } from '../games/laufen/effekte';
import { saatAus } from '../core/rng';
import { KARTE, MEER, N, feldAn, hoehe, inselAn, nr } from './karte';
import { bereit, gebietFelder, mitte, routeFuer, type Abgeleitet, type Bau, type Welt } from './logik';
import { FELD, epocheFuer, modellBauen, modellFuer, rauchVon, wandelbar, type Modell } from './modelle3d';
import { gelaendeBauen, meerBauen, strassenBauen } from './gelaende3d';
import { NABE } from './epochen3d';
import { BAU, EPOCHEN, type Art, type Epoche } from './waren';

/**
 * Goldhafen — die Darstellung. Bekommt die fertige Welt gereicht und stellt sie dar, kennt keine einzige Spielregel.
 *
 * Alles Gleiche liegt in einem `Schwarm`: ein Zeichenaufruf für hundert Häuser derselben Sorte.
 */
export type Blick = { x: number; z: number; weit: number };
export type Geist = { art: Art; x: number; y: number; ok: boolean; felder?: readonly number[]; /** Weiße Felder: Hier beginnt eine Straße. */ start?: readonly number[] } | null;
export type Szene = {
  zeichnen: (w: Welt, a: Abgeleitet, b: Blick, geist: Geist, gewaehlt: Bau | null, dt: number, lauf: number) => void;
  groesseAendern: (b: number, h: number) => void;
  /** Bildpunkt zu Feld (mit Bruchteil) und, falls getroffen, dem Gebäude dort. */
  zeigt: (px: number, py: number, w: Welt) => { x: number; y: number; bau: Bau | null; treibgut: boolean };
  boden: (px: number, py: number) => { x: number; z: number };
  bilder: (e: Epoche) => Partial<Record<Art, string>>;
  /** Je Zeitalter ein kleines Straßenbild. */
  zeitbilder: () => string[];
  feuerwerk: () => void;
  aufraeumen: () => void;
};

const WEISS = new THREE.Color(1, 1, 1);
class Schwarm {
  netz: THREE.InstancedMesh;
  private zahl = 0;
  constructor(private szene: THREE.Object3D, private geo: THREE.BufferGeometry, private stoff: THREE.Material, private schatten = true, platz = 16, private stueck = false) { this.netz = this.neu(platz); }
  private neu(platz: number) {
    const n = new THREE.InstancedMesh(this.geo, this.stoff, platz);
    n.count = 0; n.frustumCulled = this.stueck; n.castShadow = this.schatten; n.receiveShadow = true;
    this.szene.add(n);
    return n;
  }
  leeren() { this.zahl = 0; }
  dazu(m: THREE.Matrix4, farbe?: THREE.Color) {
    if (this.zahl >= this.netz.instanceMatrix.count) {
      const alt = this.netz;
      this.netz = this.neu(alt.instanceMatrix.count * 2);
      (this.netz.instanceMatrix.array as Float32Array).set(alt.instanceMatrix.array as Float32Array);
      if (alt.instanceColor) { this.netz.setColorAt(0, WEISS); (this.netz.instanceColor!.array as Float32Array).set(alt.instanceColor.array as Float32Array); }
      this.szene.remove(alt); alt.dispose();
    }
    if (farbe) this.netz.setColorAt(this.zahl, farbe);
    this.netz.setMatrixAt(this.zahl++, m);
  }
  fertig() { this.netz.count = this.zahl; this.netz.visible = this.zahl > 0; this.netz.instanceMatrix.needsUpdate = true; if (this.netz.instanceColor) this.netz.instanceColor.needsUpdate = true; if (this.stueck && this.zahl) this.netz.computeBoundingSphere(); }
}

const streu = (a: number, b: number, k = 0) => saatAus(a, b, k) / 4294967296;
/** Blick von vorn rechts oben, immer aus derselben Richtung. */
const RICHTUNG = new THREE.Vector3(0.62, 1.02, 0.78).normalize();

export function szeneBauen(leinwand: HTMLCanvasElement, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.info.autoReset = false;
  const szene = new THREE.Scene();
  const w3 = werkstoffeBauen();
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
  const name = (m: Modell, e: Epoche) => (epocheFuer(m, e) && wandelbar(m) ? `${m}@${epocheFuer(m, e)}` : m);
  const geo = (m: Modell, e: Epoche = 0) => { const k = name(m, e); let g = koerper.get(k); if (!g) { koerper.set(k, (g = modellBauen(m, wandelbar(m) ? epocheFuer(m, e) : 0))); g.computeBoundingBox(); } return g; };
  const hochVon = (art: Art, stufe: number, id: number, e: Epoche) => geo(modellFuer(art, stufe, id), e).boundingBox!.max.y;
  const laub = new Set<Modell>(['kornfeld', 'gewuerzfeld']);
  const schwarm = new Map<string, Schwarm>();
  const S = (m: Modell, e: Epoche = 0) => { const k = name(m, e); let s = schwarm.get(k); if (!s) schwarm.set(k, (s = new Schwarm(szene, geo(m, e), laub.has(m) ? w3.gras : w3.ding, m !== 'pfeil' && m !== 'ruf'))); return s; };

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
  const rauch = new THREE.InstancedMesh(kugel, new THREE.MeshLambertMaterial({ color: 0xf2efe8, transparent: true, opacity: 0.5, depthWrite: false }), 160);
  rauch.frustumCulled = false; rauch.renderOrder = 3;
  const funken = new THREE.InstancedMesh(kugel, new THREE.MeshBasicMaterial({ toneMapped: false }), 420);
  funken.frustumCulled = false; funken.visible = false;
  szene.add(rauch, funken);
  let feuer = -1;

  const nach = nachbearbeitungBauen(renderer, szene, kamera, (s) => { sonne.castShadow = s >= 2; }, ruhig, '__goldQualitaet', { staerke: 0.22, schwelle: 1.25, vignette: 0.22, fluessig: true });

  // --- Bäume: feste Plätze, wer überbaut wird, fehlt einfach ---
  const baeume: { feld: number; in: Schwarm; mat: THREE.Matrix4; farbe?: THREE.Color }[] = [];
  /** Kein Baum hat genau das Grün seines Nachbarn: mal wärmer, mal kühler, mal dunkler, in Flecken wie im echten Wald. */
  const gruen = (x: number, y: number, k: number) => { const [a, w] = [streu(x, y, 90 + k), Math.sin(x * 0.31 + 1) * Math.cos(y * 0.27)]; const h = 0.82 + a * 0.34; return new THREE.Color(h * (1.02 + w * 0.16 + (a - 0.5) * 0.2), h * (1 + w * 0.03), h * (0.95 - w * 0.12)); };
  const KLEIN = new Set<Modell>(['grasbusch', 'blume0', 'blume1', 'blume2', 'schilf', 'brocken', 'strauch', 'lavendel', 'pilz']);
  /** Wald in Stücken von zwölf Feldern: Was nicht im Bild ist, wird gar nicht erst gezeichnet. */
  const wald = new Map<string, Schwarm>();
  const waldstueck = (m: Modell, x: number, y: number) => { const k = `${m}${Math.floor(x / 12)},${Math.floor(y / 12)}`; let q = wald.get(k); if (!q) wald.set(k, (q = new Schwarm(szene, geo(m), m === 'brocken' ? w3.ding : w3.laub, !KLEIN.has(m), 32, true))); return q; };
  const [M, Q, P, G] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const HOCH = new THREE.Vector3(0, 1, 0);
  const stell = (x: number, y: number, z: number, dreh = 0, gr = 1, hoch = gr) => M.compose(P.set(x, y, z), Q.setFromAxisAngle(HOCH, dreh), G.set(gr, hoch, gr));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = nr(x, y);
    const f = KARTE.feld[i]!;
    const sued = inselAn(x, y) === 2;
    const n = f === 'wald' ? 2 : f === 'strand' && sued && streu(x, y, 21) > 0.9 ? 1 : f === 'gras' && streu(x, y, 22) > 0.965 ? 1 : f === 'berg' && streu(x, y, 23) > 0.82 && hoehe(x + 0.5, y + 0.5) < 5 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const [a, b, c] = [streu(x, y, 30 + k), streu(x, y, 40 + k), streu(x, y, 50 + k)];
      // Drei Gesellschaften: Palmen im Süden, Nadelwald am Berg, Mischwald daheim, an dessen Rand Birken und Obstbäume.
      const licht = f === 'gras' || (feldAn(x + 1, y) === 'gras' || feldAn(x, y + 1) === 'gras');
      const m: Modell = sued ? (c > 0.35 ? 'palme' : 'baum1') : f === 'berg' || inselAn(x, y) === 1 ? (c > 0.3 ? 'tanne' : 'baum2') : licht && c < 0.2 ? (a > 0.5 ? 'baum3' : 'baum4') : licht && c < 0.45 ? 'baum2' : c > 0.76 ? 'tanne' : c > 0.36 ? 'baum0' : 'baum1';
      const [px, pz] = [x + 0.25 + a * 0.5 + (n > 1 ? (k - 0.5) * 0.4 : 0), y + 0.2 + b * 0.6];
      baeume.push({ feld: i, in: waldstueck(m, x, y), farbe: gruen(x, y, k), mat: stell(px * FELD, hoehe(px, pz) - 0.05, pz * FELD, a * 6, 0.85 + b * 0.5, 0.8 + c * 0.55).clone() });
    }
  }

  // Büschel, Blumen, Steine und Schilf. Sie verschwinden, wo gebaut wird.
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = nr(x, y);
    const f = KARTE.feld[i]!;
    const nass = f === 'wasser' && KARTE.tiefe[i]! > -1.4;
    if (f !== 'gras' && f !== 'strand' && f !== 'wald' && !nass) continue;
    // Blumen wachsen in Flecken, nicht gleichmäßig verstreut.
    const bunt = Math.sin(x * 0.55 + Math.sin(y * 0.41) * 2) * Math.cos(y * 0.47 + 1.3);
    const n = f === 'gras' ? (bunt > 0.35 ? 4 : 2) : 1;
    for (let k = 0; k < n; k++) {
      const [a, b, c] = [streu(x, y, 60 + k), streu(x, y, 70 + k), streu(x, y, 80 + k)];
      const m: Modell | null = f === 'gras' ? (bunt > 0.35 && k ? (['blume0', 'blume1', 'blume2', 'lavendel'] as const)[Math.floor(streu(x >> 2, y >> 2, 9) * 4)]! : c > 0.95 ? 'brocken' : c > 0.87 ? 'strauch' : c > 0.3 ? 'grasbusch' : null) : f === 'wald' ? (c > 0.7 ? 'grasbusch' : c > 0.52 ? 'strauch' : c < 0.05 ? 'pilz' : null) : nass ? (c > 0.86 ? 'brocken' : null) : c > 0.93 ? 'brocken' : c < 0.13 && KARTE.tiefe[i]! < 0.7 ? 'schilf' : null;
      if (!m) continue;
      const [px, pz] = [x + a, y + b];
      baeume.push({ feld: i, in: waldstueck(m, x, y), farbe: m === 'brocken' ? undefined : gruen(x, y, 5 + k), mat: stell(px * FELD, hoehe(px, pz) - 0.03, pz * FELD, c * 40, (m === 'brocken' ? 0.7 + a * 1.1 : 1.15 + b * 0.7)).clone() });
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
  const epocheVon = (b: Bau): Epoche => { if (!wandel) return zeitalter; const m = mitte(b); return b.insel === 0 && Math.hypot(m.x - kern.x, m.y - kern.y) > (zeit - wandel.seit) * WANDEL_TEMPO ? wandel.von : zeitalter; };

  let fassung = -1;
  /** Wann ein Gebäude zum ersten Mal zu sehen war: Neue wachsen kurz aus dem Boden. */
  const geboren = new Map<string, number>();
  let zeit = 0;
  let waechst = 0;
  let ersteRunde = true;
  let hausWege: number[][] = [];
  const beweglich = new Set<Modell>(['fluegel', 'mensch0a', 'mensch0b', 'mensch1a', 'mensch1b', 'mensch2a', 'mensch2b', 'mensch3a', 'mensch3b', 'karren', 'ladung', 'schiff', 'haendlerschiff', 'boot', 'treibgut', 'pfeil', 'ruf', 'schaf', 'pkw0', 'pkw1', 'flieger', 'moewe']);
  const istBewegt = (k: string) => beweglich.has(k.split('@')[0] as Modell);

  function aufbauen(w: Welt, a: Abgeleitet) {
    for (const [k, q] of schwarm) if (!istBewegt(k)) q.leeren();
    let dunkel = 0;
    for (const q of wald.values()) q.leeren();
    for (const b of baeume) if (!a.belegt[b.feld] && !w.wege.has(b.feld)) b.in.dazu(b.mat, b.farbe);
    for (const q of wald.values()) q.fertig();
    const da = new Set<string>();
    waechst = 0;
    for (const b of w.bauten) {
      const e = epocheVon(b);
      const key = `${b.id}-${b.stufe}-${e}`;
      da.add(key);
      if (!geboren.has(key)) geboren.set(key, ersteRunde ? -9 : zeit);
      const alter = Math.min(1, (zeit - geboren.get(key)!) / 0.45);
      if (alter < 1) waechst++;
      const s = ruhig || alter >= 1 ? 1 : 1 - Math.pow(1 - alter, 3) + Math.sin(alter * Math.PI) * 0.12;
      const m = mitte(b);
      if (dunkel < 900 && b.art !== 'garten') saum.setMatrixAt(dunkel++, M.compose(P.set(m.x * FELD + 0.25, 0.035, m.y * FELD - 0.15), Q.identity(), G.set(BAU[b.art].b * FELD + 2.3, 1, BAU[b.art].t * FELD + 2.3)));
      S(modellFuer(b.art, b.stufe, b.id), e).dazu(stell(m.x * FELD, 0, m.y * FELD, 0, 0.7 + 0.3 * Math.min(1, s), Math.max(0.02, s)));
    }
    for (const k of geboren.keys()) if (!da.has(k)) geboren.delete(k);
    a.gebiet.forEach((id, i) => {
      const b = id ? a.finde.get(id) : undefined;
      if (b?.art === 'hof' || b?.art === 'plantage') S(b.art === 'hof' ? 'kornfeld' : 'gewuerzfeld').dazu(stell(((i % N) + 0.5) * FELD, 0, (Math.floor(i / N) + 0.5) * FELD, b.art === 'hof' && b.id % 2 ? Math.PI / 2 : 0));
    });
    // Laternen am Straßenrand, immer an einer freien Kante.
    let lampen = 0;
    for (const i of w.wege) {
      const [x, y] = [i % N, Math.floor(i / N)];
      const was = (x * 2 + y * 3) % 7;
      if ((was && was !== 3 && was !== 5) || lampen >= 260 || hoehe(x + 0.5, y + 0.5) < -0.02) continue;
      const kante = ([[0, -1], [-1, 0], [0, 1], [1, 0]] as const).find(([p, q]) => !w.wege.has(nr(x + p, y + q)));
      if (!kante) continue;
      const [lx, lz] = [(x + 0.5 + kante[0] * 0.41) * FELD, (y + 0.5 + kante[1] * 0.41) * FELD];
      if (was) { if ((x + y) % 2) S(was === 3 ? 'zier0' : 'zier1', zeitalter).dazu(stell(lx, 0.05, lz, Math.atan2(-kante[0], -kante[1]), 1)); continue; }
      S('laterne', zeitalter).dazu(stell(lx, 0.05, lz, Math.atan2(kante[1], -kante[0]), 1));
      schein.setMatrixAt(lampen++, stell(lx, 0.13, lz));
    }
    schein.count = lampen; schein.instanceMatrix.needsUpdate = true;
    saum.count = dunkel; saum.instanceMatrix.needsUpdate = true;
    for (const [k, q] of schwarm) if (!istBewegt(k)) q.fertig();
    ersteRunde = false;
  }
  function wegeAufbauen(w: Welt, a: Abgeleitet) {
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
  let haendlerWeg: { x: number; y: number; w: number } | null = null;

  function bewegtes(w: Welt, a: Abgeleitet, dt: number, lauf: number) {
    for (const [k, q] of schwarm) if (istBewegt(k)) q.leeren();
    const ze = zeitalter;
    let puff = 0;
    for (const b of w.bauten) {
      const m = mitte(b);
      const laeuft = !b.pause && a.tuer.has(b.id);
      if (b.art === 'muehle') { Q.setFromEuler(new THREE.Euler(0, 0, ruhig ? 0.4 : (laeuft ? zeit * 0.7 : 0.4) + b.id)); const e = epocheVon(b); const q = NABE[e]; S('fluegel', e).dazu(M.compose(P.set(m.x * FELD + q[0], q[1], m.y * FELD + q[2]), Q, G.set(1, 1, 1))); }
      if (b.karre) { S('karren', ze).dazu(aufWeg(b.karre.weg, Math.max(0, b.karre.weit), b.karre.heim, 0.14, ze ? 0.95 : 1.15)); if (b.karre.ladung > 0 || Object.values(b.karre.rein).some((n) => n! > 0)) S('ladung', ze).dazu(M); }
      const r = rauchVon(b.art, epocheVon(b));
      if (r && laeuft && !ruhig) for (let k = 0; k < 4 && puff < 160; k++) { const t = (zeit * 0.22 + k / 4 + b.id * 0.37) % 1; rauch.setMatrixAt(puff++, stell(m.x * FELD + r[0] + t * 1.6, r[1] + t * 3.2, m.y * FELD + r[2], 0, (0.22 + t * 0.75) * Math.min(1, (1 - t) * 2.5))); }
      const h = hochVon(b.art, b.stufe, b.id, epocheVon(b)) + 1.3;
      const auf = ruhig ? 0 : Math.sin(zeit * 3 + b.id) * 0.22;
      if (!a.tuer.has(b.id) && !BAU[b.art].ohneWeg) S('ruf').dazu(stell(m.x * FELD, h + auf, m.y * FELD, Math.PI / 4, 1.3));
      else if (bereit(w, a, b)) S('pfeil').dazu(stell(m.x * FELD, h + auf, m.y * FELD, 0.67, 1.25));
      if (b.art === 'fischer' && laeuft) { const f: number[] = []; gebietFelder('fischer', b.x, b.y, (i) => { if (KARTE.tiefe[i]! < -1.6) f.push(i); }); if (f.length) { const i = f[b.id % f.length]!; const t = ruhig ? 0 : zeit * 0.12 + b.id; S('boot', ze).dazu(schaukeln(`b${b.id}`, (i % N) + 0.5 + Math.cos(t) * 0.7, Math.floor(i / N) + 0.5 + Math.sin(t) * 0.7, Math.PI - t, dt)); } }
    }
    // Schafe grasen auf den Wiesen, die der Schäferei gehören.
    const schafe = new Map<number, number>();
    a.gebiet.forEach((id, i) => {
      if (!id || a.finde.get(id)?.art !== 'schaefer') return;
      const n = schafe.get(id) ?? 0;
      if (n > 6 || i % 3) return;
      schafe.set(id, n + 1);
      const t = ruhig ? 0 : zeit * 0.08 + i;
      S('schaf').dazu(stell(((i % N) + 0.5 + Math.sin(t) * 0.32) * FELD, 0, (Math.floor(i / N) + 0.5 + Math.cos(t * 1.3) * 0.32) * FELD, t + 1.6));
    });
    // Leute: aus dem Haus zum Markt und wieder heim.
    const leute = Math.min(70, Math.floor(hausWege.length * 1.6));
    for (let i = 0; i < leute; i++) {
      const weg = hausWege[i % hausWege.length]!;
      const lang = weg.length - 1;
      const t = (lauf * (0.42 + (i % 5) * 0.05) + i * 7.3) % (lang * 2 + 5);
      if (t > lang * 2) continue;
      // Zwei Haltungen im Wechsel und ein kleines Auf und Ab: So läuft jemand, statt zu gleiten.
      const wer = [0, 1, 2, 1, 3, 0, 1][i % 7]!;
      const tritt = ruhig ? 0 : t * (wer === 3 ? 9 : 7) + i;
      aufWeg(weg, t < lang ? t : lang * 2 - t, t >= lang, 0.24 + (i % 3) * 0.03);
      M.elements[13]! += ruhig ? 0 : Math.abs(Math.sin(tritt * Math.PI)) * 0.07;
      S(`mensch${wer}${Math.floor(tritt) % 2 ? 'b' : 'a'}` as Modell, ze).dazu(M);
    }
    for (const s of w.schiffe) {
      const p = s.nach > 0 ? routeFuer(a, s.von, s.nach) : [];
      const o = p.length > 1 ? seePos(p, s.weit) : null;
      const h = a.hafen[0];
      const i = w.schiffe.indexOf(s);
      if (o && (s.laeuft || s.weit > 0)) S('schiff', ze).dazu(schaukeln(s.name, o.x + (s.weit < 2 ? i * 1.2 * (1 - s.weit / 2) : 0), o.y, o.w + (s.heim ? Math.PI : 0), dt));
      else if (h != null) S('schiff', ze).dazu(schaukeln(s.name, (h % N) + 0.5 + i * 1.6, Math.floor(h / N) + 0.8, Math.PI / 2, dt));
    }
    // Der Händler kommt aus dem Süden und fährt auch wieder dorthin.
    const h = a.hafen[0];
    if (h != null) {
      const [hx, hy] = [(h % N) + 0.5 - 2.6, Math.floor(h / N) + 1.6];
      const z = w.haendler;
      const weit = z.da ? 0 : z.zeit < 12 ? z.zeit / 12 : z.zeit > 68 ? (80 - z.zeit) / 12 : 1.01;
      if (weit <= 1) { const k = weit * weit; haendlerWeg = { x: hx + k * 26, y: hy + k * 30, w: weit < 0.02 ? Math.PI / 2 : z.zeit < 12 ? Math.atan2(-26, -30) : Math.atan2(26, 30) }; S('haendlerschiff', ze).dazu(schaukeln('haendler', haendlerWeg.x, haendlerWeg.y, haendlerWeg.w, dt, 1.12)); }
    }
    if (w.treibgut) { const i = w.treibgut.feld; S('treibgut').dazu(schaukeln('gut', (i % N) + 0.5, Math.floor(i / N) + 0.5, zeit * 0.3, dt, 1.7)); S('pfeil').dazu(stell(((i % N) + 0.5) * FELD, 3.2 + (ruhig ? 0 : Math.sin(zeit * 3) * 0.2), (Math.floor(i / N) + 0.5) * FELD, 0.67, 0.95)); M.compose(P.set(((i % N) + 0.5) * FELD, 3.4, (Math.floor(i / N) + 0.5) * FELD), Q.setFromEuler(new THREE.Euler(Math.PI, 0, 0)), G.set(1, 1, 1)); }
    // Verkehr: ein paar Wagen auf denselben Wegen, immer auf ihrer Seite.
    const wagen = ze === 0 ? 0 : Math.min(26, Math.floor(hausWege.length * [0, 0.25, 0.45, 0.8, 0.8][ze]!));
    for (let i = 0; i < wagen; i++) {
      const weg = hausWege[(i * 5 + 2) % hausWege.length]!;
      const lang = weg.length - 1;
      const t = (lauf * (0.9 + ze * 0.22 + (i % 3) * 0.1) + i * 11.7) % (lang * 2 + 9);
      if (t > lang * 2) continue;
      S(i % 2 ? 'pkw1' : 'pkw0', ze).dazu(aufWeg(weg, t < lang ? t : lang * 2 - t, t >= lang, 0.15, 0.95));
    }
    // Hoch oben: Möwen am Hafen, ab 1700 ein Fluggerät der Zeit.
    if (a.hafen[0] != null) {
      const [hx, hy] = [(a.hafen[0] % N) * FELD, Math.floor(a.hafen[0] / N) * FELD];
      const platz = w.bauten.find((q) => q.art === 'station');
      const [fx, fy] = platz ? [mitte(platz).x * FELD, mitte(platz).y * FELD] : [hx, hy - 48];
      const t = ruhig ? 0 : zeit;
      for (let i = 0; i < 9; i++) { const u = t * (0.16 + (i % 4) * 0.03) + i * 2.4; const r = 14 + (i % 5) * 7; Q.setFromEuler(new THREE.Euler(0, -u, Math.sin(t * 5 + i) * 0.12 - 0.25, 'YXZ')); S('moewe').dazu(M.compose(P.set(hx + Math.cos(u) * r, 9 + (i % 3) * 3 + Math.sin(u * 2) * 1.2, hy + 6 + Math.sin(u) * r * 0.7), Q, G.set(1.5, 1.5 * (1 + (ruhig ? 0 : Math.sin(t * 7 + i * 2)) * 0.5), 1.5))); }
      if (ze) for (let i = 0; i < [0, 2, 1, 1, 6][ze]!; i++) { const u = t * [0, 0.018, 0.035, 0.11, 0.1][ze]! * (1 + i * 0.13) + i * 2.1 + 0.6; const r = [0, 62, 70, 85, 40][ze]! + i * 9; const hoch = [0, 24, 26, 27, 19][ze]! + (i % 3) * 2.5; Q.setFromEuler(new THREE.Euler(0, ze === 1 ? 0.6 : Math.atan2(-Math.sin(u), Math.cos(u) * 0.7), ze === 3 ? 0.22 : 0, 'YXZ')); S('flieger', ze).dazu(M.compose(P.set(fx + Math.cos(u) * r, hoch + Math.sin(t * 0.5 + i) * 0.7, fy + Math.sin(u) * r * 0.7), Q, G.setScalar(ze === 4 ? 1.05 : 1.3))); }
    }
    for (const [k, q] of schwarm) if (istBewegt(k)) q.fertig();
    rauch.count = puff; rauch.instanceMatrix.needsUpdate = true;
  }

  const FARBE = new THREE.Color();
  let geistMerk = '';
  function vorschau(a: Abgeleitet, g: Geist, gewaehlt: Bau | null) {
    const b = g ?? gewaehlt;
    const merk = g ? `${g.art}${g.x},${g.y},${g.ok},${g.felder?.join() ?? ''},${g.start?.length ?? 0},${a.fassung},${zeitalter}` : gewaehlt ? `w${gewaehlt.id},${a.fassung}` : '';
    if (merk === geistMerk) return;
    geistMerk = merk;
    geistNetz.visible = !!g && g.art !== 'weg'; ring.visible = false;
    let n = 0;
    const auf = (i: number, f: string) => { if (n >= 420) return; const [x, y] = [(i % N) + 0.5, Math.floor(i / N) + 0.5]; kacheln.setMatrixAt(n, stell(x * FELD, Math.max(MEER, hoehe(x, y)) + 0.16, y * FELD)); kacheln.setColorAt(n++, FARBE.set(f)); };
    if (b) {
      const m = mitte(b);
      if (g && g.art !== 'weg') {
        geistNetz.geometry = geo(modellFuer(g.art, 0, 0), zeitalter);
        geistNetz.position.set(m.x * FELD, 0.05, m.y * FELD);
        geistStoff.emissive.set(g.ok ? 0x123a10 : 0x6a1208);
        for (let y = 0; y < BAU[g.art].t; y++) for (let x = 0; x < BAU[g.art].b; x++) auf(nr(g.x + x, g.y + y), g.ok ? '#7fe05a' : '#ff5a3c');
      }
      if (g?.start) for (const i of g.start) auf(i, '#ffffff');
      if (g?.felder) for (const i of g.felder) auf(i, g.ok ? '#ffe28a' : '#ff5a3c');
      const q = BAU[b.art].gebiet;
      if (q) gebietFelder(b.art, b.x, b.y, (i) => { if (KARTE.feld[i] === q.feld && !a.belegt[i] && a.naechstes[i] === -1 && (g ? !a.gebiet[i] : a.gebiet[i] === (gewaehlt as Bau).id)) auf(i, '#ffd257'); });
      const r = BAU[b.art].umkreis;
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
    tu(auge, (q) => { gruppe.clear(); for (const [g, x, y, z] of q) { const n = new THREE.Mesh(g, w3.ding); n.position.set(x, y, z); gruppe.add(n); } }, () => { renderer.render(studio, auge); stift.clearRect(0, 0, bw, bh); stift.drawImage(renderer.domElement, 0, 0); return blatt.toDataURL('image/png'); });
    w3.uni.uWolken.value = wolken; w3.uni.uNacht.value = nachts;
    // Die Nachbearbeitung merkt sich die alte Größe und täte sonst nichts: Das Spiel bliebe so grob wie die kleinen Fotos.
    if (breite > 1) { nach.groesse(breite, hoeheB - 1); nach.groesse(breite, hoeheB); }
  }

  return {
    zeichnen(w, a, b, geist, gewaehlt, dt, lauf) {
      zeit += dt;
      w3.uni.uZeit.value = ruhig ? 0 : zeit;
      // Ein Tag dauert acht Minuten, die Nacht ist kurz und nie wirklich dunkel. Fenster und Leuchtturm leuchten dann.
      const uhr = ruhig ? 0.2 : (((globalThis as { __goldTag?: number }).__goldTag ?? lauf / 480 + 0.12) % 1);
      const nacht = Math.max(0, Math.min(1, (Math.abs(uhr - 0.5) * -1 + 0.5 - 0.36) / 0.08)) * 0.85;
      const abend = Math.max(0, 1 - Math.abs(Math.abs(uhr - 0.5) - 0.17) / 0.09);
      w3.uni.uNacht.value = nacht;
      sonne.color.setRGB(1, 0.92 - abend * 0.24 - nacht * 0.25, 0.8 - abend * 0.42 + nacht * 0.1).lerp(tag.setRGB(0.5, 0.65, 1), nacht);
      sonne.intensity = 3 - nacht * 1.9; grund.intensity = 1.55 - nacht * 0.62;
      grund.color.setRGB(0.86 - nacht * 0.4, 0.92 - nacht * 0.32, 1);
      dunst.setRGB(0.52 + abend * 0.2, 0.7 - abend * 0.12, 0.78 - abend * 0.18).lerp(tag.setRGB(0.05, 0.09, 0.18), nacht);
      (meer.stoff.uniforms['uDunst']!.value as THREE.Color).copy(dunst);
      (meer.stoff.uniforms['uLicht']!.value as THREE.Color).setRGB(1, 1 - abend * 0.12, 1 - abend * 0.2).multiplyScalar(1 - nacht * 0.62);

      if (ersteRunde) zeitalter = w.ansicht;
      else if (w.ansicht !== zeitalter) {
        const k = w.bauten.find((q) => q.art === 'kontor');
        if (k) kern = mitte(k);
        wandel = ruhig ? null : { von: zeitalter, seit: zeit }; zeitalter = w.ansicht; fassung = -1;
      }
      if (wandel) { const r = (zeit - wandel.seit) * WANDEL_TEMPO; welle.visible = true; welle.position.set(kern.x * FELD, 0.5, kern.y * FELD); welle.scale.setScalar(Math.max(0.1, r * FELD)); welleStoff.opacity = 0.85 * Math.max(0, 1 - r / 48); if (r > 60) { wandel = null; welle.visible = false; } waechst = Math.max(1, waechst); }
      w3.uni.uWolken.value = ruhig ? 0 : 0.2 * (1 - nacht);
      w3.uni.uZimmer.value = zeitalter >= 3 ? 1 : 0;
      schein.visible = nacht > 0.05; scheinStoff.color.set(zeitalter === 4 ? 0x7fe6e0 : zeitalter === 3 ? 0xffe9c4 : 0xffc46a).multiplyScalar(nacht * 0.55);
      if (a.fassung !== fassung) { fassung = a.fassung; wegeAufbauen(w, a); aufbauen(w, a); } else if (waechst) aufbauen(w, a);
      bewegtes(w, a, dt, lauf);
      vorschau(a, geist, gewaehlt);
      kamera.position.set(b.x, 0, b.z).addScaledVector(RICHTUNG, b.weit);
      kamera.lookAt(b.x, 0, b.z);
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
        const t = w.bauten.find((q) => q.art === 'leuchtturm');
        const m = t ? mitte(t) : { x: b.x / FELD, y: b.z / FELD };
        for (let i = 0; i < 420; i++) {
          const r = Math.floor(i / 60); const s = feuer - 0.4 - r * 0.9; const k = s % 6.3;
          if (s < 0 || k > 2) { funken.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; }
          const [u, v] = [streu(i, r) * 6.283, Math.acos(2 * streu(i, r, 1) - 1)]; const weit = 9 * (1 - Math.exp(-k * 2.2));
          funken.setMatrixAt(i, stell(m.x * FELD + (streu(r, 3) - 0.5) * 34 + Math.cos(u) * Math.sin(v) * weit, 26 + streu(r, 4) * 10 + Math.cos(v) * weit - k * k * 1.6, m.y * FELD + (streu(r, 5) - 0.5) * 34 + Math.sin(u) * Math.sin(v) * weit, 0, 0.3 * (1 - k / 2)));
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
        kiste.min.set(b.x * FELD, -1, b.y * FELD); kiste.max.set((b.x + q.b) * FELD, Math.max(1.5, hochVon(b.art, b.stufe, b.id, zeitalter) * 0.8), (b.y + q.t) * FELD);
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
          const g = geo(modellFuer(art, art === 'leuchtturm' ? 4 : 0), e);
          netze([[g, 0, 0, 0], ...(art === 'muehle' ? [[geo('fluegel', e), ...NABE[e]] as Stueck] : [])]);
          const h = Math.max(1, g.boundingBox!.max.y); const gr = Math.max(BAU[art].b, BAU[art].t) * FELD;
          auge.position.set(0, h * 0.4, 0).addScaledVector(P.set(0.6, 0.62, 0.8).normalize(), Math.max(gr * 2.55, h * 2.75)); auge.lookAt(0, h * 0.38, 0);
          r[art] = knips();
        }
      });
      return r;
    },
    zeitbilder() {
      const r: string[] = [];
      atelier(480, 200, (auge, netze, knips) => {
        for (let i = 0; i < EPOCHEN.length; i++) {
          const e = i as Epoche;
          netze([[geo('haus3a', e), -6.4, 0, 0], [geo('haus2b', e), 0, 0, -1], [geo('muehle', e), 6.6, 0, -1.5], [geo('fluegel', e), 6.6 + NABE[e][0], NABE[e][1], -1.5 + NABE[e][2]], [geo('karren', e), 3.2, 0, 3.2], [geo('mensch0a', e), -2.6, 0, 3.6], [geo('mensch1b', e), -1.7, 0, 3.8], [geo('mensch3a', e), -1, 0, 3.9], [geo('haus1b', e), -12.6, 0, -1], [geo('haus0a', e), 12.8, 0, -1], [geo('baum0'), 10, 0, 2.5], [geo('baum1'), -9.6, 0, 2.6]]);
          auge.position.set(7, 9.5, 27); auge.lookAt(0, 3.7, 0);
          r.push(knips());
        }
      });
      return r;
    },
    feuerwerk() { feuer = 0; },
    aufraeumen() {
      nach.aufraeumen(); meer.aufraeumen(); w3.aufraeumen();
      for (const g of koerper.values()) g.dispose();
      saumBild.dispose(); scheinBild.dispose(); saum.dispose(); schein.dispose(); scheinStoff.dispose();
      for (const s of [...schwarm.values(), ...wald.values()]) s.netz.dispose();
      for (const s of [w3.haus, w3.ding, w3.laub, w3.gras]) s.dispose();
      land.geometry.dispose(); strasse.geometry.dispose(); kugel.dispose(); sonne.shadow.map?.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
