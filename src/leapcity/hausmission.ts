import type { Auftrag, Zeile } from './auftrag';
import { amBoden, type Ort } from './orte';
import { ATRIUM, ETAGE, GERBER, JAKOB, OBEN_GH, SCHLOSS, THEATER, TURM, WUERFEL } from './bauplaene';
import { HAUSNAME, STOCK, SAAL, imRaum, tuer, type RaumId } from './raeume';

/** Je Haus eine Aufgabe, die nur dort geht — rein. Die Rätsel sind mit dem zu lösen, was im Zimmer steht. */
export type Hausmission = { id: string; raum: RaumId; name: string; text: string; /** Hier fängt sie an, drinnen. */ ort: Ort; auftrag: Auftrag };
const sagt = (wer: Zeile['wer']) => (text: string): Zeile => ({ wer, text });
const [f, a, g, li, ti, el, sch, tm, ne] = [sagt('Flo'), sagt('Anna Amalia'), sagt('Goethe'), sagt('Liszt'), sagt('Tilda'), sagt('Elli'), sagt('Schiller'), sagt('Tim'), sagt('Nele')];
const saal = (x: number, z: number, oben = false): Ort => imRaum('saal', x, oben ? SAAL.empore : 0, z);
const haus = (x: number, z: number): Ort => imRaum('goethe', x, STOCK, z);
export const TRESEN = saal(-14.6, 6);
const TISCH = haus(-2.6, -3.3);
const ort = (r: RaumId) => (x: number, y: number, z: number): Ort => imRaum(r, x, y, z);
const [sl, rh, at, gh, sw, th] = [ort('schloss'), ort('rathaus'), ort('atrium'), ort('garten'), ort('schiller'), ort('theater')];
const BALL = sl(0, SCHLOSS.stock, -22);
export const [TURMFUSS, UHR] = [rh(0.6, TURM.unten, 12.4), rh(1.4, TURM.ebenen[3], 17.5)];
const INFO = at(-18.4, 0, 3);
const PULT = gh(-8.2, OBEN_GH, -4.4);
const TELL = sw(-9.6, ETAGE * 2, -2.6);
const RAMPE = th(0, THEATER.buehne, -11);
const lj = ort('jakob');
const [, SECHS, ZWOELF] = JAKOB.stock;
export const gb = ort('gerber');
/** Die Waschküche im Langen Jakob, vor der Leine. */
export const WASCHKUECHE = ort('jakob')(-9.9, 0, 2.6);
/** Neben dem Druckkarussell im Gerberhaus. */
export const DRUCK = gb(12.4, 0, -3.4);
const [, OBEN_GB, DACH_GB] = GERBER.stock;
const LAMPE = (x: number) => gb(x, GERBER.bruecke, GERBER.brueckeZ);
/** Vor Tims Funkpult, und auf dem wirklichen Dach darüber. */
const FUNK = lj(1.2, ZWOELF, 2.2);
const dach = (x: number, z: number): Ort => ({ x, y: 44, z });
/** Auf einem Würfel im Lichthof. */
const auf = (i: number): Ort => { const [x, z, y] = WUERFEL[i]!; return at(x, y, z); };
export const HAUSMISSIONEN: readonly Hausmission[] = [
  {
    id: 'i-saal', raum: 'saal', name: 'Vier lose Blätter', text: 'Ein Windstoß im Rokokosaal', ort: TRESEN,
    auftrag: {
      id: 'i-saal', titel: 'Vier lose Blätter', start: TRESEN, xp: 160, stufen: [
        { art: 'reden', ziel: 'Sprich mit der Dame am Tresen', ort: TRESEN, zeilen: [a('Psst! Hier wird geflüstert.'), f('Sind Sie nicht die Herzogin?'), a('Ich spiele sie. Die echte hat 1766 die Bücher hierher bringen lassen, damit auch andere sie lesen konnten.'), a('Eben stand ein Fenster offen. Vier Blätter aus dem Katalog sind weg. Zwei hier unten, zwei auf der Empore.'), f('Die hab ich gleich.'), a('Und bitte: nicht am Muschelwerk festhalten!')] },
        { art: 'suchen', ziel: 'Finde die vier Blätter, unten und auf der Empore', orte: [saal(9.6, 7.4), saal(-4.8, -7.2), saal(0, 6.4, true), saal(-13, -5.6, true)] },
        { art: 'reden', ziel: 'Bring die Blätter zum Tresen', ort: TRESEN, zeilen: [a('Alle vier! Du bist ja schneller als der Wind.'), a('Jetzt noch etwas Schweres. In der Werkstatt sind Bücher fertig geworden, die 2004 im Feuer waren.'), f('Die kann man retten?'), a('Seite für Seite, mit viel Geduld. Die Kiste wartet am Herderplatz. Holst du sie nach Hause?')] },
        { art: 'hin', ziel: 'Hol die Bücherkiste am Herderplatz', ort: amBoden(-52, -136), nah: 6 },
        { art: 'hin', ziel: 'Bring die Bücher zurück in den Saal, bevor es regnet', ort: TRESEN, nah: 3.5, frist: 62, traegt: 'paket' },
        { art: 'reden', ziel: 'Sprich mit der Dame am Tresen', ort: TRESEN, zeilen: [a('Da sind sie wieder. Schau: Am Rand sieht man noch, wo das Feuer war.'), f('Und die Schrift ist trotzdem da.'), a('Eben. Komm wieder, wann du willst. Im Saal verstecken sich noch ein paar Geschichten.')] },
      ],
    },
  },
  {
    id: 'i-goethe', raum: 'goethe', name: 'Das Rätselhaus', text: 'Vier Rätsel in Goethes Zimmern', ort: TISCH,
    auftrag: {
      id: 'i-goethe', titel: 'Das Rätselhaus', start: TISCH, xp: 180, stufen: [
        { art: 'reden', ziel: 'Sprich mit Goethe im Gelben Saal', ort: TISCH, zeilen: [g('Salve! Du hast den Weg herauf gefunden.'), f('Die Treppe ist aber flach.'), g('Der Hausherr hat sie so bauen lassen, nach seiner Reise durch Italien. Man soll schreiten, nicht keuchen.'), g('Meine Gäste bekommen Rätsel. Jede Lösung ist ein Ding in diesem Haus. Stell dich davor, und ich gebe dir das nächste.'), f('Und wenn ich eins nicht weiß?'), g('Dann warte ein wenig. Nach einer Weile leuchtet es von selbst.')] },
        { art: 'hin', ziel: '„Ich bin nur ein Kopf und doch so groß wie du. Ein ganzes Zimmer heißt nach mir.“', ort: haus(-5.9, -6.4), nah: 1.9, raet: 40 },
        { art: 'hin', ziel: '„Ich habe Beine und kann nicht gehen, weiße Zähne und kann nicht beißen. Schlag mich, dann singe ich.“', ort: haus(-8.9, -1.5), nah: 1.9, raet: 40 },
        { art: 'hin', ziel: '„Wir waren schon alt, als die Berge jung waren. Hier liegen wir in Schubladen.“', ort: haus(19.4, -2), nah: 2.6, raet: 40 },
        { art: 'hin', ziel: '„An mir schreibt man, ohne zu sitzen. Du findest mich hinten, wo es still ist.“', ort: haus(11.8, 15), nah: 1.7, raet: 45 },
        { art: 'hin', ziel: 'Auf dem Stehpult lag ein Gedicht. Bring es in den Gelben Saal, bevor die Tinte trocknet!', ort: TISCH, nah: 3, frist: 24, traegt: 'paket' },
        { art: 'reden', ziel: 'Gib Goethe das Gedicht', ort: TISCH, zeilen: [g('Noch feucht! Alle Rätsel gelöst, und keinen Sockel umgerannt.'), f('Knapp war es bei dem Herrn mit den Locken.'), g('Vorn im Haus stehen die schönen Sachen für die Gäste. Geschrieben wurde hinten, in dem kleinen Zimmer mit dem einfachen Tisch.'), f('Das merk ich mir für die Hausaufgaben.')] },
      ],
    },
  },
  {
    id: 'i-schloss', raum: 'schloss', name: 'Gleich kommen die Gäste', text: 'Ein Ball im Großen Saal', ort: BALL,
    auftrag: {
      id: 'i-schloss', titel: 'Gleich kommen die Gäste', start: BALL, xp: 190, stufen: [
        { art: 'reden', ziel: 'Sprich mit Liszt im Großen Saal', ort: BALL, zeilen: [li('Da bist du ja! In fünf Minuten ist hier Ball, und es brennt nicht eine einzige Kerze.'), f('Dafür haben Sie doch bestimmt Personal.'), li('Das steht im Stau. Unten im Saal vier Leuchter, oben auf der Galerie noch einmal vier.'), f('Und wie komme ich da hoch?'), li('Hinten ist die Dienertreppe. Oder du nimmst eine Säule. Aber das hast du nicht von mir.')] },
        { art: 'ringe', ziel: 'Zünde die acht Leuchter an, erst unten, dann auf der Galerie', frist: 75, ringe: [sl(7, SCHLOSS.stock, -14.5), sl(-7, SCHLOSS.stock, -14.5), sl(-7, SCHLOSS.stock, -33), sl(7, SCHLOSS.stock, -33), sl(-10.8, SCHLOSS.galerie, -36.4), sl(-11.4, SCHLOSS.galerie, -13), sl(11.4, SCHLOSS.galerie, -11.6), sl(11.4, SCHLOSS.galerie, -36.2)] },
        { art: 'reden', ziel: 'Sprich mit Liszt', ort: BALL, zeilen: [li('Welch ein Glanz! Jetzt fehlt nur noch meine Einladungsliste. Ich habe sie versteckt, damit sie niemand verliert.'), f('Wo denn?'), li('Das … habe ich mir als Rätsel gemerkt. Drei Stück. Du bist doch gut in Rätseln?')] },
        { art: 'hin', ziel: '„Ich brülle nie, und trotzdem ist mir innen heiß. Wir sind zu zweit im Saal.“', ort: sl(11.2, SCHLOSS.stock, -34.8), nah: 2, raet: 40 },
        { art: 'hin', ziel: '„In mir ist alles doppelt, sogar du. Und vor den Fenstern fließt die Ilm.“', ort: sl(16.4, SCHLOSS.stock, -26.2), nah: 3, raet: 40 },
        { art: 'hin', ziel: '„Ich bin ein Gott und trage Flügel an den Schuhen. Die Treppe habe ich immer im Blick.“', ort: sl(12.2, SCHLOSS.stock, 8), nah: 1.9, raet: 45 },
        { art: 'hin', ziel: 'Da ist die Liste! Bring sie Liszt, die Kutschen rollen schon in den Hof', ort: BALL, nah: 3, frist: 26, traegt: 'paket' },
        { art: 'reden', ziel: 'Gib Liszt die Liste', ort: BALL, zeilen: [li('Bei Merkur! Natürlich. Dem Boten der Götter.'), f('Flügel an den Schuhen. So was Ähnliches hab ich auch.'), li('Dann eröffnest du mit mir den Ball. Einmal auf der Galerie herum, bitte, und zwar im Takt!')] },
      ],
    },
  },
  {
    id: 'i-rathaus', raum: 'rathaus', name: 'Die Uhr steht still', text: 'Hinauf in den Uhrturm', ort: TURMFUSS,
    auftrag: {
      id: 'i-rathaus', titel: 'Die Uhr steht still', start: TURMFUSS, xp: 210, stufen: [
        { art: 'reden', ziel: 'Sprich mit Tilda unten im Turm', ort: TURMFUSS, zeilen: [ti('Hörst du das?'), f('Ich höre nichts.'), ti('Eben! Die Rathausuhr steht. Drei Zahnräder sind herausgesprungen und den ganzen Turm hinuntergehüpft.'), f('Und die liegen jetzt …'), ti('… irgendwo auf den Balken. Mit der Leiter komme ich da nicht hin. Mit deinen Schuhen vielleicht schon.')] },
        { art: 'suchen', ziel: 'Finde die drei Zahnräder auf den Podesten und Balken', orte: [rh(1.6, 7.3, 13.4), rh(-1.4, 16.1, 13.4), rh(-3.6, TURM.ebenen[1], 18.1)] },
        { art: 'hin', ziel: 'Bring die Zahnräder hinauf in die Uhrkammer', ort: UHR, nah: 2.4, frist: 45 },
        { art: 'reden', ziel: 'Sprich mit Tilda in der Uhrkammer', ort: UHR, zeilen: [ti('Alle drei, und kein Zahn ist krumm. Moment … Das hier, das hier, und das kleine zuletzt.'), f('Es tickt!'), ti('Fast. Oben muss noch jemand das Glockenspiel lösen. Einmal um den Glockenstuhl herum, aber schnell, gleich schlägt es voll!')] },
        { art: 'ringe', ziel: 'Löse die drei Sperren am Glockenspiel', frist: 40, ringe: [rh(-0.6, TURM.ebenen[4], 10.4), rh(4, TURM.ebenen[4], 14.4), rh(0, TURM.ebenen[4], 18)] },
        { art: 'reden', ziel: 'Sprich mit Tilda in der Uhrkammer', ort: UHR, zeilen: [ti('Da! Hörst du sie? 35 Glocken, alle aus Porzellan. Wie Teetassen, nur größer.'), f('Und die gehen nicht kaputt?'), ti('Nur wenn es friert, da lassen wir sie schlafen. Danke, Flo. Jetzt weiß die ganze Stadt wieder, wann Mittag ist.')] },
      ],
    },
  },
  {
    id: 'i-atrium', raum: 'atrium', name: 'Ballonalarm', text: 'Vom Brunnen bis unters Glasdach', ort: INFO,
    auftrag: {
      id: 'i-atrium', titel: 'Ballonalarm', start: INFO, xp: 200, stufen: [
        { art: 'reden', ziel: 'Sprich mit Elli an der Infosäule', ort: INFO, zeilen: [el('Flo! Heute ist hier Kinderfest, und mir sind die Ballons davongeflogen. Alle sechs!'), f('Wohin?'), el('Na, nach oben. Zwei hängen an den bunten Würfeln, die anderen auf den Ebenen.'), f('Darf man auf die Würfel drauf?'), el('Heute schon. Dafür hängen sie da.')] },
        { art: 'suchen', ziel: 'Fang die sechs Ballons ein', orte: [auf(0), at(0, ATRIUM.ebenen[1], -2), auf(3), at(25.6, ATRIUM.ebenen[1], 5), at(-26, ATRIUM.ebenen[2], -4), at(0, ATRIUM.ebenen[2], 3)] },
        { art: 'reden', ziel: 'Bring Elli die Ballons', ort: INFO, zeilen: [el('Alle da! Und jetzt das Beste. Ganz oben unterm Dach hängt eine Kiste voll Konfetti, und die Leine klemmt.'), f('Ganz oben heißt …'), el('Rolltreppe, Würfel, Würfel, Steg. Um Punkt drei soll es regnen, also beeil dich!')] },
        { art: 'ringe', ziel: 'Von Würfel zu Würfel bis auf den Steg unterm Dach', frist: 85, ringe: [at(0, ATRIUM.ebenen[1], 0), at(0, ATRIUM.ebenen[2], 0), auf(6), auf(7), at(-7.6, 15.9, 0), at(18, 15.9, 0)] },
        { art: 'hin', ziel: 'Schnell wieder hinunter zu Elli, das Konfetti fällt schon', ort: INFO, nah: 3, frist: 40 },
        { art: 'reden', ziel: 'Sprich mit Elli', ort: INFO, zeilen: [el('Hast du das gesehen? Der ganze Lichthof war bunt!'), f('Ich hab es noch in der Kappe.'), el('Das bleibt drin. Wer hier unterm Dach war, darf das.')] },
      ],
    },
  },
  {
    id: 'i-garten', raum: 'garten', name: 'Schokolade für den Dichter', text: 'Rätsel und ein heißer Becher', ort: PULT,
    auftrag: {
      id: 'i-garten', titel: 'Schokolade für den Dichter', start: PULT, xp: 170, stufen: [
        { art: 'reden', ziel: 'Sprich mit Goethe oben im Arbeitszimmer', ort: PULT, zeilen: [g('Ah, Besuch im Grünen! Hier draußen spielen wir die Jahre, als er noch jung war.'), f('Ist das klein hier.'), g('Klein und still. Er hat hier gewohnt, bevor das große Haus kam. Zwei Rätsel, dann gibt es etwas Heißes.')] },
        { art: 'hin', ziel: '„Man sitzt auf mir wie auf einem Pferd, doch ich bringe dich nur bis zum nächsten Satz.“', ort: gh(-5.4, OBEN_GH, -5), nah: 1.5, raet: 35 },
        { art: 'hin', ziel: '„Ich werde zusammengeklappt und fahre mit in der Kutsche. Abends legst du dich auf mich.“', ort: gh(8.5, OBEN_GH, -4.6), nah: 1.8, raet: 35 },
        { art: 'reden', ziel: 'Sprich mit Goethe', ort: PULT, zeilen: [g('Beide richtig! Jetzt die Schokolade. Milch, Zucker, Zimt und Kakao. Es ist alles unten im Haus.'), f('Einkaufen ohne Rausgehen. Mach ich.')] },
        { art: 'suchen', ziel: 'Hol unten Milch, Zucker, Zimt und Kakao', orte: [gh(-9.4, 0, 5), gh(-4.4, 0, -2), gh(8.8, 0, -5.8), gh(-2.6, 0, 6.2)] },
        { art: 'hin', ziel: 'Alles in den Topf auf dem Herd', ort: gh(-8.4, 0, -1.8), nah: 1.4 },
        { art: 'hin', ziel: 'Bring den heißen Becher hinauf, ohne dass er kalt wird', ort: PULT, nah: 2.2, frist: 24, traegt: 'eis' },
        { art: 'reden', ziel: 'Gib Goethe den Becher', ort: PULT, zeilen: [g('Sie dampft noch! So ließ er sie seinen Gästen servieren, unten im Erdsälchen.'), f('Und ich?'), g('Der zweite Becher ist deiner. Setz dich ans Fenster und schau in den Park. Dann weißt du, warum er so gern hier war.')] },
      ],
    },
  },
  {
    id: 'i-schiller', raum: 'schiller', name: 'Faule Äpfel', text: 'Eine Nacht bei Schiller unterm Dach', ort: TELL,
    auftrag: {
      id: 'i-schiller', titel: 'Faule Äpfel', start: TELL, xp: 200, stufen: [
        { art: 'reden', ziel: 'Sprich mit Schiller in seinem Arbeitszimmer unterm Dach', ort: TELL, zeilen: [sch('Leise, die Kinder schlafen! Und mir fehlt der letzte Satz.'), f('Woran liegt es?'), sch('An den Äpfeln. In meiner Schublade liegen immer ein paar alte, der Geruch weckt mich auf. Heute hat jemand aufgeräumt.'), f('Sie wollen faule Äpfel zurück?'), sch('Fünf Stück. Sie sind im ganzen Haus verteilt, über alle drei Stockwerke.')] },
        { art: 'suchen', ziel: 'Finde die fünf faulen Äpfel im ganzen Haus', orte: [sw(-11, 0, 2.7), sw(-3.4, 0, -5.6), sw(9.8, ETAGE, 0.4), sw(-10.4, ETAGE, 4), sw(0.4, ETAGE * 2, 3.6)] },
        { art: 'reden', ziel: 'Bring Schiller die Äpfel', ort: TELL, zeilen: [sch('Ah! Dieser Duft!'), f('Puh …'), sch('Da ist er, der Satz! Schnell, zu Goethe damit, an den Frauenplan. Er wartet seit gestern auf den Schluss.')] },
        { art: 'hin', ziel: 'Bring den Brief zu Goethes Haus am Frauenplan', ort: amBoden(-49.4, 210.6), nah: 5, frist: 60, traegt: 'paket' },
        { art: 'hin', ziel: 'Goethe hat gleich geantwortet. Zurück zu Schiller, bevor die Kerze ausgeht', ort: TELL, nah: 3, frist: 85, traegt: 'paket' },
        { art: 'reden', ziel: 'Gib Schiller die Antwort', ort: TELL, zeilen: [sch('Was schreibt er? „Vortrefflich! Aber lüfte einmal.“'), f('Da hat er recht.'), sch('Freunde dürfen das. Ohne ihn hätte ich halb so viel fertig bekommen. Er sagt, umgekehrt auch.')] },
      ],
    },
  },
  {
    id: 'i-theater', raum: 'theater', name: 'Toi, toi, toi', text: 'Gleich geht der Vorhang auf, und der Besen fehlt', ort: RAMPE,
    auftrag: {
      id: 'i-theater', titel: 'Toi, toi, toi', start: RAMPE, xp: 220, stufen: [
        { art: 'reden', ziel: 'Sprich mit Schiller auf der Bühne', ort: RAMPE, zeilen: [sch('In zehn Minuten kommt das Publikum! „Der Zauberlehrling“. Und was fehlt? Der Besen!'), f('Ohne Besen ist es nur ein Lehrling.'), sch('Eben! Und der Hut, der Eimer und das Zauberbuch sind auch weg. Hier räumt ständig jemand auf.'), f('Wo soll ich suchen?'), sch('Überall. In der Garderobe, im Fundus, hinter der Bühne. Den Besen hat zuletzt jemand auf dem Rang gesehen.')] },
        { art: 'suchen', ziel: 'Finde Besen, Hut, Eimer und Zauberbuch im ganzen Theater', orte: [th(-9.4, THEATER.rang, 3), th(17, THEATER.buehne, -13.4), th(-13, THEATER.buehne, -14.8), th(3.6, THEATER.buehne, -23)] },
        { art: 'reden', ziel: 'Bring alles auf die Bühne', ort: RAMPE, zeilen: [sch('Wunderbar! Jetzt nur noch das Licht. Der Beleuchter hat Schnupfen.'), f('Wo geht das an?'), sch('Ganz oben auf dem Steg. Auf den Felsen, auf das Podest, dann hinüber. Aber bitte nicht pfeifen!'), f('Warum nicht?'), sch('Weil sonst eine Kulisse herunterkommt. Frag nicht. Theater!')] },
        { art: 'ringe', ziel: 'Hinauf auf den Steg, und schalte die drei Scheinwerfer an', frist: 70, ringe: [th(6.3, THEATER.fels, -18), th(-6.6, THEATER.podest, -18), th(-5, THEATER.steg, -13.6), th(0, THEATER.steg, -13.6), th(5, THEATER.steg, -13.6)] },
        { art: 'hin', ziel: 'Das Licht ist an! Schnell auf einen Platz in der ersten Reihe', ort: th(0, 0, -4.4), nah: 2.4, frist: 25 },
        { art: 'reden', ziel: 'Schau dir den Anfang an', ort: RAMPE, zeilen: [sch('„Walle! walle manche Strecke, dass zum Zwecke Wasser fließe …“'), f('Und dann hört der Besen nicht mehr auf.'), sch('Weil der Lehrling das Zauberwort vergessen hat. Das passiert, wenn man nur halb zuhört.'), f('Kenn ich.'), sch('Toi, toi, toi, mein Freund! Und wehe, du sagst jetzt danke. Das bringt Pech.'), f('Dann sag ich … bis bald.')] },
      ],
    },
  },
  {
    id: 'i-jakob', raum: 'jakob', name: 'Funkstille', text: 'Bei Tim im zwölften Stock, und dann hinaus aufs Dach', ort: FUNK,
    auftrag: {
      id: 'i-jakob', titel: 'Funkstille', start: FUNK, xp: 230, stufen: [
        { art: 'reden', ziel: 'Sprich mit Tim ganz oben im zwölften Stock', ort: FUNK, zeilen: [tm('Flo! In echt! Du bist ja viel kleiner als im Fernglas.'), f('Und du sitzt wirklich die ganze Zeit hier oben?'), tm('Einer muss aufpassen. Aber hör mal.'), f('Ich höre nichts.'), tm('Eben! Funkstille. Heute Nacht war Sturm, und die Antenne auf dem Dach hat es erwischt. Wenn jetzt jemand etwas klaut, kann ich dich nicht rufen!'), f('Was brauchst du?'), tm('Ein Kabel, eine Sicherung, eine Batterie und ein Stück Draht. Das liegt alles im Haus. Hier wohnen Studenten, die heben alles auf.')] },
        { art: 'suchen', ziel: 'Finde Kabel, Sicherung, Batterie und Draht im ganzen Haus', orte: [lj(2.6, 0, -4), lj(-12.8, 0, 6), lj(9.9, SECHS, 7.9), lj(-9.6, ZWOELF, -7.6)] },
        { art: 'reden', ziel: 'Bring Tim die vier Teile', ort: FUNK, zeilen: [tm('Alles da! Moment … löten … pusten … autsch … fertig.'), f('Das sieht aus wie eine Spinne.'), tm('Das ist eine Antenne! Sie muss ganz nach oben. Im Flur ist die Tür zum Dach. Ich käme ja mit, aber …'), f('Aber?'), tm('Mir wird da draußen schwindlig. Durchs Fenster geht es. Sag das bitte keinem.'), f('Ehrensache.')] },
        { art: 'hin', ziel: 'Geh durch die Tür im Flur aufs Dach und steck die Antenne auf', ort: dach(64, -284), nah: 2.2, traegt: 'paket' },
        { art: 'ringe', ziel: 'Der Wind rüttelt daran! Spann die vier Seile an den Ecken des Dachs', frist: 26, ringe: [dach(70, -288.6), dach(70, -279.4), dach(34, -279.4), dach(34, -288.6)] },
        { art: 'hin', ziel: 'Funkprobe! Hinunter zum Atrium, bevor Tim bis fünfzig gezählt hat', ort: amBoden(22, -350), nah: 6, frist: 50 },
        { art: 'reden', ziel: 'Hörst du Tim?', zeilen: [tm('… achtundvierzig, neunundvierzig … Hallo? Flo? Hörst du mich?'), f('Laut und deutlich. Und du?'), tm('Ich höre dich, und ich sehe dich. Du stehst vor dem Atrium, und dein linker Schuh ist offen.'), f('… Stimmt.'), tm('Siehst du. Ohne mich fällst du noch hin. Komm mich wieder besuchen, ja? Hier oben ist immer ein Sitzsack frei.')] },
      ],
    },
  },
  {
    id: 'i-gerber', raum: 'gerber', name: 'Soundcheck', text: 'Heute Abend ist Konzert im Gerberhaus, und nichts geht', ort: DRUCK,
    auftrag: {
      id: 'i-gerber', titel: 'Soundcheck', start: DRUCK, xp: 230, stufen: [
        { art: 'reden', ziel: 'Sprich mit Nele in der Druckwerkstatt', ort: DRUCK, zeilen: [ne('Nicht anlehnen! Alles nass. Hallo.'), f('Hallo. Hier ist ja was los.'), ne('Um acht ist Konzert, die Band heißt „Aufzug“. Hundert Leute kommen. Und die Band sitzt da und kann nicht spielen.'), f('Warum nicht?'), ne('Die Trommelstöcke sind weg, das Kabel ist weg, das Plektrum ist weg, und den Zettel mit den Liedern hat jemand als Lesezeichen benutzt.'), f('Und das liegt alles hier irgendwo?'), ne('Das liegt immer alles hier irgendwo.')] },
        { art: 'suchen', ziel: 'Finde Trommelstöcke, Kabel, Plektrum und Liederzettel im ganzen Haus', nah: 2.6, orte: [gb(-9.4, OBEN_GB, 6.8), gb(17.4, 0, 2.2), gb(13.4, OBEN_GB, -4.4), gb(4.2, DACH_GB, 4.8)] },
        { art: 'reden', ziel: 'Bring alles zu Nele', ort: DRUCK, zeilen: [ne('Die Stöcke waren in der Küche?'), f('Jemand hat damit Nudeln umgerührt.'), ne('Deshalb klang es gestern so weich. Jetzt fehlt nur noch das Licht. Oben im Saal hängt eine Brücke mit fünf Scheinwerfern.'), f('Und wo ist der Schalter?'), ne('An jedem Scheinwerfer einer. Von der Galerie aufs Geländer und hinüber. Ich mach das nicht, ich hab Farbe an den Schuhen.')] },
        { art: 'ringe', ziel: 'Hinauf auf die Lampenbrücke, und schalte alle fünf Scheinwerfer an', frist: 60, ringe: [LAMPE(-2.2), LAMPE(-0.1), LAMPE(2), LAMPE(4.1), LAMPE(6.2)] },
        { art: 'hin', ziel: 'Licht läuft! Jetzt auf die Bühne, ein Mikrofon testen', ort: gb(1.8, GERBER.buehne, -6.9), nah: 1.8, frist: 30 },
        { art: 'reden', ziel: 'Sprich ins Mikrofon', ort: gb(1.8, GERBER.buehne, -6.9), zeilen: [f('Eins, zwei. Eins, zwei. Warum sagen das eigentlich alle?'), ne('Weil „drei“ noch keiner geschafft hat, bevor es pfeift.'), f('… Drei.'), ne('Siehst du! Alles da, alles an, alles laut. Du bekommst den besten Platz im Haus.'), f('Welchen denn?'), ne('Oben auf der Brücke natürlich. Aber setz dich hin und nimm Stöpsel mit.')] },
      ],
    },
  },
];
export const hausmission = (id: string) => HAUSMISSIONEN.find((q) => q.id === id);
/** Wo man auf dem Stadtplan steht, wenn man drinnen ist: vor der Haustür. */
export const vorDerTuer = (raum: RaumId): Ort => { const t = tuer(raum).aussen; return { x: t.x, y: 0, z: t.z }; };
export const hausTitel = (raum: RaumId) => HAUSNAME[raum];
