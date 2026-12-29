import type { Leib } from './anatomie';
import type { PersonId } from './personen';

/** Wer durch Weimar läuft — rein: Körperbau, Kleidung, Farben. Einwohner gibt es je Bauart in vielen Farben, Namen haben nur wenige. */
/** Kostüme, die der Stoff malt: 1 Goethe, 2 Schiller, 3 Herzogin, 4 Liszt, 5 Schürze, 6 offener Kittel, 7 Bomberjacke mit Hosenträgern, 8 Trainingsanzug, 9 Polizeijacke. */
export type Kostuem = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type Farben = { haut: string; oben: string; unten: string; schuh: string; haar: string; hut: string; ruck: string; zwei: string; muster: number };
export type Typ = { id: string; leib: Leib; groesse: number; kopf?: number; hut?: 'kappe' | 'muetze' | 'fischer'; ruck?: true; kost: Kostuem; farben: readonly Farben[]; extras?: Extra[] };
/** Kleinigkeiten, die an einem Knochen hängen. */
export type Extra = 'brille' | 'schleife' | 'stock' | 'buch' | 'zange' | 'eis' | 'faecher' | 'perlen' | 'rockweit' | 'noten' | 'handtasche' | 'kopftuch' | 'handy' | 'schluessel' | 'zylinder' | 'werkzeug' | 'goldkette' | 'bauchtasche' | 'iro' | 'maske' | 'gehoerschutz' | 'larve' | 'farbschuerze';
const L = (o: Partial<Leib>): Leib => ({ frau: false, breit: 1, bauch: 0, alter: 0, kind: 0, oben: 'hemd', unten: 'hose', haar: 'kurz', nase: 0, kinn: 0, wange: 0, saat: 1, ...o });
const HAUT = ['#efc8a6', '#e3b18a', '#d9a47c', '#b47a50', '#7d4f33', '#f2d2b6'];
const HAAR = ['#2a1d16', '#5b3a22', '#9a6a34', '#1b1a1c', '#c9a05c', '#7a3a1e', '#8f8a84'];
const OBEN = ['#b9543c', '#3f6a86', '#d9ccb0', '#4d6148', '#c99a3e', '#6b4a68', '#2e3a4a', '#8fae9b', '#a8a296', '#7a2f3a', '#e6e1d4', '#38546b'];
const HOSE = ['#2e3b50', '#4a4238', '#25282d', '#6b675c', '#7c5f42', '#46566a', '#8a8272'];
const SCHUH = ['#2a2420', '#e8e4da', '#5a3b26', '#3a3f45', '#8a5a38'];
const bunt = (n: number, saat: number, o: Partial<Farben> & { alt?: boolean } = {}): Farben[] => Array.from({ length: n }, (_, i) => { const q = (k: number, l: readonly string[]) => l[(i * k + saat * 3 + k) % l.length]!; return { haut: q(5, HAUT), oben: q(7, OBEN), unten: q(3, HOSE), schuh: q(2, SCHUH), haar: o.alt ? ['#cfcac2', '#a8a49e', '#e2ded6'][i % 3]! : q(4, HAAR), hut: q(5, OBEN), ruck: q(11, OBEN), zwei: q(1, OBEN), muster: [0, 0, 1, 0, 2, 0, 3, 0][(i + saat) % 8]!, ...o }; });

