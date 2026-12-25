import type { Leib } from './anatomie';
import { felder, rohNetz, type Rohnetz, type Teil } from './haut';
import type { Auftrag } from './haut.worker';
import { haendeLesen, koepfeLesen } from './koepfe';
import { HAENDE } from './haende-daten';
import { KOEPFE } from './koepfe-daten';

/**
 * Körper werden in Nebenprozessen gerechnet, während die Stadt gebaut wird: Das spart beim Laden mehrere Sekunden und hält das
 * Bild flüssig, wenn später jemand die Hose wechselt. Gibt es keine Nebenprozesse, rechnet dieselbe Funktion eben hier.
 */
export type Stueck = { teil: Teil } & Rohnetz;
type Wunsch = { leib: Leib; o: Parameters<typeof felder>[1]; teile: [Teil, number][] };
/** Die Kopfdaten reisen als Text mit dem Programm und werden einmal ausgepackt. */
const auspacken = (t: string): ArrayBuffer => { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const [roh, haende] = [auspacken(KOEPFE), HAENDE.map(auspacken)];
koepfeLesen(roh); haendeLesen(haende);
const hier = (w: Wunsch): Stueck[] => { const f = felder(w.leib, w.o); return w.teile.map(([teil, h]) => ({ teil, ...rohNetz(w.leib, f, teil, h) })); };
type Platz = { w: Worker; frei: boolean };
let plaetze: Platz[] | null = null;
let nr = 0;
type Posten = { a: Auftrag; fertig: (n: Stueck[]) => void };
let schlange: Posten[] = [];
const laufend = new Map<number, Posten & { platz: Platz }>();

function oeffnen(): Platz[] {
  if (plaetze) return plaetze;
  plaetze = [];
  const n = Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 2) - 1));
  try {
    for (let i = 0; i < n; i++) {
      const platz: Platz = { w: new Worker(new URL('./haut.worker.ts', import.meta.url), { type: 'module' }), frei: true };
      platz.w.onmessage = (e: MessageEvent<{ id: number; netze: Stueck[] }>) => { const q = laufend.get(e.data.id); laufend.delete(e.data.id); platz.frei = true; q?.fertig(e.data.netze); weiter(); feierabend(); };
      // Fällt ein Nebenprozess aus, geht nichts verloren: Seine Arbeit wird hier zu Ende gebracht.
      platz.w.onerror = () => { plaetze = plaetze!.filter((p) => p !== platz); for (const [id, q] of laufend) if (q.platz === platz) { laufend.delete(id); q.fertig(hier(q.a)); } weiter(); };
      platz.w.postMessage({ koepfe: roh, haende });
      plaetze.push(platz);
    }
  } catch { plaetze = []; }
  return plaetze;
}
/** Ist länger nichts zu nähen, gehen die Nebenprozesse: Jeder hält sonst seinen eigenen Satz Kopfdaten im Speicher. */
let uhr = 0;
function feierabend() { clearTimeout(uhr); uhr = window.setTimeout(() => { if (!laufend.size && !schlange.length) { for (const p of plaetze ?? []) p.w.terminate(); plaetze = null; } }, 4000); }
function weiter() {
  const p = oeffnen();
  if (!p.length) { const alle = schlange; schlange = []; for (const q of alle) q.fertig(hier(q.a)); return; }
  for (const platz of p) { if (!platz.frei) continue; const q = schlange.shift(); if (!q) return; platz.frei = false; laufend.set(q.a.id, { ...q, platz }); platz.w.postMessage(q.a); }
}
export const naehen = (w: Wunsch): Promise<Stueck[]> => new Promise((fertig) => { schlange.push({ a: { id: ++nr, ...w }, fertig }); weiter(); });
export function schliessen() { schlange = []; laufend.clear(); for (const p of plaetze ?? []) p.w.terminate(); plaetze = null; }
