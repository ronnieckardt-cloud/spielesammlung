import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { levelstand } from '../../core/levelstand';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import { SchatzIcon } from './Icon';
import { ErdDecke, ErdWand, F, Fels, Funken, Hoehle, Kristall, Nebel, Schaufel, Scherben, streu } from './Zeichnung';
import { HERZEN, fehlen, neuerZustand, punkte, tippGeben, tippText, ziehen } from './logik';
import type { Werkzeug, Zustand } from './logik';
import { FELS, VERDECKT } from './loeser';
import { ortFuer } from './orte';

/**
 * Gem Dig: aus Zahlen schließen, wo Kristalle liegen. Antippen benutzt das gewählte Werkzeug, **halten** das andere.
 * Gerechnet wird in `logik.ts` und `loeser.ts`.
 */
type Haken = { __gemLevel?: number; __gemStand?: () => Zustand };
const levelStand = levelstand();
/** So lange muss ein Finger liegen, damit das andere Werkzeug zählt. */
const HALTEN_MS = 380;
/** Abstand, in dem sich eine freie Fläche ausbreitet. */
const WELLE_MS = 34;

const DEKO: readonly DekoTeil[] = [[8, 14, 0], [84, 18, 1], [88, 70, 2], [6, 74, 3]].map(([x, y, a]) => ({
  x: x!, y: y!, winkel: a! * 14 - 20, verzoegerung: a! * 0.4,
  inhalt: <svg viewBox="0 0 40 40" className="size-14"><Kristall art={a!} /></svg>,
}));

const NEU: Record<number, string> = {
  1: 'Jede Zahl sagt, wie viele Kristalle rings um sie liegen.',
  4: 'Neu: Felsen. Unter ihnen liegt nie etwas.',
  7: 'Neu: Nebel. Das Feld ist leer, verrät aber seine Zahl nicht.',
  10: 'Neu: Riesenkristalle. Sie zählen in den Zahlen doppelt.',
};
const ZAHLFARBEN = ['', '#7dd3fc', '#86efac', '#fda4af', '#fcd34d', '#d8b4fe', '#fdba74', '#f9a8d4', '#fff'];

function WerkzeugKnopf({ wort, an, farbe, onClick, children }: { wort: string; an: boolean; farbe: string; onClick: () => void; children: ReactNode }) {
  // Zustandsfarben inline: `.spielknopf` überstimmt Tailwind.
  return (
    <button
      type="button"
      aria-pressed={an}
      onClick={onClick}
      className="spielknopf h-14 [@media(max-height:600px)]:h-11 flex-1 touch-none text-base font-black md:text-xl max-[359px]:text-sm"
      style={{ background: an ? farbe : 'rgba(0,0,0,.45)', color: an ? '#1c1206' : '#fff', borderColor: an ? '#fff' : 'rgba(255,255,255,.28)', borderWidth: an ? 3 : 1 }}
    >
      <svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true">{children}</svg>
      {wort}
    </button>
  );
}

