import * as THREE from 'three';
import { Knete, lackBauen } from './knete';
import type { Gegner, Held, HeldArt } from './logik';
import type { Art } from './raum';

/** Alle Figuren schauen nach +z, also zum Betrachter. Gleiche Art teilt sich die Körper, nur der Werkstoff ist je Figur eigen. */
export type Figur = { gruppe: THREE.Group; stoff: THREE.MeshStandardMaterial; teile: Record<string, THREE.Object3D> };

const WEISS = '#ffffff';
const TINTE = '#1b1e33';

/** Zwei große Augen mit Glanzpunkt; `boese` setzt schräge Lider darüber. */
function augen(k: Knete, x: number, y: number, z: number, r: number, boese = false, lid = '#000000') {
  for (const s of [-1, 1]) {
    k.kugel(r, WEISS, [s * x, y, z], [1, 1.1, 0.6]);
    k.kugel(r * 0.56, TINTE, [s * (x - r * 0.1), y - r * 0.05, z + r * 0.42], [1, 1.15, 0.6]);
    k.kugel(r * 0.2, WEISS, [s * (x - r * 0.1) + r * 0.2, y + r * 0.25, z + r * 0.72]);
    if (boese) k.kasten([r * 2.2, r * 0.7, r * 0.9], lid, [s * x, y + r * 0.85, z + r * 0.2], r * 0.25, [0, 0, s * 0.42]);
  }
}

const zwischen = new Map<string, Record<string, THREE.BufferGeometry>>();
function form(name: string, bauen: () => Record<string, THREE.BufferGeometry>) {
  let f = zwischen.get(name);
  if (!f) zwischen.set(name, (f = bauen()));
  return f;
}
export function formenFreigeben() {
  for (const f of zwischen.values()) for (const g of Object.values(f)) g.dispose();
  zwischen.clear();
}

function zusammen(formen: Record<string, THREE.BufferGeometry>, orte: Record<string, readonly [number, number, number]>, glatt?: number): Figur {
  const gruppe = new THREE.Group();
  const innen = new THREE.Group();
  gruppe.add(innen);
  const stoff = lackBauen(glatt);
  const teile: Record<string, THREE.Object3D> = { innen };
  for (const [n, g] of Object.entries(formen)) {
    const m = new THREE.Mesh(g, stoff);
    m.castShadow = true;
    m.receiveShadow = true;
    m.position.set(...(orte[n] ?? [0, 0, 0]));
    innen.add(m);
    teile[n] = m;
  }
  return { gruppe, stoff, teile };
}

// --- Helden ---

const HAUT = '#ffcfa3';

function blaster(k: Knete, farbe: string, gross: number) {
  const g = gross;
  k.kasten([0.16 * g, 0.2 * g, 0.42 * g], '#f4f7ff', [0, 0, 0.12], 0.06);
  k.rolle(0.075 * g, 0.075 * g, 0.24 * g, '#39406b', [0, 0.01, 0.12 + 0.3 * g], [Math.PI / 2, 0, 0]);
  k.reif(0.085 * g, 0.03 * g, farbe, [0, 0.01, 0.12 + 0.41 * g]);
  // Der durchsichtige Farbtank obendrauf ist von oben das Erkennungszeichen.
  k.kugel(0.13 * g, farbe, [0, 0.17 * g, 0.06], [1, 0.9, 1.25]);
  k.kasten([0.06, 0.16 * g, 0.08], '#39406b', [0, -0.13 * g, 0.02], 0.02);
}

