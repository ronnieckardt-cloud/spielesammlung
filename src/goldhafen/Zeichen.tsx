import { createContext, useContext, type ReactNode } from 'react';
import type { Epoche, Geldart, Ware } from './waren';

/** Kleine Bilder für Waren und Knöpfe. Jede Ware hat ihre eigene Form, nicht nur ihre Farbe. */
const W: Record<Ware, ReactNode> = {
  holz: <><path d="M3 14l11-7 4 3-11 8z" fill="#a87242" /><path d="M3 14l4 4v-3.500z" fill="#7d5230" /><ellipse cx="5" cy="16" rx="2.600" ry="2.900" fill="#e0b77f" /><ellipse cx="5" cy="16" rx="1.200" ry="1.400" fill="#a87242" /><path d="M8 19l11-7 2 2.500L11 21z" fill="#8d5e36" /></>,
  werkzeug: <><path d="M5 20L15 9" stroke="#a87242" strokeWidth="3" strokeLinecap="round" /><path d="M11 6l3-3 7 7-3 3z" fill="#8fa0ab" /><path d="M11 6l3-3 2 2-3 3z" fill="#c4d0d8" /></>,
  ziegel: <><path d="M3 14h8v5H3zM13 14h8v5h-8zM8 7h8v5H8z" fill="#c05a3c" /><path d="M3 14h8v1.600H3zM13 14h8v1.600h-8zM8 7h8v1.600H8z" fill="#e08a68" /></>,
  fisch: <><path d="M3 12q7-8 14 0q-7 8-14 0z" fill="#6fa9c9" /><path d="M16 12l5-4v8z" fill="#4d86a8" /><circle cx="7" cy="11" r="1.100" fill="#12303f" /><path d="M10 9q2 3 0 6" stroke="#4d86a8" strokeWidth="1.200" fill="none" /></>,
  wolle: <><circle cx="8" cy="13" r="4.500" fill="#f5f0e2" /><circle cx="15" cy="13" r="4.800" fill="#e8e0cc" /><circle cx="12" cy="9" r="4.500" fill="#fffaf0" /><path d="M9 9q3 3 6 0M7 14q3 2 5 0M13 14q2 2 5 0" stroke="#c9bd9f" strokeWidth="1" fill="none" /></>,
  tuch: <><path d="M4 7l13-3 3 3v11L7 21l-3-3z" fill="#3f7fa5" /><path d="M4 7l3 3 13-3M7 10v11" stroke="#a9d3ea" strokeWidth="1.300" fill="none" /></>,
  korn: <><path d="M12 21V8" stroke="#b98a2c" strokeWidth="1.800" />{[4, 8, 12].map((y) => <g key={y}><ellipse cx="9" cy={y + 2} rx="1.800" ry="3" transform={`rotate(-28 9 ${y + 2})`} fill="#f0c247" /><ellipse cx="15" cy={y + 2} rx="1.800" ry="3" transform={`rotate(28 15 ${y + 2})`} fill="#dba932" /></g>)}</>,
  brot: <><path d="M3 14q0-7 9-7t9 7q0 3-2 3H5q-2 0-2-3z" fill="#c98540" /><path d="M8 9l2 4M12 8l2 4M16 9l1.500 3" stroke="#f3cf94" strokeWidth="1.600" strokeLinecap="round" /></>,
  lehm: <><path d="M3 18q1-8 6-8 2-4 6-3 6 2 6 11z" fill="#a9623c" /><path d="M7 14q2-3 4-2" stroke="#d49a74" strokeWidth="1.600" fill="none" strokeLinecap="round" /></>,
  erz: <><path d="M4 17l3-8 6-3 6 4 1 7-6 3H8z" fill="#77706a" /><path d="M8 12l3 1-1 3zM14 9l3 2-3 1zM13 15l3 0-2 2z" fill="#d9804f" /></>,
  gewuerz: <><path d="M6 9h12l1 9q0 3-3 3H8q-3 0-3-3z" fill="#caa06a" /><path d="M6 9q6 4 12 0q-1-4-6-4t-6 4z" fill="#d2481f" /><circle cx="10" cy="7.500" r="1" fill="#f2a53a" /><circle cx="13.500" cy="8" r="1" fill="#f2a53a" /></>,
  sand: <><path d="M2 19q5-11 9-11 5 0 11 11z" fill="#e6cf8f" /><path d="M7 14q2-4 5-4 2 0 4 3" stroke="#fff3cf" strokeWidth="1.500" fill="none" strokeLinecap="round" /><circle cx="9" cy="17" r=".8" fill="#b9994f" /><circle cx="14" cy="16" r=".8" fill="#b9994f" /></>,
  glas: <><path d="M9 3h6v4l3 4v8q0 2-2 2H8q-2 0-2-2v-8l3-4z" fill="#8fdcd6" /><path d="M9 3h6v2H9z" fill="#4fa7a5" /><path d="M9 12v6" stroke="#eafffd" strokeWidth="1.800" strokeLinecap="round" /></>,
  kohle: <><path d="M3 16l4-8 6-3 6 4 2 7-5 4H7z" fill="#2b2927" /><path d="M7 8l5 3 7-2M12 11l-1 8" stroke="#6b6763" strokeWidth="1.300" fill="none" /></>,
  stahl: <><path d="M3 7l12-3 6 2-12 3z" fill="#c4d0d8" /><path d="M3 7l6 2v2l-2 .5v4l2 .5v2.500l-6-2v-2l2-.300v-4l-2-.700z" fill="#7d8f9b" /><path d="M9 9l12-3v2l-3 1v4l3-.500v2.500L9 18.500z" fill="#9fb0bb" /></>,
  kupfer: <><path d="M2 15l4-5h9l-3 5z" fill="#f0a878" /><path d="M2 15h10v4H2z" fill="#c9703c" /><path d="M12 15l3-5v4l-3 5z" fill="#9c4f26" /><path d="M10 10l3-4h8l-3 4z" fill="#f0a878" /><path d="M15.500 10H18l3-4v4l-3 4h-2.500z" fill="#b8602f" /></>,
  technik: <><rect x="6" y="6" width="12" height="12" rx="1.500" fill="#2f5f8a" /><rect x="9" y="9" width="6" height="6" rx="1" fill="#8ff0ea" /><path d="M9 6V3M15 6V3M9 21v-3M15 21v-3M6 9H3M6 15H3M21 9h-3M21 15h-3" stroke="#8d979c" strokeWidth="1.800" strokeLinecap="round" /></>,
  kristall: <><path d="M12 2l4 6-4 14-4-14z" fill="#b48af0" /><path d="M12 2l4 6h-8z" fill="#dcc6ff" /><path d="M5 9l3 4-1 7-4-6zM19 9l-3 4 1 7 4-6z" fill="#8a5fd0" /></>,
  energie: <><circle cx="12" cy="12" r="9" fill="#ffe08a" opacity=".55" /><path d="M12 3l2.200 6.200L21 12l-6.800 2.600L12 21l-2.200-6.400L3 12l6.800-2.800z" fill="#ffb52e" /><circle cx="12" cy="12" r="2.600" fill="#fff8dc" /></>,
  stein: <><path d="M3 13l5-3 6 2v6l-6 2-5-2z" fill="#a89f90" /><path d="M3 13l5-3 6 2-5 2.500z" fill="#d3cbbb" /><path d="M12 8l5-3 5 2v6l-5 3-3-1v-3l-2-1z" fill="#928978" /><path d="M12 8l5-3 5 2-5 2.500z" fill="#c6bdab" /></>,
  kakao: <><path d="M6 19q-4-6 2-12 5-5 10-4 1 6-4 11-4 5-8 5z" fill="#c9702f" /><path d="M7 18q-1-6 4-10 3-3 6-4M8.500 18q1-5 5-8.500 3-2.500 4-5" stroke="#8a4420" strokeWidth="1.300" fill="none" /><ellipse cx="17" cy="18.500" rx="2.600" ry="1.800" fill="#6b3a20" /><ellipse cx="12.500" cy="20.500" rx="2.400" ry="1.600" fill="#7d4627" /></>,
  schoko: <><path d="M4 7l12-4 4 11-12 5z" fill="#6b3a20" /><path d="M8 5.700l4 11.700M12 4.300l4 11.300M5.500 11l12-4.200M7 15l12-4.500" stroke="#9c6038" strokeWidth="1.200" /><path d="M3 12l3 9 13-4.500-1.500-4z" fill="#d9423c" /><path d="M3.500 13.500l14.300-4.800" stroke="#ffd35c" strokeWidth="1.500" /></>,
  oel: <><path d="M12 2q7 8.500 7 13a7 7 0 01-14 0q0-4.500 7-13z" fill="#2b2630" /><path d="M8.500 14q0 4 3.500 4.500" stroke="#8d7fb0" strokeWidth="1.800" fill="none" strokeLinecap="round" /></>,
  fell: <><path d="M7 3q2 2 5 2t5-2l3 3-2 4 1 6 2 3-4 2-2-2h-6l-2 2-4-2 2-3 1-6-2-4z" fill="#a8713f" /><path d="M9 8q3 2 6 0M8.500 12q3.500 2.500 7 0M9 16q3 1.500 6 0" stroke="#6f4522" strokeWidth="1.500" fill="none" strokeLinecap="round" /></>,
  bernstein: <><path d="M4 13q0-7 6-8t9 4q2 5-2 8t-8 2-5-6z" fill="#e8952a" /><path d="M7 12q1-4 5-4.500" stroke="#ffe0a0" strokeWidth="1.800" fill="none" strokeLinecap="round" /><path d="M12 12.500l3 1.500M13.500 11l-.4 5M15 11.500l-2.500 4" stroke="#7a3f0c" strokeWidth="1" strokeLinecap="round" /></>,
  krug: <><path d="M9 3h6v2.500l-1 1.500q5 3 4 8-1 4-4 6h-4q-3-2-4-6-1-5 4-8L9 5.500z" fill="#c8683c" /><path d="M6.600 12.500q5.400 2 10.800 0v3q-5.400 2-10.800 0z" fill="#3a2320" /><path d="M9.500 7Q5 6.500 6.500 11M14.500 7Q19 6.500 17.500 11" stroke="#9c4a28" strokeWidth="1.700" fill="none" /></>,
  oliven: <><path d="M3 20Q12 16 20 4" stroke="#7a6a3a" strokeWidth="1.600" fill="none" /><path d="M17 8q5 0 5 4-4 1-6-1zM13 5q0-4 4-4 1 4-1 6zM8 12q-4-2-3-6 4 1 5 4z" fill="#8fa35a" /><ellipse cx="11" cy="16" rx="3.200" ry="4" fill="#4f6b2a" /><ellipse cx="16" cy="14.500" rx="2.900" ry="3.700" fill="#6d8a36" /><path d="M10 14q-.500 1.500 0 3M15 12.800q-.500 1.300 0 2.500" stroke="#d3e0a0" strokeWidth="1" strokeLinecap="round" /></>,
  plastik: <><path d="M4 9h7v7H4z" fill="#e2453c" /><path d="M13 9h7v7h-7z" fill="#f2c83c" /><path d="M8.500 2h7v6h-7z" fill="#2f8fc0" /><path d="M5 7.500h2V9H5zM8.500 7.500h1.500V9H8.500zM14.200 7.500h2V9h-2zM17.500 7.500h1.700V9h-1.700z" fill="#fff" opacity=".7" /><path d="M4 16h16v4H4z" fill="#4fae6a" /></>,
};
export const WarenBild = ({ ware, gross = 22 }: { ware: Ware; gross?: number }) => <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0">{W[ware]}</svg>;

