import { HYDRANTEN, TRAMPOLIN } from './spass';
import type { Baum, Baumart, Flaeche, Haus, Kasten, Laterne, NpcPlatz, Sammelstueck, Seite, Sperre, Sperrenart, Zone } from './welt';

/**
 * Der Grundriss von Florianville — reine Daten.
 *
 * Eine Kreuzung, darum eine Ringstraße: vier Blöcke, jeder mit eigenem Gesicht (Gartenviertel, Markt, Park,
 * Rummelplatz), außen Rathaus, Hafen, Bolzplatz und Bahnhof. Von überall ist eine Landmarke zu sehen, denn die
 * Kamera schaut immer nach Norden: Hohes steht deshalb im Norden eines Blocks oder außerhalb des Rings, nie im
 * Süden, wo es die Sicht nähme.
 *
 * **Eng gebaut.** Auf einem Hochformat-Handy sieht man waagerecht nur rund 25 Grad. Häuser gehören dicht an die Straße.
 */

const FARBEN: readonly (readonly [string, string])[] = [
  ['#f0c25a', '#b4513f'], // Sonnengelb mit Ziegeldach
  ['#8ecbae', '#4b6f80'], // Mint mit Schiefer
  ['#e79a78', '#8a4a33'], // Terrakotta
  ['#a9c0e0', '#48608c'], // Taubenblau
  ['#e9afc4', '#8c4a60'], // Altrosa
  ['#c6d98f', '#6d6a3c'], // Lindgrün
  ['#f3e3c3', '#a85a3f'], // Creme
  ['#c9694f', '#4d4f5c'], // Backstein
];

function haus(x: number, z: number, breite: number, tiefe: number, geschosse: number, farbe: number, tuer: Seite, mehr: Partial<Haus> = {}): Haus {
  const [f, d] = FARBEN[farbe % FARBEN.length]!;
  return {
    x, z, breite, tiefe, geschosse, hoehe: 3.2 * geschosse, farbe: f, dachfarbe: d, tuer,
    wand: farbe === 7 ? 'ziegel' : 'putz', dach: 'sattel', ...mehr,
  };
}

const HAEUSER: readonly Haus[] = [
  // Die Kreuzung am Ahornweg: ein Haus je Ecke.
  haus(-11.5, -12.5, 9, 8, 2, 0, 's'),
  haus(11.5, -12.5, 9, 8, 2, 2, 's', { laden: 'brot' }),
  haus(-11.5, 12.5, 9, 8, 1, 4, 'n', { dach: 'walm' }),
  haus(11.5, 12.5, 9, 8, 2, 1, 'n'),
  // Nordost: Häuserzeile, dahinter der Markt.
  haus(21.8, -12.5, 8.5, 8, 3, 3, 's', { dach: 'giebel', laden: 'buch' }),
  haus(31.6, -12.5, 8.5, 8, 2, 7, 's'),
  haus(11.5, -23.5, 9, 7, 2, 5, 'w'),
  haus(11.5, -32.2, 9, 7, 3, 6, 'w', { dach: 'giebel' }),
  // Nordwest: Gartenviertel mit Kurts Werkstatt.
  haus(-31.6, -12.5, 8.5, 8, 1, 7, 's', { laden: 'werkstatt', dach: 'giebel' }),
  haus(-11.5, -23.5, 9, 7, 2, 3, 'o', { wand: 'holz' }),
  haus(-11.5, -32.2, 9, 7, 2, 2, 'o', { dach: 'walm' }),
  // Südwest und Südost: je ein Haus an der Achse, niedrig, damit man in Park und Rummel hineinsieht.
  haus(-11.5, 30, 9, 8, 1, 5, 'o', { wand: 'holz' }),
  haus(11.5, 30, 9, 8, 1, 6, 'w', { laden: 'eis', dach: 'walm' }),
  // Nördlich des Rings, links und rechts vom Rathaus.
  haus(-42, -56, 10, 9, 2, 1, 's'),
  haus(-31, -56, 10, 9, 3, 6, 's', { dach: 'giebel', laden: 'blume' }),
  haus(-20, -56, 10, 9, 2, 7, 's'),
  haus(20, -56, 10, 9, 3, 4, 's', { dach: 'giebel' }),
  haus(31, -56, 10, 9, 2, 0, 's', { laden: 'fisch' }),
  haus(42, -56, 10, 9, 3, 3, 's'),
  // Westlich des Rings.
  haus(-55, -36, 8, 9, 2, 4, 'o'),
  haus(-55, -25, 8, 9, 3, 0, 'o', { dach: 'giebel' }),
  haus(-55, -14, 8, 9, 2, 3, 'o', { wand: 'holz' }),
  haus(-55, 14, 8, 9, 2, 7, 'o'),
  haus(-55, 25, 8, 9, 2, 6, 'o', { dach: 'walm' }),
  haus(-55, 36, 8, 9, 1, 1, 'o'),
];

