import * as THREE from 'three';
import type { Auto } from './fahrzeug';

/**
 * Paulas Flitzer und die Kurier-Ringe — reine Darstellung, keine Regel.
 *
 * Das Modell schaut in +z, genau wie die Figuren, damit überall dieselbe
 * Umrechnung von `blick` gilt.
 */

const RAD = 0.4;
/** Heller als Weiß — nur dadurch springt der Leuchtfilter darauf an. */
const LEUCHTGELB = new THREE.Color(0xffc21f).multiplyScalar(2);

const toon = (farbe: number) => new THREE.MeshToonMaterial({ color: farbe });

/** Ein Kasten mit runden Ecken: Seitenumriss, quer ausgezogen. */
function karosserie(punkte: readonly (readonly [number, number])[], breite: number, fase: number) {
  const form = new THREE.Shape();
  punkte.forEach(([z, y], i) => (i === 0 ? form.moveTo(z, y) : form.lineTo(z, y)));
  form.closePath();
  const geo = new THREE.ExtrudeGeometry(form, {
    depth: breite - fase * 2,
    bevelEnabled: true,
    bevelSize: fase,
    bevelThickness: fase,
    bevelSegments: 3,
  });
  // Der Umriss liegt in x/y und wird in z ausgezogen; das Auto fährt aber in +z.
  geo.translate(0, 0, -(breite - fase * 2) / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function kontur(netz: THREE.Mesh, dicke: number) {
  /*
   * Hülle entlang der Normalen statt per Skalierung: Der Ursprung liegt am
   * Boden, eine Skalierung verschöbe das Dach viel weiter als die Schweller.
   */
  const stoff = new THREE.MeshBasicMaterial({ color: 0x1a1430, side: THREE.BackSide });
  stoff.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `vec3 transformed = position + normal * ${dicke.toFixed(3)};`,
    );
  };
  netz.add(new THREE.Mesh(netz.geometry, stoff));
}

export function autoBauen() {
  const gruppe = new THREE.Group();
  /** Alles Gefederte — neigt sich in der Kurve, die Räder bleiben am Boden. */
  const aufbau = new THREE.Group();
  gruppe.add(aufbau);

  const lack = toon(0xf0523d);
  const creme = toon(0xfff3dc);
  const dunkel = toon(0x2a2f42);
  const glas = toon(0x9fdcf5);

  const kasten = (
    b: number, h: number, t: number, stoff: THREE.Material, x: number, y: number, z: number,
  ) => {
    const n = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), stoff);
    n.position.set(x, y, z);
    aufbau.add(n);
    return n;
  };

  const rumpf = new THREE.Mesh(
    karosserie(
      [[-1.65, 0.42], [1.65, 0.42], [1.72, 0.72], [1.45, 0.95], [-1.55, 1.0], [-1.72, 0.8]],
      1.7, 0.1,
    ),
    lack,
  );
  aufbau.add(rumpf);
  kontur(rumpf, 0.045);

  const kabine = new THREE.Mesh(
    karosserie([[-1.25, 1.05], [0.75, 1.05], [0.3, 1.62], [-0.95, 1.62]], 1.45, 0.08),
    glas,
  );
  aufbau.add(kabine);
  kontur(kabine, 0.04);

  // Dach, mittlerer Holm und Rennstreifen.
  kasten(1.42, 0.09, 1.35, creme, 0, 1.73, -0.33);
  kasten(1.53, 0.62, 0.1, lack, 0, 1.36, -0.3);
  kasten(0.34, 0.03, 0.85, creme, 0, 1.075, 1.2);
  // Stoßstangen, Grill, Lichter.
  kasten(1.72, 0.17, 0.16, creme, 0, 0.5, 1.8);
  kasten(1.72, 0.17, 0.16, creme, 0, 0.5, -1.82);
  kasten(0.7, 0.16, 0.06, dunkel, 0, 0.74, 1.82);
  const licht = new THREE.MeshBasicMaterial({ color: 0xfff6c8 });
  const rueck = new THREE.MeshBasicMaterial({ color: 0xc92238 });
  const lampe = new THREE.CylinderGeometry(0.15, 0.15, 0.08, 16);
  for (const seite of [-1, 1]) {
    const vorn = new THREE.Mesh(lampe, licht);
    vorn.rotation.x = Math.PI / 2;
    vorn.position.set(seite * 0.6, 0.76, 1.8);
    aufbau.add(vorn);
    kasten(0.3, 0.14, 0.06, rueck, seite * 0.62, 0.78, -1.83);
    kasten(0.12, 0.13, 0.18, lack, seite * 0.92, 1.13, 0.55);
  }
  // Pakete auf dem Dach: Es ist ein Kurierwagen, das soll man sehen.
  kasten(0.62, 0.34, 0.5, toon(0xc98d4e), -0.28, 1.94, -0.45);
  kasten(0.5, 0.24, 0.44, toon(0xe0b070), 0.36, 1.89, -0.2);
  kasten(0.1, 0.35, 0.51, toon(0x3aa0ff), -0.28, 1.945, -0.45);

  const reifen = new THREE.CylinderGeometry(RAD, RAD, 0.3, 20);
  reifen.rotateZ(Math.PI / 2);
  const kappe = new THREE.CylinderGeometry(0.21, 0.21, 0.32, 8);
  kappe.rotateZ(Math.PI / 2);
  const raeder: { lenker: THREE.Group; rad: THREE.Group; vorn: boolean }[] = [];
  for (const vorn of [true, false]) {
    for (const seite of [-1, 1]) {
      const lenker = new THREE.Group();
      lenker.position.set(seite * 0.82, RAD, vorn ? 1.08 : -1.08);
      const rad = new THREE.Group();
      rad.add(new THREE.Mesh(reifen, dunkel), new THREE.Mesh(kappe, creme));
      lenker.add(rad);
      gruppe.add(lenker);
      raeder.push({ lenker, rad, vorn });
    }
  }

  let neigung = 0;
  let nicken = 0;
  let letztesTempo = 0;
  const zeigen = (auto: Auto, dt: number) => {
    gruppe.position.set(auto.x, 0, auto.z);
    gruppe.rotation.y = -auto.blick + Math.PI / 2;
    for (const r of raeder) {
      r.rad.rotation.x += (auto.tempo * dt) / RAD;
      if (r.vorn) r.lenker.rotation.y = -auto.lenk * 0.45;
    }
    const weich = Math.min(1, dt * 8);
    const anteil = auto.tempo / 11.5;
    neigung += (-auto.lenk * anteil * 0.09 - neigung) * weich;
    const schub = dt > 0 ? (auto.tempo - letztesTempo) / dt : 0;
    letztesTempo = auto.tempo;
    nicken += (Math.max(-0.07, Math.min(0.05, -schub * 0.004)) - nicken) * weich;
    aufbau.rotation.set(nicken + auto.stoss * 0.06, 0, neigung);
  };

  return { gruppe, zeigen };
}

