import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Kulisse } from '../../core/Kulisse';
import { Startbildschirm } from '../../core/Startbildschirm';
import { levelstand } from '../../core/levelstand';
import type { DekoTeil } from '../../core/Startbildschirm';
import { sfx } from '../../core/sfx';
import { useGameLoop } from '../../core/useGameLoop';
import type { GameProps } from '../../core/types';
import { flaeche, schwerpunkt } from './geometrie';
import type { Form, Punkt } from './geometrie';
import {
  FORMEN_PRO_LEVEL,
  TASTE_GRAD,
  TASTE_GRAD_FEIN,
  TASTE_SCHUB,
  TASTE_SCHUB_FEIN,
  bewertung,
  geradeAus,
  istZuKurz,
  naechsteForm,
  neuesLevel,
  schneidenAn,
} from './logik';
import type { Zustand } from './logik';
import { AB_LEVEL, durchStift } from './auftrag';
import type { Auftrag, Auftragsart } from './auftrag';
import { ZUTATEN, Zutat } from './Zutat';
import { HalbierenIcon } from './Icon';

/**
 * Even Cut — eine Form mit einem Wisch in zwei gleich große Hälften teilen.
 *
 * Der Name ist bewusst ein eigener: Das Vorbild heißt anders, und hier gilt
 * die Projektregel — das Prinzip ist frei, der Name nicht.
 *
 * Diese Datei zeigt an und nimmt den Wisch entgegen. Gerechnet wird in
 * `geometrie.ts` (Fläche, Zerteilen) und `logik.ts` (Runde, Punkte), beides
 * ohne Browser geprüft.
 */

/** Halbe Kantenlänge des Spielfelds in Form-Einheiten. */
const FELD = 52;

/** Wie weit die beiden Stücke auseinanderrutschen. */
const AUSEINANDER = 9;

/** Wie lange das Ergebnis stehen bleibt, bevor die nächste Form kommt. */
const SCHAU_MS = 1900;

/** So lange steht ein Hinweis wie „zu kurz", danach kommt die Grundanleitung zurück. */
const HINWEIS_MS = 2600;

/**
 * Welche Levelnummer als Nächstes drankommt.
 *
 * Der Baustein hält den Stand für die Sitzung (damit „Nochmal" weiterzählt)
 * **und** überträgt ihn beim ersten Betreten aus dem Speicher der Hülle.
 * Vorher war das eine nackte Modul-Variable — die überlebte kein Schließen
 * der App, und man fing jedes Mal bei Level 1 an.
 */
const levelStand = levelstand();

const DEKO: readonly DekoTeil[] = [
  { x: 8, y: 15, winkel: -12, verzoegerung: 0, inhalt: <DekoForm ecken={3} /> },
  { x: 86, y: 12, winkel: 20, verzoegerung: 0.6, inhalt: <DekoForm ecken={6} /> },
  { x: 88, y: 70, winkel: -8, verzoegerung: 1.2, inhalt: <DekoForm ecken={4} /> },
  { x: 5, y: 72, winkel: 26, verzoegerung: 0.35, inhalt: <DekoForm ecken={5} /> },
];

/** Eine Deko-Form für den Startbildschirm — dieselben Zutaten wie im Spiel. */
function DekoForm({ ecken }: { ecken: number }) {
  const form = Array.from({ length: ecken }, (_, i) => {
    const w = (i / ecken) * 2 * Math.PI - Math.PI / 2;
    return { x: Math.cos(w) * 36, y: Math.sin(w) * 36 };
  });
  return (
    <svg viewBox="-42 -42 84 90" className="size-16">
      <Zutat form={form} ganz={form} art={ZUTATEN[ecken - 3]!} id={`evencut-deko${ecken}`} dicke={{ x: 0, y: 6 }} />
    </svg>
  );
}

const AUFTRAGSTEXT: Record<Auftragsart, { titel: string; hilfe: string }> = {
  haelfte: { titel: 'Halbiere', hilfe: 'Wische quer über die Form.' },
  stift: { titel: 'Halbiere durch den Stift', hilfe: 'Der Schnitt geht immer durch den Stift. Du bestimmst die Richtung.' },
  drittel: { titel: 'Schneide ein Drittel ab', hilfe: 'Ein Stück soll doppelt so groß sein wie das andere.' },
  dreht: { titel: 'Halbiere im Drehen', hilfe: 'Lege die Linie und lass im richtigen Moment los.' },
  viertel: { titel: 'Schneide ein Viertel ab', hilfe: 'Ein Stück soll dreimal so groß sein wie das andere.' },
};

