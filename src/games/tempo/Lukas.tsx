import type { Stufe } from './logik';

const FELDER: readonly { von: number; bis: number; farbe: string; hell: string }[] = [
  { von: 0, bis: 2.5 / 8, farbe: '#ef4444', hell: '#fca5a5' },
  { von: 2.5 / 8, bis: 4.5 / 8, farbe: '#22c55e', hell: '#86efac' },
  { von: 4.5 / 8, bis: 6.5 / 8, farbe: '#38bdf8', hell: '#bae6fd' },
  { von: 6.5 / 8, bis: 1, farbe: '#e879f9', hell: '#fde68a' },
];
const [UNTEN, OBEN] = [372, 72];
const y = (anteil: number) => UNTEN - anteil * (UNTEN - OBEN);

/**
 * Der Hau-den-Lukas: Die Scheibe steht so hoch, wie man gerade schnell ist. Die Felder am Mast sind die Farbstufen,
 * der Strich mit dem Pokal ist das eigene Rekord-Tempo.
 */
export function Lukas({ hoehe, spitze, rekord, glocke, ruhig }: { hoehe: number; spitze: number; rekord: number; glocke: number; ruhig: boolean }) {
  return (
    <svg viewBox="0 0 120 400" className="h-full min-h-0 w-auto" aria-hidden="true">
      <path d="M14,400 L26,368 H94 L106,400 Z" fill="#7a3b12" stroke="#3b1905" strokeWidth="3" strokeLinejoin="round" />
      <rect x="32" y="56" width="56" height="322" rx="10" fill="#fff4d6" stroke="#3b1905" strokeWidth="4" />
      {FELDER.map((f) => (
        <g key={f.farbe}>
          <rect x="42" y={y(f.bis) + 2} width="36" height={y(f.von) - y(f.bis) - 4} rx="4" fill={f.farbe} />
          <rect x="45" y={y(f.bis) + 5} width="8" height={y(f.von) - y(f.bis) - 10} rx="4" fill={f.hell} opacity=".75" />
        </g>
      ))}
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <path key={n} d={`M70,${y(n / 8)} h8`} stroke="#3b1905" strokeWidth="2.500" />
      ))}
      <g key={glocke} className={glocke > 0 && !ruhig ? 'lukas-glocke' : undefined}>
        <path d="M34,52 Q38,46 38,30 Q38,8 60,8 Q82,8 82,30 Q82,46 86,52 Z" fill="#ffcf4a" stroke="#7a4a00" strokeWidth="3.500" strokeLinejoin="round" />
        <path d="M46,40 Q45,20 57,15" stroke="#fff6cf" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="60" cy="54" r="7" fill="#b86f00" stroke="#7a4a00" strokeWidth="2.500" />
      </g>
      {spitze > 0 && <path d={`M34,${y(spitze)} h52`} stroke="#1a1030" strokeWidth="4" strokeDasharray="6 5" />}
      {rekord > 0 && (
        <g transform={`translate(0 ${y(rekord)})`}>
          <path d="M30,0 H90" stroke="#1a1030" strokeWidth="4" />
          <path d="M90,0 l9,-10 h18 v20 h-18 Z" fill="#1a1030" />
          <text x="108" y="5" textAnchor="middle" fontSize="13">🏆</text>
        </g>
      )}
      <g style={{ transform: `translateY(${y(hoehe)}px)`, transition: ruhig ? undefined : 'transform 140ms ease-out' }}>
        <rect x="24" y="-13" width="72" height="26" rx="13" fill="#2b1650" stroke="#fff" strokeWidth="4" />
        <path d="M36,-5 H70" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const KNOPF: Record<Stufe, [string, string, string]> = {
  rot: ['#ff8a80', '#e11d2e', '#7f0d18'],
  gruen: ['#8ff5a8', '#16a34a', '#0b5427'],
  blau: ['#c4ecff', '#0ea5e9', '#075985'],
  regenbogen: ['#ffd1f7', '#d946ef', '#701a75'],
};

/** Der große Knopf. Nur Bild: Tippen darf man überall auf dem Feld. Die Kappe sinkt über `data-kappe` ein. */
export function Buzzer({ stufe }: { stufe: Stufe }) {
  const [hell, mitte, dunkel] = KNOPF[stufe];
  return (
    <svg viewBox="0 0 220 170" className="h-full min-h-0 w-auto max-w-full" aria-hidden="true">
      <defs>
        <radialGradient id="tempo-kappe" cx="0.36" cy="0.2" r="0.95">
          <stop offset="0" stopColor={hell} /><stop offset="0.5" stopColor={mitte} /><stop offset="1" stopColor={dunkel} />
        </radialGradient>
      </defs>
      <ellipse cx="110" cy="140" rx="106" ry="29" fill="#000" opacity=".35" />
      <path d="M8,112 V126 A102,32 0 0 0 212,126 V112 Z" fill="#8a93a8" /><ellipse cx="110" cy="112" rx="102" ry="33" fill="#e4e9f4" />
      <ellipse cx="110" cy="110" rx="86" ry="26" fill="#252a3d" />
      <g data-kappe="">
        <path d="M32,72 V106 A78,24 0 0 0 188,106 V72 Z" fill={dunkel} />
        <path d="M32,74 Q32,20 110,20 Q188,20 188,74 A78,24 0 0 1 32,74 Z" fill="url(#tempo-kappe)" />
        <path d="M58,52 Q70,33 104,31" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity=".8" />
        <text x="110" y="82" textAnchor="middle" fontSize="33" fontWeight="900" fill="#fff" stroke={dunkel} strokeWidth="6" paintOrder="stroke">TIPP!</text>
      </g>
    </svg>
  );
}
