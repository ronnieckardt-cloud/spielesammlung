import { sagt, type Auftrag } from './auftrag';
import { amBoden, aufDach, dachNahe, strecke, type Ort } from './orte';
import { WACHE } from './personen';
import { first } from './dinge';
import { haus } from './stadt';

/**
 * Die Fälle der Kommissarin — rein. Eigene Aufträge neben der Geschichte, und die einzigen, in denen gerauft wird. Man kann sie von Anfang
 * an spielen, so oft man mag.
 */
export type Fall = { id: string; name: string; text: string; auftrag: Auftrag };
const [f, j, b, w] = [sagt('Flo'), sagt('Juno'), sagt('Brandt'), sagt('Wieland')];
const dach = (x: number, z: number, mind = 90) => aufDach(dachNahe(x, z, mind));
const oben = (name: string, dx = 0, dz = 0): Ort => { const h = haus(name); return { x: h.x + dx, y: first(h), z: h.z + dz }; };
/** Wo die Banden stehen: ein Hof am Herderplatz und zwei Plätze in Weimar-West. */
export const REVIERE = { herder: amBoden(-74, -188), west: amBoden(-660, -184), block: amBoden(-691, -369) } as const;

export const FAELLE: readonly Fall[] = [
  {
    id: 'f-kunstraub', name: 'Kunstraub im Schloss', text: 'Ein Gemälde ist weg. Spuren suchen, Bande stellen, Verfolgung über die Dächer',
    auftrag: {
      id: 'f-kunstraub', titel: 'Kunstraub im Schloss', start: WACHE, xp: 260,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit den Kommissaren am Schloss', ort: WACHE, zeilen: [b('Du bist der Junge von den Dächern. Brandt, Kripo Weimar. Das ist mein Kollege Wieland.'), w('Wie der Dichter. Nicht verwandt. Leider auch nicht reich.'), b('Heute Nacht ist aus dem Schlossmuseum „Der blaue Löwe“ verschwunden. Die Diebe sind übers Dach raus.'), w('Ich wollte hinterher. Dann habe ich das Dach gesehen.'), f('Ich mach das.'), b('Such nach blauer Farbe. Das Bild ist frisch restauriert, es tropft noch.')] },
        { art: 'suchen', ziel: 'Such die drei blauen Farbspuren', orte: [oben('Stadtschloss'), dach(30, -110), dach(-20, -120)] },
        { art: 'reden', ziel: 'Juno hat etwas gehört', zeilen: [f('Überall Blau. Die Spur führt zur Herderkirche.'), j('Ich höre da Stimmen. Vier, fünf Leute, Trainingsanzüge, dicke Goldketten. Sie streiten, wer das Bild tragen muss.'), j('Pass auf dich auf! Wenn einer ausholt, spring weg. Danach stehen sie offen da.')] },
        { art: 'rauferei', ziel: 'Stell die Bande am Herderplatz', ort: REVIERE.herder, truppen: [['gangster', 'gangster'], ['gangster', 'glatze', 'gangster']] },
        { art: 'reden', ziel: 'Hör zu, was sie sagen', zeilen: [f('So. Und jetzt: Wo ist das Bild?'), sagt('Gangster')('Hat der Chef! Der hat sich Federsohlen gebaut, wie deine. Der ist längst auf dem Dach!'), w('Wieland hier. Die fünf nehmen wir mit. Ich hoffe, sie passen alle in den Dienstwagen.')] },
        { art: 'jagd', wer: 'gangster', ziel: 'Hinterher! Hol den Dieb ein', weg: strecke([[-66, -110], [-130, -150], [-180, -110], [-240, -140], [-200, -60], [-120, -40]]), tempo: 9 },
        { art: 'reden', ziel: 'Der Dieb verrät etwas', zeilen: [f('Hab dich! Und … das ist ja nur der Rahmen!'), sagt('Gangster')('Das Bild ist in Weimar-West. Bei den anderen. Mehr sag ich nicht. Aua, meine Sohlen.'), j('Weimar-West! Das ist ein Stück. Nimm den Bus, der fährt dich umsonst hin.')] },
        { art: 'hin', ziel: 'Auf nach Weimar-West', ort: REVIERE.west, nah: 26 },
        { art: 'rauferei', ziel: 'Räum den Hof auf', ort: REVIERE.west, truppen: [['gangster', 'hund', 'gangster'], ['glatze', 'gangster', 'hund', 'gangster']] },
        { art: 'rauferei', ziel: 'Da hinten steht der Rest', ort: REVIERE.block, truppen: [['gangster', 'glatze', 'gangster', 'glatze', 'gangster']] },
        { art: 'reden', ziel: 'Nimm das Bild', zeilen: [f('Da lehnt es. Zwischen zwei Mülltonnen. Ein blauer Löwe, und er grinst.'), b('Fass es am Rand an! Und bring es zurück, bevor das Museum aufmacht.')] },
        { art: 'hin', ziel: 'Bring den blauen Löwen zurück ins Schloss', ort: WACHE, nah: 5, traegt: 'bild' },
        { art: 'reden', ziel: 'Übergib das Bild', ort: WACHE, zeilen: [b('Tatsächlich. Kein Kratzer.'), w('Auf der Wache sitzen fünfzehn Leute und behaupten, sie seien gestolpert.'), f('Sind sie auch. Ein bisschen.'), w('Über denselben Jungen. Fünfzehnmal.'), b('Offiziell haben wir nichts gesehen. Inoffiziell: Hier, der Finderlohn. Und bleib in der Nähe, Weimar ist gerade unruhig.')] },
      ],
    },
  },
];
export const fall = (id: string) => FAELLE.find((q) => q.id === id);
