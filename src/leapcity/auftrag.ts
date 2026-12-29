import { KICKMARKEN, type Kick, type Partie } from './fussball';
import type { MerkmalId } from './schein';
import { marken as versteckMarken, type Spielart, type Versteck } from './versteck';
import type { Schicht } from './wurst';
import type { Kassenschicht } from './kasse';
import type { Liftschicht } from './aufzug';
import { naechstesTor, ortVon, slalomAnfang, slalomTakt, type Kurs, type Slalom } from './slalom';
import { ZEHNER, aufDerIlm, sprungnote } from './wasser';
import { fluchtort, fluchtweg } from './flucht';
import { rng } from '../core/rng';
import type { GanoveId } from './typen';
import type { Held } from './bewegung';
import { DAECHER, first } from './dinge';
import { reihum } from './ruhe';
import { AUSSICHTEN, BUDEN, KUER_LANG, RENNEN, SEITEN, SPRUENGE, SZENEN, amBoden, aufDach, dachNahe, freiesDach, sprungSterne, strecke, type Kuerplatz, type Ort, type Sprung } from './orte';
import { ABBRUCH, helferStellen, kampfAnfang, offen, steht, truppe, type GegnerArt, type HelferId, type Kampf } from './gauner';
import { DUELL_NEU, duellTakt, rivaleBild, type Duell, type DuellEreignis, type Rivale } from './duell';
import { torGenommen, type Parcours } from './parkour';
import { PERSONEN, WACHE, WACHE_FRAUENPLAN, personOrt, type PersonId } from './personen';
import { PATZER_MAX, RIVALEN, probeTakt, zuruf, type Lava, type Probe, type Zuruf } from './proben';
import { FUSS_MAX, sektionSterne, stelle, type Sektion } from './radorte';
import { WASSER, grund, haus, strahl } from './stadt';
import { kuerSterne } from './tricks';

/**
 * Was zu tun ist — rein. Ein Auftrag ist eine Folge von Stufen; die Seite meldet je Bild, was passiert, und bekommt zurück,
 * ob die Stufe geschafft ist.
 *
 * Die Geschichte: In Weimar geht Nacht für Nacht ein Viertel aus, und auf dem Theaterplatz hat ein Goethe-Darsteller seinen
 * „Zauberlehrling“ verloren. Beides gehört zusammen. Vera Knoten hat das Lichtnetz der Stadt gebaut und möchte ihrem Enkel eine
 * einzige dunkle Nacht schenken. Doch die Zeitschalter, die sie rief, wird sie nun nicht los. In der Geschichte wird nie gekämpft: Flo
 * klettert, springt und ist schneller da. Gerauft wird nur in den Fällen der Kommissarin (`faelle.ts`) und im Kampfmodus (`kampfmodus.ts`).
 */
export type Bande = 'Gangster' | 'Punk' | 'Glatze' | 'Chef' | 'Zoff' | 'Psst' | 'Kapuze' | 'Niemand' | 'Blüte';
const BANDE: readonly string[] = ['Gangster', 'Punk', 'Glatze', 'Chef', 'Zoff', 'Psst', 'Kapuze', 'Niemand', 'Blüte'] satisfies Bande[];
export const ausDerBande = (w: string): w is Bande => BANDE.includes(w);
export type Wer = 'Flo' | 'Juno' | /** Jemand aus der Bande, der gerade hingesetzt wurde. */ Bande | PersonId;
export type Zeile = { wer: Wer; text: string };
export type Lernen = 'laufen' | 'springen' | 'gross' | 'luftsprung' | 'wand' | 'wandsprung' | 'ueber' | 'kante' | 'rolle' | 'praezise' | 'taler' | 'wurst' | 'eis' | 'stange' | 'seil' | 'feder' | 'seite' | 'trick' | 'radeln' | 'hopser' | 'punkt' | 'hinauf' | 'wheelie' | 'gross2' | 'halten' | 'stoppie' | 'pogo';
/** Einer von dreien, die man befragt. `antwort` kommt, sobald man auf ihn zeigt. */
export type Verdaechtig = { id: PersonId | GanoveId; nr: number; name: string; sagt: string; tat: boolean; antwort: string };
export type Stufe =
  /** Befragen: Drei sagen etwas, und nur einer war es. Wer danebenliegt, bekommt erklärt, warum, und darf noch einmal. */
  | { art: 'verdacht'; ziel: string; ort: Ort; frage: string; regel: string; leute: readonly Verdaechtig[] }
  /** Zwei Geldscheine vergleichen, siehe `schein.ts`. Geht überall, die Scheine hat Flo in der Hand. */
  | { art: 'vergleich'; ziel: string; frage: string; regel: string; fehler: readonly MerkmalId[] }
  | { art: 'reden'; ziel: string; ort?: Ort; zeilen: Zeile[]; wahl?: { text: string; antwort: Zeile }[] }
  | { art: 'lernen'; ziel: string; tipp: string; was: Lernen; anzahl: number; orte?: Ort[] }
  | { art: 'hin'; ziel: string; ort: Ort; nah: number; frist?: number; /** Ein Rätsel: So viele Sekunden lang zeigt kein Licht, wo es hingeht. */ raet?: number; /** Tims Einsätze: Wer in so vielen Sekunden da ist, bekommt mehr. Zu spät kommen kostet nichts. */ eile?: number; traegt?: 'eis' | 'wurst' | 'paket' | 'bild' | 'kopf' | 'pokal' | 'kloeppel' | 'mappe' | 'feder' }
  | { art: 'ringe'; ziel: string; ringe: Ort[]; frist?: number }
  | { art: 'slalom'; ziel: string; kurs: Kurs }
  | { art: 'springen'; ziel: string; anzahl: number; marken: readonly [number, number, number] }
  | { art: 'fussball'; ziel: string; partie: Partie }
  | { art: 'versteck'; ziel: string; spiel: Spielart }
  | { art: 'wurst'; ziel: string; schicht: Schicht }
  | { art: 'kasse'; ziel: string; schicht: Kassenschicht }
  | { art: 'lift'; ziel: string; schicht: Liftschicht }
  | { art: 'boot'; ziel: string; ort: Ort }
  | { art: 'suchen'; ziel: string; orte: Ort[]; /** So nah muss man heran, sonst fünf Meter. */ nah?: number; /** Läuft ab dem ersten Fund. */ frist?: number }
  | { art: 'jagd'; ziel: string; weg: Ort[]; tempo: number; /** Wer flüchtet. Ohne Angabe ist es Veras Drohne. */ wer?: GanoveId | 'Sammler' | 'Goethe' }
  | { art: 'retten'; ziel: string; von: Ort[]; nach: Ort; frist: number }
  | { art: 'sprung'; ziel: string; sprung: Sprung; sterne: number }
  | { art: 'kuer'; ziel: string; ort: Ort; dauer: number; marken: readonly [number, number, number] }
  | { art: 'rollen'; ziel: string; nach: Ort; r: number; anzahl: number }
  | { art: 'sektion'; ziel: string; sektion: Sektion; frist: number; sterne: number }
  | { art: 'parcours'; ziel: string; parcours: Parcours; frist: number }
  | { art: 'probe'; ziel: string; probe: Probe }
  | { art: 'lava'; ziel: string; lava: Lava }
  | { art: 'duell'; ziel: string; rivale: Rivale }
  | { art: 'zuruf'; ziel: string; zuruf: Zuruf }
  /** Eine Rauferei: Truppe um Truppe, bis keiner mehr steht. */
  /** Schleichen: Wer in der Nähe eines Lauschers rennt oder hart landet, macht Lärm. Ist das Maß voll, geht es bei `von` weiter. */
  | { art: 'schleichen'; ziel: string; von: Ort; ort: Ort; nah: number; lauscher: readonly Ort[] }
  | { art: 'rauferei'; ziel: string; ort: Ort; truppen: readonly (readonly GegnerArt[])[]; /** Ein Herz gibt es nur nach jeder so vielten Truppe zurück. */ herzAlle?: number; /** Großeinsatz: Wer Flo dabei hilft. */ helfer?: readonly HelferId[]; /** So viel mehr als sonst hält jeder aus. */ zaeh?: number };
export type Auftrag = { id: string; titel: string; start: Ort; xp: number; stufen: Stufe[]; danach?: Zeile[] };

