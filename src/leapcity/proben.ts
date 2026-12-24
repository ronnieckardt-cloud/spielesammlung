import { rng } from '../core/rng';
import type { Rivale } from './duell';
import { DAECHER } from './dinge';
import { amBoden, aufDach, type Ort } from './orte';
import { GROSSE, RADTRICKS, TRICKARTEN, TRICKS, type TrickArt } from './tricks';

/**
 * Was die Stadt sonst noch von einem will — rein, jede Zeile nachgespielt (`proben.test.ts`).
 *
 * **Trickproben** verlangen eine bestimmte Folge in einer einzigen Kür. **Der Boden ist Lava** geht von Dach zu Dach. **F-L-O-H** ist ein
 * Duell (`duell.ts`). **Auf Zuruf** gibt es nur auf dem Rad: Tilda ruft, Flo macht.
 */
export type Schritt = { /** Trick (`w-…` = von der Wand) oder Ereignis der Bewegung. */ id: string; name: string };
export type Probe = { id: string; name: string; ort: Ort; text: string; folge: readonly Schritt[]; /** Die Reihenfolge ist egal. */ egal?: boolean };
const KANN: Readonly<Record<string, string>> = { wandsprung: 'Abstoß', stange: 'Fahnenstange', seil: 'Seil', feder: 'Marktdach', kong: 'Katzensprung', hoch: 'Klimmzug', huerde: 'Hürde', flanke: 'Flanke', dach: 'Über die Kante', armsprung: 'Armsprung', sauber: 'Rolle', praezise: 'Präzisionssprung', adler: 'Adler, 1,5 Sekunden', wheelie: 'Wheelie', stoppie: 'Stoppie', pogo: 'Pogo', punkt: 'Punktlandung', perfekt: 'Sprung im Takt', superman: 'Superman, kurz gehalten' };
const folge = (ids: string, rad: boolean): Schritt[] => ids.split(' ').map((id) => { const l = rad ? RADTRICKS : TRICKS; const a = id.replace(/^w-/, '') as TrickArt; return { id, name: KANN[id] ?? (id.startsWith('w-') ? `${l[a].name} von der Wand` : l[a].name) }; });
const probe = (art: string, rad: boolean) => ([name, x, z, ids, text, egal]: readonly [string, number, number, string, string, boolean?], i: number): Probe => ({ id: `${art}-${i}`, name, ort: amBoden(x, z), text, folge: folge(ids, rad), ...(egal ? { egal } : {}) });

export const PROBEN: readonly Probe[] = ([
  ['Hin und zurück', -12, 26, 'salto rueck', 'Einmal vorwärts, einmal rückwärts, ohne Pause dazwischen'],
  ['Faust, zweiter Teil', -48, 180, 'doppel', 'Ein Doppelsalto vor Goethes Haus. Hoch springen, dann nach oben wischen'],
  ['Mit dem Rücken zur Wand', -86, -140, 'wandsprung w-rueck', 'Lauf die Wand hoch, stoß dich ab und dreh sofort rückwärts'],
  ['Adler über dem Theaterplatz', -258, -20, 'adler', 'Halte TRICK bei ruhigem Stick anderthalb Sekunden lang. Dafür brauchst du viel Höhe'],
  ['Marktware', 18, -2, 'feder strecke', 'Spring auf ein Marktdach und nimm den Schwung mit in einen gestreckten Salto'],
  ['Sauber heimgebracht', -276, -168, 'salto sauber', 'Erst der Salto, dann ROLLE, kurz bevor du aufsetzt'],
  ['Kreiselkompass', 70, 58, 'schraube voll', 'Eine Schraube, dann eine doppelte'],
  ['Fünf auf einen Streich', -26, 190, 'griff schraube salto rueck cork', 'Alle fünf schnellen Tricks in einer Kür. Die Reihenfolge ist egal', true],
  ['Zickzack', 80, -90, 'wandsprung w-schraube wandsprung w-salto', 'Zweimal von der Wand, zweimal ein anderer Trick'],
  ['Die drei Großen', 168, 56, 'voll strecke doppel', 'Wisch zur Seite, nach unten und nach oben, alles in einer Kür', true],
  ['Im Takt', -148, 206, 'salto perfekt cork perfekt doppel', 'Spring jedes Mal gleich beim Aufsetzen wieder ab'],
  ['Meisterstück', -22, -6, 'cork strecke wandsprung w-doppel', 'Korkenzieher, gestreckt, dann von der Wand ein Doppelsalto'],
] as const).map(probe('p', false));

