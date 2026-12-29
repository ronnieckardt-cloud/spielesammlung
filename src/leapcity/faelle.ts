import { sagt, type Auftrag } from './auftrag';
import { amBoden, aufDach, dachNahe, strecke, type Ort } from './orte';
import { WACHE, WACHE_FRAUENPLAN } from './personen';
import { BOLZPLATZ, first } from './dinge';
import { DRUCK, TRESEN, UHR, WASCHKUECHE, gb } from './hausmission';
import { haus } from './stadt';
import { KASSE, THEATER } from './bauplaene';
import { imRaum } from './raeume';

/**
 * Die Fälle der Kommissarin — rein. Eigene Aufträge neben der Geschichte, und die einzigen, in denen gerauft wird. Man kann sie von Anfang
 * an spielen, so oft man mag.
 */
export type Fall = { id: string; name: string; text: string; auftrag: Auftrag };
const [f, j, b, w] = [sagt('Flo'), sagt('Juno'), sagt('Brandt'), sagt('Wieland')];
const dach = (x: number, z: number, mind = 90) => aufDach(dachNahe(x, z, mind));
const oben = (name: string, dx = 0, dz = 0): Ort => { const h = haus(name); return { x: h.x + dx, y: first(h), z: h.z + dz }; };
const [m, t] = [sagt('Mika'), sagt('Tilda')];
const grill = amBoden(-638, -230);
const [aa, ps, sch] = [sagt('Anna Amalia'), sagt('Psst'), sagt('Kapuze')];
const BUECHER = amBoden(92, 36);
const RATHAUS = amBoden(-50, -35);
const [ro, ne, bl, ga, t2] = [sagt('Rosi'), sagt('Nele'), sagt('Blüte'), sagt('Gangster'), sagt('Tim')];
/** Am Rand des Marktes, wo Rosi mit ihrer Kasse steht. */
const KASSENSTURZ = amBoden(31, 0);
const [g, ni, til] = [sagt('Goethe'), sagt('Niemand'), sagt('Tilda')];
const MARKT = amBoden(25, 15);
const GOETHES = amBoden(60, 105);
const [li, VORPLATZ] = [sagt('Liszt'), amBoden(-288, -20)];
/** Mitten auf dem Theaterplatz, derselbe Platz wie bei Tims Einsatz dort. */
const DENKMAL = amBoden(-268, 0);
const THEATERKASSE = imRaum('theater', 7.6, 0, KASSE.z);
/** Wo die Banden stehen: am Herderplatz, viermal in Weimar-West, zweimal an der Gerberstraße, hinter dem Atrium, vor der geklauten Bühne, im Park und vor der Orangerie. */
export const REVIERE = { herder: amBoden(-74, -188), west: amBoden(-660, -184), block: amBoden(-691, -369), gerber: amBoden(123, -323), atrium: amBoden(-45, -425), bolzplatz: amBoden(BOLZPLATZ.x, BOLZPLATZ.z), hinterhof: amBoden(-642, -420), hof: amBoden(130, -285), buehne: amBoden(92, -431), park: amBoden(142, 162), orangerie: amBoden(-4, 724), halle: amBoden(-485, 55), wiese: amBoden(255, 95) } as const;

