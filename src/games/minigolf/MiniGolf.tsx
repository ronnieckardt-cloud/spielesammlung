import { bildzeit } from '../../core/bildzeit';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { levelstand } from '../../core/levelstand';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import { MiniGolfIcon } from './Icon';
import { PLAETZE, platzNummer } from './bahnen';
import { bahnName, neueRunde, schlagen, takt, vorschau, weiter } from './logik';
import type { Meldung, Runde } from './logik';
import type { Szene, Zielen } from './szene';
import { zugZuSchlag } from './zielen';

/**
 * Mini Golf. Die Regeln stehen in `logik.ts` und `physik.ts`, das Bild in `szene.ts`; hier kommen Finger, Uhr und
 * Anzeige zusammen. Wie bei Dash City lebt die Runde in einer Ref, und die Anzeige wird direkt ins DOM geschrieben.
 */
const levelStand = levelstand();
type Haken = { __golfStart?: { platz?: number; bahn?: number }; __golfStand?: () => Runde };

const DEKO: readonly DekoTeil[] = [[10, 16, 0], [86, 22, 0.8], [90, 70, 0.3], [7, 74, 1.2]].map(([x, y, w]) => ({
  x: x!, y: y!, winkel: 12 * (w! - 0.5), verzoegerung: w!,
  inhalt: (
    <svg viewBox="0 0 40 40" className="size-12">
      <circle cx={20} cy={20} r={16} fill="#fff" />
      <path d="M4.6,16 C14,23 26,23 35.4,16 L35.9,22 C26,29 14,29 4.1,22 Z" fill="#ff5a3c" />
    </svg>
  ),
}));

const GLAS = 'rounded-2xl border border-white/20 bg-black/40 backdrop-blur-sm';

