import { FEUER_NEU, NAH, SCHUETZEN, feuerTakt, freieBahn, gegnerSchuss, type Ausruestung, type Feuer, type Kugel } from './blaster';
import type { GanoveId } from './typen';
import { TRIFFT_NACH } from './raufposen';
import { bodenHoehe, hinaus, nahe, randHoehe } from './stadt';

/**
 * Raufereien — rein, getestet. Es gibt sie nur in eigenen Aufträgen, nie im freien Spiel.
 *
 * **Kein Blut, keine echten Waffen.** Im Waffenmodus (`blaster.ts`) schießen beide Seiten mit Farbe. Wer genug hat, liegt k. o. am Boden und ist nach ein paar Minuten weg (`liegenTakt`). Hunde werden nicht
 * geschlagen, sondern verscheucht.
 *
 * **Fair.** Jeder Angriff kündigt sich an (`ansage`), und nie holen mehr als zwei, bei vielen drei gleichzeitig aus (`holtAus`). Wer in diesem Augenblick springt, ist
 * weg und darf kontern: Der nächste Treffer zählt doppelt. Parkour hilft: Aus der Luft zieht der Tritt weiter und trifft härter.
 */
/** `chef` rennt los wie ein Stier, `zoff` schickt mit der Gitarre Schallwellen über den Boden. */
export type GegnerArt = GanoveId | 'hund' | 'chef' | 'zoff';
export const ANFUEHRER: Readonly<Partial<Record<GegnerArt, string>>> = { chef: 'Der Chef', zoff: 'Zoff', psst: 'Psst', niemand: 'Niemand', bluete: 'Blüte' };
/** Ein Farbbeutel von Blüte: Er ist unterwegs, und am Boden steht schon, wo er platzt. `uhr` läuft bis `lang`. */
export type Beutel = { x: number; y: number; z: number; von: readonly [number, number, number]; uhr: number; lang: number; nr: number };
export type Welle = { x: number; y: number; z: number; r: number; traf: boolean };
export type Zustand = 'wartet' | 'kommt' | 'ansage' | 'schlag' | 'erholt' | 'taumelt' | 'sitzt' | 'weg';
export type Gegner = { nr: number; art: GegnerArt; farbe: number; x: number; y: number; z: number; vx: number; vz: number; blick: number; leben: number; zustand: Zustand; uhr: number; pause: number; /** Wohin der Hund springt oder der Schlag zeigt, festgelegt bei der Ansage. */ zielt: number; /** Niemand: ein Trugbild, das beim ersten Treffer verpufft; und unter wie viel Leben sich der Echte das nächste Mal verdreifacht. */ trug?: true; teilt?: number; /** Von welcher Seite der letzte Treffer kam: 1 oder −1. */ seite: number; /** So viele Treffer in Folge werfen ihn noch aus der Bahn. Danach beißt er die Zähne zusammen und holt aus: Nur draufhauen reicht nicht. */ wankt: number; /** Zielt gerade mit dem Blaster, wie viele Kugeln schon raus sind, und wie schnell Flo war, als er sich festlegte. */ schiesst: boolean; salve: number; vor: readonly [number, number] };
export type Flasche = { x: number; y: number; z: number; vx: number; vy: number; vz: number };
/** Wer Flo beim Großeinsatz hilft. Er sucht sich selbst jemanden aus und hält ihn beschäftigt; hauen kann ihn niemand. */
export type HelferId = 'Rosi' | 'Kolja' | 'Mika' | 'Brandt' | 'Wieland' | 'Goethe' | 'Schiller' | 'Elli' | 'Dachdecker' | 'mann' | 'frau' | 'student';
export type Helfer = { id: HelferId; nr: number; x: number; y: number; z: number; vx: number; vz: number; blick: number; ziel: number; zustand: 'schaut' | 'rennt' | 'haut'; uhr: number; traf: boolean };
export type Kampf = {
  helfer: Helfer[];
  /** So lange gilt ein Tipp auf SCHLAG noch, der zu früh kam. */ will: number;
  leute: Gegner[]; flaschen: Flasche[]; wellen: Welle[]; beutel: Beutel[]; /** Waffenmodus: was gerade fliegt, und Flos Farbtank. */ kugeln: Kugel[]; feuer: Feuer; herzen: number; voll: number;
  /** Treffer in Folge, ohne selbst getroffen zu werden, und wie lange die Folge noch hält. */
  folge: number; folgeUhr: number;
  /** Läuft beim Schlagen ab; `griff` ist der wievielte Schlag der Folge (0 bis 3), der vierte trifft alle ringsum. */
  schlag: number; /** Schläge bisher, damit das Bild jeden einzeln zeigt. */ hiebe: number; griff: number;
  /** Der Schlag ist unterwegs: wen er trifft, in wie vielen Sekunden und wie hart. */ faust: { nr: number; in: number; /** So nah geht er heran, und ob er schon zuschlägt oder noch hinläuft. */ halt: number; schwingt: boolean; kraft: number; stoss: number; rund: boolean; konter: boolean } | null;
  schutz: number; konter: number; lupe: number; duckt: number; naechste: number;
  /** Wie voll die Kraft ist, 0 bis 1, und was gerade wirkt: seit wann und von wo aus. */
  /** Bei „Immer weiter“ holen sie mit jeder Truppe schneller aus: 1 ist normal, 0,45 am schnellsten. */ eile: number;
  ladung: number; wirkt: { art: KraftId; t: number; x: number; y: number; z: number } | null;
};
export type Wert = { leben: number; tempo: number; reich: number; ansage: number; pause: number; punkte: number };
export const WERTE: Readonly<Record<GegnerArt, Wert>> = {
  gangster: { leben: 6.5, tempo: 4.4, reich: 1.7, ansage: 0.7, pause: 0.56, punkte: 20 },
  glatze: { leben: 11.5, tempo: 3.2, reich: 1.9, ansage: 0.95, pause: 0.77, punkte: 35 },
  autonom: { leben: 5, tempo: 5.6, reich: 1.7, ansage: 0.6, pause: 0.49, punkte: 25 },
  // Punks bleiben auf Abstand und werfen Flaschen.
  punk: { leben: 4.5, tempo: 4, reich: 11, ansage: 0.85, pause: 2, punkte: 25 },
  // Der Chef holt weit aus und rennt geradeaus. Wer zur Seite springt, hat danach freie Bahn.
  chef: { leben: 32.5, tempo: 3.2, reich: 7.6, ansage: 1.05, pause: 1.19, punkte: 90 },
  // Zoff bleibt auf Abstand. Seine Wellen rollen über den Boden: Man muss darüberspringen.
  zoff: { leben: 27.5, tempo: 3.8, reich: 6.4, ansage: 0.95, pause: 1.33, punkte: 90 },
  // Psst verschwindet in einer Wolke und taucht neben einem wieder auf. Wer wegspringt, lässt ihn ins Leere greifen.
  psst: { leben: 22, tempo: 4.2, reich: 2, ansage: 0.95, pause: 1.26, punkte: 90 },
  // Niemand steht plötzlich dreimal da. Nur der Echte trägt die goldene Feder am Hut.
  niemand: { leben: 21, tempo: 4.4, reich: 1.8, ansage: 0.85, pause: 1.05, punkte: 90 },
  // Blüte wirft drei Farbbeutel nacheinander. Jeder zeigt vorher, wo er platzt; danach ist ihr Eimer leer.
  bluete: { leben: 24, tempo: 3.9, reich: 6.8, ansage: 0.8, pause: 1.2, punkte: 90 },
  hund: { leben: 1, tempo: 7, reich: 4.2, ansage: 0.75, pause: 1.4, punkte: 15 },
};
/** Aus dem Laden: lauter Dinge, mit denen man im Zeichentrick haut und stupst. */
export type WaffeId = 'faust' | 'pfanne' | 'holzschwert' | 'degen' | 'stab';
export type Waffe = { name: string; preis: number; kraft: number; reich: number; dauer: number; text: string };
export const WAFFEN: Readonly<Record<WaffeId, Waffe>> = {
  faust: { name: 'Hände und Füße', preis: 0, kraft: 1, reich: 1.7, dauer: 0.15, text: 'Hat man immer dabei' },
  pfanne: { name: 'Bratpfanne', preis: 60, kraft: 1.6, reich: 1.8, dauer: 0.22, text: 'Langsam, aber sie macht BONG' },
  holzschwert: { name: 'Holzschwert', preis: 90, kraft: 1.35, reich: 2.2, dauer: 0.16, text: 'Schnell und reicht weiter' },
  degen: { name: 'Theaterdegen', preis: 140, kraft: 1.2, reich: 2.6, dauer: 0.125, text: 'Aus dem Nationaltheater, mit Knopf an der Spitze. Der schnellste' },
  stab: { name: 'Kampfstab', preis: 180, kraft: 1.5, reich: 2.9, dauer: 0.185, text: 'Hält alle auf Abstand' },
};
/**
 * Kräfte: Treffer und vor allem Ausweichen laden auf, dann setzt man sie im richtigen Augenblick ein. Die erste hat jeder, die anderen kosten Taler.
 * Jede hilft gegen etwas anderes, keine gewinnt allein (`gauner.test.ts`).
 */
