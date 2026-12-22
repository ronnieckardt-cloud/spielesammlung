import {
  ARTEN, ART_NAME, KISTEN, STUFEN, ZEITSTERN, offen, sterneGesamt, type Art, type Lauf, type Stand,
} from './auftrag';

import { MUSCHELN } from './fuss';
import { LACKE, WAGEN, lackOffen, wagenOffen, type Wahl } from './garage';

const WAS: Record<Art, string> = {
  lieferung: 'Kisten laden und heil ans Ziel bringen. Harte Stöße kosten eine Kiste.',
  rennen: 'Durch alle Tore, bevor die Zeit um ist.',
  drift: '45 Sekunden rutschen. Lange Ketten zählen mehr, ein Stoß löscht sie.',
};

function Sterne({ zahl, gross }: { zahl: number; gross?: boolean }) {
  return (
    <span role="img" aria-label={`${zahl} von 3 Sternen`} className={`flex justify-center ${gross ? 'gap-2' : 'gap-px'}`}>
      {[1, 2, 3].map((n) => (
        <svg key={n} viewBox="0 0 24 24" aria-hidden="true" className={gross ? 'size-12' : 'size-3.5'}>
          <path
            d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.5l-5.9 3.3 1.3-6.7L2.5 9.5l6.6-.8z"
            fill={n <= zahl ? '#ffb01f' : 'none'}
            stroke={n <= zahl ? '#ffb01f' : 'rgb(255 255 255 / 0.55)'}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

function Rahmen({ titel, kinder }: { titel: string; kinder: React.ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titel} className="absolute inset-0 z-20 overflow-y-auto bg-black/65">
      <div className="flex min-h-full items-center justify-center p-4" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}>
        <div className="w-full max-w-md rounded-3xl p-4 text-white" style={{ background: '#1c2733' }}>{kinder}</div>
      </div>
    </div>
  );
}

export function AuftragsTafel({ stand, onStart, onZu }: { stand: Stand; onStart: (a: Art, s: number) => void; onZu: () => void }) {
  return (
    <Rahmen
      titel="Aufträge"
      kinder={
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-black">Aufträge</h2>
            <span className="text-sm font-bold">{sterneGesamt(stand)} von {ARTEN.length * STUFEN * 3} Sternen</span>
          </div>
          {ARTEN.map((art) => (
            <section key={art} className="mt-4">
              <h3 className="text-lg leading-tight font-black">{ART_NAME[art]}</h3>
              <p className="mt-0.5 text-sm text-white/80">{WAS[art]}</p>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {Array.from({ length: STUFEN }, (_, i) => {
                  const stufe = i + 1;
                  const frei = offen(stand, art, stufe);
                  const s = stand[art][i] ?? 0;
                  // Die nächste offene Stufe ist gefüllt: Dort geht es weiter.
                  const dran = frei && s === 0;
                  return (
                    <button
                      key={stufe}
                      type="button"
                      disabled={!frei}
                      onClick={() => onStart(art, stufe)}
                      aria-label={`${ART_NAME[art]} Stufe ${stufe}, ${frei ? `${s} von 3 Sternen` : 'noch gesperrt'}`}
                      className="druckbar grid h-14 place-content-center rounded-xl text-lg leading-tight font-black"
                      style={{
                        background: dran ? '#ffb01f' : frei ? '#33475a' : 'transparent',
                        color: dran ? '#1b1405' : '#ffffff',
                        border: frei ? 'none' : '1px dashed rgb(255 255 255 / 0.35)',
                        opacity: frei ? 1 : 0.6,
                      }}
                    >
                      {stufe}
                      {!frei ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true" className="mx-auto size-3.5"><path d="M6 11V8a6 6 0 0112 0v3h1v10H5V11zm3 0h6V8a3 3 0 00-6 0z" fill="currentColor" fillRule="evenodd" /></svg>
                      ) : dran ? <span className="text-[11px]">Los</span> : <Sterne zahl={s} />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          <button type="button" onClick={onZu} className="spielknopf mt-5 w-full justify-center font-bold">Frei weiterfahren</button>
        </>
      }
    />
  );
}

/** Was geschafft ist und was zum nächsten Stern gefehlt hat. */
function saetze(l: Lauf): string[] {
  const { auftrag: a } = l;
  if (l.ausgang === 'bruch') return ['Alle Kisten sind heruntergefallen. Fahr vor Kreuzungen langsamer.'];
  if (a.art === 'drift') {
    const naechste = a.marken.find((m) => l.punkte < m);
    return [`${l.punkte} Punkte.`, naechste ? `Für den nächsten Stern brauchst du ${naechste}.` : 'Mehr Sterne gibt es hier nicht!'];
  }
  if (l.ausgang === 'zeit') {
    return [a.art === 'rennen' ? `Die Zeit ist um. Du warst bei Tor ${l.naechstes + 1} von ${a.ziele.length}.` : 'Die Zeit ist um.'];
  }
  const s = [`${Math.floor(l.rest)} Sekunden übrig.`];
  if (a.art === 'lieferung') s.push(l.kisten === KISTEN ? 'Alle Kisten heil.' : `${l.kisten} von ${KISTEN} Kisten heil. Für den Stern müssen alle ankommen.`);
  if (l.rest / a.frist < ZEITSTERN) s.push(`Mit ${Math.ceil(a.frist * ZEITSTERN)} Sekunden Rest gibt es den Zeit-Stern.`);
  return s;
}

export function ErgebnisTafel({ lauf, xp, neu, stand, onStart, onAlle, onZu }: {
  lauf: Lauf; xp: number; neu: string[]; stand: Stand; onStart: (a: Art, s: number) => void; onAlle: () => void; onZu: () => void;
}) {
  const { art, stufe } = lauf.auftrag;
  const gut = lauf.ausgang === 'geschafft';
  const weiter = stufe < STUFEN && offen(stand, art, stufe + 1);
  const gold = { background: '#ffb01f', color: '#1b1405', borderColor: '#ffb01f' };
  return (
    <Rahmen
      titel="Ergebnis"
      kinder={
        <div className="text-center">
          <p className="text-sm font-bold text-white/80">{ART_NAME[art]}, Stufe {stufe}</p>
          <h2 className="mt-1 text-3xl font-black">{gut ? 'Geschafft!' : 'Knapp daneben'}</h2>
          <div className="mt-3"><Sterne zahl={lauf.sterne} gross /></div>
          {saetze(lauf).map((s) => <p key={s} className="mt-2 text-base">{s}</p>)}
          {xp > 0 && <p className="mt-2 font-bold" style={{ color: '#c9b6ff' }}>+{xp} XP</p>}
          {neu.length > 0 && <p className="mt-2 font-bold">Neu in der Garage: {neu.join(', ')}</p>}
          <div className="mt-5 grid gap-2">
            {weiter && gut && (
              <button type="button" onClick={() => onStart(art, stufe + 1)} className="spielknopf justify-center font-black" style={gold}>Weiter mit Stufe {stufe + 1}</button>
            )}
            <button type="button" onClick={() => onStart(art, stufe)} className="spielknopf justify-center font-bold" style={weiter && gut ? undefined : gold}>Nochmal</button>
            <button type="button" onClick={onAlle} className="spielknopf justify-center font-bold">Alle Aufträge</button>
            <button type="button" onClick={onZu} className="spielknopf justify-center font-bold">Frei fahren</button>
          </div>
        </div>
      }
    />
  );
}

const Schloss = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4"><path d="M6 11V8a6 6 0 0112 0v3h1v10H5V11zm3 0h6V8a3 3 0 00-6 0z" fill="currentColor" fillRule="evenodd" /></svg>
);

/** Seitenriss je Wagenart — die Form unterscheidet sie, nicht nur der Name. */
const RISS: Record<string, string> = {
  pickup: 'M4 27h7a6 6 0 0112 0h30a6 6 0 0112 0h7v-7l-12-3-7-9H36v9H4z',
  kombi: 'M4 27h7a6 6 0 0112 0h30a6 6 0 0112 0h7v-8l-12-3-9-9H7z',
  limousine: 'M4 27h7a6 6 0 0112 0h30a6 6 0 0112 0h7v-7l-13-3-9-8H26l-9 8-13 1z',
  flach: 'M4 27h7a6 6 0 0112 0h30a6 6 0 0112 0h7v-5l-21-5-10-6H27l-11 6-12 2z',
};

export function GarageTafel({ sterne, muscheln, wahl, onWahl, onZu }: {
  sterne: number; muscheln: number; wahl: Wahl; onWahl: (w: Wahl) => void; onZu: () => void;
}) {
  const lack = `#${LACKE[wahl.lack]!.farbe.toString(16).padStart(6, '0')}`;
  return (
    <Rahmen
      titel="Garage"
      kinder={
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-black">Garage</h2>
            <span className="text-sm font-bold">{sterne} Sterne, {muscheln} von {MUSCHELN.length} Muscheln</span>
          </div>
          <p className="mt-1 text-sm text-white/80">Alle Autos fahren sich gleich. Such dir aus, was dir gefällt.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {WAGEN.map((w, i) => {
              const frei = wagenOffen(i, sterne);
              const an = wahl.wagen === i;
              return (
                <button
                  key={w.art}
                  type="button"
                  disabled={!frei}
                  aria-pressed={an}
                  onClick={() => onWahl({ ...wahl, wagen: i })}
                  className="druckbar rounded-2xl px-3 py-2 text-left"
                  style={{ background: '#2a3a4a', border: `3px solid ${an ? '#ffb01f' : 'transparent'}`, opacity: frei ? 1 : 0.6 }}
                >
                  <svg viewBox="0 0 76 36" aria-hidden="true" className="w-full">
                    <path d={RISS[w.art]} fill={frei ? lack : '#7b8894'} />
                    <circle cx="17" cy="28" r="5" fill="#0f1418" /><circle cx="59" cy="28" r="5" fill="#0f1418" />
                  </svg>
                  <span className="block font-black">{w.name}</span>
                  <span className="flex items-center gap-1 text-sm">{an ? 'Fährst du gerade' : frei ? 'Nehmen' : <><Schloss /> ab {w.ab} Sternen</>}</span>
                </button>
              );
            })}
          </div>
          <h3 className="mt-4 text-lg font-black">Lack</h3>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {LACKE.map((l, i) => {
              const frei = lackOffen(i, sterne, muscheln);
              const an = wahl.lack === i;
              const preis = l.ab < 0 ? 'alle Muscheln' : `${l.ab} Sterne`;
              return (
                <button
                  key={l.name}
                  type="button"
                  disabled={!frei}
                  aria-pressed={an}
                  aria-label={`${l.name}${frei ? '' : `, gesperrt, ${preis}`}`}
                  onClick={() => onWahl({ ...wahl, lack: i })}
                  className="druckbar rounded-xl p-1.5 text-center"
                  style={{ background: '#2a3a4a', border: `3px solid ${an ? '#ffb01f' : 'transparent'}` }}
                >
                  <span className="mx-auto grid h-9 w-full place-items-center rounded-lg" style={{ background: `#${l.farbe.toString(16).padStart(6, '0')}`, opacity: frei ? 1 : 0.45 }}>
                    {!frei && <Schloss />}
                  </span>
                  <span className="mt-1 block text-[11px] leading-tight font-bold break-words hyphens-auto">{frei ? l.name : preis}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={onZu} className="spielknopf mt-5 w-full justify-center font-black" style={{ background: '#ffb01f', color: '#1b1405', borderColor: '#ffb01f' }}>Fertig</button>
        </>
      }
    />
  );
}
