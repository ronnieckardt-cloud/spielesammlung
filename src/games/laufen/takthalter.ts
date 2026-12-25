/**
 * Hält das Bild flüssig — rein, getestet.
 *
 * Das Zurückschalten in `effekte.ts` greift erst unter 35 Bildern je Sekunde. Dazwischen liegt genau der Bereich, der ruckelt:
 * Mal ist ein Bild nach 16 ms fertig, mal nach 33. Dieser Wächter zählt die verpassten Bilder und nimmt dann etwas Schärfe
 * weg, lange bevor Schatten oder Leuchten fallen müssen.
 */
/** Anteil der vollen Auflösung, je Richtung. */
export const SCHAERFEN = [1, 0.86, 0.74] as const;
const FENSTER = 90;
/** Ab dieser Dauer hat das Bild einen Takt verpasst. iOS rundet auf ganze Millisekunden, 17 zählt also noch als pünktlich. */
const VERPASST = 0.0205;
/** So viele verpasste Bilder sieht man nicht. */
const DULDEN = 0.15;

export type Wunsch = { schaerfe: number; stufeSenken: boolean };

export function takthalter() {
  let [i, warten, n, spaet, summe, gleich] = [0, 60, 0, 0, 0, 0];
  let anfangs = 1;
  let fertig = false;
  const leeren = (w: number) => { warten = w; n = spaet = summe = gleich = 0; };
  return {
    schaerfe: () => SCHAERFEN[i]!,
    /** Nach jedem Bild. Liefert nur dann etwas, wenn umgestellt werden soll. */
    bild(dt: number): Wunsch | null {
      if (warten > 0) { warten -= 1; return null; }
      n += 1; summe += Math.min(dt, 0.05);
      if (dt > VERPASST) spaet += 1;
      if (dt > 0.0315 && dt < 0.0352) gleich += 1;
      if (n < FENSTER) return null;
      const [anteil, mittel, ruhig30] = [spaet / n, summe / n, gleich / n > 0.85];
      leeren(0);
      if (anteil <= DULDEN || fertig) return !fertig || ruhig30 || mittel <= 0.028 ? null : (leeren(45), { schaerfe: SCHAERFEN[i]!, stufeSenken: true });
      if (i === 0) anfangs = anteil;
      if (i < SCHAERFEN.length - 1) { i += 1; leeren(45); return { schaerfe: SCHAERFEN[i]!, stufeSenken: false }; }
      fertig = true;
      // Halb so viele Bildpunkte, und es hat nichts gebracht: Dann bremst nicht die Grafik. Bei genau dreißig Bildern je
      // Sekunde ist es der Stromsparmodus. Unscharf muss es dafür nicht sein.
      if (anteil > anfangs * 0.8) i = 0;
      leeren(45);
      return { schaerfe: SCHAERFEN[i]!, stufeSenken: !ruhig30 && mittel > 0.028 };
    },
  };
}
