import { rng } from '../core/rng';
import type { Ort } from './orte';
import type { PersonId } from './personen';
import { TRICKS, type TrickArt } from './tricks';

/**
 * F-L-O-H — rein. Ein Duell, wie es Skater seit Jahrzehnten spielen: Einer macht einen Sprung vor, der andere macht ihn nach. Wer es nicht
 * schafft, bekommt einen Buchstaben, und wer das ganze Wort voll hat, verliert.
 *
 * Die Entscheidung steckt im eigenen Zug: Ein schwerer Sprung bringt den Gegner ins Straucheln, aber man muss ihn selbst erst stehen.
 * Jede Folge darf man nur einmal ansagen, sonst gewänne immer derselbe Trick.
 */
export const WORT = 'FLOH';
export type Rivale = { id: string; wer: PersonId; ort: Ort; /** Wahrscheinlichkeit für einen Salto; Schwereres schafft er seltener. */ sicher: number; /** So viele Tricks sagt er höchstens in einem Sprung an. */ mut: 1 | 2 | 3; gruss: string; sieg: string; verloren: string };
export type Phase = 'bereit' | 'zeigt' | 'nach' | 'vor' | 'antwort' | 'ende';
export type Duell = { runde: number; phase: Phase; t: number; flo: number; er: number; folge: TrickArt[]; gut: boolean; benutzt: string[]; /** Was Flo in diesem Sprung schon fertig hat. */ jetzt: string[]; flog: boolean; versuche: number };
export const DUELL_NEU: Duell = { runde: 0, phase: 'bereit', t: 0, flo: 0, er: 0, folge: [], gut: true, benutzt: [], jetzt: [], flog: false, versuche: 0 };
export type DuellEreignis = { was: 'zeigt' | 'nach' | 'geschafft' | 'vor' | 'nochmal' | 'schonmal' | 'antwort'; folge?: TrickArt[]; gut?: boolean } | { was: 'buchstabe'; wer: 'Flo' | 'er'; wort: string } | { was: 'ende'; gewonnen: boolean };
/** Bis er springt, wie lange er springt, und wie lange Flo Zeit hat. */
export const [ANLAUF, FLUG, FRIST] = [0.5, 1.35, 18];
const VERSUCHE = 2;
export const schwere = (f: readonly TrickArt[]) => f.reduce((n, a) => n + TRICKS[a].punkte / 100, 0);
export const chance = (r: Pick<Rivale, 'sicher'>, f: readonly TrickArt[]) => r.sicher ** schwere(f);
const schluessel = (f: readonly string[]) => [...f].sort().join('+');
const EINFACH: readonly TrickArt[] = ['griff', 'schraube', 'salto', 'rueck', 'cork'];
const SCHWER: readonly TrickArt[] = ['voll', 'strecke', 'doppel', 'cork', 'rueck'];

