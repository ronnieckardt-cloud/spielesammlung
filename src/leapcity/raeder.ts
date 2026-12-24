import type { RadWerte } from './rad';

/** Die Räder in Tildas Werkstatt — reine Daten. Eigene Marke, eigene Namen; jedes fährt sich anders. */
export type RadGewinn = 'geschichte' | 'null';
export type Radform = { /** Reifendurchmesser in Metern. */ rad: number; reifen: number; /** Radstand, Länge des Oberrohrs, Höhe des Lenkers. */ stand: number; hoch: number; sattel: number; feder: 0 | 1 | 2; art: 'trial' | 'dirt' | 'berg' | 'klapp'; speichen: number };
export type Radmodell = { id: string; name: string; text: string; preis?: number; fuer?: RadGewinn; werte: RadWerte; form: Radform; lack: string; bremse: string };
export const RAEDER: readonly Radmodell[] = [
  { id: 'twenty', name: 'LEAP Twenty', text: 'Zwanzig Zoll, orange Bremsen, kein Sattel zum Sitzen. Damit fängt alles an', werte: { tempo: 1, sprung: 1, wendig: 1, feder: 1, stufe: 0.34 }, form: { rad: 0.5, reifen: 0.055, stand: 0.99, hoch: 0.93, sattel: 0.5, feder: 0, art: 'trial', speichen: 32 }, lack: 'nacht', bremse: '#ff6a13' },
  { id: 'street24', name: 'LEAP Street 24', text: 'Größere Räder: schneller und ruhiger, nicht ganz so wendig', preis: 180, werte: { tempo: 1.12, sprung: 0.99, wendig: 0.92, feder: 1.12, stufe: 0.4 }, form: { rad: 0.6, reifen: 0.06, stand: 1.02, hoch: 0.97, sattel: 0.56, feder: 0, art: 'trial', speichen: 32 }, lack: 'eis', bremse: '#ff6a13' },
  { id: 'dirt', name: 'LEAP Dirt', text: 'Federgabel und breite Reifen. Verzeiht harte Landungen', preis: 360, werte: { tempo: 1.18, sprung: 1.03, wendig: 0.86, feder: 1.3, stufe: 0.42 }, form: { rad: 0.65, reifen: 0.066, stand: 1.06, hoch: 0.99, sattel: 0.6, feder: 1, art: 'dirt', speichen: 32 }, lack: 'moos', bremse: '#e8e4da' },
  { id: 'berg', name: 'LEAP Berg', text: 'Federung vorn und hinten. Das schnellste, vor allem bergab', preis: 560, werte: { tempo: 1.32, sprung: 0.98, wendig: 0.76, feder: 1.75, stufe: 0.55 }, form: { rad: 0.7, reifen: 0.07, stand: 1.17, hoch: 1.03, sattel: 0.66, feder: 2, art: 'berg', speichen: 32 }, lack: 'ziegel', bremse: '#2a2e33' },
  { id: 'klapp', name: 'Klapprad, Baujahr 76', text: 'Tildas altes Rad. Langsam, winzig und wendiger als alle anderen', fuer: 'geschichte', werte: { tempo: 0.86, sprung: 1.02, wendig: 1.35, feder: 0.95, stufe: 0.34 }, form: { rad: 0.5, reifen: 0.042, stand: 0.98, hoch: 0.96, sattel: 0.74, feder: 0, art: 'klapp', speichen: 28 }, lack: 'mandarine', bremse: '#c9ccd0' },
  { id: 'gold', name: 'Der goldene Floh', text: 'Springt höher als alle. Nur für Leute ohne einen einzigen Fuß', fuer: 'null', werte: { tempo: 1.1, sprung: 1.16, wendig: 1.2, feder: 1.2, stufe: 0.38 }, form: { rad: 0.5, reifen: 0.055, stand: 0.99, hoch: 0.93, sattel: 0.5, feder: 0, art: 'trial', speichen: 32 }, lack: 'gold', bremse: '#ff6a13' },
];
export type Lack = { id: string; name: string; farbe: string; zwei: string; preis?: number };
export const LACKE: readonly Lack[] = [
  { id: 'nacht', name: 'Nachtblau', farbe: '#16233a', zwei: '#ff6a13' }, { id: 'eis', name: 'Eisweiß', farbe: '#dfe7ea', zwei: '#1f8aa8' }, { id: 'moos', name: 'Moos', farbe: '#3f5b34', zwei: '#e8c34a' }, { id: 'ziegel', name: 'Ziegelrot', farbe: '#a63524', zwei: '#f2ead8' }, { id: 'mandarine', name: 'Mandarine', farbe: '#ee7a1c', zwei: '#fff3df' },
  { id: 'gingko', name: 'Ginkgogelb', farbe: '#e9b622', zwei: '#26323a', preis: 40 }, { id: 'lila', name: 'Flieder', farbe: '#7b5bb5', zwei: '#ffd34d', preis: 40 }, { id: 'ilm', name: 'Ilmgrün', farbe: '#138a78', zwei: '#f4f1e6', preis: 40 }, { id: 'pink', name: 'Himbeere', farbe: '#d43a72', zwei: '#1d2126', preis: 60 }, { id: 'chrom', name: 'Chrom', farbe: '#c9d0d6', zwei: '#1d2126', preis: 120 }, { id: 'gold', name: 'Gold', farbe: '#e0a92e', zwei: '#2a1c08', preis: 300 },
];
export type Helm = { id: string; name: string; farbe: string; zwei: string; preis?: number };
export const HELME: readonly Helm[] = [
  { id: 'schwarz', name: 'Matt schwarz', farbe: '#23272c', zwei: '#ff6a13' }, { id: 'weiss', name: 'Weiß', farbe: '#eef0ee', zwei: '#23272c' }, { id: 'orange', name: 'Signalorange', farbe: '#f26a1b', zwei: '#23272c', preis: 30 }, { id: 'petrol', name: 'Petrol', farbe: '#14707f', zwei: '#ffd34d', preis: 30 }, { id: 'violett', name: 'Violett', farbe: '#6a4bb0', zwei: '#9ef0c4', preis: 45 }, { id: 'gold', name: 'Goldhelm', farbe: '#dca426', zwei: '#fff4d2', preis: 200 },
];
export const modell = (id: string) => RAEDER.find((q) => q.id === id) ?? RAEDER[0]!;
export const lack = (id: string) => LACKE.find((q) => q.id === id) ?? LACKE[0]!;
export const helm = (id: string) => HELME.find((q) => q.id === id) ?? HELME[0]!;
