import { INSELN, KARTE, LAND_AB, N, drin, feldAn, inselAn, nr } from './karte';
import { STUFE, gefahrTakt, istDa, notFaktor, type Not, type NotMeldung, type Schwere } from './gefahr';
import type { Raubzug } from './feinde';
import { hatWunder, launeTakt, launeTempo, type Staunen } from './laune';
import { ANTIKE, ARTEN, BAU, EPOCHEN, GEFRAGT, GELD, HAENDE, MODE, EPOCHE_TEMPO, STEINZEIT, STUFEN, WARE, WAREN, WUENSCHE, WUNDER, WUNSCH_STEUER, ZEITEN, ZEIT_ARBEIT, ZEIT_STEUER, aufruestKosten, bedarfVon, gibtGeld, stromBedarf, stufeAb, wuenscheVon, type Art, type Epoche, type Gebiet, type Lager, type Stufe, type Ware } from './waren';

/**
 * Goldhafen — alle Regeln, ohne React und ohne three.js.
 *
 * `Welt` wird in jedem Schritt **verändert**, nicht kopiert: Hunderte Häuser sechzigmal je Sekunde neu anzulegen, brächte ein altes iPad ins Stottern.
 * Alles in `Abgeleitet` lässt sich jederzeit neu ausrechnen und wird nie gespeichert.
 */
export type Karre = { weg: number[]; weit: number; heim: boolean; ladung: number; rein: Lager; warten: number };
export type Bau = {
  id: number; art: Art; x: number; y: number; insel: number;
  /** Betriebe: fertige Ware vor der Tür, Rohstoffe drinnen, Fortschritt der laufenden Arbeit. */
  fertig: number; vorrat: Lager; arbeit: number; karre: Karre | null; pause: boolean; wartet: number;
  /** Häuser: Stufe, Bewohner, Zufriedenheit. Bei Wunderwerken ist `stufe` der Bauabschnitt. */
  stufe: number; leute: number; laune: number;
  /** Beschädigt: So viele Sekunden steht der Betrieb noch still. */ kaputt?: number;
  /** Aus welchem Zeitalter es stammt. Aufrüsten holt es in die Gegenwart. */ zeit: Epoche;
};
export type Schiff = { name: string; von: number; nach: number; hin: Ware[]; zurueck: Ware[]; ladung: Lager; weit: number; heim: boolean; liegt: number; laeuft: boolean };
export type Regel = { art: 'kauf' | 'verkauf'; grenze: number };
/** Ein Tausch ohne Geld: Das eine geben wir, das andere wollen wir. */
export type Tausch = { gibt: Ware; nimmt: Ware };
export type Haendler = { zeit: number; da: boolean; geschaeft: { ware: Ware; menge: number; gold: number }[] };
export type Welt = {
  zeit: number; gold: number; naechste: number; bauten: Bau[]; wege: Set<number>;
  lager: (Record<Ware, number> | null)[]; versorgt: Partial<Record<Ware, number>>[];
  meiste: number[]; schiffe: Schiff[]; regeln: Partial<Record<Ware, Regel>>; haendler: Haendler;
  treibgut: { feld: number; nr: number } | null; treibZeit: number; /** Wie viele Aufgaben dieses Kapitels geschafft sind, und ob es zu Ende ist. */ schritt: number; reif: boolean; hilfeZeit: number;
  verkauft: number; /** Was je hergestellt wurde. Aufgaben zählen das, nicht den Vorrat: Den essen die Leute sofort auf. */ gemacht: Partial<Record<Ware, number>>; fertig: boolean; einnahmen: number; ausgaben: number; takt: number; /** Straßenfelder, die wirklich am Kontor hängen. */ angebunden: number;
  /** Kennung dieser Stadt und welche sie abgelöst hat, damit nach einem Neuanfang nicht die alte zurückkommt. */ stadt: number; ersetzt: number[]; wer?: string;
  /** Erreichtes Zeitalter und das, in dem man die Stadt gerade ansieht. */ epoche: Epoche; ansicht: Epoche;
  /** In welchem Zeitalter diese Stadt begonnen hat: seit der Steinzeit oder erst 1500. */ anfang: Epoche; /** Steinzeit: was der Händler tauschen soll, und wie viele Hände da sind und gebraucht werden. */ tausch: Tausch[]; haende: { da: number; will: number };
  /** Strom: geliefert und gebraucht. */ strom: { da: number; will: number };
  /** Jemand aus der Stadt braucht etwas. `bitteNr` zählt, damit alle drankommen. */ bitte: { nr: number; ware: Ware; menge: number; gold: number } | null; bitteZeit: number; bitteNr: number;
  verkauftJe: Partial<Record<Ware, number>>; /** So viel war schon getauscht, bevor es Münzen gab. */ vorMuenzen?: number;
  /** Gemütlich, Normal oder Stürmisch, und was gerade schiefgeht (`gefahr.ts`, `feinde.ts`). */ schwere: Schwere; not: Not | null; notZeit: number; notNr: number; raub: Raubzug | null; raubNr: number;
  /** Was gerade mit den Schiffen zu Krähes Inseln unterwegs ist (`eroberung.ts`). Geht dabei das Spiel zu, kommt es zurück ins Lager. */ unterwegs: { gold: number; braucht: Lager } | null;
  /** Laune der ganzen Stadt, 0 bis 100, und der Topf mit allem Schönen, was gerade war (`laune.ts`). */ moral: number; freude: number; freudeVon: string; fest: { id: string; rest: number } | null; festZeit: number; /** Zuletzt gefeiert, das Neueste vorn. */ festAlt: string[];
  staunen: Staunen | null; staunZeit: number; staunNr: number; /** Verbündete, die bei einem Überfall helfen (`nachbarn.ts`). */ freunde: string[];
  /** Wo gerade jemand anderes das Sagen hat, und was fremde Städte abgeben, die man selbst hält (`fehde.ts`). */ besetzt: Besatzung[]; tribut: Tribut[];
  /** Was der Händler gerade zahlt: 1 ist der übliche Preis. */ markt: Partial<Record<Ware, number>>;
  /** Jules Buch: aufgeschlagene Seiten und richtig beantwortete Fragen (`wissen.ts`). */ buch: string[]; gewusst: string[]; buchZeit: number;
};
/** `frei`: schon befreit, nur der Server weiß es noch nicht. */
export type Besatzung = { insel: number; von: string; wache: number; versuche: number; frei: boolean };
/** Was eine besetzte Insel je Minute bringt. */
export type Tribut = { name: string; insel: number; gold: number; waren: Lager };
export const besatzer = (w: Welt, insel: number) => w.besetzt.find((q) => q.insel === insel && !q.frei);
export type Abgeleitet = {
  belegt: Int32Array; /** Schritte bis zum nächsten Lager, -1 = nicht angeschlossen. */ weit: Int32Array; naechstes: Int32Array;
  /** Welchem Betrieb ein Feld gehört. */ gebiet: Int32Array; guete: Map<number, number>; tuer: Map<number, number>;
  bedient: Map<number, Set<Art>>; schoen: Map<number, number>; /** Kraftwerke, deren Rauch ein Haus abbekommt. */ rauch: Map<number, Bau[]>; finde: Map<number, Bau>; hafen: (number | null)[]; routen: Map<string, number[]>; fassung: number;
};

export const HANDEL_ALLE = 80;
export const HANDEL_DA = 14;
export const KARREN_TEMPO = 2.6;
export const SCHIFF_TEMPO = 2.4;
/** Schiffe werden mit der Zeit größer. */
export const laderaum = (w: Welt) => 24 + w.epoche * 6;
/** Einzahlen und ausgeben. In der Steinzeit gibt es kein Geld, da kostet alles nur Baustoffe. */
export function geldWeg(w: Welt, m: number) { if (gibtGeld(w.epoche)) w.gold -= m; }
export const MAX_SCHIFFE = 4;
/** Bezahlt wird nur mit Dingen, die niemand isst oder trägt: Mit Tuch im Preis kam der Testspieler nie zu einem Schiff, die Bürger waren immer schneller. */
export const schiffPreis = (schonDa: number) => ({ gold: 300 + schonDa * 400, braucht: { holz: 20, werkzeug: 6 } as Lager });
const NAMEN = ['Morgenrot', 'Seestern', 'Windsbraut', 'Silbermöwe'];