const sp = (art: Sperrenart, x: number, z: number, breite: number, tiefe: number, hoehe: number, mehr: Partial<Sperre> = {}): Sperre => ({ art, x, z, breite, tiefe, hoehe, ...mehr });
const zaun = (x: number, z: number, breite: number, tiefe: number) => sp('zaun', x, z, breite, tiefe, 1.1);
const hecke = (x: number, z: number, breite: number, tiefe: number) => sp('hecke', x, z, breite, tiefe, 1.7);
const kiste = (x: number, z: number, hoehe: number, seite = 1.6, farbe?: string) => sp('kiste', x, z, seite, seite, hoehe, { begehbar: true, ...(farbe ? { farbe } : {}) });
const bank = (x: number, z: number, quer = false) => sp('bank', x, z, quer ? 0.7 : 1.9, quer ? 1.9 : 0.7, 0.5);

const SPERREN: readonly Sperre[] = [
  // Vorgärten an der Kreuzung, je mit einer Lücke als Gartentor.
  zaun(-15.5, -6.6, 4, 0.4), zaun(-9, -6.6, 3, 0.4), zaun(15.5, -6.6, 4, 0.4), zaun(9, -6.6, 3, 0.4),
  zaun(-15.5, 6.6, 4, 0.4), zaun(-9, 6.6, 3, 0.4), zaun(15.5, 6.6, 4, 0.4), zaun(9, 6.6, 3, 0.4),
  // Mülltonnen: Von hier springt man an zwei Sterne.
  sp('tonnen', 7.3, -7.6, 2.2, 1.2, 1.3), sp('tonnen', -7.3, 7.6, 2.2, 1.2, 1.3),
  hecke(-19, -19, 0.7, 7), hecke(19, 19, 0.7, 7),

  // --- Markt ---
  sp('stand', 21.5, -33.5, 3.4, 2, 2.6, { farbe: '#e0523f' }),
  sp('stand', 27, -34, 3.4, 2, 2.6, { farbe: '#3f8f5f' }),
  sp('stand', 32.5, -33.5, 3.4, 2, 2.6, { farbe: '#e0a030' }),
  sp('brunnen', 27, -25.5, 4.4, 4.4, 0.75),
  bank(22.3, -25.5, true), bank(31.7, -25.5, true),
  kiste(34.8, -29.6, 0.9, 1.2), kiste(34.8, -28.2, 0.5, 1.2),

  // --- Gartenviertel: Baumhaus mit Kisten als Treppe ---
  sp('baumhaus', -28, -28.5, 3.6, 3.2, 3.6, { begehbar: true }),
  kiste(-28, -24.7, 1.2, 1.7), kiste(-25.4, -26, 2.4, 1.7),
  hecke(-35.6, -27, 0.7, 16), hecke(-24, -35.4, 12, 0.7),
  zaun(-24.5, -8, 5, 0.4), kiste(-25.9, -13, 0.9, 1.2, '#7b8794'), kiste(-26, -11.2, 0.5, 1.2, '#7b8794'),

  // --- Stadtpark: Hecke rundum, ein Tor im Osten (Struppi), eins im Norden ---
  hecke(-17.4, 10, 0.7, 5), hecke(-17.4, 28.6, 0.7, 14.6),
  hecke(-21.5, 7.4, 8, 0.7), hecke(-32.7, 7.4, 6, 0.7), hecke(-26.6, 35.4, 18.6, 0.7), hecke(-35.6, 21.4, 0.7, 28),
  sp('teich', -28, 25, 7, 5.4, 1.7), sp('teich', -28, 25, 5, 7, 1.7),
  sp('rutsche', -31.5, 13, 1.7, 1.7, 1.3, { begehbar: true }), sp('rutsche', -31.5, 15.4, 1.1, 3, 0.35),
  bank(-22.4, 21.5, true), bank(-28, 19.4), sp('findling', -22, 31.5, 2, 1.6, 0.9),

  // --- Zum Springen ---
  sp('trampolin', TRAMPOLIN.x, TRAMPOLIN.z, TRAMPOLIN.breite, TRAMPOLIN.breite, TRAMPOLIN.hoehe),
  ...HYDRANTEN.map((h) => sp('hydrant', h.x, h.z, 0.5, 0.5, 0.85)),
  // Tische vor dem Eisladen und am Markt.
  sp('tisch', 8.4, 26.4, 1, 1, 0.8, { farbe: '#e5588a' }), sp('tisch', 8.4, 33.4, 1, 1, 0.8, { farbe: '#3f8fd0' }), sp('tisch', 19.6, -27.4, 1, 1, 0.8, { farbe: '#e0a030' }),

  // --- Rummelplatz ---
  sp('rad', 27.5, 14.5, 9, 2.6, 4), sp('karussell', 24.5, 27.5, 6, 6, 3.4),
  sp('bude', 33, 22, 3, 2.4, 2.8, { farbe: '#e5588a' }), sp('bude', 33, 30.6, 3, 2.4, 2.8, { farbe: '#3f8fd0' }),
  kiste(20.4, 33.6, 1.1, 1.5, '#d2504a'), bank(29.3, 33.8),

  // --- Rathausplatz ---
  sp('rathaus', 0, -57.5, 20, 9, 9), bank(-8.5, -49.6), bank(8.5, -49.6),

  // --- Bahnhof ---
  sp('bahnhof', -56, 0, 7, 14, 4.6), bank(-50.4, -3.6, true), bank(-50.4, 3.6, true),

  // --- Hafen: Kaikante mit Durchlass zum Steg und zur Mole ---
  sp('wasser', 58.6, -48.5, 8, 27, 1.7), sp('wasser', 58.6, -9.6, 8, 32.8, 1.7), sp('wasser', 58.6, 36.6, 8, 50.8, 1.7),
  sp('turm', 58.6, -30.8, 4.2, 4.2, 12),
  kiste(51.4, -13, 1.2, 1.9, '#3f86a8'), kiste(51.4, -15, 2.4, 1.9, '#d9763f'), kiste(51.4, -17, 3.6, 1.9, '#c0453d'), kiste(53.2, -13.2, 0.7, 1.2),
  sp('bude', 51.6, 22, 2.8, 3.4, 2.8, { farbe: '#3f8fd0' }), bank(52, 2, true), bank(52, 30, true),

  // --- Bolzplatz ---
  sp('tor', -14.6, 55.6, 1.2, 0.3, 2.2), sp('tor', -14.6, 60, 1.2, 0.3, 2.2), sp('tor', -15.3, 57.8, 0.3, 4.6, 2.2),
  sp('tor', 14.6, 55.6, 1.2, 0.3, 2.2), sp('tor', 14.6, 60, 1.2, 0.3, 2.2), sp('tor', 15.3, 57.8, 0.3, 4.6, 2.2),
  bank(-5, 50), bank(5, 50),
];

