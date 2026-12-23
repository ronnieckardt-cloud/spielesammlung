import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Komboherz } from '../../core/Komboherz';
import { Kulisse } from '../../core/Kulisse';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { levelstand } from '../../core/levelstand';
import type { GameProps } from '../../core/types';
import { Band } from './Band';
import { RhythmusIcon } from './Icon';
import { klangStarten } from './klang';
import type { Klang } from './klang';
import { AB_LANG, AB_VIER } from './lied';
import { druecken, faktor, loslassen, neueRunde, sek, takt, zuenden } from './logik';
import type { Meldung, Runde } from './logik';
import { FARBEN, spurUnter, zeichnen } from './zeichnen';
import type { Buehne } from './zeichnen';

/**
 * Beat Parade: Die Noten kommen die Straße herunter, getippt wird, wenn sie auf der Taste liegen. Gerechnet wird in
 * `lied.ts` und `logik.ts`. Der Lauf liegt in einer Ref, React rendert nur, wenn sich an der Anzeige etwas ändert.
 */
type Haken = { __beatLevel?: number; __beatRunde?: () => Runde };
const levelStand = levelstand();
/** So weit im Voraus wird die Begleitung eingeplant. */
const PLANEN = 0.16;

const DEKO: readonly DekoTeil[] = [[8, 14], [82, 18], [86, 70], [7, 74]].map(([x, y], i) => ({
  x: x!, y: y!, winkel: i * 12 - 18, verzoegerung: i * 0.4,
  inhalt: <span className="grid size-14 place-items-center rounded-full border-4 border-white text-3xl text-white shadow-xl" style={{ background: FARBEN[i] }}>{'♪♫♩♬'[i]}</span>,
}));

const NEU: Record<number, string> = {
  1: 'Tippe eine Note an, sobald sie auf ihrer Taste liegt.',
  2: 'Zehn Treffer am Stück bringen doppelte Punkte, zwanzig dreifache.',
  [AB_LANG]: 'Neu: Lange Noten. Finger liegen lassen, bis der Schweif durch ist.',
  [AB_VIER]: 'Neu: Eine vierte Taste, blau mit Stern.',
};

type Phase = 'bereit' | 'laeuft' | 'pause' | 'ende';