/** Zeigt den gewünschten Anteil als Balken — für alle, die Brüche noch nicht hatten. */
function Anteilbalken({ auftrag }: { auftrag: Auftrag }) {
  const teile = Math.round(1 / auftrag.anteil);
  return (
    <span className="flex h-3 w-20 gap-0.5" aria-hidden="true">
      {Array.from({ length: teile }, (_, i) => (
        <span key={i} className={`flex-1 rounded-sm ${i === 0 ? 'bg-amber-400' : 'bg-white/25'}`} />
      ))}
    </span>
  );
}

/** Dreht einen Punkt um den Nullpunkt. */
function gedreht(p: Punkt, w: number): Punkt {
  return { x: p.x * Math.cos(w) - p.y * Math.sin(w), y: p.x * Math.sin(w) + p.y * Math.cos(w) };
}

/**
 * In welche Richtung rutscht ein Stück weg?
 *
 * Senkrecht zur Schnittlinie, und zwar von ihr weg. Über den Schwerpunkt
 * bestimmt: Er liegt immer auf der eigenen Seite, seine Richtung stimmt also
 * ohne Fallunterscheidung — auch bei einem winzigen Schnipsel.
 */
function wegrichtung(stueck: Form, a: Punkt, b: Punkt): Punkt {
  const laenge = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const normale = { x: -(b.y - a.y) / laenge, y: (b.x - a.x) / laenge };
  const s = schwerpunkt(stueck);
  const seiteVon = (s.x - a.x) * normale.x + (s.y - a.y) * normale.y;
  const vorzeichen = seiteVon >= 0 ? 1 : -1;
  return { x: normale.x * vorzeichen, y: normale.y * vorzeichen };
}

