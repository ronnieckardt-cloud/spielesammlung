import { TARNUNGEN, TARN_IDS, type TarnId } from './versteck';
import { GESCHICHTE } from './auftrag';
import { ANFANG, type Koennen } from './bewegung';
import { FAELLE } from './faelle';
import { EINSAETZE, ERSTER_FUNK, SPAETER } from './einsaetze';
import { GROSSEINSAETZE, grossVon } from './grosseinsaetze';
import { ENDLOS_TRUPPEN, KAEMPFE } from './kampfmodus';
import { AUSBAU_NEU, BLASTER, STUFEN_MAX, TINTEN, type Ausbau, type AusbauId, type BlasterId, type TinteId } from './blaster';
import { KRAEFTE, WAFFEN, type KraftId, type WaffeId } from './gauner';
import { GARDEROBE_NEU, KLEIDER, outfitAus, type Garderobe, type Gewinn, type Outfit, type Platz, type Stueck } from './kleider';
import { AUSSICHTEN, BLAETTER, KUEREN, RENNEN, SEITEN, SPRUENGE } from './orte';
import { HAUSMISSIONEN } from './hausmission';
import { MINISPIELE } from './minispiele';
import { WASSERMISSIONEN } from './wassermission';
import { BILANZ, ERFOLGE, VERLAUF_LANG, type Bilanz, type Eintrag } from './erfolge';
import { SCHAETZE } from './raeume';
import { HEUTE_LEER, type Heute } from './heute';
import { PARCOURS } from './parkour';
import { LAVA, PROBEN, RADPROBEN, RIVALEN, ZURUFE } from './proben';
import type { RadWerte } from './rad';
import { RADGESCHICHTE } from './radgeschichte';
import { KAPPEN, LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN } from './radorte';
import { HELME, LACKE, RAEDER, helm, modell, type Radmodell } from './raeder';
import { RADTEILE, TEILE_SERIE, TEILPLAETZE, istTeilplatz, mitTeilen, radteil, type Teile, type Teilplatz } from './radteile';

