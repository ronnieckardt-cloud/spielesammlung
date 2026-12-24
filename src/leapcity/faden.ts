import { BAEUME, DAECHER, DINGE, baeumeNah, first } from './dinge';
import { NACHSICHT, SCHRITT, SCHWERE, ausDemWasser, ausDingen, ausHaeusern, heldAmStart, kopie, lauftempo, schritt, standHoehe, type Eingabe, type Ereignis, type Held, type Koennen, type P3, type Uhr } from './bewegung';
import { bodenHoehe, dachHoehe, imLand, untergetaucht, zumRand, lokal, nahe, randHoehe, strahl, welt, type Haus } from './stadt';

/**
 * Flo am roten Faden — rein, getestet. Dieselbe Stadt, eine dritte Art hindurchzukommen.
 *
 * **Ein Knopf.** Am Boden springt er. In der Luft schießt Halten einen Faden an die nächste Dachkante, und Flo schwingt daran; Loslassen
 * lässt los. Wer einfach weiter hält, schwingt von Faden zu Faden. Wer selbst im richtigen Augenblick loslässt, vorn im Schwung, fliegt höher
 * und wird schneller.
 *
 * **Ein Pendel, das geradeaus will.** Weimars Gassen sind eng: Hinge Flo wirklich an der Dachkante links, schlüge er im nächsten Augenblick
 * dort an die Wand. Gerechnet wird deshalb mit einem Drehpunkt über dem Weg, gezeichnet wird der Faden zu einer echten Dachkante. Der Stick dreht
 * die Ebene, in der er schwingt, und eine Wand, an der er entlangstreift, lenkt ihn ab, statt ihn aufzuhalten.
 *
 * **Der Zug.** Ein zweiter Faden holt ihn geradewegs auf den First, die Laterne oder den Kamin, den der Ring anzeigt.
 */
export type Seilstand = {
  /** Drehpunkt der Rechnung. */ px: number; py: number; pz: number;
  /** Jetzige Länge und die, auf die er sich einholt. */ lang: number; soll: number;
  /** Wo der Faden im Bild klebt. */ ax: number; ay: number; az: number;
  /** 1 = rechte Hand. */ hand: 1 | -1; t: number; /** War schon im Aufschwung: Erst danach kann er oben ankommen. */ steigt: boolean;
};
export type Zug = { ax: number; ay: number; az: number; bx: number; by: number; bz: number; t: number; dauer: number; hand: 1 | -1; /** Während des Zugs getippt: Er stößt sich oben gleich wieder ab. */ weiter: boolean };
export type Faden = {
  seil: Seilstand | null; zug: Zug | null;
  hand: 1 | -1;
  /** Sekunden seit dem letzten Loslassen. */ frei: number;
  /** Ein kurzer Ruck nach vorn, einmal je Flug. */ ruck: number;
  /** Seit dem letzten Aufsetzen geschwungen, fürs Zählen und fürs Bild. */ schwuenge: number;
  /** Eben mit dem Zug angekommen: Ein Tipp stößt ihn besonders weit ab. */ frisch: number;
  /** Winkel vorn im Schwung, −1.6 bis 1.6; fürs Bild. */ winkel: number;
  /** Der Knopf dieses Drucks hat schon einen Faden geschossen, der ins Leere ging. */ leer: number;
};
/** Was die Ausrüstung bringt. */
export type FadenWerte = { /** Reichweite von Faden und Zug. */ weite: number; /** Tempo am Faden. */ tempo: number; /** Wie schnell der Zug zieht. */ zug: number; ruck: number };
export const FADEN_ANFANG: FadenWerte = { weite: 1, tempo: 1, zug: 1, ruck: 1 };
export const neuerFaden = (): Faden => ({ seil: null, zug: null, hand: 1, frei: 9, ruck: 1, schwuenge: 0, frisch: 0, winkel: 0, leer: 0 });
export const anDenFaden = (h: Held): Held => heldAmStart({ x: h.x, y: h.y, z: h.z, blick: h.blick, modus: h.modus === 'boden' ? 'boden' : 'luft', luftspruenge: 0, faden: neuerFaden() });

