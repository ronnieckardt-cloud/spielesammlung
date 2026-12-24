import { AUSSICHTEN, BLAETTER, KUEREN, RENNEN, SEITEN, SPRUENGE } from './orte';
import type { Stand } from './stand';
import { TRICKARTEN, TRICKS } from './tricks';

const Sterne = ({ n }: { n: number }) => <span aria-label={`${n} von 3 Sternen`} className="shrink-0 tracking-wider">{[1, 2, 3].map((i) => <span key={i} style={{ color: n >= i ? '#ffc94d' : 'rgba(255,255,255,.3)' }}>{n >= i ? '★' : '☆'}</span>)}</span>;
/** Was Flo schon gefunden hat und wo der Rest steckt. Die Hinweise auf die Seiten sind kleine Rätsel zur Stadt. */
export function Fundbuch({ stand }: { stand: Stand }) {
  const kasten = 'rounded-xl bg-white/[.07] p-3';
  return (
    <div className="flex flex-col gap-3">
      <section className={kasten}><h3 className="text-lg font-black">Goldene Ginkgoblätter</h3><p className="text-white/80">{stand.blaetter.length} von {BLAETTER.length}. Steig auf eine Aussicht: Dann erscheinen die Blätter der Umgebung auf dem Stadtplan.</p><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#e0a92e]" style={{ width: `${(stand.blaetter.length / BLAETTER.length) * 100}%` }} /></div></section>
      <section className={kasten}><h3 className="text-lg font-black">Die Seiten des Zauberlehrlings</h3>
        <ul className="mt-1 flex flex-col gap-2">{SEITEN.map((q, i) => { const da = stand.seiten.includes(q.id); return <li key={q.id} className="flex gap-2.5"><span className="w-5 shrink-0 font-bold" style={{ color: da ? '#8fe3a4' : 'rgba(255,255,255,.6)' }}>{da ? '✓' : i + 1}</span><span className={da ? 'font-serif italic' : 'text-white/85'}>{da ? q.vers : q.hinweis}</span></li>; })}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Aussichten</h3><ul className="mt-1 flex flex-col gap-1.5">{AUSSICHTEN.map((q) => { const da = stand.aussichten.includes(q.id); return <li key={q.id}><span className="font-bold">{da ? '✓ ' : ''}{q.name}</span>{da && <span className="text-white/80">: {q.text}</span>}</li>; })}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Sprungproben</h3><ul className="mt-1">{SPRUENGE.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name} <span className="text-white/60">{q.weit} m</span></span><Sterne n={stand.spruenge[q.id] ?? 0} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Tricks und Küren</h3>
        <p className="text-white/80">In der Luft: TRICK tippen, der Stick wählt. Verschiedenes hintereinander vervielfacht die Punkte. Sie zählen, sobald du kurz stehen bleibst.{stand.kuer > 0 && ` Deine beste Kür: ${stand.kuer.toLocaleString('de-DE')}.`}</p>
        <ul className="mt-1.5">{TRICKARTEN.map((q) => <li key={q} className="flex justify-between gap-2"><span>{TRICKS[q].name}</span><span className="text-white/70">{TRICKS[q].wie}</span></li>)}</ul>
        <ul className="mt-2 border-t border-white/15 pt-1.5">{KUEREN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name}</span><Sterne n={stand.kueren[q.id] ?? 0} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Rennen</h3><ul className="mt-1">{RENNEN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name} <span className="text-white/60">Gold ab {q.gold} s</span></span><Sterne n={stand.rennen[q.id] ?? 0} /></li>)}</ul></section>
    </div>
  );
}
