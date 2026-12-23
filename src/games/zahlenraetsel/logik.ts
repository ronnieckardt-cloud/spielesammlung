import { ausschluesse, bit, kandidaten, schluss, streichen, zahlen } from './loeser';
import type { Ausschluss, EinheitArt, Schluss } from './loeser';
import { raetselErzeugen } from './raetsel';
import type { Raetsel } from './raetsel';

export const HERZEN = 3;

export type Tipp = Schluss & { /** Der Gedanke davor, wenn bloßes Hinsehen nicht reicht. `'schwer'`: Es braucht mehrere. */ davor: Ausschluss | 'schwer' | null };
export type Zug = {
  nr: number;
  art: 'start' | 'richtig' | 'falsch' | 'doppelt' | 'notiz';
  feld: number;
  zahl: number;
  /** Bei `richtig`: Felder der Einheiten, die damit voll sind. Bei `doppelt`: wo die Zahl schon steht. */
  felder: readonly number[];
};
export type Zustand = {
  raetsel: Raetsel;
  werte: readonly number[];
  /** Kleine Zahlen als Bits. */
  notizen: readonly number[];
  herzen: number;
  tipps: number;
  /** Richtige Zahlen in Folge, nur für den Klang. */
  serie: number;
  tipp: Tipp | null;
  zug: Zug;
  phase: 'spielt' | 'gewonnen' | 'verloren';
};

export function neuerZustand(level: number): Zustand {
  const raetsel = raetselErzeugen(level);
  return {
    raetsel, werte: raetsel.vorgabe, notizen: raetsel.vorgabe.map(() => 0), herzen: HERZEN, tipps: 0, serie: 0, tipp: null,
    zug: { nr: 0, art: 'start', feld: -1, zahl: 0, felder: [] }, phase: 'spielt',
  };
}

const machbar = (z: Zustand, feld: number, zahl: number) =>
  z.phase === 'spielt' && z.werte[feld] === 0 && Number.isInteger(zahl) && zahl >= 1 && zahl <= z.raetsel.n;

/** Felder, die diese Zahl hier sichtbar verbieten. */
export function doppelt(z: Zustand, feld: number, zahl: number): number[] {
  return z.raetsel.netz.sicht[feld]!.filter((j) => z.werte[j] === zahl);
}

export function eintragen(z: Zustand, feld: number, zahl: number): Zustand {
  if (!machbar(z, feld, zahl)) return z;
  const { netz, loesung } = z.raetsel;
  const zug = (art: Zug['art'], felder: readonly number[] = []): Zug => ({ nr: z.zug.nr + 1, art, feld, zahl, felder });
  const steht = doppelt(z, feld, zahl);
  // Was offen dasteht, verrät nichts Neues. Ein Vertipper kostet deshalb kein Herz, nur ein echter Denkfehler.
  if (steht.length || !(netz.erlaubt[feld]! & bit(zahl))) return { ...z, zug: zug('doppelt', steht) };
  if (loesung[feld] !== zahl) {
    const herzen = z.herzen - 1;
    return { ...z, herzen, serie: 0, zug: zug('falsch'), phase: herzen <= 0 ? 'verloren' : 'spielt' };
  }
  const werte = z.werte.map((w, i) => (i === feld ? zahl : w));
  const notizen = z.notizen.map((m, i) => (i === feld ? 0 : netz.sicht[feld]!.includes(i) ? m & ~bit(zahl) : m));
  const voll = netz.einheiten.filter((e) => e.felder.includes(feld) && e.felder.every((i) => werte[i]));
  return {
    ...z, werte, notizen, serie: z.serie + 1, tipp: null, zug: zug('richtig', [...new Set(voll.flatMap((e) => e.felder))]),
    phase: werte.every(Boolean) ? 'gewonnen' : 'spielt',
  };
}

export function notieren(z: Zustand, feld: number, zahl: number): Zustand {
  if (!machbar(z, feld, zahl)) return z;
  return { ...z, notizen: z.notizen.map((m, i) => (i === feld ? m ^ bit(zahl) : m)), zug: { nr: z.zug.nr + 1, art: 'notiz', feld, zahl, felder: [] } };
}

/** Der einfachste nächste Schluss, nur aus dem, was auf dem Brett steht. */
export function tippSuchen(z: Zustand): Tipp | null {
  const { netz } = z.raetsel;
  let kand = kandidaten(netz, z.werte);
  const gleich = schluss(netz, kand, 2);
  if (gleich) return { ...gleich, davor: null };
  for (const davor of ausschluesse(netz, kand)) {
    const s = schluss(netz, streichen(kand, davor), 2);
    if (s) return { ...s, davor };
  }
  for (;;) {
    const a = ausschluesse(netz, kand)[0];
    if (!a) return null;
    kand = streichen(kand, a);
    const s = schluss(netz, kand, 2);
    if (s) return { ...s, davor: 'schwer' };
  }
}

/** Nimmt die Anzeige des letzten Fehlgriffs weg, sobald man sich etwas anderem zuwendet. */
export function fehlerWeg(z: Zustand): Zustand {
  return z.phase === 'spielt' && (z.zug.art === 'falsch' || z.zug.art === 'doppelt') ? { ...z, zug: { ...z.zug, nr: z.zug.nr + 1, art: 'notiz', felder: [] } } : z;
}

export function tippGeben(z: Zustand): Zustand {
  if (z.phase !== 'spielt' || z.tipp) return z;
  const tipp = tippSuchen(z);
  return tipp ? { ...fehlerWeg(z), tipp, tipps: z.tipps + 1 } : z;
}

const ORT = (puzzle: boolean): Record<EinheitArt, string> => ({ reihe: 'dieser Reihe', spalte: 'dieser Spalte', kasten: puzzle ? 'diesem Gebiet' : 'diesem Kasten', diagonale: 'dieser Schräge' });

export function tippText(z: Zustand, t: Tipp): string {
  const ort = ORT(z.raetsel.art === 'puzzle');
  const ziel = t.einheit ? `In ${ort[t.einheit.art]} hat die ${t.zahl} nur diesen Platz.` : `Hier passt nur noch die ${t.zahl}.`;
  if (!t.davor) return ziel;
  if (t.davor === 'schwer') return `Knifflig! Hier gehört die ${t.zahl} hin.`;
  const [a, b] = zahlen(t.davor.bits);
  return t.davor.art === 'paar' ? `Die Felder mit Ring teilen sich ${a} und ${b}. ${ziel}` : `Die ${a} steckt in einem Feld mit Ring. ${ziel}`;
}

/** Wie oft eine Zahl noch fehlt. */
export function rest(z: Zustand, zahl: number): number {
  return z.raetsel.n - z.werte.filter((w) => w === zahl).length;
}

/** Jede eigene Zahl bringt Punkte. Level, Herzen und Verzicht auf Tipps zählen nur, wenn man es schafft. */
export function punkte(z: Zustand): number {
  const { vorgabe, level } = z.raetsel;
  const eigene = z.werte.filter((w, i) => w && !vorgabe[i]).length;
  return eigene * 5 + (z.phase === 'gewonnen' ? 100 + 10 * Math.min(30, level) + 50 * z.herzen + Math.max(0, 60 - 20 * z.tipps) : 0);
}

