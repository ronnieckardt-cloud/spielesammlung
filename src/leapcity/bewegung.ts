import { FEDERT, SEILE, obenAuf, STANGEN, baeumeNah, dingeNah, seilPunkt, stangenNah, type Ding } from './dinge';
import { WASSER, bodenHoehe, dachNeigung, deckeUeber, grund, hinaus, imLand, imWasser, lokal, nahe, neigung, randHoehe, teichBei, zumRand, type Haus } from './stadt';
import { PFEILER, felsenNah, spiegel, stroemung } from './wasser';

/**
 * Flos Bewegung — rein, getestet, das Herz des Spiels.
 *
 * **Ein Knopf.** Halten lädt die Federsohlen, Loslassen springt; je länger, desto weiter. Wer geladen über eine Kante läuft,
 * springt dort von allein ab, also immer im besten Augenblick. In der Luft gibt ein Tipp einen zweiten Sprung, an der Wand
 * stößt er sich ab.
 *
 * **Parkour.** Was im Weg steht, wird überwunden: Von allein steigt Flo nur ordentlich darüber und verliert Tempo; mit ÜBER nimmt er es
 * im Katzensprung, mit einer Flanke oder seitlich und wird dabei schneller. An einer Wand trägt der Anlauf ein paar Schritte hinauf,
 * danach klettert er Griff für Griff bis an die Kante, hängt dort und zieht sich hoch. Wer tief fällt und nicht abrollt, verliert Schwung.
 *
 * **Echte Kräfte.** Dächer sind schräg: Bergauf kostet Tempo, bergab bringt es welches. Wer im Hinauflaufen abspringt, nimmt den
 * Schwung nach oben mit, wer auf einem Hang landet, der mit ihm fällt, landet weich und wird schneller. An Stangen schwingt
 * man als Pendel, Markisen werfen zurück, was man an Fall mitbringt, und Baumkronen bremsen.
 */
import type { Rad } from './rad';
export type P3 = { x: number; y: number; z: number };
export type Modus = 'boden' | 'luft' | 'wand' | 'seil' | 'stange' | 'ueber' | 'kante' | 'schwimmt' | 'boot';
/** Wie ein Hindernis genommen wird. `auf`: Dahinter ist kein Platz, also oben drauf. `hoch`: zu hoch zum Überspringen, also ein Klimmzug. */
export type Ueberart = 'huerde' | 'kong' | 'flanke' | 'lazy' | 'dash' | 'auf' | 'hoch';
export type Ueber = { art: Ueberart; t: number; dauer: number; ax: number; ay: number; az: number; bx: number; by: number; bz: number; /** Oberkante, und wo auf dem Weg (0 bis 1) das Hindernis liegt. */ oben: number; vor: number; nach: number; /** Tempo danach. */ aus: number; stil: boolean };
export type Held = P3 & {
  vx: number; vy: number; vz: number; modus: Modus;
  /** Blickrichtung: 0 = +x, wächst zu +z. */
  blick: number;
  /** Wand, an der man läuft: Haus und Außenrichtung. */
  wand: { haus: Haus; nx: number; nz: number } | null;
  seil: { nr: number; t: number; v: number } | null;
  /** Schwingen: Winkel aus der Senkrechten, Winkeltempo, Schwungrichtung und Platz auf der Stange. */
  stange: { /** Der Tipp kam im falschen Augenblick: Er gilt, sobald es wieder in diese Richtung schwingt. */ los?: number; nr: number; w: number; v: number; dx: number; dz: number; p: number } | null;
  /** Mitten in einer Überwindung. */
  ueber: Ueber | null;
  /** Der letzte Griff: Zwei Mauern hintereinander nimmt niemand gleich. */
  zuletzt?: Ueberart;
  /** An der Dachkante hängend; `zieht` läuft beim Hochziehen von 0 bis 1. */
  kante: { haus: Haus; nx: number; nz: number; oben: number; zieht: number; x: number; z: number } | null;
  /** 0 bis 1: wie weit die Sohlen gespannt sind. −1 = dieser Druck war kein Sprung. */
  ladung: number;
  luftspruenge: number;
  /** Größer als null: Flo macht sich klein und rollt beim Aufsetzen sauber ab. */
  rollt: number;
  /** Steht auf etwas so Schmalem, dass er balanciert; fürs Bild. */
  schmal: boolean;
  /** Sekunden im jetzigen Zustand. */
  dauer: number;
  gedrueckt: boolean;
  /** Sperre gegen sofortiges Wiederankleben. */
  wandpause: number;
  /** Läuft nach einem Satz über ein Hindernis ab, nur fürs Bild. */
  satz: number;
  /** 0 bis 1: Fluss. Wächst mit gelungenen Aktionen und macht schneller. */
  fluss: number;
  /** Aktionen hintereinander, ohne stehen zu bleiben. */
  kette: number;
  /** Letzter Absprung: 1 = links, −1 = rechts; fürs Bild. */
  bein: number;
  /** Steigung unter den Füßen, in Laufrichtung und quer; fürs Bild. */
  hang: number;
  rutscht: boolean;
  /** So lange schiebt ein gehaltener Knopf den Sprung noch weiter (Sekunden). */
  schub: number;
  /** Dieser Druck lädt für einen gezielten Sprung: Loslassen springt. */
  laedt: boolean;
  /** Über die Kante gelaufen statt gesprungen: Ein Tipp kurz danach zählt noch als Absprung. */
  gefallen: boolean;
  /** In der Luft zu früh getippt: springt gleich beim Aufsetzen. */
  gleich: boolean;
  /** Nur auf dem Trial-Rad gesetzt (`rad.ts`), dann gelten dessen Regeln. */
  rad?: Rad;
};
/** `x`/`z` zeigt in der Welt, wohin man will, Länge 0 bis 1. */
export type Eingabe = { x: number; z: number; knopf: boolean; /** Im Wasser: So lange gehalten, taucht er. */ tauch?: boolean; /** In der Luft: abrollen; an der Kante: loslassen. */ rolle?: boolean; /** Am Boden: das nächste Hindernis im Stil nehmen. */ ueber?: boolean; /** Im Lauf springt schon der Druck, Halten macht den Sprung länger. Ohne das lädt jeder Druck, und erst Loslassen springt. */ sofort?: boolean; /** Nur Rad: Vorderrad hoch, oder Hinterrad hoch. */ hoch?: boolean; vorn?: boolean };
export const KEINE: Eingabe = { x: 0, z: 0, knopf: false };
export type Koennen = { sprung: number; luft: number; luftspruenge: number; wand: number; tempo: number; /** Schwung nach einer Überwindung im Stil, Zeit für ROLLE, Kraft an der Kante, wie lange der Fluss hält. */ stil: number; rolle: number; zug: number; fluss: number };
export const ANFANG: Koennen = { sprung: 1, luft: 1, luftspruenge: 1, wand: 1, tempo: 1, stil: 1, rolle: 1, zug: 1, fluss: 1 };
export type Ereignis = 'raus' | 'zug' | 'rums' | 'sprung' | 'gross' | 'luftsprung' | 'wandsprung' | 'perfekt' | 'landung' | 'gleiten' | 'rolle' | 'wand' | 'dach' | 'satz' | 'feder' | 'seil' | 'seilende' | 'stange' | 'schwung' | 'laub' | 'huerde' | 'kong' | 'flanke' | 'lazy' | 'dash' | 'hoch' | 'kante' | 'armsprung' | 'sauber' | 'hart' | 'praezise' | 'wasser' | 'fuss' | 'abgang' | 'stoss' | 'punkt' | 'kissen' | 'hopser' | 'pogo' | 'stoppie' | 'wandtrick';

export const SCHRITT = 1 / 120;
export const SCHWERE = 27;
export const LAUF = 11;
export const V_MAX = 60;
/** So lange dauert volles Aufladen. */
export const LADEZEIT = 0.5;
export const RADIUS = 0.45;
/** So viel Platz braucht Flo über den Füßen. */
const KOPF = 1.75;
/** Abspringen so kurz nach dem Aufsetzen zählt als perfekt. */
const TAKTZEIT = 0.2;
/** So lange nach der Kante darf man noch abspringen, und so lange vor dem Boden schon tippen. */
export const NACHSICHT = 0.16;
/** So lange wächst ein Sprung, solange der Knopf gehalten wird. */
export const SCHUBZEIT = 0.4;
/** Ab diesem Tempo springt Flo aus dem Lauf, darunter zielt er. */
const IMLAUF = 3.5;
/** Steiler als das hält keine Sohle: Man rutscht. */
export const RUTSCH = 1.32;
/** Von der Stange bis zu den Füßen. */
export const ARM = 2.05;
/** Von der Dachkante bis zu den Füßen, wenn Flo daran hängt. */
export const GRIFF = 2;
/** So schnell klettert Flo, Meter je Sekunde. */
export const KLETTERN = 4.4;
/** Höher springt niemand mehr darüber: Ab hier zieht Flo sich hoch. */
export const VAULT = 1.75;
/** So lange bleibt er nach dem Tipp auf ROLLE klein. */
export const ROLLZEIT = 0.5;
/** Danach geht es so lange nicht noch einmal: Wer nur hämmert, trifft es nicht verlässlich. */
const ROLLPAUSE = 0.36;

