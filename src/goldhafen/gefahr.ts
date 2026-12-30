import { deckel, einlagern, geldWeg, kosten, type Abgeleitet, type Bau, type Welt } from './logik';
import { landungSuchen, ueberfallBeginnen, ueberfallTakt } from './feinde';
import { BAU, STEINZEIT, WAREN, gibtGeld, jeZeit, type Art, type Epoche, type Lager, type Ware } from './waren';

/**
 * Drei Schwierigkeiten und alles, was schiefgehen kann — rein. Jede Not kündigt sich an, dauert eine feste Zeit und lässt sich abkürzen. Nichts wird je zerstört:
 * Beschädigte Betriebe stehen still, bis man sie repariert, und nach einer Weile tun es die Leute selbst. So gibt es auch auf „Stürmisch“ keine Sackgasse.
 */
export type Schwere = 0 | 1 | 2;
export const STUFE: Record<Schwere, { name: string; sagt: string; /** Tempo der Betriebe. */ tempo: number; unterhalt: number; gold: number; /** Mit so vielen Münzen beginnt die Antike. */ muenzen: number; lager: Lager; /** Ruhe zwischen zwei Nöten in Sekunden, 0 = nie. */ ruhe: number; erste: number }> = {
  0: { name: 'Gemütlich', sagt: 'Viele Vorräte, schnelle Arbeit, und nie geht etwas schief.', tempo: 1.35, unterhalt: 0.85, gold: 2200, muenzen: 1800, lager: { holz: 50, werkzeug: 28, stein: 12, ziegel: 8, fisch: 25 }, ruhe: 0, erste: 0 },
  1: { name: 'Normal', sagt: 'Ab und zu ein Unwetter, ein Feuer oder Räuber. Wer vorsorgt, hat nichts zu fürchten.', tempo: 1, unterhalt: 1, gold: 1200, muenzen: 1100, lager: { holz: 36, werkzeug: 16, fisch: 12 }, ruhe: 420, erste: 780 },
  2: { name: 'Stürmisch', sagt: 'Wenig Vorräte, Missernten, Feuer und freche Räuberbanden. Bau Wachtürme!', tempo: 0.97, unterhalt: 1.03, gold: 1000, muenzen: 900, lager: { holz: 30, werkzeug: 14, fisch: 10 }, ruhe: 250, erste: 480 },
};

export type NotArt = 'ernte' | 'sturm' | 'feuer' | 'schnupfen' | 'strom' | 'raub';
export type Not = { art: NotArt; /** Angesagt, aber noch nicht da. */ kommt: number; rest: number; /** Kennungen brennender Gebäude und wie viele Eimer noch fehlen. */ brennt: Record<number, number> };
export const VORWARNUNG = 30;
const EIMER: Record<Schwere, number> = { 0: 3, 1: 3, 2: 4 };
/** Nach so vielen Sekunden ist jeder Schaden von selbst behoben. */
export const FLICKZEIT = 150;
type Text = { name: string; warnt: string; da: string; vorbei: string; tipp: string };
export const NOT: Record<NotArt, { dauer: number; ab: Epoche; text: Text; hilfe?: { knopf: string; gold?: number; braucht?: Lager; bringt?: Lager } }> = {
  ernte: { dauer: 150, ab: -2, text: { name: 'Missernte', warnt: 'Es will einfach nicht regnen. Die Felder werden schon gelb.', da: 'Auf den Feldern wächst fast nichts mehr. Bald wird das Brot knapp.', vorbei: 'Endlich Regen! Die Felder sind wieder grün.', tipp: 'Volle Lager helfen über schlechte Zeiten.' }, hilfe: { knopf: 'Korn vom Festland kaufen', gold: 220, bringt: { korn: 24, fisch: 12 } } },
  sturm: { dauer: 60, ab: -2, text: { name: 'Sturmflut', warnt: 'Dunkle Wolken ziehen auf. Die Schiffe suchen den Hafen.', da: 'Es stürmt! Schiffe und Fischer bleiben im Hafen, und manches Dach fliegt weg.', vorbei: 'Der Sturm ist vorbei. Jetzt wird aufgeräumt.', tipp: 'Ein paar Dächer hat es erwischt. Tippe sie an, um sie zu reparieren.' } },
  feuer: { dauer: 45, ab: -2, text: { name: 'Feuer', warnt: 'Es riecht nach Rauch. Haltet die Eimer bereit!', da: 'Es brennt! Tippe schnell auf das Feuer, jeder Tipp ist ein Eimer Wasser.', vorbei: 'Das Feuer ist aus. Allen geht es gut.', tipp: 'Wachtürme löschen Feuer in ihrer Nähe von selbst.' } },
  schnupfen: { dauer: 110, ab: -2, text: { name: 'Schnupfenwelle', warnt: 'Überall wird geniest. Da kommt etwas auf uns zu.', da: 'Die halbe Stadt liegt mit Schnupfen im Bett. Die Arbeit geht nur langsam voran.', vorbei: 'Alle sind wieder gesund.', tipp: 'Heiße Suppe macht schnell gesund.' }, hilfe: { knopf: 'Fischsuppe für alle', braucht: { fisch: 18 } } },
  strom: { dauer: 80, ab: 2, text: { name: 'Stromausfall', warnt: 'Die Lampen flackern so komisch.', da: 'Der Strom ist weg! Moderne Maschinen laufen nur noch langsam.', vorbei: 'Die Lichter gehen wieder an!', tipp: 'Mit Werkzeug ist die Leitung schnell geflickt.' }, hilfe: { knopf: 'Leitung flicken', braucht: { werkzeug: 8 } } },
  raub: { dauer: 600, ab: -2, text: { name: 'Räuber', warnt: 'Ein fremdes Schiff hält auf uns zu. Räuber!', da: 'Räuber an Land! Tippe sie an und spritz sie nass, oder lass das die Wachtürme machen.', vorbei: 'Die Räuber sind weg.', tipp: 'Wachtürme spritzen Räuber von selbst nass. Einer am Hafen und einer am Markt helfen schon viel.' } },
};
/** Wer im Zeitalter dran ist: 2200 kommt der Ausfall vom Sonnensturm. */
export const notText = (art: NotArt, e: Epoche): Text => (art === 'strom' && e === 4 ? { ...NOT.strom.text, name: 'Sonnensturm', warnt: 'Die Sonne ist heute sehr unruhig. Am Himmel tanzen Lichter.' } : art === 'raub' ? { ...NOT.raub.text, name: RAEUBER[e] } : NOT[art].text);
export const RAEUBER = jeZeit('Vorratsdiebe', 'Seeräuber', 'Seeräuber', 'Piraten', 'Schmuggler', 'Diebesbande', 'Weltraumpiraten');
/** Was die Hilfe in dieser Zeit kostet. Ohne Geld wird Korn gegen Felle getauscht. */
export const notHilfe = (w: Welt) => { const h = w.not && NOT[w.not.art].hilfe; return h && h.gold && !gibtGeld(w.epoche) ? { ...h, knopf: 'Korn gegen Felle tauschen', gold: 0, braucht: { fell: 6 } as Lager } : h; };