export const sagt = (wer: Wer) => (text: string): Zeile => ({ wer, text });
const [f, j, t, v, k, g, s, r, e] = [sagt('Flo'), sagt('Juno'), sagt('Tilda'), sagt('Vera'), sagt('Kolja'), sagt('Goethe'), sagt('Schiller'), sagt('Rosi'), sagt('Elli')];
const bude = (id: string): Ort => { const b = BUDEN.find((q) => q.id === id)!; return { x: b.x, y: b.y, z: b.z }; };
const dach = (x: number, zz: number, mind = 90) => aufDach(dachNahe(x, zz, mind));
const aufHaus = (name: string, dx = 0, dz = 0): Ort => { const h = haus(name); return { x: h.x + dx, y: first(h), z: h.z + dz }; };
const blick = (name: string): Ort => { const a = AUSSICHTEN.find((q) => q.name === name)!; return { x: a.x, y: a.y, z: a.z }; };
const tilda: Ort = amBoden(-21, 14);
const denkmal: Ort = amBoden(-272, 5);

export const GESCHICHTE: readonly Auftrag[] = [
  {
    id: 'g1', titel: 'Federleicht', start: amBoden(7, 7), xp: 120,
    stufen: [
      { art: 'reden', ziel: 'Hör Juno zu', zeilen: [j('Flo? Hier ist Juno, dein Ohr am Funk. Hast du die neuen Schuhe an?'), f('Ja. Sie ticken.'), j('Das sind Uhrwerkfedern! Tilda hat sie in die Sohlen gebaut.'), j('Parkour heißt: von hier nach da, und nichts hält dich auf. Keine Mauer, kein Haus. Probier es aus!')] },
      { art: 'lernen', ziel: 'Lauf los', tipp: 'Linker Daumen: laufen. Rechts wischen: umsehen', was: 'laufen', anzahl: 14 },
      { art: 'lernen', ziel: 'Überwinde drei Hindernisse', tipp: 'Lauf auf eine Bank, eine Kiste oder eine Mauer zu und tippe ÜBER, kurz bevor du da bist', was: 'ueber', anzahl: 3 },
      { art: 'lernen', ziel: 'Spring', tipp: 'Tippe den großen Knopf', was: 'springen', anzahl: 2 },
      { art: 'lernen', ziel: 'Lade die Federn', tipp: 'Im Stehen: Knopf halten, dann loslassen. Im Laufen springst du sofort, und Halten trägt dich weiter', was: 'gross', anzahl: 2 },
      { art: 'lernen', ziel: 'Spring in der Luft noch einmal', tipp: 'Tippe den Knopf, während du fliegst', was: 'luftsprung', anzahl: 2 },
      { art: 'lernen', ziel: 'Klettere eine Hauswand hoch', tipp: 'Lauf auf ein Haus zu und bleib dran. Der Anlauf trägt dich ein Stück, danach geht es Griff für Griff', was: 'kante', anzahl: 1 },
      { art: 'hin', ziel: 'Rauf auf ein Dach am Markt', ort: dach(-34, 44), nah: 9 },
      { art: 'ringe', ziel: 'Von First zu First: Folge den Ringen', ringe: strecke([[-34, 44], [-60, 60], [-100, 40]], 34) },
      { art: 'reden', ziel: 'Schau dich um', zeilen: [f('Von hier oben sieht man alles. Den Schlossturm, das Theater, den Park …'), j('Und den Rauch dahinten auf dem Markt. Das ist aber nur Rosi.'), f('Ich hab plötzlich Hunger.')] },
      { art: 'lernen', ziel: 'Spring hinunter und roll dich ab', tipp: 'Tippe ROLLE, kurz bevor du unten ankommst. So behältst du deinen Schwung', was: 'rolle', anzahl: 1 },
    ],
  },
  {
    id: 'g2', titel: 'Erst mal eine Bratwurst', start: amBoden(15, 12), xp: 150,
    stufen: [
      { art: 'reden', ziel: 'Sprich mit Rosi am Grill', ort: bude('b-wurst'), zeilen: [r('Eine Rostbratwurst? Vier Taler. Mit Senf. Und frag mich nicht nach Ketchup.'), f('Ich hab gerade … null Taler.'), r('Auf den Dächern liegt Geld herum. Da kommt ja keiner hin. Also, fast keiner.')] },
      { art: 'lernen', ziel: 'Sammle Taler auf den Dächern', tipp: 'Sie liegen aufgereiht auf den Firsten', was: 'taler', anzahl: 6 },
      { art: 'lernen', ziel: 'Kauf dir eine Bratwurst', tipp: 'Geh zum Grill auf dem Markt und tippe auf „Bratwurst kaufen“', was: 'wurst', anzahl: 1, orte: [bude('b-wurst')] },
      { art: 'reden', ziel: 'Lass es dir schmecken', ort: bude('b-wurst'), zeilen: [f('Mmmh. Das ist die beste Bratwurst der Welt.'), r('Weiß ich. Sag mal … Warum gehen da oben die Laternen aus? Und zwar immer genau dann, wenn man sie braucht?'), j('Ich seh was! Am Kamin über dem Markt klemmt ein Kasten mit einer Uhr. Ein Zeitschalter. Und es sind noch mehr davon.')] },
      { art: 'lernen', ziel: 'Zieh dich zweimal an einer Dachkante hoch', tipp: 'Klettere hinauf oder spring an die Kante. Hängst du, drück den Stick zur Wand. Zur Seite hangelst du dich entlang', was: 'kante', anzahl: 2 },
      { art: 'suchen', ziel: 'Schalte die drei Zeitschalter ab', orte: [dach(-34, 44), dach(34, -20), dach(-30, -44)] },
      { art: 'reden', ziel: 'Sprich mit Tilda vor dem Rathaus', ort: tilda, zeilen: [t('Gut gemacht, Kind. Ich bin Tilda. Ich ziehe die Rathausuhr auf, seit einundfünfzig Jahren.'), t('Diese Uhren hat jemand gebaut, der sein Handwerk versteht. Siehst du den Knoten im Kabel?'), f('Ein Seemannsknoten?'), t('Ein Knoten-Knoten. So hat nur eine gebunden.')] },
    ],
  },
  {
    id: 'g3', titel: 'Der Mann im blauen Rock', start: denkmal, xp: 170,
    stufen: [
      { art: 'reden', ziel: 'Sprich mit dem Mann am Denkmal', ort: denkmal, zeilen: [g('Habe nun, ach! Philosophie, Juristerei und Medizin …'), f('Sind Sie … Goethe?'), g('Darsteller, junger Mann. Der echte steht hinter mir, aus Bronze. Heute Abend spiele ich den „Zauberlehrling“, und der Wind hat mir den Text geklaut. Alle acht Seiten!'), g('Eine sitzt oben auf dem Denkmal. Ich komme da nicht hinauf. Mein Rock ist geliehen.')] },
      { art: 'lernen', ziel: 'Finde drei Seiten des Zauberlehrlings', tipp: 'Zwei Freunde aus Bronze. Ein Brunnen mit Dreizack. Ein Haus voller Klavier', was: 'seite', anzahl: 3, orte: [SEITEN[0]!, SEITEN[1]!, SEITEN[6]!] },
      { art: 'reden', ziel: 'Bring Goethe die Seiten', ort: denkmal, zeilen: [g('„Die ich rief, die Geister, werd ich nun nicht los.“ Ach, herrlich!'), f('Das ist die Geschichte mit dem Besen, der nicht mehr aufhört, oder?'), g('Genau. Ein Lehrling zaubert, und dann hört sein Besen nicht mehr auf ihn. So etwas passiert heute natürlich nicht mehr.'), j('Äh, Flo? Die Zeitschalter hören auch auf niemanden mehr.'), g('Moment, junger Mann! Meine Geister sollen fliegen. Wie sieht so etwas aus? Nur zur Anregung!')] },
      { art: 'lernen', ziel: 'Dreh zwei Tricks in der Luft', tipp: 'Spring hoch und tippe TRICK. Der Stick wählt, welcher. Erst fertig drehen, dann landen', was: 'trick', anzahl: 2 },
      { art: 'lernen', ziel: 'Dreh einen großen Trick', tipp: 'Spring hoch, setz den Daumen auf TRICK und wisch sofort: nach oben, unten oder zur Seite', was: 'gross2', anzahl: 1 },
      { art: 'reden', ziel: 'Hör dir Goethes Urteil an', ort: denkmal, zeilen: [g('Hoch, höher, kopfüber! Genau so machen wir es. Nur ohne mich.')] },
    ],
  },
  {
    id: 'g4', titel: 'Knoten auf den Dächern', start: tilda, xp: 180,
    stufen: [
      { art: 'lernen', ziel: 'Schwing dich an einer Fahnenstange', tipp: 'Spring an eine Stange, die aus der Hauswand ragt. Ganz vorn im Schwung tippst du dich ab', was: 'stange', anzahl: 1 },
      { art: 'lernen', ziel: 'Lande zweimal punktgenau auf etwas Schmalem', tipp: 'Spring auf eine Mauer, eine Kiste oder einen Kübel und lass den Stick los, bevor du landest', was: 'praezise', anzahl: 2 },
      { art: 'suchen', ziel: 'Such verknotete Kabel auf den Dächern', orte: [dach(-50, -62), dach(-120, 30), dach(20, -140), dach(-40, 130)] },
      { art: 'reden', ziel: 'Erzähl Juno davon', zeilen: [f('Vier Knoten, vier Dächer. Zusammen ergibt das einen Kreis um die Altstadt.'), j('Warte … Nächste Woche wäre der Kreis um ganz Weimar fertig. Dann geht ALLES aus.')] },
      { art: 'hin', ziel: 'Schau vom Rathausturm über die Stadt', ort: blick('Rathausturm'), nah: 6 },
      { art: 'reden', ziel: 'Denk nach', zeilen: [f('Da! Eine Drohne mit einer Kabelrolle. Sie kreist über dem Theater.')] },
    ],
  },
  {
    id: 'g5', titel: 'Hinterher!', start: amBoden(-250, -8), xp: 200,
    stufen: [
      { art: 'jagd', ziel: 'Hol die Drohne ein', weg: strecke([[-235, -20], [-150, -30], [-60, -60], [20, -40], [60, -60]]), tempo: 9.4 },
      { art: 'reden', ziel: 'Untersuche die Drohne', zeilen: [f('Hab sie. Auf dem Gehäuse steht: „Eigentum V. Knoten“.'), t('Vera Knoten. Sie hat das Lichtnetz gebaut, das ganze. Dann hat die Stadt ihr zum Dank eine Urkunde geschickt. Mit falschem Namen.')] },
    ],
  },
  {
    id: 'g6', titel: 'Höhenangst am Schloss', start: amBoden(99, -82), xp: 210,
    stufen: [
      { art: 'reden', ziel: 'Melde dich am Stadtschloss', ort: amBoden(99, -82), zeilen: [k('He, du da oben! Der Aufzug steht still, und meine Dachdecker hängen fest. Ich bin Kolja, ich habe hier den Helm auf.')] },
      { art: 'retten', ziel: 'Bring die Dachdecker sicher herunter', von: [aufHaus('Stadtschloss'), dach(60, -70), dach(30, -110)], nach: amBoden(99, -82), frist: 190 },
      { art: 'reden', ziel: 'Kolja hat etwas gesehen', zeilen: [k('Danke, Springinsfeld! Du, nachts fahren hier Lieferwagen ohne Licht vorbei. Voller Batterien. Immer Richtung Bauhaus-Museum.')] },
    ],
  },
  {
    id: 'g7', titel: 'Eis für Schiller', start: amBoden(-124, 77), xp: 200,
    stufen: [
      { art: 'reden', ziel: 'Hilf Elli im Eiscafé', ort: bude('b-eis'), zeilen: [e('Du bist doch der mit den Schuhen! Schiller probt oben auf dem Theater und will Eis. Bei der Hitze schaffe ich das nie.'), f('Schiller? Auf dem Dach?'), e('Er sagt, da oben fällt ihm mehr ein. Drei Taler für die Kugel, das Trinkgeld behältst du.')] },
      { art: 'lernen', ziel: 'Kauf ein Eis', tipp: 'Tippe am Eiscafé auf „Eine Kugel Eis kaufen“', was: 'eis', anzahl: 1, orte: [bude('b-eis')] },
      { art: 'hin', ziel: 'Aufs Dach des Nationaltheaters, bevor es schmilzt!', ort: aufHaus('Nationaltheater'), nah: 7, frist: 45, traegt: 'eis' },
      { art: 'reden', ziel: 'Gib Schiller das Eis', ort: aufHaus('Nationaltheater'), zeilen: [s('Freude, schöner Götterfunken! Holunder! Woher wusstest du …?'), s('Zum Dank ein Geheimnis: Heute Nacht hat das Museum gebrummt. Ein Haus aus Beton brummt nicht. Es sei denn, jemand lädt etwas auf.'), s('Doch erst zeig mir, was du kannst! Ein Sprung wie im „Tell“: genau in die Mitte.')] },
      { art: 'sprung', ziel: 'Schaffe die Sprungprobe „Theatergasse“', sprung: SPRUENGE.find((q) => q.name === 'Theatergasse')!, sterne: 1 },
    ],
  },
  {
    id: 'g8', titel: 'Nachts im Museum', start: amBoden(-240, -205), xp: 260,
    stufen: [
      { art: 'hin', ziel: 'Klettere auf das Bauhaus-Museum', ort: aufHaus('Bauhaus-Museum'), nah: 12 },
      { art: 'suchen', ziel: 'Zieh alle Batteriestecker, bevor der Alarm losgeht', orte: [aufHaus('Bauhaus-Museum', 6, 4), dach(-190, -196), dach(-196, -150), dach(-258, -140)], frist: 95 },
      { art: 'reden', ziel: 'Eine Stimme aus dem Lautsprecher', zeilen: [v('Du kletterst gut. Nur leider auf der falschen Seite.'), f('Vera Knoten? Warum wollen Sie ganz Weimar das Licht ausmachen?'), v('Für eine Nacht. Eine einzige dunkle Nacht. Geh auf ein Dach und sag mir, wie viele Sterne du siehst.'), f('… Keinen.')], wahl: [{ text: 'Es gibt andere Wege.', antwort: v('Ich habe achtunddreißig Briefe geschrieben. Zeig mir einen, der beantwortet wurde.') }, { text: 'Irgendwie verstehe ich Sie.', antwort: v('Dann halt mich nicht auf. Bitte.') }] },
    ],
  },
  {
    id: 'g9', titel: 'Die ich rief, die Geister', start: amBoden(-60, -132), xp: 300,
    stufen: [
      { art: 'reden', ziel: 'Juno hat Neuigkeiten', zeilen: [j('Schlechte Nachrichten. Veras Zeitschalter hören nicht mehr auf sie. Sie laden die Batterien immer weiter!'), j('Wenn das überläuft, geht das Licht nicht für eine Nacht aus, sondern für ein Jahr. Krankenhaus inklusive.'), f('Wie beim Zauberlehrling. Der Besen holt immer noch mehr Wasser.')] },
      { art: 'ringe', ziel: 'Unterbrich den Stromkreis: durch alle Ringe!', ringe: strecke([[-60, -120], [-120, -150], [-190, -120], [-150, -40], [-70, -50]]), frist: 100 },
      { art: 'suchen', ziel: 'Zieh die drei Hauptstecker auf den Türmen', orte: [blick('Herderkirche'), blick('Schlossturm'), blick('Jakobskirche')] },
      { art: 'jagd', ziel: 'Eine Drohne klaut den Hauptschalter. Hinterher!', weg: strecke([[-60, -150], [-120, -170], [-180, -110], [-130, -40], [-60, -70]]), tempo: 9.2 },
      { art: 'reden', ziel: 'Vera meldet sich', zeilen: [f('Mist. Sie hat ihn abgeworfen. Er liegt oben auf dem Theater.'), v('Flo … die Drohne sollte nur aufpassen. Jetzt lässt sie niemanden mehr an den Schalter. Auch mich nicht.'), v('Und ich komme da nicht hinauf. Ich habe das nie gewollt.'), f('Dann hole ich ihn. Und dann drücken wir ihn zusammen.')] },
    ],
  },
  {
    id: 'g10', titel: 'Mehr Licht!', start: amBoden(-205, 45), xp: 600,
    stufen: [
      { art: 'hin', ziel: 'Lauf zum Theaterplatz', ort: amBoden(-262, 2), nah: 18 },
      { art: 'ringe', ziel: 'Über die Dächer, bevor die Batterien überlaufen!', ringe: strecke([[-240, -30], [-205, -20], [-200, 40], [-240, 60]]), frist: 75 },
      { art: 'hin', ziel: 'Hol den Hauptschalter vom Nationaltheater', ort: aufHaus('Nationaltheater'), nah: 7, frist: 70 },
      { art: 'reden', ziel: 'Triff Vera', ort: amBoden(-262, 6), zeilen: [v('Vierzig Jahre habe ich dafür gesorgt, dass es nie dunkel wird. Und dann fragt mich mein Enkel, was ein Stern ist.'), g('„Mehr Licht!“, soll ich am Ende gesagt haben. Vielleicht meinte ich ja die Sterne.'), j('Flo? Der Stadtrat hört mit. Das Krankenhaus läuft auf Notstrom. Sie sagen … eine Stunde. Ganz offiziell.'), f('Eine Stunde Dunkelheit. Sie drücken den Schalter, Frau Knoten.'), v('Knoten. Mit K. Du hast es richtig gesagt.')], wahl: [{ text: 'Alle nach oben schauen!', antwort: v('Da. Siehst du sie? Alle auf einmal.') }, { text: 'Licht aus!', antwort: v('Endlich. Hallo, ihr da oben.') }] },
    ],
    danach: [j('Seitdem macht Weimar einmal im Jahr das Licht aus. Sie nennen es die Knotennacht.'), j('Und du? Ab nach draußen. Da fehlen noch Blätter, Seiten und Sprünge. Und ich brauche eine Bratwurst.')],
  },
];

