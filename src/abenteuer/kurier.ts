import { abstandEben } from './logik';
import type { Dialog } from './mission';

/**
 * Die Kuriertour — die erste Fahrmission.
 *
 * **Rein, ohne three.js und ohne Uhr** (die Zeit kommt als `dt` herein).
 *
 * Fünf Ringe in fester Reihenfolge, eine Frist, eine Wertung nach Restzeit.
 * Scheitern kostet nichts: Läuft die Zeit ab, steht man wieder vor Ring 1
 * und darf es neu versuchen. Dieselbe Haltung wie beim Wachhund — spannend,
 * nie bestrafend.
 *
 * **Die Uhr startet erst am ersten Ring.** Wer vorher noch einsteigt und sich
 * zurechtfindet, verliert nichts; die Frist misst die Fahrt, nicht das
 * Losgehen.
 */

export type KurierPhase = 'offen' | 'bereit' | 'unterwegs' | 'fertig';

export type Kurier = {
  phase: KurierPhase;
  /** Index des nächsten Rings. */
  naechster: number;
  /** Restzeit in Sekunden, nur in `unterwegs` von Bedeutung. */
  rest: number;
  /** Beste Restzeit, die je erreicht wurde (0 = noch nie geschafft). */
  beste: number;
};

export const KURIER_FRIST = 45;
export const KURIER_RING = 3.2;
export const LEERER_KURIER: Kurier = { phase: 'offen', naechster: 0, rest: KURIER_FRIST, beste: 0 };

/** Die Ringe, in der Reihenfolge der Fahrt: Nord, Ost, Süd, West, Kreuzung. */
export const KURIER_RINGE: readonly { x: number; z: number }[] = [
  { x: 0, z: -17 },
  { x: 17, z: 0 },
  { x: 0, z: 17 },
  { x: -17, z: 0 },
  { x: 0, z: 0 },
];

export function kurierBereinigen(roh: unknown): Kurier {
  const q = (roh ?? {}) as Partial<Kurier>;
  const beste = typeof q.beste === 'number' && q.beste > 0 && q.beste <= KURIER_FRIST ? q.beste : 0;
  // Eine halbe Fahrt wird nicht über einen Neustart gerettet: Das Auto steht
  // dann wieder am Start, die Ringe wären unfair weit weg. Zurück auf „bereit".
  if (q.phase === 'bereit' || q.phase === 'unterwegs') {
    return { phase: 'bereit', naechster: 0, rest: KURIER_FRIST, beste };
  }
  if (q.phase === 'fertig') return { phase: 'fertig', naechster: KURIER_RINGE.length, rest: 0, beste };
  return { ...LEERER_KURIER, beste };
}

export type KurierEreignis = 'ring' | 'geschafft' | 'zeit' | null;

export type KurierSchritt = { stand: Kurier; ereignis: KurierEreignis; xp: number };

/** Ein Zeitschritt. `imAuto` — zu Fuß zählt nichts. */
export function kurierTakt(
  k: Kurier,
  auto: { x: number; z: number } | null,
  imAuto: boolean,
  dt: number,
): KurierSchritt {
  if (k.phase !== 'bereit' && k.phase !== 'unterwegs') return { stand: k, ereignis: null, xp: 0 };

  let rest = k.rest;
  if (k.phase === 'unterwegs') {
    rest = Math.max(0, k.rest - Math.min(0.05, Math.max(0, dt)));
    if (rest <= 0) {
      return {
        stand: { ...k, phase: 'bereit', naechster: 0, rest: KURIER_FRIST },
        ereignis: 'zeit',
        xp: 0,
      };
    }
  }

  if (imAuto && auto) {
    const ring = KURIER_RINGE[k.naechster]!;
    if (abstandEben(auto, ring) <= KURIER_RING) {
      const naechster = k.naechster + 1;
      if (naechster >= KURIER_RINGE.length) {
        const beste = Math.max(k.beste, rest);
        return {
          stand: { phase: 'fertig', naechster, rest, beste },
          ereignis: 'geschafft',
          // Restzeit zahlt sich aus, aber ein knapp Geschaffter geht nicht leer aus.
          xp: 100 + Math.floor(rest) * 2,
        };
      }
      return {
        // Der erste Ring startet die Uhr.
        stand: {
          phase: 'unterwegs',
          naechster,
          rest: k.phase === 'bereit' ? KURIER_FRIST : rest,
          beste: k.beste,
        },
        ereignis: 'ring',
        xp: 0,
      };
    }
  }
  return { stand: rest === k.rest ? k : { ...k, rest }, ereignis: null, xp: 0 };
}

