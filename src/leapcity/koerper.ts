import { rng } from '../core/rng';
import { DAECHER, dingeNah, first } from './dinge';
import { PLAETZE, STRASSEN, WASSER, bodenHoehe, hinaus, nahe, neigung, randHoehe } from './stadt';

/**
 * Lose Dinge — rein. Bälle, Fässer und Riesenzwiebeln vom Zwiebelmarkt rollen, springen und kullern Dächer hinunter: Schwere,
 * Rückprall, Rollreibung, Stöße untereinander. Wer dagegenläuft, gibt ihnen seinen Schwung mit.
 */
export type Rollart = 'ball' | 'fass' | 'zwiebel';
export type Koerper = { nr: number; art: Rollart; x: number; y: number; z: number; vx: number; vy: number; vz: number; /** Gerollter Winkel und Rollrichtung, fürs Bild. */ dreh: number; rx: number; rz: number; ruht: boolean; heim: readonly [number, number, number] };
export const ROLLT: Record<Rollart, { r: number; prall: number; reibung: number; masse: number }> = { ball: { r: 0.3, prall: 0.66, reibung: 0.35, masse: 0.5 }, fass: { r: 0.45, prall: 0.22, reibung: 0.5, masse: 2.2 }, zwiebel: { r: 0.38, prall: 0.34, reibung: 0.8, masse: 1 } };

export function koerperAmStart(): Koerper[] {
  const z = rng('rollt');
  const l: Koerper[] = [];
  const dazu = (art: Rollart, x: number, zz: number) => { const r = ROLLT[art].r; if (l.some((k) => Math.hypot(k.x - x, k.z - zz) < 1) || nahe(x, zz, r + 0.1).some((h) => bodenHoehe(x, zz) < h.h && !h.name) ) return; let y = bodenHoehe(x, zz); if (dingeNah(x, zz, r).length) return; y += r; l.push({ nr: l.length, art, x, y, z: zz, vx: 0, vy: 0, vz: 0, dreh: 0, rx: 1, rz: 0, ruht: true, heim: [x, y, zz] }); };
  for (const p of PLAETZE) for (let i = 0; i < 6; i++) { const [a, r] = [z.zahl() * 6.28, (0.35 + z.zahl() * 0.5) * p.r]; dazu(p.name === 'Markt' ? (i % 2 ? 'zwiebel' : 'fass') : z.waehlen(['ball', 'fass', 'ball'] as const), p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); }
  for (let i = 0; i < 6; i++) dazu('zwiebel', -14 + i * 5.3, 12.5);
  for (const s of STRASSEN) if (s.art === 'pflaster' && z.zahl() < 0.7) { const [a, b] = [s.p[0]!, s.p[1]!]; const t = 0.3 + z.zahl() * 0.4; dazu(z.waehlen(['fass', 'ball'] as const), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); }
  // Auf Firsten wartet hier und da ein Fass darauf, dass es jemand anstößt.
  for (const h of z.mischen(DAECHER.filter((q) => q.dach === 'sattel' && q.b > 11 && !q.name)).slice(0, 22)) { const r = ROLLT.fass.r; const y = first(h) + r; if (dingeNah(h.x, h.z, 1).some((d) => d.y1 > y)) continue; l.push({ nr: l.length, art: z.zahl() < 0.5 ? 'fass' : 'ball', x: h.x, y, z: h.z, vx: 0, vy: 0, vz: 0, dreh: 0, rx: 1, rz: 0, ruht: true, heim: [h.x, y, h.z] }); }
  return l;
}
export type Rollt = { nr: number; art: Rollart; kraft: number; x: number; y: number; z: number };
type Laeufer = { x: number; y: number; z: number; vx: number; vy: number; vz: number };

