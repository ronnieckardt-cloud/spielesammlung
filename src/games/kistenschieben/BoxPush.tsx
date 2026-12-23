import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { Kulisse } from '../../core/Kulisse';
import { useInput } from '../../core/useInput';
import { levelstand } from '../../core/levelstand';
import { Steuerkreuz } from '../../core/Steuerkreuz';
import { Startbildschirm } from '../../core/Startbildschirm';
import type { DekoTeil } from '../../core/Startbildschirm';
import { haptik } from '../../core/haptik';
import { sfx } from '../../core/sfx';
import type { GameProps } from '../../core/types';
import {
  LEVEL_ANZAHL,
  TIPP_KOSTEN,
  VERSATZ,
  alsFeld,
  alsPunkt,
  bestmarke,
  gehen,
  neuesLevel,
  neustart,
  punkteFuerStand,
  stufe,
  wegZu,
  zurueck,
} from './logik';
import type { Richtung, Zustand } from './logik';
import { lebendigeFelder, naechsterSchub } from './loeser';
import type { Schub } from './loeser';
import { FELD, Kiste, Raum, Schieber, TippPfeil, ortFuer } from './Zeichnung';
import { KistenIcon } from './Icon';

/**
 * Box Push — Kisten auf ihre Zielfelder schieben.
 *
 * Hier kann man sich einen Zug wirklich **verbauen**: Eine Kiste lässt sich nur schieben, nie
 * ziehen. Deshalb gehört „Rückgängig" zu den Regeln, und das Spiel sagt sofort, wenn es nicht
 * mehr weitergeht — ohne diese Meldung schiebt ein Kind zehn Minuten in einer verlorenen Lage.
 *
 * Gerechnet wird in `logik.ts` und `loeser.ts`, gezeichnet in `Zeichnung.tsx`.
 */

/** Tempo beim Laufen zu einem angetippten Feld. */
const SCHRITT_MS = 85;

/** Hält die Levelnummer über „Nochmal" hinweg und übernimmt sie beim Betreten aus dem Speicher. */
const levelStand = levelstand();

const DEKO: readonly DekoTeil[] = [
  { x: 8, y: 16, winkel: -10, verzoegerung: 0, inhalt: <DekoKiste /> },
  { x: 86, y: 12, winkel: 14, verzoegerung: 0.6, inhalt: <DekoKiste /> },
  { x: 88, y: 72, winkel: -6, verzoegerung: 1.2, inhalt: <DekoKiste /> },
  { x: 5, y: 74, winkel: 18, verzoegerung: 0.4, inhalt: <DekoKiste /> },
];

function DekoKiste() {
  return (
    <svg viewBox="0 0 20 20" className="size-11">
      <Kiste x={0} y={0} groesse={20} aufZiel={false} />
    </svg>
  );
}

const daheim = (z: Zustand) => z.kisten.filter((k) => z.brett.ziel[k]).length;