export const leer = (): Record<Ware, number> => Object.fromEntries(WAREN.map((q) => [q, 0])) as Record<Ware, number>;
export const START_KONTOR = { x: 0, y: 0 };
{
  // Das erste Kontor steht am Südufer der Heimat, wo ringsum am meisten flaches Land liegt.
  let best = -1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (inselAn(x + 1, y + 1) !== 0 || !platzGeht('kontor', x, y)) continue;
    let q = y * 0.35;
    for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const f = feldAn(x + a, y + b); if (f === 'gras') q += 1; else if (f === 'wald') q += 0.6; }
    if (q > best) { best = q; START_KONTOR.x = x; START_KONTOR.y = y; }
  }
}

export function neueWelt(stadt = 0, ersetzt: number[] = [], anfang: Epoche = 0): Welt {
  const w: Welt = {
    zeit: 0, gold: gibtGeld(anfang) ? 1200 : 0, naechste: 1, bauten: [], wege: new Set(), lager: INSELN.map((_, i) => (i === 0 ? { ...leer(), holz: 36, werkzeug: 16, fisch: 12 } : null)),
    versorgt: INSELN.map(() => ({})), meiste: [0, 0, 0, 0], schiffe: [], regeln: {}, haendler: { zeit: 60, da: false, geschaeft: [] },
    treibgut: null, treibZeit: 50, schritt: 0, reif: false, hilfeZeit: 0, verkauft: 0, gemacht: {}, fertig: false, einnahmen: 0, ausgaben: 0, takt: 1, angebunden: 0, stadt, ersetzt, epoche: anfang, ansicht: anfang, anfang, tausch: [], haende: { da: 0, will: 0 }, strom: { da: 0, will: 0 }, bitte: null, bitteZeit: 200, bitteNr: 0, verkauftJe: {}, moral: 50, freude: 0, freudeVon: '', fest: null, festZeit: 0, festAlt: [], staunen: null, staunZeit: 200, staunNr: 0, freunde: [], besetzt: [], tribut: [], schwere: 1, not: null, notZeit: STUFE[1].erste, notNr: 0, raub: null, raubNr: 0, unterwegs: null, markt: {}, buch: [], gewusst: [], buchZeit: 90,
  };
  setzen(w, 'kontor', START_KONTOR.x, START_KONTOR.y);
  return w;
}
export function setzen(w: Welt, art: Art, x: number, y: number): Bau {
  const b: Bau = { id: w.naechste++, art, x, y, insel: inselVon(art, x, y), fertig: 0, vorrat: {}, arbeit: 0, karre: null, pause: false, wartet: 0, stufe: 0, leute: art === 'haus' ? 1 : 0, laune: 0.5, zeit: w.epoche };
  w.bauten.push(b);
  return b;
}
function inselVon(art: Art, x: number, y: number): number {
  for (let b = 0; b < BAU[art].t; b++) for (let a = 0; a < BAU[art].b; a++) { const i = inselAn(x + a, y + b); if (i >= 0) return i; }
  return -1;
}
const KRAEHES = [0, 1, 2, 3, 4].map((k) => INSELN.findIndex((q) => q.kraehe === k));
/** Gehört die Insel, auf der Krähe so stark war, schon euch? */
export const hatInsel = (w: Welt, stark: 1 | 2 | 3 | 4) => !!w.lager[KRAEHES[stark]!];
export const deckel = (w: Welt, insel: number) => 50 + w.bauten.reduce((n, b) => n + (b.insel === insel ? (b.art === 'speicher' ? 30 : b.art === 'markt' ? 10 : 0) : 0), 0);

/** Nur das Gelände: Ist hier überhaupt Boden dafür? Was schon dort steht, prüft `darfBauen`. */
export function platzGeht(art: Art, x: number, y: number): boolean {
  const q = BAU[art];
  const insel = inselVon(art, x, y);
  if (insel < 0) return false;
  let fest = 0;
  for (let b = 0; b < q.t; b++) for (let a = 0; a < q.b; a++) {
    const f = feldAn(x + a, y + b);
    if (f === 'wasser' || f === 'berg' || f === 'lehm') return false;
    if (f === 'strand') { if (!q.ufer && art !== 'weg') return false; } else fest++;
  }
  if (!q.ufer) return true;
  // Am Ufer heißt: höchstens zwei Felder vom Wasser, aber mit den Füßen auf festem Boden.
  let nass = false;
  for (let b = -2; b < q.t + 2 && !nass; b++) for (let a = -2; a < q.b + 2; a++) if (drin(x + a, y + b) && KARTE.tiefe[nr(x + a, y + b)]! < -0.4) { nass = true; break; }
  return nass && fest >= 1;
}