// --- Zufälliges in der Stadt ---
type Art = 'schalter' | 'retten' | 'drohne' | 'eilpaket' | 'bude' | 'verflogen' | 'rollen';
/** Zweiundzwanzig kleine Geschichten. `ziel` und `dann` sind die Schritte. „Katze“ am Anfang heißt: Dort sitzt wirklich eine Katze. */
const EREIGNISSE: readonly { art: Art; titel: string; ziel: string; dann?: string; ware?: 'eis' | 'wurst' }[] = [
  { art: 'schalter', titel: 'Licht aus!', ziel: 'Schalte die Zeitschalter auf den Dächern ab' },
  { art: 'schalter', titel: 'Wäsche im Wind', ziel: 'Sammle die Wäsche ein, die auf die Dächer geweht ist' },
  { art: 'schalter', titel: 'Drei Bälle, drei Dächer', ziel: 'Hol die Bälle der 4b von den Dächern' },
  { art: 'schalter', titel: 'Verstopfte Rinnen', ziel: 'Zieh das Laub aus den Regenrinnen, bevor es regnet' },
  { art: 'retten', titel: 'Katze auf dem Dach', ziel: 'Bring die Katze zu ihrem Menschen' },
  { art: 'retten', titel: 'Katze am Schornstein', ziel: 'Die Katze wollte sich nur wärmen. Trag sie hinunter' },
  { art: 'retten', titel: 'Ausgesperrt', ziel: 'Hilf dem Hausmeister vom Dach' },
  { art: 'retten', titel: 'Die Leiter ist weg', ziel: 'Hol den Dachdecker herunter, er hat gleich Feierabend' },
  { art: 'drohne', titel: 'Diebische Drohne', ziel: 'Hol das gestohlene Paket zurück' },
  { art: 'drohne', titel: 'Die Brille fliegt', ziel: 'Eine Drohne hat Opas Brille. Hinterher!' },
  { art: 'drohne', titel: 'Drohne außer Rand und Band', ziel: 'Fang die Drohne ein, bevor sie in die Ilm fällt' },
  { art: 'eilpaket', titel: 'Eilpaket', ziel: 'Nimm das Paket mit', dann: 'Bring es aufs Dach, bevor die Post zumacht' },
  { art: 'eilpaket', titel: 'Geburtstag auf der Dachterrasse', ziel: 'Hol die Torte ab', dann: 'Bring sie aufs Dach, bevor alle singen' },
  { art: 'eilpaket', titel: 'Noten vergessen', ziel: 'Nimm die Noten der Trompeterin mit', dann: 'Sie spielt gleich oben auf dem Dach. Beeil dich' },
  { art: 'eilpaket', titel: 'Der Schornsteinfeger friert', ziel: 'Hol die Thermoskanne ab', dann: 'Bring ihm den Tee, solange er heiß ist' },
  { art: 'bude', titel: 'Heiße Ware', ware: 'wurst', ziel: 'Hol die Bratwürste am Grill ab', dann: 'Liefere sie, solange sie heiß sind' },
  { art: 'bude', titel: 'Hunger auf der Baustelle', ware: 'wurst', ziel: 'Hol sechs Bratwürste für die Bauleute', dann: 'Bring sie hin, bevor die Pause um ist' },
  { art: 'bude', titel: 'Hitzefrei', ware: 'eis', ziel: 'Hol das Eis für die 4b ab', dann: 'Bring es hin, bevor alles tropft' },
  { art: 'verflogen', titel: 'Verflogen', ziel: 'Eine Drohne hat ein Päckchen auf dem falschen Dach abgelegt. Hol es', dann: 'Bring es hinunter auf die Straße' },
  { art: 'verflogen', titel: 'Der fliegende Hut', ziel: 'Der Wind hat einen Hut aufs Dach geweht. Hol die Schachtel', dann: 'Bring ihn hinunter, bevor es zieht' },
  { art: 'verflogen', titel: 'Hausaufgaben auf dem Dach', ziel: 'Kein Hund, wirklich der Wind! Hol den Ranzen vom Dach', dann: 'Bring ihn hinunter, gleich klingelt es' },
  { art: 'rollen', titel: 'Zwiebelsalat', ziel: 'Schieb drei Zwiebeln oder Fässer in den Kreis. Lauf einfach dagegen' },
];
export const EREIGNIS_ZAHL = EREIGNISSE.length;
export function ereignis(nr: number, h: { x: number; z: number }): Auftrag {
  const w = rng(`ereignis-${nr}`);
  const weitweg = (o: Ort) => Math.hypot(o.x - h.x, o.z - h.z);
  // Ein paar Gassen entfernt, nie genau hier.
  const moeglich = SZENEN.filter((o) => weitweg(o) > 70 && weitweg(o) < 230);
  const ort = moeglich.length ? w.waehlen(moeglich) : SZENEN.reduce((a, b) => (Math.abs(weitweg(b) - 120) < Math.abs(weitweg(a) - 120) ? b : a));
  const oben = dach(ort.x, ort.z);
  const fern = SZENEN.reduce((a, b) => { const q = (o: Ort) => Math.abs(Math.hypot(o.x - ort.x, o.z - ort.z) - 190); return q(b) < q(a) ? b : a; });
  const { art, titel, ziel, dann = '', ware } = EREIGNISSE[reihum('ereignisse', EREIGNISSE.length, nr)]!;
  const id = `e-${nr}`;
  const eilig = (o: Ort, q = 7.5) => Math.round(14 + Math.hypot(o.x - ort.x, o.z - ort.z) / q);
  switch (art) {
    case 'retten': return { id, titel, start: oben, xp: 60, stufen: [{ art: 'retten', ziel, von: [oben], nach: ort, frist: 90 }] };
    case 'drohne': return { id, titel, start: ort, xp: 80, stufen: [{ art: 'jagd', ziel, weg: strecke([[ort.x, ort.z], [fern.x, fern.z], [(ort.x + fern.x) / 2 + 40, (ort.z + fern.z) / 2 - 40]]), tempo: 8.8 }] };
    case 'eilpaket': { const o = dach(fern.x, fern.z); return { id, titel, start: ort, xp: 70, stufen: [{ art: 'hin', ziel, ort, nah: 5 }, { art: 'hin', ziel: dann, ort: o, nah: 8, frist: eilig(o), traegt: 'paket' }] }; }
    case 'bude': { const b = w.waehlen(BUDEN.filter((q) => q.art === ware)); const o = SZENEN.reduce((a, c) => { const q = (p: Ort) => Math.abs(Math.hypot(p.x - b.x, p.z - b.z) - 150); return q(c) < q(a) ? c : a; }); return { id, titel, start: { x: b.x, y: b.y, z: b.z }, xp: 75, stufen: [{ art: 'hin', ziel, ort: { x: b.x, y: b.y, z: b.z }, nah: 5 }, { art: 'hin', ziel: dann, ort: o, nah: 6, frist: Math.round(14 + Math.hypot(o.x - b.x, o.z - b.z) / 8), traegt: ware! }] }; }
    case 'rollen': return { id, titel, start: amBoden(6, 9), xp: 90, stufen: [{ art: 'rollen', ziel, nach: amBoden(-6, -8), r: 5.5, anzahl: 3 }] };
    case 'verflogen': return { id, titel, start: ort, xp: 65, stufen: [{ art: 'hin', ziel, ort: oben, nah: 5 }, { art: 'hin', ziel: dann, ort, nah: 5, frist: 45, traegt: 'paket' }] };
    default: { const rund = DAECHER.filter((q) => q.b * q.t >= 80 && q.dach !== 'spitz' && freiesDach(q) && Math.hypot(q.x - ort.x, q.z - ort.z) < 75).sort((a, b) => Math.hypot(a.x - ort.x, a.z - ort.z) - Math.hypot(b.x - ort.x, b.z - ort.z)); const drei = [rund[0], rund[Math.floor(rund.length / 2)], rund[rund.length - 1]].filter((q, i, l) => q && l.indexOf(q) === i).map((q) => aufDach(q!)); return { id, titel, start: ort, xp: 70, stufen: [{ art: 'suchen', ziel, orte: drei.length ? drei : [oben], frist: 80 }] }; }
  }
}
export const sprungauftrag = (q: Sprung): Auftrag => ({ id: q.id, titel: q.name, start: q.von, xp: 30, stufen: [{ art: 'sprung', ziel: `${q.weit} Meter bis zur Mitte`, sprung: q, sterne: 1 }] });
export const rennauftrag = (r: (typeof RENNEN)[number]): Auftrag => ({ id: r.id, titel: r.name, start: r.start, xp: 40, stufen: [{ art: 'ringe', ziel: 'Durch alle Ringe!', ringe: r.ringe, frist: Math.round(r.gold * 1.9) }] });
export const kuerauftrag = (q: Kuerplatz): Auftrag => ({ id: q.id, titel: q.name, start: q.ort, xp: 30, stufen: [{ art: 'kuer', ziel: 'Sammle Punkte mit Tricks', ort: q.ort, dauer: KUER_LANG, marken: q.marken }] });

