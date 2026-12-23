import { saatAus, schritt } from '../../core/rng';
import { loesen } from './loeser';

/**
 * Farbsortierer: Farbschichten in Röhrchen sortieren.
 *
 * Ein Röhrchen ist ein Stapel von Farben, Index 0 unten, letzter Eintrag
 * oben — dort wird gegossen. Reine Logik, kein React, testbar ohne Klick.
 * Die Anzeige (Farbtöne, Pixel, Animation) weiß hier nichts von; sie
 * bekommt nur Zahlen und Zustände zurück.
 */

export type Farbe = number; // Index in eine Farbpalette — die legt erst die Anzeige fest
export type Roehrchen = readonly Farbe[];
export type Brett = readonly Roehrchen[];

export const KAPAZITAET = 4;
export const LEERE_ROEHRCHEN_START = 2;
export const MIN_FARBEN = 3;
/** So viele kennt die Palette. Bis Version 1 war bei fünf Schluss, weil der alte Suchlauf nicht mehr schaffte. */
export const MAX_FARBEN = 8;
/** Mit nur einem leeren Röhrchen ist schon bei sechs Farben fast kein Brett mehr lösbar (gemessen: 1 von 20). */
const KNOBEL_FARBEN = 5;
/** Ein Tipp kostet so viel wie drei Züge. */
export const TIPP_KOSTEN = 3;

type Verlaufseintrag = {
  roehrchen: Brett;
  zuege: number;
  extraRoehrchenUebrig: number;
};

export type Zustand = {
  roehrchen: Brett;
  ausgewaehlt: number | null;
  verlauf: readonly Verlaufseintrag[];
  level: number;
  farbenAnzahl: number;
  zuege: number;
  extraRoehrchenUebrig: number;
  geloest: boolean;
  /** Züge der besten gefundenen Lösung. */
  par: number;
  tipps: number;
  /**
   * Je Röhrchen: so viele Schichten **von unten** sind noch verdeckt. Was einmal zu sehen
   * war, bleibt bekannt — auch nach „Rückgängig", sonst müsste man es sich aufschreiben.
   */
  verdeckt: readonly number[];
};

/** Knobel-Level: wenige Farben, aber nur **ein** leeres Röhrchen. Jedes fünfte ab Level 10. */
export function istKnobelLevel(level: number): boolean {
  return level >= 10 && level % 5 === 0;
}

/** Level mit verdeckten Schichten: jedes dritte ab Level 6. */
export function istNebelLevel(level: number): boolean {
  return level >= 6 && level % 3 === 0 && !istKnobelLevel(level);
}

/** Bis Level 6 alle zwei Level eine Farbe mehr, danach alle drei. */
export function farbenFuerLevel(level: number): number {
  if (istKnobelLevel(level)) return KNOBEL_FARBEN;
  const l = Math.max(1, level);
  const stufe = l <= 6 ? MIN_FARBEN + Math.floor((l - 1) / 2) : 6 + Math.floor((l - 7) / 3);
  return Math.min(stufe, MAX_FARBEN);
}

export function leereRoehrchenFuerLevel(level: number): number {
  return istKnobelLevel(level) ? 1 : LEERE_ROEHRCHEN_START;
}

/**
 * Wie viele Extra-Röhrchen man sich im Level dazuholen darf — die
 * Notbremse, wenn man sich festgefahren hat. Ab Level 15 gibt es sie nicht
 * mehr, dann muss der Zug von Anfang an sitzen.
 */
export function extraRoehrchenFuerLevel(level: number): number {
  return Math.max(1, level) >= 15 ? 0 : 1;
}

export function kannGiessen(von: Roehrchen, nach: Roehrchen, kapazitaet = KAPAZITAET): boolean {
  if (von.length === 0) return false;
  if (nach.length >= kapazitaet) return false;
  if (nach.length === 0) return true;
  return von[von.length - 1] === nach[nach.length - 1];
}

/** Wie viele Schichten fließen würden: die oberste Farbe in Serie, begrenzt durch Platz im Ziel. */
export function anzahlUebertragbar(
  von: Roehrchen,
  nach: Roehrchen,
  kapazitaet = KAPAZITAET,
): number {
  if (!kannGiessen(von, nach, kapazitaet)) return 0;
  const farbe = von[von.length - 1];
  let anzahl = 0;
  for (let i = von.length - 1; i >= 0 && von[i] === farbe; i--) anzahl++;
  return Math.min(anzahl, kapazitaet - nach.length);
}

