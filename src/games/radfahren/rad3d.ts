import * as THREE from 'three';
import { Teile, rohr, scheibe, tabelle, v3 } from './koerper3d';
import { GABEL_NEIGUNG, GABEL_VERSATZ, GRIFF_Z, KURBEL, PEDAL_Z, RAD_R, RUHE } from './radgeo';
import type { P, RadGeo } from './radgeo';
import type { Stoffe } from './stoffe';

/**
 * Das Mountainbike, gebaut wie ein echtes: starrer Hauptrahmen, Schwinge mit Wippe und Dämpfer, Gabel, die
 * entlang ihrer Achse eintaucht, absenkbare Sattelstütze, Kette aus einzelnen Gliedern.
 *
 * Alles Unbewegliche wird beim Bau je Werkstoff zu **einem** Körper verschmolzen. Bewegt werden danach nur noch
 * Gruppen. Punkte des Rahmens stehen in `RUHE` (`radgeo.ts`); hier liegt der Nullpunkt im Tretlager, y nach oben.
 */

export type RadEingabe = {
  geo: RadGeo;
  pedalNah: P;
  pedalFern: P;
  /** Gesamtdrehung der Laufräder in Radiant. */
  radDrehung: number;
  /** Tailwhip: Drehung von Rahmen und Hinterrad um die Lenkachse, Radiant. */
  whip?: number;
};

export type Rad3D = { gruppe: THREE.Group; aktualisieren: (e: RadEingabe) => void };

const TL = RUHE.tretlager;
const lokal = (p: P, z = 0) => v3(p.x - TL.x, TL.y - p.y, z);
const QUER = v3(0, 0, 1);

function zahnrad(zaehne: number, r: number, dicke: number, innen: number, loecher = 0): THREE.BufferGeometry {
  const f = new THREE.Shape();
  for (let i = 0; i < zaehne * 4; i++) {
    const w = (i / (zaehne * 4)) * Math.PI * 2;
    const k = i % 4 === 0 || i % 4 === 1 ? r + 0.0055 : r - 0.003;
    if (i === 0) f.moveTo(Math.cos(w) * k, Math.sin(w) * k);
    else f.lineTo(Math.cos(w) * k, Math.sin(w) * k);
  }
  f.closePath();
  const loch = new THREE.Path();
  loch.absarc(0, 0, innen, 0, Math.PI * 2, true);
  f.holes.push(loch);
  for (let i = 0; i < loecher; i++) {
    const a = (i / loecher) * Math.PI * 2;
    const b = ((i + 0.62) / loecher) * Math.PI * 2;
    const h = new THREE.Path();
    const r1 = innen + (r - innen) * 0.28;
    const r2 = r - 0.013;
    h.absarc(0, 0, r2, a, b, false);
    h.absarc(0, 0, r1, b - 0.12, a + 0.12, true);
    h.closePath();
    f.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(f, { depth: dicke, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -dicke / 2);
}

function laufradBauen(R: Stoffe['rad'], hinten: boolean): THREE.Group {
  const g = new THREE.Group();
  const t = new Teile();
  const rt = 0.0365;
  const major = RAD_R - 0.007 - rt;
  // Reifen: Karkasse mit flacherer Lauffläche, unten im Felgenhorn schmaler.
  const quer: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const w = -2.55 + (i / 18) * 5.1;
    quer.push(new THREE.Vector2(major + Math.cos(w) * rt * (Math.cos(w) > 0 ? 1 : 1.12), Math.sin(w) * rt * (Math.abs(w) > 2 ? 0.86 : 1.04)));
  }
  t.dazu(R.gummi, new THREE.LatheGeometry(quer, 72).rotateX(Math.PI / 2));
  // Felge: hohes Kastenprofil.
  const ro = major - rt * 0.72;
  const felge = [[ro + 0.006, -0.0185], [ro + 0.006, -0.0215], [ro - 0.006, -0.0215], [ro - 0.026, -0.011], [ro - 0.028, 0], [ro - 0.026, 0.011], [ro - 0.006, 0.0215], [ro + 0.006, 0.0215], [ro + 0.006, 0.0185]];
  t.dazu(R.felge, new THREE.LatheGeometry(felge.map(([x, y]) => new THREE.Vector2(x, y)), 72).rotateX(Math.PI / 2));
  for (const s of [1, -1]) t.dazu(R.felgenRing, new THREE.TorusGeometry(ro - 0.0005, 0.0016, 5, 72).translate(0, 0, s * 0.0215));
  // Nabe mit Flanschen.
  const nabe = [[0.012, -0.066], [0.019, -0.064], [0.019, -0.05], [0.036, -0.047], [0.036, -0.04], [0.019, -0.033], [0.017, 0], [0.019, 0.033], [0.036, 0.04], [0.036, 0.047], [0.019, 0.05], [0.019, 0.064], [0.012, 0.066]];
  t.dazu(R.schwarzMetall, new THREE.LatheGeometry(nabe.map(([x, y]) => new THREE.Vector2(x, y)), 24).rotateX(Math.PI / 2));
  // 32 Speichen, dreifach gekreuzt.
  for (let i = 0; i < 32; i++) {
    const s = i % 2 ? 1 : -1;
    const w = (i / 32) * Math.PI * 2;
    const wn = w + (i % 4 < 2 ? 1 : -1) * 1.15;
    const a = v3(Math.cos(wn) * 0.033, Math.sin(wn) * 0.033, s * 0.043);
    const b = v3(Math.cos(w) * (ro - 0.026), Math.sin(w) * (ro - 0.026), s * 0.003);
    const sp = new THREE.CylinderGeometry(0.00145, 0.00145, a.distanceTo(b), 5, 1, true);
    sp.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    t.dazu(R.speiche, sp);
  }
  // Ventil und Bremsscheibe.
  t.dazu(R.schwarzMetall, new THREE.CylinderGeometry(0.003, 0.003, 0.045, 6).translate(0, ro - 0.045, 0));
  const rs = hinten ? 0.102 : 0.115;
  t.dazu(R.scheibe, zahnrad(24, rs, 0.0026, 0.03, 6).translate(0, 0, -0.058));
  t.nach(g);

  // Stollen: Mittelblöcke paarweise versetzt, kräftige Schulterstollen.
  const T = 74;
  const bloecke = new THREE.InstancedMesh(new THREE.BoxGeometry(0.011, 0.0225, 0.0135), R.profil, T * 4);
  const o = new THREE.Object3D();
  o.rotation.order = 'ZXY';
  let n = 0;
  for (let i = 0; i < T; i++) {
    for (const [phi, ver, l, b] of [[0.2, 0, 1, 1.05], [-0.2, 0, 1, 1.05], [0.86, 0.5, 0.95, 1.15], [-0.86, 0.5, 0.95, 1.15]] as const) {
      const w = ((i + ver) / T) * Math.PI * 2;
      const paar = Math.abs(phi) < 0.5 && i % 2 ? 1.75 : 1;
      const q = new THREE.Quaternion().setFromAxisAngle(QUER, w).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), -phi * paar));
      const p = phi * paar;
      const r = major + Math.cos(p) * (rt + 0.0015);
      o.position.set(Math.cos(w) * r, Math.sin(w) * r, Math.sin(p) * (rt + 0.0015) * 1.04);
      o.quaternion.copy(q);
      o.scale.set(l, 0.88, b);
      o.updateMatrix();
      bloecke.setMatrixAt(n++, o.matrix);
    }
  }
  g.add(bloecke);
  return g;
}

