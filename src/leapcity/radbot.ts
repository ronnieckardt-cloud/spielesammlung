import { KEINE, SCHWERE, heldAmStart, type Eingabe, type Held } from './bewegung';
import { RADLADEN, RAD_ANFANG, neuesRad, radLandeOrt, radTakt, type RadWerte } from './rad';
import type { Sektion, Tor } from './radorte';
import { KUER_LEER, RADTRICKS, kuerTakt, malVon, passt, type Kuer, type TrickArt } from './tricks';

/** Testfahrer fürs Trial-Rad: beweist, dass jede Sektion und jede Dachlinie aufgeht — mit dem Rad, das man zuerst hat. */
const DT = 1 / 60;
const wickeln = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export type Fahrt = { geschafft: boolean; zeit: number; fuss: number; weit: number; /** So viele verschiedene Absprünge führen je Tor ans Ziel. */ spiel: number[]; warum?: string };
type Lage = { h: Held; uhr: { rest: number }; zeit: number; fuss: number };
const bild = (l: Lage, e: Eingabe, k: RadWerte) => { const r = radTakt(l.h, e, k, DT, l.uhr); l.h = r.h; l.zeit += DT; for (const q of r.ereignisse) if (q.was === 'fuss' || q.was === 'abgang') l.fuss += 1; return r.ereignisse; };
const hin = (h: Held, z: { x: number; z: number }, m = 1): Eingabe => { const [dx, dz] = [z.x - h.x, z.z - h.z]; const d = Math.hypot(dx, dz) || 1; return { ...KEINE, x: (dx / d) * m, z: (dz / d) * m }; };
const amTor = (h: Held, t: Tor) => h.modus === 'boden' && Math.hypot(h.x - t.x, h.z - t.z) < t.r && Math.abs(h.y - t.y) < 0.4;

