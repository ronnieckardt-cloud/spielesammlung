import { useState } from 'react';
import { KLEIDER, PLAETZE_NAMEN, type Garderobe, type Platz, type Stueck } from './kleider';
import { GEWINNE, gehoert, type Stand } from './stand';

/** Kleines Bild je Stück: Der Umriss zeigt den Schnitt, die Farben sind die echten. */
function Bildchen({ q }: { q: Stueck }) {
  const [a, b] = [q.c1 || '#666', q.c2 || '#999'];
  const rand = { stroke: 'rgba(0,0,0,.35)', strokeWidth: 1.5, strokeLinejoin: 'round' as const };
  const teil = () => {
    if (q.platz === 'oben') {
      const lang = q.schnitt === 'hoodie' || q.schnitt === 'longsleeve' || q.schnitt === 'jacke' || q.schnitt === 'jersey';
      const id = `k-${q.id}`;
      const form = q.schnitt === 'tank' ? 'M23 10h5c1 5 7 5 8 0h5l1 12 3 6v26H19V28l3-6z' : lang ? 'M24 9c4 4 12 4 16 0l11 5 5 32-7 2-5-19v27H20V29l-5 19-7-2 5-32z' : 'M24 9c4 4 12 4 16 0l12 6 4 14-9 3-3-5v29H20V27l-3 5-9-3 4-14z';
      return <>
        <clipPath id={id}><path d={form} /></clipPath>
        <g clipPath={`url(#${id})`}><path d="M0 0h64v64H0z" fill={a} />
          {q.muster === 1 && [14, 22, 30, 38, 46, 54].map((y) => <path key={y} d={`M0 ${y}h64v4H0z`} fill={b} />)}
          {q.muster === 2 && <><circle cx="26" cy="24" r="11" fill={b} opacity=".55" /><circle cx="44" cy="40" r="13" fill={b} opacity=".4" /><circle cx="22" cy="48" r="8" fill={b} opacity=".5" /></>}
          {q.muster === 3 && [0, 1, 2, 3, 4, 5].flatMap((y) => [8, 48].map((x) => <path key={`${x}${y}`} d={`M${x + (y % 2) * 4} ${14 + y * 5}h4v5h-4zM${x + 4 - (y % 2) * 4 + 4} ${14 + y * 5}h4v5h-4z`} fill={b} />))}
          {q.muster === 4 && <><path d="M18 14q8-4 12 4t-6 10-10-6zM38 30q10-2 12 8t-10 6zM20 42q8-2 10 6t-8 8z" fill={b} /><path d="M40 12q6 0 6 6t-8 4z" fill="#8b9a62" /></>}
          {q.muster === 5 && <path d="M32 0h32v64H32z" fill={b} />}{q.muster === 6 && <path d="M0 38h64v26H0z" fill={b} opacity=".7" />}{q.muster === 7 && <path d="M0 30l10-7 11 8 11-9 11 9 11-8 10 7v7l-10-7-11 8-11-9-11 9-11-8-10 7z" fill={b} />}
          {q.muster === 8 && <><path d="M32 14v40" stroke="#4a4d52" strokeWidth="2" /><path d="M20 12L11 46M25 11L15 47M44 12l9 34M39 11l10 36" stroke={b} strokeWidth="1.6" fill="none" /></>}
          {q.schnitt === 'jacke' && <path d="M32 10v48" stroke="rgba(0,0,0,.4)" strokeWidth="1.5" />}
          {q.druck === 'farben' ? <>{['#e8442e', '#f59a23', '#f7d23e', '#43b05c', '#3a8fd8', '#8a55c9', '#ef6aa5'].map((f, i) => <path key={f} d={`M${23 + i * 3} ${32 - (3 - Math.abs(i - 3)) * 2}v${6 + ((i * 5) % 7)}`} stroke={f} strokeWidth="2" strokeLinecap="round" />)}<path d="M21 33l11-9 11 9" stroke={b} strokeWidth="2.4" fill="none" /></> : q.druck === 'zahl' ? <text x="32" y="38" textAnchor="middle" fontSize="16" fontWeight="900" fill={b}>99</text> : q.druck === 'leap' || q.druck === 'flo' ? <text x="32" y="33" textAnchor="middle" fontSize="9.500" fontWeight="900" fill={b}>{q.druck.toUpperCase()}</text> : q.druck === 'blitz' ? <path d="M34 18l-9 13h6l-3 11 10-14h-6z" fill={b} /> : q.druck === 'ginkgo' ? <path d="M32 40c-1-6-9-7-11-9 0-7 6-10 10-7l1 5 1-5c4-3 10 0 10 7-2 2-10 3-11 9z" fill={b} /> : q.druck === 'stern' ? <path d="M32 18l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8z" fill={b} /> : q.druck === 'flamme' ? <path d="M32 18c2 6 9 8 6 16-1 4-4 6-6 6s-7-2-7-8 5-6 7-14z" fill={b} /> : q.druck === 'welle' ? <path d="M20 32q4-6 8 0t8 0 8 0M20 38q4-6 8 0t8 0 8 0" stroke={b} strokeWidth="2.500" fill="none" /> : q.druck === 'skyline' ? <path d="M20 40V32h5v-5l3-4 3 4v5h4v-9h5v9h4v8z" fill={b} /> : q.druck === 'herz' ? <path d="M32 40l-9-10c-3-5 5-10 9-4 4-6 12-1 9 4z" fill={b} /> : null}
        </g>
        <path d={form} fill="none" {...rand} />{q.schnitt === 'hoodie' && <path d="M24 9c-2 7 4 10 8 10s10-3 8-10c-3 4-13 4-16 0z" fill={a} {...rand} />}
      </>;
    }
    if (q.platz === 'hose') { const f = { weit: 'M18 8h28l7 48H36l-4-32-4 32H11z', hose: 'M19 8h26l3 48H37l-5-33-5 33H16z', eng: 'M20 8h24l0 48h-8l-4-34-4 34h-8z', kurz: 'M18 8h28l5 28H35l-3-13-3 13H13z', radhose: 'M20 8h24l2 26H35l-3-12-3 12H18z', downhill: 'M18 8h28l5 40-4 8H36l-4-32-4 32H17l-4-8z' }[q.schnitt]; return <><path d={f} fill={a} {...rand} /><path d="M19 12h26" stroke={b} strokeWidth="2.500" />{q.stoff === 2 && <path d="M14 32h8v9h-8zM42 32h8v9h-8z" fill={b} />}{q.stoff === 5 && <path d="M22 9l-4 27M42 9l4 27M16 20h32M14 30h36" stroke={b} strokeWidth="1.500" />}{(q.stoff === 3 || q.stoff === 4) && <path d="M18 14l-4 24M46 14l4 24" stroke={b} strokeWidth="3" />}</>; }
    if (q.platz === 'schuh') return <><path d={q.hoch ? 'M18 12h16l2 18c8 5 18 6 21 12v6H16z' : 'M14 26c6 4 12 3 16-2l8 8c7 3 17 4 19 10v6H12z'} fill={a} {...rand} /><path d="M12 46h46v6H12z" fill={b} {...rand} /><path d="M33 32l5-4M37 35l5-4M41 38l5-3" stroke="#fff" strokeWidth="2" /></>;
    if (q.platz === 'kopf') { if (q.schnitt === 'haar') return <path d="M14 38C10 16 24 10 33 11s20 6 17 27c-5-12-8-14-14-15-8 5-16 4-22 15z" fill={a} {...rand} />; if (q.schnitt === 'muetze') return <><path d="M14 40C12 18 22 11 32 11s20 7 18 29z" fill={a} {...rand} /><path d="M12 36h40v10H12z" fill={a} {...rand} /><path d="M18 37v8M25 37v8M32 37v8M39 37v8M46 37v8" stroke={b} strokeWidth="1.500" /></>; if (q.schnitt === 'fischer') return <><path d="M20 34l3-18h18l3 18z" fill={a} {...rand} /><path d="M20 32h24l10 13H10z" fill={a} {...rand} /><path d="M20 32h24" stroke={b} strokeWidth="3" /></>; if (q.schnitt === 'kapuze') return <path d="M12 50C8 22 20 8 32 8s24 14 20 42l-9-6c4-16-3-24-11-24s-15 8-11 24z" fill={a === '#1b1d23' ? '#8a8f98' : a} {...rand} />; const s = q.schnitt === 'kappeh'; return <g transform={s ? 'translate(64 0) scale(-1 1)' : ''}><path d="M12 38C10 18 20 12 30 12s19 8 19 26z" fill={a} {...rand} /><path d="M30 36c12-3 26 0 30 6-8 2-20 1-30-2z" fill={a} {...rand} /><path d="M22 24h12v8H22z" fill={b} /></g>; }
    return q.id === 'r-ohne' ? <path d="M16 16l32 32M48 16L16 48" stroke="#9aa4aa" strokeWidth="5" strokeLinecap="round" /> : <><path d="M17 22c0-14 30-14 30 0v32H17z" fill={a} {...rand} /><path d="M21 36h22v13H21z" fill={b} {...rand} /><path d="M26 10c0-6 12-6 12 0" fill="none" stroke={a} strokeWidth="3" /></>;
  };
  return <svg viewBox="0 0 64 64" className="mx-auto size-14" aria-hidden="true">{teil()}</svg>;
}

