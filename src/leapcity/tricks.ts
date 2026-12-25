import type { Ereignis, Held } from './bewegung';

/**
 * Freestyle — rein. In der Luft wird der zweite Knopf zu TRICK.
 *
 * **Drei Gesten auf einem Knopf.** Tippen dreht einen der fünf schnellen Tricks, der Stick wählt aus. Wischen dreht einen großen, da
 * wählt die Wischrichtung, und der Stick lenkt weiter. Halten streckt Flo aus, so lange man sich traut.
 *
 * Die Entscheidung steckt in der Kür: Jeder Trick und jedes Kunststück mit der Stadt legt Punkte in einen offenen Topf. Der zählt erst,
 * wenn Flo einen Augenblick lang ruhig am Boden bleibt. Wer weitermacht, vervielfacht ihn, und wer mitten im Trick aufsetzt,
 * verliert ihn ganz. Dasselbe noch einmal bringt nur die Hälfte: Abwechslung lohnt sich, stures Tippen nicht.
 */
export type TrickArt = 'salto' | 'rueck' | 'schraube' | 'cork' | 'griff' | 'voll' | 'strecke' | 'doppel' | 'halten';
export type Trickdaten = { name: string; /** Passt auf den Knopf. */ kurz: string; dauer: number; punkte: number; wie: string };
export const TRICKS: Record<TrickArt, Trickdaten> = {
  griff: { name: 'Griff', kurz: 'Griff', dauer: 0.36, punkte: 60, wie: 'Stick loslassen' },
  schraube: { name: 'Schraube', kurz: 'Schraube', dauer: 0.44, punkte: 80, wie: 'Stick zur Seite' },
  salto: { name: 'Salto vorwärts', kurz: 'Salto', dauer: 0.52, punkte: 100, wie: 'Stick nach vorn' },
  rueck: { name: 'Salto rückwärts', kurz: 'Rück', dauer: 0.58, punkte: 120, wie: 'Stick zurück' },
  cork: { name: 'Korkenzieher', kurz: 'Kork', dauer: 0.8, punkte: 190, wie: 'Stick schräg' },
  voll: { name: 'Doppelschraube', kurz: 'Doppelschraube', dauer: 0.74, punkte: 175, wie: 'zur Seite wischen' },
  strecke: { name: 'Gestreckter Salto', kurz: 'Gestreckt', dauer: 0.88, punkte: 220, wie: 'nach unten wischen' },
  doppel: { name: 'Doppelsalto', kurz: 'Doppelsalto', dauer: 1, punkte: 270, wie: 'nach oben wischen' },
  halten: { name: 'Adler', kurz: 'Adler', dauer: 0.42, punkte: 40, wie: 'halten' },
};
/** Dieselben fünf Richtungen auf dem Rad. */
export const RADTRICKS: Record<TrickArt, Trickdaten> = {
  griff: { name: 'Barspin', kurz: 'Barspin', dauer: 0.42, punkte: 70, wie: 'Stick loslassen' },
  schraube: { name: 'Dreihundertsechzig', kurz: '360', dauer: 0.62, punkte: 110, wie: 'Stick zur Seite' },
  salto: { name: 'Frontflip', kurz: 'Frontflip', dauer: 0.72, punkte: 170, wie: 'Stick nach vorn' },
  rueck: { name: 'Backflip', kurz: 'Backflip', dauer: 0.68, punkte: 140, wie: 'Stick zurück' },
  cork: { name: 'Tailwhip', kurz: 'Tailwhip', dauer: 0.56, punkte: 120, wie: 'Stick schräg' },
  voll: { name: 'Truckdriver', kurz: 'Truckdriver', dauer: 0.74, punkte: 185, wie: 'zur Seite wischen' },
  strecke: { name: 'Flip-Whip', kurz: 'Flip-Whip', dauer: 0.88, punkte: 250, wie: 'nach unten wischen' },
  doppel: { name: 'Doppel-Whip', kurz: 'Doppel-Whip', dauer: 0.82, punkte: 210, wie: 'nach oben wischen' },
  halten: { name: 'Superman', kurz: 'Superman', dauer: 0.42, punkte: 40, wie: 'halten' },
};
/** Die fünf schnellen, die ein Tipp auslöst, und die drei großen, die ein Wisch auslöst. */
export const TRICKARTEN: readonly TrickArt[] = ['griff', 'schraube', 'salto', 'rueck', 'cork'];
export const GROSSE: readonly TrickArt[] = ['voll', 'strecke', 'doppel'];
export const ALLE: readonly TrickArt[] = [...TRICKARTEN, ...GROSSE, 'halten'];
/** Gehalten bringt jede Sekunde so viel dazu, höchstens zwei Sekunden lang. */
export const HALTEN = 170;
/** So kurz nach einem Abstoß gilt ein Trick als „von der Wand“ und bringt mehr. */
const VON_DER_WAND = 0.4;
/** Was die Stadt dazugibt: Überwindungen, Klettern, Landungen, Kunststücke mit dem, was herumsteht. */
export const STADT: Partial<Record<Ereignis, readonly [string, number]>> = { wand: ['Wandlauf', 25], wandsprung: ['Abstoß', 25], stange: ['Fahnenstange', 50], seil: ['Seil', 50], feder: ['Trampolin', 30], perfekt: ['Im Takt', 30], huerde: ['Hürde', 20], kong: ['Katzensprung', 40], flanke: ['Flanke', 30], lazy: ['Seitflanke', 35], dash: ['Hechtsprung', 45], hoch: ['Klimmzug', 25], dach: ['Über die Kante', 15], armsprung: ['Armsprung', 45], sauber: ['Rolle', 40], praezise: ['Präzisionssprung', 50], gleiten: ['Rutscher', 30], punkt: ['Punktlandung', 20], kissen: ['Kissen', 20] };
/** Das hier ist schon für sich Parkour und macht den Topf auf. Alles andere zählt nur, wenn schon etwas darin liegt. */
export const OEFFNET: ReadonlySet<Ereignis> = new Set(['huerde', 'kong', 'flanke', 'lazy', 'dash', 'armsprung', 'sauber', 'praezise', 'stange']);
export const MAL_MAX = 8;
/** So lange bleibt der Topf am Boden offen. */
export const OFFEN = 1.15;
/** Ab hier gilt ein Trick als fertig gedreht. */
export const FERTIG = 0.88;

