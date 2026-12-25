import { rng } from '../core/rng';
import { HAUSNAME, INNENWAENDE, drinnen, raumBei, zimmerName } from './raeume';

/**
 * Der Grundriss: eine kleine Altstadt nach dem Vorbild von Weimar — rein, ohne three.js.
 *
 * Plätze, Gassen und Wahrzeichen liegen zueinander wie dort, nur enger beieinander: Markt in der Mitte, Herderkirche im Norden,
 * Schloss im Nordosten, Theaterplatz im Westen, Frauenplan im Süden, die Ilm und der Park im Osten. Es ist kein Vermessungsplan.
 *
 * +x ist Osten, +z ist Süden. Ein Haus ist ein gedrehter Quader mit Dachflächen. Jede Dachfläche ist eine Ebene, das Dach das
 * Kleinste von allen: Damit stimmen Laufen, Rutschen, Strahlen und Bild überein, weil alle dieselben Ebenen lesen.
 */
export type Art = 'villa' | 'putz' | 'fachwerk' | 'klassik' | 'quader' | 'kirche' | 'bauhaus' | 'turm' | 'bruecke' | 'schuppen' | 'platte' | 'orangerie' | 'halle';
export type DachArt = 'sattel' | 'giebel' | 'walm' | 'mansard' | 'flach' | 'spitz' | 'haube' | 'pult';
/** Höhe = a + p · lx + q · lz, im eigenen Maß des Hauses. */
export type Ebene = readonly [number, number, number];
export type Kasten = { x: number; z: number; b: number; t: number; c: number; s: number };
export type Haus = Kasten & {
  nr: number; /** Unterkante, Traufe, höchster Punkt. */ y0: number; h: number; hoch: number;
  art: Art; dach: DachArt; ton: number; ziegel: number; ebenen: readonly Ebene[];
  /** Läden im Erdgeschoss, zur Seite +lz. */ laden: boolean; name?: string;
};
export type Ort2 = readonly [number, number];
export type Strasse = { name: string; p: readonly Ort2[]; b: number; art: 'pflaster' | 'asphalt' | 'weg'; reihe?: [number, number]; /** Welche Seite bebaut wird: 1 rechts, −1 links, 0 beide. */ seite?: 0 | 1 | -1; /** Freistehende Villen mit Gärten statt geschlossener Zeilen. */ villen?: true };
export type Platz = { name: string; x: number; z: number; r: number };

/** Die Altstadt: halbe Kantenlänge und Rand, bis zu dem sie bebaut ist. Alles darin ist genau so geblieben, als Weimar größer wurde. */
const ALT_RAND = 398;
/** Die ganze Karte. Im Norden der Bahnhof, im Westen Weimar-West, im Süden Belvedere. */
export const KARTE = { x0: -760, x1: 440, z0: -780, z1: 820 } as const;
/** So breit ist der Wald am Rand, in den man nicht hineinkommt. */
const SAUM = 42;
/** Meter bis zum Waldrand, innen positiv. */
export const zumRand = (x: number, z: number) => drinnen(x) ? 99 : Math.min(x - KARTE.x0, KARTE.x1 - x, z - KARTE.z0, KARTE.z1 - z) - SAUM;
export const imLand = (x: number, z: number): [number, number] => [Math.max(KARTE.x0 + SAUM, Math.min(KARTE.x1 - SAUM, x)), Math.max(KARTE.z0 + SAUM, Math.min(KARTE.z1 - SAUM, z))];
/** Liegt etwas in der alten Stadt? */
export const altstadt = (x: number, z: number, luft = 0) => Math.max(Math.abs(x), Math.abs(z)) < ALT_RAND + luft;

