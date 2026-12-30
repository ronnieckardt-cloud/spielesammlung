import { beduerfnisse, bereit, einwohner, geldWeg, liefert, saft, veraltet, wunderFertig, type Abgeleitet, type Bau, type Welt } from './logik';
import { BAU, WUNDER, ZEITEN, jeZeit, nameVon, type Art, type Epoche, type Lager, type Ware } from './waren';

/**
 * Der rote Faden: sieben Kapitel, eins je Zeitalter, immer eine Aufgabe nach der anderen. Jede erklärt genau eine Sache.
 * Jedes Kapitel endet mit einem Wunderwerk, danach geht es ins nächste Zeitalter.
 */
export type Aufgabe = { titel: string; sagt: string; stand: (w: Welt, a: Abgeleitet) => [number, number]; gold: number; lohn?: Lager; /** Was man dafür baut, der Knopf „Zeigen“ öffnet es. */ bau?: Art; tafel?: 'handel' | 'schiffe'; /** Zeigt, was man aufrüsten kann. */ alt?: 'haus' | 'betrieb' | 'station'; /** Mehrere Gebäude nacheinander: Gezeigt wird immer das erste, das noch fehlt. */ kette?: readonly (readonly [Art, number])[]; /** Häuser dieser Stufe sollen wachsen. */ wachsen?: 0 | 1 | 2; /** An diesem Wunderwerk wird gebaut. */ wunder?: Art };
const zahl = (w: Welt, art: Art, insel?: number) => w.bauten.filter((b) => b.art === art && (insel === undefined || b.insel === insel)).length;
const bis = (ist: number, soll: number): [number, number] => [Math.max(0, Math.min(soll, Math.floor(ist))), soll];
const leute = (stufe: number, n: number) => (w: Welt) => bis(w.meiste[stufe]!, n);
const bau = (art: Art, n = 1, insel?: number) => (w: Welt) => bis(zahl(w, art, insel), n);
const gemacht = (k: Ware, n: number) => (w: Welt) => bis(w.gemacht[k] ?? 0, n);
const verkauft = (k: Ware, n: number) => (w: Welt) => bis(w.verkauftJe[k] ?? 0, n);
const neu = (zeit: number, n: number) => (w: Welt) => bis(w.bauten.filter((b) => b.art === 'haus' && b.zeit >= zeit).length, n);
const betriebe = (zeit: number, n: number) => (w: Welt) => bis(w.bauten.filter((b) => BAU[b.art].arbeit && (BAU[b.art].epoche ?? 0) < zeit && b.zeit >= zeit).length, n);
const station = (zeit: number) => (w: Welt) => bis(w.bauten.some((b) => b.art === 'station' && b.zeit >= zeit) ? 1 : 0, 1);
const wunder = (art: Art) => (w: Welt): [number, number] => { const b = w.bauten.find((q) => q.art === art); return [b ? Math.min(b.stufe, WUNDER[art]!.length) : 0, WUNDER[art]!.length]; };

