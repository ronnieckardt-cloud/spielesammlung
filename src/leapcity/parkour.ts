import { grund } from './stadt';

/**
 * Die Parcours — reine Daten. Sechs Bahnen mit Mauern, Podesten und Reckstangen, wie sie in jeder Parkour-Anlage stehen. `dinge.ts` stellt sie in die Stadt,
 * `auftrag.ts` macht eine Aufgabe daraus, und `parkour.test.ts` läuft jede ab.
 *
 * Eine Bahn ist eine Gerade: `u` zählt die Meter vom Mittelpunkt aus in Laufrichtung.
 */
export type Teilart = 'block' | 'stein' | 'reck';
/** `h`: Oberkante. `t`: wie tief es in Laufrichtung ist. Über einen `block` muss man hinüber, auf einem `stein` landen, am `reck` schwingen. */
export type Parcoursteil = { art: Teilart; u: number; h: number; t: number };
const B = (u: number, h: number, t = 0.5): Parcoursteil => ({ art: 'block', u, h, t });
const S = (u: number, h: number, t = 2.4): Parcoursteil => ({ art: 'stein', u, h, t });
const R = (u: number, h = 3.1): Parcoursteil => ({ art: 'reck', u, h, t: 0.1 });
export type ParcoursBau = { id: string; name: string; x: number; z: number; w: number; schwer: 1 | 2 | 3; teile: readonly Parcoursteil[] };
/** Halbe Länge einer Bahn: So weit vor der Mitte ist der Start, so weit dahinter das Ziel. */
export const HALB = 36;
export const BREIT = 4.4;
export const RECKBREIT = 3.2;
export const PARCOURSBAU: readonly ParcoursBau[] = [
  { id: 'h-0', name: 'Ackerwand', x: 100, z: 151, w: Math.PI / 2, schwer: 1, teile: [B(-27, 0.75), B(-19, 1.05), B(-11, 0.65, 1.5), S(-1, 1.1, 5), B(9, 1.05), B(17, 1.35), B(27, 2.2, 1)] },
  { id: 'h-1', name: 'Hinterhof', x: 25, z: 91, w: Math.PI / 2, schwer: 1, teile: [B(-28, 1.05), B(-20, 1.45), R(0), B(20, 1.05), B(28, 2.5, 1.1)] },
  { id: 'h-2', name: 'Schlosshof', x: 151, z: -68, w: 2.749, schwer: 2, teile: [B(-28, 1, 2.2), B(-20, 1.3), B(-11, 3, 1.2), R(6), B(24, 0.8), B(30, 1.3)] },
  { id: 'h-3', name: 'Trittsteine', x: -245, z: -89, w: Math.PI / 2, schwer: 2, teile: [S(-27, 1), S(-19, 1), S(-11, 1), B(-2, 1.3), S(8, 1.3), S(16, 1.3), B(27, 2.6, 1)] },
  { id: 'h-4', name: 'Am Graben', x: -20, z: -209, w: 0.196, schwer: 3, teile: [B(-29, 1.5), R(-14), B(3, 3.6, 1.2), S(12, 1.6), S(20, 1.6), B(29, 1.05)] },
  { id: 'h-5', name: 'Traceur', x: -212, z: 238, w: 2.356, schwer: 3, teile: [B(-29, 1.05), B(-23, 1.45), B(-16, 2.8, 1), S(-6, 1.6, 2), R(10), B(27, 3.8, 1.2)] },
];
/** Vom Lauf zur Welt: Meter entlang der Bahn und quer dazu. */
export const bahnOrt = (p: ParcoursBau, u: number, v = 0) => { const [c, s] = [Math.cos(p.w), Math.sin(p.w)]; const [x, z] = [p.x + u * c - v * s, p.z + u * s + v * c]; return { x, y: grund(x, z), z }; };
export const aufBahn = (p: ParcoursBau, x: number, z: number): [number, number] => { const [c, s] = [Math.cos(p.w), Math.sin(p.w)]; return [(x - p.x) * c + (z - p.z) * s, -(x - p.x) * s + (z - p.z) * c]; };