export const PLAETZE_ALT: readonly Platz[] = [
  { name: 'Markt', x: 0, z: 0, r: 29 }, { name: 'Herderplatz', x: -70, z: -160, r: 38 }, { name: 'Theaterplatz', x: -268, z: 0, r: 33 }, { name: 'Frauenplan', x: -35, z: 190, r: 25 },
  { name: 'Platz der Demokratie', x: 82, z: 48, r: 26 }, { name: 'Burgplatz', x: 98, z: -88, r: 21 }, { name: 'Goetheplatz', x: -285, z: -150, r: 30 }, { name: 'Schillerplatz', x: -52, z: 72, r: 13 }, { name: 'Jakobskirchhof', x: -120, z: -330, r: 26 }, { name: 'Wielandplatz', x: -135, z: 205, r: 19 },
];
export const PLAETZE_NEU: readonly Platz[] = [
  { name: 'Jakobsplan', x: -12, z: -284, r: 15 }, { name: 'Bahnhofsplatz', x: -240, z: -632, r: 27 }, { name: 'Straßburger Platz', x: -650, z: -240, r: 23 }, { name: 'Schlosshof Belvedere', x: 102, z: 668, r: 21 },
];
export const PLAETZE: readonly Platz[] = [...PLAETZE_ALT, ...PLAETZE_NEU];
export const STRASSEN_ALT: readonly Strasse[] = [
  { name: 'Kaufstraße', p: [[-14, -30], [-34, -72], [-52, -124]], b: 8, art: 'pflaster', reihe: [9, 13] },
  { name: 'Schlossgasse', p: [[26, -24], [58, -52], [88, -78]], b: 7.5, art: 'pflaster', reihe: [9, 13] },
  { name: 'Vorwerksgasse', p: [[-38, -164], [10, -150], [52, -122], [84, -98]], b: 7, art: 'pflaster', reihe: [7, 11] },
  { name: 'Jakobstraße', p: [[-78, -196], [-92, -262], [-112, -308]], b: 8, art: 'pflaster', reihe: [8, 12] },
  { name: 'Graben', p: [[-268, -176], [-190, -236], [-92, -262], [10, -246], [92, -214], [128, -196]], b: 12, art: 'asphalt', reihe: [10, 14] },
  { name: 'Geleitstraße', p: [[-106, -150], [-180, -142], [-256, -150]], b: 8, art: 'pflaster', reihe: [9, 13] },
  { name: 'Wielandstraße', p: [[-290, -120], [-280, -70], [-272, -32]], b: 11, art: 'asphalt', reihe: [11, 15] },
  { name: 'Rittergasse', p: [[-92, -126], [-128, -84], [-150, -40], [-158, -2]], b: 6, art: 'pflaster', reihe: [7, 11] },
  { name: 'Windischenstraße', p: [[-29, 8], [-92, 14], [-158, -2], [-236, -8]], b: 7.5, art: 'pflaster', reihe: [9, 13] },
  { name: 'Eisfeld', p: [[-34, -72], [-82, -60], [-128, -84]], b: 5.5, art: 'pflaster', reihe: [7, 10] },
  { name: 'Schillerstraße', p: [[-240, 20], [-196, 56], [-140, 78], [-64, 74]], b: 13, art: 'pflaster', reihe: [10, 14] },
  { name: 'Frauentorstraße', p: [[-6, 30], [-18, 66], [-28, 120], [-32, 164]], b: 8, art: 'pflaster', reihe: [9, 13] },
  { name: 'Schillerplatz', p: [[-40, 72], [-18, 66]], b: 7, art: 'pflaster' },
  { name: 'Brauhausgasse', p: [[-66, 86], [-88, 128], [-108, 168], [-124, 190]], b: 6, art: 'pflaster', reihe: [7, 10] },
  { name: 'Steubenstraße', p: [[-268, 34], [-240, 112], [-190, 172], [-152, 200]], b: 11, art: 'asphalt', reihe: [10, 14] },
  { name: 'Seifengasse', p: [[-10, 184], [40, 158], [92, 128]], b: 5.5, art: 'pflaster', reihe: [7, 10] },
  { name: 'Am Frauenplan', p: [[-116, 208], [-60, 196]], b: 9, art: 'pflaster', reihe: [9, 12] },
  { name: 'Kleine Teichgasse', p: [[28, 14], [58, 34]], b: 7, art: 'pflaster', reihe: [9, 12] },
  { name: 'Puschkinstraße', p: [[92, 24], [104, -20], [102, -68]], b: 8, art: 'pflaster', reihe: [9, 13], seite: -1 },
  { name: 'Ackerwand', p: [[88, 74], [92, 128], [86, 190], [78, 262], [84, 330], [92, 398]], b: 9, art: 'asphalt', reihe: [9, 13], seite: 1 },
  { name: 'Marienstraße', p: [[-26, 212], [-8, 250], [30, 282], [80, 296]], b: 8, art: 'asphalt', reihe: [9, 13] },
  { name: 'Humboldtstraße', p: [[-138, 224], [-146, 290], [-162, 398]], b: 9, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Amalienstraße', p: [[-146, 290], [-70, 306], [-8, 250]], b: 7, art: 'asphalt', reihe: [8, 12], villen: true },
  { name: 'Cranachstraße', p: [[-154, 344], [-90, 356], [-22, 352], [2, 398]], b: 8, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Lisztstraße', p: [[-190, 172], [-250, 214], [-320, 226], [-398, 218]], b: 8, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Prellerstraße', p: [[-320, 226], [-330, 160], [-318, 92]], b: 7, art: 'asphalt', reihe: [8, 11], villen: true },
  { name: 'Karl-Liebknecht-Straße', p: [[-286, -180], [-276, -240], [-250, -300], [-244, -398]], b: 11, art: 'asphalt', reihe: [11, 15] },
  { name: 'Coudraystraße', p: [[-310, -150], [-360, -136], [-398, -120]], b: 9, art: 'asphalt', reihe: [10, 14] },
  { name: 'Erfurter Straße', p: [[-256, 72], [-318, 92], [-398, 104]], b: 10, art: 'asphalt', reihe: [10, 14] },
  { name: 'Am Jakobskirchhof', p: [[-146, -330], [-200, -322], [-250, -300]], b: 7, art: 'pflaster', reihe: [8, 11] },
  { name: 'Friedensstraße', p: [[-92, -262], [-40, -312], [30, -330], [110, -320]], b: 8, art: 'asphalt', reihe: [8, 12] },
  { name: 'Kegelbrücke', p: [[128, -196], [170, -212], [238, -222], [300, -240], [398, -260]], b: 9, art: 'asphalt' },
  { name: 'Leibnizallee', p: [[118, -92], [168, -96], [212, -95], [262, -100], [316, -80], [398, -70]], b: 9, art: 'asphalt' },
  { name: 'Am Horn', p: [[316, -80], [352, 0], [356, 110], [366, 230], [360, 398]], b: 7, art: 'asphalt', reihe: [7, 10], villen: true },
  { name: 'Parkweg an der Ilm', p: [[108, 110], [150, 92], [176, 50], [172, -40], [186, -84]], b: 3.2, art: 'weg' },
  { name: 'Schlangenweg', p: [[100, 170], [150, 172], [178, 220], [168, 290], [186, 398]], b: 3.2, art: 'weg' },
  { name: 'Gartenhausweg', p: [[178, 150], [252, 152.4], [282, 170], [312, 218], [300, 300], [262, 398]], b: 3.2, art: 'weg' },
  { name: 'Wiesenweg', p: [[262, -100], [262, -20], [268, 60], [282, 170]], b: 3.2, art: 'weg' },
  { name: 'Belvederer Blick', p: [[82, 262], [130, 258], [168, 290]], b: 3, art: 'weg' },
];
/** Was dazukam, als die Karte wuchs: Norden bis zum Bahnhof, Westen bis Weimar-West, Süden bis Belvedere. */
export const STRASSEN_NEU: readonly Strasse[] = [
  { name: 'Gerberstraße', p: [[92, -214], [98, -262], [108, -320]], b: 6, art: 'pflaster', reihe: [8, 11] },
  { name: 'Carl-August-Allee', p: [[-244, -398], [-241, -450], [-240, -603]], b: 17, art: 'pflaster', reihe: [11, 15] },
  { name: 'Am Kirschberg', p: [[-248, -368], [-312, -388], [-372, -428], [-440, -474], [-520, -500]], b: 8, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Schwanseestraße', p: [[-398, -120], [-460, -138], [-524, -165], [-590, -205]], b: 9, art: 'asphalt', reihe: [9, 13], seite: -1 },
  { name: 'Prager Straße', p: [[-590, -205], [-640, -186], [-700, -184], [-760, -186]], b: 9, art: 'asphalt' },
  { name: 'Warschauer Straße', p: [[-590, -205], [-602, -280], [-594, -366], [-610, -430]], b: 8, art: 'asphalt' },
  { name: 'Budapester Straße', p: [[-602, -284], [-660, -290], [-712, -288]], b: 7, art: 'asphalt' },
  { name: 'Erfurter Landstraße', p: [[-398, 104], [-520, 110], [-640, 114], [-760, 116]], b: 10, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Hallenparkweg', p: [[-310, -196], [-332, -212], [-342, -250], [-372, -262], [-384, -232], [-366, -204], [-332, -212]], b: 3.2, art: 'weg' },
  { name: 'Am Schwanseebad', p: [[-460, -138], [-452, -168], [-420, -190]], b: 3.4, art: 'weg' },
  { name: 'Belvederer Allee', p: [[92, 398], [96, 470], [100, 560], [102, 646]], b: 10, art: 'asphalt', reihe: [10, 13], villen: true },
  { name: 'Berkaer Straße', p: [[-162, 398], [-158, 470], [-140, 560], [-150, 700], [-160, 820]], b: 9, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Freiherr-vom-Stein-Allee', p: [[-158, 470], [-80, 482], [6, 446], [2, 398]], b: 8, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Haeckelstraße', p: [[6, 446], [50, 476], [96, 470]], b: 7, art: 'asphalt', reihe: [9, 12], villen: true },
  { name: 'Possendorfer Straße', p: [[101, 596], [30, 604], [-72, 648], [-100, 722], [-108, 820]], b: 8, art: 'asphalt', reihe: [7, 10], villen: true },
  { name: 'Schlossparkweg', p: [[102, 740], [140, 762], [190, 740], [196, 670], [150, 640], [102, 646]], b: 3, art: 'weg' },
  // Keine Straße hört mehr im Grünen auf: Die alten Enden laufen weiter bis zur nächsten Straße oder bis in den Tunnel am Kartenrand.
  { name: 'Kegelbrücke', p: [[398, -260], [440, -266]], b: 9, art: 'asphalt' }, { name: 'Leibnizallee', p: [[398, -70], [440, -66]], b: 9, art: 'asphalt' }, { name: 'Am Horn', p: [[360, 398], [356, 600], [350, 820]], b: 7, art: 'asphalt' },
  { name: 'Lisztstraße', p: [[-398, 218], [-452, 182], [-470, 108]], b: 8, art: 'asphalt' }, { name: 'Am Kirschberg', p: [[-520, -500], [-592, -482], [-610, -430]], b: 8, art: 'asphalt' },
  { name: 'Schlangenweg', p: [[186, 398], [180, 520], [186, 640], [196, 670]], b: 3.2, art: 'weg' }, { name: 'Gartenhausweg', p: [[262, 398], [292, 450], [306, 590], [356, 600]], b: 3.2, art: 'weg' },
  { name: 'Orangerieweg', p: [[84, 664], [40, 676], [10, 664]], b: 3.2, art: 'weg' },
];
export const STRASSEN: readonly Strasse[] = [...STRASSEN_ALT, ...STRASSEN_NEU];
/** Runde der Pferdekutschen: Markt, Theaterplatz, Schillerstraße, Frauentorstraße. Hier steht nichts im Weg. */
export const KUTSCHWEG: readonly Ort2[] = [[-16, 11], [-32, 9.5], [-62, 11.5], [-92, 14], [-158, -2], [-226, -7], [-241, 0], [-241, 15], [-226, 30], [-196, 55], [-140, 78], [-64, 74], [-40, 72], [-24, 68], [-15, 56], [-9, 36], [-10, 20], [-16, 11]];
export const ILM: readonly Ort2[] = [[246, 880], [262, 700], [240, 580], [256, 460], [232, 330], [214, 250], [238, 152], [222, 60], [206, 0], [212, -95], [236, -180], [204, -290], [222, -460], [214, -620], [230, -820]];

export type Weg = { x: Float32Array; z: Float32Array; n: number; lang: number; /** Rundkurs der Kutschen, ohne Gegenverkehr. */ rund?: boolean };
/** Rundet einen Linienzug und tastet ihn meterweise ab. */
export function glaetten(p: readonly Ort2[], runden = 3): Weg {
  let l = p.map((q) => [q[0], q[1]] as [number, number]);
  for (let r = 0; r < runden; r++) { const n: [number, number][] = [l[0]!]; for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i]!, l[i + 1]!]; n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } n.push(l[l.length - 1]!); l = n; }
  const [x, z]: [number[], number[]] = [[], []];
  let rest = 0;
  for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i]!, l[i + 1]!]; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); while (rest < g) { x.push(a[0] + ((b[0] - a[0]) * rest) / g); z.push(a[1] + ((b[1] - a[1]) * rest) / g); rest += 1; } rest -= g; }
  return { x: Float32Array.from(x), z: Float32Array.from(z), n: x.length, lang: x.length - 1 };
}
const punkte = (name: string, um = false) => { const p = STRASSEN_ALT.find((q) => q.name === name)!.p; return um ? [...p].reverse() : [...p]; };
const strassePunkte = (name: string, um = false) => { const p = STRASSEN_NEU.find((q) => q.name === name)!.p; return um ? [...p].reverse() : [...p]; };
/** Die Fahrbahnen, um die herum die Altstadt gewachsen ist. Ihre Häuser stehen noch genauso. */
const WEGE_ALT: readonly Weg[] = [
  glaetten([[-244, -440], ...punkte('Karl-Liebknecht-Straße', true), [-286, -156], ...punkte('Graben'), ...punkte('Kegelbrücke').slice(1), [440, -266]]),
  glaetten([[-440, 106], ...punkte('Erfurter Straße', true), ...punkte('Steubenstraße').slice(1), [-138, 210], ...punkte('Humboldtstraße'), [-166, 440]]),
  glaetten([[96, 440], ...punkte('Ackerwand', true), [92, 40], ...punkte('Puschkinstraße'), ...punkte('Leibnizallee'), [440, -66]]),
  // Die Kutschen drehen ihre Runde durch die Fußgängerzone: Markt, Theaterplatz, Schillerstraße, Frauentorstraße.
  { ...glaetten(KUTSCHWEG), rund: true },
];
/** Drei Straßenzüge für Autos, jeder von Stadtrand zu Stadtrand. Sie kreuzen sich nicht, darum braucht es keine Ampel. */
export const WEGE: readonly Weg[] = [
  glaetten([[-800, -186], ...strassePunkte('Prager Straße', true), ...strassePunkte('Schwanseestraße', true).slice(1), ...punkte('Coudraystraße', true).slice(1), [-286, -156], ...punkte('Graben'), ...punkte('Kegelbrücke').slice(1), [440, -266], [482, -272]]),
  glaetten([[-800, 117], ...strassePunkte('Erfurter Landstraße', true), ...punkte('Erfurter Straße', true).slice(1), ...punkte('Steubenstraße').slice(1), [-138, 210], ...punkte('Humboldtstraße'), ...strassePunkte('Berkaer Straße').slice(1), [-164, 860]]),
  glaetten([[-112, 860], ...strassePunkte('Possendorfer Straße', true), [97, 540], [96, 470], ...punkte('Ackerwand', true), [92, 40], ...punkte('Puschkinstraße'), ...punkte('Leibnizallee'), [440, -66], [482, -62]]),
  WEGE_ALT[3]!,
];
export const ort = (w: Weg, s: number, quer: number, um = 1) => { const q = Math.max(0, Math.min(w.lang - 0.001, s)); const i = Math.floor(q); const t = q - i; const [ax, az, bx, bz] = [w.x[i]!, w.z[i]!, w.x[i + 1]!, w.z[i + 1]!]; const i0 = Math.max(0, i - 2); const i1 = Math.min(w.n - 1, i + 3); const [dx, dz] = [w.x[i1]! - w.x[i0]!, w.z[i1]! - w.z[i0]!]; const g = Math.hypot(dx, dz) || 1; return { x: ax + (bx - ax) * t - (dz / g) * quer * um, z: az + (bz - az) * t + (dx / g) * quer * um, blick: Math.atan2(dz * um, dx * um) }; };

