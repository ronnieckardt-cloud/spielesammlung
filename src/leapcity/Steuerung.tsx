import { useState, type ReactNode } from 'react';

type Art = 'finger' | 'pad' | 'tasten';
type Reihe = readonly [zeichen: string, was: string, wie: string];
const FINGER: Record<string, readonly Reihe[]> = {
  'Zu Fuß': [
    ['SPRUNG', 'Springen', 'Kurz tippen ist ein kleiner Sprung. Länger halten lädt die Sohlen, Loslassen springt weit. In der Luft geht noch einer.'], ['ÜBER', 'Hindernis im Stil', 'Kurz vor einer Mauer tippen. Leuchtet der Knopf, reicht es gerade. Das macht dich schneller.'],
    ['TRICK', 'Tricks', 'In der Luft tippen, der Stick wählt. Wischen dreht einen großen, Halten den Adler.'], ['ROLLE', 'Weich landen', 'Kurz vor dem Boden tippen, sonst kostet die Landung Schwung.'], ['Wand', 'Klettern', 'Einfach gegen die Wand laufen. Oben an der Kante: Stick zur Wand zieht hoch, zur Seite hangelt.'],
  ],
  'Kämpfen': [['FEUER', 'Schießen', 'Halten. Flo zielt von selbst, der Ring zeigt die Farbe im Tank. Nur im Waffenmodus.'], ['SCHLAG', 'Zuhauen', 'Der Knopf erscheint, sobald jemand nah genug steht.'], ['SPRUNG', 'Ausweichen', 'Sobald ein ! erscheint. Der nächste Treffer zählt dann doppelt.'], ['KRAFT', 'Deine Kraft', 'Treffer füllen den Ring. Ist er voll, tippe ihn an.']],
  'Auf dem Rad': [['HÜPF', 'Hüpfen', 'Im Stand halten: Der Stick schiebt den Ring, Loslassen landet genau dort.'], ['WHEELIE', 'Hinterrad', 'Halten und im grünen Feld bleiben. Im Stand wird daraus Pogo, beim Bremsen ein Stoppie.']],
  'Im Wasser': [['TAUCHEN', 'Tauchen', 'Halten. Ans Ufer steigt Flo von selbst.'], ['PADDEL', 'Kajak', 'Tippen für einen kräftigen Zug.']],
};
const PAD: readonly Reihe[] = [['A', 'Springen', 'Halten lädt'], ['X', 'ÜBER, Trick, Schlag, Wheelie', 'Je nachdem, was gerade geht'], ['B', 'Rolle, loslassen', ''], ['Y', 'Annehmen, reden, Kraft', ''], ['L', 'Laufen', 'Linker Stick'], ['R', 'Umsehen', 'Rechter Stick'], ['▲', 'Stadtplan', 'Kreuz hoch'], ['▼', 'Rad oder zu Fuß', 'Kreuz runter'], ['≡', 'Pause', '']];
const TASTEN: readonly Reihe[] = [['WASD', 'Laufen', 'Oder die Pfeiltasten'], ['Leer', 'Springen', 'Halten lädt'], ['F', 'ÜBER, Trick, Schlag, Tauchen', ''], ['Shift', 'Rolle, loslassen', ''], ['E', 'Wheelie', ''], ['R', 'Deine Kraft', ''], ['Esc', 'Pause', ''], ['Maus', 'Umsehen', 'Ziehen']];
const Liste = ({ l, rund }: { l: readonly Reihe[]; rund: boolean }) => <ul className="flex flex-col gap-2">{l.map(([z, was, wie]) => <li key={z + was} className="flex items-center gap-3"><span className={`grid shrink-0 place-items-center font-black ${rund ? 'size-16 rounded-full' : 'h-11 w-16 rounded-lg'}`} style={{ background: 'rgba(8,20,28,.7)', border: '3px solid #ffb648', fontSize: z.length > 6 ? 11 : z.length > 3 ? 13 : 18 }} aria-hidden="true">{z}</span><span className="min-w-0"><span className="block font-black">{was}</span>{wie && <span className="block text-[15px] leading-snug text-white/85">{wie}</span>}</span></li>)}</ul>;
/** Wo die Daumen hingehören. */
const Bild = (): ReactNode => <svg viewBox="0 0 320 150" className="w-full rounded-xl" style={{ background: 'linear-gradient(#5f8fa8,#d9a066)' }} role="img" aria-label="Links laufen, rechts oben umsehen, rechts unten die Knöpfe"><path d="M0 92l40-22 36 20 44-34 40 30 38-22 50 26 72-24v84H0z" fill="#7d4630" opacity=".8" /><path d="M160 8v134" stroke="#fff" strokeDasharray="5 6" opacity=".6" /><circle cx="66" cy="104" r="30" fill="rgba(8,20,28,.45)" stroke="#fff" strokeWidth="2.500" /><circle cx="78" cy="94" r="14" fill="#fff" /><circle cx="280" cy="112" r="24" fill="rgba(8,20,28,.75)" stroke="#ffd98a" strokeWidth="3" /><circle cx="226" cy="118" r="18" fill="rgba(8,20,28,.75)" stroke="#8fe3a4" strokeWidth="3" /><path d="M212 44h56m-48-8l-9 8 9 8m40-16l9 8-9 8" fill="none" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" /><g fontSize="13" fontWeight="800" fill="#fff" textAnchor="middle" stroke="#17232a" strokeWidth="3" paintOrder="stroke"><text x="66" y="62">Hier laufen</text><text x="240" y="26">Hier umsehen</text><text x="240" y="82">Hier springen</text></g></svg>;
export function Steuerung({ mitPad }: { mitPad: boolean }) {
  const [art, setArt] = useState<Art>(mitPad ? 'pad' : 'finger');
  return (
    <>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/10 p-1" role="tablist">{([['finger', 'Finger'], ['pad', 'Controller'], ['tasten', 'Tastatur']] as const).map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={art === id} className="rounded-lg text-base font-black" style={{ minHeight: 48, touchAction: 'manipulation', background: art === id ? '#ffb648' : 'transparent', color: art === id ? '#17232a' : '#fff' }} onClick={() => setArt(id)}>{n}</button>)}</div>
      {art === 'finger' ? <><Bild />{Object.entries(FINGER).map(([n, l]) => <section key={n} className="rounded-xl bg-white/[.07] p-3"><h3 className="mb-2 text-lg font-black">{n}</h3><Liste l={l} rund /></section>)}</>
        : art === 'pad' ? <section className="rounded-xl bg-white/[.07] p-3"><p className="mb-3 text-[15px] text-white/85">{mitPad ? 'Dein Controller ist verbunden.' : 'Verbinde ihn in den Bluetooth-Einstellungen und drück eine Taste.'}</p><Liste l={PAD} rund={false} /></section>
        : <section className="rounded-xl bg-white/[.07] p-3"><Liste l={TASTEN} rund={false} /></section>}
    </>
  );
}
