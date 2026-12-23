import { rng, saatAus } from '../../core/rng';
import { FELS, VERDECKT, loesen, nachbarnVon, oeffnen, schliessen, zahlVon } from './loeser';
import type { Feld, Schluss } from './loeser';

/**
 * Gem Dig: Zahlen verraten, wie viele Kristalle ringsum liegen. **Graben** heißt „hier ist nichts", **Bergen** heißt
 * „hier liegt einer". Beides wird sofort geprüft, ein Irrtum kostet ein Herz. Geraten werden muss nie.
 */
export const HERZEN = 3;
export type Werkzeug = 'graben' | 'bergen';
export type Plan = { breite: number; hoehe: number; kristalle: number; felsen: number; nebel: number; riesen: number; von: number; bis: number };

/** Neues kommt einzeln: Felsen ab Level 4, Nebel ab 7, Riesen ab 10. `von`/`bis`: wie viel Kopfarbeit nötig sein darf. */
export function planFuer(level: number): Plan {
  const l = Math.max(1, level);
  // Eher breit als hoch: Auf kurzen Handys wird sonst jedes Feld kleiner als ein Finger.
  const [breite, hoehe] = l <= 1 ? [6, 6] : l <= 2 ? [7, 6] : l <= 4 ? [8, 7] : l <= 9 ? [8, 8] : l <= 18 ? [9, 8] : [9, 9];
  const dicht = Math.min(0.215, 0.13 + 0.008 * l);
  return {
    breite: breite!, hoehe: hoehe!,
    kristalle: Math.round(breite! * hoehe! * dicht),
    felsen: l < 4 ? 0 : 3 + (l % 4),
    nebel: l < 7 ? 0 : Math.min(7, 2 + Math.floor((l - 7) / 3)),
    // Jedes dritte Level bleibt ohne Riesen, sonst sähe jedes gleich aus.
    riesen: l < 10 || l % 3 === 0 ? 0 : Math.min(4, 2 + Math.floor((l - 10) / 5)),
    von: l < 3 ? 1 : l < 12 ? 2 : 3,
    bis: l < 3 ? 1 : l < 8 ? 2 : 3,
  };
}

export type Raetsel = { level: number; feld: Feld; start: number; stufe: number; schwer: number };

type Wurf = { feld: Feld; start: number; stufe: number; schwer: number };
function pruefen(feld: Feld, start: number, p: Plan): Wurf | null {
  const l = loesen(feld, start);
  return l && l.stufe <= p.bis ? { feld, start, ...l } : null;
}

function wuerfeln(p: Plan, saat: number): Wurf | null {
  const z = rng(saat);
  const n = p.breite * p.hoehe;
  const werte = Array.from({ length: n }, () => 0);
  const plaetze = z.mischen(Array.from({ length: n }, (_, i) => i));
  for (const i of plaetze.splice(0, p.felsen)) werte[i] = FELS;
  plaetze.splice(0, p.kristalle).forEach((i, k) => (werte[i] = k < p.riesen ? 2 : 1));
  const feld: Feld = { breite: p.breite, hoehe: p.hoehe, werte, nebel: werte.map(() => false), riesen: p.riesen > 0 };
  const nb = nachbarnVon(feld);
  // Man beginnt an der größten freien Fläche, aber sie darf nicht schon das halbe Feld sein.
  let start = -1;
  let groesste = 0;
  const gesehen = new Set<number>();
  for (const i of plaetze) {
    if (gesehen.has(i) || zahlVon(feld, nb, i) > 0) continue;
    const auf = oeffnen(feld, nb, werte.map(() => VERDECKT), i);
    auf.forEach((x) => gesehen.add(x));
    if (auf.length > groesste && auf.length < n * 0.4) [groesste, start] = [auf.length, i];
  }
  if (start < 0) return null;
  let wurf = pruefen(feld, start, p);
  // Nebel einzeln dazu, und nur, wo das Rätsel danach noch aufgeht: So macht jeder Nebel es schwerer statt unlösbar.
  // Nie auf eine Null, sie öffnet ja ihre Nachbarn.
  for (const i of plaetze) {
    if (!wurf) return null;
    if (wurf.feld.nebel.filter(Boolean).length >= p.nebel) break;
    if (zahlVon(feld, nb, i) === 0) continue;
    wurf = pruefen({ ...feld, nebel: wurf.feld.nebel.map((x, j) => x || j === i) }, start, p) ?? wurf;
  }
  return wurf;
}

