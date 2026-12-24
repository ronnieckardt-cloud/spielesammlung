import type { Ding } from './dinge';
import type { Haus } from './stadt';

/**
 * Häuser von innen — rein. Jeder Raum liegt weit östlich der Stadt in derselben Welt: Laufen, Klettern, Hängen und die Kamera benutzen
 * dort genau dieselben Regeln wie draußen, nur sind Regale, Emporen und Decken eben Wände. Gebaut ist nach dem Vorbild:
 *
 * - **Rokokosaal** der Herzogin Anna Amalia Bibliothek nach dem Grundriss der Klassik Stiftung: vier Fenster je Längsseite, dazwischen Regale,
 *   in der Mitte ein Oval aus sechs Regalen mit offenen Bögen, darüber eine Empore mit ovaler Öffnung, hinten die Treppe.
 * - **Goethes Wohnhaus**: breite Treppe, Gelber Saal, links und rechts die Zimmerflucht mit den Türen in einer Linie, über den Hof das
 *   Büstenzimmer, hinten zum Garten Arbeitszimmer, Bibliothek und Schlafkammer.
 *
 * Alles ist rund anderthalbmal so groß wie das Vorbild: Wer rennt und springt, braucht Platz, und die Kamera auch.
 */
export type RaumId = 'saal' | 'goethe';
/** Östlich davon ist man in einem Haus. */
export const INNEN_AB = 900;
export const drinnen = (x: number) => x > INNEN_AB;
type P2 = readonly [number, number];
export type Fenster = { /** Wand, in der es sitzt: Richtung nach draußen. */ nx: number; nz: number; x: number; z: number; b: number; y0: number; y1: number };
export type Tuer = { x: number; z: number; /** Läuft die Wand in x-Richtung, geht man in z hindurch. */ quer: boolean; b: number; h: number; y: number };
export type Zimmer = { id: string; name: string; x0: number; x1: number; z0: number; z1: number; y: number; h: number };
/** Ein Möbelstück: für die Bewegung ein Ding, fürs Bild ein Name. */
export type Moebel = Ding & { stueck: string; w: number };
export type Haustuer = { id: RaumId; haus: string; /** Davor auf der Straße. */ aussen: { x: number; z: number; blick: number }; /** Gleich hinter der Tür. */ innen: { x: number; y: number; z: number; blick: number } };

const MITTE: Readonly<Record<RaumId, P2>> = { saal: [1200, 0], goethe: [1200, 400] };
const waende: Haus[] = [];
const moebel: Moebel[] = [];
const kasten = (m: P2, x: number, z: number, b: number, t: number, y0: number, y1: number, w = 0): Haus => ({ x: m[0] + x, z: m[1] + z, b, t, c: Math.cos(w), s: Math.sin(w), nr: -1, y0, h: y1, hoch: y1, art: 'quader', dach: 'flach', ton: 0, ziegel: 0, ebenen: [], laden: false });