const b = (x: number, z: number, groesse: number, art: Baumart = 'rund'): Baum => ({ x, z, groesse, art });
const BAEUME: readonly Baum[] = [
  b(-6.8, -9.9, 1), b(6.8, -17.8, 0.9), b(-6.8, 17.8, 1), b(6.8, 9.9, 1.05), b(-17.4, -9, 1.1), b(17.2, 9.6, 0.95),
  // Gartenviertel
  b(-28, -29.6, 1.75, 'breit'), b(-33.4, -21, 1, 'rund'), b(-21.4, -31.5, 1.05, 'rund'), b(-33.2, -33, 1.1, 'hoch'), b(-19.5, -25.6, 0.85),
  // Markt
  b(18.6, -21.4, 0.85), b(35, -21.4, 0.85), b(18.4, -29.6, 0.9, 'hoch'),
  // Park
  b(-20.6, 27.4, 1.2, 'breit'), b(-34, 32.6, 1.25, 'tanne'), b(-31.4, 33.6, 1, 'tanne'), b(-34.2, 19.8, 1.1), b(-21, 10.4, 1, 'rund'),
  b(-25.6, 11.2, 1.15, 'breit'), b(-34.2, 10, 0.95, 'hoch'), b(-24, 33.8, 1.05), b(-19.8, 34, 0.9, 'tanne'),
  // Rummel
  b(20.6, 10.4, 0.9), b(35, 10, 0.95), b(35, 35, 1, 'hoch'), b(19, 26, 0.9),
  // Rathausplatz, Hafen, Bahnhof
  b(-12.6, -51, 0.9, 'hoch'), b(12.6, -51, 0.9, 'hoch'), b(50.4, -40, 1), b(50.4, 12, 0.95), b(50.4, 40, 1.1),
  b(-50.8, 8, 0.85), b(-50.8, -8.4, 0.85),
  // Am Bolzplatz und in den Ecken des Rings
  b(-24, 52, 1.15, 'breit'), b(-33, 55, 1.2, 'tanne'), b(-41, 52, 1.1), b(24, 52, 1.05), b(33, 55, 1.2, 'breit'), b(42, 52, 1.1, 'tanne'),
  b(-20, 59.5, 1), b(21, 59.6, 1, 'hoch'),
];

