import type { Auto } from './fahren';
import { L, abstandQuer } from './ort';

/**
 * Die Aufträge in Palm Drive — **rein, ohne three.js und ohne Uhr** (Zeit kommt als `dt`).
 *
 * Drei Arten, je fünf Stufen, je bis zu drei Sterne:
 *
 * - **Lieferung:** laden, hinfahren, anhalten. Die Kisten stehen offen auf der Ladefläche, jeder harte
 *   Stoß kostet eine. Schnell *oder* vorsichtig — das ist die Entscheidung.
 * - **Rennen:** Tore der Reihe nach, durch den Verkehr, über Strand und Seitenstraßen.
 * - **Drift:** Punkte fürs Rutschen. Eine Kette wird erst gutgeschrieben, wenn man sie sauber beendet;
 *   ein Stoß löscht sie. Weiterrutschen *oder* sichern.
 *
 * **Die Uhr startet nie beim Annehmen**, sondern beim Laden, am ersten Tor, beim ersten Rutschen. Wer
 * gerade falsch herum steht, soll in Ruhe wenden dürfen. Scheitern kostet nichts.
 */

export type Art = 'lieferung' | 'rennen' | 'drift';
export const ARTEN: readonly Art[] = ['lieferung', 'rennen', 'drift'];
export const ART_NAME: Record<Art, string> = { lieferung: 'Lieferung', rennen: 'Rennen', drift: 'Drift' };
export const STUFEN = 5;
export const KISTEN = 3;
export const ZONE_RADIUS = 5;
export const TOR_RADIUS = 4.6;
/** Ab dieser Wucht fällt eine Kiste; ein Streifen an der Seite kostet nichts. */
export const HART = 0.42;
export const DRIFT_FRIST = 45;
export const KETTE_MAX = 4;

export type Punkt = { x: number; z: number };
export type Ziel = Punkt & { name: string };
export type Auftrag = {
  art: Art;
  stufe: number;
  ziele: Ziel[];
  frist: number;
  /** Nur Drift: Punkte für ein, zwei, drei Sterne. */
  marken: readonly [number, number, number];
};

/**
 * Lieferorte innerhalb eines 240-m-Stücks, alle abseits der Fahrspuren. Die Höfe liegen vorn in der
 * Seitenstraße: Weiter hinten reichte der Platz zum Wenden nicht, und Rangieren mit dem Daumen ist Frust.
 */
export const LIEFERORTE: readonly Ziel[] = [
  { name: 'Hof Süd', x: 17, z: 0 },
  { name: 'Eisbude', x: -29, z: 30 },
  { name: 'Rettungsturm', x: -29, z: 78 },
  { name: 'Hof Nord', x: 17, z: 120 },
  { name: 'Surfschule', x: -30, z: 165 },
  { name: 'Strandbar', x: -28, z: 212 },
];

// ---------------------------------------------------------------------
// Wegführung
// ---------------------------------------------------------------------

type Zone = 'strand' | 'durch' | 'strasse' | 'ost';
/** `durch` ist die Lücke in der Strandmauer an jeder Kreuzung — der einzige Weg hinunter. */
const zone = (p: Punkt): Zone =>
  p.x < -20.5 ? 'strand' : p.x > 10 ? 'ost' : p.x < -10 && abstandQuer(p.z) < 7 ? 'durch' : 'strasse';
/** Mitte der nächsten Kreuzung. */
const kreuzung = (z: number) => Math.round(z / 120) * 120;
const weite = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Der Weg zum Ziel als Knickpunkte, das Ziel zuletzt. Strand und Seitenstraßen erreicht man nur an den
 * Kreuzungen (dazwischen stehen Mauer und Häuser). Hängt **nur** von der jetzigen Stelle ab: Wer sich
 * verfährt, bekommt sofort einen neuen Weg.
 */
