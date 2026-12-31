import { useState } from 'react';
import { GEMACH, HELFER_JE_FREUND, INSELKRAFT, KANN, REIHE, SORTEN, beuteText, erobert, festung, inselHindernis, mannschaftMax, mutVon, naechsteInsel, vorschlag, wachenZahl, zahlVon, zugHindernis, zugKosten, ZEITLIMIT, trocken, type Beute, type Gefecht, type Sorte, type Strand, type Trupp } from './eroberung';
import { INSELN } from './karte';
import { geldName, type Welt } from './logik';
import { KNOPF, Preis, Tafel } from './Tafeln';
import { Bild } from './Zeichen';

/** Alles zum Lesen und Drücken rund um Krähes Inseln: aussuchen, Mannschaft zusammenstellen, befehlen, Ergebnis. */
const F: Record<Sorte, string> = { spritzer: '#2f74b8', schild: '#8a6a3f', laeufer: '#b5562a' };
export function Sortenbild({ s, gross = 30 }: { s: Sorte; gross?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={gross} height={gross} aria-hidden="true" className="shrink-0">
      <circle cx="13" cy="7.500" r="4.200" fill="#f0c39c" /><path d="M8.800 6.500q.4-4 4.200-4t4.200 4z" fill={F[s]} /><path d="M7 21q0-8.500 6-8.500t6 8.500l-1 3.500H8z" fill={F[s]} />
      {s === 'spritzer' && <><path d="M12 16.500h9l1-1.200h4v4h-4l-1-1.200h-9z" fill="#d9a441" stroke="#5a3a1c" strokeWidth=".8" /><path d="M27.500 17.300q2.500-1 3.500 1M27.500 15.500q2-2.600 3.500-1.800" stroke="#6fd0f2" strokeWidth="1.600" fill="none" strokeLinecap="round" /><path d="M9.500 24.500V30M16 24.500V30" stroke="#3b2a1a" strokeWidth="2.600" strokeLinecap="round" /></>}
      {s === 'schild' && <><path d="M9.500 24.500V30M15 24.500V30" stroke="#3b2a1a" strokeWidth="2.600" strokeLinecap="round" /><path d="M14.500 10.500q7-1 13 0 0 11-6.500 16-6.500-5-6.500-16z" fill="#f6efdc" stroke="#5a3a1c" strokeWidth="1.200" /><path d="M16.700 12.300q4.300-.6 8.600 0-.2 8-4.300 11.500-4.100-3.500-4.300-11.500z" fill="#2f74b8" /><path d="M17.500 16.500q1.700-1.600 3.500 0t3.500 0" stroke="#fff" strokeWidth="1.500" fill="none" strokeLinecap="round" /></>}
      {s === 'laeufer' && <><path d="M10 24l-4.500 3.500M15.500 23.500l4.500 2 1 4" stroke="#3b2a1a" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d="M7.500 15.500L3 18M18 15l4.500 3 3-3" stroke={F.laeufer} strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d="M1.500 10h4M.5 13.500h4" stroke="#8a7a5a" strokeWidth="1.600" strokeLinecap="round" /></>}
    </svg>
  );
}
export const Bombenbild = ({ gross = 26 }: { gross?: number }) => <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0"><path d="M10 3.500h4l-1 3h-2z" fill="#3f93c4" /><path d="M12 6q7.500 4 7.500 9.500a7.500 7 0 01-15 0Q4.500 10 12 6z" fill="#6fd0f2" stroke="#2f6f94" strokeWidth="1.200" /><path d="M8 15.500q.3 3 3 3.700" stroke="#fff" strokeWidth="1.700" fill="none" strokeLinecap="round" /></svg>;
export const Kraehenbild = ({ gross = 30 }: { gross?: number }) => <svg viewBox="0 0 32 32" width={gross} height={gross} aria-hidden="true" className="shrink-0"><rect x="1" y="1" width="30" height="30" rx="8" fill="#4a3468" /><path d="M16 9q3 0 3 2.500l3 .6-2.800 1L19.500 15 29 12q-1 7-9 8l-2 5h-4l-2-5q-8-1-9-8l9.500 3 .5-3.500Q13 9 16 9z" fill="#f2c23c" /><circle cx="16.800" cy="11.300" r=".8" fill="#2a2433" /></svg>;
const Staerke = ({ k }: { k: number }) => <span className="inline-flex gap-0.5" aria-label={`Stärke ${k} von 4`}>{[1, 2, 3, 4].map((i) => <span key={i} className="block h-3 w-2 rounded-[2px]" style={{ background: i <= k ? '#6a4a8f' : 'rgba(59,42,26,.18)', height: 6 + i * 3 }} />)}</span>;

