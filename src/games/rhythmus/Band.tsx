import type { CSSProperties } from 'react';

/** Die Band: Frosch am Schlagzeug, Fuchs mit Gitarre, Pinguin am Keyboard. Sie wippt im Takt des Lieds. */
export function Band({ takt, spielt, froh }: { takt: number; spielt: boolean; froh: boolean }) {
  const mund = (x: number, y: number) =>
    froh ? <path d={`M${x - 7},${y} q7,11 14,0 Z`} fill="#8d1735" /> : <path d={`M${x - 6},${y + 3} q6,4 12,0`} stroke="#2a1430" strokeWidth="2.200" fill="none" strokeLinecap="round" />;
  const auge = (x: number, y: number) => <g><circle cx={x} cy={y} r="4.600" fill="#fff" /><circle cx={x} cy={y + 0.5} r="2.500" fill="#1a1030" /></g>;
  return (
    <svg viewBox="0 0 300 112" className={`h-full w-auto max-w-full ${spielt ? '' : 'band-schaut-zu'}`} style={{ '--takt': `${takt}s` } as CSSProperties} aria-hidden="true">
      <ellipse cx="150" cy="105" rx="146" ry="7" fill="#000" opacity=".35" />
      {/* Fuchs mit Gitarre */}
      <g className="band-wippt">
        <path d="M32,104 q-4,-40 18,-42 q24,2 19,42 Z" fill="#ef7b2d" /><path d="M41,104 q-1,-28 9,-30 q11,2 10,30 Z" fill="#fff1dd" />
        <path d="M26,14 l6,24 h14 Z M74,14 l-6,24 h-14 Z" fill="#ef7b2d" /><path d="M31,22 l3,12 h7 Z M69,22 l-3,12 h-7 Z" fill="#4a1d10" />
        <path d="M24,42 q0,-18 26,-18 t26,18 q-6,24 -26,26 q-20,-2 -26,-26 Z" fill="#ef7b2d" /><path d="M27,50 q12,-6 23,4 q11,-10 23,-4 q-8,17 -23,18 q-15,-1 -23,-18 Z" fill="#fff1dd" />
        {auge(40, 42)}{auge(60, 42)}<circle cx="50" cy="53" r="3.200" fill="#1a1030" />{mund(50, 58)}
        <path d="M58,86 L104,58" stroke="#5b2b12" strokeWidth="6" strokeLinecap="round" /><path d="M100,54 l12,-5 l3,8 l-12,6 Z" fill="#5b2b12" />
        <path d="M34,92 q-3,-16 14,-15 q6,-9 16,-3 q9,8 0,17 q0,15 -17,13 q-12,-1 -13,-12 Z" fill="#e11d74" stroke="#fff" strokeWidth="2" /><circle cx="52" cy="89" r="5" fill="#3a0c22" />
        <path d="M66,72 q14,2 18,-2 M34,72 q-10,16 10,20" stroke="#ef7b2d" strokeWidth="7" strokeLinecap="round" fill="none" />
      </g>
      {/* Frosch am Schlagzeug */}
      <g className="band-wippt" style={{ animationDelay: `${-takt / 3}s` }}>
        <path d="M126,92 q0,-36 24,-36 t24,36 Z" fill="#3fae4e" />
        <circle cx="136" cy="20" r="10" fill="#4cc25c" /><circle cx="164" cy="20" r="10" fill="#4cc25c" /><ellipse cx="150" cy="38" rx="29" ry="22" fill="#4cc25c" />
        {auge(136, 19)}{auge(164, 19)}
        {froh ? <path d="M132,40 q18,22 36,0 Z" fill="#8d1735" /> : <path d="M133,43 q17,9 34,0" stroke="#14532d" strokeWidth="2.500" fill="none" strokeLinecap="round" />}
        <path d="M130,70 L112,58 L122,48 M170,70 L188,58 L178,48" stroke="#4cc25c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M122,48 L112,66 M178,48 L188,66" stroke="#f4dcae" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g stroke="#ffd766" strokeWidth="3"><path d="M106,68 V104 M194,68 V104" stroke="#8b86a8" /><ellipse cx="106" cy="68" rx="15" ry="3.500" fill="#ffd766" /><ellipse cx="194" cy="68" rx="15" ry="3.500" fill="#ffd766" /></g>
      <circle cx="150" cy="86" r="20" fill="#f8f4ff" stroke="#e11d74" strokeWidth="5" /><path d="M150,76 l3,6.500 l7,0.500 l-5.500,4.500 l2,7 l-6.500,-4 l-6.500,4 l2,-7 l-5.500,-4.500 l7,-0.500 Z" fill="#e11d74" />
      {/* Pinguin am Keyboard */}
      <g className="band-wippt" style={{ animationDelay: `${(-takt * 2) / 3}s` }}>
        <path d="M224,104 q-6,-80 26,-82 q32,2 26,82 Z" fill="#27345f" /><path d="M233,104 q-4,-50 17,-52 q21,2 17,52 Z" fill="#fff" />
        <path d="M232,44 q2,-16 18,-10 q16,-6 18,10 q-2,14 -18,14 t-18,-14 Z" fill="#fff" />{auge(242, 42)}{auge(258, 42)}
        <path d="M243,49 h14 l-7,9 Z" fill="#ffab2e" /><path d="M226,30 q24,-26 48,0" stroke="#5cc8ff" strokeWidth="5" fill="none" /><circle cx="226" cy="36" r="7" fill="#5cc8ff" /><circle cx="274" cy="36" r="7" fill="#5cc8ff" />
        <path d="M230,66 q-14,8 -8,16 M270,66 q14,8 8,16" stroke="#27345f" strokeWidth="8" strokeLinecap="round" fill="none" />
      </g>
      <path d="M210,82 h80 v12 h-80 Z" fill="#7a5fc0" /><path d="M213,84 h74 v7 h-74 Z" fill="#fff" />
      <path d="M220,84 v4 M228,84 v4 M242,84 v4 M250,84 v4 M258,84 v4 M272,84 v4 M280,84 v4" stroke="#1a1030" strokeWidth="3.500" />
      <path d="M222,94 l-6,11 M278,94 l6,11" stroke="#8b86a8" strokeWidth="3" />
    </svg>
  );
}
