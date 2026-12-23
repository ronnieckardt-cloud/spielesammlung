import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../core/sfx';
import type { Einstellungen } from '../core/types';
import { abenteuerLesen, abenteuerSchreiben, fortschrittLesen, fortschrittSchreiben } from '../shell/speicher';
import {
  KEINE_EINGABE,
  eingesammelt,
  naechsterNpc,
  spielerAmStart,
  takt,
  type Eingabe,
  type Spieler,
} from './logik';
import {
  NAMEN,
  ansprechen,
  marker,
  missionBereinigen,
  teilGefunden,
  teilSichtbar,
  type Dialog,
  type Missionsstand,
} from './mission';
import {
  autoAlsKasten,
  autoAmStart,
  autoHindernisse,
  autoTakt,
  aussteigen,
  aussteigenMoeglich,
  einsteigenMoeglich,
  type Auto,
} from './fahrzeug';
import {
  kurierBereinigen,
  kurierMarker,
  kurierTakt,
  kurierText,
  paulaAnsprechen,
  tourVon,
  type Kurier,
} from './kurier';
import { WOHNVIERTEL, FIGUR_RADIUS, hindernisse, viertel } from './welt';
import { kollisionLoesen } from './logik';
import { AUTO_KREIS, leuteKaesten, verkehrAmStart, verkehrTakt, wagenKaesten, type Hindernis } from './verkehr';
import { TORE_ZIEL, ballAmStart, ballTakt, emilSagt } from './ball';
import { LEUCHTTURM_AN, aufheben, geschichteBereinigen, liegtDa, obenAngekommen, plaudern, schritt, sprechen, struppiIstFreund, turmLeuchtet, zuEnde, type Folge, type Geschichte } from './geschichte';
import { begleiten, erwischt, hundAmStart, hundTakt, zurueckgescheucht, type Begleiter, type Hund } from './gegner';
import { geschichteMarker, wohin } from './wohin';
import { START_ZEIT, TAG_DAUER } from './tageszeit';
import { KARTE, stadtplan } from './karte';
import { LACK_AB, LACKFARBEN, Stadtkarte } from './Stadtkarte';
import { boing, drehorgel, hupe, motorAn, motorTempo, quak, rausch, regenKlang, wuff } from './klang';
import { BOJEN, INSEL_DINGE, REGATTA_LEER, anlegen, aufInsel, bootAmStart, bootEinstieg, bootTakt, inselRand, regattaTakt, type Boot, type Regatta } from './boot';
import { ausstieg, einstieg, ganzOben, platzWaehlen, sitz } from './rummel';
import { HUETE, HYDRANTEN, KUEKEN, angerempelt, entenBereinigen, entenTakt, federn, pfiffSagt, schwaermeAmStart, schwarmTakt, spurTakt, type Enten, type Spur } from './spass';
import { wetter } from './wetter';
import type { Bild, Modus, Szene } from './szene';

/**
 * Florianville — der spielbare Teil.
 *
 * Diese Datei kennt **keine** Spielregeln und **kein** three.js. Sie hält
 * die Schleife am Laufen, sammelt Eingaben ein und zeigt an. Gerechnet wird
 * in `logik.ts` und `mission.ts` (beide geprüft, ohne Browser), gezeichnet
 * in `szene.ts` (nachgeladen).
 *
 * **Der Spielzustand liegt in Refs, nicht im React-Zustand.** Sechzig Bilder
 * je Sekunde als `setState` hieße sechzigmal je Sekunde den Baum
 * durchrechnen, während three.js daneben zeichnet. React rendert hier nur,
 * wenn sich wirklich etwas an der Oberfläche ändert: Missionsphase, offener
 * Dialog, Ladezustand.
 */

const STICK_TOT = 0.16;
const STICK_RADIUS = 58;

/** Auf der Insel gilt die Stadtgrenze nicht, dort hält einen der Strand. */
const AM_MEER = { ...WOHNVIERTEL, grenze: 200 };

/** Was gespeichert wird. */
type Weltstand = { sterne: string[]; mission: Missionsstand; kurier: Kurier; geschichte: Geschichte; tore: number; lack: number; zeit: number; wetter: number; huete: string[]; hut: string | null; enten: Enten; regatta: number };

/** Nur für Bildschirmfotos — auf einem echten Gerät nie gesetzt. */
type Pruefhaken = { x?: number; z?: number; blick?: number; imAuto?: boolean; kurier?: Kurier; schritt?: number; zeit?: number; feier?: number; sterne?: number; karte?: boolean; wetter?: number; modus?: Modus; hut?: string; enten?: Enten };
const pruefhaken = () => (globalThis as { __stadtStart?: Pruefhaken }).__stadtStart;

function weltstandLesen(): Weltstand {
  const roh = (abenteuerLesen() ?? {}) as Partial<Weltstand>;
  const h = pruefhaken();
  const bekannt = new Set(WOHNVIERTEL.sammelstuecke.map((s) => s.id));
  const zahl = (n: unknown, bis: number, sonst = 0) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(bis, n)) : sonst);
  return {
    geschichte: h?.schritt !== undefined ? { schritt: h.schritt, gefunden: [] } : geschichteBereinigen(roh.geschichte),
    tore: Math.floor(zahl(roh.tore, 9999)),
    lack: Math.floor(zahl(roh.lack, LACK_AB.length - 1)),
    zeit: h?.zeit ?? zahl(roh.zeit, 1, START_ZEIT),
    wetter: h?.wetter ?? zahl(roh.wetter, 1e7),
    huete: Array.isArray(roh.huete) ? HUETE.map((q) => q.id).filter((id) => roh.huete!.includes(id)) : [],
    hut: h?.hut ?? (HUETE.some((q) => q.id === roh.hut) && Array.isArray(roh.huete) && roh.huete.includes(roh.hut!) ? roh.hut! : null),
    enten: h?.enten ?? entenBereinigen(roh.enten),
    regatta: zahl(roh.regatta, 60),
    sterne: h?.sterne ? WOHNVIERTEL.sammelstuecke.slice(0, h.sterne).map((q) => q.id) : Array.isArray(roh.sterne)
      ? [...new Set(roh.sterne.filter((s) => typeof s === 'string' && bekannt.has(s)))]
      : [],
    mission: h?.schritt !== undefined ? { phase: 'fertig', teile: [] } : missionBereinigen(roh.mission),
    kurier: pruefhaken()?.kurier ?? kurierBereinigen(roh.kurier),
  };
}

/** Ein gespeicherter Lack gilt nur, wenn die Sterne dafür da sind. */
const gesammeltGenug = (lack: number, sterne: number) => (sterne >= LACK_AB[lack]! ? lack : 0);

