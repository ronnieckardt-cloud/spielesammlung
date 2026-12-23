import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Kulisse } from '../../core/Kulisse';
import { Punktegewinn, usePunktegewinn } from '../../core/Punktegewinn';
import { levelstand } from '../../core/levelstand';
import { sfx } from '../../core/sfx';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import type { GameProps } from '../../core/types';
import { GehirnjoggingIcon } from './Icon';
import { AndersAnzeige, FelderAnzeige, ReiheAnzeige } from './BildAufgaben';
import { ZEIT, aufgabeAbschliessen, naechsteAufgabe, neuesLevel } from './logik';
import type { Aufgabe, Zustand } from './logik';
import { MerkfolgenAnzeige } from './MerkfolgenAnzeige';
import { ZahlAntworten } from './ZahlAntworten';

/**
 * Welche Levelnummer als Nächstes drankommt.
 *
 * Der Baustein hält den Stand für die Sitzung (damit „Nochmal" weiterzählt)
 * **und** überträgt ihn beim ersten Betreten aus dem Speicher der Hülle.
 * Vorher war das eine nackte Modul-Variable — die überlebte kein Schließen
 * der App, und man fing jedes Mal bei Level 1 an.
 */
const levelStand = levelstand();

/** So lange bleibt eine richtig gelöste Aufgabe stehen, bevor die nächste kommt. */
const WEITER_MS = 750;

/** Was zu tun ist — als Frage über der Aufgabe. */
function frage(a: Aufgabe): string | null {
  switch (a.art) {
    case 'kopfrechnen':
      return 'Wie viel ist das?';
    case 'zeichen':
      return 'Welches Zeichen fehlt?';
    case 'muster':
      return 'Welche Zahl kommt als Nächstes?';
    case 'anders':
      return a.daten.gedreht ? 'Alle sind gedreht. Welche ist gespiegelt?' : 'Welche Figur ist anders?';
    case 'reihe':
      return a.daten.abwaerts ? 'Antippen von groß nach klein' : 'Antippen von klein nach groß';
    default:
      return null; // Merk-Aufgaben sagen selbst an, was gerade dran ist.
  }
}

/** Der Satz nach einer falschen Antwort. Bei den Bildaufgaben zeigt es das Bild selbst. */
function aufloesung(a: Aufgabe): string {
  if (a.art === 'kopfrechnen') return `${minus(a.daten.text)} = ${a.daten.antworten[a.daten.richtig]}`;
  if (a.art === 'zeichen') return `${a.daten.links} ${a.daten.antworten[a.daten.richtig]} ${a.daten.rechts}`;
  if (a.art === 'muster') return a.daten.erklaerung;
  if (a.art === 'anders') return 'Die grün umrandete war es.';
  if (a.art === 'reihe') return 'Die kleinen Zahlen zeigen die richtige Reihenfolge.';
  return 'Beim nächsten Mal klappt es!';
}

/** Ein Bindestrich ist als Rechenzeichen zu kurz und leicht zu übersehen. */
const minus = (text: string) => text.replace(' - ', ' − ');

/** Rechenzeichen als Deko — feste Liste, kein Zufall. */
const DEKO: readonly DekoTeil[] = [
  { x: 9, y: 12, winkel: -12, verzoegerung: 0, inhalt: <Zeichen text="+" groesse={34} /> },
  { x: 85, y: 10, winkel: 14, verzoegerung: 0.6, inhalt: <Zeichen text="×" groesse={28} /> },
  { x: 87, y: 71, winkel: -8, verzoegerung: 1.2, inhalt: <Zeichen text="−" groesse={38} /> },
  { x: 5, y: 74, winkel: 10, verzoegerung: 0.35, inhalt: <Zeichen text="÷" groesse={30} /> },
  { x: 92, y: 42, winkel: 20, verzoegerung: 1.65, inhalt: <Zeichen text="=" groesse={24} /> },
  { x: 3, y: 44, winkel: -20, verzoegerung: 0.9, inhalt: <Zeichen text="?" groesse={32} /> },
];

function Zeichen({ text, groesse }: { text: string; groesse: number }) {
  return (
    <span
      aria-hidden="true"
      className="block font-black text-white/45"
      style={{ fontSize: groesse, lineHeight: 1 }}
    >
      {text}
    </span>
  );
}

