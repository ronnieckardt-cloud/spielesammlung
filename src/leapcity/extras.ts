import { duellauftrag, lavaauftrag, parcoursauftrag, probenauftrag, zurufauftrag, type Auftrag } from './auftrag';
import { FAELLE } from './faelle';
import { HAUSMISSIONEN, vorDerTuer } from './hausmission';
import { MINISPIELE } from './minispiele';
import type { Ort } from './orte';
import { PARCOURS } from './parkour';
import { LAVA, PROBEN, RADPROBEN, RIVALEN, ZURUFE } from './proben';
import type { Stand } from './stand';
import { WASSERMISSIONEN } from './wassermission';

/** Alles, was auf dem Stadtplan neben Kür, Rennen und Sprungprobe noch wartet — rein, eine Liste für Angebot, Lichtsäule, Karte und Buch. */
export type ExtraArt = 'parcours' | 'probe' | 'lava' | 'duell' | 'zuruf' | 'fall' | 'haus' | 'wasser' | 'mini';
export type Extra = { id: string; art: ExtraArt; name: string; titel: string; /** Wo es auf dem Stadtplan steht. */ ort: Ort; /** Beginnt drinnen, hinter der Haustür. */ drin?: Ort; rad: boolean; auftrag: () => Auftrag; text: string; /** 0 = noch nie geschafft. Proben und Duelle kennen nur 3. */ sterne: (s: Stand) => number };
export const EXTRAS: readonly Extra[] = [
  ...MINISPIELE.map((q): Extra => ({ id: q.id, art: 'mini', name: q.name, titel: q.name, ort: q.ort, ...(q.drin ? { drin: q.drin } : {}), rad: false, auftrag: () => q.auftrag, text: q.text, sterne: (s) => s.wasser[q.id] ?? 0 })),
  ...WASSERMISSIONEN.map((q): Extra => ({ id: q.id, art: 'wasser', name: q.name, titel: q.name, ort: q.ort, rad: false, auftrag: () => q.auftrag, text: q.text, sterne: (s) => s.wasser[q.id] ?? 0 })),
  ...HAUSMISSIONEN.map((q): Extra => ({ id: q.id, art: 'haus', name: q.name, titel: q.name, ort: vorDerTuer(q.raum), drin: q.ort, rad: false, auftrag: () => q.auftrag, text: q.text, sterne: (s) => (s.haeuser.includes(q.id) ? 3 : 0) })),
  ...FAELLE.map((q): Extra => ({ id: q.id, art: 'fall', name: q.name, titel: `Fall: ${q.name}`, ort: q.auftrag.start, rad: false, auftrag: () => q.auftrag, text: q.text, sterne: (s) => (s.faelle.includes(q.id) ? 3 : 0) })),
  ...PARCOURS.map((q): Extra => ({ id: q.id, art: 'parcours', name: q.name, titel: `Parcours: ${q.name}`, ort: q.start, rad: false, auftrag: () => parcoursauftrag(q), text: `${q.bau.teile.length} Hindernisse, hin und zurück, ${['', 'leicht', 'mittel', 'schwer'][q.schwer]}. Gold ab ${q.gold} s`, sterne: (s) => s.parcours[q.id] ?? 0 })),
  ...PROBEN.map((q): Extra => ({ id: q.id, art: 'probe', name: q.name, titel: `Trickprobe: ${q.name}`, ort: q.ort, rad: false, auftrag: () => probenauftrag(q), text: q.text, sterne: (s) => (s.proben.includes(q.id) ? 3 : 0) })),
  ...LAVA.map((q): Extra => ({ id: q.id, art: 'lava', name: q.name, titel: `Lava: ${q.name}`, ort: q.daecher[0]!, rad: false, auftrag: () => lavaauftrag(q), text: `${q.daecher.length} Dächer, ${['', 'leicht', 'mittel', 'schwer'][q.schwer]}. Der Boden ist tabu`, sterne: (s) => s.lava[q.id] ?? 0 })),
  ...RIVALEN.map((q, i): Extra => ({ id: q.id, art: 'duell', name: q.wer, titel: `F-L-O-H gegen ${q.wer}`, ort: q.ort, rad: false, auftrag: () => duellauftrag(q), text: `Nachmachen oder Buchstabe kassieren · Stärke ${i + 1} von ${RIVALEN.length}`, sterne: (s) => (s.duelle.includes(q.id) ? 3 : 0) })),
  ...RADPROBEN.map((q): Extra => ({ id: q.id, art: 'probe', name: q.name, titel: `Trickprobe: ${q.name}`, ort: q.ort, rad: true, auftrag: () => probenauftrag(q), text: q.text, sterne: (s) => (s.rad.proben.includes(q.id) ? 3 : 0) })),
  ...ZURUFE.map((q): Extra => ({ id: q.id, art: 'zuruf', name: q.name, titel: q.name, ort: q.ort, rad: true, auftrag: () => zurufauftrag(q), text: 'Sie ruft einen Trick, du machst ihn. Drei Patzer, dann ist Schluss', sterne: (s) => s.rad.zurufe[q.id] ?? 0 })),
];
export const extra = (id: string) => EXTRAS.find((q) => q.id === id);