const K = {
  hand: <><path d="M7 12V6q0-1.500 1.300-1.500T9.600 6v4V3.700Q9.600 2.200 11 2.200t1.400 1.500V10 4.500Q12.400 3 13.800 3t1.400 1.500V11 7q0-1.400 1.300-1.400T17.800 7v7.500q0 7-6 7-3.600 0-5.300-3l-3-5q-.8-1.400.4-2t2.100.6z" fill="#f3c79c" stroke="#7a4a2a" strokeWidth="1.200" strokeLinejoin="round" /></>,
  silber: <><circle cx="12" cy="12" r="9.300" fill="#8f9aa3" /><circle cx="12" cy="12" r="7.400" fill="#e3e9ee" /><path d="M9 15.500q-1-7 4-7 3 0 2.500 2.500l1 1.300-1 .4q0 2.500-2 2.500l-.4 1.600H9.500z" fill="#8f9aa3" /><path d="M8.300 10.500l3-3M7.600 12.800l1.600-1.400" stroke="#6d7780" strokeWidth="1.200" strokeLinecap="round" /></>,
  schein: <><rect x="2" y="6" width="20" height="12.500" rx="1.500" fill="#5f9a6c" /><rect x="3.700" y="7.700" width="16.600" height="9.100" rx="1" fill="#d9ead0" /><circle cx="12" cy="12.200" r="3.300" fill="#5f9a6c" /><path d="M12 9.800v4.800M10.500 14h3" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" /><path d="M5.500 9.700h2M16.500 14.800h2" stroke="#5f9a6c" strokeWidth="1.500" strokeLinecap="round" /></>,
  coin: <><path d="M12 2l8.700 5v10L12 22l-8.700-5V7z" fill="#2f7fd0" /><path d="M12 4.400l6.600 3.800v7.600L12 19.600l-6.600-3.800V8.200z" fill="#8fd0ff" /><path d="M12 7v9.500M9.200 9.500h5.600M8 13.500q.500 3.300 4 3.300t4-3.300" stroke="#16406e" strokeWidth="1.800" fill="none" strokeLinecap="round" /><circle cx="12" cy="7.400" r="1.300" fill="#16406e" /></>,
  sterncoin: <><circle cx="12" cy="12" r="9.500" fill="#5a4fb0" /><circle cx="12" cy="12" r="7.500" fill="#8ff0ea" /><path d="M12 5.500l1.800 4.300 4.700.4-3.600 3 1.100 4.600-4-2.500-4 2.500 1.100-4.600-3.600-3 4.700-.4z" fill="#5a4fb0" /></>,
  gold: <><circle cx="12" cy="12" r="9" fill="#e0a52e" /><circle cx="12" cy="12" r="6.500" fill="#ffd86b" /><path d="M12 8l1.200 2.600 2.800.3-2.100 1.900.6 2.800-2.500-1.400-2.500 1.400.6-2.800L8 10.900l2.800-.3z" fill="#c98a1c" /></>,
  leute: <g fill="currentColor"><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20q0-7 6.500-7t6.500 7z" /><circle cx="17" cy="9" r="2.700" /><path d="M16.500 13.200q5 0 5 6.800h-4.500q0-4-2.500-6z" /></g>,
  hammer: <><path d="M5 20L15 9" stroke="currentColor" strokeWidth="3.200" strokeLinecap="round" /><path d="M10 6l3.500-3.500L21 10l-3.500 3.500z" fill="currentColor" /></>,
  lager: <path d="M3 9l9-6 9 6v11h-4v-8H7v8H3zM9 14h6v2.500H9zM9 17.500h6V20H9z" fill="currentColor" />,
  schiff: <path d="M3 15h18l-3 6H6zM11 3v11H4q1-7 7-11zM13 5q6 3 6 9h-6z" fill="currentColor" />,
  handel: <><path d="M4 8h13l-3-4M20 16H7l3 4" stroke="currentColor" strokeWidth="2.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  liste: <path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8 8h8M8 12h8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />,
  zahnrad: <path d="M12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM10.500 2h3l.6 2.700 2 .9 2.400-1.500 2.100 2.100-1.500 2.400.9 2 2.700.6v3l-2.700.6-.9 2 1.500 2.400-2.100 2.100-2.400-1.500-2 .9-.6 2.300h-3l-.6-2.700-2-.9-2.400 1.500-2.100-2.100 1.500-2.400-.9-2L1.300 13.200v-2.400l2.700-.6.9-2-1.500-2.400 2.100-2.100 2.400 1.500 2-.9z" fill="currentColor" fillRule="evenodd" />,
  weg: <path d="M8 3h3v4h2V3h3l5 18h-7v-5h-4v5H3zM10.700 9.500l-.3 4h3.200l-.3-4z" fill="currentColor" fillRule="evenodd" />,
  abriss: <path d="M5 7h14l-1 14H6zM9 3h6l1 2h4v1.500H4V5h4zM9 10v8M12 10v8M15 10v8" stroke="#0000" fill="currentColor" />,
  haken: <path d="M4 13l5 5L20 6" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  kreuz: <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3.600" fill="none" strokeLinecap="round" />,
  schloss: <path d="M7 10V7a5 5 0 0110 0v3h2v11H5V10zM9.500 10h5V7a2.500 2.500 0 00-5 0z" fill="currentColor" fillRule="evenodd" />,
  zeit: <><circle cx="12" cy="12" r="8.500" stroke="currentColor" strokeWidth="2.600" fill="none" /><path d="M12 7v5.500l3.500 2" stroke="currentColor" strokeWidth="2.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  strom: <path d="M13.500 1.500L4 14h6.500L9 22.500 20 9.500h-7z" fill="currentColor" />,
  neu: <><path d="M12 2l7 7h-4v4H9V9H5z" fill="currentColor" /><path d="M6 16h12M6 20h12" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" /></>,
  ziehen: <path d="M12 1l4 4.500h-2.500v5h5V8L23 12l-4.500 4v-2.500h-5v5H16L12 23l-4-4.500h2.500v-5h-5V16L1 12l4.500-4v2.500h5v-5H8z" fill="currentColor" />,
  buch: <><path d="M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2z" fill="#fff6e0" stroke="#8a5a34" strokeWidth="1.500" strokeLinejoin="round" /><path d="M12 6v14M6 8.500q2 0 3.500 1M6 12q2 0 3.500 1M18 8.500q-2 0-3.500 1M18 12q-2 0-3.500 1" stroke="#8a5a34" strokeWidth="1.300" strokeLinecap="round" fill="none" /></>,
  feuer: <><path d="M12 2q1 5 4 7.500t3 6.500a7 7 0 01-14 0q0-4 3-6 0 3 2 3.500 2-3 2-11.500z" fill="#ff8a3c" /><path d="M12 12q3 3 3 5.500a3 3 0 01-6 0Q9 15 12 12z" fill="#ffe07a" /></>,
  tropfen: <><path d="M12 2.500q7 8 7 12.500a7 7 0 01-14 0q0-4.500 7-12.500z" fill="#6fd0f2" /><path d="M8.500 14.500a3.500 3.500 0 003 3.500" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" /></>,
  achtung: <><path d="M12 2.500L22.500 21h-21z" fill="#ffd35c" stroke="#3b2a1a" strokeWidth="1.500" strokeLinejoin="round" /><path d="M12 9v5.500M12 17.300v.6" stroke="#3b2a1a" strokeWidth="2.200" strokeLinecap="round" /></>,
  herz: <path d="M12 21q-10-7-10-13a5 5 0 0110-2 5 5 0 0110 2q0 6-10 13z" fill="currentColor" />,
  hoch: <path d="M12 3l8 9h-5v9H9v-9H4z" fill="currentColor" />,
};
export type Knopfbild = keyof typeof K;
/** Womit in dieser Zeit bezahlt wird. Wer `gold` malen lässt, bekommt die Münze, den Schein oder den Coin der Zeit. */
export const Zeitgeld = createContext<Geldart>('gold');
export function Bild({ art, gross = 24 }: { art: Knopfbild; gross?: number }) { const geld = useContext(Zeitgeld); return <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0">{K[art === 'gold' ? geld : art]}</svg>; }

/** Jule begleitet durch alle Zeitalter, jedes Mal eine andere Jule mit einem anderen Hut. */
const HUT: Record<Epoche, { grund: string; kleid: string; kragen: ReactNode; hut: ReactNode }> = {
  [-2]: { grund: '#e2b27a', kleid: '#9a6638', kragen: <><path d="M15 54l6-7 5 5 6-4 6 4 5-5 6 7-4 3-5-2-4 4-4-3-4 3-4-4-5 2z" fill="#c99a64" /><path d="M22 47q10 10 20 0" stroke="#e8952a" strokeWidth="3" strokeDasharray="3 2.500" fill="none" strokeLinecap="round" /></>, hut: <><path d="M17 22q15-7 30 0" stroke="#7a4a26" strokeWidth="3" fill="none" />{([[18, 21, '#f2c83c'], [24, 18.5, '#f6f0e4'], [30, 17, '#d8536a'], [36, 17.5, '#f2c83c'], [42, 19, '#f6f0e4'], [47, 21.5, '#d8536a']] as const).map(([x, y, f]) => <g key={x}><circle cx={x} cy={y} r="3" fill={f} /><circle cx={x} cy={y} r="1.100" fill="#8a5a34" /></g>)}</> },
  [-1]: { grund: '#bfe0ea', kleid: '#f6f1e4', kragen: <><path d="M22 47l10 9 10-9 3 4-12 14h-2L19 51z" fill="#fffaf0" /><path d="M42 47l-24 19" stroke="#b03a3a" strokeWidth="4" /><circle cx="42" cy="49" r="3" fill="#e2ad3b" /></>, hut: <><path d="M16 23q16-9 32 0" stroke="#6d8a36" strokeWidth="2.500" fill="none" />{[[18, 20, -50], [23, 17, -30], [28.500, 15.500, -12], [35.500, 15.500, 12], [41, 17, 30], [46, 20, 50]].map(([x, y, d]) => <ellipse key={x} cx={x} cy={y} rx="2" ry="4.500" transform={`rotate(${d} ${x} ${y})`} fill="#8fae4a" />)}<circle cx="32" cy="17" r="2" fill="#e2ad3b" /></> },
  0: { grund: '#8fc6d6', kleid: '#24405e', kragen: <path d="M24 48l8 12 8-12" stroke="#e2ad3b" strokeWidth="2" fill="none" />, hut: <><path d="M13 22q19 6 38 0-1-6-6-8 0-8-13-8t-13 8q-5 2-6 8z" fill="#24405e" /><path d="M13 22q19 6 38 0l-.500-3q-18.500 5-37 0z" fill="#e2ad3b" /><circle cx="32" cy="14" r="3" fill="#e2ad3b" /></> },
  1: { grund: '#cfd9a8', kleid: '#a83a34', kragen: <><path d="M25 48h14l-3 6h-8z" fill="#fff" /><path d="M32 50v14" stroke="#e2ad3b" strokeWidth="2" strokeDasharray="1.500 3" /></>, hut: <><path d="M9 20l10-10 13-4 13 4 10 10q-12-3-23-3T9 20z" fill="#2f2a2c" /><path d="M9 20l10-10 13-4 13 4 10 10" stroke="#e2ad3b" strokeWidth="1.800" fill="none" /><path d="M43 12q8-10 12-8-1 8-9 11z" fill="#f6efdc" /></> },
  2: { grund: '#d8b98e', kleid: '#4a5a4a', kragen: <path d="M26 47l6 8 6-8v10l-6-2-6 2z" fill="#c9402e" />, hut: <><path d="M14 20q0-13 18-13t18 13q-18-5-36 0z" fill="#6b4a30" /><path d="M14 20q18-5 36 0l1 3q-19-5-38 0z" fill="#4a3222" /><circle cx="25" cy="14.500" r="5" fill="#7fc0d4" stroke="#e2ad3b" strokeWidth="2.200" /><circle cx="39" cy="14.500" r="5" fill="#7fc0d4" stroke="#e2ad3b" strokeWidth="2.200" /><path d="M30 14.500h4" stroke="#e2ad3b" strokeWidth="2" /></> },
  3: { grund: '#9fd0ee', kleid: '#22344a', kragen: <><path d="M25 47l7 7 7-7 2 5-9 6-9-6z" fill="#fff" /><path d="M10 56h9M10 59h9M45 56h9M45 59h9" stroke="#e2ad3b" strokeWidth="1.600" /></>, hut: <><path d="M13 18q2-11 19-11t19 11l-5 3H18z" fill="#22344a" /><path d="M17 20h30l3 4q-18 3-36 0z" fill="#0f1a26" /><path d="M25 13l7 3 7-3-7-3z" fill="#e2ad3b" /></> },
  4: { grund: '#1f2f5a', kleid: '#f2f5f6', kragen: <><rect x="22" y="46" width="20" height="6" rx="3" fill="#5fe6e0" /><circle cx="32" cy="59" r="2.500" fill="#ffd27a" /></>, hut: <><circle cx="10" cy="10" r="1.300" fill="#fff" /><circle cx="54" cy="14" r="1.500" fill="#fff" /><circle cx="50" cy="40" r="1" fill="#fff" /><ellipse cx="32" cy="30" rx="23" ry="23.500" fill="#bff2f4" opacity=".28" /><ellipse cx="32" cy="30" rx="23" ry="23.500" fill="none" stroke="#f2f5f6" strokeWidth="3.500" /><path d="M16 20q5-9 13-10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" /></> },
};
export const Jule = ({ gross = 52, e = 0 }: { gross?: number; e?: Epoche }) => (
  <svg viewBox="0 0 64 64" width={gross} height={gross} aria-hidden="true" className="shrink-0">
    <defs><clipPath id="jule"><circle cx="32" cy="32" r="31" /></clipPath></defs>
    <g clipPath="url(#jule)">
      <rect width="64" height="64" fill={HUT[e].grund} />{e < 4 && <path d="M0 44q8-4 16 0t16 0 16 0 16 0v20H0z" fill="#3f8aa0" />}
      <path d="M15 24q-5 18 1 26h32q6-8 1-26z" fill="#b5522c" />
      <path d="M8 66q2-18 24-18t24 18z" fill={HUT[e].kleid} />{e < 4 && <path d="M26 47h12l-6 11z" fill="#f6efdc" />}{HUT[e].kragen}
      <rect x="27" y="40" width="10" height="8" fill="#d99b74" /><ellipse cx="32" cy="32" rx="12.500" ry="14" fill="#eeb58f" />
      <path d="M19 30q1-9 13-9t13 9q-3-5-13-5t-13 5z" fill="#b5522c" />{e === 4 && <path d="M18 27q1-13 14-13t14 13q-6-7-14-7t-14 7z" fill="#b5522c" />}
      <circle cx="27" cy="32" r="1.900" fill="#2a2320" /><circle cx="37" cy="32" r="1.900" fill="#2a2320" /><path d="M24.500 28.500q2.500-1.500 5 0M34.500 28.500q2.500-1.500 5 0" stroke="#8d3c1d" strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <path d="M27 38.500q5 4.500 10 0z" fill="#fff" stroke="#a8543c" strokeWidth="1.200" strokeLinejoin="round" /><circle cx="24" cy="37" r="2" fill="#e08a72" opacity=".6" /><circle cx="40" cy="37" r="2" fill="#e08a72" opacity=".6" />
      {HUT[e].hut}
    </g>
  </svg>
);

/** Fünf Gesichter, von grummelig bis begeistert. Der Mund sagt es, nicht nur die Farbe. */
export const Gesicht = ({ stufe, gross = 24 }: { stufe: 0 | 1 | 2 | 3 | 4; gross?: number }) => (
  <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0"><circle cx="12" cy="12" r="10" fill={['#e07a5a', '#eeb45a', '#f6d46a', '#ffd84e', '#ffd02e'][stufe]} stroke="#3b2a1a" strokeWidth="1.300" />
    {stufe === 4 ? <path d="M6 10.500q2-3 4 0M14 10.500q2-3 4 0" stroke="#3b2a1a" strokeWidth="1.700" fill="none" strokeLinecap="round" /> : <><circle cx="8.300" cy="10" r="1.500" fill="#3b2a1a" /><circle cx="15.700" cy="10" r="1.500" fill="#3b2a1a" /></>}
    {stufe === 0 && <path d="M6 7l4 1.500M18 7l-4 1.500" stroke="#3b2a1a" strokeWidth="1.500" strokeLinecap="round" />}
    {stufe >= 3 ? <path d={stufe === 4 ? 'M6 13h12q-.500 6-6 6t-6-6z' : 'M7 14h10q-1 4.500-5 4.500T7 14z'} fill="#7a2f22" stroke="#3b2a1a" strokeWidth="1.200" strokeLinejoin="round" /> : <path d={['M7.500 17.500q4.500-4 9 0', 'M8 16h8', 'M7.500 14.800q4.500 3 9 0'][stufe]} stroke="#3b2a1a" strokeWidth="1.700" fill="none" strokeLinecap="round" />}
  </svg>
);
