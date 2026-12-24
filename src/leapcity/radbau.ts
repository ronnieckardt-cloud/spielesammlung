import { HAEUSER, dachHoehe, grund, welt, type Haus } from './stadt';

/**
 * Was für das Trial-Rad in Weimar steht — reine Daten. `dinge.ts` stellt die Hindernisse in die Stadt, `radorte.ts` macht Aufgaben daraus.
 * Alles ist zum Drauffahren gebaut und trägt genau da, wo man es sieht.
 */
export type RadDing = 'palette' | 'container' | 'trommel' | 'balken' | 'rampe' | 'podest' | 'reifen' | 'kissen' | 'stein' | 'rohr' | 'kiste' | 'mauer';
/** Art, Lage entlang und quer, Höhe der Oberseite, dazu Drehung und Maße. `bis`: Das Tor steht nicht in der Mitte, sondern an diesem Ende. */
export type Bauteil = { art: RadDing; u: number; v: number; h: number; w?: number; b?: number; t?: number; bis?: 1 | -1; /** Nur Beiwerk, kein Tor. */ deko?: boolean };
const T = (art: RadDing) => (u: number, v: number, h: number, o: Omit<Bauteil, 'art' | 'u' | 'v' | 'h'> = {}): Bauteil => ({ art, u, v, h, ...o });
const [pal, con, tro, bal, pod, rei, ste, roh, kis, mau] = [T('palette'), T('container'), T('trommel'), T('balken'), T('podest'), T('reifen'), T('stein'), T('rohr'), T('kiste'), T('mauer')];

