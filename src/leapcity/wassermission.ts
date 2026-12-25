import type { Auftrag, Zeile } from './auftrag';
import { sagt } from './auftrag';
import { amBoden, type Ort } from './orte';
import { TEICHE, grund } from './stadt';
import { EILPOST, KURSE, stegVon } from './slalom';
import { STEGE, STEG_HOCH, type Steg } from './wasser';

/** Alles, was nass macht — rein: Ruhe im Schwanseebad, Turmspringen, der versunkene Schatz, die Eilpost und drei Slalomstrecken. */
export type Wassermission = { id: string; name: string; text: string; ort: Ort; auftrag: Auftrag; /** Minispiel mit Punkten und Sternen. Sonst eine Geschichte. */ spiel?: true };
const [f, e, m, k, t, g] = [sagt('Flo'), sagt('Elli'), sagt('Mika'), sagt('Kolja'), sagt('Tilda'), sagt('Gangster')] as ((s: string) => Zeile)[] as [(s: string) => Zeile, (s: string) => Zeile, (s: string) => Zeile, (s: string) => Zeile, (s: string) => Zeile, (s: string) => Zeile];
/** Wo man vom Steg ins Kajak steigt, und wo er an Land beginnt. */
export const einstieg = (q: Steg): Ort => ({ x: q.x + Math.cos(q.w) * (q.lang / 2 - 0.9), y: STEG_HOCH, z: q.z + Math.sin(q.w) * (q.lang / 2 - 0.9) });
export const landgang = (q: Steg, zurueck = 1.6): Ort => amBoden(q.x - Math.cos(q.w) * (q.lang / 2 + zurueck), q.z - Math.sin(q.w) * (q.lang / 2 + zurueck));

const TEICH = TEICHE[0]!;
const grundbei = (x: number, z: number): Ort => ({ x, y: grund(x, z) + 0.25, z });
/** Was auf dem Grund des Teichs liegt. */
export const VERSUNKEN: readonly Ort[] = [grundbei(TEICH.x - 5, TEICH.z - 4), grundbei(TEICH.x + 5.5, TEICH.z + 2), grundbei(TEICH.x - 2, TEICH.z + 8)];
/** Die Liegewiese südlich vom Becken: Hier wird aufgeräumt. */
export const LIEGEWIESE = amBoden(-470, -248);
export const TURMSPRUNG_MARKEN: readonly [number, number, number] = [10, 17, 24];
const [BADEINGANG, UFER, POST, WARTET] = [amBoden(-498, -236), amBoden(-358, -211), landgang(STEGE[1]!, 12), landgang(STEGE[3]!)];

