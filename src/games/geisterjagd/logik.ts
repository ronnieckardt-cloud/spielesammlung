import { schritt } from '../../core/rng';
import { labyrinthFuerLevel } from './erzeuger';
import { istWand, schluessel } from './labyrinth';
import type { Labyrinth, Position } from './labyrinth';

/**
 * Geisterjagd: Punkte fressen, vier Geister mit eigener Taktik ausweichen.
 * Reine Logik, kein React — testbar ohne Klick. Bewegung ist kachelweise,
 * nicht in Pixeln — jede Position ist immer eine ganze Rasterzelle.
 */

export type Richtung = 'up' | 'down' | 'left' | 'right';

const VERSATZ: Record<Richtung, Position> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const GEGENRICHTUNG: Record<Richtung, Richtung> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const ALLE_RICHTUNGEN: readonly Richtung[] = ['up', 'down', 'left', 'right'];

export type GeistModus = 'streuen' | 'jagen' | 'angst' | 'augen';

export type Geist = {
  id: 0 | 1 | 2 | 3;
  position: Position;
  richtung: Richtung;
  modus: GeistModus;
  angstZeitRest: number;
  bewegungRest: number;
  /** Sekunden, bis der Geist losläuft. Vier auf einmal gleich zu Beginn wären eine Wand. */
  wartet: number;
};

export type ExtraArt = 'frost' | 'schild' | 'tempo';

export type Spieler = {
  position: Position;
  richtung: Richtung;
  gepuffert: Richtung | null;
  bewegungRest: number;
};

export type Zustand = {
  labyrinth: Labyrinth;
  spieler: Spieler;
  geister: readonly Geist[];
  punkte: ReadonlySet<string>;
  kraftpillen: ReadonlySet<string>;
  score: number;
  leben: number;
  level: number;
  modusPhase: number;
  modusZeitRest: number;
  vorbei: boolean;
  /** true = in dieser Runde gelang ein Volltreffer (alle vier Geister gleichzeitig gefangen). */
  gewonnen: boolean;
  saat: number;
  /** Sekunden bis zum Losgehen, zu Beginn eines Levels und nach einem verlorenen Leben. */
  bereit: number;
  /** Wie viele Geister mit derselben Kraftpille schon gefangen sind. */
  kette: number;
  /** Was gerade zum Einsammeln daliegt, samt Restzeit. */
  extra: { art: ExtraArt; position: Position; rest: number } | null;
  /** Wie viele Extras in diesem Level schon erschienen sind. */
  extrasGezeigt: number;
  frostRest: number;
  tempoRest: number;
  schild: boolean;
  /** Kurz unverwundbar, nachdem der Schild einen Treffer geschluckt hat. */
  schonRest: number;
  /** Was gerade passiert ist, nur für Ton und Anzeige. `tick` zählt hoch. */
  ereignis: { tick: number; art: Ereignis; punkte: number };
};

export type Ereignis = 'keins' | 'geist' | 'extra' | 'schild' | 'leben' | 'level' | 'volltreffer';

export const BEREIT_DAUER = 1.6;
export const FROST_DAUER = 4;
export const TEMPO_DAUER = 6;
export const EXTRA_LIEGT = 9;
const PUNKTE_PRO_EXTRA = 100;
const PUNKTE_PRO_LEVEL = 250;
const EXTRA_FOLGE: readonly ExtraArt[] = ['schild', 'frost', 'tempo'];
/** So lange wartet jeder Geist, bevor er losläuft. */
const GEIST_WARTET = [0, 1.5, 4, 7] as const;

export const STARTLEBEN = 3;
/** Angst-Dauer auf Level 1. Ab da sinkt sie, siehe `angstDauerFuerLevel`. */
export const ANGST_DAUER = 8;
const PUNKTE_PRO_PUNKT = 10;
const PUNKTE_PRO_KRAFTPILLE = 50;
const PUNKTE_PRO_GEIST = 200;
const PUNKTE_ALLE_GEISTER_BONUS = 1000;

