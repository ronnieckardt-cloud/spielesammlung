import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { Kulisse } from '../../core/Kulisse';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { levelstand } from '../../core/levelstand';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import { F, Grund, Linien, Notizen } from './Brett';
import { ZahlenIcon } from './Icon';
import { Panda } from './Panda';
import type { Laune } from './Panda';
import { HERZEN, eintragen, fehlerWeg, neuerZustand, notieren, punkte, rest, tippGeben, tippText } from './logik';
import type { Zustand } from './logik';

/** Panda Sudoku: erst ein Feld antippen, dann unten die Zahl. Gerechnet wird in `logik.ts`, `raetsel.ts` und `loeser.ts`. */
type Haken = { __sudokuLevel?: number; __sudokuStand?: () => Zustand };
const levelStand = levelstand();
const WELLE_MS = 45;

const DEKO: readonly DekoTeil[] = [[7, 13, 4, '#ffd9d4'], [82, 17, 2, '#d3ecc8'], [86, 72, 6, '#cfe4fb'], [6, 76, 1, '#fff0b8']].map(([x, y, v, f], i) => ({
  x: x as number, y: y as number, winkel: i * 13 - 18, verzoegerung: i * 0.4,
  inhalt: <span className="grid size-14 place-items-center rounded-2xl border-4 border-white text-3xl font-black text-[#23402a] shadow-xl" style={{ background: f as string }}>{v}</span>,
}));

const NEU: Record<number, string> = {
  1: 'In jede Reihe, Spalte und jeden Kasten gehört jede Zahl genau einmal.',
  3: 'Neu: größer! Jetzt geht es um die Zahlen von 1 bis 6.',
  5: 'Neu: Runde Felder nehmen nur gerade Zahlen, also 2, 4 oder 6.',
  7: 'Neu: Puzzle! Statt Kästen zählen die bunten Gebiete.',
  9: 'Neu: Auch auf den zwei Schrägen steht jede Zahl nur einmal.',
  10: 'Neu: ein Riesenbrett mit den Zahlen von 1 bis 8.',
};
const REGEL = {
  normal: 'Jede Zahl einmal je Reihe, Spalte und Kasten.',
  rund: 'Runde Felder nehmen nur gerade Zahlen.',
  puzzle: 'Statt Kästen zählen die bunten Gebiete.',
  diagonal: 'Auch auf den Schrägen jede Zahl nur einmal.',
};
const GLAS: CSSProperties = { background: 'rgba(8,30,20,.72)', borderColor: 'rgba(255,255,255,.35)' };

