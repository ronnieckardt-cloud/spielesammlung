import { memo, useMemo } from 'react';
import { istWand } from './labyrinth';
import type { Labyrinth } from './labyrinth';
import type { ExtraArt } from './logik';
import { KRAFTPILLE_PFAD } from './figuren';
import { PILLE_FARBE, PUNKT_FARBE } from './farben';

/** Je Level eine eigene Leuchtfarbe. Kein Rot und kein Hellblau: Das sind Geister und Spieler. */
export const WAND_FARBEN = ['#818cf8', '#34d399', '#a3e635', '#c084fc', '#2dd4bf', '#94a3b8'] as const;
export const wandFarbe = (level: number) => WAND_FARBEN[(level - 1) % WAND_FARBEN.length]!;

/**
 * Die Mauern als ein einziger Linienzug, zweimal übereinander gemalt: breit
 * in der Leuchtfarbe, darüber schmaler und dunkel. Übrig bleibt ein
 * gleichmäßiger Umriss mit runden Ecken, der an jeder Kreuzung von selbst
 * stimmt — einzelne Kästchen je Feld sahen immer nach Kacheln aus.
 */
export function mauerPfad(l: Labyrinth): string {
  let d = '';
  for (let y = 0; y < l.hoehe; y++)
    for (let x = 0; x < l.breite; x++) {
      if (!istWand(l, x, y)) continue;
      const rechts = istWand(l, x + 1, y) && x + 1 < l.breite;
      const unten = istWand(l, x, y + 1) && y + 1 < l.hoehe;
      const m = `M${x + 0.5} ${y + 0.5}`;
      if (rechts) d += `${m}h1`;
      if (unten) d += `${m}v1`;
      if (!rechts && !unten) d += `${m}h0`;
    }
  return d;
}

export const Mauern = memo(function Mauern({ labyrinth, level }: { labyrinth: Labyrinth; level: number }) {
  const d = useMemo(() => mauerPfad(labyrinth), [labyrinth]);
  const farbe = wandFarbe(level);
  const linie = { d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox={`0 0 ${labyrinth.breite} ${labyrinth.hoehe}`} className="absolute inset-0 size-full" aria-hidden="true">
      <path {...linie} stroke={farbe} strokeWidth="0.92" opacity="0.13" />
      <path {...linie} stroke={farbe} strokeWidth="0.56" />
      <path {...linie} stroke="#12142a" strokeWidth="0.38" />
      <path {...linie} stroke={farbe} strokeWidth="0.3" opacity="0.16" />
    </svg>
  );
});

/** Punkte und Kraftpillen. Zeichnet nur neu, wenn wirklich etwas gefressen wurde. */
export const Futter = memo(function Futter({
  labyrinth,
  punkte,
  kraftpillen,
}: {
  labyrinth: Labyrinth;
  punkte: ReadonlySet<string>;
  kraftpillen: ReadonlySet<string>;
}) {
  const ort = (k: string) => k.split(',').map((n) => Number(n) + 0.5) as [number, number];
  return (
    <svg viewBox={`0 0 ${labyrinth.breite} ${labyrinth.hoehe}`} className="absolute inset-0 size-full" aria-hidden="true">
      {[...punkte].map((k) => {
        const [x, y] = ort(k);
        return <circle key={k} cx={x} cy={y} r="0.13" fill={PUNKT_FARBE} />;
      })}
      {[...kraftpillen].map((k) => {
        const [x, y] = ort(k);
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <circle r="0.6" fill={PILLE_FARBE} opacity="0.14" />
            {/* Der Puls sitzt außen, die Größe innen: Eine Animation über `scale` überschreibt sonst das Attribut. */}
            <g className="pulsiert" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <path d={KRAFTPILLE_PFAD} fill={PILLE_FARBE} transform="scale(0.045) translate(-12 -11.6)" />
            </g>
          </g>
        );
      })}
    </svg>
  );
});

export const EXTRA_NAMEN: Record<ExtraArt, string> = { schild: 'Schild', frost: 'Frost', tempo: 'Turbo' };
export const EXTRA_FARBEN: Record<ExtraArt, string> = { schild: '#4ade80', frost: '#7dd3fc', tempo: '#fde047' };

/** Drei Umrisse, die man auch bei zwanzig Pixeln nicht verwechselt: Wappen, Kristall, Blitz. */
export function ExtraZeichen({ art }: { art: ExtraArt }) {
  const farbe = EXTRA_FARBEN[art];
  return (
    <svg viewBox="0 0 40 40" className="size-full" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#0b1020" stroke={farbe} strokeWidth="2.5" />
      {art === 'schild' && <path d="M20 8 L30 12 V20 Q30 28 20 33 Q10 28 10 20 V12 Z" fill={farbe} />}
      {art === 'frost' && (
        <path d="M20 8V32M9.6 14 30.4 26M30.4 14 9.6 26M16 10l4 3 4-3M16 30l4-3 4 3" stroke={farbe} strokeWidth="3" strokeLinecap="round" fill="none" />
      )}
      {art === 'tempo' && <path d="M23 6 11 22h7l-2 12 13-17h-8Z" fill={farbe} />}
    </svg>
  );
}