/** Wer mitkommt: drei Zeilen mit Plus und Minus. */
export function Truppwahl({ t, max, setzen }: { t: Trupp; max: number; setzen: (t: Trupp) => void }) {
  const n = zahlVon(t);
  const stell = (s: Sorte, d: number) => setzen({ ...t, [s]: Math.max(0, t[s] + d) });
  return (
    <>
      <h3 className="mt-3 flex items-center justify-between text-sm font-black">Wer kommt mit?<span className="tabular-nums">{n} von {max}</span></h3>
      <ul className="mt-1.5 flex flex-col gap-1.5">{SORTEN.map((s) => <li key={s} className="flex items-center gap-2 rounded-2xl bg-white/60 p-2">
        <Sortenbild s={s} gross={38} /><span className="min-w-0 flex-1"><span className="block text-base max-[350px]:text-[13px] leading-tight font-black">{KANN[s].name}</span><span className="block text-xs max-[350px]:hidden leading-snug font-semibold">{KANN[s].sagt}</span></span>
        <button type="button" aria-label={`Ein ${KANN[s].einer} weniger`} disabled={t[s] < 1} onClick={() => stell(s, -1)} className={`${KNOPF} size-11 shrink-0 bg-[#3b2a1a]/10 text-xl font-black`}>−</button><span className="w-6 text-center text-lg font-black tabular-nums">{t[s]}</span><button type="button" aria-label={`Ein ${KANN[s].einer} mehr`} disabled={n >= max} onClick={() => stell(s, 1)} className={`${KNOPF} size-11 shrink-0 bg-[#3b2a1a]/10 text-xl font-black`}>+</button>
      </li>)}</ul>
    </>
  );
}
export const Beistand = ({ w }: { w: Welt }) => { const mut = mutVon(w); return w.freunde.length > 0 || mut > 0 ? <p className="mt-2 flex items-center gap-1.5 text-sm font-bold"><span style={{ color: '#a8472c' }}><Bild art="herz" gross={16} /></span>{[w.freunde.length ? `${w.freunde.slice(0, 2).join(' und ')} ${w.freunde.length > 1 ? 'schicken' : 'schickt'} ${w.freunde.length * HELFER_JE_FREUND} Leute mit` : '', mut ? 'Gute Laune macht alle mutiger' : ''].filter(Boolean).join('. ')}.</p> : null; };
export const Strandwahl = ({ straende, strand, onWahl }: { straende: readonly Strand[]; strand: number; onWahl: (i: number) => void }) => (
  <>
    <h3 className="mt-3 text-sm font-black">Wo landet ihr?</h3>
    <div className="mt-1.5 grid grid-cols-2 gap-2">{straende.map((r, i) => <button key={r.name} type="button" aria-pressed={strand === i} onClick={() => onWahl(i)} className={`${KNOPF} p-2.5 text-left`} style={strand === i ? { background: '#24405e', color: '#fff' } : { background: 'rgba(255,255,255,.6)' }}><span className="block text-sm leading-tight font-black">{r.name}</span><span className="block text-xs leading-snug font-semibold">{r.sagt}</span></button>)}</div>
  </>
);