/** Eine Trial-Sektion oder eine Dachlinie: von Tor zu Tor, jeder Fuß am Boden zählt. */
export const sektionauftrag = (q: Sektion): Auftrag => ({ id: q.id, titel: q.name, start: q.start, xp: 40, stufen: [{ art: 'sektion', ziel: q.oben ? 'Von First zu First bis ins Kissen' : 'Von Tor zu Tor', sektion: q, frist: q.frist, sterne: 1 }] });

/** Hin und zurück über alles, was dasteht. Die Uhr läuft, sobald Flo die Startlinie verlässt. */
export const parcoursauftrag = (q: Parcours): Auftrag => ({ id: q.id, titel: q.name, start: q.start, xp: 40, stufen: [{ art: 'parcours', ziel: 'Hin und zurück, über jedes Hindernis', parcours: q, frist: Math.round(q.gold * 3) }] });
export const probenauftrag = (q: Probe): Auftrag => ({ id: q.id, titel: q.name, start: q.ort, xp: 40, stufen: [{ art: 'probe', ziel: q.folge.map((w) => w.name).join(q.egal ? ', ' : ' → '), probe: q }] });
export const lavaauftrag = (q: Lava): Auftrag => ({ id: q.id, titel: q.name, start: q.daecher[0]!, xp: 60, stufen: [{ art: 'lava', ziel: 'Der Boden ist Lava! Nur über die Dächer', lava: q }] });
export const duellauftrag = (q: Rivale): Auftrag => ({ id: q.id, titel: `F-L-O-H gegen ${q.wer}`, start: q.ort, xp: 80, stufen: [{ art: 'reden', ziel: `Hör ${q.wer} zu`, ort: q.ort, zeilen: [sagt(q.wer)(q.gruss)] }, { art: 'duell', ziel: 'Mach nach, was du siehst', rivale: q }] });
export const zurufauftrag = (q: Zuruf): Auftrag => ({ id: q.id, titel: q.name, start: q.ort, xp: 40, stufen: [{ art: 'zuruf', ziel: 'Mach, was Tilda ruft', zuruf: q }] });

