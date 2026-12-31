import { useState } from 'react';
import { HILFT, MENGE_MAX, fairFuer, herIst, tauschWert, tauschbar, uebrig, type Angebot, type HafenLage, type Nachbar } from './nachbarn';
import { notText } from './gefahr';
import { geldName, type Tribut, type Welt } from './logik';
import { ladungText, ueberfallHindernis } from './fehde';
import { INSELN } from './karte';
import { KNOPF, Tafel } from './Tafeln';
import { EPOCHEN, GEFRAGT, WARE, type Ware } from './waren';
import { Bild, WarenBild } from './Zeichen';

/** Die Inseln der Freunde: besuchen, schenken, tauschen, sich verbünden. Kennt kein Netz, alles geht über `tun`. */
export type WeltTun = { besuchen: (n: Nachbar) => void; schicken: (n: Nachbar, ware: Ware, menge: number, will?: Ware, willMenge?: number) => Promise<boolean>; antworten: (q: Angebot, ja: boolean) => void; bund: (n: Nachbar, ja: boolean) => void; angreifen: (n: Nachbar) => void; abziehen: (q: Tribut) => void; neu: () => void };

const Stueck = ({ k, m }: { k: Ware; m: number }) => <span className="inline-flex items-center gap-1 font-black tabular-nums"><WarenBild ware={k} gross={24} />{m} {WARE[k].name}</span>;
function Menge({ wert, max, setzen, name }: { wert: number; max: number; setzen: (n: number) => void; name: string }) {
  const knopf = (d: number, text: string) => <button type="button" aria-label={`${name}: ${d > 0 ? 'mehr' : 'weniger'}`} disabled={d > 0 ? wert >= max : wert <= 1} onClick={() => setzen(Math.max(1, Math.min(max, wert === 1 && d === 5 ? 5 : wert + d)))} className={`${KNOPF} size-11 bg-[#3b2a1a]/10 text-xl font-black`}>{text}</button>;
  return <span className="flex items-center gap-1.5">{knopf(-5, '−')}<span className="w-9 text-center text-xl font-black tabular-nums">{wert}</span>{knopf(5, '+')}</span>;
}
const Wahl = ({ waren, an, onWahl, zahl }: { waren: readonly Ware[]; an: Ware | null; onWahl: (k: Ware) => void; zahl?: (k: Ware) => number }) => (
  <div className="flex flex-wrap gap-1.5">{waren.map((k) => { const n = zahl?.(k); return <button key={k} type="button" aria-pressed={an === k} aria-label={WARE[k].name} disabled={n === 0} onClick={() => onWahl(k)} className="relative grid h-14 w-[3.250rem] touch-none place-items-center rounded-xl disabled:opacity-30" style={an === k ? { background: '#fff', boxShadow: 'inset 0 0 0 3px #2f7d5b' } : { background: 'rgba(59,42,26,.1)' }}><WarenBild ware={k} gross={27} />{n !== undefined && <span className="text-[11px] leading-none font-black tabular-nums">{n}</span>}</button>; })}</div>
);