export type Nein = { grund: string } | null;
const nein = (grund: string): Nein => ({ grund });
export function freigeschaltet(w: Welt, art: Art): boolean {
  const { ab, frueh, bis } = BAU[art];
  return (BAU[art].epoche ?? 0) <= w.epoche && (bis ?? 4) >= w.epoche && ((frueh && w.epoche < 0) || !ab || w.meiste[ab.stufe]! >= ab.leute);
}
export function kosten(w: Welt, insel: number, gold: number, braucht: Lager = {}): Nein {
  if (gibtGeld(w.epoche) && w.gold < gold) return nein(`Dafür ${w.epoche < 2 ? 'fehlt' : 'fehlen'} ${geldName(w)}: ${gold}`);
  for (const [k, m] of Object.entries(braucht) as [Ware, number][]) if ((w.lager[insel]?.[k] ?? 0) < m) return nein(`Es fehlt ${WARE[k].name}: ${Math.floor(w.lager[insel]?.[k] ?? 0)} von ${m}`);
  return null;
}
function zahlen(w: Welt, insel: number, gold: number, braucht: Lager = {}) {
  geldWeg(w, gold);
  for (const [k, m] of Object.entries(braucht) as [Ware, number][]) w.lager[insel]![k] -= m;
}
export function darfBauen(w: Welt, a: Abgeleitet, art: Art, x: number, y: number): Nein {
  if (!freigeschaltet(w, art)) return nein('Noch nicht freigeschaltet');
  const n = darfStehen(w, a, art, x, y);
  if (n) return n;
  const q = BAU[art];
  const insel = inselVon(art, x, y);
  if (art === 'kontor') {
    if (w.lager[insel]) return nein('Hier gibt es schon ein Kontor');
    if (INSELN[insel]!.kraehe) return nein('Hier herrscht Käpt’n Krähe. Hol dir erst seine Fahne!');
    if (!hafenSuchen(x, y)) return nein('Schiffe kommen hier nicht hin');
    return kosten(w, 0, q.gold, q.braucht);
  }
  if (!w.lager[insel]) return nein('Zuerst braucht die Insel ein Kontor');
  if (q.einmal && w.bauten.some((b) => b.art === art)) return nein('Es gibt nur einen');
  if (q.gebiet && gueteFuer(a, art, x, y) < 0.15) return nein(`Zu wenig ${q.gebiet.wort} ringsum`);
  return kosten(w, insel, q.gold, q.braucht);
}
/** Passt es hier auf den Boden? `ausser` übersieht ein Gebäude, das gerade umziehen soll. */
export function darfStehen(w: Welt, a: Abgeleitet, art: Art, x: number, y: number, ausser = 0): Nein {
  const q = BAU[art];
  const insel = inselVon(art, x, y);
  if (insel < 0) return nein('Hier ist Wasser');
  if (q.nurInsel !== undefined && q.nurInsel !== insel) return nein(`Geht nur auf der ${INSELN[q.nurInsel]!.name}`);
  if (!platzGeht(art, x, y)) return nein(q.ufer ? 'Muss direkt ans Ufer' : 'Hier geht es nicht');
  for (let b = 0; b < q.t; b++) for (let c = 0; c < q.b; c++) {
    const i = nr(x + c, y + b);
    if ((a.belegt[i] && a.belegt[i] !== ausser) || w.wege.has(i)) return nein('Hier steht schon etwas');
  }
  return null;
}
/** Umziehen kostet nichts: Wer sich beim Bauen vertippt, soll nicht abreißen müssen. */
export const beweglich = (b: Bau) => b.art !== 'kontor' && !BAU[b.art].wunder;
export function darfVersetzen(w: Welt, a: Abgeleitet, b: Bau, x: number, y: number): Nein {
  if (!beweglich(b)) return nein('Das bleibt stehen');
  const n = darfStehen(w, a, b.art, x, y, b.id);
  if (n) return n;
  if (inselVon(b.art, x, y) !== b.insel) return nein('Nur auf derselben Insel');
  if (BAU[b.art].gebiet && gueteFuer(a, b.art, x, y, b.id) < 0.15) return nein(`Zu wenig ${BAU[b.art].gebiet!.wort} ringsum`);
  return null;
}
export function versetzen(w: Welt, a: Abgeleitet, b: Bau, x: number, y: number): Nein {
  const n = darfVersetzen(w, a, b, x, y);
  if (n) return n;
  b.x = x; b.y = y;
  // Was der Karren gerade fährt, kommt mit: Sein alter Weg endet vor einer Tür, die es nicht mehr gibt.
  if (b.karre) { b.fertig += b.karre.ladung; for (const [k, m] of Object.entries(b.karre.rein) as [Ware, number][]) b.vorrat[k] = (b.vorrat[k] ?? 0) + m; b.karre = null; }
  ableiten(w, a);
  return null;
}
/** Baut, wenn es geht. Bäume auf dem Platz werden dabei gefällt. */
export function bauen(w: Welt, a: Abgeleitet, art: Art, x: number, y: number): Nein {
  const n = darfBauen(w, a, art, x, y);
  if (n) return n;
  const insel = inselVon(art, x, y);
  zahlen(w, art === 'kontor' ? 0 : insel, BAU[art].gold, BAU[art].braucht);
  if (art === 'weg') w.wege.add(nr(x, y));
  else setzen(w, art, x, y);
  if (art === 'kontor') w.lager[insel] = leer();
  ableiten(w, a);
  return null;
}
/** Mehrere Straßenfelder auf einmal, damit beim Ziehen nicht jedes Feld einzeln neu gerechnet wird. */
export function wegeBauen(w: Welt, a: Abgeleitet, felder: readonly number[]): number {
  let n = 0;
  for (const i of felder) if (!darfBauen(w, a, 'weg', i % N, Math.floor(i / N))) { geldWeg(w, BAU.weg.gold); w.wege.add(i); n++; }
  if (n) ableiten(w, a);
  return n;
}
/** Abreißen gibt die halben Baustoffe zurück. Kontore und der Leuchtturm bleiben stehen. */
export function abreissen(w: Welt, a: Abgeleitet, x: number, y: number): Nein {
  const i = nr(x, y);
  if (w.wege.delete(i)) { ableiten(w, a); return null; }
  const b = a.finde.get(a.belegt[i] ?? 0);
  if (!b) return nein('Hier steht nichts');
  if (!beweglich(b)) return nein('Das bleibt stehen');
  w.bauten = w.bauten.filter((q) => q !== b);
  for (const [k, m] of Object.entries(BAU[b.art].braucht ?? {}) as [Ware, number][]) einlagern(w, b.insel, k, Math.floor(m / 2));
  ableiten(w, a);
  return null;
}
export function einlagern(w: Welt, insel: number, k: Ware, m: number): number {
  const l = w.lager[insel];
  if (!l) return 0;
  const n = Math.max(0, Math.min(m, deckel(w, insel) - l[k]));
  l[k] += n;
  return n;
}

const NACHBARN = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Die Felder rings um ein Gebäude, ohne Ecken. */
export function rand(b: { art: Art; x: number; y: number }): number[] {
  const { b: breit, t: tief } = BAU[b.art];
  const r: number[] = [];
  for (let a = 0; a < breit; a++) for (const y of [b.y + tief, b.y - 1]) if (drin(b.x + a, y)) r.push(nr(b.x + a, y));
  for (let a = 0; a < tief; a++) for (const x of [b.x + breit, b.x - 1]) if (drin(x, b.y + a)) r.push(nr(x, b.y + a));
  return r;
}
/** Kürzester freier Weg von einem Gebäude zur nächsten Straße, die am Kontor hängt. Steht noch keine, geht er bis zum Kontor selbst. `null`, wenn es keinen gibt. */
export function strassenVorschlag(w: Welt, a: Abgeleitet, art: Art, x: number, y: number): number[] | null {
  const b = { art, x, y };
  const eigen = new Set<number>();
  for (let j = 0; j < BAU[art].t; j++) for (let i = 0; i < BAU[art].b; i++) eigen.add(nr(x + i, y + j));
  const insel = inselVon(art, x, y);
  const ziel = new Set(w.bauten.filter((q) => q.art === 'kontor' && q.insel === insel).flatMap(rand));
  const reich = { ...w, gold: 1e6 };
  const her = new Map<number, number>();
  const reihe: number[] = [];
  const frei = (i: number) => !eigen.has(i) && (w.wege.has(i) || !darfBauen(reich, a, 'weg', i % N, Math.floor(i / N)));
  for (const i of rand(b)) if (frei(i)) { her.set(i, -1); reihe.push(i); }
  for (let k = 0; k < reihe.length && k < 3500; k++) {
    const i = reihe[k]!;
    if (a.weit[i]! >= 0 || ziel.has(i)) { const p = []; for (let q = i; q !== -1; q = her.get(q)!) p.push(q); return p.filter((q) => !w.wege.has(q)); }
    for (const [dx, dy] of NACHBARN) { const [u, v] = [(i % N) + dx, Math.floor(i / N) + dy]; const j = nr(u, v); if (drin(u, v) && !her.has(j) && frei(j)) { her.set(j, i); reihe.push(j); } }
  }
  return null;
}
export const mitte = (b: { art: Art; x: number; y: number }) => ({ x: b.x + BAU[b.art].b / 2, y: b.y + BAU[b.art].t / 2 });

const passt = (g: Gebiet, i: number, a: Pick<Abgeleitet, 'belegt'>, wege: ReadonlySet<number>) => KARTE.feld[i] === g.feld && !a.belegt[i] && !wege.has(i);
/** Wie gut ein Betrieb hier arbeiten könnte, 0 bis 1. Felder, die schon ein anderer nutzt, zählen nicht. */
export function gueteFuer(a: Abgeleitet, art: Art, x: number, y: number, ausser = 0): number {
  const g = BAU[art].gebiet;
  if (!g) return 1;
  let n = 0;
  gebietFelder(art, x, y, (i) => { if (KARTE.feld[i] === g.feld && (!a.belegt[i] || a.belegt[i] === ausser) && a.naechstes[i] === -1 && (!a.gebiet[i] || a.gebiet[i] === ausser)) n++; });
  return Math.min(1, n / g.voll);
}
export function gebietFelder(art: Art, x: number, y: number, tu: (i: number) => void) {
  const g = BAU[art].gebiet;
  if (!g) return;
  const m = mitte({ art, x, y });
  const [insel, r] = [inselVon(art, x, y), Math.ceil(g.radius) + 1];
  for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
    const [px, py] = [Math.floor(m.x) + c, Math.floor(m.y) + b];
    if (!drin(px, py) || (px >= x && py >= y && px < x + BAU[art].b && py < y + BAU[art].t)) continue;
    if (Math.hypot(px + 0.5 - m.x, py + 0.5 - m.y) <= g.radius && (g.feld === 'wasser' || inselAn(px, py) === insel)) tu(nr(px, py));
  }
}

