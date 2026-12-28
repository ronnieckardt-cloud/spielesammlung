import * as THREE from 'three';
import type { Held } from './bewegung';
import { Form, ton } from './form3d';
import type { Lack, Radmodell } from './raeder';
import { mitSonne, type Uni } from './stoffe3d';
import { POGOTAKT } from './rad';
import type { TrickArt } from './tricks';
import { TEILE_SERIE, type Teile } from './radteile';

/**
 * Das Trial-Rad, aus Rohren gebaut. Vorn ist +z, die Kette liegt rechts bei −x, der Ursprung zwischen den Rädern am Boden.
 * Rahmen, Lenkung und Kurbel sind eigene Gruppen: Beim Barspin dreht nur die Lenkung, beim Tailwhip alles außer ihr.
 */
type P3 = [number, number, number];
/** Wo der Fahrer sitzt und greift, in den Maßen des Rads. `[0]` ist links (+x). */
export type Radsitz = { ort: THREE.Vector3; dreh: THREE.Quaternion; griffe: [THREE.Vector3, THREE.Vector3]; pedale: [THREE.Vector3, THREE.Vector3]; huefte: THREE.Vector3; /** 0 = Hände und Füße fest am Rad, 1 = frei. */ los: { hand: number; fuss: number }; /** Lehnt den Oberkörper in die Kurve. */ kipp: number; /** Wohin der Kopf sich zusätzlich wendet (nur im Introfilm). */ kopf?: [number, number] };
const V = (p: P3) => new THREE.Vector3(...p);
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const T = Math.PI / 2;

/** Ein Rohr zwischen zwei Punkten, auch oval und verjüngt. */
function rohr(f: Form, a: P3, b: P3, r0: number, r1: number, farbe: string, breit = 1, n = 14) {
  const [p, q] = [V(a), V(b)];
  const l = p.distanceTo(q);
  const g = new THREE.CylinderGeometry(r1, r0, l, n, 1).scale(breit, 1, 1);
  const y = q.clone().sub(p).normalize();
  const x = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x).normalize();
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)).setPosition(p.add(q).multiplyScalar(0.5)));
  f.rein(g, farbe);
}
const kurve = (f: Form, punkte: P3[], r: number, farbe: string, n = 24, rund = 8) => f.rein(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map(V), false, 'catmullrom', 0.35), n, r, rund), farbe);

/** `licht` strahlt von selbst: Leuchtspeichen, Glutreifen, Glühwürmchen. */
type Satz = { lack: Form; metall: Form; gummi: Form; licht: Form };
const satz = (): Satz => ({ lack: new Form(), metall: new Form(), gummi: new Form(), licht: new Form() });
const BUNT = ['#ff5d4a', '#ffd23f', '#5ac8a8', '#5aa0ff', '#e77fd0'];