/**
 * Streuen/Jagen nach fester, eigener Zeittabelle (nicht die Original-Werte).
 * Der letzte Eintrag dauert für immer — ab dann wird nur noch gejagt.
 */
const MODUS_ZEITTABELLE: readonly { modus: 'streuen' | 'jagen'; dauer: number }[] = [
  { modus: 'streuen', dauer: 7 },
  { modus: 'jagen', dauer: 20 },
  { modus: 'streuen', dauer: 7 },
  { modus: 'jagen', dauer: 20 },
  { modus: 'streuen', dauer: 5 },
  { modus: 'jagen', dauer: 20 },
  { modus: 'streuen', dauer: 5 },
  { modus: 'jagen', dauer: Infinity },
];

export function spielerIntervall(level: number): number {
  return Math.max(0.115, 0.165 - (level - 1) * 0.008);
}

function geistBasisIntervall(level: number): number {
  return Math.max(0.12, 0.21 - (level - 1) * 0.012);
}

/**
 * Beide Tempo-Regler oben sind ab Level 8 am Anschlag (0,115 und 0,12) — ohne
 * eine weitere Stellschraube wurde das Spiel ab da nie wieder schwerer, egal
 * wie weit man kam. Die Streuen-Phasen sind der billigste Hebel dagegen: Sie
 * sind die einzigen Pausen, in denen die Geister nicht hinter dem Spieler her
 * sind, sondern in ihre Ecken abziehen. Ab Level 5 werden sie kürzer, ab
 * Level 8 dauern sie nur noch 40 Prozent. Weiter herunter absichtlich nicht —
 * eine Streuen-Phase unter zwei Sekunden nimmt man gar nicht mehr als Pause
 * wahr, sie wäre dann nur noch ein Zucken der Geister.
 *
 * Die Jagd-Phasen bleiben unverändert: Die letzte dauert ohnehin ewig, und
 * längeres Jagen ändert nichts, solange man dazwischen keine Luft bekommt.
 */
export function streuFaktorFuerLevel(level: number): number {
  return Math.max(0.4, 1 - Math.max(0, level - 4) * 0.15);
}

/** Die Dauer einer Phase der Zeittabelle, mit dem Level verrechnet. */
export function modusDauer(phase: number, level: number): number {
  const eintrag = MODUS_ZEITTABELLE[phase]!;
  return eintrag.modus === 'streuen' ? eintrag.dauer * streuFaktorFuerLevel(level) : eintrag.dauer;
}

/**
 * Wie lange die Geister nach einer Kraftpille ängstlich bleiben — die zweite
 * Stellschraube, die über Level 6 hinaus noch greift.
 *
 * Auf Stufe 1 sind acht Sekunden reichlich Zeit, alle vier einzusammeln; ab
 * Stufe 9 sind es nur noch drei. Tiefer geht es bewusst nicht: Bei weniger
 * als drei Sekunden ist ein Geist im Nachbargang schlicht nicht mehr zu
 * erreichen, und die Kraftpille verlöre ihren Sinn.
 */
export function angstDauerFuerLevel(level: number): number {
  return Math.max(3, ANGST_DAUER - (level - 1) * 0.7);
}

function istTunnelfeld(labyrinth: Labyrinth, position: Position): boolean {
  return !labyrinth.waende.has(schluessel(0, position.y)) && (position.x <= 2 || position.x >= labyrinth.breite - 3);
}

/** Wie lange ein Schritt des Spielers gerade dauert — auch die Anzeige gleitet genau so lange. */
export function spielerSchrittdauer(z: Zustand): number {
  return spielerIntervall(z.level) * (z.tempoRest > 0 ? 0.7 : 1);
}

export function geistSchrittdauer(z: Zustand, geist: Geist): number {
  return geistIntervall(geist, z.labyrinth, z.level);
}

function geistIntervall(geist: Geist, labyrinth: Labyrinth, level: number): number {
  const basis = geistBasisIntervall(level);
  if (geist.modus === 'augen') return basis * 0.5;
  if (geist.modus === 'angst') return basis * 1.6;
  if (istTunnelfeld(labyrinth, geist.position)) return basis * 1.8;
  return basis;
}

