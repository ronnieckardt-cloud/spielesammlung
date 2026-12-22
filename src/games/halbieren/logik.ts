import { saatAus } from '../../core/rng';
import { auftragFuer, durchStift, ideallinie, kleinerAnteil, treffer } from './auftrag';
import type { Auftrag } from './auftrag';
import { formErzeugen, punkteFuerSchnitt, schneiden } from './geometrie';
import type { Form, Punkt } from './geometrie';

/**
 * Even Cut — der Rundenablauf.
 *
 * Ein Level ist eine Runde aus mehreren Formen. Wie beim Quiz gilt: gleiche
 * Levelnummer, gleiche Formen — auf jedem Gerät. Damit lässt sich später
 * ein Duell darauf aufsetzen, ohne hier irgendetwas zu ändern.
 *
 * Die eigentliche Rechenarbeit steht in `geometrie.ts`; diese Datei sagt nur,
 * welche Form wann drankommt und wie die Punkte zusammenkommen.
 */

/** So viele Formen gehören zu einer Runde. */
export const FORMEN_PRO_LEVEL = 5;

/** Volle Punktzahl je Form — 100, macht 500 je Runde. */
export const MAX_PRO_FORM = 100;

export type Schnitt = {
  a: Punkt;
  b: Punkt;
  links: readonly Punkt[];
  rechts: readonly Punkt[];
  /** 0 bis 100. */
  genau: number;
  punkte: number;
  /** Anteil des kleineren Stücks, 0 bis 0,5. */
  anteil: number;
  /** Wo der Schnitt richtig gewesen wäre. */
  ideal: { a: Punkt; b: Punkt } | null;
};

export type Zustand = {
  level: number;
  /** Welche Form der Runde gerade dran ist, 0-basiert. */
  index: number;
  form: Form;
  auftrag: Auftrag;
  /** Erst nach dem Schnitt gesetzt; bis dahin darf man ziehen. */
  schnitt: Schnitt | null;
  punkte: number;
  vorbei: boolean;
};

function formFuer(level: number, index: number): Form {
  return formErzeugen(saatAus('halbieren', level, index), level);
}

/** Form und Auftrag gehören zusammen — der Stift liegt ja in genau dieser Form. */
function aufgabe(level: number, index: number): { form: Form; auftrag: Auftrag } {
  const form = formFuer(level, index);
  return { form, auftrag: auftragFuer(level, index, form) };
}

export function neuesLevel(level: number): Zustand {
  return {
    level,
    index: 0,
    ...aufgabe(level, 0),
    schnitt: null,
    punkte: 0,
    vorbei: false,
  };
}

/**
 * So lang muss ein Wisch mindestens sein, damit er als Schnitt zählt.
 *
 * Das Feld ist 104 Einheiten breit — vier Einheiten sind also knapp vier
 * Prozent davon und liegen im Bereich eines wackeligen Tipps.
 */
export const MINDEST_WISCH = 4;

/**
 * War der Wisch zu kurz für eine Schnittgerade?
 *
 * Steht bewusst hier und nicht in der Anzeige: Es ist dieselbe Regel, nach
 * der `schneidenAn` den Zug verwirft. Die Anzeige fragt sie nur ab, um
 * *„zu kurz"* sagen zu können — vorher wurde so ein Wisch stumm geschluckt,
 * und man rätselte, warum nichts passiert.
 */
export function istZuKurz(a: Punkt, b: Punkt): boolean {
  return Math.hypot(b.x - a.x, b.y - a.y) < MINDEST_WISCH;
}

