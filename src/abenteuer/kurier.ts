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
  /** Welche Tour gefahren wird, und wie viele geschafft sind. */
  tour: number;
  geschafft: number;
};

export const KURIER_FRIST = 45;
export const KURIER_RING = 3.2;
export const LEERER_KURIER: Kurier = { phase: 'offen', naechster: 0, rest: KURIER_FRIST, beste: 0, tour: 0, geschafft: 0 };

/** Die Ringe, in der Reihenfolge der Fahrt: Nord, Ost, Süd, West, Kreuzung. */
export const KURIER_RINGE: readonly { x: number; z: number }[] = [
  { x: 0, z: -17 },
  { x: 17, z: 0 },
  { x: 0, z: 17 },
  { x: -17, z: 0 },
  { x: 0, z: 0 },
];

/**
 * Drei Touren, jede größer als die letzte. Die Fristen sind mit einem Fahrer im Verkehr gemessen (`stadt.test.ts`):
 * Mit Vollgas bleibt rund ein Drittel übrig, gemütlich wird es knapp.
 */
export const TOUREN: readonly { name: string; frist: number; ringe: readonly { x: number; z: number }[] }[] = [
  { name: 'Ahornweg', frist: KURIER_FRIST, ringe: KURIER_RINGE },
  { name: 'Ringstraße', frist: 75, ringe: [{ x: 26, z: 0 }, { x: 42, z: -20 }, { x: 22, z: -42 }, { x: -22, z: -42 }, { x: -42, z: 0 }, { x: -20, z: 0 }] },
  { name: 'Große Stadtrunde', frist: 105, ringe: [{ x: 0, z: 30 }, { x: 26, z: 42 }, { x: 42, z: 14 }, { x: 42, z: -30 }, { x: 0, z: -42 }, { x: 0, z: -12 }, { x: -30, z: 0 }, { x: -42, z: 30 }, { x: 0, z: 42 }] },
];
export const tourVon = (k: Kurier) => TOUREN[k.tour] ?? TOUREN[0]!;

export function kurierBereinigen(roh: unknown): Kurier {
  const q = (roh ?? {}) as Partial<Kurier>;
  const beste = typeof q.beste === 'number' && q.beste > 0 && q.beste <= 105 ? q.beste : 0;
  const ganz = (n: unknown, bis: number) => (typeof n === 'number' && Number.isInteger(n) ? Math.max(0, Math.min(bis, n)) : 0);
  // Ältere Spielstände kennen nur eine Tour: „fertig" heißt dort, die erste ist geschafft.
  const geschafft = Math.max(ganz(q.geschafft, TOUREN.length), q.phase === 'fertig' || beste > 0 ? 1 : 0);
  const tour = ganz(q.tour, Math.min(geschafft, TOUREN.length - 1));
  const frist = TOUREN[tour]!.frist;
  // Eine halbe Fahrt wird nicht über einen Neustart gerettet: Das Auto steht
  // dann wieder am Start, die Ringe wären unfair weit weg. Zurück auf „bereit".
  if (q.phase === 'bereit' || q.phase === 'unterwegs') {
    return { phase: 'bereit', naechster: 0, rest: frist, beste, tour, geschafft };
  }
  if (q.phase === 'fertig') return { phase: 'fertig', naechster: TOUREN[tour]!.ringe.length, rest: 0, beste, tour, geschafft };
  return { ...LEERER_KURIER, beste, geschafft };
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
  const { ringe, frist } = tourVon(k);

  let rest = k.rest;
  if (k.phase === 'unterwegs') {
    rest = Math.max(0, k.rest - Math.min(0.05, Math.max(0, dt)));
    if (rest <= 0) {
      return {
        stand: { ...k, phase: 'bereit', naechster: 0, rest: frist },
        ereignis: 'zeit',
        xp: 0,
      };
    }
  }

  if (imAuto && auto) {
    const ring = ringe[k.naechster]!;
    if (abstandEben(auto, ring) <= KURIER_RING) {
      const naechster = k.naechster + 1;
      if (naechster >= ringe.length) {
        const beste = Math.max(k.beste, rest);
        return {
          stand: { ...k, phase: 'fertig', naechster, rest, beste, geschafft: Math.max(k.geschafft, k.tour + 1) },
          ereignis: 'geschafft',
          // Restzeit zahlt sich aus, aber ein knapp Geschaffter geht nicht leer aus.
          xp: 100 + k.tour * 50 + Math.floor(rest) * 2,
        };
      }
      return {
        // Der erste Ring startet die Uhr.
        stand: {
          ...k,
          phase: 'unterwegs',
          naechster,
          rest: k.phase === 'bereit' ? frist : rest,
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
            erwiderung: { wer: PAULA, text: 'Der steckt schon. Der Stick ist Gas und Lenkrad. Los!' },
          },
          {
            text: 'Ich fahre nie schneller als erlaubt.',
            erwiderung: { wer: PAULA, text: 'Hier gilt „erlaubt" nur für Marder. Los jetzt!' },
          },
        ],
      },
      nachher: { ...k, phase: 'bereit', naechster: 0, rest: KURIER_FRIST, tour: 0 },
      xp: 20,
    };
  }
  if (k.phase === 'fertig') {
    // Nach jeder geschafften Tour kommt die nächste, danach reihum alle noch einmal.
    const tour = (k.tour + 1) % TOUREN.length;
    const neu = tour >= k.geschafft;
    const t = TOUREN[tour]!;
    return {
      dialog: {
        zeilen: [
          { wer: PAULA, text: neu ? 'Alle Pakete da, und keins verbeult! Ich habe da eine größere Tour für dich.' : 'Du bist die schnellste Post der Stadt. Noch eine Runde?' },
          { wer: PAULA, text: `Tour ${tour + 1}: ${t.name}. ${t.ringe.length} Ringe, ${t.frist} Sekunden.` },
        ],
        antworten: [{ text: 'Her damit!', erwiderung: { wer: PAULA, text: 'Das ist die richtige Einstellung. Der Pfeil zeigt dir den Weg.' } }],
      },
      nachher: { ...k, phase: 'bereit', naechster: 0, rest: t.frist, tour },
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
  const { ringe } = tourVon(k);
  if (k.phase === 'bereit') return `Kurier: Fahr zum ersten Ring (${ringe.length} Ringe)`;
  if (k.phase === 'unterwegs') {
    return `Kurier: Ring ${k.naechster + 1} von ${ringe.length} · ${Math.ceil(k.rest)} s`;
  }
  return null;
}
