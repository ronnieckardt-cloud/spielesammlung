import { GESCHICHTE, type Passiert } from './auftrag';
import { EINSAETZE } from './einsaetze';
import { GROSSEINSAETZE } from './grosseinsaetze';
import { FAELLE } from './faelle';
import { HAUSMISSIONEN } from './hausmission';
import { KAEMPFE } from './kampfmodus';
import { KLEIDER } from './kleider';
import { MINISPIELE } from './minispiele';
import { AUSSICHTEN, BLAETTER, KUEREN, RENNEN, SEITEN, SPRUENGE } from './orte';
import { PARCOURS } from './parkour';
import { LAVA, PROBEN, RIVALEN, ZURUFE } from './proben';
import { RADGESCHICHTE } from './radgeschichte';
import { KAPPEN, LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN } from './radorte';
import { SCHAETZE } from './raeume';
import type { Stand } from './stand';
import { WASSERMISSIONEN } from './wassermission';

/**
 * Erfolge, Rekorde und Lebensbilanz — rein. Erfolge rechnen sich ganz aus dem Spielstand: Wer etwas längst geschafft hat, bekommt sie nachgetragen.
 * Rekorde sind Zeiten oder Punkte; bei Zeiten ist weniger besser.
 */
export type BilanzId = 'meter' | 'radmeter' | 'ueber' | 'hoch' | 'tricks' | 'taler' | 'snack' | 'k_o';
export const BILANZ: readonly { id: BilanzId; name: string; einheit: string }[] = [
  { id: 'meter', name: 'Zu Fuß unterwegs', einheit: 'km' }, { id: 'radmeter', name: 'Auf dem Rad', einheit: 'km' }, { id: 'hoch', name: 'Geklettert', einheit: 'm' }, { id: 'ueber', name: 'Hindernisse mit ÜBER', einheit: '' },
  { id: 'tricks', name: 'Tricks gedreht', einheit: '' }, { id: 'taler', name: 'Taler gefunden', einheit: '' }, { id: 'snack', name: 'Würste und Eis', einheit: '' }, { id: 'k_o', name: 'Gauner umgehauen', einheit: '' },
];
export type Bilanz = Partial<Record<BilanzId, number>>;
/** Was dieses Bild zur Bilanz beiträgt. Gibt dasselbe Objekt zurück, wenn nichts war. */
export function bilanzTakt(b: Bilanz, p: Passiert, rad: boolean): Bilanz {
  const dazu: Bilanz = { [rad ? 'radmeter' : 'meter']: (rad ? p.radeln : p.laufen) ?? 0, ueber: rad ? 0 : p.ueber ?? 0, hoch: p.wand ?? 0, tricks: p.trick ?? 0, taler: p.taler ?? 0, snack: (p.wurst ?? 0) + (p.eis ?? 0) };
  let neu = b;
  for (const { id } of BILANZ) { const n = dazu[id]; if (n) { if (neu === b) neu = { ...b }; neu[id] = (neu[id] ?? 0) + n; } }
  return neu;
}
export const bilanzText = (id: BilanzId, n: number) => { const q = BILANZ.find((w) => w.id === id)!; return q.einheit === 'km' ? `${(n / 1000).toFixed(1).replace('.', ',')} km` : `${Math.floor(n).toLocaleString('de-DE')}${q.einheit ? ` ${q.einheit}` : ''}`; };

// --- Rekorde ---
const ZEITEN = new Set([...PARCOURS, ...LAVA, ...RENNEN, ...RADRENNEN].map((q) => q.id));
/** Bei diesen Aufgaben zählt die Zeit, sonst zählen Punkte. */
export const zaehltZeit = (id: string) => ZEITEN.has(id);
export const besser = (id: string, neu: number, alt: number | undefined) => alt === undefined || (zaehltZeit(id) ? neu < alt : neu > alt);
export const rekordDazu = (r: Readonly<Record<string, number>>, id: string, wert: number): Record<string, number> => (besser(id, wert, r[id]) ? { ...r, [id]: wert } : { ...r });
export const rekordeZusammen = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>) => Object.entries(b).reduce((s, [id, w]) => rekordDazu(s, id, w), { ...a } as Record<string, number>);
export const wertText = (id: string, w: number) => (zaehltZeit(id) ? `${w.toFixed(1).replace('.', ',')} s` : id === 'b-turm' ? w.toFixed(1).replace('.', ',') : Math.round(w).toLocaleString('de-DE'));

