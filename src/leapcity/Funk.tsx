import type { ReactNode } from 'react';

/** Tims Gesicht im Funkbild: Kapuze, Kopfhörer, Fernglas auf der Stirn. */
export const TimKopf = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#1d4c70" /><path d="M6 48c1-9 7-13 18-13s17 4 18 13z" fill="#2f7fb8" />
    <path d="M12 24C11 10 17 6 24 6s13 4 12 18z" fill="#8f4a20" /><path d="M14 22c0 11 4 17 10 17s10-6 10-17c-3-3-6-4-10-4s-7 1-10 4z" fill="#f0c9a8" />
    <path d="M14 23c1-6 4-8 7-9 4 3 8 3 12 3 1 2 1 4 1 6 2-9-2-15-10-15S12 14 14 23z" fill="#b5622d" />
    <circle cx="20" cy="26" r="1.700" fill="#23303a" /><circle cx="28.500" cy="26" r="1.700" fill="#23303a" /><path d="M20 32c2 2.500 6 2.500 8.500 0" fill="none" stroke="#8a3f2c" strokeWidth="1.800" strokeLinecap="round" />
    <path d="M11 25C9 7 39 7 37 25" fill="none" stroke="#14222a" strokeWidth="2.500" /><rect x="8" y="22" width="6" height="10" rx="3" fill="#ffb648" /><rect x="34" y="22" width="6" height="10" rx="3" fill="#ffb648" /><path d="M11 32c0 5 4 6 8 5.500" fill="none" stroke="#14222a" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
/** Ein Funkspruch, während das Spiel weiterläuft. Er steht oben, wo keine Daumen liegen; nur die Antworten lassen sich antippen. */
export const Funkbild = ({ text, frage }: { text: string; frage?: ReactNode }) => (
  <div className="funk-auf mt-2 max-w-md rounded-2xl p-2.5 text-white" style={{ background: 'rgba(8,24,34,.9)', boxShadow: 'inset 0 0 0 2px #8fd6ff' }} role="status">
    <div className="flex items-start gap-2.5"><TimKopf className="size-12 shrink-0" /><div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[13px] font-bold leading-tight text-[#8fd6ff]"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" aria-hidden="true"><path d="M12 13v8M8.500 9.500a5 5 0 017 0M5.500 6.500a9.200 9.200 0 0113 0" /></svg>Tim über Funk</p><p className="mt-0.5 text-[15px] font-semibold leading-snug">{text}</p></div></div>
    {frage}
  </div>
);
