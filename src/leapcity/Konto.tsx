import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { abmelden, anmelden, kontoBeobachten, kontoJetzt, passwortNeuSetzen, registrieren, type Konto } from '../shell/konto';
import type { AlterStand, Halter, Sicherungslage } from './halter';
import { einladungslink } from '../shell/einladung';
import { stufe, type Stand } from './stand';

/** Anmelden im Spiel und die Sicherung des Spielstands. Dieselben Konten wie in der Spielesammlung. */
const feld = 'mt-1 w-full rounded-xl px-4 text-lg text-white placeholder:text-white/40';
const feldStil = { minHeight: 52, background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.25)', userSelect: 'text', WebkitUserSelect: 'text' } as const;
const Taste = ({ children, stark, ...q }: { children: ReactNode; stark?: boolean; onClick?: () => void; type?: 'submit' | 'button'; disabled?: boolean }) => (
  <button type="button" {...q} data-haupt={stark ? 'ja' : undefined} className="w-full rounded-xl px-5 text-left text-lg font-semibold active:scale-[.98] disabled:opacity-50" style={{ minHeight: 52, touchAction: 'manipulation', background: stark ? '#ffb648' : 'rgba(255,255,255,.1)', color: stark ? '#17232a' : '#fff' }}>{children}</button>
);
const deutsch = (m: string) => (/invalid login/i.test(m) ? 'Name oder Passwort stimmt nicht.' : /fetch|network|load failed/i.test(m) ? 'Kein Internet. Nur zum Anmelden brauchst du kurz Netz, danach geht Spielen auch ohne.' : m);
export const LAGE: Record<Sicherungslage, string> = { ohne: 'Nur auf diesem Gerät gespeichert', laeuft: 'Wird gesichert …', gesichert: '✓ Im Konto gesichert', offen: 'Kein Netz. Wird später gesichert' };
export const kurz = (s: Stand) => `Stufe ${stufe(s.xp).stufe} · Kapitel ${s.geschichte + 1} · ${s.blaetter.length} Blätter · ${s.taler} Taler`;
export const useKonto = (): Konto | null => { const [k, setK] = useState(kontoJetzt); useEffect(() => kontoBeobachten(setK), []); return k; };

/** Wer spielt hier, und ist es sicher? Steht im Hauptmenü und in der Pause immer an derselben Stelle ganz oben. */
export function Kontozeile({ konto, lage, onKonto }: { konto: Konto | null; lage: Sicherungslage; onKonto: () => void }) {
  const farbe = !konto ? '#ff8a7a' : lage === 'gesichert' ? '#8fe3a4' : '#ffd98a';
  return (
    <button type="button" onClick={onKonto} className="flex max-w-full items-center gap-3 self-start rounded-xl py-1.5 pl-2 pr-4 text-left leading-tight text-white active:scale-[.98]" style={{ minHeight: 52, touchAction: 'manipulation', background: 'rgba(8,24,34,.88)', boxShadow: `inset 0 0 0 2px ${farbe}` }}>
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full text-lg font-black" style={{ background: farbe, color: '#10212b' }}>{konto ? konto.name.slice(0, 1).toUpperCase() : '!'}</span>
      <span className="min-w-0"><span className="block truncate text-base font-black">{konto ? `Angemeldet als ${konto.name}` : 'Nicht angemeldet'}</span><span className="block text-[13px] font-semibold text-white/85" role="status">{konto && lage === 'ohne' ? LAGE.laeuft : LAGE[konto ? lage : 'ohne']}</span></span>
    </button>
  );
}

