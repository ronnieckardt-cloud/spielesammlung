import type { Spieler } from './logik';
import type { Hut } from './leute3d';
import type { Dialog } from './mission';
import { vorhersage } from './wetter';

/** Alles, was nur zum Spaß da ist: Trampolin, Hydranten, Tauben, Hüte und ausgebüxte Entenküken. Rein. */

// --- Was einen in die Luft wirft ---

export const TRAMPOLIN = { x: 29.6, z: 22.6, breite: 3.2, hoehe: 0.7 };
export const HYDRANTEN: readonly { x: number; z: number }[] = [{ x: -7.4, z: -19.6 }, { x: 7.4, z: 21.4 }, { x: 49.4, z: -21 }, { x: -49.4, z: 9.4 }];
const HYDRANT_HOCH = 0.85;

/**
 * Nach dem gewöhnlichen Schritt: Wer auf dem Trampolin landet, fliegt wieder hoch, mit jedem Mal höher, bis fünf Meter.
 * Wer auf einem Hydranten landet, dreht ihn auf und wird von der Fontäne getragen.
 */
export function federn(vorher: Spieler, s: Spieler): { s: Spieler; was: 'trampolin' | number | null } {
  if (!s.amBoden || vorher.amBoden) return { s, was: null };
  const t = TRAMPOLIN;
  if (Math.abs(s.x - t.x) < t.breite / 2 && Math.abs(s.z - t.z) < t.breite / 2 && s.y > t.hoehe - 0.05) {
    return { s: { ...s, steigen: Math.max(8.5, Math.min(14.8, -vorher.steigen + 2.2)), amBoden: false }, was: 'trampolin' };
  }
  const h = HYDRANTEN.findIndex((q) => Math.hypot(s.x - q.x, s.z - q.z) < 0.6);
  if (h >= 0 && s.y > HYDRANT_HOCH - 0.05) return { s: { ...s, steigen: 13.2, amBoden: false }, was: h };
  return { s, was: null };
}
/** Rennt man dagegen, spritzt er auch. */
export const angerempelt = (s: Spieler): number => (s.tempo > 5 ? HYDRANTEN.findIndex((q) => Math.hypot(s.x - q.x, s.z - q.z) < 0.95) : -1);

// --- Tauben ---

export type Schwarm = { x: number; z: number; /** Sekunden seit dem Auffliegen, −1 = am Boden. */ flug: number; weg: number };
export const FLUG_DAUER = 8;
export const schwaermeAmStart = (): Schwarm[] => [{ x: 22.6, z: -21.6, flug: -1, weg: 0 }, { x: -3.4, z: -50.6, flug: -1, weg: 0 }, { x: -51.4, z: -1, flug: -1, weg: 0 }, { x: 51.6, z: 9, flug: -1, weg: 0 }, { x: 92.6, z: -3.4, flug: -1, weg: 0 }];
export function schwarmTakt(alle: readonly Schwarm[], s: { x: number; z: number; tempo: number }, dt: number): { alle: Schwarm[]; auf: boolean } {
  let auf = false;
  const neu = alle.map((t) => {
    if (t.flug >= 0) {
      const flug = t.flug + dt;
      return flug < FLUG_DAUER ? { ...t, flug } : { ...t, flug: Math.hypot(s.x - t.x, s.z - t.z) < 5 ? FLUG_DAUER * 0.55 : -1 };
    }
    if (Math.hypot(s.x - t.x, s.z - t.z) > (s.tempo > 5 ? 3.6 : 1.9) || s.tempo < 0.8) return t;
    auf = true;
    return { ...t, flug: 0, weg: Math.atan2(t.z - s.z, t.x - s.x) };
  });
  return { alle: neu, auf };
}

// --- Hüte ---

export const HUETE: readonly { id: string; hut: Hut; name: string; x: number; y: number; z: number }[] = [
  { id: 'hut-koch', hut: 'koch', name: 'Kochmütze', x: 17.4, y: 0.7, z: -17.6 },
  { id: 'hut-ente', hut: 'ente', name: 'Badeente', x: -32.4, y: 0.7, z: 28.2 },
  { id: 'hut-propeller', hut: 'propeller', name: 'Propellerkappe', x: 34.4, y: 0.7, z: 33.4 },
  { id: 'hut-zylinder', hut: 'zylinder', name: 'Zylinder', x: -60.6, y: 0.7, z: -5 },
  { id: 'hut-krone', hut: 'krone', name: 'Krone', x: 14.6, y: 0.7, z: -60.4 },
  { id: 'hut-pirat', hut: 'pirat', name: 'Piratenhut', x: 90.6, y: 0.7, z: -12.6 },
];

