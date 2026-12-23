import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Kulisse } from '../../core/Kulisse';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import { haptik } from '../../core/haptik';
import {
  GRUNDPUNKTE, SPALTEN, STUFEN, ZEILEN, aufgeben, einwerfen, einwurfZeile, kannZurueck, neuesSpiel, zurueck,
} from './logik';
import type { Spieler, Stufe, Zustand } from './logik';
import { GEGNERARTEN, besterZug } from './gegner';
import { Gesicht } from './Gesicht';
import type { Laune } from './Gesicht';
import { DropFourIcon } from './Icon';

/** Wie lange der Computer „nachdenkt", bevor sein Stein fällt. */
const BEDENKZEIT_MS = 520;

const FARBE: Record<Spieler, string> = {
  0: '#38bdf8', // Mensch — kalt
  1: '#fb923c', // Computer — warm
};
const FARBE_DUNKEL: Record<Spieler, string> = { 0: '#0369a1', 1: '#c2410c' };

/** Wie lange die fertige Partie noch zu sehen ist, bevor der Abschluss darüberliegt. */
const SCHLUSS_MS = 1500;

/**
 * Ein Spielstein.
 *
 * Mensch und Computer unterscheiden sich in **Farbe und Form** — der Mensch
 * hat einen Kreis, der Computer eine Raute. Farbe allein reicht nicht: Ein
 * Spiel, in dem man ständig „wem gehört dieser Stein?" beantworten muss,
 * wäre sonst für farbfehlsichtige Spieler kaum spielbar.
 */
function Stein({ wer, faellt, siegt, blass, umrandet, fallhoehe }: {
  wer: Spieler; faellt: boolean; siegt: boolean; blass: boolean; umrandet: boolean; fallhoehe: number;
}) {
  return (
    <span
      className={`grid size-full place-items-center rounded-full ${faellt ? 'stein-faellt' : ''} ${siegt ? 'siegerstein' : ''}`}
      style={
        {
          background: `radial-gradient(circle at 34% 28%, ${FARBE[wer]}, ${FARBE_DUNKEL[wer]})`,
          boxShadow: `${umrandet ? '0 0 0 3px #ffffff, ' : ''}inset 0 -2px 4px rgba(0,0,0,0.35), inset 0 2px 3px rgba(255,255,255,0.4)`,
          opacity: blass ? 0.35 : 1,
          transition: 'opacity 300ms',
          '--fallhoehe': `${fallhoehe}%`,
        } as CSSProperties
      }
    >
      {wer === 0 ? (
        <span className="block size-1/3 rounded-full bg-white/45" />
      ) : (
        <span className="block size-1/3 rotate-45 bg-white/45" />
      )}
    </span>
  );
}

