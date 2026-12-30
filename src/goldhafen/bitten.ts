import { freuen } from './laune';
import { einlagern, type Welt } from './logik';
import { WARE, gibtGeld, type Epoche, type Ware } from './waren';

/** Jemand aus der Stadt braucht etwas, passend zur Zeit. Geben bringt mehr als der Händler zahlt, ablehnen kostet nichts. */
export type Bitte = { wer: string; sagt: string; ware: Ware; menge: number; dank: string };
export const BITTEN: Record<Epoche, readonly Bitte[]> = {
  [-2]: [
    { wer: 'Großmutter Ama', sagt: 'Die Nächte werden kalt, und mein altes Fell hat mehr Löcher als Haare.', ware: 'fell', menge: 4, dank: 'Sie schläft jetzt warm.' },
    { wer: 'Fährtenleser Oru', sagt: 'Mein Beil ist gesprungen, genau in der Mitte. Hast du ein neues?', ware: 'werkzeug', menge: 3, dank: 'Er schnitzt dir dafür eine Pfeife.' },
    { wer: 'Bootsbauer Tamo', sagt: 'Aus einem dicken Stamm wird mein nächstes Boot. Mir fehlt nur der Stamm.', ware: 'holz', menge: 10, dank: 'Das Boot schwimmt, und niemand wird nass.' },
    { wer: 'Der kleine Bo', sagt: 'Mein Bauch knurrt lauter als ein Bär!', ware: 'fisch', menge: 6, dank: 'Jetzt knurrt nur noch der Bär.' },
    { wer: 'Malerin Suna', sagt: 'Ich male alle Tiere an die Höhlenwand. Für die Farben brauche ich flache Steine.', ware: 'stein', menge: 6, dank: 'Du bist auch auf dem Bild.' },
  ],
  [-1]: [
    { wer: 'Köchin Livia', sagt: 'Heute kommen zwanzig Gäste, und mein letzter Krug ist zerbrochen.', ware: 'krug', menge: 5, dank: 'Es war genug für alle da.' },
    { wer: 'Läufer Philon', sagt: 'Bei den Wettspielen bekommt der Sieger einen Olivenkranz. Uns fehlen die Oliven!', ware: 'oliven', menge: 6, dank: 'Er hat gewonnen und lässt dich grüßen.' },
    { wer: 'Baumeister Titus', sagt: 'Meine Straße hört mitten auf der Wiese auf. Mit Steinen geht sie weiter.', ware: 'stein', menge: 10, dank: 'Jetzt führt sie sogar irgendwohin.' },
    { wer: 'Schauspielerin Thea', sagt: 'Morgen ist Theater, und der Held hat nichts anzuziehen.', ware: 'tuch', menge: 4, dank: 'Alle haben geklatscht.' },
    { wer: 'Steuermann Niko', sagt: 'Mein Schiff hat ein Loch, ungefähr so groß wie ich.', ware: 'holz', menge: 12, dank: 'Es schwimmt wieder.' },
  ],
  0: [
    { wer: 'Müller Kurt', sagt: 'Der Sturm hat mir einen Flügel zerbrochen. Hast du Holz für einen neuen?', ware: 'holz', menge: 10, dank: 'Die Mühle dreht sich wieder!' },
    { wer: 'Schwester Agathe', sagt: 'Im Armenhaus friert es. Mit Tuch nähen wir warme Decken.', ware: 'tuch', menge: 5, dank: 'Heute Nacht friert niemand.' },
    { wer: 'Baumeister Veit', sagt: 'Der Weg am Bach ist nur noch Matsch. Steine würden helfen.', ware: 'stein', menge: 8, dank: 'Trockene Füße für alle!' },
    { wer: 'Fischer Hein', sagt: 'Mein Netz kam leer zurück, und die Kinder haben Hunger.', ware: 'fisch', menge: 10, dank: 'Es gibt Fischsuppe!' },
    { wer: 'Wirtin Greta', sagt: 'Morgen ist Erntefest, und mir fehlt das Brot.', ware: 'brot', menge: 6, dank: 'Die ganze Stadt tanzt.' },
  ],
  1: [
    { wer: 'Kapitän Marek', sagt: 'Mein Fernrohr hat einen Sprung. Ohne Glas finde ich keine Insel.', ware: 'glas', menge: 5, dank: 'Jetzt sieht er bis zum Horizont.' },
    { wer: 'Prinzessin Ida', sagt: 'Ich habe von etwas gehört, das Schokolade heißt. Ist das wahr?', ware: 'schoko', menge: 4, dank: 'Sie will nie wieder etwas anderes essen.' },
    { wer: 'Kutscher Anton', sagt: 'Mir ist ein Rad gebrochen, mitten auf der Poststrecke.', ware: 'holz', menge: 14, dank: 'Die Post kommt pünktlich.' },
    { wer: 'Köchin Lene', sagt: 'Der Hof erwartet hundert Gäste, und in der Küche schmeckt alles nach nichts.', ware: 'gewuerz', menge: 5, dank: 'Es duftet bis zum Hafen.' },
    { wer: 'Gärtner Paul', sagt: 'Für den Schlossgarten brauche ich neue Spaten und Scheren.', ware: 'werkzeug', menge: 8, dank: 'Die Hecken sehen aus wie gemalt.' },
  ],
  2: [
    { wer: 'Lokführerin Berta', sagt: 'Der Kessel ist fast kalt, und zwanzig Leute wollen nach Hause.', ware: 'kohle', menge: 12, dank: 'Volldampf voraus!' },
    { wer: 'Erfinder Emil', sagt: 'Ich baue einen Wagen ohne Pferd! Mir fehlt nur noch der Stahl.', ware: 'stahl', menge: 6, dank: 'Er fährt! Er kann nur noch nicht bremsen.' },
    { wer: 'Lehrerin Frida', sagt: 'In der Schule sind drei Scheiben kaputt. Beim Fußball, natürlich.', ware: 'glas', menge: 8, dank: 'Und einen neuen Ball gab es auch.' },
    { wer: 'Bäcker Otto', sagt: 'Heute stehen sie bis zur Ecke an, und mein Ofen ist ausgegangen.', ware: 'brot', menge: 10, dank: 'Alle sind satt.' },
    { wer: 'Zirkusdirektor Max', sagt: 'Unser Zelt hat ein Loch, genau über dem Clown.', ware: 'tuch', menge: 10, dank: 'Vorhang auf!' },
  ],
  3: [
    { wer: 'Programmiererin Aylin', sagt: 'In der Schule gibt es nur einen Computer für alle. Das geht besser.', ware: 'technik', menge: 4, dank: 'Jetzt lernt die ganze Klasse Programmieren.' },
    { wer: 'Trainer Milo', sagt: 'Unsere Tornetze hängen in Fetzen, und Samstag ist Pokalspiel.', ware: 'plastik', menge: 6, dank: 'Drei zu zwei gewonnen!' },
    { wer: 'Försterin Hanna', sagt: 'Wir bauen Nistkästen für den ganzen Wald.', ware: 'holz', menge: 20, dank: 'Die ersten Meisen sind schon eingezogen.' },
    { wer: 'Elektrikerin Jo', sagt: 'Das alte Viertel braucht neue Kabel.', ware: 'kupfer', menge: 12, dank: 'Überall brennt wieder Licht.' },
    { wer: 'Eisverkäufer Toni', sagt: 'Schokoeis ist aus. An so einem Tag!', ware: 'schoko', menge: 6, dank: 'Zwei Kugeln für dich.' },
  ],
  4: [
    { wer: 'Roboter Piep', sagt: 'Mein Akku ist bei drei Prozent. Piep.', ware: 'energie', menge: 3, dank: 'Piep! Piep! Piep!' },
    { wer: 'Forscherin Nova', sagt: 'Für mein Teleskop brauche ich Kristalle, so klar wie Wasser.', ware: 'kristall', menge: 8, dank: 'Sie hat einen neuen Stern entdeckt.' },
    { wer: 'Astronaut Leo', sagt: 'Auf dem Mond gibt es keine Schokolade. Das muss sich ändern.', ware: 'schoko', menge: 8, dank: 'Der Mond schmeckt jetzt besser.' },
    { wer: 'Gärtnerin Flora', sagt: 'Meine Gärten in der Luft brauchen neue Scheiben.', ware: 'glas', menge: 12, dank: 'Tomaten in hundert Metern Höhe!' },
    { wer: 'Kapitänin Vega', sagt: 'Mein Sternenschiff hat eine Beule. Lange Geschichte.', ware: 'stahl', menge: 12, dank: 'Sie startet morgen früh.' },
  ],
};
export const BITTE_PAUSE = 210;
export const bitteText = (w: Welt): Bitte | null => (w.bitte ? BITTEN[w.epoche][w.bitte.nr] ?? null : null);

