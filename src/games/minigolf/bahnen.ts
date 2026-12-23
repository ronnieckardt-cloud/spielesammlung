/**
 * Alle Bahnen, von Hand gebaut. Vier Plätze mit je sechs Bahnen, jede mit **einer** Idee.
 *
 * Koordinaten in Metern auf Spielzeug-Maßstab: `x` nach rechts, `v` nach **vorn** (vom Abschlag weg). Die Kamera
 * schaut immer nach vorn, eine Bahn wächst auf dem Bildschirm also von unten nach oben. Deshalb ist jede schmal und
 * hoch: Auf einem Handy im Hochformat ist in der Breite kaum Platz.
 *
 * Ob eine Bahn zu schaffen ist, beweist `bahnen.test.ts` mit einem Testspieler. Wer hier etwas ändert, lässt ihn laufen.
 */
export type Punkt = readonly [x: number, v: number];

export type Hoehe =
  /** Steigt von `von` bis `bis` sanft um `hoch` und bleibt dann oben. */
  | { art: 'stufe'; von: number; bis: number; hoch: number }
  /** Runder Hügel, mit negativem `hoch` eine Mulde. */
  | { art: 'huegel'; x: number; v: number; r: number; hoch: number }
  /** Sprungschanze: steigt an und bricht bei `bis` ab. */
  | { art: 'schanze'; x: number; breite: number; von: number; bis: number; hoch: number };

export type FlaechenArt = 'sand' | 'eis' | 'wasser' | 'strom';
export type Flaeche = {
  art: FlaechenArt;
  form: { art: 'kreis'; x: number; v: number; r: number } | { art: 'eck'; punkte: readonly Punkt[] };
  /** Nur Strom: wohin er schiebt (Winkel, 0 = rechts, π/2 = nach vorn). */
  richtung?: number;
};

export type Bahn = {
  name: string;
  tipp: string;
  par: number;
  rand: readonly Punkt[];
  inseln?: readonly (readonly Punkt[])[];
  start: Punkt;
  loch: Punkt;
  sterne: readonly Punkt[];
  hoehen?: readonly Hoehe[];
  flaechen?: readonly Flaeche[];
  /** Pilze federn den Ball weg. */
  pilze?: readonly (readonly [x: number, v: number, r: number])[];
  /** Ein Balken, dessen Mitte zwischen `a` und `b` pendelt. */
  schieber?: readonly { a: Punkt; b: Punkt; lang: number; dauer: number; phase: number }[];
  /** Ein Kreuz aus `arme` Balken, das sich dreht (negative Dauer: andersherum). */
  dreher?: readonly { x: number; v: number; lang: number; arme: number; dauer: number }[];
  /** Windmühle über der ganzen Bahnbreite `b`; in der Mitte ein Durchgang, den die Flügel zeitweise versperren. */
  muehle?: { x: number; v: number; b: number; dauer: number };
  /** Rohre: Eingang, Ausgang, Richtung am Ausgang. */
  rohre?: readonly { von: Punkt; nach: Punkt; richtung: number }[];
};

export type Ort = 'garten' | 'strand' | 'winter' | 'nacht';
export type Platz = { ort: Ort; name: string; bahnen: readonly Bahn[] };

const eck = (x0: number, v0: number, x1: number, v1: number): Punkt[] => [[x0, v0], [x1, v0], [x1, v1], [x0, v1]];
const feld = (art: FlaechenArt, x0: number, v0: number, x1: number, v1: number, richtung?: number): Flaeche => ({
  art, form: { art: 'eck', punkte: eck(x0, v0, x1, v1) }, ...(richtung === undefined ? {} : { richtung }),
});
const teich = (art: FlaechenArt, x: number, v: number, r: number): Flaeche => ({ art, form: { art: 'kreis', x, v, r } });
const rund = (x: number, v: number, r: number, n = 20): Punkt[] =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, v + Math.sin((i / n) * Math.PI * 2) * r] as const);
const raute = (x: number, v: number, a: number, b: number): Punkt[] => [[x - a, v], [x, v - b], [x + a, v], [x, v + b]];
const VORN = Math.PI / 2;

