import { useState } from 'react';
import { HELME, LACKE, RAEDER, helm, lack, modell, type Radmodell } from './raeder';
import { RADGEWINNE, radGehoert, type Garagenteil, type Stand } from './stand';

type Art = Garagenteil['art'];
export type Radprobe = { rad: string; lack: string; helm: string };
const REITER: readonly [Art, string][] = [['rad', 'Räder'], ['lack', 'Lack'], ['helm', 'Helme']];

/** Seitenansicht aus denselben Maßen wie das Rad in 3-D. */
function Radbild({ q, farbe }: { q: Radmodell; farbe: string }) {
  const F = q.form;
  const k = 30;
  const r = (F.rad / 2) * k;
  const [hx, vx, ny] = [32 - (F.stand / 2) * k, 32 + (F.stand / 2) * k, 50 - r];
  const [lx, ly] = [hx + 0.36 * k, ny - 0.02 * k];
  const [sx, sy] = [lx - 0.1 * k, 50 - Math.max(0.44, F.sattel - 0.12) * k];
  const [kx, ky] = [vx - 0.17 * k, 50 - (F.hoch - 0.2) * k];
  const strich = { stroke: farbe, strokeWidth: 2.6, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <svg viewBox="0 6 64 48" className="mx-auto h-14 w-full" aria-hidden="true">
      {[hx, vx].map((x) => <g key={x}><circle cx={x} cy={ny} r={r - 1} fill="none" stroke="#11151a" strokeWidth={F.reifen * k * 1.25} /><circle cx={x} cy={ny} r={r - 2.6} fill="none" stroke="#aeb6bc" strokeWidth=".6" /><circle cx={x} cy={ny} r="2" fill={q.bremse} /></g>)}
      <path d={q.form.art === 'klapp' ? `M${kx} ${ky + 3}L${lx + 4} ${ly - 3}L${sx} ${ly - 2}M${hx} ${ny}L${lx} ${ly}L${sx} ${sy}L${hx} ${ny}` : `M${hx} ${ny}L${lx} ${ly}L${kx} ${ky + 3}L${sx} ${sy}L${lx} ${ly}M${hx} ${ny}L${sx} ${sy}`} {...strich} strokeLinejoin="round" />
      <path d={`M${vx} ${ny}L${kx - 0.6} ${ky - 2}L${kx - 1.5} ${50 - F.hoch * k}`} {...strich} stroke={F.feder ? '#d9a24a' : '#2a2f35'} />
      <path d={`M${kx - 4} ${50 - F.hoch * k + 0.6}L${kx + 1.5} ${50 - F.hoch * k}`} stroke="#11151a" strokeWidth="2.4" strokeLinecap="round" />
      <path d={`M${sx - 0.6} ${sy}L${sx - 1.2} ${50 - F.sattel * k}M${sx - 4.4} ${50 - F.sattel * k - 0.6}L${sx + 2.6} ${50 - F.sattel * k}`} stroke="#11151a" strokeWidth="2" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="2.2" fill={q.bremse} />
    </svg>
  );
}
const Werte = ({ q }: { q: Radmodell }) => (
  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 px-1 text-[13px] [@media(max-height:560px)]:grid-cols-4 [@media(max-height:560px)]:gap-x-2">
    {([['Tempo', (q.werte.tempo - 0.7) / 0.66], ['Sprung', (q.werte.sprung - 0.85) / 0.33], ['Wendig', (q.werte.wendig - 0.6) / 0.78], ['Federung', (q.werte.feder - 0.7) / 1.1]] as const).map(([n, w]) => (
      <div key={n} className="flex items-center gap-2 [@media(max-height:560px)]:flex-col [@media(max-height:560px)]:items-stretch [@media(max-height:560px)]:gap-0.5"><dt className="w-[4.2rem] shrink-0">{n}</dt><dd className="h-2 flex-1 overflow-hidden rounded-full bg-white/15 [@media(max-height:560px)]:flex-none" aria-label={`${Math.round(w * 5)} von 5`}><span className="block h-full rounded-full bg-[#ffb648]" style={{ width: `${Math.max(8, Math.min(100, w * 100))}%` }} /></dd></div>))}
  </dl>
);
const Helmbild = ({ a, b }: { a: string; b: string }) => <svg viewBox="0 0 64 48" className="mx-auto h-12" aria-hidden="true"><path d="M10 34C8 14 20 6 33 6s23 9 22 27l-6 3H20z" fill={a} stroke="rgba(255,255,255,.35)" strokeWidth="1.5" /><path d="M24 9c-4 6-5 14-4 22M34 7c-2 7-2 15 0 24M44 10c1 6 2 13 1 20" stroke={b} strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M22 36l5 8h8" stroke="#cfd6da" strokeWidth="2" fill="none" /></svg>;
const Lackbild = ({ a, b }: { a: string; b: string }) => <svg viewBox="0 0 64 48" className="mx-auto h-12" aria-hidden="true"><path d="M10 30C20 10 44 10 54 30z" fill={a} stroke="rgba(255,255,255,.35)" strokeWidth="1.5" /><path d="M8 34h48" stroke={b} strokeWidth="6" strokeLinecap="round" /><path d="M20 23c6-6 14-7 20-5" stroke="rgba(255,255,255,.55)" strokeWidth="2.500" fill="none" strokeLinecap="round" /></svg>;

