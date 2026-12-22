import { abstandEben, kollisionLoesen, type Spieler } from './logik';
import { FIGUR_RADIUS, hindernisse, type Kasten, type Zone } from './welt';

/**
 * Das Auto — der Kern eines Spiels, das sich wie eine offene Stadt anfühlen soll.
 *
 * **Rein, ohne Uhr, ohne three.js.** Wie alles Rechnende in Florianville.
 *
 * ## Warum der Stick eine Himmelsrichtung ist und kein Lenkrad
 *
 * Zwei Daumen (Lenken links, Gas rechts) sind auf dem iPhone genau die
 * Falle, an der Flow MTB schon einmal gescheitert ist: Der zweite Finger geht
 * verloren. Hier reicht **ein** Daumen — der Stick zeigt, wohin man *will*,
 * das Auto dreht sich dorthin und gibt von selbst Gas, solange es ungefähr
 * in die richtige Richtung schaut. Zeigt der Stick nach hinten, bremst es
 * erst und wendet dann im Stand. Das ist weniger Simulation als bei einem
 * echten Lenkrad und genau deshalb auf einem Handy spielbar.
 *
 * ## Kein Totalschaden
 *
 * Eine Wand bremst, sie zerstört nichts. Dieselbe Regel wie beim Wachhund:
 * Das Spiel ist für ein Kind, und ein Unfall soll ein Ruck sein, kein Neustart.
 */

export const AUTO_RADIUS = 1.2;
export const AUTO_MAX_TEMPO = 11.5;
export const AUTO_BESCHLEUNIGUNG = 9;
export const AUTO_BREMSE = 17;
/** Wie schnell es ohne Gas ausrollt. */
export const AUTO_ROLLEN = 6;
/** Höchste Drehgeschwindigkeit (Bogenmaß je Sekunde) bei gutem Tempo. */
export const AUTO_DREHEN = 3.1;
/** Wie nah man am Auto sein muss, um einzusteigen. */
export const EINSTEIG_ABSTAND = 3.4;
/** Aussteigen geht erst, wenn es fast steht. */
export const AUSSTEIG_TEMPO = 3.5;

export type Auto = {
  x: number;
  z: number;
  /** Blickrichtung im Bogenmaß, 0 = nach Osten (+x), wie beim Spieler. */
  blick: number;
  /** Vorwärtstempo in Metern je Sekunde, nie negativ. */
  tempo: number;
  /** Lenkausschlag −1…1 — nur für die Vorderräder. */
  lenk: number;
  /** Wie hart der letzte Anstoß war (klingt ab) — für Ruck und Ton. */
  stoss: number;
};

export type AutoEingabe = { x: number; z: number };

export function autoAmStart(zone: Zone): Auto {
  return { x: zone.auto.x, z: zone.auto.z, blick: zone.auto.blick, tempo: 0, lenk: 0, stoss: 0 };
}

