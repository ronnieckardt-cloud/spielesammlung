import * as THREE from 'three';
import { Bauer, ton } from './bauer';
import type { Art, Werkstoffe } from './oberflaechen';

/**
 * Die Leute von Florianville, und Struppi.
 *
 * Jede Figur hat echte Gelenke (Schulter, Ellbogen, Hüfte, Knie, Kopf) und Kleidung mit Gewebe. Sie schaut nach +z.
 * Der Held trägt einen Rucksack: Man sieht ihn fast immer von hinten, und ein leerer Rücken ist die langweiligste
 * Ansicht, die es gibt.
 */

export type Aussehen = {
  haut: string; haar: string; oben: string; unten: string; schuh?: string;
  frisur: 'kurz' | 'zopf' | 'lang' | 'dutt' | 'locken' | 'stoppel';
  art?: 'shirt' | 'hoodie' | 'kleid' | 'overall' | 'jacke';
  streifen?: string; hut?: 'kappe' | 'stroh' | 'kapitaen' | 'muetze' | 'helm'; hutfarbe?: string;
  bart?: boolean; brille?: boolean; rucksack?: string; schuerze?: string; gross?: number; rund?: number;
};
export type Figur = { gruppe: THREE.Group; teile: Record<Glied, THREE.Object3D>; phase: number; gross: number };
type Glied = 'innen' | 'kopf' | 'rumpf' | 'armL' | 'armR' | 'unterL' | 'unterR' | 'beinL' | 'beinR' | 'wadeL' | 'wadeR';

const GELENK = { schulter: 1.13, ellbogen: -0.25, huefte: 0.74, knie: -0.34, kopf: 1.27, armweite: 0.235, beinweite: 0.1 };

