import { AppSymbol } from '../../core/AppSymbol';
import { ErdDecke, ErdWand, Kristall } from './Zeichnung';
import { ortFuer } from './orte';

/** App-Symbol: ein großer Kristall in aufgebrochener Erde, daneben eine Zahl. */
export function SchatzIcon({ className }: { className?: string }) {
  const ort = ortFuer(1);
  const ecken = [[0, 0, 1], [48, 0, 2], [0, 30, 3], [48, 30, 4]] as const;
  return (
    <AppSymbol id="schatzsuche" verlauf={['#3b1f75', '#4c1d95', '#0e2a52']} schriftzug="GEM DIG" className={className}>
      <circle cx={32} cy={23} r={24} fill="#c58bff" opacity={0.35} />
      {ecken.map(([x, y, i]) => (
        <g key={i} transform={`translate(${x} ${y - 4}) scale(.42)`}>
          <ErdWand offen={() => true} ort={ort} />
          <ErdDecke i={i} offen={() => true} ort={ort} hell={false} />
        </g>
      ))}
      <text x={8} y={25} textAnchor="middle" fontSize={11} fontWeight={900} fill="#7dd3fc" fontFamily="system-ui, sans-serif">1</text>
      <text x={56} y={25} textAnchor="middle" fontSize={11} fontWeight={900} fill="#86efac" fontFamily="system-ui, sans-serif">2</text>
      <g transform="translate(12.500 1) scale(.98)"><Kristall art={2} /></g>
    </AppSymbol>
  );
}
