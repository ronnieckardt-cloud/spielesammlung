import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useGameLoop } from '../../core/useGameLoop';
import { useInput } from '../../core/useInput';
import { Steuerkreuz } from '../../core/Steuerkreuz';
import { Punktegewinn, usePunktegewinn } from '../../core/Punktegewinn';
import { haptik } from '../../core/haptik';
import { sfx } from '../../core/sfx';
import { saatAus } from '../../core/rng';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import type { GameProps } from '../../core/types';
import { GeisterjagdIcon } from './Icon';
import {
  BEREIT_DAUER,
  FROST_DAUER,
  STARTLEBEN,
  TEMPO_DAUER,
  geistSchrittdauer,
  neuesSpiel,
  richtungEingeben,
  spielerSchrittdauer,
  zeitFortschritt,
} from './logik';
import type { ExtraArt, Richtung, Zustand } from './logik';
import { wischen } from './wischen';
import type { Wisch } from './wischen';
import { EXTRA_FARBEN, EXTRA_NAMEN, ExtraZeichen, Futter, Mauern, wandFarbe } from './Brett';
import { GEIST_FARBEN, PILLE_FARBE } from './farben';
import { Geist, GeistTeile, KRAFTPILLE_PFAD, Spieler } from './figuren';

/** Größte Kachelgröße. Auf schmalen Handys wird kleiner gerechnet, siehe
 *  unten — vorher stand hier eine feste Größe, und 21 Spalten mal 18 Pixel
 *  passten auf einem 375er-Handy nicht mehr in die Breite. */
const MAX_ZELLE_PX = 34;

/** Die Mauern sind schmaler als ihr Feld, die Figuren dürfen deshalb größer sein als eine Kachel. */
const FIGUR_GROESSE = 1.3;

/**
 * Meldet, welche Figuren seit dem letzten Bild um mehr als eine Kachel
 * gesprungen sind. Das passiert nur im Tunnel, wo sie von einer Seite auf
 * die andere wechseln. Für diesen einen Schritt muss die weiche Bewegung
 * aus sein — sonst flitzt die Figur sichtbar quer über das ganze Feld
 * zurück, statt drüben aufzutauchen.
 */
function useSpruenge(figuren: readonly { id: string; x: number; y: number }[]): ReadonlySet<string> {
  const vorher = useRef(new Map<string, { x: number; y: number }>());
  const spruenge = new Set<string>();
  for (const f of figuren) {
    const alt = vorher.current.get(f.id);
    if (alt && (Math.abs(f.x - alt.x) > 1 || Math.abs(f.y - alt.y) > 1)) spruenge.add(f.id);
    vorher.current.set(f.id, { x: f.x, y: f.y });
  }
  return spruenge;
}

/** So lange nach dem letzten Kachelwechsel gilt die Figur noch als laufend. */
const LAUF_NACHLAUF_MS = 280;

/**
 * Meldet, ob der Spieler gerade läuft — also ob er seit kurzem die Kachel
 * gewechselt hat. Ein Schritt dauert je nach Level 110 bis 160 ms, der
 * Nachlauf ist absichtlich etwas länger: Sonst flackerte die Laufanimation
 * zwischen zwei Schritten kurz aus.
 *
 * Steht die Figur an einer Wand, bleibt die Kachel gleich, und nach dem
 * Nachlauf hört sie von selbst auf zu strampeln.
 */
function useLaeuft(x: number, y: number): boolean {
  const letzterWechsel = useRef({ x, y, zeit: Number.NEGATIVE_INFINITY });
  const jetzt = performance.now();
  if (letzterWechsel.current.x !== x || letzterWechsel.current.y !== y) {
    letzterWechsel.current = { x, y, zeit: jetzt };
  }
  return jetzt - letzterWechsel.current.zeit < LAUF_NACHLAUF_MS;
}

/** Geister und Sterne als Deko — feste Liste, kein Zufall. */
const DEKO: readonly DekoTeil[] = [
  { x: 8, y: 12, winkel: -10, verzoegerung: 0, inhalt: <DekoGeist farbe={GEIST_FARBEN[0]!} groesse={40} /> },
  { x: 85, y: 9, winkel: 12, verzoegerung: 0.65, inhalt: <DekoStern groesse={22} /> },
  { x: 87, y: 70, winkel: -6, verzoegerung: 1.25, inhalt: <DekoGeist farbe={GEIST_FARBEN[2]!} groesse={34} /> },
  { x: 4, y: 73, winkel: 8, verzoegerung: 0.4, inhalt: <DekoStern groesse={18} /> },
  { x: 92, y: 41, winkel: 18, verzoegerung: 1.7, inhalt: <DekoStern groesse={14} /> },
  { x: 3, y: 43, winkel: -18, verzoegerung: 0.95, inhalt: <DekoGeist farbe={GEIST_FARBEN[1]!} groesse={28} /> },
];

