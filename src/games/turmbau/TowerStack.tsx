import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Komboherz } from '../../core/Komboherz';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import { TurmbauIcon } from './Icon';
import { AUSLENKUNG, ETAPPE_LAENGE, JOKER_MAX, absetzen, anbauMoeglich, anbauen, etappeFuer, faktor, hoehe, neuerTurm, takt, verlangsamen, zeitlupeMoeglich } from './logik';
import type { Meldung, Turm } from './logik';
import { stilFuer } from './stile';
import type { Szene } from './szene';

/**
 * Tower Stack. Regeln in `logik.ts`, Bild in `szene.ts`; hier kommen Finger, Uhr und Anzeige zusammen. Der Turm lebt in
 * einer Ref, React zeichnet nur, wenn ein Stockwerk sitzt.
 */
type Start = { hoehe?: number; joker?: number; serie?: number; breite?: number; weg?: number; vorbei?: boolean };
type Haken = { __turmStart?: Start; __turmStand?: () => Turm };

/** So lange sieht man am Ende seinen ganzen Turm, bevor das Rundenende kommt. */
const ENDE_MS = 3200;

function turmAb(s: Start | undefined): Turm {
  const t = neuerTurm();
  if (!s) return t;
  const b = s.breite ?? 3;
  for (let i = 0; i < (s.hoehe ?? 0); i++) t.stock.push({ x: 0, z: 0, b, t: b });
  return { ...t, joker: s.joker ?? t.joker, serie: s.serie ?? 0, weg: s.weg ?? 0, punkte: (s.hoehe ?? 0) * 20 };
}

const DEKO: readonly DekoTeil[] = [[12, 15, 0, '#ffd23f'], [84, 20, 0.7, '#7fd6f5'], [88, 72, 0.3, '#ff9ac4'], [9, 76, 1.1, '#8ef0b0']].map(([x, y, w, f]) => ({
  x: x as number, y: y as number, winkel: 0, verzoegerung: w as number,
  inhalt: (
    <svg viewBox="0 0 40 34" className="size-14">
      <path d="M0,10 L20,20 L20,34 L0,24 Z" fill={f as string} />
      <path d="M40,10 L20,20 L20,34 L40,24 Z" fill={f as string} style={{ filter: 'brightness(.78)' }} />
      <path d="M20,0 L40,10 L20,20 L0,10 Z" fill="#fff" />
    </svg>
  ),
}));

const GLAS = 'rounded-2xl border border-white/20 bg-black/40 backdrop-blur-sm';

function JokerKnopf({ wort, an, dringend, onClick, children }: { wort: string; an: boolean; dringend: boolean; onClick: () => void; children: ReactNode }) {
  // Zustandsfarben inline: `.spielknopf` überstimmt Tailwind.
  return (
    <button
      type="button"
      disabled={!an}
      onClick={onClick}
      className="spielknopf pointer-events-auto h-14 flex-1 touch-none gap-2 text-base font-black"
      style={{ background: dringend ? '#facc15' : 'rgba(10,15,40,.62)', color: dringend ? '#422006' : '#fff', borderColor: dringend ? '#fff' : 'rgba(255,255,255,.3)', opacity: an ? 1 : 0.5 }}
    >
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
      {wort}
    </button>
  );
}