export type KraftId = 'wirbel' | 'stampf' | 'zeit' | 'herz' | 'tauben';
export type Kraft = { name: string; ruf: string; preis: number; dauer: number; text: string; gut: string };
export const KRAEFTE: Readonly<Record<KraftId, Kraft>> = {
  wirbel: { name: 'Wirbelwind', ruf: 'Wirbelwind!', preis: 0, dauer: 0.7, text: 'Du drehst dich, und alle um dich herum fliegen zurück', gut: 'Gut, wenn sie dich einkreisen' },
  stampf: { name: 'Erdbeben', ruf: 'Rumms!', preis: 80, dauer: 0.9, text: 'Der Boden bebt. Dreieinhalb Sekunden lang kann keiner zuschlagen', gut: 'Gut gegen viele auf einmal' },
  zeit: { name: 'Zeitlupe', ruf: 'Gaaanz langsam …', preis: 120, dauer: 5, text: 'Fünf Sekunden lang sind alle langsam, nur du nicht', gut: 'Gut gegen Flaschen und Schallwellen' },
  herz: { name: 'Goldherz', ruf: 'Goldherz!', preis: 150, dauer: 1.6, text: 'Ein Herz zurück, und einen Augenblick lang tut dir keiner was', gut: 'Gut, wenn es eng wird' },
  tauben: { name: 'Taubenschwarm', ruf: 'Gurr!', preis: 200, dauer: 6, text: 'Die Tauben vom Markt helfen. Sechs Sekunden lang kann keiner ausholen', gut: 'Gut gegen die Anführer' },
};
/** So viel lädt ein Treffer, ein Konter und ein Sprung im letzten Augenblick. */
export const LADEN = { treffer: 0.035, konter: 0.08, ausgewichen: 0.07 } as const;
const [WIRBEL_WEIT, BEBEN_WEIT, BEBEN_LANG, LANGSAM] = [4.6, 10, 3.5, 0.32];
export const FOLGE_ZEIT = 1.7;
/** So weit darf man weglaufen, bevor die Rauferei abgeblasen ist. */
export const ABBRUCH = 55;
/** So viele holen zugleich aus: ab vier Leuten einer mehr. */
export const holtAus = (n: number, eile = 1) => 2 + (n > 3 ? 1 : 0) + (eile < 0.75 && n > 4 ? 1 : 0);
/** Schallwelle: Tempo, Reichweite, und wie hoch man darüber sein muss. */
export const WELLE = { tempo: 8.5, weit: 10, hoch: 0.5 } as const;
/** Der Anlauf des Chefs: wie lange und wie viel schneller als sein Gang. Danach ist er so lange benommen. */
const ANSTURM = { dauer: 0.75, mal: 4.4, benommen: 1.6 } as const;
/** Psst taucht so weit neben Flo auf, schräg hinter der Schulter: nah genug zum Greifen, und trotzdem im Bild. */
const NEBEN = { weit: 1.5, winkel: 1.9, benommen: 1.5 } as const;
/** Farbbeutel: so weit spritzt es, so lange fliegt der erste, und so viel später kommt jeder weitere. */
export const BEUTEL = { weit: 1.55, flug: 0.75, dann: 0.42, benommen: 1.7, farben: ['#e8307a', '#22b8d8', '#ffd22a'] } as const;
const standfest = (a: GegnerArt) => (a === 'bluete' || a === 'psst' || a === 'niemand' || a === 'glatze' || a === 'chef' || a === 'zoff' ? 1 : 2);

