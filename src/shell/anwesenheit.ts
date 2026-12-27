import { useEffect, useState } from 'react';
import { kontoBeobachten, kontoJetzt, onlineMelden } from './konto';
import { dazugekommen, ortSauber, type Anwesend, type Ort } from './online';

/**
 * Meldet alle dreißig Sekunden, wo man gerade ist, und erfährt dabei, wer noch da ist. Ohne Konto, ohne Netz und im Hintergrund passiert nichts,
 * und kein Spiel wartet je darauf. Wer die App weglegt, verschwindet sofort aus der Anzeige.
 */
const TAKT = 30000;
export type Lage = { da: readonly Anwesend[]; /** Wer eben dazugekommen ist, für die kurze Meldung. */ neu: Anwesend | null };
let lage: Lage = { da: [], neu: null };
let vorher: readonly Anwesend[] | null = null;
let ort: Ort = { wo: 'menue', was: '', level: 0, stufe: 1 };
let uhr = 0; let neuUhr = 0; let laeuft = false; let gestartet = false; let bald = 0;
const horcher = new Set<(l: Lage) => void>();
const setzen = (l: Lage) => { lage = l; for (const h of horcher) h(l); };

async function melden(): Promise<void> {
  if (laeuft || document.hidden || !kontoJetzt()) return;
  laeuft = true;
  try {
    const da = await onlineMelden(ort);
    const neu = dazugekommen(vorher, da)[0] ?? null; vorher = da;
    if (document.hidden) { void onlineMelden(null).catch(() => {}); return; }
    setzen({ da, neu: neu ?? lage.neu });
    if (neu) { window.clearTimeout(neuUhr); neuUhr = window.setTimeout(() => setzen({ ...lage, neu: null }), 6000); }
  } catch { /* kein Netz: Dann weiß man eben nicht, wer da ist. */ if (lage.da.length) setzen({ da: [], neu: null }); } finally { laeuft = false; }
}
/** Wo man gerade ist. Darf in jedem Bild gerufen werden, gemeldet wird nur, wenn sich etwas ändert, und auch dann gesammelt. */
export function woIchBin(o: Ort): void {
  const n = ortSauber(o);
  if (n.wo === ort.wo && n.was === ort.was && n.level === ort.level && n.stufe === ort.stufe) return;
  ort = n; if (gestartet && !bald) bald = window.setTimeout(() => { bald = 0; void melden(); }, 2500);
}
export function anwesenheitStarten(): void {
  if (gestartet) return; gestartet = true;
  uhr = window.setInterval(() => void melden(), TAKT); void uhr;
  window.setTimeout(() => void melden(), 1500);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (kontoJetzt()) void onlineMelden(null).catch(() => {}); } else void melden(); });
  kontoBeobachten((k) => { if (k) void melden(); else { vorher = null; setzen({ da: [], neu: null }); } });
}
export function useAnwesend(): Lage {
  const [l, setL] = useState(lage);
  useEffect(() => { setL(lage); horcher.add(setL); return () => { horcher.delete(setL); }; }, []);
  return l;
}