export function AbenteuerSeite({
  einstellungen,
  onZurueck,
}: {
  einstellungen: Einstellungen;
  onZurueck: () => void;
}) {
  const leinwandRef = useRef<HTMLCanvasElement>(null);
  const buehneRef = useRef<HTMLDivElement>(null);
  const sternRef = useRef<HTMLSpanElement>(null);
  const nahRef = useRef<HTMLDivElement>(null);

  const gespeichert = useRef(weltstandLesen()).current;

  const geschichteRef = useRef<Geschichte>(gespeichert.geschichte);
  const toreRef = useRef(gespeichert.tore);
  const lackRef = useRef(gesammeltGenug(gespeichert.lack, gespeichert.sterne.length));
  const zeitRef = useRef(gespeichert.zeit);
  const feierRef = useRef(pruefhaken()?.feier ?? 0);
  const [karteOffen, setKarteOffen] = useState(pruefhaken()?.karte ?? false);
  const karteOffenRef = useRef(karteOffen);
  karteOffenRef.current = karteOffen;
  const planRef = useRef<HTMLDivElement>(null);
  const pfeilRef = useRef<HTMLSpanElement>(null);
  const zieltextRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const viertelRef = useRef<HTMLSpanElement>(null);
  const hupeRef = useRef(0);
  const redetRef = useRef<string | null>(null);
  const [, neuZeichnen] = useState(0);
  const zieleRef = useRef<readonly { x: number; z: number }[]>([]);

  const spielerRef = useRef<Spieler>({
    ...spielerAmStart(WOHNVIERTEL),
    ...(pruefhaken()?.x !== undefined ? { x: pruefhaken()!.x!, z: pruefhaken()!.z ?? 0, blick: pruefhaken()!.blick ?? 0 } : {}),
  });
  const eingabeRef = useRef<Eingabe>({ ...KEINE_EINGABE });
  const gesammeltRef = useRef<Set<string>>(new Set(gespeichert.sterne));
  const kaestenRef = useRef(hindernisse(WOHNVIERTEL));
  /** Wer gerade in Reichweite steht — für den Reden-Knopf. */
  const nahesterRef = useRef<string | null>(null);

  const haken = pruefhaken();
  const autoRef = useRef<Auto>({
    ...autoAmStart(WOHNVIERTEL),
    ...(haken?.x !== undefined && haken.imAuto ? { x: haken.x, z: haken.z ?? 0, blick: haken.blick ?? 0 } : {}),
  });
  const autoKaestenRef = useRef(autoHindernisse(WOHNVIERTEL));
  const kurierRef = useRef<Kurier>(gespeichert.kurier);
  const [modus, setModus] = useState<Modus>(haken?.modus ?? (haken?.imAuto ? 'auto' : 'fuss'));
  const imAuto = modus === 'auto';
  const modusRef = useRef(modus);
  const bootRef = useRef<Boot>({ ...bootAmStart(), ...(haken?.modus === 'boot' && haken.x !== undefined ? { x: haken.x, z: haken.z ?? 0, blick: haken.blick ?? 0 } : {}) });
  const regattaRef = useRef<Regatta>({ ...REGATTA_LEER, beste: gespeichert.regatta });
  /** Welche Gondel, welches Pferd. */
  const platzRef = useRef(0);
  const rummelRef = useRef(0);
  const wetterRef = useRef(gespeichert.wetter);
  const hueteRef = useRef(new Set(gespeichert.huete));
  const hutRef = useRef(gespeichert.hut);
  const entenRef = useRef(gespeichert.enten);
  const folgeRef = useRef<((f: Folge) => void) | null>(null);
  const autoKnopfRef = useRef<HTMLDivElement>(null);
  const kurierZeileRef = useRef<HTMLSpanElement>(null);
  const tachoRef = useRef<HTMLSpanElement>(null);
  /** Kurze Einblendung bei Ringen und am Ende der Tour. */
  const [meldung, setMeldung] = useState<{ text: string; nr: number } | null>(null);

  const [mission, setMission] = useState<Missionsstand>(gespeichert.mission);
  const missionRef = useRef(mission);
  missionRef.current = mission;

  const [dialog, setDialog] = useState<{ dialog: Dialog; zeile: number } | null>(null);
  const dialogOffenRef = useRef(false);
  dialogOffenRef.current = dialog !== null;

  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState(false);

  /** Speichert Sterne und Mission. */
  const sichern = useCallback((m: Missionsstand) => {
    abenteuerSchreiben({
      sterne: [...gesammeltRef.current],
      mission: m,
      kurier: kurierRef.current,
      geschichte: geschichteRef.current,
      tore: toreRef.current,
      lack: lackRef.current,
      zeit: zeitRef.current,
      wetter: wetterRef.current,
      huete: [...hueteRef.current],
      hut: hutRef.current,
      enten: entenRef.current,
      regatta: regattaRef.current.beste,
    } satisfies Weltstand);
  }, []);

  /** Schreibt Erfahrung in denselben Fortschritt wie der Rest von Flow Games. */
  const xpGeben = useCallback((xp: number) => {
    if (xp <= 0) return;
    const f = fortschrittLesen();
    fortschrittSchreiben({ ...f, xp: f.xp + xp });
  }, []);

  // ------------------------------------------------------------------
  // Tastatur
  // ------------------------------------------------------------------
  useEffect(() => {
    const gedrueckt = new Set<string>();

    const auswerten = () => {
      const e = eingabeRef.current;
      e.x = (gedrueckt.has('rechts') ? 1 : 0) - (gedrueckt.has('links') ? 1 : 0);
      // Bildschirm-„oben" ist in der Welt −z: Die Kamera steht im Süden.
      e.z = (gedrueckt.has('runter') ? 1 : 0) - (gedrueckt.has('hoch') ? 1 : 0);
      e.rennen = gedrueckt.has('rennen');
    };

    const taste = (ev: KeyboardEvent, runter: boolean) => {
      const k = ev.key.toLowerCase();
      const name =
        k === 'arrowleft' || k === 'a' ? 'links'
        : k === 'arrowright' || k === 'd' ? 'rechts'
        : k === 'arrowup' || k === 'w' ? 'hoch'
        : k === 'arrowdown' || k === 's' ? 'runter'
        : k === 'shift' ? 'rennen'
        : null;

      if (name) {
        ev.preventDefault();
        if (runter) gedrueckt.add(name);
        else gedrueckt.delete(name);
        auswerten();
        return;
      }
      if (!runter) return;
      if (k === ' ' || k === 'spacebar') {
        ev.preventDefault();
        // Im Gespräch blättert die Leertaste weiter, statt zu springen.
        if (dialogOffenRef.current) weiterRef.current?.();
        else aktionRef.current?.();
      }
      if (k === 'e' || k === 'enter') {
        ev.preventDefault();
        if (dialogOffenRef.current) weiterRef.current?.();
        else if (karteOffenRef.current) setKarteOffen(false);
        else if (nahesterRef.current && modusRef.current === 'fuss') redenRef.current?.();
        else autoWechselRef.current?.();
      }
    };

    const runter = (ev: KeyboardEvent) => taste(ev, true);
    const hoch = (ev: KeyboardEvent) => taste(ev, false);
    window.addEventListener('keydown', runter);
    window.addEventListener('keyup', hoch);
    return () => {
      window.removeEventListener('keydown', runter);
      window.removeEventListener('keyup', hoch);
    };
  }, []);

  // ------------------------------------------------------------------
  // Reden
  // ------------------------------------------------------------------
  const redenRef = useRef<(() => void) | null>(null);
  const weiterRef = useRef<(() => void) | null>(null);
  const autoWechselRef = useRef<(() => void) | null>(null);
  const aktionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!meldung) return;
    const uhr = window.setTimeout(() => setMeldung(null), 1800);
    return () => window.clearTimeout(uhr);
  }, [meldung]);

  /** Ein- oder aussteigen, je nachdem, wo man gerade ist. */
  const autoWechsel = useCallback(() => {
    if (dialogOffenRef.current) return;
    const s = spielerRef.current;
    let neu: Modus = 'fuss';
    if (modusRef.current === 'auto') {
      if (!aussteigenMoeglich(autoRef.current)) return;
      spielerRef.current = aussteigen(autoRef.current, kaestenRef.current, WOHNVIERTEL);
      autoRef.current = { ...autoRef.current, tempo: 0, lenk: 0 };
    } else if (modusRef.current === 'boot') {
      const land = anlegen(bootRef.current);
      if (!land) return;
      spielerRef.current = land;
      bootRef.current = { ...bootRef.current, tempo: 0, vx: 0, vz: 0, lenk: 0 };
      sichern(missionRef.current);
    } else if (modusRef.current !== 'fuss') spielerRef.current = ausstieg(modusRef.current);
    else if (einsteigenMoeglich(s, autoRef.current)) neu = 'auto';
    else if (bootEinstieg(s, bootRef.current)) neu = 'boot';
    else {
      const f = einstieg(s);
      if (!f) return;
      neu = f;
      platzRef.current = platzWaehlen(f, s, rummelRef.current);
    }
    modusRef.current = neu;
    if (einstellungen.sound) {
      sfx('klick');
      motorAn(neu === 'auto' || neu === 'boot');
    }
    setModus(neu);
  }, [einstellungen.sound, sichern]);
  autoWechselRef.current = autoWechsel;

  /** Der große Knopf rechts: zu Fuß springen, im Auto hupen. */
  const aktion = useCallback(() => {
    if (modusRef.current === 'fuss') eingabeRef.current.springen = true;
    else {
      hupeRef.current = 1.6;
      if (einstellungen.sound && (modusRef.current === 'auto' || modusRef.current === 'boot')) hupe();
    }
  }, [einstellungen.sound]);
  aktionRef.current = aktion;

  const reden = useCallback(() => {
    const id = nahesterRef.current;
    if (!id || dialogOffenRef.current || modusRef.current !== 'fuss') return;
    redetRef.current = id;
    // Beim Reden steht die Figur still — sonst läuft sie mit offenem
    // Dialogfenster weiter, weil der Stick noch ausgelenkt liegt.
    const e = eingabeRef.current;
    e.x = 0;
    e.z = 0;
    e.rennen = false;

    if (id === 'paula') {
      const p = paulaAnsprechen(kurierRef.current);
      kurierRef.current = p.nachher;
      sichern(missionRef.current);
      xpGeben(p.xp);
      if (einstellungen.sound) sfx('klick');
      setDialog({ dialog: p.dialog, zeile: 0 });
      return;
    }

    const zeigen = (d: Dialog, ton: 'klick' | 'stufe' = 'klick') => {
      if (einstellungen.sound) sfx(ton);
      setDialog({ dialog: d, zeile: 0 });
    };
    if (id === 'pfiff') {
      const p = pfiffSagt(entenRef.current, wetterRef.current, wetter(wetterRef.current).regen > 0.3);
      entenRef.current = p.nachher;
      sichern(missionRef.current);
      return zeigen(p.dialog);
    }
    if (id === 'emil') return zeigen(emilSagt(toreRef.current));
    // Erst Kurts Werkzeug, danach die lange Geschichte. Wer gerade nicht an der Reihe ist, plaudert.
    const kennt = id === 'mechaniker' || id === 'nachbarin' || id === 'leo';
    if (kennt && missionRef.current.phase !== 'fertig') {
      const g = ansprechen(missionRef.current, id);
      if (g.nachher !== missionRef.current) {
        setMission(g.nachher);
        sichern(g.nachher);
      }
      xpGeben(g.xp);
      return zeigen(g.dialog, g.abgeschlossen ? 'stufe' : 'klick');
    }
    const f = missionRef.current.phase === 'fertig' ? sprechen(geschichteRef.current, id) : null;
    if (!f) return zeigen(plaudern(id, geschichteRef.current));
    if (id === 'struppi' && einstellungen.sound) wuff();
    folgeRef.current?.(f);
  }, [einstellungen.sound, sichern, xpGeben]);
  redenRef.current = reden;

  /** Ein Schritt der Geschichte ist geschafft und hat etwas zu sagen. */
  const folgen = useCallback((f: Folge) => {
    const vorher = geschichteRef.current;
    geschichteRef.current = f.nachher;
    xpGeben(f.xp);
    const turm = f.nachher.schritt === LEUCHTTURM_AN && vorher.schritt < LEUCHTTURM_AN;
    if (turm || zuEnde(f.nachher)) {
      // Der Leuchtturm geht an, oder das Fest beginnt: Dafür wird es Abend, und der Himmel ist klar.
      feierRef.current = 45;
      zeitRef.current = 0.4;
      wetterRef.current = 0;
      if (!turm && einstellungen.sound) drehorgel();
    }
    sichern(missionRef.current);
    if (einstellungen.sound) sfx('stufe');
    if (f.dialog) setDialog({ dialog: f.dialog, zeile: 0 });
  }, [einstellungen.sound, sichern, xpGeben]);
  folgeRef.current = folgen;

  const weiter = useCallback(() => {
    setDialog((alt) => {
      if (!alt) return null;
      const naechste = alt.zeile + 1;
      // Am Ende der Zeilen: Gibt es Antworten, bleibt das Fenster offen und
      // zeigt sie; sonst ist das Gespräch vorbei.
      if (naechste < alt.dialog.zeilen.length) return { ...alt, zeile: naechste };
      if (alt.dialog.antworten && alt.zeile < alt.dialog.zeilen.length) {
        return { ...alt, zeile: alt.dialog.zeilen.length };
      }
      return null;
    });
  }, []);
  weiterRef.current = weiter;

  const antworten = useCallback((index: number) => {
    setDialog((alt) => {
      if (!alt?.dialog.antworten) return null;
      const a = alt.dialog.antworten[index];
      if (!a) return null;
      // Die Erwiderung wird als letzte Zeile angehängt — danach ist Schluss.
      return {
        dialog: { zeilen: [...alt.dialog.zeilen, a.erwiderung] },
        zeile: alt.dialog.zeilen.length,
      };
    });
  }, []);

  // ------------------------------------------------------------------
  // Die Schleife
  // ------------------------------------------------------------------
  useEffect(() => {
    let abgebrochen = false;
    let bild = 0;
    let szene: Szene | null = null;
    let letzte = performance.now();
    let messenAb: (() => void) | null = null;

    const start = async () => {
      try {
        const { szeneBauen } = await import('./szene');
        if (abgebrochen || !leinwandRef.current) return;
        szene = szeneBauen(leinwandRef.current, WOHNVIERTEL, einstellungen.reducedMotion);
        setLaedt(false);
      } catch {
        // Kein technischer Fehlertext für ein Kind — ein Satz und ein Knopf.
        if (!abgebrochen) setFehler(true);
        return;
      }

      const messen = () => {
        const kasten = buehneRef.current?.getBoundingClientRect();
        if (kasten && kasten.width > 0) szene?.groesseAendern(kasten.width, kasten.height);
      };
      messen();
      window.addEventListener('resize', messen);
      messenAb = () => window.removeEventListener('resize', messen);

      // --- Kleine Karte: der ganze Plan liegt darunter und wird nur verschoben ---
      const MASS = 1.5;
      const plan = stadtplan(MASS * 2);
      plan.style.cssText = `position:absolute;left:0;top:0;width:${KARTE.breite * MASS}px;height:${KARTE.hoehe * MASS}px`;
      planRef.current?.querySelector('canvas')?.remove();
      planRef.current?.prepend(plan);

      let verkehr = verkehrAmStart();
      let ball = ballAmStart();
      let hund: Hund = hundAmStart();
      let freund: Begleiter = { x: spielerRef.current.x - 1.6, z: spielerRef.current.z + 1.2, blick: -Math.PI / 2, tempo: 0 };
      let tauben = schwaermeAmStart();
      let spur: Spur = [];
      let huepfer = 0;
      const fontaenen = new Map<number, { x: number; z: number; rest: number }>();
      const aufdrehen = (i: number) => {
        if ((fontaenen.get(i)?.rest ?? 0) < 4 && einstellungen.sound) rausch(1500, 1.6, 0.09);
        fontaenen.set(i, { ...HYDRANTEN[i]!, rest: 6 });
      };
      let schreck = 0;
      let gehupt = 0;
      let anzeige = 0;
      let sicherung = 0;
      const melden = (text: string) => setMeldung((alt) => ({ text, nr: (alt?.nr ?? 0) + 1 }));

      if (haken) {
        // Nur für Prüfungen am Rechner: springen und nachsehen.
        Object.assign(globalThis, {
          __stadtHin: (x: number, z: number, y = 0) => { spielerRef.current = { ...spielerRef.current, x, z, y, steigen: 0 }; },
          __stadtStand: () => ({ s: spielerRef.current, auto: autoRef.current, g: geschichteRef.current, m: missionRef.current, k: kurierRef.current, sterne: gesammeltRef.current.size, tore: toreRef.current, orte: zieleRef.current, hund, ball, zeit: zeitRef.current, modus: modusRef.current, boot: bootRef.current, enten: entenRef.current, huete: hueteRef.current.size, wetter: wetterRef.current, regatta: regattaRef.current }),
        });
      }

      const naechstesBild = (jetzt: number) => {
        if (abgebrochen) return;
        // Das erste Bild kann vor dem Ende des Aufbaus gestempelt sein: Die Zeit darf nie rückwärts laufen.
        const dt = Math.max(0, Math.min(0.05, (jetzt - letzte) / 1000));
        letzte = jetzt;

        const imGespraech = dialogOffenRef.current;
        const steht = imGespraech || karteOffenRef.current;
        if (!imGespraech) redetRef.current = null;
        const eingabe = steht ? KEINE_EINGABE : eingabeRef.current;
        const art = modusRef.current;
        const faehrt = art === 'auto';
        const zuFuss = art === 'fuss';
        const hier = faehrt ? autoRef.current : spielerRef.current;
        const nah = <T extends { x: number; z: number; breite: number; tiefe: number }>(liste: readonly T[]) =>
          liste.filter((k) => Math.abs(k.x - hier.x) < k.breite / 2 + 4 && Math.abs(k.z - hier.z) < k.tiefe / 2 + 4);

        if (faehrt) {
          const a = autoTakt(autoRef.current, eingabe, WOHNVIERTEL, dt, [
            ...nah(autoKaestenRef.current), ...wagenKaesten(verkehr, hier), ...leuteKaesten(verkehr, hier),
          ]);
          if (a.stoss > 0.35 && a.stoss > autoRef.current.stoss && einstellungen.sound) sfx('schlecht');
          autoRef.current = a;
          if (einstellungen.sound) motorTempo(steht ? 0 : a.tempo);
          // Die Figur sitzt im Wagen: So gelten Sterne und Kamera ohne Sonderfall.
          spielerRef.current = { x: a.x, y: 0, z: a.z, steigen: 0, blick: a.blick, tempo: a.tempo, amBoden: true };
        } else if (art === 'boot') {
          const b = bootTakt(bootRef.current, eingabe, dt);
          bootRef.current = b;
          if (einstellungen.sound) motorTempo(steht ? 0 : b.tempo * 0.7);
          spielerRef.current = { x: b.x, y: 0, z: b.z, steigen: 0, blick: b.blick, tempo: b.tempo, amBoden: true };
        } else if (art === 'fuss') {
          const alt = spielerRef.current;
          if (aufInsel(alt)) spielerRef.current = inselRand(takt(alt, eingabe, AM_MEER, dt, INSEL_DINGE));
          else {
            const f = federn(alt, takt(alt, eingabe, WOHNVIERTEL, dt, [
              ...nah(kaestenRef.current), ...wagenKaesten(verkehr, hier), autoAlsKasten(autoRef.current),
            ]));
            spielerRef.current = f.s;
            if (f.was === 'trampolin') {
              huepfer += 1;
              if (einstellungen.sound) boing();
            } else if (f.was !== null) aufdrehen(f.was);
            const stoss = angerempelt(f.s);
            if (stoss >= 0) aufdrehen(stoss);
          }
        }
        if (!karteOffenRef.current) rummelRef.current += dt;
        if (art === 'rad' || art === 'karussell') spielerRef.current = sitz(art, platzRef.current, rummelRef.current);
        const s = spielerRef.current;
        const m = missionRef.current;

        // --- Die Stadt lebt weiter, auch im Gespräch ---
        if (!karteOffenRef.current) {
          const stoerer: Hindernis[] = [
            { x: autoRef.current.x, z: autoRef.current.z, r: AUTO_KREIS },
            ...WOHNVIERTEL.npcs.map((n) => ({ x: n.x, z: n.z, r: FIGUR_RADIUS })),
          ];
          if (zuFuss) stoerer.push({ x: s.x, z: s.z, r: FIGUR_RADIUS });
          verkehr = verkehrTakt(verkehr, stoerer, faehrt ? autoRef.current : null, dt);
          zeitRef.current = (zeitRef.current + dt / TAG_DAUER) % 1;
          feierRef.current = Math.max(0, feierRef.current - (imGespraech ? 0 : dt));
          const b = ballTakt(ball, !zuFuss || steht ? null : s, dt);
          ball = b.ball;
          if (b.schuss && einstellungen.sound) sfx('klick', -10);
          if (b.tor) {
            toreRef.current += 1;
            const n = toreRef.current;
            if (einstellungen.sound) sfx('stufe', Math.min(8, n));
            if (n === TORE_ZIEL) xpGeben(80);
            melden(n < TORE_ZIEL ? `Tor! ${n} von ${TORE_ZIEL}` : n === TORE_ZIEL ? 'Fünf Tore! +80 XP' : `Tor Nummer ${n}!`);
            sichern(m);
          }
          // --- Wetter, Tauben, Fontänen, Küken ---
          wetterRef.current += dt;
          if (einstellungen.sound) regenKlang(wetter(wetterRef.current).regen);
          for (const [i, f] of fontaenen) f.rest > dt ? (f.rest -= dt) : fontaenen.delete(i);
          const t = schwarmTakt(tauben, art === 'rad' || art === 'karussell' ? { ...s, tempo: 0 } : s, dt);
          tauben = t.alle;
          if (t.auf && einstellungen.sound) rausch(900, 0.9, 0.06);
          spur = spurTakt(spur, s);
          const en = zuFuss ? entenTakt(entenRef.current, s) : { e: entenRef.current, ereignis: null };
          entenRef.current = en.e;
          if (en.ereignis) {
            if (einstellungen.sound) quak();
            const n = en.e.dabei.length;
            xpGeben(en.ereignis === 'daheim' ? 80 : 5);
            melden(en.ereignis === 'daheim' ? 'Alle Küken sind im Teich! +80 XP' : n < KUEKEN.length ? `Quak! Küken ${n} von ${KUEKEN.length}` : 'Alle fünf! Ab zum Teich');
            sichern(m);
          }
          // --- Regatta ---
          const rg = regattaTakt(regattaRef.current, bootRef.current, art === 'boot', steht ? 0 : dt);
          const ersteMal = regattaRef.current.beste === 0;
          const alteBoje = regattaRef.current.naechste;
          regattaRef.current = rg.r;
          if (rg.ereignis) {
            if (einstellungen.sound) sfx(rg.ereignis === 'zeit' ? 'schlecht' : rg.ereignis === 'geschafft' ? 'stufe' : 'gut', Math.min(12, alteBoje * 2));
            if (rg.ereignis === 'geschafft') {
              xpGeben(ersteMal ? 100 : 25);
              sichern(m);
            }
            melden(rg.ereignis === 'start' ? 'Regatta! Fahr zur nächsten Boje' : rg.ereignis === 'boje' ? `Boje ${alteBoje + 1} von ${BOJEN.length}!` : rg.ereignis === 'zeit' ? 'Zeit um! Boje 1 startet neu' : `Im Ziel! +${ersteMal ? 100 : 25} XP`);
          }
          // Wer einem lange im Weg steht, wird einmal angehupt.
          gehupt -= dt;
          if (gehupt <= 0 && verkehr.wagen.some((w) => w.wartet > 3.5 && w.wartet < 3.7 && Math.hypot(w.x - s.x, w.z - s.z) < 8)) {
            gehupt = 6;
            if (einstellungen.sound) hupe(true);
          }
        }
        hupeRef.current = Math.max(0, hupeRef.current - dt);

        // --- Struppi ---
        const g = geschichteRef.current;
        const treu = struppiIstFreund(g);
        const wurst = m.phase === 'fertig' && schritt(g)?.art === 'struppi';
        let hundBild: Bild['hund'];
        if (treu && art === 'boot') {
          // Struppi sitzt vorn im Boot, die Nase im Wind.
          freund = { x: s.x + Math.cos(s.blick) * 0.95, z: s.z + Math.sin(s.blick) * 0.95, blick: s.blick, tempo: 0 };
          hundBild = { ...freund, y: 0.02, sitzt: true, froh: true, da: true };
        } else if (treu && !zuFuss && !faehrt) {
          hundBild = { ...freund, tempo: 0, sitzt: true, froh: true, da: true };
        } else if (treu) {
          if (Math.hypot(freund.x - s.x, freund.z - s.z) > 25 || aufInsel(s) !== aufInsel(freund)) freund = { ...freund, x: s.x - 0.8, z: s.z + 0.8 };
          freund = begleiten(freund, s, steht ? 0 : dt);
          const f = kollisionLoesen(freund.x, freund.z, 0.3, nah(kaestenRef.current));
          freund = { ...freund, x: f.x, z: f.z };
          hundBild = { ...freund, sitzt: freund.tempo < 0.25, froh: true, da: !faehrt };
        } else {
          const dichte = Math.hypot(hund.x - s.x, hund.z - s.z);
          if (wurst && dichte < 6 && zuFuss) {
            // Er riecht das Würstchen: näher kommen, hinsetzen und warten.
            const blick = Math.atan2(s.z - hund.z, s.x - hund.x);
            const tempo = dichte > 1.8 && !steht ? 2.2 : 0;
            hund = { ...hund, blick, x: hund.x + Math.cos(blick) * tempo * dt, z: hund.z + Math.sin(blick) * tempo * dt };
            hundBild = { ...hund, tempo, sitzt: tempo === 0, froh: true, da: true };
          } else {
            const alt = hund;
            hund = hundTakt(hund, !zuFuss || steht || schreck > 0 ? { ...s, x: 999 } : s, dt);
            const f = kollisionLoesen(hund.x, hund.z, 0.3, WOHNVIERTEL.sperren.filter((k) => k.art === 'hecke'));
            hund = { ...hund, x: f.x, z: f.z };
            hundBild = { ...hund, tempo: dt > 0 ? Math.hypot(hund.x - alt.x, hund.z - alt.z) / dt : 0, sitzt: false, froh: false, da: true };
            schreck = Math.max(0, schreck - dt);
            if (hund.zustand === 'jagd' && alt.zustand !== 'jagd' && einstellungen.sound) wuff();
            if (zuFuss && schreck === 0 && erwischt(hund, s)) {
              const weg = zurueckgescheucht(hund, s);
              const frei = kollisionLoesen(weg.x, weg.z, FIGUR_RADIUS, kaestenRef.current);
              spielerRef.current = { ...s, ...frei, tempo: 0 };
              schreck = 2.5;
              if (einstellungen.sound) wuff();
              melden('Wuff! Struppi passt hier auf.');
            }
          }
        }

        // --- Kuriertour --- (im Gespräch steht die Uhr)
        if (!steht) {
          const k = kurierTakt(kurierRef.current, autoRef.current, faehrt, dt);
          kurierRef.current = k.stand;
          if (k.ereignis) {
            if (einstellungen.sound) {
              if (k.ereignis === 'ring') sfx('gut', Math.min(12, k.stand.naechster * 2));
              else sfx(k.ereignis === 'geschafft' ? 'stufe' : 'schlecht');
            }
            xpGeben(k.xp);
            sichern(m);
            melden(
              k.ereignis === 'ring' ? `Ring ${k.stand.naechster} von ${tourVon(k.stand).ringe.length}!`
              : k.ereignis === 'geschafft' ? `Geschafft! ${Math.floor(k.stand.rest)} s übrig · +${k.xp} XP`
              : 'Zeit um — gleich nochmal!');
          }
          eingabeRef.current.springen = false;
        }

        // --- Sterne ---
        const neueSterne = eingesammelt(spielerRef.current, WOHNVIERTEL.sammelstuecke, gesammeltRef.current);
        if (neueSterne.length > 0) {
          const vorher = gesammeltRef.current.size;
          for (const id of neueSterne) gesammeltRef.current.add(id);
          const n = gesammeltRef.current.size;
          xpGeben(neueSterne.length * 5);
          if (einstellungen.sound) sfx('gut', Math.min(12, n % 12));
          if (sternRef.current) sternRef.current.textContent = String(n);
          if (LACK_AB.some((ab) => ab > vorher && ab <= n)) melden(`${n} Sterne! Neuer Lack auf der Karte`);
          sichern(m);
        }

        for (const id of eingesammelt(spielerRef.current, HUETE, hueteRef.current)) {
          hueteRef.current.add(id);
          hutRef.current = id;
          xpGeben(15);
          if (einstellungen.sound) sfx('stufe');
          melden(`${HUETE.find((h) => h.id === id)!.name} gefunden! Sitzt perfekt`);
          sichern(m);
        }
        if (art === 'rad' && !imGespraech && m.phase === 'fertig' && ganzOben(platzRef.current, rummelRef.current)) {
          const f = obenAngekommen(g);
          if (f) folgeRef.current?.(f);
        }

        // --- Werkzeug und Fundstücke der Geschichte ---
        const offeneWerkzeuge = WOHNVIERTEL.werkzeuge.filter((w) => teilSichtbar(m, w.id));
        const fundstuecke = m.phase === 'fertig' ? liegtDa(g) : [];
        const aufgehoben = eingesammelt(spielerRef.current, [...offeneWerkzeuge, ...fundstuecke], new Set());
        for (const id of aufgehoben) {
          if (id.startsWith('wz-')) {
            const neu = teilGefunden(missionRef.current, id);
            if (neu === missionRef.current) continue;
            if (einstellungen.sound) sfx('stufe');
            missionRef.current = neu;
            setMission(neu);
            sichern(neu);
          } else {
            const f = aufheben(geschichteRef.current, id);
            if (f.nachher === geschichteRef.current) continue;
            geschichteRef.current = f.nachher;
            xpGeben(f.xp);
            if (einstellungen.sound) sfx(f.xp > 0 ? 'stufe' : 'gut', 4);
            if (f.xp > 0) melden(`Alles gefunden! +${f.xp} XP`);
            sichern(m);
          }
        }

        // --- Wer ist in Reichweite? ---
        // Im großen Moment am Leuchtturm steht kein Knopf im Bild.
        const fest = zuEnde(geschichteRef.current);
        const npc = !zuFuss || feierRef.current > (fest ? 0 : 32) ? null : naechsterNpc(s, [
          ...WOHNVIERTEL.npcs, ...(wurst ? [{ id: 'struppi', x: hund.x, z: hund.z }] : []),
        ]);
        if (autoKnopfRef.current) {
          const text = faehrt ? (aussteigenMoeglich(autoRef.current) ? 'Aussteigen' : null)
            : art === 'boot' ? (anlegen(bootRef.current) ? 'An Land gehen' : null)
            : !zuFuss ? 'Absteigen'
            : einsteigenMoeglich(s, autoRef.current) ? 'Einsteigen'
            : bootEinstieg(s, bootRef.current) ? 'Ins Boot'
            : einstieg(s) ? 'Mitfahren' : null;
          const da = !steht && text !== null;
          const knopf = autoKnopfRef.current.firstElementChild;
          if (text && knopf && knopf.textContent !== text) knopf.textContent = text;
          autoKnopfRef.current.style.opacity = da ? '1' : '0';
          autoKnopfRef.current.style.visibility = da ? 'visible' : 'hidden';
        }
        nahesterRef.current = npc?.id ?? null;
        if (nahRef.current) {
          nahRef.current.style.opacity = npc && !steht ? '1' : '0';
          // Nur der Knopf nimmt Tipps an, nie die Hülle: Sie ist so breit wie der
          // Schirm und schluckte sonst jeden Tipp auf „Einsteigen" daneben.
          nahRef.current.style.visibility = npc && !steht ? 'visible' : 'hidden';
          if (npc) {
            const beschriftung = nahRef.current.querySelector('[data-name]');
            const name = npc.id === 'struppi' ? 'Würstchen geben' : (NAMEN[npc.id] ?? 'Reden');
            if (beschriftung && beschriftung.textContent !== name) beschriftung.textContent = name;
          }
        }

        const zeichen: Record<string, string | null> = { struppi: geschichteMarker(m, g, 'struppi') };
        for (const n of WOHNVIERTEL.npcs) {
          zeichen[n.id] =
            n.id === 'paula' ? kurierMarker(kurierRef.current)
            : n.id === 'pfiff' ? ({ offen: '!', suchen: '?', fertig: '✓' } as const)[entenRef.current.phase]
            : n.id === 'emil' ? (toreRef.current === 0 ? '!' : toreRef.current < TORE_ZIEL ? '?' : '✓')
            : m.phase === 'fertig' ? geschichteMarker(m, geschichteRef.current, n.id) : marker(m, n.id);
        }
        const k = kurierRef.current;
        const { ringe } = tourVon(k);
        const ring = k.phase === 'bereit' || k.phase === 'unterwegs' ? k.naechster : null;

        // --- Anzeigen: zehnmal je Sekunde reicht, und React bleibt draußen ---
        anzeige -= dt;
        if (anzeige <= 0) {
          anzeige = 0.1;
          const z = wohin(m, geschichteRef.current, gesammeltRef.current.size);
          const rg = regattaRef.current;
          const orte = faehrt && ring !== null ? [ringe[ring]!] : rg.laeuft ? [BOJEN[rg.naechste]!] : z.orte;
          const setze = (r: { current: HTMLElement | null }, t: string) => { if (r.current && r.current.textContent !== t) r.current.textContent = t; };
          setze(zieltextRef, faehrt && ring !== null ? 'Zum nächsten Ring' : rg.laeuft ? 'Zur nächsten Boje' : z.text);
          setze(viertelRef, viertel(s.x, s.z));
          setze(tachoRef, String(Math.round(autoRef.current.tempo * 3.6)));
          const naechstes = orte.reduce<{ x: number; z: number } | null>((a, o) => (!a || Math.hypot(o.x - s.x, o.z - s.z) < Math.hypot(a.x - s.x, a.z - s.z) ? o : a), null);
          const weite = naechstes ? Math.hypot(naechstes.x - s.x, naechstes.z - s.z) : 0;
          if (pfeilRef.current && meterRef.current) {
            pfeilRef.current.style.display = naechstes && weite > 3 ? '' : 'none';
            if (naechstes) pfeilRef.current.style.transform = `rotate(${Math.atan2(naechstes.x - s.x, s.z - naechstes.z)}rad)`;
            setze(meterRef, naechstes && weite > 3 ? `${Math.round(weite)} m` : '');
          }
          const zeile = rg.laeuft ? `Boje ${rg.naechste + 1} von ${BOJEN.length} · ${Math.ceil(rg.rest)} s` : kurierText(k);
          if (kurierZeileRef.current) {
            kurierZeileRef.current.style.display = zeile ? '' : 'none';
            if (zeile) setze(kurierZeileRef, zeile);
          }
          zieleRef.current = orte;
          const zeigeZiel = planRef.current?.querySelector<HTMLElement>('[data-ziel]');
          const zeigeAuto = planRef.current?.querySelector<HTMLElement>('[data-auto]');
          const halb = 44;
          plan.style.transform = `translate(${halb - (s.x - KARTE.x) * MASS}px, ${halb - (s.z - KARTE.z) * MASS}px)`;
          const punkt = (e: HTMLElement | null | undefined, o: { x: number; z: number } | null) => {
            if (!e) return;
            e.style.display = o ? '' : 'none';
            if (!o) return;
            // Was außerhalb liegt, klebt am Rand der Karte: Dann stimmt wenigstens die Richtung.
            const [dx, dz] = [(o.x - s.x) * MASS, (o.z - s.z) * MASS];
            const l = Math.hypot(dx, dz);
            const f = l > halb - 7 ? (halb - 7) / l : 1;
            e.style.transform = `translate(${halb + dx * f}px, ${halb + dz * f}px) translate(-50%, -50%)`;
          };
          punkt(zeigeZiel, naechstes);
          punkt(zeigeAuto, faehrt ? null : autoRef.current);
        }
        // Uhrzeit und Auto merken sich nebenbei, nicht in jedem Bild.
        sicherung += dt;
        if (sicherung > 20) {
          sicherung = 0;
          sichern(m);
        }

        szene?.zeichnen({
          spieler: spielerRef.current, auto: autoRef.current, imAuto: faehrt, modus: art, rummel: rummelRef.current, wetter: wetter(wetterRef.current), hut: hutRef.current, winkt: !faehrt && !zuFuss && hupeRef.current > 0, huepfer,
          extra: { boot: bootRef.current, imBoot: art === 'boot', boje: art === 'boot' ? regattaRef.current.naechste : null, tauben, wasser: fontaenen, enten: entenRef.current, spur, huete: hueteRef.current, regen: wetter(wetterRef.current).regen, fest, feiert: fest && feierRef.current > 0 },
          lack: LACKFARBEN[lackRef.current]!, ringe, ring, verkehr, ball, hund: hundBild,
          gesammelt: gesammeltRef.current,
          dinge: [...offeneWerkzeuge.filter((w) => !aufgehoben.includes(w.id)).map((w) => ({ ...w, ding: 'werkzeug' as const })), ...(missionRef.current.phase === 'fertig' ? liegtDa(geschichteRef.current) : [])],
          marker: zeichen, zeit: zeitRef.current, turm: turmLeuchtet(geschichteRef.current), feier: feierRef.current,
          hupe: Math.min(1, hupeRef.current), redetMit: redetRef.current,
        }, dt);
        bild = requestAnimationFrame(naechstesBild);
      };
      bild = requestAnimationFrame(naechstesBild);
    };

    void start();

    return () => {
      abgebrochen = true;
      cancelAnimationFrame(bild);
      messenAb?.();
      motorAn(false);
      regenKlang(0);
      szene?.aufraeumen();
    };
  }, [einstellungen.sound, einstellungen.reducedMotion, sichern, xpGeben]);

  // ------------------------------------------------------------------
  // Stick
  // ------------------------------------------------------------------
  const knopfRef = useRef<HTMLDivElement>(null);
  const zeigerRef = useRef<number | null>(null);

  const stickSetzen = useCallback((dx: number, dy: number) => {
    const laenge = Math.hypot(dx, dy);
    const begrenzt = laenge > STICK_RADIUS ? STICK_RADIUS / laenge : 1;
    const kx = dx * begrenzt;
    const ky = dy * begrenzt;
    if (knopfRef.current) knopfRef.current.style.transform = `translate(${kx}px, ${ky}px)`;
    const anteil = Math.min(1, laenge / STICK_RADIUS);
    const e = eingabeRef.current;
    if (anteil < STICK_TOT) {
      e.x = 0;
      e.z = 0;
      e.rennen = false;
      return;
    }
    e.x = (kx / STICK_RADIUS) * 1.2;
    e.z = (ky / STICK_RADIUS) * 1.2;
    // Weit ausgelenkt heißt rennen — kein zweiter Knopf. Auf einem Handy ist
    // jeder zusätzliche Knopf ein Finger weniger für alles andere.
    e.rennen = anteil > 0.82;
  }, []);

  const stickAus = useCallback(() => {
    zeigerRef.current = null;
    if (knopfRef.current) knopfRef.current.style.transform = 'translate(0px, 0px)';
    const e = eingabeRef.current;
    e.x = 0;
    e.z = 0;
    e.rennen = false;
  }, []);

  const gezeigt = dialog
    ? dialog.dialog.zeilen[Math.min(dialog.zeile, dialog.dialog.zeilen.length - 1)]!
    : null;
  const amEnde = dialog !== null && dialog.zeile >= dialog.dialog.zeilen.length;
  const zeigeAntworten = amEnde && !!dialog?.dialog.antworten;

  return (
    // Das Bild füllt den ganzen Schirm, Kopf und Ziele schweben darüber.
    <div className="spielseite relative flex flex-1 flex-col" style={{ padding: 0 }}>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
      <header
        className="pointer-events-auto flex shrink-0 items-center gap-3 px-3 pb-2"
        style={{
          paddingTop: 'calc(0.5rem + env(safe-area-inset-top))',
          background: 'linear-gradient(180deg, rgb(10 14 30 / 0.55), transparent)',
        }}
      >
        <button type="button" onClick={onZurueck} className="spielknopf text-sm font-medium">
          <span aria-hidden="true">←</span> Zurück
        </button>
        <span ref={viertelRef} className="flex-1 truncate text-base font-black text-white" style={{ textShadow: '0 1px 5px rgb(20 24 40 / 0.6)' }}>
          Ahornweg
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-sm font-black text-white backdrop-blur" aria-live="polite">
          <span aria-hidden="true">⭐</span>
          <span ref={sternRef} className="tabular-nums">{gesammeltRef.current.size}</span>
          <span className="text-white/60">/ {WOHNVIERTEL.sammelstuecke.length}</span>
        </span>
      </header>

      <div className="-mt-1 flex items-start gap-2 px-3">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs leading-tight font-black" style={{ background: '#fff6df', color: '#3a2f2a', boxShadow: 'var(--schatten-1)' }}>
            <span ref={pfeilRef} aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full" style={{ background: '#d8523c', display: 'none' }}>
              <svg viewBox="0 0 20 20" className="size-4"><path d="M10 3 16 12H12V17H8V12H4Z" fill="#fff" /></svg>
            </span>
            <span ref={zieltextRef} className="min-w-0" />
            <span ref={meterRef} className="shrink-0 tabular-nums" style={{ color: '#a8432f' }} />
          </span>
          <span ref={kurierZeileRef} className="rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-indigo-950 tabular-nums" style={{ display: 'none' }} />
        </div>
        <button
          type="button" aria-label="Stadtplan öffnen" onClick={() => setKarteOffen(true)}
          className="druckbar pointer-events-auto relative shrink-0 overflow-hidden rounded-full"
          style={{ width: 88, height: 88, border: '3px solid #fff6df', background: '#8dbb68', boxShadow: 'var(--schatten-2)' }}
        >
          <div ref={planRef} className="absolute" style={{ left: -3, top: -3, width: 88, height: 88 }}>
            <span data-auto className="absolute top-0 left-0 size-2.5 rounded-sm" style={{ background: '#d8523c', border: '2px solid #fff', display: 'none' }} />
            <span data-ziel className="absolute top-0 left-0 grid size-4 place-items-center rounded-full text-[10px] leading-none font-black text-white" style={{ background: '#d8523c', border: '1.5px solid #fff', display: 'none' }}>!</span>
            <span className="absolute size-3 -translate-1/2 rounded-full" style={{ left: 44, top: 44, background: '#2f86d8', border: '2px solid #fff' }} />
          </div>
        </button>
      </div>
      </div>

      <div ref={buehneRef} className="relative min-h-0 flex-1 overflow-hidden">
        <canvas ref={leinwandRef} className="absolute inset-0 size-full touch-none" />

        {laedt && !fehler && (
          <div className="absolute inset-0 grid place-items-center bg-grund">
            <p className="text-sm font-bold text-gedaempft">Florianville wird geladen …</p>
          </div>
        )}

        {fehler && (
          <div className="absolute inset-0 grid place-items-center gap-3 bg-grund p-6 text-center">
            <p className="text-4xl" aria-hidden="true">🎮</p>
            <p className="text-sm font-bold">Da ist etwas schiefgelaufen.</p>
            <button type="button" onClick={() => window.location.reload()} className="spielknopf">
              Nochmal versuchen
            </button>
          </div>
        )}

        {meldung && (
          <div className="pointer-events-none absolute inset-x-0 top-44 z-10 flex justify-center px-4">
            <span
              key={meldung.nr}
              role="status"
              className="dialog-auf rounded-2xl bg-amber-300 px-5 py-2.5 text-center text-lg font-black text-indigo-950"
              style={{ boxShadow: 'var(--schatten-3)' }}
            >
              {meldung.text}
            </span>
          </div>
        )}

        {/* --- Ein- und Aussteigen --- */}
        <div
          ref={autoKnopfRef}
          className="absolute right-4 bottom-32 flex justify-end"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <button
            type="button"
            onClick={autoWechsel}
            className="druckbar pointer-events-auto rounded-full bg-amber-300 px-5 py-2.5 text-sm font-black text-indigo-950"
          />
        </div>

        {imAuto && (
          <div className="pointer-events-none absolute bottom-8 w-[70px] rounded-2xl bg-black/45 py-2 text-center text-white" style={{ left: 'max(144px, calc(50% - 35px))' }}>
            <span ref={tachoRef} className="block text-2xl leading-none font-black tabular-nums">0</span>
            <span className="text-[11px] font-bold">km/h</span>
          </div>
        )}

        {/* --- Reden-Knopf --- */}
        <div
          ref={nahRef}
          className="absolute inset-x-0 bottom-46 flex justify-center opacity-0"
          style={{ transition: 'opacity var(--zeit-kurz) var(--kurve)', pointerEvents: 'none' }}
        >
          <button
            type="button"
            onClick={reden}
            className="druckbar pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 px-5 py-2.5 text-sm font-black text-indigo-900"
          >
            <span aria-hidden="true">💬</span>
            <span data-name>Reden</span>
          </button>
        </div>

        {/* --- Dialog --- */}
        {dialog && gezeigt && (
          <div
            className="absolute inset-0 z-20 flex flex-col justify-end p-3"
            style={{ background: 'linear-gradient(0deg, rgb(8 10 24 / 0.7), transparent 55%)' }}
            onClick={() => {
              if (!zeigeAntworten) weiter();
            }}
          >
            <div
              className="dialog-auf mx-auto w-full max-w-xl rounded-3xl p-4"
              style={{
                background: '#fff6df',
                boxShadow: 'var(--schatten-4)',
              }}
            >
              <p className="text-xs font-black tracking-[0.12em] uppercase" style={{ color: '#a8432f' }}>
                {gezeigt.wer}
              </p>
              <p className="mt-1.5 text-lg leading-snug font-bold" style={{ color: '#3a2f2a' }}>{gezeigt.text}</p>

              {zeigeAntworten ? (
                <div className="mt-3 flex flex-col gap-2">
                  {dialog.dialog.antworten!.map((a, i) => (
                    <button
                      key={a.text}
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        antworten(i);
                      }}
                      className="druckbar rounded-2xl px-4 py-3 text-left text-base font-black" style={{ background: '#3f7fb8', color: '#fff' }}
                    >
                      {a.text}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-right text-sm font-black" style={{ color: '#7a6a5c' }}>
                  Tippen für weiter ▸
                </p>
              )}
            </div>
          </div>
        )}

        {/* --- Touch-Steuerung --- */}
        <div
          className="absolute bottom-6 left-6 touch-none select-none"
          style={{ width: STICK_RADIUS * 2, height: STICK_RADIUS * 2 }}
          onPointerDown={(ev) => {
            ev.currentTarget.setPointerCapture(ev.pointerId);
            zeigerRef.current = ev.pointerId;
            const k = ev.currentTarget.getBoundingClientRect();
            stickSetzen(ev.clientX - (k.left + k.width / 2), ev.clientY - (k.top + k.height / 2));
          }}
          onPointerMove={(ev) => {
            if (zeigerRef.current !== ev.pointerId) return;
            const k = ev.currentTarget.getBoundingClientRect();
            stickSetzen(ev.clientX - (k.left + k.width / 2), ev.clientY - (k.top + k.height / 2));
          }}
          onPointerUp={stickAus}
          onPointerCancel={stickAus}
        >
          <div className="absolute inset-0 rounded-full border-2 border-white/25 bg-black/25 backdrop-blur-sm" />
          <div
            ref={knopfRef}
            className="absolute top-1/2 left-1/2 size-14 rounded-full border-2 border-white/50 bg-white/35"
            style={{ marginLeft: -28, marginTop: -28, transition: 'none' }}
          />
        </div>

        <button
          type="button"
          aria-label={modus === 'fuss' ? 'Springen' : modus === 'auto' || modus === 'boot' ? 'Hupen' : 'Winken'}
          className="druckbar absolute right-6 bottom-8 grid size-20 touch-none place-items-center rounded-full border-2 border-white/45 bg-white/25 text-3xl backdrop-blur-sm"
          onPointerDown={(ev) => {
            ev.preventDefault();
            aktion();
          }}
        >
          {modus !== 'fuss' ? (
            <span className="text-sm font-black text-white">{modus === 'auto' || modus === 'boot' ? 'Hupe' : 'Winken'}</span>
          ) : (
            <span aria-hidden="true">⬆</span>
          )}
        </button>
      </div>

      {karteOffen && (
        <Stadtkarte
          ich={spielerRef.current} auto={autoRef.current} ziele={zieleRef.current} gesammelt={gesammeltRef.current} lack={lackRef.current}
          onLack={(i) => {
            lackRef.current = i;
            if (einstellungen.sound) sfx('klick');
            sichern(missionRef.current);
            neuZeichnen((n) => n + 1);
          }}
          huete={hueteRef.current} hut={hutRef.current}
          onHut={(id) => {
            hutRef.current = id;
            if (einstellungen.sound) sfx('klick');
            sichern(missionRef.current);
            neuZeichnen((n) => n + 1);
          }}
          onZu={() => setKarteOffen(false)}
        />
      )}
    </div>
  );
}
