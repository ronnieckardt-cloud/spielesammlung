import { AUSBAU, BLASTER, DROHNE, STUFEN_MAX, TINTEN, ausbauPreis, type AusbauId, type BlasterId, type TinteId } from './blaster';
import type { Stand } from './stand';
import { Tarnwahl } from './Verstecken';

/** Umrisse der Blaster, jeder mit eigener Form: ein Rohr, zwei Rohre, Trommel, Trichter, langes Rohr mit Kugel, dicke Kanone. */
const FORM: Record<BlasterId, string> = {
  klecks: 'M8 12h14l3-1h12v7H25l-2 1h-6l-2 9H9l1-9H8zM13 4a5 5 0 0110 0v7H13z',
  doppel: 'M6 13h16v-3h16v4H24v2h14v4H22l-1 1h-6l-2 8H7l1-8H6zM11 6h9v6h-9z',
  flink: 'M3 11h6v3h20l1-2h9v2h-8v2h8v2h-8l-1 2h-6v7h-5v-7h-4l-2 8h-6l1-8H3zM12 3h12v9H12z',
  faecher: 'M4 12h6v-1h14l14-7v24l-14-7h-7l-2 8H9l1-9H4zM12 5h10v4H12z',
  weit: 'M6 13h18v1h10a4 4 0 110 5H24v2h-7l-2 8H9l1-8H6zM11 7a6 5 0 0112 0v4H11z',
  kanone: 'M4 11h5V9h22V7h6v16h-6v-2h-4v8h-5v-8h-5l-2 8H9l1-8H9v-2H4zM14 2h12v6H14z',
};
const klein = 'rounded-lg px-1 text-[15px] font-bold disabled:opacity-50';
function Kauf({ hat, an, preis, taler, was, onTipp }: { hat: boolean; an: boolean; preis: number; taler: number; was: string; onTipp: () => void }) {
  if (an) return <span className="w-24 shrink-0 text-center text-sm font-bold text-[#ffb648]">✓ dabei</span>;
  return <button type="button" disabled={!hat && taler < preis} aria-label={hat ? `${was} nehmen` : `${was} kaufen, ${preis} Taler`} className={`${klein} w-24 shrink-0 whitespace-nowrap`} style={{ minHeight: 48, touchAction: 'manipulation', background: hat ? 'rgba(255,255,255,.16)' : '#ffb648', color: hat ? '#fff' : '#17232a' }} onClick={onTipp}>{hat ? 'Nehmen' : `${preis} Taler`}</button>;
}
/** Der große Schalter. Er steht im Hauptmenü, im Laden und in den Optionen, damit ihn niemand suchen muss. */
export function Waffenschalter({ an, onAn }: { an: boolean; onAn: (an: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={an} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left leading-tight text-white transition-transform active:scale-[.98]" style={{ minHeight: 60, touchAction: 'manipulation', background: an ? 'rgba(122,58,12,.92)' : 'rgba(10,26,34,.82)', border: `2px solid ${an ? '#ff9a3c' : 'rgba(255,255,255,.4)'}` }} onClick={() => onAn(!an)}>
      <svg viewBox="0 0 42 32" className="w-11 shrink-0" fill={an ? '#ff9a3c' : 'rgba(255,255,255,.55)'} aria-hidden="true"><path d={FORM.klecks} /></svg>
      <span className="min-w-0 flex-1"><span className="block text-lg font-black">Waffenmodus {an ? 'AN' : 'AUS'}</span><span className="block text-[13px] font-semibold text-white/85">{an ? 'Farbblaster für dich und die Banden' : 'Nur Fäuste, wie früher'}</span></span>
      <span className="relative h-8 w-14 shrink-0 rounded-full transition-colors" style={{ background: an ? '#ff9a3c' : 'rgba(255,255,255,.25)' }} aria-hidden="true"><span className="absolute top-1 size-6 rounded-full bg-white transition-[left]" style={{ left: an ? 28 : 4 }} /></span>
    </button>
  );
}

export function Laden({ stand, onStand, onTon, onKlamotten, onWerkstatt, onRucksack }: { stand: Stand; onStand: (s: Stand) => void; onTon: (was: 'kauf' | 'knopf') => void; onKlamotten: () => void; onWerkstatt: () => void; onRucksack: () => void }) {
  const zahlt = (preis: number, neu: Partial<Stand>) => { if (stand.taler < preis) return; onTon('kauf'); onStand({ ...stand, taler: stand.taler - preis, ...neu }); };
  const nimmt = (neu: Partial<Stand>) => { onTon('knopf'); onStand({ ...stand, ...neu }); };
  const meiste = Math.max(...Object.values(BLASTER).map((b) => (b.kraft * b.kugeln) / b.takt));
  const karte = (an: boolean) => ({ background: an ? 'rgba(255,182,72,.16)' : 'rgba(255,255,255,.07)', boxShadow: an ? 'inset 0 0 0 2px #ffb648' : 'none' });
  return (
    <>
      <p className="text-lg font-bold">Du hast {stand.taler} Taler.</p>
      <Waffenschalter an={stand.schiessen} onAn={(schiessen) => nimmt({ schiessen })} />
      <div className="grid grid-cols-3 gap-2">{([['Klamotten', onKlamotten], ['Fahrräder', onWerkstatt], ['Rucksack', onRucksack]] as const).map(([n, f]) => <button key={n} type="button" className="rounded-xl bg-white/15 px-1 font-bold" style={{ minHeight: 48, touchAction: 'manipulation' }} onClick={f}>{n}</button>)}</div>
      <h3 className="mt-1 text-xl font-black">Blaster</h3>
      <p className="-mt-2 text-[15px] leading-snug text-white/80">Sie schießen dicke Farbkleckse. Halte FEUER, Flo zielt von selbst.</p>
      <ul className="flex flex-col gap-2.5">{(Object.keys(BLASTER) as BlasterId[]).map((id) => { const b = BLASTER[id]; const hat = !b.preis || stand.blaster.includes(id); const an = stand.blasterAn === id; return (
        <li key={id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl p-3" style={karte(an)}>
          <svg viewBox="0 0 42 32" className="w-14 shrink-0" fill={an ? '#ffb648' : '#fff'} aria-hidden="true"><path d={FORM[id]} /></svg>
          <p className="min-w-0 flex-1 text-lg font-black leading-tight">{b.name}</p>
          <div className="order-last w-full"><p className="text-[15px] leading-snug text-white/85">{b.text}</p><p className="mt-0.5 text-sm font-semibold leading-snug text-[#8fe3a4]">{b.gut}</p>
            {([['Wucht', (b.kraft * b.kugeln) / b.takt / meiste], ['Reichweite', b.weit / 34], ['Tank', Math.min(1, (b.magazin * b.takt) / 4.2)]] as const).map(([n, q]) => <div key={n} className="mt-1 flex items-center gap-2 text-xs font-semibold text-white/80"><span className="w-[4.5rem]">{n}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#8fe3a4]" style={{ width: `${q * 100}%` }} /></span></div>)}</div>
          <Kauf hat={hat} an={an} preis={b.preis} taler={stand.taler} was={b.name} onTipp={() => (hat ? nimmt({ blasterAn: id }) : zahlt(b.preis, { blaster: [...stand.blaster, id], blasterAn: id }))} />
        </li>); })}</ul>
      <h3 className="mt-1 text-xl font-black">Besser machen</h3>
      <ul className="flex flex-col gap-2.5">{(Object.keys(AUSBAU) as AusbauId[]).map((id) => { const n = stand.ausbau[id]; const preis = ausbauPreis(id, n); return (
        <li key={id} className="flex items-center gap-3 rounded-xl p-3" style={karte(false)}>
          <div className="min-w-0 flex-1"><p className="text-lg font-black leading-tight">{AUSBAU[id].name}</p><p className="text-[15px] leading-snug text-white/85">{AUSBAU[id].text}</p>
            <div className="mt-1.5 flex gap-1.5" role="img" aria-label={`Stufe ${n} von ${STUFEN_MAX}`}>{Array.from({ length: STUFEN_MAX }, (_, i) => <span key={i} className="h-2 w-8 rounded-full" style={{ background: i < n ? '#ffb648' : 'transparent', border: '1.5px solid #ffb648' }} />)}</div></div>
          {n >= STUFEN_MAX ? <span className="w-24 shrink-0 text-center text-sm font-bold text-[#8fe3a4]">✓ voll ausgebaut</span> : <Kauf hat={false} an={false} preis={preis} taler={stand.taler} was={AUSBAU[id].name} onTipp={() => zahlt(preis, { ausbau: { ...stand.ausbau, [id]: n + 1 } })} />}
        </li>); })}
        <li className="flex items-center gap-3 rounded-xl p-3" style={karte(stand.drohne)}><div className="min-w-0 flex-1"><p className="text-lg font-black leading-tight">Klecksdrohne</p><p className="text-[15px] leading-snug text-white/85">Schwebt immer neben dir und schießt in jedem Kampf von allein mit</p></div><Kauf hat={stand.drohne} an={stand.drohne} preis={DROHNE.preis} taler={stand.taler} was="Klecksdrohne" onTipp={() => zahlt(DROHNE.preis, { drohne: true })} /></li></ul>
      <h3 className="mt-1 text-xl font-black">Farbe im Tank</h3>
      <div className="grid grid-cols-2 gap-2">{(Object.keys(TINTEN) as TinteId[]).map((id) => { const t = TINTEN[id]; const hat = !t.preis || stand.tinten.includes(id); const an = stand.tinte === id; return (
        <button key={id} type="button" disabled={!hat && stand.taler < t.preis} aria-pressed={an} className="flex items-center gap-2.5 rounded-xl p-2.5 text-left leading-tight disabled:opacity-50" style={{ minHeight: 58, touchAction: 'manipulation', ...karte(an) }} onClick={() => (hat ? nimmt({ tinte: id }) : zahlt(t.preis, { tinten: [...stand.tinten, id], tinte: id }))}>
          <span className="size-9 shrink-0 rounded-[45%_55%_60%_40%/55%_45%_55%_45%]" style={{ background: t.farbe || 'conic-gradient(#ff4a3c,#ff9a1f,#f7e02a,#4fd44a,#2f9dff,#a04fff,#ff4a3c)' }} aria-hidden="true" /><span className="min-w-0"><span className="block font-bold">{t.name}</span><span className="block text-sm font-semibold text-white/80">{an ? '✓ im Tank' : hat ? 'Einfüllen' : `${t.preis} Taler`}</span></span>
        </button>); })}</div>
      <h3 className="mt-1 text-xl font-black">Verkleidungen</h3>
      <Tarnwahl stand={stand} onStand={onStand} onTon={onTon} />
    </>
  );
}
