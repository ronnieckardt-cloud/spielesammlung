import { GRIFF, RADIUS, type Held } from './bewegung';
import { dachNeigung, lokal, neigung, randHoehe, ueberstand, type Haus } from './stadt';

/**
 * Wo Flo **zu sehen** ist — rein, getestet. Die Bewegung rechnet mit einem Punkt an Hauswand oder Dachfläche. Dächer stehen aber über,
 * und auf einer steilen Mansarde steckte ein aufrechter Körper bis zur Brust in den Ziegeln. Deshalb hängt die Figur außen an der
 * Regenrinne und klettert auf steilen Flächen bäuchlings.
 */
export type Lage = { x: number; y: number; z: number; /** Steile Fläche: bergauf (gx, gz) und Steigung. */ steil: { gx: number; gz: number; st: number } | null };
/** Ab dieser Steigung (52 Grad) geht es nur noch mit Händen und Füßen. */
export const STEIL = 1.28;
/** So weit ist der Bauch beim Klettern von der Fläche weg. */
export const BAUCH = 0.42;
const weich = (t: number) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); };
/** Wie weit die Figur vor die Wand rückt, damit sie die Rinne von außen greift, und wie steil es dahinter hinaufgeht. */
function rand(haus: Haus, x: number, z: number, nx: number, nz: number): { vor: number; s: number } {
  const [ux, uz] = ueberstand(haus);
  const [ix, iz] = [x - nx * (RADIUS + 0.3), z - nz * (RADIUS + 0.3)];
  const [gx, gz] = dachNeigung(haus, ...lokal(haus, ix, iz));
  const s = Math.max(0, -(gx * nx + gz * nz));
  const u = Math.abs(nx * haus.c + nz * haus.s) > 0.5 ? ux : uz;
  return { vor: Math.max(0, u + (s > 0.2 ? 0.14 : 0) + 0.26 - RADIUS), s };
}
const steilAus = (gx: number, gz: number) => { const st = Math.hypot(gx, gz); return st > STEIL ? { gx: gx / st, gz: gz / st, st } : null; };
/** Vom Fußpunkt auf der Fläche dorthin, wo der kletternde Körper seinen Ursprung hat. */
const ab = (q: NonNullable<Lage['steil']>): [number, number, number] => { const l = Math.hypot(1, q.st); return [(-q.gx * q.st * BAUCH) / l, BAUCH / l, (-q.gz * q.st * BAUCH) / l]; };
export function figurLage(h: Held): Lage {
  const o: Lage = { x: h.x, y: h.y, z: h.z, steil: null };
  if (h.modus === 'boden' && !h.rad) {
    o.steil = steilAus(...neigung(h.x, h.z, h.y));
    if (o.steil) { const [x, y, z] = ab(o.steil); o.x += x; o.y += y; o.z += z; }
  } else if (h.modus === 'wand' && h.wand) {
    const n = h.wand;
    const q = rand(n.haus, h.x, h.z, n.nx, n.nz);
    const oben = randHoehe(n.haus, h.x - n.nx * RADIUS, h.z - n.nz * RADIUS) - q.s * q.vor;
    const g = q.vor * weich((h.y + 2.7 - oben) / 0.9);
    o.x += n.nx * g; o.z += n.nz * g;
  } else if (h.modus === 'kante' && h.kante) {
    const q = h.kante;
    const r = rand(q.haus, h.x, h.z, q.nx, q.nz);
    // Steht dicht daneben ein anderes Dach, stützt er sich: Dann bleibt die Höhe, wie sie ist.
    const tief = h.y > q.oben - GRIFF + 0.15 && q.zieht <= 0 ? h.y : q.oben - GRIFF - r.s * r.vor;
    if (q.zieht <= 0) { o.x += q.nx * r.vor; o.z += q.nz * r.vor; o.y = tief; return o; }
    // Erst außen an der Rinne hinauf, dann darüber: Der Bogen führt nie durch den Überstand.
    const [a, b] = [weich(q.zieht / 0.72), weich((q.zieht - 0.5) / 0.5)];
    const hin = 0.5;
    let [x, y, z] = [q.x - q.nx * (RADIUS + hin), q.oben + r.s * hin, q.z - q.nz * (RADIUS + hin)];
    const auf = steilAus(-q.nx * r.s, -q.nz * r.s);
    if (auf) { const v = ab(auf); x += v[0]; y += v[1]; z += v[2]; if (q.zieht > 0.4) o.steil = auf; }
    const [ax, az] = [q.x + q.nx * r.vor, q.z + q.nz * r.vor];
    o.x = ax + (x - ax) * b; o.z = az + (z - az) * b; o.y = tief + (y - tief) * a;
  }
  return o;
}
