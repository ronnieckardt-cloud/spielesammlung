import { spielFinden } from '../core/registry';
import { useAnwesend } from './anwesenheit';
import { NameAnzeige } from './OnlineName';

const titel = (id: string) => spielFinden(id)?.title;
/** Oben auf der Startseite: wer gerade da ist, mit Stufe und Spiel. `kurz` schwebt über allem und zeigt nur einen Augenblick, wer eben gekommen ist. */
export function OnlineAnzeige({ kurz = false }: { kurz?: boolean }) {
  const { da, neu } = useAnwesend();
  if (kurz) return neu ? <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3" style={{ top: 'calc(env(safe-area-inset-top) + 3.75rem)' }} role="status"><NameAnzeige a={neu} titel={titel} kommt /></div> : null;
  if (!da.length) return null;
  return (
    <section className="mb-3 flex flex-wrap items-center gap-2" aria-label="Gerade online">
      {da.slice(0, 4).map((a) => <NameAnzeige key={a.name} a={a} titel={titel} />)}
      {da.length > 4 && <span className="text-sm font-bold text-white">und {da.length - 4} mehr</span>}
    </section>
  );
}