function mika() {
  const blau = '#2f8cff';
  const kopf = new Knete();
  kopf.kugel(0.33, HAUT, [0, 0.02, 0.02], [1, 0.95, 0.96]);
  // Helm: Schale, Streifen, Rand und Ohrschützer.
  kopf.rein(new THREE.SphereGeometry(0.385, 26, 16, 0, 6.2832, 0, 1.5), blau, [0, 0.05, -0.03], [-0.16, 0, 0]);
  kopf.rein(new THREE.SphereGeometry(0.395, 12, 16, Math.PI / 2 - 0.22, 0.44, 0, 2.4), WEISS, [0, 0.05, -0.03], [-0.16, Math.PI / 2 + Math.PI / 2, 0]);
  kopf.kasten([0.5, 0.05, 0.24], '#1c62d1', [0, 0.13, 0.33], 0.024, [0.18, 0, 0]);
  for (const s of [-1, 1]) kopf.rolle(0.12, 0.12, 0.09, '#ffd23f', [s * 0.36, -0.02, -0.02], [0, 0, Math.PI / 2]);
  augen(kopf, 0.12, -0.01, 0.28, 0.082);
  kopf.rein(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), '#a5432f', [0, -0.13, 0.31], [0, 0, Math.PI]);
  const rumpf = new Knete();
  rumpf.kapsel(0.215, 0.14, blau, [0, 0.42, 0]);
  rumpf.kasten([0.3, 0.2, 0.1], WEISS, [0, 0.47, 0.17], 0.04);
  rumpf.kugel(0.05, '#ffd23f', [0, 0.47, 0.225], [1, 1, 0.5]);
  rumpf.reif(0.205, 0.035, '#39406b', [0, 0.3, 0], [Math.PI / 2, 0, 0]);
  rumpf.kasten([0.3, 0.3, 0.16], '#39406b', [0, 0.46, -0.22], 0.06);
  for (const s of [-1, 1]) rumpf.rolle(0.06, 0.06, 0.26, '#ffd23f', [s * 0.08, 0.48, -0.31]);
  return { kopf, rumpf, bein: ['#1c62d1', WEISS, 0.1] as const, arm: [blau, WEISS] as const, farbe: '#38b6ff', gross: 1, hoch: 0.92, breit: 0.29 };
}

function flitz() {
  const fell = '#ff8a1f';
  const hell = '#fff1dc';
  const kopf = new Knete();
  kopf.kugel(0.3, fell, [0, 0, 0], [1, 0.95, 0.95]);
  kopf.kugel(0.17, hell, [0, -0.1, 0.18], [1.15, 0.8, 0.85]);
  kopf.kugel(0.04, '#ff5d7a', [0, -0.03, 0.335], [1.2, 0.8, 0.8]);
  for (const s of [-1, 1]) kopf.kasten([0.05, 0.08, 0.03], WEISS, [s * 0.026, -0.17, 0.31], 0.01);
  augen(kopf, 0.12, 0.05, 0.235, 0.085);
  // Stirnband
  kopf.reif(0.285, 0.042, '#1fd1c1', [0, 0.14, -0.01], [Math.PI / 2 - 0.14, 0, 0]);
  const ohren = new Knete();
  for (const s of [-1, 1]) {
    ohren.kapsel(0.075, 0.42, fell, [s * 0.13, 0.27, 0], [0, 0, -s * 0.16]);
    ohren.kapsel(0.042, 0.36, '#ffc2b0', [s * 0.13, 0.27, 0.042], [0, 0, -s * 0.16]);
  }
  const rumpf = new Knete();
  rumpf.kapsel(0.165, 0.16, '#2a2f55', [0, 0.4, 0]);
  rumpf.kasten([0.07, 0.3, 0.06], '#1fd1c1', [0, 0.42, 0.145], 0.03);
  rumpf.kugel(0.1, hell, [0, 0.31, -0.2]);
  rumpf.reif(0.15, 0.055, '#ff4f6d', [0, 0.57, 0], [Math.PI / 2, 0, 0]);
  const schal = new Knete();
  schal.kasten([0.13, 0.04, 0.5], '#ff4f6d', [-0.03, 0, -0.26], 0.018, [0, 0.1, 0]).kasten([0.11, 0.04, 0.4], '#ff7b90', [0.1, -0.02, -0.2], 0.018, [0, -0.25, 0]);
  return { kopf, rumpf, ohren, schal, bein: ['#2a2f55', '#1fd1c1', 0.085] as const, arm: [fell, hell] as const, farbe: '#ffb01f', gross: 0.82, hoch: 0.86, breit: 0.23 };
}

