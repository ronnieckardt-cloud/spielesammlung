import * as THREE from 'three';
import { FIGUR_HOEHE, type Zone } from './welt';
import type { Spieler } from './logik';
import type { Auto } from './fahrzeug';
import { KURIER_RINGE } from './kurier';
import { autoBauen, ringeBauen, spurenBauen } from './auto3d';
import { nachbearbeitungBauen } from '../games/laufen/effekte';
import { kulisseBauen } from './kulisse';

/**
 * Florianville — die Darstellung.
 *
 * **Nur diese Datei, `auto3d.ts` und `kulisse.ts` kennen three.js.** Wird von
 * `AbenteuerSeite.tsx` nachgeladen und landet dadurch im selben `three`-
 * Brocken wie Dash City; wer nur Snake Rush spielt, lädt weiterhin nichts
 * davon. Enthält **keine** Spielregeln — sie bekommt einen `Spieler` und
 * eine `Zone` gereicht und stellt sie dar.
 *
 * ## Der Cartoon-Stil
 *
 * Drei Griffe machen den Unterschied zwischen „3-D-Szene" und „Cartoon":
 *
 * 1. **`MeshToonMaterial` statt Phong.** Es schattiert in Stufen statt
 *    stufenlos — genau das, was eine gezeichnete Figur von einer gerenderten
 *    unterscheidet. Kostet nichts extra.
 * 2. **Konturlinien über die umgestülpte Hülle.** Jede Figur bekommt eine
 *    zweite, minimal größere Kopie mit `side: BackSide` in Dunkel. Von außen
 *    sieht man davon nur den Rand — eine echte Zeichenkontur, ohne einen
 *    zweiten Renderdurchgang. Nur an Figuren, nicht an Häusern: An zwanzig
 *    Gebäuden wäre es doppelte Zeichenlast für eine Wirkung, die dort niemand
 *    vermisst.
 * 3. **Kräftige Farben und viel Grundhelligkeit.** Cartoons haben keine
 *    tiefen Schatten; ein dunkles Bild sieht nach Realismus aus, auch wenn
 *    die Formen rund sind.
 */

const HIMMEL_OBEN = 0x2f8fe0;
const HIMMEL_UNTEN = 0xbfe9ff;
const GRAS = 0x6fb84a;
const ASPHALT = 0x6b6f77;
const GEHWEG = 0xc9c6bd;

/** Alles rund ums Fahren, was gezeichnet werden muss. */
export type Fahrsicht = {
  auto: Auto;
  imAuto: boolean;
  /** Index des nächsten Kurier-Rings, oder `null`, wenn keine Tour läuft. */
  ring: number | null;
};

export type Szene = {
  zeichnen: (
    spieler: Spieler,
    dt: number,
    eingesammelt: ReadonlySet<string>,
    werkzeugeDa: ReadonlySet<string>,
    marker: Readonly<Record<string, string | null>>,
    fahrt: Fahrsicht,
  ) => void;
  groesseAendern: (breite: number, hoehe: number) => void;
  aufraeumen: () => void;
};

/** Legt eine Kontur um ein Netz — die umgestülpte, leicht größere Hülle. */
function kontur(netz: THREE.Mesh, staerke = 1.06): THREE.Mesh {
  const rand = new THREE.Mesh(
    netz.geometry,
    new THREE.MeshBasicMaterial({ color: 0x1a1430, side: THREE.BackSide }),
  );
  rand.scale.setScalar(staerke);
  netz.add(rand);
  return rand;
}

/**
 * Eine Cartoon-Figur aus Grundkörpern.
 *
 * Bewusst **großer Kopf, kurze Beine** — die klassischen Cartoon-Proportionen.
 * Bei realistischen Proportionen wirkt eine Figur aus Kugeln und Zylindern
 * wie eine Schaufensterpuppe; mit einem Kopf auf einem Drittel der Körperhöhe
 * wirkt dieselbe Figur gezeichnet.
 */
