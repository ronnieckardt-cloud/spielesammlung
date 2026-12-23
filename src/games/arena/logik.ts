import { rng, saatAus } from '../../core/rng';
import type { Zufall } from '../../core/rng';
import { angebot, keineKraft } from './kraefte';
import type { Besitz, Kraft } from './kraefte';
import { BREITE, HALB_B, HALB_L, LAENGE, START, feldMitte, feldNr, raumBauen } from './raum';
import type { Art, Platz, Raum } from './raum';

/**
 * Arena Brawler. Die eine Regel: Wer läuft, weicht aus; wer steht, schießt. Die Farbpistole zielt von selbst, es braucht
 * also nur einen Daumen — die Entscheidung ist, wann man stehen bleibt.
 *
 * Alles hier ist reine Rechnung mit festem Zeitschritt: kein three.js, kein React, keine Uhr.
 */
export const DT = 1 / 60;

export type HeldArt = 'mika' | 'flitz' | 'brumm';
export const HELDEN: Record<HeldArt, { name: string; art: string; herzen: number; tempo: number; schaden: number; pause: number; reichweite: number; faecher: number; super: string; superText: string; farbe: string }> = {
  mika: { name: 'Mika', art: 'Rundum gut', herzen: 5, tempo: 4.2, schaden: 10, pause: 0.42, reichweite: 14, faecher: 0, super: 'Farbbombe', superText: 'Ein großer Klecks auf die dichteste Gruppe.', farbe: '#2f8cff' },
  flitz: { name: 'Flitz', art: 'Schnell, aber zart', herzen: 4, tempo: 5, schaden: 5.6, pause: 0.22, reichweite: 9, faecher: 0, super: 'Rausch', superText: 'Vier Sekunden lang im Laufen schießen.', farbe: '#ff8a1f' },
  brumm: { name: 'Brumm', art: 'Stark und gemütlich', herzen: 7, tempo: 3.7, schaden: 6.4, pause: 0.62, reichweite: 5.6, faecher: 1, super: 'Stampfer', superText: 'Wirft alle ringsum um und wischt Kugeln weg.', farbe: '#35c46a' },
};
export const HELD_ARTEN = Object.keys(HELDEN) as HeldArt[];

/** Was ein Gegner tun kann. Bosse können mehreres nacheinander, alle anderen genau eins. */
export type Tun = 'jagd' | 'schuss' | 'faecher' | 'ring' | 'sturm' | 'sprung' | 'maeuse' | 'spirale';
/** So lange sieht man vorher, was kommt. Ohne Ansage gibt es keinen Angriff. */
export const ANSAGE: Record<Tun, number> = { jagd: 0.35, schuss: 0.7, faecher: 0.8, ring: 0.8, sturm: 0.85, sprung: 0.4, maeuse: 0.8, spirale: 0.8 };
export const FLUG = 0.7;
const STURM_TEMPO = 9;
const KOMMT = 0.9;
const TAUMEL = 1.2;

type Werte = { leben: number; r: number; tempo: number; punkte: number; ruhe: number; gang: 'jagen' | 'abstand' | 'steht' | 'prallen'; folge: readonly Tun[] };
export const ARTEN: Record<Art, Werte> = {
  maus: { leben: 24, r: 0.34, tempo: 2.9, punkte: 10, ruhe: 0.75, gang: 'steht', folge: ['jagd'] },
  ente: { leben: 30, r: 0.4, tempo: 1.1, punkte: 15, ruhe: 1.3, gang: 'abstand', folge: ['schuss'] },
  auto: { leben: 40, r: 0.45, tempo: 0.9, punkte: 20, ruhe: 1.2, gang: 'jagen', folge: ['sturm'] },
  frosch: { leben: 34, r: 0.42, tempo: 0, punkte: 20, ruhe: 1, gang: 'steht', folge: ['sprung'] },
  puppe: { leben: 40, r: 0.46, tempo: 1.5, punkte: 20, ruhe: 1.6, gang: 'jagen', folge: ['jagd'] },
  kreisel: { leben: 46, r: 0.44, tempo: 2, punkte: 25, ruhe: 2.1, gang: 'prallen', folge: ['ring'] },
  boss: { leben: 420, r: 0.95, tempo: 1.1, punkte: 300, ruhe: 1.05, gang: 'jagen', folge: ['faecher'] },
};
export const BOSSE: readonly { name: string; folge: readonly Tun[]; leben: number }[] = [
  { name: 'Blechkönig', folge: ['faecher', 'sturm', 'ring'], leben: 1 },
  { name: 'Froschkönig', folge: ['sprung', 'sprung', 'sprung', 'maeuse', 'ring'], leben: 1 },
  { name: 'Puppenkönigin', folge: ['faecher', 'jagd', 'ring', 'maeuse'], leben: 0.8 },
  { name: 'Kreiselkaiser', folge: ['spirale', 'sturm', 'ring', 'faecher'], leben: 1.05 },
];

