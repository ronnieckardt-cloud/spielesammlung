import { WASSERMISSIONEN } from './wassermission';
import type { ReactNode } from 'react';
import { EINSAETZE, ERSTER_FUNK, type Einsatz } from './einsaetze';
import { GROSSEINSAETZE, grossVon, teilText } from './grosseinsaetze';
import { extra, EXTRAS, type Extra } from './extras';
import type { GegnerArt } from './gauner';
import { KAEMPFE } from './kampfmodus';
import type { Stand } from './stand';

/** Wer da wartet, als kleiner Kopf: Man erkennt jede Bande am Umriss, nicht nur an der Farbe. */
const HAUT = '#e8b48e';
const KOPF: Record<GegnerArt, ReactNode> = {
  gangster: <><circle cx="16" cy="16" r="8" fill={HAUT} /><path d="M7 14c0-6 4-9 9-9s9 3 9 9l4 1.500H7z" fill="#2f6fd0" /><path d="M9 25c4 4 10 4 14 0" fill="none" stroke="#f0b93a" strokeWidth="2.500" strokeDasharray="2.500 1.500" /></>,
  glatze: <><circle cx="16" cy="14" r="9" fill={HAUT} /><path d="M9 11.500l5 1.500M23 11.500l-5 1.500" stroke="#5a3a28" strokeWidth="2" strokeLinecap="round" /><path d="M5 30c1-6 5-8 11-8s10 2 11 8z" fill="#5f7a3a" /></>,
  autonom: <><path d="M5 30C4 12 9 3 16 3s12 9 11 27z" fill="#23282e" /><path d="M9.500 14c4-3 9-3 13 0l-1 4c-4 1.500-7 1.500-11 0z" fill={HAUT} /></>,
  punk: <><circle cx="16" cy="18" r="8" fill={HAUT} /><path d="M12 12L11 3l3 5 2-6 2 6 3-5-1 9z" fill="#ff4fa0" /><path d="M8 29c2-3 14-3 16 0" stroke="#2a2a33" strokeWidth="4" fill="none" /></>,
  hund: <><path d="M7 8l4-4 3 5h5l3-5 4 4-1 10c-1 6-4 9-9 9s-8-3-9-9z" fill="#8a6242" /><ellipse cx="16.500" cy="21" rx="5" ry="4" fill="#d9b48c" /><ellipse cx="16.500" cy="18.500" rx="2" ry="1.500" fill="#23282e" /></>,
  chef: <><circle cx="16" cy="16" r="10" fill={HAUT} /><path d="M7 8L3 2l8 3zM25 8l4-6-8 3z" fill="#f2ead8" /><path d="M9 13l5 2M23 13l-5 2M12 21h8" stroke="#5a3a28" strokeWidth="2.200" strokeLinecap="round" /></>,
  zoff: <><circle cx="16" cy="18" r="8" fill={HAUT} /><path d="M11 13L6 4l6 4 1-6 3 6 3-6 1 6 6-4-5 9z" fill="#57e0ff" /><ellipse cx="16" cy="22" rx="3.500" ry="2.500" fill="#7a2430" /></>,
  niemand: <><path d="M5 12c4-9 18-9 22 0l2 3H3z" fill="#5b3f7d" /><ellipse cx="16" cy="19" rx="7.500" ry="9.500" fill="#f4f1ea" /><path d="M10.500 18q2.500-2 4 0M17.500 18q2-2 4 0" stroke="#17151c" strokeWidth="2.200" fill="none" strokeLinecap="round" /><path d="M13.500 24.500h5" stroke="#17151c" strokeWidth="1.500" strokeLinecap="round" /><path d="M23 11c1-5 4-8 7-9-1 4-3 8-6 10z" fill="#ffc93d" /></>,
  bluete: <><circle cx="16" cy="18" r="8.500" fill={HAUT} /><path d="M6 13c0-8 20-11 21-2 0 4-21 6-21 2z" fill="#b0452e" /><path d="M7.500 14c-2 4-1 9 1 11l2-9zM24.500 14c2 4 1 9-1 11l-2-9z" fill="#b03a6a" /><circle cx="12.500" cy="14" r="3" fill="#17232a" stroke="#22b8d8" strokeWidth="1.500" /><circle cx="19.500" cy="14" r="3" fill="#17232a" stroke="#22b8d8" strokeWidth="1.500" /><path d="M8 31c1-4 15-4 16 0z" fill="#7a6a58" /><circle cx="14" cy="29.500" r="1.300" fill="#e8307a" /><circle cx="18.500" cy="29.800" r="1.200" fill="#ffd22a" /></>,
  psst: <><circle cx="16" cy="17" r="8.500" fill="#cfc6b8" /><path d="M7 16C7 3 25 3 25 16" fill="none" stroke="#5b6168" strokeWidth="2.500" /><rect x="4.500" y="13" width="5" height="9" rx="2.500" fill="#f2c321" /><rect x="22.500" y="13" width="5" height="9" rx="2.500" fill="#f2c321" /><path d="M16 19v8" stroke="#a89c8a" strokeWidth="3" strokeLinecap="round" /></>,
};
const Koepfe = ({ arten }: { arten: readonly GegnerArt[] }) => <span className="flex -space-x-1.5">{arten.map((a) => <svg key={a} viewBox="0 0 32 32" className="size-9 rounded-full" style={{ background: 'rgba(255,255,255,.16)', boxShadow: '0 0 0 2px #1a2a33' }} aria-hidden="true">{KOPF[a]}</svg>)}</span>;
const Sterne = ({ n }: { n: number }) => <span className="shrink-0 text-base font-black tabular-nums" style={{ color: n ? '#ffd24a' : 'rgba(255,255,255,.55)' }} role="img" aria-label={`${n} von 3 Sternen`}>{'★'.repeat(n)}{'☆'.repeat(3 - n)}</span>;