function nachbarPosition(labyrinth: Labyrinth, position: Position, richtung: Richtung): Position {
  const v = VERSATZ[richtung];
  const x = (((position.x + v.x) % labyrinth.breite) + labyrinth.breite) % labyrinth.breite;
  return { x, y: position.y + v.y };
}

/** Alle begehbaren Richtungen von einer Position aus, optional eine ausgeschlossen. */
export function gueltigeRichtungen(
  labyrinth: Labyrinth,
  position: Position,
  ausschluss: Richtung | null,
): Richtung[] {
  return ALLE_RICHTUNGEN.filter((r) => {
    if (r === ausschluss) return false;
    const n = nachbarPosition(labyrinth, position, r);
    return !istWand(labyrinth, n.x, n.y);
  });
}

function kaefigZentrum(labyrinth: Labyrinth): Position {
  const xs = labyrinth.geisterStarts.map((g) => g.x);
  const ys = labyrinth.geisterStarts.map((g) => g.y);
  return {
    x: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length),
    y: Math.round(ys.reduce((a, b) => a + b, 0) / ys.length),
  };
}

function istAmKaefig(labyrinth: Labyrinth, position: Position): boolean {
  const xs = labyrinth.geisterStarts.map((g) => g.x);
  const ys = labyrinth.geisterStarts.map((g) => g.y);
  return (
    position.x >= Math.min(...xs) &&
    position.x <= Math.max(...xs) &&
    position.y >= Math.min(...ys) &&
    position.y <= Math.max(...ys)
  );
}

/** Wohin ein Geist im Streuen-Modus will — die eigene, feste Ecke. */
export function streuZiel(geist: Geist, labyrinth: Labyrinth): Position {
  const ecken: Record<0 | 1 | 2 | 3, Position> = {
    0: { x: labyrinth.breite - 2, y: 1 },
    1: { x: 1, y: 1 },
    2: { x: labyrinth.breite - 2, y: labyrinth.hoehe - 2 },
    3: { x: 1, y: labyrinth.hoehe - 2 },
  };
  return ecken[geist.id];
}

/**
 * Die vier unterschiedlichen Jagd-Taktiken:
 * 0 verfolgt direkt, 1 zielt vor den Spieler, 2 spiegelt Geist 0 durch einen
 * Punkt vor dem Spieler, 3 verfolgt nur aus der Nähe, sonst zieht er sich
 * in seine Ecke zurück.
 */
export function jagdZiel(
  geist: Geist,
  alle: readonly Geist[],
  spieler: Spieler,
  labyrinth: Labyrinth,
): Position {
  if (geist.id === 0) return spieler.position;

  if (geist.id === 1) {
    const v = VERSATZ[spieler.richtung];
    return { x: spieler.position.x + v.x * 4, y: spieler.position.y + v.y * 4 };
  }

  if (geist.id === 2) {
    const v = VERSATZ[spieler.richtung];
    const vorPunkt = { x: spieler.position.x + v.x * 2, y: spieler.position.y + v.y * 2 };
    const geist0 = alle[0]!;
    return { x: vorPunkt.x + (vorPunkt.x - geist0.position.x), y: vorPunkt.y + (vorPunkt.y - geist0.position.y) };
  }

  const distanzQuadrat = (spieler.position.x - geist.position.x) ** 2 + (spieler.position.y - geist.position.y) ** 2;
  return distanzQuadrat > 64 ? spieler.position : streuZiel(geist, labyrinth);
}

export function zielFuerGeist(
  geist: Geist,
  alle: readonly Geist[],
  spieler: Spieler,
  labyrinth: Labyrinth,
): Position {
  if (geist.modus === 'augen') return kaefigZentrum(labyrinth);
  if (geist.modus === 'streuen') return streuZiel(geist, labyrinth);
  if (geist.modus === 'jagen') return jagdZiel(geist, alle, spieler, labyrinth);
  return spieler.position; // angst — Ziel wird eh nicht greedy benutzt
}