export function radBauen(stoffe: Stoffe): Rad3D {
  const wurzel = new THREE.Group();
  const R = stoffe.rad;
  /** Alles, was beim Tailwhip um die Lenkachse kreist: Rahmen, Schwinge, Hinterrad, Antrieb. */
  const heck = new THREE.Group();
  const rahmen = new THREE.Group();
  const front = new THREE.Group();
  heck.add(rahmen);
  wurzel.add(heck, front);

  const so = lokal(RUHE.steuerOben);
  const su = lokal(RUHE.steuerUnten);
  const achse = v3(-Math.sin(GABEL_NEIGUNG), Math.cos(GABEL_NEIGUNG));
  const sr = lokal(RUHE.sitzrohrOben);
  const rohrRichtung = v3(-0.25, 0.968);
  const auf = (p: THREE.Vector3, a: THREE.Vector3, d: number) => p.clone().addScaledVector(a, d);

  // ==================== Hauptrahmen ====================
  {
    const t = new Teile();
    t.dazu(R.unterrohr, rohr([auf(su, achse, 0.03), v3(0.46, 0.5), v3(0.24, 0.24), v3(0.03, 0.02)], tabelle([[0, 0.027, 0.027, 0.034], [0.15, 0.03, 0.03, 0.045], [0.55, 0.034, 0.034, 0.046], [0.9, 0.04, 0.04, 0.042], [1, 0.042, 0.042, 0.036]]), { ringe: 40, seiten: 28, kante: 3 }));
    t.dazu(R.rahmen, rohr([auf(so, achse, -0.035), v3(0.36, 0.63), v3(0.1, 0.5), v3(-0.115, 0.415)], tabelle([[0, 0.025, 0.025, 0.027], [0.3, 0.024, 0.024, 0.021], [1, 0.019, 0.019, 0.017]]), { ringe: 30, seiten: 22, kante: 2.8 }));
    t.dazu(R.rahmen, rohr([v3(0, 0), v3(-0.045, 0.2), auf(sr, rohrRichtung, 0)], tabelle([[0, 0.03, 0.03, 0.03], [0.3, 0.0225, 0.0225, 0.0225], [1, 0.0205, 0.0205, 0.0205]]), { ringe: 20, seiten: 20 }));
    // Kleine Strebe zwischen Sitzrohr und Oberrohr.
    t.dazu(R.rahmen, rohr([v3(-0.12, 0.455), v3(-0.05, 0.425), v3(0.02, 0.462)], () => [0.009, 0.009, 0.011], { ringe: 10, seiten: 12 }));
    // Knotenblech am Steuerrohr.
    t.dazu(R.rahmen, rohr([v3(0.44, 0.6), v3(0.5, 0.605), v3(0.545, 0.64)], tabelle([[0, 0.012, 0.004, 0.012], [1, 0.012, 0.045, 0.045]]), { ringe: 10, seiten: 14, kante: 3 }));
    t.dazu(R.rahmen, rohr([auf(su, achse, -0.004), auf(so, achse, 0.004)], tabelle([[0, 0.037, 0.037, 0.037], [0.2, 0.034, 0.034, 0.034], [0.8, 0.031, 0.031, 0.031], [1, 0.033, 0.033, 0.033]]), { ringe: 12, seiten: 24, vorn: v3(1, 0, 0) }));
    // Tretlagergehäuse, Kabelausgang, Schutz unter dem Unterrohr.
    t.dazu(R.rahmen, scheibe(0.04, 0.09));
    t.dazu(R.schwarzMetall, scheibe(0.031, 0.104));
    t.dazu(R.kabel, rohr([v3(0.25, 0.205), v3(0.14, 0.092), v3(0.05, -0.018)], () => [0.03, 0.03, 0.014], { ringe: 14, seiten: 14, kante: 3 }));
    // Steuersatz.
    for (const [p, d] of [[su, -0.008], [so, 0.008]] as const) t.dazu(R.akzent, rohr([auf(p, achse, d - 0.005), auf(p, achse, d + 0.005)], 0.0345, { ringe: 2, seiten: 24, vorn: v3(1, 0, 0) }));
    // Sattelklemme.
    t.dazu(R.akzent, rohr([auf(sr, rohrRichtung, -0.012), auf(sr, rohrRichtung, 0.008)], 0.0245, { ringe: 3, seiten: 20 }));
    // Trinkflasche im Rahmendreieck.
    const fa = v3(0.27, 0.36);
    const fr = v3(0.68, 0.733).normalize();
    t.dazu(R.akzent, rohr([auf(fa, fr, -0.13), auf(fa, fr, 0.06)], tabelle([[0, 0.034, 0.034, 0.034], [0.06, 0.038, 0.038, 0.038], [0.55, 0.036, 0.036, 0.036], [0.65, 0.031, 0.031, 0.031], [0.8, 0.038, 0.038, 0.038], [1, 0.034, 0.034, 0.034]]), { ringe: 18, seiten: 20 }));
    t.dazu(R.kabel, rohr([auf(fa, fr, 0.06), auf(fa, fr, 0.095)], tabelle([[0, 0.033, 0.033, 0.033], [0.5, 0.026, 0.026, 0.026], [1, 0.012, 0.012, 0.012]]), { ringe: 6, seiten: 16 }));
    // Dämpferaufnahme unten am Unterrohr.
    for (const s of [1, -1]) t.dazu(R.rahmenDunkel, rohr([v3(0.13, 0.12, s * 0.022), v3(0.075, 0.125, s * 0.022)], () => [0.004, 0.004, 0.018], { ringe: 4, seiten: 10, kante: 3 }));
    t.nach(rahmen);
  }
  const DAEMPFER_UNTEN = v3(0.082, 0.128);

  // ==================== Schwinge ====================
  const lager = lokal(RUHE.schwingenlager);
  const hinterachse = lokal(RUHE.nabeHinten);
  /** Oberes Ende der Sitzstreben, bezogen auf das Schwingenlager. */
  const strebeOben = v3(-0.175, 0.325).sub(lager);
  const schwinge = new THREE.Group();
  heck.add(schwinge);
  {
    const t = new Teile();
    const na = hinterachse.clone().sub(lager);
    for (const s of [1, -1]) {
      const kS = s > 0 ? -0.018 : 0;
      t.dazu(R.rahmenDunkel, rohr([v3(0.012, 0, s * 0.036), v3(-0.09, -0.012 + kS, s * 0.05), v3(-0.3, na.y * 0.5 + kS, s * 0.066), v3(na.x, na.y, s * 0.082)], tabelle([[0, 0.013, 0.013, 0.026], [0.4, 0.0105, 0.0105, 0.017], [1, 0.009, 0.009, 0.016]]), { ringe: 24, seiten: 16, kante: 2.8 }));
      t.dazu(R.rahmen, rohr([v3(strebeOben.x, strebeOben.y, s * 0.04), v3(-0.3, 0.17, s * 0.056), v3(na.x + 0.02, na.y + 0.02, s * 0.08)], tabelle([[0, 0.009, 0.009, 0.016], [0.5, 0.0085, 0.0085, 0.013], [1, 0.0085, 0.0085, 0.014]]), { ringe: 22, seiten: 16, kante: 2.6 }));
      t.dazu(R.rahmenDunkel, scheibe(0.03, 0.013, na.x, na.y, s * 0.08));
      t.dazu(R.akzent, scheibe(0.012, 0.018, na.x, na.y, s * 0.086, 16));
      t.dazu(R.akzent, scheibe(0.016, 0.012, 0, 0, s * 0.046, 20));
    }
    t.dazu(R.rahmenDunkel, rohr([v3(-0.06, 0.004, -0.045), v3(-0.052, 0.008, 0), v3(-0.06, 0.004, 0.045)], () => [0.014, 0.014, 0.014], { ringe: 8, seiten: 12, vorn: v3(1, 0, 0) }));
    // Bremssattel hinten (ferne Seite).
    t.dazu(R.schwarzMetall, new THREE.BoxGeometry(0.066, 0.034, 0.036).translate(na.x + 0.085, na.y + 0.055, -0.062));
    t.nach(schwinge);
  }

  // ==================== Wippe und Dämpfer ====================
  const WIPPE = v3(-0.082, 0.31);
  const wippe = new THREE.Group();
  wippe.position.copy(WIPPE);
  rahmen.add(wippe);
  const zurStrebe = v3(-0.175, 0.325).sub(WIPPE);
  const zumDaempfer = v3(0.082, 0.03);
  {
    const t = new Teile();
    for (const s of [1, -1]) {
      t.dazu(R.schwarzMetall, rohr([v3(zurStrebe.x, zurStrebe.y, s * 0.038), v3(-0.02, 0.022, s * 0.036), v3(zumDaempfer.x, zumDaempfer.y, s * 0.026)], tabelle([[0, 0.004, 0.004, 0.015], [0.45, 0.005, 0.005, 0.027], [1, 0.004, 0.004, 0.013]]), { ringe: 14, seiten: 14, kante: 3 }));
      t.dazu(R.akzent, scheibe(0.0135, 0.014, 0, 0, s * 0.04, 18));
      t.dazu(R.akzent, scheibe(0.009, 0.014, zurStrebe.x, zurStrebe.y, s * 0.043, 14));
      t.dazu(R.akzent, scheibe(0.008, 0.012, zumDaempfer.x, zumDaempfer.y, s * 0.028, 14));
    }
    t.nach(wippe);
  }
  /** Der Dämpfer zeigt in seiner Ruhelage nach +y; Gehäuse oben, Kolben unten, die Feder staucht sich. */
  const daempfer = new THREE.Group();
  daempfer.position.copy(DAEMPFER_UNTEN);
  rahmen.add(daempfer);
  const DL = DAEMPFER_UNTEN.distanceTo(WIPPE.clone().add(zumDaempfer));
  const feder = new THREE.Group();
  const gehaeuse = new THREE.Group();
  daempfer.add(feder, gehaeuse);
  {
    const k = new Teile();
    k.dazu(R.chrom, new THREE.CylinderGeometry(0.0075, 0.0075, DL * 0.75, 12).translate(0, DL * 0.4, 0));
    k.dazu(R.schwarzMetall, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 20).translate(0, 0.022, 0));
    k.nach(daempfer);
    const h = new Teile();
    h.dazu(R.schwarzMetall, new THREE.CylinderGeometry(0.0185, 0.0185, DL * 0.55, 18).translate(0, -DL * 0.26, 0));
    h.dazu(R.akzent, new THREE.CylinderGeometry(0.0265, 0.0265, 0.014, 22).translate(0, -0.032, 0));
    h.dazu(R.schwarzMetall, new THREE.CylinderGeometry(0.0145, 0.0145, 0.075, 14).translate(0, 0, 0).rotateZ(0.2).translate(0.036, -0.045, 0));
    h.nach(gehaeuse);
    const w: THREE.Vector3[] = [];
    for (let i = 0; i <= 84; i++) {
      const a = (i / 84) * Math.PI * 2 * 6.5;
      w.push(v3(Math.cos(a) * 0.0235, i / 84, Math.sin(a) * 0.0235));
    }
    // In y gestaucht gebaut: die Dicke in y wird beim Skalieren wieder ausgeglichen.
    const f = rohr(w.map((p) => v3(p.x, p.y * (DL - 0.07), p.z)), 0.0042, { ringe: 170, seiten: 7 });
    feder.add(new THREE.Mesh(f, R.feder));
    feder.position.y = 0.028;
  }

  // ==================== Sattel mit absenkbarer Stütze ====================
  const sattel = new THREE.Group();
  rahmen.add(sattel);
  {
    const t = new Teile();
    // Nullpunkt = Oberkante des Sattels, Stütze läuft entlang des Sitzrohrs nach unten.
    t.dazu(R.standrohr, rohr([auf(v3(0, -0.05), rohrRichtung, -0.36), auf(v3(0, -0.05), rohrRichtung, 0)], 0.0145, { ringe: 3, seiten: 18 }));
    t.dazu(R.schwarzMetall, rohr([auf(v3(0, -0.05), rohrRichtung, -0.02), v3(0, -0.042)], 0.019, { ringe: 3, seiten: 18 }));
    for (const s of [1, -1]) t.dazu(R.akzent, rohr([v3(-0.095, -0.028, s * 0.026), v3(-0.05, -0.043, s * 0.022), v3(0.045, -0.043, s * 0.022), v3(0.115, -0.022, s * 0.012)], 0.0038, { ringe: 16, seiten: 8 }));
    // Sattel: hinten breit mit Mulde, schmale Nase.
    t.dazu(R.sattel, rohr([v3(-0.14, -0.002), v3(-0.085, -0.012), v3(0.02, -0.019), v3(0.11, -0.016), v3(0.165, -0.024)], tabelle([[0, 0.006, 0.01, 0.045], [0.12, 0.014, 0.014, 0.078], [0.3, 0.014, 0.015, 0.072], [0.55, 0.012, 0.016, 0.036], [0.85, 0.012, 0.014, 0.022], [1, 0.006, 0.008, 0.012]]), { vorn: v3(0, 1, 0), kante: 2.6, ringe: 28, seiten: 24 }));
    t.nach(sattel);
  }

  // ==================== Front: Gabelschaft, Vorbau, Lenker ====================
  const tauch = new THREE.Group();
  front.add(tauch);
  const nabeVersatz = auf(v3(0, 0), achse, 0).set(Math.cos(GABEL_NEIGUNG), Math.sin(GABEL_NEIGUNG), 0).multiplyScalar(GABEL_VERSATZ);
  {
    const t = new Teile();
    const vorn = v3(1, 0, 0);
    const GZ = 0.083;
    // Krone.
    t.dazu(R.gabel, rohr([v3(su.x, su.y, -GZ - 0.004).addScaledVector(achse, -0.03), v3(su.x + 0.004, su.y, -0.045).addScaledVector(achse, -0.02), v3(su.x + 0.006, su.y, 0.045).addScaledVector(achse, -0.02), v3(su.x, su.y, GZ + 0.004).addScaledVector(achse, -0.03)], tabelle([[0, 0.024, 0.024, 0.024], [0.3, 0.026, 0.026, 0.021], [0.7, 0.026, 0.026, 0.021], [1, 0.024, 0.024, 0.024]]), { vorn, ringe: 22, seiten: 18, kante: 2.6 }));
    for (const s of [1, -1]) {
      const o = v3(su.x, su.y, s * GZ);
      t.dazu(R.standrohr, rohr([auf(o, achse, -0.03), auf(o, achse, -0.4)], 0.0205, { ringe: 3, seiten: 20 }));
      t.dazu(R.akzent, rohr([auf(o, achse, 0.002), auf(o, achse, -0.008)], 0.02, { ringe: 2, seiten: 18 }));
    }
    // Distanzringe, Vorbau, Kappe.
    t.dazu(R.schwarzMetall, rohr([auf(so, achse, 0.01), auf(so, achse, 0.026)], 0.0215, { ringe: 2, seiten: 20 }));
    const kl = lokal(RUHE.klemme);
    t.dazu(R.schwarzMetall, rohr([auf(so, achse, 0.026), auf(so, achse, 0.066)], 0.0235, { ringe: 3, seiten: 20 }));
    t.dazu(R.akzent, rohr([auf(so, achse, 0.066), auf(so, achse, 0.071)], 0.02, { ringe: 2, seiten: 20 }));
    t.dazu(R.schwarzMetall, rohr([auf(so, achse, 0.046), kl], () => [0.022, 0.022, 0.017], { ringe: 5, seiten: 16, kante: 3 }));
    t.dazu(R.schwarzMetall, rohr([v3(kl.x, kl.y, -0.027), v3(kl.x, kl.y, 0.027)], 0.0265, { ringe: 3, seiten: 20, vorn }));
    // Lenker: in einem Bogen hoch und leicht nach hinten, dann die Griffe.
    const gr = lokal(RUHE.griff);
    const lp = (s: number) => [v3(kl.x, kl.y, 0), v3(kl.x, kl.y, s * 0.06), v3(kl.x + 0.002, kl.y + 0.006, s * 0.095), v3((kl.x + gr.x) / 2 + 0.008, gr.y - 0.005, s * 0.17), v3(gr.x + 0.012, gr.y, s * 0.24), v3(gr.x, gr.y, s * GRIFF_Z), v3(gr.x - 0.008, gr.y, s * 0.447)];
    for (const s of [1, -1]) {
      t.dazu(R.gabel, rohr(lp(s), tabelle([[0, 0.0195, 0.0195, 0.0195], [0.14, 0.0185, 0.0185, 0.0185], [0.3, 0.013, 0.013, 0.013], [1, 0.0125, 0.0125, 0.0125]]), { ringe: 40, seiten: 16, vorn }));
      const gz = (z: number) => v3(gr.x + (GRIFF_Z - z) * 0.1, gr.y, s * z);
      t.dazu(R.griff, rohr([gz(0.302), gz(0.444)], (q) => [0.0178 + 0.0012 * Math.sin(q * 60), 0.0178 + 0.0012 * Math.sin(q * 60), 0.0178 + 0.0012 * Math.sin(q * 60)], { ringe: 40, seiten: 16, vorn }));
      for (const z of [0.299, 0.446]) t.dazu(R.akzent, rohr([gz(z - 0.005), gz(z + 0.005)], 0.0205, { ringe: 2, seiten: 18, vorn }));
      // Bremse: Schelle, Ausgleichsbehälter, Hebel.
      t.dazu(R.schwarzMetall, rohr([gz(0.263), gz(0.28)], 0.019, { ringe: 2, seiten: 16, vorn }));
      t.dazu(R.schwarzMetall, rohr([v3(gr.x + 0.034, gr.y - 0.012, s * 0.2), v3(gr.x + 0.042, gr.y - 0.014, s * 0.275)], tabelle([[0, 0.01, 0.01, 0.01], [0.3, 0.0145, 0.0145, 0.0145], [1, 0.0135, 0.0135, 0.0135]]), { ringe: 8, seiten: 14, vorn }));
      t.dazu(R.alu, rohr([v3(gr.x + 0.05, gr.y - 0.018, s * 0.272), v3(gr.x + 0.066, gr.y - 0.024, s * 0.3), v3(gr.x + 0.064, gr.y - 0.028, s * 0.345), v3(gr.x + 0.07, gr.y - 0.03, s * 0.366)], () => [0.004, 0.004, 0.0075], { ringe: 14, seiten: 10, vorn }));
      // Züge laufen in einem Bogen vor dem Steuerrohr zum Rahmen.
      t.dazu(R.kabel, rohr([v3(gr.x + 0.034, gr.y - 0.012, s * 0.2), v3(gr.x + 0.1, gr.y - 0.01, s * 0.13), v3(gr.x + 0.105, gr.y - 0.09, s * 0.05), v3(so.x + 0.02, so.y - 0.06, s * 0.037)], 0.0031, { ringe: 26, seiten: 7 }));
    }
    // Startnummer vor dem Lenker.
    const nummer = new THREE.BoxGeometry(0.004, 0.15, 0.17).rotateZ(0.28).translate(kl.x + 0.05, kl.y - 0.055, 0);
    t.dazu(R.nummer, nummer);
    t.nach(front);

    // Tauchrohre: Nullpunkt in der Radnabe.
    const u = new Teile();
    const zurAchse = nabeVersatz.clone().negate();
    for (const s of [1, -1]) {
      const o = v3(zurAchse.x, zurAchse.y, s * GZ);
      u.dazu(R.gabel, rohr([auf(o, achse, -0.02), auf(o, achse, 0.1), auf(o, achse, 0.36)], tabelle([[0, 0.02, 0.02, 0.018], [0.3, 0.0245, 0.0245, 0.0245], [0.9, 0.027, 0.027, 0.027], [1, 0.0285, 0.0285, 0.0285]]), { ringe: 18, seiten: 20 }));
      u.dazu(R.kabel, rohr([auf(o, achse, 0.358), auf(o, achse, 0.37)], 0.0255, { ringe: 2, seiten: 20 }));
      u.dazu(R.gabel, rohr([auf(o, achse, 0.02), v3(0, 0, s * GZ)], () => [0.018, 0.018, 0.021], { ringe: 5, seiten: 14 }));
      u.dazu(R.gabel, scheibe(0.024, 0.03, 0, 0, s * GZ));
      // Zierlinie auf dem Tauchrohr.
      const zl = auf(o, achse, 0.2);
      u.dazu(R.schrift, rohr([v3(zl.x, zl.y, s * (GZ + 0.0252)).addScaledVector(achse, -0.075), v3(zl.x, zl.y, s * (GZ + 0.0252)).addScaledVector(achse, 0.075)], () => [0.0014, 0.0014, 0.006], { ringe: 3, seiten: 8 }));
    }
    u.dazu(R.akzent, scheibe(0.012, 0.21, 0, 0, 0, 16));
    // Gabelbrücke über dem Reifen.
    const br = auf(v3(zurAchse.x, zurAchse.y), achse, 0.335);
    const hoch = auf(v3(zurAchse.x, zurAchse.y), achse, 0.455);
    const vor = v3(0.026, 0.012);
    u.dazu(R.gabel, rohr([v3(br.x, br.y, -GZ), v3(hoch.x, hoch.y, -0.055).add(vor).addScaledVector(achse, -0.03), v3(hoch.x, hoch.y, 0).add(vor), v3(hoch.x, hoch.y, 0.055).add(vor).addScaledVector(achse, -0.03), v3(br.x, br.y, GZ)], () => [0.02, 0.012, 0.0115], { ringe: 34, seiten: 14, vorn }));
    // Kleines Schutzblech.
    const blech: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const w = 1.2 + i * 0.17;
      blech.push(v3(Math.cos(w) * (RAD_R + 0.022), Math.sin(w) * (RAD_R + 0.022)));
    }
    u.dazu(R.kabel, rohr(blech, () => [0.0022, 0.0022, 0.046], { ringe: 22, seiten: 12, vorn: v3(0, 0, 0).set(0.3, 1, 0), kante: 3.5 }));
    u.dazu(R.schwarzMetall, new THREE.BoxGeometry(0.036, 0.07, 0.036).translate(-0.105, 0.05, -0.062));
    u.nach(tauch);
  }
  const vorderrad = laufradBauen(R, false);
  const hinterrad = laufradBauen(R, true);
  tauch.add(vorderrad);
  heck.add(hinterrad);

  // ==================== Antrieb ====================
  const KZ = 0.056;
  const kurbel = new THREE.Group();
  rahmen.add(kurbel);
  const RB = 0.0735;
  {
    const t = new Teile();
    t.dazu(R.schwarzMetall, zahnrad(32, RB, 0.005, 0.02, 5).translate(0, 0, KZ));
    t.dazu(R.alu, scheibe(0.0165, 0.17));
    for (const s of [1, -1]) {
      const z = s * 0.078;
      t.dazu(R.schwarzMetall, rohr([v3(0, 0, z), v3(s * KURBEL * 0.5, 0, z + s * 0.008), v3(s * KURBEL, 0, z + s * 0.014)], tabelle([[0, 0.012, 0.012, 0.025], [0.2, 0.011, 0.011, 0.019], [0.85, 0.009, 0.009, 0.0145], [1, 0.0095, 0.0095, 0.018]]), { ringe: 18, seiten: 16, kante: 3 }));
      t.dazu(R.akzent, scheibe(0.013, 0.006, 0, 0, s * 0.092, 18));
    }
    t.nach(kurbel);
  }
  const pedalGeo = new Teile();
  const pedalVorlage = new THREE.Group();
  {
    for (const x of [-0.052, 0.052]) pedalGeo.dazu(R.schwarzMetall, new THREE.BoxGeometry(0.012, 0.016, 0.112).translate(x, 0, 0));
    for (const z of [-0.05, 0.05]) pedalGeo.dazu(R.schwarzMetall, new THREE.BoxGeometry(0.114, 0.016, 0.01).translate(0, 0, z));
    pedalGeo.dazu(R.schwarzMetall, new THREE.BoxGeometry(0.026, 0.017, 0.112));
    for (const x of [-0.052, 0.052]) for (const z of [-0.045, -0.015, 0.015, 0.045]) pedalGeo.dazu(R.alu, new THREE.CylinderGeometry(0.0018, 0.0018, 0.026, 5).translate(x, 0, z));
    pedalGeo.nach(pedalVorlage);
  }
  const pedale = [pedalVorlage, pedalVorlage.clone()];
  heck.add(...pedale);

  const kassette = new THREE.Group();
  hinterrad.add(kassette);
  {
    const t = new Teile();
    [0.119, 0.103, 0.09, 0.079, 0.069, 0.06, 0.052, 0.045, 0.039, 0.033, 0.028].forEach((r, i) => {
      t.dazu(i < 2 ? R.schwarzMetall : R.kette, zahnrad(Math.round(r * 430), r, 0.0026, Math.max(0.018, r - 0.028)).translate(0, 0, 0.031 + i * 0.0043));
    });
    t.dazu(R.schwarzMetall, scheibe(0.021, 0.05, 0, 0, 0.055, 18));
    t.nach(kassette);
  }
  const RK = 0.052;
  const KZH = 0.057;
  const schaltwerk = new THREE.Group();
  heck.add(schaltwerk);
  const ROLLE_O = v3(0.012, -0.128);
  const ROLLE_U = v3(0.035, -0.235);
  const RR = 0.0185;
  {
    const t = new Teile();
    t.dazu(R.schwarzMetall, rohr([v3(-0.004, -0.03, 0.092), v3(-0.034, -0.075, 0.096), v3(0.0, -0.118, 0.08)], () => [0.012, 0.012, 0.02], { ringe: 14, seiten: 14, kante: 2.6 }));
    for (const z of [KZH - 0.008, KZH + 0.012]) t.dazu(R.schwarzMetall, rohr([ROLLE_O.clone().setZ(z), v3(0.032, -0.18, z), ROLLE_U.clone().setZ(z)], () => [0.0014, 0.0014, 0.011], { ringe: 10, seiten: 8, kante: 3 }));
    for (const p of [ROLLE_O, ROLLE_U]) t.dazu(R.akzent, zahnrad(12, RR - 0.002, 0.004, 0.005).translate(p.x, p.y, KZH + 0.001));
    t.nach(schaltwerk);
  }
  const GLIEDER = 118;
  const kette = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.0085, 0.0075), R.kette, GLIEDER);
  kette.frustumCulled = false;
  heck.add(kette);

  // ==================== Bewegung ====================
  const d = new THREE.Object3D();
  const Q = new THREE.Quaternion();
  let letzte = '';
  const ketteLegen = (bb: THREE.Vector3, na: THREE.Vector3, weg: number) => {
    const pts: THREE.Vector3[] = [];
    const bogen = (m: THREE.Vector3, r: number, von: number, bis: number, n: number, z: number) => {
      for (let i = 0; i <= n; i++) {
        const w = von + ((bis - von) * i) / n;
        pts.push(v3(m.x + Math.cos(w) * r, m.y + Math.sin(w) * r, z));
      }
    };
    bogen(bb, RB, -1.35, 1.62, 14, KZ);
    bogen(na, RK, 1.62, 4.9, 12, KZH);
    pts.push(na.clone().add(ROLLE_O).add(v3(RR, 0.004, KZH)), na.clone().add(ROLLE_O).add(v3(RR * 0.5, -RR, KZH)));
    bogen(na.clone().add(ROLLE_U), RR, 2.7, 4.9, 6, KZH);
    pts.push(pts[0]!.clone());
    const l = [0];
    for (let i = 1; i < pts.length; i++) l.push(l[i - 1]! + pts[i]!.distanceTo(pts[i - 1]!));
    const ges = l[l.length - 1]!;
    const schritt = ges / GLIEDER;
    let k = 0;
    const versatz = (((weg % (schritt * 2)) + schritt * 2) % (schritt * 2)) / 1;
    for (let i = 0; i < GLIEDER; i++) {
      const s = (i * schritt + versatz) % ges;
      if (s < l[k]!) k = 0;
      while (l[k + 1]! < s) k++;
      const a = pts[k]!;
      const b = pts[k + 1]!;
      d.position.copy(a).lerp(b, (s - l[k]!) / Math.max(1e-6, l[k + 1]! - l[k]!));
      d.rotation.set(0, 0, Math.atan2(b.y - a.y, b.x - a.x));
      d.scale.set(schritt * 0.92, i % 2 ? 1 : 0.8, i % 2 ? 1 : 0.62);
      d.updateMatrix();
      kette.setMatrixAt(i, d.matrix);
    }
    kette.instanceMatrix.needsUpdate = true;
  };

  const aktualisieren = (e: RadEingabe) => {
    const { geo, pedalNah, pedalFern, radDrehung } = e;
    const bb = v3(geo.tretlager.x, -geo.tretlager.y);
    const na = v3(geo.nabeHinten.x, -geo.nabeHinten.y);
    for (const g of [rahmen, front]) {
      g.position.copy(bb);
      g.rotation.z = -geo.kippung;
    }
    const la = v3(geo.schwingenlager.x, -geo.schwingenlager.y);
    schwinge.position.copy(la);
    const ruhe = hinterachse.clone().sub(lager);
    const dreh = Math.atan2(na.y - la.y, na.x - la.x) - Math.atan2(ruhe.y, ruhe.x);
    schwinge.rotation.z = dreh;
    hinterrad.position.copy(na);
    hinterrad.rotation.z = -radDrehung;
    schaltwerk.position.copy(na);

    // Die Wippe folgt der Schwinge und drückt den Dämpfer zusammen.
    const so2 = strebeOben.clone().applyAxisAngle(QUER, dreh + geo.kippung).add(lager);
    const wd = Math.atan2(so2.y - WIPPE.y, so2.x - WIPPE.x) - Math.atan2(zurStrebe.y, zurStrebe.x);
    wippe.rotation.z = Math.atan2(Math.sin(wd), Math.cos(wd));
    const dOben = zumDaempfer.clone().applyAxisAngle(QUER, wippe.rotation.z).add(WIPPE).sub(DAEMPFER_UNTEN);
    const dl = dOben.length();
    daempfer.rotation.z = Math.atan2(-dOben.x, dOben.y);
    gehaeuse.position.y = dl;
    feder.scale.y = Math.max(0.3, (dl - 0.07) / (DL - 0.07));

    const hoch = 0.13 + 0.19 * geo.stuetze;
    sattel.position.copy(sr).addScaledVector(rohrRichtung, hoch);

    // Gabel: die Tauchrohre liegen in der Nabe, die im Bezug des gekippten Rahmens wandert.
    tauch.position.set(geo.nabeVorn.x, -geo.nabeVorn.y, 0).sub(bb).applyAxisAngle(QUER, geo.kippung);
    vorderrad.rotation.z = -radDrehung + geo.kippung;

    // Kurbel: aus der Lage des nahen Pedals.
    const kw = Math.atan2(-pedalNah.y - bb.y, pedalNah.x - bb.x);
    kurbel.rotation.z = kw + geo.kippung;
    pedale[0]!.position.set(pedalNah.x, -pedalNah.y, PEDAL_Z);
    pedale[1]!.position.set(pedalFern.x, -pedalFern.y, -PEDAL_Z);
    if (pedalNah === pedalFern || pedalNah.x === geo.tretlager.x) {
      // Im Sturz steht die Kurbel einfach waagerecht.
      kurbel.rotation.z = 0;
      pedale[0]!.position.set(bb.x + KURBEL, bb.y, PEDAL_Z);
      pedale[1]!.position.set(bb.x - KURBEL, bb.y, -PEDAL_Z);
    }
    // Die Kette nur neu legen, wenn sich etwas bewegt hat: stehend rollt man ohne zu treten.
    const jetzt = `${kw.toFixed(3)}|${bb.y.toFixed(4)}|${na.x.toFixed(4)}`;
    if (jetzt !== letzte) {
      letzte = jetzt;
      ketteLegen(bb, na, kw * RB);
    }

    const w = e.whip ?? 0;
    if (w === 0) {
      heck.quaternion.identity();
      heck.position.set(0, 0, 0);
    } else {
      const ax = achse.clone().applyAxisAngle(QUER, -geo.kippung);
      Q.setFromAxisAngle(ax, w);
      const p = v3(geo.steuerkopf.x, -geo.steuerkopf.y);
      heck.quaternion.copy(Q);
      heck.position.copy(p).sub(p.clone().applyQuaternion(Q));
    }
  };

  return { gruppe: wurzel, aktualisieren };
}