/** Sie sind viele, also hält Flo mehr aus als jeder von ihnen. */
export const HERZEN = 8;
export const kampfAnfang = (herzen = HERZEN): Kampf => ({ helfer: [], leute: [], flaschen: [], wellen: [], beutel: [], kugeln: [], feuer: FEUER_NEU, herzen, voll: herzen, folge: 0, folgeUhr: 0, schlag: 0, will: 0, hiebe: 0, griff: 0, faust: null, schutz: 1, konter: 0, lupe: 0, duckt: 0, naechste: 1, ladung: 0, wirkt: null, eile: 1 });
export const steht = (g: Gegner) => g.zustand !== 'sitzt' && g.zustand !== 'weg';
export const offen = (k: Kampf) => k.leute.filter(steht).length;

/** Stellt eine Truppe im Halbkreis um einen Platz auf, vor sich den Helden. */
export function truppe(k: Kampf, arten: readonly GegnerArt[], ort: { x: number; y: number; z: number }, zu: { x: number; z: number }, /** So viel mehr als sonst hält jeder aus. */ zaeh = 1): Kampf {
  const mitte = Math.atan2(zu.z - ort.z, zu.x - ort.x);
  let nr = k.naechste;
  const neu = arten.map((art, i): Gegner => {
    const a = mitte + Math.PI + (arten.length > 1 ? (i / (arten.length - 1) - 0.5) * 2.4 : 0);
    // Ab sechs Leuten stehen sie in zwei Reihen.
    const r = arten.length > 5 && i % 2 ? 5 : 3.2;
    const [x0, z0] = [ort.x + Math.cos(a) * r, ort.z + Math.sin(a) * r];
    const f = frei(x0, z0, ort.y);
    return { nr: nr++, art, farbe: nr - 2, x: f.x, y: bodenHoehe(f.x, f.z, ort.y + 0.6), z: f.z, vx: 0, vz: 0, blick: Math.atan2(zu.z - f.z, zu.x - f.x), leben: WERTE[art].leben * zaeh, zustand: 'wartet', uhr: 0, pause: 0.5 + i * 0.35, zielt: 0, seite: 1, wankt: standfest(art), schiesst: false, salve: 0, vor: [0, 0] };
  });
  return { ...k, leute: [...k.leute.filter((g) => g.zustand !== 'weg'), ...neu], naechste: nr };
}

/** Stellt die Helfer hinter Flo auf, im Rücken der Straße. */
export function helferStellen(k: Kampf, wer: readonly HelferId[], h: { x: number; y: number; z: number }, zu: { x: number; z: number }): Kampf {
  const a = Math.atan2(zu.z - h.z, zu.x - h.x);
  return { ...k, helfer: wer.map((id, i): Helfer => {
    const quer = (i % 2 ? 1 : -1) * (1.5 + Math.floor(i / 2) * 1.3); const hinten = 1.4 + (i % 3) * 0.6;
    const f = frei(h.x - Math.cos(a) * hinten - Math.sin(a) * quer, h.z - Math.sin(a) * hinten + Math.cos(a) * quer, h.y);
    return { id, nr: i, x: f.x, y: bodenHoehe(f.x, f.z, h.y + 0.6), z: f.z, vx: 0, vz: 0, blick: a, ziel: -1, zustand: 'schaut', uhr: 0, traf: false };
  }) };
}
/** So hart haut ein Helfer, wie lange ein Schlag dauert, und wann darin er trifft. */
const HILFT = { kraft: 0.7, dauer: 1.25, trifft: 0.34, tempo: 5.4 } as const;

/** Aus Häusern herausschieben, die höher sind als die eigenen Füße. */
function frei(x: number, z: number, y: number): { x: number; z: number } {
  let q = { x, z };
  for (const h of nahe(x, z, 1)) if (randHoehe(h, q.x, q.z) > y + 1.2) { const n = hinaus(h, q.x, q.z, 0.45); if (n) q = { x: n.x, z: n.z }; }
  return q;
}

export type Ereignis = { was: 'treffer' | 'konter' | 'ansage' | 'aua' | 'genug' | 'verscheucht' | 'daneben' | 'wurf' | 'klirr' | 'ausgewichen' | 'aufgegeben' | 'welle' | 'benommen' | 'wolke' | 'dreifach' | 'voll' | 'kraft' | 'schuss' | 'klecks' | 'leer' | 'geladen'; x: number; y: number; z: number; kraft?: number; farbe?: string; /** Der wievielte Klecks, daraus wird seine Farbe. */ nr?: number; art?: GegnerArt };
export type Eingabe = { /** In diesem Bild gedrückt. */ schlag: boolean; /** In diesem Bild abgesprungen. */ sprung: boolean; waffe: WaffeId; /** In diesem Bild die Kraft gedrückt, und welche. */ kraft?: KraftId | null; /** Schwierigkeit 0 bis 2. */ schwer: number; /** Waffenmodus: Flos Ausrüstung, und ob er gerade abdrückt. Ohne sie schießt niemand. */ blaster?: Ausruestung | null; feuer?: boolean };
type Flo = { x: number; y: number; z: number; vx: number; vy: number; vz: number; blick: number; modus: string };

const winkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Wen ein Schlag jetzt träfe: der Nächste, wer vor Flo steht zuerst. */
export function zielFuer(k: Kampf, h: Flo, weit: number): Gegner | null {
  let [b, w] = [null as Gegner | null, 1e9];
  for (const g of k.leute) if (steht(g) && Math.abs(g.y - h.y) < 4.5) { const d = Math.hypot(g.x - h.x, g.z - h.z); if (d > weit) continue; const s = d * (1 + 0.35 * Math.abs(winkel(Math.atan2(g.z - h.z, g.x - h.x) - h.blick))); if (s < w) [b, w] = [g, s]; }
  return b;
}
/** Ab hier wird aus ÜBER der Knopf SCHLAG. */
export const REICH_KNOPF = 7;