/** Wie viel Platz an einer Stelle bis zur nächsten Fahrbahn bleibt, auf einen Meter genau. Hier stehen weder Häuser noch Bänke. */
const [BN, BM] = [KARTE.x1 - KARTE.x0 + 20, KARTE.z1 - KARTE.z0 + 20];
const bahnen = (wege: readonly Weg[]) => {
  const f = new Float32Array(BN * BM).fill(9);
  for (const g of wege) { const halb = g.rund ? 1.9 : 3.7; for (let i = 0; i < g.n; i++) for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const [x, z] = [Math.round(g.x[i]!) + a, Math.round(g.z[i]!) + b]; const [i0, j0] = [x - KARTE.x0 + 10, z - KARTE.z0 + 10]; if (i0 < 0 || j0 < 0 || i0 >= BN || j0 >= BM) continue; const q = j0 * BN + i0; f[q] = Math.min(f[q]!, Math.hypot(x - g.x[i]!, z - g.z[i]!) - halb); } }
  return (x: number, z: number) => { const [i, j] = [Math.round(x) - KARTE.x0 + 10, Math.round(z) - KARTE.z0 + 10]; return i < 0 || j < 0 || i >= BN || j >= BM ? 9 : f[j * BN + i]!; };
};
const bahnRandAlt = bahnen(WEGE_ALT);
export const bahnRand = bahnen(WEGE);
export const WASSER = -5.3;

/** Abstand zu einem Linienzug, und auf welcher Seite man steht (+ = rechts der Laufrichtung). */
export function abstand(p: readonly Ort2[], x: number, z: number): { d: number; seite: number; i: number; t: number } {
  let [best, seite, bi, bt] = [Infinity, 1, 0, 0];
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i]!; const [bx, bz] = p[i + 1]!;
    const [ux, uz, vx, vz] = [bx - ax, bz - az, x - ax, z - az];
    const t = Math.max(0, Math.min(1, (ux * vx + uz * vz) / (ux * ux + uz * uz)));
    const [qx, qz] = [vx - ux * t, vz - uz * t];
    const d = qx * qx + qz * qz;
    if (d < best) { best = d; seite = Math.sign(ux * vz - uz * vx) || 1; bi = i; bt = t; }
  }
  return { d: Math.sqrt(best), seite, i: bi, t: bt };
}
const glatt = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Teiche und Becken: flaches Wasser auf Höhe der Wiese. `rund` ist eine Ellipse, sonst ein Rechteck. */
export type Teich = { name: string; x: number; z: number; b: number; t: number; rund: boolean; /** Wasserspiegel und Tiefe darunter. */ y: number; tief: number };
export const TEICHE: readonly Teich[] = [
  { name: 'Hallenparkteich', x: -358, z: -234, b: 34, t: 40, rund: true, y: -0.35, tief: 3.6 }, { name: 'Schwanseebad', x: -470, z: -212, b: 50, t: 24, rund: false, y: -0.25, tief: 4.6 },
];
/** 0 am Ufer, 1 in der Mitte, negativ draußen. */
/** Das Ufer eines Teichs in Richtung `a`, als Anteil der Ellipse: mit Bucht und Landzunge, kein Teich ist rund. */
export const uferlinie = (a: number) => 0.76 + 0.13 * Math.sin(2 * a + 0.5) + 0.1 * Math.sin(3 * a + 2.2);
export const teichTiefe = (q: Teich, x: number, z: number) => (q.rund ? 1 - Math.hypot((x - q.x) / (q.b / 2), (z - q.z) / (q.t / 2)) / uferlinie(Math.atan2((z - q.z) / (q.t / 2), (x - q.x) / (q.b / 2))) : Math.min(1 - Math.abs(x - q.x) / (q.b / 2), 1 - Math.abs(z - q.z) / (q.t / 2)));
export const teichBei = (x: number, z: number, luft = 0): Teich | null => TEICHE.find((q) => Math.abs(x - q.x) < q.b / 2 + luft && Math.abs(z - q.z) < q.t / 2 + luft && (luft > 0 || teichTiefe(q, x, z) > 0)) ?? null;
/** Die drei Anhöhen rings um die alte Stadt: Belvedere, der Bahnhofsberg und Weimar-West. In der Altstadt sind sie genau null. */
export function anhoehe(x: number, z: number): number {
  return 27 * glatt(420, 640, z) * glatt(-260, -80, x) * (1 - glatt(176, 226, x)) + 23 * glatt(-404, -610, z) * glatt(-560, -380, x) * (1 - glatt(-90, 40, x)) + 8 * glatt(-520, -610, x) * (1 - glatt(-20, 80, z)) * glatt(-560, -470, z);
}
/** Straßendämme auf beiden Seiten der Ilm: Name, letzter Meter im Westen, erster im Osten. Das Ufer liegt tiefer als die Brücken; ohne Damm sackte die Fahrbahn vor und hinter der Brücke ab. */
const DAEMME: readonly (readonly [string, number, number])[] = [['Leibnizallee', 192, 236], ['Kegelbrücke', 216, 256]];
function damm(x: number, z: number, y: number): number {
  if (y > 0 || x < 110 || z > 0) return y;
  for (const [name, bis, ab] of DAEMME) { const d = abstand(STRASSEN_ALT.find((s) => s.name === name)!.p, x, z).d; if (d < 21) y += (0.06 - y) * (1 - glatt(7, 21, d)) * Math.max(glatt(ab - 4, ab, x), 1 - glatt(bis, bis + 4, x)); }
  return y;
}
/** Die Naturbrücke im Park liegt gut einen Meter über der Wiese: Zu beiden Seiten führt eine flache Rampe hinauf. */
function parkrampe(x: number, z: number, y: number): number {
  if (x < 170 || x > 300 || Math.abs(z - 156) > 30) return y;
  const { d } = abstand(STRASSEN_ALT.find((s) => s.name === 'Gartenhausweg')!.p, x, z);
  return y + Math.max(0, -3.42 - y) * (1 - glatt(4, 13, d)) * Math.max(glatt(244, 248, x), 1 - glatt(224, 228, x));
}
function gelaende(x: number, z: number): number {
  const mulde = teichBei(x, z, 0);
  return parkrampe(x, z, damm(x, z, ilmtal(x, z))) + anhoehe(x, z) - (mulde?.rund ? mulde.tief * glatt(0, 0.6, teichTiefe(mulde, x, z)) : 0);
}
function ilmtal(x: number, z: number): number {
  const { d, seite } = abstand(ILM, x, z);
  // Die Ilm fließt nach Norden: rechts von ihr liegt Osten.
  const ost = seite > 0;
  const bett = -4.6 - 2 * (1 - glatt(6.5, 11, d));
  if (ost) return bett + 4.6 * glatt(16, 90, d) + 9 * glatt(90, 230, d) + Math.sin(x * 0.05) * Math.cos(z * 0.043) * 0.7 * glatt(20, 70, d);
  // Am Schloss reicht die Stadt bis ans Ufer, im Park fällt die Wiese sanft ab.
  const [a, b] = [9 + 4 * glatt(-20, 60, z), 24 + 62 * glatt(-20, 80, z)];
  return bett + 4.6 * glatt(a, b, d);
}
/** Höhenraster, vier Meter weit: Bild und Bewegung lesen dasselbe. */
export const FELD = 4;
export const FN = (KARTE.x1 - KARTE.x0) / FELD + 1;
export const FM = (KARTE.z1 - KARTE.z0) / FELD + 1;
export const HOEHEN = (() => { const f = new Float32Array(FN * FM); for (let j = 0; j < FM; j++) for (let i = 0; i < FN; i++) f[j * FN + i] = gelaende(i * FELD + KARTE.x0, j * FELD + KARTE.z0); return f; })();
const BAD = TEICHE[1]!;
/** Der Boden im Schwimmbecken: im Westen kann man stehen, unter dem Sprungturm ist es tief. Senkrechte Wände, darum steht es nicht im Höhenraster. */
export const beckenBoden = (x: number): number => BAD.y - 1.35 - (BAD.tief - 1.35) * glatt(BAD.x - 6, BAD.x + 8, x);
export function grund(x: number, z: number): number {
  if (drinnen(x)) return 0;
  if (Math.abs(x - BAD.x) < BAD.b / 2 && Math.abs(z - BAD.z) < BAD.t / 2) return beckenBoden(x);
  const [u, v] = [Math.max(0, Math.min(FN - 1.001, (x - KARTE.x0) / FELD)), Math.max(0, Math.min(FM - 1.001, (z - KARTE.z0) / FELD))];
  const [i, j] = [u | 0, v | 0];
  const [a, b] = [u - i, v - j];
  const n = j * FN + i;
  return (HOEHEN[n]! * (1 - a) + HOEHEN[n + 1]! * a) * (1 - b) + (HOEHEN[n + FN]! * (1 - a) + HOEHEN[n + FN + 1]! * a) * b;
}
export const imWasser = (x: number, z: number) => grund(x, z) < WASSER || teichBei(x, z) !== null;
/** Steckt jemand auf dieser Höhe im Wasser? Die Ilm liegt tief, Teich und Schwimmbecken dicht unter der Wiese. */
export function untergetaucht(x: number, y: number, z: number): boolean { if (y > 0.2) return false; const q = teichBei(x, z); return q ? y < q.y - 0.35 : y < WASSER - 0.35 && grund(x, z) < WASSER; }