export function TowerStack({ onScore, onGameOver, bestScore, istErsteRunde, settings }: GameProps) {
  const haken = (globalThis as Haken).__turmStart;
  const [gestartet, setGestartet] = useState(!istErsteRunde || !!haken);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [ansage, setAnsage] = useState<{ nr: number; titel: string; text: string } | null>(null);
  const [, neuZeichnen] = useState(0);
  const turmRef = useRef<Turm | null>(null);
  const hole = useCallback(() => (turmRef.current ??= turmAb((globalThis as Haken).__turmStart)), []);
  const leinwandRef = useRef<HTMLCanvasElement>(null);
  const buehneRef = useRef<HTMLDivElement>(null);
  const szeneRef = useRef<Szene | null>(null);
  const gemeldet = useRef(false);
  const zeitgeber = useRef<number[]>([]);
  const spaeter = useCallback((tun: () => void, ms: number) => zeitgeber.current.push(window.setTimeout(tun, ms)), []);
  useEffect(() => () => zeitgeber.current.forEach((t) => window.clearTimeout(t)), []);
  const enden = useRef(onGameOver);
  enden.current = onGameOver;
  const auffrischen = useCallback(() => neuZeichnen((n) => n + 1), []);

  const ansagen = useCallback((titel: string, text: string) => {
    const nr = performance.now();
    setAnsage({ nr, titel, text });
    spaeter(() => setAnsage((a) => (a?.nr === nr ? null : a)), 1700);
  }, [spaeter]);

  const melden = useCallback((m: Meldung) => {
    const t = hole();
    szeneRef.current?.melden(m, t);
    if (m.art === 'gesetzt') {
      if (m.genau) sfx('gut', 2 * Math.min(6, t.serie - 1));
      else sfx('klick', -2);
      haptik(m.genau ? 'perfekt' : 'gut');
    } else if (m.art === 'joker') {
      sfx('stufe', 7);
      ansagen('Joker!', `${JOKER_MAX} genaue hintereinander`);
    } else if (m.art === 'etappe') {
      sfx('stufe');
      haptik('jubel');
      ansagen(stilFuer(m.etappe).titel, `${(m.etappe - 1) * ETAPPE_LAENGE} Stockwerke, +${m.punkte}`);
    } else {
      sfx('ende');
      haptik('ende');
      spaeter(() => {
        if (gemeldet.current) return;
        gemeldet.current = true;
        enden.current(t.punkte, hoehe(t) >= 2 * ETAPPE_LAENGE);
      }, ENDE_MS);
    }
    onScore(t.punkte);
  }, [ansagen, hole, onScore, spaeter]);

  const setzen = useCallback(() => {
    if (!szeneRef.current) return;
    const t = hole();
    // Ein Doppeltipp darf das nächste Stockwerk nicht gleich an den Rand setzen: Dort steht es noch neben dem Turm.
    if (t.weg < AUSLENKUNG * 0.25) return;
    if (absetzen(t, melden)) auffrischen();
  }, [auffrischen, hole, melden]);

  const joker = (tun: (t: Turm) => boolean, art: 'anbau' | 'zeitlupe') => {
    const t = hole();
    if (!tun(t)) return;
    sfx('gut', 7);
    haptik('gut');
    if (art === 'anbau') szeneRef.current?.anbau(t);
    auffrischen();
  };

  useEffect(() => {
    if (!gestartet || fehler) return;
    const buehne = buehneRef.current;
    if (!buehne) return;
    // Beim Berühren, nicht beim Loslassen: Hier zählt jede Hundertstelsekunde.
    const ab = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button')) return;
      setzen();
    };
    const taste = (e: KeyboardEvent) => {
      if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter')) return;
      if (e.target instanceof Element && e.target.closest('button, a[href], input')) return;
      e.preventDefault();
      setzen();
    };
    buehne.addEventListener('pointerdown', ab, { passive: true });
    window.addEventListener('keydown', taste, { passive: false });
    return () => {
      buehne.removeEventListener('pointerdown', ab);
      window.removeEventListener('keydown', taste);
    };
  }, [gestartet, fehler, setzen]);

  useEffect(() => {
    if (!gestartet) return;
    let ab = false;
    let bild = 0;
    let beobachter: ResizeObserver | null = null;
    void (async () => {
      try {
        const { szeneBauen } = await import('./szene');
        const leinwand = leinwandRef.current;
        const buehne = buehneRef.current;
        if (ab || !leinwand || !buehne) return;
        const szene = szeneBauen(leinwand, settings.reducedMotion);
        szeneRef.current = szene;
        const messen = () => szene.groesse(buehne.clientWidth, buehne.clientHeight);
        messen();
        beobachter = new ResizeObserver(messen);
        beobachter.observe(buehne);
        setBereit(true);
        const start = (globalThis as Haken).__turmStart;
        (globalThis as Haken).__turmStand = start ? hole : undefined;
        let letzte = performance.now();
        const schleife = (jetzt: number) => {
          if (ab) return;
          // Nie negativ: Der Zeitstempel des ersten Bildes kann vor dem Ende des Aufbaus liegen.
          const dt = Math.max(0, Math.min(0.05, (jetzt - letzte) / 1000));
          letzte = jetzt;
          const t = hole();
          if (start?.weg === undefined) takt(t, dt);
          szene.zeichnen(t, dt);
          bild = requestAnimationFrame(schleife);
        };
        bild = requestAnimationFrame(schleife);
      } catch {
        if (!ab) setFehler(true);
      }
    })();
    return () => {
      ab = true;
      cancelAnimationFrame(bild);
      beobachter?.disconnect();
      szeneRef.current?.aufraeumen();
      szeneRef.current = null;
    };
  }, [gestartet, settings.reducedMotion, hole]);

  if (!gestartet) {
    return (
      <Startbildschirm
        titel="Tower Stack"
        untertitel="Tippe, wenn das Stockwerk genau über dem Turm steht. Was übersteht, bricht ab."
        bestScore={bestScore}
        verlauf="linear-gradient(170deg, #2563eb 0%, #a78bfa 45%, #fb923c 100%)"
        deko={DEKO}
        Symbol={TurmbauIcon}
        knopfFarbe="#9a3412"
        onStart={() => setGestartet(true)}
      />
    );
  }
  if (fehler) {
    return (
      <div className="grid flex-1 place-content-center gap-2 p-6 text-center">
        <p className="text-sm text-gedaempft">Der 3-D-Teil lässt sich hier nicht starten.</p>
        <p className="text-xs text-gedaempft">Alle anderen Spiele laufen weiter.</p>
      </div>
    );
  }

  const t = hole();
  const n = hoehe(t);
  const imBau = n % ETAPPE_LAENGE;
  const o = t.stock[n]!;
  const eng = t.joker > 0 && Math.min(o.b, o.t) < 1.1;

  return (
    <div ref={buehneRef} className="relative min-h-0 flex-1 touch-none overflow-hidden select-none">
      <canvas ref={leinwandRef} className="absolute inset-0 size-full" role="img" aria-label={`Turm mit ${n} Stockwerken`} />
      {!bereit && <p className="absolute inset-0 grid place-items-center text-sm text-white/80">Das Fundament wird gegossen …</p>}
      {t.zeitlupe > 0 && !t.vorbei && <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 70px 12px rgba(90,200,255,.75)' }} />}

      <div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-2.5 text-white">
        <div className={`${GLAS} w-fit px-3 py-1.5`}>
          <p className="text-base leading-tight font-black">{stilFuer(etappeFuer(n + 1)).titel}</p>
          <div className="mt-1 grid w-fit grid-cols-5 gap-1" role="img" aria-label={`${imBau} von ${ETAPPE_LAENGE} Stockwerken dieser Etappe`}>
            {Array.from({ length: ETAPPE_LAENGE }, (_, i) => (
              <span key={i} className="h-1.5 w-2.5 rounded-sm" style={i < imBau ? { background: '#ffd23f' } : { boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.55)' }} />
            ))}
          </div>
        </div>
        <div className="text-center" style={{ textShadow: '0 2px 10px rgba(0,0,0,.55)' }}>
          <p key={n} className="punkte-bumsen text-6xl leading-none font-black tabular-nums">{n}</p>
          <p className="text-xs font-bold">Stockwerke</p>
        </div>
        <div className="flex justify-end">{!t.vorbei && <Komboherz kombo={faktor(t.serie)} ruhig={settings.reducedMotion} beschriftung="Genau" />}</div>
      </div>

      {bereit && !t.vorbei && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-md flex-col items-center gap-2 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-white">
          {/* Unten vor dem Turmschaft: Oben gleitet das nächste Stockwerk herein. */}
          {ansage && (
            <div key={ansage.nr} role="status" className={`${GLAS} antwort-richtig px-5 py-1.5 text-center`}>
              <p className="text-2xl leading-tight font-black">{ansage.titel}</p>
              <p className="text-sm font-bold text-white/85">{ansage.text}</p>
            </div>
          )}
          {!ansage && n < 2 && <p className={`${GLAS} px-3 py-1.5 text-center text-sm font-semibold`}>Tippe irgendwohin, um es abzusetzen.</p>}
          {!ansage && t.zeitlupe > 0 && <p className={`${GLAS} px-3 py-1 text-sm font-bold`}>Zeitlupe: noch {t.zeitlupe}</p>}
          <div className="flex w-full items-center gap-2">
            <JokerKnopf wort="Anbau" an={anbauMoeglich(t)} dringend={eng} onClick={() => joker(anbauen, 'anbau')}>
              <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
            </JokerKnopf>
            <div className={`${GLAS} grid size-14 shrink-0 place-content-center text-center`} role="img" aria-label={`${t.joker} von ${JOKER_MAX} Jokern`}>
              <p className="text-xl leading-none font-black tabular-nums">{t.joker}</p>
              <p className="text-[11px] font-bold text-white/80">Joker</p>
            </div>
            <JokerKnopf wort="Zeitlupe" an={zeitlupeMoeglich(t)} dringend={false} onClick={() => joker(verlangsamen, 'zeitlupe')}>
              <circle cx={12} cy={13} r={8} />
              <path d="M12 9v4l2.5 2M9 2h6" />
            </JokerKnopf>
          </div>
        </div>
      )}
    </div>
  );
}
