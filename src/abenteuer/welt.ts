/**
 * Florianville — die Weltdaten.
 *
 * **Reine Daten und reine Funktionen, kein three.js.** Dieselbe Trennung wie
 * bei Dash City, und aus demselben Grund: Was hier steht, lässt sich ohne
 * Browser prüfen. Ob eine Figur durch eine Hauswand laufen kann, ist eine
 * Frage der Geometrie, nicht der Darstellung — und sie muss beantwortet
 * sein, bevor irgendjemand ein Haus zeichnet.
 *
 * ## Koordinaten
 *
 * `x` nach Osten, `z` nach Süden, `y` nach oben. Alles in Metern. Die Figur
 * ist etwa 1,7 hoch — dieselbe Größe wie in Dash City, damit sich beide
 * Spiele gleich anfühlen und Sprunghöhen vergleichbar bleiben.
 *
 * ## Warum die Stadt aus Kästen besteht
 *
 * Jedes Hindernis ist ein achsenparalleler Quader. Das ist keine
 * Bequemlichkeit, sondern die Bedingung dafür, dass die Kollision billig
 * *und* verlässlich ist: Kreis gegen Quader ist eine Handvoll Vergleiche,
 * läuft auf einem alten iPad tausendfach je Bild und hat keine Sonderfälle,
 * in denen die Figur steckenbleibt. Schräge Wände sähen zwar hübscher aus,
 * kosten aber genau die Verlässlichkeit, die ein Spiel braucht, in dem man
 * ständig gegen Dinge läuft.
 */

export type Kasten = {
  /** Mittelpunkt. */
  x: number;
  z: number;
  breite: number;
  tiefe: number;
  hoehe: number;
  /** Man kann darauf stehen, auch wenn es höher ist als ein Sprung. */
  begehbar?: boolean;
};

export type Seite = 's' | 'n' | 'o' | 'w';

export type Haus = Kasten & {
  farbe: string;
  dachfarbe: string;
  /** Stockwerke — bestimmt die Fensterreihen. */
  geschosse: number;
  /** Wo die Haustür ist. */
  tuer: Seite;
  wand: 'putz' | 'ziegel' | 'holz';
  dach: 'sattel' | 'giebel' | 'walm';
  laden?: Ladenart;
};
export type Ladenart = 'brot' | 'blume' | 'eis' | 'werkstatt' | 'buch' | 'fisch';

/** Was eine Sperre im Bild ist. Ohne Einfluss auf die Kollision. */
export type Sperrenart =
  | 'zaun' | 'hecke' | 'tonnen' | 'kiste' | 'stand' | 'brunnen' | 'bank' | 'rad' | 'karussell'
  | 'bude' | 'teich' | 'wasser' | 'turm' | 'rathaus' | 'bahnhof' | 'baumhaus' | 'rutsche' | 'tor' | 'gelaender' | 'mauer' | 'findling' | 'trampolin' | 'hydrant' | 'tisch';
export type Sperre = Kasten & { art: Sperrenart; farbe?: string };

export type Baumart = 'rund' | 'breit' | 'hoch' | 'tanne';
export type Baum = { x: number; z: number; groesse: number; art?: Baumart };
export type Laterne = { x: number; z: number };
/** Ein Rechteck am Boden: Mitte und Kantenlängen. */
export type Flaeche = { x: number; z: number; breite: number; tiefe: number; art: 'platten' | 'pflaster' | 'sand' | 'steg' | 'rasen' };

export type Sammelstueck = { id: string; x: number; y: number; z: number };

export type NpcPlatz = {
  id: string;
  x: number;
  z: number;
  /** Blickrichtung im Bogenmaß, 0 = nach Osten. */
  blick: number;
};

export type Zone = {
  id: string;
  name: string;
  /** Halbe Kantenlänge des begehbaren Bereichs. */
  grenze: number;
  spawn: { x: number; z: number; blick: number };
  haeuser: readonly Haus[];
  /** Zäune, Mauern, Hecken — alles, was blockiert, aber kein Haus ist. */
  sperren: readonly Sperre[];
  baeume: readonly Baum[];
  laternen: readonly Laterne[];
  sammelstuecke: readonly Sammelstueck[];
  /** Missionsgegenstände. Liegen nur da, solange die Mission sie braucht. */
  werkzeuge: readonly Sammelstueck[];
  npcs: readonly NpcPlatz[];
  /** Wo das Auto beim Start geparkt steht. */
  auto: { x: number; z: number; blick: number };
  /** Plätze und Wege — nur zum Zeichnen. Straßen stehen fest in `STRASSEN`. */
  flaechen: readonly Flaeche[];
};