/** Tildas Werkstatt: oben steht das Rad, unten liegt die Auswahl. */
export function Garage({ stand, probe, onProbe, onNehmen, onZu }: { stand: Stand; probe: Radprobe; onProbe: (q: Garagenteil) => void; onNehmen: (q: Garagenteil) => void; onZu: () => void }) {
  const [art, setArt] = useState<Art>('rad');
  const id = probe[art];
  const teil = art === 'rad' ? modell(id) : art === 'lack' ? lack(id) : helm(id);
  const an = (art === 'rad' ? stand.rad.modell : stand.rad[art]) === id;
  const da = radGehoert(stand, { art, id });
  const fuer = art === 'rad' ? modell(id).fuer : undefined;
  const preis = teil.preis ?? 0;
  const fehlt = preis - stand.taler;
  const liste = art === 'rad' ? RAEDER : art === 'lack' ? LACKE : HELME;
  const jetzt = art === 'rad' ? stand.rad.modell : stand.rad[art];
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[min(58%,31rem)] flex-col rounded-t-3xl text-white landscape:left-auto landscape:h-full landscape:w-[54%] landscape:rounded-t-none landscape:pt-3" style={{ background: 'rgba(16,20,26,.94)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex shrink-0 gap-1.5 px-3 pt-3 pb-2">
        {REITER.map(([a, name]) => <button key={a} type="button" onClick={() => setArt(a)} className="flex-1 rounded-full px-2 text-[15px] font-bold" style={{ minHeight: 44, background: a === art ? '#ffb648' : 'rgba(255,255,255,.1)', color: a === art ? '#17232a' : '#fff' }}>{name}</button>)}
      </div>
      <div className={`grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-3 pb-2 ${art === 'rad' ? 'grid-cols-2 sm:grid-cols-3 landscape:grid-cols-2' : 'grid-cols-3 sm:grid-cols-5 landscape:grid-cols-3'}`}>
        {liste.map((q) => { const mein = radGehoert(stand, { art, id: q.id }); const gewaehlt = q.id === id; return (
          <button key={q.id} type="button" onClick={() => onProbe({ art, id: q.id })} aria-pressed={gewaehlt} className="rounded-xl px-1 py-2 text-center" style={{ background: gewaehlt ? 'rgba(255,182,72,.2)' : 'rgba(255,255,255,.07)', outline: gewaehlt ? '3px solid #ffb648' : 'none', outlineOffset: -3 }}>
            {'form' in q ? <Radbild q={q as Radmodell} farbe={lack(q.id === id ? probe.lack : q.lack).farbe === '#16233a' ? '#35507f' : lack(q.id === id ? probe.lack : q.lack).farbe} /> : art === 'lack' ? <Lackbild a={(q as { farbe: string }).farbe} b={(q as unknown as { zwei: string }).zwei} /> : <Helmbild a={(q as unknown as { farbe: string }).farbe} b={(q as unknown as { zwei: string }).zwei} />}
            <span className="mt-1 block text-[13px] font-semibold leading-tight">{q.name}</span>
            <span className="block text-[12px] text-white/75">{jetzt === q.id ? '✓ dabei' : mein ? 'gehört dir' : 'fuer' in q && q.fuer ? '🔒 gewinnen' : `${q.preis} Taler`}</span>
          </button>); })}
      </div>
      {art === 'rad' && <div className="shrink-0 px-3 pt-2"><p className="mb-1.5 px-1 text-[13px] leading-tight text-white/85 [@media(max-height:560px)]:hidden">{modell(id).text}</p><Werte q={modell(id)} /></div>}
      <div className="flex shrink-0 items-center gap-2 p-3">
        <button type="button" data-pad="zu" onClick={onZu} className="rounded-xl bg-white/10 px-5 font-bold" style={{ minHeight: 52 }}>Fertig</button>
        {da ? <button type="button" disabled={an} onClick={() => onNehmen({ art, id })} className="min-w-0 flex-1 rounded-xl px-3 font-bold disabled:opacity-60" style={{ minHeight: 52, background: an ? 'rgba(255,255,255,.12)' : '#ffb648', color: an ? '#fff' : '#17232a' }}>{an ? 'Ist dabei' : 'Nehmen'}</button>
          : fuer ? <p className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-[15px] leading-tight">🔒 {RADGEWINNE[fuer].text}</p>
            : <button type="button" disabled={fehlt > 0} onClick={() => onNehmen({ art, id })} className="min-w-0 flex-1 rounded-xl px-3 font-bold disabled:opacity-60" style={{ minHeight: 52, background: fehlt > 0 ? 'rgba(255,255,255,.12)' : '#ffb648', color: fehlt > 0 ? '#fff' : '#17232a' }}>{fehlt > 0 ? `Dir fehlen ${fehlt} Taler` : `Kaufen für ${preis} Taler`}</button>}
      </div>
    </div>
  );
}