/** Spielstand, Stufen, Fähigkeiten, Taler — rein. Alles Gespeicherte geht durch `standBereinigen`. */
export type FaehigkeitId = 'luft' | 'ueber' | 'sprung' | 'rolle' | 'wand' | 'zug' | 'tempo' | 'dreifach' | 'fluss';
export const FAEHIGKEITEN: readonly { id: FaehigkeitId; name: string; text: string; ab: number }[] = [
  { id: 'sprung', name: 'Stärkere Federn', text: 'Alle Sprünge gehen höher und weiter', ab: 2 },
  { id: 'luft', name: 'Wendig', text: 'Mehr Kontrolle in der Luft', ab: 2 },
  { id: 'ueber', name: 'Fliegende Hände', text: 'Jede Überwindung im Stil macht dich noch schneller', ab: 3 },
  { id: 'wand', name: 'Griffige Sohlen', text: 'Du kletterst ein Drittel schneller', ab: 3 },
  { id: 'rolle', name: 'Katzenpfoten', text: 'Für ROLLE hast du viel mehr Zeit', ab: 4 },
  { id: 'zug', name: 'Starke Arme', text: 'An der Kante bist du doppelt so schnell oben', ab: 4 },
  { id: 'tempo', name: 'Schnelle Beine', text: 'Du läufst schneller', ab: 5 },
  { id: 'dreifach', name: 'Dreifachsprung', text: 'Noch ein Sprung in der Luft', ab: 6 },
  { id: 'fluss', name: 'Zweite Luft', text: 'Dein Schwung hält doppelt so lange', ab: 7 },
];
/** Alles, was zum Trial-Rad gehört. `faehrt`: Beim letzten Mal war Flo mit dem Rad unterwegs. */
export type Radstand = { faehrt: boolean; kapitel: number; sektionen: Record<string, number>; linien: Record<string, number>; rennen: Record<string, number>; shows: Record<string, number>; proben: string[]; zurufe: Record<string, number>; kappen: string[]; show: number; besitz: string[]; modell: string; lack: string; helm: string; /** Was am Rad angebaut ist. */ teile: Teile };
export const RADSTAND_NEU: Radstand = { faehrt: false, kapitel: 0, sektionen: {}, linien: {}, rennen: {}, shows: {}, proben: [], zurufe: {}, kappen: [], show: 0, besitz: [], modell: 'twenty', lack: 'nacht', helm: 'schwarz', teile: TEILE_SERIE };
/** Drei Stufen, jederzeit umschaltbar. Schwer bringt mehr Taler, dafür ist die Uhr knapp und kein Ring zeigt die Landung. */
export type Schwere = 0 | 1 | 2;
export const SCHWEREN: readonly { name: string; text: string; zeit: number; taler: number; ring: boolean }[] = [
  { name: 'Leicht', text: 'Mehr Zeit, Landering an, und Flo rollt von selbst ab', zeit: 1.4, taler: 1, ring: true },
  { name: 'Mittel', text: 'So ist es gedacht. Ein Viertel mehr Taler', zeit: 1, taler: 1.25, ring: true },
  { name: 'Schwer', text: 'Knappe Uhr, kein Landering. Über die Hälfte mehr Taler', zeit: 0.82, taler: 1.6, ring: false },
];
export type Stand = {
  /** Kennung dieses Durchgangs, welche Durchgänge er ersetzt, und wann zuletzt gespeichert wurde (siehe `sicherung.ts`). */
  spiel: string; ersetzt: string[]; stempel: number;
  begonnen: boolean; geschichte: number; xp: number; taler: number; schwer: Schwere; blaetter: string[]; seiten: string[]; aussichten: string[]; rennen: Record<string, number>; spruenge: Record<string, number>; kueren: Record<string, number>; proben: string[]; lava: Record<string, number>; /** Medaillen auf den sechs Parcours. */ parcours: Record<string, number>; /** Gewonnene F-L-O-H-Duelle. */ duelle: string[]; heute: Heute; /** Beste einzelne Kür. */ kuer: number; ereignisse: number; /** Wie viele Ereignisse und Banden schon gekommen sind: Auch nach einem Neustart geht es mit etwas Neuem weiter. */ ereignisNr: number; bandeNr: number; gegessen: number;
  /** Gelöste Fälle der Kommissarin. */ faelle: string[]; /** Kampfmodus: Sterne je Kampf und die meisten Truppen in „Immer weiter“. */ kaempfe: Record<string, number>; truppen: number; /** Tims Einsätze, wie lange insgesamt gespielt wurde, und ab wann er sich wieder meldet (beides Sekunden). */ einsaetze: string[]; spielzeit: number; funk: number; /** Großeinsätze insgesamt, auch wiederholte, und wo man mittendrin aufgehört hat. */ grosse: number; teil: { id: string; stufe: number } | null; /** Der Vorspann läuft nur beim allerersten Mal. */ film: boolean; /** Geschaffte Aufgaben in den Häusern, und was man dort entdeckt hat. */ haeuser: string[]; schaetze: string[]; /** Rund ums Wasser: Sterne je Aufgabe, eine Geschichte zählt drei. */ wasser: Record<string, number>; /** Was im Rucksack steckt, und was davon in der Hand. */ waffen: WaffeId[]; waffe: WaffeId; /** Gekaufte Kräfte und die eine, die gerade dabei ist. */ kraefte: KraftId[]; kraft: KraftId; /** Waffenmodus: an ab Werk, in den Optionen auszuschalten. Dazu alles aus dem Laden. */ schiessen: boolean; blaster: BlasterId[]; blasterAn: BlasterId; ausbau: Ausbau; tinten: TinteId[]; tinte: TinteId; drohne: boolean; /** Verkleidungen fürs Versteckspiel, und welche gerade gewählt ist. */ tarnungen: TarnId[]; tarnung: TarnId; /** Erfolge, für die es schon Taler gab. Dazu Bestwerte je Aufgabe, was zuletzt war, und alles zusammengezählt. */ erfolge: string[]; rekorde: Record<string, number>; verlauf: Eintrag[]; bilanz: Bilanz; faehig: FaehigkeitId[]; besitz: string[]; an: Garderobe; /** Seit Flos neuem Aussehen 2: Sonst käme die alte Ausstattung nie wieder in Frage. */ look: 2; zeit: number; musik: number; effekte: number; blick: number; rad: Radstand;
};
/** Flos Ausstattung aus der ersten Fassung. */
const ERSTE: Garderobe = { oben: 'o-tee', hose: 'h-weit', schuh: 's-weiss', kopf: 'k-cap', ruck: 'r-ohne' };
export const STAND_NEU: Stand = { spiel: 'erstes', ersetzt: [], stempel: 0, look: 2, begonnen: false, geschichte: 0, xp: 0, taler: 0, schwer: 1, blaetter: [], seiten: [], aussichten: [], rennen: {}, spruenge: {}, kueren: {}, faelle: [], kaempfe: {}, truppen: 0, einsaetze: [], spielzeit: 0, funk: ERSTER_FUNK, grosse: 0, teil: null, film: false, haeuser: [], schaetze: [], wasser: {}, waffen: [], waffe: 'faust', kraefte: [], kraft: 'wirbel', schiessen: true, blaster: [], blasterAn: 'klecks', ausbau: AUSBAU_NEU, tinten: [], tinte: 'orange', drohne: false, tarnungen: [], tarnung: 'busch', proben: [], lava: {}, parcours: {}, duelle: [], heute: HEUTE_LEER, kuer: 0, ereignisse: 0, ereignisNr: 0, bandeNr: 0, gegessen: 0, erfolge: [], rekorde: {}, verlauf: [], bilanz: {}, faehig: [], besitz: [], an: GARDEROBE_NEU, zeit: 0.32, musik: 0.6, effekte: 0.8, blick: 1, rad: RADSTAND_NEU };