export type Teil = { id: string; name: string; punkte: number };
export type Trick = { art: TrickArt; t: number; seite: number; /** Nur beim Halten: Sekunden in voller Streckung. */ lang?: number; /** Gleich nach einem Abstoß begonnen. */ wand?: boolean };
export type Kuer = { trick: Trick | null; /** Zu früh getippt: kommt gleich nach dem laufenden. */ dann: { art: TrickArt; seite: number } | null; teile: Teil[]; rest: number; /** Rest des Augenblicks nach einem Abstoß. */ wand: number };
export const KUER_LEER: Kuer = { trick: null, dann: null, teile: [], rest: 0, wand: 0 };
export type KuerEreignis = { was: 'los'; art: TrickArt } | { was: 'fertig'; art: TrickArt; id: string; name: string; punkte: number; lang: number } | { was: 'dazu'; id: string; name: string } | { was: 'sturz'; verloren: number } | { was: 'gezaehlt'; punkte: number; mal: number; teile: number };

/** Stick in Bildschirmrichtung: `vor` nach oben, `quer` nach rechts. */
export function trickAus(vor: number, quer: number): { art: TrickArt; seite: number } {
  const l = Math.hypot(vor, quer);
  const seite = quer < 0 ? -1 : 1;
  if (l < 0.35) return { art: 'griff', seite: 1 };
  const w = Math.abs(Math.atan2(quer, vor)) * (180 / Math.PI);
  return { art: w < 28 ? 'salto' : w < 62 ? 'cork' : w < 125 ? 'schraube' : 'rueck', seite };
}
/** Wisch auf dem Knopf, in Bildpunkten: nach rechts, nach unten. */
export const trickWisch = (dx: number, dy: number): { art: TrickArt; seite: number } => (Math.abs(dy) > Math.abs(dx) ? { art: dy < 0 ? 'doppel' : 'strecke', seite: 1 } : { art: 'voll', seite: dx < 0 ? -1 : 1 });
/** Derselbe Trick von der Wand bringt mehr, gilt aber als derselbe. */
const stamm = (id: string) => id.replace(/^w-/, '');
/** Jedes Verschiedene zählt einmal. Die Stadt allein treibt den Topf aber nicht hoch: Je Trick zählen höchstens zwei Kunststücke mit ihr. */
export function malVon(k: Kuer): number {
  const ids = [...new Set(k.teile.map((q) => stamm(q.id)))];
  const stadt = ids.filter((id) => id in STADT).length;
  const tricks = ids.length - stadt;
  // Ohne einen einzigen Trick, nur im Lauf durch die Stadt, geht es bis mal drei.
  return Math.min(MAL_MAX, tricks ? tricks + Math.min(stadt, tricks * 2) : Math.min(3, stadt));
}
const summe = (k: Kuer) => k.teile.reduce((s, q) => s + q.punkte, 0);
/** Was gerade auf dem Spiel steht. */
export const topf = (k: Kuer) => summe(k) * malVon(k);
/** Jede Wiederholung bringt halb so viel wie die davor. */
export const wert = (k: Kuer, id: string, punkte: number) => Math.round(punkte * 0.5 ** k.teile.filter((q) => stamm(q.id) === stamm(id)).length);
/** Reicht die Zeit bis zum Boden für diesen Trick? */
export const passt = (art: TrickArt, luft: number, liste = TRICKS) => liste[art].dauer * FERTIG < luft;

