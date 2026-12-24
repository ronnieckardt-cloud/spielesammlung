/**
 * Spiel-Controller — rein, getestet. Gebaut für die übliche Belegung (`mapping: 'standard'`), also auch für den SteelSeries Nimbus am iPad.
 * Der hat keine klickbaren Sticks: Auf L3 und R3 liegt deshalb nie etwas.
 */
export type PadRoh = { axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] };
export type PadStand = { an: boolean; links: [number, number]; rechts: [number, number]; gedrueckt: ReadonlySet<number>; neu: ReadonlySet<number>; losgelassen: ReadonlySet<number>; /** Menüschritt: mit dem Steuerkreuz oder dem Stick, bei Halten wiederholt. */ schritt: [number, number] | null; warten: number; richtung: string };
export const PAD_AUS: PadStand = { an: false, links: [0, 0], rechts: [0, 0], gedrueckt: new Set(), neu: new Set(), losgelassen: new Set(), schritt: null, warten: 0, richtung: '' };
export const TASTE = { a: 0, b: 1, x: 2, y: 3, l1: 4, r1: 5, l2: 6, r2: 7, zurueck: 8, menue: 9, hoch: 12, runter: 13, links: 14, rechts: 15, mitte: 16 } as const;
/** Alte Sticks stehen nie genau in der Mitte: erst ab 18 Prozent zählt es, und ab 95 Prozent ist voll. */
const TOT = 0.18;
export function stick(x: number, y: number): [number, number] {
  const l = Math.hypot(x, y);
  if (!(l > TOT)) return [0, 0];
  const w = Math.min(1, (l - TOT) / (0.95 - TOT)) / l;
  return [x * w, y * w];
}
export function padTakt(alt: PadStand, roh: PadRoh | null, dt: number): PadStand {
  if (!roh) return alt.an ? { ...PAD_AUS, losgelassen: alt.gedrueckt } : PAD_AUS;
  const gedrueckt = new Set<number>();
  roh.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) gedrueckt.add(i); });
  const links = stick(roh.axes[0] ?? 0, roh.axes[1] ?? 0);
  const rechts = stick(roh.axes[2] ?? 0, roh.axes[3] ?? 0);
  const kreuz: [number, number] = [Number(gedrueckt.has(TASTE.rechts)) - Number(gedrueckt.has(TASTE.links)), Number(gedrueckt.has(TASTE.runter)) - Number(gedrueckt.has(TASTE.hoch))];
  const [mx, my] = kreuz[0] || kreuz[1] ? kreuz : Math.hypot(...links) > 0.55 ? links : [0, 0];
  const ziel: [number, number] | null = !mx && !my ? null : Math.abs(mx) > Math.abs(my) ? [Math.sign(mx), 0] : [0, Math.sign(my)];
  const richtung = ziel ? ziel.join() : '';
  let [warten, schritt]: [number, [number, number] | null] = [alt.warten - dt, null];
  if (ziel && (richtung !== alt.richtung || warten <= 0)) { schritt = ziel; warten = richtung !== alt.richtung ? 0.4 : 0.14; }
  return { an: true, links, rechts, gedrueckt, neu: new Set([...gedrueckt].filter((i) => !alt.gedrueckt.has(i))), losgelassen: new Set([...alt.gedrueckt].filter((i) => !gedrueckt.has(i))), schritt, warten, richtung };
}
/** Welche Taste der Tastatur ein Knopf im Spiel bedeutet: So gibt es nur einen Weg in die Bewegung. */
export const PAD_TASTEN: Readonly<Record<number, readonly string[]>> = { [TASTE.a]: ['Space'], [TASTE.r2]: ['Space'], [TASTE.b]: ['ShiftLeft'], [TASTE.l1]: ['ShiftLeft'], [TASTE.x]: ['KeyF', 'KeyE'], [TASTE.r1]: ['KeyF', 'KeyE'] };
export type Kasten = { x: number; y: number; b: number; h: number };
/** Der nächste Knopf in einer Richtung: Was gerade voraus liegt, schlägt, was seitlich näher ist. −1, wenn dort nichts mehr kommt. */
export function naechster(liste: readonly Kasten[], von: number, [dx, dy]: readonly [number, number]): number {
  const a = liste[von];
  if (!a) return liste.length ? 0 : -1;
  const [ax, ay] = [a.x + a.b / 2, a.y + a.h / 2];
  let [best, w] = [-1, Infinity];
  liste.forEach((q, i) => {
    if (i === von) return;
    const [ex, ey] = [q.x + q.b / 2 - ax, q.y + q.h / 2 - ay];
    const vor = ex * dx + ey * dy;
    // Überlappen sich zwei Knöpfe quer zur Richtung, liegen sie genau voraus.
    const quer = dx ? Math.max(0, Math.abs(ey) - (a.h + q.h) / 2) : Math.max(0, Math.abs(ex) - (a.b + q.b) / 2);
    // Voraus liegt nur, was wirklich hinter der eigenen Kante beginnt: Ein breiter Knopf darüber ist nicht „rechts“.
    if (vor < 4 || vor < (dx ? a.b + q.b : a.h + q.h) / 2 - 6) return;
    const n = vor + quer * 3 + (dx ? Math.abs(ey) : Math.abs(ex)) * 0.2;
    if (n < w) [best, w] = [i, n];
  });
  return best;
}
