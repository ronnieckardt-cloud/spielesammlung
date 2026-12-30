import type { Anwesend, Ort } from './server';

export type { Anwesend, Ort };
/**
 * Wer gerade spielt — rein, getestet. Über den Server gehen nur Kürzel und Zahlen, nie freier Text: Was daraus auf dem Bildschirm wird, steht
 * allein hier. So kann niemand seinen Freunden etwas Unschönes in die Anzeige schreiben.
 */
/** Kleine Kürzel aus LEAP CITY: Die Kennung eines Auftrags verrät an ihrem Anfang, was es ist. */
function inWeimar(was: string): string {
  const nr = /^([gk])(\d+)$/.exec(was);
  if (nr) return `${nr[1] === 'k' ? 'Rad-Kapitel' : 'Kapitel'} ${nr[2]}`;
  if (was.startsWith('n-gross')) return 'Großeinsatz';
  if (was === 'u-rennen') return 'läuft ein Rennen';
  if (/^(j-such|j-hide|u-)/.test(was)) return 'spielt Verstecken';
  const art: Record<string, string> = { n: 'Einsatz mit Tim', f: 'löst einen Fall', x: 'Kampfmodus', y: 'jagt eine Bande', i: 'in einem Haus', j: 'Minispiel', b: 'am Wasser', t: 'Trial-Rad', l: 'Trial-Rad', m: 'Trial-Rad', v: 'Trial-Rad', w: 'F-L-O-H' };
  if (was === 'rad') return 'auf dem Rad';
  return was ? art[was[0]!] && was[1] === '-' ? art[was[0]!]! : 'macht eine Aufgabe' : 'in Weimar unterwegs';
}
const BEREICH: Record<string, string> = { leapcity: 'LEAP CITY', abenteuer: 'Florianville', palmdrive: 'Palm Drive', goldhafen: 'Goldhafen' };
/** Wo jemand ist, und was dort: „LEAP CITY“, „Stufe 12 · Kapitel 5“. `titel` nennt den Namen eines Spiels zu seiner Kennung. */
export function anzeige(a: Anwesend, titel: (id: string) => string | undefined): { wo: string; genau: string } {
  if (a.wo === 'leapcity') return { wo: BEREICH['leapcity']!, genau: `Stufe ${a.stufe} · ${inWeimar(a.was)}` };
  const spiel = BEREICH[a.wo] ?? titel(a.wo);
  return { wo: spiel ?? 'Startseite', genau: `${spiel && a.level > 0 ? `Level ${a.level} · ` : ''}Stufe ${a.stufe}` };
}
/** Wer seit dem letzten Nachsehen dazugekommen ist. Beim allerersten Mal niemand: Dann waren sie schon vorher da. */
export const dazugekommen = (vorher: readonly Anwesend[] | null, jetzt: readonly Anwesend[]): Anwesend[] => (vorher ? jetzt.filter((a) => !vorher.some((b) => b.name === a.name)) : []);
/** Nur was der Server annimmt. Ein ungültiges Kürzel würde sonst die ganze Meldung scheitern lassen. */
export const ortSauber = (o: Ort): Ort => ({ wo: /^[a-z]{1,24}$/.test(o.wo) ? o.wo : 'menue', was: /^[a-z0-9-]{0,24}$/.test(o.was) ? o.was : '', level: Math.max(0, Math.min(9999, Math.floor(o.level) || 0)), stufe: Math.max(1, Math.min(999, Math.floor(o.stufe) || 1)) });