/** Die Hände sind so weit über den Füßen, wenn er hängt. */
export const HAENDE = 2.1;
/** Reisetempo am Faden. */
export const SCHWUNG = 24;
/** Schneller wird er auch mit dem besten Loslassen nicht. */
export const SCHWUNG_MAX = 36;
/** Vorn im Schwung, zwischen diesen Winkeln losgelassen, zählt es als perfekt. */
export const GLANZ = [0.5, 1.15] as const;
/** So weit reicht ein Faden zur Dachkante. */
export const FADENWEITE = 30;
export const ZUGWEITE = 46;

const klemm = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wickeln = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Der Punkt auf der Traufe eines Hauses, der einem Punkt daneben am nächsten liegt. */
function traufe(k: Haus, x: number, z: number, vx: number, vz: number): P3 {
  let [lx, lz] = lokal(k, x, z);
  const [hb, ht] = [k.b / 2, k.t / 2];
  if (Math.abs(lx) < hb && Math.abs(lz) < ht) {
    // Liegt der Punkt im Haus, gilt die Seite, die Flo zugewandt ist.
    const [ox, oz] = lokal(k, vx, vz);
    const s = Math.max(Math.abs(ox) / hb, Math.abs(oz) / ht, 1e-6);
    [lx, lz] = [klemm(ox / s, -hb, hb), klemm(oz / s, -ht, ht)];
  } else [lx, lz] = [klemm(lx, -hb, hb), klemm(lz, -ht, ht)];
  const [wx, wz] = welt(k, lx, lz);
  return { x: wx, y: k.ebenen.length ? dachHoehe(k, lx * 0.98, lz * 0.98) : k.h, z: wz };
}
export type Haft = { a: P3; p: P3; lang: number; soll: number; hand: 1 | -1 };
/**
 * Sucht eine Stelle für den Faden: vorn in Laufrichtung, möglichst hoch, ohne ein Haus dazwischen. `fx`/`fz` ist die Richtung, in die es gehen soll.
 */
export function haftpunkt(h: P3, fx: number, fz: number, hand: 1 | -1, w: FadenWerte = FADEN_ANFANG): Haft | null {
  const reich = FADENWEITE * w.weite;
  const kandidaten: { a: P3; wert: number }[] = [];
  const nimm = (a: P3, plus = 0) => {
    const [dx, dy, dz] = [a.x - h.x, a.y - h.y, a.z - h.z];
    const d = Math.hypot(dx, dy, dz);
    if (dy < 4.5 || d > reich) return;
    const vor = dx * fx + dz * fz;
    if (vor < -2) return;
    const quer = -dx * fz + dz * fx;
    // Vorn und hoch ist gut, weit zur Seite nicht. Nimmt er abwechselnd links und rechts, sieht es nach Schwingen aus.
    kandidaten.push({ a, wert: Math.abs(vor - Math.min(14, dy * 0.8)) * 0.7 + Math.max(0, Math.abs(quer) - 5) * 0.8 - Math.min(dy, 22) * 0.45 + (Math.sign(quer) === hand && Math.abs(quer) > 1 ? 3 : 0) + plus });
  };
  for (const k of nahe(h.x + fx * 11, h.z + fz * 11, 19)) {
    if (k.art === 'bruecke' || k.hoch < h.y + 4.5) continue;
    for (const s of [7, 14, 21]) nimm(traufe(k, h.x + fx * s, h.z + fz * s, h.x, h.z));
  }
  for (const b of baeumeNah(h.x + fx * 11, h.z + fz * 11, 14)) nimm({ x: b.x, y: b.y + b.h + b.r * 0.75, z: b.z }, 6);
  kandidaten.sort((a, b) => a.wert - b.wert);
  for (const { a } of kandidaten.slice(0, 6)) {
    const [ox, oy, oz] = [h.x, h.y + 1.7, h.z];
    const [dx, dy, dz] = [a.x - ox, a.y + 0.25 - oy, a.z - oz];
    const d = Math.hypot(dx, dy, dz);
    if (strahl(ox, oy, oz, dx / d, dy / d, dz / d, d - 0.7)) continue;
    // Der Drehpunkt liegt über dem Weg und höher als die Kante: So werden die Bögen lang, und die Hände bleiben unter der Stelle, an der der Faden klebt.
    const py = a.y + 7;
    const vor = klemm((py - h.y - HAENDE) * 0.85, 6, 18);
    const p = { x: h.x + fx * vor, y: py, z: h.z + fz * vor };
    const lang = Math.hypot(vor, py - h.y - HAENDE);
    // Unten soll er knapp über dem Pflaster durchziehen, nicht darauf.
    const unten = Math.max(...[0, 0.5, 1, 1.5].map((q) => bodenHoehe(h.x + fx * vor * q, h.z + fz * vor * q, h.y + 2)));
    const quer = -(a.x - h.x) * fz + (a.z - h.z) * fx;
    return { a, p, lang, soll: klemm(py - unten - HAENDE - 1.3, 4.5, lang), hand: quer >= 0 ? 1 : -1 };
  }
  return null;
}

