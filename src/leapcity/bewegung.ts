import { FEDERT, SEILE, obenAuf, STANGEN, baeumeNah, dingeNah, seilPunkt, stangenNah, type Ding } from './dinge';
import { GRENZE, WASSER, bodenHoehe, dachNeigung, grund, hinaus, imWasser, lokal, nahe, neigung, randHoehe, type Haus } from './stadt';

/**
 * Flos Bewegung — rein, getestet, das Herz des Spiels.
 *
 * **Ein Knopf.** Halten lädt die Federsohlen, Loslassen springt; je länger, desto weiter. Wer geladen über eine Kante läuft,
 * springt dort von allein ab, also immer im besten Augenblick. In der Luft gibt ein Tipp einen zweiten Sprung, an der Wand
 * stößt er sich ab. Wände läuft man hinauf, indem man auf sie zuläuft. Kleine Hindernisse nimmt Flo im Lauf.
 *
 * **Echte Kräfte.** Dächer sind schräg: Bergauf kostet Tempo, bergab bringt es welches. Wer im Hinauflaufen abspringt, nimmt den
 * Schwung nach oben mit, wer auf einem Hang landet, der mit ihm fällt, landet weich und wird schneller. An Stangen schwingt
 * man als Pendel, Markisen werfen zurück, was man an Fall mitbringt, und Baumkronen bremsen.
 */
import type { Rad } from './rad';
export type P3 = { x: number; y: number; z: number };
export type Modus = 'boden' | 'luft' | 'wand' | 'seil' | 'stange';
export type Held = P3 & {
  vx: number; vy: number; vz: number; modus: Modus;
  /** Blickrichtung: 0 = +x, wächst zu +z. */
  blick: number;
  /** Wand, an der man läuft: Haus und Außenrichtung. */
  wand: { haus: Haus; nx: number; nz: number } | null;
  seil: { nr: number; t: number; v: number } | null;
  /** Schwingen: Winkel aus der Senkrechten, Winkeltempo, Schwungrichtung und Platz auf der Stange. */
  stange: { nr: number; w: number; v: number; dx: number; dz: number; p: number } | null;
  /** 0 bis 1: wie weit die Sohlen gespannt sind. −1 = dieser Druck war kein Sprung. */
  ladung: number;
  luftspruenge: number;
  stampft: boolean;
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
  /** Nur auf dem Trial-Rad gesetzt (`rad.ts`), dann gelten dessen Regeln. */
  rad?: Rad;
};
/** `x`/`z` zeigt in der Welt, wohin man will, Länge 0 bis 1. */
export type Eingabe = { x: number; z: number; knopf: boolean; sturz: boolean; /** Nur Rad: Vorderrad hoch. */ hoch?: boolean };
export const KEINE: Eingabe = { x: 0, z: 0, knopf: false, sturz: false };
export type Koennen = { sprung: number; luft: number; luftspruenge: number; wand: number; tempo: number };
export const ANFANG: Koennen = { sprung: 1, luft: 1, luftspruenge: 1, wand: 1, tempo: 1 };
export type Ereignis = 'sprung' | 'gross' | 'luftsprung' | 'wandsprung' | 'perfekt' | 'landung' | 'gleiten' | 'rolle' | 'wand' | 'dach' | 'satz' | 'feder' | 'seil' | 'seilende' | 'stange' | 'schwung' | 'laub' | 'stampfer' | 'wasser' | 'fuss' | 'abgang' | 'stoss' | 'punkt' | 'kissen' | 'hopser';

export const SCHRITT = 1 / 120;
export const SCHWERE = 27;
export const LAUF = 11;
export const V_MAX = 60;
/** So lange dauert volles Aufladen. */
export const LADEZEIT = 0.5;
export const RADIUS = 0.45;
/** Loslassen so kurz nach dem Aufsetzen zählt als perfekt. */
const TAKTZEIT = 0.2;
/** Steiler als das hält keine Sohle: Man rutscht. */
export const RUTSCH = 1.32;
/** Von der Stange bis zu den Füßen. */
export const ARM = 2.05;

export const heldAmStart = (p: Partial<Held> = {}): Held => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, modus: 'luft', blick: 0, wand: null, seil: null, stange: null, ladung: 0, luftspruenge: 1, stampft: false, dauer: 0, gedrueckt: false, wandpause: 0, satz: 0, fluss: 0, kette: 0, bein: 1, hang: 0, rutscht: false, ...p });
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

