import { KAPAZITAET, giessen, istGeloest, kannGiessen } from './logik';
import type { Brett } from './logik';

/**
 * Der Löser für Color Pour — für Bestmarke, Tipp und die Warnung vor Sackgassen.
 *
 * Eine **Strahlsuche**: Von jeder Zugtiefe werden nur die aussichtsreichsten Stellungen
 * weiterverfolgt. Die erste Fassung prüfte alle; ab sechs Farben dauerte das auf dem
 * Handy Sekunden, und deshalb hatte das Spiel nie mehr als fünf.
 */
export type Zug = { von: number; nach: number };

export type Loesung = {
  zuege: readonly Zug[] | null;
  /** `zuege` ist null **und** wirklich alles war durchsucht — es geht nicht mehr. */
  bewiesenUnloesbar: boolean;
};

const STRAHL = 260;

/** Farbwechsel im Brett. Jeder Zug beseitigt höchstens einen, das ist also ein Maß für den Rest. */
function bloecke(brett: Brett): number {
  let n = 0;
  for (const r of brett) for (let i = 0; i < r.length; i++) if (i === 0 || r[i] !== r[i - 1]) n++;
  return n;
}

/** Welches Röhrchen wo steht, ist egal — gleiche Inhalte zählen als dieselbe Stellung. */
const kennung = (brett: Brett) => brett.map((r) => r.join('.')).sort().join('|');

/** Alle Züge, die etwas bringen können. */
export function sinnvolleZuege(brett: Brett, kapazitaet = KAPAZITAET): Zug[] {
  const zuege: Zug[] = [];
  const leeres = brett.findIndex((r) => r.length === 0);
  brett.forEach((quelle, von) => {
    if (quelle.length === 0) return;
    const einfarbig = quelle.every((f) => f === quelle[0]);
    if (einfarbig && quelle.length === kapazitaet) return;
    brett.forEach((ziel, nach) => {
      if (von === nach || !kannGiessen(quelle, ziel, kapazitaet)) return;
      // Ein leeres Röhrchen ist so gut wie das andere, und Einfarbiges umzufüllen ändert nichts.
      if (ziel.length === 0 && (nach !== leeres || einfarbig)) return;
      zuege.push({ von, nach });
    });
  });
  return zuege;
}

type Knoten = { brett: Brett; vorher: Knoten | null; zug: Zug | null; wert: number };

export function loesen(start: Brett, kapazitaet = KAPAZITAET, strahl = STRAHL): Loesung {
  if (istGeloest(start, kapazitaet)) return { zuege: [], bewiesenUnloesbar: false };
  const gesehen = new Set([kennung(start)]);
  let ebene: Knoten[] = [{ brett: start, vorher: null, zug: null, wert: 0 }];
  let allesGeprueft = true;

  while (ebene.length > 0) {
    const naechste: Knoten[] = [];
    for (const knoten of ebene) {
      for (const zug of sinnvolleZuege(knoten.brett, kapazitaet)) {
        const brett = giessen(knoten.brett, zug.von, zug.nach, kapazitaet);
        const k = kennung(brett);
        if (gesehen.has(k)) continue;
        gesehen.add(k);
        const neu: Knoten = { brett, vorher: knoten, zug, wert: bloecke(brett) - brett.filter((r) => r.length === 0).length * 0.6 };
        if (istGeloest(brett, kapazitaet)) {
          const zuege: Zug[] = [];
          for (let n: Knoten | null = neu; n?.zug; n = n.vorher) zuege.unshift(n.zug);
          return { zuege, bewiesenUnloesbar: false };
        }
        naechste.push(neu);
      }
    }
    if (naechste.length > strahl) {
      allesGeprueft = false;
      naechste.sort((a, b) => a.wert - b.wert);
      naechste.length = strahl;
    }
    ebene = naechste;
  }
  return { zuege: null, bewiesenUnloesbar: allesGeprueft };
}
