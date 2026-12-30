import type { GameApi } from '../core/types';
import { spiele } from '../core/registry';
import { bestwert, fortschrittLesen, zuletztGespielt } from './speicher';
import { heute, stufeAus } from './fortschritt';
import {
  istGeschafft,
  standFuer,
  standFuerHeute,
  tagesaufgaben,
  type Aufgabe,
  type Tagesstand,
} from './herausforderungen';
import { BunterGrund } from './BunterGrund';
import { OnlineAnzeige } from './OnlineAnzeige';
import { Spielkachel } from './Spielkachel';
import { Stufenkarte } from './Stufenkarte';
import type { Konto } from './konto';

/**
 * Die Startseite als **Spiele-Zentrale**, nicht als Regal.
 *
 * Vorher war die Startseite das Kachelraster plus Kopfzeile. Mit zwanzig
 * Spielen war das eine Wand aus Symbolen, die scrollte — und alles, was
 * nicht Kachel war (Bestenliste, Duelle), lag darunter außer Sicht.
 *
 * Jetzt beantwortet die Seite von oben nach unten vier Fragen, in der
 * Reihenfolge, in der ein Kind sie stellt:
 *
 * 1. „Bin ich das?" — Begrüßung und Stufe.
 * 2. „Wo war ich?" — die Weiterspielen-Karte, der größte Knopf der Seite.
 * 3. „Was kann ich als Nächstes holen?" — die nächsten Ziele.
 * 4. „Was gibt's noch?" — eine Auswahl Spiele, der Rest hinter einem Knopf.
 *
 * Das vollständige Raster liegt auf einer **eigenen** Seite. Es musste hier
 * nicht bleiben: Wer gezielt ein bestimmtes Spiel sucht, geht auf „Spiele";
 * wer nur weiterspielen will, tippt oben. Vorher bediente eine einzige
 * lange Seite beide Fälle schlecht.
 */

/**
 * Die große Karte: ein Tipp, und man ist wieder da, wo man aufgehört hat.
 *
 * Sie ist bewusst der größte und einzige helle Knopf des oberen Bereichs.
 * In neun von zehn Fällen ist genau das die Absicht, mit der die App
 * geöffnet wird — dann darf man dafür nicht suchen müssen.
 */
function Weiterkarte({ spiel, onSpielen }: { spiel: GameApi; onSpielen: (id: string) => void }) {
  const beste = bestwert(spiel.id);
  const Icon = spiel.Icon;

  return (
    <button
      type="button"
      onClick={() => onSpielen(spiel.id)}
      className="druckbar rein-von-unten flex w-full items-center gap-4 rounded-3xl border border-white/25 bg-white/18 p-4 text-left backdrop-blur-sm"
      style={{ animationDelay: '120ms' }}
    >
      {/* Größe über eine Hülle statt über das Symbol selbst: `GameApi.Icon`
          nimmt laut Schnittstelle nur `className`, und die Schnittstelle
          wird für so etwas nicht angefasst. */}
      <span
        className="block shrink-0"
        style={{ inlineSize: 'calc(var(--kachel) * 1.15)', blockSize: 'calc(var(--kachel) * 1.15)' }}
      >
        <Icon className="size-full rounded-2xl shadow-lg" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold tracking-wide text-white/70 uppercase">
          Weiterspielen
        </span>
        <span className="block truncate text-xl font-black text-white">{spiel.title}</span>
        <span className="block text-xs text-white/75">
          {beste > 0 ? `Beste Punktzahl: ${beste}` : 'Noch keine Punkte — auf geht’s!'}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-xl text-indigo-700"
        style={{ boxShadow: 'var(--schatten-2)' }}
      >
        ▶
      </span>
    </button>
  );
}

