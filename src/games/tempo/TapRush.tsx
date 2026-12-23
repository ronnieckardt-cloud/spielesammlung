import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { Kulisse } from '../../core/Kulisse';
import { haptik } from '../../core/haptik';
import { useGameLoop } from '../../core/useGameLoop';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import {
  DAUERN,
  GLOCKE,
  bewertung,
  neuerRekord,
  neuesSpiel,
  punkte,
  rekordTipps,
  rest,
  stufeFuerTempo,
  takt,
  tempo,
  tippen,
  turmhoehe,
  vorsprung,
} from './logik';
import type { Stufe, Zustand } from './logik';
import { TempoIcon } from './Icon';
import { Buzzer, Lukas } from './Lukas';

/**
 * Tap Rush — so oft wie möglich tippen.
 *
 * Ronnis Idee, samt Farbverlauf: „Am Anfang rot, umso mehr du tippst wird's
 * grün, hellblau ist schon gut, und Regenbogen heißt übelst schnell."
 *
 * Gerechnet wird in `logik.ts`, hier steht nur die Anzeige. Das Tempo kommt
 * aus einem gleitenden Fenster über die letzten 1,2 Sekunden — die Farbe
 * reagiert dadurch sofort, ohne bei jedem einzelnen Tipp zu zappeln.
 */

/** Der Grund je Stufe. Der Regenbogen kommt aus `index.css`. */
const HINTERGRUND: Record<Exclude<Stufe, 'regenbogen'>, string> = {
  rot: 'linear-gradient(160deg, #7f1d1d 0%, #b91c1c 55%, #ef4444 100%)',
  gruen: 'linear-gradient(160deg, #14532d 0%, #15803d 55%, #4ade80 100%)',
  blau: 'linear-gradient(160deg, #0c4a6e 0%, #0284c7 55%, #7dd3fc 100%)',
};

/**
 * Die Farbe der großen Zahl — sie steigt mit, Ronnis ausdrücklicher Wunsch:
 * „der Score kann dann die Farben wechseln, umso höher man wird."
 *
 * Nicht dieselbe Farbe wie der Grund dahinter: Sonst verschwände die Zahl
 * genau dann, wenn man am schnellsten ist. Stattdessen wird sie mit jeder
 * Stufe **heller und wärmer**, und auf der höchsten selbst zum Regenbogen
 * (siehe `.tempo-zahl-regenbogen` in `index.css`).
 */
const ZAHLFARBE: Record<Exclude<Stufe, 'regenbogen'>, string> = {
  rot: '#fee2e2',
  gruen: '#fef08a',
  blau: '#ffffff',
};

/** Was in der Mitte steht, solange man tippt. */
const STUFENTEXT: Record<Stufe, string> = {
  rot: 'Schneller!',
  gruen: 'Weiter so!',
  blau: 'Sehr schnell!',
  regenbogen: 'REGENBOGEN!',
};

/** Titelbild mit der Zeitwahl — Vorlage ist der Drop-Four-Startbildschirm. */
function Startbildschirm({
  bestScore,
  onStart,
}: {
  bestScore: number;
  onStart: (dauer: number) => void;
}) {
  return (
    <div
      className="mit-kulisse flex flex-1 flex-col items-center justify-center gap-5 overflow-y-auto p-6 text-center"
    >
      <Kulisse art="zirkus" />
      <TempoIcon className="size-28 rounded-[2rem] shadow-2xl" />

      <div>
        <h1
          className="text-5xl leading-none font-black tracking-tight text-white"
          style={{ textShadow: '0 4px 0 rgba(0,0,0,0.22), 0 10px 24px rgba(0,0,0,0.35)' }}
        >
          Tap Rush
        </h1>
        <p className="mt-3 text-sm font-semibold text-white/85">
          {bestScore > 0 ? `🏆 Beste Punktzahl: ${bestScore}` : 'Wie schnell bist du wirklich?'}
        </p>
      </div>

      <div className="w-full max-w-xs">
        <p className="mb-2 text-sm font-bold text-white/90">Wie lange?</p>
        <div className="grid grid-cols-2 gap-2.5">
          {DAUERN.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onStart(d)}
              className="rounded-2xl px-4 py-4 text-xl font-black text-white transition-transform active:scale-95"
              style={{ background: 'linear-gradient(180deg, #ff6b7d, #d11a3a)', boxShadow: '0 5px 0 #7d0b20, inset 0 2px 0 rgba(255,255,255,0.45)' }}
            >
              {d < 60 ? `${d} Sek.` : '1 Minute'}
            </button>
          ))}
        </div>
        {/* Der Satz muss sein: Ohne ihn wirkt es, als lohne sich immer die
            längste Runde. */}
        <p className="hinweis mt-4 text-sm">
          Alle vier zählen gleich: Es geht ums Tempo.
        </p>
      </div>
    </div>
  );
}