export function EvenCut({
  onScore,
  onGameOver,
  settings,
  bestScore,
  istErsteRunde,
  level: festesLevel,
  startLevel,
  onLevel,
}: GameProps) {
  /*
   * Setzt den Sitzungsstand **und** meldet ihn der Hülle, die ihn ablegt.
   * Vorher stand hier nur die Zuweisung an eine Modul-Variable — die war
   * beim Schließen der App weg, und Florian fing jedes Mal bei Level 1 an.
   *
   * Im Duell (`festesLevel` gesetzt) ruft die Hülle nichts auf: Ein
   * vorgegebenes Level ist kein Fortschritt und darf den echten Stand
   * nicht überschreiben.
   */
  const meldeLevel = (n: number) => {
    levelStand.setzen(n);
    onLevel?.(n);
  };
  const [gestartet, setGestartet] = useState(!istErsteRunde);
  const [z, setZ] = useState<Zustand>(() => neuesLevel(festesLevel ?? (globalThis as { __cutLevel?: number }).__cutLevel ?? levelStand.anfang(startLevel)));
  /** Der Wisch, während er noch läuft. */
  const [zug, setZug] = useState<{ von: Punkt; bis: Punkt } | null>(null);
  /** Eine Bildfolge später auf true — erst dann rutschen die Stücke weg. */
  const [getrennt, setGetrennt] = useState(false);
  /**
   * Die Schnittgerade der Tastatur: Drehung in Grad, Verschiebung aus der
   * Mitte. `null` heißt „gerade kein Tastaturweg im Bild" — sie taucht erst
   * auf, wenn wirklich eine Taste gedrückt wurde, und verschwindet wieder,
   * sobald jemand den Finger benutzt.
   */
  const [tastenlinie, setTastenlinie] = useState<{ winkel: number; schub: number } | null>(null);
  /** Kurze Zusatzmeldung unter dem Brett, etwa nach einem zu kurzen Wisch. */
  const [hinweis, setHinweis] = useState<string | null>(null);
  const brettRef = useRef<SVGSVGElement>(null);
  /** Drehwinkel der Form. Läuft an React vorbei, direkt ins `transform` der Gruppe. */
  const winkelRef = useRef(0);
  const formRef = useRef<SVGGElement>(null);
  /** Winkel im Moment des Schnitts — dort bleibt die Form stehen. */
  const [stand, setStand] = useState(0);
  const gemeldet = useRef(false);

  /** Bildschirmpunkt in Form-Koordinaten umrechnen. */
  const alsFeld = useCallback((e: { clientX: number; clientY: number }): Punkt | null => {
    const kasten = brettRef.current?.getBoundingClientRect();
    if (!kasten || kasten.width === 0) return null;
    return {
      x: ((e.clientX - kasten.left) / kasten.width) * (FELD * 2) - FELD,
      y: ((e.clientY - kasten.top) / kasten.height) * (FELD * 2) - FELD,
    };
  }, []);

  /** Schneidet an einer fertigen Geraden — von der Wischgeste wie von der Tastatur. */
  const schneiden = useCallback(
    (a: Punkt, b: Punkt) => {
      // Die Logik kennt keine Drehung: Statt der Form wird die Linie zurückgedreht.
      const w = winkelRef.current;
      const neu = schneidenAn(z, gedreht(a, -w), gedreht(b, -w));
      if (neu === z) return;
      sfx(neu.schnitt!.punkte >= 90 ? 'stufe' : neu.schnitt!.punkte > 0 ? 'gut' : 'schlecht');
      setStand(w);
      setZ(neu);
    },
    [z],
  );

  // Die Drehung. Bei „weniger Bewegung" langsamer statt gar nicht — sie ist hier die Aufgabe.
  useEffect(() => {
    winkelRef.current = 0;
    formRef.current?.removeAttribute('transform');
  }, [z.level, z.index]);
  useGameLoop(
    (dt) => {
      winkelRef.current += z.auftrag.drehung * dt * (settings.reducedMotion ? 0.5 : 1);
      formRef.current?.setAttribute('transform', `rotate(${(winkelRef.current * 180) / Math.PI})`);
    },
    { running: gestartet && z.auftrag.drehung !== 0 && !z.schnitt && !z.vorbei },
  );

  const beiZiehStart = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (z.schnitt || z.vorbei) return;
    const p = alsFeld(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Finger schlägt Tastatur: Zwei Schnittlinien gleichzeitig im Bild wären
    // nicht zu unterscheiden.
    setTastenlinie(null);
    setHinweis(null);
    setZug({ von: p, bis: p });
  };

  const beiZiehen = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!zug) return;
    const p = alsFeld(e);
    if (p) setZug((alt) => alt && { ...alt, bis: p });
  };

  const beiZiehEnde = () => {
    if (!zug) return;
    const { von, bis } = zug;
    setZug(null);
    // Zu kurz war früher ein stummes Nichts: kein Ton, kein Text, nicht
    // einmal eine Linie. Wer daneben tippt, soll erfahren, warum.
    if (istZuKurz(von, bis)) {
      sfx('klick');
      setHinweis('Zu kurz — zieh in einem Zug quer über die Form.');
      return;
    }
    schneiden(von, bis);
  };

  /**
   * Tastaturweg: Pfeile legen eine Schnittgerade an, Leertaste schneidet.
   *
   * Eigener Listener am Fenster statt `useInput` — genau wie bei Ring Rise
   * und Blade Toss: `useInput` kennt nur sieben grobe Aktionen und meldet
   * ein Antippen erst beim Loslassen, hier braucht es aber Tastenwieder-
   * holung beim Halten und einen feinen Schritt mit Umschalt.
   */
  useEffect(() => {
    if (!gestartet || z.schnitt || z.vorbei) return;
    const beiTaste = (e: KeyboardEvent) => {
      // Die Hülle hat eigene Knöpfe (Zurück, Level) — dort gehören die
      // Tasten dem Knopf, nicht dem Spielfeld.
      if (e.target instanceof Element && e.target.closest('button, a[href], input, select')) return;
      const grad = e.shiftKey ? TASTE_GRAD_FEIN : TASTE_GRAD;
      const schub = e.shiftKey ? TASTE_SCHUB_FEIN : TASTE_SCHUB;
      const start = { winkel: 0, schub: 0 };
      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowRight': {
          e.preventDefault();
          const richtung = e.key === 'ArrowLeft' ? -1 : 1;
          setHinweis(null);
          setTastenlinie((alt) =>
            // Die Drehung läuft im Kreis: Nach 180 Grad liegt dieselbe
            // Gerade wieder da, ein Anschlag wäre nur lästig.
            alt ? { ...alt, winkel: (alt.winkel + richtung * grad + 180) % 180 } : start,
          );
          break;
        }
        case 'ArrowUp':
        case 'ArrowDown': {
          e.preventDefault();
          const richtung = e.key === 'ArrowUp' ? -1 : 1;
          setHinweis(null);
          setTastenlinie((alt) =>
            alt
              ? // Am Feldrand ist Schluss — weiter draußen trifft die Gerade
                // die Form ohnehin nicht mehr.
                { ...alt, schub: Math.max(-FELD, Math.min(FELD, alt.schub + richtung * schub)) }
              : start,
          );
          break;
        }
        case ' ':
        case 'Enter': {
          e.preventDefault();
          if (e.repeat) return;
          if (!tastenlinie) {
            // Erst zeigen, dann schneiden: Blind auslösen, ohne die Gerade
            // je gesehen zu haben, wäre nur geraten.
            setTastenlinie(start);
            setHinweis('Mit den Pfeiltasten drehen und schieben, dann Leertaste.');
            return;
          }
          const { a, b } = geradeAus(tastenlinie.winkel, tastenlinie.schub);
          schneiden(a, b);
          break;
        }
        default:
          break;
      }
    };
    window.addEventListener('keydown', beiTaste);
    return () => window.removeEventListener('keydown', beiTaste);
  }, [gestartet, z.schnitt, z.vorbei, tastenlinie, schneiden]);

  // Ein Hinweis verschwindet von selbst wieder, sonst steht „zu kurz" noch
  // da, wenn längst geschnitten wurde.
  useEffect(() => {
    if (!hinweis) return;
    const uhr = window.setTimeout(() => setHinweis(null), HINWEIS_MS);
    return () => window.clearTimeout(uhr);
  }, [hinweis]);

  // Erst im nächsten Bild trennen, damit der Übergang wirklich läuft —
  // setzt man beides im selben Bild, springt es ohne Bewegung.
  useEffect(() => {
    if (!z.schnitt) {
      setGetrennt(false);
      return;
    }
    // Die Tastaturgerade hat ihren Zweck erfüllt — über den auseinander-
    // rutschenden Stücken wäre sie nur noch ein Strich im Bild.
    setTastenlinie(null);
    setHinweis(null);
    const bild = requestAnimationFrame(() => setGetrennt(true));
    const uhr = window.setTimeout(() => setZ((alt) => naechsteForm(alt)), SCHAU_MS);
    return () => {
      cancelAnimationFrame(bild);
      window.clearTimeout(uhr);
    };
  }, [z.schnitt]);

  useEffect(() => {
    onScore(z.punkte);
  }, [z.punkte, onScore]);

  useEffect(() => {
    if (!z.vorbei || gemeldet.current) return;
    gemeldet.current = true;
    // „Nochmal" spielt das nächste Level, nicht dasselbe noch einmal —
    // dieselben fünf Formen ein zweites Mal zu schneiden wäre langweilig.
    if (festesLevel === undefined) meldeLevel(z.level + 1);
    sfx('ende');
    onGameOver(z.punkte);
  }, [z.vorbei, z.punkte, z.level, onGameOver]);

  if (!gestartet) {
    return (
      <Startbildschirm
        titel="Even Cut"
        untertitel="Hälfte, Drittel, Viertel: Ein Wisch, und es muss passen. Je genauer, desto mehr Punkte."
        bestScore={bestScore}
        verlauf="linear-gradient(160deg, #0f766e 0%, #115e59 45%, #422006 100%)"
        deko={DEKO}
        Symbol={HalbierenIcon}
        knopfFarbe="#134e4a"
        onStart={() => setGestartet(true)}
      />
    );
  }

  const schnitt = z.schnitt;
  const text = AUFTRAGSTEXT[z.auftrag.art];
  const istNeu = z.level > 1 && AB_LEVEL[z.auftrag.art] === z.level;
  const zutat = ZUTATEN[(z.level + z.index) % ZUTATEN.length]!;
  // Die Dicke zeigt auf dem Bildschirm immer nach unten, auch bei gedrehter Form.
  const dicke = gedreht({ x: 0, y: 5 }, schnitt ? -stand : 0);
  // Bei „weniger Bewegung" rutschen die Stücke sofort auseinander, statt zu
  // gleiten — das Ergebnis ist dasselbe, nur ohne Weg dorthin.
  const versatz = getrennt || settings.reducedMotion ? AUSEINANDER : 0;
  const tastenGerade = tastenlinie ? geradeAus(tastenlinie.winkel, tastenlinie.schub) : null;

  return (
    <div className="spielseite mit-kulisse [--brett:#17504d] flex min-h-0 flex-1 flex-col items-center gap-2 px-3 pt-2">
      <Kulisse art="kueche" />
      <div className="flex w-full max-w-md items-baseline justify-between rounded-xl bg-black/40 px-3 py-0.5 text-sm">
        <span className="font-semibold text-gedaempft">
          Level {z.level} · Form {z.index + 1} von {FORMEN_PRO_LEVEL}
        </span>
        <span className="text-lg font-black tabular-nums">{z.punkte}</span>
      </div>
      <div className="flex min-h-8 items-center justify-center gap-3">
        <Anteilbalken auftrag={z.auftrag} />
        <h2 className="text-lg leading-tight font-black">{text.titel}</h2>
        {istNeu && <span className="rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-slate-900">Neu</span>}
      </div>

      <div className="spielbuehne">
        <svg
          ref={brettRef}
          viewBox={`${-FELD} ${-FELD} ${FELD * 2} ${FELD * 2}`}
          className="spielbrett spielbrett-rahmen touch-none select-none"
          style={{ '--vz': 1 } as CSSProperties}
          onPointerDown={beiZiehStart}
          onPointerMove={beiZiehen}
          onPointerUp={beiZiehEnde}
          onPointerCancel={() => setZug(null)}
          // Anfassbar mit der Tastatur: Ohne `tabIndex` war das Brett nicht
          // einmal erreichbar, und die Ansage darin nirgends zu hören.
          tabIndex={0}
          role="img"
          aria-label={
            schnitt
              ? `${bewertung(schnitt.genau)} — ${schnitt.punkte} Punkte.`
              : `Form ${z.index + 1} von ${FORMEN_PRO_LEVEL}. Auftrag: ${text.titel}. Wische quer darüber. Mit der Tastatur: Pfeiltasten drehen und verschieben die Schnittlinie, Umschalt dazu für feine Schritte, Leertaste schneidet.`
          }
        >
          {/* Hilfslinien durch die Mitte: Sie sagen nicht, wo der richtige
              Schnitt liegt — die Formen sind ja gedreht —, geben dem Auge
              aber einen Bezugspunkt. Ohne sie wirkt die Fläche leer. */}
          <g stroke="currentColor" strokeWidth={0.4} opacity={0.12}>
            <line x1={-FELD} y1={0} x2={FELD} y2={0} />
            <line x1={0} y1={-FELD} x2={0} y2={FELD} />
          </g>

          <ellipse cx="0" cy="8" rx="42" ry="40" fill="#000000" opacity="0.16" />

          <g ref={formRef} key={`${z.level}-${z.index}`} transform={schnitt ? `rotate(${(stand * 180) / Math.PI})` : undefined}>
            {!schnitt && (
              <Zutat
                form={z.form} ganz={z.form} art={zutat} id="evencut-ganz"
                // Bei der drehenden Form rundum gleich: Die Dicke wanderte sonst mit.
                dicke={z.auftrag.drehung !== 0 ? { x: 0, y: 0 } : dicke}
              />
            )}
            {schnitt &&
              (
                [
                  { teil: schnitt.links, id: 'links' },
                  { teil: schnitt.rechts, id: 'rechts' },
                ] as const
              ).map(({ teil, id }) => {
                if (teil.length < 3) return null;
                const richtung = wegrichtung(teil, schnitt.a, schnitt.b);
                return (
                  <g
                    key={id}
                    style={{
                      transform: `translate(${(richtung.x * versatz).toFixed(2)}px, ${(richtung.y * versatz).toFixed(2)}px)`,
                      transition: settings.reducedMotion ? undefined : 'transform 0.45s ease-out',
                    }}
                  >
                    <Zutat form={teil} ganz={z.form} art={zutat} id={`evencut-${id}`} dicke={dicke} />
                    <Anteil teil={teil} ganz={z.form} drehung={stand} />
                  </g>
                );
              })}
            {!schnitt && z.auftrag.stift && (
              <g transform={`translate(${z.auftrag.stift.x} ${z.auftrag.stift.y})`}>
                <circle r="4.4" fill="#0f172a" />
                <circle r="3.2" fill="#38bdf8" />
                <circle cx="-1" cy="-1" r="1.1" fill="#ffffff" />
              </g>
            )}
            {/* Wo es richtig gewesen wäre. Nur wenn man es verfehlt hat — ein perfekter
                Schnitt braucht keine Belehrung. */}
            {schnitt?.ideal && schnitt.genau < 99.5 && (
              <line
                x1={schnitt.ideal.a.x} y1={schnitt.ideal.a.y} x2={schnitt.ideal.b.x} y2={schnitt.ideal.b.y}
                stroke="#4ade80" strokeWidth="1.6" strokeDasharray="0.1 3.4" strokeLinecap="round"
              />
            )}
          </g>

          {/* Die Schnittlinie beim Ziehen — über die ganze Fläche verlängert,
              damit man sieht, wo sie wirklich durchgeht. Nur das Stück
              zwischen den Fingern zu zeigen wäre irreführend: Geschnitten
              wird entlang der ganzen Geraden. */}
          {zug && (
            <ZiehLinie {...linieImBild(z.auftrag, zug.von, zug.bis)} fingerspitze={zug.bis} />
          )}

          {/* Dieselbe Gerade, nur mit den Pfeiltasten gelegt. Kein Punkt am
              Ende: Bei der Tastatur gibt es keine Fingerspitze, die man
              markieren könnte. */}
          {!zug && tastenGerade && (
            <ZiehLinie von={tastenGerade.a} bis={tastenGerade.b} />
          )}
        </svg>
      </div>

      {/* Fester Platz, auch wenn nichts drinsteht — sonst hüpft das Brett
          bei jeder Rückmeldung eine Zeile hoch und runter.

          Vor dem ersten Schnitt steht hier die Anleitung: Auf einem kurzen
          Handy-Bildschirm ist der Hilfetext unten ausgeblendet und der
          Startbildschirm nach „Nochmal" übersprungen — ohne diese Zeile
          stünde dort dann gar keine Erklärung mehr im Bild. */}
      <div className="flex h-12 flex-col items-center justify-center">
        {schnitt ? (
          <>
            <p
              className="antwort-richtig text-lg font-black"
              style={{ color: schnitt.punkte > 0 ? '#fbbf24' : '#f87171' }}
            >
              {bewertung(schnitt.genau)} +{schnitt.punkte}
            </p>
            <p className="text-xs text-gedaempft tabular-nums">
              {schnitt.genau.toFixed(1)} % genau{schnitt.genau < 99.5 && schnitt.ideal ? ' · grün wäre richtig gewesen' : ''}
            </p>
          </>
        ) : hinweis ? (
          <p className="hinweis text-amber-300">{hinweis}</p>
        ) : (
          <p className="hinweis">
            {tastenlinie
              ? 'Pfeiltasten drehen und schieben · Leertaste schneidet'
              : text.hilfe}
          </p>
        )}
      </div>


    </div>
  );
}

