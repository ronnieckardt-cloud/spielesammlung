import { HAUSMISSIONEN, hausTitel } from './hausmission';
import { SCHAETZE } from './raeume';
import { AUSSICHTEN, BLAETTER, KUEREN, RENNEN, SEITEN, SPRUENGE } from './orte';
import { KAPPEN, LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN } from './radorte';
import { PARCOURS } from './parkour';
import { LAVA, PROBEN, RADPROBEN, RIVALEN, ZURUFE } from './proben';
import { RADGEWINNE, type Stand } from './stand';
import { RADTRICKS, TRICKARTEN, TRICKS } from './tricks';

const Sterne = ({ n }: { n: number }) => <span aria-label={`${n} von 3 Sternen`} className="shrink-0 tracking-wider">{[1, 2, 3].map((i) => <span key={i} style={{ color: n >= i ? '#ffc94d' : 'rgba(255,255,255,.3)' }}>{n >= i ? '★' : '☆'}</span>)}</span>;
/** Die Bewegungen des Parkour und wie sie auf dem Handy gehen. */
const PARKOUR: readonly (readonly [string, string])[] = [
  ['Katzensprung', 'ÜBER, frontal und schnell: beide Hände auf die Mauer, Beine durch'], ['Flanke', 'ÜBER, etwas langsamer oder gleich nach einem Katzensprung: eine Hand stützt, die Beine fliegen zur Seite'], ['Lazy Vault', 'ÜBER, schräg angelaufen: seitlich sitzend darüber'],
  ['Dash Vault', 'ÜBER bei vollem Tempo über etwas Langes: Füße voran'], ['Hürdenschritt', 'ÜBER bei etwas Niedrigem, ohne die Hände'], ['Klettern', 'Auf die Wand zulaufen und dranbleiben'], ['Hängen und Hangeln', 'An der Kante: Stick zur Wand zieht hoch, zur Seite hangelt'],
  ['Armsprung', 'Im Sprung an eine Dachkante fliegen'], ['Rolle', 'ROLLE, kurz bevor du unten ankommst'], ['Präzisionssprung', 'Auf etwas Schmales springen und den Stick vorher loslassen'],
];
const Haken = ({ da }: { da: boolean }) => <span className="shrink-0" style={{ color: da ? '#8fe3a4' : 'rgba(255,255,255,.45)' }}>{da ? '✓ geschafft' : 'offen'}</span>;
/** Was Flo schon gefunden hat und wo der Rest steckt. Die Hinweise auf die Seiten sind kleine Rätsel zur Stadt. */
export function Fundbuch({ stand }: { stand: Stand }) {
  const kasten = 'rounded-xl bg-white/[.07] p-3';
  return (
    <div className="flex flex-col gap-3">
      <section className={kasten}><h3 className="text-lg font-black">Goldene Ginkgoblätter</h3><p className="text-white/80">{stand.blaetter.length} von {BLAETTER.length}. Steig auf eine Aussicht: Dann erscheinen die Blätter der Umgebung auf dem Stadtplan.</p><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#e0a92e]" style={{ width: `${(stand.blaetter.length / BLAETTER.length) * 100}%` }} /></div></section>
      <section className={kasten}><h3 className="text-lg font-black">Die Seiten des Zauberlehrlings</h3>
        <ul className="mt-1 flex flex-col gap-2">{SEITEN.map((q, i) => { const da = stand.seiten.includes(q.id); return <li key={q.id} className="flex gap-2.5"><span className="w-5 shrink-0 font-bold" style={{ color: da ? '#8fe3a4' : 'rgba(255,255,255,.6)' }}>{da ? '✓' : i + 1}</span><span className={da ? 'font-serif italic' : 'text-white/85'}>{da ? q.vers : q.hinweis}</span></li>; })}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Häuser von innen</h3><p className="text-white/80">An der Haustür erscheint ein Knopf. Drinnen leuchtet, was eine Geschichte hat.</p>
        {HAUSMISSIONEN.map((m) => { const l = SCHAETZE.filter((q) => q.raum === m.raum); return <div key={m.id} className="mt-2 border-t border-white/15 pt-1.5"><p className="flex justify-between gap-2 font-bold"><span>{hausTitel(m.raum)}</span><span className="shrink-0 text-white/70">{l.filter((q) => stand.schaetze.includes(q.id)).length} / {l.length}</span></p><p className="flex justify-between gap-2"><span>Aufgabe: {m.name}</span><Haken da={stand.haeuser.includes(m.id)} /></p><ul className="mt-1 flex flex-col gap-1.5">{l.filter((q) => stand.schaetze.includes(q.id)).map((q) => <li key={q.id}><span className="font-bold">{q.was}</span><span className="text-white/80">: {q.satz}</span></li>)}</ul></div>; })}</section>
      <section className={kasten}><h3 className="text-lg font-black">Aussichten</h3><ul className="mt-1 flex flex-col gap-1.5">{AUSSICHTEN.map((q) => { const da = stand.aussichten.includes(q.id); return <li key={q.id}><span className="font-bold">{da ? '✓ ' : ''}{q.name}</span>{da && <span className="text-white/80">: {q.text}</span>}</li>; })}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Parkour</h3><ul className="mt-1 flex flex-col gap-1.5">{PARKOUR.map(([n, wie]) => <li key={n}><span className="font-bold">{n}</span><span className="text-white/80">: {wie}</span></li>)}</ul>
        <ul className="mt-2 border-t border-white/15 pt-1.5">{PARCOURS.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name} <span className="text-white/60">Gold ab {q.gold} s</span></span><Sterne n={stand.parcours[q.id] ?? 0} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Der Boden ist Lava</h3><ul className="mt-1">{LAVA.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name}</span><Sterne n={stand.lava[q.id] ?? 0} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Trickproben</h3><ul className="mt-1">{PROBEN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name}</span><Haken da={stand.proben.includes(q.id)} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">F-L-O-H</h3><p className="text-white/80">Einer springt vor, der andere macht nach. Wer patzt, bekommt einen Buchstaben.</p><ul className="mt-1">{RIVALEN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span>{q.wer}</span><Haken da={stand.duelle.includes(q.id)} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Sprungproben</h3><ul className="mt-1">{SPRUENGE.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name} <span className="text-white/60">{q.weit} m</span></span><Sterne n={stand.spruenge[q.id] ?? 0} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Tricks und Küren</h3>
        <p className="text-white/80">In der Luft: TRICK tippen, der Stick wählt. Verschiedenes hintereinander vervielfacht die Punkte. Sie zählen, sobald du kurz stehen bleibst.{stand.kuer > 0 && ` Deine beste Kür: ${stand.kuer.toLocaleString('de-DE')}.`}</p>
        <ul className="mt-1.5">{TRICKARTEN.map((q) => <li key={q} className="flex justify-between gap-2"><span>{TRICKS[q].name}</span><span className="text-white/70">{TRICKS[q].wie}</span></li>)}</ul>
        <ul className="mt-2 border-t border-white/15 pt-1.5">{KUEREN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name}</span><Sterne n={stand.kueren[q.id] ?? 0} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Rennen</h3><ul className="mt-1">{RENNEN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name} <span className="text-white/60">Gold ab {q.gold} s</span></span><Sterne n={stand.rennen[q.id] ?? 0} /></li>)}</ul></section>
    </div>
  );
}