function ausHaeusern(h: Held): Held['wand'] {
  let wand: Held['wand'] = null;
  // Mehrmals: Aus dem einen Haus geschoben, kann man noch im nächsten stehen.
  for (let runde = 0; runde < 4; runde++) {
    let da = false;
    for (const k of nahe(h.x, h.z, RADIUS)) {
      // Unter einer Brücke ist Luft; über der Dachfläche auch. Kleine Stufen nimmt man im Gehen.
      if (h.y + 1.6 < k.y0 || h.y >= randHoehe(k, h.x, h.z) - (h.modus === 'boden' ? 0.38 : 0.04)) continue;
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

type Melden = (e: Ereignis, kraft?: number) => void;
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
  const wechsel = (m: Modus) => { h.modus = m; h.dauer = 0; h.rutscht = false; };
  const vh0 = Math.hypot(h.vx, h.vz);
  h.fluss = Math.max(0, h.fluss - dt * (vh0 < 4 && h.modus === 'boden' ? 0.6 : 0.035));
  if (h.modus === 'boden' && vh0 < 3 && h.dauer > 0.5) h.kette = 0;
  const gelungen = (f: number) => { h.fluss = Math.min(1, h.fluss + f); h.kette += 1; };
  if (druck) h.ladung = 0;
  // Gespannt wird auch schon in der Luft: So sitzt der nächste Sprung gleich beim Aufsetzen.
  if (e.knopf && h.ladung >= 0 && (h.modus === 'boden' || h.modus === 'luft')) h.ladung = Math.min(1, h.ladung + dt / LADEZEIT);
  let steig = 0;

  const springen = (perfekt: boolean) => {
    const kraft = sprungkraft(h.ladung, k) * (perfekt ? 1.1 : 1);
    const l = Math.max(0, h.ladung);
    const [rx, rz] = will > 0.2 ? [wx, wz] : vh0 > 3 ? [h.vx / vh0, h.vz / vh0] : [0, 0];
    // Voll geladen geht die Kraft auch nach vorn.
    const s = schub(l, k);
    h.vx += rx * s; h.vz += rz * s;
    // Bergauf abgesprungen, trägt der Schwung nach oben; bergab nimmt er etwas weg.
    h.vy = kraft + Math.max(-4, Math.min(8, steig * (steig > 0 ? 0.75 : 0.35)));
    h.y += 0.02;
    h.ladung = 0; h.bein = -h.bein;
    wechsel('luft');
    if (perfekt) { gelungen(0.16); melden('perfekt'); }
    melden(l > 0.6 ? 'gross' : 'sprung', l);
  };

  if (h.modus === 'boden') {
    h.luftspruenge = k.luftspruenge;
    h.stampft = false;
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
      const griff = will < 0.05 ? 6 : vh0 > ziel * 1.1 ? (sr < -0.2 ? 0.9 : 1.7 + Math.max(0, sr) * 3) : 9;
      h.vx += (wx * ziel - h.vx) * Math.min(1, griff * dt);
      h.vz += (wz * ziel - h.vz) * Math.min(1, griff * dt);
      if (will > 0.05) h.blick = Math.atan2(h.vz, h.vx);
    }
    h.vy = 0;
    if (los && h.ladung >= 0) springen(h.kette > 0 && h.dauer < TAKTZEIT);
    else if (los) h.ladung = 0;
  } else if (h.modus === 'luft') {
    h.hang *= 0.96;
    if (e.sturz && !h.stampft && h.dauer > 0.1) { h.stampft = true; h.vx *= 0.35; h.vz *= 0.35; h.vy = Math.min(h.vy, -6); }
    h.vy -= SCHWERE * (h.stampft ? 3.2 : 1) * dt;
    const griff = 15 * k.luft * (h.stampft ? 0.3 : 1);
    h.vx += e.x * griff * dt; h.vz += e.z * griff * dt;
    // Über dem Lauftempo bremst die Luft, darunter lenkt man frei.
    const grenze = lauftempo(h, k) + 9;
    const v = Math.hypot(h.vx, h.vz);
    if (v > grenze) { const f = 1 - Math.min(1, 1.2 * dt) * (1 - grenze / v); h.vx *= f; h.vz *= f; }
    h.vy = Math.max(h.vy, h.stampft ? -58 : -46);
    // Laub bremst: durch eine Krone zu fallen ist weicher als daneben.
    for (const b of baeumeNah(h.x, h.z, 0)) {
      const d = Math.hypot(h.x - b.x, h.y + 0.9 - b.y - b.h, h.z - b.z);
      if (d > b.r) continue;
      const g = 1 - Math.min(1, (2.6 + Math.max(0, -h.vy) * 0.2) * dt);
      h.vy *= h.vy < 0 ? g : 1 - 0.6 * dt; h.vx *= 1 - 1.1 * dt; h.vz *= 1 - 1.1 * dt;
      melden('laub', Math.min(1, tempo(h) / 25));
    }
    if (druck) {
      if (h.luftspruenge > 0) {
        h.luftspruenge -= 1;
        h.vy = Math.max(h.vy, 0) * 0.35 + 14 * Math.sqrt(k.sprung);
        if (will > 0.2) { const n = Math.max(Math.hypot(h.vx, h.vz), 11); h.vx = h.vx * 0.35 + wx * n * 0.72; h.vz = h.vz * 0.35 + wz * n * 0.72; }
        h.stampft = false;
        wechsel('luft');
        melden('luftsprung');
      }
    }
    if (los) h.ladung = 0;
    if (h.wandpause === 0 && !h.stampft) {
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
    if (druck) {
      // Losgelassen fliegt man auf der Tangente davon, dazu ein kleiner Zug mit den Armen.
      const vor = Math.sign(h.vx * s.dx + h.vz * s.dz) || 1;
      h.vx += s.dx * vor * 5; h.vz += s.dz * vor * 5; h.vy = Math.max(h.vy, 0) + 11 * Math.sqrt(k.sprung);
      if (vor < 0) h.blick += Math.PI;
      h.stange = null; h.wandpause = 0.35;
      gelungen(s.w > 0.35 && s.v > 0 ? 0.18 : 0.06);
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
    h.luftspruenge = k.luftspruenge;
    // Auf die Wand zu heißt hinauf, an ihr entlang heißt entlang, von ihr weg heißt hinunterrutschen.
    const rein = -(e.x * w.nx + e.z * w.nz);
    const [tx, tz] = [-w.nz, w.nx];
    const quer = e.x * tx + e.z * tz;
    // Der erste Schwung ist der schnellste. Danach geht es gleichmäßig weiter: Hinauf kommt man immer.
    const frisch = Math.max(0, 1 - h.dauer / 1.5);
    const vHoch = (6.5 + 7 * frisch) * k.wand;
    const g = Math.min(1, 10 * dt);
    const vq = h.vx * tx + h.vz * tz;
    const nq = vq + (quer * (11 + 5 * h.fluss) - vq) * g * 0.7;
    const soll = rein > 0.15 ? rein * vHoch : rein < -0.4 ? -9 : Math.abs(quer) > 0.3 ? 2.5 * frisch - 3.2 * (1 - frisch) : -2.6;
    h.vy += (soll - h.vy) * (h.vy > soll && rein > 0.15 ? 2.2 * dt : g);
    h.vx = tx * nq - w.nx * 0.5; h.vz = tz * nq - w.nz * 0.5;
    h.blick = Math.abs(quer) > Math.abs(rein) ? Math.atan2(tz * quer, tx * quer) : Math.atan2(-w.nz, -w.nx);
    if (druck) {
      const frueh = h.dauer < 0.28;
      if (rein > 0.35) {
        // Ein Satz nach oben, dicht an der Wand: Im Rhythmus getippt ist man oben, ehe man ausgelaufen ist.
        h.vx = w.nx * 2.2 + tx * nq; h.vz = w.nz * 2.2 + tz * nq; h.vy = 18 * Math.sqrt(k.sprung);
        h.wandpause = 0.24;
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
  // Hinter dem Stadtrand ist nur noch Wald.
  if (Math.abs(h.x) > GRENZE) { h.x = Math.sign(h.x) * GRENZE; h.vx = 0; }
  if (Math.abs(h.z) > GRENZE) { h.z = Math.sign(h.z) * GRENZE; h.vz = 0; }
  if (h.modus === 'luft' && Math.hypot(h.vx, h.vz) > 2) h.blick = Math.atan2(h.vz, h.vx);

  // --- Hindernisse: niedrige im Lauf nehmen, hohe hochklettern ---
  if (h.modus !== 'wand') {
    const [sx, sz, svx, svz] = [h.x, h.z, h.vx, h.vz];
    const d = ausDingen(h);
    if (d) {
      const hoch = d.y1 - h.y;
      const gegen = (sx - h.x) * svx + (sz - h.z) * svz > 0;
      if (hoch >= 1.7 && gegen && will > 0.3 && d.art !== 'stamm' && (h.modus === 'boden' || h.vy < 2)) {
        // Zu hoch für einen Satz: Er stößt sich ab und zieht sich hinauf.
        h.vy = Math.sqrt(2 * SCHWERE * (hoch + 0.7)); h.y += 0.05; h.satz = 0.45;
        if (h.modus === 'boden') { melden('satz'); wechsel('luft'); }
      } else if (hoch < 1.7 && gegen && (will > 0.3 || h.modus === 'luft')) {
        // Gerade so viel Schwung, dass die Füße darüberkommen.
        [h.x, h.z] = [sx, sz];
        h.y = hoch < 0.35 ? d.y1 : h.y;
        if (hoch >= 0.35) { h.satz = 0.45; if (h.modus === 'boden') gelungen(0.05); melden('satz'); wechsel('luft'); h.y = Math.max(h.y, d.y1 + 0.02); h.vy = 4; }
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
    if (h.y + 0.9 >= randHoehe(k2, h.x - w.nx * RADIUS, h.z - w.nz * RADIUS)) {
      // Über die Traufe aufs Dach, der Schwung läuft weiter.
      h.x -= w.nx * (RADIUS + 0.5); h.z -= w.nz * (RADIUS + 0.5); h.y = randHoehe(k2, h.x, h.z);
      const [lx, lz] = lokal(k2, h.x, h.z);
      const [px, pz] = dachNeigung(k2, lx, lz);
      const s = Math.max(5, Math.min(11, h.vy)) * hangFaktor(Math.max(0, -(px * w.nx + pz * w.nz)));
      h.wand = null; h.vy = 0; h.vx = -w.nx * s; h.vz = -w.nz * s; h.satz = 0.4;
      gelungen(0.05);
      wechsel('boden'); melden('dach');
    } else if (h.y <= bodenHoehe(h.x, h.z, h.y + 0.6) + 0.05 && h.vy <= 0) { h.wand = null; wechsel('boden'); }
    else if (wand && (wand.haus !== k2 || Math.abs(wand.nx - w.nx) + Math.abs(wand.nz - w.nz) > 0.01)) h.wand = wand;
    else if (!wand) {
      // Am Ende der Wand fliegt man weiter, statt um die Ecke zu kleben.
      const [lx, lz] = lokal(k2, h.x, h.z);
      const laengs = Math.abs(w.nx * k2.c + w.nz * k2.s) > 0.5 ? Math.abs(lz) - k2.t / 2 : Math.abs(lx) - k2.b / 2;
      if (laengs > 0.15) { h.wand = null; h.wandpause = 0.1; h.vy = Math.max(h.vy, 5); wechsel('luft'); }
    }
  // Nur wer auf die Wand zufliegt oder zusteuert, klebt an ihr. Wer sich fallen lässt, fällt.
  } else if (wand && h.wandpause === 0 && h.modus === 'luft' && !h.stampft && h.y > bodenHoehe(h.x, h.z, h.y + 0.6) + 0.5) {
    const zu = -(vor.x * wand.nx + vor.z * wand.nz);
    if (zu > 3 || rein > 0.3) {
      const oben = randHoehe(wand.haus, h.x, h.z, 0.35);
      // Die Kante um Haaresbreite verfehlt: Er zieht sich im Flug hoch und behält den Schwung.
      if (oben - h.y < 1.4 && zu > 2) { h.x -= wand.nx * (RADIUS + 0.35); h.z -= wand.nz * (RADIUS + 0.35); h.y = randHoehe(wand.haus, h.x, h.z) + 0.03; h.vx = vor.x * 0.85; h.vz = vor.z * 0.85; h.vy = 3; h.satz = 0.4; h.wandpause = 0.1; melden('satz'); return; }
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
  if (h.y < WASSER - 0.35 && imWasser(h.x, h.z)) { melden('wasser'); return; }
  const b = standHoehe(h.x, h.z, h.y + (h.modus === 'boden' ? 0.42 : Math.max(0.2, -fall * dt + 0.08) + Math.max(0, Math.hypot(h.vx, h.vz) * dt * 1.2)));
  if (h.modus === 'boden') {
    if (h.y > b + 0.4) {
      // Geladen über die Kante: Hier springt er von allein.
      if (e.knopf && h.ladung > 0.12) springen(false); else { wechsel('luft'); h.vy = Math.max(-6, Math.min(6, steig * 0.8)); if (e.knopf) h.ladung = -1; }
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
    const stampf = h.stampft;
    h.stampft = false;
    if (tuch) {
      // Gespanntes Tuch gibt zurück, was man mitbringt, und etwas dazu.
      h.vy = Math.max(15, Math.min(36, -fall * 0.82 + (stampf ? 16 : 8))); h.luftspruenge = k.luftspruenge; gelungen(0.12); h.ladung = e.knopf ? -1 : 0; wechsel('luft'); melden('feder', h.vy / 36); return;
    }
    if (px || pz) { h.vx += (gx - h.vx) * n; h.vz += (gz - h.vz) * n; }
    h.vy = 0;
    wechsel('boden');
    if (stampf) { h.vx = h.vz = 0; melden('stampfer', Math.min(1, -fall / 40)); }
    // Fällt der Hang mit, wird aus dem Fall Tempo.
    else if (bergab && Math.hypot(px, pz) > 0.4 && -fall > 9) { gelungen(0.1); melden('gleiten', Math.min(1, -fall / 30)); }
    // Mit Schwung nach vorn rollt er ab und behält das Tempo; im Stand federt er tief ein.
    else if (hart > 17 && will > 0.4) { melden('rolle', Math.min(1, hart / 45)); gelungen(0.05); }
    else { if (hart > 24) { h.vx *= 0.5; h.vz *= 0.5; } melden('landung', Math.min(1, hart / 40)); }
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
export const kopie = (h: Held): Held => ({ ...h, wand: h.wand ? { ...h.wand } : null, seil: h.seil ? { ...h.seil } : null, stange: h.stange ? { ...h.stange } : null, ...(h.rad ? { rad: { ...h.rad } } : {}) });
/** Ein Bild: beliebig langes `dt`, gerechnet in festen Schritten. */
export function takt(alt: Held, e: Eingabe, k: Koennen, dtRoh: number, uhr: Uhr): { h: Held; ereignisse: { was: Ereignis; kraft: number }[] } {
  const h = kopie(alt);
  const ereignisse: { was: Ereignis; kraft: number }[] = [];
  uhr.rest += Math.min(0.05, Math.max(0, dtRoh));
  while (uhr.rest >= SCHRITT) {
    uhr.rest -= SCHRITT;
    uhr.vor = { x: h.x, y: h.y, z: h.z, blick: h.blick };
    schritt(h, e, k, (was, kraft = 0) => { if (was !== 'laub' || !ereignisse.some((q) => q.was === 'laub')) ereignisse.push({ was, kraft }); });
    if (ereignisse.some((q) => q.was === 'wasser')) return { h: ausDemWasser(h), ereignisse };
  }
  return { h, ereignisse };
}
/** Zurück ans Ufer: der nächste trockene Fleck. */
export function ausDemWasser(h: Held): Held {
  for (let r = 3; r < 60; r += 1.5) for (let i = 0; i < 16; i++) { const a = h.blick + Math.PI + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8; const [x, z] = [h.x + Math.cos(a) * r, h.z + Math.sin(a) * r]; const y = grund(x, z); if (y > WASSER + 1 && nahe(x, z, 0.6).length === 0 && dingeNah(x, z, 0.6).length === 0) return heldAmStart({ x, z, y, modus: 'boden', blick: h.blick + Math.PI }); }
  return heldAmStart({ x: 0, z: 10, modus: 'boden' });
}
/** Wo man landet, wenn man jetzt spränge oder schon fliegt: vorausgerechnet mit genau der Bewegung, die danach stattfindet. */
export function landeOrt(h0: Held, e: Eingabe, k: Koennen): (P3 & { wand: boolean; nx: number; nz: number; /** Sekunden bis dahin. */ zeit: number }) | null {
  if (h0.modus === 'boden' ? h0.ladung < 0.12 : h0.modus !== 'luft' || h0.stampft) return null;
  const h = kopie(h0);
  if (h.modus === 'boden') h.gedrueckt = true;
  // In der Luft zählt nur, was ohne weiteren Tipp geschieht.
  else h.gedrueckt = false;
  let fertig: (P3 & { wand: boolean; nx: number; nz: number }) | null | undefined;
  let n = 0;
  for (; n < 420 && fertig === undefined; n++) {
    schritt(h, { ...e, knopf: false, sturz: false }, k, (was) => {
      if (was === 'wand') fertig = { x: h.x - h.wand!.nx * (RADIUS - 0.06), y: h.y, z: h.z - h.wand!.nz * (RADIUS - 0.06), wand: true, nx: h.wand!.nx, nz: h.wand!.nz };
      else if (was === 'landung' || was === 'rolle' || was === 'gleiten' || was === 'feder' || was === 'dach') { const [nx, nz] = neigung(h.x, h.z, h.y); fertig = { x: h.x, y: h.y, z: h.z, wand: false, nx, nz }; }
      else if (was === 'wasser' || was === 'seil' || was === 'stange') fertig = null;
    });
  }
  return fertig ? { ...fertig, zeit: n * SCHRITT } : null;
}
