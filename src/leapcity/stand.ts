import { GESCHICHTE } from './auftrag';
import { ANFANG, type Koennen } from './bewegung';
import { GARDEROBE_NEU, KLEIDER, outfitAus, type Garderobe, type Gewinn, type Outfit, type Platz, type Stueck } from './kleider';
import { AUSSICHTEN, BLAETTER, KUEREN, RENNEN, SEITEN, SPRUENGE } from './orte';

/** Spielstand, Stufen, Fähigkeiten, Taler — rein. Alles Gespeicherte geht durch `standBereinigen`. */
export type FaehigkeitId = 'luft' | 'kraft' | 'sprung' | 'leben' | 'wand' | 'stampf' | 'tempo' | 'dreifach' | 'heilen';
export const FAEHIGKEITEN: readonly { id: FaehigkeitId; name: string; text: string; ab: number }[] = [
  { id: 'sprung', name: 'Stärkere Federn', text: 'Alle Sprünge gehen höher und weiter', ab: 2 },
  { id: 'luft', name: 'Wendig', text: 'Mehr Kontrolle in der Luft', ab: 2 },
  { id: 'kraft', name: 'Fester Tritt', text: 'Jeder Treffer zählt ein Drittel mehr', ab: 3 },
  { id: 'wand', name: 'Griffige Sohlen', text: 'Wände läufst du ein Drittel schneller hoch', ab: 3 },
  { id: 'leben', name: 'Dicke Jacke', text: 'Vierzig Lebenspunkte mehr', ab: 4 },
  { id: 'stampf', name: 'Erdbeben', text: 'Der Stampfer trifft viel weiter', ab: 4 },
  { id: 'tempo', name: 'Schnelle Beine', text: 'Du läufst schneller', ab: 5 },
  { id: 'dreifach', name: 'Dreifachsprung', text: 'Noch ein Sprung in der Luft', ab: 6 },
  { id: 'heilen', name: 'Zweite Luft', text: 'Du erholst dich doppelt so schnell', ab: 7 },
];
/** Drei Stufen, jederzeit umschaltbar. Schwer bringt mehr Taler, dafür trifft jeder Roboter härter und kein Ring zeigt die Landung. */
export type Schwere = 0 | 1 | 2;
export const SCHWEREN: readonly { name: string; text: string; schaden: number; zeit: number; taler: number; ring: boolean }[] = [
  { name: 'Leicht', text: 'Mehr Zeit, schwache Roboter, Landering an', schaden: 0.6, zeit: 1.4, taler: 1, ring: true },
  { name: 'Mittel', text: 'So ist es gedacht. Ein Viertel mehr Taler', schaden: 1, zeit: 1, taler: 1.25, ring: true },
  { name: 'Schwer', text: 'Knappe Uhr, harte Roboter, kein Landering. Über die Hälfte mehr Taler', schaden: 1.5, zeit: 0.82, taler: 1.6, ring: false },
];
export type Stand = {
  begonnen: boolean; geschichte: number; xp: number; taler: number; schwer: Schwere; blaetter: string[]; seiten: string[]; aussichten: string[]; rennen: Record<string, number>; spruenge: Record<string, number>; kueren: Record<string, number>; /** Beste einzelne Kür. */ kuer: number; ereignisse: number; gegessen: number;
  faehig: FaehigkeitId[]; besitz: string[]; an: Garderobe; zeit: number; musik: number; effekte: number; blick: number;
};
export const STAND_NEU: Stand = { begonnen: false, geschichte: 0, xp: 0, taler: 0, schwer: 1, blaetter: [], seiten: [], aussichten: [], rennen: {}, spruenge: {}, kueren: {}, kuer: 0, ereignisse: 0, gegessen: 0, faehig: [], besitz: [], an: GARDEROBE_NEU, zeit: 0.32, musik: 0.6, effekte: 0.8, blick: 1 };

// --- Was man sich verdienen kann ---
const zaehle = (r: Record<string, number>, ab: number) => Object.values(r).filter((n) => n >= ab).length;
export const GEWINNE: Record<Gewinn, { text: string; frei: (s: Stand) => boolean }> = {
  kapitel2: { text: 'Schaffe „Erst mal eine Bratwurst“', frei: (s) => s.geschichte >= 2 }, kapitel5: { text: 'Schaffe „Höhenangst am Schloss“', frei: (s) => s.geschichte >= 6 }, ende: { text: 'Beende die Geschichte', frei: (s) => s.geschichte >= GESCHICHTE.length },
  blatt15: { text: 'Finde 15 Ginkgoblätter', frei: (s) => s.blaetter.length >= 15 }, blatt30: { text: 'Finde 30 Ginkgoblätter', frei: (s) => s.blaetter.length >= 30 }, blatt50: { text: 'Finde alle 50 Ginkgoblätter', frei: (s) => s.blaetter.length >= BLAETTER.length },
  seiten: { text: 'Finde alle 8 Seiten', frei: (s) => s.seiten.length >= SEITEN.length }, sprung8: { text: 'Schaffe 8 Sprungproben', frei: (s) => zaehle(s.spruenge, 1) >= 8 }, sprungGold: { text: 'Drei Sterne bei 5 Sprungproben', frei: (s) => zaehle(s.spruenge, 3) >= 5 },
  kuer4: { text: 'Drei Sterne bei 4 Küren', frei: (s) => zaehle(s.kueren, 3) >= 4 },
  rennGold: { text: 'Hol Gold in 3 Rennen', frei: (s) => zaehle(s.rennen, 3) >= 3 }, aussicht: { text: 'Besuche alle 6 Aussichten', frei: (s) => s.aussichten.length >= AUSSICHTEN.length },
};
export const gehoert = (s: Stand, q: Stueck) => (q.fuer ? GEWINNE[q.fuer].frei(s) : !q.preis || s.besitz.includes(q.id));
export const kaufbar = (s: Stand, q: Stueck) => !gehoert(s, q) && !q.fuer && s.taler >= (q.preis ?? 0);
export const kaufen = (s: Stand, q: Stueck): Stand => (kaufbar(s, q) ? { ...s, taler: s.taler - q.preis!, besitz: [...s.besitz, q.id], an: { ...s.an, [q.platz]: q.id } } : s);
export const anziehen = (s: Stand, q: Stueck): Stand => (gehoert(s, q) ? { ...s, an: { ...s.an, [q.platz]: q.id } } : s);
export const outfitVon = (s: Stand): Outfit => outfitAus(s.an);
export const neuGewonnen = (alt: Stand, neu: Stand) => KLEIDER.filter((q) => q.fuer && gehoert(neu, q) && !gehoert(alt, q));