const GARTEN: readonly Bahn[] = [
  {
    name: 'Zum Warmwerden', tipp: 'Zieh den Finger zurück und lass los.', par: 2,
    rand: eck(-1.1, -0.9, 1.1, 7.6), start: [0, 0], loch: [0, 6.6], sterne: [[0, 3.4]],
  },
  {
    name: 'Um die Ecke', tipp: 'Die schräge Bande lenkt den Ball um.', par: 2,
    rand: [[0.4, -0.9], [2.4, -0.9], [2.4, 4.6], [1.0, 6.0], [-2.6, 6.0], [-2.6, 4.0], [0.4, 4.0]],
    start: [1.4, 0], loch: [-1.8, 5.0], sterne: [[1.4, 2.6]],
  },
  {
    name: 'Der Fels im Weg', tipp: 'Links oder rechts vorbei, oder über die Bande.', par: 2,
    rand: eck(-1.6, -0.9, 1.6, 8.6), inseln: [raute(0, 4, 0.85, 1.1)],
    start: [0, 0], loch: [0, 7.4], sterne: [[-1.2, 4], [1.2, 4]],
  },
  {
    name: 'Buckelpiste', tipp: 'Zu sanft, und der Ball rollt zurück.', par: 2,
    rand: eck(-1.1, -0.9, 1.1, 9.4), start: [0, 0], loch: [0, 8.2], sterne: [[0.5, 5.6]],
    hoehen: [{ art: 'stufe', von: 1.8, bis: 3.4, hoch: 0.5 }, { art: 'stufe', von: 4.2, bis: 5.8, hoch: -0.5 }],
  },
  {
    name: 'Pilzwiese', tipp: 'Pilze federn den Ball weg.', par: 3,
    rand: [[-1, -0.9], [1, -0.9], [1, 1.4], [2.3, 2.6], [2.3, 7.4], [1.1, 9], [-1.1, 9], [-2.3, 7.4], [-2.3, 2.6], [-1, 1.4]],
    start: [0, 0], loch: [0, 8], sterne: [[-1.7, 5], [1.7, 5]],
    pilze: [[0, 3.6, 0.32], [-1.2, 5.1, 0.3], [1.2, 5.1, 0.3]],
  },
  {
    name: 'Die Windmühle', tipp: 'Warte, bis kein Flügel vor dem Tor ist.', par: 2,
    rand: eck(-1.4, -0.9, 1.4, 9.6), start: [0, 0], loch: [0, 8.4], sterne: [[0, 6.4]],
    muehle: { x: 0, v: 4.6, b: 2.8, dauer: 7 },
  },
];

