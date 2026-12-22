/**
 * Ein Spieler zum Messen, kein Teil des Spiels.
 *
 * Er probiert für jeden Stein alle Lagen und Spalten und nimmt die beste nach
 * vier einfachen Merkmalen. `fehler` ist der Anteil der Steine, die er
 * irgendwohin legt — ein fehlerfreier Spieler verliert nie und sagt deshalb
 * nichts über die Schwierigkeit.
 */
import { schritt } from '../../core/rng';
import { BREITE, HOEHE, aktionAnwenden, bewegen, geisterStein, raeumerEinsetzen, rotieren, steinEinbetten, volleZeilen, zeilenEntfernen } from './logik';
import type { Feld, Stein, Zustand } from './logik';

function hoehen(feld: Feld): number[] {
  return Array.from({ length: BREITE }, (_, x) => {
    for (let y = 0; y < HOEHE; y++) if (feld[y]![x] !== null) return HOEHE - y;
    return 0;
  });
}

function bewerten(feld: Feld, zeilen: number, ziel: 'sicher' | 'vierfach'): number {
  const h = hoehen(feld);
  let loecher = 0;
  for (let x = 0; x < BREITE; x++) for (let y = HOEHE - h[x]! + 1; y < HOEHE; y++) if (feld[y]![x] === null) loecher++;
  // Wer auf Vierfache baut, hält die rechte Spalte frei, solange der Stapel niedrig ist.
  const baut = ziel === 'vierfach' && Math.max(...h) < 11;
  const bis = baut ? BREITE - 1 : BREITE;
  let stufen = 0;
  for (let x = 1; x < bis; x++) stufen += Math.abs(h[x]! - h[x - 1]!);
  const summe = h.reduce((a, b) => a + b, 0);
  const wert = -0.51 * summe - 0.9 * loecher - 0.18 * stufen + 0.76 * zeilen;
  if (!baut) return wert;
  return wert + (zeilen === 4 ? 12 : -8 * zeilen) - 1.2 * h[BREITE - 1]!;
}

function plaetze(z: Zustand): Stein[] {
  const liste: Stein[] = [];
  let stein: Stein | null = z.aktuell;
  for (let lage = 0; lage < 4 && stein; lage++) {
    let links = stein;
    for (let n = bewegen(z.feld, links, -1, 0); n; n = bewegen(z.feld, links, -1, 0)) links = n;
    for (let s: Stein | null = links; s; s = bewegen(z.feld, s, 1, 0)) liste.push(geisterStein(z.feld, s));
    stein = rotieren(z.feld, stein, 1);
  }
  return liste;
}

export function botZug(z: Zustand, saat: number, o: { fehler: number; ziel: 'sicher' | 'vierfach'; raeumerAb: number }): { z: Zustand; saat: number } {
  if (z.raeumer > 0 && Math.max(...hoehen(z.feld)) >= o.raeumerAb) z = raeumerEinsetzen(z);
  const liste = plaetze(z);
  const a = schritt(saat);
  const b = schritt(a.saat);
  let wahl = liste[Math.floor(b.wert * liste.length)]!;
  if (a.wert >= o.fehler) {
    let best = -Infinity;
    for (const s of liste) {
      const mit = steinEinbetten(z.feld, s, 0);
      const voll = volleZeilen(mit);
      const wert = bewerten(zeilenEntfernen(mit, voll), voll.length, o.ziel);
      if (wert > best) [best, wahl] = [wert, s];
    }
  }
  return { z: aktionAnwenden({ ...z, aktuell: wahl, zuletztGedreht: false }, 'hartFallen'), saat: b.saat };
}