export function leeresAbgeleitet(): Abgeleitet {
  return { belegt: new Int32Array(N * N), weit: new Int32Array(N * N), naechstes: new Int32Array(N * N), gebiet: new Int32Array(N * N), guete: new Map(), tuer: new Map(), bedient: new Map(), schoen: new Map(), rauch: new Map(), finde: new Map(), hafen: INSELN.map(() => null), routen: new Map(), fassung: 0 };
}
/** Rechnet alles neu, was aus den Gebäuden folgt. Läuft nur, wenn gebaut oder abgerissen wurde. */
export function ableiten(w: Welt, a: Abgeleitet): Abgeleitet {
  a.fassung++;
  a.belegt.fill(0); a.weit.fill(-1); a.naechstes.fill(-1); a.gebiet.fill(0);
  a.guete.clear(); a.tuer.clear(); a.bedient.clear(); a.schoen.clear(); a.rauch.clear(); a.finde.clear();
  for (const b of w.bauten) {
    a.finde.set(b.id, b);
    for (let y = 0; y < BAU[b.art].t; y++) for (let x = 0; x < BAU[b.art].b; x++) a.belegt[nr(b.x + x, b.y + y)] = b.id;
  }
  // Straßennetz: von allen Lagern aus gleichzeitig. Märkte und Speicher zählen erst, wenn sie selbst am Kontor hängen.
  const flut = (start: Bau[]) => {
    const reihe: number[] = [];
    for (const b of start) for (const i of rand(b)) if (w.wege.has(i) && a.weit[i] !== 0) { a.weit[i] = 0; a.naechstes[i] = i; reihe.push(i); }
    for (let k = 0; k < reihe.length; k++) {
      const i = reihe[k]!;
      for (const [dx, dy] of NACHBARN) {
        const [x, y] = [(i % N) + dx, Math.floor(i / N) + dy];
        const j = nr(x, y);
        if (drin(x, y) && w.wege.has(j) && a.weit[j] === -1) { a.weit[j] = a.weit[i]! + 1; a.naechstes[j] = i; reihe.push(j); }
      }
    }
  };
  const kontore = w.bauten.filter((b) => b.art === 'kontor');
  flut(kontore);
  const lager = w.bauten.filter((b) => (b.art === 'markt' || b.art === 'speicher') && rand(b).some((i) => a.weit[i]! >= 0));
  if (lager.length) { a.weit.fill(-1); a.naechstes.fill(-1); flut([...kontore, ...lager]); }
  w.angebunden = 0;
  for (const i of w.wege) if (a.naechstes[i] === -1) a.naechstes[i] = -2; else w.angebunden++;
  for (const b of w.bauten) {
    let best = -1;
    for (const i of rand(b)) if (a.weit[i]! >= 0 && (best < 0 || a.weit[i]! < a.weit[best]!)) best = i;
    if (best >= 0) a.tuer.set(b.id, best);
  }
  // Jedes Feld gehört dem nächsten Betrieb, der es brauchen kann.
  const nah = new Float32Array(N * N).fill(99);
  for (const b of w.bauten) {
    const g = BAU[b.art].gebiet;
    if (!g) continue;
    const m = mitte(b);
    gebietFelder(b.art, b.x, b.y, (i) => {
      const d = Math.hypot((i % N) + 0.5 - m.x, Math.floor(i / N) + 0.5 - m.y);
      if (passt(g, i, a, w.wege) && d < nah[i]! - 1e-4) { nah[i] = d; a.gebiet[i] = b.id; }
    });
  }
  const zahl = new Map<number, number>();
  for (const id of a.gebiet) if (id) zahl.set(id, (zahl.get(id) ?? 0) + 1);
  for (const b of w.bauten) { const g = BAU[b.art].gebiet; a.guete.set(b.id, g ? Math.min(1, (zahl.get(b.id) ?? 0) / g.voll) : 1); }
  const haeuser = w.bauten.filter((b) => b.art === 'haus');
  for (const h of haeuser) a.bedient.set(h.id, new Set());
  for (const b of w.bauten) {
    const weit = BAU[b.art].schmutz;
    if (weit) for (const h of haeuser) { const [m, n] = [mitte(b), mitte(h)]; if (Math.hypot(m.x - n.x, m.y - n.y) < weit) a.rauch.set(h.id, [...(a.rauch.get(h.id) ?? []), b]); }
    const r = BAU[b.art].umkreis;
    if (!r || (!BAU[b.art].ohneWeg && !a.tuer.has(b.id))) continue;
    const m = mitte(b);
    for (const h of haeuser) {
      const n = mitte(h);
      if (h.insel !== b.insel || Math.hypot(m.x - n.x, m.y - n.y) > r) continue;
      if (BAU[b.art].gruppe === 'schoen') a.schoen.set(h.id, Math.min(0.2, (a.schoen.get(h.id) ?? 0) + 0.1));
      else a.bedient.get(h.id)!.add(b.art);
    }
  }
  a.hafen = INSELN.map((_, i) => { const k = kontore.find((b) => b.insel === i); return k ? hafenSuchen(k.x, k.y) : null; });
  a.routen.clear();
  return a;
}

