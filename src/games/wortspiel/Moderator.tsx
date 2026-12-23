import type { Stimmung } from '../../core/Leiterspiel';

/** Die Gastgeberin von Word Play: eine Eule mit Brille auf einem Stapel Bücher. */
export function Moderator({ stimmung }: { stimmung: Stimmung }) {
  const froh = stimmung === 'froh' || stimmung === 'jubel';
  const blick = stimmung === 'wartet' ? 6 : 0;
  return (
    <svg viewBox="0 0 170 180" className="h-full w-auto" aria-hidden="true">
      <g className={froh ? 'moderator-huepft' : 'moderator-atmet'}>
        {/* Flügel: ausgebreitet bei Freude, sonst angelegt. */}
        <g fill="#7a3fb8" stroke="#35135e" strokeWidth="3" strokeLinejoin="round">
          {froh ? (
            <><path d="M44,96 Q10,84 6,42 Q18,54 26,50 Q30,62 40,60 Q42,72 54,76 Z" /><path d="M126,96 Q160,84 164,42 Q152,54 144,50 Q140,62 130,60 Q128,72 116,76 Z" /></>
          ) : (
            <><path d="M44,78 Q18,104 34,146 Q52,136 54,100 Z" /><path d="M126,78 Q152,104 136,146 Q118,136 116,100 Z" /></>
          )}
        </g>
        <path d="M85,34 Q132,34 132,96 Q132,150 85,150 Q38,150 38,96 Q38,34 85,34 Z" fill="#9d5be0" stroke="#35135e" strokeWidth="3" />
        <path d="M85,88 Q114,88 114,118 Q114,146 85,146 Q56,146 56,118 Q56,88 85,88 Z" fill="#ffe2c4" />
        <path d="M68,108 q6,7 12,0 M90,108 q6,7 12,0 M79,120 q6,7 12,0 M68,132 q6,7 12,0 M90,132 q6,7 12,0" stroke="#d79b6c" strokeWidth="3" fill="none" strokeLinecap="round" />
        <g transform={stimmung === 'traurig' ? 'rotate(-6 85 80)' : stimmung === 'wartet' ? 'rotate(6 85 80)' : undefined}>
          <path d="M42,54 Q38,28 34,18 Q56,22 68,36 Z M128,54 Q132,28 136,18 Q114,22 102,36 Z" fill="#7a3fb8" stroke="#35135e" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="63" cy="66" r="22" fill="#fff" stroke="#ffcf4a" strokeWidth="5" />
          <circle cx="107" cy="66" r="22" fill="#fff" stroke="#ffcf4a" strokeWidth="5" />
          {froh ? (
            <path d="M53,70 q10,-15 20,0 M97,70 q10,-15 20,0" stroke="#22103d" strokeWidth="6" fill="none" strokeLinecap="round" />
          ) : (
            <g className="moderator-blinzelt" fill="#22103d">
              <circle cx={65 + blick} cy={stimmung === 'traurig' ? 72 : 66} r="10" />
              <circle cx={105 + blick} cy={stimmung === 'traurig' ? 72 : 66} r="10" />
              <g fill="#fff"><circle cx={69 + blick} cy={stimmung === 'traurig' ? 68 : 62} r="3.500" /><circle cx={109 + blick} cy={stimmung === 'traurig' ? 68 : 62} r="3.500" /></g>
            </g>
          )}
          {stimmung === 'traurig' && <path d="M42,50 L76,42 M128,50 L94,42" stroke="#35135e" strokeWidth="6" strokeLinecap="round" />}
          <path d="M85,72 l-9,9 l9,13 l9,-13 Z" fill="#ff9f2e" stroke="#9c4a00" strokeWidth="2.500" strokeLinejoin="round" />
          {froh && <path d="M78,90 q7,11 14,0 Z" fill="#c2255c" />}
        </g>
        <path d="M68,150 v6 M76,150 v6 M94,150 v6 M102,150 v6" stroke="#ff9f2e" strokeWidth="5" strokeLinecap="round" />
      </g>
      <rect x="26" y="154" width="118" height="13" rx="4" fill="#ff6fae" stroke="#7a1648" strokeWidth="2.500" />
      <rect x="16" y="167" width="134" height="14" rx="4" fill="#4fc3f7" stroke="#0f4c75" strokeWidth="2.500" />
      <path d="M130,157 V164 M138,157 V164 M28,170 V178 M36,170 V178" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}