/** Die Ringe der Kuriertour und der Pfeil über dem Autodach. */
export function ringeBauen(orte: readonly { x: number; z: number }[]) {
  const gruppe = new THREE.Group();
  const reifGeo = new THREE.TorusGeometry(2.6, 0.16, 10, 48);
  reifGeo.rotateX(Math.PI / 2);
  const saeuleGeo = new THREE.CylinderGeometry(2.6, 2.6, 3.4, 40, 1, true);

  // Lichtsäule, die nach oben ausläuft — ein harter Rand sähe nach Glas aus.
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 64;
  const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 64);
  v.addColorStop(0, 'rgba(255,214,60,0)');
  v.addColorStop(1, 'rgba(255,214,60,0.6)');
  g.fillStyle = v;
  g.fillRect(0, 0, 1, 64);
  const bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;

  const stellen = orte.map((o) => {
    const ort = new THREE.Group();
    ort.position.set(o.x, 0, o.z);
    const reif = new THREE.Mesh(reifGeo, new THREE.MeshBasicMaterial({ color: LEUCHTGELB, toneMapped: false }));
    reif.position.y = 0.18;
    const saeule = new THREE.Mesh(
      saeuleGeo,
      new THREE.MeshBasicMaterial({
        map: bild, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    saeule.position.y = 1.7;
    ort.add(reif, saeule);
    gruppe.add(ort);
    return ort;
  });

  const form = new THREE.Shape();
  ([[0, 0.75], [0.55, 0], [0.2, 0], [0.2, -0.6], [-0.2, -0.6], [-0.2, 0], [-0.55, 0]] as const)
    .forEach(([x, y], i) => (i === 0 ? form.moveTo(x, y) : form.lineTo(x, y)));
  form.closePath();
  const pfeilGeo = new THREE.ExtrudeGeometry(form, { depth: 0.16, bevelEnabled: false });
  pfeilGeo.rotateX(Math.PI / 2); // Spitze zeigt danach in +z, wie die Autonase.
  const pfeil = new THREE.Mesh(pfeilGeo, new THREE.MeshBasicMaterial({ color: LEUCHTGELB, toneMapped: false }));
  const rand = new THREE.Mesh(pfeilGeo, new THREE.MeshBasicMaterial({ color: 0x1a1430 }));
  rand.scale.set(1.24, 0.25, 1.2);
  rand.position.y = -0.14;
  pfeil.add(rand);
  gruppe.add(pfeil);

  const zeigen = (naechster: number | null, zeit: number, auto: Auto | null) => {
    stellen.forEach((ort, i) => {
      // Nur der nächste Ring steht da. Fünf gleichzeitig wären ein Suchbild.
      ort.visible = i === naechster;
      const puls = 1 + Math.sin(zeit * 5) * 0.04; // 0,8 Hz, unter der Projektgrenze
      ort.scale.set(puls, 1, puls);
    });
    pfeil.visible = naechster !== null && auto !== null;
    if (pfeil.visible) {
      const ziel = orte[naechster!]!;
      pfeil.position.set(auto!.x, 3 + Math.sin(zeit * 4) * 0.1, auto!.z);
      pfeil.rotation.y = Math.atan2(ziel.x - auto!.x, ziel.z - auto!.z);
    }
  };
  return { gruppe, zeigen };
}

/**
 * Reifenstaub und Bremsspuren.
 *
 * Beide sind Ringspeicher fester Größe: Das älteste Stück wird überschrieben,
 * es entsteht im Fahren nie ein neuer Körper.
 */
export function spurenBauen() {
  const gruppe = new THREE.Group();
  const STAUB = 36;
  const SPUR = 160;

  const wolkenGeo = new THREE.IcosahedronGeometry(1, 1);
  const staub = Array.from({ length: STAUB }, () => {
    const netz = new THREE.Mesh(
      wolkenGeo,
      new THREE.MeshBasicMaterial({ color: 0xf3efe4, transparent: true, depthWrite: false }),
    );
    netz.visible = false;
    gruppe.add(netz);
    return { netz, alter: 1, vx: 0, vz: 0 };
  });
  let staubNr = 0;

  const spurGeo = new THREE.PlaneGeometry(1, 1);
  spurGeo.rotateX(-Math.PI / 2);
  const spur = new THREE.InstancedMesh(
    spurGeo,
    new THREE.MeshBasicMaterial({
      color: 0x24262c, transparent: true, opacity: 0.32, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2,
    }),
    SPUR,
  );
  spur.frustumCulled = false;
  const o = new THREE.Object3D();
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < SPUR; i++) spur.setMatrixAt(i, o.matrix);
  gruppe.add(spur);
  let spurNr = 0;
  let weg = 0;
  let letzterBlick: number | null = null;

  const zeigen = (auto: Auto, dt: number, faehrt: boolean) => {
    const dreht = letzterBlick === null || dt <= 0 ? 0 : Math.abs(auto.blick - letzterBlick) / dt;
    letzterBlick = auto.blick;
    // Reifen quietschen nur in schnellen Kurven, nicht beim Geradeausfahren.
    const rutscht = faehrt && dreht > 1.6 && auto.tempo > 3.5;
    const cx = Math.cos(auto.blick);
    const cz = Math.sin(auto.blick);
    weg += auto.tempo * dt;
    if (rutscht && weg > 0.3) {
      weg = 0;
      for (const seite of [-1, 1]) {
        const x = auto.x - cx * 1.08 - cz * seite * 0.82;
        const z = auto.z - cz * 1.08 + cx * seite * 0.82;
        o.position.set(x, 0.06, z);
        o.rotation.y = -auto.blick;
        o.scale.set(0.5, 1, 0.2);
        o.updateMatrix();
        spur.setMatrixAt(spurNr, o.matrix);
        spurNr = (spurNr + 1) % SPUR;
        const s = staub[staubNr]!;
        staubNr = (staubNr + 1) % STAUB;
        s.alter = 0;
        s.vx = -cx * 1.2;
        s.vz = -cz * 1.2;
        s.netz.position.set(x, 0.2, z);
      }
      spur.instanceMatrix.needsUpdate = true;
    }
    for (const s of staub) {
      if (s.alter >= 1) continue;
      s.alter = Math.min(1, s.alter + dt / 0.6);
      s.netz.visible = s.alter < 1;
      s.netz.position.x += s.vx * dt;
      s.netz.position.z += s.vz * dt;
      s.netz.position.y += dt * 0.7;
      s.netz.scale.setScalar(0.14 + s.alter * 0.34);
      (s.netz.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - s.alter);
    }
  };
  return { gruppe, zeigen };
}
