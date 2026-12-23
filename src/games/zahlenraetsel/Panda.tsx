export type Laune = 'ruhig' | 'froh' | 'traurig' | 'denkt';

/** Der Helfer: Er schaut zu, freut sich mit und gibt die Tipps. Seine Laune zeigen Augen, Mund und Pfoten. */
export function Panda({ laune }: { laune: Laune }) {
  const DUNKEL = '#22252e';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-auto" aria-hidden="true">
      <g key={laune} className={laune === 'froh' ? 'moderator-huepft' : 'moderator-atmet'}>
        <ellipse cx="50" cy="92" rx="30" ry="20" fill={DUNKEL} />
        <ellipse cx="50" cy="99" rx="19" ry="17" fill="#fff" />
        <g stroke={DUNKEL} strokeWidth="13" strokeLinecap="round">
          <path d={laune === 'froh' ? 'M26,82 L11,62' : 'M26,86 L22,97'} />
          <path d={laune === 'froh' ? 'M74,82 L89,62' : laune === 'denkt' ? 'M76,88 L66,75' : 'M74,86 L78,97'} />
        </g>
        <g fill={DUNKEL}><circle cx="21" cy="17" r="12.500" /><circle cx="79" cy="17" r="12.500" /></g>
        <g fill="#5b606e"><circle cx="21" cy="18" r="6" /><circle cx="79" cy="18" r="6" /></g>
        <ellipse cx="50" cy="43" rx="38" ry="33" fill="#fff" stroke="#c9d3da" strokeWidth="1.500" />
        <path d="M18,56 Q50,86 82,56 Q74,76 50,76 T18,56 Z" fill="#dfe7ec" />
        <g fill={DUNKEL}>
          <ellipse cx="33" cy="42" rx="10.500" ry="12.500" transform="rotate(24 33 42)" />
          <ellipse cx="67" cy="42" rx="10.500" ry="12.500" transform="rotate(-24 67 42)" />
        </g>
        {laune === 'froh' ? (
          <path d="M28,44 q6,-8 12,0 M60,44 q6,-8 12,0" stroke="#fff" strokeWidth="3.500" fill="none" strokeLinecap="round" />
        ) : (
          <g className="moderator-blinzelt" fill="#fff">
            <circle cx={laune === 'denkt' ? 37 : 35} cy={laune === 'denkt' ? 37 : 41} r="4.600" />
            <circle cx={laune === 'denkt' ? 67 : 65} cy={laune === 'denkt' ? 37 : 41} r="4.600" />
          </g>
        )}
        <ellipse cx="50" cy="54" rx="5.500" ry="3.800" fill={DUNKEL} />
        {laune === 'froh' ? <path d="M40,59 Q50,75 60,59 Z" fill="#e0405e" stroke={DUNKEL} strokeWidth="2.500" strokeLinejoin="round" />
          : laune === 'traurig' ? <path d="M42,67 Q50,59 58,67" fill="none" stroke={DUNKEL} strokeWidth="3" strokeLinecap="round" />
          : laune === 'denkt' ? <path d="M45,65 h9" stroke={DUNKEL} strokeWidth="3" strokeLinecap="round" />
          : <path d="M41,60 Q46,67 50,60 Q54,67 59,60" fill="none" stroke={DUNKEL} strokeWidth="2.600" strokeLinecap="round" />}
        <g fill="#ff9db0" opacity=".75"><circle cx="21" cy="57" r="5" /><circle cx="79" cy="57" r="5" /></g>
      </g>
    </svg>
  );
}