function kopfBauen(a: Aussehen): THREE.BufferGeometry {
  const b = new Bauer(0, true);
  const k = 0.2;
  const rot = ton(a.haut, 0.86);
  b.rolle(0.062, 0.075, 0.12, a.haut, 'glatt', [0, 0.0, -0.01]);
  b.kugel(0.245, a.haut, 'glatt', [0, k, 0], [1, 1.02, 0.98], [0, 0, 0], ton(a.haut, 0.93));
  b.kugel(0.13, a.haut, 'glatt', [0, k - 0.12, 0.09], [1.25, 0.8, 1]);
  b.kugel(0.036, rot, 'glatt', [0, k - 0.015, 0.25], [1, 0.9, 1]);
  for (const s of [-1, 1]) {
    b.kugel(0.052, a.haut, 'glatt', [s * 0.24, k - 0.01, -0.005], [0.5, 1.1, 0.85]);
    b.kugel(0.056, '#fffdf8', 'glatt', [s * 0.09, k + 0.035, 0.2], [0.86, 1.14, 0.5]);
    b.kugel(0.033, '#4b7a9b', 'glatt', [s * 0.086, k + 0.03, 0.222], [0.95, 1.1, 0.42]);
    b.kugel(0.02, '#1b1a22', 'glatt', [s * 0.086, k + 0.03, 0.232], [1, 1.1, 0.42]);
    b.kugel(0.008, '#ffffff', 'leuchte', [s * 0.086 + 0.012, k + 0.045, 0.24]);
    b.kapsel(0.011, 0.055, ton(a.haar, 0.85), 'stoff', [s * 0.092, k + 0.118, 0.222], [0.25, 0, Math.PI / 2 + s * 0.16]);
    b.kugel(0.036, '#f0a08c', 'glatt', [s * 0.14, k - 0.055, 0.185], [1, 0.7, 0.32]);
    if (a.brille) b.rein(new THREE.TorusGeometry(0.062, 0.009, 6, 18), '#3a3d4a', 'glatt', [s * 0.09, k + 0.03, 0.245]);
  }
  if (a.brille) b.kapsel(0.007, 0.05, '#3a3d4a', 'glatt', [0, k + 0.035, 0.258], [0, 0, Math.PI / 2]);
  b.rein(new THREE.TorusGeometry(0.052, 0.0095, 6, 14, Math.PI * 0.8), '#a34b45', 'glatt', [0, k - 0.07, 0.218], [0.25, 0, Math.PI * 1.1]);
  if (a.bart) {
    b.kugel(0.17, a.haar, 'fell', [0, k - 0.13, 0.09], [1.12, 0.8, 0.95]);
    b.kapsel(0.03, 0.11, a.haar, 'fell', [0, k - 0.045, 0.24], [0, 0, Math.PI / 2]);
  }
  // Haare: eine Schale außen um den Kopf, in den Nacken gekippt.
  const h = a.haar;
  const schale = (r: number, bis: number, kipp: number) => b.rein(new THREE.SphereGeometry(r, 22, 14, 0, 6.2832, 0, bis), h, 'fell', [0, k + 0.01, -0.012], [kipp, 0, 0]);
  schale(0.262, 1.62, -0.42);
  if (a.frisur === 'kurz') for (let i = 0; i < 7; i++) b.kugel(0.075, h, 'fell', [(i - 3) * 0.055, k + 0.2 - Math.abs(i - 3) * 0.018, 0.13], [1, 0.75, 0.9], [0, 0, (i - 3) * -0.2]);
  if (a.frisur === 'locken') for (let i = 0; i < 26; i++) {
    const [w, q] = [i * 2.4, i / 26];
    const r = Math.sqrt(1 - (1 - q * 1.25) ** 2 > 0 ? 1 - (1 - q * 1.25) ** 2 : 0);
    if (Math.cos(w) * r > 0.55 && q > 0.35) continue;
    b.kugel(0.085, h, 'laub', [Math.sin(w) * r * 0.25, k + (1 - q * 1.25) * 0.25 + 0.03, Math.cos(w) * r * 0.24 - 0.02]);
  }
  if (a.frisur === 'zopf' || a.frisur === 'lang') {
    b.kugel(0.2, h, 'fell', [0, k - 0.06, -0.09], [1.18, 1.25, 0.75]);
    for (let i = 0; i < 5; i++) b.kugel(0.07, h, 'fell', [(i - 2) * 0.075, k + 0.19 - Math.abs(i - 2) * 0.02, 0.14], [1.1, 0.7, 0.8]);
    if (a.frisur === 'zopf') for (const s of [-1, 1]) {
      b.kugel(0.03, '#e5588a', 'glatt', [s * 0.24, k - 0.06, -0.06]);
      b.kapsel(0.06, 0.18, h, 'fell', [s * 0.27, k - 0.19, -0.06], [0, 0, s * 0.25], [1, 1, 0.9]);
    } else b.kapsel(0.15, 0.2, h, 'fell', [0, k - 0.2, -0.11], [0, 0, 0], [1.2, 1, 0.55]);
  }
  if (a.frisur === 'dutt') {
    b.kugel(0.11, h, 'fell', [0, k + 0.27, -0.09]);
    for (let i = 0; i < 5; i++) b.kugel(0.075, h, 'fell', [(i - 2) * 0.075, k + 0.17, 0.14], [1.1, 0.7, 0.8]);
  }
  const hf = a.hutfarbe ?? '#c0453d';
  if (a.hut === 'kappe') {
    b.rein(new THREE.SphereGeometry(0.278, 22, 12, 0, 6.2832, 0, 1.45), hf, 'stoff', [0, k + 0.04, -0.01], [-0.12, 0, 0]);
    b.kugel(0.17, ton(hf, 0.85), 'stoff', [0, k + 0.085, 0.25], [1.15, 0.12, 1], [0.12, 0, 0]);
    b.kugel(0.022, ton(hf, 1.3), 'glatt', [0, k + 0.317, -0.045]);
  } else if (a.hut === 'stroh') {
    b.rolle(0.44, 0.46, 0.03, hf, 'stoff', [0, k + 0.15, -0.02], [-0.1, 0, 0], 26).rolle(0.2, 0.27, 0.18, hf, 'stoff', [0, k + 0.24, -0.03], [-0.1, 0, 0], 22).rolle(0.272, 0.275, 0.05, '#c0453d', 'stoff', [0, k + 0.18, -0.025], [-0.1, 0, 0], 22);
  } else if (a.hut === 'kapitaen') {
    b.rolle(0.32, 0.26, 0.1, '#f4f1e8', 'stoff', [0, k + 0.25, -0.02], [-0.1, 0, 0], 24).rolle(0.265, 0.265, 0.09, '#26304a', 'stoff', [0, k + 0.17, -0.01], [-0.1, 0, 0], 24);
    b.kugel(0.16, '#1c2233', 'lack', [0, k + 0.12, 0.22], [1.2, 0.12, 0.8], [0.25, 0, 0]).kugel(0.035, '#e6b93c', 'lack', [0, k + 0.2, 0.26], [1, 1, 0.5]);
  } else if (a.hut === 'muetze') {
    b.rein(new THREE.SphereGeometry(0.283, 22, 12, 0, 6.2832, 0, 1.5), hf, 'stoff', [0, k + 0.05, -0.01], [-0.2, 0, 0], [1, 1.12, 1]).rein(new THREE.TorusGeometry(0.262, 0.04, 8, 24), ton(hf, 0.85), 'stoff', [0, k + 0.08, -0.005], [Math.PI / 2 - 0.2, 0, 0]).kugel(0.07, '#f7f0e2', 'laub', [0, k + 0.39, -0.08]);
  } else if (a.hut === 'helm') {
    b.rein(new THREE.SphereGeometry(0.285, 22, 12, 0, 6.2832, 0, 1.5), hf, 'lack', [0, k + 0.04, -0.01], [-0.15, 0, 0], [1, 1.02, 1.08]);
    for (const s of [-1, 1]) b.rein(new THREE.TorusGeometry(0.075, 0.022, 8, 18), '#3a3d4a', 'glatt', [s * 0.09, k + 0.185, 0.225], [-0.6, 0, 0]).kugel(0.07, '#9cc7d8', 'glas', [s * 0.09, k + 0.185, 0.222], [1, 0.95, 0.35], [-0.6, 0, 0]);
  }
  return b.eins();
}

