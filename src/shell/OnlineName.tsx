import { anzeige, type Anwesend } from './online';

/** Ein Freund, der gerade spielt: grüner Punkt mit Haken in der Form, Name, Spiel und Stufe. */
export function NameAnzeige({ a, titel, kommt = false }: { a: Anwesend; titel: (id: string) => string | undefined; /** Eben erst dazugekommen. */ kommt?: boolean }) {
  const { wo, genau } = anzeige(a, titel);
  return (
    <span className="flex max-w-full min-w-0 items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2.5 text-white" style={{ background: 'rgba(8,24,34,.88)', boxShadow: 'inset 0 0 0 1.5px #6fe39a' }}>
      <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#6fe39a" /><path d="M9 7.500l7.500 4.500L9 16.500z" fill="#0c2a1a" /></svg>
      <span className="min-w-0 leading-tight"><span className="block truncate text-sm font-black">{a.name}{kommt && <span className="font-semibold"> ist jetzt da</span>}</span><span className="block truncate text-xs font-semibold text-white/85">{wo} · {genau}</span></span>
    </span>
  );
}
