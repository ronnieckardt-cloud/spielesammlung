import { einwohner, type Welt } from './logik';
import { type Art, type Lager, type Ware } from './waren';

/** Der rote Faden: eine Aufgabe nach der anderen, jede erklärt genau eine Sache. Kapitänin Jule sagt sie an. */
export type Aufgabe = { titel: string; sagt: string; stand: (w: Welt) => [number, number]; gold: number; lohn?: Lager; /** Was man dafür baut, der Knopf „Zeigen“ öffnet es. */ bau?: Art; tafel?: 'handel' | 'schiffe' };
const zahl = (w: Welt, art: Art, insel?: number) => w.bauten.filter((b) => b.art === art && (insel === undefined || b.insel === insel)).length;
const leute = (stufe: number, n: number) => (w: Welt): [number, number] => [Math.min(n, w.meiste[stufe]!), n];
const bau = (art: Art, n = 1, insel?: number) => (w: Welt): [number, number] => [Math.min(n, zahl(w, art, insel)), n];
const gemacht = (k: Ware, n: number) => (w: Welt): [number, number] => [Math.min(n, Math.floor(w.gemacht[k] ?? 0)), n];
export const AUFGABEN: readonly Aufgabe[] = [
  { titel: 'Leg eine Straße an', sagt: 'Willkommen! Zieh vom Kontor aus eine Straße ins Land, die weißen Felder zeigen dir den Anfang. Ohne Straße kommt kein Karren ans Ziel.', stand: (w) => [Math.min(8, w.angebunden), 8], gold: 100, bau: 'weg' },
  { titel: 'Bau vier Wohnhäuser', sagt: 'Jetzt fehlen noch Leute. Stell die Häuser direkt an die Straße.', stand: bau('haus', 4), gold: 100, lohn: { holz: 12 }, bau: 'haus' },
  { titel: 'Bau einen Holzfäller', sagt: 'Ohne Holz kein Haus. Such eine Stelle mit vielen Bäumen, die Prozentzahl zeigt dir, wie gut sie ist.', stand: bau('holz'), gold: 80, lohn: { werkzeug: 3 }, bau: 'holz' },
  { titel: 'Bau eine Fischerhütte', sagt: 'Deine Siedler haben Hunger. Die Hütte muss ans Ufer.', stand: bau('fischer'), gold: 80, lohn: { werkzeug: 3 }, bau: 'fischer' },
  { titel: 'Bau einen Marktplatz', sagt: 'Der Kreis zeigt, welche Häuser er erreicht. Mit Fisch und Markt sind Siedler glücklich.', stand: bau('markt'), gold: 100, lohn: { holz: 10 }, bau: 'markt' },
  { titel: '30 Einwohner', sagt: 'Bau mehr Häuser am Markt. Mehr Leute bringen mehr Steuern.', stand: (w) => [Math.min(30, einwohner(w)), 30], gold: 150, lohn: { werkzeug: 5 }, bau: 'haus' },
  { titel: 'Stell Tuch her', sagt: 'Schafe geben Wolle, die Weberei macht Tuch daraus. Zwei Schäfereien füttern eine Weberei.', stand: gemacht('tuch', 3), gold: 150, lohn: { werkzeug: 4, holz: 10 }, bau: 'schaefer' },
  { titel: 'Die ersten Bürger', sagt: 'Ein goldener Pfeil über einem Haus heißt: Hier sind alle glücklich. Tippe es an und bau es aus.', stand: leute(1, 12), gold: 200, lohn: { werkzeug: 4 } },
  { titel: 'Bau eine Kapelle', sagt: 'Bürger wollen Tuch und eine Kapelle in der Nähe.', stand: bau('kapelle'), gold: 150, lohn: { holz: 10 }, bau: 'kapelle' },
  { titel: 'Handle mit dem Händler', sagt: 'Alle paar Minuten legt ein Händler an. Stell im Handel ein, was er dir abkaufen soll, zum Beispiel alles Tuch über 15.', stand: (w) => [Math.min(10, w.verkauft), 10], gold: 200, lohn: { werkzeug: 5 }, tafel: 'handel' },
  { titel: 'Brenn Ziegel', sagt: 'Händler wohnen in Steinhäusern. Grab Lehm, wo der Boden rotbraun ist, und bau eine Ziegelei.', stand: gemacht('ziegel', 6), gold: 200, lohn: { werkzeug: 5 }, bau: 'lehmgrube' },
  { titel: 'Händler ziehen ein', sagt: 'Bau Bürgerhäuser weiter aus. Danach wollen die Leute Brot und eine Schule.', stand: leute(2, 20), gold: 300, lohn: { ziegel: 8 } },
  { titel: 'Back Brot', sagt: 'Kornfelder brauchen freie Wiese. Zwei Kornhöfe versorgen eine Windmühle.', stand: gemacht('brot', 4), gold: 250, lohn: { ziegel: 8 }, bau: 'hof' },
  { titel: 'Bau eine Schule', sagt: 'Eine Schule reicht für viele Häuser. Stell sie mitten in die Stadt.', stand: bau('schule'), gold: 300, lohn: { werkzeug: 6 }, bau: 'schule' },
  { titel: 'Gründe eine zweite Stadt', sagt: 'Werkzeug kaufen ist teuer. Auf der Eiseninsel liegt Erz. Bau dort ein Kontor ans Ufer.', stand: bau('kontor', 1, 1), gold: 300, lohn: { holz: 15 }, bau: 'kontor' },
  { titel: 'Kauf ein Schiff', sagt: 'Es bringt Holz und Werkzeug hinüber und Erz zurück. Die Linie stellst du unter Schiffe ein.', stand: (w) => [Math.min(1, w.schiffe.length), 1], gold: 300, lohn: { werkzeug: 6 }, tafel: 'schiffe' },
  { titel: 'Schmiede eigenes Werkzeug', sagt: 'Eine Mine auf der Eiseninsel, eine Schmiede daheim, und das Schiff dazwischen.', stand: (w) => [Math.min(1, zahl(w, 'mine', 1)) + Math.min(1, zahl(w, 'schmiede')) + (w.lager[0]!.erz > 0 || w.bauten.some((b) => b.art === 'schmiede' && (b.vorrat.erz ?? 0) > 0) ? 1 : 0), 3], gold: 400, lohn: { ziegel: 10 }, bau: 'mine' },
  { titel: 'Hol Gewürze', sagt: 'Kaufleute lieben Gewürze. Die wachsen nur weit im Südosten. Du brauchst dort ein Kontor, einen Gewürzgarten und ein Schiff.', stand: gemacht('gewuerz', 6), gold: 500, lohn: { ziegel: 10, werkzeug: 5 }, bau: 'plantage' },
  { titel: 'Kaufleute ziehen ein', sagt: 'Bau Händlerhäuser aus. Kaufleute zahlen die meisten Steuern.', stand: leute(3, 32), gold: 600, lohn: { ziegel: 15 } },
  { titel: 'Bau ein Theater', sagt: 'Kaufleute wollen abends etwas erleben.', stand: bau('theater'), gold: 500, lohn: { ziegel: 10 }, bau: 'theater' },
  { titel: 'Leg den Grundstein', sagt: 'Mit 60 Kaufleuten darfst du ihn bauen: den Goldenen Leuchtturm. Den sieht man auf dem ganzen Meer.', stand: bau('leuchtturm'), gold: 500, lohn: { ziegel: 10 }, bau: 'leuchtturm' },
  { titel: 'Vollende den Goldenen Leuchtturm', sagt: 'Vier Bauabschnitte noch. Tippe den Turm an, dort steht, was er braucht.', stand: (w) => [w.bauten.find((b) => b.art === 'leuchtturm')?.stufe ?? 0, 4], gold: 3000 },
];
const verkauft = (k: Ware, n: number) => (w: Welt): [number, number] => [Math.min(n, Math.floor(w.verkauftJe[k] ?? 0)), n];
/** Je Zeitalter eine eigene kleine Reihe: Rohstoff abbauen, daraus etwas Neues machen, es verkaufen, dazu etwas, das man sieht. */
export const ZEITAUFGABEN: readonly (readonly Aufgabe[])[] = [
  [],
  [
    { titel: 'Grab Sand am Strand', sagt: 'Alle reden von Fenstern aus Glas! Dafür brauchen wir Sand. Bau eine Sandgrube ans Ufer.', stand: bau('sandgrube'), gold: 200, lohn: { werkzeug: 4 }, bau: 'sandgrube' },
    { titel: 'Schmilz Glas', sagt: 'Die Glashütte macht aus zwei Sand und etwas Holz ein Glas.', stand: gemacht('glas', 5), gold: 300, lohn: { ziegel: 5 }, bau: 'glashuette' },
    { titel: 'Bau eine Poststation', sagt: 'Mit Kutschen reist jede Nachricht schneller. Dann kommt der Händler öfter und nimmt doppelt so viel mit.', stand: bau('station'), gold: 400, lohn: { holz: 15 }, bau: 'station' },
    { titel: 'Verkauf 10 Glas', sagt: 'Glas ist kostbar. Stell im Handel ein, dass der Händler es kaufen darf.', stand: verkauft('glas', 10), gold: 500, lohn: { werkzeug: 6 }, tafel: 'handel' },
  ],
  [
    { titel: 'Hol Kohle aus dem Berg', sagt: 'Dampfmaschinen haben Hunger. Am Berg auf deiner Heimatinsel liegt Kohle.', stand: bau('kohlemine'), gold: 400, lohn: { holz: 15 }, bau: 'kohlemine' },
    { titel: 'Koch Stahl', sagt: 'Kohle und Eisenerz, sehr heiß gemacht, das gibt Stahl. Das Erz bringt dein Schiff von der Eiseninsel.', stand: gemacht('stahl', 5), gold: 600, lohn: { ziegel: 10 }, bau: 'stahlwerk' },
    { titel: 'Drei Dampfer auf See', sagt: 'Mit drei Schiffen kommt von allem genug an.', stand: (w) => [Math.min(3, w.schiffe.length), 3], gold: 700, lohn: { werkzeug: 8 }, tafel: 'schiffe' },
    { titel: 'Verkauf 10 Stahl', sagt: 'Auf dem Festland bauen sie Brücken. Die zahlen gut für deinen Stahl!', stand: verkauft('stahl', 10), gold: 800, lohn: { glas: 6 }, tafel: 'handel' },
  ],
  [
    { titel: 'Hol Kupfer', sagt: 'In jedem Kabel steckt Kupfer. Es liegt am Berg der Eiseninsel. Sag deinem Schiff, dass es Kupfer mitbringen soll.', stand: bau('kupfermine', 1, 1), gold: 700, lohn: { ziegel: 10 }, bau: 'kupfermine' },
    { titel: 'Bau Technik', sagt: 'Kupfer und Glas werden im Technikwerk zu Computern und Robotern.', stand: gemacht('technik', 5), gold: 1000, lohn: { stahl: 6 }, bau: 'technikwerk' },
    { titel: 'Eine grüne Stadt', sagt: 'Zwischen so vielen Autos braucht man Bäume. Leg drei Parks an.', stand: bau('garten', 3), gold: 800, lohn: { glas: 6 }, bau: 'garten' },
    { titel: 'Verkauf 8 Technik', sagt: 'Die Flugzeuge warten schon. Deine Computer fliegen um die ganze Welt.', stand: verkauft('technik', 8), gold: 1200, lohn: { stahl: 8 }, tafel: 'handel' },
  ],
  [
    { titel: 'Finde die Kristalle', sagt: 'Der Berg auf der Gewürzinsel leuchtet nachts. Bau dort eine Kristallmine und lass sie vom Schiff abholen.', stand: bau('kristallmine', 1, 2), gold: 1200, lohn: { technik: 5 }, bau: 'kristallmine' },
    { titel: 'Fang Sternenenergie ein', sagt: 'Das Sternenkraftwerk braucht Kristalle und Technik. Dann leuchtet die ganze Stadt.', stand: gemacht('energie', 5), gold: 1500, lohn: { stahl: 8 }, bau: 'kraftwerk' },
    { titel: '350 Einwohner', sagt: 'In den neuen Türmen ist viel Platz. Bau Häuser und bau sie aus!', stand: (w) => [Math.min(350, einwohner(w)), 350], gold: 2000, lohn: { technik: 8 }, bau: 'haus' },
    { titel: 'Energie für die Sterne', sagt: 'Der Raumhafen wartet. Verkauf 10 Sternenenergie, dann startet die Reise zu anderen Welten.', stand: verkauft('energie', 10), gold: 5000, tafel: 'handel' },
  ],
];
/** Die laufende Aufgabe des ältesten Zeitalters, in dem noch etwas offen ist. */
export function zeitaufgabe(w: Welt): { q: Aufgabe; e: number } | null {
  for (let e = 1; e <= w.epoche; e++) { const q = ZEITAUFGABEN[e]![w.zeitaufgaben[e]!]; if (q) return { q, e }; }
  return null;
}
/** Prüft, was gerade läuft, und zahlt den Lohn aus. `letzte` heißt: Damit ist eine der beiden Reihen ganz geschafft. */
export function aufgabePruefen(w: Welt, einlagern: (k: Ware, m: number) => void): { q: Aufgabe; art: 'haupt' | 'zeit'; letzte: boolean } | null {
  const geschafft = (q: Aufgabe) => { const [ist, soll] = q.stand(w); if (ist < soll) return false; w.gold += q.gold; for (const [k, m] of Object.entries(q.lohn ?? {}) as [Ware, number][]) einlagern(k, m); return true; };
  const q = AUFGABEN[w.aufgabe];
  if (q && geschafft(q)) { w.aufgabe++; if (w.aufgabe === AUFGABEN.length) w.fertig = true; return { q, art: 'haupt', letzte: w.fertig }; }
  const z = zeitaufgabe(w);
  if (z && geschafft(z.q)) { w.zeitaufgaben[z.e]!++; return { q: z.q, art: 'zeit', letzte: z.e === 4 && w.zeitaufgaben[4] === ZEITAUFGABEN[4]!.length }; }
  return null;
}