function rumpfBauen(a: Aussehen): THREE.BufferGeometry {
  const b = new Bauer(0, true);
  const d = a.rund ?? 1;
  const profil = (p: [number, number][], f: string, art: Art, tief = 0.74) => b.rein(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 26), f, art, [0, 0, 0], [0, 0, 0], [d, 1, tief * (d > 1 ? 1 + (d - 1) * 1.6 : 1)]);
  if (a.art === 'kleid') profil([[0.001, 0.46], [0.29, 0.46], [0.27, 0.6], [0.19, 0.86], [0.205, 1.02], [0.21, 1.12], [0.16, 1.2], [0.08, 1.245], [0.001, 1.25]], a.oben, 'stoff');
  else {
    profil([[0.001, 0.64], [0.13, 0.64], [0.185, 0.7], [0.19, 0.82], [0.001, 0.84]], a.unten, 'stoff');
    profil([[0.17, 0.765], [0.2, 0.76], [0.205, 0.8], [0.198, 0.92], [0.212, 1.05], [0.21, 1.13], [0.165, 1.2], [0.08, 1.245], [0.001, 1.25]], a.oben, 'stoff');
  }
  if (a.streifen) for (const y of [0.88, 0.97, 1.06]) profil([[0.206, y - 0.018], [0.2135, y - 0.012], [0.2145, y + 0.012], [0.207, y + 0.018]], a.streifen, 'stoff');
  b.rein(new THREE.TorusGeometry(0.083, 0.02, 8, 18), ton(a.oben, 0.82), 'stoff', [0, 1.215, 0.0], [Math.PI / 2 + 0.12, 0, 0]);
  if (a.art === 'hoodie') {
    b.kugel(0.15, ton(a.oben, 0.9), 'stoff', [0, 1.18, -0.13], [1.05, 0.62, 0.62]);
    b.kasten(0, 0.88, 0.148, 0.2, 0.11, 0.03, ton(a.oben, 0.88), 'stoff');
    for (const s of [-1, 1]) b.kapsel(0.007, 0.1, '#f7f0e2', 'glatt', [s * 0.035, 1.1, 0.165]);
  }
  if (a.art === 'jacke') {
    b.kasten(0, 1, 0.153, 0.02, 0.42, 0.02, '#e6b93c', 'glatt');
    for (const s of [-1, 1]) b.kugel(0.016, '#e6b93c', 'lack', [s * 0.05, 1.05, 0.158]).kugel(0.016, '#e6b93c', 'lack', [s * 0.05, 0.93, 0.158]);
  }
  if (a.art === 'overall') {
    b.kasten(0, 0.97, 0.146, 0.24, 0.24, 0.03, a.unten, 'stoff', 0, -0.03).kasten(0, 0.98, 0.166, 0.12, 0.09, 0.02, ton(a.unten, 0.85), 'stoff');
    for (const s of [-1, 1]) {
      b.kapsel(0.022, 0.2, a.unten, 'stoff', [s * 0.1, 1.15, 0.1], [-0.75, 0, 0]).kapsel(0.022, 0.3, a.unten, 'stoff', [s * 0.09, 1.04, -0.15], [0.12, 0, 0]);
      b.kugel(0.018, '#e6b93c', 'lack', [s * 0.1, 1.08, 0.155]);
    }
  }
  if (a.schuerze) {
    b.kasten(0, 0.98, 0.15, 0.25, 0.26, 0.025, a.schuerze, 'stoff');
    profil([[0.215, 0.5], [0.23, 0.5], [0.222, 0.82], [0.208, 0.86]], a.schuerze, 'stoff', 0.79);
  }
  if (a.rucksack) {
    const r = a.rucksack;
    b.rein(new THREE.CapsuleGeometry(0.145, 0.15, 6, 18), r, 'stoff', [0, 0.99, -0.22], [0, 0, 0], [1.08, 1, 0.68]);
    b.kasten(0, 0.9, -0.33, 0.2, 0.13, 0.05, ton(r, 0.82), 'stoff').kasten(0, 0.97, -0.335, 0.21, 0.03, 0.055, ton(r, 0.7), 'stoff');
    b.kugel(0.145, ton(r, 0.88), 'stoff', [0, 1.1, -0.225], [1.1, 0.62, 0.74]);
    b.kasten(0, 1.05, -0.335, 0.03, 0.09, 0.02, '#e6b93c', 'glatt').kugel(0.03, '#ffd23c', 'glatt', [0.09, 0.9, -0.362], [1, 1, 0.4]);
    b.rein(new THREE.TorusGeometry(0.035, 0.011, 6, 12), ton(r, 0.7), 'stoff', [0, 1.215, -0.22], [0, Math.PI / 2, 0]);
    for (const s of [-1, 1]) b.rein(new THREE.TorusGeometry(0.15, 0.021, 6, 16, Math.PI * 1.05), ton(r, 0.7), 'stoff', [s * 0.125, 1.03, -0.02], [0, -Math.PI / 2, -0.1], [1, 1, 1]);
  }
  return b.eins();
}