function brumm() {
  const fell = '#8a5a3b';
  const gruen = '#35c46a';
  const kopf = new Knete();
  kopf.kugel(0.35, fell, [0, 0, 0], [1.08, 0.93, 0.95]);
  for (const s of [-1, 1]) {
    kopf.kugel(0.13, fell, [s * 0.27, 0.26, -0.02], [1, 1, 0.65]);
    kopf.kugel(0.075, '#e9b78c', [s * 0.27, 0.26, 0.05], [1, 1, 0.6]);
  }
  kopf.kugel(0.17, '#e9b78c', [0, -0.09, 0.25], [1.2, 0.85, 0.8]);
  kopf.kugel(0.06, TINTE, [0, -0.02, 0.385], [1.3, 0.85, 0.7]);
  augen(kopf, 0.15, 0.07, 0.275, 0.075);
  // Fliegerbrille hochgeschoben
  for (const s of [-1, 1]) {
    kopf.reif(0.1, 0.03, '#ffd23f', [s * 0.12, 0.25, 0.2], [-0.75, 0, 0]);
    kopf.kugel(0.09, '#8fe6ff', [s * 0.12, 0.25, 0.2], [1, 0.4, 1], [0.8, 0, 0]);
  }
  const rumpf = new Knete();
  rumpf.kugel(0.35, gruen, [0, 0.42, 0], [1.05, 0.92, 0.9]);
  rumpf.kugel(0.24, '#e9b78c', [0, 0.38, 0.15], [1, 1, 0.75]);
  for (const s of [-1, 1]) rumpf.kugel(0.17, '#c7d0e6', [s * 0.36, 0.56, 0], [1, 0.75, 1.05]);
  rumpf.reif(0.335, 0.045, '#1d7f43', [0, 0.27, 0], [Math.PI / 2, 0, 0]);
  rumpf.kasten([0.13, 0.11, 0.06], '#ffd23f', [0, 0.27, 0.335], 0.02);
  return { kopf, rumpf, bein: ['#1d7f43', fell, 0.14] as const, arm: [fell, fell] as const, farbe: '#6fe03a', gross: 1.35, hoch: 0.96, breit: 0.4 };
}

export function heldBauen(art: HeldArt): Figur & { farbe: string } {
  let extra = { farbe: '', hoch: 0, breit: 0, dick: 0 };
  const bau = art === 'mika' ? mika : art === 'flitz' ? flitz : brumm;
  const roh = bau();
  extra = { farbe: roh.farbe, hoch: roh.hoch, breit: roh.breit, dick: roh.bein[2] };
  const formen = form(`held-${art}`, () => {
    const [hose, schuh, r] = roh.bein;
    const bein = () => new Knete().kapsel(r, 0.1, hose, [0, -0.09, 0]).kugel(r * 1.25, schuh, [0, -0.2, r * 0.4], [0.95, 0.62, 1.35]).fertig();
    const waffe = new Knete();
    blaster(waffe, roh.farbe, roh.gross);
    const [aermel, hand] = roh.arm;
    waffe.kapsel(r * 0.72, 0.2, aermel, [0.02, -0.02, -0.12], [Math.PI / 2 - 0.2, 0, 0]);
    waffe.kugel(r * 0.92, hand, [0, -0.08, 0.02]);
    const arm = new Knete().kapsel(r * 0.72, 0.18, aermel, [0, -0.06, 0.08], [-1, 0, 0]).kugel(r * 0.95, hand, [0, -0.1, 0.2]);
    const f: Record<string, THREE.BufferGeometry> = { kopf: roh.kopf.fertig(), rumpf: roh.rumpf.fertig(), beinL: bein(), beinR: bein(), waffe: waffe.fertig(), arm: arm.fertig() };
    if ('ohren' in roh) f['ohren'] = (roh.ohren as Knete).fertig();
    if ('schal' in roh) f['schal'] = (roh.schal as Knete).fertig();
    return f;
  });
  const { hoch, breit, dick } = extra;
  const f = zusammen(formen, { kopf: [0, hoch, 0.02], ohren: [0, hoch + 0.12, -0.04], schal: [0, 0.57, -0.12], beinL: [-dick * 1.15, 0.27, 0], beinR: [dick * 1.15, 0.27, 0], waffe: [breit + 0.03, 0.47, 0.12], arm: [-breit, 0.5, 0.02] });
  return { ...f, farbe: extra.farbe };
}

