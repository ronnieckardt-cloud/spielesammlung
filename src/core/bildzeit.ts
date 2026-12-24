/**
 * Die Zeit zwischen zwei Bildern, von Rundungsfehlern befreit — rein, getestet.
 *
 * iPhone und iPad runden den Zeitstempel eines Bildes auf ganze Millisekunden. Bei 60 Bildern je Sekunde kommen dadurch
 * abwechselnd 16, 17 und 17 ms an. Wer daraus feste Rechenschritte macht, rechnet mal einen und mal drei Schritte je Bild,
 * und die ganze Welt zittert. Liegt ein Abstand dicht neben einem Vielfachen von 1/120 s, war genau das gemeint.
 */
const TAKT = 1 / 120;
/** So weit darf ein Zeitstempel danebenliegen, in Sekunden. */
const NAH = 0.0014;
/** Mehr als so viel darf sich nie ansammeln: Sonst ginge die Uhr auf einem Bildschirm mit anderem Takt falsch. */
const VERSATZ_MAX = 0.004;

/** Liefert eine Funktion, die aus dem gemessenen Abstand (Sekunden) den gemeinten macht. */
export function bildzeit(): (roh: number) => number {
  let versatz = 0;
  return (roh) => {
    if (!(roh > 0)) return 0;
    const glatt = Math.max(1, Math.round(roh / TAKT)) * TAKT;
    const neu = versatz + roh - glatt;
    if (Math.abs(roh - glatt) > NAH || Math.abs(neu) > VERSATZ_MAX) { const dt = Math.max(0, roh + versatz); versatz = 0; return dt; }
    versatz = neu;
    return glatt;
  };
}