export function kuerTakt(alt: Kuer, h: Pick<Held, 'modus' | 'rollt'>, e: { druck: { art: TrickArt; seite: number } | null; bewegt: readonly Ereignis[]; /** Der Finger liegt noch auf TRICK. */ haelt?: boolean; /** Ein Wisch macht aus dem eben begonnenen Trick einen großen. */ wird?: { art: TrickArt; seite: number } | null; /** Balance auf einem Rad: Der Topf bleibt offen und wächst. */ rollt?: { id: string; name: string; zeit: number } | null }, dt: number, liste = TRICKS): { k: Kuer; ereignisse: KuerEreignis[] } {
  const k: Kuer = { ...alt, teile: alt.teile };
  const ereignisse: KuerEreignis[] = [];
  const luft = h.modus === 'luft' && !(h.rollt > 0);
  const dazu = (id: string, name: string, punkte: number) => { const p = wert(k, id, punkte); k.teile = [...k.teile, { id, name, punkte: p }]; return p; };
  // Mit dem Rad im Fluss ist alles weg. Wer hineinspringt und schwimmt, hat seinen Sprung gestanden, wenn der Trick fertig war.
  if (e.bewegt.includes('wasser') && h.modus !== 'schwimmt' && (k.trick || k.teile.length)) return { k: KUER_LEER, ereignisse: [{ was: 'sturz', verloren: topf(k) }] };
  k.wand = e.bewegt.includes('wandsprung') ? VON_DER_WAND : Math.max(0, k.wand - dt);
  if (k.trick) {
    const d = liste[k.trick.art];
    let t = k.trick.t + dt / d.dauer;
    if (k.trick.art === 'halten' && luft && e.haelt && t >= 0.5) { t = 0.5; k.trick = { ...k.trick, lang: (k.trick.lang ?? 0) + dt }; }
    if (luft ? t >= 1 : t >= FERTIG) {
      const { art, lang = 0, wand } = k.trick;
      const [id, name] = wand ? [`w-${art}`, `${d.name} von der Wand`] : [art, d.name];
      ereignisse.push({ was: 'fertig', art, id, name, lang, punkte: dazu(id, name, Math.round((d.punkte + HALTEN * Math.min(2, lang)) * (wand ? 1.4 : 1))) }); k.trick = null;
    }
    else if (h.modus === 'boden' || h.modus === 'schwimmt') {
      ereignisse.push({ was: 'sturz', verloren: topf(k) });
      return { k: KUER_LEER, ereignisse };
    // Wer sich zum Abrollen klein macht, dazu Wand, Seil und Stange brechen nur den Trick ab: Das ist der Notausgang.
    } else k.trick = luft ? { ...k.trick, t } : null;
  }
  if (luft && e.wird) { const jung = k.trick && k.trick.t * liste[k.trick.art].dauer < 0.2; if (k.trick && jung) k.trick = { ...k.trick, ...e.wird, t: (k.trick.t * liste[k.trick.art].dauer) / liste[e.wird.art].dauer }; else if (!k.trick || k.trick.t > 0.45) k.dann = e.wird; }
  if (luft && e.druck) { if (!k.trick) { k.trick = { ...e.druck, t: 0, ...(k.wand > 0 ? { wand: true } : {}) }; ereignisse.push({ was: 'los', art: e.druck.art }); } else if (k.trick.t > 0.45) k.dann = e.druck; }
  if (luft && k.dann && !k.trick) { k.trick = { ...k.dann, t: 0 }; ereignisse.push({ was: 'los', art: k.dann.art }); k.dann = null; }
  if (!luft) k.dann = null;
  // Auf einem Rad: jede Sekunde ein paar Punkte, und der Topf schließt nicht.
  if (e.rollt && k.trick === null) { const { id, name, zeit } = e.rollt; const da = k.teile.find((q) => q.id === id); const p = Math.round(Math.min(5, zeit) * 34); if (!da) k.teile = [...k.teile, { id, name, punkte: p }]; else if (p > da.punkte) k.teile = k.teile.map((q) => (q === da ? { ...q, punkte: p } : q)); k.rest = OFFEN; }
  if (k.teile.length || e.bewegt.some((w) => OEFFNET.has(w))) {
    for (const w of new Set(e.bewegt)) { const s = STADT[w]; if (s) { dazu(w, s[0], s[1]); k.rest = OFFEN; ereignisse.push({ was: 'dazu', id: w, name: s[0] }); } }
    if (h.modus !== 'boden' && h.modus !== 'schwimmt') k.rest = OFFEN;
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
