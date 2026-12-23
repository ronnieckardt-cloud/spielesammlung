import { AppSymbol } from '../../core/AppSymbol';

/** App-Symbol: Mika mit dem Farbblaster, dahinter zwei Aufziehgegner und ein großer Klecks. */
export function ArenaIcon({ className }: { className?: string }) {
  return (
    <AppSymbol id="arena" verlauf={['#ffd23f', '#ff7a3d', '#8b1f6b']} schriftzug="ARENA BRAWLER" className={className}>
      <path d="M32 3c7-2 9 5 14 5s11-1 11 5-5 7-3 12-1 9-7 8-7 5-14 6-10-5-16-5-9-4-7-10-5-7-3-13 7-4 12-4 7-3 13-4z" fill="#fff3c4" opacity={0.55} />
      {/* Kreisel */}
      <g transform="translate(51 14)">
        <path d="M0 12-8 2h16z" fill="#c7d0e6" />
        <rect x={-9} y={-2} width={18} height={5} rx={2.500} fill="#7a4dff" />
        <path d="M-7-2q7-7 14 0z" fill="#2fe0d0" />
        <rect x={-1.200} y={-9} width={2.400} height={5} rx={1} fill="#ffc23a" />
        <circle cx={-3} cy={0.500} r={1.900} fill="#fff" /><circle cx={3} cy={0.500} r={1.900} fill="#fff" />
        <circle cx={-2.700} cy={0.900} r={0.900} fill="#1b1e33" /><circle cx={2.700} cy={0.900} r={0.900} fill="#1b1e33" />
      </g>
      {/* Maus */}
      <g transform="translate(12 16)">
        <circle cx={-5} cy={-5} r={4} fill="#8f9bff" /><circle cx={5} cy={-5} r={4} fill="#8f9bff" />
        <circle cx={-5} cy={-5} r={2.300} fill="#ffb3cf" /><circle cx={5} cy={-5} r={2.300} fill="#ffb3cf" />
        <ellipse cx={0} cy={2} rx={7.500} ry={6.500} fill="#8f9bff" />
        <circle cx={-2.800} cy={0.500} r={1.900} fill="#fff" /><circle cx={2.800} cy={0.500} r={1.900} fill="#fff" />
        <circle cx={-2.300} cy={0.900} r={0.900} fill="#1b1e33" /><circle cx={2.300} cy={0.900} r={0.900} fill="#1b1e33" />
        <circle cx={0} cy={4.500} r={1.300} fill="#ff4f7d" />
      </g>
      {/* Mika */}
      <g transform="translate(31 25)">
        <rect x={-8} y={7} width={16} height={13} rx={6} fill="#2f8cff" />
        <rect x={-4.500} y={9.500} width={9} height={6} rx={2} fill="#fff" />
        <circle cx={0} cy={0} r={10.500} fill="#ffcfa3" />
        <path d="M-11.500 0a11.500 11.500 0 0 1 23 0q-11.500-5-23 0z" fill="#2f8cff" />
        <path d="M-2.300-11.200h4.600v8.600h-4.600z" fill="#fff" />
        <circle cx={-11} cy={1.500} r={2.700} fill="#ffd23f" /><circle cx={11} cy={1.500} r={2.700} fill="#ffd23f" />
        <ellipse cx={-3.600} cy={2.400} rx={2.200} ry={2.700} fill="#fff" /><ellipse cx={3.600} cy={2.400} rx={2.200} ry={2.700} fill="#fff" />
        <circle cx={-3} cy={2.800} r={1.300} fill="#1b1e33" /><circle cx={4.200} cy={2.800} r={1.300} fill="#1b1e33" />
        <path d="M-2.500 7q2.500 2 5 0" fill="none" stroke="#a5432f" strokeWidth={1} strokeLinecap="round" />
        <g transform="translate(9 12) rotate(-24)">
          <rect x={-3} y={-3} width={15} height={6.500} rx={2.500} fill="#f4f7ff" /><rect x={10} y={-2} width={6} height={4.500} rx={1} fill="#39406b" />
          <circle cx={3} cy={-4.500} r={3.600} fill="#38b6ff" /><circle cx={1.900} cy={-5.600} r={1} fill="#fff" />
        </g>
      </g>
      <circle cx={54} cy={27} r={2.600} fill="#38b6ff" /><circle cx={58.500} cy={23.500} r={1.700} fill="#38b6ff" />
    </AppSymbol>
  );
}