const vorrat = new Map<string, Record<string, THREE.BufferGeometry>>();
function formen(a: Aussehen): Record<string, THREE.BufferGeometry> {
  const s = JSON.stringify(a);
  const da = vorrat.get(s);
  if (da) return da;
  const B = () => new Bauer(0, true);
  const kurz = a.art === 'shirt' || !a.art || a.art === 'overall' || a.art === 'kleid';
  const arm = B();
  arm.kugel(0.078, a.oben, 'stoff', [0, 0, 0]);
  if (kurz) {
    arm.rolle(0.076, 0.082, 0.15, a.oben, 'stoff', [0, -0.075, 0]).kapsel(0.05, 0.13, a.haut, 'glatt', [0, -0.17, 0]);
    if (a.streifen) arm.rolle(0.084, 0.084, 0.03, a.streifen, 'stoff', [0, -0.12, 0]);
  } else arm.kapsel(0.066, 0.17, a.oben, 'stoff', [0, -0.12, 0]);
  const unter = B();
  if (kurz) unter.kapsel(0.046, 0.14, a.haut, 'glatt', [0, -0.09, 0]);
  else unter.kapsel(0.058, 0.12, a.oben, 'stoff', [0, -0.08, 0]).rolle(0.058, 0.056, 0.04, ton(a.oben, 0.82), 'stoff', [0, -0.175, 0]);
  // Hand: Handfläche, Finger als Block mit Fuge, Daumen.
  unter.kugel(0.05, a.haut, 'glatt', [0, -0.225, 0.005], [0.72, 1.1, 1]).kapsel(0.028, 0.04, a.haut, 'glatt', [0, -0.27, 0.012], [0, 0, 0], [0.9, 1, 1.45]).kapsel(0.017, 0.03, a.haut, 'glatt', [0, -0.225, 0.055], [-0.7, 0, 0]);
  const schuh = a.schuh ?? '#d9d4c8';
  const nackt = a.art === 'kleid';
  const bein = B();
  bein.kapsel(0.092, 0.2, nackt ? a.unten : a.unten, 'stoff', [0, -0.13, 0], [0, 0, 0], [1, 1, 1.02]);
  const wade = B();
  wade.kapsel(0.074, 0.17, a.unten, 'stoff', [0, -0.12, 0]).rolle(0.083, 0.086, 0.05, ton(a.unten, 0.84), 'stoff', [0, -0.235, 0]).rolle(0.05, 0.05, 0.08, '#f7f0e2', 'stoff', [0, -0.28, 0]);
  wade.kugel(0.085, schuh, 'stoff', [0, -0.335, 0.045], [0.92, 0.72, 1.6], [0.05, 0, 0]).kugel(0.09, '#f7f3ea', 'glatt', [0, -0.375, 0.045], [0.95, 0.28, 1.62]);
  wade.kugel(0.05, ton(schuh, 0.78), 'stoff', [0, -0.33, 0.13], [1.25, 0.8, 1]);
  for (const i of [0, 1]) wade.kapsel(0.007, 0.05, '#ffffff', 'glatt', [0, -0.278 - i * 0.014, 0.055 + i * 0.03], [0, 0, Math.PI / 2]);
  const f = { kopf: kopfBauen(a), rumpf: rumpfBauen(a), arm: arm.eins(), unter: unter.eins(), bein: bein.eins(), wade: wade.eins() };
  vorrat.set(s, f);
  return f;
}
export function figurenFreigeben() {
  for (const f of vorrat.values()) for (const g of Object.values(f)) g.dispose();
  vorrat.clear();
}

