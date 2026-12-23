import type { Stimmung } from '../../core/Leiterspiel';

/** Der Quizmaster: ein Roboter mit Fliege, dessen Gesicht ein Bildschirm ist. Er fragt, bangt und freut sich mit. */
export function Moderator({ stimmung }: { stimmung: Stimmung }) {
  const froh = stimmung === 'froh' || stimmung === 'jubel';
  const LICHT = '#7df9ff';
  return (
    <svg viewBox="0 0 170 180" className="h-full w-auto" aria-hidden="true">
      <g className={froh ? 'moderator-huepft' : 'moderator-atmet'}>
        {/* Arme: hoch bei Freude, sonst auf dem Pult. */}
        <g stroke="#7c8db5" strokeWidth="11" fill="none" strokeLinecap="round">
          <path d={froh ? 'M52,112 Q26,98 24,66' : stimmung === 'traurig' ? 'M52,112 Q36,128 40,152' : 'M52,112 Q24,122 34,148'} />
          <path d={froh ? 'M118,112 Q144,98 146,66' : stimmung === 'wartet' ? 'M118,112 Q146,112 126,88' : 'M118,112 Q146,122 136,148'} />
        </g>
        <g fill="#ffcf4a" stroke="#a86a00" strokeWidth="2">
          <circle cx={froh ? 24 : stimmung === 'traurig' ? 40 : 34} cy={froh ? 62 : 150} r="9" />
          <circle cx={froh ? 146 : stimmung === 'wartet' ? 124 : 136} cy={froh ? 62 : stimmung === 'wartet' ? 88 : 150} r="9" />
        </g>
        <path d="M50,104 H120 L128,170 H42 Z" fill="#27398f" stroke="#101a52" strokeWidth="3" />
        <path d="M70,104 H100 L85,136 Z" fill="#f4f7ff" />
        <path d="M85,108 l-16,-8 v17 Z M85,108 l16,-8 v17 Z" fill="#ff4d6d" stroke="#9b1235" strokeWidth="2" strokeLinejoin="round" />
        <g transform={stimmung === 'traurig' ? 'rotate(-7 85 90)' : stimmung === 'wartet' ? 'rotate(5 85 90)' : undefined}>
          <path d="M85,24 V10" stroke="#7c8db5" strokeWidth="5" />
          <circle cx="85" cy="9" r="8" fill={froh ? '#5dff9b' : stimmung === 'traurig' ? '#ff7a7a' : '#ffcf4a'} stroke="#1a2458" strokeWidth="2" />
          <rect x="28" y="46" width="114" height="26" rx="9" fill="#7c8db5" />
          <rect x="36" y="22" width="98" height="74" rx="22" fill="#dfe7fb" stroke="#1a2458" strokeWidth="3" />
          <path d="M46,32 Q60,26 84,26" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
          <rect x="46" y="34" width="78" height="50" rx="14" fill="#0c1440" />
          <g stroke={LICHT} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {froh ? (
              <><path d="M57,54 l8,-9 l8,9 M97,54 l8,-9 l8,9" /><path d="M68,64 Q85,82 102,64 Z" fill={LICHT} /></>
            ) : stimmung === 'traurig' ? (
              <><path d="M58,46 l12,5 M112,46 l-12,5" /><path d="M73,75 Q85,64 97,75" /></>
            ) : stimmung === 'wartet' ? (
              <><circle cx="70" cy="50" r="4" fill={LICHT} /><circle cx="110" cy="50" r="4" fill={LICHT} /><circle cx="88" cy="70" r="4.500" /></>
            ) : (
              <><g className="moderator-blinzelt"><path d="M65,46 v9 M105,46 v9" strokeWidth="9" /></g><path d="M72,68 Q85,77 98,68" /></>
            )}
          </g>
        </g>
      </g>
      <path d="M14,150 H156 L146,182 H24 Z" fill="#141f66" stroke="#ffcf4a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12,146 H158 V156 H12 Z" fill="#ffcf4a" />
      <text x="85" y="177" textAnchor="middle" fontSize="20" fontWeight="900" fill="#ffcf4a">?</text>
    </svg>
  );
}
