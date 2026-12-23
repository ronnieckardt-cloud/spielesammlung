/**
 * Tag und Nacht. Ein Tag dauert acht Minuten, davon ist nur knapp ein Viertel Nacht — und auch die bleibt hell genug,
 * dass man jeden Weg sieht. `t` läuft von 0 bis 1: 0 = Mittag, 0,5 = Mitternacht.
 */
export const TAG_DAUER = 480;
export const START_ZEIT = 0.9;

type Farbe = readonly [number, number, number];
export type Stimmung = { oben: Farbe; unten: Farbe; dunst: Farbe; sonne: Farbe; staerke: number; grund: number; schattenfarbe: Farbe; nacht: number };

const s = (t: number, oben: string, unten: string, sonne: string, staerke: number, grund: number, schattenfarbe: string, nacht: number) => ({ t, oben: hex(oben), unten: hex(unten), dunst: hex(unten), sonne: hex(sonne), staerke, grund, schattenfarbe: hex(schattenfarbe), nacht });
function hex(h: string): Farbe {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const TAFEL = [
  s(0, '#4b97d9', '#d6ebf2', '#fff0d8', 3.1, 2.25, '#c6d6ea', 0),
  s(0.2, '#4f8fcf', '#f0e6cf', '#ffe2b4', 2.9, 2.1, '#c8d0e6', 0),
  s(0.33, '#5a6fb4', '#f6b58c', '#ffb880', 2.5, 1.8, '#a9a6d2', 0.25),
  s(0.41, '#27356f', '#8d6f9d', '#a6b2ff', 1.2, 1.7, '#8f98d2', 0.9),
  s(0.5, '#16234f', '#3f5188', '#a9c2ff', 1.2, 1.75, '#8796d8', 1),
  s(0.59, '#24386f', '#7f7ba9', '#b3bfff', 1.15, 1.75, '#939ed6', 0.9),
  s(0.67, '#6f9bd0', '#f8cfae', '#ffcb9a', 2.5, 1.9, '#b3b6dc', 0.2),
  s(0.78, '#559bd8', '#e0ecee', '#ffeccf', 3, 2.2, '#c8d4ea', 0),
  s(1, '#4b97d9', '#d6ebf2', '#fff0d8', 3.1, 2.25, '#c6d6ea', 0),
];

export function stimmung(t: number): Stimmung {
  const u = ((t % 1) + 1) % 1;
  let i = 1;
  while (i < TAFEL.length - 1 && TAFEL[i]!.t < u) i++;
  const [a, b] = [TAFEL[i - 1]!, TAFEL[i]!];
  const k = (u - a.t) / (b.t - a.t);
  const z = (x: number, y: number) => x + (y - x) * k;
  const f = (x: Farbe, y: Farbe): Farbe => [z(x[0], y[0]), z(x[1], y[1]), z(x[2], y[2])];
  return {
    oben: f(a.oben, b.oben), unten: f(a.unten, b.unten), dunst: f(a.dunst, b.dunst), sonne: f(a.sonne, b.sonne),
    staerke: z(a.staerke, b.staerke), grund: z(a.grund, b.grund), schattenfarbe: f(a.schattenfarbe, b.schattenfarbe), nacht: z(a.nacht, b.nacht),
  };
}

/** Die Uhr am Rathausturm, in Stunden. */
export const uhrzeit = (t: number): number => (12 + t * 24) % 24;
