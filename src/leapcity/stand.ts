import { GESCHICHTE } from './auftrag';
import { ANFANG, type Koennen } from './bewegung';
import { GARDEROBE_NEU, KLEIDER, outfitAus, type Garderobe, type Gewinn, type Outfit, type Platz, type Stueck } from './kleider';
import { AUSSICHTEN, BLAETTER, KUEREN, RENNEN, SEITEN, SPRUENGE } from './orte';
import type { RadWerte } from './rad';
import { RADGESCHICHTE } from './radgeschichte';
import { KAPPEN, LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN } from './radorte';
import { HELME, LACKE, RAEDER, helm, modell, type Radmodell } from './raeder';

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
/** Alles, was zum Trial-Rad gehört. `faehrt`: Beim letzten Mal war Flo mit dem Rad unterwegs. */
export type Radstand = { faehrt: boolean; kapitel: number; sektionen: Record<string, number>; linien: Record<string, number>; rennen: Record<string, number>; shows: Record<string, number>; kappen: string[]; show: number; besitz: string[]; modell: string; lack: string; helm: string };
export const RADSTAND_NEU: Radstand = { faehrt: false, kapitel: 0, sektionen: {}, linien: {}, rennen: {}, shows: {}, kappen: [], show: 0, besitz: [], modell: 'twenty', lack: 'nacht', helm: 'schwarz' };
/** Drei Stufen, jederzeit umschaltbar. Schwer bringt mehr Taler, dafür trifft jeder Roboter härter und kein Ring zeigt die Landung. */
export type Schwere = 0 | 1 | 2;
export const SCHWEREN: readonly { name: string; text: string; schaden: number; zeit: number; taler: number; ring: boolean }[] = [
  { name: 'Leicht', text: 'Mehr Zeit, schwache Roboter, Landering an', schaden: 0.6, zeit: 1.4, taler: 1, ring: true },
  { name: 'Mittel', text: 'So ist es gedacht. Ein Viertel mehr Taler', schaden: 1, zeit: 1, taler: 1.25, ring: true },
  { name: 'Schwer', text: 'Knappe Uhr, harte Roboter, kein Landering. Über die Hälfte mehr Taler', schaden: 1.5, zeit: 0.82, taler: 1.6, ring: false },
];
export type Stand = {
  begonnen: boolean; geschichte: number; xp: number; taler: number; schwer: Schwere; blaetter: string[]; seiten: string[]; aussichten: string[]; rennen: Record<string, number>; spruenge: Record<string, number>; kueren: Record<string, number>; /** Beste einzelne Kür. */ kuer: number; ereignisse: number; gegessen: number;
  faehig: FaehigkeitId[]; besitz: string[]; an: Garderobe; /** Seit Flos neuem Aussehen 2: Sonst käme die alte Ausstattung nie wieder in Frage. */ look: 2; zeit: number; musik: number; effekte: number; blick: number; rad: Radstand;
};
/** Flos Ausstattung aus der ersten Fassung. */
const ERSTE: Garderobe = { oben: 'o-tee', hose: 'h-weit', schuh: 's-weiss', kopf: 'k-cap', ruck: 'r-ohne' };
export const STAND_NEU: Stand = { look: 2, begonnen: false, geschichte: 0, xp: 0, taler: 0, schwer: 1, blaetter: [], seiten: [], aussichten: [], rennen: {}, spruenge: {}, kueren: {}, kuer: 0, ereignisse: 0, gegessen: 0, faehig: [], besitz: [], an: GARDEROBE_NEU, zeit: 0.32, musik: 0.6, effekte: 0.8, blick: 1, rad: RADSTAND_NEU };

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
/** Auf dem Rad kommt die Kappe in den Rucksack und der Helm auf den Kopf. */
export const radOutfit = (s: Stand, id = s.rad.helm): Outfit => { const h = helm(id); return { ...outfitAus(s.an), kopf: 'radhelm', kopfton: h.farbe, kopf2: h.zwei }; };