/**
 * Die zuletzt gewählte Rundenlänge.
 *
 * **Modulweit, nicht im Zustand** — „Nochmal" hängt das Spiel per
 * `key={runde}` komplett neu ein. Vorher standen hier fest zehn Sekunden:
 * Wer eine Minute wählte und „Nochmal" tippte, bekam zehn Sekunden, und
 * die Auswahl war für den Rest der Sitzung weg. Gerade hier wiegt das
 * schwer — die Rundenlänge **ist** die Spielentscheidung.
 */
let zuletztGewaehlteDauer: number = DAUERN[1]!;

/**
 * Was ein Tipp auslöst: die Kappe sinkt ein, unter dem Finger geht ein Ring auf und ein „+1" fliegt hoch. Direkt ins DOM
 * und nicht über React: Bei zehn Tipps je Sekunde liefen sonst ständig mehrere Elemente durch den Abgleich.
 */
function treffer(feld: HTMLElement, x: number, y: number) {
  const kappe = feld.querySelector('[data-kappe]');
  kappe?.getAnimations().forEach((a) => a.cancel());
  kappe?.animate([{ transform: 'translateY(26px)' }, { transform: 'translateY(0)' }], { duration: 130, easing: 'ease-out' });
  const kasten = feld.getBoundingClientRect();
  const teil = (stil: string, text: string, von: Keyframe, bis: Keyframe, dauer: number) => {
    const el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');
    el.textContent = text;
    el.style.cssText = `position:absolute;left:${x - kasten.left - 45}px;top:${y - kasten.top - 45}px;width:90px;height:90px;pointer-events:none;${stil}`;
    feld.append(el);
    el.animate([von, bis], { duration: dauer, easing: 'ease-out' }).onfinish = () => el.remove();
  };
  teil('border-radius:50%;border:5px solid #fff', '', { transform: 'scale(0.4)', opacity: 0.75 }, { transform: 'scale(1.5)', opacity: 0 }, 380);
  // Abwechselnd nach links und rechts, sonst liegen die Zahlen bei schnellem Tippen genau übereinander.
  seite = -seite;
  teil('text-align:center;font-weight:900;font-size:28px;color:#fff', '+1', { transform: 'translate(0,-10px)', opacity: 1 }, { transform: `translate(${seite * 34}px,-95px)`, opacity: 0 }, 520);
}
let seite = 1;

/** So lange steht das Ergebnis auf dem Feld. Ein Finger, der noch tippt, träfe sonst die Knöpfe des Rundenendes. */
const FINALE_MS = 1500;