// --- Häuser ---
export const lokal = (k: Kasten, x: number, z: number): [number, number] => { const [dx, dz] = [x - k.x, z - k.z]; return [dx * k.c + dz * k.s, dz * k.c - dx * k.s]; };
export const welt = (k: Kasten, lx: number, lz: number): [number, number] => [k.x + lx * k.c - lz * k.s, k.z + lx * k.s + lz * k.c];
/** Dreht eine Richtung aus dem Haus in die Welt. */
export const richtung = (k: Kasten, lx: number, lz: number): [number, number] => [lx * k.c - lz * k.s, lx * k.s + lz * k.c];

function dachEbenen(art: DachArt, b: number, t: number, h: number, d: number): Ebene[] {
  const m = d / (t / 2);
  const n = d / (b / 2);
  switch (art) {
    case 'sattel': return [[h + d, 0, -m], [h + d, 0, m]];
    case 'giebel': return [[h + d, -n, 0], [h + d, n, 0]];
    case 'walm': { const k = d / (Math.min(b, t) / 2); return [[h + (k * t) / 2, 0, -k], [h + (k * t) / 2, 0, k], [h + (k * b) / 2, -k, 0], [h + (k * b) / 2, k, 0], [h + d, 0, 0]]; }
    case 'mansard': {
      // Unten steil, oben flach; die Ecken gewalmt.
      const [st, fl] = [2.6, (d * 0.4) / (Math.min(b, t) / 2 - (d * 0.6) / 2.6)];
      const an = h + d * 0.6 - fl * ((d * 0.6) / st);
      return [[h + (st * t) / 2, 0, -st], [h + (st * t) / 2, 0, st], [h + (st * b) / 2, -st, 0], [h + (st * b) / 2, st, 0], [an + (fl * t) / 2, 0, -fl], [an + (fl * t) / 2, 0, fl], [an + (fl * b) / 2, -fl, 0], [an + (fl * b) / 2, fl, 0]];
    }
    case 'spitz': { const [k, l] = [(d * 1.1) / (t / 2), (d * 1.1) / (b / 2)]; return [[h + d * 1.1, 0, -k], [h + d * 1.1, 0, k], [h + d * 1.1, -l, 0], [h + d * 1.1, l, 0], [h + d, 0, 0]]; }
    case 'haube': { const [r1, r2] = [t / 2, b / 2]; const st = 2.4; return [[h + st * r1, 0, -st], [h + st * r1, 0, st], [h + st * r2, -st, 0], [h + st * r2, st, 0], [h + d, 0, 0]]; }
    case 'pult': return [[h + d / 2, 0, -d / t]];
    case 'flach': return [];
  }
}
/** Höhe des Daches über einem Punkt im Maß des Hauses. */
export function dachHoehe(k: Haus, lx: number, lz: number): number {
  let y = Infinity;
  for (const e of k.ebenen) { const v = e[0] + e[1] * lx + e[2] * lz; if (v < y) y = v; }
  return y === Infinity ? k.h : y;
}
/** So weit steht das Dach vor der Wand, an den Seiten (±b) und vorn und hinten (±t). */
export const ueberstand = (h: Haus): [number, number] => (h.ebenen.length === 0 ? [0.14, 0.14] : h.art === 'turm' && h.dach !== 'spitz' ? [0.3, 0.3] : h.art === 'villa' || h.art === 'schuppen' || !!h.name ? [0.48, 0.48] : h.dach === 'giebel' ? [0.08, 0.34] : [0.08, 0.46]);
/** Steigung des Daches in der Welt: wie viele Meter es je Meter nach +x und +z hinaufgeht. */
export function dachNeigung(k: Haus, lx: number, lz: number): [number, number] {
  let y = Infinity; let e: Ebene | null = null;
  for (const q of k.ebenen) { const v = q[0] + q[1] * lx + q[2] * lz; if (v < y) { y = v; e = q; } }
  return e ? richtung(k, e[1], e[2]) : [0, 0];
}

type Bauplan = { x: number; z: number; b: number; t: number; w: number; h: number; d?: number; dach?: DachArt; art?: Art; ton?: number; ziegel?: number; laden?: boolean; name?: string; y0?: number };
const machen = (p: Bauplan, nr: number): Haus => {
  const [c, s] = [Math.cos(p.w), Math.sin(p.w)];
  const y = p.y0 ?? 0;
  const ebenen = dachEbenen(p.dach ?? 'sattel', p.b, p.t, y + p.h, p.d ?? 0);
  return { nr, x: p.x, z: p.z, b: p.b, t: p.t, c, s, y0: y, h: y + p.h, hoch: y + p.h + (p.dach === 'flach' ? 0 : p.d ?? 0), art: p.art ?? 'putz', dach: p.dach ?? 'sattel', ton: p.ton ?? 0, ziegel: p.ziegel ?? 0, ebenen, laden: p.laden ?? false, ...(p.name ? { name: p.name } : {}) };
};
/** Drehung, mit der die Vorderseite (+lz) in Richtung (fx, fz) schaut. */
const nach = (fx: number, fz: number) => Math.atan2(-fx, fz);
const [N, O, S, W] = [nach(0, -1), nach(1, 0), nach(0, 1), nach(-1, 0)];