/**
 * Welche Richtung ein Geist als Nächstes nimmt: nie umkehren (außer in der
 * Sackgasse), im Angst-Modus zufällig unter den gültigen Richtungen, sonst
 * die, deren Nachbarfeld dem Ziel am nächsten liegt.
 */
export function geistRichtungWaehlen(
  geist: Geist,
  labyrinth: Labyrinth,
  ziel: Position,
  saat: number,
): { richtung: Richtung; saat: number } {
  const rueckwaerts = GEGENRICHTUNG[geist.richtung];
  let optionen = gueltigeRichtungen(labyrinth, geist.position, rueckwaerts);
  if (optionen.length === 0) optionen = gueltigeRichtungen(labyrinth, geist.position, null);
  if (optionen.length === 0) return { richtung: geist.richtung, saat };

  if (geist.modus === 'angst') {
    const e = schritt(saat);
    const index = Math.min(optionen.length - 1, Math.floor(e.wert * optionen.length));
    return { richtung: optionen[index]!, saat: e.saat };
  }

  let beste = optionen[0]!;
  let besterAbstand = Infinity;
  for (const r of optionen) {
    const n = nachbarPosition(labyrinth, geist.position, r);
    const d = (n.x - ziel.x) ** 2 + (n.y - ziel.y) ** 2;
    if (d < besterAbstand) {
      besterAbstand = d;
      beste = r;
    }
  }
  return { richtung: beste, saat };
}

function anfangsGeister(labyrinth: Labyrinth, level: number, modus: 'streuen' | 'jagen'): Geist[] {
  return labyrinth.geisterStarts.map((pos, i) => ({
    id: i as 0 | 1 | 2 | 3,
    position: pos,
    richtung: 'up',
    modus,
    angstZeitRest: 0,
    bewegungRest: geistBasisIntervall(level),
    wartet: GEIST_WARTET[i]!,
  }));
}

export function neuesSpiel(saat: number, labyrinth: Labyrinth = labyrinthFuerLevel(1)): Zustand {
  return {
    labyrinth,
    spieler: {
      position: labyrinth.spielerStart,
      richtung: 'left',
      gepuffert: null,
      bewegungRest: spielerIntervall(1),
    },
    geister: anfangsGeister(labyrinth, 1, 'streuen'),
    punkte: new Set(labyrinth.punkteStart),
    kraftpillen: new Set(labyrinth.kraftpillenStart),
    score: 0,
    leben: STARTLEBEN,
    level: 1,
    modusPhase: 0,
    modusZeitRest: modusDauer(0, 1),
    vorbei: false,
    gewonnen: false,
    saat,
    bereit: BEREIT_DAUER,
    kette: 0,
    extra: null,
    extrasGezeigt: 0,
    frostRest: 0,
    tempoRest: 0,
    schild: false,
    schonRest: 0,
    ereignis: { tick: 0, art: 'keins', punkte: 0 },
  };
}

/** Nur die Bewegung des Spielers — Punkte/Kraftpillen fressen passiert danach separat. */
function spielerBewegenSchritt(z: Zustand): Zustand {
  const { spieler, labyrinth } = z;
  let richtung = spieler.richtung;

  if (spieler.gepuffert) {
    const n = nachbarPosition(labyrinth, spieler.position, spieler.gepuffert);
    if (!istWand(labyrinth, n.x, n.y)) richtung = spieler.gepuffert;
  }

  const gepuffert = richtung === spieler.gepuffert ? null : spieler.gepuffert;
  const ziel = nachbarPosition(labyrinth, spieler.position, richtung);
  const bewegungRest = spielerSchrittdauer(z);

  if (istWand(labyrinth, ziel.x, ziel.y)) {
    return { ...z, spieler: { ...spieler, richtung, gepuffert, bewegungRest } };
  }
  return { ...z, spieler: { position: ziel, richtung, gepuffert, bewegungRest } };
}

function neuesSetOhne(menge: ReadonlySet<string>, schluessel: string): ReadonlySet<string> {
  const neu = new Set(menge);
  neu.delete(schluessel);
  return neu;
}

