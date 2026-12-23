import { rng, saatAus } from '../../core/rng';
import { THEMEN } from './themen';
import type { Eintrag, Thema } from './themen';

/**
 * Word Seek: Wörter im Buchstabengitter finden. Jedes Feld gehört zu mindestens einem Wort oder zum Lösungswort: Was
 * am Ende übrig bleibt, ergibt von oben nach unten gelesen die Lösung. Füllbuchstaben gibt es deshalb nicht.
 */
/** Wie die gesuchten Wörter gezeigt werden: ganz, mit Lücken oder nur als Frage. */
export type Art = 'liste' | 'luecken' | 'fragen';
export type Richtung = readonly [number, number];
export const RICHTUNGEN: readonly Richtung[] = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
export type Plan = { breite: number; hoehe: number; richtungen: number; art: Art };

export function planFuer(level: number): Plan {
  const l = Math.max(1, level);
  const [breite, hoehe] = l <= 2 ? [6, 6] : l <= 5 ? [7, 6] : l <= 9 ? [7, 7] : l <= 16 ? [8, 7] : [8, 8];
  return {
    breite: breite!, hoehe: hoehe!,
    richtungen: l <= 2 ? 2 : l <= 5 ? 3 : l <= 9 ? 4 : l <= 13 ? 6 : 8,
    art: l <= 3 ? 'liste' : l <= 9 ? (['liste', 'luecken', 'fragen'] as const)[(l + 2) % 3]! : l % 2 ? 'luecken' : 'fragen',
  };
}

export type Platz = { wort: string; frage: string; felder: readonly number[] };
export type Raetsel = { level: number; thema: Thema; plan: Plan; buchstaben: readonly string[]; plaetze: readonly Platz[]; loesung: Eintrag; rest: readonly number[] };

/** Die Felder einer Linie, oder null, wenn sie aus dem Gitter liefe. */
export function linie(p: Plan, start: number, [dx, dy]: Richtung, laenge: number): number[] | null {
  const [x, y] = [start % p.breite, Math.floor(start / p.breite)];
  const [ex, ey] = [x + dx * (laenge - 1), y + dy * (laenge - 1)];
  if (ex < 0 || ey < 0 || ex >= p.breite || ey >= p.hoehe) return null;
  return Array.from({ length: laenge }, (_, k) => (y + dy * k) * p.breite + x + dx * k);
}

/** Wie oft ein Wort im fertigen Gitter steht. Dieselben Felder vorwärts und rückwärts zählen einmal. */
export function vorkommen(p: Plan, buchstaben: readonly (string | null)[], wort: string): number {
  const gefunden = new Set<string>();
  for (let i = 0; i < buchstaben.length; i++) {
    if (buchstaben[i] !== wort[0]) continue;
    for (const r of RICHTUNGEN) {
      const f = linie(p, i, r, wort.length);
      if (f?.every((x, k) => buchstaben[x] === wort[k])) gefunden.add([...f].sort((a, b) => a - b).join());
    }
  }
  return gefunden.size;
}

const TABU = ['SEX', 'NAZI', 'HURE', 'FICK', 'ARSCH', 'KACK', 'NEGER', 'TITTE', 'PENIS', 'MORD', 'SAU', 'PISS', 'DUMM', 'DOOF'];

