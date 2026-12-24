import type { Auftrag, Zeile } from './auftrag';
import { amBoden, type Ort } from './orte';
import { HAUSNAME, STOCK, SAAL, imRaum, tuer, type RaumId } from './raeume';

/** Je Haus eine Aufgabe, die nur dort geht — rein. Die Rätsel sind mit dem zu lösen, was im Zimmer steht. */
export type Hausmission = { id: string; raum: RaumId; name: string; text: string; /** Hier fängt sie an, drinnen. */ ort: Ort; auftrag: Auftrag };
const sagt = (wer: Zeile['wer']) => (text: string): Zeile => ({ wer, text });
const [f, a, g] = [sagt('Flo'), sagt('Anna Amalia'), sagt('Goethe')];
const saal = (x: number, z: number, oben = false): Ort => imRaum('saal', x, oben ? SAAL.empore : 0, z);
const haus = (x: number, z: number): Ort => imRaum('goethe', x, STOCK, z);
export const TRESEN = saal(-14.6, 6);
const TISCH = haus(-2.6, -3.3);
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
];
export const hausmission = (id: string) => HAUSMISSIONEN.find((q) => q.id === id);
/** Wo man auf dem Stadtplan steht, wenn man drinnen ist: vor der Haustür. */
export const vorDerTuer = (raum: RaumId): Ort => { const t = tuer(raum).aussen; return { x: t.x, y: 0, z: t.z }; };
export const hausTitel = (raum: RaumId) => HAUSNAME[raum];
