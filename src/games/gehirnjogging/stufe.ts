/**
 * Sechs Schwierigkeitsstufen (0 bis 5), alle fünf Level eine höher.
 *
 * Vorher waren es fünfzehn Level je Stufe — wer nicht 76 Level am Stück spielte, sah die
 * schwersten Aufgaben nie. Nach unten geklemmt, weil die Levelnummer im Duell vom Server kommt.
 */
export function stufeFuerLevel(level: number): number {
  return Math.max(0, Math.min(5, Math.floor((level - 1) / 5)));
}