export type Gegner = {
  id: number; art: Art;
  /** Bei Bossen 0 bis 3, sonst 0. */
  sorte: number;
  /** Puppen: 2 ganz, 1 die kleine von innen. */
  groesse: number;
  x: number; z: number; r: number; leben: number; maxLeben: number;
  blick: number; phase: 'kommt' | 'ruhe' | 'ansage' | 'tat' | 'taumel'; uhr: number; dauer: number; tun: Tun; nr: number;
  vx: number; vz: number; vonX: number; vonZ: number; zielX: number; zielZ: number;
  /** Höhe über dem Boden. Wer in der Luft ist, wird nicht getroffen und trifft nicht. */
  hoch: number; kalt: number; blitz: number; drall: number;
};
export type Schuss = { x: number; z: number; vx: number; vz: number; r: number; eigen: boolean; weg: number; schaden: number; durch: boolean; prall: number; stark: boolean; schon: number[] };
export type Bombe = { x: number; z: number; vonX: number; vonZ: number; uhr: number };
export type Held = {
  art: HeldArt; x: number; z: number; blick: number; herz: number; maxHerz: number; schon: number; steht: number; laeuft: boolean; pause: number; ziel: number; rausch: number; schild: boolean; super: number;
};
export type Meldung =
  | { art: 'schuss' | 'feuer' | 'schild' | 'raumfrei' | 'offen' | 'nachschub' | 'superbereit' | 'heilt' | 'ende' | 'durch' }
  | { art: 'treffer'; x: number; z: number; stark: boolean; id: number }
  | { art: 'klatsch'; x: number; z: number; eigen: boolean }
  | { art: 'besiegt'; x: number; z: number; wer: Art; r: number; punkte: number }
  | { art: 'autsch'; x: number; z: number }
  | { art: 'ansage'; tun: Tun }
  | { art: 'landung'; x: number; z: number; r: number }
  | { art: 'kette'; x: number; z: number; x2: number; z2: number }
  | { art: 'super'; x: number; z: number; r: number }
  | { art: 'boss'; name: string };
export type Melder = (m: Meldung) => void;

export type Lauf = {
  saat: number; held: Held; raum: Raum; plan: number; welle: number;
  gegner: Gegner[]; schuesse: Schuss[]; bomben: Bombe[]; herzen: { x: number; z: number }[];
  kraefte: Besitz; wahl: Kraft[];
  /** `frei`: der letzte Gegner ist gerade gefallen. `durch`: Der Held ist im Tor, die Anzeige baut den nächsten Raum. */
  phase: 'kampf' | 'frei' | 'wahl' | 'offen' | 'durch' | 'vorbei';
  uhr: number; zeit: number; rest: number; punkte: number;
  /** Besiegte ohne eigenen Treffer dazwischen. */
  serie: number; heil: boolean; bosse: number; besiegt: number; naechste: number;
  weg: Int16Array; wegVon: number; z: Zufall;
};

export const FAKTOR_MAX = 4;
export const faktor = (serie: number) => Math.min(FAKTOR_MAX, 1 + Math.floor(serie / 6));
/** Gegner halten mit der Raumnummer mehr aus. Ohne das wäre man nach zehn Kräften nur noch Zuschauer. */
export const zaehigkeit = (nr: number) => 1 + 0.15 * (nr - 1) + 0.016 * (nr - 1) ** 2 + 0.006 * Math.max(0, nr - 10) ** 3;
const kugelTempo = (nr: number) => Math.min(5, 3.3 + 0.06 * nr);
const eile = (nr: number) => Math.min(1.45, 1 + 0.018 * (nr - 1));

export const bossSchaden = (l: Lauf) => 1 + 0.25 * l.kraefte.kraft;
const heldTempo = (l: Lauf) => HELDEN[l.held.art].tempo * (1 + 0.12 * l.kraefte.schuhe) * (l.held.rausch > 0 ? 1.15 : 1) * (l.phase === 'offen' ? 1.5 : 1);

export function neuerLauf(art: HeldArt, saat: number, raumNr = 1): Lauf {
  const z = rng(saatAus('arena', saat));
  const { raum, plan } = raumBauen(raumNr, z);
  const h = HELDEN[art];
  const l: Lauf = {
    saat, raum, plan, welle: 0, gegner: [], schuesse: [], bomben: [], herzen: [], kraefte: keineKraft(), wahl: [], phase: 'kampf', uhr: 0, zeit: 0, rest: 0, punkte: 0,
    serie: 0, heil: true, bosse: Math.floor((raumNr - 1) / 5), besiegt: 0, naechste: 1, weg: new Int16Array(BREITE * LAENGE), wegVon: -1, z,
    held: { art, ...START, blick: Math.PI, herz: h.herzen, maxHerz: h.herzen, schon: 0, steht: 0, laeuft: false, pause: 0.4, ziel: 0, rausch: 0, schild: false, super: 0 },
  };
  welleSetzen(l);
  return l;
}

function gegnerBauen(l: Lauf, p: Platz, groesse = 2): Gegner {
  const a = ARTEN[p.art];
  const sorte = p.art === 'boss' ? l.raum.ort : 0;
  const klein = p.art === 'puppe' && groesse === 1;
  const leben = a.leben * zaehigkeit(l.raum.nr) * (klein ? 0.4 : 1) * (p.art === 'boss' ? BOSSE[sorte]!.leben : 1);
  const w = l.z.zahl() * 6.2832;
  return {
    id: l.naechste++, art: p.art, sorte, groesse, x: p.x, z: p.z, r: a.r * (klein ? 0.72 : 1), leben, maxLeben: leben, blick: 0, phase: 'kommt', uhr: KOMMT + l.z.zahl() * 0.3, dauer: KOMMT, tun: a.folge[0]!, nr: 0,
    vx: Math.cos(w), vz: Math.sin(w), vonX: p.x, vonZ: p.z, zielX: p.x, zielZ: p.z, hoch: 6, kalt: 0, blitz: 0, drall: 0,
  };
}