/** Beim Stift rastet die Linie sofort durch ihn ein: Man sieht, was geschnitten wird. */
function linieImBild(auftrag: Auftrag, von: Punkt, bis: Punkt): { von: Punkt; bis: Punkt } {
  const { a, b } = durchStift(auftrag, von, bis);
  return { von: a, bis: b };
}

/** Der Anteil in Prozent, aufrecht auf dem Stück. */
function Anteil({ teil, ganz, drehung }: { teil: Form; ganz: Form; drehung: number }) {
  const m = schwerpunkt(teil);
  return (
    <text
      transform={`translate(${m.x} ${m.y}) rotate(${(-drehung * 180) / Math.PI})`}
      textAnchor="middle" dominantBaseline="central"
      fontSize="8" fontWeight="900" fill="#ffffff" stroke="#0f172a" strokeWidth="2" paintOrder="stroke" strokeLinejoin="round"
    >
      {Math.round((flaeche(teil) / flaeche(ganz)) * 100)} %
    </text>
  );
}

/** Die gestrichelte Schnittgerade, über das ganze Feld verlängert. */
function ZiehLinie({ von, bis, fingerspitze }: { von: Punkt; bis: Punkt; fingerspitze?: Punkt }) {
  const dx = bis.x - von.x;
  const dy = bis.y - von.y;
  const laenge = Math.hypot(dx, dy);
  if (laenge < 0.5) return null;
  // Weit über den Rand hinaus verlängern — die Gerade schneidet ja unendlich.
  const streckung = (FELD * 3) / laenge;
  return (
    <g>
      <line
        x1={von.x - dx * streckung}
        y1={von.y - dy * streckung}
        x2={bis.x + dx * streckung}
        y2={bis.y + dy * streckung}
        stroke="#ffffff"
        strokeWidth={1.2}
        strokeDasharray="4 3"
        opacity={0.9}
      />
      {fingerspitze && <circle cx={fingerspitze.x} cy={fingerspitze.y} r={2.2} fill="#ffffff" opacity={0.9} />}
    </g>
  );
}