// --- Ablauf ---
export type Lauf = { a: Auftrag; stufe: number; zahl: number; uhr: number; erledigt: number[]; traegt: number | null; drohne: { s: number; x: number; y: number; z: number; /** Ein Flüchtender: was er gerade macht, wohin er schaut, wie lange er schon rennt. */ art?: 'lauf' | 'satz' | 'kletter' | 'japst'; blick?: number; atem?: number } | null; aktiv: boolean; slalom?: Slalom | null; kick?: Kick | null; versteck?: Versteck | null; /** Turmspringen: die Noten, und was schon gezeigt wurde. */ noten?: number[]; gezeigt?: string[]; /** Sprungprobe: gerade in der Luft, und der Abstand der letzten Landung zur Mitte. */ fliegt: boolean; d: number | null; /** Trial: abgesetzte Füße. Lava: Bodenberührungen. Zuruf: Patzer. */ fuss: number; duell: Duell | null; /** Läuft eine Rauferei, steht sie hier. */ kampf: Kampf | null; /** Großeinsatz: ab welcher Truppe es nach einer Niederlage weitergeht. */ ab?: number };
export const laufAnfang = (a: Auftrag): Lauf => ({ a, stufe: 0, zahl: 0, uhr: 0, erledigt: [], traegt: null, drohne: null, aktiv: false, fliegt: false, d: null, fuss: 0, duell: null, kampf: null });
export type Meldung = 'welle' | 'weg' | 'weiter' | 'geschafft' | 'gescheitert' | 'ring' | 'fund' | 'aufgenommen' | 'abgesetzt' | 'daneben' | 'fuss' | 'zurueck' | null;
/** Was in diesem Bild geschah. `seite` ist der Stand der gefundenen Seiten, `rollt` die Zahl der Dinge im Kreis. */
export type Passiert = Partial<Record<Lernen, number>> & { rollt?: number; /** Punkte einer eben gezählten Kür, und ob noch eine offen ist. */ kuer?: number; offen?: boolean; /** Fertige Tricks und Kunststücke dieses Bildes, der Reihe nach. */ folge?: string[]; /** Eine Kür ging eben verloren. */ sturz?: boolean; /** Ein Sprung ins Schwimmbecken: Höhe, fertige Tricks, und ob einer unfertig war. */ platsch?: { tief: number; teile: string[]; offen: boolean }; /** Der Stand der Partie, und was am Bratwurststand in der Kasse ist, sobald Feierabend ist. */ kick?: Kick; kasse?: number; versteck?: Versteck; /** Das Kajak ist angestoßen. */ rums?: boolean; /** Abgesetzte Füße und Abgänge in diesem Bild. */ fuss?: number; abgang?: number };
const weit = (a: Ort, b: Ort) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function naechste(l: Lauf): { l: Lauf; meldung: Meldung } {
  const letzte = l.stufe + 1 >= l.a.stufen.length;
  return { l: { ...laufAnfang(l.a), stufe: l.stufe + 1, /* Wer am Boden liegt, bleibt da. */ kampf: l.kampf && offen(l.kampf) === 0 ? l.kampf : null }, meldung: letzte ? 'geschafft' : 'weiter' };
}
/** So weit hört ein Lauscher, und bis zu diesem Tempo hört er nichts. */
export const LAUSCHT = 13;
export const LEISE = 4.4;
/** Von vorn an der laufenden Stufe: Scheitern kostet nichts als Zeit. */
export const nochmal = (l: Lauf): Lauf => ({ ...laufAnfang(l.a), stufe: l.stufe });