export function figurBauen(a: Aussehen, w: Werkstoffe): Figur {
  const f = formen(a);
  const netz = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, w.ding);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const gruppe = new THREE.Group();
  const innen = new THREE.Group();
  gruppe.add(innen);
  gruppe.scale.setScalar(a.gross ?? 1);
  const rumpf = new THREE.Group();
  rumpf.position.y = GELENK.huefte;
  const r = netz(f['rumpf']!);
  r.position.y = -GELENK.huefte;
  rumpf.add(r);
  innen.add(rumpf);
  const kopf = netz(f['kopf']!);
  kopf.position.set(0, GELENK.kopf - GELENK.huefte, 0);
  rumpf.add(kopf);
  const t = { innen, kopf, rumpf } as unknown as Figur['teile'];
  for (const s of ['L', 'R'] as const) {
    const v = s === 'L' ? 1 : -1;
    const arm = netz(f['arm']!);
    arm.position.set(v * GELENK.armweite * Math.max(1, (a.rund ?? 1) * 0.97), GELENK.schulter - GELENK.huefte, 0);
    const unter = netz(f['unter']!);
    unter.position.y = GELENK.ellbogen;
    arm.add(unter);
    rumpf.add(arm);
    const bein = netz(f['bein']!);
    bein.position.set(v * GELENK.beinweite, GELENK.huefte, 0);
    const wade = netz(f['wade']!);
    wade.position.y = GELENK.knie;
    bein.add(wade);
    innen.add(bein);
    t[`arm${s}`] = arm;
    t[`unter${s}`] = unter;
    t[`bein${s}`] = bein;
    t[`wade${s}`] = wade;
  }
  return { gruppe, teile: t, phase: 0, gross: a.gross ?? 1 };
}

export type Haltung = { tempo: number; luft?: number; ruhig: boolean; uhr: number; nr?: number; winkt?: number; jubel?: boolean };