/**
 * Die Wortmarke „FLOW GAMES".
 *
 * **Bewusst nicht die große `.wortmarke`-Maschinerie aus der Startseite von
 * früher.** Die baut ihre Räumlichkeit aus gestapelten Schatten, und deren
 * Kommentar sagt es selbst: Unter etwa 20 Pixeln Schriftgröße wird die
 * Extrusion ein bis zwei Pixel hoch und liest sich als schmutzige Kante.
 * Hier steht die Marke klein in einer Zeile mit dem Kontoknopf — also eine
 * eigene, flache Lösung.
 *
 * „FLOW" trägt den Farbverlauf, „GAMES" steht ruhig daneben. Ein Wortpaar,
 * bei dem **beide** Teile leuchten, hat keine Betonung mehr; so hat es
 * einen Anfang, den das Auge zuerst trifft.
 */
function Wortmarke() {
  return (
    <span className="flex min-w-0 items-baseline gap-1.5" aria-label="Flow Games">
      <span
        aria-hidden="true"
        className="text-base font-black tracking-tight"
        style={{
          background: 'linear-gradient(100deg, #ffd23c, #ff9f45 45%, #ff5d8f)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          // Kein `text-shadow` an eingeclipptem Text — der wird hinter der
          // durchsichtigen Füllung gezeichnet und scheint hindurch. Dieselbe
          // Falle wie bei Tap Rush und der alten Wortmarke.
          filter: 'drop-shadow(0 2px 4px rgb(0 0 0 / 0.45))',
        }}
      >
        FLOW
      </span>
      <span
        aria-hidden="true"
        className="text-[13px] font-black tracking-[0.18em] text-white/75 uppercase"
      >
        Games
      </span>
    </span>
  );
}

/** Der Einstieg nach LEAP CITY: Dächer, Kirchturm, Wimpelkette und Flo mitten im Sprung. */
function LeapCityKarte({ onOeffnen }: { onOeffnen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOeffnen}
      className="druckbar rein-von-unten relative mt-3 w-full overflow-hidden rounded-3xl border border-white/25 p-4 text-left"
      style={{ background: 'linear-gradient(180deg, #1c5f97 0%, #4d9ccb 55%, #a9d3e4 100%)' }}
    >
      <svg viewBox="0 0 200 100" aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-full">
        <path d="M0 100Q34 78 92 76t108-10v34z" fill="#7fa77c" />
        {/* Die spitze Kirche, davor Dächer und ein Fachwerkgiebel */}
        <path d="M64 100V58h15v42z" fill="#d8cdb6" />
        <path d="M62 59L71.500 6 81 59z" fill="#8f4a34" />
        <circle cx="71.500" cy="66" r="4" fill="#22384a" stroke="#e7bd5a" strokeWidth="1" />
        <path d="M22 100V82h40v18zM84 100V80h36v20z" fill="#e3b878" />
        <path d="M18 84l10-16h30l8 16z" fill="#b9573a" />
        <path d="M80 82l9-18h24l10 18z" fill="#a84c33" />
        <path d="M148 100V60l24-30 24 30v40z" fill="#f0e6cf" />
        <path d="M143 63l29-37 30 37" fill="none" stroke="#a84c33" strokeWidth="6" strokeLinejoin="round" />
        <path d="M150 62h44M150 80h44M172 34v66M160 48h24M152 62l10 18M192 62l-10 18M152 98l10-18M192 98l-10-18" stroke="#6b3a24" strokeWidth="2.400" fill="none" />
        <path d="M163 66h6v9h-6zM175 66h6v9h-6zM163 85h6v9h-6zM175 85h6v9h-6z" fill="#35506a" />
        <path d="M71 7Q112 30 170 27" stroke="#5a4634" strokeWidth=".8" fill="none" />
        {[[84, 13], [96, 18], [109, 22], [122, 25], [135, 26.5], [149, 27.5]].map(([x, y], i) => (
          <path key={x} d={`M${x! - 3} ${y}h6l-3 6z`} fill={['#c8463a', '#e0a83c', '#2f7d5b'][i % 3]} />
        ))}
        <path d="M100 66Q112 38 126 47" stroke="#fff" strokeWidth="1.6" strokeDasharray="1 5" strokeLinecap="round" fill="none" />
        {/* Flo im Sprung: Kappe, Trägershirt, Jeans */}
        <g transform="translate(128 52) rotate(10)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-5 9l-7 5M4 9l7 3" stroke="#e0a57c" strokeWidth="3" />
          <path d="M-1 4l-5 6M0 4l5 5" stroke="#2b3a55" strokeWidth="5" />
          <path d="M-13 14.500l-3 1M11.500 12.500l3 1.500" stroke="#fff" strokeWidth="3" />
          <path d="M-1 3L1-7" stroke="#f0a193" strokeWidth="6.500" />
          <path d="M2-8l9-5M0-8l-9-2" stroke="#e0a57c" strokeWidth="2.600" />
          <circle cx="3" cy="-13.500" r="4" fill="#e0a57c" />
          <path d="M-1-14.500a4.200 4.200 0 0 1 8 0z" fill="#15191d" stroke="#15191d" strokeWidth="1.200" />
          <path d="M7-14.500h4" stroke="#15191d" strokeWidth="1.800" />
        </g>
      </svg>
      <span className="relative block text-[11px] font-black tracking-[0.2em] text-white uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]">Neu: Weimar</span>
      <span className="relative mt-0.5 block text-2xl font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
        LEAP CITY
      </span>
      <span className="relative mt-0.5 block max-w-[52%] text-sm font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">Mit Flo über die Dächer von Weimar.</span>
    </button>
  );
}

