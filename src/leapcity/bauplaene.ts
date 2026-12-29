import type { Ding } from './dinge';
import type { Haus } from './stadt';

/**
 * Grundrisse der Häuser, in die man hineingehen kann — rein, keine Abhängigkeit. `raeume.ts` setzt daraus die Welt zusammen.
 *
 * Hier stehen nur **Zimmer, Türen und Durchbrüche**. Die Mauern rechnet `mauern` selbst aus: Überall, wo kein Zimmer ist, ist Stein. So kann
 * keine Wand vergessen werden, und jede Tür ist wirklich offen.
 */
export const RAEUME = ['saal', 'goethe', 'schloss', 'rathaus', 'atrium', 'garten', 'schiller', 'theater', 'jakob', 'gerber'] as const;
export type RaumId = (typeof RAEUME)[number];
/** Die Häuser liegen in einer Reihe weit im Osten, alle 400 Meter eins. */
export const ABSTAND = 400;
export const mitteVon = (r: RaumId): readonly [number, number] => [1200, RAEUME.indexOf(r) * ABSTAND];

export type Fenster = { /** Wand, in der es sitzt: Richtung nach draußen. */ nx: number; nz: number; x: number; z: number; b: number; y0: number; y1: number };
export type Tuer = { x: number; z: number; /** Läuft die Wand in x-Richtung, geht man in z hindurch. */ quer: boolean; b: number; h: number; y: number };
export type Zimmer = { id: string; raum: RaumId; name: string; x0: number; x1: number; z0: number; z1: number; y: number; h: number };
/** Ein Möbelstück: für die Bewegung ein Ding, fürs Bild ein Name. */
export type Moebel = Ding & { stueck: string; w: number };
export type Kiste = { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number };
/** Fest eingebaut, aber keine Mauer: Emporen, Podeste, Brücken. `stoff` sagt dem Bild, woraus. */
export type Einbau = Kiste & { raum: RaumId; zimmer: string; stoff: string };
export type Plan = {
  raum: RaumId;
  /** Kennung, Name, x0, x1, z0, z1, Fußboden, Höhe. */
  zimmer: readonly (readonly [string, string, number, number, number, number, number, number])[];
  /** x, z, quer, Breite, Fußboden, Höhe. */
  tueren: readonly (readonly [number, number, boolean, number, number, number])[];
  /** Richtung nach draußen, Ort, Breite, Unter- und Oberkante. */
  fenster: readonly (readonly [number, number, number, number, number, number, number])[];
  /** Durchbrüche in Decken und Wänden. */
  leer?: readonly Kiste[];
  einbau?: readonly (readonly [string, string, number, number, number, number, number, number])[];
  moebel: (g: Stellen) => void;
};
export type Stellen = {
  /** Stück, Ort, Breite, Tiefe, Fußboden, Höhe, wohin es schaut (die Breite liegt quer dazu); `fest` heißt: darüber wird nicht geklettert. */
  stueck: (name: string, x: number, z: number, b: number, t: number, y: number, h: number, w?: number, fest?: boolean) => void;
  /** Treppe: Mitte, Länge, Breite, Richtung des Anstiegs, von, bis. */
  stiege: (name: string, x: number, z: number, lang: number, breit: number, w: number, y0: number, y1: number) => void;
  /** Ein Tuch, das hochwirft. */
  feder: (name: string, x: number, z: number, b: number, t: number, y: number, h: number) => void;
};
/** Halbe Dicke der Wand zwischen zwei Zimmern. */
export const HALB = 0.2;
const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Haus => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, b: x1 - x0, t: z1 - z0, c: 1, s: 0, nr: -1, y0, h: y1, hoch: y1, art: 'quader', dach: 'flach', ton: 0, ziegel: 0, ebenen: [], laden: false });
const [TIEF, HOCH] = [-1, 44];

/** Alles Feste rund um die Zimmer, als möglichst wenige große Quader. */
export function mauern(p: Plan): Haus[] {
  const frei: Kiste[] = [
    ...p.zimmer.map(([, , x0, x1, z0, z1, y, h]): Kiste => ({ x0: x0 + HALB, x1: x1 - HALB, z0: z0 + HALB, z1: z1 - HALB, y0: y, y1: y + h })),
    ...p.tueren.map(([x, z, quer, b, y, h]): Kiste => (quer ? { x0: x - b / 2, x1: x + b / 2, z0: z - HALB - 0.01, z1: z + HALB + 0.01, y0: y, y1: y + h } : { x0: x - HALB - 0.01, x1: x + HALB + 0.01, z0: z - b / 2, z1: z + b / 2, y0: y, y1: y + h })),
    ...(p.leer ?? []),
  ];
  const RAND = 9;
  const kanten = (a: readonly number[]) => { const s = [...new Set(a.map((q) => Math.round(q * 1000) / 1000))].sort((q, r) => q - r); return [s[0]! - RAND, ...s, s[s.length - 1]! + RAND]; };
  const [xs, zs] = [kanten(frei.flatMap((q) => [q.x0, q.x1])), kanten(frei.flatMap((q) => [q.z0, q.z1]))];
  const [n, m] = [xs.length - 1, zs.length - 1];
  // Je Feld des Rasters: von wo bis wo ist es senkrecht gefüllt?
  const feld = Array.from({ length: n * m }, (_, i) => {
    const [mx, mz] = [(xs[i % n]! + xs[(i % n) + 1]!) / 2, (zs[(i / n) | 0]! + zs[((i / n) | 0) + 1]!) / 2];
    const l = frei.filter((q) => mx > q.x0 && mx < q.x1 && mz > q.z0 && mz < q.z1).sort((a, b) => a.y0 - b.y0);
    const voll: [number, number][] = [];
    let ab = TIEF;
    for (const q of l) { if (q.y0 > ab + 0.02) voll.push([ab, q.y0]); ab = Math.max(ab, q.y1); }
    voll.push([ab, HOCH]);
    return voll;
  });
  const fuellt = (i: number, j: number, y0: number, y1: number) => i < 0 || j < 0 || i >= n || j >= m || feld[j * n + i]!.some(([a, b]) => a <= y0 + 0.01 && b >= y1 - 0.01);
  const aus: Haus[] = [];
  for (const art of new Set(feld.flatMap((v) => v.map((q) => q.join())))) {
    const [y0, y1] = art.split(',').map(Number) as [number, number];
    const da = feld.map((v) => v.some((q) => q.join() === art));
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      if (!da[j * n + i]) continue;
      let i1 = i; while (i1 + 1 < n && da[j * n + i1 + 1]) i1++;
      let j1 = j; for (;;) { if (j1 + 1 >= m) break; let ja = true; for (let k = i; k <= i1; k++) ja &&= da[(j1 + 1) * n + k]!; if (!ja) break; j1++; }
      for (let q = j; q <= j1; q++) for (let k = i; k <= i1; k++) da[q * n + k] = false;
      // Ein Stück in das hinein, was daneben auch fest ist: Sonst schöbe der Rand einer Decke einen genau in die Mauer.
      const reihe = (di: number, dj: number) => { for (const k of di ? Array.from({ length: j1 - j + 1 }, (_, q) => j + q) : Array.from({ length: i1 - i + 1 }, (_, q) => i + q)) if (!fuellt(di ? (di > 0 ? i1 + 1 : i - 1) : k, di ? k : dj > 0 ? j1 + 1 : j - 1, y0, y1)) return 0; const [a, b] = di ? (di > 0 ? [xs[i1 + 1]!, xs[i1 + 2] ?? 1e3] : [xs[i - 1] ?? -1e3, xs[i]!]) : dj > 0 ? [zs[j1 + 1]!, zs[j1 + 2] ?? 1e3] : [zs[j - 1] ?? -1e3, zs[j]!]; return Math.min(1.5, (b - a) * 0.95); };
      aus.push(box(xs[i]! - reihe(-1, 0), xs[i1 + 1]! + reihe(1, 0), zs[j]! - reihe(0, -1), zs[j1 + 1]! + reihe(0, 1), y0, y1));
    }
  }
  return aus;
}
export const einbauHaus = (q: Kiste): Haus => box(q.x0, q.x1, q.z0, q.z1, q.y0, q.y1);

const [N, S, O, W] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
const reihe = (n: number, von: number, bis: number) => Array.from({ length: n }, (_, i) => von + ((bis - von) * i) / (n - 1));
/** Geländer entlang einer Linie, `t` dick. */
const brust = (g: Stellen, name: string, x0: number, z0: number, x1: number, z1: number, y: number, h = 0.95, t = 0.24) => { const quer = Math.abs(x1 - x0) > Math.abs(z1 - z0); g.stueck(name, (x0 + x1) / 2, (z0 + z1) / 2, quer ? Math.abs(x1 - x0) : Math.abs(z1 - z0), t, y, h, quer ? S : O); };

// ---------------------------------------------------------------- Stadtschloss
/**
 * Ostflügel: Treppenhaus von Gentz (zwei Läufe, ein Absatz, ein breiter Lauf, Säulen ringsum, Oberlicht), Entreezimmer, Großer Saal mit
 * umlaufender Säulengalerie, daneben die Spiegelgalerie. Die Dichterzimmer liegen in Wirklichkeit im Westflügel, hier sind sie herangerückt.
 */