/** Alles, worauf der Zug ihn stellen kann: Firste, Kamine, Laternen, Türme. */
export const ZUGPUNKTE: readonly P3[] = (() => {
  const l: P3[] = [];
  for (const k of DAECHER) {
    const oben = first(k);
    l.push({ x: k.x, y: oben, z: k.z });
    // Auf langen Firsten zwei weitere Stellen, damit man auch das Ende anpeilen kann.
    for (const [ex, ez] of [[k.b * 0.34, 0], [0, k.t * 0.34]] as const) if (Math.max(ex, ez) > 3.4 && Math.abs(dachHoehe(k, ex, ez) - oben) < 0.1) for (const s of [-1, 1]) { const [x, z] = welt(k, ex * s, ez * s); l.push({ x, y: oben, z }); }
  }
  for (const d of DINGE) if (d.art === 'laterne' || d.art === 'saeule' || (d.art === 'kamin' && d.nr % 2 === 0)) l.push({ x: d.x, y: d.y1, z: d.z });
  // Steht dort etwas im Weg (ein Kamin auf dem First), gilt dessen Oberkante.
  return l.map((p) => ({ x: p.x, y: standHoehe(p.x, p.z, p.y + 3.2), z: p.z }));
})();
const RASTER = 24;
const zugRaster = (() => { const m = new Map<number, P3[]>(); for (const p of ZUGPUNKTE) { const k = Math.floor(p.x / RASTER) * 1000 + Math.floor(p.z / RASTER); const l = m.get(k); if (l) l.push(p); else m.set(k, [p]); } return m; })();
/** Worauf der Zug gerade zielt: das Beste in Blickrichtung. Hohes zählt mehr als Weites, und was hinter einem Haus steckt, gar nicht. */
export function zugziel(h: P3, gier: number, nick: number, w: FadenWerte = FADEN_ANFANG): P3 | null {
  const reich = ZUGWEITE * w.weite;
  const [cx, cz] = [Math.cos(gier), Math.sin(gier)];
  const l: { p: P3; wert: number; d: number }[] = [];
  const [i0, j0] = [Math.floor((h.x + cx * reich * 0.5) / RASTER), Math.floor((h.z + cz * reich * 0.5) / RASTER)];
  for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) for (const p of zugRaster.get(i * 1000 + j) ?? []) {
    const [dx, dy, dz] = [p.x - h.x, p.y - h.y, p.z - h.z];
    const flach = Math.hypot(dx, dz);
    const d = Math.hypot(flach, dy);
    if (d > reich || d < 7 || dy < -12) continue;
    const ab = Math.acos(klemm((dx * cx + dz * cz) / (flach || 1), -1, 1));
    if (ab > 0.6) continue;
    // Die Kamera schaut meist etwas nach unten, gemeint sind trotzdem die Dächer vor ihm.
    const steil = Math.abs(Math.atan2(dy, flach) - (nick + 0.34));
    l.push({ p, d, wert: ab * 26 + steil * 11 + Math.abs(d - 24) * 0.12 - Math.min(10, Math.max(0, dy)) * 0.3 });
  }
  l.sort((a, b) => a.wert - b.wert);
  for (const { p, d } of l.slice(0, 7)) {
    const [ox, oy, oz] = [h.x, h.y + 1.5, h.z];
    const [dx, dy, dz] = [p.x - ox, p.y + 1.1 - oy, p.z - oz];
    const n = Math.hypot(dx, dy, dz);
    if (d > 7 && !strahl(ox, oy, oz, dx / n, dy / n, dz / n, n - 0.8)) return p;
  }
  return null;
}

