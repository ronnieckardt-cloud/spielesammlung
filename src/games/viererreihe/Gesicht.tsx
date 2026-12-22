import type { Stufe } from './logik';

export type Laune = 'ruhig' | 'denkt' | 'froh' | 'traurig';

/**
 * Die sechs Gegner. Jeder hat eine eigene **Kopfform** und ein eigenes Merkmal
 * (Schopf, Dutt, Ohren, Brille, Antenne, Kapuze) — wer drankommt, erkennt man auch
 * ohne die Farbe.
 */
const FARBEN: Record<Stufe, { haut: string; dunkel: string; extra: string }> = {
  winzig: { haut: '#fde68a', dunkel: '#d97706', extra: '#f59e0b' },
  locker: { haut: '#fbcfe8', dunkel: '#be185d', extra: '#9d174d' },
  leicht: { haut: '#d6a77a', dunkel: '#7c4a21', extra: '#8b5a2b' },
  mittel: { haut: '#a7f3d0', dunkel: '#047857', extra: '#065f46' },
  schwer: { haut: '#cbd5e1', dunkel: '#475569', extra: '#ef4444' },
  meister: { haut: '#c4b5fd', dunkel: '#5b21b6', extra: '#312e81' },
};

const MUND: Record<Laune, string> = {
  ruhig: 'M23 45q9 5 18 0',
  denkt: 'M27 46h9',
  froh: 'M21 42q11 14 22 0z',
  traurig: 'M24 48q8-7 16 0',
};

export function Gesicht({ stufe, laune = 'ruhig', className }: { stufe: Stufe; laune?: Laune; className?: string }) {
  const f = FARBEN[stufe];
  // Beim Nachdenken schaut er aufs Brett hinunter.
  const blick = laune === 'denkt' ? 2.2 : 0;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {stufe === 'winzig' && <path d="M30 12q-4-9 4-10-3 5 3 9z" fill={f.extra} />}
      {stufe === 'locker' && (
        <>
          <circle cx="32" cy="9" r="8" fill={f.extra} />
          <path d="M8 38C4 8 60 8 56 38z" fill={f.extra} />
        </>
      )}
      {stufe === 'leicht' && (
        <>
          {[14, 50].map((x) => (
            <g key={x}>
              <circle cx={x} cy="17" r="9" fill={f.extra} />
              <circle cx={x} cy="17" r="4.5" fill={f.haut} />
            </g>
          ))}
        </>
      )}
      {stufe === 'mittel' && <path d="M9 36Q6 9 32 8t23 28l-6-13q-17 4-32-1z" fill={f.extra} />}
      {stufe === 'schwer' && (
        <>
          <path d="M32 14V6" stroke={f.dunkel} strokeWidth="3" />
          <circle cx="32" cy="5" r="4" fill={f.extra} />
          <rect x="4" y="30" width="7" height="14" rx="3" fill={f.dunkel} />
          <rect x="53" y="30" width="7" height="14" rx="3" fill={f.dunkel} />
        </>
      )}
      {stufe === 'meister' && <path d="M32 1Q61 14 58 61H6Q3 14 32 1z" fill={f.extra} />}

      {stufe === 'schwer' ? (
        <rect x="10" y="14" width="44" height="44" rx="9" fill={f.haut} stroke={f.dunkel} strokeWidth="2" />
      ) : (
        <ellipse
          cx="32" cy="37"
          rx={stufe === 'leicht' ? 24 : stufe === 'meister' ? 19 : 21}
          ry={stufe === 'winzig' ? 21 : 22}
          fill={f.haut} stroke={f.dunkel} strokeWidth="2"
        />
      )}
      {stufe === 'mittel' && <path d="M13 28q8-13 38 0-6-16-20-15T13 28z" fill={f.extra} />}
      {stufe === 'meister' && <path d="M32 15l4 6-4 6-4-6z" fill="#fde047" stroke={f.dunkel} strokeWidth="1.2" />}

      {[24, 40].map((x) => (
        <g key={x}>
          {stufe === 'winzig' && laune !== 'froh' ? (
            // Halb geschlossen: Er träumt.
            <path d={`M${x - 5} 34h10a5 5 0 0 1-10 0z`} fill="#1e293b" />
          ) : (
            <>
              <circle cx={x} cy="34" r="5" fill="#ffffff" />
              <circle cx={x} cy={34 + blick} r="2.8" fill="#1e293b" />
            </>
          )}
          {stufe === 'mittel' && <circle cx={x} cy="34" r="7" fill="none" stroke="#0f172a" strokeWidth="1.8" />}
        </g>
      ))}
      {stufe === 'mittel' && <path d="M31 34h2" stroke="#0f172a" strokeWidth="1.8" />}
      {stufe === 'leicht' && <ellipse cx="32" cy="41" rx="4" ry="2.8" fill={f.dunkel} />}
      <path
        d={MUND[laune]}
        transform={stufe === 'leicht' ? 'translate(0 3)' : undefined}
        fill={laune === 'froh' ? '#7f1d1d' : 'none'}
        stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}
