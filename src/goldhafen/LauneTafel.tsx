import { useState } from 'react';
import { FEST, FEST_LEUTE, LAUNEN, WUNDERKRAFT, eimerPause, festHindernis, festKraft, festOffen, hatWunder, launeGruende, launeStufe, launeTempo } from './laune';
import { einwohner, type Abgeleitet, type Welt } from './logik';
import { KNOPF, Preis, Tafel } from './Tafeln';
import { BAU, nameVon, type Art } from './waren';
import { Bild, Gesicht } from './Zeichen';

/** Wie es den Leuten geht, warum, und was man dafür tun kann. */
export function LauneTafel({ w, a, onFest, onZu }: { w: Welt; a: Abgeleitet; onFest: (id: string) => void; onZu: () => void }) {
  const [alle, setAlle] = useState(false);
  const s = launeStufe(w.moral);
  const gruende = launeGruende(w, a).sort((p, q) => Math.abs(q.wert) - Math.abs(p.wert));
  const tempo = Math.round((launeTempo(w) - 1) * 100);
  const feste = festOffen(w).slice().reverse();
  const allgemein = festHindernis(w, feste[0]!.id);
  // Was für alle Feste gilt, steht einmal oben und nicht auf jeder Karte.
  const wartet = w.fest ? null : w.festZeit > 0 || w.not || einwohner(w) < FEST_LEUTE || !w.bauten.some((b) => b.art === 'markt') ? allgemein?.grund : null;
  return (
    <Tafel titel="Laune der Stadt" onZu={onZu}>
      <div className="flex items-center gap-3 rounded-2xl bg-white/65 p-3">
        <Gesicht stufe={s} gross={58} />
        <div className="min-w-0 flex-1"><p className="text-lg leading-tight font-black">{LAUNEN[s]}</p>
          <div className="mt-1.5 h-3.5 overflow-hidden rounded-full bg-[#3b2a1a]/15" role="meter" aria-label="Laune" aria-valuenow={Math.round(w.moral)} aria-valuemin={0} aria-valuemax={100}><span className="block h-full rounded-full" style={{ width: `${w.moral}%`, background: s < 2 ? '#c9402e' : s < 3 ? '#e2ad3b' : '#2f7d5b' }} /></div>
          <p className="mt-1.5 text-sm leading-snug font-semibold">{tempo > 0 ? `Alle arbeiten ${tempo} % schneller.` : tempo < 0 ? `Alle arbeiten ${-tempo} % langsamer.` : 'Alle arbeiten ganz normal.'}{eimerPause(w) ? ' Kommen Räuber, helfen die Leute mit Eimern.' : ''}</p></div>
      </div>
      {gruende.length > 0 && <ul className="mt-2 grid gap-1 sm:grid-cols-2">{gruende.map((g) => <li key={g.text} className="flex items-center gap-2 rounded-xl bg-white/50 px-2.5 py-1.5 text-sm font-bold"><span className="min-w-0 flex-1 leading-tight">{g.text}</span><span className="font-black tabular-nums" style={{ color: g.wert > 0 ? '#2f7d5b' : '#b8341f' }}>{g.wert > 0 ? `▲ +${g.wert}` : `▼ −${-g.wert}`}</span></li>)}</ul>}

      <h3 className="mt-4 text-base font-black">Ein Fest feiern</h3>
      {w.fest ? <p className="mt-1 rounded-2xl bg-[#2f7d5b] p-3 text-base font-extrabold text-white">{FEST.get(w.fest.id)?.name}: noch {Math.ceil(w.fest.rest)} s</p>
        : <p className="mt-0.5 text-sm font-semibold opacity-80">{wartet ?? 'Abwechslung macht Freude: Dasselbe Fest gleich noch einmal ist nur halb so schön.'}</p>}
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">{(alle ? feste : feste.slice(0, 4)).map((f) => { const n = festHindernis(w, f.id); return (
        <li key={f.id}><button type="button" disabled={!!w.fest || !!wartet} onClick={() => onFest(f.id)} className={`${KNOPF} flex h-full w-full flex-col gap-1 p-3 text-left`} style={{ background: n ? 'rgba(59,42,26,.1)' : '#e2ad3b' }}>
          <span className="flex w-full items-center gap-2 text-base"><span className="min-w-0 flex-1">{f.name}</span><span className="flex shrink-0 items-center gap-1 text-sm"><Bild art="herz" gross={15} />+{festKraft(w, f.id)}</span></span>
          <span className="text-sm leading-snug font-semibold">{f.sagt}</span><Preis w={w} insel={0} gold={f.gold} braucht={f.braucht} /></button></li>); })}</ul>
      {feste.length > 4 && !alle && <button type="button" onClick={() => setAlle(true)} className={`${KNOPF} mt-2 w-full bg-[#3b2a1a]/10 p-2.5 text-sm`}>Ältere Feste zeigen ({feste.length - 4})</button>}

      <h3 className="mt-4 text-base font-black">Was eure Wunderwerke bewirken</h3>
      <ul className="mt-1 flex flex-col gap-1">{(Object.entries(WUNDERKRAFT) as [Art, string][]).filter(([k]) => { const e = BAU[k].epoche ?? 0; return e >= w.anfang && e <= w.epoche; }).map(([k, t]) => { const da = hatWunder(w, k); return <li key={k} className="flex items-center gap-2 rounded-xl bg-white/50 px-2.5 py-1.5 text-sm font-bold" style={{ opacity: da ? 1 : 0.65 }}><span style={{ color: da ? '#2f7d5b' : undefined }}><Bild art={da ? 'haken' : 'schloss'} gross={15} /></span><span className="min-w-0 flex-1 leading-tight">{nameVon(k, w.epoche)}: {t}</span></li>; })}</ul>
    </Tafel>
  );
}
