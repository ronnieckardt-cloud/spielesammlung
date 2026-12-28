import { teileSauber, type Teile } from './radteile';
import { SCHWERE, heldAmStart, type Held, type Modus, type P3, type Ueber, type Ueberart } from './bewegung';
import { KLEIDER, type Garderobe, type Platz } from './kleider';
import { TORE_MAX } from './rennen';
import { neuesRad, type Rad } from './rad';
import { HAEUSER } from './stadt';
import { RADTRICKS, TRICKS, type TrickArt } from './tricks';

/**
 * Freunde, die gerade auch durch Weimar laufen — rein, getestet. Hier wird aus Flo ein kleines Bündel Zahlen und aus dem Bündel wieder eine Figur.
 *
 * Fünfmal je Sekunde kommt ein Bündel an, gezeichnet wird sechzigmal. Deshalb läuft das Bild des Freundes einen Augenblick hinterher und gleitet
 * immer zwischen zwei bekannten Punkten: Dann ruckelt er nicht, auch wenn das Netz es tut. Was hereinkommt, ist fremd: Passt eine Zahl nicht, zählt
 * das ganze Bündel nicht. Freier Text wird nie übertragen.
 */
const MODI: readonly Modus[] = ['boden', 'luft', 'wand', 'seil', 'stange', 'ueber', 'kante', 'schwimmt', 'boot'];
const UEBERARTEN: readonly Ueberart[] = ['huerde', 'kong', 'flanke', 'lazy', 'dash', 'auf', 'hoch'];
const TRICKARTEN = Object.keys(TRICKS) as TrickArt[];
/** Ändert sich der Aufbau, verstehen sich zwei Fassungen lieber gar nicht als falsch. */
export const FASSUNG = 1;
export type Gestik = { salto: number; rolle: number; hart: number; trick: { art: TrickArt; t: number; seite: number } | null };
/** Ein Augenblick eines Freundes. `tore` zählt nur im Rennen. */
export type Abbild = { t: number; held: Held; gestik: Gestik; tore: number };
export type Buendel = { f: number; t: number; p: number[]; e?: number[]; r?: number[]; z?: number };

const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const ja = (q: boolean | undefined) => (q ? 1 : 0);

export function packen(h: Held, g: Gestik, t: number, tore = 0): Buendel {
  let modus: Modus = h.modus; let e: number[] | undefined;
  const haus = h.modus === 'wand' ? h.wand?.haus : h.modus === 'kante' ? h.kante?.haus : undefined;
  const nr = haus ? HAEUSER.indexOf(haus) : -1;
  if (h.modus === 'wand' && h.wand && nr >= 0) e = [nr, h.wand.nx, h.wand.nz].map(r3);
  else if (h.modus === 'kante' && h.kante && nr >= 0) e = [nr, h.kante.nx, h.kante.nz, h.kante.oben, h.kante.zieht, h.kante.x, h.kante.z].map(r3);
  else if (h.modus === 'stange' && h.stange) e = [h.stange.nr, h.stange.w, h.stange.v, h.stange.dx, h.stange.dz, h.stange.p].map(r3);
  else if (h.modus === 'seil' && h.seil) e = [h.seil.nr, h.seil.t, h.seil.v].map(r3);
  else if (h.modus === 'ueber' && h.ueber) { const q = h.ueber; e = [UEBERARTEN.indexOf(q.art), q.t, q.dauer, q.ax, q.ay, q.az, q.bx, q.by, q.bz, q.oben, q.vor, q.nach, q.aus, ja(q.stil)].map(r3); }
  // Hängt er an etwas, das es beim anderen nicht als Haus gibt, sieht man ihn eben in der Luft.
  else if (h.modus !== 'boden' && h.modus !== 'schwimmt' && h.modus !== 'boot') modus = 'luft';
  const p = [MODI.indexOf(modus), h.x, h.y, h.z, h.vx, h.vy, h.vz, h.blick, Math.min(99, h.dauer), Math.max(0, h.ladung), ja(h.rutscht) + 2 * ja(h.schmal) + 4 * ja(h.bein < 0), h.hang, h.rollt, h.satz, g.salto, g.rolle, g.hart, g.trick ? TRICKARTEN.indexOf(g.trick.art) : -1, g.trick?.t ?? 0, g.trick?.seite ?? 0].map(r2);
  const w = h.rad;
  return { f: FASSUNG, t: Math.round(t), p, ...(e ? { e } : {}), ...(w ? { r: [w.nick, w.neig, w.lenk, w.tritt % 1000, w.weg % 1000, w.hoch, w.hochZeit, w.vorn, w.pogo, w.liegt, w.art, ja(w.steh), w.halt].map(r2) } : {}), ...(tore ? { z: tore } : {}) };
}