export function GemDig({ onScore, onGameOver, settings, bestScore, istErsteRunde, level: festesLevel, startLevel, onLevel }: GameProps) {
  const haken = (globalThis as Haken).__gemLevel;
  const [gestartet, setGestartet] = useState(!istErsteRunde || !!haken);
  const [z, zeigen] = useState(() => neuerZustand(festesLevel ?? haken ?? levelStand.anfang(startLevel)));
  // Der gültige Stand liegt in der Ref: Töne gehören nicht in einen Updater, und schnelle Tipps müssen den vorigen kennen.
  const zRef = useRef(z);
  const setzen = useCallback((neu: Zustand) => {
    zRef.current = neu;
    zeigen(neu);
  }, []);
  const [werkzeug, setWerkzeug] = useState<Werkzeug>('graben');
  const [druck, setDruck] = useState<{ feld: number; gehalten: boolean } | null>(null);
  const brettRef = useRef<SVGSVGElement>(null);
  const uhr = useRef(0);
  const finger = useRef<{ id: number; feld: number } | null>(null);
  const gemeldet = useRef(false);
  const ruhig = settings.reducedMotion;
  const { level, feld } = z.raetsel;
  const { breite, hoehe, werte, nebel } = feld;
  const ort = ortFuer(level);
  const p = punkte(z);

  useEffect(() => () => window.clearTimeout(uhr.current), []);
  useEffect(() => {
    if ((globalThis as Haken).__gemLevel) (globalThis as Haken).__gemStand = () => zRef.current;
  }, []);

  const tun = useCallback((i: number, w: Werkzeug) => {
    const alt = zRef.current;
    const neu = ziehen(alt, i, w);
    if (neu === alt) return;
    setzen(neu);
    const { art, felder } = neu.zug;
    if (art === 'bergen') {
      sfx('gut', Math.min(12, neu.geborgen - 1));
      haptik('perfekt');
    } else if (art === 'graben') {
      sfx('klick', Math.min(9, felder.length - 1));
      haptik('gut');
    } else {
      sfx('schlecht');
      haptik('fehler');
      if (!ruhig) brettRef.current?.animate({ transform: ['none', 'translateX(-9px)', 'translateX(8px)', 'translateX(-5px)', 'none'] }, { duration: 320 });
    }
  }, [ruhig, setzen]);

  const feldUnter = (e: PointerEvent<SVGSVGElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - k.left) / k.width) * breite);
    const y = Math.floor(((e.clientY - k.top) / k.height) * hoehe);
    return x >= 0 && y >= 0 && x < breite && y < hoehe ? y * breite + x : -1;
  };
  const loslassen = () => {
    window.clearTimeout(uhr.current);
    finger.current = null;
    setDruck(null);
  };
  const beiDruck = (e: PointerEvent<SVGSVGElement>) => {
    const i = feldUnter(e);
    if (finger.current || i < 0 || z.phase !== 'spielt') return;
    finger.current = { id: e.pointerId, feld: i };
    setDruck({ feld: i, gehalten: false });
    if (z.wissen[i] === VERDECKT && werte[i] !== FELS)
      uhr.current = window.setTimeout(() => {
        // Finger bleibt vermerkt, sein Loslassen zählt dann nicht mehr als Antippen.
        if (finger.current) finger.current.feld = -1;
        setDruck(null);
        tun(i, werkzeug === 'graben' ? 'bergen' : 'graben');
      }, HALTEN_MS);
  };
  const beiZug = (e: PointerEvent<SVGSVGElement>) => {
    const f = finger.current;
    // Weggezogen heißt abgebrochen: Ein falsches Feld kostet ein Herz.
    if (f?.id === e.pointerId && f.feld >= 0 && feldUnter(e) !== f.feld) {
      window.clearTimeout(uhr.current);
      f.feld = -1;
      setDruck(null);
    }
  };
  const beiHoch = (e: PointerEvent<SVGSVGElement>) => {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    loslassen();
    if (f.feld >= 0) tun(f.feld, werkzeug);
  };

  const meldeLevel = (n: number) => {
    // Im Duell nichts merken: Ein vorgegebenes Level ist kein Fortschritt.
    levelStand.setzen(n);
    onLevel?.(n);
  };
  const beiLevel = (n: number) => {
    if (festesLevel !== undefined || zRef.current.phase !== 'spielt') return;
    meldeLevel(n);
    setzen(neuerZustand(n));
  };
  const beiTipp = () => {
    sfx('klick', 5);
    setzen(tippGeben(zRef.current));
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
    // Erst das freigelegte Feld ansehen, bei einer Niederlage länger: Dort sieht man, was noch lag.
    const t = window.setTimeout(() => enden.current(punkte(zRef.current), gewonnen), gewonnen ? 1500 : 2400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.phase]);

  const nachbarn = useMemo(() => new Set(druck && z.wissen[druck.feld] === 0 && !nebel[druck.feld] ? z.nb[druck.feld] : []), [druck, nebel, z.nb, z.wissen]);

  if (!gestartet)
    return (
      <Startbildschirm
        titel="Gem Dig"
        untertitel="Lies die Zahlen und finde jeden Kristall. Raten musst du nie."
        bestScore={bestScore}
        verlauf="linear-gradient(160deg, #a855f7 0%, #6d28d9 45%, #0e7490 100%)"
        deko={DEKO}
        Symbol={SchatzIcon}
        knopfFarbe="#5b21b6"
        onStart={() => setGestartet(true)}
      />
    );

  const gewonnen = z.phase === 'gewonnen';
  const zu = (i: number) => z.wissen[i] === VERDECKT && !gewonnen && werte[i] !== FELS;
  const offenBei = (i: number) => (dx: number, dy: number) => {
    const [x, y] = [(i % breite) + dx, Math.floor(i / breite) + dy];
    // Am Rand geht die Erde nahtlos in den Rahmen über.
    return x >= 0 && y >= 0 && x < breite && y < hoehe && !zu(y * breite + x);
  };
  const lage = (i: number) => `translate(${(i % breite) * F} ${Math.floor(i / breite) * F})`;
  const alle = werte.map((_, i) => i);
  const verdeckt = alle.filter(zu);
  const vonX = z.zug.von % breite;
  const vonY = Math.floor(z.zug.von / breite);
  const weit = (i: number) => Math.max(Math.abs((i % breite) - vonX), Math.abs(Math.floor(i / breite) - vonY));
  // Was gerade aufging, fällt Ring um Ring; am Ende auch alles, was noch lag.
  const fallend = [...new Set([...(z.zug.art === 'graben' || z.zug.art === 'nichts' ? z.zug.felder : []), ...(gewonnen ? alle.filter((i) => z.wissen[i] === VERDECKT && werte[i] !== FELS) : [])])];
  const noch = fehlen(z);
  const zahlName = (i: number) => (nebel[i] ? 'Nebel' : `Zahl ${z.zahlen[i]}`);

  const status =
    z.phase === 'verloren' ? 'Kein Herz mehr. So hätten die übrigen gelegen.'
    : gewonnen ? (z.herzen === HERZEN ? 'Alle gefunden, ganz ohne Fehler!' : 'Alle Kristalle gefunden!')
    : z.tipp ? tippText(z, z.tipp)
    : z.zug.art === 'zerbrochen' ? 'Dort lag ein Kristall! Dafür gibt es „Bergen“.'
    : z.zug.art === 'nichts' ? 'Dort liegt nichts. Das kostet ein Herz.'
    : NEU[level] && z.zug.nr === 0 ? NEU[level]
    : level === 1 && z.zug.nr === 1 ? 'Hier liegt sicher nichts: Graben. Hier liegt einer: Bergen.'
    : level <= 2 && z.zug.nr <= 4 ? 'Halte ein Feld gedrückt, dann nimmst du das andere Werkzeug.'
    : level <= 6 && z.zug.nr >= 5 && z.zug.nr <= 8 ? 'Sind um eine Zahl alle gefunden, tippe sie an. Der Rest geht auf.'
    : ort.name;

  return (
    <div className="spielseite relative flex min-h-0 flex-1 flex-col items-center gap-2 overflow-hidden px-3 [@media(max-height:600px)]:gap-1.5 pt-2 pb-2 text-white">
      <Hoehle ort={ort} />
      <div className="relative flex w-full max-w-lg items-center justify-between gap-2 text-sm font-bold">
        <div className="flex items-center">
          <button type="button" onClick={() => beiLevel(level - 1)} disabled={level <= 1 || festesLevel !== undefined} aria-label="Voriges Level" className="spielknopf text-base leading-none" style={{ background: 'rgba(0,0,0,.4)' }}>‹</button>
          <span className="w-[4.4rem] text-center tabular-nums">Level {level}</span>
          <button type="button" onClick={() => beiLevel(level + 1)} disabled={festesLevel !== undefined} aria-label="Nächstes Level" className="spielknopf text-base leading-none" style={{ background: 'rgba(0,0,0,.4)' }}>›</button>
        </div>
        <div className="flex h-9 items-center gap-2 rounded-2xl border border-white/20 bg-black/40 px-3 max-[359px]:px-2">
          <span className="flex items-center gap-1 text-lg tabular-nums" aria-label={`Noch ${noch} Kristalle`}>
            <svg viewBox="4 4 32 32" className="size-5" aria-hidden="true"><Kristall art={2} /></svg>{noch}
          </span>
          <span className="flex" role="img" aria-label={`${z.herzen} von ${HERZEN} Herzen`}>
            {Array.from({ length: HERZEN }, (_, k) => (
              <svg key={k} viewBox="0 0 24 24" className="size-5">
                <path d="M12,21 C2,13.500 2,8 5,5 C8,2.500 11,4 12,7 C13,4 16,2.500 19,5 C22,8 22,13.500 12,21 Z" fill={k < z.herzen ? '#ff5470' : 'none'} stroke={k < z.herzen ? '#fff' : '#ffffff80'} strokeWidth={1.8} />
              </svg>
            ))}
          </span>
        </div>
      </div>

      <div className="spielbuehne">
        <svg
          ref={brettRef}
          viewBox={`0 0 ${breite * F} ${hoehe * F}`}
          className="spielbrett block touch-none select-none"
          style={{ '--vz': breite / hoehe, borderRadius: 14, overflow: 'hidden', boxShadow: `0 0 0 4px ${ort.block[1]}, 0 0 0 6px ${ort.block[2]}66, 0 18px 40px -8px rgba(0,0,0,.75)` } as CSSProperties}
          role="group"
          aria-label={`Gem Dig, Level ${level}, ${ort.name}. Noch ${noch} Kristalle.`}
          onPointerDown={beiDruck}
          onPointerMove={beiZug}
          onPointerUp={beiHoch}
          onPointerCancel={loslassen}
          onPointerLeave={loslassen}
        >
          {alle.map((i) => (
            <rect key={i} x={(i % breite) * F} y={Math.floor(i / breite) * F} width={F + 0.4} height={F + 0.4} fill={ort.boden[((i % breite) + Math.floor(i / breite)) % 2]} />
          ))}
          {verdeckt.map((i) => <g key={i} transform={lage(i)}><ErdWand offen={offenBei(i)} ort={ort} /></g>)}
          {alle.filter((i) => !zu(i)).map((i) => {
            const w = werte[i]!;
            if (w === FELS) return <g key={i} transform={lage(i)}><Fels i={i} /></g>;
            if (z.zerbrochen[i]) return <g key={i} transform={lage(i)}><g className="gem-pop"><Scherben /></g></g>;
            if (w > 0)
              return (
                <g key={i} transform={lage(i)}>
                  <ellipse cx={20} cy={34} rx={13} ry={3} fill="#000" opacity={0.35} />
                  <g className="gem-pop"><Kristall art={Math.floor(streu(i, 7) * 4)} riese={w === 2} /></g>
                  {w === 2 && <g><circle cx={32} cy={8} r={7} fill="#1c1206" stroke="#ffd766" strokeWidth={1.5} /><text x={32} y={11.8} textAnchor="middle" fontSize={11} fontWeight={900} fill="#fff">2</text></g>}
                  {!ruhig && z.zug.art === 'bergen' && z.zug.von === i && <Funken farbe={ort.licht} />}
                </g>
              );
            if (nebel[i]) return <g key={i} transform={lage(i)}><Nebel /></g>;
            const zahl = z.zahlen[i]!;
            if (!zahl) return null;
            // Erledigte Zahlen treten zurück, damit das Auge an den offenen hängen bleibt.
            const erledigt = !z.nb[i]!.some(zu);
            return (
              <text key={i} x={(i % breite) * F + 20} y={Math.floor(i / breite) * F + 31} textAnchor="middle" fontSize={26} fontWeight={900} fill={ZAHLFARBEN[Math.min(8, zahl)]} opacity={erledigt ? 0.42 : 1} style={{ transition: 'opacity .3s' }}>
                {zahl}
              </text>
            );
          })}
          {verdeckt.map((i) => (
            <g
              key={i}
              transform={lage(i)}
              role="button"
              tabIndex={0}
              aria-label={`Verdeckt, Spalte ${(i % breite) + 1}, Reihe ${Math.floor(i / breite) + 1}. Daneben: ${z.nb[i]!.filter((j) => z.wissen[j] === 0).map(zahlName).join(', ') || 'nichts Offenes'}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  tun(i, werkzeug);
                }
              }}
            >
              <ErdDecke i={i} offen={offenBei(i)} ort={ort} hell={druck?.feld === i || nachbarn.has(i)} />
              {z.phase === 'verloren' && werte[i]! > 0 && <g opacity={0.85} transform="translate(6 6) scale(.7)"><Kristall art={Math.floor(streu(i, 7) * 4)} riese={werte[i] === 2} /></g>}
            </g>
          ))}
          <g key={z.zug.nr} pointerEvents="none">
            {fallend.map((i) => (
              <g key={i} transform={lage(i)}>
                <g className="gem-faellt" style={{ animationDelay: ruhig ? '0ms' : `${weit(i) * WELLE_MS}ms` }}>
                  <ErdDecke i={i} offen={() => true} ort={ort} hell={false} />
                </g>
              </g>
            ))}
          </g>
          {z.tipp && (
            <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {z.tipp.quelle.map((i) => <g key={i} transform={lage(i)}><circle cx={20} cy={21} r={17} stroke="#fff" strokeWidth={3} /></g>)}
              {[...z.tipp.leer, ...z.tipp.kristall].map((i) => (
                <g key={i} transform={lage(i)}>
                  <rect x={3} y={3} width={34} height={34} rx={8} fill="#000" fillOpacity={0.5} stroke="#fff" strokeWidth={2.4} strokeDasharray="6 5" />
                  {z.tipp!.kristall.includes(i)
                    ? <g transform="translate(8 8) scale(.6)"><Kristall art={2} /></g>
                    : <g transform="translate(8 8)" style={{ color: '#fde68a' }}><Schaufel /></g>}
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* Feste Höhe, damit das Brett nicht springt. */}
      <p role="status" className="relative flex h-10 max-w-md [@media(max-height:600px)]:h-9 items-center text-center text-sm leading-tight font-bold md:text-lg" style={{ textShadow: '0 1px 3px #000' }}>{status}</p>

      <div className="relative flex w-full max-w-lg items-stretch gap-2">
        <WerkzeugKnopf wort="Graben" an={werkzeug === 'graben'} farbe="#fbbf60" onClick={() => setWerkzeug('graben')}><Schaufel /></WerkzeugKnopf>
        <WerkzeugKnopf wort="Bergen" an={werkzeug === 'bergen'} farbe="#7be0ff" onClick={() => setWerkzeug('bergen')}><g transform="translate(-1 -1) scale(.65)"><Kristall art={2} /></g></WerkzeugKnopf>
        <button type="button" onClick={beiTipp} disabled={z.phase !== 'spielt'} className="spielknopf h-14 [@media(max-height:600px)]:h-11 text-base font-black max-[359px]:text-sm" style={{ background: 'rgba(0,0,0,.45)', borderColor: 'rgba(255,255,255,.28)' }}>Tipp</button>
      </div>
    </div>
  );
}
