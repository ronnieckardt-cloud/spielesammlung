import { schritt } from '../../core/rng';

/**
 * Flow Link — der Rätsel-Erzeuger.
 *
 * **Der Kniff: Erst die Lösung bauen, dann die Aufgabe daraus ableiten.**
 *
 * Ein Rätsel, das man sich ausdenkt und hinterher zu lösen versucht, kann
 * unlösbar sein — beim Farbsortierer braucht es dafür einen eigenen
 * Suchlauf. Hier geht es viel billiger: Wir bauen zuerst einen Weg, der
 * **jedes** Feld genau einmal berührt, zerschneiden ihn in Stücke und
 * setzen an die Enden der Stücke die farbigen Punkte. Damit ist das Rätsel
 * lösbar *und* vollständig füllbar — beides ohne einen einzigen Suchlauf.
 *
 * Dass es daneben noch andere Lösungen geben kann, ist hier ausdrücklich in
 * Ordnung: Für ein Kind zählt „alle verbunden und alles voll", nicht
 * „genau der eine gedachte Weg". (Bei Nonogrammen wäre das anders — deshalb
 * steht Pixel Paint bis heute auf der zurückgestellten Liste.)
 */

export type Zelle = number;

/** Ein Paar gleichfarbiger Punkte. */
export type Paar = { farbe: number; a: Zelle; b: Zelle };

export type Raetsel = {
  breite: number;
  hoehe: number;
  paare: readonly Paar[];
  /** Der gedachte Lösungsweg je Paar — nur für Tests und Hinweise. */
  loesung: readonly (readonly Zelle[])[];
  /** Felder, die nicht mitspielen. */
  steine: readonly Zelle[];
};

export const zuXY = (z: Zelle, breite: number) => ({ x: z % breite, y: Math.floor(z / breite) });
export const zuZelle = (x: number, y: number, breite: number) => y * breite + x;

/** Die bis zu vier Nachbarfelder. */
export function nachbarn(z: Zelle, breite: number, hoehe: number): Zelle[] {
  const { x, y } = zuXY(z, breite);
  const raus: Zelle[] = [];
  if (x > 0) raus.push(z - 1);
  if (x < breite - 1) raus.push(z + 1);
  if (y > 0) raus.push(z - breite);
  if (y < hoehe - 1) raus.push(z + breite);
  return raus;
}

export function sindNachbarn(a: Zelle, b: Zelle, breite: number, hoehe: number): boolean {
  return nachbarn(a, breite, hoehe).includes(b);
}

/**
 * Ein Weg, der jedes Feld genau einmal berührt (Hamiltonweg).
 *
 * Angefangen wird mit dem Schlangenweg — Zeile für Zeile, abwechselnd hin
 * und her. Der ist trivial zu bauen, aber als Rätsel langweilig: Alle
 * Stücke wären waagerechte Striche.
 *
 * Deshalb danach der **Rückbiss** (im Englischen „backbite"): Man nimmt ein
 * Wegende, sucht sich einen beliebigen Nachbarn im Gitter, und dreht das
 * Wegstück dahinter um. Das Ergebnis ist wieder ein Hamiltonweg — nur ein
 * anderer. Oft genug wiederholt, kommt ein gut durchgemischter Weg heraus,
 * ohne dass je geprüft werden müsste, ob er noch gültig ist. Genau das ist
 * der Grund für dieses Verfahren: Es kann gar keinen ungültigen Zustand
 * erzeugen.
 */
export function hamiltonweg(
  breite: number,
  hoehe: number,
  saat: number,
  mischungen: number,
): Zelle[] {
  const weg: Zelle[] = [];
  for (let y = 0; y < hoehe; y++) {
    for (let i = 0; i < breite; i++) {
      const x = y % 2 === 0 ? i : breite - 1 - i;
      weg.push(zuZelle(x, y, breite));
    }
  }

  /** Wo liegt welche Zelle im Weg? Sonst wäre jeder Rückbiss eine Suche. */
  const stelle = new Map<Zelle, number>();
  weg.forEach((z, i) => stelle.set(z, i));

  let s = saat;
  for (let n = 0; n < mischungen; n++) {
    const a = schritt(s);
    s = a.saat;
    // Mal am Anfang, mal am Ende beißen — sonst wandert nur ein Ende.
    const amEnde = a.wert < 0.5;
    const endeZelle = amEnde ? weg[weg.length - 1]! : weg[0]!;

    const moegliche = nachbarn(endeZelle, breite, hoehe);
    const b = schritt(s);
    s = b.saat;
    const ziel = moegliche[Math.floor(b.wert * moegliche.length)]!;
    const i = stelle.get(ziel)!;

    if (amEnde) {
      // Der Nachbar ist schon der direkte Vorgänger — nichts zu drehen.
      if (i === weg.length - 2) continue;
      // Alles nach dem Nachbarn umdrehen.
      const schwanz = weg.splice(i + 1);
      schwanz.reverse();
      weg.push(...schwanz);
      for (let k = i + 1; k < weg.length; k++) stelle.set(weg[k]!, k);
    } else {
      if (i === 1) continue;
      const kopf = weg.splice(0, i);
      kopf.reverse();
      weg.unshift(...kopf);
      for (let k = 0; k < i; k++) stelle.set(weg[k]!, k);
    }
  }

  return weg;
}

/**
 * Zerschneidet den Weg in `anzahl` Stücke von jeweils mindestens zwei
 * Feldern.
 *
 * Weniger als zwei ginge nicht: Beide Punkte eines Paares lägen dann auf
 * demselben Feld.
 */