export function kampfTakt<H extends Flo>(alt: Kampf, held: H, e: Eingabe, dtRoh: number): { k: Kampf; h: H; ereignisse: Ereignis[] } {
  const dt = Math.min(0.05, dtRoh);
  const er: Ereignis[] = [];
  const k: Kampf = { ...alt, helfer: alt.helfer.map((g) => ({ ...g })), leute: alt.leute.map((g) => ({ ...g })), flaschen: alt.flaschen.map((q) => ({ ...q })), wellen: alt.wellen.map((q) => ({ ...q })), beutel: alt.beutel.map((q) => ({ ...q })), faust: alt.faust ? { ...alt.faust } : null, kugeln: alt.kugeln.map((q) => ({ ...q })), feuer: { ...alt.feuer } };
  const mitWaffen = e.blaster ?? null;
  // Die Weste gibt es einmal je Kampf dazu.
  if (mitWaffen && k.voll < HERZEN + mitWaffen.ausbau.panzer && k.voll >= HERZEN) { k.herzen += HERZEN + mitWaffen.ausbau.panzer - k.voll; k.voll = HERZEN + mitWaffen.ausbau.panzer; }
  const h = { ...held };
  const luft = h.modus !== 'boden';
  const W = WAFFEN[e.waffe];
  // Auf „Leicht“ bleibt mehr Zeit zum Reagieren, auf „Schwer“ weniger.
  const zeit = ([1.3, 1, 0.85][e.schwer] ?? 1) * alt.eile;
  for (const f of ['folgeUhr', 'schlag', 'schutz', 'konter', 'lupe', 'duckt'] as const) k[f] = Math.max(0, k[f] - dt);
  if (k.folgeUhr === 0) k.folge = 0;
  const melde = (was: Ereignis['was'], o: { x: number; y: number; z: number; art?: GegnerArt }, kraft?: number) => er.push({ was, x: o.x, y: o.y + 1.1, z: o.z, ...(kraft === undefined ? {} : { kraft }), ...(o.art ? { art: o.art } : {}) });

  const laden = (n: number) => { const war = k.ladung; k.ladung = Math.min(1, k.ladung + n); if (war < 1 && k.ladung >= 1) melde('voll', h); };
  if (k.wirkt) { k.wirkt = { ...k.wirkt, t: k.wirkt.t + dt }; if (k.wirkt.t >= KRAEFTE[k.wirkt.art].dauer) k.wirkt = null; }

  const treffen = (g: Gegner, kraft: number, stoss: number) => {
    const d = Math.hypot(g.x - h.x, g.z - h.z) || 1;
    const [nx, nz] = [(g.x - h.x) / d, (g.z - h.z) / d];
    if (g.art === 'hund') { g.zustand = 'weg'; g.uhr = 0; g.blick = Math.atan2(nz, nx); melde('verscheucht', g); return; }
    if (g.trug) { g.zustand = 'sitzt'; g.uhr = 0; return; }
    g.leben -= kraft; g.seite = k.griff % 2 ? 1 : -1;
    g.vx += nx * stoss; g.vz += nz * stoss;
    g.blick = Math.atan2(-nz, -nx);
    if (g.leben <= 0.001) { g.zustand = 'sitzt'; g.uhr = 0; melde('genug', g); return; }
    // Ein Konter wirft jeden um. Sonst hält jeder nach ein, zwei Treffern stand und holt trotzdem aus.
    // Wer benommen ist, bleibt es: Das ist der Lohn fürs Ausweichen.
    if (g.zustand === 'taumelt' && g.uhr < 0) { melde('treffer', g, kraft); return; }
    if (kraft >= 2 || (g.wankt > 0 && g.zustand !== 'ansage')) { g.wankt -= 1; g.zustand = 'taumelt'; g.uhr = 0; }
    else if (g.zustand !== 'ansage') { g.zustand = 'kommt'; g.pause = 0; }
    melde('treffer', g, kraft);
  };

  /** Jetzt kommt die Faust an. Wer inzwischen liegt oder weg ist, wird nicht mehr getroffen. */
  const ankommen = () => {
    const f = k.faust; if (!f) return; k.faust = null;
    const z = k.leute.find((g) => g.nr === f.nr);
    if (z && steht(z)) { if (f.konter) melde('konter', z); treffen(z, f.kraft, f.stoss); }
    if (f.rund) for (const g of k.leute) if (g !== z && steht(g) && Math.hypot(g.x - h.x, g.z - h.z) < 2.8 && Math.abs(g.y - h.y) < 2) treffen(g, W.kraft, 8);
  };
  if (k.faust) {
    const f = k.faust; const z = k.leute.find((g) => g.nr === f.nr);
    // Flo macht den Schritt mit dem Schlag zusammen, statt zu springen wie eine Schachfigur.
    if (z && steht(z)) {
      const d = Math.hypot(z.x - h.x, z.z - h.z) || 0.01; const t = Math.min(1, dt / Math.max(dt, f.in));
      h.blick = Math.atan2(z.z - h.z, z.x - h.x);
      if (d > f.halt) { const w = ((d - f.halt) / d) * t; h.x += (z.x - h.x) * w; h.z += (z.z - h.z) * w; }
      if (luft) { h.y += (Math.max(z.y, h.y - 4.5) - h.y) * t; h.vy = Math.min(h.vy, 2); }
      h.vx *= 0.2; h.vz *= 0.2;
    }
    f.in -= dt;
    if (!f.schwingt && f.in <= TRIFFT_NACH[k.griff]!) { f.schwingt = true; k.hiebe++; }
    if (f.in <= 0) ankommen();
  }

  // --- Flo ---
  if (e.kraft && k.ladung >= 1 && k.herzen > 0) {
    k.ladung = 0; k.wirkt = { art: e.kraft, t: 0, x: h.x, y: h.y, z: h.z };
    melde('kraft', h);
    const nah = (weit: number) => k.leute.filter((g) => steht(g) && Math.hypot(g.x - h.x, g.z - h.z) < weit && Math.abs(g.y - h.y) < 4);
    k.schutz = Math.max(k.schutz, 0.6);
    if (e.kraft === 'wirbel') { k.griff = 3; k.hiebe++; k.schlag = W.dauer * 1.4; for (const g of nah(WIRBEL_WEIT)) { treffen(g, 3, 11); if (g.zustand === 'taumelt') g.uhr = -0.9; } }
    if (e.kraft === 'stampf') for (const g of nah(BEBEN_WEIT)) { if (g.art === 'hund') treffen(g, 0, 0); else { g.zustand = 'taumelt'; g.uhr = -BEBEN_LANG; } }
    if (e.kraft === 'herz') { k.herzen = Math.min(k.voll, k.herzen + 1); k.schutz = KRAEFTE.herz.dauer; }
    if (e.kraft === 'tauben') for (const g of k.leute) if (g.zustand === 'ansage') { g.zustand = 'kommt'; g.uhr = 0; g.pause = 0.6; }
  }
  if (e.sprung) {
    const droht = k.leute.some((g) => (g.zustand === 'ansage' || (g.art === 'chef' && g.zustand === 'schlag')) && Math.hypot(g.x - h.x, g.z - h.z) < (g.schiesst ? 16 : WERTE[g.art].reich + 2)) || k.kugeln.some((q) => q.von === 'gegner' && Math.hypot(q.x - h.x, q.z - h.z) < 6) || k.flaschen.some((q) => Math.hypot(q.x - h.x, q.z - h.z) < 5) || k.beutel.some((q) => Math.hypot(q.x - h.x, q.z - h.z) < BEUTEL.weit + 0.5) || k.wellen.some((q) => { const d = Math.hypot(q.x - h.x, q.z - h.z) - q.r; return !q.traf && d > -0.3 && d < 3; });
    k.duckt = 0.5;
    if (droht) { k.konter = 2.2; k.lupe = 0.35; k.schutz = Math.max(k.schutz, 0.8); melde('ausgewichen', h); laden(LADEN.ausgewichen); }
  }
  // Ein Tipp, der ein bisschen zu früh kommt, geht nicht verloren, sondern zählt, sobald die Hand frei ist.
  k.will = e.schlag ? 0.22 : Math.max(0, k.will - dt);
  if (k.will > 0 && k.schlag < 0.05) {
    k.will = 0;
    const z = zielFuer(k, h, luft ? 9 : 5);
    ankommen();
    k.griff = k.folge % 4;
    k.schlag = W.dauer * (k.griff === 3 ? 1.3 : 1);
    if (z) {
      const d = Math.hypot(z.x - h.x, z.z - h.z) || 0.01;
      h.blick = Math.atan2(z.z - h.z, z.x - h.x);
      // Der Schlag zieht heran, damit er nicht ins Leere geht. Aus der Luft weiter: Das ist der Sprungtritt.
      const halt = Math.min(d, e.waffe === 'faust' ? (k.griff === 3 ? 1.12 : 0.9) : W.reich * 0.72);
      const weg = Math.max(TRIFFT_NACH[k.griff]!, (d - halt) / (luft ? 52 : 46));
      k.schlag += weg - TRIFFT_NACH[k.griff]!;
      const war = k.konter > 0;
      const kraft = W.kraft * (k.griff === 3 ? 1.6 : 1) * (war ? 2 : 1) * (luft ? 1.7 : 1);
      if (war) k.konter = 0;
      laden(war ? LADEN.konter : LADEN.treffer);
      k.folge += 1; k.folgeUhr = FOLGE_ZEIT;
      const gleich = weg <= TRIFFT_NACH[k.griff]!; if (gleich) k.hiebe++;
      k.faust = { nr: z.nr, in: weg, halt, schwingt: gleich, kraft, stoss: k.griff === 3 ? 9 : 4, rund: k.griff === 3, konter: war };
      k.schutz = Math.max(k.schutz, luft ? weg + 0.05 : 0.04);
    } else { k.hiebe++; melde('daneben', h); }
  }

  const verletzt = (o: { x: number; z: number }) => {
    if (k.schutz > 0 || k.herzen <= 0) return;
    k.herzen -= 1; k.schutz = 1.2; k.folge = 0; k.folgeUhr = 0; k.konter = 0;
    const d = Math.hypot(h.x - o.x, h.z - o.z) || 1;
    if (!luft) { h.vx += ((h.x - o.x) / d) * 6; h.vz += ((h.z - o.z) / d) * 6; }
    melde('aua', h);
    if (k.herzen === 0) melde('aufgegeben', h);
  };

  /** Weg und wieder da: Er taucht dort auf, wo Platz ist, abwechselnd links und rechts. */
  const verschwinden = (g: Gegner) => {
    const seite = g.wankt + Math.round(g.leben) + g.nr;
    for (let i = 0; i < 4; i++) {
      const a = h.blick + ((seite + i) % 2 ? 1 : -1) * (NEBEN.winkel + (i > 1 ? 0.8 : 0));
      const p = frei(h.x + Math.cos(a) * NEBEN.weit, h.z + Math.sin(a) * NEBEN.weit, g.y);
      const y = bodenHoehe(p.x, p.z, g.y + 0.6);
      if (Math.abs(y - g.y) > 1 || Math.hypot(p.x - h.x, p.z - h.z) > NEBEN.weit + 0.6) continue;
      melde('wolke', g); g.x = p.x; g.z = p.z; g.y = y; g.vx = g.vz = 0; g.zielt = Math.atan2(h.z - g.z, h.x - g.x); g.blick = g.zielt; melde('wolke', g);
      return;
    }
  };
  /** Niemand verdreifacht sich: eine Wolke, und drei stehen im Halbkreis um Flo. An welcher Stelle der Echte ist, wechselt. */
  const dazu: Gegner[] = [];
  const verdreifachen = (g: Gegner) => {
    g.teilt = g.leben - WERTE.niemand.leben * 0.29;
    const [a0, echt] = [Math.atan2(g.z - h.z, g.x - h.x), (g.nr + Math.round(g.leben) * 2) % 3];
    melde('wolke', g);
    const stellen = [0, 1, 2].flatMap((i) => { const a = a0 + (i - 1) * 1.05; const p = frei(h.x + Math.cos(a) * 4.1, h.z + Math.sin(a) * 4.1, g.y); const y = bodenHoehe(p.x, p.z, g.y + 0.6); return Math.abs(y - g.y) < 1.2 ? [{ i, x: p.x, y, z: p.z }] : []; });
    for (const s of stellen) {
      const neu = { x: s.x, y: s.y, z: s.z, vx: 0, vz: 0, blick: Math.atan2(h.z - s.z, h.x - s.x), zustand: 'kommt' as const, uhr: 0, pause: 0.45 + s.i * 0.3 };
      if (s.i === echt) Object.assign(g, neu); else dazu.push({ ...g, ...neu, nr: k.naechste++, leben: 0.5, trug: true, wankt: 1 });
      melde('wolke', s);
    }
    melde('dreifach', g);
  };
  // --- Die anderen --- In der Zeitlupe vergeht für sie weniger Zeit, für Flo nicht.
  const ihre = k.wirkt?.art === 'zeit' ? dt * LANGSAM : dt;
  const gurrt = k.wirkt?.art === 'tauben';
  let holen = k.leute.filter((g) => g.zustand === 'ansage').length;
  for (const g of k.leute) {
    const w = WERTE[g.art];
    g.uhr += ihre;
    if (g.zustand === 'sitzt') { g.vx *= 1 - Math.min(1, 6 * ihre); g.vz *= 1 - Math.min(1, 6 * ihre); }
    if (g.zustand === 'weg') { g.vx = Math.cos(g.blick) * 9; g.vz = Math.sin(g.blick) * 9; }
    const [dx, dz] = [h.x - g.x, h.z - g.z];
    const d = Math.hypot(dx, dz) || 0.01;
    const zu = Math.atan2(dz, dx);
    let [wx, wz] = [0, 0];
    if (steht(g)) {
      if (g.zustand !== 'schlag' && g.zustand !== 'taumelt' && !(g.zustand === 'ansage' && g.uhr > w.ansage * zeit * 0.7)) g.blick += winkel(zu - g.blick) * Math.min(1, 9 * ihre);
      g.pause = Math.max(0, g.pause - ihre);
      switch (g.zustand) {
        case 'wartet': if (d < 16 || g.uhr > 6) { g.zustand = 'kommt'; g.uhr = 0; } break;
        case 'kommt': {
          if (g.art === 'niemand' && !g.trug && d < 9 && g.leben > 0 && (g.teilt === undefined || g.leben <= g.teilt)) { verdreifachen(g); break; }
          const S = mitWaffen && d > NAH ? SCHUETZEN[g.art] : undefined;
          const sieht = !!S && d < S.abstand + 4 && (g.pause > 0 || freieBahn(g, h));
          const soll = S ? (sieht ? S.abstand : 4) : g.art === 'punk' ? 8 : g.art === 'chef' ? 7 : g.art === 'zoff' ? 5.8 : g.art === 'psst' ? 5 : g.art === 'bluete' ? 6 : g.art === 'hund' ? 3.4 : w.reich * 0.78;
          // Wer nicht dran ist, umkreist Flo auf Abstand, statt sich dazuzudrängen.
          const dran = !gurrt && g.pause === 0 && holen < holtAus(offen(k), k.eile);
          const abstand = dran ? soll : Math.max(soll, S ? 7 : 3.4);
          const zug = Math.max(-1, Math.min(1, (d - abstand) * 1.4));
          const quer = dran ? 0 : (g.nr % 2 ? 0.45 : -0.45);
          wx = (dx / d) * zug - (dz / d) * quer; wz = (dz / d) * zug + (dx / d) * quer;
          // Steht ein Haus dazwischen, geht er außen herum, mal links, mal rechts. Sonst wartete Flo auf einen Letzten, der an einer Wand klebt.
          if (d > (g.art === 'hund' ? 3.6 : 7) && g.uhr > 5 && !freieBahn(g, h)) { const a = zu + ((g.nr + Math.floor(g.uhr / 6)) % 2 ? 1.25 : -1.25); wx = Math.cos(a) * 1.15; wz = Math.sin(a) * 1.15; }
          if (dran && !S && d < soll + 0.45 && h.y - g.y < 2.2 && g.y - h.y < 2.2) { g.zustand = 'ansage'; g.uhr = 0; g.zielt = zu; g.schiesst = false; holen += 1; if (g.art === 'psst') verschwinden(g); melde('ansage', g); }
          if (S && sieht && dran && g.zustand === 'kommt') { g.zustand = 'ansage'; g.uhr = 0; g.zielt = zu; g.schiesst = true; g.salve = 0; g.vor = [h.vx, h.vz]; holen += 1; melde('ansage', g); }
          break;
        }
        case 'ansage':
          if (g.uhr < w.ansage * zeit * 0.7) { g.zielt = zu; g.vor = [h.vx, h.vz]; }
          if (g.uhr >= w.ansage * zeit) {
            g.zustand = 'schlag'; g.uhr = 0; g.blick = g.zielt;
            if (g.art === 'punk') { const t = Math.max(0.45, d / 13); k.flaschen.push({ x: g.x, y: g.y + 1.7, z: g.z, vx: (dx / t), vy: (h.y + 0.9 - g.y - 1.7) / t + 9 * t, vz: dz / t }); melde('wurf', g); }
            if (g.art === 'zoff') { k.wellen.push({ x: g.x, y: g.y, z: g.z, r: 0.5, traf: false }); melde('welle', g); }
            // Der erste dahin, wo Flo steht, der zweite dahin, wo er hinläuft, der dritte dazwischen und etwas daneben: Stehen bleiben ist falsch, stur geradeaus auch.
            if (g.art === 'bluete') { const quer = (g.nr + Math.round(g.leben)) % 2 ? 1 : -1; for (let i = 0; i < 3; i++) { const lang = (BEUTEL.flug + i * BEUTEL.dann) * zeit; const vor = [0, 0.75, 0.4][i]!; const seit = i === 2 ? 1.3 * quer : 0; const [x, z] = [h.x + h.vx * vor - (dz / d) * seit, h.z + h.vz * vor + (dx / d) * seit]; k.beutel.push({ x, y: bodenHoehe(x, z, h.y + 0.6), z, von: [g.x, g.y + 1.7, g.z], uhr: 0, lang, nr: i }); } melde('wurf', g); }
          }
          break;
        case 'schlag': {
          if (g.schiesst) {
            const S = SCHUETZEN[g.art]!;
            if (g.salve < S.kugeln && g.uhr >= g.salve * S.takt) { gegnerSchuss(k, g, h, S, g.salve, e.schwer); g.salve += 1; melde('schuss', { ...g, x: g.x + Math.cos(g.zielt) * 0.8, z: g.z + Math.sin(g.zielt) * 0.8 }); }
            if (g.uhr > 0.25 + S.kugeln * S.takt) { g.zustand = 'erholt'; g.uhr = 0; g.schiesst = false; g.wankt = standfest(g.art); g.pause = (w.pause + 0.9) * (0.8 + ((g.nr * 37) % 10) / 22) * zeit; }
            break;
          }
          const lang = g.art === 'hund' ? 0.42 : g.art === 'chef' ? ANSTURM.dauer : 0.2;
          if (g.art === 'chef') { wx = Math.cos(g.zielt) * ANSTURM.mal; wz = Math.sin(g.zielt) * ANSTURM.mal; }
          if (g.art === 'hund') { wx = Math.cos(g.zielt) * 1.7; wz = Math.sin(g.zielt) * 1.7; }
          if (g.art !== 'punk' && g.art !== 'zoff' && g.art !== 'bluete' && g.art !== 'chef' && g.art !== 'hund' && d > 0.95 && d < w.reich) { const v = Math.min(0.5, d - 0.95) * Math.min(1, ihre * 14); g.x += Math.cos(g.zielt) * v; g.z += Math.sin(g.zielt) * v; }
          const reich = g.art === 'hund' ? 0.95 : g.art === 'chef' ? 1.15 : w.reich;
          // Getroffen wird erst, wenn die Faust da ist.
          if (g.art !== 'punk' && g.art !== 'zoff' && g.art !== 'bluete' && (g.art === 'chef' || g.art === 'hund' || (g.uhr <= 0.14 && (g.art === 'psst' || g.uhr >= 0.08))) && d < reich && h.y - g.y < 1.05 && g.y - h.y < 1.6 && Math.abs(winkel(zu - g.zielt)) < 1.05) verletzt(g);
          if (g.art === 'chef' && g.uhr > lang) { g.zustand = 'taumelt'; g.uhr = -ANSTURM.benommen; g.wankt = 1; g.pause = w.pause * zeit; g.vx *= 0.3; g.vz *= 0.3; melde('benommen', g); break; }
          // Nur wer ins Leere greift, ist danach benommen: Nach einem Treffer läuft bei Flo noch der lange Schutz.
          if (g.art === 'psst' && g.uhr > lang && k.schutz < 0.9) { g.zustand = 'taumelt'; g.uhr = -NEBEN.benommen; g.wankt = 1; g.pause = w.pause * zeit; melde('benommen', g); break; }
          // Der Eimer ist leer: Erst wenn alle drei geplatzt sind, sucht sie nach dem nächsten.
          if (g.art === 'bluete') { if (!k.beutel.length) { g.zustand = 'taumelt'; g.uhr = -BEUTEL.benommen; g.wankt = 1; g.pause = w.pause * zeit; melde('benommen', g); } break; }
          if (g.uhr > lang) { g.zustand = 'erholt'; g.uhr = 0; g.wankt = standfest(g.art); g.pause = w.pause * (0.8 + ((g.nr * 37) % 10) / 22) * zeit; }
          break;
        }
        case 'erholt': if (g.uhr > 0.55) { g.zustand = 'kommt'; g.uhr = 0; } break;
        case 'taumelt': if (g.uhr > 0.45) { g.zustand = 'kommt'; g.uhr = 0; g.pause = Math.max(g.pause, 0.45); } break;
        default:
      }
      if (g.zustand === 'taumelt' || (g.zustand === 'schlag' && g.art !== 'hund' && g.art !== 'chef')) { g.vx *= 1 - Math.min(1, 5 * ihre); g.vz *= 1 - Math.min(1, 5 * ihre); }
      else { const f = 1 - Math.exp(-9 * ihre); g.vx += (wx * w.tempo - g.vx) * f; g.vz += (wz * w.tempo - g.vz) * f; }
    }
    // Sie drängeln sich nicht ineinander und stehen Flo nicht auf den Füßen.
    if (steht(g)) for (const o of k.leute) if (o !== g && steht(o)) { const [ax, az] = [g.x - o.x, g.z - o.z]; const q = Math.hypot(ax, az) || 0.01; if (q < 1.15) { g.x += (ax / q) * (1.15 - q) * 0.5; g.z += (az / q) * (1.15 - q) * 0.5; } }
    if (steht(g) && !luft && d < 0.75) { g.x -= (dx / d) * (0.75 - d); g.z -= (dz / d) * (0.75 - d); }
    const p = frei(g.x + g.vx * ihre, g.z + g.vz * ihre, g.y);
    const y = bodenHoehe(p.x, p.z, g.y + 0.6);
    if (Math.abs(y - g.y) < 1.4) { g.x = p.x; g.z = p.z; g.y = y; } else { g.vx = g.vz = 0; if (g.zustand === 'weg') g.uhr = 9; }
  }
  k.leute.push(...dazu);
  k.leute = k.leute.filter((g) => !(g.zustand === 'weg' && g.uhr > 3.5));
  // Ein getroffenes Trugbild ist Rauch, und ohne den Echten sind es alle.

  const verpufft = () => { const da = k.leute.some((g) => g.art === 'niemand' && !g.trug && steht(g)); k.leute = k.leute.filter((g) => { if (!g.trug || (da && steht(g))) return true; melde('wolke', g); return false; }); };
  verpufft();

  // --- Die Helfer --- Jeder nimmt sich einen anderen vor. Wer gerade mit einem Helfer rangelt, kommt so lange nicht zum Ausholen.
  for (const q of k.helfer) {
    q.uhr += dt;
    let g = k.leute.find((w) => w.nr === q.ziel && steht(w));
    if (!g && q.zustand !== 'haut') {
      g = k.leute.filter((w) => steht(w) && w.art !== 'hund' && Math.abs(w.y - q.y) < 2 && !k.helfer.some((o) => o !== q && o.ziel === w.nr)).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
      q.ziel = g?.nr ?? -1;
    }
    let [wx, wz] = [0, 0];
    if (g) {
      const [dx, dz] = [g.x - q.x, g.z - q.z]; const d = Math.hypot(dx, dz) || 0.01;
      q.blick += winkel(Math.atan2(dz, dx) - q.blick) * Math.min(1, 10 * dt);
      if (q.zustand === 'haut') {
        if (!q.traf && q.uhr >= HILFT.trifft) {
          q.traf = true;
          if (d < 2.2) {
            g.leben -= HILFT.kraft; g.vx += (dx / d) * 2.5; g.vz += (dz / d) * 2.5;
            if (g.leben <= 0.001) { g.zustand = 'sitzt'; g.uhr = 0; melde('genug', g); } else if (g.zustand === 'kommt') { g.pause = Math.max(g.pause, 0.9); g.blick = Math.atan2(-dz, -dx); }
          }
        }
        if (q.uhr >= HILFT.dauer) { q.zustand = 'rennt'; q.uhr = 0; q.traf = false; }
      } else if (d < 1.45) { q.zustand = 'haut'; q.uhr = 0; q.traf = false; }
      else { q.zustand = 'rennt'; [wx, wz] = [(dx / d) * HILFT.tempo, (dz / d) * HILFT.tempo]; }
    } else if (q.zustand !== 'haut' || q.uhr >= HILFT.dauer) {
      // Nichts mehr zu tun: zurück zu Flo, ein paar Schritte Abstand.
      const [dx, dz] = [h.x - q.x, h.z - q.z]; const d = Math.hypot(dx, dz) || 0.01; const weit = d > 4.5 + q.nr * 0.5;
      q.zustand = weit ? 'rennt' : 'schaut'; if (weit) [wx, wz] = [(dx / d) * HILFT.tempo * 0.8, (dz / d) * HILFT.tempo * 0.8];
      q.blick += winkel(Math.atan2(dz, dx) - q.blick) * Math.min(1, 6 * dt);
    }
    const f = 1 - Math.exp(-9 * dt); q.vx += (wx - q.vx) * f; q.vz += (wz - q.vz) * f;
    for (const o of k.helfer) if (o !== q) { const [ax, az] = [q.x - o.x, q.z - o.z]; const w = Math.hypot(ax, az) || 0.01; if (w < 1) { q.x += (ax / w) * (1 - w) * 0.5; q.z += (az / w) * (1 - w) * 0.5; } }
    const p = frei(q.x + q.vx * dt, q.z + q.vz * dt, q.y); const y = bodenHoehe(p.x, p.z, q.y + 0.6);
    if (Math.abs(y - q.y) < 1.4) { q.x = p.x; q.z = p.z; q.y = y; } else q.vx = q.vz = 0;
  }

  if (mitWaffen) feuerTakt(k, h, mitWaffen, !!e.feuer, dt, ihre, { melde: (was, o, mehr) => er.push({ was, x: o.x, y: o.y + 1.1, z: o.z, ...(o.art ? { art: o.art } : {}), ...mehr }), treffen, verletzt, laden });
  else if (k.kugeln.length) k.kugeln = [];
  verpufft();

  // --- Schallwellen: Ringe über dem Boden, jeder trifft höchstens einmal ---
  k.wellen = k.wellen.filter((q) => {
    const vorher = q.r; q.r += WELLE.tempo * ihre;
    const d = Math.hypot(q.x - h.x, q.z - h.z);
    if (!q.traf && d > vorher - 1.1 && d < q.r + 0.3 && h.y < q.y + WELLE.hoch && h.y > q.y - 1.5) { if (k.schutz <= 0) q.traf = true; verletzt(q); }
    return q.r < WELLE.weit;
  });

  // --- Farbbeutel: platzen da, wo der Kreis am Boden ist ---
  k.beutel = k.beutel.filter((q) => {
    q.uhr += ihre; if (q.uhr < q.lang) return true;
    if (Math.hypot(q.x - h.x, q.z - h.z) < BEUTEL.weit && h.y < q.y + 1.1 && h.y > q.y - 1.5) verletzt(q);
    er.push({ was: 'klecks', x: q.x, y: q.y + 0.15, z: q.z, farbe: BEUTEL.farben[q.nr % 3]!, kraft: 0.5 });
    return false;
  });

  // --- Flaschen: fliegen im Bogen und zerspringen am Boden ---
  k.flaschen = k.flaschen.filter((q) => {
    q.vy -= 18 * ihre; q.x += q.vx * ihre; q.y += q.vy * ihre; q.z += q.vz * ihre;
    if (Math.hypot(q.x - h.x, q.z - h.z) < 0.6 && q.y > h.y - 0.1 && q.y < h.y + 1.7) { const war = k.schutz > 0; verletzt({ x: q.x - q.vx, z: q.z - q.vz }); if (!war) { melde('klirr', { x: q.x, y: q.y - 1.1, z: q.z }); return false; } }
    if (q.y < bodenHoehe(q.x, q.z, q.y + 0.5)) { melde('klirr', { x: q.x, y: q.y - 1.1, z: q.z }); return false; }
    return true;
  });
  return { k, h, ereignisse: er };
}