function versuch(level: number, thema: Thema, p: Plan, saat: number): Raetsel | null {
  const z = rng(saat);
  const n = p.breite * p.hoehe;
  const gitter: (string | null)[] = Array.from({ length: n }, () => null);
  const plaetze: Platz[] = [];
  const richtungen = RICHTUNGEN.slice(0, p.richtungen);
  const laengen = new Map(thema.loesungen.map((l) => [l.wort.length, l]));
  // Lange Wörter zuerst: Sie finden später keinen Platz mehr. Etwas Zufall, sonst kämen immer dieselben dran.
  const vorrat = z.mischen([...thema.woerter]).map((w) => ({ w, k: w.wort.length + z.zahl() * 4 })).sort((a, b) => b.k - a.k).map((x) => x.w);
  let frei = n;
  for (const w of vorrat) {
    if (laengen.has(frei) && frei <= 7) break;
    if (plaetze.some((q) => q.wort.includes(w.wort) || w.wort.includes(q.wort))) continue;
    let beste: number[] | null = null;
    let wert = -Infinity;
    for (let i = 0; i < n; i++)
      for (const r of richtungen) {
        const f = linie(p, i, r, w.wort.length);
        if (!f) continue;
        let gleich = 0;
        if (!f.every((x, k) => gitter[x] === null || (gitter[x] === w.wort[k] && ++gleich))) continue;
        // Ganz auf schon belegten Feldern läge das Wort in einem anderen.
        if (gleich === f.length || frei - (f.length - gleich) < 4) continue;
        // Eng an Rand und Nachbarn legen, dann bleiben wenige Löcher. Schräge bevorzugt: Sie sind selten passend.
        let eng = 0;
        for (const x of f) for (const [dx, dy] of RICHTUNGEN.slice(0, 2)) for (const s of [1, -1]) {
          const [a, b] = [(x % p.breite) + dx * s, Math.floor(x / p.breite) + dy * s];
          if (a < 0 || b < 0 || a >= p.breite || b >= p.hoehe || gitter[b * p.breite + a] !== null) eng++;
        }
        const v = eng / f.length + gleich * 0.4 + z.zahl() * 1.6 + (r[0] && r[1] ? 0.7 : 0) + (r[0] < 0 || r[1] < 0 ? 0.3 : 0);
        if (v > wert) [wert, beste] = [v, f];
      }
    if (!beste) continue;
    for (const [k, x] of beste.entries()) {
      if (gitter[x] === null) frei--;
      gitter[x] = w.wort[k]!;
    }
    plaetze.push({ ...w, felder: beste });
  }
  const loesung = laengen.get(frei);
  if (!loesung) return null;
  // Lauter waagerechte Wörter liest man einfach ab. Sind schräge oder verkehrte erlaubt, müssen auch welche da sein.
  const schritte = new Set(plaetze.map((q) => q.felder[1]! - q.felder[0]!));
  const schraeg = [...schritte].some((s) => Math.abs(s) !== 1 && Math.abs(s) !== p.breite);
  if (schritte.size < Math.min(3, p.richtungen) || (p.richtungen > 2 && !schraeg) || (p.richtungen > 4 && ![...schritte].some((s) => s === -1 || s === -p.breite))) return null;
  const rest = gitter.flatMap((b, i) => (b === null ? [i] : []));
  rest.forEach((x, k) => (gitter[x] = loesung.wort[k]!));
  // Zufällig entstandene Wörter, die in keinem Kinderspiel stehen sollen.
  if (TABU.some((w) => vorkommen(p, gitter, w) > 0)) return null;
  // Steht ein Wort zufällig zweimal da, könnte man das falsche finden, und die Lösung ginge nicht mehr auf.
  if (plaetze.some((q) => vorkommen(p, gitter, q.wort) !== 1)) return null;
  return { level, thema, plan: p, buchstaben: gitter as string[], plaetze: z.mischen(plaetze), loesung, rest };
}

export function raetselFuer(level: number): Raetsel {
  const p = planFuer(level);
  // Reihum durch alle Themen, in jedem Durchgang in anderer Reihenfolge.
  const durchgang = Math.floor((Math.max(1, level) - 1) / THEMEN.length);
  const folge = durchgang === 0 ? THEMEN : rng(saatAus('seek-themen', durchgang)).mischen([...THEMEN]);
  const thema = folge[(Math.max(1, level) - 1) % THEMEN.length]!;
  for (let v = 0; v < 5000; v++) {
    const r = versuch(level, thema, p, saatAus('seek', level, v));
    if (r) return r;
  }
  throw new Error(`Kein Gitter für Level ${level}`);
}

/** `K_A__E`: Anfang und etwa die Hälfte der Buchstaben bleiben stehen. */
export function mitLuecken(wort: string): string {
  return [...wort].map((b, i) => (i % 2 === 0 && !(i > 2 && i === wort.length - 1) ? b : '_')).join('');
}

