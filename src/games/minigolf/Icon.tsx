import { AppSymbol } from '../../core/AppSymbol';

/** App-Symbol: Grün mit Loch und Fahne, davor der Ball mit dem roten Band aus dem Spiel. */
export function MiniGolfIcon({ className }: { className?: string }) {
  return (
    <AppSymbol id="minigolf" verlauf={['#38bdf8', '#7dd3fc', '#166534']} schriftzug="MINI GOLF" className={className}>
      {/* Bahn in der Tiefe, mit Holzbande */}
      <path d="M20,15 L46,15 L64,46 L0,46 Z" fill="#b97a45" />
      <path d="M22,17 L44,17 L58,46 L6,46 Z" fill="#3fae46" />
      <path d="M22,17 L29,17 L22,46 L6,46 Z M36,17 L44,17 L58,46 L40,46 Z" fill="#359a3c" />
      <ellipse cx={34} cy={23} rx={6} ry={2.4} fill="#0f2e14" />
      <path d="M34,23 L34,3" stroke="#f8fafc" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M34.4,3.4 C39,1.6 42,6 48,4.4 L46.6,11 C41,12.6 38.6,8.6 34.4,10.6 Z" fill="#ef4444" />
      {/* Perlen der Zielhilfe */}
      {[[27, 32, 1.2], [29, 29, 1], [30.8, 26.4, 0.8]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#fef9c3" />
      ))}
      <ellipse cx={24.4} cy={42.6} rx={6} ry={1.8} fill="#0b1020" opacity={0.35} />
      <circle cx={23} cy={37} r={6} fill="#ffffff" />
      <path d="M17.4,35.2 C21,38.4 25.4,38.6 28.8,36 L28.6,38.8 C25,41 21,40.8 17.6,38.6 Z" fill="#ff5a3c" />
      <circle cx={21} cy={33.8} r={1.4} fill="#ffffff" />
    </AppSymbol>
  );
}
