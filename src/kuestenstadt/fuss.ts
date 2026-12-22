import { ausKastenSchieben } from '../abenteuer/logik';
import type { Kasten } from '../abenteuer/welt';
import { KREIS, KREISE, steckt, type Auto } from './fahren';
import { L, WASSERKANTE, bodenhoehe } from './ort';
import { SPUREN, WAGEN_LAENGE, nahe, type Wagen } from './verkehr';

/**
 * Zu Fuß unterwegs — rein, ohne three.js.
 *
 * **Ein Daumen, bezogen auf die Kamera:** Der Stick zeigt, wohin man auf dem *Bild* will. Seitlich gedrückt
 * dreht die Kamera langsam mit, sodass man um jede Ecke kommt, ohne sie je selbst drehen zu müssen. Zurück
 * dreht sie nicht mit: Sonst wüsste man nach dem Umkehren nicht mehr, wo man steht.
 */
export const FUSS_RADIUS = 0.35;
export const RENNEN = 5.8;
export const SPRUNG = 5.4;
const SCHWERE = 14;
/** Weiter östlich ist nur noch Kulisse. */
export const FUSS_OST = 29;

export type Fuss = {
  x: number;
  z: number;
  /** Höhe der Sohle. */
  y: number;
  vy: number;
  amBoden: boolean;
  blick: number;
  kam: number;
  v: number;
  phase: number;
};
export type FussEingabe = { x: number; y: number; springen: boolean };

const kuerzen = (w: number) => Math.atan2(Math.sin(w), Math.cos(w));

/** Boden oder die Oberseite von etwas Niedrigem, auf dem man gerade steht. */
function standhoehe(x: number, z: number, y: number, kaesten: readonly Kasten[]): number {
  let h = bodenhoehe(x, z);
  for (const k of kaesten) {
    if (k.hoehe <= y + 0.12 && Math.abs(x - k.x) < k.breite / 2 + 0.12 && Math.abs(z - k.z) < k.tiefe / 2 + 0.12) h = Math.max(h, k.hoehe);
  }
  return h;
}

/**
 * Fahrende Autos sind für Fußgänger **so lang wie ihr Bremsweg**.
 *
 * Damit kann man gar nicht erst vor ein Auto laufen, das nicht mehr halten könnte: Man bleibt am Rand
 * stehen, wie es sich gehört. Steht man schon auf der Spur, bremst der Verkehr rechtzeitig von selbst. Das
 * ist eine Zusage mit Test — in dieser Stadt wird niemand angefahren.
 */
export function verkehrFuerFuss(alle: readonly Wagen[], z: number): Kasten[] {
  return alle.flatMap((a) => {
    const s = SPUREN[a.spur]!;
    const az = nahe(a.z, z);
    if (Math.abs(az - z) > 34) return [];
    const weg = (a.v * a.v) / 18 + a.v * 0.12 + 0.25;
    return [{ x: s.x, z: az + (s.richtung * weg) / 2, breite: 2, tiefe: WAGEN_LAENGE + weg, hoehe: 2 }];
  });
}

/** Der abgestellte eigene Wagen als kleine Klötze der Länge nach (er kann schräg stehen). */
export function autoKaesten(a: Auto): Kasten[] {
  return KREISE.map((s) => ({
    x: a.x - Math.sin(a.blick) * s, z: a.z - Math.cos(a.blick) * s, breite: KREIS * 1.6, tiefe: KREIS * 1.6, hoehe: 1.5,
  }));
}

export function fussTakt(f: Fuss, e: FussEingabe, dtRoh: number, kaesten: readonly Kasten[]): Fuss {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  if (dt === 0) return f;
  const weit = Math.min(1, Math.hypot(e.x, e.y));
  const geht = weit > 0.14;
  const w = geht ? Math.atan2(-e.x, -e.y) : 0;
  let { blick, kam } = f;
  if (geht) {
    const soll = kam + w;
    blick += Math.max(-dt * 11, Math.min(dt * 11, kuerzen(soll - blick)));
    kam += Math.sin(w) * weit * 1.9 * dt;
  }
  // Halb gedrückt gehen, voll gedrückt rennen.
  const ziel = geht ? RENNEN * Math.pow(weit, 1.5) : 0;
  const v = f.v + Math.max(-dt * 26, Math.min(dt * 18, ziel - f.v));

  let x = f.x - Math.sin(blick) * v * dt;
  let z = f.z - Math.cos(blick) * v * dt;
  for (let i = 0; i < 6; i++) {
    let etwas = false;
    for (const k of kaesten) {
      if (k.hoehe <= f.y + 0.12) continue; // Darauf steht man, daran stößt man nicht.
      const neu = ausKastenSchieben(x, z, FUSS_RADIUS, k);
      if (!neu) continue;
      x = neu.x;
      z = neu.z;
      etwas = true;
    }
    if (!etwas) break;
  }
  x = Math.max(WASSERKANTE + 1, Math.min(FUSS_OST, x));

  let vy = f.vy - SCHWERE * dt;
  if (f.amBoden && e.springen) vy = SPRUNG;
  let y = f.y + vy * dt;
  const stand = standhoehe(x, z, Math.max(f.y, y), kaesten);
  // Bordsteine und Strandgefälle geht man einfach mit, ohne zu „fallen".
  const amBoden = y <= stand || (f.amBoden && vy <= 0 && f.y - stand < 0.2);
  if (amBoden) {
    y = stand;
    vy = 0;
  }
  return { x, z, y, vy, amBoden, blick, kam, v, phase: f.phase + dt * v * 2.1 };
}