export const EINWOHNER: readonly Typ[] = [
  { id: 'mann', leib: L({ oben: 'hemd', haar: 'kurz', nase: 0.3, saat: 11 }), groesse: 1.02, kost: 0, farben: bunt(9, 1) },
  { id: 'frau', leib: L({ frau: true, breit: 0.92, oben: 'jacke', haar: 'lang', nase: -0.3, saat: 12 }), groesse: 0.95, kost: 0, farben: bunt(9, 2), extras: ['handtasche'] },
  { id: 'student', leib: L({ breit: 0.9, oben: 'hoodie', unten: 'weit', haar: 'locken', saat: 13 }), groesse: 1.03, ruck: true, kost: 0, farben: bunt(8, 3) },
  { id: 'kleid', leib: L({ frau: true, breit: 0.9, oben: 'kleid', haar: 'bob', nase: -0.4, saat: 14 }), groesse: 0.94, kost: 0, farben: bunt(9, 4) },
  { id: 'tourist', leib: L({ breit: 1.2, bauch: 0.8, alter: 0.4, oben: 'shirt', unten: 'kurz', haar: 'kurz', wange: 0.6, saat: 15 }), groesse: 1, hut: 'kappe', ruck: true, kost: 0, farben: bunt(7, 5) },
  { id: 'oma', leib: L({ frau: true, breit: 1.12, bauch: 0.4, alter: 0.9, oben: 'mantel', haar: 'dutt', wange: 0.4, saat: 16 }), groesse: 0.9, kost: 0, farben: bunt(6, 6, { alt: true }), extras: ['handtasche', 'brille'] },
  { id: 'opa', leib: L({ breit: 1.08, bauch: 0.7, alter: 1, oben: 'jacke', haar: 'glatze', nase: 0.7, saat: 17 }), groesse: 0.97, hut: 'fischer', kost: 0, farben: bunt(6, 7, { alt: true }), extras: ['stock'] },
  { id: 'junge', leib: L({ breit: 0.8, kind: 1, oben: 'shirt', unten: 'kurz', haar: 'locken', wange: 1, nase: -0.5, saat: 18 }), groesse: 0.78, kopf: 1.17, kost: 0, farben: bunt(7, 8) },
  { id: 'maedchen', leib: L({ frau: true, breit: 0.78, kind: 1, oben: 'longsleeve', unten: 'eng', haar: 'zopf', wange: 1, nase: -0.6, saat: 19 }), groesse: 0.76, kopf: 1.17, ruck: true, kost: 0, farben: bunt(7, 9) },
  { id: 'baerte', leib: L({ breit: 1.05, alter: 0.3, oben: 'longsleeve', haar: 'dutt', nase: 0.2, saat: 20 }), groesse: 1.05, kost: 0, farben: bunt(7, 10), extras: ['handy'] },
];
/**
 * Die Gegner. Man erkennt sie an Kleidung und Haltung, nie an Hautfarbe oder Herkunft: Jede Gruppe ist gemischt. Verbotene Zeichen trägt keiner.
 */