function startpositionenZuruecksetzen(z: Zustand): Zustand {
  return {
    ...z,
    spieler: {
      position: z.labyrinth.spielerStart,
      richtung: 'left',
      gepuffert: null,
      bewegungRest: spielerIntervall(z.level),
    },
    geister: anfangsGeister(z.labyrinth, z.level, MODUS_ZEITTABELLE[z.modusPhase]!.modus),
    bereit: BEREIT_DAUER,
    kette: 0,
    frostRest: 0,
    tempoRest: 0,
  };
}

/** Das nächste Level hat ein neues Labyrinth. Ein Schild nimmt man mit. */
function naechstesLevel(z: Zustand, art: 'level' | 'volltreffer'): Zustand {
  const level = z.level + 1;
  const labyrinth = labyrinthFuerLevel(level);
  const bonus = PUNKTE_PRO_LEVEL * z.level;
  return {
    ...startpositionenZuruecksetzen({ ...z, labyrinth, level, modusPhase: 0, modusZeitRest: modusDauer(0, level) }),
    score: z.score + bonus,
    punkte: new Set(labyrinth.punkteStart),
    kraftpillen: new Set(labyrinth.kraftpillenStart),
    extra: null,
    extrasGezeigt: 0,
    ereignis: { tick: z.ereignis.tick + 1, art, punkte: bonus },
  };
}

/** Nach einem und nach zwei Dritteln der Punkte erscheint ein Extra am Startplatz. */
function extraErscheinen(z: Zustand): Zustand {
  const alle = z.labyrinth.punkteStart.size;
  const gegessen = alle - z.punkte.size;
  if (z.extra || z.extrasGezeigt >= 2 || gegessen < (alle * (z.extrasGezeigt + 1)) / 3) return z;
  const art = EXTRA_FOLGE[(z.level - 1 + z.extrasGezeigt) % EXTRA_FOLGE.length]!;
  return { ...z, extra: { art, position: z.labyrinth.spielerStart, rest: EXTRA_LIEGT }, extrasGezeigt: z.extrasGezeigt + 1 };
}

function extraNehmen(z: Zustand): Zustand {
  const e = z.extra;
  if (!e || e.position.x !== z.spieler.position.x || e.position.y !== z.spieler.position.y) return z;
  return {
    ...z,
    extra: null,
    score: z.score + PUNKTE_PRO_EXTRA,
    schild: z.schild || e.art === 'schild',
    frostRest: e.art === 'frost' ? FROST_DAUER : z.frostRest,
    tempoRest: e.art === 'tempo' ? TEMPO_DAUER : z.tempoRest,
    ereignis: { tick: z.ereignis.tick + 1, art: 'extra', punkte: PUNKTE_PRO_EXTRA },
  };
}

function spielerBewegenUndFressen(z: Zustand): Zustand {
  const bewegt = spielerBewegenSchritt(z);
  const schl = schluessel(bewegt.spieler.position.x, bewegt.spieler.position.y);

  let punkte = bewegt.punkte;
  let kraftpillen = bewegt.kraftpillen;
  let score = bewegt.score;
  let geister = bewegt.geister;
  let kette = bewegt.kette;

  if (punkte.has(schl)) {
    punkte = neuesSetOhne(punkte, schl);
    score += PUNKTE_PRO_PUNKT;
  } else if (kraftpillen.has(schl)) {
    kraftpillen = neuesSetOhne(kraftpillen, schl);
    score += PUNKTE_PRO_KRAFTPILLE;
    kette = 0;
    const angstDauer = angstDauerFuerLevel(bewegt.level);
    geister = geister.map((g) =>
      g.modus === 'augen'
        ? g
        : { ...g, modus: 'angst', angstZeitRest: angstDauer, richtung: GEGENRICHTUNG[g.richtung] },
    );
  }

  const zustand: Zustand = { ...bewegt, punkte, kraftpillen, score, geister, kette };
  if (punkte.size === 0 && kraftpillen.size === 0) return naechstesLevel(zustand, 'level');
  return extraNehmen(extraErscheinen(zustand));
}