function figurBauen(farben: {
  haut: number;
  oben: number;
  unten: number;
  haar: number;
}): {
  gruppe: THREE.Group;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  beinL: THREE.Object3D;
  beinR: THREE.Object3D;
  kopf: THREE.Object3D;
} {
  const gruppe = new THREE.Group();
  const stoff = (farbe: number) => new THREE.MeshToonMaterial({ color: farbe });

  const mHaut = stoff(farben.haut);
  const mOben = stoff(farben.oben);
  const mUnten = stoff(farben.unten);
  const mHaar = stoff(farben.haar);
  const mSchuh = stoff(0x2b3145);
  const mAuge = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mPupille = new THREE.MeshBasicMaterial({ color: 0x1a1430 });

  // Rumpf: Zylinder mit gerader Unterkante — keine Wulst an der Hüfte.
  const rumpf = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.5, 16), mOben);
  rumpf.position.y = 0.86;
  gruppe.add(rumpf);
  kontur(rumpf, 1.08);

  const huefte = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.2, 14), mUnten);
  huefte.position.y = 0.6;
  gruppe.add(huefte);

  // Kopf: groß, das ist der ganze Cartoon-Trick.
  const kopf = new THREE.Group();
  kopf.position.y = 1.34;
  gruppe.add(kopf);

  const schaedel = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), mHaut);
  kopf.add(schaedel);
  kontur(schaedel, 1.07);

  const haar = new THREE.Mesh(
    new THREE.SphereGeometry(0.312, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.1),
    mHaar,
  );
  haar.position.y = 0.02;
  kopf.add(haar);

  // Augen: große weiße Kugeln mit Pupille — das Gesicht macht die Figur.
  for (const seite of [-1, 1]) {
    const auge = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), mAuge);
    auge.position.set(seite * 0.115, 0.03, 0.245);
    auge.scale.set(1, 1.15, 0.6);
    kopf.add(auge);
    const pupille = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mPupille);
    pupille.position.set(seite * 0.12, 0.02, 0.295);
    pupille.scale.set(1, 1.1, 0.5);
    kopf.add(pupille);
  }

  const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.1, 10), mHaut);
  hals.position.y = 1.13;
  gruppe.add(hals);

  const schulter = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.24, 4, 12), mOben);
  schulter.rotation.z = Math.PI / 2;
  schulter.position.y = 1.06;
  gruppe.add(schulter);

  const armGeo = new THREE.CapsuleGeometry(0.078, 0.26, 4, 10);
  const beinGeo = new THREE.CapsuleGeometry(0.095, 0.22, 4, 10);
  const handGeo = new THREE.SphereGeometry(0.085, 10, 8);
  const schuhGeo = new THREE.BoxGeometry(0.19, 0.1, 0.28);

  const glied = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    laenge: number,
  ) => {
    const dreh = new THREE.Object3D();
    dreh.position.set(x, y, 0);
    const teil = new THREE.Mesh(geo, mat);
    teil.position.y = -laenge / 2;
    dreh.add(teil);
    kontur(teil, 1.1);
    gruppe.add(dreh);
    return dreh;
  };

  const armL = glied(armGeo, mHaut, -0.27, 1.06, 0.42);
  const armR = glied(armGeo, mHaut, 0.27, 1.06, 0.42);
  for (const arm of [armL, armR]) {
    const hand = new THREE.Mesh(handGeo, mHaut);
    hand.position.y = -0.4;
    arm.add(hand);
  }

  const beinL = glied(beinGeo, mUnten, -0.12, 0.55, 0.4);
  const beinR = glied(beinGeo, mUnten, 0.12, 0.55, 0.4);
  for (const bein of [beinL, beinR]) {
    const schuh = new THREE.Mesh(schuhGeo, mSchuh);
    schuh.position.set(0, -0.5, 0.04);
    bein.add(schuh);
  }

  return { gruppe, armL, armR, beinL, beinR, kopf };
}

