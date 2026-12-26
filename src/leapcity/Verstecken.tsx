import { useEffect, useState, type ReactNode } from 'react';
import { versteckLage, versteckNeues, type FremdesVersteck, type VersteckLage, type VersteckSuche } from '../shell/konto';
import type { Stand } from './stand';
import { TARNUNGEN, TARN_IDS, VERSTECKREVIERE, VERSTECKSPIELE, revier, versteckLohn, type RevierId, type TarnId } from './versteck';

/** Eine Runde gegen Freunde: am selben Gerät abwechselnd, oder übers Konto. */
export type Freundesrunde =
  | { art: 'hier'; revier: RevierId; /** 0: Spieler 1 versteckt sich, 1: Spieler 2. */ runde: 0 | 1; sucht: boolean; /** Wie lange Spieler 2 und Spieler 1 gesucht haben, `null` = nicht gefunden. */ zeiten: (number | null)[] }
  | { art: 'netz'; revier: RevierId; sucht: boolean; id?: string; name?: string; /** Was dabei herauskam. */ satz?: string; fehler?: boolean; taler?: number };
export const FREUND_TALER = { hier: 40, gefunden: 40, nicht: 10, heil: 40, entdeckt: 15 } as const;
export const SUCHZEIT = 120;
const sek = (n: number) => `${n.toFixed(1).replace('.', ',')} Sekunden`;
const wann = (am: string) => { const h = (Date.now() - Date.parse(am)) / 3.6e6; return h < 1 ? 'gerade eben' : h < 24 ? `vor ${Math.round(h)} ${Math.round(h) === 1 ? 'Stunde' : 'Stunden'}` : `vor ${Math.round(h / 24)} ${Math.round(h / 24) === 1 ? 'Tag' : 'Tagen'}`; };

/** Die Umrisse der Verkleidungen. */
const BILD: Record<TarnId, ReactNode> = {
  busch: <><path d="M4 27c-3-5 0-9 3-9 0-6 5-9 9-8 4-4 11-2 11 4 5 1 6 9 2 13z" fill="#5fae4a" /><path d="M10 22l3-3 3 3 3-4 4 4" stroke="#2f6a28" strokeWidth="2" fill="none" /></>,
  kiste: <><path d="M4 6h24v22H4z" fill="#b98a55" /><path d="M4 11h24M4 23h24M7 11l18 12" stroke="#6b4a28" strokeWidth="2.500" fill="none" /></>,
  tonne: <><path d="M7 10h18l-2 19H9z" fill="#7d9a88" /><path d="M5 7h22v4H5zM13 3h6v3h-6z" fill="#c4d2c9" /><path d="M12 14v11M16 14v11M20 14v11" stroke="#46584e" strokeWidth="2" /></>,
  fass: <><path d="M9 3h14c4 9 4 17 0 26H9C5 20 5 12 9 3z" fill="#b98a55" /><path d="M7 9h18M6 16h20M7 23h18" stroke="#50555a" strokeWidth="2.500" /></>,
  kegel: <><path d="M14 3h4l7 23H7z" fill="#ff6a2c" /><path d="M12 11h8l2 6H10z" fill="#fff" /><path d="M3 26h26v4H3z" fill="#50555a" /></>,
  kuebel: <><path d="M6 18h20l-3 12H9z" fill="#c4744c" /><circle cx="10" cy="12" r="4.500" fill="#ff5f7d" /><circle cx="22" cy="12" r="4.500" fill="#b06ae0" /><circle cx="16" cy="8" r="4.500" fill="#ffc62f" /></>,
  schnee: <><circle cx="16" cy="22" r="8" fill="#fff" /><circle cx="16" cy="11" r="5.500" fill="#fff" /><path d="M10 5h12v2H10zM12 1h8v4h-8z" fill="#39424e" /><path d="M16 11l7 1-7 1.500z" fill="#ff8a1f" /></>,
  goethe: <><path d="M8 21h16v9H8z" fill="#cfcabd" /><path d="M7 21c1-5 5-6 9-6s8 1 9 6z" fill="#e6e2d6" /><path d="M11 8c0-7 10-7 10 0l1 6-3 1c0 3-6 3-6 0l-3-1z" fill="#e6e2d6" /><path d="M14 10h1M18 10h1" stroke="#7d786a" strokeWidth="2" /></>,
};
export const Tarnbild = ({ id, className }: { id: TarnId; className?: string }) => <svg viewBox="0 0 32 32" className={className} aria-hidden="true">{BILD[id]}</svg>;

