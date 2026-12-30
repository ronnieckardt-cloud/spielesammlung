import type { ReactNode } from 'react';
import type { Ware } from './waren';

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
};
export const WarenBild = ({ ware, gross = 22 }: { ware: Ware; gross?: number }) => <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0">{W[ware]}</svg>;

const K = {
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
  hoch: <path d="M12 3l8 9h-5v9H9v-9H4z" fill="currentColor" />,
};
export type Knopfbild = keyof typeof K;
export const Bild = ({ art, gross = 24 }: { art: Knopfbild; gross?: number }) => <svg viewBox="0 0 24 24" width={gross} height={gross} aria-hidden="true" className="shrink-0">{K[art]}</svg>;

/** Kapitänin Jule sagt die Aufgaben an. */
export const Jule = ({ gross = 52 }: { gross?: number }) => (
  <svg viewBox="0 0 64 64" width={gross} height={gross} aria-hidden="true" className="shrink-0">
    <defs><clipPath id="jule"><circle cx="32" cy="32" r="31" /></clipPath></defs>
    <g clipPath="url(#jule)">
      <rect width="64" height="64" fill="#8fc6d6" /><path d="M0 44q8-4 16 0t16 0 16 0 16 0v20H0z" fill="#3f8aa0" />
      <path d="M15 24q-5 18 1 26h32q6-8 1-26z" fill="#b5522c" />
      <path d="M8 66q2-18 24-18t24 18z" fill="#24405e" /><path d="M26 47h12l-6 11z" fill="#f6efdc" /><path d="M24 48l8 12 8-12" stroke="#e2ad3b" strokeWidth="2" fill="none" />
      <rect x="27" y="40" width="10" height="10" fill="#d99b74" /><ellipse cx="32" cy="32" rx="12.500" ry="14" fill="#eeb58f" />
      <path d="M19 30q1-9 13-9t13 9q-3-5-13-5t-13 5z" fill="#b5522c" />
      <path d="M13 22q19 6 38 0-1-6-6-8 0-8-13-8t-13 8q-5 2-6 8z" fill="#24405e" /><path d="M13 22q19 6 38 0l-.500-3q-18.500 5-37 0z" fill="#e2ad3b" /><circle cx="32" cy="14" r="3" fill="#e2ad3b" />
      <circle cx="27" cy="32" r="1.900" fill="#2a2320" /><circle cx="37" cy="32" r="1.900" fill="#2a2320" /><path d="M24.500 28.500q2.500-1.500 5 0M34.500 28.500q2.500-1.500 5 0" stroke="#8d3c1d" strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <path d="M27 38.500q5 4.500 10 0z" fill="#fff" stroke="#a8543c" strokeWidth="1.200" strokeLinejoin="round" /><circle cx="24" cy="37" r="2" fill="#e08a72" opacity=".6" /><circle cx="40" cy="37" r="2" fill="#e08a72" opacity=".6" />
    </g>
  </svg>
);