/** Alle Absprünge aus dem Stand, die auf Höhe des Tors landen, ohne einen Fuß zu brauchen. */
export function absprünge(h: Held, t: Tor, k: RadWerte = RAD_ANFANG): { l: number; will: number; d: number }[] {
  const gut: { l: number; will: number; d: number }[] = [];
  const blick = Math.atan2(t.z - h.z, t.x - h.x);
  for (let l = 0.1; l <= 1.001; l += 0.1) for (let will = 0.2; will <= 1.001; will += 0.1) {
    const o = radLandeOrt({ ...h, blick, ladung: l, rad: { ...h.rad!, steh: true, halt: 0 } }, hin(h, t, will), k);
    if (o && !o.fuss && Math.abs(o.y - t.y) < 0.2) gut.push({ l, will, d: Math.hypot(o.x - t.x, o.z - t.z) });
  }
  return gut.sort((a, b) => a.d - b.d);
}
export function sektionFahren(s: Sektion, k: RadWerte = RAD_ANFANG, hoechstens = 120, /** Nimmt an jedem Tor den soundsovielten passenden Absprung. */ nr = 0): Fahrt {
  const l: Lage = { h: heldAmStart({ ...s.start, blick: s.blick, modus: 'boden', rad: neuesRad() }), uhr: { rest: 0 }, zeit: 0, fuss: 0 };
  const spiel: number[] = [];
  for (let i = 0; i < s.tore.length; i++) {
    const t = s.tore[i]!;
    const warum = `Tor ${i + 1}`;
    for (let n = 0; n < 40 && l.h.rad!.halt > 0; n++) bild(l, KEINE, k);
    // Erst drehen, dann laden: So stimmt die Richtung, ehe die Kraft stimmt.
    const drehen = (z: { x: number; z: number }) => { for (let n = 0; n < 90 && Math.abs(wickeln(Math.atan2(z.z - l.h.z, z.x - l.h.x) - l.h.blick)) > 0.3; n++) bild(l, hin(l.h, z, 0.3), k); for (let n = 0; n < 30 && Math.hypot(l.h.vx, l.h.vz) > 0.15; n++) bild(l, KEINE, k); };
    drehen(t);
    const wahl = absprünge(l.h, t, k);
    spiel.push(wahl.length);
    const w = wahl[Math.min(nr, wahl.length - 1)];
    if (!w) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel, warum: `${warum}: kein Absprung` };
    for (let n = 0; n < 90 && (l.h.ladung < w.l - 0.5 * (DT / RADLADEN) || n === 0); n++) bild(l, { ...hin(l.h, t, w.will), knopf: true }, k);
    bild(l, hin(l.h, t, w.will), k);
    for (let n = 0; n < 200 && l.h.modus === 'luft'; n++) bild(l, hin(l.h, t, w.will), k);
    for (let n = 0; n < 20; n++) bild(l, KEINE, k);
    // Lange Hindernisse: den Rest rollt man bis ans Ende.
    for (let n = 0; n < 240 && !amTor(l.h, t); n++) { bild(l, hin(l.h, t, 0.28), k); if (l.h.y < t.y - 0.6) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel, warum: `${warum}: heruntergefallen` }; }
    for (let n = 0; n < 20; n++) bild(l, KEINE, k);
    if (!amTor(l.h, t)) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel, warum: `${warum}: nicht erreicht` };
    if (l.zeit > hoechstens) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel, warum: 'zu langsam' };
  }
  return { geschafft: true, zeit: l.zeit, fuss: l.fuss, weit: s.tore.length, spiel };
}
/** Fährt eine Dachlinie: rollen, vor jeder Stufe hinauf rechtzeitig laden, am Ende vom Brett ins Kissen. */
export function linieFahren(s: Sektion, oben: { x: number; y: number; z: number }, huerden: readonly { x: number; y0: number; y1: number; z: number }[], k: RadWerte = RAD_ANFANG): Fahrt {
  const l: Lage = { h: heldAmStart({ ...oben, blick: s.tore[0]!.blick, modus: 'boden', rad: neuesRad() }), uhr: { rest: 0 }, zeit: 0, fuss: 0 };
  for (let i = 0; i < s.tore.length; i++) {
    const t = s.tore[i]!;
    const letzt = i === s.tore.length - 1;
    for (let n = 0; ; n++) {
      if (letzt ? Math.hypot(l.h.x - t.x, l.h.z - t.z) < t.r && Math.abs(l.h.y - t.y) < 0.5 && l.h.modus === 'boden' : amTor(l.h, t)) break;
      if (n > 900 || l.h.y < Math.min(t.y, i ? s.tore[i - 1]!.y : oben.y) - 2.5 && !letzt || (letzt && l.h.y < t.y - 1)) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel: [], warum: `Tor ${i + 1} bei ${l.h.x.toFixed(1)}, ${l.h.y.toFixed(1)}, ${l.h.z.toFixed(1)}` };
      const [c, q] = [Math.cos(l.h.blick), Math.sin(l.h.blick)];
      const v = Math.hypot(l.h.vx, l.h.vz);
      // Was im Weg liegt oder höher anfängt, verlangt einen Sprung. Geladen wird so spät, dass er oben auf der Stufe endet.
      let knopf = false;
      const zeitHoch = radLandeOrt({ ...l.h, ladung: Math.max(l.h.ladung, 0.12) }, hin(l.h, t, 0.55), k);
      const vorn = (d: number) => huerden.some((o) => { const [dx, dz] = [o.x - l.h.x, o.z - l.h.z]; const a = dx * c + dz * q; return a > -0.4 && a < d && Math.abs(-dx * q + dz * c) < 1.2 && o.y1 > l.h.y + 0.1 && o.y0 < l.h.y + 1.8; });
      if (l.h.modus === 'boden' && !letzt) { if (l.h.gedrueckt) knopf = !(zeitHoch && !zeitHoch.fuss && zeitHoch.y > l.h.y + 0.15) && vorn(9) && l.h.ladung < 1; else knopf = vorn(1.6 + v * 0.75); }
      bild(l, { ...hin(l.h, t, letzt ? (l.h.modus === 'luft' ? 0.1 : 0.42) : 0.55), knopf }, k);
      if (l.zeit > 120) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel: [], warum: 'zu langsam' };
    }
  }
  return { geschafft: true, zeit: l.zeit, fuss: l.fuss, weit: s.tore.length, spiel: [] };
}
export const SPRUNGHOCH = (l: number, k: RadWerte = RAD_ANFANG) => ((5.6 + 5.8 * l) ** 2 * k.sprung) / (2 * SCHWERE);

