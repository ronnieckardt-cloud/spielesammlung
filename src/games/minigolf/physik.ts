import type { Bahn, Flaeche, Punkt } from './bahnen';

/**
 * Wie der Ball rollt, springt und abprallt. Rein, ohne Uhr, ohne three.js.
 *
 * Gerechnet wird immer in Schritten von `DT`. Nur so ergibt derselbe Schlag auf jedem Gerät denselben Weg, und nur so
 * stimmt die gezeigte Vorschau mit dem überein, was danach passiert.
 */
export const DT = 1 / 120;
export const BALL_R = 0.11;
export const LOCH_R = 0.2;
/** Schneller fliegt der Ball über das Loch hinweg. */
export const LOCH_TEMPO = 4.4;
export const TEMPO_MAX = 10;
const G = 14;
const FEDERN = 0.74;
const TOR_HALB = 0.34;

export type Ball = {
  x: number; v: number; y: number;
  vx: number; vv: number; vy: number;
  luft: boolean;
  /** Restzeit im Rohr und dessen Nummer. */
  rohr: number; rohrNr: number;
  /** Tempo beim Eintritt ins Rohr. */
  rohrTempo: number;
};

export type Ereignis =
  | { art: 'bande' | 'pilz'; x: number; v: number; kraft: number }
  | { art: 'landung'; kraft: number }
  | { art: 'rohr' | 'wasser' | 'loch' };

type Strecke = { ax: number; av: number; bx: number; bv: number; /** Oberkante: Nur wer tiefer ist, prallt ab. */ oben: number };
export type Welt = { bahn: Bahn; strecken: readonly Strecke[] };

export function weltBauen(bahn: Bahn): Welt {
  const strecken: Strecke[] = [];
  const ring = (p: readonly Punkt[]) =>
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]!;
      strecken.push({ ax: a[0], av: a[1], bx: b[0], bv: b[1], oben: Infinity });
    });
  ring(bahn.rand);
  bahn.inseln?.forEach(ring);
  const m = bahn.muehle;
  if (m) for (const s of [-1, 1]) {
    const innen = m.x + s * TOR_HALB;
    const aussen = m.x + (s * m.b) / 2;
    ring([[Math.min(innen, aussen), m.v - MUEHLE_TIEF], [Math.max(innen, aussen), m.v - MUEHLE_TIEF], [Math.max(innen, aussen), m.v + MUEHLE_TIEF], [Math.min(innen, aussen), m.v + MUEHLE_TIEF]]);
  }
  for (const h of bahn.hoehen ?? []) if (h.art === 'schanze') {
    const l = h.x - h.breite / 2;
    const r = h.x + h.breite / 2;
    const fuss = bodenOhneSchanze(bahn, h.x, h.bis);
    strecken.push({ ax: l, av: h.bis, bx: r, bv: h.bis, oben: fuss + h.hoch });
  }
  return { bahn, strecken };
}

export const MUEHLE_TIEF = 0.45;
export const TOR_BREITE = TOR_HALB * 2;

const weich = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export type Boden = { h: number; gx: number; gv: number };
export function boden(bahn: Bahn, x: number, v: number, aus: Boden = { h: 0, gx: 0, gv: 0 }, schanzen = true): Boden {
  aus.h = aus.gx = aus.gv = 0;
  const liste = bahn.hoehen;
  if (!liste) return aus;
  for (const e of liste) {
    if (e.art === 'stufe') {
      const t = (v - e.von) / (e.bis - e.von);
      aus.h += e.hoch * weich(t);
      if (t > 0 && t < 1) aus.gv += (e.hoch * 6 * t * (1 - t)) / (e.bis - e.von);
    } else if (e.art === 'huegel') {
      const dx = x - e.x;
      const dv = v - e.v;
      const h = e.hoch * Math.exp(-(dx * dx + dv * dv) / (e.r * e.r));
      aus.h += h;
      aus.gx -= (2 * dx * h) / (e.r * e.r);
      aus.gv -= (2 * dv * h) / (e.r * e.r);
    } else if (schanzen && v > e.von && v <= e.bis && Math.abs(x - e.x) <= e.breite / 2) {
      // Unten weich, oben gerade: Die Steigung an der Kante bestimmt den Absprung.
      const t = (v - e.von) / (e.bis - e.von);
      aus.h += e.hoch * t * t * (1.5 - 0.5 * t);
      aus.gv += (e.hoch * (3 * t - 1.5 * t * t)) / (e.bis - e.von);
    }
  }
  return aus;
}
const bodenOhneSchanze = (b: Bahn, x: number, v: number) => boden(b, x, v, undefined, false).h;

