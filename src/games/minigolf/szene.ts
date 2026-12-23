import * as THREE from 'three';
import { himmelBacken } from '../../kuestenstadt/himmel';
import { schattenEinrichten } from '../laufen/licht';
import { nachbearbeitungBauen } from '../laufen/effekte';
import { oberflaechenBauen, rauschen } from '../radfahren/oberflaeche3d';
import { bahnBauen, pfeilBild } from './bahn3d';
import type { Bahn3D } from './bahn3d';
import type { Ort } from './bahnen';
import { dingeBauen } from './dinge3d';
import type { Dinge3D } from './dinge3d';
import { NEIGUNG, SICHTFELD, obereGrenze, spielAusschnitt, uebersicht } from './kamera';
import type { Ausschnitt } from './kamera';
import type { Runde } from './logik';
import { ORTE } from './orte';
import { BALL_R, boden } from './physik';
import { umlandBauen } from './umland3d';

/**
 * Mini Golf in 3-D. Nur Darstellung: Sie bekommt die Runde gereicht und zeigt sie. Die einzige Rechnung hier ist die
 * weiche Kamera; wo sie hinsoll, sagt `kamera.ts`.
 */
export type Zielen = { winkel: number; kraft: number; weg: readonly { x: number; v: number; y: number }[] } | null;
export type Szene = {
  zeichnen: (r: Runde, dt: number, zielen: Zielen) => void;
  groesse: (b: number, h: number) => void;
  funken: (art: 'jubel' | 'wasser' | 'stern' | 'staub', x: number, y: number, v: number) => void;
  pilz: (x: number, v: number) => void;
  aufraeumen: () => void;
};

/** Farbe der Schlagstärke: grün, gelb, rot. Die Zahl steht zusätzlich in der Anzeige. */
export const kraftFarbe = (k: number) => `hsl(${Math.round(130 - 130 * k)} 90% 52%)`;