// --- Garage ---
export type Garagenteil = { art: 'rad' | 'lack' | 'helm'; id: string };
const teilVon = (q: Garagenteil) => (q.art === 'rad' ? RAEDER : q.art === 'lack' ? LACKE : HELME).find((w) => w.id === q.id)! as { id: string; preis?: number };
export const RADGEWINNE = { geschichte: { text: 'Beende die Nacht der Räder', frei: (r: Radstand) => r.kapitel >= RADGESCHICHTE.length }, null: { text: 'Null Fehler in allen 8 Sektionen', frei: (r: Radstand) => zaehle(r.sektionen, 3) >= SEKTIONEN.length } } as const;
export const radGehoert = (s: Stand, q: Garagenteil): boolean => { const w = teilVon(q); const fuer = q.art === 'rad' ? (w as Radmodell).fuer : undefined; return fuer ? RADGEWINNE[fuer].frei(s.rad) : q.art === 'lack' && q.id === 'gold' && RADGEWINNE.null.frei(s.rad) ? true : !w.preis || s.rad.besitz.includes(`${q.art}-${q.id}`); };
export const radKaufbar = (s: Stand, q: Garagenteil) => { const w = teilVon(q); return !radGehoert(s, q) && !!w.preis && s.taler >= w.preis; };
/** Ein neues Rad kommt in seinem eigenen Lack; umlackieren darf man es danach. */
export const radNehmen = (s: Stand, q: Garagenteil): Stand => { const l = q.art === 'rad' ? modell(q.id).lack : null; return { ...s, rad: { ...s.rad, [q.art === 'rad' ? 'modell' : q.art]: q.id, ...(l && q.id !== s.rad.modell && radGehoert(s, { art: 'lack', id: l }) ? { lack: l } : {}) } }; };
export const radKaufen = (s: Stand, q: Garagenteil): Stand => (radGehoert(s, q) ? radNehmen(s, q) : radKaufbar(s, q) ? radNehmen({ ...s, taler: s.taler - teilVon(q).preis!, rad: { ...s.rad, besitz: [...s.rad.besitz, `${q.art}-${q.id}`] } }, q) : s);
/** Was das Rad kann: das Modell, dazu was Flo gelernt und gegessen hat. */
export const radWerte = (s: Stand, b: Bissen | null = null): RadWerte => { const w = modell(s.rad.modell).werte; return { ...w, sprung: w.sprung * (s.faehig.includes('sprung') ? 1.1 : 1) * (b?.art === 'eis' ? 1.12 : 1), wendig: w.wendig * (s.faehig.includes('luft') ? 1.2 : 1), tempo: w.tempo * (s.faehig.includes('tempo') ? 1.08 : 1) * (b?.art === 'wurst' ? 1.12 : 1) }; };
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

