import { rng } from '../core/rng';
import type { Kasten } from '../abenteuer/welt';

/**
 * Palm Drive — der Grundriss der Küstenstraße.
 *
 * **Rein: kein three.js, keine Uhr.**
 *
 * ## Endlos ohne Rand
 *
 * Die Straße ist ein 240 Meter langes Stück (`L`), das sich nahtlos
 * wiederholt. Man fährt also nie gegen ein Weltende, und trotzdem gibt es nur ein
 * Stück zu bauen, zu prüfen und im Speicher zu halten.
 *
 * ## Koordinaten
 *
 * `x` nach Osten (Häuser), −x zum Meer, −z ist „geradeaus". Meter.
 */

export const L = 240;
/** Halbe Fahrbahnbreite: je zwei Spuren und ein Parkstreifen pro Seite. */
export const FAHRBAHN = 9.2;
export const HAUSFRONT = 14.6;
export const MAUER_X = -22.6;
/** Westlichster befahrbarer Punkt — hier beginnt das Wasser. */
export const WASSERKANTE = -50;
/** Mitten der Querstraßen innerhalb eines Stücks. */
export const QUERSTRASSEN = [0, 120] as const;
export const QUER_HALB = 7;

export type Haus = {
  z: number;
  laenge: number;
  tiefe: number;
  stock: number;
  farbe: number;
  akzent: number;
  /** Bauart: 0 = Art-déco mit Mittelturm, 1 = Balkone, 2 = Arkaden. */
  art: number;
  schild: number;
};
export type Parkplatz = { x: number; z: number; typ: number; farbe: number };
export type Baum = { x: number; z: number; hoehe: number; dreh: number };

export const LACKFARBEN = [
  0xe9e9e6, 0x15171a, 0x8d9499, 0x54616b, 0x8c1c1f, 0x1f3f6d, 0xc9b48a, 0x2f5a4a, 0xd8dadb, 0x33363b,
];

const WANDFARBEN = [0xf6e3c8, 0xf4c9b8, 0xcfe6df, 0xf7f0e2, 0xf5dd9f, 0xd7dff0, 0xf3d3dc];
const AKZENTE = [0x2fa39a, 0xe2725b, 0x3b7fb5, 0xd9547e, 0xe0a030, 0x4f8f6a];

/** Abstand einer Stelle zur nächsten Querstraßenmitte. */
export function abstandQuer(z: number): number {
  const m = ((z % 120) + 120) % 120;
  return Math.min(m, 120 - m);
}

function bauen() {
  const w = rng(20260);
  const haeuser: Haus[] = [];
  for (const block of [0, 120]) {
    // Drei Häuser je Block, mit schmalen Gassen dazwischen.
    const von = block + QUER_HALB + 4;
    const platz = 120 - 2 * (QUER_HALB + 4) - 2 * 2.4;
    const a = 0.28 + w.zahl() * 0.1;
    const b = 0.3 + w.zahl() * 0.1;
    let z = von;
    for (const teil of [a, b, 1 - a - b]) {
      const laenge = platz * teil;
      const i = haeuser.length;
      haeuser.push({
        z: z + laenge / 2,
        laenge,
        tiefe: 16 + w.zahl() * 5,
        stock: [4, 3, 6, 3, 5, 4][i]!,
        farbe: WANDFARBEN[(i * 3 + 1) % WANDFARBEN.length]!,
        akzent: AKZENTE[i % AKZENTE.length]!,
        art: i % 3,
        schild: i,
      });
      z += laenge + 2.4;
    }
  }

  const palmen: Baum[] = [];
  for (let z = 6; z < L; z += 12) {
    palmen.push({
      x: -16.5 + (w.zahl() - 0.5) * 3, z: z + (w.zahl() - 0.5) * 3,
      hoehe: 7.5 + w.zahl() * 3.5, dreh: w.zahl() * 6.28,
    });
    if (w.zahl() < 0.55) {
      palmen.push({
        x: -20 + (w.zahl() - 0.5) * 1.5, z: z + 5 + (w.zahl() - 0.5) * 3,
        hoehe: 6 + w.zahl() * 4, dreh: w.zahl() * 6.28,
      });
    }
  }
  for (let z = 16; z < L; z += 15) {
    if (abstandQuer(z) < QUER_HALB + 5) continue;
    palmen.push({ x: 10.4, z, hoehe: 8 + w.zahl() * 2, dreh: w.zahl() * 6.28 });
  }

  // Die Durchfahrten zum Strand bleiben frei. (Eine Palme stand genau in der Mitte einer Durchfahrt —
  // gefunden hat das erst der Testfahrer der Aufträge, der dort hängen blieb.)
  for (let i = palmen.length - 1; i >= 0; i--) {
    if (palmen[i]!.x < -9 && abstandQuer(palmen[i]!.z) < 7) palmen.splice(i, 1);
  }

  const laternen: { x: number; z: number }[] = [];
  // Raster ab der Querstraße gezählt, damit nie eine Laterne in der Einmündung steht.
  for (const q of QUERSTRASSEN) {
    for (const m of [15, 45, 75, 105]) {
      for (const seite of [1, -1]) {
        // Nicht in eine Palme hinein: notfalls ein Stück weiter.
        let z = q + m;
        while (palmen.some((p) => Math.abs(p.x - seite * 10) < 1.5 && Math.abs(p.z - z) < 1.6)) z += m < 60 ? 0.5 : -0.5;
        laternen.push({ x: seite * 10, z });
      }
    }
  }

  const geparkt: Parkplatz[] = [];
  for (const x of [8, -8]) {
    for (let z = 3; z < L; z += 6.6) {
      if (abstandQuer(z) < QUER_HALB + 6 || w.zahl() < 0.38) continue;
      geparkt.push({
        x: x + (w.zahl() - 0.5) * 0.2, z,
        typ: w.ganzzahl(3), farbe: LACKFARBEN[w.ganzzahl(LACKFARBEN.length)]!,
      });
    }
  }
  return { haeuser, palmen, laternen, geparkt };
}

