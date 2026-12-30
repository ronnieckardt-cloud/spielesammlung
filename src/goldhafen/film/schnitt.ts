/** Der Schnittplan des Vorspanns — rein. Geschnitten wird auf den Schlag des Goldhafen-Lieds, Untertitel und Werkzeuge lesen denselben Plan. */
export const SCHLAG = 60 / 116;
export type Szene = { name: string; schlaege: number };
export const SZENEN: readonly Szene[] = [
  { name: 'ankunft', schlaege: 8 }, { name: 'axt', schlaege: 4 }, { name: 'dorf', schlaege: 12 }, { name: 'hafen', schlaege: 4 }, { name: 'feld', schlaege: 4 },
  { name: 'zeiten', schlaege: 16 },
  { name: 'schloss', schlaege: 2 }, { name: 'riesenrad', schlaege: 2 }, { name: 'windrad', schlaege: 2 }, { name: 'sternenlift', schlaege: 2 },
  { name: 'schluss', schlaege: 8 },
];
/** Beginn einer Szene in Schlägen. */
export const beginn = (name: string): number => { const i = SZENEN.findIndex((s) => s.name === name); return SZENEN.slice(0, Math.max(0, i)).reduce((n, s) => n + s.schlaege, 0); };
export const SCHLAEGE = SZENEN.reduce((n, s) => n + s.schlaege, 0);
export const DAUER = SCHLAEGE * SCHLAG;

/** Untertitel in Schlägen: von, bis, Text. Sie stehen nicht im Bild, damit sie auf jedem Gerät scharf sind. */
export const TEXTE: readonly { von: number; bis: number; text: string; titel?: true }[] = [
  { von: 1, bis: 7.4, text: 'Eine Insel. Ein Schiff. Und viel Platz.' },
  { von: 8.3, bis: 11.7, text: 'Aus Bäumen werden Balken,' },
  { von: 12.3, bis: 17.6, text: 'aus Balken werden Häuser,' },
  { von: 18, bis: 23.6, text: 'aus Häusern wird eine Stadt.' },
  { von: 24.3, bis: 27.7, text: 'Schiffe bringen, was fehlt.' },
  { von: 28.3, bis: 31.7, text: 'Alle packen mit an.' },
  { von: 32.4, bis: 35.8, text: '1700' }, { von: 36, bis: 39.8, text: '1900' }, { von: 40, bis: 43.8, text: 'Heute' }, { von: 44, bis: 47.8, text: '2200' },
  { von: 48.2, bis: 55.8, text: 'Fünf Zeitalter. Fünf Wunderwerke.' },
  { von: 57, bis: 64, text: 'Bau die Stadt, von der man noch in 700 Jahren erzählt.', titel: true },
];
export const textBei = (sek: number) => TEXTE.find((q) => sek >= q.von * SCHLAG && sek < q.bis * SCHLAG) ?? null;