/** Bewegt die Gelenke. `tempo` in Metern je Sekunde. */
export function figurBewegen(f: Figur, h: Haltung, dt: number) {
  const t = f.teile;
  // Schrittlänge wächst mit dem Tempo: So rutschen die Füße nicht über den Boden.
  const schritt = 0.62 + h.tempo * 0.115;
  f.phase += (h.tempo * dt * Math.PI) / (schritt * f.gross);
  const p = f.phase;
  const kraft = Math.min(1, h.tempo / 1.2);
  const rennt = Math.max(0, Math.min(1, (h.tempo - 4) / 3));
  const s = Math.sin(p);
  const weit = (0.52 + rennt * 0.42) * kraft;
  const atem = h.ruhig ? 0 : Math.sin(h.uhr * 1.7 + (h.nr ?? 0) * 1.9);
  if (h.luft !== undefined) {
    const steigt = h.luft > 0;
    t.beinL.rotation.x = -0.95;
    t.wadeL.rotation.x = 1.25;
    t.beinR.rotation.x = steigt ? 0.35 : -0.1;
    t.wadeR.rotation.x = 0.55;
    t.armL.rotation.set(-0.7, 0, 0.9);
    t.armR.rotation.set(-0.7, 0, -0.9);
    t.unterL.rotation.x = t.unterR.rotation.x = -0.6;
    t.rumpf.rotation.set(0.14, 0, 0);
    t.kopf.rotation.set(-0.1, 0, 0);
    t.innen.position.y = 0;
    return;
  }
  for (const [seite, v] of [['L', 1], ['R', -1]] as const) {
    const q = s * v;
    // Das Knie beugt sich, während das Bein nach vorn schwingt, und streckt sich zum Aufsetzen.
    const beuge = Math.max(0, Math.cos(p) * v);
    t[`bein${seite}`].rotation.set(-q * weit, 0, 0);
    t[`wade${seite}`].rotation.x = kraft * (0.12 + beuge * (0.75 + rennt * 0.75));
    t[`arm${seite}`].rotation.set(q * weit * 0.95, 0, v * (0.1 + rennt * 0.08) + (1 - kraft) * v * atem * 0.02);
    t[`unter${seite}`].rotation.x = -0.18 - kraft * 0.25 - rennt * 1.05;
  }
  t.rumpf.rotation.set(kraft * 0.04 + rennt * 0.17, s * 0.13 * kraft, 0);
  t.rumpf.scale.y = 1 + atem * 0.006;
  t.kopf.rotation.set(-rennt * 0.12 + atem * 0.015, -s * 0.1 * kraft + (1 - kraft) * Math.sin(h.uhr * 0.5 + (h.nr ?? 0) * 2.3) * (h.ruhig ? 0 : 0.28), 0);
  t.innen.position.y = -0.012 + Math.abs(Math.cos(p)) * (0.03 + rennt * 0.05) * kraft - rennt * 0.03;
  if (h.winkt && h.winkt > 0) {
    t.armR.rotation.set(0, 0, -2.5);
    t.unterR.rotation.x = 0;
    t.unterR.rotation.z = h.ruhig ? 0 : Math.sin(h.uhr * 7) * 0.4;
  } else t.unterR.rotation.z = 0;
  if (h.jubel) {
    t.armL.rotation.set(0, 0, 2.6 + atem * 0.1);
    t.armR.rotation.set(0, 0, -2.6 - atem * 0.1);
    if (!h.ruhig) t.innen.position.y += Math.abs(Math.sin(h.uhr * 5 + (h.nr ?? 0))) * 0.16;
  }
}

