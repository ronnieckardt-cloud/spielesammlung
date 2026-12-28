import { rekordeZusammen, verlaufZusammen } from './erfolge';
import type { Stand } from './stand';

/**
 * Zwei Spielstände zusammenführen — rein, getestet. Zwei Geräte, zwei Fenster oder ein Update mitten im Spiel: Erreichtes geht dabei nie verloren.
 * Was man einmal gefunden, geschafft oder gekauft hat, bleibt. Was man ausgibt oder einstellt, kommt vom jüngeren Stand.
 */
const alle = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])];
const beste = (a: Record<string, number>, b: Record<string, number>): Record<string, number> => { const q = { ...a }; for (const [k, n] of Object.entries(b)) q[k] = Math.max(q[k] ?? 0, n); return q; };
/** Zweimal dasselbe Spiel? Ein neu begonnenes bekommt eine eigene Kennung. */
export function verschmelzen(a: Stand, b: Stand): Stand {
  if (!b.begonnen) return a;
  if (!a.begonnen) return b;
  if (a.spiel !== b.spiel) {
    // „Neues Spiel“ war Absicht und ersetzt das alte. Sonst zählt, wo mehr geschafft ist: Wer auf einem fremden Gerät kurz neu anfängt und sich dann anmeldet, darf nichts verlieren.
    if (a.ersetzt.includes(b.spiel)) return a;
    if (b.ersetzt.includes(a.spiel)) return b;
    return b.xp > a.xp ? b : a;
  }
  const j = b.stempel > a.stempel ? b : a;
  return {
    ...j, ersetzt: alle(a.ersetzt, b.ersetzt), geschichte: Math.max(a.geschichte, b.geschichte), xp: Math.max(a.xp, b.xp), kuer: Math.max(a.kuer, b.kuer), ereignisse: Math.max(a.ereignisse, b.ereignisse), ereignisNr: Math.max(a.ereignisNr, b.ereignisNr), bandeNr: Math.max(a.bandeNr, b.bandeNr), gegessen: Math.max(a.gegessen, b.gegessen), truppen: Math.max(a.truppen, b.truppen), spielzeit: Math.max(a.spielzeit, b.spielzeit), film: a.film || b.film, einsaetze: alle(a.einsaetze, b.einsaetze), grosse: Math.max(a.grosse, b.grosse),
    blaetter: alle(a.blaetter, b.blaetter), seiten: alle(a.seiten, b.seiten), aussichten: alle(a.aussichten, b.aussichten), proben: alle(a.proben, b.proben), duelle: alle(a.duelle, b.duelle), faelle: alle(a.faelle, b.faelle), haeuser: alle(a.haeuser, b.haeuser), schaetze: alle(a.schaetze, b.schaetze), waffen: alle(a.waffen, b.waffen), kraefte: alle(a.kraefte, b.kraefte), blaster: alle(a.blaster, b.blaster), tinten: alle(a.tinten, b.tinten), tarnungen: alle(a.tarnungen, b.tarnungen), drohne: a.drohne || b.drohne, ausbau: beste(a.ausbau, b.ausbau) as Stand['ausbau'], besitz: alle(a.besitz, b.besitz), faehig: alle(j.faehig, j === a ? b.faehig : a.faehig),
    rennen: beste(a.rennen, b.rennen), spruenge: beste(a.spruenge, b.spruenge), kueren: beste(a.kueren, b.kueren), lava: beste(a.lava, b.lava), wasser: beste(a.wasser, b.wasser), parcours: beste(a.parcours, b.parcours), kaempfe: beste(a.kaempfe, b.kaempfe),
    erfolge: alle(a.erfolge, b.erfolge), rekorde: rekordeZusammen(a.rekorde, b.rekorde), verlauf: verlaufZusammen(a.verlauf, b.verlauf), bilanz: beste(a.bilanz as Record<string, number>, b.bilanz as Record<string, number>),
    rad: {
      ...j.rad, kapitel: Math.max(a.rad.kapitel, b.rad.kapitel), show: Math.max(a.rad.show, b.rad.show), sektionen: beste(a.rad.sektionen, b.rad.sektionen), linien: beste(a.rad.linien, b.rad.linien), rennen: beste(a.rad.rennen, b.rad.rennen), shows: beste(a.rad.shows, b.rad.shows), zurufe: beste(a.rad.zurufe, b.rad.zurufe),
      proben: alle(a.rad.proben, b.rad.proben), kappen: alle(a.rad.kappen, b.rad.kappen), besitz: alle(a.rad.besitz, b.rad.besitz),
    },
  };
}
/** Ein alter Stand kommt zurück und ersetzt ausdrücklich den jetzigen. */
export const zurueckholen = (alt: Stand, jetzt: Stand, spiel: string, stempel: number): Stand => ({ ...alt, spiel, stempel, ersetzt: alle(alle(alt.ersetzt, jetzt.ersetzt), [alt.spiel, jetzt.spiel]).slice(-40), musik: jetzt.musik, effekte: jetzt.effekte, blick: jetzt.blick });
/**
 * Liegt auf dem Gerät noch ein Spielstand, der mehr wert ist als der jetzige? Meldet sich jemand an, der nicht der letzte Besitzer war, wird der alte beiseitegelegt.
 * Oft gehört er aber genau diesem Kind, das bisher ohne Konto gespielt hat. Was schon einmal bewusst ersetzt oder abgelehnt wurde, kommt nicht wieder.
 */
export function fundstand(alte: readonly Stand[], jetzt: Stand): Stand | null {
  let q: Stand | null = null;
  for (const a of alte) if (a.begonnen && a.xp > (jetzt.begonnen ? jetzt.xp : 0) && !jetzt.ersetzt.includes(a.spiel) && a.xp > (q?.xp ?? 0)) q = a;
  return q;
}
/** Was auf dem Gerät als Kopie liegt: vor einem neuen Spiel immer, sonst wenn etwas dazugekommen ist und die letzte Kopie alt genug ist. */
export type Kopie = { am: number; stand: unknown };
export const KOPIEN = 12;
export const kopieFaellig = (letzte: Kopie | undefined, jetzt: number, xpAlt: number, xp: number): boolean => !letzte || (xp !== xpAlt && jetzt - letzte.am > 20 * 60000);
export const kopieDazu = (kopien: readonly Kopie[], neu: Kopie): Kopie[] => [neu, ...kopien].slice(0, KOPIEN);