const Eintrag = ({ name, text, rechts, vorn, stark, onClick }: { name: string; text: string; rechts?: ReactNode; vorn?: ReactNode; stark?: boolean; onClick: () => void }) => (
  <li><button type="button" data-haupt={stark ? 'ja' : undefined} onClick={onClick} className="flex w-full items-center gap-3 rounded-xl p-3 text-left text-white transition-transform active:scale-[.98]" style={{ minHeight: 68, touchAction: 'manipulation', background: stark ? 'rgba(255,182,72,.2)' : 'rgba(255,255,255,.08)', boxShadow: stark ? 'inset 0 0 0 2px #ffb648' : 'none' }}>
    {vorn}<span className="min-w-0 flex-1"><span className="block text-lg font-black leading-tight">{name}</span><span className="block text-sm leading-snug text-white/80">{text}</span></span>{rechts}
  </button></li>
);
export type Liste = 'kampf' | 'tim' | 'faelle' | 'wasser';
/** Alles, was man sofort anfangen kann, ohne es erst in der Stadt zu suchen: ein Tipp, und Flo steht davor. */
export function Missionen({ liste, stand, laeuft, onListe, onKampf, onEinsatz, onExtra }: { liste: Liste; stand: Stand; /** Name des laufenden Auftrags, der dabei abbricht. */ laeuft: string | null; onListe: (l: Liste) => void; onKampf: (id: string) => void; onEinsatz: (q: Einsatz) => void; onExtra: (q: Extra) => void }) {
  const offenKampf = KAEMPFE.find((q) => !stand.kaempfe[q.id])?.id;
  const FALL_KOEPFE: Record<string, GegnerArt[]> = { 'f-kunstraub': ['gangster', 'glatze', 'hund'], 'f-juno': ['punk', 'autonom'], 'f-bolzplatz': ['glatze', 'chef'], 'f-dosen': ['punk', 'zoff'], 'f-psst': ['autonom', 'psst'], 'f-karten': ['gangster', 'punk', 'hund'], 'f-niemand': ['gangster', 'punk', 'niemand'], 'f-bluete': ['gangster', 'glatze', 'bluete'] };
  const faelle = EXTRAS.filter((q) => q.art === 'fall');
  const offenFall = faelle.find((q) => !q.sterne(stand))?.id;
  // Der nächste Einsatz steht erst da, wenn Tim zum ersten Mal gefunkt haben kann. Vorher wäre die Überraschung weg.
  const da = EINSAETZE.filter((q, i) => stand.einsaetze.includes(q.id) || (stand.spielzeit >= ERSTER_FUNK && i === EINSAETZE.findIndex((w) => !stand.einsaetze.includes(w.id))));
  const rest = EINSAETZE.length - da.length;
  return (
    <>
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/10 p-1" role="tablist">{([['kampf', 'Kampf'], ['tim', 'Tim'], ['faelle', 'Fälle'], ['wasser', 'Spiele']] as const).map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={liste === id} className="rounded-lg text-base font-black min-[370px]:text-lg" style={{ minHeight: 48, touchAction: 'manipulation', background: liste === id ? '#ffb648' : 'transparent', color: liste === id ? '#17232a' : '#fff' }} onClick={() => onListe(id)}>{n}</button>)}</div>
      <p className="text-white/85">{liste === 'kampf' ? 'Such dir eine Bande aus. Flo steht sofort davor.' : liste === 'tim' ? (da.length ? 'Tim sieht alles, von ganz oben im Langen Jakob. Hier geht es sofort hin.' : 'Tim sitzt mit dem Fernglas ganz oben im Langen Jakob. Sieh dich in der Stadt um: Sobald etwas passiert, meldet er sich in deinem Ohr.') : liste === 'wasser' ? 'Fußball, Bratwurststand, Theaterkasse, Aufzugdienst, Turmspringen, Kajak. Ein Tipp, und es geht los.' : 'Geschichten mit den Kommissaren, mit Spuren, Verfolgung und Raufereien. Ein Tipp, und es geht los.'}{laeuft && <> „{laeuft}“ bricht dabei ab.</>}</p>
      {liste === 'kampf' ? <ul className="flex flex-col gap-2">{KAEMPFE.map((q) => <Eintrag key={q.id} name={q.name} text={q.endlos ? `${q.text}${stand.truppen ? ` · Rekord: ${stand.truppen} ${stand.truppen === 1 ? 'Truppe' : 'Truppen'}` : ''}` : q.text} stark={q.id === offenKampf} vorn={<Koepfe arten={q.endlos ? ['chef', 'zoff', 'psst'] : [...new Set(q.truppen.flat())].slice(0, 3)} />} rechts={q.endlos ? <span className="text-2xl font-black" aria-hidden="true">∞</span> : <Sterne n={stand.kaempfe[q.id] ?? 0} />} onClick={() => onKampf(q.id)} />)}</ul>
        : liste === 'wasser' ? <ul className="flex flex-col gap-2">{EXTRAS.filter((q) => q.art === 'wasser' || q.art === 'mini').map((q) => { const spiel = q.art === 'mini' || WASSERMISSIONEN.find((w) => w.id === q.id)!.spiel; const n = q.sterne(stand); return <Eintrag key={q.id} name={q.name} text={q.text} rechts={spiel ? <Sterne n={n} /> : n ? <span className="shrink-0 text-sm font-bold text-[#8fe3a4]">✓ geschafft</span> : undefined} onClick={() => onExtra(q)} />; })}</ul>
        : liste === 'tim' ? <><h3 className="text-xl font-black">Großeinsätze</h3><p className="-mt-1 text-white/80">Viele Gegner, mehrere Schauplätze, und du bist nicht allein. Wer aufhört, macht später am selben Teil weiter.</p><ul className="flex flex-col gap-2">{GROSSEINSAETZE.map((q) => { const teil = stand.teil?.id === q.id && stand.teil.stufe > 0 ? stand.teil.stufe : 0; const fertig = stand.einsaetze.includes(q.id); return <Eintrag key={q.id} name={q.name} text={teil ? `Weitermachen: ${teilText(grossVon(q.id)!, teil)}` : fertig ? `Gerettet: ${q.gerettet}. Beim nächsten Mal sind sie mehr` : q.text} stark={teil > 0 || (!stand.teil?.stufe && q.id === GROSSEINSAETZE.find((w) => !stand.einsaetze.includes(w.id))?.id)} vorn={<Koepfe arten={q.koepfe} />} rechts={fertig ? <span className="shrink-0 text-sm font-bold text-[#8fe3a4]">✓</span> : undefined} onClick={() => onEinsatz(q)} />; })}</ul><h3 className="mt-2 text-xl font-black">Kurze Einsätze</h3><ul className="flex flex-col gap-2">{da.map((q) => { const fertig = stand.einsaetze.includes(q.id); return <Eintrag key={q.id} name={q.name} text={fertig ? `Gerettet: ${q.gerettet}` : q.text} stark={!fertig} vorn={<Koepfe arten={q.koepfe} />} rechts={fertig ? <span className="shrink-0 text-sm font-bold text-[#8fe3a4]">✓</span> : undefined} onClick={() => onEinsatz(q)} />; })}</ul>{rest > 0 && <p className="rounded-xl bg-white/5 p-3 text-center font-semibold text-white/80">{da.length ? `Noch ${rest} ${rest === 1 ? 'Einsatz' : 'Einsätze'}. Tim meldet sich.` : `${rest} Einsätze warten`}</p>}</>
        : <>
          <ul className="flex flex-col gap-2">{faelle.map((q, i) => <Eintrag key={q.id} name={`${i + 1}. ${q.name}`} text={q.text} stark={q.id === offenFall} vorn={<Koepfe arten={FALL_KOEPFE[q.id] ?? []} />} rechts={q.sterne(stand) ? <span className="shrink-0 text-sm font-bold text-[#8fe3a4]">✓ gelöst</span> : undefined} onClick={() => onExtra(extra(q.id)!)} />)}</ul>
          <h3 className="mt-2 text-xl font-black">In den Häusern</h3>
          <ul className="flex flex-col gap-2">{EXTRAS.filter((q) => q.art === 'haus').map((q) => <Eintrag key={q.id} name={q.name} text={q.text} rechts={q.sterne(stand) ? <span className="shrink-0 text-sm font-bold text-[#8fe3a4]">✓ geschafft</span> : undefined} onClick={() => onExtra(q)} />)}</ul>
        </>}
    </>
  );
}
