import type { ReactNode } from 'react';
import type { Kraft } from './kraefte';

/** Jede Kraft hat ein eigenes Zeichen auf eigener Farbe: Beim dritten Mal wählt man nach dem Bild, nicht nach dem Text. */
const ball = (x: number, y: number, r = 5) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" />;
const zug = { fill: 'none', stroke: '#fff', strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const BILDER: Record<Kraft, readonly [string, string, ReactNode]> = {
  kraft: ['#ff5a4a', '#c81e3a', <><circle cx={24} cy={25} r={11} fill="#fff" /><path d="M24 5v6M24 39v5M5 25h6M37 25h6M10 11l4 4M34 35l4 4M38 11l-4 4M14 35l-4 4" {...zug} /></>],
  takt: ['#ffb31f', '#e56a00', <><path d="M27 4 11 27h11l-3 17 17-24H25z" fill="#fff" /></>],
  doppel: ['#3d9bff', '#1b56d6', <>{ball(16, 14, 6)}{ball(32, 14, 6)}<path d="M16 27v14M32 27v14" {...zug} /></>],
  faecher: ['#25c9c0', '#0b7d8f', <>{ball(24, 10)}{ball(9, 17)}{ball(39, 17)}<path d="M24 41V22M22 41 13 25M26 41l9-16" {...zug} /></>],
  rueck: ['#8a6bff', '#5130c9', <><path d="M24 4v11M18 10l6-6 6 6M24 44V33M18 38l6 6 6-6" {...zug} /><circle cx={24} cy={24} r={6} fill="#fff" /></>],
  abprall: ['#56cf4a', '#1c8a3c', <>{ball(38, 10, 6)}<path d="M5 12 16 38 27 14l6-3M4 42h40" {...zug} /></>],
  durch: ['#ff7ab0', '#cf2a72', <>{ball(40, 24, 5)}<path d="M4 24h28" {...zug} /><circle cx={19} cy={24} r={10} {...zug} strokeDasharray="8 7" /></>],
  blitz: ['#6ad3ff', '#1a78d6', <><circle cx={9} cy={12} r={5} fill="#fff" /><circle cx={39} cy={36} r={5} fill="#fff" /><path d="m13 15 10 4-4 8 16 7" {...zug} /></>],
  eis: ['#9be4ff', '#3a93d8', <><path d="M24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19M19 8l5 5 5-5M19 40l5-5 5 5" {...zug} /></>],
  sucher: ['#ffcf4a', '#d98200', <><circle cx={24} cy={24} r={12} {...zug} /><path d="M24 4v10M24 34v10M4 24h10M34 24h10" {...zug} />{ball(24, 24, 4)}</>],
  kugel: ['#ff8a5c', '#d1401f', <><ellipse cx={24} cy={24} rx={19} ry={9} {...zug} transform="rotate(-24 24 24)" />{ball(24, 24, 7)}{ball(40, 15, 5)}</>],
  glueck: ['#ffe04a', '#e59a00', <><path d="m24 4 5.800 12.600 13.700 1.600-10.200 9.300 2.800 13.600L24 34.200 11.900 41l2.800-13.600L4.500 18.200l13.700-1.600z" fill="#fff" /></>],
  schuhe: ['#38d59a', '#0c8a68', <><path d="M14 10h11v13l14 6q4 2 4 8H14z" fill="#fff" /><path d="M3 17h7M2 25h8M4 33h6" {...zug} /></>],
  schild: ['#b7a4ff', '#ff7fce', <><circle cx={24} cy={24} r={17} {...zug} /><path d="M13 20q3-7 10-8" {...zug} /></>],
  super: ['#ff6a3d', '#8b1fd1', <><path d="M24 5 41 15v18L24 43 7 33V15z" {...zug} /><path d="M26 13 17 26h6l-1 9 9-13h-6z" fill="#fff" /></>],
  herz: ['#ff6f91', '#d3154a', <><path d="M22 41C6 30 4 21 7 14c3-6 11-6 15 1 4-7 12-7 15-1 1 3 1 6 0 9" {...zug} /><path d="M36 27v13M29.500 33.500h13" {...zug} /></>],
  heilen: ['#7be08a', '#1a9d5a', <><rect x={3} y={16} width={42} height={16} rx={8} fill="#fff" transform="rotate(-35 24 24)" /><path d="M24 19v10M19 24h10" stroke="#1a9d5a" strokeWidth={3.400} strokeLinecap="round" /></>],
};

export function Kraftbild({ kraft, className }: { kraft: Kraft; className?: string }) {
  const [a, b, bild] = BILDER[kraft];
  return (
    <svg viewBox="-9 -9 66 66" className={className} aria-hidden="true" style={{ background: `linear-gradient(160deg, ${a}, ${b})`, borderRadius: '28%' }}>
      {bild}
    </svg>
  );
}