/** `tempo` 0 bis 1, `schuss` klingt nach jedem Schuss von 1 ab. */
export function heldBewegen(f: Figur, h: Held, uhr: number, tempo: number, schuss: number, ruhig: boolean) {
  const t = f.teile;
  const w = uhr * 15;
  const lauf = ruhig ? 0 : tempo;
  const s = Math.sin(w) * lauf;
  t['beinL']!.rotation.x = s * 1.05;
  t['beinR']!.rotation.x = -s * 1.05;
  t['beinL']!.position.y = 0.27 + Math.max(0, -Math.cos(w)) * 0.07 * lauf;
  t['beinR']!.position.y = 0.27 + Math.max(0, Math.cos(w)) * 0.07 * lauf;
  const atem = ruhig ? 0 : Math.sin(uhr * 2.6) * 0.012 * (1 - tempo);
  t['innen']!.position.y = Math.abs(Math.sin(w)) * 0.07 * lauf;
  t['innen']!.rotation.set(tempo * 0.16 - schuss * 0.07, 0, s * 0.05);
  t['rumpf']!.scale.y = 1 + atem * 1.5;
  t['rumpf']!.rotation.y = s * 0.16;
  t['kopf']!.rotation.set(-tempo * 0.1 + atem * 2, 0, -s * 0.06);
  t['waffe']!.position.z = 0.12 - schuss * 0.12;
  t['waffe']!.rotation.set(-schuss * 0.22 + s * 0.1, -0.08, 0);
  t['arm']!.rotation.x = -s * 0.7;
  if (t['ohren']) {
    // Die Ohren legen sich beim Rennen nach hinten und federn beim Schießen.
    t['ohren'].rotation.set(-tempo * 0.85 - schuss * 0.25 + Math.abs(s) * 0.12, 0, atem * 3);
    t['ohren'].position.y = t['kopf']!.position.y + 0.12;
  }
  if (t['schal']) t['schal'].rotation.set(-0.75 + tempo * 0.75 + s * 0.14, s * 0.2, 0);
  f.stoff.emissive.set(h.schon > 0 ? '#ff4040' : '#000000');
  // Am Ende steht die Uhr: Ohne die Null-Prüfung bliebe der Held rot stehen.
  f.stoff.emissiveIntensity = h.herz > 0 ? Math.min(0.55, h.schon * 0.6) : 0;
}

// --- Gegner: alles Spielzeug zum Aufziehen, der Schlüssel im Rücken ist das gemeinsame Zeichen ---

function schluessel(g = 1) {
  return new Knete().rolle(0.03 * g, 0.03 * g, 0.2 * g, '#ffe08a', [0, 0.06 * g, 0]).reif(0.075 * g, 0.03 * g, '#ffc23a', [-0.08 * g, 0.2 * g, 0]).reif(0.075 * g, 0.03 * g, '#ffc23a', [0.08 * g, 0.2 * g, 0]).fertig();
}
function krone(k: Knete, y: number, r: number, z = 0) {
  k.rolle(r, r * 0.9, r * 0.5, '#ffc21f', [0, y, z], [0, 0, 0], 24);
  for (let i = 0; i < 7; i++) {
    const w = (i / 7) * 6.2832;
    k.rein(new THREE.ConeGeometry(r * 0.27, r * 0.75, 8), '#ffc21f', [Math.sin(w) * r * 0.88, y + r * 0.55, z + Math.cos(w) * r * 0.88]);
    k.kugel(r * 0.14, i % 2 ? '#ff4f6d' : '#4cc9f0', [Math.sin(w) * r * 0.9, y + r * 0.95, z + Math.cos(w) * r * 0.9]);
  }
}

function frosch(boss: boolean) {
  const [g, d] = boss ? ['#18b98a', '#0d7f63'] : ['#5fd23c', '#2f9a26'];
  const k = new Knete();
  k.kugel(0.4, g, [0, 0.33, 0], [1.05, 0.78, 1]);
  k.kugel(0.33, '#eaffc4', [0, 0.26, 0.12], [0.95, 0.7, 0.92]);
  for (const s of [-1, 1]) {
    k.kugel(0.15, g, [s * 0.2, 0.6, 0.12]);
    k.kugel(0.105, WEISS, [s * 0.2, 0.63, 0.2], [1, 1, 0.75]);
    k.kugel(0.06, TINTE, [s * 0.19, 0.64, 0.275], [1.2, 1, 0.6]);
    k.kugel(0.07, d, [s * 0.17, 0.52, -0.2]);
  }
  k.rein(new THREE.TorusGeometry(0.22, 0.022, 6, 20, Math.PI * 0.8), '#1c5a1c', [0, 0.45, 0.29], [0.25, 0, Math.PI * 1.1]);
  if (boss) {
    krone(k, 0.82, 0.2, -0.02);
    k.rein(new THREE.ConeGeometry(0.5, 0.62, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76), '#c8213f', [0, 0.36, -0.06], [-0.2, 0, 0]);
  }
  const beine = new Knete();
  for (const s of [-1, 1]) {
    beine.kapsel(0.1, 0.22, d, [s * 0.4, 0.14, -0.1], [0.9, 0, s * 0.3]);
    beine.kugel(0.13, d, [s * 0.44, 0.05, 0.12], [1.1, 0.4, 1.5]);
    beine.kugel(0.09, d, [s * 0.24, 0.05, 0.34], [1.1, 0.5, 1.3]);
  }
  return { koerper: k.fertig(), beine: beine.fertig(), schluessel: schluessel(boss ? 0.8 : 1) };
}

