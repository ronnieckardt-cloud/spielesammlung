import { LOHN, SEITE, gemischt, seitenVon, type Seite } from './wissen';
import { FLICKEN, STUFE, notHilfe, notText, type Schwere } from './gefahr';
import { useState, type ReactNode } from 'react';
import { WUNDERKRAFT } from './laune';
import { INSELN } from './karte';
import { aufgabe, kapitelNr, kapitelVon, wohin, type Wohin } from './aufgaben';
import { bittePerlen, bitteText } from './bitten';
import { bilanz, herstellerVon, ratschlag, type Rat } from './rat';
import { MAX_SCHIFFE, MAX_TAUSCH, TAUSCH_REST, anfangSetzen, aufruestPreis, beduerfnisse, bereit, beweglich, deckel, epocheHindernis, epocheReif, fleiss, coinKurs, geldName, marktlage, naechsteEpoche, neuesteZeit, tauschRechnen, freigeschaltet, gefragt, handelMenge, kaufPreis, kosten, laderaum, liefert, saft, schiffPreis, verkaufPreis, veraltet, wuensche, type Abgeleitet, type Bau, type Regel, type Schiff, type Tausch, type Welt } from './logik';
import { BAU, EPOCHEN, GEFRAGT, HAENDE, STUFEN, URWAREN, ZEITEN, gibtGeld, hausName, WARE, WAREN, WUNDER, bekannteWaren, nameVon, sagtVon, type Art, type Epoche, type Lager, type Ware } from './waren';
import { Bild, Jule, WarenBild } from './Zeichen';

/** Alles, was sich von unten hereinschiebt. Kennt nur die Welt und meldet Wünsche zurück. */
export const KNOPF = 'druckbar touch-none rounded-2xl font-extrabold select-none disabled:opacity-40';
/** Ohne `onZu` gibt es kein Kreuz: Hier muss man sich entscheiden. */
export function Tafel({ titel, onZu, kopf, children }: { titel: string; onZu?: () => void; kopf?: ReactNode; children: ReactNode }) {
  return (
    <section role="dialog" aria-label={titel} className="rein-von-unten pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto flex max-h-[68%] w-full max-w-2xl flex-col rounded-t-3xl border-t-2 border-[#e2ad3b] text-[#3b2a1a] shadow-[0_-10px_40px_rgba(0,0,0,.45)]" style={{ background: 'linear-gradient(180deg,#fbf3df,#ecdcb6)' }}>
      <header className="flex items-center gap-2 px-4 pt-3 pb-2">
        <h2 className="min-w-0 flex-1 truncate text-xl font-black">{titel}</h2>{kopf}
        {onZu && <button type="button" onClick={onZu} aria-label="Schließen" className={`${KNOPF} grid size-11 place-items-center bg-[#3b2a1a]/10`}><Bild art="kreuz" gross={18} /></button>}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
    </section>
  );
}
/** Waren, die in dieser Stadt eine Rolle spielen. Felle und Krüge von früher stehen nur da, solange noch welche übrig sind. */
const warenHier = (w: Welt) => WAREN.filter((k) => bekannteWaren(w.epoche).includes(k) || (w.epoche >= 0 && URWAREN.includes(k) && w.lager.some((l) => l && l[k] >= 1)));
/** Was es zur Belohnung gibt: Münzen, und davor Bernstein. */
export function Lohn({ w, gold, perlen, gross = 18 }: { w: Welt; gold: number; perlen: number; gross?: number }) { return gibtGeld(w.epoche) ? <span className="inline-flex items-center gap-0.5"><Bild art="gold" gross={gross} />+{gold}</span> : <span className="inline-flex items-center gap-0.5"><WarenBild ware="bernstein" gross={gross + 2} />+{perlen}</span>; }
export function Preis({ w, insel, gold, braucht = {}, klein }: { w: Welt; insel: number; gold: number; braucht?: Lager; klein?: boolean }) {
  const teil = (k: string, bild: ReactNode, will: number, hat: number) => <span key={k} className={`inline-flex items-center gap-0.5 rounded-lg px-1 ${hat < will ? 'bg-[#c9402e] text-white' : ''}`}>{bild}{will}</span>;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-0.5 gap-y-0.5 font-bold tabular-nums ${klein ? 'text-xs' : 'text-sm'}`}>
      {gold > 0 && gibtGeld(w.epoche) && teil('gold', <Bild art="gold" gross={klein ? 14 : 18} />, gold, w.gold)}
      {(Object.entries(braucht) as [Ware, number][]).map(([k, m]) => teil(k, <WarenBild ware={k} gross={klein ? 15 : 19} />, m, Math.floor(w.lager[insel]?.[k] ?? 0)))}
    </span>
  );
}

const GRUPPEN = [['wohnen', 'Stadt'], ['waren', 'Betriebe'], ['schoen', 'Schönes']] as const;
export function BauTafel({ w, insel, bilder, onWahl, onZu, zeig }: { w: Welt; insel: number; bilder: Partial<Record<Art, string>>; onWahl: (a: Art) => void; onZu: () => void; zeig?: Art }) {
  const [gruppe, setGruppe] = useState(zeig ? BAU[zeig].gruppe : 'wohnen');
  const arten = (Object.keys(BAU) as Art[]).filter((q) => BAU[q].gruppe === gruppe && (BAU[q].epoche ?? 0) <= w.epoche + 1 && (BAU[q].bis ?? 4) >= w.epoche && !(BAU[q].einmal && w.bauten.some((b) => b.art === q))).sort((p, q) => (BAU[q].epoche ?? 0) - (BAU[p].epoche ?? 0));
  // Neues zuerst, aber was erst im nächsten Zeitalter kommt, ganz hinten.
  arten.sort((p, q) => Number((BAU[p].epoche ?? 0) > w.epoche) - Number((BAU[q].epoche ?? 0) > w.epoche));
  return (
    <Tafel titel="Bauen" onZu={onZu}>
      <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#3b2a1a]/10 p-1">
        {GRUPPEN.map(([k, n]) => <button key={k} type="button" onClick={() => setGruppe(k)} aria-pressed={gruppe === k} className="touch-none rounded-xl py-2 text-sm font-extrabold" style={gruppe === k ? { background: '#24405e', color: '#fff' } : undefined}>{n}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {arten.map((k) => {
          const q = BAU[k];
          const offen = freigeschaltet(w, k);
          const wo = k === 'kontor' ? 0 : insel;
          return (
            <button key={k} type="button" disabled={!offen} onClick={() => onWahl(k)} className="druckbar relative flex flex-col items-center rounded-2xl border-2 bg-white/60 p-2 text-center" style={{ borderColor: zeig === k ? '#e2ad3b' : 'transparent', opacity: offen ? 1 : 0.6 }}>
              {k === 'weg' ? <span className="grid h-20 place-items-center text-[#8d7d62]"><Bild art="weg" gross={52} /></span> : bilder[k] && <img src={bilder[k]} alt="" className={`h-20 ${offen ? '' : 'opacity-40 grayscale'}`} />}
              <span className="text-sm leading-tight font-black">{nameVon(k, w.epoche)}</span>
              {offen ? <Preis w={w} insel={wo} gold={q.gold} braucht={q.braucht} klein /> : <span className="flex items-center gap-1 text-xs font-bold"><Bild art="schloss" gross={13} />{(q.epoche ?? 0) > w.epoche ? `Zeitalter ${EPOCHEN[q.epoche!]!.jahr}` : `ab ${q.ab!.leute} ${STUFEN[q.ab!.stufe]!.name}`}</span>}
              <span className="mt-0.5 text-[11px] leading-snug opacity-80">{sagtVon(k, w.epoche)}</span>
            </button>
          );
        })}
      </div>
    </Tafel>
  );
}

export function LagerTafel({ w, a, insel, onInsel, onZu }: { w: Welt; a: Abgeleitet; insel: number; onInsel: (i: number) => void; onZu: () => void }) {
  const l = w.lager[insel] ?? w.lager[0]!;
  const platz = deckel(w, insel);
  const je = bilanz(w, a, w.lager[insel] ? insel : 0);
  return (
    <Tafel titel="Lager" onZu={onZu}>
      <div className="mb-3 flex flex-wrap gap-1.5">{INSELN.map((q, i) => w.lager[i] && <button key={q.name} type="button" onClick={() => onInsel(i)} aria-pressed={i === insel} className="touch-none rounded-xl bg-[#3b2a1a]/10 px-3 py-2 text-sm font-extrabold" style={i === insel ? { background: '#24405e', color: '#fff' } : undefined}>{q.kurz}</button>)}</div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {warenHier(w).map((k) => (
          <li key={k} className="flex items-center gap-2"><WarenBild ware={k} gross={28} /><span className="min-w-0 flex-1"><span className="flex justify-between text-sm font-bold"><span className="truncate">{WARE[k].name}</span><span className="tabular-nums">{Math.floor(l[k])}</span></span>
            {Math.abs(je[k] ?? 0) >= 0.1 && <span className="block text-right text-[11px] leading-none font-bold tabular-nums" style={{ color: je[k]! < 0 ? '#b8341f' : '#2f7d5b' }}>{je[k]! < 0 ? '▼' : '▲'} {Math.abs(je[k]!).toFixed(1).replace('.', ',')} je Minute</span>}
            <span className="block h-1.5 overflow-hidden rounded-full bg-[#3b2a1a]/15"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (l[k] / platz) * 100)}%`, background: l[k] >= platz - 1 ? '#c9402e' : '#2f7d5b' }} /></span></span></li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-semibold opacity-75">Der Pfeil zeigt, ob es mehr oder weniger wird. Platz für {platz} je Ware. {nameVon('markt', w.epoche)}{w.epoche > -2 && ` und ${nameVon('speicher', w.epoche)}`} schaffen mehr.</p>
      {!gibtGeld(w.epoche) ? <p className="mt-1 text-xs font-semibold opacity-75">Steuern gibt es noch nicht. Jeder Betrieb braucht {HAENDE} Leute: {Math.floor(w.haende.da)} Hände sind da, {w.haende.will} werden gebraucht.</p> : <p className="mt-1 text-xs font-semibold opacity-75">Steuern +{Math.round(w.einnahmen)} · Kosten −{Math.round(w.ausgaben)} in der Minute</p>}
    </Tafel>
  );
}