export function route(von: Punkt, nach: Punkt): Punkt[] {
  const a = zone(von);
  const b = zone(nach);
  if (a === b && ((a !== 'ost' && a !== 'durch') || Math.abs(von.z - nach.z) < 12)) return [nach];
  // Von den Kreuzungen um Start und Ziel die mit dem kürzesten Umweg.
  const beste = (z: number, ziel: number) => {
    const m = [kreuzung(z), kreuzung(ziel)].flatMap((q) => [q - 120, q, q + 120]);
    // Die nahe Ausfahrt zählt etwas mehr: Sonst sind an ihr angekommen zwei Wege gleich lang, und der
    // Wegweiser springt im letzten Augenblick auf die nächste. Straße ist ohnehin schneller als Sand.
    const um = (q: number) => Math.abs(q - z) * 1.3 + Math.abs(q - ziel);
    return m.reduce((g, q) => (um(q) < um(g) - 0.01 ? q : g));
  };
  const weg: Punkt[] = [];
  const dazu = (x: number, z: number) => {
    // Schon auf der Achse der Kreuzung: Der Zwischenpunkt wäre ein Schlenker.
    if (Math.abs((weg.at(-1) ?? von).z - z) > 4) weg.push({ x, z });
  };
  let hier = von.z;
  // Im Park zuerst zurück auf die Fahrbahn, statt schräg durch die Palmen.
  if (a === 'strasse' && von.x < -9.5 && Math.abs(nach.z - von.z) > 15) {
    weg.push({ x: -4, z: von.z + Math.sign(nach.z - von.z) * 8 });
  }
  if (a === 'strand') {
    const q = b === 'durch' ? kreuzung(nach.z) : beste(von.z, nach.z);
    dazu(-26, q);
    if (b === 'durch') return [...weg, nach];
    weg.push({ x: -3, z: q });
    hier = q;
  } else if (a === 'durch' && b !== 'strand') {
    hier = kreuzung(von.z);
    weg.push({ x: -3, z: hier });
  } else if (a === 'ost') {
    hier = kreuzung(von.z);
    dazu(18, hier);
    weg.push({ x: 4, z: hier });
  }
  if (b === 'strand') {
    const q = a === 'durch' ? kreuzung(von.z) : beste(hier, nach.z);
    dazu(-3.5, q);
    if (Math.abs(nach.z - q) > 4) weg.push({ x: -26, z: q });
  } else if (b === 'durch') dazu(-3.5, kreuzung(nach.z));
  else if (b === 'ost') dazu(3.5, kreuzung(nach.z));
  weg.push(nach);
  return weg;
}

export function wegLaenge(von: Punkt, weg: readonly Punkt[]): number {
  let l = 0;
  let p = von;
  for (const q of weg) {
    l += weite(p, q);
    p = q;
  }
  return l;
}

/** Zeit, die ein ruhiger Fahrer braucht: Strecke (Sand ist langsam) plus ein Zuschlag je Abbiegung. */
function richtzeit(von: Punkt, nach: Punkt, halt: boolean): number {
  let t = halt ? 4 : 0;
  let p = von;
  const weg = route(von, nach);
  for (const q of weg) {
    t += weite(p, q) / (Math.min(p.x, q.x) < -21 ? 12 : 19);
    p = q;
  }
  return t + (weg.length - 1) * 2.2;
}

// ---------------------------------------------------------------------
// Aufträge
// ---------------------------------------------------------------------

/** Wie viel Luft über der Richtzeit bleibt. Stufe 5 verlangt zügiges Fahren, nie Glück. */
const LUFT = {
  lieferung: [1.6, 1.42, 1.26, 1.13, 1.01],
  rennen: [1.75, 1.6, 1.48, 1.4, 1.34],
} as const;

const LIEFERPLAN: readonly (readonly number[])[] = [
  [0, 2], // Abholen, dann abliefern — Ortsnummern
  [3, 4, 0],
  [2, 3, 5],
  [0, 1, 3, 4],
  [5, 3, 2, 0, 4],
];

type Block = 'gerade' | 'strand' | 'haken';
const RENNPLAN: readonly (readonly Block[])[] = [
  ['gerade', 'gerade'],
  ['gerade', 'strand'],
  ['haken', 'gerade', 'strand'],
  ['strand', 'haken', 'gerade', 'strand'],
  ['strand', 'haken', 'strand', 'haken', 'gerade'],
];

const DRIFTMARKEN: readonly (readonly [number, number, number])[] = [
  [150, 350, 700], [300, 600, 1100], [450, 900, 1500], [500, 1000, 1800], [600, 1400, 2500],
];

/** Fahrtrichtung entlang der Straße: −1 = „geradeaus" (−z). */
export const richtungVon = (blick: number): 1 | -1 => (Math.cos(blick) >= 0 ? -1 : 1);