/**
 * Schrittweiten der Tastatursteuerung: grob zum Hinlegen, mit Umschalt fein
 * zum Nachjustieren.
 *
 * Nur ein grober Schritt reichte nicht: Punkte gibt es erst unter zehn
 * Prozent Abweichung, „Perfekt" erst unter einem halben. Ohne den feinen
 * Schritt käme man mit der Tastatur nie auf „Perfekt", mit dem Finger aber
 * schon — die Tastatur wäre ein Zugang zweiter Klasse.
 *
 * Der feine Schub ist nachgemessen, nicht geschätzt: Beim Verschieben um
 * eine Einheit wandert bis zu einer halben Sehnenlänge Fläche von der einen
 * auf die andere Seite. Mit 0,1 blieb eine Form aus Level 19 bei 99,48 %
 * hängen und verfehlte „Perfekt" knapp; mit 0,05 schaffen es alle. Ein Test
 * prüft das nach.
 */
export const TASTE_GRAD = 1.5;
export const TASTE_GRAD_FEIN = 0.3;
export const TASTE_SCHUB = 1;
export const TASTE_SCHUB_FEIN = 0.05;

/**
 * Zwei Punkte auf der Geraden, die mit `winkelGrad` gedreht und um
 * `abstand` aus der Mitte geschoben ist. Für die Tastatursteuerung.
 *
 * Winkel **und** Abstand sind nötig: Eine Gerade, die immer durch den
 * Nullpunkt läuft, halbiert eine unregelmäßige Form so gut wie nie — mit
 * nur einer Stellschraube wäre die Tastatur ein unfairer Weg.
 */
export function geradeAus(
  winkelGrad: number,
  abstand: number,
  laenge = 60,
): { a: Punkt; b: Punkt } {
  const bogen = (winkelGrad * Math.PI) / 180;
  const richtung = { x: Math.cos(bogen), y: Math.sin(bogen) };
  // Senkrecht dazu — entlang dieser Achse verschiebt `abstand` die Gerade.
  const mitte = { x: -richtung.y * abstand, y: richtung.x * abstand };
  return {
    a: { x: mitte.x - richtung.x * laenge, y: mitte.y - richtung.y * laenge },
    b: { x: mitte.x + richtung.x * laenge, y: mitte.y + richtung.y * laenge },
  };
}

/**
 * Führt den Schnitt aus.
 *
 * Ein zweiter Schnitt an derselben Form wird stillschweigend verworfen —
 * beim Wischen kommt auf einem Handy gern ein zweites `pointerup` an, und
 * ohne diese Sperre zählte der Nachzügler als neuer Versuch.
 */
export function schneidenAn(z: Zustand, von: Punkt, bis: Punkt): Zustand {
  if (z.schnitt || z.vorbei) return z;

  // Zu kurzer Wisch: Das ist ein Antippen, keine Schnittgerade. Ohne diese
  // Prüfung stünden a und b praktisch aufeinander und die „Gerade" wäre
  // gar keine.
  if (istZuKurz(von, bis)) return z;

  const { a, b } = durchStift(z.auftrag, von, bis);
  const { links, rechts } = schneiden(z.form, a, b);
  const genau = treffer(links, rechts, z.auftrag.anteil);
  const punkte = punkteFuerSchnitt(genau);

  return {
    ...z,
    schnitt: { a, b, links, rechts, genau, punkte, anteil: kleinerAnteil(links, rechts), ideal: ideallinie(z.form, z.auftrag, a, b) },
    punkte: z.punkte + punkte,
  };
}

/** Weiter zur nächsten Form — oder Runde vorbei. */
export function naechsteForm(z: Zustand): Zustand {
  if (!z.schnitt) return z;
  const index = z.index + 1;
  if (index >= FORMEN_PRO_LEVEL) return { ...z, vorbei: true };
  return { ...z, index, ...aufgabe(z.level, index), schnitt: null };
}

/** Wie gut war das? Für die kurze Rückmeldung nach jedem Schnitt. */
export function bewertung(genau: number): string {
  if (genau >= 99.5) return 'Perfekt!';
  if (genau >= 97) return 'Fast perfekt';
  if (genau >= 92) return 'Gut';
  if (genau >= 80) return 'Geht so';
  if (genau > 0) return 'Daneben';
  return 'Vorbeigeschnitten';
}