function welleSetzen(l: Lauf) {
  for (const p of l.raum.wellen[l.welle] ?? []) l.gegner.push(gegnerBauen(l, p));
  l.welle++;
}

export function naechsterRaum(l: Lauf, melde: Melder) {
  const { raum, plan } = raumBauen(l.raum.nr + 1, l.z, l.plan);
  Object.assign(l, { raum, plan, welle: 0, gegner: [], schuesse: [], bomben: [], herzen: [], phase: 'kampf', uhr: 0, heil: true, wegVon: -1 });
  Object.assign(l.held, START, { blick: Math.PI, ziel: 0, rausch: 0, schild: l.kraefte.schild > 0, schon: 0 });
  welleSetzen(l);
  if (raum.boss) melde({ art: 'boss', name: BOSSE[raum.ort]!.name });
}

// --- Boden: was hält Füße und Kugeln auf ---

const feld = (l: Lauf, x: number, z: number) => {
  const n = feldNr(x, z);
  return n < 0 ? 1 : l.raum.felder[n]!;
};

/** Schiebt einen Kreis aus Wänden und Feldern heraus. Gibt zurück, ob er irgendwo anstieß. */
function schieben(l: Lauf, k: { x: number; z: number }, r: number): boolean {
  let an = false;
  const [bx, bz] = [HALB_B - r, HALB_L - r];
  if (Math.abs(k.x) > bx) { k.x = Math.sign(k.x) * bx; an = true; }
  if (Math.abs(k.z) > bz) { k.z = Math.sign(k.z) * bz; an = true; }
  for (let nochmal = 0; nochmal < 2; nochmal++) {
    const [s, q] = [Math.floor(k.x + HALB_B), Math.floor(k.z + HALB_L)];
    for (let j = q - 1; j <= q + 1; j++) for (let i = s - 1; i <= s + 1; i++) {
      if (i < 0 || j < 0 || i >= BREITE || j >= LAENGE || !l.raum.felder[j * BREITE + i]) continue;
      const [mx, mz] = [i - HALB_B + 0.5, j - HALB_L + 0.5];
      const [nx, nz] = [Math.max(mx - 0.5, Math.min(mx + 0.5, k.x)), Math.max(mz - 0.5, Math.min(mz + 0.5, k.z))];
      const [dx, dz] = [k.x - nx, k.z - nz];
      const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      an = true;
      if (d > 1e-6) {
        k.x = nx + (dx / d) * (r + 1e-4);
        k.z = nz + (dz / d) * (r + 1e-4);
      } else {
        // Mitten im Klotz (nach einem Sprung): zur nächsten Kante hinaus.
        const [ax, az] = [k.x - mx, k.z - mz];
        if (Math.abs(ax) > Math.abs(az)) k.x = mx + (Math.sign(ax) || 1) * (0.5 + r);
        else k.z = mz + (Math.sign(az) || 1) * (0.5 + r);
      }
    }
  }
  return an;
}

/**
 * Freie Linie? Mit `fuesse` zählt auch Wasser als Hindernis. Geprüft werden beide Ränder einer Kugel: Mit nur einer Linie
 * „sahen" sich Held und Ente über eine Ecke hinweg, an der jede Kugel hängen blieb, und beide standen für immer still.
 */
export function sicht(l: Lauf, ax: number, az: number, bx: number, bz: number, fuesse = false): boolean {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.ceil(d / 0.2);
  const [qx, qz] = [((bz - az) / (d || 1)) * 0.17, ((ax - bx) / (d || 1)) * 0.17];
  for (let i = 1; i < n; i++) for (const s of [-1, 1]) {
    const f = feld(l, ax + ((bx - ax) * i) / n + qx * s, az + ((bz - az) * i) / n + qz * s);
    if (f === 1 || (fuesse && f)) return false;
  }
  return true;
}

/** Schritte von jedem Feld bis zum Helden: Damit laufen Gegner um Klötze herum, statt davor zu kleben. */
function wegeRechnen(l: Lauf) {
  const von = feldNr(l.held.x, l.held.z);
  if (von === l.wegVon || von < 0) return;
  l.wegVon = von;
  l.weg.fill(999);
  l.weg[von] = 0;
  const schlange = [von];
  for (let i = 0; i < schlange.length; i++) {
    const f = schlange[i]!;
    const s = f % BREITE;
    for (const n of [s > 0 ? f - 1 : -1, s < BREITE - 1 ? f + 1 : -1, f - BREITE, f + BREITE]) {
      if (n < 0 || n >= l.weg.length || l.raum.felder[n] || l.weg[n]! < 999) continue;
      l.weg[n] = l.weg[f]! + 1;
      schlange.push(n);
    }
  }
}