/** Rings um die Orangerie: Hier fängt das Schleichen an, und da stehen die, die lauschen. */
const SCHLEICHWEG = amBoden(-4, 752);
export const LAUSCHER: readonly Ort[] = [amBoden(-12, 728), amBoden(5, 718), amBoden(-11, 705), amBoden(6, 697)];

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
        { art: 'jagd', wer: 'autonom', ziel: 'Hol den mit der Kapuze auf dem Dach ein', weg: strecke([[110, -270], [60, -230], [20, -170], [-40, -150], [-100, -170], [-180, -120]]), tempo: 9.4 },
        { art: 'reden', ziel: 'Schau nach, was er verloren hat', zeilen: [f('Mist, das war nur sein Rucksack. Aber hier steckt ein Zettel: „Übergabe hinterm Atrium. Nicht reden.“'), j('Das Atrium ist das große Einkaufshaus im Norden. Los!')] },
        { art: 'hin', ziel: 'Schleich dich hinter das Atrium', ort: REVIERE.atrium, nah: 24 },
        { art: 'rauferei', ziel: 'Stör die Übergabe', ort: REVIERE.atrium, truppen: [['autonom', 'autonom', 'autonom'], ['autonom', 'glatze', 'hund', 'autonom'], ['glatze', 'autonom', 'punk', 'autonom']] },
        { art: 'reden', ziel: 'Nimm den Kopf', zeilen: [f('Da bist du ja. Mit einem grünen Iro aus Filz.'), w('Lass ihn dran.'), b('Nimm ihn ab.'), w('Schade.')] },
        { art: 'hin', ziel: 'Trag Juno zurück zum Frauenplan', ort: WACHE_FRAUENPLAN, nah: 5, traegt: 'kopf' },
        { art: 'reden', ziel: 'Übergib den Kopf', ort: WACHE_FRAUENPLAN, zeilen: [b('Heil. Kein Riss, nur ein bisschen grüner Filz hinterm Ohr.'), w('Das Museum will wissen, wer es war. Ich habe geschrieben: Kunstfreunde.'), j('Ich finde übrigens, sie sieht mir ähnlich.'), w('Sie sagt auch weniger.')] },
      ],
    },
  },
  {
    id: 'f-bolzplatz', name: 'Der Platz gehört allen', text: 'Die Glatzen haben den Bolzplatz in Weimar-West besetzt. Bälle, Pokal und ein Chef, der rennt wie ein Stier',
    auftrag: {
      id: 'f-bolzplatz', titel: 'Der Platz gehört allen', start: amBoden(-625, -174), xp: 300,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit Mika in Weimar-West', ort: amBoden(-625, -174), zeilen: [m('Flo! Gut, dass du da bist. Ich wohne hier um die Ecke.'), m('Heute sollte das Hofturnier sein, wie jedes Jahr. Und dann standen die da. Glatzen, Stiefel, zwei Hunde.'), m('Sie sagen, der Platz gehört jetzt ihnen. Und mitspielen darf nur, wer so aussieht wie sie.'), f('Das haben die doch gar nicht zu bestimmen.'), m('Eben. Die Bälle und den Pokal haben sie auch.'), j('Zuerst die Hunde. Die sind nicht böse, nur hungrig. Am Grill nebenan riecht es gut …')] },
        { art: 'hin', ziel: 'Hol Bratwürste am Grill', ort: grill, nah: 5 },
        { art: 'hin', ziel: 'Bring die Würste zum Bolzplatz, solange sie duften', ort: REVIERE.bolzplatz, nah: 17, frist: 50, traegt: 'wurst' },
        { art: 'reden', ziel: 'Lock die Hunde weg', zeilen: [f('Na, ihr zwei? Schaut mal. Mit Senf.'), j('Sie wedeln! Einer hat sich schon auf den Rücken gelegt.'), sagt('Glatze')('He! Rambo! Bei Fuß! … Rambo?'), f('Der heißt jetzt Wurst. Und der Platz gehört allen.')] },
        { art: 'rauferei', ziel: 'Hol den Bolzplatz zurück', ort: REVIERE.bolzplatz, truppen: [['glatze', 'glatze'], ['glatze', 'gangster', 'glatze']] },
        { art: 'reden', ziel: 'Frag nach den Bällen', zeilen: [f('Wo sind die Bälle?'), sagt('Glatze')('Auf den Dächern. Wir … treffen das Tor nicht so gut.'), f('Und der Pokal?'), sagt('Glatze')('Den hat der Chef mit aufs Hochhaus genommen. Er schaut ihn gern an. Hat selbst nie einen gewonnen.')] },
        { art: 'suchen', ziel: 'Hol die drei Bälle von den Dächern', orte: [dach(-627, -121), dach(-667, -84), dach(-706, -121)] },
        { art: 'hin', ziel: 'Klettere aufs Hochhaus', ort: oben('Hochhaus West'), nah: 8 },
        { art: 'reden', ziel: 'Schau dich auf dem Dach um', zeilen: [f('Der Pokal! Er steht einfach da, auf einem Campingstuhl.'), j('Flo, schau mal nach unten. In den Hinterhof. Der Große da winkt.'), f('Der winkt nicht. Der ballt die Faust.'), j('Wenn der losrennt, dann nur geradeaus. Spring zur Seite. Danach ist ihm schwindlig, und du bist dran.')] },
        { art: 'rauferei', ziel: 'Stell den Chef im Hinterhof', ort: REVIERE.hinterhof, truppen: [['glatze', 'glatze'], ['chef', 'glatze']] },
        { art: 'reden', ziel: 'Hör zu, was der Chef sagt', zeilen: [sagt('Chef')('Uff. Bin ich gegen ein Haus gelaufen?'), f('Fast. Warum macht ihr das?'), sagt('Chef')('Weil … ich wollte auch mal wo der Erste sein.'), f('Dann üb Elfmeter. Leute wegschicken ist kein Sport.')] },
        { art: 'hin', ziel: 'Bring den Pokal zurück auf den Bolzplatz', ort: REVIERE.bolzplatz, nah: 5, traegt: 'pokal' },
        { art: 'reden', ziel: 'Übergib den Pokal', ort: REVIERE.bolzplatz, zeilen: [m('Du hast ihn! Und alle drei Bälle!'), w('Wieland hier, Kripo. Wir haben fünf Herren mit Beulen aufgesammelt. Einer fragt, ob er mitspielen darf.'), m('Kennt er die Regel?'), sagt('Glatze')('Äh. Welche?'), m('Hier spielt jeder mit. Wirklich jeder.'), sagt('Glatze')('… Okay.'), m('Gut. Dann gehst du ins Tor.')] },
      ],
    },
  },
  {
    id: 'f-dosen', name: 'Dreieinhalb Dosen', text: 'Die Rathausglocke ist stumm. Eine Punkband klaut sich ihre Bühne zusammen, und der Sänger macht Wellen',
    auftrag: {
      id: 'f-dosen', titel: 'Dreieinhalb Dosen', start: RATHAUS, xp: 300,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit Tilda und den Kommissaren hinter dem Rathaus', ort: RATHAUS, zeilen: [t('Hör mal, Kind.'), f('Ich hör nichts.'), t('Eben! Es ist volle Stunde. Jemand hat den Klöppel aus der Rathausglocke geschraubt.'), b('Dazu fehlen: eine Pauke aus dem Theater, sechs Lautsprecher und ein lila Bettlaken.'), w('Das Bettlaken war meins.'), b('Quer über die Dächer liegt ein Kabel, das gestern noch nicht da war. Folg ihm.')] },
        { art: 'ringe', ziel: 'Folge dem Kabel über die Dächer', ringe: strecke([[10, -40], [30, -110], [60, -200], [105, -262]], 34) },
        { art: 'reden', ziel: 'Hör mal genau hin', zeilen: [f('Das Kabel geht in den Hof hinterm bunten Haus. Und da macht einer Krach.'), j('Das ist Musik, Flo.'), f('Bist du sicher?'), j('Nein.')] },
        { art: 'rauferei', ziel: 'Frag die Punks im Hof nach dem Klöppel', ort: REVIERE.hof, truppen: [['punk', 'punk'], ['punk', 'punk', 'punk']] },
        { art: 'reden', ziel: 'Hör zu, was sie sagen', zeilen: [sagt('Punk')('Stopp, stopp! Meine Haare! Wir sind eine Band. „Dreieinhalb Dosen“.'), f('Ihr seid zu fünft.'), sagt('Punk')('Mathe war nie so unser Ding. Heute ist unser erstes Konzert!'), f('Und der Klöppel?'), sagt('Punk')('Den hat der Trommler. Der übt damit. Der ist gerade … oh. Weg.')] },
        { art: 'jagd', wer: 'punk', ziel: 'Hol den Trommler ein', weg: strecke([[100, -262], [60, -200], [30, -150], [-20, -170], [-70, -150], [-120, -170]]), tempo: 9.2 },
        { art: 'reden', ziel: 'Nimm ihm den Klöppel ab', zeilen: [f('Hab dich! Und das ist … eine Salami?'), sagt('Punk')('Der Klöppel ist schon auf der Bühne! Hinterm Atrium. Um acht geht’s los. Volle Lautstärke!'), j('Sechs Lautsprecher, Flo. Da wackeln in der ganzen Stadt die Fenster. Zieh die Stecker!')] },
        { art: 'suchen', ziel: 'Zieh die drei Stecker rings um die Bühne', orte: [amBoden(60, -425), amBoden(95, -458), amBoden(125, -438)], frist: 26 },
        { art: 'reden', ziel: 'Achtung, da kommt jemand', zeilen: [sagt('Zoff')('WER HAT DEN STROM AUSGEMACHT?!'), f('Ich.'), sagt('Zoff')('Egal! Ich bin Zoff. Ich bin auch ohne Strom laut!'), j('Seine Wellen rollen über den Boden. Spring drüber, dann ran an ihn!')] },
        { art: 'rauferei', ziel: 'Stell Zoff vor seiner Bühne', ort: REVIERE.buehne, truppen: [['punk', 'autonom', 'punk'], ['zoff', 'punk', 'punk']] },
        { art: 'reden', ziel: 'Setz dich kurz dazu', zeilen: [sagt('Zoff')('Zwölfmal haben wir gefragt, ob wir irgendwo spielen dürfen. Zwölfmal: Nein, zu laut.'), f('Und dann klaut ihr und werft mit Flaschen?'), sagt('Zoff')('Na ja. Wenn man das so sagt, klingt es blöd.'), f('Klingt es. Gib mir den Klöppel. Und dann fragen wir ein dreizehntes Mal.')] },
        { art: 'hin', ziel: 'Bring den Klöppel zurück zum Rathaus, bevor es acht schlagen soll', ort: RATHAUS, nah: 6, frist: 85, traegt: 'kloeppel' },
        { art: 'reden', ziel: 'Übergib den Klöppel', ort: RATHAUS, zeilen: [t('Da ist er ja! Verbeult. Was haben die damit gemacht?'), f('Schlagzeug gespielt. Tilda, dürfen die mal am Markt auftreten? Mit eigenen Sachen?'), t('Von drei bis vier. Danach muss ich die Uhr aufziehen, und dazu brauche ich Ruhe.'), b('Wenn alles zurückgebracht ist. Alles.'), w('Das Bettlaken können sie behalten. Steht ihnen besser als mir.'), j('Und wer spielt mit dem halben?'), w('Ich habe mal Triangel gelernt.')] },
      ],
    },
  },
  {
    id: 'f-psst', name: 'Über allen Gipfeln', text: 'Goethes leisestes Gedicht ist weg. Rätselzettel, Schleichen und ein Dieb, dem alles zu laut ist',
    auftrag: {
      id: 'f-psst', titel: 'Über allen Gipfeln', start: BUECHER, xp: 320,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit den Kommissaren vor der Bibliothek', ort: BUECHER, zeilen: [b('Leise, Flo. Aus der Bibliothek fehlt eine Mappe. Darin liegt eine alte Abschrift von Goethes berühmtestem Gedicht.'), f('Ist das so lang wie der Zauberlehrling?'), w('Acht Zeilen. Eine davon hat nur zwei Wörter.'), b('Und nicht nur das. In der ganzen Stadt fehlen Fahrradklingeln, Wecker und Rosis Kochlöffel.'), w('Alles, was Krach macht. Meine Trillerpfeife auch.'), b('Der Dieb hat Zettel verloren, als er über die Dächer ist. Such sie.')] },
        { art: 'suchen', ziel: 'Such die drei Zettel auf den Dächern', orte: [dach(60, 10), dach(30, 70), dach(80, 100)] },
        { art: 'reden', ziel: 'Lies die Zettel', zeilen: [f('Auf dem ersten steht: „Über allen Gipfeln ist Ruh.“ Auf dem zweiten: „Zu laut!!!“ Mit drei Ausrufezeichen.'), f('Und auf dem dritten: „Treffen im Park. Mund halten.“'), j('Da stehen wirklich welche. Ganz in Schwarz. Sie spielen Karten, aber keiner sagt ein Wort.')] },
        { art: 'rauferei', ziel: 'Stör die stille Runde im Park', ort: REVIERE.park, truppen: [['autonom', 'autonom'], ['autonom', 'autonom', 'hund', 'autonom']] },
        { art: 'reden', ziel: 'Frag, wo die Mappe ist', zeilen: [f('Wo ist die Mappe?'), sch('…'), f('Du darfst ruhig reden.'), sch('… (Er schreibt etwas auf einen Zettel.)'), f('„In allen Wipfeln spürest du kaum einen Hauch.“ Toll. Noch ein Rätsel.'), j('Wipfel sind die Spitzen von Bäumen. Und im Süden steht ein Haus, das nach Bäumen heißt. Nach ziemlich hohen!')] },
        { art: 'hin', ziel: '„In allen Wipfeln …“ Welches Haus heißt nach hohen Bäumen?', ort: oben('Haus Hohe Pappeln'), nah: 8, raet: 45 },
        { art: 'reden', ziel: 'Schau dich vom Dach aus um', zeilen: [f('Haus Hohe Pappeln! Und hier klebt der nächste Zettel: „Die Vögelein schweigen im Walde.“'), j('Hör mal. Hier singt wirklich kein Vogel.'), f('Weil im Süden einer mit Ohrenschützern steht und sie verscheucht. Hinter Schloss Belvedere, bei den Orangenbäumen.'), j('Die Orangerie! Da stehen Wachen, und die lauschen. Du musst schleichen. Langsam gehen, nicht rennen. Oder du nimmst die Dächer.')] },
        { art: 'hin', ziel: 'Auf zur Orangerie von Belvedere', ort: SCHLEICHWEG, nah: 7 },
        { art: 'schleichen', ziel: 'Schleich dich zur Kiste in der Orangerie', von: SCHLEICHWEG, ort: amBoden(-2, 686), nah: 2.6, lauscher: LAUSCHER },
        { art: 'reden', ziel: 'Mach die Kiste auf', zeilen: [f('Geschafft. So. Ganz leise den Deckel auf …'), f('Klingeln. Hunderte Fahrradklingeln. Und ganz unten die Mappe.'), j('Flo. Nicht. Anstoßen.'), f('KLING!'), ps('Wer … macht … hier … KRACH?'), j('Er flüstert sogar, wenn er schreit! Pass auf: Er verschwindet in einer Wolke und steht plötzlich neben dir. Spring sofort weg!')] },
        { art: 'rauferei', ziel: 'Stell Psst vor der Orangerie', ort: REVIERE.orangerie, truppen: [['autonom', 'autonom', 'autonom'], ['psst', 'autonom', 'autonom']] },
        { art: 'reden', ziel: 'Hör zu, was er flüstert', zeilen: [ps('Ich wollte doch nur, dass es einmal still ist.'), f('Und deshalb klaust du der ganzen Stadt die Klingeln?'), ps('Ich wohne über einer Punkband.'), f('… Oh.'), ps('Dreieinhalb Dosen. Jede Nacht. Dann las ich das Gedicht: Über allen Gipfeln ist Ruh. Und ich dachte: Da will ich hin.'), f('Ich kenne einen Ort, da ist es immer still. Aber die Mappe kommt mit, und die Klingeln gehen zurück. Alle.')] },
        { art: 'hin', ziel: 'Bring die Mappe in den Saal der Bibliothek', ort: TRESEN, nah: 3.5, traegt: 'mappe' },
        { art: 'reden', ziel: 'Übergib die Mappe', ort: TRESEN, zeilen: [aa('Da ist sie ja! Goethe schrieb das Gedicht 1780 mit Bleistift an die Wand einer Holzhütte, auf einem Berg bei Ilmenau.'), f('An die Wand? Hat er Ärger bekommen?'), aa('Er war Minister. Da traut sich keiner. Hör zu, so geht es aus:'), aa('„Die Vögelein schweigen im Walde. Warte nur, balde ruhest du auch.“'), f('Das ist schön. Und wirklich leise.'), aa('Der Herr mit den Ohrenschützern hat gefragt, ob er hier Bücher sortieren darf. Unter Aufsicht. Er war glücklich.'), w('(flüstert) Bekomme ich jetzt meine Trillerpfeife wieder?'), aa('Psst!')] },
      ],
    },
  },
  {
    id: 'f-karten', name: 'Falsche Karten', text: 'Hundert Leute, ein Platz: Jemand verkauft gefälschte Theaterkarten. Prüfen, suchen, Verfolgung, und am Ende geht der Vorhang auf',
    auftrag: {
      id: 'f-karten', titel: 'Falsche Karten', start: VORPLATZ, xp: 340,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit den Kommissaren vor dem Theater', ort: VORPLATZ, zeilen: [b('Flo, heute Abend ist Premiere. Und hundert Leute haben eine Karte für Reihe eins, Platz sieben.'), w('Ich auch. Hat mich vierzig Taler gekostet.'), f('Die ist mit Buntstift gemalt.'), w('Ich dachte, das ist Kunst.'), b('Jemand verkauft Fälschungen. Alte Leute, Familien mit Kindern, alle reingefallen. Geh zu Liszt ins Foyer, er hat eine echte.')] },
        { art: 'reden', ziel: 'Lass dir im Foyer eine echte Karte zeigen', ort: THEATERKASSE, zeilen: [li('Eine echte Karte? Bitte: goldener Rand, und wenn man sie ins Licht hält, sieht man eine kleine Note.'), f('Und die Falschen?'), li('Riechen nach Bratfett! Und noch etwas: Aus unserem Haus fehlen Stempel und Goldfarbe. Der Täter war hier drin.'), f('Dann hat er vielleicht etwas verloren.')] },
        { art: 'hin', ziel: '„Ich bin voller Kleider und gehe niemals aus.“ Dort fehlte der Stempel', ort: imRaum('theater', -14.4, THEATER.buehne, -14.8), nah: 2.4, raet: 35 },
        { art: 'reden', ziel: 'Schau dich zwischen den Kostümen um', zeilen: [f('Goldene Fußspuren. Größe sechsundvierzig, dicke Sohle.'), j('Und hier hängt ein Faden von einer Trainingsjacke. Die Spur geht aufs Dach!'), f('Natürlich geht sie aufs Dach.')] },
        { art: 'suchen', ziel: 'Sammle die gefälschten Karten auf den Dächern ein', orte: [dach(-240, 46), dach(-200, 80), dach(-215, -60)] },
        { art: 'reden', ziel: 'Sieh dir die Karten genau an', zeilen: [f('Reihe eins, Platz sieben. Reihe eins, Platz sieben. Reihe eins, Platz … achtundsiebzig?'), j('Auf der Rückseite steht: „Verkauf um sechs am Denkmal.“ Das ist gleich!'), f('Dann kaufe ich mal eine.')] },
        { art: 'rauferei', ziel: 'Stell die Fälscher am Denkmal', ort: DENKMAL, truppen: [['gangster', 'gangster'], ['gangster', 'punk', 'gangster'], ['glatze', 'gangster', 'hund', 'gangster']] },
        { art: 'reden', ziel: 'Hör zu, was sie sagen', zeilen: [sagt('Gangster')('Schon gut! Wir verkaufen nur. Das Geld hat Gustav, der Maler.'), f('Der mit den Buntstiften?'), sagt('Gangster')('Der wollte mal auf die Kunstschule. Jetzt malt er eben Karten. Da oben rennt er!')] },
        { art: 'jagd', wer: 'gangster', ziel: 'Hol Gustav mit der Kasse ein', weg: strecke([[-180, -120], [-100, -170], [-40, -150], [20, -170], [60, -230]]), tempo: 9.4 },
        { art: 'reden', ziel: 'Rede mit Gustav', zeilen: [sagt('Gangster')('Okay, okay! Hier ist das Geld. Alles. Ich hab nur eine Bratwurst davon gekauft.'), f('Daher das Bratfett. Sag mal … der Löwe auf der Karte ist richtig gut.'), sagt('Gangster')('Echt? Findet sonst keiner.'), f('Die suchen im Theater jemanden für die Kulissen. Aber zuerst gibst du den Leuten ihr Geld zurück. Jedem.')] },
        { art: 'hin', ziel: 'Bring das Geld zum Theater, bevor die Vorstellung beginnt', ort: amBoden(-296, 0), nah: 6, frist: 75, traegt: 'mappe' },
        { art: 'hin', ziel: 'Hinein ins Foyer, zur Kasse', ort: THEATERKASSE, nah: 3, traegt: 'mappe' },
        { art: 'reden', ziel: 'Gib Liszt das Geld für die Leute', ort: THEATERKASSE, zeilen: [li('Alle bekommen ihr Geld zurück. Und weil wir noch Platz haben, auch eine echte Karte!'), w('Auch ich?'), li('Reihe eins, Platz sieben. Diesmal wirklich.'), b('Gustav streicht morgen früh die neue Kulisse. Unter Aufsicht. Ein Schloss mit Löwe.'), f('Und ich?'), li('Du sitzt neben dem Kommissar. Weck ihn, falls er schnarcht.'), w('Ich schnarche nicht. Ich genieße laut.')] },
      ],
    },
  },
  {
    id: 'f-niemand', name: 'Niemand war’s', text: 'Die goldene Feder ist weg, und alle Zeugen sagen: Das war Niemand. Befragen, kombinieren und einer, der dreimal dasteht',
    auftrag: {
      id: 'f-niemand', titel: 'Niemand war’s', start: MARKT, xp: 360,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit den Kommissaren auf dem Markt', ort: MARKT, zeilen: [b('Heute Abend ist hier der große Dichterwettstreit. Der erste Preis ist eine goldene Feder. War eine goldene Feder.'), f('Geklaut?'), b('Vor sieben Zeugen. Ich habe jeden gefragt: Wer war das?'), w('Und alle haben dasselbe gesagt: Niemand.'), f('Vielleicht heißt der so.'), b('Flo. Kein Mensch heißt Niemand.'), w('Ich habe es trotzdem aufgeschrieben. Siebenmal.'), b('Er ist über die Dächer und hat dabei lauter seltsames Zeug verloren. Sieh nach.')] },
        { art: 'suchen', ziel: 'Such auf den Dächern, was er verloren hat', orte: [dach(10, 50), dach(-20, 30), dach(50, 40)] },
        { art: 'reden', ziel: 'Sieh dir die Sachen an', zeilen: [f('Eine graue Perücke mit Zopf. Ein Kissen zum Umschnallen. Und eine Nase.'), j('Eine echte?!'), f('Aus Pappe. Wer trägt denn so was?'), j('Zopf, Bauch, große Nase … Flo, da hat sich jemand als Goethe verkleidet!'), j('Oh. Und weißt du, was ich gerade sehe? Nicht weit von dir stehen drei Goethes. Und sie streiten.')] },
        { art: 'hin', ziel: 'Geh zu den drei Goethes', ort: GOETHES, nah: 6 },
        {
          art: 'verdacht', ziel: 'Finde den falschen Goethe', ort: GOETHES, frage: 'Wer ist der falsche Goethe?', regel: 'Zwei sind Darsteller und kennen sich aus. Einer erzählt etwas, das gar nicht stimmen kann.',
          leute: [
            { id: 'Goethe', nr: 0, name: 'Goethe eins', sagt: 'Ich war fast zwei Jahre in Italien. Hin ging es mit der Kutsche. Mir tut heute noch der Po weh.', tat: false, antwort: 'Das stimmt. 1786 ist Goethe nach Italien gereist, und Kutschen hatten harte Bänke.' },
            { id: 'Goethe', nr: 1, name: 'Goethe zwei', sagt: 'Meinen „Faust“ habe ich im Zug nach Berlin fertig geschrieben. Am Fenster, mit Tisch.', tat: true, antwort: 'Ein Zug? Als in Deutschland die erste Eisenbahn fuhr, war Goethe schon drei Jahre tot. Erwischt!' },
            { id: 'Goethe', nr: 2, name: 'Goethe drei', sagt: 'Ich habe Steine gesammelt. Viele. Fast achtzehntausend Stück, alle zu Hause am Frauenplan.', tat: false, antwort: 'Klingt verrückt, stimmt aber. Goethe war ganz wild auf Steine.' },
          ],
        },
        { art: 'jagd', wer: 'Goethe', ziel: 'Goethe haut ab! Hinterher', weg: strecke([[52, 78], [45, 60], [10, 20], [-20, -40], [-66, -110], [-130, -150], [-180, -110]]), tempo: 9.2 },
        { art: 'reden', ziel: 'Hör zu, was er sagt', zeilen: [f('Hab dich, Herr Goethe. Perücke runter!'), sagt('Gangster')('Okay, okay! Ich sollte nur alle ablenken. Dafür krieg ich zehn Taler.'), f('Von wem?'), sagt('Gangster')('Von Niemand.'), f('Also umsonst?'), sagt('Gangster')('Nein! Von Niemand! So heißt der! Er trägt eine weiße Larve. Keiner weiß, wie er aussieht.'), j('Sieben Zeugen hatten recht. Das muss ich Wieland erzählen.'), sagt('Gangster')('Die anderen warten bei den alten Hallen im Westen. Einer hat einen Zettel von ihm.')] },
        { art: 'hin', ziel: 'Auf zu den alten Hallen im Westen', ort: REVIERE.halle, nah: 24 },
        { art: 'rauferei', ziel: 'Stell seine Leute bei den Hallen', ort: REVIERE.halle, truppen: [['gangster', 'punk'], ['glatze', 'gangster', 'punk'], ['gangster', 'glatze', 'hund', 'punk']] },
        {
          art: 'verdacht', ziel: 'Finde heraus, wer den Zettel hat', ort: REVIERE.halle, frage: 'Wer hat den Zettel?', regel: 'Juno hört am Herzklopfen: Nur EINER von den dreien sagt die Wahrheit.',
          leute: [
            { id: 'glatze', nr: 0, name: 'Glatze', sagt: 'Der Punk hat ihn!', tat: false, antwort: 'Moment. Hätte ihn die Glatze, dann hätten der Punk und der Gangster beide recht. Das wäre eine Wahrheit zu viel.' },
            { id: 'punk', nr: 1, name: 'Punk', sagt: 'Ich hab ihn nicht!', tat: false, antwort: 'Moment. Hätte ihn der Punk, dann hätten die Glatze und der Gangster beide recht. Das wäre eine Wahrheit zu viel.' },
            { id: 'gangster', nr: 2, name: 'Gangster', sagt: 'Ich hab ihn auch nicht!', tat: true, antwort: 'Genau! Dann lügt der Gangster, die Glatze lügt auch, und nur der Punk sagt die Wahrheit. Zettel her!' },
          ],
        },
        { art: 'reden', ziel: 'Lies den Zettel', zeilen: [f('„Ich habe zwei Zeiger, aber keinen Finger. Ich schlage jeden Tag und tue keinem weh. Bei mir liegt sie. Niemand.“'), j('Niemand liegt bei ihm?'), f('Nein, das ist die Unterschrift.'), j('Dieser Fall macht mich fertig. Also: Was hat zwei Zeiger und schlägt?')] },
        { art: 'hin', ziel: '„Zwei Zeiger, aber keinen Finger.“ Wo liegt die Feder?', ort: UHR, nah: 2.6, raet: 40 },
        { art: 'reden', ziel: 'Sieh dich in der Uhrkammer um', ort: UHR, zeilen: [til('Suchst du jemanden?'), f('Ja. Niemand.'), til('Dann ist ja gut.'), f('Nein! Einen Mann mit weißer Larve!'), til('Ach, der. Der hat sich hier hundertmal im Glas gespiegelt und geseufzt. Eine Feder hatte er am Hut, die glänzte wie Gold.'), til('Jetzt sitzt er unten an der Ilm auf der Wiese. Von hier oben sieht man ihn gut. Komisch, ich zähle drei von ihm.')] },
        { art: 'rauferei', ziel: 'Stell Niemand auf der Wiese an der Ilm', ort: REVIERE.wiese, truppen: [['autonom', 'gangster', 'punk'], ['niemand', 'autonom']] },
        { art: 'reden', ziel: 'Setz dich kurz dazu', zeilen: [ni('Du hast mich gefunden. Das hat noch … niemand geschafft.'), f('Warum die Feder?'), ni('Ich schreibe Gedichte. Seit Jahren. Und unter jedem steht: von Niemand. Da fragt keiner nach.'), f('Wie heißt du denn richtig?'), ni('… Norbert.'), f('Norbert ist doch gut! Norbert kann man sich merken.'), ni('Findest du?'), f('Beim Wettstreit darf jeder mitmachen. Aber mit Namen und ohne Larve. Und die Feder kommt zurück.')] },
        { art: 'hin', ziel: 'Bring die goldene Feder zum Markt, gleich fängt der Wettstreit an', ort: MARKT, nah: 5, frist: 85, traegt: 'feder' },
        { art: 'reden', ziel: 'Übergib die Feder', ort: MARKT, zeilen: [b('Da ist sie. Und? Wer war es nun?'), f('Niemand.'), b('Flo!'), w('Siebenmal, Kollegin. Ich habe es siebenmal aufgeschrieben.'), g('Ruhe bitte! Der erste Preis geht an ein Gedicht mit dem Titel „Der Mann, den keiner sah“. Geschrieben von … Norbert.'), f('Er hat gewonnen? Mit der Feder, die er geklaut hat?'), g('Er gibt sie gerade weiter. An das kleine Mädchen auf Platz zwei. Er sagt, ein Name genügt ihm.'), w('Und wer schreibt jetzt den Bericht?'), b('Niemand.'), w('Sehr schön.')] },
      ],
    },
  },
  {
    id: 'f-bluete', name: 'Frisch gedruckt', text: 'In Weimar tauchen falsche Taler auf. Scheine vergleichen, Spuren suchen und drei Farbbeutel auf einmal',
    auftrag: {
      id: 'f-bluete', titel: 'Frisch gedruckt', start: KASSENSTURZ, xp: 380,
      stufen: [
        { art: 'reden', ziel: 'Sprich mit Rosi und Wieland', ort: KASSENSTURZ, zeilen: [ro('Flo! In meiner Kasse klebt was. Drei Bratwürste, ein Zehntalerschein, und jetzt habe ich rosa Finger.'), f('Der färbt ab?'), ro('Seit vierzig Jahren nehme ich Geld. Abgefärbt hat noch keins.'), w('Falschgeld. Profis sagen „Blüte“ dazu. Wir haben heute schon elf davon.'), f('Und woran erkennt man die?'), w('Am Vergleichen. Ich habe es versucht, aber meine Brille ist beschlagen. Es riecht hier so gut.')] },
        { art: 'vergleich', ziel: 'Vergleich die beiden Scheine', frage: 'Was stimmt hier nicht?', regel: 'Der falsche Schein hat fünf Fehler. Tippe sie an.', fehler: ['zahl', 'blatt', 'hut', 'wort', 'jahr'] },
        { art: 'reden', ziel: 'Sag Wieland, was du gefunden hast', zeilen: [w('Ein Partyhut. Bei Goethe. Und elf Leute haben das nicht gemerkt.'), f('Und „Taler“ mit h.'), w('Das Papier ist gut, die Farbe ist noch feucht. Das macht keiner zu Hause am Küchentisch. Dafür braucht man eine richtige Druckerei.'), j('Eine gibt es mitten in der Stadt, Flo. Im Gerberhaus! Da, wo es so bunt ist.'), w('Hör dich dort um. Aber höflich. Bis jetzt ist das nur ein Verdacht.')] },
        { art: 'hin', ziel: 'Geh ins Gerberhaus zur Druckwerkstatt', ort: DRUCK, nah: 4 },
        { art: 'reden', ziel: 'Zeig Nele den Schein', ort: DRUCK, zeilen: [f('Hast du den gedruckt?'), ne('Den? Schau mal hin! Die Farbe läuft über den Rand. Wenn ich so drucke, darfst du mich auslachen.'), f('Wieland sagt, das kommt aus einer richtigen Druckerei.'), ne('Tut es ja auch. Das ist unser Papier. Und seit gestern fehlt mir ein Sieb, zwei Eimer Farbe und meine gute Schere.'), f('Dann hat hier jemand eingebrochen?'), ne('Eingebrochen? Unsere Tür ist immer offen. Such ruhig, vielleicht war da jemand schlampig.')] },
        { art: 'suchen', ziel: 'Such im Gerberhaus nach Spuren', nah: 2.6, orte: [gb(11.6, 0, -7.2), gb(-8, 4.4, 2), gb(6.4, 8.8, -8.6)] },
        { art: 'reden', ziel: 'Sieh dir die Spuren an', zeilen: [f('Ein rosa Schuhabdruck. Eine Dose Malerlack. Und auf dem Dachboden lag dieser Zettel.'), j('Lies vor!'), f('„Erst nass, dann trocken. Bei uns hängt das Geld an der Leine, neben fremden Socken. Zwölf Stockwerke darüber wohnt der Wind.“'), j('Geld neben Socken? Wer hängt denn Geld auf?'), f('Einer, bei dem die Farbe noch feucht ist.')] },
        { art: 'hin', ziel: '„Neben fremden Socken.“ Wo trocknet das Geld?', ort: WASCHKUECHE, nah: 3, raet: 40 },
        { art: 'reden', ziel: 'Sieh dir die Wäscheleine an', ort: WASCHKUECHE, zeilen: [f('An der Leine hängt nur noch Wäsche. Aber im Korb, unter den Socken: vierzig Zehntalerscheine! Noch feucht.'), t2('Hier Tim, zwölf Stockwerke über dir. Hast du gerade gesagt, dass unsere Waschküche voller Geld ist?'), f('Voller Falschgeld.'), t2('Dann ist das Geldwäsche! Haha! … Flo? Verstehst du? Geld. Wäsche.'), f('Ja, Tim.'), t2('Schade. Übrigens: Unten rennt gerade einer weg. Mit einem Wäschekorb.')] },
        { art: 'jagd', wer: 'gangster', ziel: 'Hol den mit dem Wäschekorb ein', weg: strecke([[100, -262], [60, -200], [20, -170], [-40, -150], [-100, -170], [-180, -120]]), tempo: 9.3 },
        { art: 'reden', ziel: 'Hör zu, was er sagt', zeilen: [ga('Ich trage nur die Wäsche! Ich kann nicht mal malen!'), f('Wer malt denn?'), ga('Sage ich nicht. Hier, nimm den. Der ist ganz neu. Und wir haben extra Fehler reingemacht, damit alle Bescheid wissen.'), f('Bescheid worüber?'), ga('… Oh. Das war jetzt schon zu viel, oder?')] },
        { art: 'vergleich', ziel: 'Vergleich den neuen Schein', frage: 'Welche Fehler sind Absicht?', regel: 'Wieder fünf Fehler. Diesmal steckt eine Nachricht darin.', fehler: ['uhr', 'stadt', 'brille', 'ente', 'saeulen'] },
        { art: 'reden', ziel: 'Lies die Nachricht', zeilen: [f('Die Uhr steht auf acht. Und statt Weimar steht da GERBER.'), j('Ein Treffen! Um acht am Gerberhaus!'), f('Und die Sonnenbrille?'), j('Vielleicht sollen alle eine aufsetzen. Damit man sie nicht erkennt.'), f('Und die Ente?'), j('… Die Ente mag einfach nur Enten. Es ist kurz vor acht, Flo! Los!')] },
        { art: 'hin', ziel: 'In den Hof hinter dem Gerberhaus', ort: REVIERE.hof, nah: 20 },
        { art: 'rauferei', ziel: 'Stell Blüte und ihre Leute', ort: REVIERE.hof, truppen: [['gangster', 'punk'], ['glatze', 'gangster', 'autonom'], ['bluete', 'gangster']] },
        { art: 'reden', ziel: 'Setz dich kurz dazu', zeilen: [bl('Mein schöner Eimer. Leer.'), f('Du kannst richtig gut zeichnen. Warum machst du Falschgeld?'), bl('Weil das jeder in die Hand nimmt! Meine Bilder hat noch nie einer angeguckt. Den Schein schon. Da gucken sie sogar zweimal.'), f('Und der Partyhut?'), bl('Er sieht immer so ernst aus. Ich dachte, ein Hut hilft.'), f('Komm mit rein. Nele fehlt sowieso jemand, der ihr die Schere zurückbringt.')] },
        { art: 'hin', ziel: 'Bring Blüte zu Nele in die Druckwerkstatt', ort: DRUCK, nah: 4 },
        { art: 'reden', ziel: 'Sprich mit Nele', ort: DRUCK, zeilen: [ne('Meine Schere! Und wer ist das?'), f('Das ist Blüte. Sie hat den Goethe mit Hut gemacht.'), ne('Der war lustig. Falsch, aber lustig.'), w('Das ganze Falschgeld wird eingestampft. Und bei Rosi wird abgewaschen, vier Wochen lang.'), ne('Und danach druckst du hier. Plakate. Mit deinem Namen drunter, und jeder darf hingucken.'), ro('Das erste ist schon fertig, es hängt an meiner Bude: „Rostbratwurst, zwei Taler“. Mit Goethe drauf.'), f('Mit Hut?'), ro('Mit Hut. Und seitdem ist die Schlange doppelt so lang.')] },
      ],
    },
  },
];
export const fall = (id: string) => FAELLE.find((q) => q.id === id);