function winkelDifferenz(ziel: number, von: number): number {
  let d = ziel - von;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function autoTakt(
  auto: Auto,
  eingabe: AutoEingabe,
  zone: Zone,
  dtRoh: number,
  kaesten: readonly Kasten[],
): Auto {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  const laenge = Math.hypot(eingabe.x, eingabe.z);
  const will = laenge > 0.12;

  let blick = auto.blick;
  let lenk = 0;
  let zielTempo = 0;

  if (will) {
    const diff = winkelDifferenz(Math.atan2(eingabe.z, eingabe.x), blick);
    /*
     * Auch im Stand dreht es sich zügig: Mit einem Drittel der Drehrate (die
     * erste Fassung) dauerte eine Wende über drei Sekunden — vor einer Wand
     * fühlt sich das an wie eine kaputte Steuerung.
     */
    const rate = AUTO_DREHEN * (0.7 + 0.3 * Math.min(1, auto.tempo / 4));
    const schritt = Math.max(-rate * dt, Math.min(rate * dt, diff));
    blick += schritt;
    lenk = Math.max(-1, Math.min(1, diff * 1.6));
    // Gas gibt es nur, soweit der Wagen schon in die Richtung schaut.
    zielTempo = AUTO_MAX_TEMPO * Math.min(1, laenge) * Math.max(0, Math.cos(diff));
  }

  let tempo = auto.tempo;
  if (zielTempo > tempo) tempo = Math.min(zielTempo, tempo + AUTO_BESCHLEUNIGUNG * dt);
  else {
    const rate = will ? AUTO_BREMSE : AUTO_ROLLEN;
    tempo = Math.max(zielTempo, tempo - rate * dt);
  }

  let x = auto.x + Math.cos(blick) * tempo * dt;
  let z = auto.z + Math.sin(blick) * tempo * dt;

  const geloest = kollisionLoesen(x, z, AUTO_RADIUS, kaesten, 0);
  const verschoben = Math.hypot(geloest.x - x, geloest.z - z);
  let stoss = Math.max(0, auto.stoss - dt * 3);
  if (verschoben > 1e-3) {
    /*
     * **Abgleiten statt kleben.** Übrig bleibt genau das Tempo, das der Wagen
     * nach dem Herausschieben noch wirklich zurückgelegt hat: frontal fast
     * nichts, schräg fast alles. Dazu dreht die Nase in die Gleitrichtung.
     * Die erste Fassung bremste pauschal — an einem einzelnen Pfosten hing
     * man damit sechs Sekunden fest, obwohl man längst daran vorbeilenkte.
     */
    const gx = geloest.x - auto.x;
    const gz = geloest.z - auto.z;
    const echt = dt > 0 ? Math.hypot(gx, gz) / dt : 0;
    const hart = Math.min(1, Math.max(0, 1 - echt / Math.max(tempo, 0.5)));
    stoss = Math.max(stoss, Math.min(1, hart * (auto.tempo / AUTO_MAX_TEMPO) * 1.4));
    // Drehen, wenn vor der Nase dicht ist: zur freien Seite, nie zurück.
    const nx = (geloest.x - x) / verschoben;
    const nz = (geloest.z - z) / verschoben;
    const quer = Math.cos(blick) * nz - Math.sin(blick) * nx;
    if (will) blick += Math.sign(quer || 1) * AUTO_DREHEN * 0.9 * dt;
    // Ein Rest Schub bleibt, damit es sich an der Kante entlangschiebt.
    tempo = Math.min(tempo, Math.max(echt, will ? 1.8 : 0));
  }
  x = geloest.x;
  z = geloest.z;

  const g = zone.grenze - AUTO_RADIUS;
  if (Math.abs(x) > g || Math.abs(z) > g) {
    x = Math.max(-g, Math.min(g, x));
    z = Math.max(-g, Math.min(g, z));
    tempo *= 0.6;
  }

  return { x, z, blick, tempo, lenk, stoss };
}

/**
 * Wogegen das Auto stößt: alles, wogegen die Figur stößt — **und die
 * Leute**. Durch jemanden hindurchzufahren sähe nach Fehler aus, ihn
 * umzufahren gehört nicht in dieses Spiel. Also hält der Wagen vor ihnen an.
 */
export function autoHindernisse(zone: Zone): Kasten[] {
  return [
    ...hindernisse(zone),
    ...zone.npcs.map((n) => ({ x: n.x, z: n.z, breite: 0.8, tiefe: 0.8, hoehe: 1.7 })),
  ];
}

/** Das geparkte Auto als Hindernis für die Figur zu Fuß. */
export function autoAlsKasten(auto: Auto): Kasten {
  return { x: auto.x, z: auto.z, breite: 2.1, tiefe: 2.1, hoehe: 1.5 };
}

/** Steht jemand nah genug am Auto, um einzusteigen? */
export function einsteigenMoeglich(spieler: Spieler, auto: Auto): boolean {
  return spieler.y < 0.8 && abstandEben(spieler, auto) <= EINSTEIG_ABSTAND;
}

export function aussteigenMoeglich(auto: Auto): boolean {
  return auto.tempo <= AUSSTEIG_TEMPO;
}

/**
 * Wohin die Figur beim Aussteigen kommt.
 *
 * Neben die Fahrertür, links oder rechts — je nachdem, wo mehr Platz ist.
 * Würde man blind eine Seite nehmen, stünde man beim Parken dicht an einer
 * Hauswand **in** der Hauswand.
 */
export function aussteigen(auto: Auto, kaesten: readonly Kasten[], zone: Zone): Spieler {
  const seiten = [Math.PI / 2, -Math.PI / 2];
  let beste: { x: number; z: number; luft: number } | null = null;
  for (const s of seiten) {
    const px = auto.x + Math.cos(auto.blick + s) * (AUTO_RADIUS + FIGUR_RADIUS + 0.5);
    const pz = auto.z + Math.sin(auto.blick + s) * (AUTO_RADIUS + FIGUR_RADIUS + 0.5);
    const g = kollisionLoesen(px, pz, FIGUR_RADIUS, kaesten, 0);
    // Je weniger man geschoben werden musste, desto freier die Seite.
    const luft = -Math.hypot(g.x - px, g.z - pz);
    if (!beste || luft > beste.luft) beste = { x: g.x, z: g.z, luft };
  }
  const rand = zone.grenze - FIGUR_RADIUS;
  return {
    x: Math.max(-rand, Math.min(rand, beste!.x)),
    y: 0,
    z: Math.max(-rand, Math.min(rand, beste!.z)),
    steigen: 0,
    blick: auto.blick,
    tempo: 0,
    amBoden: true,
  };
}
