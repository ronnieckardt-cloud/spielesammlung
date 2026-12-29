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
export type KampfArt = { id: string; name: string; text: string; /** Warum das sein muss: Das sagt Tim über Funk, wenn es losgeht. Und was danach wieder gut ist. */ grund: string; danach: string; platz: keyof typeof REVIERE; schwer: 1 | 2 | 3; truppen: readonly Truppe[]; /** Hört erst auf, wenn Flo nicht mehr kann. Gezählt werden die Truppen. */ endlos?: true };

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
  { id: 'x-herder', name: 'Goldketten', text: 'Sie ziehen den Leuten das Geld aus der Tasche', grund: 'Neun Portemonnaies in einer Viertelstunde! Hol sie zurück, Flo. Bei einem Ausrufezeichen wegspringen!', danach: 'Alle neun Portemonnaies sind wieder da, wo sie hingehören.', platz: 'herder', schwer: 1, truppen: [['gangster', 'gangster'], ['gangster', 'gangster', 'gangster']] },
  { id: 'x-bolz', name: 'Glatzen am Bolzplatz', text: 'Die Glatzen haben den Kiosk leer geräumt', grund: 'Die Glatzen haben den ganzen Kiosk ausgeräumt! Langsam sind sie, aber stark. Spring weg, wenn einer ausholt!', danach: 'Die Kasse ist zurück. Vom Eis war leider nichts mehr übrig.', platz: 'bolzplatz', schwer: 1, truppen: [['glatze'], ['glatze', 'glatze'], ['glatze', 'glatze', 'glatze']] },
  { id: 'x-gerber', name: 'Punks an der Gerberstraße', text: 'Sie haben die Lautsprecher vom Theater', grund: 'Das sind die Lautsprecher vom Theater! Die Punks haben sie geklaut. Pass auf, die werfen Flaschen!', danach: 'Die Lautsprecher stehen wieder im Theater.', platz: 'gerber', schwer: 1, truppen: [['punk', 'punk'], ['punk', 'punk', 'punk']] },
  { id: 'x-atrium', name: 'Kapuzen hinterm Atrium', text: 'Nachts räumen sie den Handyladen aus', grund: 'Die Kapuzen räumen gerade den Handyladen aus. Schnell und leise. Sei schneller!', danach: 'Hundertzwölf Handys, alle wieder im Regal.', platz: 'atrium', schwer: 2, truppen: [['autonom', 'autonom'], ['autonom', 'autonom', 'autonom'], ['autonom', 'autonom', 'autonom', 'autonom']] },
  { id: 'x-hunde', name: 'Wem gehören die Hunde?', text: 'Jemand hat das Tierheim aufgebrochen', grund: 'Die haben die Hunde aus dem Tierheim geklaut! Die Hunde wollen nur nach Hause. Ein Klaps, und sie laufen.', danach: 'Alle Hunde sind zurück. Einer hat noch einen Stiefel im Maul.', platz: 'west', schwer: 2, truppen: [['glatze', 'hund'], ['hund', 'glatze', 'hund'], ['glatze', 'hund', 'glatze', 'hund']] },
  { id: 'x-block', name: 'Punks gegen Glatzen', text: 'Zwei Banden wollen denselben Bus klauen', grund: 'Zwei Banden streiten sich, wer den Bus klauen darf. Gleich streiten sie sich mit dir!', danach: 'Der Bus fährt wieder. Sogar pünktlich.', platz: 'block', schwer: 2, truppen: [['punk', 'glatze'], ['punk', 'glatze', 'punk', 'glatze'], ['glatze', 'punk', 'glatze', 'punk', 'glatze']] },
  { id: 'x-chef', name: 'Der Chef', text: 'Er hat den Schlüssel vom Rathaus', grund: 'Der Chef hat den Rathausschlüssel! Er rennt los wie ein Stier. Lass ihn vorbeirennen, dann ist er offen!', danach: 'Der Schlüssel hängt wieder im Rathaus. Der Bürgermeister durfte endlich nach Hause.', platz: 'hinterhof', schwer: 2, truppen: [['glatze', 'glatze'], ['chef']] },
  { id: 'x-zoff', name: 'Zoff und seine Band', text: 'Die Musikanlage vom Jugendklub ist weg', grund: 'Zoff hat die Anlage vom Jugendklub! Spring über die Schallwellen, dann ran an ihn!', danach: 'Im Jugendklub läuft wieder Musik. Diesmal gute.', platz: 'buehne', schwer: 2, truppen: [['punk', 'punk'], ['zoff', 'punk']] },
  { id: 'x-psst', name: 'Psst', text: 'Er hat alle Kirchenglocken abgestellt', grund: 'Psst hat in der ganzen Stadt die Glocken abgestellt! Er verschwindet und steht dann neben dir. Sofort weg da!', danach: 'Ding, dong. Ganz Weimar weiß wieder, wie spät es ist.', platz: 'orangerie', schwer: 2, truppen: [['autonom', 'autonom'], ['psst', 'autonom']] },
  { id: 'x-niemand', name: 'Niemand', text: 'Er hat allen Statuen die Hüte geklaut', grund: 'Alle Statuen sind ohne Hut, und keiner will es gewesen sein! Er steht gleich dreimal da. Nur der Echte hat die goldene Feder am Hut!', danach: 'Alle Hüte sitzen wieder. Einer davon falsch herum.', platz: 'wiese', schwer: 2, truppen: [['gangster', 'autonom'], ['niemand', 'punk']] },
  { id: 'x-bluete', name: 'Blüte', text: 'Sie hat alle Verkehrsschilder neu bemalt', grund: 'Auf allen Verkehrsschildern sind jetzt Enten! Blüte wirft drei Farbbeutel. Lauf aus den Kreisen, dann ist ihr Eimer leer!', danach: 'Die Schilder stimmen wieder. Eine Ente durfte bleiben.', platz: 'hof', schwer: 2, truppen: [['gangster', 'punk'], ['bluete', 'glatze']] },
  { id: 'x-farbe', name: 'Große Farbschlacht', text: 'Alle Banden wollen das Rathaus bunt anmalen', grund: 'Alle Banden zusammen wollen das Rathaus anmalen, bis hoch zur Uhr! Bleib in Bewegung, dann treffen sie nur die Bäume!', danach: 'Das Rathaus ist noch gelb. Die Banden sind jetzt bunt.', platz: 'park', schwer: 3, truppen: [['gangster', 'autonom', 'gangster'], ['glatze', 'autonom', 'glatze'], ['autonom', 'gangster', 'autonom', 'gangster', 'glatze']] },
  { id: 'x-alle', name: 'Alle drei Anführer', text: 'Alle drei Anführer wollen in die Bank', grund: 'Alle drei Anführer auf einmal, und sie wollen in die Bank am Park! Das wird hart, Flo!', danach: 'Die Bank ist zu, die drei sind platt. Gute Nacht.', platz: 'park', schwer: 3, truppen: [['chef', 'gangster'], ['zoff', 'autonom'], ['psst', 'glatze']] },
  { id: 'x-endlos', name: 'Immer weiter', text: 'Truppe um Truppe, bis Flo nicht mehr kann', grund: 'Hier entlang müssen alle, die heute Nacht etwas klauen wollen. Lass keinen durch, solange du kannst!', danach: '', platz: 'bolzplatz', schwer: 3, truppen: Array.from({ length: ENDLOS_TRUPPEN }, (_, n) => endlosTruppe(n)), endlos: true },
];
export const kampfVon = (id: string) => KAEMPFE.find((q) => q.id === id);
export const kampfauftrag = (q: KampfArt): Auftrag => ({ id: q.id, titel: q.name, start: REVIERE[q.platz], xp: 0, stufen: [{ art: 'rauferei', ziel: q.text, ort: REVIERE[q.platz], truppen: q.truppen, ...(q.endlos ? { herzAlle: 3 } : {}) }] });
/** Flo steht gleich davor, südlich vom Platz, mit dem Blick auf die Bande. */
export const kampfStart = (q: KampfArt): Ort => { const o = REVIERE[q.platz]; return { x: o.x, y: grund(o.x, o.z + 7.5), z: o.z + 7.5 }; };
/** Drei Sterne, wer kaum etwas abbekommen hat. */
export const kampfSterne = (herzen: number) => (herzen >= 6 ? 3 : herzen >= 3 ? 2 : 1);
/** Der nächste in der Liste, den man noch nicht geschafft hat. Sonst einfach der nächste. */
export function naechsterKampf(id: string, sterne: Readonly<Record<string, number>>): KampfArt {
  const i = KAEMPFE.findIndex((q) => q.id === id);
  const reihe = [...KAEMPFE.slice(i + 1), ...KAEMPFE.slice(0, i)];
  return reihe.find((q) => !q.endlos && !sterne[q.id]) ?? reihe[0]!;
}