export function Eroberungstafel({ w, start, onZeigen, onLos, onZu }: { w: Welt; start?: number; onZeigen: (insel: number, strand?: number) => void; onLos: (insel: number, strand: number, t: Trupp) => void; onZu: () => void }) {
  const [wahl, setWahl] = useState<number | undefined>(start);
  const [strand, setStrand] = useState(0);
  const max = mannschaftMax(w);
  const [t, setT] = useState<Trupp>(() => vorschlag(max));
  if (wahl === undefined || erobert(w, wahl)) {
    const jetzt = naechsteInsel(w);
    return (
      <Tafel titel="Krähes Inseln" onZu={onZu}>
        <p className="flex items-start gap-3 rounded-2xl bg-white/60 p-3 text-[15px] leading-snug font-semibold"><Kraehenbild gross={44} />{jetzt === undefined ? 'Alle vier Inseln gehören euch. Käpt’n Krähe angelt jetzt lieber.' : 'Käpt’n Krähe hat vier Inseln besetzt. Holt seine Fahnen vom Mast! Gespritzt wird nur mit Wasser: Wer nass ist, muss sich erst abtrocknen.'}</p>
        <ul className="mt-3 flex flex-col gap-2">{REIHE.map((i) => { const [q, nein, da] = [INSELN[i]!, inselHindernis(w, i), erobert(w, i)]; return (
          <li key={i}><button type="button" onClick={() => { if (da) onZeigen(i); else { setWahl(i); setStrand(0); onZeigen(i); } }} className={`${KNOPF} flex w-full items-center gap-3 p-3 text-left`} style={{ background: da ? '#d9ecd2' : 'rgba(255,255,255,.7)', opacity: nein && !da ? 0.72 : 1 }}>
            {da ? <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#2f7d5b] text-white"><Bild art="haken" gross={24} /></span> : <Kraehenbild gross={44} />}
            <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-base leading-tight">{q.name}{!da && <Staerke k={q.kraehe!} />}</span><span className="block text-sm leading-snug font-semibold">{da ? INSELKRAFT[q.kraehe!] : nein ? nein.grund : `Bringt euch: ${INSELKRAFT[q.kraehe!]}`}</span></span>
          </button></li>); })}</ul>
      </Tafel>
    );
  }
  const q = INSELN[wahl]!;
  const f = festung(wahl);
  const hier = inselHindernis(w, wahl);
  const nein = zugHindernis(w, wahl, t);
  const preis = zugKosten(w, t);
  return (
    <Tafel titel={q.name} onZu={onZu} kopf={<Staerke k={q.kraehe!} />}>
      <p className="text-[15px] leading-snug font-semibold">{q.sagt}. Hier warten {wachenZahl(q.kraehe!, w.schwere)} Wachen{q.kraehe === 4 ? ', ' : ' und '}{f.tuerme.length === 1 ? 'ein Wasserturm' : `${f.tuerme.length} Wassertürme`}{q.kraehe === 4 ? ' und Käpt’n Krähe selbst' : ''}.</p>
      {hier ? <p className="mt-3 rounded-2xl bg-white/60 p-3 text-base font-extrabold">{hier.grund}.</p> : <>
        <Truppwahl t={t} max={max} setzen={setT} />
        <Beistand w={w} />
        <Strandwahl straende={f.straende} strand={strand} onWahl={(i) => { setStrand(i); onZeigen(wahl, i); }} />
        {nein && <p className="mt-2 text-sm font-bold text-[#a8341f]">{nein.grund}</p>}
        <div className="sticky -bottom-4 z-10 -mx-4 mt-2 flex gap-2 bg-[#efe2c0] px-4 pt-2 pb-3"><button type="button" onClick={() => setWahl(undefined)} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Zurück</button>
          <button type="button" disabled={!!nein} onClick={() => onLos(wahl, strand, t)} className={`${KNOPF} flex flex-[2] flex-col items-center justify-center gap-0.5 bg-[#e2ad3b] p-2 text-base`}><span className="flex items-center gap-2"><Bild art="schiff" gross={20} />Leinen los!</span><Preis w={w} insel={0} gold={preis.gold} braucht={preis.braucht} klein /></button></div>
        <p className="mt-1 text-xs leading-snug font-semibold">Verlieren kostet nur den Proviant. Wer trocken heimkommt, bringt seine Ausrüstung wieder mit.</p></>}
      {hier && <button type="button" onClick={() => setWahl(undefined)} className={`${KNOPF} mt-3 w-full bg-[#3b2a1a]/10 p-3 text-base`}>Alle Inseln</button>}
    </Tafel>
  );
}

const GLAS = 'rounded-2xl border border-white/20 bg-[#12283a]/85 text-white shadow-lg';
/** Was gerade zu tun ist, in einem Satz. */
export function satz(g: Gefecht): string {
  const stadt = g.gegen;
  if (stadt && g.phase === 'fahrt') return stadt.art === 'frei' ? 'Holt euch eure Stadt zurück!' : `Kurs auf ${g.insel === 0 ? `die Stadt von ${stadt.name}` : `die ${INSELN[g.insel]!.name}`}`;
  if (stadt && g.phase === 'gewonnen') return stadt.art === 'frei' ? 'Ihr seid wieder frei!' : 'Die Fahne gehört euch!';
  if (g.phase === 'fahrt') return `Kurs auf die ${INSELN[g.insel]!.name}`;
  if (g.phase === 'gewonnen') return `Die ${INSELN[g.insel]!.name} gehört euch!`;
  if (g.phase === 'verloren') return 'Zurück zum Schiff!';
  const wach = g.wachen.filter((q) => !q.raus);
  if (g.fahne.bei !== null) return 'Ihr habt die Fahne! Deckt den Träger bis zum Schiff.';
  if (!g.fahne.amMast) return 'Die Fahne liegt am Boden. Schnell hin!';
  if (g.fahne.unten > 0.01) return 'Die Fahne kommt herunter. Bleibt am Mast!';
  const nah = wach.filter((q) => Math.hypot(q.x - g.f.mast.x, q.y - g.f.mast.y) < 2.1).length;
  if (!nah && g.zeit > 6) return g.leute.some((p) => p.sorte === 'laeufer' && !p.raus) ? 'Der Mast ist frei. Läufer zur Fahne!' : 'Der Mast ist frei. Schnell zur Fahne!';
  if (g.zeit < 9) return 'Tippe auf die Insel: Dorthin gehen deine Leute.';
  return g.tuerme.some((t) => t.zu < 1) && wach.length < g.wachen.length * 0.6 ? 'Läufer drehen Wassertürme schnell zu.' : `Macht die Wachen nass, noch ${wach.length}`;
}
export function Gefechtsleiste({ g, wer, zielt, onWer, onBombe, onHeim }: { g: Gefecht; wer: Sorte | 'alle'; zielt: boolean; onWer: (s: Sorte | 'alle') => void; onBombe: () => void; onHeim: () => void }) {
  const [sicher, setSicher] = useState(false);
  const da = (s: Sorte) => g.leute.filter((p) => p.sorte === s);
  const fit = (s: Sorte) => da(s).filter((p) => !p.raus).length;
  const rest = Math.max(0, Math.ceil((ZEITLIMIT - g.zeit) / GEMACH));
  const kampf = g.phase === 'kampf';
  const knopf = (k: Sorte | 'alle', name: string, zahl: number) => { const an = wer === k && !zielt; return <button key={k} type="button" aria-pressed={an} disabled={!kampf || !zahl} onPointerDown={(e) => { e.preventDefault(); onWer(k); }} onClick={(e) => { if (e.detail === 0) onWer(k); }} className={`${KNOPF} flex h-[4.250rem] flex-col items-center justify-center gap-0 text-xs shadow-lg`} style={an ? { background: '#ffd35c', color: '#3b2a1a', boxShadow: '0 0 0 3px #fff' } : { background: '#12283a', color: '#fff' }}>{k === 'alle' ? <Bild art="leute" gross={28} /> : <Sortenbild s={k} gross={32} />}<span className="leading-tight">{name} {zahl}</span></button>; };
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1.5 px-2 pt-[max(.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <button type="button" disabled={!kampf} onClick={() => { if (sicher) onHeim(); else { setSicher(true); window.setTimeout(() => setSicher(false), 3000); } }} className={`${GLAS} pointer-events-auto h-12 shrink-0 touch-none px-3 text-sm font-extrabold disabled:opacity-60`} style={sicher ? { background: '#c9402e' } : undefined}>{sicher ? 'Wirklich umkehren?' : 'Umkehren'}</button>
          <p aria-live="polite" className={`${GLAS} flex h-12 min-w-0 flex-1 items-center justify-center px-2.5 text-center text-sm leading-tight font-extrabold`}>{zielt ? 'Wohin soll die Wasserbombe?' : satz(g)}</p>
          {kampf && rest < 100 && <span className={`${GLAS} grid h-12 shrink-0 place-items-center px-2.5 text-sm font-black tabular-nums`} style={rest < 30 ? { background: '#c9402e' } : undefined} aria-label={`Noch ${rest} Sekunden`}>{rest}</span>}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center px-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
        <div className="grid w-full max-w-lg grid-cols-5 gap-1.5">
          {knopf('alle', 'Alle', g.leute.filter((p) => !p.raus).length)}{SORTEN.map((s) => knopf(s, s === 'schild' ? 'Schilde' : KANN[s].name, fit(s)))}
          <button type="button" aria-pressed={zielt} disabled={!kampf || !g.vorrat} onPointerDown={(e) => { e.preventDefault(); onBombe(); }} onClick={(e) => { if (e.detail === 0) onBombe(); }} className={`${KNOPF} flex h-[4.250rem] flex-col items-center justify-center text-xs shadow-lg`} style={zielt ? { background: '#8fdcf2', color: '#12283a', boxShadow: '0 0 0 3px #fff' } : { background: '#1f5a7a', color: '#fff' }}><Bombenbild gross={30} /><span className="leading-tight">Bombe {g.vorrat}</span></button>
        </div>
      </div>
    </>
  );
}
export function Ergebnistafel({ w, g, beute, onNochmal, onZu }: { w: Welt; g: Gefecht; beute: Beute | null; onNochmal: () => void; onZu: () => void }) {
  const q = INSELN[g.insel]!;
  const [n, alle] = [trocken(g), g.leute.filter((p) => !p.hilft).length];
  const rat = g.warum === 'heim' ? 'Ihr seid umgekehrt. Das ist klug, wenn es nicht gut läuft.' : g.warum === 'zeit' ? 'Es wurde dunkel, und ihr musstet zurück. Schickt die Läufer früher zur Fahne.' : g.tuerme.every((t) => t.zu < 1) ? 'Alle sind durchnässt. Die Türme haben die ganze Zeit gespritzt: Lasst sie von Läufern zudrehen.' : !g.leute.some((p) => p.sorte === 'schild') ? 'Alle sind durchnässt. Nimm ein paar Schildträger mit, sie gehen voraus.' : 'Alle sind durchnässt. Lass die Schilde vorgehen und die Spritzer dahinter stehen bleiben: Wer läuft, spritzt nicht.';
  return (
    <Tafel titel={beute ? 'Gewonnen!' : 'Diesmal nicht'} onZu={onZu}>
      {beute ? <>
        <p className="text-base leading-snug font-semibold">Die {q.name} gehört euch! Krähes Leute rudern davon, und dort steht jetzt euer Kontor. Ihr könnt dort bauen.</p>
        <ul className="mt-3 flex flex-col gap-2 text-base font-extrabold"><li className="rounded-2xl bg-[#d9ecd2] p-3">Ab jetzt: {INSELKRAFT[q.kraehe!]}</li><li className="rounded-2xl bg-white/60 p-3">In den Kisten lag: {beuteText(beute, geldName(w))}</li><li className="rounded-2xl bg-white/60 p-3">{n === alle ? 'Alle sind trocken geblieben!' : `Trocken geblieben: ${n} von ${alle}`}</li></ul>
      </> : <p className="text-base leading-snug font-semibold">{rat} Zu Hause ist alles in Ordnung, es fehlt nur der Proviant.</p>}
      <div className="mt-4 flex gap-2">{!beute && <button type="button" onClick={onNochmal} className={`${KNOPF} flex-1 bg-[#e2ad3b] p-3 text-base`}>Noch einmal</button>}<button type="button" onClick={onZu} className={`${KNOPF} flex-1 p-3 text-base`} style={beute ? { background: '#2f7d5b', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{beute ? 'Hurra!' : 'Nach Hause'}</button></div>
    </Tafel>
  );
}
