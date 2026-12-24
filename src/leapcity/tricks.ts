import type { Ereignis, Held } from './bewegung';

/**
 * Freestyle — rein. In der Luft wird aus KICK der Knopf TRICK; der Stick wählt, welcher.
 *
 * Die Entscheidung steckt in der Kür: Jeder Trick und jedes Kunststück mit der Stadt legt Punkte in einen offenen Topf. Der zählt erst,
 * wenn Flo einen Augenblick lang ruhig am Boden bleibt. Wer weitermacht, vervielfacht ihn, und wer mitten im Trick aufsetzt,
 * verliert ihn ganz. Dasselbe noch einmal bringt nur die Hälfte: Abwechslung lohnt sich, stures Tippen nicht.
 */
export type TrickArt = 'salto' | 'rueck' | 'schraube' | 'cork' | 'griff';
export type Trickdaten = { name: string; /** Passt auf den Knopf. */ kurz: string; dauer: number; punkte: number; wie: string };
export const TRICKS: Record<TrickArt, Trickdaten> = {
  griff: { name: 'Griff', kurz: 'Griff', dauer: 0.36, punkte: 60, wie: 'Stick loslassen' },
  schraube: { name: 'Schraube', kurz: 'Schraube', dauer: 0.44, punkte: 80, wie: 'Stick zur Seite' },
  salto: { name: 'Salto vorwärts', kurz: 'Salto', dauer: 0.52, punkte: 100, wie: 'Stick nach vorn' },
  rueck: { name: 'Salto rückwärts', kurz: 'Rück', dauer: 0.58, punkte: 120, wie: 'Stick zurück' },
  cork: { name: 'Korkenzieher', kurz: 'Kork', dauer: 0.8, punkte: 190, wie: 'Stick schräg' },
};
/** Dieselben fünf Richtungen auf dem Rad. */
export const RADTRICKS: Record<TrickArt, Trickdaten> = {
  griff: { name: 'Barspin', kurz: 'Barspin', dauer: 0.42, punkte: 70, wie: 'Stick loslassen' },
  schraube: { name: 'Dreihundertsechzig', kurz: '360', dauer: 0.62, punkte: 110, wie: 'Stick zur Seite' },
  salto: { name: 'Frontflip', kurz: 'Frontflip', dauer: 0.72, punkte: 170, wie: 'Stick nach vorn' },
  rueck: { name: 'Backflip', kurz: 'Backflip', dauer: 0.68, punkte: 140, wie: 'Stick zurück' },
  cork: { name: 'Tailwhip', kurz: 'Tailwhip', dauer: 0.56, punkte: 120, wie: 'Stick schräg' },
};
export const TRICKARTEN = Object.keys(TRICKS) as TrickArt[];
/** Was die Stadt dazugibt. Zählt nur, wenn schon ein Trick im Topf liegt. */
const STADT: Partial<Record<Ereignis, readonly [string, number]>> = { wand: ['Wandlauf', 25], wandsprung: ['Abstoß', 25], stange: ['Fahnenstange', 50], seil: ['Seil', 50], feder: ['Trampolin', 30], perfekt: ['Im Takt', 30], satz: ['Hocke', 15], gleiten: ['Rutscher', 30], stampfer: ['Stampfer', 25], punkt: ['Punktlandung', 20], kissen: ['Kissen', 20] };
export const MAL_MAX = 8;
/** So lange bleibt der Topf am Boden offen. */
export const OFFEN = 1.15;
/** Ab hier gilt ein Trick als fertig gedreht. */
export const FERTIG = 0.88;

export type Teil = { id: string; name: string; punkte: number };
export type Kuer = { trick: { art: TrickArt; t: number; seite: number } | null; /** Zu früh getippt: kommt gleich nach dem laufenden. */ dann: { art: TrickArt; seite: number } | null; teile: Teil[]; rest: number };
export const KUER_LEER: Kuer = { trick: null, dann: null, teile: [], rest: 0 };
export type KuerEreignis = { was: 'los'; art: TrickArt } | { was: 'fertig'; art: TrickArt; punkte: number } | { was: 'dazu'; name: string } | { was: 'sturz'; verloren: number } | { was: 'gezaehlt'; punkte: number; mal: number; teile: number };