/** Steiler als so geht es nach dem Loslassen nicht hinauf. */
const HOCH = 13;
type Melden = (e: Ereignis, kraft?: number) => void;
/** Lässt den Faden los. Vorn im Schwung gibt es dafür Höhe und Tempo. */
function loslassen(h: Held, f: Faden, selbst: boolean, melden: Melden) {
  const w = f.winkel;
  const v = Math.hypot(h.vx, h.vz);
  const glanz = selbst && w > GLANZ[0] && w < GLANZ[1] && h.vy > 0;
  const [ux, uz] = v > 0.5 ? [h.vx / v, h.vz / v] : [Math.cos(h.blick), Math.sin(h.blick)];
  if (glanz) { h.vx += ux * 5; h.vz += uz * 5; h.vy = Math.max(h.vy, 5) + 7.5; h.fluss = Math.min(1, h.fluss + 0.12); h.kette += 1; } else if (w > 0) { h.vy = Math.max(h.vy, 1) + 4.5; h.fluss = Math.min(1, h.fluss + 0.04); }
  // Was zu steil hinaufginge, trägt lieber nach vorn: Kurze Flüge, bald der nächste Faden.
  const hoch = glanz ? HOCH + 3 : HOCH;
  if (h.vy > hoch) { const mehr = (h.vy - hoch) * 0.7; h.vx += ux * mehr; h.vz += uz * mehr; h.vy = hoch; }
  const n = Math.hypot(h.vx, h.vz); const max = SCHWUNG_MAX - 4; if (n > max) { h.vx *= max / n; h.vz *= max / n; }
  f.seil = null; f.frei = 0; f.schwuenge += 1; h.dauer = 0; h.gefallen = false;
  melden(glanz ? 'glanz' : 'fadenlos', Math.min(1, n / max));
}
function anhaengen(h: Held, f: Faden, e: Eingabe, w: FadenWerte, melden: Melden): boolean {
  const will = Math.hypot(e.x, e.z);
  const v = Math.hypot(h.vx, h.vz);
  const [fx, fz] = will > 0.25 ? [e.x / will, e.z / will] : v > 3 ? [h.vx / v, h.vz / v] : [Math.cos(h.blick), Math.sin(h.blick)];
  const q = haftpunkt(h, fx, fz, f.hand, w);
  if (!q) return false;
  f.seil = { px: q.p.x, py: q.p.y, pz: q.p.z, lang: q.lang, soll: q.soll, ax: q.a.x, ay: q.a.y, az: q.a.z, hand: q.hand, t: 0, steigt: false };
  f.hand = q.hand; f.ruck = 1; f.winkel = -0.6;
  // Wer fast steht, bekommt einen Anschubser; wer fällt, nimmt den Fall als Schwung mit.
  const laengs = h.vx * fx + h.vz * fz;
  const soll = Math.max(laengs, 13 * w.tempo);
  h.vx = fx * soll; h.vz = fz * soll;
  h.blick = Math.atan2(fz, fx); h.schub = 0; h.ladung = 0; h.gleich = false; h.gefallen = false; h.rutscht = false;
  melden('faden', 0.5);
  return true;
}

