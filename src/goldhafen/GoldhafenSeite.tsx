import { useCallback, useEffect, useRef, useState, type PointerEvent as Zeiger } from 'react';
import { haptik } from '../core/haptik';
import { sfx } from '../core/sfx';
import type { Einstellungen } from '../core/types';
import { hafenAbzug, hafenAngriff, hafenAntworten, hafenAusgang, hafenBefreit, hafenBesuch, hafenBund, hafenFehde, hafenLage, hafenPost, hafenSchicken, kontoJetzt } from '../shell/konto';
import { fortschrittLesen, fortschrittSchreiben, goldhafenGeraetLesen, goldhafenGeraetSchreiben, goldhafenLesen } from '../shell/speicher';
import { Vorspann } from '../shell/Vorspann';
import { textBei } from './film/schnitt';
import { musikBauen, type Musik } from './klang';
import { tresorLesen } from '../shell/tresor';
import { FEST, LAUNEN, STAUNEN, festFeiern, festPlatz, launeStufe, staunen, walOrt } from './laune';
import { LauneTafel } from './LauneTafel';
import { Insel, InselweltTafel, type WeltTun } from './Inselwelt';
import { Ergebnistafel, Eroberungstafel, Gefechtsleiste, Kraehenbild } from './Eroberungstafel';
import { GEMACH, aufgeben, ausruestungHeim, erobert, festung, gefechtTakt, inselHindernis, naechsteInsel, schicken as leuteSchicken, schiffBei, trocken, werfen, zugBeginnen, zugGewonnen, zugVerloren, type Beute, type Gefecht, type Ruf, type Sorte, type Trupp } from './eroberung';
import { befreiungBeginnen, befreiungFertig, ertragVon, fehdeEintragen, fehdeLesen, inselnVon, neuigkeitText, stadtFeld, ueberfallBeginnen, zuHolen, type Neuigkeit } from './fehde';
import { Angriffstafel, Befreiungstafel, Fehdeergebnis, Neuestafel, Siegtafel, type Sieg } from './Fehdetafel';
import type { Befehl } from './schlacht3d';
import { ausladen, lageLesen, postLesen, sendungText, verbuendete, verladen, type HafenLage } from './nachbarn';
import { SEITEN, antworten, buchTakt, seitenVon } from './wissen';
import { spritzen } from './feinde';
import { NOT, STUFE, flicken, loeschen, notHelfen, notText, schwereSetzen } from './gefahr';
import { aufgabe, aufgabePruefen, kapitelNr, kapitelVon, type Wohin } from './aufgaben';
import { bitteAblehnen, bitteErfuellen, bittePerlen, bitteTakt, bitteText } from './bitten';
import { INSELN, N, inselAn, nr } from './karte';
import { START_KONTOR, abreissen, ableiten, aufruesten, ausbauen, bauen, bereit, darfBauen, darfVersetzen, einlagern, einwohner, epocheHindernis, epocheStarten, freigeschaltet, geldName, gueteFuer, leeresAbgeleitet, linieSetzen, mitte, naechsteEpoche, neueWelt, rand, saft, schiffKaufen, strassenVorschlag, takt, treibgutHolen, turmLiefern, veraltet, versetzen, wegeBauen, wunderFertig, type Bau, type Ereignis, type Welt } from './logik';
import { auspacken, einpacken, type Gespeichert } from './stand';
import { alteStaedte, sicherungBauen, type Lage } from './sicherung';
import type { Blick, Geist, Szene } from './szene';
import { AufgabenTafel, BauInfo, BauTafel, BitteTafel, BuchTafel, HandelTafel, KNOPF, LagerTafel, NotTafel, Preis, SchiffTafel, StufeTafel, Tafel, ZeitTafel } from './Tafeln';
import type { Rat } from './rat';
import { BAU, EPOCHEN, GELD, WARE, WAREN, ZEITEN, bekannteWaren, gibtGeld, nameVon, type Art, type Epoche } from './waren';
import { Bild, Gesicht, Jule, WarenBild, Zeitgeld, type Knopfbild } from './Zeichen';

/**
 * Goldhafen — Schleife, Finger, Anzeige. Rechnen tut `logik.ts`, malen `szene.ts`.
 *
 * Ein Finger schiebt die Karte, zwei Finger zoomen. Beim Bauen zieht ein Finger das Haus oder malt die Straße; die Karte geht dann mit zweien.
 */
const FELD = 3;
const XP_AUFGABE = 25;
const XP_INSEL = 60;
const XP_FEHDE = 20;
/** Eine Eroberung. `ende` zählt, wie lange sie schon entschieden ist: Erst schaut man hin, dann kommt die Tafel. */
type Zug = { g: Gefecht; befehl: Befehl; zielt: boolean; beute: Beute | null; zurueck: Blick; ende: number; gelandet: boolean; /** Gekämpft wird in der Stadt eines anderen, die `besuch` gerade zeigt. */ ueberfall: string | null; sieg: Sieg | null };
/** Beim Platzsuchen zählt nicht, was fehlt. */
const VIEL = Object.fromEntries(WAREN.map((k) => [k, 999]));
type Offen = 'bauen' | 'lager' | 'handel' | 'schiffe' | 'aufgabe' | 'menue' | 'info' | 'zeit' | 'bitte' | 'not' | 'stufe' | 'buch' | 'laune' | 'welt' | 'kraehe' | 'angriff' | 'befreien' | 'neues' | null;
/** `zieht` ist ein Gebäude, das gerade umzieht. */
type Werkzeug = { art: Art; x: number; y: number; zieht?: number } | 'abriss' | null;
/** Nur für Prüfungen am Rechner, auf einem echten Gerät nie gesetzt. */
type Haken = { zug?: { insel: number; strand?: number; trupp?: Trupp; zeit?: number }; stand?: unknown; tafel?: Offen; blick?: Partial<Blick>; tempo?: number };

/** Dieselbe Uhr wie der Himmel: Ein Tag dauert acht Minuten. */
const istNacht = (zeit: number) => Math.abs(((zeit / 480 + 0.12) % 1) - 0.5) < 0.14;
const begrenzen = (b: Blick) => { b.x = Math.max(8 * FELD, Math.min(96 * FELD, b.x)); b.z = Math.max(8 * FELD, Math.min(90 * FELD, b.z)); b.weit = Math.max(26, Math.min(170, b.weit)); };
const nachZeit = (g: unknown) => ((g as Gespeichert | null)?.welt?.['zeit'] as number | undefined) ?? -1;

const zeitAus = (g: Gespeichert): Epoche => { const e = g.welt['epoche']; return ZEITEN.find((q) => q === e) ?? 0; };
/** Höchstens sieben Waren oben: was die laufende Aufgabe und das Aufrüsten brauchen, zuerst. Alles andere steht im Lager. */
function obenWaren(w: Welt, insel: number) {
  const da = (k: (typeof WAREN)[number]) => w.lager[insel]![k] > 0 || (w.gemacht[k] ?? 0) > 0;
  const neu = (['energie', 'kristall', 'technik', 'plastik', 'stahl', 'glas', 'schoko'] as const).filter(da).slice(0, 3).reverse();
  const alt = (['fisch', 'tuch', 'brot'] as const).filter((k) => k === 'fisch' || da(k));
  if (w.epoche < 0) return ([...(w.epoche === -2 ? ['holz', 'stein', 'werkzeug', 'fisch', 'fell', 'korn', 'bernstein'] : ['holz', 'stein', 'werkzeug', 'fisch', 'tuch', 'krug', 'oliven'])] as (typeof WAREN)[number][]).filter((k) => k === 'holz' || k === 'werkzeug' || k === 'fisch' || da(k));
  const grund = (['holz', 'werkzeug', 'stein', 'ziegel'] as const).filter((k) => k !== 'stein' || da(k));
  return [...grund, ...alt.slice(-Math.max(0, 7 - grund.length - neu.length)), ...neu].slice(0, 7);
}