const LATERNEN: readonly Laterne[] = [
  ...[-1, 1].flatMap((a) => [-1, 1].flatMap((c) => [
    { x: a * 5.1, z: c * 5.1 }, { x: a * 5.1, z: c * 20 }, { x: a * 5.1, z: c * 35.6 },
    { x: a * 20, z: c * 5.1 }, { x: a * 35.6, z: c * 5.1 }, { x: a * 36.9, z: c * 22 }, { x: a * 22, z: c * 36.9 },
    { x: a * 16, z: c * 47.1 }, { x: a * 34, z: c * 47.1 }, { x: a * 47.1, z: c * 16 },
  ])),
];

const st = (n: number, x: number, z: number, y = 1.1): Sammelstueck => ({ id: `st-${n}`, x, y, z });
/*
 * Nicht alle auf Augenhöhe an der Straße: Ein Stern, den man im Vorbeigehen mitnimmt, ist kein Fund.
 * Die Nummern stehen in gespeicherten Spielständen und bleiben deshalb, auch wenn ein Stern umzieht.
 */
const SAMMELSTUECKE: readonly Sammelstueck[] = [
  // Ahornweg
  st(1, 0, -10), st(2, -10, 0), st(3, 10, 0), st(4, 0, 12),
  st(7, 7.3, -7.6, 2.1), st(8, -7.3, 7.6, 2.1), st(13, 16.75, -12.5), st(14, -16.9, 15.4), st(15, 16.9, 15),
  // Gartenviertel
  st(5, -20.6, -14.6), st(9, -34.2, -34.2), st(16, -28, -28, 4.6), st(17, -25.4, -26, 3.5), st(18, -35.4, -17.6), st(19, -22, -20.5),
  // Markt
  st(10, 34.6, -18.6), st(20, 27, -25.5, 1.9), st(21, 24.2, -35.6), st(22, 17.6, -34.6), st(23, 34.8, -29.6, 2.1),
  // Park
  st(11, -20, 16.5), st(24, -31.5, 13, 2.4), st(25, -34.6, 27), st(26, -22, 31.5, 2.0), st(27, -30, 34.4), st(28, -24, 25),
  // Rummelplatz
  st(6, 20.4, 16), st(12, 34.6, 26.6), st(29, 27.5, 11), st(30, 20.4, 33.6, 2.2), st(31, 34.6, 17.6),
  // Hafen
  st(32, 51.4, -17, 4.7), st(33, 60.4, 9), st(34, 60.6, -33.6), st(35, 49.6, -57), st(36, 53.6, 59),
  // Rathausplatz und Norden
  st(37, -11.9, -56), st(38, 11.9, -56), st(39, -48.8, -59), st(40, 0, -51.4),
  // Bahnhof und Westen
  st(41, -60.8, 6.6), st(42, -60.6, -19.5), st(43, -60.6, 30.5),
  // Bolzplatz
  st(44, -14, 57.8), st(45, 14, 57.8), st(46, -36, 59.4), st(47, 38, 59.4), st(48, 0, 60.6),
  // Hoch hinaus: nur mit Trampolin, Fontäne oder Riesenrad
  st(49, 29.6, 22.6, 6.6), st(50, 49.4, -21, 5.6), st(51, 27.5, 14.5, 14.2),
  // Draußen auf dem Meer und auf der Möweninsel
  st(52, 72.5, 14), st(53, 100, 22), st(54, 108, -30), st(55, 84, -46), st(56, 74, -34),
  st(57, 82, -9.6), st(58, 98.4, -10), st(59, 90, 0.6), st(60, 91.5, -11, 3),
];

