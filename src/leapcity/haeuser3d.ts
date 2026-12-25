import * as THREE from 'three';
import { Bau, type V } from './innenbau';
import type { BildId } from './gemaelde';
import { Form, ton } from './form3d';
import { I, type Lichtquelle } from './innenstoff';
import { G, GOLD, O, anWand, bild, drehen, fenster, gesims, vorn, type Wegpunkt } from './innenteile';
import { ATRIUM, HALB, JAKOB, PLAENE, SCHLOSS, THEATER, TURM, mitteVon, type Kiste, type RaumId, type Zimmer } from './bauplaene';
import { EINBAUTEN, FENSTER, MOEBEL, TUEREN, raumBei, tuer, zimmerIn } from './raeume';
import { hausrat, laden, schild, schildRahmen } from './hausrat3d';
import { moebelForm } from './moebel3d';
import type { SchildId } from './schilder';

/**
 * Die fünf Häuser aus `bauplaene.ts` von innen: Schloss, Rathaus, Atrium, Gartenhaus, Schillers Wohnhaus. Wände, Decken und Böden entstehen
 * für jedes Zimmer gleich aus seinem Kleid; was ein Haus unverwechselbar macht, steht unten bei seinem Namen.
 */
type Decke = 'platt' | 'rahmen' | 'tonne' | 'kassetten' | 'balken' | 'gewoelbe' | 'offen' | 'glas' | 'oberlicht';
type Leuchte = 'krone' | 'gross' | 'kugel' | 'keine';
type Kleid = { wand: string; muster: number; boden: string; bodenart: number; decke: string; leiste: string; /** Form der Decke. */ art?: Decke; leuchte?: Leuchte; gardine?: string; aus?: BildId; /** Wie hell es durch die Fenster kommt. */ hell?: number; gewaende?: number };
const kl = (wand: string, muster: number, boden: string, bodenart: number, decke: string, leiste: string, o: Omit<Partial<Kleid>, 'wand' | 'muster' | 'boden' | 'bodenart' | 'decke' | 'leiste'> = {}): Kleid => ({ wand, muster, boden, bodenart, decke, leiste, ...o });
const [ROSA, DIELE, STEIN] = ['#ecccc4', '#c4b096', '#9a9794'];
/** Das Bild macht Farben dunkler und satter; ein Schuss Weiß bringt den Ton der alten Papiertapeten zurück. */
const hell = (f: string, wie: number) => { const n = parseInt(f.slice(1), 16); return `#${[16, 8, 0].map((q) => { const v = (n >> q) & 255; return Math.round(v + (255 - v) * wie).toString(16).padStart(2, '0'); }).join('')}`; };
const garten = (wand: string, unten = false) => kl(hell(wand, 0.2), I.marmorsockel, unten ? STEIN : DIELE, unten ? I.platten : I.hell, ROSA, '#b9bab4', { gardine: '#f6f4ee', aus: 'garten', leuchte: 'krone', hell: 1.5 });
const tapete = (wand: string, decke = '#efebe0') => kl(hell(wand, 0.36), I.tapete, '#a98660', I.hell, decke, '#e2dccb', { gardine: '#f1ece0', leuchte: 'krone', art: 'rahmen', hell: 1.1 });
/** Neubau: glatte Wand, farbige Rahmen, keine Zierleisten. */
const neu = (wand: string, boden: string, leiste: string, art: number, wieHell = 1.2, aus: BildId = 'platz', decke = '#f7f7f4') => kl(wand, I.stuck, boden, art, decke, leiste, { leuchte: 'keine', hell: wieHell, aus });
const KLEID: Readonly<Record<string, Kleid>> = {
  treppe: kl('#f0ebdf', I.quader, '#cbbfa8', I.platten, '#f2eee4', '#e6dfd0', { art: 'oberlicht', leuchte: 'keine' }),
  entree: kl('#ece4d2', I.quader, '#a9713e', I.parkett, '#f0e8d2', '#efe9dc', { art: 'tonne', leuchte: 'gross' }),
  fest: kl('#eec987', I.stuck, '#b17c48', I.parkett, '#f4ecd8', '#f4efe4', { art: 'kassetten', leuchte: 'gross', hell: 1.6 }),
  spiegel: kl('#c0b19a', I.quader, '#b07a48', I.parkett, '#efdfae', '#eee6d2', { art: 'tonne', leuchte: 'gross', hell: 1.1 }),
  hinter: kl('#d9d2c0', I.stuck, '#7a5a3c', I.hell, '#e6e0d2', '#d2c9b4', { leuchte: 'krone' }),
  dgoethe: kl('#8e3028', I.dichter, '#a86a38', I.parkett, '#f0e8d4', '#f0eadc', { art: 'tonne', leuchte: 'gross', hell: 1.2 }),
  dschiller: kl('#cdb98c', I.dichter, '#9c6434', I.parkett, '#ece0c4', '#f0eadc', { art: 'kassetten', leuchte: 'gross', hell: 1.2 }),
  dwieland: kl('#b0281e', I.dichter, '#8a5a34', I.parkett, '#e9cf8a', '#f0eadc', { art: 'tonne', leuchte: 'gross', hell: 1.2 }),
  halle: kl('#e6dcc4', I.stuck, '#a49a88', I.platten, '#ece4d0', '#cfc3a8', { art: 'gewoelbe', leuchte: 'keine' }),
  archiv: kl('#dcd8cc', I.stuck, '#8c8680', I.platten, '#e4e0d6', '#b8b2a4', { leuchte: 'kugel' }),
  flur: kl('#e4d6b0', I.taefel, '#a06448', I.terracotta, '#ece4d0', '#cfc3a8', { art: 'balken', leuchte: 'kugel' }),
  rat: kl('#dfcfa0', I.taefel, '#9a683a', I.parkett, '#6d4727', '#cfc3a8', { art: 'kassetten', leuchte: 'gross', hell: 1.4 }),
  balkon: kl('#6f8a74', I.taefel, '#9a683a', I.parkett, '#ece4d0', '#cfc3a8', { art: 'rahmen', leuchte: 'krone' }),
  turm: kl('#9c5f44', I.ziegel, '#7a5a3c', I.hell, '#6a4c30', '#b9a88c', { art: 'balken', leuchte: 'keine', hell: 3 }),
  hof: kl('#eef0f2', I.stuck, '#d2cdc2', I.granit, '#e8ecee', '#c8ced2', { art: 'offen', leuchte: 'keine' }),
  spiel: kl('#ffe39a', I.plastik, '#58a8dc', I.plastik, '#fbf6ea', '#ffffff', { leuchte: 'kugel' }),
  bowling: kl('#33296a', I.plastik, '#2a2a3c', I.granit, '#1a1830', '#5a4aa0', { leuchte: 'kugel' }),
  sport: kl('#f0f2ee', I.plastik, '#4c8ccc', I.plastik, '#e4e8ea', '#f2b430', { leuchte: 'kugel' }),
  kino: kl('#7a2c3c', I.stoff, '#54222e', I.stoff, '#33202a', '#8a6a30', { leuchte: 'keine' }),
  kleider: kl('#f4eee4', I.stuck, '#c8a878', I.hell, '#f8f5ee', '#ffffff', { leuchte: 'kugel' }),
  erdsaal: garten('#ecc583', true), kueche: garten('#e4dcc6', true), vorrat: kl('#d8d0bc', I.stuck, STEIN, I.platten, '#dcd6c8', '#b9bab4', { aus: 'garten', leuchte: 'krone', art: 'balken' }), diele: garten('#cdc4ac', true),
  altan: garten('#7da791'), schreib: garten('#87a28e'), buch: garten('#a9b492'), schlaf: garten('#aeb48e'), flurgh: garten('#cfc6b0'),
  treppensch: kl('#ddd4bc', I.stuck, '#8a6746', I.hell, '#e8e3d6', '#c9bfa6', { leuchte: 'keine', hell: 1.6 }),
  hallesch: kl('#d2c7a8', I.marmorsockel, STEIN, I.platten, '#e6e1d4', '#c9bfa6', { leuchte: 'krone' }), diener: kl('#c9bd98', I.stuck, '#94745a', I.hell, '#e2dccd', '#c9bfa6', { leuchte: 'krone', gardine: '#e9e2d0' }), kuechesch: kl('#e6dfcc', I.stuck, STEIN, I.platten, '#dcd5c4', '#c9bfa6', { art: 'balken', leuchte: 'krone' }), lager: kl('#bdb298', I.stuck, STEIN, I.platten, '#cfc7b4', '#a89c80', { art: 'balken', leuchte: 'krone' }),
  essen: tapete('#cdb873'), salon: tapete('#7fa8a0'), charlotte: tapete('#cf9f9c'), chschlaf: tapete('#a8b8c8'), kinder: tapete('#dcc987'),
  foyerth: kl('#f0e6d2', I.stuck, '#c9b48e', I.marmor, '#f6f0e2', '#f4efe4', { art: 'kassetten', leuchte: 'gross', gardine: '#8e2430', hell: 1.2 }), parkett: kl('#a8424a', I.dichter, '#6e2028', I.stoff, '#f4ead4', '#f0e2c0', { art: 'rahmen', leuchte: 'gross' }), buehne: kl('#33303a', I.matt, '#7a5634', I.hell, '#1a181e', '#2a2630', { leuchte: 'keine' }),
  treppth: kl('#ecdcc0', I.stuck, '#8a6746', I.hell, '#f2eada', '#e2d4b8', { leuchte: 'krone', hell: 2 }), garderobe: kl('#f0dcd0', I.stuck, '#a07a54', I.hell, '#f6f0e6', '#ffffff', { leuchte: 'kugel' }), fundus: kl('#c8c0b0', I.stuck, '#8a6a4a', I.hell, '#dcd6c8', '#a89c84', { art: 'balken', leuchte: 'kugel' }), hinterb: kl('#a8553c', I.ziegel, '#8a6a4a', I.hell, '#4a4440', '#8a7a64', { art: 'balken', leuchte: 'kugel' }),
  // Jedes Stockwerk im Langen Jakob hat seine Farbe: unten Gelb, im sechsten Türkis, oben Orange.
  treppelj: neu('#e6e9e7', '#a2a6a6', '#f2b430', I.granit, 1.5), foyerlj: neu('#f6f3ea', '#b4babc', '#f2b430', I.granit), wasch: neu('#d6e9ee', '#8fb4c0', '#2f86a8', I.platten), radlj: neu('#c6c3ba', '#84878a', '#4a5058', I.granit, 1.6),
  flur6: neu('#eef3f0', '#5fa8a0', '#2f8f88', I.plastik), kuechelj: neu('#fbf3dc', '#c8a878', '#2f8f88', I.hell), musiklj: neu('#c2707c', '#5a4a52', '#2a2e34', I.stoff), budelj: neu('#a8cfe0', '#c8a878', '#ffffff', I.hell), klub: neu('#7fb4a8', '#b08a5c', '#f2b430', I.hell),
  flur12: neu('#f6efe6', '#d88a5a', '#e8703a', I.plastik, 1.3, 'weitblick'), tim: neu('#9cc4e4', '#c89a64', '#ffffff', I.hell, 1.2, 'weitblick'), sternlj: neu('#3c4a86', '#4a4a68', '#ffe28a', I.stoff, 1.2, 'weitblick', '#26305e'), atelier: neu('#f8f6f0', '#d4b484', '#4a5058', I.hell, 1.1, 'weitblick'),
  empfang: tapete('#93b08c'), gesell: tapete('#c49a68'), arbeitsch: tapete('#8dab6c'), kammersch: tapete('#bdb79c'), ankleide: tapete('#aca6bc'),
};
/** Ein Teil, das sich bewegt. */
export type Bewegt = { netz: THREE.BufferGeometry; art: 'rad' | 'pendel' | 'stufen'; x: number; y: number; z: number; /** Achse der Drehung oder Fahrtrichtung. */ w: number; tempo: number; /** Abstand zweier Stufen, Steigung. */ takt?: number; steil?: number; zahl?: number };
export type Gebaut = { licht: Lichtquelle[]; glas: Bau; bewegt: Bewegt[] };