/** Wie lange ein Flüchtender am Stück rennt und wie lange er danach nach Luft schnappt, in Sekunden. */
export const rennpause = (uhr: number): [number, number] => [Math.max(4, 11 - uhr / 9), Math.min(5, 2.4 + uhr / 40)];
export function auftragTakt(alt: Lauf, h: Held, p: Passiert, dt: number, langsam = 1): { l: Lauf; meldung: Meldung; duell?: DuellEreignis[] } {
  const s = alt.a.stufen[alt.stufe];
  if (!s) return { l: alt, meldung: null };
  const l: Lauf = { ...alt, erledigt: [...alt.erledigt] };
  // Auf „Leicht“ ist die Uhr nachsichtiger.
  const frist = 'frist' in s && s.frist ? s.frist * langsam : undefined;
  if (l.aktiv || s.art === 'hin') l.uhr += dt;
  if (frist && l.uhr > frist) return { l: nochmal(l), meldung: 'gescheitert' };
  switch (s.art) {
    case 'reden': case 'verdacht': case 'vergleich': return { l, meldung: null };
    case 'lernen': {
      if (s.was === 'seite') l.zahl = Math.max(l.zahl, p.seite ?? 0);
      else l.zahl += p[s.was] ?? 0;
      return l.zahl >= s.anzahl ? naechste(l) : { l, meldung: null };
    }
    case 'hin': return weit(h, s.ort) < s.nah ? naechste(l) : { l, meldung: null };
    case 'schleichen': {
      if (weit(h, s.ort) < s.nah) return naechste(l);
      const naehe = Math.max(0, ...s.lauscher.map((o) => 1 - weit(h, o) / LAUSCHT));
      const luft = h.modus === 'luft';
      const laut = h.modus === 'boden' ? Math.max(0, Math.hypot(h.vx, h.vz) - LEISE) / 5 : 0;
      let d = l.d ?? 0;
      if (l.fliegt && h.modus === 'boden') d += 0.45 * naehe;
      l.fliegt = luft;
      // Direkt vor der Nase hört einen jeder atmen.
      const drauf = s.lauscher.some((o) => weit(h, o) < 1.8) ? 1.6 : 0;
      const mehr = laut * naehe * 2.6 + drauf;
      d = mehr > 0.02 ? d + (mehr / langsam) * dt : Math.max(0, d - 0.3 * dt);
      l.d = d;
      return d >= 1 ? { l: nochmal(l), meldung: 'gescheitert' } : { l, meldung: null };
    }
    case 'ringe': {
      const r = s.ringe[l.zahl]!;
      if (Math.hypot(h.x - r.x, h.z - r.z) > 5 || Math.abs(h.y + 1 - r.y) > 6) return { l, meldung: null };
      l.zahl += 1; l.aktiv = true;
      return l.zahl >= s.ringe.length ? naechste(l) : { l, meldung: 'ring' };
    }
    case 'boot': return h.modus === 'boot' ? naechste(l) : { l, meldung: null };
    case 'slalom': {
      if (h.modus !== 'boot') return { l, meldung: null };
      l.aktiv = true;
      const { q, fertig } = slalomTakt(l.slalom ?? slalomAnfang(h.x, h.z), s.kurs, h.x, h.z, !!p.rums, dt);
      l.slalom = q; l.zahl = q.punkte;
      if (!fertig) return { l, meldung: q.was === 'tor' ? 'ring' : null };
      if (kuerSterne(q.punkte, s.kurs.marken) < 1) return { l: { ...nochmal(l), zahl: q.punkte }, meldung: 'gescheitert' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, zahl: q.punkte } };
    }
    case 'versteck': {
      if (p.versteck) l.versteck = p.versteck;
      const v = l.versteck; l.zahl = Math.floor(v?.punkte ?? 0); l.aktiv = true;
      if (v?.phase !== 'aus') return { l, meldung: null };
      if (kuerSterne(l.zahl, versteckMarken(s.spiel)) < 1) return { l: { ...nochmal(l), zahl: l.zahl, versteck: v }, meldung: 'gescheitert' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, zahl: l.zahl } };
    }
    case 'fussball': case 'wurst': case 'kasse': case 'lift': {
      if (p.kick) l.kick = p.kick;
      const [punkte, aus, marken] = s.art === 'fussball' ? [l.kick ? l.kick.tore[0] - l.kick.tore[1] : 0, !!l.kick?.vorbei, KICKMARKEN] : [p.kasse ?? 0, p.kasse !== undefined, s.schicht.marken];
      l.zahl = punkte; l.aktiv = true;
      if (!aus) return { l, meldung: null };
      if (kuerSterne(punkte, marken) < 1) return { l: { ...nochmal(l), zahl: punkte, kick: l.kick ?? null }, meldung: 'gescheitert' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, zahl: punkte } };
    }
    case 'springen': {
      if (!p.platsch) return { l, meldung: null };
      l.noten = [...(l.noten ?? []), sprungnote(p.platsch.tief, p.platsch.teile, p.platsch.offen, l.gezeigt)]; l.gezeigt = [...(l.gezeigt ?? []), ...p.platsch.teile]; l.aktiv = true;
      l.zahl = l.noten.reduce((a, b) => a + b, 0);
      if (l.noten.length < s.anzahl && !(s.anzahl === 1 && l.zahl < s.marken[0])) return { l, meldung: 'fund' };
      if (kuerSterne(l.zahl, s.marken) < 1) return { l: { ...nochmal(l), zahl: l.zahl }, meldung: s.anzahl === 1 ? 'daneben' : 'gescheitert' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, zahl: l.zahl } };
    }
    case 'parcours': {
      if (!l.aktiv) { l.aktiv = Math.hypot(h.x - s.parcours.start.x, h.z - s.parcours.start.z) > 1.2; return { l, meldung: null }; }
      if (!torGenommen(s.parcours, s.parcours.tore[l.zahl]!, h)) return { l, meldung: null };
      l.zahl += 1;
      return l.zahl >= s.parcours.tore.length ? naechste(l) : { l, meldung: 'ring' };
    }
    case 'suchen': {
      const i = s.orte.findIndex((o, n) => !l.erledigt.includes(n) && weit(h, o) < (s.nah ?? 5));
      if (i < 0) return { l, meldung: null };
      l.erledigt.push(i); l.aktiv = true;
      return l.erledigt.length >= s.orte.length ? naechste(l) : { l, meldung: 'fund' };
    }
    case 'jagd': {
      if (s.wer) {
        // Er rennt wirklich über die Dächer, bekommt aber mit der Zeit Seitenstechen: erst selten, dann oft. Am Ende des Wegs gibt er auf.
        const f = fluchtweg(s.weg); const d = l.drohne ?? { s: 0, ...fluchtort(f, 0), art: 'lauf' as const, atem: 0 };
        const ab = weit(h, d);
        if (!l.aktiv && ab > 45) return { l: { ...l, drohne: d }, meldung: null };
        l.aktiv = true;
        const [renn, pause] = rennpause(l.uhr); let atem = (d.atem ?? 0) + dt; const o0 = fluchtort(f, d.s);
        const ende = d.s >= f.lang - 0.5; if (atem > renn + pause) atem = 0;
        // Verschnauft wird nur, wo er sicher steht, nie mitten im Sprung. Ist Flo weit weg, wartet er und ruft.
        const steht = ende || (o0.art === 'lauf' && (atem > renn || ab > 60));
        const s2 = steht ? d.s : Math.min(f.lang, d.s + s.tempo * Math.max(0.62, 0.95 - l.uhr / 220) * (o0.art === 'kletter' ? 0.65 : 1) * dt);
        if (!steht && atem > renn) atem = renn;
        const o = fluchtort(f, s2);
        l.drohne = { s: s2, x: o.x, y: o.y, z: o.z, blick: o.blick, art: steht ? 'japst' : o.art, atem };
        return weit(h, l.drohne) < 3.6 ? naechste(l) : { l, meldung: null };
      }
      const lang = (n: number) => weit(s.weg[n]!, s.weg[n + 1]!);
      const d = l.drohne ?? { s: 0, ...s.weg[0]! };
      // Sie wartet, bis man kommt, und wird langsamer, wenn man weit zurückliegt.
      const ab = weit(h, d);
      if (!l.aktiv && ab > 45) return { l: { ...l, drohne: d }, meldung: null };
      l.aktiv = true;
      // Ihr Akku lässt nach: Nach einer Minute hat sie jeder.
      let ort = d.s + s.tempo * (ab > 55 ? 0.4 : ab > 30 ? 0.75 : 1) * Math.max(0.45, 1 - l.uhr / 120) * dt;
      const gesamt = s.weg.slice(1).reduce((q, _, n) => q + lang(n), 0);
      ort %= gesamt;
      let [n, rest] = [0, ort];
      while (rest > lang(n)) { rest -= lang(n); n++; }
      const q = rest / lang(n);
      const [a, b] = [s.weg[n]!, s.weg[n + 1]!];
      l.drohne = { s: ort, x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q + 2, z: a.z + (b.z - a.z) * q };
      return ab < 4.2 ? naechste(l) : { l, meldung: null };
    }
    case 'sprung': {
      const { von, nach } = s.sprung;
      if (!l.fliegt) {
        // Bereit ist, wer auf der Absprungstelle steht. Abgehoben wird irgendwo auf dem Weg zum Ziel.
        if (h.modus === 'boden' && weit(h, von) < 3) l.aktiv = true;
        if (l.aktiv && h.modus === 'luft') l.fliegt = true;
        else if (l.aktiv && weit(h, von) > 12) l.aktiv = false;
        return { l, meldung: null };
      }
      if (h.modus === 'luft') return { l, meldung: null };
      l.fliegt = false;
      // Ein kleiner Hüpfer auf dem Startdach zählt nicht.
      if (h.modus === 'boden' && Math.hypot(h.x - von.x, h.z - von.z) < 9 && Math.abs(h.y - von.y) < 3) return { l, meldung: null };
      l.aktiv = false;
      l.d = h.modus === 'boden' && Math.abs(h.y - nach.y) < 2.5 ? Math.hypot(h.x - nach.x, h.z - nach.z) : 99;
      if (sprungSterne(l.d) < s.sterne) return { l, meldung: 'daneben' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, d: l.d } };
    }
    case 'kuer': {
      // Die Uhr läuft ab dem ersten Sprung. Eine Kür, die beim Schlusspfiff noch offen ist, zählt noch.
      if (!l.aktiv) { l.aktiv = h.modus !== 'boden'; return { l, meldung: null }; }
      l.zahl += p.kuer ?? 0;
      const ende = s.dauer * langsam;
      if (l.uhr < ende || (p.offen && l.uhr < ende + 7)) return { l, meldung: null };
      if (kuerSterne(l.zahl, s.marken) < 1) return { l: nochmal(l), meldung: 'gescheitert' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, zahl: l.zahl } };
    }
    case 'sektion': {
      const q = s.sektion;
      const t = q.tore[l.zahl]!;
      const letztes = l.zahl === q.tore.length - 1;
      if (h.modus === 'boden' && Math.hypot(h.x - t.x, h.z - t.z) < t.r && Math.abs(h.y - t.y) < 0.45) {
        l.zahl += 1; l.aktiv = true;
        if (!letztes) return { l, meldung: 'ring' };
        if (sektionSterne(l.fuss) < s.sterne) return { l: nochmal(l), meldung: 'gescheitert' };
        const n = naechste(l);
        return n.meldung === 'geschafft' ? { ...n, l: { ...n.l, fuss: l.fuss, uhr: l.uhr } } : n;
      }
      // Zwischen den Toren ist der Boden tabu. Auf dem Dach gilt als unten, wer vom Steg gerutscht ist.
      const von = stelle(q, l.zahl);
      const unten = q.oben ? (letztes ? h.modus === 'boden' && h.y < t.y - 0.6 : h.y < Math.min(von.y, t.y) - 2.4) : l.zahl > 0 && h.modus === 'boden' && h.y < grund(h.x, h.z) + 0.3;
      const mehr = (l.zahl > 0 || q.oben ? p.fuss ?? 0 : 0) + (unten ? 1 : 0);
      l.fuss += mehr;
      if (l.fuss >= FUSS_MAX) return { l: nochmal(l), meldung: 'gescheitert' };
      return { l, meldung: unten ? 'zurueck' : mehr ? 'fuss' : null };
    }
    case 'probe': {
      const q = probeTakt(s.probe, l.erledigt, { ...(p.folge ? { folge: p.folge } : {}), gezaehlt: p.kuer !== undefined, sturz: !!p.sturz });
      l.erledigt = q.erledigt; l.zahl = q.erledigt.length;
      return q.was === 'geschafft' ? naechste(l) : { l, meldung: q.was };
    }
    case 'lava': {
      const d = s.lava.daecher;
      const z = d[l.zahl + 1]!;
      if (h.modus === 'boden' && Math.hypot(h.x - z.x, h.z - z.z) < 7 && Math.abs(h.y - z.y) < 3.4) {
        l.zahl += 1; l.aktiv = true;
        if (l.zahl < d.length - 1) return { l, meldung: 'ring' };
        const n = naechste(l);
        return { ...n, l: { ...n.l, fuss: l.fuss, uhr: l.uhr } };
      }
      if (h.modus !== 'boden' || h.y > grund(h.x, h.z) + 0.3) return { l, meldung: null };
      l.fuss += 1;
      return l.fuss >= FUSS_MAX ? { l: nochmal(l), meldung: 'gescheitert' } : { l, meldung: 'zurueck' };
    }
    case 'duell': {
      const q = duellTakt(l.duell ?? DUELL_NEU, s.rivale, { boden: h.modus === 'boden', fertig: p.folge ?? [], sturz: !!p.sturz }, dt, langsam);
      l.duell = q.d;
      if (q.d.phase !== 'ende' || q.d.t < 2.2) return { l, meldung: null, duell: q.ereignisse };
      return q.d.er >= 4 ? { ...naechste(l), duell: q.ereignisse } : { l: nochmal(l), meldung: 'gescheitert' };
    }
    case 'zuruf': {
      const nr = l.erledigt[0] ?? 0;
      // Die Zeit läuft ab dem ersten Sprung, und wer gerade in der Luft ist, darf fertig drehen.
      if (!l.aktiv) { l.aktiv = h.modus !== 'boden'; if (!l.aktiv) return { l, meldung: null }; }
      const q = zuruf(s.zuruf, nr);
      const da = (p.folge ?? []).includes(q.art);
      const patzer = !!p.sturz || !!p.abgang || (l.uhr > q.zeit * langsam && h.modus === 'boden');
      if (!da && !patzer) return { l, meldung: null };
      l.erledigt = [nr + 1]; l.uhr = 0;
      if (da) { l.zahl += 1; return { l, meldung: 'ring' }; }
      l.fuss += 1;
      if (l.fuss < PATZER_MAX) return { l, meldung: 'daneben' };
      if (kuerSterne(l.zahl, s.zuruf.marken) < 1) return { l: nochmal(l), meldung: 'gescheitert' };
      const n = naechste(l);
      return { ...n, l: { ...n.l, zahl: l.zahl } };
    }
    case 'rauferei': {
      const k = l.kampf;
      if (!l.aktiv || !k) {
        // Nach einem verlorenen Versuch ist kurz Ruhe.
        if (l.d && l.d > 0) { l.d -= dt; return { l, meldung: null }; }
        if (Math.hypot(h.x - s.ort.x, h.z - s.ort.z) > 13 || Math.abs(h.y - s.ort.y) > 7) return { l, meldung: null };
        l.aktiv = true; l.zahl = Math.min(l.ab ?? 0, s.truppen.length - 1); const da = l.zahl ? truppe(kampfAnfang(), s.truppen[l.zahl]!, s.ort, h, s.zaeh) : wartend({ ...l, kampf: null })!; l.kampf = { ...da, leute: da.leute.map((g) => ({ ...g, blick: Math.atan2(h.z - g.z, h.x - g.x) })) };
        if (s.helfer) l.kampf = helferStellen(l.kampf, s.helfer, h, s.ort);
        return { l, meldung: 'welle' };
      }
      // Beim Großeinsatz geht es bei der Truppe weiter, die ihn umgehauen hat. Fünf Truppen zweimal wären zu viel verlangt.
      if (k.herzen <= 0) return { l: { ...nochmal(l), ...(s.helfer ? { ab: l.zahl } : {}) }, meldung: 'gescheitert' };
      // Eine Rauferei wandert über den Platz. Weggelaufen ist nur, wer auch keinen mehr um sich hat.
      if (Math.hypot(h.x - s.ort.x, h.z - s.ort.z) > ABBRUCH && !k.leute.some((g) => steht(g) && Math.hypot(g.x - h.x, g.z - h.z) < 25)) return { l: nochmal(l), meldung: 'weg' };
      if (offen(k) > 0) return { l, meldung: null };
      // Kurz durchatmen, dann kommt die nächste Truppe. Ein Herz gibt es zurück.
      l.d = (l.d ?? 0) + dt;
      if (l.d < 1.4) return { l, meldung: null };
      l.d = null; l.zahl += 1;
      if (l.zahl >= s.truppen.length) return naechste(l);
      // Ist man dabei weit vom Platz abgekommen, kommt die nächste Truppe hierher.
      const w = Math.hypot(s.ort.x - h.x, s.ort.z - h.z);
      const fern = w > 28 && Math.abs(h.y - s.ort.y) < 7;
      const ort = fern ? { x: h.x + ((s.ort.x - h.x) / w) * 8, y: h.y, z: h.z + ((s.ort.z - h.z) / w) * 8 } : s.ort;
      l.kampf = truppe({ ...k, eile: s.herzAlle ? Math.max(0.4, 1 - l.zahl * 0.018) : 1, herzen: Math.min(k.voll, k.herzen + (l.zahl % (s.herzAlle ?? 1) === 0 ? 1 : 0)), schutz: 1 }, s.truppen[l.zahl]!, ort, h, /* Mit Blastern wäre „Immer weiter“ sonst nie zu Ende. */ (s.zaeh ?? 1) * (s.herzAlle && k.feuer.tank >= 0 ? 1 + l.zahl * 0.07 : 1));
      return { l, meldung: 'welle' };
    }
    case 'rollen': {
      const drin = p.rollt ?? 0;
      const mehr = drin > l.zahl;
      l.zahl = drin;
      return drin >= s.anzahl ? naechste(l) : { l, meldung: mehr ? 'fund' : null };
    }
    case 'retten': {
      if (l.traegt === null) {
        const i = s.von.findIndex((o, n) => !l.erledigt.includes(n) && weit(h, o) < 4.5);
        if (i < 0) return { l, meldung: null };
        l.traegt = i; l.aktiv = true;
        return { l, meldung: 'aufgenommen' };
      }
      if (weit(h, s.nach) > 7 || h.modus !== 'boden') return { l, meldung: null };
      l.erledigt.push(l.traegt); l.traegt = null;
      return l.erledigt.length >= s.von.length ? naechste(l) : { l, meldung: 'abgesetzt' };
    }
  }
}
export const gelesen = (l: Lauf) => naechste(l);

