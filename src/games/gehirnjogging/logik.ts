import { rng, saatAus } from '../../core/rng';
import { andersAufgabe } from './anders';
import type { AndersAufgabe } from './anders';
import { felderAufgabe, reiheAufgabe } from './felder';
import type { FelderAufgabe, ReiheAufgabe } from './felder';
import { kopfrechnenAufgabe } from './kopfrechnen';
import type { KopfrechnenAufgabe } from './kopfrechnen';
import { merkfolgenAufgabe } from './merkfolgen';
import type { MerkfolgenAufgabe } from './merkfolgen';
import { musterAufgabe } from './muster';
import type { MusterAufgabe } from './muster';
import { zeichenAufgabe } from './zeichen';
import type { ZeichenAufgabe } from './zeichen';

/**
 * Brain Blitz — ein Level ist eine **gemischte** Runde aus acht Aufgaben.
 *
 * Jede der sieben Sorten kommt mindestens einmal vor, nie zweimal dieselbe hintereinander.
 * Vorher war ein Level fünfmal dieselbe Sorte: nach der zweiten Aufgabe kam nichts Neues mehr.
 *
 * Jede Sorte ist ein eigener, reiner Erzeuger `(saat, level) => aufgabe`. Hier wird nur
 * gemischt und gezählt.
 */
export type Aufgabe =
  | { art: 'kopfrechnen'; daten: KopfrechnenAufgabe }
  | { art: 'zeichen'; daten: ZeichenAufgabe }
  | { art: 'muster'; daten: MusterAufgabe }
  | { art: 'anders'; daten: AndersAufgabe }
  | { art: 'reihe'; daten: ReiheAufgabe }
  | { art: 'merkfolgen'; daten: MerkfolgenAufgabe }
  | { art: 'felder'; daten: FelderAufgabe };

export type Art = Aufgabe['art'];

export const ARTEN: readonly Art[] = [
  'kopfrechnen',
  'zeichen',
  'muster',
  'anders',
  'reihe',
  'merkfolgen',
  'felder',
];

export const AUFGABEN_PRO_LEVEL = 8;

/**
 * So viele Sekunden läuft der Zeitbalken. Er ist nur ein **Bonus**: Wer länger braucht, bekommt
 * die Punkte ohne Zuschlag, verloren ist nichts. Bei den Merk-Aufgaben beginnt er erst, wenn
 * man selbst dran ist.
 */
export const ZEIT: Record<Art, number> = {
  kopfrechnen: 12,
  zeichen: 12,
  muster: 18,
  anders: 15,
  reihe: 16,
  merkfolgen: 10,
  felder: 10,
};

export type Zustand = {
  level: number;
  aufgaben: readonly Aufgabe[];
  index: number;
  /** null = aktuelle Aufgabe noch offen; sonst ihr Ergebnis. */
  ergebnis: boolean | null;
  /** Ergebnisse aller schon abgeschlossenen Aufgaben. */
  verlauf: readonly boolean[];
  serie: number;
  punkte: number;
  vorbei: boolean;
};

export function aufgabeErzeugen(art: Art, saat: number, level: number): Aufgabe {
  switch (art) {
    case 'kopfrechnen':
      return { art, daten: kopfrechnenAufgabe(saat, level) };
    case 'zeichen':
      return { art, daten: zeichenAufgabe(saat, level) };
    case 'muster':
      return { art, daten: musterAufgabe(saat, level) };
    case 'anders':
      return { art, daten: andersAufgabe(saat, level) };
    case 'reihe':
      return { art, daten: reiheAufgabe(saat, level) };
    case 'merkfolgen':
      return { art, daten: merkfolgenAufgabe(saat, level) };
    case 'felder':
      return { art, daten: felderAufgabe(saat, level) };
  }
}

export function artenFuerLevel(level: number): Art[] {
  const gemischt = rng(saatAus('gehirnjogging-arten', level)).mischen(ARTEN);
  // Die achte wiederholt die erste — die liegt am weitesten zurück.
  return [...gemischt, gemischt[0]!];
}

export function neuesLevel(level: number): Zustand {
  return {
    level,
    aufgaben: artenFuerLevel(level).map((art, i) =>
      aufgabeErzeugen(art, saatAus('gehirnjogging', level, i), level),
    ),
    index: 0,
    ergebnis: null,
    verlauf: [],
    serie: 0,
    punkte: 0,
    vorbei: false,
  };
}

const PUNKTE_BASIS = 6;
export const TEMPO_BONUS = 4;

/** Grundwert, bis zu sechs für die Serie und bis zu vier für Tempo (`zeitRest` von 1 bis 0). */
export function punkteFuerAntwort(richtig: boolean, serieNachAntwort: number, zeitRest = 0): number {
  if (!richtig) return 0;
  const rest = Math.min(1, Math.max(0, zeitRest));
  return PUNKTE_BASIS + Math.min(6, Math.max(0, serieNachAntwort - 1)) + Math.ceil(rest * TEMPO_BONUS);
}

/** Aktuelle Aufgabe abschließen — geht nur einmal, bis naechsteAufgabe weiterschaltet. */
export function aufgabeAbschliessen(z: Zustand, richtig: boolean, zeitRest = 0): Zustand {
  if (z.vorbei || z.ergebnis !== null) return z;
  const serie = richtig ? z.serie + 1 : 0;
  return {
    ...z,
    ergebnis: richtig,
    verlauf: [...z.verlauf, richtig],
    serie,
    punkte: z.punkte + punkteFuerAntwort(richtig, serie, zeitRest),
  };
}

/** Zur nächsten Aufgabe — erst möglich, nachdem die aktuelle abgeschlossen wurde. */
export function naechsteAufgabe(z: Zustand): Zustand {
  if (z.vorbei || z.ergebnis === null) return z;
  const naechsterIndex = z.index + 1;
  if (naechsterIndex >= z.aufgaben.length) return { ...z, vorbei: true };
  return { ...z, index: naechsterIndex, ergebnis: null };
}