function modusPhaseFortschritt(z: Zustand, dt: number): Zustand {
  const rest = z.modusZeitRest - dt;
  if (rest > 0) return { ...z, modusZeitRest: rest };

  const naechstePhase = Math.min(z.modusPhase + 1, MODUS_ZEITTABELLE.length - 1);
  const neuerModus = MODUS_ZEITTABELLE[naechstePhase]!.modus;
  return {
    ...z,
    modusPhase: naechstePhase,
    modusZeitRest: modusDauer(naechstePhase, z.level),
    // Beim Wechsel kehren nicht-ängstliche, nicht-heimkehrende Geister sofort um.
    geister: z.geister.map((g) =>
      g.modus === 'angst' || g.modus === 'augen'
        ? g
        : { ...g, modus: neuerModus, richtung: GEGENRICHTUNG[g.richtung] },
    ),
  };
}

function angstTimerFortschritt(z: Zustand, dt: number): Zustand {
  return {
    ...z,
    geister: z.geister.map((g) => {
      if (g.modus !== 'angst') return g;
      const rest = g.angstZeitRest - dt;
      if (rest > 0) return { ...g, angstZeitRest: rest };
      return { ...g, modus: MODUS_ZEITTABELLE[z.modusPhase]!.modus, angstZeitRest: 0 };
    }),
  };
}

function geisterFortschritt(z: Zustand, dt: number): Zustand {
  let saat = z.saat;
  const geisterVorher = z.geister;

  const geister = geisterVorher.map((g) => {
    if (g.wartet > 0) return { ...g, wartet: g.wartet - dt };
    if (z.frostRest > 0 && g.modus !== 'augen') return g;
    const bewegungRest = g.bewegungRest - dt;
    if (bewegungRest > 0) return { ...g, bewegungRest };

    const ziel = zielFuerGeist(g, geisterVorher, z.spieler, z.labyrinth);
    const gewaehlt = geistRichtungWaehlen(g, z.labyrinth, ziel, saat);
    saat = gewaehlt.saat;
    const neuePosition = nachbarPosition(z.labyrinth, g.position, gewaehlt.richtung);
    const intervall = geistIntervall(g, z.labyrinth, z.level);

    if (g.modus === 'augen' && istAmKaefig(z.labyrinth, neuePosition)) {
      return {
        ...g,
        position: neuePosition,
        richtung: gewaehlt.richtung,
        modus: MODUS_ZEITTABELLE[z.modusPhase]!.modus,
        angstZeitRest: 0,
        bewegungRest: intervall,
      };
    }
    return { ...g, position: neuePosition, richtung: gewaehlt.richtung, bewegungRest: intervall };
  });

  return { ...z, geister, saat };
}

function kollisionenPruefen(z: Zustand): Zustand {
  const treffer = z.geister.find(
    (g) => g.position.x === z.spieler.position.x && g.position.y === z.spieler.position.y,
  );
  if (!treffer) return z;

  if (treffer.modus === 'angst') {
    const geister = z.geister.map((g) =>
      g.id === treffer.id ? { ...g, modus: 'augen' as const, angstZeitRest: 0 } : g,
    );
    // Jeder weitere Geist derselben Kraftpille zählt doppelt: 200, 400, 800, 1600.
    const gewinn = PUNKTE_PRO_GEIST * 2 ** Math.min(3, z.kette);
    const score = z.score + gewinn;

    /*
     * Alle vier gleichzeitig auf dem Heimweg: Volltreffer. Das Level ist sofort
     * geschafft, ganz gleich, was noch im Labyrinth liegt. Früher war damit die
     * ganze Runde zu Ende — die beste Leistung des Spiels beendete das Spiel.
     */
    if (geister.every((g) => g.modus === 'augen')) {
      return naechstesLevel({ ...z, geister, score: score + PUNKTE_ALLE_GEISTER_BONUS, gewonnen: true }, 'volltreffer');
    }
    return {
      ...z,
      geister,
      score,
      kette: z.kette + 1,
      ereignis: { tick: z.ereignis.tick + 1, art: 'geist', punkte: gewinn },
    };
  }

  if (treffer.modus === 'augen' || z.schonRest > 0) return z;

  if (z.schild) {
    // Der Schild zerspringt, der Geist muss heim, und man hat kurz Luft.
    return {
      ...z,
      schild: false,
      schonRest: 1.5,
      geister: z.geister.map((g) => (g.id === treffer.id ? { ...g, modus: 'augen' as const, wartet: 0 } : g)),
      ereignis: { tick: z.ereignis.tick + 1, art: 'schild', punkte: 0 },
    };
  }

  const leben = z.leben - 1;
  const ereignis = { tick: z.ereignis.tick + 1, art: 'leben' as const, punkte: 0 };
  // `gewonnen` bleibt stehen, wenn unterwegs ein Volltreffer gelang.
  if (leben <= 0) return { ...z, leben: 0, vorbei: true, ereignis };
  return startpositionenZuruecksetzen({ ...z, leben, ereignis });
}

