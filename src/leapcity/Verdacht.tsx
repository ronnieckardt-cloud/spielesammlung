import { useState } from 'react';
import type { Verdaechtig } from './auftrag';

/**
 * Befragen: Drei sagen etwas, einer war es. Die drei stehen wirklich vor Flo, hier unten steht, was sie sagen. Erst antippen, dann bestätigen: Ein
 * verrutschter Daumen beschuldigt niemanden. Wer danebenliegt, bekommt erklärt, warum das nicht sein kann.
 */
export function Verdacht({ frage, regel, leute, onTon, onFertig }: { frage: string; regel: string; leute: readonly Verdaechtig[]; onTon: (gut: boolean | null) => void; onFertig: (daneben: number) => void }) {
  const [wahl, setWahl] = useState<number | null>(null);
  const [weg, setWeg] = useState<readonly number[]>([]);
  const [gesagt, setGesagt] = useState<number | null>(null);
  const geloest = gesagt !== null && leute[gesagt]!.tat;
  const zeigen = () => {
    if (wahl === null) return;
    setGesagt(wahl); setWahl(null); onTon(leute[wahl]!.tat);
    if (!leute[wahl]!.tat) setWeg([...weg, wahl]);
  };
  return (
    <div data-pad="karte" className="pointer-events-auto flex max-h-[62dvh] w-full max-w-3xl flex-col self-center overflow-y-auto rounded-2xl p-3.5 text-white landscape:max-h-[70dvh]" style={{ background: 'rgba(8,20,28,.93)', borderTop: '4px solid #ffb648' }}>
      <h2 className="text-xl font-black leading-tight">{frage}</h2>
      {gesagt === null ? <p className="mt-0.5 text-[15px] leading-snug text-white/85">{regel}</p> : <p className="mt-2 rounded-xl px-3 py-2 text-[16px] font-semibold leading-snug" role="status" style={{ background: geloest ? '#8fe3a4' : '#ffb648', color: '#17232a' }}>{leute[gesagt]!.antwort}</p>}
      <ul className={`mt-2.5 grid gap-2 ${geloest ? '' : 'landscape:grid-cols-3 sm:grid-cols-3'}`}>
        {leute.map((q, i) => { const raus = weg.includes(i); const er = geloest && gesagt === i; if (geloest && !er) return null; return (
          <li key={q.name}><button type="button" disabled={raus || geloest} aria-pressed={wahl === i} onClick={() => { onTon(null); setWahl(i); }} className="h-full w-full rounded-xl px-3 py-2.5 text-left transition-transform active:scale-[.98]" style={{ minHeight: raus ? 40 : 60, touchAction: 'manipulation', background: er ? 'rgba(143,227,164,.22)' : wahl === i ? 'rgba(255,182,72,.24)' : 'rgba(255,255,255,.09)', boxShadow: er ? 'inset 0 0 0 3px #8fe3a4' : wahl === i ? 'inset 0 0 0 3px #ffb648' : 'none', opacity: raus ? 0.55 : 1 }}>
            <span className="block text-sm font-black" style={{ color: er ? '#8fe3a4' : '#ffcf7a' }}>{i + 1}. {q.name}{raus ? ' ✕ war es nicht' : er ? ' ✓ war es' : ''}</span>
            {!raus && <span className="block text-[16px] leading-snug">„{q.sagt}“</span>}
          </button></li>); })}
      </ul>
      <button type="button" data-haupt="ja" disabled={!geloest && wahl === null} onClick={() => (geloest ? onFertig(weg.length) : zeigen())} className="sticky bottom-0 mt-2.5 w-full shrink-0 rounded-xl px-4 text-lg font-black " style={{ minHeight: 54, touchAction: 'manipulation', background: geloest || wahl !== null ? '#ffb648' : '#2b3a44', color: geloest || wahl !== null ? '#17232a' : '#fff' }}>{geloest ? 'Weiter' : wahl === null ? 'Tippe einen an' : `${leute[wahl]!.name} war es!`}</button>
    </div>
  );
}