/** Trial-Sektionen: Start am Boden links, dann von Tor zu Tor, ohne einen Fuß abzusetzen. */
export type SektionBau = { id: string; name: string; x: number; z: number; w: number; start: [number, number]; schwer: 1 | 2 | 3; teile: Bauteil[] };
export const SEKTIONSBAU: readonly SektionBau[] = [
  { id: 't-0', name: 'Palettenparade', x: 95, z: -97, w: 2.62, start: [-11, -2], schwer: 1, teile: [pal(-8.2, -2, 0.45), pal(-5.6, -2, 0.6), pod(-2.4, -2, 0.9), rei(0.6, -1.7, 0.75), pod(3.6, -2, 0.9), pod(7.2, -1.4, 1.2), pal(7.4, 2, 0.9), pal(4.4, 2.2, 0.6), pod(1.2, 2.2, 1), pod(-2.6, 2.2, 1.2)] },
  { id: 't-1', name: 'Kistenwalzer', x: -37, z: 179, w: 0, start: [-11, -2], schwer: 1, teile: [kis(-8.2, -2, 1), kis(-5.6, -1.4, 1), kis(-3.1, -2.2, 1), bal(1, -2, 1, { b: 4.6, bis: 1 }), kis(5.6, -1.6, 1), pod(8.4, 0.2, 1.4), kis(5.9, 2.2, 1), kis(3.3, 2.4, 1), bal(-0.8, 2.2, 1.2, { b: 4.6, bis: -1 }), pod(-6, 2, 1.6)] },
  { id: 't-2', name: 'Himmelsleiter', x: -58, z: -148, w: 0, start: [-11, -2], schwer: 2, teile: [pod(-8, -2, 0.9), pod(-5, -2, 1.7), pod(-1.9, -2, 2.5), pod(1.3, -2, 3.3), bal(5.2, -1.4, 3.3, { b: 4.2, bis: 1 }), pod(8.8, 1, 2.6), pod(5.6, 2.3, 1.8), tro(2.8, 2.3, 1), pod(-0.2, 2.2, 1.9), pod(-3.6, 2.2, 2.8)] },
  { id: 't-3', name: 'Trommelwirbel', x: 74, z: 35, w: 2.62, start: [-11, -2], schwer: 2, teile: [tro(-8.4, -2, 1), tro(-5.7, -1.2, 1), tro(-3, -2.2, 1), tro(-0.2, -1.4, 2), bal(3.6, -2, 2, { b: 4, bis: 1 }), tro(7.8, -1, 1), rei(8.6, 1.8, 0.75), tro(5.8, 2.3, 2), kis(2.8, 2, 1), tro(0, 2.2, 1), tro(-2.8, 2.2, 2)] },
  { id: 't-4', name: 'Containerhafen', x: -301, z: -160, w: 2.09, start: [-11.3, -2.2], schwer: 2, teile: [pal(-8.9, -2.2, 0.75), pod(-6.6, -2.2, 1.5), con(-1.6, -2.2, 2.5, { bis: 1 }), pod(4.4, -2.4, 3.2), con(8.6, -0.4, 2.5, { w: 1.571, bis: 1 }), rei(5.2, 2.6, 1.5), tro(2.6, 2.4, 1), pod(-0.4, 2.3, 1.9), con(-5.8, 2.4, 2.5, { bis: -1 })] },
  { id: 't-5', name: 'Ilmfelsen', x: 125, z: 125, w: 0, start: [-14, -2], schwer: 2, teile: [ste(-11, -2, 0.8), ste(-8, -1.3, 1.2), ste(-5, -2.3, 0.9, { w: 0.4 }), mau(-0.9, -2, 1.5, { b: 4.6, bis: 1 }), ste(3.6, -1.6, 2.2), ste(6.8, -2.2, 1.5, { w: 0.7 }), ste(10.2, -1, 2.4), ste(11, 2.1, 1.6), bal(7, 2.3, 1.6, { b: 4.4, bis: -1 }), ste(2.6, 2.2, 0.9, { w: 0.5 }), ste(-0.6, 2.2, 1.9), ste(-3.8, 2.2, 2.7)] },
  { id: 't-6', name: 'Rohbau', x: -232, z: -124, w: 0.26, start: [-11, -2], schwer: 3, teile: [pal(-8.4, -2, 0.9), roh(-5, -2, 1.5, { bis: 1 }), roh(-0.8, -2, 3, { bis: 1 }), kis(3, -1.6, 2), bal(6.4, -2.2, 2.6, { b: 3.6, t: 0.55, bis: 1 }), pod(9.4, 0.6, 3.4), kis(6.4, 2.2, 2), roh(3, 2.3, 1.5, { bis: -1 }), kis(-0.6, 2.4, 1), pal(-3.2, 2, 0.45), kis(-5.8, 2.3, 2)] },
  { id: 't-7', name: 'Null Fehler', x: 308, z: -274, w: 2.09, start: [-11, -2], schwer: 3, teile: [kis(-8.2, -2, 1), kis(-5.6, -1.2, 2), kis(-2.8, -2.2, 3), bal(0.8, -1.6, 3.4, { b: 3.8, t: 0.5, bis: 1 }), kis(5, -2.2, 2), pod(8.2, -1, 3.8, { b: 1.6, t: 1.6 }), kis(8.8, 2.2, 2), tro(5.6, 2.3, 1), kis(2.6, 1.6, 2), bal(-1.4, 2.4, 2.4, { b: 4, t: 0.5, bis: -1 }), kis(-5.6, 2, 3), pod(-8.6, 2.2, 3.9, { b: 1.6, t: 1.6 })] },
];
const MASSE: Record<RadDing, [number, number]> = { palette: [1.4, 1.2], container: [6, 2.4], trommel: [1.5, 1.5], balken: [5, 0.7], rampe: [3.4, 2], podest: [2.4, 1.8], reifen: [1.2, 1.2], kissen: [9, 7], stein: [2.1, 1.8], rohr: [3, 1.5], kiste: [1.1, 1.1], mauer: [5, 0.7] };
export type Gestellt = { art: RadDing; x: number; z: number; w: number; b: number; t: number; y0: number; y1: number; ton: number };
const gestellt = (p: Bauteil, x: number, z: number, w: number, boden: number, ton: number): Gestellt => { const [b, t] = MASSE[p.art]; return { art: p.art, x, z, w, b: p.b ?? b, t: p.t ?? t, y0: p.art === 'balken' ? boden + p.h - 0.2 : boden, y1: boden + p.h, ton }; };
/** Ein Teil einer Sektion, in die Stadt gestellt. */
export function teilOrt(s: SektionBau, p: Bauteil, ton = 0): Gestellt { const [c, q] = [Math.cos(s.w), Math.sin(s.w)]; const [x, z] = [s.x + p.u * c - p.v * q, s.z + p.u * q + p.v * c]; return gestellt(p, x, z, s.w + (p.w ?? 0), grund(x, z), p.art === 'balken' ? 0 : p.art === 'podest' && ton === 3 ? 4 : ton); }