export function auftragErzeugen(art: Art, stufeRoh: number, auto: Pick<Auto, 'x' | 'z' | 'blick'>): Auftrag {
  const stufe = Math.max(1, Math.min(STUFEN, Math.round(stufeRoh) || 1));
  const d = richtungVon(auto.blick);
  const marken = DRIFTMARKEN[stufe - 1]!;
  if (art === 'drift') return { art, stufe, ziele: [], frist: DRIFT_FRIST, marken };

  const ziele: Ziel[] = [];
  if (art === 'lieferung') {
    let hier: Punkt = auto;
    for (const nr of LIEFERPLAN[stufe - 1]!) {
      const o = LIEFERORTE[nr]!;
      // Das nächste Exemplar **voraus**: Die Stadt wiederholt sich, zurück muss man nie.
      let z = o.z + Math.round((hier.z - o.z) / L) * L;
      while ((z - hier.z) * d < 25) z += d * L;
      while ((z - hier.z) * d >= 25 + L) z -= d * L;
      hier = { x: o.x, z };
      ziele.push({ ...o, z });
    }
  } else {
    // Erste Kreuzung mit genug Anlauf zum Wenden und Einsortieren.
    let q = Math.round(auto.z / 120) * 120;
    while ((q - auto.z) * d < 45) q += d * 120;
    const tor = (x: number, z: number) => ziele.push({ x, z, name: 'Tor' });
    for (const b of RENNPLAN[stufe - 1]!) {
      if (b === 'strand') {
        tor(-17, q);
        for (const [m, x] of [[28, -31], [60, -28], [92, -30]] as const) tor(x, q + d * m);
        tor(-17, q + d * 120);
      } else {
        if (b === 'haken') tor(15, q);
        for (const m of b === 'haken' ? [40, 80] : [25, 55, 85]) tor(-d * 3.5, q + d * m);
      }
      q += d * 120;
    }
    // Zwei Strandstücke hintereinander teilen sich das Tor an der Kreuzung.
    for (let i = ziele.length - 1; i > 0; i--) if (weite(ziele[i]!, ziele[i - 1]!) < 1) ziele.splice(i, 1);
  }

  let zeit = 0;
  for (let i = 1; i < ziele.length; i++) zeit += richtzeit(ziele[i - 1]!, ziele[i]!, art === 'lieferung');
  return { art, stufe, ziele, frist: Math.ceil(zeit * LUFT[art][stufe - 1]!) + (art === 'lieferung' ? 4 : 0), marken };
}

// ---------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------

export type Ausgang = 'offen' | 'geschafft' | 'zeit' | 'bruch';
export type Lauf = {
  auftrag: Auftrag;
  naechstes: number;
  rest: number;
  laeuft: boolean;
  kisten: number;
  /** Nach einem Verlust kurz Ruhe: ein Unfall ist ein Unfall, nicht drei. */
  schonung: number;
  punkte: number;
  kette: number;
  ketteZeit: number;
  /** Wie lange schon nicht mehr gerutscht wird (für das Sichern). */
  ruhe: number;
  ausgang: Ausgang;
  sterne: number;
};
export type Ereignis = 'geladen' | 'tor' | 'abgeliefert' | 'kiste' | 'kette' | 'riss' | 'ende' | null;

export function laufAmStart(auftrag: Auftrag): Lauf {
  return {
    auftrag, naechstes: 0, rest: auftrag.frist, laeuft: false, kisten: KISTEN, schonung: 0,
    punkte: 0, kette: 0, ketteZeit: 0, ruhe: 0, ausgang: 'offen', sterne: 0,
  };
}

/** Zeit für den Zeit-Stern: ein Viertel der Frist noch übrig. */
export const ZEITSTERN = 0.25;

export function sterneFuer(l: Lauf): number {
  const { auftrag: a } = l;
  if (a.art === 'drift') return a.marken.filter((m) => l.punkte >= m).length;
  const anteil = l.rest / a.frist;
  if (a.art === 'lieferung') return 1 + (l.kisten === KISTEN ? 1 : 0) + (anteil >= ZEITSTERN ? 1 : 0);
  return 1 + (anteil >= 0.12 ? 1 : 0) + (anteil >= ZEITSTERN ? 1 : 0);
}

export const ketteFaktor = (zeit: number) => Math.min(KETTE_MAX, 1 + Math.floor(zeit / 1.2));
export const rutschtGerade = (a: Pick<Auto, 'rutsch' | 'v'>) => Math.abs(a.rutsch) > 2.3 && Math.hypot(a.v, a.rutsch) > 6;
/** So lange darf zwischen zwei Rutschern Pause sein, bevor die Kette gutgeschrieben wird. */
export const SICHERN_NACH = 0.8;