export function Gehirnjogging({
  onScore,
  onGameOver,
  settings,
  bestScore,
  istErsteRunde,
  level: festesLevel,
  startLevel,
  onLevel,
}: GameProps) {
  /*
   * Setzt den Sitzungsstand **und** meldet ihn der Hülle, die ihn ablegt.
   * Vorher stand hier nur die Zuweisung an eine Modul-Variable — die war
   * beim Schließen der App weg, und Florian fing jedes Mal bei Level 1 an.
   *
   * Im Duell (`festesLevel` gesetzt) ruft die Hülle nichts auf: Ein
   * vorgegebenes Level ist kein Fortschritt und darf den echten Stand
   * nicht überschreiben.
   */
  const meldeLevel = (n: number) => {
    levelStand.setzen(n);
    onLevel?.(n);
  };
  // Nach „Nochmal" (= nächstes Level) direkt weiterspielen — der
  // Startbildschirm gehört nur ans Betreten des Spiels.
  const [gestartet, setGestartet] = useState(!istErsteRunde);
  const [z, setZ] = useState<Zustand>(() => neuesLevel(festesLevel ?? (globalThis as { __brainLevel?: number }).__brainLevel ?? levelStand.anfang(startLevel)));
  // Nur für Kopfrechnen/Muster: welche der vier Zahlen wurde angeklickt.
  // Merk-Folgen führt seine Eingabe selbst, siehe MerkfolgenAnzeige.
  const [ausgewaehlt, setAusgewaehlt] = useState<number | null>(null);
  // Das „+N" über dem Aufgabenbereich. Ohne das war die Serie nur an der
  // Zahl in der Kopfzeile abzulesen, die man beim Antworten nicht ansieht.
  const gewinn = usePunktegewinn(z.punkte);

  useEffect(() => {
    onScore(z.punkte);
  }, [z.punkte, onScore]);

  useEffect(() => {
    if (z.vorbei) {
      sfx(z.verlauf.every(Boolean) ? 'stufe' : 'ende');
      if (festesLevel === undefined) meldeLevel(z.level + 1);
      onGameOver(z.punkte);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.vorbei]);

  // Auswahl zurücksetzen, sobald eine neue Aufgabe drankommt — auch beim
  // Levelwechsel, der den Index wieder auf 0 setzen kann, ohne dass sich
  // der Index selbst ändert.
  useEffect(() => {
    setAusgewaehlt(null);
  }, [z.index, z.level]);

  /*
   * Der Zeitbalken: reine CSS-Bewegung, gerechnet wird nur beim Antworten. `null` heißt, dass
   * er noch nicht läuft — bei den Merk-Aufgaben erst, wenn die Vorführung zu Ende ist.
   */
  const startRef = useRef<number | null>(null);
  const [uhrLaeuft, setUhrLaeuft] = useState(false);
  const uhrStarten = useCallback(() => {
    startRef.current = performance.now();
    setUhrLaeuft(true);
  }, []);
  const art = z.aufgaben[z.index]?.art;
  useEffect(() => {
    startRef.current = null;
    setUhrLaeuft(false);
    if (gestartet && art !== 'merkfolgen' && art !== 'felder') uhrStarten();
  }, [gestartet, z.level, z.index, art, uhrStarten]);

  const beiErgebnis = useCallback(
    (richtig: boolean) => {
      // Doppelte Meldungen verwerfen, bevor ein Ton läuft.
      if (z.ergebnis !== null || z.vorbei || !art) return;
      const sekunden = startRef.current === null ? 0 : (performance.now() - startRef.current) / 1000;
      // Der Ton klettert mit der Serie. `z.serie` ist die Serie vor dieser Antwort.
      if (richtig) sfx('gut', Math.min(12, z.serie * 2));
      else sfx('schlecht');
      setZ(aufgabeAbschliessen(z, richtig, 1 - sekunden / ZEIT[art]));
    },
    [z, art],
  );

  const beiZahlAntwort = (index: 0 | 1 | 2 | 3, richtigIndex: 0 | 1 | 2 | 3) => {
    setAusgewaehlt(index);
    beiErgebnis(index === richtigIndex);
  };

  const beiWeiter = useCallback(() => setZ((alt) => naechsteAufgabe(alt)), []);

  // Richtig gelöst geht es von allein weiter, das hält den Schwung. Nach einem Fehler nicht:
  // Dort steht die Auflösung, und wer sie lesen will, soll die Zeit dafür haben.
  useEffect(() => {
    if (z.ergebnis !== true || z.vorbei) return;
    const uhr = window.setTimeout(beiWeiter, WEITER_MS);
    return () => window.clearTimeout(uhr);
  }, [z.ergebnis, z.vorbei, z.index, beiWeiter]);

  const beiLevelWechsel = useCallback((neu: number) => {
    // Im Duell steht das Level fest — sonst könnte man sich das
    // leichteste aussuchen und der Vergleich wäre wertlos.
    if (festesLevel !== undefined) return;
    const geklemmt = Math.max(1, neu);
    meldeLevel(geklemmt);
    setZ(neuesLevel(geklemmt));
  }, []);

  if (!gestartet) {
    return (
      <Startbildschirm
        titel="Brain Blitz"
        untertitel="Sieben Sorten Kopfnüsse, bunt gemischt. Schnell sein gibt Extrapunkte."
        bestScore={bestScore}
        verlauf="linear-gradient(160deg, #f59e0b 0%, #db2777 48%, #6d28d9 100%)"
        deko={DEKO}
        Symbol={GehirnjoggingIcon}
        knopfFarbe="#be185d"
        onStart={() => setGestartet(true)}
      />
    );
  }

  const aufgabe = z.aufgaben[z.index];
  if (!aufgabe) return null;

  const beantwortet = z.ergebnis !== null;
  // Neue Aufgabe, neue Anzeige: Auch ein Levelwechsel bei gleichem Index muss sie frisch aufbauen.
  const schluessel = `${z.level}-${z.index}`;

  return (
    <div className="spielseite mit-kulisse flex min-h-0 flex-1 flex-col items-center gap-2 overflow-hidden p-3">
      <Kulisse art="labor" />
      <div className="flex w-full max-w-md items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-1 font-semibold text-gedaempft">
          <button
            type="button"
            onClick={() => beiLevelWechsel(z.level - 1)}
            disabled={z.level <= 1 || festesLevel !== undefined}
            aria-label="Voriges Level"
            className="spielknopf text-base leading-none"
          >
            ‹
          </button>
          <span className="w-16 text-center tabular-nums">Level {z.level}</span>
          <button
            type="button"
            onClick={() => beiLevelWechsel(z.level + 1)}
            disabled={festesLevel !== undefined}
            aria-label="Nächstes Level"
            className="spielknopf text-base leading-none"
          >
            ›
          </button>
        </div>
        <span className="h-5 font-bold text-fokus tabular-nums">{z.serie >= 2 && `Serie ×${z.serie}`}</span>
      </div>

      {/* Ein Punkt je Aufgabe, mit Haken oder Kreuz — nicht nur grün oder rot. */}
      <div
        className="flex w-full max-w-md gap-1.5"
        role="img"
        aria-label={`Aufgabe ${z.index + 1} von ${z.aufgaben.length}, ${z.verlauf.filter(Boolean).length} richtig`}
      >
        {z.aufgaben.map((_, i) => {
          const ergebnis = z.verlauf[i];
          return (
            <span
              key={i}
              className="grid h-5 flex-1 place-items-center rounded-md border text-xs font-black text-white"
              style={{
                backgroundColor: ergebnis === undefined ? 'var(--color-flaeche)' : ergebnis ? '#15803d' : '#b91c1c',
                borderColor: i === z.index ? 'var(--color-fokus)' : 'transparent',
              }}
            >
              {ergebnis === undefined ? '' : ergebnis ? '✓' : '✗'}
            </span>
          );
        })}
      </div>

      {/* Der Zeitbalken ist nur ein Bonus: Ist er leer, passiert nichts. */}
      <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-flaeche" aria-hidden="true">
        {art && (
          <div
            key={`${z.level}-${z.index}-${uhrLaeuft}`}
            className={`h-full origin-left rounded-full ${uhrLaeuft ? 'zeitbalken' : ''}`}
            style={
              {
                '--dauer': `${ZEIT[art]}s`,
                backgroundColor: 'var(--spielfarbe, var(--color-fokus))',
                animationPlayState: z.ergebnis === null ? 'running' : 'paused',
              } as CSSProperties
            }
          />
        )}
      </div>

      {/* Die Bühne wie in den anderen Spielen: Sie bringt den farbigen
          Schein hinter dem Inhalt (`.spielbuehne::before`) und den Auftritt
          beim Rundenstart (`buehne-rein`) mit — beides hängt in index.css an
          `.spielbuehne` selbst, dieses Spiel hatte die Klasse als eines von
          fünf nie gesetzt und ging deshalb leer aus.

          Wichtig ist der Aufbau darin: Die Bühne ist ein Größen-Container
          (`container-type: size`) und holt ihre Höhe aus dem, was nach
          Kopfzeile, Weiter-Knopf und Fußzeile übrig bleibt — nicht aus
          ihrem Inhalt. Der Inhalt bekommt deshalb `max-h-full`, und das
          Scrollen liegt eine Ebene tiefer. Auf einem kurzen Bildschirm
          scrollt damit nur der Aufgabenteil, der Weiter-Knopf bleibt
          erreichbar. */}
      <div className="spielbuehne">
        <div className="relative flex max-h-full w-full max-w-md flex-col items-center gap-2">
          {/* Das Popup gehört in diesen Kasten und nicht direkt in die Bühne
              — genau wie bei Ghost Chase. Ein `absolute`-Kind der Bühne
              wird von der Regel `.spielbuehne > *:not(.absolute)` zwar
              verschont, aber hier hat es ohnehin den passenden Bezugspunkt. */}
          <Punktegewinn gewinn={gewinn} />

          <div className="flex min-h-0 w-full flex-col items-center gap-2 overflow-y-auto">
            {frage(aufgabe) && <h2 className="pb-1 text-center text-lg leading-tight font-bold">{frage(aufgabe)}</h2>}

            {aufgabe.art === 'kopfrechnen' && (
              <p className="pb-4 [@media(max-height:620px)]:pb-1 text-5xl font-black tabular-nums">{minus(aufgabe.daten.text)}</p>
            )}
            {aufgabe.art === 'zeichen' && (
              <p
                className="flex flex-wrap items-center justify-center gap-3 max-[359px]:gap-1.5 max-[359px]:text-2xl pb-4 [@media(max-height:620px)]:pb-1 [@media(max-height:620px)]:pb-1 text-4xl font-black tabular-nums"
                aria-label={`${aufgabe.daten.links}, Zeichen fehlt, ${aufgabe.daten.rechts}`}
              >
                {aufgabe.daten.links}
                <span className="grid size-12 place-items-center rounded-xl border-2 border-dashed border-fokus text-fokus">
                  {beantwortet ? aufgabe.daten.antworten[aufgabe.daten.richtig] : '?'}
                </span>
                {aufgabe.daten.rechts}
              </p>
            )}
            {aufgabe.art === 'muster' && (
              <p
                className="flex flex-wrap items-center justify-center gap-2 pb-4 [@media(max-height:620px)]:pb-1 [@media(max-height:620px)]:pb-1 text-2xl font-black tabular-nums"
                aria-label={`${aufgabe.daten.folge.join(', ')}, was kommt als Nächstes?`}
              >
                {[...aufgabe.daten.folge, '?'].map((n, i) => (
                  <span
                    key={i}
                    className={`grid h-13 min-w-13 place-items-center rounded-xl border-2 px-2 ${n === '?' ? 'border-dashed border-fokus text-fokus' : 'border-rand bg-flaeche'}`}
                  >
                    {n === '?' && beantwortet ? aufgabe.daten.antworten[aufgabe.daten.richtig] : n}
                  </span>
                ))}
              </p>
            )}
            {(aufgabe.art === 'kopfrechnen' || aufgabe.art === 'zeichen' || aufgabe.art === 'muster') && (
              <ZahlAntworten
                antworten={aufgabe.daten.antworten}
                richtig={aufgabe.daten.richtig}
                ausgewaehlt={ausgewaehlt}
                onWaehlen={(i) => beiZahlAntwort(i, aufgabe.daten.richtig)}
              />
            )}
            {aufgabe.art === 'anders' && (
              <AndersAnzeige key={schluessel} aufgabe={aufgabe.daten} onFertig={beiErgebnis} />
            )}
            {aufgabe.art === 'reihe' && (
              <ReiheAnzeige key={schluessel} aufgabe={aufgabe.daten} onFertig={beiErgebnis} />
            )}
            {aufgabe.art === 'felder' && (
              <FelderAnzeige key={schluessel} aufgabe={aufgabe.daten} onBereit={uhrStarten} onFertig={beiErgebnis} />
            )}
            {aufgabe.art === 'merkfolgen' && (
              <MerkfolgenAnzeige key={schluessel} aufgabe={aufgabe.daten} onBereit={uhrStarten} onFertig={beiErgebnis} />
            )}
          </div>
        </div>
      </div>

      {/* Feste Höhe, damit die Aufgabe beim Antworten nicht springt. */}
      <div className="flex h-24 w-full [@media(max-height:620px)]:h-20 max-w-md flex-col items-center justify-center gap-2" aria-live="polite">
        {z.ergebnis === true && <p className="text-lg font-black" style={{ color: '#4ade80' }}>✓ Richtig!</p>}
        {z.ergebnis === false && !z.vorbei && (
          <>
            <p className="text-center font-semibold">{aufloesung(aufgabe)}</p>
            <button
              type="button"
              onClick={beiWeiter}
              autoFocus
              className="spielknopf spielknopf-gross text-grund"
              style={{ backgroundColor: 'var(--color-fokus)' }}
            >
              Weiter
            </button>
          </>
        )}
      </div>

      {settings.reducedMotion && <span className="sr-only">Animationen sind reduziert.</span>}
    </div>
  );
}