const STRAND: readonly Bahn[] = [
  {
    name: 'Sandkiste', tipp: 'Im Sand bleibt der Ball fast stecken.', par: 2,
    rand: eck(-1.8, -0.9, 1.8, 9), start: [0, 0], loch: [0.9, 7.9], sterne: [[-1.3, 5.6], [0.95, 4.2]],
    flaechen: [teich('sand', -0.75, 3.1, 1.0), teich('sand', 0.1, 5.9, 0.85)],
  },
  {
    name: 'Der schmale Steg', tipp: 'Links und rechts ist Wasser.', par: 2,
    rand: [[-2.2, -0.9], [2.2, -0.9], [2.2, 8.9], [-2.2, 8.9]], start: [0, 0], loch: [0, 7.8], sterne: [[0, 4]],
    flaechen: [feld('wasser', -2.2, 2.6, -0.62, 5.6), feld('wasser', 0.62, 2.6, 2.2, 5.6)],
  },
  {
    name: 'Zickzack', tipp: 'Über die Banden geht es schneller.', par: 3,
    rand: eck(-1.9, -0.9, 1.9, 10.2), start: [-1, 0], loch: [1, 9.2], sterne: [[1.3, 2.9], [-1.3, 5.9]],
    inseln: [eck(-1.9, 1.9, 0.5, 2.15), eck(-0.5, 4.3, 1.9, 4.55), eck(-1.9, 6.9, 0.5, 7.15)],
  },
  {
    name: 'Sprung über den Bach', tipp: 'Mit Schwung über die Schanze.', par: 2,
    rand: eck(-1.3, -0.9, 1.3, 9.8), start: [0, 0], loch: [0, 8.6], sterne: [[0, 4.4]],
    hoehen: [{ art: 'schanze', x: 0, breite: 2.6, von: 1.7, bis: 3.5, hoch: 0.5 }],
    flaechen: [feld('wasser', -1.3, 3.55, 1.3, 5.2)],
  },
  {
    name: 'Strömung', tipp: 'Die Pfeile schieben den Ball mit.', par: 2,
    rand: [[-2.3, -0.9], [2.3, -0.9], [2.3, 9.4], [-2.3, 9.4]], start: [0, 0], loch: [-1.4, 8.3], sterne: [[1.6, 6.3], [-1.4, 4.4]],
    inseln: [eck(-0.5, 2.6, 0.5, 6.6)],
    flaechen: [feld('strom', 0.5, 2.6, 2.3, 5.4, VORN), feld('strom', -2.3, 3.4, -0.5, 5.4, -VORN), feld('strom', 0.9, 7.3, 2.3, 9.4, Math.PI)],
  },
  {
    name: 'Der Leuchtturm', tipp: 'Der Balken dreht sich um den Turm.', par: 3,
    rand: [[-0.9, -0.9], [0.9, -0.9], [0.9, 1.8], ...rund(0, 4.6, 2.8, 24).slice(19), ...rund(0, 4.6, 2.8, 24).slice(0, 5), [0.9, 7.35], [0.9, 9.6], [-0.9, 9.6], [-0.9, 7.35], ...rund(0, 4.6, 2.8, 24).slice(8, 17), [-0.9, 1.8]],
    start: [0, 0], loch: [0, 8.7], sterne: [[-2.1, 4.6], [2.1, 4.6]],
    inseln: [rund(0, 4.6, 0.6, 16)], dreher: [{ x: 0, v: 4.6, lang: 1.75, arme: 2, dauer: 6.5 }],
  },
];