/** Wo ein Schiff vor diesem Kontor liegt: das nächste tiefe Wasser, das zum offenen Meer gehört. */
export function hafenSuchen(x: number, y: number): number | null {
  let [best, weit] = [null as number | null, 6.5];
  for (let b = -7; b < 10; b++) for (let a = -7; a < 10; a++) {
    if (!drin(x + a, y + b) || KARTE.tiefe[nr(x + a, y + b)]! > -1.3) continue;
    const d = Math.hypot(a + 0.5 - 1.5, b + 0.5 - 1.5);
    if (d < weit) { weit = d; best = nr(x + a, y + b); }
  }
  return best;
}
/** Seeweg um die Inseln herum, geglättet. Felder von Hafen zu Hafen. */
export function seeweg(von: number, nach: number): number[] {
  const her = new Int32Array(N * N).fill(-1);
  const reihe = [von];
  her[von] = von;
  const frei = (i: number) => KARTE.tiefe[i]! < -1.2;
  for (let k = 0; k < reihe.length && her[nach] === -1; k++) {
    const i = reihe[k]!;
    for (const [dx, dy] of [...NACHBARN, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const [x, y] = [(i % N) + dx, Math.floor(i / N) + dy];
      if (drin(x, y) && her[nr(x, y)] === -1 && frei(nr(x, y))) { her[nr(x, y)] = i; reihe.push(nr(x, y)); }
    }
  }
  if (her[nach] === -1) return [];
  const p = [nach];
  while (p[p.length - 1] !== von) p.push(her[p[p.length - 1]!]!);
  p.reverse();
  const sicht = (a: number, b: number) => {
    const [ax, ay, bx, by] = [a % N, Math.floor(a / N), b % N, Math.floor(b / N)];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
    for (let t = 1; t < n; t++) if (!frei(nr(Math.round(ax + ((bx - ax) * t) / n), Math.round(ay + ((by - ay) * t) / n)))) return false;
    return true;
  };
  const r = [von];
  for (let i = 0; i < p.length - 1;) {
    let j = p.length - 1;
    while (j > i + 1 && !sicht(p[i]!, p[j]!)) j--;
    r.push(p[j]!);
    i = j;
  }
  return r;
}
export const streckeLang = (p: readonly number[]) => p.slice(1).reduce((s, i, k) => s + Math.hypot((i % N) - (p[k]! % N), Math.floor(i / N) - Math.floor(p[k]! / N)), 0);
export function routeFuer(a: Abgeleitet, von: number, nach: number): number[] {
  const k = `${von}-${nach}`;
  let r = a.routen.get(k);
  if (!r) { const [p, q] = [a.hafen[von], a.hafen[nach]]; a.routen.set(k, (r = p != null && q != null ? seeweg(p, q) : [])); }
  return r;
}

// --- Der Lauf der Zeit ---
export type Ereignis = { art: 'haendler' | 'ankunft' | 'treibgut' | 'frei' | 'hilfe' | 'fertig' | 'aufgabe' | 'not' | 'staunen' | 'festaus'; text?: string; not?: NotMeldung };

/** Ein Rechenschritt. Lange Pausen werden nicht nachgeholt, der Aufrufer deckelt `dt`. */
export function takt(w: Welt, a: Abgeleitet, dt: number): Ereignis[] {
  const e: Ereignis[] = [];
  w.zeit += dt;
  // Auf einer besetzten Insel steht alles still: Es wird nichts hergestellt, gegessen, eingenommen oder ausgegeben. Was sie abwirft, bekommt der andere.
  const fremd = new Set(w.besetzt.filter((q) => !q.frei).map((q) => q.insel));
  for (const b of w.bauten) if (BAU[b.art].arbeit && !fremd.has(b.insel)) betriebTakt(w, a, b, dt);
  w.takt += dt;
  if (w.takt >= 1) { const d = w.takt; w.takt = 0; leuteTakt(w, a, d, e, fremd); tributTakt(w, d); const l = launeTakt(w, a, d); if (l) e.push({ art: l }); }
  for (const s of w.schiffe) if (!fremd.has(s.von) && !fremd.has(s.nach)) schiffTakt(w, a, s, dt);
  if (!istDa(w, 'sturm') && !fremd.has(0)) haendlerTakt(w, dt, e);
  const n = fremd.has(0) ? null : gefahrTakt(w, a, dt);
  if (n) e.push({ art: 'not', not: n });
  if (!w.treibgut) {
    w.treibZeit -= dt;
    if (w.treibZeit <= 0) { w.treibgut = treibgutSuchen(w, a); w.treibZeit = 75; if (w.treibgut) e.push({ art: 'treibgut' }); }
  }
  // Niemand soll feststecken: Wer weder Gold noch Werkzeug hat, bekommt ein Paket vom Festland.
  w.hilfeZeit = Math.max(0, w.hilfeZeit - dt);
  const l = w.lager[0]!;
  if (w.hilfeZeit === 0 && !fremd.has(0) && (w.gold < 90 || !gibtGeld(w.epoche)) && (l.werkzeug < 2 || l.holz < 3)) { w.hilfeZeit = 240; geldWeg(w, -150); einlagern(w, 0, 'werkzeug', 6); einlagern(w, 0, 'holz', 12); e.push({ art: 'hilfe' }); }
  return e;
}

/** Wie viel vom nötigen Strom da ist, 0 bis 1. */
export const saft = (w: Welt) => (w.strom.will > 0 ? Math.min(1, w.strom.da / w.strom.will) : 1);
/** Aufgerüstete Betriebe sind schneller. Ohne Strom fallen sie auf das Tempo von früher zurück, nie darunter. */
export const fleiss = (w: Welt, b: Bau) => (1 + ZEIT_ARBEIT * b.zeit * (b.zeit >= 2 && stromBedarf(b.art) ? saft(w) : 1)) * STUFE[w.schwere].tempo * notFaktor(w, b) * launeTempo(w) * packtAn(w) * (FELDFRUCHT.has(b.art) && hatWunder(w, 'steinkreis') ? 1.15 : 1) * (b.art === 'fischer' && hatInsel(w, 1) ? 1.33 : GRUBEN.has(b.art) && hatInsel(w, 3) ? 1.25 : 1);
/** Steinzeit: Reichen die Hände nicht für alle Betriebe, geht jede Arbeit langsamer. Danach arbeitet man für Lohn, dafür steht der Unterhalt. */
export const packtAn = (w: Welt) => (w.epoche === STEINZEIT && w.haende.will > 0 ? Math.max(0.3, Math.min(1, w.haende.da / w.haende.will)) : 1);
const GRUBEN = new Set<Art>(['steinbruch', 'lehmgrube', 'sandgrube', 'mine', 'kohlemine', 'kupfermine', 'kristallmine']);
const FELDFRUCHT = new Set<Art>(['hof', 'plantage', 'kakaogarten', 'olivenhain']);
/** Läuft dieses Kraftwerk gerade? */
export function liefert(a: Abgeleitet, b: Bau): boolean {
  const q = BAU[b.art];
  if (!q.strom || b.pause) return false;
  if (!q.arbeit) return true;
  return a.tuer.has(b.id) && (b.arbeit > 0 || (Object.entries(q.arbeit.rein ?? {}) as [Ware, number][]).every(([k, m]) => (b.vorrat[k] ?? 0) >= m));
}
/** Die letzten Baustoffe rührt keine Werkstatt an. Sonst frisst die Schmiede das Holz weg, das man gerade zum Bauen spart. */
const reserve = (k: Ware) => (k === 'holz' ? 20 : 0);
function betriebTakt(w: Welt, a: Abgeleitet, b: Bau, dt: number) {
  const { rein, raus, dauer } = BAU[b.art].arbeit!;
  if (!raus) b.fertig = 0;
  const tuer = a.tuer.get(b.id);
  const k = b.karre;
  if (k) {
    k.weit += (k.warten > 0 ? 0 : dt * KARREN_TEMPO * (1 + w.epoche * EPOCHE_TEMPO)) * (k.heim ? -1 : 1);
    k.warten = Math.max(0, k.warten - dt);
    const ende = k.weg.length - 1;
    if (!k.heim && k.weit >= ende) {
      if (raus) {
        const n = einlagern(w, b.insel, raus, k.ladung);
        w.gemacht[raus] = (w.gemacht[raus] ?? 0) + n;
        b.fertig += k.ladung - n;
      }
      k.ladung = 0;
      for (const [q, m] of Object.entries(rein ?? {}) as [Ware, number][]) {
        const will = Math.max(0, Math.min(m * 4 - (b.vorrat[q] ?? 0), Math.floor(w.lager[b.insel]![q] - reserve(q))));
        w.lager[b.insel]![q] -= will;
        k.rein[q] = will;
      }
      k.heim = true; k.weit = ende; k.warten = 0.7;
    } else if (k.heim && k.weit <= 0) {
      for (const [q, m] of Object.entries(k.rein) as [Ware, number][]) b.vorrat[q] = (b.vorrat[q] ?? 0) + m;
      b.karre = null;
    }
  }
  if (b.pause || tuer === undefined) return;
  const genug = Object.entries(rein ?? {}).every(([q, m]) => (b.vorrat[q as Ware] ?? 0) >= m!);
  if (genug && b.fertig < 5) {
    b.arbeit += (dt * (a.guete.get(b.id) ?? 1) * fleiss(w, b)) / dauer;
    if (b.arbeit >= 1) { b.arbeit -= 1; b.fertig++; for (const [q, m] of Object.entries(rein ?? {}) as [Ware, number][]) b.vorrat[q]! -= m; }
  }
  b.wartet += dt;
  if (b.karre || b.wartet < 1) return;
  const l = w.lager[b.insel]!;
  const platz = !!raus && l[raus] < deckel(w, b.insel) - 0.5;
  const holt = Object.entries(rein ?? {}).some(([q, m]) => (b.vorrat[q as Ware] ?? 0) < m! * 2 && l[q as Ware] >= 1 + reserve(q as Ware));
  if ((b.fertig >= 2 && platz) || (b.fertig >= 1 && platz && b.wartet > 14) || holt) {
    const weg = [tuer];
    while (a.weit[weg[weg.length - 1]!]! > 0) weg.push(a.naechstes[weg[weg.length - 1]!]!);
    b.karre = { weg, weit: 0, heim: false, ladung: platz ? b.fertig : 0, rein: {}, warten: 0 };
    if (platz) b.fertig = 0;
    b.wartet = 0;
  }
}

/** Was einem Haus gerade fehlt, nach Bedürfnis. */
export function beduerfnisse(w: Welt, a: Abgeleitet, b: Bau): { bedarf: ReturnType<typeof bedarfVon>[number]; erfuellt: number }[] {
  const da = a.bedient.get(b.id);
  return bedarfVon(b.stufe as Stufe, b.zeit).map((q) => ({ bedarf: q, erfuellt: 'ware' in q ? w.versorgt[b.insel]![q.ware] ?? 0 : da?.has(q.bau) ? 1 : 0 }));
}
export const zufrieden = (w: Welt, a: Abgeleitet, b: Bau) => beduerfnisse(w, a, b).every((q) => q.erfuellt > 0.9);
/** Kann dieses Haus eine Stufe höher? Material zählt hier noch nicht. */
export const bereit = (w: Welt, a: Abgeleitet, b: Bau) => b.art === 'haus' && b.stufe < 3 && (STUFEN[b.stufe + 1]!.epoche ?? STEINZEIT) <= w.epoche && a.tuer.has(b.id) && b.leute >= STUFEN[b.stufe]!.platz - 0.5 && zufrieden(w, a, b);
export function ausbauen(w: Welt, a: Abgeleitet, b: Bau): Nein {
  if (!bereit(w, a, b)) return nein('Hier fehlt noch etwas zum Glück');
  const q = STUFEN[b.stufe + 1]!;
  const n = kosten(w, b.insel, q.gold!, q.ausbau);
  if (n) return n;
  zahlen(w, b.insel, q.gold!, q.ausbau);
  b.stufe++;
  b.zeit = Math.max(b.zeit, stufeAb(b.stufe)) as Epoche;
  a.fassung++;
  return null;
}
/** Bis in welches Zeitalter sich ein Gebäude höchstens aufrüsten lässt: Eine Jägerhütte bleibt eine Jägerhütte. */
export const neuesteZeit = (w: Welt, b: Bau) => Math.min(w.epoche, BAU[b.art].bis ?? 4) as Epoche;
/** Holt ein Gebäude in die Gegenwart, über alle Zeitalter dazwischen hinweg. */
export const veraltet = (w: Welt, b: Bau) => b.zeit < neuesteZeit(w, b) && !BAU[b.art].wunder;
export const aufruestPreis = (w: Welt, b: Bau) => aufruestKosten(b.art, b.stufe, b.zeit, neuesteZeit(w, b));
export function aufruesten(w: Welt, a: Abgeleitet, b: Bau): Nein {
  if (!veraltet(w, b)) return nein('Moderner geht es gerade nicht');
  const { gold, braucht } = aufruestPreis(w, b);
  // Bezahlt wird immer aus dem Heimatlager: Glas und Stahl erst auf eine Insel zu verschiffen, wäre nur lästig.
  const n = kosten(w, 0, gold, braucht);
  if (n) return n;
  zahlen(w, 0, gold, braucht);
  b.zeit = neuesteZeit(w, b);
  a.fassung++;
  return null;
}
/** Erfüllte Extrawünsche eines Hauses und alle, die es hat. */
export function wuensche(w: Welt, a: Abgeleitet, b: Bau): { wunsch: ReturnType<typeof wuenscheVon>[number]; da: boolean }[] {
  return wuenscheVon(b.zeit).map((q) => ({ wunsch: q, da: q === 'strom' ? saft(w) > 0.9 : 'ware' in q ? (w.versorgt[b.insel]![q.ware] ?? 0) > 0.7 : !!a.bedient.get(b.id)?.has(q.bau) }));
}
/** Woran der Sprung ins nächste Zeitalter noch hängt, `null` heißt: Es kann losgehen. Nach dem letzten gibt es keins mehr. */
export const naechsteEpoche = (w: Welt) => EPOCHEN[(w.epoche + 1) as Epoche] as (typeof EPOCHEN)[Epoche] | undefined;
export const epocheReif = (w: Welt) => w.reif && !!naechsteEpoche(w);
export function epocheHindernis(w: Welt): Nein {
  const q = naechsteEpoche(w);
  if (!q) return nein('Weiter in die Zukunft geht es nicht');
  if (!w.reif) return nein('Schaff zuerst alle Aufgaben dieses Kapitels');
  return kosten(w, 0, q.gold, q.braucht);
}
export function epocheStarten(w: Welt, a: Abgeleitet): Nein {
  const n = epocheHindernis(w);
  if (n) return n;
  const q = naechsteEpoche(w)!;
  zahlen(w, 0, q.gold, q.braucht);
  w.epoche = (w.epoche + 1) as Epoche;
  w.ansicht = w.epoche; w.schritt = 0; w.reif = false; w.bitte = null;
  // Die ersten Münzen prägt die Stadt selbst.
  if (w.epoche === ANTIKE) { w.vorMuenzen = w.verkauft; w.gold = STUFE[w.schwere].muenzen; w.tausch = []; }
  a.fassung++;
  return null;
}
/** Ein Wunderwerk nimmt, was gerade da ist. Dreißig Brote auf einmal hätte nie jemand übrig, die Leute essen sie vorher auf. */
export function turmLiefern(w: Welt, a: Abgeleitet, b: Bau): Nein {
  const q = WUNDER[b.art]?.[b.stufe];
  if (!q) return nein('Es ist fertig');
  let [gab, voll] = [false, true];
  for (const [k, m] of Object.entries(q.braucht) as [Ware, number][]) {
    const l = w.lager[b.insel]!;
    const n = Math.min(m - (b.vorrat[k] ?? 0), Math.floor(l[k]));
    if (n > 0) { l[k] -= n; b.vorrat[k] = (b.vorrat[k] ?? 0) + n; gab = true; }
    if ((b.vorrat[k] ?? 0) < m) voll = false;
  }
  if (!voll) return gab ? null : nein('Davon ist gerade nichts im Lager');
  if (gibtGeld(w.epoche) && w.gold < q.gold) return nein(`Dafür ${w.epoche < 2 ? 'fehlt' : 'fehlen'} ${geldName(w)}: ${q.gold}`);
  geldWeg(w, q.gold);
  b.vorrat = {};
  b.stufe++;
  a.fassung++;
  return null;
}
export const wunderFertig = (b: Bau) => !!WUNDER[b.art] && b.stufe >= WUNDER[b.art]!.length;

/** Was dem laufenden Bauabschnitt eines Wunderwerks noch fehlt. Das legen die Leute zurück, statt es selbst zu verbrauchen: Sonst äßen sie die Schokolade fürs Riesenrad schneller auf, als sie entsteht. */
export function fuersWunder(w: Welt, insel: number): Set<Ware> {
  const r = new Set<Ware>();
  for (const b of w.bauten) if (b.insel === insel) for (const [k, m] of Object.entries(WUNDER[b.art]?.[b.stufe]?.braucht ?? {}) as [Ware, number][]) if ((b.vorrat[k] ?? 0) < m) r.add(k);
  return r;
}
/** Alles, was die Leute verbrauchen. */
const ESSBAR: readonly Ware[] = [...new Set([...STUFEN.flatMap((s) => s.bedarf), { ware: 'fell' as Ware }, ...ZEITEN.flatMap((e) => WUENSCHE[e])].flatMap((q) => (q !== 'strom' && 'ware' in q ? [q.ware] : [])))];
function tributTakt(w: Welt, dt: number) {
  for (const q of w.tribut) {
    if (gibtGeld(w.epoche)) w.gold += (q.gold * dt) / 60;
    for (const [k, m] of Object.entries(q.waren) as [Ware, number][]) einlagern(w, 0, k, (m * dt) / 60);
  }
}
function leuteTakt(w: Welt, a: Abgeleitet, dt: number, e: Ereignis[], fremd: ReadonlySet<number>) {
  const [min, zahl] = [dt / 60, [0, 0, 0, 0]];
  w.strom.da = istDa(w, 'strom') ? 0 : w.bauten.reduce((s, b) => s + (liefert(a, b) ? BAU[b.art].strom! * (a.guete.get(b.id) ?? 1) : 0), hatWunder(w, 'sternenlift') ? 60 : 0);
  w.strom.will = w.bauten.reduce((s, b) => s + (b.zeit >= 2 && a.tuer.has(b.id) && !b.pause ? stromBedarf(b.art) : 0), 0);
  let [ein, aus] = [0, 0];
  let haende = 0;
  INSELN.forEach((_, insel) => {
    const l = w.lager[insel];
    if (!l || fremd.has(insel)) return;
    const will: Partial<Record<Ware, number>> = {};
    const spart = fuersWunder(w, insel);
    for (const b of w.bauten) if (b.art === 'haus' && b.insel === insel) {
      for (const q of bedarfVon(b.stufe as Stufe, b.zeit)) if ('ware' in q) will[q.ware] = (will[q.ware] ?? 0) + b.leute * q.je * min;
      for (const q of wuenscheVon(b.zeit)) if (q !== 'strom' && 'ware' in q && !spart.has(q.ware)) will[q.ware] = (will[q.ware] ?? 0) + b.leute * q.je * min;
    }
    for (const k of ESSBAR) {
      const m = will[k] ?? 0;
      const n = Math.min(m, l[k]);
      l[k] -= n;
      const ziel = m > 0 ? n / m : l[k] >= 1 ? 1 : 0;
      const alt = w.versorgt[insel]![k] ?? 0;
      // Träge: Kommt ein Karren zehn Sekunden zu spät, zieht deshalb noch niemand aus.
      w.versorgt[insel]![k] = alt + (ziel - alt) * Math.min(1, dt / 9);
    }
  });
  for (const b of w.bauten) {
    if (fremd.has(b.insel)) { if (b.art === 'haus') for (let s = 0; s <= b.stufe; s++) zahl[s]! += b.leute; continue; }
    if (b.art === 'haus') {
      const am = a.tuer.has(b.id);
      const q = beduerfnisse(w, a, b);
      b.laune += ((am ? q.reduce((s, r) => s + r.erfuellt, 0) / q.length : 0) - b.laune) * Math.min(1, dt / 6);
      const ziel = am ? STUFEN[b.stufe]!.platz * Math.min(1, 0.45 + 0.56 * b.laune) : 0;
      b.leute += Math.max(-dt * 0.2, Math.min(dt * 0.3, ziel - b.leute));
      for (let s = 0; s <= b.stufe; s++) zahl[s]! += b.leute;
      const wunsch = wuensche(w, a, b).filter((r) => r.da).length * WUNSCH_STEUER;
      haende += b.leute * (1 + wunsch);
      const rauch = a.rauch.get(b.id)?.some((r) => liefert(a, r)) ? 0.25 : 0;
      ein += b.leute * STUFEN[b.stufe]!.steuer * (0.6 + 0.4 * b.laune + (a.schoen.get(b.id) ?? 0) + wunsch - rauch) * (1 + ZEIT_STEUER * b.zeit);
    } else aus += BAU[b.art].unterhalt * (b.pause ? 0.4 : 1) * STUFE[w.schwere].unterhalt;
  }
  aus += w.schiffe.length * 6;
  if (hatWunder(w, 'schloss')) ein *= 1.06;
  w.haende.da = haende; w.haende.will = w.bauten.reduce((s, b) => s + (BAU[b.art].arbeit && !b.pause && a.tuer.has(b.id) ? HAENDE : 0), 0);
  // Steuern zahlt erst, wer Münzen hat.
  if (!gibtGeld(w.epoche)) ein = aus = 0;
  w.einnahmen = ein; w.ausgaben = aus;
  // Unter null geht es nie: Schulden wären für ein Kind eine Sackgasse.
  w.gold = Math.max(0, w.gold + (ein - aus) * min);
  const vorher = ARTEN.filter((q) => freigeschaltet(w, q));
  w.meiste = w.meiste.map((m, i) => Math.max(m, Math.floor(zahl[i]! + 0.05)));
  for (const q of ARTEN) if (!vorher.includes(q) && freigeschaltet(w, q)) e.push({ art: 'frei', text: q });
}
/** Vor dem ersten Handgriff: Soll die Stadt in der Steinzeit beginnen oder erst 1500? */
export function anfangSetzen(w: Welt, e: Epoche) { if (w.zeit >= 1) return; w.anfang = w.epoche = w.ansicht = e; for (const b of w.bauten) b.zeit = e; }
export const einwohner = (w: Welt) => Math.round(w.bauten.reduce((s, b) => s + b.leute, 0));

// --- Schiffe ---
export function schiffKaufen(w: Welt): Nein {
  if (w.schiffe.length >= MAX_SCHIFFE) return nein('Mehr Schiffe passen nicht in den Hafen');
  const p = schiffPreis(w.schiffe.length);
  const n = kosten(w, 0, p.gold, p.braucht);
  if (n) return n;
  zahlen(w, 0, p.gold, p.braucht);
  w.schiffe.push({ name: NAMEN[w.schiffe.length]!, von: 0, nach: w.lager.findIndex((l, i) => i > 0 && l), hin: [], zurueck: [], ladung: {}, weit: 0, heim: false, liegt: 2, laeuft: false });
  return null;
}
/** Eine neue Linie beginnt immer im Heimathafen; was an Bord war, kommt dort zurück ins Lager. */
export function linieSetzen(w: Welt, s: Schiff, neu: Partial<Pick<Schiff, 'nach' | 'hin' | 'zurueck' | 'laeuft'>>) {
  if (neu.nach !== undefined && neu.nach !== s.nach) { for (const [k, m] of Object.entries(s.ladung) as [Ware, number][]) einlagern(w, 0, k, m); s.ladung = {}; s.weit = 0; s.heim = false; s.liegt = 2; }
  Object.assign(s, neu);
}
function schiffTakt(w: Welt, a: Abgeleitet, s: Schiff, dt: number) {
  if (s.nach < 1 || !w.lager[s.nach] || (!s.laeuft && s.weit <= 0)) return;
  const lang = streckeLang(routeFuer(a, s.von, s.nach));
  if (!lang) return;
  if (s.liegt > 0) {
    s.liegt -= dt;
    if (s.liegt > 0) return;
    // Beladen erst beim Ablegen, damit während des Liegens noch etwas dazukommt.
    const [hier, waren] = s.heim ? [s.nach, s.zurueck] : [s.von, s.hin];
    const l = w.lager[hier]!;
    let frei = laderaum(w) - Object.values(s.ladung).reduce((n, m) => n + m, 0);
    waren.forEach((k, i) => { const m = Math.max(0, Math.min(Math.floor(l[k]), Math.floor(frei / (waren.length - i)))); l[k] -= m; s.ladung[k] = (s.ladung[k] ?? 0) + m; frei -= m; });
  }
  // Bei Sturm bleibt jeder, wo er ist: im Hafen oder vor Anker.
  if (istDa(w, 'sturm')) return;
  s.weit += dt * SCHIFF_TEMPO * (hatWunder(w, 'leuchtturm') ? 1.25 : 1) * (s.heim ? -1 : 1);
  if (s.heim ? s.weit <= 0 : s.weit >= lang) {
    s.weit = s.heim ? 0 : lang;
    const ziel = s.heim ? s.von : s.nach;
    for (const [k, m] of Object.entries(s.ladung) as [Ware, number][]) { const rest = m - einlagern(w, ziel, k, m); if (rest > 0) s.ladung[k] = rest; else delete s.ladung[k]; }
    s.heim = !s.heim;
    s.liegt = 4;
  }
}

// --- Handel ---
/**
 * Angebot und Nachfrage: Wer dem Händler immer dasselbe verkauft, bekommt jedes Mal weniger, und was man leerkauft, wird teurer. Zwischen zwei Besuchen beruhigt sich der Preis wieder.
 * Bei einer Missernte ist alles Essbare knapp und teuer. Verkaufen bringt immer weniger, als Kaufen kostet, sonst ließe sich im Kreis Gold drucken.
 */
const KNAPP = new Set<Ware>(['korn', 'brot', 'fisch']);
/** Angebot und Nachfrage allein, ohne Mode und ohne Währung. */
export const marktlage = (w: Welt, k: Ware) => (w.markt[k] ?? 1) * (KNAPP.has(k) && istDa(w, 'ernte') ? 1.5 : 1);
/** Eine Kryptowährung ist mal mehr, mal weniger wert. Darum lohnt es sich heute, auf den Kurs zu schauen. */
export const coinKurs = (w: Welt) => (w.epoche === 3 ? 1 + 0.08 * Math.sin(w.zeit / 61) + 0.04 * Math.sin(w.zeit / 23 + 1) : 1);
export const geldName = (w: Welt) => GELD[w.epoche]!.name;
export const kurs = (w: Welt, k: Ware) => marktlage(w, k) * (gefragt(w, k) ? MODE : 1) * coinKurs(w);
export const gefragt = (w: Welt, k: Ware) => GEFRAGT[w.epoche].includes(k);
/** Wie viel der Händler je Ware mitnimmt. Mit jedem Zeitalter werden seine Schiffe größer. */
export const handelMenge = (w: Welt) => (w.bauten.some((b) => b.art === 'station') ? 36 : 20) + w.epoche * 4;
export const kaufPreis = (w: Welt, k: Ware) => Math.round(WARE[k].preis * kurs(w, k));
export const verkaufPreis = (w: Welt, k: Ware) => Math.max(1, Math.round(WARE[k].preis * (hatWunder(w, 'fernsehturm') ? 0.66 : 0.6) * kurs(w, k)));
const kursAendern = (w: Welt, k: Ware, m: number) => { w.markt[k] = Math.max(0.6, Math.min(1.5, (w.markt[k] ?? 1) + m * 0.006)); };
function haendlerTakt(w: Welt, dt: number, e: Ereignis[]) {
  const h = w.haendler;
  h.zeit -= dt;
  if (h.zeit > 0) return;
  h.da = !h.da;
  const post = w.bauten.some((b) => b.art === 'station');
  const traegt = handelMenge(w);
  h.zeit = h.da ? HANDEL_DA : HANDEL_ALLE * (post ? 0.7 : 1) * (hatInsel(w, 2) ? 0.75 : 1);
  if (!h.da) return;
  h.geschaeft = [];
  for (const k of Object.keys(w.markt) as Ware[]) { w.markt[k] = 1 + (w.markt[k]! - 1) * 0.7; if (Math.abs(w.markt[k]! - 1) < 0.02) delete w.markt[k]; }
  const l = w.lager[0]!;
  if (!gibtGeld(w.epoche)) { for (const t of w.tausch) { const q = tauschRechnen(w, t); if (!q) continue; l[t.gibt] -= q.gibt; l[t.nimmt] += q.nimmt; kursAendern(w, t.gibt, -q.gibt); w.verkauft += q.gibt; w.verkauftJe[t.gibt] = (w.verkauftJe[t.gibt] ?? 0) + q.gibt; h.geschaeft.push({ ware: t.gibt, menge: -q.gibt, gold: 0 }, { ware: t.nimmt, menge: q.nimmt, gold: 0 }); } e.push({ art: 'haendler' }); return; }
  // Erst verkaufen, dann einkaufen: So reicht das Gold.
  for (const art of ['verkauf', 'kauf'] as const) for (const k of WAREN) {
    const r = w.regeln[k];
    if (r?.art !== art) continue;
    const m = art === 'verkauf' ? Math.min(traegt, Math.floor(l[k] - r.grenze)) : Math.min(traegt, Math.ceil(Math.min(r.grenze, deckel(w, 0)) - l[k]), Math.floor(w.gold / kaufPreis(w, k)));
    if (m <= 0) continue;
    const gold = m * (art === 'verkauf' ? verkaufPreis(w, k) : -kaufPreis(w, k));
    kursAendern(w, k, art === 'verkauf' ? -m : m);
    if (art === 'verkauf') l[k] -= m;
    else l[k] += m;
    w.gold += gold;
    if (art === 'verkauf') { w.verkauft += m; w.verkauftJe[k] = (w.verkauftJe[k] ?? 0) + m; }
    h.geschaeft.push({ ware: k, menge: art === 'verkauf' ? -m : m, gold });
  }
  e.push({ art: 'haendler' });
}

/** So viel bleibt beim Tauschen immer im Lager: Niemand gibt sein letztes Essen her. */
export const TAUSCH_REST = 10;
export const MAX_TAUSCH = 3;
/** Was bei einem Tausch heute herauskäme, `null`, wenn gerade nichts geht. Gerechnet wird in ganzen Stücken und nie zu Gunsten beider: Der Händler will auch leben. */
export function tauschRechnen(w: Welt, t: Tausch): { gibt: number; nimmt: number } | null {
  const l = w.lager[0]!;
  if (t.gibt === t.nimmt) return null;
  const [hat, wert, preis] = [Math.min(handelMenge(w), Math.floor(l[t.gibt] - TAUSCH_REST)), verkaufPreis(w, t.gibt), kaufPreis(w, t.nimmt)];
  const nimmt = Math.min(handelMenge(w), Math.floor((hat * wert) / preis), Math.floor(deckel(w, 0) - l[t.nimmt]));
  return hat > 0 && nimmt > 0 ? { gibt: Math.ceil((nimmt * preis) / wert), nimmt } : null;
}

// --- Treibgut: kleine Funde am Ufer ---
function treibgutSuchen(w: Welt, a: Abgeleitet): Welt['treibgut'] {
  const zahl = Math.floor(w.zeit);
  const h = a.hafen[0];
  if (h == null) return null;
  for (let k = 0; k < 60; k++) {
    const [x, y] = [(h % N) + ((zahl * 7 + k * 13) % 25) - 12, Math.floor(h / N) + ((zahl * 11 + k * 5) % 17) - 8];
    if (drin(x, y) && KARTE.tiefe[nr(x, y)]! < -0.8 && KARTE.tiefe[nr(x, y)]! > -4 && nr(x, y) !== h) return { feld: nr(x, y), nr: zahl };
  }
  return null;
}
export function treibgutHolen(w: Welt): string | null {
  const t = w.treibgut;
  if (!t) return null;
  w.treibgut = null;
  const was = t.nr % 4;
  // In der Steinzeit spült das Meer Bernstein an, wie wirklich an der Ostsee.
  if (!gibtGeld(w.epoche)) { const [k, m] = ([['bernstein', 3], ['holz', 8], ['bernstein', 2], ['stein', 6]] as const)[was]!; return `${einlagern(w, 0, k, m)} ${WARE[k].name}`; }
  if (was === 0) { const n = einlagern(w, 0, 'holz', 8); return `${n} Holz`; }
  if (was === 1) { const n = einlagern(w, 0, 'werkzeug', 4); return `${n} Werkzeug`; }
  if (was === 2) { const n = einlagern(w, 0, 'tuch', 4); return `${n} Tuch`; }
  w.gold += 90;
  return `90 ${geldName(w)}`;
}

export const istLand = (x: number, y: number) => KARTE.tiefe[nr(x, y)]! >= LAND_AB;