const zahlen = (q: unknown, n: number, max = 5000): q is number[] => Array.isArray(q) && q.length === n && q.every((x) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= max);
export function auspacken(roh: unknown): Abbild | null {
  const b = roh as Partial<Buendel> | null;
  if (!b || typeof b !== 'object' || b.f !== FASSUNG || typeof b.t !== 'number' || !Number.isFinite(b.t) || !zahlen(b.p, 20)) return null;
  const p = b.p; let modus = MODI[p[0]!]; if (!modus) return null;
  const merk = p[10]!;
  let rad: Rad | undefined;
  if (b.r !== undefined) { if (!zahlen(b.r, 13)) return null; const q = b.r; rad = { ...neuesRad(Math.max(0, Math.round(q[10]!))), nick: q[0]!, neig: q[1]!, lenk: q[2]!, tritt: q[3]!, weg: q[4]!, hoch: q[5]!, hochZeit: q[6]!, vorn: q[7]!, pogo: q[8]!, liegt: q[9]!, steh: !!q[11], halt: q[12]! }; }
  const dazu: Partial<Held> = {};
  const e = b.e ?? [];
  if (modus === 'wand' || modus === 'kante') {
    const haus = HAEUSER[e[0]!];
    if (modus === 'wand') { if (!haus || !zahlen(e, 3)) return null; dazu.wand = { haus, nx: e[1]!, nz: e[2]! }; }
    else { if (!haus || !zahlen(e, 7)) return null; dazu.kante = { haus, nx: e[1]!, nz: e[2]!, oben: e[3]!, zieht: e[4]!, x: e[5]!, z: e[6]! }; }
  } else if (modus === 'stange') { if (!zahlen(e, 6)) return null; dazu.stange = { nr: Math.round(e[0]!), w: e[1]!, v: e[2]!, dx: e[3]!, dz: e[4]!, p: e[5]! }; }
  else if (modus === 'seil') { if (!zahlen(e, 3)) return null; dazu.seil = { nr: Math.round(e[0]!), t: e[1]!, v: e[2]! }; }
  else if (modus === 'ueber') { const art = UEBERARTEN[e[0]!]; if (!art || !zahlen(e, 14)) return null; dazu.ueber = { art, t: e[1]!, dauer: Math.max(0.05, e[2]!), ax: e[3]!, ay: e[4]!, az: e[5]!, bx: e[6]!, by: e[7]!, bz: e[8]!, oben: e[9]!, vor: e[10]!, nach: e[11]!, aus: e[12]!, stil: !!e[13] }; }
  if (rad && modus !== 'boden' && modus !== 'luft') modus = 'luft';
  const held: Held = { ...heldAmStart({ x: p[1]!, y: p[2]!, z: p[3]!, modus, blick: p[7]!, dauer: Math.max(0, p[8]!) }), vx: p[4]!, vy: p[5]!, vz: p[6]!, ladung: Math.max(0, Math.min(1, p[9]!)), rutscht: !!(merk & 1), schmal: !!(merk & 2), bein: merk & 4 ? -1 : 1, hang: p[11]!, rollt: p[12]!, satz: p[13]!, ...dazu, ...(rad ? { rad } : {}) };
  const art = TRICKARTEN[p[17]!];
  return { t: b.t, held, gestik: { salto: eins(p[14]!), rolle: eins(p[15]!), hart: eins(p[16]!), trick: art ? { art, t: eins(p[18]!), seite: p[19]! < 0 ? -1 : 1 } : null }, tore: typeof b.z === 'number' && Number.isFinite(b.z) ? Math.max(0, Math.min(TORE_MAX, Math.floor(b.z))) : 0 };
}
const eins = (n: number) => Math.max(0, Math.min(1, n));
const zwischen = (a: number, b: number, u: number) => a + (b - a) * u;
const winkel = (a: number, b: number, u: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
/** Bogen durch zwei Punkte mit ihren Geschwindigkeiten: Ein Sprung bleibt so rund, auch wenn von ihm nur drei Punkte ankommen. */
const bogen = (a: number, va: number, b: number, vb: number, u: number, d: number) => { const [u2, u3] = [u * u, u * u * u]; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * d * va + (-2 * u3 + 3 * u2) * b + (u3 - u2) * d * vb; };

/** Weiter als so weit in einem Schritt heißt versetzt, nicht gelaufen. */
const sprungWeit = (a: P3, b: P3, d: number) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 6 + d * 65;
export function dazwischen(a: Abbild, b: Abbild, t: number): Abbild {
  const d = Math.max(0.001, (b.t - a.t) / 1000); const s = (t - a.t) / 1000; const u = Math.max(0, Math.min(1, s / d));
  const [p, q] = [a.held, b.held];
  if (sprungWeit(p, q, d)) return u < 1 ? a : b;
  const spaet = u > 0.5 ? b : a; const h = spaet.held;
  const rund = d < 0.6 && p.modus === q.modus && (p.modus === 'luft' || p.modus === 'boden');
  const weg = (k: 'x' | 'y' | 'z', v: 'vx' | 'vy' | 'vz') => (rund && (k !== 'y' || p.modus === 'luft') ? bogen(p[k], p[v], q[k], q[v], u, d) : zwischen(p[k], q[k], u));
  const held: Held = { ...h, x: weg('x', 'vx'), y: weg('y', 'vy'), z: weg('z', 'vz'), vx: zwischen(p.vx, q.vx, u), vy: p.modus === q.modus ? zwischen(p.vy, q.vy, u) : h.vy, vz: zwischen(p.vz, q.vz, u), blick: winkel(p.blick, q.blick, u), ladung: zwischen(p.ladung, q.ladung, u), hang: zwischen(p.hang, q.hang, u), dauer: spaet === a ? p.dauer + s : p.modus === q.modus && q.dauer > p.dauer ? p.dauer + s : Math.max(0, q.dauer - (d - s)) };
  if (p.ueber && q.ueber && p.ueber.ax === q.ueber.ax && p.ueber.az === q.ueber.az) held.ueber = { ...q.ueber, t: zwischen(p.ueber.t, q.ueber.t, u) };
  else if (h.ueber) held.ueber = vor(h.ueber, spaet === a ? s : s - d);
  if (p.kante && q.kante && p.kante.haus === q.kante.haus) held.kante = { ...h.kante!, zieht: zwischen(p.kante.zieht, q.kante.zieht, u) };
  if (p.stange && q.stange && p.stange.nr === q.stange.nr) held.stange = { ...h.stange!, w: winkel(p.stange.w, q.stange.w, u) };
  if (p.rad && q.rad) { const [m, n] = [p.rad, q.rad]; held.rad = { ...h.rad!, nick: winkel(m.nick, n.nick, u), neig: zwischen(m.neig, n.neig, u), lenk: zwischen(m.lenk, n.lenk, u), hoch: zwischen(m.hoch, n.hoch, u), vorn: zwischen(m.vorn, n.vorn, u), tritt: n.tritt >= m.tritt ? zwischen(m.tritt, n.tritt, u) : h.rad!.tritt, weg: n.weg >= m.weg ? zwischen(m.weg, n.weg, u) : h.rad!.weg }; }
  return { t, held, gestik: gestikDazwischen(a, b, u, s, d, !!h.rad), tore: spaet.tore };
}
const vor = (q: Ueber, s: number): Ueber => ({ ...q, t: Math.max(0, Math.min(1, q.t + s / q.dauer)) });
/** Salto und Rolle laufen von eins nach null, ein Trick von null nach eins. Beginnt eines dazwischen, wird es zurückgerechnet. */
function gestikDazwischen(a: Abbild, b: Abbild, u: number, s: number, d: number, rad: boolean): Gestik {
  const [p, q] = [a.gestik, b.gestik]; const ab = (m: number, n: number) => (n <= m ? zwischen(m, n, u) : u > 0.5 ? n : m);
  const lang = (art: TrickArt) => (rad ? RADTRICKS : TRICKS)[art].dauer;
  let trick = null as Gestik['trick'];
  if (p.trick && q.trick && p.trick.art === q.trick.art && q.trick.t >= p.trick.t) trick = { ...q.trick, t: zwischen(p.trick.t, q.trick.t, u) };
  else if (q.trick && q.trick.t - (d - s) / lang(q.trick.art) >= 0) trick = { ...q.trick, t: q.trick.t - (d - s) / lang(q.trick.art) };
  else if (p.trick && p.trick.t + s / lang(p.trick.art) < 1) trick = { ...p.trick, t: p.trick.t + s / lang(p.trick.art) };
  return { salto: ab(p.salto, q.salto), rolle: ab(p.rolle, q.rolle), hart: ab(p.hart, q.hart), trick };
}

/** Was von einem Freund ankam, und wie weit sein Bild hinterherläuft. Zeiten in Millisekunden. */
export type Puffer = { liste: readonly Abbild[]; /** Kleinster gesehener Abstand der beiden Uhren. */ uhr: number; verzug: number; zuletzt: number; abstand: number };
export const pufferNeu = (): Puffer => ({ liste: [], uhr: Infinity, verzug: 260, zuletzt: 0, abstand: 200 });
/** So lange nach dem letzten Lebenszeichen verschwindet er. */
export const WEG_NACH = 14000;
export function dazu(q: Puffer, a: Abbild, jetzt: number): Puffer {
  const letzter = q.liste.at(-1);
  // Zurückgesprungene Uhr: Er hat neu geladen.
  if (letzter && a.t < letzter.t - 3000) return dazu(pufferNeu(), a, jetzt);
  if (letzter && a.t <= letzter.t) return q;
  const uhr = Math.min(jetzt - a.t, q.uhr === Infinity ? Infinity : q.uhr + 0.5);
  return { ...q, liste: [...q.liste, a].slice(-8), uhr, zuletzt: jetzt, abstand: letzter ? Math.min(4500, a.t - letzter.t) : q.abstand };
}
export const verzugTakt = (q: Puffer, dt: number): Puffer => { const soll = Math.min(3200, q.abstand + 70); const m = dt * 600; return { ...q, verzug: q.verzug + Math.max(-m, Math.min(m, soll - q.verzug)) }; };
export function abbildJetzt(q: Puffer, jetzt: number): Abbild | null {
  const l = q.liste; if (!l.length || jetzt - q.zuletzt > WEG_NACH) return null;
  const t = jetzt - q.uhr - q.verzug;
  if (t <= l[0]!.t) return l[0]!;
  for (let i = 1; i < l.length; i++) if (t <= l[i]!.t) return dazwischen(l[i - 1]!, l[i]!, t);
  // Kommt nichts nach, läuft er noch eine Viertelsekunde weiter und bleibt dann stehen.
  const a = l.at(-1)!; const s = Math.min(0.25, (t - a.t) / 1000); const h = a.held;
  if (h.modus === 'luft') return { ...a, held: { ...h, x: h.x + h.vx * s, y: h.y + h.vy * s - (SCHWERE / 2) * s * s, z: h.z + h.vz * s, vy: h.vy - SCHWERE * s, dauer: h.dauer + s } };
  if (h.ueber) return { ...a, held: { ...h, ueber: vor(h.ueber, s), dauer: h.dauer + s } };
  if (h.modus !== 'boden') return a;
  const steht = t - a.t > 600;
  return { ...a, held: { ...h, x: h.x + h.vx * s, z: h.z + h.vz * s, dauer: h.dauer + (t - a.t) / 1000, ...(steht ? { vx: 0, vz: 0 } : {}) } };
}

/** Wie oft gesendet wird, in Millisekunden. In der Nähe flüssig, weit weg nur für den Stadtplan: Das schont Akku und Leitung. */
export const NAH = 150;
export const sendeAbstand = (q: { nah: boolean; bewegt: boolean; rennen: boolean }): number => (q.rennen ? 160 : q.nah ? (q.bewegt ? 200 : 900) : q.bewegt ? 2500 : 4000);

// --- Kleidung ---
export type Aufzug = { an: Garderobe; rad: string; lack: string; helm: string; teile: Teile };
const PLAETZE_AN: readonly Platz[] = ['oben', 'hose', 'schuh', 'kopf', 'ruck'];
/** Nur Dinge, die es wirklich gibt. Unbekanntes wird zum ersten seiner Art. */
export function aufzugSauber(roh: unknown): Aufzug {
  const q = (roh && typeof roh === 'object' ? roh : {}) as Record<string, unknown>; const an = (q['an'] && typeof q['an'] === 'object' ? q['an'] : {}) as Record<string, unknown>;
  const wort = (w: unknown) => (typeof w === 'string' && /^[a-z0-9-]{1,24}$/i.test(w) ? w : '');
  return { an: Object.fromEntries(PLAETZE_AN.map((p) => [p, KLEIDER.find((k) => k.platz === p && k.id === an[p])?.id ?? KLEIDER.find((k) => k.platz === p)!.id])) as Garderobe, rad: wort(q['rad']), lack: wort(q['lack']), helm: wort(q['helm']), teile: teileSauber(q['teile']) };
}
/** Feste Grüße. Über die Leitung geht nur die Nummer, nie eigener Text. */
export const GRUESSE = ['Hallo!', 'Komm mit!', 'Super!', 'Haha!', 'Warte mal!', 'Tschüss!'] as const;
export const GRUSS_LANG = 3600;