function puppe(boss: boolean) {
  const [rock, tuch] = boss ? ['#8a2be2', '#ffb81f'] : ['#ff3f8e', '#ffd23f'];
  const k = new Knete();
  k.drehen([[0, 0], [0.33, 0], [0.4, 0.08], [0.43, 0.26], [0.39, 0.44], [0.33, 0.54]], rock);
  k.drehen([[0.335, 0.53], [0.345, 0.56], [0.335, 0.59]], '#fff3d0');
  k.drehen([[0.33, 0.585], [0.34, 0.72], [0.29, 0.88], [0.16, 0.99], [0, 1.02]], tuch);
  k.kugel(0.235, HAUT, [0, 0.76, 0.13], [1, 0.98, 0.95]);
  k.rein(new THREE.SphereGeometry(0.245, 20, 10, 0, 6.2832, 0, 0.95), '#6b3a1e', [0, 0.77, 0.135], [0.35, 0, 0]);
  augen(k, 0.09, 0.76, 0.33, 0.055, true, '#6b3a1e');
  for (const s of [-1, 1]) k.kugel(0.04, '#ff7d8f', [s * 0.155, 0.69, 0.3], [1, 0.8, 0.5]);
  k.kugel(0.032, '#d1214b', [0, 0.655, 0.352], [1.4, 0.8, 0.5]);
  // Blume auf dem Bauch
  for (let i = 0; i < 6; i++) k.kugel(0.06, '#fff3d0', [Math.sin(i * 1.047) * 0.085, 0.3 + Math.cos(i * 1.047) * 0.085, 0.415], [1, 1, 0.35]);
  k.kugel(0.05, tuch, [0, 0.3, 0.435], [1, 1, 0.5]);
  if (boss) krone(k, 1.05, 0.17);
  return { koerper: k.fertig(), schluessel: schluessel(boss ? 0.8 : 1) };
}

function kreisel(boss: boolean) {
  const [a, b] = boss ? ['#2b3bd6', '#ff5a1f'] : ['#7a4dff', '#2fe0d0'];
  const k = new Knete();
  k.drehen([[0, 0], [0.05, 0.02], [0.13, 0.14], [0.26, 0.24]], '#c7d0e6');
  k.drehen([[0.25, 0.23], [0.42, 0.34], [0.45, 0.4]], a);
  k.drehen([[0.45, 0.4], [0.45, 0.47]], WEISS);
  k.drehen([[0.45, 0.47], [0.4, 0.55], [0.27, 0.62]], b);
  k.drehen([[0.28, 0.615], [0.17, 0.66], [0.07, 0.69]], a);
  k.rolle(0.045, 0.06, 0.2, '#ffc23a', [0, 0.76, 0]);
  k.kugel(0.085, '#ff4f6d', [0, 0.89, 0]);
  // Kerben, an denen man sieht, dass er sich dreht.
  for (let i = 0; i < 6; i++) k.kugel(0.06, '#ffe08a', [Math.sin(i * 1.047) * 0.36, 0.56, Math.cos(i * 1.047) * 0.36], [1, 0.6, 1]);
  const gesicht = new Knete();
  augen(gesicht, 0.12, 0.47, 0.44, 0.09, true, a);
  if (boss) krone(gesicht, 0.94, 0.16);
  return { koerper: k.fertig(), gesicht: gesicht.fertig() };
}