export const SCHLOSS = { stock: 5, /** Boden der Galerie im Saal. */ galerie: 11.1, saalhoch: 16.6, hof: 10.4 } as const;
/** Wo Säulen stehen: im Treppenhaus auf der Galerie, im Saal um die Tanzfläche. */
export const SAEULEN_TREPPE: readonly (readonly [number, number])[] = [...[-1, 1].flatMap((s) => reihe(5, 4.05, 19.95).map((z) => [s * 10.85, z] as const)), [-5.4, 4.05], [5.4, 4.05], [-5.4, 19.95], [0, 19.95], [5.4, 19.95]];
export const SAEULEN_SAAL: readonly (readonly [number, number])[] = [...[-1, 1].flatMap((s) => reihe(6, -34.2, -13.8).map((z) => [s * 9.2, z] as const)), ...[-34.2, -13.8].flatMap((z) => [-3.2, 3.2].map((x) => [x, z] as const))];
const E = SCHLOSS.stock;
const schloss: Plan = {
  raum: 'schloss',
  zimmer: [
    ['treppe', 'Treppenhaus', -14, 14, 0, 24, 0, 14.6], ['entree', 'Entreezimmer', -6, 6, -10, 0, E, 5.4], ['fest', 'Großer Saal', -13, 13, -38, -10, E, SCHLOSS.saalhoch - E], ['spiegel', 'Spiegelgalerie', 13, 20, -38, -10, E, 5.4],
    ['hinter', 'Hintertreppe', -12.6, 2.6, -42.4, -38, E, 9.6], ['dgoethe', 'Goethezimmer', 6, 20, -10, 0, E, 5.4], ['dschiller', 'Schillerzimmer', 20, 28, -10, 0, E, 5.4], ['dwieland', 'Wielandzimmer', -14, -6, -10, 0, E, 5.4],
  ],
  tueren: [[0, 0, true, 2.3, E, 3.4], [0, -10, true, 2.3, E, 3.4], [6, -5, false, 1.8, E, 3.2], [-6, -5, false, 1.8, E, 3.2], [20, -5, false, 1.8, E, 3.2], [16.5, -10, true, 1.8, E, 3.2], [13, -15.8, false, 1.8, E, 3.2], [13, -32.1, false, 1.8, E, 3.2], [1.2, -38, true, 1.5, E, 2.8], [-11, -38, true, 1.5, SCHLOSS.galerie, 2.6]],
  fenster: [
    ...[-32.2, -28.1, -24, -19.9, -15.8].flatMap((z) => [[E + 0.9, E + 4.6], [SCHLOSS.galerie + 0.9, SCHLOSS.galerie + 4.3]].map(([y0, y1]) => [-1, 0, -13, z, 1.9, y0!, y1!] as const)),
    ...[-35, -30.6, -26.2, -21.8, -17.4, -13].map((z) => [1, 0, 20, z, 1.6, E + 0.6, E + 4.3] as const),
    [0, 1, 15.6, 0, 1.4, E + 0.8, E + 4], [0, 1, 18.3, 0, 1.4, E + 0.8, E + 4], [0, 1, 22.4, 0, 1.5, E + 0.8, E + 4], [0, 1, 25.8, 0, 1.5, E + 0.8, E + 4], [-1, 0, -14, -7.6, 1.5, E + 0.8, E + 4], [-1, 0, -14, -2.4, 1.5, E + 0.8, E + 4],
    ...[-8, 8].map((x) => [0, 1, x, 24, 1.8, E + 1, E + 4.6] as const),
  ],
  einbau: [
    ['treppe', 'stein', -14, 14, 0, 3.6, 4.5, E], ['treppe', 'stein', -14, 14, 20.4, 24, 4.5, E], ['treppe', 'stein', -14, -10.4, 3.6, 20.4, 4.5, E], ['treppe', 'stein', 10.4, 14, 3.6, 20.4, 4.5, E],
    ['treppe', 'stufe', -10.4, 10.4, 10, 13, TIEF, 2.5], ['treppe', 'stufe', -3.8, 3.8, 3.6, 10, TIEF, 2.5],
    // Gebälk über den Säulen
    ['treppe', 'gebaelk', -11.4, -10.3, 3.5, 20.5, 10.4, 11.4], ['treppe', 'gebaelk', 10.3, 11.4, 3.5, 20.5, 10.4, 11.4], ['treppe', 'gebaelk', -10.3, 10.3, 3.5, 4.6, 10.4, 11.4], ['treppe', 'gebaelk', -10.3, 10.3, 19.4, 20.5, 10.4, 11.4],
    ['fest', 'galerie', -13, 13, -38, -34.6, 10.5, SCHLOSS.galerie], ['fest', 'galerie', -13, 13, -13.4, -10, 10.5, SCHLOSS.galerie], ['fest', 'galerie', -13, -9.6, -34.6, -13.4, 10.5, SCHLOSS.galerie], ['fest', 'galerie', 9.6, 13, -34.6, -13.4, 10.5, SCHLOSS.galerie],
    ['hinter', 'galerie', -12.6, -9, -42.4, -38, 10.6, SCHLOSS.galerie],
  ],
  moebel: (g) => {
    for (const s of [-1, 1]) g.stiege('steintreppe', s * 8.5, 16.2, 6.4, 3.6, N, 0, 2.5);
    g.stiege('steintreppe', 0, 6.8, 6.4, 7.6, N, 2.5, E);
    for (const [x, z] of SAEULEN_TREPPE) { g.stueck('dorisch', x, z, 1, 1, E, 5.4, 0, true); g.stueck('pfeiler2', x, z, 1, 1, 0, 4.5, 0, true); }
    // Geländer der Galerie, mit einer Lücke für den breiten Lauf
    for (const s of [-1, 1]) { brust(g, 'gelaender2', s * 10.5, 4.6, s * 10.5, 19.4, E); brust(g, 'gelaender2', s * 3.95, 3.75, s * 10.3, 3.75, E); brust(g, 'wange', s * 3.95, 3.8, s * 3.95, 10, 2.5, 3.1); }
    brust(g, 'gelaender2', -10.3, 20.25, 10.3, 20.25, E);
    for (const s of [-1, 1]) { brust(g, 'gelaender2', s * 4, 12.86, s * 6.6, 12.86, 2.5); brust(g, 'gelaender2', s * 4.1, 10.14, s * 10.3, 10.14, 2.5); } brust(g, 'gelaender2', -4, 12.86, 4, 12.86, 2.5);
    // Bacchus, Athene, Merkur und Diana
    for (const [name, x, z, w] of [['bacchus', -13.3, 8, O], ['athene', -13.3, 16, O], ['merkur', 13.3, 8, W], ['diana', 13.3, 16, W]] as const) g.stueck(name, x, z, 0.9, 0.9, E, 3.2, w, true);
    for (const s of [-1, 1]) g.stueck('bank2', s * 12.9, 12, 2.4, 0.6, 0, 0.5, s > 0 ? W : O);
    // Entreezimmer
    for (const s of [-1, 1]) { g.stueck('konsole', s * 3.6, -9.5, 1.8, 0.55, E, 0.95, S); g.stueck('stuhl', s * 5.3, -1.6, 0.5, 0.5, E, 0.5, s > 0 ? W : O); }
    // Großer Saal: Säulen, Geländer, zwei Öfen mit Löwen, vier Musen
    for (const [x, z] of SAEULEN_SAAL) g.stueck('ionisch', x, z, 0.8, 0.8, E, 5.5, 0, true);
    for (const s of [-1, 1]) { brust(g, 'gelaender3', s * 9.75, -34.6, s * 9.75, -13.4, SCHLOSS.galerie); brust(g, 'gelaender3', -9.6, s > 0 ? -13.25 : -34.75, 9.6, s > 0 ? -13.25 : -34.75, SCHLOSS.galerie); }
    for (const s of [-1, 1]) { g.stueck('loewenofen', s * 11.7, -36.7, 1.5, 1.5, E, 2.4, S); for (const z of [-36.9, -11.1]) g.stueck('muse', s * 6.3, z, 0.9, 0.9, E, 3.1, z < -20 ? S : N, true); for (const z of [-30.1, -26, -21.9, -17.8]) g.stueck('hocker', s * 11.4, z, 0.6, 0.6, E, 0.5); }
    g.stiege('holztreppe', -4.4, -40.2, 9.2, 2.2, W, E, SCHLOSS.galerie);
    // Spiegelgalerie
    for (const z of [-32.8, -28.4, -24, -19.6, -15.2]) g.stueck('konsole', 19.45, z, 1.7, 0.6, E, 0.9, W); g.stueck('rundtisch', 16.3, -24, 1.5, 1.5, E, 0.78); for (const z of [-28.5, -19.5]) g.stueck('sofa', 13.75, z, 2.4, 0.8, E, 0.5, O);
    // Dichterzimmer
    g.stueck('vitrine', 10.5, -5, 2.6, 1.1, E, 1.05); g.stueck('vitrine', 15.4, -5, 2.6, 1.1, E, 1.05); g.stueck('goethebueste', 13, -0.75, 0.62, 0.62, E, 2.4, N, true); for (const x of [8.4, 11.2]) g.stueck('stuhl', x, -0.8, 0.5, 0.5, E, 0.5, N);
    g.stueck('prachtkamin', 27.35, -5, 2.4, 0.9, E, 1.5, W, true); g.stueck('rundtisch', 24, -5.6, 1.5, 1.5, E, 0.78); g.stueck('stuhl', 22.4, -5.9, 0.5, 0.5, E, 0.5, 0.2); g.stueck('stuhl', 25.2, -4.2, 0.5, 0.5, E, 0.5, 2.3);
    g.stueck('prachtkamin', -10, -9.35, 2.4, 0.9, E, 1.5, S, true); g.stueck('schreibtisch', -10, -4.2, 2.1, 1.2, E, 0.78); g.stueck('stuhl', -10, -3.1, 0.5, 0.5, E, 0.5, N); g.stueck('bueste', -13.3, -5, 0.6, 0.6, E, 2.3, O, true);
  },
};