export function auftragTakt(l: Lauf, a: Auto, dtRoh: number): { lauf: Lauf; ereignis: Ereignis } {
  if (l.ausgang !== 'offen') return { lauf: l, ereignis: null };
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  const { auftrag } = l;
  const n: Lauf = { ...l, schonung: Math.max(0, l.schonung - dt) };
  const ende = (ausgang: Ausgang) => {
    n.ausgang = ausgang;
    n.laeuft = false;
    n.sterne = ausgang === 'geschafft' ? sterneFuer(n) : 0;
    return { lauf: n, ereignis: 'ende' as Ereignis };
  };
  const hart = a.stoss > HART && n.schonung === 0;

  if (auftrag.art === 'drift') {
    let ereignis: Ereignis = null;
    const rutscht = rutschtGerade(a);
    if (rutscht) n.laeuft = true;
    if (n.laeuft) n.rest = Math.max(0, n.rest - dt);
    if (hart && n.kette > 0) {
      n.kette = 0;
      n.ketteZeit = 0;
      n.schonung = 1;
      ereignis = 'riss';
    } else if (rutscht) {
      n.ruhe = 0;
      n.ketteZeit += dt;
      n.kette += (Math.min(9, Math.abs(a.rutsch)) - 2.2) * 9 * ketteFaktor(n.ketteZeit) * dt;
    } else if (n.kette > 0) {
      n.ruhe += dt;
      if (n.ruhe >= SICHERN_NACH) {
        n.punkte += Math.round(n.kette);
        n.kette = 0;
        n.ketteZeit = 0;
        ereignis = 'kette';
      }
    }
    if (n.rest === 0) {
      // Die laufende Kette zählt am Ende mit: Sie in der letzten Sekunde zu verlieren wäre gemein.
      n.punkte += Math.round(n.kette);
      n.kette = 0;
      return ende(n.punkte >= auftrag.marken[0] ? 'geschafft' : 'zeit');
    }
    return { lauf: n, ereignis };
  }

  if (n.laeuft) n.rest = Math.max(0, n.rest - dt);
  let ereignis: Ereignis = null;
  if (auftrag.art === 'lieferung' && n.naechstes > 0 && hart) {
    n.kisten -= 1;
    n.schonung = 1.5;
    if (n.kisten === 0) return ende('bruch');
    ereignis = 'kiste';
  }
  const ziel = auftrag.ziele[n.naechstes]!;
  const lieferung = auftrag.art === 'lieferung';
  const da = weite(a, ziel) <= (lieferung ? ZONE_RADIUS : TOR_RADIUS) && (!lieferung || Math.abs(a.v) < 2.5);
  // Das Ziel zählt vor der Uhr: Im selben Augenblick anzukommen heißt angekommen.
  if (da) {
    n.laeuft = true;
    n.naechstes += 1;
    if (n.naechstes >= auftrag.ziele.length) return ende('geschafft');
    return { lauf: n, ereignis: !lieferung ? 'tor' : l.naechstes === 0 ? 'geladen' : 'abgeliefert' };
  }
  if (n.laeuft && n.rest === 0) return ende('zeit');
  return { lauf: n, ereignis };
}

// ---------------------------------------------------------------------
// Spielstand
// ---------------------------------------------------------------------

/** Beste Sternzahl je Art und Stufe. */
export type Stand = Record<Art, number[]>;

export function standBereinigen(roh: unknown): Stand {
  const q = (roh ?? {}) as Partial<Record<Art, unknown>>;
  const liste = (a: Art) => {
    const r = Array.isArray(q[a]) ? (q[a] as unknown[]) : [];
    return Array.from({ length: STUFEN }, (_, i) => {
      const w = r[i];
      return typeof w === 'number' && Number.isFinite(w) ? Math.max(0, Math.min(3, Math.floor(w))) : 0;
    });
  };
  return { lieferung: liste('lieferung'), rennen: liste('rennen'), drift: liste('drift') };
}

export const offen = (s: Stand, art: Art, stufe: number) => stufe === 1 || (s[art][stufe - 2] ?? 0) > 0;
export const sterneGesamt = (s: Stand) => ARTEN.reduce((n, a) => n + s[a].reduce((m, w) => m + w, 0), 0);

/** Trägt ein Ergebnis ein. Erfahrung gibt es für **neue** Sterne, dazu wenig fürs Wiederholen. */
export function verbuchen(s: Stand, l: Lauf): { stand: Stand; xp: number } {
  if (l.ausgang !== 'geschafft') return { stand: s, xp: 0 };
  const { art, stufe } = l.auftrag;
  const vorher = s[art][stufe - 1] ?? 0;
  const neu = Math.max(0, l.sterne - vorher);
  const liste = s[art].map((w, i) => (i === stufe - 1 ? Math.max(w, l.sterne) : w));
  return { stand: { ...s, [art]: liste }, xp: 10 + neu * 20 };
}