function radBereinigen(roh: unknown, zahl: (n: unknown, bis: number, sonst: number) => number, liste: (l: unknown, e: readonly string[]) => string[], wertung: (o: unknown, ids: readonly string[]) => Record<string, number>): Radstand {
  const q = (typeof roh === 'object' && roh ? roh : {}) as Partial<Record<keyof Radstand, unknown>>;
  const alleTeile = [...RAEDER.map((w) => ({ art: 'rad', w })), ...LACKE.map((w) => ({ art: 'lack', w })), ...HELME.map((w) => ({ art: 'helm', w }))];
  return { faehrt: q.faehrt === true, kapitel: Math.floor(zahl(q.kapitel, RADGESCHICHTE.length, 0)), sektionen: wertung(q.sektionen, SEKTIONEN.map((w) => w.id)), linien: wertung(q.linien, LINIEN.map((w) => w.id)), rennen: wertung(q.rennen, RADRENNEN.map((w) => w.id)), shows: wertung(q.shows, RADSHOWS.map((w) => w.id)), kappen: liste(q.kappen, KAPPEN.map((w) => w.id)), show: Math.floor(zahl(q.show, 1e6, 0)), besitz: liste(q.besitz, alleTeile.filter((w) => (w.w as { preis?: number }).preis).map((w) => `${w.art}-${w.w.id}`)), modell: 'twenty', lack: 'nacht', helm: 'schwarz' };
}
export function standBereinigen(roh: unknown): Stand {
  const q = (typeof roh === 'object' && roh ? roh : {}) as Partial<Record<keyof Stand, unknown>>;
  const zahl = (n: unknown, bis: number, sonst: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(bis, n)) : sonst);
  const liste = (l: unknown, erlaubt: readonly string[]) => (Array.isArray(l) ? erlaubt.filter((id) => l.includes(id)) : []);
  const wertung = (o: unknown, ids: readonly string[]) => Object.fromEntries(ids.flatMap((id) => { const n = (o as Record<string, unknown> | undefined)?.[id]; return typeof n === 'number' && n >= 1 && n <= 3 ? [[id, Math.floor(n)]] : []; }));
  const s: Stand = {
    look: 2, begonnen: q.begonnen === true, geschichte: Math.floor(zahl(q.geschichte, GESCHICHTE.length, 0)), xp: Math.floor(zahl(q.xp, 1e6, 0)), taler: Math.floor(zahl(q.taler, 1e6, 0)), schwer: Math.round(zahl(q.schwer, 2, 1)) as Schwere,
    blaetter: liste(q.blaetter, BLAETTER.map((k) => k.id)), seiten: liste(q.seiten, SEITEN.map((k) => k.id)), aussichten: liste(q.aussichten, AUSSICHTEN.map((k) => k.id)), rennen: wertung(q.rennen, RENNEN.map((r) => r.id)), spruenge: wertung(q.spruenge, SPRUENGE.map((r) => r.id)), kueren: wertung(q.kueren, KUEREN.map((r) => r.id)), kuer: Math.floor(zahl(q.kuer, 1e6, 0)),
    ereignisse: Math.floor(zahl(q.ereignisse, 1e6, 0)), gegessen: Math.floor(zahl(q.gegessen, 1e6, 0)), faehig: liste(q.faehig, FAEHIGKEITEN.map((f) => f.id)) as FaehigkeitId[], besitz: liste(q.besitz, KLEIDER.filter((k) => k.preis).map((k) => k.id)), an: { ...GARDEROBE_NEU },
    zeit: zahl(q.zeit, 1, STAND_NEU.zeit), musik: zahl(q.musik, 1, STAND_NEU.musik), effekte: zahl(q.effekte, 1, STAND_NEU.effekte), blick: zahl(q.blick, 2, 1), rad: radBereinigen(q.rad, zahl, liste, wertung),
  };
  // Mehr Fähigkeiten als Punkte gibt es nicht, und getragen wird nur, was einem gehört.
  s.faehig = s.faehig.slice(0, Math.max(0, stufe(s.xp).stufe - 1));
  for (const p of Object.keys(GARDEROBE_NEU) as Platz[]) { const id = (q.an as Record<string, unknown> | undefined)?.[p]; const k = KLEIDER.find((w) => w.platz === p && w.id === id); if (k && gehoert(s, k)) s.an[p] = k.id; }
  // Wer noch die allererste Ausstattung trug, bekommt die neue. Wer sich selbst angezogen hat, behält seine Sachen.
  if (q.look !== 2 && (Object.keys(ERSTE) as Platz[]).every((p) => s.an[p] === ERSTE[p])) s.an = { ...GARDEROBE_NEU };
  const g = q.rad as Partial<Record<string, unknown>> | undefined;
  for (const [art, feld] of [['rad', 'modell'], ['lack', 'lack'], ['helm', 'helm']] as const) { const id = g?.[feld]; if (typeof id === 'string' && (art === 'rad' ? RAEDER : art === 'lack' ? LACKE : HELME).some((w) => w.id === id) && radGehoert(s, { art, id })) s.rad[feld] = id; }
  return s;
}