type Kapitel = { jule: string; anfang: string; ende: string; aufgaben: readonly Aufgabe[] };
const LEUCHTTURM: readonly Aufgabe[] = [
  { titel: 'Leg den Grundstein', sagt: 'Bei Nacht laufen Schiffe auf die Felsen. Wir bauen einen Leuchtturm, und zwar den schönsten der Welt.', stand: bau('leuchtturm'), gold: 300, lohn: { stein: 8 }, bau: 'leuchtturm' },
  { titel: 'Vollende den Goldenen Leuchtturm', sagt: 'Tippe ihn an, dort steht, was er braucht. Liefere ruhig in kleinen Teilen.', stand: wunder('leuchtturm'), gold: 800, lohn: { holz: 20, stein: 10 }, wunder: 'leuchtturm' },
];
/** Steinzeit: Lohn gibt es nur in Waren, Geld ist noch nicht erfunden. */
const STEINZEITKAPITEL: Kapitel = {
  jule: 'Flinke Jule', anfang: 'Psst, hörst du das Meer? Hier bleiben wir. Unsere Sippe hat lange genug gewandert.', ende: 'Der Steinkreis steht! Wenn die Sonne genau durch das Tor scheint, ist der längste Tag des Jahres.',
  aufgaben: [
    { titel: 'Tritt einen Pfad aus', sagt: 'Zieh vom Bootsplatz aus einen Pfad ins Land, die weißen Felder zeigen dir den Anfang. Ohne Pfad findet niemand hin.', stand: (w) => bis(w.angebunden, 6), gold: 0, lohn: { holz: 6 }, bau: 'weg' },
    { titel: 'Bau drei Hütten', sagt: 'Aus Ästen und Fellen, direkt am Pfad. Geld gibt es noch nicht: Alles kostet nur, was darin steckt.', stand: bau('haus', 3), gold: 0, lohn: { holz: 10 }, bau: 'haus' },
    { titel: 'Sammle Holz', sagt: 'Such eine Stelle mit vielen Bäumen, die Prozentzahl zeigt dir, wie gut sie ist. Jeder Betrieb braucht drei Leute zum Anpacken.', stand: bau('holz'), gold: 0, lohn: { werkzeug: 3 }, bau: 'holz' },
    { titel: 'Fang Fische', sagt: 'Alle haben Hunger! Der Pfahlbau muss ans Ufer.', stand: bau('fischer'), gold: 0, lohn: { fisch: 10 }, bau: 'fischer' },
    { titel: 'Mach ein großes Feuer', sagt: 'Am Feuer trifft sich die ganze Sippe. Der Kreis zeigt, welche Hütten es erreicht.', stand: bau('markt'), gold: 0, lohn: { holz: 10 }, bau: 'markt' },
    { titel: 'Hol warme Felle', sagt: 'Der Winter kommt bestimmt. Die Jäger brauchen Wald, aber nicht denselben wie die Holzsammler.', stand: gemacht('fell', 3), gold: 0, lohn: { holz: 8, fisch: 6 }, bau: 'jaeger', kette: [['jaeger', 1]] },
    { titel: 'Such Feuerstein', sagt: 'Im Nordwesten steht ein Berg. Aus Feuerstein werden Klingen, scharf wie ein Messer.', stand: gemacht('stein', 4), gold: 0, lohn: { holz: 8 }, bau: 'steinbruch', kette: [['steinbruch', 1]] },
    { titel: 'Schleif eigenes Werkzeug', sagt: 'Der Steinschleifer macht aus Stein und Holz gute Beile. Zu kaufen gibt es sie nirgends!', stand: gemacht('werkzeug', 3), gold: 0, lohn: { stein: 5 }, bau: 'werkbank', kette: [['steinbruch', 1], ['werkbank', 1]] },
    { titel: '24 Leute am Feuer', sagt: 'Mehr Hütten, mehr Hände! Reichen sie nicht für alle Betriebe, geht jede Arbeit langsamer.', stand: (w) => bis(einwohner(w), 24), gold: 0, lohn: { werkzeug: 4 }, bau: 'haus' },
    { titel: 'Tausch mit dem Händler', sagt: 'Ab und zu kommt ein Einbaum vorbei. Sag, was du hergibst und was du dafür willst. Felle und Bernstein mag er am liebsten.', stand: (w) => bis(w.verkauft, 6), gold: 0, lohn: { fell: 5 }, tafel: 'handel' },
    { titel: 'Sä das erste Korn', sagt: 'Schau: Aus einem Korn werden viele! Wer sät, muss nie mehr weiterziehen. Das Feld braucht freie Wiese.', stand: gemacht('korn', 5), gold: 0, lohn: { holz: 10 }, bau: 'hof', kette: [['hof', 1]] },
    { titel: 'Stell den ersten Stein auf', sagt: 'Wir wollen wissen, wann die Tage wieder länger werden. Dafür brauchen wir einen Kreis aus riesigen Steinen.', stand: bau('steinkreis'), gold: 0, lohn: { stein: 6 }, bau: 'steinkreis' },
    { titel: 'Vollende den Steinkreis', sagt: 'Tippe ihn an, dort steht, was er braucht. Mit Rollen aus Holz und vielen Leuten bewegt man jeden Stein.', stand: wunder('steinkreis'), gold: 0, lohn: { stein: 10, holz: 15, fell: 6 }, wunder: 'steinkreis' },
  ],
};
const ANTIKEKAPITEL: Kapitel = {
  jule: 'Baumeisterin Jule', anfang: 'Salve! Aus den Hütten soll eine Stadt aus Stein werden. Und sieh mal, was hier glänzt: Wir haben Münzen geprägt!', ende: 'Die Hängenden Gärten blühen! Ein ganzer Berg aus Blumen, und wir haben ihn gebaut.',
  aufgaben: [
    { titel: 'Rüste vier Hütten auf', sagt: 'Mit Stein und ein paar Münzen wird aus einer Hütte ein festes Haus. Tippe eine alte Hütte an!', stand: neu(-1, 4), gold: 120, lohn: { stein: 5 }, alt: 'haus' },
    { titel: 'Verkauf für Silber', sagt: 'Früher musste der Händler genau das wollen, was du hattest. Jetzt zahlt er mit Münzen, und die nimmt jeder. Verkauf ihm etwas!', stand: (w) => bis(w.verkauft - (w.vorMuenzen ?? 0), 12), gold: 150, lohn: { werkzeug: 3 }, tafel: 'handel' },
    { titel: 'Web Tuch', sagt: 'Schafe geben Wolle, die Webstube macht Tuch daraus. Zwei Schäfereien füttern eine Webstube.', stand: gemacht('tuch', 3), gold: 150, lohn: { werkzeug: 3, holz: 10 }, bau: 'schaefer', kette: [['schaefer', 2], ['weberei', 1]] },
    { titel: 'Die ersten Bürger', sagt: 'Ein goldener Pfeil über einem Haus heißt: Hier sind alle glücklich. Tippe es an und bau es aus.', stand: leute(1, 12), gold: 200, lohn: { werkzeug: 4 }, wachsen: 0 },
    { titel: 'Bau einen Tempel', sagt: 'Bürger wollen Tuch und einen Tempel in der Nähe. Weiße Säulen, was sonst!', stand: bau('kapelle'), gold: 150, lohn: { holz: 10 }, bau: 'kapelle' },
    { titel: 'Brenn Krüge', sagt: 'Grab Lehm, wo der Boden rotbraun ist. Der Töpfer macht daraus Krüge für Öl, Wasser und Korn.', stand: gemacht('krug', 4), gold: 200, lohn: { stein: 6 }, bau: 'lehmgrube', kette: [['lehmgrube', 1], ['toepferei', 1]] },
    { titel: 'Pflanz einen Olivenhain', sagt: 'Oliven kann man essen, und ihr Öl leuchtet nachts in den Lampen. Ein Olivenbaum kann über tausend Jahre alt werden!', stand: gemacht('oliven', 5), gold: 200, lohn: { holz: 10 }, bau: 'olivenhain', kette: [['olivenhain', 1]] },
    { titel: 'Bessere Werkstätten', sagt: 'Auch Betriebe kann man aufrüsten, dann arbeiten sie schneller. Hol drei davon in die Antike.', stand: betriebe(-1, 3), gold: 200, lohn: { werkzeug: 5 }, alt: 'betrieb' },
    { titel: 'Verkauf 8 Krüge', sagt: 'Krüge aus Goldhafen sind am ganzen Meer berühmt. Stell im Handel ein, dass der Händler sie dir abkauft.', stand: verkauft('krug', 8), gold: 250, lohn: { holz: 10 }, tafel: 'handel' },
    { titel: '70 Einwohner', sagt: 'Straßen, Säulen, Statuen, jetzt fehlen nur noch Leute. Bau Häuser und bau sie aus.', stand: (w) => bis(einwohner(w), 70), gold: 250, lohn: { werkzeug: 5 }, bau: 'haus' },
    { titel: 'Leg den ersten Garten an', sagt: 'Auf der höchsten Terrasse sollen Bäume wachsen. Fang mit einem festen Sockel an.', stand: bau('gaerten'), gold: 300, lohn: { stein: 10 }, bau: 'gaerten' },
    { titel: 'Vollende die Hängenden Gärten', sagt: 'Krüge voller Wasser, Balken für die Hebewerke und ganz oben Olivenbäume.', stand: wunder('gaerten'), gold: 700, lohn: { holz: 20, stein: 10 }, wunder: 'gaerten' },
  ],
};
/** 1500 für alle, die schon in der Steinzeit begonnen haben: Fischer, Tuch und Bürger gibt es dann längst. */
const AUS_DER_ANTIKE: Kapitel = {
  jule: 'Kapitänin Jule', anfang: 'Ahoi! Tausend Jahre und mehr sind vergangen. Die Säulen sind umgefallen, aber die Stadt steht noch. Machen wir sie schöner als je zuvor!', ende: 'Der Goldene Leuchtturm leuchtet! Jetzt findet jedes Schiff nach Goldhafen.',
  aufgaben: [
    { titel: 'Bau Fachwerk', sagt: 'Starke Balken, dazwischen Lehm und Stroh: So baut man heute. Rüste sechs alte Häuser auf.', stand: neu(0, 6), gold: 200, lohn: { holz: 12 }, alt: 'haus' },
    { titel: '40 Bürger', sagt: 'Tuch, Tempel und Fisch, mehr braucht es nicht. Bau Siedlerhäuser aus.', stand: leute(1, 40), gold: 250, lohn: { ziegel: 6 }, wachsen: 0 },
    { titel: 'Brenn Ziegel', sagt: 'Händler wohnen in festen Häusern. Die Ziegelei brennt Ziegel aus Lehm.', stand: gemacht('ziegel', 6), gold: 200, lohn: { werkzeug: 5 }, bau: 'lehmgrube', kette: [['lehmgrube', 1], ['ziegelei', 1]] },
    { titel: 'Händler ziehen ein', sagt: 'Bau Bürgerhäuser weiter aus. Danach wollen die Leute Brot und eine Schule.', stand: leute(2, 12), gold: 300, lohn: { ziegel: 8 }, wachsen: 1 },
    { titel: 'Back Brot', sagt: 'Der Wind dreht jetzt die Mühlen! Zwei Kornhöfe versorgen eine Windmühle.', stand: gemacht('brot', 4), gold: 250, lohn: { ziegel: 8 }, bau: 'hof', kette: [['hof', 2], ['muehle', 1]] },
    { titel: 'Bau eine Lateinschule', sagt: 'Endlich lernen alle lesen! Eine Schule reicht für viele Häuser, stell sie mitten in die Stadt.', stand: bau('schule'), gold: 300, lohn: { werkzeug: 6 }, bau: 'schule' },
    { titel: 'Verkauf 8 Brot', sagt: 'Die Matrosen auf dem Festland haben schon alles probiert. Am liebsten essen sie Brot aus Goldhafen!', stand: verkauft('brot', 8), gold: 300, lohn: { ziegel: 6 }, tafel: 'handel' },
    ...LEUCHTTURM,
  ],
};
export const KAPITEL: Record<Epoche, Kapitel> = jeZeit<Kapitel>(STEINZEITKAPITEL, ANTIKEKAPITEL,
  {
    jule: 'Kapitänin Jule', anfang: 'Land in Sicht! Hier bauen wir eine Stadt, von der man noch in hundert Jahren erzählt.', ende: 'Der Goldene Leuchtturm leuchtet! Jetzt findet jedes Schiff nach Goldhafen.',
    aufgaben: [
      { titel: 'Leg eine Straße an', sagt: 'Zieh vom Kontor aus eine Straße ins Land, die weißen Felder zeigen dir den Anfang. Ohne Straße kommt kein Karren ans Ziel.', stand: (w) => bis(w.angebunden, 8), gold: 100, bau: 'weg' },
      { titel: 'Bau vier Hütten', sagt: 'Jetzt fehlen noch Leute. Stell die Hütten direkt an die Straße.', stand: bau('haus', 4), gold: 100, lohn: { holz: 12 }, bau: 'haus' },
      { titel: 'Bau einen Holzfäller', sagt: 'Ohne Holz kein Haus. Such eine Stelle mit vielen Bäumen, die Prozentzahl zeigt dir, wie gut sie ist.', stand: bau('holz'), gold: 80, lohn: { werkzeug: 3 }, bau: 'holz' },
      { titel: 'Bau eine Fischerhütte', sagt: 'Deine Siedler haben Hunger. Die Hütte muss ans Ufer.', stand: bau('fischer'), gold: 80, lohn: { werkzeug: 3 }, bau: 'fischer' },
      { titel: 'Bau einen Marktplatz', sagt: 'Der Kreis zeigt, welche Häuser er erreicht. Mit Fisch und Markt sind Siedler glücklich.', stand: bau('markt'), gold: 100, lohn: { holz: 10 }, bau: 'markt' },
      { titel: '30 Einwohner', sagt: 'Bau mehr Häuser am Markt. Mehr Leute bringen mehr Steuern.', stand: (w) => bis(einwohner(w), 30), gold: 150, lohn: { werkzeug: 5 }, bau: 'haus' },
      { titel: 'Web Tuch', sagt: 'Schafe geben Wolle, die Weberei macht Tuch daraus. Zwei Schäfereien füttern eine Weberei.', stand: gemacht('tuch', 3), gold: 150, lohn: { werkzeug: 4, holz: 10 }, bau: 'schaefer', kette: [['schaefer', 2], ['weberei', 1]] },
      { titel: 'Die ersten Bürger', sagt: 'Ein goldener Pfeil über einem Haus heißt: Hier sind alle glücklich. Tippe es an und bau es aus.', stand: leute(1, 12), gold: 200, lohn: { werkzeug: 4 }, wachsen: 0 },
      { titel: 'Brich Steine', sagt: 'Aus Holz allein wird keine Stadt. Im Nordwesten steht ein Berg: Bau dort einen Steinbruch und zieh eine Straße hin.', stand: gemacht('stein', 4), gold: 200, lohn: { werkzeug: 4 }, bau: 'steinbruch', kette: [['steinbruch', 1]] },
      { titel: 'Bau eine Kapelle', sagt: 'Bürger wollen Tuch und eine Kapelle in der Nähe.', stand: bau('kapelle'), gold: 150, lohn: { holz: 10 }, bau: 'kapelle' },
      { titel: 'Handle mit dem Händler', sagt: 'Alle paar Minuten legt ein Händler an. Stell im Handel ein, was er dir abkaufen soll, zum Beispiel alles Tuch über 15.', stand: (w) => bis(w.verkauft, 10), gold: 200, lohn: { werkzeug: 5 }, tafel: 'handel' },
      { titel: 'Brenn Ziegel', sagt: 'Händler wohnen in festen Häusern. Grab Lehm, wo der Boden rotbraun ist, und bau eine Ziegelei.', stand: gemacht('ziegel', 6), gold: 200, lohn: { werkzeug: 5 }, bau: 'lehmgrube', kette: [['lehmgrube', 1], ['ziegelei', 1]] },
      { titel: 'Händler ziehen ein', sagt: 'Bau Bürgerhäuser weiter aus. Danach wollen die Leute Brot und eine Schule.', stand: leute(2, 12), gold: 300, lohn: { ziegel: 8 }, wachsen: 1 },
      { titel: 'Back Brot', sagt: 'Kornfelder brauchen freie Wiese. Zwei Kornhöfe versorgen eine Windmühle.', stand: gemacht('brot', 4), gold: 250, lohn: { ziegel: 8 }, bau: 'hof', kette: [['hof', 2], ['muehle', 1]] },
      { titel: 'Bau eine Lateinschule', sagt: 'Endlich lernen alle lesen! Eine Schule reicht für viele Häuser, stell sie mitten in die Stadt.', stand: bau('schule'), gold: 300, lohn: { werkzeug: 6 }, bau: 'schule' },
      ...LEUCHTTURM,
    ],
  },
  {
    jule: 'Postmeisterin Jule', anfang: 'Jule heiße ich, wie meine Ururgroßmutter. Die Welt ist größer geworden, und wir wollen sie sehen!', ende: 'Das Schloss ist fertig! Könige reisen an, nur um es anzuschauen.',
    aufgaben: [
      { titel: 'Grab Sand am Strand', sagt: 'Alle reden von Fenstern aus klarem Glas! Dafür brauchen wir Sand.', stand: bau('sandgrube'), gold: 200, lohn: { werkzeug: 4 }, bau: 'sandgrube' },
      { titel: 'Schmilz Glas', sagt: 'Die Glashütte macht aus zwei Sand und etwas Holz ein Glas.', stand: gemacht('glas', 5), gold: 300, lohn: { ziegel: 5 }, bau: 'glashuette', kette: [['sandgrube', 1], ['glashuette', 1]] },
      { titel: 'Rüste sechs Häuser auf', sagt: 'Deine Häuser sind noch von 1500. Mit Glas und etwas Gold holst du sie in unsere Zeit. Tippe ein altes Haus an!', stand: neu(1, 6), gold: 300, lohn: { glas: 4 }, alt: 'haus' },
      { titel: 'Bau eine Poststation', sagt: 'Mit Kutschen reist jede Nachricht schneller. Dann kommt der Händler öfter und nimmt doppelt so viel mit.', stand: bau('station'), gold: 400, lohn: { holz: 15 }, bau: 'station' },
      { titel: 'Entdecke die Eiseninsel', sagt: 'Im Nordosten liegt eine Insel voller Erz. Bau dort ein Kontor ans Ufer.', stand: bau('kontor', 1, 1), gold: 300, lohn: { holz: 15 }, bau: 'kontor' },
      { titel: 'Kauf ein Schiff', sagt: 'Es bringt Holz und Werkzeug hinüber und Erz zurück. Die Linie stellst du unter Schiffe ein.', stand: (w) => bis(w.schiffe.length, 1), gold: 300, lohn: { werkzeug: 6 }, tafel: 'schiffe' },
      { titel: 'Schmiede eigenes Werkzeug', sagt: 'Eine Mine auf der Eiseninsel, eine Schmiede daheim, und das Schiff dazwischen.', stand: (w) => [Math.min(1, zahl(w, 'mine', 1)) + Math.min(1, zahl(w, 'schmiede')) + (w.lager[0]!.erz > 0 || w.bauten.some((b) => b.art === 'schmiede' && (b.vorrat.erz ?? 0) > 0) ? 1 : 0), 3], gold: 400, lohn: { ziegel: 10 }, bau: 'mine', kette: [['mine', 1], ['schmiede', 1]] },
      { titel: 'Segle in den Süden', sagt: 'Weit im Südosten wächst Kakao an den Bäumen! Bau ein Kontor auf der Gewürzinsel und einen Kakaogarten.', stand: (w) => [Math.min(1, zahl(w, 'kontor', 2)) + Math.min(1, zahl(w, 'kakaogarten')), 2], gold: 400, lohn: { werkzeug: 6 }, bau: 'kontor', kette: [['kontor', 3], ['kakaogarten', 1]] },
      { titel: 'Koch Schokolade', sagt: 'Ein zweites Schiff holt den Kakao. Die Schokoladenküche macht daraus das Beste, was es gibt.', stand: gemacht('schoko', 3), gold: 500, lohn: { ziegel: 8 }, bau: 'schokohaus', kette: [['kakaogarten', 1], ['schokohaus', 1]] },
      { titel: 'Hol Gewürze', sagt: 'Pfeffer, Zimt und Vanille: Reiche Kaufleute geben alles dafür.', stand: gemacht('gewuerz', 6), gold: 500, lohn: { ziegel: 10, werkzeug: 5 }, bau: 'plantage', kette: [['plantage', 1]] },
      { titel: 'Kaufleute ziehen ein', sagt: 'Bau Händlerhäuser aus. Kaufleute zahlen die meisten Steuern.', stand: leute(3, 16), gold: 600, lohn: { ziegel: 12 }, wachsen: 2 },
      { titel: 'Bau ein Opernhaus', sagt: 'Kaufleute wollen abends etwas erleben. Musik!', stand: bau('theater'), gold: 500, lohn: { glas: 8 }, bau: 'theater' },
      { titel: 'Leg den Grundstein für das Schloss', sagt: 'Prinzessin Ida sucht einen Platz am Meer. Zeigen wir ihr den schönsten.', stand: bau('schloss'), gold: 500, lohn: { stein: 10 }, bau: 'schloss' },
      { titel: 'Vollende das Schloss', sagt: 'Steine, Glas, Stoffe und am Ende eine große Torte mit Schokolade und Gewürzen.', stand: wunder('schloss'), gold: 1500, lohn: { ziegel: 15, glas: 10 }, wunder: 'schloss' },
    ],
  },
  {
    jule: 'Ingenieurin Jule', anfang: 'Hört ihr das Zischen? Dampf! Bald brennt in Goldhafen nachts elektrisches Licht.', ende: 'Das Riesenrad dreht sich! Von oben sieht man alle drei Inseln.',
    aufgaben: [
      { titel: 'Hol Kohle aus dem Berg', sagt: 'Dampfmaschinen haben Hunger. Neben dem Steinbruch liegt Kohle im Berg.', stand: bau('kohlemine'), gold: 400, lohn: { holz: 15 }, bau: 'kohlemine' },
      { titel: 'Koch Stahl', sagt: 'Kohle und Eisenerz, sehr heiß gemacht, das gibt Stahl. Das Erz bringt dein Schiff von der Eiseninsel.', stand: gemacht('stahl', 6), gold: 600, lohn: { ziegel: 10 }, bau: 'stahlwerk', kette: [['kohlemine', 1], ['mine', 1], ['stahlwerk', 1]] },
      { titel: 'Bau ein Kohlekraftwerk', sagt: 'Aus Kohle wird Strom! Das Kraftwerk raucht aber: Stell es weit weg von den Häusern.', stand: bau('dampfwerk'), gold: 700, lohn: { stahl: 6 }, bau: 'dampfwerk' },
      { titel: 'Es werde Licht', sagt: 'Rüste acht Häuser auf 1900 auf. Sie bekommen Glühbirnen und brauchen Strom.', stand: (w) => (saft(w) > 0.9 ? neu(2, 8)(w) : [Math.min(7, neu(2, 8)(w)[0]), 8]), gold: 700, lohn: { stahl: 6 }, alt: 'haus' },
      { titel: 'Maschinen statt Muskeln', sagt: 'Auch Betriebe kann man aufrüsten. Mit Strom arbeiten sie viel schneller. Hol vier davon nach 1900.', stand: betriebe(2, 4), gold: 700, lohn: { stahl: 8 }, alt: 'betrieb' },
      { titel: 'Alles einsteigen!', sagt: 'Aus der Poststation wird ein Bahnhof. Tippe sie an und rüste sie auf.', stand: station(2), gold: 800, lohn: { werkzeug: 10 }, alt: 'station' },
      { titel: 'Drei Dampfer auf See', sagt: 'Mit drei Schiffen kommt von allem genug an.', stand: (w) => bis(w.schiffe.length, 3), gold: 700, lohn: { werkzeug: 8 }, tafel: 'schiffe' },
      { titel: 'Verkauf 10 Stahl', sagt: 'Auf dem Festland bauen sie Brücken. Die zahlen gut für deinen Stahl!', stand: verkauft('stahl', 10), gold: 800, lohn: { glas: 6 }, tafel: 'handel' },
      { titel: '60 Kaufleute', sagt: 'Die Weltausstellung kommt nur in eine große Stadt. Bau weiter aus!', stand: leute(3, 60), gold: 900, lohn: { ziegel: 15 }, wachsen: 2 },
      { titel: 'Fundament für das Riesenrad', sagt: 'Zur Weltausstellung brauchen wir etwas, das noch niemand gesehen hat.', stand: bau('riesenrad'), gold: 800, lohn: { stahl: 8 }, bau: 'riesenrad' },
      { titel: 'Vollende das Riesenrad', sagt: 'Stahl für die Speichen, Glas für die Gondeln und Schokolade für die Eröffnung.', stand: wunder('riesenrad'), gold: 2500, lohn: { stahl: 10, ziegel: 15 }, wunder: 'riesenrad' },
    ],
  },
  {
    jule: 'Pilotin Jule', anfang: 'Goldhafen Tower, hier Jule! Von oben sehe ich alte Häuser und neue Türme nebeneinander. Wunderschön!', ende: 'Sendung läuft! Der Fernsehturm grüßt die ganze Welt.',
    aufgaben: [
      { titel: 'Hol Kupfer', sagt: 'In jedem Kabel steckt Kupfer. Es liegt am Berg der Eiseninsel. Sag deinem Schiff, dass es Kupfer mitbringen soll.', stand: bau('kupfermine', 1, 1), gold: 700, lohn: { ziegel: 10 }, bau: 'kupfermine' },
      { titel: 'Öl!', sagt: 'Unter dem Strand der Gewürzinsel ist Öl. Eine Pumpe holt es herauf, ein Schiff bringt es heim.', stand: bau('oelpumpe'), gold: 900, lohn: { stahl: 8 }, bau: 'oelpumpe' },
      { titel: 'Koch Kunststoff', sagt: 'Die Raffinerie macht aus Öl Kunststoff. Daraus wird fast alles, vom Turnschuh bis zum Flugzeugsitz.', stand: gemacht('plastik', 5), gold: 900, lohn: { stahl: 8 }, bau: 'raffinerie', kette: [['oelpumpe', 1], ['raffinerie', 1]] },
      { titel: 'Bau Technik', sagt: 'Kupfer und Kunststoff werden im Technikwerk zu Computern und Robotern.', stand: gemacht('technik', 5), gold: 1000, lohn: { stahl: 6 }, bau: 'technikwerk', kette: [['kupfermine', 1], ['raffinerie', 1], ['technikwerk', 1]] },
      { titel: 'Bitte anschnallen', sagt: 'Aus dem Bahnhof wird ein Flughafen. Rüste ihn auf!', stand: station(3), gold: 1000, lohn: { technik: 3 }, alt: 'station' },
      { titel: 'Wind einfangen', sagt: 'Windräder machen Strom ohne Rauch. Stell drei auf eine freie Wiese.', stand: bau('windrad', 3), gold: 900, lohn: { kupfer: 8 }, bau: 'windrad' },
      { titel: 'Strom aus der Sonne', sagt: 'Ein Solarpark braucht nur Platz und schönes Wetter.', stand: bau('solarpark'), gold: 900, lohn: { glas: 8 }, bau: 'solarpark' },
      { titel: 'Saubere Luft', sagt: 'Jetzt schaffen wir es ohne Rauch! Schick das Kohlekraftwerk in Pause, sobald Wind und Sonne reichen.', stand: (w, a) => [Number(!w.bauten.some((b) => b.art === 'dampfwerk' && liefert(a, b))) + Number(saft(w) > 0.9 && w.strom.will > 0), 2], gold: 1500, lohn: { technik: 4 }, bau: 'windrad' },
      { titel: 'Eine grüne Stadt', sagt: 'Zwischen so vielen Autos braucht man Bäume. Leg drei Parks an.', stand: bau('garten', 3), gold: 800, lohn: { glas: 6 }, bau: 'garten' },
      { titel: 'Anpfiff!', sagt: 'Die Kinder kicken schon zwischen den parkenden Autos. Bau ihnen einen Sportpark.', stand: bau('sportpark'), gold: 1000, lohn: { plastik: 6 }, bau: 'sportpark' },
      { titel: 'Verkauf 8 Technik', sagt: 'Die Flugzeuge warten schon. Deine Computer fliegen um die ganze Welt.', stand: verkauft('technik', 8), gold: 1200, lohn: { stahl: 8 }, tafel: 'handel' },
      { titel: 'Fundament für den Fernsehturm', sagt: 'Er wird das höchste Haus, das hier je stand.', stand: bau('fernsehturm'), gold: 1000, lohn: { stahl: 10 }, bau: 'fernsehturm' },
      { titel: 'Vollende den Fernsehturm', sagt: 'Oben drin gibt es ein Café, das sich dreht. Ich nehme einen Kakao.', stand: wunder('fernsehturm'), gold: 4000, lohn: { technik: 6, plastik: 8 }, wunder: 'fernsehturm' },
    ],
  },
  {
    jule: 'Astronautin Jule', anfang: 'Hier Jule, aus der Umlaufbahn. Von hier oben glitzert Goldhafen wie ein Stern. Holen wir die Sterne herunter!', ende: 'Der Sternenlift fährt! Vom ersten Strohdach bis zu den Sternen: Das warst alles du.',
    aufgaben: [
      { titel: 'Finde die Kristalle', sagt: 'Der Berg auf der Gewürzinsel leuchtet nachts. Bau dort eine Kristallmine und lass sie vom Schiff abholen.', stand: bau('kristallmine', 1, 2), gold: 1200, lohn: { technik: 5 }, bau: 'kristallmine' },
      { titel: 'Fang Sternenenergie ein', sagt: 'Das Sternenkraftwerk braucht Kristalle und Technik. Es gibt so viel Strom wie sechs Windräder.', stand: gemacht('energie', 5), gold: 1500, lohn: { stahl: 8 }, bau: 'kraftwerk', kette: [['kristallmine', 1], ['technikwerk', 1], ['kraftwerk', 1]] },
      { titel: 'Türme mit Gärten', sagt: 'Hol zehn Häuser ins Jahr 2200. In jedem Stock wächst etwas.', stand: neu(4, 10), gold: 1800, lohn: { kristall: 8 }, alt: 'haus' },
      { titel: 'Drei, zwei, eins …', sagt: 'Rüste den Flughafen zum Raumhafen auf. Ich will nach Hause!', stand: station(4), gold: 2000, lohn: { technik: 6 }, alt: 'station' },
      { titel: '450 Einwohner', sagt: 'Ein weiterer Markt schafft Platz für neue Häuser. Bau sie und bau sie aus!', stand: (w) => bis(einwohner(w), 450), gold: 2000, lohn: { technik: 6 }, bau: 'haus' },
      { titel: 'Energie für die Sterne', sagt: 'Verkauf 10 Sternenenergie, dann startet die Reise zu anderen Welten.', stand: verkauft('energie', 10), gold: 2500, tafel: 'handel' },
      { titel: 'Fundament für den Sternenlift', sagt: 'Ein Seil bis in den Weltraum, und daran ein Aufzug. Klingt verrückt? Fang an!', stand: bau('sternenlift'), gold: 2000, lohn: { stahl: 10 }, bau: 'sternenlift' },
      { titel: 'Vollende den Sternenlift', sagt: 'Das größte Wunderwerk von allen. Danach gehört dir der Himmel.', stand: wunder('sternenlift'), gold: 10000, wunder: 'sternenlift' },
    ],
  },
);
/** Das Kapitel einer Stadt. Wer 1500 begonnen hat, fängt dort mit der ersten Straße an, wer schon seit der Steinzeit baut, hat das alles längst. */
export const kapitelVon = (w: Pick<Welt, 'anfang' | 'epoche'>, e: Epoche = w.epoche): Kapitel => (e === 0 && w.anfang < 0 ? AUS_DER_ANTIKE : KAPITEL[e]);
/** Das wievielte Kapitel dieser Stadt ein Zeitalter ist. */
export const kapitelNr = (w: Pick<Welt, 'anfang'>, e: number) => e - w.anfang + 1;
export const alleAufgaben = (anfang: Epoche) => ZEITEN.reduce<number>((n, e) => n + (e >= anfang ? kapitelVon({ anfang, epoche: e }).aufgaben.length : 0), 0);
/** Die laufende Aufgabe, `null` wenn das Kapitel geschafft ist. */
export const aufgabe = (w: Welt): Aufgabe | null => kapitelVon(w).aufgaben[w.schritt] ?? null;
export const allesGeschafft = (w: Welt) => w.epoche === 4 && w.reif;
export const wunderSteht = (w: Welt, art: Art) => w.bauten.some((b) => b.art === art && wunderFertig(b));

