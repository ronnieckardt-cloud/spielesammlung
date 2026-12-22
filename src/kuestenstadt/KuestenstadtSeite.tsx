import { useCallback, useEffect, useRef, useState } from 'react';
import { haptik } from '../core/haptik';
import { sfx } from '../core/sfx';
import type { Einstellungen } from '../core/types';
import { fortschrittLesen, fortschrittSchreiben, palmDriveLesen, palmDriveSchreiben } from '../shell/speicher';
import { AuftragsTafel, ErgebnisTafel, GarageTafel } from './AuftragsTafel';
import {
  auftragErzeugen, auftragTakt, ketteFaktor, laufAmStart, route, standBereinigen, sterneGesamt, verbuchen, wegLaenge,
  type Art, type Lauf, type Punkt,
} from './auftrag';
import { KEINE_EINGABE, autoAmStart, autoTakt, stickLesen, type Auto, type Eingabe } from './fahren';
import {
  ALLE_MUSCHELN_XP, MUSCHELN, MUSCHEL_XP, aussteigen, autoKaesten, autoRufen, darfAussteigen, darfEinsteigen, fussTakt, muschelBei,
  muschelnBereinigen, verkehrFuerFuss, type Fuss,
} from './fuss';
import { LACKE, WAGEN, neuFrei, wahlBereinigen, type Wahl } from './garage';
import { L, hindernisseNah } from './ort';
import type { Szene } from './szene';
import type { Markierung } from './ziel3d';
import { SPUREN, menschenAmStart, menschenTakt, nahe, verkehrAmStart, verkehrKaesten, verkehrTakt } from './verkehr';

/**
 * Palm Drive — Schleife, Eingaben, Anzeige.
 *
 * Kennt weder Fahrphysik noch three.js. Alles Laufende liegt in Refs und wird direkt ins DOM
 * geschrieben; React rendert nur, wenn sich an der Oberfläche etwas ändert.
 */

const STICK = 62;

/** Nur für Bildschirmfotos — auf einem echten Gerät nie gesetzt. */
type Haken = { auto?: Partial<Auto>; zeit?: 'tag' | 'abend'; halt?: boolean; nachher?: Partial<Auto>; auftrag?: [Art, number]; schritt?: number; fuss?: Partial<Fuss>; wahl?: Wahl };