/** Ein Schritt für alles in der Nähe. Weit Entferntes wartet: Dort sieht es niemand. */
export function koerperTakt(alle: Koerper[], held: Laeufer | null, dtRoh: number, tritt = 0): { k: Koerper[]; stoesse: Rollt[] } {
  const stoesse: Rollt[] = [];
  const dt = Math.min(0.05, dtRoh) / 2;
  const k = alle.map((q) => ({ ...q }));
  const nah = held ? k.filter((q) => Math.hypot(q.x - held.x, q.z - held.z) < 70) : [];
  for (let n = 0; n < 2; n++) for (const q of nah) {
    const w = ROLLT[q.art];
    if (held && Math.abs(q.y - held.y - 0.8) < 1.1 + w.r) {
      const [dx, dz] = [q.x - held.x, q.z - held.z];
      const d = Math.hypot(dx, dz) || 1;
      const reich = w.r + 0.45 + (tritt > 0 ? 1.1 : 0);
      if (d < reich) {
        const [nx, nz] = [dx / d, dz / d];
        const zu = Math.max(0, (held.vx - q.vx) * nx + (held.vz - q.vz) * nz);
        const stoss = Math.min(24, zu * (1.35 / (0.7 + w.masse * 0.3)) + 0.6 + (n === 0 ? tritt : 0) * (13 / (0.6 + w.masse * 0.4)));
        q.vx += nx * stoss; q.vz += nz * stoss; q.vy += Math.min(8, stoss * (tritt > 0 ? 0.55 : 0.22) / (0.6 + w.masse * 0.4));
        if (!tritt || d < w.r + 0.45) { q.x = held.x + nx * (w.r + 0.46); q.z = held.z + nz * (w.r + 0.46); }
        { const v = Math.hypot(q.vx, q.vz); if (v > 26) { q.vx *= 26 / v; q.vz *= 26 / v; } }
        q.ruht = false;
        if (stoss > 3) stoesse.push({ nr: q.nr, art: q.art, kraft: Math.min(1, stoss / 16), x: q.x, y: q.y, z: q.z });
      }
    }
    if (q.ruht) continue;
    q.vy -= 22 * dt;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    for (const h of nahe(q.x, q.z, w.r)) if (q.y - w.r < randHoehe(h, q.x, q.z) - 0.3 && q.y > h.y0) { const p = hinaus(h, q.x, q.z, w.r); if (p) { q.x = p.x; q.z = p.z; const r = q.vx * p.nx + q.vz * p.nz; if (r < 0) { q.vx -= (1 + w.prall) * r * p.nx; q.vz -= (1 + w.prall) * r * p.nz; if (r < -3) stoesse.push({ nr: q.nr, art: q.art, kraft: Math.min(1, -r / 14), x: q.x, y: q.y, z: q.z }); } } }
    let b = bodenHoehe(q.x, q.z, q.y - w.r + 0.45);
    let eben = false;
    for (const d of dingeNah(q.x, q.z, w.r)) { if (q.y - w.r >= d.y1 - 0.25) { if (d.y1 > b && dingeNah(q.x, q.z, 0).includes(d)) { b = d.y1; eben = true; } } else if (q.y + w.r > d.y0) { const p = hinaus(d, q.x, q.z, w.r); if (p) { q.x = p.x; q.z = p.z; const r = q.vx * p.nx + q.vz * p.nz; if (r < 0) { q.vx -= (1 + w.prall) * r * p.nx; q.vz -= (1 + w.prall) * r * p.nz; } } } }
    if (q.y - w.r <= b) {
      const [px, pz] = eben ? [0, 0] : neigung(q.x, q.z, b);
      const nl = Math.hypot(px, 1, pz);
      const [nx, ny, nz] = [-px / nl, 1 / nl, -pz / nl];
      const vn = q.vx * nx + q.vy * ny + q.vz * nz;
      q.y = b + w.r;
      if (vn < 0) { const e = vn < -1.6 ? 1 + w.prall : 1; q.vx -= e * vn * nx; q.vy -= e * vn * ny; q.vz -= e * vn * nz; if (vn < -4) stoesse.push({ nr: q.nr, art: q.art, kraft: Math.min(1, -vn / 16), x: q.x, y: q.y - w.r, z: q.z }); }
      const v = Math.hypot(q.vx, q.vz);
      const f = Math.max(0, 1 - ((w.reibung * 2.2) / Math.max(0.4, v) + w.reibung * 0.3) * dt);
      q.vx *= f; q.vz *= f;
      if (v * f < 0.12 && Math.hypot(px, pz) < 0.06) { q.vx = q.vy = q.vz = 0; q.ruht = true; }
    }
    const v = Math.hypot(q.vx, q.vz);
    if (v > 0.1) { q.rx = q.vx / v; q.rz = q.vz / v; q.dreh += (v / w.r) * dt; }
    // Ins Wasser gefallen: Es taucht zu Hause wieder auf.
    if (q.y < WASSER - 0.3) [q.x, q.y, q.z, q.vx, q.vy, q.vz, q.ruht] = [...q.heim, 0, 0, 0, true];
  }
  for (let i = 0; i < nah.length; i++) for (let j = i + 1; j < nah.length; j++) {
    const [a, b] = [nah[i]!, nah[j]!];
    if (a.ruht && b.ruht) continue;
    const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
    const d = Math.hypot(dx, dy, dz) || 1;
    const u = ROLLT[a.art].r + ROLLT[b.art].r - d;
    if (u <= 0) continue;
    const [ma, mb] = [ROLLT[a.art].masse, ROLLT[b.art].masse];
    const [nx, ny, nz] = [dx / d, dy / d, dz / d];
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
    a.x -= nx * u * 0.5; a.z -= nz * u * 0.5; b.x += nx * u * 0.5; b.z += nz * u * 0.5;
    if (v < 0) { const s = (-1.4 * v) / (1 / ma + 1 / mb); a.vx -= (s / ma) * nx; a.vz -= (s / ma) * nz; b.vx += (s / mb) * nx; b.vz += (s / mb) * nz; a.vy -= (s / ma) * ny; b.vy += (s / mb) * ny; }
    a.ruht = b.ruht = false;
  }
  return { k, stoesse };
}