export function KontoTafel({ lage, stand, onAlte, onFertig, onAb }: { lage: Sicherungslage; stand: Stand; onAlte: () => void; onFertig: () => void; onAb: () => void }) {
  const konto = useKonto();
  const [art, setArt] = useState<'neu' | 'da' | 'vergessen'>(stand.begonnen ? 'da' : 'neu');
  const [ab, setAb] = useState(false);
  const [name, setName] = useState('');
  const [wort, setWort] = useState('');
  const [code, setCode] = useState('');
  const [offen, setOffen] = useState(false);
  const [fehler, setFehler] = useState('');
  const [laeuft, setLaeuft] = useState(false);
  const [geteilt, setGeteilt] = useState(false);
  if (konto) {
    const einladen = async () => {
      const text = `Komm nach LEAP CITY! ${einladungslink(`${window.location.origin}/`, 'FLORIAN2026')}\n\nLink antippen, Spielnamen und Passwort ausdenken, fertig. Der Einladungscode steht schon drin. Eine E-Mail brauchst du nicht.`;
      try { if (navigator.share) await navigator.share({ title: 'LEAP CITY', text }); else { await navigator.clipboard.writeText(text); setGeteilt(true); } } catch { /* abgebrochen */ }
    };
    return <>
      <p className="text-lg">Angemeldet als <b>{konto.name}</b></p>
      <p className="font-semibold" role="status" style={{ color: lage === 'gesichert' ? '#8fe3a4' : '#ffd98a' }}>{LAGE[lage]}</p>
      <p className="text-white/80">{stand.begonnen ? kurz(stand) : 'Noch kein Spiel begonnen.'}</p>
      <p className="text-white/80">Melde dich auf einem anderen Gerät mit demselben Namen an, dann geht es dort weiter.</p>
      <Taste stark disabled={lage === 'laeuft'} onClick={onFertig}>{lage === 'laeuft' ? 'Spielstand wird geholt …' : 'Los geht’s'}</Taste>
      <Taste onClick={() => void einladen()}>{geteilt ? '✓ Kopiert, jetzt verschicken' : 'Freunde einladen'}</Taste>
      <Taste onClick={onAlte}>Frühere Spielstände</Taste>
      {ab ? <div className="flex flex-col gap-2 rounded-xl p-3" style={{ background: 'rgba(255,255,255,.08)' }}><p>Ohne Konto kannst du nicht spielen. Weißt du dein Passwort noch?</p><Taste stark onClick={() => setAb(false)}>Angemeldet bleiben</Taste><Taste onClick={() => { abmelden(); setAb(false); onAb(); }}>Ja, abmelden</Taste></div>
        : <button type="button" className="self-start text-white/70 underline" style={{ minHeight: 44 }} onClick={() => setAb(true)}>Abmelden</button>}
    </>;
  }
  const senden = async (e: FormEvent) => {
    e.preventDefault(); setFehler(''); setLaeuft(true);
    try { const n = name.trim(); if (art === 'neu') await registrieren(n, wort, code.trim()); else if (art === 'vergessen') await passwortNeuSetzen(n, code.trim(), wort); else await anmelden(n, wort); } catch (x) { setFehler(deutsch(x instanceof Error && x.message ? x.message : 'Das hat gerade nicht geklappt.')); } finally { setLaeuft(false); }
  };
  return <>
    {stand.begonnen ? <p className="rounded-xl p-3 font-semibold" style={{ background: 'rgba(143,227,164,.18)' }}>Auf diesem Gerät liegt ein Spielstand: {kurz(stand)}. Er bleibt erhalten und kommt mit in dein Konto.</p>
      : <p className="text-white/85">Zum Spielen brauchst du ein Konto. Dann geht dein Spielstand nie verloren und ist auf jedem Gerät da.</p>}
    <div className="grid grid-cols-2 gap-2">{([['neu', 'Neu hier'], ['da', 'Ich hab eins']] as const).map(([q, t]) => <button key={q} type="button" aria-pressed={art === q} onClick={() => { setArt(q); setFehler(''); }} className="rounded-xl font-bold" style={{ minHeight: 48, background: art === q ? '#fff' : 'rgba(255,255,255,.1)', color: art === q ? '#17232a' : '#fff' }}>{t}</button>)}</div>
    <form onSubmit={(e) => void senden(e)} className="flex flex-col gap-3">
      <label className="font-semibold">Spielname<input className={feld} style={feldStil} value={name} onChange={(e) => setName(e.target.value)} placeholder="nicht dein echter Name" autoComplete="username" autoCapitalize="off" required /></label>
      <label className="font-semibold">{art === 'vergessen' ? 'Neues Passwort' : 'Passwort'}<input className={feld} style={feldStil} value={wort} onChange={(e) => setWort(e.target.value)} type={offen ? 'text' : 'password'} autoComplete={art === 'da' ? 'current-password' : 'new-password'} required /></label>
      <label className="flex items-center gap-3 text-white/85" style={{ minHeight: 44 }}><input type="checkbox" className="size-6" checked={offen} onChange={(e) => setOffen(e.target.checked)} />Passwort zeigen</label>
      {art !== 'da' && <label className="font-semibold">Einladungscode<input className={feld} style={feldStil} value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" required /><span className="mt-1 block text-sm font-normal text-white/75">Den hat jeder, der schon mitspielt.</span></label>}
      {fehler && <p role="alert" className="rounded-xl p-3 font-semibold" style={{ background: 'rgba(255,107,94,.25)' }}>{fehler}</p>}
      <Taste stark type="submit" disabled={laeuft}>{laeuft ? 'Einen Moment …' : art === 'neu' ? 'Konto anlegen' : art === 'da' ? 'Anmelden' : 'Neues Passwort setzen'}</Taste>
      {art === 'da' && <button type="button" className="self-start text-white/70 underline" style={{ minHeight: 44 }} onClick={() => setArt('vergessen')}>Passwort vergessen?</button>}
    </form>
    <Taste onClick={onAlte}>Frühere Spielstände</Taste>
  </>;
}

export function AlteStaende({ halter, onHolen }: { halter: Halter | null; onHolen: (s: Stand) => void }) {
  const [liste, setListe] = useState<AlterStand[] | null>(null);
  const [wahl, setWahl] = useState<number | null>(null);
  useEffect(() => { let weg = false; void (halter?.alteStaende() ?? Promise.resolve([])).then((q) => { if (!weg) setListe(q); }); return () => { weg = true; }; }, [halter]);
  if (!liste) return <p role="status">Schaue nach …</p>;
  if (!liste.length) return <p>Hier liegen noch keine früheren Spielstände. Ab jetzt hebt das Spiel sie von selbst auf.</p>;
  return <>
    <p className="text-white/80">Tippe einen an. Dein jetziger Stand wird vorher aufgehoben.</p>
    {liste.map((q, i) => <div key={`${q.am}-${q.woher}`} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,.08)' }}>
      <button type="button" className="w-full text-left" style={{ minHeight: 44 }} aria-expanded={wahl === i} onClick={() => setWahl(wahl === i ? null : i)}><span className="block font-bold">{new Date(q.am).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {q.woher}</span><span className="block text-sm text-white/80">{kurz(q.stand)}</span></button>
      {wahl === i && <div className="mt-2"><Taste stark onClick={() => onHolen(q.stand)}>Diesen zurückholen</Taste></div>}
    </div>)}
  </>;
}