/** Kurts Werkzeug: genau dort, wohin die Gespräche zeigen — hinter den Hecken und am Rand vom Viertel. */
const WERKZEUGE_IN_DER_WELT: readonly Sammelstueck[] = [
  { id: 'wz-schluessel', x: -20.6, y: 0.7, z: -18.4 },
  { id: 'wz-zange', x: 20.6, y: 0.7, z: 21 },
  { id: 'wz-hammer', x: 0, y: 0.7, z: -19 },
];

const NPCS: readonly NpcPlatz[] = [
  { id: 'nachbarin', x: -9, z: -5.4, blick: Math.PI / 2 },
  { id: 'mechaniker', x: 9.2, z: -5.4, blick: Math.PI / 2 },
  { id: 'leo', x: 9.5, z: 5.4, blick: -Math.PI / 2 },
  { id: 'paula', x: -9.3, z: 5.3, blick: -Math.PI / 2 },
  { id: 'wilma', x: 27, z: -31.9, blick: Math.PI / 2 },
  { id: 'knut', x: 53, z: -25.2, blick: Math.PI / 2 },
  { id: 'mimi', x: 55.6, z: -29.4, blick: Math.PI / 2 },
  { id: 'emil', x: 0, z: 50.6, blick: Math.PI / 2 },
  { id: 'ada', x: 4.4, z: -51.4, blick: Math.PI / 2 },
  { id: 'pfiff', x: -25.6, z: 20.4, blick: Math.PI / 2 },
];

const fl = (art: Flaeche['art'], x: number, z: number, breite: number, tiefe: number): Flaeche => ({ art, x, z, breite, tiefe });
const FLAECHEN: readonly Flaeche[] = [
  fl('pflaster', 26.7, -27, 18.6, 18.6),
  fl('pflaster', 0, -50.5, 30, 5), fl('platten', -51.2, 0, 6.2, 18),
  fl('pflaster', 51.3, 0, 6.6, 124), fl('steg', 58, 9, 7, 4), fl('platten', 58, -30.6, 7, 9),
  fl('sand', 27, 22, 17.6, 27), fl('sand', -31.5, 14.4, 6, 6.6),
  // Parkwege
  fl('sand', -22, 15.2, 9, 2.2), fl('sand', -27.6, 11.4, 2.2, 8), fl('sand', -23.4, 23.6, 2, 15), fl('sand', -28, 30.6, 11, 2),
  fl('rasen', 0, 57.8, 32, 9.6),
];

export const WOHNVIERTEL: Zone = {
  id: 'wohnviertel',
  name: 'Florianville',
  grenze: 62,
  // An der Kreuzung, Blick nach Norden: Am Ende der Straße steht das Rathaus.
  spawn: { x: 0, z: 4, blick: -Math.PI / 2 },
  // Halb auf dem Gehweg geparkt: So steht er keinem im Weg (Fahrspur bis z = 3,1, Zaun ab 6,4).
  auto: { x: -12, z: 4.9, blick: 0 },
  haeuser: HAEUSER,
  sperren: SPERREN,
  baeume: BAEUME,
  laternen: LATERNEN,
  sammelstuecke: SAMMELSTUECKE,
  werkzeuge: WERKZEUGE_IN_DER_WELT,
  npcs: NPCS,
  flaechen: FLAECHEN,
};

/** Das Feld mit den beiden Toren. */
export const BOLZPLATZ: Kasten = { x: 0, z: 57.8, breite: 29.6, tiefe: 8, hoehe: 0 };
export const TOR_BREITE = 4.1;