/** Ein fester Rechenschritt am Faden. Nur solange er schwingt oder gezogen wird; sonst gilt `schritt`. */
function amFaden(h: Held, f: Faden, s: Seilstand, e: Eingabe, w: FadenWerte, melden: Melden) {
  const dt = SCHRITT;
  s.t += dt; h.dauer += dt; h.satz = Math.max(0, h.satz - dt); h.wandpause = Math.max(0, h.wandpause - dt);
  const will = Math.min(1, Math.hypot(e.x, e.z));
  let vh = Math.hypot(h.vx, h.vz);
  // Der Stick dreht die Ebene: Geschwindigkeit und Drehpunkt wandern gemeinsam um ihn herum.
  const drehe = (a: number) => { const [c, si] = [Math.cos(a), Math.sin(a)]; [h.vx, h.vz] = [h.vx * c - h.vz * si, h.vx * si + h.vz * c]; const [rx, rz] = [s.px - h.x, s.pz - h.z]; [s.px, s.pz] = [h.x + rx * c - rz * si, h.z + rx * si + rz * c]; };
  if (will > 0.25 && vh > 2) { const d = wickeln(Math.atan2(e.z, e.x) - Math.atan2(h.vz, h.vx)); if (Math.abs(d) < 2.6) drehe(klemm(d, -1, 1) * 2.4 * dt); }
  h.vy -= SCHWERE * 0.92 * dt;
  // Einholen: Der Faden wird kürzer und hebt ihn über das Pflaster.
  s.lang += (Math.max(s.soll, s.lang - 11 * dt) - s.lang);
  const v0 = Math.hypot(h.vx, h.vy, h.vz);
  const ziel = SCHWUNG * w.tempo * (1 + 0.25 * h.fluss) * (0.72 + 0.28 * will);
  if (v0 < ziel && v0 > 0.5) { const a = (13 * w.tempo * dt) / v0; h.vx += h.vx * a; h.vy += h.vy * a; h.vz += h.vz * a; } else if (v0 > ziel * 1.25) { const g = Math.exp(-0.5 * dt); h.vx *= g; h.vy *= g; h.vz *= g; }
  const alt = { x: h.x, y: h.y, z: h.z, vx: h.vx, vy: h.vy, vz: h.vz };
  h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
  // --- Der Faden zieht nur, er schiebt nicht ---
  let [dx, dy, dz] = [h.x - s.px, h.y + HAENDE - s.py, h.z - s.pz];
  const d = Math.hypot(dx, dy, dz);
  if (d > s.lang) {
    [dx, dy, dz] = [dx / d, dy / d, dz / d];
    h.x = s.px + dx * s.lang; h.y = s.py + dy * s.lang - HAENDE; h.z = s.pz + dz * s.lang;
    const r = h.vx * dx + h.vy * dy + h.vz * dz;
    if (r > 0) {
      const v = Math.hypot(h.vx, h.vy, h.vz);
      h.vx -= dx * r; h.vy -= dy * r; h.vz -= dz * r;
      // Was der Faden schluckt, geht fast ganz in den Schwung: Ein Sturz wird zu Tempo.
      const n = Math.hypot(h.vx, h.vy, h.vz);
      if (n > 0.5) { const g = Math.min(1.6, (v * (r > 1.5 ? 0.97 : 1)) / n); h.vx *= g; h.vy *= g; h.vz *= g; }
    }
  }
  // --- Häuser: streifen heißt entlanglaufen, frontal heißt an die Wand ---
  const vorher = { x: h.vx, z: h.vz };
  vh = Math.hypot(h.vx, h.vz);
  const wand = ausHaeusern(h);
  if (wand) {
    const rein = -(vorher.x * wand.nx + vorher.z * wand.nz) / (vh || 1);
    const zu = -(e.x * wand.nx + e.z * wand.nz);
    if (rein > 0.72 || (rein > 0.4 && zu > 0.6)) {
      // Frontal: Er lässt los und klebt an der Wand oder zieht sich über die Kante. Das rechnet der nächste gewöhnliche Schritt.
      Object.assign(h, alt); f.seil = null; f.frei = 0; h.wandpause = 0; h.dauer = 0.3; melden('fadenlos', 0.2);
      return;
    }
    const n = Math.hypot(h.vx, h.vz);
    if (n > 0.5) { const a = wickeln(Math.atan2(h.vz, h.vx) - Math.atan2(vorher.z, vorher.x)); const g = (vh * 0.99) / n; h.vx *= g; h.vz *= g; const [c, si] = [Math.cos(a), Math.sin(a)]; const [rx, rz] = [s.px - h.x, s.pz - h.z]; s.px = h.x + rx * c - rz * si + wand.nx * 0.02; s.pz = h.z + rx * si + rz * c + wand.nz * 0.02; }
  }
  ausDingen(h);
  if (zumRand(h.x, h.z) < 0) { [h.x, h.z] = imLand(h.x, h.z); f.seil = null; f.frei = 0; h.vx *= -0.2; h.vz *= -0.2; return; }
  vh = Math.hypot(h.vx, h.vz);
  if (vh > 1) h.blick = Math.atan2(h.vz, h.vx);
  const [ux, uz] = [Math.cos(h.blick), Math.sin(h.blick)];
  f.winkel = Math.atan2((h.x - s.px) * ux + (h.z - s.pz) * uz, Math.max(0.01, s.py - h.y - HAENDE));
  if (untergetaucht(h.x, h.y, h.z)) { melden('wasser'); return; }
  // --- Boden und Dach: mit den Füßen kurz mitlaufen und weiterschwingen ---
  const b = standHoehe(h.x, h.z, h.y + Math.max(0.5, vh * dt * 1.5));
  if (h.y <= b) {
    h.y = b;
    if (vh < 5 || (will < 0.1 && !e.knopf)) { f.seil = null; f.frei = 0; h.modus = 'boden'; h.vy = 0; h.dauer = 0; melden('landung', 0.2); return; }
    const n = Math.hypot(h.vx, h.vy, h.vz);
    h.vy = Math.max(h.vy, 1.5); h.vx = ux * n * 0.995; h.vz = uz * n * 0.995;
    // Unter ihm liegt ein Dach: Der Drehpunkt rückt nach, damit er nicht hineingezogen wird.
    s.py = Math.max(s.py, b + 6.5); s.soll = Math.min(s.soll, s.py - b - HAENDE - 0.4);
  }
  if (f.winkel > 0 && h.vy > 3) s.steigt = true;
  // Losgelassen wird mit dem Knopf, spätestens aber ganz vorn: Weiter hinauf trägt kein Schwung.
  if (!e.knopf && s.t > 0.12) loslassen(h, f, true, melden);
  else if (f.winkel > 1.2 || (s.steigt && f.winkel > 0.2 && h.vy < 1.2) || s.t > 4) loslassen(h, f, false, melden);
}
function gezogen(h: Held, f: Faden, z: Zug, e: Eingabe, druck: boolean, melden: Melden) {
  const dt = SCHRITT;
  if (druck) z.weiter = true;
  z.t += dt / z.dauer; h.dauer += dt;
  const t = Math.min(1, z.t);
  const g = t * t * (1.6 - 0.6 * t);
  const alt = { x: h.x, y: h.y, z: h.z };
  h.x = z.ax + (z.bx - z.ax) * g; h.z = z.az + (z.bz - z.az) * g;
  h.y = z.ay + (z.by - z.ay) * g + Math.sin(Math.PI * t) * 1.1;
  h.vx = (h.x - alt.x) / dt; h.vy = (h.y - alt.y) / dt; h.vz = (h.z - alt.z) / dt;
  if (Math.hypot(h.vx, h.vz) > 1) h.blick = Math.atan2(h.vz, h.vx);
  if (t < 1) return;
  f.zug = null; f.frei = 9; f.ruck = 1;
  h.y = Math.max(z.by, standHoehe(z.bx, z.bz, z.by + 0.6));
  const [ux, uz] = [Math.cos(h.blick), Math.sin(h.blick)];
  h.gefallen = h.gleich = false; h.luftspruenge = 0; h.dauer = 0;
  if (z.weiter) abflug(h, f, ux, uz, melden);
  else { h.modus = 'boden'; h.vx = h.vy = h.vz = 0; h.ladung = 0; h.gedrueckt = e.knopf; f.frisch = 0.3; melden('zugda'); }
}
/** Der große Satz von der Spitze: genau im Augenblick des Ankommens abgesprungen. */
function abflug(h: Held, f: Faden, ux: number, uz: number, melden: Melden) {
  h.modus = 'luft'; h.y += 0.05; h.vx = ux * 23; h.vz = uz * 23; h.vy = 14; h.dauer = 0; h.gedrueckt = true; h.schub = 0; h.ladung = 0;
  h.fluss = Math.min(1, h.fluss + 0.14); h.kette += 1; f.frisch = 0; f.frei = 0;
  melden('abflug', 1);
}
/** Schießt den Zugfaden zu `ziel`, oder gibt ohne Ziel einmal je Flug einen Ruck nach vorn. */
export function ziehen(h: Held, ziel: P3 | null, e: Eingabe, w: FadenWerte = FADEN_ANFANG): 'zug' | 'ruck' | null {
  const f = h.faden;
  if (!f || f.zug || h.modus === 'ueber') return null;
  const hand = -f.hand as 1 | -1;
  if (ziel) {
    const d = Math.hypot(ziel.x - h.x, ziel.y - h.y, ziel.z - h.z);
    f.zug = { ax: h.x, ay: h.y, az: h.z, bx: ziel.x, by: ziel.y, bz: ziel.z, t: 0, dauer: 0.16 + d / (44 * w.zug), hand, weiter: false };
    f.hand = hand; f.seil = null; h.modus = 'luft'; h.wand = h.kante = h.stange = h.seil = null; h.dauer = 0; h.rutscht = false; h.ladung = 0; h.schub = 0;
    return 'zug';
  }
  if (f.ruck < 1 || h.modus !== 'luft') return null;
  const will = Math.hypot(e.x, e.z);
  const [ux, uz] = will > 0.25 ? [e.x / will, e.z / will] : [Math.cos(h.blick), Math.sin(h.blick)];
  const v = Math.max(20 * w.ruck, Math.hypot(h.vx, h.vz));
  f.seil = null; f.ruck = 0; f.hand = hand; f.frei = 0; h.vx = ux * v; h.vz = uz * v; h.vy = Math.max(h.vy, 5.5); h.blick = Math.atan2(uz, ux); h.dauer = 0;
  return 'ruck';
}

