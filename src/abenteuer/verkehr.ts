import { rng } from '../core/rng';
import { AUTO_RADIUS } from './fahrzeug';
import { FAHRBAHN, FIGUR_RADIUS, RING, type Kasten } from './welt';

/**
 * Verkehr und Fußgänger — rein, ohne three.js.
 *
 * **Keine Strecke kreuzt eine andere.** Bei Rechtsverkehr liegt ein Block, den man immer rechts herum umfährt, stets auf
 * derselben Seite: vier Blockrunden plus eine Runde außen auf dem Ring (anders herum) teilen sich nirgends eine Spur.
 * Damit braucht es keine Ampel und keine Vorfahrt, und nichts kann sich verkeilen. Die Fußgänger bleiben auf ihrem
 * Gehweg und queren nie.
 *
 * **Niemand wird angefahren** — das ist hart geregelt, nicht nur wahrscheinlich: Kein Wagen macht einen Schritt, nach
 * dem er jemanden berührte.
 */

export type Ort = { x: number; z: number };
export type Strecke = { punkte: Ort[]; laengen: number[]; laenge: number };

const SPUR = FAHRBAHN / 2;

/** Ein Rechteck mit runden Ecken als geschlossene Linie. `rechtsrum` von oben gesehen (x rechts, z nach unten). */
export function runde(x0: number, z0: number, x1: number, z1: number, r: number, rechtsrum: boolean): Strecke {
  const punkte: Ort[] = [];
  const ecken: [number, number, number][] = [
    [x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI],
  ];
  for (const [cx, cz, w0] of ecken) {
    for (let i = 0; i <= 6; i++) {
      const w = w0 + (i / 6) * (Math.PI / 2);
      punkte.push({ x: cx + Math.cos(w) * r, z: cz + Math.sin(w) * r });
    }
  }
  if (!rechtsrum) punkte.reverse();
  punkte.push({ ...punkte[0]! });
  const laengen = [0];
  for (let i = 1; i < punkte.length; i++) laengen.push(laengen[i - 1]! + Math.hypot(punkte[i]!.x - punkte[i - 1]!.x, punkte[i]!.z - punkte[i - 1]!.z));
  return { punkte, laengen, laenge: laengen[laengen.length - 1]! };
}

export function stelle(s: Strecke, weg: number): Ort & { blick: number } {
  const w = ((weg % s.laenge) + s.laenge) % s.laenge;
  let i = 1;
  while (i < s.laengen.length - 1 && s.laengen[i]! < w) i++;
  const [a, b] = [s.punkte[i - 1]!, s.punkte[i]!];
  const t = (w - s.laengen[i - 1]!) / Math.max(1e-6, s.laengen[i]! - s.laengen[i - 1]!);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, blick: Math.atan2(b.z - a.z, b.x - a.x) };
}

const I = SPUR;
const A = RING - SPUR;
/** Vier Blockrunden, dann die äußere Runde. */
export const FAHRSTRECKEN: readonly Strecke[] = [
  runde(I, -A, A, -I, 3, true), runde(I, I, A, A, 3, true), runde(-A, I, -I, A, 3, true), runde(-A, -A, -I, -I, 3, true),
  runde(-RING - SPUR, -RING - SPUR, RING + SPUR, RING + SPUR, 5, false),
];
const G0 = FAHRBAHN + 0.85;
const G1 = RING - FAHRBAHN - 0.85;
export const GEHSTRECKEN: readonly Strecke[] = [
  runde(G0, -G1, G1, -G0, 0.6, true), runde(G0, G0, G1, G1, 0.6, false), runde(-G1, G0, -G0, G1, 0.6, true), runde(-G1, -G1, -G0, -G0, 0.6, false),
];

export type Wagenart = 'klein' | 'kombi' | 'transporter' | 'bus';
export type Fremdwagen = Ort & { art: Wagenart; farbe: number; strecke: number; weg: number; tempo: number; ziel: number; blick: number; lenk: number; wartet: number };
export type Fussgaenger = Ort & { nr: number; strecke: number; weg: number; tempo: number; ziel: number; blick: number; seite: number; staunt: number };
export type Verkehr = { wagen: Fremdwagen[]; leute: Fussgaenger[] };

/** Halbe Länge je Art; dieselben Maße baut `auto3d.ts`. */
export const WAGEN_HALB: Record<Wagenart, number> = { klein: 1.7, kombi: 1.95, transporter: 2.2, bus: 3.1 };
const HALB_BREIT = 0.9;