function zumHelden(l: Lauf, g: Gegner): { x: number; z: number } {
  let [zx, zz] = [l.held.x, l.held.z];
  if (!sicht(l, g.x, g.z, zx, zz, true)) {
    wegeRechnen(l);
    const f = feldNr(g.x, g.z);
    const s = f % BREITE;
    let best = f;
    for (const n of [s > 0 ? f - 1 : -1, s < BREITE - 1 ? f + 1 : -1, f - BREITE, f + BREITE]) if (n >= 0 && n < l.weg.length && l.weg[n]! < l.weg[best]!) best = n;
    ({ x: zx, z: zz } = feldMitte(best));
  }
  const d = Math.hypot(zx - g.x, zz - g.z) || 1;
  return { x: (zx - g.x) / d, z: (zz - g.z) / d };
}

// --- Treffer ---

function heldTreffen(l: Lauf, melde: Melder) {
  const h = l.held;
  if (h.schon > 0 || l.phase !== 'kampf') return;
  if (h.schild) {
    h.schild = false;
    h.schon = 1;
    melde({ art: 'schild' });
    return;
  }
  h.herz--;
  h.schon = 1.3;
  l.serie = 0;
  l.heil = false;
  melde({ art: 'autsch', x: h.x, z: h.z });
  if (h.herz <= 0) {
    l.phase = 'vorbei';
    melde({ art: 'ende' });
  }
}

function superLaden(l: Lauf, um: number, melde: Melder) {
  const vorher = l.held.super;
  l.held.super = Math.min(1, vorher + um * (1 + 0.4 * l.kraefte.super));
  if (vorher < 1 && l.held.super >= 1) melde({ art: 'superbereit' });
}

function gegnerTreffen(l: Lauf, g: Gegner, schaden: number, melde: Melder, stark = false, vomSuper = false) {
  if (g.leben <= 0) return;
  const s = Math.min(g.leben, schaden);
  g.leben -= s;
  g.blitz = 0.12;
  // Geladen wird mit dem Anteil am Gegner, nicht mit Schadenspunkten: Sonst käme die Superkraft später immer öfter.
  if (!vomSuper) superLaden(l, (s / g.maxLeben) * (g.art === 'boss' ? 1.6 : g.groesse === 1 ? 0.06 : 0.13), melde);
  melde({ art: 'treffer', x: g.x, z: g.z, stark, id: g.id });
  if (g.leben > 0) return;
  l.serie++;
  l.besiegt++;
  const punkte = Math.round(ARTEN[g.art].punkte * (g.groesse === 1 ? 0.5 : 1) * (g.art === 'boss' ? 1 + Math.floor((l.raum.nr - 1) / 5) : 1)) * faktor(l.serie);
  l.punkte += punkte;
  melde({ art: 'besiegt', x: g.x, z: g.z, wer: g.art, r: g.r, punkte });
  if (g.art === 'puppe' && g.groesse === 2) {
    for (const s2 of [-1, 1]) {
      const k = gegnerBauen(l, { art: 'puppe', x: g.x + s2 * 0.3, z: g.z }, 1);
      Object.assign(k, { phase: 'tat', tun: 'sprung', uhr: 0.35, dauer: 0.35, hoch: 0, zielX: g.x + s2 * 0.9, zielZ: g.z + (l.z.zahl() - 0.5) });
      schieben(l, { get x() { return k.zielX; }, set x(v) { k.zielX = v; }, get z() { return k.zielZ; }, set z(v) { k.zielZ = v; } }, k.r);
      l.gegner.push(k);
    }
  }
  const fehlt = l.held.maxHerz - l.held.herz;
  if (g.art === 'boss' || (fehlt > 0 && l.z.zahl() < 0.045)) l.herzen.push({ x: g.x, z: g.z });
}

// --- Der Held ---

export function zielSuchen(l: Lauf): Gegner | null {
  const h = l.held;
  let best: Gegner | null = null;
  let wert = Infinity;
  for (const g of l.gegner) {
    if (g.leben <= 0 || g.hoch > 0.5) continue;
    const d = Math.hypot(g.x - h.x, g.z - h.z);
    // Wen man nicht sieht, der ist nur dann dran, wenn sonst niemand da ist. Das alte Ziel bleibt bei Gleichstand.
    const w = d + (sicht(l, h.x, h.z, g.x, g.z) ? 0 : 20) - (g.id === h.ziel ? 0.4 : 0);
    if (w < wert) [wert, best] = [w, g];
  }
  return best;
}

function schiessen(l: Lauf, melde: Melder) {
  const h = l.held;
  const k = l.kraefte;
  const w = HELDEN[h.art];
  h.pause = w.pause * 0.86 ** k.takt * (h.rausch > 0 ? 0.8 : 1);
  const ab = (winkel: number, seite: number) => {
    const stark = k.glueck > 0 && l.z.zahl() < 0.14 * k.glueck;
    const [cx, cz] = [Math.sin(winkel), Math.cos(winkel)];
    l.schuesse.push({ x: h.x + cx * 0.45 + cz * seite, z: h.z + cz * 0.45 - cx * seite, vx: cx * 12, vz: cz * 12, r: 0.16, eigen: true, weg: w.reichweite, schaden: w.schaden * bossSchaden(l) * (stark ? 2 : 1), durch: k.durch > 0, prall: k.abprall * 2, stark, schon: [] });
  };
  const vorn = 1 + k.doppel;
  for (let i = 0; i < vorn; i++) ab(h.blick, (i - (vorn - 1) / 2) * 0.32);
  for (let i = 1; i <= w.faecher; i++) for (const s of [-1, 1]) ab(h.blick + s * i * 0.24, 0);
  for (let i = 1; i <= k.faecher; i++) for (const s of [-1, 1]) ab(h.blick + s * (0.3 + 0.3 * i + (w.faecher ? 0.1 : 0)), 0);
  if (k.rueck) ab(h.blick + Math.PI, 0);
  melde({ art: 'schuss' });
}

