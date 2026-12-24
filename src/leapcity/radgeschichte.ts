import { sagt, sektionauftrag, type Auftrag, type Lernen, type Stufe } from './auftrag';
import { BUDEN, KUER_LANG, amBoden, type Kuerplatz, type Ort, type Rennen } from './orte';
import { LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN } from './radorte';

/**
 * Die zweite Geschichte: Flo auf dem Trial-Rad. Sie steht für sich und lässt sich auch spielen, ohne die erste zu kennen.
 *
 * In Tildas Uhrenkammer liegt ein altes Gästebuch. Darin steht seit 1978 ein Eintrag, den niemand je geschafft hat: alle Sektionen,
 * null Fehler, unterschrieben mit „T.“. Kolja baut den Parcours nach, die ganze Stadt schaut zu — und wer T. ist, erfährt Flo
 * erst in der Nacht der Räder.
 */
const [f, j, t, k, g, e] = [sagt('Flo'), sagt('Juno'), sagt('Tilda'), sagt('Kolja'), sagt('Goethe'), sagt('Elli')];
const tilda = amBoden(-21, 14);
const denkmal = amBoden(-272, 5);
/** Ein paar Schritte neben dem Start einer Sektion: Wer dort steht, steht niemandem im Weg. */
const neben = (id: string, quer = 2.2, vor = -1.4): Ort => { const q = [...SEKTIONEN, ...LINIEN].find((w) => w.id === id)!; const [c, s] = [Math.cos(q.blick), Math.sin(q.blick)]; return amBoden(q.start.x + c * vor - s * quer, q.start.z + s * vor + c * quer); };
const sektion = (id: string, ziel: string, sterne = 1): Stufe => ({ ...sektionauftrag([...SEKTIONEN, ...LINIEN].find((q) => q.id === id)!).stufen[0]!, ziel, sterne }) as Stufe;
const lerne = (was: Lernen, anzahl: number, ziel: string, tipp: string): Stufe => ({ art: 'lernen', was, anzahl, ziel, tipp });
const eis: Ort = (() => { const b = BUDEN.find((q) => q.id === 'b-eis')!; return { x: b.x, y: b.y, z: b.z }; })();
const abfahrt = RADRENNEN.find((q) => q.id === 'm-3')!;
const finale = RADSHOWS.find((q) => q.id === 'v-1')!;

