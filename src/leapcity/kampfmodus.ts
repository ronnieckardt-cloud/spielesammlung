import { rng } from '../core/rng';
import type { Auftrag } from './auftrag';
import { REVIERE } from './faelle';
import type { GegnerArt } from './gauner';
import { grund } from './stadt';
import type { Ort } from './orte';

/**
 * Der Kampfmodus — rein, getestet. Ronni: „Es ist zu viel zum Rumlaufen, vielleicht führen wir noch einen Kampfmodus ein.“ Man wählt eine Bande
 * aus und steht sofort vor ihr. Regeln und Gegner sind dieselben wie in den Fällen (`gauner.ts`).
 */
type Truppe = readonly GegnerArt[];
export type KampfArt = { id: string; name: string; text: string; platz: keyof typeof REVIERE; schwer: 1 | 2 | 3; truppen: readonly Truppe[]; /** Hört erst auf, wenn Flo nicht mehr kann. Gezählt werden die Truppen. */ endlos?: true };

/** Truppe `n` (ab 0) in „Immer weiter“: erst zwei, später fünf, jede fünfte mit einem Anführer. Nie mehr Hunde und Werfer, als man im Blick behält. */
const zufall = rng(1779);
function endlosTruppe(n: number): GegnerArt[] {
  const neu: GegnerArt[] = ['gangster', 'autonom', 'glatze', 'punk', 'hund'].slice(0, Math.min(5, 2 + Math.floor(n / 2))) as GegnerArt[];
  const l: GegnerArt[] = n % 5 === 4 ? [(['chef', 'zoff', 'psst'] as const)[Math.floor(n / 5) % 3]!] : [];
  const soll = Math.min(5, 2 + Math.floor(n / 3));
  while (l.length < soll) { const a = neu[zufall.ganzzahl(neu.length)]!; if ((a === 'hund' || a === 'punk') && l.filter((q) => q === a).length >= 2) continue; l.push(a); }
  return l;
}
export const ENDLOS_TRUPPEN = 60;
export const KAEMPFE: readonly KampfArt[] = [
  { id: 'x-herder', name: 'Goldketten', text: 'Gangster am Herderplatz. Gut zum Üben', platz: 'herder', schwer: 1, truppen: [['gangster', 'gangster'], ['gangster', 'gangster', 'gangster']] },
  { id: 'x-bolz', name: 'Glatzen am Bolzplatz', text: 'Langsam, aber stark. Wegspringen lohnt sich', platz: 'bolzplatz', schwer: 1, truppen: [['glatze'], ['glatze', 'glatze'], ['glatze', 'glatze', 'glatze']] },
  { id: 'x-gerber', name: 'Punks an der Gerberstraße', text: 'Hier fliegen Flaschen', platz: 'gerber', schwer: 1, truppen: [['punk', 'punk'], ['punk', 'punk', 'punk']] },
  { id: 'x-atrium', name: 'Kapuzen hinterm Atrium', text: 'Schnell und leise', platz: 'atrium', schwer: 2, truppen: [['autonom', 'autonom'], ['autonom', 'autonom', 'autonom'], ['autonom', 'autonom', 'autonom', 'autonom']] },
  { id: 'x-hunde', name: 'Wem gehören die Hunde?', text: 'Glatzen mit Hunden. Die Hunde wollen nur weg', platz: 'west', schwer: 2, truppen: [['glatze', 'hund'], ['hund', 'glatze', 'hund'], ['glatze', 'hund', 'glatze', 'hund']] },
  { id: 'x-block', name: 'Punks gegen Glatzen', text: 'Beide gegen dich', platz: 'block', schwer: 2, truppen: [['punk', 'glatze'], ['punk', 'glatze', 'punk', 'glatze'], ['glatze', 'punk', 'glatze', 'punk', 'glatze']] },
  { id: 'x-chef', name: 'Der Chef', text: 'Rennt los wie ein Stier. Lass ihn vorbeirennen', platz: 'hinterhof', schwer: 2, truppen: [['glatze', 'glatze'], ['chef']] },
  { id: 'x-zoff', name: 'Zoff und seine Band', text: 'Spring über die Schallwellen', platz: 'buehne', schwer: 2, truppen: [['punk', 'punk'], ['zoff', 'punk']] },
  { id: 'x-psst', name: 'Psst', text: 'Erst weg, dann neben dir', platz: 'orangerie', schwer: 2, truppen: [['autonom', 'autonom'], ['psst', 'autonom']] },
  { id: 'x-alle', name: 'Alle drei Anführer', text: 'Einer nach dem anderen', platz: 'park', schwer: 3, truppen: [['chef', 'gangster'], ['zoff', 'autonom'], ['psst', 'glatze']] },
  { id: 'x-endlos', name: 'Immer weiter', text: 'Truppe um Truppe, bis Flo nicht mehr kann', platz: 'bolzplatz', schwer: 3, truppen: Array.from({ length: ENDLOS_TRUPPEN }, (_, n) => endlosTruppe(n)), endlos: true },
];
export const kampfVon = (id: string) => KAEMPFE.find((q) => q.id === id);
export const kampfauftrag = (q: KampfArt): Auftrag => ({ id: q.id, titel: q.name, start: REVIERE[q.platz], xp: 0, stufen: [{ art: 'rauferei', ziel: q.text, ort: REVIERE[q.platz], truppen: q.truppen, heim: true, ...(q.endlos ? { herzAlle: 3 } : {}) }] });
/** Flo steht gleich davor, südlich vom Platz, mit dem Blick auf die Bande. */
export const kampfStart = (q: KampfArt): Ort => { const o = REVIERE[q.platz]; return { x: o.x, y: grund(o.x, o.z + 7.5), z: o.z + 7.5 }; };
/** Drei Sterne, wer kaum etwas abbekommen hat. */
export const kampfSterne = (herzen: number) => (herzen >= 4 ? 3 : herzen >= 2 ? 2 : 1);
/** Der nächste in der Liste, den man noch nicht geschafft hat. Sonst einfach der nächste. */
export function naechsterKampf(id: string, sterne: Readonly<Record<string, number>>): KampfArt {
  const i = KAEMPFE.findIndex((q) => q.id === id);
  const reihe = [...KAEMPFE.slice(i + 1), ...KAEMPFE.slice(0, i)];
  return reihe.find((q) => !q.endlos && !sterne[q.id]) ?? reihe[0]!;
}
