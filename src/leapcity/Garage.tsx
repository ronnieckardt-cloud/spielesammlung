import { useState, type ReactNode } from 'react';
import { HELME, LACKE, RAEDER, helm, lack, modell, type Radmodell } from './raeder';
import { TEILPLAETZE, istTeilplatz, radteil, teileFuer, wirkung, type Teilplatz } from './radteile';
import { RADGEWINNE, radGehoert, type Garagenteil, type Stand } from './stand';

type Art = Garagenteil['art'];
export type Radprobe = Record<Art, string>;
const REITER: readonly [Art, string][] = [['rad', 'Räder'], ['reifen', 'Teile'], ['lack', 'Lack'], ['helm', 'Helme']];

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

const [G, H, O] = ['#11151a', '#aeb6bc', '#ffb648'];
const Rad2 = ({ kern, flanke, dick = 5 }: { kern?: ReactNode; flanke?: string; dick?: number }) => <><circle cx="32" cy="24" r="18" fill="none" stroke={G} strokeWidth={dick} />{flanke && <circle cx="32" cy="24" r="17" fill="none" stroke={flanke} strokeWidth="1.800" />}<circle cx="32" cy="24" r="14" fill="none" stroke={H} strokeWidth="1" />{kern}<circle cx="32" cy="24" r="2.500" fill={O} /></>;
const strahlen = (n: number, bis: number, stroke: string, breite: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <path key={i} d={`M32 24L${32 + Math.cos(a) * bis} ${24 + Math.sin(a) * bis}`} stroke={stroke} strokeWidth={breite} strokeLinecap="round" />; });
const Lenk = ({ farbe = '#c3cad0', hoch = 0, breit = 0, kern }: { farbe?: string; hoch?: number; breit?: number; kern?: ReactNode }) => <><path d={`M32 42V32M32 32H27L${20 - breit / 2} ${26 - hoch}H${8 - breit}M32 32H37L${44 + breit / 2} ${26 - hoch}H${56 + breit}`} stroke={farbe} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />{[8 - breit, 47 + breit].map((x) => <rect key={x} x={x - 1} y={23.5 - hoch} width="10" height="5" rx="2.500" fill={G} />)}{kern}</>;
const Pedal = ({ farbe, kern }: { farbe: string; kern?: ReactNode }) => <><path d="M4 24h12" stroke={H} strokeWidth="4" strokeLinecap="round" /><rect x="16" y="12" width="36" height="24" rx="3" fill="none" stroke={farbe} strokeWidth="5" /><path d="M16 24h36" stroke={H} strokeWidth="4" />{kern}</>;
/** Jedes Teil als eigene kleine Zeichnung: Man erkennt es an der Form, nicht nur an der Farbe. */
const BILDER: Record<Teilplatz, Record<string, ReactNode>> = {
  reifen: {
    serie: <Rad2 kern={strahlen(10, 14, H, 0.7)} />, weiss: <Rad2 flanke="#f6f1e4" kern={strahlen(10, 14, H, 0.7)} />, glatt: <Rad2 flanke="#c48a4a" dick={3.6} kern={strahlen(10, 14, H, 0.7)} />, glut: <Rad2 flanke="#ff7a3c" kern={strahlen(10, 14, H, 0.7)} />,
    stollen: <><circle cx="32" cy="24" r="20.500" fill="none" stroke={G} strokeWidth="4" strokeDasharray="4 3" /><Rad2 kern={strahlen(10, 14, H, 0.7)} /></>,
  },
  felge: {
    serie: <Rad2 kern={strahlen(16, 14, H, 0.8)} />, stern: <Rad2 kern={strahlen(5, 13, '#e8edf0', 4)} />,
    perlen: <Rad2 kern={<>{strahlen(8, 14, H, 0.6)}{['#ff5d4a', '#ffd23f', '#5ac8a8', '#5aa0ff', '#e77fd0', '#ffd23f', '#ff5d4a', '#5ac8a8'].map((c, i) => <circle key={i} cx={32 + Math.cos(i * 0.785) * (7 + (i % 3) * 2)} cy={24 + Math.sin(i * 0.785) * (7 + (i % 3) * 2)} r="1.900" fill={c} />)}</>} />,
    scheibe: <Rad2 kern={<><circle cx="32" cy="24" r="13.500" fill="#2f6f9a" />{[0, 90, 180, 270].map((w) => <path key={w} d="M32 24C36 18 40 16 45 21A13.500 13.500 0 0 0 36 11C33 14 31 19 32 24z" fill="#ffd34d" transform={`rotate(${w} 32 24)`} />)}</>} />,
    licht: <Rad2 kern={<>{strahlen(8, 11, '#ff7ad9', 1.4)}<circle cx="32" cy="24" r="11" fill="none" stroke="#58e6ff" strokeWidth="2.500" /></>} />,
  },
  lenker: {
    serie: <Lenk />, breit: <Lenk breit={5} farbe={O} />, hoch: <Lenk hoch={13} />, gold: <Lenk farbe="#f0c14a" />,
    fransen: <Lenk kern={[7, 57].flatMap((x) => ['#ff5d4a', '#ffd23f', '#5ac8a8', '#5aa0ff'].map((c, i) => <path key={`${x}${c}`} d={`M${x} 28q${(i - 1.5) * 2} 6 ${(i - 1.5) * 3.4} 13`} stroke={c} strokeWidth="1.800" fill="none" strokeLinecap="round" />))} />,
  },
  pedal: {
    serie: <Pedal farbe={O} />, holz: <><path d="M4 24h12" stroke={H} strokeWidth="4" strokeLinecap="round" /><rect x="16" y="10" width="38" height="12" rx="3" fill="#b17a40" /><rect x="16" y="26" width="38" height="12" rx="3" fill="#9a6832" /><path d="M20 14h20M26 18h24M20 30h26M30 34h18" stroke="#6f4a22" strokeWidth="1" /></>,
    licht: <Pedal farbe="#c8ff5a" kern={<path d="M20 5l2 4M34 3v5M48 5l-2 4" stroke="#c8ff5a" strokeWidth="2" strokeLinecap="round" />} />,
    baer: <Pedal farbe="#c4cace" kern={<path d="M18 10l3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6M18 38l3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6" fill="#c4cace" />} />,
  },
  extra: {
    ohne: <><circle cx="32" cy="24" r="14" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="2" strokeDasharray="4 4" /><path d="M22 34l20-20" stroke="rgba(255,255,255,.5)" strokeWidth="2" /></>,
    karte: <><rect x="22" y="6" width="22" height="34" rx="3" fill="#f7f3e8" transform="rotate(12 32 24)" /><path d="M33 16l6 8-6 8-6-8z" fill="#c8342c" transform="rotate(12 32 24)" /></>,
    klingel: <><path d="M16 32a16 16 0 0 1 32 0z" fill="#f0c14a" /><rect x="13" y="32" width="38" height="4" rx="2" fill="#c99a2e" /><path d="M48 28l9-4" stroke={H} strokeWidth="3" strokeLinecap="round" /><path d="M22 27c1-5 5-7 9-7" stroke="#fff6d8" strokeWidth="2" fill="none" strokeLinecap="round" /></>,
    wimpel: <><path d="M18 44V4" stroke="#e9ecee" strokeWidth="2.500" strokeLinecap="round" /><path d="M19 5l34 11-34 11z" fill="#3f7fb8" /><path d="M24 16c3-6 9-6 11-1 0 5-7 7-11 1z" fill="#f2c53a" /></>,
    korb: <><path d="M12 20h40l-5 22H17z" fill="#b98548" /><path d="M14 27h36M15 34h34M22 20l2 22M32 20v22M42 20l-2 22" stroke="#7d5526" strokeWidth="1.500" />{[18, 27, 36, 45].map((x, i) => <circle key={x} cx={x} cy={16} r="5" fill={i % 2 ? '#8e2f4a' : '#d99a3c'} />)}</>,
    lampe: <><path d="M12 15h12l8-4v26l-8-4H12z" fill="#2a2f35" stroke="rgba(255,255,255,.35)" /><path d="M34 11l24-7v40l-24-7z" fill="#fff1c4" opacity=".75" /></>,
    funken: <><path d="M10 38L34 26" stroke={H} strokeWidth="4" strokeLinecap="round" />{[[42, 12, 5], [52, 22, 4], [36, 8, 3], [50, 34, 3.5], [44, 24, 3]].map(([x, y, r]) => <path key={x} d={`M${x} ${y! - r! * 1.5}l${r! * 0.45} ${r! * 1.05} ${r! * 1.05} ${r! * 0.45}-${r! * 1.05} ${r! * 0.45}-${r! * 0.45} ${r! * 1.05}-${r! * 0.45}-${r! * 1.05}-${r! * 1.05}-${r! * 0.45} ${r! * 1.05}-${r! * 0.45}z`} fill="#ffb648" />)}</>,
  },
};
const Teilbild = ({ platz, id }: { platz: Teilplatz; id: string }) => <svg viewBox="0 0 64 48" className="mx-auto h-12 [@media(max-height:600px)]:h-8" aria-hidden="true">{BILDER[platz][id]}</svg>;