/** Steinzeit: Ware gegen Ware. Bis zu drei Tausche, die der Händler bei jedem Besuch macht. */
function TauschTafel({ w, onTausch, onZu }: { w: Welt; onTausch: (t: Tausch[]) => void; onZu: () => void }) {
  const [gibt, setGibt] = useState<Ware | null>(null);
  const [nimmt, setNimmt] = useState<Ware | null>(null);
  const waren = bekannteWaren(w.epoche);
  const probe = gibt && nimmt ? { gibt, nimmt } : null;
  const wahl = (an: Ware | null, tu: (k: Ware) => void, ohne: Ware | null, zahl: boolean) => <div className="grid grid-cols-4 gap-1.5">{waren.filter((k) => k !== ohne && (zahl || k !== 'bernstein')).map((k) => <button key={k} type="button" aria-pressed={an === k} aria-label={WARE[k].name} onClick={() => tu(k)} className="relative flex touch-none flex-col items-center rounded-xl px-1 py-1.5 text-xs font-extrabold" style={an === k ? { background: '#fff', boxShadow: 'inset 0 0 0 3px #2f7d5b' } : { background: 'rgba(59,42,26,.1)' }}><WarenBild ware={k} gross={26} />{WARE[k].name}{zahl && <span className="opacity-60 tabular-nums">{Math.floor(w.lager[0]![k])}</span>}{zahl && gefragt(w, k) && <span className="absolute top-1 right-1 text-[#a8472c]"><Bild art="herz" gross={13} /></span>}</button>)}</div>;
  /** Wie viel für zehn Stück herauskommt: So sieht man den Kurs, auch wenn das Lager gerade leer ist. */
  const fuerZehn = (t: Tausch) => Math.max(0.1, (verkaufPreis(w, t.gibt) * 10) / kaufPreis(w, t.nimmt)).toFixed(1).replace('.', ',').replace(',0', '');
  const zeile = (t: Tausch, was: ReactNode) => { const q = tauschRechnen(w, t); return <div className="flex items-center gap-2 rounded-2xl bg-white/60 p-2.5 text-base font-black tabular-nums"><WarenBild ware={t.gibt} gross={28} />10<Bild art="handel" gross={20} /><WarenBild ware={t.nimmt} gross={28} />{fuerZehn(t)}<span className="min-w-0 flex-1 text-xs leading-snug font-bold opacity-75">{q ? `Heute: ${q.gibt} gegen ${q.nimmt}` : w.lager[0]![t.gibt] <= TAUSCH_REST + 1 ? `Erst ab ${TAUSCH_REST + 2} Stück im Lager` : 'Gerade kein Platz im Lager'}</span>{was}</div>; };
  return (
    <Tafel titel="Tauschen" onZu={onZu} kopf={<span className="text-xs font-bold opacity-75">{w.haendler.da ? 'Der Händler ist da!' : `Händler in ${Math.ceil(w.haendler.zeit)} s`}</span>}>
      <p className="mb-2 text-sm font-semibold">Geld gibt es noch nicht. Sag einmal, was du hergibst und was du dafür willst, dann tauscht der Händler bei jedem Besuch. Für Waren mit Herz gibt er am meisten.</p>
      {w.tausch.length > 0 && <ul className="mb-3 flex flex-col gap-1.5">{w.tausch.map((t, i) => <li key={`${t.gibt}-${t.nimmt}`}>{zeile(t, <button type="button" aria-label="Diesen Tausch beenden" onClick={() => onTausch(w.tausch.filter((_, j) => j !== i))} className={`${KNOPF} grid size-10 shrink-0 place-items-center bg-[#3b2a1a]/10`}><Bild art="kreuz" gross={15} /></button>)}</li>)}</ul>}
      {w.tausch.length < MAX_TAUSCH ? <section className="rounded-2xl border-2 border-[#e2ad3b] p-2.5">
        <h3 className="mb-1.5 text-sm font-black">Das geben wir her</h3>{wahl(gibt, (k) => { setGibt(k); if (nimmt === k) setNimmt(null); }, null, true)}
        <h3 className="mt-3 mb-1.5 text-sm font-black">Das wollen wir dafür</h3>{wahl(nimmt, setNimmt, gibt, false)}
        {probe && <div className="mt-2">{zeile(probe, null)}</div>}
        <button type="button" disabled={!probe || w.tausch.some((t) => t.gibt === gibt)} onClick={() => { if (probe) onTausch([...w.tausch, probe]); setGibt(null); setNimmt(null); }} className={`${KNOPF} mt-2 w-full bg-[#2f7d5b] p-3 text-base text-white`}>{gibt && w.tausch.some((t) => t.gibt === gibt) ? `${WARE[gibt].name} tauschst du schon` : 'Abgemacht!'}</button>
      </section> : <p className="text-sm font-semibold opacity-80">Mehr als {MAX_TAUSCH} Tausche kann sich der Händler nicht merken.</p>}
    </Tafel>
  );
}

