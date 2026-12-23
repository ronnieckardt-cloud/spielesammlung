import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { sfx } from '../../core/sfx';
import type { AndersAufgabe, Zelle } from './anders';
import { reihenfolge } from './felder';
import type { FelderAufgabe, ReiheAufgabe } from './felder';

/**
 * Die drei Aufgaben zum Antippen im Bild. Jede führt ihre Eingabe selbst und meldet über
 * `onFertig` nur das Ergebnis; nach dem Ergebnis zeigt sie, was richtig gewesen wäre.
 */

const RICHTIG = '#22c55e';
const FALSCH = '#ef4444';

/**
 * So breit, dass das Raster samt Überschrift in die Bühne passt. `cqh` ist die Höhe der Bühne
 * (sie ist ein Größen-Container) — auf einem kurzen Handy wären sonst die unteren Reihen weg.
 */
const breite = (verhaeltnis: number) => `min(100%, 26rem, calc((100cqh - 5rem) * ${verhaeltnis.toFixed(3)}))`;

/** Bildausschnitt mit der Figur in der Mitte — sonst verriete schon ihre Lage, welche anders ist. */
function mittig(figur: readonly Zelle[]): string {
  const mitte = (werte: number[]) => (Math.min(...werte) + Math.max(...werte) + 1) / 2;
  return `${mitte(figur.map((z) => z[0])) - 2} ${mitte(figur.map((z) => z[1])) - 2} 4 4`;
}