function formVon(art: Art, sorte: number): Record<string, THREE.BufferGeometry> {
  const boss = art === 'boss';
  if (art === 'maus') {
    const k = new Knete();
    k.kugel(0.3, '#8f9bff', [0, 0.25, -0.03], [0.95, 0.85, 1.25]);
    k.kugel(0.2, '#c9d0ff', [0, 0.2, 0.22], [0.9, 0.8, 1]);
    k.kugel(0.055, '#ff4f7d', [0, 0.25, 0.43]);
    for (const s of [-1, 1]) {
      k.kugel(0.16, '#8f9bff', [s * 0.22, 0.47, 0.02], [1, 1, 0.45]);
      k.kugel(0.11, '#ffb3cf', [s * 0.22, 0.475, 0.055], [1, 1, 0.4]);
      k.kugel(0.075, '#4a4f8c', [s * 0.21, 0.07, 0.12], [0.6, 1, 1]);
      k.kugel(0.075, '#4a4f8c', [s * 0.21, 0.07, -0.18], [0.6, 1, 1]);
    }
    augen(k, 0.1, 0.34, 0.27, 0.07, true, '#6d78dd');
    const schwanz = new Knete().rein(new THREE.TorusGeometry(0.2, 0.03, 8, 16, Math.PI * 0.9), '#ff8fb3', [0, 0.02, -0.18], [Math.PI / 2, 0, Math.PI / 2]);
    return { koerper: k.fertig(), schwanz: schwanz.fertig(), schluessel: schluessel(0.9) };
  }
  if (art === 'ente') {
    const k = new Knete();
    k.kugel(0.38, '#ffd21f', [0, 0.27, -0.05], [1, 0.75, 1.15]);
    k.kugel(0.14, '#ffd21f', [0, 0.42, -0.42], [0.9, 0.7, 1.1], [0.6, 0, 0]);
    for (const s of [-1, 1]) k.kugel(0.2, '#ffb400', [s * 0.33, 0.32, -0.08], [0.4, 0.7, 1.15]);
    const kopf = new Knete();
    kopf.kugel(0.25, '#ffd21f', [0, 0, 0]);
    kopf.kasten([0.24, 0.07, 0.22], '#ff7a1f', [0, 0, 0.29], 0.03, [-0.14, 0, 0]);
    kopf.kasten([0.21, 0.05, 0.17], '#e25c0c', [0, -0.07, 0.26], 0.02, [0.2, 0, 0]);
    augen(kopf, 0.12, 0.08, 0.19, 0.065, true, '#e8a800');
    // Matrosenmütze
    kopf.rolle(0.2, 0.17, 0.1, WEISS, [0, 0.23, -0.02]).rolle(0.175, 0.175, 0.05, '#2456c8', [0, 0.17, -0.02]).kugel(0.04, '#ff4f6d', [0, 0.3, -0.02]);
    return { koerper: k.fertig(), kopf: kopf.fertig(), schluessel: schluessel(0.9) };
  }
  if (art === 'auto') {
    const k = new Knete();
    k.kasten([0.62, 0.24, 1.02], '#f0323c', [0, 0.24, 0], 0.11);
    k.kasten([0.46, 0.24, 0.44], '#ffd9dc', [0, 0.43, -0.1], 0.1);
    k.kasten([0.48, 0.06, 0.4], '#f0323c', [0, 0.545, -0.1], 0.03);
    k.kasten([0.16, 0.012, 0.96], WEISS, [0, 0.362, 0.03], 0.005);
    k.kasten([0.7, 0.05, 0.16], '#2b2f4a', [0, 0.52, -0.5], 0.02);
    for (const s of [-1, 1]) k.kasten([0.04, 0.16, 0.1], '#2b2f4a', [s * 0.24, 0.44, -0.5], 0.01);
    k.kasten([0.56, 0.1, 0.1], '#c7d0e6', [0, 0.17, 0.5], 0.04);
    augen(k, 0.16, 0.36, 0.42, 0.1, true, '#b81722');
    const rad = () => new Knete().rolle(0.15, 0.15, 0.13, '#23263b', [0, 0, 0], [0, 0, Math.PI / 2]).rolle(0.075, 0.075, 0.15, '#ffd23f', [0, 0, 0], [0, 0, Math.PI / 2], 6).fertig();
    return { koerper: k.fertig(), r1: rad(), r2: rad(), r3: rad(), r4: rad(), schluessel: schluessel(0.9) };
  }
  if (art === 'frosch' || (boss && sorte === 1)) return frosch(boss);
  if (art === 'puppe' || (boss && sorte === 2)) return puppe(boss);
  if (art === 'kreisel' || (boss && sorte === 3)) return kreisel(boss);
  // Der Blechkönig
  const k = new Knete();
  k.kasten([0.66, 0.5, 0.5], '#9fb2cf', [0, 0.42, 0], 0.09);
  k.kasten([0.44, 0.28, 0.06], '#e9f1ff', [0, 0.43, 0.25], 0.03);
  for (let i = 0; i < 3; i++) k.kugel(0.045, ['#ff4f6d', '#ffd23f', '#3ddc97'][i]!, [-0.12 + i * 0.12, 0.48, 0.285], [1, 1, 0.6]);
  k.kasten([0.28, 0.04, 0.03], '#46557a', [0, 0.36, 0.285], 0.01);
  for (const s of [-1, 1]) {
    k.kasten([0.2, 0.2, 0.3], '#5c6e96', [s * 0.17, 0.1, 0.02], 0.05);
    for (const y of [0.26, 0.58]) k.kugel(0.03, '#5c6e96', [s * 0.27, y, 0.25]);
  }
  const kopf = new Knete();
  kopf.kasten([0.5, 0.34, 0.4], '#c5d3ea', [0, 0.17, 0], 0.08);
  kopf.kasten([0.42, 0.17, 0.05], TINTE, [0, 0.2, 0.19], 0.02);
  for (const s of [-1, 1]) {
    kopf.kugel(0.065, '#ff5a3a', [s * 0.1, 0.2, 0.215], [1, 1, 0.5]);
    kopf.kasten([0.17, 0.05, 0.05], '#c5d3ea', [s * 0.1, 0.275, 0.225], 0.015, [0, 0, s * 0.4]);
    kopf.rolle(0.07, 0.07, 0.07, '#ff7a1f', [s * 0.28, 0.18, 0], [0, 0, Math.PI / 2]);
  }
  kopf.kasten([0.26, 0.05, 0.03], '#46557a', [0, 0.06, 0.2], 0.01);
  krone(kopf, 0.38, 0.17);
  const arm = () => new Knete().kapsel(0.07, 0.2, '#5c6e96', [0, -0.08, 0.02]).kugel(0.12, '#ff7a1f', [0, 0, 0]).kugel(0.13, '#9fb2cf', [0, -0.25, 0.04], [1, 0.9, 1.1]).fertig();
  return { koerper: k.fertig(), kopf: kopf.fertig(), armL: arm(), armR: arm(), schluessel: schluessel(0.9) };
}