// --- Was zuletzt war ---
export type Eintrag = { id: string; name: string; sterne: number; wert: number; am: number };
export const VERLAUF_LANG = 12;
export const verlaufDazu = (l: readonly Eintrag[], q: Eintrag): Eintrag[] => [q, ...l].slice(0, VERLAUF_LANG);
export const verlaufZusammen = (a: readonly Eintrag[], b: readonly Eintrag[]) => [...a, ...b.filter((q) => !a.some((w) => w.am === q.am && w.id === q.id))].sort((p, q) => q.am - p.am).slice(0, VERLAUF_LANG);

// --- Erfolge ---
export type Gruppe = 'Geschichten' | 'Parkour' | 'Trial-Rad' | 'Entdecken' | 'Kämpfen' | 'Spiele';
export const GRUPPEN: readonly Gruppe[] = ['Geschichten', 'Parkour', 'Trial-Rad', 'Entdecken', 'Kämpfen', 'Spiele'];
export type Erfolg = { id: string; gruppe: Gruppe; name: string; text: string; von: number; taler: number; wert: (s: Stand) => number };
const ab = (r: Readonly<Record<string, number>>, n: number, nur?: readonly { id: string }[]) => Object.entries(r).filter(([id, q]) => q >= n && (!nur || nur.some((w) => w.id === id))).length;
const e = (id: string, gruppe: Gruppe, name: string, text: string, von: number, taler: number, wert: (s: Stand) => number): Erfolg => ({ id, gruppe, name, text, von, taler, wert });
export const ERFOLGE: readonly Erfolg[] = [
  e('erstes', 'Geschichten', 'Sprungbereit', 'Schaffe das erste Kapitel', 1, 10, (s) => s.geschichte), e('knoten', 'Geschichten', 'Knotennacht', 'Beende die Geschichte', GESCHICHTE.length, 100, (s) => s.geschichte),
  e('raeder', 'Geschichten', 'Nacht der Räder', 'Beende Tildas Geschichte', RADGESCHICHTE.length, 100, (s) => s.rad.kapitel), e('fall1', 'Geschichten', 'Hilfssheriff', 'Löse deinen ersten Fall', 1, 20, (s) => s.faelle.length), e('faelle', 'Geschichten', 'Kommissar Flo', 'Löse alle Fälle', FAELLE.length, 120, (s) => s.faelle.length),
  e('tim', 'Geschichten', 'Tims bester Mann', 'Schaffe alle Einsätze von Tim', EINSAETZE.length, 100, (s) => EINSAETZE.filter((q) => s.einsaetze.includes(q.id)).length), e('gross', 'Geschichten', 'Großer Bahnhof', 'Schaffe alle Großeinsätze', GROSSEINSAETZE.length, 200, (s) => GROSSEINSAETZE.filter((q) => s.einsaetze.includes(q.id)).length),
  e('ueber100', 'Parkour', 'Drüber!', 'Nimm 100 Hindernisse mit ÜBER', 100, 30, (s) => s.bilanz.ueber ?? 0), e('hoch500', 'Parkour', 'Fassadenfloh', 'Klettere 500 Meter hoch', 500, 40, (s) => s.bilanz.hoch ?? 0), e('trick200', 'Parkour', 'Schraube locker', 'Dreh 200 Tricks', 200, 40, (s) => s.bilanz.tricks ?? 0),
  e('gold', 'Parkour', 'Goldrausch', 'Hol auf jedem Parcours Gold', PARCOURS.length, 80, (s) => ab(s.parcours, 3)), e('renngold', 'Parkour', 'Nicht zu fassen', 'Hol in allen Rennen Gold', RENNEN.length, 80, (s) => ab(s.rennen, 3)), e('lava', 'Parkour', 'Heiße Sohlen', 'Drei Sterne auf jedem Lavaweg', LAVA.length, 80, (s) => ab(s.lava, 3)),
  e('mitte', 'Parkour', 'Genau in die Mitte', 'Drei Sterne bei allen Sprungproben', SPRUENGE.length, 80, (s) => ab(s.spruenge, 3)), e('kuer', 'Parkour', 'Dachkünstler', 'Drei Sterne bei allen Küren', KUEREN.length, 80, (s) => ab(s.kueren, 3)), e('proben', 'Parkour', 'Alles geprobt', 'Schaffe alle Trickproben zu Fuß', PROBEN.length, 60, (s) => s.proben.length), e('floh', 'Parkour', 'Der echte Floh', 'Gewinne alle Duelle F-L-O-H', RIVALEN.length, 60, (s) => s.duelle.length),
  e('sektion', 'Trial-Rad', 'Null Fehler', 'Drei Sterne in allen Sektionen', SEKTIONEN.length, 100, (s) => ab(s.rad.sektionen, 3)), e('linie', 'Trial-Rad', 'Schwindelfrei', 'Fahr alle Dachlinien', LINIEN.length, 60, (s) => ab(s.rad.linien, 1)), e('radgold', 'Trial-Rad', 'Kette rechts', 'Hol in allen Radrennen Gold', RADRENNEN.length, 80, (s) => ab(s.rad.rennen, 3)),
  e('show', 'Trial-Rad', 'Publikumsliebling', 'Drei Sterne bei allen Shows', RADSHOWS.length, 80, (s) => ab(s.rad.shows, 3)), e('zuruf', 'Trial-Rad', 'Auf Zuruf', 'Drei Sterne bei allen Zurufen', ZURUFE.length, 50, (s) => ab(s.rad.zurufe, 3)), e('kappen', 'Trial-Rad', 'Ventilkappen-König', 'Finde alle goldenen Ventilkappen', KAPPEN.length, 60, (s) => s.rad.kappen.length),
  e('blatt10', 'Entdecken', 'Blättersammler', 'Finde 10 Ginkgoblätter', 10, 15, (s) => s.blaetter.length), e('blatt', 'Entdecken', 'Der ganze Baum', 'Finde alle Ginkgoblätter', BLAETTER.length, 150, (s) => s.blaetter.length), e('seiten', 'Entdecken', 'Besen, Besen', 'Finde alle Seiten des Zauberlehrlings', SEITEN.length, 80, (s) => s.seiten.length), e('aussicht', 'Entdecken', 'Ganz oben', 'Steig auf alle Aussichten', AUSSICHTEN.length, 60, (s) => s.aussichten.length),
  e('schatz', 'Entdecken', 'Museumswärter', 'Entdecke alles in den Häusern', SCHAETZE.length, 120, (s) => s.schaetze.length), e('haus', 'Entdecken', 'Hausfreund', 'Schaffe die Aufgabe in jedem Haus', HAUSMISSIONEN.length, 100, (s) => s.haeuser.length), e('weg', 'Entdecken', 'Halbmarathon', 'Lauf 21 Kilometer', 21000, 60, (s) => s.bilanz.meter ?? 0), e('snack', 'Entdecken', 'Mit Senf, bitte', 'Iss 20-mal Bratwurst oder Eis', 20, 20, (s) => s.bilanz.snack ?? 0),
  e('kampf', 'Kämpfen', 'Unumgehauen', 'Gewinne jeden Kampf im Kampfmodus', KAEMPFE.filter((q) => !q.endlos).length, 80, (s) => ab(s.kaempfe, 1)), e('kampf3', 'Kämpfen', 'Kein Kratzer', 'Drei Sterne in 5 Kämpfen', 5, 60, (s) => ab(s.kaempfe, 3)), e('truppe', 'Kämpfen', 'Immer weiter', 'Schaffe 8 Truppen in „Immer weiter“', 8, 60, (s) => s.truppen), e('ko100', 'Kämpfen', 'Aufgeräumt', 'Hau 100 Gauner um', 100, 50, (s) => s.bilanz.k_o ?? 0),
  e('spiel1', 'Spiele', 'Feierabend', 'Hol in jedem Minispiel einen Stern', MINISPIELE.length, 60, (s) => ab(s.wasser, 1, MINISPIELE)), e('spiel3', 'Spiele', 'Nebenjob-Profi', 'Hol in jedem Minispiel drei Sterne', MINISPIELE.length, 120, (s) => ab(s.wasser, 3, MINISPIELE)), e('wasser', 'Spiele', 'Wasserfloh', 'Schaffe alles rund ums Wasser', WASSERMISSIONEN.length, 60, (s) => ab(s.wasser, 1, WASSERMISSIONEN)), e('schick', 'Spiele', 'Kleiderschrank voll', 'Kauf 15 Kleidungsstücke', Math.min(15, KLEIDER.filter((q) => q.preis).length), 0, (s) => s.besitz.length),
];
export const erreicht = (s: Stand, q: Erfolg) => q.wert(s) >= q.von;
/** Was eben dazugekommen ist und noch nicht im Stand steht. */
export const neueErfolge = (s: Stand) => ERFOLGE.filter((q) => !s.erfolge.includes(q.id) && erreicht(s, q));
/** Wo am wenigsten fehlt: das nächste Ziel. Was noch gar nicht angefangen ist, steht hinten. */
export function naechsteZiele(s: Stand, wieviele: number): { q: Erfolg; anteil: number }[] {
  return ERFOLGE.filter((q) => !s.erfolge.includes(q.id) && !erreicht(s, q)).map((q) => ({ q, anteil: q.wert(s) / q.von })).sort((a, b) => b.anteil - a.anteil).slice(0, wieviele);
}