// ---------------------------------------------------------------------
// Ein- und Aussteigen
// ---------------------------------------------------------------------

export const EINSTIEG = 3.6;
export const darfAussteigen = (a: Auto) => Math.abs(a.v) < 2;
export const darfEinsteigen = (f: Fuss, a: Auto) => Math.hypot(f.x - a.x, f.z - a.z) < EINSTIEG && f.y < 1;

const frei = (x: number, z: number, r: number, kaesten: readonly Kasten[]) =>
  x > WASSERKANTE + 1.5 && x < FUSS_OST && kaesten.every((k) => ausKastenSchieben(x, z, r, k) === null);

/** Steigt zum Gehweg hin aus, sonst auf der anderen Seite, hinten oder vorn. `null`, wenn ringsum alles zu ist. */
export function aussteigen(a: Auto, kaesten: readonly Kasten[]): Fuss | null {
  const vx = -Math.sin(a.blick);
  const vz = -Math.cos(a.blick);
  // `s` zeigt vom Mittelstreifen weg; abseits der Straße ist es die Fahrerseite.
  const s = Math.abs(a.x) < 10 && -vz * a.x > 0 ? 1 : -1;
  for (const [seit, laengs] of [[s * 1.65, 0.2], [-s * 1.65, 0.2], [s * 1.65, -1.8], [-s * 1.65, -1.8], [0, -3.4], [0, 3.4]] as const) {
    const x = a.x - vz * seit + vx * laengs;
    const z = a.z + vx * seit + vz * laengs;
    if (!frei(x, z, FUSS_RADIUS + 0.05, kaesten)) continue;
    return { x, z, y: bodenhoehe(x, z), vy: 0, amBoden: true, blick: a.blick, kam: a.blick, v: 0, phase: 0 };
  }
  return null;
}

/** Stellt den Wagen in die Nähe: auf einen freien Platz neben den Fahrspuren, längs zur Straße. */
export function autoRufen(f: Fuss, kaesten: readonly Kasten[]): Auto | null {
  let bester: { x: number; z: number; d: number } | null = null;
  for (let dz = -30; dz <= 30; dz += 1.5) {
    for (const x of [8, -8, 11.8, -11.4, -26, -30, 16]) {
      const z = f.z + dz;
      const d = Math.hypot(x - f.x, dz);
      if (d < 2.8 || (bester && d >= bester.d)) continue;
      if (steckt(x, z, 0, kaesten) > 0) continue;
      bester = { x, z, d };
    }
  }
  if (!bester) return null;
  return { x: bester.x, z: bester.z, blick: bester.x > 0 ? 0 : Math.PI, vx: 0, vz: 0, lenk: 0, v: 0, rutsch: 0, stoss: 0 };
}

// ---------------------------------------------------------------------
// Goldene Muscheln
// ---------------------------------------------------------------------

/**
 * Plätze innerhalb eines 240-m-Stücks. Überall dort, wo man mit dem Auto nicht hinkommt oder nicht hinsieht;
 * drei liegen auf der Strandmauer und kosten einen Sprung. Eingesammelt ist eingesammelt, auch in der
 * Wiederholung der Stadt.
 */
export const MUSCHELN: readonly { x: number; z: number; y: number }[] = [
  { x: -47.5, z: 14, y: 0 }, { x: -41, z: 45, y: 0 }, { x: -47.8, z: 100, y: 0 }, { x: -44, z: 138, y: 0 }, { x: -47.4, z: 188, y: 0 }, { x: -40, z: 226, y: 0 },
  { x: -39.2, z: 78, y: 0 },
  { x: -22.6, z: 40, y: 0.75 }, { x: -22.6, z: 100, y: 0.75 }, { x: -22.6, z: 190, y: 0.75 },
  { x: -21.4, z: 64, y: 0 }, { x: -18.6, z: 152, y: 0 }, { x: -14.2, z: 18, y: 0 }, { x: -19, z: 218, y: 0 },
  { x: 13.4, z: 26, y: 0 }, { x: 13.3, z: 97, y: 0 }, { x: 13.4, z: 172, y: 0 },
  { x: 24, z: 9.6, y: 0 }, { x: 26, z: 110.3, y: 0 }, { x: 27, z: 230.2, y: 0 },
];
export const MUSCHEL_XP = 10;
export const ALLE_MUSCHELN_XP = 100;
const GREIFEN = 1.05;

/** Welche Muschel gerade in Reichweite liegt (−1 = keine). */
export function muschelBei(f: Fuss, gefunden: ReadonlySet<number>): number {
  return MUSCHELN.findIndex((m, i) => {
    if (gefunden.has(i)) return false;
    const z = m.z + Math.round((f.z - m.z) / L) * L;
    const hoch = m.y > 0 ? m.y : bodenhoehe(m.x, m.z);
    return Math.hypot(f.x - m.x, f.z - z) < GREIFEN && Math.abs(f.y - hoch) < 0.5;
  });
}

export function muschelnBereinigen(roh: unknown): number[] {
  const r = (roh as { muscheln?: unknown } | null)?.muscheln;
  if (!Array.isArray(r)) return [];
  return [...new Set(r.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < MUSCHELN.length))];
}