export type Zustand = {
  raetsel: Raetsel;
  /** Nummern der gefundenen Wörter in `plaetze`, in der Reihenfolge des Findens. */
  gefunden: readonly number[];
  tipps: number;
  /** Zu welchem Wort gerade ein Tipp steht. Stufe 1: der Anfang, 2: das ganze Wort. */
  tipp: { nr: number; stufe: 1 | 2 } | null;
  sekunden: number;
};
export const neuerZustand = (level: number, raetsel = raetselFuer(level)): Zustand => ({ raetsel, gefunden: [], tipps: 0, tipp: null, sekunden: 0 });
export const fertig = (z: Zustand) => z.gefunden.length === z.raetsel.plaetze.length;

/** Von einem Feld Richtung Finger: rastet auf die nächste der acht Richtungen ein. `dx`, `dy` in Feldern. */
export function auswahl(p: Plan, start: number, dx: number, dy: number): number[] {
  const weg = Math.max(Math.abs(dx), Math.abs(dy));
  if (weg < 0.5) return [start];
  const w = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  const r: Richtung = [Math.round(Math.cos((w * Math.PI) / 4)), Math.round(Math.sin((w * Math.PI) / 4))];
  // Am Rand endet die Auswahl, statt zu verschwinden: Der Finger rutscht dort oft hinaus.
  for (let l = Math.round(weg) + 1; l > 1; l--) {
    const f = linie(p, start, r, l);
    if (f) return f;
  }
  return [start];
}

/** Die gerade Strecke zwischen zwei angetippten Feldern, oder null, wenn sie auf keiner Linie liegen. */
export function strecke(p: Plan, a: number, b: number): number[] | null {
  const dx = (b % p.breite) - (a % p.breite);
  const dy = Math.floor(b / p.breite) - Math.floor(a / p.breite);
  return a !== b && (!dx || !dy || Math.abs(dx) === Math.abs(dy)) ? auswahl(p, a, dx, dy) : null;
}

/** Welches noch gesuchte Wort auf genau diesen Feldern liegt, in beiden Leserichtungen. Sonst −1. */
export function treffer(z: Zustand, felder: readonly number[]): number {
  const [a, b] = [felder[0], felder[felder.length - 1]];
  return z.raetsel.plaetze.findIndex((q, i) => {
    const [c, d] = [q.felder[0], q.felder[q.felder.length - 1]];
    return !z.gefunden.includes(i) && q.felder.length === felder.length && ((a === c && b === d) || (a === d && b === c));
  });
}
export function finden(z: Zustand, felder: readonly number[]): Zustand {
  const nr = treffer(z, felder);
  return nr < 0 ? z : { ...z, gefunden: [...z.gefunden, nr], tipp: z.tipp?.nr === nr ? null : z.tipp };
}

/** `nr`: für welches Wort. Der erste Tipp zeigt den Anfang, ein zweiter fürs selbe Wort alles. */
export function tippGeben(z: Zustand, nr: number): Zustand {
  if (nr < 0 || nr >= z.raetsel.plaetze.length || z.gefunden.includes(nr)) return z;
  if (z.tipp?.nr === nr && z.tipp.stufe === 2) return z;
  return { ...z, tipps: z.tipps + 1, tipp: { nr, stufe: z.tipp?.nr === nr ? 2 : 1 } };
}

/** Zeit gibt nur Bonus, nie Abzug: Es soll ein ruhiges Spiel bleiben. */
export function zeitbonus(z: Zustand): number {
  const ganze = z.raetsel.plaetze.length * 20;
  return Math.round(120 * Math.max(0, 1 - z.sekunden / ganze));
}
export function punkte(z: Zustand): number {
  const p = z.gefunden.reduce((s, i) => s + z.raetsel.plaetze[i]!.wort.length * 5, 0);
  if (!fertig(z)) return p;
  const art = z.raetsel.plan.art;
  return p + 100 + 10 * Math.min(30, z.raetsel.level) + (art === 'fragen' ? 60 : art === 'luecken' ? 30 : 0) + zeitbonus(z) + Math.max(0, 80 - 20 * z.tipps);
}