/** Wie viel Kopfarbeit ein Rätsel macht: Drei Zahlen zusammen wiegen so viel wie vier Vergleiche. */
const wert = (r: Raetsel) => r.schwer + (r.stufe === 3 ? 4 : 0);

/** Baut das Rätsel eines Levels. Genommen wird das erste, das ohne Raten aufgeht und so schwer ist wie geplant. */
export function raetselFuer(level: number): Raetsel {
  const p = planFuer(level);
  let bestes: Raetsel | null = null;
  for (let v = 0; v < 4000; v++) {
    // Kommt lange nichts Passendes, wird die geplante Schwere zur Nebensache. Aufgehen muss es immer.
    if (bestes && v >= 400) break;
    const w = wuerfeln(p, saatAus('schatz', level, v));
    if (!w) continue;
    const r: Raetsel = { level, ...w };
    if (w.stufe >= p.von && w.schwer >= (p.von > 1 ? Math.min(8, 1 + level / 3) : 0)) return r;
    if (!bestes || wert(r) > wert(bestes)) bestes = r;
  }
  if (!bestes) throw new Error(`Kein Feld für Level ${level}`);
  return bestes;
}

export type Zustand = {
  raetsel: Raetsel;
  nb: readonly (readonly number[])[];
  zahlen: readonly number[];
  /** VERDECKT, sonst der Wert des Feldes. */
  wissen: readonly number[];
  zerbrochen: readonly boolean[];
  herzen: number;
  geborgen: number;
  tipps: number;
  tipp: Schluss | null;
  phase: 'spielt' | 'gewonnen' | 'verloren';
  /** Der letzte Zug, für die Anzeige. `felder` in der Reihenfolge, in der sie aufgehen. */
  zug: { nr: number; art: 'graben' | 'bergen' | 'zerbrochen' | 'nichts'; von: number; felder: readonly number[] };
};

export function neuerZustand(level: number, raetsel = raetselFuer(level)): Zustand {
  const { feld, start } = raetsel;
  const nb = nachbarnVon(feld);
  const wissen = feld.werte.map(() => VERDECKT);
  const felder = oeffnen(feld, nb, wissen, start);
  return {
    raetsel, nb, wissen,
    zahlen: feld.werte.map((_, i) => zahlVon(feld, nb, i)),
    zerbrochen: feld.werte.map(() => false),
    herzen: HERZEN, geborgen: 0, tipps: 0, tipp: null, phase: 'spielt',
    zug: { nr: 0, art: 'graben', von: start, felder },
  };
}

export const gesamt = (z: Zustand) => z.raetsel.feld.werte.filter((w) => w > 0).length;
export const fehlen = (z: Zustand) => z.raetsel.feld.werte.filter((w, i) => w > 0 && z.wissen[i] === VERDECKT).length;

/** Kristalle bringen Punkte, spätere Level mehr. Herzen und Verzicht auf Tipps zählen nur, wenn man es schafft. */
export function punkte(z: Zustand): number {
  const { werte } = z.raetsel.feld;
  let p = 0;
  werte.forEach((w, i) => {
    if (w > 0 && z.wissen[i] === w && !z.zerbrochen[i]) p += w === 2 ? 25 : 10;
  });
  if (z.phase === 'gewonnen') p += 100 + 10 * Math.min(30, z.raetsel.level) + 50 * z.herzen + Math.max(0, 60 - 20 * z.tipps);
  return p;
}