/** Tildas Werkstatt: oben steht das Rad, unten liegt die Auswahl. */
export function Garage({ stand, probe, onProbe, onNehmen, onZu }: { stand: Stand; probe: Radprobe; onProbe: (q: Garagenteil) => void; onNehmen: (q: Garagenteil) => void; onZu: () => void }) {
  const [art, setArt] = useState<Art>('rad');
  const id = probe[art];
  const teil = istTeilplatz(art) ? radteil(art, id) : art === 'rad' ? modell(id) : art === 'lack' ? lack(id) : helm(id);
  const jetzt = istTeilplatz(art) ? stand.rad.teile[art] : art === 'rad' ? stand.rad.modell : stand.rad[art];
  const an = jetzt === id;
  const da = radGehoert(stand, { art, id });
  const fuer = art === 'rad' ? modell(id).fuer : undefined;
  const preis = teil.preis ?? 0;
  const fehlt = preis - stand.taler;
  const liste = istTeilplatz(art) ? teileFuer(art) : art === 'rad' ? RAEDER : art === 'lack' ? LACKE : HELME;
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[min(58%,31rem)] flex-col rounded-t-3xl text-white landscape:left-auto landscape:h-full landscape:w-[54%] landscape:rounded-t-none landscape:pt-3" style={{ background: 'rgba(16,20,26,.94)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex shrink-0 gap-1.5 px-3 pt-3 pb-2">
        {REITER.map(([a, name]) => <button key={a} type="button" onClick={() => setArt(a)} className="flex-1 rounded-full px-2 text-[15px] font-bold" style={{ minHeight: 44, background: a === art || (istTeilplatz(a) && istTeilplatz(art)) ? '#ffb648' : 'rgba(255,255,255,.1)', color: a === art || (istTeilplatz(a) && istTeilplatz(art)) ? '#17232a' : '#fff' }}>{name}</button>)}
      </div>
      {istTeilplatz(art) && <div className="flex shrink-0 gap-1 px-3 pb-2">{TEILPLAETZE.map((q) => <button key={q.id} type="button" aria-pressed={q.id === art} onClick={() => setArt(q.id)} className="min-w-0 flex-1 rounded-lg text-[14px] font-bold" style={{ minHeight: 44, background: q.id === art ? 'rgba(255,182,72,.22)' : 'transparent', color: '#fff', boxShadow: q.id === art ? 'inset 0 -3px 0 #ffb648' : 'inset 0 -1px 0 rgba(255,255,255,.25)' }}>{q.name}</button>)}</div>}
      <div className={`grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-3 pb-2 ${art === 'rad' ? 'grid-cols-2 sm:grid-cols-3 landscape:grid-cols-2' : 'grid-cols-3 sm:grid-cols-5 landscape:grid-cols-3'}`}>
        {liste.map((q) => { const mein = radGehoert(stand, { art, id: q.id }); const gewaehlt = q.id === id; return (
          <button key={q.id} type="button" onClick={() => onProbe({ art, id: q.id })} aria-pressed={gewaehlt} className="rounded-xl px-1 py-2 text-center" style={{ background: gewaehlt ? 'rgba(255,182,72,.2)' : 'rgba(255,255,255,.07)', outline: gewaehlt ? '3px solid #ffb648' : 'none', outlineOffset: -3 }}>
            {istTeilplatz(art) ? <Teilbild platz={art} id={q.id} /> : 'form' in q ? <Radbild q={q as Radmodell} farbe={lack(q.id === id ? probe.lack : q.lack).farbe === '#16233a' ? '#35507f' : lack(q.id === id ? probe.lack : q.lack).farbe} /> : art === 'lack' ? <Lackbild a={(q as { farbe: string }).farbe} b={(q as unknown as { zwei: string }).zwei} /> : <Helmbild a={(q as unknown as { farbe: string }).farbe} b={(q as unknown as { zwei: string }).zwei} />}
            <span className={`mt-1 block font-semibold leading-tight ${istTeilplatz(art) ? "text-[12px] min-[360px]:text-[13px]" : "text-[13px]"}`}>{q.name}</span>
            <span className="block text-[12px] text-white/75">{jetzt === q.id ? '✓ dabei' : mein ? 'gehört dir' : 'fuer' in q && q.fuer ? '🔒 gewinnen' : `${q.preis} Taler`}</span>
          </button>); })}
      </div>
      {art === 'rad' && <div className="shrink-0 px-3 pt-2"><p className="mb-1.5 px-1 text-[13px] leading-tight text-white/85 [@media(max-height:560px)]:hidden">{modell(id).text}</p><Werte q={modell(id)} /></div>}
      {istTeilplatz(art) && <p className="shrink-0 px-4 pt-2 text-[14px] leading-tight text-white/85" style={{ minHeight: '2.900rem' }}>{radteil(art, id).text}{wirkung(radteil(art, id)) && <b className="text-[#ffcf7a]"> · {wirkung(radteil(art, id))}</b>}</p>}
      <div className="flex shrink-0 items-center gap-2 p-3">
        <button type="button" data-pad="zu" onClick={onZu} className="rounded-xl bg-white/10 px-5 font-bold" style={{ minHeight: 52 }}>Fertig</button>
        {da ? <button type="button" disabled={an} onClick={() => onNehmen({ art, id })} className="min-w-0 flex-1 rounded-xl px-3 font-bold disabled:opacity-60" style={{ minHeight: 52, background: an ? 'rgba(255,255,255,.12)' : '#ffb648', color: an ? '#fff' : '#17232a' }}>{an ? 'Ist dabei' : 'Nehmen'}</button>
          : fuer ? <p className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-[15px] leading-tight">🔒 {RADGEWINNE[fuer].text}</p>
            : <button type="button" disabled={fehlt > 0} onClick={() => onNehmen({ art, id })} className="min-w-0 flex-1 rounded-xl px-3 font-bold disabled:opacity-60" style={{ minHeight: 52, background: fehlt > 0 ? 'rgba(255,255,255,.12)' : '#ffb648', color: fehlt > 0 ? '#fff' : '#17232a' }}>{fehlt > 0 ? `Dir fehlen ${fehlt} Taler` : `Kaufen für ${preis} Taler`}</button>}
      </div>
    </div>
  );
}
