import { ausKastenSchieben } from '../abenteuer/logik';
import type { Kasten } from '../abenteuer/welt';
import { WASSERKANTE, bodenhoehe, grund } from './ort';

/**
 * Das eigene Auto — rein, ohne Uhr, ohne three.js.
 *
 * ## Ein Daumen reicht
 *
 * Die Kamera hängt hinter dem Wagen, der Stick ist deshalb **auf das Auto
 * bezogen**: links/rechts lenkt, jede Auslenkung nach vorn oder zur Seite gibt
 * Gas, nach hinten bremst und fährt rückwärts. Die Handbremse rechts ist
 * Zugabe zum Driften, nie nötig (zwei Finger sind auf iOS ein Risiko, siehe
 * Flow MTB).
 *
 * ## Drift
 *
 * Gerechnet wird mit einem echten Geschwindigkeits**vektor**, nicht mit „Tempo mal
 * Blickrichtung". Dreht sich die Nase, zeigt die Bewegung noch einen Moment in die
 * alte Richtung; wie schnell sie nachkommt, ist die Haftung.
 */

export const V_MAX = 38;
export const RADSTAND = 3;
/** Drei Kreise der Länge nach — einer allein ließe Bug oder Heck durch Wände ragen. */
export const KREIS = 0.98;
export const KREISE = [-1.55, 0, 1.55] as const;

export type Auto = {
  x: number;
  z: number;
  /** Drehung um die Hochachse wie in three.js: 0 = Nase nach −z, wächst nach links. */
  blick: number;
  vx: number;
  vz: number;
  lenk: number;
  /** Vorwärtstempo mit Vorzeichen. */
  v: number;
  /** Seitliches Rutschen in m/s. */
  rutsch: number;
  stoss: number;
};

export type Eingabe = {
  /** −1 links … 1 rechts. */
  lenken: number;
  /** 0…1 */
  gas: number;
  bremse: number;
  handbremse: boolean;
};
export const KEINE_EINGABE: Eingabe = { lenken: 0, gas: 0, bremse: 0, handbremse: false };

export function autoAmStart(): Auto {
  return { x: 5, z: 40, blick: 0, vx: 0, vz: 0, lenk: 0, v: 0, rutsch: 0, stoss: 0 };
}

/** Stick (−1…1, y nach unten) in Pedale und Lenkung. */
export function stickLesen(x: number, y: number): Omit<Eingabe, 'handbremse'> {
  const weit = Math.min(1, Math.hypot(x, y));
  if (weit < 0.14) return { lenken: 0, gas: 0, bremse: 0 };
  // Leicht gekrümmt: kleine Ausschläge für Spurwechsel, volle für Kurven.
  const lenken = Math.sign(x) * Math.pow(Math.min(1, Math.abs(x)), 1.5);
  if (y > 0.45) return { lenken, gas: 0, bremse: Math.min(1, y * 1.2) };
  return { lenken, gas: weit, bremse: 0 };
}

const vor = (b: number) => ({ x: -Math.sin(b), z: -Math.cos(b) });

/** Wie tief der Wagen in etwas steckt (0 = frei). */
export function steckt(x: number, z: number, blick: number, kaesten: readonly Kasten[]): number {
  const g = vor(blick);
  let tief = 0;
  for (const k of kaesten) {
    for (const s of KREISE) {
      const px = x + g.x * s;
      const pz = z + g.z * s;
      const nx = Math.max(k.x - k.breite / 2, Math.min(px, k.x + k.breite / 2));
      const nz = Math.max(k.z - k.tiefe / 2, Math.min(pz, k.z + k.tiefe / 2));
      tief = Math.max(tief, KREIS - Math.hypot(px - nx, pz - nz));
    }
  }
  return tief;
}

