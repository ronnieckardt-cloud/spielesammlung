import type { Stand } from './stand';
import { WAFFEN, type WaffeId } from './gauner';

export const FAUST = 'M7 11V7.5a1.5 1.5 0 013 0V6a1.5 1.5 0 013 0v1a1.5 1.5 0 013 0v1.5a1.4 1.4 0 012.8 0V14a6 6 0 01-6 6h-1a6 6 0 01-5.8-4.5L5 12.5a1.4 1.4 0 012-1.5z';
/** Zeichen für jedes Ding im Rucksack: eigene Umrisse, nicht nur Farben. */
const FORM: Record<WaffeId, string> = {
  faust: FAUST,
  pfanne: 'M14.5 3a6.5 6.5 0 11-4.2 11.5L4.5 20.3 3 18.8l5.8-5.8A6.5 6.5 0 0114.5 3z',
  holzschwert: 'M20 3l1 1L10.5 14.5l1.5 1.5-1.5 1.5-2-2L5 19l1 1-1.5 1.5L2.5 19.5 4 18l1 .2L8.5 14.5l-2-2L8 11l1.5 1.5z',
  degen: 'M21.5 2.5L10 14l2 2-1.2 1.2c-1 1-2.6 1-3.5.3L4 21l-1-1 3.5-3.3c-.7-.9-.7-2.5.3-3.5L8 12l1.3 1.3z',
  stab: 'M20.5 2L22 3.5 3.5 22 2 20.5z',
};
/** Der Rucksack: was man für Raufereien kaufen und in die Hand nehmen kann. Lauter Zeug, mit dem man im Zeichentrick haut und stupst. */
export function Waffen({ stand, onKauf, onNehmen }: { stand: Stand; onKauf: (id: WaffeId) => void; onNehmen: (id: WaffeId) => void }) {
  const meiste = Math.max(...Object.values(WAFFEN).map((w) => w.kraft / w.dauer));
  return (
    <>
      <p className="text-white/80">Für den Kampfmodus und die Fälle der Kommissare. Wer genug hat, setzt sich hin. Verletzt wird keiner. Du hast {stand.taler} Taler.</p>
      <ul className="flex flex-col gap-2.5">
        {(Object.entries(WAFFEN) as [WaffeId, (typeof WAFFEN)[WaffeId]][]).map(([id, w]) => {
          const hat = id === 'faust' || stand.waffen.includes(id);
          const an = stand.waffe === id;
          return (
            <li key={id} className="flex items-center gap-3 rounded-xl p-3" style={{ background: an ? 'rgba(255,182,72,.16)' : 'rgba(255,255,255,.07)', boxShadow: an ? 'inset 0 0 0 2px #ffb648' : 'none' }}>
              <svg viewBox="0 0 24 24" className="size-10 shrink-0" fill={an ? '#ffb648' : '#fff'} aria-hidden="true"><path d={FORM[id]} /></svg>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black leading-tight">{w.name}</p>
                <p className="text-sm leading-snug text-white/80">{w.text}</p>
                {([['Wucht', (w.kraft / w.dauer) / meiste], ['Reichweite', w.reich / 2.9]] as const).map(([n, q]) => <div key={n} className="mt-1 flex items-center gap-2 text-xs font-semibold text-white/80"><span className="w-[4.5rem]">{n}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#8fe3a4]" style={{ width: `${q * 100}%` }} /></span></div>)}
              </div>
              {an ? <span className="w-24 shrink-0 text-center text-sm font-bold text-[#ffb648]">✓ dabei</span>
                : <button type="button" disabled={!hat && stand.taler < w.preis} className="w-24 shrink-0 rounded-lg px-1 font-bold disabled:opacity-50" style={{ minHeight: 48, touchAction: 'manipulation', background: hat ? 'rgba(255,255,255,.16)' : '#ffb648', color: hat ? '#fff' : '#17232a' }} onClick={() => (hat ? onNehmen(id) : onKauf(id))}>{hat ? 'Nehmen' : `${w.preis} Taler`}</button>}
            </li>);
        })}
      </ul>
      <section className="rounded-xl bg-white/[.07] p-3 text-[15px] leading-relaxed text-white/90"><h3 className="text-lg font-black text-white">So geht’s</h3>
        <p><b>SCHLAG</b> zieht dich an den Nächsten heran. Der vierte Treffer in Folge ist ein Rundumtritt.</p>
        <p><b>SPRUNG</b>, sobald ein Ausrufezeichen erscheint: Du bist weg, und dein nächster Treffer zählt doppelt.</p>
        <p>Aus der Luft triffst du härter. Hunde laufen davon, wenn du sie verscheuchst.</p></section>
    </>
  );
}