/** Tildas Gästebuch: alles, was Flo auf dem Rad geschafft hat. */
export function Gaestebuch({ stand }: { stand: Stand }) {
  const r = stand.rad;
  const kasten = 'rounded-xl bg-white/[.07] p-3';
  const liste = (q: readonly { id: string; name: string }[], w: Record<string, number>, dazu?: (id: string) => string) => <ul className="mt-1">{q.map((s) => <li key={s.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{s.name} {dazu && <span className="text-white/60">{dazu(s.id)}</span>}</span><Sterne n={w[s.id] ?? 0} /></li>)}</ul>;
  const stufen = ['', 'leicht', 'mittel', 'schwer'];
  return (
    <div className="flex flex-col gap-3">
      <section className={kasten}><h3 className="text-lg font-black">Trial-Sektionen</h3><p className="text-white/80">Drei Sterne heißt: null Fehler. {RADGEWINNE.null.frei(r) ? 'Alle geschafft, der goldene Floh gehört dir.' : 'Wer das in allen acht schafft, gewinnt den goldenen Floh.'}</p>{liste(SEKTIONEN, r.sektionen, (id) => stufen[SEKTIONEN.find((q) => q.id === id)!.schwer]!)}</section>
      <section className={kasten}><h3 className="text-lg font-black">Dachlinien</h3><p className="text-white/80">Der Bauaufzug bringt dich hinauf.</p>{liste(LINIEN, r.linien)}</section>
      <section className={kasten}><h3 className="text-lg font-black">Radrennen</h3>{liste(RADRENNEN, r.rennen, (id) => `Gold ab ${RADRENNEN.find((q) => q.id === id)!.gold} s`)}</section>
      <section className={kasten}><h3 className="text-lg font-black">Shows und Tricks</h3>
        <p className="text-white/80">In der Luft: TRICK tippen, der Stick wählt. Auf dem Hinterrad bleibt der Punktetopf offen.{r.show > 0 && ` Deine beste Show: ${r.show.toLocaleString('de-DE')}.`}</p>
        <ul className="mt-1.5">{TRICKARTEN.map((q) => <li key={q} className="flex justify-between gap-2"><span>{RADTRICKS[q].name}</span><span className="text-white/70">{RADTRICKS[q].wie}</span></li>)}</ul>
        <div className="mt-2 border-t border-white/15 pt-1.5">{liste(RADSHOWS, r.shows)}</div></section>
      <section className={kasten}><h3 className="text-lg font-black">Tilda ruft</h3><p className="text-white/80">Sie ruft einen Trick, du drehst ihn. Drei Patzer, dann ist Schluss.</p>{liste(ZURUFE, r.zurufe)}</section>
      <section className={kasten}><h3 className="text-lg font-black">Trickproben</h3><ul className="mt-1">{RADPROBEN.map((q) => <li key={q.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{q.name}</span><Haken da={r.proben.includes(q.id)} /></li>)}</ul></section>
      <section className={kasten}><h3 className="text-lg font-black">Goldene Ventilkappen</h3><p className="text-white/80">{r.kappen.length} von {KAPPEN.length}. Sie liegen auf Kisten, Mauern und Autodächern. Der Stadtplan zeigt die in deiner Nähe.</p><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#f2b632]" style={{ width: `${(r.kappen.length / KAPPEN.length) * 100}%` }} /></div></section>
    </div>
  );
}
