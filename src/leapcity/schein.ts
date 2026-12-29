/**
 * Der Zehntalerschein von Weimar, echt und gefälscht — rein. Ein falscher Schein weicht an fünf Stellen ab; man findet sie durch bloßes Vergleichen. Gezeichnet
 * wird er in `Scheine.tsx`. Die Taler gibt es nur im Spiel, mit echtem Geld hat der Schein nichts zu tun.
 */
export const SCHEIN = { b: 360, h: 180 } as const;
export type MerkmalId = 'zahl' | 'blatt' | 'hut' | 'wort' | 'jahr' | 'uhr' | 'stadt' | 'brille' | 'ente' | 'saeulen';
/** `x`, `y`: wo man hintippt. `klar` steht da, sobald man es gefunden hat. */
export type Merkmal = { x: number; y: number; klar: string };
export const MERKMALE: Readonly<Record<MerkmalId, Merkmal>> = {
  zahl: { x: 41, y: 36, klar: 'Hier steht 01 statt 10. Der Schein ist also ein Taler wert. Höchstens.' },
  blatt: { x: 318, y: 134, klar: 'Dem Ginkgoblatt fehlt der Schlitz in der Mitte.' },
  hut: { x: 180, y: 30, klar: 'Goethe trägt einen Partyhut. Auf dem echten Schein ist es ein großer Filzhut.' },
  wort: { x: 180, y: 162, klar: '„Tahler“ mit h? So schreibt man das seit hundert Jahren nicht mehr.' },
  jahr: { x: 318, y: 32, klar: '1794 statt 1749. Zwei Ziffern sind vertauscht. 1749 ist Goethe geboren.' },
  uhr: { x: 262, y: 62, klar: 'Die Turmuhr geht anders: Hier ist es acht Uhr.' },
  stadt: { x: 108, y: 24, klar: 'Hier steht GERBER, nicht WEIMAR. Komischer Druckfehler.' },
  brille: { x: 180, y: 74, klar: 'Goethe hat eine Sonnenbrille auf. Steht ihm.' },
  ente: { x: 262, y: 138, klar: 'Die Ente schwimmt in die andere Richtung.' },
  saeulen: { x: 66, y: 118, klar: 'Das Theater hat eine Säule zu wenig.' },
};
/** So nah muss man treffen, in Punkten auf dem Glas: ein Daumen, kein Stift. */
export const DAUMEN = 28;
/** Was unter dem Finger liegt: der nächste noch offene Fehler, wenn er nah genug ist. `mass` ist, wie viele Punkte auf dem Glas ein Punkt des Scheins groß ist. */
export function getroffen(fehler: readonly MerkmalId[], x: number, y: number, mass: number): MerkmalId | null {
  let best: MerkmalId | null = null; let nah = Math.max(22, DAUMEN / Math.max(0.2, mass));
  for (const id of fehler) { const d = Math.hypot(MERKMALE[id].x - x, MERKMALE[id].y - y); if (d < nah) { nah = d; best = id; } }
  return best;
}
/** Auf Anhieb: keine Tipps und höchstens zweimal danebengetippt. */
export const scharfeAugen = (daneben: number, tipps: number) => tipps === 0 && daneben <= 2;