// --- Was man sich verdienen kann ---
const zaehle = (r: Record<string, number>, ab: number) => Object.values(r).filter((n) => n >= ab).length;
export const GEWINNE: Record<Gewinn, { text: string; frei: (s: Stand) => boolean }> = {
  kapitel2: { text: 'Schaffe „Erst mal eine Bratwurst“', frei: (s) => s.geschichte >= 2 }, kapitel5: { text: 'Schaffe „Höhenangst am Schloss“', frei: (s) => s.geschichte >= 6 }, ende: { text: 'Beende die Geschichte', frei: (s) => s.geschichte >= GESCHICHTE.length },
  blatt15: { text: 'Finde 15 Ginkgoblätter', frei: (s) => s.blaetter.length >= 15 }, blatt30: { text: 'Finde 30 Ginkgoblätter', frei: (s) => s.blaetter.length >= 30 }, blatt50: { text: 'Finde 50 Ginkgoblätter', frei: (s) => s.blaetter.length >= 50 },
  seiten: { text: 'Finde alle 8 Seiten', frei: (s) => s.seiten.length >= SEITEN.length }, sprung8: { text: 'Schaffe 8 Sprungproben', frei: (s) => zaehle(s.spruenge, 1) >= 8 }, sprungGold: { text: 'Drei Sterne bei 5 Sprungproben', frei: (s) => zaehle(s.spruenge, 3) >= 5 },
  parcoursGold: { text: 'Hol Gold auf 4 Parcours', frei: (s) => zaehle(s.parcours, 3) >= 4 },
  flohAlle: { text: 'Gewinne alle 4 F-L-O-H-Duelle', frei: (s) => s.duelle.length >= RIVALEN.length }, probenAlle: { text: 'Schaffe alle 12 Trickproben', frei: (s) => s.proben.length >= PROBEN.length }, lava8: { text: 'Lauf alle 8 Lavawege', frei: (s) => Object.keys(s.lava).length >= LAVA.length },
  kuer4: { text: 'Drei Sterne bei 4 Küren', frei: (s) => zaehle(s.kueren, 3) >= 4 },
  rennGold: { text: 'Hol Gold in 3 Rennen', frei: (s) => zaehle(s.rennen, 3) >= 3 }, aussicht: { text: 'Besuche alle 10 Aussichten', frei: (s) => s.aussichten.length >= AUSSICHTEN.length },
};
export const gehoert = (s: Stand, q: Stueck) => (q.fuer ? GEWINNE[q.fuer].frei(s) : !q.preis || s.besitz.includes(q.id));
export const kaufbar = (s: Stand, q: Stueck) => !gehoert(s, q) && !q.fuer && s.taler >= (q.preis ?? 0);
export const kaufen = (s: Stand, q: Stueck): Stand => (kaufbar(s, q) ? { ...s, taler: s.taler - q.preis!, besitz: [...s.besitz, q.id], an: { ...s.an, [q.platz]: q.id } } : s);
export const anziehen = (s: Stand, q: Stueck): Stand => (gehoert(s, q) ? { ...s, an: { ...s.an, [q.platz]: q.id } } : s);
export const outfitVon = (s: Stand): Outfit => outfitAus(s.an);
/** Auf dem Rad kommt die Kappe in den Rucksack und der Helm auf den Kopf. */
export const radOutfit = (s: Stand, id = s.rad.helm): Outfit => { const h = helm(id); return { ...outfitAus(s.an), kopf: 'radhelm', kopfton: h.farbe, kopf2: h.zwei }; };