export const PAULA = 'Paula Pedal';

export type KurierGespraech = { dialog: Dialog; nachher: Kurier; xp: number };

/** Was Paula sagt — und was das am Stand ändert. */
export function paulaAnsprechen(k: Kurier): KurierGespraech {
  const ohne = (zeilen: { wer: string; text: string }[]): KurierGespraech => ({
    dialog: { zeilen },
    nachher: k,
    xp: 0,
  });

  if (k.phase === 'offen') {
    return {
      dialog: {
        zeilen: [
          { wer: PAULA, text: 'Endlich jemand mit Führerschein-Gesicht! Ich hab fünf Pakete und null Zeit.' },
          { wer: PAULA, text: 'Mein Flitzer steht gleich da drüben. Fahr durch die fünf gelben Ringe.' },
          { wer: PAULA, text: `Die Uhr startet am ersten Ring. Du hast ${KURIER_FRIST} Sekunden.` },
        ],
        antworten: [
          {
            text: 'Her mit dem Schlüssel!',
            erwiderung: { wer: PAULA, text: 'Der steckt schon. Gas ist rechts — äh, der Stick. Los!' },
          },
          {
            text: 'Ich fahre nie schneller als erlaubt.',
            erwiderung: { wer: PAULA, text: 'Hier gilt „erlaubt" nur für Marder. Los jetzt!' },
          },
        ],
      },
      nachher: { ...k, phase: 'bereit', naechster: 0, rest: KURIER_FRIST },
      xp: 20,
    };
  }
  if (k.phase === 'fertig') {
    return {
      dialog: {
        zeilen: [
          { wer: PAULA, text: `Alle fünf Pakete! Dein Rekord: ${Math.round(k.beste)} Sekunden übrig.` },
          { wer: PAULA, text: 'Noch eine Runde? Ich glaube, da geht noch was.' },
        ],
        antworten: [
          {
            text: 'Nochmal!',
            erwiderung: { wer: PAULA, text: 'Das ist die richtige Einstellung. Die Ringe warten.' },
          },
        ],
      },
      // Wer „Nochmal" sagt, bekommt eine frische Tour — den Rekord behält er.
      nachher: { ...k, phase: 'bereit', naechster: 0, rest: KURIER_FRIST },
      xp: 0,
    };
  }
  return ohne([
    { wer: PAULA, text: 'Worauf wartest du? Der Flitzer steht vor der Tür.' },
    { wer: PAULA, text: 'Gelbe Ringe, immer der Reihe nach. Der Pfeil über dem Dach zeigt den Weg.' },
  ]);
}

/** Das Zeichen über Paula: Formen, keine Farben. */
export function kurierMarker(k: Kurier): '!' | '?' | '✓' {
  if (k.phase === 'offen') return '!';
  if (k.phase === 'fertig') return '✓';
  return '?';
}

/** Die Zeile für die Kopfzeile, solange eine Tour läuft. */
export function kurierText(k: Kurier): string | null {
  if (k.phase === 'bereit') return `Kurier: Fahr zum ersten Ring (${KURIER_RINGE.length} Ringe)`;
  if (k.phase === 'unterwegs') {
    return `Kurier: Ring ${k.naechster + 1} von ${KURIER_RINGE.length} · ${Math.ceil(k.rest)} s`;
  }
  return null;
}
