/**
 * Tower Stack: Stockwerke gleiten herein, ein Tipp setzt sie ab, was übersteht, bricht ab.
 *
 * Kein Zufall: Woher ein Stockwerk kommt und wie es sich bewegt, folgt allein aus seiner Nummer. Wer weiter kommt, war
 * besser und hatte nicht mehr Glück. Die Logik kennt keine Uhr und kein Bild, `takt` bekommt die vergangene Zeit.
 */
export const HOEHE = 0.82;
export const BREITE = 3;
/** So weit draußen kehrt ein Stockwerk um. Knapp neben dem Turm: Sonst wartet man mehr, als man spielt. */
export const AUSLENKUNG = 4;
/** Näher als das an der Kante gilt als genau und kostet nichts. */
export const TOLERANZ = 0.17;
/** Schmaler darf kein Stockwerk werden, der Splitter fiele nur noch herunter. */
export const MIN_BREITE = 0.16;
export const ETAPPE_LAENGE = 10;
export const FAKTOR_MAX = 5;
/** Jedes dritte genaue Stockwerk in Folge bringt einen Joker. */
export const JOKER_SERIE = 3;
export const JOKER_MAX = 3;
export const ANBAU = 0.8;
export const ZEITLUPE_STOCKWERKE = 4;
const ZEITLUPE = 0.5;

export type Art = 'gleiten' | 'schwung' | 'stocken' | 'schraeg';
export type Stockwerk = { x: number; z: number; b: number; t: number };
export type Rest = Stockwerk & { nr: number; vx: number; vz: number };
export type Turm = {
  /** Unten das Fundament (Nummer 0), oben das zuletzt gesetzte Stockwerk. */
  stock: Stockwerk[];
  /** Zurückgelegter Weg des Stockwerks, das gerade hereingleitet. */
  weg: number;
  punkte: number;
  serie: number;
  besteSerie: number;
  genaue: number;
  joker: number;
  zeitlupe: number;
  vorbei: boolean;
};
export type Meldung =
  /** `von`: wo es beim Absetzen stand. Daran hängt das Muster der Wand, damit der Schnitt durch die Fenster geht. */
  | { art: 'gesetzt'; nr: number; genau: boolean; punkte: number; reste: Rest[]; von: { x: number; z: number } }
  | { art: 'joker' }
  | { art: 'etappe'; etappe: number; punkte: number }
  | { art: 'daneben'; rest: Rest };

export const neuerTurm = (): Turm => ({
  stock: [{ x: 0, z: 0, b: BREITE, t: BREITE }],
  weg: 0, punkte: 0, serie: 0, besteSerie: 0, genaue: 0, joker: 1, zeitlupe: 0, vorbei: false,
});

/** Zahl der gesetzten Stockwerke, zugleich die Nummer des obersten. */
export const hoehe = (t: Turm) => t.stock.length - 1;
export const etappeFuer = (nr: number) => Math.floor((Math.max(1, nr) - 1) / ETAPPE_LAENGE) + 1;
export const faktor = (serie: number) => Math.max(1, Math.min(FAKTOR_MAX, serie));

const MISCHUNG: readonly Art[] = ['schwung', 'schraeg', 'gleiten', 'stocken', 'schraeg', 'schwung', 'stocken'];
/** Je Etappe eine neue Bewegung, ab der sechsten bunt gemischt. */
export function artFuer(nr: number): Art {
  const e = etappeFuer(nr);
  if (e <= 2) return 'gleiten';
  if (e === 3) return nr % 2 ? 'schwung' : 'gleiten';
  if (e === 4) return nr % 2 ? 'stocken' : 'schwung';
  if (e === 5) return nr % 2 ? 'schraeg' : 'gleiten';
  return MISCHUNG[nr % MISCHUNG.length]!;
}

/** Wie schnell das Stockwerk über die Turmmitte zieht, in Einheiten je Sekunde. */
export const tempoFuer = (nr: number) => Math.min(9, 3 + 0.055 * (nr - 1));

/** Von welcher Seite es kommt. In der ersten Etappe immer von hinten, danach wechselnd nach der Nummer. */
const seite = (nr: number) => (nr > ETAPPE_LAENGE && ((nr * 7) % 5) % 2 ? 1 : -1);

/** Dreiecksschwingung: beginnt bei −A, läuft nach +A und zurück. */
function pendel(weg: number): number {
  const p = weg % (4 * AUSLENKUNG);
  return p < 2 * AUSLENKUNG ? p - AUSLENKUNG : 3 * AUSLENKUNG - p;
}

