import { sagt, type Auftrag, type Lauf, type Stufe } from './auftrag';
import { haus } from './stadt';
import { first } from './dinge';
import { amBoden, strecke, type Ort } from './orte';
import { REVIERE } from './faelle';
import { WACHE } from './personen';
import { GROSSEINSAETZE, TATORTE, grossVon, verstaerkt } from './grosseinsaetze';
import { reihum } from './ruhe';

export { TATORTE };

/**
 * Tim am Funk — rein, getestet. Ronni: „Man braucht irgendeinen Sinn dafür, warum man die zerschlägt.“ Und: „Während man da rumhüpft, kommt eine
 * Nachricht rein, über Funk, der hat ja einen Knopf im Ohr.“
 *
 * Tim wohnt ganz oben im Langen Jakob und sieht mit dem Fernglas die ganze Stadt. Erst darf man in Ruhe Taler sammeln und sich umsehen, nach
 * einer Viertelstunde meldet er sich zum ersten Mal, danach alle paar Minuten. Jedes Mal passiert gerade etwas, und man will hin. Hinter allem
 * steckt derselbe: jemand, der sich „der Sammler“ nennt. Acht Einsätze, der letzte ist sein großer Coup.
 */
export type Einsatz = { id: string; name: string; text: string; /** Was Tim durchgibt, Satz für Satz. */ funk: readonly string[]; /** Was am Ende wieder da ist. */ gerettet: string; ort: Ort; koepfe: readonly ('gangster' | 'glatze' | 'autonom' | 'punk' | 'hund' | 'chef' | 'zoff' | 'psst')[]; stufen: readonly Stufe[] };
const [f, t, b, w, s] = [sagt('Flo'), sagt('Tim'), sagt('Brandt'), sagt('Wieland'), sagt('Sammler')];
const [ga, gl, ka, pu, ch] = [sagt('Gangster'), sagt('Glatze'), sagt('Kapuze'), sagt('Punk'), sagt('Chef')];
const oben = (name: string): Ort => { const h = haus(name); return { x: h.x, y: first(h), z: h.z }; };
/** Vor der Musikhochschule, vor dem Museum und auf dem Markt werden die Sachen wieder abgegeben. */
const [HOCHSCHULE, MUSEUM, MARKT] = [amBoden(76, 58), amBoden(-190, -276), amBoden(8, -10)];