/** `niemand` kann aussehen wie jeder, siehe `gauner.ts`. `psst` ist der Anführer der Leute in Schwarz: lang, dünn, grau, mit Gehörschutz. Ihm ist alles zu laut. */
export type GanoveId = 'glatze' | 'punk' | 'autonom' | 'gangster' | 'psst' | 'niemand' | 'bluete';
/** Reihum hell und dunkel: Schon zwei nebeneinander sehen nie gleich aus. */
const GEMISCHT = ['#f2d2b6', '#8a5a3a', '#e3b18a', '#efc8a6', '#b47a50'];
const trupp = (n: number, saat: number, fest: Partial<Farben>, wechsel: Partial<Record<keyof Farben, readonly string[]>> = {}): Farben[] => bunt(n, saat, { muster: 0, ...fest }).map((f, i) => ({ ...f, ...Object.fromEntries(Object.entries({ haut: GEMISCHT, ...wechsel }).map(([k, l]) => [k, l[i % l.length]])) }));
export const GANOVEN: Readonly<Record<GanoveId, Typ>> = {
  glatze: { id: 'glatze', leib: L({ breit: 1.26, bauch: 0.25, oben: 'jacke', unten: 'eng', haar: 'glatze', nase: 0.4, kinn: 0.7, saat: 51 }), groesse: 1.05, kost: 7, farben: trupp(4, 21, { unten: '#54708f', schuh: '#3a1512', zwei: '#d9702a' }, { oben: ['#2f3a2c', '#1d1f24', '#4a2028', '#2c3646'] }) },
  punk: { id: 'punk', leib: L({ breit: 0.94, oben: 'jacke', unten: 'eng', haar: 'glatze', nase: 0.2, saat: 52 }), groesse: 1.02, kost: 0, farben: trupp(4, 22, { schuh: '#17181b' }, { oben: ['#1b1c20', '#2a2226', '#23282e', '#1b1c20'], unten: ['#8e2f3a', '#25282d', '#3f6a4a', '#4a4654'], haar: ['#38d66b', '#ff4fa0', '#ffb52e', '#4aa8ff'], zwei: ['#d8dcd8', '#e2c03c', '#d8dcd8', '#c8452e'] }), extras: ['iro'] },
  autonom: { id: 'autonom', leib: L({ breit: 0.98, oben: 'hoodie', unten: 'hose', haar: 'kurz', saat: 53 }), groesse: 1.03, hut: 'muetze', ruck: true, kost: 10, farben: trupp(4, 23, { oben: '#17181b', unten: '#1c1d21', schuh: '#111214', hut: '#141518', ruck: '#26282d', zwei: '#2a2c31' }), extras: ['maske'] },
  gangster: { id: 'gangster', leib: L({ breit: 1.04, oben: 'longsleeve', unten: 'hose', haar: 'kurz', kinn: 0.3, saat: 54 }), groesse: 1.03, hut: 'kappe', kost: 8, farben: trupp(5, 24, { schuh: '#eceae4', zwei: '#f2efe6' }, { oben: ['#1f2a44', '#8c1f2b', '#20242a', '#2e5a48', '#6d6f76'], unten: ['#1f2a44', '#8c1f2b', '#20242a', '#2e5a48', '#6d6f76'], hut: ['#f2efe6', '#17181b', '#8c1f2b', '#17181b', '#1f2a44'] }), extras: ['goldkette', 'bauchtasche'] },
  psst: { id: 'psst', leib: L({ breit: 0.86, alter: 0.4, oben: 'mantel', unten: 'eng', haar: 'kurz', nase: 0.7, kinn: 0.2, saat: 55 }), groesse: 1.13, kost: 0, farben: [{ haut: '#eac3a2', oben: '#4a4e58', unten: '#2b2d33', schuh: '#8d9096', haar: '#8f9096', hut: '#444444', ruck: '#444444', zwei: '#6d7280', muster: 0 }], extras: ['gehoerschutz'] },
  // Niemand trägt eine weiße Theaterlarve. Keiner kann hinterher sagen, wie er aussah.
  niemand: { id: 'niemand', leib: L({ breit: 0.96, oben: 'mantel', unten: 'hose', haar: 'kurz', saat: 56 }), groesse: 1.07, hut: 'fischer', kost: 0, farben: [{ haut: '#d9b08c', oben: '#5b3f7d', unten: '#26242e', schuh: '#1a191e', haar: '#2a2420', hut: '#3a2c52', ruck: '#444444', zwei: '#c98f2e', muster: 2 }], extras: ['larve'] },
  // Blüte malt, druckt und fälscht. Barett, Malerbrille und eine Schürze voller Farbe.
  bluete: { id: 'bluete', leib: L({ frau: true, breit: 0.94, alter: 0.2, oben: 'longsleeve', unten: 'hose', haar: 'bob', nase: 0.3, kinn: 0.2, saat: 57 }), groesse: 1.05, kost: 0, farben: [{ haut: '#d9a47c', oben: '#f4efe2', unten: '#3a3f5c', schuh: '#b0452e', haar: '#b03a6a', hut: '#444444', ruck: '#444444', zwei: '#24506a', muster: 1 }], extras: ['farbschuerze'] },
};
const F = (haut: string, oben: string, unten: string, schuh: string, haar: string, zwei: string, muster = 0, hut = '#444444', ruck = '#444444'): Farben[] => [{ haut, oben, unten, schuh, haar, hut, ruck, zwei, muster }];
export const DARSTELLER: Readonly<Record<PersonId | 'Kutscher' | 'Dachdecker', Typ>> = {
  Goethe: { id: 'Goethe', leib: L({ breit: 1.12, bauch: 0.45, alter: 0.7, oben: 'mantel', unten: 'eng', haar: 'zopf', nase: 0.8, kinn: 0.4, saat: 31 }), groesse: 1.03, kost: 1, farben: F('#e6b793', '#24477f', '#e2cfa0', '#1d1a19', '#b9b4aa', '#d9a92f'), extras: ['schleife'] },
  Schiller: { id: 'Schiller', leib: L({ breit: 0.86, alter: 0.25, oben: 'mantel', unten: 'eng', haar: 'lang', nase: 1, kinn: 0.3, saat: 32 }), groesse: 1.08, kost: 2, farben: F('#f0cdb0', '#3f5b43', '#cdbf9e', '#2a1c14', '#b0662f', '#f3ecdc'), extras: ['buch'] },
  'Anna Amalia': { id: 'Anna Amalia', leib: L({ frau: true, breit: 0.95, alter: 0.35, oben: 'kleid', haar: 'dutt', saat: 33 }), groesse: 0.97, kost: 3, farben: F('#f3d3ba', '#6e4a86', '#6e4a86', '#d9c9a4', '#d8d0c2', '#e2bf63'), extras: ['rockweit', 'perlen', 'faecher'] },
  Liszt: { id: 'Liszt', leib: L({ breit: 0.9, alter: 0.95, oben: 'mantel', unten: 'hose', haar: 'lang', nase: 0.9, kinn: 0.5, saat: 34 }), groesse: 1.06, kost: 4, farben: F('#ecc6a4', '#1c1c21', '#24242a', '#151314', '#e9e6de', '#f1ede2'), extras: ['noten'] },
  Rosi: { id: 'Rosi', leib: L({ frau: true, breit: 1.25, bauch: 0.6, alter: 0.5, oben: 'longsleeve', unten: 'hose', haar: 'dutt', wange: 0.9, saat: 35 }), groesse: 0.96, kost: 5, farben: F('#eab795', '#b8392c', '#3b3f4a', '#2b2622', '#8a4a26', '#f4efe2', 1), extras: ['zange', 'kopftuch'] },
  Elli: { id: 'Elli', leib: L({ frau: true, breit: 0.88, oben: 'shirt', unten: 'eng', haar: 'zopf', nase: -0.5, wange: 0.3, saat: 36 }), groesse: 0.95, hut: 'kappe', kost: 5, farben: F('#f0c9a8', '#f7f1e4', '#3f5468', '#f2efe6', '#c98f45', '#7fd0b8', 1, '#e8748a'), extras: ['eis'] },
  Mika: { id: 'Mika', leib: L({ breit: 0.92, oben: 'hoodie', unten: 'weit', haar: 'locken', saat: 37 }), groesse: 1.02, hut: 'muetze', kost: 0, farben: F('#a86f47', '#e0653a', '#c9b78f', '#f2efe6', '#1b1716', '#1f1f24', 0, '#ffd23f') },
  Tilda: { id: 'Tilda', leib: L({ frau: true, breit: 1.02, bauch: 0.2, alter: 0.95, oben: 'jacke', unten: 'hose', haar: 'dutt', saat: 38 }), groesse: 0.93, kost: 0, farben: F('#ecc3a2', '#5f7a4c', '#5c4a38', '#3a2a1e', '#dcd8d0', '#c99a3e', 2), extras: ['brille', 'schluessel'] },
  Kolja: { id: 'Kolja', leib: L({ breit: 1.22, bauch: 0.35, alter: 0.3, oben: 'shirt', unten: 'downhill', haar: 'kurz', kinn: 0.6, saat: 39 }), groesse: 1.07, hut: 'kappe', kost: 6, farben: F('#dba179', '#e8892a', '#4b4f56', '#5a3b26', '#5b3a22', '#ffd84a', 0, '#f2c230'), extras: ['werkzeug'] },
  Vera: { id: 'Vera', leib: L({ frau: true, breit: 0.88, alter: 0.9, oben: 'mantel', unten: 'hose', haar: 'bob', nase: 0.3, saat: 40 }), groesse: 0.96, kost: 6, farben: F('#e9c0a0', '#d9d6cc', '#2f3844', '#2a2624', '#b8b8be', '#35586e'), extras: ['brille'] },
  Brandt: { id: 'Brandt', leib: L({ frau: true, breit: 1, alter: 0.45, oben: 'jacke', unten: 'hose', haar: 'zopf', nase: 0.2, kinn: 0.2, saat: 43 }), groesse: 1.01, hut: 'kappe', kost: 9, farben: F('#b47a50', '#1d2c4a', '#22283a', '#17181b', '#1b1716', '#dfe6ea', 0, '#1d2c4a') },
  Wieland: { id: 'Wieland', leib: L({ breit: 1.02, bauch: 0.25, alter: 0.4, oben: 'mantel', unten: 'hose', haar: 'locken', nase: 0.3, kinn: -0.2, saat: 44 }), groesse: 1.04, kost: 0, farben: F('#efc8a6', '#a89a78', '#3c4048', '#4a3323', '#6a4a2c', '#8a7d5e', 2), extras: ['brille'] },
  // Tim hört man nur, gesehen wird er im Funkbild. Der Sammler rennt am Ende wirklich über die Dächer.
  Nele: { id: 'Nele', leib: L({ frau: true, breit: 0.94, oben: 'shirt', unten: 'hose', haar: 'bob', nase: -0.2, wange: 0.3, saat: 47 }), groesse: 0.98, hut: 'muetze', kost: 5, farben: F('#c98f68', '#e84f8a', '#33506a', '#f2c230', '#2a8fb0', '#e8e2d2', 1, '#f2b430') },
  Tim: { id: 'Tim', leib: L({ breit: 0.9, oben: 'hoodie', unten: 'weit', haar: 'kurz', saat: 46 }), groesse: 0.94, kost: 0, farben: F('#f0c9a8', '#2f7fb8', '#3f4a58', '#f2efe6', '#b5622d', '#22303a', 0, '#ffd23f') },
  Sammler: { id: 'Sammler', leib: L({ breit: 0.88, alter: 0.6, oben: 'mantel', unten: 'eng', haar: 'kurz', nase: 0.9, kinn: 0.5, saat: 47 }), groesse: 1.08, kost: 4, farben: F('#ecc6a4', '#4a2560', '#1f1b26', '#121114', '#2a2420', '#d9b04a'), extras: ['zylinder'] },
  Dachdecker: { id: 'Dachdecker', leib: L({ breit: 1.08, oben: 'jacke', unten: 'downhill', haar: 'kurz', kinn: 0.4, saat: 42 }), groesse: 1, hut: 'kappe', kost: 0, farben: [...F('#e3b18a', '#3a3f47', '#2b2e34', '#5a3b26', '#5b3a22', '#e8892a', 0, '#f2c230'), ...F('#b47a50', '#8a5a34', '#3a3f47', '#2a2420', '#1b1a1c', '#ffd84a', 0, '#f2c230'), ...F('#efc8a6', '#4d6148', '#4a4238', '#3a3f45', '#c9a05c', '#e8892a', 0, '#f2c230')], extras: ['werkzeug'] },
  Kutscher: { id: 'Kutscher', leib: L({ breit: 1.1, bauch: 0.5, alter: 0.6, oben: 'mantel', haar: 'kurz', nase: 0.5, saat: 41 }), groesse: 1, kost: 0, farben: F('#dda983', '#2c3a34', '#3a332b', '#1d1a19', '#a8a49e', '#c99a3e'), extras: ['zylinder'] },
};