/** Für die Farbbombe: wo die meisten beisammen sind. */
function dichteste(l: Lauf, r: number): Gegner | null {
  let best: Gegner | null = null;
  let wert = -1;
  for (const g of l.gegner) {
    if (g.phase === 'kommt') continue;
    const w = l.gegner.filter((o) => Math.hypot(o.x - g.x, o.z - g.z) < r).length + (g.art === 'boss' ? 3 : 0);
    if (w > wert) [wert, best] = [w, g];
  }
  return best;
}

export const BOMBE_R = 2.5;
export const STAMPF_R = 3.4;
export function superMoeglich(l: Lauf) {
  return l.phase === 'kampf' && l.held.super >= 1 && l.gegner.some((g) => g.phase !== 'kommt');
}
const superSchaden = (l: Lauf, s: number) => s * bossSchaden(l) * Math.sqrt(zaehigkeit(l.raum.nr));

export function superLos(l: Lauf, melde: Melder): boolean {
  if (!superMoeglich(l)) return false;
  const h = l.held;
  h.super = 0;
  if (h.art === 'mika') {
    const g = dichteste(l, BOMBE_R)!;
    l.bomben.push({ x: g.x, z: g.z, vonX: h.x, vonZ: h.z, uhr: 0.45 });
  } else if (h.art === 'flitz') h.rausch = 4;
  else {
    h.schon = Math.max(h.schon, 0.6);
    for (const g of [...l.gegner]) if (g.phase !== 'kommt' && Math.hypot(g.x - h.x, g.z - h.z) < STAMPF_R + g.r) {
      if (g.art !== 'boss' && g.hoch < 0.1) Object.assign(g, { phase: 'taumel', uhr: 1.8, dauer: 1.8 });
      gegnerTreffen(l, g, superSchaden(l, 45), melde, true, true);
    }
    l.schuesse = l.schuesse.filter((s) => s.eigen || Math.hypot(s.x - h.x, s.z - h.z) > STAMPF_R + 2);
    melde({ art: 'super', x: h.x, z: h.z, r: STAMPF_R });
  }
  return true;
}

// --- Gegner ---

function feindkugel(l: Lauf, g: Gegner, winkel: number, tempo = kugelTempo(l.raum.nr)) {
  l.schuesse.push({ x: g.x + Math.sin(winkel) * g.r, z: g.z + Math.cos(winkel) * g.r, vx: Math.sin(winkel) * tempo, vz: Math.cos(winkel) * tempo, r: g.art === 'boss' ? 0.24 : 0.2, eigen: false, weg: 16, schaden: 1, durch: false, prall: 0, stark: false, schon: [] });
}

function tatBeginnen(l: Lauf, g: Gegner, melde: Melder) {
  const boss = g.art === 'boss';
  const wut = boss && g.leben < g.maxLeben / 2;
  const nr = l.raum.nr;
  const setze = (sek: number) => Object.assign(g, { phase: 'tat', uhr: sek, dauer: sek });
  const ruhe = () => ruhen(l, g);
  if (g.tun === 'jagd') setze(boss ? 2.4 : 1.5);
  else if (g.tun === 'sturm') setze(2);
  else if (g.tun === 'sprung') {
    setze(FLUG);
    [g.vonX, g.vonZ] = [g.x, g.z];
  } else if (g.tun === 'spirale') setze(wut ? 2.4 : 1.9);
  else if (g.tun === 'schuss') {
    for (const s of nr >= 12 ? [-0.3, 0, 0.3] : [0]) feindkugel(l, g, g.blick + s);
    melde({ art: 'feuer' });
    ruhe();
  } else if (g.tun === 'faecher') {
    const n = wut ? 7 : 5;
    for (let i = 0; i < n; i++) feindkugel(l, g, g.blick + (i - (n - 1) / 2) * 0.3);
    melde({ art: 'feuer' });
    ruhe();
  } else if (g.tun === 'ring') {
    const n = boss ? (wut ? 14 : 11) : nr >= 14 ? 8 : 6;
    for (let i = 0; i < n; i++) feindkugel(l, g, g.blick + (i * 6.2832) / n, kugelTempo(nr) * 0.85);
    melde({ art: 'feuer' });
    ruhe();
  } else {
    // Nie mehr als vier Mäuse zugleich, sonst verliert man den Boss aus den Augen.
    const da = l.gegner.filter((o) => o.art === 'maus').length;
    for (let i = da; i < Math.min(4, da + 2); i++) {
      const p = { x: Math.max(-3.5, Math.min(3.5, g.x + (i % 2 ? 2 : -2))), z: Math.max(-6.5, Math.min(6, g.z + 0.5)) };
      schieben(l, p, 0.4);
      l.gegner.push(gegnerBauen(l, { art: 'maus', ...p }));
    }
    ruhe();
  }
}

