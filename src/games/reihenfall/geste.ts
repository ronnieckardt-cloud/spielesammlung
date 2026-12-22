/**
 * Der Stein hängt am Finger — die Handsteuerung von Line Fall.
 *
 * Vorher war ein Wisch genau **eine** Spalte: `core/useInput` löst einmal aus
 * und sperrt den Finger bis zum Loslassen. Für Rätsel mit vier Richtungen ist
 * das richtig, hier waren fünf Spalten fünf einzelne Wischer. Jetzt:
 *
 * - **seitlich ziehen**: je Zellbreite eine Spalte, hin und zurück;
 * - **nach unten ziehen**: je Zelle ein Feld tiefer;
 * - **nach unten schnipsen**: ganz hinunter — entschieden wird beim Loslassen
 *   nach dem Tempo, damit langsames Ziehen nie versehentlich fallen lässt;
 * - **nach oben wischen**: beiseitelegen;
 * - **antippen**: drehen.
 *
 * Rein und ohne Browser, damit jede dieser Grenzen einen Test hat.
 */
import type { Aktion } from './logik';

type Probe = { y: number; zeit: number };

export type Geste = {
  /** Punkt, von dem aus die nächste Spalte gezählt wird. */
  ankerX: number;
  ankerY: number;
  startX: number;
  startY: number;
  startZeit: number;
  achse: 'offen' | 'quer' | 'runter' | 'fertig';
  /** Ein neuer Stein ist gekommen, während der Finger noch lag: nicht mehr nach unten ziehen. */
  runterGesperrt: boolean;
  proben: readonly Probe[];
};

const TIPP_WEG = 12;
const TIPP_ZEIT = 700;
const HALTEN_WEG = 44;
/** Pixel je Millisekunde beim Loslassen, ab denen es ein Schnipser ist. */
const SCHNIPS_TEMPO = 0.7;
const SCHNIPS_WEG = 30;
const PROBEN_ZEIT = 90;

export function gesteBeginnen(x: number, y: number, zeit: number): Geste {
  return {
    ankerX: x,
    ankerY: y,
    startX: x,
    startY: y,
    startZeit: zeit,
    achse: 'offen',
    runterGesperrt: false,
    proben: [{ y, zeit }],
  };
}

export function gesteBewegen(
  g: Geste,
  x: number,
  y: number,
  zeit: number,
  schritt: number,
): { geste: Geste; aktionen: readonly Aktion[] } {
  const proben = [...g.proben.filter((p) => zeit - p.zeit <= PROBEN_ZEIT), { y, zeit }];
  // Gesperrt läuft der Anker nach unten mit, sonst zählte der alte Weg gegen das seitliche Ziehen.
  let n: Geste = { ...g, proben, ankerY: g.runterGesperrt ? y : g.ankerY };
  if (n.achse === 'fertig') return { geste: n, aktionen: [] };

  const aktionen: Aktion[] = [];
  const quer = x - n.ankerX;
  const runter = y - n.ankerY;

  if (n.achse === 'offen' && y - n.startY < -HALTEN_WEG && Math.abs(y - n.startY) > Math.abs(x - n.startX) * 1.3) {
    return { geste: { ...n, achse: 'fertig' }, aktionen: ['halten'] };
  }

  // Aus dem Ziehen nach unten heraus braucht eine Spalte mehr Weg, sonst rutscht der Stein beim Absenken zur Seite.
  const querSchwelle = n.achse === 'runter' ? schritt * 1.6 : schritt;
  if (Math.abs(quer) >= querSchwelle && Math.abs(quer) > Math.abs(runter) * 0.8) {
    const spalten = Math.max(1, Math.floor(Math.abs(quer) / schritt));
    const richtung = Math.sign(quer);
    for (let i = 0; i < spalten; i++) aktionen.push(richtung > 0 ? 'rechts' : 'links');
    n = { ...n, achse: 'quer', ankerX: n.ankerX + richtung * spalten * schritt, ankerY: y };
    return { geste: n, aktionen };
  }

  const runterSchwelle = n.achse === 'quer' ? schritt * 1.6 : schritt;
  if (runter >= runterSchwelle && runter > Math.abs(quer) && !n.runterGesperrt) {
    const felder = Math.floor(runter / schritt);
    for (let i = 0; i < felder; i++) aktionen.push('weichFallen');
    n = { ...n, achse: 'runter', ankerY: n.ankerY + felder * schritt, ankerX: x };
  }
  return { geste: n, aktionen };
}

export function gesteBeenden(g: Geste, x: number, y: number, zeit: number): readonly Aktion[] {
  if (g.achse === 'fertig') return [];
  const weg = Math.max(Math.abs(x - g.startX), Math.abs(y - g.startY));
  if (g.achse === 'offen' && weg < TIPP_WEG) return zeit - g.startZeit <= TIPP_ZEIT ? ['drehenUhr'] : [];
  const alt = g.proben.find((p) => zeit - p.zeit <= PROBEN_ZEIT);
  if (!alt || g.runterGesperrt) return [];
  const strecke = y - alt.y;
  const tempo = strecke / Math.max(8, zeit - alt.zeit);
  return y - g.startY >= SCHNIPS_WEG && strecke >= SCHNIPS_WEG * 0.6 && tempo >= SCHNIPS_TEMPO && g.achse !== 'quer'
    ? ['hartFallen']
    : [];
}

/** Ein neuer Stein ist dran. Der alte Zug nach unten darf ihn nicht mitreißen. */
export function neuerSteinUnterFinger(g: Geste): Geste {
  return { ...g, runterGesperrt: true };
}