export function szeneBauen(leinwand: HTMLCanvasElement, zone: Zone, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  // Neutral statt ACES: Die filmische Kurve wäscht kräftige Farben aus, und ein
  // Cartoon lebt von ihnen.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.18;

  const szene = new THREE.Scene();

  // Himmel als Verlauf — dieselbe Machart wie in Dash City.
  const himmelLeinwand = document.createElement('canvas');
  himmelLeinwand.width = 4;
  himmelLeinwand.height = 256;
  const hs = himmelLeinwand.getContext('2d')!;
  // Bildmitte = Horizont: Der Verlauf läuft nur über die obere Hälfte.
  const v = hs.createLinearGradient(0, 40, 0, 126);
  v.addColorStop(0, `#${HIMMEL_OBEN.toString(16).padStart(6, '0')}`);
  v.addColorStop(1, `#${HIMMEL_UNTEN.toString(16).padStart(6, '0')}`);
  hs.fillStyle = v;
  hs.fillRect(0, 0, 4, 256);
  const himmel = new THREE.CanvasTexture(himmelLeinwand);
  himmel.colorSpace = THREE.SRGBColorSpace;
  /*
   * Eine Kuppel statt `scene.background`: Der Hintergrund klebt am Bildschirm,
   * sein heller Streifen lag dadurch je nach Kameraneigung über oder unter
   * dem Horizont. Auf der Kuppel liegt er immer genau dort.
   */
  himmel.wrapT = THREE.ClampToEdgeWrapping;
  const kuppel = new THREE.Mesh(
    new THREE.SphereGeometry(190, 24, 24),
    new THREE.MeshBasicMaterial({ map: himmel, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  szene.add(kuppel);
  /*
   * Dunst schon ab 34 Metern, dicht bei 72. Das Viertel ist nur 44 Meter
   * groß — ein weiter Dunst hätte gar nichts zu tun, und man sähe statt
   * eines Horizonts die **Kante der Bodenfläche** als harten Strich. Genau
   * das war beim ersten Blick auf dem iPhone zu sehen.
   */
  szene.fog = new THREE.Fog(HIMMEL_UNTEN, 34, 72);

  /*
   * **66° statt 58 — nachgerechnet, nicht geschätzt.**
   *
   * Das senkrechte Sichtfeld ist bei einem Hochformat-Handy nicht das
   * Maß, auf das es ankommt. Bei Seitenverhältnis 0,68 bleiben von 58°
   * senkrecht nur 20,6° **waagerecht** übrig — und die nächste Hausecke
   * lag bei 23°. Zwei Grad zu weit, und die ganze Straße war leer.
   * 66° ergeben 24,6° waagerecht; damit stehen die Häuser im Bild.
   */
  const kamera = new THREE.PerspectiveCamera(66, 1, 0.1, 240);

  /*
   * Cartoon-Licht: viel Grundhelligkeit, eine klare Sonne, kaum Schatten.
   * Ein Zeichentrickbild hat keine tiefen Schatten — mit realistischer
   * Beleuchtung sähe dieselbe Szene sofort nach Rendering aus statt nach
   * Zeichnung.
   */
  szene.add(new THREE.HemisphereLight(0xeaf4ff, 0x9ab06a, 2));
  const sonne = new THREE.DirectionalLight(0xfff0d0, 2.6);
  /*
   * Die Sonne steht **links vorn** (Südwesten), nicht hinter den Häusern: Die
   * Kamera schaut immer nach Norden, sieht also immer die Südseiten. Stünde
   * die Sonne im Norden, lägen genau die Wände im Schatten, die man sieht.
   */
  sonne.position.set(-22, 38, 20);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  const sk = sonne.shadow.camera;
  sk.left = sk.bottom = -34;
  sk.right = sk.top = 34;
  sk.near = 5;
  sk.far = 110;
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  szene.add(sonne);

  const toon = (farbe: number | string) => new THREE.MeshToonMaterial({ color: farbe });

  /*
   * Leuchten, Farbabstimmung und Vignette — derselbe Baustein wie bei Dash City
   * und Flow MTB. Er misst die Bildzeit und schaltet auf schwachen Geräten von
   * selbst zurück; echte Schatten gibt es nur auf der höchsten Stufe.
   */
  const nach = nachbearbeitungBauen(
    renderer, szene, kamera, (stufe) => { sonne.castShadow = stufe >= 3; }, ruhig, '__stadtQualitaet',
    { staerke: 0.35, schwelle: 1.7 },
  );

  // --- Boden ---
  // Deutlich größer als die Zone: Die Kante muss weit hinter dem Dunst liegen.
  const wiese = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon(GRAS));
  wiese.rotation.x = -Math.PI / 2;
  szene.add(wiese);

  for (const s of zone.strassen) {
    const strasse = new THREE.Mesh(new THREE.PlaneGeometry(s.breite, s.tiefe), toon(ASPHALT));
    strasse.rotation.x = -Math.PI / 2;
    strasse.position.set(s.x, 0.02, s.z);
    szene.add(strasse);
    // Gehweg als heller Rand ringsum, minimal tiefer.
    const weg = new THREE.Mesh(
      new THREE.PlaneGeometry(s.breite + 2.4, s.tiefe + 2.4),
      toon(GEHWEG),
    );
    weg.rotation.x = -Math.PI / 2;
    weg.position.set(s.x, 0.01, s.z);
    szene.add(weg);
  }

  /*
   * Alles, was zwischen Kamera und Figur stehen kann. Wird unten für den
   * Sichtstrahl gebraucht — Zäune und Mülltonnen sind zu niedrig, um die
   * Sicht zu nehmen, und bleiben deshalb draußen.
   */
  const sichtblocker: THREE.Object3D[] = [];

  // --- Häuser ---
  for (const h of zone.haeuser) {
    const wand = new THREE.Mesh(new THREE.BoxGeometry(h.breite, h.hoehe, h.tiefe), toon(h.farbe));
    wand.position.set(h.x, h.hoehe / 2, h.z);
    szene.add(wand);
    sichtblocker.push(wand);

    // Satteldach als flache Pyramide. Vier Seiten, um 45° gedreht, damit
    // die Kanten auf den Hausecken sitzen.
    const dach = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(h.breite, h.tiefe) * 0.78, 2.2, 4),
      toon(h.dachfarbe),
    );
    dach.position.set(h.x, h.hoehe + 1.1, h.z);
    dach.rotation.y = Math.PI / 4;
    szene.add(dach);

  }

  const kulisse = kulisseBauen(szene, zone);
  sichtblocker.push(...kulisse.sichtblocker);

  // --- Laternen ---
  const mastGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8);
  const lampeGeo = new THREE.SphereGeometry(0.28, 10, 8);
  for (const l of zone.laternen) {
    const mast = new THREE.Mesh(mastGeo, toon(0x46505c));
    mast.position.set(l.x, 2.3, l.z);
    szene.add(mast);
    const lampe = new THREE.Mesh(lampeGeo, new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
    lampe.position.set(l.x, 4.7, l.z);
    szene.add(lampe);
  }

  // --- Sammelstücke ---
  const sternForm = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const w = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.34 : 0.15;
    const px = Math.cos(w) * r;
    const py = Math.sin(w) * r;
    if (i === 0) sternForm.moveTo(px, py);
    else sternForm.lineTo(px, py);
  }
  sternForm.closePath();
  const sternGeo = new THREE.ExtrudeGeometry(sternForm, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 1,
  });
  const sternStoff = new THREE.MeshToonMaterial({ color: 0xffc93c, emissive: 0x6b4e00 });
  const sterne = new Map<string, THREE.Mesh>();
  for (const s of zone.sammelstuecke) {
    const stern = new THREE.Mesh(sternGeo, sternStoff);
    stern.position.set(s.x, s.y, s.z);
    kontur(stern, 1.12);
    szene.add(stern);
    sterne.set(s.id, stern);
  }

  /*
   * --- Kurts Werkzeug ---
   *
   * Bewusst **kein** Stern: Missionsgegenstände müssen sich auf einen Blick
   * von Sammelkram unterscheiden. Ein rotes Kästchen mit Kontur, deutlich
   * kleiner und ohne Drehung — es liegt herum, es schwebt nicht.
   */
  const werkzeugGeo = new THREE.BoxGeometry(0.42, 0.26, 0.42);
  const werkzeugStoff = new THREE.MeshToonMaterial({ color: 0xe8452f });
  const werkzeuge = new Map<string, THREE.Mesh>();
  for (const w of zone.werkzeuge) {
    const netz = new THREE.Mesh(werkzeugGeo, werkzeugStoff);
    netz.position.set(w.x, w.y, w.z);
    netz.rotation.y = w.x * 0.7;
    kontur(netz, 1.14);
    netz.visible = false;
    szene.add(netz);
    werkzeuge.set(w.id, netz);
  }

  /*
   * --- Missionszeichen über den Köpfen ---
   *
   * Ein Schild, das **immer zur Kamera schaut**. Ohne das Nachdrehen wäre
   * es aus der Seitenansicht ein Strich — und genau dann braucht man es,
   * wenn man von der Seite kommt.
   *
   * Die drei Zeichen sind Formen, keine Farben (`!`, `?`, Haken): dieselbe
   * Regel wie überall im Projekt.
   */
  const markerBilder = new Map<string, THREE.Texture>();
  for (const zeichen of ['!', '?', '✓']) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffd23c';
    g.beginPath();
    g.arc(32, 32, 27, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#1a1430';
    g.stroke();
    g.fillStyle = '#1a1430';
    g.font = 'bold 42px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(zeichen, 32, 35);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    markerBilder.set(zeichen, t);
  }
  const markerGeo = new THREE.PlaneGeometry(0.7, 0.7);

  // --- NPCs ---
  const NPC_FARBEN: Record<string, Parameters<typeof figurBauen>[0]> = {
    nachbarin: { haut: 0xf2c19b, oben: 0xe86a92, unten: 0x51406b, haar: 0xa8452c },
    mechaniker: { haut: 0xd8a171, oben: 0x4f6f9c, unten: 0x3a4257, haar: 0x2f2a26 },
    leo: { haut: 0xf6c9a0, oben: 0x3fbf7f, unten: 0xd9541e, haar: 0x4a2f1c },
    paula: { haut: 0xc98d62, oben: 0xffb52e, unten: 0x2f6f73, haar: 0x1f1a24 },
  };
  const npcs = zone.npcs.map((n) => {
    const f = figurBauen(NPC_FARBEN[n.id] ?? NPC_FARBEN.leo!);
    f.gruppe.position.set(n.x, 0, n.z);
    f.gruppe.rotation.y = -n.blick + Math.PI / 2;
    szene.add(f.gruppe);

    const schild = new THREE.Mesh(
      markerGeo,
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }),
    );
    schild.position.set(n.x, 2.5, n.z);
    schild.visible = false;
    szene.add(schild);

    return { platz: n, teile: f, schild };
  });

  // --- Der Spieler ---
  const held = figurBauen({ haut: 0xf6c9a0, oben: 0x3aa0ff, unten: 0x2b3f7a, haar: 0x6b3f1e });
  szene.add(held.gruppe);

  const wagen = autoBauen();
  szene.add(wagen.gruppe);
  const spuren = spurenBauen();
  szene.add(spuren.gruppe);
  const ringe = ringeBauen(KURIER_RINGE);
  szene.add(ringe.gruppe);

  /*
   * Schatten bekommt und wirft alles Gezeichnete — außer den Konturen und
   * Leuchtflächen (`MeshBasicMaterial`), die sonst doppelt schatteten. Flache
   * Ebenen empfangen nur.
   */
  szene.traverse((teil) => {
    const netz = teil as THREE.Mesh;
    if (!netz.isMesh || !(netz.material instanceof THREE.MeshToonMaterial)) return;
    netz.receiveShadow = true;
    netz.castShadow = netz.geometry.type !== 'PlaneGeometry';
  });

  // Bodenschatten — ein weicher Fleck direkt unter den Füßen. Er bleibt neben
  // dem echten Schatten, weil er im Sprung zeigt, **wo man landet**.
  const schattenLeinwand = document.createElement('canvas');
  schattenLeinwand.width = 64;
  schattenLeinwand.height = 64;
  const ss = schattenLeinwand.getContext('2d')!;
  const sv = ss.createRadialGradient(32, 32, 0, 32, 32, 32);
  sv.addColorStop(0, 'rgba(0,0,0,0.35)');
  sv.addColorStop(1, 'rgba(0,0,0,0)');
  ss.fillStyle = sv;
  ss.fillRect(0, 0, 64, 64);
  const schattenBild = new THREE.CanvasTexture(schattenLeinwand);
  const schattenStoff = new THREE.MeshBasicMaterial({
    map: schattenBild,
    transparent: true,
    depthWrite: false,
  });
  const schatten = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), schattenStoff);
  schatten.rotation.x = -Math.PI / 2;
  szene.add(schatten);

  /*
   * Der Sichtstrahl von der Figur zur Kamera.
   *
   * **Ohne ihn steht irgendwann ein Baum im Bild und die Figur ist weg** —
   * beim ersten Durchgang auf dem iPhone genau so passiert. Bei einer
   * Kamera mit fester Richtung ist das kein Randfall, sondern der
   * Normalfall: Man läuft zwangsläufig hinter Dinge.
   *
   * Die Lösung ist die übliche: Trifft der Strahl etwas, rückt die Kamera
   * bis kurz davor auf. Sie kommt dadurch näher heran, statt durchs Holz zu
   * schauen — und rückt von allein wieder zurück, sobald die Sicht frei ist.
   */
  const strahl = new THREE.Raycaster();
  const nachKamera = new THREE.Vector3();
  const vonFigur = new THREE.Vector3();

  let laufzeit = 0;
  let schrittPhase = 0;
  /** 0 = zu Fuß, 1 = im Auto — die Kamera gleitet dazwischen. */
  let weit = 0;


  // Die Kamera folgt gedämpft — hart mitzuziehen wirkt hektisch.
  const kameraZiel = new THREE.Vector3(zone.spawn.x, 1.4, zone.spawn.z);

  const zeichnen = (
    spieler: Spieler,
    dt: number,
    eingesammelt: ReadonlySet<string>,
    werkzeugeDa: ReadonlySet<string>,
    markerProNpc: Readonly<Record<string, string | null>>,
    fahrt: Fahrsicht,
  ) => {
    laufzeit += dt;
    kuppel.position.set(kamera.position.x, 0, kamera.position.z);
    spuren.zeigen(fahrt.auto, dt, fahrt.imAuto);
    kulisse.bewegen(laufzeit);
    wagen.zeigen(fahrt.auto, dt);
    ringe.zeigen(fahrt.ring, laufzeit, fahrt.imAuto ? fahrt.auto : null);
    held.gruppe.visible = !fahrt.imAuto;

    // --- Figur ---
    held.gruppe.position.set(spieler.x, spieler.y, spieler.z);
    // Weltwinkel in Modellwinkel: Das Modell schaut in +z, `blick` misst ab
    // +x gegen den Uhrzeigersinn.
    held.gruppe.rotation.y = -spieler.blick + Math.PI / 2;

    const laeuft = spieler.tempo > 0.2 && spieler.amBoden;
    // Die Phase läuft weiter, nur ihr Tempo ändert sich — sonst springen die
    // Beine bei jedem Tempowechsel.
    schrittPhase += dt * (6 + spieler.tempo * 1.6);
    const takt = schrittPhase;
    const schwung = laeuft ? Math.sin(takt) * Math.min(1, spieler.tempo / 5) : 0;
    held.beinL.rotation.x = spieler.amBoden ? schwung : -0.5;
    held.beinR.rotation.x = spieler.amBoden ? -schwung : 0.3;
    held.armL.rotation.x = spieler.amBoden ? -schwung * 0.8 : -2.1;
    held.armR.rotation.x = spieler.amBoden ? schwung * 0.8 : -2.1;
    // Ein leichtes Auf und Ab. Ohne das gleitet die Figur, statt zu laufen.
    held.gruppe.position.y = spieler.y + (laeuft ? Math.abs(Math.sin(takt)) * 0.05 : 0);

    schatten.visible = !fahrt.imAuto;
    schatten.position.set(spieler.x, 0.05, spieler.z);
    const hoch = Math.min(1, spieler.y / 2.5);
    schatten.scale.setScalar(1 - hoch * 0.45);
    schattenStoff.opacity = 1 - hoch * 0.6;

    // --- NPCs: leichtes Wippen, damit sie nicht wie Statuen wirken ---
    npcs.forEach((n, i) => {
      const w = Math.sin(laufzeit * 1.6 + i * 2.1) * 0.04;
      n.teile.gruppe.position.y = w;
      n.teile.kopf.rotation.y = Math.sin(laufzeit * 0.8 + i) * 0.25;

      const zeichen = markerProNpc[n.platz.id] ?? null;
      n.schild.visible = zeichen !== null;
      if (zeichen) {
        const bild = markerBilder.get(zeichen);
        const stoff = n.schild.material as THREE.MeshBasicMaterial;
        if (bild && stoff.map !== bild) {
          stoff.map = bild;
          stoff.needsUpdate = true;
        }
        // Auf und ab, damit es auffällt — und immer zur Kamera gedreht.
        n.schild.position.y = 2.5 + Math.sin(laufzeit * 2.6 + i) * 0.1;
        n.schild.quaternion.copy(kamera.quaternion);
      }
    });

    // --- Werkzeug: liegt nur da, solange die Mission es braucht ---
    for (const [id, netz] of werkzeuge) {
      netz.visible = werkzeugeDa.has(id);
    }

    // --- Sammelstücke drehen sich und schweben ---
    for (const [id, netz] of sterne) {
      const weg = eingesammelt.has(id);
      netz.visible = !weg;
      if (weg) continue;
      netz.rotation.y = laufzeit * 1.8;
      const s = zone.sammelstuecke.find((q) => q.id === id)!;
      netz.position.y = s.y + Math.sin(laufzeit * 2 + s.x) * 0.12;
    }

    /*
     * --- Kamera ---
     *
     * **Feste Blickrichtung, sie dreht sich nicht mit der Figur.**
     *
     * Der erste Entwurf ließ sie hinter der Figur mitschwenken. Das ist bei
     * kamerabezogener Steuerung richtig — hier aber ist die Steuerung
     * **weltbezogen** (Stick nach oben heißt immer Norden), und die
     * Kombination ergibt eine Rückkopplung: Die Figur dreht sich zur
     * Laufrichtung, die Kamera dreht hinterher, dadurch verschiebt sich,
     * was „oben" bedeutet — und man könnte gar nicht mehr gezielt abbiegen.
     *
     * Feste Richtung plus weltbezogener Stick ist der Griff, den
     * Abenteuerspiele mit halbhoher Kamera seit jeher benutzen: Norden
     * bleibt Norden, und die Figur dreht sich frei darin.
     */
    const glaettung = Math.min(1, dt * 6);
    /*
     * Im Auto rückt die Kamera höher und weiter weg und schaut in die
     * Fahrtrichtung voraus. Bei elf Metern je Sekunde ist Voraussicht
     * dasselbe wie Reaktionszeit.
     */
    weit += ((fahrt.imAuto ? 1 : 0) - weit) * Math.min(1, dt * 3);
    const voraus = fahrt.imAuto ? fahrt.auto.tempo * 0.28 : 0;
    const zx = spieler.x + Math.cos(spieler.blick) * voraus;
    const zz = spieler.z + Math.sin(spieler.blick) * voraus;
    kamera.position.x += (zx - kamera.position.x) * glaettung;
    kamera.position.z += (zz + 6.2 + weit * 3.6 - kamera.position.z) * glaettung;
    kamera.position.y += (spieler.y + 3.4 + weit * 4 - kamera.position.y) * glaettung;

    kameraZiel.x += (zx - kameraZiel.x) * glaettung;
    kameraZiel.y += (spieler.y + 1.55 - weit * 0.6 - kameraZiel.y) * glaettung;
    kameraZiel.z += (zz - kameraZiel.z) * glaettung;

    // Steht etwas im Weg? Dann bis kurz davor aufrücken.
    vonFigur.set(spieler.x, spieler.y + 1.3, spieler.z);
    nachKamera.copy(kamera.position).sub(vonFigur);
    const weite = nachKamera.length();
    if (weite > 0.2) {
      nachKamera.divideScalar(weite);
      strahl.set(vonFigur, nachKamera);
      strahl.far = weite;
      const treffer = strahl.intersectObjects(sichtblocker, false);
      if (treffer.length > 0) {
        // Ein halber Meter Abstand zum Hindernis, sonst schaut die Kamera
        // in die Fläche hinein und man sieht nur noch Grün.
        const nah = Math.max(1.8, treffer[0]!.distance - 0.5);
        kamera.position.copy(vonFigur).addScaledVector(nachKamera, nah);
      }
    }

    kamera.lookAt(kameraZiel);

    nach.rendern(dt, { tempo: fahrt.imAuto ? Math.max(0, fahrt.auto.tempo / 11.5 - 0.55) : 0, turbo: 0 });
  };

  const groesseAendern = (breite: number, hoehe: number) => {
    kamera.aspect = breite / hoehe;
    kamera.updateProjectionMatrix();
    nach.groesse(breite, hoehe);
  };

  const aufraeumen = () => {
    szene.traverse((teil) => {
      const netz = teil as THREE.Mesh;
      netz.geometry?.dispose();
      const m = netz.material;
      const frei = (x: THREE.Material) => {
        (x as THREE.Material & { map?: THREE.Texture | null }).map?.dispose();
        x.dispose();
      };
      if (Array.isArray(m)) m.forEach(frei);
      else if (m) frei(m as THREE.Material);
    });
    himmel.dispose();
    sonne.shadow.dispose();
    /*
     * `dispose()` allein gibt den Zeichenkontext **nicht** frei — genau
     * daran ist Dash City schon einmal gestorben („Der 3-D-Teil lässt sich
     * hier nicht starten"). Browser erlauben nur acht bis sechzehn
     * gleichzeitig, und jeder Neustart legt einen neuen an.
     */
    nach.aufraeumen();
    renderer.forceContextLoss();
    renderer.dispose();
  };

  return { zeichnen, groesseAendern, aufraeumen };
}

export const HELD_HOEHE = FIGUR_HOEHE;
