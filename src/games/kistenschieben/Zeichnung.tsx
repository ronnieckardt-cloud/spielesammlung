import type { CSSProperties } from 'react';
import type { Brett, Richtung } from './logik';
import { FERTIG, FERTIG_RAND, HOLZ, HOLZ_BAND, HOLZ_RAND, ZIELRING } from './farben';

/**
 * Alles, was auf dem Brett zu sehen ist.
 *
 * Der Blick kommt schräg von oben: Mauern und Kisten zeigen eine helle Oberseite und
 * darunter eine dunklere Vorderseite. Beide bleiben **innerhalb** ihres Feldes — ragten sie
 * nach oben heraus, müsste nach Zeilen sortiert gezeichnet werden, und eine Kiste, die beim
 * Schieben die Zeile wechselt, wäre für React ein anderes Element und spränge.
 */

export const FELD = 10;
const SCHUB_MS = 130;

/** Alle zehn Level ein anderer Ort. Reine Optik. */
export type Ort = {
  name: string;
  boden: readonly [string, string];
  oben: string;
  kante: string;
  vorn: string;
  fuge: string;
};

export const ORTE: readonly Ort[] = [
  { name: 'Lagerhaus', boden: ['#4a3f38', '#433932'], oben: '#928c87', kante: '#d6d3d1', vorn: '#6b6460', fuge: '#57514d' },
  { name: 'Garten', boden: ['#5f4d33', '#57462e'], oben: '#37803a', kante: '#7bc96f', vorn: '#245c2b', fuge: '#1b4720' },
  { name: 'Eiskeller', boden: ['#35546b', '#2f4c62'], oben: '#8cc4de', kante: '#e6f7ff', vorn: '#4f8fb0', fuge: '#3b7594' },
  { name: 'Nachtschicht', boden: ['#2b2550', '#262047'], oben: '#6a4cc0', kante: '#c4b0ff', vorn: '#46318c', fuge: '#35246e' },
];

export const ortFuer = (stufe: number): Ort => ORTE[Math.floor((stufe - 1) / 10) % ORTE.length]!;

/** Felder, die man vom Start aus betreten könnte. Alles andere wird gar nicht erst gezeichnet. */
function innen({ breite, wand }: Brett, start: number): Set<number> {
  const felder = new Set([start]);
  for (const f of felder) for (const d of [-breite, breite, -1, 1]) if (wand[f + d] === false) felder.add(f + d);
  return felder;
}