/** Ein Schiff beladen: verschenken oder tauschen. */
function Ladung({ w, n, tun, onFertig, start }: { w: Welt; n: Nachbar; tun: WeltTun; onFertig: () => void; start?: { ware: Ware; menge: number } }) {
  const waren = tauschbar(w, n).slice().reverse();
  const [tausch, setTausch] = useState(false);
  const [gibt, setGibt] = useState<Ware | null>(start && uebrig(w, start.ware) > 0 ? start.ware : null);
  const [m, setM] = useState(start ? Math.max(1, Math.min(start.menge, uebrig(w, start.ware))) : 5);
  const [will, setWill] = useState<Ware | null>(null);
  const [wm, setWm] = useState(5);
  const [laeuft, setLaeuft] = useState(false);
  const max = gibt ? uebrig(w, gibt) : MENGE_MAX;
  const menge = Math.min(m, Math.max(1, max));
  const wert = gibt && will ? tauschWert(gibt, menge, will, wm) : 1;
  const los = async () => { if (!gibt || laeuft) return; setLaeuft(true); const gut = await tun.schicken(n, gibt, menge, tausch && will ? will : undefined, tausch && will ? wm : undefined); setLaeuft(false); if (gut) onFertig(); };
  const nimm = (k: Ware) => { setGibt(k); if (will === k) setWill(null); setM(Math.min(m, Math.max(1, uebrig(w, k)))); };
  const wuensch = (k: Ware) => { setWill(k); if (gibt) setWm(fairFuer(gibt, menge, k)); };
  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#3b2a1a]/10 p-1">{([[false, 'Verschenken'], [true, 'Tauschen']] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={tausch === k} onClick={() => setTausch(k)} className="touch-none rounded-xl py-2.5 text-sm font-extrabold" style={tausch === k ? { background: '#24405e', color: '#fff' } : undefined}>{t}</button>)}</div>
      <p className="mt-3 mb-1.5 flex min-h-11 items-center justify-between gap-2 text-sm font-extrabold">{tausch ? 'Du gibst' : 'Was soll aufs Schiff?'}{gibt && <Menge name="Menge" wert={menge} max={max} setzen={setM} />}</p>
      <Wahl waren={waren} an={gibt} onWahl={nimm} zahl={(k) => uebrig(w, k)} />
      {tausch && <><p className="mt-3 mb-1.5 flex min-h-11 items-center justify-between gap-2 text-sm font-extrabold">Dafür möchtest du{will && <Menge name="Gegenmenge" wert={wm} max={MENGE_MAX} setzen={setWm} />}</p><Wahl waren={waren.filter((k) => k !== gibt)} an={will} onWahl={wuensch} />
        {gibt && will && <p className="mt-2 text-sm font-bold">{wert < 0.75 ? 'Das ist sehr großzügig von dir.' : wert < 1.35 ? 'Das ist ein fairer Tausch.' : `Das ist viel verlangt. ${n.name} sagt vielleicht Nein.`}</p>}</>}
      <div className="mt-3 flex gap-2"><button type="button" onClick={onFertig} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Zurück</button>
        <button type="button" disabled={!gibt || (tausch && !will) || laeuft} onClick={() => void los()} className={`${KNOPF} flex flex-[1.800] items-center justify-center gap-2 bg-[#2f7d5b] p-3 text-base text-white`}><Bild art="schiff" gross={20} />{laeuft ? 'Legt ab …' : tausch ? 'Angebot schicken' : 'Losschicken'}</button></div>
    </div>
  );
}