/** Was in der Stadt steht: Blöcke zum Anfassen, die Pfosten der Recks und ihre Stangen. */
export type Parcoursding = { art: 'block' | 'pfosten'; x: number; z: number; w: number; b: number; t: number; y0: number; y1: number; ton: number };
export function parcoursTeile(): Parcoursding[] {
  return PARCOURSBAU.flatMap((p, nr) => p.teile.flatMap((q): Parcoursding[] => {
    if (q.art === 'reck') return [-1, 1].map((s) => { const o = bahnOrt(p, q.u, s * (RECKBREIT / 2 + 0.05)); return { art: 'pfosten', x: o.x, z: o.z, w: p.w, b: 0.14, t: 0.14, y0: o.y, y1: o.y + q.h + 0.12, ton: nr }; });
    const o = bahnOrt(p, q.u);
    // Die lange Seite steht quer zur Bahn.
    return [{ art: 'block', x: o.x, z: o.z, w: p.w + Math.PI / 2, b: q.art === 'stein' ? 3 : BREIT, t: q.t, y0: o.y - 0.4, y1: o.y + q.h, ton: q.art === 'stein' ? 1 : 0 }];
  }));
}
export const parcoursRecks = () => PARCOURSBAU.flatMap((p, nr) => p.teile.filter((q) => q.art === 'reck').map((q) => { const o = bahnOrt(p, q.u, -RECKBREIT / 2); return { x: o.x, y: o.y + q.h, z: o.z, ax: -Math.sin(p.w), az: Math.cos(p.w), lang: RECKBREIT, ton: nr }; }));

/** Hin und zurück: An der Wendelinie dreht Flo um und nimmt alles noch einmal, zuletzt kommt die Startlinie. */
export type Tor = { art: Teilart | 'wende' | 'ziel'; x: number; y: number; z: number; u: number; t: number };
export type Parcours = { id: string; name: string; bau: ParcoursBau; start: { x: number; y: number; z: number }; blick: number; tore: readonly Tor[]; gold: number; schwer: 1 | 2 | 3 };
/** Goldzeiten: ein sauberer Lauf des Testspielers mit ÜBER, plus ein wenig Luft. Wer nur darüberklettert, kommt auf Silber oder Bronze. */
const GOLD: Record<string, number> = { 'h-0': 13, 'h-1': 19, 'h-2': 19, 'h-3': 19, 'h-4': 21, 'h-5': 20 };
export const PARCOURS: readonly Parcours[] = PARCOURSBAU.map((p) => ({
  id: p.id, name: p.name, bau: p, start: bahnOrt(p, -HALB), blick: p.w, schwer: p.schwer, gold: GOLD[p.id]!,
  tore: ((hin: Tor[]): Tor[] => [...hin, { art: 'wende', ...bahnOrt(p, HALB), u: HALB, t: 1 }, ...[...hin].reverse(), { art: 'ziel', ...bahnOrt(p, -HALB), u: -HALB, t: 1 }])(p.teile.map((q): Tor => { const o = bahnOrt(p, q.u); return { art: q.art, x: o.x, y: o.y + q.h, z: o.z, u: q.u, t: q.t }; })),
}));
/** Hat Flo dieses Tor eben genommen? */
export function torGenommen(p: Parcours, tor: Tor, h: { x: number; y: number; z: number; modus: string }): boolean {
  const [u, v] = aufBahn(p.bau, h.x, h.z);
  const du = Math.abs(u - tor.u);
  switch (tor.art) {
    case 'wende': case 'ziel': return Math.sign(tor.u) * (u - tor.u) > -0.5 && Math.abs(v) < 5;
    case 'reck': return h.modus === 'stange' && du < 3 && Math.abs(v) < 3;
    case 'stein': return h.modus === 'boden' && du < tor.t / 2 + 0.4 && Math.abs(v) < 2 && h.y > tor.y - 0.15;
    case 'block': return du < tor.t / 2 + 0.75 && Math.abs(v) < BREIT / 2 + 0.6 && h.y > tor.y - 0.45 && h.y < tor.y + 2.4;
  }
}