export function MiniGolf({ onScore, onGameOver, bestScore, istErsteRunde, settings, level: festesLevel, startLevel, onLevel }: GameProps) {
  const haken = (globalThis as Haken).__golfStart;
  const [gestartet, setGestartet] = useState(!istErsteRunde || !!haken);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState(false);
  const rundeRef = useRef<Runde | null>(null);
  const hole = useCallback(
    () => (rundeRef.current ??= neueRunde(festesLevel ?? haken?.platz ?? levelStand.anfang(startLevel), haken?.bahn ?? 0)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  /** Was sich selten ändert, darf React zeichnen: Bahn, Schläge, Sterne, Ergebnis. */
  const [, neuZeichnen] = useState(0);
  const auffrischen = useCallback(() => neuZeichnen((n) => n + 1), []);

  const leinwandRef = useRef<HTMLCanvasElement>(null);
  const buehneRef = useRef<HTMLDivElement>(null);
  const szeneRef = useRef<Szene | null>(null);
  const zielenRef = useRef<Zielen>(null);
  const kraftRef = useRef<HTMLDivElement>(null);
  const kraftZahlRef = useRef<HTMLSpanElement>(null);
  const tippRef = useRef<HTMLDivElement>(null);
  const kraftBalkenRef = useRef<HTMLDivElement>(null);
  const beendet = useRef(false);
  /** Wie viele Sterne auf dieser Bahn schon geklungen haben — jeder klingt einen Ton höher. */
  const klang = useRef(0);

  const melden = useCallback((m: Meldung) => {
    const r = rundeRef.current!;
    const s = szeneRef.current;
    const { x, y, v } = r.ball;
    if (m.art === 'bande') sfx('klick', Math.min(8, m.kraft * 1.2));
    else if (m.art === 'pilz') {
      sfx('gut', 5);
      s?.pilz(m.x, m.v);
    } else if (m.art === 'landung') {
      sfx('klick');
      s?.funken('staub', x, y, v);
    } else if (m.art === 'rohr') sfx('gut', 2);
    else if (m.art === 'wasser') {
      sfx('schlecht');
      haptik('hart');
      s?.funken('wasser', x, y, v);
    } else if (m.art === 'stern') {
      sfx('gut', 4 + 3 * klang.current++);
      haptik('gut');
      s?.funken('stern', x, y + 0.2, v);
    } else if (m.art === 'fertig') {
      const k = r.karte[r.karte.length - 1]!;
      sfx(k.drin ? 'stufe' : 'ende', k.drin && k.schlaege < k.par ? 5 : 0);
      if (k.drin) {
        haptik('jubel');
        if (k.schlaege <= k.par) s?.funken('jubel', r.welt.bahn.loch[0], y, r.welt.bahn.loch[1]);
      }
      onScore(r.punkte);
    }
    if (m.art !== 'bande' && m.art !== 'landung') auffrischen();
  }, [auffrischen, onScore]);

  const kraftZeigen = (z: Zielen) => {
    const el = kraftRef.current;
    if (!el) return;
    el.style.opacity = z ? '1' : '0';
    // Der Hinweis macht der Schlagstärke Platz. Oben im Bild läge sie auf kurzen Handys genau über dem Loch.
    if (tippRef.current) tippRef.current.style.opacity = z ? '0' : '1';
    if (!z) return;
    const p = Math.round(z.kraft * 100);
    if (kraftZahlRef.current) kraftZahlRef.current.textContent = `${p} %`;
    if (kraftBalkenRef.current) {
      kraftBalkenRef.current.style.width = `${p}%`;
      kraftBalkenRef.current.style.background = `hsl(${130 - 130 * z.kraft} 90% 52%)`;
    }
  };

  const abschlagen = useCallback(() => {
    const z = zielenRef.current;
    zielenRef.current = null;
    kraftZeigen(null);
    if (!z || !schlagen(hole(), z.winkel, z.kraft)) return;
    sfx('klick', 3 + z.kraft * 8);
    haptik('gut');
    auffrischen();
  }, [auffrischen, hole]);

  const naechste = useCallback(() => {
    const r = hole();
    if (r.phase !== 'drin' && r.phase !== 'aufgegeben') return;
    klang.current = 0;
    weiter(r);
    if ((r.phase as string) === 'ende' && festesLevel === undefined) {
      levelStand.setzen(r.level + 1);
      onLevel?.(r.level + 1);
    }
    auffrischen();
  }, [auffrischen, festesLevel, hole, onLevel]);

  // --- Finger und Tastatur ---
  useEffect(() => {
    if (!gestartet || fehler) return;
    const buehne = buehneRef.current;
    if (!buehne) return;
    let finger: { id: number; x: number; y: number } | null = null;
    const zielen = (dx: number, dy: number) => {
      const r = hole();
      const s = r.phase === 'zielen' ? zugZuSchlag(dx, dy, buehne.clientHeight) : null;
      zielenRef.current = s && { ...s, weg: vorschau(r, s.winkel, s.kraft) };
      kraftZeigen(zielenRef.current);
    };
    const ab = (e: PointerEvent) => {
      if (finger || (e.target instanceof Element && e.target.closest('button'))) return;
      const r = hole();
      if (r.phase === 'drin' || r.phase === 'aufgegeben') {
        // Ein Tipp überspringt das Feiern, aber nicht der, mit dem man gerade noch geschlagen hat.
        if (r.seit > 0.7 || r.phase === 'aufgegeben') naechste();
        return;
      }
      finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
      buehne.setPointerCapture(e.pointerId);
    };
    const bewegt = (e: PointerEvent) => {
      if (!finger || e.pointerId !== finger.id) return;
      if (e.cancelable) e.preventDefault();
      zielen(e.clientX - finger.x, e.clientY - finger.y);
    };
    const auf = (e: PointerEvent) => {
      if (!finger || e.pointerId !== finger.id) return;
      finger = null;
      abschlagen();
    };
    const weg = (e: PointerEvent) => {
      if (!finger || e.pointerId !== finger.id) return;
      finger = null;
      zielenRef.current = null;
      kraftZeigen(null);
    };
    // Tastatur nur zum Entwickeln: Pfeile zielen, Leertaste schlägt.
    let w = Math.PI / 2;
    let k = 0.4;
    const taste = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('button, a[href], input')) return;
      const r = hole();
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (r.phase === 'zielen') abschlagen();
        else naechste();
        return;
      }
      if (e.code === 'ArrowLeft') w += 0.03;
      else if (e.code === 'ArrowRight') w -= 0.03;
      else if (e.code === 'ArrowUp') k = Math.min(1, k + 0.03);
      else if (e.code === 'ArrowDown') k = Math.max(0, k - 0.03);
      else return;
      e.preventDefault();
      if (r.phase !== 'zielen') return;
      zielenRef.current = { winkel: w, kraft: k, weg: vorschau(r, w, k) };
      kraftZeigen(zielenRef.current);
    };
    buehne.addEventListener('pointerdown', ab, { passive: true });
    buehne.addEventListener('pointermove', bewegt, { passive: false });
    buehne.addEventListener('pointerup', auf, { passive: true });
    buehne.addEventListener('pointercancel', weg, { passive: true });
    window.addEventListener('keydown', taste, { passive: false });
    return () => {
      buehne.removeEventListener('pointerdown', ab);
      buehne.removeEventListener('pointermove', bewegt);
      buehne.removeEventListener('pointerup', auf);
      buehne.removeEventListener('pointercancel', weg);
      window.removeEventListener('keydown', taste);
    };
  }, [gestartet, fehler, hole, abschlagen, naechste]);

  // --- Szene und Uhr ---
  /** Die Schleife darf nicht neu starten, wenn die Hülle neue Rückrufe hereinreicht: Das baute die ganze Szene neu. */
  const rueckrufe = useRef({ melden, naechste, auffrischen });
  rueckrufe.current = { melden, naechste, auffrischen };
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
        (globalThis as Haken).__golfStand = haken ? hole : undefined;
        let letzte = performance.now();
        let phase = hole().phase;
        const glatt = bildzeit();
        const schleife = (jetzt: number) => {
          if (ab) return;
          const dt = Math.max(0, Math.min(0.05, glatt((jetzt - letzte) / 1000)));
          letzte = jetzt;
          const r = hole();
          takt(r, dt, (m) => rueckrufe.current.melden(m));
          // Die Zeit der Vorschau läuft mit: Ein Flügel oder Schieber bewegt sich, während man zielt.
          const z = zielenRef.current;
          if (z && (r.welt.bahn.schieber || r.welt.bahn.dreher || r.welt.bahn.muehle)) zielenRef.current = { ...z, weg: vorschau(r, z.winkel, z.kraft) };
          if (r.phase !== phase) {
            phase = r.phase;
            rueckrufe.current.auffrischen();
          }
          if ((r.phase === 'drin' || r.phase === 'aufgegeben') && r.seit > 3) rueckrufe.current.naechste();
          szene.zeichnen(r, dt, r.phase === 'zielen' ? zielenRef.current : null);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gestartet, settings.reducedMotion]);

  if (!gestartet) {
    return (
      <Startbildschirm
        titel="Mini Golf"
        untertitel="Finger zurückziehen, zielen, loslassen. Je weniger Schläge, desto besser."
        bestScore={bestScore}
        verlauf="linear-gradient(170deg, #0ea5e9 0%, #22c55e 55%, #14532d 100%)"
        deko={DEKO}
        Symbol={MiniGolfIcon}
        knopfFarbe="#14532d"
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

  const r = hole();
  const bahn = r.welt.bahn;
  const nummer = platzNummer(r.level);
  const unberuehrt = r.nr === 0 && r.schlaege === 0 && r.karte.length === 0 && festesLevel === undefined;
  const fertig = r.phase === 'drin' || r.phase === 'aufgegeben' ? r.karte[r.karte.length - 1]! : null;
  const wechseln = (d: number) => {
    const neu = ((nummer - 1 + d + PLAETZE.length) % PLAETZE.length) + 1;
    rundeRef.current = neueRunde(neu);
    levelStand.setzen(neu);
    onLevel?.(neu);
    auffrischen();
  };
  const schluss = () => {
    if (beendet.current) return;
    beendet.current = true;
    onGameOver(r.punkte, r.karte.every((k) => k.drin) && r.karte.reduce((s, k) => s + k.schlaege - k.par, 0) <= 0);
  };

  return (
    <div ref={buehneRef} className="relative min-h-0 flex-1 touch-none overflow-hidden select-none">
      <canvas ref={leinwandRef} className="absolute inset-0 size-full" role="img" aria-label={`Mini Golf, ${r.platz.name}, Bahn ${r.nr + 1}: ${bahn.name}. ${r.schlaege} Schläge, Par ${bahn.par}.`} />
      {!bereit && <p className="absolute inset-0 grid place-items-center text-sm text-white/80">Der Rasen wird gemäht …</p>}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 text-white">
        <div className={`${GLAS} min-w-0 px-3 py-1.5`}>
          <p className="text-xs font-semibold text-white/75">{r.platz.name} · {r.nr + 1} von {r.platz.bahnen.length}</p>
          <p className="truncate text-base leading-tight font-black">{bahn.name}</p>
          <p className="mt-0.5 flex gap-0.5" aria-label={`${r.sterne.filter(Boolean).length} von ${r.sterne.length} Sternen`}>
            {r.sterne.map((da, i) => (
              <svg key={i} viewBox="0 0 24 24" className="size-4" aria-hidden="true">
                <path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.4l-6 3.4 1.4-6.7-5-4.6 6.7-.8z" fill={da ? '#ffd23f' : 'none'} stroke={da ? '#ffd23f' : 'rgba(255,255,255,.7)'} strokeWidth={1.8} strokeLinejoin="round" />
              </svg>
            ))}
          </p>
        </div>
        <div className={`${GLAS} flex shrink-0 gap-3 px-3 py-1.5 text-center`}>
          {[['Schläge', r.schlaege], ['Par', bahn.par]].map(([n, w]) => (
            <div key={n}>
              <p className="text-xs font-semibold text-white/75">{n}</p>
              <p className="text-2xl leading-tight font-black tabular-nums">{w}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Schlagstärke: nur beim Zielen, direkt ins DOM geschrieben. */}
      <div ref={kraftRef} aria-hidden="true" style={{ opacity: 0 }} className={`${GLAS} pointer-events-none absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-10 flex w-48 -translate-x-1/2 items-center gap-2 px-3 py-1.5 text-white`}>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/20">
          <div ref={kraftBalkenRef} className="h-full rounded-full" />
        </div>
        <span ref={kraftZahlRef} className="w-12 text-right text-sm font-black tabular-nums" />
      </div>

      {bereit && r.phase !== 'ende' && !fertig && (
        <div ref={tippRef} className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {unberuehrt && (
            <div className="pointer-events-auto flex items-center gap-2">
              <button type="button" className="spielknopf size-11" style={{ background: 'rgba(0,0,0,.5)', color: '#fff' }} onClick={() => wechseln(-1)} aria-label="Voriger Platz">‹</button>
              <span className={`${GLAS} px-3 py-2 text-sm font-bold text-white`}>Platz {nummer} von {PLAETZE.length}</span>
              <button type="button" className="spielknopf size-11" style={{ background: 'rgba(0,0,0,.5)', color: '#fff' }} onClick={() => wechseln(1)} aria-label="Nächster Platz">›</button>
            </div>
          )}
          {(r.schlaege === 0 || r.phase === 'wasser') && (
            <p className={`${GLAS} max-w-sm px-3 py-1.5 text-center text-sm font-semibold text-white`}>
              {r.phase === 'wasser' ? 'Platsch! Ein Strafschlag, und noch mal von hier.' : bahn.tipp}
            </p>
          )}
        </div>
      )}

      {fertig && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[14%] flex justify-center px-4" role="status">
          <div className={`${GLAS} bg-black/60 px-6 py-3 text-center text-white`}>
            <p className="text-3xl font-black">{bahnName(fertig.schlaege, fertig.par, fertig.drin)}</p>
            <p className="mt-1 text-base font-bold text-white/85">
              +{fertig.punkte} Punkte{fertig.sterne > 0 ? `, davon ${fertig.sterne === 1 ? 'ein Stern' : `${fertig.sterne} Sterne`}` : ''}
            </p>
          </div>
        </div>
      )}

      {r.phase === 'ende' && (
        <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-black/45 p-4 text-white">
          <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-slate-900/90 p-4">
            <h2 className="text-center text-xl font-black">{r.platz.name}</h2>
            <table className="mt-2 w-full text-sm tabular-nums">
              <thead>
                <tr className="text-xs text-white/70">
                  <th className="py-1 text-left font-semibold">Bahn</th>
                  <th className="font-semibold">Par</th>
                  <th className="font-semibold">Schläge</th>
                  <th className="text-right font-semibold">Punkte</th>
                </tr>
              </thead>
              <tbody>
                {r.karte.map((k, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="py-1.5 pr-2">{r.platz.bahnen[i]!.name}</td>
                    <td className="text-center text-white/70">{k.par}</td>
                    <td className="text-center font-black" style={{ color: !k.drin ? '#fca5a5' : k.schlaege < k.par ? '#86efac' : undefined }}>
                      {k.drin ? k.schlaege : '✗'}{k.drin && k.schlaege < k.par ? ' ▾' : ''}
                    </td>
                    <td className="text-right font-bold">{k.punkte}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-white/30 text-base font-black">
                  <td className="pt-2">Zusammen</td>
                  <td className="pt-2 text-center">{r.karte.reduce((s, k) => s + k.par, 0)}</td>
                  <td className="pt-2 text-center">{r.karte.reduce((s, k) => s + k.schlaege, 0)}</td>
                  <td className="pt-2 text-right">{r.punkte}</td>
                </tr>
              </tbody>
            </table>
            <button type="button" className="spielknopf spielknopf-gross mt-4 w-full" style={{ background: '#22c55e', color: '#052e16' }} onClick={schluss}>Fertig</button>
          </div>
        </div>
      )}
    </div>
  );
}
