import { useState, type ReactNode } from 'react';
import { INSELN } from './karte';
import { AUFGABEN } from './aufgaben';
import { LADERAUM, MAX_SCHIFFE, beduerfnisse, bereit, deckel, freigeschaltet, kaufPreis, kosten, schiffPreis, verkaufPreis, type Abgeleitet, type Bau, type Regel, type Schiff, type Welt } from './logik';
import { BAU, STUFEN, TURMBAU, WARE, WAREN, type Art, type Lager, type Stufe, type Ware } from './waren';
import { Bild, Jule, WarenBild } from './Zeichen';

/** Alles, was sich von unten hereinschiebt. Kennt nur die Welt und meldet Wünsche zurück. */
export const KNOPF = 'druckbar touch-none rounded-2xl font-extrabold select-none disabled:opacity-40';
export function Tafel({ titel, onZu, kopf, children }: { titel: string; onZu: () => void; kopf?: ReactNode; children: ReactNode }) {
  return (
    <section role="dialog" aria-label={titel} className="rein-von-unten pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto flex max-h-[68%] w-full max-w-2xl flex-col rounded-t-3xl border-t-2 border-[#e2ad3b] text-[#3b2a1a] shadow-[0_-10px_40px_rgba(0,0,0,.45)]" style={{ background: 'linear-gradient(180deg,#fbf3df,#ecdcb6)' }}>
      <header className="flex items-center gap-2 px-4 pt-3 pb-2">
        <h2 className="min-w-0 flex-1 truncate text-xl font-black">{titel}</h2>{kopf}
        <button type="button" onClick={onZu} aria-label="Schließen" className={`${KNOPF} grid size-11 place-items-center bg-[#3b2a1a]/10`}><Bild art="kreuz" gross={18} /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
    </section>
  );
}
export function Preis({ w, insel, gold, braucht = {}, klein }: { w: Welt; insel: number; gold: number; braucht?: Lager; klein?: boolean }) {
  const teil = (k: string, bild: ReactNode, will: number, hat: number) => <span key={k} className={`inline-flex items-center gap-0.5 rounded-lg px-1 ${hat < will ? 'bg-[#c9402e] text-white' : ''}`}>{bild}{will}</span>;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-0.5 gap-y-0.5 font-bold tabular-nums ${klein ? 'text-xs' : 'text-sm'}`}>
      {gold > 0 && teil('gold', <Bild art="gold" gross={klein ? 14 : 18} />, gold, w.gold)}
      {(Object.entries(braucht) as [Ware, number][]).map(([k, m]) => teil(k, <WarenBild ware={k} gross={klein ? 15 : 19} />, m, Math.floor(w.lager[insel]?.[k] ?? 0)))}
    </span>
  );
}

const GRUPPEN = [['wohnen', 'Stadt'], ['waren', 'Betriebe'], ['schoen', 'Schönes']] as const;
export function BauTafel({ w, insel, bilder, onWahl, onZu, zeig }: { w: Welt; insel: number; bilder: Partial<Record<Art, string>>; onWahl: (a: Art) => void; onZu: () => void; zeig?: Art }) {
  const [gruppe, setGruppe] = useState(zeig ? BAU[zeig].gruppe : 'wohnen');
  const arten = (Object.keys(BAU) as Art[]).filter((q) => BAU[q].gruppe === gruppe);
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
              <span className="text-sm leading-tight font-black">{q.name}</span>
              {offen ? <Preis w={w} insel={wo} gold={q.gold} braucht={q.braucht} klein /> : <span className="flex items-center gap-1 text-xs font-bold"><Bild art="schloss" gross={13} />ab {q.ab!.leute} {STUFEN[q.ab!.stufe]!.name}</span>}
              <span className="mt-0.5 text-[11px] leading-snug opacity-80">{q.sagt}</span>
            </button>
          );
        })}
      </div>
    </Tafel>
  );
}

export function LagerTafel({ w, insel, onInsel, onZu }: { w: Welt; insel: number; onInsel: (i: number) => void; onZu: () => void }) {
  const l = w.lager[insel] ?? w.lager[0]!;
  const platz = deckel(w, insel);
  return (
    <Tafel titel="Lager" onZu={onZu}>
      <div className="mb-3 flex gap-1.5">{INSELN.map((q, i) => w.lager[i] && <button key={q.name} type="button" onClick={() => onInsel(i)} aria-pressed={i === insel} className="touch-none rounded-xl bg-[#3b2a1a]/10 px-3 py-2 text-sm font-extrabold" style={i === insel ? { background: '#24405e', color: '#fff' } : undefined}>{q.kurz}</button>)}</div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {WAREN.map((k) => (
          <li key={k} className="flex items-center gap-2"><WarenBild ware={k} gross={28} /><span className="min-w-0 flex-1"><span className="flex justify-between text-sm font-bold"><span className="truncate">{WARE[k].name}</span><span className="tabular-nums">{Math.floor(l[k])}</span></span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-[#3b2a1a]/15"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (l[k] / platz) * 100)}%`, background: l[k] >= platz - 1 ? '#c9402e' : '#2f7d5b' }} /></span></span></li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-semibold opacity-75">Platz für {platz} je Ware. Märkte und Speicherhäuser schaffen mehr.</p>
      <p className="mt-1 text-xs font-semibold opacity-75">Steuern +{Math.round(w.einnahmen)} · Kosten −{Math.round(w.ausgaben)} in der Minute</p>
    </Tafel>
  );
}