/** So lange fliegt er nach dem Loslassen frei, ehe ein gehaltener Knopf den nächsten Faden schießt. */
const LUFTPAUSE = 0.26;
/** Darüber bremst die Luft. */
const REISE = 27;
/** Ein Bild als Fadenläufer. */
export function fadenTakt(alt: Held, e0: Eingabe, k: Koennen, w: FadenWerte, dtRoh: number, uhr: Uhr): { h: Held; ereignisse: { was: Ereignis; kraft: number }[] } {
  const h = kopie(alt);
  const f = h.faden!;
  const ereignisse: { was: Ereignis; kraft: number }[] = [];
  const melden: Melden = (was, kraft = 0) => { if (was !== 'laub' || !ereignisse.some((q) => q.was === 'laub')) ereignisse.push({ was, kraft }); };
  uhr.rest += Math.min(0.05, Math.max(0, dtRoh));
  // In der Luft trägt ihn der Schwung weiter als zu Fuß, und an Wänden hält ihn der Faden.
  const kb: Koennen = { ...k, luftspruenge: 0, wand: k.wand * 1.7, zug: k.zug * 1.4, sprung: k.sprung * 0.55 };
  const kl: Koennen = { ...kb, tempo: k.tempo * 1.5, luft: k.luft * 1.15 };
  while (uhr.rest >= SCHRITT) {
    uhr.rest -= SCHRITT;
    uhr.vor = { x: h.x, y: h.y, z: h.z, blick: h.blick };
    const druck = e0.knopf && !h.gedrueckt;
    f.frei += SCHRITT; f.frisch = Math.max(0, f.frisch - SCHRITT); f.leer = Math.max(0, f.leer - SCHRITT);
    if (f.zug) { h.gedrueckt = e0.knopf; gezogen(h, f, f.zug, e0, druck, melden); }
    else if (f.seil) { h.gedrueckt = e0.knopf; amFaden(h, f, f.seil, e0, w, melden); }
    else {
      if (h.modus === 'boden') { f.schwuenge = 0; f.ruck = 1; if (druck && f.frisch > 0) { const will = Math.hypot(e0.x, e0.z); abflug(h, f, will > 0.25 ? e0.x / will : Math.cos(h.blick), will > 0.25 ? e0.z / will : Math.sin(h.blick), melden); continue; } }
      if (h.modus === 'luft') {
        const nochSprung = h.gefallen && h.dauer < NACHSICHT;
        // Der Druck vom Boden springt erst fertig; gehalten geht er dann in den Faden über.
        if (e0.knopf && h.schub <= 0 && !nochSprung && f.leer <= 0 && (druck || (f.frei > LUFTPAUSE && h.vy < 4 && h.dauer > 0.12))) {
          h.gedrueckt = true;
          if (anhaengen(h, f, e0, w, melden)) continue;
          if (druck) melden('fadenleer');
          f.leer = 0.12;
        }
        // Aus großer Höhe fängt ihn der Faden ab: Er kommt immer weich auf.
        const bald = h.vy < -14 && h.y + h.vy * 0.22 < standHoehe(h.x + h.vx * 0.2, h.z + h.vz * 0.2, h.y);
        const nur: Eingabe = { ...e0, knopf: nochSprung || h.schub > 0 ? e0.knopf : false, sofort: true, immer: true, rolle: !!e0.rolle || bald };
        const merk = h.gedrueckt;
        schritt(h, nur, kl, melden);
        if (!nur.knopf) h.gedrueckt = merk && e0.knopf;
        const vh = Math.hypot(h.vx, h.vz);
        if (h.modus === 'luft' && vh > REISE) { const g = Math.exp(-1.5 * SCHRITT * Math.min(1, (vh - REISE) / 6)); h.vx *= g; h.vz *= g; }
      } else {
        // Weiter gehalten heißt weiter: Er springt, sobald er wieder steht, und stößt sich von Wand und Kante ab, statt dort hängen zu bleiben.
        if (e0.knopf && h.gedrueckt && ((h.modus === 'boden' && h.dauer > 0.1 && Math.hypot(e0.x, e0.z) > 0.3) || ((h.modus === 'wand' || h.modus === 'kante') && h.dauer > 0.3 && !h.kante?.zieht))) h.gedrueckt = false;
        schritt(h, { ...e0, sofort: true, immer: true }, kb, melden);
      }
    }
    if (ereignisse.some((q) => q.was === 'wasser')) return { h: { ...ausDemWasser(h), faden: neuerFaden(), luftspruenge: 0 }, ereignisse };
  }
  return { h, ereignisse };
}
/** Wo der Faden im Bild herkommt und hingeht, solange einer da ist. */
export const fadenBild = (h: Held): { hand: 1 | -1; ziel: P3 } | null => { const f = h.faden; return !f ? null : f.seil ? { hand: f.seil.hand, ziel: { x: f.seil.ax, y: f.seil.ay, z: f.seil.az } } : f.zug ? { hand: f.zug.hand, ziel: { x: f.zug.bx, y: f.zug.by + 0.2, z: f.zug.bz } } : null; };
/** Wie schnell er am Faden höchstens reist, für die Anzeige. */
export const reisetempo = (h: Held, k: Koennen) => Math.max(lauftempo(h, k), SCHWUNG);
export { BAEUME, randHoehe };
