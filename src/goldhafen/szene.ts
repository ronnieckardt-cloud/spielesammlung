import * as THREE from 'three';
import { werkstoffeBauen } from '../abenteuer/oberflaechen';
import { nachbearbeitungBauen } from '../games/laufen/effekte';
import { saatAus } from '../core/rng';
import { KARTE, MEER, N, hoehe, inselAn, nr } from './karte';
import { bereit, gebietFelder, mitte, routeFuer, type Abgeleitet, type Bau, type Welt } from './logik';
import { FELD, MODELLE, RAUCH, modellBauen, modellFuer, type Modell } from './modelle3d';
import { gelaendeBauen, meerBauen, strassenBauen } from './gelaende3d';
import { BAU, type Art } from './waren';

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
  bilder: () => Partial<Record<Art, string>>;
  feuerwerk: () => void;
  aufraeumen: () => void;
};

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
  dazu(m: THREE.Matrix4) {
    if (this.zahl >= this.netz.instanceMatrix.count) {
      const alt = this.netz;
      this.netz = this.neu(alt.instanceMatrix.count * 2);
      (this.netz.instanceMatrix.array as Float32Array).set(alt.instanceMatrix.array as Float32Array);
      this.szene.remove(alt); alt.dispose();
    }
    this.netz.setMatrixAt(this.zahl++, m);
  }
  fertig() { this.netz.count = this.zahl; this.netz.visible = this.zahl > 0; this.netz.instanceMatrix.needsUpdate = true; if (this.stueck && this.zahl) this.netz.computeBoundingSphere(); }
}