// ---------------------------------------------------------------- Rathaus
/** Neugotik von 1841: Halle mit Gewölbe, oben Flur und Ratssaal, und über allem der Turm mit Uhrwerk und Porzellanglocken. */
export const TURM = { unten: 5, ebenen: [9.4, 13.8, 18.2, 22.6, 27] as const, decke: 34, x: 0, z: 14 } as const;
const T = TURM.ebenen;
const rathaus: Plan = {
  raum: 'rathaus',
  zimmer: [
    ['halle', 'Eingangshalle', -9, 9, -9, 9, 0, 4.6], ['archiv', 'Stadtarchiv', -16, -9, -9, 9, 0, 4.2], ['flur', 'Wappenflur', -15, 15, -2, 9, 5, 4.6], ['rat', 'Ratssaal', -15, 5, -15, -2, 5, 7], ['balkon', 'Balkonzimmer', 5, 15, -15, -2, 5, 4.6],
    ['turm', 'Uhrturm', -5, 5, 9, 19, 5, TURM.decke - 5],
  ],
  tueren: [[-9, 5.6, false, 1.6, 0, 2.9], [-2, -2, true, 2.2, 5, 3.4], [10, -2, true, 1.7, 5, 3], [5, -8.5, false, 1.7, 5, 3], [0, 9, true, 1.7, 5, 3]],
  fenster: [
    ...[-6, 0, 6].map((x) => [0, -1, x, -9, 1.7, 1, 3.9] as const), ...[-12, -7.5, -3, 1.5].map((x) => [0, -1, x, -15, 1.7, 6.2, 10.8] as const), ...[-12, -8].map((z) => [-1, 0, -15, z, 1.6, 6.2, 10.6] as const),
    [0, -1, 7.8, -15, 1.4, 6, 9], [0, -1, 12.2, -15, 1.4, 6, 9], [1, 0, 15, -8.5, 1.7, 5.05, 8.7], [1, 0, 15, 3.5, 1.6, 6.1, 9.1], [-1, 0, -15, 3.5, 1.6, 6.1, 9.1], ...[-12, -8, 8, 12].map((x) => [0, 1, x, 9, 1.4, 6.1, 9.1] as const),
    [0, 1, 0, 19, 1.2, 10.4, 12.6], [-1, 0, -5, 10.1, 0.9, 14.6, 17], [1, 0, 5, 17.9, 0.9, 19, 21.4], ...[-3, 3].flatMap((q) => [[0, 1, q, 19, 1.5, 28.2, 32.4] as const, [1, 0, 5, 14 + q, 1.5, 28.2, 32.4] as const, [-1, 0, -5, 14 + q, 1.5, 28.2, 32.4] as const]),
  ],
  leer: [{ x0: -8.8, x1: -5.2, z0: -1.6, z1: 3.4, y0: 4.6, y1: 5 }],
  einbau: [
    // Der Turm: schmale Podeste, abwechselnd vorn und hinten, oben die Uhrkammer und der Glockenboden
    ['turm', 'bohlen', -5, 5, 9, 11, T[0] - 0.3, T[0]], ['turm', 'bohlen', -5, 5, 17, 19, T[1] - 0.3, T[1]], ['turm', 'bohlen', -5, 5, 9, 11, T[2] - 0.3, T[2]], ['turm', 'bohlen', -5, 5, 16.6, 19, T[3] - 0.3, T[3]], ['turm', 'bohlen', -2.6, 2.9, 11.4, 16.6, T[3] - 0.3, T[3]],
    ['turm', 'bohlen', -5, 5, 9, 11, T[4] - 0.3, T[4]], ['turm', 'bohlen', -2.6, 5, 11, 19, T[4] - 0.3, T[4]], ['turm', 'bohlen', -5, -2.6, 17.2, 19, T[4] - 0.3, T[4]],
    // Balken quer durch den Schacht: der schnelle Weg nach oben
    ...([[7.3, 13.4], [11.7, 14.6], [16.1, 13.4], [20.5, 14.2]] as const).map(([y, z]) => ['turm', 'balken', -5, 5, z - 0.26, z + 0.26, y - 0.45, y] as const),
  ],
  moebel: (g) => {
    g.stiege('steintreppe', -7, -1, 9, 3.4, S, 0, 5);
    // Halle: vier gebündelte Pfeiler tragen das Gewölbe
    for (const x of [-3, 3]) for (const z of [-3, 3]) g.stueck('buendelpfeiler', x, z, 0.8, 0.8, 0, 4.6, 0, true);
    g.stueck('theke2', 5.6, -5.8, 3, 0.9, 0, 1.05); g.stueck('bank2', 0, 8.3, 2.4, 0.6, 0, 0.5, N); g.stueck('bank2', 0, -8.3, 2.4, 0.6, 0, 0.5); g.stueck('loewe', 7.6, 7.4, 1, 1, 0, 2, W, true); g.stueck('loewe', -4, 7.8, 1, 1, 0, 2, N, true);
    for (const z of [-6.6, -3.6, -0.6, 2.4]) g.stueck('aktenregal', -13, z, 4, 0.7, 0, 3, 0, true); g.stueck('lesetisch', -12.6, 6.6, 2.2, 1.1, 0, 0.82);
    // Flur
    for (const x of [-5.08, -8.92]) brust(g, 'gelaender4', x, -1.7, x, 3.3, 5); for (const x of [-11.5, 4.6, 12.4]) g.stueck('bank2', x, 8.3, 2.2, 0.6, 5, 0.5, N); g.stueck('loewe', 14, 7.7, 1, 1, 5, 2, W, true); g.stueck('vitrine', 3.6, 3.2, 2.4, 1, 5, 1.05);
    // Ratssaal: im Hufeisen, vorn das Pult
    g.stueck('ratstisch', -5, -13, 6, 1.1, 5, 0.8); g.stueck('rednerpult', -5, -11, 0.9, 0.7, 5, 1.25, S); for (const x of [-7, -5, -3]) g.stueck('ratsstuhl', x, -14.1, 0.6, 0.6, 5, 0.55, S);
    for (const [z, l] of [[-8.6, 5.4], [-6, 7]] as const) for (const s of [-1, 1]) { g.stueck('ratstisch', -5 + s * (l / 2 + 0.9), z, l, 0.8, 5, 0.8); for (let i = 0; i < 3; i++) g.stueck('ratsstuhl', -5 + s * (0.9 + (l * (i + 0.5)) / 3), z + 0.95, 0.6, 0.6, 5, 0.55, N); }
    // Balkonzimmer
    g.stueck('schreibtisch', 9.4, -10, 2.4, 1.3, 5, 0.78); g.stueck('ratsstuhl', 9.4, -11.3, 0.6, 0.6, 5, 0.55, S); g.stueck('sofa', 8, -2.7, 2.4, 0.8, 5, 0.5, N); g.stueck('rundtisch', 9.5, -4.6, 1.3, 1.3, 5, 0.78); g.stueck('schrank', 14.4, -13.2, 1.6, 0.8, 5, 1.75, W);
    // Turm: Stiegen links und rechts, Uhrwerk, Glockenspiel
    // Jede Stiege endet genau an der Kante ihres Podests: Länger, und man stößt mit dem Knie gegen die Bohle.
    g.stiege('holztreppe', -3.95, 14, 6, 1.7, N, 5, T[0]); g.stiege('holztreppe', 3.95, 14, 6, 1.7, S, T[0], T[1]); g.stiege('holztreppe', -3.95, 14, 6, 1.7, N, T[1], T[2]); g.stiege('holztreppe', 3.95, 13.8, 5.6, 1.7, S, T[2], T[3]); g.stiege('holztreppe', -3.95, 14, 6, 1.7, N, T[3], T[4]);
    g.stueck('uhrwerk', 0.6, 13.5, 2.6, 1.5, T[3], 2.1, 0, true); g.stueck('glockenstuhl', 1.2, 14.8, 3.6, 3.6, T[4], 6.4, 0, true); g.stueck('werkbank', 3.4, 18.3, 2, 0.8, T[3], 0.9, N);
    brust(g, 'gelaender4', -2.45, 11.1, -2.45, 17, T[4]); for (const x of [-2.45, 2.75]) brust(g, 'gelaender4', x, 11.5, x, 16.5, T[3]);
  },
};

// ---------------------------------------------------------------- Atrium
/** Einkaufszentrum: drei Ebenen um einen hohen Hof, Rolltreppen, Brücken und bunte Würfel, die von der Decke hängen. */
export const ATRIUM = { ebenen: [0, 5.4, 10.8] as const, dach: 19, hof: { x: 22, z: 7.6 } } as const;
const [A1, A2] = [ATRIUM.ebenen[1], ATRIUM.ebenen[2]];
/** Würfel im Hof: Ort, Oberkante, Kantenlänge, Farbe. */
export const WUERFEL: readonly (readonly [number, number, number, number, number])[] = [[-12, -3, 3, 2.2, 0], [-8, 1.5, 5, 2, 1], [8, 2, 4, 2.2, 2], [12.2, -1.4, 7.2, 2, 3], [8, 2.6, 9.4, 2, 4], [-7.4, -2, 8.4, 2.2, 5], [-12.4, 2, 10.6, 2, 0], [-7.6, 1.4, 13, 2, 2], [6.6, -1.2, 12.4, 2, 1]];
const atrium: Plan = {
  raum: 'atrium',
  zimmer: [
    ['hof', 'Lichthof', -30, 30, -12, 12, 0, ATRIUM.dach], ['spiel', 'Spielzeugladen', -28, -14, -22, -12, 0, 4.6], ['bowling', 'Bowlingbahn', 6, 27, 12, 25, 0, 4.6], ['sport', 'Sprunghalle', 8, 27, -24, -12, A1, 4.8], ['kino', 'Kino', -28, -9, 12, 28, A2, 7.4], ['kleider', 'Klamottenladen', -26, -12, 12, 21, A1, 4.6],
  ],
  tueren: [[-21, -12, true, 5, 0, 3.4], [16.5, 12, true, 5, 0, 3.4], [17.5, -12, true, 5, A1, 3.4], [-18.5, 12, true, 4, A2, 3.4], [-19, 12, true, 5, A1, 3.4]],
  fenster: [],
  einbau: [
    ...[A1, A2].flatMap((y) => ([[-30, 30, -12, -7.6], [-30, 30, 7.6, 12], [-30, -22, -7.6, 7.6], [22, 30, -7.6, 7.6]] as const).map(([a, b, c, d]) => ['hof', 'ebene', a, b, c, d, y - 0.5, y] as const)),
    // Brücken und die Podeste, an denen die Rolltreppen ankommen
    ['hof', 'ebene', -2, 2, -7.6, 7.6, A1 - 0.4, A1], ['hof', 'ebene', -5, -2, 4.6, 7.6, A1 - 0.4, A1], ['hof', 'ebene', 16, 19, -7.6, -4.6, A1 - 0.4, A1], ['hof', 'ebene', -2, 2, -7.6, 7.6, A2 - 0.4, A2], ['hof', 'ebene', 2, 5, -7.6, -4.6, A2 - 0.4, A2],
    ...WUERFEL.map(([x, z, y, k, f]) => ['hof', `wuerfel${f}`, x - k / 2, x + k / 2, z - k / 2, z + k / 2, y - 1.2, y] as const),
    // Technikersteg unter dem Glasdach
    ['hof', 'steg', -22, 22, -0.7, 0.7, 15.7, 15.9], ['hof', 'steg', -22, -20.8, -7.6, 7.6, 15.7, 15.9], ['hof', 'steg', 20.8, 22, -7.6, 7.6, 15.7, 15.9],
    // Kinostufen, Sprungkästen
    ...[0, 1, 2, 3].map((i) => ['kino', 'kinostufe', -28, -9, 18.4 + i * 2, 20.4 + i * 2 + (i === 3 ? 3.6 : 0), A2 - 0.2, A2 + 0.35 * (i + 1)] as const),
    ['sport', 'schaum0', 10, 13, -19, -17, A1 - 0.2, A1 + 1.1], ['sport', 'schaum1', 14.5, 16.5, -20, -17.4, A1 - 0.2, A1 + 1.9], ['sport', 'schaum2', 18.4, 21.4, -18.4, -16.8, A1 - 0.2, A1 + 0.9], ['sport', 'schaum3', 23, 25, -21, -18, A1 - 0.2, A1 + 2.5], ['sport', 'schaum1', 9, 12, -23.4, -21.8, A1 - 0.2, A1 + 2.2],
  ],
  moebel: (g) => {
    g.stiege('rolltreppe', -10.5, 6.1, 11, 2.6, O, 0, A1); g.stiege('rolltreppe', 10.5, -6.1, 11, 2.6, W, A1, A2); g.stiege('rolltreppe', 24.6, -2, 11, 2.4, N, 0, A1);
    for (const y of [A1, A2]) {
      const l = (x0: number, z0: number, x1: number, z1: number) => brust(g, 'glasgelaender', x0, z0, x1, z1, y, 1.05, 0.16);
      // Lücken lässt es nur, wo eine Brücke oder eine Rolltreppe ankommt.
      if (y === A1) { l(-22, 7.7, -5.1, 7.7); l(2.1, 7.7, 22, 7.7); l(-22, -7.7, -2.1, -7.7); l(2.1, -7.7, 15.9, -7.7); l(19.1, -7.7, 22, -7.7); l(-5, 4.7, -2.1, 4.7); l(16, -4.7, 19, -4.7); l(19.1, -7.6, 19.1, -4.7); }
      else { l(-22, 7.7, -2.1, 7.7); l(2.1, 7.7, 22, 7.7); l(-22, -7.7, -2.1, -7.7); l(5.1, -7.7, 22, -7.7); l(2.1, -4.7, 5, -4.7); }
      l(-22.1, -7.6, -22.1, 7.6); l(22.1, -7.6, 22.1, 7.6);
      for (const s of [-1, 1]) if (y === A1) l(s * 1.95, s < 0 ? -7.6 : -7.6, s * 1.95, s < 0 ? 4.6 : 7.6); else l(s * 1.95, s < 0 ? -7.6 : -4.6, s * 1.95, 7.6);
    }
    for (const x of [-22, -11, 11, 22]) for (const s of [-1, 1]) for (const [y, h] of [[0, A1 - 0.5], [A1, A2 - A1 - 0.5], [A2, ATRIUM.dach - A2]] as const) g.stueck('stuetze', x, s * 8.2, 0.55, 0.55, y, h, 0, true);
    // Erdgeschoss: Brunnen, Palmenkübel, Bänke, Stände
    g.stueck('brunnen', 0, 0, 5, 5, 0, 0.7); for (const [x, z] of [[-17.5, -4], [17, 4.6], [-4.4, -5.4], [6, -4.6]] as const) g.stueck('palme', x, z, 1.5, 1.5, 0, 0.8); for (const [x, z] of [[-15, 1.5], [15, 0.6], [3.2, 5.6]] as const) g.stueck('bank3', x, z, 2.2, 0.7, 0, 0.5);
    g.stueck('eisstand', 12, -5.2, 2.6, 1.5, 0, 1.15); g.stueck('infosaeule', -20, 3, 0.8, 0.8, 0, 2.2, O, true); g.stueck('fotokabine', -26.6, 9.9, 2.6, 1.6, 0, 2.3, N); g.stueck('schaukelauto', -26.8, 3, 1.7, 1, 0, 1.1, S);
    for (const [x, z] of [[-26, -9.8], [25.6, 9.9]] as const) g.stueck('palme', x, z, 1.4, 1.4, A1, 0.8); for (const x of [-12, 9]) g.stueck('bank3', x, -10.6, 2.2, 0.7, A1, 0.5); g.stueck('bank3', 0, 10.9, 2.2, 0.7, A2, 0.5, N); g.stueck('popcorn', -13.6, 10.7, 1.4, 1, A2, 1.9, N, true); g.stueck('palme', 26, -9.6, 1.4, 1.4, A2, 0.8);
    // Spielzeugladen: Regale, Riesenteddy, Trampolin, Bällebad
    for (const [x, w] of [[-27.2, O], [-14.8, W]] as const) g.stueck('spielregal', x, -17.4, 6, 0.8, 0, 2.2, w, true); g.stueck('teddy', -21, -20.6, 2.4, 1.8, 0, 2.9, S); g.feder('trampolin', -23.4, -16, 2.6, 2.6, 0, 0.7); g.stueck('baellebad', -18.6, -16.4, 3, 2.6, 0, 0.6);
    // Bowling: drei Bahnen, Kegel, Bänke
    for (const z of [15, 18, 21]) g.stueck('bahn', 18.4, z, 16, 1.5, 0, 0.08); g.stueck('kugelruecklauf', 9.4, 23, 2, 0.8, 0, 0.8); g.stueck('bank3', 7.2, 18, 2.4, 0.7, 0, 0.5, O); g.stueck('schuhregal', 12, 24.2, 3.4, 0.6, 0, 1.8, N, true);
    // Sprunghalle
    g.feder('trampolin', 22, -14.6, 3, 3, A1, 0.7); g.feder('trampolin', 15.4, -22.4, 2.6, 2.6, A1, 0.7); g.stueck('kletterwand', 26.3, -14.6, 3.4, 0.8, A1, 4.2, W, true);
    // Kino
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.stueck('kinositze', -18.5 + s * 4.6, 19.8 + i * 2, 6.4, 0.7, A2 + 0.35 * (i + 1), 0.95, N);
    // Klamottenladen
    g.stueck('theke2', -13.6, 16, 2.6, 0.9, A1, 1.05, W); for (const [x, z] of [[-23, 16], [-19.4, 17.8]] as const) g.stueck('kleiderstange', x, z, 2.4, 0.7, A1, 1.5, 0, true); g.stueck('spielregal', -19, 20.3, 9, 0.7, A1, 2.2, N, true); g.stueck('puppe', -24.6, 13.6, 0.7, 0.7, A1, 1.9, N, true); g.stueck('puppe', -13.6, 13.6, 0.7, 0.7, A1, 1.9, N, true);
  },
};