export function PandaSudoku({ onScore, onGameOver, settings, bestScore, istErsteRunde, level: festesLevel, startLevel, onLevel }: GameProps) {
  const haken = (globalThis as Haken).__sudokuLevel;
  const [gestartet, setGestartet] = useState(!istErsteRunde || !!haken);
  const [z, zeigen] = useState(() => neuerZustand(festesLevel ?? haken ?? levelStand.anfang(startLevel)));
  // Der gültige Stand liegt in der Ref: Töne gehören nicht in einen Updater, und schnelle Tipps müssen den vorigen kennen.
  const zRef = useRef(z);
  const setzen = useCallback((neu: Zustand) => {
    zRef.current = neu;
    zeigen(neu);
  }, []);
  const [feld, setFeld] = useState(-1);
  /** Hervorgehobene Zahl, solange kein Feld mit Zahl gewählt ist. */
  const [suche, setSuche] = useState(0);
  const [notiz, setNotiz] = useState(false);
  const brettRef = useRef<SVGSVGElement>(null);
  const gemeldet = useRef(false);
  const ruhig = settings.reducedMotion;
  const r = z.raetsel;
  const { n, level } = r;
  const p = punkte(z);
  const spielt = z.phase === 'spielt';

  useEffect(() => {
    if ((globalThis as Haken).__sudokuLevel) (globalThis as Haken).__sudokuStand = () => zRef.current;
  }, []);

  const waehlen = (i: number) => {
    if (!spielt) return;
    setzen(fehlerWeg(zRef.current));
    setFeld(i);
    setSuche(zRef.current.werte[i]!);
  };

  const zahlTippen = useCallback((v: number) => {
    const alt = zRef.current;
    if (alt.phase !== 'spielt' || v > alt.raetsel.n) return;
    setSuche(v);
    // Ohne freies Feld zeigt die Taste nur, wo die Zahl schon steht.
    if (feld < 0 || alt.werte[feld]) return;
    const neu = notiz ? notieren(alt, feld, v) : eintragen(alt, feld, v);
    if (neu === alt) return;
    setzen(neu);
    const { art, felder } = neu.zug;
    if (art === 'richtig') {
      sfx(felder.length ? 'stufe' : 'gut', Math.min(12, neu.serie - 1));
      haptik(felder.length ? 'perfekt' : 'gut');
    } else if (art === 'notiz') sfx('klick', 4);
    else {
      sfx('schlecht');
      haptik('fehler');
      if (!ruhig) brettRef.current?.animate({ transform: ['none', 'translateX(-8px)', 'translateX(7px)', 'translateX(-4px)', 'none'] }, { duration: 300 });
    }
  }, [feld, notiz, ruhig, setzen]);

  // Nur Zugabe für die Entwicklung am Rechner.
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const schritt = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
      if (schritt) {
        e.preventDefault();
        setFeld((i) => (i < 0 ? 0 : (i + schritt + n * n) % (n * n)));
      } else if (e.key === 'n') setNotiz((a) => !a);
      else if (/^[1-8]$/.test(e.key)) zahlTippen(Number(e.key));
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, [n, zahlTippen]);

  const beiDruck = (e: PointerEvent<SVGSVGElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - k.left) / k.width) * n);
    const y = Math.floor(((e.clientY - k.top) / k.height) * n);
    if (x >= 0 && y >= 0 && x < n && y < n) waehlen(y * n + x);
  };

  const meldeLevel = (l: number) => {
    // Im Duell nichts merken: Ein vorgegebenes Level ist kein Fortschritt.
    levelStand.setzen(l);
    onLevel?.(l);
  };
  const beiLevel = (l: number) => {
    if (festesLevel !== undefined || zRef.current.phase !== 'spielt') return;
    meldeLevel(l);
    setFeld(-1);
    setSuche(0);
    setNotiz(false);
    setzen(neuerZustand(l));
  };
  const beiTipp = () => {
    const neu = tippGeben(zRef.current);
    if (!neu.tipp) return;
    sfx('klick', 5);
    setzen(neu);
    // Das Zielfeld ist gleich gewählt: Man muss die Zahl nur noch selbst setzen.
    setFeld(neu.tipp.feld);
    // Alle gleichen Zahlen leuchten mit, daran sieht man das Warum.
    setSuche(neu.tipp.zahl);
    setNotiz(false);
  };

  useEffect(() => {
    if (gestartet) onScore(p);
  }, [gestartet, onScore, p]);

  const enden = useRef(onGameOver);
  enden.current = onGameOver;
  useEffect(() => {
    if (z.phase === 'spielt' || gemeldet.current) return;
    gemeldet.current = true;
    const gewonnen = z.phase === 'gewonnen';
    sfx(gewonnen ? 'stufe' : 'ende');
    haptik(gewonnen ? 'jubel' : 'ende');
    if (gewonnen && festesLevel === undefined) meldeLevel(level + 1);
    const t = window.setTimeout(() => enden.current(punkte(zRef.current), gewonnen), gewonnen ? 1700 : 2600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.phase]);

  const grund = useMemo(() => <Grund r={r} />, [r]);
  const linien = useMemo(() => <Linien r={r} />, [r]);

  if (!gestartet)
    return (
      <Startbildschirm
        titel="Panda Sudoku"
        untertitel="Jede Zahl nur einmal je Reihe, Spalte und Kasten. Der Panda hilft dir."
        bestScore={bestScore}
        verlauf="linear-gradient(165deg, #f9a8c4 0%, #6fbf73 48%, #17694a 100%)"
        deko={DEKO}
        Symbol={ZahlenIcon}
        knopfFarbe="#14532d"
        onStart={() => setGestartet(true)}
      />
    );

  const gewonnen = z.phase === 'gewonnen';
  const { tipp, zug } = z;
  const lage = (i: number) => `translate(${(i % n) * F} ${Math.floor(i / n) * F})`;
  const alle = z.werte.map((_, i) => i);
  const hell = feld >= 0 && z.werte[feld] ? z.werte[feld]! : suche;
  const sicht = new Set(feld >= 0 && spielt && !tipp ? r.netz.sicht[feld] : []);
  // Volle Einheiten ploppen von der letzten Zahl aus auf, am Ende das ganze Brett.
  const welle = new Set(gewonnen ? alle : zug.art === 'richtig' ? zug.felder : []);
  const weit = (i: number) => Math.abs((i % n) - (zug.feld % n)) + Math.abs(Math.floor(i / n) - Math.floor(zug.feld / n));
  const leer = feld >= 0 && !z.werte[feld];

  const laune: Laune = gewonnen || (zug.art === 'richtig' && zug.felder.length > 0) ? 'froh' : tipp ? 'denkt' : z.phase === 'verloren' || zug.art === 'falsch' ? 'traurig' : 'ruhig';
  const satz =
    z.phase === 'verloren' ? 'Kein Herz mehr. So wäre es aufgegangen.'
    : gewonnen ? (z.herzen === HERZEN && !z.tipps ? 'Perfekt! Ganz allein geschafft.' : 'Geschafft! Alles passt.')
    : tipp ? tippText(z, tipp)
    : zug.art === 'falsch' ? `Die ${zug.zahl} gehört woanders hin. Das kostet ein Herz.`
    : zug.art === 'doppelt' ? (zug.felder.length ? `Schau, eine ${zug.zahl} steht schon hier.` : 'Runde Felder nehmen nur gerade Zahlen.')
    : zug.nr === 0 && level === 1 && leer ? 'Tippe jetzt unten auf die Zahl, die hier fehlt.'
    : zug.nr === 0 && NEU[level] ? NEU[level]
    : notiz ? 'Notiz: Merk dir mit kleinen Zahlen, was passen könnte.'
    : level === 2 && zug.nr < 4 ? 'Unsicher? Mit „Notiz“ schreibst du kleine Zahlen.'
    : feld < 0 ? 'Tippe auf ein leeres Feld.'
    : zug.art === 'richtig' && zug.felder.length ? 'Super, da ist alles voll!'
    : REGEL[r.art];

  return (
    <div className="spielseite mit-kulisse relative flex min-h-0 flex-1 flex-col items-center gap-2 overflow-hidden px-3 pt-2 pb-2 [@media(max-height:600px)]:gap-1.5">
      <Kulisse art="bambus" />
      <div className="flex w-full max-w-lg items-center justify-between gap-2 text-sm font-bold">
        <div className="flex items-center">
          <button type="button" onClick={() => beiLevel(level - 1)} disabled={level <= 1 || festesLevel !== undefined} aria-label="Voriges Level" className="spielknopf text-base leading-none" style={GLAS}>‹</button>
          <span className="mx-1 w-[4.6rem] rounded-full border py-1 text-center tabular-nums" style={GLAS}>Level {level}</span>
          <button type="button" onClick={() => beiLevel(level + 1)} disabled={festesLevel !== undefined} aria-label="Nächstes Level" className="spielknopf text-base leading-none" style={GLAS}>›</button>
        </div>
        <span className="flex h-9 items-center rounded-2xl border px-3" style={GLAS} role="img" aria-label={`${z.herzen} von ${HERZEN} Herzen`}>
          {Array.from({ length: HERZEN }, (_, k) => (
            <svg key={k} viewBox="0 0 24 24" className="size-5">
              <path d="M12,21 C2,13.500 2,8 5,5 C8,2.500 11,4 12,7 C13,4 16,2.500 19,5 C22,8 22,13.500 12,21 Z" fill={k < z.herzen ? '#ff5470' : 'none'} stroke={k < z.herzen ? '#fff' : '#ffffff80'} strokeWidth={1.8} />
            </svg>
          ))}
        </span>
      </div>

      <div className="spielbuehne">
        {/* Der Rand gehört zum Platzbedarf des Bretts, sonst schneidet die Bühne ihn ab. */}
        <div className="spielbrett p-[7px]" style={{ '--vz': 1 } as CSSProperties}>
          <svg
            ref={brettRef}
            viewBox={`0 0 ${n * F} ${n * F}`}
            className="block size-full touch-none select-none"
            style={{ borderRadius: 12, overflow: 'hidden', boxShadow: '0 0 0 5px #7a4522, 0 0 0 7px #d99a5b, 0 14px 30px 2px rgba(0,0,0,.5)', textShadow: 'none' }}
            role="group"
            aria-label={`Panda Sudoku, Level ${level}, ${n} mal ${n} Felder. ${REGEL[r.art]}`}
            onPointerDown={beiDruck}
          >
            {grund}
            <g pointerEvents="none">
              {alle.map((i) => {
                const gleich = hell > 0 && z.werte[i] === hell;
                if (!gleich && !sicht.has(i)) return null;
                return <rect key={i} x={(i % n) * F} y={Math.floor(i / n) * F} width={F} height={F} fill={gleich ? '#ffb52e' : '#2f8f5b'} fillOpacity={gleich ? 0.72 : 0.2} />;
              })}
              {tipp?.einheit?.felder.map((i) => <rect key={i} x={(i % n) * F} y={Math.floor(i / n) * F} width={F} height={F} fill="#2563eb" fillOpacity={0.24} />)}
            </g>
            {linien}
            <g pointerEvents="none" textAnchor="middle" fontSize={27} fontWeight={900}>
              {alle.map((i) => {
                const w = z.werte[i]!;
                if (!w && z.phase === 'verloren') return <text key={i} x={(i % n) * F + 20} y={Math.floor(i / n) * F + 29.5} fill="#b91c1c" opacity={0.6}>{r.loesung[i]}</text>;
                if (!w) return z.notizen[i] ? <g key={i} transform={lage(i)}><Notizen bits={z.notizen[i]!} n={n} hell={hell} /></g> : null;
                const neu = zug.art === 'richtig' && zug.feld === i;
                return (
                  <g key={i} transform={lage(i)}>
                    {/* Eigene Zahlen sind blau, vorgegebene dunkel. Beide bleiben gleich gut lesbar. */}
                    <text key={welle.has(i) || neu ? zug.nr : 0} x={20} y={29.5} fill={r.vorgabe[i] ? '#22301f' : '#1d4ed8'} className={welle.has(i) || neu ? 'zahl-ploppt' : undefined} style={{ animationDelay: ruhig ? '0ms' : `${weit(i) * WELLE_MS}ms` }}>{w}</text>
                  </g>
                );
              })}
              {zug.art === 'falsch' && (
                <g transform={lage(zug.feld)}>
                  <rect x={1.5} y={1.5} width={37} height={37} fill="#fee2e2" />
                  <text x={20} y={29.5} fill="#dc2626">{zug.zahl}</text>
                  <path d="M7,33 L33,7" stroke="#dc2626" strokeWidth={3.2} strokeLinecap="round" />
                </g>
              )}
              {zug.art === 'doppelt' && zug.felder.map((i) => <g key={i} transform={lage(i)}><circle cx={20} cy={20} r={17} fill="none" stroke="#dc2626" strokeWidth={3.4} /></g>)}
              {tipp && (
                <g fill="none" stroke="#1d4ed8">
                  {tipp.davor && tipp.davor !== 'schwer' && tipp.davor.grund.map((i) => <g key={i} transform={lage(i)}><circle cx={20} cy={20} r={16.5} strokeWidth={3.4} /></g>)}
                  <g transform={lage(tipp.feld)}>
                    <rect x={3.5} y={3.5} width={33} height={33} rx={7} fill="#fff" strokeWidth={3} strokeDasharray="6 4" />
                    <text x={20} y={29.5} fill="#1d4ed8" fillOpacity={0.55} stroke="none">{tipp.zahl}</text>
                  </g>
                </g>
              )}
              {feld >= 0 && spielt && <g transform={lage(feld)}><rect x={1.5} y={1.5} width={37} height={37} rx={5} fill="none" stroke="#c2410c" strokeWidth={3.6} /></g>}
            </g>
            {/* Unsichtbare Tasten für Vorleseprogramme. Der Finger trifft das Brett selbst. */}
            {alle.map((i) => (
              <rect
                key={i} x={(i % n) * F} y={Math.floor(i / n) * F} width={F} height={F} fill="transparent" role="button"
                aria-label={`Reihe ${Math.floor(i / n) + 1}, Spalte ${(i % n) + 1}, ${z.werte[i] || 'leer'}${r.rund[i] ? ', rund' : ''}`}
                onClick={() => waehlen(i)}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Feste Höhe, damit das Brett nicht springt. */}
      <div className="flex h-[4.6rem] w-full max-w-lg items-stretch gap-2 md:h-24 [@media(max-height:600px)]:h-[3.7rem]">
        <button type="button" onClick={beiTipp} disabled={!spielt || !!tipp} aria-label="Tipp vom Panda" className="relative w-[4.2rem] shrink-0 touch-none md:w-24">
          <Panda laune={laune} />
          <span className="absolute inset-x-0 -bottom-0.5 mx-auto w-fit rounded-full border-2 border-white bg-[#b4430c] px-2.5 text-xs leading-5 font-black text-white md:text-base md:leading-6">Tipp</span>
        </button>
        <p role="status" className="zahl-blase flex min-w-0 flex-1 items-center px-3 text-[0.82rem] leading-[1.17] font-bold max-[359px]:px-2 max-[359px]:text-xs md:text-lg">{satz}</p>
        <button
          type="button" aria-pressed={notiz} onClick={() => setNotiz(!notiz)} disabled={!spielt}
          className="spielknopf w-14 shrink-0 touch-none flex-col gap-0.5 !px-0 text-xs font-black md:w-20 md:text-base"
          style={{ ...GLAS, ...(notiz ? { background: '#ffd766', color: '#2b1a05', borderColor: '#fff', borderWidth: 3, textShadow: 'none' } : {}) }}
        >
          <svg viewBox="0 0 24 24" className="size-6 md:size-8" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" aria-hidden="true"><path d="M4,20 L5,15 L16,4 L20,8 L9,19 Z M13.500,6.500 L17.500,10.500" /></svg>
          Notiz
        </button>
      </div>

      <div className="flex w-full max-w-lg gap-1.5 md:gap-2" role="group" aria-label="Zahlen">
        {Array.from({ length: n }, (_, k) => k + 1).map((v) => {
          const noch = rest(z, v);
          return (
            <button
              key={v} type="button" onClick={() => zahlTippen(v)} disabled={!spielt}
              aria-label={noch ? `${v}, fehlt noch ${noch} mal` : `${v}, fertig`}
              className="zahl-taste" style={{ opacity: noch ? 1 : 0.55, ...(hell === v ? { background: '#ffc04a' } : {}) }}
            >
              <span className={notiz ? 'text-lg md:text-2xl' : 'text-[1.7rem] md:text-4xl'}>{v}</span>
              <small>{noch ? `${noch}×` : '✓'}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