export const heldAmStart = (p: Partial<Held> = {}): Held => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, modus: 'luft', blick: 0, wand: null, seil: null, stange: null, ueber: null, kante: null, ladung: 0, luftspruenge: 1, rollt: -1, schmal: false, dauer: 0, gedrueckt: false, wandpause: 0, satz: 0, fluss: 0, kette: 0, bein: 1, hang: 0, rutscht: false, schub: 0, laedt: false, gefallen: false, gleich: false, ...p });
export const tempo = (h: Held) => Math.hypot(h.vx, h.vy, h.vz);
export const lauftempo = (h: Held, k: Koennen) => LAUF * k.tempo * (1 + 0.45 * h.fluss);
export const sprungkraft = (ladung: number, k: Koennen) => (10.5 + 13 * Math.max(0, Math.min(1, ladung))) * Math.sqrt(k.sprung);
const schub = (ladung: number, k: Koennen) => (2 + 5.5 * Math.max(0, ladung)) * Math.sqrt(k.sprung);
/** Wie schnell man in Richtung einer Steigung noch läuft, waagerecht gemessen. */
export const hangFaktor = (s: number) => (1 / Math.sqrt(1 + s * s)) * (s > 0 ? 1 - 0.2 * Math.min(1, s / 2) : 1 + 0.4 * Math.min(1, -s));

/** Höhe dessen, worauf man stehen kann: Häuser und Dinge. */
export function standHoehe(x: number, z: number, y: number): number {
  let b = bodenHoehe(x, z, y);
  for (const d of dingeNah(x, z, 0.25)) { const o = obenAuf(d, x, z); if (o > b && o <= y) b = o; }
  return b;
}
/** Steigung unter den Füßen; auf Kisten und Mauern steht man eben. */
export function steigung(x: number, z: number, y: number): [number, number] {
  for (const d of dingeNah(x, z, 0.25)) if (Math.abs(obenAuf(d, x, z) - y) < 0.12) { if (d.art !== 'rampe') return [0, 0]; const s = (d.y1 - d.y0) / d.b; return [d.c * s, d.s * s]; }
  return neigung(x, z, y);
}

/** Ist über einer Kante Platz? Im Haus liegt manches Regal gleich unter der Decke, da zieht sich niemand hinauf. */
const obenFrei = (h: Held, oben: number) => deckeUeber(h.x, h.z, h.y) > oben + 1;
function ausHaeusern(h: Held): Held['wand'] {
  let wand: Held['wand'] = null;
  // Mehrmals: Aus dem einen Haus geschoben, kann man noch im nächsten stehen.
  for (let runde = 0; runde < 4; runde++) {
    let da = false;
    for (const k of nahe(h.x, h.z, RADIUS)) {
      // Unter einer Brücke ist Luft; über der Dachfläche auch. Kleine Stufen nimmt man im Gehen.
      if (h.y + 1.6 < k.y0 || h.y >= randHoehe(k, h.x, h.z) - (h.modus === 'boden' ? 0.38 : 0.04)) continue;
      // Wer eben noch über dem Dach war, landet darauf. Ohne das warf ein schneller Fall einen seitlich aus dem Haus.
      if (h.modus === 'luft' && h.vy < 0 && h.y - h.vy * SCHRITT >= randHoehe(k, h.x - h.vx * SCHRITT, h.z - h.vz * SCHRITT) - 0.04) continue;
      const p = hinaus(k, h.x, h.z, RADIUS, runde > 1);
      if (!p) continue;
      da = true;
      h.x = p.x; h.z = p.z;
      wand = { haus: k, nx: p.nx, nz: p.nz };
      const r = h.vx * p.nx + h.vz * p.nz;
      if (r < 0) { h.vx -= p.nx * r; h.vz -= p.nz * r; }
    }
    if (!da) break;
  }
  return wand;
}
/** Schiebt aus Dingen heraus und meldet das, gegen das man lief. */
function ausDingen(h: Held): Ding | null {
  let traf: Ding | null = null;
  for (const k of dingeNah(h.x, h.z, RADIUS)) {
    if (h.y >= obenAuf(k, h.x, h.z) - (k.art === 'rampe' ? 0.35 : 0.05) || h.y + 1.6 <= k.y0) continue;
    const p = hinaus(k, h.x, h.z, RADIUS);
    if (!p) continue;
    traf = k; h.x = p.x; h.z = p.z;
  }
  return traf;
}

/** Was in Laufrichtung im Weg steht: ab wo, bis wohin, wie hoch, und wie gerade man darauf zuläuft (1 = frontal). */
export type Huerde = { d: Ding; ab: number; /** Unendlich, wenn dahinter kein Platz zum Landen ist. */ bis: number; hoch: number; gerade: number };
const NICHT_UEBER: ReadonlySet<Ding['art']> = new Set(['rampe', 'kissen', 'stamm', 'laterne', 'schirm', 'markise', 'stand', 'pfosten']);
export function hindernis(h: P3, ux: number, uz: number, weite: number): Huerde | null {
  const imWeg = (x: number, z: number, r: number, ueber: number) => dingeNah(x, z, r).filter((q) => obenAuf(q, x, z) > h.y + ueber && q.y0 < h.y + 1.2);
  for (let s = 0; s <= weite; s += 0.1) {
    const [x, z] = [h.x + ux * s, h.z + uz * s];
    const da = imWeg(x, z, 0.12, 0.38);
    if (!da.length) { if (s > 0 && nahe(x, z, 0.1).some((q) => h.y + 1 > q.y0 && h.y < randHoehe(q, x, z) - 0.3)) return null; continue; }
    const d = da.reduce((a, b) => (b.y1 > a.y1 ? b : a));
    if (NICHT_UEBER.has(d.art) || d.y1 - h.y > 4.2) return null;
    const rad = [Math.abs(ux * d.c + uz * d.s), Math.abs(-ux * d.s + uz * d.c)] as const;
    // Die Seite, auf die man trifft: die, deren Rand auf dem Weg hierher zuletzt überschritten wurde.
    const [lx, lz] = [(x - ux * 0.12 - d.x) * d.c + (z - uz * 0.12 - d.z) * d.s, -(x - ux * 0.12 - d.x) * d.s + (z - uz * 0.12 - d.z) * d.c];
    const gerade = d.b === d.t && d.b < 1.7 ? 1 : Math.abs(lx) - d.b / 2 > Math.abs(lz) - d.t / 2 ? rad[0] : rad[1];
    let bis = Infinity;
    for (let q = s + 0.3; q < s + 3.6; q += 0.12) {
      const [px, pz] = [h.x + ux * q, h.z + uz * q];
      if (imWeg(px, pz, RADIUS + 0.05, 0.3).length) continue;
      const y = standHoehe(px, pz, h.y + 0.4);
      if (nahe(px, pz, RADIUS + 0.02).some((w) => y + 1.6 > w.y0 && y < randHoehe(w, px, pz) - 0.3) || imWasser(px, pz)) break;
      bis = q; break;
    }
    return { d, ab: s, bis, hoch: d.y1 - h.y, gerade };
  }
  return null;
}
const weich = (t: number) => t * t * (3 - 2 * t);
/** Wo Flo in einer Überwindung gerade ist. */
function ueberOrt(u: Ueber): P3 {
  const t = Math.min(1, u.t);
  if (u.art === 'hoch') {
    // Erst an die Wand, dann mit den Armen hinauf, zum Schluss ein Bein über die Kante.
    const g = u.vor * Math.min(1, t / 0.28) + (1 - u.vor) * weich(Math.max(0, (t - 0.62) / 0.38));
    return { x: u.ax + (u.bx - u.ax) * g, z: u.az + (u.bz - u.az) * g, y: u.ay + (u.by - u.ay) * weich(Math.min(1, t / 0.82)) };
  }
  const g = t;
  // Über der Kante müssen die Füße oben sein, davor und dahinter dürfen sie tief bleiben.
  const mitte = (u.vor + u.nach) / 2;
  const [y0, y1] = [u.ay + (u.by - u.ay) * g, u.oben + (u.art === 'huerde' ? 0.16 : 0.05)];
  const s = g < mitte ? Math.min(1, g / Math.max(0.12, mitte)) : Math.min(1, (1 - g) / Math.max(0.12, 1 - mitte));
  const hub = Math.max(0, y1 - (u.ay + (u.by - u.ay) * mitte));
  return { x: u.ax + (u.bx - u.ax) * g, z: u.az + (u.bz - u.az) * g, y: y0 + hub * Math.sin((Math.PI / 2) * Math.min(1, s * 1.25)) };
}
/** Beginnt eine Überwindung. Welche es wird, sagen Höhe, Tiefe, Winkel und Tempo — wie im richtigen Parkour. */
function ueberwinden(h: Held, q: Huerde, ux: number, uz: number, vh: number, stil: boolean, k: Koennen): Ereignis {
  // Ohne ÜBER steigt er auf alles Breite hinauf, mit ÜBER geht es in einem Zug darüber.
  const drueber = q.bis < Infinity && q.hoch <= VAULT && (stil || q.bis - q.ab < 2.2);
  const art: Ueberart = q.hoch > VAULT ? 'hoch' : !drueber ? 'auf' : q.hoch < 0.72 ? 'huerde' : q.gerade < 0.82 ? 'lazy' : q.bis - q.ab > 2.6 ? 'dash' : vh > 8.4 && !(h.zuletzt === 'kong' && h.dauer < 3) ? 'kong' : 'flanke';
  const weg = drueber ? q.bis : q.ab + 0.6;
  const [bx, bz] = [h.x + ux * weg, h.z + uz * weg];
  const unten = standHoehe(bx, bz, h.y + 0.4);
  // Geht es dahinter tief hinunter, endet die Überwindung in der Luft.
  const by = drueber ? Math.max(unten, h.y - 0.5) : q.d.y1;
  const v = Math.max(vh, 5.5);
  const dauer = art === 'hoch' ? (0.34 + q.hoch * 0.17) * (stil ? 0.8 : 1) / Math.sqrt(k.wand * k.zug) : Math.max(0.2, Math.min(0.6, weg / (v * (stil ? 1 : 0.86)))) + (art === 'auf' ? 0.08 : 0);
  const aus = drueber ? (stil ? Math.max(vh, 7) * 1.06 * k.stil : vh * 0.84) : stil ? Math.max(4, vh * 0.7) : Math.min(5, vh * 0.5);
  h.ueber = { art, t: 0, dauer, ax: h.x, ay: h.y, az: h.z, bx, by, bz, oben: q.d.y1, vor: art === 'hoch' ? Math.max(0, q.ab - 0.4) / weg : q.ab / weg, nach: drueber ? Math.max(q.ab, q.bis - RADIUS) / weg : 1, aus, stil };
  h.zuletzt = art;
  h.blick = Math.atan2(uz, ux);
  h.vx = ux * v; h.vz = uz * v; h.vy = 0;
  h.bein = -h.bein;
  return art === 'hoch' ? 'hoch' : stil && art !== 'auf' ? art : 'satz';
}

