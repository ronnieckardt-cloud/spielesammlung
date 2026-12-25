import { useState } from 'react';
import { BILANZ, bilanzText, ERFOLGE, GRUPPEN, naechsteZiele, wertText, zaehltZeit, type Eintrag, type Erfolg } from './erfolge';
import { stufe, type Stand } from './stand';

const kasten = 'rounded-xl bg-white/[.07] p-3';
const zahl = (n: number) => Math.floor(n).toLocaleString('de-DE');
export const Sterne = ({ n, gross }: { n: number; gross?: boolean }) => <span role="img" aria-label={`${n} von 3 Sternen`} className={gross ? 'text-6xl leading-none' : 'shrink-0 text-base'} style={{ color: n ? '#ffd24a' : 'rgba(255,255,255,.5)' }}>{'★'.repeat(n)}{'☆'.repeat(3 - n)}</span>;
/** Ein Pokal, sobald es geschafft ist, sonst ein Schloss: Die Form sagt es, nicht nur die Farbe. */
const Marke = ({ da }: { da: boolean }) => (
  <svg viewBox="0 0 40 40" className="size-11 shrink-0" aria-hidden="true"><circle cx="20" cy="20" r="19" fill={da ? '#ffb648' : 'rgba(255,255,255,.12)'} />
    {da ? <path d="M13 10h14v2h4c0 6-2 9-6 9.500-1 2-2.500 3-4 3.500v3h4v3H15v-3h4v-3c-1.500-.5-3-1.500-4-3.500-4-.5-6-3.500-6-9.500h4zM13 14.500h-1.500c.3 2 1 3.300 2.200 4zM27 14.500h1.500c-.3 2-1 3.300-2.200 4z" fill="#17232a" />
      : <path d="M14 18v-3a6 6 0 0112 0v3h1.500v11h-15V18zm3 0h6v-3a3 3 0 00-6 0z" fill="rgba(255,255,255,.6)" />}</svg>
);
export const Balken = ({ anteil, farbe = '#ffb648' }: { anteil: number; farbe?: string }) => <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, anteil)) * 100}%`, background: farbe }} /></span>;
const Zeile = ({ q, stand }: { q: Erfolg; stand: Stand }) => {
  const da = stand.erfolge.includes(q.id); const n = Math.min(q.von, q.wert(stand));
  return <li className="flex items-center gap-3 rounded-xl p-2.5" style={{ background: da ? 'rgba(255,182,72,.16)' : 'rgba(255,255,255,.06)' }}><Marke da={da} /><span className="min-w-0 flex-1"><span className="block text-lg font-black leading-tight">{q.name}</span><span className="block text-[15px] leading-snug text-white/85">{q.text}</span>{!da && q.von > 1 && <Balken anteil={n / q.von} />}</span><span className="shrink-0 text-right text-sm font-bold tabular-nums">{da ? <span className="text-[#8fe3a4]">✓</span> : <>{q.von > 1 && <span className="block">{zahl(n)} / {zahl(q.von)}</span>}{q.taler > 0 && <span className="block text-white/75">{q.taler} Taler</span>}</>}</span></li>;
};
/** Wann es war, so wie man es sagt. */
export function vorhin(am: number, jetzt: number): string {
  const m = Math.floor((jetzt - am) / 60000);
  if (m < 2) return 'eben'; if (m < 60) return `vor ${m} Minuten`; if (m < 24 * 60) return `vor ${Math.floor(m / 60)} ${m < 120 ? 'Stunde' : 'Stunden'}`;
  const t = Math.floor(m / 1440); return t === 1 ? 'gestern' : `vor ${t} Tagen`;
}
/** Erfolge, Statistik und was zuletzt war. */
export function Erfolge({ stand }: { stand: Stand }) {
  const [seite, setSeite] = useState<'erfolge' | 'zahlen'>('erfolge');
  const st = stufe(stand.xp);
  const std = Math.floor(stand.spielzeit / 3600); const min = Math.floor((stand.spielzeit % 3600) / 60);
  const zahlen: [string, string][] = [['Gespielt', std ? `${std} Std. ${min} Min.` : `${min} Minuten`], ...BILANZ.map((q): [string, string] => [q.name, bilanzText(q.id, stand.bilanz[q.id] ?? 0)]), ['Beste Kür', zahl(stand.kuer)], ['Beste Show auf dem Rad', zahl(stand.rad.show)], ['„Immer weiter“', `${stand.truppen} Truppen`]];
  return (
    <>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/10 p-1" role="tablist">{([['erfolge', 'Erfolge'], ['zahlen', 'Statistik']] as const).map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={seite === id} className="rounded-lg text-lg font-black" style={{ minHeight: 48, touchAction: 'manipulation', background: seite === id ? '#ffb648' : 'transparent', color: seite === id ? '#17232a' : '#fff' }} onClick={() => setSeite(id)}>{n}</button>)}</div>
      {seite === 'erfolge' ? <>
        <p className="text-lg font-bold">{stand.erfolge.length} von {ERFOLGE.length} geschafft</p><Balken anteil={stand.erfolge.length / ERFOLGE.length} />
        {GRUPPEN.map((g) => <section key={g}><h3 className="mb-1.5 mt-2 text-xl font-black">{g}</h3><ul className="flex flex-col gap-1.5">{ERFOLGE.filter((q) => q.gruppe === g).map((q) => <Zeile key={q.id} q={q} stand={stand} />)}</ul></section>)}
      </> : <>
        <section className={kasten}><h3 className="flex justify-between text-lg font-black"><span>Stufe {st.stufe}</span><span className="font-semibold tabular-nums text-white/80">{st.rest} / {st.braucht}</span></h3><Balken anteil={st.rest / st.braucht} farbe="#5fd0e8" /></section>
        <section className={kasten}><ul>{zahlen.map(([n, w]) => <li key={n} className="flex justify-between gap-3 border-b border-white/10 py-1.5 last:border-0"><span>{n}</span><span className="shrink-0 font-bold tabular-nums">{w}</span></li>)}</ul></section>
        <section className={kasten}><h3 className="text-lg font-black">Zuletzt</h3>{stand.verlauf.length ? <ul>{stand.verlauf.map((q) => <li key={`${q.id}${q.am}`} className="border-b border-white/10 py-1.5 last:border-0"><span className="flex justify-between gap-2"><span className="min-w-0 truncate font-bold">{q.name}</span><Sterne n={q.sterne} /></span><span className="flex justify-between text-[15px] text-white/80"><span>{vorhin(q.am, Date.now())}</span><span className="tabular-nums">{wertText(q.id, q.wert)}{zaehltZeit(q.id) ? '' : ' Punkte'}</span></span></li>)}</ul> : <p className="text-white/80">Hier stehen deine letzten Rennen, Parcours und Spiele.</p>}</section>
      </>}
    </>
  );
}

export type Ergebnisdaten = Eintrag & { /** Bestwert davor, und ob er eben gefallen ist. */ vorher: number | null; rekord: boolean; /** Ab wann es einen Stern mehr gäbe. */ mehr: string | null; xp: number; taler: number };
/** Nach jeder Runde: was war, was es gebracht hat, und was als Nächstes in Reichweite liegt. */
export function Ergebnis({ e, stand, ruhig }: { e: Ergebnisdaten; stand: Stand; ruhig: boolean }) {
  const st = stufe(stand.xp); const ziele = naechsteZiele(stand, 2);
  return (
    <>
      <div className="text-center"><p className="text-xl font-bold text-white/85">{e.name}</p>
        <p className={`mt-1 ${ruhig ? '' : 'leap-auf'}`}><Sterne n={e.sterne} gross /></p>
        <p className="mt-2 text-4xl font-black tabular-nums">{wertText(e.id, e.wert)}{!zaehltZeit(e.id) && <span className="ml-1.5 text-xl">Punkte</span>}</p>
        {e.rekord ? <p className="mt-1 inline-block rounded-lg px-3 py-1 text-lg font-black" style={{ background: '#ffd24a', color: '#17232a' }}>{e.vorher === null ? 'Dein erster Rekord!' : `Neuer Rekord! Vorher ${wertText(e.id, e.vorher)}`}</p> : <p className="mt-1 text-white/85">Dein Rekord: {wertText(e.id, e.vorher ?? e.wert)}</p>}
        {e.mehr && <p className="mt-1 text-white/85">{e.mehr}</p>}</div>
      <section className={kasten}><p className="flex justify-between gap-2 font-bold"><span>Stufe {st.stufe}</span><span className="tabular-nums">+{e.xp} Erfahrung{e.taler > 0 && ` · +${e.taler} Taler`}</span></p><Balken anteil={st.rest / st.braucht} farbe="#5fd0e8" /><p className="mt-1 text-[15px] text-white/80">Noch {st.braucht - st.rest} bis Stufe {st.stufe + 1}</p></section>
      {ziele.length > 0 && <section className={kasten}><h3 className="font-black">Bald geschafft</h3>{ziele.map(({ q, anteil }) => <div key={q.id} className="mt-1.5"><p className="flex justify-between gap-2 text-[15px]"><span className="min-w-0">{q.text}</span><span className="shrink-0 tabular-nums">{zahl(q.wert(stand))} / {zahl(q.von)}</span></p><Balken anteil={anteil} /></div>)}</section>}
    </>
  );
}