// ---------------------------------------------------------------- Rokokosaal
/** Boden der Empore, Unterseite, Decke, Scheitel über dem Oval. */
export const SAAL = { x0: -18, x1: 19.2, z: 9.8, empore: 5.6, unter: 5.1, decke: 10.6, scheitel: 12.2, wand: 0.6, /** Oval: halbe Breite, gerades Stück, Bogen am Ende. */ halb: 3.55, gerade: 6.8, bogen: 4.6, tief: 1.45, /** Treppenauge. */ treppe: 16.6 } as const;
/** Innenkante des Ovals: `t` läuft von 0 (Ende auf der Achse, +x) über π/2 bis π (−x). `aus` schiebt sie nach außen. */
export function oval(w: number, aus = 0): { x: number; z: number; nx: number; nz: number } {
  const [c, s] = [Math.cos(w), Math.sin(w)];
  const [a, b] = [SAAL.bogen, SAAL.halb];
  const l = Math.hypot(c / a, s / b);
  const [nx, nz] = [c / a / l, s / b / l];
  return { x: Math.sign(c || 1) * SAAL.gerade * (Math.abs(c) < 1e-9 ? 0 : 1) + a * c + nx * aus, z: b * s + nz * aus, nx, nz };
}
/** Winkel, bis zu dem die gebogenen Regale reichen; dahinter ist der offene Bogen auf der Achse. */
export const BOGEN_AB = 0.6;
export const FENSTER_X = [-14.4, -4.8, 4.8, 14.4] as const;
export const REGAL_X = [-9.6, 0, 9.6] as const;
{
  const m = MITTE.saal;
  const S = SAAL;
  const w = (x: number, z: number, b: number, t: number, y0: number, y1: number, d = 0) => { waende.push(kasten(m, x, z, b, t, y0, y1, d)); };
  const mx = (S.x0 + S.x1) / 2;
  const lang = S.x1 - S.x0;
  // Außen steht Mauerwerk in voller Tiefe: Wer aus zwei Regalen zugleich geschoben wird, soll nie auf der falschen Seite landen.
  for (const v of [-1, 1]) w(mx, v * (S.z + 3), lang + 12, 6, -1, 16);
  w(S.x0 - 3, 0, 6, S.z * 2, -1, 16); w(S.x1 + 3, 0, 6, S.z * 2, -1, 16);
  // Regale an den Außenwänden, unten und auf der Empore. Unten schließen sie mit dem Emporenboden ab.
  for (const v of [-1, 1]) for (const x of REGAL_X) for (const [y0, y1] of [[-1, S.empore], [S.empore, S.decke + 0.5]] as const) w(x, v * (S.z + 1.1), 5.8, 4, y0, y1);
  for (const v of [-1, 1]) { w(S.x0 - 1.2, v * 4.6, 4, 5.6, -1, S.empore); w(S.x0 - 1.2, v * 4.6, 4, 5.6, S.empore, S.decke + 0.5); }
  // Halbhohe freie Regale vor dem Eingang, hinten die Pfeilerreihe vor der Treppe
  for (const v of [-1, 1]) w(-14.8, v * 3.4, 0.8, 3, -1, 2.6);
  w(16.2, -1.2, 0.8, 8.8, -1, S.empore);
  // Das Oval: zwei gerade Regale und vier Viertelbögen
  for (const v of [-1, 1]) {
    w(0, v * (S.halb + S.tief / 2), 6.6, S.tief, -1, S.empore);
    for (const u of [-1, 1]) for (let i = 0; i < 4; i++) {
      const [a, b] = [BOGEN_AB + ((Math.PI / 2 - BOGEN_AB) * i) / 4, BOGEN_AB + ((Math.PI / 2 - BOGEN_AB) * (i + 1)) / 4];
      const [p, q] = [oval(a), oval(b)];
      const h = oval((a + b) / 2, S.tief / 2 - 0.05);
      w(u * h.x, v * h.z, Math.hypot(p.x - q.x, p.z - q.z) + 0.34, S.tief, -1, S.empore, Math.atan2(v * h.nz, u * h.nx) + Math.PI / 2);
    }
  }
  // Empore und Decke: dieselben Platten, nur hat die Empore ein Loch für die Treppe.
  for (const [y0, y1, loch] of [[S.unter, S.empore, true], [S.decke, 40, false]] as const) {
    // Die Platten reichen ein Stück ins Mauerwerk, sonst schöbe ihr Rand einen genau dort hinein.
    const rand = S.halb + S.tief - 0.1;
    const [z1, x0, x1] = [S.z + 4, S.x0 - 4, S.x1 + 4];
    const p = (a: number, c: number, b: number, d: number) => w((a + b) / 2, (c + d) / 2, b - a, d - c, y0, y1);
    p(x0, rand, S.treppe, z1); p(x0, -z1, S.treppe, -rand);
    const ende = S.gerade + S.bogen + 1;
    p(x0, -rand, -ende, rand); p(ende, -rand, S.treppe, rand);
    if (loch) { p(S.treppe, -1, x1, z1); p(S.treppe, -z1, x1, -7.2); } else p(S.treppe, -z1, x1, z1);
    for (const v of [-1, 1]) {
      w(0, v * (S.halb + 0.8), S.gerade * 2, 1.6, y0, y1);
      for (const u of [-1, 1]) for (let i = 0; i < 9; i++) { const [a, b] = [(Math.PI / 2) * (i / 9), (Math.PI / 2) * ((i + 1) / 9)]; const [p, q, h] = [oval(a), oval(b), oval((a + b) / 2, 1.6)]; w(u * h.x, v * h.z, Math.hypot(p.x - q.x, p.z - q.z) + 0.5, 3.2, y0, y1, Math.atan2(v * h.nz, u * h.nx) + Math.PI / 2); }
    }
  }
  w(0, 0, 26, 12, S.scheitel, 40);
}
const nr = () => 200000 + moebel.length;
/** `fest`: Büsten und Hohes lässt man stehen, darüber wird nicht geklettert. */
const stellen = (raum: RaumId, stueck: string, x: number, z: number, b: number, t: number, y0: number, hoch: number, w = 0, fest = false) => { const m = MITTE[raum]; moebel.push({ x: m[0] + x, z: m[1] + z, b, t, c: Math.cos(w), s: Math.sin(w), art: fest ? 'pfosten' : 'tisch', y0, y1: y0 + hoch, nr: nr(), ton: moebel.length % 7, haus: -1, stueck, w }); };
{
  const S = SAAL;
  const g = (stueck: string, x: number, z: number, b: number, t: number, y: number, h: number, w = 0, fest = false) => stellen('saal', stueck, x, z, b, t, y, h, w, fest);
  // Büsten auf weißen Sockeln vor den Regalen im Oval, genau wie im Saal
  for (const v of [-1, 1]) { for (const x of [-2.9, 2.9]) g('bueste', x, v * (S.halb - 0.36), 0.6, 0.6, 0, 2.3, v > 0 ? -Math.PI / 2 : Math.PI / 2, true); for (const u of [-1, 1]) { const q = oval(1.32, -0.4); g('bueste', u * q.x, v * q.z, 0.6, 0.6, 0, 2.3, Math.atan2(-v * q.nz, -u * q.nx), true); } }
  // Geländer: gerade Stücke und die beiden Bögen
  for (const v of [-1, 1]) { g('gelaender', 0, v * (S.halb + 0.16), S.gerade * 2, 0.3, S.empore, 0.95); for (const u of [-1, 1]) for (let i = 0; i < 9; i++) { const [a, b] = [(Math.PI / 2) * (i / 9), (Math.PI / 2) * ((i + 1) / 9)]; const [p, q, h] = [oval(a), oval(b), oval((a + b) / 2, 0.12)]; g('gelaender', u * h.x, v * h.z, Math.hypot(p.x - q.x, p.z - q.z) + 0.06, 0.3, S.empore, 0.95, Math.atan2(v * h.nz, u * h.nx) + Math.PI / 2); } }
  // Pfeiler auf der Empore tragen die Decke.
  for (const v of [-1, 1]) for (const u of [-1, 1]) { g('pfeiler', u * 3.6, v * (S.halb + 0.75), 0.55, 0.55, S.empore, 30, 0, true); g('pfeiler', u * 6.9, v * (S.halb + 0.75), 0.55, 0.55, S.empore, 30, 0, true); const q = oval(0.52, 0.75); g('pfeiler', u * q.x, v * q.z, 0.55, 0.55, S.empore, 30, Math.atan2(v * q.nz, u * q.nx), true); }
  // Treppe hinter der Pfeilerreihe; sie steigt nach −z.
  moebel.push({ x: MITTE.saal[0] + (S.treppe + S.x1) / 2, z: -2.2, b: 10, t: S.x1 - S.treppe, c: Math.cos(-Math.PI / 2), s: Math.sin(-Math.PI / 2), art: 'rampe', y0: 0, y1: S.empore, nr: nr(), ton: 0, haus: -1, stueck: 'treppe', w: -Math.PI / 2 });
  g('gelaender', S.treppe + 0.12, -4.1, 6.2, 0.24, S.empore, 0.95, Math.PI / 2); g('gelaender', (S.treppe + S.x1) / 2, -1.1, S.x1 - S.treppe, 0.24, S.empore, 0.95);
  // Zum Stöbern: Tresen am Eingang, Lesetische zwischen den Regalen, Leitern, Kisten auf der Empore
  g('tresen', -15.6, 7.4, 2.6, 0.9, 0, 1.05);
  g('lesetisch', -4.8, 7.6, 2.4, 1.2, 0, 0.82); g('lesetisch', 4.8, -7.6, 2.4, 1.2, 0, 0.82); g('globus', 12.8, 7.4, 1.1, 1.1, 0, 1.5, 0, true); g('globus', 12.8, -7.4, 1.1, 1.1, 0, 1.5, 0, true);
  g('lesetisch', -14, 7.4, 2.4, 1.2, S.empore, 0.82); g('lesetisch', 4.8, 7.6, 2.4, 1.2, S.empore, 0.82); g('buchkiste', -4.8, -7.8, 1.2, 0.8, S.empore, 0.7); g('buchkiste', -14.2, 0, 1.2, 0.8, S.empore, 0.7, 1.57);
  for (const v of [-1, 1]) g('bueste', 14.4, v * 3.2, 0.6, 0.6, S.empore, 2.3, Math.PI, true);
}