export const ORT = bauen();

/** Mauerstücke zwischen Park und Strand; an den Querstraßen geht es zum Strand durch. */
export const MAUERN: Kasten[] = QUERSTRASSEN.map((q) => ({
  x: MAUER_X, z: q + 60, breite: 0.5, tiefe: 120 - 2 * 8, hoehe: 0.65,
}));

/** Rettungsturm am Strand. */
export const TURM = { x: -36, z: 78 };

/** Hier enden die Querstraßen: Pflanztröge und Schranke, dahinter nur noch Kulisse. */
export const SPERRE_X = 34;

const FEST: readonly Kasten[] = [
  ...ORT.haeuser.map((h) => ({
    x: HAUSFRONT + h.tiefe / 2, z: h.z, breite: h.tiefe, tiefe: h.laenge, hoehe: h.stock * 3.4,
  })),
  // Gassen sind zu schmal für ein Auto und werden hinter der Front geschlossen.
  ...ORT.palmen.map((p) => ({ x: p.x, z: p.z, breite: 0.4, tiefe: 0.4, hoehe: 6 })),
  ...ORT.laternen.map((p) => ({ x: p.x, z: p.z, breite: 0.24, tiefe: 0.24, hoehe: 6 })),
  ...ORT.geparkt.map((p) => ({ x: p.x, z: p.z, breite: 1.9, tiefe: 4.7, hoehe: 1.4 })),
  ...MAUERN,
  ...QUERSTRASSEN.map((q) => ({ x: SPERRE_X, z: q, breite: 1.4, tiefe: 40, hoehe: 1 })),
  { x: TURM.x, z: TURM.z, breite: 4, tiefe: 4, hoehe: 4 },
];

/** Alles Feste im Umkreis von `weite` Metern um `z`, passend zur Wiederholung verschoben. */
export function hindernisseNah(z: number, weite = 14): Kasten[] {
  const nah: Kasten[] = [];
  for (const k of FEST) {
    const versatz = Math.round((z - k.z) / L) * L;
    if (Math.abs(z - (k.z + versatz)) <= weite + k.tiefe / 2) nah.push({ ...k, z: k.z + versatz });
  }
  return nah;
}

export type Grund = 'strasse' | 'gehweg' | 'gras' | 'sand';

export function grund(x: number, z: number): Grund {
  if (Math.abs(x) <= FAHRBAHN || (x > 0 && abstandQuer(z) < QUER_HALB)) return 'strasse';
  if (x > 0 || x > -13) return 'gehweg';
  return x > MAUER_X ? 'gras' : 'sand';
}

/** Höhe des Bodens. Der Strand fällt zum Wasser hin sanft ab. */
export function bodenhoehe(x: number, z: number): number {
  const g = grund(x, z);
  if (g === 'strasse') return 0;
  if (g !== 'sand') return 0.14;
  return 0.14 - Math.max(0, (MAUER_X - 4 - x) / 24) * 0.62;
}