// --- Die Wetterenten von Professor Pfiffig ---

export const KUEKEN: readonly { x: number; z: number }[] = [{ x: -14.8, z: 26 }, { x: -29.6, z: 12 }, { x: -1.8, z: 36.9 }, { x: 18.6, z: 33.6 }, { x: -48.8, z: 24 }];
export const TEICH = { x: -28, z: 25 };
export type Enten = { phase: 'offen' | 'suchen' | 'fertig'; dabei: number[] };
export const ENTEN_LEER: Enten = { phase: 'offen', dabei: [] };
export function entenBereinigen(roh: unknown): Enten {
  const q = (roh ?? {}) as Partial<Enten>;
  const phase = q.phase === 'suchen' || q.phase === 'fertig' ? q.phase : 'offen';
  const dabei = phase === 'suchen' && Array.isArray(q.dabei) ? [...new Set(q.dabei.filter((n) => Number.isInteger(n) && n >= 0 && n < KUEKEN.length))] : [];
  return { phase, dabei };
}
export function entenTakt(e: Enten, s: { x: number; z: number; y: number }): { e: Enten; ereignis: 'gefunden' | 'daheim' | null } {
  if (e.phase !== 'suchen') return { e, ereignis: null };
  const neu = s.y > 1.2 ? -1 : KUEKEN.findIndex((k, i) => !e.dabei.includes(i) && Math.hypot(k.x - s.x, k.z - s.z) < 1.5);
  if (neu >= 0) return { e: { ...e, dabei: [...e.dabei, neu] }, ereignis: 'gefunden' };
  if (e.dabei.length === KUEKEN.length && Math.hypot(s.x - TEICH.x, s.z - TEICH.z) < 6.4) return { e: { phase: 'fertig', dabei: [] }, ereignis: 'daheim' };
  return { e, ereignis: null };
}

/** Der Gänsemarsch: eine Spur aus Fußstapfen, jedes Küken läuft ein Stück weiter hinten darauf. */
export type Spur = { x: number; z: number }[];
export function spurTakt(spur: Spur, s: { x: number; z: number }): Spur {
  const l = spur[0];
  if (!l) return [{ x: s.x, z: s.z }];
  const w = Math.hypot(s.x - l.x, s.z - l.z);
  if (w > 12) return [{ x: s.x, z: s.z }];
  return w < 0.12 ? spur : [{ x: s.x, z: s.z }, ...spur].slice(0, 60);
}
export function kuekenOrt(spur: Spur, platz: number): { x: number; z: number; blick: number } {
  const i = Math.min(spur.length - 1, 9 + platz * 5);
  const [p, v] = [spur[i]!, spur[Math.max(0, i - 2)]!];
  return { ...p, blick: Math.atan2(v.z - p.z, v.x - p.x) };
}

const PFIFF = 'Professor Pfiffig';
export function pfiffSagt(e: Enten, wetterUhr: number, regnet: boolean): { nachher: Enten; dialog: Dialog } {
  const z = (...t: string[]) => ({ zeilen: t.map((text) => ({ wer: PFIFF, text })) });
  if (e.phase === 'offen') return {
    nachher: { phase: 'suchen', dabei: [] },
    dialog: z(regnet ? 'Trocken! Heute bleibt es garantiert trocken!' : 'Schnell, unter ein Dach! Gleich hagelt es Klavierdeckel!', '… Stimmt nicht? Kein Wunder. Meine fünf Wetterenten sind ausgebüxt.', 'Ohne die Küken rate ich nur. Bring sie mir zum Teich zurück! Sie laufen dir nach.'),
  };
  if (e.phase === 'suchen') return { nachher: e, dialog: z(e.dabei.length ? `${e.dabei.length} hast du schon. Ein stattlicher Gänsemarsch! Fünf müssen es sein.` : 'Fünf Küken, gelb und frech. Eins mag Karussells, eins mag Züge.') };
  const was = vorhersage(wetterUhr) === 'nass' ? 'Die Enten freuen sich. Gleich gibt es Regen!' : 'Die Enten gähnen. Es bleibt trocken.';
  return { nachher: e, dialog: z(was, 'Dreißig Jahre Wissenschaft, und fünf Enten können es besser.') };
}