/** Der Einstieg nach Goldhafen: Insel, Fachwerkhäuser, Leuchtturm und ein Schiff mit vollen Segeln. */
function GoldhafenKarte({ onOeffnen }: { onOeffnen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOeffnen}
      className="druckbar rein-von-unten relative mt-3 w-full overflow-hidden rounded-3xl border border-white/25 p-4 text-left"
      style={{ background: 'linear-gradient(180deg, #1f7f9c 0%, #58b3bd 58%, #a5dcd3 100%)' }}
    >
      <svg viewBox="0 0 200 100" aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-full">
        <path d="M70 100q6-24 52-26t78 6v20z" fill="#ead6a2" /><path d="M84 96q8-24 46-24t70 8v16z" fill="#7da447" />
        <path d="M172 78l3-52h10l3 52z" fill="#f6efdc" /><path d="M173.500 52l.900-14h11.200l.900 14z" fill="#c2452f" /><path d="M174 18h12v9h-12z" fill="#ffe28a" /><path d="M172 18q8-13 16 0z" fill="#e2ad3b" />
        {[[104, 62, '#b9502f'], [130, 57, '#4f6a80'], [152, 66, '#c9a55c']].map(([x, y, f]) => (
          <g key={x} transform={`translate(${x} ${y})`}><path d="M-9 0h18v18H-9z" fill="#f2e6cc" /><path d="M-12 1L0-13 12 1z" fill={f as string} /><path d="M-9 9H9M-3 0v18M4 0v18" stroke="#6b3a24" strokeWidth="1.500" /></g>
        ))}
        <g transform="translate(60 84) scale(.62)"><path d="M-18 6h36l-6 11h-24z" fill="#7d4a2c" /><path d="M-18 6h36l-1 3h-34z" fill="#e2ad3b" /><path d="M0 6v-42" stroke="#5a3a22" strokeWidth="2" /><path d="M-13-6q13 6 26 0l-2-13q-11 5-22 0zM-9-22q9 4 18 0l-2-10q-7 3-14 0z" fill="#fbf3df" /><path d="M0-37l9 3-9 3z" fill="#c2452f" /></g>
        <path d="M18 92q8-4 16 0t16 0M60 96q6-3 12 0" stroke="#fff" strokeWidth="1.600" fill="none" opacity=".7" strokeLinecap="round" />
      </svg>
      <span className="relative block text-[11px] font-black tracking-[0.2em] text-white uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]">Neu: Bau eine Stadt</span>
      <span className="relative mt-0.5 block text-2xl font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
        Goldhafen
      </span>
      <span className="relative mt-0.5 block max-w-[52%] text-sm font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">Besiedle Inseln und treibe Handel.</span>
    </button>
  );
}

