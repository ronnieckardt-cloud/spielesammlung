import { AppSymbol } from '../../core/AppSymbol';

/** App-Symbol: ein kleines Zahlenbrett, über dessen Rand der Panda schaut. */
export function ZahlenIcon({ className }: { className?: string }) {
  const felder = ['3', '1', '', '4', '', '2', '4', '1'];
  return (
    <AppSymbol id="zahlenraetsel" verlauf={['#ffc2d6', '#6fc27c', '#12694a']} schriftzug="PANDA SUDOKU" className={className}>
      <g stroke="#2e8b4e" strokeWidth={3.4} strokeLinecap="round"><path d="M6,2 V44 M58,2 V44" /></g>
      <path d="M4.300,14 h3.400 M4.300,28 h3.400 M56.300,10 h3.400 M56.300,25 h3.400" stroke="#cdeeb0" strokeWidth={1.2} />
      <g fill="#22252e"><circle cx={20} cy={7} r={5.5} /><circle cx={44} cy={7} r={5.5} /></g>
      <ellipse cx={32} cy={17} rx={16.5} ry={14} fill="#fff" />
      <g fill="#22252e">
        <ellipse cx={25} cy={15.5} rx={4.4} ry={5.2} transform="rotate(24 25 15.500)" />
        <ellipse cx={39} cy={15.5} rx={4.4} ry={5.2} transform="rotate(-24 39 15.500)" />
        <ellipse cx={32} cy={20.4} rx={2.2} ry={1.5} />
      </g>
      <circle cx={26} cy={15} r={1.8} fill="#fff" /><circle cx={38} cy={15} r={1.8} fill="#fff" />
      <rect x={11} y={23.5} width={42} height={22} rx={3} fill="#7a4522" />
      {felder.map((v, i) => {
        const [x, y] = [12.8 + (i % 4) * 9.6, 25.2 + Math.floor(i / 4) * 9.6];
        return (
          <g key={i}>
            <rect x={x} y={y} width={9} height={9} rx={1.2} fill={v ? ((i % 4 < 2) ? '#fff8e6' : '#dcedc4') : '#ffb52e'} />
            <text x={x + 4.5} y={y + 7.1} textAnchor="middle" fontSize={7.6} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#22301f">{v || '?'}</text>
          </g>
        );
      })}
    </AppSymbol>
  );
}