export function AndersAnzeige({
  aufgabe,
  onFertig,
}: {
  aufgabe: AndersAufgabe;
  onFertig: (richtig: boolean) => void;
}) {
  const [wahl, setWahl] = useState<number | null>(null);
  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${aufgabe.spalten}, 1fr)`, width: breite((aufgabe.spalten ** 2) / aufgabe.figuren.length) }}
    >
      {aufgabe.figuren.map((figur, i) => {
        const ist = wahl !== null && i === aufgabe.anders;
        const daneben = wahl === i && !ist;
        const rahmen: CSSProperties | undefined = ist
          ? { borderColor: RICHTIG, backgroundColor: `${RICHTIG}26` }
          : daneben
            ? { borderColor: FALSCH, backgroundColor: `${FALSCH}26` }
            : undefined;
        return (
          <button
            key={i}
            type="button"
            disabled={wahl !== null}
            aria-label={`Figur ${i + 1}${ist ? ', diese ist anders' : ''}`}
            onClick={() => {
              setWahl(i);
              onFertig(i === aufgabe.anders);
            }}
            className={`relative aspect-square rounded-xl border-2 border-rand bg-flaeche enabled:active:scale-95 ${ist ? 'antwort-richtig' : daneben ? 'antwort-falsch' : ''}`}
            style={{ ...rahmen, opacity: wahl !== null && !ist && !daneben ? 0.5 : 1 }}
          >
            <svg viewBox={mittig(figur)} className="size-full" aria-hidden="true">
              {figur.map(([x, y]) => (
                <rect key={`${x}${y}`} x={x} y={y} width={1.02} height={1.02} fill="#a78bfa" stroke="#6d28d9" strokeWidth={0.08} />
              ))}
            </svg>
            {(ist || daneben) && (
              <span aria-hidden="true" className="absolute top-0.5 right-1.5 text-sm font-black" style={{ color: ist ? RICHTIG : FALSCH }}>
                {ist ? '✓' : '✗'}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function FelderAnzeige({
  aufgabe,
  onBereit,
  onFertig,
}: {
  aufgabe: FelderAufgabe;
  onBereit: () => void;
  onFertig: (richtig: boolean) => void;
}) {
  const [phase, setPhase] = useState<'zeigen' | 'eingabe' | 'fertig'>('zeigen');
  const [getippt, setGetippt] = useState<readonly number[]>([]);

  useEffect(() => {
    const uhr = window.setTimeout(() => {
      setPhase('eingabe');
      onBereit();
    }, aufgabe.zeigenMs);
    return () => window.clearTimeout(uhr);
    // Die Aufgabe wechselt nur zusammen mit dem `key`, siehe Gehirnjogging.tsx.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tippen = (feld: number) => {
    if (phase !== 'eingabe' || getippt.includes(feld)) return;
    const neu = [...getippt, feld];
    setGetippt(neu);
    const stimmt = aufgabe.leuchtet.includes(feld);
    if (stimmt && neu.length < aufgabe.leuchtet.length) {
      sfx('klick');
      return;
    }
    setPhase('fertig');
    onFertig(stimmt);
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <h2 className="min-h-7 text-center text-lg font-bold" aria-live="polite">
        {phase === 'zeigen'
          ? `Merk dir diese ${aufgabe.leuchtet.length} Felder`
          : phase === 'eingabe'
            ? `Welche waren es? Noch ${aufgabe.leuchtet.length - getippt.length}`
            : 'Diese waren es'}
      </h2>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${aufgabe.seite}, 1fr)`, width: breite(1) }}
      >
        {Array.from({ length: aufgabe.seite ** 2 }, (_, i) => {
          const leuchtet = aufgabe.leuchtet.includes(i);
          const angetippt = getippt.includes(i);
          const an = phase === 'zeigen' ? leuchtet : angetippt && leuchtet;
          const daneben = angetippt && !leuchtet;
          const verpasst = phase === 'fertig' && leuchtet && !angetippt;
          return (
            <button
              key={i}
              type="button"
              disabled={phase !== 'eingabe'}
              onClick={() => tippen(i)}
              aria-label={`Feld ${i + 1}${an ? ', leuchtet' : daneben ? ', falsch' : verpasst ? ', hat gefehlt' : ''}`}
              className={`grid aspect-square place-items-center rounded-xl border-2 text-xl font-black transition-[background-color] duration-100 ${daneben ? 'antwort-falsch' : ''}`}
              style={{
                backgroundColor: an ? '#facc15' : daneben ? `${FALSCH}40` : 'var(--color-flaeche)',
                borderColor: an ? '#fef08a' : daneben ? FALSCH : verpasst ? '#facc15' : 'var(--color-rand)',
                borderStyle: verpasst ? 'dashed' : 'solid',
                color: an ? '#713f12' : daneben ? FALSCH : '#facc15',
              }}
            >
              {an ? '★' : daneben ? '✗' : verpasst ? '☆' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ReiheAnzeige({
  aufgabe,
  onFertig,
}: {
  aufgabe: ReiheAufgabe;
  onFertig: (richtig: boolean) => void;
}) {
  const richtig = useRef(reihenfolge(aufgabe)).current;
  const [stand, setStand] = useState(0);
  const [daneben, setDaneben] = useState<number | null>(null);
  const fertig = daneben !== null || stand === richtig.length;

  const tippen = (i: number) => {
    if (fertig) return;
    if (richtig[stand] !== i) {
      setDaneben(i);
      onFertig(false);
      return;
    }
    setStand(stand + 1);
    if (stand + 1 === richtig.length) onFertig(true);
    else sfx('klick', stand);
  };

  return (
    <div className="grid grid-cols-3 gap-2" style={{ width: 'min(100%, 26rem)' }}>
      {aufgabe.tafeln.map(({ text }, i) => {
        const platz = richtig.indexOf(i);
        const erledigt = platz < stand;
        const dran = daneben !== null && platz === stand;
        return (
          <button
            key={i}
            type="button"
            disabled={fertig || erledigt}
            onClick={() => tippen(i)}
            className={`relative rounded-xl border-2 bg-flaeche py-5 text-xl font-bold tabular-nums enabled:active:scale-95 [@media(max-height:620px)]:py-3 ${daneben === i ? 'antwort-falsch' : ''}`}
            style={{
              borderColor: daneben === i ? FALSCH : erledigt || dran ? RICHTIG : 'var(--color-rand)',
              opacity: erledigt ? 0.45 : 1,
            }}
          >
            {text}
            {(erledigt || fertig) && (
              <span className="absolute top-0.5 right-1.5 text-xs font-bold text-gedaempft">{platz + 1}.</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