// --- Garage ---
export type Garagenteil = { art: 'rad' | 'lack' | 'helm' | Teilplatz; id: string };
const teilVon = (q: Garagenteil) => istTeilplatz(q.art) ? radteil(q.art, q.id) : (q.art === 'rad' ? RAEDER : q.art === 'lack' ? LACKE : HELME).find((w) => w.id === q.id)! as { id: string; preis?: number };
export const RADGEWINNE = { geschichte: { text: 'Beende die Nacht der Räder', frei: (r: Radstand) => r.kapitel >= RADGESCHICHTE.length }, null: { text: 'Null Fehler in allen 8 Sektionen', frei: (r: Radstand) => zaehle(r.sektionen, 3) >= SEKTIONEN.length } } as const;
export const radGehoert = (s: Stand, q: Garagenteil): boolean => { const w = teilVon(q); const fuer = q.art === 'rad' ? (w as Radmodell).fuer : undefined; return fuer ? RADGEWINNE[fuer].frei(s.rad) : q.art === 'lack' && q.id === 'gold' && RADGEWINNE.null.frei(s.rad) ? true : !w.preis || s.rad.besitz.includes(`${q.art}-${q.id}`); };
export const radKaufbar = (s: Stand, q: Garagenteil) => { const w = teilVon(q); return !radGehoert(s, q) && !!w.preis && s.taler >= w.preis; };
/** Ein neues Rad kommt in seinem eigenen Lack; umlackieren darf man es danach. */
export const radNehmen = (s: Stand, q: Garagenteil): Stand => { if (istTeilplatz(q.art)) return { ...s, rad: { ...s.rad, teile: { ...s.rad.teile, [q.art]: q.id } } }; const l = q.art === 'rad' ? modell(q.id).lack : null; return { ...s, rad: { ...s.rad, [q.art === 'rad' ? 'modell' : q.art]: q.id, ...(l && q.id !== s.rad.modell && radGehoert(s, { art: 'lack', id: l }) ? { lack: l } : {}) } }; };
export const radKaufen = (s: Stand, q: Garagenteil): Stand => (radGehoert(s, q) ? radNehmen(s, q) : radKaufbar(s, q) ? radNehmen({ ...s, taler: s.taler - teilVon(q).preis!, rad: { ...s.rad, besitz: [...s.rad.besitz, `${q.art}-${q.id}`] } }, q) : s);
/** Was das Rad kann: das Modell und seine Teile, dazu was Flo gelernt und gegessen hat. */
export const radWerte = (s: Stand, b: Bissen | null = null): RadWerte => { const w = mitTeilen(modell(s.rad.modell).werte, s.rad.teile); return { ...w, sprung: w.sprung * (s.faehig.includes('sprung') ? 1.1 : 1) * (b?.art === 'eis' ? 1.12 : 1), wendig: w.wendig * (s.faehig.includes('luft') ? 1.2 : 1), tempo: w.tempo * (s.faehig.includes('tempo') ? 1.08 : 1) * (b?.art === 'wurst' ? 1.12 : 1) }; };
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
export const koennen = (s: Stand, b: Bissen | null = null): Koennen => ({ ...ANFANG, sprung: (s.faehig.includes('sprung') ? 1.28 : 1) * (b?.art === 'eis' ? 1.2 : 1), luft: (s.faehig.includes('luft') ? 1.5 : 1) * (b?.art === 'eis' ? 1.2 : 1), luftspruenge: s.faehig.includes('dreifach') ? 2 : 1, wand: s.faehig.includes('wand') ? 1.33 : 1, tempo: (s.faehig.includes('tempo') ? 1.2 : 1) * (b?.art === 'wurst' ? 1.15 : 1), stil: s.faehig.includes('ueber') ? 1.14 : 1, rolle: s.faehig.includes('rolle') ? 1.7 : 1, zug: s.faehig.includes('zug') ? 1.9 : 1, fluss: s.faehig.includes('fluss') ? 2 : 1 });
/** 3 = Gold, 2 = Silber, 1 = Bronze. */
export const medaille = (gold: number, zeit: number) => (zeit <= gold ? 3 : zeit <= gold * 1.3 ? 2 : 1);