/** Reihum, damit nie zweimal dasselbe kommt. Räuber sind jedes zweite Mal dran. */
const FOLGE: readonly NotArt[] = ['raub', 'ernte', 'raub', 'feuer', 'raub', 'sturm', 'raub', 'schnupfen', 'raub', 'strom'];
export function naechsteNot(w: Welt): NotArt {
  for (let i = 0; i < FOLGE.length; i++) {
    const art = FOLGE[(w.notNr + i) % FOLGE.length]!;
    if (NOT[art].ab > w.epoche) continue;
    if (art === 'ernte' && !w.bauten.some((b) => FELDER.has(b.art))) continue;
    if (art === 'strom' && w.strom.will <= 0) continue;
    w.notNr += i + 1;
    return art;
  }
  return 'feuer';
}
const FELDER = new Set<Art>(['hof', 'plantage', 'kakaogarten', 'olivenhain']);
const brennbar = (b: Bau) => !!BAU[b.art].arbeit && !BAU[b.art].strom && !b.kaputt;

/** Wie sehr die Not diesen Betrieb bremst, 0 bis 1. */
export function notFaktor(w: Welt, b: Bau): number {
  if (b.kaputt) return 0;
  const q = w.not;
  if (!q || q.kommt > 0) return 1;
  if (q.brennt[b.id]) return 0;
  if (q.art === 'ernte') return FELDER.has(b.art) ? 0.25 : 1;
  if (q.art === 'sturm') return b.art === 'fischer' ? 0 : 1;
  if (q.art === 'schnupfen') return 0.55;
  return 1;
}
export const istDa = (w: Welt, art: NotArt) => w.not?.art === art && w.not.kommt <= 0;