const nrIn = (raum: RaumId, x: number, y: number, z: number) => { const l = zimmerIn(raum); let best = 0; l.forEach((q, i) => { if (x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1 && y > q.y - 0.7 && (q.y > l[best]!.y || !(x >= l[best]!.x0 && x < l[best]!.x1 && z >= l[best]!.z0 && z < l[best]!.z1))) best = i; }); return 10 + best; };
/** Eine waagerechte Fläche mit rechteckigen Löchern. */
function platte(b: Bau, r: Kiste, y: number, oben: boolean, loecher: readonly Kiste[], f: string, marke: number, mx = 0, mz = 0) {
  const kanten = (a: number, e: number, l: readonly number[]) => [...new Set([a, ...l.filter((q) => q > a && q < e), e])].sort((p, q) => p - q);
  const [xs, zs] = [kanten(r.x0, r.x1, loecher.flatMap((q) => [q.x0, q.x1])), kanten(r.z0, r.z1, loecher.flatMap((q) => [q.z0, q.z1]))];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const [x, z] = [(xs[i]! + xs[i + 1]!) / 2, (zs[j]! + zs[j + 1]!) / 2]; if (!loecher.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1)) b.flaeche(xs[i]!, zs[j]!, xs[i + 1]!, zs[j + 1]!, y, oben, f, marke, mx, mz); }
}
/** Tonnengewölbe unter der Decke: Rippen und Felder, quer zur langen Seite. */
function tonne(b: Bau, r: Kiste, y1: number, k: Kleid, stich: number) {
  const laengs = r.x1 - r.x0 > r.z1 - r.z0; const [q0, q1, l0, l1] = laengs ? [r.z0, r.z1, r.x0, r.x1] : [r.x0, r.x1, r.z0, r.z1]; const [m, halb] = [(q0 + q1) / 2, (q1 - q0) / 2]; const n = 16;
  const p = (i: number, l: number, runter = 0): V => { const a = -1 + (2 * i) / n; const y = y1 - stich * (1 - Math.sqrt(1 - Math.min(0.999, a * a) * 0.96) + 0.2 * 0) - runter; return laengs ? [l, y, m + a * halb] : [m + a * halb, y, l]; };
  for (let i = 0; i < n; i++) { const [a, c] = [p(i, l0), p(i + 1, l0)]; const e = [p(i, l1), p(i + 1, l1)] as const; b.viereck([a, c, e[1], e[0]], [0, -1, 0], k.decke, I.stuck, [[i, 0, 1], [i + 1, 0, 1], [i + 1, l1 - l0, 1], [i, l1 - l0, 1]]); }
  const zahl = Math.max(2, Math.round((l1 - l0) / 2.6));
  for (let j = 0; j <= zahl; j++) { const l = l0 + ((l1 - l0) * j) / zahl; const br = j === 0 || j === zahl ? 0.12 : 0.17; for (let i = 0; i < n; i++) for (const [d, w, f, mk] of [[0.03, br, ton(k.decke, 0.94), I.stuck], [0.05, br * 0.5, GOLD, G]] as const) { const e = [p(i, l - w, d), p(i + 1, l - w, d), p(i + 1, l + w, d), p(i, l + w, d)] as const; b.viereck(e, [0, -1, 0], f, mk, [[i, 0, 1], [i + 1, 0, 1], [i + 1, w * 2, 1], [i, w * 2, 1]]); } }
  // In jedem Feld eine Rosette am Scheitel, seitlich kleinere
  for (let j = 0; j < zahl; j++) { const l = l0 + ((l1 - l0) * (j + 0.5)) / zahl; for (const i of [3.4, 8, 12.6]) { const q = p(i, l, 0.04); const f = new Form(); const g = i === 8; f.marke = G; f.rein(new THREE.TorusGeometry(g ? 0.34 : 0.22, 0.028, 5, 22), GOLD, [0, 0, 0], [O, 0, 0]); for (let s = 0; s < 8; s++) f.kugel(0.075, GOLD, [Math.cos(s * 0.7854) * (g ? 0.17 : 0.11), 0, Math.sin(s * 0.7854) * (g ? 0.17 : 0.11)], [1.3, 0.35, 0.6], [0, -s * 0.7854, 0], 6); const schraeg = ((i - 8) / 8) * 0.62; b.an(q[0], q[1], q[2], laengs ? O : 0, () => b.netz(f.fertig(), new THREE.Matrix4().makeRotationZ(laengs ? -schraeg : schraeg))); } }
}
/** Kassetten: ein Raster aus Balken, in jedem Feld eine Blüte. */
function kassetten(b: Bau, r: Kiste, y1: number, k: Kleid, gold: boolean, mass: number) {
  const [nx, nz] = [Math.max(2, Math.round((r.x1 - r.x0) / mass)), Math.max(2, Math.round((r.z1 - r.z0) / mass))]; const [dx, dz] = [(r.x1 - r.x0) / nx, (r.z1 - r.z0) / nz]; const [mx, mz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]; const stoff = gold ? I.stuck : I.holz; const c = gold ? ton(k.decke, 0.96) : k.decke;
  for (let i = 0; i <= nx; i++) { const x = r.x0 + i * dx; b.kasten(x, y1 - 0.12, mz, 0.24, 0.24, r.z1 - r.z0, c, stoff); if (gold) b.kasten(x, y1 - 0.245, mz, 0.07, 0.02, r.z1 - r.z0, GOLD, G); }
  for (let j = 0; j <= nz; j++) { const z = r.z0 + j * dz; b.kasten(mx, y1 - 0.115, z, r.x1 - r.x0, 0.23, 0.24, c, stoff); if (gold) b.kasten(mx, y1 - 0.24, z, r.x1 - r.x0, 0.02, 0.07, GOLD, G); }
  const f = new Form(); f.marke = G; f.rein(new THREE.TorusGeometry(mass * 0.15, 0.022, 4, 16), GOLD, [0, 0, 0], [O, 0, 0]); for (let s = 0; s < 6; s++) f.kugel(mass * 0.055, GOLD, [Math.cos(s * 1.0472) * mass * 0.075, 0, Math.sin(s * 1.0472) * mass * 0.075], [1.2, 0.4, 0.7], [0, -s * 1.0472, 0], 5); const g = f.fertig(); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.an(r.x0 + (i + 0.5) * dx, y1 - 0.03, r.z0 + (j + 0.5) * dz, 0, () => b.netz(g.clone(), new THREE.Matrix4())); g.dispose();
}
function kronleuchter(b: Bau, art: Leuchte, y: number, lang: number) {
  const f = new Form();
  if (art === 'kugel') { f.marke = I.metall; f.rolle(0.012, 0.012, 0.5, '#9aa0a4', [0, y - 0.25, 0], [0, 0, 0], 6); f.marke = I.lampe; f.kugel(0.2, '#fff4d8', [0, y - 0.62, 0], [1, 1, 1], [0, 0, 0], 18); b.form(f); return; }
  const gross = art === 'gross'; const [r, h] = gross ? [0.86, y - lang] : [0.3, y - 0.85]; f.marke = I.metall; f.rolle(0.014, 0.014, y - h, '#8a6a30', [0, (y + h) / 2, 0], [0, 0, 0], 6); f.marke = G;
  for (const [q, d, hh] of gross ? ([[r, 0.03, 0], [r * 0.52, 0.025, 0.42]] as const) : ([[r, 0.014, 0]] as const)) { f.rein(new THREE.TorusGeometry(q, d, 6, 34), GOLD, [0, h + hh, 0], [O, 0, 0]); const n = gross ? (hh ? 6 : 12) : 6; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; const [x, z] = [Math.cos(a) * q, Math.sin(a) * q]; f.marke = G; if (gross) f.haut([[x * 0.2, h + hh + 0.12, z * 0.2], [x * 0.6, h + hh - 0.14, z * 0.6], [x, h + hh, z]], [[0.016, 0.016, 0.016], [0.02, 0.02, 0.02], [0.014, 0.014, 0.014]], GOLD, 6); f.rolle(0.045, 0.025, 0.04, GOLD, [x, h + hh + 0.04, z], [0, 0, 0], 8); f.marke = I.gips; f.rolle(0.015, 0.015, 0.14, '#f3ecd8', [x, h + hh + 0.13, z], [0, 0, 0], 6); f.marke = I.lampe; f.kugel(0.022, '#ffd890', [x, h + hh + 0.23, z], [1, 1.9, 1], [0, 0, 0], 7); } f.marke = G; }
  if (gross) { f.rein(drehen([[0.001, -0.3], [0.08, -0.22], [0.14, -0.06], [0.06, 0.1], [0.1, 0.4], [0.05, 0.62], [0.16, 0.8], [0.03, 0.92], [0.001, 0.94]], 14), GOLD, [0, h, 0]); for (let i = 0; i < 8; i++) { const a = i * 0.7854; f.haut([[Math.cos(a) * 0.1, h + 0.9, Math.sin(a) * 0.1], [Math.cos(a) * r * 0.62, h + 0.5, Math.sin(a) * r * 0.62], [Math.cos(a) * r, h + 0.03, Math.sin(a) * r]], [[0.007, 0.007, 0.007], [0.007, 0.007, 0.007], [0.007, 0.007, 0.007]], GOLD, 4); } } b.form(f);
}
/** Vorhang links und rechts, oben zusammen, unten gerafft. */
function gardine(b: Bau, br: number, h: number, c: string) { const f = new Form(); f.marke = I.stoff; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x0 = s * (br / 2 + 0.1 - i * br * 0.115); const x1 = s * (br / 2 + 0.16 - i * 0.045); f.haut([[x0, h + 0.22, 0.09], [x0 * 0.6 + x1 * 0.4 + s * 0.02, h * 0.62, 0.11 + (i & 1) * 0.02], [x1, h * 0.12, 0.1], [x1 + s * 0.04 * (2 - i) * 0.5, -0.5, 0.1]], [[0.09, 0.03, 0.025], [0.075, 0.035, 0.03], [0.035, 0.035, 0.03], [0.055, 0.035, 0.03]], c, 7); } f.marke = I.holz; f.rolle(0.018, 0.018, br + 0.6, '#c8b890', [0, h + 0.24, 0.1], [0, 0, O], 7); b.form(f); }