/** Die Wahrzeichen, frei nachempfunden. */
const WAHR: Bauplan[] = [
  // Rathaus mit Uhrtürmchen, an der Westseite des Marktes
  { x: -44, z: -9, b: 31, t: 14, w: O, h: 13, d: 7.5, art: 'quader', ton: 0, name: 'Rathaus' }, { x: -38.8, z: -9, b: 8.5, t: 4, w: O, h: 16, d: 5, dach: 'giebel', art: 'quader', ton: 0, name: 'Rathaus' }, { x: -44, z: -9, b: 4, t: 4, w: O, h: 26, d: 7, dach: 'spitz', art: 'turm', ton: 0, name: 'Rathausturm' },
  // Cranachhaus und Stadthaus gegenüber
  { x: 42.6, z: -20, b: 10.4, t: 14, w: W, h: 12, d: 9.5, dach: 'giebel', art: 'klassik', ton: 5, laden: true, name: 'Cranachhaus' }, { x: 42.6, z: -9.5, b: 10.4, t: 14, w: W, h: 12, d: 9.5, dach: 'giebel', art: 'klassik', ton: 5, laden: true, name: 'Cranachhaus' },
  { x: 42.8, z: 7.6, b: 17, t: 14.5, w: W, h: 12.4, d: 11.5, dach: 'giebel', art: 'klassik', ton: 3, laden: true, name: 'Stadthaus' },
  { x: 7, z: 43, b: 27, t: 14, w: N, h: 13.6, d: 4.6, dach: 'walm', art: 'klassik', ton: 1, name: 'Hotel Elefant' },
  // Stadtkirche mit hohem Helm
  { x: -66, z: -164, b: 40, t: 20, w: S, h: 13.5, d: 14.5, art: 'kirche', ton: 0, ziegel: 1, name: 'Herderkirche' }, { x: -91, z: -164, b: 10.5, t: 10.5, w: S, h: 30, d: 32, dach: 'spitz', art: 'turm', ton: 1, ziegel: 1, name: 'Herderkirche' }, { x: -42.4, z: -164, b: 8, t: 13, w: S, h: 12, d: 8, dach: 'walm', art: 'kirche', ton: 0, ziegel: 1, name: 'Herderkirche' }, { x: -76, z: -151.5, b: 7, t: 5.5, w: S, h: 6, d: 4, dach: 'giebel', art: 'kirche', ton: 0, ziegel: 1, name: 'Herderkirche' },
  // Residenzschloss: drei Flügel um einen Hof, davor Torbau und Hausmannsturm
  { x: 150, z: -176, b: 74, t: 14, w: S, h: 18, d: 4.6, dach: 'walm', art: 'klassik', ton: 4, ziegel: 2, name: 'Stadtschloss' }, { x: 180, z: -140, b: 58, t: 14, w: W, h: 18, d: 4.6, dach: 'walm', art: 'klassik', ton: 4, ziegel: 2, name: 'Stadtschloss' }, { x: 120, z: -146, b: 46, t: 14, w: O, h: 18, d: 4.6, dach: 'walm', art: 'klassik', ton: 4, ziegel: 2, name: 'Stadtschloss' },
  { x: 122.5, z: -113.5, b: 17, t: 12, w: S, h: 11, d: 8, dach: 'sattel', art: 'quader', ton: 1, name: 'Bastille' }, { x: 136.4, z: -112.4, b: 10.4, t: 10.4, w: S, h: 34, d: 10, dach: 'haube', art: 'turm', ton: 2, ziegel: 3, name: 'Schlossturm' },
  // Deutsches Nationaltheater mit Säulenvorbau
  { x: -329, z: 0, b: 40, t: 42, w: O, h: 16.5, d: 4, dach: 'walm', art: 'klassik', ton: 6, ziegel: 2, name: 'Nationaltheater' }, { x: -305.4, z: 0, b: 27, t: 6, w: O, h: 17.6, d: 3.8, dach: 'giebel', art: 'klassik', ton: 6, ziegel: 2, name: 'Nationaltheater' }, { x: -341, z: 0, b: 25, t: 17, w: O, h: 26, d: 2.4, dach: 'walm', art: 'quader', ton: 3, ziegel: 2, name: 'Nationaltheater' },
  { x: -243, z: 47, b: 22, t: 12, w: nach(0.64, -0.77), h: 11, d: 6, dach: 'mansard', ton: 1, art: 'klassik', name: 'Wittumspalais' },
  // Goethes Wohnhaus am Frauenplan, Schillers Haus
  { x: -52, z: 222.6, b: 46, t: 13, w: N, h: 9.4, d: 6, dach: 'mansard', ton: 0, name: 'Goethes Wohnhaus' }, { x: -4.5, z: 226, b: 12, t: 12, w: N, h: 9, d: 7, ton: 7, laden: true, name: 'Zum Weißen Schwan' },
  { x: -152, z: 90.4, b: 16, t: 11, w: nach(0.366, -0.93), h: 9, d: 6, dach: 'mansard', ton: 1, name: 'Schillers Wohnhaus' },
  // Bibliothek mit Bücherturm, Fürstenhaus
  { x: 126, z: 44, b: 36, t: 15, w: W, h: 12.5, d: 6.4, dach: 'mansard', art: 'klassik', ton: 3, ziegel: 2, name: 'Anna-Amalia-Bibliothek' }, { x: 127, z: 70.5, b: 10.5, t: 10.5, w: W, h: 16, d: 9, dach: 'spitz', art: 'turm', ton: 1, ziegel: 2, name: 'Bücherturm' },
  { x: 64, z: 86, b: 38, t: 14, w: N, h: 13.4, d: 5, dach: 'walm', art: 'klassik', ton: 1, ziegel: 2, name: 'Musikhochschule' },
  { x: -319, z: -118, b: 13, t: 13, w: 0.4, h: 14, d: 9.5, dach: 'spitz', art: 'turm', ton: 1, ziegel: 0, name: 'Kasseturm' },
  { x: -118, z: -334, b: 28, t: 14, w: S, h: 9.5, d: 7, dach: 'walm', art: 'kirche', ton: 1, name: 'Jakobskirche' }, { x: -136.5, z: -334, b: 8.4, t: 8.4, w: S, h: 24, d: 8, dach: 'haube', art: 'turm', ton: 3, ziegel: 3, name: 'Jakobskirche' },
  { x: -216, z: -276, b: 27, t: 25, w: nach(-0.4, -0.92), h: 21, dach: 'flach', art: 'bauhaus', ton: 0, name: 'Bauhaus-Museum' },
  { x: 44, z: 326, b: 58, t: 14, w: nach(-0.16, -0.99), h: 13, d: 6, dach: 'mansard', art: 'bauhaus', ton: 1, ziegel: 0, name: 'Bauhaus-Universität' },
  // Neues Museum, Weimarhalle, Liszts Haus, Haus Am Horn
  { x: -206, z: -339, b: 46, t: 24, w: S, h: 15, d: 5, dach: 'walm', art: 'klassik', ton: 1, ziegel: 2, name: 'Neues Museum' }, { x: -206, z: -327, b: 13, t: 6, w: S, h: 17, d: 3.4, dach: 'giebel', art: 'klassik', ton: 1, ziegel: 2, name: 'Neues Museum' },
  { x: -208, z: -185, b: 40, t: 20, w: nach(0.3, 0.95), h: 11, dach: 'flach', art: 'bauhaus', ton: 1, name: 'Weimarhalle' },
  { x: 108, z: 306, b: 17, t: 11, w: W, h: 6.4, d: 5, ton: 0, ziegel: 1, name: 'Liszt-Haus' },
  { x: 334, z: 60, b: 13, t: 13, w: W, h: 3.6, dach: 'flach', art: 'bauhaus', ton: 0, name: 'Haus Am Horn', y0: gelaende(334, 60) }, { x: 334, z: 60, b: 6.4, t: 6.4, w: W, h: 5.2, dach: 'flach', art: 'bauhaus', ton: 0, name: 'Haus Am Horn', y0: gelaende(334, 60) },
  // Im Park
  { x: 326, z: 214, b: 12, t: 9.6, w: W, h: 5.8, d: 7.4, dach: 'walm', ton: 7, ziegel: 1, name: 'Goethes Gartenhaus', y0: gelaende(326, 214) }, { x: 142, z: 336, b: 10.5, t: 17, w: O, h: 6.6, d: 2.8, dach: 'giebel', art: 'klassik', ton: 1, ziegel: 2, name: 'Römisches Haus', y0: gelaende(142, 336) },
  { x: 132, z: 214, b: 8, t: 8, w: 0.3, h: 9, dach: 'flach', art: 'quader', ton: 2, name: 'Turmruine', y0: gelaende(132, 214) },
  { x: 214, z: -96.2, b: 46, t: 10.6, w: -0.045, h: 6, dach: 'flach', art: 'bruecke', ton: 0, name: 'Sternbrücke', y0: -5.9 }, { x: 236, z: -223, b: 44, t: 10.6, w: -0.21, h: 6, dach: 'flach', art: 'bruecke', ton: 1, name: 'Kegelbrücke', y0: -5.9 }, { x: 236, z: 152.8, b: 27, t: 4.8, w: 0.125, h: 3.6, dach: 'flach', art: 'bruecke', ton: 2, name: 'Naturbrücke', y0: -7 },
];