/** Kleiderschrank und Laden in einem: oben steht Flo und probiert an, unten liegt die Auswahl. */
export function Kleiderschrank({ stand, probe, onProbe, onNehmen, onZu, onPlatz }: { stand: Stand; probe: Garderobe; onProbe: (q: Stueck) => void; onNehmen: (q: Stueck) => void; onZu: () => void; onPlatz: (p: Platz) => void }) {
  const [platz, setPlatz] = useState<Platz>('oben');
  const q = KLEIDER.find((k) => k.platz === platz && k.id === probe[platz])!;
  const [da, an] = [gehoert(stand, q), stand.an[platz] === q.id];
  const fehlt = (q.preis ?? 0) - stand.taler;
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[min(56%,30rem)] flex-col rounded-t-3xl text-white landscape:left-auto landscape:h-full landscape:w-[54%] landscape:rounded-t-none landscape:pt-3" style={{ background: 'rgba(16,20,26,.94)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3 pt-3 pb-2">
        {PLAETZE_NAMEN.map(([p, name]) => <button key={p} type="button" onClick={() => { setPlatz(p); onPlatz(p); }} className="shrink-0 rounded-full px-4 text-[15px] font-bold" style={{ minHeight: 44, background: p === platz ? '#ffb648' : 'rgba(255,255,255,.1)', color: p === platz ? '#17232a' : '#fff' }}>{name}</button>)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-3 content-start gap-2 overflow-y-auto px-3 pb-2 sm:grid-cols-5 landscape:grid-cols-3">
        {KLEIDER.filter((k) => k.platz === platz).map((k) => { const mein = gehoert(stand, k); const gewaehlt = k.id === q.id; return (
          <button key={k.id} type="button" onClick={() => onProbe(k)} aria-pressed={gewaehlt} className="rounded-xl px-1 py-2 text-center" style={{ background: gewaehlt ? 'rgba(255,182,72,.2)' : 'rgba(255,255,255,.07)', outline: gewaehlt ? '3px solid #ffb648' : 'none', outlineOffset: -3 }}>
            <Bildchen q={k} />
            <span className="mt-1 block text-[13px] font-semibold leading-tight">{k.name}</span>
            <span className="block text-[12px] text-white/75">{stand.an[platz] === k.id ? '✓ an' : mein ? 'gehört dir' : k.fuer ? '🔒 gewinnen' : `${k.preis} Taler`}</span>
          </button>); })}
      </div>
      <div className="flex shrink-0 items-center gap-2 p-3">
        <button type="button" data-pad="zu" onClick={onZu} className="rounded-xl bg-white/10 px-5 font-bold" style={{ minHeight: 52 }}>Fertig</button>
        {da ? <button type="button" disabled={an} onClick={() => onNehmen(q)} className="min-w-0 flex-1 rounded-xl px-3 font-bold disabled:opacity-60" style={{ minHeight: 52, background: an ? 'rgba(255,255,255,.12)' : '#ffb648', color: an ? '#fff' : '#17232a' }}>{an ? 'Hat Flo an' : 'Anziehen'}</button>
          : q.fuer ? <p className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-[15px] leading-tight">🔒 {GEWINNE[q.fuer].text}</p>
            : <button type="button" disabled={fehlt > 0} onClick={() => onNehmen(q)} className="min-w-0 flex-1 rounded-xl px-3 font-bold disabled:opacity-60" style={{ minHeight: 52, background: fehlt > 0 ? 'rgba(255,255,255,.12)' : '#ffb648', color: fehlt > 0 ? '#fff' : '#17232a' }}>{fehlt > 0 ? `Dir fehlen ${fehlt} Taler` : `Kaufen für ${q.preis} Taler`}</button>}
      </div>
    </div>
  );
}