// ---------------------------------------------------------------- Goethes Gartenhaus
/** Klein, weiß, mit knarrenden Dielen. Unten Erdsälchen und Küche, oben Altanzimmer, Arbeitszimmer mit Stehpult, Bibliothek, Schlafzimmer. */
export const OBEN_GH = 4;
const gartenhaus: Plan = {
  raum: 'garten',
  zimmer: [
    ['erdsaal', 'Erdsälchen', -2, 11, -7.5, 0.5, 0, 3.5], ['kueche', 'Küche', -11, -2, -7.5, -0.5, 0, 3.5], ['vorrat', 'Vorratskammer', -11, -5, -0.5, 7.5, 0, 3.5], ['diele', 'Diele', -5, 11, 0.5, 7.5, 0, 3.5],
    ['altan', 'Altanzimmer', -11, -2, -0.5, 7.5, OBEN_GH, 3.5], ['schreib', 'Arbeitszimmer', -11, -2, -7.5, -0.5, OBEN_GH, 3.5], ['buch', 'Bibliothek', -2, 5, -7.5, 0.5, OBEN_GH, 3.5], ['schlaf', 'Schlafzimmer', 5, 11, -7.5, 0.5, OBEN_GH, 3.5], ['flurgh', 'Flur', -2, 11, 0.5, 7.5, OBEN_GH, 3.5],
  ],
  tueren: [[2, 0.5, true, 1.5, 0, 2.5], [-2, -5, false, 1.3, 0, 2.4], [-7.6, -0.5, true, 1.3, 0, 2.4], [-5, 4.6, false, 1.4, 0, 2.4], [-2, 5.4, false, 1.4, OBEN_GH, 2.4], [-7, -0.5, true, 1.4, OBEN_GH, 2.4], [-2, -4.6, false, 1.4, OBEN_GH, 2.4], [5, -4.6, false, 1.3, OBEN_GH, 2.4], [1, 0.5, true, 1.3, OBEN_GH, 2.4]],
  fenster: [
    ...[1, 5, 9].map((x) => [0, -1, x, -7.5, 1.15, 0.9, 2.8] as const), [1, 0, 11, -3.5, 1.15, 0.9, 2.8], [0, -1, -6.5, -7.5, 1.15, 0.9, 2.8], [-1, 0, -11, -4, 1.1, 0.9, 2.8], [-1, 0, -11, 3.5, 1.1, 0.9, 2.8], [0, 1, -1.6, 7.5, 1.1, 0.9, 2.8],
    ...[-8.4, -4.6].map((x) => [0, -1, x, -7.5, 1.15, 4.9, 6.8] as const), [-1, 0, -11, -4, 1.15, 4.9, 6.8], [-1, 0, -11, 3.5, 1.15, 4.9, 6.8], [0, 1, -6.5, 7.5, 1.3, 4.1, 6.7], [0, -1, 1.5, -7.5, 1.15, 4.9, 6.8], [0, -1, 8, -7.5, 1.15, 4.9, 6.8], [1, 0, 11, -3.4, 1.15, 4.9, 6.8], [0, 1, 1.4, 7.5, 1.1, 4.9, 6.8],
  ],
  leer: [{ x0: 3, x1: 9.7, z0: 5, z1: 7.3, y0: 3.5, y1: OBEN_GH }],
  moebel: (g) => {
    g.stiege('holztreppe', 6.4, 6.2, 6.8, 2, O, 0, OBEN_GH);
    brust(g, 'gelaender4', 3, 5, 9, 5, OBEN_GH); brust(g, 'gelaender4', 2.95, 5.1, 2.95, 7.3, OBEN_GH);
    // Erdsälchen: Tisch, Stühle, Ansichten von Rom an den Wänden
    g.stueck('esstisch', 5, -3.4, 2.8, 1.3, 0, 0.8); for (const [x, z, w] of [[4.2, -2.3, N], [5.8, -2.3, N], [4.2, -4.5, S], [5.8, -4.5, S]] as const) g.stueck('stuhl', x, z, 0.5, 0.5, 0, 0.5, w); g.stueck('schrank', -1.3, -1.9, 1.5, 0.8, 0, 1.75, O); g.stueck('kanapee', 9.9, -0.4, 1.9, 0.75, 0, 0.5, N);
    // Küche mit offenem Herd
    g.stueck('herd', -10.1, -1.6, 1.8, 1.3, 0, 0.9, O); g.stueck('kuechentisch', -6.2, -4, 2, 1, 0, 0.78); g.stueck('kupferregal', -4.4, -0.95, 2.6, 0.5, 0, 2.1, N, true); g.stueck('eimer', -3, -6.6, 0.5, 0.5, 0, 0.45);
    g.stueck('fass', -10.1, 6.4, 1, 1, 0, 1.15); g.stueck('fass', -8.9, 6.7, 0.9, 0.9, 0, 1.1); g.stueck('korb', -6, 6.6, 0.8, 0.8, 0, 0.45); g.stueck('kupferregal', -10.55, 1, 2.2, 0.5, 0, 2.1, O, true);
    g.stueck('truhe', -4.2, 6.7, 1.6, 0.8, 0, 0.85, N); g.stueck('gartenzeug', -0.4, 7, 1.2, 0.5, 0, 1.5, N, true);
    // Oben
    g.stueck('kanapee', -4.4, 0.35, 1.9, 0.75, OBEN_GH, 0.5, S); g.stueck('rundtisch', -6.4, 3, 1.3, 1.3, OBEN_GH, 0.78); g.stueck('stuhl', -7.8, 3.2, 0.5, 0.5, OBEN_GH, 0.5, -0.1); g.stueck('stuhl', -5.2, 4.1, 0.5, 0.5, OBEN_GH, 0.5, -2.2); g.stueck('truhe', -10.3, 6.4, 1.6, 0.8, OBEN_GH, 0.85, O);
    g.stueck('stehpult', -6.5, -6.3, 1.2, 0.6, OBEN_GH, 1.3, S); g.stueck('sitzbock', -6.5, -5.1, 0.6, 0.8, OBEN_GH, 0.85, N); g.stueck('schreibtisch', -9.6, -2, 1.9, 1.1, OBEN_GH, 0.78); g.stueck('schrank', -2.8, -1.7, 1.4, 0.75, OBEN_GH, 1.75, W);
    g.stueck('buecherregal', 3.3, -0.1, 2.2, 0.5, OBEN_GH, 2.4, N, true); g.stueck('schrankregal', 4.5, -2.4, 2.2, 0.5, OBEN_GH, 2.4, W, true); g.stueck('rundtisch', 1.6, -4, 1.4, 1.4, OBEN_GH, 0.78); g.stueck('stuhl', 0.2, -4.4, 0.5, 0.5, OBEN_GH, 0.5, 0.2); g.stueck('stuhl', 3, -3.4, 0.5, 0.5, OBEN_GH, 0.5, 2.8);
    g.stueck('reisebett', 9.9, -5.8, 2.1, 1, OBEN_GH, 0.5, W); g.stueck('nachttisch', 7.8, -6.8, 0.6, 0.6, OBEN_GH, 0.75); g.stueck('reisekoffer', 6.2, -0.3, 1.1, 0.6, OBEN_GH, 0.5); g.stueck('stuhl', 9.6, -0.6, 0.5, 0.5, OBEN_GH, 0.5, N);
    g.stueck('bueste', -1.3, 6.7, 0.6, 0.6, OBEN_GH, 2.3, O, true);
  },
};