function abschliessen(z: Zustand): Zustand {
  if (z.herzen <= 0) return { ...z, phase: 'verloren' };
  const { werte } = z.raetsel.feld;
  // Geschafft ist es, wenn alle Kristalle gefunden sind. Der Rest ist leer und muss nicht mehr abgegraben werden.
  if (werte.every((w, i) => w <= 0 || z.wissen[i] !== VERDECKT)) return { ...z, phase: 'gewonnen' };
  return z;
}

export function ziehen(z: Zustand, i: number, werkzeug: Werkzeug): Zustand {
  const w = z.raetsel.feld.werte[i];
  if (z.phase !== 'spielt' || w === undefined || w === FELS) return z;
  const nr = z.zug.nr + 1;
  const wissen = [...z.wissen];
  if (wissen[i] !== VERDECKT) {
    // Eine Zahl antippen, deren Kristalle alle gefunden sind: Der Rest ringsum ist leer und geht auf einmal auf.
    if (wissen[i] !== 0 || z.raetsel.feld.nebel[i]) return z;
    const offen = z.nb[i]!.filter((j) => wissen[j] === VERDECKT);
    if (!offen.length || offen.some((j) => z.raetsel.feld.werte[j]! > 0)) return z;
    const felder = offen.flatMap((j) => oeffnen(z.raetsel.feld, z.nb, wissen, j));
    return abschliessen({ ...z, wissen, tipp: null, zug: { nr, art: 'graben', von: i, felder } });
  }
  if (w > 0) {
    wissen[i] = w;
    const heil = werkzeug === 'bergen';
    return abschliessen({
      ...z, wissen, tipp: null,
      zerbrochen: heil ? z.zerbrochen : z.zerbrochen.map((a, j) => a || j === i),
      herzen: z.herzen - (heil ? 0 : 1),
      geborgen: z.geborgen + (heil ? 1 : 0),
      zug: { nr, art: heil ? 'bergen' : 'zerbrochen', von: i, felder: [i] },
    });
  }
  const felder = oeffnen(z.raetsel.feld, z.nb, wissen, i);
  const richtig = werkzeug === 'graben';
  return abschliessen({ ...z, wissen, tipp: null, herzen: z.herzen - (richtig ? 0 : 1), zug: { nr, art: richtig ? 'graben' : 'nichts', von: i, felder } });
}

/** Zeigt, wo man weiterkommt und warum. Ein zweites Antippen kostet nichts, solange der Tipp noch steht. */
export function tippGeben(z: Zustand): Zustand {
  if (z.phase !== 'spielt' || z.tipp) return z;
  const tipp = schliessen(z.raetsel.feld, z.nb, z.wissen);
  return tipp ? { ...z, tipp, tipps: z.tipps + 1 } : z;
}

export function tippText(z: Zustand, t: Schluss): string {
  const alle = t.leer.length + t.kristall.length;
  if (t.rest) return t.kristall.length ? 'So viele Kristalle fehlen noch, wie Felder verdeckt sind.' : 'Alle Kristalle sind gefunden. Der Rest ist leer.';
  if (t.stufe === 1) {
    const zahl = z.zahlen[t.quelle[0]!]!;
    if (t.leer.length) return `Rings um die ${zahl} sind schon alle gefunden. ${alle === 1 ? 'Das markierte Feld ist' : 'Die markierten Felder sind'} leer.`;
    return `Die ${zahl} geht nur auf, wenn ${alle === 1 ? 'hier ein Kristall liegt' : 'unter allen markierten Feldern Kristalle liegen'}.`;
  }
  const folge = t.leer.length && t.kristall.length ? 'Daraus folgt beides: Kristall und leer.' : t.leer.length ? 'Hier kann nichts liegen.' : 'Hier muss ein Kristall liegen.';
  return `${t.stufe === 2 ? 'Vergleiche die beiden umrandeten Zahlen.' : 'Denke die umrandeten Zahlen zusammen durch.'} ${folge}`;
}