export function HandelTafel({ w, onRegel, onTausch, onZu }: { w: Welt; onRegel: (k: Ware, r: Regel | undefined) => void; onTausch: (t: Tausch[]) => void; onZu: () => void }) {
  if (!gibtGeld(w.epoche)) return <TauschTafel w={w} onTausch={onTausch} onZu={onZu} />;
  return (
    <Tafel titel="Handel" onZu={onZu} kopf={<span className="text-xs font-bold opacity-75">{w.haendler.da ? 'Der Händler ist da!' : `Händler in ${Math.ceil(w.haendler.zeit)} s`}</span>}>
      <p className="mb-2 text-xs font-semibold opacity-80">Sag einmal, was der Händler tun soll. Er macht es bei jedem Besuch, höchstens {handelMenge(w)} Stück je Ware. Wer oft dasselbe verkauft, bekommt weniger dafür. Waren mit Herz sind gerade in Mode und bringen mehr.</p>
      {w.epoche === 3 && <p className="mb-2 flex items-center gap-2 rounded-2xl bg-[#24405e] p-2.5 text-sm font-bold text-white"><Bild art="gold" gross={24} /><span className="min-w-0 flex-1">Der Kurs der {geldName(w)} schwankt. {coinKurs(w) > 1.02 ? 'Gerade gut zum Verkaufen.' : coinKurs(w) < 0.98 ? 'Gerade gut zum Einkaufen.' : ''}</span><span className="text-base font-black tabular-nums">{coinKurs(w) >= 1 ? '▲' : '▼'} {Math.round(coinKurs(w) * 100)} %</span></p>}
      <ul className="flex flex-col gap-1.5">
        {warenHier(w).reverse().sort((p, q) => Number(gefragt(w, q)) - Number(gefragt(w, p))).map((k) => {
          const r = w.regeln[k];
          const knopf = (art: Regel['art'], text: string, farbe: string) => <button type="button" aria-pressed={r?.art === art} onClick={() => onRegel(k, r?.art === art ? undefined : { art, grenze: r?.grenze ?? 20 })} className="touch-none rounded-xl bg-[#3b2a1a]/10 px-2 py-1.5 text-xs font-extrabold" style={r?.art === art ? { background: farbe, color: '#fff' } : undefined}>{text}</button>;
          return (
            <li key={k} className="rounded-2xl bg-white/55 px-2 py-1.5">
              <div className="flex items-center gap-2"><WarenBild ware={k} gross={26} /><span className="min-w-0 flex-1 truncate text-sm font-bold">{WARE[k].name} <span className="opacity-60">({Math.floor(w.lager[0]![k])})</span></span>{gefragt(w, k) && <span className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#a8472c] px-1.5 py-0.5 text-[11px] font-black text-white"><Bild art="herz" gross={11} /><span className="max-[430px]:sr-only">gefragt</span></span>}{Math.abs(marktlage(w, k) - 1) > 0.07 && <span className="shrink-0 text-xs font-black" style={{ color: marktlage(w, k) > 1 ? '#2f7d5b' : '#b8341f' }}>{marktlage(w, k) > 1 ? '▲ teuer' : '▼ billig'}</span>}
                {knopf('verkauf', `Verkauf +${verkaufPreis(w, k)}`, '#2f7d5b')}{knopf('kauf', `Kauf −${kaufPreis(w, k)}`, '#a8472c')}</div>
              {r && <div className="mt-1.5 flex items-center justify-end gap-2 text-sm font-bold"><span>{r.art === 'verkauf' ? 'Behalte mindestens' : 'Kaufe, bis ich habe'}</span>
                <button type="button" aria-label="weniger" onClick={() => onRegel(k, { ...r, grenze: Math.max(0, r.grenze - 5) })} className="size-10 touch-none rounded-xl bg-[#3b2a1a]/10 text-xl font-black">−</button><span className="w-8 text-center text-lg font-black tabular-nums">{r.grenze}</span>
                <button type="button" aria-label="mehr" onClick={() => onRegel(k, { ...r, grenze: Math.min(200, r.grenze + 5) })} className="size-10 touch-none rounded-xl bg-[#3b2a1a]/10 text-xl font-black">+</button></div>}
            </li>
          );
        })}
      </ul>
    </Tafel>
  );
}

export function SchiffTafel({ w, onKaufen, onLinie, onZu }: { w: Welt; onKaufen: () => void; onLinie: (s: Schiff, neu: Partial<Schiff>) => void; onZu: () => void }) {
  const ziele = INSELN.map((q, i) => ({ q, i })).filter(({ i }) => i > 0 && w.lager[i]);
  const p = schiffPreis(w.schiffe.length);
  const waren = (s: Schiff, feld: 'hin' | 'zurueck', text: string) => (
    <div className="mt-2"><p className="text-xs font-extrabold opacity-80">{text}</p>
      <div className="mt-1 flex flex-wrap gap-1">{warenHier(w).map((k) => { const an = s[feld].includes(k); return <button key={k} type="button" aria-pressed={an} aria-label={WARE[k].name} onClick={() => onLinie(s, { [feld]: an ? s[feld].filter((q) => q !== k) : [...s[feld], k] })} className="relative grid size-10 touch-none place-items-center rounded-xl" style={an ? { background: '#fff', boxShadow: 'inset 0 0 0 2.500px #2f7d5b' } : { background: 'rgba(59,42,26,.1)', opacity: 0.75 }}><WarenBild ware={k} gross={24} />{an && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-[#2f7d5b] text-white"><Bild art="haken" gross={10} /></span>}</button>; })}</div></div>
  );
  return (
    <Tafel titel="Schiffe" onZu={onZu}>
      {!ziele.length && <p className="mb-3 rounded-2xl bg-white/55 p-3 text-sm font-semibold">Noch gibt es kein Ziel. Bau zuerst ein Kontor auf einer anderen Insel: Schieb die Karte dorthin oder tippe oben auf ihren Namen.</p>}
      <ul className="flex flex-col gap-3">
        {w.schiffe.map((s) => (
          <li key={s.name} className="rounded-2xl bg-white/55 p-3">
            <div className="flex items-center gap-2"><span className="text-[#24405e]"><Bild art="schiff" gross={26} /></span><span className="flex-1 text-base font-black">{s.name}</span>
              <button type="button" disabled={s.nach < 1 || (!s.hin.length && !s.zurueck.length)} onClick={() => onLinie(s, { laeuft: !s.laeuft })} className="touch-none rounded-xl px-3 py-2 text-sm font-extrabold text-white disabled:opacity-40" style={{ background: s.laeuft ? '#a8472c' : '#2f7d5b' }}>{s.laeuft ? 'Anhalten' : 'Losfahren'}</button></div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-bold">Heimat ⇄ {ziele.map(({ q, i }) => <button key={i} type="button" aria-pressed={s.nach === i} onClick={() => onLinie(s, { nach: i })} className="touch-none rounded-xl bg-[#3b2a1a]/10 px-3 py-1.5" style={s.nach === i ? { background: '#24405e', color: '#fff' } : undefined}>{q.kurz}</button>)}</div>
            {s.nach > 0 && <>{waren(s, 'hin', `Hinbringen nach ${INSELN[s.nach]!.kurz}`)}{waren(s, 'zurueck', 'Mit nach Hause nehmen')}</>}
          </li>
        ))}
      </ul>
      {w.schiffe.length < MAX_SCHIFFE && <button type="button" onClick={onKaufen} disabled={!!kosten(w, 0, p.gold, p.braucht)} className={`${KNOPF} mt-3 flex w-full items-center justify-center gap-3 bg-[#e2ad3b] p-3 text-base`}>Schiff kaufen <Preis w={w} insel={0} gold={p.gold} braucht={p.braucht} /></button>}
      <p className="mt-2 text-xs font-semibold opacity-75">Ein Schiff trägt {laderaum(w)} Waren und teilt den Platz gerecht auf.</p>
    </Tafel>
  );
}

export function AufgabenTafel({ w, a, onZeigen, onRat, onZu }: { w: Welt; a: Abgeleitet; onZeigen: (q: Wohin) => void; onRat: (r: Rat) => void; onZu: () => void }) {
  const k = kapitelVon(w);
  const q = aufgabe(w);
  const [ist, soll] = q?.stand(w, a) ?? [1, 1];
  const rat = w.zeit > 30 ? ratschlag(w, a) : null;
  const ziel = wohin(w, a);
  return (
    <Tafel titel={`Kapitel ${kapitelNr(w, w.epoche)}: ${EPOCHEN[w.epoche]!.name}`} onZu={onZu}>
      <div className="mb-3 flex items-start gap-3"><Jule gross={64} e={w.epoche} /><p className="relative flex-1 rounded-2xl rounded-tl-none bg-white/75 p-3 text-[15px] leading-snug font-semibold"><span className="block text-xs font-extrabold opacity-60">{k.jule}</span>{!q ? k.ende : w.schritt === 0 ? k.anfang : q.sagt}</p></div>
      {q ? (
        <section className="rounded-2xl border-2 border-[#e2ad3b] bg-white/55 p-3">
          <p className="text-xs font-extrabold opacity-70">Aufgabe {w.schritt + 1} von {k.aufgaben.length}</p>
          <h3 className="text-lg leading-tight font-black">{q.titel}</h3>
          {w.schritt === 0 && <p className="mt-1 text-[15px] leading-snug font-semibold">{q.sagt}</p>}
          <div className="mt-2.5 h-3.5 overflow-hidden rounded-full bg-[#3b2a1a]/15"><span className="block h-full rounded-full bg-[#2f7d5b]" style={{ width: `${(ist / soll) * 100}%` }} /></div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-bold"><span className="flex-1 whitespace-nowrap">{ist} von {soll}</span>Lohn: {q.gold > 0 && <span className="inline-flex items-center gap-0.5"><Bild art="gold" gross={18} />{q.gold}</span>}{(Object.entries(q.lohn ?? {}) as [Ware, number][]).map(([n, m]) => <span key={n} className="inline-flex items-center gap-0.5"><WarenBild ware={n} gross={18} />{m}</span>)}</div>
          {ziel && <button type="button" onClick={() => onZeigen(ziel)} className={`${KNOPF} mt-2.5 w-full bg-[#24405e] p-3 text-base text-white`}>{ziel.text}</button>}
        </section>
      ) : w.epoche === 4 ? <p className="text-base font-semibold">Alle Kapitel sind geschafft! Deine Stadt darf jetzt weiterwachsen, so schön und so groß du willst.</p> : null}
      {rat && <section className="mt-3 flex items-center gap-2.5 rounded-2xl bg-[#24405e]/12 p-2.5"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#24405e] text-lg font-black text-white">!</span><p className="min-w-0 flex-1 text-sm leading-snug font-semibold"><span className="block text-xs font-extrabold opacity-60">Das fehlt gerade am meisten</span>{rat.sagt}</p>{(rat.bau || rat.haus || rat.tafel) && <button type="button" onClick={() => onRat(rat)} className={`${KNOPF} shrink-0 bg-[#24405e] px-3 py-2.5 text-sm text-white`}>Zeigen</button>}</section>}
      <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Aufgaben dieses Kapitels">{k.aufgaben.map((r, i) => <li key={r.titel} title={r.titel} className="grid size-7 place-items-center rounded-full text-xs font-black" style={i < w.schritt ? { background: '#2f7d5b', color: '#fff' } : i === w.schritt ? { background: '#e2ad3b' } : { background: 'rgba(59,42,26,.12)', opacity: 0.7 }}>{i < w.schritt ? <Bild art="haken" gross={13} /> : i + 1}</li>)}</ol>
    </Tafel>
  );
}

/** Jemand aus der Stadt bittet um etwas. Ablehnen kostet nichts. */
export function BitteTafel({ w, onGeben, onNein, onZu }: { w: Welt; onGeben: () => void; onNein: () => void; onZu: () => void }) {
  const [t, q] = [bitteText(w), w.bitte];
  if (!t || !q) return null;
  const da = Math.floor(w.lager[0]![q.ware]);
  return (
    <Tafel titel={`${t.wer} braucht Hilfe`} onZu={onZu}>
      <p className="rounded-2xl bg-white/70 p-3 text-base leading-snug font-semibold">„{t.sagt}“</p>
      <div className="mt-3 flex items-center justify-between gap-2 text-base font-extrabold"><span className="flex items-center gap-1.5"><WarenBild ware={q.ware} gross={30} />{q.menge} {WARE[q.ware].name} <span className="text-sm font-bold opacity-70">(du hast {da})</span></span><Lohn w={w} gold={q.gold} perlen={bittePerlen(w)} gross={22} /></div>
      <div className="mt-3 flex gap-2"><button type="button" onClick={onNein} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Diesmal nicht</button><button type="button" disabled={da < q.menge} onClick={onGeben} className={`${KNOPF} flex-[1.600] bg-[#2f7d5b] p-3 text-base text-white`}>{da < q.menge ? 'Noch nicht genug' : 'Hier, bitte!'}</button></div>
    </Tafel>
  );
}

/** Was gerade los ist, was man dagegen tun kann und was beim nächsten Mal hilft. */
export function NotTafel({ w, onHelfen, onHin, onTurm, onZu }: { w: Welt; onHelfen: () => void; onHin: () => void; onTurm: () => void; onZu: () => void }) {
  const q = w.not;
  if (!q) return null;
  const t = notText(q.art, w.epoche);
  const h = notHilfe(w);
  const kommt = q.kommt > 0;
  const n = h && kosten(w, 0, h.gold ?? 0, h.braucht);
  const wohin = q.art === 'raub' || (q.art === 'feuer' && !kommt);
  const turm = (q.art === 'raub' || q.art === 'feuer') && freigeschaltet(w, 'wachturm');
  return (
    <Tafel titel={t.name} onZu={onZu} kopf={<span className="rounded-xl px-2 py-1 text-xs font-extrabold text-white" style={{ background: kommt ? '#b57a16' : '#a8341f' }}>{kommt ? `kommt in ${Math.ceil(q.kommt)} s` : q.art === 'raub' ? 'jetzt' : `noch ${Math.ceil(q.rest)} s`}</span>}>
      <p className="rounded-2xl bg-white/70 p-3 text-base leading-snug font-semibold">{kommt ? t.warnt : t.da}</p>
      {h && !kommt && <button type="button" disabled={!!n} onClick={onHelfen} className={`${KNOPF} mt-3 flex w-full flex-wrap items-center justify-center gap-2 bg-[#e2ad3b] p-3 text-base`}>{h.knopf} <Preis w={w} insel={0} gold={h.gold ?? 0} braucht={h.braucht} klein /></button>}
      <div className="mt-2 flex gap-2">{wohin && <button type="button" onClick={onHin} className={`${KNOPF} flex-1 bg-[#24405e] p-3 text-base text-white`}>Zeig mir, wo</button>}{turm && <button type="button" onClick={onTurm} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Wachturm bauen</button>}</div>
      <p className="mt-3 flex items-start gap-2 text-sm font-semibold"><Jule gross={34} e={w.epoche} /><span className="pt-1.5">{t.tipp}</span></p>
    </Tafel>
  );
}

const STUFENFARBE = ['#2f7d5b', '#24405e', '#8d3f30'];
/** Drei Karten. Beim ersten Mal wählt man damit seine Stadt, später stellt man sie um. */
export function StufeTafel({ w, onWahl, onZu }: { w: Welt; onWahl: (s: Schwere) => void; onZu?: () => void }) {
  const neu = w.zeit < 1;
  const [, malen] = useState(0);
  return (
    <Tafel titel={neu ? 'Wie soll es losgehen?' : 'Schwierigkeit'} onZu={onZu ?? (() => onWahl(w.schwere))}>
      {neu && <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#3b2a1a]/10 p-1">{([[-2, 'Ab der Steinzeit', 'Alle sieben Zeitalter'], [0, 'Ab 1500', 'Gleich mit Gold und Kontor']] as const).map(([e, t, u]) => <button key={e} type="button" aria-pressed={w.anfang === e} onClick={() => { anfangSetzen(w, e); malen((n) => n + 1); }} className="touch-none rounded-xl px-1 py-2.5 text-[15px] leading-tight font-black" style={w.anfang === e ? { background: '#24405e', color: '#fff' } : undefined}>{t}<span className="block text-xs font-bold opacity-80">{u}</span></button>)}</div>}
      <div className="flex flex-col gap-2">{([0, 1, 2] as const).map((s) => { const q = STUFE[s]; const an = !neu && w.schwere === s; return (
        <button key={s} type="button" aria-pressed={an} onClick={() => onWahl(s)} className={`${KNOPF} p-3 text-left text-white`} style={{ background: STUFENFARBE[s], boxShadow: an ? 'inset 0 0 0 4px #ffd35c' : undefined }}>
          <span className="flex items-center gap-2 text-lg"><span className="flex">{Array.from({ length: s + 1 }, (_, i) => <Bild key={i} art={s ? 'tropfen' : 'herz'} gross={18} />)}</span>{q.name}{an && <span className="ml-auto flex items-center gap-1 text-sm"><Bild art="haken" gross={16} />Gerade</span>}</span>
          <span className="mt-0.5 block text-sm leading-snug font-semibold">{q.sagt}</span>
          {neu && <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-extrabold">{w.anfang === 0 && <span className="flex items-center gap-1"><Bild art="gold" gross={17} />{q.gold}</span>}{(['holz', 'werkzeug', 'stein', 'ziegel', 'fisch'] as const).filter((k) => q.lager[k] && !(k === 'ziegel' && w.anfang < 0)).map((k) => <span key={k} className="flex items-center gap-0.5"><WarenBild ware={k} gross={19} />{q.lager[k]}</span>)}</span>}
        </button>); })}</div>
      <p className="mt-2 text-center text-sm font-semibold opacity-80">{neu ? 'Umstellen geht jederzeit im Menü.' : 'Deine Stadt bleibt, wie sie ist.'}</p>
    </Tafel>
  );
}

/** Jules Buch: aufgeschlagene Seiten, dazu je eine Frage. Was noch zu ist, steht nur als Zahl da. */
export function BuchTafel({ w, seite, onSeite, onAntwort, onZu }: { w: Welt; seite: string | null; onSeite: (id: string | null) => void; onAntwort: (id: string, text: string) => boolean; onZu: () => void }) {
  const [falsch, setFalsch] = useState<string[]>([]);
  const q = seite ? SEITE.get(seite) : undefined;
  if (q) {
    const gewusst = w.gewusst.includes(q.id);
    return (
      <Tafel titel={q.titel} onZu={onZu} kopf={<span className="rounded-xl bg-[#24405e] px-2 py-1 text-xs font-extrabold text-white">{q.e === null ? 'Wirtschaft' : EPOCHEN[q.e].jahr}</span>}>
        <div className="flex items-start gap-3"><Jule gross={56} e={q.e ?? w.epoche} /><p className="min-w-0 flex-1 rounded-2xl rounded-tl-none bg-white/75 p-3 text-base leading-snug font-semibold">{q.text}</p></div>
        <p className="mt-3 text-base leading-snug font-extrabold">{q.frage}</p>
        <div className="mt-2 flex flex-col gap-1.5">{gemischt(q).map((t) => { const gut = gewusst && t === q.antworten[0]; const daneben = falsch.includes(t); return <button key={t} type="button" disabled={gewusst || daneben} onClick={() => { if (!onAntwort(q.id, t)) setFalsch([...falsch, t]); }} className={`druckbar flex min-h-12 touch-none items-center gap-2 rounded-2xl px-3 py-2 text-left text-[15px] leading-snug font-bold`} style={gut ? { background: '#2f7d5b', color: '#fff' } : daneben ? { background: 'rgba(184,52,31,.16)' } : { background: 'rgba(59,42,26,.1)', opacity: gewusst ? 0.55 : 1 }}>{(gut || daneben) && <Bild art={gut ? 'haken' : 'kreuz'} gross={16} />}<span className="min-w-0 flex-1">{t}</span></button>; })}</div>
        <button type="button" onClick={() => { setFalsch([]); onSeite(null); }} className={`${KNOPF} mt-3 w-full bg-[#24405e] p-3 text-base text-white`}>Zum ganzen Buch</button>
      </Tafel>
    );
  }
  const teil = (name: string, l: readonly Seite[]) => { const auf = l.filter((s) => w.buch.includes(s.id)); return l.length ? (
    <section key={name} className="mt-3 first:mt-0"><h3 className="flex items-baseline justify-between text-sm font-extrabold">{name}<span className="text-xs opacity-70 tabular-nums">{auf.length} von {l.length}</span></h3>
      <ul className="mt-1 flex flex-col gap-1">{auf.map((s) => <li key={s.id}><button type="button" onClick={() => onSeite(s.id)} className="druckbar flex min-h-11 w-full touch-none items-center gap-2 rounded-xl bg-white/65 px-3 py-2 text-left text-[15px] font-bold"><span className="min-w-0 flex-1">{s.titel}</span>{w.gewusst.includes(s.id) ? <span className="flex items-center gap-1 text-xs font-extrabold text-[#2f7d5b]"><Bild art="haken" gross={14} />gewusst</span> : <span className="text-xs font-extrabold"><Lohn w={w} gold={LOHN} perlen={1} gross={14} /></span>}</button></li>)}</ul></section>
  ) : null; };
  return (
    <Tafel titel="Jules Buch" onZu={onZu} kopf={<span className="text-xs font-extrabold opacity-75 tabular-nums">{w.buch.length} von {seitenVon(w).length} Seiten</span>}>
      {!w.buch.length && <p className="rounded-2xl bg-white/70 p-3 text-base font-semibold">Noch leer. Bau weiter, dann schlagen sich die Seiten von selbst auf.</p>}
      {teil('So funktioniert Wirtschaft', seitenVon(w).filter((s) => s.e === null))}
      {ZEITEN.filter((e) => e <= w.epoche).map((e) => teil(`${EPOCHEN[e].jahr}: ${EPOCHEN[e].name}`, seitenVon(w).filter((s) => s.e === e)))}
    </Tafel>
  );
}

const PROZENT = (n: number) => `${Math.round(n * 100)} %`;
type InfoTun = { flicken: () => void; ausbauen: () => void; alle: () => void; pause: () => void; liefern: () => void; abriss: () => void; aufruesten: (alle: boolean) => void; versetzen: () => void; strasse: () => void; bauen: (q: Art) => void; oeffnen: (t: 'lager' | 'handel' | 'schiffe') => void };
export function BauInfo({ w, a, b, bild, tun, onZu }: { w: Welt; a: Abgeleitet; b: Bau; bild?: string; tun: InfoTun; onZu: () => void }) {
  const [sicher, setSicher] = useState(false);
  const q = BAU[b.art];
  const s = STUFEN[b.stufe]!;
  const am = a.tuer.has(b.id) || q.ohneWeg;
  const naechste = STUFEN[b.stufe + 1];
  /** Was fehlt, ist ein Knopf: Er führt gleich dorthin, wo man es baut. */
  const zeile = (k: string, bildchen: ReactNode, text: string, gut: boolean, teil?: number, wo?: Art, stern = false) => {
    const inhalt = <>{bildchen}<span className="min-w-0 flex-1 truncate">{text}</span><span className="flex shrink-0 items-center gap-1 font-black" style={{ color: gut ? '#2f7d5b' : stern ? '#8a5a10' : '#b8341f' }}>{teil !== undefined && !gut ? PROZENT(teil) : null}<Bild art={gut ? 'haken' : stern ? 'herz' : 'kreuz'} gross={15} /></span></>;
    const art = 'flex w-full items-center gap-1.5 rounded-xl bg-white/55 px-2 py-1.5 text-left text-[13px] font-bold';
    return <li key={k}>{!gut && wo && freigeschaltet(w, wo) ? <button type="button" onClick={() => tun.bauen(wo)} className={`druckbar ${art} shadow-[inset_0_0_0_1.500px_rgba(59,42,26,.25)]`}>{inhalt}</button> : <span className={art}>{inhalt}</span>}</li>;
  };
  const alle = w.bauten.filter((r) => r.stufe === b.stufe && bereit(w, a, r)).length;
  const alte = w.bauten.filter((r) => veraltet(w, r) && (r.art === 'haus') === (b.art === 'haus')).length;
  const plan = WUNDER[b.art];
  const turm = plan?.[b.stufe];
  const raus = q.arbeit?.raus;
  const satt = b.fertig >= 5 && raus && w.lager[b.insel]![raus] >= deckel(w, b.insel) - 1;
  const hungert = q.arbeit?.rein && (Object.entries(q.arbeit.rein) as [Ware, number][]).find(([k, m]) => (b.vorrat[k] ?? 0) < m && w.lager[b.insel]![k] < 1);
  const extra = b.art === 'haus' ? wuensche(w, a, b) : [];
  const preis = veraltet(w, b) ? aufruestPreis(w, b) : null;
  return (
    <Tafel titel={b.art === 'haus' ? hausName(b.stufe, b.zeit) : nameVon(b.art, b.zeit)} onZu={onZu} kopf={!plan && b.art !== 'weg' ? <span className="rounded-xl bg-[#24405e] px-2 py-1 text-xs font-extrabold text-white">{EPOCHEN[b.zeit]!.jahr}</span> : undefined}>
      {!!b.kaputt && <div className="mb-2 flex items-center gap-2 rounded-2xl bg-[#c9402e] p-2.5 text-sm font-bold text-white"><span className="flex-1">Beschädigt! Bis zur Reparatur steht die Arbeit still. Allein brauchen die Leute noch {Math.ceil(b.kaputt)} s.</span><button type="button" onClick={tun.flicken} className={`${KNOPF} flex shrink-0 items-center gap-1.5 bg-white px-3 py-2 text-sm text-[#3b2a1a]`}>Reparieren <Preis w={w} insel={b.insel} gold={0} braucht={FLICKEN} klein /></button></div>}
      {!am && <div className="mb-2 flex items-center gap-2 rounded-2xl bg-[#c9402e] p-2.5 text-sm font-bold text-white"><span className="flex-1">Nicht angeschlossen! Hier fehlt eine Straße.</span><button type="button" onClick={tun.strasse} className={`${KNOPF} shrink-0 bg-white px-3 py-2 text-sm text-[#a8341f]`}>Straße bauen</button></div>}
      {b.art === 'haus' ? (
        <>
          <p className="mb-2 text-sm font-bold">{Math.round(b.leute)} von {s.platz} {b.zeit === -2 ? 'Leuten' : s.name} wohnen hier.</p>
          <ul className="grid grid-cols-2 gap-1.5">{beduerfnisse(w, a, b).map((r) => ('ware' in r.bedarf ? zeile(r.bedarf.ware, <WarenBild ware={r.bedarf.ware} gross={24} />, WARE[r.bedarf.ware].name, r.erfuellt > 0.9, r.erfuellt, herstellerVon(r.bedarf.ware)) : zeile(r.bedarf.bau, <Bild art="lager" gross={22} />, nameVon(r.bedarf.bau, w.epoche), r.erfuellt > 0, undefined, r.bedarf.bau)))}
            {extra.map(({ wunsch, da }) => (wunsch === 'strom' ? zeile('strom', <Bild art="strom" gross={22} />, 'Strom', da, undefined, w.epoche > 2 ? 'windrad' : 'dampfwerk', true) : 'ware' in wunsch ? zeile(wunsch.ware, <WarenBild ware={wunsch.ware} gross={24} />, WARE[wunsch.ware].name, da, undefined, herstellerVon(wunsch.ware), true) : zeile(wunsch.bau, <Bild art="lager" gross={22} />, nameVon(wunsch.bau, w.epoche), da, undefined, wunsch.bau, true)))}</ul>
          {extra.some((r) => !r.da) && <p className="mt-1.5 text-xs font-semibold opacity-75">Mit Herz: ein Extrawunsch. Er muss nicht sein, aber dann {gibtGeld(w.epoche) ? 'zahlen die Leute mehr' : 'packen alle noch fleißiger an'}.</p>}
          {a.rauch.get(b.id)?.some((r) => liefert(a, r)) && <p className="mt-1.5 text-sm font-bold text-[#b8341f]">Der Rauch vom Kraftwerk stört. Hier zahlen die Leute weniger.</p>}
          {naechste && (bereit(w, a, b)
            ? <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={tun.ausbauen} className={`${KNOPF} flex flex-col items-center gap-1 bg-[#e2ad3b] p-2.5`}><span className="flex items-center gap-1"><Bild art="hoch" gross={18} />{hausName(b.stufe + 1, w.epoche)}</span><Preis w={w} insel={b.insel} gold={naechste.gold!} braucht={naechste.ausbau} klein /></button>
              <button type="button" onClick={tun.alle} className={`${KNOPF} bg-[#24405e] p-2.5 text-white`}>Alle ausbauen ({alle})</button></div>
            : <p className="mt-3 rounded-2xl bg-white/55 p-2.5 text-sm font-semibold">{(naechste.epoche ?? 0) > w.epoche ? (w.epoche === -2 ? 'In der Steinzeit wohnen alle in Hütten.' : `${naechste.name} ziehen erst ab ${EPOCHEN[naechste.epoche!].jahr} ein.`) : beduerfnisse(w, a, b).every((r) => r.erfuellt > 0.9) ? 'Fast! Gleich ist das Haus voll, dann kannst du es ausbauen.' : `Wenn alles grün ist, wird daraus mehr: ${hausName(b.stufe + 1, w.epoche)}.`}</p>)}
        </>
      ) : turm ? (
        <>
          <p className="mb-1 text-sm font-semibold">{sagtVon(b.art, w.epoche)}</p>
          <p className="mb-2 text-sm font-bold">Bauabschnitt {b.stufe + 2} von {plan!.length + 1}. Liefere, was gerade da ist, auch in kleinen Teilen. Die Leute legen es dafür zurück.</p>
          <ul className="flex flex-col gap-1.5">{(Object.entries(turm.braucht) as [Ware, number][]).map(([k, m]) => <li key={k} className="flex items-center gap-2 text-sm font-bold"><WarenBild ware={k} gross={26} /><span className="w-20 truncate">{WARE[k].name}</span><span className="h-4 flex-1 overflow-hidden rounded-full bg-[#3b2a1a]/15"><span className="block h-full rounded-full bg-[#2f7d5b]" style={{ width: `${((b.vorrat[k] ?? 0) / m) * 100}%` }} /></span><span className="w-14 text-right tabular-nums">{b.vorrat[k] ?? 0}/{m}</span></li>)}</ul>
          <button type="button" onClick={tun.liefern} className={`${KNOPF} mt-3 flex w-full items-center justify-center gap-2 bg-[#e2ad3b] p-3 text-base`}>Liefern <span className="text-sm">zuletzt</span> <Preis w={w} insel={0} gold={turm.gold} /></button>
        </>
      ) : (
        <div className="flex gap-3">
          {bild && <img src={bild} alt="" className="h-24 shrink-0" />}
          <div className="min-w-0 flex-1 text-sm font-semibold">
            <p>{plan ? `Fertig! Aus aller Welt kommen Leute, um es zu sehen. ${WUNDERKRAFT[b.art]}.` : sagtVon(b.art, w.epoche)}</p>
            {q.arbeit && <p className="mt-2 flex flex-wrap items-center gap-1 font-bold">{(Object.entries(q.arbeit.rein ?? {}) as [Ware, number][]).map(([k, m]) => <span key={k} className="flex items-center">{m}×<WarenBild ware={k} /></span>)}{q.arbeit.rein && '→'}{raus ? <>1×<WarenBild ware={raus} /></> : <Bild art="strom" gross={18} />}<span className="opacity-70">etwa {((60 / q.arbeit.dauer) * (a.guete.get(b.id) ?? 1) * fleiss(w, b)).toFixed(1).replace('.', ',')} in der Minute</span></p>}
            {q.strom && <p className="mt-1 flex items-center gap-1 font-bold"><Bild art="strom" gross={16} />{liefert(a, b) ? `liefert Strom für ${Math.round(q.strom * (a.guete.get(b.id) ?? 1))}` : 'liefert gerade keinen Strom'}<span className="opacity-70">· {Math.round(w.strom.da)} da, {w.strom.will} nötig</span></p>}
            {q.gebiet && <p className="mt-1 font-bold">{q.gebiet.wort}: {PROZENT(a.guete.get(b.id) ?? 0)}</p>}
            {hungert && <p className="mt-1 flex flex-wrap items-center gap-2 font-black text-[#b8341f]">Wartet auf {WARE[hungert[0]].name}{herstellerVon(hungert[0]) && freigeschaltet(w, herstellerVon(hungert[0])!) && <button type="button" onClick={() => tun.bauen(herstellerVon(hungert[0])!)} className={`${KNOPF} bg-[#24405e] px-2.5 py-1.5 text-xs text-white`}>Woher?</button>}</p>}{satt && <p className="mt-1 flex items-center gap-2 font-black text-[#b8341f]">Das Lager ist voll<button type="button" onClick={() => tun.oeffnen('handel')} className={`${KNOPF} bg-[#24405e] px-2.5 py-1.5 text-xs text-white`}>{gibtGeld(w.epoche) ? 'Verkaufen' : 'Tauschen'}</button></p>}
            {b.zeit >= 2 && q.arbeit && !q.strom && saft(w) < 0.95 && <p className="mt-1 font-black text-[#b8341f]">Zu wenig Strom, die Maschinen laufen langsamer.</p>}
            {!gibtGeld(w.epoche) && q.arbeit ? <p className="mt-1 flex items-center gap-1 opacity-75"><Bild art="hand" gross={16} />{HAENDE} Leute packen hier an</p> : q.unterhalt > 0 && <p className="mt-1 flex items-center gap-1 opacity-75">Kostet <Bild art="gold" gross={15} />{q.unterhalt} in der Minute</p>}
          </div>
        </div>
      )}
      {b.art === 'kontor' && <div className="mt-3 grid grid-cols-3 gap-2">{([['lager', 'Lager', 'lager'], ['handel', gibtGeld(w.epoche) ? 'Handel' : 'Tauschen', 'handel'], ['schiffe', 'Schiffe', 'schiff']] as const).map(([k, n, i]) => <button key={k} type="button" onClick={() => tun.oeffnen(k)} className={`${KNOPF} flex flex-col items-center gap-0.5 bg-[#24405e] p-2 text-sm text-white`}><Bild art={i} gross={22} />{n}</button>)}</div>}
      {preis && <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => tun.aufruesten(false)} className={`${KNOPF} flex flex-col items-center gap-1 bg-[#4fb8e0] p-2.5`}><span className="flex items-center gap-1"><Bild art="neu" gross={18} />Aufrüsten: {EPOCHEN[neuesteZeit(w, b)].jahr}</span><Preis w={w} insel={0} gold={preis.gold} braucht={preis.braucht} klein /></button><button type="button" onClick={() => tun.aufruesten(true)} className={`${KNOPF} bg-[#24405e] p-2.5 text-sm text-white`}>Alle {b.art === 'haus' ? 'Häuser' : 'Betriebe'} aufrüsten ({alte})</button></div>}
      {beweglich(b) && <div className="mt-3 flex gap-2">
        {q.arbeit && <button type="button" onClick={tun.pause} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-2.5 text-sm`}>{b.pause ? 'Weiterarbeiten' : 'Pause'}</button>}
        <button type="button" onClick={tun.versetzen} className={`${KNOPF} flex flex-1 items-center justify-center gap-1 bg-[#3b2a1a]/10 p-2.5 text-sm`}><Bild art="ziehen" gross={16} />Umziehen</button>
        <button type="button" onClick={() => (sicher ? tun.abriss() : setSicher(true))} className={`${KNOPF} flex-1 p-2.5 text-sm`} style={sicher ? { background: '#c9402e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{sicher ? 'Ja, abreißen' : 'Abreißen'}</button>
      </div>}
    </Tafel>
  );
}
/** Alle Zeitalter dieser Stadt. In ein erreichtes darf man jederzeit zurückreisen, das ändert nur das Aussehen. */
export function ZeitTafel({ w, bilder, onStart, onAnsicht, onZu }: { w: Welt; bilder: readonly string[]; onStart: () => void; onAnsicht: (e: Epoche) => void; onZu: () => void }) {
  return (
    <Tafel titel="Zeitalter" onZu={onZu}>
      {w.reif && <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white/70 p-3"><Jule gross={56} e={w.epoche} /><p className="text-[15px] leading-snug font-bold">{kapitelVon(w).ende}</p></div>}
      {w.reif && naechsteEpoche(w) && <button type="button" onClick={onStart} className={`${KNOPF} mb-3 flex w-full flex-col items-center gap-0.5 p-3 text-base`} style={{ background: epocheHindernis(w) ? 'rgba(59,42,26,.12)' : '#e2ad3b' }}>Kapitel {kapitelNr(w, w.epoche + 1)} beginnen: {naechsteEpoche(w)!.jahr}<Preis w={w} insel={0} gold={naechsteEpoche(w)!.gold} braucht={naechsteEpoche(w)!.braucht} klein /></button>}
      <p className="mb-3 text-sm font-semibold">Jedes Zeitalter ist ein Kapitel mit eigenen Aufgaben. Deine Häuser bleiben stehen: Du entscheidest, welche du aufrüstest und welche alt bleiben dürfen.</p>
      <ol className="flex flex-col gap-2.5">
        {ZEITEN.filter((e) => e >= w.anfang).map((i) => {
          const q = EPOCHEN[i];
          const nr = kapitelNr(w, i);
          const [da, dran] = [i <= w.epoche, i === w.epoche + 1];
          return (
            <li key={q.jahr} className="overflow-hidden rounded-2xl border-2 bg-white/60" style={{ borderColor: i === w.ansicht ? '#2f7d5b' : dran ? '#e2ad3b' : 'transparent' }}>
              <div className="relative h-32" style={{ background: 'linear-gradient(180deg,#a9d5e2,#dfeccb 78%,#b9cf86)' }}>
                {bilder[ZEITEN.indexOf(i)] && <img src={bilder[ZEITEN.indexOf(i)]} alt="" className="size-full object-cover" style={{ opacity: da || dran ? 1 : 0.55 }} />}
                <span className="absolute top-2 left-2 rounded-xl bg-[#12283a]/85 px-2.5 py-1 text-base font-black text-white">{q.jahr}</span>
              </div>
              <div className="p-2.5">
                <p className="leading-tight font-black">{q.name}</p>
                <p className="text-xs font-semibold opacity-80">{q.sagt}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1 text-xs font-bold">Gefragt: {GEFRAGT[i].map((k) => <span key={k} className="inline-flex items-center gap-0.5"><WarenBild ware={k} gross={16} />{WARE[k].name}</span>)}</p>
                {da ? (i === w.ansicht ? <p className="mt-1.5 flex items-center gap-1 text-sm font-black text-[#2f7d5b]"><Bild art="haken" gross={16} />So sieht deine Stadt gerade aus</p>
                  : <button type="button" onClick={() => onAnsicht(i)} className={`${KNOPF} mt-2 w-full bg-[#24405e] p-2.5 text-sm text-white`}>Dorthin reisen</button>)
                  : <>
                    <p className="mt-1 text-xs font-bold">Neu: {q.neu}</p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold">{dran && epocheReif(w) ? <><Bild art="haken" gross={15} />Kapitel {nr - 1} ist geschafft</> : <><Bild art="schloss" gross={15} />Erst Kapitel {nr - 1} schaffen{dran && <span className="tabular-nums opacity-70">({w.schritt} von {kapitelVon(w).aufgaben.length})</span>}</>}</p>
                    {dran && !w.reif && <button type="button" onClick={onStart} className={`${KNOPF} mt-2 flex w-full flex-col items-center gap-0.5 p-2.5 text-base`} style={{ background: epocheHindernis(w) ? 'rgba(59,42,26,.12)' : '#e2ad3b' }}>Kapitel {nr} beginnen<Preis w={w} insel={0} gold={q.gold} braucht={q.braucht} klein /></button>}
                  </>}
              </div>
            </li>
          );
        })}
      </ol>
    </Tafel>
  );
}
