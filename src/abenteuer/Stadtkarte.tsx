import { useEffect, useRef } from 'react';
import { KARTE, stadtplan } from './karte';
import { HUETE } from './spass';
import { WOHNVIERTEL, viertel } from './welt';

const LACKNAMEN = ['Rot', 'Blau', 'Grün', 'Lila', 'Gelb', 'Creme'];
/** Ab so vielen Sternen gibt es den jeweiligen Lack. */
export const LACK_AB = [0, 8, 16, 24, 32, 48];
export const LACKFARBEN = ['#d8523c', '#3f7fb8', '#4f9360', '#8a64a8', '#e0a82e', '#efe6d4'];

/** Der große Stadtplan: Wo bin ich, wo muss ich hin, wo fehlen noch Sterne — und der Lack fürs Auto. */
export function Stadtkarte({ ich, auto, ziele, gesammelt, lack, onLack, huete, hut, onHut, onZu }: {
  ich: { x: number; z: number }; auto: { x: number; z: number }; ziele: readonly { x: number; z: number }[];
  gesammelt: ReadonlySet<string>; lack: number; onLack: (i: number) => void;
  huete: ReadonlySet<string>; hut: string | null; onHut: (id: string | null) => void; onZu: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = stadtplan(7);
    c.className = 'block size-full rounded-2xl';
    ref.current?.prepend(c);
    return () => c.remove();
  }, []);
  const ort = (p: { x: number; z: number }) => ({ left: `${((p.x - KARTE.x) / KARTE.breite) * 100}%`, top: `${((p.z - KARTE.z) / KARTE.hoehe) * 100}%` });
  const namen = [...new Set(WOHNVIERTEL.sammelstuecke.map((s) => viertel(s.x, s.z)))];
  return (
    <div role="dialog" aria-label="Stadtplan" className="absolute inset-0 z-40 overflow-y-auto p-3" style={{ background: 'rgb(18 24 38 / 0.82)', paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}>
      <div className="mx-auto flex max-w-md flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-white">Stadtplan</h2>
          <button type="button" onClick={onZu} className="druckbar rounded-full px-5 py-2 text-sm font-black" style={{ background: '#fff6df', color: '#3a2f2a' }}>Weiter</button>
        </div>
        <div ref={ref} className="relative w-full" style={{ aspectRatio: `${KARTE.breite} / ${KARTE.hoehe}`, boxShadow: 'var(--schatten-3)' }}>
          {ziele.map((z, i) => (
            <span key={i} className="absolute grid size-6 -translate-1/2 place-items-center rounded-full text-sm font-black text-white" style={{ ...ort(z), background: '#d8523c', border: '2px solid #fff6df' }}>!</span>
          ))}
          <span className="absolute -translate-1/2 rounded-md px-1 text-[10px] font-black text-white" style={{ ...ort(auto), background: LACKFARBEN[lack], border: '2px solid #fff6df' }}>Auto</span>
          <span className="absolute size-5 -translate-1/2 rounded-full" style={{ ...ort(ich), background: '#2f86d8', border: '3px solid #fff6df' }} />
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-white/85"><span>● blau: du</span><span>! rot: dein Ziel</span></p>
        <ul className="grid grid-cols-3 gap-1.5">
          {namen.map((n) => {
            const alle = WOHNVIERTEL.sammelstuecke.filter((s) => viertel(s.x, s.z) === n);
            const da = alle.filter((s) => gesammelt.has(s.id)).length;
            return (
              <li key={n} className="rounded-xl bg-white/12 px-2 py-1.5 text-center text-[11px] leading-tight font-bold text-white">
                {n}
                <span className="block text-sm font-black" style={{ color: da === alle.length ? '#a8e08a' : '#ffd98a' }}>{da === alle.length ? '✓ ' : '⭐ '}{da}/{alle.length}</span>
              </li>
            );
          })}
        </ul>
        <div>
          <h3 className="mb-1.5 text-sm font-black text-white">Lack für den Flitzer</h3>
          <div className="grid grid-cols-6 gap-1.5">
            {LACKFARBEN.map((f, i) => {
              const offen = gesammelt.size >= LACK_AB[i]!;
              return (
                <button
                  key={f} type="button" disabled={!offen} onClick={() => onLack(i)} aria-pressed={lack === i}
                  aria-label={offen ? `Lack ${LACKNAMEN[i]}` : `Lack ${LACKNAMEN[i]}, ab ${LACK_AB[i]} Sternen`}
                  className="grid h-11 place-items-center rounded-xl text-xs font-black"
                  style={{ background: offen ? f : 'rgb(255 255 255 / 0.12)', color: offen ? (i === 5 ? '#3a2f2a' : '#fff') : '#fff', border: lack === i ? '3px solid #fff6df' : '3px solid transparent' }}
                >
                  {offen ? (lack === i ? '✓' : '') : `⭐${LACK_AB[i]}`}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <h3 className="mb-1.5 text-sm font-black text-white">Hüte · {huete.size} von {HUETE.length} gefunden</h3>
          <div className="grid grid-cols-4 gap-1.5 pb-4">
            {[{ id: null, name: 'Kappe' }, ...HUETE].map((h) => {
              const offen = h.id === null || huete.has(h.id);
              return (
                <button
                  key={h.id ?? 'kappe'} type="button" disabled={!offen} onClick={() => onHut(h.id)} aria-pressed={hut === h.id}
                  aria-label={offen ? h.name : 'Noch nicht gefundener Hut'}
                  className="grid min-h-11 place-items-center rounded-xl px-0.5 text-center text-[11px] leading-tight font-black"
                  style={{ background: offen ? '#fff6df' : 'rgb(255 255 255 / 0.12)', color: offen ? '#3a2f2a' : '#fff', border: hut === h.id ? '3px solid #f0b92e' : '3px solid transparent' }}
                >
                  {offen ? `${hut === h.id ? '✓ ' : ''}${h.name}` : '?'}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