export function GoldhafenSeite({ einstellungen, onZurueck }: { einstellungen: Einstellungen; onZurueck: () => void }) {
  const haken = useRef((globalThis as { __goldStart?: Haken }).__goldStart).current;
  const [welt] = useState<{ w: Welt; a: ReturnType<typeof leeresAbgeleitet> }>(() => { const w = auspacken(haken?.stand ?? goldhafenLesen()) ?? neueWelt(Date.now(), [], -2); return { w, a: ableiten(w, leeresAbgeleitet()) }; });
  const { a } = welt;
  const buehne = useRef<HTMLDivElement>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const szene = useRef<Szene | null>(null);
  const blick = useRef<Blick>({ x: (START_KONTOR.x + 2) * FELD, z: (START_KONTOR.y - 1) * FELD, weit: 72, ...haken?.blick });
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState(false);
  const [geraet, setGeraetRoh] = useState(goldhafenGeraetLesen);
  const setGeraet = (q: typeof geraet) => { setGeraetRoh(q); goldhafenGeraetSchreiben(q); };
  /** Der Vorspann läuft beim ersten Mal, während die Stadt aufgebaut wird. Danach gibt es ihn im Menü. */
  const [film, setFilm] = useState(() => !geraet.film && !haken && !einstellungen.reducedMotion);
  const filmRef = useRef(film);
  filmRef.current = film;
  const musik = useRef<Musik | null>(null);
  const klingt = einstellungen.sound && geraet.musik && !film;
  useEffect(() => { if (!klingt) { musik.current?.aus(); return; } musik.current?.an(); }, [klingt]);
  useEffect(() => () => { musik.current?.weg(); musik.current = null; }, []);
  /** Der Ton darf erst nach einer Berührung beginnen. */
  const musikAn = () => { if (!klingt) return; musik.current ??= musikBauen(); musik.current.lage(welt.w.ansicht, istNacht(welt.w.zeit)); musik.current.an(); };
  const [alte, setAlte] = useState<Gespeichert[]>([]);
  const [tauscht, setTauscht] = useState<number | null>(null);
  const [, malen] = useState(0);
  const neu = useCallback(() => malen((n) => n + 1), []);
  const [offen, setOffenRoh] = useState<Offen>(haken?.tafel ?? (welt.w.zeit < 1 ? 'stufe' : null));
  const offenRef = useRef(offen);
  const [zeig, setZeig] = useState<Art | undefined>();
  const werkzeug = useRef<Werkzeug>(null);
  const strasse = useRef<number[] | null>(null);
  const finger = useRef(new Map<number, { x: number; y: number }>());
  const geste = useRef<{ x0: number; y0: number; bewegt: boolean; art: 'karte' | 'haus' | 'strasse' | 'zwei'; dx: number; dy: number } | null>(null);
  const gewaehlt = useRef<number | null>(null);
  const [bilder, setBilder] = useState<Partial<Record<Art, string>>>({});
  const [zeitbilder, setZeitbilder] = useState<string[]>([]);
  /** Baumenü-Bilder je Zeitalter. Fotografiert wird erst nach dem Wandel, damit der nicht ruckelt. */
  const album = useRef<Partial<Record<Epoche, Partial<Record<Art, string>>>>>({});
  const fotografieren = useCallback((s: Szene | null, e: Epoche) => { if (s) setBilder((album.current[e] ??= s.bilder(e))); }, []);
  const tempo = useRef(haken?.tempo ?? 1);
  const [lager, setLager] = useState(0);
  /** Die Seite in Jules Buch, die gerade offen ist, und die, die sich eben erst aufgeschlagen hat. */
  const [seite, setSeite] = useState<string | null>(null);
  const [neueSeite, setNeueSeite] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; nr: number; jule?: boolean } | null>(null);
  const meldNr = useRef(0);
  const [nochmal, setNochmal] = useState(false);
  const ton = useCallback((n: Parameters<typeof sfx>[0], h = 0) => { if (einstellungen.sound) sfx(n, h); }, [einstellungen.sound]);

  const setOffen = useCallback((o: Offen) => { offenRef.current = o; setOffenRoh(o); if (o !== 'info') gewaehlt.current = null; if (o !== 'bauen') setZeig(undefined); setNochmal(false); setTauscht(null); if (o === 'menue') void alteStaedte().then(setAlte); }, []);
  const melden = useCallback((text: string, jule = false) => { const n = ++meldNr.current; setMeldung({ text, nr: n, jule }); window.setTimeout(() => setMeldung((m) => (m?.nr === n ? null : m)), jule ? 5200 : 2800); }, []);
  const [lage, setLage] = useState<Lage>('offen');
  const halter = useRef<ReturnType<typeof sicherungBauen> | null>(null);
  const sichern = useCallback(() => halter.current?.sichern(), []);
  useEffect(() => { sichernRef.current = sichern; }, [sichern]);
  /** Zu Besuch auf der Insel eines Freundes. Die eigene Stadt ruht solange, und hier lässt sich nichts verändern: Es ist eine Abschrift. */
  const zug = useRef<Zug | null>(null);
  const [kraehe, setKraehe] = useState<number | undefined>();
  const besuch = useRef<{ name: string; w: Welt; a: ReturnType<typeof leeresAbgeleitet>; zurueck: Blick } | null>(null);
  const insel = () => { const i = inselAn(Math.floor(blick.current.x / FELD), Math.floor(blick.current.z / FELD)); return i >= 0 && welt.w.lager[i] ? i : 0; };

  const sichernRef = useRef(() => {});
  const ereignis = useCallback((e: Ereignis) => {
    const w = welt.w;
    if (e.art === 'haendler') { const g = w.haendler.geschaeft; if (g.length && !gibtGeld(w.epoche)) { melden(`Getauscht: ${g.filter((q) => q.menge < 0).map((q, i) => `${-q.menge} ${WARE[q.ware].name} gegen ${g[i * 2 + 1]!.menge} ${WARE[g[i * 2 + 1]!.ware].name}`).join(', ')}`); ton('gut'); return; } const summe = g.reduce((s, q) => s + q.gold, 0); if (g.length) { melden(summe >= 0 ? `Händler: +${summe} ${geldName(w)}` : `Händler: ${summe} ${geldName(w)} für neue Waren`); ton('gut'); } else if (aufgabe(w)?.tafel === 'handel') melden(gibtGeld(w.epoche) ? 'Der Händler ist da. Unter Handel sagst du, was er kaufen soll.' : 'Der Händler ist da. Unter Tauschen sagst du, was du hergibst.'); }
    else if (e.art === 'frei') { melden(`Neu im Baumenü: ${nameVon(e.text as Art, w.epoche)}`); ton('gut', 4); }
    else if (e.art === 'not' && e.not) {
      const n = e.not;
      const t = notText(n.not, w.epoche);
      const beute = Object.entries(n.beute ?? {}).map(([k, m]) => `${m} ${WARE[k as keyof typeof WARE].name}`).join(', ');
      melden(n.art === 'warnt' ? t.warnt : n.art === 'da' ? t.da : n.not !== 'raub' ? t.vorbei : beute ? `Die Räuber sind weg. Mitgenommen haben sie: ${beute}` : 'Alle verjagt! Ihre volle Kasse haben sie liegen gelassen.', true);
      ton(n.art === 'vorbei' ? (beute ? 'klick' : 'stufe') : 'schlecht', n.art === 'warnt' ? 4 : 0);
      if (n.art === 'vorbei' && !beute) haptik('jubel');
      sichernRef.current();
    } else if (e.art === 'staunen' && w.staunen) ton('gut', 9);
    else if (e.art === 'festaus') { melden('Was für ein Fest! Alle gehen vergnügt nach Hause.', true); sichernRef.current(); }
    else if (e.art === 'hilfe') melden(gibtGeld(w.epoche) ? 'Ein Paket vom Festland: Holz, Werkzeug und etwas zum Ausgeben' : 'Eine Sippe von nebenan hilft euch aus: Holz und Werkzeug', true);
  }, [melden, ton, welt]);

  /** Welche Straße gleich mitgebaut wird. Gerechnet wird nur, wenn sich etwas geändert hat. */
  const wegMerk = useRef<{ k: string; weg: number[] | null }>({ k: '', weg: null });
  const [mitWeg, setMitWeg] = useState(true);
  const mitWegRef = useRef(mitWeg);
  mitWegRef.current = mitWeg;
  const wegDazu = useCallback((art: Art, x: number, y: number) => {
    if (!mitWegRef.current || BAU[art].ohneWeg) return null;
    const k = `${art}${x},${y},${a.fassung},${welt.w.wege.size}`;
    if (wegMerk.current.k !== k) wegMerk.current = { k, weg: strassenVorschlag(welt.w, a, art, x, y) };
    return wegMerk.current.weg;
  }, [a, welt]);
  /** Schwung der Karte nach dem Loslassen, Kamerafahrten und das Mitwandern, wenn man ein Haus an den Rand zieht. */
  const schwung = useRef({ x: 0, z: 0 });
  const fahrt = useRef<Blick | null>(null);
  const kante = useRef({ x: 0, y: 0 });
  const rutschen = useCallback((dt: number, s: Szene) => {
    const b = blick.current;
    if (fahrt.current) { const f = fahrt.current; const k = einstellungen.reducedMotion ? 1 : 1 - Math.exp(-dt * 3.2); b.x += (f.x - b.x) * k; b.z += (f.z - b.z) * k; b.weit += (f.weit - b.weit) * k; if (Math.hypot(f.x - b.x, f.z - b.z) + Math.abs(f.weit - b.weit) < 0.4) fahrt.current = null; }
    const v = schwung.current;
    if (!finger.current.size && Math.hypot(v.x, v.z) > 0.5) { b.x += v.x * dt; b.z += v.z * dt; const k = Math.exp(-dt * 4.5); v.x *= k; v.z *= k; begrenzen(b); }
    const q = kante.current;
    const z = werkzeug.current;
    if ((q.x || q.y) && z && z !== 'abriss' && geste.current?.bewegt) {
      const m = b.weit * 0.55 * dt;
      // Bildschirmrichtung in Kartenrichtung: Die Kamera schaut immer gleich schräg.
      b.x += (q.x * 0.78 + q.y * 0.62) * m; b.z += (-q.x * 0.62 + q.y * 0.78) * m; begrenzen(b);
      const p = [...finger.current.values()][0];
      if (p) { const o = s.boden(p.x, p.y); const f = { x: Math.floor(o.x / FELD), y: Math.floor(o.z / FELD) }; if (geste.current.art === 'haus') { z.x = f.x + geste.current.dx; z.y = f.y + geste.current.dy; } }
    }
  }, [einstellungen.reducedMotion]);

  /** Ein Bild der Eroberung: rechnen, klingen, die Kamera mitnehmen. */
  const zugSchritt = useCallback((z: Zug, dt: number, s: Szene) => {
    const g = z.g;
    const laut: Partial<Record<Ruf, () => void>> = {
      land: () => { ton('gut', 2); haptik('gut'); }, vertrieben: () => { ton('gut', 5); haptik('gut'); }, raus: () => ton('schlecht', 3), turmzu: () => { ton('gut', 9); haptik('jubel'); melden('Ein Wasserturm ist zugedreht!'); },
      fahne: () => { ton('stufe', 3); haptik('jubel'); }, faellt: () => ton('schlecht'), platsch: () => ton('klick', -8), nass: () => ton('klick', 7), trocken: () => ton('klick', 4),
    };
    for (const r of new Set(gefechtTakt(g, g.phase === 'fahrt' ? dt : dt * GEMACH))) laut[r]?.();
    if (z.befehl.ziel) z.befehl.ziel.alter += dt;
    const p = schiffBei(g);
    if (g.phase === 'fahrt') { const b = blick.current; const k = 1 - Math.exp(-dt * 2.6); b.x += (p.x * FELD - b.x) * k; b.z += (p.y * FELD - b.z) * k; b.weit += (64 - b.weit) * k; }
    else if (!z.gelandet) { z.gelandet = true; const m = g.f.mast; fahrt.current = { x: ((p.x + m.x) / 2) * FELD, z: ((p.y + m.y) / 2 + 0.6) * FELD, weit: window.innerWidth < window.innerHeight ? 82 : 60 }; }
    if (g.phase !== 'gewonnen' && g.phase !== 'verloren') return;
    if (!z.ende && g.gegen) {
      const [gut, gast] = [g.phase === 'gewonnen', besuch.current];
      z.zielt = false;
      if (gut) { const q = fortschrittLesen(); fortschrittSchreiben({ ...q, xp: q.xp + XP_FEHDE }); s.feuerwerk(g.f.mast); ton('stufe', 5); haptik('jubel'); fahrt.current = { x: g.f.mast.x * FELD, z: g.f.mast.y * FELD, weit: 66 }; } else ton('ende');
      if (g.gegen.art === 'frei') { befreiungFertig(welt.w, g.insel, gut); if (gut) void hafenBefreit(g.insel).catch(() => {}); }
      else if (gut && gast) { welt.w.unterwegs = null; ausruestungHeim(welt.w, g); z.sieg = { holen: zuHolen(welt.w, gast.w, g.insel), ertrag: ertragVon(welt.w, gast.w, g.insel) }; }
      else { zugVerloren(welt.w, g); if (z.ueberfall) void hafenAusgang(z.ueberfall, { art: 'verloren' }).catch(() => {}); }
      sichernRef.current(); void halter.current?.jetzt();
    } else if (!z.ende) {
      z.zielt = false;
      if (g.phase === 'gewonnen') {
        z.beute = zugGewonnen(welt.w, a, g);
        const q = fortschrittLesen(); fortschrittSchreiben({ ...q, xp: q.xp + XP_INSEL });
        s.feuerwerk(g.f.mast); ton('stufe', 5); haptik('jubel'); fahrt.current = { x: g.f.mast.x * FELD, z: g.f.mast.y * FELD, weit: 66 };
      } else { zugVerloren(welt.w, g); ton('ende'); }
      sichernRef.current(); void halter.current?.jetzt();
    }
    z.ende += dt;
  }, [a, melden, ton, welt]);
  // --- Aufbau und Schleife ---
  useEffect(() => {
    let [weg, bild] = [false, 0];
    let abmelden = () => {};
    const los = async () => {
      if (!haken?.stand) {
        // Ist der kleine Speicher leer oder älter als die Kopie, zählt die Kopie.
        const kopie = await tresorLesen<unknown>('goldhafen');
        if (weg) return;
        const w = nachZeit(kopie) > welt.w.zeit + 1 ? auspacken(kopie) : null;
        if (w) { welt.w = w; ableiten(w, a); setOffen(null); }
        halter.current = sicherungBauen(() => einpacken(welt.w, Date.now()), (g) => {
          const n = (g && auspacken(g)) ?? neueWelt(Date.now(), [], -2);
          n.wer = kontoJetzt()?.benutzerId;
          welt.w = n; ableiten(n, a);
          gewaehlt.current = null; werkzeug.current = null; strasse.current = null;
          setOffen(g ? null : 'stufe');
          if (g) melden('Deine Stadt aus dem Konto ist da');
        }, setLage);
        void halter.current.jetzt();
      }
      let s: Szene;
      try {
        const { szeneBauen } = await import('./szene');
        await new Promise((r) => setTimeout(r, 40));
        if (weg || !leinwand.current) return;
        s = szeneBauen(leinwand.current, !goldhafenGeraetLesen().belebt);
        fotografieren(s, welt.w.ansicht); setZeitbilder(s.zeitbilder());
      } catch { if (!weg) setFehler(true); return; }
      szene.current = s;
      const messen = () => { const k = buehne.current?.getBoundingClientRect(); if (k && k.width > 0) s.groesseAendern(k.width, k.height); };
      messen();
      window.addEventListener('resize', messen);
      const beiWeg = () => { if (document.visibilityState === 'hidden') sichern(); };
      document.addEventListener('visibilitychange', beiWeg);
      window.addEventListener('pagehide', sichern);
      abmelden = () => { window.removeEventListener('resize', messen); document.removeEventListener('visibilitychange', beiWeg); window.removeEventListener('pagehide', sichern); };
      let [letzte, anzeige, gesichert] = [performance.now(), 0, 0];
      const schritt = (jetzt: number) => {
        if (weg) return;
        const dt = Math.max(0, Math.min(0.05, (jetzt - letzte) / 1000));
        letzte = jetzt;
        // Solange der Vorspann läuft, ruht das Spiel dahinter: Beides zugleich ruckelt.
        if (filmRef.current) { bild = requestAnimationFrame(schritt); return; }
        const zg = zug.current;
        if (zg) {
          zugSchritt(zg, dt, s);
          s.gefecht(zg.g, zg.befehl);
          rutschen(dt, s);
          const dort = zg.ueberfall ? besuch.current : null;
          s.zeichnen(dort?.w ?? welt.w, dort?.a ?? a, blick.current, null, null, dt, (dort?.w ?? welt.w).zeit);
          anzeige += dt;
          if (anzeige > 0.2) { anzeige = 0; neu(); }
          bild = requestAnimationFrame(schritt);
          return;
        }
        const gast = besuch.current;
        if (gast) {
          takt(gast.w, gast.a, dt);
          rutschen(dt, s);
          s.zeichnen(gast.w, gast.a, blick.current, null, null, dt, gast.w.zeit);
          bild = requestAnimationFrame(schritt);
          return;
        }
        const w = welt.w;
        // Beim Lesen der Aufgabe und im Menü steht die Zeit. Beim Bauen nicht: Dabei soll man sehen, dass die Stadt lebt.
        const steht = offenRef.current === 'menue' || offenRef.current === 'aufgabe' || offenRef.current === 'stufe' || offenRef.current === 'buch' || offenRef.current === 'welt' || offenRef.current === 'kraehe' || offenRef.current === 'befreien' || offenRef.current === 'neues';
        if (!steht) {
          for (let i = 0; i < tempo.current; i++) for (const e of takt(w, a, dt)) ereignis(e);
          if (bitteTakt(w, dt * tempo.current)) { melden(`${bitteText(w)!.wer} braucht deine Hilfe`); ton('gut', 5); }
          // Nicht mitten in einer Not: Dann hat man anderes im Kopf.
          const s1 = w.not ? null : buchTakt(w, dt * tempo.current);
          if (s1) { setNeueSeite(s1.id); ton('gut', 7); }
          const q = aufgabePruefen(w, a, (k, m) => einlagern(w, 0, k, m));
          if (q) {
            const p = fortschrittLesen();
            fortschrittSchreiben({ ...p, xp: p.xp + XP_AUFGABE * (q.ende ? 6 : 1) });
            ton('stufe', q.ende ? 5 : 0); haptik('jubel');
            const naechste = aufgabe(w);
            if (q.ende) {
              // Das Wunderwerk steht: Kamera hin, Feuerwerk, danach das nächste Kapitel anbieten.
              s.feuerwerk(); setOffen(null); werkzeug.current = null;
              const t = w.bauten.filter((b) => wunderFertig(b)).pop();
              if (t) { const m = mitte(t); fahrt.current = { x: m.x * FELD, z: m.y * FELD, weit: 78 }; }
              melden(kapitelVon(w).ende, true);
              window.setTimeout(() => { if (!offenRef.current && !werkzeug.current) setOffen(w.epoche < 4 ? 'zeit' : 'aufgabe'); }, 6500);
            } else melden(`Geschafft!${q.q.gold ? ` +${q.q.gold} ${geldName(w)}.` : ''}${naechste ? ` Als Nächstes: ${naechste.titel}` : ''}`, true);
            sichern();
          }
        }
        const z = werkzeug.current;
        let geist: Geist = null;
        if (z === 'abriss') geist = null;
        else if (z?.art === 'weg') geist = { art: 'weg', x: z.x, y: z.y, ok: true, felder: strasse.current ?? [], start: w.angebunden ? undefined : rand(w.bauten[0]!).filter((i) => !darfBauen(w, a, 'weg', i % N, Math.floor(i / N))) };
        else if (z) { const wie = z.zieht ? a.finde.get(z.zieht) : undefined; const ok = !(wie ? darfVersetzen(w, a, wie, z.x, z.y) : darfBauen(w, a, z.art, z.x, z.y)); geist = { art: z.art, x: z.x, y: z.y, ok, wie, felder: ok ? wegDazu(z.art, z.x, z.y) ?? undefined : undefined }; }
        rutschen(dt, s);
        const b = gewaehlt.current ? a.finde.get(gewaehlt.current) ?? null : null;
        s.zeichnen(w, a, blick.current, geist, b, dt, w.zeit);
        anzeige += dt; gesichert += dt;
        if (anzeige > 0.3) { anzeige = 0; neu(); musik.current?.lage(w.ansicht, istNacht(w.zeit)); }
        if (gesichert > 12) { gesichert = 0; sichern(); }
        bild = requestAnimationFrame(schritt);
      };
      bild = requestAnimationFrame((j) => { letzte = j; const an = filmRef.current; filmRef.current = false; schritt(j); filmRef.current = an; setLaedt(false); });
    };
    void los();
    const haken2 = globalThis as { __goldStand?: () => unknown };
    if (haken) haken2.__goldStand = () => ({ zug: zug.current, w: welt.w, a, blick: blick.current, werkzeug: werkzeug.current });
    return () => { weg = true; cancelAnimationFrame(bild); abmelden(); halter.current?.ende(); halter.current = null; szene.current?.aufraeumen(); szene.current = null; };
  }, [a, einstellungen.reducedMotion, ereignis, fotografieren, haken, melden, neu, rutschen, setOffen, sichern, ton, wegDazu, welt, zugSchritt]);

  // --- Finger ---
  const ort = (e: Zeiger) => { const k = buehne.current!.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; };
  const halten = () => begrenzen(blick.current);
  const feldBei = (p: { x: number; y: number }) => { const q = szene.current!.boden(p.x, p.y); return { x: Math.floor(q.x / FELD), y: Math.floor(q.z / FELD) }; };
  /** Straße über eine Ecke, damit man sie mit einem Strich legen kann. */
  const strich = (p: { x: number; y: number }, q: { x: number; y: number }) => {
    const r: number[] = [];
    const quer = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
    const lauf = (x0: number, x1: number, tu: (x: number) => void) => { const s = Math.sign(x1 - x0) || 1; for (let x = x0; x !== x1 + s; x += s) tu(x); };
    if (quer) { lauf(p.x, q.x, (x) => r.push(nr(x, p.y))); if (q.y !== p.y) lauf(p.y, q.y, (y) => r.push(nr(q.x, y))); }
    else { lauf(p.y, q.y, (y) => r.push(nr(p.x, y))); if (q.x !== p.x) lauf(p.x, q.x, (x) => r.push(nr(x, q.y))); }
    return [...new Set(r)].filter((i) => i >= 0 && i < N * N && !welt.w.wege.has(i));
  };
  const anfang = useRef({ x: 0, y: 0 });
  const runter = (e: Zeiger<HTMLDivElement>) => {
    if (!szene.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = ort(e);
    // Der erste Finger auf dem Glas löscht alles Frühere: Finger, die sich nie abgemeldet haben, hingen sonst für immer.
    if (e.isPrimary) finger.current.clear();
    schwung.current = { x: 0, z: 0 }; kante.current = { x: 0, y: 0 }; fahrt.current = null;
    finger.current.set(e.pointerId, p);
    if (finger.current.size > 1) { geste.current = { x0: 0, y0: 0, bewegt: true, art: 'zwei', dx: 0, dy: 0 }; strasse.current = null; return; }
    const z = besuch.current || zug.current ? null : werkzeug.current;
    const f = feldBei(p);
    let art: 'karte' | 'haus' | 'strasse' = 'karte';
    let [dx, dy] = [0, 0];
    if (z && z !== 'abriss') {
      if (z.art === 'weg') { art = 'strasse'; anfang.current = f; strasse.current = strich(f, f); }
      else { const q = BAU[z.art]; if (f.x >= z.x - 1 && f.y >= z.y - 1 && f.x <= z.x + q.b + 1 && f.y <= z.y + q.t + 1) { art = 'haus'; dx = z.x - f.x; dy = z.y - f.y; } }
    }
    geste.current = { x0: p.x, y0: p.y, bewegt: false, art, dx, dy };
  };
  const ziehen = (e: Zeiger) => {
    const alt = finger.current.get(e.pointerId);
    const g = geste.current;
    const s = szene.current;
    if (!alt || !g || !s) return;
    const p = ort(e);
    if (g.art === 'zwei' && finger.current.size >= 2) {
      const andere = [...finger.current].find(([i]) => i !== e.pointerId)![1];
      const [vor, nach] = [Math.hypot(alt.x - andere.x, alt.y - andere.y), Math.hypot(p.x - andere.x, p.y - andere.y)];
      const [m0, m1] = [s.boden((alt.x + andere.x) / 2, (alt.y + andere.y) / 2), s.boden((p.x + andere.x) / 2, (p.y + andere.y) / 2)];
      blick.current.x += m0.x - m1.x; blick.current.z += m0.z - m1.z;
      if (nach > 10) blick.current.weit *= vor / nach;
      halten();
    } else {
      if (!g.bewegt && Math.hypot(p.x - g.x0, p.y - g.y0) > 9) g.bewegt = true;
      if (g.bewegt) {
        const z = werkzeug.current;
        if (g.art === 'strasse') strasse.current = strich(anfang.current, feldBei(p));
        else if (g.art === 'haus' && z && z !== 'abriss') { const f = feldBei(p); z.x = f.x + g.dx; z.y = f.y + g.dy; }
        else if (g.art === 'karte') { const [u, v] = [s.boden(alt.x, alt.y), s.boden(p.x, p.y)]; blick.current.x += u.x - v.x; blick.current.z += u.z - v.z; halten(); const t = Math.max(0.008, (e.timeStamp - zuletzt.current) / 1000); const k = Math.min(1, t * 14); const w = schwung.current; w.x += ((u.x - v.x) / t - w.x) * k; w.z += ((u.z - v.z) / t - w.z) * k; }
      }
    }
    zuletzt.current = e.timeStamp;
    if (g.art === 'haus') { const k = buehne.current!.getBoundingClientRect(); const rand = Math.min(64, k.width * 0.13); kante.current = { x: p.x < rand ? -1 : p.x > k.width - rand ? 1 : 0, y: p.y < rand * 1.6 ? -1 : p.y > k.height - rand * 2.4 ? 1 : 0 }; }
    finger.current.set(e.pointerId, p);
  };
  const zuletzt = useRef(0);
  const hoch = (e: Zeiger, abgebrochen = false) => {
    const p = finger.current.get(e.pointerId);
    finger.current.delete(e.pointerId);
    const g = geste.current;
    if (!p || !g) return;
    if (finger.current.size) return;
    geste.current = null; kante.current = { x: 0, y: 0 };
    // Wer vor dem Loslassen kurz stillhält, will genau dort bleiben.
    if (abgebrochen || g.art !== 'karte' || e.timeStamp - zuletzt.current > 70 || einstellungen.reducedMotion) schwung.current = { x: 0, z: 0 };
    if (abgebrochen || g.art === 'zwei') { strasse.current = null; return; }
    if (g.art === 'strasse') {
      const felder = strasse.current ?? [];
      strasse.current = null;
      const n = wegeBauen(welt.w, a, felder);
      if (n) { ton('klick', Math.min(12, n)); haptik('gut'); if (felder.every((i) => a.weit[i]! < 0)) melden('Diese Straße hängt noch nicht am Kontor'); } else if (felder.length) { const i = felder[0]!; melden(darfBauen(welt.w, a, 'weg', i % N, Math.floor(i / N))?.grund ?? 'Hier geht es nicht'); }
      return;
    }
    if (!g.bewegt) tippen(p);
  };
  function tippen(p: { x: number; y: number }) {
    const [s, w] = [szene.current!, welt.w];
    const zg = zug.current;
    if (besuch.current && !zg) return;
    if (zg) {
      if (zg.g.phase !== 'kampf') return;
      const q = s.boden(p.x, p.y);
      const [x, y] = [q.x / FELD, q.z / FELD];
      if (zg.zielt) { if (werfen(zg.g, x, y)) { zg.zielt = false; ton('klick', 6); haptik('gut'); } }
      else if (leuteSchicken(zg.g, zg.befehl.wer, x, y)) { zg.befehl.ziel = { x, y, alter: 0 }; ton('klick', 2); haptik('gut'); }
      neu();
      return;
    }
    const t = s.zeigt(p.x, p.y, w);
    const z = werkzeug.current;
    if (z === 'abriss') {
      const [x, y] = [Math.floor(t.x), Math.floor(t.y)];
      if (w.wege.has(nr(x, y))) { abreissen(w, a, x, y); ton('klick', -4); } else if (t.bau) { werkzeug.current = null; zeigeBau(t.bau); }
      return;
    }
    if (z) { z.x = Math.floor(t.x) - Math.floor((BAU[z.art].b - 1) / 2); z.y = Math.floor(t.y) - Math.floor((BAU[z.art].t - 1) / 2); ton('klick'); return; }
    // Räuber und Feuer gehen vor: Wer dort tippt, will löschen und nicht ein Haus ansehen.
    const nass = spritzen(w, t.x, t.y);
    if (nass) { ton(nass === 'verjagt' ? 'gut' : 'klick', nass === 'verjagt' ? 6 : 3); haptik('gut'); return; }
    const feuer = t.bau && loeschen(w, t.bau.id);
    if (feuer) { ton(feuer === 'aus' ? 'gut' : 'klick', feuer === 'aus' ? 4 : 2); haptik('gut'); return; }
    if (t.treibgut) { const was = treibgutHolen(w); if (was) { melden(`Treibgut geborgen: ${was}`); ton('gut', 3); haptik('gut'); } return; }
    if (t.bau) { zeigeBau(t.bau); return; }
    // Auf Krähes Inseln gibt es nur eins zu tun.
    const auf = inselAn(Math.floor(t.x), Math.floor(t.y));
    if (INSELN[auf]?.kraehe && !erobert(w, auf)) { setKraehe(auf); setOffen('kraehe'); ton('klick'); } else setOffen(null);
  }
  const zeigeBau = (b: Bau) => { setOffen('info'); gewaehlt.current = b.id; ton('klick'); neu(); };
  const rad = (e: React.WheelEvent) => { blick.current.weit *= 1 + e.deltaY * 0.001; halten(); };

  // --- Bauen ---
  /** Der nächste freie Platz, möglichst an einer Straße und mit gutem Boden. */
  const platzSuchen = (art: Art, mx: number, my: number): { x: number; y: number } => {
    let best = { x: Math.round(mx), y: Math.round(my), s: 1e9 };
    const w = { ...welt.w, gold: 1e9, lager: welt.w.lager.map((l) => l && { ...l, ...VIEL }) };
    for (let y = Math.floor(my) - 14; y < my + 14; y++) for (let x = Math.floor(mx) - 14; x < mx + 14; x++) {
      const d = Math.hypot(x + BAU[art].b / 2 - mx, y + BAU[art].t / 2 - my);
      if (d > 14 || d > best.s || x < 0 || y < 0 || x >= N || y >= N || darfBauen(w, a, art, x, y)) continue;
      const am = BAU[art].ohneWeg || Array.from({ length: BAU[art].b + 2 }, (_, i) => i - 1).some((i) => Array.from({ length: BAU[art].t + 2 }, (_, j) => j - 1).some((j) => a.weit[nr(x + i, y + j)]! >= 0));
      // Hinter einem Haus sieht man das neue nicht: lieber davor oder daneben.
      const verdeckt = art === 'haus' || BAU[art].umkreis ? [[1, 1], [2, 2], [1, 2], [2, 1]].some(([i, j]) => { const q = a.belegt[nr(x + BAU[art].b - 1 + i!, y + BAU[art].t - 1 + j!)]; return !!q && a.finde.get(q)?.art !== 'haus'; }) : false;
      const s = d + (am ? 0 : 5) + (verdeckt ? 6 : 0) + (BAU[art].gebiet ? (1 - gueteFuer(a, art, x, y)) * 16 : 0);
      if (s < best.s) best = { x, y, s };
    }
    return { x: best.x, y: best.y };
  };
  const waehlen = (art: Art) => {
    const m = { x: blick.current.x / FELD, y: blick.current.z / FELD };
    werkzeug.current = { art, ...(art === 'weg' ? { x: 0, y: 0 } : platzSuchen(art, m.x, m.y)) };
    setOffen(null); ton('klick');
    if (art !== 'weg') { const z = werkzeug.current; blick.current.x += (z.x + 1 - m.x) * FELD * 0.6; blick.current.z += (z.y + 1 - m.y) * FELD * 0.6; halten(); }
  };
  const bestaetigen = () => {
    const z = werkzeug.current;
    if (!z || z === 'abriss') return;
    const alt = z.zieht ? a.finde.get(z.zieht) : undefined;
    const weg = wegDazu(z.art, z.x, z.y);
    const n = alt ? versetzen(welt.w, a, alt, z.x, z.y) : bauen(welt.w, a, z.art, z.x, z.y);
    if (!n && weg?.length && wegeBauen(welt.w, a, weg) < weg.length) melden('Für die ganze Straße reicht es nicht');
    if (n) { melden(n.grund); ton('schlecht'); haptik('fehler'); return; }
    ton('gut', z.art === 'haus' ? 2 : 0); haptik('gut'); sichern();
    if (z.art === 'haus' && !alt) Object.assign(z, platzSuchen('haus', z.x + 1, z.y + 1)); else werkzeug.current = null;
    neu();
  };
  const hin = (i: number) => { const k = welt.w.bauten.find((b) => b.art === 'kontor' && b.insel === i); const m = k ? mitte(k) : { x: INSELN[i]!.x, y: INSELN[i]!.y }; blick.current = { x: m.x * FELD, z: m.y * FELD, weit: k ? 72 : 105 }; if (!k) melden(`${INSELN[i]!.name}: ${INSELN[i]!.sagt}`); neu(); };

  const fliege = (b: Bau, weit = 60) => { const m = mitte(b); fahrt.current = { x: m.x * FELD, z: m.y * FELD, weit }; };
  /** Bringt einen zu dem, was man bauen soll: gleich mit dem richtigen Platz auf der richtigen Insel. */
  const gleichBauen = (art: Art) => {
    if (art === 'weg') { waehlen('weg'); return; }
    let wo = BAU[art].nurInsel ?? 0;
    if (art === 'kontor') wo = welt.w.lager[1] ? 2 : 1;
    if (!freigeschaltet(welt.w, art) || (art !== 'kontor' && !welt.w.lager[wo])) { setOffen('bauen'); setZeig(art); return; }
    if (inselAn(Math.floor(blick.current.x / FELD), Math.floor(blick.current.z / FELD)) !== wo || art === 'kontor') { const k = art === 'kontor' ? undefined : welt.w.bauten.find((b) => b.art === 'kontor' && b.insel === wo); const m = k ? mitte(k) : INSELN[wo]!; blick.current = { x: m.x * FELD, z: m.y * FELD, weit: 80 }; }
    waehlen(art);
  };
  const zeigen = (q: Wohin) => {
    if (q.alle && q.zeig) {
      szene.current?.hervorheben(new Set(q.alle.map((b) => b.id))); setOffen(null); fliege(q.zeig, 66);
      if (q.alle.length > 1) melden('Tippe auf ein Gebäude mit blauem Pfeil'); else zeigeBau(q.zeig);
    } else if (q.zeig) { fliege(q.zeig, BAU[q.zeig.art].wunder ? 80 : 56); zeigeBau(q.zeig); }
    else if (q.bau) gleichBauen(q.bau);
    else setOffen(q.tafel ?? null);
  };
  const raten = (r: Rat) => { if (r.bau) gleichBauen(r.bau); else if (r.haus) { fliege(r.haus); zeigeBau(r.haus); } else setOffen(r.tafel ?? null); };

  /** In ein anderes Zeitalter: Fenster zu, Kamera zum Kontor, damit man den Wandel sieht. */
  const reisen = (e: Epoche) => {
    welt.w.ansicht = e;
    setOffen(null);
    const k = welt.w.bauten.find((q) => q.art === 'kontor');
    if (k) { const m = mitte(k); blick.current = { x: m.x * FELD, z: (m.y - 4) * FELD, weit: Math.max(80, blick.current.weit) }; }
    window.setTimeout(() => { if (welt.w.ansicht === e) fotografieren(szene.current, e); }, einstellungen.reducedMotion ? 300 : 7500);
    sichern();
  };
  /** Zu den Räubern oder zum Feuer. */
  const zurNot = () => {
    const q = welt.w.not;
    setOffen(null);
    if (!q) return;
    const id = Object.keys(q.brennt)[0];
    const b = id ? a.finde.get(+id) : undefined;
    if (b) { fliege(b, 52); return; }
    const z = welt.w.raub;
    if (z) { const r = z.leute.find((k) => !k.weg_ && k.schritt >= 0); fahrt.current = { x: (q.kommt > 0 || !r ? (z.land % N) : r.x) * FELD, z: (q.kommt > 0 || !r ? Math.floor(z.land / N) : r.y) * FELD, weit: 62 }; }
  };
  const springen = () => {
    const n = epocheStarten(welt.w, a);
    if (n) { melden(n.grund); ton('schlecht'); return; }
    const q = EPOCHEN[welt.w.epoche]!;
    const p = fortschrittLesen();
    fortschrittSchreiben({ ...p, xp: p.xp + XP_AUFGABE * 2 });
    reisen(welt.w.epoche);
    szene.current?.feuerwerk(); ton('stufe', 5); haptik('jubel');
    melden(`${q.jahr}: ${q.name}`, true);
    window.setTimeout(() => { if (!offenRef.current && !werkzeug.current) setOffen('aufgabe'); }, einstellungen.reducedMotion ? 800 : 4200);
  };

  // --- Krähes Inseln ---
  const ablegen = useCallback((g: Gefecht, ueberfall: string | null = null) => {
    zug.current = { ueberfall, sieg: null, g, befehl: { wer: 'alle', ziel: null }, zielt: false, beute: null, zurueck: { ...blick.current }, ende: 0, gelandet: false };
    werkzeug.current = null; setOffen(null); fahrt.current = null; schwung.current = { x: 0, z: 0 };
    const p = schiffBei(g); blick.current = { x: p.x * FELD, z: p.y * FELD, weit: 64 };
    szene.current?.hervorheben(new Set()); neu();
  }, [neu, setOffen]);
  const losfahren = (i: number, strand: number, t: Trupp) => {
    const g = zugBeginnen(welt.w, a, i, strand, t);
    if ('grund' in g) { melden(g.grund); ton('schlecht'); return; }
    sichern(); ton('stufe', 2); haptik('jubel'); ablegen(g);
  };
  /** Zurück in die Stadt. Nach einem Sieg bleibt man auf der neuen Insel. */
  const zugEnde = (nochmal: boolean) => {
    const q = zug.current;
    if (!q) return;
    zug.current = null; szene.current?.gefecht(null);
    if (!q.beute) blick.current = q.zurueck;
    if (q.g.gegen) { if (q.ueberfall) { if (nochmal) setOffen('angriff'); else heim(); } else if (nochmal) setOffen('befreien'); neu(); return; }
    if (nochmal) { setKraehe(q.g.insel); setOffen('kraehe'); } else if (q.beute && naechsteInsel(welt.w) === undefined) melden('Alle Inseln gehören euch. Käpt’n Krähe winkt mit einem nassen Taschentuch!', true);
    neu();
  };
  const inselZeigen = (i: number, strand?: number) => {
    if (strand !== undefined) { const q = festung(i).straende[strand]!; fahrt.current = { x: ((q.land % N) + 0.5) * FELD, z: Math.floor(q.land / N) * FELD, weit: 62 }; return; }
    const m = erobert(welt.w, i) ? mitte(welt.w.bauten.find((b) => b.art === 'kontor' && b.insel === i) ?? welt.w.bauten[0]!) : festung(i).mast;
    fahrt.current = { x: m.x * FELD, z: m.y * FELD, weit: 74 };
    if (erobert(welt.w, i)) setOffen(null);
  };
  useEffect(() => { const q = haken?.zug; if (laedt || !q) return; const g = zugBeginnen(welt.w, a, q.insel, q.strand ?? 0, q.trupp ?? { spritzer: 6, schild: 3, laeufer: 2 }); if ('grund' in g) melden(g.grund); else { ablegen(g); if (q.zeit) for (let t = 0; t < q.zeit; t += 0.05) gefechtTakt(g, 0.05); } }, [a, ablegen, haken, laedt, melden, welt]);
  // --- Freunde: nachsehen, verschicken, besuchen ---
  const [hafen, setHafen] = useState<HafenLage | null>(null);
  const [hafenFehler, setHafenFehler] = useState<string | null>(null);
  const [nachbar, setNachbar] = useState<string | null>(null);
  const holt = useRef(false);
  /** Was beim Streit geschah, bis man es gelesen hat. */
  const [neues, setNeues] = useState<Neuigkeit[]>([]);
  /** Erst die Post, dann die Lage: Was angekommen ist, soll schon im Lager liegen, wenn man nachsieht. */
  const nachsehen = useCallback(async () => {
    if (holt.current || !kontoJetzt()) { if (!kontoJetzt()) setHafenFehler('Dafür musst du angemeldet sein.'); return; }
    holt.current = true;
    try {
      const post = postLesen(await hafenPost());
      if (post.length) {
        for (const q of post) ausladen(welt.w, q.ware, q.menge);
        melden(post.length === 1 ? sendungText(post[0]!) : `${post.length} Schiffe sind da. ${sendungText(post[0]!)}`, true); ton('stufe', 2); haptik('jubel');
        sichernRef.current(); void halter.current?.jetzt();
      }
      const f = fehdeLesen(await hafenFehde(), welt.w.stadt);
      for (const i of fehdeEintragen(welt.w, f)) void hafenBefreit(i).catch(() => {});
      if (f.neues.length) {
        // Die eigene Beute steht gleich da, alles andere wartet, bis man es antippt: Mitten im Bauen soll nichts aufspringen.
        const beute = f.neues.find((q) => q.art === 'beute');
        if (beute) melden(neuigkeitText(beute, geldName(welt.w)).text, true);
        const rest = f.neues.filter((q) => q.art !== 'beute');
        if (rest.length) { setNeues((alt) => [...rest.reverse(), ...alt].slice(0, 12)); ton(rest.some((q) => neuigkeitText(q, '').schlimm) ? 'schlecht' : 'stufe', 2); haptik('gut'); }
        sichernRef.current(); void halter.current?.jetzt();
      }
      const l = lageLesen(await hafenLage());
      welt.w.freunde = verbuendete(l);
      setHafen(l); setHafenFehler(null);
    } catch (f) { setHafenFehler(f instanceof Error ? f.message : 'Gerade ist kein Netz da.'); } finally { holt.current = false; }
  }, [melden, ton, welt]);
  useEffect(() => {
    if (laedt) return;
    if (kontoJetzt()) void nachsehen();
    const i = window.setInterval(() => { if (document.visibilityState === 'visible' && kontoJetzt() && !filmRef.current) void nachsehen(); }, 50000);
    return () => window.clearInterval(i);
  }, [laedt, nachsehen]);
  const heim = useCallback(() => {
    const g = besuch.current;
    if (!g) return;
    besuch.current = null; blick.current = g.zurueck; schwung.current = { x: 0, z: 0 }; fahrt.current = null;
    szene.current?.wechseln(); neu();
  }, [neu]);
  const [laeuft, setLaeuft] = useState(false);
  const versuch = async (tu: () => Promise<unknown>): Promise<boolean> => { try { await tu(); return true; } catch (f) { melden(f instanceof Error ? f.message : 'Das hat nicht geklappt.'); ton('schlecht'); return false; } };
  const hinfahren = (n: { name: string }) => versuch(async () => {
    const g = auspacken(await hafenBesuch(n.name));
    if (!g) throw new Error('Diese Insel lässt sich gerade nicht besuchen.');
    const ga = ableiten(g, leeresAbgeleitet());
    const k = mitte(g.bauten.find((b) => b.art === 'kontor')!);
    besuch.current = { name: n.name, w: g, a: ga, zurueck: besuch.current?.zurueck ?? { ...blick.current } };
    werkzeug.current = null; setOffen(null); szene.current?.hervorheben(new Set()); szene.current?.wechseln();
    blick.current = { x: k.x * FELD, z: (k.y - 5) * FELD, weit: 82 }; schwung.current = { x: 0, z: 0 }; fahrt.current = null;
    setNachbar(n.name); ton('stufe', 4); neu();
  });
  const weltTun: WeltTun = {
    neu: () => { ton('klick'); void nachsehen(); },
    besuchen: (n) => { void hinfahren(n); },
    angreifen: (n) => { void hinfahren(n).then((gut) => { if (gut && besuch.current) { setOffen('angriff'); ortZeigen(inselnVon(besuch.current.w)[0] ?? 0); } }); },
    abziehen: (q) => { void versuch(() => hafenAbzug(q.name, q.insel)).then((gut) => { if (!gut) return; welt.w.tribut = welt.w.tribut.filter((r) => r !== q); melden(`Eure Leute kommen heim. ${q.name} freut sich!`, true); ton('gut'); sichern(); void nachsehen(); }); },
    schicken: async (n, ware, menge, will, willMenge) => {
      // Zuerst aus dem Lager, und nur wenn der Server Nein sagt, wieder hinein.
      if (!verladen(welt.w, ware, menge)) { melden('So viel ist nicht mehr im Lager'); return false; }
      const gut = await versuch(() => hafenSchicken(n.name, ware, menge, will ?? null, willMenge ?? null));
      if (!gut) { ausladen(welt.w, ware, menge); return false; }
      melden(will ? `Dein Angebot segelt zu ${n.name}` : `Das Geschenk segelt zu ${n.name}`, true); ton('gut', 4); haptik('gut');
      sichern(); void halter.current?.jetzt(); void nachsehen();
      return true;
    },
    antworten: (q, ja) => { void (async () => {
      const annehmen = ja && !!hafen?.angebote.some((r) => r.id === q.id);
      if (annehmen && !verladen(welt.w, q.will, q.willMenge)) { melden(`Zu wenig ${WARE[q.will].name}`); return; }
      if (!(await versuch(() => hafenAntworten(q.id, ja)))) { if (annehmen) ausladen(welt.w, q.will, q.willMenge); } else sichern();
      await nachsehen();
    })(); },
    bund: (n, ja) => { void (async () => { let r: unknown = null; if (await versuch(async () => { r = await hafenBund(n.name, ja); })) { if (r === 'bund') { melden(`${n.name} und du seid jetzt verbündet!`, true); ton('stufe', 3); haptik('jubel'); } else ton('klick'); } await nachsehen(); })(); },
  };
  /** Zum kleinen Wunder fahren und hinschauen. */
  const hinschauen = () => {
    const q = welt.w.staunen;
    const satz = staunen(welt.w);
    if (!q || !satz) return;
    setOffen(null);
    const m = q.art === 'wal' ? walOrt(a) : mitte(welt.w.bauten.find((b) => b.art === 'markt') ?? welt.w.bauten[0]!);
    fahrt.current = { x: m.x * FELD, z: m.y * FELD, weit: q.art === 'regenbogen' ? 120 : q.art === 'wal' ? 62 : 54 };
    melden(satz, true); ton('stufe', 6); haptik('gut'); neu();
  };
  const feiern = (id: string) => {
    const n = festFeiern(welt.w, id);
    if (n) { melden(n.grund); ton('schlecht'); return; }
    setOffen(null);
    const m = festPlatz(welt.w, a);
    if (m) { fahrt.current = { x: m.x * FELD, z: m.y * FELD, weit: 46 }; szene.current?.feuerwerk(m); }
    melden(`${FEST.get(id)!.name}! ${FEST.get(id)!.sagt}`, true); ton('stufe', 5); haptik('jubel'); sichern(); neu();
  };

  // --- Streit: angreifen, ausrauben, besetzen, befreien ---
  const ortZeigen = (insel: number, land?: number) => {
    const gast = besuch.current;
    const m = land !== undefined ? { x: (land % N) + 0.5, y: Math.floor(land / N) } : (gast ? stadtFeld(gast.w, gast.a, insel) : stadtFeld(welt.w, a, insel, false))?.f.mast ?? INSELN[insel]!;
    fahrt.current = { x: m.x * FELD, z: (m.y + (window.innerHeight > window.innerWidth ? 5 : 3)) * FELD, weit: land !== undefined ? 62 : 74 };
  };
  const angreifen = async (insel: number, strand: number, t: Trupp) => {
    const gast = besuch.current;
    if (!gast || laeuft) return;
    setLaeuft(true);
    let id = '';
    // Erst fragt man den Server, dann wird bezahlt: Sagt er Nein, ist nichts verloren.
    const gut = await versuch(async () => { id = await hafenAngriff(gast.name, insel); });
    setLaeuft(false);
    if (!gut || besuch.current !== gast) return;
    const g = ueberfallBeginnen(welt.w, gast.w, gast.a, gast.name, insel, strand, t);
    if ('grund' in g) { melden(g.grund); ton('schlecht'); return; }
    sichern(); ton('stufe', 2); haptik('jubel'); ablegen(g, id);
  };
  const befreien = (insel: number, strand: number, t: Trupp) => {
    const g = befreiungBeginnen(welt.w, a, insel, strand, t);
    if ('grund' in g) { melden(g.grund); ton('schlecht'); return; }
    ton('stufe', 2); haptik('jubel'); ablegen(g);
  };
  const entscheiden = async (art: 'geraubt' | 'besetzt') => {
    const [q, gast] = [zug.current, besuch.current];
    if (!q?.sieg || !q.ueberfall || !gast || laeuft) return;
    setLaeuft(true);
    const { ertrag } = q.sieg;
    const gut = await versuch(() => hafenAusgang(q.ueberfall!, art === 'geraubt' ? { art, kennt: bekannteWaren(welt.w.epoche), geld: gibtGeld(welt.w.epoche) } : { art, wache: Math.max(4, Math.min(16, trocken(q.g) + 2)), gold: ertrag.gold, waren: ertrag.waren }));
    setLaeuft(false);
    if (!gut) return;
    if (art === 'besetzt') melden(`${q.g.insel === 0 ? `Die Stadt von ${gast.name}` : `Die ${INSELN[q.g.insel]!.name}`} arbeitet jetzt für euch!`, true);
    ton('stufe', 4); haptik('jubel'); zugEnde(false);
    for (let i = 0; i < 6 && holt.current; i++) await new Promise((r) => setTimeout(r, 500));
    void nachsehen();
  };

  const w = welt.w;
  const gast = besuch.current;
  const besetzt = w.besetzt.filter((q) => !q.frei);
  const kampf = zug.current;
  const naechste = naechsteInsel(w);
  const rufe = (hafen?.angebote.length ?? 0) + (hafen?.nachbarn.filter((q) => q.bund === 'fragt' || q.friede === 'er' || q.not).length ?? 0);
  const z = werkzeug.current;
  const hier = insel();
  const plus = Math.round(w.einnahmen - w.ausgaben);
  const auf = aufgabe(w);
  const [ist, soll] = auf?.stand(w, a) ?? [1, 1];
  const ziehtUm = z && z !== 'abriss' && z.zieht ? a.finde.get(z.zieht) : undefined;
  const nein = z && z !== 'abriss' && z.art !== 'weg' ? (ziehtUm ? darfVersetzen(w, a, ziehtUm, z.x, z.y) : darfBauen(w, a, z.art, z.x, z.y)) : null;
  const weglang = z && z !== 'abriss' && z.art !== 'weg' && !nein ? wegDazu(z.art, z.x, z.y)?.length ?? 0 : 0;
  const bitte = bitteText(w);
  const gut = z && z !== 'abriss' && BAU[z.art].gebiet ? gueteFuer(a, z.art, z.x, z.y, ziehtUm?.id) : null;
  const b = gewaehlt.current ? a.finde.get(gewaehlt.current) : undefined;
  const fertigeHaeuser = w.bauten.filter((q) => bereit(w, a, q));
  const alleAusbauen = (stufe: number) => { let n = 0; let grund = ''; for (const q of fertigeHaeuser) if (q.stufe === stufe) { const r = ausbauen(w, a, q); if (r) { grund = r.grund; break; } n++; } if (n) { ton('stufe'); haptik('jubel'); sichern(); } melden(n ? `${n} ${n === 1 ? 'Haus' : 'Häuser'} ausgebaut${grund ? `. ${grund}` : ''}` : grund); neu(); };
  const modern = (alle: boolean) => {
    const eins = a.finde.get(gewaehlt.current ?? -1);
    if (!eins) return;
    const l = alle ? [eins, ...w.bauten.filter((q) => q !== eins && veraltet(w, q) && (q.art === 'haus') === (eins.art === 'haus'))] : [eins];
    let [n, grund] = [0, ''];
    for (const q of l) { const r = aufruesten(w, a, q); if (r) { grund = r.grund; break; } n++; }
    if (n) { ton('stufe', 2); haptik('jubel'); sichern(); }
    if (!n || alle) melden(n ? `${n} Gebäude aufgerüstet${grund ? `. ${grund}` : ''}` : grund);
    szene.current?.hervorheben(new Set());
    neu();
  };
  const leiste: [Offen, string, Knopfbild][] = [['bauen', 'Bauen', 'hammer'], ['lager', 'Lager', 'lager'], ['handel', gibtGeld(w.epoche) ? 'Handel' : 'Tauschen', 'handel'], ['schiffe', 'Schiffe', 'schiff'], ['aufgabe', 'Aufgabe', 'liste']];
  const GLAS = 'rounded-2xl border border-white/20 bg-[#12283a]/80 text-white shadow-lg';

  return (
    <Zeitgeld.Provider value={GELD[w.epoche]!.bild}>
    <div ref={buehne} onPointerUpCapture={musikAn} className="relative min-h-0 flex-1 overflow-hidden select-none" style={{ background: '#6fa9b8' }}>
      <canvas ref={leinwand} className="absolute inset-0 size-full" aria-label="Goldhafen von oben" role="img" />
      <div className="absolute inset-0 touch-none" onPointerDown={runter} onPointerMove={ziehen} onPointerUp={(e) => hoch(e)} onPointerCancel={(e) => hoch(e, true)} onWheel={rad} />

      {gast && !kampf && <>
        <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 px-2 pt-[max(.5rem,env(safe-area-inset-top))]">
          <button type="button" onClick={heim} className={`${GLAS} h-12 shrink-0 touch-none px-3 text-sm font-extrabold`}>← Nach Hause</button>
          <div className={`${GLAS} flex h-12 min-w-0 flex-1 items-center justify-center gap-2 px-2 text-sm font-extrabold`}><Insel gross={24} /><span className="truncate">{gast.name}</span><span className="flex shrink-0 items-center gap-1"><Bild art="leute" gross={17} />{einwohner(gast.w)}</span><span className="shrink-0">{EPOCHEN[gast.w.ansicht]!.jahr}</span><Gesicht stufe={launeStufe(gast.w.moral)} gross={24} /></div>
        </div>
        {!offen && <div className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]"><button type="button" onClick={() => { setNachbar(gast.name); setOffen('welt'); }} className={`${KNOPF} flex h-14 w-full max-w-md items-center justify-center gap-2 bg-[#e2ad3b] text-base text-[#3b2a1a] shadow-lg`}>{hafen?.nachbarn.find((q) => q.name === gast.name)?.bund === 'streit' ? <><Bild art="schiff" gross={22} />Was machst du mit {gast.name}?</> : <><Bild art="handel" gross={22} />{gast.name} etwas schicken</>}</button></div>}
        {offen === 'angriff' && <Angriffstafel w={w} name={gast.name} z={gast.w} za={gast.a} laeuft={laeuft} onZeigen={ortZeigen} onLos={(i, st, t) => void angreifen(i, st, t)} onZu={() => setOffen(null)} />}
      </>}
      {kampf && (kampf.ende < 1.8 ? <Gefechtsleiste g={kampf.g} wer={kampf.befehl.wer} zielt={kampf.zielt} onWer={(s: Sorte | 'alle') => { kampf.befehl.wer = s; kampf.zielt = false; ton('klick'); neu(); }} onBombe={() => { kampf.zielt = !kampf.zielt; ton('klick', 3); neu(); }} onHeim={() => { aufgeben(kampf.g); neu(); }} /> : kampf.g.gegen ? (kampf.sieg ? <Siegtafel w={w} g={kampf.g} sieg={kampf.sieg} laeuft={laeuft} onWahl={(k) => void entscheiden(k)} onHeim={() => zugEnde(false)} /> : <Fehdeergebnis g={kampf.g} onNochmal={() => zugEnde(true)} onZu={() => zugEnde(false)} />) : <Ergebnistafel w={w} g={kampf.g} beute={kampf.beute} onNochmal={() => zugEnde(true)} onZu={() => zugEnde(false)} />)}
      {/* Oben: Gold, Leute, Waren */}
      {!gast && !kampf && <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1.5 px-2 pt-[max(.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onZurueck} className={`${GLAS} pointer-events-auto h-11 touch-none shrink-0 px-3 text-sm font-bold`} aria-label="Zurück">←<span className="max-[380px]:hidden"> Zurück</span></button>
          <div className={`${GLAS} flex h-11 min-w-0 flex-1 items-center justify-center gap-2.5 px-1.5 font-black tabular-nums`}>
            {!gibtGeld(w.epoche) ? <span className="flex items-center gap-1" aria-label={`${Math.floor(w.haende.da)} Hände, gebraucht werden ${w.haende.will}`} style={{ color: w.haende.da < w.haende.will * 0.98 ? '#ff9d86' : undefined }}><Bild art="hand" gross={22} />{Math.floor(w.haende.da)}<span className="text-xs opacity-80">/{w.haende.will}</span></span> : <span className="flex items-center gap-1"><Bild art="gold" gross={21} />{w.gold < 1e5 ? Math.floor(w.gold) : `${Math.floor(w.gold / 1000)} T`}<span className="text-xs" style={{ color: plus < 0 ? '#ff9d86' : '#a9e6a2' }}>{plus >= 0 ? `+${plus}` : `−${-plus}`}</span></span>}
            <button type="button" onClick={() => setOffen('laune')} aria-label={`${einwohner(w)} Leute, Laune: ${LAUNEN[launeStufe(w.moral)]}`} className="pointer-events-auto flex h-11 touch-none items-center gap-1"><Gesicht stufe={launeStufe(w.moral)} gross={25} />{einwohner(w)}</button>
          </div>
          <button type="button" aria-label={`Tempo ${tempo.current}-fach`} onClick={() => { tempo.current = tempo.current === 1 ? 3 : 1; neu(); }} className={`${GLAS} pointer-events-auto h-11 w-11 shrink-0 touch-none text-sm font-black`} style={tempo.current > 1 ? { background: '#e2ad3b', color: '#3b2a1a' } : undefined}>{tempo.current}×</button>
          <button type="button" aria-label="Menü" onClick={() => setOffen('menue')} className={`${GLAS} pointer-events-auto grid size-11 shrink-0 touch-none place-items-center`}><Bild art="zahnrad" gross={21} /></button>
        </div>
        <div className={`${GLAS} flex items-center justify-around gap-1 px-1.5 py-1 text-sm font-bold tabular-nums`}>
          {obenWaren(w, hier).slice(0, w.strom.will ? 6 : 7).map((k, i) => <span key={k} className={`flex items-center gap-0.5 ${i > 5 ? 'max-[400px]:hidden' : i > 4 ? 'max-[340px]:hidden' : ''}`} aria-label={WARE[k].name}><WarenBild ware={k} gross={19} />{Math.floor(w.lager[hier]![k])}</span>)}
          {(w.strom.will > 0 || w.strom.da > 0) && <span className="flex items-center gap-0.5" aria-label={`Strom: ${Math.round(w.strom.da)} von ${w.strom.will}`} style={{ color: saft(w) < 0.95 ? '#ff9d86' : '#ffe08a' }}><Bild art="strom" gross={16} />{Math.round(w.strom.da)}/{w.strom.will}</span>}
        </div>
        <div className="flex items-start gap-1.5">
          {!z && <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:max-w-sm">{(auf || epocheHindernis(w)) && (
            <button type="button" onClick={() => setOffen(auf ? 'aufgabe' : 'zeit')} className={`${GLAS} pointer-events-auto flex w-full min-w-0 touch-none items-center gap-2 p-1.5 text-left`}>
              <Jule gross={36} e={w.epoche} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold">{auf?.titel ?? (w.epoche < 4 ? `Spare fürs Kapitel ${kapitelNr(w, w.epoche + 1)}` : 'Alles geschafft')}</span><span className="mt-0.5 flex items-center gap-2"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-[#ffd35c]" style={{ width: `${(ist / soll) * 100}%` }} /></span><span className="text-[11px] font-bold tabular-nums">{ist}/{soll}</span></span></span>
            </button>
          )}
            {besetzt.length > 0 && <button type="button" onClick={() => { setOffen('befreien'); ortZeigen(besetzt[0]!.insel); }} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2.5 text-sm font-extrabold`} style={{ background: 'rgba(168,52,31,.95)' }}><Bild art="achtung" gross={18} /><span className="truncate">{besetzt[0]!.insel === 0 ? 'Besetzt' : INSELN[besetzt[0]!.insel]!.name}: Befreien!</span></button>}
            {neues.length > 0 && <button type="button" onClick={() => setOffen('neues')} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2.5 text-sm font-extrabold`} style={{ background: neuigkeitText(neues[0]!, '').schlimm ? 'rgba(168,52,31,.95)' : 'rgba(47,125,91,.94)' }}><Bild art="achtung" gross={18} /><span className="truncate">{neuigkeitText(neues[0]!, '').titel}</span></button>}
            {w.not && <button type="button" onClick={() => setOffen('not')} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2.5 text-sm font-extrabold`} style={{ background: w.not.kommt > 0 ? 'rgba(181,122,22,.95)' : 'rgba(168,52,31,.95)' }}><Bild art={w.not.art === 'feuer' ? 'feuer' : w.not.art === 'sturm' ? 'tropfen' : 'achtung'} gross={18} /><span className="truncate">{notText(w.not.art, w.epoche).name}{w.not.kommt > 0 ? ` in ${Math.ceil(w.not.kommt)} s` : w.not.art === 'raub' && w.raub ? `: noch ${w.raub.leute.filter((r) => !r.weg_ && r.mut > 0).length}` : ` ${Math.ceil(w.not.rest)} s`}</span></button>}
            {neueSeite && !w.not && <button type="button" onClick={() => { setSeite(neueSeite); setNeueSeite(null); setOffen('buch'); }} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2 text-xs font-extrabold`} style={{ background: 'rgba(47,111,93,.94)' }}><Bild art="buch" gross={18} /><span className="truncate">{SEITEN.find((q) => q.id === neueSeite)?.titel}</span></button>}
            {w.fest && <button type="button" onClick={() => setOffen('laune')} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2.5 text-sm font-extrabold`} style={{ background: 'rgba(47,125,91,.94)' }}><Gesicht stufe={4} gross={18} /><span className="truncate">{FEST.get(w.fest.id)?.name} {Math.ceil(w.fest.rest)} s</span></button>}
            {w.staunen && !w.staunen.gesehen && <button type="button" onClick={hinschauen} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2.5 text-sm font-extrabold`} style={{ background: 'rgba(62,84,158,.95)' }}><Gesicht stufe={4} gross={18} /><span className="truncate">{STAUNEN[w.staunen.art].ruf}</span></button>}
            {bitte && w.bitte && <button type="button" onClick={() => setOffen('bitte')} className={`${GLAS} pointer-events-auto flex max-w-full touch-none items-center gap-1.5 px-2.5 py-2 text-xs font-extrabold`} style={{ background: 'rgba(168,71,44,.92)' }}><Bild art="herz" gross={15} /><span className="truncate">{bitte.wer}</span><WarenBild ware={w.bitte.ware} gross={18} />{w.bitte.menge}</button>}
          </div>}
          {!z && <div className="ml-auto flex flex-col gap-1"><button type="button" onClick={() => setOffen('zeit')} aria-label={`Zeitalter, gerade ${EPOCHEN[w.ansicht]!.jahr}`} className={`${GLAS} pointer-events-auto flex h-11 touch-none items-center gap-1 px-2.5 text-sm font-extrabold`}><Bild art="zeit" gross={18} />{EPOCHEN[w.ansicht]!.jahr}</button><button type="button" onClick={() => { setNachbar(null); setOffen('welt'); void nachsehen(); }} aria-label={`Inselwelt, Freunde${rufe ? `: ${rufe} Nachrichten` : ''}`} className={`${GLAS} pointer-events-auto relative flex h-11 touch-none items-center justify-center gap-1 px-2.5 text-sm font-extrabold`}><Insel gross={22} />Welt{rufe > 0 && <span className="absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-full bg-[#c9402e] text-xs font-black">{rufe}</span>}</button><button type="button" onClick={() => { setKraehe(undefined); setOffen('kraehe'); }} aria-label="Käpt’n Krähes Inseln" className={`${GLAS} pointer-events-auto flex h-11 touch-none items-center justify-center gap-1 px-1.5 text-sm font-extrabold`} style={naechste !== undefined && !inselHindernis(w, naechste) ? { background: 'rgba(106,74,143,.95)' } : undefined}><Kraehenbild gross={26} />Krähe</button>{(w.epoche > 0 || w.lager[1] || w.lager[2]) && INSELN.slice(0, 3).map((q, i) => <button key={q.name} type="button" onClick={() => hin(i)} className={`${GLAS} pointer-events-auto touch-none px-2.5 py-2 text-xs font-extrabold`} style={{ opacity: w.lager[i] ? 1 : 0.75 }}>{q.kurz}</button>)}</div>}
        </div>
      </div>}

      {/* Meldungen */}
      <div aria-live="polite" className={`pointer-events-none absolute inset-x-0 flex justify-center px-4 ${kampf ? 'top-[calc(4.250rem+env(safe-area-inset-top))]' : 'top-[34%]'}`}>
        {meldung && <p key={meldung.nr} className="rein-von-unten flex max-w-md items-center gap-2 rounded-2xl border-2 border-[#e2ad3b] bg-[#fbf3df] px-3 py-2 text-[15px] leading-snug font-extrabold text-[#3b2a1a] shadow-xl">{meldung.jule && <Jule gross={40} e={w.epoche} />}{meldung.text}</p>}
      </div>

      {/* Unten: Leiste oder die Knöpfe des Werkzeugs */}
      {!offen && !laedt && !gast && !kampf && (z ? (
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
          <div className={`${GLAS} flex max-w-full items-center gap-2 px-3 py-2 text-sm font-bold`}>
            {z === 'abriss' ? 'Tippe auf eine Straße oder ein Gebäude' : z.art === 'weg' ? <><Bild art="weg" gross={20} />Zieh mit dem Finger. Karte schieben: zwei Finger</>
              : <span>{nein ? <span className="text-[#ffb3a0]">{nein.grund}</span> : <>{nameVon(z.art, ziehtUm?.zeit ?? w.epoche)} · zieh es an seinen Platz</>}{gut !== null && <span className="ml-2 rounded-lg px-1.5 py-0.5 font-black" style={{ background: gut > 0.75 ? '#2f7d5b' : gut > 0.4 ? '#b57a16' : '#a8341f' }}>{BAU[z.art].gebiet!.wort} {Math.round(gut * 100)} %</span>}</span>}
          </div>
          {z !== 'abriss' && !BAU[z.art].ohneWeg && <button type="button" aria-pressed={mitWeg} onClick={() => { setMitWeg(!mitWeg); ton('klick'); }} className={`${GLAS} flex h-11 touch-none items-center gap-1.5 px-3 text-xs font-extrabold`} style={mitWeg ? { background: 'rgba(47,125,91,.92)' } : undefined}><Bild art={mitWeg ? 'haken' : 'weg'} gross={16} />{mitWeg ? (weglang ? `Straße kommt dazu: ${weglang} ${weglang === 1 ? 'Feld' : 'Felder'}` : nein ? 'Straße kommt dazu' : 'Liegt schon an der Straße') : 'Straße dazu bauen'}</button>}
          <div className="flex w-full max-w-md gap-2">
            <button type="button" onClick={() => { werkzeug.current = null; strasse.current = null; neu(); }} className={`${KNOPF} flex h-14 flex-1 items-center justify-center gap-2 bg-[#fbf3df] text-base text-[#3b2a1a] shadow-lg`}>{z === 'abriss' || z.art === 'weg' ? <><Bild art="haken" gross={20} />Fertig</> : <><Bild art="kreuz" gross={18} />Weg</>}</button>
            {z !== 'abriss' && z.art === 'weg' && <button type="button" onClick={() => { werkzeug.current = 'abriss'; neu(); }} className={`${KNOPF} flex h-14 flex-1 items-center justify-center gap-2 bg-[#12283a] text-base text-white shadow-lg`}><Bild art="abriss" gross={20} />Entfernen</button>}
            {z !== 'abriss' && z.art !== 'weg' && <button type="button" onClick={bestaetigen} className={`${KNOPF} flex h-14 flex-[1.700] items-center justify-center gap-2 text-base shadow-lg`} style={{ background: nein ? '#9aa5a8' : '#e2ad3b', color: '#3b2a1a' }}><Bild art="haken" gross={22} />{ziehtUm ? 'Hierhin' : <>Bauen <Preis w={w} insel={z.art === 'kontor' ? 0 : inselAn(z.x, z.y) >= 0 ? inselAn(z.x, z.y) : 0} gold={BAU[z.art].gold + weglang * BAU.weg.gold} braucht={BAU[z.art].braucht} klein /></>}</button>}
          </div>
        </div>
      ) : (
        <nav aria-label="Goldhafen" className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
          {!epocheHindernis(w) && <button type="button" onClick={() => setOffen('zeit')} className={`${KNOPF} flex items-center gap-1.5 border-2 border-white bg-[#e2ad3b] px-4 py-2.5 text-sm text-[#3b2a1a] shadow-lg`}><Bild art="zeit" gross={19} />Kapitel {kapitelNr(w, w.epoche + 1)} beginnen: {naechsteEpoche(w)!.jahr}</button>}
          {fertigeHaeuser.length > 0 && w.meiste[0]! >= 24 && <button type="button" onClick={() => zeigeBau(fertigeHaeuser[0]!)} className={`${KNOPF} flex items-center gap-1.5 bg-[#ffd35c] px-4 py-2 text-sm text-[#3b2a1a] shadow-lg`}><Bild art="hoch" gross={18} />{fertigeHaeuser.length} {fertigeHaeuser.length === 1 ? 'Haus will' : 'Häuser wollen'} höher</button>}
          <div className="grid w-full max-w-lg grid-cols-5 gap-1.5">
            {leiste.map(([k, name, bild]) => <button key={name} type="button" onClick={() => setOffen(k)} className={`${KNOPF} flex h-16 flex-col items-center justify-center gap-0.5 text-xs shadow-lg`} style={k === 'bauen' ? { background: '#e2ad3b', color: '#3b2a1a' } : { background: '#12283a', color: '#fff' }}><Bild art={bild} gross={25} />{name}</button>)}
          </div>
        </nav>
      ))}

      {offen === 'bauen' && <BauTafel w={w} insel={hier} bilder={bilder} zeig={zeig} onWahl={waehlen} onZu={() => setOffen(null)} />}
      {offen === 'lager' && <LagerTafel w={w} a={a} insel={w.lager[lager] ? lager : 0} onInsel={setLager} onZu={() => setOffen(null)} />}
      {offen === 'handel' && <HandelTafel w={w} onRegel={(k, r) => { if (r) w.regeln[k] = r; else delete w.regeln[k]; ton('klick'); neu(); }} onTausch={(t) => { ton(t.length > w.tausch.length ? 'gut' : 'klick'); w.tausch = t; sichern(); neu(); }} onZu={() => setOffen(null)} />}
      {offen === 'schiffe' && <SchiffTafel w={w} onKaufen={() => { const n = schiffKaufen(w); if (n) melden(n.grund); else { ton('stufe'); sichern(); } neu(); }} onLinie={(s, q) => { linieSetzen(w, s, q); ton('klick'); neu(); }} onZu={() => setOffen(null)} />}
      {offen === 'aufgabe' && <AufgabenTafel w={w} a={a} onZu={() => setOffen(null)} onZeigen={zeigen} onRat={raten} />}
      {offen === 'bitte' && <BitteTafel w={w} onZu={() => setOffen(null)} onNein={() => { bitteAblehnen(w); setOffen(null); }} onGeben={() => { const t = bitteText(w); const g = gibtGeld(w.epoche) ? `${w.bitte?.gold} ${geldName(w)}` : `${bittePerlen(w)} Bernstein`; if (bitteErfuellen(w)) { melden(`${t?.dank} +${g}`, true); ton('stufe', 1); haptik('jubel'); sichern(); } setOffen(null); }} />}
      {offen === 'befreien' && !kampf && <Befreiungstafel w={w} a={a} onZeigen={ortZeigen} onLos={befreien} onZu={() => setOffen(null)} />}
      {offen === 'neues' && !kampf && <Neuestafel w={w} neues={neues} onZu={() => { setNeues([]); setOffen(null); }} onBefreien={() => { setNeues([]); setOffen('befreien'); }} onTurm={() => { setNeues([]); gleichBauen('wachturm'); }} onWelt={(n) => { setNeues([]); setNachbar(n); setOffen('welt'); }} />}
      {offen === 'buch' && <BuchTafel key={seite ?? 'alle'} w={w} seite={seite} onSeite={setSeite} onZu={() => setOffen(null)} onAntwort={(id, t) => { const erst = !w.gewusst.includes(id); const gut = antworten(w, id, t); if (gut && erst) { ton('stufe', 3); haptik('jubel'); melden(w.gewusst.length === seitenVon(w).length ? 'Du weißt alles, was in meinem Buch steht!' : gibtGeld(w.epoche) ? `Richtig! +40 ${geldName(w)}` : 'Richtig! +1 Bernstein', true); sichern(); } else if (!gut) { ton('klick', -5); haptik('fehler'); } neu(); return gut; }} />}
      {offen === 'not' && w.not && <NotTafel w={w} onZu={() => setOffen(null)} onHin={zurNot} onTurm={() => gleichBauen('wachturm')} onHelfen={() => { const n = notHelfen(w); if (n) { melden(n.grund); ton('schlecht'); } else { ton('stufe'); haptik('jubel'); if (NOT[w.not!.art].hilfe?.bringt) melden('Ein Schiff voller Korn ist da', true); sichern(); setOffen(null); } neu(); }} />}
      {offen === 'stufe' && <StufeTafel w={w} onZu={w.zeit < 1 ? undefined : () => setOffen(null)} onWahl={(s) => { const neueStadt = w.zeit < 1; schwereSetzen(w, s); ton('gut'); sichern(); if (neueStadt) reisen(w.epoche); setOffen(neueStadt ? 'aufgabe' : null); if (!neueStadt) melden(`Ab jetzt: ${STUFE[s].name}`); }} />}
      {offen === 'info' && b && <BauInfo key={b.id} w={w} a={a} b={b} bild={bilder[b.art]} onZu={() => setOffen(null)} tun={{
        ausbauen: () => { const n = ausbauen(w, a, b); if (n) { melden(n.grund); ton('schlecht'); } else { ton('stufe'); haptik('gut'); sichern(); } neu(); },
        alle: () => alleAusbauen(b.stufe),
        pause: () => { b.pause = !b.pause; neu(); },
        flicken: () => { const n = flicken(w, b); if (n) { melden(n.grund); ton('schlecht'); } else { ton('gut'); haptik('gut'); sichern(); } neu(); },
        abriss: () => { abreissen(w, a, b.x, b.y); ton('klick', -5); setOffen(null); sichern(); },
        liefern: () => { const vor = b.stufe; const n = turmLiefern(w, a, b); if (n) { melden(n.grund); ton('schlecht'); } else { ton(b.stufe > vor ? 'stufe' : 'gut'); if (b.stufe > vor && !wunderFertig(b)) melden('Es wächst! Der nächste Bauabschnitt beginnt.'); sichern(); } neu(); },
        aufruesten: modern,
        versetzen: () => { werkzeug.current = { art: b.art, x: b.x, y: b.y, zieht: b.id }; setOffen(null); ton('klick'); },
        strasse: () => { const l = strassenVorschlag(w, a, b.art, b.x, b.y); const n = l ? wegeBauen(w, a, l) : 0; if (n) { ton('gut'); haptik('gut'); sichern(); } else { melden('Von hier gibt es keinen freien Weg'); ton('schlecht'); } neu(); },
        bauen: gleichBauen,
        oeffnen: (t) => setOffen(t),
      }} />}
      {offen === 'laune' && <LauneTafel w={w} a={a} onFest={feiern} onZu={() => setOffen(null)} />}
      {offen === 'welt' && <InselweltTafel key={nachbar ?? 'alle'} w={w} lage={hafen} fehler={hafenFehler} jetzt={Date.now()} wahl={nachbar} tun={weltTun} onZu={() => setOffen(null)} />}
      {offen === 'kraehe' && !kampf && <Eroberungstafel key={kraehe ?? 'alle'} w={w} start={kraehe} onZeigen={inselZeigen} onLos={losfahren} onZu={() => setOffen(null)} />}
      {offen === 'zeit' && <ZeitTafel w={w} bilder={zeitbilder} onStart={springen} onAnsicht={reisen} onZu={() => setOffen(null)} />}
      {offen === 'menue' && (
        <Tafel titel="Goldhafen" onZu={() => setOffen(null)}>
          <div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={geraet.musik} disabled={!einstellungen.sound} onClick={() => setGeraet({ ...geraet, musik: !geraet.musik })} className={`${KNOPF} p-3 text-base`} style={geraet.musik && einstellungen.sound ? { background: '#2f7d5b', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{einstellungen.sound ? (geraet.musik ? 'Musik ist an' : 'Musik ist aus') : 'Ton ist aus'}</button><button type="button" onClick={() => { setOffen(null); setFilm(true); }} className={`${KNOPF} bg-[#24405e] p-3 text-base text-white`}>Vorspann ansehen</button>
            <button type="button" aria-pressed={geraet.belebt} onClick={() => { setGeraet({ ...geraet, belebt: !geraet.belebt }); szene.current?.beleben(!geraet.belebt); ton('klick'); }} className={`${KNOPF} col-span-2 p-3 text-base`} style={geraet.belebt ? { background: '#2f7d5b', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{geraet.belebt ? 'Alles bewegt sich' : 'Alles steht still'}</button></div>
          <button type="button" onClick={() => { setSeite(null); setNeueSeite(null); setOffen('buch'); }} className={`${KNOPF} mt-2 flex w-full items-center justify-center gap-2 bg-[#2f6f5d] p-3 text-base text-white`}><Bild art="buch" gross={22} />Jules Buch <span className="text-sm tabular-nums">{w.buch.length}/{seitenVon(w).length}</span></button>
          <button type="button" onClick={() => setOffen('stufe')} className={`${KNOPF} mt-2 w-full bg-[#3b2a1a]/10 p-3 text-base`}>Schwierigkeit: {STUFE[w.schwere].name}</button>
          <button type="button" onClick={() => { if (!nochmal) { setNochmal(true); return; } halter.current?.neuanfang(); welt.w = neueWelt(Date.now(), [w.stadt, ...w.ersetzt].slice(0, 20), -2); welt.w.wer = w.wer; szene.current?.hervorheben(new Set()); ableiten(welt.w, a); sichern(); void halter.current?.jetzt(); hin(0); setOffen('stufe'); }} className={`${KNOPF} mt-2 w-full p-3 text-base`} style={nochmal ? { background: '#c9402e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{nochmal ? 'Ja, die Stadt aufgeben und neu anfangen' : 'Neue Stadt anfangen'}</button>
          {alte.length > 0 && <section className="mt-3 rounded-2xl bg-white/55 p-3"><h3 className="text-base font-black">Deine anderen Städte</h3><p className="text-sm font-semibold">Hol eine zurück, dann wartet dafür die jetzige hier.</p>
            <ul className="mt-2 flex flex-col gap-1.5">{alte.map((g) => { const e = zeitAus(g); const sicher = tauscht === g.stadt; return <li key={g.stadt}><button type="button" onClick={() => { if (!sicher) { setTauscht(g.stadt); return; } setTauscht(null); setOffen(null); void halter.current?.zurueckholen(g).then(() => { hin(0); melden('Deine andere Stadt ist wieder da', true); }); }} className={`${KNOPF} flex w-full items-center gap-2 p-2.5 text-left text-[15px]`} style={sicher ? { background: '#2f7d5b', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}><Insel gross={24} /><span className="min-w-0 flex-1">{EPOCHEN[e].jahr}, {Math.round(g.bauten.reduce((s, q) => s + (q[0] === 'haus' ? Number(q[4]) || 0 : 0), 0))} Leute</span><span className="text-sm">{sicher ? 'Ja, tauschen' : 'Zurückholen'}</span></button></li>; })}</ul></section>}
          <ul className="mt-4 flex flex-col gap-1.5 text-sm font-semibold"><li>Ein Finger schiebt die Karte, zwei Finger zoomen.</li><li>Beim Bauen kommt die Straße von selbst dazu. Umziehen kostet nichts.</li><li>Tippe ein Haus an, dann siehst du, was den Leuten fehlt.</li><li>Rotes Ausrufezeichen: Hier fehlt eine Straße. Goldener Pfeil: Dieses Haus kannst du ausbauen. Blauer Pfeil: Dieses Gebäude kannst du in die neue Zeit holen.</li><li>Eine Kiste im Meer kannst du antippen und behalten.</li><li>Deine Stadt wird von selbst gespeichert, {lage === 'gesichert' ? 'auch in deinem Konto.' : lage === 'laeuft' ? 'gerade geht sie ins Konto.' : 'ins Konto kommt sie, sobald Netz da ist.'}</li></ul>
        </Tafel>
      )}

      {laedt && !fehler && !film && <div className="absolute inset-0 z-30 grid place-items-start justify-center bg-cover bg-center pt-[16%]" style={{ background: `url(/film/goldhafen-${window.innerHeight >= window.innerWidth ? 'hoch' : 'quer'}.jpg) center/cover, linear-gradient(180deg,#2c6f8a,#7fb9bd 60%,#e6d2a0)` }}><div className="text-center text-white [text-shadow:0_2px_14px_rgba(10,30,45,.7)]"><p className="text-5xl font-black drop-shadow-[0_3px_8px_rgba(0,0,0,.4)]">Goldhafen</p><p className="mt-2 text-lg font-bold">Die Segel werden gesetzt …</p></div></div>}
      {film && !fehler && <div className="absolute inset-0 z-30"><Vorspann datei="goldhafen" beschreibung="Vorspann: Ein Schiff erreicht eine Insel, und aus einem Fischerdorf wächst durch die Zeitalter eine Stadt" textBei={textBei} titel={<span style={{ fontSize: '.8em' }}>GOLD<span style={{ color: '#ffcf5c' }}>HAFEN</span></span>} farbe="#ffcf5c" baut="Die Segel werden gesetzt" los="Stadt gründen" fertig={!laedt} ton={einstellungen.sound} onEnde={(geschafft) => { setFilm(false); if (geschafft && !geraet.film) setGeraet({ ...geraet, film: true }); }} /></div>}
      {fehler && <div className="absolute inset-0 z-30 grid place-items-center bg-[#12283a] p-6 text-center text-white"><div><p className="text-lg font-bold">Die 3-D-Ansicht lässt sich hier nicht starten.</p><button type="button" onClick={onZurueck} className="spielknopf mt-4">← Zurück</button></div></div>}
      <span className="sr-only">{WAREN.length} Waren, {INSELN.length} Inseln</span>
    </div>
    </Zeitgeld.Provider>
  );
}
