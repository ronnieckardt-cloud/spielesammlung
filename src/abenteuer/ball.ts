import { FIGUR_RADIUS } from './welt';
import type { Spieler } from './logik';
import { BOLZPLATZ, TOR_BREITE } from './stadt';

/** Der Ball auf dem Bolzplatz: hineinlaufen schießt. Rein, ohne Uhr. */
export type Ball = { x: number; z: number; y: number; vx: number; vz: number; vy: number; jubel: number };
export const BALL_RADIUS = 0.32;
export const TORE_ZIEL = 5;

export const ballAmStart = (): Ball => ({ x: BOLZPLATZ.x, z: BOLZPLATZ.z, y: BALL_RADIUS, vx: 0, vz: 0, vy: 0, jubel: 0 });

/** `tor` ist wahr in dem Augenblick, in dem der Ball die Linie überquert. */
export function ballTakt(b: Ball, s: Spieler | null, dtRoh: number): { ball: Ball; tor: boolean; schuss: boolean } {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  // Nach einem Tor liegt der Ball kurz im Netz, dann am Anstoßpunkt.
  if (b.jubel > 0) {
    const jubel = b.jubel - dt;
    if (jubel <= 0) return { ball: ballAmStart(), tor: false, schuss: false };
    return { ball: { ...b, jubel, x: b.x + b.vx * dt * 0.25, vx: b.vx * (1 - 3 * dt), vz: 0, y: BALL_RADIUS }, tor: false, schuss: false };
  }
  let { x, z, y, vx, vz, vy } = b;
  let schuss = false;
  if (s && s.y < 0.9) {
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    const nah = FIGUR_RADIUS + BALL_RADIUS;
    if (d < nah && y < 1.2) {
      const [nx, nz] = d > 0.01 ? [dx / d, dz / d] : [Math.cos(s.blick), Math.sin(s.blick)];
      x = s.x + nx * nah;
      z = s.z + nz * nah;
      const hin = vx * nx + vz * nz;
      const kraft = 2 + s.tempo * 1.45;
      if (hin < kraft && s.tempo > 0.4) {
        // Mehr dorthin, wohin man läuft, als wohin der Ball gerade abprallt: So kann man zielen.
        const ex = nx * 0.35 + Math.cos(s.blick) * 0.65;
        const ez = nz * 0.35 + Math.sin(s.blick) * 0.65;
        const l = Math.hypot(ex, ez) || 1;
        vx = (ex / l) * kraft;
        vz = (ez / l) * kraft;
        vy = s.tempo > 5 ? 2.6 : 0.9;
        schuss = s.tempo > 1.5;
      }
    }
  }
  vy -= 14 * dt;
  y += vy * dt;
  if (y <= BALL_RADIUS) {
    y = BALL_RADIUS;
    vy = vy < -1.2 ? -vy * 0.5 : 0;
    const roll = Math.max(0, 1 - 0.85 * dt);
    vx *= roll;
    vz *= roll;
  }
  x += vx * dt;
  z += vz * dt;
  const hb = BOLZPLATZ.breite / 2 - 0.4;
  const ht = BOLZPLATZ.tiefe / 2 - BALL_RADIUS;
  const tor = Math.abs(x - BOLZPLATZ.x) > hb - 0.1 && Math.abs(z - BOLZPLATZ.z) < TOR_BREITE / 2 && y < 2;
  if (tor) return { ball: { x, z, y: BALL_RADIUS, vx, vz: 0, vy: 0, jubel: 1.6 }, tor: true, schuss };
  // Das Feld hat eine unsichtbare Bande: Ein Ball, der auf die Straße rollt, wäre weg.
  if (Math.abs(x - BOLZPLATZ.x) > hb - 0.1) {
    x = BOLZPLATZ.x + Math.sign(x - BOLZPLATZ.x) * (hb - 0.1);
    vx *= -0.6;
  }
  if (Math.abs(z - BOLZPLATZ.z) > ht) {
    z = BOLZPLATZ.z + Math.sign(z - BOLZPLATZ.z) * ht;
    vz *= -0.6;
  }
  return { ball: { x, z, y, vx, vz, vy, jubel: 0 }, tor: false, schuss };
}

/** Was Emil sagt. Fünf Tore sind die Aufgabe, danach zählt er einfach weiter. */
export function emilSagt(tore: number): { zeilen: { wer: string; text: string }[] } {
  const E = 'Emil Elfmeter';
  if (tore === 0) return { zeilen: [{ wer: E, text: 'Du hast Schuss, das sehe ich an deinen Schuhen!' }, { wer: E, text: `Lauf einfach in den Ball, dann fliegt er. Je schneller, desto weiter. Schaffst du ${TORE_ZIEL} Tore?` }] };
  if (tore < TORE_ZIEL) return { zeilen: [{ wer: E, text: `${tore} von ${TORE_ZIEL}! Beide Tore zählen, ich bin da nicht so.` }] };
  return { zeilen: [{ wer: E, text: `${tore} Tore! Ich höre auf, Torwart zu sein. Ich werde Trainer. Deiner.` }] };
}
