import { AppSymbol } from '../../core/AppSymbol';

/** Ein Stockwerk von schräg oben, wie im Spiel über Eck gesehen. */
function Etage({ x, y, b, farben }: { x: number; y: number; b: number; farben: readonly [string, string, string] }) {
  const t = b / 2;
  const h = 8;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-b},0 L0,${t} L0,${t + h} L${-b},${h} Z`} fill={farben[1]} />
      <path d={`M${b},0 L0,${t} L0,${t + h} L${b},${h} Z`} fill={farben[2]} />
      <path d={`M0,${-t} L${b},0 L0,${t} L${-b},0 Z`} fill={farben[0]} />
      {[0.3, 0.68].map((p) => (
        <g key={p} fill="#fff7d6">
          <path d={`M${-b * p - 1.6},${t * (1 - p) + 1.2} l3.2,1.6 v3.4 l-3.2,-1.6 Z`} />
          <path d={`M${b * p + 1.6},${t * (1 - p) + 1.2} l-3.2,1.6 v3.4 l3.2,-1.6 Z`} opacity={0.75} />
        </g>
      ))}
    </g>
  );
}

/** App-Symbol: der Turm, auf den gerade ein Stockwerk zugleitet. */
export function TurmbauIcon({ className }: { className?: string }) {
  return (
    <AppSymbol id="turmbau" verlauf={['#3b82f6', '#fda4af', '#7c2d12']} schriftzug="TOWER STACK" className={className}>
      <ellipse cx={11} cy={31} rx={9} ry={3} fill="#fff" opacity={0.55} />
      <ellipse cx={55} cy={37} rx={9} ry={3} fill="#fff" opacity={0.45} />
      <Etage x={31} y={36} b={15} farben={['#ffd9a8', '#e8835f', '#c25f42']} />
      <Etage x={31} y={28} b={15} farben={['#ffd9a8', '#efa25a', '#cc7a38']} />
      <Etage x={31} y={20} b={15} farben={['#e8fbff', '#74c8f4', '#3f94cc']} />
      <Etage x={39} y={8} b={15} farben={['#fff3b8', '#ffc53a', '#d8951a']} />
    </AppSymbol>
  );
}