/** Wie hoch die Figur ist. Gleich wie in Dash City, damit sich beides gleich anfühlt. */
export const FIGUR_HOEHE = 1.7;
/** Wie dick die Figur ist — der Radius für die Kollision. */
export const FIGUR_RADIUS = 0.42;

export { WOHNVIERTEL } from './stadt';

// ---------------------------------------------------------------------
// Abgeleitetes
// ---------------------------------------------------------------------

/**
 * Alle Kästen, gegen die die Figur stößt.
 *
 * Bäume kommen als schmale Kästen dazu: Ein Baum, durch den man
 * hindurchläuft, zerstört die Glaubwürdigkeit einer Welt schneller als eine
 * fehlende Textur. Laternen dagegen **nicht** — an einem Pfosten hängen zu
 * bleiben ist reiner Ärger ohne jeden Gewinn.
 */
export function hindernisse(zone: Zone): Kasten[] {
  return [
    ...zone.haeuser,
    ...zone.sperren,
    ...zone.baeume.map((b) => ({
      x: b.x,
      z: b.z,
      breite: 0.55 * b.groesse,
      tiefe: 0.55 * b.groesse,
      hoehe: 4 * b.groesse,
    })),
  ];
}

/** Halbe Fahrbahnbreite, Mitte der Ringstraße, Breite des Gehwegs. */
export const FAHRBAHN = 4.5;
export const RING = 42;
export const GEHWEG = 1.6;

/** Die Fahrbahnen ohne Überlappung: zwei Achsen und ein Ring. */
export const STRASSEN: readonly { x: number; z: number; breite: number; tiefe: number }[] = (() => {
  const f = FAHRBAHN * 2;
  const innen = RING - FAHRBAHN;
  const lang = (innen - FAHRBAHN);
  const mitte = FAHRBAHN + lang / 2;
  return [
    { x: 0, z: 0, breite: innen * 2, tiefe: f },
    { x: 0, z: -mitte, breite: f, tiefe: lang },
    { x: 0, z: mitte, breite: f, tiefe: lang },
    { x: 0, z: -RING, breite: (RING + FAHRBAHN) * 2, tiefe: f },
    { x: 0, z: RING, breite: (RING + FAHRBAHN) * 2, tiefe: f },
    { x: -RING, z: 0, breite: f, tiefe: innen * 2 },
    { x: RING, z: 0, breite: f, tiefe: innen * 2 },
  ];
})();

/** Wie das Viertel heißt, in dem man gerade steht. */
export function viertel(x: number, z: number): string {
  if (x > 77) return Math.hypot(x - 90, z + 8) < 12 ? 'Möweninsel' : 'Auf dem Meer';
  if (x > 62) return 'Auf dem Meer';
  if (x > 48) return 'Hafen';
  if (z < -47) return 'Rathausplatz';
  if (z > 47) return 'Bolzplatz';
  if (x < -48) return 'Bahnhof';
  if (x > 17 && z < -17) return 'Markt';
  if (x < -17 && z > 6) return 'Stadtpark';
  if (x > 17 && z > 6) return 'Rummelplatz';
  if (x < -17 && z < -6) return 'Gartenviertel';
  return 'Ahornweg';
}

/**
 * Wie hoch der Boden an einer Stelle ist.
 *
 * Flach, außer auf den Mülltonnen und flachen Vordächern — die sind die
 * einzigen Stellen, auf die man springen kann, und genau dort liegen die
 * schwer erreichbaren Sammelstücke. Mehr Höhenunterschied braucht ein
 * Wohnviertel nicht; die Berge kommen später in einer eigenen Zone.
 */
export function bodenhoehe(zone: Zone, x: number, z: number, fuss = Infinity): number {
  let hoehe = 0;
  for (const k of zone.sperren) {
    // Nur niedrige Dinge und ausdrücklich begehbare. Was höher liegt als die Füße, ist eine Wand, kein Boden.
    if (k.hoehe > 1.6 && (!k.begehbar || k.hoehe > fuss + 0.1)) continue;
    if (
      Math.abs(x - k.x) <= k.breite / 2 &&
      Math.abs(z - k.z) <= k.tiefe / 2 &&
      k.hoehe > hoehe
    ) {
      hoehe = k.hoehe;
    }
  }
  return hoehe;
}