export function KuestenstadtSeite({ einstellungen, onZurueck }: { einstellungen: Einstellungen; onZurueck: () => void }) {
  const buehne = useRef<HTMLDivElement>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const radar = useRef<HTMLCanvasElement>(null);
  const tacho = useRef<HTMLSpanElement>(null);
  const knubbel = useRef<HTMLDivElement>(null);
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const basis = useRef<HTMLDivElement>(null);
  const szene = useRef<Szene | null>(null);
  const eingabe = useRef<Eingabe>({ ...KEINE_EINGABE });
  const haken = useRef((globalThis as { __kuesteStart?: Haken }).__kuesteStart).current;
  const auto = useRef<Auto>({ ...autoAmStart(), ...haken?.auto });
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState(false);
  const [zeit, setZeit] = useState<'tag' | 'abend'>(haken?.zeit ?? 'tag');
  const [hinweis, setHinweis] = useState(true);
  const zeitRef = useRef(zeit);

  // --- Aufträge: der laufende liegt in einer Ref, React erfährt nur Anfang und Ende ---
  const lauf = useRef<Lauf | null>(null);
  const [stand, setStand] = useState(() => standBereinigen(palmDriveLesen()));
  const standRef = useRef(stand);
  const [muscheln, setMuscheln] = useState<ReadonlySet<number>>(() => new Set(muschelnBereinigen(palmDriveLesen())));
  const muschelRef = useRef(muscheln);
  const [wahl, setWahl] = useState<Wahl>(() => haken?.wahl ?? wahlBereinigen(palmDriveLesen(), sterneGesamt(stand), muscheln.size));
  const wahlRef = useRef(wahl);
  const sichern = useCallback(() => {
    palmDriveSchreiben({ ...standRef.current, muscheln: [...muschelRef.current], garage: wahlRef.current });
  }, []);

  // --- Zu Fuß ---
  const fuss = useRef<Fuss | null>(null);
  const stick = useRef({ x: 0, y: 0 });
  const springen = useRef(false);
  /** Was der Knopf über dem Tacho gerade kann. */
  const [tuer, setTuer] = useState<'aus' | 'ein' | 'rufen' | null>(null);
  const [zuFuss, setZuFuss] = useState(false);
  const [aktiv, setAktiv] = useState<{ art: Art; stufe: number } | null>(null);
  const [tafel, setTafel] = useState<'wahl' | 'ergebnis' | 'garage' | null>(null);
  const [ergebnis, setErgebnis] = useState<{ lauf: Lauf; xp: number; neu: string[] } | null>(null);
  const pause = useRef(false);
  const anzeige = useRef<HTMLParagraphElement>(null);
  const uhr = useRef<HTMLSpanElement>(null);
  const pfeil = useRef<HTMLSpanElement>(null);
  const weit = useRef<HTMLSpanElement>(null);
  const meldung = useRef<HTMLParagraphElement>(null);

  const verkehrRef = useRef<ReturnType<typeof verkehrAmStart>>([]);

  const melden = useCallback((text: string) => {
    const m = meldung.current;
    if (!m) return;
    m.textContent = text;
    m.getAnimations().forEach((a) => a.cancel());
    m.style.fontSize = text.length > 22 ? '1.25rem' : '';
    m.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 1900, fill: 'forwards' });
  }, []);
  const ruhen = useCallback(() => {
    // Ein Finger, der beim Öffnen der Tafel noch lag, darf danach nicht weiter Gas geben.
    finger.current = null;
    eingabe.current = { ...KEINE_EINGABE };
    stick.current = { x: 0, y: 0 };
    if (knubbel.current) knubbel.current.style.transform = '';
    if (basis.current) basis.current.style.transform = '';
  }, []);
  const tafelZeigen = useCallback((t: 'wahl' | 'ergebnis' | 'garage' | null) => {
    pause.current = t !== null;
    ruhen();
    setTafel(t);
  }, [ruhen]);
  const einsteigen = useCallback(() => {
    fuss.current = null;
    setZuFuss(false);
    ruhen();
  }, [ruhen]);
  const starten = useCallback((art: Art, stufe: number) => {
    // Aufträge fährt man: Wer zu Fuß annimmt, sitzt danach im Auto, notfalls einem herbeigerufenen.
    const f = fuss.current;
    if (f && !darfEinsteigen(f, auto.current)) {
      auto.current = autoRufen(f, [...hindernisseNah(f.z, 40), ...verkehrKaesten(verkehrRef.current, f.z)]) ?? auto.current;
    }
    einsteigen();
    lauf.current = laufAmStart(auftragErzeugen(art, stufe, auto.current));
    setAktiv({ art, stufe });
    setHinweis(false);
    tafelZeigen(null);
  }, [einsteigen, tafelZeigen]);
  const abbrechen = () => {
    lauf.current = null;
    setAktiv(null);
  };

  useEffect(() => {
    let weg = false;
    let bild = 0;
    let abmelden = () => {};
    const { sound, reducedMotion } = einstellungen;
    const los = async () => {
      let s: Szene;
      try {
        const { szeneBauen } = await import('./szene');
        // Ein Bild Luft, damit „wird geladen" wirklich zu sehen ist: Der Aufbau rechnet am Stück.
        await new Promise((r) => setTimeout(r, 40));
        if (weg || !leinwand.current) return;
        s = szeneBauen(leinwand.current, reducedMotion, zeitRef.current);
      } catch {
        if (!weg) setFehler(true);
        return;
      }
      szene.current = s;
      s.wagenSetzen(WAGEN[wahlRef.current.wagen]!.art, LACKE[wahlRef.current.lack]!.farbe);
      const messen = () => {
        const k = buehne.current?.getBoundingClientRect();
        if (k && k.width > 0) s.groesseAendern(k.width, k.height);
      };
      messen();
      window.addEventListener('resize', messen);
      abmelden = () => window.removeEventListener('resize', messen);

      let verkehr = verkehrAmStart();
      let menschen = menschenAmStart();
      let letzte = performance.now();
      let radarZeit = 0;
      let marken: Markierung[] = [];
      let pfad: Punkt[] = [];
      if (haken?.auftrag) {
        starten(...haken.auftrag);
        auto.current = { ...auto.current, ...haken.nachher };
        if (lauf.current && haken.schritt) lauf.current = { ...lauf.current, naechstes: haken.schritt, laeuft: true };
      }
      if (haken?.fuss) {
        const f = aussteigen(auto.current, autoKaesten(auto.current));
        if (f) {
          fuss.current = { ...f, ...haken.fuss };
          setZuFuss(true);
        }
      }
      let tuerVorher: 'aus' | 'ein' | 'rufen' | null = null;
      const schritt = (jetzt: number) => {
        if (weg) return;
        const dt = Math.min(0.05, (jetzt - letzte) / 1000);
        letzte = jetzt;
        const vorher = auto.current;
        if (!haken?.halt && !pause.current) {
          const f = fuss.current;
          verkehr = verkehrTakt(verkehr, f ? [vorher, { x: f.x, z: f.z, vz: 0, zuFuss: true }] : vorher, dt);
          verkehrRef.current = verkehr;
          if (f) {
            const leute = menschen.flatMap((m) => {
              const z = nahe(m.z, f.z);
              return Math.abs(z - f.z) < 2 ? [{ x: m.x, z, breite: 0.35, tiefe: 0.35, hoehe: 1.7 }] : [];
            });
            const n = fussTakt(f, { ...stick.current, springen: springen.current }, dt, [
              ...hindernisseNah(f.z), ...verkehrFuerFuss(verkehr, f.z), ...autoKaesten(vorher), ...leute,
            ]);
            springen.current = false;
            fuss.current = n;
            const m = muschelBei(n, muschelRef.current);
            if (m >= 0) {
              const neu = new Set(muschelRef.current).add(m);
              muschelRef.current = neu;
              setMuscheln(neu);
              sichern();
              const alle = neu.size === MUSCHELN.length;
              const p = fortschrittLesen();
              fortschrittSchreiben({ ...p, xp: p.xp + MUSCHEL_XP + (alle ? ALLE_MUSCHELN_XP : 0) });
              if (sound) sfx(alle ? 'stufe' : 'gut', alle ? 0 : Math.min(12, neu.size));
              haptik(alle ? 'jubel' : 'gut');
              melden(alle ? 'Alle Muscheln! Goldlack in der Garage' : `Muschel ${neu.size} von ${MUSCHELN.length}`);
            }
          }
          const a = f ? { ...vorher, vx: 0, vz: 0, v: 0, rutsch: 0, lenk: 0, stoss: 0 } : autoTakt(vorher, eingabe.current, dt, [...hindernisseNah(vorher.z), ...verkehrKaesten(verkehr, vorher.z)]);
          menschen = menschenTakt(menschen, a, dt);
          if (a.stoss > 0.18 && a.stoss > vorher.stoss + 0.1) {
            if (sound) sfx('schlecht', -5);
            haptik('fehler');
          }
          auto.current = a;

          const l = lauf.current;
          if (l) {
            const { lauf: n, ereignis } = auftragTakt(l, a, dt);
            lauf.current = n;
            const ton = (name: Parameters<typeof sfx>[0], h = 0) => sound && sfx(name, h);
            if (ereignis === 'tor') ton('gut', Math.min(12, n.naechstes));
            else if (ereignis === 'geladen') { ton('gut'); melden('3 Kisten geladen'); }
            else if (ereignis === 'abgeliefert') { ton('gut', 5); melden('Abgeliefert!'); }
            else if (ereignis === 'kiste') { ton('schlecht'); melden(n.kisten === 1 ? 'Kiste verloren! Noch 1' : `Kiste verloren! Noch ${n.kisten}`); }
            else if (ereignis === 'kette') { ton('gut', 3); melden(`+${n.punkte - l.punkte}`); }
            else if (ereignis === 'riss') { ton('schlecht'); melden('Kette gerissen'); }
            else if (ereignis === 'ende') {
              const v = verbuchen(standRef.current, n);
              let neu: string[] = [];
              if (n.ausgang === 'geschafft') {
                neu = neuFrei(sterneGesamt(standRef.current), sterneGesamt(v.stand));
                standRef.current = v.stand;
                setStand(v.stand);
                sichern();
                const f = fortschrittLesen();
                fortschrittSchreiben({ ...f, xp: f.xp + v.xp });
                haptik('jubel');
              }
              ton(n.ausgang === 'geschafft' ? 'stufe' : 'ende');
              lauf.current = null;
              setAktiv(null);
              setErgebnis({ lauf: n, xp: v.xp, neu });
              tafelZeigen('ergebnis');
            }
          }
        }

        const l = lauf.current;
        const ziele = l?.auftrag.ziele ?? [];
        const ziel = l ? ziele[l.naechstes] : undefined;
        marken = l && ziel
          ? [ziel, ziele[l.naechstes + 1]].filter((z) => z !== undefined).map((z) => ({
              x: z.x, z: z.z, art: l.auftrag.art === 'rennen' ? 'tor' as const : 'zone' as const,
              // In Durchfahrten und Seitenstraßen steht das Tor quer zur Straße.
              quer: Math.abs(z.x) > 12 && Math.abs(z.x) < 20,
            }))
          : [];
        pfad = ziel ? route(auto.current, ziel) : [];
        s.zeichnen({ auto: auto.current, eingabe: eingabe.current, verkehr, menschen, marken, kisten: l?.auftrag.art === 'lieferung' && l.naechstes > 0 ? l.kisten : 0, fuss: fuss.current, gefunden: muschelRef.current }, pause.current ? 0 : dt);
        if (tacho.current) tacho.current.textContent = String(Math.round(Math.abs(auto.current.v) * 3.6));
        radarZeit += dt;
        if (radarZeit > 0.066) {
          radarZeit = 0;
          const f = fuss.current;
          radarMalen(radar.current, auto.current, verkehr, pfad, f, muschelRef.current);
          const t = f
            ? darfEinsteigen(f, auto.current) ? 'ein' : Math.hypot(f.x - auto.current.x, f.z - auto.current.z) > 14 ? 'rufen' : null
            : !l && darfAussteigen(auto.current) ? 'aus' : null;
          if (t !== tuerVorher) {
            tuerVorher = t;
            setTuer(t);
          }
          if (l) {
            if (uhr.current) {
              const knapp = l.laeuft && l.rest < 10;
              uhr.current.textContent = l.laeuft || l.auftrag.art === 'drift' ? `${l.rest.toFixed(knapp ? 1 : 0)} s` : `${l.auftrag.frist} s`;
              uhr.current.style.color = knapp ? '#ffd23f' : '#ffffff';
            }
            if (anzeige.current) anzeige.current.textContent = auftragsText(l);
            const p = pfad[0];
            if (pfeil.current && weit.current && p) {
              const w = Math.atan2(-(p.x - auto.current.x), -(p.z - auto.current.z)) - auto.current.blick;
              pfeil.current.style.transform = `rotate(${-w}rad)`;
              weit.current.textContent = `${Math.round(wegLaenge(auto.current, pfad))} m`;
            }
          }
        }
        bild = requestAnimationFrame(schritt);
      };
      bild = requestAnimationFrame((j) => {
        letzte = j;
        schritt(j);
        setLaedt(false);
      });
    };
    void los();
    return () => {
      weg = true;
      cancelAnimationFrame(bild);
      abmelden();
      szene.current?.aufraeumen();
      szene.current = null;
    };
  }, [einstellungen, haken, melden, sichern, starten, tafelZeigen]);

  // --- Tastatur (Zugabe für den Rechner) ---
  useEffect(() => {
    const unten = new Set<string>();
    const lesen = () => {
      const h = (...k: string[]) => (k.some((n) => unten.has(n)) ? 1 : 0);
      eingabe.current = {
        lenken: h('arrowright', 'd') - h('arrowleft', 'a'),
        gas: h('arrowup', 'w'),
        bremse: h('arrowdown', 's'),
        handbremse: unten.has(' '),
      };
      stick.current = { x: eingabe.current.lenken, y: eingabe.current.bremse - eingabe.current.gas };
    };
    const TASTEN = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];
    const taste = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!TASTEN.includes(k) || (k === ' ' && e.target instanceof HTMLButtonElement)) return;
      e.preventDefault();
      if (e.type === 'keydown' && k === ' ' && !e.repeat) springen.current = true;
      if (e.type === 'keydown') unten.add(k);
      else unten.delete(k);
      setHinweis(false);
      lesen();
    };
    const los = () => {
      unten.clear();
      lesen();
    };
    window.addEventListener('keydown', taste);
    window.addEventListener('keyup', taste);
    window.addEventListener('blur', los);
    return () => {
      window.removeEventListener('keydown', taste);
      window.removeEventListener('keyup', taste);
      window.removeEventListener('blur', los);
    };
  }, []);

  // --- Stick: entsteht dort, wo der Daumen aufsetzt ---
  const ziehen = useCallback((x: number, y: number) => {
    const f = finger.current;
    if (!f) return;
    const dx = x - f.x;
    const dy = y - f.y;
    const k = Math.min(1, STICK / (Math.hypot(dx, dy) || 1));
    if (knubbel.current) knubbel.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    stick.current = { x: (dx * k) / STICK, y: (dy * k) / STICK };
    Object.assign(eingabe.current, stickLesen((dx * k) / STICK, (dy * k) / STICK));
  }, []);
  const loslassen = useCallback((id: number) => {
    if (finger.current?.id !== id) return;
    finger.current = null;
    stick.current = { x: 0, y: 0 };
    Object.assign(eingabe.current, { lenken: 0, gas: 0, bremse: 0 });
    if (knubbel.current) knubbel.current.style.transform = '';
    if (basis.current) basis.current.style.transform = '';
  }, []);

  const tuerNutzen = () => {
    const a = auto.current;
    const f = fuss.current;
    if (einstellungen.sound) sfx('klick', -4);
    if (!f) {
      const neu = aussteigen(a, [...hindernisseNah(a.z), ...verkehrFuerFuss(verkehrRef.current, a.z), ...autoKaesten(a)]);
      if (!neu) {
        melden('Hier ist kein Platz zum Aussteigen');
        return;
      }
      ruhen();
      fuss.current = neu;
      setZuFuss(true);
      setHinweis(false);
      if (muschelRef.current.size === 0) melden('Such die goldenen Muscheln!');
    } else if (darfEinsteigen(f, a)) einsteigen();
    else {
      const neu = autoRufen(f, [...hindernisseNah(f.z, 40), ...verkehrKaesten(verkehrRef.current, f.z)]);
      if (neu) {
        auto.current = neu;
        melden('Dein Auto steht bereit');
      } else melden('Hier ist kein Platz für dein Auto');
    }
  };
  const umruesten = (w: Wahl) => {
    wahlRef.current = w;
    setWahl(w);
    sichern();
    szene.current?.wagenSetzen(WAGEN[w.wagen]!.art, LACKE[w.lack]!.farbe);
  };

  const umschalten = () => {
    const z = zeit === 'tag' ? 'abend' : 'tag';
    zeitRef.current = z;
    setZeit(z);
    szene.current?.zeitSetzen(z);
  };

  return (
    <div ref={buehne} className="relative min-h-0 flex-1 overflow-hidden bg-black select-none">
      <canvas ref={leinwand} className="absolute inset-0 size-full touch-none" />

      {/* Linke zwei Drittel: Stick */}
      <div
        data-testid="stick"
        className="absolute inset-y-0 left-0 w-2/3 touch-none"
        onPointerDown={(e) => {
          if (finger.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const k = e.currentTarget.getBoundingClientRect();
          finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          if (basis.current) {
            basis.current.style.transform = `translate(${e.clientX - k.left - 24 - STICK}px, ${e.clientY - k.bottom + 28 + STICK}px)`;
          }
          setHinweis(false);
        }}
        onPointerMove={(e) => finger.current?.id === e.pointerId && ziehen(e.clientX, e.clientY)}
        onPointerUp={(e) => loslassen(e.pointerId)}
        onPointerCancel={(e) => loslassen(e.pointerId)}
      >
        <div
          ref={basis}
          className="pointer-events-none absolute bottom-7 left-6 grid place-items-center rounded-full border border-white/40 bg-black/20"
          style={{ width: STICK * 2, height: STICK * 2 }}
        >
          <div ref={knubbel} className="size-14 rounded-full border border-white/60 bg-white/35" />
        </div>
      </div>

      <button
        type="button"
        className="druckbar absolute right-5 bottom-9 grid size-20 touch-none place-items-center rounded-full border border-white/45 bg-black/30 text-sm font-black text-white"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          if (fuss.current) springen.current = true;
          else eingabe.current.handbremse = true;
        }}
        onPointerUp={() => { eingabe.current.handbremse = false; }}
        onPointerCancel={() => { eingabe.current.handbremse = false; }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {zuFuss ? 'Springen' : 'Drift'}
      </button>
      {tuer && !laedt && (
        <button
          type="button"
          onClick={tuerNutzen}
          className="druckbar absolute right-5 bottom-50 min-h-11 rounded-full px-4 text-sm font-black text-white"
          style={{ background: '#12695f', border: '1px solid rgb(255 255 255 / 0.5)' }}
        >
          {{ aus: 'Aussteigen', ein: 'Einsteigen', rufen: 'Auto rufen' }[tuer]}
        </button>
      )}

      <p
        ref={meldung}
        role="status"
        className="pointer-events-none absolute inset-x-4 top-[38%] text-center text-3xl font-black text-white opacity-0"
        style={{ textShadow: '0 2px 10px rgb(0 0 0 / 0.8)' }}
      />

      <div className="pointer-events-none absolute right-5 bottom-32 text-right text-white" style={{ textShadow: '0 1px 5px rgb(0 0 0 / 0.75)' }}>
        {/* Beide bleiben stehen: Der Tacho wird direkt beschrieben, ein Aushängen verlöre die Zahl. */}
        <span hidden={zuFuss}>
          <span ref={tacho} className="block text-4xl leading-none font-black tabular-nums">0</span>
          <span className="text-xs font-bold">km/h</span>
        </span>
        {zuFuss && (
          <>
            <span className="block text-3xl leading-none font-black tabular-nums">{muscheln.size}/{MUSCHELN.length}</span>
            <span className="text-xs font-bold">Muscheln</span>
          </>
        )}
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-3"
        style={{ paddingTop: 'calc(0.6rem + env(safe-area-inset-top))' }}
      >
        <div className="flex min-w-0 flex-col items-start gap-2">
          <button type="button" onClick={onZurueck} className="spielknopf pointer-events-auto text-sm font-medium">
            <span aria-hidden="true">←</span> Zurück
          </button>
          {aktiv ? (
            <>
              <div className="max-w-60 rounded-2xl bg-black/60 px-3 py-2 text-white">
                <div className="flex items-center gap-3">
                  <span ref={uhr} className="text-2xl leading-none font-black tabular-nums" />
                  {aktiv.art !== 'drift' && (
                    <span className="flex items-center gap-1 text-base font-bold tabular-nums">
                      <span ref={pfeil} aria-hidden="true" className="inline-grid size-6 place-items-center">
                        <svg viewBox="0 0 24 24" className="size-6"><path d="M12 2l8 18-8-5-8 5z" fill="#ffb01f" /></svg>
                      </span>
                      <span ref={weit} />
                    </span>
                  )}
                </div>
                <p ref={anzeige} className="mt-1 text-sm leading-snug font-semibold" />
              </div>
              <button type="button" onClick={abbrechen} className="spielknopf pointer-events-auto text-sm font-medium">Abbrechen</button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => tafelZeigen('wahl')}
              className="spielknopf pointer-events-auto text-sm font-black"
              style={{ background: '#ffb01f', color: '#1b1405', borderColor: '#ffb01f' }}
            >
              Aufträge
            </button>
          )}
          {!aktiv && (
            <button type="button" onClick={() => tafelZeigen('garage')} className="spielknopf pointer-events-auto text-sm font-medium">Garage</button>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <canvas ref={radar} width={208} height={208} aria-hidden="true" className="size-26 rounded-full border-2 border-white/70" />
          <button type="button" onClick={umschalten} className="spielknopf pointer-events-auto text-sm font-medium">
            {zeit === 'tag' ? 'Abend' : 'Tag'}
          </button>
        </div>
      </div>

      {tafel === 'wahl' && <AuftragsTafel stand={stand} onStart={starten} onZu={() => tafelZeigen(null)} />}
      {tafel === 'garage' && (
        <GarageTafel sterne={sterneGesamt(stand)} muscheln={muscheln.size} wahl={wahl} onWahl={umruesten} onZu={() => tafelZeigen(null)} />
      )}
      {tafel === 'ergebnis' && ergebnis && (
        <ErgebnisTafel {...ergebnis} stand={stand} onStart={starten} onAlle={() => tafelZeigen('wahl')} onZu={() => tafelZeigen(null)} />
      )}

      {hinweis && !laedt && !tafel && (
        <p className="pointer-events-none absolute inset-x-6 top-48 mx-auto max-w-xs rounded-2xl bg-black/60 px-4 py-3 text-center text-sm font-bold text-white">
          Daumen auflegen und schieben: vor = Gas, seitlich = lenken, zurück = bremsen.
        </p>
      )}

      {laedt && !fehler && (
        <div role="status" className="absolute inset-0 grid place-items-center" style={{ background: 'linear-gradient(180deg, #17304f, #d9764a 78%, #f3b46a)' }}>
          <p className="text-center text-white">
            <span className="block text-4xl font-black">Palm Drive</span>
            <span className="mt-2 block text-sm font-bold">Die Stadt wird aufgebaut …</span>
          </p>
        </div>
      )}
      {fehler && (
        <div className="absolute inset-0 grid place-content-center gap-4 bg-grund p-6 text-center">
          <p className="font-bold">Die Stadt ließ sich nicht aufbauen.</p>
          <button type="button" onClick={onZurueck} className="spielknopf">Zurück</button>
        </div>
      )}
    </div>
  );
}