export function inPolygon(p: readonly Punkt[], x: number, v: number): boolean {
  let drin = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i]!;
    const b = p[j]!;
    if (a[1] > v !== b[1] > v && x < ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]) + a[0]) drin = !drin;
  }
  return drin;
}
export const inFlaeche = (f: Flaeche, x: number, v: number): boolean =>
  f.form.art === 'kreis' ? (x - f.form.x) ** 2 + (v - f.form.v) ** 2 < f.form.r ** 2 : inPolygon(f.form.punkte, x, v);
export function flaecheBei(bahn: Bahn, x: number, v: number): Flaeche | null {
  for (const f of bahn.flaechen ?? []) if (inFlaeche(f, x, v)) return f;
  return null;
}

// --- Bewegliches: reine Funktionen der Zeit ---
/** Pendelt weich zwischen 0 und 1. */
const pendel = (t: number, dauer: number, phase: number) => 0.5 - 0.5 * Math.cos((t / dauer + phase) * Math.PI * 2);
export const SCHIEBER_DICK = 0.12;
export function schieberMitte(s: NonNullable<Bahn['schieber']>[number], t: number): Punkt {
  const p = pendel(t, s.dauer, s.phase);
  return [s.a[0] + (s.b[0] - s.a[0]) * p, s.a[1] + (s.b[1] - s.a[1]) * p];
}
export const dreherWinkel = (d: { dauer: number }, t: number) => (t / d.dauer) * Math.PI * 2;
export const muehlenWinkel = (m: { dauer: number }, t: number) => (t / m.dauer) * Math.PI * 2;
/** Vier Flügel; steht einer fast senkrecht nach unten, ist das Tor zu. */
export function torZu(m: { dauer: number }, t: number): boolean {
  const viertel = Math.PI / 2;
  const w = ((muehlenWinkel(m, t) % viertel) + viertel) % viertel;
  return Math.min(w, viertel - w) < 0.3;
}

export const neuerBall = (bahn: Bahn, [x, v]: Punkt): Ball => ({
  x, v, y: boden(bahn, x, v).h, vx: 0, vv: 0, vy: 0, luft: false, rohr: 0, rohrNr: 0, rohrTempo: 0,
});
export const tempo = (b: Ball) => Math.hypot(b.vx, b.vv);

const REIB: Record<Flaeche['art'] | 'gras', readonly [fest: number, zaeh: number]> = {
  gras: [0.9, 0.55], sand: [5.5, 2.4], eis: [0.14, 0.12], wasser: [0.9, 0.55], strom: [0.7, 0.5],
};
const STROM_KRAFT = 6;
/** So viel Gefälle hält die Haftung, wenn der Ball fast steht. */
const HAFTUNG = 0.8;
const ROHR_ZEIT = 0.7;

const g1: Boden = { h: 0, gx: 0, gv: 0 };
const g2: Boden = { h: 0, gx: 0, gv: 0 };