/** Abstand zum Stockwerk darunter. Nur vom Weg abhängig, deshalb bei jeder Bildrate dieselbe Bahn. */
export function versatz(nr: number, weg: number): { dx: number; dz: number } {
  const art = artFuer(nr);
  const s = seite(nr);
  const o =
    art === 'schwung' ? -AUSLENKUNG * Math.cos((weg * 1.15) / AUSLENKUNG)
    : art === 'stocken' ? pendel(weg + 0.62 * Math.sin(weg))
    : art === 'schraeg' ? 0.75 * pendel(weg * 1.15) // kürzer, sonst stünde es über Eck außerhalb des Bildes
    : pendel(weg);
  if (art === 'schraeg') return { dx: s * o, dz: (nr % 4 < 2 ? 1 : -1) * o };
  return nr % 2 ? { dx: s * o, dz: 0 } : { dx: 0, dz: s * o };
}

/** Das Stockwerk, das gerade hereingleitet, so groß wie das oberste. */
export function laufendes(t: Turm): Stockwerk {
  const o = t.stock[t.stock.length - 1]!;
  const { dx, dz } = versatz(t.stock.length, t.weg);
  return { ...o, x: o.x + dx, z: o.z + dz };
}

export const tempo = (t: Turm) => tempoFuer(t.stock.length) * (t.zeitlupe > 0 ? ZEITLUPE : 1);

export function takt(t: Turm, dt: number): void {
  if (!t.vorbei) t.weg += tempo(t) * dt;
}

export function absetzen(t: Turm, melde: (m: Meldung) => void): boolean {
  if (t.vorbei) return false;
  const nr = t.stock.length;
  const o = t.stock[nr - 1]!;
  const l = laufendes(t);
  const dx = Math.abs(l.x - o.x) <= TOLERANZ ? 0 : l.x - o.x;
  const dz = Math.abs(l.z - o.z) <= TOLERANZ ? 0 : l.z - o.z;
  const b = o.b - Math.abs(dx);
  const tiefe = o.t - Math.abs(dz);
  // Die Grenze gilt nur für das Stück, das dieser Zug abschneidet: Ein genau gesetztes schmales Stockwerk bleibt stehen.
  if ((dx && b < MIN_BREITE) || (dz && tiefe < MIN_BREITE)) {
    t.vorbei = true;
    melde({ art: 'daneben', rest: { ...l, nr, vx: Math.sign(dx) * 0.6, vz: Math.sign(dz) * 0.6 } });
    return true;
  }
  const neu: Stockwerk = { x: o.x + dx / 2, z: o.z + dz / 2, b, t: tiefe };
  const reste: Rest[] = [];
  const oz = dz ? l.z : o.z;
  if (dx) reste.push({ nr, x: l.x + (Math.sign(dx) * (o.b - Math.abs(dx))) / 2, z: oz, b: Math.abs(dx), t: o.t, vx: Math.sign(dx), vz: 0 });
  if (dz) reste.push({ nr, x: neu.x, z: l.z + (Math.sign(dz) * (o.t - Math.abs(dz))) / 2, b, t: Math.abs(dz), vx: 0, vz: Math.sign(dz) });
  const genau = !dx && !dz;
  t.stock.push(neu);
  t.weg = 0;
  t.serie = genau ? t.serie + 1 : 0;
  t.besteSerie = Math.max(t.besteSerie, t.serie);
  if (genau) t.genaue++;
  if (t.zeitlupe > 0) t.zeitlupe--;
  const punkte = 10 + (genau ? 10 * faktor(t.serie) : 0);
  t.punkte += punkte;
  melde({ art: 'gesetzt', nr, genau, punkte, reste, von: { x: o.x + dx, z: o.z + dz } });
  if (genau && t.serie % JOKER_SERIE === 0 && t.joker < JOKER_MAX) {
    t.joker++;
    melde({ art: 'joker' });
  }
  if (nr % ETAPPE_LAENGE === 0) {
    const bonus = 50 * (nr / ETAPPE_LAENGE);
    t.punkte += bonus;
    melde({ art: 'etappe', etappe: nr / ETAPPE_LAENGE + 1, punkte: bonus });
  }
  return true;
}

/** Lohnt der Anbau? Ein volles Stockwerk kann nicht breiter werden, und ein verschenkter Joker ärgert. */
export const anbauMoeglich = (t: Turm) => {
  const o = t.stock[t.stock.length - 1]!;
  return !t.vorbei && t.joker > 0 && t.stock.length > 1 && (o.b < BREITE || o.t < BREITE);
};
export const zeitlupeMoeglich = (t: Turm) => !t.vorbei && t.joker > 0 && t.zeitlupe === 0;

/** Das oberste Stockwerk bekommt rundum einen Anbau, das nächste kommt genauso breit herein. */
export function anbauen(t: Turm): boolean {
  if (!anbauMoeglich(t)) return false;
  t.joker--;
  const o = t.stock[t.stock.length - 1]!;
  t.stock[t.stock.length - 1] = { ...o, b: Math.min(BREITE, o.b + ANBAU), t: Math.min(BREITE, o.t + ANBAU) };
  return true;
}

export function verlangsamen(t: Turm): boolean {
  if (!zeitlupeMoeglich(t)) return false;
  t.joker--;
  t.zeitlupe = ZEITLUPE_STOCKWERKE;
  return true;
}