export function TapRush({ onScore, onGameOver, settings, bestScore, istErsteRunde }: GameProps) {
  const [dauer, setDauer] = useState<number | null>(
    istErsteRunde ? null : zuletztGewaehlteDauer,
  );
  const [z, setZ] = useState<Zustand>(() => neuesSpiel(zuletztGewaehlteDauer));
  const endeRef = useRef(onGameOver);
  endeRef.current = onGameOver;
  /** Wie oft die Glocke schon geläutet hat — als Zähler, damit jedes Läuten die Bewegung neu startet. */
  const [glocke, setGlocke] = useState(0);

  useGameLoop((dt) => setZ((alt) => takt(alt, dt)), {
    fps: 60,
    running: dauer !== null && !z.vorbei,
  });

  /** Ein Tipp — von woher auch immer er kommt. */
  const antippen = useCallback(() => {
    setZ((alt) => {
      const neu = tippen(alt);
      if (neu !== alt) sfx('klick', Math.min(12, Math.round(tempo(neu))));
      return neu;
    });
  }, []);

  const beiZeiger = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      // Beim Berühren, nicht beim Loslassen — bei einem Tempospiel ist alles
      // andere spürbar träge, und man könnte durch Halten schummeln.
      e.preventDefault();
      antippen();
      if (!settings.reducedMotion) treffer(e.currentTarget, e.clientX, e.clientY);
    },
    [antippen, settings.reducedMotion],
  );

  /**
   * Dasselbe mit der Tastatur.
   *
   * Muss sein: Ein Knopf schickt bei Leertaste und Enter von sich aus nur
   * ein `click`-Ereignis, nie ein `pointerdown` — das Feld ließ sich also
   * anfokussieren und tat dann nichts. Ein `onClick` ohne Prüfung wäre der
   * falsche Weg: Mit Maus käme jeder Tipp doppelt, weil auf `pointerdown`
   * ohnehin noch ein `click` folgt. `preventDefault` unterdrückt hier auch
   * gleich den Klick, den die Taste sonst auslösen würde — der Tipp zählt
   * also genau einmal.
   */
  const beiTaste = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      // Vor der Wiederholungsprüfung: Sonst scrollt die gehaltene Leertaste
      // die Seite, während man denkt, man tippe.
      e.preventDefault();
      // Wer die Taste hält, tippt sonst mit der Tastenwiederholung des
      // Systems — gleichmäßig schnell, ohne einen Finger zu bewegen.
      if (e.repeat) return;
      antippen();
    },
    [antippen],
  );

  /**
   * Klicks, die **nicht** von einem Zeiger kommen: Bedienhilfen wie
   * VoiceOver schicken beim Doppeltippen einen nackten `click` ohne
   * `pointerdown` und ohne `keydown` (`detail === 0`). Dieselbe Stelle wie
   * in Block Burst. Für Maus und Finger passiert hier nichts, weil deren
   * `click` immer `detail >= 1` hat — der Tipp käme sonst doppelt.
   */
  const beiKlick = useCallback(
    (e: ReactMouseEvent<HTMLButtonElement>) => {
      if (e.detail === 0) antippen();
    },
    [antippen],
  );

  useEffect(() => {
    onScore(punkte(z.tipps, z.dauer));
  }, [z.tipps, z.dauer, onScore]);

  useEffect(() => {
    if (!z.vorbei) return;
    sfx('ende');
    const uhr = window.setTimeout(() => endeRef.current(punkte(z.tipps, z.dauer)), FINALE_MS);
    return () => window.clearTimeout(uhr);
  }, [z.vorbei, z.tipps, z.dauer]);

  // Die letzten drei Sekunden zählt ein Ton herunter: Beim schnellen Tippen schaut niemand auf die Uhr.
  const sekunden = Math.ceil(rest(z));
  const endspurt = z.laeuft && !z.vorbei && sekunden <= 3;
  useEffect(() => {
    if (endspurt) sfx('gut', 3 - sekunden);
  }, [endspurt, sekunden]);

  // Die Glocke läutet beim Anschlagen und erst wieder, wenn die Scheibe dazwischen deutlich gefallen ist.
  const scharf = useRef(true);
  useEffect(() => {
    if (z.spitze < GLOCKE) return;
    const t = tempo(z);
    if (scharf.current && t >= GLOCKE) {
      scharf.current = false;
      setGlocke((n) => n + 1);
      sfx('stufe', 7);
      haptik('jubel');
    } else if (t < GLOCKE - 1.5) scharf.current = true;
  }, [z]);

  if (dauer === null) {
    return (
      <Startbildschirm
        bestScore={bestScore}
        onStart={(gewaehlt) => {
          // Auch für das nächste „Nochmal" merken.
          zuletztGewaehlteDauer = gewaehlt;
          setDauer(gewaehlt);
          setZ(neuesSpiel(gewaehlt));
        }}
      />
    );
  }

  const jetzt = tempo(z);
  // Nach dem Schluss zählt der Schnitt der ganzen Runde, nicht das Tempo der letzten Sekunde.
  const stufe = stufeFuerTempo(z.vorbei ? z.tipps / z.dauer : jetzt);
  const marke = rekordTipps(bestScore, z.dauer);
  const vorn = vorsprung(z, bestScore);
  const rekord = z.vorbei && neuerRekord(z.tipps, z.dauer, bestScore);
  const restZeit = rest(z);
  const anteil = z.dauer > 0 ? restZeit / z.dauer : 0;

  const text = rekord ? 'Neuer Rekord!' : z.vorbei ? bewertung(stufe) : z.laeuft ? STUFENTEXT[stufe] : 'Los geht’s!';

  return (
    <div className="spielseite mit-kulisse flex min-h-0 flex-1 flex-col items-center gap-2 px-3 pt-2">
      <Kulisse art="zirkus" />

      {/* Die Restzeit als Zahl und als Balken, ohne Blinken. */}
      <div className="flex w-full max-w-xl items-center gap-3 rounded-2xl bg-black/75 px-3 py-2 font-black tabular-nums">
        <span className="w-16 text-lg leading-none">{(z.laeuft ? restZeit : z.dauer).toFixed(1)} s</span>
        <div className="h-4 flex-1 overflow-hidden rounded-full border-2 border-white/70 bg-black/50">
          <div
            className="h-full w-full origin-left rounded-full"
            style={{ transform: `scaleX(${anteil})`, background: endspurt ? '#ff5a5a' : 'linear-gradient(180deg, #ffe27a, #f59e0b)' }}
          />
        </div>
        <span className="text-sm leading-none">{punkte(z.tipps, z.dauer)} Punkte</span>
      </div>

      <button
        type="button"
        onPointerDown={beiZeiger}
        onKeyDown={beiTaste}
        onClick={beiKlick}
        // Damit die Leertaste sofort zieht: Ohne das läge der Fokus nach der Zeitwahl im Nichts. Für Finger und Maus
        // ändert sich nichts, der Fokusrahmen kommt nur über `:focus-visible`.
        autoFocus
        disabled={z.vorbei}
        aria-label={`Zum Tippen, mit der Tastatur die Leertaste. ${z.tipps} Tipps, ${jetzt.toFixed(1)} pro Sekunde.${
          marke > 0 && z.laeuft ? ` ${Math.abs(vorn)} Tipps ${vorn >= 0 ? 'vor' : 'hinter'} dem Rekord-Tempo.` : ''
        }`}
        className={`spielbrett-rahmen relative flex min-h-0 w-full max-w-xl flex-1 touch-none items-stretch gap-1 overflow-hidden p-3 select-none ${
          stufe === 'regenbogen' ? 'tempo-regenbogen' : ''
        }`}
        style={
          {
            background: stufe === 'regenbogen' ? undefined : HINTERGRUND[stufe],
            // Weicher Übergang zwischen den Stufen: nur ein Farbwechsel, kein Hell und Dunkel.
            transition: settings.reducedMotion ? undefined : 'background 0.4s ease-out',
          } as CSSProperties
        }
      >
        <span className="flex h-full w-[30%] max-w-40 shrink-0 items-center justify-center">
          <Lukas hoehe={turmhoehe(z.vorbei ? 0 : jetzt)} spitze={turmhoehe(z.spitze)} rekord={marke > 0 ? turmhoehe(marke / z.dauer) : 0} glocke={glocke} ruhig={settings.reducedMotion} />
        </span>
        <span className="flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-2">
          <span
            className={`tempo-zahl leading-none font-black tabular-nums ${stufe === 'regenbogen' ? 'tempo-zahl-regenbogen' : ''}`}
            style={
              stufe === 'regenbogen'
                ? { textShadow: 'none' }
                : { color: ZAHLFARBE[stufe], textShadow: '0 4px 0 rgba(0,0,0,0.3), 0 12px 30px rgba(0,0,0,0.45)', transition: settings.reducedMotion ? undefined : 'color 0.4s ease-out' }
            }
          >
            {z.tipps}
          </span>
          <span className="text-center text-xl leading-tight font-black text-white">{text}</span>
          {/* Vor dem ersten Tipp, was zu schlagen ist, danach der Abstand zum Rekord. Pfeil und Zahl, nicht nur Farbe. */}
          <span className="min-h-7 rounded-full bg-black/55 px-3 py-1 text-sm font-bold text-white tabular-nums empty:invisible" aria-live="off">
            {z.vorbei
              ? `Spitze: ${z.spitze.toFixed(1)} pro Sekunde`
              : z.laeuft
                ? marke > 0
                  ? `${vorn >= 0 ? '▲ +' : '▼ −'}${Math.abs(vorn)} zum Rekord`
                  : `${jetzt.toFixed(1)} pro Sekunde`
                : marke > 0
                  ? `Rekord: ${marke} in ${z.dauer} s`
                  : `${z.dauer} Sekunden Zeit`}
          </span>
          <span className="flex min-h-0 w-full max-h-56 flex-1 items-center justify-center">
            <Buzzer stufe={stufe} />
          </span>
        </span>
        {endspurt && (
          <span key={sekunden} aria-hidden="true" className="tempo-endspurt">{sekunden}</span>
        )}
      </button>

      <p className="hinweis nur-bei-platz">{z.laeuft ? 'Triff die Glocke!' : 'Tipp irgendwo aufs Feld. Die Uhr startet mit dem ersten Tipp.'}</p>
    </div>
  );
}