export type NotMeldung = { art: 'warnt' | 'da' | 'vorbei'; not: NotArt; /** Was die Räuber mitgenommen haben. */ beute?: Lager };
/** Eine Uhr für alles, was schiefgeht: Zwei Nöte auf einmal gibt es nie. */
export function gefahrTakt(w: Welt, a: Abgeleitet, dt: number): NotMeldung | null {
  for (const b of w.bauten) if (b.kaputt) b.kaputt = Math.max(0, b.kaputt - dt);
  const s = STUFE[w.schwere];
  const q = w.not;
  if (!q) {
    if (!s.ruhe) return null;
    w.notZeit -= dt;
    // Solange noch kaum etwas steht, gibt es auch nichts zu holen.
    if (w.notZeit > 0 || w.bauten.length < 14) return null;
    const art = naechsteNot(w);
    if (art === 'raub' && !landungSuchen(w, a)) { w.notZeit = 30; return null; }
    w.not = { art, kommt: VORWARNUNG, rest: NOT[art].dauer, brennt: {} };
    // Ihr Boot sieht man schon kommen.
    if (art === 'raub') ueberfallBeginnen(w, a);
    return { art: 'warnt', not: art };
  }
  if (q.kommt > 0) {
    q.kommt -= dt;
    if (q.kommt > 0) return null;
    if (q.art === 'feuer') { const l = w.bauten.filter(brennbar); for (let i = 0; i < 1 + (w.schwere === 2 ? 1 : 0) && l.length; i++) { const b = l.splice((w.notNr * 7 + i * 5) % l.length, 1)[0]!; q.brennt[b.id] = EIMER[w.schwere]; } }
    return { art: 'da', not: q.art };
  }
  q.rest -= dt;
  let beute: Lager | undefined;
  if (q.art === 'feuer') {
    // Ein Wachturm in der Nähe löscht mit.
    for (const id of Object.keys(q.brennt).map(Number)) { const b = a.finde.get(id); if (!b) { delete q.brennt[id]; continue; } if (w.bauten.some((t) => t.art === 'wachturm' && Math.hypot(t.x - b.x, t.y - b.y) < reichweite(t))) { q.brennt[id]! -= dt * 0.16; if (q.brennt[id]! <= 0) delete q.brennt[id]; } }
    if (!Object.keys(q.brennt).length) q.rest = 0;
  }
  if (q.art === 'raub') { const r = ueberfallTakt(w, a, dt); if (r) { q.rest = 0; beute = r; } else if (q.rest <= 0) q.rest = 1; }
  if (q.rest > 0) return null;
  for (const id of Object.keys(q.brennt)) { const b = a.finde.get(+id); if (b) b.kaputt = FLICKZEIT; }
  if (q.art === 'sturm') { const l = w.bauten.filter(brennbar); for (let i = 0; i < 1 + w.schwere && l.length > 6; i++) l.splice((w.notNr * 11 + i * 3) % l.length, 1)[0]!.kaputt = FLICKZEIT; }
  w.not = null; w.notZeit = s.ruhe;
  return { art: 'vorbei', not: q.art, beute };
}

/** Wie weit ein Wachturm spritzt, in Feldern. Aufgerüstet etwas weiter. */
export const reichweite = (b: Bau) => 7 + b.zeit * 0.8;

/** Ein Eimer Wasser. Wahr, wenn das Feuer damit aus ist. */
export function loeschen(w: Welt, id: number): 'aus' | 'eimer' | null {
  const q = w.not;
  if (!q || q.kommt > 0 || !q.brennt[id]) return null;
  if ((q.brennt[id]! -= 1) > 0.01) return 'eimer';
  delete q.brennt[id];
  return 'aus';
}
/** Die Hilfe, die man bezahlen kann. Bei einer Missernte kommt Korn, sonst ist die Not vorbei. */
export function notHelfen(w: Welt): { grund: string } | null {
  const h = notHilfe(w);
  if (!h || w.not!.kommt > 0) return { grund: 'Hier hilft nur abwarten' };
  const n = kosten(w, 0, h.gold ?? 0, h.braucht);
  if (n) return n;
  geldWeg(w, h.gold ?? 0);
  for (const [k, m] of Object.entries(h.braucht ?? {}) as [Ware, number][]) w.lager[0]![k] -= m;
  if (h.bringt) for (const [k, m] of Object.entries(h.bringt) as [Ware, number][]) einlagern(w, 0, k, Math.min(m, deckel(w, 0)));
  else w.not!.rest = 0;
  return null;
}
export const FLICKEN: Lager = { holz: 3 };
export function flicken(w: Welt, b: Bau): { grund: string } | null {
  if (!b.kaputt) return null;
  const n = kosten(w, b.insel, 0, FLICKEN);
  if (n) return n;
  w.lager[b.insel]!.holz -= FLICKEN.holz!; b.kaputt = 0;
  return null;
}
/** Wechsel mitten im Spiel: Vorräte gibt es dabei nicht, und eine laufende Not hört auf, wenn man es gemütlich haben will. */
export function schwereSetzen(w: Welt, s: Schwere) {
  if (w.zeit < 1) { w.gold = gibtGeld(w.epoche) ? STUFE[s].gold : 0; for (const k of WAREN) w.lager[0]![k] = (w.epoche === STEINZEIT && k === 'ziegel' ? 0 : STUFE[s].lager[k]) ?? 0; w.notZeit = STUFE[s].erste; }
  else w.notZeit = Math.max(w.notZeit, 90);
  w.schwere = s;
  if (!s) { w.not = null; w.raub = null; for (const b of w.bauten) b.kaputt = 0; }
}