/** Wo der Boden unter einem Kasten am tiefsten liegt. */
const sohle = (x: number, z: number, b: number, t: number, w: number) => { const k = { x, z, b, t, c: Math.cos(w), s: Math.sin(w) }; return Math.min(grund(x, z), ...ecken(k).map(([a, c]) => grund(a, c))); };
type Neubau = Omit<Bauplan, 'y0'> & { /** Meter über dem Boden, für Aufbauten auf einem Dach. */ auf?: number };
/** Ein Plattenbau aus Weimar-West: Länge, Blickrichtung, Höhe. */
const platte = (x: number, z: number, b: number, w: number, h = 16.9, ton = 0): Neubau => ({ x, z, b, t: 11.4, w, h, dach: 'flach', art: 'platte', ton, name: h > 25 ? 'Hochhaus West' : 'Plattenbau' });
/** Die Orangerie: Glashäuser im Halbrund, nach Süden offen, an beiden Enden ein Kopfbau. */
const ORANGERIE = { x: -2, z: 716, r: 46 } as const;
const orangerie: Neubau[] = [-64, -40.5, -17, 17, 40.5, 64].flatMap((grad, i): Neubau[] => {
  const a = ((grad - 90) * Math.PI) / 180;
  const [x, z] = [ORANGERIE.x + Math.cos(a) * ORANGERIE.r, ORANGERIE.z + Math.sin(a) * ORANGERIE.r];
  return [{ x, z, b: 18.6, t: 8, w: nach(-Math.cos(a), -Math.sin(a)), h: 6.6, d: 3, dach: 'walm', art: 'orangerie', ton: i % 2, ziegel: 2, name: 'Orangerie' }];
});
/** Was beim Vergrößern dazukam. Manches steht mitten in der alten Stadt, dort weichen ihm ein paar namenlose Häuser. */
const WAHR_NEU: Neubau[] = [
  // Der Lange Jakob, das höchste Haus der Stadt, und gegenüber die riesige Halle, heute ein Einkaufszentrum
  { x: 52, z: -284, b: 40, t: 14, w: S, h: 44, dach: 'flach', art: 'platte', ton: 5, name: 'Langer Jakob' }, { x: 46, z: -284, b: 13, t: 8, w: S, h: 48.6, dach: 'flach', art: 'platte', ton: 5, name: 'Langer Jakob' },
  { x: 22, z: -391, b: 88, t: 44, w: S, h: 18, d: 5, dach: 'walm', art: 'halle', ton: 0, ziegel: 2, name: 'Atrium' }, { x: 22, z: -366, b: 32, t: 8, w: S, h: 20.4, dach: 'flach', art: 'halle', ton: 1, laden: true, name: 'Atrium' },
  // Das bunte Haus in der Gerberstraße
  { x: 113.4, z: -276, b: 17, t: 12.5, w: nach(-0.985, 0.17), h: 11.4, d: 6.4, dach: 'mansard', art: 'putz', ton: 8, ziegel: 0, name: 'Gerberhaus' },
  // Bahnhof
  { x: -240, z: -676, b: 32, t: 22, w: S, h: 14.5, d: 5.4, dach: 'walm', art: 'klassik', ton: 1, ziegel: 2, name: 'Hauptbahnhof' }, { x: -240, z: -662.6, b: 18, t: 6, w: S, h: 15.6, d: 4, dach: 'giebel', art: 'klassik', ton: 1, ziegel: 2, name: 'Hauptbahnhof' },
  { x: -275, z: -677, b: 38, t: 15, w: S, h: 9.4, d: 4, dach: 'walm', art: 'klassik', ton: 1, ziegel: 2, name: 'Hauptbahnhof' }, { x: -205, z: -677, b: 38, t: 15, w: S, h: 9.4, d: 4, dach: 'walm', art: 'klassik', ton: 1, ziegel: 2, name: 'Hauptbahnhof' },
  // Polizei am Kirschberg, oberhalb vom Hallenpark, und das Badehaus
  { x: -330, z: -376, b: 36, t: 13, w: nach(0.56, 0.83), h: 12.6, d: 5, dach: 'walm', art: 'klassik', ton: 4, ziegel: 1, name: 'Polizei' }, { x: -470, z: -190, b: 34, t: 7, w: N, h: 4.4, dach: 'flach', art: 'bauhaus', ton: 1, name: 'Schwanseebad' },
  // Weimar-West: Zeilen um Höfe, zwei Hochhäuser, die Kaufhalle und am Rand die Garagen
  platte(-670, -164, 66, N, 16.9, 0), platte(-627, -121, 52, O, 16.9, 1), platte(-706, -121, 52, W, 16.9, 2), platte(-667, -84, 46, N, 14.1, 3), platte(-690, -240, 46, O, 16.9, 2), platte(-656, -309, 62, S, 16.9, 1), platte(-652, -352, 58, S, 16.9, 0), platte(-656, -396, 58, N, 14.1, 3),
  platte(-560, -268, 52, W, 16.9, 0), platte(-556, -336, 54, W, 16.9, 2), platte(-568, -408, 50, W, 14.1, 1),
  { x: -703, z: -332, b: 23, t: 17, w: O, h: 33.8, dach: 'flach', art: 'platte', ton: 4, name: 'Hochhaus West' }, { x: -706, z: -392, b: 23, t: 17, w: O, h: 33.8, dach: 'flach', art: 'platte', ton: 4, name: 'Hochhaus West' },
  { x: -650, z: -205.4, b: 32, t: 13, w: N, h: 5.4, dach: 'flach', art: 'halle', ton: 2, laden: true, name: 'Kaufhalle' },
  { x: -520, z: -318, b: 46, t: 6.4, w: O, h: 3, dach: 'flach', art: 'schuppen', ton: 4, name: 'Garagenhof' }, { x: -495, z: -318, b: 46, t: 6.4, w: W, h: 3, dach: 'flach', art: 'schuppen', ton: 4, name: 'Garagenhof' }, { x: -507.5, z: -345, b: 24, t: 6.4, w: S, h: 3, dach: 'flach', art: 'schuppen', ton: 4, name: 'Garagenhof' },
  // Haus Hohe Pappeln, das Wohnhaus eines Baumeisters an der Allee
  { x: 74, z: 446, b: 17, t: 13, w: O, h: 6.4, d: 7.4, dach: 'mansard', art: 'quader', ton: 1, ziegel: 2, name: 'Haus Hohe Pappeln' },
  // Schloss Belvedere mit Kuppel, zwei Pavillons und Kavaliershäusern
  { x: 102, z: 706, b: 40, t: 19, w: N, h: 14, d: 6.4, dach: 'mansard', art: 'klassik', ton: 0, ziegel: 2, name: 'Schloss Belvedere' }, { x: 102, z: 706, b: 9, t: 9, w: N, h: 24.6, d: 8, dach: 'haube', art: 'turm', ton: 2, ziegel: 3, name: 'Belvedere-Kuppel' }, { x: 102, z: 696, b: 15, t: 5, w: N, h: 15, d: 4, dach: 'giebel', art: 'klassik', ton: 0, ziegel: 2, name: 'Schloss Belvedere' },
  { x: 72.5, z: 708, b: 19, t: 9, w: N, h: 7, d: 2.6, dach: 'walm', art: 'klassik', ton: 0, ziegel: 2, name: 'Schloss Belvedere' }, { x: 131.5, z: 708, b: 19, t: 9, w: N, h: 7, d: 2.6, dach: 'walm', art: 'klassik', ton: 0, ziegel: 2, name: 'Schloss Belvedere' },
  { x: 57, z: 708, b: 12, t: 12, w: N, h: 9.6, d: 7, dach: 'haube', art: 'klassik', ton: 0, ziegel: 3, name: 'Schloss Belvedere' }, { x: 147, z: 708, b: 12, t: 12, w: N, h: 9.6, d: 7, dach: 'haube', art: 'klassik', ton: 0, ziegel: 3, name: 'Schloss Belvedere' },
  { x: 68, z: 640, b: 21, t: 11, w: O, h: 6.8, d: 5.4, dach: 'mansard', art: 'klassik', ton: 0, ziegel: 0, name: 'Kavaliershaus' }, { x: 137, z: 668, b: 24, t: 11, w: W, h: 6.8, d: 5.4, dach: 'mansard', art: 'klassik', ton: 0, ziegel: 0, name: 'Kavaliershaus' },
  ...orangerie, { x: -2, z: 668, b: 13, t: 11, w: S, h: 8.6, d: 5.4, dach: 'mansard', art: 'klassik', ton: 0, ziegel: 0, name: 'Orangerie' }, { x: -53, z: 716, b: 10.5, t: 10.5, w: O, h: 8, d: 6, dach: 'haube', art: 'klassik', ton: 0, ziegel: 3, name: 'Orangerie' }, { x: 41.4, z: 725, b: 10.5, t: 10.5, w: W, h: 8, d: 6, dach: 'haube', art: 'klassik', ton: 0, ziegel: 3, name: 'Orangerie' },
];