function ruhen(l: Lauf, g: Gegner) {
  const folge = g.art === 'boss' ? BOSSE[g.sorte]!.folge : ARTEN[g.art].folge;
  g.nr++;
  g.tun = folge[g.nr % folge.length]!;
  // Drei Sprünge des Froschkönigs gehören zusammen: dazwischen kaum Pause.
  const kette = g.art === 'boss' && g.tun === 'sprung' && g.nr % folge.length > 0;
  const sek = ((kette ? 0.25 : ARTEN[g.art].ruhe) * (0.85 + l.z.zahl() * 0.4) * (g.art === 'boss' && g.leben < g.maxLeben / 2 ? 0.7 : 1)) / eile(l.raum.nr);
  Object.assign(g, { phase: 'ruhe', uhr: sek, dauer: sek, hoch: 0 });
}

function gegnerSchritt(l: Lauf, g: Gegner, melde: Melder) {
  const h = l.held;
  const a = ARTEN[g.art];
  g.blitz = Math.max(0, g.blitz - DT);
  g.kalt = Math.max(0, g.kalt - DT);
  const zeit = DT * (g.kalt > 0 ? (g.art === 'boss' ? 0.8 : 0.55) : 1);
  const tempo = a.tempo * eile(l.raum.nr);
  g.uhr -= zeit;
  const zuH = Math.atan2(h.x - g.x, h.z - g.z);
  const drehen = (ziel: number, rate: number) => {
    const d = Math.atan2(Math.sin(ziel - g.blick), Math.cos(ziel - g.blick));
    g.blick += Math.max(-rate * zeit, Math.min(rate * zeit, d));
  };
  const gehen = (v: { x: number; z: number }, wie: number) => {
    g.x += v.x * wie * zeit;
    g.z += v.z * wie * zeit;
    return schieben(l, g, g.r);
  };

  if (g.phase === 'kommt') {
    g.hoch = Math.max(0, (g.uhr / KOMMT) * 7);
    g.blick = zuH;
    if (g.uhr <= 0) {
      ruhen(l, g);
      g.nr = 0;
      g.tun = g.art === 'boss' ? BOSSE[g.sorte]!.folge[0]! : a.folge[0]!;
      melde({ art: 'landung', x: g.x, z: g.z, r: 0 });
    }
    return;
  }
  if (g.phase === 'ruhe') {
    if (a.gang === 'prallen') {
      const [vx, vz] = [g.x + g.vx * tempo * zeit, g.z + g.vz * tempo * zeit];
      gehen({ x: g.vx, z: g.vz }, tempo);
      if (Math.abs(g.x - vx) > 1e-5) g.vx = -g.vx;
      if (Math.abs(g.z - vz) > 1e-5) g.vz = -g.vz;
      g.blick += zeit * 3;
    } else {
      drehen(zuH, 5);
      const d = Math.hypot(h.x - g.x, h.z - g.z);
      if (a.gang === 'jagen' && d > g.r + 0.6) gehen(zumHelden(l, g), tempo);
      else if (a.gang === 'abstand' && (d > 5.2 || !sicht(l, g.x, g.z, h.x, h.z))) gehen(zumHelden(l, g), tempo);
    }
    if (g.uhr <= 0) {
      Object.assign(g, { phase: 'ansage', uhr: ANSAGE[g.tun], dauer: ANSAGE[g.tun] });
      if (g.tun === 'sprung') {
        const p = { x: h.x, z: h.z };
        schieben(l, p, Math.min(0.49, g.r));
        [g.zielX, g.zielZ] = [p.x, p.z];
        g.blick = zuH;
      }
      if (g.tun === 'sturm') {
        g.blick = zuH;
        [g.vx, g.vz] = [Math.sin(zuH), Math.cos(zuH)];
      }
      melde({ art: 'ansage', tun: g.tun });
    }
  } else if (g.phase === 'ansage') {
    // Gezielt wird bis kurz vor dem Schuss, dann steht die Richtung: Dem weicht man aus, wenn man rechtzeitig losläuft.
    if ((g.tun === 'schuss' || g.tun === 'faecher') && g.uhr > 0.22) drehen(zuH, 9);
    if (g.uhr <= 0) tatBeginnen(l, g, melde);
  } else if (g.phase === 'tat') {
    if (g.tun === 'jagd') {
      drehen(zuH, 8);
      gehen(zumHelden(l, g), g.art === 'boss' ? 2.7 : g.art === 'puppe' ? tempo * 1.7 : tempo);
      if (g.uhr <= 0) ruhen(l, g);
    } else if (g.tun === 'sturm') {
      if (gehen({ x: g.vx, z: g.vz }, STURM_TEMPO) || g.uhr <= 0) {
        Object.assign(g, { phase: 'taumel', uhr: TAUMEL, dauer: TAUMEL });
        melde({ art: 'landung', x: g.x, z: g.z, r: 0.1 });
      }
    } else if (g.tun === 'sprung') {
      const t = 1 - Math.max(0, g.uhr) / g.dauer;
      g.x = g.vonX + (g.zielX - g.vonX) * t;
      g.z = g.vonZ + (g.zielZ - g.vonZ) * t;
      g.hoch = Math.sin(t * Math.PI) * (g.art === 'boss' ? 3 : g.dauer < 0.5 ? 0.45 : 2.2);
      if (g.uhr <= 0) {
        g.hoch = 0;
        schieben(l, g, g.r);
        const r = sprungRadius(g);
        if (r > 0) {
          if (Math.hypot(h.x - g.x, h.z - g.z) < r + 0.15) heldTreffen(l, melde);
          melde({ art: 'landung', x: g.x, z: g.z, r });
        }
        ruhen(l, g);
        if (g.art === 'puppe') g.tun = 'jagd';
      }
    } else if (g.tun === 'spirale') {
      const vorher = Math.floor((g.uhr + zeit) / 0.11);
      if (Math.floor(g.uhr / 0.11) !== vorher) {
        g.drall += 0.42;
        feindkugel(l, g, g.drall, kugelTempo(l.raum.nr) * 0.8);
        feindkugel(l, g, g.drall + Math.PI, kugelTempo(l.raum.nr) * 0.8);
      }
      g.blick += zeit * 6;
      if (g.uhr <= 0) ruhen(l, g);
    }
  } else if (g.uhr <= 0) ruhen(l, g);
  if (g.hoch < 0.3 && g.phase !== 'taumel' && Math.hypot(h.x - g.x, h.z - g.z) < g.r + 0.26) heldTreffen(l, melde);
}

