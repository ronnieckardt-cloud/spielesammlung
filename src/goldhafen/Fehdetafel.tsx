import { useMemo, useState } from 'react';
import { mannschaftMax, trocken, vorschlag, zugKosten, type Gefecht, type Trupp } from './eroberung';
import { Beistand, Strandwahl, Truppwahl } from './Eroberungstafel';
import { besatzung, inselnVon, ladungText, leuteAuf, neuigkeitText, stadtFeld, truppHindernis, ueberfallHindernis, verteidiger, type Neuigkeit } from './fehde';
import { INSELN } from './karte';
import { besatzer, geldName, type Abgeleitet, type Welt } from './logik';
import type { Lager } from './waren';
import { KNOPF, Preis, Tafel } from './Tafeln';
import { Bild } from './Zeichen';

/** Alles zum Lesen und Drücken beim Streit unter früheren Verbündeten: angreifen, ausrauben oder besetzen, befreien, und was inzwischen geschah. */
const ROT = '#a8341f';
const FUSS = 'sticky -bottom-4 z-10 -mx-4 mt-2 flex gap-2 bg-[#efe2c0] px-4 pt-2 pb-3';

export function Angriffstafel({ w, name, z, za, laeuft, onZeigen, onLos, onZu }: { w: Welt; name: string; z: Welt; za: Abgeleitet; laeuft: boolean; onZeigen: (insel: number, land?: number) => void; onLos: (insel: number, strand: number, t: Trupp) => void; onZu: () => void }) {
  const inseln = inselnVon(z);
  const [insel, setInsel] = useState(inseln[0] ?? 0);
  const [strand, setStrand] = useState(0);
  const max = mannschaftMax(w);
  const [t, setT] = useState<Trupp>(() => vorschlag(max));
  const feld = useMemo(() => stadtFeld(z, za, insel), [z, za, insel]);
  const schon = besatzer(z, insel);
  const nein = ueberfallHindernis(w) ?? (schon ? { grund: `Hier ist gerade ${schon.von}` } : feld ? truppHindernis(w, t) : { grund: 'Hier kommt man vom Wasser nirgends an Land' });
  const preis = zugKosten(w, t);
  const [wachen, tuerme] = [verteidiger(z, insel), feld?.f.tuerme.length ?? 0];
  return (
    <Tafel titel={`Angriff auf ${name}`} onZu={onZu}>
      {inseln.length > 1 && <div className="mb-2 flex flex-wrap gap-1.5">{inseln.map((i) => <button key={i} type="button" aria-pressed={insel === i} onClick={() => { setInsel(i); setStrand(0); onZeigen(i); }} className={`${KNOPF} min-h-11 px-3 text-sm`} style={insel === i ? { background: '#24405e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{i === 0 ? 'Die Stadt' : INSELN[i]!.name}</button>)}</div>}
      <p className="text-[15px] leading-snug font-semibold">{insel === 0 ? `${leuteAuf(z, 0)} Leute wohnen hier.` : 'Eine Außeninsel.'} Es verteidigen {wachen} Leute{tuerme ? ` und ${tuerme === 1 ? 'ein Wachturm' : `${tuerme} Wachtürme`}` : ', Wachtürme gibt es keine'}. Holt die Fahne vom Mast und bringt sie zum Schiff!</p>
      <Truppwahl t={t} max={max} setzen={setT} />
      <Beistand w={w} />
      {feld && <Strandwahl straende={feld.f.straende} strand={strand} onWahl={(i) => { setStrand(i); onZeigen(insel, feld.f.straende[i]!.land); }} />}
      {nein && <p className="mt-2 text-sm font-bold" style={{ color: ROT }}>{nein.grund}</p>}
      <div className={FUSS}><button type="button" onClick={onZu} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Zurück</button>
        <button type="button" disabled={!!nein || laeuft} onClick={() => onLos(insel, strand, t)} className={`${KNOPF} flex flex-[2] flex-col items-center justify-center gap-0.5 bg-[#e2ad3b] p-2 text-base`}><span className="flex items-center gap-2"><Bild art="schiff" gross={20} />{laeuft ? 'Legt ab …' : 'Leinen los!'}</span><Preis w={w} insel={0} gold={preis.gold} braucht={preis.braucht} klein /></button></div>
      <p className="mt-1 text-xs leading-snug font-semibold">Gespritzt wird nur mit Wasser, und kein Haus geht kaputt. Verlieren kostet nur den Proviant.</p>
    </Tafel>
  );
}

export function Befreiungstafel({ w, a, onZeigen, onLos, onZu }: { w: Welt; a: Abgeleitet; onZeigen: (insel: number, land?: number) => void; onLos: (insel: number, strand: number, t: Trupp) => void; onZu: () => void }) {
  const offen = w.besetzt.filter((q) => !q.frei);
  const [insel, setInsel] = useState(offen[0]?.insel ?? 0);
  const [strand, setStrand] = useState(0);
  const max = mannschaftMax(w);
  const [t, setT] = useState<Trupp>(() => vorschlag(max));
  const q = besatzer(w, insel) ?? offen[0];
  const feld = useMemo(() => stadtFeld(w, a, insel, false), [w, a, insel]);
  if (!q) return <Tafel titel="Alles frei" onZu={onZu}><p className="text-base font-semibold">Hier ist niemand Fremdes mehr.</p></Tafel>;
  const nein = truppHindernis(w, t, true);
  return (
    <Tafel titel={insel === 0 ? 'Eure Stadt befreien' : `${INSELN[insel]!.name} befreien`} onZu={onZu}>
      {offen.length > 1 && <div className="mb-2 flex flex-wrap gap-1.5">{offen.map((r) => <button key={r.insel} type="button" aria-pressed={insel === r.insel} onClick={() => { setInsel(r.insel); setStrand(0); onZeigen(r.insel); }} className={`${KNOPF} min-h-11 px-3 text-sm`} style={insel === r.insel ? { background: '#24405e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{r.insel === 0 ? 'Die Stadt' : INSELN[r.insel]!.name}</button>)}</div>}
      <p className="text-[15px] leading-snug font-semibold">{q.von} hat hier das Sagen. Alle Häuser stehen noch, aber Geld und Waren bekommt gerade {q.von}. {besatzung(w, q)} Leute passen auf. Holt ihre Fahne herunter!</p>
      <Truppwahl t={t} max={max} setzen={setT} />
      <Beistand w={w} />
      {feld && <Strandwahl straende={feld.f.straende.map((s, i) => ({ ...s, sagt: i ? 'Weiter Weg um die Stadt herum.' : 'Schnell da.' }))} strand={strand} onWahl={(i) => { setStrand(i); onZeigen(insel, feld.f.straende[i]!.land); }} />}
      {nein && <p className="mt-2 text-sm font-bold" style={{ color: ROT }}>{nein.grund}</p>}
      <div className={FUSS}><button type="button" onClick={onZu} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Später</button>
        <button type="button" disabled={!!nein || !feld} onClick={() => onLos(insel, strand, t)} className={`${KNOPF} flex-[2] bg-[#2f7d5b] p-3 text-base text-white`}>Befreien!</button></div>
      <p className="mt-1 text-xs leading-snug font-semibold">Das kostet nichts, denn alle helfen mit. Klappt es nicht, sind beim nächsten Mal zwei Aufpasser weniger da.</p>
    </Tafel>
  );
}

export type Sieg = { holen: { gold: number; waren: Lager }; ertrag: { gold: number; waren: Lager } };
/** Die Fahne ist geholt. Was nun? */
export function Siegtafel({ w, g, sieg, laeuft, onWahl, onHeim }: { w: Welt; g: Gefecht; sieg: Sieg; laeuft: boolean; onWahl: (art: 'geraubt' | 'besetzt') => void; onHeim: () => void }) {
  const name = g.gegen!.name;
  const karte = (art: 'geraubt' | 'besetzt', titel: string, bild: 'lager' | 'hoch', was: string, sagt: string, farbe: string) => (
    <button type="button" disabled={laeuft} onClick={() => onWahl(art)} className={`${KNOPF} flex w-full items-center gap-3 p-3 max-[350px]:p-2 text-left text-white`} style={{ background: farbe }}>
      <span className="grid size-12 max-[350px]:size-9 shrink-0 place-items-center rounded-xl bg-white/20"><Bild art={bild} gross={28} /></span>
      <span className="min-w-0 flex-1"><span className="block text-lg leading-tight font-black">{titel}</span><span className="line-clamp-2 text-sm leading-snug font-extrabold">{was}</span><span className="block text-xs leading-snug font-semibold opacity-90">{sagt}</span></span>
    </button>
  );
  return (
    <Tafel titel="Gewonnen!">
      <p className="text-base max-[350px]:text-sm leading-snug font-semibold">Die Fahne von {name} gehört euch. Was macht ihr?</p>
      <div className="mt-2 flex flex-col gap-2">
        {karte('geraubt', 'Alles ausrauben', 'lager', ladungText(sieg.holen, geldName(w), 3) || 'Hier ist gerade nichts zu holen', 'Einmal alles mitnehmen, dann fahrt ihr heim.', '#8a4a1f')}
        {karte('besetzt', 'Besetzen', 'hoch', `Jede Minute: ${ladungText(sieg.ertrag, geldName(w), 3) || 'fast nichts'}`, `Alles bleibt stehen, Geld und Waren bekommt ihr, bis ${name} sich befreit.`, '#24405e')}
      </div>
      <div className="mt-3 flex items-center gap-2"><p className="min-w-0 flex-1 text-sm font-semibold">{trocken(g)} von {g.leute.filter((p) => !p.hilft).length} sind trocken geblieben.</p><button type="button" disabled={laeuft} onClick={onHeim} className={`${KNOPF} min-h-11 bg-[#3b2a1a]/10 px-3 text-sm`}>Nichts nehmen</button></div>
    </Tafel>
  );
}
/** Verloren, oder die eigene Insel ist wieder frei. */
export function Fehdeergebnis({ g, onNochmal, onZu }: { g: Gefecht; onNochmal: () => void; onZu: () => void }) {
  const { art, name } = g.gegen!;
  const gut = g.phase === 'gewonnen';
  const rat = g.warum === 'heim' ? 'Ihr seid umgekehrt.' : g.warum === 'zeit' ? 'Es wurde dunkel. Schickt die Läufer früher zur Fahne.' : g.tuerme.some((t) => t.zu < 1) ? 'Alle sind durchnässt. Läufer drehen die Wachtürme zu, oder ihr landet auf der anderen Seite.' : 'Alle sind durchnässt. Lasst die Schilde vorgehen und die Spritzer dahinter stehen bleiben: Wer läuft, spritzt nicht.';
  return (
    <Tafel titel={gut ? 'Wieder frei!' : 'Diesmal nicht'} onZu={onZu}>
      <p className="text-base leading-snug font-semibold">{gut ? `${name} musste abziehen. Geld und Waren gehören wieder euch!` : art === 'frei' ? `${rat} Beim nächsten Mal sind zwei Aufpasser weniger da.` : `${rat} ${name} erfährt, dass ihr da wart.`}</p>
      <div className="mt-4 flex gap-2">{!gut && <button type="button" onClick={onNochmal} className={`${KNOPF} flex-1 bg-[#e2ad3b] p-3 text-base`}>Noch einmal</button>}<button type="button" onClick={onZu} className={`${KNOPF} flex-1 p-3 text-base`} style={gut ? { background: '#2f7d5b', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{gut ? 'Hurra!' : art === 'frei' ? 'Später' : 'Nach Hause'}</button></div>
    </Tafel>
  );
}
export function Neuestafel({ w, neues, onZu, onBefreien, onTurm, onWelt }: { w: Welt; neues: readonly Neuigkeit[]; onZu: () => void; onBefreien: () => void; onTurm: () => void; onWelt: (name: string) => void }) {
  const [frei, schlimm] = [w.besetzt.some((q) => !q.frei), neues.find((q) => q.art === 'geraubt' || q.art === 'ende')];
  return (
    <Tafel titel="Was inzwischen geschah" onZu={onZu}>
      <ul className="flex flex-col gap-2">{neues.map((q, i) => { const t = neuigkeitText(q, geldName(w)); return <li key={i} className="rounded-2xl bg-white/70 p-3" style={{ borderLeft: `6px solid ${t.schlimm ? ROT : '#2f7d5b'}` }}><p className="text-base leading-snug font-black">{t.titel}</p><p className="text-sm leading-snug font-semibold">{t.text}</p></li>; })}</ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {frei && <button type="button" onClick={onBefreien} className={`${KNOPF} flex-1 bg-[#2f7d5b] p-3 text-base text-white`}>Befreien!</button>}
        {!frei && schlimm && <button type="button" onClick={onTurm} className={`${KNOPF} flex-1 bg-[#e2ad3b] p-3 text-base`}>Wachturm bauen</button>}
        {!frei && schlimm && <button type="button" onClick={() => onWelt(schlimm.name)} className={`${KNOPF} flex-1 bg-[#24405e] p-3 text-base text-white`}>Zu {schlimm.name}</button>}
        <button type="button" onClick={onZu} className={`${KNOPF} flex-1 bg-[#3b2a1a]/10 p-3 text-base`}>Gut</button>
      </div>
    </Tafel>
  );
}
