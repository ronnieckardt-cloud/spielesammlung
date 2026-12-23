import * as THREE from 'three';
import type { Auto } from './fahrzeug';
import { Bauer, ton } from './bauer';
import type { Art, Werkstoffe } from './oberflaechen';
import { WAGEN_HALB, type Wagenart } from './verkehr';

/**
 * Autos, Kurier-Ringe, Staub und Bremsspuren — reine Darstellung, keine Regel.
 *
 * Die Modelle schauen in +z, genau wie die Figuren, damit überall dieselbe Umrechnung von `blick` gilt.
 */

/** Heller als Weiß — nur dadurch springt der Leuchtfilter darauf an. */
const LEUCHTGELB = new THREE.Color(0xffc21f).multiplyScalar(1.7);
export const LACKE = ['#d8523c', '#3f7fb8', '#4f9360', '#8a64a8', '#e0a82e', '#efe6d4'];

/** [z, halbe Breite, Unterkante, Oberkante, Rundung 0 (Kasten) bis 1 (Ei)] */
type Spant = readonly [number, number, number, number, number?];

/** Eine glatte Haut über Spanten: So bekommt ein Blech Wölbung statt Kanten. */
function haut(spanten: readonly Spant[]): THREE.BufferGeometry {
  const E = 20;
  const [p, idx]: [number[], number[]] = [[], []];
  for (const [z, b, u, o, r = 0.5] of spanten) {
    const e = 2 / (2 + (1 - r) * 5);
    for (let i = 0; i < E; i++) {
      const w = (i / E) * Math.PI * 2;
      const [c, s] = [Math.cos(w), Math.sin(w)];
      p.push(Math.sign(c) * Math.abs(c) ** e * b, (u + o) / 2 + (Math.sign(s) * Math.abs(s) ** e * (o - u)) / 2, z);
    }
  }
  const n = spanten.length;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < E; i++) {
    const [a, b] = [j * E + i, j * E + ((i + 1) % E)];
    idx.push(a, b, b + E, a, b + E, a + E);
  }
  for (const [j, vorn] of [[0, false], [n - 1, true]] as const) {
    const m = p.length / 3;
    const [z, , u, o] = spanten[j]!;
    p.push(0, (u + o) / 2, z);
    for (let i = 0; i < E; i++) {
      const [a, b] = [j * E + i, j * E + ((i + 1) % E)];
      idx.push(...(vorn ? [m, a, b] : [m, b, a]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
type P = readonly [number, number, number];
function stab(b: Bauer, a: P, e: P, r: number, f: string, art: Art) {
  const [va, ve] = [new THREE.Vector3(...a), new THREE.Vector3(...e)];
  const l = va.distanceTo(ve);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ve.clone().sub(va).normalize());
  const w = new THREE.Euler().setFromQuaternion(q);
  const m = va.add(ve).multiplyScalar(0.5);
  b.kapsel(r, l, f, art, [m.x, m.y, m.z], [w.x, w.y, w.z]);
}

const CREME = '#f3ead6';
const CHROM = '#b9bfc4';
const DUNKEL = '#2b2d36';
const SCHEIBE = '#5f8397';

function radBauen(r: number, breit: number): THREE.BufferGeometry {
  const b = new Bauer(0, true);
  b.rein(new THREE.TorusGeometry(r - breit * 0.42, breit * 0.44, 10, 26), '#2f3036', 'asphalt', [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, 1.12]);
  b.rolle(r * 0.66, r * 0.66, breit * 0.72, '#3a3c44', 'glatt', [0, 0, 0], [0, 0, Math.PI / 2], 22);
  for (const s of [-1, 1]) {
    b.rolle(r * 0.56, r * 0.62, 0.03, CHROM, 'lack', [s * breit * 0.4, 0, 0], [0, 0, (-s * Math.PI) / 2], 22).kugel(r * 0.3, CREME, 'lack', [s * breit * 0.42, 0, 0], [0.35, 1, 1]);
    for (let i = 0; i < 5; i++) b.kugel(r * 0.09, '#6d737a', 'glatt', [s * breit * 0.46, Math.cos(i * 1.257) * r * 0.44, Math.sin(i * 1.257) * r * 0.44], [0.5, 1, 1]);
  }
  return b.eins();
}

type Bau = { r: number; achse: number; spur: number };
function aufbauBauen(art: Wagenart, lack: string, kurier: boolean): { geo: THREE.BufferGeometry; bau: Bau } {
  const b = new Bauer(0, true);
  const L = WAGEN_HALB[art];
  const dunkler = ton(lack, 0.82);
  const gross = art === 'transporter' || art === 'bus';
  const r = art === 'bus' ? 0.44 : gross ? 0.4 : 0.36;
  const achse = art === 'bus' ? 1.9 : L * 0.62;
  const B = gross ? 0.88 : 0.82;
  const boden = 0.27;
  const guertel = gross ? 1.05 : 0.9;
  if (gross) {
    const dach = art === 'bus' ? 2.35 : 2.15;
    b.rein(haut([[-L, B * 0.86, 0.36, dach - 0.2, 0.2], [-L + 0.08, B * 0.97, boden, dach - 0.05, 0.2], [-L + 0.5, B, boden, dach, 0.2], [L - 0.95, B, boden, dach, 0.2], [L - 0.45, B * 0.99, boden, dach - 0.12, 0.25], [L - 0.16, B * 0.95, boden, dach - 0.62, 0.3], [L, B * 0.84, 0.36, guertel - 0.02, 0.35]]), lack, 'lack');
    // Dach und Bauchbinde heller.
    b.rein(haut([[-L + 0.1, B * 0.86, dach - 0.1, dach + 0.02, 0.4], [-L + 0.5, B * 0.93, dach - 0.1, dach + 0.05, 0.4], [L - 1, B * 0.93, dach - 0.1, dach + 0.05, 0.4], [L - 0.5, B * 0.88, dach - 0.2, dach - 0.06, 0.4]]), CREME, 'lack');
    b.kasten(0, guertel - 0.12, -0.1, B * 2 + 0.015, 0.08, L * 2 - 0.9, CREME, 'lack');
    const scheiben = art === 'bus' ? 5 : 1;
    const yf = guertel + 0.46;
    for (const s of [-1, 1]) {
      for (let i = 0; i < scheiben; i++) b.kasten(s * (B + 0.002), yf, L - 1.15 - i * 0.98, 0.03, 0.68, 0.84, SCHEIBE, art === 'bus' ? 'fensterlicht' : 'glas');
      b.kasten(s * (B + 0.002), yf - 0.62, L - 1.15, 0.025, 0.05, 0.16, CHROM, 'lack');
      b.kasten(s * (B + 0.003), 1.0, L - 1.62, 0.02, 1.4, 0.025, dunkler);
    }
    b.viereck([-B * 0.84, guertel + 0.06, L - 0.02], [B * 0.84, guertel + 0.06, L - 0.02], [B * 0.8, dach - 0.3, L - 0.42], [-B * 0.8, dach - 0.3, L - 0.42], SCHEIBE, 'glas');
    b.kasten(0, guertel + 0.42, -L + 0.02, B * 1.5, 0.56, 0.05, SCHEIBE, 'glas');
    if (art === 'bus') b.kasten(0, dach - 0.14, L - 0.42, 0.95, 0.2, 0.12, '#ffd98a', 'leuchte');
  } else {
    const kombi = art === 'kombi';
    b.rein(haut([[-L, B * 0.72, 0.4, 0.72, 0.45], [-L + 0.09, B * 0.9, boden + 0.02, guertel - 0.06, 0.4], [-L + 0.42, B * 0.99, boden, guertel + 0.02, 0.34], [-0.2, B, boden, guertel + 0.03, 0.3], [L * 0.42, B, boden, guertel, 0.32], [L * 0.68, B * 0.98, boden, guertel - 0.05, 0.38], [L - 0.14, B * 0.92, boden + 0.02, guertel - 0.17, 0.45], [L, B * 0.74, 0.38, 0.64, 0.5]]), lack, 'lack');
    const [hv, vv] = [kombi ? -L + 0.16 : -L + 0.5, L * 0.44];
    const dach = kombi ? 1.52 : 1.48;
    const kab: Spant[] = [[hv, B * 0.8, guertel - 0.1, guertel + 0.02, 0.3], [hv + (kombi ? 0.16 : 0.42), B * 0.8, guertel - 0.1, dach - 0.06, 0.3], [hv + (kombi ? 0.45 : 0.75), B * 0.79, guertel - 0.1, dach, 0.3], [vv - 0.75, B * 0.79, guertel - 0.1, dach, 0.3], [vv - 0.5, B * 0.8, guertel - 0.1, dach - 0.07, 0.3], [vv, B * 0.82, guertel - 0.1, guertel - 0.01, 0.3]];
    b.rein(haut(kab), SCHEIBE, 'glas');
    b.rein(haut([[hv + (kombi ? 0.13 : 0.4), B * 0.74, dach - 0.1, dach - 0.01, 0.5], [hv + (kombi ? 0.4 : 0.72), B * 0.82, dach - 0.1, dach + 0.045, 0.5], [vv - 0.8, B * 0.82, dach - 0.1, dach + 0.045, 0.5], [vv - 0.5, B * 0.76, dach - 0.12, dach - 0.02, 0.5]]), kurier ? CREME : lack, 'lack');
    for (const s of [-1, 1]) {
      const x = s * B * 0.8;
      stab(b, [x, guertel, vv - 0.02], [x * 0.95, dach - 0.05, vv - 0.52], 0.032, lack, 'lack');
      stab(b, [x * 1.01, guertel, (hv + vv) / 2 - 0.05], [x * 0.97, dach - 0.03, (hv + vv) / 2 - 0.1], 0.036, lack, 'lack');
      stab(b, [x, guertel, hv + 0.06], [x * 0.95, dach - 0.05, hv + (kombi ? 0.2 : 0.46)], kombi ? 0.045 : 0.06, lack, 'lack');
      // Spiegel, Türfuge, Griff, Zierleiste.
      b.kugel(0.075, lack, 'lack', [s * (B + 0.07), guertel + 0.1, vv - 0.18], [0.9, 0.75, 0.7]);
      b.kasten(s * (B - 0.002), 0.64, (hv + vv) / 2 - 0.06, 0.012, 0.52, 0.018, dunkler).kasten(s * (B - 0.002), 0.64, vv - 0.1, 0.012, 0.5, 0.018, dunkler);
      b.kapsel(0.016, 0.09, CHROM, 'lack', [s * (B + 0.006), guertel - 0.09, (hv + vv) / 2 + 0.06], [Math.PI / 2, 0, 0]);
      b.kapsel(0.014, L * 1.1, CHROM, 'lack', [s * (B - 0.004), 0.55, 0], [Math.PI / 2, 0, 0]);
    }
    b.kasten(0, 1.05, vv - 0.32, 1.1, 0.05, 0.1, '#3a3038');
    if (kurier) b.kasten(0, guertel - 0.02, L * 0.62, 0.3, 0.03, 0.75, CREME, 'lack', 0, 0.09);
  }
  // Radhäuser, Stoßstangen, Lichter, Kennzeichen: bei allen gleich.
  for (const z of [achse, -achse]) for (const s of [-1, 1]) {
    b.rolle(r + 0.07, r + 0.07, 0.2, '#1f2026', 'glatt', [s * (B - 0.085), r + 0.01, z], [0, 0, Math.PI / 2], 22);
    b.rein(new THREE.TorusGeometry(r + 0.075, 0.035, 8, 22, Math.PI), lack, 'lack', [s * (B + 0.005), r + 0.01, z], [0, Math.PI / 2, 0]);
  }
  for (const v of [1, -1]) {
    b.kapsel(0.065, B * 1.42, gross ? '#3a3c44' : CHROM, 'lack', [0, 0.4, v * (L + 0.015)], [0, 0, Math.PI / 2]);
    b.kasten(0, 0.5, v * (L + 0.05), 0.42, 0.11, 0.03, '#fbf6e6');
    for (const s of [-1, 1]) {
      const y = gross ? 0.68 : 0.6;
      if (v > 0) {
        b.rolle(0.135, 0.135, 0.09, CHROM, 'lack', [s * B * 0.66, y, L - 0.03], [Math.PI / 2, 0, 0], 20).kugel(0.115, '#fff3cf', 'leuchte', [s * B * 0.66, y, L + 0.01], [1, 1, 0.45]);
        b.kugel(0.045, '#f0a030', 'leuchte', [s * B * 0.92, y, L - 0.1]);
      } else b.kasten(s * B * 0.72, y + 0.02, -L + 0.015, 0.2, 0.15, 0.06, '#a8281f', 'leuchte');
    }
  }
  for (let i = 0; i < 4; i++) b.kasten(0, (gross ? 0.6 : 0.52) + i * 0.05, L + 0.012, 0.52, 0.022, 0.03, i % 2 ? CHROM : DUNKEL, 'lack');
  if (kurier) {
    // Dachträger mit Paketen: Es ist ein Kurierwagen, das soll man sehen.
    for (const z of [0.05, -0.75]) b.kapsel(0.018, 1.1, CHROM, 'lack', [0, 1.58, z], [0, 0, Math.PI / 2]);
    b.kasten(-0.24, 1.78, -0.42, 0.62, 0.34, 0.56, '#c0905a', 'stoff').kasten(0.38, 1.73, -0.18, 0.46, 0.24, 0.44, '#d8b27a', 'stoff', 0.12).kasten(0.34, 1.7, -0.74, 0.4, 0.2, 0.36, '#a87848', 'stoff', -0.1);
    b.kasten(-0.24, 1.785, -0.42, 0.09, 0.35, 0.575, '#3f7fb8', 'stoff').kasten(0.38, 1.735, -0.18, 0.47, 0.245, 0.07, '#d2504a', 'stoff', 0.12);
  }
  return { geo: b.eins(), bau: { r, achse, spur: B - 0.1 } };
}

const vorrat = new Map<string, { geo: THREE.BufferGeometry; rad: THREE.BufferGeometry; bau: Bau }>();
function modell(art: Wagenart, lack: string, kurier: boolean) {
  const s = `${art}${lack}${kurier}`;
  let m = vorrat.get(s);
  if (!m) {
    const a = aufbauBauen(art, lack, kurier);
    vorrat.set(s, (m = { ...a, rad: radBauen(a.bau.r, 0.24) }));
  }
  return m;
}
export function autosFreigeben() {
  for (const m of vorrat.values()) {
    m.geo.dispose();
    m.rad.dispose();
  }
  vorrat.clear();
}

let kegelBild: THREE.Texture | null = null;
/** Lichtkegel auf der Straße, nachts. */
function kegelBauen(stoff: THREE.Material, L: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(4.6, 8);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, stoff);
  m.position.set(0, 0.07, L + 3.9);
  return m;
}
export function kegelStoff(): THREE.MeshBasicMaterial {
  if (!kegelBild) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const bild = g.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      const vor = 1 - j / 127;
      const quer = Math.abs(i / 63.5 - 1) / (0.28 + vor * 0.72);
      const k = Math.max(0, 1 - quer * quer) * Math.max(0, 1 - vor) ** 1.3 * Math.min(1, vor * 12);
      bild.data.set([255, 236, 190, k * 255], (j * 128 + i) * 4);
    }
    g.putImageData(bild, 0, 0);
    kegelBild = new THREE.CanvasTexture(c);
  }
  return new THREE.MeshBasicMaterial({ map: kegelBild, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
}

type Lage = { x: number; z: number; blick: number; tempo: number; lenk: number; stoss?: number };

export function autoBauen(w: Werkstoffe, kegel: THREE.Material, art: Wagenart = 'klein', lack = LACKE[0]!, kurier = false) {
  const gruppe = new THREE.Group();
  const m = modell(art, lack, kurier);
  const netz = (g: THREE.BufferGeometry) => {
    const n = new THREE.Mesh(g, w.ding);
    n.castShadow = n.receiveShadow = true;
    return n;
  };
  /** Alles Gefederte — neigt sich in der Kurve, die Räder bleiben am Boden. */
  const aufbau = netz(m.geo);
  gruppe.add(aufbau);
  const licht = kegelBauen(kegel, WAGEN_HALB[art]);
  gruppe.add(licht);
  const raeder = [1, -1].flatMap((v) => [-1, 1].map((s) => {
    const lenker = new THREE.Group();
    lenker.position.set(s * m.bau.spur, m.bau.r, v * m.bau.achse);
    const rad = netz(m.rad);
    lenker.add(rad);
    gruppe.add(lenker);
    return { lenker, rad, vorn: v > 0 };
  }));
  let neigung = 0;
  let nicken = 0;
  let letztesTempo = 0;
  const zeigen = (a: Lage, dt: number) => {
    gruppe.position.set(a.x, 0, a.z);
    gruppe.rotation.y = -a.blick + Math.PI / 2;
    for (const r of raeder) {
      r.rad.rotation.x += (a.tempo * dt) / m.bau.r;
      if (r.vorn) r.lenker.rotation.y = -a.lenk * 0.45;
    }
    const weich = Math.min(1, dt * 8);
    neigung += (-a.lenk * (a.tempo / 11.5) * 0.09 - neigung) * weich;
    const schub = dt > 0 ? (a.tempo - letztesTempo) / dt : 0;
    letztesTempo = a.tempo;
    nicken += (Math.max(-0.06, Math.min(0.045, -schub * 0.004)) - nicken) * weich;
    aufbau.rotation.set(nicken + (a.stoss ?? 0) * 0.06, 0, neigung);
  };
  const lackieren = (f: string) => { aufbau.geometry = modell(art, f, kurier).geo; };
  return { gruppe, licht, zeigen, lackieren };
}

/** Die Ringe der Kuriertour und der Pfeil über dem Autodach. */
export function ringeBauen(anfang: readonly { x: number; z: number }[]) {
  let orte = anfang;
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

  // So viele Ringe, wie die längste Tour hat.
  const stellen = Array.from({ length: 9 }, (_, i) => orte[i % orte.length]!).map((o) => {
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

  const zeigen = (naechster: number | null, zeit: number, auto: Auto | null, ringe: readonly { x: number; z: number }[]) => {
    if (ringe !== orte) {
      orte = ringe;
      stellen.forEach((ort, i) => { const o = orte[i % orte.length]!; ort.position.set(o.x, 0, o.z); });
    }
    stellen.forEach((ort, i) => {
      // Nur der nächste Ring steht da. Fünf gleichzeitig wären ein Suchbild.
      ort.visible = i === naechster;
      const puls = 1 + Math.sin(zeit * 5) * 0.04; // 0,8 Hz, unter der Projektgrenze
      ort.scale.set(puls, 1, puls);
    });
    pfeil.visible = naechster !== null && auto !== null;
    if (pfeil.visible) {
      const ziel = orte[naechster!]!;
      pfeil.position.set(auto!.x, 2.9 + Math.sin(zeit * 4) * 0.1, auto!.z);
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