// ---------------------------------------------------------------- Goethes Wohnhaus
/** So hoch liegt der erste Stock über der Haustür. */
export const STOCK = 2.4;
const DICK = 0.4;
/** Die Türen der Zimmerflucht liegen alle in dieser Linie: Man sieht vom ersten bis zum letzten Zimmer. */
const FLUCHT = -5.2;
export const ZIMMER: readonly Zimmer[] = ([
  ['urbino', 'Urbinozimmer', -22, -14, -8, 0, STOCK, 4.2], ['juno', 'Junozimmer', -14, -4, -8, 0, STOCK, 4.2], ['gelb', 'Gelber Saal', -4, 4, -8, 0, STOCK, 4.2],
  ['decken', 'Deckenzimmer', 4, 10.4, -8, 0, STOCK, 4.2], ['majolika', 'Majolikazimmer', 10.4, 14.8, -8, 0, STOCK, 4.2], ['sammlung', 'Großes Sammlungszimmer', 14.8, 24, -8, 0, STOCK, 4.2],
  ['treppe', 'Treppenhaus', -9, 0.6, 0, 14, 0, 4.2 + STOCK], ['buesten', 'Büstenzimmer', 0.6, 5.6, 0, 9, STOCK, 4.2],
  ['garten', 'Gartenzimmer', 0.6, 7.6, 9, 16.4, STOCK, 3.6], ['arbeit', 'Goethes Arbeitszimmer', 7.6, 16, 9, 16.4, STOCK, 3.6], ['kammer', 'Goethes Schlafkammer', 16, 20.6, 9, 16.4, STOCK, 3.6],
  ['buecher', 'Goethes Bibliothek', 7.6, 20.6, 4.6, 9, STOCK, 3.6],
] as const).map(([id, name, x0, x1, z0, z1, y, h]) => ({ id, name, x0: 1200 + x0, x1: 1200 + x1, z0: 400 + z0, z1: 400 + z1, y, h }));
export const TUEREN: readonly Tuer[] = ([
  [-14, FLUCHT, false, 1.7], [-4, FLUCHT, false, 1.7], [4, FLUCHT, false, 1.7], [10.4, FLUCHT, false, 1.7], [14.8, FLUCHT, false, 1.7],
  [-2.2, 0, true, 1.9], [2.7, 0, true, 1.7], [3, 9, true, 1.7], [7.6, 10.4, false, 1.6], [16, 10.6, false, 1.5], [13, 9, true, 1.6],
] as const).map(([x, z, quer, b]) => ({ x: 1200 + x, z: 400 + z, quer, b, h: 2.95, y: STOCK }));
/** Fenster beider Häuser. Sie gehen nach Norden auf den Platz und nach Süden in den Garten. */
export const FENSTER: readonly Fenster[] = [
  ...FENSTER_X.flatMap((x) => [-1, 1].flatMap((v) => [[0.9, 4.5], [6.5, 9.7]].map(([y0, y1]): Fenster => ({ nx: 0, nz: v, x: 1200 + x, z: v * SAAL.z, b: 2.5, y0: y0!, y1: y1! })))),
  ...[-20.4, -18, -15.6, -12.2, -9, -5.8, -2, 2, 5.8, 8.6, 12.6, 16.6, 19.4, 22.2].map((x): Fenster => ({ nx: 0, nz: -1, x: 1200 + x, z: 392, b: 1.35, y0: STOCK + 0.75, y1: STOCK + 3.35 })),
  ...[4.1, 10, 13.6, 18.3].map((x): Fenster => ({ nx: 0, nz: 1, x: 1200 + x, z: 416.4, b: 1.25, y0: STOCK + 0.85, y1: STOCK + 2.95 })),
  { nx: 0, nz: 1, x: 1197.6, z: 414, b: 1.8, y0: STOCK + 0.6, y1: STOCK + 3.2 }, { nx: 1, nz: 0, x: 1205.6, z: 402.6, b: 1.5, y0: STOCK + 0.75, y1: STOCK + 3.3 }, { nx: 1, nz: 0, x: 1220.6, z: 406.8, b: 1.3, y0: STOCK + 0.9, y1: STOCK + 2.9 },
];
{
  const m = MITTE.goethe;
  const w = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => { waende.push(kasten(m, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1)); };
  const oben = STOCK + 4.2;
  /** Eine Wand mit ihren Türen; über jeder Tür bleibt der Sturz stehen. */
  const wand = (x0: number, z0: number, x1: number, z1: number) => {
    const quer = z0 === z1;
    const tueren = TUEREN.filter((t) => t.quer === quer && (quer ? Math.abs(t.z - 400 - z0) < 0.1 && t.x - 1200 > x0 && t.x - 1200 < x1 : Math.abs(t.x - 1200 - x0) < 0.1 && t.z - 400 > z0 && t.z - 400 < z1)).map((t) => ({ p: quer ? t.x - 1200 : t.z - 400, t })).sort((a, b) => a.p - b.p);
    const stueck = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.05) { if (quer) w(a, z0 - DICK / 2, b, z0 + DICK / 2, y0, y1); else w(x0 - DICK / 2, a, x0 + DICK / 2, b, y0, y1); } };
    let ab = quer ? x0 : z0;
    for (const { p, t } of tueren) { stueck(ab, p - t.b / 2, -1, 40); stueck(p - t.b / 2, p + t.b / 2, t.y + t.h, 40); ab = p + t.b / 2; }
    stueck(ab, quer ? x1 : z1, -1, 40);
  };
  // Nur Wände zwischen zwei Zimmern sind dünn.
  wand(-9, 0, 5.8, 0); for (const x of [-14, -4, 4, 10.4, 14.8]) wand(x, -8.2, x, 0);
  wand(0.6, 0, 0.6, 16.6); wand(0.6, 9, 7.6, 9); wand(7.6, 9, 7.6, 16.6); wand(16, 9, 16, 16.6); wand(7.6, 9, 20.8, 9);
  // Ringsum und in den Höfen massiv, aus demselben Grund wie im Saal: Eine dünne Außenwand schöbe jemanden, der in ihr steckt, ins Freie.
  for (const [a, b, c, d] of [[-30, -14, 32, -8], [-30, -8.4, -22, 22], [24, -8.4, 32, 22], [-30, -0.2, -9, 22], [5.6, -0.2, 32, 4.6], [5.6, 4.2, 7.6, 8.8], [20.6, 4.2, 32, 22], [-9.4, 14, 0.4, 22], [0.4, 16.4, 21, 22]] as const) w(a, b, c, d, -1, 40);
  // Fußboden des ersten Stocks; die Treppe steigt aus dem unteren Flur herauf.
  w(-22.2, -8.2, 24.2, 0, -1, STOCK); w(-9.2, 0, 0.6, 3.5, -1, STOCK); w(-5, 3.5, 0.6, 9.5, -1, STOCK); w(0.6, 0, 20.8, 16.6, -1, STOCK);
  // Decken
  w(-26, -12, 28, 0, oben, 40); w(-13, 0, 0.6, 18, oben, 40); w(0.6, 0, 7, 9, oben, 40); w(0.6, 9, 25, 20, STOCK + 3.6, 40); w(6, 1, 25, 9, STOCK + 3.6, 40);

  const g = (stueck: string, x: number, z: number, b: number, t: number, h: number, dreh = 0, fest = false, y: number = STOCK) => stellen('goethe', stueck, x, z, b, t, y, h, dreh, fest);
  const [N, S, O, W] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
  // Treppenhaus: Rampe, Geländer, Abgüsse in Bronze und Gips
  moebel.push({ x: m[0] - 6.9, z: m[1] + 6.5, b: 6, t: 3.8, c: 0, s: -1, art: 'rampe', y0: 0, y1: STOCK, nr: nr(), ton: 1, haus: -1, stueck: 'treppe', w: N });
  g('balustrade', -4.88, 6.5, 6, 0.24, 1, S); g('balustrade', -2.2, 9.38, 5.4, 0.24, 1);
  g('hund', -3.6, 11.4, 1.1, 0.6, 0.9, W, false, 0); g('ildefonso', -1.2, 7.6, 1.5, 1, 2.6, N, true); g('knabe', -8.3, 1.2, 0.8, 0.8, 2.6, O, true);
  g('truhe', -0.8, 12.9, 1.6, 0.8, 0.85, W, false, 0);
  // Gelber Saal: Esstisch, Stühle an den Wänden, Zeus und Antinous
  g('esstisch', 0.4, -2.7, 2.6, 1.3, 0.8); for (const [x, z, r] of [[-0.5, -1.65, N], [1.3, -1.65, N], [-0.5, -3.75, S], [1.3, -3.75, S]] as const) g('stuhl', x, z, 0.5, 0.5, 0.5, r);
  g('zeus', -3.3, -7.2, 0.8, 0.8, 2.5, O, true); g('antinous', 3.3, -7.2, 0.8, 0.8, 2.5, W, true); g('ofen', 3.4, -0.75, 0.9, 0.9, 2.6, 0, true);
  // Junozimmer, Stück für Stück nach dem Foto
  g('juno', -4.95, -7.15, 1.1, 1.1, 3, W, true); g('schrank', -4.75, -2.9, 1.3, 0.8, 1.75, S); g('fluegel', -6.9, -1.15, 3, 1.2, 0.95); g('rundtisch', -11.6, -2.7, 2, 2, 0.78); g('sofa', -11.7, -0.72, 2.6, 0.8, 0.5, W); for (const [x, z, r] of [[-10.3, -3.6, 2.5], [-13, -3.5, 0.6]] as const) g('stuhl', x, z, 0.5, 0.5, 0.5, r); g('hocker', -7.2, -2.25, 0.5, 0.5, 0.5);
  // Urbinozimmer: Herzog Francesco über dem Sofa, Tisch, Sammlungsschrank
  g('sofa', -18, -0.72, 2.6, 0.8, 0.5, W); g('rundtisch', -18, -2.6, 1.6, 1.6, 0.78); g('schrank', -21.45, -2.4, 1.6, 0.8, 1.75, N); g('bueste', -21.4, -7.3, 0.6, 0.6, 2.3, O, true); g('stuhl', -16.6, -3, 0.5, 0.5, 0.5, 2.8);
  // Deckenzimmer, Majolikazimmer, Sammlung
  g('grafik', 7.2, -0.7, 2.2, 0.8, 0.95, W); g('bueste', 5, -1, 0.6, 0.6, 2.3, N, true); g('stuhl', 9.4, -2.4, 0.5, 0.5, 0.5, 2); g('rundtisch', 7, -3, 1.4, 1.4, 0.78);
  g('majolika', 12.6, -0.6, 3, 0.6, 2.4, W, true); g('stuhl', 14, -2, 0.5, 0.5, 0.5, W);
  g('steine', 19.4, -0.75, 3.4, 0.9, 0.95, W); g('steine', 19.4, -3.4, 2.4, 1.2, 0.95); g('schrank', 23.5, -2.6, 1.8, 0.8, 1.75, S); g('bueste', 15.6, -1, 0.6, 0.6, 2.3, N, true); g('bueste', 23.4, -7.3, 0.6, 0.6, 2.3, W, true);
  // Büstenzimmer: Goethe und Schiller auf Sockeln beiderseits der Tür
  g('goethebueste', 1.35, 8.4, 0.62, 0.62, 2.4, N, true); g('schillerbueste', 4.9, 8.4, 0.62, 0.62, 2.4, N, true); g('bueste', 1.3, 4.6, 0.6, 0.6, 2.3, O, true); g('bueste', 5.1, 5.4, 0.6, 0.6, 2.3, W, true); g('torso', 3.1, 5, 0.7, 0.7, 2.5, N, true);
  // Gartenzimmer
  g('rundtisch', 4.4, 13.4, 1.5, 1.5, 0.78); g('stuhl', 5.7, 13.8, 0.5, 0.5, 0.5, 2.9); g('stuhl', 3.2, 12.9, 0.5, 0.5, 0.5, 0.2); g('truhe', 1.3, 13.2, 1.6, 0.8, 0.85, N);
  // Arbeitszimmer nach dem Foto: links der schräge Kasten mit den Schubladen, rechts das lange Pult, in der Mitte der ovale Tisch
  g('pultkasten', 15.35, 13.9, 2.8, 0.9, 1.25, S); g('langpult', 8.4, 13.7, 3.4, 1, 0.95, N); g('schreibtisch', 11.8, 12.9, 2.3, 1.3, 0.78);
  for (const [x, z, r] of [[11.8, 11.85, S], [10.3, 12.9, O], [13.3, 12.9, W], [11.8, 13.95, N]] as const) g('stuhl', x, z, 0.5, 0.5, 0.5, r); g('stehpult', 11.8, 15.9, 1.1, 0.6, 1.3, W);
  // Schlafkammer: Bett, Lehnstuhl, Tischchen
  g('bett', 19.5, 14.6, 2.1, 1.1, 0.6, S); g('lehnstuhl', 17.3, 15.2, 0.8, 0.8, 0.55, -0.9); g('nachttisch', 18.3, 15.8, 0.6, 0.6, 0.75);
  // Bibliothek: Regale dicht an dicht, dazwischen schmale Gänge
  for (const x of [9.2, 11.2, 14.9, 16.9, 18.9]) g('buecherregal', x, 6, 2.6, 0.55, 3, S, true);
}