export type Wohin = { text: string; bau?: Art; zeig?: Bau; alle?: readonly Bau[]; tafel?: 'handel' | 'schiffe' };
/** Der Knopf unter der Aufgabe: Er führt immer genau zum nächsten Handgriff, nie nur zum Anfang. */
export function wohin(w: Welt, a: Abgeleitet): Wohin | null {
  const q = aufgabe(w);
  if (!q) return null;
  if (q.alt) {
    const alle = w.bauten.filter((b) => veraltet(w, b) && (q.alt === 'haus' ? b.art === 'haus' : q.alt === 'station' ? b.art === 'station' : !!BAU[b.art].arbeit));
    if (!alle.length) return q.alt === 'station' ? { text: 'Jetzt bauen', bau: 'station' } : q.alt === 'haus' ? { text: 'Haus bauen', bau: 'haus' } : null;
    return { text: q.alt === 'haus' ? 'Zeig mir alte Häuser' : q.alt === 'betrieb' ? 'Zeig mir alte Betriebe' : 'Zeig sie mir', zeig: alle[0], alle };
  }
  if (q.wunder) { const b = w.bauten.find((r) => r.art === q.wunder); return b ? { text: 'Zur Baustelle', zeig: b } : { text: 'Jetzt bauen', bau: q.wunder }; }
  if (q.wachsen !== undefined) {
    // Am weitesten ist das Haus, dem am wenigsten fehlt.
    const punkte = (b: Bau) => (bereit(w, a, b) ? 100 : 0) + b.stufe * 10 + beduerfnisse(w, a, b).reduce((n, r) => n + r.erfuellt, 0) / 10;
    const b = w.bauten.filter((r) => r.art === 'haus' && r.insel === 0 && r.stufe <= q.wachsen!).sort((x, y) => punkte(y) - punkte(x))[0];
    return b ? { text: bereit(w, a, b) ? 'Dieses Haus will wachsen' : 'Zeig mir, was fehlt', zeig: b } : { text: 'Haus bauen', bau: 'haus' };
  }
  if (q.kette) {
    const fehlt = q.kette.find(([art, n]) => zahl(w, art) < n);
    if (fehlt) return { text: `Jetzt bauen: ${nameVon(fehlt[0], w.epoche)}`, bau: fehlt[0] };
    // Alles steht: Dann hängt es an einer Straße, an einem Rohstoff, oder es dauert nur noch einen Augenblick.
    const da = q.kette.flatMap(([art]) => w.bauten.filter((b) => b.art === art && b.art !== 'kontor'));
    const b = da.find((r) => !a.tuer.has(r.id)) ?? da[da.length - 1];
    return b ? { text: a.tuer.has(b.id) ? 'Zeig mir, wie es läuft' : 'Hier fehlt eine Straße', zeig: b } : null;
  }
  if (q.bau === 'weg') return { text: w.epoche === -2 ? 'Pfad austreten' : 'Straße ziehen', bau: 'weg' };
  if (q.bau) return { text: 'Jetzt bauen', bau: q.bau };
  return q.tafel ? { text: q.tafel === 'handel' ? 'Zum Handel' : 'Zu den Schiffen', tafel: q.tafel } : null;
}

/** Prüft, was gerade läuft, und zahlt den Lohn aus. `ende` heißt: Das Kapitel ist geschafft. */
export function aufgabePruefen(w: Welt, a: Abgeleitet, einlagern: (k: Ware, m: number) => void): { q: Aufgabe; ende: boolean } | null {
  const q = aufgabe(w);
  if (!q) return null;
  const [ist, soll] = q.stand(w, a);
  if (ist < soll) return null;
  geldWeg(w, -q.gold);
  for (const [k, m] of Object.entries(q.lohn ?? {}) as [Ware, number][]) einlagern(k, m);
  w.schritt++;
  if (!aufgabe(w)) { w.reif = true; if (w.epoche === 4) w.fertig = true; }
  return { q, ende: w.reif };
}
/** Für Städte aus der Zeit vor den Kapiteln: Was schon erledigt ist, wird übersprungen, ohne noch einmal Lohn zu zahlen. */
export function vorspulen(w: Welt, a: Abgeleitet) {
  for (let q = aufgabe(w); q; q = aufgabe(w)) { const [ist, soll] = q.stand(w, a); if (ist < soll) return; w.schritt++; }
  w.reif = true;
}