export const LEUTE: Record<string, Aussehen> = {
  held: { haut: '#f2c49c', haar: '#7a4a28', oben: '#2f86d8', unten: '#3b4a6b', frisur: 'kurz', streifen: '#f7f0e2', rucksack: '#d9643a', schuh: '#c8453a', hut: 'kappe', hutfarbe: '#c8453a' },
  nachbarin: { haut: '#f0c3a0', haar: '#b9b2ad', oben: '#b6578a', unten: '#6b5a7a', frisur: 'dutt', art: 'kleid', brille: true, schuerze: '#f3e6d2', rund: 1.16, schuh: '#6b4a3a' },
  mechaniker: { haut: '#d8a27a', haar: '#4a3428', oben: '#c9b58f', unten: '#3f5f8a', frisur: 'stoppel', art: 'overall', bart: true, hut: 'kappe', hutfarbe: '#3f5f8a', rund: 1.18, gross: 1.06, schuh: '#4a3a30' },
  leo: { haut: '#e9b48c', haar: '#c5722f', oben: '#4f9f6a', unten: '#8a6a48', frisur: 'locken', art: 'hoodie', gross: 0.88, schuh: '#3f6fa8' },
  paula: { haut: '#a9714a', haar: '#2a2026', oben: '#e8a52f', unten: '#2f6f73', frisur: 'zopf', art: 'jacke', hut: 'helm', hutfarbe: '#d9643a', schuh: '#f3e3c3' },
  wilma: { haut: '#f0c3a0', haar: '#8a4a2c', oben: '#6f9f5a', unten: '#5a4a3a', frisur: 'lang', art: 'kleid', hut: 'stroh', hutfarbe: '#e6cc8a', schuerze: '#f7f0e2', rund: 1.2, schuh: '#6b4a3a' },
  knut: { haut: '#dba680', haar: '#e6e2da', oben: '#2c3a5c', unten: '#3a3f4d', frisur: 'stoppel', art: 'jacke', bart: true, hut: 'kapitaen', rund: 1.2, gross: 1.04, schuh: '#2b2a2e' },
  mimi: { haut: '#8a5a3c', haar: '#2a1f1c', oben: '#e6b93c', unten: '#7a5a9a', frisur: 'zopf', art: 'overall', gross: 0.84, schuh: '#d2504a', hut: 'helm', hutfarbe: '#e6b93c' },
  emil: { haut: '#e9b48c', haar: '#2f2a2a', oben: '#d2504a', unten: '#f3e6d2', frisur: 'kurz', streifen: '#ffffff', gross: 0.95, schuh: '#2f3440' },
};
const HAUT = ['#f2c49c', '#d8a27a', '#a9714a', '#7a4e36', '#f0c9ac'];
const HAAR = ['#2a2026', '#6b4226', '#b9783a', '#8a8580', '#3a2a22', '#c5722f'];
const OBEN = ['#c9694f', '#5f8fc0', '#7a9f5a', '#d9a441', '#9a6fa8', '#4f8f8a', '#d98aa0', '#8a7a68'];
const UNTEN = ['#46506b', '#6b5a48', '#3f5f5a', '#7a6a8a', '#8a8f98', '#594a5a'];
export function passant(nr: number): Aussehen {
  const w = <T,>(l: readonly T[], k: number) => l[(nr * k + Math.floor(nr / 3)) % l.length]!;
  const frisur = w(['kurz', 'lang', 'locken', 'dutt', 'stoppel', 'zopf'] as const, 5);
  return {
    haut: w(HAUT, 3), haar: w(HAAR, 5), oben: w(OBEN, 3), unten: w(UNTEN, 5), frisur,
    art: w(['hoodie', 'shirt', 'jacke', 'kleid', 'shirt'] as const, 2), gross: 0.86 + ((nr * 7) % 5) * 0.055, rund: 1 + ((nr * 3) % 4) * 0.05,
    ...(nr % 4 === 1 ? { hut: 'muetze' as const, hutfarbe: w(OBEN, 5) } : nr % 7 === 2 ? { hut: 'kappe' as const, hutfarbe: w(OBEN, 1) } : {}),
    ...(nr % 5 === 3 ? { rucksack: w(OBEN, 7) } : {}), ...(nr % 6 === 4 ? { brille: true } : {}), ...(frisur === 'stoppel' && nr % 2 ? { bart: true } : {}),
    schuh: w(['#d9d4c8', '#4a3a30', '#3f6fa8', '#c8453a'], 3),
  };
}

// --- Struppi ---