export const WASSERMISSIONEN: readonly Wassermission[] = [
  {
    id: 'b-bad', name: 'Ruhe im Schwanseebad', text: 'Rüpel ärgern die Badegäste. Räum auf, dann gehört dir der Zehner', ort: BADEINGANG,
    auftrag: { id: 'b-bad', titel: 'Ruhe im Schwanseebad', start: BADEINGANG, xp: 180, stufen: [
      { art: 'reden', ziel: 'Sprich mit Elli am Schwanseebad', ort: BADEINGANG, zeilen: [e('Flo, zum Glück! Da drüben sind so ein paar Kerle, die lassen uns nicht in Ruhe.'), f('Was machen die?'), e('Sie rücken uns Mädchen ständig auf die Pelle, grapschen nach unseren Sachen und schubsen Leute ins Wasser. Wir haben dreimal Nein gesagt.'), f('Einmal Nein reicht.'), e('Der Bademeister ist unterwegs. Aber bis der hier ist …'), f('… bin ich schon fertig.')] },
      { art: 'rauferei', ziel: 'Wirf die Rüpel aus dem Bad', ort: LIEGEWIESE, truppen: [['gangster', 'gangster'], ['gangster', 'glatze', 'gangster']] },
      { art: 'reden', ziel: 'Hör dir an, was sie zu sagen haben', zeilen: [g('Au. Wir haben doch bloß Spaß gemacht.'), f('Wenn nur einer lacht, ist es kein Spaß.'), g('Ist ja gut. Wir gehen. Und die Handtücher liegen hinterm Baum.'), e('Hausverbot für alle fünf, sagt der Bademeister. Danke, Flo!'), e('Und weißt du was? Der Turm ist jetzt frei. Traust du dich?')] },
      { art: 'springen', ziel: 'Klettre auf den Turm und spring ins Wasser', anzahl: 1, marken: [2, 2, 2] },
      { art: 'reden', ziel: 'Elli winkt', zeilen: [e('Woooow! Das war besser als jeder Eisbecher.'), f('Kalt ist es trotzdem.'), e('Beim Turmspringen gibt es Noten. Mit Salto kriegst du viel mehr. Komm wieder!')] },
    ] },
  },
  {
    id: 'b-turm', name: 'Turmspringen', text: 'Drei Sprünge, drei Noten. Salto und Schraube bringen Punkte', ort: amBoden(-434.6, -207.6), spiel: true,
    auftrag: { id: 'b-turm', titel: 'Turmspringen', start: amBoden(-434.6, -207.6), xp: 40, stufen: [{ art: 'springen', ziel: 'Drei Sprünge vom Turm', anzahl: 3, marken: TURMSPRUNG_MARKEN }] },
  },
  {
    id: 'b-teich', name: 'Der versunkene Schatz', text: 'Drei Dinge liegen auf dem Grund des Teichs. Halte TAUCHEN', ort: UFER,
    auftrag: { id: 'b-teich', titel: 'Der versunkene Schatz', start: UFER, xp: 160, stufen: [
      { art: 'reden', ziel: 'Sprich mit Mika am Teich', ort: UFER, zeilen: [m('Flo! Kannst du tauchen?'), f('Klar. Warum?'), m('Hier wurde gerade das Schilf geschnitten. Dabei hat jemand etwas blinken sehen, ganz unten.'), m('Drei kleine Kisten! Die stammen von einem alten Theaterstück. Seit fünfzig Jahren sucht die jemand.'), f('Und ich soll in die Brühe?'), m('Die Enten machen das jeden Tag.')] },
      { art: 'suchen', ziel: 'Schwimm hinaus und halte TAUCHEN: drei Kisten am Grund', orte: [...VERSUNKEN], nah: 2 },
      { art: 'reden', ziel: 'Bring die Kisten zu Mika ans Ufer', ort: UFER, zeilen: [m('Du hast Entengrütze im Haar.'), f('Das trägt man jetzt so. Mach auf!'), m('Eine Krone aus Blech … ein Dolch aus Gummi … und ein Zettel: „Requisite. Bitte bis Montag zurück.“'), f('Bis Montag vor fünfzig Jahren.'), m('Das Theater wird sich freuen. Und du kriegst den Finderlohn.')] },
    ] },
  },
  {
    id: 'b-ilm', name: 'Eilpost auf der Ilm', text: 'Mit dem Kajak durch die ganze Stadt', ort: POST,
    auftrag: { id: 'b-ilm', titel: 'Eilpost auf der Ilm', start: POST, xp: 190, stufen: [
      { art: 'reden', ziel: 'Sprich mit Kolja im Park', ort: POST, zeilen: [k('Du kommst wie gerufen! Oben in Kirschbach steht Tilda mit einem kaputten Rad, und ich hab das Ersatzteil.'), f('Dann lauf ich schnell.'), k('Mit der Kiste? Über die Dächer? Nee. Nimm das Kajak, der Fluss läuft sowieso dorthin.'), k('Bleib zwischen den Stangen, da ist es tief. Und fahr mir keine Enten um!')] },
      { art: 'boot', ziel: 'Steig am Steg ins Kajak', ort: einstieg(STEGE[1]!) },
      { art: 'slalom', ziel: 'Flussabwärts bis Kirschbach, durch die Tore', kurs: { ...EILPOST, marken: [1, 200, 500] } },
      { art: 'hin', ziel: 'Leg am Steg in Kirschbach an', ort: { ...STEGE[3]!.boot, y: STEG_HOCH }, nah: 9 },
      { art: 'reden', ziel: 'Bring Tilda das Ersatzteil', ort: WARTET, zeilen: [t('Du kommst mit dem BOOT?'), f('Stau in der Schillerstraße.'), t('Und genau das richtige Teil. Kolja ist ein Schatz. Du auch.'), t('An den Stegen liegen immer Kajaks. Wer mag, fährt Slalom. Ich hab da ein paar Tore aufgehängt.')] },
    ] },
  },
  ...KURSE.map((q): Wassermission => ({ id: q.id, name: `Slalom: ${q.name}`, text: `${q.dinge.filter((d) => d.art === 'tor').length} Tore, ${['', 'leicht', 'mittel', 'schwer'][q.schwer]}. Weich Treibholz und Enten aus`, ort: landgang(stegVon(q)), spiel: true, auftrag: { id: q.id, titel: q.name, start: landgang(stegVon(q)), xp: 40, stufen: [{ art: 'slalom', ziel: 'Durch die Tore!', kurs: q }] } })),
];