function radBereinigen(roh: unknown, zahl: (n: unknown, bis: number, sonst: number) => number, liste: (l: unknown, e: readonly string[]) => string[], wertung: (o: unknown, ids: readonly string[]) => Record<string, number>): Radstand {
  const q = (typeof roh === 'object' && roh ? roh : {}) as Partial<Record<keyof Radstand, unknown>>;
  const alleTeile = [...RAEDER.map((w) => ({ art: 'rad', w })), ...LACKE.map((w) => ({ art: 'lack', w })), ...HELME.map((w) => ({ art: 'helm', w })), ...RADTEILE.map((w) => ({ art: w.platz, w }))];
  return { faehrt: q.faehrt === true, kapitel: Math.floor(zahl(q.kapitel, RADGESCHICHTE.length, 0)), sektionen: wertung(q.sektionen, SEKTIONEN.map((w) => w.id)), linien: wertung(q.linien, LINIEN.map((w) => w.id)), rennen: wertung(q.rennen, RADRENNEN.map((w) => w.id)), shows: wertung(q.shows, RADSHOWS.map((w) => w.id)), proben: liste(q.proben, RADPROBEN.map((w) => w.id)), zurufe: wertung(q.zurufe, ZURUFE.map((w) => w.id)), kappen: liste(q.kappen, KAPPEN.map((w) => w.id)), show: Math.floor(zahl(q.show, 1e6, 0)), besitz: liste(q.besitz, alleTeile.filter((w) => (w.w as { preis?: number }).preis).map((w) => `${w.art}-${w.w.id}`)), modell: 'twenty', lack: 'nacht', helm: 'schwarz', teile: { ...TEILE_SERIE } };
}
const heuteLesen = (o: unknown): Heute => { const q = o as Partial<Heute> | undefined; return typeof q?.tag === 'string' && /^\d{4}-\d\d-\d\d$/.test(q.tag) && Array.isArray(q.zahlen) && q.zahlen.length === 3 && q.zahlen.every((n) => typeof n === 'number' && n >= 0 && n < 1e6) ? { tag: q.tag, zahlen: [...q.zahlen] as Heute['zahlen'] } : HEUTE_LEER; };
/** Wer schon vor Tims erstem Funkspruch lange gespielt hat, wartet nicht noch einmal eine Viertelstunde. */
function einsaetzeLesen(q: Partial<Record<keyof Stand, unknown>>, liste: (l: unknown, e: readonly string[]) => string[], zahl: (n: unknown, bis: number, sonst: number) => number): Pick<Stand, 'einsaetze' | 'spielzeit' | 'funk' | 'grosse' | 'teil'> {
  const alt = q.spielzeit === undefined && zahl(q.xp, 1e6, 0) > 250 ? ERSTER_FUNK - 45 : 0;
  const spielzeit = Math.floor(zahl(q.spielzeit, 1e8, alt));
  const t = q.teil as Partial<{ id: unknown; stufe: unknown }> | null | undefined; const g = typeof t?.id === 'string' ? grossVon(t.id) : undefined;
  return { grosse: Math.floor(zahl(q.grosse, 1e5, 0)), teil: g ? { id: g.id, stufe: Math.floor(zahl(t!.stufe, g.stufen.length - 1, 0)) } : null, einsaetze: liste(q.einsaetze, [...EINSAETZE, ...GROSSEINSAETZE].map((w) => w.id)), spielzeit, funk: Math.min(Array.isArray(q.einsaetze) && q.einsaetze.length ? 1e8 : Math.max(ERSTER_FUNK, spielzeit + 20), spielzeit + SPAETER, Math.floor(zahl(q.funk, 1e8, ERSTER_FUNK))) };
}
export function standBereinigen(roh: unknown): Stand {
  const q = (typeof roh === 'object' && roh ? roh : {}) as Partial<Record<keyof Stand, unknown>>;
  const zahl = (n: unknown, bis: number, sonst: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(bis, n)) : sonst);
  const liste = (l: unknown, erlaubt: readonly string[]) => (Array.isArray(l) ? erlaubt.filter((id) => l.includes(id)) : []);
  const wertung = (o: unknown, ids: readonly string[]) => Object.fromEntries(ids.flatMap((id) => { const n = (o as Record<string, unknown> | undefined)?.[id]; return typeof n === 'number' && n >= 1 && n <= 3 ? [[id, Math.floor(n)]] : []; }));
  const kennung = (w: unknown): w is string => typeof w === 'string' && /^[a-z0-9-]{1,40}$/.test(w);
  const werte = (o: unknown, bis: number) => Object.fromEntries(Object.entries(typeof o === 'object' && o && !Array.isArray(o) ? o : {}).filter((w): w is [string, number] => kennung(w[0]) && typeof w[1] === 'number' && Number.isFinite(w[1]) && w[1] >= 0 && w[1] <= bis).slice(0, 200));
  const s: Stand = {
    // Stände von vor den Kennungen sind alle derselbe Durchgang: So finden zwei Geräte zusammen.
    spiel: kennung(q.spiel) ? q.spiel : 'erstes', ersetzt: Array.isArray(q.ersetzt) ? q.ersetzt.filter(kennung).slice(-40) : [], stempel: zahl(q.stempel, 1e14, 0),
    look: 2, begonnen: q.begonnen === true, geschichte: Math.floor(zahl(q.geschichte, GESCHICHTE.length, 0)), xp: Math.floor(zahl(q.xp, 1e6, 0)), taler: Math.floor(zahl(q.taler, 1e6, 0)), schwer: Math.round(zahl(q.schwer, 2, 1)) as Schwere,
    blaetter: liste(q.blaetter, BLAETTER.map((k) => k.id)), seiten: liste(q.seiten, SEITEN.map((k) => k.id)), aussichten: liste(q.aussichten, AUSSICHTEN.map((k) => k.id)), rennen: wertung(q.rennen, RENNEN.map((r) => r.id)), spruenge: wertung(q.spruenge, SPRUENGE.map((r) => r.id)), kueren: wertung(q.kueren, KUEREN.map((r) => r.id)), proben: liste(q.proben, PROBEN.map((r) => r.id)), lava: wertung(q.lava, LAVA.map((r) => r.id)), parcours: wertung(q.parcours, PARCOURS.map((w) => w.id)), duelle: liste(q.duelle, RIVALEN.map((r) => r.id)), heute: heuteLesen(q.heute), kuer: Math.floor(zahl(q.kuer, 1e6, 0)),
    faelle: liste(q.faelle, FAELLE.map((w) => w.id)), kaempfe: wertung(q.kaempfe, KAEMPFE.map((w) => w.id)), truppen: Math.floor(zahl(q.truppen, ENDLOS_TRUPPEN, 0)), ...einsaetzeLesen(q, liste, zahl), film: q.film === true || q.begonnen === true, wasser: wertung(q.wasser, [...WASSERMISSIONEN, ...MINISPIELE].map((w) => w.id)), haeuser: liste(q.haeuser, HAUSMISSIONEN.map((w) => w.id)), schaetze: liste(q.schaetze, SCHAETZE.map((w) => w.id)), waffen: liste(q.waffen, Object.keys(WAFFEN).filter((w) => w !== 'faust')) as WaffeId[], waffe: 'faust', kraefte: liste(q.kraefte, Object.keys(KRAEFTE).filter((w) => w !== 'wirbel')) as KraftId[], kraft: 'wirbel',
    schiessen: q.schiessen !== false, blaster: liste(q.blaster, Object.keys(BLASTER).filter((w) => w !== 'klecks')) as BlasterId[], blasterAn: 'klecks', ausbau: Object.fromEntries((Object.keys(AUSBAU_NEU) as AusbauId[]).map((id) => [id, Math.floor(zahl((q.ausbau as Record<string, unknown> | undefined)?.[id], STUFEN_MAX, 0))])) as Ausbau, tinten: liste(q.tinten, Object.keys(TINTEN).filter((w) => w !== 'orange')) as TinteId[], tinte: 'orange', drohne: q.drohne === true, tarnungen: liste(q.tarnungen, TARN_IDS.filter((w) => TARNUNGEN[w].preis)) as TarnId[], tarnung: 'busch',
    ereignisse: Math.floor(zahl(q.ereignisse, 1e6, 0)), ereignisNr: Math.floor(zahl(q.ereignisNr, 1e6, 0)), bandeNr: Math.floor(zahl(q.bandeNr, 1e6, zahl(q.spielzeit, 1e8, 0) > 300 ? 1 : 0)), gegessen: Math.floor(zahl(q.gegessen, 1e6, 0)), faehig: liste(q.faehig, FAEHIGKEITEN.map((f) => f.id)) as FaehigkeitId[], besitz: liste(q.besitz, KLEIDER.filter((k) => k.preis).map((k) => k.id)), an: { ...GARDEROBE_NEU },
    erfolge: liste(q.erfolge, ERFOLGE.map((w) => w.id)), rekorde: werte(q.rekorde, 1e7), bilanz: Object.fromEntries(BILANZ.flatMap(({ id }) => { const n = zahl((q.bilanz as Bilanz | undefined)?.[id], 1e9, 0); return n ? [[id, n]] : []; })),
    verlauf: Array.isArray(q.verlauf) ? (q.verlauf as Partial<Eintrag>[]).filter((w): w is Eintrag => !!w && kennung(w.id) && typeof w.name === 'string' && w.name.length < 80 && [w.sterne, w.wert, w.am].every((n) => typeof n === 'number' && Number.isFinite(n))).slice(0, VERLAUF_LANG).map(({ id, name, sterne, wert, am }) => ({ id, name, sterne: zahl(sterne, 3, 0), wert, am })) : [],
    zeit: zahl(q.zeit, 1, STAND_NEU.zeit), musik: zahl(q.musik, 1, STAND_NEU.musik), effekte: zahl(q.effekte, 1, STAND_NEU.effekte), blick: zahl(q.blick, 2, 1), rad: radBereinigen(q.rad, zahl, liste, wertung),
  };
  // Mehr Fähigkeiten als Punkte gibt es nicht, und getragen wird nur, was einem gehört.
  s.faehig = s.faehig.slice(0, Math.max(0, stufe(s.xp).stufe - 1));
  for (const p of Object.keys(GARDEROBE_NEU) as Platz[]) { const id = (q.an as Record<string, unknown> | undefined)?.[p]; const k = KLEIDER.find((w) => w.platz === p && w.id === id); if (k && gehoert(s, k)) s.an[p] = k.id; }
  if (s.waffen.includes(q.waffe as WaffeId)) s.waffe = q.waffe as WaffeId;
  if (s.blaster.includes(q.blasterAn as BlasterId)) s.blasterAn = q.blasterAn as BlasterId;
  if (q.tarnung === 'kiste' || s.tarnungen.includes(q.tarnung as TarnId)) s.tarnung = q.tarnung as TarnId;
  if (s.tinten.includes(q.tinte as TinteId)) s.tinte = q.tinte as TinteId;
  if (s.kraefte.includes(q.kraft as KraftId)) s.kraft = q.kraft as KraftId;
  // Wer noch die allererste Ausstattung trug, bekommt die neue. Wer sich selbst angezogen hat, behält seine Sachen.
  if (q.look !== 2 && (Object.keys(ERSTE) as Platz[]).every((p) => s.an[p] === ERSTE[p])) s.an = { ...GARDEROBE_NEU };
  const g = q.rad as Partial<Record<string, unknown>> | undefined;
  for (const [art, feld] of [['rad', 'modell'], ['lack', 'lack'], ['helm', 'helm']] as const) { const id = g?.[feld]; if (typeof id === 'string' && (art === 'rad' ? RAEDER : art === 'lack' ? LACKE : HELME).some((w) => w.id === id) && radGehoert(s, { art, id })) s.rad[feld] = id; }
  for (const { id: art } of TEILPLAETZE) { const id = (g?.['teile'] as Record<string, unknown> | undefined)?.[art]; if (typeof id === 'string' && RADTEILE.some((w) => w.platz === art && w.id === id) && radGehoert(s, { art, id })) s.rad.teile[art] = id; }
  return s;
}