/** Wie weit eine Landung trifft. Die kleinen Puppen purzeln nur heraus, das tut niemandem weh. */
export const sprungRadius = (g: Gegner) => (g.art === 'boss' ? 1.7 : g.art === 'frosch' ? 1 : 0);

// --- Kugeln ---

function schuesseSchritt(l: Lauf, melde: Melder) {
  const h = l.held;
  const bleiben: Schuss[] = [];
  for (const s of l.schuesse) {
    if (s.eigen && l.kraefte.sucher) {
      let nah: Gegner | null = null;
      let d0 = 3.2;
      for (const g of l.gegner) {
        const d = Math.hypot(g.x - s.x, g.z - s.z);
        if (d < d0 && g.hoch < 0.5 && g.leben > 0 && !s.schon.includes(g.id)) [d0, nah] = [d, g];
      }
      if (nah) {
        const ist = Math.atan2(s.vx, s.vz);
        const soll = Math.atan2(nah.x - s.x, nah.z - s.z);
        const d = Math.atan2(Math.sin(soll - ist), Math.cos(soll - ist));
        const w = ist + Math.max(-6 * DT, Math.min(6 * DT, d));
        const v = Math.hypot(s.vx, s.vz);
        [s.vx, s.vz] = [Math.sin(w) * v, Math.cos(w) * v];
      }
    }
    const [vx, vz] = [s.x, s.z];
    s.x += s.vx * DT;
    s.z += s.vz * DT;
    s.weg -= Math.hypot(s.vx, s.vz) * DT;
    if (feld(l, s.x, s.z) === 1) {
      if (s.prall > 0) {
        s.prall--;
        s.schon = [];
        const seitlich = feld(l, s.x, vz) === 1;
        const laengs = feld(l, vx, s.z) === 1;
        if (seitlich || !laengs) s.vx = -s.vx;
        if (laengs || !seitlich) s.vz = -s.vz;
        [s.x, s.z] = [vx, vz];
      } else {
        melde({ art: 'klatsch', x: vx, z: vz, eigen: s.eigen });
        continue;
      }
    }
    if (s.weg <= 0) continue;
    if (!s.eigen) {
      if (Math.hypot(h.x - s.x, h.z - s.z) < s.r + 0.26 && h.schon <= 0) {
        heldTreffen(l, melde);
        melde({ art: 'klatsch', x: s.x, z: s.z, eigen: false });
        continue;
      }
      bleiben.push(s);
      continue;
    }
    let weg = false;
    for (const g of l.gegner) {
      if (g.leben <= 0 || g.hoch > 0.6 || s.schon.includes(g.id) || Math.hypot(g.x - s.x, g.z - s.z) > g.r + s.r) continue;
      gegnerTreffen(l, g, s.schaden, melde, s.stark);
      if (l.kraefte.eis) g.kalt = 1.6;
      if (l.kraefte.blitz) {
        const nah = l.gegner.filter((o) => o !== g && o.leben > 0 && o.hoch < 0.6 && Math.hypot(o.x - g.x, o.z - g.z) < 2.8).sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z));
        for (const o of nah.slice(0, l.kraefte.blitz)) {
          melde({ art: 'kette', x: g.x, z: g.z, x2: o.x, z2: o.z });
          gegnerTreffen(l, o, s.schaden * 0.4, melde);
        }
      }
      s.schon.push(g.id);
      if (!s.durch) {
        weg = true;
        break;
      }
    }
    if (!weg) bleiben.push(s);
  }
  l.schuesse = bleiben;
}

/** Wo die kreisenden Begleiter gerade sind. Auch die Anzeige fragt hier nach. */
export const begleiter = (l: Lauf) => Array.from({ length: l.kraefte.kugel }, (_, i) => {
  const w = l.zeit * 3.4 + (i * 6.2832) / l.kraefte.kugel;
  return { x: l.held.x + Math.sin(w) * 1.25, z: l.held.z + Math.cos(w) * 1.25 };
});

// --- Ein Schritt ---

export type Eingabe = { x: number; z: number };