type Melden = (e: Ereignis, kraft?: number) => void;

// --- Im Wasser ---
/** So tief hängen die Füße unter dem Wasserspiegel, wenn er an der Oberfläche schwimmt. Ist es flacher, steht er. */
export const TREIBT = 1.3;
const STEHT = 1.12;
export const SCHWIMMT = 4.2;
const TAUCHT = 3;
/** Schwimmen: Der Stick zieht, TAUCHEN drückt ihn hinunter, sonst treibt er von selbst auf. Ans Ufer kommt er, indem er darauf zuschwimmt. */
function schwimmSchritt(h: Held, e: Eingabe, k: Koennen, druck: boolean, wx: number, wz: number, will: number, wechsel: (m: Modus) => void, melden: Melden) {
  const dt = SCHRITT;
  const s = spiegel(h.x, h.z);
  if (s === null) { h.y = standHoehe(h.x, h.z, h.y + TREIBT + 0.9); h.vy = 0; wechsel('boden'); return; }
  const oben = h.y > s - TREIBT - 0.12;
  const v = (oben ? SCHWIMMT : TAUCHT) * will * k.tempo;
  const z = 1 - Math.exp(-(will > 0.05 ? 3.2 : 1.6) * dt);
  h.vx += (wx * v - h.vx) * z; h.vz += (wz * v - h.vz) * z;
  const auf = e.tauch ? -2.6 : Math.max(-3, Math.min(2.4, (s - TREIBT - h.y) * 4));
  h.vy += (auf - h.vy) * (1 - Math.exp(-3.4 * dt));
  // Vom Turm kommt man mit Schwung an: Das Wasser bremst, der Boden auch.
  h.x += h.vx * dt; h.z += h.vz * dt; h.y += h.vy * dt;
  for (const q of PFEILER) if (Math.abs(q.x - h.x) < 9 && Math.abs(q.z - h.z) < 9) { const p = hinaus(q, h.x, h.z, RADIUS); if (p) { h.x = p.x; h.z = p.z; } }
  for (const q of felsenNah(h.x, h.z, RADIUS)) { const d = Math.hypot(h.x - q.x, h.z - q.z) || 0.01; if (d < q.r + RADIUS) { h.x = q.x + ((h.x - q.x) / d) * (q.r + RADIUS); h.z = q.z + ((h.z - q.z) / d) * (q.r + RADIUS); } }
  h.y = Math.max(h.y, grund(h.x, h.z) + 0.12);
  if (will > 0.1) { const a = Math.atan2(wz, wx) - h.blick; h.blick += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-6 * dt)); }
  // Das Ufer: Ist dort, wohin er will, etwas zum Stehen, steigt er hinaus. Beckenrand und Böschung sind dasselbe.
  if (oben && will > 0.2) for (const w of [0.55, 0.95]) {
    const [x, zz] = [h.x + wx * w, h.z + wz * w];
    const y = standHoehe(x, zz, s + 0.75);
    if (y > s - STEHT + 0.06 && zumRand(x, zz) > 1 && !nahe(x, zz, RADIUS).some((q) => q.art !== 'bruecke' && y < randHoehe(q, x, zz) - 0.4)) { const rand = y > s - 0.2; h.x = x; h.z = zz; h.y = y; h.vx = wx * 2.4; h.vz = wz * 2.4; h.vy = 0; h.satz = rand ? 0.35 : 0; wechsel('boden'); melden('raus', rand ? 1 : 0); return; }
  }
  // Ein Satz aus dem Wasser, wie ein Delfin.
  if (druck && oben) { h.vy = 9.8; h.y += 0.25; h.vx *= 1.25; h.vz *= 1.25; h.ladung = -1; wechsel('luft'); melden('sprung', 0.4); }
  const l = zumRand(h.x, h.z); if (l < 1) { h.x -= h.vx * dt * 2; h.z -= h.vz * dt * 2; h.vx = h.vz = 0; }
}
/** Bis hierher kommt ein Kanu ans Ufer heran, von der Flussmitte aus. */
export const FAHRRINNE = 7.4;
export const BOOTSTEMPO = 6.4;
/** Kanu: Der Bug dreht sich dorthin, wohin der Stick zeigt, das Paddeln geht von selbst. Der Knopf ist ein kräftiger Zug, einer nach dem anderen. */
function bootSchritt(h: Held, druck: boolean, wx: number, wz: number, will: number, melden: Melden) {
  const dt = SCHRITT;
  const f = stroemung(h.x, h.z);
  h.y = WASSER + 0.06; h.vy = 0;
  const vor = h.vx * Math.cos(h.blick) + h.vz * Math.sin(h.blick);
  if (will > 0.08) { const a = Math.atan2(wz, wx) - h.blick; const d = Math.atan2(Math.sin(a), Math.cos(a)); h.blick += Math.max(-2.1 * dt, Math.min(2.1 * dt, d * 3.4 * dt)); }
  const [c, s] = [Math.cos(h.blick), Math.sin(h.blick)];
  // Ein Boot gleitet vorwärts leicht und seitwärts schwer.
  const zieht = will * Math.max(0.15, wx * c + wz * s);
  let v = vor + (BOOTSTEMPO * zieht - vor) * (1 - Math.exp(-(will > 0.08 ? 1.25 : 0.55) * dt));
  if (druck && h.wandpause === 0) { v = Math.min(BOOTSTEMPO * 1.5, v + 2.6); h.wandpause = 0.55; h.bein = -h.bein; melden('zug'); }
  const quer = (-h.vx * s + h.vz * c) * Math.exp(-3.2 * dt);
  h.vx = c * v - s * quer; h.vz = s * v + c * quer;
  // Die Ilm zieht mit, in der Mitte am stärksten.
  const zug = 1.5 * Math.max(0.2, 1 - f.d / 9);
  h.x += (h.vx + f.x * zug) * dt; h.z += (h.vz + f.z * zug) * dt;
  const stoss = (nx: number, nz: number) => { const hin = h.vx * nx + h.vz * nz; if (hin < 0) { if (hin < -2) melden('rums', Math.min(1, -hin / 7)); h.vx -= hin * 1.35 * nx; h.vz -= hin * 1.35 * nz; } };
  const d0 = stroemung(h.x, h.z).d;
  if (d0 > FAHRRINNE) { const m = stroemung(h.x + 0.01, h.z).d - d0; const n = stroemung(h.x, h.z + 0.01).d - d0; const l = Math.hypot(m, n) || 1; const [nx, nz] = [-m / l, -n / l]; h.x += nx * (d0 - FAHRRINNE); h.z += nz * (d0 - FAHRRINNE); stoss(nx, nz); }
  for (const q of PFEILER) if (Math.abs(q.x - h.x) < 9 && Math.abs(q.z - h.z) < 9) { const p = hinaus(q, h.x, h.z, 0.85); if (p) { h.x = p.x; h.z = p.z; stoss(p.nx, p.nz); } }
  for (const q of felsenNah(h.x, h.z, 1)) { const d = Math.hypot(h.x - q.x, h.z - q.z) || 0.01; if (d < q.r + 0.8) { const [nx, nz] = [(h.x - q.x) / d, (h.z - q.z) / d]; h.x = q.x + nx * (q.r + 0.8); h.z = q.z + nz * (q.r + 0.8); stoss(nx, nz); } }
  if (zumRand(h.x, h.z) < 14) { const zu = h.z > 0 ? -1 : 1; h.z += zu * (14 - zumRand(h.x, h.z)); if (h.vz * zu < 0) h.vz = 0; }
}
export function schritt(h: Held, e: Eingabe, k: Koennen, melden: Melden) {
  const dt = SCHRITT;
  const druck = e.knopf && !h.gedrueckt;
  const los = !e.knopf && h.gedrueckt;
  h.gedrueckt = e.knopf;
  h.dauer += dt;
  h.wandpause = Math.max(0, h.wandpause - dt);
  h.satz = Math.max(0, h.satz - dt);
  const willRoh = Math.hypot(e.x, e.z);
  const will = Math.min(1, willRoh);
  const [wx, wz] = will > 0.05 ? [e.x / willRoh, e.z / willRoh] : [0, 0];
  const wechsel = (m: Modus) => { h.modus = m; h.dauer = 0; h.rutscht = false; if (m !== 'luft') h.gefallen = false; if (m !== 'luft' && m !== 'boden') h.gleich = false; };
  const vh0 = Math.hypot(h.vx, h.vz);
  h.fluss = Math.max(0, h.fluss - dt * ((vh0 < 4 && h.modus === 'boden' ? 0.6 : 0.035) / k.fluss));
  if (h.modus === 'boden' && vh0 < 3 && h.dauer > 0.5) h.kette = 0;
  const gelungen = (f: number) => { h.fluss = Math.min(1, h.fluss + f); h.kette += 1; };
  if (druck) { h.ladung = 0; h.laedt = !e.sofort || h.modus !== 'boden' || vh0 < IMLAUF || will < 0.3; }
  if (!e.knopf) h.schub = 0;
  // Gespannt wird auch schon in der Luft: So sitzt der nächste Sprung gleich beim Aufsetzen.
  if (e.knopf && h.ladung >= 0 && (h.modus === 'boden' || h.modus === 'luft')) h.ladung = Math.min(1, h.ladung + dt / LADEZEIT);
  h.rollt = Math.max(-ROLLPAUSE, h.rollt - dt);
  if (h.modus === 'schwimmt') { schwimmSchritt(h, e, k, druck, wx, wz, will, wechsel, melden); return; }
  if (h.modus === 'boot') { bootSchritt(h, druck, wx, wz, will, melden); return; }
  let steig = 0;
  if (h.modus === 'ueber' && h.ueber) {
    const u = h.ueber;
    // Schon mittendrin getippt: Der Sprung kommt gleich beim Aufsetzen.
    if (druck) h.gleich = true;
    const alt = { x: h.x, y: h.y, z: h.z };
    u.t += dt / u.dauer;
    const p = ueberOrt(u);
    [h.x, h.y, h.z] = [p.x, p.y, p.z];
    h.vy = (h.y - alt.y) / dt;
    if (u.t < 1) return;
    const [ux, uz] = [Math.cos(h.blick), Math.sin(h.blick)];
    h.ueber = null; h.vy = 0; h.vx = ux * u.aus; h.vz = uz * u.aus; h.ladung = e.knopf ? h.ladung : 0;
    const b = standHoehe(h.x, h.z, h.y + 0.42);
    const [gleich, steht] = [h.gleich, h.y - b < 0.45];
    if (steht) { h.y = b; wechsel('boden'); } else { wechsel('luft'); h.gefallen = true; h.vy = -0.5; }
    h.gleich = gleich && steht;
    gelungen(u.stil ? 0.13 : 0.03);
    return;
  }
  if (h.modus === 'kante' && h.kante) {
    const q = h.kante;
    h.luftspruenge = k.luftspruenge;
    const rein = -(e.x * q.nx + e.z * q.nz);
    const [tx, tz] = [-q.nz, q.nx];
    const quer = e.x * tx + e.z * tz;
    h.blick = Math.atan2(-q.nz, -q.nx);
    // Steht dicht daneben ein anderes Dach, hängt er nicht, sondern stützt sich: Sonst steckten die Beine darin.
    const fuss = Math.min(q.oben, standHoehe(h.x, h.z, q.oben + 0.1));
    if (q.zieht > 0) {
      q.zieht += (dt / 0.42) * k.zug;
      const t = Math.min(1, q.zieht);
      const g = weich(Math.max(0, (t - 0.5) / 0.5)) * (RADIUS + 0.5);
      const alt = h.y;
      h.x = q.x - q.nx * g; h.z = q.z - q.nz * g;
      h.y = Math.max(fuss, q.oben - GRIFF + (GRIFF + 0.02) * weich(Math.min(1, t / 0.8)));
      // Auf einem steilen Dach geht es mit dem Knie gleich weiter hinauf, sonst steckte er in den Ziegeln.
      if (g > RADIUS * 0.6) { const dach = Math.max(h.y, randHoehe(q.haus, h.x, h.z)); h.y += (dach - h.y) * Math.min(1, (g - RADIUS * 0.6) / 0.35); if (g > RADIUS + 0.12) h.y = Math.max(h.y, dach - 0.6); }
      h.vy = (h.y - alt) / dt;
      if (druck) h.gleich = true;
      if (t < 1) return;
      h.y = randHoehe(q.haus, h.x, h.z);
      const [lx, lz] = lokal(q.haus, h.x, h.z);
      const [px, pz] = dachNeigung(q.haus, lx, lz);
      const s = 6 * hangFaktor(Math.max(0, -(px * q.nx + pz * q.nz)));
      const gleich = h.gleich;
      h.kante = null; h.vy = 0; h.vx = -q.nx * s; h.vz = -q.nz * s;
      gelungen(0.05); wechsel('boden'); h.gleich = gleich; melden('dach');
      return;
    }
    h.vy = 0; h.vx = h.vz = 0;
    h.y += (Math.max(fuss, q.oben - GRIFF) - h.y) * Math.min(1, 20 * dt);
    // Seitlich hangeln, solange die Kante weitergeht.
    if (Math.abs(quer) > 0.35 && rein < 0.55) {
      const v = quer * 2.7;
      const [x, z] = [h.x + tx * v * dt, h.z + tz * v * dt];
      const [lx, lz] = lokal(q.haus, x, z);
      const laengs = Math.abs(q.nx * q.haus.c + q.nz * q.haus.s) > 0.5 ? Math.abs(lz) - q.haus.t / 2 : Math.abs(lx) - q.haus.b / 2;
      const oben = randHoehe(q.haus, x - q.nx * RADIUS, z - q.nz * RADIUS);
      const zu = nahe(x + tx * Math.sign(v) * 0.3, z + tz * Math.sign(v) * 0.3, 0.2).some((w) => w !== q.haus && randHoehe(w, x, z) > h.y + 0.6);
      if (laengs < -0.35 && Math.abs(oben - q.oben) < 0.25 && !zu) { h.x = x; h.z = z; h.vx = tx * v; h.vz = tz * v; q.oben = oben; }
    }
    if (e.rolle || (rein < -0.55 && h.dauer > 0.2)) { h.kante = null; h.wandpause = 0.6; h.rollt = 0.15 - ROLLPAUSE; h.vx = q.nx * 2; h.vz = q.nz * 2; h.vy = -1; wechsel('luft'); h.dauer = 0.2; }
    else if (druck && rein <= 0.35) {
      h.kante = null; h.vx = q.nx * 13 + tx * quer * 6; h.vz = q.nz * 13 + tz * quer * 6; h.vy = 13 * Math.sqrt(k.sprung); h.wandpause = 0.2;
      h.blick = Math.atan2(h.vz, h.vx); h.bein = -h.bein; gelungen(0.06); wechsel('luft'); melden('wandsprung', 0);
    } else if ((rein > 0.2 && h.dauer > 0.13) || druck) { q.zieht = 1e-4; q.x = h.x; q.z = h.z; }
    return;
  }

  const springen = (perfekt: boolean) => {
    h.gefallen = h.gleich = false;
    const kraft = sprungkraft(h.ladung, k) * (perfekt ? 1.1 : 1);
    const l = Math.max(0, h.ladung);
    const [rx, rz] = will > 0.2 ? [wx, wz] : vh0 > 3 ? [h.vx / vh0, h.vz / vh0] : [0, 0];
    // Voll geladen geht die Kraft auch nach vorn.
    const s = schub(l, k);
    h.vx += rx * s; h.vz += rz * s;
    // Bergauf abgesprungen, trägt der Schwung nach oben; bergab nimmt er etwas weg.
    h.vy = kraft + Math.max(-4, Math.min(8, steig * (steig > 0 ? 0.75 : 0.35)));
    h.y += 0.02;
    // Aus dem Lauf hebt er sofort ab; wer den Knopf hält, den schieben die Federn weiter hinauf.
    if (e.sofort && e.knopf && l < 0.12) h.schub = SCHUBZEIT;
    h.ladung = 0; h.bein = -h.bein;
    wechsel('luft');
    if (perfekt) { gelungen(0.16); melden('perfekt'); }
    melden(l > 0.6 ? 'gross' : 'sprung', l);
  };

  if (h.modus === 'boden') {
    h.luftspruenge = k.luftspruenge;
    const [px, pz] = steigung(h.x, h.z, h.y);
    const steil = Math.hypot(px, pz);
    steig = h.vx * px + h.vz * pz;
    const sr = wx * px + wz * pz;
    const hinauf = steil > 0.01 ? sr / steil : 0;
    h.hang += ((vh0 > 0.5 ? steig / vh0 : 0) - h.hang) * Math.min(1, 14 * dt);
    h.rutscht = steil > RUTSCH && !(will > 0.3 && hinauf > 0.35);
    if (h.rutscht) {
      // Schiefe Ebene mit Reibung: Nur lenken geht noch.
      const a = SCHWERE * (steil / (1 + steil * steil)) * 0.8;
      h.vx += (-px / steil) * a * dt + wx * will * 7 * dt; h.vz += (-pz / steil) * a * dt + wz * will * 7 * dt;
      const g = Math.exp(-0.7 * dt); h.vx *= g; h.vz *= g;
      if (vh0 > 1) h.blick = Math.atan2(h.vz, h.vx);
    } else {
      const ziel = lauftempo(h, k) * will * hangFaktor(sr);
      // Schwung aus der Landung läuft aus, statt sofort zu verschwinden.
      const griff = will < 0.05 ? 10 : vh0 > ziel * 1.1 ? (sr < -0.2 ? 0.9 : 1.7 + Math.max(0, sr) * 3) : 9;
      h.vx += (wx * ziel - h.vx) * Math.min(1, griff * dt);
      h.vz += (wz * ziel - h.vz) * Math.min(1, griff * dt);
      if (will > 0.05) h.blick = Math.atan2(h.vz, h.vx);
    }
    h.vy = 0;
    // ÜBER: Flo sieht das Hindernis kommen und setzt schon davor an.
    if (e.ueber && vh0 > 2 && will > 0.25) {
      const [ux, uz] = [h.vx / (vh0 || 1), h.vz / (vh0 || 1)];
      const q = hindernis(h, ux, uz, 0.6 + vh0 * 0.15);
      if (q) { const was = ueberwinden(h, q, ux, uz, vh0, true, k); wechsel('ueber'); melden(was); return; }
    }
    const imTakt = h.kette > 0 && h.dauer < TAKTZEIT;
    if (h.gleich || (druck && !h.laedt)) { if (h.gleich) h.ladung = 0; springen(imTakt); if (!e.knopf) h.schub = 0; }
    else if (los && h.ladung >= 0 && h.laedt) springen(imTakt);
    else if (los) h.ladung = 0;
  } else if (h.modus === 'luft') {
    h.hang *= 0.96;
    if (e.rolle && h.rollt <= -ROLLPAUSE) h.rollt = ROLLZEIT * k.rolle;
    h.vy -= SCHWERE * (h.schub > 0 ? 0.62 : 1) * dt;
    if (h.schub > 0) {
      const f = Math.min(dt, h.schub) / SCHUBZEIT;
      h.schub -= dt; h.vy += 13 * Math.sqrt(k.sprung) * f; h.ladung = -1;
      const n = Math.hypot(h.vx, h.vz); if (n > 1) { h.vx += (h.vx / n) * 6 * f; h.vz += (h.vz / n) * 6 * f; }
      if (h.schub <= 0) melden('gross', 1);
    }
    const griff = 15 * k.luft;
    h.vx += e.x * griff * dt; h.vz += e.z * griff * dt;
    // Über dem Lauftempo bremst die Luft, darunter lenkt man frei.
    const grenze = lauftempo(h, k) + 9;
    const v = Math.hypot(h.vx, h.vz);
    if (v > grenze) { const f = 1 - Math.min(1, 1.2 * dt) * (1 - grenze / v); h.vx *= f; h.vz *= f; }
    h.vy = Math.max(h.vy, -46);
    // Laub bremst: durch eine Krone zu fallen ist weicher als daneben.
    for (const b of baeumeNah(h.x, h.z, 0)) {
      const d = Math.hypot(h.x - b.x, h.y + 0.9 - b.y - b.h, h.z - b.z);
      if (d > b.r) continue;
      const g = 1 - Math.min(1, (2.6 + Math.max(0, -h.vy) * 0.2) * dt);
      h.vy *= h.vy < 0 ? g : 1 - 0.6 * dt; h.vx *= 1 - 1.1 * dt; h.vz *= 1 - 1.1 * dt;
      melden('laub', Math.min(1, tempo(h) / 25));
    }
    // Knapp über dem Boden getippt, meint man den nächsten Absprung und nicht den Sprung in der Luft.
    const gleichUnten = druck && h.vy < 0 && h.y + h.vy * NACHSICHT * 0.75 < standHoehe(h.x + h.vx * 0.06, h.z + h.vz * 0.06, h.y + 0.2);
    if (druck && h.gefallen && h.dauer < NACHSICHT) { h.ladung = e.sofort ? 0 : 0.3; springen(false); }
    else if (gleichUnten) { h.gleich = true; }
    else if (druck) {
      if (h.luftspruenge > 0) {
        h.luftspruenge -= 1;
        h.vy = Math.max(h.vy, 0) * 0.35 + 14 * Math.sqrt(k.sprung);
        if (will > 0.2) { const n = Math.max(Math.hypot(h.vx, h.vz), 11); h.vx = h.vx * 0.35 + wx * n * 0.72; h.vz = h.vz * 0.35 + wz * n * 0.72; }
        wechsel('luft');
        melden('luftsprung');
      }
    }
    if (los) h.ladung = 0;
    if (h.wandpause === 0) {
      // Ein Seil greift man, sobald die Hände nah genug sind.
      for (const s of SEILE) {
        const [dx, dy, dz] = [s.bx - s.ax, s.by - s.ay, s.bz - s.az];
        const t = ((h.x - s.ax) * dx + (h.y + ARM - s.ay) * dy + (h.z - s.az) * dz) / (s.lang * s.lang);
        if (t < 0 || t > 0.94) continue;
        const p = seilPunkt(s, t);
        if (Math.hypot(h.x - p.x, h.z - p.z) > 1.5 || Math.abs(h.y + ARM - p.y) > 1.3) continue;
        h.seil = { nr: s.nr, t, v: Math.max(9, (h.vx * dx + h.vy * dy + h.vz * dz) / s.lang) };
        h.luftspruenge = k.luftspruenge;
        wechsel('seil'); gelungen(0.12); melden('seil');
        return;
      }
      for (const { q } of stangenNah(h.x, h.z, 1.2)) {
        const p = Math.max(0.5, Math.min(q.lang - 0.25, (h.x - q.x) * q.ax + (h.z - q.z) * q.az));
        const [bx, bz] = [q.x + q.ax * p, q.z + q.az * p];
        if (Math.hypot(h.x - bx, h.z - bz) > 1.35 || Math.abs(h.y + ARM - q.y) > 1.35) continue;
        // Geschwungen wird quer zur Stange, in die Richtung, aus der man kommt.
        const [tx, tz] = [-q.az, q.ax];
        const vq = h.vx * tx + h.vz * tz;
        const s = Math.sign(Math.abs(vq) > 0.5 ? vq : e.x * tx + e.z * tz) || 1;
        // Der ganze Schwung geht in den Kreis; der Fall trägt zur Hälfte bei.
        h.stange = { nr: q.nr, w: -0.7, v: Math.min(7.5, Math.max(2.2, Math.hypot(vq, h.vy * 0.5) / ARM)), dx: tx * s, dz: tz * s, p };
        h.luftspruenge = k.luftspruenge;
        wechsel('stange'); gelungen(0.12); melden('stange');
        return;
      }
    }
  } else if (h.modus === 'stange' && h.stange) {
    const s = h.stange;
    const q = STANGEN[s.nr]!;
    // Ein Pendel; wer in Schwungrichtung drückt, holt mit den Beinen Schwung.
    const pump = (e.x * s.dx + e.z * s.dz) * Math.sign(s.v || 1);
    s.v += (-(SCHWERE / ARM) * Math.sin(s.w) + (Math.abs(s.w) < 1.2 ? pump * 5 * Math.sign(s.v || 1) : 0)) * dt;
    s.v *= Math.exp(-0.16 * dt); s.v = Math.max(-9, Math.min(9, s.v));
    s.w += s.v * dt;
    const [si, co] = [Math.sin(s.w), Math.cos(s.w)];
    const [bx, bz] = [q.x + q.ax * s.p, q.z + q.az * s.p];
    [h.x, h.y, h.z] = [bx + s.dx * si * ARM, q.y - co * ARM, bz + s.dz * si * ARM];
    const v = s.v * ARM;
    [h.vx, h.vy, h.vz] = [s.dx * co * v, si * v, s.dz * co * v];
    h.blick = Math.atan2(s.dz, s.dx);
    // Wohin er will, sagt der Stick, sonst der Schwung. Zu früh oder schon über den höchsten Punkt getippt, wartet er auf den nächsten Schwung
    // dorthin: Sonst flöge er rückwärts davon, nur weil der Daumen eine Zehntelsekunde zu spät war.
    if (druck) { const laengs = e.x * s.dx + e.z * s.dz; s.los = Math.abs(laengs) > 0.35 ? Math.sign(laengs) : Math.sign(s.v) || 1; }
    const w = Math.atan2(si, co);
    if (s.los && s.v * s.los > 0 && w * s.los > -0.25 && Math.abs(w) < 1.35) {
      // Losgelassen fliegt man auf der Tangente davon, dazu ein kleiner Zug mit den Armen.
      const vor = s.los;
      h.vx += s.dx * vor * 5; h.vz += s.dz * vor * 5; h.vy = Math.max(h.vy, 0) + 11 * Math.sqrt(k.sprung);
      if (vor < 0) h.blick += Math.PI;
      h.stange = null; h.wandpause = 0.35;
      gelungen(w * vor > 0.35 ? 0.18 : 0.06);
      wechsel('luft'); melden('schwung', Math.min(1, Math.abs(v) / 14));
    }
    return;
  } else if (h.modus === 'seil' && h.seil) {
    const s = SEILE[h.seil.nr]!;
    h.seil.v = Math.min(31, h.seil.v + ((SCHWERE * 0.55 * (s.ay - s.by)) / s.lang) * dt + 3 * dt);
    // Vor dem Ende bremst die Rolle, sonst schösse man übers Dach hinaus.
    if ((1 - h.seil.t) * s.lang < 16) h.seil.v += (9 - h.seil.v) * Math.min(1, 3.5 * dt);
    h.seil.t += (h.seil.v * dt) / s.lang;
    const p = seilPunkt(s, Math.min(1, h.seil.t));
    const f = h.seil.v / s.lang;
    [h.x, h.y, h.z] = [p.x, p.y - ARM, p.z];
    [h.vx, h.vy, h.vz] = [(s.bx - s.ax) * f, (s.by - s.ay) * f, (s.bz - s.az) * f];
    h.blick = Math.atan2(h.vz, h.vx);
    if (druck || h.seil.t >= 1) {
      h.seil = null; h.wandpause = 0.5;
      if (druck) { h.vy = 14 * Math.sqrt(k.sprung); gelungen(0.06); melden('gross', 1); } else { h.vx *= 0.35; h.vz *= 0.35; h.vy = 3; melden('seilende'); }
      wechsel('luft');
    }
    return;
  } else if (h.modus === 'wand' && h.wand) {
    const w = h.wand;
    if (e.rolle) { h.wand = null; h.wandpause = 0.6; h.rollt = 0.15 - ROLLPAUSE; h.vx = w.nx * 2.5; h.vz = w.nz * 2.5; h.vy = Math.min(h.vy, -1); wechsel('luft'); return; }
    h.luftspruenge = k.luftspruenge;
    // Auf die Wand zu heißt hinauf, an ihr entlang heißt entlang, von ihr weg heißt hinunterrutschen.
    const rein = -(e.x * w.nx + e.z * w.nz);
    const [tx, tz] = [-w.nz, w.nx];
    const quer = e.x * tx + e.z * tz;
    // Der Anlauf trägt ein paar Schritte hinauf, danach geht es Griff für Griff weiter: Hinauf kommt man immer.
    const frisch = Math.max(0, 1 - h.dauer / 0.75);
    const vHoch = (KLETTERN + 6 * frisch) * k.wand;
    const g = Math.min(1, 10 * dt);
    const vq = h.vx * tx + h.vz * tz;
    const nq = vq + (quer * (11 + 5 * h.fluss) - vq) * g * 0.7;
    const soll = rein > 0.15 ? rein * vHoch : rein < -0.4 ? -9 : Math.abs(quer) > 0.3 ? 2.5 * frisch - 3.2 * (1 - frisch) : -2.6;
    h.vy += (soll - h.vy) * (h.vy > soll && rein > 0.15 ? 3.4 * dt : g);
    h.vx = tx * nq - w.nx * 0.5; h.vz = tz * nq - w.nz * 0.5;
    h.blick = Math.abs(quer) > Math.abs(rein) ? Math.atan2(tz * quer, tx * quer) : Math.atan2(-w.nz, -w.nx);
    if (druck) {
      const frueh = h.dauer < 0.28;
      if (rein > 0.35) {
        // Ein Satz nach oben, dicht an der Wand: Im Rhythmus getippt ist man oben, ehe man ausgelaufen ist.
        h.vx = w.nx * 2.2 + tx * nq; h.vz = w.nz * 2.2 + tz * nq; h.vy = 13 * Math.sqrt(k.sprung);
        h.wandpause = 0.2;
      } else {
        h.vx = w.nx * 13 + tx * nq * 0.9; h.vz = w.nz * 13 + tz * nq * 0.9; h.vy = 15 * Math.sqrt(k.sprung);
        h.wandpause = 0.18;
        h.blick = Math.atan2(h.vz, h.vx);
      }
      gelungen(frueh ? 0.14 : 0.06);
      h.wand = null; h.bein = -h.bein;
      wechsel('luft');
      melden('wandsprung', frueh ? 1 : 0);
    }
  }

  // --- Schritt ---
  const v = tempo(h);
  if (v > V_MAX) { h.vx *= V_MAX / v; h.vy *= V_MAX / v; h.vz *= V_MAX / v; }
  const fall = h.vy;
  h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
  // Im Haus stößt man sich den Kopf: Es geht nicht höher, aber seitlich fliegt man weiter.
  { const d = deckeUeber(h.x, h.z, h.y - Math.max(0, h.vy * dt)) - KOPF; if (h.y > d) { h.y = d; h.vy = Math.min(0, h.vy); h.schub = 0; } }
  // Hinter dem Stadtrand ist nur noch Wald.
  if (zumRand(h.x, h.z) < 0) { const [x, z] = imLand(h.x, h.z); if (x !== h.x) h.vx = 0; if (z !== h.z) h.vz = 0; [h.x, h.z] = [x, z]; }
  if (h.modus === 'luft' && Math.hypot(h.vx, h.vz) > 2) h.blick = Math.atan2(h.vz, h.vx);

  // --- Hindernisse: niedrige im Lauf nehmen, hohe hochklettern ---
  if (h.modus !== 'wand') {
    const [sx, sz, svx, svz] = [h.x, h.z, h.vx, h.vz];
    const d = ausDingen(h);
    if (d) {
      const hoch = d.y1 - h.y;
      const gegen = (sx - h.x) * svx + (sz - h.z) * svz > 0;
      const v = Math.hypot(svx, svz) || 1;
      const q = gegen && (will > 0.3 || h.modus === 'luft') && hoch >= 0.35 && (h.modus === 'boden' || h.vy < 6) ? hindernis({ x: sx - (svx / v) * 0.3, y: h.y, z: sz - (svz / v) * 0.3 }, svx / v, svz / v, 1.3) : null;
      if (gegen && hoch < 0.35 && (will > 0.3 || h.modus === 'luft')) { [h.x, h.z] = [sx, sz]; h.y = d.y1; }
      else if (q) {
        // Von allein geht es ordentlich, aber ohne Schwung darüber. Knapp unter der Oberkante genügt ein kleiner Satz.
        if (h.modus === 'luft' && hoch < 0.9) { [h.x, h.z] = [sx, sz]; h.satz = 0.4; melden('satz'); h.y = Math.max(h.y, d.y1 + 0.02); h.vy = Math.max(h.vy, 3.4); }
        else { const was = ueberwinden(h, q, svx / v, svz / v, Math.min(v, 14), !!e.ueber && h.modus === 'boden', k); wechsel('ueber'); melden(was); return; }
      } else { const n = Math.hypot(h.x - sx, h.z - sz) || 1; const [nx, nz] = [(h.x - sx) / n, (h.z - sz) / n]; const r = h.vx * nx + h.vz * nz; if (r < 0) { h.vx -= nx * r; h.vz -= nz * r; } }
    }
  }

  // --- Häuser ---
  const vor = { x: h.vx, y: h.vy, z: h.vz };
  const wand = ausHaeusern(h);
  const rein = wand ? -(e.x * wand.nx + e.z * wand.nz) : 0;
  if (h.modus === 'wand') {
    const w = h.wand!;
    const k2 = w.haus;
    const oben = randHoehe(k2, h.x - w.nx * RADIUS, h.z - w.nz * RADIUS);
    if (h.y + GRIFF >= oben && obenFrei(h, oben)) {
      h.wand = null; h.vx = h.vy = h.vz = 0;
      h.kante = { haus: k2, nx: w.nx, nz: w.nz, oben, zieht: 0, x: h.x, z: h.z };
      wechsel('kante'); melden('kante');
    } else if (h.y <= bodenHoehe(h.x, h.z, h.y + 0.6) + 0.05 && h.vy <= 0) { h.wand = null; wechsel('boden'); }
    else if (wand && (wand.haus !== k2 || Math.abs(wand.nx - w.nx) + Math.abs(wand.nz - w.nz) > 0.01)) h.wand = wand;
    else if (!wand) {
      // Am Ende der Wand fliegt man weiter, statt um die Ecke zu kleben.
      const [lx, lz] = lokal(k2, h.x, h.z);
      const laengs = Math.abs(w.nx * k2.c + w.nz * k2.s) > 0.5 ? Math.abs(lz) - k2.t / 2 : Math.abs(lx) - k2.b / 2;
      if (laengs > 0.15) { h.wand = null; h.wandpause = 0.1; h.vy = Math.max(h.vy, 5); wechsel('luft'); }
    }
  // Nur wer auf die Wand zufliegt oder zusteuert, klebt an ihr. Wer sich fallen lässt, fällt.
  } else if (wand && h.wandpause === 0 && h.modus === 'luft' && h.y > bodenHoehe(h.x, h.z, h.y + 0.6) + 0.5) {
    const zu = -(vor.x * wand.nx + vor.z * wand.nz);
    if (zu > 3 || rein > 0.3) {
      const oben = randHoehe(wand.haus, h.x, h.z, 0.35);
      // Die Kante um Haaresbreite verfehlt: Er zieht sich im Flug hoch und behält den Schwung.
      if (oben - h.y < 0.75 && zu > 2 && obenFrei(h, oben)) { h.x -= wand.nx * (RADIUS + 0.35); h.z -= wand.nz * (RADIUS + 0.35); h.y = randHoehe(wand.haus, h.x, h.z) + 0.03; h.vx = vor.x * 0.85; h.vz = vor.z * 0.85; h.vy = 3; h.satz = 0.4; h.wandpause = 0.1; melden('satz'); return; }
      // Armsprung: mit den Händen an die Kante, mit den Füßen gegen die Wand.
      const genau = randHoehe(wand.haus, h.x - wand.nx * RADIUS, h.z - wand.nz * RADIUS);
      if (genau - h.y < GRIFF + 0.35 && obenFrei(h, genau) && h.vy < 9 && h.y + 0.3 > bodenHoehe(h.x, h.z, h.y + 0.6)) {
        const weit = zu > 4 && h.dauer > 0.22;
        h.vx = h.vy = h.vz = 0;
        h.kante = { haus: wand.haus, nx: wand.nx, nz: wand.nz, oben: genau, zieht: 0, x: h.x, z: h.z };
        if (weit) gelungen(0.1);
        wechsel('kante'); melden(weit ? 'armsprung' : 'kante', Math.min(1, zu / 20)); return;
      }
      const [tx, tz] = [-wand.nz, wand.nx];
      const quer = vor.x * tx + vor.z * tz;
      h.wand = wand;
      h.vx = tx * quer * 0.9; h.vz = tz * quer * 0.9;
      h.vy = Math.max(-4, Math.min(16, vor.y * 0.6 + zu * 0.5));
      wechsel('wand'); melden('wand', Math.min(1, zu / 25));
    }
  } else if (h.modus === 'boden' && wand && will > 0.5 && rein > 0.55 * will) {
    h.wand = wand; h.vy = Math.max(9, vh0 * 1.1); h.y += 0.2;
    wechsel('wand'); melden('wand', 0.2);
  }

  // --- Boden, Dach, Wasser ---
  const nass = h.y < 1 && (h.modus === 'boden' || h.modus === 'luft') ? spiegel(h.x, h.z) : null;
  if (nass !== null && h.y < nass - (h.modus === 'boden' ? STEHT : 0.75) && standHoehe(h.x, h.z, h.y + 0.42) < nass - STEHT) {
    const tief = h.modus === 'luft' ? Math.max(0, -h.vy) : 0;
    h.vx *= 0.4; h.vz *= 0.4; h.vy = Math.max(-13, -tief * 0.5); h.ladung = 0; h.rollt = -ROLLPAUSE; h.schub = 0; h.gleich = false; h.luftspruenge = k.luftspruenge;
    wechsel('schwimmt'); melden('wasser', Math.min(1, tief / 24)); return;
  }
  const b = standHoehe(h.x, h.z, h.y + (h.modus === 'boden' ? 0.42 : Math.max(0.2, -fall * dt + 0.08) + Math.max(0, Math.hypot(h.vx, h.vz) * dt * 1.2)));
  if (h.modus === 'boden') {
    if (h.y > b + 0.4) {
      // Geladen über die Kante: Hier springt er von allein.
      if (e.knopf && h.ladung > 0.12) springen(false);
      // Wer den Stick loslässt, bleibt an der Kante stehen, statt hinunterzurutschen.
      else if (will < 0.12 && !e.knopf && vh0 < 13 && !h.rutscht) { h.x -= h.vx * dt; h.z -= h.vz * dt; h.vx = h.vz = 0; if (standHoehe(h.x, h.z, h.y + 0.42) < h.y - 0.4) { wechsel('luft'); h.gefallen = true; } }
      else { wechsel('luft'); h.gefallen = true; h.vy = Math.max(-6, Math.min(6, steig * 0.8)); if (e.knopf) h.ladung = -1; }
    } else h.y = b;
  } else if (h.modus === 'luft' && h.y <= b && h.vy <= 2) {
    h.y = b;
    const [px, pz] = steigung(h.x, h.z, h.y);
    // Zerlegt in „hinein“ und „entlang“: Nur was hineingeht, ist der Aufprall.
    const nl = Math.hypot(px, 1, pz);
    const vn = Math.min(0, (-h.vx * px + fall - h.vz * pz) / nl);
    const [gx, gz] = [h.vx + (vn * px) / nl, h.vz + (vn * pz) / nl];
    const bergab = h.vx * px + h.vz * pz < -1;
    const n = bergab ? 0.8 : 0.3;
    const tuch = dingeNah(h.x, h.z, 0.25).find((d) => FEDERT.has(d.art) && Math.abs(d.y1 - h.y) < 0.1);
    const hart = -vn;
    const rollt = h.rollt > 0;
    const flug = h.dauer;
    h.gefallen = false; h.rollt = -ROLLPAUSE; h.schub = 0;
    if (tuch) {
      h.gleich = false;
      // Gespanntes Tuch gibt zurück, was man mitbringt, und etwas dazu.
      h.vy = Math.max(15, Math.min(36, -fall * 0.82 + 8)); h.luftspruenge = k.luftspruenge; gelungen(0.12); h.ladung = e.knopf ? -1 : 0; wechsel('luft'); melden('feder', h.vy / 36); return;
    }
    if (px || pz) { h.vx += (gx - h.vx) * n; h.vz += (gz - h.vz) * n; }
    h.vy = 0;
    wechsel('boden');
    // Auf etwas Schmalem gelandet und den Stick losgelassen: Er steht wie angenagelt.
    const schmal = flug > 0.32 && dingeNah(h.x, h.z, 0.25).find((d) => Math.abs(d.y1 - h.y) < 0.1 && Math.min(d.b, d.t) <= 1.3 && d.y1 - d.y0 > 0.3);
    // Ein Luftkissen nimmt jeden Sturz, von ganz oben genauso wie vom Kiosk.
    if (dingeNah(h.x, h.z, 0.25).some((d) => d.art === 'kissen' && Math.abs(d.y1 - h.y) < 0.1)) { h.vx *= 0.4; h.vz *= 0.4; gelungen(0.1); melden('kissen', Math.min(1, hart / 40)); }
    else if (schmal && will < 0.45) { h.vx = h.vz = 0; gelungen(0.14); melden('praezise', Math.min(1, hart / 25)); }
    // Fällt der Hang mit, wird aus dem Fall Tempo.
    else if (bergab && Math.hypot(px, pz) > 0.4 && -fall > 9) { gelungen(0.1); melden('gleiten', Math.min(1, -fall / 30)); }
    // Rechtzeitig klein gemacht, geht der ganze Schwung in die Rolle und kommt schneller wieder heraus.
    else if (rollt && hart > 6) { const v = Math.hypot(h.vx, h.vz); const n = Math.max(v * 1.06, 6.5); const [ux, uz] = v > 1.5 ? [h.vx / v, h.vz / v] : [Math.cos(h.blick), Math.sin(h.blick)]; h.vx = ux * n; h.vz = uz * n; gelungen(0.13); melden('sauber', Math.min(1, hart / 40)); }
    // Sonst rettet er sich so gut es geht: je tiefer der Fall, desto mehr Tempo bleibt liegen.
    else if (hart > 17 && will > 0.4) { const f = 1 - Math.min(0.5, (hart - 17) / 24); h.vx *= f; h.vz *= f; melden('rolle', Math.min(1, hart / 45)); gelungen(0.02); }
    else if (hart > 24) { h.vx *= 0.3; h.vz *= 0.3; h.fluss *= 0.5; melden('hart', Math.min(1, hart / 40)); }
    else melden('landung', Math.min(1, hart / 40));
  }
}