function zimmerBauen(b: Bau, q: Zimmer, nr: number, k: Kleid, licht: Lichtquelle[], leer: readonly Kiste[]) {
  const [X, Z] = mitteVon(q.raum); const raum = 10 + nr; b.raum = raum;
  const r: Kiste = { x0: q.x0 - X + HALB, x1: q.x1 - X - HALB, z0: q.z0 - Z + HALB, z1: q.z1 - Z - HALB, y0: q.y, y1: q.y + q.h }; const y1 = r.y1; const [mx, mz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
  const fest1 = k.gewaende ?? I.matt; const [bx, bz] = [r.x1 - r.x0, r.z1 - r.z0]; const raumgroesse = Math.max(1, (bx * bz) / 60);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const quer = nx === 0; const fest = quer ? (nz > 0 ? r.z0 : r.z1) : nx > 0 ? r.x0 : r.x1; const [u0, u1] = quer ? [r.x0, r.x1] : [r.z0, r.z1]; const imBlick = (y: number) => y > q.y - 0.3 && y < y1;
    const tueren = TUEREN.filter((t) => t.quer === quer && raumBei(t.x, t.z) === q.raum && imBlick(t.y) && Math.abs((quer ? t.z - Z : t.x - X) - fest) < 0.3).map((t) => ({ u: quer ? t.x - X : t.z - Z, t })).filter((t) => t.u > u0 && t.u < u1);
    const fen = FENSTER.filter((f) => raumBei(f.x, f.z) === q.raum && imBlick(f.y0) && (quer ? f.nz === -nz && Math.abs(f.z - Z - fest) < 0.3 && f.x - X > u0 && f.x - X < u1 : f.nx === -nx && Math.abs(f.x - X - fest) < 0.3 && f.z - Z > u0 && f.z - Z < u1));
    b.wand((u) => (quer ? [u, fest] : [fest, u]), [nx, 0, nz], u0, u1, q.y, y1, [...tueren.map(({ u, t }) => ({ u0: u - t.b / 2, u1: u + t.b / 2, v0: t.y, v1: t.y + t.h })), ...fen.map((f) => { const u = quer ? f.x - X : f.z - Z; return { u0: u - f.b / 2, u1: u + f.b / 2, v0: f.y0, v1: f.y1 }; })], k.wand, k.muster);
    for (const f of fen) {
      const [x, z] = quer ? [f.x - X, fest] : [fest, f.z - Z]; const h = f.y1 - f.y0;
      anWand(b, x, f.y0, z, nx, nz, () => { fenster(b, f.b, h, k.aus ?? 'platz', k.leiste, 0.34, h > 3 ? 4 : 3, 2); if (k.gardine) gardine(b, f.b, h, k.gardine); });
      // Die Schalllöcher ganz oben im Turm teilen sich eine Lichtquelle.
      if (f.y0 < 25) licht.push({ x: X + x + nx * 0.05, y: (f.y0 + f.y1) / 2, z: Z + z + nz * 0.05, nx, ny: -0.1, nz, raum, tag: f.b * h * 0.97 * (k.hell ?? 1) * Math.min(3, Math.sqrt(raumgroesse)), nacht: 0 });
    }
    for (const { u, t } of tueren) anWand(b, quer ? u : fest, t.y, quer ? fest : u, nx, nz, () => {
      const l = k.leiste; const breit = t.b > 3 ? 0.12 : 0.2;
      for (const s of [-1, 1]) { b.kasten(s * (t.b / 2 + breit * 0.4), t.h / 2 + 0.05, 0.02, breit, t.h + 0.1, 0.09, l, fest1); b.kasten(s * (t.b / 2 + breit * 0.85), t.h / 2 + 0.08, 0.03, 0.04, t.h + 0.2, 0.12, ton(l, 1.15), fest1); b.viereck([[s * t.b * 0.5, 0, 0], [s * t.b * 0.5, t.h, 0], [s * t.b * 0.5, t.h, -HALB], [s * t.b * 0.5, 0, -HALB]], [-s, 0, 0], l, fest1, [[0, 0, 1], [0, t.h, 1], [HALB, t.h, 1], [HALB, 0, 1]]); }
      b.kasten(0, t.h + 0.08, 0.02, t.b + breit * 1.8, 0.2, 0.09, l, fest1); b.kasten(0, t.h + 0.2, 0.04, t.b + breit * 2.5, 0.06, 0.16, ton(l, 1.15), fest1); b.flaeche(-t.b / 2, -HALB, t.b / 2, 0, t.h, false, l, fest1); b.flaeche(-t.b / 2, -HALB, t.b / 2, 0, 0.003, true, ton(k.boden, 0.7), I.holz);
      // Im Schloss über jeder Tür ein weißes Relief
      if (q.raum === 'schloss' && q.id !== 'treppe' && t.h > 3) { b.kasten(0, t.h + 0.66, 0.02, t.b + 0.3, 0.84, 0.06, '#f4f0e6', I.stuck); for (let i = 0; i < 3; i++) b.an((i - 1) * (t.b + 0.1) * 0.32, t.h + 0.66, 0.05, 0, () => schild(b, 'relief', (t.b + 0.1) * 0.32, 0.7, 0.004)); b.kasten(0, t.h + 1.12, 0.06, t.b + 0.7, 0.1, 0.2, '#f4f0e6', I.stuck); }
    });
    if (k.muster !== I.quader && k.muster !== I.marmorsockel && k.muster !== I.ziegel) { let ab = u0; for (const e of [...tueren.filter(({ t }) => t.y < q.y + 0.5).map(({ u, t }) => [u - t.b / 2 - 0.19, u + t.b / 2 + 0.19] as const).sort((c, d) => c[0] - d[0]), [u1, u1] as const]) { const [m, l] = [(ab + e[0]) / 2, e[0] - ab]; if (l > 0.02) anWand(b, quer ? m : fest, q.y, quer ? fest : m, nx, nz, () => b.kasten(0, 0.09, 0.012, l, 0.18, 0.03, ton(k.leiste, 0.9), I.matt)); ab = e[1]; } }
    if (!['offen', 'balken', 'gewoelbe'].includes(k.art ?? '') && !(k.art === 'tonne') && q.raum !== 'jakob') { const g = k.art === 'kassetten' || k.art === 'oberlicht' ? 1.5 : 1; const w: Wegpunkt[] = [u0, u1].map((u) => ({ x: quer ? u : fest, z: quer ? fest : u, nx: -nx, nz: -nz })); const c = k.art === 'kassetten' && q.raum === 'rathaus' ? k.decke : k.decke; gesims(b, w, [[0, y1 - 0.26 * g, c, I.stuck], [0.05, y1 - 0.24 * g, c, I.stuck], [0.05, y1 - 0.17 * g, c, I.stuck], [0.15 * g, y1 - 0.08 * g, c, I.stuck], [0.26 * g, y1, c, I.stuck]], false); }
  }
  const loch = (y: number) => leer.filter((l) => l.y0 < y + 0.02 && l.y1 > y - 0.02);
  // --- Boden
  platte(b, r, q.y, true, loch(q.y), k.boden, k.bodenart, 0, r.z0);
  // --- Decke
  const oben = loch(y1); const art = k.art ?? 'platt';
  if (art !== 'offen' && art !== 'gewoelbe' && art !== 'oberlicht') platte(b, r, y1, false, oben, k.decke, art === 'balken' && q.id === 'turm' ? I.hell : I.stuck, mx, mz);
  if (art === 'rahmen' || (art === 'platt' && q.raum === 'garten')) for (const d of [0.62, 0.74]) for (const s of [-1, 1]) if (!oben.length) { b.kasten(mx, y1 - 0.02, s > 0 ? r.z1 - d : r.z0 + d, bx - d * 2, 0.04, 0.05, ton(k.decke, 0.82), I.stuck); b.kasten(s > 0 ? r.x1 - d : r.x0 + d, y1 - 0.02, mz, 0.05, 0.04, bz - d * 2, ton(k.decke, 0.82), I.stuck); }
  if (art === 'tonne') tonne(b, r, y1, k, Math.min(1.15, Math.min(bx, bz) * 0.17));
  if (art === 'kassetten') kassetten(b, r, y1, k, q.raum === 'schloss', q.id === 'fest' ? 2.1 : 1.3);
  if (art === 'balken' && !oben.length) { const n = Math.max(2, Math.round((bx > bz ? bx : bz) / 1.7)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (bx > bz) b.kasten(r.x0 + bx * t, y1 - 0.13, mz, 0.22, 0.26, bz, '#6a4a2e', I.holz); else b.kasten(mx, y1 - 0.13, r.z0 + bz * t, bx, 0.26, 0.22, '#6a4a2e', I.holz); } }
  // --- Licht am Abend
  const lh = k.leuchte ?? 'krone'; const hoch = q.h > 8;
  if (lh !== 'keine') { const lang = lh === 'gross' ? (hoch ? 4.6 : 1.9) : 1.1; const viele = q.id === 'fest' ? [-7.4, 0, 7.4] : q.id === 'spiegel' ? [-8, 0, 8] : q.id === 'rat' ? [-5, 5] : lh === 'kugel' && bx * bz > 110 ? [-4.5, 4.5] : [0]; for (const s of viele) { const [x, z] = bx > bz ? [mx + s, mz] : [mx, mz + s]; b.an(x, 0, z, 0, () => kronleuchter(b, lh, y1, lang)); licht.push({ x: X + x, y: y1 - lang - 0.1, z: Z + z, nx: 0, ny: -1, nz: 0, raum, tag: lh === 'kugel' ? 5 : -1, nacht: (lh === 'gross' ? 13 : 9) * Math.min(2.4, Math.sqrt(raumgroesse)) }); if (lh === 'kugel') licht.push({ x: X + x, y: y1 - lang, z: Z + z, nx: 0, ny: -1, nz: 0, raum, tag: -1, nacht: 9 }); } }
}
/** Seitenflächen der Durchbrüche in den Decken. */
function lochwand(b: Bau, l: Kiste, f: string) { for (const s of [-1, 1]) { b.wand((u) => [u, s > 0 ? l.z1 : l.z0], [0, 0, -s], l.x0, l.x1, l.y0, l.y1, [], f, I.stuck); b.wand((u) => [s > 0 ? l.x1 : l.x0, u], [-s, 0, 0], l.z0, l.z1, l.y0, l.y1, [], f, I.stuck); } }
/** Die Haustür von innen. */
function haustuer(b: Bau, raum: RaumId, glas: boolean) {
  const [X, Z] = mitteVon(raum); const t = tuer(raum).innen; const [dx, dz] = [-Math.cos(t.blick), -Math.sin(t.blick)]; const q = zimmerIn(raum).find((r) => t.x > r.x0 && t.x < r.x1 && t.z > r.z0 && t.z < r.z1 && t.y < r.y + r.h)!; const x = Math.abs(dx) > 0.5 ? (dx > 0 ? q.x1 - HALB : q.x0 + HALB) : t.x; const z = Math.abs(dz) > 0.5 ? (dz > 0 ? q.z1 - HALB : q.z0 + HALB) : t.z; b.raum = nrIn(raum, t.x, t.y, t.z);
  anWand(b, x - X, t.y, z - Z, Math.round(-dx), Math.round(-dz), () => {
    if (glas && raum === 'jakob') { b.kasten(0, 1.45, 0.02, 2.5, 2.9, 0.04, '#dff0ff', I.himmel); for (const i of [-1.25, -0.03, 0.03, 1.25]) b.kasten(i, 1.45, 0.07, 0.08, 2.9, 0.1, '#f2b430', I.holzlack); for (const y of [0.06, 2.2, 2.92]) b.kasten(0, y, 0.07, 2.6, 0.1, 0.1, '#f2b430', I.holzlack); for (const i of [-0.2, 0.2]) b.kasten(i, 1.15, 0.16, 0.04, 0.6, 0.05, '#d8dee2', I.metall); return; }
    if (glas) { b.kasten(0, 1.7, 0.02, 7, 3.4, 0.04, '#dff0ff', I.himmel); for (let i = -3; i <= 3; i++) b.kasten(i * 1.16, 1.7, 0.07, 0.09, 3.4, 0.1, '#8a949c', I.metall); for (const y of [0.05, 2.5, 3.42]) b.kasten(0, y, 0.07, 7.1, 0.1, 0.1, '#8a949c', I.metall); b.an(0, 3.85, 0.1, 0, () => b.kasten(0, 0, 0, 3, 0.4, 0.06, '#3ad070', I.leuchtband)); return; }
    const c = raum === 'schloss' ? '#e9e2d0' : raum === 'garten' ? '#7c8a80' : '#5c4028'; const m = raum === 'schloss' || raum === 'garten' ? I.matt : I.holz; const [br, h] = raum === 'schloss' ? [2.8, 3.9] : raum === 'garten' ? [1.3, 2.4] : [1.9, 2.9];
    b.kasten(0, h / 2, 0.05, br, h, 0.1, c, m); for (const s of [-1, 1]) { for (const [y, hh] of [[h * 0.26, h * 0.38], [h * 0.72, h * 0.42]] as const) { b.kasten(s * br * 0.245, y, 0.11, br * 0.38, hh, 0.04, ton(c, 1.1), m); b.kasten(s * br * 0.245, y, 0.13, br * 0.28, hh - br * 0.1, 0.03, ton(c, 0.92), m); } b.kasten(s * (br / 2 + 0.12), h / 2 + 0.05, 0.06, 0.24, h + 0.1, 0.16, ton(c, 0.8), m); } b.kasten(0, h + 0.12, 0.06, br + 0.5, 0.24, 0.18, ton(c, 0.8), m); b.kasten(0.1, h * 0.46, 0.16, 0.05, 0.16, 0.06, GOLD, G); b.kasten(0, h / 2, 0.12, 0.025, h, 0.03, ton(c, 0.6), m);
  });
}
const EINBAU: Readonly<Record<string, readonly [oben: string, obenArt: number, seite: string, seiteArt: number]>> = {
  stein: ['#d8d0c0', I.platten, '#efe9dc', I.stuck], stufe: ['#d8d0c0', I.platten, '#efe9dc', I.quader], gebaelk: ['#f2eee4', I.stuck, '#f2eee4', I.stuck], galerie: ['#a8713e', I.parkett, '#f4ecd8', I.stuck], bohlen: ['#86643f', I.hell, '#6a4a2e', I.holz], balken: ['#6e4c2e', I.holz, '#6a4a2e', I.holz], ebene: ['#d2cdc2', I.granit, '#f2f4f5', I.stuck], steg: ['#c2c8cc', I.granit, '#f2f4f5', I.stuck], kinostufe: ['#54222e', I.stoff, '#7a2c3c', I.stoff], podest: ['#8a6746', I.hell, '#e2dccb', I.matt], rang: ['#6e2028', I.stoff, '#f4ead4', I.stuck], beton: ['#aeb1b0', I.granit, '#e6e9e7', I.stuck], fels: ['#7a746c', I.granit, '#6a645e', I.granit],
  ...Object.fromEntries(['#e84a3e', '#f2b430', '#3a84d8', '#58b04a', '#b45ac0', '#f08a30'].map((c, i) => [`wuerfel${i}`, [c, I.plastik, c, I.plastik] as const])), ...Object.fromEntries(['#e84a3e', '#f2b430', '#3a84d8', '#58b04a'].map((c, i) => [`schaum${i}`, [c, I.plastik, ton(c, 0.85), I.plastik] as const])),
};
function einbauten(b: Bau, raum: RaumId) {
  const [X, Z] = mitteVon(raum);
  for (const q of EINBAUTEN) {
    if (q.raum !== raum) continue; const [f, m, g, n] = EINBAU[q.stoff]!; const [x0, x1, z0, z1] = [q.x0 - X, q.x1 - X, q.z0 - Z, q.z1 - Z]; b.raum = nrIn(raum, (q.x0 + q.x1) / 2, q.y0, (q.z0 + q.z1) / 2);
    b.flaeche(x0, z0, x1, z1, q.y1 + 0.002, true, f, m); b.flaeche(x0, z0, x1, z1, q.y0, false, g, n); for (const s of [-1, 1]) { b.wand((u) => [u, s > 0 ? z1 : z0], [0, 0, s], x0, x1, q.y0, q.y1, [], g, n); b.wand((u) => [s > 0 ? x1 : x0, u], [s, 0, 0], z0, z1, q.y0, q.y1, [], g, n); }
    if (q.stoff.startsWith('wuerfel')) { const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2]; for (const s of [-1, 1]) { b.kasten(x + s * 0.8, (q.y1 + ATRIUM.dach) / 2, z, 0.02, ATRIUM.dach - q.y1, 0.02, '#c8ced2', I.metall); } for (const y of [q.y0 + 0.05, q.y1 - 0.05]) for (const s of [-1, 1]) { b.kasten(x, y, s > 0 ? z1 : z0, x1 - x0 + 0.05, 0.1, 0.05, '#ffffff', I.leuchtband); b.kasten(s > 0 ? x1 : x0, y, z, 0.05, 0.1, z1 - z0 + 0.05, '#ffffff', I.leuchtband); } }
    if (q.stoff === 'ebene') for (const s of [-1, 1]) { b.kasten((x0 + x1) / 2, q.y0 + 0.1, s > 0 ? z1 + 0.01 : z0 - 0.01, x1 - x0, 0.07, 0.03, '#ffe2a8', I.leuchtband); }
  }
}
type Seite = 'n' | 's' | 'w' | 'o';
/** An eine Wand hängen: Zimmer, Seite, Ort entlang der Wand, Höhe der Mitte über dem Boden. */
const wandstelle = (b: Bau, raum: RaumId, id: string, seite: Seite, u: number, y: number, bau: () => void) => { const [X, Z] = mitteVon(raum); const l = zimmerIn(raum); const i = l.findIndex((q) => q.id === id); const q = l[i]!; b.raum = 10 + i; const [x, z, nx, nz] = seite === 'n' ? [u, q.z0 - Z + HALB, 0, 1] : seite === 's' ? [u, q.z1 - Z - HALB, 0, -1] : seite === 'w' ? [q.x0 - X + HALB, u, 1, 0] : [q.x1 - X - HALB, u, -1, 0]; anWand(b, x, q.y + y, z, nx, nz, bau); };