/** Stick in Bildschirmrichtung: `vor` nach oben, `quer` nach rechts. */
export function trickAus(vor: number, quer: number): { art: TrickArt; seite: number } {
  const l = Math.hypot(vor, quer);
  const seite = quer < 0 ? -1 : 1;
  if (l < 0.35) return { art: 'griff', seite: 1 };
  const w = Math.abs(Math.atan2(quer, vor)) * (180 / Math.PI);
  return { art: w < 28 ? 'salto' : w < 62 ? 'cork' : w < 125 ? 'schraube' : 'rueck', seite };
}
export const malVon = (k: Kuer) => Math.min(MAL_MAX, new Set(k.teile.map((q) => q.id)).size);
const summe = (k: Kuer) => k.teile.reduce((s, q) => s + q.punkte, 0);
/** Was gerade auf dem Spiel steht. */
export const topf = (k: Kuer) => summe(k) * malVon(k);
/** Jede Wiederholung bringt halb so viel wie die davor. */
export const wert = (k: Kuer, id: string, punkte: number) => Math.round(punkte * 0.5 ** k.teile.filter((q) => q.id === id).length);
/** Reicht die Zeit bis zum Boden für diesen Trick? */
export const passt = (art: TrickArt, luft: number, liste = TRICKS) => liste[art].dauer * FERTIG < luft;

export function kuerTakt(alt: Kuer, h: Pick<Held, 'modus' | 'stampft'>, e: { druck: { art: TrickArt; seite: number } | null; bewegt: readonly Ereignis[]; /** Auf dem Hinterrad bleibt der Topf offen und wächst. */ rollt?: number }, dt: number, liste = TRICKS): { k: Kuer; ereignisse: KuerEreignis[] } {
  const k: Kuer = { ...alt, teile: alt.teile };
  const ereignisse: KuerEreignis[] = [];
  const luft = h.modus === 'luft' && !h.stampft;
  const dazu = (id: string, name: string, punkte: number) => { const p = wert(k, id, punkte); k.teile = [...k.teile, { id, name, punkte: p }]; return p; };
  if (e.bewegt.includes('wasser') && (k.trick || k.teile.length)) return { k: KUER_LEER, ereignisse: [{ was: 'sturz', verloren: topf(k) }] };
  if (k.trick) {
    const d = liste[k.trick.art];
    const t = k.trick.t + dt / d.dauer;
    if (luft ? t >= 1 : t >= FERTIG) { ereignisse.push({ was: 'fertig', art: k.trick.art, punkte: dazu(k.trick.art, d.name, d.punkte) }); k.trick = null; }
    else if (h.modus === 'boden') {
      ereignisse.push({ was: 'sturz', verloren: topf(k) });
      return { k: KUER_LEER, ereignisse };
    // Stampfer, Wand, Seil und Stange brechen nur den Trick ab: Das ist der Notausgang.
    } else k.trick = luft ? { ...k.trick, t } : null;
  }
  if (luft && e.druck) { if (!k.trick) { k.trick = { ...e.druck, t: 0 }; ereignisse.push({ was: 'los', art: e.druck.art }); } else if (k.trick.t > 0.45) k.dann = e.druck; }
  if (luft && k.dann && !k.trick) { k.trick = { ...k.dann, t: 0 }; ereignisse.push({ was: 'los', art: k.dann.art }); k.dann = null; }
  if (!luft) k.dann = null;
  // Wheelie: jede halbe Sekunde auf dem Hinterrad ein paar Punkte, und der Topf schließt nicht.
  if (e.rollt && k.trick === null) { const alt2 = k.teile.find((q) => q.id === 'wheelie'); const p = Math.round(Math.min(5, e.rollt) * 34); if (!alt2) { k.teile = [...k.teile, { id: 'wheelie', name: 'Wheelie', punkte: p }]; } else if (p > alt2.punkte) k.teile = k.teile.map((q) => (q === alt2 ? { ...q, punkte: p } : q)); k.rest = OFFEN; }
  if (k.teile.length) {
    for (const w of new Set(e.bewegt)) { const s = STADT[w]; if (s) { dazu(w, s[0], s[1]); k.rest = OFFEN; ereignisse.push({ was: 'dazu', name: s[0] }); } }
    if (h.modus !== 'boden') k.rest = OFFEN;
    else {
      k.rest -= dt;
      if (k.rest <= 0) { ereignisse.push({ was: 'gezaehlt', punkte: topf(k), mal: malVon(k), teile: k.teile.length }); return { k: KUER_LEER, ereignisse }; }
    }
  }
  return { k, ereignisse };
}
/** Taler und Erfahrung für eine gestandene Kür. Gedeckelt, damit niemand auf der Stelle hüpft, statt die Stadt zu sehen. */
export const kuerLohn = (punkte: number) => ({ taler: Math.min(3, Math.floor(punkte / 2000)), xp: Math.min(10, Math.floor(punkte / 500)) });
/** Drei Sterne ab der höchsten Marke. */
export const kuerSterne = (punkte: number, marken: readonly [number, number, number]) => marken.filter((m) => punkte >= m).length;
