import { rng } from '../core/rng';
import type { Passiert } from './auftrag';

/**
 * Heute in Weimar — rein. Drei kleine Aufgaben je Tag, gewürfelt aus dem Datum: eine zu Fuß, eine auf dem Rad, eine für beides.
 * Kein Zwang und keine Strafe. Wer sie verpasst, bekommt morgen drei neue.
 */
export type Zaehler = 'tricks' | 'ueber' | 'kante' | 'rolle' | 'praezise' | 'grosse' | 'halten' | 'wand' | 'taler' | 'feder' | 'essen' | 'kuer' | 'wheelie' | 'punkt' | 'stoppie' | 'pogo' | 'hinauf' | 'meter' | 'ringe' | 'radtricks' | 'takt';
export type Aufgabe = { was: Zaehler; text: string; anzahl: number };
const FUSS: readonly Aufgabe[] = [
  { was: 'ueber', text: 'Überwinde 15 Hindernisse mit ÜBER', anzahl: 15 }, { was: 'kante', text: 'Zieh dich 5-mal an einer Dachkante hoch', anzahl: 5 }, { was: 'rolle', text: 'Roll dich 5-mal sauber ab', anzahl: 5 }, { was: 'praezise', text: 'Lande 4-mal punktgenau auf etwas Schmalem', anzahl: 4 },
  { was: 'tricks', text: 'Dreh 12 Tricks zu Fuß', anzahl: 12 }, { was: 'wand', text: 'Klettere 60 Meter hoch', anzahl: 60 }, { was: 'feder', text: 'Spring 5-mal auf ein Marktdach oder einen Schirm', anzahl: 5 },
  { was: 'halten', text: 'Halte 3-mal den Adler', anzahl: 3 }, { was: 'grosse', text: 'Dreh 4 große Tricks', anzahl: 4 }, { was: 'takt', text: 'Spring 6-mal im Takt ab', anzahl: 6 },
];
const RAD: readonly Aufgabe[] = [
  { was: 'radtricks', text: 'Dreh 8 Tricks auf dem Rad', anzahl: 8 }, { was: 'wheelie', text: 'Fahr 12 Sekunden Wheelie', anzahl: 12 }, { was: 'punkt', text: 'Schaff 10 Punktlandungen', anzahl: 10 },
  { was: 'stoppie', text: 'Mach 4 Stoppies', anzahl: 4 }, { was: 'pogo', text: 'Hüpf 20-mal auf dem Hinterrad', anzahl: 20 }, { was: 'hinauf', text: 'Spring 8-mal auf etwas hinauf', anzahl: 8 },
];
const BEIDES: readonly Aufgabe[] = [
  { was: 'taler', text: 'Sammle 20 Taler', anzahl: 20 }, { was: 'kuer', text: 'Schaff eine Kür mit 2.000 Punkten', anzahl: 2000 }, { was: 'essen', text: 'Gönn dir eine Bratwurst oder ein Eis', anzahl: 1 },
  { was: 'meter', text: 'Leg 1.500 Meter zurück', anzahl: 1500 }, { was: 'ringe', text: 'Nimm 15 Ringe oder Tore', anzahl: 15 },
];
export const HEUTE_TALER = 15;
/** Dazu, wenn alle drei geschafft sind. */
export const HEUTE_ALLE = 25;
export const aufgabenFuer = (tag: string): Aufgabe[] => { const w = rng(`leap-${tag}`); return [w.waehlen(FUSS), w.waehlen(RAD), w.waehlen(BEIDES)]; };
export type Heute = { tag: string; zahlen: [number, number, number] };
export const HEUTE_LEER: Heute = { tag: '', zahlen: [0, 0, 0] };
export const heuteFuer = (h: Heute, tag: string): Heute => (h.tag === tag ? h : { tag, zahlen: [0, 0, 0] });

/** Was dieses Bild für eine Aufgabe zählt. */
export function zaehlt(was: Zaehler, p: Passiert, rad: boolean, takte: number, ring: boolean): number {
  switch (was) {
    case 'ueber': case 'kante': case 'rolle': case 'praezise': return rad ? 0 : p[was] ?? 0;
    case 'tricks': return rad ? 0 : p.trick ?? 0;
    case 'radtricks': return rad ? p.trick ?? 0 : 0;
    case 'grosse': return rad ? 0 : p.gross2 ?? 0;
    case 'halten': return rad ? 0 : p.halten ?? 0;
    case 'wand': return p.wand ?? 0;
    case 'taler': return p.taler ?? 0;
    case 'feder': return rad ? 0 : p.feder ?? 0;
    case 'essen': return (p.wurst ?? 0) + (p.eis ?? 0);
    case 'wheelie': case 'punkt': case 'stoppie': case 'pogo': case 'hinauf': return p[was] ?? 0;
    case 'meter': return (rad ? p.radeln : p.laufen) ?? 0;
    case 'takt': return rad ? 0 : takte;
    case 'ringe': return ring ? 1 : 0;
    case 'kuer': return p.kuer ?? 0;
  }
}
/** Ein Bild. Gibt den neuen Stand zurück und welche Aufgaben eben fertig wurden. */
export function heuteTakt(alt: Heute, p: Passiert, rad: boolean, takte: number, ring: boolean): { h: Heute; fertig: number[] } {
  const a = aufgabenFuer(alt.tag);
  const fertig: number[] = [];
  let anders = false;
  const zahlen = alt.zahlen.map((n, i) => {
    const q = a[i]!;
    if (n >= q.anzahl) return n;
    const z = zaehlt(q.was, p, rad, takte, ring);
    if (!z) return n;
    // Bei der Kür zählt die beste, nicht die Summe.
    const neu = Math.min(q.anzahl, q.was === 'kuer' ? Math.max(n, z) : n + z);
    if (neu !== n) anders = true;
    if (neu >= q.anzahl) fertig.push(i);
    return neu;
  }) as [number, number, number];
  return { h: anders ? { ...alt, zahlen } : alt, fertig };
}
