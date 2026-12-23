import { AppSymbol } from '../../core/AppSymbol';

const ZEILEN = ['SUCHE', 'EWALT', 'KOARN', 'LRIPI'];

/** Ein Stück Gitter, in dem gerade ein Wort markiert wird. */
export function SeekIcon({ className }: { className?: string }) {
  return (
    <AppSymbol id="wordseek" verlauf={['#ffd35c', '#f08c1a', '#8a3a06']} schriftzug="WORD SEEK" className={className}>
      <rect x={7} y={4.500} width={50} height={39} rx={5} fill="#7a3305" opacity={0.45} />
      <rect x={7} y={3} width={50} height={39} rx={5} fill="#fff8e6" />
      <g strokeLinecap="round" strokeWidth={8.400} fill="none">
        <path d="M13,8.500 H51" stroke="#5cc8f5" />
        <path d="M22.500,17.500 L41.500,35.500" stroke="#ff8fb4" />
      </g>
      <g fontSize={8.500} fontWeight={900} textAnchor="middle" fill="#3b2410" fontFamily="system-ui, sans-serif">
        {ZEILEN.flatMap((z, y) => [...z].map((b, x) => <text key={`${x}-${y}`} x={13 + x * 9.500} y={11.600 + y * 9}>{b}</text>))}
      </g>
      <g transform="translate(43 25)">
        <path d="M8,8 L14,14" stroke="#5a2703" strokeWidth={4.500} strokeLinecap="round" />
        <circle r={9} fill="#fff" fillOpacity={0.25} stroke="#5a2703" strokeWidth={3} />
        <path d="M-5,-3 A6,6 0 0 1 0,-6" stroke="#fff" strokeWidth={1.800} fill="none" strokeLinecap="round" />
      </g>
    </AppSymbol>
  );
}