/** Die vom Spieler gewünschte Richtung merken — angewendet, sobald es an der Reihe ist. */
export function richtungEingeben(z: Zustand, richtung: Richtung): Zustand {
  if (z.vorbei) return z;
  return { ...z, spieler: { ...z.spieler, gepuffert: richtung } };
}

/**
 * Zeit vergehen lassen: Spieler- und Geisterbewegung, Modus-Zeittabelle,
 * Kollisionen.
 *
 * **Die Kollision wird zweimal geprüft, nicht nur einmal am Schluss.**
 * Spieler und Geister ziehen nacheinander, aber im selben Takt. Wer nur die
 * Endstellung vergleicht, übersieht jede Begegnung, die *während* des Takts
 * passiert — allen voran den frontalen Tausch: Der Spieler geht auf das Feld
 * des Geists, der Geist im selben Takt auf das des Spielers. Danach steht
 * keiner mehr auf dem Feld des anderen, und man lief mitten durch den Geist
 * hindurch, ohne ein Leben zu verlieren.
 *
 * Zwei Prüfungen an den richtigen Stellen decken beide Richtungen ab: die
 * erste „der Spieler ist in den Geist hineingelaufen", die zweite „der Geist
 * ist in den Spieler hineingelaufen". Ein Ausrechnen der Vorher-Positionen
 * braucht es dafür nicht.
 */
export function zeitFortschritt(z: Zustand, dt: number): Zustand {
  if (z.vorbei) return z;
  if (z.bereit > 0) return { ...z, bereit: Math.max(0, z.bereit - dt) };

  const extraRest = z.extra ? z.extra.rest - dt : 0;
  const levelVorher = z.level;
  const lebenVorher = z.leben;
  let zustand = modusPhaseFortschritt(
    {
      ...z,
      frostRest: Math.max(0, z.frostRest - dt),
      tempoRest: Math.max(0, z.tempoRest - dt),
      schonRest: Math.max(0, z.schonRest - dt),
      extra: z.extra && extraRest > 0 ? { ...z.extra, rest: extraRest } : null,
    },
    dt,
  );
  /** Neues Level oder neuer Anlauf: Der Rest dieses Bildes gehört nicht mehr dazu. */
  const neuBegonnen = () => zustand.level !== levelVorher || zustand.leben !== lebenVorher;

  const spielerBewegungRest = zustand.spieler.bewegungRest - dt;
  zustand =
    spielerBewegungRest <= 0
      ? spielerBewegenUndFressen({ ...zustand, spieler: { ...zustand.spieler, bewegungRest: spielerBewegungRest } })
      : { ...zustand, spieler: { ...zustand.spieler, bewegungRest: spielerBewegungRest } };

  if (zustand.vorbei || neuBegonnen()) return zustand;

  zustand = kollisionenPruefen(zustand);
  if (zustand.vorbei || neuBegonnen()) return zustand;

  zustand = geisterFortschritt(zustand, dt);
  zustand = angstTimerFortschritt(zustand, dt);
  zustand = kollisionenPruefen(zustand);

  return zustand;
}