const streu = (a: number, b: number, k = 0) => saatAus(a, b, k) / 4294967296;
export const HOEHEN: Partial<Record<Art, number>> = { haus: 6, kontor: 8, kapelle: 9, muehle: 7, theater: 7, leuchtturm: 16, brunnen: 2.5, garten: 1, markt: 2.2, lehmgrube: 2 };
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

  const geo = new Map<Modell, THREE.BufferGeometry>(MODELLE.map((m) => [m, modellBauen(m)]));
  const laub = new Set<Modell>(['baum0', 'baum1', 'baum2', 'tanne', 'palme', 'kornfeld', 'gewuerzfeld']);
  const schwarm = new Map<Modell, Schwarm>();
  const S = (m: Modell) => { let s = schwarm.get(m); if (!s) schwarm.set(m, (s = new Schwarm(szene, geo.get(m)!, laub.has(m) ? w3.laub : w3.ding, m !== 'pfeil' && m !== 'ruf'))); return s; };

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
  const geistNetz = new THREE.Mesh(geo.get('haus0a')!, geistStoff);
  geistNetz.visible = false; geistNetz.renderOrder = 5;
  const kachel = (deck: number) => new THREE.InstancedMesh(new THREE.PlaneGeometry(FELD * 0.94, FELD * 0.94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: deck, depthWrite: false, toneMapped: false }), 420);
  const kacheln = kachel(0.45);
  kacheln.frustumCulled = false; kacheln.renderOrder = 4; kacheln.count = 0;
  const ringStoff = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2), ringStoff);
  ring.visible = false; ring.renderOrder = 4;
  szene.add(geistNetz, kacheln, ring);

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
  const baeume: { feld: number; in: Schwarm; mat: THREE.Matrix4 }[] = [];
  /** Wald in Stücken von zwölf Feldern: Was nicht im Bild ist, wird gar nicht erst gezeichnet. */
  const wald = new Map<string, Schwarm>();
  const waldstueck = (m: Modell, x: number, y: number) => { const k = `${m}${Math.floor(x / 12)},${Math.floor(y / 12)}`; let q = wald.get(k); if (!q) wald.set(k, (q = new Schwarm(szene, geo.get(m)!, w3.laub, true, 32, true))); return q; };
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
      const m: Modell = sued ? (c > 0.35 ? 'palme' : 'baum2') : f === 'berg' || inselAn(x, y) === 1 ? (c > 0.3 ? 'tanne' : 'baum1') : c > 0.8 ? 'tanne' : (['baum0', 'baum1', 'baum0', 'baum2'] as const)[Math.floor(c * 5) % 4]!;
      const [px, pz] = [x + 0.25 + a * 0.5 + (n > 1 ? (k - 0.5) * 0.4 : 0), y + 0.2 + b * 0.6];
      baeume.push({ feld: i, in: waldstueck(m, x, y), mat: stell(px * FELD, hoehe(px, pz) - 0.05, pz * FELD, a * 6, 0.85 + b * 0.5).clone() });
    }
  }

  let fassung = -1;
  /** Wann ein Gebäude zum ersten Mal zu sehen war: Neue wachsen kurz aus dem Boden. */
  const geboren = new Map<string, number>();
  let zeit = 0;
  let waechst = 0;
  let ersteRunde = true;
  let hausWege: number[][] = [];
  const fest = MODELLE.filter((m) => !['fluegel', 'mann', 'frau', 'karren', 'ladung', 'schiff', 'haendlerschiff', 'boot', 'treibgut', 'pfeil', 'ruf', 'schaf', 'baum0', 'baum1', 'baum2', 'tanne', 'palme'].includes(m));

  function aufbauen(w: Welt, a: Abgeleitet) {
    for (const m of fest) S(m).leeren();
    for (const q of wald.values()) q.leeren();
    for (const b of baeume) if (!a.belegt[b.feld] && !w.wege.has(b.feld)) b.in.dazu(b.mat);
    for (const q of wald.values()) q.fertig();
    const da = new Set<string>();
    waechst = 0;
    for (const b of w.bauten) {
      const key = `${b.id}-${b.stufe}`;
      da.add(key);
      if (!geboren.has(key)) geboren.set(key, ersteRunde ? -9 : zeit);
      const alter = Math.min(1, (zeit - geboren.get(key)!) / 0.45);
      if (alter < 1) waechst++;
      const s = ruhig || alter >= 1 ? 1 : 1 - Math.pow(1 - alter, 3) + Math.sin(alter * Math.PI) * 0.12;
      const m = mitte(b);
      S(modellFuer(b.art, b.stufe, b.id)).dazu(stell(m.x * FELD, 0, m.y * FELD, 0, 0.7 + 0.3 * Math.min(1, s), Math.max(0.02, s)));
    }
    for (const k of geboren.keys()) if (!da.has(k)) geboren.delete(k);
    a.gebiet.forEach((id, i) => {
      const b = id ? a.finde.get(id) : undefined;
      if (b?.art === 'hof' || b?.art === 'plantage') S(b.art === 'hof' ? 'kornfeld' : 'gewuerzfeld').dazu(stell(((i % N) + 0.5) * FELD, 0, (Math.floor(i / N) + 0.5) * FELD, b.art === 'hof' && b.id % 2 ? Math.PI / 2 : 0));
    });
    for (const m of fest) S(m).fertig();
    ersteRunde = false;
  }
  function wegeAufbauen(w: Welt, a: Abgeleitet) {
    strasse.geometry.dispose();
    strasse.geometry = strassenBauen(w.wege);
    hausWege = w.bauten.flatMap((b) => {
      const t = a.tuer.get(b.id);
      if (b.art !== 'haus' || t === undefined) return [];
      const weg = [t];
      while (a.weit[weg[weg.length - 1]!]! > 0 && weg.length < 60) weg.push(a.naechstes[weg[weg.length - 1]!]!);
      return weg.length > 2 ? [weg] : [];
    });
  }
  /** Stelle auf einem Weg von Feld zu Feld, mit Blickrichtung. `seite` hält Fußgänger am Rand. */
  function aufWeg(weg: readonly number[], t: number, zurueck: boolean, seite: number) {
    const i = Math.max(0, Math.min(weg.length - 2, Math.floor(t)));
    const [p, q] = [weg[i]!, weg[i + 1] ?? weg[i]!];
    const k = weg.length < 2 ? 0 : Math.max(0, Math.min(1, t - i));
    const [dx, dy] = [(q % N) - (p % N), Math.floor(q / N) - Math.floor(p / N)];
    const r = zurueck ? -1 : 1;
    const [x, y] = [(p % N) + 0.5 + dx * k - dy * r * seite, Math.floor(p / N) + 0.5 + dy * k + dx * r * seite];
    return stell(x * FELD, Math.min(0, hoehe(x, y)) + 0.08, y * FELD, Math.atan2(dx * r, dy * r), 1.15);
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
    const was: Modell[] = ['fluegel', 'mann', 'frau', 'karren', 'ladung', 'schiff', 'haendlerschiff', 'boot', 'treibgut', 'pfeil', 'ruf', 'schaf'];
    for (const m of was) S(m).leeren();
    let puff = 0;
    for (const b of w.bauten) {
      const m = mitte(b);
      const laeuft = !b.pause && a.tuer.has(b.id);
      if (b.art === 'muehle') { Q.setFromEuler(new THREE.Euler(0, 0, ruhig ? 0.4 : (laeuft ? zeit * 0.7 : 0.4) + b.id)); S('fluegel').dazu(M.compose(P.set(m.x * FELD, 5.3, m.y * FELD + 1.75), Q, G.set(1, 1, 1))); }
      if (b.karre) { S('karren').dazu(aufWeg(b.karre.weg, Math.max(0, b.karre.weit), b.karre.heim, 0.14)); if (b.karre.ladung > 0 || Object.values(b.karre.rein).some((n) => n! > 0)) S('ladung').dazu(M); }
      const r = RAUCH[b.art];
      if (r && laeuft && !ruhig) for (let k = 0; k < 4 && puff < 160; k++) { const t = (zeit * 0.22 + k / 4 + b.id * 0.37) % 1; rauch.setMatrixAt(puff++, stell(m.x * FELD + r[0] + t * 1.6, r[1] + t * 3.2, m.y * FELD + r[2], 0, (0.22 + t * 0.75) * Math.min(1, (1 - t) * 2.5))); }
      const h = (HOEHEN[b.art] ?? 5) + 1.6;
      const auf = ruhig ? 0 : Math.sin(zeit * 3 + b.id) * 0.22;
      if (!a.tuer.has(b.id) && !BAU[b.art].ohneWeg) S('ruf').dazu(stell(m.x * FELD, h + auf, m.y * FELD, Math.PI / 4, 1.3));
      else if (bereit(w, a, b)) S('pfeil').dazu(stell(m.x * FELD, h + (b.stufe > 0 ? 2.4 : 0) + auf, m.y * FELD, 0.67, 1.25));
      if (b.art === 'fischer' && laeuft) { const f: number[] = []; gebietFelder('fischer', b.x, b.y, (i) => { if (KARTE.tiefe[i]! < -1.6) f.push(i); }); if (f.length) { const i = f[b.id % f.length]!; const t = ruhig ? 0 : zeit * 0.12 + b.id; S('boot').dazu(schaukeln(`b${b.id}`, (i % N) + 0.5 + Math.cos(t) * 0.7, Math.floor(i / N) + 0.5 + Math.sin(t) * 0.7, Math.PI - t, dt)); } }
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
      S(i % 2 ? 'frau' : 'mann').dazu(aufWeg(weg, t < lang ? t : lang * 2 - t, t >= lang, 0.27));
    }
    for (const s of w.schiffe) {
      const p = s.nach > 0 ? routeFuer(a, s.von, s.nach) : [];
      const o = p.length > 1 ? seePos(p, s.weit) : null;
      const h = a.hafen[0];
      const i = w.schiffe.indexOf(s);
      if (o && (s.laeuft || s.weit > 0)) S('schiff').dazu(schaukeln(s.name, o.x + (s.weit < 2 ? i * 1.2 * (1 - s.weit / 2) : 0), o.y, o.w + (s.heim ? Math.PI : 0), dt));
      else if (h != null) S('schiff').dazu(schaukeln(s.name, (h % N) + 0.5 + i * 1.6, Math.floor(h / N) + 0.8, Math.PI / 2, dt));
    }
    // Der Händler kommt aus dem Süden und fährt auch wieder dorthin.
    const h = a.hafen[0];
    if (h != null) {
      const [hx, hy] = [(h % N) + 0.5 - 2.6, Math.floor(h / N) + 1.6];
      const z = w.haendler;
      const weit = z.da ? 0 : z.zeit < 12 ? z.zeit / 12 : z.zeit > 68 ? (80 - z.zeit) / 12 : 1.01;
      if (weit <= 1) { const k = weit * weit; haendlerWeg = { x: hx + k * 26, y: hy + k * 30, w: weit < 0.02 ? Math.PI / 2 : z.zeit < 12 ? Math.atan2(-26, -30) : Math.atan2(26, 30) }; S('haendlerschiff').dazu(schaukeln('haendler', haendlerWeg.x, haendlerWeg.y, haendlerWeg.w, dt, 1.12)); }
    }
    if (w.treibgut) { const i = w.treibgut.feld; S('treibgut').dazu(schaukeln('gut', (i % N) + 0.5, Math.floor(i / N) + 0.5, zeit * 0.3, dt, 1.7)); S('pfeil').dazu(stell(((i % N) + 0.5) * FELD, 3.2 + (ruhig ? 0 : Math.sin(zeit * 3) * 0.2), (Math.floor(i / N) + 0.5) * FELD, 0.67, 0.95)); M.compose(P.set(((i % N) + 0.5) * FELD, 3.4, (Math.floor(i / N) + 0.5) * FELD), Q.setFromEuler(new THREE.Euler(Math.PI, 0, 0)), G.set(1, 1, 1)); }
    for (const m of was) S(m).fertig();
    rauch.count = puff; rauch.instanceMatrix.needsUpdate = true;
  }

  const FARBE = new THREE.Color();
  let geistMerk = '';
  function vorschau(a: Abgeleitet, g: Geist, gewaehlt: Bau | null) {
    const b = g ?? gewaehlt;
    const merk = g ? `${g.art}${g.x},${g.y},${g.ok},${g.felder?.join() ?? ''},${g.start?.length ?? 0},${a.fassung}` : gewaehlt ? `w${gewaehlt.id},${a.fassung}` : '';
    if (merk === geistMerk) return;
    geistMerk = merk;
    geistNetz.visible = !!g && g.art !== 'weg'; ring.visible = false;
    let n = 0;
    const auf = (i: number, f: string) => { if (n >= 420) return; const [x, y] = [(i % N) + 0.5, Math.floor(i / N) + 0.5]; kacheln.setMatrixAt(n, stell(x * FELD, Math.max(MEER, hoehe(x, y)) + 0.16, y * FELD)); kacheln.setColorAt(n++, FARBE.set(f)); };
    if (b) {
      const m = mitte(b);
      if (g && g.art !== 'weg') {
        geistNetz.geometry = geo.get(modellFuer(g.art, 0, 0))!;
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
        kiste.min.set(b.x * FELD, -1, b.y * FELD); kiste.max.set((b.x + q.b) * FELD, (HOEHEN[b.art] ?? 4) * 0.8, (b.y + q.t) * FELD);
        if (strahl.ray.intersectBox(kiste, wo)) { const d = wo.distanceTo(strahl.ray.origin); if (d < nah) { nah = d; bau = b; } }
      }
      const g = w.treibgut?.feld;
      const treibgut = g !== undefined && strahl.ray.distanceToPoint(wo.set(((g % N) + 0.5) * FELD, 1, (Math.floor(g / N) + 0.5) * FELD)) < 3.4;
      return { x: p.x / FELD, y: p.z / FELD, bau, treibgut };
    },
    /** Kleine Bilder für das Baumenü: dieselben Modelle wie im Spiel, einmal beim Laden fotografiert. */
    bilder() {
      const r: Partial<Record<Art, string>> = {};
      const studio = new THREE.Scene();
      const licht = new THREE.DirectionalLight(0xffefd6, 3); licht.position.set(-3, 6, 4);
      studio.add(licht, new THREE.HemisphereLight(0xe4f0ff, 0xa89878, 1.9));
      const auge = new THREE.PerspectiveCamera(26, 1, 1, 200);
      const blatt = document.createElement('canvas'); blatt.width = blatt.height = 168;
      const stift = blatt.getContext('2d')!;
      renderer.setPixelRatio(1); renderer.setSize(168, 168, false); renderer.setClearColor(0, 0);
      const netz = new THREE.Mesh(geo.get('haus0a')!, w3.ding); studio.add(netz);
      const extra = new THREE.Mesh(geo.get('fluegel')!, w3.ding); extra.position.set(0, 5.3, 1.75); studio.add(extra);
      for (const art of Object.keys(BAU) as Art[]) {
        if (art === 'weg') continue;
        netz.geometry = geo.get(modellFuer(art, art === 'leuchtturm' ? 4 : 0))!; extra.visible = art === 'muehle';
        netz.geometry.computeBoundingBox();
        const k = netz.geometry.boundingBox!;
        const h = Math.max(1, k.max.y); const gr = Math.max(BAU[art].b, BAU[art].t) * FELD;
        const weit = Math.max(gr * 2.55, h * 2.75);
        auge.position.set(0, h * 0.4, 0).addScaledVector(P.set(0.6, 0.62, 0.8).normalize(), weit); auge.lookAt(0, h * 0.38, 0);
        renderer.render(studio, auge);
        stift.clearRect(0, 0, 168, 168); stift.drawImage(renderer.domElement, 0, 0);
        r[art] = blatt.toDataURL('image/png');
      }
      return r;
    },
    feuerwerk() { feuer = 0; },
    aufraeumen() {
      nach.aufraeumen(); meer.aufraeumen(); w3.aufraeumen();
      for (const g of geo.values()) g.dispose();
      for (const s of [...schwarm.values(), ...wald.values()]) s.netz.dispose();
      for (const s of [w3.haus, w3.ding, w3.laub, w3.gras]) s.dispose();
      land.geometry.dispose(); strasse.geometry.dispose(); kugel.dispose(); sonne.shadow.map?.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