const ecken = (k: Kasten, m = 0): [number, number][] => [welt(k, -k.b / 2 - m, -k.t / 2 - m), welt(k, k.b / 2 + m, -k.t / 2 - m), welt(k, k.b / 2 + m, k.t / 2 + m), welt(k, -k.b / 2 - m, k.t / 2 + m)];
/** Überschneiden sich zwei gedrehte Kästen? */
export function trifft(a: Kasten, b: Kasten, luft = 0): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.b, a.t) + Math.hypot(b.b, b.t)) / 2 + luft) return false;
  const [ea, eb] = [ecken(a), ecken(b)];
  for (const k of [a, b]) for (const [ax, az] of [[k.c, k.s], [-k.s, k.c]] as const) {
    let [a0, a1, b0, b1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of ea) { const v = x * ax + z * az; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const [x, z] of eb) { const v = x * ax + z * az; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 + luft <= b0 + 0.02 || b1 + luft <= a0 + 0.02) return false;
  }
  return true;
}
/** Häuser, über deren Dächer die Trial-Linien führen (`LINIENBAU`). Sie weichen nie. */
const LINIEN: ReadonlySet<number> = new Set([162, 163, 164, 169, 350, 351, 352, 353, 192, 193, 194, 195, 196, 263, 264, 265, 266]);
/** Freie Vorplätze: Mitte, Breite, Tiefe. Vor der großen Halle und vor der Orangerie steht nichts. */
export const VORPLATZ: readonly (readonly [number, number, number, number])[] = [[22, -346, 46, 30], [-2, 708, 60, 50]];
const ilmNah = (x: number, z: number) => abstand(ILM, x, z).d < 30;
function bauen(): Haus[] {
  const l: Haus[] = [];
  let nr = 0;
  for (const p of WAHR) l.push(machen(p, nr++));
  // Erst wächst die alte Stadt, mit ihren Straßen und Plätzen und denselben Zufallszahlen wie immer: Dort steht danach jedes Haus
  // am selben Fleck wie vor der Erweiterung, denn Parcours, Dachlinien und Sprungproben verlassen sich darauf.
  let neu = false;
  /** Nummern von Häusern, die einem Neubau gewichen sind. Neue Häuser ziehen dort zuerst ein, denn die Nummer ist der Platz in der Liste. */
  const leer: number[] = [];
  const dazu = (h: Haus) => { const n = leer.shift(); if (n === undefined) { l.push(h); nr++; } else l[n] = { ...h, nr: n }; };
  const frei = (k: Kasten, luft: number, eigen: Strasse | null) => {
    const rand = ecken(k); for (let i = 0; i < 4; i++) { const [a, b] = [rand[i]!, rand[(i + 1) % 4]!]; rand.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
    rand.push([k.x, k.z]);
    if (neu ? rand.some(([x, z]) => zumRand(x, z) < 6 || (altstadt(x, z, -8) && !eigen) || teichBei(x, z, 6) || ilmNah(x, z)) : rand.some(([x, z]) => !altstadt(x, z, -6) || grund(x, z) < -0.5)) return false;
    if (rand.some(([x, z]) => Math.abs(grund(x, z) - grund(k.x, k.z)) > 1.6 || (neu ? bahnRand : bahnRandAlt)(x, z) < 0.3)) return false;
    for (const s of neu ? STRASSEN : STRASSEN_ALT) { const m = s.b / 2 + (s === eigen ? 0.6 : s.art === 'weg' ? 2 : 1.6); if (rand.some(([x, z]) => abstand(s.p, x, z).d < m)) return false; }
    for (const q of neu ? PLAETZE : PLAETZE_ALT) if (rand.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < q.r)) return false;
    if (neu && VORPLATZ.some((q) => rand.some(([x, z]) => Math.abs(x - q[0]) < q[2] / 2 && Math.abs(z - q[1]) < q[3] / 2))) return false;
    return !l.some((h, i) => !leer.includes(i) && trifft(h, k, h.name ? Math.max(luft, 1.8) : luft));
  };
  /** Stellt Häuser Wand an Wand entlang einer Linie auf; `f` zeigt zur Straße. */
  const zeile = (ax: number, az: number, bx: number, bz: number, fx: number, fz: number, hoch: readonly [number, number], eigen: Strasse | null, saat: string, laden: number) => {
    const z = rng(`zeile-${saat}`);
    const lang = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / lang, (bz - az) / lang];
    const w = nach(fx, fz);
    let p = 0;
    let vorige = (hoch[0] + hoch[1]) / 2;
    while (p < lang - 5) {
      const b = Math.min(lang - p, 8.5 + z.zahl() * 7.5);
      const t = 10 + z.zahl() * 3;
      const wurf = z.zahl();
      // Nachbarn sind ähnlich hoch, aber nie gleich.
      const h = Math.max(hoch[0], Math.min(hoch[1], vorige + (z.zahl() - 0.5) * 4.4));
      const [ton, ziegel, l1, l2, dn] = [z.ganzzahl(8), z.zahl() < 0.72 ? 0 : z.zahl() < 0.6 ? 1 : 2, z.zahl(), z.zahl(), z.zahl()];
      let gesetzt = false;
      for (const breit of [b, 8.5, 6.6]) {
        if (breit > b + 0.1 || breit > lang - p + 0.1) continue;
        const dach: DachArt = breit < 10.5 && wurf < 0.3 ? 'giebel' : wurf < 0.72 ? 'sattel' : wurf < 0.86 ? 'mansard' : 'walm';
        const k: Bauplan = { x: ax + dx * (p + breit / 2) - (fx * t) / 2, z: az + dz * (p + breit / 2) - (fz * t) / 2, b: breit, t, w, h, d: dach === 'mansard' ? 5.4 + dn : dach === 'walm' ? 4.6 + dn : dach === 'giebel' ? breit * (0.5 + dn * 0.16) : t * (0.44 + dn * 0.12), dach, art: l1 < 0.16 ? 'fachwerk' : l1 > 0.86 ? 'klassik' : 'putz', ton, ziegel, laden: l2 < laden };
        const haus = machen(neu ? { ...k, y0: sohle(k.x, k.z, k.b, k.t, w) } : k, nr);
        if (!frei(haus, 0, eigen)) continue;
        dazu(haus); p += breit; vorige = h; gesetzt = true;
        break;
      }
      if (!gesetzt) p += 1.6;
    }
  };
  // Ränder der Plätze
  const m = PLAETZE_ALT[0]!.r + 0.4;
  zeile(-m + 2, -m, m - 4, -m, 0, 1, [11, 14], null, 'markt-n', 0.9); zeile(m, m, -m, m, 0, -1, [11, 14], null, 'markt-s', 0.9); zeile(m, -m, m, m, -1, 0, [11, 14], null, 'markt-o', 0.9); zeile(-m, m, -m, -m, 1, 0, [11, 14], null, 'markt-w', 0.9);
  const raender = (plaetze: readonly Platz[]) => { for (const q of plaetze) { const n = q.r > 28 ? 8 : 6; for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]; const r = (q.r + 0.4) / Math.cos(Math.PI / n); const [x0, z0, x1, z1] = [q.x + Math.cos(a) * r, q.z + Math.sin(a) * r, q.x + Math.cos(b) * r, q.z + Math.sin(b) * r]; const [mx, mz] = [q.x - (x0 + x1) / 2, q.z - (z0 + z1) / 2]; const g = Math.hypot(mx, mz); zeile(x0, z0, x1, z1, mx / g, mz / g, [10, 14], null, `${q.name}-${i}`, 0.7); } } };
  raender(PLAETZE_ALT.slice(1));
  /** Freistehende Villen: Vorgarten, Abstand, jede mit eigenem Dach und manchmal einem Türmchen. */
  const villen = (ax: number, az: number, bx: number, bz: number, fx: number, fz: number, hoch: readonly [number, number], eigen: Strasse, saat: string) => {
    const z = rng(`villa-${saat}`);
    const lang = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / lang, (bz - az) / lang];
    const w = nach(fx, fz);
    for (let p = 3 + z.zahl() * 5; p < lang - 9; p += 1.5) {
      const [b, t, vor] = [11.5 + z.zahl() * 4.5, 10.5 + z.zahl() * 3, 3.2 + z.zahl() * 1.6];
      const [wurf, h, ton, dn] = [z.zahl(), hoch[0] + z.zahl() * (hoch[1] - hoch[0]), z.ganzzahl(8), z.zahl()];
      const [mx, mz] = [ax + dx * (p + b / 2) - fx * (t / 2 + vor), az + dz * (p + b / 2) - fz * (t / 2 + vor)];
      const y0 = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([q, r]) => grund(mx + (q! * b) / 2, mz + (r! * t) / 2)));
      const dach: DachArt = wurf < 0.4 ? 'mansard' : wurf < 0.75 ? 'walm' : 'giebel';
      const haus = machen({ x: mx, z: mz, b, t, w, h: h + 0.4, d: dach === 'mansard' ? 5.6 + dn : dach === 'walm' ? 5.4 + dn : b * 0.5, dach, art: 'villa', ton, ziegel: z.zahl() < 0.5 ? 0 : z.zahl() < 0.5 ? 2 : 1, y0: y0 - 0.2 }, nr);
      if (!frei(haus, 3.4, eigen)) continue;
      dazu(haus);
      if (dn < 0.42) {
        // Ein Eckturm mit spitzem Helm, wie es sich um 1900 gehörte.
        const v = z.zahl() < 0.5 ? -1 : 1;
        const [tx, tz] = welt(haus, (v * (b - 3.6)) / 2 + v * 0.7, t / 2 - 1.2);
        dazu(machen({ x: tx, z: tz, b: 3.8, t: 3.8, w, h: h + 3.2, d: 5.4, dach: 'spitz', art: 'villa', ton, ziegel: 2, y0: y0 - 0.2 }, nr));
      }
      p += b + 4.5 + z.zahl() * 3;
    }
  };
  // Gassen und Straßen, beide Seiten
  const saeumen = (strassen: readonly Strasse[]) => { for (const s of strassen) if (s.reihe) for (let i = 0; i < s.p.length - 1; i++) {
    const [a, b] = [s.p[i]!, s.p[i + 1]!];
    const g = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, nz] = [-(b[1] - a[1]) / g, (b[0] - a[0]) / g];
    for (const v of [1, -1]) { if (s.seite && s.seite !== v) continue; const r = s.b / 2 + (s.b > 7 ? 1.9 : 1.1); if (s.villen) { villen(a[0] + nx * r * v, a[1] + nz * r * v, b[0] + nx * r * v, b[1] + nz * r * v, -nx * v, -nz * v, s.reihe, s, `${s.name}-${i}-${v}`); continue; } zeile(a[0] + nx * r * v, a[1] + nz * r * v, b[0] + nx * r * v, b[1] + nz * r * v, -nx * v, -nz * v, s.reihe, s, `${s.name}-${i}-${v}`, s.art === 'pflaster' ? 0.72 : 0.25); }
  } };
  saeumen(STRASSEN_ALT);
  // Höfe: Schuppen, Remisen, Hinterhäuser
  const z = rng('hof');
  for (let i = 0; i < 900; i++) {
    const [x, zz] = [(z.zahl() - 0.5) * 760, (z.zahl() - 0.5) * 760];
    const nahbei = l.find((h) => !h.name && Math.hypot(h.x - x, h.z - zz) < 21);
    if (!nahbei || x > 250) continue;
    const w = Math.atan2(nahbei.s, nahbei.c) + (z.zahl() < 0.5 ? 0 : Math.PI / 2);
    const haus = machen({ x, z: zz, b: 5 + z.zahl() * 5, t: 4.4 + z.zahl() * 3, w, h: 3 + z.zahl() * 4.5, d: 1.6 + z.zahl() * 1.6, dach: z.zahl() < 0.4 ? 'pult' : 'sattel', art: 'schuppen', ton: z.ganzzahl(6), ziegel: z.ganzzahl(3) }, nr);
    if (frei(haus, 1.4, null)) dazu(haus);
  }
  // --- Und jetzt wächst Weimar über den alten Rand hinaus ---
  neu = true;
  const neubau = WAHR_NEU.map((p) => machen({ ...p, y0: sohle(p.x, p.z, p.b, p.t, p.w) - 0.1 }, 0));
  l.forEach((h, i) => {
    if (h.name || LINIEN.has(i)) return;
    const rand = [...ecken(h), [h.x, h.z] as const];
    const imWeg = neubau.some((k) => trifft(k, h, 1.4)) || STRASSEN_NEU.some((s) => rand.some(([x, z]) => abstand(s.p, x, z).d < s.b / 2 + 0.6)) || PLAETZE_NEU.some((q) => rand.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < q.r)) || VORPLATZ.some((q) => rand.some(([x, z]) => Math.abs(x - q[0]) < q[2] / 2 && Math.abs(z - q[1]) < q[3] / 2)) || rand.some(([x, z]) => teichBei(x, z, 3));
    if (imWeg) leer.push(i);
  });
  for (const h of neubau) dazu({ ...h, nr });
  raender(PLAETZE_NEU.slice(0, 2));
  saeumen(STRASSEN_NEU);
  // Lauben und Schuppen hinter den Villen
  const z2 = rng('hof-neu');
  for (let i = 0; i < 1500; i++) {
    const [x, zz] = [KARTE.x0 + z2.zahl() * (KARTE.x1 - KARTE.x0), KARTE.z0 + z2.zahl() * (KARTE.z1 - KARTE.z0)];
    const [drehen, b, t, h, d, pult, ton, zieg] = [z2.zahl(), 4 + z2.zahl() * 4, 3.6 + z2.zahl() * 2, 2.6 + z2.zahl() * 2, 1.2 + z2.zahl() * 1.4, z2.zahl(), z2.ganzzahl(6), z2.ganzzahl(3)];
    if (altstadt(x, zz, 4)) continue;
    const nahbei = l.find((k) => !k.name && k.art !== 'schuppen' && Math.hypot(k.x - x, k.z - zz) < 21);
    if (!nahbei) continue;
    const w = Math.atan2(nahbei.s, nahbei.c) + (drehen < 0.5 ? 0 : Math.PI / 2);
    const haus = machen({ x, z: zz, b, t, w, h, d, dach: pult < 0.4 ? 'pult' : 'sattel', art: 'schuppen', ton, ziegel: zieg, y0: sohle(x, zz, b, t, w) }, nr);
    if (frei(haus, 1.6, null)) dazu(haus);
  }
  return l;
}
export const HAEUSER: readonly Haus[] = bauen();
export const haus = (name: string): Haus => HAEUSER.filter((h) => h.name === name).reduce((a, b) => (b.b * b.t > a.b * a.t ? b : a));