/** Fährt eine Rennstrecke: immer auf den nächsten Ring zu, vor Stufen ein Hüpfer. */
export function rennenFahren(start: { x: number; y: number; z: number }, ringe: readonly { x: number; y: number; z: number }[], k: RadWerte = RAD_ANFANG): Fahrt {
  const l: Lage = { h: heldAmStart({ ...start, blick: Math.atan2(ringe[0]!.z - start.z, ringe[0]!.x - start.x), modus: 'boden', rad: neuesRad() }), uhr: { rest: 0 }, zeit: 0, fuss: 0 };
  let steht = 0;
  let aus = 0;
  for (let i = 0; i < ringe.length; i++) {
    const t = ringe[i]!;
    for (let n = 0; Math.hypot(l.h.x - t.x, l.h.z - t.z) > 4.6; n++) {
      if (n > 1800) return { geschafft: false, zeit: l.zeit, fuss: l.fuss, weit: i, spiel: [], warum: `Ring ${i + 1} bei ${l.h.x.toFixed(0)}, ${l.h.y.toFixed(1)}, ${l.h.z.toFixed(0)}` };
      const v = Math.hypot(l.h.vx, l.h.vz);
      steht = v < 2 && l.zeit > 1.2 ? steht + DT : 0;
      // Hängt er fest, weicht er kurz zur Seite aus — wie jeder, der eine Laterne trifft.
      if (steht > 0.35) { aus = aus > 0 ? -0.7 : 0.7; steht = 0; }
      aus = Math.abs(aus) < 0.01 ? 0 : aus - Math.sign(aus) * DT;
      const e = hin(l.h, t);
      const w = aus * 2.6;
      bild(l, { ...e, x: e.x * Math.cos(w) - e.z * Math.sin(w), z: e.x * Math.sin(w) + e.z * Math.cos(w) }, k);
    }
  }
  return { geschafft: true, zeit: l.zeit, fuss: l.fuss, weit: ringe.length, spiel: [] };
}

/**
 * Vierzig Sekunden Show auf freiem Platz. `klug`: wechselt die Tricks, hält den Topf mit Hüpfern offen und löst ihn rechtzeitig ein.
 * `stur`: immer derselbe Trick. Daran sind die Marken geeicht.
 */
export function radkuerLauf(ort: { x: number; y: number; z: number }, art: 'klug' | 'stur', k: RadWerte = RAD_ANFANG, dauer = 40): { punkte: number; spruenge: number; stuerze: number } {
  const l: Lage = { h: heldAmStart({ ...ort, modus: 'boden', rad: neuesRad() }), uhr: { rest: 0 }, zeit: 0, fuss: 0 };
  let kuer: Kuer = KUER_LEER;
  let [punkte, spruenge, stuerze, w, nr] = [0, 0, 0, 0, 0];
  let alt = 'boden';
  const FOLGE: TrickArt[] = ['rueck', 'griff', 'cork', 'schraube', 'salto'];
  while (l.zeit < dauer || (l.zeit < dauer + 7 && kuer.teile.length)) {
    const h = l.h;
    // Immer im Kreis um den Mittelpunkt, damit er auf dem Platz bleibt.
    const ab = Math.hypot(h.x - ort.x, h.z - ort.z);
    w += DT * 0.9;
    const ziel = ab > 7 ? { x: ort.x, z: ort.z } : { x: h.x + Math.cos(w) * 5, z: h.z + Math.sin(w) * 5 };
    const ende = l.zeit > dauer - 1.3;
    const einloesen = art === 'klug' && malVon(kuer) >= 5;
    const knopf = h.modus === 'boden' && !ende && !einloesen && (h.ladung < 0.98 || !h.gedrueckt);
    const er = bild(l, { ...hin(h, ziel, 0.6), knopf }, k);
    if (alt === 'boden' && l.h.modus === 'luft') spruenge++;
    alt = l.h.modus;
    const lande = l.h.modus === 'luft' ? radLandeOrt(l.h, KEINE, k) : null;
    let druck: { art: TrickArt; seite: number } | null = null;
    if (lande && !kuer.trick) { const wahl = art === 'stur' ? 'griff' : [...FOLGE.slice(nr % 5), ...FOLGE.slice(0, nr % 5)].find((q) => passt(q, lande.zeit - 0.06, RADTRICKS)); if (wahl && passt(wahl, lande.zeit - 0.06, RADTRICKS)) { druck = { art: wahl, seite: 1 }; nr = FOLGE.indexOf(wahl) + 1; } }
    const kt = kuerTakt(kuer, l.h, { druck, bewegt: er.map((q) => q.was) }, DT, RADTRICKS);
    kuer = kt.k;
    for (const q of kt.ereignisse) { if (q.was === 'gezaehlt') punkte += q.punkte; if (q.was === 'sturz') stuerze++; }
  }
  return { punkte, spruenge, stuerze };
}
