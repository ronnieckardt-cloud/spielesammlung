import { kollisionLoesen, type Spieler } from './logik';
import { FIGUR_RADIUS, type Kasten } from './welt';

/**
 * Aufs Meer hinaus: das Boot am Steg und die Möweninsel — rein.
 *
 * Gesteuert wird wie das Auto (der Stick zeigt, wohin man will), nur träger: Ein Boot rutscht in der Kurve weiter, und
 * ohne Gas gleitet es lange aus.
 */
export const INSEL = { x: 90, z: -8, r: 11 };
export const STEG: Kasten = { x: 58, z: 9, breite: 7, tiefe: 4, hoehe: 0.3 };
export const SEE = { x0: 56.4, x1: 114, z0: -66, z1: 60 };
export const BRUECKE_X = 69;
const BOOT_KREIS = 1.15;

/** Brückenpfeiler, Kai vor dem Leuchtturm, Steg und Segelboote: Hier stößt der Bug an. */
export const PFEILER: readonly number[] = Array.from({ length: 14 }, (_, i) => -57 + i * 9);
export const SEGLER: readonly { x: number; z: number }[] = [{ x: 63.5, z: 26 }, { x: 63, z: -17 }, { x: 84, z: -34 }, { x: 78, z: -56 }, { x: 98, z: 26 }];
const WAND: readonly Kasten[] = [
  STEG, { x: 58, z: -30.6, breite: 7.4, tiefe: 9.4, hoehe: 1 },
  ...PFEILER.map((z) => ({ x: BRUECKE_X, z, breite: 2.6, tiefe: 1.6, hoehe: 4 })),
  ...SEGLER.map((s) => ({ ...s, breite: 1.8, tiefe: 1.8, hoehe: 4 })),
];

export type Boot = { x: number; z: number; blick: number; tempo: number; vx: number; vz: number; lenk: number };
export const bootAmStart = (): Boot => ({ x: 62.9, z: 9.4, blick: -Math.PI / 2, tempo: 0, vx: 0, vz: 0, lenk: 0 });

export function bootTakt(b: Boot, e: { x: number; z: number }, dtRoh: number): Boot {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  const laenge = Math.hypot(e.x, e.z);
  let { blick } = b;
  let lenk = 0;
  let schub = 0;
  if (laenge > 0.12) {
    let d = Math.atan2(e.z, e.x) - blick;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    lenk = Math.max(-1, Math.min(1, d * 1.5));
    blick += Math.max(-2.3 * dt, Math.min(2.3 * dt, d));
    schub = Math.min(1, laenge) * Math.max(0.12, Math.cos(d)) * 7.4;
  }
  // Längs wenig Widerstand, quer mehr: Daraus wird das Rutschen in der Kurve.
  const [c, s] = [Math.cos(blick), Math.sin(blick)];
  let laengs = b.vx * c + b.vz * s;
  let quer = -b.vx * s + b.vz * c;
  laengs += (schub - laengs * (schub > 0 ? 0.66 : 1.1)) * dt;
  quer *= Math.max(0, 1 - 1.9 * dt);
  let [vx, vz] = [laengs * c - quer * s, laengs * s + quer * c];
  let [x, z] = [b.x + vx * dt, b.z + vz * dt];
  const g = kollisionLoesen(x, z, BOOT_KREIS, WAND.filter((k) => Math.abs(k.x - x) < 8 && Math.abs(k.z - z) < 8), 0);
  let [nx, nz] = [g.x, g.z];
  const i = Math.hypot(nx - INSEL.x, nz - INSEL.z);
  const rand = INSEL.r + BOOT_KREIS * 0.6;
  if (i < rand) [nx, nz] = [INSEL.x + ((nx - INSEL.x) / (i || 1)) * rand, INSEL.z + ((nz - INSEL.z) / (i || 1)) * rand];
  nx = Math.max(SEE.x0 + BOOT_KREIS, Math.min(SEE.x1, nx));
  nz = Math.max(SEE.z0, Math.min(SEE.z1, nz));
  if (Math.hypot(nx - x, nz - z) > 1e-4 && dt > 0) [vx, vz] = [((nx - b.x) / dt) * 0.92, ((nz - b.z) / dt) * 0.92];
  [x, z] = [nx, nz];
  return { x, z, blick, vx, vz, lenk, tempo: Math.max(0, vx * c + vz * s) };
}