const ORTE: Record<string, Record<string, readonly [number, number, number]>> = {
  maus: { schluessel: [0, 0.46, -0.16] },
  ente: { kopf: [0, 0.62, 0.16], schluessel: [0, 0.5, -0.2] },
  auto: { schluessel: [0, 0.55, -0.12], r1: [0.31, 0.15, 0.32], r2: [-0.31, 0.15, 0.32], r3: [0.31, 0.15, -0.32], r4: [-0.31, 0.15, -0.32] },
  frosch: { schluessel: [0, 0.6, -0.12] },
  boss1: { schluessel: [0, 0.5, -0.38] },
  puppe: { schluessel: [0, 0.5, -0.4] },
  boss2: { schluessel: [0, 0.5, -0.4] },
  boss0: { kopf: [0, 0.68, 0], armL: [-0.43, 0.56, 0], armR: [0.43, 0.56, 0], schluessel: [0, 0.6, -0.3] },
};

export function gegnerfigur(g: Pick<Gegner, 'art' | 'sorte' | 'r'>): Figur {
  const name = g.art === 'boss' ? `boss${g.sorte}` : g.art;
  const f = zusammen(form(name, () => formVon(g.art, g.sorte)), ORTE[name] ?? {}, g.art === 'boss' && g.sorte === 0 ? 0.25 : undefined);
  const nach = { maus: 0.34, ente: 0.4, auto: 0.45, frosch: 0.42, puppe: 0.46, kreisel: 0.44, boss: 0.42 }[g.art];
  f.gruppe.userData['gross'] = g.r / nach;
  if (f.teile['schluessel'] && (name === 'puppe' || name === 'boss2' || name === 'boss1' || name === 'boss0')) f.teile['schluessel'].rotation.x = -Math.PI / 2;
  return f;
}