const knopf = 'rounded-xl px-3 text-left font-bold leading-tight transition-transform active:scale-[.98] disabled:opacity-50';
const Gross = ({ children, onClick, stark, disabled }: { children: ReactNode; onClick: () => void; stark?: boolean; disabled?: boolean }) => <button type="button" disabled={disabled} data-haupt={stark ? 'ja' : undefined} className={`${knopf} w-full py-2 text-lg`} style={{ minHeight: 56, touchAction: 'manipulation', background: stark ? '#ffb648' : 'rgba(255,255,255,.14)', color: stark ? '#17232a' : '#fff' }} onClick={onClick}>{children}</button>;

export type Versteckseite = 'computer' | 'freunde' | 'tarnung';
/** Alles rund ums Verstecken auf einer Seite: gegen den Computer, gegen Freunde, und als was man sich verkleidet. */
export function Verstecken({ stand, angemeldet, seite, onSeite, onStand, onTon, onSpiel, onHier, onLegen, onSuchen, onNeues, onKonto }: {
  stand: Stand; angemeldet: boolean; seite: Versteckseite; onSeite: (s: Versteckseite) => void; onStand: (s: Stand) => void; onTon: (was: 'kauf' | 'knopf') => void;
  onSpiel: (id: string) => void; onHier: (r: RevierId) => void; onLegen: (r: RevierId) => void; onSuchen: (v: FremdesVersteck) => Promise<void>; /** Neue Ergebnisse am eigenen Versteck: Dafür gibt es Taler. */ onNeues: (l: VersteckSuche[]) => void; onKonto: () => void;
}) {
  const [ort, setOrt] = useState<RevierId>('markt');
  return (
    <>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/10 p-1" role="tablist">{([['computer', 'Computer'], ['freunde', 'Freunde'], ['tarnung', 'Verkleidung']] as const).map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={seite === id} className="rounded-lg text-[15px] font-black min-[430px]:text-lg" style={{ minHeight: 48, touchAction: 'manipulation', background: seite === id ? '#ffb648' : 'transparent', color: seite === id ? '#17232a' : '#fff' }} onClick={() => { onTon('knopf'); onSeite(id); }}>{n}</button>)}</div>
      {seite === 'computer' && <>
        <p className="text-white/85">Such die Kinder, oder versteck dich selbst. Hier gibt es die meisten Taler.</p>
        <ul className="flex flex-col gap-2">{VERSTECKSPIELE.map((q) => { const n = stand.wasser[q.id] ?? 0; const max = q.spiel.art === 'suchen' ? q.spiel.anzahl : q.spiel.dauer; return (
          <li key={q.id}><button type="button" className={`${knopf} flex w-full items-center gap-3 py-2.5`} style={{ minHeight: 68, touchAction: 'manipulation', background: 'rgba(255,255,255,.08)' }} onClick={() => onSpiel(q.id)}>
            <svg viewBox="0 0 32 32" className="size-10 shrink-0" fill="none" stroke={q.spiel.art === 'suchen' ? '#8fe3ff' : '#ffb648'} strokeWidth="3" strokeLinecap="round" aria-hidden="true">{q.spiel.art === 'suchen' ? <><circle cx="14" cy="14" r="8" /><path d="M20 20l8 8" /></> : <><path d="M3 16c6-10 20-10 26 0-6 10-20 10-26 0z" /><path d="M5 27L27 5" /></>}</svg>
            <span className="min-w-0 flex-1"><span className="block text-lg font-black">{q.name}</span><span className="block text-sm font-semibold text-white/80">{q.text}</span><span className="block text-sm font-bold text-[#ffb648]">bis {versteckLohn(q.spiel, max)} Taler</span></span>
            <span className="shrink-0 font-black" style={{ color: n ? '#ffd24a' : 'rgba(255,255,255,.55)' }} role="img" aria-label={`${n} von 3 Sternen`}>{'★'.repeat(n)}{'☆'.repeat(3 - n)}</span>
          </button></li>); })}</ul></>}
      {seite === 'freunde' && <>
        <h3 className="text-xl font-black">Wo spielt ihr?</h3>
        <div className="grid grid-cols-2 gap-2">{VERSTECKREVIERE.map((q) => <button key={q.id} type="button" aria-pressed={ort === q.id} className={knopf} style={{ minHeight: 48, touchAction: 'manipulation', background: ort === q.id ? 'rgba(255,182,72,.2)' : 'rgba(255,255,255,.08)', boxShadow: ort === q.id ? 'inset 0 0 0 2px #ffb648' : 'none' }} onClick={() => { onTon('knopf'); setOrt(q.id); }}>{ort === q.id ? '✓ ' : ''}{q.name}</button>)}</div>
        <section className="flex flex-col gap-2 rounded-xl bg-white/[.07] p-3"><h3 className="text-xl font-black">Zu zweit an diesem Gerät</h3><p className="text-[15px] leading-snug text-white/85">Einer versteckt Flo, dann wandert das Gerät weiter, und der andere sucht. Danach andersherum. Wer schneller findet, gewinnt.</p><Gross stark onClick={() => onHier(ort)}>Los geht es am {revier(ort).name}</Gross></section>
        <Netz angemeldet={angemeldet} ort={ort} onLegen={onLegen} onSuchen={onSuchen} onNeues={onNeues} onKonto={onKonto} /></>}
      {seite === 'tarnung' && <Tarnwahl stand={stand} onStand={onStand} onTon={onTon} />}
    </>
  );
}
function Netz({ angemeldet, ort, onLegen, onSuchen, onNeues, onKonto }: { angemeldet: boolean; ort: RevierId; onLegen: (r: RevierId) => void; onSuchen: (v: FremdesVersteck) => Promise<void>; onNeues: (l: VersteckSuche[]) => void; onKonto: () => void }) {
  const [lage, setLage] = useState<VersteckLage | null>(null); const [fehler, setFehler] = useState(''); const [holt, setHolt] = useState(false); const [mal, setMal] = useState(0);
  useEffect(() => {
    if (!angemeldet) return;
    let weg = false; setFehler('');
    versteckLage().then((l) => { if (!weg) setLage(l); }).catch((f: Error) => { if (!weg) setFehler(f.message); });
    // Auch wer die Seite gleich wieder schließt, bekommt seine Taler: Der Server gibt jedes Ergebnis nur einmal heraus.
    versteckNeues().then((l) => { if (l.length) onNeues(l); }).catch(() => {});
    return () => { weg = true; };
  }, [angemeldet, mal]); // eslint-disable-line react-hooks/exhaustive-deps
  const meins = lage?.meins;
  return (
    <section className="flex flex-col gap-2.5 rounded-xl bg-white/[.07] p-3">
      <h3 className="text-xl font-black">Übers Konto</h3>
      <p className="text-[15px] leading-snug text-white/85">Leg ein Versteck an. Deine Freunde suchen dich dann, wann sie wollen, jeder genau einmal. Ihr müsst nicht gleichzeitig spielen.</p>
      {!angemeldet ? <Gross onClick={onKonto}>Zum Anmelden</Gross> : <>
        <Gross stark onClick={() => onLegen(ort)}>{meins ? 'Neues Versteck' : 'Mein Versteck'} am {revier(ort).name}</Gross>
        {fehler && <div className="flex items-center gap-3"><p className="flex-1 font-semibold text-[#ffb09a]" role="alert">{fehler}</p><button type="button" className={`${knopf} bg-white/15`} style={{ minHeight: 48 }} onClick={() => setMal(mal + 1)}>Noch einmal</button></div>}
        {!lage && !fehler && <div className="schimmer h-16 rounded-xl" aria-label="Wird geladen" />}
        {meins && <div className="rounded-xl bg-white/[.07] p-3"><p className="font-black">Dein Versteck: {revier(meins.revier as RevierId).name}</p>{meins.sucher.length ? <ul className="mt-1 text-[15px]">{meins.sucher.map((q) => <li key={q.name} className="flex justify-between gap-3"><span className="font-semibold">{q.name}</span><span style={{ color: q.gefunden ? '#ffb09a' : '#8fe3a4' }}>{q.gefunden ? `gefunden nach ${sek(q.sekunden)}` : '✓ nicht gefunden'}</span></li>)}</ul> : <p className="text-[15px] text-white/85">Noch hat dich niemand gesucht.</p>}</div>}
        {lage && <><h4 className="mt-1 text-lg font-black">Wer hat sich versteckt?</h4>
          {lage.andere.length ? <ul className="flex flex-col gap-2">{lage.andere.map((q) => <li key={q.id} className="flex items-center gap-3 rounded-xl bg-white/[.07] p-3"><div className="min-w-0 flex-1"><p className="truncate text-lg font-black leading-tight">{q.name}</p><p className="text-sm text-white/80">{revier(q.revier as RevierId).name}, {wann(q.am)}</p></div>
            {q.gefunden === null ? <button type="button" disabled={holt} className="shrink-0 rounded-lg bg-[#ffb648] px-4 text-base font-black text-[#17232a] disabled:opacity-50" style={{ minHeight: 48, touchAction: 'manipulation' }} onClick={() => { setHolt(true); setFehler(''); onSuchen(q).catch((f: Error) => { setFehler(f.message); setHolt(false); }); }}>Suchen</button> : <span className="shrink-0 text-right text-sm font-bold" style={{ color: q.gefunden ? '#8fe3a4' : '#ffb09a' }}>{q.gefunden ? `✓ ${sek(q.sekunden!)}` : 'nicht gefunden'}</span>}</li>)}</ul> : <p className="text-[15px] text-white/85">Gerade niemand. Fang an, dann haben die anderen etwas zu suchen.</p>}</>}
      </>}
    </section>
  );
}
/** Auch im Laden: Verkleidungen kaufen und aussuchen. */
export function Tarnwahl({ stand, onStand, onTon }: { stand: Stand; onStand: (s: Stand) => void; onTon: (was: 'kauf' | 'knopf') => void }) {
  return <><p className="text-white/85">Du hast {stand.taler} Taler. Beim Verstecken tippst du auf TARNEN, dann steht da nur noch das hier.</p>
    <div className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-4">{TARN_IDS.map((id) => { const t = TARNUNGEN[id]; const hat = !t.preis || stand.tarnungen.includes(id); const an = stand.tarnung === id; return (
      <button key={id} type="button" disabled={!hat && stand.taler < t.preis} aria-pressed={an} className="flex flex-col items-center gap-1 rounded-xl p-2.5 text-center leading-tight disabled:opacity-50" style={{ touchAction: 'manipulation', background: an ? 'rgba(255,182,72,.16)' : 'rgba(255,255,255,.07)', boxShadow: an ? 'inset 0 0 0 2px #ffb648' : 'none' }}
        onClick={() => { if (hat) { onTon('knopf'); onStand({ ...stand, tarnung: id }); } else { onTon('kauf'); onStand({ ...stand, taler: stand.taler - t.preis, tarnungen: [...stand.tarnungen, id], tarnung: id }); } }}>
        <Tarnbild id={id} className="size-14" /><span className="font-bold">{t.name}</span><span className="text-sm font-semibold" style={{ color: an ? '#ffb648' : 'rgba(255,255,255,.8)' }}>{an ? '✓ gewählt' : hat ? 'Nehmen' : `${t.preis} Taler`}</span>
      </button>); })}</div></>;
}
/** Zwischen den Runden: weitergeben, wechseln, und am Ende, wer schneller war. */
export function Freundesseite({ runde, onSuchen, onVerstecken, onNochmal, onListe, onZurueck }: { runde: Freundesrunde; onSuchen: () => void; onVerstecken: () => void; onNochmal: () => void; onListe: () => void; onZurueck: () => void }) {
  if (runde.art === 'netz') return <><div className="py-3 text-center"><p className="text-3xl font-black">{runde.fehler ? 'Hat nicht geklappt' : runde.sucht ? (runde.name ?? '') : 'Du bist versteckt'}</p><p className="mt-2 text-lg leading-snug text-white/90" role="status">{runde.satz ?? 'Einen Augenblick …'}</p>{!!runde.taler && <p className="mt-2 text-xl font-black text-[#ffb648]">{runde.taler} Taler</p>}</div><Gross stark onClick={onListe}>Zu den anderen Verstecken</Gross><Gross onClick={onZurueck}>Zurück in die Stadt</Gross></>;
  const [versteckt, sucht] = runde.runde === 0 ? [1, 2] : [2, 1]; const z = runde.zeiten;
  const text = (n: number, t: number | null | undefined) => <li className="flex justify-between gap-3"><span className="font-bold">Spieler {n}</span><span>{t === null || t === undefined ? 'nicht gefunden' : sek(t)}</span></li>;
  if (z.length >= 2) { const [zwei, eins] = [z[0] ?? null, z[1] ?? null]; const sieger = zwei === null && eins === null ? 0 : zwei === null ? 1 : eins === null ? 2 : Math.abs(zwei - eins) < 0.05 ? 0 : eins < zwei ? 1 : 2;
    return <><div className="py-3 text-center"><p className="text-4xl font-black">{sieger ? `Spieler ${sieger} gewinnt!` : 'Unentschieden!'}</p><p className="mt-1 text-xl font-black text-[#ffb648]">{FREUND_TALER.hier} Taler</p></div><ul className="flex flex-col gap-1.5 rounded-xl bg-white/[.07] p-3 text-lg">{text(1, eins)}{text(2, zwei)}</ul><Gross stark onClick={onNochmal}>Noch eine Runde</Gross><Gross onClick={onZurueck}>Zurück in die Stadt</Gross></>; }
  if (runde.sucht) return <><div className="py-3 text-center"><p className="text-4xl font-black">Spieler {sucht} ist dran</p><p className="mt-2 text-lg leading-snug text-white/90">Spieler {versteckt} ist versteckt. Gib das Gerät weiter, und nicht verraten, wo! Zum Finden sind {SUCHZEIT} Sekunden Zeit.</p></div><Gross stark onClick={onSuchen}>Ich bin Spieler {sucht}: Suchen!</Gross></>;
  return <><div className="py-3 text-center"><p className="text-4xl font-black">Spieler {versteckt} versteckt sich</p>{z.length > 0 && <p className="mt-2 text-lg font-bold text-[#8fe3a4]">Spieler 2: {z[0] === null ? 'nicht gefunden' : `gefunden nach ${sek(z[0]!)}`}</p>}<p className="mt-2 text-lg leading-snug text-white/90">Spieler {sucht} schaut weg! 45 Sekunden Zeit, dann tippe auf HIER.</p></div><Gross stark onClick={onVerstecken}>Ich bin Spieler {versteckt}: Verstecken!</Gross></>;
}