/** Nach einem beendeten Bündnis: angreifen oder wieder Frieden schließen. */
function Streit({ w, n, tun }: { w: Welt; n: Nachbar; tun: WeltTun }) {
  const nein = ueberfallHindernis(w);
  const haelt = w.tribut.filter((q) => q.name === n.name);
  return (
    <section className="mt-3 rounded-2xl border-2 border-[#a8341f] bg-white/60 p-3">
      <h3 className="text-base font-black">Ihr habt Streit</h3>
      <p className="mt-0.5 text-sm leading-snug font-semibold">Ihr seid keine Verbündeten mehr. Jetzt darf jeder die Stadt des anderen angreifen.{haelt.length > 0 && ` Ihr haltet dort schon ${haelt.length === 1 ? 'eine Insel' : `${haelt.length} Inseln`}.`}</p>
      <button type="button" disabled={!!nein} onClick={() => tun.angreifen(n)} className={`${KNOPF} mt-2 flex w-full items-center justify-center gap-2 bg-[#a8341f] p-3 text-base text-white`}><Bild art="schiff" gross={22} />Angreifen</button>
      {nein && <p className="mt-1 text-sm font-bold text-[#a8341f]">{nein.grund}</p>}
      <p className="mt-3 text-sm leading-snug font-semibold">{n.friede === 'er' ? `${n.name} bietet Frieden an! Dann seid ihr wieder Verbündete, und jeder gibt zurück, was er besetzt hat.` : n.friede === 'ich' ? `Du hast Frieden angeboten. Jetzt muss ${n.name} noch Ja sagen.` : 'Oder ihr vertragt euch wieder:'}</p>
      <div className="mt-1.5 flex gap-2">{n.friede === 'er' && <button type="button" onClick={() => tun.bund(n, false)} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-2.5 text-sm`}>Nein, danke</button>}<button type="button" onClick={() => tun.bund(n, n.friede !== 'ich')} className={`${KNOPF} flex-[1.500] p-2.5 text-sm`} style={n.friede === 'ich' ? { background: 'rgba(59,42,26,.1)' } : { background: '#2f7d5b', color: '#fff' }}>{n.friede === 'er' ? 'Ja, Frieden!' : n.friede === 'ich' ? 'Doch nicht' : 'Frieden anbieten'}</button></div>
    </section>
  );
}

export function InselweltTafel({ w, lage, fehler, jetzt, wahl, tun, onZu }: { w: Welt; lage: HafenLage | null; fehler: string | null; jetzt: number; wahl?: string | null; tun: WeltTun; onZu: () => void }) {
  const [name, setName] = useState<string | null>(wahl ?? null);
  const [laden, setLaden] = useState<{ ware: Ware; menge: number } | true | null>(null);
  const [frei, setFrei] = useState(false);
  const n = lage?.nachbarn.find((q) => q.name === name);
  if (n && laden) return <Tafel titel={`Schiff an ${n.name}`} onZu={onZu}><Ladung w={w} n={n} tun={tun} start={laden === true ? undefined : laden} onFertig={() => setLaden(null)} /></Tafel>;
  if (n) {
    const h = n.not ? HILFT[n.not] : null;
    return (
      <Tafel titel={`Insel von ${n.name}`} onZu={onZu} kopf={<span className="rounded-xl bg-[#24405e] px-2 py-1 text-xs font-extrabold text-white">{EPOCHEN[n.epoche]!.jahr}</span>}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold"><span className="flex items-center gap-1"><Bild art="leute" gross={18} />{n.leute} Leute</span><span>{n.da ? 'Gerade online' : `Zuletzt gebaut: ${herIst(n.am, jetzt)}`}</span></p>
        {n.not && h && <div className="mt-2 rounded-2xl bg-[#a8341f] p-3 text-white"><p className="text-base leading-snug font-extrabold">{notText(n.not, n.epoche).name} bei {n.name}</p><p className="text-sm font-semibold">{h.sagt}</p><button type="button" disabled={uebrig(w, h.ware) < 1} onClick={() => setLaden({ ware: h.ware, menge: h.menge })} className={`${KNOPF} mt-2 flex w-full items-center justify-center gap-2 bg-white p-2.5 text-base text-[#3b2a1a]`}>Helfen: <Stueck k={h.ware} m={Math.min(h.menge, Math.max(1, uebrig(w, h.ware)))} /></button></div>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => tun.besuchen(n)} className={`${KNOPF} flex flex-col items-center gap-1 bg-[#e2ad3b] p-3 text-base`}><Bild art="schiff" gross={26} />Hinfahren</button>
          <button type="button" onClick={() => setLaden(true)} className={`${KNOPF} flex flex-col items-center gap-1 bg-[#24405e] p-3 text-base text-white`}><Bild art="handel" gross={26} />Schenken, tauschen</button>
        </div>
        {n.bund === 'streit' ? <Streit w={w} n={n} tun={tun} /> : <section className="mt-3 rounded-2xl bg-white/60 p-3">
          <h3 className="flex items-center gap-1.5 text-base font-black"><span style={{ color: '#a8472c' }}><Bild art="herz" gross={18} /></span>{n.bund === 'bund' ? `${n.name} und du seid verbündet` : 'Verbündet sein'}</h3>
          <p className="mt-0.5 text-sm leading-snug font-semibold">{n.bund === 'bund' ? 'Kommen Räuber zu dir, schickt die Insel ein Schiff und spritzt mit. Umgekehrt genauso.' : n.bund === 'gefragt' ? `Du hast gefragt. Jetzt muss ${n.name} noch Ja sagen.` : n.bund === 'fragt' ? `${n.name} möchte sich mit dir verbünden!` : 'Verbündete helfen einander gegen Räuber. Beide müssen Ja sagen.'}</p>
          {n.bund === 'bund' ? <button type="button" onClick={() => { if (!frei) setFrei(true); else { setFrei(false); tun.bund(n, false); } }} className={`${KNOPF} mt-2 w-full p-2.5 text-sm`} style={frei ? { background: '#c9402e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{frei ? 'Ja, wirklich beenden' : 'Bündnis beenden'}</button>
            : <div className="mt-2 flex gap-2">{n.bund === 'fragt' && <button type="button" onClick={() => tun.bund(n, false)} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-2.5 text-sm`}>Nein, danke</button>}<button type="button" onClick={() => tun.bund(n, n.bund !== 'gefragt')} className={`${KNOPF} flex-[1.500] bg-[#2f7d5b] p-2.5 text-sm text-white`} style={n.bund === 'gefragt' ? { background: 'rgba(59,42,26,.1)', color: '#3b2a1a' } : undefined}>{n.bund === 'fragt' ? 'Ja, wir sind Verbündete!' : n.bund === 'gefragt' ? 'Frage zurücknehmen' : 'Fragen'}</button></div>}
          {n.bund === 'bund' && frei && <p className="mt-2 text-sm leading-snug font-bold text-[#a8341f]">Danach könnt ihr einander angreifen: Lager ausrauben oder die ganze Stadt besetzen. Das gilt für beide!</p>}
        </section>}
        <button type="button" onClick={() => setName(null)} className={`${KNOPF} mt-3 w-full bg-[#3b2a1a]/10 p-3 text-base`}>Alle Inseln</button>
      </Tafel>
    );
  }
  return (
    <Tafel titel="Inselwelt" onZu={onZu} kopf={<button type="button" onClick={tun.neu} className={`${KNOPF} h-11 bg-[#3b2a1a]/10 px-3 text-sm`}>Neu laden</button>}>
      {fehler && <p className="mb-2 rounded-2xl bg-[#a8341f] p-3 text-sm font-bold text-white">{fehler}</p>}
      {!lage && !fehler && <div className="flex flex-col gap-2" aria-label="Wird geladen">{[0, 1, 2].map((i) => <span key={i} className="schimmer block h-16 rounded-2xl" />)}</div>}
      {lage?.angebote.map((q) => { const hat = uebrig(w, q.will) >= q.willMenge; return (
        <section key={q.id} className="mb-2 rounded-2xl border-2 border-[#e2ad3b] bg-white/70 p-3"><p className="text-base leading-snug font-extrabold">{q.name} will tauschen</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold">Du bekommst <Stueck k={q.ware} m={q.menge} /> und gibst <Stueck k={q.will} m={q.willMenge} /></p>
          <div className="mt-2 flex gap-2"><button type="button" onClick={() => tun.antworten(q, false)} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-2.5 text-sm`}>Nein, danke</button><button type="button" disabled={!hat} onClick={() => tun.antworten(q, true)} className={`${KNOPF} flex-[1.500] bg-[#2f7d5b] p-2.5 text-sm text-white`}>{hat ? 'Tauschen!' : `Zu wenig ${WARE[q.will].name}`}</button></div></section>); })}
      {lage && !lage.nachbarn.length && <p className="rounded-2xl bg-white/70 p-3 text-base leading-snug font-semibold">Noch wohnt hier niemand außer dir. Sobald ein Freund mit seinem eigenen Konto eine Stadt gründet, taucht seine Insel hier auf.</p>}
      <ul className="grid gap-2 sm:grid-cols-2">{lage?.nachbarn.map((q) => <li key={q.name}><button type="button" onClick={() => setName(q.name)} className={`${KNOPF} flex w-full items-center gap-3 bg-white/70 p-2.5 text-left`}>
        <span className="grid size-12 shrink-0 place-items-center rounded-full text-white" style={{ background: ['#8a6a3f', '#b0563f', '#4f8a5a', '#a87a3a', '#7a5a4a', '#3f7fa5', '#5a4fa8'][q.epoche + 2] }}><Insel gross={34} /></span>
        <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-base leading-tight"><span className="truncate">{q.name}</span>{q.bund === 'bund' && <span style={{ color: '#a8472c' }}><Bild art="herz" gross={15} /></span>}{q.bund === 'streit' && <span className="rounded-md bg-[#a8341f] px-1.5 text-xs font-black text-white">Streit</span>}</span><span className="block text-xs font-bold opacity-80">{EPOCHEN[q.epoche]!.jahr} · {q.leute} Leute · {q.da ? 'online' : herIst(q.am, jetzt)}</span>
          {(q.not || q.bund === 'fragt' || q.friede === 'er') && <span className="mt-0.5 block text-xs font-black text-[#a8341f]">{q.not ? `Braucht Hilfe: ${notText(q.not, q.epoche).name}` : q.friede === 'er' ? 'Bietet Frieden an' : 'Möchte sich verbünden'}</span>}</span></button></li>)}</ul>
      {!!w.tribut.length && <section className="mt-3"><h3 className="text-sm font-black">Von euch besetzt</h3><ul className="mt-1 flex flex-col gap-1">{w.tribut.map((q) => <li key={`${q.name}${q.insel}`} className="flex items-center gap-2 rounded-xl bg-white/50 px-2.5 py-1.5 text-sm font-bold"><span className="min-w-0 flex-1">{q.insel === 0 ? `Stadt von ${q.name}` : `${INSELN[q.insel]!.name} von ${q.name}`}<span className="block text-xs font-semibold">Jede Minute: {ladungText(q, geldName(w), 3) || 'nichts'}</span></span><button type="button" onClick={() => tun.abziehen(q)} className={`${KNOPF} min-h-11 bg-[#3b2a1a]/10 px-3 text-xs`}>Zurückgeben</button></li>)}</ul></section>}
      {!!lage?.meine.length && <section className="mt-3"><h3 className="text-sm font-black">Deine offenen Angebote</h3><ul className="mt-1 flex flex-col gap-1">{lage.meine.map((q) => <li key={q.id} className="flex items-center gap-2 rounded-xl bg-white/50 px-2.5 py-1.5 text-sm font-bold"><span className="min-w-0 flex-1">{q.name}: {q.menge} {WARE[q.ware].name} gegen {q.willMenge} {WARE[q.will].name}</span><button type="button" onClick={() => tun.antworten(q, false)} className={`${KNOPF} min-h-11 bg-[#3b2a1a]/10 px-3 text-xs`}>Zurückholen</button></li>)}</ul></section>}
      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm font-semibold">Im Zeitalter {EPOCHEN[w.epoche]!.jahr} ist gefragt: {GEFRAGT[w.epoche]!.map((k) => <span key={k} className="inline-flex items-center gap-1 font-extrabold"><WarenBild ware={k} gross={20} />{WARE[k].name}</span>)}</p>
    </Tafel>
  );
}
export const Insel = ({ gross = 24 }: { gross?: number }) => <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0"><path d="M2 18q10-7 20 0z" fill="#f0d99a" /><path d="M12 15q-1-6 1-9" stroke="#8a5a34" strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M13 6q-6-3-8 2 4-2 8-2zM13 6q5-4 8 1-4-1-8-1zM13 6q-2 2-2 6 3-2 2-6z" fill="#6fc07a" /><path d="M1 20q3-2 5.500 0t5.500 0 5.500 0 5.500 0" stroke="#bfe4f2" strokeWidth="1.700" fill="none" strokeLinecap="round" /></svg>;