/** Der Einstieg nach Palm Drive: Abendhimmel, Sonne überm Meer, Palmen im Gegenlicht. */
function PalmDriveKarte({ onOeffnen }: { onOeffnen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOeffnen}
      className="druckbar rein-von-unten relative mt-3 w-full overflow-hidden rounded-3xl border border-white/25 p-4 text-left"
      style={{ background: 'linear-gradient(180deg, #2a2358 0%, #a63f6f 52%, #f0884a 100%)' }}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[24%]" style={{ background: '#3a2350' }} />
      <svg viewBox="0 0 200 100" aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-full">
        <circle cx="118" cy="66" r="21" fill="#ffd98a" />
        <rect y="76" width="200" height="24" fill="#3a2350" />
        <path d="M104 80h28M109 85h18M113 90h10" stroke="#ffc46e" strokeWidth="1.6" strokeLinecap="round" />
        {[[168, 34, 1], [146, 50, 0.72], [190, 52, 0.66]].map(([x, y, m]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${m})`} fill="none" stroke="#1d1430" strokeLinecap="round">
            <path d="M0 0Q3 30 -3 96" strokeWidth="4" />
            <path d="M0 0Q-14 -14 -27 -3M0 0Q-16 -4 -23 13M0 0Q-5 -18 -16 -21M0 0Q14 -14 27 -3M0 0Q16 -4 23 13M0 0Q5 -18 16 -21" strokeWidth="4.6" />
          </g>
        ))}
      </svg>
      <span className="relative block text-[11px] font-black tracking-[0.2em] text-white/80 uppercase">Fahren an der Küste</span>
      <span className="relative mt-0.5 block text-2xl font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
        Palm Drive
      </span>
      <span className="relative mt-0.5 block max-w-[62%] text-sm text-white">Liefere Kisten, fahr Rennen und drifte am Strand.</span>
    </button>
  );
}

/**
 * Der Einstieg nach Florianville.
 *
 * Steht **über** der Weiterspielen-Karte und ist die größte Fläche der
 * Seite. Das Abenteuer ist kein einundzwanzigstes Spiel in der Reihe,
 * sondern ein eigener Ort — es gehört nicht ins Kachelregal, sondern davor.
 */
function Abenteuerkarte({ onOeffnen }: { onOeffnen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOeffnen}
      className="druckbar rein-von-unten relative w-full overflow-hidden rounded-3xl border border-white/25 p-4 text-left"
      style={{
        animationDelay: '40ms',
        background: 'linear-gradient(135deg, #1d7fd4 0%, #47b96a 55%, #f2c14e 100%)',
      }}
    >
      {/* Ein paar Dächer als Silhouette — sie machen aus einem Farbverlauf
          eine Stadt, und zwar mit sechs Rechtecken. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12">
        {[6, 22, 38, 56, 72, 88].map((links, i) => (
          <span
            key={links}
            className="absolute bottom-0 block rounded-t-sm bg-black/25"
            style={{ left: `${links}%`, width: 26, height: 16 + ((i * 13) % 26) }}
          />
        ))}
      </span>

      <span className="relative block text-[11px] font-black tracking-[0.2em] text-white/80 uppercase">
        Neu · Abenteuer
      </span>
      <span className="relative mt-0.5 block text-2xl font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
        Florianville
      </span>
      <span className="relative mt-0.5 block text-sm text-white/90">
        Eine ganze Stadt: laufen, fahren und das Rätsel um den Leuchtturm lösen.
      </span>
    </button>
  );
}

export function StartSeite({
  konto,
  onSpielen,
  onAlleSpiele,
  onAbenteuer,
  onPalmDrive,
  onGoldhafen,
  onLeapCity,
  onKonto,
}: {
  konto: Konto | null;
  onSpielen: (id: string) => void;
  onAlleSpiele: () => void;
  onAbenteuer: () => void;
  onPalmDrive: () => void;
  onGoldhafen: () => void;
  onLeapCity: () => void;
  onKonto: () => void;
}) {
  // Frisch bei jedem Rendern gelesen. Beim Zurückkommen aus einem Spiel wird
  // die Seite ohnehin neu aufgebaut, es braucht dafür keinen eigenen Zustand.
  const fortschritt = fortschrittLesen();
  const stand = stufeAus(fortschritt.xp);
  const zuletzt = zuletztGespielt();
  const weiter = spiele.find((s) => s.id === zuletzt);

  /*
   * Die drei Tagesaufgaben. Sie stehen hier statt der nächsten Erfolge:
   * Ein Erfolg wie „100 Runden gespielt" ist wochenlang dieselbe Zeile und
   * damit kein Ziel für *heute*. Die gesammelten Erfolge stehen auf der
   * Fortschrittsseite, dort gehören sie hin.
   */
  const tag = heute();
  const aufgaben = tagesaufgaben(tag, spiele);
  const tagesstand = standFuerHeute(fortschritt.tages, tag);
  const offen = aufgaben.filter((a) => !istGeschafft(tagesstand, a)).length;

  /*
   * Acht Kacheln auf der Startseite: zuerst das zuletzt Gespielte, dann der
   * Rest in fester Reihenfolge. Die feste Ordnung ist Absicht — ein Kind
   * lernt „Snake Rush ist das grüne", und ein Raster, das sich ständig
   * umsortiert, nimmt genau diese Sicherheit weg.
   */
  /*
   * **Auf dem Handy acht, auf dem Tablet alle.**
   *
   * Auf einem 375er-iPhone sind acht Kacheln zwei volle Reihen und der
   * Rest gehört hinter „Alle 20". Auf einem iPad im Hochformat blieb mit
   * derselben Zahl die untere Hälfte der Seite leer — und eine halbleere
   * Seite wirkt nicht großzügig, sondern unfertig. Dort ist Platz für das
   * ganze Regal, und es füllt genau die Höhe, die sonst tot wäre.
   *
   * Die Kacheln ab der neunten tragen `nurBreit` und sind auf dem Handy
   * ausgeblendet — eine Regel im CSS statt einer Abfrage in JavaScript,
   * damit beim Drehen des Geräts nichts nachgerechnet werden muss.
   */
  const auswahl = [...(weiter ? [weiter] : []), ...spiele.filter((s) => s.id !== weiter?.id)];

  return (
    <BunterGrund>
      <header className="rein-von-oben mb-4">
        <div className="mb-3 flex min-h-11 items-center justify-between gap-2">
          <Wortmarke />
          <Kontoknopf konto={konto} onKonto={onKonto} />
        </div>

        {/* Die Begrüßung steht dort, wo vorher die Wortmarke stand. Ein Name
            ist persönlicher als ein Logo — und die App weiß ihn, sobald
            jemand angemeldet ist. */}
        <h1 className="text-3xl leading-tight font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
          {konto ? (
            <>
              Hallo {konto.name}! <span aria-hidden="true">👋</span>
            </>
          ) : (
            <>
              Los geht’s! <span aria-hidden="true">🎮</span>
            </>
          )}
        </h1>
        <p className="mt-1 text-sm text-white/75">
          {fortschritt.serie >= 2
            ? `🔥 ${fortschritt.serie} Tage am Stück — weiter so!`
            : 'Bereit für die nächste Runde?'}
        </p>
        {!konto && (
          <button type="button" onClick={onKonto} className="druckbar mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 py-2 text-left text-indigo-950">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-700 text-lg font-black text-white">!</span>
            <span><b className="block text-base leading-tight">Du bist nicht angemeldet</b><span className="block text-sm">Hier anmelden, dann kannst du spielen.</span></span>
          </button>
        )}
      </header>

      <div className="rein-von-unten mb-3" style={{ animationDelay: '60ms' }}>
        <Stufenkarte stand={stand} />
      </div>

      {/*
       * Ab Tablet **zwei Spalten**.
       *
       * Auf dem iPad im Hochformat stand vorher alles untereinander: oben
       * gedrängt, das untere Drittel leer. Ein Handy-Layout auf einer
       * doppelt so hohen Fläche wirkt nicht großzügig, sondern unfertig —
       * dieselbe Regel wie umgekehrt, nur in die andere Richtung.
       *
       * Links die Dinge, die man *tut* (Abenteuer, Weiterspielen), rechts
       * die Dinge, die man *anschaut* (Ziele, Spieleregal). Die Reihenfolge
       * im Markup bleibt die des Handys — ein Vorleseprogramm und die
       * Tastatur laufen also weiter von oben nach unten in der Reihenfolge
       * der Wichtigkeit.
       */}
      <OnlineAnzeige />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-5">
        <div className="lg:flex lg:flex-col lg:gap-3">
          <div className="mb-3 lg:mb-0">
            <Abenteuerkarte onOeffnen={onAbenteuer} />
            <GoldhafenKarte onOeffnen={onGoldhafen} />
            <LeapCityKarte onOeffnen={onLeapCity} />
            <PalmDriveKarte onOeffnen={onPalmDrive} />
          </div>

          {weiter && <Weiterkarte spiel={weiter} onSpielen={onSpielen} />}

          <section
            className="rein-von-unten mt-4 lg:mt-0"
            style={{ animationDelay: '180ms' }}
            aria-labelledby="ziele-titel"
          >
            <div className="mb-2 flex items-baseline justify-between px-1">
              <h2 id="ziele-titel" className="text-sm font-black text-white/85">
                Heute zu holen
              </h2>
              <span className="text-xs font-bold text-white/70">
                {offen === 0 ? '✓ alle geschafft' : `noch ${offen} von ${aufgaben.length}`}
              </span>
            </div>
            <ul className="flex flex-col gap-2">
              {aufgaben.map((a) => (
                <Aufgabenzeile key={a.id} aufgabe={a} stand={tagesstand} />
              ))}
            </ul>
          </section>
        </div>

        <section
          className="rein-von-unten mt-4 lg:mt-0"
          style={{ animationDelay: '240ms' }}
          aria-labelledby="spiele-titel"
        >
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 id="spiele-titel" className="text-sm font-black text-white/85">
              Spiele
            </h2>
            <button
              type="button"
              onClick={onAlleSpiele}
              className="-mr-2 flex min-h-11 items-center rounded-full px-2 text-xs font-bold text-white/80"
            >
              Alle {spiele.length} ›
            </button>
          </div>
          <ul className="buehne-3d grid justify-items-center gap-x-2 gap-y-3 rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:gap-x-3"
          /*
           * `auto-fit` statt `flex-wrap`: Das Raster teilt jede Breite
           * selbst in gleich breite Spalten auf. Damit gibt es keine
           * Breite mehr, bei der die Reihe unerwartet umbricht — der
           * Fehler, der zwischen 640 und 833 Pixeln zweimal auftrat.
           */
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(calc(var(--kachel) + 0.75rem), 1fr))',
          }}>
            {auswahl.map((spiel, i) => (
              <Spielkachel
                key={spiel.id}
                spiel={spiel}
                sterne={fortschritt.jeSpiel[spiel.id]?.besteSterne ?? 0}
                onSpielen={onSpielen}
                verzoegerung={280 + i * 26}
                nurBreit={i >= 8}
              />
            ))}
          </ul>
        </section>
      </div>
    </BunterGrund>
  );
}

/**
 * Eine Tagesaufgabe mit ihrem Stand.
 *
 * **Der Balken ist der Punkt.** „Spiele 4 Runden" allein ist eine
 * Anweisung; „Spiele 4 Runden — 3 von 4" ist ein Ziel, das man fast hat.
 * Genau dieser Unterschied bringt die vierte Runde.
 *
 * Geschaffte Aufgaben verschwinden nicht, sie werden grün abgehakt. Was
 * verschwindet, wirkt, als hätte man es sich eingebildet — und die Liste
 * wäre am Abend leer statt voller Häkchen.
 */
function Aufgabenzeile({ aufgabe, stand }: { aufgabe: Aufgabe; stand: Tagesstand }) {
  const jetzt = Math.min(aufgabe.ziel, standFuer(stand, aufgabe));
  const fertig = jetzt >= aufgabe.ziel;

  return (
    <li
      className="flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 backdrop-blur-sm"
      style={{
        borderColor: fertig
          ? 'color-mix(in oklab, var(--color-erfolg) 45%, transparent)'
          : 'rgb(255 255 255 / 0.15)',
        background: fertig
          ? 'color-mix(in oklab, var(--color-erfolg) 14%, rgb(255 255 255 / 0.08))'
          : 'rgb(255 255 255 / 0.1)',
      }}
    >
      <span aria-hidden="true" className={fertig ? 'text-2xl' : 'text-2xl opacity-70'}>
        {aufgabe.symbol}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 truncate text-sm font-bold text-white">{aufgabe.text}</span>
          <span className="shrink-0 text-xs font-bold text-white/70 tabular-nums">
            {jetzt}/{aufgabe.ziel}
          </span>
        </span>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-black/30">
          <span
            className="block h-full rounded-full"
            style={{
              width: `${Math.round((jetzt / aufgabe.ziel) * 100)}%`,
              background: fertig
                ? 'var(--color-erfolg)'
                : 'linear-gradient(90deg, var(--color-xp), var(--color-fokus))',
              transition: 'width var(--zeit-lang) var(--kurve)',
            }}
          />
        </span>
      </span>

      {/* **Nicht** `--color-xp` hier. Das Violett ist im Rundenende richtig
          (dunkler Grund, sonst nichts Violettes im Bild) — auf der
          Startseite ist der Hintergrund *selbst* violett, und die Zahl
          verschwindet darin fast. Eine Farbe, die an einer Stelle Bedeutung
          trägt, muss an einer anderen trotzdem lesbar bleiben; im Zweifel
          gewinnt die Lesbarkeit. */}
      <span className="shrink-0 text-sm font-black text-white/85">
        {fertig ? (
          <>
            <span aria-hidden="true" style={{ color: 'var(--color-erfolg)' }}>
              ✓
            </span>
            <span className="sr-only">geschafft</span>
          </>
        ) : (
          `+${aufgabe.xp}`
        )}
      </span>
    </li>
  );
}

/**
 * Wer gerade spielt — oder die Einladung, sich anzumelden.
 *
 * Klein und oben rechts: Angemeldet zu sein ändert am Spielen nichts. Aber
 * Florian muss auf einen Blick sehen, unter welchem Namen seine Punkte
 * laufen — sonst spielt er versehentlich eine Woche lang unangemeldet.
 */
function Kontoknopf({ konto, onKonto }: { konto: Konto | null; onKonto: () => void }) {
  if (!konto) {
    return (
      <button
        type="button"
        onClick={onKonto}
        className="druckbar flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/18 px-3.5 text-xs font-bold text-white"
      >
        <span aria-hidden="true">👤</span> Anmelden
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onKonto}
      aria-label={`Konto von ${konto.name}`}
      className="flex min-h-11 min-w-0 shrink items-center gap-2 rounded-full px-1 text-white"
    >
      {/* Der erste Buchstabe als Zeichen — bis es Avatare gibt, ist das die
          schnellste Art zu erkennen, wer angemeldet ist. */}
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full bg-white/25 text-sm font-black"
      >
        {konto.name.slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0 truncate text-xs font-bold">{konto.name}</span>
    </button>
  );
}