export function autoTakt(a: Auto, e: Eingabe, dtRoh: number, kaesten: readonly Kasten[]): Auto {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  if (dt === 0) return a;
  const boden = grund(a.x, a.z);
  const lose = boden === 'sand' ? 0.42 : boden === 'gras' ? 0.75 : 1;

  let f = vor(a.blick);
  const v0 = a.vx * f.x + a.vz * f.z;

  // Lenkeinschlag: je schneller, desto kleiner. Und er wandert, statt zu springen.
  const maxLenk = 0.62 / (1 + Math.abs(v0) * 0.055);
  const ziel = e.lenken * maxLenk;
  let lenk = a.lenk + Math.max(-dt * 3.4, Math.min(dt * 3.4, ziel - a.lenk));
  if (Math.abs(lenk) < 1e-4) lenk = 0;

  let gier = (v0 / RADSTAND) * Math.tan(lenk);
  const griff = (e.handbremse ? 19 : 13) * (0.5 + 0.5 * lose);
  const grenze = griff / Math.max(Math.abs(v0), 4);
  gier = Math.max(-grenze, Math.min(grenze, gier));
  let blick = a.blick - gier * dt;

  // Längs: Gas, Bremse, Rückwärtsgang, Rollwiderstand.
  let schub = 0;
  const vMax = V_MAX * lose;
  if (e.gas > 0) schub += e.gas * 10.5 * Math.max(-0.6, 1 - Math.max(0, v0) / vMax);
  if (e.bremse > 0) schub -= v0 > 0.4 ? e.bremse * 17 : v0 > -8 ? e.bremse * 6 : 0;
  if (e.handbremse) schub -= Math.sign(v0) * Math.min(Math.abs(v0) / dt, 5);
  const roll = e.gas > 0 ? 0 : 1.6 + (1 - lose) * 6;
  schub -= Math.sign(v0) * Math.min(Math.abs(v0) / dt, roll);

  let vx = a.vx + f.x * schub * dt;
  let vz = a.vz + f.z * schub * dt;

  // In die neue Blickrichtung zerlegen; der seitliche Anteil klingt ab.
  f = vor(blick);
  const r = { x: -f.z, z: f.x };
  let v = vx * f.x + vz * f.z;
  let rutsch = (vx * r.x + vz * r.z) * Math.exp(-dt * (e.handbremse ? 1.7 : 6.5) * lose);
  vx = f.x * v + r.x * rutsch;
  vz = f.z * v + r.z * rutsch;

  let x = a.x + vx * dt;
  let z = a.z + vz * dt;
  let stoss = Math.max(0, a.stoss - dt * 2.5);

  let klemmt = false;
  for (let runde = 0; runde < 10; runde++) {
    let etwas = false;
    for (const k of kaesten) {
      for (const s of KREISE) {
        const g = vor(blick);
        const px = x + g.x * s;
        const pz = z + g.z * s;
        const neu = ausKastenSchieben(px, pz, KREIS, k);
        if (!neu) continue;
        etwas = true;
        const dx = neu.x - px;
        const dz = neu.z - pz;
        x += dx;
        z += dz;
        const d = Math.hypot(dx, dz) || 1;
        const nx = dx / d;
        const nz = dz / d;
        const rein = vx * nx + vz * nz;
        if (rein < 0) {
          // Nur der Anteil **in** die Wand geht verloren, mit kleinem Rückprall.
          vx -= nx * rein * 1.25;
          vz -= nz * rein * 1.25;
          stoss = Math.max(stoss, Math.min(1, -rein / 14));
          // Trifft Bug oder Heck, dreht es den Wagen von der Wand weg.
          blick += s * (g.x * nz - g.z * nx) * -0.012 * Math.min(6, -rein);
        }
      }
    }
    klemmt = etwas;
    if (!etwas) break;
  }
  /*
   * In einer engen Nische (Palme vorn, geparkter Wagen hinten) gibt es manchmal keine Lage, die
   * alles zugleich auflöst. Dann bleibt der Wagen, wo er zuletzt frei stand, statt ein Stück im
   * Blech des anderen zu stecken. Rückwärts kommt man dort immer wieder heraus.
   */
  if (klemmt && steckt(x, z, blick, kaesten) > Math.max(0.04, steckt(a.x, a.z, a.blick, kaesten))) {
    return { ...a, vx: 0, vz: 0, v: 0, rutsch: 0, lenk, stoss };
  }

  if (x < WASSERKANTE) {
    x = WASSERKANTE;
    vx = Math.max(0, vx);
    vz *= Math.exp(-dt * 3);
  }

  f = vor(blick);
  v = vx * f.x + vz * f.z;
  rutsch = vx * -f.z + vz * f.x;
  return { x, z, blick, vx, vz, lenk, v, rutsch, stoss };
}

export const autoHoehe = (a: Auto) => bodenhoehe(a.x, a.z);