// ---------------------------------------------------------------- Schillers Wohnhaus
/** Drei Stockwerke nach dem Plan der Klassik Stiftung: unten Halle und Küche, darüber die Familie, unterm Dach gehört alles dem Dichter. */
export const ETAGE = 4.4;
const [E1, E2, HZ] = [ETAGE, ETAGE * 2, 3.9];
const schiller: Plan = {
  raum: 'schiller',
  zimmer: [
    ['treppensch', 'Treppenhaus', 3, 11, 1.5, 11, 0, E2 + HZ],
    ['hallesch', 'Eingangshalle', 3, 11, -7, 1.5, 0, HZ], ['diener', 'Dienerzimmer', -6, 3, -7, 1.5, 0, HZ], ['kuechesch', 'Küche', -14, 3, 1.5, 6.5, 0, HZ], ['lager', 'Holzlager', -14, -6, -7, 1.5, 0, HZ],
    ['essen', 'Wohn- und Esszimmer', 3, 11, -7, 1.5, E1, HZ], ['salon', 'Salon', -6, 3, -7, 1.5, E1, HZ], ['charlotte', 'Charlottes Zimmer', -14, -6, -7, 1.5, E1, HZ], ['chschlaf', 'Charlottes Schlafzimmer', -14, -8, 1.5, 6.5, E1, HZ], ['kinder', 'Kinderzimmer', -8, 3, 1.5, 6.5, E1, HZ],
    ['empfang', 'Empfangszimmer', 3, 11, -7, 1.5, E2, HZ], ['gesell', 'Gesellschaftszimmer', -6, 3, -7, 1.5, E2, HZ], ['arbeitsch', 'Schillers Arbeitszimmer', -14, -6, -7, 1.5, E2, HZ], ['kammersch', 'Schillers Schlafkammer', -14, -8, 1.5, 6.5, E2, HZ], ['ankleide', 'Ankleidezimmer', -8, 3, 1.5, 6.5, E2, HZ],
  ],
  tueren: [
    [6, 1.5, true, 1.7, 0, 2.7], [3, -3, false, 1.4, 0, 2.6], [-6, -4.4, false, 1.4, 0, 2.6], [-1.5, 1.5, true, 1.4, 0, 2.6], [3, 3.2, false, 1.4, 0, 2.6],
    ...[E1, E2].flatMap((y) => [[6, 1.5, true, 1.5, y, 2.7], [3, -4.6, false, 1.5, y, 2.7], [-6, -4.6, false, 1.5, y, 2.7], [-11, 1.5, true, 1.3, y, 2.6], [-8, 4, false, 1.3, y, 2.6], [3, 3, false, 1.3, y, 2.6]] as const),
  ],
  fenster: [
    [0, -1, 9.2, -7, 1.3, 0.9, 3.1], ...[-3.6, 0.4].map((x) => [0, -1, x, -7, 1.3, 0.9, 3.1] as const), [0, -1, -10, -7, 1.3, 0.9, 3.1], ...[-10.5, -4].map((x) => [0, 1, x, 6.5, 1.2, 0.9, 3] as const),
    ...[E1, E2].flatMap((y) => [...[5, 9].map((x) => [0, -1, x, -7, 1.3, y + 0.8, y + 3] as const), ...[-3.6, 0.4].map((x) => [0, -1, x, -7, 1.3, y + 0.8, y + 3] as const), ...[-12, -8.2].map((x) => [0, -1, x, -7, 1.3, y + 0.8, y + 3] as const), [0, 1, -11, 6.5, 1.2, y + 0.8, y + 3] as const, [0, 1, -3, 6.5, 1.2, y + 0.8, y + 3] as const]),
    // Fürs Arbeitszimmer ließ Schiller ein zusätzliches Fenster einbauen.
    [-1, 0, -14, -3, 1.3, E2 + 0.8, E2 + 3], [0, 1, 7, 11, 1.3, 3.2, 5.6], [0, 1, 7, 11, 1.3, 7.6, 10],
  ],
  einbau: [
    ...[E1, E2].map((y) => ['treppensch', 'podest', 3, 11, 1.5, 4.2, y - 0.4, y] as const), ...[0, E1].map((y) => ['treppensch', 'podest', 3, 11, 8.4, 11, y + 1.85, y + 2.2] as const),
  ],
  moebel: (g) => {
    for (const y of [0, E1]) { g.stiege('holztreppe', 9.05, 6.3, 4.2, 3.4, S, y, y + 2.2); g.stiege('holztreppe', 4.95, 6.3, 4.2, 3.4, N, y + 2.2, y + ETAGE); }
    brust(g, 'gelaender4', 7.2, 4.15, 10.8, 4.15, E2); brust(g, 'gelaender4', 6.75, 4.2, 6.75, 8.4, E1 + 2.2, 0.9, 0.12);
    // Unten
    g.stueck('bank2', 10.4, -2, 2.2, 0.6, 0, 0.5, W); g.stueck('kleiderhaken', 3.55, -0.6, 1.8, 0.4, 0, 1.9, O, true); g.stueck('schirmstaender', 10.3, 0.7, 0.5, 0.5, 0, 0.75);
    g.stueck('kuechentisch', -2.4, -3.8, 1.9, 1, 0, 0.78); g.stueck('stuhl', -3.6, -3, 0.5, 0.5, 0, 0.5, -0.4); g.stueck('bett', -5.2, -0.4, 2, 1, 0, 0.6, O); g.stueck('truhe', 1.9, 0.7, 1.5, 0.75, 0, 0.85, N);
    g.stueck('herd', -13.1, 4, 1.8, 1.3, 0, 0.9, O); g.stueck('kuechentisch', -8, 4.1, 2.2, 1.1, 0, 0.78); g.stueck('kupferregal', -7, 6.05, 2.6, 0.5, 0, 2.1, N, true); g.stueck('korb', -0.6, 5.7, 0.8, 0.8, 0, 0.45); g.stueck('fass', 1.8, 5.7, 1, 1, 0, 1.15);
    g.stueck('holzstapel', -13.2, -3, 3.4, 1, 0, 1.5, O); g.stueck('holzstapel', -10, 0.75, 3, 0.9, 0, 1.2, N); g.stueck('fass', -7, -6.2, 1, 1, 0, 1.15);
    // Familie
    g.stueck('esstisch', 7, -3.2, 2.8, 1.3, E1, 0.8); for (const [x, z, w] of [[6.1, -2.1, N], [7.9, -2.1, N], [6.1, -4.3, S], [7.9, -4.3, S]] as const) g.stueck('stuhl', x, z, 0.5, 0.5, E1, 0.5, w); g.stueck('vitrine2', 10.45, -2.6, 1.6, 0.6, E1, 2, W, true); g.stueck('schaukelpferd', 4.3, -5.9, 1.2, 0.5, E1, 0.8, 0.7);
    g.stueck('fluegel', -2.2, -1.4, 2.7, 1.2, E1, 0.95); g.stueck('hocker', -4.1, -1.4, 0.5, 0.5, E1, 0.5); g.stueck('sofa', 2.35, -1.2, 2.2, 0.8, E1, 0.5, W); g.stueck('rundtisch', 0.6, -4, 1.3, 1.3, E1, 0.78); g.stueck('stuhl', -0.7, -4.4, 0.5, 0.5, E1, 0.5, 0.2);
    g.stueck('sekretaer', -13.4, -3.6, 1.4, 0.75, E1, 1.5, O); g.stueck('stuhl', -12.4, -3.6, 0.5, 0.5, E1, 0.5, W); g.stueck('naehtisch', -8.2, -5.6, 0.8, 0.6, E1, 0.8); g.stueck('sofa', -8.3, 0.85, 2.2, 0.8, E1, 0.5, N);
    g.stueck('bett', -13.2, 4.6, 2.1, 1.1, E1, 0.6, O); g.stueck('nachttisch', -12, 5.9, 0.6, 0.6, E1, 0.75); g.stueck('schrank', -8.7, 5.9, 1.2, 0.75, E1, 1.75, N);
    for (const x of [-6, -3.6, -1.2]) g.stueck('kinderbett', x, 2.35, 1.5, 0.8, E1, 0.5); g.stueck('truhe', 1.6, 5.8, 1.5, 0.75, E1, 0.85, N); g.stueck('puppenhaus', -6.6, 5.7, 1.1, 0.6, E1, 1.2, N);
    // Unterm Dach
    g.stueck('schrank', 7, -6.4, 1.3, 0.75, E2, 1, S); g.stueck('kanapee', 10.3, -2.4, 1.9, 0.75, E2, 0.5, W); g.stueck('rundtisch', 7, -2.8, 1.3, 1.3, E2, 0.78); g.stueck('stuhl', 5.6, -2.9, 0.5, 0.5, E2, 0.5, 0); g.stueck('stuhl', 8.2, -3.8, 0.5, 0.5, E2, 0.5, 2.2);
    g.stueck('spieltisch', -1.6, -2.6, 1.2, 1.2, E2, 0.78); g.stueck('stuhl', -2.9, -2.6, 0.5, 0.5, E2, 0.5, 0); g.stueck('stuhl', -0.3, -2.6, 0.5, 0.5, E2, 0.5, W); g.stueck('sofa', -1.6, 0.85, 2.4, 0.8, E2, 0.5, N); g.stueck('schillerbueste', -5.35, -1.8, 0.62, 0.62, E2, 2.4, O, true); g.stueck('ofen', 2.3, -0.2, 0.9, 0.9, E2, 2.6, 0, true);
    g.stueck('apfeltisch', -10.2, -4.6, 2, 1.05, E2, 0.8, N); g.stueck('stuhl', -10.2, -5.7, 0.5, 0.5, E2, 0.5, S); g.stueck('sterbebett', -7.1, 0.3, 2, 1.05, E2, 0.6, N); g.stueck('globus', -13, -0.2, 1, 1, E2, 1.5, 0, true); g.stueck('gitarre', -13.5, -6.4, 0.5, 0.5, E2, 1.2, 0.8, true);
    g.stueck('bett', -13.2, 4.6, 2, 1, E2, 0.6, O); g.stueck('nachttisch', -11.9, 5.9, 0.6, 0.6, E2, 0.75); g.stueck('schrank', -7.3, 5.9, 1.3, 0.75, E2, 1.75, N); g.stueck('waschtisch', -0.4, 5.9, 1.1, 0.6, E2, 0.85, N); g.stueck('kleiderhaken', 1.6, 1.95, 1.6, 0.4, E2, 1.9, S, true);
  },
};
// ---------------------------------------------------------------- Deutsches Nationaltheater
/** Foyer mit Kasse, Zuschauerraum mit Rang, die Bühne einen Meter höher, dahinter Garderobe, Fundus und Hinterbühne. */
export const THEATER = { rang: 5, buehne: 1, /** Auf der Bühne: Kulissenfels, Podest, Beleuchtersteg. */ fels: 3.6, podest: 6.2, steg: 8.8 } as const;
/** Der Platz hinter der Kasse: Hier verkauft Flo die Karten, mit Blick ins Foyer. */
export const KASSE = { x: 11.5, z: 15, blick: Math.PI } as const;
const [RG, BB] = [THEATER.rang, THEATER.buehne];
const theater: Plan = {
  raum: 'theater',
  zimmer: [
    ['foyerth', 'Foyer', -13, 13, 10, 21, 0, 5.6], ['parkett', 'Zuschauerraum', -11, 11, -8, 10, 0, 11.5], ['buehne', 'Bühne', -9, 9, -20, -8, BB, 14], ['treppth', 'Treppe zum Rang', 11, 15, -8, 10, 0, 9.4],
    ['garderobe', 'Garderobe', 9, 19, -20, -10, BB, 4], ['fundus', 'Kostümfundus', -19, -9, -20, -10, BB, 4], ['hinterb', 'Hinterbühne', -9, 9, -27, -20, BB, 4.6],
  ],
  tueren: [[-5, 10, true, 2, 0, 3], [5, 10, true, 2, 0, 3], [12, 10, true, 1.3, 0, 2.7], [11, -3, false, 1.5, RG, 2.8], [0, -8, true, 13, BB, 7], [9, -15, false, 1.6, BB, 2.8], [-9, -15, false, 1.6, BB, 2.8], [-4, -20, true, 2.4, BB, 3]],
  fenster: [...[-9, -5, 5, 9].map((x) => [0, 1, x, 21, 1.6, 0.8, 4.4] as const), [1, 0, 15, 4, 1.4, 5.6, 8.4], [0, -1, 5, -27, 1.5, BB + 1, BB + 3.6]],
  einbau: [
    ['parkett', 'rang', -11, 11, 5, 10, RG - 0.5, RG], ...[-1, 1].map((s) => ['parkett', 'rang', s < 0 ? -11 : 8, s < 0 ? -8 : 11, -6, 5, RG - 0.5, RG] as const),
    // Zwei kleine Treppen hinauf auf die Bühne
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => ['parkett', 'stufe', s * 5.4 - 0.9, s * 5.4 + 0.9, -7.8, -5.4 - i * 0.7, TIEF, [0.34, 0.67, 1][i]!] as const)),
    ['treppth', 'podest', 11, 15, -8, -0.5, RG - 0.4, RG],
    ['buehne', 'fels', 4.6, 8, -19.4, -16.8, BB - 0.2, THEATER.fels], ['buehne', 'bohlen', -8.4, -5, -19.4, -16.6, THEATER.podest - 0.3, THEATER.podest], ['buehne', 'steg', -8.8, 8.8, -14.2, -13, THEATER.steg - 0.2, THEATER.steg],
  ],
  moebel: (g) => {
    g.stiege('holztreppe', 13, 4, 9, 3.2, N, 0, RG);
    brust(g, 'gelaender3', -8, 5.1, 8, 5.1, RG); for (const s of [-1, 1]) { brust(g, 'gelaender3', s * 8.1, -6, s * 8.1, 5.1, RG); brust(g, 'gelaender3', s * 8.1, -5.9, s * 10.8, -5.9, RG); }
    // Foyer: die Kasse, Bänke, zwei Kostüme zum Anschauen
    g.stueck('kartenkasse', 10.2, KASSE.z, 4.4, 0.9, 0, 1.08, W); g.stueck('bank2', -12.2, 13.4, 2.4, 0.6, 0, 0.5, O); g.stueck('bank2', -12.2, 17.6, 2.4, 0.6, 0, 0.5, O); g.stueck('bank2', 0, 10.8, 2.6, 0.6, 0, 0.5, S);
    for (const x of [-6.6, 2.6]) g.stueck('ionisch', x, 18.8, 0.7, 0.7, 0, 5.6, 0, true); g.stueck('kostuem', -8.6, 11, 0.9, 0.9, 0, 2, S, true); g.stueck('kostuem', 8.4, 11, 0.9, 0.9, 0, 2, S, true); g.stueck('goethebueste', -12.2, 11, 0.62, 0.62, 0, 2.4, O, true); g.stueck('schillerbueste', -12.2, 20, 0.62, 0.62, 0, 2.4, O, true);
    // Zuschauerraum
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.stueck('kinositze', s * 3.9, 3.6 - i * 1.3, 6, 0.7, 0, 0.95, N); for (const s of [-1, 1]) for (const zz of [6.6, 8.4]) g.stueck('kinositze', s * 4.2, zz, 6, 0.7, RG, 0.95, N);
    // Bühne: das Zimmer des Hexenmeisters
    g.stueck('hexenkessel', -2.6, -16.6, 1.5, 1.5, BB, 1); g.stueck('schrankregal', 8.35, -11.6, 2.2, 0.5, BB, 2.4, W, true); g.stueck('esstisch', 1.6, -17.8, 2.4, 1.2, BB, 0.8); g.stueck('eimer', -0.8, -15.2, 0.5, 0.5, BB, 0.45); g.stueck('eimer', -4.4, -15.4, 0.5, 0.5, BB, 0.45);
    // Garderobe
    for (const zz of [-18, -15, -12]) { g.stueck('schminktisch', 18.4, zz, 1.7, 0.6, BB, 1.95, W, true); g.stueck('hocker', 17.3, zz, 0.5, 0.5, BB, 0.5); } g.stueck('kleiderstange', 13.4, -10.7, 2.6, 0.7, BB, 1.6, 0, true); g.stueck('sofa', 13.4, -19.2, 2.4, 0.8, BB, 0.5, S); g.stueck('schirmstaender', 10, -19.2, 0.5, 0.5, BB, 0.75);
    // Fundus: Stangen voller Kostüme, dazwischen schmale Gänge
    for (const zz of [-18.4, -16.6, -13, -11.2]) g.stueck('kleiderstange', -15.4, zz, 4.6, 0.7, BB, 1.7, 0, true); g.stueck('kostuem', -18, -14.8, 0.9, 0.9, BB, 2, O, true); g.stueck('reisekoffer', -10.8, -19.2, 1.1, 0.6, BB, 0.5); g.stueck('truhe', -10.6, -11, 1.5, 0.75, BB, 0.85, S); g.stueck('korb', -12, -19, 0.8, 0.8, BB, 0.45);
    // Hinterbühne
    g.stueck('werkbank', 6.6, -26, 2.6, 0.9, BB, 0.9, S); g.stueck('holzstapel', -7.4, -26, 2.4, 0.9, BB, 1.2, S); g.stueck('schaukelpferd', 2.2, -25.6, 1.2, 0.5, BB, 0.8, 0.5); g.stueck('globus', -2, -26, 1, 1, BB, 1.5, 0, true); g.stueck('fass', 0.4, -26, 1, 1, BB, 1.1);
  },
};
// ---------------------------------------------------------------- Langer Jakob
/** Der Aufzug sitzt auf jedem Stockwerk an derselben Stelle der Ostwand. `stock`: Eingang, sechster und zwölfter Stock. */
export const JAKOB = { stock: [0, E1, E2], aufzug: { x: 12.8, z: 0.25 }, /** Dachausstieg im zwölften Stock. */ dach: { x: 12.8, z: 5.2 } } as const;
const jakob: Plan = {
  raum: 'jakob',
  zimmer: [
    ['treppelj', 'Treppenhaus', 5, 13, -11, -1.5, 0, E2 + HZ],
    ['foyerlj', 'Eingang', -5, 13, -1.5, 8, 0, HZ], ['wasch', 'Waschküche', -15, -5, -1.5, 8, 0, HZ], ['radlj', 'Fahrradkeller', -15, 5, -9, -1.5, 0, HZ],
    ['flur6', 'Sechster Stock', -15, 13, -1.5, 2, E1, HZ], ['kuechelj', 'Gemeinschaftsküche', 5, 13, 2, 9, E1, HZ], ['musiklj', 'Bandprobe', -5, 5, 2, 9, E1, HZ], ['budelj', 'Studentenbude', -15, -5, 2, 9, E1, HZ], ['klub', 'Klubraum', -15, 5, -9, -1.5, E1, HZ],
    ['flur12', 'Zwölfter Stock', 5, 13, -1.5, 8, E2, HZ], ['tim', 'Tims Funkzimmer', -8, 5, -1.5, 8, E2, HZ], ['sternlj', 'Sternzimmer', -15, -8, -1.5, 8, E2, HZ], ['atelier', 'Atelier', -15, 5, -9, -1.5, E2, HZ],
  ],
  tueren: [
    [8, -1.5, true, 1.7, 0, 2.7], [-5, 3, false, 1.5, 0, 2.6], [0, -1.5, true, 1.9, 0, 2.7], [-10, -1.5, true, 1.4, 0, 2.6],
    [8, -1.5, true, 1.6, E1, 2.7], [9, 2, true, 1.5, E1, 2.6], [0, 2, true, 1.5, E1, 2.6], [-10, 2, true, 1.5, E1, 2.6], [-3, -1.5, true, 2.6, E1, 2.8], [-12, -1.5, true, 1.4, E1, 2.6],
    [8, -1.5, true, 1.6, E2, 2.7], [5, 3, false, 1.5, E2, 2.7], [-8, 4, false, 1.4, E2, 2.6], [-2, -1.5, true, 1.7, E2, 2.7], [-12, -1.5, true, 1.4, E2, 2.6],
  ],
  fenster: [
    ...[-2.4, 9.6].map((x) => [0, 1, x, 8, 3, 0.4, 3.2] as const), ...[-12.4, -7.8].map((x) => [0, 1, x, 8, 1.8, 1.7, 3.1] as const), ...[-12, -6, 0].map((x) => [0, -1, x, -9, 2, 1.8, 3.2] as const), [0, -1, 9, -11, 1.4, 3.2, 5.6], [0, -1, 9, -11, 1.4, 7.6, 10],
    ...[9, 0, -10].map((x) => [0, 1, x, 9, 3, E1 + 0.9, E1 + 3.2] as const), ...[-11, -5, 1].map((x) => [0, -1, x, -9, 2.6, E1 + 0.8, E1 + 3.2] as const), [-1, 0, -15, 0.25, 1.7, E1 + 0.8, E1 + 3.2],
    [0, 1, 9, 8, 2.8, E2 + 0.8, E2 + 3.2], ...[-4.6, 1.6].map((x) => [0, 1, x, 8, 4.6, E2 + 0.75, E2 + 3.4] as const), [0, 1, -11.5, 8, 2.6, E2 + 0.8, E2 + 3.2], [-1, 0, -15, 3, 2.2, E2 + 0.8, E2 + 3.2], ...[-12, -6, 0].map((x) => [0, -1, x, -9, 3.4, E2 + 0.6, E2 + 3.4] as const),
  ],
  einbau: [
    ...[E1, E2].map((y) => ['treppelj', 'beton', 5, 13, -4.2, -1.5, y - 0.4, y] as const), ...[0, E1].map((y) => ['treppelj', 'beton', 5, 13, -11, -8.4, y + 1.85, y + 2.2] as const),
  ],
  moebel: (g) => {
    for (const y of [0, E1]) { g.stiege('betontreppe', 11.05, -6.3, 4.2, 3.4, N, y, y + 2.2); g.stiege('betontreppe', 6.95, -6.3, 4.2, 3.4, S, y + 2.2, y + ETAGE); }
    brust(g, 'stahlgelaender', 9.2, -4.15, 12.8, -4.15, E2); brust(g, 'stahlgelaender', 8.75, -8.4, 8.75, -4.2, E1 + 2.2, 0.9, 0.12);
    // Eingang: Briefkästen, Snackautomat, eine Ecke zum Warten
    g.stueck('briefkasten', -3.1, -1.15, 3.4, 0.3, 0, 2, S, true); g.stueck('briefkasten', 4, -1.15, 3.4, 0.3, 0, 2, S, true); g.stueck('automat', 11.9, -0.95, 1.1, 0.8, 0, 2, S, true);
    g.stueck('couch', 12.2, 4.4, 2.2, 0.9, 0, 0.45, W); g.stueck('topfpflanze', 12.2, 6.9, 0.6, 0.6, 0, 1.5); g.stueck('topfpflanze', -4.2, 7.2, 0.6, 0.6, 0, 1.5); g.stueck('rundtisch', 10.2, 4.4, 1.1, 1.1, 0, 0.55); g.stueck('bank3', -4.4, 0.6, 1.8, 0.5, 0, 0.46, O);
    // Waschküche: links die Maschinen, rechts die Trockner, dazwischen die Leine
    for (let i = 0; i < 5; i++) g.stueck('waschmaschine', -14.35, 0.4 + i * 1.02, 0.95, 0.85, 0, 1, O); for (let i = 0; i < 3; i++) g.stueck('trockner', -5.65, 5.05 + i * 1.02, 0.95, 0.85, 0, 2, W, true);
    g.stueck('waescheleine', -9.9, 1.2, 4.6, 0.5, 0, 2.1, S, true); g.stueck('korb', -13, 6.9, 0.8, 0.8, 0, 0.45); g.stueck('korb', -8.4, 5.4, 0.8, 0.8, 0, 0.45); g.stueck('bank3', -10, 7, 2.4, 0.5, 0, 0.46, N);
    // Fahrradkeller
    for (let i = 0; i < 6; i++) g.stueck('fahrrad', -13.4 + i * 1.15, -8, 0.55, 1.75, 0, 1.05, N); for (let i = 0; i < 4; i++) g.stueck('fahrrad', -7.6 + i * 1.15, -2.6, 0.55, 1.75, 0, 1.05, S);
    g.stueck('werkbank', 3.9, -6, 2.6, 0.9, 0, 0.9, W); g.stueck('montagestaender', 1.2, -7.2, 1.7, 0.6, 0, 1.7, N, true); g.stueck('eimer', 2.9, -8.3, 0.5, 0.5, 0, 0.45); g.stueck('schrankregal', -14.45, -4.4, 2.2, 0.5, 0, 2.2, O, true);
    // Sechster Stock
    g.stueck('schuhregal', -6.4, 1.6, 2, 0.4, E1, 1, N); g.stueck('topfpflanze', -14.2, 1.3, 0.6, 0.6, E1, 1.5); g.stueck('tretroller', 5, 1.55, 1.1, 0.3, E1, 1, N, true); g.stueck('schuhregal', 5.6, -1.1, 1.6, 0.4, E1, 1, S);
    g.stueck('kuechenzeile', 12.45, 5.9, 5, 0.7, E1, 0.92, W); g.stueck('kuehlschrank', 12.35, 2.9, 0.85, 0.8, E1, 2, W, true); g.stueck('esstisch', 7.8, 6, 3, 1.2, E1, 0.78, O); for (const [x, z, w] of [[6.6, 5, O], [6.6, 6, O], [6.6, 7, O], [9, 5, W], [9, 6, W], [9, 7, W]] as const) g.stueck('stuhl2', x, z, 0.5, 0.5, E1, 0.46, w);
    g.stueck('schlagzeug', -2.9, 7.2, 2, 1.6, E1, 1.1, N); g.stueck('keyboard', 1.6, 6.9, 1.4, 0.45, E1, 0.95, N); g.stueck('verstaerker', 4.2, 5.2, 0.8, 0.5, E1, 0.9, W); g.stueck('verstaerker', 4.2, 6.6, 0.8, 0.5, E1, 0.9, W); g.stueck('gitarre', 4.2, 3.6, 0.5, 0.5, E1, 1.2, W, true); g.stueck('gitarre', -4.3, 4, 0.5, 0.5, E1, 1.2, 0.4, true); g.stueck('hocker', 1.6, 7.8, 0.5, 0.5, E1, 0.5); g.stueck('mikro', 0.2, 5.4, 0.4, 0.4, E1, 1.5, N, true);
    g.stueck('hochbett', -13.5, 7.9, 2.2, 1.3, E1, 1.9, N, true); g.stueck('computertisch', -6, 5.4, 1.9, 0.85, E1, 0.76, W); g.stueck('drehstuhl', -7.3, 5.4, 0.55, 0.55, E1, 0.5, O); g.stueck('schuhregal', -14.4, 4.2, 2, 0.45, E1, 1.9, O); g.stueck('sitzsack', -9.6, 5.8, 1, 1, E1, 0.5); g.stueck('skateboard', -8.2, 3.2, 0.9, 0.3, E1, 0.14, 0.5);
    g.stueck('tischkicker', -5.6, -5.6, 1.6, 0.95, E1, 0.92, O); g.stueck('couch', -13.9, -5.8, 2.6, 0.95, E1, 0.45, O); g.stueck('couch', -11.8, -3, 2.2, 0.95, E1, 0.45, N); g.stueck('rundtisch', -11.7, -5.8, 1.1, 1.1, E1, 0.5); g.stueck('fernseher', -8.9, -6, 0.5, 1.8, E1, 1.5, O, true); g.stueck('sitzsack', -10, -7.8, 1, 1, E1, 0.5); g.stueck('tischtennis', 1.2, -5.3, 2.75, 1.5, E1, 0.76, S); g.stueck('topfpflanze', 4.2, -8.2, 0.6, 0.6, E1, 1.5);
    // Zwölfter Stock
    g.stueck('topfpflanze', 6, 7.1, 0.6, 0.6, E2, 1.5); g.stueck('bank3', 5.7, 0.4, 1.6, 0.5, E2, 0.46, O); g.stueck('schuhregal', 11.8, -1.1, 1.6, 0.4, E2, 1, S);
    // Tims Reich: Funkpult, Fernrohr am großen Fenster, Hochbett, Stadtplan
    g.stueck('funkpult', 1.6, -0.75, 2.8, 0.9, E2, 0.78, S); g.stueck('drehstuhl', 1.6, 0.6, 0.55, 0.55, E2, 0.5, N); g.stueck('fernrohr', -2, 6.3, 0.9, 0.9, E2, 1.55, S, true); g.stueck('hochbett', -6.7, 0.6, 2.2, 1.3, E2, 1.9, O, true); g.stueck('sitzsack', -5.4, 6.6, 1, 1, E2, 0.5); g.stueck('schuhregal', -5, -1.05, 1.6, 0.4, E2, 1.4, S); g.stueck('truhe', 3.9, 6.9, 1.4, 0.75, E2, 0.6, N); g.stueck('funkgeraete', 4.35, 0.2, 1.6, 0.6, E2, 1.7, W, true);
    // Sternzimmer
    g.stueck('fernrohr', -13.2, 5.6, 0.9, 0.9, E2, 1.55, S, true); g.stueck('sitzsack', -10, 6.4, 1, 1, E2, 0.5); g.stueck('sitzsack', -11.4, 1.6, 1, 1, E2, 0.5); g.stueck('schrankregal', -8.45, 0.6, 2, 0.5, E2, 2.2, W, true); g.stueck('computertisch', -14.3, 0.4, 1.8, 0.8, E2, 0.76, O);
    // Atelier: ganz Weimar aus Holz, dazu Zeichentische
    g.stueck('stadtmodell', -5.6, -5.2, 5, 3.6, E2, 0.9, S); for (const x of [-13.2, -11]) g.stueck('zeichentisch', x, -7.6, 1.6, 0.9, E2, 1, S); g.stueck('zeichentisch', 1.2, -7.6, 1.6, 0.9, E2, 1, S); g.stueck('hocker', -13.2, -6.5, 0.5, 0.5, E2, 0.5); g.stueck('hocker', 1.2, -6.5, 0.5, 0.5, E2, 0.5); g.stueck('modellregal', 4.45, -5.2, 3, 0.6, E2, 2.2, W, true); g.stueck('topfpflanze', -14.2, -2.3, 0.6, 0.6, E2, 1.5);
  },
};

