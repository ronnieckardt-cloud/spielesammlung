import { bildzeit } from '../../core/bildzeit';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Komboherz } from '../../core/Komboherz';
import { haptik } from '../../core/haptik';
import type { GameProps } from '../../core/types';
import { Kraftbild } from './Kraftbild';
import { klangStarten } from './klang';
import type { Klang } from './klang';
import { KRAEFTE, KRAFT_IDS } from './kraefte';
import type { Kraft } from './kraefte';
import { BOSSE, HELDEN, HELD_ARTEN, faktor, naechsterRaum, neuerLauf, superLos, superMoeglich, takt, waehlen } from './logik';
import type { HeldArt, Lauf, Meldung } from './logik';
import { ORTE_DATEN } from './orte';
import { BOSS_ALLE } from './raum';
import type { Szene } from './szene';

/**
 * Arena Brawler. Regeln in `logik.ts`, Bild in `szene.ts`; hier kommen Daumen, Uhr und Anzeige zusammen. Der Lauf lebt in
 * einer Ref, React zeichnet nur bei Ereignissen.
 */
type Start = { held?: HeldArt; raum?: number; saat?: number; kraefte?: Partial<Record<Kraft, number>>; super?: number; halt?: boolean; unverwundbar?: boolean };
type Haken = { __arenaStart?: Start; __arenaStand?: () => Lauf; __arenaDaumen?: (x: number, z: number) => void; __arenaMelden?: (m: Meldung) => void };

const ENDE_MS = 1500;
const STICK = 48;
const GLAS = 'rounded-2xl border border-white/20 bg-black/45 backdrop-blur-sm';
/** Nach „Nochmal" geht es mit demselben Helden weiter; das Spiel wird dazwischen ganz neu eingehängt. */
let letzterHeld: HeldArt = 'mika';

function laufAb(s: Start | undefined, art: HeldArt, saat: number): Lauf {
  const l = neuerLauf(s?.held ?? art, s?.saat ?? saat, s?.raum ?? 1);
  Object.assign(l.kraefte, s?.kraefte);
  if (s?.super) l.held.super = s.super;
  if (s?.kraefte?.schild) l.held.schild = true;
  return l;
}

function Herzen({ da, von }: { da: number; von: number }) {
  return (
    <div className="flex gap-0.5" style={{ width: `min(${von * 1.35}rem, 31vw, 13rem)` }} role="img" aria-label={`${da} von ${von} Herzen`}>
      {Array.from({ length: von }, (_, i) => (
        <svg key={i} viewBox="0 0 24 22" className="h-5 min-w-0 flex-1 md:h-7" aria-hidden="true">
          <path d="M12 21C3 14 1 9 2.500 5.500 4.500 1 10 1 12 5.500 14 1 19.500 1 21.500 5.500 23 9 21 14 12 21z" fill={i < da ? '#ff4d6d' : 'rgba(0,0,0,.35)'} stroke={i < da ? '#fff' : 'rgba(255,255,255,.55)'} strokeWidth={1.600} />
        </svg>
      ))}
    </div>
  );
}

function Werte({ art }: { art: HeldArt }) {
  const h = HELDEN[art];
  const zeilen: [string, number][] = [['Herzen', h.herzen / 7], ['Tempo', (h.tempo - 2.6) / 2.4], ['Wumms', { mika: 0.75, flitz: 0.6, brumm: 1 }[art]], ['Reichweite', Math.min(1, h.reichweite / 13)]];
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 text-xs font-bold [@media(max-height:620px)]:hidden">
      {zeilen.map(([n, w]) => (
        <div key={n} className="contents">
          <dt>{n}</dt>
          <dd className="h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${w * 100}%`, background: h.farbe }} /></dd>
        </div>
      ))}
    </dl>
  );
}

