import type { Zufall } from '../../core/rng';

/**
 * Die Räume der Arena: Grundrisse von Hand, Besetzung aus der Raumnummer. Ein Feld ist eine Einheit groß, die Mitte des
 * Raums liegt bei (0, 0), kleines z ist oben im Bild. Oben in der Mitte sitzt das Tor, unten in der Mitte beginnt der Held.
 */
export const BREITE = 9;
export const LAENGE = 15;
export const HALB_B = BREITE / 2;
export const HALB_L = LAENGE / 2;
export const START = { x: 0, z: 5.8 };

/** `#` hält alles auf, `~` nur die Füße: Über Wasser fliegen Kugeln hinweg. */
export const GRUNDRISSE: readonly (readonly string[])[] = [
  ['.........', '.........', '.........', '.........', '.##...##.', '.........', '.........', '.........', '.........', '.##...##.', '.........', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '..#...#..', '.........', '.........', '....#....', '...###...', '....#....', '.........', '.........', '..#...#..', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '.........', '.~~...~~.', '.~~...~~.', '.........', '.........', '.........', '.~~...~~.', '.~~...~~.', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '###......', '.........', '.........', '......###', '.........', '.........', '###......', '.........', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '.........', '..#...#..', '..#...#..', '.........', '...~~~...', '...~~~...', '.........', '..#...#..', '..#...#..', '.........', '.........', '.........'],
  ['.........', '.........', '.#.....#.', '.........', '...#.#...', '.........', '.#.....#.', '.........', '...#.#...', '.........', '.#.....#.', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '.........', '..~~~~~..', '..~...~..', '......~..', '..~......', '..~...~..', '..~~~~~..', '.........', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '.##......', '.#.......', '.........', '......##.', '......#..', '.........', '..#......', '.##......', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '..#####..', '.........', '.........', '.~.....~.', '.~.....~.', '.~.....~.', '.........', '..##.##..', '.........', '.........', '.........', '.........'],
];
/** Für Bosse: viel Platz und vier Pfeiler, hinter denen man in Deckung gehen kann. */
export const BOSSRAUM: readonly string[] = ['.........', '.........', '.........', '.........', '.#.....#.', '.........', '.........', '.........', '.........', '.........', '.#.....#.', '.........', '.........', '.........', '.........'];

export type Art = 'maus' | 'ente' | 'auto' | 'frosch' | 'puppe' | 'kreisel' | 'boss';
export type Platz = { art: Art; x: number; z: number };
export type Raum = {
  nr: number;
  /** 0 bis 3: Wiese, Strand, Eis, Jahrmarkt. Nach jedem Boss kommt der nächste Ort. */
  ort: number;
  /** Wie oft man schon einmal ganz herum ist. */
  runde: number;
  boss: boolean;
  /** Zeile für Zeile: 0 frei, 1 Klotz, 2 Wasser. */
  felder: Uint8Array;
  wellen: Platz[][];
};

export const BOSS_ALLE = 5;
export const ortVon = (nr: number) => Math.floor((nr - 1) / BOSS_ALLE) % 4;

/** Ab welchem Raum es wen gibt und wie viel er vom Vorrat eines Raums verbraucht. */
export const NEU_AB: readonly (readonly [Art, number, number])[] = [
  ['maus', 1, 1], ['ente', 2, 1.6], ['auto', 3, 2], ['frosch', 4, 2], ['puppe', 6, 2.4], ['kreisel', 8, 2.6],
];

export const feldNr = (x: number, z: number) => {
  const [s, r] = [Math.floor(x + HALB_B), Math.floor(z + HALB_L)];
  return s < 0 || r < 0 || s >= BREITE || r >= LAENGE ? -1 : r * BREITE + s;
};
export const feldMitte = (nr: number) => ({ x: (nr % BREITE) - HALB_B + 0.5, z: Math.floor(nr / BREITE) - HALB_L + 0.5 });

function gitter(plan: readonly string[], gespiegelt: boolean): Uint8Array {
  const f = new Uint8Array(BREITE * LAENGE);
  plan.forEach((zeile, r) => {
    for (let s = 0; s < BREITE; s++) {
      const c = zeile[gespiegelt ? BREITE - 1 - s : s];
      f[r * BREITE + s] = c === '#' ? 1 : c === '~' ? 2 : 0;
    }
  });
  return f;
}

export function raumBauen(nr: number, z: Zufall, vorher = -1): { raum: Raum; plan: number } {
  const boss = nr % BOSS_ALLE === 0;
  let plan = nr === 1 ? 0 : z.ganzzahl(GRUNDRISSE.length);
  if (plan === vorher) plan = (plan + 1) % GRUNDRISSE.length;
  const felder = gitter(boss ? BOSSRAUM : GRUNDRISSE[plan]!, z.zahl() < 0.5);
  const raum: Raum = { nr, ort: ortVon(nr), runde: Math.floor((nr - 1) / (BOSS_ALLE * 4)), boss, felder, wellen: [] };
  if (boss) {
    raum.wellen = [[{ art: 'boss', x: 0, z: -4 }]];
    return { raum, plan };
  }
  // Nur die obere Hälfte und nie dicht am Start: Niemand soll getroffen werden, bevor er sich umgesehen hat.
  const frei = [...felder.keys()].filter((i) => !felder[i] && Math.floor(i / BREITE) < 9);
  const da = NEU_AB.filter(([, ab]) => nr >= ab);
  const neu = NEU_AB.find(([, ab]) => ab === nr);
  let vorrat = 2.6 + Math.min(nr, 24) * 0.62;
  const alle: Platz[] = [];
  const setzen = (art: Art, kosten: number) => {
    const m = feldMitte(frei.splice(z.ganzzahl(frei.length), 1)[0]!);
    alle.push({ art, ...m });
    vorrat -= kosten;
  };
  if (neu && nr > 1) setzen(neu[0], neu[2]);
  while (vorrat >= 1 && alle.length < 14) {
    const passt = da.filter(([, , k]) => k <= vorrat);
    const [art, , k] = passt[z.ganzzahl(passt.length)]!;
    setzen(art, k);
  }
  // Mehr als sieben auf einmal sind kein Kampf mehr, sondern Gewimmel: Der Rest kommt als Nachschub.
  const je = alle.length > 7 ? Math.ceil(alle.length / 2) : alle.length;
  raum.wellen = [alle.slice(0, je), alle.slice(je)].filter((w) => w.length);
  return { raum, plan };
}
