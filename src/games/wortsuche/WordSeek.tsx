import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { levelstand } from '../../core/levelstand';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import { SeekIcon } from './Icon';
import { auswahl, fertig, finden, mitLuecken, neuerZustand, punkte, strecke, tippGeben } from './logik';
import type { Zustand } from './logik';

/**
 * Word Seek: Wörter im Gitter markieren, mit einem Strich oder durch Antippen von Anfang und Ende. Gerechnet wird in
 * `logik.ts`. Zum Schluss springen die übrigen Buchstaben der Reihe nach ins Lösungswort.
 */
type Haken = { __seekLevel?: number; __seekStand?: () => Zustand };
const levelStand = levelstand();
/** Seitenlänge eines Felds in SVG-Einheiten. */
const F = 40;
/** Takt, in dem die Buchstaben am Ende ins Lösungswort springen. */
const LOESUNG_MS = 260;
const LOESUNG_AB_MS = 700;
const BAND = ['#5cc8f5', '#ff9dbb', '#ffc94d', '#8fdc7a', '#c4a5ff', '#ffa970', '#6fdcc4', '#e3b98a'];

const DEKO: readonly DekoTeil[] = [['W', 9, 14], ['Ö', 84, 18], ['R', 88, 70], ['T', 7, 74]].map(([b, x, y], i) => ({
  x: x as number, y: y as number, winkel: i * 13 - 20, verzoegerung: i * 0.4,
  inhalt: <span className="grid size-14 place-items-center rounded-xl text-3xl font-black shadow-lg" style={{ background: '#fff8e6', color: '#5a2703' }}>{b}</span>,
}));

const NEU: Record<number, string> = {
  1: 'Zieh einen Strich über jedes Wort im Gitter.',
  3: 'Neu: Wörter können auch schräg liegen.',
  5: 'Neu: Buchstaben fehlen. Hier steht je eine Frage.',
  6: 'Neu: Nur noch Fragen! Tippe auf die Punkte, um zu wechseln.',
  10: 'Neu: Wörter können rückwärts stehen.',
  14: 'Neu: Jetzt gelten alle acht Richtungen.',
};

const mitte = (i: number, breite: number) => [(i % breite) * F + F / 2, Math.floor(i / breite) * F + F / 2] as const;
function band(felder: readonly number[], breite: number): string {
  const [a, b] = [mitte(felder[0]!, breite), mitte(felder[felder.length - 1]!, breite)];
  return `M${a[0]},${a[1]} L${b[0] + 0.01},${b[1]}`;
}