export function Raum({ brett, start, ort }: { brett: Brett; start: number; ort: Ort }) {
  const { breite, wand, ziel } = brett;
  const drin = innen(brett, start);
  const ringsum = [-breite - 1, -breite, -breite + 1, -1, 1, breite - 1, breite, breite + 1];
  return (
    <>
      {wand.map((istWand, f) => {
        const x = (f % breite) * FELD;
        const y = Math.floor(f / breite) * FELD;
        if (istWand) {
          // Nur Mauern am Raum: Ein voller Block bis zum Rand sähe aus wie ein Kasten mit Loch.
          const amRaum = ringsum.some((d) => drin.has(f + d) && Math.abs(((f + d) % breite) - (f % breite)) <= 1);
          if (!amRaum) return null;
          const vornFrei = drin.has(f + breite);
          return (
            <g key={f}>
              <rect x={x - 0.05} y={y - 0.05} width={FELD + 0.1} height={FELD + 0.1} fill={ort.oben} />
              {/* Etwas Körnung, sonst ist die Oberseite eine leere Farbfläche. */}
              <path
                d={`M${x + 1.5 + ((f * 7) % 5)},${y + 2.2} h1.6 M${x + 1.2 + ((f * 3) % 6)},${y + 4.2} h1 ${vornFrei ? '' : `M${x + 1 + ((f * 5) % 6)},${y + 6.6} h1.8 M${x + 2 + ((f * 11) % 5)},${y + 8.6} h1`}`}
                stroke={ort.vorn}
                strokeWidth={0.7}
                strokeLinecap="round"
                opacity={0.35}
              />
              {!wand[f - breite] && <rect x={x} y={y} width={FELD} height={0.7} fill={ort.kante} />}
              {!wand[f - 1] && <rect x={x} y={y} width={0.5} height={FELD} fill={ort.kante} opacity={0.7} />}
              {vornFrei && (
                <>
                  <rect x={x - 0.05} y={y + 5.6} width={FELD + 0.1} height={4.45} fill={ort.vorn} />
                  <rect x={x} y={y + 5.2} width={FELD} height={0.6} fill={ort.kante} />
                  <path
                    d={`M${x},${y + 7.9} h10 M${x + (f % 2 ? 3 : 7)},${y + 5.8} v2.1 M${x + (f % 2 ? 7 : 3)},${y + 7.9} v2.1`}
                    stroke={ort.fuge}
                    strokeWidth={0.45}
                  />
                </>
              )}
            </g>
          );
        }
        if (!drin.has(f)) return null;
        return (
          <g key={f}>
            <rect
              x={x - 0.05}
              y={y - 0.05}
              width={FELD + 0.1}
              height={FELD + 0.1}
              fill={ort.boden[(f % breite + Math.floor(f / breite)) % 2]}
            />
            {/* Schatten der Mauern: Das Licht kommt von oben links. */}
            {wand[f - breite] && <rect x={x} y={y} width={FELD} height={2.2} fill="#000" opacity={0.28} />}
            {wand[f - 1] && <rect x={x} y={y} width={1.5} height={FELD} fill="#000" opacity={0.18} />}
            {ziel[f] && (
              <g>
                <rect x={x + 1.1} y={y + 1.1} width={7.8} height={7.8} rx={1.4} fill={ZIELRING} opacity={0.16} />
                <path
                  d={`M${x + 1.2},${y + 3.4} v-1 a1.2,1.2 0 0 1 1.2,-1.2 h1 M${x + 6.6},${y + 1.2} h1 a1.2,1.2 0 0 1 1.2,1.2 v1
                      M${x + 8.8},${y + 6.6} v1 a1.2,1.2 0 0 1 -1.2,1.2 h-1 M${x + 3.4},${y + 8.8} h-1 a1.2,1.2 0 0 1 -1.2,-1.2 v-1`}
                  fill="none"
                  stroke={ZIELRING}
                  strokeWidth={0.9}
                  strokeLinecap="round"
                />
                <circle cx={x + 5} cy={y + 5} r={1.3} fill={ZIELRING} />
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}

/**
 * Fährt ein Spielteil an seinen Platz, statt es dorthin springen zu lassen. Als
 * CSS-`transform`, nicht als Attribut: Nur die Eigenschaft lässt sich überblenden.
 */
function fahrt(x: number, y: number, ruhig: boolean): CSSProperties {
  return {
    transform: `translate(${x}px, ${y}px)`,
    transition: ruhig ? undefined : `transform ${SCHUB_MS}ms ease-out`,
  };
}

/**
 * Eine Kiste. Auf dem Ziel wird sie golden **und** trägt einen Haken, festgefahren ein Kreuz —
 * Farbe ist nie das einzige Merkmal.
 */
export function Kiste({
  x,
  y,
  groesse,
  aufZiel,
  fest = false,
  ruhig = true,
}: {
  x: number;
  y: number;
  groesse: number;
  aufZiel: boolean;
  /** Von hier kommt sie auf kein Ziel mehr. */
  fest?: boolean;
  ruhig?: boolean;
}) {
  const rand = aufZiel ? FERTIG_RAND : HOLZ_RAND;
  return (
    <g style={fahrt(x, y, ruhig)}>
      <g transform={`scale(${groesse / 10})`}>
        <ellipse cx={5.4} cy={9.1} rx={4.6} ry={1} fill="#000" opacity={0.35} />
        <rect x={0.8} y={0.8} width={8.4} height={8.4} rx={1} fill={aufZiel ? '#d9a514' : HOLZ_BAND} stroke={rand} strokeWidth={0.6} />
        <path d="M3.4,7 v2 M6.6,7 v2" stroke={rand} strokeWidth={0.4} opacity={0.7} />
        <rect x={1.1} y={1.1} width={7.8} height={5.8} rx={0.8} fill={aufZiel ? FERTIG : HOLZ} />
        <rect x={2} y={1.9} width={6} height={4.2} rx={0.4} fill="none" stroke={aufZiel ? '#e3b83a' : HOLZ_BAND} strokeWidth={0.6} />
        {!aufZiel && !fest && <path d="M2.2,2.1 L7.8,5.9" stroke={HOLZ_BAND} strokeWidth={0.8} />}
        <path d="M1.8,1.5 H8.2" stroke="#fff" strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
        {aufZiel && (
          <path d="M3.2,4.1 L4.6,5.4 L7,2.7" fill="none" stroke={FERTIG_RAND} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />
        )}
        {fest && (
          <path d="M3.4,2.5 L6.6,5.6 M6.6,2.5 L3.4,5.6" stroke="#dc2626" strokeWidth={1.2} strokeLinecap="round" />
        )}
      </g>
    </g>
  );
}

const HAUT = '#f5c9a3';

/** Der Lagerarbeiter, von schräg oben. Er schaut dorthin, wohin er geht, und stemmt sich gegen die Kiste. */
export function Schieber({
  x,
  y,
  blick,
  schiebt,
  ruhig,
}: {
  x: number;
  y: number;
  blick: Richtung;
  schiebt: boolean;
  ruhig: boolean;
}) {
  const seite = blick === 'links' ? -1 : blick === 'rechts' ? 1 : 0;
  const hinten = blick === 'oben';
  // Hände: beim Schieben nach vorn gestreckt, sonst neben dem Körper.
  const haende: readonly [number, number][] = !schiebt
    ? [[2.5, 6.9], [7.5, 6.9]]
    : seite
      ? [[5 + seite * 4, 5.7], [5 + seite * 4, 7.1]]
      : hinten
        ? [[3.2, 1.5], [6.8, 1.5]]
        : [[3.2, 8.7], [6.8, 8.7]];
  const arme = haende.map(([hx, hy], i) => (
    <path key={i} d={`M${seite ? 5 : i ? 6.6 : 3.4},6 L${hx},${hy}`} stroke="#1d4ed8" strokeWidth={1.5} strokeLinecap="round" />
  ));
  return (
    <g style={fahrt(x, y, ruhig)}>
      <ellipse cx={5.2} cy={9.2} rx={2.9} ry={0.8} fill="#000" opacity={0.35} />
      <rect x={3.3} y={7.6} width={1.5} height={1.7} rx={0.6} fill="#1e293b" />
      <rect x={5.2} y={7.6} width={1.5} height={1.7} rx={0.6} fill="#1e293b" />
      {hinten && arme}
      <rect x={2.9} y={4.9} width={4.2} height={3.4} rx={1.5} fill="#2563eb" />
      {/* Warnweste: zwei helle Streifen, damit er sich vom Boden abhebt. */}
      <path d="M3.1,6.9 H6.9" stroke="#fde047" strokeWidth={0.7} />
      {!hinten && arme}
      {haende.map(([hx, hy], i) => (
        <circle key={i} cx={hx} cy={hy} r={0.8} fill={HAUT} />
      ))}
      <circle cx={5 + seite * 0.3} cy={3.4} r={2.3} fill={hinten ? '#5b3a1e' : HAUT} />
      {!hinten && (
        <g fill="#1e293b">
          {seite !== 1 && <circle cx={4.2 + seite * 0.8} cy={3.9} r={0.36} />}
          {seite !== -1 && <circle cx={5.8 + seite * 0.8} cy={3.9} r={0.36} />}
        </g>
      )}
      {/* Helm */}
      <path d={`M${2.6 + seite * 0.3},3.1 a2.4,2.5 0 0 1 4.8,0 Z`} fill="#f97316" />
      <rect x={2.2 + seite * 0.9} y={2.7} width={5.6} height={0.75} rx={0.37} fill={hinten ? '#f97316' : '#fdba74'} />
      <path d={`M${3.7 + seite * 0.3},1.6 q0.6,-0.6 1.4,-0.5`} stroke="#fff" strokeWidth={0.4} strokeLinecap="round" fill="none" opacity={0.8} />
    </g>
  );
}

/** Der Tipp: ein gelber Pfeil auf der Kiste, in Schubrichtung. */
export function TippPfeil({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  return (
    <g transform={`translate(${x + 5 + dx * 7} ${y + 5 + dy * 7}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}>
      <path d="M-4,-1.3 H0 V-3.4 L4,0 L0,3.4 V1.3 H-4 Z" fill="#facc15" stroke="#422006" strokeWidth={0.7} strokeLinejoin="round" />
    </g>
  );
}
