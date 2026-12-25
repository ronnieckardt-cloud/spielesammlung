import { useEffect, useRef, useState, type PointerEvent as Zeiger } from 'react';
import { gelegt, GELD, KARTEN, kassenAnfang, kassenTakt, kassenTun, rueckgeld, STUECKE, wunschText, type Gast, type Kassenaktion, type Kassenereignis, type Kassenschicht, type Stueck } from './kasse';
import type { Klang } from './klang';

/** Wer vor der Theke steht, für die Kamera: Mitte vorn, links und rechts die Nächsten. */
export type Wartender = { nr: number; typ: string; wartet: number; geduld: number; geht: number | null; froh: boolean; kommt: number; /** Steht weiter hinten. */ fern?: number };
const BILD: Readonly<Record<Stueck, React.ReactNode>> = {
  faust: <><path d="M12 3c4 0 6 3 6 8v5H6v-5c0-5 2-8 6-8z" fill="#17131a" /><path d="M8 4L5 0v7zM16 4l3-4v7z" fill="#17131a" /><circle cx="9.500" cy="10" r="1.400" fill="#ffb648" /><circle cx="14.500" cy="10" r="1.400" fill="#ffb648" /></>,
  zauber: <><path d="M18 1L11 12" stroke="#7a4a22" strokeWidth="2.200" strokeLinecap="round" /><path d="M8.500 11l5 2.500L11 19l-8-3.500z" fill="#e8b848" /><circle cx="8" cy="14" r="1.100" fill="#17131a" /><circle cx="10.500" cy="15" r="1.100" fill="#17131a" /></>,
};
/** Eine Eintrittskarte: Farbe, Name und Bild des Stücks sagen dreimal dasselbe. */
function Kartenbild({ stueck, karte, klein }: { stueck: Stueck; karte: (typeof KARTEN)[number]; klein?: boolean }) {
  return <svg viewBox="0 0 112 62" className={klein ? 'h-12' : 'h-full max-h-[4.75rem] w-full'} aria-hidden="true"><path d="M5 2h102a3 3 0 013 3v18a8 8 0 000 16v18a3 3 0 01-3 3H5a3 3 0 01-3-3V39a8 8 0 000-16V5a3 3 0 013-3z" fill="#fff6e0" stroke={karte.farbe} strokeWidth="4" /><path d="M36 8v46" stroke={karte.farbe} strokeWidth="2" strokeDasharray="4 4" /><g transform="translate(8 19) scale(1.050)">{BILD[stueck]}</g><text x="72" y="29" textAnchor="middle" fontSize="16.500" fontWeight="900" fill={karte.farbe}>{karte.name}</text><text x="72" y="48" textAnchor="middle" fontSize="14" fontWeight="800" fill="#4a3a2a">{karte.preis} Taler</text></svg>;
}
const Muenze = ({ wert, klein }: { wert: number; klein?: boolean }) => {
  const schein = wert >= 5; const f = wert === 1 ? '#c98a4a' : wert === 2 ? '#d9b23c' : wert === 5 ? '#7fb08a' : wert === 10 ? '#d8857a' : wert === 20 ? '#6f9fd0' : '#d9a05a';
  return <svg viewBox="0 0 84 60" className={klein ? 'h-9' : 'h-full max-h-20 w-full'} aria-hidden="true">{schein ? <><rect x="3" y="9" width="78" height="42" rx="4" fill={f} stroke="#fff" strokeOpacity=".7" strokeWidth="2.500" /><circle cx="42" cy="30" r="15" fill="rgba(255,255,255,.4)" /></> : <><circle cx="42" cy="30" r={wert === 1 ? 23 : 27} fill={f} /><circle cx="42" cy="30" r={wert === 1 ? 18 : 22} fill="none" stroke="rgba(255,255,255,.65)" strokeWidth="2.500" /></>}<text x="42" y="38" textAnchor="middle" fontSize="23" fontWeight="900" fill="#1d1a14">{wert}</text></svg>;
};
const zurKamera = (g: Gast, fern: number): Wartender => ({ nr: g.nr, typ: g.typ, wartet: g.wartet, geduld: g.geduld, geht: g.geht, froh: g.froh, kommt: g.kommt, fern });
/** Hinter der Kasse: Karten vom Stapel, dann das Rückgeld. Vorn steht, wer bedient wird. */
export default function Theaterkasse({ schicht, halt, ruhig, ton, onGaeste, onFertig }: { schicht: Kassenschicht; halt: boolean; ruhig: boolean; ton: (n: Parameters<Klang['an']>[0], k?: number) => void; onGaeste: (l: readonly (Wartender | null)[], spalten: readonly number[], oben: number) => void; onFertig: (punkte: number) => void }) {
  const s = useRef(kassenAnfang(schicht)); const [, male] = useState(0); const [los, setLos] = useState(false);
  const theke = useRef<HTMLDivElement>(null); const spruch = useRef<{ text: string; gut: boolean; ab: number } | null>(null); const uhr = useRef(0);
  const [melde, fertig, klingt] = [useRef(onGaeste), useRef(onFertig), useRef(ton)]; melde.current = onGaeste; fertig.current = onFertig; klingt.current = ton;
  function geschehen(l: readonly Kassenereignis[]) {
    for (const q of l) {
      const t = klingt.current;
      if (q.was === 'karte') t('knopf'); else if (q.was === 'passt') t('taler', 2); else if (q.was === 'muenze') t('taler', gelegt(s.current) % 9); else if (q.was === 'weg' || q.was === 'falsch' || q.was === 'zuviel') t('schade');
      if (q.was === 'fertig') { t('kauf'); if (s.current.serie >= 3) t('perfekt'); }
      if (q.was === 'fertig') spruch.current = { text: `+${q.punkte}`, gut: true, ab: uhr.current }; else if (q.text) spruch.current = { text: q.text, gut: false, ab: uhr.current }; else if (q.was === 'weg') spruch.current = { text: 'Zu lange gewartet', gut: false, ab: uhr.current };
      if (q.was === 'schluss') { t('pfiff'); const p = s.current.punkte; window.setTimeout(() => fertig.current(p), 900); }
    }
  }
  const tu = (a: Kassenaktion) => { if (!los || halt) return; const r = kassenTun(s.current, a); s.current = r.s; geschehen(r.was); male((q) => q + 1); };
  useEffect(() => {
    let [id, alt, seit] = [0, 0, 0];
    const lauf = (t: number) => {
      id = requestAnimationFrame(lauf); const dt = Math.min(0.1, (t - (alt || t)) / 1000); alt = t;
      const b = theke.current?.getBoundingClientRect(); const l = s.current.schlange;
      if (b) melde.current([l[1] ? zurKamera(l[1], 1.1) : null, l[0] ? zurKamera(l[0], 0) : null, l[2] ? zurKamera(l[2], 1.5) : null], [-0.62, 0, 0.62], b.top / window.innerHeight);
      if (halt || !los) return;
      uhr.current += dt; const r = kassenTakt(s.current, schicht, dt); s.current = r.s; geschehen(r.was); seit += dt; if (seit > 0.06) { seit = 0; male((q) => q + 1); }
    };
    id = requestAnimationFrame(lauf); return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [halt, los, schicht]);
  const z = s.current; const g = z.schlange[0]; const da = !!g && g.kommt <= 0.3 && g.geht === null; const geld = z.phase === 'geld' && da; const rest = Math.max(0, Math.ceil(schicht.dauer - z.uhr)); const sp = spruch.current && uhr.current - spruch.current.ab < 1.4 ? spruch.current : null;
  const druck = (tun: () => void) => ({ onPointerDown: (e: Zeiger) => { e.preventDefault(); tun(); }, onClick: (e: React.MouseEvent) => { if (e.detail === 0) tun(); }, style: { touchAction: 'none' } as const });
  const taste = 'grid min-h-0 place-items-center rounded-xl p-1 transition-transform active:scale-95';
  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <div className="absolute left-3 right-[4.6rem] top-[calc(env(safe-area-inset-top)+.75rem)] flex h-12 max-w-sm items-center justify-between gap-2 rounded-xl px-3.5 text-white" style={{ background: 'rgba(8,20,28,.72)' }}><span className="text-2xl font-black tabular-nums">{z.punkte}<span className="ml-1 text-sm font-bold text-white/80">P</span></span>{z.serie > 1 && <span className="text-lg font-black" style={{ color: '#ffd24a' }}>{z.serie}×</span>}<span className="text-xl font-black tabular-nums" style={{ color: rest <= 10 ? '#ff9a7a' : '#fff' }}>{rest ? `${rest} s` : 'Schluss'}</span></div>
      <div ref={theke} className="pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col items-center px-3" style={{ height: 'min(56%, 27rem)', background: 'linear-gradient(#8e2430 0 10px, #5a3420 10px, #3a2114)', paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))' }}>
        {/* Was der Gast will, steht genau auf der Kante der Theke. */}
        <div className="relative -mt-9 mb-2 w-full max-w-md md:max-w-2xl rounded-2xl bg-white px-4 pb-2 pt-1.5 text-center text-[#17232a]" style={{ boxShadow: '0 4px 14px rgba(0,0,0,.4)', minHeight: 62 }} aria-live="polite">
          <span className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rotate-45 bg-white" aria-hidden="true" />
          {da ? <><p className="text-xl font-black leading-tight">{geld ? (schicht.hilfe === 'nichts' ? `Hier sind ${g.gibt} Taler` : `Kostet ${g.summe}, ich gebe ${g.gibt}`) : wunschText(g, schicht.stuecke.length > 1)}</p>
            <p className="text-[15px] font-bold leading-tight" style={{ color: '#8e2430' }}>{geld ? (schicht.hilfe === 'alles' ? `Rückgeld: noch ${rueckgeld(g) - gelegt(z)}` : schicht.hilfe === "summe" ? "Wie viel gibst du zurück?" : 'Was kosten die Karten, was gibst du zurück?') : 'Tippe die Karten an'}</p>
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-black/15"><span className="block h-full rounded-full" style={{ width: `${100 - (g.wartet / g.geduld) * 100}%`, background: g.wartet / g.geduld > 0.65 ? '#d8412a' : '#3a9a5a' }} /></span></>
            : <p className="pt-2 text-lg font-black">{g?.froh ? 'Danke, bis nachher!' : z.vorbei ? 'Kasse zu, Vorhang auf!' : 'Der Nächste, bitte'}</p>}
        </div>
        <div className="flex h-14 w-full max-w-md md:max-w-2xl shrink-0 items-center gap-1 overflow-hidden rounded-xl px-2" style={{ background: 'rgba(0,0,0,.32)', boxShadow: 'inset 0 2px 8px rgba(0,0,0,.5)' }}>
          {geld ? <>{z.geld.length ? z.geld.map((w, i) => <Muenze key={i} wert={w} klein />) : <span className="px-2 font-semibold text-white/80">Leg das Rückgeld hierher</span>}{z.geld.length > 0 && <button type="button" className="ml-auto shrink-0 rounded-lg bg-white/20 px-3 font-black text-white" {...druck(() => tu({ art: 'leeren' }))} style={{ minHeight: 44, touchAction: 'none' }}>{schicht.hilfe === 'nichts' ? '' : `${gelegt(z)} · `}leeren</button>}</>
            : z.tablett.length ? z.tablett.map((q, i) => <button key={i} type="button" aria-label={`${KARTEN.find((k) => k.id === q.karte)!.name} zurücklegen`} {...druck(() => tu({ art: 'zurueck', platz: i }))}><Kartenbild stueck={q.stueck} karte={KARTEN.find((k) => k.id === q.karte)!} klein /></button>) : <span className="px-2 font-semibold text-white/80">Hier liegen die Karten</span>}
        </div>
        <div className="mt-2 flex min-h-0 w-full max-w-md md:max-w-2xl flex-1 flex-col gap-2">
          {geld ? <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2">{GELD.map((w) => <button key={w} type="button" aria-label={`${w} Taler`} className={taste} {...druck(() => tu({ art: 'geld', wert: w }))} style={{ touchAction: 'none', background: 'rgba(255,255,255,.1)' }}><Muenze wert={w} /></button>)}</div>
            : schicht.stuecke.map((st) => <div key={st} className="flex min-h-0 flex-1 flex-col"><p className="flex items-center gap-1.5 text-[15px] font-black leading-none text-white"><svg viewBox="0 0 22 20" className="size-5 rounded bg-[#fff6e0]" aria-hidden="true">{BILD[st]}</svg>{STUECKE[st].name}</p><div className="mt-1 grid min-h-0 flex-1 grid-cols-3 gap-2">{KARTEN.map((k) => <button key={k.id} type="button" aria-label={`${STUECKE[st].name}, ${k.name}, ${k.preis} Taler`} className={taste} {...druck(() => tu({ art: 'karte', stueck: st, karte: k.id }))} style={{ touchAction: 'none', background: 'rgba(255,255,255,.1)' }}><Kartenbild stueck={st} karte={k} /></button>)}</div></div>)}
        </div>
      </div>
      {sp && <p className="absolute inset-x-0 text-center font-black" style={{ bottom: 'calc(min(56%, 27rem) + 3.250rem)', fontSize: sp.gut ? 40 : 24, color: sp.gut ? '#ffe27a' : '#fff', textShadow: '0 2px 0 #17232a, 0 0 10px rgba(0,0,0,.8)', transform: ruhig ? undefined : `translateY(${-(uhr.current - sp.ab) * 26}px)` }}>{sp.text}</p>}
      {!los && <div className="pointer-events-auto absolute inset-0 grid place-items-center overflow-y-auto p-4" style={{ background: 'rgba(8,16,20,.55)' }}><div className="w-full max-w-sm rounded-2xl p-4 text-white" style={{ background: '#13242d', boxShadow: '0 12px 40px rgba(0,0,0,.5)' }}>
        <h2 className="text-2xl font-black">{schicht.name}</h2><ol className="mt-3 flex flex-col gap-2.5 text-[17px] font-semibold">{['Lies, welche Karten gewünscht sind, und tippe sie an.', schicht.stuecke.length > 1 ? 'Achtung: Heute laufen zwei Stücke!' : 'Oben auf dem Schild steht, was fehlt.', schicht.hilfe === 'nichts' ? 'Heute rechnest du selbst: was es kostet und was zurückgeht.' : 'Dann gib das Rückgeld heraus. Genau, nicht zu viel!', 'Ohne Fehler und schnell gibt es die meisten Punkte.'].map((t, i) => <li key={t} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full text-base font-black" style={{ background: '#ffb648', color: '#17232a' }}>{i + 1}</span><span>{t}</span></li>)}</ol>
        <button type="button" data-haupt="ja" className="mt-4 w-full rounded-xl text-xl font-black" style={{ minHeight: 56, background: '#ffb648', color: '#17232a', touchAction: 'manipulation' }} onClick={() => { klingt.current('pfiff'); setLos(true); }}>Kasse auf!</button></div></div>}
    </div>
  );
}