// ---------------------------------------------------------------- Gerberhaus
/** Das bunte Haus in der Gerberstraße: unten Konzertsaal, Druckerei und Radwerkstatt, oben Küche, Proberaum und Atelier, ganz oben der Dachboden. */
export const GERBER = { stock: [0, E1, E2], buehne: 1, /** Oberkante der Lampenbrücke quer durch den Saal, und wo sie hängt. */ bruecke: 5.8, brueckeZ: -1 } as const;
const gerber: Plan = {
  raum: 'gerber',
  zimmer: [
    ['treppege', 'Treppenhaus', -14, -6, -11, -1.5, 0, E2 + HZ],
    ['flurge', 'Eingang', -16, -6, -1.5, 9, 0, HZ], ['konzert', 'Konzertsaal', -6, 10, -11, 9, 0, E1 + HZ], ['druck', 'Druckwerkstatt', 10, 20, -11, -1, 0, HZ], ['radge', 'Radwerkstatt', 10, 20, -1, 9, 0, HZ],
    ['kuechege', 'Küche für alle', -16, -6, -1.5, 9, E1, HZ], ['probe', 'Proberaum', 10, 20, -11, -1, E1, HZ], ['malge', 'Atelier', 10, 20, -1, 9, E1, HZ],
    ['dachge', 'Dachboden', -6, 10, -11, 9, E2, HZ],
  ],
  tueren: [
    [-11, -1.5, true, 1.8, 0, 2.7], [-6, 3.4, false, 2.6, 0, 3], [10, -4.6, false, 1.8, 0, 2.7], [10, 4, false, 1.8, 0, 2.7], [15, -1, true, 1.7, 0, 2.6],
    [-11, -1.5, true, 1.6, E1, 2.7], [-6, 3.4, false, 1.8, E1, 2.7], [10, -4.6, false, 1.6, E1, 2.7], [10, 4, false, 1.6, E1, 2.7], [15, -1, true, 1.5, E1, 2.6],
    [-6, -2.85, false, 1.6, E2, 2.7],
  ],
  fenster: [
    [0, -1, -10, -11, 1.4, 3.2, 5.6], [0, -1, -10, -11, 1.4, 7.6, 10], [0, 1, -8, 9, 1.8, 1, 3.2], [-1, 0, -16, 3.4, 2, 1, 3.2],
    ...[-1.4, 5.4].flatMap((x) => [[0, 1, x, 9, 2.4, 1, 3.3] as const, [0, 1, x, 9, 2.4, E1 + 0.9, E1 + 3.2] as const]),
    ...[12.6, 17.4].map((x) => [0, -1, x, -11, 2.2, 1, 3.2] as const), [1, 0, 20, -6, 2.6, 1, 3.2], ...[12.6, 17.4].map((x) => [0, 1, x, 9, 2.2, 0.9, 3.2] as const),
    ...[-13.4, -8.8].map((x) => [0, 1, x, 9, 1.9, E1 + 0.9, E1 + 3.1] as const), [-1, 0, -16, 3.4, 1.9, E1 + 0.9, E1 + 3.1],
    [0, -1, 15, -11, 1.8, E1 + 1.2, E1 + 3.1], ...[12.6, 17.4].map((x) => [0, 1, x, 9, 2.6, E1 + 0.7, E1 + 3.3] as const), [1, 0, 20, 4, 3.2, E1 + 0.7, E1 + 3.3],
    ...[-2.4, 2, 6.4].map((x) => [0, 1, x, 9, 1.7, E2 + 0.9, E2 + 2.9] as const), ...[-1, 5].map((x) => [0, -1, x, -11, 1.7, E2 + 0.9, E2 + 2.9] as const),
  ],
  einbau: [
    ...[E1, E2].map((y) => ['treppege', 'beton', -14, -6, -4.2, -1.5, y - 0.4, y] as const), ...[0, E1].map((y) => ['treppege', 'beton', -14, -6, -11, -8.4, y + 1.85, y + 2.2] as const),
    ['konzert', 'bohlen', -2.8, 6.6, -11, -6.2, TIEF, GERBER.buehne],
    // Galerie ringsum, vorn über der Bühne offen
    ['konzert', 'stahl', -6, -3, -11, 9, E1 - 0.45, E1], ['konzert', 'stahl', 7, 10, -11, 9, E1 - 0.45, E1], ['konzert', 'stahl', -3, 7, 6, 9, E1 - 0.45, E1],
    ['konzert', 'stahl', -3, 7, GERBER.brueckeZ - 0.55, GERBER.brueckeZ + 0.55, GERBER.bruecke - 0.3, GERBER.bruecke],
  ],
  moebel: (g) => {
    for (const y of [0, E1]) { g.stiege('betontreppe', -7.95, -6.3, 4.2, 3.4, N, y, y + 2.2); g.stiege('betontreppe', -12.05, -6.3, 4.2, 3.4, S, y + 2.2, y + ETAGE); }
    brust(g, 'stahlgelaender', -9.8, -4.15, -6.2, -4.15, E2); brust(g, 'stahlgelaender', -10.25, -8.4, -10.25, -4.2, E1 + 2.2, 0.9, 0.12);
    // Eingang
    g.stueck('couch', -15.2, 6.6, 2.4, 0.9, 0, 0.45, O); g.stueck('schwarzbrett', -6.5, 6.8, 2.4, 0.3, 0, 2.2, W, true); g.stueck('kistenstapel', -14.9, -0.4, 1.5, 0.9, 0, 1.2, S); g.stueck('schirmstaender', -13.2, 8.4, 0.5, 0.5, 0, 0.8);
    // Konzertsaal: Schlagzeug, Verstärker, zwei Lautsprechertürme, hinten Mischpult und Saftbar
    g.stiege('holztreppe', 7.9, -8.6, 2.4, 1.5, W, 0, GERBER.buehne);
    g.stueck('schlagzeug', 1.9, -9.4, 2, 1.6, GERBER.buehne, 1.1, S); g.stueck('keyboard', 5.2, -8, 1.4, 0.45, GERBER.buehne, 0.95, S); for (const x of [-1.6, 4.2]) g.stueck('verstaerker', x, -10.3, 0.9, 0.5, GERBER.buehne, 1, S); g.stueck('gitarre', -0.4, -9.9, 0.5, 0.5, GERBER.buehne, 1.2, S, true); for (const x of [0, 3.6]) g.stueck('mikro', x, -7, 0.4, 0.4, GERBER.buehne, 1.5, S, true);
    for (const x of [-4.4, 8.5]) g.stueck('boxturm', x, -6.2, 1.5, 1.2, 0, 2.7, S);
    g.stueck('mischpult', 2, 4.4, 2.6, 1, 0, 1, N); g.stueck('saftbar', -4.6, 6.6, 3.2, 0.9, 0, 1.1, O); for (const z of [5.6, 6.6, 7.6]) g.stueck('hocker', -3.4, z, 0.45, 0.45, 0, 0.6); g.stueck('couch', 8.9, 7.4, 2.4, 0.95, 0, 0.45, W); g.stueck('kistenstapel', 6, 7.9, 1.5, 0.9, 0, 1.2, N);
    brust(g, 'stahlgelaender', -3.12, -11, -3.12, -1.7, E1); brust(g, 'stahlgelaender', -3.12, -0.3, -3.12, 6, E1); brust(g, 'stahlgelaender', 7.12, -11, 7.12, -1.7, E1); brust(g, 'stahlgelaender', 7.12, -0.3, 7.12, 6, E1); brust(g, 'stahlgelaender', -3, 6.12, 7, 6.12, E1);
    for (const x of [-1.6, 5.4]) g.stueck('bank3', x, 8.4, 2, 0.5, E1, 0.46, N);
    // Druckwerkstatt: das Karussell mit den vier Sieben, Trockengestell, Farbregal, Leine voller Plakate
    g.stueck('siebdruck', 15, -6.2, 3, 3, 0, 1.05, S); g.stueck('trockengestell', 11, -9, 1.7, 0.9, 0, 1.9, O, true); g.stueck('farbregal', 19.4, -9.2, 2.6, 0.6, 0, 2.3, W, true); g.stueck('schneidetisch', 18.8, -2.6, 2.2, 1.2, 0, 0.9, W); g.stueck('plakatleine', 13, -1.7, 3.6, 0.4, 0, 2.5, S, true); g.stueck('eimer', 11.2, -6.8, 0.45, 0.45, 0, 0.4); g.stueck('eimer', 18.9, -4.6, 0.45, 0.45, 0, 0.4); g.stueck('drehstuhl', 17.3, -2.8, 0.55, 0.55, 0, 0.5, O);
    // Radwerkstatt
    g.stueck('werkbank', 19.3, 4, 3, 0.9, 0, 0.9, W); g.stueck('montagestaender', 15.4, 4.4, 1.7, 0.6, 0, 1.7, N, true); for (let i = 0; i < 5; i++) g.stueck('fahrrad', 11.6 + i * 1.15, 7.8, 0.55, 1.75, 0, 1.05, N); g.stueck('schrankregal', 11.6, -0.55, 2, 0.5, 0, 2.2, S, true); g.stueck('kistenstapel', 18.8, 0, 1.5, 0.9, 0, 1.2, S);
    // Küche für alle: eine lange Tafel
    g.stueck('kuechenzeile', -15.4, 6, 4.6, 0.7, E1, 0.92, O); g.stueck('kuehlschrank', -15.3, 0, 0.85, 0.8, E1, 2, O, true); g.stueck('esstisch', -10.6, 4.4, 4.6, 1.3, E1, 0.78, S); for (const x of [-12.2, -11.1, -10, -8.9]) for (const s of [-1, 1]) g.stueck('stuhl2', x, 4.4 + s * 1.15, 0.5, 0.5, E1, 0.46, s > 0 ? N : S); g.stueck('topfpflanze', -6.8, 8.2, 0.6, 0.6, E1, 1.5); g.stueck('schuhregal', -7.4, -1.1, 1.8, 0.4, E1, 1, S);
    // Proberaum
    g.stueck('schlagzeug', 17.6, -9, 2, 1.6, E1, 1.1, S); for (const x of [11.4, 12.8]) g.stueck('verstaerker', x, -10.4, 0.9, 0.5, E1, 1, S); for (const z of [-7.6, -6.4]) g.stueck('gitarre', 10.7, z, 0.5, 0.5, E1, 1.2, O, true); g.stueck('keyboard', 19.3, -5.2, 1.4, 0.45, E1, 0.95, W); g.stueck('mikro', 14.6, -6.6, 0.4, 0.4, E1, 1.5, S, true); g.stueck('couch', 18.6, -1.8, 2.4, 0.95, E1, 0.45, N); g.stueck('sitzsack', 12, -2.4, 1, 1, E1, 0.5);
    // Atelier: Staffeleien, Farben, ein Sofa zum Nachdenken
    g.stueck('staffelei', 13.2, 6.6, 1.1, 0.8, E1, 1.9, N, true); g.stueck('staffelei', 16.4, 7, 1.1, 0.8, E1, 1.9, N, true); g.stueck('staffelei', 18.6, 5.2, 1.1, 0.8, E1, 1.9, W, true); g.stueck('farbregal', 12.6, -0.5, 2.6, 0.6, E1, 2.3, S, true); g.stueck('zeichentisch', 18.8, 0.6, 1.6, 0.9, E1, 1, W); g.stueck('hocker', 17.7, 0.6, 0.5, 0.5, E1, 0.5); g.stueck('eimer', 14.8, 6.8, 0.45, 0.45, E1, 0.4); g.stueck('sitzsack', 15.2, 3, 1, 1, E1, 0.5);
    // Dachboden: alles, was mal eine Bühne war
    g.stueck('kistenstapel', 8.9, -9.8, 1.5, 0.9, E2, 1.2, W); g.stueck('kistenstapel', 6.6, -10.2, 1.5, 0.9, E2, 1.2, S); g.stueck('truhe', -4.9, 7.6, 1.6, 0.8, E2, 0.85, O); g.stueck('puppe', 8.8, 6.6, 0.6, 0.6, E2, 1.7, W, true); g.stueck('plakatleine', 2, -3.4, 4.4, 0.4, E2, 2.5, S, true); g.stueck('sofa', 2, 8, 2.6, 0.8, E2, 0.5, N); g.stueck('rundtisch', 2, 6.2, 1.2, 1.2, E2, 0.6); g.stueck('schrankregal', 9.4, 1, 2.4, 0.5, E2, 2.2, W, true); g.stueck('boxturm', -4.8, -9.8, 1.5, 1.2, E2, 2.7, S); g.stueck('trockengestell', 9.3, -4.4, 1.7, 0.9, E2, 1.9, W, true);
  },
};
export const PLAENE: readonly Plan[] = [schloss, rathaus, atrium, gartenhaus, schiller, theater, jakob, gerber];