/** Derselbe Geist wie auf dem Spielfeld — der Startbildschirm hatte ihn
 *  vorher noch einmal von Hand nachgezeichnet, ohne Saum und Wölbung. */
function DekoGeist({ farbe, groesse }: { farbe: string; groesse: number }) {
  return (
    <svg viewBox="0 0 40 40" width={groesse} height={groesse} aria-hidden="true">
      <GeistTeile farbe={farbe} />
    </svg>
  );
}

function DekoStern({ groesse }: { groesse: number }) {
  return (
    <svg viewBox="0 0 24 24" width={groesse} height={groesse} fill={PILLE_FARBE} aria-hidden="true">
      <path d={KRAFTPILLE_PFAD} />
    </svg>
  );
}

const istRichtung = (wert: string): wert is Richtung =>
  wert === 'up' || wert === 'down' || wert === 'left' || wert === 'right';

export function Geisterjagd({ onScore, onGameOver, settings, bestScore, istErsteRunde }: GameProps) {
  // Nach „Nochmal" direkt weiterspielen statt wieder über den
  // Startbildschirm zu gehen — der gehört nur ans Betreten des Spiels.
  const [gestartet, setGestartet] = useState(!istErsteRunde);
  const [z, setZ] = useState<Zustand>(() => ({
    ...neuesSpiel(saatAus('geisterjagd', Date.now())),
    // Nur für Bildschirmfotos gesetzt, nie auf einem echten Gerät.
    ...(globalThis as { __geisterStart?: Partial<Zustand> }).__geisterStart,
  }));
  const pruefstand = globalThis as { __geisterStart?: unknown; __geisterStand?: Zustand };
  if (pruefstand.__geisterStart) pruefstand.__geisterStand = z;
  /** Losgelöst vom Bild: `useInput` liefert hier nur die Tastatur, die Finger gehören `wischen.ts`. */
  const nurTastatur = useRef<HTMLElement>(document.createElement('div'));
  const [meldung, setMeldung] = useState<{ tick: number; text: string; klein: string } | null>(null);
  const bereich = useRef<HTMLDivElement>(null);

  const bewege = useCallback(
    (richtung: Richtung) => setZ((alt) => richtungEingeben(alt, richtung)),
    [],
  );

  useInput(
    (aktion) => {
      if (!istRichtung(aktion)) return;
      bewege(aktion);
    },
    { bereich: nurTastatur, aktiv: gestartet && !z.vorbei },
  );

  // Gewischt wird auf der ganzen Bühne und ohne abzusetzen: Der Finger darf liegen bleiben und abbiegen.
  useEffect(() => {
    const flaeche = bereich.current;
    if (!gestartet || z.vorbei || !flaeche) return;
    let finger: { id: number; w: Wisch } | null = null;
    const ab = (e: PointerEvent) => {
      finger = { id: e.pointerId, w: { x: e.clientX, y: e.clientY, zuletzt: null } };
    };
    const bewegt = (e: PointerEvent) => {
      if (finger?.id !== e.pointerId) return;
      const { wisch, richtung } = wischen(finger.w, e.clientX, e.clientY);
      finger.w = wisch;
      if (richtung) bewege(richtung);
    };
    const auf = (e: PointerEvent) => {
      if (finger?.id === e.pointerId) finger = null;
    };
    flaeche.addEventListener('pointerdown', ab);
    window.addEventListener('pointermove', bewegt);
    window.addEventListener('pointerup', auf);
    window.addEventListener('pointercancel', auf);
    return () => {
      flaeche.removeEventListener('pointerdown', ab);
      window.removeEventListener('pointermove', bewegt);
      window.removeEventListener('pointerup', auf);
      window.removeEventListener('pointercancel', auf);
    };
  }, [gestartet, z.vorbei, bewege]);

  useGameLoop((dt) => setZ((alt) => zeitFortschritt(alt, dt)), {
    fps: 60,
    running: gestartet && !z.vorbei,
  });

  useEffect(() => {
    onScore(z.score);
  }, [z.score, onScore]);

  useEffect(() => {
    const e = z.ereignis;
    if (e.art === 'keins') return;
    // Jeder weitere Geist derselben Kraftpille klingt höher.
    if (e.art === 'geist') sfx('stufe', (z.kette - 1) * 3);
    else if (e.art === 'leben') sfx('schlecht');
    else if (e.art === 'level' || e.art === 'volltreffer') sfx('stufe');
    else sfx('gut');
    if (e.art === 'leben') haptik('fehler');
    if (e.art === 'volltreffer' || e.art === 'level') haptik('jubel');
    const text =
      e.art === 'volltreffer'
        ? { text: 'Volltreffer!', klein: 'Alle vier Geister — Level geschafft' }
        : e.art === 'level'
          ? { text: `Level ${z.level}`, klein: `Geschafft: +${e.punkte}` }
          : e.art === 'schild'
            ? { text: 'Schild zersprungen!', klein: '' }
            : null;
    setMeldung(text && { tick: e.tick, ...text });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.ereignis.tick]);

  useEffect(() => {
    if (!meldung) return;
    const uhr = window.setTimeout(() => setMeldung(null), BEREIT_DAUER * 1000);
    return () => window.clearTimeout(uhr);
  }, [meldung]);

  const pillen = z.kraftpillen.size;
  const vorPillenRef = useRef(pillen);
  useEffect(() => {
    if (pillen < vorPillenRef.current) sfx('gut');
    vorPillenRef.current = pillen;
  }, [pillen]);

  useEffect(() => {
    if (z.vorbei) onGameOver(z.score, z.gewonnen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.vorbei]);

  const { breite, hoehe } = z.labyrinth;

  const spruenge = useSpruenge([
    { id: 'spieler', x: z.spieler.position.x, y: z.spieler.position.y },
    ...z.geister.map((g) => ({ id: `g${g.id}`, x: g.position.x, y: g.position.y })),
  ]);

  const laeuft = useLaeuft(z.spieler.position.x, z.spieler.position.y);

  // Erst ab 50 melden: Jeder eingesammelte Punkt gibt zehn Zähler, ein Popup
  // je Punkt wäre ein Dauerflimmern quer über das Labyrinth. Die Kraftpille
  // (50) und der gefressene Geist (200) sind es dagegen wert — vorher gab es
  // dafür nur einen Ton.
  const gewinn = usePunktegewinn(z.score, 50);

  if (!gestartet) {
    return (
      <Startbildschirm
        titel="Ghost Chase"
        untertitel="Sammle alles ein — und lauf den Geistern davon!"
        bestScore={bestScore}
        verlauf="linear-gradient(160deg, #1e1b4b 0%, #4338ca 45%, #a21caf 100%)"
        deko={DEKO}
        Symbol={GeisterjagdIcon}
        knopfFarbe="#4338ca"
        onStart={() => setGestartet(true)}
      />
    );
  }

  // Alles in Prozent statt in Pixeln: Eine Verschiebung um 100 % ist bei
  // einer kachelgroßen Figur genau eine Kachel — dadurch stimmt die
  // Anordnung bei jeder Feldgröße, ohne dass irgendwo gemessen werden muss.
  const kachel = { width: `${100 / breite}%`, height: `${100 / hoehe}%` };
  /*
   * Eine Figur gleitet **genau so lange, wie ihr Schritt dauert**. Vorher
   * waren es feste 100 ms bei einem Schritt von bis zu 180: gleiten, stehen,
   * gleiten, stehen — das ganze Spiel wirkte ruckelig, obwohl es flüssig lief.
   */
  const ort = (id: string, p: { x: number; y: number }, dauer: number): CSSProperties => ({
    ...kachel,
    transform: `translate(${p.x * 100}%, ${p.y * 100}%)`,
    transition: spruenge.has(id) || z.bereit > 0 ? 'none' : `transform ${Math.round(dauer * 1000)}ms linear`,
  });
  const gross: CSSProperties = { transform: `scale(${FIGUR_GROESSE})` };
  const angst = Math.max(0, ...z.geister.map((g) => (g.modus === 'angst' ? g.angstZeitRest : 0)));
  const leuchten: { art: ExtraArt; anteil: number }[] = [];
  if (z.schild) leuchten.push({ art: 'schild', anteil: 1 });
  if (z.frostRest > 0) leuchten.push({ art: 'frost', anteil: z.frostRest / FROST_DAUER });
  if (z.tempoRest > 0) leuchten.push({ art: 'tempo', anteil: z.tempoRest / TEMPO_DAUER });

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-2 overflow-hidden p-3 spielseite">
      <div className="flex h-8 w-full max-w-md items-center justify-between text-sm font-bold text-white">
        <span>Level {z.level}</span>
        <span className="flex items-center gap-1.5">
          {leuchten.map((l) => (
            <span
              key={l.art}
              className="relative flex items-center gap-1 overflow-hidden rounded-full border py-0.5 pr-2 pl-0.5 text-xs"
              style={{ borderColor: EXTRA_FARBEN[l.art] }}
            >
              <span
                className="absolute inset-y-0 left-0 opacity-30"
                style={{ width: `${l.anteil * 100}%`, backgroundColor: EXTRA_FARBEN[l.art] }}
              />
              <span className="relative size-5"><ExtraZeichen art={l.art} /></span>
              <span className="relative">{EXTRA_NAMEN[l.art]}</span>
            </span>
          ))}
        </span>
        <span className="text-base text-rose-400" aria-label={`${z.leben} von ${STARTLEBEN} Leben`}>
          {'♥'.repeat(z.leben)}
          <span className="opacity-30">{'♥'.repeat(Math.max(0, STARTLEBEN - z.leben))}</span>
        </span>
      </div>

      <div
        ref={bereich}
        className="flex min-h-0 w-full flex-1 touch-none select-none"
      >
        <div className="spielbuehne" style={{ '--spielfarbe': wandFarbe(z.level) } as CSSProperties}>
          <div
            className="spielbrett relative overflow-hidden rounded-xl"
            style={
              {
                maxWidth: breite * MAX_ZELLE_PX,
                '--vz': breite / hoehe,
                background: 'radial-gradient(ellipse at 50% 45%, #1a1d3a 0%, #0c0e1f 75%)',
              } as CSSProperties
            }
            role="img"
            aria-label={`Labyrinth, Level ${z.level}, ${z.leben} Leben, ${z.score} Punkte.${z.vorbei ? ' Spiel vorbei.' : ''}`}
          >
            <Mauern labyrinth={z.labyrinth} level={z.level} />
            <Futter labyrinth={z.labyrinth} punkte={z.punkte} kraftpillen={z.kraftpillen} />

            {z.extra && (
              <div className="absolute" style={{ ...ort('extra', z.extra.position, 0), opacity: z.extra.rest < 2 ? 0.55 : 1 }}>
                <div className="pulsiert" style={gross}><ExtraZeichen art={z.extra.art} /></div>
              </div>
            )}

            <div className="absolute" style={ort('spieler', z.spieler.position, spielerSchrittdauer(z))}>
              <div className="relative" style={gross}>
                {(z.schild || z.schonRest > 0) && (
                  <span
                    className="absolute -inset-[12%] rounded-full border-2"
                    style={{ borderColor: EXTRA_FARBEN.schild, borderStyle: z.schild ? 'solid' : 'dashed', backgroundColor: 'rgba(74,222,128,0.16)' }}
                  />
                )}
                <Spieler richtung={z.spieler.richtung} laeuft={laeuft && !settings.reducedMotion && !z.vorbei} />
              </div>
            </div>

            {z.geister.map((g) => (
              <div key={g.id} className="absolute" style={ort(`g${g.id}`, g.position, geistSchrittdauer(z, g))}>
                <div className="relative" style={{ ...gross, opacity: g.wartet > 0 ? 0.6 : 1 }}>
                  <Geist
                    modus={g.modus}
                    farbe={GEIST_FARBEN[g.id]!}
                    richtung={g.richtung}
                    blinkt={g.modus === 'angst' && g.angstZeitRest < 2 && Math.floor(g.angstZeitRest * 3) % 2 === 0}
                  />
                  {z.frostRest > 0 && g.modus !== 'augen' && (
                    <span className="absolute inset-0 rounded-md border border-sky-100/80 bg-sky-200/45" />
                  )}
                </div>
              </div>
            ))}

            <Punktegewinn gewinn={gewinn} />

            {/* Wie lange die Geister noch zu fangen sind. */}
            {angst > 0 && (
              <div className="absolute inset-x-[6%] top-[0.6%] h-1 overflow-hidden rounded-full bg-black/50">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, angst * 12.5)}%`, backgroundColor: PILLE_FARBE }} />
              </div>
            )}

            {(z.bereit > 0 || meldung) && !z.vorbei && (
              <div className="pointer-events-none absolute inset-x-0 top-[57%] flex justify-center">
                <div className="rounded-xl bg-black/75 px-4 py-1.5 text-center font-black text-white">
                  <div className="text-lg leading-tight">{meldung?.text ?? 'Bereit?'}</div>
                  {meldung?.klein && <div className="text-xs font-bold text-amber-300">{meldung.klein}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Steuerkreuz onRichtung={bewege} aktiv={!z.vorbei} kompakt />

      <p className="nur-bei-platz max-w-sm text-center text-xs text-gedaempft">
        Wische und lass den Finger liegen — so biegst du ab, ohne abzusetzen. Nach einem großen Stern kannst du
        die Geister fangen: 200, 400, 800. Alle vier auf einmal schaffen das ganze Level!
      </p>
    </div>
  );
}