/**
 * Dachlinien: Stege auf den Firsten einer Häuserzeile, am Ende ein Sprungbrett über die Traufe und unten ein Landekissen.
 * `seite`: wohin das Sprungbrett zeigt; `huerden`: Häuser, auf deren Steg etwas im Weg steht.
 */
export type LinieBau = { id: string; name: string; haeuser: readonly number[]; seite: 1 | -1; huerden: readonly number[]; auf: 1 | -1; /** Das Kissen rückt so weit die Straße entlang. */ schub?: number };
export const LINIENBAU: readonly LinieBau[] = [
  { id: 'l-0', name: 'Vorwerkslinie', haeuser: [162, 163, 164, 169], seite: -1, huerden: [163], auf: 1 },
  { id: 'l-1', name: 'Über Schillers Straße', haeuser: [353, 352, 351, 350], seite: -1, huerden: [352, 351], auf: -1 },
  { id: 'l-2', name: 'Grabenlinie', haeuser: [192, 193, 194, 195, 196], seite: -1, huerden: [193, 195], auf: -1, schub: -1.6 },
  { id: 'l-3', name: 'Wielands Abfahrt', haeuser: [266, 265, 264, 263], seite: 1, huerden: [266, 265], auf: 1 },
];
export const LINIENHAEUSER: ReadonlySet<number> = new Set(LINIENBAU.flatMap((l) => l.haeuser));
/** So hoch liegt der Steg über dem First. */
const UEBER = 0.14;
export const linienhaus = (nr: number): Haus => HAEUSER.find((h) => h.nr === nr)!;
/** In welche Richtung die Linie über dieses Haus läuft: 1 = mit seiner eigenen Längsrichtung. */
export function laufrichtung(l: LinieBau, i: number): 1 | -1 { const [a, b] = i + 1 < l.haeuser.length ? [linienhaus(l.haeuser[i]!), linienhaus(l.haeuser[i + 1]!)] : [linienhaus(l.haeuser[i - 1]!), linienhaus(l.haeuser[i]!)]; const h = linienhaus(l.haeuser[i]!); return (b.x - a.x) * h.c + (b.z - a.z) * h.s > 0 ? 1 : -1; }
/** Wo der Steg über ein Haus läuft: von Naht zu Naht, denn die Firste der Nachbarn sind seitlich versetzt. */
export function steg(l: LinieBau, i: number): { ax: number; az: number; bx: number; bz: number; y: number } {
  const ende = (n: number, v: number) => { const h = linienhaus(l.haeuser[n]!); return welt(h, laufrichtung(l, n) * v * (h.b / 2), 0); };
  const mitte = (n: number): readonly [number, number] => { const [p, q] = [ende(n, 1), ende(n + 1, -1)]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const h = linienhaus(l.haeuser[i]!);
  const [ax, az] = i ? mitte(i - 1) : ende(0, -1);
  const [bx, bz] = i + 1 < l.haeuser.length ? mitte(i) : [h.x, h.z];
  return { ax, az, bx, bz, y: dachHoehe(h, 0, 0) + UEBER };
}
export function linieTeile(l: LinieBau): Gestellt[] {
  const e: Gestellt[] = [];
  l.haeuser.forEach((nr, i) => {
    const h = linienhaus(nr);
    const { ax, az, bx, bz, y } = steg(l, i);
    const w = Math.atan2(bz - az, bx - ax);
    const letzt = i === l.haeuser.length - 1;
    const lang = Math.hypot(bx - ax, bz - az) - 0.3 + (letzt ? 0.8 : 0);
    const auf = (m: number) => [ax + Math.cos(w) * (0.15 + lang * m), az + Math.sin(w) * (0.15 + lang * m)] as const;
    e.push({ art: 'balken', x: auf(0.5)[0], z: auf(0.5)[1], w, b: lang, t: 0.95, y0: y - 0.2, y1: y, ton: 1 });
    if (l.huerden.includes(nr)) { const [x, z] = auf(letzt ? 0.42 : 0.56); e.push({ art: 'palette', x, z, w, b: 1.3, t: 0.95, y0: y, y1: y + 0.5, ton: 0 }); }
    if (!letzt) return;
    // Auf dem letzten Haus endet der Steg in der Mitte, dort biegt das Sprungbrett ab.
    const wh = Math.atan2(h.s, h.c);
    const brett = h.t / 2 + 1.6;
    const [x, z] = welt(h, 0, l.seite * (brett / 2 - 0.45));
    e.push({ art: 'balken', x, z, w: wh + (l.seite * Math.PI) / 2, b: brett, t: 1.7, y0: y - 0.2, y1: y, ton: 2 });
    const [kx, kz] = welt(h, l.schub ?? 0, l.seite * (h.t / 2 + 6.6));
    e.push({ art: 'kissen', x: kx, z: kz, w: wh + Math.PI / 2, b: 8, t: 8, y0: grund(kx, kz), y1: grund(kx, kz) + 1.7, ton: 0 });
  });
  return e;
}
/** Hier steht Koljas Bauaufzug: unten an der Wand des ersten Hauses, oben am Anfang des Stegs. */
export function aufzug(l: LinieBau): { unten: { x: number; y: number; z: number }; oben: { x: number; y: number; z: number }; blick: number; w: number } {
  const h = linienhaus(l.haeuser[0]!);
  const r = laufrichtung(l, 0);
  const lx = -r * (h.b / 2 - 1.3);
  const [ux, uz] = welt(h, lx, l.auf * (h.t / 2 + 1.5));
  const s = steg(l, 0);
  const blick = Math.atan2(s.bz - s.az, s.bx - s.ax);
  return { unten: { x: ux, y: grund(ux, uz), z: uz }, oben: { x: s.ax + Math.cos(blick) * 1.3, y: s.y, z: s.az + Math.sin(blick) * 1.3 }, blick, w: Math.atan2(h.s, h.c) + (l.auf < 0 ? Math.PI : 0) };
}

/** Rampen für die Shows: Absprung und Landung, dazwischen Luft. */
export type RampeBau = { x: number; z: number; w: number; /** Lichte Weite zwischen den Rampen. */ weit: number; h: number; tisch?: boolean };
export const RAMPENBAU: readonly RampeBau[] = [
  { x: 0, z: 2.6, w: 0, weit: 3, h: 1.1, tisch: true }, { x: -268, z: 7, w: 0.2, weit: 4.6, h: 1.5 }, { x: -268, z: -9, w: -0.2, weit: 3, h: 1.1, tisch: true }, { x: -34, z: 192, w: 0.26, weit: 4, h: 1.4 },
  { x: -285, z: -146, w: 0.3, weit: 4.6, h: 1.5 }, { x: 98, z: -84, w: 1.57, weit: 3, h: 1.1, tisch: true }, { x: 179, z: 60, w: 1.57, weit: 5, h: 1.6 },
];
export function rampenTeile(r: RampeBau): Gestellt[] {
  const lang = r.h * 2.6;
  const [c, s] = [Math.cos(r.w), Math.sin(r.w)];
  const d = r.weit / 2 + lang / 2;
  const e: Gestellt[] = [-1, 1].map((v) => { const [x, z] = [r.x + c * d * v, r.z + s * d * v]; const y = grund(x, z); return { art: 'rampe', x, z, w: v < 0 ? r.w : r.w + Math.PI, b: lang, t: 2.2, y0: y, y1: y + r.h, ton: 0 }; });
  if (r.tisch) { const y = grund(r.x, r.z); e.push({ art: 'podest', x: r.x, z: r.z, w: r.w, b: r.weit, t: 2.2, y0: y, y1: y + r.h, ton: 3 }); }
  return e;
}
export const radTeile = (): Gestellt[] => [...SEKTIONSBAU.flatMap((s) => s.teile.map((p, i) => teilOrt(s, p, i % 5))), ...LINIENBAU.flatMap(linieTeile), ...RAMPENBAU.flatMap(rampenTeile)];