const WINTER: readonly Bahn[] = [
  {
    name: 'Spiegelglatt', tipp: 'Auf Eis rollt der Ball ewig. Ganz sanft!', par: 2,
    rand: eck(-1.4, -0.9, 1.4, 9.2), start: [0, 0], loch: [0, 6.9], sterne: [[-0.9, 4.2], [0.9, 8.4]],
    flaechen: [feld('eis', -1.4, 1.4, 1.4, 6.1)],
  },
  {
    name: 'Eiskanal', tipp: 'Lass die Banden für dich arbeiten.', par: 3,
    rand: [[-2.4, -0.9], [-0.6, -0.9], [-0.6, 2.6], [1.6, 2.6], [2.5, 3.5], [2.5, 7.3], [1.6, 8.2], [-2.5, 8.2], [-2.5, 6.4], [0.7, 6.4], [0.7, 4.4], [-1.5, 4.4], [-2.4, 3.5]],
    start: [-1.5, 0], loch: [-1.7, 7.3], sterne: [[1.6, 5.4]],
    flaechen: [{ art: 'eis', form: { art: 'eck', punkte: [[-2.4, 1.4], [-0.6, 1.4], [-0.6, 2.6], [1.6, 2.6], [2.5, 3.5], [2.5, 7.3], [1.6, 8.2], [0.7, 8.2], [0.7, 4.4], [-1.5, 4.4], [-2.4, 3.5]] } }],
  },
  {
    name: 'Skischanze', tipp: 'Nimm Anlauf bergab.', par: 3,
    rand: eck(-1.3, -0.9, 1.3, 11.6), start: [0, 0], loch: [0, 10.4], sterne: [[0, 5.5]],
    hoehen: [{ art: 'stufe', von: 0.6, bis: 2.4, hoch: -0.6 }, { art: 'schanze', x: 0, breite: 2.6, von: 2.9, bis: 4.5, hoch: 0.55 }],
    flaechen: [feld('wasser', -1.3, 4.55, 1.3, 6.9)],
  },
  {
    name: 'Schneeschieber', tipp: 'Zwei Schieber, ein guter Moment.', par: 2,
    rand: eck(-1.8, -0.9, 1.8, 9.6), start: [0, 0], loch: [0, 8.6], sterne: [[-1.3, 4.4], [1.3, 4.4]],
    schieber: [
      { a: [-0.8, 3.1], b: [0.8, 3.1], lang: 1.5, dauer: 3.6, phase: 0 },
      { a: [0.8, 5.8], b: [-0.8, 5.8], lang: 1.5, dauer: 3.6, phase: 0.18 },
    ],
  },
  {
    name: 'Zwei Rohre', tipp: 'Nur ein Rohr führt ans Ziel.', par: 2,
    rand: eck(-2, -0.9, 2, 9.4), start: [0, 0], loch: [1.1, 8.3], sterne: [[-1.2, 2.3], [-1.1, 6.9]],
    inseln: [eck(-2, 4.2, 2, 5.2)],
    rohre: [{ von: [1.2, 3.4], nach: [-1.4, 0.4], richtung: 0 }, { von: [-1.2, 3.4], nach: [1.1, 5.6], richtung: VORN }],
  },
  {
    name: 'Der Gipfel', tipp: 'Das Loch liegt oben. Genau die richtige Kraft!', par: 3,
    rand: [[-0.9, -0.9], [0.9, -0.9], [0.9, 2.2], [2.3, 3.4], [2.3, 7.2], [1.2, 8.4], [-1.2, 8.4], [-2.3, 7.2], [-2.3, 3.4], [-0.9, 2.2]],
    start: [0, 0], loch: [0, 5.5], sterne: [[-1.7, 5.4], [1.7, 5.4]],
    hoehen: [{ art: 'huegel', x: 0, v: 5.5, r: 1.55, hoch: 0.42 }, { art: 'huegel', x: 0, v: 5.5, r: 0.42, hoch: -0.07 }],
  },
];