/** Punkte für eine Truppe, nach Länge der besten Folge und übrigen Herzen. */
export const lohn = (arten: readonly GegnerArt[], herzen: number) => arten.reduce((n, a) => n + WERTE[a].punkte, 0) + herzen * 5;

/** Wer k. o. ist, liegt eine Weile da und ist dann einfach weg. Auch wenn der Auftrag längst vorbei ist. */
export type Liegender = { g: Gegner; /** Seit wann, in Sekunden Spielzeit. */ seit: number };
export const LIEGT_LANG = 150;
/** Mehr passen nicht ins Bild; dann gehen die ältesten zuerst. */
export const LIEGT_MAX = 14;
/** Sammelt ein, wer neu liegt, und lässt verschwinden, wer lange genug lag. Bekommt sonst dieselbe Liste zurück. */
export function liegenTakt(alt: readonly Liegender[], k: Kampf | null, zeit: number): readonly Liegender[] {
  const neu = k?.leute.filter((g) => g.zustand === 'sitzt' && g.uhr > 1.6 && Math.hypot(g.vx, g.vz) < 0.2) ?? [];
  const alle = alt.filter((q) => zeit - q.seit < LIEGT_LANG && zeit >= q.seit);
  if (!neu.length) return alle.length === alt.length ? alt : alle;
  k!.leute = k!.leute.filter((g) => !neu.includes(g));
  return [...alle, ...neu.map((g) => ({ g: { ...g }, seit: zeit }))].slice(-LIEGT_MAX);
}