export const RADPROBEN: readonly Probe[] = ([
  ['Erst der Lenker, dann das Heck', -10, 20, 'griff cork', 'Barspin und Tailwhip in einer Show'],
  ['Kehrtwende', 6, -14, 'stoppie schraube', 'Bremsen mit STOPPIE, umdrehen und mit einer 360 weiter'],
  ['Der Storch', 74, 40, 'pogo pogo pogo punkt', 'Im Stand POGO halten, dann aus dem Hüpfen heraus zielen und springen'],
  ['Kopfüber', -264, 16, 'rueck', 'Ein Backflip auf dem Theaterplatz'],
  ['Balance', -32, 172, 'wheelie griff', 'Eine Sekunde Wheelie, dann ohne Pause in den Barspin'],
  ['Truckdriver', -290, -140, 'voll', 'Rad und Lenker drehen zugleich. Voll laden und zur Seite wischen'],
  ['Superman', 94, 52, 'superman', 'Voll laden, dann TRICK bei ruhigem Stick halten und rechtzeitig loslassen'],
  ['Nichts für Anfänger', -269, -12, 'strecke doppel stoppie', 'Flip-Whip, Doppel-Whip und zum Schluss ein Stoppie'],
] as const).map(probe('q', true));

/** Ein Bild: Wie viele Schritte sind erledigt? `gezaehlt`: Die Kür wurde eben gewertet. */
export function probeTakt(p: Probe, erledigt: readonly number[], e: { folge?: readonly string[]; gezaehlt: boolean; sturz: boolean }): { erledigt: number[]; was: 'fund' | 'geschafft' | 'daneben' | null } {
  let da = [...erledigt];
  for (const id of e.folge ?? []) {
    // Von der Wand gilt auch dort, wo es nicht verlangt ist.
    const passt = (i: number) => !da.includes(i) && (p.folge[i]!.id === id || p.folge[i]!.id === id.replace(/^w-/, ''));
    const i = p.egal ? p.folge.findIndex((_, n) => passt(n)) : da.length < p.folge.length && passt(da.length) ? da.length : -1;
    if (i >= 0) da.push(i);
  }
  const voll = da.length === p.folge.length;
  if (e.sturz) return { erledigt: [], was: erledigt.length || da.length ? 'daneben' : null };
  if (e.gezaehlt) return voll ? { erledigt: da, was: 'geschafft' } : { erledigt: [], was: da.length ? 'daneben' : null };
  if (da.length > erledigt.length) return { erledigt: da, was: 'fund' };
  da = [...da];
  return { erledigt: da, was: null };
}

// --- Der Boden ist Lava ---
export type Lava = { id: string; name: string; daecher: readonly Ort[]; schwer: 1 | 2 | 3 };
/** Gefunden hat die Ketten der Rechner: Zwischen allen Dächern der Stadt ist er gesprungen, übrig blieben Wege, auf denen jede Lücke mehrere Absprünge verzeiht. */
export const LAVA: readonly Lava[] = ([
  ['Zum Vorwerk', 1, [[-49.85, -80.60], [-26.46, -85.14], [-34.23, -110.38], [-33.15, -133.50], [-12.35, -146.47], [15.82, -133.84], [28.03, -125.32], [40.42, -117.54]]],
  ['Rund um Schiller', 1, [[-35.82, 99.29], [-51.96, 91.65], [-67.54, 111.18], [-87.37, 106.87], [-101.36, 89.73], [-118.92, 63.37], [-93.61, 60.94]]],
  ['Wielands Weg', 1, [[-272.69, -115.92], [-270.13, -87.27], [-266.03, -64.62], [-289.68, -51.84], [-258.94, -38.45], [-235.68, -22.68], [-212.44, -17.99], [-191.07, -16.05], [-199.46, 6.39]]],
  ['An der Ackerwand', 2, [[47.87, 54.25], [57.94, 69.36], [64.00, 86.00], [79.19, 109.92], [65.59, 132.78], [63.61, 155.57], [41.74, 167.26], [15.80, 182.00], [-4.32, 199.28]]],
  ['Über die Windischenstraße', 2, [[-132.65, -7.06], [-113.49, 20.69], [-109.48, -1.40], [-82.42, 1.98], [-58.70, -0.89], [-58.42, 22.39], [-52.78, 53.23], [-26.79, 55.67], [-9.76, 82.48]]],
  ['Eisfeld und Herder', 2, [[-52.99, -57.50], [-75.51, -52.04], [-74.51, -71.99], [-91.96, -75.33], [-92.73, -109.07], [-111.98, -118.08], [-107.16, -132.58], [-126.88, -159.02], [-109.60, -181.30]]],
  ['Marienstraße', 3, [[-71.03, 287.55], [-51.32, 309.74], [-36.89, 294.46], [-18.32, 279.83], [13.83, 283.66], [35.36, 270.73], [67.21, 270.66], [68.39, 240.92], [72.47, 208.09]]],
  ['Am Bauhaus vorbei', 3, [[-52.00, 222.60], [-60.45, 207.84], [-89.49, 214.19], [-95.23, 190.43], [-120.42, 168.18], [-140.03, 179.83], [-163.55, 175.71], [-185.35, 157.20], [-218.65, 158.80]]],
] as readonly (readonly [string, 1 | 2 | 3, readonly (readonly [number, number])[]])[]).map(([name, schwer, d], i) => ({ id: `d-${i}`, name, schwer, daecher: d.map(([x, z]) => aufDach(DAECHER.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)))) }));