/** Was er in dieser Runde vormacht: erst leicht, später mehr. */
export function ansage(r: Rivale, runde: number): TrickArt[] {
  const w = rng(`${r.id}-${runde}`);
  const n = Math.min(r.mut, 1 + Math.floor((runde + w.zahl()) / 2));
  const topf = [...(r.mut > 1 && runde > 0 ? [...EINFACH, ...SCHWER] : EINFACH)];
  const aus: TrickArt[] = [];
  while (aus.length < n) { const a = w.waehlen(topf); if (!aus.includes(a)) aus.push(a); }
  // Mehr als anderthalb Sekunden Drehung passen in keinen Sprung aus dem Stand.
  while (aus.reduce((s, a) => s + TRICKS[a].dauer, 0) > 1.45) aus.pop();
  return aus;
}
/** Ein Bild. `fertig` sind die Tricks, die Flo eben zu Ende gedreht hat. */
export function duellTakt(alt: Duell, r: Rivale, e: { boden: boolean; fertig: readonly string[]; sturz: boolean }, dt: number, langsam = 1): { d: Duell; ereignisse: DuellEreignis[] } {
  const d: Duell = { ...alt, t: alt.t + dt, jetzt: alt.jetzt };
  const aus: DuellEreignis[] = [];
  const geh = (p: Phase) => { d.phase = p; d.t = 0; d.jetzt = []; d.flog = false; };
  const buchstabe = (wer: 'Flo' | 'er') => {
    const n = wer === 'Flo' ? ++d.flo : ++d.er;
    aus.push({ was: 'buchstabe', wer, wort: WORT.slice(0, n) });
    if (n >= WORT.length) { geh('ende'); aus.push({ was: 'ende', gewonnen: wer === 'er' }); return true; }
    return false;
  };
  const vormachen = () => { d.runde += 1; d.folge = ansage(r, d.runde - 1); d.gut = rng(`${r.id}-kann-${d.runde}`).zahl() < chance(r, d.folge); geh('zeigt'); aus.push({ was: 'zeigt', folge: d.folge, gut: d.gut }); };
  const selbst = () => { geh('vor'); aus.push({ was: 'vor' }); };
  switch (d.phase) {
    case 'bereit': if (d.t > 1.4) vormachen(); break;
    case 'zeigt':
      if (d.t < ANLAUF + FLUG + 0.7) break;
      if (d.gut) { geh('nach'); d.versuche = VERSUCHE; aus.push({ was: 'nach', folge: d.folge }); } else selbst();
      break;
    case 'nach': case 'vor': {
      if (!e.boden) d.flog = true;
      if (e.fertig.length) d.jetzt = [...d.jetzt, ...e.fertig.map((q) => q.replace(/^w-/, ''))];
      const zuEnde = (e.boden && d.flog && d.jetzt.length > 0) || e.sturz;
      const spaet = d.t > FRIST * langsam && e.boden;
      if (e.boden && !zuEnde) { d.flog = false; d.jetzt = []; }
      if (!zuEnde && !spaet) break;
      if (d.phase === 'nach') {
        if (!e.sturz && zuEnde && d.folge.every((a) => d.jetzt.includes(a))) { aus.push({ was: 'geschafft' }); selbst(); break; }
        d.versuche -= 1;
        if (d.versuche > 0 && !spaet) { aus.push({ was: 'nochmal', folge: d.folge }); d.jetzt = []; d.flog = false; d.t = Math.min(d.t, FRIST * langsam * 0.5); break; }
        if (!buchstabe('Flo')) selbst();
      } else {
        if (e.sturz || spaet) { vormachen(); break; }
        const f = [...new Set(d.jetzt)].filter((a): a is TrickArt => a in TRICKS).slice(0, 4);
        if (d.benutzt.includes(schluessel(f))) { aus.push({ was: 'schonmal' }); d.jetzt = []; d.flog = false; break; }
        // Nur die letzten sechs sind verbraucht: So geht niemandem der Vorrat aus, und das Duell findet ein Ende.
        d.benutzt = [...d.benutzt, schluessel(f)].slice(-6); d.folge = f; d.gut = rng(`${r.id}-nach-${d.runde}-${schluessel(f)}`).zahl() < chance(r, f);
        geh('antwort'); aus.push({ was: 'antwort', folge: f, gut: d.gut });
      }
      break;
    }
    case 'antwort':
      if (d.t < ANLAUF + FLUG + 0.7) break;
      if (d.gut || !buchstabe('er')) vormachen();
      break;
    default:
  }
  return { d, ereignisse: aus };
}
/** Wie der Gegner gerade aussieht: Höhe über dem Boden, Drehung und Haltung. */
export function rivaleBild(d: Duell): { hoch: number; dreh: number; achse: 'x' | 'y' | 'schraeg'; ablauf: 'steht' | 'hocke' | 'fliegt' | 'sitzt' | 'schaut' | 'jubelt' } {
  const ruhig = { hoch: 0, dreh: 0, achse: 'x' as const };
  if (d.phase === 'ende') return { ...ruhig, ablauf: d.er >= WORT.length ? 'schaut' : 'jubelt' };
  if (d.phase !== 'zeigt' && d.phase !== 'antwort') return { ...ruhig, ablauf: d.phase === 'nach' ? 'schaut' : 'steht' };
  const u = (d.t - ANLAUF) / FLUG;
  if (u <= 0) return { ...ruhig, ablauf: 'steht' };
  if (u >= 1) return { ...ruhig, ablauf: d.gut ? 'jubelt' : 'sitzt' };
  const lang = d.folge.reduce((n, a) => n + TRICKS[a].dauer, 0) || 1;
  let rest = u * lang;
  let i = 0;
  while (i < d.folge.length - 1 && rest > TRICKS[d.folge[i]!].dauer) { rest -= TRICKS[d.folge[i]!].dauer; i++; }
  const a = d.folge[i] ?? 'salto';
  const p = Math.min(1, rest / TRICKS[a].dauer);
  // Geht es schief, dreht er zu langsam und kommt nicht mehr herum.
  const w = (p * p * (3 - 2 * p)) * Math.PI * 2 * (d.gut ? 1 : 0.8) * (a === 'doppel' || a === 'voll' ? 2 : 1) * (a === 'rueck' || a === 'strecke' ? -1 : 1);
  const hoch = 3.1 * 4 * u * (1 - u);
  if (a === 'halten' || a === 'griff') return { hoch, dreh: a === 'halten' ? Math.sin(p * Math.PI) : 0, achse: 'x', ablauf: a === 'halten' ? 'fliegt' : 'hocke' };
  return { hoch, dreh: w, achse: a === 'schraube' || a === 'voll' ? 'y' : a === 'cork' ? 'schraeg' : 'x', ablauf: a === 'schraube' || a === 'voll' || a === 'strecke' ? 'steht' : 'hocke' };
}