export function WordSeek({ onScore, onGameOver, settings, bestScore, istErsteRunde, level: festesLevel, startLevel, onLevel }: GameProps) {
  const haken = (globalThis as Haken).__seekLevel;
  const [gestartet, setGestartet] = useState(!istErsteRunde || !!haken);
  const [z, zeigen] = useState(() => neuerZustand(festesLevel ?? haken ?? levelStand.anfang(startLevel)));
  const zRef = useRef(z);
  const setzen = useCallback((neu: Zustand) => {
    zRef.current = neu;
    zeigen(neu);
  }, []);
  /** Das Wort, dessen Frage unten steht. Schon gefunden? Dann gilt das nächste offene. */
  const [wahl, setWahl] = useState(0);
  const [markiert, setMarkiert] = useState<readonly number[]>([]);
  /** Zuerst angetippter Buchstabe, wenn jemand tippt statt zu ziehen. */
  const [anker, setAnker] = useState<number | null>(null);
  const [bewegt, setBewegt] = useState(false);
  const finger = useRef<{ id: number; feld: number } | null>(null);
  const brettRef = useRef<SVGSVGElement>(null);
  const gemeldet = useRef(false);
  const ruhig = settings.reducedMotion;
  const { level, thema, plan, plaetze, buchstaben, rest, loesung } = z.raetsel;
  const { breite, hoehe, art } = plan;
  const amEnde = fertig(z);
  const p = punkte(z);

  useEffect(() => {
    if ((globalThis as Haken).__seekLevel) (globalThis as Haken).__seekStand = () => zRef.current;
  }, []);
  // Die Zeit zählt nur für den Bonus. Sie steht im Bild nirgends, deshalb zeichnet sie auch nichts neu.
  useEffect(() => {
    if (!gestartet || amEnde) return;
    const t = window.setInterval(() => {
      if (!document.hidden) zRef.current = { ...zRef.current, sekunden: zRef.current.sekunden + 1 };
    }, 1000);
    return () => window.clearInterval(t);
  }, [gestartet, amEnde]);

  const versuchen = (felder: readonly number[]) => {
    const alt = zRef.current;
    const neu = finden(alt, felder);
    if (neu !== alt) {
      setzen(neu);
      sfx('gut', Math.min(12, neu.gefunden.length - 1));
      haptik('perfekt');
    } else {
      // Danebenliegen kostet nichts, es zuckt nur kurz.
      sfx('klick');
      if (!ruhig) brettRef.current?.animate({ transform: ['none', 'translateX(-4px)', 'translateX(4px)', 'none'] }, { duration: 180 });
    }
  };
  const tippen = (i: number) => {
    const f = anker === null ? null : strecke(plan, anker, i);
    if (f) {
      versuchen(f);
      setAnker(null);
    } else {
      sfx('klick', 4);
      setAnker(anker === i ? null : i);
    }
  };

  const ort = (e: PointerEvent<SVGSVGElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - k.left) / k.width) * breite, ((e.clientY - k.top) / k.height) * hoehe] as const;
  };
  const felderBis = (e: PointerEvent<SVGSVGElement>, start: number) => {
    const [x, y] = ort(e);
    return auswahl(plan, start, x - (start % breite) - 0.5, y - Math.floor(start / breite) - 0.5);
  };
  const beiDruck = (e: PointerEvent<SVGSVGElement>) => {
    const [x, y] = ort(e).map(Math.floor) as [number, number];
    if (finger.current || amEnde || x < 0 || y < 0 || x >= breite || y >= hoehe) return;
    // Der Finger darf das Gitter verlassen: Bei Wörtern am Rand rutscht er fast immer hinaus.
    e.currentTarget.setPointerCapture(e.pointerId);
    finger.current = { id: e.pointerId, feld: y * breite + x };
    setMarkiert([y * breite + x]);
    setBewegt(true);
  };
  const beiZug = (e: PointerEvent<SVGSVGElement>) => {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    const neu = felderBis(e, f.feld);
    if (neu.length === markiert.length && neu.at(-1) === markiert.at(-1)) return;
    setMarkiert(neu);
    setAnker(null);
    sfx('klick', Math.min(9, neu.length));
  };
  const beiHoch = (e: PointerEvent<SVGSVGElement>) => {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    finger.current = null;
    const neu = felderBis(e, f.feld);
    setMarkiert([]);
    // Hin und zurück auf denselben Buchstaben gezogen: abgebrochen, kein Antippen.
    if (neu.length > 1) versuchen(neu);
    else if (markiert.length <= 1) tippen(f.feld);
  };

  const offen = plaetze.map((_, i) => i).filter((i) => !z.gefunden.includes(i));
  const nr = offen.includes(wahl) ? wahl : (offen.find((i) => i > wahl) ?? offen[0] ?? -1);

  const meldeLevel = (n: number) => {
    // Im Duell nichts merken: Ein vorgegebenes Level ist kein Fortschritt.
    levelStand.setzen(n);
    onLevel?.(n);
  };
  const beiLevel = (n: number) => {
    if (festesLevel !== undefined || amEnde) return;
    meldeLevel(n);
    setzen(neuerZustand(n));
    setWahl(0);
    setAnker(null);
    setBewegt(false);
  };
  const beiTipp = () => {
    sfx('klick', 5);
    setWahl(nr);
    setBewegt(true);
    setzen(tippGeben(zRef.current, nr));
  };

  useEffect(() => {
    if (gestartet) onScore(p);
  }, [gestartet, onScore, p]);

  const enden = useRef(onGameOver);
  enden.current = onGameOver;
  useEffect(() => {
    if (!amEnde || gemeldet.current) return;
    gemeldet.current = true;
    if (festesLevel === undefined) meldeLevel(level + 1);
    const uhren = rest.map((_, k) => window.setTimeout(() => sfx('gut', k + 2), LOESUNG_AB_MS + k * LOESUNG_MS));
    const fertigMs = LOESUNG_AB_MS + rest.length * LOESUNG_MS;
    uhren.push(
      window.setTimeout(() => {
        sfx('stufe');
        haptik('jubel');
      }, fertigMs + 100),
      window.setTimeout(() => enden.current(punkte(zRef.current), true), fertigMs + 1500),
    );
    return () => uhren.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amEnde]);

  if (!gestartet)
    return (
      <Startbildschirm
        titel="Word Seek"
        untertitel="Finde alle Wörter. Die übrigen Buchstaben verraten das Lösungswort."
        bestScore={bestScore}
        verlauf="linear-gradient(160deg, #f9b233 0%, #d9601a 48%, #7c1f3a 100%)"
        deko={DEKO}
        Symbol={SeekIcon}
        knopfFarbe="#a83f0c"
        onStart={() => setGestartet(true)}
      />
    );

  const verdeckt = (i: number) => (art === 'liste' ? plaetze[i]!.wort : art === 'luecken' ? mitLuecken(plaetze[i]!.wort) : '•'.repeat(plaetze[i]!.wort.length));
  const tippFelder = z.tipp ? plaetze[z.tipp.nr]!.felder : null;
  const status =
    markiert.length > 1 ? markiert.map((i) => buchstaben[i]).join('')
    : z.tipp && z.tipp.nr === nr ? (z.tipp.stufe === 1 ? 'Beim Kreis beginnt das Wort. Noch ein Tipp zeigt es ganz.' : 'Hier liegt es. Zieh den Strich nach!')
    : anker !== null ? 'Jetzt den letzten Buchstaben antippen.'
    : !bewegt && NEU[level] ? NEU[level]
    : plaetze[nr]?.frage;
  const leise = { background: 'rgba(0,0,0,.35)', borderColor: 'rgba(255,255,255,.25)' };

  return (
    <div className="spielseite relative flex min-h-0 flex-1 flex-col items-center gap-2 overflow-hidden px-3 pt-2 pb-2 text-white [@media(max-height:600px)]:gap-1.5" style={{ background: `linear-gradient(165deg, ${thema.farben[0]}, ${thema.farben[1]} 78%)` }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 text-[9rem] leading-none opacity-20 md:text-[15rem]">
        <span className="absolute -top-4 -left-8 -rotate-12">{thema.zeichen}</span>
        <span className="absolute -right-8 bottom-4 rotate-12">{thema.zeichen}</span>
      </div>

      <div className="relative flex w-full max-w-xl items-center justify-between gap-2 text-sm font-bold">
        <div className="flex items-center">
          <button type="button" onClick={() => beiLevel(level - 1)} disabled={level <= 1 || festesLevel !== undefined} aria-label="Voriges Level" className="spielknopf text-base leading-none" style={leise}>‹</button>
          <span className="w-[4.4rem] text-center tabular-nums">Level {level}</span>
          <button type="button" onClick={() => beiLevel(level + 1)} disabled={festesLevel !== undefined} aria-label="Nächstes Level" className="spielknopf text-base leading-none" style={leise}>›</button>
        </div>
        <div className="flex h-9 min-w-0 items-center gap-1.5 rounded-2xl border border-white/20 bg-black/35 px-3 text-sm max-[359px]:px-2 max-[359px]:text-xs">
          <span className="text-center leading-tight">{thema.name}</span>
          <span className="tabular-nums" aria-label={`${z.gefunden.length} von ${plaetze.length} Wörtern gefunden`}>{z.gefunden.length}/{plaetze.length}</span>
        </div>
      </div>

      {/* Unten Luft für die Papierkante, die über das Gitter hinausragt. */}
      <div className="spielbuehne mt-1 mb-2">
        <svg
          ref={brettRef}
          viewBox={`0 0 ${breite * F} ${hoehe * F}`}
          className="spielbrett block touch-none select-none"
          style={{ '--vz': breite / hoehe, background: '#fff8e6', borderRadius: 16, boxShadow: '0 0 0 4px #fff8e6, 0 7px 0 4px #d9c08f, 0 22px 40px -6px rgba(0,0,0,.6)' } as CSSProperties}
          role="group"
          aria-label={`Buchstabengitter, Level ${level}, Thema ${thema.name}`}
          // Sonst bliebe nach jedem Antippen ein Fokusrahmen auf dem Buchstaben stehen.
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={beiDruck}
          onPointerMove={beiZug}
          onPointerUp={beiHoch}
          onPointerCancel={() => {
            finger.current = null;
            setMarkiert([]);
          }}
        >
          {buchstaben.map((_, i) => ((i % breite) + Math.floor(i / breite)) % 2 === 0 && <rect key={i} x={(i % breite) * F + 1.5} y={Math.floor(i / breite) * F + 1.5} width={F - 3} height={F - 3} rx={9} fill="#f7ebcd" />)}
          <g fill="none" strokeLinecap="round" strokeWidth={F * 0.74} style={{ mixBlendMode: 'multiply' }}>
            {z.gefunden.map((i, k) => (
              <path key={i} d={band(plaetze[i]!.felder, breite)} pathLength={1} stroke={BAND[k % BAND.length]} opacity={0.72} className={ruhig ? undefined : 'seek-band'} />
            ))}
          </g>
          {markiert.length > 0 && (
            <g fill="none" strokeLinecap="round">
              <path d={band(markiert, breite)} stroke="#3b2410" strokeWidth={F * 0.86} />
              <path d={band(markiert, breite)} stroke="#ffe07a" strokeWidth={F * 0.74} />
            </g>
          )}
          {tippFelder && z.tipp!.stufe === 2 && <path d={band(tippFelder, breite)} fill="none" stroke="#c2410c" strokeWidth={5} strokeLinecap="round" strokeDasharray="3 9" />}
          {[anker, tippFelder?.[0] ?? null].map((i, k) => {
            if (i === null) return null;
            const [x, y] = mitte(i, breite);
            return <circle key={k} cx={x} cy={y} r={F * 0.42} fill={k ? 'none' : '#ffe07a'} stroke={k ? '#c2410c' : '#3b2410'} strokeWidth={k ? 4 : 2.5} />;
          })}
          {amEnde && rest.map((i, k) => {
            const [x, y] = mitte(i, breite);
            return <circle key={i} cx={x} cy={y} r={F * 0.43} fill="#3b2410" className="seek-ploppt" style={{ animationDelay: ruhig ? '0ms' : `${LOESUNG_AB_MS + k * LOESUNG_MS}ms` }} />;
          })}
          {buchstaben.map((b, i) => {
            const [x, y] = mitte(i, breite);
            const k = amEnde ? rest.indexOf(i) : -1;
            return (
              <text
                key={i} x={x} y={y + 9.2} textAnchor="middle" fontSize={26} fontWeight={800} fill="#3b2410"
                className={k >= 0 ? 'seek-hell' : undefined}
                style={{ transition: 'opacity .5s', opacity: amEnde && k < 0 ? 0.35 : 1, animationDelay: k >= 0 && !ruhig ? `${LOESUNG_AB_MS + k * LOESUNG_MS}ms` : '0ms' }}
                role="button" tabIndex={0} aria-label={`${b}, Spalte ${(i % breite) + 1}, Reihe ${Math.floor(i / breite) + 1}`}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  if (!amEnde) tippen(i);
                }}
              >{b}</text>
            );
          })}
        </svg>
      </div>

      <div className="relative w-full max-w-xl">
        <div className={`flex flex-wrap justify-center gap-1 md:gap-2 ${amEnde ? 'invisible' : ''}`}>
          {plaetze.map((q, i) => {
            const da = z.gefunden.includes(i);
            const an = i === nr && (art !== 'liste' || z.tipp?.nr === i);
            return (
              <button
                key={q.wort}
                type="button"
                disabled={da}
                aria-pressed={an}
                aria-label={da ? `${q.wort}, gefunden` : art === 'liste' ? q.wort : `${q.wort.length} Buchstaben: ${q.frage}`}
                onClick={() => {
                  setWahl(i);
                  setBewegt(true);
                }}
                className="relative h-8 touch-manipulation rounded-lg px-2 text-[.82rem] font-extrabold tracking-wider md:h-11 md:px-3 md:text-xl [@media(max-height:600px)]:h-6 [@media(max-height:600px)]:px-1.5 [@media(max-height:600px)]:text-[.72rem] [@media(max-height:600px)]:tracking-normal"
                style={{
                  background: da ? BAND[z.gefunden.indexOf(i) % BAND.length] : an ? '#fff8e6' : 'rgba(0,0,0,.38)',
                  color: da || an ? '#3b2410' : '#fff',
                  textDecoration: da ? 'line-through' : undefined,
                }}
              >
                {/* Das ganze Wort hält unsichtbar die Breite: Sonst bräche die Zeile beim Finden anders um, und das
                    Gitter rutschte unter dem Finger weg. */}
                <span className="grid justify-items-center">
                  <span aria-hidden="true" className="invisible col-start-1 row-start-1">{q.wort}</span>
                  <span aria-hidden="true" className="invisible col-start-1 row-start-1">{verdeckt(i)}</span>
                  <span className="col-start-1 row-start-1">{da ? q.wort : verdeckt(i)}</span>
                </span>
              </button>
            );
          })}
        </div>
        {amEnde && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2" role="status" aria-label={`Lösungswort: ${loesung.wort}`}>
            <div className="flex gap-1" aria-hidden="true">
              {rest.map((i, k) => (
                <span key={i} className="grid size-8 place-items-center rounded-lg border-2 border-white/70 bg-black/30 text-xl font-black md:size-14 md:text-4xl">
                  <span className="seek-ploppt grid size-full place-items-center rounded-md" style={{ background: '#fff8e6', color: '#3b2410', animationDelay: ruhig ? '0ms' : `${LOESUNG_AB_MS + 90 + k * LOESUNG_MS}ms` }}>{buchstaben[i]}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Feste Höhe, damit das Gitter nicht springt. */}
      <div className="relative flex h-13 w-full max-w-xl items-center gap-2 md:h-16 [@media(max-height:600px)]:h-11">
        <button
          type="button"
          disabled={amEnde}
          aria-label={`${status ?? loesung.frage}. Antippen für das nächste Wort.`}
          onClick={() => {
            setWahl(offen.find((i) => i > nr) ?? offen[0] ?? 0);
            setBewegt(true);
          }}
          className="flex h-full min-w-0 flex-1 touch-manipulation items-center justify-center rounded-2xl bg-black/35 px-3 text-center text-[.95rem] leading-tight font-bold md:text-2xl max-[359px]:text-[.82rem]"
          style={{ letterSpacing: markiert.length > 1 ? '.14em' : undefined }}
        >
          {amEnde ? `Lösungswort: ${loesung.frage}` : status}
        </button>
        <button type="button" onClick={beiTipp} disabled={amEnde} className="spielknopf h-full text-base font-black md:text-xl max-[359px]:text-sm" style={leise}>Tipp</button>
      </div>
    </div>
  );
}