export function BeatParade({ onScore, onGameOver, settings, bestScore, istErsteRunde, level: festesLevel, startLevel, onLevel }: GameProps) {
  const haken = (globalThis as Haken).__beatLevel;
  const [gestartet, setGestartet] = useState(!istErsteRunde || !!haken);
  const rundeRef = useRef<Runde | null>(null);
  const r = (rundeRef.current ??= neueRunde(festesLevel ?? haken ?? levelStand.anfang(startLevel)));
  const [phase, setPhase] = useState<Phase>('bereit');
  const [, auffrischen] = useState(0);
  const klang = useRef<Klang | null>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const buehne = useRef<Buehne>({ funken: [], gedrueckt: [false, false, false, false], ruhig: settings.reducedMotion });
  buehne.current.ruhig = settings.reducedMotion;
  const finger = useRef(new Map<number, number>());
  const enden = useRef<Record<number, () => void>>({});
  const geplant = useRef(0);
  const { lied } = r;

  useEffect(() => {
    if ((globalThis as Haken).__beatLevel) (globalThis as Haken).__beatRunde = () => rundeRef.current!;
    return () => klang.current?.aufraeumen();
  }, []);

  const melde = useCallback((m: Meldung) => {
    const lauf = rundeRef.current!;
    const funke = (spur: number, art: Buehne['funken'][number]['art']) => {
      buehne.current.funken = [...buehne.current.funken.filter((f) => f.spur !== spur), { spur, art, alter: 0 }];
    };
    if (m.art === 'treffer') {
      const note = lauf.lied.noten[m.note]!;
      const stopp = klang.current?.ton(note.midi, sek(lauf.lied, note.laenge), m.wertung === 'perfekt');
      if (note.lang && stopp) enden.current[m.note] = stopp;
      funke(m.spur, m.wertung);
    } else if (m.art === 'verpasst') funke(m.spur, 'verpasst');
    else if (m.art === 'leer') {
      klang.current?.daneben();
      funke(m.spur, 'leer');
    } else if (m.art === 'losgelassen') enden.current[m.note]?.();
    else if (m.art === 'gehalten') funke(m.spur, 'perfekt');
    else if (m.art === 'feuerBereit') haptik('perfekt');
    else if (m.art === 'ende') setPhase('ende');
    auffrischen((n) => n + 1);
  }, []);

  // Uhr, Begleitung und Bild.
  useEffect(() => {
    if (!gestartet) return;
    const bild = leinwand.current!;
    const c = bild.getContext('2d')!;
    let breite = 0;
    let hoehe = 0;
    const messen = () => {
      const k = bild.getBoundingClientRect();
      const dichte = Math.min(2, window.devicePixelRatio || 1);
      [breite, hoehe] = [k.width, k.height];
      bild.width = Math.round(breite * dichte);
      bild.height = Math.round(hoehe * dichte);
      c.setTransform(dichte, 0, 0, dichte, 0, 0);
    };
    const waechter = new ResizeObserver(messen);
    waechter.observe(bild);
    messen();
    let letzte = performance.now();
    let gezaehlt = Math.floor(rundeRef.current!.zeit / sek(lied, 1));
    let warFeuer = false;
    let id = 0;
    const lauf = (jetzt: number) => {
      const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000));
      letzte = jetzt;
      const l = rundeRef.current!;
      if (phase === 'laeuft') {
        takt(l, dt, melde);
        const b = l.lied.begleitung;
        while (geplant.current < b.length && sek(l.lied, b[geplant.current]!.schlag) < l.zeit + PLANEN) {
          const e = b[geplant.current++]!;
          klang.current?.planen(e, sek(l.lied, e.schlag) - l.zeit, sek(l.lied, e.laenge));
        }
        const schlag = Math.floor(l.zeit / sek(l.lied, 1));
        if (schlag !== gezaehlt) {
          gezaehlt = schlag;
          if (schlag < 0) {
            klang.current?.zaehlen(schlag === -4);
            auffrischen((n) => n + 1);
          }
        }
        if (warFeuer !== l.feuerRest > 0) {
          warFeuer = l.feuerRest > 0;
          auffrischen((n) => n + 1);
        }
      }
      buehne.current.funken = buehne.current.funken.map((f) => ({ ...f, alter: f.alter + dt })).filter((f) => f.alter < 0.55);
      zeichnen(c, breite, hoehe, l, buehne.current);
      id = requestAnimationFrame(lauf);
    };
    id = requestAnimationFrame(lauf);
    return () => {
      cancelAnimationFrame(id);
      waechter.disconnect();
    };
  }, [gestartet, lied, melde, phase]);

  // Beim App-Wechsel anhalten. Weiter geht es zwei Schläge vorher, damit man wieder hineinfindet.
  useEffect(() => {
    const weg = () => document.hidden && setPhase((p) => (p === 'laeuft' ? 'pause' : p));
    document.addEventListener('visibilitychange', weg);
    return () => document.removeEventListener('visibilitychange', weg);
  }, []);

  const los = () => {
    if (phase !== 'bereit' && phase !== 'pause') return;
    const lauf = rundeRef.current!;
    klang.current?.aufraeumen();
    klang.current = klangStarten(settings.sound);
    if (phase === 'pause') {
      lauf.zeit -= sek(lauf.lied, 2);
      lauf.haelt = [-1, -1, -1, -1];
      const naechste = lauf.lied.begleitung.findIndex((e) => sek(lauf.lied, e.schlag) >= lauf.zeit);
      geplant.current = naechste < 0 ? lauf.lied.begleitung.length : naechste;
    }
    setPhase('laeuft');
  };

  const beiDruck = (e: PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'laeuft') return los();
    const k = e.currentTarget.getBoundingClientRect();
    const spur = spurUnter(e.clientX - k.left, k.width, lied.spuren);
    finger.current.set(e.pointerId, spur);
    buehne.current.gedrueckt[spur] = true;
    druecken(rundeRef.current!, spur, melde);
  };
  const beiHoch = (e: { pointerId: number }) => {
    const spur = finger.current.get(e.pointerId);
    if (spur === undefined) return;
    finger.current.delete(e.pointerId);
    if ([...finger.current.values()].includes(spur)) return;
    buehne.current.gedrueckt[spur] = false;
    loslassen(rundeRef.current!, spur, melde);
  };

  // Nur Zugabe für die Entwicklung am Rechner.
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const spur = ['d', 'f', 'j', 'k'].indexOf(e.key);
      if (spur < 0 || e.repeat || phase !== 'laeuft') return;
      buehne.current.gedrueckt[spur] = e.type === 'keydown';
      if (e.type === 'keydown') druecken(rundeRef.current!, spur, melde);
      else loslassen(rundeRef.current!, spur, melde);
    };
    window.addEventListener('keydown', taste);
    window.addEventListener('keyup', taste);
    return () => {
      window.removeEventListener('keydown', taste);
      window.removeEventListener('keyup', taste);
    };
  }, [melde, phase]);

  const meldeLevel = (l: number) => {
    // Im Duell nichts merken: Ein vorgegebenes Level ist kein Fortschritt.
    levelStand.setzen(l);
    onLevel?.(l);
  };
  const beiLevel = (l: number) => {
    if (festesLevel !== undefined || phase !== 'bereit') return;
    meldeLevel(l);
    rundeRef.current = neueRunde(l);
    auffrischen((n) => n + 1);
  };

  useEffect(() => {
    if (gestartet) onScore(r.punkte);
  }, [gestartet, onScore, r.punkte]);

  const fertig = useRef(onGameOver);
  fertig.current = onGameOver;
  useEffect(() => {
    if (phase !== 'ende') return;
    const l = rundeRef.current!;
    haptik(l.gewonnen ? 'jubel' : 'ende');
    if (l.gewonnen && festesLevel === undefined) meldeLevel(l.lied.level + 1);
    const t = window.setTimeout(() => fertig.current(l.punkte, l.gewonnen), 2200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!gestartet)
    return (
      <Startbildschirm
        titel="Beat Parade"
        untertitel="Tippe im Takt und spiel die Melodie. Die Band wartet auf dich!"
        bestScore={bestScore}
        verlauf="linear-gradient(165deg, #ff7a5c 0%, #c026d3 48%, #3b0f7a 100%)"
        deko={DEKO}
        Symbol={RhythmusIcon}
        knopfFarbe="#86198f"
        onStart={() => setGestartet(true)}
      />
    );

  const f = faktor(r.serie);
  const feuer = r.feuerRest > 0;
  const bereit = r.feuer >= 1 && phase === 'laeuft';
  const zahl = phase === 'laeuft' && r.zeit < 0 ? Math.ceil(-r.zeit / sek(lied, 1)) : 0;
  const quote = Math.round((100 * (r.zahl.perfekt + r.zahl.gut)) / lied.noten.length);
  const laune = r.stimmung;

  return (
    <div className="spielseite mit-kulisse relative flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-hidden px-2 pt-2 pb-2">
      <Kulisse art="konzert" />
      <div className="flex w-full max-w-xl items-center justify-between gap-2 px-1 text-sm font-bold">
        <span className="min-w-0 truncate rounded-full bg-black/45 px-3 py-1.5">Lied {lied.level} · {lied.name}</span>
        <span className="flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5" role="img" aria-label={`Stimmung ${Math.round(laune)} von 100`}>
          <span aria-hidden="true">{laune < 30 ? '😟' : laune < 70 ? '🙂' : '🤩'}</span>
          <span className="block h-2.5 w-20 overflow-hidden rounded-full bg-white/25 md:w-36">
            <span className="block h-full rounded-full" style={{ width: `${laune}%`, background: laune < 30 ? '#ff6b6b' : laune < 70 ? '#ffc93c' : '#4ade80', transition: 'width .2s' }} />
          </span>
        </span>
      </div>

      <div className="flex h-[15vh] max-h-44 min-h-14 w-full justify-center">
        <Band takt={sek(lied, laune < 30 ? 2 : 1)} spielt={phase === 'laeuft' && r.zeit >= 0 && !settings.reducedMotion} froh={laune >= 70 || r.gewonnen} />
      </div>

      <div className="relative min-h-0 w-full max-w-xl flex-1">
        <canvas
          ref={leinwand}
          className="block size-full touch-none select-none"
          role="img"
          aria-label={`Notenstraße mit ${lied.spuren} Tasten`}
          onPointerDown={beiDruck}
          onPointerUp={beiHoch}
          onPointerCancel={beiHoch}
          onPointerLeave={beiHoch}
        />
        <div className="pointer-events-none absolute top-1 left-0 w-24 text-center">
          <p className="text-3xl leading-none font-black tabular-nums md:text-5xl">{r.punkte}</p>
          {f * (feuer ? 2 : 1) > 1 && <Komboherz kombo={f * (feuer ? 2 : 1)} ruhig={settings.reducedMotion} beschriftung="Faktor" className="mx-auto mt-1" />}
        </div>
        <button
          type="button"
          disabled={!bereit}
          onPointerDown={() => {
            if (zuenden(rundeRef.current!)) {
              haptik('jubel');
              auffrischen((n) => n + 1);
            }
          }}
          aria-label="Feuerwerk zünden, doppelte Punkte"
          className="absolute top-1 right-0 grid w-[4.6rem] touch-none justify-items-center gap-0.5 rounded-2xl border-2 px-1 py-1.5 text-[0.7rem] leading-tight font-black md:w-28 md:text-base"
          style={{ background: feuer ? '#ff8a00' : bereit ? '#ffd766' : 'rgba(12,6,32,.7)', color: bereit ? '#3a1d00' : '#fff', borderColor: bereit || feuer ? '#fff' : 'rgba(255,255,255,.3)', textShadow: bereit ? 'none' : undefined }}
        >
          <span className="text-2xl leading-none md:text-4xl" aria-hidden="true">🎆</span>
          {feuer ? 'Doppelt!' : bereit ? 'Zünden!' : 'Feuerwerk'}
          <span className="block h-1.5 w-full overflow-hidden rounded-full bg-white/25"><span className="block h-full bg-[#ff8a00]" style={{ width: `${feuer ? 100 : r.feuer * 100}%` }} /></span>
        </button>

        {zahl > 0 && <p className="pointer-events-none absolute inset-x-0 top-[34%] text-center text-7xl font-black md:text-9xl" key={zahl}>{zahl}</p>}

        {(phase === 'bereit' || phase === 'pause' || phase === 'ende') && (
          <div className="pointer-events-none absolute inset-x-0 top-[26%] flex justify-center px-3">
            <div className="grid max-w-sm justify-items-center gap-2 rounded-3xl border-2 border-white/80 bg-[#1a0b38] px-5 py-3 text-center shadow-2xl">
              {phase === 'ende' ? (
                <>
                  <p className="text-2xl font-black">{r.gewonnen ? (r.zahl.verpasst ? 'Zugabe! Zugabe!' : 'Fehlerfrei! +200') : 'Das Publikum ist gegangen.'}</p>
                  <p className="text-sm font-bold">{quote} % getroffen · beste Serie {r.besteSerie}</p>
                </>
              ) : phase === 'pause' ? (
                <><p className="text-xl font-black">Pause</p><p className="text-sm font-bold">Tippe, um weiterzuspielen.</p></>
              ) : (
                <>
                  <div className="pointer-events-auto flex items-center gap-2">
                    <button type="button" className="spielknopf" onClick={() => beiLevel(lied.level - 1)} disabled={lied.level <= 1 || festesLevel !== undefined} aria-label="Voriges Lied">‹</button>
                    <p className="w-36 text-lg leading-tight font-black">{lied.name}<span className="block text-xs font-bold text-white/80">Lied {lied.level} · Tempo {lied.bpm}</span></p>
                    <button type="button" className="spielknopf" onClick={() => beiLevel(lied.level + 1)} disabled={festesLevel !== undefined} aria-label="Nächstes Lied">›</button>
                  </div>
                  <p className="text-sm leading-snug font-bold">{NEU[lied.level] ?? 'Ist das Feuerwerk voll, zünde es, wenn viele Noten kommen.'}</p>
                  <button type="button" className="pointer-events-auto rounded-2xl bg-white px-6 py-2 text-lg font-black text-[#86198f]" style={{ textShadow: 'none' }} onClick={los}>Los geht’s</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