// --- F-L-O-H ---
export const RIVALEN: readonly Rivale[] = [
  { id: 'w-0', wer: 'Mika', ort: amBoden(-105, 82), sicher: 0.58, mut: 1, gruss: 'Neue Federn? Zeig mal! Einer springt vor, der andere macht nach. Wer patzt, kriegt einen Buchstaben.', sieg: 'F-L-O-H! Nächstes Mal vielleicht.', verloren: 'Okay, okay. Du bist gut. Die Klamotten hab ich dir verkauft, also bin ich eigentlich beteiligt.' },
  { id: 'w-1', wer: 'Elli', ort: amBoden(-149, 68), sicher: 0.7, mut: 2, gruss: 'Feierabend im Eiscafé! Ich springe seit der zweiten Klasse. Trau dich.', sieg: 'Vier Buchstaben für dich, zwei Kugeln für mich.', verloren: 'Jetzt brauche ich selbst ein Eis.' },
  { id: 'w-2', wer: 'Kolja', ort: amBoden(-64, -146), sicher: 0.8, mut: 2, gruss: 'Dreißig Jahre auf Dächern, Junge. Runtergefallen bin ich nie. Meistens.', sieg: 'Handwerk schlägt Übermut.', verloren: 'Hm. Sauber gearbeitet.' },
  { id: 'w-3', wer: 'Goethe', ort: amBoden(-262, 20), sicher: 0.86, mut: 3, gruss: 'Zwei Seelen wohnen, ach, in meiner Brust. Die eine dichtet. Die andere kann Doppelsalto.', sieg: 'Hier bin ich Mensch, hier darf ich’s sein.', verloren: 'Verweile doch, du bist so gut!' },
];

// --- Auf Zuruf ---
export type Zuruf = { id: string; name: string; ort: Ort; marken: readonly [number, number, number] };
export const ZURUFE: readonly Zuruf[] = ([
  ['Tilda ruft: Markt', 0, 8, [4, 8, 12]], ['Tilda ruft: Theaterplatz', -288, 16, [4, 8, 13]], ['Tilda ruft: Frauenplan', -40, 200, [5, 9, 14]], ['Tilda ruft: Goetheplatz', -286, -158, [5, 10, 15]],
] as const).map(([name, x, z, marken], i) => ({ id: `z-${i}`, name, ort: amBoden(x, z), marken }));
export const PATZER_MAX = 3;
/** Der wievielte Ruf, welcher Trick, wie viele Sekunden. Zuerst nur die schnellen, dann mischen sich die großen darunter. */
export function zuruf(z: Zuruf, nr: number): { art: TrickArt; zeit: number } {
  let art: TrickArt | null = null;
  // Nie zweimal dasselbe hintereinander: Deshalb zählt, was davor wirklich gerufen wurde.
  for (let n = Math.max(0, nr - 12); n <= nr; n++) { const w = rng(`${z.id}-${n}`); const topf: readonly TrickArt[] = (n < 5 ? TRICKARTEN : [...TRICKARTEN, ...GROSSE]).filter((a) => a !== art); art = w.waehlen(topf); }
  return { art: art!, zeit: Math.max(3.6, 7.5 - nr * 0.28) };
}