/** Titelbild — Vorlage ist der Blockblitz-Startbildschirm. */
function Startbildschirm({
  bestScore,
  onStart,
}: {
  bestScore: number;
  onStart: (stufe: Stufe) => void;
}) {
  const naechster = STUFEN.find((s) => bestScore < GRUNDPUNKTE[s]);
  return (
    <div
      className="relative flex flex-1 flex-col items-center overflow-y-auto p-4 text-center"
      style={{ background: 'linear-gradient(160deg, #0369a1 0%, #4338ca 50%, #7c2d12 100%)' }}
    >
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-4">
        <div className="flex items-center gap-4 text-left">
          <DropFourIcon className="size-20 shrink-0 rounded-[1.4rem] shadow-2xl" />
          <div>
            <h1
              className="text-4xl leading-none font-black tracking-tight text-white"
              style={{ textShadow: '0 4px 0 rgba(0,0,0,0.28), 0 10px 24px rgba(0,0,0,0.4)' }}
            >
              Drop Four
            </h1>
            <p className="mt-2 text-sm font-semibold text-white/85">
              {bestScore > 0 ? `🏆 Beste Punktzahl: ${bestScore}` : 'Vier in einer Reihe. Gegen wen?'}
            </p>
          </div>
        </div>

        {/* Der Gegner wird hier gewählt und nicht im Spiel: Mitten in einer
            Partie umzuschalten würde die Punktewertung sinnlos machen. */}
        <div className="grid w-full grid-cols-2 gap-2">
          {STUFEN.map((s) => {
            const art = GEGNERARTEN[s];
            // Jeder Sieg bringt mehr als alle Siege gegen Schwächere, die
            // Bestleistung sagt also, wen man schon geschlagen hat.
            const geschlagen = bestScore >= GRUNDPUNKTE[s];
            return (
              <button
                key={s}
                type="button"
                autoFocus={s === naechster}
                onClick={() => onStart(s)}
                className={`druckbar relative flex flex-col items-center rounded-2xl bg-white p-2 shadow-xl ${
                  s === naechster ? 'ring-4 ring-amber-300' : ''
                }`}
              >
                <Gesicht stufe={s} laune={geschlagen ? 'traurig' : 'ruhig'} className="size-14" />
                <span className="mt-1 text-base leading-tight font-extrabold text-slate-900">{art.name}</span>
                <span className="mt-0.5 text-xs leading-tight font-medium text-slate-600">{art.spruch}</span>
                {geschlagen && (
                  <span className="absolute top-1.5 right-1.5 rounded-full bg-emerald-700 px-1.5 text-xs font-bold text-white">
                    ✓<span className="sr-only"> geschlagen</span>
                  </span>
                )}
                {s === naechster && (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-amber-300 px-1.5 text-xs font-bold text-slate-900">
                    Nächster
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Die zuletzt gewählte Stufe.
 *
 * **Modulweit, nicht im Zustand** — „Nochmal" hängt das Spiel per
 * `key={runde}` komplett neu ein, jeder Zustand darin ist danach weg.
 * Vorher stand hier fest `'mittel'`: Wer auf „Schwer" spielte und
 * „Nochmal" tippte, saß wieder auf Mittel, und die Stufenwahl war für
 * den Rest der Sitzung unerreichbar. Dieselbe Lösung wie in Even Cut und
 * Flow Link, wo sie sich bewährt hat.
 */
let zuletztGewaehlteStufe: Stufe = 'winzig';

/** `__viererStart` ist nur für Bildschirmfotos gesetzt, auf einem echten Gerät nie. */
function anfang(stufe: Stufe): Zustand {
  return { ...neuesSpiel(stufe), ...(globalThis as { __viererStart?: Partial<Zustand> }).__viererStart };
}

export function DropFour({ onScore, onGameOver, settings, bestScore, istErsteRunde }: GameProps) {
  const [stufe, setStufe] = useState<Stufe | null>(
    istErsteRunde ? null : zuletztGewaehlteStufe,
  );
  const [z, setZ] = useState<Zustand>(() => anfang(zuletztGewaehlteStufe));

  /**
   * Welche Spalte gerade **vorgemerkt** ist — noch nicht eingeworfen.
   *
   * Rückmeldung von Ronni: „Manchmal ist's schon aus, obwohl ich's da gar
   * nicht hinsetzen wollte. Es müsste erst vorher eine Bestätigung geben."
   * Genau das war der Fehler: Ein Antippen warf sofort ein. Auf einem Handy
   * trifft ein Daumen leicht die Nachbarspalte, und in einem Spiel, in dem
   * **ein** Fehlzug die Partie entscheidet, ist ein Vertipper das Ende —
   * ohne dass man je die Absicht hatte, dorthin zu setzen.
   *
   * Jetzt in zwei Schritten: Der erste Tipp merkt die Spalte vor und zeigt
   * den Stein als Schatten im Zielloch, der zweite auf **dieselbe** Spalte
   * wirft ein. Ein Tipp auf eine andere Spalte verschiebt nur die Vormerkung
   * — man kann also beliebig oft danebentippen, ohne etwas zu verlieren.
   *
   * Bewusst kein eigener „Einwerfen"-Knopf: Der läge weit weg von der
   * Spalte, und man müsste zwischen Brett und Knopf hin und her schauen.
   */
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);

  /**
   * Gilt, wenn der Finger über mehrere Spalten gezogen hat: Er **wählt** dann nur.
   * Kommt er zur Ausgangsspalte zurück, meldet der Browser trotzdem ein Antippen —
   * ohne diesen Merker fiele der Stein, obwohl man noch am Aussuchen war.
   */
  const zug = useRef<{ start: number; gezogen: boolean } | null>(null);
  const spalteUnter = (e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(SPALTEN - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * SPALTEN)));
  };
  const beiZiehen = (e: ReactPointerEvent<HTMLElement>) => {
    if (!zug.current || z.amZug !== 0 || z.vorbei || z.letzteChance) return;
    const x = spalteUnter(e);
    if (!zug.current.gezogen && x === zug.current.start) return;
    zug.current.gezogen = true;
    if (x === gewaehlt || einwurfZeile(z.feld, x) === null) return;
    setGewaehlt(x);
    sfx('klick');
  };

  const beiSpalte = useCallback(
    (x: number) => {
      if (zug.current?.gezogen) return;
      // Nur wenn der Mensch am Zug ist — sonst könnte man dem Computer
      // dazwischenfunken, solange er „nachdenkt".
      if (z.amZug !== 0 || z.vorbei || z.letzteChance) return;
      // Zwei verschiedene Töne: Vormerken klingt tiefer als Einwerfen.
      sfx('klick', gewaehlt === x ? 5 : 0);
      if (gewaehlt === x) {
        setGewaehlt(null);
        setZ((alt) => (alt.amZug === 0 ? einwerfen(alt, x) : alt));
      } else setGewaehlt(x);
    },
    [gewaehlt, z.amZug, z.vorbei, z.letzteChance],
  );

  const beiZurueck = () => {
    sfx('klick', -4);
    setZ(zurueck);
  };

  // Die Vormerkung gilt immer nur für den eigenen Zug. Sobald der Computer
  // dran ist oder die Partie vorbei ist, ist sie hinfällig — sonst stünde
  // nach seinem Zug noch ein Schatten in einer Spalte, die man vor zwei
  // Zügen einmal angetippt hat.
  useEffect(() => {
    if (z.amZug !== 0 || z.vorbei) setGewaehlt(null);
  }, [z.amZug, z.vorbei]);

  // Der Computer zieht nach einer kurzen Bedenkzeit. Ohne die käme sein
  // Stein im selben Augenblick wie der eigene an, und man sähe gar nicht,
  // dass überhaupt jemand geantwortet hat.
  const zugZaehlerRef = useRef(0);
  useEffect(() => {
    if (stufe === null || z.vorbei || z.letzteChance || z.amZug !== 1) return;
    zugZaehlerRef.current += 1;
    const saat = zugZaehlerRef.current;
    const uhr = window.setTimeout(() => {
      setZ((alt) => {
        if (alt.vorbei || alt.letzteChance || alt.amZug !== 1) return alt;
        const x = besterZug(alt.feld, 1, alt.stufe, saat);
        return x === null ? alt : einwerfen(alt, x);
      });
    }, BEDENKZEIT_MS);
    return () => window.clearTimeout(uhr);
  }, [stufe, z.amZug, z.vorbei, z.letzteChance, z.feld]);

  useEffect(() => {
    onScore(z.punkte);
  }, [z.punkte, onScore]);

  const vorLetzterRef = useRef(z.letzter);
  useEffect(() => {
    if (z.letzter !== vorLetzterRef.current && z.letzter) sfx('klick');
    vorLetzterRef.current = z.letzter;
  }, [z.letzter]);

  useEffect(() => {
    if (z.letzteChance) haptik('fehler');
  }, [z.letzteChance]);

  useEffect(() => {
    if (!z.vorbei) return;
    sfx(z.gewinner === 0 ? 'stufe' : 'ende');
    // Nach einem Sieg wartet der Nächste; wer verliert, bekommt Revanche.
    if (z.gewinner === 0) {
      zuletztGewaehlteStufe = STUFEN[Math.min(STUFEN.length - 1, STUFEN.indexOf(z.stufe) + 1)]!;
    }
    // Die Viererreihe muss man erst einmal **sehen**. Vorher lag das Rundenende
    // im selben Augenblick darüber, und man wusste nicht, woran man verloren hat.
    const uhr = window.setTimeout(() => onGameOver(z.punkte, z.gewinner === 0), SCHLUSS_MS);
    return () => window.clearTimeout(uhr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.vorbei]);

  if (stufe === null) {
    return (
      <Startbildschirm
        bestScore={bestScore}
        onStart={(gewaehlt) => {
          // Auch für das nächste „Nochmal" merken.
          zuletztGewaehlteStufe = gewaehlt;
          setStufe(gewaehlt);
          setZ(anfang(gewaehlt));
        }}
      />
    );
  }

  const siegerZellen = new Set((z.gewinnlinie ?? []).map((p) => `${p.x},${p.y}`));
  const gegner = GEGNERARTEN[z.stufe].name;
  const NAME: Record<Spieler, string> = { 0: 'Du', 1: gegner };
  const laune: Laune =
    z.letzteChance || (z.vorbei && z.gewinner === 1) ? 'froh' : z.vorbei && z.gewinner === 0 ? 'traurig' : z.amZug === 1 ? 'denkt' : 'ruhig';
  // Umstellen nur, solange noch kein Stein liegt. Mitten in der Partie
  // wäre die Wertung sinnlos — direkt nach „Nochmal" ist es dagegen genau
  // der Moment, in dem man die Stufe wechseln will.
  const darfStufeWechseln = z.zuege === 0 && !z.vorbei;

  return (
    <div className="spielseite mit-kulisse flex min-h-0 flex-1 flex-col items-center gap-2 overflow-hidden p-3">
      <Kulisse art="zirkus" />
      {/* Feste Höhe: Was hier steht, wechselt ständig — das Brett darf dabei nicht springen. */}
      <div className="flex h-14 w-full max-w-md items-center gap-3">
        <Gesicht stufe={z.stufe} laune={laune} className="size-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-base leading-tight font-bold">{gegner}</p>
          <p aria-live="polite" className="text-sm leading-tight text-gedaempft">
            {z.letzteChance
              ? 'hat vier in einer Reihe!'
              : z.vorbei
                ? z.unentschieden
                  ? 'Unentschieden!'
                  : z.gewinner === 0
                    ? 'gibt sich geschlagen!'
                    : 'hat gewonnen.'
                : z.amZug === 1
                  ? 'überlegt …'
                  : z.zuege === 0
                    ? 'wartet. Du fängst an.'
                    : 'wartet auf dich.'}
          </p>
        </div>
        {darfStufeWechseln ? (
          <button type="button" onClick={() => setStufe(null)} className="spielknopf shrink-0 text-sm">
            Gegner
          </button>
        ) : (
          !z.vorbei && (
            <button
              type="button"
              disabled={!kannZurueck(z)}
              onClick={beiZurueck}
              className="spielknopf shrink-0 text-sm"
              // Inline, weil `.spielknopf` die Tailwind-Farben überstimmt.
              style={z.letzteChance ? { backgroundColor: '#fbbf24', borderColor: '#fde68a', color: '#1c1917' } : undefined}
              aria-label={`Rückgängig, noch ${z.joker}`}
            >
              ↶ Rückgängig
            </button>
          )
        )}
      </div>

      <div className="spielbuehne">
        {/*
          Eine Spalte ist **ein** Knopf über die ganze Bretthöhe, die Löcher
          darin sind nur noch Anzeige. Vorher war jedes der 42 Löcher ein
          eigener Knopf: Auf einem 375 Pixel breiten iPhone war ein Loch
          damit rund 42 Pixel breit — unter Apples Mindestmaß — und
          zwischen zwei Spalten lagen 6 Pixel, auf denen ein Tipp gar
          nichts auslöste, ohne jede Rückmeldung.

          Deshalb liegt der Spaltenabstand jetzt **innen** im Knopf
          (`p-[3px]`) statt als `gap` zwischen den Knöpfen: Optisch ändert
          sich nichts, aber die Spaltenknöpfe stoßen lückenlos aneinander
          und sind rund 48 Pixel breit. Nebenbei sind es sieben statt 42
          Anlaufpunkte für die Tabulatortaste.
        */}
        <div
          className="spielbrett grid touch-none rounded-2xl p-2"
          style={
            {
              gridTemplateColumns: `repeat(${SPALTEN}, minmax(0, 1fr))`,
              gridTemplateRows: 'minmax(0, 1fr)',
              '--vz': SPALTEN / ZEILEN,
              background: 'linear-gradient(165deg, #1e3a8a, #172554)',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.14), inset 0 -3px 0 rgba(0,0,0,0.3)',
            } as CSSProperties
          }
          onPointerDown={(e) => {
            zug.current = { start: spalteUnter(e), gezogen: false };
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) beiZiehen(e);
          }}
          role="group"
          aria-label={`Drop Four gegen ${gegner}. ${z.vorbei ? 'Partie beendet.' : `${NAME[z.amZug]} am Zug.`}`}
        >
          {Array.from({ length: SPALTEN }, (_, x) => {
            const landung = einwurfZeile(z.feld, x);
            const spielbar = !z.vorbei && !z.letzteChance && z.amZug === 0 && landung !== null;
            // Von unten nach oben vorlesen — so, wie die Steine liegen.
            const belegung = Array.from({ length: ZEILEN }, (_, y) => z.feld[ZEILEN - 1 - y]![x])
              .filter((wer): wer is Spieler => wer !== null)
              .map((wer) => NAME[wer]);

            return (
              <button
                key={x}
                type="button"
                disabled={!spielbar}
                onClick={() => beiSpalte(x)}
                aria-label={
                  landung === null
                    ? `Spalte ${x + 1} ist voll`
                    : `Spalte ${x + 1}, ${
                        belegung.length === 0 ? 'leer' : `von unten: ${belegung.join(', ')}`
                      }. ${gewaehlt === x ? 'Ausgewählt — nochmal antippen zum Einwerfen.' : 'Antippen zum Auswählen.'}`
                }
                className={`group flex flex-col gap-1.5 rounded-2xl p-[3px] transition-colors disabled:cursor-default enabled:active:bg-white/10 ${
                  gewaehlt === x ? 'bg-white/10 ring-2 ring-fokus' : ''
                }`}
              >
                {Array.from({ length: ZEILEN }, (_, y) => {
                  const wer = z.feld[y]![x];
                  const istLetzter = z.letzter?.x === x && z.letzter?.y === y;
                  // Fallweg in Prozent der eigenen Höhe: von ganz oben bis hierher.
                  const fallhoehe = -(y + 1) * 100 - 40;

                  return (
                    <span
                      key={y}
                      className="grid min-h-0 flex-1 place-items-center rounded-full bg-[#0b1226] p-[7%]"
                    >
                      {wer !== null ? (
                        <Stein
                          wer={wer}
                          faellt={istLetzter && !settings.reducedMotion}
                          blass={siegerZellen.size > 0 && !siegerZellen.has(`${x},${y}`)}
                          umrandet={siegerZellen.has(`${x},${y}`)}
                          siegt={siegerZellen.has(`${x},${y}`) && !settings.reducedMotion}
                          fallhoehe={fallhoehe}
                        />
                      ) : (
                        // Schattenstein im Zielloch: zeigt vor dem Loslassen,
                        // wo der Stein landet. Er hängt an der Spalte, nicht
                        // am Loch — angetippt wird ja die ganze Spalte.
                        spielbar &&
                        y === landung && (
                          <span
                            aria-hidden="true"
                            /* Vorgemerkt = deutlich sichtbar und pulsierend;
                               sonst nur der alte Schwebe-Schatten für Maus
                               und Tastatur. Auf dem Handy gibt es kein
                               Schweben, dort ist die Vormerkung die einzige
                               Vorschau — deshalb muss sie kräftig sein. */
                            className={
                              gewaehlt === x
                                ? 'pointer-events-none block size-full animate-pulse rounded-full opacity-75'
                                : 'pointer-events-none block size-full rounded-full opacity-0 transition-opacity group-hover:opacity-40 group-focus-visible:opacity-40 group-active:opacity-70'
                            }
                            style={{
                              background: `radial-gradient(circle at 34% 28%, ${FARBE[0]}, ${FARBE_DUNKEL[0]})`,
                            }}
                          />
                        )
                      )}
                    </span>
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dieselbe Höhe mit und ohne letzte Chance, damit das Brett stehen bleibt. */}
      <div className="grid min-h-12 w-full max-w-md place-items-center">
        {z.letzteChance ? (
          <div className="flex w-full items-center justify-between gap-3">
            <p className="text-sm font-semibold">Einmal darfst du deinen letzten Zug zurücknehmen.</p>
            <button type="button" onClick={() => setZ(aufgeben)} className="spielknopf shrink-0 text-sm">
              Aufgeben
            </button>
          </div>
        ) : (
          <p className="hinweis">
            Spalte antippen oder über das Brett ziehen, dann noch einmal antippen zum Einwerfen.
          </p>
        )}
      </div>

      {settings.reducedMotion && <span className="sr-only">Animationen sind reduziert.</span>}
    </div>
  );
}