export function verkehrAmStart(saat: number | string = 'verkehr'): Verkehr {
  const z = rng(saat);
  const wagen: Fremdwagen[] = [];
  const arten: Wagenart[] = ['klein', 'kombi', 'transporter', 'klein', 'bus', 'kombi'];
  FAHRSTRECKEN.forEach((s, i) => {
    const zahl = i === 4 ? 6 : 2;
    for (let k = 0; k < zahl; k++) {
      const weg = ((k + 0.25 + z.zahl() * 0.35) / zahl) * s.laenge;
      const p = stelle(s, weg);
      // Der Bus braucht weite Kurven, er fährt nur außen.
      const art = i === 4 ? arten[k % 6]! : arten[(i + k) % 4]!;
      wagen.push({ ...p, art, farbe: Math.floor(z.zahl() * 6), strecke: i, weg, tempo: 4, ziel: 4.6 + z.zahl() * 1.6, lenk: 0, wartet: 0 });
    }
  });
  const leute: Fussgaenger[] = [];
  GEHSTRECKEN.forEach((s, i) => {
    for (let k = 0; k < 4; k++) {
      const weg = ((k + z.zahl() * 0.6) / 4) * s.laenge;
      const p = stelle(s, weg);
      leute.push({ ...p, nr: leute.length, strecke: i, weg, tempo: 1.2, ziel: 1.1 + z.zahl() * 0.6, seite: 0, staunt: 0 });
    }
  });
  return { wagen, leute };
}

export type Hindernis = Ort & { r: number };

/** Berührt ein Wagen an dieser Stelle den Kreis? */
export function beruehrt(w: Ort & { blick: number }, halb: number, h: Hindernis, luft = 0): boolean {
  const dx = h.x - w.x;
  const dz = h.z - w.z;
  const laengs = Math.max(0, Math.abs(dx * Math.cos(w.blick) + dz * Math.sin(w.blick)) - halb);
  const quer = Math.max(0, Math.abs(-dx * Math.sin(w.blick) + dz * Math.cos(w.blick)) - HALB_BREIT);
  return Math.hypot(laengs, quer) < h.r + luft;
}

/** Freie Strecke vor dem Kühler, höchstens `bis` Meter. Tastet den echten Weg ab, nicht die gerade Linie — sonst bremste man vor jeder Kurve. */
function freiVoraus(s: Strecke, w: Fremdwagen, halb: number, hindernisse: readonly Hindernis[], bis: number): number {
  const nah = hindernisse.filter((h) => Math.hypot(h.x - w.x, h.z - w.z) < bis + halb + h.r + 2);
  if (nah.length === 0) return bis;
  for (let d = 0.5; d <= bis; d += 0.75) {
    const p = stelle(s, w.weg + d);
    // Was den Wagen schon jetzt berührt (jemand drängt sich an die Seite), hält ihn an, solange er davor ist.
    if (nah.some((h) => beruehrt(p, halb, h, 0.25))) return d - 0.5;
  }
  return bis;
}