// --- Schnelle Suche ---
export const FACH = 24;
const schluessel = (x: number, z: number) => Math.floor((x + 2000) / FACH) * 1000 + Math.floor((z + 2000) / FACH);
export function einsortieren<T extends Kasten>(alle: readonly T[]): (x: number, z: number, r: number) => T[] {
  const m = new Map<number, T[]>();
  for (const k of alle) {
    const [rx, rz] = [(Math.abs(k.c) * k.b + Math.abs(k.s) * k.t) / 2, (Math.abs(k.s) * k.b + Math.abs(k.c) * k.t) / 2];
    for (let i = Math.floor((k.x - rx + 2000) / FACH); i <= Math.floor((k.x + rx + 2000) / FACH); i++) for (let j = Math.floor((k.z - rz + 2000) / FACH); j <= Math.floor((k.z + rz + 2000) / FACH); j++) { const q = i * 1000 + j; const f = m.get(q); if (f) f.push(k); else m.set(q, [k]); }
  }
  const nichts: T[] = [];
  const dran = (k: T, x: number, z: number, r: number) => { const [lx, lz] = lokal(k, x, z); return Math.abs(lx) < k.b / 2 + r && Math.abs(lz) < k.t / 2 + r; };
  return (x, z, r) => {
    const [a, b] = [schluessel(x - r, z - r), schluessel(x + r, z + r)];
    if (a === b) { const f = m.get(a) ?? nichts; const e: T[] = []; for (const k of f) if (dran(k, x, z, r)) e.push(k); return e; }
    const e = new Set<T>();
    for (let i = Math.floor((x - r + 2000) / FACH); i <= Math.floor((x + r + 2000) / FACH); i++) for (let j = Math.floor((z - r + 2000) / FACH); j <= Math.floor((z + r + 2000) / FACH); j++) for (const k of m.get(i * 1000 + j) ?? nichts) if (dran(k, x, z, r)) e.add(k);
    return [...e];
  };
}
/** Alle Häuser, die einen Umkreis berühren. */
export const nahe = einsortieren([...HAEUSER, ...INNENWAENDE]);
/** Nur in Häusern gibt es eine Decke: Unterseite des Nächsten, was über dem Kopf ist. Draußen fliegt man, so hoch man will. */
export function deckeUeber(x: number, z: number, y: number): number {
  let d = Infinity;
  if (drinnen(x)) for (const k of nahe(x, z, 0)) if (k.y0 > y + 1 && k.y0 < d) d = k.y0;
  return d;
}
/** Boden oder Dach unter einem Punkt; nur was unter `y` liegt, trägt. */
export function bodenHoehe(x: number, z: number, y = Infinity): number {
  let b = grund(x, z);
  for (const k of nahe(x, z, 0)) { const [lx, lz] = lokal(k, x, z); const d = dachHoehe(k, lx, lz); if (d > b && d <= y) b = d; }
  return b;
}
/** Steigung dessen, worauf man bei Höhe `y` steht. */
export function neigung(x: number, z: number, y: number): [number, number] {
  let [b, n]: [number, [number, number]] = [-99, [0, 0]];
  for (const k of nahe(x, z, 0)) { const [lx, lz] = lokal(k, x, z); const d = dachHoehe(k, lx, lz); if (d > b && Math.abs(d - y) < 0.35) { b = d; n = dachNeigung(k, lx, lz); } }
  if (b > -99) return n;
  const e = 0.6;
  return [(grund(x + e, z) - grund(x - e, z)) / (2 * e), (grund(x, z + e) - grund(x, z - e)) / (2 * e)];
}

/** Schiebt einen Kreis aus einem Kasten: neuer Ort und die Richtung hinaus. */
/** `front`: nur nach vorn oder hinten hinaus. In einer Häuserzeile schöbe man einen sonst seitlich ins Nachbarhaus. */
export function hinaus(k: Kasten, x: number, z: number, r: number, front = false): { x: number; z: number; nx: number; nz: number } | null {
  const [lx, lz] = lokal(k, x, z);
  const [ux, uz] = [k.b / 2 + r - Math.abs(lx), k.t / 2 + r - Math.abs(lz)];
  if (ux <= 1e-6 || uz <= 1e-6) return null;
  const quer = ux < uz && !front;
  const [ax, az] = quer ? [Math.sign(lx) || 1, 0] : [0, Math.sign(lz) || 1];
  const [nx, nz] = richtung(k, ax, az);
  const u = quer ? ux : uz;
  return { x: x + nx * u, z: z + nz * u, nx, nz };
}
/** Dachhöhe am nächstgelegenen Punkt eines Hauses, auch wenn man knapp daneben steht. */
export function randHoehe(k: Haus, x: number, z: number, innen = 0): number {
  const [lx, lz] = lokal(k, x, z);
  return dachHoehe(k, Math.max(innen - k.b / 2, Math.min(k.b / 2 - innen, lx)), Math.max(innen - k.t / 2, Math.min(k.t / 2 - innen, lz)));
}

export type Treffer = { x: number; y: number; z: number; weit: number; haus: Haus; nx: number; ny: number; nz: number };
/** Strahl gegen einen Hauskörper: vier Wände und die Dachflächen begrenzen ihn, er ist also nirgends eingebuchtet. */
export function strahlHaus(k: Haus, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, weit: number): Treffer | null {
  const [lx, lz] = lokal(k, ox, oz);
  const [ex, ez] = [dx * k.c + dz * k.s, dz * k.c - dx * k.s];
  let [t0, t1, nx, ny, nz] = [0, weit, 0, 0, 0];
  const halb = (abst: number, steig: number, a: number, b: number, c: number) => {
    // Innen ist `abst + steig · t ≤ 0`.
    if (Math.abs(steig) < 1e-9) { if (abst > 0) t1 = -1; return; }
    const t = -abst / steig;
    if (steig < 0) { if (t > t0) { t0 = t; nx = a; ny = b; nz = c; } } else t1 = Math.min(t1, t);
  };
  halb(lx - k.b / 2, ex, 1, 0, 0); halb(-lx - k.b / 2, -ex, -1, 0, 0); halb(lz - k.t / 2, ez, 0, 0, 1); halb(-lz - k.t / 2, -ez, 0, 0, -1);
  halb(k.y0 - oy, -dy, 0, -1, 0);
  if (k.ebenen.length === 0) halb(oy - k.h, dy, 0, 1, 0);
  for (const [a, p, q] of k.ebenen) { const n = Math.hypot(p, 1, q); halb(oy - a - p * lx - q * lz, dy - p * ex - q * ez, -p / n, 1 / n, -q / n); }
  if (t0 > t1 || t0 <= 0) return null;
  const [wx, wz] = richtung(k, nx, nz);
  return { x: ox + dx * t0, y: oy + dy * t0, z: oz + dz * t0, weit: t0, haus: k, nx: wx, ny, nz: wz };
}
/** Der erste Treffer eines Strahls auf Wand oder Dach. */
export function strahl(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, weit: number): Treffer | null {
  let bester: Treffer | null = null;
  const [mx, mz] = [ox + (dx * weit) / 2, oz + (dz * weit) / 2];
  for (const k of nahe(mx, mz, (Math.hypot(dx, dz) * weit) / 2 + 0.5)) { const t = strahlHaus(k, ox, oy, oz, dx, dy, dz, bester ? (bester as Treffer).weit : weit); if (t) bester = t; }
  return bester;
}

export type Viertel = 'Altstadt' | 'Schloss' | 'Park an der Ilm' | 'Theaterviertel' | 'Jakobsviertel' | 'Frauenplan' | 'Am Horn' | 'Südstadt' | 'Bahnhofsviertel' | 'Am Hallenpark' | 'Schwanseeviertel' | 'Weimar-West' | 'Westvorstadt' | 'Villenviertel' | 'Belvedere';
/** Wo man gerade ist: erst der Platz, dann die Straße, sonst das Viertel. */
export function ortsName(x: number, z: number, y = 0): string {
  const raum = raumBei(x, z);
  if (raum) return `${HAUSNAME[raum]} · ${zimmerName(x, y, z)}`;
  for (const q of PLAETZE) if (Math.hypot(x - q.x, z - q.z) < q.r + 4) return q.name;
  let best: { d: number; name: string } | null = null;
  for (const s of STRASSEN) { const d = abstand(s.p, x, z).d - s.b / 2; if (d < 5 && (!best || d < best.d)) best = { d, name: s.name }; }
  return best?.name ?? viertel(x, z);
}
export function viertel(x: number, z: number): Viertel {
  const { d, seite } = abstand(ILM, x, z);
  if (z > 610 && x < 216) return 'Belvedere';
  if (z > 398 && x < 200) return 'Villenviertel';
  if (x < -540 && z < -30) return 'Weimar-West';
  if (z < -398 && x < 190) return 'Bahnhofsviertel';
  if (x < -300 && z < -190) return x < -410 ? 'Schwanseeviertel' : 'Am Hallenpark';
  if (x < -398) return z < 20 ? 'Schwanseeviertel' : 'Westvorstadt';
  if (seite > 0 && d > 70) return 'Am Horn';
  if ((z > 70 && x > 96) || seite > 0) return 'Park an der Ilm';
  if (x > 88 && z < -60) return 'Schloss';
  if (x < -200) return 'Theaterviertel';
  if (z < -215) return 'Jakobsviertel';
  if (z > 235) return 'Südstadt';
  if (z > 130) return 'Frauenplan';
  return 'Altstadt';
}
