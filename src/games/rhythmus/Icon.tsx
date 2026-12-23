import { AppSymbol } from '../../core/AppSymbol';

/** App-Symbol: Notenstraße mit vier Tasten, dahinter Scheinwerfer und eine große Note. */
export function RhythmusIcon({ className }: { className?: string }) {
  return (
    <AppSymbol id="rhythmus" verlauf={['#ff6b5e', '#a21caf', '#2e1065']} schriftzug="BEAT PARADE" className={className}>
      <path d="M12,0 L-6,40 H14 Z M52,0 L50,40 H70 Z" fill="#fff" opacity={0.2} />
      <path d="M25,3 H39 L58,45 H6 Z" fill="#160a35" stroke="#ffd766" strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M28.500,3 L19,45 M32,3 V45 M35.500,3 L45,45" stroke="#fff" strokeOpacity={0.35} strokeWidth={0.7} />
      {([[13.5, 38.5, 5.6, '#ff5d7a'], [26, 24, 4.2, '#ffc93c'], [38.6, 32, 4.9, '#4ade80'], [36.8, 12, 2.6, '#5cc8ff']] as const).map(([x, y, r, f]) => (
        <g key={f}>
          <ellipse cx={x} cy={y + r * 0.3} rx={r} ry={r * 0.66} fill="#000" opacity={0.5} />
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.66} fill={f} stroke="#fff" strokeWidth={r * 0.2} />
        </g>
      ))}
      <path d="M45,24 V6 l12,-3 V20" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinejoin="round" />
      <g fill="#fff"><ellipse cx={42} cy={24.5} rx={4.2} ry={3.2} /><ellipse cx={54} cy={20.8} rx={4.2} ry={3.2} /></g>
    </AppSymbol>
  );
}