export const EINSAETZE: readonly Einsatz[] = [
  {
    id: 'n-plan', name: 'Der Plan am Bolzplatz', text: 'Goldketten, ein Lieferwagen und ein Grundriss vom Museum', ort: REVIERE.bolzplatz, koepfe: ['gangster', 'glatze'], gerettet: 'Der Grundriss vom Bauhaus-Museum',
    funk: ['Flo! Hier ist Tim. Hörst du mich? Ich hab dir den Knopf ins Ohr gesteckt, als du geschlafen hast.', 'Ich schau gerade mit dem Fernglas zum Bolzplatz. Da stehen fünf mit Goldketten um einen Plan. Vom Museum!', 'Die wollen das Bauhaus-Museum ausräumen. Komm ganz schnell!'],
    stufen: [
      { art: 'rauferei', ziel: 'Schnapp dir den Plan', ort: REVIERE.bolzplatz, truppen: [['gangster', 'gangster'], ['gangster', 'glatze', 'gangster']] },
      { art: 'reden', ziel: 'Nimm den Plan', zeilen: [f('Tim, ich hab ihn. Alle Türen vom Museum sind drauf. Und die Uhrzeiten vom Wachmann.'), ga('Uff. Der bezahlt uns doch bloß. Wir sollten nur tragen!'), f('Wer bezahlt euch?'), ga('Keine Ahnung! Er nennt sich „der Sammler“. Immer Zylinder, immer Handschuhe.'), t('Ein Sammler, der klaut. Flo, das ist erst der Anfang. Ich bleib am Fernglas!')] },
    ],
  },
  {
    id: 'n-ringe', name: 'Raub beim Goldschmied', text: 'Schwarze Kapuzen räumen das Schaufenster am Herderplatz leer', ort: REVIERE.herder, koepfe: ['autonom'], gerettet: 'Zwölf goldene Ringe und eine Krone',
    funk: ['Flo, Alarm am Herderplatz! Beim Goldschmied geht die Sirene.', 'Vier in Schwarz, und einer hat eine Krone auf dem Kopf. Eine echte!', 'Die sind gleich weg. Beeil dich!'],
    stufen: [
      { art: 'rauferei', ziel: 'Halt die Räuber am Herderplatz auf', ort: REVIERE.herder, truppen: [['autonom', 'autonom'], ['autonom', 'autonom', 'autonom']] },
      { art: 'reden', ziel: 'Schau in die Tasche', zeilen: [f('Die Ringe sind da. Aber wo ist die Krone?'), t('Auf dem Dach! Da rennt noch einer. Sie rutscht ihm dauernd über die Augen!')] },
      { art: 'jagd', wer: 'autonom', ziel: 'Hol dir die Krone zurück', weg: strecke([[-66, -110], [-130, -150], [-180, -110], [-120, -60], [-60, -90]]), tempo: 9 },
      { art: 'reden', ziel: 'Nimm die Krone', zeilen: [f('Hab sie! Steht mir die?'), t('Du siehst aus wie der König von der Bratwurstbude.'), ka('Der Sammler wird sauer. Der wollte nur die Krone. „Für mein Regal“, hat er gesagt.')] },
    ],
  },
  {
    id: 'n-geige', name: 'Die Geige für eine Million', text: 'Mitten im Konzert ist sie weg. Dreihundert Jahre alt und unbezahlbar', ort: TATORTE.demokratie, koepfe: ['punk', 'gangster'], gerettet: 'Eine Geige, dreihundert Jahre alt',
    funk: ['Flo, du glaubst es nicht. In der Musikhochschule ist mitten im Konzert das Licht ausgegangen.', 'Als es wieder an war, war die Geige weg! Dreihundert Jahre alt. Eine Million wert!', 'Vor der Tür stehen welche und werfen mit Flaschen, damit keiner rauskommt. Los!'],
    stufen: [
      { art: 'rauferei', ziel: 'Mach den Platz vor der Hochschule frei', ort: TATORTE.demokratie, truppen: [['punk', 'punk'], ['punk', 'gangster', 'gangster', 'punk']] },
      { art: 'reden', ziel: 'Wo ist die Geige?', zeilen: [pu('Die ham wir gar nich! Die is schon aufm Schlossturm. Da holt sie einer ab.'), f('Auf dem TURM?'), t('Ich seh sie! Da steht der Koffer, ganz oben. Hinauf mit dir, bevor der Abholer kommt!')] },
      { art: 'hin', ziel: 'Klettere auf den Schlossturm', ort: oben('Schlossturm'), nah: 8 },
      { art: 'hin', ziel: 'Bring die Geige zurück zur Hochschule', ort: HOCHSCHULE, nah: 6, traegt: 'paket' },
      { art: 'reden', ziel: 'Gib die Geige ab', zeilen: [f('Eine Geige, einmal quer über die Dächer. Kein Kratzer.'), t('Horch! Sie spielen schon wieder weiter.'), f('Klingt schöner als deine Durchsagen.'), t('Frechheit. Ende der Durchsage.')] },
    ],
  },
  {
    id: 'n-geld', name: 'Der Geldtransporter', text: 'Der Chef hat sich mitten auf den Bahnhofsplatz gestellt', ort: TATORTE.bahnhof, koepfe: ['chef', 'gangster'], gerettet: 'Ein Koffer voll Geld',
    funk: ['Flo, Bahnhofsplatz, SOFORT! Da steht ein Geldtransporter mit offenen Türen.', 'Und davor der Chef. Du weißt schon, der losrennt wie ein Stier. Der hat den Wagen einfach umgerannt!', 'Der Fahrer sitzt auf der Laterne. Hol ihn da runter, also: räum unten auf!'],
    stufen: [
      { art: 'rauferei', ziel: 'Stell den Chef am Bahnhof', ort: TATORTE.bahnhof, truppen: [['gangster', 'gangster', 'gangster'], ['chef', 'gangster']] },
      { art: 'reden', ziel: 'Frag nach dem Koffer', zeilen: [ch('Och nee. Du schon wieder.'), f('Wo ist der Geldkoffer?'), ch('Ein Koffer fehlt. Den hat der mit dem Zylinder mitgenommen. Für den braucht er das Geld, für seinen „großen Coup“.'), t('Großer Coup? Das klingt nicht gut. Der Koffer liegt auf dem Bahnhofsdach, ich seh ihn blinken!')] },
      { art: 'hin', ziel: 'Hol den Koffer vom Bahnhofsdach', ort: oben('Hauptbahnhof'), nah: 9 },
      { art: 'hin', ziel: 'Bring dem Fahrer den Koffer', ort: TATORTE.bahnhof, nah: 6, traegt: 'paket' },
      { art: 'reden', ziel: 'Gib den Koffer ab', zeilen: [f('Alles noch drin. Ich hab nicht mal gezählt.'), t('Der Fahrer sagt danke. Und ob du ihm von der Laterne helfen kannst.')] },
    ],
  },
  {
    id: 'n-moped', name: 'Tims Moped', text: 'Jetzt ist es persönlich', ort: REVIERE.gerber, koepfe: ['glatze', 'punk'], gerettet: 'Tims Moped, fast ganz',
    funk: ['Flo … Mein Moped ist weg.', 'Das himmelblaue! Drei Jahre hab ich daran geschraubt! Und jetzt seh ich es in der Gerberstraße, und einer hupt dauernd damit!', 'Bitte. Schnell. Die malen schon Flammen drauf!'],
    stufen: [
      { art: 'rauferei', ziel: 'Hol Tims Moped zurück', ort: REVIERE.gerber, truppen: [['glatze', 'glatze'], ['punk', 'glatze', 'punk', 'glatze']] },
      { art: 'reden', ziel: 'Schau dir das Moped an', zeilen: [f('Tim? Es ist noch da. Aber eine Flamme ist schon drauf.'), t('… Wie sieht sie aus?'), f('Eigentlich ganz gut.'), t('Dann lass sie dran.'), gl('Der Sammler hat gesagt, wir sollen dich ablenken, Kleiner. Während du hier bist, ist er im Museum!'), t('WAS?! Moment, ich dreh das Fernglas …')] },
    ],
  },
  {
    id: 'n-museum', name: 'Kunstraub im Bauhaus-Museum', text: 'Sie haben es wirklich getan', ort: TATORTE.museum, koepfe: ['autonom', 'gangster'], gerettet: 'Ein Bild aus dem Bauhaus-Museum',
    funk: ['Flo, sie sind im Museum! Jetzt gerade! Ein Bild fliegt aus dem Fenster!', 'Unten fangen sie es mit einem Bettlaken auf. Die haben das geübt!', 'Du kennst doch ihren Plan. Schneid ihnen den Weg ab!'],
    stufen: [
      { art: 'rauferei', ziel: 'Schneid ihnen am Museum den Weg ab', ort: TATORTE.museum, truppen: [['autonom', 'gangster', 'autonom'], ['gangster', 'autonom', 'autonom', 'gangster']] },
      { art: 'reden', ziel: 'Zähl die Bilder', zeilen: [f('Elf Bilder. Auf dem Plan waren zwölf.'), t('Nummer zwölf flitzt gerade über die Dächer. Hinterher!')] },
      { art: 'jagd', wer: 'gangster', ziel: 'Hol das zwölfte Bild ein', weg: strecke([[-150, -250], [-190, -200], [-240, -140], [-200, -60], [-130, -100], [-120, -160]]), tempo: 9.3 },
      { art: 'hin', ziel: 'Bring das Bild zurück ins Museum', ort: MUSEUM, nah: 6, traegt: 'bild' },
      { art: 'reden', ziel: 'Gib das Bild ab', zeilen: [f('Drei Kreise und ein Strich. Das ist eine Million wert?'), t('Dreh es mal um.'), f('… Drei Kreise und ein Strich. Aber jetzt gefällt es mir besser.'), t('Auf der Rückseite klebt was. Ein Zettel! „Samstag, Schloss. Alles oder nichts. S.“')] },
    ],
  },
  {
    id: 'n-zwiebel', name: 'Die goldene Zwiebel', text: 'Ohne sie gibt es keinen Zwiebelmarkt', ort: TATORTE.theater, koepfe: ['zoff', 'punk'], gerettet: 'Die goldene Zwiebel von Weimar',
    funk: ['Flo, das ist jetzt wirklich ernst. Die goldene Zwiebel ist weg!', 'Die vom Zwiebelmarkt! Seit über dreihundert Jahren gibt es den, und ohne die Zwiebel fängt er nicht an!', 'Zoff steht vor dem Theater und benutzt sie als Mikrofon. Man hört ihn bis zu mir!'],
    stufen: [
      { art: 'rauferei', ziel: 'Nimm Zoff die Zwiebel ab', ort: TATORTE.theater, truppen: [['punk', 'autonom', 'punk'], ['zoff', 'punk', 'autonom']] },
      { art: 'reden', ziel: 'Nimm die Zwiebel', zeilen: [sagt('Zoff')('Manno! Die hatte einen super Klang!'), f('Das ist eine Zwiebel.'), sagt('Zoff')('Der Sammler wollte sie eh nicht mehr. Der hat gesagt, heute Nacht holt er was Größeres. Viel größer.')] },
      { art: 'hin', ziel: 'Bring die Zwiebel zum Markt', ort: MARKT, nah: 6, traegt: 'pokal' },
      { art: 'reden', ziel: 'Gib die Zwiebel ab', zeilen: [f('Tim, warum muss ich eigentlich weinen?'), t('Weil du so glücklich bist?'), f('Nee. Zwiebel.')] },
    ],
  },
  {
    id: 'n-coup', name: 'Der große Coup', text: 'Heute Nacht holt der Sammler das ganze Schloss leer', ort: TATORTE.burg, koepfe: ['psst', 'chef', 'zoff'], gerettet: 'Das ganze Schloss, und Weimar hat seine Ruhe',
    funk: ['Flo. Es ist so weit. Vor dem Schloss stehen drei Lastwagen.', 'Und alle sind da. Der Chef. Psst. Alle Banden auf einmal. Und einer mit Zylinder dirigiert sie!', 'Der Sammler will das ganze Schloss ausräumen. Ich hab die Kommissare gerufen, aber die brauchen zehn Minuten. Du musst ihn aufhalten!'],
    stufen: [
      { art: 'rauferei', ziel: 'Halt die Banden am Schloss auf', ort: TATORTE.burg, truppen: [['gangster', 'glatze', 'gangster'], ['psst', 'autonom', 'autonom'], ['chef', 'glatze', 'punk']] },
      { art: 'reden', ziel: 'Da ist er!', zeilen: [s('Bravo, bravo. Du bist also der Junge, der mir alles kaputt macht.'), f('Du bist der Sammler. Gib auf!'), s('Aufgeben? Ich habe mir auch solche Federsohlen gekauft. Adieu!'), t('Er haut ab! Übers Dach! Flo, den kriegst du!')] },
      { art: 'jagd', wer: 'Sammler', ziel: 'Fang den Sammler', weg: strecke([[60, -60], [20, -110], [-30, -110], [-66, -110], [-130, -150], [-180, -110], [-240, -140], [-200, -60], [-120, -40]]), tempo: 9.6 },
      { art: 'reden', ziel: 'Hör zu, was er sagt', zeilen: [s('Uff. Schon gut. Ich kann nicht mehr. Diese Sohlen drücken fürchterlich.'), f('Warum klaust du das alles? Du kannst doch gar nicht alles anschauen.'), s('Eben! Ich wollte alles für mich allein haben. Und dann saß ich davor, und keiner war da, dem ich es zeigen konnte.'), f('Dafür gibt es Museen.')] },
      { art: 'hin', ziel: 'Bring ihn zu den Kommissaren am Schloss', ort: WACHE, nah: 7 },
      { art: 'reden', ziel: 'Übergib den Sammler', ort: WACHE, zeilen: [b('Der Sammler. Den suchen wir seit elf Jahren.'), w('In vier Ländern. Und du fängst ihn mit Turnschuhen.'), f('Tim hat ihn gesehen. Mit dem Fernglas.'), t('Ich hab nur durchgeguckt.'), b('Sag deinem Tim, die Stadt Weimar bedankt sich. Euch beiden.'), t('Flo? … Ich glaub, da hinten auf dem Markt passiert schon wieder was. Ich meld mich!')] },
    ],
  },
];
export const einsatzVon = (id: string): Einsatz | undefined => EINSAETZE.find((q) => q.id === id) ?? grossVon(id);

