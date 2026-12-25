import { rng } from '../core/rng';
/**
 * Der Bratwurststand — rein. Vom Rost ins Brötchen, Senf drauf, über den Tresen. Gegessen wird, was goldbraun ist; wer zu lange wartet, geht.
 */
export type Schicht = { id: string; name: string; bude: string; schwer: 1 | 2 | 3; dauer: number; /** Sekunden zwischen zwei Kunden, am Anfang und am Ende. */ takt: readonly [number, number]; geduld: number; wuensche: readonly Senf[]; doppelt: number; marken: readonly [number, number, number]; saat: number };
/** 0 ohne, 1 ein Strich, 2 extra viel. */
export type Senf = 0 | 1 | 2;
export const SCHICHTEN: readonly Schicht[] = [
  { id: 'j-wurst1', name: 'Rosis Stand am Markt', bude: 'b-wurst', schwer: 1, dauer: 75, takt: [7.5, 5.5], geduld: 30, wuensche: [1, 1, 0], doppelt: 0, marken: [180, 380, 560], saat: 21 },
  { id: 'j-wurst2', name: 'Mittag am Theaterplatz', bude: 'b-wurst2', schwer: 2, dauer: 85, takt: [6, 4], geduld: 25, wuensche: [1, 1, 0, 2], doppelt: 0.15, marken: [220, 480, 700], saat: 34 },
  { id: 'j-wurst3', name: 'Zwiebelmarkt', bude: 'b-wurst4', schwer: 3, dauer: 95, takt: [5, 3], geduld: 21, wuensche: [1, 0, 2], doppelt: 0.3, marken: [280, 580, 850], saat: 55 },
];
export const ROST = 6;
export const BRETT = 3;
export const FELDER = 10;
/** Garstufen: ab hier goldbraun, ab hier zu dunkel. Eine Wurst braucht rund acht Sekunden. */
export const GAR = { gold: 1, dunkel: 1.75, kohle: 2.25 } as const;
const GARTEMPO = 1 / 7;
export type Kunde = { nr: number; typ: string; wartet: number; geduld: number; senf: Senf; will: number; hat: number; /** Eben bedient oder weggegangen: Er tritt ab. */ geht: number | null; froh: boolean; kommt: number };
export type Belegt = { senf: number[]; braun: number };
export type Stand = { uhr: number; rost: (number | null)[]; brett: (Belegt | null)[]; kunden: (Kunde | null)[]; punkte: number; serie: number; bedient: number; verloren: number; naechster: number; nr: number; vorbei: boolean };
export type WurstEreignis = { was: 'zischt' | 'gold' | 'raus' | 'kohle' | 'belegt' | 'verkauft' | 'fertig' | 'falsch' | 'weg' | 'neu' | 'voll' | 'roh' | 'schluss'; platz?: number; punkte?: number; text?: string };
export type WurstAktion = { art: 'rost'; platz: number } | { art: 'senf'; platz: number; von: number; bis: number } | { art: 'geben'; an: number; /** Ohne Angabe das Brötchen, das am besten passt. */ platz?: number } | { art: 'weg'; platz: number };

const LEUTE = ['frau', 'mann', 'student', 'maedchen', 'tourist', 'junge', 'kleid', 'opa', 'oma'] as const;
export const standAnfang = (): Stand => ({ uhr: 0, rost: Array.from({ length: ROST }, () => null), brett: Array.from({ length: BRETT }, () => null), kunden: [null, null, null], punkte: 0, serie: 0, bedient: 0, verloren: 0, naechster: 1, nr: 0, vorbei: false });
export function kundeVon(s: Schicht, nr: number): Kunde {
  const z = rng(`${s.id}-${s.saat}-${nr}`);
  return { nr, typ: LEUTE[(nr * 4 + s.saat) % LEUTE.length]!, wartet: 0, geduld: s.geduld * (0.9 + z.zahl() * 0.25), senf: nr === 0 ? 1 : z.waehlen(s.wuensche), will: z.zahl() < s.doppelt ? 2 : 1, hat: 0, geht: null, froh: false, kommt: 0.8 };
}
/** Wie gut der Senf zum Wunsch passt, 0 bis 1. */
export function senfGuete(senf: readonly number[], wunsch: Senf): number {
  const passt = (q: number) => (wunsch === 0 ? q < 0.15 : wunsch === 1 ? q >= 0.45 && q < 1.5 : q >= 1.4);
  return senf.filter(passt).length / senf.length;
}
export const GUT_GENUG = 0.6;

