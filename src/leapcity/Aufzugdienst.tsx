import { useEffect, useRef, useState } from 'react';
import { HALTE, OBEN, PLAETZE, belegt, liftAnfang, liftTakt, liftTipp, steht, type Fahrgast, type Liftereignis, type Liftschicht } from './aufzug';
import type { Klang } from './klang';
import type { Wartender } from './Theaterkasse';

/** Jedes Ziel hat seine Farbe, die Zahl steht immer dabei. */
const TON = ['#f2b430', '#4aa85a', '#2f8f88', '#3a7fd0', '#8a5ac0', '#d8508a', '#e8703a'] as const;
const zurKamera = (g: Fahrgast, geht: number | null, froh: boolean, fern: number): Wartender => ({ nr: g.nr, typ: g.typ, wartet: g.wartet, geduld: g.geduld, geht, froh, kommt: g.kommt, fern });
/** Ein Fahrgast als Köpfchen: Farbe und Zahl sagen, wohin er will. Der Ring wird kürzer, je länger er wartet. */
function Kopf({ g, klein }: { g: Fahrgast; klein?: boolean }) {
  const rest = Math.max(0, 1 - g.wartet / g.geduld); const c = TON[g.nach]!; const u = 2 * Math.PI * 17;
  return <svg viewBox={g.platz === 2 ? '0 0 66 40' : '0 0 40 40'} className={klein ? 'h-full max-h-9' : 'h-9'} role="img" aria-label={`will nach ${HALTE[g.nach]}${g.platz === 2 ? ', mit Fahrrad' : ''}`}>
    <circle cx="20" cy="20" r="15" fill={c} /><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="4" />{!klein && <circle cx="20" cy="20" r="17" fill="none" stroke={rest < 0.35 ? '#ff5a44' : '#fff'} strokeWidth="4" strokeDasharray={`${u * rest} ${u}`} transform="rotate(-90 20 20)" />}
    <text x="20" y="26.500" textAnchor="middle" fontSize={HALTE[g.nach]!.length > 1 ? 16 : 19} fontWeight="900" fill="#fff" stroke="rgba(0,0,0,.45)" strokeWidth="3" paintOrder="stroke">{HALTE[g.nach]}</text>
    {g.platz === 2 && <g fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"><circle cx="45" cy="26" r="5.500" /><circle cx="59" cy="26" r="5.500" /><path d="M45 26l4-9h7l3 9M49 17l4 9h-8M47 15h4M56 17l1-3h3" /></g>}
  </svg>;
}
/** Flo fährt den Aufzug. Oben sieht man durch die Tür hinaus in das wirkliche Stockwerk, unten steht der Schacht mit allen Leuten. */
export default function Aufzugdienst({ schicht, halt, ruhig, ton, onBild, onFertig }: { schicht: Liftschicht; halt: boolean; ruhig: boolean; ton: (n: Parameters<Klang['an']>[0], k?: number) => void; onBild: (l: readonly (Wartender | null)[], spalten: readonly number[], oben: number, stock: number) => void; onFertig: (punkte: number) => void }) {
  const s = useRef(liftAnfang(schicht)); const [, male] = useState(0); const [los, setLos] = useState(false); const [vorschau] = useState(() => new Set<number>());
  const tafel = useRef<HTMLDivElement>(null); const spruch = useRef<{ text: string; gut: boolean; ab: number } | null>(null); const uhr = useRef(0); const zuletzt = useRef(0);
  const [melde, fertig, klingt] = [useRef(onBild), useRef(onFertig), useRef(ton)]; melde.current = onBild; fertig.current = onFertig; klingt.current = ton;
  function geschehen(l: readonly Liftereignis[]) {
    for (const q of l) {
      const t = klingt.current;
      if (q.was === 'halt') t('ring', Math.round(s.current.hoehe)); else if (q.was === 'ein') t('knopf'); else if (q.was === 'weg') t('schade'); else if (q.was === 'los') t('schwung');
      if (q.was === 'aus') { t('taler', Math.min(9, (q.zahl ?? 1) * 2)); if ((q.zahl ?? 0) >= 3) t('perfekt'); spruch.current = { text: (q.zahl ?? 0) > 1 ? `${q.zahl} auf einmal! +${q.punkte}` : `+${q.punkte}`, gut: true, ab: uhr.current }; }
      else if (q.was === 'weg') spruch.current = { text: 'Da nimmt einer die Treppe', gut: false, ab: uhr.current };
      if (q.was === 'schluss') { t('pfiff'); const p = s.current.punkte; window.setTimeout(() => fertig.current(p), 900); }
    }
  }
  const tippe = (stock: number) => { if (!los || halt) return; const n = liftTipp(s.current, stock); if (n === s.current) return; s.current = n; klingt.current('knopf'); male((q) => q + 1); };
  useEffect(() => {
    let [id, alt, seit] = [0, 0, 0];
    const lauf = (t: number) => {
      id = requestAnimationFrame(lauf); const dt = Math.min(0.1, (t - (alt || t)) / 1000); alt = t;
      const n = s.current; const da = steht(n); if (da !== null) zuletzt.current = da; const st = zuletzt.current;
      // Vor der Tür: wer hier wartet, und wer eben ausgestiegen ist.
      const leute = da === null ? [] : [...n.raus.filter((g) => g.stock === st).map((g) => zurKamera(g, g.geht, g.froh, 0)), ...n.warten.filter((g) => g.von === st).map((g, i) => zurKamera(g, null, false, i * 0.35))].slice(0, 3);
      const b = tafel.current?.getBoundingClientRect(); if (b) melde.current([leute[1] ?? null, leute[0] ?? null, leute[2] ?? null], [-0.6, 0.05, 0.62], b.top / window.innerHeight, st);
      if (halt || !los) return;
      uhr.current += dt; const r = liftTakt(n, schicht, dt); s.current = r.s; geschehen(r.was); seit += dt; if (seit > 0.04) { seit = 0; male((q) => q + 1); }
    };
    id = requestAnimationFrame(lauf); return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [halt, los, schicht]);
  const n = s.current; const da = steht(n); const offen = da !== null; const rest = Math.max(0, Math.ceil(schicht.dauer - n.uhr)); const sp = spruch.current && uhr.current - spruch.current.ab < 1.5 ? spruch.current : null; const ziel = n.ziele[0]; const richtung = ziel === undefined || !n.faehrt ? 0 : Math.sign(ziel - n.hoehe);
  // Wohin die Leute im Aufzug wollen: Dort leuchtet das Stockwerk.
  vorschau.clear(); for (const g of n.kabine) vorschau.add(g.nach);
  const hoch = 'min(64%, 33rem)';
  const fluegel = (links: boolean): React.CSSProperties => ({ [links ? 'left' : 'right']: 0, transform: `translateX(${offen ? (links ? '-93%' : '93%') : '0'})`, transition: ruhig ? 'none' : 'transform .32s ease-in-out', background: 'linear-gradient(90deg,#8d979d,#c9d1d5 18%,#aab4b9 50%,#cdd5d9 82%,#8d979d)', boxShadow: 'inset 0 0 0 2px rgba(40,48,54,.5)' });
  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ bottom: `calc(${hoch} - 1px)` }} aria-hidden="true">
        <div className="absolute inset-y-0 w-1/2" style={fluegel(true)} /><div className="absolute inset-y-0 w-1/2" style={fluegel(false)} />
        <div className="absolute inset-x-0 bottom-0 h-3" style={{ background: 'repeating-linear-gradient(90deg,#f2b430 0 18px,#22262c 18px 36px)' }} />
      </div>
      <div className="absolute left-3 right-[4.6rem] top-[calc(env(safe-area-inset-top)+.75rem)] flex h-12 max-w-sm items-center justify-between gap-2 rounded-xl px-3.5 text-white" style={{ background: 'rgba(8,20,28,.82)' }}><span className="text-2xl font-black tabular-nums">{n.punkte}<span className="ml-1 text-sm font-bold text-white/80">P</span></span><span className="rounded-lg px-2.5 text-2xl font-black tabular-nums" style={{ background: '#15181c', color: '#ffb648' }} aria-label={`Stockwerk ${HALTE[Math.round(n.hoehe)]}`}>{richtung > 0 ? '▲ ' : richtung < 0 ? '▼ ' : ''}{HALTE[Math.round(n.hoehe)]}</span><span className="text-xl font-black tabular-nums" style={{ color: rest <= 10 ? '#ff9a7a' : '#fff' }}>{rest ? `${rest} s` : 'Schluss'}</span></div>
      <div ref={tafel} className="pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pt-2" style={{ height: hoch, background: 'linear-gradient(#4a545c,#2c343a)', paddingBottom: 'max(.6rem, env(safe-area-inset-bottom))' }}>
        <div className="flex h-11 w-full max-w-md shrink-0 items-center gap-1.5 rounded-xl px-2 md:max-w-2xl" style={{ background: '#15181c' }} aria-label={`Im Aufzug: ${belegt(n)} von ${PLAETZE} Plätzen`}>
          <span className="text-sm font-bold text-white/80">Im Aufzug</span>{n.kabine.map((g) => <Kopf key={g.nr} g={g} klein />)}{Array.from({ length: Math.max(0, PLAETZE - belegt(n)) }, (_, i) => <span key={`f${i}`} className="size-7 shrink-0 rounded-full border-2 border-dashed border-white/35" />)}{belegt(n) >= PLAETZE && <span className="ml-auto text-sm font-black" style={{ color: '#ffb648' }}>voll</span>}
        </div>
        <div className="relative mt-1.5 grid min-h-0 w-full max-w-md flex-1 gap-1 md:max-w-2xl" style={{ gridTemplateRows: `repeat(${HALTE.length}, minmax(0, 1fr))` }}>
          {HALTE.map((_, i) => OBEN - i).map((q) => { const wo = n.ziele.indexOf(q); const hier = da === q; const will = vorschau.has(q); return (
            <button key={q} type="button" aria-label={`Stockwerk ${HALTE[q]}${wo >= 0 ? `, ${wo + 1}. Halt` : ''}, ${n.warten.filter((g) => g.von === q).length} warten`} className="flex min-h-0 items-center gap-2 overflow-hidden rounded-lg pr-2 text-left" style={{ touchAction: 'none', background: hier ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.1)', boxShadow: wo >= 0 ? 'inset 0 0 0 3px #ffb648' : undefined }}
              onPointerDown={(e) => { e.preventDefault(); tippe(q); }} onClick={(e) => { if (e.detail === 0) tippe(q); }}>
              <span className="grid h-full w-12 shrink-0 place-items-center text-xl font-black text-white" style={{ background: TON[q], textShadow: '0 1px 3px rgba(0,0,0,.6)' }}>{HALTE[q]}</span>
              <span className="h-full w-11 shrink-0" aria-hidden="true" />
              <span className="flex h-full min-w-0 items-center gap-1 py-0.5">{n.warten.filter((g) => g.von === q).slice(0, 5).map((g) => <Kopf key={g.nr} g={g} />)}</span>
              <span className="ml-auto flex shrink-0 items-center gap-1.5">{will && <span className="rounded-md px-1.5 text-sm font-black" style={{ background: TON[q], color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,.6)' }}>{n.kabine.filter((g) => g.nach === q).length}× aus</span>}{wo >= 0 && <span className="grid size-6 place-items-center rounded-full text-sm font-black" style={{ background: '#ffb648', color: '#17232a' }}>{wo + 1}</span>}</span>
            </button>); })}
          {/* Der Schacht: Die Kabine fährt wirklich so, wie gerechnet wird. */}
          <div className="pointer-events-none absolute inset-y-0 left-[3.5rem] w-10 rounded-md" style={{ background: 'rgba(0,0,0,.42)' }} aria-hidden="true">
            <div className="absolute inset-x-0" style={{ height: `${100 / HALTE.length}%`, bottom: `${(n.hoehe / HALTE.length) * 100}%`, padding: 2 }}><div className="grid h-full w-full place-items-center rounded-md" style={{ background: 'linear-gradient(#ffd98a,#f2b430)', boxShadow: '0 0 0 2px #17232a' }}><span className="text-sm font-black" style={{ color: '#17232a' }}>{belegt(n) ? `${belegt(n)}/${PLAETZE}` : 'leer'}</span></div></div>
          </div>
        </div>
      </div>
      {sp && <p className="absolute inset-x-0 text-center font-black" style={{ bottom: `calc(${hoch} + 1.2rem)`, fontSize: sp.gut ? 34 : 24, color: sp.gut ? '#ffe27a' : '#fff', textShadow: '0 2px 0 #17232a, 0 0 10px rgba(0,0,0,.9)', transform: ruhig ? undefined : `translateY(${-(uhr.current - sp.ab) * 22}px)` }}>{sp.text}</p>}
      {!los && <div className="pointer-events-auto absolute inset-0 grid place-items-center overflow-y-auto p-4" style={{ background: 'rgba(8,16,20,.6)' }}><div className="w-full max-w-sm rounded-2xl p-4 text-white" style={{ background: '#13242d', boxShadow: '0 12px 40px rgba(0,0,0,.5)' }}>
        <h2 className="text-2xl font-black">{schicht.name}</h2><p className="mt-1 text-[17px] text-white/85">Der Aufzug fährt nicht mehr von allein. Du bist der Fahrer.</p><ol className="mt-3 flex flex-col gap-2.5 text-[17px] font-semibold">{['Tippe ein Stockwerk an, und der Aufzug fährt hin.', 'Die Zahl am Kopf sagt, wohin jemand will.', schicht.rad ? 'Vier Plätze gibt es. Ein Fahrrad braucht zwei.' : 'Vier Leute passen hinein.', 'Mehrere auf einmal ans Ziel bringen gibt viel mehr Punkte.'].map((t, i) => <li key={t} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full text-base font-black" style={{ background: '#ffb648', color: '#17232a' }}>{i + 1}</span><span>{t}</span></li>)}</ol>
        <button type="button" data-haupt="ja" className="mt-4 w-full rounded-xl text-xl font-black" style={{ minHeight: 56, background: '#ffb648', color: '#17232a', touchAction: 'manipulation' }} onClick={() => { klingt.current('ring', 5); setLos(true); }}>Einsteigen bitte!</button></div></div>}
    </div>
  );
}
