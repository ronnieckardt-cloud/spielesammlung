import { useCallback, useEffect, useRef, useState } from 'react';
import { bildzeit } from '../core/bildzeit';
import type { ReactNode } from 'react';
import type { GameProps } from '../core/types';
import { leapCityLesen, leapCityStartBeginnt, leapCityStartVorbei } from '../shell/speicher';
import { useAnwesend, woIchBin } from '../shell/anwesenheit';
import { anzeige, type Anwesend } from '../shell/online';
import { NameAnzeige } from '../shell/OnlineName';
import { beschaeftigtMelden, neueFassungBeobachten, neueFassungDa, neueFassungLaden } from '../shell/aktualisierung';
import { AlteStaende, KontoTafel, Kontozeile, kurz, useKonto } from './Konto';
import { halterBauen, type Halter, type Sicherungslage } from './halter';
import { fundstand, zurueckholen } from './sicherung';
import { ausDerBande, GESCHICHTE, auftragTakt, auftritteVon, type Stufe, ereignis, gelesen, kuerauftrag, laufAnfang, rennauftrag, sektionauftrag, sprungauftrag, zielOrte, type Auftrag, type Lauf, type Meldung, type Passiert, type Zeile } from './auftrag';
import { KEINE, ROLLZEIT, hindernis, heldAmStart, imBild, landeOrt, takt, tempo, type Eingabe, type Held, type Uhr } from './bewegung';
import { PAD_AUS, PAD_TASTEN, TASTE, padTakt } from './pad';
import { padAbwaehlen, padDruck, padSchritt, padZurueck } from './padmenue';
import { BOLZPLATZ, DINGE, HALTESTELLEN, fahrendeSetzen, haltOrt, type Halt, dingeNah } from './dinge';
import { Fundbuch, Gaestebuch } from './Fundbuch';
import { Garage, type Radprobe } from './Garage';
import { Karte, type Zeichen } from './Karte';
import { klangBauen, type Klang } from './klang';
import { Film } from './Film';
import { FAUST, KRAFT_FORM, Waffen } from './Waffen';
import { Missionen, type Liste } from './Missionen';
import { abkuerzung, davor, nebenan } from './abkuerzung';
import { EINSAETZE, FUNK_WARTET, NAECHSTER_FUNK, PUENKTLICH_TALER, SPAETER, einsatzVon, einsatzauftrag, funkspruch, naechsterEinsatz, staerke, stoertNicht, type Einsatz } from './einsaetze';
import { Funkbild } from './Funk';
import { KAEMPFE, kampfauftrag, kampfSterne, kampfStart, kampfVon, naechsterKampf } from './kampfmodus';
import { ANFUEHRER, KRAEFTE, REICH_KNOPF, WAFFEN, WERTE, kampfTakt, lohn, offen, zielFuer, liegenTakt, type Ereignis as Raufmeldung, type Liegender } from './gauner';
import { Kleiderschrank } from './Kleiderschrank';
import type { Garderobe, Outfit, Stueck } from './kleider';
import { outfitAus } from './kleider';
import { koerperAmStart, koerperTakt } from './koerper';
import { GROSSEINSAETZE, grossVon } from './grosseinsaetze';
import { gemeldet, istDran, ruheAnfang, ruheTakt } from './ruhe';
import { SORTEN, bandeTakt, bandeWeit, bandenauftrag, neueBande, type Bande } from './banden';
import { fahrendeDinge, menschenNah, mitgenommen, traegerVon, verkehrAmStart, verkehrTakt, wagenOrt } from './leben';
import { stueckFuer } from './musik';
import { amBoden, AUSSICHTEN, BLAETTER, BUDEN, KUEREN, RENNEN, SEITEN, SPRUENGE, TALER, sprungSterne, type Bude, type Ort } from './orte';
import { PARCOURS } from './parkour';
import { PERSONEN, person, personOrt, steckbrief, type PersonId } from './personen';
import { STEHT, STOPPIE, KIPPZONE, aufsRad, neuesRad, radLandeOrt, radTakt, type Rad } from './rad';
import { aufzug, LINIENBAU } from './radbau';
import { RADGESCHICHTE, radrennauftrag, showauftrag } from './radgeschichte';
import { FUSS_MAX, KAPPEN, LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN, sektionSterne, stelle, type Sektion } from './radorte';
import { RAEDER } from './raeder';
import { Scheine } from './Scheine';
import { scharfeAugen } from './schein';
import { Verdacht } from './Verdacht';
import { teileSauber } from './radteile';
import { PLAETZE, bodenHoehe, grund, ortsName, strahl, teichBei, viertel, WASSER, nahe } from './stadt';
import { BISSEN_LANG, FAEHIGKEITEN, SCHWEREN, STAND_NEU, anziehen, gehoert, koennen, kaufen, lernbar, medaille, neuGewonnen, outfitVon, radGehoert, radKaufen, radNehmen, radOutfit, radWerte, punkteFrei, standBereinigen, stufe, type Bissen, type Garagenteil, type Radstand, type Schwere, type Stand } from './stand';
import type { Bild, szeneBauen } from './szene';
import { heute } from '../shell/fortschritt';
import { extra, EXTRAS, type Extra } from './extras';
import { STEGE, ZEHNER, spiegel, sprungnote, stroemung } from './wasser';
import { WASSERMISSIONEN, einstieg } from './wassermission';
import { ANSTOSS, KICKMARKEN, kickAnfang, kickTakt, kicktempo, welt, type Kick } from './fussball';
import { Wurststand } from './Wurststand';
import { SCHICHTEN, type Schicht } from './wurst';
import Theaterkasse, { type Wartender } from './Theaterkasse';
import type { Kassenschicht } from './kasse';
import Aufzugdienst from './Aufzugdienst';
import type { Liftschicht } from './aufzug';
import { kassenPlatz, liftPlatz } from './minispiele';
import { besser, bilanzTakt, neueErfolge, rekordDazu, verlaufDazu, ERFOLGE } from './erfolge';
import { Erfolge, Ergebnis, type Ergebnisdaten } from './Erfolge';
import { Steuerung } from './Steuerung';
import { tinteVon } from './blaster';
import { Laden, Waffenschalter } from './Laden';
import { FREUND_TALER, Freundesseite, SUCHZEIT, Tarnbild, Verstecken, type Freundesrunde, type Versteckseite } from './Verstecken';
import { marken as versteckMarken, notplatz, platzGeht, restzeit, revier, versteckAnfang, versteckLohn, versteckStart, versteckTakt, wohinKichern, type RevierId, type Spielart, type TarnId, type Versteck, type Versteckt } from './versteck';
import { versteckLegen, versteckMelden, versteckSuchen, type FremdesVersteck, type VersteckSuche } from '../shell/konto';
import { Freundesliste, RennErgebnis, type Rennende } from './Freunde';
import { freundeBauen, type Freunde } from './freunde';
import { GRUSS_LANG, GRUESSE } from './mitspieler';
import { ANTWORT_FRIST, KLASSISCH, RENNEN_ID, rennauftragGegen, rennlohn, startplatz, strecke as streckeVon, vorn as liegtVorn } from './rennen';
import { rennenAntworten, rennenFordern, rennenMelden, rennenNeues, type MeinRennen, type RennAnfrage, type RennLage } from '../shell/konto';
import { AUFZUG, DACHTUER, HAUSTUEREN, aufDemJakob, MOEBEL, PANTOFFELN, SCHAETZE, rollband, durchDieTuer, hinterDerTuer, raumBei, tuer, HAUSNAME, type RaumId, drinnen } from './raeume';
import { HAUSMISSIONEN, vorDerTuer } from './hausmission';
import { HEUTE_ALLE, HEUTE_TALER, aufgabenFuer, heuteFuer, heuteTakt } from './heute';
import { WORT, type DuellEreignis } from './duell';
import { PATZER_MAX, ZURUFE, zuruf } from './proben';
import { haptik } from '../core/haptik';
import { gesteAb, gestenTakt, type Geste } from './geste';
import { GROSSE, KUER_LEER, OFFEN, RADTRICKS, TRICKS, kuerLohn, kuerSterne, kuerTakt, malVon, passt, trickAus, type Kuer, type TrickArt } from './tricks';

type Szene = Awaited<ReturnType<typeof szeneBauen>>;
type Tafel = null | 'pause' | 'karte' | 'koennen' | 'kleider' | 'fundbuch' | 'optionen' | 'mitwirkende' | 'neu' | 'schwere' | 'garage' | 'gaestebuch' | 'bus' | 'lift' | 'konto' | 'staende' | 'rucksack' | 'laden' | 'missionen' | 'kampfende' | 'ergebnis' | 'erfolge' | 'steuerung' | 'verstecken' | 'freund' | 'freunde' | 'rennende';
type Haken = { __leapStart?: { held?: Partial<Held>; tag?: number; regen?: number; gier?: number; nick?: number; halt?: number; spiel?: boolean; lauf?: string; stufe?: number; stand?: Partial<Stand>; stick?: [number, number]; knopf?: boolean; ueber?: boolean; kopf?: boolean; trick?: { art: TrickArt; t: number; seite: number }; tafel?: Tafel; uhr?: number; ereignis?: number; dunkel?: number; winter?: boolean; hand?: Bissen['art']; rad?: boolean; hoch?: boolean; tauch?: boolean; korb?: Ort }; __leapStand?: () => unknown; __leapSetze?: (q: NonNullable<Haken['__leapStart']>) => void };
const G = globalThis as Haken;
const TAG_LANG = 1200;
const MEDAILLE = ['', 'Bronze', 'Silber', 'Gold'];
const weit = (a: Ort, b: Ort) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const punkteText = (n: number) => n.toLocaleString('de-DE');
const flach = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const wer = (q: Zeile['wer']): { farbe: string; rolle: string } => (q === 'Juno' ? { farbe: '#6fe8ff', rolle: 'am Funk' } : q === 'Flo' ? { farbe: '#ffb648', rolle: 'das bist du' } : ausDerBande(q) ? { farbe: '#ff9d8a', rolle: 'liegt am Boden' } : steckbrief(q));
const BRUNNEN = [{ x: 2, z: -15 }, { x: -20, z: 200 }];
/** Auf dem Rad bleibt der Helm auf, egal welche Kappe man anprobiert. */
const ohneKopf = ({ kopf: _k, kopfton: _t, kopf2: _z, ...o }: Outfit) => o;
/** Kreisbogen für die Waage, von waagerecht nach oben. */
const bogen = (a: number, b: number) => `M${Math.cos(a) * 48} ${-Math.sin(a) * 48}A48 48 0 0 0 ${Math.cos(b) * 48} ${-Math.sin(b) * 48}`;
const kmh = (h: Held) => Math.round(Math.hypot(h.vx, h.vz) * 3.6);
const radnummer = (s: Stand) => Math.max(0, RAEDER.findIndex((q) => q.id === s.rad.modell));
const radwahl = (s: Stand) => ({ modell: s.rad.modell, lack: s.rad.lack, teile: s.rad.teile });
type Verhoer = Extract<Stufe, { art: 'verdacht' }>;
type Vergleich = Extract<Stufe, { art: 'vergleich' }>;
/** Steht Flo vor denen, die er befragen soll? */
const befragt = (s: Stufe | undefined | null, h: Ort): s is Verhoer => s?.art === 'verdacht' && Math.hypot(h.x - s.ort.x, h.z - s.ort.z) < 7 && Math.abs(h.y - s.ort.y) < 4;
const probeVon = (s: Stand): Radprobe => ({ rad: s.rad.modell, lack: s.rad.lack, helm: s.rad.helm, ...s.rad.teile });
/** Der nächste Teil der Geschichte, je nachdem, womit Flo unterwegs ist. */
const kapitel = (s: Stand, rad: boolean): Auftrag | undefined => (rad ? RADGESCHICHTE[s.rad.kapitel] : GESCHICHTE[s.geschichte]);
/** Welche Blätter man auf dem Plan sieht: alle im Umkreis der Aussichten, die man schon bestiegen hat. */
const blaetterAufPlan = (s: Stand) => { const oben = AUSSICHTEN.filter((a) => s.aussichten.includes(a.id)); return BLAETTER.filter((b) => !s.blaetter.includes(b.id) && oben.some((a) => flach(a, b) < 175)); };

/** Wie weit man von hier aus in eine Richtung sieht, bis ein Haus, ein Marktstand oder ein Kübel im Weg steht. */
const freieSicht = (h: Ort) => {
  const imWeg = (raumBei(h.x, h.z) ? MOEBEL : DINGE).filter((d) => flach(d, h) < 9 && (d.art === 'stand' || d.art === 'schirm' || (d.y1 > h.y + 0.5 && d.y0 < h.y + 2)));
  return (a: number) => imWeg.reduce((w, d) => { const [c, s] = [Math.cos(a), Math.sin(a)]; const [dx, dz] = [d.x - h.x, d.z - h.z]; const [vor, quer] = [dx * c + dz * s, Math.abs(-dx * s + dz * c)]; const breit = Math.max(d.b, d.t) / 2; return vor > 0.4 && quer < breit + 0.6 ? Math.min(w, Math.max(0, vor - breit)) : w; }, strahl(h.x, h.y + 1.3, h.z, Math.cos(a), 0, Math.sin(a), 7)?.weit ?? 7);
};

const versteckSatz = (s: Spielart, n: number, taler: number) => `${s.art === 'suchen' ? `${n} von ${s.anzahl} gefunden` : `${n} Sekunden unentdeckt`} · ${taler} Taler`;
const TRICKNAMEN: Readonly<Record<string, true>> = Object.fromEntries(Object.values(TRICKS).map((q) => [q.name, true]));
const wasserspiel = (id: string) => id.startsWith('j-') || !!WASSERMISSIONEN.find((q) => q.id === id)?.spiel;
/** Ab wie vielen Punkten es Sterne gibt, bei allem, was Punkte zählt. */
const markenVon = (s: Auftrag['stufen'][number] | undefined): readonly [number, number, number] | null => (s?.art === 'slalom' ? s.kurs.marken : s?.art === 'versteck' ? versteckMarken(s.spiel) : s?.art === 'springen' ? s.marken : s?.art === 'fussball' ? KICKMARKEN : s?.art === 'wurst' || s?.art === 'kasse' || s?.art === 'lift' ? s.schicht.marken : null);
/** Nass wird man nicht nur in der Ilm: Im Teich und im Schwimmbad steht etwas anderes da. */
const platsch = (h: { x: number; z: number }) => { const q = teichBei(h.x, h.z, 1.5); return !q ? 'Die Ilm ist kalt im Oktober' : q.name === 'Schwanseebad' ? 'Das Bad hat im Oktober eigentlich schon zu' : 'Der Teich im Hallenpark ist kalt. Die Enten schauen'; };
type Angebot = { art: 'rennen' | 'sprung' | 'kuer' | 'bude' | 'laden' | 'reden' | 'sektion' | 'extra' | 'bus' | 'tuer' | 'bande' | 'boot' | 'raus' | 'turm' | 'dach' | 'lift' | 'ereignis' | 'freund'; id: string; titel: string; text: string };
const Dabei = ({ gross = false }: { gross?: boolean }) => <svg viewBox="0 0 24 24" className={gross ? 'size-6 shrink-0' : 'size-4 shrink-0'} aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#6fe39a" /><path d="M9 7.500l7.500 4.500L9 16.500z" fill="#0c2a1a" /></svg>;
/** Die Namen der anderen Spiele kennt LEAP CITY für sich allein nicht; „Spielesammlung“ genügt hier. */
const spielName = (id: string) => (id === 'menue' ? undefined : 'Spielesammlung');
const onlineText = (a: Anwesend) => { const q = anzeige(a, spielName); return `${a.name} · ${a.wo === 'leapcity' ? q.genau : q.wo}`; };
type Ui = {
  /** Rennen gegen einen Freund: 3, 2, 1, wer vorn liegt, oder dass man auf ihn wartet. */ rennen: { name: string; zahl: number | null; vorn: 'ich' | 'er' | 'gleich' | null; ziel: boolean } | null; /** Jetzt dürfte jemand stören. */ stoerbar: boolean; /** So viele Freunde laufen gerade sichtbar herum. */ mit: number;
  /** Rauferei: Herzen, Trefferfolge, und ob jemand in Reichweite steht. */ rauf: { herzen: number; voll: number; folge: number; nah: boolean; konter: boolean; /** Ladung der Kraft, 0 bis 1. */ kraft: number; offen: number; welle: number; wellen: number; /** Waffenmodus: Kleckse im Tank, und wie weit er sich gerade füllt (0 = fertig). */ tank: { rest: number; voll: number; laedt: number } | null; /** Der Anführer und wie viel Kraft er noch hat, 0 bis 1. */ chef: { name: string; rest: number } | null } | null;
  /** Verstecken: Sekunden bis zum Suchen, was die Knöpfe gerade tun, und wie sehr man auffällt. */ versteck: { zu: number | null; klopfen: boolean; tarnt: boolean | null; hier: boolean; entdeckt: number | null } | null;
  kmh: number; stufe: number; xp: number; ziel: string; tipp: string; titel: string; /** Straße, Platz oder Haus, wo Flo gerade ist. */ wo: string; weit: number | null; zaehler: string; frist: number | null; /** Beim Schleichen: wie voll das Maß ist, 0 bis 1. */ laut: number | null; /** Duell: wie viele Buchstaben Flo und der andere schon haben. */ floh: { flo: number; er: number; wer: string } | null; /** Trickprobe: was verlangt ist und was davon schon sitzt. */ liste: { name: string; da: boolean }[] | null; ort: string; taler: number; bissen: { art: Bissen['art']; rest: number } | null;
  /** Fußball: wie weit der Schuss geladen ist und ob Flo den Ball hat. Bratwurststand: welche Schicht läuft. */ kick: { laden: number; ball: boolean } | null; wurst: Schicht | null; kasse: Kassenschicht | null; lift: Liftschicht | null; /** Wen Flo gerade befragt. */ verdacht: Verhoer | null; /** Welche Scheine er gerade vergleicht. */ scheine: Vergleich | null;
  modus: Held['modus']; fluss: number; /** Kommt etwas zum Überwinden, und ist es schon in Reichweite? */ vorn: 'weit' | 'nah' | null; /** Jetzt wäre der Augenblick für ROLLE; `lohnt`: Der Fall ist tief genug. */ rollen: { jetzt: boolean; lohnt: boolean } | null; reden: { zeile: Zeile; letzte: boolean; wahl: { text: string; antwort: Zeile }[] | null } | null; angebot: Angebot | null; /** So viele Meter spart „Gleich hin“. */ hin: number | null; ladung: number; luftspruenge: number;
  /** Welcher Trick jetzt käme und ob die Zeit bis zum Boden noch reicht; dazu die offene Kür. */
  trick: { kurz: string; passt: boolean; /** Zur Seite, nach unten, nach oben: Welcher große ginge noch? */ gross: boolean[]; haelt: boolean } | null; kuer: { teile: string; punkte: number; mal: number; rest: number } | null;
  /** Auf dem Trial-Rad: Tempo in km/h, ob der Stick gerade zielt, abgesetzte Füße der laufenden Sektion. */
  rad: { knopf: 'WHEELIE' | 'STOPPIE' | 'POGO'; kmh: number; steht: boolean; liegt: boolean; fuss: number | null } | null; frei: boolean;
};
type Meld = { nr: number; text: string; klein?: string; gross?: boolean };