export function gegnerBewegen(f: Figur, g: Gegner, uhr: number, ruhig: boolean) {
  const t = f.teile;
  const innen = t['innen']!;
  const u = uhr + g.id * 1.7;
  const gross = f.gruppe.userData['gross'] as number;
  f.gruppe.position.set(g.x, g.hoch, g.z);
  f.gruppe.scale.setScalar(gross);
  f.gruppe.rotation.y = g.art === 'kreisel' || (g.art === 'boss' && g.sorte === 3) ? 0 : g.blick;
  const p = g.dauer > 0 ? 1 - Math.max(0, g.uhr) / g.dauer : 1;
  const ansage = g.phase === 'ansage' ? p : 0;
  const rennt = g.phase === 'tat' && g.tun === 'jagd';
  let [sy, kippX, kippZ, hub] = [1, 0, 0, 0];
  if (!ruhig) {
    const wipp = Math.sin(u * (rennt ? 22 : 7));
    if (g.phase === 'ruhe' || rennt) {
      hub = Math.abs(wipp) * (rennt ? 0.07 : 0.03);
      kippZ = wipp * (g.art === 'puppe' || (g.art === 'boss' && g.sorte === 2) ? 0.13 : 0.05);
    }
  }
  // Ausholen: Alles duckt sich zusammen, bevor es losgeht. Das liest man auch ohne den Kreis am Boden.
  if (ansage) {
    sy = 1 - 0.24 * Math.sin(Math.min(1, ansage * 1.4) * Math.PI * 0.5);
    if (g.tun === 'sturm') kippX = -0.2 * ansage;
    if (!ruhig) kippZ = Math.sin(u * 38) * 0.03 * ansage;
  }
  if (g.tun === 'sprung' && g.phase === 'tat') sy = 1 + 0.22 * Math.sin(p * Math.PI);
  if (g.phase === 'taumel') {
    kippZ = ruhig ? 0.15 : Math.sin(u * 7) * 0.22;
    kippX = ruhig ? 0 : Math.cos(u * 7) * 0.12;
  }
  innen.scale.set(1 + (1 - sy) * 0.55, sy, 1 + (1 - sy) * 0.55);
  innen.position.y = hub;
  innen.rotation.set(kippX, 0, kippZ);
  const s = t['schluessel'];
  if (s) {
    const dreh = u * (g.phase === 'taumel' ? 0 : rennt || g.phase === 'tat' ? 12 : 3);
    if (s.rotation.x) s.rotation.z = dreh;
    else s.rotation.y = dreh;
  }
  if (t['gesicht']) {
    // Beim Kreisel dreht sich der Körper, das Gesicht schaut weiter nach vorn.
    t['koerper']!.rotation.y = u * (g.phase === 'taumel' ? 2 : 9 + 14 * ansage);
    innen.rotation.x += ruhig ? 0 : Math.sin(u * 3) * 0.08;
  }
  if (t['kopf'] && g.art === 'ente') t['kopf'].rotation.x = -0.35 * ansage;
  if (t['r1']) {
    const w = g.phase === 'tat' ? u * 26 : g.phase === 'ansage' ? u * 30 : u * 4;
    for (const r of ['r1', 'r2', 'r3', 'r4']) t[r]!.rotation.x = w;
  }
  if (t['armL']) {
    const heb = ansage ? -2.4 * Math.min(1, ansage * 2) : rennt || g.tun === 'sturm' ? -1.2 : Math.sin(u * 5) * 0.4;
    t['armL'].rotation.x = heb;
    t['armR']!.rotation.x = ansage || g.tun === 'sturm' ? heb : -heb;
  }
  if (t['schwanz']) t['schwanz'].rotation.y = ruhig ? 0 : Math.sin(u * 9) * 0.35;
  if (t['beine']) t['beine'].scale.set(1, 1, g.hoch > 0.3 ? 1.25 : 1);
  // Getroffen: kurz weiß. Holt aus: wird stetig röter, kein Blinken. Gefroren: bläulich.
  const e = f.stoff.emissive;
  // Ein Boss wird mehrmals je Sekunde getroffen und füllt viel Bild: Er hellt nur leicht auf, statt zu blinken.
  if (g.blitz > 0) f.stoff.emissiveIntensity = (e.set('#ffffff'), g.blitz * (g.art === 'boss' ? 1.1 : 3.5));
  else if (ansage && g.tun !== 'jagd') f.stoff.emissiveIntensity = (e.set('#ff2a10'), ansage * 0.75);
  else if (g.kalt > 0) f.stoff.emissiveIntensity = (e.set('#2aa8ff'), 0.45);
  else f.stoff.emissiveIntensity = 0;
}
