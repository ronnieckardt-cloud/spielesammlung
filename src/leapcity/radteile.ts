import type { RadWerte } from './rad';

/**
 * Teile zum Anbauen in Tildas Werkstatt — reine Daten. Sie passen an jedes Rad und bleiben dran, wenn man das Rad wechselt. Ein paar davon fahren
 * sich ein bisschen anders, aber nie so sehr, dass man sie kaufen müsste: Jede Sektion geht mit dem Rad, wie es ist (`rad.test.ts`).
 */
export type Teilplatz = 'reifen' | 'felge' | 'lenker' | 'pedal' | 'extra';
export type Teile = Record<Teilplatz, string>;
export type Radteil = { id: string; platz: Teilplatz; name: string; text: string; preis?: number; wirkt?: Partial<Record<'tempo' | 'sprung' | 'wendig' | 'feder', number>> };
export const TEILPLAETZE: readonly { id: Teilplatz; name: string }[] = [{ id: 'reifen', name: 'Reifen' }, { id: 'felge', name: 'Felgen' }, { id: 'lenker', name: 'Lenker' }, { id: 'pedal', name: 'Pedale' }, { id: 'extra', name: 'Extras' }];
export const RADTEILE: readonly Radteil[] = [
  { id: 'serie', platz: 'reifen', name: 'Stadtreifen', text: 'Kleine Stollen, für alles gut genug' },
  { id: 'weiss', platz: 'reifen', name: 'Weißwand', text: 'Wie auf alten Fotos. Tilda wird rührselig', preis: 50 },
  { id: 'stollen', platz: 'reifen', name: 'Dicke Stollen', text: 'Schlucken harte Landungen, rollen aber schwerer', preis: 80, wirkt: { feder: 1.14, tempo: 0.97 } },
  { id: 'glatt', platz: 'reifen', name: 'Flitzer', text: 'Glatt wie ein Aal. Schnell, dafür spürst du jeden Stein', preis: 120, wirkt: { tempo: 1.05, feder: 0.94 } },
  { id: 'glut', platz: 'reifen', name: 'Glutreifen', text: 'Zwei Streifen in deiner Lackfarbe. Nachts leuchten sie', preis: 160 },
  { id: 'serie', platz: 'felge', name: '32 Speichen', text: 'So kommt das Rad aus der Kiste' },
  { id: 'perlen', platz: 'felge', name: 'Speichenperlen', text: 'Bunte Perlen, die beim Losfahren klackern', preis: 30 },
  { id: 'scheibe', platz: 'felge', name: 'Wirbelscheiben', text: 'Eine Spirale in deinen Farben. Beim Fahren dreht sie sich', preis: 90 },
  { id: 'stern', platz: 'felge', name: 'Fünfstern', text: 'Fünf dicke Speichen statt zweiunddreißig. Leicht zu lenken', preis: 130, wirkt: { wendig: 1.05 } },
  { id: 'licht', platz: 'felge', name: 'Leuchtspeichen', text: 'Zwei Lichtkreise. In der Nacht sieht man nur noch sie', preis: 220 },
  { id: 'serie', platz: 'lenker', name: 'Triallenker', text: 'Gerade, schwarz, bewährt' },
  { id: 'fransen', platz: 'lenker', name: 'Bunte Fransen', text: 'Flattern im Wind. Kolja hätte auch gern welche', preis: 25 },
  { id: 'gold', platz: 'lenker', name: 'Goldlenker', text: 'Poliert von Tilda persönlich', preis: 110 },
  { id: 'breit', platz: 'lenker', name: 'Breitlenker', text: 'Mehr Hebel: Das Rad dreht sich williger', preis: 90, wirkt: { wendig: 1.07 } },
  { id: 'hoch', platz: 'lenker', name: 'Hochlenker', text: 'Zieht sich leichter hoch, springt ein bisschen höher', preis: 90, wirkt: { sprung: 1.02 } },
  { id: 'serie', platz: 'pedal', name: 'Plattform', text: 'Mit Stiften, damit die Sohle hält' },
  { id: 'holz', platz: 'pedal', name: 'Holzpedale', text: 'Aus einem Ast vom Goethepark. Er lag schon unten', preis: 40 },
  { id: 'licht', platz: 'pedal', name: 'Glühwürmchen', text: 'Leuchten bei jedem Tritt im Kreis', preis: 60 },
  { id: 'baer', platz: 'pedal', name: 'Bärentatzen', text: 'Lange Zähne, fester Stand: Du drückst dich kräftiger ab', preis: 80, wirkt: { sprung: 1.02 } },
  { id: 'ohne', platz: 'extra', name: 'Nichts', text: 'Weniger ist leichter' },
  { id: 'karte', platz: 'extra', name: 'Spielkarte', text: 'Mit einer Wäscheklammer an die Gabel: Das Rad knattert wie ein Moped', preis: 15 },
  { id: 'klingel', platz: 'extra', name: 'Klingel', text: 'Klingelt von selbst, wenn jemand vor dir steht', preis: 35 },
  { id: 'wimpel', platz: 'extra', name: 'Wimpel', text: 'Ein Ginkgoblatt auf einer langen Stange', preis: 40 },
  { id: 'korb', platz: 'extra', name: 'Korb mit Zwiebelzopf', text: 'Weimarer durch und durch', preis: 65 },
  { id: 'lampe', platz: 'extra', name: 'Scheinwerfer', text: 'Leuchtet nachts die Straße vor dir aus', preis: 100 },
  { id: 'funken', platz: 'extra', name: 'Funkenschläger', text: 'Jede Landung und jeder Wheelie sprüht Funken', preis: 240 },
];
export const TEILE_SERIE: Teile = { reifen: 'serie', felge: 'serie', lenker: 'serie', pedal: 'serie', extra: 'ohne' };
export const teileFuer = (p: Teilplatz) => RADTEILE.filter((q) => q.platz === p);
export const radteil = (p: Teilplatz, id: string) => RADTEILE.find((q) => q.platz === p && q.id === id) ?? RADTEILE.find((q) => q.platz === p)!;
export const istTeilplatz = (a: string): a is Teilplatz => TEILPLAETZE.some((q) => q.id === a);
/** Nur Teile, die es gibt; alles andere wird zur Serie. */
export const teileSauber = (roh: unknown): Teile => { const q = (roh && typeof roh === 'object' ? roh : {}) as Record<string, unknown>; return Object.fromEntries(TEILPLAETZE.map(({ id }) => [id, radteil(id, String(q[id])).id])) as Teile; };
/** Was die angebauten Teile am Fahren ändern. */
export function mitTeilen(w: RadWerte, t: Teile): RadWerte {
  const n = { ...w };
  for (const { id } of TEILPLAETZE) for (const [k, v] of Object.entries(radteil(id, t[id]).wirkt ?? {})) n[k as 'tempo'] *= v;
  return n;
}
const NAMEN = { tempo: 'Tempo', sprung: 'Sprung', wendig: 'Wendigkeit', feder: 'Federung' } as const;
/** „+5 % Tempo, −6 % Federung“, oder nichts, wenn das Teil nur schön ist. */
export const wirkung = (q: Radteil) => Object.entries(q.wirkt ?? {}).map(([k, v]) => `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)} % ${NAMEN[k as 'tempo']}`).join(', ');