export function ArenaBrawler({ onScore, onGameOver, bestScore, istErsteRunde, settings }: GameProps) {
  const haken = (globalThis as Haken).__arenaStart;
  const [auswahl, setAuswahl] = useState(istErsteRunde && !haken);
  const auswahlRef = useRef(auswahl);
  auswahlRef.current = auswahl;
  const [held, setHeld] = useState<HeldArt>(haken?.held ?? letzterHeld);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [ansage, setAnsage] = useState<{ nr: number; titel: string; text: string } | null>(null);
  const [blende, setBlende] = useState(false);
  const [gelaufen, setGelaufen] = useState(false);
  const [, neuZeichnen] = useState(0);
  const saat = useRef(Date.now() % 1e9);
  const laufRef = useRef<Lauf | null>(null);
  const hole = useCallback(() => (laufRef.current ??= laufAb((globalThis as Haken).__arenaStart, letzterHeld, saat.current)), []);
  const leinwandRef = useRef<HTMLCanvasElement>(null);
  const buehneRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const knaufRef = useRef<HTMLDivElement>(null);
  const superRef = useRef<SVGCircleElement>(null);
  const bossRef = useRef<HTMLDivElement>(null);
  const szeneRef = useRef<Szene | null>(null);
  const klang = useRef<Klang | null>(null);
  const daumen = useRef({ x: 0, z: 0, id: -1, vx: 0, vy: 0 });
  const lupe = useRef(0);
  const gemeldet = useRef(false);
  const zeitgeber = useRef<number[]>([]);
  const spaeter = useCallback((tun: () => void, ms: number) => zeitgeber.current.push(window.setTimeout(tun, ms)), []);
  useEffect(() => () => zeitgeber.current.forEach((t) => window.clearTimeout(t)), []);
  const enden = useRef(onGameOver);
  enden.current = onGameOver;
  const zaehlen = useRef(onScore);
  zaehlen.current = onScore;
  const auffrischen = useCallback(() => neuZeichnen((n) => n + 1), []);
  const ton = settings.sound;
  const klingen = useCallback(() => (klang.current ??= klangStarten(ton)), [ton]);

  const ansagen = useCallback((titel: string, text: string, ms = 1700) => {
    const nr = performance.now();
    setAnsage({ nr, titel, text });
    spaeter(() => setAnsage((a) => (a?.nr === nr ? null : a)), ms);
  }, [spaeter]);

  const melden = useCallback((m: Meldung) => {
    const l = hole();
    szeneRef.current?.melden(m, l);
    klang.current?.melden(m);
    switch (m.art) {
      case 'besiegt':
        zaehlen.current(l.punkte);
        if (m.wer === 'boss') { haptik('jubel'); lupe.current = 0.9; }
        auffrischen();
        break;
      case 'autsch': haptik('hart'); auffrischen(); break;
      case 'schild': case 'heilt': case 'superbereit': auffrischen(); break;
      case 'nachschub': ansagen('Nachschub!', 'Da kommen noch welche', 1100); break;
      case 'boss': ansagen(m.name, 'Boss! Achte auf die roten Zeichen am Boden', 2300); break;
      case 'raumfrei':
        zaehlen.current(l.punkte);
        if (!l.raum.boss) lupe.current = 0.45;
        ansagen(l.raum.boss ? 'Boss besiegt!' : 'Geschafft!', l.heil ? 'Ohne Treffer: +30' : `Raum ${l.raum.nr}`, 1000);
        auffrischen();
        break;
      case 'offen': auffrischen(); break;
      case 'durch':
        setBlende(true);
        spaeter(() => {
          const vorher = l.raum.ort;
          naechsterRaum(l, melden);
          setBlende(false);
          if (l.raum.ort !== vorher) ansagen(ORTE_DATEN[l.raum.ort]!.name, 'Ein neuer Ort!');
          auffrischen();
        }, 260);
        break;
      case 'ende':
        haptik('ende');
        auffrischen();
        spaeter(() => {
          if (gemeldet.current) return;
          gemeldet.current = true;
          enden.current(l.punkte, l.bosse > 0);
        }, ENDE_MS);
        break;
      default:
    }
  }, [ansagen, auffrischen, hole, spaeter]);

  const superZuenden = useCallback(() => {
    const l = hole();
    if (!superMoeglich(l)) return;
    klingen().superkraft();
    haptik('gut');
    superLos(l, melden);
    auffrischen();
  }, [auffrischen, hole, klingen, melden]);

  const nehmen = (k: Kraft) => {
    klingen().tipp();
    if (waehlen(hole(), k)) auffrischen();
  };

  // --- Daumen: Der Stick entsteht, wo man aufsetzt ---
  useEffect(() => {
    const buehne = buehneRef.current;
    if (!buehne || auswahl || fehler) return;
    const d = daumen.current;
    const zeigen = (an: boolean, kx = 0, ky = 0) => {
      const [s, k] = [stickRef.current, knaufRef.current];
      if (!s || !k) return;
      s.style.opacity = an ? '1' : '0';
      if (an) {
        s.style.transform = `translate(${d.vx}px, ${d.vy}px)`;
        k.style.transform = `translate(${kx}px, ${ky}px)`;
      }
    };
    const los = () => { Object.assign(d, { x: 0, z: 0, id: -1 }); zeigen(false); };
    const ort = (e: PointerEvent) => { const r = buehne.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const ab = (e: PointerEvent) => {
      klingen();
      if (d.id !== -1 || (e.target instanceof Element && e.target.closest('button'))) return;
      const [x, y] = ort(e);
      Object.assign(d, { id: e.pointerId, vx: x, vy: y, x: 0, z: 0 });
      zeigen(true);
    };
    const zug = (e: PointerEvent) => {
      if (e.pointerId !== d.id) return;
      const [x, y] = ort(e);
      let [dx, dy] = [x - d.vx, y - d.vy];
      const n = Math.hypot(dx, dy);
      if (n > STICK) {
        // Der Stick wandert mit: Wer weit gezogen hat, kann trotzdem sofort umkehren.
        d.vx += (dx / n) * (n - STICK);
        d.vy += (dy / n) * (n - STICK);
        [dx, dy] = [(dx / n) * STICK, (dy / n) * STICK];
      }
      const stark = Math.min(1, n / STICK);
      d.x = stark < 0.18 ? 0 : (dx / (n || 1)) * stark * (n > STICK ? n / STICK : 1);
      d.z = stark < 0.18 ? 0 : (dy / (n || 1)) * stark * (n > STICK ? n / STICK : 1);
      if (stark > 0.4) setGelaufen(true);
      zeigen(true, dx, dy);
    };
    const auf = (e: PointerEvent) => { if (e.pointerId === d.id) los(); };
    const tasten = new Set<string>();
    const T: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
    const taste = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.type === 'keydown' && !(e.target instanceof Element && e.target.closest('button'))) { e.preventDefault(); superZuenden(); return; }
      if (!T[e.code]) return;
      e.preventDefault();
      if (e.type === 'keydown') tasten.add(e.code); else tasten.delete(e.code);
      let [x, z] = [0, 0];
      for (const t of tasten) { x += T[t]![0]; z += T[t]![1]; }
      Object.assign(d, { x, z });
    };
    buehne.addEventListener('pointerdown', ab);
    window.addEventListener('pointermove', zug);
    window.addEventListener('pointerup', auf);
    window.addEventListener('pointercancel', auf);
    window.addEventListener('blur', los);
    window.addEventListener('keydown', taste, { passive: false });
    window.addEventListener('keyup', taste);
    return () => {
      los();
      buehne.removeEventListener('pointerdown', ab);
      window.removeEventListener('pointermove', zug);
      window.removeEventListener('pointerup', auf);
      window.removeEventListener('pointercancel', auf);
      window.removeEventListener('blur', los);
      window.removeEventListener('keydown', taste);
      window.removeEventListener('keyup', taste);
    };
  }, [auswahl, fehler, klingen, superZuenden]);

  // --- Szene und Uhr ---
  useEffect(() => {
    let ab = false;
    let bild = 0;
    let beobachter: ResizeObserver | null = null;
    void (async () => {
      try {
        const { szeneBauen } = await import('./szene');
        const [leinwand, buehne] = [leinwandRef.current, buehneRef.current];
        if (ab || !leinwand || !buehne) return;
        const szene = szeneBauen(leinwand, settings.reducedMotion);
        szeneRef.current = szene;
        const messen = () => {
          const [b, h] = [buehne.clientWidth, buehne.clientHeight];
          // Im Hochformat bleibt unten eine Leiste für die Superkraft frei, im Querformat ist neben dem Platz genug Raum.
          szene.groesse(b, h, b / h < 0.95 ? 76 : 0);
        };
        messen();
        beobachter = new ResizeObserver(messen);
        beobachter.observe(buehne);
        setBereit(true);
        const start = (globalThis as Haken).__arenaStart;
        if (start) {
          (globalThis as Haken).__arenaStand = hole;
          (globalThis as Haken).__arenaDaumen = (x, z) => Object.assign(daumen.current, { x, z });
          (globalThis as Haken).__arenaMelden = melden;
          const l = hole();
          if (l.raum.boss) melden({ art: 'boss', name: BOSSE[l.raum.ort]!.name });
        }
        let letzte = performance.now();
        const glatt = bildzeit();
        const schleife = (jetzt: number) => {
          if (ab) return;
          const dt = Math.max(0, Math.min(0.05, glatt((jetzt - letzte) / 1000)));
          letzte = jetzt;
          const l = hole();
          // Ein Atemzug Zeitlupe, wenn der Letzte fällt.
          lupe.current = Math.max(0, lupe.current - dt);
          const spiel = dt * (lupe.current > 0 && !settings.reducedMotion ? 0.35 : 1);
          if (start?.unverwundbar) l.held.herz = l.held.maxHerz;
          if (!auswahlRef.current && !start?.halt) takt(l, daumen.current, spiel, melden);
          szene.zeichnen(l, spiel, auswahlRef.current);
          if (superRef.current) superRef.current.style.strokeDashoffset = String(100 - 100 * l.held.super);
          if (bossRef.current) {
            const g = l.gegner.filter((x) => x.art === 'boss')[0];
            bossRef.current.style.transform = `scaleX(${g ? g.leben / g.maxLeben : 0})`;
          }
          bild = requestAnimationFrame(schleife);
        };
        bild = requestAnimationFrame(schleife);
      } catch (e) {
        if (import.meta.env.DEV) console.error(e);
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
  }, [settings.reducedMotion, hole, melden]);

  const heldNehmen = (a: HeldArt) => {
    klingen().tipp();
    letzterHeld = a;
    setHeld(a);
    laufRef.current = neuerLauf(a, saat.current);
  };

  if (fehler) {
    return (
      <div className="grid flex-1 place-content-center gap-2 p-6 text-center">
        <p className="text-sm text-gedaempft">Der 3-D-Teil lässt sich hier nicht starten.</p>
        <p className="text-xs text-gedaempft">Alle anderen Spiele laufen weiter.</p>
      </div>
    );
  }

  const l = hole();
  const h = l.held;
  const w = HELDEN[held];
  const voll = h.super >= 1;
  const spielt = !auswahl && bereit;
  const boss = l.raum.boss && (l.phase === 'kampf' || l.phase === 'vorbei');
  const besitz = KRAFT_IDS.filter((k) => l.kraefte[k] > 0 && k !== 'heilen');

  return (
    <div ref={buehneRef} className="relative min-h-0 flex-1 touch-none overflow-hidden select-none" style={{ background: ORTE_DATEN[l.raum.ort]!.umland }}>
      <canvas ref={leinwandRef} className="absolute inset-0 size-full" role="img" aria-label={auswahl ? `${w.name}, ${w.art}` : `Raum ${l.raum.nr}, noch ${l.gegner.length} Gegner`} />
      {!bereit && <p className="absolute inset-0 grid place-items-center text-sm font-bold text-white">Die Arena wird aufgebaut …</p>}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-10 bg-[#14102b] transition-opacity duration-200 ${blende ? 'opacity-100' : 'opacity-0'}`} />

      {/* Verletzlich: bei einem Herz bleibt der Rand rot, ohne zu blinken. */}
      {spielt && h.herz === 1 && l.phase !== 'vorbei' && <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 60px 8px rgba(255,30,60,.55)' }} />}

      {auswahl && bereit && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3 text-center text-white" style={{ textShadow: '0 3px 0 rgba(60,10,60,.55), 0 6px 18px rgba(0,0,0,.45)' }}>
            <h1 className="text-[clamp(1.9rem,9vw,3.4rem)] leading-none font-black tracking-tight">Arena Brawler</h1>
            {bestScore > 0 && <p className="mt-1 text-sm font-bold">Beste Punktzahl: {bestScore}</p>}
          </div>
          <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-md flex-col gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Held">
              {HELD_ARTEN.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={a === held} onClick={() => heldNehmen(a)} className="spielknopf min-h-12 flex-col gap-0 text-lg leading-tight font-black" style={{ background: a === held ? HELDEN[a].farbe : 'rgba(10,8,30,.6)', borderColor: a === held ? '#fff' : 'rgba(255,255,255,.3)', borderWidth: a === held ? 3 : 1, color: a === held ? '#120b2e' : '#fff' }}>
                  {HELDEN[a].name}
                </button>
              ))}
            </div>
            <div className={`${GLAS} grid gap-2 px-3 py-2`}>
              <p className="text-sm leading-tight font-black">{w.art}</p>
              <Werte art={held} />
              <p className="text-xs leading-snug"><b>{w.super}:</b> {w.superText}</p>
            </div>
            <button type="button" onClick={() => { klingen().tipp(); letzterHeld = held; setAuswahl(false); }} className="spielknopf startknopf-puls min-h-14 text-2xl font-black" style={{ background: 'linear-gradient(180deg,#fff27a,#ffb31f)', color: '#4a1d00', borderColor: '#fff' }}>
              Los geht’s
            </button>
          </div>
        </>
      )}

      {spielt && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-2 text-white">
            <div className={`${GLAS} w-fit px-2.5 py-1.5`}>
              <Herzen da={h.herz} von={h.maxHerz} />
              <div className="mt-1 flex items-center gap-1" role="img" aria-label={`Raum ${l.raum.nr}, Boss in Raum ${Math.ceil(l.raum.nr / BOSS_ALLE) * BOSS_ALLE}`}>
                <span className="mr-0.5 text-xs font-black tabular-nums md:text-base">Raum {l.raum.nr}</span>
                {Array.from({ length: BOSS_ALLE }, (_, i) => {
                  const da = i < ((l.raum.nr - 1) % BOSS_ALLE) + 1;
                  return <span key={i} className={i === BOSS_ALLE - 1 ? 'size-2.5 rotate-45 rounded-[2px]' : 'size-1.5 rounded-full'} style={da ? { background: '#ffd23f' } : { boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.7)' }} />;
                })}
              </div>
            </div>
            <p className="text-3xl leading-none font-black tabular-nums md:text-5xl" style={{ textShadow: '0 2px 8px rgba(0,0,0,.6)' }}>{l.punkte}</p>
            <div className="flex justify-end"><Komboherz kombo={faktor(l.serie)} ruhig={settings.reducedMotion} beschriftung="Serie" /></div>
          </div>

          {boss && (
            <div className="pointer-events-none absolute inset-x-0 top-16 mx-auto w-[min(78%,22rem)] text-center text-white">
              <p className="text-sm leading-tight font-black" style={{ textShadow: '0 1px 6px rgba(0,0,0,.8)' }}>{BOSSE[l.raum.ort]!.name}</p>
              <div className="mt-0.5 h-3.5 overflow-hidden rounded-full border-2 border-white bg-black/60"><div ref={bossRef} className="h-full origin-left" style={{ background: 'linear-gradient(180deg,#ff8a5c,#e5203f)' }} /></div>
            </div>
          )}

          {ansage && l.phase !== 'wahl' && (
            <div key={ansage.nr} role="status" className="antwort-richtig pointer-events-none absolute inset-x-0 top-[24%] mx-auto w-fit max-w-[90%] rounded-2xl bg-[#1a1238]/80 px-5 py-2 text-center text-white">
              <p className="text-3xl leading-tight font-black">{ansage.titel}</p>
              <p className="text-sm font-bold text-white/90">{ansage.text}</p>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] text-white">
            <div className="flex max-w-[62%] flex-wrap content-end gap-1">
              {l.raum.nr === 1 && l.phase === 'kampf' && (
                <p className={`${GLAS} px-3 py-1.5 text-sm leading-snug font-bold`}>{gelaufen ? 'Loslassen: Du bleibst stehen und schießt.' : 'Daumen aufsetzen und ziehen: Du läufst.'}</p>
              )}
              {l.phase === 'offen' && l.raum.nr <= 2 && <p className={`${GLAS} px-3 py-1.5 text-sm font-bold`}>Lauf oben durchs Tor!</p>}
              {l.raum.nr > 1 && !(l.phase === 'offen' && l.raum.nr <= 2) && besitz.map((k) => (
                <span key={k} className="relative" title={KRAEFTE[k].titel}>
                  <Kraftbild kraft={k} className="size-7 md:size-10" />
                  {l.kraefte[k] > 1 && <span className="absolute -right-0.5 -bottom-0.5 rounded-full bg-white px-1 text-[10px] leading-[14px] font-black text-black">{l.kraefte[k]}</span>}
                </span>
              ))}
            </div>
            <button type="button" onPointerDown={superZuenden} aria-disabled={!voll} aria-label={`${HELDEN[h.art].super}${voll ? ', bereit' : ', lädt noch'}`} className="pointer-events-auto relative grid size-[4.6rem] shrink-0 md:size-28 touch-none place-items-center rounded-full transition-transform active:scale-90" style={{ background: voll ? 'radial-gradient(circle at 35% 28%, #fff7b0, #ffb31f 55%, #ff6a1f)' : 'rgba(10,8,30,.62)', color: voll ? '#4a1500' : 'rgba(255,255,255,.75)', boxShadow: voll ? '0 0 0 3px #fff, 0 0 22px 4px rgba(255,190,40,.8)' : '0 0 0 2px rgba(255,255,255,.25)' }}>
              <svg viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
                <circle ref={superRef} cx={20} cy={20} r={17.500} fill="none" stroke={voll ? '#fff' : '#ffc23a'} strokeWidth={3} pathLength={100} strokeDasharray="100" strokeDashoffset={100} strokeLinecap="round" />
              </svg>
              <span className="px-2 text-center text-[0.68rem] leading-tight font-black md:text-base">{voll ? HELDEN[h.art].super.replace('bb', 'b\u00ADb') : 'Super'}</span>
            </button>
          </div>

          <div ref={stickRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-150">
            <div className="absolute size-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/45 bg-white/12" />
            <div ref={knaufRef} className="absolute"><div className="absolute size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/55 shadow-lg" /></div>
          </div>
        </>
      )}

      {spielt && l.phase === 'wahl' && (
        <div className="absolute inset-0 z-20 overflow-y-auto bg-[#14102b]/72 text-white" role="dialog" aria-label="Wähle eine Kraft">
          <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-2.5 p-4 md:max-w-3xl">
            <p className="text-center text-2xl font-black md:text-4xl">Wähle eine Kraft</p>
            <div className="grid gap-2.5 md:grid-cols-3">
              {l.wahl.map((k, i) => (
                <button key={`${k}-${i}`} type="button" onClick={() => nehmen(k)} className="spielknopf antwort-richtig justify-start gap-3 p-3 text-left md:flex-col md:justify-center md:text-center" style={{ background: 'linear-gradient(180deg,#fffdf5,#e9e4ff)', color: '#1d1540', borderColor: '#fff', borderWidth: 2, whiteSpace: 'normal', gap: '0.75rem' }}>
                  <Kraftbild kraft={k} className="size-15 shrink-0 md:size-24" />
                  <span className="min-w-0">
                    <span className="block text-lg leading-tight font-black md:text-2xl">{KRAEFTE[k].titel}{l.kraefte[k] > 0 && k !== 'heilen' && <span className="ml-1.5 rounded-full bg-[#1d1540] px-2 py-0.5 align-middle text-xs text-white">Stufe {l.kraefte[k] + 1}</span>}</span>
                    <span className="mt-0.5 block text-sm leading-snug font-semibold md:text-base">{KRAEFTE[k].text}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