/** Wohin der Wegweiser zeigt. */
export function zielOrte(l: Lauf): Ort[] {
  const s = l.a.stufen[l.stufe];
  if (!s) return [];
  switch (s.art) {
    case 'schleichen': case 'verdacht': return [s.ort];
    case 'hin': return s.raet && l.uhr < s.raet ? [] : [s.ort];
    case 'reden': return s.ort ? [s.ort] : [];
    case 'vergleich': return [];
    case 'ringe': return s.ringe.slice(l.zahl, l.zahl + 1);
    case 'boot': return [s.ort];
    case 'slalom': { const t = naechstesTor(s.kurs, l.slalom ?? null); return t ? [ortVon(t, 0)] : [{ ...aufDerIlm(s.kurs.bis), y: WASSER }]; }
    case 'springen': return [ZEHNER];
    case 'suchen': return s.orte.filter((_, i) => !l.erledigt.includes(i));
    case 'jagd': return [l.drohne ?? s.weg[0]!];
    case 'retten': return l.traegt !== null ? [s.nach] : s.von.filter((_, i) => !l.erledigt.includes(i));
    case 'lernen': return s.orte ? [...s.orte] : [];
    case 'sprung': return [l.fliegt || (l.aktiv && !l.fliegt) ? s.sprung.nach : s.sprung.von];
    case 'rollen': return [s.nach];
    case 'kuer': return [];
    case 'sektion': return s.sektion.tore.slice(l.zahl, l.zahl + 1);
    case 'parcours': return s.parcours.tore.slice(l.zahl, l.zahl + 1).map((q) => ({ x: q.x, y: q.y, z: q.z }));
    case 'lava': return s.lava.daecher.slice(l.zahl + 1, l.zahl + 2);
    case 'rauferei': return l.aktiv ? [] : [s.ort];
    case 'probe': case 'duell': case 'zuruf': case 'versteck': case 'fussball': case 'wurst': case 'kasse': case 'lift': return [];
  }
}
/** Wer schon dasteht, während Flo noch unterwegs ist: Man soll die Bande sehen, bevor es losgeht. */
const wartende = new WeakMap<object, Kampf>();
export function wartend(l: Lauf | null): Kampf | null {
  if (!l || l.kampf) return null;
  const [s, n] = [l.a.stufen[l.stufe], l.a.stufen[l.stufe + 1]];
  const q = s?.art === 'rauferei' ? s : s?.art === 'hin' && n?.art === 'rauferei' && Math.hypot(n.ort.x - s.ort.x, n.ort.z - s.ort.z) < 40 ? n : null;
  if (!q) return null;
  // Immer mit dem Gesicht nach Süden, sonst stünden sie beim Loslegen plötzlich woanders.
  if (!wartende.has(q)) wartende.set(q, truppe(kampfAnfang(), q.truppen[0]!, q.ort, { x: q.ort.x, z: q.ort.z + 8 }, q.zaeh));
  return wartende.get(q)!;
}
/** Wo die drei stehen, die man befragt: zwei links, einer rechts. Geradeaus stünde Flo selbst davor. */
export const verdachtOrt = (o: Ort, i: number): Ort => ({ x: o.x + [-1.7, -0.92, 1.05][i]!, y: o.y, z: o.z - 3.1 + [0.35, 0, 0.1][i]! });
/** Wer gerade wo auftritt: Wer in der Geschichte spricht, steht schon da, wenn man kommt, und bleibt noch einen Schritt lang. */
export type Auftreten = { id: PersonId | GanoveId | 'frau' | 'mann'; ort: Ort; redet: boolean; ablauf?: 'winkt' | 'schaut' | 'steht' | 'hocke' | 'fliegt' | 'sitzt' | 'jubelt' | 'rennt' | 'japst' | 'klettert'; nr?: number; tempo?: number; /** Drehung um die Hüfte und die Blickrichtung dabei. */ dreh?: { um: 'x' | 'y' | 'schraeg'; w: number }; blick?: number };
export function auftritteVon(l: Lauf | null, naechster: Auftrag | null, uhr: number, /** Zu Fuß und ohne Auftrag warten die Gegner auf ihren Plätzen. */ frei: Ort | null = null): Auftreten[] {
  const sd = l?.a.stufen[l.stufe];
  if (sd?.art === 'duell') { const q = rivaleBild(l!.duell ?? DUELL_NEU); const o = sd.rivale.ort; return [{ id: sd.rivale.wer, ort: { x: o.x, y: o.y + q.hoch, z: o.z }, redet: false, ablauf: q.ablauf, dreh: { um: q.achse, w: q.dreh } }]; }
  if (sd?.art === 'jagd' && sd.wer) { const w = l!.drohne ?? fluchtort(fluchtweg(sd.weg), 0); const art = l!.drohne?.art; return [{ id: sd.wer, nr: 0, ort: { x: w.x, y: w.y, z: w.z }, redet: false, ablauf: !l!.aktiv ? 'winkt' : art === 'japst' ? 'japst' : art === 'satz' ? 'fliegt' : art === 'kletter' ? 'klettert' : 'rennt', ...(l!.aktiv && w.blick !== undefined ? { blick: w.blick } : {}), tempo: 1.6 }]; }
  if (sd?.art === 'schleichen') return sd.lauscher.map((ort, nr) => ({ id: 'autonom', nr, ort, redet: false, ablauf: 'schaut' }));
  // Wer gleich befragt wird, steht schon da, sobald Flo unterwegs ist: nebeneinander, mit dem Gesicht zu ihm.
  const dran = sd?.art === 'verdacht' ? sd : sd?.art === 'hin' || sd?.art === 'reden' ? l!.a.stufen[l!.stufe + 1] : undefined;
  if (dran?.art === 'verdacht') return [...(sd?.art === 'verdacht' ? [] : geschichteAuftritte(l, naechster, uhr)), ...dran.leute.map((q, i): Auftreten => ({ id: q.id, nr: q.nr, ort: verdachtOrt(dran.ort, i), redet: false, ablauf: 'steht', blick: Math.PI / 2 }))];
  const wartet: Auftreten[] = frei && !l ? RIVALEN.filter((q) => Math.hypot(q.ort.x - frei.x, q.ort.z - frei.z) < 60).map((q) => ({ id: q.wer, ort: q.ort, redet: false, ablauf: Math.hypot(q.ort.x - frei.x, q.ort.z - frei.z) < 7 ? 'winkt' : 'schaut' })) : [];
  const wache = frei && !l ? [WACHE, WACHE_FRAUENPLAN].find((o) => Math.hypot(o.x - frei.x, o.z - frei.z) < 70) : undefined;
  if (wache) for (const [i, id] of (['Brandt', 'Wieland'] as const).entries()) wartet.push({ id, ort: { x: wache.x - i * 1.1, y: wache.y, z: wache.z - i * 0.5 }, redet: false, ablauf: i ? 'schaut' : 'steht' });
  const dazu = geschichteAuftritte(l, naechster, uhr);
  return [...dazu, ...wartet.filter((q) => !dazu.some((w) => w.id === q.id))];
}
function geschichteAuftritte(l: Lauf | null, naechster: Auftrag | null, uhr: number): Auftreten[] {
  const a = l?.a ?? naechster;
  if (!a) return [];
  const nr = l?.stufe ?? 0;
  for (const i of [nr, nr + 1, nr - 1]) {
    const s = a.stufen[i];
    if (s?.art === 'reden' && s.ort) {
      const ort = s.ort;
      const wer = [...new Set(s.zeilen.map((q) => q.wer))].filter((w): w is PersonId => w !== 'Flo' && w !== 'Juno' && w !== 'Tim' && !ausDerBande(w));
      return wer.filter((w) => { const p = PERSONEN.find((q) => q.id === w); return !p?.ort || weit(personOrt(p, uhr), ort) > 4; }).map((id, k) => ({ id, ort: { x: ort.x + (k % 2 ? -1.1 : k ? 1.1 : 0), y: ort.y, z: ort.z - (k ? 0.5 : 0) }, redet: i === nr && !!l }));
    }
  }
  const s = a.stufen[nr];
  // Bei den kleinen Aufträgen wartet jemand am Ziel und winkt.
  if (l && s?.art === 'retten' && a.id.startsWith('e-')) return [{ id: 'frau', ort: s.nach, redet: false, ablauf: 'winkt', nr: 3 }];
  if (l && s?.art === 'hin' && a.id.startsWith('e-')) return [{ id: s.traegt ? 'frau' : 'mann', ort: s.ort, redet: false, ablauf: 'winkt', nr: 5 }];
  return [];
}
/** Sieht man das Ziel, oder ist ein Haus dazwischen? Nur für die Anzeige. */
export const verdeckt = (h: Ort, o: Ort) => { const d = weit(h, o); return d > 1 && strahl(h.x, h.y + 1.6, h.z, (o.x - h.x) / d, (o.y + 1 - h.y - 1.6) / d, (o.z - h.z) / d, d - 2) !== null; };
