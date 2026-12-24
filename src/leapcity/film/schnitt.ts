/**
 * Der Schnittplan des Vorspanns — rein. Geschnitten wird auf den Schlag der Musik (94 Schläge je Minute), Untertitel und Werkzeuge lesen denselben Plan.
 */
export const SCHLAG = 60 / 94;
export type Szene = { name: string; schlaege: number };
export const SZENEN: readonly Szene[] = [
  { name: 'zimmer', schlaege: 16 },
  { name: 'schloss', schlaege: 2 }, { name: 'jakob', schlaege: 2 }, { name: 'belvedere', schlaege: 2 }, { name: 'denkmal', schlaege: 4 },
  { name: 'flug', schlaege: 6 }, { name: 'frauentor', schlaege: 2 }, { name: 'rathausgasse', schlaege: 3 },
  { name: 'rad', schlaege: 3 }, { name: 'rad2', schlaege: 3 },
  { name: 'gang', schlaege: 4 }, { name: 'schluss', schlaege: 7 },
];
/** Beginn einer Szene in Schlägen. */
export const beginn = (name: string): number => { const i = SZENEN.findIndex((s) => s.name === name); return SZENEN.slice(0, Math.max(0, i)).reduce((n, s) => n + s.schlaege, 0); };
export const DAUER = SZENEN.reduce((n, s) => n + s.schlaege, 0) * SCHLAG;
/** Hier beginnt die Stadt. Wer schon gespielt hat, steigt an dieser Stelle ein. */
export const STADT_AB = beginn('schloss') * SCHLAG;

/** Untertitel in Schlägen: von, bis, Text. Sie stehen nicht im Bild, damit sie auf jedem Gerät scharf und am richtigen Platz sind. */
export const TEXTE: readonly { von: number; bis: number; text: string; titel?: true }[] = [
  { von: 0.8, bis: 5.2, text: 'Weimar. Ein Zimmer unterm Dach.' },
  { von: 6, bis: 9.4, text: 'Und wenn Schuhe Federn hätten?' },
  { von: 11.6, bis: 15.6, text: 'Flo hat eine Idee.' },
  { von: 16.2, bis: 21.8, text: 'Hier gingen einst die Dichter spazieren.' },
  { von: 22.4, bis: 25.6, text: 'Schön langsam.' },
  { von: 26.6, bis: 31.6, text: 'Flo springt.' },
  { von: 32.2, bis: 36.6, text: 'Über alles, was im Weg steht.' },
  { von: 37.2, bis: 42.6, text: 'Oder er fährt.' },
  { von: 43.2, bis: 46.8, text: 'Nicht allen gefällt das.' },
  { von: 48, bis: 60, text: 'Weimar gehört dir.', titel: true },
];
export const textBei = (sek: number) => TEXTE.find((q) => sek >= q.von * SCHLAG && sek < q.bis * SCHLAG) ?? null;