export const RADGESCHICHTE: readonly Auftrag[] = [
  {
    id: 'k1', titel: 'Zwanzig Zoll', start: amBoden(-17, 12), xp: 120,
    stufen: [
      { art: 'reden', ziel: 'Sprich mit Tilda vor dem Rathaus', ort: tilda, zeilen: [t('Flo! Gut, dass du kommst. Hinter der Rathausuhr steht seit Jahren etwas herum. Das ist für dich.'), f('Ein Trial-Rad! Zwanzig Zoll. Und orange Bremsen!'), t('Damit springt man nicht von Dächern, Kind. Damit springt man hinauf. Aber nur mit Helm.')] },
      lerne('radeln', 70, 'Fahr eine Runde über den Markt', 'Linker Daumen: fahren. Loslassen oder zurückziehen: bremsen'),
      lerne('hopser', 2, 'Hüpf im Fahren', 'Halte den großen Knopf und lass los'),
      lerne('punkt', 3, 'Lande dreimal genau dort, wo du willst', 'Bleib stehen und halte den Knopf. Jetzt zielt der Stick, und der Ring zeigt, wo du landest'),
      lerne('hinauf', 2, 'Spring auf eine Kiste, Bank oder Mauer', 'Stell dich davor, halte den Knopf und schieb den Ring hinauf'),
      lerne('wheelie', 2, 'Fahr zwei Sekunden auf dem Hinterrad', 'Halte im Rollen WHEELIE. Steigt der Zeiger zu hoch, kurz loslassen'),
      lerne('trick', 1, 'Dreh einen Trick in der Luft', 'Spring hoch und tippe TRICK. Der Stick wählt, welcher'),
      { art: 'reden', ziel: 'Hör Tilda zu', zeilen: [t('Ordentlich. Ganz ordentlich.'), f('Was ist das für ein Buch da unter deinem Arm?'), t('Ach, das? Nur ein altes Gästebuch. Fahr zu Kolja auf den Burgplatz, der hat gerade Paletten übrig.')] },
    ],
  },
  {
    id: 'k2', titel: 'Koljas Paletten', start: neben('t-0', 2.6, -3), xp: 150,
    stufen: [
      { art: 'reden', ziel: 'Sprich mit Kolja am Burgplatz', ort: neben('t-0'), zeilen: [k('Tilda hat angerufen. Ich soll dir was hinstellen, was man nicht fahren kann. Bitte schön.'), f('Das kann man fahren.'), k('Dann die Regeln. Von Tor zu Tor. Jeder Fuß am Boden zählt einen Fehler, bei fünf ist Schluss. So steht es in Tildas Buch.')] },
      sektion('t-0', 'Fahr die Palettenparade'),
      { art: 'reden', ziel: 'Kolja staunt', zeilen: [k('Na so was. Weißt du, was hinten im Buch steht? „1978, alle Sektionen, null Fehler. T.“'), f('Alle? Ohne einen einzigen Fuß? Wer ist denn T.?'), k('Keine Ahnung. Aber ich baue dir den ganzen Parcours nach. Überall in der Stadt. Mein Chef denkt, das sind Baustellen.')] },
    ],
  },
  {
    id: 'k3', titel: 'Eis auf Rädern', start: amBoden(-124, 77), xp: 170,
    stufen: [
      { art: 'reden', ziel: 'Hilf Elli im Eiscafé', ort: eis, zeilen: [e('Ein Rad! Du bist meine Rettung. Drei Bestellungen, und draußen sind achtundzwanzig Grad.'), f('Im Oktober?'), e('Frag nicht. Fahr!')] },
      { art: 'hin', ziel: 'Erste Kugel: Schiller am Theaterplatz', ort: amBoden(-258, 12), nah: 6, frist: 26 },
      { art: 'hin', ziel: 'Zweite Kugel: zum Frauenplan', ort: amBoden(-48, 184), nah: 6, frist: 48 },
      { art: 'hin', ziel: 'Letzte Kugel: Rosi auf dem Markt', ort: amBoden(12, 11), nah: 6, frist: 34 },
      { art: 'reden', ziel: 'Juno hat etwas gefunden', zeilen: [j('Drei Kugeln, null geschmolzen. Ich hab mal im Stadtarchiv nach diesem T. gesucht.'), j('1978 gab es hier eine „Nacht der Räder“, mit Zuschauern auf allen Dächern. Danach nie wieder. Weißt du, warum?'), f('Warum?'), j('Weil sich keiner mehr getraut hat, gegen T. anzutreten.')] },
    ],
  },
  {
    id: 'k4', titel: 'Walzer und Trommel', start: denkmal, xp: 200,
    stufen: [
      { art: 'reden', ziel: 'Frag Goethe nach dem Gästebuch', ort: denkmal, zeilen: [g('Ein Gästebuch? Zeig her. „Null Fehler.“ Welch ein Vers! Kurz, kühn und unbescheiden.'), f('Sie waren 1978 nicht zufällig dabei?'), g('Junger Mann, ich bin Jahrgang 1749. Darsteller, aber immerhin. Zwei Sektionen musst du kennen: den Walzer am Frauenplan und die Trommeln vor der Musikhochschule.')] },
      sektion('t-1', 'Fahr den Kistenwalzer am Frauenplan'),
      sektion('t-3', 'Fahr den Trommelwirbel an der Musikhochschule'),
      { art: 'reden', ziel: 'Kolja meldet sich', zeilen: [k('Flo? Kolja hier. Komm zur Vorwerksgasse, wenn du schwindelfrei bist. Ich habe da etwas auf den Dächern verschraubt.')] },
    ],
  },
  {
    id: 'k5', titel: 'Über den Dächern', start: neben('l-0', 2, -3), xp: 230,
    stufen: [
      { art: 'reden', ziel: 'Triff Kolja am Bauaufzug', ort: neben('l-0', 2, 1.6), zeilen: [k('Stege von First zu First. Vier Häuser weit, und am Ende ein Sprungbrett. Das ist eigentlich für die Dachdecker.'), f('Die Dachdecker haben ein Sprungbrett?'), k('Seit gestern. Unten liegt das größte Kissen, das die Feuerwehr hatte. Der Aufzug bringt dich hoch.')] },
      sektion('l-0', 'Fahr die Vorwerkslinie bis ins Kissen'),
      { art: 'reden', ziel: 'Durchatmen', zeilen: [f('Ich bin gerade zehn Meter tief in ein Kissen gefahren.'), j('Hab ich gehört. Ganz Weimar hat das gehört.')] },
    ],
  },
  {
    id: 'k6', titel: 'Abfahrt am Horn', start: abfahrt.start, xp: 230,
    stufen: [
      { art: 'reden', ziel: 'Hör Juno zu', zeilen: [j('Letzte Seite im Buch: „Vom Horn bis zur Naturbrücke, 78 Sekunden.“ Das ist T.s Bestzeit.'), f('Dann fahren wir mal gegen 1978.')] },
      { art: 'ringe', ziel: 'Durch alle Ringe, bevor die Uhr abläuft', ringe: abfahrt.ringe, frist: 90 },
      { art: 'reden', ziel: 'Kurz verschnaufen', zeilen: [f('Geschafft! Aber die Steine hier unten hätten mich fast erwischt.'), j('Du, auf dem Theaterplatz hängen Lampions. Kolja hat Plakate geklebt: „Nacht der Räder“. Mit deinem Namen drauf.')] },
    ],
  },
  {
    id: 'k7', titel: 'Die Nacht der Räder', start: amBoden(-240, 14), xp: 500,
    stufen: [
      { art: 'hin', ziel: 'Fahr zum Theaterplatz', ort: amBoden(-262, 2), nah: 16 },
      { art: 'reden', ziel: 'Sprich mit Kolja', ort: amBoden(-262, 16), zeilen: [k('Alle sind da. Die Musikschule, die Dachdecker, sogar mein Chef. Eine Show brauchen sie, vierzig Sekunden, alles, was du hast.'), f('Und dann?'), k('Dann die Himmelsleiter. Höchstens zwei Füße, sagt das Buch.')] },
      { art: 'kuer', ziel: 'Zeig den Leuten eine Show', ort: finale.ort, dauer: KUER_LANG, marken: finale.marken },
      sektion('t-2', 'Fahr die Himmelsleiter mit höchstens zwei Füßen', 2),
      { art: 'reden', ziel: 'Tilda ist gekommen', ort: tilda, zeilen: [t('Zwei Füße weniger, und du hättest mich eingeholt.'), f('Dich? … T. wie Tilda!'), t('Einundfünfzig Jahre Uhren aufziehen, irgendwann braucht man ein Hobby. 1978 war ich schnell. Auf einem Klapprad.'), t('Danach wollte keiner mehr gegen mich fahren. Weißt du, wie langweilig das ist? Fünfzig Jahre hab ich auf jemanden gewartet.')], wahl: [{ text: 'Dann fahren wir jetzt zusammen.', antwort: t('Aber nicht weinen, wenn ich gewinne. Hier, nimm mein altes Rad. Ich hab mir längst ein neues bestellt.') }, { text: 'Revanche? Nächstes Jahr, gleiche Zeit?', antwort: t('Abgemacht. Und damit du üben kannst: Nimm mein altes Rad. Es kennt den Weg.') }] },
    ],
    danach: [j('Seitdem ist die Nacht der Räder jedes Jahr. Tilda hat bisher jedes Mal gewonnen.'), j('Und im Gästebuch ist noch Platz: acht Sektionen, null Fehler. Schreib dich ein, Flo.')],
  },
];
export const radrennauftrag = (r: Rennen): Auftrag => ({ id: r.id, titel: r.name, start: r.start, xp: 40, stufen: [{ art: 'ringe', ziel: 'Durch alle Ringe!', ringe: r.ringe, frist: Math.round(r.gold * 1.7) }] });
export const showauftrag = (q: Kuerplatz): Auftrag => ({ id: q.id, titel: q.name, start: q.ort, xp: 30, stufen: [{ art: 'kuer', ziel: 'Sammle Punkte mit Tricks, Rampen und Hinterrad', ort: q.ort, dauer: KUER_LANG, marken: q.marken }] });