export function giessen(brett: Brett, von: number, nach: number, kapazitaet = KAPAZITAET): Brett {
  const anzahl = anzahlUebertragbar(brett[von], brett[nach], kapazitaet);
  if (anzahl === 0) return brett;
  const farbe = brett[von][brett[von].length - 1];
  const neuesVon = brett[von].slice(0, brett[von].length - anzahl);
  const neuesNach = [...brett[nach], ...Array(anzahl).fill(farbe)];
  return brett.map((r, i) => (i === von ? neuesVon : i === nach ? neuesNach : r));
}

/**
 * Ein Röhrchen ist fertig, wenn es randvoll ist und nur eine Farbe enthält.
 * Nur für die Anzeige gedacht — sie setzt darauf den Deckel und lässt kurz
 * Konfetti fliegen, damit man den kleinen Sieg auch sieht.
 */
export function roehrchenFertig(inhalt: readonly number[], kapazitaet = KAPAZITAET): boolean {
  return inhalt.length === kapazitaet && inhalt.every((f) => f === inhalt[0]);
}

export function istGeloest(brett: Brett, kapazitaet = KAPAZITAET): boolean {
  return brett.every(
    (r) => r.length === 0 || (r.length === kapazitaet && r.every((f) => f === r[0])),
  );
}

export function loesbar(start: Brett, kapazitaet = KAPAZITAET): boolean {
  return loesen(start, kapazitaet).zuege !== null;
}

/** Mischt kapazitaet Schichten pro Farbe per Fisher-Yates mit mitgeführter Saat. */
function gemischtesBrett(
  saat: number,
  farbenAnzahl: number,
  kapazitaet: number,
  leereRoehrchen: number,
): { brett: Brett; saat: number } {
  const schichten: Farbe[] = [];
  for (let f = 0; f < farbenAnzahl; f++) {
    for (let i = 0; i < kapazitaet; i++) schichten.push(f);
  }

  let s = saat;
  for (let i = schichten.length - 1; i > 0; i--) {
    const e = schritt(s);
    s = e.saat;
    const j = Math.floor(e.wert * (i + 1));
    [schichten[i], schichten[j]] = [schichten[j] as Farbe, schichten[i] as Farbe];
  }

  const brett: Roehrchen[] = [];
  for (let t = 0; t < farbenAnzahl; t++) {
    brett.push(schichten.slice(t * kapazitaet, (t + 1) * kapazitaet));
  }
  for (let i = 0; i < leereRoehrchen; i++) brett.push([]);

  return { brett, saat: s };
}

const MAX_MISCH_VERSUCHE = 60;

/**
 * Baut Level `level`: aus der Levelnummer reproduzierbar gemischt, jeder
 * Versuch wird per Suchlauf auf Lösbarkeit geprüft — nicht lösbare oder
 * nicht rechtzeitig entschiedene Bretter fliegen raus, der nächste Versuch
 * bekommt eine neue, aber weiterhin aus der Levelnummer abgeleitete Saat.
 */
export function neuesLevel(level: number, kapazitaet = KAPAZITAET): Zustand {
  const farbenAnzahl = farbenFuerLevel(level);
  const leere = leereRoehrchenFuerLevel(level);
  let saat = saatAus('farbsortierer', level);
  let brett: Brett = [];
  let par = 0;

  for (let versuch = 0; versuch < MAX_MISCH_VERSUCHE; versuch++) {
    const gemischt = gemischtesBrett(saat, farbenAnzahl, kapazitaet, leere);
    brett = gemischt.brett;
    saat = gemischt.saat + 1;
    const loesung = loesen(brett, kapazitaet).zuege;
    if (loesung && loesung.length > 0) {
      par = loesung.length;
      break;
    }
  }

  return {
    roehrchen: brett,
    ausgewaehlt: null,
    verlauf: [],
    level,
    farbenAnzahl,
    zuege: 0,
    extraRoehrchenUebrig: extraRoehrchenFuerLevel(level),
    geloest: false,
    par,
    tipps: 0,
    // Im ersten Nebel-Level liegt die obere Hälfte offen, danach nur noch die oberste Schicht.
    verdeckt: brett.map((r) => (istNebelLevel(level) ? Math.max(0, r.length - (level < 9 ? 2 : 1)) : 0)),
  };
}