export function szeneBauen(leinwand: HTMLCanvasElement, ruhig: boolean): Szene {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(SICHTFELD, 1, 0.5, 260);
  const hemi = new THREE.HemisphereLight('#ffffff', '#556644', 0.3);
  const sonne = new THREE.DirectionalLight('#ffffff', 3);
  schattenEinrichten(sonne);
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, near: 1, far: 60 });
  szene.add(hemi, sonne, sonne.target);

  const ober = oberflaechenBauen();
  const pfeil = pfeilBild();
  const rausch = (x: number, v: number) => rauschen(x / 2, v / 2, 64, 5) * 0.5 + rauschen(x / 4, v / 4, 16, 9) * 0.5;
  const bilder = { gras: ober.gras, fels: ober.fels, wasser: ober.wasser[1], pfeil };

  // --- Ball ---
  const ballBild = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 128);
    // Ein farbiges Band: Ohne Muster sähe man nicht, dass er rollt.
    g.fillStyle = '#ff5a3c';
    g.fillRect(0, 54, 256, 20);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const ballStoff = new THREE.MeshStandardMaterial({ map: ballBild, roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.06 });
  const ballGeo = new THREE.SphereGeometry(BALL_R, 36, 24);
  const ball = new THREE.Mesh(ballGeo, ballStoff);
  ball.castShadow = true;
  szene.add(ball);
  const fleckBild = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const v = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    v.addColorStop(0.45, 'rgba(255,255,255,.6)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const fleckStoff = new THREE.MeshBasicMaterial({ alphaMap: fleckBild, map: fleckBild, color: '#000000', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const flachGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const fleck = new THREE.Mesh(flachGeo, fleckStoff);
  szene.add(fleck);

  // --- Zielhilfe: Ring um den Ball und Perlen auf dem Weg ---
  const ringStoff = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthTest: false, toneMapped: false });
  const ringGeo = new THREE.RingGeometry(0.21, 0.25, 48).rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, ringStoff);
  ring.renderOrder = 5;
  const perleGeo = new THREE.SphereGeometry(0.055, 14, 10);
  const perleStoff = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.95 });
  const PERLEN = 26;
  const perlen = new THREE.InstancedMesh(perleGeo, perleStoff, PERLEN);
  perlen.frustumCulled = false;
  perlen.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  szene.add(ring, perlen);

  // --- Teilchen: ein fester Vorrat, reihum wiederverwendet ---
  const N = 160;
  const teilGeo = new THREE.BoxGeometry(0.075, 0.012, 0.05);
  const teilStoff = new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.12 });
  const teile = new THREE.InstancedMesh(teilGeo, teilStoff, N);
  teile.frustumCulled = false;
  const flug = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, rest: 0, dreh: 0, g: 1, s: 1 }));
  let naechstes = 0;
  let wurf = 1;
  /** Eigener kleiner Zufall: Er streut nur Konfetti und berührt keine Spielregel. */
  const zuf = () => {
    wurf = (wurf * 16807) % 2147483647;
    return wurf / 2147483647;
  };
  const farbe = new THREE.Color();
  szene.add(teile);

  // --- Bahn und Umgebung ---
  let ortJetzt: Ort | null = null;
  let himmel: ReturnType<typeof himmelBacken> | null = null;
  let gebaut: { welt: unknown; bahn: Bahn3D; dinge: Dinge3D; umland: ReturnType<typeof umlandBauen>; weg: { dispose: () => void }[] } | null = null;
  const abreissen = () => {
    if (!gebaut) return;
    szene.remove(gebaut.bahn.gruppe, gebaut.dinge.gruppe, gebaut.umland.gruppe);
    gebaut.weg.forEach((x) => x.dispose());
    gebaut = null;
  };
  const nach = nachbearbeitungBauen(renderer, szene, kamera, (s) => {
    sonne.castShadow = s >= 2;
    renderer.shadowMap.enabled = s >= 2;
    szene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true;
    });
  }, ruhig, '__golfQualitaet', { staerke: 0.28, schwelle: 1.35 });

  let aspekt = 1;
  let oben = 0.66;
  let blick: Ausschnitt | null = null;
  /** Zeit seit dem Aufbau der Bahn: erst Übersicht, dann heran. */
  let seitBau = 0;
  let sink = 0;
  const achse = new THREE.Vector3();
  const drehung = new THREE.Quaternion();
  const letzt = new THREE.Vector3();
  const h = new THREE.Object3D();

  const bauen = (r: Runde) => {
    if (gebaut?.welt === r.welt) return;
    abreissen();
    const o = ORTE[r.platz.ort];
    if (ortJetzt !== r.platz.ort) {
      himmel?.aufraeumen();
      himmel = himmelBacken(renderer, o, 1024);
      ortJetzt = r.platz.ort;
      szene.background = himmel.bild;
      szene.environment = himmel.umgebung;
      szene.environmentIntensity = o.umgebung;
      szene.fog = new THREE.Fog(o.dunst, 22, 75);
      sonne.color.copy(o.sonnenfarbe);
      sonne.intensity = o.sonnenkraft;
      hemi.color.copy(o.horizont);
      hemi.groundColor.set(o.boden[0]);
      hemi.intensity = o.fuell;
      renderer.toneMappingExposure = o.belichtung;
    }
    const weg: { dispose: () => void }[] = [];
    const merke = <T extends { dispose: () => void }>(x: T): T => {
      weg.push(x);
      return x;
    };
    const bahn = r.welt.bahn;
    const b3 = bahnBauen(bahn, o, bilder, rausch, merke, ruhig);
    const d3 = dingeBauen(bahn, r.platz.ort, o, merke, ruhig);
    const u3 = umlandBauen(bahn, r.platz.ort, o, b3.tief, bilder, merke, ruhig, r.level * 17 + r.nr * 5);
    szene.add(b3.gruppe, d3.gruppe, u3.gruppe);
    gebaut = { welt: r.welt, bahn: b3, dinge: d3, umland: u3, weg };
    seitBau = 0;
    sink = 0;
    blick = null;
    letzt.set(r.ball.x, 0, -r.ball.v);
  };

  const zeichnen = (r: Runde, dt: number, zielen: Zielen) => {
    bauen(r);
    const g = gebaut!;
    seitBau += dt;
    const bahn = r.welt.bahn;
    const b = r.ball;
    const [lx, lv] = bahn.loch;
    g.bahn.aktualisieren(r.uhr, dt);
    g.dinge.aktualisieren(r.uhr, dt, Math.hypot(b.x - lx, b.v - lv), r.sterne);
    g.umland.aktualisieren(r.uhr);

    // --- Ball ---
    sink = r.phase === 'drin' ? Math.min(1, sink + dt * 5) : r.phase === 'wasser' ? Math.min(1, sink + dt * 3) : 0;
    const bx = r.phase === 'drin' ? b.x + (lx - b.x) * sink : b.x;
    const bv = r.phase === 'drin' ? b.v + (lv - b.v) * sink : b.v;
    ball.position.set(bx, b.y + BALL_R - sink * (r.phase === 'drin' ? 0.3 : 0.26), -bv);
    ball.visible = b.rohr <= 0 && !(r.phase === 'wasser' && sink >= 1);
    const dx = ball.position.x - letzt.x;
    const dz = ball.position.z - letzt.z;
    const l = Math.hypot(dx, dz);
    if (l > 1e-5 && l < 1) {
      achse.set(dz / l, 0, -dx / l);
      ball.quaternion.premultiply(drehung.setFromAxisAngle(achse, l / BALL_R));
    }
    letzt.copy(ball.position);
    const grund = boden(bahn, b.x, b.v).h;
    const hoch = Math.max(0, b.y - grund);
    fleck.visible = ball.visible && sink === 0;
    fleck.position.set(b.x, grund + 0.006, -b.v);
    fleck.scale.setScalar(BALL_R * (3 + hoch * 2.5));
    fleckStoff.opacity = 0.5 / (1 + hoch * 2);

    // --- Zielhilfe ---
    ring.visible = r.phase === 'zielen';
    ring.position.set(b.x, b.y + 0.02, -b.v);
    const puls = ruhig || zielen ? 1 : 1 + Math.sin(r.uhr * 5) * 0.09;
    ring.scale.setScalar(puls);
    farbe.set(zielen ? kraftFarbe(zielen.kraft) : '#ffffff');
    ringStoff.color.copy(farbe);
    perleStoff.color.copy(farbe).lerp(new THREE.Color('#ffffff'), 0.35);
    const anzahl = zielen ? Math.min(PERLEN, zielen.weg.length) : 0;
    for (let i = 0; i < anzahl; i++) {
      const p = zielen!.weg[i]!;
      h.position.set(p.x, p.y + 0.09, -p.v);
      h.rotation.set(0, 0, 0);
      h.scale.setScalar(1.15 - (i / PERLEN) * 0.75);
      h.updateMatrix();
      perlen.setMatrixAt(i, h.matrix);
    }
    perlen.count = anzahl;
    perlen.instanceMatrix.needsUpdate = true;

    // --- Teilchen ---
    for (let i = 0; i < N; i++) {
      const p = flug[i]!;
      if (p.rest > 0) {
        p.rest -= dt;
        p.vy -= 7 * p.g * dt;
        const luft = Math.exp(-dt * 1.6);
        p.vx *= luft;
        p.vz *= luft;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.dreh += dt * 7;
      }
      h.position.set(p.x, p.y, p.z);
      h.rotation.set(p.dreh, p.dreh * 0.7 + i, 0);
      h.scale.setScalar(p.rest > 0 ? Math.min(1, p.rest * 2.5) * p.s : 0);
      h.updateMatrix();
      teile.setMatrixAt(i, h.matrix);
    }
    teile.instanceMatrix.needsUpdate = true;

    // --- Kamera ---
    const ziel = seitBau < 1.15 && r.schlaege === 0 ? uebersicht(bahn, aspekt) : spielAusschnitt(bahn, aspekt, r.phase === 'wasser' ? { x: r.vorher[0], y: 0, v: r.vorher[1] } : b, oben);
    // Während man zielt, steht das Bild still: Sonst wandert der Ball unter dem Finger weg.
    if (!blick) blick = { ...ziel };
    else {
      const f = ruhig ? 1 : 1 - Math.exp(-dt * (seitBau < 2.6 && r.schlaege === 0 ? 3.2 : 2.6));
      blick.x += (ziel.x - blick.x) * f;
      blick.y += (ziel.y - blick.y) * f;
      blick.v += (ziel.v - blick.v) * f;
      blick.abstand += (ziel.abstand - blick.abstand) * f;
    }
    kamera.position.set(blick.x, blick.y + Math.sin(NEIGUNG) * blick.abstand, -blick.v + Math.cos(NEIGUNG) * blick.abstand);
    kamera.lookAt(blick.x, blick.y, -blick.v);
    sonne.target.position.set(blick.x, 0, -blick.v - 1.5);
    sonne.position.copy(sonne.target.position).addScaledVector(ORTE[r.platz.ort].sonne, 28);
    const info = (globalThis as { __golfInfo?: Record<string, number> }).__golfInfo;
    if (info) {
      renderer.info.autoReset = false;
      renderer.info.reset();
    }
    nach.rendern(dt, { tempo: 0, turbo: 0 });
    if (info) Object.assign(info, { dreiecke: renderer.info.render.triangles, aufrufe: renderer.info.render.calls, stufe: nach.stufe() });
  };

  const funken: Szene['funken'] = (art, x, y, v) => {
    if (ruhig && art !== 'jubel') return;
    const farben = art === 'jubel' ? ['#ff5a5f', '#ffd23f', '#3ddc97', '#4cc9f0', '#c77dff'] : art === 'stern' ? ['#ffd23f', '#fff2b0'] : art === 'wasser' ? ['#dff6ff', '#9fdcf0'] : ['#e8dfc8'];
    const anzahl = ruhig ? 14 : art === 'jubel' ? 70 : art === 'wasser' ? 26 : art === 'stern' ? 16 : 6;
    for (let i = 0; i < anzahl; i++) {
      const p = flug[naechstes]!;
      const w = zuf() * 6.28;
      const s = art === 'jubel' ? 0.6 + zuf() * 1.8 : 0.5 + zuf() * 1.1;
      Object.assign(p, { x, y: y + 0.1, z: -v, vx: Math.cos(w) * s, vz: Math.sin(w) * s, vy: art === 'jubel' ? 3 + zuf() * 3 : art === 'staub' ? 0.8 : 1.6 + zuf() * 1.8, rest: art === 'jubel' ? 1.1 + zuf() * 0.7 : 0.5 + zuf() * 0.4, dreh: w, g: art === 'jubel' ? 0.75 : 1, s: art === 'jubel' ? 1 : 0.7 });
      teile.setColorAt(naechstes, farbe.set(farben[i % farben.length]!));
      naechstes = (naechstes + 1) % N;
    }
    if (teile.instanceColor) teile.instanceColor.needsUpdate = true;
  };
  // Farben einmal anlegen, sonst kennt das Schattenprogramm sie beim ersten Konfetti nicht.
  for (let i = 0; i < N; i++) teile.setColorAt(i, farbe.set('#ffffff'));

  /** Nach einem App-Wechsel kann der Zeichenkontext weg gewesen sein: Himmel und Spiegelung neu rechnen. */
  const wieder = () => {
    himmel?.aufraeumen();
    himmel = null;
    ortJetzt = null;
    abreissen();
  };
  leinwand.addEventListener('webglcontextrestored', wieder);

  return {
    zeichnen,
    funken,
    pilz: (x, v) => gebaut?.dinge.pilzStoss(x, v),
    groesse: (breite, hoehe) => {
      aspekt = breite / Math.max(1, hoehe);
      oben = obereGrenze(hoehe);
      kamera.aspect = aspekt;
      kamera.updateProjectionMatrix();
      blick = null;
      nach.groesse(breite, hoehe);
    },
    aufraeumen: () => {
      leinwand.removeEventListener('webglcontextrestored', wieder);
      abreissen();
      himmel?.aufraeumen();
      nach.aufraeumen();
      ober.freigeben();
      for (const x of [pfeil, ballBild, ballStoff, ballGeo, fleckBild, fleckStoff, flachGeo, ringStoff, ringGeo, perleGeo, perleStoff, perlen, teilGeo, teilStoff, teile]) x.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