export function HandelTafel({ w, onRegel, onZu }: { w: Welt; onRegel: (k: Ware, r: Regel | undefined) => void; onZu: () => void }) {
  return (
    <Tafel titel="Handel" onZu={onZu} kopf={<span className="text-xs font-bold opacity-75">{w.haendler.da ? 'Der Händler ist da!' : `Händler in ${Math.ceil(w.haendler.zeit)} s`}</span>}>
      <p className="mb-2 text-xs font-semibold opacity-80">Sag einmal, was der Händler tun soll. Er macht es bei jedem Besuch, höchstens 20 Stück je Ware.</p>
      <ul className="flex flex-col gap-1.5">
        {WAREN.map((k) => {
          const r = w.regeln[k];
          const knopf = (art: Regel['art'], text: string, farbe: string) => <button type="button" aria-pressed={r?.art === art} onClick={() => onRegel(k, r?.art === art ? undefined : { art, grenze: r?.grenze ?? 20 })} className="touch-none rounded-xl bg-[#3b2a1a]/10 px-2 py-1.5 text-xs font-extrabold" style={r?.art === art ? { background: farbe, color: '#fff' } : undefined}>{text}</button>;
          return (
            <li key={k} className="rounded-2xl bg-white/55 px-2 py-1.5">
              <div className="flex items-center gap-2"><WarenBild ware={k} gross={26} /><span className="min-w-0 flex-1 truncate text-sm font-bold">{WARE[k].name} <span className="opacity-60">({Math.floor(w.lager[0]![k])})</span></span>
                {knopf('verkauf', `Verkauf +${verkaufPreis(k)}`, '#2f7d5b')}{knopf('kauf', `Kauf −${kaufPreis(k)}`, '#a8472c')}</div>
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
      <div className="mt-1 flex flex-wrap gap-1">{WAREN.map((k) => { const an = s[feld].includes(k); return <button key={k} type="button" aria-pressed={an} aria-label={WARE[k].name} onClick={() => onLinie(s, { [feld]: an ? s[feld].filter((q) => q !== k) : [...s[feld], k] })} className="relative grid size-10 touch-none place-items-center rounded-xl" style={an ? { background: '#fff', boxShadow: 'inset 0 0 0 2.500px #2f7d5b' } : { background: 'rgba(59,42,26,.1)', opacity: 0.75 }}><WarenBild ware={k} gross={24} />{an && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-[#2f7d5b] text-white"><Bild art="haken" gross={10} /></span>}</button>; })}</div></div>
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
      <p className="mt-2 text-xs font-semibold opacity-75">Ein Schiff trägt {LADERAUM} Waren und teilt den Platz gerecht auf.</p>
    </Tafel>
  );
}

export function AufgabenTafel({ w, onZeigen, onZu }: { w: Welt; onZeigen: () => void; onZu: () => void }) {
  const q = AUFGABEN[w.aufgabe];
  if (!q) return <Tafel titel="Geschafft!" onZu={onZu}><div className="flex items-center gap-3"><Jule gross={64} /><p className="flex-1 text-base font-semibold">Der Goldene Leuchtturm steht, und jedes Schiff findet nach Goldhafen. Bau deine Stadt weiter, so schön und so groß du willst!</p></div></Tafel>;
  const [ist, soll] = q.stand(w);
  return (
    <Tafel titel={q.titel} onZu={onZu} kopf={<span className="text-xs font-bold opacity-70">{w.aufgabe + 1} von {AUFGABEN.length}</span>}>
      <div className="flex items-start gap-3"><Jule gross={64} /><p className="flex-1 text-[15px] leading-snug font-semibold">{q.sagt}</p></div>
      <div className="mt-3 h-4 overflow-hidden rounded-full bg-[#3b2a1a]/15"><span className="block h-full rounded-full bg-[#2f7d5b]" style={{ width: `${(ist / soll) * 100}%` }} /></div>
      <div className="mt-2 flex items-center gap-2 text-sm font-bold"><span className="flex-1">{ist} von {soll}</span>Lohn: <span className="inline-flex items-center gap-0.5"><Bild art="gold" gross={18} />{q.gold}</span>{(Object.entries(q.lohn ?? {}) as [Ware, number][]).map(([k, m]) => <span key={k} className="inline-flex items-center gap-0.5"><WarenBild ware={k} gross={18} />{m}</span>)}</div>
      {(q.bau || q.tafel) && <button type="button" onClick={onZeigen} className={`${KNOPF} mt-3 w-full bg-[#24405e] p-3 text-base text-white`}>{q.bau === 'weg' ? 'Straße ziehen' : q.bau ? 'Zeig mir das im Baumenü' : 'Dorthin'}</button>}
    </Tafel>
  );
}

const PROZENT = (n: number) => `${Math.round(n * 100)} %`;
export function BauInfo({ w, a, b, bild, onAusbauen, onAlle, onPause, onTurm, onAbriss, onZu }: { w: Welt; a: Abgeleitet; b: Bau; bild?: string; onAusbauen: () => void; onAlle: () => void; onPause: () => void; onTurm: () => void; onAbriss: () => void; onZu: () => void }) {
  const [sicher, setSicher] = useState(false);
  const q = BAU[b.art];
  const s = STUFEN[b.stufe]!;
  const am = a.tuer.has(b.id) || q.ohneWeg;
  const naechste = STUFEN[b.stufe + 1];
  const zeile = (k: string, bildchen: ReactNode, text: string, gut: boolean, teil?: number) => <li key={k} className="flex items-center gap-2 rounded-xl bg-white/55 px-2 py-1.5 text-sm font-bold">{bildchen}<span className="flex-1">{text}</span><span className="flex items-center gap-1 font-black" style={{ color: gut ? '#2f7d5b' : '#b8341f' }}>{teil !== undefined && !gut ? PROZENT(teil) : null}<Bild art={gut ? 'haken' : 'kreuz'} gross={15} /></span></li>;
  const alle = w.bauten.filter((r) => r.stufe === b.stufe && bereit(w, a, r)).length;
  const turm = b.art === 'leuchtturm' ? TURMBAU[b.stufe] : undefined;
  const satt = b.fertig >= 5 && q.arbeit && w.lager[b.insel]![q.arbeit.raus] >= deckel(w, b.insel) - 1;
  const hungert = q.arbeit?.rein && (Object.entries(q.arbeit.rein) as [Ware, number][]).find(([k, m]) => (b.vorrat[k] ?? 0) < m && w.lager[b.insel]![k] < 1);
  return (
    <Tafel titel={b.art === 'haus' ? s.einer : q.name} onZu={onZu}>
      {!am && <p className="mb-2 rounded-2xl bg-[#c9402e] p-2.5 text-sm font-bold text-white">Nicht angeschlossen! Zieh eine Straße bis zum Kontor oder zu einem Markt.</p>}
      {b.art === 'haus' ? (
        <>
          <p className="mb-2 text-sm font-bold">{Math.round(b.leute)} von {s.platz} {s.name} wohnen hier.</p>
          <ul className="grid gap-1.5 sm:grid-cols-2">{beduerfnisse(w, a, b).map((r) => ('ware' in r.bedarf ? zeile(r.bedarf.ware, <WarenBild ware={r.bedarf.ware} gross={24} />, WARE[r.bedarf.ware].name, r.erfuellt > 0.9, r.erfuellt) : zeile(r.bedarf.bau, <Bild art="lager" gross={22} />, `${BAU[r.bedarf.bau].name} in der Nähe`, r.erfuellt > 0)))}</ul>
          {naechste && (bereit(w, a, b)
            ? <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={onAusbauen} className={`${KNOPF} flex flex-col items-center gap-1 bg-[#e2ad3b] p-2.5`}><span className="flex items-center gap-1"><Bild art="hoch" gross={18} />{naechste.einer}</span><Preis w={w} insel={b.insel} gold={naechste.gold!} braucht={naechste.ausbau} klein /></button>
              <button type="button" onClick={onAlle} className={`${KNOPF} bg-[#24405e] p-2.5 text-white`}>Alle ausbauen ({alle})</button></div>
            : <p className="mt-3 rounded-2xl bg-white/55 p-2.5 text-sm font-semibold">{beduerfnisse(w, a, b).every((r) => r.erfuellt > 0.9) ? 'Fast! Gleich ist das Haus voll, dann kannst du es ausbauen.' : `Wenn alles grün ist, wird daraus ein ${naechste.einer}.`}</p>)}
        </>
      ) : turm ? (
        <>
          <p className="mb-2 text-sm font-bold">Bauabschnitt {b.stufe + 2} von 5. Liefere, was gerade da ist, auch in kleinen Teilen.</p>
          <ul className="flex flex-col gap-1.5">{(Object.entries(turm.braucht) as [Ware, number][]).map(([k, m]) => <li key={k} className="flex items-center gap-2 text-sm font-bold"><WarenBild ware={k} gross={26} /><span className="h-4 flex-1 overflow-hidden rounded-full bg-[#3b2a1a]/15"><span className="block h-full rounded-full bg-[#2f7d5b]" style={{ width: `${((b.vorrat[k] ?? 0) / m) * 100}%` }} /></span><span className="w-14 text-right tabular-nums">{b.vorrat[k] ?? 0}/{m}</span></li>)}</ul>
          <button type="button" onClick={onTurm} className={`${KNOPF} mt-3 flex w-full items-center justify-center gap-2 bg-[#e2ad3b] p-3 text-base`}>Liefern <span className="text-sm">zuletzt</span> <Preis w={w} insel={0} gold={turm.gold} /></button>
        </>
      ) : (
        <div className="flex gap-3">
          {bild && <img src={bild} alt="" className="h-24 shrink-0" />}
          <div className="min-w-0 flex-1 text-sm font-semibold">
            <p>{b.art === 'leuchtturm' ? 'Er leuchtet über das ganze Meer.' : q.sagt}</p>
            {q.arbeit && <><p className="mt-2 flex flex-wrap items-center gap-1 font-bold">{(Object.entries(q.arbeit.rein ?? {}) as [Ware, number][]).map(([k, m]) => <span key={k} className="flex items-center">{m}×<WarenBild ware={k} /></span>)}{q.arbeit.rein && '→'}1×<WarenBild ware={q.arbeit.raus} /><span className="opacity-70">etwa {(60 / q.arbeit.dauer * (a.guete.get(b.id) ?? 1)).toFixed(1).replace('.', ',')} in der Minute</span></p>
              {q.gebiet && <p className="mt-1 font-bold">{q.gebiet.wort}: {PROZENT(a.guete.get(b.id) ?? 0)}</p>}
              {hungert && <p className="mt-1 font-black text-[#b8341f]">Wartet auf {WARE[hungert[0]].name}</p>}{satt && <p className="mt-1 font-black text-[#b8341f]">Das Lager ist voll</p>}</>}
            {q.unterhalt > 0 && <p className="mt-1 flex items-center gap-1 opacity-75">Kostet <Bild art="gold" gross={15} />{q.unterhalt} in der Minute</p>}
          </div>
        </div>
      )}
      {b.art !== 'kontor' && b.art !== 'leuchtturm' && <div className="mt-3 flex gap-2">
        {q.arbeit && <button type="button" onClick={onPause} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-2.5 text-sm`}>{b.pause ? 'Weiterarbeiten' : 'Pause machen'}</button>}
        <button type="button" onClick={() => (sicher ? onAbriss() : setSicher(true))} className={`${KNOPF} flex-1 p-2.5 text-sm`} style={sicher ? { background: '#c9402e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{sicher ? 'Ja, wirklich abreißen' : 'Abreißen'}</button>
      </div>}
    </Tafel>
  );
}
export const stufenName = (s: number) => STUFEN[s as Stufe]!.name;
