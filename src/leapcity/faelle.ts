import { sagt, type Auftrag } from './auftrag';
import { amBoden, aufDach, dachNahe, strecke, type Ort } from './orte';
import { WACHE, WACHE_FRAUENPLAN } from './personen';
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
/** Wo die Banden stehen: am Herderplatz, zweimal in Weimar-West, in der Gerberstraße und hinter dem Atrium. */
export const REVIERE = { herder: amBoden(-74, -188), west: amBoden(-660, -184), block: amBoden(-691, -369), gerber: amBoden(123, -323), atrium: amBoden(-45, -425) } as const;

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
  {
    id: 'f-juno', name: 'Der geklaute Kopf', text: 'Goethes liebste Göttin ist verschwunden. Punks, Flaschen und eine Verfolgung durch die Nordstadt',
    auftrag: {
      id: 'f-juno', titel: 'Der geklaute Kopf', start: WACHE_FRAUENPLAN, xp: 280,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit den Kommissaren am Frauenplan', ort: WACHE_FRAUENPLAN, zeilen: [w('Juno hat den Kopf verloren.'), j('Wie bitte?!'), w('Nicht du. Der riesige Gipskopf aus Goethes Wohnhaus. Juno, eine römische Göttin. Goethe war so stolz auf sie, dass ein ganzes Zimmer nach ihr heißt.'), b('Heute früh war das Zimmer leer. Zeugen haben bunte Haare gesehen. Sehr bunte.'), b('In der Gerberstraße wohnen ein paar Punks. Geh hin und frag nett.'), w('Sie werfen mit Flaschen. Frag nett und spring.')] },
        { art: 'hin', ziel: 'Geh in die Gerberstraße', ort: REVIERE.gerber, nah: 24 },
        { art: 'rauferei', ziel: 'Frag nett. Und spring, wenn Flaschen fliegen', ort: REVIERE.gerber, truppen: [['punk', 'punk'], ['punk', 'autonom', 'punk']] },
        { art: 'reden', ziel: 'Hör zu, was sie sagen', zeilen: [sagt('Punk')('Is ja gut! Wir wollten ihr nur eine Frisur verpassen. Einen Iro. Stand ihr!'), f('Und wo ist sie jetzt?'), sagt('Punk')('Geklaut! Von so Leuten ganz in Schwarz. Die reden nie. Voll unheimlich.'), j('Da rennt einer! Auf dem Dach, mit etwas Großem unterm Arm!')] },
        { art: 'jagd', wer: 'autonom', ziel: 'Hol den Schwarzen auf dem Dach ein', weg: strecke([[110, -270], [60, -230], [20, -170], [-40, -150], [-100, -170], [-180, -120]]), tempo: 9.4 },
        { art: 'reden', ziel: 'Schau nach, was er verloren hat', zeilen: [f('Mist, das war nur sein Rucksack. Aber hier steckt ein Zettel: „Übergabe hinterm Atrium. Nicht reden.“'), j('Das Atrium ist das große Einkaufshaus im Norden. Los!')] },
        { art: 'hin', ziel: 'Schleich dich hinter das Atrium', ort: REVIERE.atrium, nah: 24 },
        { art: 'rauferei', ziel: 'Stör die Übergabe', ort: REVIERE.atrium, truppen: [['autonom', 'autonom', 'autonom'], ['autonom', 'glatze', 'hund', 'autonom'], ['glatze', 'autonom', 'punk', 'autonom']] },
        { art: 'reden', ziel: 'Nimm den Kopf', zeilen: [f('Da bist du ja. Mit einem grünen Iro aus Filz.'), w('Lass ihn dran.'), b('Nimm ihn ab.'), w('Schade.')] },
        { art: 'hin', ziel: 'Trag Juno zurück zum Frauenplan', ort: WACHE_FRAUENPLAN, nah: 5, traegt: 'kopf' },
        { art: 'reden', ziel: 'Übergib den Kopf', ort: WACHE_FRAUENPLAN, zeilen: [b('Heil. Kein Riss, nur ein bisschen grüner Filz hinterm Ohr.'), w('Das Museum will wissen, wer es war. Ich habe geschrieben: Kunstfreunde.'), j('Ich finde übrigens, sie sieht mir ähnlich.'), w('Sie sagt auch weniger.')] },
      ],
    },
  },
];
export const fall = (id: string) => FAELLE.find((q) => q.id === id);