function schrift(text: string, farbe: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  g.font = 'italic 900 104px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = farbe; g.fillText(text, 256, 68, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function radBauen(m: Radmodell, l: Lack, u: Uni, teile: Teile = TEILE_SERIE) {
  const F = m.form;
  const R = F.rad / 2;
  const a = F.stand / 2;
  const trial = F.art === 'trial';
  const klapp = F.art === 'klapp';
  const berg = F.art === 'berg';
  const lackF = l.farbe;
  const [dunkel, hell] = [ton(lackF, 0.62), ton(lackF, 1.25)];
  const schwarz = '#17191c';
  const stahl = '#b9bfc4';
  // --- Geometrie: Steuerachse, Tretlager, Sattelknoten ---
  const w = trial ? 0.31 : F.art === 'dirt' ? 0.36 : berg ? 0.45 : 0.32;
  const A: P3 = [0, Math.cos(w), -Math.sin(w)];
  const Q: P3 = [0, Math.sin(w), Math.cos(w)];
  const lang = trial ? 0.385 + (F.rad - 0.5) * 0.35 : F.art === 'dirt' ? 0.47 : berg ? 0.545 : 0.35;
  const nabeV: P3 = [0, R, a];
  const nabeH: P3 = [0, R, -a];
  const krone = add(add(nabeV, A, lang), Q, -0.036);
  const steuer = trial ? 0.115 : klapp ? 0.15 : 0.125;
  const kopf = add(krone, A, steuer);
  const lager: P3 = [0, R + (trial ? 0.035 : klapp ? 0.02 : berg ? 0.0 : 0.005), -a + (trial ? 0.355 : F.art === 'dirt' ? 0.385 : berg ? 0.435 : 0.4)];
  const knoten: P3 = trial ? [0, 0.445, lager[2] - 0.075] : klapp ? [0, 0.46, lager[2] - 0.055] : [0, F.sattel - 0.13, lager[2] - (berg ? 0.11 : 0.12)];
  const muell: { dispose(): void }[] = [];
  const merken = <X extends { dispose(): void }>(x: X): X => { muell.push(x); return x; };
  const lackStoff = merken(mitSonne(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: l.id === 'chrom' || l.id === 'gold' ? 0.16 : 0.34, metalness: l.id === 'chrom' || l.id === 'gold' ? 0.95 : 0.35, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.1 }), u));
  const metallStoff = merken(mitSonne(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85, envMapIntensity: 1.1 }), u));
  const gummiStoff = merken(mitSonne(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.5 }), u));
  const lichtStoff = merken(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const rein = (wo: THREE.Object3D, s: Satz, von: P3 = [0, 0, 0]) => { for (const [f, q] of [[s.lack, lackStoff], [s.metall, metallStoff], [s.gummi, gummiStoff], [s.licht, lichtStoff]] as const) if (!f.leer) { const n = new THREE.Mesh(merken(f.fertig().translate(-von[0], -von[1], -von[2])), q); n.castShadow = n.receiveShadow = true; wo.add(n); } };
  const wurzel = new THREE.Group();
  /** Alles, was beim Tailwhip um die Steuerachse fliegt. */
  const heck = new THREE.Group(); heck.position.set(...krone); wurzel.add(heck);
  const lenkung = new THREE.Group(); lenkung.position.set(...krone); wurzel.add(lenkung);

  // --- Rahmen ---
  const r = satz();
  rohr(r.lack, add(krone, A, 0.004), add(kopf, A, -0.004), 0.026, 0.0255, lackF);
  for (const p of [add(krone, A, 0.008), add(kopf, A, -0.008)]) rohr(r.metall, add(p, A, -0.007), add(p, A, 0.007), 0.0285, 0.0285, m.bremse);
  if (klapp) {
    // Ein einziges tiefes Rohr mit Scharnier: So faltet man ein Rad in den Kofferraum.
    const mitte: P3 = [0, 0.36, 0.02];
    kurve(r.lack, [add(krone, A, 0.05), [0, 0.45, 0.2], mitte, [0, 0.335, -0.08], [0, 0.35, knoten[2] + 0.012]], 0.0245, lackF, 40, 14);
    r.metall.kasten(0, 0.352, 0.02, 0.062, 0.062, 0.018, stahl).kasten(0.036, 0.36, 0.02, 0.014, 0.05, 0.03, schwarz); r.metall.rein(new THREE.CapsuleGeometry(0.006, 0.06, 4, 8), stahl, [0.05, 0.375, 0.02], [0.5, 0, 0]);
  } else {
    rohr(r.lack, add(krone, A, 0.03), add(lager, [0, 0.012, 0.012]), trial ? 0.028 : 0.031, trial ? 0.025 : 0.027, lackF, 0.92);
    if (trial) kurve(r.lack, [add(krone, A, 0.093), [0, 0.6, krone[2] - 0.16], [0, 0.49, knoten[2] + 0.12], add(knoten, [0, -0.012, 0])], 0.0185, lackF, 26, 12);
    else rohr(r.lack, add(krone, A, 0.1), knoten, 0.023, 0.019, lackF, 1.05);
    // Knotenblech am Steuerrohr: Hier landet bei jedem Sprung die ganze Wucht.
    r.lack.rein(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.11, -0.035), new THREE.Vector2(0.09, 0.03), new THREE.Vector2(0, 0.05)]), { depth: 0.007, bevelEnabled: false }).translate(0, 0, -0.0035).rotateY(T), dunkel, add(krone, A, 0.04));
  }
  rohr(r.lack, add(lager, [0, 0.01, 0]), knoten, 0.0185, 0.0175, lackF);
  rohr(r.metall, [-0.041, lager[1], lager[2]], [0.041, lager[1], lager[2]], 0.0235, 0.0235, schwarz, 1, 18);
  for (const s of [-1, 1]) {
    const ende: P3 = [s * 0.062, nabeH[1], nabeH[2]];
    kurve(r.lack, [[s * 0.026, lager[1], lager[2] - 0.015], [s * 0.046, lager[1] - 0.004, lager[2] - 0.12], [s * 0.06, nabeH[1] + 0.002, nabeH[2] + 0.07], ende], 0.0115, berg ? dunkel : lackF, 20, 10);
    kurve(r.lack, [[s * 0.016, knoten[1] - 0.012, knoten[2] - 0.006], [s * 0.044, (knoten[1] + R) / 2 + 0.03, (knoten[2] + nabeH[2]) / 2 + 0.005], [s * 0.058, nabeH[1] + 0.04, nabeH[2] + 0.022], ende], 0.0085, berg ? dunkel : lackF, 20, 10);
    r.metall.kasten(s * 0.062, nabeH[1], nabeH[2], 0.012, 0.05, 0.056, stahl).rolle(0.011, 0.011, 0.02, schwarz, [s * 0.075, nabeH[1], nabeH[2]], [0, 0, T], 10);
  }
  if (berg) {
    // Wippe und Dämpfer mit oranger Feder
    const [o, un]: [P3, P3] = [[0, knoten[1] - 0.03, knoten[2] + 0.09], [0, lager[1] + 0.1, lager[2] + 0.13]];
    rohr(r.metall, o, un, 0.011, 0.011, '#d6dade'); rohr(r.metall, add(o, [0, -0.02, 0.006]), add(un, [0, 0.05, -0.014]), 0.019, 0.019, schwarz);
    const k = V(o); const e = V(un); for (let i = 0; i < 7; i++) { const p = k.clone().lerp(e, 0.2 + i * 0.1); const g = new THREE.TorusGeometry(0.025, 0.0045, 6, 18).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), e.clone().sub(k).normalize())); r.lack.rein(g, l.zwei, [p.x, p.y, p.z]); }
    for (const s of [-1, 1]) rohr(r.metall, [s * 0.026, knoten[1] - 0.03, knoten[2] + 0.095], [s * 0.034, knoten[1] - 0.045, knoten[2] - 0.045], 0.011, 0.011, m.bremse);
  }
  // Sattel: beim Trial nur ein Polster, auf dem niemand sitzt
  const sitz: P3 = [0, F.sattel, knoten[2] - (F.sattel - knoten[1]) * 0.28];
  rohr(r.metall, add(knoten, [0, -0.03, 0.006]), add(sitz, [0, -0.028, 0]), 0.0135, 0.0135, klapp ? '#d8dcdf' : schwarz);
  rohr(r.metall, add(knoten, [0, -0.002, 0]), add(knoten, [0, 0.014, -0.004]), 0.021, 0.021, m.bremse);
  { const s = klapp ? 1.35 : trial ? 0.86 : 1; r.gummi.haut([[0, sitz[1] - 0.004, sitz[2] + 0.125 * s], [0, sitz[1] + 0.006, sitz[2] + 0.06 * s], [0, sitz[1] + 0.004, sitz[2]], [0, sitz[1] + 0.012, sitz[2] - 0.07 * s], [0, sitz[1] + 0.022, sitz[2] - 0.115 * s]], [[0.006, 0.01, 0.01], [0.017 * s, 0.015, 0.015], [0.026 * s, 0.016, 0.016], [0.058 * s, 0.017, 0.02], [0.03 * s, 0.008, 0.012]], klapp ? '#4a2f1d' : '#1d2024', 14); }
  if (klapp) {
    for (const q of [nabeV, nabeH]) { const g = new THREE.TorusGeometry(R + 0.022, 0.026, 8, 30, 2.5).scale(1, 1, 0.75).rotateZ(q === nabeV ? 0.75 : 0.35).rotateY(-T); if (q === nabeH) r.lack.rein(g, hell, q); }
    // Gepäckträger
    for (const s of [-1, 1]) { kurve(r.metall, [[s * 0.05, 0.56, knoten[2] - 0.03], [s * 0.055, 0.565, -a - 0.12], [0, 0.565, -a - 0.17]], 0.006, stahl, 14, 6); rohr(r.metall, [s * 0.062, R, -a], [s * 0.052, 0.562, -a - 0.06], 0.005, 0.005, stahl); } for (let i = 0; i < 4; i++) rohr(r.metall, [-0.053, 0.565, -a + 0.03 - i * 0.045], [0.053, 0.565, -a + 0.03 - i * 0.045], 0.005, 0.005, stahl);
    r.metall.rolle(0.018, 0.022, 0.03, '#c8322a', [0, 0.53, -a - 0.175], [T, 0, 0], 12);
  }
  // Hintere Bremse, links: Scheibe am Rad, Sattel am Rahmen
  const zange = (s: Satz, bei: P3, dreh: number) => { s.metall.rein(new THREE.BoxGeometry(0.036, 0.062, 0.036), m.bremse, bei, [dreh, 0, 0]).rein(new THREE.BoxGeometry(0.04, 0.03, 0.02), schwarz, add(bei, [0, 0.004, 0]), [dreh, 0, 0]); for (const d of [-0.018, 0.018]) s.metall.rolle(0.008, 0.008, 0.044, stahl, [bei[0], bei[1] + d * Math.cos(dreh), bei[2] + d * Math.sin(dreh)], [0, 0, T], 8); };
  if (!klapp) { zange(r, [0.046, nabeH[1] + 0.068, nabeH[2] + 0.052], 0.75); kurve(r.gummi, [[0.05, nabeH[1] + 0.1, nabeH[2] + 0.06], [0.05, (knoten[1] + R) / 2 + 0.05, (knoten[2] + nabeH[2]) / 2 + 0.03], [0.03, knoten[1] + 0.02, knoten[2] + 0.05], [0.03, krone[1] + 0.03, krone[2] - 0.1], [0.045, krone[1] + 0.08, krone[2] - 0.01]], 0.0032, schwarz, 36, 5); }
  // Kette: Blatt, Ritzel und zwei gespannte Trume
  const kx = -0.047;
  const [zv, zh] = [trial ? 0.038 : 0.062, trial ? 0.032 : 0.036];
  for (const s of [-1, 1]) { const [p, q]: [P3, P3] = [[kx, lager[1] + s * zv, lager[2]], [kx, nabeH[1] + s * zh, nabeH[2]]]; const n = Math.round(V(p).distanceTo(V(q)) / 0.013); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; r.metall.rein(new THREE.BoxGeometry(i % 2 ? 0.007 : 0.0046, 0.008, 0.011), i % 2 ? '#8d9398' : '#5d6469', [kx, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], [Math.atan2(-(q[1] - p[1]), q[2] - p[2]), 0, 0]); } }
  for (const [o, rad, dir] of [[lager, zv, 1], [nabeH, zh, -1]] as const) for (let i = 0; i <= 8; i++) { const b = -T + (i / 8) * Math.PI; r.metall.rein(new THREE.BoxGeometry(0.0065, 0.008, 0.012), '#767c81', [kx, o[1] + Math.sin(b) * rad, o[2] + Math.cos(b) * rad * dir], [T - b * dir, 0, 0]); }
  rein(heck, r, krone);
  if (!klapp) {
    // Der Schriftzug sitzt auf dem Unterrohr, auf jeder Seite lesbar.
    const t = merken(schrift('LEAP', l.zwei));
    const st = merken(mitSonne(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }), u));
    const [p, q] = [V(add(krone, A, 0.03)), V(lager)];
    const mitte = p.clone().lerp(q, 0.47).sub(V(krone));
    const neig = Math.atan2(p.y - q.y, p.z - q.z);
    for (const s of [-1, 1]) { const n = new THREE.Mesh(merken(new THREE.PlaneGeometry(0.19, 0.048)), st); n.position.copy(mitte); n.position.x = s * (trial ? 0.0262 : 0.0282); n.rotation.set(0, s * T, 0); n.rotateZ(s > 0 ? neig : -neig); if (s > 0) n.rotateZ(0); heck.add(n); }
  }

  // --- Lenkung: Gabel, Vorbau, Lenker, Hebel ---
  const g = satz();
  if (F.feder) {
    for (const s of [-1, 1]) { const o: P3 = [s * 0.062, krone[1], krone[2]]; const e: P3 = [s * 0.062, nabeV[1], nabeV[2]]; const m2: P3 = [s * 0.062, krone[1] + (nabeV[1] - krone[1]) * 0.42, krone[2] + 0.018 + (nabeV[2] - krone[2] - 0.018) * 0.42]; rohr(g.metall, add(o, Q, 0.012), m2, 0.0165, 0.0165, '#c79a4a'); rohr(g.lack, m2, add(e, Q, -0.014), 0.0215, 0.0195, berg ? l.zwei : schwarz); g.metall.kasten(s * 0.062, e[1], e[2], 0.02, 0.04, 0.045, schwarz); }
    kurve(g.lack, [[-0.062, R + F.rad * 0.36, a - 0.035], [-0.05, R * 2 + 0.035, a - 0.085], [0.05, R * 2 + 0.035, a - 0.085], [0.062, R + F.rad * 0.36, a - 0.035]], 0.0125, berg ? l.zwei : schwarz, 20, 8);
    g.metall.rein(new THREE.BoxGeometry(0.165, 0.032, 0.046), schwarz, add(krone, Q, 0.012), [w, 0, 0]);
  } else {
    for (const s of [-1, 1]) kurve(g.lack, [[s * 0.03, krone[1] + 0.004, krone[2] + 0.004], [s * 0.058, krone[1] - 0.012, krone[2] + 0.014], [s * 0.059, (krone[1] + R) / 2, (krone[2] + a) / 2 + 0.008], [s * 0.059, R, a]], trial ? 0.0165 : 0.0125, klapp ? lackF : trial ? schwarz : lackF, 22, 12);
    for (const s of [-1, 1]) g.metall.kasten(s * 0.06, R, a, 0.012, 0.042, 0.044, schwarz).rolle(0.011, 0.011, 0.02, stahl, [s * 0.073, R, a], [0, 0, T], 10);
  }
  rohr(g.metall, add(krone, A, steuer), add(kopf, A, 0.032), 0.0175, 0.0175, schwarz);
  const klemme = add(add(kopf, A, 0.03), Q, trial ? 0.062 : berg ? 0.042 : klapp ? 0.02 : 0.05);
  if (klapp) klemme[1] += 0.13;
  rohr(g.metall, add(kopf, A, 0.024), klemme, klapp ? 0.014 : 0.021, klapp ? 0.013 : 0.019, klapp ? '#d8dcdf' : m.bremse === '#c9ccd0' ? schwarz : m.bremse);
  g.metall.rolle(0.0225, 0.0225, 0.052, klapp ? '#d8dcdf' : m.bremse, klemme, [0, 0, T], 16);
  const breit = (trial ? 0.355 : berg ? 0.385 : klapp ? 0.27 : 0.365) + (teile.lenker === 'breit' ? 0.05 : 0);
  const griffY = F.hoch + (teile.lenker === 'hoch' ? 0.085 : 0);
  const stangeF = teile.lenker === 'gold' ? '#e3ac34' : teile.lenker === 'breit' ? m.bremse : klapp ? '#d8dcdf' : schwarz;
  const fransen: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const knick = klapp ? 0.09 : 0.075;
    kurve(g.metall, [[0, klemme[1], klemme[2]], [s * 0.045, klemme[1], klemme[2]], [s * (knick + 0.05), klemme[1] + (griffY - klemme[1]) * 0.75, klemme[2] - 0.004], [s * (knick + 0.115), griffY - 0.004, klemme[2] - 0.008], [s * breit, griffY + 0.006, klemme[2] - (klapp ? 0.1 : 0.034)]], 0.0112, stangeF, 40, 10);
    // Griff mit Rillen und Klemmring
    const [ga, ge]: [P3, P3] = [[s * (breit - 0.128), griffY + 0.0015, klemme[2] - (klapp ? 0.062 : 0.021)], [s * breit, griffY + 0.006, klemme[2] - (klapp ? 0.1 : 0.034)]];
    rohr(g.gummi, ga, ge, 0.0165, 0.0165, klapp || teile.lenker === 'gold' ? '#4a2f1d' : teile.lenker === 'breit' ? l.zwei : '#1b1d20');
    if (teile.lenker === 'fransen') { const f = satz(); for (let i = 0; i < 9; i++) f.gummi.rein(new THREE.CapsuleGeometry(0.004, 0.17 + (i % 3) * 0.03, 2, 5).translate(0, -0.1 - (i % 3) * 0.015, 0), BUNT[i % 5]!, [0, 0, 0], [0.25 + (i % 4) * 0.22, 0, s * ((i % 5) - 2) * 0.16]); const gr = new THREE.Group(); rein(gr, f); gr.position.set(ge[0] - krone[0], ge[1] - krone[1], ge[2] - krone[2]); lenkung.add(gr); fransen.push(gr); }
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; g.gummi.rein(new THREE.TorusGeometry(0.0166, 0.0022, 5, 14).rotateY(T), '#26292d', [ga[0] + (ge[0] - ga[0]) * t, ga[1] + (ge[1] - ga[1]) * t, ga[2] + (ge[2] - ga[2]) * t]); }
    for (const q of [ga, ge]) g.metall.rolle(0.019, 0.019, 0.011, m.bremse, q, [0, 0, T], 14);
    // Bremshebel: ein Finger genügt
    const hx = s * (breit - 0.15);
    g.metall.rein(new THREE.BoxGeometry(0.034, 0.024, 0.036), schwarz, [hx, griffY - 0.004, klemme[2] + 0.008], [0.3, 0, 0]);
    g.metall.rein(new THREE.CapsuleGeometry(0.0125, 0.05, 4, 10), schwarz, [hx - s * 0.036, griffY - 0.002, klemme[2] + 0.034], [0, 0, T]);
    kurve(g.metall, [[hx, griffY - 0.012, klemme[2] + 0.026], [hx + s * 0.035, griffY - 0.018, klemme[2] + 0.042], [hx + s * 0.085, griffY - 0.017, klemme[2] + 0.03]], 0.0048, m.bremse, 14, 7);
    if (!klapp) kurve(g.gummi, [[hx - s * 0.065, griffY - 0.002, klemme[2] + 0.034], [hx - s * 0.12, griffY - 0.03, klemme[2] + 0.075], [s * 0.05, krone[1] + 0.09, krone[2] + 0.07], s > 0 ? [0.066, krone[1] - 0.03, krone[2] + 0.03] : [0.03, krone[1] + 0.06, krone[2] + 0.005]], 0.0032, schwarz, 30, 5);
  }
  if (teile.lenker === 'hoch') g.metall.rolle(0.008, 0.008, 0.2, stangeF, [0, klemme[1] + (griffY - klemme[1]) * 0.62, klemme[2] - 0.004], [0, 0, T], 10);
  if (teile.extra === 'klingel') g.metall.rein(new THREE.SphereGeometry(0.034, 20, 10, 0, 6.3, 0, 1.6), '#f0c14a', [0.115, griffY + 0.012, klemme[2] - 0.004]).rolle(0.036, 0.036, 0.007, '#c99a2e', [0.115, griffY + 0.01, klemme[2] - 0.004], [0, 0, 0], 20).kasten(0.152, griffY + 0.014, klemme[2] + 0.006, 0.03, 0.007, 0.012, stahl);
  if (teile.extra === 'lampe') { const [ly, lz] = [klemme[1] + 0.012, klemme[2] + 0.075]; g.metall.rein(new THREE.CylinderGeometry(0.05, 0.03, 0.075, 20), schwarz, [0, ly, lz], [T, 0, 0]).rein(new THREE.TorusGeometry(0.049, 0.006, 8, 24), stahl, [0, ly, lz + 0.038]); g.licht.rein(new THREE.CircleGeometry(0.046, 22), '#fff1c4', [0, ly, lz + 0.04]); }
  if (teile.extra === 'korb') {
    const [ky2, kz] = [klemme[1] + 0.01, klemme[2] + 0.175];
    for (let i = 0; i < 6; i++) { const q = i / 5; const [b, t2] = [0.12 + q * 0.03, 0.085 + q * 0.022]; const y = ky2 - 0.13 + q * 0.16; kurve(g.gummi, Array.from({ length: 13 }, (_, k2): P3 => { const w2 = (k2 / 12) * Math.PI * 2; return [Math.cos(w2) * b, y, kz + Math.sin(w2) * t2]; }), i === 5 ? 0.011 : 0.0075, i % 2 ? '#b98548' : '#a06f38', 30, 6); }
    for (let i = 0; i < 18; i++) { const w2 = (i / 18) * Math.PI * 2; rohr(g.gummi, [Math.cos(w2) * 0.12, ky2 - 0.13, kz + Math.sin(w2) * 0.085], [Math.cos(w2) * 0.15, ky2 + 0.03, kz + Math.sin(w2) * 0.107], 0.0055, 0.0055, '#8f6230', 1, 5); }
    g.gummi.rein(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 24).scale(1, 1, 0.7), '#8f6230', [0, ky2 - 0.13, kz]);
    // Der Zopf hängt vorn heraus: helle und rote Zwiebeln im Wechsel, dazwischen Stroh.
    for (let i = 0; i < 8; i++) { const [zx, zy, zz2] = [Math.sin(i * 1.9) * 0.028, ky2 + 0.05 - Math.max(0, i - 2) * 0.034, kz + 0.02 + Math.min(i, 3) * 0.033]; g.gummi.kugel(0.031, i % 2 ? '#8e2f4a' : '#d99a3c', [zx, zy, zz2], [1, 0.88, 1], [0, 0, 0], 12).rein(new THREE.ConeGeometry(0.009, 0.026, 6), '#e6d49a', [zx, zy + 0.034, zz2]); }
  }
  if (klapp) { // Lampe, Klingel, vorderes Schutzblech
    g.metall.kugel(0.035, '#d8dcdf', [0, kopf[1] + 0.02, kopf[2] + 0.07], [1, 1, 0.9], [0, 0, 0], 14).rein(new THREE.CircleGeometry(0.029, 18), '#fff3cf', [0, kopf[1] + 0.02, kopf[2] + 0.102]).kugel(0.024, '#d8dcdf', [0.1, griffY + 0.028, klemme[2]], [1, 0.75, 1], [0, 0, 0], 12);
    g.lack.rein(new THREE.TorusGeometry(R + 0.022, 0.026, 8, 30, 2.3).scale(1, 1, 0.75).rotateZ(0.9).rotateY(-T), hell, nabeV);
  } else {
    zange(g, [0.05, R + 0.066, a - 0.048], -0.72);
    kurve(g.gummi, [[0.066, krone[1] - 0.03, krone[2] + 0.03], [0.072, (krone[1] + R) / 2, (krone[2] + a) / 2 - 0.01], [0.052, R + 0.1, a - 0.052]], 0.0032, schwarz, 18, 5);
  }
  rein(lenkung, g, krone);

  // --- Laufräder ---
  const laufrad = (hinten: boolean) => {
    const s = satz();
    const [re, rg] = [F.reifen / 2, R - F.reifen / 2];
    const [stollig, glatt] = [teile.reifen === 'stollen', teile.reifen === 'glatt'];
    s.gummi.rein(new THREE.TorusGeometry(rg, re * 0.94, 12, 44).rotateY(T), klapp ? '#2a2724' : '#1c1d1f');
    // Weiße Flanke, braune Flanke oder ein leuchtender Streifen: ein flacher Ring auf jeder Seite.
    if (teile.reifen === 'weiss' || glatt || teile.reifen === 'glut') for (const x of [-1, 1]) (teile.reifen === 'glut' ? s.licht : s.gummi).rein(new THREE.TorusGeometry(rg - re * (teile.reifen === 'glut' ? 0.05 : 0.22), re * (teile.reifen === 'glut' ? 0.16 : 0.5), 6, 48).scale(1, 1, teile.reifen === 'glut' ? 1 : 0.5).rotateY(T), teile.reifen === 'weiss' ? '#f1ece0' : glatt ? '#b98348' : l.zwei, [x * re * (teile.reifen === 'glut' ? 0.93 : 0.72), 0, 0]);
    if (klapp) s.gummi.rein(new THREE.TorusGeometry(rg - re * 0.2, re * 0.9, 8, 44).scale(1, 1, 1).rotateY(T), '#c9b48a');
    // Stollen: zwei versetzte Reihen und die Schultern
    const n = glatt || (klapp && !stollig) ? 0 : Math.round((R * 6.283) / (stollig ? 0.062 : 0.045));
    for (let i = 0; i < n; i++) for (const [x, v, k] of [[-0.32, 0, 1], [0.32, 0.5, 1], [-0.78, 0.25, 0.8], [0.78, 0.75, 0.8]] as const) { const b = ((i + v) / n) * Math.PI * 2; const h = Math.sqrt(Math.max(0, 1 - x * x)); s.gummi.rein(new THREE.BoxGeometry(re * (stollig ? 0.6 : 0.5) * k, stollig ? 0.017 : 0.007, stollig ? 0.03 : 0.02), stollig ? '#2a2c2f' : '#232527', [x * re, Math.cos(b) * (rg + re * h * 0.98), Math.sin(b) * (rg + re * h * 0.98)], [b, 0, -x * 0.9]); }
    // Felge mit Kasten und zwei Flanken
    const fr = rg - re * 0.72;
    s.metall.rein(new THREE.LatheGeometry([[fr - 0.016, -0.011], [fr - 0.02, 0], [fr - 0.016, 0.011], [fr + 0.004, 0.017], [fr + 0.008, 0.012], [fr + 0.002, 0], [fr + 0.008, -0.012], [fr + 0.004, -0.017], [fr - 0.016, -0.011]].map(([x, y]) => new THREE.Vector2(x!, y!)), 48).rotateZ(T), klapp ? '#cfd3d6' : trial ? '#202327' : '#2a2d31');
    if (!klapp) for (let i = 0; i < 2; i++) s.lack.rein(new THREE.TorusGeometry(fr - 0.006, 0.0022, 5, 40).rotateY(T), l.zwei, [(i ? 1 : -1) * 0.0162, 0, 0]);
    rohr(s.metall, [-0.05, 0, 0], [0.05, 0, 0], 0.012, 0.012, stahl); rohr(s.metall, [-0.03, 0, 0], [0.03, 0, 0], 0.019, 0.019, klapp ? stahl : m.bremse, 1, 16);
    for (const x of [-0.028, 0.028]) s.metall.rolle(0.027, 0.027, 0.004, klapp ? stahl : m.bremse, [x, 0, 0], [0, 0, T], 18);
    if (teile.felge === 'stern') for (let i = 0; i < 5; i++) { const b = (i / 5) * Math.PI * 2; rohr(s.lack, [0, Math.cos(b) * 0.02, Math.sin(b) * 0.02], [0, Math.cos(b + 0.16) * (fr - 0.012), Math.sin(b + 0.16) * (fr - 0.012)], 0.026, 0.015, i % 5 === 0 ? l.zwei : dunkel, 0.62, 12); }
    if (teile.felge === 'scheibe') for (const x of [-1, 1]) for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) { const [r0, r1] = [0.024 + (j / 16) * (fr - 0.04), 0.024 + ((j + 1) / 16) * (fr - 0.04)]; const ring = new THREE.RingGeometry(r0, r1, 3, 1, (i / 12) * Math.PI * 2 + j * 0.07, Math.PI / 6); s.lack.rein(ring.rotateY(x * T), i % 2 ? l.zwei : lackF, [x * (0.03 - (j / 16) * 0.016), 0, 0]); }
    if (teile.felge === 'licht') { for (const x of [-1, 1]) s.licht.rein(new THREE.TorusGeometry(fr - 0.034, 0.0048, 6, 48).rotateY(T), x > 0 ? '#58e6ff' : '#ff7ad9', [x * 0.013, 0, 0]); for (let i = 0; i < 8; i++) { const b = (i / 8) * Math.PI * 2; rohr(s.licht, [0, Math.cos(b) * 0.05, Math.sin(b) * 0.05], [0, Math.cos(b) * (fr - 0.036), Math.sin(b) * (fr - 0.036)], 0.0026, 0.0026, i % 2 ? '#58e6ff' : '#ff7ad9', 1, 5); } }
    if (teile.felge === 'perlen') for (let i = 0; i < 16; i++) { const [b, w2] = [((i * 2 + 0.5) / 32) * Math.PI * 2, 0.35 + ((i * 7) % 5) * 0.12]; s.gummi.kugel(0.0095, BUNT[i % 5]!, [(i % 2 ? 1 : -1) * 0.013, Math.cos(b) * fr * w2, Math.sin(b) * fr * w2], [1, 1, 1], [0, 0, 0], 8); }
    if (teile.felge !== 'stern' && teile.felge !== 'scheibe') for (let i = 0; i < F.speichen; i++) { const seite = i % 2 ? 1 : -1; const kreuz = i % 4 < 2 ? 0.42 : -0.42; const b = (i / F.speichen) * Math.PI * 2; rohr(s.metall, [seite * 0.028, Math.cos(b + kreuz) * 0.024, Math.sin(b + kreuz) * 0.024], [seite * 0.004, Math.cos(b) * (fr - 0.018), Math.sin(b) * (fr - 0.018)], 0.0013, 0.0013, '#aeb4b9', 1, 4); }
    if (!klapp) { // Bremsscheibe: Ring mit Löchern und fünf Armen
      const br = 0.08; const loch = new THREE.Shape(); loch.absarc(0, 0, br, 0, Math.PI * 2); const innen = new THREE.Path(); innen.absarc(0, 0, br - 0.02, 0, Math.PI * 2, true); loch.holes.push(innen); for (let i = 0; i < 20; i++) { const p = new THREE.Path(); p.absarc(Math.cos(i * 0.31416) * (br - 0.01 + (i % 2 ? 0.003 : -0.003)), Math.sin(i * 0.31416) * (br - 0.01 + (i % 2 ? 0.003 : -0.003)), 0.0036, 0, Math.PI * 2, true); loch.holes.push(p); }
      s.metall.rein(new THREE.ExtrudeGeometry(loch, { depth: 0.002, bevelEnabled: false, curveSegments: 6 }).rotateY(T), '#c8cdd1', [0.044, 0, 0]);
      for (let i = 0; i < 5; i++) { const b = i * 1.2566; rohr(s.metall, [0.045, Math.cos(b) * 0.018, Math.sin(b) * 0.018], [0.045, Math.cos(b + 0.5) * (br - 0.018), Math.sin(b + 0.5) * (br - 0.018)], 0.0042, 0.0036, m.bremse, 0.4, 6); }
    }
    if (hinten) s.metall.rolle(zh, zh, 0.005, '#6d7378', [kx, 0, 0], [0, 0, T], 18).rolle(0.02, 0.02, 0.02, stahl, [kx + 0.008, 0, 0], [0, 0, T], 14);
    const gr = new THREE.Group(); rein(gr, s); return gr;
  };
  const vorn = laufrad(false); vorn.position.set(...add(nabeV, krone, -1)); lenkung.add(vorn);
  const hint = laufrad(true); hint.position.set(...add(nabeH, krone, -1)); heck.add(hint);

  // --- Kurbel und Pedale ---
  const kurbel = new THREE.Group(); kurbel.position.set(...add(lager, krone, -1)); heck.add(kurbel);
  const KL = trial ? 0.158 : 0.165;
  { const s = satz(); for (const q of [-1, 1]) { rohr(s.metall, [q * 0.058, 0, 0], [q * 0.071, 0, -q * KL], 0.0145, 0.0115, schwarz, 0.75); s.metall.rolle(0.018, 0.018, 0.02, m.bremse, [q * 0.06, 0, 0], [0, 0, T], 14); } s.metall.rolle(zv, zv, 0.005, '#888e93', [kx, 0, 0], [0, 0, T], 26); s.metall.rein(new THREE.TorusGeometry(zv + 0.006, 0.004, 6, 28).rotateY(T), m.bremse, [kx + (trial ? -0.008 : 0.006), 0, 0]); rein(kurbel, s); }
  const PX = 0.128;
  const pedale = [1, -1].map((q) => { const s = satz(); if (teile.pedal === 'holz') s.gummi.kasten(q * 0.05, 0, 0.026, 0.104, 0.02, 0.036, '#a8743c').kasten(q * 0.05, 0, -0.026, 0.104, 0.02, 0.036, '#96652f'); else { const pf = teile.pedal === 'baer' ? '#c4cace' : l.zwei; const pt = teile.pedal === 'baer' ? s.metall : s.lack; s.metall.kasten(q * 0.05, 0, 0, 0.1, 0.006, 0.086, schwarz); for (const zz of [-0.043, 0.043]) pt.kasten(q * 0.05, 0, zz, 0.1, 0.015, 0.009, pf); for (const x of [0.002, 0.098]) pt.kasten(q * x, 0, 0, 0.007, 0.015, 0.09, pf); if (teile.pedal === 'baer') for (let i = 0; i < 7; i++) for (const zz of [-0.047, 0.047]) s.metall.rein(new THREE.ConeGeometry(0.0055, 0.022, 4), pf, [q * (0.008 + i * 0.014), 0, zz], [zz > 0 ? T : -T, 0, 0]); } if (teile.pedal === 'licht') for (const zz of [-0.05, 0.05]) s.licht.kasten(q * 0.05, 0, zz, 0.082, 0.012, 0.006, '#c8ff5a'); if (teile.pedal === 'licht') s.licht.kasten(q * 0.104, 0, 0, 0.006, 0.012, 0.07, '#c8ff5a'); rohr(s.metall, [-q * 0.012, 0, 0], [q * 0.095, 0, 0], 0.008, 0.007, stahl, 1, 8); for (const x of [0.02, 0.05, 0.08]) for (const zz of [-0.042, 0.042]) s.metall.rolle(0.0016, 0.0016, 0.022, stahl, [q * x, 0, zz], [0, 0, 0], 5); const gr = new THREE.Group(); rein(gr, s); gr.position.set(q * 0.076, 0, -q * KL); kurbel.add(gr); return gr; });

  // --- Extras, die sich bewegen ---
  let wimpel: THREE.Group | null = null;
  if (teile.extra === 'wimpel') {
    const s = satz(); const fuss: P3 = [0.075, R + 0.02, -a - 0.01]; const spitze: P3 = [0.075, R + 1.18, -a - 0.14];
    rohr(s.metall, fuss, spitze, 0.0045, 0.003, '#e9ecee', 1, 6); rein(heck, s, krone);
    const f = satz(); const tuch = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.34, -0.1), new THREE.Vector2(0, -0.2)]); f.gummi.rein(new THREE.ExtrudeGeometry(tuch, { depth: 0.004, bevelEnabled: false }).rotateY(-T), l.zwei);
    for (const x of [-0.003, 0.007]) for (const d of [-0.42, 0.42]) f.gummi.kugel(0.031, '#f2c53a', [x, -0.085 + 0.02 * Math.sign(d), -0.095], [0.12, 0.75, 1.15], [d, 0, 0], 10);
    wimpel = new THREE.Group(); rein(wimpel, f); wimpel.position.set(spitze[0] - krone[0], spitze[1] - krone[1], spitze[2] - krone[2]); heck.add(wimpel);
  }
  if (teile.extra === 'karte') { const s = satz(); const [cy, cz] = [R + R * 0.62, -a + 0.05]; s.gummi.kasten(0.034, cy, cz, 0.05, 0.088, 0.0025, '#f7f3e8').kasten(0.034, cy, cz - 0.0018, 0.012, 0.016, 0.001, '#c8342c', Math.PI / 4).kasten(0.058, cy + 0.02, cz, 0.012, 0.012, 0.05, '#c99a5a'); rein(heck, s, krone); }
  if (teile.extra === 'funken') { const s = satz(); s.metall.kasten(0, R * 0.7, -a - R * 0.98, 0.05, 0.05, 0.012, stahl).kasten(0, R * 0.7, -a - R * 0.98 - 0.009, 0.03, 0.03, 0.01, '#ff9a3c'); for (const q of [-1, 1]) rohr(s.metall, [q * 0.062, R, -a], [q * 0.024, R * 0.72, -a - R * 0.98], 0.005, 0.005, stahl, 1, 6); rein(heck, s, krone); }

  // --- Bewegen ---
  const achse = V(A);
  const lage: Radsitz = { ort: new THREE.Vector3(), dreh: new THREE.Quaternion(), griffe: [new THREE.Vector3(), new THREE.Vector3()], pedale: [new THREE.Vector3(), new THREE.Vector3()], huefte: new THREE.Vector3(), los: { hand: 0, fuss: 0 }, kipp: 0 };
  const [q1, q2, e1] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()];
  const [v1, v2] = [new THREE.Vector3(), new THREE.Vector3()];
  let [stoss, stossV, fallV, hocke, yAlt, yVersatz] = [0, 0, 0, 0, 0, 0];
  let [warLuft, erst] = [false, true];
  let art = 1;
  let gier = 0;
  const weich = (t: number) => t * t * (3 - 2 * t);
  /** Stellt das Rad und sagt, wo Hände, Füße und Hüfte des Fahrers hingehören. */
  function stellen(h: Held, trick: { art: TrickArt; t: number; seite: number } | null, dt: number): Radsitz {
    const rd = h.rad!;
    const luft = h.modus === 'luft';
    if (warLuft && !luft) stossV += Math.min(11, fallV * 0.62);
    warLuft = luft; fallV = Math.max(0, -h.vy);
    // Feder und Beine schlucken den Aufprall: ein gedämpftes Pendel.
    stossV += (-stoss * 190 - stossV * 17) * dt; stoss = Math.max(-0.2, Math.min(1, stoss + stossV * dt));
    if (!luft && !erst && Math.abs(h.y - yAlt) < 0.6) yVersatz += yAlt - h.y; else yVersatz = 0;
    yAlt = h.y; yVersatz *= Math.exp(-17 * dt);
    const lad = Math.max(0, h.ladung);
    const hoch = Math.min(1, Math.max(0, h.vy / 9));
    const soll = luft ? (h.dauer < 0.09 ? -0.12 : 0.34 + (1 - hoch) * 0.12) : 0.16 + lad * 0.8 + (Math.hypot(h.vx, h.vz) > 9 ? 0.12 : 0);
    hocke += (soll - hocke) * (erst ? 1 : 1 - Math.exp(-(luft && h.dauer < 0.12 ? 34 : 13) * dt));
    const tief = Math.max(-0.15, Math.min(1.05, hocke + stoss * 0.75));
    // --- Lage im Raum ---
    const lieg = rd.liegt > 0 ? Math.min(1, (1.2 - rd.liegt) * 5) * Math.min(1, rd.liegt * 5) : 0;
    e1.set(-(rd.nick + rd.hoch - rd.vorn), T - h.blick, rd.neig + lieg * 1.38, 'YXZ');
    lage.dreh.setFromEuler(e1);
    lage.ort.set(h.x, h.y + yVersatz + 0.005 + lieg * 0.1, h.z);
    // Das Hinterrad bleibt am Boden, wenn das Vorderrad steigt.
    if (rd.hoch > 0) { const s = Math.sin(rd.hoch) * a; const c = (1 - Math.cos(rd.hoch)) * a; lage.ort.y += s; lage.ort.x -= Math.cos(h.blick) * c; lage.ort.z -= Math.sin(h.blick) * c; }
    // Beim Stoppie steht das Vorderrad, und das Heck steigt. Beim Hüpfen verlässt das Hinterrad kurz den Boden.
    if (rd.vorn > 0) { const s = Math.sin(rd.vorn) * a; const c = (1 - Math.cos(rd.vorn)) * a; lage.ort.y += s; lage.ort.x += Math.cos(h.blick) * c; lage.ort.z += Math.sin(h.blick) * c; }
    const hops = rd.pogo > 0 ? Math.abs(Math.sin((rd.pogo / POGOTAKT) * Math.PI)) * Math.min(1, rd.pogo * 3) : 0;
    lage.ort.y += hops * 0.13;
    let [bar, whip, weg] = [0, 0, 0];
    lage.los.hand = lage.los.fuss = 0;
    if (trick) {
      const t = Math.min(1, trick.t);
      const e = (0.25 * t + 0.75 * weich(t)) * Math.PI * 2;
      const frei = Math.min(1, Math.sin(t * Math.PI) * 2.2);
      if (trick.art === 'griff' || trick.art === 'voll') { bar = e; lage.los.hand = frei; }
      if (trick.art === 'cork' || trick.art === 'strecke' || trick.art === 'doppel') { whip = e * trick.seite * (trick.art === 'doppel' ? 2 : 1); lage.los.fuss = frei; }
      if (trick.art === 'halten') weg = Math.min(1, Math.sin(t * Math.PI) * 1.15);
      if (trick.art === 'schraube' || trick.art === 'voll' || trick.art === 'salto' || trick.art === 'rueck' || trick.art === 'strecke') {
        // Um den Schwerpunkt, nicht um die Reifen
        if (trick.art === 'schraube' || trick.art === 'voll') q1.setFromAxisAngle(v1.set(0, 1, 0), -trick.seite * e); else q1.setFromAxisAngle(v1.set(1, 0, 0), trick.art === 'salto' ? e : -e);
        v1.set(0, 0.8, 0); v2.copy(v1).applyQuaternion(q1); v1.sub(v2).applyQuaternion(lage.dreh); lage.ort.add(v1); lage.dreh.multiply(q1);
        hocke += (0.62 - hocke) * (1 - Math.exp(-12 * dt));
      }
    }
    wurzel.position.copy(lage.ort); wurzel.quaternion.copy(lage.dreh);
    // Lenkeinschlag; beim Wheelie balanciert ein Knie, nicht der Lenker
    gier = rd.lenk;
    lenkung.quaternion.setFromAxisAngle(achse, -gier + bar);
    heck.quaternion.setFromAxisAngle(achse, whip);
    const drueck = F.feder ? Math.max(0, stoss) * 0.07 * F.feder : 0;
    heck.position.y = krone[1] - drueck; lenkung.position.y = krone[1] - drueck;
    vorn.position.y = nabeV[1] - krone[1] + drueck; hint.position.y = nabeH[1] - krone[1] + drueck;
    vorn.rotation.x = hint.rotation.x = rd.weg / R;
    kurbel.rotation.x = rd.tritt;
    // Fransen und Wimpel legen sich in den Fahrtwind, und der Wimpel flattert.
    const wind = Math.min(1, Math.hypot(h.vx, h.vz) / 11);
    for (const f of fransen) f.rotation.x = 0.15 + wind * 1.05 + Math.sin(rd.weg * 2.6) * 0.09 * wind;
    if (wimpel) { wimpel.rotation.y = Math.sin(rd.weg * 1.7) * 0.32 * (0.3 + wind); wimpel.rotation.x = (1 - wind) * -0.75; }
    pedale.forEach((p) => { p.rotation.x = -rd.tritt - (luft ? 0.28 : 0.1); });
    // --- Ziele für den Fahrer ---
    [1, -1].forEach((s, i) => { lage.griffe[i]!.set(s * (breit - 0.062), griffY + 0.004, klemme[2] - (klapp ? 0.08 : 0.028)).sub(v1.set(...krone)).applyQuaternion(lenkung.quaternion).add(v1).y -= drueck; });
    [1, -1].forEach((s, i) => { v2.set(s * PX, 0, -s * KL).applyAxisAngle(v1.set(1, 0, 0), rd.tritt).add(v1.set(...lager)); v2.sub(v1.set(...krone)).applyQuaternion(heck.quaternion).add(v1); v2.y -= drueck; lage.pedale[i]!.copy(v2); });
    // Füße in der Luft: angezogen, bis der Rahmen wieder darunter ist
    if (lage.los.fuss > 0) [1, -1].forEach((s, i) => lage.pedale[i]!.lerp(v2.set(s * 0.12, lager[1] + 0.22, lager[2] + 0.02), lage.los.fuss));
    if (lage.los.hand > 0) [1, -1].forEach((s, i) => { v2.set(s * 0.4, griffY + 0.2, klemme[2] - 0.12); lage.griffe[i]!.set(s * (breit - 0.062), griffY, klemme[2] - 0.028).lerp(v2, lage.los.hand); });
    const wh = Math.min(1, rd.hoch / 0.8);
    lage.huefte.set(0, lager[1] + 0.085 + 0.727 * (0.95 - 0.43 * tief) - wh * 0.06, lager[2] - 0.1 - 0.15 * tief - wh * 0.12 + (luft ? 0.03 : 0));
    if (rd.vorn > 0) { lage.huefte.z -= 0.14 * rd.vorn; lage.huefte.y += 0.05 * rd.vorn; }
    lage.huefte.y -= (1 - hops) * Math.min(1, rd.pogo * 3) * 0.07;
    // Superman: Flo hängt nur noch an den Griffen und streckt sich hinter dem Rad aus.
    if (weg > 0) { lage.huefte.lerp(v2.set(0, griffY + 0.16, klemme[2] - 0.96), weg); [1, -1].forEach((s, i) => lage.pedale[i]!.lerp(v2.set(s * 0.1, griffY + 0.2, klemme[2] - 1.82), weg)); lage.los.fuss = weg; }
    lage.kipp = -rd.neig * 0.45;
    void q2;
    erst = false; art = m.form.rad; void art;
    return lage;
  }
  return { wurzel, stellen, radius: R, aufraeumen: () => { for (const x of muell) x.dispose(); } };
}