export const INNENWAENDE: readonly Haus[] = waende;
export const MOEBEL: readonly Moebel[] = moebel;
export const HAUSTUEREN: readonly Haustuer[] = [
  { id: 'saal', haus: 'Anna-Amalia-Bibliothek', aussen: { x: 116.4, z: 44, blick: 0 }, innen: { x: 1200 - 16.6, y: 0, z: 0, blick: 0 } },
  { id: 'goethe', haus: 'Goethes Wohnhaus', aussen: { x: -52, z: 214, blick: Math.PI / 2 }, innen: { x: 1200 - 6.9, y: 0, z: 412.6, blick: -Math.PI / 2 } },
];
export const HAUSNAME: Readonly<Record<RaumId, string>> = { saal: 'Herzogin Anna Amalia Bibliothek', goethe: 'Goethes Wohnhaus' };
/** In welchem Haus man gerade ist. */
export const raumBei = (x: number, z: number): RaumId | null => (!drinnen(x) ? null : z < 200 ? 'saal' : 'goethe');
export const tuer = (id: RaumId) => HAUSTUEREN.find((t) => t.id === id)!;
/** Wo man nach dem Hindurchgehen steht: ein paar Schritte weiter, damit die Kamera zwischen Tür und Rücken passt. */
export function hinterDerTuer(id: RaumId, hinein: boolean): { x: number; y: number; z: number; blick: number } {
  const t = tuer(id);
  const blick = hinein ? t.innen.blick : t.aussen.blick + Math.PI;
  const o = hinein ? t.innen : { ...t.aussen, y: 0 };
  return { x: o.x + Math.cos(blick) * 1.8, y: o.y, z: o.z + Math.sin(blick) * 1.8, blick };
}
export function zimmerName(x: number, y: number, z: number): string {
  if (raumBei(x, z) === 'saal') return y > SAAL.empore - 0.6 ? 'Empore' : 'Rokokosaal';
  return ZIMMER.find((q) => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1)?.name ?? HAUSNAME.goethe;
}
type Ort3 = { x: number; y: number; z: number };
/** Der nächste Schritt zum Ziel: Liegt es in einem anderen Haus, führt der Weg erst durch die Tür. */
export function durchDieTuer(von: Ort3, ziel: Ort3): Ort3 {
  const [a, b] = [raumBei(von.x, von.z), raumBei(ziel.x, ziel.z)];
  if (a === b) return ziel;
  if (a) return { ...tuer(a).innen };
  const t = tuer(b!).aussen;
  return { x: t.x, y: 0, z: t.z };
}