export type Uhr = { rest: number; /** Lage vor dem letzten Schritt, fürs Bild. */ vor?: { x: number; y: number; z: number; blick: number } };
/**
 * Wo die Figur im Bild steht: zwischen dem vorletzten und dem letzten Rechenschritt, je nachdem, wie viel Zeit seitdem übrig ist.
 * Ohne das rückte sie je Bild mal einen und mal drei Schritte weiter, und mit ihr die Kamera — das ganze Bild zitterte.
 */
export function imBild(h: Held, uhr: Uhr): Held {
  const v = uhr.vor;
  // Weit weg heißt versetzt, nicht gelaufen: Dann springt auch das Bild.
  if (!v || Math.hypot(h.x - v.x, h.y - v.y, h.z - v.z) > 0.8) return h;
  const t = Math.min(1, uhr.rest / SCHRITT);
  const dreh = Math.atan2(Math.sin(h.blick - v.blick), Math.cos(h.blick - v.blick));
  return { ...h, x: v.x + (h.x - v.x) * t, y: v.y + (h.y - v.y) * t, z: v.z + (h.z - v.z) * t, blick: v.blick + dreh * t };
}
export const kopie = (h: Held): Held => ({ ...h, wand: h.wand ? { ...h.wand } : null, seil: h.seil ? { ...h.seil } : null, stange: h.stange ? { ...h.stange } : null, ueber: h.ueber ? { ...h.ueber } : null, kante: h.kante ? { ...h.kante } : null, ...(h.rad ? { rad: { ...h.rad } } : {}) });
/** Ein Bild: beliebig langes `dt`, gerechnet in festen Schritten. */
export function takt(alt: Held, e: Eingabe, k: Koennen, dtRoh: number, uhr: Uhr): { h: Held; ereignisse: { was: Ereignis; kraft: number }[] } {
  const h = kopie(alt);
  const ereignisse: { was: Ereignis; kraft: number }[] = [];
  uhr.rest += Math.min(0.05, Math.max(0, dtRoh));
  while (uhr.rest >= SCHRITT) {
    uhr.rest -= SCHRITT;
    uhr.vor = { x: h.x, y: h.y, z: h.z, blick: h.blick };
    schritt(h, e, k, (was, kraft = 0) => { if (was !== 'laub' || !ereignisse.some((q) => q.was === 'laub')) ereignisse.push({ was, kraft }); });
  }
  h.schmal = h.modus === 'boden' && dingeNah(h.x, h.z, 0.25).some((d) => Math.abs(d.y1 - h.y) < 0.1 && Math.min(d.b, d.t) <= 0.8);
  return { h, ereignisse };
}
/** Zurück ans Ufer: der nächste trockene Fleck. */
export function ausDemWasser(h: Held): Held {
  for (let r = 3; r < 60; r += 1.5) for (let i = 0; i < 16; i++) { const a = h.blick + Math.PI + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8; const [x, z] = [h.x + Math.cos(a) * r, h.z + Math.sin(a) * r]; const y = grund(x, z); if (y > WASSER + 1 && nahe(x, z, 0.6).length === 0 && dingeNah(x, z, 0.6).length === 0) return heldAmStart({ x, z, y, modus: 'boden', blick: h.blick + Math.PI }); }
  return heldAmStart({ x: 0, z: 10, modus: 'boden' });
}
/** Wo man landet, wenn man jetzt spränge oder schon fliegt: vorausgerechnet mit genau der Bewegung, die danach stattfindet. */
export function landeOrt(h0: Held, e: Eingabe, k: Koennen): (P3 & { wand: boolean; nx: number; nz: number; /** Sekunden bis dahin. */ zeit: number }) | null {
  if (h0.modus === 'boden' ? h0.ladung < 0.12 : h0.modus !== 'luft') return null;
  const h = kopie(h0);
  if (h.modus === 'boden') h.gedrueckt = true;
  // In der Luft zählt nur, was ohne weiteren Tipp geschieht.
  else h.gedrueckt = false;
  let fertig: (P3 & { wand: boolean; nx: number; nz: number }) | null | undefined;
  let n = 0;
  for (; n < 420 && fertig === undefined; n++) {
    schritt(h, { ...e, knopf: false, rolle: false, ueber: false }, k, (was) => {
      if (was === 'wand') fertig = { x: h.x - h.wand!.nx * (RADIUS - 0.06), y: h.y, z: h.z - h.wand!.nz * (RADIUS - 0.06), wand: true, nx: h.wand!.nx, nz: h.wand!.nz };
      else if (was === 'kante' || was === 'armsprung') fertig = { x: h.x - h.kante!.nx * (RADIUS - 0.06), y: h.kante!.oben - 0.25, z: h.z - h.kante!.nz * (RADIUS - 0.06), wand: true, nx: h.kante!.nx, nz: h.kante!.nz };
      else if (was === 'landung' || was === 'hart' || was === 'praezise' || was === 'hoch' || was === 'rolle' || was === 'gleiten' || was === 'feder' || was === 'kissen' || was === 'dach') { const [nx, nz] = neigung(h.x, h.z, h.y); fertig = { x: h.x, y: h.y, z: h.z, wand: false, nx, nz }; }
      else if (was === 'wasser') fertig = teichBei(h.x, h.z) ? { x: h.x, y: spiegel(h.x, h.z)! + 0.04, z: h.z, wand: false, nx: 0, nz: 0 } : null;
      else if (was === 'seil' || was === 'stange') fertig = null;
    });
  }
  return fertig ? { ...fertig, zeit: n * SCHRITT } : null;
}
