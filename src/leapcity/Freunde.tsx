import { useState } from 'react';
import { GRUESSE } from './mitspieler';
import { PARCOURS } from './parkour';
import { setzbar, type Rennergebnis } from './rennen';

/** Wer gerade auch in Weimar ist: hin, grüßen oder zum Rennen herausfordern. */
export type Freundzeile = { name: string; genau: string; /** Meter bis zu ihm. `null`: Er ist im Menü oder noch nicht zu sehen. */ weit: number | null };
const taste = (an: boolean): React.CSSProperties => ({ minHeight: 48, touchAction: 'manipulation', background: an ? '#ffb648' : 'rgba(255,255,255,.12)', color: an ? '#17232a' : '#fff' });
export function Freundesliste({ liste, wahl, taler, fehler, onHin, onGruss, onFordern }: { liste: readonly Freundzeile[]; wahl: string | null; taler: number; fehler: string; onHin: (name: string) => void; onGruss: (nr: number) => void; onFordern: (name: string, strecke: string, einsatz: number) => void }) {
  const [offen, setOffen] = useState<string | null>(wahl);
  const [strecke, setStrecke] = useState(PARCOURS[0]!.id);
  const [einsatz, setEinsatz] = useState(0);
  if (!liste.length) return <p className="text-lg text-white/85">Gerade ist sonst niemand in LEAP CITY. Sobald ein Freund mitspielt, siehst du ihn durch Weimar laufen.</p>;
  return <>
    {liste.some((q) => q.weit !== null) && <section><h3 className="mb-1.5 font-black">Grüßen</h3><div className="grid grid-cols-3 gap-2">{GRUESSE.map((t, i) => <button key={t} type="button" className="rounded-xl px-1 text-base font-bold active:scale-[.97]" style={taste(false)} onClick={() => onGruss(i)}>{t}</button>)}</div></section>}
    {fehler && <p role="alert" className="rounded-xl p-3 font-semibold" style={{ background: 'rgba(255,107,94,.25)' }}>{fehler}</p>}
    {liste.map((q) => { const auf = offen === q.name && q.weit !== null; return (
      <section key={q.name} className="flex flex-col gap-3 rounded-xl p-3" style={{ background: 'rgba(255,255,255,.08)', boxShadow: auf ? 'inset 0 0 0 2px #6fe39a' : 'none' }}>
        <div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full text-lg font-black" style={{ background: '#6fe39a', color: '#10212b' }}>{q.name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-lg font-black">{q.name}</p><p className="text-sm text-white/80">{q.genau}{q.weit !== null ? ` · ${q.weit} m weg` : ''}</p></div></div>
        {q.weit === null ? <p className="text-sm text-white/80">Ist gerade im Menü. Gleich noch einmal schauen.</p> : <div className="grid grid-cols-2 gap-2"><button type="button" className="rounded-xl text-base font-bold active:scale-[.97]" style={taste(false)} onClick={() => onHin(q.name)}>Hingehen</button><button type="button" aria-expanded={auf} className="rounded-xl text-base font-bold active:scale-[.97]" style={taste(!auf)} onClick={() => setOffen(auf ? null : q.name)}>Rennen</button></div>}
        {auf && <>
          <p className="text-sm text-white/85">Ohne Federsohlen, von Mauer zu Mauer. Beide sind gleich schnell, es zählt nur, wer besser läuft.</p>
          <div className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-3">{PARCOURS.map((p) => <button key={p.id} type="button" aria-pressed={strecke === p.id} className="rounded-xl px-2 py-1.5 text-left leading-tight" style={{ ...taste(false), boxShadow: strecke === p.id ? 'inset 0 0 0 3px #ffb648' : 'none' }} onClick={() => setStrecke(p.id)}><span className="block font-bold">{strecke === p.id ? '✓ ' : ''}{p.name}</span><span className="block text-[13px] text-white/80">{['', 'leicht', 'mittel', 'schwer'][p.schwer]}</span></button>)}</div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Einsatz"><span className="font-bold">Um</span>{setzbar(taler).map((n) => <button key={n} type="button" aria-pressed={einsatz === n} className="rounded-xl px-3.5 font-bold" style={taste(einsatz === n)} onClick={() => setEinsatz(n)}>{n ? `${n} Taler` : 'die Ehre'}</button>)}</div>
          <button type="button" data-haupt="ja" className="rounded-xl text-lg font-black active:scale-[.98]" style={{ ...taste(true), minHeight: 56 }} onClick={() => onFordern(q.name, strecke, einsatz)}>{q.name} herausfordern</button>
        </>}
      </section>); })}
  </>;
}

const sekunden = (n: number | null) => (n === null ? 'nicht im Ziel' : `${n.toFixed(1).replace('.', ',')} s`);
export type Rennende = Rennergebnis & { xp: number; taler: number };
export function RennErgebnis({ q, ich, revanche, onRevanche, onWeiter }: { q: Rennende; ich: string; /** Ist er noch da? */ revanche: boolean; onRevanche: () => void; onWeiter: () => void }) {
  const zeilen = [{ n: ich || 'Du', t: q.ich, s: q.sieg === true }, { n: q.name, t: q.er, s: q.sieg === false }].sort((a, b) => Number(b.s) - Number(a.s));
  return <>
    <p className="text-4xl font-black" style={{ color: q.sieg ? '#8fe3a4' : '#fff' }}>{q.sieg === null ? 'Unentschieden' : q.sieg ? 'Gewonnen!' : q.ich !== null && q.er !== null && q.ich - q.er < 2 ? 'Knapp verloren' : 'Diesmal verloren'}</p>
    <ol className="flex flex-col gap-2">{zeilen.map((z, i) => <li key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-lg" style={{ background: z.s ? 'rgba(255,182,72,.2)' : 'rgba(255,255,255,.08)' }}><span className="w-7 text-center font-black">{q.sieg === null ? '=' : i + 1}</span><span className="min-w-0 flex-1 truncate font-bold">{z.n}</span><span className="font-black tabular-nums">{sekunden(z.t)}</span></li>)}</ol>
    <p className="text-lg font-semibold">{q.taler > 0 ? `+${q.taler} Taler` : q.taler < 0 ? `−${-q.taler} Taler` : 'Keine Taler gewonnen oder verloren'}{q.xp > 0 ? ` · +${q.xp} Erfahrung` : ''}</p>
    {revanche && <button type="button" className="rounded-xl text-lg font-black active:scale-[.98]" style={{ ...taste(true), minHeight: 56 }} onClick={onRevanche}>Revanche!</button>}
    <button type="button" data-pad="zu" className="rounded-xl text-lg font-bold active:scale-[.98]" style={{ ...taste(!revanche), minHeight: 52 }} onClick={onWeiter}>Weiter</button>
  </>;
}
