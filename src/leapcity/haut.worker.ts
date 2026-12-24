import { haendeLesen, koepfeLesen } from './koepfe';
import type { Leib } from './anatomie';
import { felder, rohNetz, type Teil } from './haut';

/** Rechnet Körper nebenher: Das feine Netz einer Person dauert eine Viertelsekunde, das darf kein Bild kosten. */
export type Auftrag = { /** Einmal zu Beginn: die Kopfdaten. */ koepfe?: ArrayBuffer; haende?: ArrayBuffer[]; id: number; leib: Leib; o: Parameters<typeof felder>[1]; teile: [Teil, number][] };
self.onmessage = (e: MessageEvent<Auftrag>) => {
  if (e.data.koepfe) { koepfeLesen(e.data.koepfe); haendeLesen(e.data.haende ?? []); return; }
  const { id, leib, o, teile } = e.data;
  const f = felder(leib, o);
  const netze = teile.map(([t, h]) => ({ teil: t, ...rohNetz(leib, f, t, h) }));
  const puffer = netze.flatMap((n) => [n.ort.buffer, n.normale.buffer, n.si.buffer, n.sw.buffer, n.ao.buffer, n.index.buffer, ...(n.gesicht ? [n.gesicht.uv, ...n.gesicht.mimik, ...n.gesicht.mimikNormale].map((q) => q.buffer) : [])]) as ArrayBuffer[];
  (self as unknown as Worker).postMessage({ id, netze }, puffer);
};
