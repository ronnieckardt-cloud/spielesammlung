import { liedBauen } from './lied';
import type { Lied } from './lied';

/** So weit (in Sekunden) darf ein Tipp daneben liegen. */
export const PERFEKT = 0.055;
export const GUT = 0.125;
/** Ein Finger, der prellt, tippt nicht zweimal. */
const PRELLEN = 0.13;
/** Vorzähler vor dem ersten Ton, in Schlägen. */
export const VORLAUF = 4;
export const FEUER_SCHLAEGE = 8;
export const FAKTOR_MAX = 4;
const HALTE_TOLERANZ = 0.18;

export type Wertung = 'offen' | 'perfekt' | 'gut' | 'verpasst';
export type Meldung =
  | { art: 'treffer'; note: number; spur: number; wertung: 'perfekt' | 'gut'; punkte: number }
  | { art: 'verpasst'; note: number; spur: number }
  | { art: 'leer'; spur: number }
  | { art: 'gehalten'; note: number; spur: number; punkte: number }
  | { art: 'losgelassen'; note: number; spur: number }
  | { art: 'feuerBereit' }
  | { art: 'ende'; gewonnen: boolean };
export type Melder = (m: Meldung) => void;

export type Runde = {
  lied: Lied;
  /** Sekunden im Lied, beim Vorzählen negativ. */
  zeit: number;
  wertung: Wertung[];
  /** Je Spur die Note, die gerade gehalten wird, sonst -1. */
  haelt: number[];
  letzterDruck: number[];
  punkte: number;
  serie: number;
  besteSerie: number;
  /** Laune des Publikums, 0 bis 100. Bei 0 ist das Konzert vorbei. */
  stimmung: number;
  /** Vorrat fürs Feuerwerk, 0 bis 1. */
  feuer: number;
  feuerRest: number;
  zahl: { perfekt: number; gut: number; verpasst: number };
  vorbei: boolean;
  gewonnen: boolean;
};

export const sek = (l: Lied, schlaege: number) => (schlaege * 60) / l.bpm;
export const notenZeit = (l: Lied, i: number) => sek(l, l.noten[i]!.schlag);

export function neueRunde(level: number): Runde {
  const lied = liedBauen(level);
  return {
    lied, zeit: -sek(lied, VORLAUF), wertung: lied.noten.map(() => 'offen'), haelt: [-1, -1, -1, -1], letzterDruck: [-9, -9, -9, -9],
    punkte: 0, serie: 0, besteSerie: 0, stimmung: 60, feuer: 0, feuerRest: 0, zahl: { perfekt: 0, gut: 0, verpasst: 0 }, vorbei: false, gewonnen: false,
  };
}

/** Zehn Treffer am Stück heben den Faktor um eins. */
export const faktor = (serie: number) => Math.min(FAKTOR_MAX, 1 + Math.floor(serie / 10));
const mal = (r: Runde) => faktor(r.serie) * (r.feuerRest > 0 ? 2 : 1);
const laune = (r: Runde, d: number) => {
  r.stimmung = Math.max(0, Math.min(100, r.stimmung + d));
};

export function druecken(r: Runde, spur: number, melde: Melder): void {
  if (r.vorbei || spur < 0 || spur >= r.lied.spuren) return;
  const vorher = r.letzterDruck[spur]!;
  r.letzterDruck[spur] = r.zeit;
  let note = -1;
  let abstand = GUT;
  r.lied.noten.forEach((n, i) => {
    const d = Math.abs(notenZeit(r.lied, i) - r.zeit);
    if (n.spur === spur && r.wertung[i] === 'offen' && d <= abstand) [note, abstand] = [i, d];
  });
  if (note < 0) {
    if (r.zeit - vorher < PRELLEN || r.zeit < -0.3) return;
    // Ohne Strafe wäre blindes Trommeln auf alle Tasten die beste Spielweise.
    r.serie = 0;
    laune(r, -3);
    melde({ art: 'leer', spur });
    return;
  }
  const wertung = abstand <= PERFEKT ? 'perfekt' : 'gut';
  r.wertung[note] = wertung;
  r.zahl[wertung]++;
  const punkte = (wertung === 'perfekt' ? 10 : 6) * mal(r);
  r.punkte += punkte;
  r.serie++;
  r.besteSerie = Math.max(r.besteSerie, r.serie);
  laune(r, wertung === 'perfekt' ? 2.5 : 1.5);
  if (r.feuerRest <= 0 && r.feuer < 1) {
    r.feuer = Math.min(1, r.feuer + (wertung === 'perfekt' ? 1 / 24 : 1 / 40));
    if (r.feuer > 0.999) {
      r.feuer = 1;
      melde({ art: 'feuerBereit' });
    }
  }
  if (r.lied.noten[note]!.lang) r.haelt[spur] = note;
  melde({ art: 'treffer', note, spur, wertung, punkte });
}

const halteEnde = (l: Lied, i: number) => sek(l, l.noten[i]!.schlag + l.noten[i]!.laenge);

function haltenFertig(r: Runde, spur: number, melde: Melder): void {
  const note = r.haelt[spur]!;
  r.haelt[spur] = -1;
  const punkte = Math.round(10 * r.lied.noten[note]!.laenge) * mal(r);
  r.punkte += punkte;
  laune(r, 2);
  melde({ art: 'gehalten', note, spur, punkte });
}

export function loslassen(r: Runde, spur: number, melde: Melder): void {
  const note = r.haelt[spur] ?? -1;
  if (note < 0 || r.vorbei) return;
  if (r.zeit >= halteEnde(r.lied, note) - HALTE_TOLERANZ) return haltenFertig(r, spur, melde);
  // Zu früh losgelassen kostet nur den Zuschlag. Der Ton selbst war ja getroffen.
  r.haelt[spur] = -1;
  melde({ art: 'losgelassen', note, spur });
}

/** Feuerwerk: acht Schläge lang doppelte Punkte. Wann, entscheidet der Spieler. */
export function zuenden(r: Runde): boolean {
  if (r.vorbei || r.feuer < 1 || r.feuerRest > 0) return false;
  r.feuer = 0;
  r.feuerRest = sek(r.lied, FEUER_SCHLAEGE);
  return true;
}

export function takt(r: Runde, dt: number, melde: Melder): void {
  if (r.vorbei) return;
  r.zeit += dt;
  r.feuerRest = Math.max(0, r.feuerRest - dt);
  r.lied.noten.forEach((n, i) => {
    if (r.wertung[i] !== 'offen' || r.zeit <= notenZeit(r.lied, i) + GUT) return;
    r.wertung[i] = 'verpasst';
    r.zahl.verpasst++;
    r.serie = 0;
    laune(r, -8);
    melde({ art: 'verpasst', note: i, spur: n.spur });
  });
  r.haelt.forEach((note, spur) => {
    if (note >= 0 && r.zeit >= halteEnde(r.lied, note)) haltenFertig(r, spur, melde);
  });
  const fertig = r.zeit >= sek(r.lied, r.lied.schlaege);
  if (r.stimmung <= 0 || fertig) {
    r.vorbei = true;
    r.gewonnen = r.stimmung > 0;
    if (r.gewonnen) r.punkte += 200 + 10 * Math.min(30, r.lied.level) + (r.zahl.verpasst === 0 ? 200 : 0);
    melde({ art: 'ende', gewonnen: r.gewonnen });
  }
}
