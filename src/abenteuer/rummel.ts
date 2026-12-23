import type { Spieler } from './logik';

/**
 * Riesenrad und Karussell zum Mitfahren — rein. Bild und Spiel rechnen mit denselben Funktionen, sonst säße man neben
 * seiner Gondel. Die Uhr kommt von außen.
 */
export const RAD = { x: 27.5, z: 14.5, y: 8, r: 6.4, gondeln: 12 };
export const KARUSSELL = { x: 24.5, z: 27.5, r: 2.1, pferde: 6 };
export type Fahrgeschaeft = 'rad' | 'karussell';
/** Eine Runde dauert 48 Sekunden. */
export const RAD_TEMPO = (Math.PI * 2) / 48;

export function gondel(i: number, uhr: number): { x: number; y: number; z: number; winkel: number } {
  const a = (i / RAD.gondeln) * Math.PI * 2 + uhr * RAD_TEMPO;
  return { x: RAD.x + Math.sin(a) * RAD.r, y: RAD.y + Math.cos(a) * RAD.r, z: RAD.z, winkel: a };
}
export function pferd(i: number, uhr: number): { x: number; y: number; z: number; blick: number } {
  const a = (i / KARUSSELL.pferde) * Math.PI * 2 + uhr * 0.45;
  return { x: KARUSSELL.x + Math.sin(a) * KARUSSELL.r, y: 0.3 + Math.sin(uhr * 1.9 + i * 2.1) * 0.18, z: KARUSSELL.z + Math.cos(a) * KARUSSELL.r, blick: -a };
}
export const plaetze = (f: Fahrgeschaeft): number => (f === 'rad' ? RAD.gondeln : KARUSSELL.pferde);

/** Was man von hier aus besteigen kann. */
export function einstieg(s: Pick<Spieler, 'x' | 'z' | 'y'>): Fahrgeschaeft | null {
  if (s.y > 1) return null;
  if (Math.abs(s.x - RAD.x) < 4.2 && s.z > RAD.z && s.z < RAD.z + 3.6) return 'rad';
  if (Math.hypot(s.x - KARUSSELL.x, s.z - KARUSSELL.z) < 5.2) return 'karussell';
  return null;
}
/** Die Gondel ganz unten oder das Pferd, das einem am nächsten ist. */
export function platzWaehlen(f: Fahrgeschaeft, s: { x: number; z: number }, uhr: number): number {
  let [bester, weit] = [0, Infinity];
  for (let i = 0; i < plaetze(f); i++) {
    const p = f === 'rad' ? gondel(i, uhr) : pferd(i, uhr);
    const w = f === 'rad' ? p.y : Math.hypot(p.x - s.x, p.z - s.z);
    if (w < weit) [bester, weit] = [i, w];
  }
  return bester;
}
/** Wo der Sitzende ist: Fußhöhe so, dass die Hüfte auf der Bank liegt. */
export function sitz(f: Fahrgeschaeft, i: number, uhr: number): Spieler {
  if (f === 'rad') {
    const g = gondel(i, uhr);
    return { x: g.x, y: g.y - 1.62, z: g.z, steigen: 0, blick: -Math.PI / 2, tempo: 0, amBoden: true };
  }
  const p = pferd(i, uhr);
  return { x: p.x, y: p.y + 0.42, z: p.z, steigen: 0, blick: p.blick, tempo: 0, amBoden: true };
}
export function ausstieg(f: Fahrgeschaeft): Spieler {
  const o = f === 'rad' ? { x: RAD.x, z: RAD.z + 2.4 } : { x: KARUSSELL.x + 1, z: KARUSSELL.z + 4.2 };
  return { ...o, y: 0, steigen: 0, blick: Math.PI / 2, tempo: 0, amBoden: true };
}
/** Ganz oben, wo man über die Dächer sieht. */
export const ganzOben = (i: number, uhr: number): boolean => gondel(i, uhr).y > RAD.y + RAD.r - 0.35;