export function verkehrTakt(v: Verkehr, stoerer: readonly Hindernis[], spielerAuto: (Ort & { tempo: number }) | null, dtRoh: number): Verkehr {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  const leuteKreise = v.leute.map((l) => ({ x: l.x, z: l.z, r: FIGUR_RADIUS }));
  const alle = [...stoerer, ...leuteKreise];

  const wagen = v.wagen.map((w) => {
    const s = FAHRSTRECKEN[w.strecke]!;
    const halb = WAGEN_HALB[w.art];
    // Der Vordermann auf derselben Strecke.
    let luecke = 99;
    for (const a of v.wagen) {
      if (a === w || a.strecke !== w.strecke) continue;
      luecke = Math.min(luecke, ((a.weg - w.weg + s.laenge) % s.laenge) - halb - WAGEN_HALB[a.art]);
    }
    const frei = Math.min(freiVoraus(s, w, halb, alle, 9), luecke) - 1.4;
    const vorne = stelle(s, w.weg + 3);
    let kurve = vorne.blick - w.blick;
    while (kurve > Math.PI) kurve -= Math.PI * 2;
    while (kurve < -Math.PI) kurve += Math.PI * 2;
    const ziel = Math.min(w.ziel * (Math.abs(kurve) > 0.25 ? 0.62 : 1), frei <= 0 ? 0 : Math.sqrt(2 * 6 * frei));
    let tempo = w.tempo + Math.max(-14 * dt, Math.min(3 * dt, ziel - w.tempo));
    let weg = w.weg + tempo * dt;
    let p = stelle(s, weg);
    // Harte Zusage: lieber stehen als berühren. Wer schon anliegt, darf weg, aber der Wagen nicht näher heran.
    if (tempo > 0 && alle.some((h) => beruehrt(p, halb, h) && abstand(p, h) <= abstand(w, h))) {
      tempo = 0;
      weg = w.weg;
      p = stelle(s, weg);
    }
    return { ...w, ...p, weg: weg % s.laenge, tempo, lenk: Math.max(-1, Math.min(1, kurve * 1.4)), wartet: tempo < 0.2 ? w.wartet + dt : 0 };
  });

  const leute = v.leute.map((l) => {
    const s = GEHSTRECKEN[l.strecke]!;
    let schrecken = 0;
    if (spielerAuto && spielerAuto.tempo > 0.5) schrecken = Math.max(0, 1 - abstand(l, spielerAuto) / 5);
    // Kommt ein Auto auf den Gehweg, macht man einen Schritt zur Hausseite.
    const seite = l.seite + Math.max(-2.4 * dt, Math.min(2.4 * dt, (schrecken > 0 ? 0.55 : 0) - l.seite));
    const voraus = stelle(s, l.weg + 0.9);
    const imWeg = stoerer.some((h) => Math.hypot(h.x - voraus.x, h.z - voraus.z) < h.r + 0.55) ||
      v.leute.some((a) => a !== l && a.strecke === l.strecke && ((a.weg - l.weg + s.laenge) % s.laenge) < 0.9);
    const ziel = imWeg || schrecken > 0.25 ? 0 : l.ziel;
    const tempo = l.tempo + Math.max(-6 * dt, Math.min(3 * dt, ziel - l.tempo));
    const weg = l.weg + tempo * dt;
    const p = stelle(s, weg);
    // Die Hausseite liegt immer Richtung Blockmitte.
    const mx = (l.strecke === 0 || l.strecke === 1 ? 1 : -1) * 21;
    const mz = (l.strecke === 1 || l.strecke === 2 ? 1 : -1) * 21;
    const nx = -Math.sin(p.blick);
    const nz = Math.cos(p.blick);
    const zu = Math.sign(nx * (mx - p.x) + nz * (mz - p.z)) || 1;
    let [x, z] = [p.x + nx * zu * seite, p.z + nz * zu * seite];
    let nimm = true;
    // Auch ein Fußgänger läuft niemandem in die Beine.
    for (const h of stoerer) if (Math.hypot(h.x - x, h.z - z) < h.r + FIGUR_RADIUS && Math.hypot(h.x - x, h.z - z) < Math.hypot(h.x - l.x, h.z - l.z)) nimm = false;
    if (!nimm) [x, z] = [l.x, l.z];
    return { ...l, x, z, blick: p.blick, weg: nimm ? weg % s.laenge : l.weg, tempo: nimm ? tempo : 0, seite, staunt: Math.max(0, Math.max(l.staunt - dt, schrecken > 0.25 ? 1.2 : 0)) };
  });
  return { wagen, leute };
}

function abstand(a: Ort, b: Ort): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** Der Verkehr als Kästen: für die Figur ganze Wagen, fürs eigene Auto Wagen und Leute. */
export function wagenKaesten(v: Verkehr, um: Ort, weit = 9): Kasten[] {
  const k: Kasten[] = [];
  for (const w of v.wagen) {
    if (Math.abs(w.x - um.x) > weit || Math.abs(w.z - um.z) > weit) continue;
    const halb = WAGEN_HALB[w.art];
    const [c, s] = [Math.abs(Math.cos(w.blick)), Math.abs(Math.sin(w.blick))];
    k.push({ x: w.x, z: w.z, breite: 2 * (halb * c + HALB_BREIT * s), tiefe: 2 * (halb * s + HALB_BREIT * c), hoehe: 1.7 });
  }
  return k;
}
export function leuteKaesten(v: Verkehr, um: Ort, weit = 7): Kasten[] {
  return v.leute.filter((l) => abstand(l, um) < weit).map((l) => ({ x: l.x, z: l.z, breite: FIGUR_RADIUS * 1.6, tiefe: FIGUR_RADIUS * 1.6, hoehe: 1.7 }));
}
export const AUTO_KREIS = AUTO_RADIUS + 0.15;