function schritt(l: Lauf, e: Eingabe, melde: Melder) {
  const h = l.held;
  l.zeit += DT;
  h.schon = Math.max(0, h.schon - DT);
  h.pause = Math.max(0, h.pause - DT);
  h.rausch = Math.max(0, h.rausch - DT);

  const stark = Math.min(1, Math.hypot(e.x, e.z));
  h.laeuft = stark > 0.2;
  if (h.laeuft) {
    h.steht = 0;
    const v = heldTempo(l) * (0.45 + 0.55 * stark);
    const n = Math.hypot(e.x, e.z);
    h.x += (e.x / n) * v * DT;
    h.z += (e.z / n) * v * DT;
    schieben(l, h, 0.33);
    h.blick = Math.atan2(e.x, e.z);
  } else h.steht += DT;

  const ziel = zielSuchen(l);
  h.ziel = ziel?.id ?? 0;
  if (ziel && (h.steht > 0.05 || h.rausch > 0)) {
    h.blick = Math.atan2(ziel.x - h.x, ziel.z - h.z);
    if (h.pause <= 0 && Math.hypot(ziel.x - h.x, ziel.z - h.z) < HELDEN[h.art].reichweite + ziel.r) schiessen(l, melde);
  }

  for (const g of [...l.gegner]) if (g.leben > 0) gegnerSchritt(l, g, melde);
  // Gegner stehen nicht ineinander.
  for (let i = 0; i < l.gegner.length; i++) for (let j = i + 1; j < l.gegner.length; j++) {
    const [a, b] = [l.gegner[i]!, l.gegner[j]!];
    if (a.hoch > 0.2 || b.hoch > 0.2) continue;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const d = Math.hypot(dx, dz);
    const soll = (a.r + b.r) * 0.95;
    if (d >= soll || d < 1e-6) continue;
    const s = ((soll - d) / d) * 0.25;
    if (a.art !== 'boss') { a.x -= dx * s; a.z -= dz * s; schieben(l, a, a.r); }
    if (b.art !== 'boss') { b.x += dx * s; b.z += dz * s; schieben(l, b, b.r); }
  }
  schuesseSchritt(l, melde);

  if (l.kraefte.kugel) for (const k of begleiter(l)) {
    for (const g of [...l.gegner]) if (g.leben > 0 && g.hoch < 0.6 && Math.hypot(g.x - k.x, g.z - k.z) < g.r + 0.24) gegnerTreffen(l, g, HELDEN.mika.schaden * bossSchaden(l) * 2.2 * DT, () => {});
  }
  for (const b of l.bomben) {
    b.uhr -= DT;
    if (b.uhr > 0) continue;
    for (const g of [...l.gegner]) if (g.phase !== 'kommt' && Math.hypot(g.x - b.x, g.z - b.z) < BOMBE_R + g.r) gegnerTreffen(l, g, superSchaden(l, 75), melde, true, true);
    melde({ art: 'super', x: b.x, z: b.z, r: BOMBE_R });
  }
  l.bomben = l.bomben.filter((b) => b.uhr > 0);
  l.gegner = l.gegner.filter((g) => g.leben > 0);
  l.herzen = l.herzen.filter((f) => {
    const d = Math.hypot(f.x - h.x, f.z - h.z);
    // Ist der Raum frei, kommen die Herzen von selbst: Niemand soll sie suchen müssen.
    if (l.phase !== 'kampf' || d < 1.2) { f.x += ((h.x - f.x) / (d || 1)) * 9 * DT; f.z += ((h.z - f.z) / (d || 1)) * 9 * DT; }
    if (d > 0.45) return true;
    if (h.herz < h.maxHerz) h.herz++;
    else l.punkte += 25;
    melde({ art: 'heilt' });
    return false;
  });

  if (l.phase === 'kampf') {
    if (l.welle < l.raum.wellen.length && l.gegner.length <= 1) {
      welleSetzen(l);
      melde({ art: 'nachschub' });
    } else if (!l.gegner.length) {
      l.phase = 'frei';
      l.uhr = 0.9;
      l.schuesse = l.schuesse.filter((s) => s.eigen);
      l.punkte += 20 + (l.heil ? 30 : 0);
      if (l.raum.boss) l.bosse++;
      melde({ art: 'raumfrei' });
    }
  } else if (l.phase === 'frei' && (l.uhr -= DT) <= 0 && !l.herzen.length) {
    l.phase = 'wahl';
    l.wahl = angebot(l.kraefte, h.maxHerz - h.herz, l.z);
    melde({ art: 'offen' });
  } else if (l.phase === 'offen' && h.z < -HALB_L + 0.75 && Math.abs(h.x) < 1) {
    l.phase = 'durch';
    melde({ art: 'durch' });
  }
}

export function waehlen(l: Lauf, k: Kraft): boolean {
  if (l.phase !== 'wahl' || !l.wahl.includes(k)) return false;
  const h = l.held;
  l.kraefte[k]++;
  if (k === 'herz') { h.maxHerz++; h.herz++; }
  if (k === 'heilen') h.herz = Math.min(h.maxHerz, h.herz + 2);
  l.wahl = [];
  l.phase = 'offen';
  return true;
}

/** Rechnet in festen Schritten: Auf jedem Gerät derselbe Lauf, egal wie schnell es Bilder malt. */
export function takt(l: Lauf, e: Eingabe, dt: number, melde: Melder) {
  l.rest += Math.min(dt, 0.1);
  while (l.rest >= DT) {
    l.rest -= DT;
    if (l.phase === 'wahl' || l.phase === 'durch' || l.phase === 'vorbei') l.rest = 0;
    else schritt(l, e, melde);
  }
}