export function zerschneiden(weg: readonly Zelle[], anzahl: number, saat: number): Zelle[][] {
  const stuecke: Zelle[][] = [];
  let rest = weg.length;
  let start = 0;
  let s = saat;

  for (let i = 0; i < anzahl; i++) {
    const uebrigeStuecke = anzahl - i - 1;
    if (uebrigeStuecke === 0) {
      stuecke.push([...weg.slice(start)]);
      break;
    }
    // So lang darf dieses Stück höchstens sein, damit für die restlichen
    // Stücke noch je zwei Felder übrig bleiben.
    const maximal = rest - uebrigeStuecke * 2;
    const a = schritt(s);
    s = a.saat;
    const laenge = 2 + Math.floor(a.wert * Math.max(1, maximal - 1));
    stuecke.push([...weg.slice(start, start + laenge)]);
    start += laenge;
    rest -= laenge;
  }
  return stuecke;
}

/**
 * Feldgröße und Farbzahl steigen mit dem Level, beides gedeckelt.
 *
 * Nie breiter als sieben: Darüber wird ein Feld auf einem kleinen Handy zu schmal zum
 * Treffen. Nach **unten** ist im Hochformat dagegen Platz, dort wächst es weiter.
 */
export function massFuerLevel(level: number): { breite: number; hoehe: number; farben: number } {
  const breite = Math.min(7, 5 + Math.floor((level - 1) / 3));
  const hoehe = breite + (level >= 9 ? 1 : 0) + (level >= 14 ? 1 : 0);
  const farben = Math.min(9, 3 + Math.ceil((level - 1) / 2));
  return { breite, hoehe, farben };
}

/** Ab Level 6 liegen in jedem zweiten Level Steine im Feld. */
export function steineFuerLevel(level: number): number {
  if (level < 6 || level % 2 === 1) return 0;
  return Math.min(6, 2 + Math.floor((level - 6) / 4));
}

/** Teilt den Weg in ungefähr gleich lange Stücke — keines unter drei Feldern. */
export function gleichmaessigZerschneiden(weg: readonly Zelle[], anzahl: number, saat: number): Zelle[][] {
  const stuecke: Zelle[][] = [];
  let start = 0;
  let s = saat;
  for (let i = 0; i < anzahl; i++) {
    const uebrig = anzahl - i;
    const rest = weg.length - start;
    if (uebrig === 1) {
      stuecke.push([...weg.slice(start)]);
      break;
    }
    const a = schritt(s);
    s = a.saat;
    const schnitt = rest / uebrig;
    const laenge = Math.min(rest - (uebrig - 1) * 3, Math.max(3, Math.round(schnitt * (0.55 + a.wert * 0.95))));
    stuecke.push([...weg.slice(start, start + laenge)]);
    start += laenge;
  }
  return stuecke;
}

/**
 * Wie langweilig ein Rätsel ist — je kleiner, desto besser.
 *
 * Zwei Punkte nebeneinander sind ein geschenktes Paar. Die erste Fassung zerschnitt
 * blind: In 55 von 60 Leveln gab es so etwas, und dafür schlängelte sich ein einziger
 * Weg über das halbe Brett. Und wo ein Weg **sich selbst** berührt, ließe er sich
 * abkürzen; dann gibt es mehrere Lösungen, und Nachdenken hilft weniger.
 */
export function maengel(stuecke: readonly (readonly Zelle[])[], breite: number, hoehe: number): number {
  let summe = 0;
  for (const weg of stuecke) {
    if (sindNachbarn(weg[0]!, weg[weg.length - 1]!, breite, hoehe)) summe += 100;
    const stelle = new Map(weg.map((z, i) => [z, i] as const));
    weg.forEach((z, i) => {
      for (const n of nachbarn(z, breite, hoehe)) if ((stelle.get(n) ?? -1) > i + 1) summe += 3;
    });
  }
  return summe;
}

/** So viele Kandidaten werden verglichen. Zusammen einige Millisekunden. */
const WEGE = 12;
const SCHNITTE = 25;

export function raetselErzeugen(saat: number, level: number): Raetsel {
  const { breite, hoehe, farben } = massFuerLevel(level);
  const steinzahl = steineFuerLevel(level);
  let beste: { wert: number; stuecke: Zelle[][]; steine: Zelle[] } | null = null;

  for (let w = 0; w < WEGE; w++) {
    const wegSaat = (saat + w * 7919) >>> 0;
    // Reichlich mischen: Faustregel ist ein Vielfaches der Feldzahl.
    const ganz = hamiltonweg(breite, hoehe, wegSaat, breite * hoehe * 20);
    // Steine sind einfach die abgeschnittenen Enden des Wegs. So bleibt der Rest von
    // selbst lückenlos lösbar — beliebig hingelegte Steine müsste man erst prüfen.
    const vorn = Math.floor(schritt(wegSaat ^ 0x51ed270b).wert * (steinzahl + 1));
    const weg = ganz.slice(vorn, ganz.length - (steinzahl - vorn));
    const steine = [...ganz.slice(0, vorn), ...ganz.slice(ganz.length - (steinzahl - vorn))];
    for (let k = 0; k < SCHNITTE; k++) {
      const stuecke = gleichmaessigZerschneiden(weg, farben, ((wegSaat ^ 0x9e3779b9) + k * 104729) >>> 0);
      const wert = maengel(stuecke, breite, hoehe);
      if (!beste || wert < beste.wert) beste = { wert, stuecke, steine };
    }
  }

  const { stuecke, steine } = beste!;
  return {
    breite,
    hoehe,
    paare: stuecke.map((stueck, i) => ({ farbe: i, a: stueck[0]!, b: stueck[stueck.length - 1]! })),
    loesung: stuecke,
    steine,
  };
}