/** Was gerade zu tun ist, in einem Satz. */
function auftragsText(l: Lauf): string {
  const { auftrag: a, naechstes: n } = l;
  if (a.art === 'drift') {
    if (!l.laeuft) return 'Lenken und Drift drücken. Im Sand rutscht es auch so.';
    const kette = l.kette > 0 ? ` · Kette ${Math.round(l.kette)} (×${ketteFaktor(l.ketteZeit)})` : '';
    const marke = a.marken.find((m) => m > l.punkte);
    return `${l.punkte}${marke ? ` von ${marke}` : ''} Punkten${kette}`;
  }
  if (a.art === 'rennen') return n === 0 ? 'Fahr durch das erste Tor. Dann läuft die Zeit.' : `Tor ${n + 1} von ${a.ziele.length}`;
  const wo = a.ziele[n]?.name ?? '';
  return n === 0 ? `Kisten holen: ${wo}. Im Ring anhalten.` : `Bring sie zu: ${wo} (${n}/${a.ziele.length - 1}) · Kisten ${l.kisten}`;
}

/** Kleine Karte: Fahrtrichtung oben, Meer blau, Straße hell, andere Autos als Punkte, Weg in Bernstein. */
function radarMalen(c: HTMLCanvasElement | null, a: Auto, verkehr: ReturnType<typeof verkehrAmStart>, weg: readonly Punkt[], f: Fuss | null, gefunden: ReadonlySet<number>) {
  const g = c?.getContext('2d');
  if (!c || !g) return;
  const M = 104;
  const mass = f ? 2.1 : 1.5; // Bildpunkte je Meter
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#2b3036';
  g.fillRect(0, 0, 208, 208);
  g.translate(M, M);
  // Zu Fuß steht die Figur in der Mitte und die Blickrichtung der Kamera oben.
  const mx = f ? f.x : a.x;
  const mz = f ? f.z : a.z;
  g.rotate(f ? f.kam : a.blick);
  g.scale(mass, mass);
  g.translate(-mx, -mz);
  const z0 = mz - 110;
  const streifen = (x0: number, x1: number, farbe: string) => {
    g.fillStyle = farbe;
    g.fillRect(x0, z0, x1 - x0, 220);
  };
  streifen(-170, -50, '#2f7f9b');
  streifen(-50, -22.6, '#d9c194');
  streifen(-22.6, -13, '#5d7f45');
  streifen(-9.2, 9.2, '#aeb4b8');
  g.fillStyle = '#aeb4b8';
  for (let q = Math.floor(z0 / 120) * 120; q < z0 + 240; q += 120) g.fillRect(9, q - 7, 120, 14);
  g.fillStyle = '#e8b53a';
  g.fillRect(-0.4, z0, 0.8, 220);
  g.fillStyle = '#1f2327';
  if (weg.length > 0) {
    g.strokeStyle = '#ff8a00';
    g.lineWidth = 4.5;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(a.x, a.z);
    for (const p of weg) g.lineTo(p.x, p.z);
    g.stroke();
    const z = weg[weg.length - 1]!;
    g.fillStyle = '#ffb01f';
    g.beginPath();
    g.arc(z.x, z.z, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1f2327';
  }
  for (const w of verkehr) g.fillRect(SPUREN[w.spur]!.x - 1.3, nahe(w.z, mz) - 2.6, 2.6, 5.2);
  if (f) {
    g.fillStyle = '#ffd23f';
    MUSCHELN.forEach((m, i) => {
      if (gefunden.has(i)) return;
      g.beginPath();
      g.arc(m.x, m.z + Math.round((mz - m.z) / L) * L, 1.9, 0, Math.PI * 2);
      g.fill();
    });
    // Das eigene Auto als weißes Rechteck mit dunklem Rand.
    g.save();
    g.translate(a.x, a.z);
    g.rotate(-a.blick);
    g.fillStyle = '#101316';
    g.fillRect(-2.2, -3.7, 4.4, 7.4);
    g.fillStyle = '#ffffff';
    g.fillRect(-1.4, -2.9, 2.8, 5.8);
    g.restore();
  }
  g.setTransform(1, 0, 0, 1, M, M);
  if (f) g.rotate(f.kam - f.blick);
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#101316';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -13);
  g.lineTo(9, 10);
  g.lineTo(0, 5);
  g.lineTo(-9, 10);
  g.closePath();
  g.stroke();
  g.fill();
}