/** Drückt den Ball von einem Punkt weg, der zu nah ist. `ux/uv`: Eigenbewegung des Hindernisses dort. */
function abprallen(b: Ball, px: number, pv: number, dick: number, federn: number, ux: number, uv: number): number {
  const dx = b.x - px;
  const dv = b.v - pv;
  const d = Math.hypot(dx, dv);
  const soll = BALL_R + dick;
  if (d >= soll || d < 1e-9) return 0;
  const nx = dx / d;
  const nv = dv / d;
  b.x = px + nx * soll;
  b.v = pv + nv * soll;
  const vn = (b.vx - ux) * nx + (b.vv - uv) * nv;
  if (vn >= 0) return 0;
  b.vx -= (1 + federn) * vn * nx;
  b.vv -= (1 + federn) * vn * nv;
  return -vn;
}
const naechster = (b: Ball, ax: number, av: number, bx: number, bv: number): number => {
  const dx = bx - ax;
  const dv = bv - av;
  const l = dx * dx + dv * dv;
  return l < 1e-9 ? 0 : Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.v - av) * dv) / l));
};

/** Ein Rechenschritt. Ändert den Ball und meldet, was passiert ist. */
export function schritt(w: Welt, b: Ball, t: number, melde?: (e: Ereignis) => void): 'rollt' | 'steht' | 'wasser' | 'loch' {
  const bahn = w.bahn;
  if (b.rohr > 0) {
    b.rohr -= DT;
    if (b.rohr > 0) return 'rollt';
    const r = bahn.rohre![b.rohrNr]!;
    const s = Math.max(2.4, Math.min(5, b.rohrTempo * 0.75));
    b.x = r.nach[0];
    b.v = r.nach[1];
    b.y = boden(bahn, b.x, b.v, g1).h;
    b.vx = Math.cos(r.richtung) * s;
    b.vv = Math.sin(r.richtung) * s;
    b.vy = 0;
    b.luft = false;
    melde?.({ art: 'rohr' });
    return 'rollt';
  }

  boden(bahn, b.x, b.v, g1);
  const v0 = tempo(b);
  let steht = false;
  if (!b.luft) {
    const f = flaecheBei(bahn, b.x, b.v);
    const [fest, zaeh] = REIB[f?.art ?? 'gras'];
    const steil = 1 + g1.gx * g1.gx + g1.gv * g1.gv;
    let ax = (-G * g1.gx) / steil;
    let av = (-G * g1.gv) / steil;
    if (f?.art === 'strom') {
      ax += Math.cos(f.richtung ?? 0) * STROM_KRAFT;
      av += Math.sin(f.richtung ?? 0) * STROM_KRAFT;
    }
    if (v0 < 0.09 && Math.hypot(ax, av) < HAFTUNG) {
      b.vx = b.vv = 0;
      steht = true;
    } else {
      b.vx += ax * DT;
      b.vv += av * DT;
      const s = tempo(b);
      const neu = Math.max(0, s - (fest + zaeh * s) * DT);
      if (s > 0) {
        b.vx *= neu / s;
        b.vv *= neu / s;
      }
    }
  }

  // --- Bewegen: Folgt der Ball dem Boden, oder fällt der Boden schneller weg als er? ---
  const steigt = b.luft ? b.vy : b.vx * g1.gx + b.vv * g1.gv;
  b.x += b.vx * DT;
  b.v += b.vv * DT;
  if (!steht) {
    boden(bahn, b.x, b.v, g2);
    const flug = b.y + steigt * DT - 0.5 * G * DT * DT;
    if (b.luft || flug > g2.h + 1e-6) {
      b.luft = true;
      b.y = flug;
      b.vy = steigt - G * DT;
      if (b.y <= g2.h) {
        const auf = b.vy - (b.vx * g2.gx + b.vv * g2.gv);
        b.y = g2.h;
        if (auf < -1.3) {
          melde?.({ art: 'landung', kraft: -auf });
          b.vy = b.vx * g2.gx + b.vv * g2.gv - auf * 0.32;
          b.vx *= 0.9;
          b.vv *= 0.9;
        } else {
          b.luft = false;
          b.vy = 0;
        }
      }
    } else b.y = g2.h;
  }

  // --- Hindernisse: erst Bewegliches, dann Festes. So kann ein Schieber niemanden durch die Bande drücken. ---
  for (const s of bahn.schieber ?? []) {
    const [mx, mv] = schieberMitte(s, t);
    const [ax, av] = schieberMitte(s, t - DT);
    const p = naechster(b, mx - s.lang / 2, mv, mx + s.lang / 2, mv);
    const k = abprallen(b, mx - s.lang / 2 + p * s.lang, mv, SCHIEBER_DICK, FEDERN, (mx - ax) / DT, (mv - av) / DT);
    if (k > 0.25) melde?.({ art: 'bande', x: b.x, v: b.v, kraft: k });
  }
  for (const d of bahn.dreher ?? []) {
    const om = (Math.PI * 2) / d.dauer;
    for (let i = 0; i < d.arme; i++) {
      const a = dreherWinkel(d, t) + (i / d.arme) * Math.PI * 2;
      const p = naechster(b, d.x, d.v, d.x + Math.cos(a) * d.lang, d.v + Math.sin(a) * d.lang) * d.lang;
      const k = abprallen(b, d.x + Math.cos(a) * p, d.v + Math.sin(a) * p, SCHIEBER_DICK, FEDERN, -Math.sin(a) * om * p, Math.cos(a) * om * p);
      if (k > 0.25) melde?.({ art: 'bande', x: b.x, v: b.v, kraft: k });
    }
  }
  const m = bahn.muehle;
  if (m && torZu(m, t)) {
    // Der Flügel dreht sich vor der Mühle: Dort hält er auf, nicht im Durchgang.
    const p = naechster(b, m.x - TOR_HALB, m.v - MUEHLE_TIEF - 0.12, m.x + TOR_HALB, m.v - MUEHLE_TIEF - 0.12);
    const k = abprallen(b, m.x - TOR_HALB + p * TOR_HALB * 2, m.v - MUEHLE_TIEF - 0.12, 0.06, 0.5, 0, 0);
    if (k > 0.25) melde?.({ art: 'bande', x: b.x, v: b.v, kraft: k });
  }
  for (const [px, pv, r] of bahn.pilze ?? []) {
    const k = abprallen(b, px, pv, r, 1.15, 0, 0);
    if (k > 0.1) {
      // Ein Mindest-Schubs, damit auch ein müder Ball sichtbar wegfedert; nach oben gedeckelt.
      const s = tempo(b);
      const ziel = Math.min(8, Math.max(2.4, s));
      if (s > 0) {
        b.vx *= ziel / s;
        b.vv *= ziel / s;
      }
      melde?.({ art: 'pilz', x: px, v: pv, kraft: k });
    }
  }
  for (const s of w.strecken) {
    if (b.y >= s.oben - 0.05) continue;
    const p = naechster(b, s.ax, s.av, s.bx, s.bv);
    const k = abprallen(b, s.ax + (s.bx - s.ax) * p, s.av + (s.bv - s.av) * p, 0, FEDERN, 0, 0);
    if (k > 0.25) melde?.({ art: 'bande', x: b.x, v: b.v, kraft: k });
  }
  if (b.luft) return 'rollt';
  boden(bahn, b.x, b.v, g2);
  // Wer aus dem Stand geschoben wird, bleibt auf dem Boden.
  if (b.y < g2.h || steht) b.y = g2.h;

  // --- Loch, Wasser, Rohr ---
  const s = tempo(b);
  if (Math.hypot(b.x - bahn.loch[0], b.v - bahn.loch[1]) < LOCH_R * 0.92 && s < LOCH_TEMPO) {
    melde?.({ art: 'loch' });
    return 'loch';
  }
  if (flaecheBei(bahn, b.x, b.v)?.art === 'wasser') {
    melde?.({ art: 'wasser' });
    return 'wasser';
  }
  for (let i = 0; i < (bahn.rohre?.length ?? 0); i++) {
    const r = bahn.rohre![i]!;
    if (Math.hypot(b.x - r.von[0], b.v - r.von[1]) < 0.26) {
      b.rohr = ROHR_ZEIT;
      b.rohrNr = i;
      b.rohrTempo = s;
      melde?.({ art: 'rohr' });
      return 'rollt';
    }
  }
  return steht && s < 0.01 ? 'steht' : 'rollt';
}
