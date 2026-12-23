/** Die vier Orte: nur Farben und Licht, keine Regeln. */
export type Ort = {
  name: string; boden: readonly [string, string]; umland: string; wasser: readonly [string, string]; rand: string;
  himmel: string; sonne: string; kraft: number; hemiOben: string; hemiUnten: string; hemi: number; spiegel: number; nacht: number;
};
export const ORTE_DATEN: readonly Ort[] = [
  { name: 'Spielwiese', boden: ['#8edb5a', '#7fcf4d'], umland: '#69bb3f', wasser: ['#35b8f0', '#8fe8ff'], rand: '#4c9a2e', himmel: '#a9e2ff', sonne: '#fff2d4', kraft: 2.9, hemiOben: '#dff3ff', hemiUnten: '#8fc46a', hemi: 0.95, spiegel: 0.55, nacht: 0 },
  { name: 'Sandstrand', boden: ['#ffe2a6', '#fbd891'], umland: '#f5cd83', wasser: ['#14b8c4', '#8ff5e8'], rand: '#d9a653', himmel: '#8fe3f5', sonne: '#ffe6bd', kraft: 3, hemiOben: '#e4faff', hemiUnten: '#f0c98a', hemi: 0.85, spiegel: 0.5, nacht: 0 },
  { name: 'Eisbahn', boden: ['#c3e8fb', '#a9dbf5'], umland: '#dcedf8', wasser: ['#1f7fd0', '#a9e6ff'], rand: '#8cc3e6', himmel: '#cfe8fb', sonne: '#fff8ee', kraft: 2.2, hemiOben: '#dceeff', hemiUnten: '#a8c8e8', hemi: 0.8, spiegel: 0.5, nacht: 0 },
  { name: 'Nachtjahrmarkt', boden: ['#4a3a86', '#3e3076'], umland: '#2a2158', wasser: ['#c026d3', '#ff9af5'], rand: '#1c1540', himmel: '#1a1442', sonne: '#c9c2ff', kraft: 1.5, hemiOben: '#a99cff', hemiUnten: '#ff7ad0', hemi: 1.15, spiegel: 0.5, nacht: 1 },
];