export type HundFigur = { gruppe: THREE.Group; bewegen: (tempo: number, uhr: number, dt: number, sitzt: boolean, froh: boolean, ruhig: boolean) => void };
export function struppiBauen(w: Werkstoffe): HundFigur {
  const fell = '#b98a54';
  const hell = '#f1dfc2';
  const dunkel = '#7a5532';
  const B = () => new Bauer(0, true);
  const netz = (b: Bauer, eltern: THREE.Object3D, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(b.eins(), w.ding);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    eltern.add(m);
    return m;
  };
  const gruppe = new THREE.Group();
  const leib = new THREE.Group();
  leib.position.y = 0.42;
  gruppe.add(leib);
  const k = B();
  k.kapsel(0.17, 0.34, fell, 'fell', [0, 0, 0], [Math.PI / 2, 0, 0]).kugel(0.17, hell, 'fell', [0, -0.05, 0.17], [0.9, 0.9, 0.9]).kugel(0.15, dunkel, 'fell', [0.02, 0.07, -0.08], [1.05, 0.8, 1.3]);
  // Zottel: kurze Büschel an Rücken und Brust.
  for (let i = 0; i < 16; i++) k.rein(new THREE.ConeGeometry(0.05, 0.13, 5), i % 3 ? fell : dunkel, 'fell', [Math.sin(i * 2.4) * 0.14, 0.1 + Math.cos(i * 2.4) * 0.05, -0.26 + i * 0.034], [-1.9, Math.sin(i) * 0.5, 0]);
  netz(k, leib, 0, 0, 0);
  const kopf = netz(B()
    .kugel(0.17, fell, 'fell', [0, 0.06, 0]).kugel(0.1, hell, 'fell', [0, 0, 0.15], [0.95, 0.78, 1.25]).kugel(0.04, '#2a2026', 'lack', [0, 0.04, 0.275], [1.2, 0.9, 0.9])
    .kugel(0.09, dunkel, 'fell', [0.075, 0.1, 0.1], [0.9, 1, 0.7])
    .kugel(0.034, '#1b1a22', 'lack', [0.068, 0.09, 0.158]).kugel(0.034, '#1b1a22', 'lack', [-0.068, 0.09, 0.148]).kugel(0.01, '#ffffff', 'leuchte', [0.078, 0.102, 0.19]).kugel(0.01, '#ffffff', 'leuchte', [-0.058, 0.102, 0.18])
    .kasten(0, -0.075, 0.215, 0.055, 0.02, 0.09, '#e8788a', 'glatt', 0, 0.3)
    .rein(new THREE.TorusGeometry(0.135, 0.026, 8, 20), '#c8453a', 'stoff', [0, -0.08, -0.07], [1.1, 0, 0]).kugel(0.03, '#e6b93c', 'lack', [0, -0.19, 0.04]), leib, 0, 0.2, 0.3);
  const ohren = [-1, 1].map((s) => netz(B().kapsel(0.05, 0.11, dunkel, 'fell', [0, -0.07, 0], [0, 0, 0], [1, 1, 0.5]), kopf, s * 0.145, 0.15, 0.02));
  const schwanz = netz(B().kapsel(0.04, 0.2, fell, 'fell', [0, 0.12, 0]).kugel(0.06, hell, 'fell', [0, 0.25, 0]), leib, 0, 0.08, -0.32);
  const beine = [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.21], [0.1, -0.21]].map(([x, z]) => netz(B().kapsel(0.052, 0.2, fell, 'fell', [0, -0.15, 0]).kugel(0.062, hell, 'fell', [0, -0.32, 0.025], [1, 0.75, 1.3]), leib, x!, -0.05, z!));
  let phase = 0;
  return {
    gruppe,
    bewegen: (tempo, uhr, dt, sitzt, froh, ruhig) => {
      phase += tempo * dt * 3.4;
      const a = Math.min(1, tempo / 1.5) * (0.5 + Math.min(1, tempo / 7) * 0.4);
      beine.forEach((b, i) => { b.rotation.x = sitzt ? (i > 1 ? -1.35 : 0.42) : Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
      leib.position.y = sitzt ? 0.36 : 0.42 + Math.abs(Math.sin(phase)) * 0.05 * a;
      leib.rotation.x = sitzt ? -0.42 : 0;
      kopf.rotation.set(sitzt ? 0.35 : 0, ruhig ? 0 : Math.sin(uhr * 0.7) * 0.2 * (tempo < 0.3 ? 1 : 0), ruhig ? 0 : Math.sin(uhr * 0.45) * 0.12);
      for (const [i, o] of ohren.entries()) o.rotation.set(tempo * 0.09, 0, (i ? 1 : -1) * (0.3 + Math.abs(Math.sin(phase)) * 0.25 * a));
      // Wedeln: gut ein Schlag je Sekunde, bei Freude weiter ausgeholt.
      schwanz.rotation.set(-0.7, 0, ruhig ? 0.2 : Math.sin(uhr * (froh ? 9 : 5)) * (froh ? 0.75 : 0.3));
    },
  };
}