export function BoxPush({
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
   * Im Duell (`festesLevel` gesetzt) wird nichts gemeldet: Ein vorgegebenes Level ist kein
   * Fortschritt und darf den echten Stand nicht überschreiben.
   */
  const meldeLevel = (n: number) => {
    levelStand.setzen(n);
    onLevel?.(n);
  };
  const [gestartet, setGestartet] = useState(!istErsteRunde);
  const [z, zeigen] = useState<Zustand>(() =>
    neuesLevel(festesLevel ?? (globalThis as { __kistenLevel?: number }).__kistenLevel ?? levelStand.anfang(startLevel)),
  );
  /*
   * Der gültige Stand liegt in einer Ref, React zeigt ihn nur an. Töne und Stupse gehören
   * nicht in eine Updater-Funktion (React ruft sie mehrfach auf), und beim Laufen über mehrere
   * Felder muss jeder Schritt den vorigen schon kennen.
   */
  const zRef = useRef(z);
  const setzen = useCallback((neu: Zustand) => {
    zRef.current = neu;
    zeigen(neu);
  }, []);

  const [haltung, setHaltung] = useState<{ blick: Richtung; schiebt: boolean }>({ blick: 'unten', schiebt: false });
  const [tipp, setTipp] = useState<Schub | null>(null);
  const gemeldet = useRef(false);
  const laufRef = useRef(0);
  const { breite, hoehe, ziel } = z.brett;
  const ruhig = settings.reducedMotion;
  const nummer = stufe(z.level);
  const noch = punkteFuerStand(z);

  const anhalten = () => window.clearTimeout(laufRef.current);
  useEffect(() => anhalten, []);

  const ziehen = useCallback(
    (richtung: Richtung): boolean => {
      const alt = zRef.current;
      const neu = gehen(alt, richtung);
      const schiebt = neu.kisten !== alt.kisten;
      setHaltung({ blick: richtung, schiebt });
      if (neu === alt) {
        // Ohne Antwort sähe ein Zug gegen die Wand aus, als hätte die App ihn verpasst.
        haptik('fehler');
        return false;
      }
      setzen(neu);
      if (!schiebt) sfx('klick');
      else {
        setTipp(null);
        // Rastet eine Kiste ein, klettert der Ton eine Quinte: darauf spielt man hin.
        sfx('gut', daheim(neu) > daheim(alt) ? 7 : 0);
      }
      return true;
    },
    [setzen],
  );

  const beiRichtung = useCallback(
    (richtung: Richtung) => {
      anhalten();
      ziehen(richtung);
    },
    [ziehen],
  );

  useInput(
    (aktion) => {
      if (aktion === 'up') beiRichtung('oben');
      else if (aktion === 'down') beiRichtung('unten');
      else if (aktion === 'left') beiRichtung('links');
      else if (aktion === 'right') beiRichtung('rechts');
    },
    {
      aktiv: gestartet && !z.geloest,
      // Kein Wiederholen: Ein einziger Zug zu viel schiebt eine Kiste in die Ecke.
      wiederholen: [],
      // Vier gleichwertige Richtungen, kein „fallen lassen" — sonst wäre die Leertaste ein Zug.
      wurf: 'down',
    },
  );

  /*
   * Ein Zug je Antippen auch am Steuerkreuz. Der gemeinsame Baustein wiederholt beim Halten
   * und kennt dafür keinen Schalter, also wird hier gesperrt, bis der Finger hochgeht.
   */
  const bereitRef = useRef(true);
  useEffect(() => {
    const freigeben = () => {
      bereitRef.current = true;
    };
    window.addEventListener('pointerup', freigeben);
    window.addEventListener('pointercancel', freigeben);
    return () => {
      window.removeEventListener('pointerup', freigeben);
      window.removeEventListener('pointercancel', freigeben);
    };
  }, []);
  const beiKreuz = useCallback(
    (richtung: Richtung) => {
      if (!bereitRef.current) return;
      bereitRef.current = false;
      beiRichtung(richtung);
    },
    [beiRichtung],
  );

  /** Feld antippen: hinlaufen. Kiste direkt daneben antippen: schieben. */
  const beiFeld = (feld: number) => {
    anhalten();
    const stand = zRef.current;
    if (stand.geloest) return;
    const abstand = feld - alsFeld(stand.spieler, breite);
    if (stand.kisten.includes(feld)) {
      const richtung = (Object.keys(VERSATZ) as Richtung[]).find(
        (r) => VERSATZ[r].x + VERSATZ[r].y * breite === abstand,
      );
      if (richtung) ziehen(richtung);
      else haptik('fehler');
      return;
    }
    const weg = wegZu(stand, feld);
    if (!weg) {
      haptik('fehler');
      return;
    }
    const weiter = () => {
      const richtung = weg.shift();
      if (richtung && ziehen(richtung)) laufRef.current = window.setTimeout(weiter, SCHRITT_MS);
    };
    weiter();
  };

  const druckRef = useRef<{ x: number; y: number } | null>(null);
  const beiLoslassen = (e: PointerEvent<SVGSVGElement>) => {
    const druck = druckRef.current;
    druckRef.current = null;
    // Ein Wisch ist kein Antippen — der hat seinen Zug schon gemacht.
    if (!druck || Math.hypot(e.clientX - druck.x, e.clientY - druck.y) > 14) return;
    const kasten = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - kasten.left) / kasten.width) * breite);
    const y = Math.floor(((e.clientY - kasten.top) / kasten.height) * hoehe);
    if (x >= 0 && y >= 0 && x < breite && y < hoehe) beiFeld(alsFeld({ x, y }, breite));
  };

  const stellungWechseln = (neu: Zustand) => {
    anhalten();
    setTipp(null);
    setHaltung((h) => ({ ...h, schiebt: false }));
    setzen(neu);
  };

  const beiLevel = (n: number) => {
    if (festesLevel !== undefined || zRef.current.geloest) return;
    meldeLevel(n);
    stellungWechseln(neuesLevel(n));
  };

  /** Führt aus dieser Lage kein Weg mehr ans Ziel? Die Suche braucht wenige Millisekunden. */
  const verloren = useMemo(
    () => gestartet && naechsterSchub(z.brett, alsFeld(z.spieler, breite), z.kisten).unloesbar,
    // Der Spieler ändert daran nichts: Er wechselt seinen Bereich nur durch einen Schub.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gestartet, z.brett, z.kisten],
  );
  const lebt = useMemo(() => lebendigeFelder(z.brett), [z.brett]);
  useEffect(() => {
    if (!verloren) return;
    sfx('schlecht');
    haptik('fehler');
  }, [verloren]);

  const beiTipp = () => {
    if (tipp) return; // steht schon da, kostet nicht noch einmal
    anhalten();
    const stand = zRef.current;
    const { schub } = naechsterSchub(stand.brett, alsFeld(stand.spieler, breite), stand.kisten);
    if (!schub) return;
    sfx('klick');
    setTipp(schub);
    setzen({ ...stand, tipps: stand.tipps + 1 });
  };

  useEffect(() => {
    // Laufend, nicht erst beim Lösen: So sieht man, dass jeder unnötige Zug etwas kostet.
    if (gestartet) onScore(noch);
  }, [gestartet, noch, onScore]);

  useEffect(() => {
    if (!z.geloest || gemeldet.current) return;
    gemeldet.current = true;
    sfx('stufe');
    if (festesLevel === undefined) meldeLevel(z.level + 1);
    // Kurz stehen lassen: Wie die letzte Kiste einrastet, soll man sehen.
    const uhr = window.setTimeout(() => onGameOver(noch, true), 800);
    return () => window.clearTimeout(uhr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.geloest]);

  if (!gestartet) {
    return (
      <Startbildschirm
        titel="Box Push"
        untertitel="Schieb jede Kiste auf ein Zielfeld. Ziehen geht nicht — überleg vorher."
        bestScore={bestScore}
        verlauf="linear-gradient(160deg, #b45309 0%, #78350f 45%, #1c1917 100%)"
        deko={DEKO}
        Symbol={KistenIcon}
        knopfFarbe="#78350f"
        onStart={() => setGestartet(true)}
      />
    );
  }

  const geschafft = daheim(z);
  const ort = ortFuer(nummer);
  const start = alsFeld(z.spieler, breite);

  return (
    <div className="spielseite mit-kulisse flex min-h-0 flex-1 flex-col items-center gap-2 px-3 pt-2 pb-2">
      <Kulisse art="berge" />
      <div className="flex w-full max-w-md items-center justify-between gap-1 text-sm">
        <div className="flex items-center gap-1 font-semibold text-gedaempft">
          <button
            type="button"
            onClick={() => beiLevel(nummer - 1)}
            disabled={nummer <= 1 || festesLevel !== undefined}
            aria-label="Voriges Level"
            className="spielknopf text-base leading-none"
          >
            ‹
          </button>
          <span className="w-16 text-center tabular-nums">
            {nummer} / {LEVEL_ANZAHL}
          </span>
          <button
            type="button"
            onClick={() => beiLevel(nummer + 1)}
            disabled={nummer >= LEVEL_ANZAHL || festesLevel !== undefined}
            aria-label="Nächstes Level"
            className="spielknopf text-base leading-none"
          >
            ›
          </button>
        </div>
        <span className="text-right tabular-nums text-gedaempft max-[359px]:text-xs">
          <b className="text-text">{z.zuege}</b> {z.zuege === 1 ? 'Zug' : 'Züge'} · Bestmarke{' '}
          <b className="text-text">{bestmarke(z.level)}</b>
        </span>
      </div>

      <div className="spielbuehne">
        <svg
          viewBox={`0 0 ${breite * FELD} ${hoehe * FELD}`}
          className="spielbrett block touch-none select-none"
          style={{ '--vz': breite / hoehe } as CSSProperties}
          role="img"
          aria-label={`Box Push, Level ${nummer}, ${ort.name}. ${geschafft} von ${z.kisten.length} Kisten auf dem Ziel, ${z.zuege} Züge, Bestmarke ${bestmarke(z.level)}, noch ${noch} Punkte zu holen.`}
          onPointerDown={(e) => {
            druckRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={beiLoslassen}
          onPointerCancel={() => {
            druckRef.current = null;
          }}
        >
          <Raum brett={z.brett} start={start} ort={ort} />

          {/* Der Schlüssel ist der Platz in der Liste, nicht das Feld: Nur dann ist eine
              geschobene Kiste für React dieselbe und kann fahren statt zu springen. */}
          {z.kisten.map((f, i) => {
            const { x, y } = alsPunkt(f, breite);
            return (
              <Kiste
                key={i}
                x={x * FELD}
                y={y * FELD}
                groesse={FELD}
                aufZiel={!!ziel[f]}
                fest={!lebt.has(f)}
                ruhig={ruhig}
              />
            );
          })}

          <Schieber x={z.spieler.x * FELD} y={z.spieler.y * FELD} ruhig={ruhig} {...haltung} />

          {tipp && (
            <TippPfeil
              x={(tipp.kiste % breite) * FELD}
              y={Math.floor(tipp.kiste / breite) * FELD}
              dx={Math.abs(tipp.nach - tipp.kiste) === 1 ? tipp.nach - tipp.kiste : 0}
              dy={Math.abs(tipp.nach - tipp.kiste) === 1 ? 0 : Math.sign(tipp.nach - tipp.kiste)}
            />
          )}
        </svg>
      </div>

      {/* Feste Höhe, damit das Brett nicht springt. */}
      <p
        role="status"
        className="hinweis flex h-9 items-center"
        style={{ color: verloren ? '#fcd34d' : 'var(--color-gedaempft)' }}
      >
        {verloren
          ? 'So geht es nicht mehr auf. Nimm Rückgängig, bis die Meldung weg ist.'
          : tipp
            ? 'Schieb diese Kiste in Pfeilrichtung.'
            : z.zuege === 0
              ? 'Nur schieben, nie ziehen. Wische, oder tippe ein Feld an und lauf hin.'
              : `${geschafft} von ${z.kisten.length} Kisten am Ziel`}
      </p>

      <div className="flex w-full max-w-md items-center justify-between gap-2">
        <div className="flex flex-1 flex-col gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              sfx('klick');
              stellungWechseln(zurueck(zRef.current));
            }}
            disabled={z.verlauf.length === 0 || z.geloest}
            className="spielknopf w-full"
            style={verloren ? { borderColor: '#fcd34d', color: '#fcd34d' } : undefined}
          >
            Rückgängig
          </button>
          <button
            type="button"
            onClick={() => stellungWechseln(neustart(zRef.current))}
            disabled={z.verlauf.length === 0 || z.geloest}
            className="spielknopf w-full"
          >
            Von vorn
          </button>
        </div>

        <Steuerkreuz
          onRichtung={(r) =>
            beiKreuz(r === 'up' ? 'oben' : r === 'down' ? 'unten' : r === 'left' ? 'links' : 'rechts')
          }
          aktiv={!z.geloest}
          kompakt
        />

        <div className="flex flex-1 flex-col text-sm">
          <button
            type="button"
            onClick={beiTipp}
            disabled={z.geloest || verloren}
            className="spielknopf w-full"
            aria-label={`Tipp, kostet so viel wie ${TIPP_KOSTEN} Züge`}
          >
            Tipp
          </button>
        </div>
      </div>
    </div>
  );
}
