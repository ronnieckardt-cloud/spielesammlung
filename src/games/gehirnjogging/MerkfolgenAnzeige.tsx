import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../core/sfx';
import { merkfolgeTippen } from './merkfolgen';
import type { MerkfolgenAufgabe } from './merkfolgen';

/** Eigene Farben und eigenes Layout (Raster, nicht die klassische Vierteil-Scheibe). */
const KACHELN: readonly { name: string; farbe: string; zeichen: string }[] = [
  { name: 'Blau', farbe: '#3b82f6', zeichen: '●' },
  { name: 'Grün', farbe: '#22c55e', zeichen: '▲' },
  { name: 'Gelb', farbe: '#eab308', zeichen: '■' },
  { name: 'Rot', farbe: '#ef4444', zeichen: '◆' },
  { name: 'Lila', farbe: '#a855f7', zeichen: '★' },
  { name: 'Türkis', farbe: '#14b8a6', zeichen: '✚' },
];

const ZEIGE_DAUER_MS = 550;
const PAUSE_DAUER_MS = 200;

type Phase = 'zeigen' | 'eingabe' | 'fertig';

export function MerkfolgenAnzeige({
  aufgabe,
  onBereit,
  onFertig,
}: {
  aufgabe: MerkfolgenAufgabe;
  /** Ab jetzt ist man selbst dran — hier beginnt der Zeitbalken. */
  onBereit: () => void;
  onFertig: (richtig: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>('zeigen');
  const [zeigeIndex, setZeigeIndex] = useState(-1);
  const [eingabe, setEingabe] = useState<readonly number[]>([]);
  const [letzterTipp, setLetzterTipp] = useState<{ index: number; richtig: boolean } | null>(null);
  const fertigGemeldet = useRef(false);

  // Folge automatisch der Reihe nach vorführen, dann zur Eingabe wechseln.
  useEffect(() => {
    // Gleich lang auch bei „weniger Bewegung": Das hier ist keine Verzierung, sondern die
    // Aufgabe. Mit den früheren 120 ms je Kachel war sie dort nicht zu schaffen.
    const schrittDauer = ZEIGE_DAUER_MS;
    const pause = PAUSE_DAUER_MS;
    let abgebrochen = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    function naechsterSchritt(i: number) {
      if (abgebrochen) return;
      if (i >= aufgabe.folge.length) {
        setZeigeIndex(-1);
        setPhase('eingabe');
        onBereit();
        return;
      }
      setZeigeIndex(i);
      timeoutId = setTimeout(() => {
        if (abgebrochen) return;
        setZeigeIndex(-1);
        timeoutId = setTimeout(() => naechsterSchritt(i + 1), pause);
      }, schrittDauer);
    }
    timeoutId = setTimeout(() => naechsterSchritt(0), pause);

    return () => {
      abgebrochen = true;
      clearTimeout(timeoutId);
    };
    // aufgabe.folge steht schon durch die Remount-Konvention (key={level-index}) fest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const beiTipp = (kachelIndex: number) => {
    if (phase !== 'eingabe') return;
    const { eingabe: neueEingabe, ergebnis } = merkfolgeTippen(aufgabe, eingabe, kachelIndex);
    setEingabe(neueEingabe);
    setLetzterTipp({ index: kachelIndex, richtig: ergebnis !== 'falsch' });
    // Nur der Zwischenton gehört hierher. Den Schlusston — 'gut' oder
    // 'schlecht' — spielt `onFertig` in Gehirnjogging.tsx. Vorher taten es
    // bei einem falschen Tipp beide im selben Moment, und zwei gleiche Wellen
    // übereinander sind doppelt so laut (`sfx` entprellt nicht, es legt bei
    // jedem Aufruf neue Oszillatoren an).
    if (ergebnis === 'lauft') sfx('klick');
    if (ergebnis !== 'lauft' && !fertigGemeldet.current) {
      fertigGemeldet.current = true;
      setPhase('fertig');
      onFertig(ergebnis === 'richtig');
    }
  };

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3">
      <h2 className="min-h-7 text-center text-lg font-bold" aria-live="polite">
        {phase === 'zeigen' && 'Schau zu und merk dir die Folge'}
        {phase === 'eingabe' && `Jetzt nachtippen (${eingabe.length} / ${aufgabe.folge.length})`}
        {phase === 'fertig' && (letzterTipp?.richtig === false ? 'Leider falsch' : 'Richtig!')}
      </h2>

      <div className="grid grid-cols-3 gap-3">
        {KACHELN.map((k, i) => {
          const leuchtet = phase === 'zeigen' && zeigeIndex >= 0 && aufgabe.folge[zeigeIndex] === i;
          const istLetzterTipp = letzterTipp?.index === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => beiTipp(i)}
              disabled={phase !== 'eingabe'}
              aria-label={k.name}
              // `enabled:`, damit das Zusammendrücken nur in der
              // Eingabe-Phase greift — während der Vorführung sind die
              // Kacheln abgeschaltet, und dort gehört die Größe der
              // leuchtenden Kachel (`scale(1.12)` weiter unten).
              /* **Nicht `transition-all`, und 100 statt 150 ms.** `all` schließt
                 `scale` mit ein, die Antipp-Stauchung federte dadurch
                 150 ms hin und 150 ms zurück — auf einem Handy ist das
                 laut `.spielknopf` in `index.css` der Unterschied
                 zwischen „reagiert" und „hängt". Aufgezählt statt `all`
                 aus demselben Grund wie bei den Antwortknöpfen: Ein
                 Übergang auf `scale` überschreibt die Keyframes, die
                 dieselbe Eigenschaft bewegen. */
              className="size-24 rounded-2xl border-4 text-3xl text-white/80 [@media(max-height:620px)]:size-17 transition-[background-color,border-color,opacity] duration-100 enabled:active:scale-95 disabled:cursor-default"
              style={{
                backgroundColor: k.farbe,
                borderColor: istLetzterTipp ? (letzterTipp?.richtig ? '#22c55e' : '#ef4444') : 'transparent',
                opacity: phase !== 'zeigen' || leuchtet ? 1 : 0.4,
                transform: leuchtet ? 'scale(1.12)' : 'scale(1)',
                // Die vorgeführte Kachel wurde bisher nur um 8 % größer und
                // etwas heller — das ist die Kernmechanik dieses
                // Aufgabentyps und wirkte dafür viel zu lasch. Jetzt kommt
                // ein weißer Ring und deutlich mehr Helligkeit dazu.
                //
                // Als reiner Übergang, nicht als Keyframe-Animation: Unter
                // `.ruhig` entfällt dann nur die Überblendung, der Zustand
                // selbst bleibt richtig. Eine Kachel je 750 ms sind rund
                // 1,3 Hz und immer nur eine kleine Fläche — deutlich unter
                // der Grenze, ab der Blinken unangenehm wird.
                boxShadow: leuchtet ? `0 0 0 6px rgba(255,255,255,0.9), 0 0 18px ${k.farbe}` : undefined,
                filter: leuchtet ? 'brightness(1.6)' : undefined,
              }}
            >
              <span aria-hidden="true">{k.zeichen}</span>
            </button>
          );
        })}
      </div>

      {phase === 'fertig' && (
        <div className="flex items-center gap-2 text-xs text-gedaempft">
          <span>So war es:</span>
          <div className="flex gap-1">
            {aufgabe.folge.map((wert, i) => (
              <span
                key={i}
                aria-label={KACHELN[wert]!.name}
                className="grid size-5 place-items-center rounded text-[0.7rem] text-white"
                style={{ backgroundColor: KACHELN[wert]!.farbe }}
              >
                {KACHELN[wert]!.zeichen}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