const Knopf = ({ children, onClick, stark, zu, disabled }: { children: ReactNode; onClick: () => void; stark?: boolean; /** Den nimmt B am Controller. */ zu?: boolean; disabled?: boolean }) => (
  <button type="button" disabled={disabled} data-haupt={stark ? 'ja' : undefined} data-pad={zu ? 'zu' : undefined} onClick={onClick} className="w-full rounded-xl px-5 py-1.5 text-left text-lg font-semibold transition-transform active:scale-[.97] disabled:opacity-40" style={{ minHeight: 52, touchAction: 'manipulation', background: stark ? '#ffb648' : 'rgba(12,28,36,.72)', color: stark ? '#17232a' : '#fff', border: stark ? 'none' : '1px solid rgba(255,255,255,.16)' }}>{children}</button>
);
const Radzeichen = ({ className }: { className?: string }) => <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7.500" cy="21.500" r="5.500" /><circle cx="24.500" cy="21.500" r="5.500" /><path d="M7.500 21.500l7 0.500 6.500-9.500-8.500 2.500zM12.500 15l2 7M24.500 21.500L20 9.500h4M10.500 13.500h4" /></svg>;
const Schuhzeichen = ({ className }: { className?: string }) => <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9c4 2 7 1 9-2l6 6c3 2 8 2 9 6v2H4zM15 11l3-2M18 14l3-2" /><path d="M7 21v2h5v2H7M17 21v2h5v2h-5" /></svg>;
const Faustzeichen = ({ className }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d={FAUST} /></svg>;
const Muenze = ({ className }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="#f0b93a" stroke="#b77d14" strokeWidth="1.500" /><circle cx="12" cy="12" r="7.500" fill="none" stroke="#d39a22" strokeWidth="1.400" /><path d="M8 14.500c1-5 5-6 7.500-3.500M16 7.500v4h-4" fill="none" stroke="#8a5a0a" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/**
 * LEAP CITY: verbindet die reine Spiellogik mit Szene, Klang und Fingern. Während des Laufens zeichnet React nicht mit; die
 * Anzeige wird achtmal je Sekunde erneuert, und nur, wenn sich etwas geändert hat.
 */
export function LeapCitySeite({ einstellungen, onZurueck }: { einstellungen: GameProps['settings']; /** Fehlt auf der eigenen Seite von LEAP CITY: Dort gibt es kein Drumherum, in das man zurückginge. */ onZurueck?: () => void }) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  const huelle = useRef<HTMLDivElement>(null);
  /** Sobald ein Controller mitspielt, stehen seine Buchstaben an den Knöpfen. */
  const [mitPad, setMitPad] = useState(false);
  const szene = useRef<Szene | null>(null);
  const klang = useRef<Klang | null>(null);
  const pfeil = useRef<HTMLDivElement>(null);
  const stickBild = useRef<HTMLDivElement>(null);
  const waage = useRef<SVGSVGElement>(null);
  const ruf = useRef<HTMLParagraphElement>(null);
  const rufUhr = useRef(0);
  const [bereit, setBereit] = useState<'laden' | 'da' | 'fehler'>('laden');
  const [gebaut, setGebaut] = useState(0);
  /** Der Vorspann läuft beim ersten Laden. Wer weniger Bewegung will, sieht ihn nur auf Wunsch (Optionen). */
  const [spielt, setSpielt] = useState(false);
  const [tafel, setTafel] = useState<Tafel>(null);
  const [liste, setListe] = useState<Liste>('kampf');
  const [versteckseite, setVersteckseite] = useState<Versteckseite>('computer');
  /** Verstecken gegen Freunde: Wer ist dran, und wie steht es? */
  const [freund, setFreundBild] = useState<Freundesrunde | null>(null);
  /** Wie der letzte Kampf im Kampfmodus ausging. */
  const [ergebnis, setErgebnis] = useState<Ergebnisdaten | null>(null);
  const [kampfende, setKampfende] = useState<{ id: string; sterne: number; truppen: number; rekord: boolean; taler: number; folge: number } | null>(null);
  const [stand, setStandBild] = useState<Stand>(() => standBereinigen({ ...(leapCityLesen() as object | null), ...G.__leapStart?.stand }));
  // Den Vorspann sieht man genau einmal. Wer kurz draußen war, will zurück ins Spiel und nicht noch einmal ins Kino.
  const [film, setFilm] = useState<'laden' | 'wunsch' | null>(() => (einstellungen.reducedMotion || G.__leapStart || stand.film || stand.begonnen ? null : 'laden'));
  const filmRef = useRef(film); filmRef.current = film;
  const [probe, setProbe] = useState<Garderobe>(stand.an);
  const [radprobe, setRadprobe] = useState<Radprobe>(() => probeVon(stand));
  /** Ein neues Spiel darf auch gleich mit dem Rad beginnen. */
  const [neuMitRad, setNeuMitRad] = useState(false);
  const [ui, setUi] = useState<Ui | null>(null);
  const blende = useRef<HTMLDivElement>(null);
  const [meld, setMeld] = useState<Meld | null>(null);
  const online = useAnwesend();
  const [funk, setFunk] = useState<{ text: string; frage: boolean } | null>(null);
  const [plausch, setPlausch] = useState<Zeile | null>(null);
  const uiAlt = useRef('');
  // --- Freunde, die gerade auch hier sind, und Rennen gegen sie ---
  const onlineRef = useRef(online); onlineRef.current = online;
  const [freundwahl, setFreundwahl] = useState<string | null>(null);
  const [rennfehler, setRennfehler] = useState('');
  const [rennende, setRennende] = useState<Rennende | null>(null);
  /** Jemand fragt mich, und ich frage jemanden. */
  const [eingang, setEingangBild] = useState<(RennAnfrage & { seit: number }) | null>(null);
  const [gefragt, setGefragtBild] = useState<{ id: string; name: string; seit: number } | null>(null);
  const r = useRef({
    held: heldAmStart(), freunde: null as Freunde | null, eingang: null as (RennAnfrage & { seit: number }) | null, gefragt: null as { id: string; name: string; seit: number } | null, rennen: null as { id: string; name: string; strecke: string; startUm: number; phase: 'start' | 'laeuft' | 'ziel'; zahl: number } | null, rennBlick: 0, rennSieht: false, rennAlt: [] as string[], stumm: new Map<string, number>(), winkt: 0, uhr: { rest: 0 } as Uhr, wagen: verkehrAmStart(), /** Auf welchem Wagen Flo steht, und wo der im letzten Bild war. */ traeger: null as { i: number; ort: ReturnType<typeof wagenOrt> } | null, gefahren: new Set<string>(), hoechst: 0, kissenWar: new Set<string>(), bande: null as Bande | null, /** Hat die Bande schon ihren Spruch gesagt? */ bandeSprach: false, /** Was nach dem Sieg über sie erzählt wird. */ tat: null as Bande['sorte'] | null, koerper: koerperAmStart(), lauf: null as Lauf | null, zeile: 0, antwort: null as Zeile | null, /** Was gerade gesagt wird und seit wann: So lange bewegt sich der Mund. */ satz: null as Zeile | PersonId | null, satzAb: 0, zeit: 0, tag: 0.05, regen: 0, dunkel: 0, sterne: 0,
    gier: 0, nick: -0.08, schau: 9, kopfNah: false, stick: { id: -1, x0: 0, y0: 0, x: 0, y: 0 }, /** Letzte Stellung des Sticks, und wann er und wann der Sprungknopf losgelassen wurden. */ gezielt: { x: 0, y: 0, wann: -1e9, los: 0 }, blick: { id: -1, x: 0, y: 0 }, knopf: false, knopfId: -1, /** Wann ÜBER und ROLLE zuletzt getippt wurden: Beides darf ein wenig zu früh kommen. */ ueberAb: -9, rolleAb: -9, /** TAUCHEN ist gehalten. */ tauch: false, tauchId: -1, /** FEUER ist gehalten. */ feuer: false, feuerId: -1, /** Verstecken: Auf TARNEN oder HIER getippt, und das Versteck, das der andere sucht. */ tarnAb: false, tarnTaste: false, hierAb: false, freund: null as Freundesrunde | null, versteckt: null as Versteckt | null, wieOft: 0, /** Fußball: wann zuletzt geschossen wurde und wohin der Stick zeigt. */ kickAb: -9, kicks: 0, schuss: null as { x: number; z: number } | null, /** Bratwurststand: feste Kamera, Kunden, und die Kasse nach Feierabend. */ fest: null as Bild['fest'], kasse: undefined as number | undefined, /** Eben vom Zehner abgesprungen. */ vomTurm: false, /** Wann er zuletzt nass wurde: Der Spruch dazu kommt nicht bei jedem Hineinhüpfen. */ nassAb: -99, /** Von welchem Steg das Kajak stammt. */ steg: -1, hartGelandet: 0, hart: 0, salto: 0, rolle: 0, geladen: false,
    tasten: new Set<string>(), pad: PAD_AUS, zufall: null as Auftrag | null, zufallRest: 0, heute: stand.heute, heuteSeit: 0, marke: null as Ort | null, aua: 0, gefunden: new Set([...stand.blaetter, ...stand.seiten, ...stand.rad.kappen, ...stand.schaetze]), sperre: null as string | null, meldNr: 0,
    /** Wer noch am Boden liegt. Tim am Funk: gespielte Sekunden, der laufende Spruch, was seinetwegen wartet, und ob Flo den Weg übersprungen hat. */ liegen: [] as readonly Liegender[], stopp: 0, spielzeit: stand.spielzeit, bilanz: stand.bilanz, ruhe: ruheAnfang(), funkruf: null as { q: Einsatz | null; saetze: readonly string[]; nr: number; uhr: number } | null, geparkt: null as Lauf | null, abgekuerzt: false,
    /** Angebaute Teile: wann die Klingel zuletzt ging, und wo die Spielkarte zuletzt geknattert hat. */ klingelt: -1e9, knattert: [0, 0] as [number, number],
    schlagAb: false, kraftAb: false, getippt: -1e9, /** Wo Flo stand, als die Rauferei begann. */ vorRauf: null as Ort | null, bestFolge: 0, talerWeg: new Set<number>(), talerKette: 0, talerUhr: 0, bissen: null as Bissen | null, hand: 0, gesprochen: {} as Partial<Record<PersonId, number>>, plauschBei: null as PersonId | null, gekauft: {} as Passiert, schwung: 0, lande: null as ReturnType<typeof landeOrt>, landeBei: { x: 0, z: 0 }, kuer: KUER_LEER as Kuer, trickTaste: false, rollTaste: false, geste: null as Geste | null, gesteId: -1, gesteX: 0, gesteY: 0, lupe: 0, bildNr: 0, fehl: 0, glocke: -1, seite: 0, hoch: false, hochId: -1, aufzug: null as { q: Sektion; t: number } | null, zuFuss: false, winter: false,
  }).current;
  const standRef = useRef(stand);
  const spieltRef = useRef(false);
  const tafelRef = useRef<Tafel>(null);
  spieltRef.current = spielt;
  tafelRef.current = tafel;
  /**
   * Lässt einen Finger los, ohne Nummer alle. Jeder Weg führt hierher: Verschwindet die Spielfläche unter dem Daumen (Pause, Stadtplan, Ergebnis), kommt
   * bei ihr nie ein Loslassen an. Der Stick blieb dann für immer gedrückt, und kein neuer Daumen durfte ihn übernehmen.
   */
  const loslassen = (id?: number) => {
    const meint = (q: number) => q !== -1 && (id === undefined || q === id);
    if (meint(r.stick.id)) { r.gezielt = { ...r.gezielt, x: r.stick.x, y: r.stick.y, wann: performance.now() }; r.stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 }; const q = stickBild.current; if (q) { q.style.opacity = '0'; (q.firstElementChild as HTMLElement).style.transform = ''; } }
    if (meint(r.blick.id)) r.blick.id = -1;
    if (meint(r.knopfId)) { r.knopf = false; r.knopfId = -1; }
    if (meint(r.hochId)) { r.hoch = false; r.hochId = -1; }
    if (meint(r.tauchId)) { r.tauch = false; r.tauchId = -1; }
    if (meint(r.feuerId)) { r.feuer = false; r.feuerId = -1; }
    if (r.geste && r.gesteId >= 0 && meint(r.gesteId)) r.geste.los = true;
  };
  useEffect(() => { loslassen(); r.tasten.clear(); }, [tafel, spielt]); // eslint-disable-line react-hooks/exhaustive-deps

  const halter = useRef<Halter | null>(null);
  const [lage, setLage] = useState<Sicherungslage>('ohne');
  const [neueFassung, setNeueFassung] = useState(neueFassungDa);
  const konto = useKonto();
  const setStand = useCallback((s: Stand) => { const n = halter.current?.speichern(s) ?? s; standRef.current = n; setStandBild(n); }, []);
  // Der Halter steht vor allem anderen: Er holt den Stand aus Kopie und Konto, noch während die Stadt lädt.
  useEffect(() => {
    const h = halterBauen(() => standRef.current, (s) => { standRef.current = s; setStandBild(s); setProbe(s.an); setRadprobe(probeVon(s)); r.gefunden = new Set([...s.blaetter, ...s.seiten, ...s.rad.kappen]); r.heute = s.heute; r.bilanz = s.bilanz; }, setLage);
    halter.current = h;
    // Mit gestelltem Spielstand (nur für Bildschirmfotos) bleibt alles, wie es ist.
    if (!G.__leapStart?.stand) void h.start();
    const ab = neueFassungBeobachten(setNeueFassung);
    return () => { ab(); h.ende(); if (halter.current === h) halter.current = null; };
  }, [r]);
  useEffect(() => { beschaeftigtMelden('leapcity', true); return () => beschaeftigtMelden('leapcity', false); }, []);
  const melden = useCallback((text: string, klein?: string, gross?: boolean) => { const nr = ++r.meldNr; setMeld({ nr, text, ...(klein ? { klein } : {}), ...(gross ? { gross } : {}) }); window.setTimeout(() => setMeld((m) => (m?.nr === nr ? null : m)), Math.max(gross ? 3800 : 2300, 900 + (klein?.length ?? 0) * 58)); }, [r]);
  const ton = useCallback((n: Parameters<Klang['an']>[0], k = 0) => klang.current?.an(n, k), []);
  const pruefen = useRef((_: number) => {});
  /** Erfahrung, Taler (nach Schwierigkeit) und was sich sonst im Stand ändert. */
  const verdienen = useCallback((xp: number, dazu: Partial<Stand> = {}, taler = 0) => {
    const alt = standRef.current;
    const neu = { ...alt, ...dazu, xp: alt.xp + xp, taler: (dazu.taler ?? alt.taler) + Math.round(taler * SCHWEREN[alt.schwer].taler), zeit: ((r.tag % 1) + 1) % 1, heute: r.heute, bilanz: r.bilanz };
    setStand(neu);
    if (stufe(neu.xp).stufe > stufe(alt.xp).stufe) window.setTimeout(() => { melden(`Stufe ${stufe(neu.xp).stufe}`, 'Neue Fähigkeit im Pausenmenü', true); ton('geschafft'); }, 3900);
    const radNeu = RAEDER.find((q) => q.fuer && radGehoert(neu, { art: 'rad', id: q.id }) && !radGehoert(alt, { art: 'rad', id: q.id }));
    if (radNeu) window.setTimeout(() => { melden(`Gewonnen: ${radNeu.name}`, 'Steht in der Rad-Werkstatt', true); ton('kauf'); }, 7400);
    const offen = neuGewonnen(alt, neu)[0];
    if (offen) window.setTimeout(() => { melden(`Gewonnen: ${offen.name}`, 'Anprobieren im Kleiderschrank', true); ton('kauf'); }, 7400);
    pruefen.current(radNeu || offen ? 10900 : 7400);
  }, [melden, r, setStand, ton]);

  /** Erfolge hängen nur am Spielstand. Wer viel auf einmal nachgetragen bekommt, liest eine Zeile statt zwanzig. */
  const erfolgePruefen = useCallback((warten: number) => {
    const s = standRef.current; const l = neueErfolge(s);
    if (!l.length) return;
    const taler = l.reduce((n, q) => n + q.taler, 0);
    setStand({ ...s, erfolge: [...s.erfolge, ...l.map((q) => q.id)], taler: s.taler + taler });
    window.setTimeout(() => { ton('geschafft'); melden(l.length === 1 ? `Erfolg: ${l[0]!.name}` : `${l.length} neue Erfolge`, `${l.length === 1 ? l[0]!.text : 'Alle stehen im Pausenmenü'}${taler ? ` · ${taler} Taler` : ''}`, true); }, warten);
  }, [melden, setStand, ton]);
  pruefen.current = erfolgePruefen;
  /** Schreibt Rekord und Verlauf fort und zeigt danach die Ergebnisseite. Gehört vor `verdienen`: Die Seite rechnet den Lohn aus dem Unterschied. */
  const werten = useCallback((id: string, name: string, sterne: number, wert: number, mehr: string | null) => {
    const s = standRef.current; const am = Date.now(); const vorher = s.rekorde[id] ?? null; const rekord = besser(id, wert, s.rekorde[id]); const q = { id, name, sterne, wert, am };
    setStand({ ...s, rekorde: rekordDazu(s.rekorde, id, wert), verlauf: verlaufDazu(s.verlauf, q) });
    // Kurz stehen lassen: Man will den Jubel sehen, und der Daumen tippt noch.
    window.setTimeout(() => { if (!spieltRef.current || r.lauf || tafelRef.current) return; const n = standRef.current; setErgebnis({ ...q, vorher, rekord, mehr, xp: Math.max(0, n.xp - s.xp), taler: Math.max(0, n.taler - s.taler) }); setMeld(null); setTafel('ergebnis'); }, 1700);
  }, [r, setStand]);
  const radVerdienen = useCallback((xp: number, dazu: Partial<Radstand>, taler = 0) => verdienen(xp, { rad: { ...standRef.current.rad, ...dazu } }, taler), [verdienen]);
  /** Flo steigt auf oder ab. Der Helm gehört zum Rad, die Kappe zum Laufen. */
  const umsteigen = useCallback((aufRad: boolean) => {
    const s = standRef.current;
    r.held = aufRad ? aufsRad(r.held, radnummer(s)) : heldAmStart({ x: r.held.x, y: r.held.y, z: r.held.z, blick: r.held.blick, modus: r.held.modus === 'boden' ? 'boden' : 'luft' });
    Object.assign(r, { kuer: KUER_LEER, zufall: null, sperre: null, hoch: false, aufzug: null, uhr: { rest: 0 } });
    szene.current?.rad(radwahl(s));
    szene.current?.anziehen(aufRad ? radOutfit(s) : outfitVon(s));
    if (s.rad.faehrt !== aufRad) setStand({ ...s, rad: { ...s.rad, faehrt: aufRad } });
  }, [r, setStand]);
  /** Stellt Flo an ein Tor oder den Start, mit Blick auf das nächste. */
  const hinstellen = useCallback((q: Sektion, zahl: number) => { const o = stelle(q, zahl); r.held = heldAmStart({ x: o.x, y: o.y, z: o.z, blick: o.blick, modus: 'boden', dauer: 9, rad: neuesRad(radnummer(standRef.current)) }); r.gier = o.blick; r.nick = -0.24; r.schau = 0; r.knopf = false; r.kuer = KUER_LEER; }, [r]);
  const hinauf = useCallback((q: Sektion) => { r.aufzug = { q, t: 0 }; r.kuer = KUER_LEER; ton('aufzug'); }, [r, ton]);

  /** Tim sagt etwas. Mit Einsatz wartet er auf Antwort, sonst ist es nur eine Bemerkung. */
  const funkSagen = useCallback((saetze: readonly string[], q: Einsatz | null = null) => { r.funkruf = { q, saetze, nr: 0, uhr: 0 }; setFunk({ text: saetze[0]!, frage: !!q }); }, [r]);
  const funkSpaeter = useCallback(() => { r.funkruf = null; setFunk(null); const z = Math.floor(r.spielzeit); setStand({ ...standRef.current, spielzeit: z, funk: z + SPAETER }); }, [r, setStand]);
  const beginnen = useCallback((a: Auftrag) => {
    r.lauf = laufAnfang(a); r.kuer = KUER_LEER; r.zeile = 0; r.antwort = null; r.gekauft = {};
    // Drei Kapitel haben ihre eigene Stunde.
    if (a.id === 'g8') r.tag = Math.floor(r.tag) + 0.5; if (a.id === 'g9') r.tag = Math.floor(r.tag) + 0.3; if (a.id === 'g10') r.tag = Math.floor(r.tag) + 0.47;
    melden(a.titel, undefined, true); if (/^[tl]-/.test(a.id)) ton('pfiff'); else if (!a.id.startsWith('s-')) ton('scratch');
    if (a.id === 'k7') r.tag = Math.floor(r.tag) + 0.5;
    const s = a.stufen[0];
    if (s?.art === 'sektion') { if (s.sektion.oben) hinauf(s.sektion); else hinstellen(s.sektion, 0); }
  }, [hinauf, hinstellen, melden, r, ton]);

  const losgehen = useCallback((neu: boolean, schwer?: Schwere, aufRad = false) => {
    klang.current ??= klangBauen();
    klang.current?.wecken();
    const alt = standRef.current;
    const s: Stand = neu ? { ...STAND_NEU, film: true, spiel: `s${Date.now().toString(36)}`, ersetzt: (alt.begonnen ? [...alt.ersetzt, alt.spiel] : alt.ersetzt).slice(-40), begonnen: true, schwer: schwer ?? 1, musik: alt.musik, effekte: alt.effekte, blick: alt.blick } : alt;
    klang.current?.laut(einstellungen.sound ? s.musik : 0, einstellungen.sound ? s.effekte : 0);
    if (neu) { if (alt.begonnen) halter.current?.vorErsetzen(); setStand(s); r.gefunden = new Set(); }
    const g = kapitel(s, aufRad);
    // Das allererste Mal auf dem Rad steht Flo gleich vor Tilda.
    const gleich = aufRad && s.rad.kapitel === 0;
    // Weiter geht es ein paar Schritte vor der nächsten Szene, sonst auf dem Markt.
    const start = gleich ? { ...g!.start } : neu ? { x: 9, y: 0, z: 7 } : g ? { x: g.start.x + (g.start.x > 0 ? -12 : 12), y: 0, z: g.start.z + 6 } : { x: 9, y: 0, z: 7 };
    r.held = heldAmStart({ x: start.x, z: start.z, y: bodenHoehe(start.x, start.z, 3), modus: 'boden', blick: neu || gleich ? Math.PI : Math.atan2((g?.start.z ?? 0) - start.z, (g?.start.x ?? -20) - start.x) });
    Object.assign(r, { gier: r.held.blick, nick: 0.02, lauf: null, zufall: null, tag: neu ? 0.04 : s.zeit, talerWeg: new Set<number>(), bissen: null, sperre: null, liegen: [], funkruf: null, geparkt: null, spielzeit: s.spielzeit, bilanz: s.bilanz, bande: null, ruhe: ruheAnfang(), koerper: koerperAmStart() });
    umsteigen(aufRad);
    setFunk(null);
    setPlausch(null);
    setTafel(null);
    setSpielt(true);
    if (neu || gleich) beginnen(g ?? GESCHICHTE[0]!);
  }, [beginnen, umsteigen, einstellungen.sound, r, setStand]);

  // --- Szene laden, Schleife ---
  useEffect(() => {
    const c = leinwand.current;
    if (!c) return;
    let [weg, bild, alt] = [false, 0, 0];
    let naechsteUi = 0;
    const start = G.__leapStart;
    const spar = leapCityStartBeginnt();
    const gegangen = () => leapCityStartVorbei(false);
    window.addEventListener('pagehide', gegangen);
    let gutIn = 0;
    void Promise.all([import('./szene').then((q) => { q.leuteBestellen(); return q; }), import('./held3d').then((q) => Promise.all([q.heldVorbereiten(outfitVon(standRef.current)), q.heldVorbereiten(radOutfit(standRef.current))]))]).then(async ([{ szeneBauen: bauen }]) => {
      if (weg) return;
      setGebaut(0.15);
      await new Promise((q) => setTimeout(q, 30));
      const fertige = await bauen(c, outfitVon(standRef.current), { ruhig: einstellungen.reducedMotion, hoechstens: (3 - spar) as 1 | 2 | 3, fortschritt: (t) => { if (!weg) setGebaut(0.15 + t * 0.5); } });
      if (weg) { fertige.aufraeumen(); return; }
      szene.current = fertige;
      await fertige.vorbereiten((t) => { if (!weg) setGebaut(0.65 + t * 0.33); });
      if (weg) return;
      const messen = () => szene.current?.groesse(c.clientWidth, c.clientHeight);
      messen();
      const ro = new ResizeObserver(messen);
      ro.observe(c);
      if (start?.spiel) {
        const a = [...GESCHICHTE, ...RADGESCHICHTE, ...[...SEKTIONEN, ...LINIEN].map(sektionauftrag), ...RADRENNEN.map(radrennauftrag), ...RADSHOWS.map(showauftrag), ...EXTRAS.map((q) => q.auftrag()), ...KAEMPFE.map(kampfauftrag), ...[...EINSAETZE, ...GROSSEINSAETZE].map((q) => einsatzauftrag(q, null))].find((q) => q.id === start.lauf) ?? null;
        const mitRad = start.rad ?? (!!a && /^[klmtv]/.test(a.id));
        r.held = heldAmStart({ y: 0, modus: 'boden', ...(a ? { ...a.start } : { x: 0, z: 0 }), ...start.held });
        if (mitRad) umsteigen(true);
        if (a) { beginnen(a); r.lauf = { ...laufAnfang(a), stufe: start.stufe ?? 0 }; if (start.held) { r.aufzug = null; r.held = { ...r.held, ...start.held }; } }
        spieltRef.current = true; setSpielt(true);
        if (start.tafel) setTafel(start.tafel);
      } else menueStellen();
      if (start) { r.gier = start.gier ?? r.gier; r.nick = start.nick ?? r.nick; r.tag = start.tag ?? r.tag; r.regen = start.regen ?? 0; r.schau = start.gier !== undefined ? -1e9 : 9; }
      // Das erste Bild übersetzt alle Oberflächen. Das darf noch hinter dem Ladebalken geschehen.
      setGebaut(1);
      await new Promise((q) => setTimeout(q, 40));
      if (weg) return;
      schritt(0.016, start);
      setBereit('da');
      // Erst nach ein paar Sekunden Spiel gilt der Start als geglückt.
      gutIn = window.setTimeout(() => leapCityStartVorbei(true), 15000);
      alt = performance.now();
      const glatt = bildzeit();
      const schleife = (t: number) => { if (weg) return; bild = requestAnimationFrame(schleife); const dt = Math.max(0.001, Math.min(0.05, glatt((t - alt) / 1000))); alt = t; if (document.hidden) return; padLesen(dt); if (filmRef.current) return; /* hinter dem Film muss niemand die Stadt zeichnen */ schritt(dt, start); if (t > naechsteUi) { naechsteUi = t + 120; uiBauen(); } };
      bild = requestAnimationFrame(schleife);
      aufraeumen = () => ro.disconnect();
    }).catch(() => setBereit('fehler'));
    let aufraeumen = () => {};

    /** Stick oder Tasten in Bildschirmrichtung: nach rechts, nach vorn. */
    const stickJetzt = (): [number, number] => {
      const s = r.stick;
      const T = r.tasten;
      let [q, h] = [s.x, -s.y];
      // Wer beide Daumen zugleich hebt, meint den Sprung, auf den er gerade gezielt hat.
      if (s.id < 0 && !r.knopf && r.held.modus === 'boden' && r.held.ladung > 0.05 && Math.abs(r.gezielt.los - r.gezielt.wann) < 170) [q, h] = [r.gezielt.x, -r.gezielt.y];
      if (T.has('KeyA') || T.has('ArrowLeft')) q -= 1; if (T.has('KeyD') || T.has('ArrowRight')) q += 1; if (T.has('KeyW') || T.has('ArrowUp')) h += 1; if (T.has('KeyS') || T.has('ArrowDown')) h -= 1;
      q += r.pad.links[0]; h -= r.pad.links[1];
      if (start?.stick) [q, h] = start.stick;
      const l = Math.hypot(q, h); if (l > 1) { q /= l; h /= l; }
      return [q, h];
    };
    const eingabe = (): Eingabe => {
      const [q, h] = stickJetzt();
      const [cg, sg] = [Math.cos(r.gier), Math.sin(r.gier)];
      return { x: cg * h - sg * q, z: sg * h + cg * q, tauch: r.held.modus === 'schwimmt' && (r.tauch || r.tasten.has('KeyF') || r.tasten.has('ShiftLeft') || !!start?.tauch), knopf: r.knopf || r.tasten.has('Space') || !!start?.knopf, rolle: r.zeit - r.rolleAb < 0.11 || (standRef.current.schwer === 0 && !!r.lande && r.held.modus === 'luft' && r.held.vy < -19 && r.lande.zeit < 0.2), ueber: r.zeit - r.ueberAb < 0.55 || !!start?.ueber, sofort: r.lauf?.a.stufen[r.lauf.stufe]?.art !== 'sprung', hoch: r.hoch || r.tasten.has('KeyE') || !!start?.hoch };
    };

    /** Controller: Im Spiel drückt er dieselben Tasten wie die Tastatur, in Menüs und Gesprächen wandert er von Knopf zu Knopf. */
    function padLesen(dt: number) {
      const roh = navigator.getGamepads ? [...navigator.getGamepads()].find((q) => q?.connected && q.buttons.length >= 10) ?? null : null;
      if (!roh && !r.pad.an) return;
      const p = (r.pad = padTakt(r.pad, roh, dt));
      const w = huelle.current;
      for (const i of p.losgelassen) for (const c of PAD_TASTEN[i] ?? []) r.tasten.delete(c);
      if (!w) return;
      if (p.neu.size || p.schritt) setMitPad(true);
      const st = r.lauf?.a.stufen[r.lauf.stufe];
      const redet = (st?.art === 'reden' && (!st.ort || weit(r.held, st.ort) < 9)) || befragt(st, r.held) || st?.art === 'vergleich';
      if (!spieltRef.current || tafelRef.current || redet || r.plauschBei) {
        r.pad = { ...p, links: [0, 0] };
        if (p.schritt) padSchritt(w, p.schritt);
        if (p.neu.has(TASTE.a)) padDruck(w);
        else if (p.neu.has(TASTE.b) || (tafelRef.current && p.neu.has(TASTE.menue))) padZurueck(w);
        return;
      }
      padAbwaehlen();
      for (const i of p.neu) for (const c of PAD_TASTEN[i] ?? []) r.tasten.add(c);
      const knopf = (n: string) => w.querySelector<HTMLButtonElement>(`[data-pad="${n}"]`)?.click();
      if (p.neu.has(TASTE.y)) knopf('los');
      if (p.neu.has(TASTE.menue) || p.neu.has(TASTE.mitte)) knopf('pause');
      if (p.neu.has(TASTE.hoch) || p.neu.has(TASTE.zurueck)) knopf('plan');
      if (p.neu.has(TASTE.runter)) knopf('wechseln');
      // Rechter Stick: kleine Ausschläge fein, große schnell.
      const [x, y] = p.rechts; const l = Math.hypot(x, y);
      if (l > 0) drehen(x * l * 430 * dt, y * l * 330 * dt);
    }

    function schritt(dtRoh: number, haken: Haken['__leapStart']) {
      const s = szene.current;
      if (!s) return;
      const sd = standRef.current;
      const umkleide = tafelRef.current === 'kleider' || tafelRef.current === 'garage';
      const pause = !spieltRef.current || tafelRef.current !== null;
      const st = r.lauf?.a.stufen[r.lauf.stufe];
      const redet = (st?.art === 'reden' && (!st.ort || weit(r.held, st.ort) < 9)) || befragt(st, r.held) || st?.art === 'vergleich';
      let dt = haken?.halt !== undefined && r.zeit > haken.halt ? 0 : dtRoh;
      const echt = dt;
      // Ein großer Trick mit viel Luft darunter läuft kurz langsamer: Man sieht ihn, und man kann zielen.
      // Trifft ein Schlag, steht das Bild einen Wimpernschlag lang fast still. Daran spürt man die Wucht.
      if (r.stopp > 0) { r.stopp -= echt; dt *= 0.12; }
      if (r.lupe > 0) { dt *= 1 - 0.42 * Math.min(1, r.lupe / 0.22); r.lupe -= echt; }
      r.zeit += tafelRef.current && !umkleide ? 0 : dt;
      if (haken?.tag === undefined && spieltRef.current && !tafelRef.current) { r.tag += dt / TAG_LANG; const g = Math.floor(r.tag * 4); if (r.glocke >= 0 && g > r.glocke) ton('turmuhr', 1 + (g % 4)); r.glocke = g; }
      // Regen: alle acht Minuten eine gute Minute lang, nie gleich zu Anfang.
      if (haken?.regen === undefined) { const w = r.zeit % 480; const soll = spieltRef.current && w > 290 && w < 380 ? 1 : 0; r.regen += Math.max(-dt * 0.08, Math.min(dt * 0.08, soll - r.regen)); }
      r.sterne = Math.max(0, r.sterne - dt);
      r.dunkel = haken?.dunkel ?? r.dunkel + ((r.sterne > 0 ? 1 : 0) - r.dunkel) * Math.min(1, dt * 0.8);
      if (!tafelRef.current) r.wagen = verkehrTakt(r.wagen, spieltRef.current ? (r.traeger ? { ...r.held, y: 99 } : r.held) : null, dt);

      // Wer das Rennen abbricht oder ins Menü geht, hat aufgegeben.
      if (r.rennen && r.rennen.phase !== 'ziel' && r.lauf?.a.id !== RENNEN_ID) { if (!r.lauf && spieltRef.current) r.lauf = r.geparkt; r.geparkt = null; rennenZielRef.current(null); }
      if (!pause && dt > 0) spielen(dt, echt, redet);
      else if (!spieltRef.current && !umkleide && haken?.gier === undefined) r.gier = MENUE.gier + Math.sin(r.zeit * 0.06) * 0.16;

      const l = r.lauf;
      const jetzt = l?.a.stufen[l.stufe];
      const gegen = spieltRef.current && !umkleide ? partner() : null;
      r.bildNr++;
      if (r.bildNr % 2 === 0 || !spieltRef.current) r.lande = spieltRef.current && !redet && !pause && !r.aufzug ? (r.held.rad ? radLandeOrt(r.held, eingabe(), radWerte(sd, r.bissen)) : landeOrt(r.held, eingabe(), koennen(sd, r.bissen))) : null;
      if (r.bildNr % 2 === 0) r.landeBei = { x: r.held.x, z: r.held.z };
      const held = imBild(r.held, r.uhr);
      // Der Ring wird nur in jedem zweiten Bild gerechnet; dazwischen läuft er mit, sonst zappelt er vor den Füßen.
      const lande = r.lande && r.held.modus === 'boden' ? { ...r.lande, x: r.lande.x + held.x - r.landeBei.x, z: r.lande.z + held.z - r.landeBei.z } : r.lande;
      const nahDran = <T extends { o: Ort }>(q: T[], n: number, bis: number) => q.map((w) => ({ w, d: flach(w.o, r.held) })).filter((w) => w.d < bis).sort((x, y) => x.d - y.d).slice(0, n).map((w) => w.w);
      const frei = spieltRef.current && !l;
      const lockt = (rad: boolean) => nahDran(EXTRAS.filter((q) => q.rad === rad && q.sterne(sd) < 1).map((q) => ({ o: q.ort })), 2, 150);
      const satz = redet && st?.art === 'reden' ? r.antwort ?? st.zeilen[Math.min(r.zeile, st.zeilen.length - 1)]! : r.plauschBei;
      if (satz !== r.satz) { r.satz = satz; r.satzAb = r.zeit; }
      const spricht = !satz ? null : typeof satz === 'string' ? (r.zeit - r.satzAb < 3.5 ? satz : null) : r.zeit - r.satzAb < 0.6 + satz.text.length * 0.055 ? satz.wer : null;
      r.freunde?.takt({ ich: kontoRef.current?.name ?? null, namen: spieltRef.current ? onlineRef.current.da.filter((a) => a.wo === 'leapcity').map((a) => a.name) : [], held: r.held, gestik: { salto: r.salto, rolle: r.rolle, hart: Math.min(1, r.hart), trick: r.kuer.trick }, tore: r.lauf?.a.id === RENNEN_ID ? r.lauf.zahl : 0, rennen: !!r.rennen && r.rennen.phase !== 'ziel', dt: echt });
      const b: Bild = {
        freunde: spieltRef.current && !umkleide ? r.freunde?.bilder() ?? [] : [], klassisch: r.lauf?.a.id === RENNEN_ID,
        spricht, steg: r.steg, fest: (jetzt?.art === 'wurst' || jetzt?.art === 'kasse' || jetzt?.art === 'lift') && spieltRef.current ? r.fest : null, schuss: r.schuss,
        liegen: r.liegen, bande: r.bande, held, zusatz: { winkt: r.zeit < r.winkt, hart: r.hart, traegt: l?.traegt != null, aua: r.aua, salto: r.salto, rolle: r.rolle, trick: haken?.trick ?? r.kuer.trick, rauf: l?.kampf && (offen(l.kampf) > 0 || l.kampf.schlag > 0) && jetzt?.art === 'rauferei' ? { hiebe: l.kampf.hiebe, seite: l.kampf.hiebe % 2 ? 1 : -1, griff: l.kampf.griff, ding: sd.waffe !== 'faust', ...(sd.schiessen ? { blaster: l.kampf.feuer.zielt > 0 ? 'zielt' as const : 'traegt' as const } : {}) } : r.zeit - r.kickAb < 0.5 && jetzt?.art === 'fussball' ? { hiebe: r.kicks, seite: 1, griff: 3, ding: false, seit: r.zeit - r.kickAb } : null }, waffe: sd.waffe, blaster: sd.schiessen ? { id: sd.blasterAn, tinte: sd.tinte, drohne: sd.drohne } : null, wagen: r.wagen, koerper: r.koerper, uhr: haken?.uhr !== undefined ? haken.uhr + r.zeit : r.zeit, tag: r.tag, regen: r.regen, dunkel: r.dunkel, winter: haken?.winter ?? r.winter,
        lauf: l, korb: haken?.korb ?? (r.aufzug ? { x: held.x, y: held.y, z: held.z } : null), naechster: kapitel(sd, !!r.held.rad) ?? null, ziele: spieltRef.current ? (l ? zielOrte(l) : ziele().slice(0, 1)).map((q) => durchDieTuer(r.held, q)) : [], angebote: frei && r.held.rad ? [...nahDran([...SEKTIONEN, ...LINIEN].map((q) => ({ o: q.start })), 2, 260), ...nahDran(RADRENNEN.map((q) => ({ o: q.start })), 1, 320), ...nahDran(RADSHOWS.map((q) => ({ o: q.ort })), 1, 160), ...lockt(true)].map((q) => q.o).slice(0, r.marke ? 4 : 5).concat(r.marke ? [r.marke] : []) : frei ? [...nahDran(RENNEN.map((q) => ({ o: q.start })), 2, 320), ...nahDran(SPRUENGE.map((q) => ({ o: q.von })), 1, 110), ...nahDran(KUEREN.map((q) => ({ o: q.ort })), 1, 160), ...lockt(false)].map((q) => q.o).slice(0, r.marke ? 4 : 5).concat(r.marke ? [r.marke] : []) : [],
        spruenge: frei && !r.held.rad ? nahDran(SPRUENGE.map((q) => ({ o: q.von, q })), 2, 60).map((w) => w.q) : [], gefunden: r.gefunden, talerWeg: r.talerWeg, lande: SCHWEREN[sd.schwer].ring ? lande : null, gier: r.gier, nick: r.nick, dt: Math.max(0.001, dt), menue: !spieltRef.current || umkleide, umkleide: umkleide ? (c!.clientWidth > c!.clientHeight ? { oben: 1, links: 0.46, kopf: haken?.kopf ?? (r.kopfNah && tafelRef.current === 'kleider') } : { oben: 1 - Math.min(0.56, 480 / c!.clientHeight), links: 1, kopf: haken?.kopf ?? (r.kopfNah && tafelRef.current === 'kleider') }) : null, partner: gegen,
        hand: jetzt?.art === 'hin' && jetzt.traegt ? jetzt.traegt : haken?.hand ?? (r.hand > 0 && r.bissen ? r.bissen.art : null),
      };
      s.zeichnen(b);
      // Die Waage fürs Hinterrad läuft mit jedem Bild mit, nicht erst mit der Anzeige.
      if (waage.current) { const w = r.held.rad?.hoch ?? 0; waage.current.style.opacity = w > 0.04 && !(r.held.rad!.pogo > 0) ? '1' : '0'; (waage.current.lastElementChild as SVGElement).style.transform = `rotate(${(-w * 180) / Math.PI}deg)`; }
      klingen(pause);
      const z = b.ziele[0] ?? (r.marke ? durchDieTuer(r.held, r.marke) : null);
      if (pfeil.current) {
        pfeil.current.style.display = z && !pause && !redet ? '' : 'none';
        if (z) pfeil.current.style.transform = `rotate(${Math.atan2(z.z - r.held.z, z.x - r.held.x) - r.gier}rad)`;
      }
    }

    /** Musik und Geräusche der Umgebung folgen Ort, Tageszeit und Tempo. */
    function klingen(pause: boolean) {
      // Drinnen klingt es wie vor der Tür, nur gedämpft.
      const raum = raumBei(r.held.x, r.held.z);
      const h = raum ? { ...r.held, ...vorDerTuer(raum) } : r.held;
      const v = tempo(r.held);
      const st = r.lauf?.a.stufen[r.lauf.stufe]?.art;
      const soll = Math.max(Math.min(1, v / 24), h.fluss * 0.9, st === 'ringe' || st === 'jagd' ? 0.75 : 0);
      r.schwung += (soll - r.schwung) * 0.02;
      const t = ((r.tag % 1) + 1) % 1;
      const nacht = (t > 0.46 && t < 0.72) || r.dunkel > 0.5;
      const boden = Math.max(0, 1 - h.y / 14);
      const platz = Math.max(...PLAETZE.map((q) => 1 - Math.max(0, flach(q, h) - q.r) / 40));
      const kutsche = Math.max(0, ...r.wagen.filter((w) => w.art === 'kutsche' && w.v > 0.5).map((w) => 1 - flach(wagenOrt(w), h) / 34));
      const rd = h.rad;
      klang.current?.lage({
        roll: rd && h.modus === 'boden' && rd.liegt <= 0 ? v : 0, tritt: !!rd && !r.stick.x && !r.stick.y ? false : !!rd && rd.hoch === 0 && !r.knopf,
        tempo: v, schwung: r.schwung, luft: h.modus !== 'boden', regen: raum ? r.regen * 0.25 : r.regen, hoehe: h.y, stumm: pause, nacht, leute: Math.max(0, platz) * boden * (raum ? 0.15 : nacht ? 0.5 : 1), brunnen: Math.max(0, ...BRUNNEN.map((q) => 1 - flach(q, h) / 22)) * (raum ? 0 : boden), kutsche: kutsche * boden * (raum ? 0.3 : 1),
        stueck: stueckFuer({ x: h.x, z: h.z, nacht, jagd: hetzt(), park: viertel(h.x, h.z) === 'Park an der Ilm' || viertel(h.x, h.z) === 'Am Horn' }),
      });
    }

    /** Wer Flo gerade gegenübersteht. Juno am Funk zählt nicht, dort bleibt die Kamera hinter Flo. */
    function partner(): Ort | null {
      if (r.plauschBei) return personOrt(person(r.plauschBei)!, r.zeit);
      const l = r.lauf;
      const st = l?.a.stufen[l.stufe];
      if (befragt(st, r.held)) return { x: st.ort.x, y: st.ort.y, z: st.ort.z - 3 };
      if (!l || st?.art !== 'reden' || !st.ort || weit(r.held, st.ort) > 9) return null;
      const da = auftritteVon(l, null, r.zeit)[0]?.ort ?? PERSONEN.filter((p) => st.zeilen.some((z) => z.wer === p.id)).map((p) => personOrt(p, r.zeit)).find((o) => weit(o, r.held) < 9);
      return da && flach(da, r.held) > 0.5 ? da : null;
    }
    function ziele(): Ort[] {
      const g = kapitel(standRef.current, !!r.held.rad);
      return r.zufall ? [r.zufall.start] : r.marke ? [r.marke] : g ? [g.start] : [];
    }

    /** Kolja drückt auf den Knopf: Die Bühne fährt an der Hauswand hoch, oben rollt Flo auf den Steg. */
    function fahrstuhl(dt: number) {
      const a = r.aufzug!;
      const l = aufzug(LINIENBAU.find((q) => q.id === a.q.id)!);
      a.t = Math.min(1, a.t + dt / 2.6);
      const [hoch, rueber] = [Math.min(1, a.t / 0.8), Math.max(0, (a.t - 0.8) / 0.2)];
      const w = hoch * hoch * (3 - 2 * hoch);
      const g = rueber * rueber * (3 - 2 * rueber);
      const o = a.q.oben!;
      r.held = heldAmStart({ x: l.unten.x + (o.x - l.unten.x) * g, y: l.unten.y + 0.1 + (o.y - l.unten.y - 0.1) * w, z: l.unten.z + (o.z - l.unten.z) * g, blick: l.blick, modus: 'boden', dauer: 9, rad: neuesRad(radnummer(standRef.current)) });
      r.gier = l.blick; r.nick += (-0.24 - r.nick) * Math.min(1, dt * 3);
      if (a.t >= 1) { r.aufzug = null; hinstellen(a.q, 0); }
    }

    function spielen(dt: number, echt: number, redet: boolean) {
      if (r.aufzug) { fahrstuhl(dt); return; }
      const sz = szene.current!;
      const sd = standRef.current;
      const rad = !!r.held.rad;
      const liste = rad ? RADTRICKS : TRICKS;
      const schwer = SCHWEREN[sd.schwer];
      const drin = raumBei(r.held.x, r.held.z);
      // Ganz oben auf dem Turm sind die Federsohlen aus: Sonst flöge er über das ganze Becken hinweg auf die Wiese.
      if (r.held.modus !== 'luft') r.vomTurm = r.held.modus === 'boden' && r.held.y > 9.5 && flach(r.held, ZEHNER) < 7;
      const k = drin ? { ...koennen(sd, r.bissen), ...PANTOFFELN[drin] } : r.vomTurm ? { ...koennen(sd, r.bissen), sprung: 0.62, tempo: 0.36, luftspruenge: 0 } : koennen(sd, r.bissen);
      if (r.lauf?.a.id === RENNEN_ID) Object.assign(k, KLASSISCH);
      const st = r.lauf?.a.stufen[r.lauf.stufe];
      const e = redet || st?.art === 'wurst' || st?.art === 'kasse' || st?.art === 'lift' ? { ...KEINE } : eingabe();
      // Drei, zwei, eins: Bis dahin steht Flo, danach läuft die Uhr an der Wand und nicht die im Spiel.
      if (r.rennen?.phase === 'start') {
        const rest = (r.rennen.startUm - performance.now()) / 1000; const n = Math.ceil(rest);
        if (rest > 0) { Object.assign(e, KEINE, { ueber: false, rolle: false, hoch: false }); if (n !== r.rennen.zahl) { r.rennen.zahl = n; if (n < 4) ton('ring', 0); } }
        else { r.rennen.phase = 'laeuft'; r.rennen.zahl = 0; if (r.lauf?.a.id === RENNEN_ID) r.lauf = { ...r.lauf, aktiv: true, uhr: 0 }; ton('pfiff'); haptik('jubel'); }
      }
      const partie = st?.art === 'fussball' ? st.partie : null;
      if (partie && !r.lauf!.kick) { r.lauf = { ...r.lauf!, kick: kickAnfang(partie) }; anstoss(r.lauf.kick!); }
      if (st?.art === 'wurst' && !r.fest) { const b = BUDEN.find((q) => q.id === st.schicht.bude)!; r.held = heldAmStart({ x: b.x, y: b.y, z: b.z, modus: 'boden', blick: b.blick, dauer: 9 }); r.gier = b.blick; kundenStellen([], [0], 0.5, b, true); }
      if (st?.art === 'kasse' && !r.fest) { const b = kassenPlatz(); r.held = heldAmStart({ x: b.x, y: b.y, z: b.z, modus: 'boden', blick: b.blick, dauer: 9 }); r.gier = b.blick; kundenStellen([], [0], 0.5, b, false); }
      if (st?.art === 'lift' && !r.fest) { const b = liftPlatz(0); r.held = heldAmStart({ x: b.x, y: b.y, z: b.z, modus: 'boden', blick: b.blick, dauer: 9 }); r.gier = b.blick; kundenStellen([], [0], 0.5, b, false); }
      const tasteSchuss = e.knopf; if (partie) { e.knopf = e.ueber = e.rolle = e.hoch = false; k.tempo = kicktempo(r.lauf!.kick!); if (r.lauf!.kick!.halt > 0) e.x = e.z = 0; }
      const versteck = st?.art === 'versteck' ? st.spiel : null;
      if (versteck && !r.lauf!.versteck) { const [o, q] = [versteckStart(versteck.revier), revier(versteck.revier)]; r.lauf = { ...r.lauf!, versteck: versteckAnfang(versteck) }; r.bande = null; r.tarnAb = r.hierAb = false; hinspringen(o, { x: q.x + (q.x - o.x) + 1, y: 0, z: q.z + (q.z - o.z) }); }
      // Augen zu und zählen: Wer sucht, darf dabei nicht loslaufen.
      if (versteck?.art === 'suchen' && r.lauf!.versteck!.phase === 'zaehlen') Object.assign(e, KEINE);
      { const g = !!versteck && (r.tasten.has('KeyG') || r.pad.gedrueckt.has(TASTE.l2)); if (g && !r.tarnTaste) r.tarnAb = true; r.tarnTaste = g; }
      const klopfen = !!versteck && r.lauf!.versteck!.vor !== null; if (klopfen) e.ueber = false;
      const passiert: Passiert = { ...r.gekauft, seite: sd.seiten.length };
      r.gekauft = {};
      r.hand = Math.max(0, r.hand - dt);
      if (r.bissen) { r.bissen = { ...r.bissen, rest: r.bissen.rest - dt }; if (r.bissen.rest <= 0) r.bissen = null; }
      // --- Tasten: F ist ÜBER am Boden und TRICK in der Luft ---
      const taste = r.tasten.has('KeyF');
      const gegner = raufNah();
      if (taste && !r.trickTaste && gegner) r.schlagAb = true;
      else if (taste && !r.trickTaste && r.held.modus === 'luft') { r.geste = gesteAb(); r.gesteId = -2; }
      if (taste && !r.trickTaste && !gegner && r.held.modus === 'boden') r.ueberAb = r.zeit;
      const umschalt = r.tasten.has('ShiftLeft');
      if (umschalt && !r.rollTaste) r.rolleAb = r.zeit;
      r.rollTaste = umschalt;
      if (!taste && r.trickTaste && r.geste && r.gesteId === -2) r.geste.los = true;
      r.trickTaste = taste;
      const freistil = r.held.modus === 'luft' && r.lauf?.traegt == null && !redet && !(r.held.rad && r.held.rad.liegt > 0);
      const [quer, vorn] = stickJetzt();
      const uebrig = r.held.modus === 'luft' && r.lande ? r.lande.zeit : 0;
      let [druck, wird]: [ReturnType<typeof trickAus> | null, ReturnType<typeof trickAus> | null] = [null, null];
      if (r.geste && freistil && !(st?.art === 'kuer' && r.lauf!.uhr > st.dauer * schwer.zeit)) { const g = gestenTakt(r.geste, vorn, quer, !r.kuer.trick && passt('halten', uebrig - 0.14, liste), dt); r.geste = g.g; druck = g.druck; wird = g.wird; } else r.geste = null;
      // Auf „Leicht“ lässt Flo von selbst rechtzeitig los.
      const haelt = !!r.geste && !(sd.schwer === 0 && uebrig < 0.3);
      // --- Bewegung ---
      // Wer auf einem Wagen steht, fährt mit; auch die Kamera dreht sich in der Kurve mit.
      const dinge = drin ? [] : fahrendeDinge(r.wagen, r.held); fahrendeSetzen(dinge);
      if (r.traeger) { const [alt, neu] = [r.traeger.ort, wagenOrt(r.wagen[r.traeger.i]!)]; if (Math.hypot(neu.x - alt.x, neu.z - alt.z) < 3) { r.held = mitgenommen(r.held, alt, neu); if (r.uhr.vor) r.uhr.vor = mitgenommen(r.uhr.vor, alt, neu); r.gier += neu.blick - alt.blick; r.traeger.ort = neu; } else r.traeger = null; }
      const vor = r.held;
      { const q = drin === 'atrium' && r.held.modus === 'boden' ? rollband(r.held) : null; if (q) r.held = { ...r.held, x: r.held.x + q.x * dt, z: r.held.z + q.z * dt }; }
      const bt = rad ? radTakt(r.held, e, radWerte(sd, r.bissen), dt, r.uhr) : takt(r.held, e, k, dt, r.uhr);
      r.held = bt.h;
      {
        const i = traegerVon(r.held, dinge); const war = r.traeger;
        // Beim Aufspringen zählt nur, wie schnell er gegenüber dem Wagen ist; beim Abspringen nimmt er dessen Schwung mit.
        const schwung = (n: number, mal: number) => { const w = r.wagen[n]!; const b = wagenOrt(w).blick; r.held = { ...r.held, vx: r.held.vx + Math.cos(b) * w.v * mal, vz: r.held.vz + Math.sin(b) * w.v * mal }; };
        if (i >= 0 && war?.i !== i) { schwung(i, -1); r.traeger = { i, ort: wagenOrt(r.wagen[i]!) }; const art = r.wagen[i]!.art; if (!r.gefahren.has(art)) { r.gefahren.add(art); ton('perfekt'); melden(art === 'bus' ? 'Schwarzfahrer!' : art === 'kutsche' ? 'Hü!' : 'Mitfahrt!', '10 Taler. Festhalten!'); verdienen(5, {}, 10); } }
        else if (i < 0 && war) { schwung(war.i, 1); r.traeger = null; }
      }
      r.hoechst = r.held.modus === 'luft' ? Math.max(r.hoechst, r.held.y) : vor.modus === 'luft' ? r.hoechst : r.held.y;
      const folge: string[] = [];
      for (const q of bt.ereignisse) {
        sz.bewegt(q.was, q.was === 'wasser' ? vor : r.held, q.kraft);
        folge.push(q.was);
        const obendrauf = () => { if (r.held.y > grund(r.held.x, r.held.z) + 0.3 && vor.rad) passiert.hinauf = 1; };
        if (rad) switch (q.was) {
          case 'sprung': case 'gross': ton('huepf', q.kraft); if (!r.held.rad!.steh) passiert.hopser = 1; continue;
          case 'punkt': ton('punkt', q.kraft); passiert.punkt = 1; obendrauf(); continue;
          case 'landung': ton('landung', q.kraft); obendrauf(); continue;
          case 'fuss': ton('fuss'); passiert.fuss = (passiert.fuss ?? 0) + 1; if (r.lauf?.a.stufen[r.lauf.stufe]?.art !== 'sektion') melden('Fuß!'); continue;
          case 'abgang': ton('abgang'); passiert.abgang = 1; passiert.fuss = (passiert.fuss ?? 0) + 1; r.kuer = KUER_LEER; melden('Abgang!', 'Zu hart gelandet. Schräg oder tiefer landen'); continue;
          case 'stoss': ton('stoss', q.kraft); continue;
          case 'kissen': ton('kissen'); sz.jubel(); continue;
          case 'hopser': ton('luft'); continue;
          case 'pogo': ton('huepf', 0.1); passiert.pogo = 1; continue;
          case 'stoppie': ton('perfekt'); passiert.stoppie = 1; continue;
          case 'perfekt': ton('perfekt'); haptik('perfekt'); continue;
          case 'feder': ton('feder'); continue;
          case 'wasser': ton('platsch'); melden('Platsch!', platsch(vor)); continue;
          default: continue;
        }
        switch (q.was) {
          case 'sprung': case 'gross': passiert.springen = 1; if (q.was === 'gross') passiert.gross = 1; ton('sprung', q.kraft); break;
          case 'luftsprung': passiert.luftsprung = 1; r.salto = 1; ton('luft'); sz.jubel(); break;
          case 'wandsprung': passiert.wandsprung = 1; ton('sprung', 0.5); break;
          case 'perfekt': ton('perfekt'); haptik('perfekt'); if (r.held.kette % 5 === 0) verdienen(3); break;
          case 'huerde': case 'kong': case 'flanke': case 'lazy': case 'dash': case 'hoch': passiert.ueber = 1; r.ueberAb = -9; ton('stuetz', q.was === 'hoch' ? 0.6 : 1); haptik('gut'); break;
          case 'kante': ton('griff', q.kraft); break;
          case 'armsprung': ton('griff', 1); haptik('perfekt'); sz.jubel(); break;
          case 'dach': passiert.kante = 1; ton('stuetz', 0.4); break;
          case 'sauber': passiert.rolle = 1; r.rolle = 1; r.salto = 0; ton('sauber', q.kraft); haptik('perfekt'); break;
          case 'praezise': passiert.praezise = 1; ton('perfekt'); haptik('perfekt'); break;
          case 'hart': r.hart = 0.45; r.salto = 0; ton('hart', q.kraft); haptik('hart'); if (r.hartGelandet++ < 3) melden('Autsch!', 'Tippe ROLLE, kurz bevor du unten ankommst'); break;
          case 'rolle': r.rolle = 1; r.salto = 0; ton('landung', q.kraft); break;
          case 'landung': ton('landung', q.kraft); break;
          case 'gleiten': ton('gleiten'); break;
          case 'wand': case 'satz': ton('wand'); break;
          case 'feder': passiert.feder = 1; ton('feder'); r.salto = 1; break;
          case 'kissen': {
            ton('kissen'); haptik('gut'); sz.jubel(); r.salto = 0;
            const [tief, wo] = [Math.round(r.hoechst - r.held.y), `${Math.round(r.held.x / 14)},${Math.round(r.held.z / 14)}`];
            if (tief < 4) break;
            const neu = !r.kissenWar.has(wo); r.kissenWar.add(wo);
            melden(`${tief} Meter tief!`, neu ? `Weich gelandet · ${Math.round(tief * 1.5)} Taler` : 'Weich gelandet'); if (neu) verdienen(tief, {}, Math.round(tief * 1.5));
            break;
          }
          case 'seil': passiert.seil = 1; ton('seil'); r.salto = 0; break;
          case 'stange': passiert.stange = 1; ton('stange'); r.salto = 0; break;
          case 'schwung': ton('schwung'); r.salto = 1; sz.jubel(); break;
          case 'laub': ton('laub'); break;
          case 'wasser': {
            ton('platsch', q.kraft); haptik('gut'); r.rolle = 0;
            const tief = Math.max(0, r.hoechst - (spiegel(r.held.x, r.held.z) ?? r.held.y)); const bad = teichBei(r.held.x, r.held.z)?.name === 'Schwanseebad';
            if (tief < 2.4 || !bad) { if (r.zeit - r.nassAb > 40) melden('Platsch!', platsch(vor)); r.nassAb = r.zeit; break; }
            // Ins Becken gibt es immer eine Note, auch ohne Turmspringen.
            const teile = r.kuer.teile.filter((w) => w.name in TRICKNAMEN).map((w) => w.name); const offen = !!r.kuer.trick && r.kuer.trick.art !== 'halten' && r.kuer.trick.art !== 'griff' && r.kuer.trick.t < 0.82;
            const im = r.lauf?.a.stufen[r.lauf.stufe]?.art === 'springen'; const n = sprungnote(tief, teile, offen, im ? r.lauf!.gezeigt : []);
            passiert.platsch = { tief, teile, offen }; r.kuer = KUER_LEER;
            melden(offen ? 'Bauchplatscher!' : `Note ${n.toFixed(1).replace('.', ',')}`, `${Math.round(tief)} Meter${offen ? ' · Erst fertig drehen, dann eintauchen' : teile.length ? ` · ${teile.slice(-3).join(' + ')}` : ' · Mit Salto gibt es mehr'}`, true);
            if (offen) { r.aua = 0.6; ton('schade'); } else { sz.jubel(); ton(n >= 8 ? 'geschafft' : 'perfekt'); verdienen(Math.round(n)); }
            break;
          }
          case 'raus': ton('stuetz', 0.4); ton('taucht', 0.2); break;
          case 'zug': ton('taucht', 0.5); break;
          case 'rums': passiert.rums = true; ton('stoss', q.kraft); haptik('hart'); break;
          default:
        }
      }
      raufen(dt, bt.ereignisse.some((q) => q.was === 'sprung' || q.was === 'gross' || q.was === 'luftsprung' || q.was === 'wandsprung'), rad);
      const kt2 = kuerTakt(r.kuer, r.held, { druck, wird, haelt, bewegt: bt.ereignisse.map((q) => q.was), rollt: rad ? rollt(r.held.rad!) : null }, dt, liste);
      r.kuer = kt2.k;
      for (const q of kt2.ereignisse) {
        if (q.was === 'los') { ton('luft'); r.salto = 0; if (GROSSE.includes(q.art) && uebrig > 1.1 && !einstellungen.reducedMotion) r.lupe = 0.6; }
        else if (q.was === 'fertig') { passiert.trick = 1; if (GROSSE.includes(q.art)) passiert.gross2 = 1; if (q.art === 'halten') passiert.halten = 1; folge.push(q.id); if (q.art === 'halten' && q.lang >= (rad ? 0.25 : 1.5)) folge.push(rad ? 'superman' : 'adler'); ton('ring', Math.min(12, r.kuer.teile.length * 2)); sz.jubel(); rufen(q.name, q.punkte); }
        else if (q.was === 'dazu' && !rad) rufen(q.name);
        if (q.was === 'sturz') passiert.sturz = true;
        if (q.was === 'sturz' && r.held.rad) { ton('abgang'); passiert.fuss = (passiert.fuss ?? 0) + 1; r.held = { ...r.held, vx: r.held.vx * 0.35, vz: r.held.vz * 0.35, ladung: 0, rad: { ...r.held.rad, liegt: 1.2, hoch: 0, hochV: 0 } }; sz.bewegt('abgang', r.held, 0.6); melden('Abgang!', q.verloren ? `${punkteText(q.verloren)} Punkte weg` : 'Erst fertig drehen, dann landen'); }
        else if (q.was === 'sturz' && r.held.modus === 'schwimmt') { /* Der Bauchplatscher ist schon gemeldet. */ }
        else if (q.was === 'sturz') { ton('schade'); r.rolle = 1; r.salto = 0; r.aua = 0.5; r.held = { ...r.held, vx: r.held.vx * 0.2, vz: r.held.vz * 0.2, fluss: 0, kette: 0 }; melden('Verstolpert', q.verloren ? `${punkteText(q.verloren)} Punkte weg` : 'Erst fertig drehen, dann landen'); }
        else if (q.was === 'gezaehlt') { passiert.kuer = q.punkte; const neu = q.punkte > (rad ? sd.rad.show : sd.kuer) && q.punkte >= 500; if (q.teile > 1 || q.punkte >= 150) { ton(q.mal >= 4 ? 'geschafft' : 'perfekt'); melden(punkteText(q.punkte), neu ? (rad ? 'Deine beste Show!' : 'Deine beste Kür!') : q.mal > 1 ? `${q.teile} Teile, mal ${q.mal}` : undefined, q.mal >= 4); } const l = kuerLohn(q.punkte); if (neu || l.xp) verdienen(l.xp, !neu ? {} : rad ? { rad: { ...standRef.current.rad, show: q.punkte } } : { kuer: q.punkte }, l.taler); }
      }
      if (rad && r.held.rad!.hochZeit >= 1 && vor.rad!.hochZeit < 1) folge.push('wheelie');
      if (folge.length) passiert.folge = folge;
      passiert.offen = r.kuer.teile.length > 0 || r.kuer.trick !== null;
      if (r.kuer.trick) r.salto = 0;
      r.salto = r.held.modus === 'luft' ? Math.max(0, r.salto - dt / 0.5) : 0;
      r.rolle = Math.max(0, r.rolle - dt / 0.72);
      if (r.held.rad && !drin) {
        const [h, w, was] = [r.held, r.held.rad, sd.rad.teile.extra]; const v = Math.hypot(h.vx, h.vz); const unten = h.modus === 'boden';
        if (was === 'karte' && unten && Math.abs(w.weg - r.knattert[0]) > 0.24 && r.zeit - r.knattert[1] > 0.05) { r.knattert = [w.weg, r.zeit]; ton('knatter', Math.min(1, v / 14)); }
        if (was === 'klingel' && v > 3 && r.bildNr % 8 === 0 && r.zeit - r.klingelt > 4 && menschenNah(h, r.zeit, 9).some((q) => Math.abs(Math.sin(Math.atan2(q.z - h.z, q.x - h.x) - h.blick)) < 0.5 && Math.cos(Math.atan2(q.z - h.z, q.x - h.x) - h.blick) > 0)) { r.klingelt = r.zeit; ton('klingel'); }
        if (was === 'funken' && unten) { const [x, z] = [h.x - Math.cos(h.blick) * 0.62, h.z - Math.sin(h.blick) * 0.62]; if (vor.modus === 'luft') sz.funken(x, h.y + 0.08, z, 'schlag', 1.6); else if (w.hochZeit > 0.15 && v > 2 && r.bildNr % 4 === 0) sz.funken(x, h.y + 0.08, z, 'schlag', 0.4); }
      }
      if (r.held.rad) { const w = r.held.rad; if (r.held.modus === 'boden') passiert.radeln = Math.hypot(r.held.x - vor.x, r.held.z - vor.z); if (w.hochZeit > 0) passiert.wheelie = dt; }
      if (r.held.ladung > 0.1 && !r.geladen && !rad) ton('laden');
      r.geladen = r.held.ladung > 0.1;
      const h = r.held;
      if (h.modus === 'boden') passiert.laufen = Math.hypot(h.x - vor.x, h.z - vor.z);
      if (h.modus === 'wand') passiert.wand = Math.max(0, h.y - vor.y);
      // --- Was rollt ---
      { const q = koerperTakt(r.koerper, h, dt); r.koerper = q.k; const s = q.stoesse[0]; if (s) ton('rollen', s.kraft); if (st?.art === 'rollen') passiert.rollt = r.koerper.filter((w) => flach(w, st.nach) < st.r).length; }

      r.aua = Math.max(0, r.aua - dt * 3);
      r.hart = Math.max(0, r.hart - dt);

      // --- Kamera folgt von selbst, solange niemand sie dreht ---
      r.schau += echt; if (partie) r.schau = 1;
      if (r.schau > 0.9) {
        const vh = Math.hypot(h.vx, h.vz);
        let [ziel, nick, zug]: [number | null, number, number] = [null, 0.02, 0];
        const spr = st?.art === 'sprung' && r.lauf!.aktiv ? st.sprung.nach : st?.art === 'reden' && redet && st.ort && flach(st.ort, h) > 1.2 ? st.ort : null;
        const gegen = partner();
        if (!gegen) r.seite = 0;
        else if (!r.seite) { const a = Math.atan2(gegen.z - h.z, gegen.x - h.x); const frei = freieSicht({ x: (h.x + gegen.x) / 2, y: h.y, z: (h.z + gegen.z) / 2 }); r.seite = frei(a + 0.62 + Math.PI) >= frei(a - 0.62 + Math.PI) ? 1 : -1; }
        const feind = r.lauf?.kampf && raufNah() ? zielFuer(r.lauf.kampf, h, 12) : null;
        if (feind) [ziel, nick, zug] = [Math.atan2(feind.z - h.z, feind.x - h.x), -0.2, 1.1];
        else if (gegen) { const a = Math.atan2(gegen.z - h.z, gegen.x - h.x); [ziel, nick, zug] = [a + r.seite * 0.62, -0.02, 3]; if (h.modus === 'boden' && vh < 1) { const d = Math.atan2(Math.sin(a - h.blick), Math.cos(a - h.blick)); h.blick += d * (1 - Math.exp(-6 * echt)); } }
        else if (rad) {
          const tor = st?.art === 'sektion' ? st.sektion.tore[r.lauf!.zahl] : null;
          const zielt = h.ladung > 0.03 && h.rad!.steh;
          // In der Sektion schaut sie zum nächsten Tor, beim Zielen steht sie still: Der Stick soll nicht wandern.
          if (zielt) [ziel, nick, zug] = [null, -0.4, 1];
          else if (tor && flach(tor, h) > 0.8 && flach(tor, h) < 16 && vh < 7) [ziel, nick, zug] = [Math.atan2(tor.z - h.z, tor.x - h.x), -0.3, 2.4];
          else if (vh > 1.6) { const d = Math.atan2(Math.sin(h.blick - r.gier), Math.cos(h.blick - r.gier)); [ziel, nick, zug] = [Math.abs(d) < 2.3 ? r.gier + d : null, h.modus === 'luft' ? -0.24 : -0.16, 1.5]; }
        }
        else if (partie) [ziel, nick, zug] = [0, -0.62, 4];
        else if (h.modus === 'boot') { const d = Math.atan2(Math.sin(h.blick - r.gier), Math.cos(h.blick - r.gier)); [ziel, nick, zug] = [Math.abs(d) < 2.4 ? r.gier + d : null, -0.3, st?.art === 'slalom' ? 1 : 1.3]; }
        else if (h.modus === 'schwimmt') { const d = Math.atan2(Math.sin(h.blick - r.gier), Math.cos(h.blick - r.gier)); [ziel, nick, zug] = [vh > 1 && Math.abs(d) < 2.2 ? r.gier + d : null, r.tauch ? -0.42 : -0.24, 0.9]; }
        else if (spr) [ziel, nick, zug] = [Math.atan2(spr.z - h.z, spr.x - h.x), st?.art === 'reden' ? -0.02 : -0.2, 2.2];
        else if (h.modus === 'wand' && h.wand) { const quer = Math.hypot(h.vx, h.vz) > Math.abs(h.vy) && vh > 5; [ziel, nick, zug] = quer ? [Math.atan2(h.vz, h.vx), 0.0, 1.6] : [Math.atan2(-h.wand.nz, -h.wand.nx), 0.2, 2.2]; }
        else if (h.modus === 'kante' && h.kante) [ziel, nick, zug] = [Math.atan2(-h.kante.nz, -h.kante.nx), -0.04, 1.8];
        else if (h.modus !== 'boden' && vh > 6) [ziel, nick, zug] = [Math.atan2(h.vz, h.vx), h.vy < -8 ? -0.34 : -0.14, Math.min(1.8, vh * 0.07)];
        // Am Boden dreht sie nur bei seitlichem Lauf nach, nie beim Umkehren.
        else if (vh > 3) { const d = Math.atan2(Math.sin(Math.atan2(h.vz, h.vx) - r.gier), Math.cos(Math.atan2(h.vz, h.vx) - r.gier)); [ziel, nick, zug] = [Math.abs(d) < 2.2 ? r.gier + d : null, -0.1, 0.9]; }
        if (ziel !== null) { const d = Math.atan2(Math.sin(ziel - r.gier), Math.cos(ziel - r.gier)); r.gier += d * (1 - Math.exp(-zug * echt)); }
        if (zug > 0) r.nick += (nick - r.nick) * (1 - Math.exp(-(rad && h.ladung > 0.03 ? 4 : 1.3) * echt));
      }

      // --- Fundstücke ---
      const mitte = { x: h.x, y: h.y + 0.9, z: h.z };
      for (const q of BLAETTER) if (!r.gefunden.has(q.id) && Math.abs(q.x - h.x) < 3 && weit(q, mitte) < 2.9) { r.gefunden.add(q.id); sz.funken(q.x, q.y, q.z, 'kern'); ton('kern'); const n = sd.blaetter.length + 1; melden(`Ginkgoblatt ${n} von ${BLAETTER.length}`); verdienen(25, { blaetter: [...sd.blaetter, q.id] }, 6); }
      for (const q of SEITEN) if (!r.gefunden.has(q.id) && weit(q, mitte) < 3.2) { r.gefunden.add(q.id); sz.funken(q.x, q.y + 0.5, q.z, 'kern'); ton('seite'); melden(`Seite ${sd.seiten.length + 1} von ${SEITEN.length}`, `„${q.vers.replace(/[„“]/g, '')}“`, true); verdienen(50, { seiten: [...sd.seiten, q.id] }, 10); }
      if (rad) for (const q of KAPPEN) if (!r.gefunden.has(q.id) && Math.abs(q.x - h.x) < 2 && flach(q, h) < 1.7 && Math.abs(q.y - h.y) < 0.9) { r.gefunden.add(q.id); sz.funken(q.x, q.y + 0.8, q.z, 'kern'); ton('kern'); const n = standRef.current.rad.kappen.length + 1; melden(`Ventilkappe ${n} von ${KAPPEN.length}`, n === KAPPEN.length ? 'Alle gefunden! 150 Taler' : undefined, n === KAPPEN.length); radVerdienen(20, { kappen: [...standRef.current.rad.kappen, q.id] }, n === KAPPEN.length ? 150 : 5); }
      if (drin) for (const q of SCHAETZE) if (q.raum === drin && !r.gefunden.has(q.id) && weit(q, mitte) < 1.9) {
        r.gefunden.add(q.id); sz.funken(q.x, q.y, q.z, 'kern'); ton('seite');
        const da = [...standRef.current.schaetze, q.id]; const alle = SCHAETZE.filter((w) => w.raum === drin); const n = alle.filter((w) => da.includes(w.id)).length;
        melden(q.was, q.satz); verdienen(15, { schaetze: da }, n === alle.length ? 60 : 3);
        if (n === alle.length) window.setTimeout(() => { ton('geschafft'); melden(`Alles entdeckt: ${HAUSNAME[drin]}`, '60 Taler', true); }, 7600);
      }
      r.talerUhr -= dt; if (r.talerUhr < 0) r.talerKette = 0;
      TALER.forEach((q, i) => { if (Math.abs(q.x - h.x) > 2.2 || r.talerWeg.has(i) || weit(q, mitte) > 2.1) return; r.talerWeg.add(i); ton('taler', r.talerKette++); r.talerUhr = 1.6; sz.funken(q.x, q.y, q.z, 'taler'); passiert.taler = (passiert.taler ?? 0) + 1; verdienen(1, { taler: standRef.current.taler + 1 }); });
      if (h.modus === 'boden') for (const q of AUSSICHTEN) if (!sd.aussichten.includes(q.id) && weit(q, h) < 5) { ton('geschafft'); sz.funken(h.x, h.y + 1, h.z, 'konfetti'); melden(q.name, 'Blätter der Umgebung stehen jetzt auf dem Plan', true); verdienen(60, { aussichten: [...standRef.current.aussichten, q.id] }, 15); }

      // --- Fußball: Der Platz hat eine Bande, und Flo bleibt darin ---
      if (partie) {
        const [L, B] = [BOLZPLATZ.b / 2 - 0.25, BOLZPLATZ.t / 2 - 0.25]; const [px, pz] = [Math.max(-L, Math.min(L, h.x - BOLZPLATZ.x)), Math.max(-B, Math.min(B, h.z - BOLZPLATZ.z))];
        if (h.x !== BOLZPLATZ.x + px || h.z !== BOLZPLATZ.z + pz) r.held = { ...h, ...welt(px, pz) };
        const l = Math.hypot(e.x, e.z); r.schuss = l > 0.25 ? { x: e.x / l, z: e.z / l } : { x: Math.cos(h.blick), z: Math.sin(h.blick) };
        const q = kickTakt(r.lauf!.kick!, partie, { x: px, z: pz, vx: h.vx, vz: h.vz, blick: h.blick }, { schuss: tasteSchuss, finte: r.zeit - r.ueberAb < 0.12, x: e.x, z: e.z }, dt);
        passiert.kick = q.k;
        for (const w of q.was) {
          if (w === 'schuss') { ton('kick', 0.8); if (q.k.ball.von === 0) { r.kickAb = r.zeit; r.kicks += 1; haptik('gut'); } } else if (w === 'tor') { ton('netz'); ton('geschafft'); sz.jubel(); sz.funken(r.held.x, r.held.y + 1.2, r.held.z, 'konfetti'); haptik('jubel'); melden('TOOOR!', `${q.k.tore[0]} : ${q.k.tore[1]}`, true); }
          else if (w === 'gegentor') { ton('netz'); ton('schade'); melden('Gegentor', `${q.k.tore[0]} : ${q.k.tore[1]}`, true); } else if (w === 'gehalten') { ton('stoss', 0.5); rufen(q.k.ball.bei === 1 ? 'Kolja hält!' : 'Gehalten!'); } else if (w === 'geklaut') { ton('stoss', 0.3); rufen('Ball weg!'); haptik('hart'); } else if (w === 'erobert') { ton('kick', 0.2); rufen('Dein Ball!'); }
          else if (w === 'finte') { ton('perfekt'); rufen('Ausgetrickst!'); } else if (w === 'bande') ton('stoss', 0.4); else if (w === 'anstoss' || w === 'schluss') ton('pfiff');
        }
        if (q.los) anstoss(q.k);
      } else r.schuss = null;
      if (versteck && r.lauf?.versteck) { verstecken(versteck, klopfen && r.zeit - r.ueberAb < 0.12, passiert, dt); if (!r.lauf) return; }
      if (st?.art === 'wurst' || st?.art === 'kasse' || st?.art === 'lift') { if (r.kasse !== undefined) { passiert.kasse = r.kasse; r.lauf = { ...r.lauf!, zahl: r.kasse }; } } else r.fest = null;
      r.kasse = undefined;
      // --- Aufträge ---
      let geringt = false;
      if (r.plauschBei) { const p = person(r.plauschBei)!; if (flach(personOrt(p, r.zeit), h) > 8) { r.plauschBei = null; setPlausch(null); } }
      if (r.fehl > 0) { r.fehl -= dt; if (r.fehl <= 0 && st?.art === 'sprung') zumAbsprung(st.sprung.von, st.sprung.nach); }
      const takte = folge.filter((q) => q === 'perfekt').length;
      if (r.lauf) {
        // Wer von einer Sprungprobe wegläuft, will sie gerade nicht.
        if (st?.art === 'sprung' && r.lauf.a.id.startsWith('s-') && flach(h, st.sprung.von) > 75) { r.lauf = null; melden('Ein andermal'); return; }
        if (/^[tl]-/.test(r.lauf.a.id) && r.lauf.zahl === 0 && !(st?.art === 'sektion' && st.sektion.oben) && flach(h, r.lauf.a.start) > 45) { r.lauf = null; melden('Ein andermal'); return; }
        // Slalom beginnt immer im Kajak, am Steg der Strecke, auch nach einem Fehlversuch.
        if (st?.art === 'slalom' && !r.lauf.slalom) { insBoot(st.kurs.steg, true); }
        const a = auftragTakt(r.lauf, r.held, passiert, dt, schwer.zeit);
        { const w = a.l.slalom?.was; if (w === 'treffer' || w === 'quak') { ton(w === 'quak' ? 'quak' : 'stoss', 0.8); haptik('hart'); melden(w === 'quak' ? 'Quak!' : 'Treibholz!', '15 Punkte weg, die Serie auch'); r.held = { ...r.held, vx: r.held.vx * 0.35, vz: r.held.vz * 0.35 }; } else if (w === 'blatt') { ton('taler', 6); sz.funken(r.held.x, r.held.y + 1, r.held.z, 'taler'); rufen('+25'); } else if (w === 'vorbei') ton('schade'); else if (w === 'tor') rufen(`+${10 * Math.min(5, a.l.slalom!.serie)}`); }
        const vorher = a.l.a === r.lauf.a && a.meldung === 'geschafft' ? { ...r.lauf, d: a.l.d, zahl: a.l.zahl, fuss: a.l.fuss } : r.lauf;
        if (/^[hpqwz]-/.test(r.lauf.a.id) && flach(h, r.lauf.a.start) > 120) { r.lauf = null; melden('Ein andermal', 'Du findest es auf dem Stadtplan'); return; }
        r.lauf = a.l;
        for (const q of a.duell ?? []) duellMelden(q, st?.art === 'duell' ? st.rivale.wer : '');
        geringt = a.meldung === 'ring';
        nachMeldung(a.meldung, vorher);
      } else {
        const g = kapitel(sd, rad);
        if (r.sperre) { const o = [...RADRENNEN.map((q) => ({ id: q.id, o: q.start })), ...[...SEKTIONEN, ...LINIEN].map((q) => ({ id: q.id, o: q.start })), ...RADSHOWS.map((q) => ({ id: q.id, o: q.ort })), ...RENNEN.map((q) => ({ id: q.id, o: q.start })), ...KUEREN.map((q) => ({ id: q.id, o: q.ort })), ...EXTRAS.map((q) => ({ id: q.id, o: q.drin ?? q.ort })), ...(g ? [{ id: g.id, o: g.start }] : [])].find((q) => q.id === r.sperre); if (!o || weit(o.o, h) > 14) r.sperre = null; }
        if (r.marke && Math.hypot(r.marke.x - h.x, r.marke.z - h.z) < 12) r.marke = null;
        // Die Geschichte beginnt von allein, sobald man am Lichtkegel ankommt.
        if (g && !r.zufall && !r.funkruf && r.sperre !== g.id && weit(g.start, h) < 7) beginnen(g);
        else if (r.zufall) { r.zufallRest -= dt; if (r.zufallRest < 0 && flach(r.zufall.start, h) > 25) r.zufall = null; }
        else if (!rad && !drin && !r.funkruf && !r.bande && sd.geschichte > 1 && istDran(r.ruhe, 'ereignis') && r.spielzeit < sd.funk - 30) { r.zufall = ereignis(sd.ereignisNr, h); r.zufallRest = 100; r.ruhe = gemeldet(r.ruhe, 'ereignis'); setStand({ ...sd, ereignisNr: sd.ereignisNr + 1 }); ton('ansage'); melden(r.zufall.titel, 'Ganz in der Nähe. Folge dem Pfeil, wenn du magst'); }
      }
      r.bilanz = bilanzTakt(r.bilanz, passiert, rad); tagwerk(passiert, rad, takte, geringt);
      funken(dt, redet || !!drin);
      bandenZiehen(dt, !!drin);
    }
    function verstecken(s: Spielart, klopfen: boolean, passiert: Passiert, dt: number) {
      const alt = r.lauf!.versteck!; if (klopfen) r.ueberAb = -9;
      // Durch eine Tonne geht man nicht hindurch, auch wenn sie nicht zum Stadtplan gehört.
      if (r.held.modus === 'boden') for (const k of [...alt.attrappen, ...alt.kinder.filter((q) => q.tarnung)]) { const [x, z] = [r.held.x - k.x, r.held.z - k.z]; const d = Math.hypot(x, z); if (d < 0.8 && d > 0.01 && Math.abs(k.y - r.held.y) < 1.1) r.held = { ...r.held, x: k.x + (x / d) * 0.8, z: k.z + (z / d) * 0.8 }; }
      const sz = szene.current!; const h = r.held; let tarnen: TarnId | null | undefined;
      if (r.tarnAb && s.art !== 'suchen') { if (alt.tarnung) tarnen = null; else if (h.modus === 'boden') tarnen = standRef.current.tarnung; if (tarnen !== undefined) { ton('plopp'); haptik('gut'); sz.klecks(h.x, h.y + 0.7, h.z, '#8a8272', 0.05); } }
      r.tarnAb = false;
      const { v, ereignisse } = versteckTakt(alt, s, h, { klopfen, ...(tarnen !== undefined ? { tarnen } : {}) }, dt);
      passiert.versteck = v; r.lauf = { ...r.lauf!, versteck: v };
      const mensch = s.art === 'suchen' && !!s.feste;
      for (const q of ereignisse) switch (q.was) {
        case 'los': ton('pfiff'); if (s.art === 'suchen') melden('Ich komme!', mensch ? 'Wo steckt er?' : `${v.kinder.length} Kinder sind versteckt`, true); else melden('Sie suchen dich!', 'Bleib aus dem gelben Licht', true); break;
        case 'gefunden': ton('geschafft'); haptik('jubel'); sz.funken(q.x, q.y + 1.2, q.z, 'taler'); melden('Gefunden!', mensch ? undefined : v.punkte < v.kinder.length ? `Noch ${v.kinder.length - v.punkte}` : 'Das waren alle!', true); break;
        case 'rennt': ton('schwung'); ton('kichern'); melden('Es rennt weg!', 'Hinterher!'); break;
        case 'kichert': ton('kichern'); melden('„Hihihi!“', wohinKichern(h, q, r.gier)); break;
        case 'leer': ton('stoss', 0.4); haptik('hart'); melden('Niemand drin', '6 Sekunden weg'); break;
        case 'gesehen': ton('ansage'); haptik('hart'); melden('Sie haben dich gesehen!', 'Schnell um die Ecke'); break;
        case 'dach': ton('ansage'); melden('Dächer gelten nicht', 'Komm wieder herunter'); break;
        case 'raus': ton('ansage'); melden('Zu weit weg', `Zurück zum ${revier(s.revier).name}`); break;
        case 'erwischt': ton('schade'); haptik('fehler'); break;
        case 'aus': if (s.art === 'verstecken') { ton('geschafft'); haptik('jubel'); } else if (v.punkte < v.kinder.length) ton('schade'); break;
      }
      if (!r.lauf.a.id.startsWith('u-') || !r.freund) return;
      if (s.art === 'platz') {
        const nein = platzGeht(s.revier, h);
        if (r.hierAb && nein) { ton('schade'); melden(nein); }
        if ((r.hierAb && !nein) || v.phase === 'aus') {
          const o = nein ? notplatz(s.revier, h) : h;
          freundVersteckt({ x: o.x, y: o.y, z: o.z, blick: h.blick, tarnung: v.tarnung });
        }
      } else if (v.phase === 'aus') freundGesucht(v.punkte > 0 ? Math.round((v.uhr + v.strafe) * 10) / 10 : null);
      r.hierAb = false;
    }
    /** Banden ziehen durch die Straßen, solange nicht ohnehin schon gerauft wird. */
    function bandenZiehen(dt: number, drin: boolean) {
      const h = r.held;
      if (r.lauf && /^[fnxy]-/.test(r.lauf.a.id)) { r.bande = null; return; }
      if (r.bande) { r.bande = bandeTakt(r.bande, h, dt); if (r.bande?.steht && !r.bandeSprach) { r.bandeSprach = true; ton('ansage'); melden(`„${r.bande.sorte.spruch}“`, h.rad ? 'Steig ab, wenn du sie aufhalten willst' : undefined); } return; }
      const sd = standRef.current;
      if (drin || r.lauf || r.zufall || r.funkruf || !istDran(r.ruhe, 'bande') || r.spielzeit > sd.funk - 30) return;
      const nr = sd.bandeNr; r.bande = neueBande(nr, h);
      // Hier ist keine Straße in der Nähe: in einer Viertelminute noch einmal nachsehen.
      if (!r.bande) { r.ruhe = { ...r.ruhe, frei: r.ruhe.frei - 15 }; return; }
      r.bandeSprach = false; r.ruhe = gemeldet(r.ruhe, 'bande'); setStand({ ...sd, bandeNr: nr + 1 });
      ton('ansage'); melden(`${r.bande.sorte.name} in der Nähe`, r.bande.strasse);
      if (nr === 0) funkSagen([`Flo, Augen auf! ${r.bande.strasse}: Da läuft eine Bande herum.`, `${r.bande.sorte.grund}. Wenn du sie siehst, halt sie auf!`]);
    }
    /** Tim im Ohr: Er meldet sich mitten im Spiel, spricht Satz für Satz und wartet dann eine Weile auf Antwort. */
    function funken(dt: number, geradeNicht: boolean) {
      const sd = standRef.current;
      r.spielzeit += dt;
      r.ruhe = ruheTakt(r.ruhe, { marke: r.lauf ? `${r.lauf.a.id}/${r.lauf.stufe}` : '', offen: stoertNicht(r.lauf), belegt: geradeNicht || !!(r.zufall || r.bande || r.funkruf || r.plauschBei || r.aufzug) }, dt);
      if (r.spielzeit - sd.spielzeit > 30) { setStand({ ...sd, spielzeit: Math.floor(r.spielzeit), bilanz: r.bilanz }); if (!geradeNicht) pruefen.current(300); }
      // Ein Großeinsatz dauert. Wer mittendrin aufhört, macht später am selben Teil weiter.
      { const l = r.lauf; const g = l && grossVon(l.a.id); if (l && g) { const n = Math.max(0, l.stufe - (l.a.stufen.length - g.stufen.length)); const j = standRef.current; if (l.stufe < l.a.stufen.length && (j.teil?.id !== g.id || j.teil.stufe !== n)) setStand({ ...j, teil: { id: g.id, stufe: n } }); } }
      const f = r.funkruf;
      if (!f) {
        if (r.spielzeit < standRef.current.funk || !istDran(r.ruhe, 'tim', r.spielzeit - standRef.current.funk)) return;
        // Ein angefangener Großeinsatz geht vor.
        const q = (sd.teil && grossVon(sd.teil.id)) || naechsterEinsatz(sd.einsaetze, sd.grosse);
        r.ruhe = gemeldet(r.ruhe, 'tim');
        funkSagen(funkspruch(q, sd.einsaetze.includes(q.id), sd.teil?.id === q.id && sd.teil.stufe > 0), q);
        ton('funk'); haptik('gut');
        return;
      }
      f.uhr += dt;
      const lang = 1.6 + f.saetze[f.nr]!.length * 0.052;
      if (f.nr < f.saetze.length - 1) { if (f.uhr > lang) { f.nr++; f.uhr = 0; ton('funk', 1); setFunk({ text: f.saetze[f.nr]!, frage: !!f.q }); } }
      // Sobald die ersten Schläge fallen, will niemand mehr lesen.
      else if (f.uhr > (f.q ? FUNK_WARTET : r.lauf?.kampf && r.lauf.kampf.hiebe > 1 ? 3 : lang)) { if (f.q) funkSpaeter(); else { r.funkruf = null; setFunk(null); } }
      else if (f.q && !stoertNicht(r.lauf)) funkSpaeter();
    }
    /** Steht jemand so nah, dass aus ÜBER der Schlag wird? */
    function raufNah(): boolean { const k = r.lauf?.kampf; return !!k && !r.held.rad && k.herzen > 0 && ['boden', 'luft'].includes(r.held.modus) && !!zielFuer(k, r.held, REICH_KNOPF); }
    function raufen(dt: number, sprung: boolean, rad: boolean) {
      const l = r.lauf;
      r.liegen = liegenTakt(r.liegen, l?.kampf ?? null, r.zeit);
      if (!l?.kampf) { r.schlagAb = r.kraftAb = false; return; }
      const sd = standRef.current;
      const q = kampfTakt(l.kampf, r.held, { schlag: r.schlagAb && !rad, sprung: sprung && !rad, waffe: sd.waffe, schwer: sd.schwer, kraft: (r.kraftAb || r.tasten.has('KeyR')) && !rad ? sd.kraft : null, blaster: sd.schiessen ? { id: sd.blasterAn, ausbau: sd.ausbau, drohne: sd.drohne } : null, feuer: !rad && (r.feuer || r.tasten.has('KeyG') || r.pad.gedrueckt.has(TASTE.l2)) }, dt);
      r.schlagAb = r.kraftAb = false;
      l.kampf = q.k;
      if (offen(q.k) > 0 || q.ereignisse.length) r.held = q.h;
      // Beim Schießen schaut er zum Ziel, auch wenn er woanders hinrennt. Ohne diese Zeile zitterte er zwischen beiden Richtungen.
      if (q.k.feuer.zielt > 0 && r.uhr.vor && r.held.modus === 'boden') r.uhr.vor = { ...r.uhr.vor, blick: r.held.blick };
      r.bestFolge = Math.max(r.bestFolge, q.k.folge);
      for (const e of q.ereignisse) raufMelden(e, q.k.folge);
    }
    function raufMelden(e: Raufmeldung, folge: number) {
      const sz = szene.current!;
      const treffer = standRef.current.waffe === 'pfanne' ? 'bong' : 'hau';
      switch (e.was) {
        case 'treffer': ton(treffer, Math.min(6, folge)); haptik('gut'); sz.funken(e.x, e.y + 0.3, e.z, 'staub'); r.stopp = 0.014; if (folge > 1) rufen(folge % 4 === 0 ? 'Volltreffer!' : `${folge} Treffer`); break;
        case 'konter': ton('perfekt'); haptik('perfekt'); rufen('Konter!'); break;
        case 'genug': r.bilanz = { ...r.bilanz, k_o: (r.bilanz.k_o ?? 0) + 1 }; ton(treffer, 6); haptik('hart'); sz.funken(e.x, e.y + 0.3, e.z, 'staub'); r.stopp = 0.05; window.setTimeout(() => ton('umfall'), 520); rufen('K. o.!'); break;
        case 'verscheucht': ton('wuff'); rufen('Husch!'); break;
        case 'ansage': ton(e.art === 'hund' ? 'wuff' : 'ansage'); break;
        case 'ausgewichen': ton('luft'); r.salto = 1; if (!einstellungen.reducedMotion) r.lupe = 0.35; rufen('Ausgewichen!'); break;
        case 'aua': ton('hau', 0); ton('aua'); haptik('hart'); r.aua = 1; r.stopp = 0.06; sz.funken(e.x, e.y + 0.3, e.z, 'staub'); break;
        case 'voll': ton('ring', 10); haptik('gut'); rufen('Kraft ist voll!'); break;
        case 'kraft': { const id = standRef.current.kraft; ton(id === 'stampf' ? 'abgang' : id === 'zeit' ? 'gleiten' : id === 'herz' ? 'perfekt' : id === 'tauben' ? 'laub' : 'schwung'); ton('feder'); haptik('jubel'); sz.kraftFunken(id, r.held); rufen(KRAEFTE[id].ruf); break; }
        case 'schuss': if (e.nr === undefined) ton('plopp'); else { const id = standRef.current.blasterAn; ton('pfft', e.nr < 0 ? 0 : id === 'kanone' ? 1 : id === 'weit' || id === 'faecher' ? 0.6 : 0.15); if (e.nr >= 0) { if (id !== 'flink') haptik('gut'); sz.klecks(e.x, e.y, e.z, tinteVon(standRef.current.tinte, e.nr), 0.02); } } break;
        case 'klecks': ton('klatsch', Math.min(1, (e.kraft ?? 0.1) * 3.4)); sz.klecks(e.x, e.y, e.z, e.farbe ?? tinteVon(standRef.current.tinte, e.nr ?? 0), e.kraft ?? 0.1); break;
        case 'leer': ton('pumpe'); break;
        case 'geladen': ton('knopf'); break;
        case 'welle': ton('gitarre'); break;
        case 'wolke': ton('schwung'); sz.funken(e.x, e.y, e.z, 'wolke'); break;
        case 'dreifach': ton('scratch'); melden('Er ist dreimal da!', 'Nur der Echte hat die goldene Feder am Hut', true); break;
        case 'benommen': ton('hart'); sz.funken(e.x, e.y - 0.8, e.z, 'staub'); rufen('Jetzt ist er offen!'); break;
        case 'klirr': ton('klirr'); sz.funken(e.x, e.y + 1.1, e.z, 'staub'); break;
        case 'wurf': case 'daneben': ton('schwung'); break;
        default:
      }
    }
    /** Die drei Aufgaben des Tages zählen nebenbei mit. */
    function tagwerk(p: Passiert, rad: boolean, takte: number, ring: boolean) {
      const alt = heuteFuer(r.heute, heute());
      const q = heuteTakt(alt, p, rad, takte, ring);
      // Meter und Sekunden ändern sich in jedem Bild; gespeichert wird erst, wenn es etwas zu feiern gibt, sonst alle paar Sekunden.
      if (q.h !== r.heute && r.zeit - r.heuteSeit > 20) { r.heuteSeit = r.zeit; setStand({ ...standRef.current, heute: q.h }); }
      r.heute = q.h;
      if (!q.fertig.length) return;
      const a = aufgabenFuer(q.h.tag);
      const alle = q.h.zahlen.every((n, i) => n >= a[i]!.anzahl);
      ton('geschafft'); melden(alle ? 'Alles für heute geschafft!' : 'Tagesaufgabe geschafft', `${a[q.fertig[0]!]!.text} · ${HEUTE_TALER + (alle ? HEUTE_ALLE : 0)} Taler`, alle);
      verdienen(30, { heute: q.h }, HEUTE_TALER + (alle ? HEUTE_ALLE : 0));
    }
    /** Was im Duell gerade passiert ist, sagt eine Zeile oben. */
    function duellMelden(q: DuellEreignis, wer: string) {
      const namen = (f: readonly TrickArt[] = []) => f.map((a) => TRICKS[a].name).join(' + ');
      if (q.was === 'zeigt') { melden(`${wer}: ${namen(q.folge)}`, 'Schau genau hin'); ton('luft'); }
      else if (q.was === 'nach') { melden('Jetzt du!', namen(q.folge)); ton('pfiff'); }
      else if (q.was === 'geschafft') { ton('ring', 8); szene.current!.jubel(); }
      else if (q.was === 'nochmal') { melden('Noch ein Versuch', namen(q.folge)); ton('schade'); }
      else if (q.was === 'vor') { melden('Du machst vor!', 'Ein Sprung, so schwer, wie du dich traust'); ton('pfiff'); }
      else if (q.was === 'schonmal') melden('Den hattest du schon', 'Denk dir etwas Neues aus');
      else if (q.was === 'antwort') { melden(`${wer} ist dran`, namen(q.folge)); ton('luft'); }
      else if (q.was === 'buchstabe') { melden(q.wort.split('').join('-'), q.wer === 'Flo' ? 'Ein Buchstabe für dich' : `Ein Buchstabe für ${wer}`, true); ton(q.wer === 'Flo' ? 'schade' : 'ring', 10); }
    }
    /** Stellt Flo auf ein Dach der Lavakette, mit Blick auf das nächste. */
    function aufsDach(l: Lauf) {
      const s = l.a.stufen[l.stufe];
      if (s?.art !== 'lava') return;
      const [o, n] = [s.lava.daecher[l.zahl]!, s.lava.daecher[l.zahl + 1] ?? s.lava.daecher[l.zahl]!];
      zumAbsprung(o, n); r.kuer = KUER_LEER;
    }
    /** Zurück auf Anfang der Sprungprobe, mit dem Blick zum Ziel. */
    function zumAbsprung(von: Ort, nach: Ort) {
      const blick = Math.atan2(nach.z - von.z, nach.x - von.x);
      r.held = heldAmStart({ x: von.x, y: von.y, z: von.z, modus: 'boden', blick });
      r.gier = blick; r.nick = -0.2; r.schau = 0;
    }

    function nachMeldung(m: Meldung, vorher: Lauf) {
      if (!m) return;
      const sz = szene.current!;
      if (vorher.a.id === RENNEN_ID) {
        if (m === 'ring') { ton('ring', vorher.zahl * 2); return; }
        const zeit = m === 'geschafft' && r.rennen ? (performance.now() - r.rennen.startUm) / 1000 : null;
        r.lauf = r.geparkt; r.geparkt = null; if (!r.lauf) r.sperre = r.rennen?.strecke ?? null;
        if (zeit !== null) { ton('geschafft'); sz.jubel(); }
        rennenZielRef.current(zeit); return;
      }
      const sd = standRef.current;
      const jetzt = r.lauf?.a.stufen[r.lauf.stufe];
      if (kampfVon(vorher.a.id) && (m === 'geschafft' || m === 'gescheitert' || m === 'weg')) {
        const q = kampfVon(vorher.a.id)!; const gut = m === 'geschafft'; const k = vorher.kampf;
        const truppen = gut ? q.truppen.length : vorher.zahl;
        const n = gut ? kampfSterne(k?.herzen ?? 0) : 0; const alt = sd.kaempfe[q.id] ?? 0;
        // Zum ersten Mal gibt es am meisten, danach zählt vor allem der Spaß.
        const xp = Math.round(lohn(q.truppen.slice(0, truppen).flat(), k?.herzen ?? 0) * (gut && !alt ? 1 : q.endlos ? 0.5 : gut ? 0.3 : 0));
        const taler = Math.round(xp / 5);
        r.lauf = null; r.sperre = null;
        if (gut) { ton('geschafft'); sz.jubel(); } else ton('schade');
        verdienen(xp, { kaempfe: q.endlos ? sd.kaempfe : n > alt ? { ...sd.kaempfe, [q.id]: n } : sd.kaempfe, truppen: q.endlos ? Math.max(sd.truppen, truppen) : sd.truppen }, taler);
        setKampfende({ id: q.id, sterne: n, truppen, rekord: !!q.endlos && truppen > sd.truppen, taler: Math.round(taler * SCHWEREN[sd.schwer].taler), folge: r.bestFolge });
        // Kurz stehen lassen: Man will die Bande liegen sehen, und der Daumen tippt noch.
        window.setTimeout(() => { if (spieltRef.current && !r.lauf && !tafelRef.current) setTafel('kampfende'); }, gut ? 1700 : 900);
        return;
      }
      if (jetzt?.art === 'rauferei' && m !== 'weiter') {
        if (vorher.a.id.startsWith('y-') && (m === 'weg' || m === 'gescheitert')) { ton('schade'); melden(m === 'weg' ? 'Abgehängt' : 'Kurz verschnaufen', 'Die Bande ist weitergezogen', true); r.lauf = r.geparkt; r.geparkt = null; return; }
        if (m === 'welle') { if (r.lauf!.zahl === 0) { r.vorRauf = { x: r.held.x, y: r.held.y, z: r.held.z }; r.bestFolge = 0; } ton('ansage'); melden(r.lauf!.zahl === 0 ? 'Sie haben dich gesehen!' : 'Da kommen noch mehr!', r.lauf!.zahl === 0 ? 'Bei ! wegspringen, dann zuschlagen' : 'Ein Herz zurück', true); }
        else if (m === 'weg') { ton('schade'); melden('Abgehängt', 'Sie stehen noch da, wenn du wiederkommst'); }
        else if (m === 'gescheitert') { ton('schade'); melden('Kurz verschnaufen', r.lauf!.ab ? `Weiter geht es bei Truppe ${r.lauf!.ab + 1}` : 'Flo hat sich weggeschlichen. Gleich noch einmal', true); const o = r.vorRauf; if (o) { r.held = heldAmStart({ ...o, modus: 'boden', blick: Math.atan2(jetzt.ort.z - o.z, jetzt.ort.x - o.x) }); r.gier = r.held.blick; } r.lauf!.d = 2.5; }
        return;
      }
      if (vorher.a.stufen[vorher.stufe]?.art === 'rauferei' && m === 'weiter') { const s3 = vorher.a.stufen[vorher.stufe] as Extract<(typeof vorher.a.stufen)[number], { art: 'rauferei' }>; const n = lohn(s3.truppen.flat(), vorher.kampf?.herzen ?? 0); sz.jubel(); melden('Gewonnen!', `Beste Folge ${r.bestFolge} · ${Math.round(n / 5)} Taler`, true); verdienen(n, {}, Math.round(n / 5)); }
      const kam = vorher.a.stufen[vorher.stufe];
      if (kam?.art === 'hin' && kam.eile && m === 'weiter') { const puenktlich = !r.abgekuerzt && vorher.uhr < kam.eile * SCHWEREN[sd.schwer].zeit; ton(puenktlich ? 'perfekt' : 'ansage'); melden(puenktlich ? 'Rechtzeitig da!' : 'Da sind sie!', puenktlich ? `${Math.round(PUENKTLICH_TALER * SCHWEREN[sd.schwer].taler)} Taler fürs Beeilen` : undefined, true); if (puenktlich) verdienen(20, {}, PUENKTLICH_TALER); return; }
      if (jetzt?.art === 'schleichen' && m === 'gescheitert') { ton('schade'); haptik('hart'); melden('Psst! Zu laut', 'Zurück. Langsam gehen oder über die Dächer', true); const o = jetzt.von; r.held = heldAmStart({ ...o, modus: 'boden', blick: Math.atan2(jetzt.ort.z - o.z, jetzt.ort.x - o.x) }); r.gier = r.held.blick; return; }
      if (jetzt?.art === 'lava' && (m === 'zurueck' || m === 'gescheitert')) { ton('schade'); sz.funken(r.held.x, r.held.y + 0.3, r.held.z, 'aua'); melden(m === 'zurueck' ? 'Heiß! Zurück aufs Dach' : 'Fünfmal im Heißen', m === 'zurueck' ? `Patzer ${r.lauf!.fuss} von ${FUSS_MAX}` : 'Noch einmal von vorn', m !== 'zurueck'); aufsDach(r.lauf!); return; }
      if (jetzt?.art === 'probe') { if (m === 'fund') { ton('ring', 4 + r.lauf!.zahl * 2); return; } if (m === 'daneben') { ton('schade'); melden('Die Folge ist gerissen', `Von vorn: ${jetzt.ziel}`); return; } }
      if (jetzt?.art === 'zuruf' && m === 'daneben') { ton('schade'); melden('Patzer!', `${r.lauf!.fuss} von ${PATZER_MAX}`); return; }
      if (m === 'gescheitert' && wasserspiel(vorher.a.id)) { const s3 = vorher.a.stufen[vorher.stufe]; ton('schade'); r.sperre = vorher.a.id; const n = r.lauf?.zahl ?? 0; r.lauf = null; if (s3?.art === 'fussball') { const k3 = passiertKick(vorher, n); melden(k3, n === 0 ? 'Unentschieden. Ein Tor mehr, und es gibt einen Stern' : 'Verloren. Beim nächsten Mal!', true); } else if (s3?.art === 'versteck') { melden(s3.spiel.art === 'suchen' ? 'Zeit um!' : 'Erwischt!', versteckSatz(s3.spiel, n, Math.round(versteckLohn(s3.spiel, n) * SCHWEREN[sd.schwer].taler)), true); verdienen(5, {}, versteckLohn(s3.spiel, n)); } else melden(`${String(n).replace('.', ',')} Punkte`, `Ein Stern ab ${markenVon(s3)?.[0] ?? 0}`, true); wiederHin(vorher.a.id); return; }
      if (m === 'fund' && jetzt?.art === 'springen') return;
      if (m === 'daneben' && jetzt?.art === 'springen') return;
      if (m === 'gescheitert' && vorher.a.id.startsWith('w-')) { const q = extra(vorher.a.id)!; ton('schade'); r.sperre = q.id; r.lauf = null; const s2 = vorher.a.stufen[vorher.stufe]; melden('F-L-O-H', s2?.art === 'duell' ? `${s2.rivale.wer}: „${s2.rivale.sieg}“` : undefined, true); return; }
      if (m === 'gescheitert' && vorher.a.id.startsWith('z-')) { ton('schade'); r.sperre = vorher.a.id; r.lauf = null; melden(`${vorher.zahl} von 12`, 'Ein Stern ab vier'); return; }
      if (m === 'ring') { ton('ring', vorher.zahl * 2); verdienen(2); if (jetzt?.art === 'sektion') sz.funken(r.held.x, r.held.y + 0.4, r.held.z, 'taler'); }
      else if (m === 'fuss' || m === 'zurueck') { ton('fuss'); melden(`Fuß ${r.lauf!.fuss} von ${FUSS_MAX}`, m === 'zurueck' ? 'Zurück zum letzten Tor' : undefined); if (m === 'zurueck' && jetzt?.art === 'sektion') hinstellen(jetzt.sektion, r.lauf!.zahl); }
      else if (m === 'gescheitert' && jetzt?.art === 'sektion') { const zeit = vorher.uhr > 1 && vorher.fuss < FUSS_MAX - 1; ton('schade'); melden(zeit ? 'Zeit um' : vorher.fuss >= FUSS_MAX - 1 ? 'Fünf Füße' : 'Zu viele Füße', 'Noch einmal von vorn', true); hinstellen(jetzt.sektion, 0); }
      else if (m === 'fund' || m === 'aufgenommen' || m === 'abgesetzt') { ton('ring', 5); if (m === 'fund') sz.funken(r.held.x, r.held.y + 1, r.held.z, 'taler'); }
      else if (m === 'daneben') { const d = r.lauf?.d ?? 99; ton('schade'); melden(d < 12 ? `${d.toFixed(1).replace('.', ',')} Meter daneben` : 'Daneben', 'Gleich noch einmal'); r.fehl = 1.1; }
      else if (m === 'gescheitert') { ton('schade'); const kuer = [...KUEREN, ...RADSHOWS].find((q) => q.id === vorher.a.id); if (kuer) melden(`${punkteText(r.lauf?.zahl || vorher.zahl)} Punkte`, `Ein Stern ab ${punkteText(kuer.marken[0])}`); else melden('Zeit um', 'Noch einmal von vorn'); if (kuer || /^[hrmev]-/.test(vorher.a.id)) { r.sperre = vorher.a.id; r.lauf = null; } }
      else if (m === 'weiter') { r.zeile = 0; r.antwort = null; ton('ring', 7); if (jetzt?.art === 'sektion') { ton('pfiff'); if (jetzt.sektion.oben) hinauf(jetzt.sektion); else if (flach(r.held, jetzt.sektion.start) < 14) hinstellen(jetzt.sektion, 0); } else if (vorher.a.stufen[vorher.stufe]?.art === 'sektion') { sz.jubel(); sz.funken(r.held.x, r.held.y + 1.2, r.held.z, 'konfetti'); melden(vorher.fuss ? `Geschafft mit ${vorher.fuss} ${vorher.fuss === 1 ? 'Fuß' : 'Füßen'}` : 'Null Fehler!', undefined, true); wertungMerken(vorher); } }
      else {
        const a = vorher.a;
        ton('geschafft'); sz.jubel(); if (!einsatzVon(a.id) && !a.id.startsWith('y-') && extra(a.id)?.art !== 'fall') sz.funken(r.held.x, r.held.y + 1.2, r.held.z, 'konfetti');
        r.lauf = null; r.zeile = 0;
        const einsatz = einsatzVon(a.id);
        if (einsatz) {
          // Die Geschichte hat gewartet und geht dort weiter, wo Tim gestört hat.
          const neuer = !standRef.current.einsaetze.includes(a.id); const gross = !!grossVon(a.id); const n = gross ? (neuer ? 500 : 300) : neuer ? 120 : 30;
          r.lauf = r.geparkt; r.geparkt = null; if (!r.lauf) r.sperre = kapitel(sd, false)?.id ?? null;
          melden('Gerettet!', `${einsatz.gerettet} · ${Math.round(n * SCHWEREN[sd.schwer].taler)} Taler`, true);
          verdienen(neuer ? a.xp : gross ? 300 : 60, { ...(gross ? { grosse: standRef.current.grosse + 1, teil: null } : {}), einsaetze: neuer ? [...standRef.current.einsaetze, a.id] : standRef.current.einsaetze, spielzeit: Math.floor(r.spielzeit), funk: Math.floor(r.spielzeit) + NAECHSTER_FUNK }, n); return;
        }
        if (a.id.startsWith('y-')) {
          const sorte = r.tat ?? SORTEN[0]!; r.lauf = r.geparkt; r.geparkt = null;
          melden('Gewonnen!', `${sorte.danach} · ${20 + sorte.leute.length * 5} Taler`, true); verdienen(a.xp, {}, 20 + sorte.leute.length * 5); return;
        }
        const ex = extra(a.id);
        if (ex) {
          const bisher = ex.sterne(sd);
          const n = wasserspiel(a.id) ? kuerSterne(vorher.zahl, markenVon(vorher.a.stufen[vorher.stufe]) ?? [0, 0, 0]) : ex.art === 'parcours' ? medaille(PARCOURS.find((q) => q.id === a.id)!.gold, vorher.uhr) : ex.art === 'lava' ? sektionSterne(vorher.fuss) : ex.art === 'zuruf' ? kuerSterne(vorher.zahl, ZURUFE.find((q) => q.id === a.id)!.marken) : 3;
          if (ex.art === 'haus') { r.sperre = a.id; const da = standRef.current.haeuser; melden('Geschafft!', `${ex.name} · ${bisher ? 20 : 100} Taler`, true); verdienen(bisher ? 60 : a.xp, { haeuser: da.includes(a.id) ? da : [...da, a.id] }, bisher ? 20 : 100); return; }
          if (ex.art === 'wasser' && !wasserspiel(a.id)) { r.sperre = a.id; melden('Geschafft!', `${ex.name} · ${bisher ? 20 : 120} Taler`, true); verdienen(bisher ? 60 : a.xp, { wasser: { ...standRef.current.wasser, [a.id]: 3 } }, bisher ? 20 : 120); return; }
          if (ex.art === 'fall') { r.sperre = a.id; melden('Fall gelöst!', `${ex.name} · ${bisher ? 30 : 150} Taler`, true); verdienen(bisher ? 80 : a.xp, { faelle: standRef.current.faelle.includes(a.id) ? standRef.current.faelle : [...standRef.current.faelle, a.id] }, bisher ? 30 : 150); return; }
          const mehr = Math.max(0, n - bisher);
          r.sperre = a.id;
          const zeile = '★'.repeat(n) + '☆'.repeat(3 - n);
          const s2 = vorher.a.stufen[vorher.stufe];
          if (ex.art === 'parcours') melden(`${MEDAILLE[n]}!`, `${vorher.uhr.toFixed(1).replace('.', ',')} Sekunden · Gold ab ${PARCOURS.find((q) => q.id === a.id)!.gold}`, true);
          else if (ex.art === 'lava') melden(zeile, vorher.fuss ? `${vorher.fuss}-mal im Heißen · ${vorher.uhr.toFixed(1).replace('.', ',')} Sekunden` : `Kein einziger Patzer! ${vorher.uhr.toFixed(1).replace('.', ',')} Sekunden`, true);
          else if (s2?.art === 'fussball') melden(zeile, `${passiertKick(vorher, vorher.zahl)} gewonnen${n < 3 ? ` · ${'★'.repeat(n + 1)} ab ${KICKMARKEN[n]} Toren Vorsprung` : ' · Weltklasse!'}`, true);
          else if (s2?.art === 'versteck') melden(zeile, versteckSatz(s2.spiel, vorher.zahl, Math.round((mehr * 12 + versteckLohn(s2.spiel, vorher.zahl)) * SCHWEREN[sd.schwer].taler)), true);
          else if (ex.art === 'wasser' || ex.art === 'mini') { const mk = markenVon(s2); const z3 = (q: number) => q.toFixed(s2?.art === 'springen' ? 1 : 0).replace('.', ','); melden(zeile, `${z3(vorher.zahl)} Punkte${mk && n < 3 ? ` · ${'★'.repeat(n + 1)} ab ${mk[n]}` : ' · Besser geht es nicht!'}`, true); }
          else if (ex.art === 'zuruf') melden(zeile, `${vorher.zahl} Tricks auf Zuruf`, true);
          else if (s2?.art === 'duell') melden('Gewonnen!', `${s2.rivale.wer}: „${s2.rivale.verloren}“`, true);
          else melden('Bestanden!', bisher ? ex.name : `${ex.name} · 20 Taler`, true);
          { const gold = PARCOURS.find((q) => q.id === a.id)?.gold; const mk = markenVon(s2);
            if (ex.art === 'parcours' || ex.art === 'lava') werten(a.id, ex.name, n, vorher.uhr, n > 2 ? null : gold ? `Gold gibt es ab ${gold} Sekunden` : 'Drei Sterne gibt es ohne Patzer');
            else if (ex.art === 'mini' || ex.art === 'wasser') werten(a.id, ex.name, n, vorher.zahl, mk && n < 3 ? `${n + 1} Sterne gibt es ab ${mk[n]} ${s2?.art === 'fussball' ? 'Toren Vorsprung' : s2?.art === 'versteck' ? (s2.spiel.art === 'suchen' ? 'Kindern' : 'Sekunden') : 'Punkten'}` : null); }
          const [st1, st2] = [standRef.current, standRef.current.rad];
          const drin = (l: string[]) => (l.includes(a.id) ? l : [...l, a.id]);
          const dazu: Partial<Stand> = ex.art === 'wasser' || ex.art === 'mini' ? { wasser: { ...st1.wasser, [a.id]: Math.max(bisher, n) } } : ex.art === 'parcours' ? { parcours: { ...st1.parcours, [a.id]: Math.max(bisher, n) } } : ex.art === 'lava' ? { lava: { ...st1.lava, [a.id]: Math.max(bisher, n) } } : ex.art === 'duell' ? { duelle: drin(st1.duelle) } : ex.art === 'zuruf' ? { rad: { ...st2, zurufe: { ...st2.zurufe, [a.id]: Math.max(bisher, n) } } } : ex.rad ? { rad: { ...st2, proben: drin(st2.proben) } } : { proben: drin(st1.proben) };
          verdienen(10 + mehr * 22, dazu, ex.art === 'lava' || ex.art === 'zuruf' || ex.art === 'parcours' || ex.art === 'wasser' || ex.art === 'mini' ? mehr * 12 + (s2?.art === 'versteck' ? versteckLohn(s2.spiel, vorher.zahl) : s2?.art === 'wurst' || s2?.art === 'kasse' || s2?.art === 'lift' ? Math.round(vorher.zahl / 60) : 0) : mehr ? (ex.art === 'duell' ? 40 : 20) : 2);
          wiederHin(a.id); return;
        }
        if (/^[tl]-/.test(a.id)) { const n = sektionSterne(vorher.fuss); r.sperre = a.id; melden('★'.repeat(n) + '☆'.repeat(3 - n), n === 3 ? 'Null Fehler!' : `${vorher.fuss} ${vorher.fuss === 1 ? 'Fuß' : 'Füße'} · drei Sterne ohne Fuß`, true); wertungMerken(vorher); return; }
        if (a.id.startsWith('v-')) { const q = RADSHOWS.find((w) => w.id === a.id)!; const n = kuerSterne(vorher.zahl, q.marken); const best = sd.rad.shows[a.id] ?? 0; r.sperre = a.id; werten(a.id, q.name, n, vorher.zahl, n < 3 ? `${n + 1} Sterne gibt es ab ${punkteText(q.marken[n]!)} Punkten` : null); melden('★'.repeat(n) + '☆'.repeat(3 - n), `${punkteText(vorher.zahl)} Punkte${n < 3 ? ` · ${n + 1} Sterne ab ${punkteText(q.marken[n]!)}` : ''}`, true); radVerdienen(10 + Math.max(0, n - best) * 25, { shows: { ...standRef.current.rad.shows, [a.id]: Math.max(best, n) } }, Math.max(0, n - best) * 12); return; }
        const radrennen = RADRENNEN.find((q) => q.id === a.id);
        if (radrennen) { const n = medaille(radrennen.gold, vorher.uhr); const best = sd.rad.rennen[a.id] ?? 0; r.sperre = a.id; werten(a.id, radrennen.name, n, vorher.uhr, n < 3 ? `Gold gibt es ab ${radrennen.gold} Sekunden` : null); melden(`${MEDAILLE[n]}!`, `${vorher.uhr.toFixed(1).replace('.', ',')} Sekunden · Gold ab ${radrennen.gold}`, true); radVerdienen(15 + Math.max(0, n - best) * 30, { rennen: { ...sd.rad.rennen, [a.id]: Math.max(best, n) } }, 5 + Math.max(0, n - best) * 12); return; }
        if (a.id.startsWith('k')) { const nr = RADGESCHICHTE.findIndex((q) => q.id === a.id) + 1; melden('Geschafft', `${a.titel} · 40 Taler`, true); radVerdienen(a.xp, { kapitel: Math.max(sd.rad.kapitel, nr) }, 40); const n = RADGESCHICHTE[nr]; if (n && weit(n.start, r.held) < 7) r.sperre = n.id; if (a.danach) r.lauf = laufAnfang({ id: 'ende', titel: a.titel, start: a.start, xp: 0, stufen: [{ art: 'reden', ziel: 'Hör Juno zu', zeilen: a.danach }] }); return; }
        const rennen = RENNEN.find((q) => q.id === a.id);
        const probeSprung = SPRUENGE.find((q) => q.id === a.id);
        if (rennen) { const n = medaille(rennen.gold, vorher.uhr); const best = sd.rennen[a.id] ?? 0; r.sperre = a.id; werten(a.id, rennen.name, n, vorher.uhr, n < 3 ? `Gold gibt es ab ${rennen.gold} Sekunden` : null); melden(`${MEDAILLE[n]}!`, `${vorher.uhr.toFixed(1).replace('.', ',')} Sekunden · Gold ab ${rennen.gold}`, true); verdienen(15 + Math.max(0, n - best) * 30, { rennen: { ...sd.rennen, [a.id]: Math.max(best, n) } }, 5 + Math.max(0, n - best) * 12); }
        else if (probeSprung) { const n = sprungSterne(vorher.d ?? 9); const best = sd.spruenge[a.id] ?? 0; melden('★'.repeat(n) + '☆'.repeat(3 - n), n === 3 ? 'Genau in die Mitte!' : `${(vorher.d ?? 0).toFixed(1).replace('.', ',')} Meter von der Mitte`, true); verdienen(8 + Math.max(0, n - best) * 20, { spruenge: { ...sd.spruenge, [a.id]: Math.max(best, n) } }, Math.max(0, n - best) * 10); }
        else if (a.id.startsWith('f-')) { const q = KUEREN.find((w) => w.id === a.id)!; const n = kuerSterne(vorher.zahl, q.marken); const best = sd.kueren[a.id] ?? 0; r.sperre = a.id; werten(a.id, q.name, n, vorher.zahl, n < 3 ? `${n + 1} Sterne gibt es ab ${punkteText(q.marken[n]!)} Punkten` : null); melden('★'.repeat(n) + '☆'.repeat(3 - n), `${punkteText(vorher.zahl)} Punkte${n < 3 ? ` · ${n + 1} Sterne ab ${punkteText(q.marken[n]!)}` : ''}`, true); verdienen(10 + Math.max(0, n - best) * 25, { kueren: { ...standRef.current.kueren, [a.id]: Math.max(best, n) } }, Math.max(0, n - best) * 12); }
        else if (a.id.startsWith('g')) { const nr = GESCHICHTE.findIndex((q) => q.id === a.id) + 1; if (a.id === 'g10') { r.sterne = 75; r.tag = Math.floor(r.tag) + 0.55; } melden('Geschafft', `${a.titel} · 40 Taler`, true); verdienen(a.xp, { geschichte: Math.max(sd.geschichte, nr) }, 40); const n = GESCHICHTE[nr]; if (n && weit(n.start, r.held) < 7) r.sperre = n.id; if (a.danach) r.lauf = laufAnfang({ id: 'ende', titel: 'Knotennacht', start: a.start, xp: 0, stufen: [{ art: 'reden', ziel: 'Hör Juno zu', zeilen: a.danach }] }); }
        else if (a.id.startsWith('e-')) { melden('Danke!', `${a.titel} · 15 Taler`); verdienen(a.xp, { ereignisse: sd.ereignisse + 1 }, 15); }
      }
    }
    /** Sterne einer Sektion oder Dachlinie; auch die aus der Geschichte zählen. */
    function wertungMerken(l: Lauf) {
      const st = l.a.stufen[l.stufe];
      if (st?.art !== 'sektion') return;
      const q = st.sektion;
      const feld = q.oben ? 'linien' : 'sektionen';
      const alt = standRef.current.rad[feld][q.id] ?? 0;
      const n = sektionSterne(l.fuss);
      radVerdienen(12 + Math.max(0, n - alt) * 28, { [feld]: { ...standRef.current.rad[feld], [q.id]: Math.max(alt, n) } }, 3 + Math.max(0, n - alt) * 12);
    }
    nachMeldungRef.current = nachMeldung;

    function angebotJetzt(): Angebot | null {
      const h = r.held;
      const sd = standRef.current;
      const s = r.lauf?.a.stufen[r.lauf.stufe];
      // --- Am und im Wasser ---
      if (h.modus === 'boot') { if (s?.art === 'slalom' || s?.art === 'boot') return null; if (r.lauf && s?.art === 'reden' && s.ort && weit(h, s.ort) < 9) return null; const o = landung(h); return o ? { art: 'raus', id: 'raus', titel: 'Aussteigen', text: o.steg ? 'Am Steg festmachen' : 'Ans Ufer' } : null; }
      const turm = (): Angebot => ({ art: 'turm', id: 'turm', titel: s?.art === 'springen' ? 'Wieder hinauf' : 'Auf den Zehner', text: 'Zehn Meter über dem Wasser' });
      if (s?.art === 'springen' && !h.rad && flach(h, ZEHNER) < 60 && (h.modus === 'schwimmt' || (h.modus === 'boden' && h.y < 2))) return turm();
      if (h.modus !== 'boden' || r.aufzug || (s?.art === 'reden' && (!s.ort || weit(h, s.ort) < 9)) || befragt(s, h) || s?.art === 'vergleich') return null;
      const drin = raumBei(h.x, h.z);
      if (drin && flach(tuer(drin).innen, h) < 2.4 && Math.abs(tuer(drin).innen.y - h.y) < 1.5) return { art: 'tuer', id: drin, titel: 'Hinausgehen', text: 'Zurück auf die Straße' };
      if (drin === 'jakob') { if (weit(DACHTUER.innen, h) < 2.2) return { art: 'dach', id: 'hinaus', titel: 'Hinaus aufs Dach', text: '44 Meter über Weimar' }; const i = AUFZUG.findIndex((q) => weit(q, h) < 1.9); if (i >= 0) return { art: 'lift', id: String(i), titel: 'Aufzug fahren', text: 'Eingang, 6, 12 oder das Dach' }; }
      if (!drin && aufDemJakob(h) && weit(DACHTUER.aussen, h) < 2.6 && (!r.lauf || r.lauf.a.id === 'i-jakob')) return { art: 'dach', id: 'hinein', titel: 'Hinein zu Tim', text: 'Durch die Dachtür in den zwölften Stock' };
      // Mit einem Auftrag geht es nur hinein, wenn der dort weitergeht. Sonst wäre jede Haustür ein Versteck vor der Uhr.
      const vor = drin ? undefined : HAUSTUEREN.find((q) => flach(q.aussen, h) < 3.4 && h.y < 3);
      if (vor && (!r.lauf || HAUSMISSIONEN.some((q) => q.id === r.lauf!.a.id && q.raum === vor.id))) { const n = SCHAETZE.filter((q) => q.raum === vor.id); return { art: 'tuer', id: vor.id, titel: h.rad ? 'Absteigen und hinein' : 'Hineingehen', text: `${vor.haus} · ${n.filter((q) => sd.schaetze.includes(q.id)).length} von ${n.length} entdeckt` }; }
      if (!r.lauf || stoertNicht(r.lauf)) { const q = r.freunde?.bilder().find((f) => weit(f.held, h) < 4.5); if (q && !r.gefragt && !r.eingang && !r.rennen) return { art: 'freund', id: q.name, titel: `${q.name} ist hier`, text: 'Grüßen oder ein Rennen' }; }
      if (r.zufall && !r.lauf && !h.rad && !drin && flach(r.zufall.start, h) < 16) return { art: 'ereignis', id: r.zufall.id, titel: `${r.zufall.titel}: helfen`, text: r.zufall.stufen[0]!.ziel };
      if (r.bande && !h.rad && !drin && stoertNicht(r.lauf) && bandeWeit(r.bande, h) < 12) return { art: 'bande', id: 'bande', titel: 'Aufhalten!', text: r.bande.sorte.grund };
      if (s?.art === 'reden') return null;
      const b: Bude | undefined = BUDEN.find((q) => flach(q, h) < 4.6 && Math.abs(q.y - h.y) < 2);
      if (b && !(b.art === 'laden' && h.rad)) return b.art === 'laden' ? { art: 'laden', id: b.id, titel: 'Klamotten ansehen', text: b.name } : { art: 'bude', id: b.id, titel: b.art === 'wurst' ? 'Bratwurst kaufen' : 'Eine Kugel Eis kaufen', text: `${b.preis} Taler · ${b.art === 'wurst' ? '1 Minute schneller' : '1 Minute leichter'}` };
      if (!h.rad && !drin && (!r.lauf || s?.art === 'boot' || (s?.art === 'hin' && !s.frist))) { const i = STEGE.findIndex((q) => weit(einstieg(q), h) < 3.2); if (i >= 0) return { art: 'boot', id: String(i), titel: 'Ins Kajak steigen', text: `${STEGE[i]!.name} · Paddeln auf der Ilm` }; }
      // Wer nur irgendwohin muss, darf auch mit einem Auftrag Bus fahren. Gegen die Uhr nicht.
      if (r.lauf && !(s?.art === 'hin' && !s.frist && s.traegt !== 'eis' && s.traegt !== 'paket')) return null;
      const halt = HALTESTELLEN.find((q) => weit(haltOrt(q), h) < 4);
      if (halt) return { art: 'bus', id: halt.id, titel: 'Mit dem Bus fahren', text: `Haltestelle ${halt.name}` };
      if (r.lauf) return null;
      if (!h.rad && r.sperre !== null && r.sperre.startsWith('b-') && flach(h, ZEHNER) < 16 && h.y < 2) return turm();
      const ex = EXTRAS.find((q) => (q.rad === !!h.rad || q.art === 'fall') && weit(q.drin ?? q.ort, h) < (q.art === 'duell' ? 4.5 : 5.5) && q.id !== r.sperre && (!q.drin || Math.abs(q.drin.y - h.y) < 2.5));
      if (ex) { const n = ex.sterne(sd); return { art: 'extra', id: ex.id, titel: ex.titel, text: `${ex.text}${n ? (ex.art === 'lava' || ex.art === 'zuruf' || ex.art === 'parcours' || wasserspiel(ex.id) ? ` · bisher ${'★'.repeat(n)}` : ' · geschafft ✓') : ''}` }; }
      if (h.rad) {
        const sterne = (n: number | undefined) => (n ? ` · bisher ${'★'.repeat(n)}` : '');
        const q = [...SEKTIONEN, ...LINIEN].find((w) => weit(w.start, h) < 4.5 && w.id !== r.sperre);
        if (q) return { art: 'sektion', id: q.id, titel: `${q.oben ? 'Dachlinie' : 'Sektion'}: ${q.name}`, text: `${q.oben ? 'Mit dem Bauaufzug hinauf' : `${q.tore.length} Tore, ${['', 'leicht', 'mittel', 'schwer'][q.schwer]}`}${sterne(sd.rad.sektionen[q.id] ?? sd.rad.linien[q.id])}` };
        const m = RADRENNEN.find((w) => weit(w.start, h) < 9 && w.id !== r.sperre);
        if (m) return { art: 'rennen', id: m.id, titel: `Rennen: ${m.name}`, text: `Gold ab ${m.gold} s${sd.rad.rennen[m.id] ? ` · bisher ${MEDAILLE[sd.rad.rennen[m.id]!]}` : ''}` };
        const v = RADSHOWS.find((w) => weit(w.ort, h) < 6 && w.id !== r.sperre);
        if (v) return { art: 'kuer', id: v.id, titel: `Show: ${v.name}`, text: `40 Sekunden Tricks${sterne(sd.rad.shows[v.id])}` };
        const p = r.plauschBei ? undefined : PERSONEN.find((w) => { const o = personOrt(w, r.zeit); return flach(o, h) < 3.6 && Math.abs(o.y - h.y) < 2; });
        return p ? { art: 'reden', id: p.id, titel: `Mit ${p.id} reden`, text: p.rolle } : null;
      }
      const re = RENNEN.find((q) => weit(q.start, h) < 9 && q.id !== r.sperre);
      if (re) return { art: 'rennen', id: re.id, titel: `Rennen: ${re.name}`, text: `Gold ab ${re.gold} s${sd.rennen[re.id] ? ` · bisher ${MEDAILLE[sd.rennen[re.id]!]}` : ''}` };
      const sp = SPRUENGE.find((q) => weit(q.von, h) < 4);
      if (sp) return { art: 'sprung', id: sp.id, titel: `Sprung: ${sp.name}`, text: `${sp.weit} Meter${sd.spruenge[sp.id] ? ` · bisher ${'★'.repeat(sd.spruenge[sp.id]!)}` : ''}` };
      const ku = KUEREN.find((q) => weit(q.ort, h) < 6 && q.id !== r.sperre);
      if (ku) return { art: 'kuer', id: ku.id, titel: `Kür: ${ku.name}`, text: `40 Sekunden Tricks${sd.kueren[ku.id] ? ` · bisher ${'★'.repeat(sd.kueren[ku.id]!)}` : ''}` };
      const p = r.plauschBei ? undefined : PERSONEN.find((q) => { const o = personOrt(q, r.zeit); return flach(o, h) < 3.6 && Math.abs(o.y - h.y) < 2; });
      return p ? { art: 'reden', id: p.id, titel: `Mit ${p.id} reden`, text: p.rolle } : null;
    }

    /** Die schnelle Musik: Verfolgung, Rennen und alles, was gegen die Uhr geht. */
    const hetzt = () => { const l = r.lauf; const s = l?.a.stufen[l.stufe]; return !!s && (s.art === 'jagd' || (s.art === 'rauferei' && !!l?.aktiv) || s.art === 'lava' || s.art === 'parcours' || (s.art === 'ringe' && l.zahl > 0) || ('frist' in s && !!s.frist && s.art !== 'sektion' && (l.aktiv || s.art === 'hin'))); };
    const gerufen = (l: Lauf) => { const s = l.a.stufen[l.stufe]; return s?.art === 'zuruf' ? zuruf(s.zuruf, l.erledigt[0] ?? 0) : null; };
    /** Sagt am Anfang, worum es geht, und danach nur, was als Nächstes anders ist als eine Mauer. */
    const parcoursTipp = (l: Lauf) => { const s = l.a.stufen[l.stufe]; if (s?.art !== 'parcours') return ''; if (l.a.id === RENNEN_ID && !l.aktiv) return 'Ohne Federsohlen! Tippe ÜBER vor jeder Mauer'; const t = s.parcours.tore[l.zahl]; return !l.aktiv ? 'Lauf los, dann läuft die Uhr. ÜBER macht dich an jeder Mauer schneller' : t?.art === 'reck' ? 'Spring an die Stange und tippe dich vorn im Schwung ab' : t?.art === 'stein' ? 'Hier musst du oben landen' : t?.art === 'wende' ? 'Umdrehen hinter der Linie!' : ''; };
    const duellTipp = (l: Lauf) => { const d = l.duell; const namen = d?.folge.map((a) => `${TRICKS[a].name} (${TRICKS[a].wie})`).join(' + ') ?? ''; return !d || d.phase === 'bereit' ? '' : d.phase === 'nach' ? `Mach nach: ${namen}` : d.phase === 'zeigt' ? `Schau hin: ${namen}` : d.phase === 'vor' ? 'Mach etwas vor, das schwer nachzumachen ist' : ''; };
    /** Was gerade vor Flo steht. ÜBER leuchtet erst, wenn ein Tipp auch wirkt. */
    const kommtWas = (): Ui['vorn'] => {
      const h = r.held;
      if (h.modus !== 'boden' || h.rad) return null;
      const e = eingabe();
      const [v, l] = [Math.hypot(h.vx, h.vz), Math.hypot(e.x, e.z)];
      const [ux, uz] = v > 2 ? [h.vx / v, h.vz / v] : l > 0.2 ? [e.x / l, e.z / l] : [Math.cos(h.blick), Math.sin(h.blick)];
      const q = hindernis(h, ux, uz, 3 + v * 0.7);
      return !q ? null : v > 2 && q.ab < 0.6 + v * 0.65 ? 'nah' : 'weit';
    };

    /** Zieht der Stick gegen die Fahrt? */
    const bremst = () => { const e = eingabe(); return e.x * Math.cos(r.held.blick) + e.z * Math.sin(r.held.blick) < -0.4; };
    /** Worauf Flo gerade balanciert. Daraus wächst der Punktetopf auch am Boden. */
    const rollt = (w: Rad) => (w.hochZeit > 0.4 ? { id: 'wheelie', name: 'Wheelie', zeit: w.hochZeit } : w.vornZeit > 0.25 ? { id: 'stoppie', name: 'Stoppie', zeit: w.vornZeit * 3 } : w.pogo > 0.8 ? { id: 'pogo', name: 'Pogo', zeit: Math.min(2.5, w.pogo) } : null);
    const rufen = (name: string, punkte?: number) => { const q = ruf.current; if (!q) return; q.textContent = punkte ? `${name} +${punkte}` : name; q.style.opacity = '1'; window.clearTimeout(rufUhr.current); rufUhr.current = window.setTimeout(() => { q.style.opacity = '0'; }, 850); if (!einstellungen.reducedMotion) q.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.12)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out' }); };

    function uiBauen() {
      if (!spieltRef.current) return;
      const h = r.held;
      const sd = standRef.current;
      const l = r.lauf;
      const s = l?.a.stufen[l.stufe] ?? null;
      const z0 = (l ? zielOrte(l) : ziele())[0] ?? r.marke;
      const z = z0 ? durchDieTuer(h, z0) : null;
      const raum = raumBei(h.x, h.z);
      const g = kapitel(sd, !!h.rad);
      const redet = s?.art === 'reden' && (!s.ort || weit(h, s.ort) < 9) ? s : null;
      const zeile = redet ? r.antwort ?? redet.zeilen[Math.min(r.zeile, redet.zeilen.length - 1)]! : null;
      const letzte = !!redet && r.zeile >= redet.zeilen.length - 1;
      const sf = stufe(sd.xp);
      const kuerUhr = s?.art === 'kuer' ? Math.max(0, s.dauer * SCHWEREN[sd.schwer].zeit - l!.uhr) : null;
      const naechsterTrick = h.modus === 'luft' && l?.traegt == null ? ((q) => trickAus(q[1], q[0]).art)(stickJetzt()) : null;
      const teile = r.kuer.teile;
      const frist = s?.art === 'zuruf' && l!.aktiv ? Math.max(0, gerufen(l!)!.zeit * SCHWEREN[sd.schwer].zeit - l!.uhr) : s && 'frist' in s && s.frist && (l!.aktiv || s.art === 'hin') ? Math.max(0, s.frist * SCHWEREN[sd.schwer].zeit - l!.uhr) : s?.art === 'hin' && s.eile && !r.abgekuerzt ? Math.max(0, s.eile * SCHWEREN[sd.schwer].zeit - l!.uhr) || null : null;
      const angebot = angebotJetzt();
      woIchBin({ wo: 'leapcity', was: l ? l.a.id : h.rad ? 'rad' : '', level: 0, stufe: sf.stufe });
      const gross = l && grossVon(l.a.id);
      // Nachsehen, was der Server weiß: solange eine Antwort oder ein Ergebnis aussteht.
      { const jetzt = performance.now();
        if (r.eingang && jetzt - r.eingang.seit > ANTWORT_FRIST * 1000) setEingang(null);
        if (r.gefragt && jetzt - r.gefragt.seit > (ANTWORT_FRIST + 4) * 1000) { melden('Keine Antwort', `${r.gefragt.name} hat gerade zu tun`); setGefragt(null); }
        if ((r.gefragt || r.rennen?.phase === 'ziel') && jetzt - r.rennBlick > 3000) rennenSehenRef.current(); }
      const imRennen = r.rennen && r.rennen.phase !== 'ziel' ? r.freunde?.bilder().find((q) => q.name === r.rennen!.name) : undefined;
      const neu: Ui = {
        rennen: r.rennen ? { name: r.rennen.name, zahl: r.rennen.phase === 'start' ? Math.max(1, Math.ceil((r.rennen.startUm - performance.now()) / 1000)) : null, vorn: r.rennen.phase === 'laeuft' && imRennen && l ? liegtVorn(r.rennen.strecke, { tore: l.zahl, ort: h }, { tore: imRennen.tore, ort: imRennen.held }) : null, ziel: r.rennen.phase === 'ziel' } : null,
        stoerbar: stoertNicht(l), mit: r.freunde?.bilder().length ?? 0,
        kmh: kmh(h), stufe: sf.stufe, xp: Math.round((sf.rest / sf.braucht) * 50) / 50, titel: gross ? `Großeinsatz · Teil ${Math.max(1, l!.stufe - (l!.a.stufen.length - gross.stufen.length) + 1)} von ${gross.stufen.length}` : l?.a.titel ?? (r.zufall ? r.zufall.titel : r.marke ? 'Deine Marke' : g ? 'Nächstes Kapitel' : 'Freies Spiel'), wo: ortsName(h.x, h.z, h.y), taler: sd.taler, bissen: r.bissen ? { art: r.bissen.art, rest: Math.ceil(r.bissen.rest / 5) * 5 } : null,
        ziel: s?.ziel ?? (r.zufall ? 'Sieh nach, was los ist' : r.marke ? 'Zu deiner Marke' : g ? g.titel : h.rad ? 'Fahr, wohin du willst' : 'Lauf, wohin du willst'), tipp: s?.art === 'rauferei' && standRef.current.schiessen && !h.rad && l!.kampf && l!.zahl === 0 && l!.kampf.feuer.schuesse < 3 ? (r.pad.an ? 'LT halten: Flo schießt und zielt von selbst' : 'FEUER halten: Flo schießt und zielt von selbst') : s?.art === 'versteck' ? versteckTipp(s.spiel, l!.versteck ?? null) : s?.art === 'fussball' ? ((l!.kick?.uhr ?? 0) < 7 && !l!.kick?.tore[0] ? 'SCHUSS lang halten: harter Schuss. Rotes ! beim Gegner: tippe FINTE' : '') : s?.art === 'lernen' ? s.tipp : s?.art === 'schleichen' ? ((l!.d ?? 0) > 0.05 ? '' : 'Drück den Stick nur ein bisschen. Klettern ist leise, Landen nicht') : s?.art === 'sprung' && !l!.aktiv && !l!.fliegt ? 'Stell dich in den blauen Ring, lade die Federn und triff die Mitte' : s?.art === 'rollen' ? 'Lauf dagegen und schieb es vor dir her' : s?.art === 'sektion' && l!.zahl === 0 && !r.aufzug ? (s.sektion.oben ? 'Rolle über den Steg. Hindernisse überspringst du im Fahren' : 'Stehen, HÜPF halten, mit dem Stick zielen, loslassen') : s?.art === 'parcours' ? parcoursTipp(l!) : s?.art === 'probe' ? (l!.erledigt.length ? '' : s.probe.text) : s?.art === 'lava' ? (l!.zahl ? '' : 'Spring zum Lichtkegel. Den Boden darfst du höchstens viermal berühren') : s?.art === 'zuruf' ? (l!.aktiv ? `Tilda ruft: ${RADTRICKS[gerufen(l!)!.art].name}!` : 'Spring los, dann ruft Tilda') : s?.art === 'duell' ? duellTipp(l!) : s?.art === 'kuer' ? (l!.aktiv ? '' : `Spring los, dann läuft die Uhr. Drei Sterne ab ${punkteText(s.marken[2])}`) : '',
        rauf: s?.art === 'rauferei' && l!.kampf ? { herzen: l!.kampf.herzen, voll: l!.kampf.voll, folge: l!.kampf.folge, nah: raufNah(), konter: l!.kampf.konter > 0, kraft: l!.kampf.ladung >= 1 ? 1 : Math.floor(l!.kampf.ladung * 20) / 20, offen: offen(l!.kampf), welle: l!.zahl + 1, wellen: s.truppen.length, tank: ((sd2, f) => (sd2.schiessen ? { rest: Math.max(0, f.tank), voll: f.voll || 1, laedt: f.laedt > 0 ? Math.round((1 - f.laedt / f.dauer) * 10) / 10 + 0.01 : 0 } : null))(standRef.current, l!.kampf.feuer), chef: ((g) => (g ? { name: ANFUEHRER[g.art]!, rest: Math.ceil((g.leben / WERTE[g.art].leben) * 10) / 10 } : null))(l!.kampf.leute.find((q) => ANFUEHRER[q.art] && q.zustand !== 'sitzt')) } : null,
        laut: s?.art === 'schleichen' ? Math.round(Math.min(1, l!.d ?? 0) * 12) / 12 : null,
        versteck: ((v) => (v && s?.art === 'versteck' ? { zu: s.spiel.art === 'suchen' && v.phase === 'zaehlen' ? Math.ceil(restzeit(v, s.spiel)) : null, klopfen: v.vor !== null, tarnt: s.spiel.art === 'suchen' ? null : !!v.tarnung, hier: s.spiel.art === 'platz', entdeckt: s.spiel.art === 'verstecken' && v.phase === 'laeuft' ? Math.round(v.entdeckt * 12) / 12 : null } : null))(l?.versteck),
        floh: s?.art === 'duell' ? { flo: l!.duell?.flo ?? 0, er: l!.duell?.er ?? 0, wer: s.rivale.wer } : null, liste: s?.art === 'probe' ? s.probe.folge.map((q, i) => ({ name: q.name, da: l!.erledigt.includes(i) })) : null,
        weit: z ? Math.round(weit(h, z) / 5) * 5 : null,
        kick: s?.art === 'fussball' && l!.kick ? { laden: Math.round(l!.kick.laden * 12) / 12, ball: l!.kick.ball.bei === 0 } : null, wurst: s?.art === 'wurst' ? s.schicht : null, kasse: s?.art === 'kasse' ? s.schicht : null, lift: s?.art === 'lift' ? s.schicht : null, verdacht: befragt(s, h) ? s : null, scheine: s?.art === 'vergleich' ? s : null,
        zaehler: s?.art === 'versteck' ? (s.spiel.art === 'suchen' && !s.spiel.feste ? `${l!.versteck?.punkte ?? 0} / ${s.spiel.anzahl}` : '') : s?.art === 'fussball' ? `${l!.kick?.tore[0] ?? 0} : ${l!.kick?.tore[1] ?? 0}` : s?.art === 'slalom' ? `${l!.zahl} P${(l!.slalom?.serie ?? 0) > 1 ? ` · ×${Math.min(5, l!.slalom!.serie)}` : ''}` : s?.art === 'springen' ? (s.anzahl > 1 ? `${(l!.noten?.length ?? 0)} / ${s.anzahl} · ${l!.zahl.toFixed(1).replace('.', ',')}` : '') : s?.art === 'kuer' ? punkteText(l!.zahl) : s?.art === 'ringe' ? `${l!.zahl} / ${s.ringe.length}` : s?.art === 'sektion' ? `${l!.zahl} / ${s.sektion.tore.length}` : s?.art === 'suchen' ? `${l!.erledigt.length} / ${s.orte.length}` : s?.art === 'retten' ? `${l!.erledigt.length} / ${s.von.length}` : s?.art === 'rollen' ? `${l!.zahl} / ${s.anzahl}` : s?.art === 'parcours' ? `${l!.zahl} / ${s.parcours.tore.length}` : s?.art === 'probe' ? `${l!.erledigt.length} / ${s.probe.folge.length}` : s?.art === 'lava' ? `${l!.zahl} / ${s.lava.daecher.length - 1}` : s?.art === 'zuruf' ? `${l!.zahl}` : s?.art === 'lernen' && s.anzahl > 1 ? `${Math.min(s.anzahl, Math.floor(l!.zahl))} / ${s.anzahl}` : '',
        frist: l?.a.id === RENNEN_ID ? null : s?.art === 'versteck' ? (l!.versteck ? Math.ceil(restzeit(l!.versteck, s.spiel)) : null) : s?.art === 'fussball' ? Math.max(0, Math.ceil(s.partie.dauer - (l!.kick?.uhr ?? 0))) : kuerUhr !== null ? Math.ceil(kuerUhr) : frist === null ? null : Math.ceil(frist), ort: raum ? HAUSNAME[raum] : viertel(h.x, h.z), modus: h.modus, vorn: redet ? null : kommtWas(), rollen: h.modus === 'luft' && !h.rad ? ((lohnt) => ({ lohnt, jetzt: h.rollt > 0 || (lohnt && r.lande!.zeit < ROLLZEIT * 0.95) }))(!!r.lande && -h.vy + 27 * r.lande.zeit > 17) : null,
        fluss: Math.round(h.fluss * 20) / 20, ladung: Math.round(Math.max(0, h.modus === 'boden' ? h.ladung : 0) * 12) / 12, luftspruenge: h.luftspruenge,
        rad: h.rad ? { knopf: h.rad.vorn > 0 || (Math.hypot(h.vx, h.vz) > STOPPIE && bremst()) ? 'STOPPIE' : h.rad.pogo > 0 || Math.hypot(h.vx, h.vz) < 0.8 ? 'POGO' : 'WHEELIE', kmh: kmh(h), steht: Math.hypot(h.vx, h.vz) < STEHT, liegt: h.rad.liegt > 0, fuss: s?.art === 'sektion' ? l!.fuss : null } : null, frei: !l && h.modus === 'boden',
        reden: redet && zeile ? { zeile, letzte, wahl: letzte && !r.antwort && redet.wahl ? redet.wahl : null } : null, angebot, hin: !redet && h.modus === 'boden' ? Math.round((abkuerzung(l, h)?.weit ?? 0) / 10) * 10 || null : null,
        trick: naechsterTrick ? { kurz: (h.rad ? RADTRICKS : TRICKS)[naechsterTrick].kurz, passt: SCHWEREN[sd.schwer].ring && !r.kuer.trick && !!r.lande && passt(naechsterTrick, r.lande.zeit, h.rad ? RADTRICKS : TRICKS), gross: GROSSE.map((q) => SCHWEREN[sd.schwer].ring && !!r.lande && passt(q, r.lande.zeit - (r.kuer.trick ? (1 - r.kuer.trick.t) * (h.rad ? RADTRICKS : TRICKS)[r.kuer.trick.art].dauer : 0), h.rad ? RADTRICKS : TRICKS)), haelt: r.kuer.trick?.art === 'halten' } : null,
        kuer: teile.length ? { teile: teile.slice(-3).map((q) => q.name).join(' + '), punkte: teile.reduce((n, q) => n + q.punkte, 0), mal: malVon(r.kuer), rest: Math.ceil((r.kuer.rest / OFFEN) * 8) / 8 } : null,
      };
      const t = JSON.stringify(neu);
      if (t !== uiAlt.current) { uiAlt.current = t; setUi(neu); }
    }

    const ab = (e: KeyboardEvent) => { if (e.code === 'Space') e.preventDefault(); if (e.code === 'Escape') { if (spieltRef.current) setTafel((q) => (q ? null : 'pause')); return; } r.tasten.add(e.code); };
    const auf = (e: KeyboardEvent) => r.tasten.delete(e.code);
    const allesLos = () => { loslassen(); r.tasten.clear(); };
    const fingerHoch = (e: PointerEvent) => loslassen(e.pointerId);
    // Der erste Finger auf dem Glas: Alle früheren sind also oben, auch wenn das niemand gemeldet hat.
    const fingerAb = (e: PointerEvent) => { if (e.isPrimary && e.pointerType === 'touch') loslassen(); };
    window.addEventListener('pointerdown', fingerAb, true); window.addEventListener('pointerup', fingerHoch); window.addEventListener('pointercancel', fingerHoch); window.addEventListener('blur', allesLos);
    const sicht = () => { klang.current?.ruhe(document.hidden); if (document.hidden) { allesLos(); if (spieltRef.current) setStand({ ...standRef.current, heute: r.heute, bilanz: r.bilanz }); halter.current?.sofort(); } };
    window.addEventListener('keydown', ab); window.addEventListener('keyup', auf); document.addEventListener('visibilitychange', sicht);
    // Für Bildschirmfotos: springt ohne neues Laden in eine andere Lage.
    if (start) (globalThis as { __leapVersteck?: unknown }).__leapVersteck = (o?: { x: number; z: number; gier: number }) => { if (o) { r.held = heldAmStart({ ...amBoden(o.x, o.z), modus: 'boden', blick: o.gier, dauer: 9 }); r.gier = o.gier; r.schau = 0; } return r.lauf?.versteck ?? null; };
    if (start) G.__leapSetze = (q) => { Object.assign(start, { tauch: undefined, halt: undefined, stick: undefined, knopf: undefined, ueber: undefined, trick: undefined, dunkel: undefined, hand: undefined, hoch: undefined, korb: undefined }, q); r.aufzug = null; if (q.stand) setStand(standBereinigen({ ...standRef.current, ...q.stand })); if (q.held) r.held = heldAmStart({ y: 0, modus: 'boden', ...q.held }); { const w = q.rad ?? /^[klmtv]\d|^[klmtvqz]-/.test(q.lauf ?? ''); if (w || r.held.rad || q.rad === false) { const alt = r.held; umsteigen(w); r.held = { ...r.held, ...(q.held ?? {}), y: alt.y, ...(w ? { rad: { ...neuesRad(radnummer(standRef.current)), ...(q.held?.rad ?? {}) } } : {}) }; } } r.gier = q.gier ?? r.gier; r.nick = q.nick ?? r.nick; r.tag = q.tag ?? r.tag; r.regen = q.regen ?? 0; r.schau = q.gier !== undefined ? -1e9 : 9; r.zeit = 0; r.rolleAb = r.ueberAb = -9; r.lauf = null; if (q.lauf) { const a = [...GESCHICHTE, ...RADGESCHICHTE, ...[...SEKTIONEN, ...LINIEN].map(sektionauftrag), ...RADRENNEN.map(radrennauftrag), ...RADSHOWS.map(showauftrag), ...EXTRAS.map((g) => g.auftrag())].find((g) => g.id === q.lauf) ?? sprungauftrag(SPRUENGE.find((g) => g.id === q.lauf)!); beginnen(a); if (q.tag !== undefined) r.tag = q.tag; r.lauf = { ...laufAnfang(a), stufe: q.stufe ?? 0 }; if (q.held) { r.aufzug = null; r.held = { ...r.held, ...q.held, ...(r.held.rad ? { rad: { ...r.held.rad, ...(q.held.rad ?? {}) } } : {}) }; r.gier = q.gier ?? r.gier; } } if (q.ereignis !== undefined) { const a = ereignis(q.ereignis, r.held); beginnen(a); } if (q.tafel !== undefined) setTafel(q.tafel); };
    if (start) { G.__leapStand = () => ({ held: r.held, lauf: r.lauf && { id: r.lauf.a.id, stufe: r.lauf.stufe, zahl: r.lauf.zahl, kampf: r.lauf.kampf, art: r.lauf.a.stufen[r.lauf.stufe]?.art, fuss: r.lauf.fuss, uhr: r.lauf.uhr, ziele: zielOrte(r.lauf) }, kick: r.lauf?.kick ?? null, stand: standRef.current, zeit: r.zeit, bande: r.bande && { x: r.bande.leute[0]!.x, z: r.bande.leute[0]!.z, w: r.bande.leute[0]!.blick, strasse: r.bande.strasse, steht: r.bande.steht }, faehrt: r.traeger?.i ?? null, wagen: r.wagen.map((w) => ({ art: w.art, ...wagenOrt(w) })), tag: r.tag, gier: r.gier, aufzug: r.aufzug?.t ?? null, lande: r.lande, knopf: r.knopf, zufall: r.zufall?.titel, kuer: r.kuer, bissen: r.bissen, stueck: klang.current?.stueck() }); }
    return () => { weg = true; window.clearTimeout(gutIn); gegangen(); window.removeEventListener('pagehide', gegangen); cancelAnimationFrame(bild); aufraeumen(); window.removeEventListener('pointerdown', fingerAb, true); window.removeEventListener('pointerup', fingerHoch); window.removeEventListener('pointercancel', fingerHoch); window.removeEventListener('blur', allesLos); window.removeEventListener('keydown', ab); window.removeEventListener('keyup', auf); document.removeEventListener('visibilitychange', sicht); szene.current?.aufraeumen(); szene.current = null; klang.current?.ende(); klang.current = null; };
    // Die Schleife lebt so lang wie die Seite; alles Veränderliche liegt in Refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const nachMeldungRef = useRef<(m: Meldung, l: Lauf) => void>(() => {});

  /** Hinter dem Menü: Flo auf einem First, vor ihm die Herderkirche. */
  const MENUE = { x: -65.11, z: -55, gier: -1.62 };
  function menueStellen() {
    const y = bodenHoehe(MENUE.x, MENUE.z);
    r.held = heldAmStart({ x: MENUE.x, y, z: MENUE.z, modus: 'boden', blick: -1.35, dauer: 9 }); r.aufzug = null; if (r.zuFuss || !szene.current) return; szene.current.anziehen(outfitVon(standRef.current));
    r.gier = MENUE.gier; r.nick = -0.06; r.tag = 0.05; r.regen = 0;
  }

  const redenWeiter = (antwort?: Zeile) => {
    const l = r.lauf;
    const s = l?.a.stufen[l.stufe];
    if (!l || s?.art !== 'reden') return;
    ton('knopf');
    if (antwort) { r.antwort = antwort; return; }
    if (!r.antwort && r.zeile < s.zeilen.length - 1) { r.zeile += 1; return; }
    if (!r.antwort && s.wahl) return;
    const n = gelesen(l);
    r.lauf = n.l; r.antwort = null;
    if (l.a.id === 'ende') { r.lauf = null; return; }
    nachMeldungRef.current(n.meldung, l);
  };

  /** Der Richtige ist gefunden. Wer keinen Falschen beschuldigt hat, bekommt etwas extra. */
  const ueberfuehrt = (daneben: number) => {
    const l = r.lauf; if (!l || l.a.stufen[l.stufe]?.art !== 'verdacht') return;
    const n = gelesen(l); r.lauf = n.l; nachMeldungRef.current(n.meldung, l);
    if (!daneben) { verdienen(20, {}, 15); melden('Auf Anhieb!', '15 Taler extra'); }
  };

  const verglichen = (daneben: number, tipps: number) => {
    const l = r.lauf; if (!l || l.a.stufen[l.stufe]?.art !== 'vergleich') return;
    const n = gelesen(l); r.lauf = n.l; nachMeldungRef.current(n.meldung, l);
    if (scharfeAugen(daneben, tipps)) { verdienen(20, {}, 15); melden('Scharfe Augen!', '15 Taler extra'); }
  };

  // --- Missionen und Kampfmodus: ein Tipp, und Flo steht davor ---
  const zeigListe = (l: Liste) => { ton('knopf'); setListe(l); setTafel('missionen'); };
  /** Stellt Flo woanders hin, kurz schwarz dazwischen. */
  const hinspringen = (o: Ort, zu: Ort) => {
    const v = blende.current;
    if (v) { v.style.transition = 'none'; v.style.opacity = '1'; window.setTimeout(() => { v.style.transition = 'opacity .5s'; v.style.opacity = '0'; }, 220); }
    const blick = Math.atan2(zu.z - o.z, zu.x - o.x);
    r.held = heldAmStart({ ...o, modus: 'boden', blick, dauer: 9, ...(r.held.rad ? { rad: neuesRad(radnummer(standRef.current)) } : {}) });
    r.gier = blick; r.nick = -0.1; r.schau = 0; r.kuer = KUER_LEER; r.lande = null; r.aufzug = null;
  };
  /** Setzt Flo ins Kajak am Steg. Der Bug zeigt flussabwärts, beim Slalom steht der erste Augenblick still. */
  function insBoot(i: number, spiel: boolean) {
    const q = STEGE[i]!; const v = blende.current;
    if (v) { v.style.transition = 'none'; v.style.opacity = '1'; window.setTimeout(() => { v.style.transition = 'opacity .5s'; v.style.opacity = '0'; }, 200); }
    if (r.held.rad) umsteigen(false);
    r.held = heldAmStart({ x: q.boot.x, y: WASSER, z: q.boot.z, modus: 'boot', blick: q.boot.blick }); r.steg = i;
    r.gier = q.boot.blick; r.nick = -0.3; r.schau = 0; r.kuer = KUER_LEER; r.lande = null; if (spiel) r.sperre = null;
  }
  /** Wo man vom Kajak aus an Land kommt: am Steg, sonst am nächsten Ufer. */
  function landung(h: { x: number; z: number }): (Ort & { steg: boolean }) | null {
    const s = STEGE.find((q) => Math.hypot(q.boot.x - h.x, q.boot.z - h.z) < 8); if (s) return { ...einstieg(s), steg: true };
    const m = stroemung(h.x, h.z); const w = Math.sign(m.seite) || 1;
    if (m.d < 4.2) return null;
    for (const t of [w, -w]) for (let d = 9; d < 17; d += 0.5) { const [x, z] = [h.x + m.z * t * -1 * (d - m.d * (t === w ? 1 : -1)), h.z + m.x * t * (d - m.d * (t === w ? 1 : -1))]; const y = bodenHoehe(x, z, 3); if (y > WASSER + 0.35 && !nahe(x, z, 0.6).length && !dingeNah(x, z, 0.5).length && Math.hypot(x - h.x, z - h.z) < 13) return { x, y, z, steg: false }; }
    return null;
  }
  /** Aus dem Hauptmenü muss das Spiel erst anfangen. Die Geschichte bleibt dabei, wo sie war. */
  const bereitMachen = () => { if (!spieltRef.current) { losgehen(!standRef.current.begonnen, 1, false); spieltRef.current = true; } else if (r.held.rad) umsteigen(false); r.lauf = null; r.geparkt = null; r.funkruf = null; setFunk(null); r.zufall = null; r.plauschBei = null; setPlausch(null); setTafel(null); };
  const kampfLos = (id: string, nochmal = false) => { const q = kampfVon(id); if (!q) return; bereitMachen(); const a = kampfauftrag(q); beginnen(a); hinspringen(kampfStart(q), a.start); if (!nochmal) funkSagen([q.grund]); };
  /** Beginnt einen Einsatz von vorn oder, bei einem angefangenen Großeinsatz, am letzten Teil. Gibt zurück, ob es mittendrin weitergeht. */
  const einsatzBeginnen = (q: Einsatz, von: { x: number; z: number } | null): boolean => {
    const sd = standRef.current; const ab = sd.teil?.id === q.id ? sd.teil.stufe : 0;
    const a = einsatzauftrag(q, ab ? null : von, staerke(sd.grosse, stufe(sd.xp).stufe));
    beginnen(a); if (ab) r.lauf = { ...laufAnfang(a), stufe: ab };
    return ab > 0;
  };
  const einsatzLos = (q: Einsatz) => { bereitMachen(); r.abgekuerzt = true; const mitten = einsatzBeginnen(q, null); const zu = (mitten && zielOrte(r.lauf!)[0]) || q.ort; const frei = nebenan(zu); hinspringen(mitten && zu.y > 3 && frei ? frei : davor(zu), zu); };
  /** „Bin unterwegs!“: Ein laufendes Kapitel wartet, das Rad bleibt stehen. */
  const funkAn = () => { const q = r.funkruf?.q; r.funkruf = null; setFunk(null); if (!q || !stoertNicht(r.lauf)) return; if (r.held.rad) umsteigen(false); r.geparkt = r.lauf; r.abgekuerzt = false; r.zufall = null; r.plauschBei = null; setPlausch(null); einsatzBeginnen(q, r.held); ton('funk', 1); };
  const extraLos = (q: Extra) => { bereitMachen(); const a = q.auftrag(); beginnen(a); const zu = q.drin ?? a.start; hinspringen(davor(zu), zu); };
  /** Von der Ergebnisseite aus gleich noch einmal, vom Start weg. */
  const nochEinmal = (id: string) => {
    const ex = extra(id); setTafel(null);
    if (ex?.art === 'parcours' || ex?.art === 'lava') { bereitMachen(); annehmen({ art: 'extra', id, titel: ex.titel, text: '' }); return; }
    if (ex) { extraLos(ex); return; }
    const rad = [...RADRENNEN.map((q) => ({ q, a: radrennauftrag(q) })), ...RADSHOWS.map((q) => ({ q, a: showauftrag(q) }))].find((w) => w.q.id === id); const fuss = [...RENNEN.map((q) => ({ q, a: rennauftrag(q) })), ...KUEREN.map((q) => ({ q, a: kuerauftrag(q) }))].find((w) => w.q.id === id);
    const w = rad ?? fuss; if (!w) return;
    bereitMachen(); if (rad) umsteigen(true); beginnen(w.a); const zu = 'ringe' in w.q ? w.q.ringe[0]! : { ...w.a.start, x: w.a.start.x + 5 }; hinspringen(w.a.start, zu);
  };
  // --- Freunde in der Stadt und Rennen gegen sie ---
  const kontoRef = useRef(konto); kontoRef.current = konto;
  function setEingang(q: (RennAnfrage & { seit: number }) | null) { r.eingang = q; setEingangBild(q); }
  function setGefragt(q: { id: string; name: string; seit: number } | null) { r.gefragt = q; setGefragtBild(q); }
  const rennenLage = (l: RennLage) => {
    const jetzt = performance.now();
    if (l.eingang && l.eingang.id !== r.eingang?.id && !r.rennen) {
      const q = l.eingang;
      // Wer eben „Nein“ gesagt bekam, darf nicht gleich wieder fragen.
      if ((r.stumm.get(q.name) ?? 0) > jetzt) void rennenAntworten(q.id, false).then(() => r.freunde?.stups(q.name)).catch(() => {});
      else { setEingang({ ...q, seit: jetzt }); ton('pfiff'); haptik('gut'); }
    } else if (!l.eingang && r.eingang) setEingang(null);
    const m = l.meins;
    if (m && r.gefragt?.id === m.id && (m.stand === 'nein' || m.stand === 'fertig')) { melden(`${m.name} kann gerade nicht`, 'Versuch es später noch einmal'); setGefragt(null); }
    if (m && m.stand === 'laeuft' && (m.start ?? -99) > -3 && r.rennen?.id !== m.id && !r.rennAlt.includes(m.id)) rennenStarten(m, r.gefragt?.id === m.id ? -1 : 1);
    for (const q of l.fertig) {
      const s = standRef.current; const lohn = rennlohn(q, s.taler);
      if (r.rennen?.id === q.id) r.rennen = null;
      if (lohn.xp || lohn.taler) verdienen(lohn.xp, { taler: s.taler + lohn.taler });
      ton(q.sieg ? 'geschafft' : 'schade'); if (q.sieg) szene.current?.jubel();
      setRennende({ ...q, ...lohn });
      window.setTimeout(() => { if (spieltRef.current && !tafelRef.current && stoertNicht(r.lauf)) { setMeld(null); setTafel('rennende'); } else melden(q.sieg === null ? 'Unentschieden' : q.sieg ? `Gewonnen gegen ${q.name}!` : `${q.name} war schneller`, lohn.taler ? `${lohn.taler} Taler` : undefined, true); }, 1100);
    }
  };
  const rennenSehenRef = useRef(() => {});
  rennenSehenRef.current = () => { r.rennBlick = performance.now(); if (r.rennSieht || !kontoRef.current) return; r.rennSieht = true; rennenNeues().then(rennenLage).catch(() => {}).finally(() => { r.rennSieht = false; }); };
  function rennenStarten(m: MeinRennen, seite: number) {
    r.rennAlt = [...r.rennAlt.slice(-20), m.id]; setGefragt(null); setEingang(null);
    if (!spieltRef.current) return;
    const l = r.lauf; const warte = !l ? null : stoertNicht(l) ? l : { ...laufAnfang(l.a), stufe: l.stufe };
    if (r.held.rad) umsteigen(false);
    Object.assign(r, { funkruf: null, zufall: null, bande: null, plauschBei: null, aufzug: null, bissen: null }); setFunk(null); setPlausch(null); setTafel(null);
    beginnen(rennauftragGegen(m.strecke, m.name)); r.geparkt = warte;
    const o = startplatz(m.strecke, seite); hinspringen(o, streckeVon(m.strecke).tore[0]!); r.held = { ...r.held, blick: o.blick }; r.gier = o.blick;
    r.rennen = { id: m.id, name: m.name, strecke: m.strecke, startUm: performance.now() + (m.start ?? 6) * 1000, phase: 'start', zahl: 99 };
  }
  /** Im Ziel (`zeit`) oder aufgegeben (`null`). Den Sieger bestimmt der Server. */
  const rennenZielRef = useRef((_: number | null) => {});
  rennenZielRef.current = (zeit) => {
    const q = r.rennen; if (!q) return;
    q.phase = 'ziel'; r.rennBlick = performance.now();
    if (zeit !== null) melden(`${zeit.toFixed(1).replace('.', ',')} Sekunden!`, `Mal sehen, was ${q.name} schafft`, true); else melden('Aufgegeben', `${q.name} gewinnt dieses Rennen`);
    const los = (n: number) => { rennenMelden(q.id, zeit === null ? null : Math.round(zeit * 100) / 100).then((l) => { r.freunde?.stups(q.name); rennenLage(l); }).catch(() => { if (n < 4) window.setTimeout(() => los(n + 1), 2500); else { if (r.rennen === q) r.rennen = null; melden('Ohne Netz', 'Dein Ergebnis kam nicht an'); } }); };
    los(0);
  };
  const herausfordern = (name: string, strecke: string, einsatz: number) => {
    ton('knopf'); setRennfehler('');
    if (!stoertNicht(r.lauf)) { setRennfehler('Mach erst deine Aufgabe fertig, oder brich sie in der Pause ab.'); return; }
    rennenFordern(name, strecke, einsatz).then((id) => { setGefragt({ id, name, seit: performance.now() }); r.rennBlick = performance.now(); r.freunde?.stups(name); setTafel(null); }).catch((f: Error) => { setRennfehler(f.message); setTafel('freunde'); });
  };
  const rennenAntwort = (ja: boolean) => {
    const q = r.eingang; if (!q) return; setEingang(null); ton('knopf');
    if (!ja) r.stumm.set(q.name, performance.now() + 45000);
    rennenAntworten(q.id, ja).then((l) => { r.freunde?.stups(q.name); rennenLage(l); }).catch((f: Error) => { if (ja) melden(f.message); });
  };
  const zuFreund = (name: string) => {
    const q = r.freunde?.bilder().find((f) => f.name === name); if (!q) return;
    if (!stoertNicht(r.lauf)) { setRennfehler('Mach erst deine Aufgabe fertig, oder brich sie in der Pause ab.'); return; }
    const b = q.held; if (raumBei(b.x, b.z)) { setRennfehler(`${name} ist gerade in einem Haus.`); return; }
    const grundriss = { x: b.x, y: bodenHoehe(b.x, b.z, 3), z: b.z }; const o = nebenan(grundriss) ?? davor(grundriss);
    ton('schwung'); setTafel(null); hinspringen(o, b);
  };
  const gruessen = (nr: number) => { if (!r.freunde?.gruessen(nr)) return; ton('ring', nr * 2); if (nr === 0 || nr === 1 || nr === 5) r.winkt = r.zeit + GRUSS_LANG / 1000; melden(`Du: ${GRUESSE[nr]}`); setTafel(null); };
  useEffect(() => {
    const f = freundeBauen({ aufzug: () => { const s = standRef.current; return { an: s.an, rad: s.rad.modell, lack: s.rad.lack, helm: s.rad.helm, teile: s.rad.teile }; }, onStups: () => rennenSehenRef.current(), onGruss: (name, text) => { if (spieltRef.current) { melden(`${name}: ${text}`); ton('ring', 5); } } });
    r.freunde = f; return () => { f.zu(); if (r.freunde === f) r.freunde = null; };
  }, [r, melden, ton]);
  const freundzeilen = () => { const l = r.freunde?.bilder() ?? []; return online.da.filter((a) => a.wo === 'leapcity').map((a) => { const q = l.find((f) => f.name === a.name); return { name: a.name, genau: anzeige(a, spielName).genau, weit: q ? Math.round(flach(q.held, r.held)) : null }; }); };
  // --- Verstecken gegen Freunde ---
  const setFreund = (q: Freundesrunde | null) => { r.freund = q; setFreundBild(q); };
  const freundLos = (spiel: Spielart, ziel: string, titel: string) => { const q = r.freund; bereitMachen(); r.freund = q; beginnen({ id: spiel.art === 'platz' ? 'u-verstecken' : 'u-suchen', titel, start: versteckStart(spiel.revier), xp: 0, stufen: [{ art: 'versteck', ziel, spiel }] }); };
  const freundVerstecken = (dauer = 45) => freundLos({ art: 'platz', revier: r.freund!.revier, saat: 1, dauer }, 'Such dir ein Versteck, dann HIER', 'Versteck dich');
  const freundSuchen = () => { const o = r.versteckt; if (o) freundLos({ art: 'suchen', revier: r.freund!.revier, saat: 1 + Math.round(Math.abs(o.x * 7 + o.z)) % 50, dauer: SUCHZEIT, anzahl: 1, tarnen: 0, rennt: false, feste: [o] }, r.freund!.art === 'netz' ? `Finde ${r.freund!.name ?? 'ihn'}` : 'Finde Flo', 'Such!'); };
  function freundVersteckt(o: Versteckt) {
    const q = r.freund!; r.lauf = null; ton('geschafft'); haptik('jubel');
    // Weg von dort: Hinter der Tafel sähe der andere sonst, wo es war.
    hinspringen(versteckStart(q.revier), { ...revier(q.revier), y: 0 });
    if (q.art === 'hier') { r.versteckt = o; setFreund({ ...q, sucht: true }); }
    else { const { satz: _, ...rein } = q; setFreund(rein); versteckLegen({ ...o, revier: q.revier }).then(() => setFreund({ ...rein, satz: 'Jetzt können dich deine Freunde suchen. Für jeden, der dich nicht findet, gibt es Taler.' })).catch((f: Error) => setFreund({ ...rein, fehler: true, satz: f.message })); }
    setTafel('freund');
  }
  function freundGesucht(zeit: number | null) {
    const q = r.freund!; r.lauf = null; r.versteckt = null;
    // Kurz stehen lassen: Man will sehen, wen man da gefunden hat.
    const zeigen = () => window.setTimeout(() => { if (!r.lauf) setTafel('freund'); }, 1500);
    if (q.art === 'hier') { const zeiten = [...q.zeiten, zeit]; if (zeiten.length > 1) verdienen(40, {}, FREUND_TALER.hier); setFreund({ ...q, sucht: false, runde: 1, zeiten }); zeigen(); return; }
    const taler = zeit === null ? FREUND_TALER.nicht : FREUND_TALER.gefunden; verdienen(zeit === null ? 10 : 40, {}, taler);
    setFreund({ ...q, taler: Math.round(taler * SCHWEREN[standRef.current.schwer].taler), satz: zeit === null ? 'Nicht gefunden. Das war ein richtig gutes Versteck!' : `Gefunden nach ${zeit.toFixed(1).replace('.', ',')} Sekunden!` }); zeigen();
    versteckMelden(q.id!, zeit !== null, zeit ?? SUCHZEIT).catch(() => melden('Ohne Netz', 'Dein Ergebnis kam nicht an. Du kannst noch einmal suchen'));
  }
  const versteckHolen = async (v: FremdesVersteck) => { const o = await versteckSuchen(v.id); r.versteckt = { x: o.x, y: o.y, z: o.z, blick: o.blick, tarnung: o.tarnung as TarnId | null }; setFreund({ art: 'netz', revier: o.revier as RevierId, sucht: true, id: v.id, name: v.name }); freundSuchen(); };
  const versteckNeu = (l: VersteckSuche[]) => { const heil = l.filter((q) => !q.gefunden).length; const n = heil * FREUND_TALER.heil + (l.length - heil) * FREUND_TALER.entdeckt; verdienen(l.length * 20, {}, n); ton('geschafft'); };
  const versteckTipp = (s: Spielart, v: Versteck | null) => (!v ? '' : s.art === 'suchen' ? (v.phase === 'laeuft' && v.uhr < 9 ? (s.feste ? 'Geh ganz nah heran, oder klopf an, was wackelt' : s.tarnen ? 'Wackelt da ein Busch? Geh hin und tippe KLOPFEN' : 'Lauf um die Kisten herum. Wer kichert, ist nah') : '') : s.art === 'platz' ? (v.uhr < 12 ? 'Auch Dächer gelten. TARNEN macht dich zum Busch' : '') : v.phase === 'zaehlen' && !v.tarnung ? 'Versteck dich hinter etwas, oder tippe TARNEN und steh still' : v.tarnung && v.still < 0.4 ? 'Ein Busch, der läuft, fällt auf. Steh still!' : '');
  /** Beim Anstoß steht Flo hinter dem Ball und schaut aufs Tor der anderen. */
  function anstoss(k: Kick) { const o = welt(ANSTOSS[k.dran].x, ANSTOSS[k.dran].z); r.held = heldAmStart({ ...amBoden(o.x, o.z), modus: 'boden', blick: 0, dauer: 9 }); r.gier = 0; r.kuer = KUER_LEER; r.lande = null; }
  const passiertKick = (l: Lauf, plus: number) => { const t = l.kick?.tore ?? [0, 0]; return t[0] - t[1] === plus ? `${t[0]} : ${t[1]}` : `${Math.max(plus, 0)} : ${Math.max(-plus, 0)}`; };
  /** Nach einem Minispiel steht man wieder am Start, und das Angebot für die nächste Runde ist gleich da. */
  function wiederHin(id: string) { if (!id.startsWith('j-')) return; const o = extra(id)!.drin ?? extra(id)!.ort; const zu = id.startsWith('j-kasse') ? kassenPlatz() : id.startsWith('j-lift') ? { ...o, x: o.x + 3 } : /^j-(such|hide)/.test(id) ? { x: o.x + 5, y: 0, z: o.z } : id.startsWith('j-kick') ? { x: BOLZPLATZ.x, y: o.y, z: BOLZPLATZ.z } : BUDEN.find((q) => q.id === SCHICHTEN.find((w) => w.id === id)!.bude)!; r.sperre = null; r.fest = null; hinspringen(o, zu); }
  /** Hinter dem Tresen: Die drei Kunden stehen im Bild genau über ihren Spalten, ganz gleich wie breit das Gerät ist. `oben` ist der Anteil des Bildes, der über der Theke frei bleibt. */
  function kundenStellen(kunden: readonly (Wartender | null)[], spalten: readonly number[], oben: number, b: Ort & { blick: number }, rosiWeg: boolean) {
    const [c, n] = [Math.cos(b.blick), Math.sin(b.blick)]; const [fov, D] = [56, 3.3]; const tan = Math.tan((fov / 360) * Math.PI);
    const w = huelle.current; const breit = w ? w.clientWidth / Math.max(1, w.clientHeight) : 0.5;
    const auge = { x: b.x - c * 0.6, y: b.y + 1.62, z: b.z - n * 0.6 }; const p = (1 - 2 * (0.17 + (oben - 0.17) * 0.36)) * tan;
    const leute = kunden.flatMap((k, i) => { if (!k) return []; const weg = k.geht ?? 0; const vor = D + (k.fern ?? 0) + k.kommt * 2.6 + (weg > 0.45 ? (weg - 0.45) * 3 : 0); const quer = spalten[i]! * tan * breit * (D + (k.fern ?? 0)) + (weg > 0.45 ? (weg - 0.45) * (i - 1 || 1) * 1.4 : 0); const [x, z] = [auge.x + c * vor - n * quer, auge.z + n * vor + c * quer]; const zu = Math.atan2(auge.z - z, auge.x - x);
      return [{ id: k.typ, nr: k.nr, redet: false, ort: drinnen(x) ? { x, y: b.y, z } : { ...amBoden(x, z) }, blick: weg > 0.45 ? zu + Math.PI : zu, ablauf: (k.kommt > 0 || weg > 0.45 ? 'gehtEcht' : k.froh ? 'jubelt' : k.geht !== null ? 'droht' : k.wartet / k.geduld > 0.65 ? 'schaut' : 'stehtEcht') as 'jubelt' }]; });
    // Rosi macht Pause, solange jemand anders grillt.
    r.fest = { von: auge, nach: { x: auge.x + c, y: auge.y - p, z: auge.z + n }, fov, leute: rosiWeg ? [...leute, { id: 'Rosi', redet: false, ort: { x: b.x, y: b.y - 60, z: b.z }, ablauf: 'steht' }] : leute };
  }
  const gleichHin = () => { const q = abkuerzung(r.lauf, r.held); if (!q) return; r.abgekuerzt = true; ton('schwung'); hinspringen(q.nach, q.ziel); };

  // --- Kaufen, Reden, Loslegen: der Knopf, der nur da ist, wenn es etwas zu tun gibt ---
  const annehmen = (a: Angebot) => {
    if (a.art === 'freund') { ton('knopf'); setFreundwahl(a.id); setRennfehler(''); setTafel('freunde'); return; }
    /** Beim Startzeichen liegt der erste Ring vor Flo und nicht im Rücken. */
    const schauZu = (o: { x: number; z: number }) => { r.gier = Math.atan2(o.z - r.held.z, o.x - r.held.x); r.held = { ...r.held, blick: r.gier, vx: 0, vz: 0 }; r.schau = 0; };
    if (a.art === 'extra') { const q = extra(a.id); if (!q) return; const l = q.auftrag(); if (r.held.rad && !q.rad) umsteigen(false); beginnen(l); const s0 = l.stufen[0]; if (s0?.art === 'lava') { const [o, n] = [s0.lava.daecher[0]!, s0.lava.daecher[1]!]; const blick = Math.atan2(n.z - o.z, n.x - o.x); r.held = heldAmStart({ ...o, modus: 'boden', blick }); r.gier = blick; r.nick = -0.2; r.schau = 0; } if (s0?.art === 'parcours') { r.held = heldAmStart({ ...s0.parcours.start, modus: 'boden', blick: s0.parcours.blick }); r.gier = s0.parcours.blick; r.nick = -0.12; r.schau = 0; } return; }
    if (a.art === 'sektion') { const q = [...SEKTIONEN, ...LINIEN].find((n) => n.id === a.id); if (q) beginnen(sektionauftrag(q)); return; }
    if (a.id.startsWith('m-')) { const q = RADRENNEN.find((n) => n.id === a.id); if (q) { beginnen(radrennauftrag(q)); schauZu(q.ringe[0]!); } return; }
    if (a.id.startsWith('v-')) { const q = RADSHOWS.find((n) => n.id === a.id); if (q) beginnen(showauftrag(q)); return; }
    if (a.art === 'rennen') { const q = RENNEN.find((n) => n.id === a.id); if (q) { beginnen(rennauftrag(q)); schauZu(q.ringe[0]!); } return; }
    if (a.art === 'kuer') { const q = KUEREN.find((n) => n.id === a.id); if (q) beginnen(kuerauftrag(q)); return; }
    if (a.art === 'sprung') { const q = SPRUENGE.find((n) => n.id === a.id); if (q) { beginnen(sprungauftrag(q)); const blick = Math.atan2(q.nach.z - q.von.z, q.nach.x - q.von.x); r.held = heldAmStart({ ...q.von, modus: 'boden', blick }); r.gier = blick; r.nick = -0.2; } return; }
    if (a.art === 'tuer') { durchgehen(a.id as RaumId); return; }
    if (a.art === 'dach') { durchgehen('jakob', DACHTUER); return; }
    if (a.art === 'lift') { ton('knopf'); setTafel('lift'); return; }
    if (a.art === 'boot') { insBoot(Number(a.id), false); ton('platsch', 0.1); return; }
    if (a.art === 'raus') { const o = landung(r.held); if (!o) return; hinspringen(o, { x: r.held.x, y: 0, z: r.held.z }); r.steg = -1; return; }
    if (a.art === 'turm') { hinspringen({ x: ZEHNER.x + 1.6, y: ZEHNER.y, z: ZEHNER.z }, { x: ZEHNER.x - 9, y: 0, z: ZEHNER.z }); r.nick = -0.3; return; }
    if (a.art === 'bus') { ton('knopf'); setTafel('bus'); return; }
    if (a.art === 'ereignis') { const q = r.zufall; if (!q || r.lauf) return; r.zufall = null; beginnen(q); return; }
    if (a.art === 'bande') { const q = r.bande; if (!q || !stoertNicht(r.lauf)) return; const { a: neu, kampf } = bandenauftrag(q, r.held); r.geparkt = r.lauf; r.zufall = null; r.tat = q.sorte; beginnen(neu); r.lauf = { ...r.lauf!, aktiv: true, zahl: 0, kampf }; r.bande = null; r.bestFolge = 0; ton('ansage'); return; }
    if (a.art === 'laden') { umkleiden(); return; }
    if (a.art === 'reden') { const p = person(a.id)!; const n = r.gesprochen[p.id] ?? 0; r.gesprochen[p.id] = n + 1; r.plauschBei = p.id; ton('knopf'); setPlausch({ wer: p.id, text: p.spricht[n % p.spricht.length]! }); return; }
    const b = BUDEN.find((q) => q.id === a.id)!;
    const s = standRef.current;
    if (s.taler < b.preis) { ton('schade'); melden(`Dir fehlen ${b.preis - s.taler} Taler`, 'Auf den Dächern liegen welche'); return; }
    const art = b.art as Bissen['art'];
    r.bissen = { art, rest: BISSEN_LANG }; r.hand = 9; r.gekauft = { ...r.gekauft, [art]: 1 };
    ton('kauf'); window.setTimeout(() => ton('essen'), 500);
    melden(art === 'wurst' ? 'Mmmh. Mit Senf.' : 'Holunder und Vanille!', art === 'wurst' ? `Eine Minute lang ${r.held.rad ? 'fährst' : 'läufst'} du schneller` : 'Eine Minute lang springst du höher');
    setStand({ ...s, taler: s.taler - b.preis, gegessen: s.gegessen + 1 });
  };
  /** Durch die Haustür: kurz schwarz, dann steht man auf der anderen Seite. Das Haus wird erst dabei gebaut. */
  const durchgehen = (id: RaumId, oben?: typeof DACHTUER) => {
    const hinein = !raumBei(r.held.x, r.held.z);
    const o = oben ? (hinein ? { ...oben.innen, x: oben.innen.x - 1.6 } : { ...oben.aussen, x: oben.aussen.x + 1.6, blick: 0 }) : hinterDerTuer(id, hinein);
    if (r.held.rad) umsteigen(false);
    ton('knopf');
    const v = blende.current;
    if (v) { v.style.transition = 'none'; v.style.opacity = '1'; }
    // Zwei Bilder Vorsprung, damit das Schwarz schon zu sehen ist, wenn das Haus gebaut wird.
    window.setTimeout(() => {
      r.held = heldAmStart({ x: o.x, y: hinein || oben ? o.y : bodenHoehe(o.x, o.z, 1.5), z: o.z, modus: 'boden', blick: o.blick, dauer: 9 });
      r.gier = r.held.blick; r.nick = -0.06; r.schau = 0; r.kuer = KUER_LEER; r.lande = null;
      melden(hinein ? HAUSNAME[id] : oben ? 'Ganz oben' : 'Wieder draußen', !hinein && oben ? 'Vorsicht an der Kante. Oder spring!' : hinein ? (PANTOFFELN[id].sprung < 1 ? 'Filzpantoffeln an. Schau dich um' : 'Hier darfst du springen') : undefined);
      window.setTimeout(() => { if (v) { v.style.transition = 'opacity .5s'; v.style.opacity = '0'; } }, 160);
    }, 60);
  };
  /** Eine Busfahrt: Man steigt vor dem anderen Wartehäuschen wieder aus, eine Viertelstunde später. */
  const busfahrt = (q: Halt) => { const o = haltOrt(q); const h = r.held; r.held = heldAmStart({ ...o, modus: 'boden', dauer: 9, ...(h.rad ? { rad: neuesRad(radnummer(standRef.current)) } : {}) }); r.gier = o.blick; r.nick = -0.16; r.schau = 0; r.kuer = KUER_LEER; r.tag += 0.01; ton('ring', 5); melden(q.name, 'Endlich da. Der Bus fährt weiter'); setTafel(null); };
  /** Mit dem Aufzug im Langen Jakob: Türen zu, Türen auf. Ganz oben geht es gleich hinaus. */
  const liftfahrt = (i: number) => { setTafel(null); ton('ring', i * 3); if (i > 2) { durchgehen('jakob', DACHTUER); return; } const o = AUFZUG[i]!; hinspringen({ ...o, x: o.x - 1.2 }, { x: o.x - 6, y: o.y, z: o.z }); melden(['Eingang', 'Sechster Stock', 'Zwölfter Stock'][i]!, ['Briefkästen, Waschküche, Fahrradkeller', 'Küche, Bandprobe, Klubraum', 'Tims Funkzimmer, Atelier, Sternzimmer'][i]!); };
  const plauschWeiter = () => { const p = r.plauschBei ? person(r.plauschBei) : undefined; const n = p ? r.gesprochen[p.id] ?? 0 : 0; ton('knopf'); if (!p || n % p.spricht.length === 0) { r.plauschBei = null; setPlausch(null); return; } r.gesprochen[p.id] = n + 1; setPlausch({ wer: p.id, text: p.spricht[n % p.spricht.length]! }); };

  // --- Umkleide: Die Kamera sucht sich eine freie Seite und schaut Flo ins Gesicht ---
  const umkleiden = () => {
    r.kopfNah = false;
    const h = { ...r.held };
    // Vor Mikas Ständer steht Flo mit dem Rücken zur Stange, die Kleider hängen hinter ihm.
    const laden = BUDEN.find((q) => q.art === 'laden' && flach(q, h) < 8);
    if (laden) { h.x = laden.x + Math.cos(laden.blick) * 1.5; h.z = laden.z + Math.sin(laden.blick) * 1.5; h.blick = laden.blick; }
    const sicht = freieSicht(h);
    let beste = { a: h.blick, d: 0 };
    for (let i = 0; i < (laden ? 9 : 24); i++) { const a = h.blick + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12); const d = sicht(a); if (d > beste.d + 0.5) beste = { a, d }; }
    r.held = { ...h, blick: beste.a + (h.rad ? 1.05 : -0.35), vx: 0, vz: 0, dauer: 9, ladung: -1 }; r.gier = beste.a + Math.PI; r.nick = -0.02; r.schau = -1e9;
    setProbe(standRef.current.an);
    ton('knopf');
    setTafel('kleider');
  };
  const anprobe = useRef(0);
  const zeigen = (g: Garderobe) => { const nr = ++anprobe.current; const o = r.held.rad ? { ...radOutfit(standRef.current), ...ohneKopf(outfitAus(g)) } : outfitAus(g); void import('./held3d').then((q) => q.heldVorbereiten(o)).then(() => { if (anprobe.current === nr) szene.current?.anziehen(o); }); };
  const probieren = (q: Stueck) => { const g = { ...probe, [q.platz]: q.id }; setProbe(g); ton('knopf'); zeigen(g); };
  const nehmen = (q: Stueck) => { const s = standRef.current; if (gehoert(s, q)) { setStand(anziehen(s, q)); ton('ring', 7); } else { const n = kaufen(s, q); if (n === s) return; setStand(n); ton('kauf'); } };
  const umkleideZu = () => { const an = standRef.current.an; if (JSON.stringify(an) !== JSON.stringify(probe)) zeigen(an); r.schau = 9; if (!spieltRef.current) menueStellen(); setTafel(null); };

  // --- Werkstatt: Flo sitzt auf, das Rad steht quer zur Kamera ---
  const radZeigen = (q: Radprobe) => { const s = standRef.current; szene.current?.rad({ modell: q.rad, lack: q.lack, teile: teileSauber(q) }); szene.current?.anziehen(radOutfit(s, q.helm)); };
  const werkstatt = () => {
    const s = standRef.current;
    const q = probeVon(s);
    r.zuFuss = !r.held.rad;
    const sicht = freieSicht(r.held);
    let beste = { a: r.held.blick, d: 0 };
    for (let i = 0; i < 24; i++) { const a = r.held.blick + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12); const d = sicht(a); if (d > beste.d + 0.5) beste = { a, d }; }
    r.held = { ...aufsRad(r.held, radnummer(s)), blick: beste.a + 1.2, modus: 'boden', dauer: 9 };
    r.gier = beste.a + Math.PI; r.nick = -0.05; r.schau = -1e9;
    setRadprobe(q); radZeigen(q); ton('knopf'); setTafel('garage');
  };
  const radProbieren = (q: Garagenteil) => { const s = standRef.current; const l = q.art === 'rad' ? (q.id === s.rad.modell ? s.rad.lack : (RAEDER.find((w) => w.id === q.id)?.lack ?? radprobe.lack)) : radprobe.lack; const n = { ...radprobe, lack: l, [q.art]: q.id }; setRadprobe(n); ton('knopf'); radZeigen(n); };
  const teilNehmen = (q: Garagenteil) => { const s = standRef.current; const hat = radGehoert(s, q); const n = hat ? radNehmen(s, q) : radKaufen(s, q); if (n === s) return; setStand(n); ton(hat ? 'ring' : 'kauf', 7); setRadprobe({ ...radprobe, rad: n.rad.modell, lack: q.art === 'rad' || q.art === 'lack' ? n.rad.lack : radprobe.lack }); };
  const werkstattZu = () => {
    const s = standRef.current;
    szene.current?.rad(radwahl(s));
    if (r.zuFuss) { r.held = heldAmStart({ x: r.held.x, y: r.held.y, z: r.held.z, blick: r.held.blick, modus: 'boden', dauer: 9 }); szene.current?.anziehen(outfitVon(s)); }
    else { szene.current?.anziehen(radOutfit(s)); r.held = { ...r.held, rad: neuesRad(radnummer(s)) }; }
    r.zuFuss = false; r.schau = 9; if (!spieltRef.current) menueStellen(); setTafel(null);
  };
  const wechseln = () => { if (raumBei(r.held.x, r.held.z)) { setTafel(null); melden('Das Rad bleibt draußen', 'Erst hinausgehen'); return; } const auf = !r.held.rad; umsteigen(auf); ton(auf ? 'pfiff' : 'knopf'); setTafel(null); melden(auf ? 'Aufs Trial-Rad' : 'Zu Fuß', auf ? 'Mit Helm!' : 'Kappe auf, Federn an'); const g = kapitel(standRef.current, auf); if (g && weit(g.start, r.held) < 7) r.sperre = g.id; };

  // --- Finger ---
  const STICK = 58;
  const flaecheAb = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.clientX - b.left < b.width * 0.45) { /* Links gewinnt immer der neueste Daumen: Hängt der alte, ist man ihn damit los. */ r.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; const q = stickBild.current; if (q) { q.style.opacity = '1'; q.style.left = `${e.clientX - b.left}px`; q.style.top = `${e.clientY - b.top}px`; } }
    else if (r.blick.id < 0) r.blick = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const drehen = (dx: number, dy: number) => { r.gier += dx * 0.0062 * standRef.current.blick; r.nick = Math.max(-1.15, Math.min(0.95, r.nick - dy * 0.0046 * standRef.current.blick)); if (Math.abs(dx) + Math.abs(dy) > 0.5) r.schau = -0.4; };
  const flaecheZug = (e: React.PointerEvent) => {
    if (e.pointerId === r.stick.id) {
      const s = r.stick;
      let [x, y] = [(e.clientX - s.x0) / STICK, (e.clientY - s.y0) / STICK];
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      // Zieht der Daumen über den Rand hinaus, wandert der Stick mit: Umkehren geht dann sofort, ohne erst zur Mitte zurückzufinden.
      if (l > 1.12) { s.x0 = e.clientX - x * STICK * 1.12; s.y0 = e.clientY - y * STICK * 1.12; const b = e.currentTarget.getBoundingClientRect(); const q = stickBild.current; if (q) { q.style.left = `${s.x0 - b.left}px`; q.style.top = `${s.y0 - b.top}px`; } }
      s.x = l < 0.12 ? 0 : x; s.y = l < 0.12 ? 0 : y;
      const k = stickBild.current?.firstElementChild as HTMLElement | null;
      if (k) k.style.transform = `translate(${x * 36}px, ${y * 36}px)`;
    } else if (e.pointerId === r.blick.id) { drehen(e.clientX - r.blick.x, e.clientY - r.blick.y); r.blick.x = e.clientX; r.blick.y = e.clientY; }
  };
  const flaecheAuf = (e: React.PointerEvent) => loslassen(e.pointerId);
  /** Der Daumen auf dem großen Knopf darf zugleich die Kamera drehen. */
  const knopfZug = useRef({ x: 0, y: 0 });
  const rund = (gross: boolean, farbe: string, an: boolean): React.CSSProperties => ({ width: gross ? 104 : 70, height: gross ? 104 : 70, borderRadius: '50%', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', background: an ? farbe : 'rgba(10,26,34,.62)', color: an ? '#14222a' : '#fff', borderWidth: 3, borderStyle: 'solid', borderColor: farbe, fontWeight: 800, fontSize: gross ? 15.5 : 12, letterSpacing: '.02em' });

  const hausDraussen = (o: Ort): Ort => { const q = raumBei(o.x, o.z); return q ? vorDerTuer(q) : o; };
  const zurueckZumMenue = () => { setStand({ ...standRef.current, zeit: ((r.tag % 1) + 1) % 1, heute: r.heute, bilanz: r.bilanz }); setSpielt(false); setTafel(null); setPlausch(null); r.lauf = null; r.aufzug = null; menueStellen(); };
  const frei = punkteFrei(stand);
  const kap = kapitel(stand, !!r.held.rad);
  const zeichen: Zeichen[] = tafel === 'karte' ? [
    ...(r.held.rad ? [
      ...KAPPEN.filter((q) => !stand.rad.kappen.includes(q.id) && flach(q, r.held) < 170).map((q) => ({ ...q, art: 'kappe' as const })), ...BUDEN.filter((q) => q.art !== 'laden').map((q) => ({ x: q.x, y: 0, z: q.z, art: q.art })),
      ...SEKTIONEN.filter((q) => (stand.rad.sektionen[q.id] ?? 0) < 3).map((q) => ({ ...q.start, art: 'sektion' as const })), ...LINIEN.filter((q) => (stand.rad.linien[q.id] ?? 0) < 3).map((q) => ({ ...q.start, art: 'linie' as const })),
      ...RADSHOWS.filter((q) => (stand.rad.shows[q.id] ?? 0) < 3).map((q) => ({ ...q.ort, art: 'kuer' as const })), ...RADRENNEN.map((q) => ({ ...q.start, art: 'rennen' as const })), ...EXTRAS.filter((q) => q.rad && q.sterne(stand) < 3).map((q) => ({ ...q.ort, art: q.art })),
    ] : [
      ...blaetterAufPlan(stand).map((q) => ({ ...q, art: 'blatt' as const })), ...BUDEN.map((q) => ({ x: q.x, y: 0, z: q.z, art: q.art })), ...AUSSICHTEN.filter((q) => !stand.aussichten.includes(q.id)).map((q) => ({ ...q, art: 'aussicht' as const })), ...SPRUENGE.filter((q) => (stand.spruenge[q.id] ?? 0) < 3).map((q) => ({ ...q.von, art: 'sprung' as const })),
      ...KUEREN.filter((q) => (stand.kueren[q.id] ?? 0) < 3).map((q) => ({ ...q.ort, art: 'kuer' as const })), ...RENNEN.map((q) => ({ ...q.start, art: 'rennen' as const })), ...EXTRAS.filter((q) => !q.rad && q.art !== 'haus' && q.sterne(stand) < 3).map((q) => ({ ...q.ort, art: q.art })),
    ]),
    ...(r.lauf ? zielOrte(r.lauf).map((o) => ({ ...hausDraussen(o), art: 'ziel' as const })) : kap ? [{ ...kap.start, art: 'geschichte' as const }] : []),
    ...(r.held.rad ? EXTRAS.filter((q) => q.art === 'fall' && !q.sterne(stand)).map((q) => ({ ...q.ort, art: q.art })) : []),
    ...HAUSTUEREN.map((t) => ({ ...t.aussen, y: 0, art: 'tuer' as const })),
    ...(r.zufall ? [{ ...r.zufall.start, art: 'ereignis' as const }] : []), ...(r.bande ? [{ x: r.bande.leute[0]!.x, y: 0, z: r.bande.leute[0]!.z, art: 'fall' as const }] : []), ...(r.marke ? [{ ...r.marke, art: 'marke' as const }] : []), ...(r.freunde?.bilder() ?? []).map((q) => ({ ...hausDraussen({ x: q.held.x, y: 0, z: q.held.z }), art: 'freund' as const })), { ...hausDraussen({ x: r.held.x, y: 0, z: r.held.z }), art: 'held' as const },
  ] : [];

  const regler = (name: string, wert: number, min: number, max: number, setzen: (w: number) => void) => (
    <label className="block text-white">
      <span className="flex justify-between text-base"><span>{name}</span><span className="tabular-nums text-white/70">{Math.round((wert / (max === 2 ? 1 : max)) * 100)} %</span></span>
      <input type="range" min={min} max={max} step={0.05} value={wert} onChange={(e) => setzen(Number(e.target.value))} className="h-11 w-full accent-[#ffb648]" />
    </label>
  );
  const schwerewahl = (an: Schwere | null, nehmenDas: (n: Schwere) => void) => SCHWEREN.map((q, i) => <button key={q.name} type="button" onClick={() => nehmenDas(i as Schwere)} aria-pressed={an === i} className="w-full rounded-xl p-3 text-left" style={{ background: an === i ? 'rgba(255,182,72,.22)' : 'rgba(255,255,255,.08)', outline: an === i ? '3px solid #ffb648' : 'none' }}><span className="block text-lg font-bold">{an === i ? '✓ ' : ''}{q.name}</span><span className="block text-white/80">{q.text}</span></button>);
  const TITEL: Record<Exclude<Tafel, null>, string> = { pause: 'Pause', karte: 'Stadtplan', koennen: 'Fähigkeiten', kleider: '', fundbuch: 'Fundbuch', optionen: 'Optionen', mitwirkende: 'Über das Spiel', neu: 'Neues Spiel', schwere: 'Wie schwer?', garage: '', gaestebuch: 'Tildas Gästebuch', bus: 'Wohin?', lift: 'Welcher Stock?', konto: 'Konto', staende: 'Frühere Spielstände', rucksack: 'Rucksack', laden: 'Laden', missionen: 'Missionen', kampfende: '', ergebnis: '', erfolge: 'Erfolge', steuerung: 'Steuerung', verstecken: 'Verstecken', freund: '', freunde: 'Freunde in Weimar', rennende: '' };
  /** Hinter einer Theke: Die Anzeigen der Stadt treten zurück. */
  const tresen = !!(ui?.wurst || ui?.kasse || ui?.lift);
  const altHolen = (alt: Stand) => { halter.current?.vorErsetzen(); const jetzt = standRef.current; const n = zurueckholen(alt, jetzt, `s${Date.now().toString(36)}`, Date.now()); setStand(n); r.gefunden = new Set([...n.blaetter, ...n.seiten, ...n.rad.kappen]); r.heute = n.heute; r.bilanz = n.bilanz; setProbe(n.an); setRadprobe(probeVon(n)); ton('geschafft'); setTafel(null); melden('Spielstand ist zurück', `Stufe ${stufe(n.xp).stufe}`); };
  // Nach dem Anmelden: Liegt hier noch ein besserer Stand? Erst fragen, wenn der aus dem Konto da ist.
  const [fund, setFund] = useState<Stand | null>(null);
  useEffect(() => {
    if (!konto || spielt || (lage !== 'gesichert' && lage !== 'offen')) { setFund(null); return; }
    let weg = false;
    void halter.current?.alteStaende().then((q) => { if (!weg) setFund(fundstand(q.filter((a) => a.woher === 'Gerät').map((a) => a.stand), standRef.current)); });
    return () => { weg = true; };
  }, [konto?.benutzerId, lage, spielt, stand.spiel, stand.ersetzt.length]);
  const zurueck = () => { ton('knopf'); setTafel(spielt && tafel !== 'pause' && tafel !== 'karte' && tafel !== 'bus' && tafel !== 'lift' && tafel !== 'missionen' && tafel !== 'kampfende' && tafel !== 'ergebnis' && tafel !== 'freund' && tafel !== 'freunde' && tafel !== 'rennende' ? 'pause' : null); setNeuMitRad(false); };
  /** Solange der linke Daumen läuft, meldet iOS für den zweiten Finger kein Klicken. Dann zählt schon das Loslassen, und ein doppelter Klick danach zählt nicht. */
  const antippen = (tun: () => void) => ({
    onPointerUp: (e: React.PointerEvent) => { if (e.pointerType !== 'touch' || r.stick.id < 0) return; const b = e.currentTarget.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return; r.getippt = performance.now(); tun(); },
    onClick: () => { if (performance.now() - r.getippt > 500) tun(); },
  });
  const taste = (b: string) => mitPad && <span className="pointer-events-none absolute -right-1 -top-1 grid size-6 place-items-center rounded-full text-[13px] font-black leading-none" style={{ background: '#fff', color: '#14222a' }} aria-hidden="true">{b}</span>;
  const karte = (zeile: Zeile, fuss: ReactNode) => { const w = wer(zeile.wer); return (
    <div data-pad="karte" className="pointer-events-auto w-full max-w-xl self-center rounded-2xl p-4 text-white" style={{ background: 'rgba(8,20,28,.92)', borderTop: `4px solid ${w.farbe}` }}>
      <p className="text-sm font-bold" style={{ color: w.farbe }}>{zeile.wer} <span className="font-normal text-white/70">{w.rolle}</span></p>
      <p className="mt-1 text-lg leading-snug">{zeile.text}</p>
      <div className="mt-3 flex flex-col gap-2">{fuss}</div>
    </div>); };

  return (
    <div ref={huelle} className="relative h-full min-h-0 w-full flex-1 overflow-hidden select-none" style={{ background: '#22303a', WebkitTouchCallout: 'none' }}>
      <canvas ref={leinwand} className="absolute inset-0 h-full w-full" aria-label="LEAP CITY" />
      <div ref={blende} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
      {bereit !== 'da' && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center text-white" style={{ background: 'linear-gradient(180deg,#27516b,#d98f4a)' }}>
          {bereit === 'laden' ? <div className="w-full max-w-xs"><p className="text-5xl font-black" style={{ letterSpacing: '-.04em' }}>LEAP CITY</p><p className="mt-4 text-lg" role="status">{gebaut < 0.15 ? 'Flo zieht sich an …' : gebaut < 0.65 ? 'Weimar wird gebaut …' : 'Die Leute kommen aus den Häusern …'}</p><div className="mt-4 h-2.5 overflow-hidden rounded-full bg-black/25"><div className="h-full rounded-full bg-white" style={{ width: `${8 + gebaut * 92}%`, transition: 'width .3s' }} /></div></div> : <div><p className="mb-4 text-lg">Die 3-D-Stadt lässt sich hier nicht starten.</p><Knopf onClick={onZurueck ?? (() => window.location.reload())}>{onZurueck ? 'Zurück' : 'Noch einmal versuchen'}</Knopf></div>}
        </div>
      )}

      {film && bereit !== 'fehler' && <Film geladen={gebaut} fertig={bereit === 'da'} ton={einstellungen.sound && stand.musik > 0} onEnde={() => { setFilm(null); if (!standRef.current.film) setStand({ ...standRef.current, film: true }); }} />}

      {/* --- Hauptmenü --- */}
      {bereit === 'da' && !spielt && !tafel && !film && (
        <div className="absolute inset-0 flex flex-col overflow-y-auto p-6" style={{ background: 'linear-gradient(180deg, rgba(8,18,26,.5), rgba(8,18,26,0) 40%, rgba(8,18,26,.4))', paddingTop: 'max(1.5rem, env(safe-area-inset-top))', paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
          <h1 className="text-white" style={{ fontSize: 'clamp(2.75rem, 15vw, 6rem)', fontWeight: 900, lineHeight: 0.86, letterSpacing: '-.045em', textShadow: '0 3px 24px rgba(0,0,0,.5)' }}>LEAP<br /><span style={{ color: '#ffb648' }}>CITY</span></h1>
          <p className="mt-2 text-2xl font-black text-white" style={{ textShadow: '0 1px 8px rgba(0,0,0,.8)' }}>Weimar</p>
          <p className="mt-1 max-w-[17rem] text-lg text-white" style={{ textShadow: '0 1px 8px rgba(0,0,0,.8)' }}>Goethe ging hier spazieren. Flo springt. Oder fährt.</p>
          <div className="mb-4 mt-3 flex"><Kontozeile konto={konto} lage={lage} onKonto={() => { ton('knopf'); setTafel('konto'); }} /></div>
          {online.da.length > 0 && <div className="mt-3 flex flex-wrap gap-2" role="status" aria-label="Gerade online">{online.da.slice(0, 3).map((a) => <NameAnzeige key={a.name} a={a} titel={spielName} />)}</div>}
          {/* Gespielt wird nur angemeldet: Florian hatte lange ohne Konto gespielt, und niemand hat es gemerkt. Wer mitten im Spiel ist, wird nie hinausgeworfen. */}
          {!konto && <div className="mt-auto flex w-full max-w-sm flex-col gap-3 rounded-2xl p-4 text-white" style={{ background: 'rgba(8,24,34,.9)' }}>
            <h2 className="text-2xl font-black leading-tight">Zum Spielen anmelden</h2>
            <p className="text-base">{stand.begonnen ? <>Dein Spielstand ist noch da: <b>{kurz(stand)}</b>. Nach dem Anmelden ist er für immer sicher.</> : 'Ein Spielname und ein Passwort reichen. Dann geht nie wieder etwas verloren.'}</p>
            <Knopf stark onClick={() => setTafel('konto')}>Anmelden oder neues Konto</Knopf>
            {neueFassung && <Knopf onClick={neueFassungLaden}>Neue Fassung laden</Knopf>}
            {onZurueck && <button type="button" data-pad="zu" className="self-start px-1 text-base font-semibold underline" style={{ minHeight: 44 }} onClick={onZurueck}>Zur Sammlung</button>}
          </div>}
          {konto && fund && <div className="mt-4 flex w-full max-w-sm flex-col gap-3 rounded-2xl p-4 text-white" style={{ background: 'rgba(8,24,34,.94)', boxShadow: 'inset 0 0 0 2px #ffb648' }}>
            <h2 className="text-xl font-black leading-tight">Hier liegt noch ein Spielstand</h2>
            <p className="text-base"><b>{kurz(fund)}</b>. Ist das deiner?</p>
            <Knopf stark onClick={() => { altHolen(fund); setFund(null); }}>Ja, damit weiterspielen</Knopf>
            <Knopf onClick={() => { setStand({ ...standRef.current, ersetzt: [...standRef.current.ersetzt, fund.spiel].slice(-40) }); setFund(null); }}>Nein, nicht meiner</Knopf>
          </div>}
          {konto && !fund && <div className="mt-auto flex w-full max-w-xs flex-col gap-2.5 pt-6">
            {/* Zwei Arten, durch Weimar zu kommen: mit Federsohlen über die Dächer oder mit dem Trial-Rad über alles, was herumsteht. */}
            {([false, true] as const).map((mit) => { const g = kapitel(stand, mit); const nr = mit ? stand.rad.kapitel : stand.geschichte; const los = () => { if (stand.begonnen) losgehen(false, undefined, mit); else { setNeuMitRad(mit); setTafel('schwere'); } }; return (
              <button key={String(mit)} type="button" onClick={los} className="flex w-full items-center gap-3 rounded-xl px-4 py-2 text-left transition-transform active:scale-[.97]" style={{ minHeight: 64, touchAction: 'manipulation', background: mit === stand.rad.faehrt ? '#ffb648' : 'rgba(12,28,36,.78)', color: mit === stand.rad.faehrt ? '#17232a' : '#fff', border: mit === stand.rad.faehrt ? 'none' : '1px solid rgba(255,255,255,.2)' }}>
                {mit ? <Radzeichen className="size-9 shrink-0" /> : <Schuhzeichen className="size-9 shrink-0" />}
                <span className="min-w-0"><span className="block text-xl font-black leading-tight">{mit ? 'Trial-Rad' : 'Parkour'}</span><span className="block truncate text-sm font-semibold opacity-80">{!stand.begonnen || (mit && nr === 0) ? (mit ? 'Neu: aufs Rad' : 'Über die Dächer') : g ? `Kapitel ${nr + 1}: ${g.titel}` : 'Freies Weimar'}</span></span>
              </button>); })}
            <Waffenschalter an={stand.schiessen} onAn={(schiessen) => { ton('knopf'); setStand({ ...stand, schiessen }); }} />
            <div className="grid grid-cols-2 gap-2.5">{([['kampf', 'Kampfmodus', 'Gleich loslegen'], ['faelle', 'Fälle', `${stand.faelle.length} von ${EXTRAS.filter((q) => q.art === 'fall').length} gelöst`]] as const).map(([id, n, t]) => <button key={id} type="button" className="rounded-xl px-3 py-2 text-left leading-tight text-white transition-transform active:scale-[.97]" style={{ minHeight: 58, touchAction: 'manipulation', background: 'rgba(120,44,28,.88)', border: '2px solid #ff8a5c' }} onClick={() => zeigListe(id)}><span className="block text-base font-black min-[370px]:text-lg">{n}</span><span className="block text-[13px] font-semibold text-white/85">{t}</span></button>)}<button type="button" className="col-span-2 rounded-xl px-3 py-2 text-left leading-tight text-white transition-transform active:scale-[.97]" style={{ minHeight: 58, touchAction: 'manipulation', background: 'rgba(30,84,44,.92)', border: '2px solid #7fd07a' }} onClick={() => setTafel('verstecken')}><span className="block text-lg font-black">Verstecken</span><span className="block text-[13px] font-semibold text-white/85">Gegen den Computer oder gegen Freunde</span></button><Knopf onClick={() => setTafel('laden')}>Laden</Knopf><Knopf onClick={umkleiden}>Klamotten</Knopf><Knopf onClick={werkstatt}>Werkstatt</Knopf><Knopf onClick={() => setTafel('erfolge')}>{stand.erfolge.length ? `Erfolge ${stand.erfolge.length}/${ERFOLGE.length}` : 'Erfolge'}</Knopf><Knopf onClick={() => setTafel('steuerung')}>Steuerung</Knopf><Knopf onClick={() => setTafel('optionen')}>Optionen</Knopf><Knopf onClick={() => setTafel('konto')}>{konto ? 'Konto ✓' : 'Konto'}</Knopf></div>
            {neueFassung && <Knopf stark onClick={neueFassungLaden}>Neue Fassung laden</Knopf>}
            <div className="flex gap-6">
            {stand.begonnen && <button type="button" className="self-start px-1 text-base font-semibold text-white underline" style={{ minHeight: 44, textShadow: '0 1px 8px rgba(0,0,0,.8)' }} onClick={() => setTafel('neu')}>Neues Spiel</button>}
            {onZurueck && <button type="button" data-pad="zu" className="px-1 text-base font-semibold text-white underline" style={{ minHeight: 44, textShadow: '0 1px 8px rgba(0,0,0,.8)' }} onClick={onZurueck}>Zur Sammlung</button>}</div>
          </div>}
        </div>
      )}

      {/* --- Spielen --- */}
      {bereit === 'da' && spielt && !tafel && (
        <>
          {ui?.versteck?.zu != null && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center text-white" style={{ background: 'rgba(6,14,20,.96)' }} role="status"><div><p className="text-3xl font-black">Augen zu!</p><p className="text-[6rem] font-black leading-none tabular-nums text-[#ffb648]">{ui.versteck.zu}</p></div></div>}
          <div className="absolute inset-0" style={{ touchAction: 'none' }} onPointerDown={flaecheAb} onPointerMove={flaecheZug} onPointerUp={flaecheAuf} onPointerCancel={flaecheAuf} onContextMenu={(e) => e.preventDefault()} />
          <div ref={stickBild} className="pointer-events-none absolute size-28 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ opacity: 0, border: '2px solid rgba(255,255,255,.5)', background: 'rgba(10,26,34,.3)' }}><div className="absolute left-1/2 top-1/2 -ml-6 -mt-6 size-12 rounded-full bg-white/85" /></div>
          {ui && (
            <div className="pointer-events-none absolute inset-0 flex flex-col p-3" style={{ paddingTop: 'max(.6rem, env(safe-area-inset-top))', paddingBottom: 'max(.9rem, env(safe-area-inset-bottom))' }}>
              <div className="flex items-start gap-2" style={tresen ? { position: 'relative', zIndex: 5 } : undefined}>
                <div className="w-32 shrink-0 rounded-xl px-2.5 py-2 text-sm font-bold tabular-nums text-white" style={{ background: 'rgba(8,20,28,.62)', visibility: tresen ? 'hidden' : undefined }}>
                  <div className="flex items-center justify-between leading-none"><span>{ui.kmh} km/h</span><span className="flex items-center gap-1" aria-label={`${ui.taler} Taler`}><Muenze className="size-4" />{ui.taler}</span></div>
                  <div className="mt-1.5 flex items-center gap-1" aria-label={`Fluss ${Math.round(ui.fluss * 100)} Prozent`}>{Array.from({ length: 8 }, (_, i) => <span key={i} className="h-1.5 flex-1 -skew-x-12 rounded-[1px]" style={{ background: ui.fluss * 8 > i + 0.3 ? '#ffb648' : 'rgba(255,255,255,.18)' }} />)}</div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold leading-none"><span className="shrink-0">Stufe {ui.stufe}</span><span className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full bg-[#b79cff]" style={{ width: `${ui.xp * 100}%` }} /></span></div>
                  {/* Wie ein echtes Straßenschild: weiß auf Blau. So weiß man immer, wo man gerade ist. */}
                  <p className="mt-1.5 rounded-[4px] px-1.5 py-1 text-center text-[11px] font-bold leading-tight" style={{ background: '#1d4f9e', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.55)', hyphens: 'auto', overflowWrap: 'anywhere' }}>{ui.wo}</p>
                </div>
                <div className="min-w-0 flex-1" />
                {ui.frei && !ui.reden && <button type="button" data-pad="wechseln" aria-label={ui.rad ? 'Absteigen und zu Fuß weiter' : 'Aufs Trial-Rad steigen'} className="pointer-events-auto grid size-12 shrink-0 place-items-center rounded-xl text-white" style={{ background: 'rgba(8,20,28,.62)', touchAction: 'none' }} onClick={wechseln}>{ui.rad ? <Schuhzeichen className="size-7" /> : <Radzeichen className="size-7" />}</button>}
                <button type="button" aria-label="Missionen" className={`pointer-events-auto hidden size-12 shrink-0 place-items-center rounded-xl text-white ${tresen ? '' : 'min-[370px]:grid'}`} style={{ background: 'rgba(8,20,28,.62)', touchAction: 'none' }} onClick={() => zeigListe(liste)}><Faustzeichen className="size-7" /></button>
                <button type="button" data-pad="plan" aria-label="Stadtplan" className={`pointer-events-auto ${tresen ? 'hidden' : 'grid'} size-12 shrink-0 place-items-center rounded-xl text-white`} style={{ background: 'rgba(8,20,28,.62)', touchAction: 'none' }} onClick={() => setTafel('karte')}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" /></svg></button>
                <button type="button" data-pad="pause" aria-label="Pause" className="pointer-events-auto relative grid size-12 shrink-0 place-items-center rounded-xl text-white" style={{ background: 'rgba(8,20,28,.62)', touchAction: 'none' }} onClick={() => setTafel('pause')}><svg viewBox="0 0 24 24" className="size-6" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>{frei > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-[#ffb648] text-xs font-bold text-[#17232a]">{frei}</span>}</button>
              </div>
              {/* Beim Reden braucht niemand die Zielzeile, dort stehen jetzt zwei Gesichter. */}
              <div className="mt-2 flex max-w-md items-center gap-2.5 rounded-xl px-3 py-2 text-white" style={{ background: 'rgba(8,20,28,.62)', display: tresen || (funk && ui.rauf) ? 'none' : undefined, visibility: ui.reden || plausch ? 'hidden' : 'visible' }}>
                <div ref={pfeil} className="grid size-8 shrink-0 place-items-center" style={{ display: 'none' }}><svg viewBox="0 0 24 24" className="size-8"><path d="M12 2l7 18-7-4-7 4z" fill="#ffb648" stroke="#14222a" strokeWidth="1" /></svg></div>
                <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-xs text-white/80">{ui.titel}{ui.weit !== null && ` · ${ui.weit} m`}</p><p className="text-[15px] font-semibold">{ui.ziel}</p></div>
                {ui.zaehler && <span className="shrink-0 text-base font-bold tabular-nums">{ui.zaehler}</span>}
                {ui.frist !== null && <span className="shrink-0 rounded-md px-1.5 text-lg font-bold tabular-nums" style={{ background: ui.frist < 10 ? '#ff7a5c' : 'transparent', color: ui.frist < 10 ? '#14222a' : '#fff' }}>{ui.frist} s</span>}
              </div>
              {online.da.length > 0 && !ui.verdacht && !ui.scheine && !funk && !eingang && !ui.rennen && !ui.rauf && !ui.reden && !plausch && !tresen && <button type="button" className="pointer-events-auto mt-2 flex max-w-[min(28rem,100%)] items-center gap-1.5 self-start rounded-full py-1 pl-2.5 pr-3.5 text-left text-sm font-bold text-white" style={{ minHeight: 44, touchAction: 'manipulation', background: 'rgba(8,20,28,.72)', boxShadow: ui.mit ? 'inset 0 0 0 2px #6fe39a' : 'none' }} aria-label="Freunde in Weimar" onClick={() => { ton('knopf'); setFreundwahl(null); setRennfehler(''); setTafel('freunde'); }}><Dabei /><span className="truncate">{online.da.length > 2 ? `${online.da.slice(0, 2).map((a) => a.name).join(', ')} und ${online.da.length - 2} mehr` : online.da.map((a) => onlineText(a)).join('  |  ')}</span></button>}
              {eingang && ui.stoerbar && !ui.reden && !plausch && !ui.rennen && <div className="mt-2 max-w-md rounded-xl p-3 text-white" style={{ background: 'rgba(8,24,34,.94)', boxShadow: 'inset 0 0 0 2px #6fe39a' }} role="alert"><p className="text-lg font-black leading-tight">{eingang.name} fordert dich heraus!</p><p className="text-[15px] font-semibold text-white/85">Rennen auf „{streckeVon(eingang.strecke).name}“, {eingang.einsatz ? `um ${eingang.einsatz} Taler` : 'um die Ehre'}. Ohne Federsohlen</p>
                <div className="pointer-events-auto mt-2 grid grid-cols-[1.6fr_1fr] gap-2">{([['Annehmen', true], ['Nein', false]] as const).map(([n, ja]) => <button key={n} type="button" data-pad={ja ? 'los' : undefined} className="relative rounded-xl px-2 text-base font-black" style={{ minHeight: 48, touchAction: 'manipulation', background: ja ? '#ffb648' : 'rgba(255,255,255,.16)', color: ja ? '#17232a' : '#fff' }} {...antippen(() => rennenAntwort(ja))}>{n}{ja && taste('Y')}</button>)}</div></div>}
              {(gefragt || ui.rennen) && !ui.reden && <p className="mt-2 flex items-center gap-2 self-start rounded-full px-3.5 py-1.5 text-base font-black text-white" style={{ background: 'rgba(8,24,34,.9)', boxShadow: `inset 0 0 0 2px ${ui.rennen?.vorn === 'er' ? '#ff8a7a' : ui.rennen?.vorn === 'ich' ? '#8fe3a4' : '#ffb648'}` }} role="status">{gefragt ? `Warte auf ${gefragt.name} …` : ui.rennen!.ziel ? `${ui.rennen!.name} läuft noch …` : ui.rennen!.zahl !== null ? 'Gleich geht es los' : ui.rennen!.vorn === 'ich' ? '▲ Du liegst vorn' : ui.rennen!.vorn === 'er' ? `▼ ${ui.rennen!.name} liegt vorn` : 'Kopf an Kopf'}</p>}
              {funk && !ui.reden && !plausch && <Funkbild text={funk.text} frage={funk.frage ? <div className="pointer-events-auto mt-2 grid grid-cols-[1.6fr_1fr] gap-2">{([['Bin unterwegs!', funkAn, true], ['Später', funkSpaeter, false]] as const).map(([n, tun, stark]) => <button key={n} type="button" data-pad={stark ? 'los' : undefined} className="relative rounded-xl px-2 text-base font-black" style={{ minHeight: 48, touchAction: 'manipulation', background: stark ? '#ffb648' : 'rgba(255,255,255,.16)', color: stark ? '#17232a' : '#fff' }} {...antippen(tun)}>{n}{stark && taste('Y')}</button>)}</div> : undefined} />}
              {ui.rad?.fuss != null && !ui.reden && <p className="mt-2 flex items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-sm font-bold text-white" style={{ background: 'rgba(8,20,28,.62)' }} aria-label={`${ui.rad.fuss} von ${FUSS_MAX} Füßen`}>Füße {Array.from({ length: FUSS_MAX }, (_, i) => <span key={i} className="grid size-5 place-items-center rounded text-[13px] font-black leading-none" style={{ background: i < ui.rad!.fuss! ? '#ff7a5c' : 'rgba(255,255,255,.16)', color: '#17232a' }}>{i < ui.rad!.fuss! ? '✕' : ''}</span>)}</p>}
              {ui.versteck?.entdeckt != null && <div className="mt-2 flex items-center gap-2.5 self-start rounded-xl px-3 py-2 text-sm font-bold text-white" style={{ background: 'rgba(8,20,28,.72)' }} role="img" aria-label={`Entdeckt zu ${Math.round(ui.versteck.entdeckt * 100)} Prozent`}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z" />{ui.versteck.entdeckt > 0.05 ? <circle cx="12" cy="12" r="3" fill="currentColor" /> : <path d="M4 20L20 4" />}</svg><span>{ui.versteck.entdeckt > 0.6 ? 'Gleich haben sie dich!' : ui.versteck.entdeckt > 0.05 ? 'Gesehen!' : 'Gut versteckt'}</span><span className="block h-2.5 w-24 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full" style={{ width: `${ui.versteck.entdeckt * 100}%`, background: ui.versteck.entdeckt > 0.6 ? '#ff7a5c' : '#ffd23f' }} /></span></div>}
              {ui.laut !== null && !ui.reden && <div className="mt-2 flex items-center gap-2.5 self-start rounded-xl px-3 py-2 text-sm font-bold text-white" style={{ background: 'rgba(8,20,28,.72)' }} role="img" aria-label={`Lärm ${Math.round(ui.laut * 100)} Prozent`}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 20c3 0 3-3 5-5s4-3.5 4-7a5.5 5.5 0 00-11 0M9.5 9a2.5 2.5 0 015 0c0 2-2 2-2 4" /></svg><span>{ui.laut > 0.6 ? 'Zu laut!' : ui.laut > 0.05 ? 'Vorsicht' : 'Leise'}</span><span className="block h-2.5 w-28 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full" style={{ width: `${ui.laut * 100}%`, background: ui.laut > 0.6 ? '#ff7a5c' : '#8fe3ff' }} /></span></div>}
              {ui.rauf && !ui.reden && <div className="mt-2 flex items-center gap-3 self-start rounded-xl px-3 py-2 text-white" style={{ background: 'rgba(8,20,28,.72)' }}>
                <span className="flex max-w-[84px] flex-wrap gap-[3px]" role="img" aria-label={`${ui.rauf.herzen} von ${ui.rauf.voll} Herzen`}>{Array.from({ length: ui.rauf.voll }, (_, i) => <svg key={i} viewBox="0 0 24 24" className="size-[18px]"><path d="M12 21C5 15.5 2.5 12 2.5 8.2A5.2 5.2 0 0112 5.3a5.2 5.2 0 019.5 2.9C21.5 12 19 15.5 12 21z" fill={i < ui.rauf!.herzen ? '#ff6a5c' : 'none'} stroke={i < ui.rauf!.herzen ? '#ff6a5c' : 'rgba(255,255,255,.55)'} strokeWidth="2" /></svg>)}</span>
                <span className="text-sm font-bold leading-tight">Noch {ui.rauf.offen}{ui.rauf.wellen > 1 && <span className="block whitespace-nowrap text-xs font-semibold text-white/80">Truppe {ui.rauf.welle}/{ui.rauf.wellen}</span>}</span>
                {ui.rauf.chef && <span className="w-24 text-xs font-bold leading-tight">{ui.rauf.chef.name}<span className="mt-1 block h-2 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-[#ff8a5c]" style={{ width: `${ui.rauf.chef.rest * 100}%` }} /></span></span>}
                {ui.rauf.folge > 1 && <span className="text-lg font-black tabular-nums text-[#ffb648]">{ui.rauf.folge}×</span>}
              </div>}
              {ui.floh && !ui.reden && <div className="mt-2 flex flex-col gap-1 self-start rounded-xl px-3 py-2 text-white" style={{ background: 'rgba(8,20,28,.72)' }}>{([['Flo', ui.floh.flo], [ui.floh.wer, ui.floh.er]] as const).map(([w, n]) => <p key={w} className="flex items-center gap-1.5 text-sm font-bold" aria-label={`${w}: ${n} von 4 Buchstaben`}><span className="w-12">{w}</span>{WORT.split('').map((b, i) => <span key={b} className="grid size-6 place-items-center rounded text-[15px] font-black leading-none" style={{ background: i < n ? '#ffb648' : 'rgba(255,255,255,.14)', color: i < n ? '#17232a' : 'rgba(255,255,255,.35)' }}>{i < n ? b : '·'}</span>)}</p>)}</div>}
              {ui.liste && !ui.reden && <ul className="mt-2 flex max-w-md flex-wrap gap-1.5">{ui.liste.map((q, i) => <li key={i} className="rounded-lg px-2 py-1 text-[13px] font-bold" style={{ background: q.da ? '#8fe3a4' : 'rgba(8,20,28,.72)', color: q.da ? '#17232a' : '#fff' }}>{q.da ? '✓ ' : ''}{q.name}</li>)}</ul>}
              {ui.bissen && !ui.reden && <p className="mt-2 self-start rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums" style={{ background: '#ffb648', color: '#17232a' }}>{ui.bissen.art === 'wurst' ? 'Schnell' : 'Leicht'} · {ui.bissen.rest} s</p>}
              {ui.tipp && !ui.reden && <p className="mt-2 max-w-md rounded-xl px-3 py-2 text-[15px] font-semibold" style={{ background: '#ffb648', color: '#17232a' }}>{ui.tipp}</p>}
              {ui.kuer && !ui.reden && <div className="mt-2 max-w-[15rem] self-end rounded-xl px-3 py-2 text-right text-white" style={{ background: 'rgba(8,20,28,.72)' }}>
                <p className="text-[13px] font-semibold leading-tight text-white/85">{ui.kuer.teile}</p>
                <p className="text-2xl font-black leading-tight tabular-nums">{punkteText(ui.kuer.punkte)}{ui.kuer.mal > 1 && <span style={{ color: '#7fe3f2' }}> × {ui.kuer.mal}</span>}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="ml-auto h-full rounded-full" style={{ width: `${ui.kuer.rest * 100}%`, background: '#7fe3f2' }} /></div>
              </div>}
              {meld && !ui.reden && !plausch && <div className="mt-3 max-w-md self-center text-center text-white" role="status" key={meld.nr} style={{ textShadow: '0 2px 10px rgba(0,0,0,.85), 0 0 3px #000' }}><p style={{ fontSize: meld.gross ? 'clamp(1.8rem, 8vw, 3.2rem)' : '1.35rem', fontWeight: 900, lineHeight: 1.05 }}>{meld.text}</p>{meld.klein && <p className="mt-1 text-base font-semibold">{meld.klein}</p>}</div>}
              <div className="relative min-h-0 flex-1"><p ref={ruf} className="absolute inset-x-0 top-2 text-center text-xl font-black" style={{ opacity: 0, color: '#bff4fb', textShadow: '0 2px 8px rgba(0,0,0,.9), 0 0 3px #000', transition: 'opacity .2s' }} aria-hidden="true" /></div>

              {ui.wurst ? <Wurststand key={`${ui.wurst.id}`} schicht={ui.wurst} halt={tafel !== null} ruhig={einstellungen.reducedMotion} ton={ton} onKunden={(q, sp, oben) => kundenStellen(q, sp, oben, BUDEN.find((w) => w.id === ui.wurst!.bude)!, true)} onFertig={(n) => { r.kasse = n; }} /> : ui.kasse ? <Theaterkasse key={ui.kasse.id} schicht={ui.kasse} halt={tafel !== null} ruhig={einstellungen.reducedMotion} ton={ton} onGaeste={(q, sp, oben) => kundenStellen(q, sp, oben, kassenPlatz(), false)} onFertig={(n) => { r.kasse = n; }} /> : ui.lift ? <Aufzugdienst key={ui.lift.id} schicht={ui.lift} halt={tafel !== null} ruhig={einstellungen.reducedMotion} ton={ton} onBild={(q, sp, oben, st) => kundenStellen(q, sp, oben, liftPlatz(st), false)} onFertig={(n) => { r.kasse = n; }} /> : ui.verdacht ? <Verdacht key={ui.verdacht.ziel} frage={ui.verdacht.frage} regel={ui.verdacht.regel} leute={ui.verdacht.leute} onTon={(gut) => { ton(gut === null ? 'knopf' : gut ? 'geschafft' : 'schade'); if (gut !== null) haptik(gut ? 'perfekt' : 'fehler'); }} onFertig={ueberfuehrt} /> : ui.scheine ? <Scheine key={ui.scheine.ziel} frage={ui.scheine.frage} regel={ui.scheine.regel} fehler={ui.scheine.fehler} onTon={(gut) => { ton(gut ? 'perfekt' : 'knopf'); haptik(gut ? 'gut' : 'fehler'); }} onFertig={verglichen} /> : ui.reden ? karte(ui.reden.zeile, ui.reden.wahl ? ui.reden.wahl.map((w) => <Knopf key={w.text} onClick={() => redenWeiter(w.antwort)}>{w.text}</Knopf>) : <Knopf stark onClick={() => redenWeiter()}>Weiter</Knopf>)
                : plausch ? karte(plausch, <div className="grid grid-cols-2 gap-2"><Knopf stark onClick={plauschWeiter}>Mehr</Knopf><Knopf zu onClick={() => { r.plauschBei = null; setPlausch(null); }}>Tschüss</Knopf></div>)
                  : (
                    <div className="flex flex-col items-end gap-2">
                      {/* Rechts über den Knöpfen: Links läuft der Daumen, dort darf nichts aufgehen. */}
{ui.versteck?.hier && <button type="button" data-pad="los" className="pointer-events-auto relative rounded-xl px-5 py-2 text-left leading-tight" style={{ minHeight: 56, background: '#ffb648', color: '#17232a', touchAction: 'manipulation', boxShadow: '0 3px 14px rgba(0,0,0,.35)' }} {...antippen(() => { r.hierAb = true; })}><span className="block text-xl font-black">HIER!</span><span className="block text-[13px] font-semibold">Das ist mein Versteck</span>{taste('Y')}</button>}
{ui.hin !== null && !ui.angebot && <button type="button" data-pad="los" className="pointer-events-auto relative rounded-xl px-3.5 py-2 text-left leading-tight text-white" style={{ minHeight: 48, background: 'rgba(8,20,28,.8)', border: '2px solid #ffb648', touchAction: 'manipulation' }} {...antippen(gleichHin)}><span className="block text-base font-black">Gleich hin</span><span className="block text-[13px] font-semibold">{ui.hin} m überspringen</span>{taste('Y')}</button>}
{ui.angebot && <button type="button" data-pad="los" className="pointer-events-auto relative max-w-[15.5rem] rounded-xl px-3.5 py-2 text-left leading-tight" style={{ minHeight: 52, background: '#ffb648', color: '#17232a', touchAction: 'manipulation', boxShadow: '0 3px 14px rgba(0,0,0,.35)' }} {...antippen(() => annehmen(ui.angebot!))}><span className="block text-base font-black">{ui.angebot.titel}</span><span className="block text-[13px] font-semibold">{ui.angebot.text}</span>{taste('Y')}</button>}
                      <div className="pointer-events-none relative w-[200px] shrink-0" style={{ height: ui.versteck?.tarnt != null ? 200 : ui.rauf ? (ui.rauf.tank ? 200 : 190) : ui.modus === 'luft' ? 172 : 112 }}>
                        {/* Der Ring um den Knopf füllt sich mit der Spannung der Federn. */}
                        <svg viewBox="0 0 120 120" className="pointer-events-none absolute -bottom-2 -right-2 size-[120px] -rotate-90" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="none" stroke="#ffb648" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(ui.kick?.laden ?? ui.ladung) * 352} 352`} opacity={(ui.kick?.laden ?? ui.ladung) > 0.05 ? 1 : 0} /></svg>
                        <button type="button" className="pointer-events-auto absolute bottom-0 right-0 grid place-items-center" style={rund(true, '#ffd98a', ui.ladung > 0.95)}
                          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.knopf = true; r.knopfId = e.pointerId; knopfZug.current = { x: e.clientX, y: e.clientY }; }}
                          onPointerMove={(e) => { if (e.pointerId !== r.knopfId) return; drehen(e.clientX - knopfZug.current.x, e.clientY - knopfZug.current.y); knopfZug.current = { x: e.clientX, y: e.clientY }; }}
                          onPointerUp={() => { r.knopf = false; r.knopfId = -1; r.gezielt.los = performance.now(); }} onPointerCancel={() => { r.knopf = false; r.knopfId = -1; }} onContextMenu={(e) => e.preventDefault()}>
                          {ui.kick ? 'SCHUSS' : ui.rad ? (ui.rad.liegt ? '…' : ui.modus === 'luft' ? 'LADEN' : ui.ladung > 0.05 ? 'LOS!' : 'HÜPF') : ui.modus === 'boden' || ui.modus === 'ueber' ? (ui.ladung > 0.05 ? 'LOS!' : 'SPRUNG') : ui.modus === 'schwimmt' ? 'SPRUNG' : ui.modus === 'boot' ? 'PADDEL' : ui.modus === 'wand' ? 'ABSTOSS' : ui.modus === 'kante' ? 'HOCH' : ui.modus === 'seil' || ui.modus === 'stange' ? 'ABSPRUNG' : ui.luftspruenge > 0 ? 'NOCHMAL' : 'SPANNEN'}{taste('A')}
                        </button>
                        {/* Die Kraft: Der Ring füllt sich mit jedem Treffer. Gedrückt wird beim Berühren, denn der andere Daumen läuft. */}
                        {ui.rauf && !ui.rad && <button type="button" data-pad="los" disabled={ui.rauf.kraft < 1} aria-label={`${KRAEFTE[stand.kraft].name}, ${Math.round(ui.rauf.kraft * 100)} Prozent geladen`} className={`pointer-events-auto absolute ${ui.rauf.tank ? 'left-4 top-3' : 'right-3 top-0'} grid place-items-center`} style={{ ...rund(false, ui.rauf.kraft >= 1 ? '#ffd23f' : 'rgba(255,255,255,.25)', ui.rauf.kraft >= 1), width: 76, height: 76 }}
                          onPointerDown={(e) => { e.preventDefault(); r.kraftAb = true; }} onClick={(e) => { if (e.detail === 0) r.kraftAb = true; }} onContextMenu={(e) => e.preventDefault()}>
                          <svg viewBox="0 0 76 76" className="pointer-events-none absolute -inset-[3px] size-[76px] -rotate-90" aria-hidden="true"><circle cx="38" cy="38" r="35" fill="none" stroke="#ffd23f" strokeWidth="5" strokeDasharray={`${ui.rauf.kraft * 220} 220`} opacity={ui.rauf.kraft > 0 && ui.rauf.kraft < 1 ? 1 : 0} /></svg>
                          <span className="grid place-items-center leading-none"><svg viewBox="0 0 24 24" className="size-8" fill={ui.rauf.kraft >= 1 ? '#14222a' : 'rgba(255,255,255,.6)'} aria-hidden="true"><path d={KRAFT_FORM[stand.kraft]} /></svg>{ui.rauf.kraft >= 1 && <span className="mt-0.5 text-[11px] font-black">KRAFT</span>}</span>{ui.rauf.kraft >= 1 && taste('Y')}</button>}
                        {ui.versteck?.tarnt != null && <button type="button" className="pointer-events-auto absolute right-0 top-0 grid place-items-center" style={{ ...rund(false, '#8fe3a4', !ui.versteck.tarnt), width: 92, height: 92 }} onPointerDown={(e) => { e.preventDefault(); r.tarnAb = true; }} onClick={(e) => { if (e.detail === 0) r.tarnAb = true; }} onContextMenu={(e) => e.preventDefault()}><span className="grid place-items-center gap-0.5 text-[13px] leading-none">{!ui.versteck.tarnt && <Tarnbild id={stand.tarnung} className="size-9" />}{ui.versteck.tarnt ? 'RAUS' : 'TARNEN'}</span>{taste('LT')}</button>}
                        {/* FEUER wird gehalten. Der Ring zeigt, wie viel Farbe noch im Tank ist. */}
                        {ui.rauf?.tank && !ui.rad && <button type="button" aria-label={`Feuer, ${ui.rauf.tank.rest} von ${ui.rauf.tank.voll}`} className="pointer-events-auto absolute right-0 top-0 grid place-items-center" style={{ ...rund(false, '#ff9a3c', !ui.rauf.tank.laedt), width: 92, height: 92, borderColor: 'rgba(8,20,28,.55)' }}
                          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.feuer = true; r.feuerId = e.pointerId; knopfZug.current = { x: e.clientX, y: e.clientY }; }}
                          onPointerMove={(e) => { if (e.pointerId !== r.feuerId) return; drehen(e.clientX - knopfZug.current.x, e.clientY - knopfZug.current.y); knopfZug.current = { x: e.clientX, y: e.clientY }; }}
                          onLostPointerCapture={(e) => loslassen(e.pointerId)} onPointerCancel={(e) => loslassen(e.pointerId)} onContextMenu={(e) => e.preventDefault()}>
                          <svg viewBox="0 0 92 92" className="pointer-events-none absolute -inset-[3px] size-[92px] -rotate-90" aria-hidden="true"><circle cx="46" cy="46" r="42" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray={`${(ui.rauf.tank.laedt || ui.rauf.tank.rest / ui.rauf.tank.voll) * 264} 264`} opacity={ui.rauf.tank.laedt ? 0.55 : 1} /></svg>
                          <span className="leading-tight text-[15px]">{ui.rauf.tank.laedt ? 'füllt …' : 'FEUER'}<br /><span className="text-[13px] font-black tabular-nums">{ui.rauf.tank.laedt ? '' : ui.rauf.tank.rest}</span></span>{taste('LT')}</button>}
                        {ui.rad && !ui.trick ? <>
                          <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={rund(false, '#8fe3a4', false)} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.hoch = true; r.hochId = e.pointerId; }} onPointerUp={() => { r.hoch = false; r.hochId = -1; }} onPointerCancel={() => { r.hoch = false; r.hochId = -1; }} onLostPointerCapture={() => { r.hoch = false; r.hochId = -1; }} onContextMenu={(e) => e.preventDefault()}>{ui.rad.knopf}{taste('X')}</button>
                          {/* Waage: Solange der Zeiger im grünen Feld steht, rollt das Hinterrad von allein weiter. */}
                          <svg ref={waage} viewBox="-8 -64 72 72" className="pointer-events-none absolute bottom-[84px] left-0 size-[92px]" style={{ opacity: 0 }} aria-hidden="true"><path d={bogen(0, 1.35)} fill="none" stroke="rgba(8,20,28,.72)" strokeWidth="13" /><path d={bogen(KIPPZONE[1], 1.35)} fill="none" stroke="#ff7a5c" strokeWidth="9" /><path d={bogen(KIPPZONE[0], KIPPZONE[1])} fill="none" stroke="#8fe3a4" strokeWidth="9" /><path d="M0 0H56" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>
                        </> : ui.rauf?.nah ? <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={{ ...rund(false, '#ff8a5c', true), width: 88, height: 88 }} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.schlagAb = true; }} onContextMenu={(e) => e.preventDefault()}><span className="leading-tight">SCHLAG{ui.rauf.konter && <><br /><span className="text-[12px] font-black">doppelt!</span></>}</span>{taste('X')}</button>
                          : ui.trick ? <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={{ ...rund(false, '#7fe3f2', ui.trick.passt || ui.trick.haelt), width: 88, height: 88 }}
                          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.geste = gesteAb(); r.gesteId = e.pointerId; r.gesteX = e.clientX; r.gesteY = e.clientY; }}
                          onPointerMove={(e) => { if (r.geste && e.pointerId === r.gesteId) { r.geste.dx = e.clientX - r.gesteX; r.geste.dy = e.clientY - r.gesteY; } }}
                          onPointerUp={(e) => { if (r.geste && e.pointerId === r.gesteId) r.geste.los = true; }} onPointerCancel={(e) => { if (r.geste && e.pointerId === r.gesteId) r.geste.los = true; }} onContextMenu={(e) => e.preventDefault()}>
                          {/* Pfeile am Rand: die großen Tricks. Gefüllt ist, was bis zum Boden noch fertig wird. */}
                          <svg viewBox="0 0 88 88" className="pointer-events-none absolute inset-0" aria-hidden="true">{([['M44 3l8 9H36z', 2], ['M44 79l8-9H36z', 1], ['M3 44l9-8v16z', 0], ['M79 44l-9-8v16z', 0]] as const).map(([d, i]) => <path key={d} d={d} fill={ui.trick!.gross[i] ? (ui.trick!.passt || ui.trick!.haelt ? '#14222a' : '#7fe3f2') : 'none'} stroke={ui.trick!.passt || ui.trick!.haelt ? '#14222a' : '#7fe3f2'} strokeWidth="1.6" strokeLinejoin="round" />)}</svg>
                          <span className="leading-tight">TRICK<br /><span className="text-[11px] font-bold">{ui.trick.haelt ? 'halten' : ui.trick.kurz}</span></span>{taste('X')}</button>
                          // Am Boden leuchtet ÜBER, sobald etwas in Reichweite ist; an der Kante lässt derselbe Knopf los.
                          : ui.kick ? <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={{ ...rund(false, '#8fe3a4', ui.kick.ball), width: 88, height: 88 }} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.ueberAb = r.zeit; }} onContextMenu={(e) => e.preventDefault()}>FINTE{taste('X')}</button>
                          : ui.versteck?.klopfen ? <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={{ ...rund(false, '#ffb648', true), width: 88, height: 88, fontSize: 14 }} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.ueberAb = r.zeit; }} onContextMenu={(e) => e.preventDefault()}>KLOPFEN{taste('X')}</button>
                          : ui.modus === 'boot' ? null
                          : ui.modus === 'schwimmt' ? <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={{ ...rund(false, '#7fe3f2', false), width: 88, height: 88 }} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); r.tauch = true; r.tauchId = e.pointerId; }} onLostPointerCapture={(e) => loslassen(e.pointerId)} onContextMenu={(e) => e.preventDefault()}><span className="leading-tight">TAUCHEN<br /><span className="text-[11px] font-bold">halten</span></span>{taste('X')}</button>
                          : <button type="button" className="pointer-events-auto absolute bottom-1 left-0 grid place-items-center" style={{ ...(ui.modus === 'kante' || ui.modus === 'wand' ? rund(false, '#d9e4ea', false) : rund(false, '#8fe3a4', ui.vorn === 'nah')), ...(ui.modus === 'boden' && !ui.vorn ? { borderStyle: 'dashed', opacity: 0.6 } : {}) }}
                            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); if (r.held.modus === 'kante' || r.held.modus === 'wand' || r.held.modus === 'luft') r.rolleAb = r.zeit; else r.ueberAb = r.zeit; }} onContextMenu={(e) => e.preventDefault()}>{ui.modus === 'kante' || ui.modus === 'wand' ? 'RUNTER' : 'ÜBER'}{taste(ui.modus === 'kante' || ui.modus === 'wand' ? 'B' : 'X')}</button>}
                        {ui.rollen && !ui.reden && <button type="button" className="pointer-events-auto absolute left-9 top-7 grid place-items-center" style={{ ...rund(false, '#8fe3a4', ui.rollen.jetzt), ...(ui.rollen.lohnt ? {} : { opacity: 0.6 }) }} onPointerDown={(e) => { e.preventDefault(); r.rolleAb = r.zeit; e.currentTarget.setPointerCapture(e.pointerId); }} onContextMenu={(e) => e.preventDefault()}>ROLLE{taste('B')}</button>}
                      </div>
                    </div>
                  )}
            </div>
          )}
        </>
      )}

      {spielt && !tafel && ui?.rennen && ui.rennen.zahl !== null && ui.rennen.zahl < 4 && <p key={ui.rennen.zahl} className="pointer-events-none absolute inset-x-0 top-[30%] text-center font-black text-white" style={{ fontSize: 'clamp(7rem, 34vw, 13rem)', lineHeight: 1, textShadow: '0 4px 30px rgba(0,0,0,.65)' }} role="status">{ui.rennen.zahl}</p>}

      {/* --- Umkleide --- */}
      {tafel === 'kleider' && <>
        <div className="absolute inset-0" style={{ touchAction: 'none' }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); r.blick = { id: e.pointerId, x: e.clientX, y: e.clientY }; }} onPointerMove={(e) => { if (e.pointerId !== r.blick.id) return; r.held = { ...r.held, blick: r.held.blick - (e.clientX - r.blick.x) * 0.012 }; r.blick.x = e.clientX; }} onPointerUp={() => { r.blick.id = -1; }} onPointerCancel={() => { r.blick.id = -1; }} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 text-white landscape:right-[54%]" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}><div style={{ textShadow: '0 1px 8px rgba(0,0,0,.8)' }}><h2 className="text-2xl font-black">Klamotten</h2><p className="text-sm">Wische, um Flo zu drehen</p></div><span className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-lg font-black tabular-nums" style={{ background: 'rgba(8,20,28,.72)' }}><Muenze className="size-6" />{stand.taler}</span></div>
        <Kleiderschrank stand={stand} probe={probe} onProbe={probieren} onNehmen={nehmen} onZu={umkleideZu} onPlatz={(p) => { r.kopfNah = p === 'kopf'; }} />
      </>}

      {/* --- Werkstatt --- */}
      {tafel === 'garage' && <>
        <div className="absolute inset-0" style={{ touchAction: 'none' }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); r.blick = { id: e.pointerId, x: e.clientX, y: e.clientY }; }} onPointerMove={(e) => { if (e.pointerId !== r.blick.id) return; r.held = { ...r.held, blick: r.held.blick - (e.clientX - r.blick.x) * 0.012 }; r.blick.x = e.clientX; }} onPointerUp={() => { r.blick.id = -1; }} onPointerCancel={() => { r.blick.id = -1; }} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 text-white landscape:right-[54%]" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}><div style={{ textShadow: '0 1px 8px rgba(0,0,0,.8)' }}><h2 className="text-2xl font-black">Rad-Werkstatt</h2><p className="text-sm">Wische, um das Rad zu drehen</p></div><span className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-lg font-black tabular-nums" style={{ background: 'rgba(8,20,28,.72)' }}><Muenze className="size-6" />{stand.taler}</span></div>
        <Garage stand={stand} probe={radprobe} onProbe={radProbieren} onNehmen={teilNehmen} onZu={werkstattZu} />
      </>}

      {/* --- Tafeln --- */}
      {tafel && tafel !== 'kleider' && tafel !== 'garage' && (
        <div className="absolute inset-0 overflow-y-auto" style={{ background: 'rgba(7,17,24,.88)', paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="mx-auto flex min-h-full w-full flex-col justify-center gap-3 p-5 text-white" style={{ maxWidth: tafel === 'pause' ? '56rem' : '32rem' }}>
            <div className="flex items-center justify-between"><h2 className="text-3xl font-black">{TITEL[tafel]}</h2><button type="button" aria-label="Schließen" className="grid size-12 place-items-center rounded-xl bg-white/10 text-2xl" onClick={zurueck}>✕</button></div>
            {tafel === 'pause' && <>
              <Kontozeile konto={konto} lage={lage} onKonto={() => { ton('knopf'); setTafel('konto'); }} />
              <p className="text-white/80">{ortsName(r.held.x, r.held.z, r.held.y)} · {stand.taler} Taler · {r.held.rad ? `${stand.rad.kappen.length} von ${KAPPEN.length} Ventilkappen · Kapitel ${Math.min(RADGESCHICHTE.length, stand.rad.kapitel + 1)} von ${RADGESCHICHTE.length}` : `${stand.blaetter.length} von ${BLAETTER.length} Blättern · Kapitel ${Math.min(GESCHICHTE.length, stand.geschichte + 1)} von ${GESCHICHTE.length}`}</p>
              <div className="flex flex-col gap-3 md:block md:columns-2 md:gap-3 md:[&>*]:mb-3 md:[&>*]:w-full md:[&>*]:break-inside-avoid">
              <Knopf stark onClick={() => setTafel(null)}>Weiterspielen</Knopf>
              <section className="rounded-xl bg-white/[.07] p-3"><h3 className="flex justify-between gap-2 font-black"><span>Heute in Weimar</span><span className="font-semibold text-white/80">je {HEUTE_TALER} Taler</span></h3><ul className="mt-1 flex flex-col gap-1">{aufgabenFuer(heute()).map((q, i) => { const n = heuteFuer(r.heute, heute()).zahlen[i]!; const da = n >= q.anzahl; return <li key={q.was} className="flex justify-between gap-3 text-[15px]"><span style={{ color: da ? '#8fe3a4' : '#fff' }}>{da ? '✓ ' : ''}{q.text}</span><span className="shrink-0 tabular-nums text-white/80">{punkteText(Math.floor(n))} / {punkteText(q.anzahl)}</span></li>; })}</ul></section>
              <div className="grid grid-cols-2 gap-3"><Knopf onClick={() => zeigListe('kampf')}>Kampfmodus</Knopf><Knopf onClick={() => zeigListe('faelle')}>Fälle</Knopf></div>
              <Knopf onClick={() => { setFreundwahl(null); setRennfehler(''); setTafel('freunde'); }}>Freunde{online.da.some((a) => a.wo === 'leapcity') ? ` (${online.da.filter((a) => a.wo === 'leapcity').length} da)` : ''}</Knopf>
              <Knopf onClick={() => setTafel('verstecken')}>Verstecken</Knopf>
              <Knopf onClick={() => setTafel('karte')}>Stadtplan</Knopf>
              {!r.lauf && r.held.modus === 'boden' && <Knopf onClick={wechseln}>{r.held.rad ? 'Zu Fuß weiter' : 'Aufs Trial-Rad steigen'}</Knopf>}
              <div className="grid grid-cols-2 gap-3"><Knopf onClick={umkleiden}>Klamotten</Knopf><Knopf onClick={werkstatt}>Werkstatt</Knopf><Knopf onClick={() => setTafel('laden')}>Laden</Knopf><Knopf onClick={() => setTafel('koennen')}>Fähigkeiten{frei > 0 ? ` (${frei})` : ''}</Knopf><Knopf onClick={() => setTafel('fundbuch')}>Fundbuch</Knopf><Knopf onClick={() => setTafel('gaestebuch')}>Gästebuch</Knopf></div>
              <div className="grid grid-cols-2 gap-3"><Knopf onClick={() => setTafel('erfolge')}>Erfolge</Knopf><Knopf onClick={() => setTafel('steuerung')}>Steuerung</Knopf></div>
              <div className="grid grid-cols-2 gap-3"><Knopf onClick={() => setTafel('optionen')}>Optionen</Knopf><Knopf onClick={() => setTafel('mitwirkende')}>Info</Knopf></div>
              {r.lauf && r.lauf.a.id !== 'ende' && <Knopf onClick={() => { r.sperre = r.lauf!.a.id; r.lauf = null; r.aufzug = null; setTafel(null); melden('Abgebrochen', 'Du kannst jederzeit neu anfangen'); }}>Auftrag abbrechen</Knopf>}
              <Knopf onClick={zurueckZumMenue}>Zum Hauptmenü</Knopf>
              </div>
            </>}
            {tafel === 'missionen' && <Missionen liste={liste} stand={stand} laeuft={spielt && r.lauf && r.lauf.a.id !== 'ende' ? r.lauf.a.titel : null} onListe={(l) => { ton('knopf'); setListe(l); }} onKampf={(id) => kampfLos(id)} onEinsatz={einsatzLos} onExtra={extraLos} />}
            {tafel === 'kampfende' && kampfende && (() => { const q = kampfVon(kampfende.id)!; const n = naechsterKampf(q.id, stand.kaempfe); return <>
              <div className="text-center"><p className="text-lg font-bold text-white/80">{q.name}</p><p className="text-4xl font-black">{q.endlos ? `${kampfende.truppen} ${kampfende.truppen === 1 ? 'Truppe' : 'Truppen'}` : kampfende.sterne ? 'Gewonnen!' : 'Kurz verschnaufen'}</p>
                {!q.endlos && <p className="text-5xl" style={{ color: '#ffd24a' }} role="img" aria-label={`${kampfende.sterne} von 3 Sternen`}>{'★'.repeat(kampfende.sterne)}{'☆'.repeat(3 - kampfende.sterne)}</p>}
                <p className="mt-1 text-white/85">{q.endlos ? (kampfende.rekord ? 'Neuer Rekord!' : `Dein Rekord: ${stand.truppen}`) : kampfende.sterne ? q.danach : kampfende.sterne === 3 ? '' : kampfende.sterne ? 'Mit mehr Herzen gibt es mehr Sterne' : 'Spring weg, sobald ein ! erscheint. Dein nächster Treffer zählt dann doppelt'}</p>
                <p className="text-white/85">Beste Folge {kampfende.folge}{kampfende.taler > 0 && ` · ${kampfende.taler} Taler`}</p></div>
              {kampfende.sterne > 0 && !q.endlos ? <><Knopf stark onClick={() => kampfLos(n.id)}>Weiter: {n.name}</Knopf><Knopf onClick={() => kampfLos(q.id, true)}>Noch einmal</Knopf></> : <Knopf stark onClick={() => kampfLos(q.id, true)}>Noch einmal</Knopf>}
              <Knopf onClick={() => zeigListe('kampf')}>Andere Bande</Knopf><Knopf onClick={() => setTafel('laden')}>Laden: Blaster und mehr</Knopf><Knopf onClick={() => setTafel('rucksack')}>Rucksack und Kräfte{Object.entries(KRAEFTE).some(([id, k]) => k.preis && !stand.kraefte.includes(id as keyof typeof KRAEFTE) && stand.taler >= k.preis) ? ' · neue Kraft zu haben' : ''}</Knopf><Knopf onClick={() => setTafel(null)}>Zurück in die Stadt</Knopf></>; })()}
            {tafel === 'ergebnis' && ergebnis && <><Ergebnis e={ergebnis} stand={stand} ruhig={einstellungen.reducedMotion} /><Knopf stark onClick={() => setTafel(null)}>Weiter</Knopf><Knopf onClick={() => nochEinmal(ergebnis.id)}>Noch einmal</Knopf></>}
            {tafel === 'erfolge' && <Erfolge stand={stand} />}
            {tafel === 'steuerung' && <Steuerung mitPad={mitPad} />}
            {tafel === 'karte' && <Knopf stark onClick={() => zeigListe('faelle')}>Alle Missionen als Liste</Knopf>}
            {tafel === 'karte' && <Karte zeichen={zeichen} blick={r.gier} rad={!!r.held.rad} onMarke={(o) => { r.marke = o; setTafel(null); }} />}
            {tafel === 'lift' && (() => { const hier = AUFZUG.findIndex((q) => Math.abs(q.y - r.held.y) < 1.5); return [3, 2, 1, 0].map((i) => <Knopf key={i} disabled={i === hier} onClick={() => liftfahrt(i)}>{['E · Eingang', '6 · Küche, Band, Klubraum', '12 · Tim, Atelier, Sterne', 'Dach · Aussicht'][i]}{i === hier ? ' · hier bist du' : ''}</Knopf>); })()}
            {tafel === 'bus' && HALTESTELLEN.map((q) => { const hier = weit(haltOrt(q), r.held) < 6; return <Knopf key={q.id} disabled={hier} onClick={() => busfahrt(q)}>{q.name}{hier ? ' · hier bist du' : ''}</Knopf>; })}
            {tafel === 'fundbuch' && <Fundbuch stand={stand} />}
            {tafel === 'gaestebuch' && <Gaestebuch stand={stand} />}
            {tafel === 'koennen' && <>
              <p className="text-white/80">Je Stufe bekommst du einen Punkt. {frei === 1 ? 'Einer ist' : `${frei} sind`} frei.</p>
              {FAEHIGKEITEN.map((q) => { const da = stand.faehig.includes(q.id); const geht = lernbar(stand, q.id); return (
                <div key={q.id} className="flex items-center gap-3 rounded-xl p-3" style={{ background: da ? 'rgba(143,227,164,.18)' : 'rgba(255,255,255,.07)' }}>
                  <div className="min-w-0 flex-1"><p className="font-bold">{q.name}</p><p className="text-sm text-white/80">{q.text}</p></div>
                  {da ? <span className="text-sm font-semibold text-[#8fe3a4]">✓ gelernt</span> : geht ? <button type="button" className="rounded-lg px-4 font-bold" style={{ minHeight: 44, background: '#ffb648', color: '#17232a' }} onClick={() => { ton('geschafft'); setStand({ ...stand, faehig: [...stand.faehig, q.id] }); }}>Lernen</button> : <span className="text-sm text-white/70">{stufe(stand.xp).stufe < q.ab ? `ab Stufe ${q.ab}` : 'kein Punkt'}</span>}
                </div>); })}
            </>}
            {tafel === 'verstecken' && <Verstecken stand={stand} angemeldet={!!konto} seite={versteckseite} onSeite={setVersteckseite} onStand={setStand} onTon={(w) => ton(w)} onKonto={() => setTafel('konto')} onNeues={versteckNeu} onSuchen={versteckHolen}
              onSpiel={(id) => extraLos(extra(id)!)} onHier={(q) => { ton('knopf'); setFreund({ art: 'hier', revier: q, runde: 0, sucht: false, zeiten: [] }); setTafel('freund'); }} onLegen={(q) => { setFreund({ art: 'netz', revier: q, sucht: false }); freundVerstecken(75); }} />}
            {tafel === 'freund' && freund && <Freundesseite runde={freund} onVerstecken={() => freundVerstecken()} onSuchen={freundSuchen} onNochmal={() => setFreund({ art: 'hier', revier: freund.revier, runde: 0, sucht: false, zeiten: [] })} onListe={() => { setVersteckseite('freunde'); setTafel('verstecken'); }} onZurueck={() => { setFreund(null); setTafel(null); }} />}
            {tafel === 'laden' && <Laden stand={stand} onStand={setStand} onTon={(w) => ton(w)} onKlamotten={umkleiden} onWerkstatt={werkstatt} onRucksack={() => setTafel('rucksack')} />}
            {tafel === 'rucksack' && <Waffen stand={stand} onKauf={(id) => { if (stand.taler < WAFFEN[id].preis) return; ton('kauf'); setStand({ ...stand, taler: stand.taler - WAFFEN[id].preis, waffen: [...stand.waffen, id], waffe: id }); }} onNehmen={(id) => { ton('knopf'); setStand({ ...stand, waffe: id }); }} onKraft={(id) => { ton('knopf'); setStand({ ...stand, kraft: id }); }} onKraftKauf={(id) => { if (stand.taler < KRAEFTE[id].preis) return; ton('kauf'); setStand({ ...stand, taler: stand.taler - KRAEFTE[id].preis, kraefte: [...stand.kraefte, id], kraft: id }); }} />}
            {tafel === 'optionen' && <>
              <Waffenschalter an={stand.schiessen} onAn={(schiessen) => { ton('knopf'); setStand({ ...stand, schiessen }); }} />
              {regler('Musik', stand.musik, 0, 1, (w) => { setStand({ ...stand, musik: w }); klang.current?.laut(einstellungen.sound ? w : 0, einstellungen.sound ? stand.effekte : 0); })}
              {regler('Geräusche', stand.effekte, 0, 1, (w) => { setStand({ ...stand, effekte: w }); klang.current?.laut(einstellungen.sound ? stand.musik : 0, einstellungen.sound ? w : 0); })}
              {regler('Kamera drehen', stand.blick, 0.4, 2, (w) => setStand({ ...stand, blick: w }))}
              {!spielt && <Knopf onClick={() => { setTafel(null); setFilm('wunsch'); }}>Vorspann ansehen</Knopf>}
              {!einstellungen.sound && <p className="text-white/80">Der Ton ist in den Einstellungen der Spielesammlung ausgeschaltet.</p>}
              <h3 className="mt-1 text-xl font-black">Schwierigkeit</h3>
              {schwerewahl(stand.schwer, (n) => { ton('knopf'); setStand({ ...stand, schwer: n }); })}
            </>}
            {tafel === 'mitwirkende' && <><p className="leading-relaxed">LEAP CITY ist ein eigenes Spiel der Spielesammlung, nach einer Idee von Ronni. Das Weimar darin ist frei nachempfunden: Straßen und Häuser sind zusammengerückt, damit man von Dach zu Dach springen kann.</p><p className="mt-3 leading-relaxed">Die Köpfe und Hände sind aus der freien Menschen-Werkstatt MakeHuman (makehumancommunity.org, CC0) entstanden und für jede Figur neu gemischt. Niemand hier ist einem echten Menschen nachgebaut.</p><p className="mt-3 leading-relaxed">So wie Flo und die Leute hier gehen, rennen, springen und sich abrollen, haben es echte Menschen vorgemacht. Ihre Bewegungen stammen aus zwei freien Sammlungen und sind auf unsere Figuren umgerechnet: 100STYLE von Ian Mason, Sebastian Starke und Taku Komura (Lizenz CC BY 4.0, doi.org/10.5281/zenodo.8127870) und die Motion Capture Database des CMU Graphics Lab (mocap.cs.cmu.edu, gefördert von der NSF, EIA-0196217).</p><p className="leading-relaxed">Goethe, Schiller, Anna Amalia und Liszt treten als Darsteller auf. Die Musik ist auf deinem Gerät gerechnet und baut auf Stücken von Johann Sebastian Bach und Ludwig van Beethoven auf. Die Verse stammen aus Goethes „Zauberlehrling“.</p><p className="text-white/80">3-D-Bibliothek: three.js</p></>}
            {tafel === 'freunde' && <Freundesliste liste={freundzeilen()} wahl={freundwahl} taler={stand.taler} fehler={rennfehler} onHin={zuFreund} onGruss={gruessen} onFordern={herausfordern} />}
            {tafel === 'rennende' && rennende && <RennErgebnis q={rennende} ich={konto?.name ?? ''} revanche={freundzeilen().some((q) => q.name === rennende.name && q.weit !== null)} onRevanche={() => herausfordern(rennende.name, rennende.strecke, Math.min(rennende.einsatz, stand.taler) === rennende.einsatz ? rennende.einsatz : 0)} onWeiter={() => { ton('knopf'); setTafel(null); }} />}
            {tafel === 'konto' && <KontoTafel lage={lage} stand={stand} onAlte={() => setTafel('staende')} onFertig={() => { ton('knopf'); setTafel(null); }} onAb={() => { if (spielt) zurueckZumMenue(); else setTafel(null); }} />}
            {tafel === 'staende' && <AlteStaende halter={halter.current} onHolen={altHolen} />}
            {tafel === 'neu' && <><p>Es geht ganz von vorn los. Dein bisheriger Spielstand wird aufgehoben, du findest ihn unter „Konto“ bei den früheren Spielständen: Kapitel {Math.min(GESCHICHTE.length, stand.geschichte + 1)}, Stufe {stufe(stand.xp).stufe}, {stand.taler} Taler, {stand.blaetter.length} Blätter, alle Klamotten und Räder.</p><Knopf onClick={() => setTafel(null)}>Doch nicht</Knopf><Knopf stark onClick={() => setTafel('schwere')}>Neu beginnen</Knopf></>}
            {tafel === 'schwere' && <><p className="text-white/80">Du kannst das später in den Optionen ändern.</p>{schwerewahl(null, (n) => losgehen(true, n, neuMitRad))}</>}
          </div>
        </div>
      )}
    </div>
  );
}