// --- Wann er sich meldet, alles in Sekunden Spielzeit ---
/** Die ersten fünf Minuten gehören Flo allein: ein paar Taler sammeln, die Steuerung kennenlernen. Eine Viertelstunde war viel zu lang. */
export const ERSTER_FUNK = 300;
export const NAECHSTER_FUNK = 420;
/** Wer „Später“ sagt oder nicht antwortet. */
export const SPAETER = 420;
/** So lange wartet Tim auf eine Antwort. */
export const FUNK_WARTET = 24;
/**
 * Was als Nächstes kommt. Nach je zwei kleinen Einsätzen ein großer; sind die kleinen geschafft, nur noch große, und zwar ohne Ende: Beim zweiten
 * Mal neu gemischt. Vorher war Tim nach acht Einsätzen für immer still, und genau dann waren Flo und seine Freunde richtig drin.
 */
export function naechsterEinsatz(geschafft: readonly string[], grosse = 0): Einsatz {
  const klein = EINSAETZE.find((q) => !geschafft.includes(q.id)); const gross = GROSSEINSAETZE.find((q) => !geschafft.includes(q.id));
  const [nk, ng] = [EINSAETZE.filter((q) => geschafft.includes(q.id)).length, GROSSEINSAETZE.filter((q) => geschafft.includes(q.id)).length];
  if (klein && !(gross && Math.floor(nk / 2) > ng)) return klein;
  return gross ?? GROSSEINSAETZE[reihum('gross', GROSSEINSAETZE.length, grosse)]!;
}
/** So viele kommen bei einem Großeinsatz dazu: je Wiedersehen einer mehr, und einer für die, die schon alles können. */
export const staerke = (grosse: number, stufe: number) => Math.floor(grosse / GROSSEINSAETZE.length) + (stufe >= 15 ? 1 : 0);
/** Beim zweiten Mal klingt Tim anders. */
export const funkspruch = (q: Einsatz, nochmal: boolean, mittendrin = false): readonly string[] => (mittendrin ? [`Flo, wir sind noch nicht fertig: ${q.name}!`, 'Die anderen warten schon auf dich. Weiter geht es genau da, wo du aufgehört hast.'] : nochmal ? [`Flo, hier ist Tim. Die haben nichts gelernt! Schon wieder: ${q.name}.`, 'Du weißt ja, wie es geht. Beeil dich!'] : q.funk);
/** Mitten im Kapitel darf er stören, solange dort gerade nichts läuft: Dann wartet die Geschichte und geht danach genau dort weiter. */
export function stoertNicht(l: Lauf | null): boolean {
  if (!l) return true;
  const q = l.a.stufen[l.stufe];
  return /^g\d/.test(l.a.id) && !!q && !l.aktiv && l.traegt === null && (q.art === 'lernen' || q.art === 'suchen' || (q.art === 'reden' && !!q.ort) || (q.art === 'hin' && !q.frist && !q.raet && !q.traegt));
}
/** So viele Sekunden hat man für den Weg. Reicht für jeden, der wirklich losläuft; wer rechtzeitig da ist, bekommt mehr Taler. */
export const eileFuer = (von: { x: number; z: number }, nach: { x: number; z: number }) => Math.round(Math.max(30, Math.min(170, 18 + Math.hypot(nach.x - von.x, nach.z - von.z) / 6.5)) / 5) * 5;
export const PUENKTLICH_TALER = 40;
export const einsatzauftrag = (q: Einsatz, von: { x: number; z: number } | null, mehr = 0): Auftrag => ({ id: q.id, titel: q.name, start: q.ort, xp: grossVon(q.id) ? 500 : 180, stufen: [...(von ? [{ art: 'hin', ziel: `Schnell! ${q.stufen[0]!.ziel}`, ort: q.ort, nah: 22, eile: eileFuer(von, q.ort) } satisfies Stufe] : []), ...(grossVon(q.id) ? verstaerkt(q, mehr) : q.stufen)] });