const NACHT: readonly Bahn[] = [
  {
    name: 'Der Trichter', tipp: 'Über den Rand, der Rest geht von allein.', par: 2,
    rand: [[-0.9, -0.9], [0.9, -0.9], [0.9, 2.2], [2.4, 3.6], [2.4, 7.4], [1.3, 8.6], [-1.3, 8.6], [-2.4, 7.4], [-2.4, 3.6], [-0.9, 2.2]],
    start: [0, 0], loch: [0, 5.6], sterne: [[-1.9, 5.6], [1.9, 5.6]],
    hoehen: [{ art: 'huegel', x: 0, v: 5.6, r: 2.0, hoch: 0.62 }, { art: 'huegel', x: 0, v: 5.6, r: 1.15, hoch: -0.86 }],
  },
  {
    name: 'Karussell', tipp: 'Warte auf die Lücke.', par: 3,
    rand: eck(-2, -0.9, 2, 11), start: [0, 0], loch: [0, 10], sterne: [[-1.4, 5.2], [1.4, 5.2]],
    dreher: [{ x: 0, v: 3.3, lang: 1.45, arme: 3, dauer: 7 }, { x: 0, v: 7, lang: 1.45, arme: 3, dauer: -7 }],
  },
  {
    name: 'Flipper', tipp: 'Einfach mal laufen lassen!', par: 3,
    rand: [[-1, -0.9], [1, -0.9], [2.3, 1.6], [2.3, 8.4], [0.9, 10.2], [-0.9, 10.2], [-2.3, 8.4], [-2.3, 1.6]],
    start: [0, 0], loch: [0, 9.2], sterne: [[-1.8, 3.4], [1.8, 5.2], [-1.8, 7]],
    pilze: [[-0.7, 2.7, 0.33], [0.9, 3.5, 0.33], [-0.5, 4.8, 0.33], [1.0, 6.2, 0.33], [-1.0, 6.5, 0.33], [0.1, 7.6, 0.33]],
  },
  {
    name: 'Doppelsprung', tipp: 'Zwei Schanzen, zwei Gräben.', par: 3,
    rand: eck(-1.3, -0.9, 1.3, 13.6), start: [0, 0], loch: [0, 12.5], sterne: [[0, 4.1], [0, 9.3]],
    hoehen: [{ art: 'schanze', x: 0, breite: 2.6, von: 1.6, bis: 3.2, hoch: 0.45 }, { art: 'schanze', x: 0, breite: 2.6, von: 6.7, bis: 8.3, hoch: 0.45 }],
    flaechen: [feld('wasser', -1.3, 3.25, 1.3, 4.7), feld('wasser', -1.3, 8.35, 1.3, 9.9)],
  },
  {
    name: 'Die Geistermühle', tipp: 'Die Strömung trägt dich durchs Tor.', par: 3,
    rand: eck(-1.7, -0.9, 1.7, 11.4), start: [0, 0], loch: [-0.9, 10.3], sterne: [[1.2, 2.6], [0, 8.3]],
    muehle: { x: 0, v: 5.4, b: 3.4, dauer: 6 },
    flaechen: [feld('strom', -0.5, 3, 0.5, 4.6, VORN), feld('wasser', 0.5, 7.9, 1.7, 9.4), teich('sand', -0.9, 8.4, 0.55)],
  },
  {
    name: 'Die große Tour', tipp: 'Alles auf einmal. Viel Glück!', par: 4,
    rand: [[0.3, -0.9], [2.5, -0.9], [2.5, 6.2], [1.7, 7], [-0.3, 7], [-0.3, 8.6], [1.7, 8.6], [2.5, 9.4], [2.5, 12.6], [-2.5, 12.6], [-2.5, 5.7], [-1.7, 4.9], [0.3, 4.9]],
    start: [1.4, 0], loch: [1.6, 11.6], sterne: [[1.4, 3.3], [-1.4, 7.4], [-1.6, 11.7]],
    hoehen: [{ art: 'schanze', x: 1.4, breite: 2.2, von: 1.2, bis: 2.5, hoch: 0.34 }],
    flaechen: [feld('wasser', 0.3, 2.55, 2.5, 3.6), feld('strom', -2.5, 7, -0.3, 8.4, VORN)],
    pilze: [[-0.2, 10.6, 0.34], [-1.3, 10.2, 0.3]],
    schieber: [{ a: [0.7, 10.6], b: [1.9, 10.6], lang: 0.7, dauer: 3.4, phase: 0 }],
  },
];

export const PLAETZE: readonly Platz[] = [
  { ort: 'garten', name: 'Blumengarten', bahnen: GARTEN },
  { ort: 'strand', name: 'Palmenstrand', bahnen: STRAND },
  { ort: 'winter', name: 'Winterwald', bahnen: WINTER },
  { ort: 'nacht', name: 'Zaubernacht', bahnen: NACHT },
];

/** Der Platz zu einer Levelnummer (ab 1); nach dem letzten geht es wieder von vorn los. */
export const platzNummer = (level: number): number => ((((level - 1) % PLAETZE.length) + PLAETZE.length) % PLAETZE.length) + 1;
export const platzVon = (level: number): Platz => PLAETZE[platzNummer(level) - 1]!;