// ---------------------------------------------------------------- Fundstücke
/** Zum Entdecken: Zu jedem Stück gehört ein Satz, und der stimmt. */
export type Schatz = Ort3 & { id: string; raum: RaumId; was: string; satz: string };
export const SCHAETZE: readonly Schatz[] = ([
  ['saal', 0, 0, 1, 'Das Oval', 'Der Saal ist ab 1761 in ein altes Renaissance-Schloss hineingebaut worden. Von außen ahnt man ihn nicht.'],
  ['saal', -14.8, -3.4, 3.6, 'Goethe, Chef der Bücher', 'Goethe hatte 35 Jahre lang die Aufsicht über diese Bibliothek. Wer ein Buch zu spät brachte, bekam Ärger.'],
  ['saal', 17.9, 7.6, 1, 'Die Lutherbibel', 'Beim Brand 2004 trug der Direktor eine Bibel von 1534 selbst aus dem brennenden Haus.'],
  ['saal', 0, 4.9, 6.6, 'Die Menschenkette', 'In der Brandnacht reichten Weimarer die Bücher von Hand zu Hand hinaus. Rund 50.000 Bände waren trotzdem verloren.'],
  ['saal', -14.2, 0, 7.3, 'Das grüne Schloss', 'Früher war dieses Haus ein Wohnschloss und hieß „Grünes Schloss“. 1766 zogen die Bücher ein.'],
  ['saal', 18, -8.6, 6.6, 'Fausts Sammlung', 'Hier steht eine der größten Faust-Sammlungen der Welt: rund 13.000 Bände über einen, der zu viel wissen wollte.'],
  ['goethe', -2.2, 1.3, 3.4, 'SALVE', '„Salve“ ist Latein und heißt: Sei gegrüßt! Goethe ließ es für seine Gäste auf die Schwelle setzen.'],
  ['goethe', -6.4, -7.1, 3.4, 'Die Riesin', 'Juno Ludovisi: der Abguss eines römischen Kopfes, fast so groß wie ein Mensch. Das ganze Zimmer heißt nach ihr.'],
  ['goethe', -8.9, -1.2, 3.4, 'Der Flügel', '1821 spielte hier Felix Mendelssohn für Goethe. Er war zwölf Jahre alt.'],
  ['goethe', 21.8, -5.2, 3.4, 'Steine, Steine, Steine', 'Goethe sammelte rund 18.000 Steine und Mineralien. Nach ihm heißt sogar eines: Goethit.'],
  ['goethe', 8.6, 11.4, 3.4, 'Hinten, wo es still ist', 'In dieses Zimmer durfte kaum jemand. Hier lief Goethe um den Tisch und sagte seinem Schreiber, was er schreiben sollte.'],
  ['goethe', 17, 10.2, 3.4, 'Die kleine Kammer', 'Vorn Marmor und Gemälde, hinten ein Bett und ein Lehnstuhl. In dieser Kammer starb Goethe 1832.'],
] as const).map(([raum, x, z, y, was, satz], i) => ({ id: `h-${i}`, raum, x: MITTE[raum][0] + x, y, z: MITTE[raum][1] + z, was, satz }));
/** Orte in einem Haus, vom Mittelpunkt aus gemessen. */
export const imRaum = (raum: RaumId, x: number, y: number, z: number): Ort3 => ({ x: MITTE[raum][0] + x, y, z: MITTE[raum][1] + z });