export const bootEinstieg = (s: Pick<Spieler, 'x' | 'z'>, b: Boot): boolean => Math.hypot(s.x - b.x, s.z - b.z) < 3.4;

/** Wo man an Land gehen kann, oder `null` mitten auf dem Wasser. */
export function anlegen(b: Boot): Spieler | null {
  const an = (x: number, z: number): Spieler => ({ x, z, y: 0, steigen: 0, blick: b.blick, tempo: 0, amBoden: true });
  if (b.tempo > 6) return null;
  if (b.x < 67 && Math.abs(b.z - STEG.z) < 7) return an(60.7, Math.max(7.6, Math.min(10.4, b.z)));
  const w = Math.hypot(b.x - INSEL.x, b.z - INSEL.z);
  if (w < INSEL.r + 2.6) return an(INSEL.x + ((b.x - INSEL.x) / w) * (INSEL.r - 1.4), INSEL.z + ((b.z - INSEL.z) / w) * (INSEL.r - 1.4));
  return null;
}
export const aufInsel = (p: { x: number; z: number }): boolean => Math.hypot(p.x - INSEL.x, p.z - INSEL.z) < INSEL.r + 0.6;
/** Wer auf der Insel läuft, bleibt auf der Insel. */
export function inselRand(s: Spieler): Spieler {
  const w = Math.hypot(s.x - INSEL.x, s.z - INSEL.z);
  const r = INSEL.r - FIGUR_RADIUS - 0.5;
  return w <= r ? s : { ...s, x: INSEL.x + ((s.x - INSEL.x) / w) * r, z: INSEL.z + ((s.z - INSEL.z) / w) * r };
}
/** Sanfter Hügel in der Mitte wäre schön, aber der Boden der Stadt ist flach: Die Insel ist es auch. */
export const INSEL_DINGE: readonly Kasten[] = [
  { x: INSEL.x - 4.5, z: INSEL.z - 4.5, breite: 0.5, tiefe: 0.5, hoehe: 5 }, { x: INSEL.x + 5.2, z: INSEL.z - 2.6, breite: 0.5, tiefe: 0.5, hoehe: 5 }, { x: INSEL.x + 1.4, z: INSEL.z - 7, breite: 0.5, tiefe: 0.5, hoehe: 5 },
  { x: INSEL.x + 1.5, z: INSEL.z - 2.2, breite: 4.2, tiefe: 2.2, hoehe: 1.9 }, // Schiffswrack
];

// --- Regatta: sieben Bojen gegen die Uhr ---

export const BOJEN: readonly { x: number; z: number }[] = [{ x: 75, z: 14 }, { x: 82, z: 24 }, { x: 92, z: 18 }, { x: 105, z: 6 }, { x: 106, z: -14 }, { x: 96, z: -28 }, { x: 80, z: -20 }, { x: 75, z: 0 }];
export const REGATTA_FRIST = 26;
export type Regatta = { laeuft: boolean; naechste: number; rest: number; beste: number };
export const REGATTA_LEER: Regatta = { laeuft: false, naechste: 0, rest: REGATTA_FRIST, beste: 0 };
export type RegattaEreignis = 'start' | 'boje' | 'geschafft' | 'zeit' | null;

/** Die Uhr startet an der ersten Boje, nicht vorher. `beste` ist die meiste übrige Zeit. */
export function regattaTakt(r: Regatta, b: Boot, faehrt: boolean, dt: number): { r: Regatta; ereignis: RegattaEreignis } {
  const zurueck = { ...REGATTA_LEER, beste: r.beste };
  if (!faehrt) return { r: r.laeuft ? zurueck : r, ereignis: null };
  const rest = r.laeuft ? r.rest - dt : r.rest;
  if (rest <= 0) return { r: zurueck, ereignis: 'zeit' };
  const p = BOJEN[r.naechste]!;
  if (Math.hypot(b.x - p.x, b.z - p.z) > 3.4) return { r: r.laeuft ? { ...r, rest } : r, ereignis: null };
  if (r.naechste === BOJEN.length - 1) return { r: { ...zurueck, beste: Math.max(r.beste, rest) }, ereignis: 'geschafft' };
  return { r: { ...r, laeuft: true, naechste: r.naechste + 1, rest }, ereignis: r.laeuft ? 'boje' : 'start' };
}