/** Deckt auf, was jetzt oben liegt. */
function aufdecken(brett: Brett, verdeckt: readonly number[]): readonly number[] {
  return brett.map((r, i) => Math.min(verdeckt[i] ?? 0, Math.max(0, r.length - 1)));
}

function schnappschuss(z: Zustand): Verlaufseintrag {
  return { roehrchen: z.roehrchen, zuege: z.zuege, extraRoehrchenUebrig: z.extraRoehrchenUebrig };
}

/**
 * Verarbeitet einen Antipp auf Röhrchen `index`:
 * - nichts ausgewählt + Röhrchen nicht leer → auswählen
 * - dasselbe Röhrchen nochmal → abwählen
 * - anderes Röhrchen, Gießen erlaubt → gießen
 * - anderes Röhrchen, Gießen nicht erlaubt → stattdessen das neue auswählen
 *   (wenn es nicht leer ist), sonst abwählen
 */
export function roehrchenAntippen(z: Zustand, index: number): Zustand {
  if (z.geloest) return z;
  const brett = z.roehrchen;

  if (z.ausgewaehlt === null) {
    return brett[index]!.length > 0 ? { ...z, ausgewaehlt: index } : z;
  }

  if (z.ausgewaehlt === index) {
    return { ...z, ausgewaehlt: null };
  }

  if (kannGiessen(brett[z.ausgewaehlt]!, brett[index]!)) {
    const neuesBrett = giessen(brett, z.ausgewaehlt, index);
    return {
      ...z,
      roehrchen: neuesBrett,
      ausgewaehlt: null,
      verlauf: [...z.verlauf, schnappschuss(z)],
      zuege: z.zuege + 1,
      geloest: istGeloest(neuesBrett),
      verdeckt: aufdecken(neuesBrett, z.verdeckt),
    };
  }

  return brett[index]!.length > 0 ? { ...z, ausgewaehlt: index } : { ...z, ausgewaehlt: null };
}

/** Ein Schritt im vollen Verlauf zurück — beliebig oft wiederholbar. */
export function zurueck(z: Zustand): Zustand {
  if (z.verlauf.length === 0) return z;
  const letzter = z.verlauf[z.verlauf.length - 1]!;
  return {
    ...z,
    roehrchen: letzter.roehrchen,
    zuege: letzter.zuege,
    extraRoehrchenUebrig: letzter.extraRoehrchenUebrig,
    ausgewaehlt: null,
    verlauf: z.verlauf.slice(0, -1),
    geloest: false,
    verdeckt: aufdecken(letzter.roehrchen, z.verdeckt),
  };
}

/** Ein zusätzliches leeres Röhrchen — einmal pro Level, hilft bei Sackgassen. */
export function extraRoehrchenHinzufuegen(z: Zustand): Zustand {
  if (z.extraRoehrchenUebrig <= 0 || z.geloest) return z;
  return {
    ...z,
    roehrchen: [...z.roehrchen, []],
    verdeckt: [...z.verdeckt, 0],
    ausgewaehlt: null,
    verlauf: [...z.verlauf, schnappschuss(z)],
    extraRoehrchenUebrig: z.extraRoehrchenUebrig - 1,
  };
}

/** Zählt einen Tipp und wählt das Röhrchen aus, aus dem gegossen werden soll. */
export function tippNehmen(z: Zustand, von: number): Zustand {
  if (z.geloest) return z;
  return { ...z, tipps: z.tipps + 1, ausgewaehlt: von };
}

/** Was dieser Stand wert wäre, wenn er jetzt gelöst ist. */
export function punkteFuerStand(z: Zustand): number {
  return punkteFuerLoesung(z.zuege + z.tipps * TIPP_KOSTEN, z.farbenAnzahl);
}

const BASIS_PUNKTE = 1000;
const STRAFE_PRO_ZUG = 12;
const MINDEST_PUNKTE = 100;

/** Weniger Züge und mehr Farben geben mehr Punkte — vergleichbar bei gleicher Levelnummer. */
export function punkteFuerLoesung(zuege: number, farbenAnzahl: number): number {
  const schwierigkeitsBonus = (farbenAnzahl - MIN_FARBEN) * 80;
  return Math.max(MINDEST_PUNKTE, BASIS_PUNKTE + schwierigkeitsBonus - zuege * STRAFE_PRO_ZUG);
}