/** Kommt jemand? Gefragt wird nur nach Dingen, die es in dieser Stadt schon gegeben hat. */
export function bitteTakt(w: Welt, dt: number): boolean {
  if (w.bitte || w.schritt < 6 && w.epoche === w.anfang) return false;
  w.bitteZeit -= dt;
  if (w.bitteZeit > 0) return false;
  w.bitteZeit = BITTE_PAUSE;
  const liste = BITTEN[w.epoche];
  for (let i = 0; i < liste.length; i++) {
    const nr = (w.bitteNr + i) % liste.length;
    const q = liste[nr]!;
    if (!((w.gemacht[q.ware] ?? 0) > 0)) continue;
    w.bitteNr = nr + 1;
    w.bitte = { nr, ware: q.ware, menge: q.menge, gold: Math.round((WARE[q.ware].preis * q.menge * 1.8) / 10) * 10 + 40 };
    return true;
  }
  return false;
}
/** In der Steinzeit bedankt man sich mit Bernstein. */
export const bittePerlen = (w: Welt) => Math.max(2, Math.round((w.bitte?.gold ?? 0) / 55));
export function bitteErfuellen(w: Welt): boolean {
  const q = w.bitte;
  const l = w.lager[0]!;
  if (!q || l[q.ware] < q.menge) return false;
  l[q.ware] -= q.menge; if (gibtGeld(w.epoche)) w.gold += q.gold; else einlagern(w, 0, 'bernstein', bittePerlen(w)); freuen(w, 5, 'Du hast geholfen'); w.bitte = null; w.bitteZeit = BITTE_PAUSE;
  return true;
}
export function bitteAblehnen(w: Welt) { w.bitte = null; w.bitteZeit = BITTE_PAUSE; }