export function standTakt(alt: Stand, s: Schicht, dt: number): { s: Stand; was: WurstEreignis[] } {
  if (alt.vorbei) return { s: alt, was: [] };
  const n: Stand = { ...alt, uhr: alt.uhr + dt, rost: [...alt.rost], kunden: [...alt.kunden] };
  const was: WurstEreignis[] = [];
  n.rost = n.rost.map((q, i) => { if (q === null) return null; const w = q + dt * GARTEMPO; if (q < GAR.gold && w >= GAR.gold) was.push({ was: 'gold', platz: i }); if (q < GAR.kohle && w >= GAR.kohle) was.push({ was: 'kohle', platz: i }); return Math.min(3, w); });
  n.kunden = n.kunden.map((k, i) => {
    if (!k) return null;
    if (k.geht !== null) return k.geht + dt > 1.1 ? null : { ...k, geht: k.geht + dt };
    if (k.kommt > 0) return { ...k, kommt: Math.max(0, k.kommt - dt) };
    const q = { ...k, wartet: k.wartet + dt };
    if (q.wartet >= q.geduld) { q.geht = 0; n.serie = 0; n.verloren += 1; was.push({ was: 'weg', platz: i }); }
    return q;
  });
  const offen = n.uhr < s.dauer;
  n.naechster -= dt;
  const frei = n.kunden.flatMap((k, i) => (k ? [] : [i]));
  // Steht niemand da, kommt der Nächste gleich.
  if (offen && frei.length && (n.naechster <= 0 || (frei.length === 3 && n.naechster > 1.2 && n.nr > 0 && (n.naechster = 1.2) < 0))) { const i = [1, 0, 2].find((q) => frei.includes(q))!; n.kunden[i] = kundeVon(s, n.nr); n.nr += 1; n.naechster = s.takt[0] + (s.takt[1] - s.takt[0]) * Math.min(1, n.uhr / s.dauer); was.push({ was: 'neu', platz: i }); }
  if (!offen && n.kunden.every((k) => !k)) { n.vorbei = true; was.push({ was: 'schluss' }); }
  return { s: n, was };
}

export function standTun(alt: Stand, a: WurstAktion): { s: Stand; was: WurstEreignis[] } {
  const n: Stand = { ...alt, rost: [...alt.rost], brett: [...alt.brett], kunden: [...alt.kunden] };
  const nur = (was: WurstEreignis['was'], platz: number): { s: Stand; was: WurstEreignis[] } => ({ s: n, was: [{ was, platz }] });
  if (alt.vorbei) return { s: alt, was: [] };
  if (a.art === 'rost') {
    const q = n.rost[a.platz];
    if (q === undefined) return { s: alt, was: [] };
    if (q === null) { n.rost[a.platz] = 0; return nur('zischt', a.platz); }
    if (q >= GAR.kohle) { n.rost[a.platz] = null; return nur('raus', a.platz); }
    if (q < GAR.gold) return { s: alt, was: [{ was: 'roh', platz: a.platz }] };
    const frei = n.brett.indexOf(null);
    if (frei < 0) return { s: alt, was: [{ was: 'voll', platz: a.platz }] };
    n.rost[a.platz] = null; n.brett[frei] = { senf: Array.from({ length: FELDER }, () => 0), braun: q };
    return nur('belegt', frei);
  }
  if (a.art === 'weg') { n.brett[a.platz] = null; return nur('raus', a.platz); }
  if (a.art === 'senf') {
    const b = n.brett[a.platz]; if (!b) return { s: alt, was: [] };
    const [u, o] = [Math.min(a.von, a.bis) * FELDER, Math.max(a.von, a.bis) * FELDER];
    // Jedes Stück bekommt so viel, wie die Flasche darüberfährt: einmal ganz drüber ist genau ein Strich.
    n.brett[a.platz] = { ...b, senf: b.senf.map((q, i) => Math.min(2.4, q + Math.max(0, Math.min(o, i + 1) - Math.max(u, i)))) };
    return { s: n, was: [] };
  }
  const k = n.kunden[a.an];
  if (!k || k.geht !== null || k.kommt > 0.4) return { s: alt, was: [] };
  const da = n.brett.flatMap((q, i) => (q ? [{ i, g: senfGuete(q.senf, k.senf), b: q }] : []));
  const w = a.platz !== undefined ? da.find((q) => q.i === a.platz) : da.sort((x, y) => y.g - x.g)[0];
  if (!w) return { s: alt, was: [] };
  if (w.g < GUT_GENUG) {
    n.serie = 0; n.kunden[a.an] = { ...k, wartet: Math.min(k.geduld - 1.5, k.wartet + k.geduld * 0.12) };
    return { s: n, was: [{ was: 'falsch', platz: a.an, text: k.senf === 0 ? 'Ohne Senf, bitte!' : k.senf === 2 ? 'Mehr Senf!' : w.b.senf.some((q) => q >= 1.5) ? 'So viel Senf?' : 'Da fehlt der Senf!' }] };
  }
  n.brett[w.i] = null;
  const hat = k.hat + 1;
  const fertig = hat >= k.will;
  const roh = 10 + Math.round(5 * w.g) - (w.b.braun > GAR.dunkel ? 5 : 0) + (fertig ? Math.round(8 * (1 - k.wartet / k.geduld)) : 0);
  const punkte = Math.round(roh * (1 + Math.min(5, n.serie) * 0.12));
  n.punkte += punkte;
  if (fertig) { n.serie += 1; n.bedient += 1; }
  n.kunden[a.an] = { ...k, hat, geht: fertig ? 0 : null, froh: fertig, wartet: fertig ? k.wartet : Math.max(0, k.wartet - 6) };
  return { s: n, was: [{ was: fertig ? 'fertig' : 'verkauft', platz: a.an, punkte }] };
}