/** Stufe n kostet 150 + 60 · (n − 1) Punkte. */
export function stufe(xp: number): { stufe: number; rest: number; braucht: number } {
  let [n, r] = [1, Math.max(0, xp)];
  while (r >= 150 + 60 * (n - 1)) { r -= 150 + 60 * (n - 1); n++; }
  return { stufe: n, rest: r, braucht: 150 + 60 * (n - 1) };
}
export const punkteFrei = (s: Stand) => stufe(s.xp).stufe - 1 - s.faehig.length;
export const lernbar = (s: Stand, id: FaehigkeitId) => !s.faehig.includes(id) && punkteFrei(s) > 0 && stufe(s.xp).stufe >= FAEHIGKEITEN.find((q) => q.id === id)!.ab;
/** Eine Bratwurst macht schnell, ein Eis macht leicht. Beides hält eine Weile vor. */
export type Bissen = { art: 'wurst' | 'eis'; rest: number };
export const BISSEN_LANG = 60;
export const koennen = (s: Stand, b: Bissen | null = null): Koennen => ({ ...ANFANG, sprung: (s.faehig.includes('sprung') ? 1.28 : 1) * (b?.art === 'eis' ? 1.2 : 1), luft: (s.faehig.includes('luft') ? 1.5 : 1) * (b?.art === 'eis' ? 1.2 : 1), luftspruenge: s.faehig.includes('dreifach') ? 2 : 1, wand: s.faehig.includes('wand') ? 1.33 : 1, tempo: (s.faehig.includes('tempo') ? 1.2 : 1) * (b?.art === 'wurst' ? 1.15 : 1) });
export const lebenMax = (s: Stand) => (s.faehig.includes('leben') ? 140 : 100);
/** 3 = Gold, 2 = Silber, 1 = Bronze. */
export const medaille = (gold: number, zeit: number) => (zeit <= gold ? 3 : zeit <= gold * 1.3 ? 2 : 1);

export function standBereinigen(roh: unknown): Stand {
  const q = (typeof roh === 'object' && roh ? roh : {}) as Partial<Record<keyof Stand, unknown>>;
  const zahl = (n: unknown, bis: number, sonst: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(bis, n)) : sonst);
  const liste = (l: unknown, erlaubt: readonly string[]) => (Array.isArray(l) ? erlaubt.filter((id) => l.includes(id)) : []);
  const wertung = (o: unknown, ids: readonly string[]) => Object.fromEntries(ids.flatMap((id) => { const n = (o as Record<string, unknown> | undefined)?.[id]; return typeof n === 'number' && n >= 1 && n <= 3 ? [[id, Math.floor(n)]] : []; }));
  const s: Stand = {
    begonnen: q.begonnen === true, geschichte: Math.floor(zahl(q.geschichte, GESCHICHTE.length, 0)), xp: Math.floor(zahl(q.xp, 1e6, 0)), taler: Math.floor(zahl(q.taler, 1e6, 0)), schwer: Math.round(zahl(q.schwer, 2, 1)) as Schwere,
    blaetter: liste(q.blaetter, BLAETTER.map((k) => k.id)), seiten: liste(q.seiten, SEITEN.map((k) => k.id)), aussichten: liste(q.aussichten, AUSSICHTEN.map((k) => k.id)), rennen: wertung(q.rennen, RENNEN.map((r) => r.id)), spruenge: wertung(q.spruenge, SPRUENGE.map((r) => r.id)), kueren: wertung(q.kueren, KUEREN.map((r) => r.id)), kuer: Math.floor(zahl(q.kuer, 1e6, 0)),
    ereignisse: Math.floor(zahl(q.ereignisse, 1e6, 0)), gegessen: Math.floor(zahl(q.gegessen, 1e6, 0)), faehig: liste(q.faehig, FAEHIGKEITEN.map((f) => f.id)) as FaehigkeitId[], besitz: liste(q.besitz, KLEIDER.filter((k) => k.preis).map((k) => k.id)), an: { ...GARDEROBE_NEU },
    zeit: zahl(q.zeit, 1, STAND_NEU.zeit), musik: zahl(q.musik, 1, STAND_NEU.musik), effekte: zahl(q.effekte, 1, STAND_NEU.effekte), blick: zahl(q.blick, 2, 1),
  };
  // Mehr Fähigkeiten als Punkte gibt es nicht, und getragen wird nur, was einem gehört.
  s.faehig = s.faehig.slice(0, Math.max(0, stufe(s.xp).stufe - 1));
  for (const p of Object.keys(GARDEROBE_NEU) as Platz[]) { const id = (q.an as Record<string, unknown> | undefined)?.[p]; const k = KLEIDER.find((w) => w.platz === p && w.id === id); if (k && gehoert(s, k)) s.an[p] = k.id; }
  return s;
}