// ---------------------------------------------------------------- Was jedes Haus besonders macht
function schloss(b: Bau, licht: Lichtquelle[]) {
  const E = SCHLOSS.stock; const h = (id: string, s: Seite, u: number, y: number, was: BildId, gr: number) => wandstelle(b, 'schloss', id, s, u, y, () => bild(b, was, gr, 'gold')); const g = (id: string, s: Seite, u: number, y: number, was: SchildId, gr: number) => wandstelle(b, 'schloss', id, s, u, y, () => schildRahmen(b, was, gr));
  // Treppenhaus: Oberlicht wie eine Sonne, ringsum Kassetten
  b.raum = 10; const y1 = 14.6; const n = 48; const R = 5.2; for (let i = 0; i < n; i++) { const [p, q] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832]; const e = (w: number, r: number, y: number): V => [Math.cos(w) * r, y, 12 + Math.sin(w) * r]; const eck = (w: number): V => { const [c, s] = [Math.cos(w), Math.sin(w)]; const k = Math.min(13.8 / Math.max(1e-3, Math.abs(c)), 11.8 / Math.max(1e-3, Math.abs(s))); return [c * k, y1, 12 + s * k]; }; const m: V = [0, 0, 1]; b.viereck([e(p, R, y1), e(q, R, y1), eck(q), eck(p)], [0, -1, 0], '#f2eee4', I.stuck, [[p, 0, 1], [q, 0, 1], [q, 5, 1], [p, 5, 1]]); b.viereck([e(p, R, y1), e(q, R, y1), e(q, R - 0.5, y1 + 0.9), e(p, R - 0.5, y1 + 0.9)], [-Math.cos(p), -0.6, -Math.sin(p)], '#f6e6b0', I.stuck, [m, m, m, m]); b.viereck([[0, y1 + 1.1, 12], e(p, R - 0.5, y1 + 0.9), e(q, R - 0.5, y1 + 0.9), [0, y1 + 1.1, 12]], [0, -1, 0], '#ffd774', I.leuchtband, [m, m, m, m]); }
  for (let i = 0; i < 24; i++) { const w = (i / 24) * 6.2832; b.an(0, y1 + 0.98, 12, w, () => { b.kasten(R * 0.46, 0, 0, R * 0.86, 0.08, 0.06, '#c8a050', I.gold); }); } { const f = new Form(); f.marke = G; for (const r of [0.8, 2.6, R - 0.45]) f.rein(new THREE.TorusGeometry(r, 0.06, 6, 60), GOLD, [0, y1 + 0.94, 12], [O, 0, 0]); f.marke = I.stuck; f.rein(new THREE.TorusGeometry(R + 0.14, 0.13, 8, 70), '#f2eee4', [0, y1, 12], [O, 0, 0]); b.form(f); }
  for (const sx of [-1, 1]) for (const z of [2.2, 5.4, 8.6, 15.4, 18.6, 21.8]) for (const x of [8.4, 11.6]) if (Math.hypot(sx * x, z - 12) > R + 1.6) { b.kasten(sx * x, y1 - 0.04, z, 2.5, 0.07, 2.5, '#e4dccb', I.stuck); b.kasten(sx * x, y1 - 0.09, z, 1.9, 0.07, 1.9, '#f6f2ea', I.stuck); }
  for (const [x, z, nx] of [[0, 12, 0], [-7, 12, 0.5], [7, 12, -0.5]] as const) licht.push({ x: 1200 + x, y: 14, z: 800 + z, nx, ny: -1, nz: 0, raum: 10, tag: 70, nacht: 0 }); licht.push({ x: 1200, y: 13, z: 812, nx: 0, ny: -1, nz: 0, raum: 10, tag: -1, nacht: 60 }); for (const x of [-9, 9]) licht.push({ x: 1200 + x, y: 0.4, z: 819, nx: 0, ny: 1, nz: 0, raum: 10, tag: 16, nacht: 0 }, { x: 1200 + x, y: 3.8, z: 818, nx: 0, ny: -1, nz: 0, raum: 10, tag: -1, nacht: 10 });
  // Nischen für die vier Götter, Relief über der Tür zum Entreezimmer
  for (const [x, z] of [[-13.8, 8], [-13.8, 16], [13.8, 8], [13.8, 16]] as const) anWand(b, x, E, z, x < 0 ? 1 : -1, 0, () => { b.kasten(0, 1.9, 0.01, 1.7, 3.8, 0.02, '#cfc4ae', I.stuck); for (const s of [-1, 1]) b.kasten(s * 0.95, 1.9, 0.06, 0.2, 3.8, 0.12, '#f2eee4', I.stuck); b.kasten(0, 3.9, 0.08, 2.2, 0.2, 0.18, '#f2eee4', I.stuck); });
  for (let i = -3; i <= 3; i++) b.an(i * 0.9, E + 4.7, 0.21, 0, () => schild(b, 'relief', 0.9, 1.1, 0.02)); b.kasten(0, E + 5.35, 0.3, 6.8, 0.16, 0.24, '#f2eee4', I.stuck); b.kasten(0, E + 4.05, 0.28, 6.8, 0.12, 0.2, '#f2eee4', I.stuck);
  // Roter Läufer auf der Treppe
  for (let i = 0; i < 15; i++) { const y = 2.5 + ((i + 1) * 2.5) / 15; const z = 10 - ((i + 0.5) * 6.4) / 15; b.kasten(0, y + 0.004, z, 2.6, 0.014, 6.4 / 15 + 0.02, '#8e2028', I.stoff); b.kasten(0, y - 0.08, z + 0.215, 2.6, 0.17, 0.012, '#7a1a22', I.stoff); } b.kasten(0, E + 0.006, 1.9, 2.6, 0.012, 3.3, '#8e2028', I.stoff); b.kasten(0, 2.507, 11.5, 2.6, 0.012, 2.8, '#8e2028', I.stoff);
  // Großer Saal: Gebälk unter der Galerie, Schrifttafeln zwischen den Fenstern
  const fest = 10 + 2; b.raum = fest; { const w: Wegpunkt[] = [[-9.6, -34.6, 0, -1], [9.6, -34.6, 0, -1]].map(([x, z, nx, nz]) => ({ x: x!, z: z!, nx: nx!, nz: nz! })); for (const [weg] of [[w], [[{ x: -9.6, z: -13.4, nx: 0, nz: 1 }, { x: 9.6, z: -13.4, nx: 0, nz: 1 }]], [[{ x: -9.6, z: -34.6, nx: -1, nz: 0 }, { x: -9.6, z: -13.4, nx: -1, nz: 0 }]], [[{ x: 9.6, z: -34.6, nx: 1, nz: 0 }, { x: 9.6, z: -13.4, nx: 1, nz: 0 }]]] as const) gesims(b, weg, [[0, 10.5, '#f4ecd8', I.stuck], [0.05, 10.54, GOLD, G], [0.06, 10.6, '#e4953c', I.stuck], [0.06, 10.92, GOLD, G], [0.13, 10.97, '#f4ecd8', I.stuck], [0.15, 11.1, '#f4ecd8', I.stuck], [0, 11.102, '#f4ecd8', I.stuck]], false); }
  for (const z of [-30.15, -26.05, -21.95, -17.85]) for (const y of [E + 2.9, SCHLOSS.galerie + 2.6]) wandstelle(b, 'schloss', 'fest', 'w', z, y - E, () => { b.kasten(0, 0, 0.02, 1.5, 1.5, 0.04, GOLD, G); schild(b, 'keil', 1.34, 1.34, 0.045); });
  for (const z of [-28.5, -24, -19.5]) wandstelle(b, 'schloss', 'fest', 'o', z, SCHLOSS.galerie + 2.6 - E, () => { b.kasten(0, 0, 0.02, 2.3, 2.1, 0.04, GOLD, G); schild(b, 'keil', 2.1, 1.9, 0.045); }); for (const z of [-28, -24, -20]) wandstelle(b, 'schloss', 'fest', 'o', z, 2.7, () => { b.kasten(0, 0, 0.02, 2.2, 3.3, 0.05, GOLD, G); b.kasten(0, 0, 0.05, 2, 3.1, 0.02, '#ffffff', I.spiegel); });
  for (const [x, z] of [[-6.3, -36.9], [6.3, -36.9], [-6.3, -11.1], [6.3, -11.1]] as const) anWand(b, x, E, z < -20 ? -37.8 : -10.2, 0, z < -20 ? 1 : -1, () => { b.kasten(0, 1.9, 0.01, 1.8, 3.8, 0.02, '#e4953c', I.stuck); for (const s of [-1, 1]) b.kasten(s * 1, 1.9, 0.05, 0.16, 3.8, 0.1, '#f4ecd8', I.stuck); b.kasten(0, 3.9, 0.07, 2.2, 0.18, 0.16, GOLD, G); });
  // Zusätzliches Licht in der Höhe, sonst versinkt die Decke
  for (const z of [-30, -18]) licht.push({ x: 1200, y: 10, z: 800 + z, nx: 0, ny: 1, nz: 0, raum: fest, tag: 40, nacht: 0 });
  // Spiegelgalerie: links zwischen den Türen hohe Spiegel, rechts die Fenster über der Ilm
  for (const z of [-35.3, -28.6, -24, -19.4, -12.6]) wandstelle(b, 'schloss', 'spiegel', 'w', z, 2.35, () => { b.kasten(0, 0, 0.02, 1.9, 3.5, 0.05, GOLD, G); b.kasten(0, 0, 0.05, 1.7, 3.3, 0.02, '#ffffff', I.spiegel); });
  h('entree', 'w', -1.8, 2.5, 'hochzeit', 1.3); h('entree', 'o', -1.8, 2.5, 'tempel', 1.2); g('dgoethe', 'n', 10, 2.7, 'reigen', 1.6); h('dgoethe', 'n', 13.4, 2.75, 'hochzeit', 1.6); h('dgoethe', 's', 9.4, 2.7, 'rom', 1.5); h('dgoethe', 's', 12.9, 3.4, 'putten', 0.8); g('dgoethe', 'o', -1.9, 2.8, 'arkadien', 1.2); g('dgoethe', 'w', -1.9, 2.8, 'reigen', 1.2);
  h('dschiller', 'n', 22.2, 2.9, 'rotmantel', 1.7); h('dschiller', 'n', 25.8, 2.9, 'herzog', 1.7); h('dschiller', 'w', -2, 2.9, 'greis', 1.5); g('dschiller', 'w', -8.2, 2.9, 'schweiz', 1.4); g('dwieland', 'n', -10, 2.95, 'arkadien', 1.9); h('dwieland', 's', -10, 2.8, 'see', 1.5); g('dwieland', 'o', -8, 2.8, 'reigen', 1.2);
  // Über Schillers Kamin seine Büste im goldenen Kranz: Der Kranz ist hier, die Büste kommt mit den Abgüssen.
  wandstelle(b, 'schloss', 'dschiller', 'o', -5, 2.75, () => { const f = new Form(); f.marke = G; f.rein(new THREE.TorusGeometry(0.72, 0.09, 8, 40), GOLD, [0, 0, 0.06], [0, 0, 0], [0.86, 1.1, 1]); for (let i = 0; i < 26; i++) { const w = (i / 26) * 6.2832; f.kugel(0.1, GOLD, [Math.cos(w) * 0.63, Math.sin(w) * 0.8, 0.12], [1.3, 0.5, 0.5], [0, 0, w + 1.2], 6); } b.form(f); b.kasten(0, 0, 0.01, 1.1, 1.4, 0.02, '#3a2c24', I.stuck); });
}
function rathaus(b: Bau, licht: Lichtquelle[], bewegt: Bewegt[]) {
  // Kreuzgratgewölbe der Halle: neun Joche auf vier Pfeilern
  b.raum = 10; const [y0, st] = [2.95, 1.62]; const n = 14; const H = (u: number, v: number) => y0 + st * Math.max(Math.sqrt(Math.max(0, 1 - u * u)), Math.sqrt(Math.max(0, 1 - v * v))); const treppe = (x: number, z: number) => x > -8.8 && x < -5.2 && z > -1.6 && z < 3.4;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const [cx, cz] = [i * 6, j * 6]; const [hx, hz] = [i ? 2.9 : 3, j ? 2.9 : 3]; const [ox, oz] = [cx - Math.sign(i) * 0.1, cz - Math.sign(j) * 0.1];
    for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) { const e = (a: number, c: number): V => { const [u, v] = [Math.sin((-1 + (2 * a) / n) * O), Math.sin((-1 + (2 * c) / n) * O)]; return [ox + u * hx, H(u * 0.999, v * 0.999), oz + v * hz]; }; const [a, c, d, g] = [e(p, q), e(p + 1, q), e(p + 1, q + 1), e(p, q + 1)]; if ([a, c, d, g].some((w) => treppe(w[0], w[2]))) continue; b.viereck([a, c, d, g], [0, -1, 0], '#ece4d0', I.stuck, [[a[0], a[2], 1], [c[0], c[2], 1], [d[0], d[2], 1], [g[0], g[2], 1]]); }
    if (i < 0 && j >= 0) continue;
    const f = new Form(); f.marke = I.stuck; for (const s of [-1, 1]) f.haut(Array.from({ length: 13 }, (_, k): V => { const u = Math.sin((-0.94 + k * 0.1567) * O); return [ox + u * hx, H(u, u) - 0.03, oz + s * u * hz]; }), Array.from({ length: 13 }, () => [0.07, 0.07, 0.07] as const), '#c9a586', 7); f.kugel(0.2, '#d0a83c', [ox, H(0, 0) - 0.06, oz], [1, 0.4, 1], [0, 0, 0], 14); b.form(f);
  }
  // Wände der Treppenöffnung, vom Gewölbe bis in den Flur
  lochwand(b, { x0: -8.8, x1: -5.2, z0: -1.6, z1: 3.4, y0: 3, y1: 5 }, '#ece4d0');
  const f = new Form(); f.marke = I.metall; for (const [x, z] of [[0, 0], [6, 0], [0, 6], [0, -6], [6, -6]] as const) { f.marke = I.metall; f.rolle(0.012, 0.012, 0.9, '#3a3430', [x, 4.1, z], [0, 0, 0], 6); f.rein(new THREE.TorusGeometry(0.24, 0.02, 5, 6), '#3a3430', [x, 3.66, z], [O, 0, 0]); f.marke = I.lampe; f.kugel(0.15, '#ffe8b0', [x, 3.52, z], [1, 1.2, 1], [0, 0, 0], 12); } b.form(f); for (const [x, z] of [[0, 0], [6, 4], [2, -6]] as const) licht.push({ x: 1200 + x, y: 3.5, z: 1200 + z, nx: 0, ny: -1, nz: 0, raum: 10, tag: 4, nacht: 0 }, { x: 1200 + x, y: 3.5, z: 1200 + z, nx: 0, ny: -1, nz: 0, raum: 10, tag: -1, nacht: 12 });
  const g = (id: string, s: Seite, u: number, y: number, was: SchildId, gr: number) => wandstelle(b, 'rathaus', id, s, u, y, () => schildRahmen(b, was, gr)); const h = (id: string, s: Seite, u: number, y: number, was: BildId, gr: number) => wandstelle(b, 'rathaus', id, s, u, y, () => bild(b, was, gr, 'gold'));
  g('halle', 's', 5.4, 2.1, 'wappen', 1.5); g('rat', 'o', -4.6, 4.6, 'wappen', 1.5); g('rat', 'n', -5, 5.4, 'wappen', 1.1); h('rat', 's', -9, 3.5, 'carlaugust', 2); h('rat', 's', 2.2, 3.5, 'amalia', 1.6); h('rat', 'o', -11.8, 3.6, 'herzog', 1.7); g('flur', 'n', 5.4, 3.2, 'wappen', 1.1); h('flur', 'n', -11.6, 3.2, 'platz', 1); g('balkon', 's', 12.8, 3, 'romweit', 0.8); h('balkon', 'w', -4.2, 3, 'see', 0.9);
  // Balkon: die offene Tür im Osten, davor das Geländer
  b.raum = 14; anWand(b, 14.8, 5, -8.5, -1, 0, () => { for (let i = 0; i <= 8; i++) b.kasten(-0.8 + i * 0.2, 0.52, -0.2, 0.03, 1, 0.03, '#2a2c30', I.metall); b.kasten(0, 1.03, -0.2, 1.7, 0.05, 0.05, '#2a2c30', I.metall); });
  // Turm: das Zifferblatt von hinten, das Uhrwerk läuft, das Pendel schwingt
  const turm = 10 + 5; b.raum = turm; const uy = TURM.ebenen[3] + 1.8; b.an(0.95, uy, 18.78, Math.PI, () => { schild(b, 'uhr', 3, 3, 0.02, 1.2); const k = new Form(); k.marke = I.metall; k.rein(new THREE.TorusGeometry(1.55, 0.09, 8, 40), '#3a3430', [0, 0, 0.05]); k.rolle(0.12, 0.12, 0.3, '#8a6a3a', [0, 0, 0.15], [O, 0, 0], 14); for (const [w, l] of [[-0.6, 0.9], [2.1, 1.25]] as const) k.rein(new THREE.BoxGeometry(0.09, l, 0.03), '#20242c', [Math.sin(w) * l * 0.5, Math.cos(w) * l * 0.5, 0.08], [0, 0, -w]); b.form(k); });
  licht.push({ x: 1200, y: 33, z: 1214, nx: 0, ny: -1, nz: 0, raum: turm, tag: 60, nacht: 0 }, { x: 1200.9, y: uy, z: 1218.5, nx: 0, ny: 0, nz: -1, raum: turm, tag: 14, nacht: 0 }); for (const y of [TURM.unten + 3, TURM.ebenen[1] + 2.6, TURM.ebenen[3] + 3.2]) licht.push({ x: 1200, y, z: 1217.6, nx: 0, ny: -0.6, nz: -0.6, raum: turm, tag: 5, nacht: 0 }, { x: 1200, y, z: 1217.6, nx: 0, ny: -0.6, nz: -0.6, raum: turm, tag: -1, nacht: 15 });
  for (const y of [TURM.unten + 3, TURM.ebenen[1] + 2.6, TURM.ebenen[3] + 3.2]) b.an(0, y, 18.75, Math.PI, () => { const k = new Form(); k.marke = I.metall; k.kasten(0, 0.2, 0.1, 0.16, 0.05, 0.2, '#3a3430'); k.marke = I.lampe; k.kugel(0.13, '#ffe0a0', [0, 0.02, 0.2], [1, 1.2, 1], [0, 0, 0], 12); b.form(k); });
  const rad = (r: number, z: number, c: string) => { const q = new Form(); q.marke = I.metall; q.rein(new THREE.TorusGeometry(r * 0.86, r * 0.07, 6, 40), c); for (let i = 0; i < z; i++) { const w = (i / z) * 6.2832; q.rein(new THREE.BoxGeometry(r * 0.13, r * 0.1, r * 0.13), c, [Math.cos(w) * r * 0.95, Math.sin(w) * r * 0.95, 0], [0, 0, w]); } for (let i = 0; i < 5; i++) { const w = i * 1.2566; q.rein(new THREE.BoxGeometry(r * 0.82, r * 0.08, r * 0.08), c, [Math.cos(w) * r * 0.43, Math.sin(w) * r * 0.43, 0], [0, 0, w]); } q.rolle(r * 0.16, r * 0.16, r * 0.24, '#5a4a30', [0, 0, 0], [O, 0, 0], 14); const k = new Bau(); k.raum = turm; k.form(q); return k.fertig(); };
  const u = TURM.ebenen[3]; bewegt.push({ netz: rad(0.62, 30, '#c0953f'), art: 'rad', x: 0.2, y: u + 1.2, z: 13.3, w: 0, tempo: 0.5 }, { netz: rad(0.31, 15, '#a87c34'), art: 'rad', x: 1.12, y: u + 1.24, z: 13.3, w: 0, tempo: -1 }, { netz: rad(0.46, 22, '#b88a3a'), art: 'rad', x: 0.95, y: u + 1.98, z: 13.7, w: 0, tempo: 0.7 }, { netz: rad(0.24, 12, '#c8a050'), art: 'rad', x: 0.34, y: u + 2, z: 13.7, w: 0, tempo: -1.35 });
  { const q = new Form(); q.marke = I.holz; q.kasten(0, -2.6, 0, 0.07, 5.2, 0.04, '#6a4a2e'); q.marke = I.metall; q.rolle(0.42, 0.42, 0.12, '#c8a040', [0, -5.2, 0], [O, 0, 0], 30); const k = new Bau(); k.raum = turm; k.form(q); bewegt.push({ netz: k.fertig(), art: 'pendel', x: 0.6, y: u - 0.3, z: 12.4, w: 0, tempo: 1 }); }
}
function atrium(b: Bau, licht: Lichtquelle[], glas: Bau) {
  const D = ATRIUM.dach; b.raum = 10;
  // Glasdach: Himmel, davor weißes Tragwerk
  b.flaeche(-29.8, -11.8, 29.8, 11.8, D + 0.9, false, '#ffffff', I.himmel); for (const s of [-1, 1]) { b.wand((u) => [u, s * 11.8], [0, 0, -s], -29.8, 29.8, D, D + 0.9, [], '#eef0f2', I.stuck); b.wand((u) => [s * 29.8, u], [-s, 0, 0], -11.8, 11.8, D, D + 0.9, [], '#eef0f2', I.stuck); }
  for (let x = -27; x <= 27; x += 6) { b.kasten(x, D + 0.2, 0, 0.22, 0.42, 23.6, '#f4f6f7', I.metall); b.kasten(x, D - 1.1, 0, 0.12, 0.14, 23.6, '#f4f6f7', I.metall); const f = new Form(); f.marke = I.metall; for (let z = -11; z < 11; z += 2.2) { const w = Math.atan2(1.2, 1.1); for (const s of [0, 1]) f.rein(new THREE.BoxGeometry(0.06, 0.06, 1.63), '#eef1f3', [x, D - 0.47, z + 0.55 + s * 1.1], [s ? w : -w, 0, 0]); } b.form(f); } for (let z = -9.6; z <= 9.7; z += 2.4) b.kasten(0, D + 0.5, z, 59.6, 0.1, 0.09, '#f4f6f7', I.metall); for (let x = -28; x <= 28; x += 2) b.kasten(x, D + 0.6, 0, 0.05, 0.08, 23.6, '#f4f6f7', I.metall);
  for (const x of [-20, -7, 7, 20]) licht.push({ x: 1200 + x, y: D, z: 1600, nx: 0, ny: -1, nz: 0, raum: 10, tag: 95, nacht: 0 }); for (const y of [4.7, 10.1, 15.6]) for (const x of [-20, 0, 20]) for (const z of y > 12 ? [0] : [-9.8, 9.8]) licht.push({ x: 1200 + x, y, z: 1600 + z, nx: 0, ny: -1, nz: 0, raum: 10, tag: 6, nacht: 0 }); for (const y of [4.7, 10.1, 16]) for (const x of [-18, 0, 18]) licht.push({ x: 1200 + x, y, z: 1600, nx: 0, ny: -1, nz: 0, raum: 10, tag: -1, nacht: y > 12 ? 60 : 32 });
  // Läden an den Längsseiten, wo keine echte Tür ist
  let nr = 6; const zu = (e: number, s: number, x: number) => TUEREN.some((t) => raumBei(t.x, t.z) === 'atrium' && Math.abs(t.y - ATRIUM.ebenen[e]!) < 1 && Math.sign(t.z - 1600) === s && Math.abs(t.x - 1200 - x) < t.b / 2 + 3.2);
  for (let e = 0; e < 3; e++) for (const s of [-1, 1]) for (let x = -25.5; x <= 26; x += 5.7) if (!zu(e, s, x)) { nr++; anWand(b, x, ATRIUM.ebenen[e]!, s * 11.8, 0, -s, () => laden(b, nr <= 15 ? nr : 6 + (nr % 10), 5.1, 3.9)); }
  for (const [x, e, s, i] of [[-21, 0, -1, 1], [16.5, 0, 1, 2], [17.5, 1, -1, 3], [-18.5, 2, 1, 4], [-19, 1, 1, 0]] as const) anWand(b, x, ATRIUM.ebenen[e] + 4, s * 11.8, 0, -s, () => { b.kasten(0, 0, 0.08, 5.6, 1.05, 0.14, '#23272e', I.plastik); schild(b, `laden${i}`, 4.4, 1.01, 0.17, 1.25); });
  // Glas in die Geländer
  for (const m of MOEBEL) if (m.stueck === 'glasgelaender') glas.an(m.x - 1200, m.y0, m.z - 1600, vorn(m.w), () => glas.kasten(0, 0.52, 0, m.b, 0.84, 0.02, '#a8d8e8', 0));
  // Girlanden aus Wimpeln quer durch den Hof
  { const f = new Form(); f.marke = I.stoff; for (const [z0, z1, x, y] of [[-7.6, 7.6, -17, 10.4], [-7.6, 7.6, 16.4, 10.4], [-7.6, 7.6, -4.5, 5], [-7.6, 7.6, 5.4, 15.5]] as const) for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 18; const yy = y - Math.sin(t * Math.PI) * 1.1; f.rein(new THREE.ConeGeometry(0.26, 0.5, 3), ['#e8483a', '#f2b430', '#3a84d8', '#58b04a', '#f07ab0'][i % 5]!, [x, yy, z0 + (z1 - z0) * t], [Math.PI, 0, 0], [0.08, 1, 1]); } b.form(f); }
}
function kino(b: Bau, licht: Lichtquelle[]) {
  // Die Leinwand hängt über dem Eingang, die Reihen steigen nach hinten an.
  const y = ATRIUM.ebenen[2]; wandstelle(b, 'atrium', 'kino', 'n', -18.5, 5.35, () => { b.kasten(0, 0, 0.03, 6.8, 3.6, 0.06, '#0c0a0c', I.stoff); schild(b, 'film', 6.2, 3.3, 0.08, 1.7); const f = new Form(); f.marke = I.stoff; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) f.haut([[s * (3.6 + i * 0.24), 1.9, 0.14], [s * (3.6 + i * 0.24), -5.2, 0.16]], [[0.14, 0.09, 0.05], [0.14, 0.1, 0.05]], '#8e1a24', 9); b.form(f); });
  licht.push({ x: 1181.5, y: y + 5.3, z: 1612.6, nx: 0, ny: -0.2, nz: 1, raum: 14, tag: 9, nacht: 0 }, { x: 1181.5, y: y + 5.3, z: 1612.6, nx: 0, ny: -0.2, nz: 1, raum: 14, tag: -1, nacht: 9 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.kasten(-18.5 + s * 9.2, y + 0.35 * (i + 1) - 0.2, 19.4 + i * 2, 0.05, 0.05, 1.6, '#ffb040', I.leuchtband);
  b.raum = 12; for (const s of [15, 18, 21]) b.kasten(18.4, 4.3, s, 16, 0.06, 0.1, ['#ff4a9a', '#4ad0ff', '#a0ff5a'][(s - 15) / 3]!, I.leuchtband); wandstelle(b, 'atrium', 'bowling', 'o', 18.5, 2.6, () => schild(b, 'laden2', 5.2, 1.2, 0.03, 1.4));
  for (const s of [0, 1, 2]) for (const u of [-20.5, -16.5]) wandstelle(b, 'atrium', 'kino', u < -18 ? 'w' : 'o', 16 + s * 4, 2.6, () => schildRahmen(b, `plakat${s}` as SchildId, 1.3, false));
}
function garten3(b: Bau) {
  const s = (id: string, w: Seite, u: number, y: number, was: SchildId, gr: number, gold = false) => wandstelle(b, 'garten', id, w, u, y, () => schildRahmen(b, was, gr, gold)); const h = (id: string, w: Seite, u: number, y: number, was: BildId, gr: number, r: 'gold' | 'schwarz' = 'schwarz') => wandstelle(b, 'garten', id, w, u, y, () => bild(b, was, gr, r));
  s('erdsaal', 'o', -5.7, 2, 'romweit', 0.7); s('erdsaal', 's', 6.6, 1.95, 'romweit', 1.05); h('erdsaal', 'w', -6.6, 1.95, 'rom', 0.6); h('diele', 'n', 6.4, 1.9, 'tempel', 0.6); h('altan', 'n', -4.6, 2, 'see', 0.6, 'gold'); h('altan', 'w', 5.6, 1.95, 'garten', 0.6, 'gold'); h('schreib', 'o', -6.4, 1.95, 'tempel', 0.5); h('schreib', 's', -4.2, 1.95, 'see', 0.55, 'gold'); h('schreib', 's', -9.6, 1.95, 'blatt', 0.5); for (const [u, w] of [[-1.7, 'see'], [-0.6, 'tempel'], [0.2, 'rom']] as const) h('schlaf', 'o', u, 1.9, w, 0.42); h('schlaf', 's', 9.6, 1.95, 'blatt', 0.55); h('flurgh', 'n', 6.2, 1.9, 'rom', 0.6); h('flurgh', 'o', 3.2, 1.9, 'garten', 0.55);
  // Kamin im Altanzimmer
  wandstelle(b, 'garten', 'altan', 'w', 0.8, 0, () => { b.kasten(0, 0.62, 0.2, 1.7, 1.24, 0.4, '#5a5c58', I.stuck); b.kasten(0, 1.26, 0.22, 1.9, 0.08, 0.5, '#4a4c48', I.stuck); b.kasten(0, 0.5, 0.404, 1, 0.76, 0.01, '#141210', I.matt); b.kasten(0, 2.2, 0.03, 1.3, 1.4, 0.05, '#8a8e88', I.marmor); });
}
function schiller3(b: Bau) {
  const s = (id: string, w: Seite, u: number, y: number, was: SchildId, gr: number) => wandstelle(b, 'schiller', id, w, u, y, () => schildRahmen(b, was, gr, false)); const h = (id: string, w: Seite, u: number, y: number, was: BildId, gr: number, r: 'gold' | 'schwarz' = 'gold') => wandstelle(b, 'schiller', id, w, u, y, () => bild(b, was, gr, r));
  h('hallesch', 'o', -4.6, 2, 'platz', 0.7, 'schwarz'); h('essen', 's', 9.4, 2.1, 'amalia', 0.95); h('essen', 'w', -1.4, 2.1, 'see', 0.7); h('salon', 's', -3.4, 2.1, 'rotmantel', 0.95); h('salon', 'w', -1.4, 2.1, 'rom', 0.7); h('charlotte', 's', -8.3, 2.1, 'amalia', 0.8); h('charlotte', 'w', -0.9, 2.1, 'garten', 0.6); h('kinder', 'n', -4.4, 2, 'putten', 0.55, 'schwarz'); h('chschlaf', 'w', 3, 2, 'see', 0.5);
  h('empfang', 'o', -2.4, 2.1, 'rotmantel', 1); h('empfang', 's', 9.6, 2.1, 'rom', 0.7); h('gesell', 's', -1.6, 2.1, 'hochzeit', 0.8); h('gesell', 'o', -1.9, 2.1, 'tempel', 0.6); s('arbeitsch', 'w', -5.6, 2.1, 'schweiz', 0.95); s('arbeitsch', 'n', -10.1, 2.15, 'romweit', 0.42); h('arbeitsch', 'w', -0.5, 2.05, 'blatt', 0.6, 'schwarz'); s('arbeitsch', 's', -8.3, 2.1, 'schweiz', 0.7); h('arbeitsch', 'o', -1.4, 2.1, 'tempel', 0.5, 'schwarz'); h('ankleide', 'n', -4.6, 2, 'blatt', 0.5, 'schwarz'); h('treppensch', 'o', 6.4, 2.4, 'rom', 0.8); h('treppensch', 'w', 7.4, 6.8, 'see', 0.8);
}
function theater3(b: Bau, licht: Lichtquelle[]) {
  const [X, Z] = mitteVon('theater'); const B1 = THEATER.buehne;
  const s = (id: string, w: Seite, u: number, y: number, was: SchildId, gr: number) => wandstelle(b, 'theater', id, w, u, y, () => schildRahmen(b, was, gr, true)); const h = (id: string, w: Seite, u: number, y: number, was: BildId, gr: number) => wandstelle(b, 'theater', id, w, u, y, () => bild(b, was, gr, 'gold'));
  s('foyerth', 'w', 13.6, 2.6, 'faust', 1.7); s('foyerth', 'w', 15.6, 2.6, 'zauber', 1.7); s('foyerth', 'w', 17.6, 2.6, 'tell', 1.7); s('foyerth', 'n', 0, 2.5, 'zauber', 1.9); h('foyerth', 'o', 19, 2.5, 'amalia', 1.1); h('foyerth', 'o', 11.6, 2.5, 'rotmantel', 1.1); h('treppth', 'o', -4.4, THEATER.rang + 1.9, 'hochzeit', 1); s('hinterb', 'w', -23.6, 1.8, 'faust', 1.1); s('fundus', 's', -14, 1.8, 'tell', 0.9);
  // Roter Samt: der große Vorhang links und rechts gerafft, oben die Schabracke mit Fransen
  b.raum = 10 + 1; { const f = new Form(); f.marke = I.stoff; for (const u of [-1, 1]) for (let i = 0; i < 9; i++) { const x = u * (6.7 - i * 0.24); f.haut([[x, 8.3, -7.62], [x * 0.98 + u * 0.05, 5.4, -7.6], [u * (6.62 - i * 0.1), 3, -7.56], [u * (6.75 - i * 0.07), B1 + 0.05, -7.6]], [[0.14, 0.1, 0.09], [0.13, 0.1, 0.09], [0.07, 0.09, 0.07], [0.11, 0.1, 0.08]], i % 2 ? '#a01c28' : '#8e1822', 9); }
    for (let i = 0; i < 27; i++) { const x = -6.8 + (i * 13.6) / 26; f.haut([[x, 8.9, -7.58], [x, 8.2, -7.52], [x, 7.35 - Math.sin((i / 26) * Math.PI * 5) ** 2 * 0.4, -7.55]], [[0.28, 0.08, 0.08], [0.3, 0.13, 0.12], [0.24, 0.07, 0.06]], '#9c1c28', 9); } f.marke = G; for (let i = 0; i < 70; i++) { const x = -6.8 + (i * 13.6) / 69; f.kugel(0.05, GOLD, [x, 7.28 - Math.sin((i / 69) * Math.PI * 5) ** 2 * 0.4, -7.5], [0.8, 1.7, 0.8], [0, 0, 0], 6); } for (const u of [-1, 1]) f.rein(new THREE.TorusGeometry(0.42, 0.05, 6, 18), GOLD, [u * 6.35, 3, -7.55], [O, 0, 0], [1, 0.5, 1]); b.form(f); }
  // Goldener Rahmen um die Bühne
  for (const u of [-1, 1]) b.kasten(u * 7.15, 5, -7.7, 0.5, 9.6, 0.22, '#e0b860', G); b.kasten(0, 9.4, -7.7, 14.8, 0.7, 0.24, '#e0b860', G); b.an(0, 9.5, -7.55, 0, () => { b.kasten(0, 0, 0, 1.6, 1.3, 0.1, '#f4ead4', I.stuck); schild(b, 'wappen', 0.9, 1.05, 0.06); });
  // Brüstung des Rangs: goldene Leisten und kleine Lampen
  for (let i = 0; i < 9; i++) { b.kasten(-7.2 + i * 1.8, THEATER.rang - 0.25, 4.97, 1.4, 0.3, 0.04, GOLD, G); } for (const u of [-1, 1]) for (let i = 0; i < 6; i++) b.kasten(u * 7.97, THEATER.rang - 0.25, -5 + i * 1.8, 0.04, 0.3, 1.4, GOLD, G);
  { const f = new Form(); f.marke = I.lampe; for (let i = 0; i < 6; i++) for (const u of [-1, 1]) f.kugel(0.1, '#ffe0a0', [u * 7.86, THEATER.rang + 0.1, -5 + i * 1.8 + 0.9], [1, 1, 1], [0, 0, 0], 9); for (let i = 0; i < 8; i++) f.kugel(0.1, '#ffe0a0', [-6.3 + i * 1.8, THEATER.rang + 0.1, 4.86], [1, 1, 1], [0, 0, 0], 9); b.form(f); }
  // Bühnenbild, Rampenlichter, Scheinwerfer unter dem Steg, schwarze Seitenschals
  wandstelle(b, 'theater', 'buehne', 'n', 3.1, 3.4, () => schild(b, 'prospekt', 11, 4.4, 0.04)); b.raum = 10 + 2;
  { const f = new Form(); f.marke = I.metall; for (let i = 0; i < 11; i++) f.kasten(-6 + i * 1.2, B1 + 0.06, -8.5, 0.5, 0.12, 0.16, '#2a2c30'); for (let i = 0; i < 7; i++) { const x = -7.2 + i * 2.4; f.rolle(0.16, 0.2, 0.42, '#2a2c30', [x, THEATER.steg - 0.55, -13.6], [0.7, 0, 0], 14).kasten(x, THEATER.steg - 0.3, -13.6, 0.05, 0.3, 0.05, '#2a2c30'); } for (const u of [-1, 1]) for (const zz of [-14.1, -13.1]) f.rolle(0.02, 0.02, 6, '#5a5c60', [u * 6, THEATER.steg + 3, zz], [0, 0, 0], 6); for (const zz of [-14.12, -13.08]) f.rolle(0.03, 0.03, 17.4, '#8a8c90', [0, THEATER.steg + 0.95, zz], [0, 0, O], 7);
    f.marke = I.lampe; for (let i = 0; i < 11; i++) f.kugel(0.07, '#ffe8b0', [-6 + i * 1.2, B1 + 0.13, -8.6], [1.6, 0.8, 0.6], [0, 0, 0], 8); for (let i = 0; i < 7; i++) f.kugel(0.15, ['#ffd0a0', '#ffe8c0', '#a8d0ff'][i % 3]!, [-7.2 + i * 2.4, THEATER.steg - 0.72, -13.45], [1, 0.5, 1], [0.7, 0, 0], 10); f.marke = I.stoff; for (const u of [-1, 1]) for (const zz of [-9.4, -12.4]) for (let i = 0; i < 5; i++) f.haut([[u * (8.6 - i * 0.26), 8.4, zz], [u * (8.6 - i * 0.26), 4, zz + 0.04], [u * (8.6 - i * 0.26), B1 + 0.03, zz]], [[0.14, 0.08, 0.08], [0.14, 0.09, 0.08], [0.15, 0.08, 0.08]], '#1c1a22', 7); b.form(f); }
  const l = (x: number, y: number, zz: number, ny: number, nz: number, raum: number, tag: number, nacht: number) => { if (tag) licht.push({ x: X + x, y, z: Z + zz, nx: 0, ny, nz, raum: 10 + raum, tag, nacht: 0 }); if (nacht) licht.push({ x: X + x, y, z: Z + zz, nx: 0, ny, nz, raum: 10 + raum, tag: -1, nacht }); };
  for (const x of [-5, 5]) { l(x, THEATER.steg - 1, -12.4, -1, -0.3, 2, 46, 34); l(x, B1 + 0.5, -9, 0.4, -1, 2, 8, 6); l(x, 11, -14, -1, 0, 2, 14, 10); }
  for (const x of [-6, 6]) { l(x, 10.4, 0, -1, 0, 1, 34, 0); l(x, 1.5, 7.5, 1, 0, 1, 5, 5); } l(0, 7, -5, 0, 1, 1, 14, 9); l(0, 9.6, 8, -1, 0, 1, 14, 8); l(-8, 4.8, 15.5, -1, 0, 0, 12, 12); l(9, 4.8, 15.5, -1, 0, 0, 12, 12);
}
function jakob3(b: Bau, licht: Lichtquelle[]) {
  const [X, Z] = mitteVon('jakob'); const [, S6, S12] = JAKOB.stock; const zimmer = zimmerIn('jakob');
  const p = (id: string, w: Seite, u: number, y: number, was: SchildId, gr: number) => wandstelle(b, 'jakob', id, w, u, y, () => schildRahmen(b, was, gr, false));
  // Leuchtfelder an der Decke, in großen Zimmern zwei
  zimmer.forEach((q, i) => { if (q.id === 'treppelj') return; b.raum = 10 + i; const [bx, bz] = [q.x1 - q.x0, q.z1 - q.z0]; const [mx, mz] = [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2]; const viele = bx * bz > 110 || bx / bz > 4 ? [-0.25, 0.25] : [0]; for (const s of viele) { const [x, z] = bx > bz ? [mx + s * bx, mz] : [mx, mz + s * bz]; b.kasten(x - X, q.y + q.h - 0.05, z - Z, 1.9, 0.08, 0.7, '#e8ecee', I.metall); b.kasten(x - X, q.y + q.h - 0.095, z - Z, 1.8, 0.02, 0.6, '#fff6e2', I.leuchtband); licht.push({ x, y: q.y + q.h - 0.2, z, nx: 0, ny: -1, nz: 0, raum: 10 + i, tag: -1, nacht: 12 * Math.min(1.9, Math.sqrt((bx * bz) / viele.length / 50)) }); } });
  b.raum = 10; for (const y of [2.9, 7.3, 11.7]) { b.kasten(9, y, -10.72, 1.4, 0.1, 0.09, '#fff6e2', I.leuchtband); licht.push({ x: X + 9, y, z: Z - 10.4, nx: 0, ny: -0.4, nz: 1, raum: 10, tag: -1, nacht: 12 }); }
  // Aufzug: auf jedem Stockwerk eine Stahltür, daneben groß die Nummer
  for (const [id, st, c] of [['foyerlj', 'stockE', '#f2b430'], ['flur6', 'stock6', '#2f8f88'], ['flur12', 'stock12', '#e8703a']] as const) {
    wandstelle(b, 'jakob', id, 'o', JAKOB.aufzug.z, 0, () => {
      b.kasten(0, 1.9, 0.012, 3.1, 3.8, 0.02, c, I.stuck); b.kasten(0, 1.25, 0.04, 1.9, 2.5, 0.08, '#5a6068', I.metall); for (const s of [-1, 1]) { b.kasten(s * 0.39, 1.18, 0.085, 0.76, 2.32, 0.03, '#c4ccd0', I.metall); b.kasten(s * 0.39, 1.55, 0.104, 0.5, 0.9, 0.01, '#d8e0e4', I.spiegel); } b.kasten(0, 1.18, 0.104, 0.014, 2.32, 0.01, '#2a2e34', I.matt);
      b.kasten(0, 2.72, 0.06, 0.9, 0.3, 0.08, '#15181c', I.plastik); b.an(0, 2.72, 0.102, 0, () => schild(b, st, 0.32, 0.26, 0.002, 1.1)); b.kasten(1.2, 1.15, 0.05, 0.16, 0.34, 0.05, '#c4ccd0', I.metall); for (const s of [-1, 1]) b.kasten(1.2, 1.15 + s * 0.07, 0.08, 0.07, 0.07, 0.02, s > 0 ? '#ffb648' : '#fff6e2', I.leuchtband);
    });
    wandstelle(b, 'jakob', id, 'o', JAKOB.aufzug.z, 3.3, () => schild(b, st, 1, 0.83, 0.03));
  }
  // Dachausstieg im zwölften Stock
  wandstelle(b, 'jakob', 'flur12', 'o', JAKOB.dach.z, 0, () => { b.kasten(0, 1.15, 0.05, 1.3, 2.3, 0.1, '#5a6068', I.metall); b.kasten(0, 1.13, 0.1, 1.08, 2.14, 0.05, '#d8482e', I.holzlack); b.kasten(0, 1.05, 0.15, 0.96, 0.07, 0.06, '#d8dee2', I.metall); b.kasten(0, 1.72, 0.13, 0.5, 0.5, 0.012, '#dff0ff', I.himmel); b.an(0, 2.75, 0.02, 0, () => { b.kasten(0, 0, 0.02, 0.92, 0.7, 0.05, '#e8ecee', I.metall); schild(b, 'dach', 0.86, 0.64, 0.05, 0.8); }); });
  // Bilder, Zettel, Pläne
  p('foyerlj', 'w', 6, 1.8, 'brett', 1.3); p('wasch', 'w', 7.1, 1.9, 'waschplan', 0.9); p('foyerlj', 'n', 0, 3.15, 'laden13', 0.42); p('musiklj', 'w', 5.2, 2.1, 'band', 1.2); p('musiklj', 'o', 7.8, 2.2, 'band', 0.9); p('klub', 'o', -5.3, 2.2, 'plakat1', 1.2); p('klub', 'w', -3, 2.3, 'plakat0', 1); p('budelj', 'w', 6.3, 2.6, 'plakat2', 0.9); p('budelj', 'o', 7.6, 2.1, 'sterne', 0.9); p('flur6', 'n', 2, 1.9, 'brett', 0.9); p('flur6', 's', -4.4, 2, 'plakat0', 0.9);
  p('tim', 'o', 6.2, 2.1, 'stadt', 1.35); p('tim', 'n', -5, 2.5, 'sterne', 0.9); p('sternlj', 'n', -9.6, 2.1, 'sterne', 1.2); p('sternlj', 'o', 6.5, 2, 'sterne', 0.7); p('atelier', 'w', -4.6, 2.1, 'plan', 1.2); p('atelier', 'n', -9, 2.1, 'keil', 0.8); p('flur12', 'w', 6, 2, 'plakat2', 0.8);
  // Teppiche machen aus großen Zimmern bewohnte
  const nr = (id: string) => 10 + zimmer.findIndex((q) => q.id === id);
  const teppich = (id: string, x: number, z: number, br: number, t: number, farben: readonly string[], rund = false) => { b.raum = nr(id); const y = zimmer.find((q) => q.id === id)!.y; if (rund) { const f = new Form(); f.marke = I.stoff; farben.forEach((c, i) => f.rolle((br / 2) * (1 - i / farben.length), (br / 2) * (1 - i / farben.length), 0.012 + i * 0.003, c, [x, y + 0.008 + i * 0.0015, z], [0, 0, 0], 36)); b.form(f); return; } b.kasten(x, y + 0.009, z, br, 0.014, t, farben[0]!, I.stoff); const n = 7; for (let i = 0; i < n; i++) b.kasten(x - br / 2 + ((i + 0.5) * br) / n, y + 0.011, z, (br / n) * 0.62, 0.014, t - 0.3, farben[1 + (i % (farben.length - 1))]!, I.stoff); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) b.kasten(x + s * (br / 2 + 0.05), y + 0.008, z - t / 2 + ((i + 0.5) * t) / 16, 0.1, 0.008, 0.03, '#f4efe0', I.stoff); };
  teppich('tim', -1.4, 2.4, 3.6, 2.6, ['#1c4a7a', '#3a7fc0', '#f2b430', '#e8f0f4']); teppich('budelj', -9.8, 5.2, 3, 3, ['#e8703a', '#f8e0b0', '#2f86a8', '#f8e0b0'], true); teppich('klub', -11.7, -5.6, 3.4, 2.8, ['#7a2a3a', '#c2486a', '#f2b430']); teppich('sternlj', -11.2, 3.4, 3.4, 3.4, ['#ffe28a', '#26305e', '#5a6ab8', '#26305e', '#ffe28a'], true); teppich('musiklj', -2.9, 6.9, 3, 2.6, ['#2a2230', '#8a2a3a', '#c8a050']); teppich('foyerlj', 10.4, 4.4, 3.2, 3.2, ['#f2b430', '#f8f0d8', '#5a6068'], true); teppich('foyerlj', 4, 6.4, 2.8, 1.6, ['#3a3e44', '#4a4e54']);
  // Klubraum: Lichterkette und ein Ball aus Spiegeln b.raum = nr('klub');
  const kette = (x0: number, z0: number, x1: number, z1: number, y: number, bunt: boolean) => { const f = new Form(); const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.42); for (let i = 0; i <= n; i++) { const t = i / n; const yy = y - Math.sin(((t * 3) % 1) * Math.PI) * 0.28; const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; f.marke = I.leuchtband; f.kugel(0.05, bunt ? ['#ff6a5a', '#ffd24a', '#6af09a', '#7ac8ff', '#ff9ad0'][i % 5]! : '#ffe2a0', [x, yy - 0.05, z], [1, 1.3, 1], [0, 0, 0], 8); if (i < n) { const t2 = (i + 1) / n; const y2 = y - Math.sin(((t2 * 3) % 1) * Math.PI) * 0.28; f.marke = I.matt; f.haut([[x, yy, z], [x0 + (x1 - x0) * t2, y2, z0 + (z1 - z0) * t2]], [[0.008, 0.008, 0.008], [0.008, 0.008, 0.008]], '#2a2e34', 4); } } b.form(f); };
  kette(-14.6, -8.6, 4.6, -1.9, S6 + 3.7, true); { const f = new Form(); f.marke = I.metall; f.rolle(0.008, 0.008, 0.5, '#8a9298', [-5.6, S6 + 3.65, -5.6], [0, 0, 0], 5); f.marke = I.spiegel; f.rein(new THREE.IcosahedronGeometry(0.3, 2), '#e8f0f4', [-5.6, S6 + 3.15, -5.6]); b.form(f); }
  b.raum = nr('tim'); kette(-7.6, 7.6, 4.6, 7.6, S12 + 3.75, false);
  // Sternzimmer: Planeten an Fäden, Leuchtsterne an der Decke
  b.raum = nr('sternlj'); { const f = new Form(); const pl = [[-13.4, 0.6, 0.12, '#b8a890'], [-12.6, 2.2, 0.18, '#e8c080'], [-11.2, 3.4, 0.2, '#4a90d8'], [-9.8, 4.8, 0.15, '#d8603a'], [-12.9, 5, 0.42, '#d8a878'], [-10.2, 1.2, 0.34, '#e8d098'], [-9.3, 6.6, 0.26, '#8ad0d8']] as const; pl.forEach(([x, z, r, c], i) => { const y = S12 + 2.95 - (i % 3) * 0.16; f.marke = I.metall; f.rolle(0.004, 0.004, S12 + 3.9 - y, '#c8d0e0', [x, (S12 + 3.9 + y) / 2, z], [0, 0, 0], 4); f.marke = I.gips; f.kugel(r, c, [x, y, z], [1, 1, 1], [0, 0, 0], 22); if (i === 4) for (const yy of [-0.12, 0.05, 0.2]) f.rein(new THREE.TorusGeometry(Math.sqrt(r * r - yy * yy) + 0.003, 0.016, 5, 30), '#a86a44', [x, y + yy, z], [O, 0, 0]); if (i === 5) f.rein(new THREE.TorusGeometry(r * 1.55, 0.045, 3, 40), '#c8b080', [x, y, z], [O + 0.35, 0.2, 0], [1, 1, 0.2]); }); f.marke = I.leuchtband; for (let i = 0; i < 60; i++) f.kugel(0.03 + (i % 4) * 0.008, i % 5 ? '#e8ffd8' : '#fff0a0', [-14.6 + ((i * 41) % 63) * 0.1, S12 + 3.88, -1.1 + ((i * 29) % 88) * 0.1], [1, 0.3, 1], [0, 0, 0], 6); b.form(f); }
}
function rolltreppenstufen(bewegt: Bewegt[], raum: number) {
  for (const m of MOEBEL) if (m.stueck === 'rolltreppe') { const l = Math.hypot(m.b, m.y1 - m.y0); const w = Math.atan2(m.y1 - m.y0, m.b); const k = new Bau(); k.raum = raum; const takt = 0.42; const n = Math.floor(l / takt) - 1; for (let i = 0; i < n; i++) { const d = -l / 2 + (i + 0.5) * takt; const [x, y] = [d * Math.cos(w), d * Math.sin(w)]; k.kasten(x, y - 0.13, 0, takt * Math.cos(w) + 0.02, 0.3, m.t - 0.34, '#6a727a', I.metall); k.kasten(x - takt * 0.4, y + 0.022, 0, 0.035, 0.012, m.t - 0.36, '#f0c030', I.plastik); } bewegt.push({ netz: k.fertig(), art: 'stufen', x: m.x - 1200, y: (m.y0 + m.y1) / 2, z: m.z - 1600, w: m.w, tempo: 0.55, takt, steil: w }); }
}
/** Baut eins der fünf Häuser. Der Nullpunkt liegt in seiner Mitte. */
export function hausBauen(b: Bau, raum: RaumId): Gebaut {
  const licht: Lichtquelle[] = []; const glas = new Bau(); const bewegt: Bewegt[] = []; const plan = PLAENE.find((p) => p.raum === raum)!; const [X, Z] = mitteVon(raum);
  zimmerIn(raum).forEach((q, i) => {
    zimmerBauen(b, q, i, KLEID[q.id]!, licht, plan.leer ?? []);
    // Zimmer ohne Fenster bekommen ihr Tageslicht durch die Türen.
    if (!licht.some((l) => l.raum === 10 + i && l.tag > 0) && !['treppe', 'halle', 'hof', 'kino'].includes(q.id)) licht.push({ x: (q.x0 + q.x1) / 2, y: q.y + q.h - 0.7, z: (q.z0 + q.z1) / 2, nx: 0, ny: -1, nz: 0, raum: 10 + i, tag: q.raum === 'schloss' ? 17 : 6, nacht: 0 });
    if (q.id === 'treppensch') for (const y of [2.6, 7, 11.4]) { const z = q.z1 - HALB; b.raum = 10 + i; b.an(7, y, z - Z, Math.PI, () => { const f = new Form(); f.marke = I.metall; f.kasten(0, 0, 0.1, 0.12, 0.05, 0.2, '#6a5630'); f.rolle(0.1, 0.12, 0.03, '#8a6a30', [0, 0.03, 0.2], [0, 0, 0], 8); f.marke = I.gips; f.rolle(0.03, 0.03, 0.14, '#f3ecd8', [0, 0.1, 0.2], [0, 0, 0], 8); f.marke = I.lampe; f.kugel(0.035, '#ffd890', [0, 0.21, 0.2], [1, 1.9, 1], [0, 0, 0], 8); b.form(f); }); licht.push({ x: X + 7, y, z: z - 0.4, nx: 0, ny: -0.3, nz: -1, raum: 10 + i, tag: -1, nacht: 11 }); }
  });
  if (raum !== 'rathaus') for (const l of plan.leer ?? []) { b.raum = nrIn(raum, X + (l.x0 + l.x1) / 2, l.y1, Z + (l.z0 + l.z1) / 2); lochwand(b, l, '#e2dccb'); }
  einbauten(b, raum); haustuer(b, raum, raum === 'atrium' || raum === 'jakob');
  if (raum === 'schloss') schloss(b, licht); else if (raum === 'rathaus') rathaus(b, licht, bewegt); else if (raum === 'atrium') { atrium(b, licht, glas); kino(b, licht); rolltreppenstufen(bewegt, 10); } else if (raum === 'garten') garten3(b); else if (raum === 'theater') theater3(b, licht); else if (raum === 'jakob') jakob3(b, licht); else schiller3(b);
  let nr = 0;
  for (const m of MOEBEL) {
    if (raumBei(m.x, m.z) !== raum) continue; nr++; b.raum = nrIn(raum, m.x, m.y0 + 0.1, m.z); const h = m.y1 - m.y0;
    b.an(m.x - X, m.y0, m.z - Z, m.art === 'rampe' ? m.w : vorn(m.w), () => { if (hausrat(b, { stueck: m.stueck, b: m.b, t: m.t, h, nr })) return; const f = moebelForm(m.stueck, m.b, m.t, h, nr); if (f && !f.leer) b.form(f); });
  }
  return { licht, glas, bewegt };
}
