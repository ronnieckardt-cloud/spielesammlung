import { rng } from '../core/rng';
import { sagt, type Stufe } from './auftrag';
import type { Einsatz } from './einsaetze';
import { REVIERE } from './faelle';
import type { GegnerArt } from './gauner';
import { amBoden, aufDach, dachNahe, strecke } from './orte';

/**
 * Großeinsätze — rein, getestet. Ronni und Flo: „Lieber stärkere, bessere Missionen mit mehr Leuten und mehr Kämpfen als nur so kurze“, und:
 * „Ab Stufe 20 hat man das Gefühl, dass überhaupt keine Missionen kommen.“ Das stimmte: Tim hatte acht Einsätze, danach schwieg er für immer.
 *
 * Jeder hat mehrere Schauplätze, drei bis fünf Raufereien mit je vier bis fünf Truppen und bis zu acht Gegnern auf einmal, dazwischen Verfolgung und Suche, am Ende einen
 * Anführer. Flo ist dabei nie allein (`helfer`). Sie gehen nie aus: Sind alle geschafft, kommen sie neu gemischt und mit mehr Gegnern wieder.
 * Wer mittendrin aufhört, macht später am selben Teil weiter (`teil` im Stand).
 */
export const TATORTE = { museum: amBoden(-195, -288), demokratie: amBoden(86, 50), bahnhof: amBoden(-240, -632), theater: amBoden(-268, 0), burg: amBoden(101, -91) } as const;
const dach = (x: number, z: number) => aufDach(dachNahe(x, z, 90));
const [f, t, b, w] = [sagt('Flo'), sagt('Tim'), sagt('Brandt'), sagt('Wieland')];
const [ga, gl, ka, pu, ch, zo, ps] = [sagt('Gangster'), sagt('Glatze'), sagt('Kapuze'), sagt('Punk'), sagt('Chef'), sagt('Zoff'), sagt('Psst')];
const [ro, ko, go, si, mi, el] = [sagt('Rosi'), sagt('Kolja'), sagt('Goethe'), sagt('Schiller'), sagt('Mika'), sagt('Elli')];
const [G, L, A, P, H, C, Z, S] = ['gangster', 'glatze', 'autonom', 'punk', 'hund', 'chef', 'zoff', 'psst'] as const satisfies readonly GegnerArt[];
export type Grosseinsatz = Einsatz & { gross: true };

export const GROSSEINSAETZE: readonly Grosseinsatz[] = [
  {
    id: 'n-gross-markt', gross: true, name: 'Der Überfall auf den Zwiebelmarkt', text: 'Drei Banden wollen alle Stände ausräumen. Rosi und die Dachdecker helfen dir', ort: REVIERE.herder, koepfe: [G, P, C], gerettet: 'Der ganze Zwiebelmarkt, jeder Stand',
    funk: ['Flo, das ist ein Großeinsatz! Morgen ist Zwiebelmarkt, und heute kommen drei Banden, um ihn auszuräumen.', 'Vierzig Stände, das Geld vom ganzen Jahr! Die Ersten sammeln sich am Herderplatz.', 'Das dauert länger. Aber du bist nicht allein: Rosi und die Dachdecker kommen mit!'],
    stufen: [
      { art: 'rauferei', ziel: 'Halt die Ersten am Herderplatz auf', ort: REVIERE.herder, helfer: ['Rosi', 'Dachdecker'], truppen: [[G, G, A], [G, A, G, A, H], [L, G, A, G, L, G]] },
      { art: 'reden', ziel: 'Was haben sie vor?', zeilen: [ro('Wer meine Bude anfasst, bekommt es mit der Zange zu tun!'), ga('Uff. Wir sollten euch doch nur ablenken. Die Punks holen die Kassen!'), t('Er hat recht! Am Theater laden sie gerade alles auf einen Wagen.')] },
      { art: 'rauferei', ziel: 'Rette die Kassen am Theater', ort: TATORTE.theater, helfer: ['Rosi', 'Kolja', 'Dachdecker'], truppen: [[P, P, A], [P, G, A, P, G], [A, L, P, G, A, L, P]] },
      { art: 'jagd', wer: 'punk', ziel: 'Einer haut mit der größten Kasse ab. Hinterher!', weg: strecke([[-150, -250], [-190, -200], [-240, -140], [-200, -60], [-130, -100], [-120, -160]]), tempo: 9.2 },
      { art: 'reden', ziel: 'Nimm die Kasse', zeilen: [pu('Na gut, na gut! Aber den Schlüssel hat der Chef. Und der steht schon am Schloss.'), ko('Dann gehen wir da jetzt alle zusammen hin. Meine Jungs haben Feierabend und schlechte Laune.')] },
      { art: 'hin', ziel: 'Bring die Kasse zum Schloss', ort: TATORTE.burg, nah: 24, traegt: 'paket' },
      { art: 'rauferei', ziel: 'Stell den Chef am Schloss', ort: TATORTE.burg, helfer: ['Rosi', 'Kolja', 'Dachdecker', 'mann'], truppen: [[G, G, L, G], [L, A, L, H, A, G], [C, G, L, G, A, G]] },
      { art: 'reden', ziel: 'Feierabend', zeilen: [ch('Gegen den einen Jungen kam ich ja noch an. Aber gegen die mit der Zange …'), ro('Morgen um sechs hilfst du mir beim Zwiebelschälen. Alle vierzig Zöpfe!'), f('Tim? Der Markt ist sicher.'), t('Und ich rieche ihn schon bis hier oben. Bring mir eine Wurst mit!')] },
    ],
  },
  {
    id: 'n-gross-zug', gross: true, name: 'Der Sonderzug', text: 'Ein Zug voller Banden rollt in den Bahnhof. Mit den Kommissaren quer durch die Nordstadt', ort: TATORTE.bahnhof, koepfe: [G, L, Z], gerettet: 'Die halbe Nordstadt und hundert Koffer',
    funk: ['Flo, Großeinsatz am Bahnhof! Da rollt gerade ein Zug ein, der auf keinem Fahrplan steht.', 'Alle Fenster voll mit Goldketten und Glatzen! Die wollen den Reisenden die Koffer abnehmen und dann in die Stadt.', 'Brandt und Wieland sind schon da, aber zu zweit schaffen die das nie. Los!'],
    stufen: [
      { art: 'rauferei', ziel: 'Lass keinen vom Bahnhof in die Stadt', ort: TATORTE.bahnhof, helfer: ['Brandt', 'Wieland'], truppen: [[G, L, G], [G, G, L, H, G], [L, G, A, L, G, G, H]] },
      { art: 'reden', ziel: 'Sprich mit den Kommissaren', zeilen: [w('Fünfzehn Leute, und keiner hat eine Fahrkarte.'), b('Das war erst der vordere Wagen. Der hintere ist schon beim Atrium ausgestiegen.'), f('Dann laufen wir!'), w('Er sagt „wir“. Ich bin zweiundfünfzig.')] },
      { art: 'rauferei', ziel: 'Stopp den zweiten Wagen am Atrium', ort: REVIERE.atrium, helfer: ['Brandt', 'Wieland', 'student'], truppen: [[A, A, G], [A, G, P, A, G], [L, A, A, G, P, A, G]] },
      { art: 'suchen', ziel: 'Such auf den Dächern nach den geklauten Koffern', orte: [dach(-60, -400), dach(-120, -360), dach(20, -380)] },
      { art: 'reden', ziel: 'Mach einen Koffer auf', zeilen: [f('Kabel. Lautsprecher. Noch mehr Kabel. Und … eine Glitzerjacke?'), t('Oh nein. Das sind die Koffer von Zoff! Er will auf der Bühne im Norden ein Konzert geben. So laut, dass alle Fenster kaputtgehen!'), b('Ruhestörung in ganz Weimar. Jetzt wird es persönlich, ich habe morgen Frühdienst.')] },
      { art: 'rauferei', ziel: 'Räum die Gerberstraße frei', ort: REVIERE.gerber, helfer: ['Brandt', 'Wieland', 'student'], truppen: [[P, L, P, L], [P, A, L, P, A, H], [L, P, L, A, G, P, L]] },
      { art: 'rauferei', ziel: 'Zieh Zoff den Stecker', ort: REVIERE.buehne, helfer: ['Brandt', 'Wieland', 'student', 'mann'], truppen: [[P, P, A, G], [Z, P, A, G, P, A]] },
      { art: 'reden', ziel: 'Endlich Ruhe', zeilen: [zo('Manno! Ich hatte extra eine Zugabe geübt!'), w('Die können Sie auf der Wache vorspielen. Leise.'), b('Gute Arbeit, Flo. Der Zug fährt zurück, diesmal mit Fahrkarten.'), f('Und mit Handschellen?'), b('Und mit belegten Brötchen. Wir sind ja keine Unmenschen.')] },
    ],
  },
  {
    id: 'n-gross-west', gross: true, name: 'Weimar-West hält zusammen', text: 'Die Glatzen wollen den ganzen Spielplatz besetzen. Die Nachbarn machen nicht mit', ort: REVIERE.west, koepfe: [L, H, C], gerettet: 'Der Spielplatz von Weimar-West',
    funk: ['Flo, Großeinsatz in Weimar-West! Die Glatzen haben den Spielplatz abgesperrt. Eintritt: zehn Taler pro Kind!', 'Und wer nicht zahlt, dem nehmen sie den Roller weg. Elf Roller haben sie schon.', 'Die Nachbarn haben genug. Mika wartet mit ihnen im Hof auf dich!'],
    stufen: [
      { art: 'rauferei', ziel: 'Räum den Hof', ort: REVIERE.west, helfer: ['Mika', 'mann', 'frau'], truppen: [[L, L, H], [L, G, L, H, G], [L, L, G, L, G, H]] },
      { art: 'reden', ziel: 'Sprich mit Mika', zeilen: [mi('Hast du das gesehen? Frau Krause aus dem dritten Stock hat einen mit der Einkaufstasche erwischt!'), f('Wo sind die Roller?'), mi('Hinten bei den Blocks. Aber da steht der Rest der Bande. Und das sind viele.')] },
      { art: 'rauferei', ziel: 'Hol die Roller bei den Blocks', ort: REVIERE.block, helfer: ['Mika', 'mann', 'frau'], truppen: [[L, G, G, L], [G, L, A, L, G, A], [L, L, G, H, L, G, L, G]] },
      { art: 'reden', ziel: 'Zähl die Roller', zeilen: [f('Neun, zehn … Einer fehlt.'), gl('Der goldene? Den hat der Chef. Der fährt damit im Hinterhof im Kreis und lacht.'), mi('Der gehört meiner kleinen Schwester!')] },
      { art: 'rauferei', ziel: 'Hol den goldenen Roller vom Chef', ort: REVIERE.hinterhof, helfer: ['Mika', 'mann', 'frau'], truppen: [[L, G, L, G, H], [C, L, G, L, G, L]] },
      { art: 'reden', ziel: 'Nimm den Roller', zeilen: [ch('Ich wollte doch nur auch mal. Ich hatte als Kind keinen.'), f('Dann frag doch einfach.'), ch('… Darf ich auch mal?'), mi('Fünf Minuten. Aber erst baut ihr die Absperrung ab!')] },
      { art: 'rauferei', ziel: 'Die Letzten geben am Bolzplatz nicht auf', ort: REVIERE.bolzplatz, helfer: ['Mika', 'mann', 'frau', 'student'], truppen: [[A, G, A, G], [L, A, G, P, L, A, G], [P, L, A, L, G, A, P, G]] },
      { art: 'reden', ziel: 'Geschafft', zeilen: [mi('Der Spielplatz ist offen! Umsonst, für alle.'), f('Und Frau Krause?'), mi('Backt Kuchen. Für alle. Sogar für den Chef, weil der so schön aufgeräumt hat.'), t('Kuchen? Moment, ich komm runter!')] },
    ],
  },
  {
    id: 'n-gross-theater', gross: true, name: 'Ein Stück mit zu vielen Räubern', text: 'Schillers „Räuber“ haben Premiere, und plötzlich kommen echte. Goethe und Schiller spielen mit', ort: TATORTE.theater, koepfe: [A, P, S], gerettet: 'Die Premiere, mit elf Minuten Beifall',
    funk: ['Flo, Großeinsatz am Theater! Heute Abend gibt es Schillers „Räuber“. Nur sind gerade zehn Räuber zu viel da.', 'Das sind echte! Sie nehmen die Kostüme mit, die Lampen und die Kronjuwelen aus Glas.', 'Goethe und Schiller stehen schon mit dem Theaterdegen vor der Tür. Kannst du die beiden bitte nicht allein lassen?'],
    stufen: [
      { art: 'rauferei', ziel: 'Wirf die falschen Räuber hinaus', ort: TATORTE.theater, helfer: ['Goethe', 'Schiller'], truppen: [[A, A, G], [A, P, G, A, G], [A, G, P, A, L, G]] },
      { art: 'reden', ziel: 'Sprich mit den Darstellern', zeilen: [si('Freiheit! Habt ihr gesehen, wie ich den Langen erwischt habe? Das kommt ins nächste Stück!'), go('Man merkt die Absicht, und man ist verstimmt. Sie haben mir den Hut geklaut.'), t('Die Kostüme fliegen Richtung Museum. Wirklich, da fliegt ein Umhang!')] },
      { art: 'rauferei', ziel: 'Rette die Kostüme am Museum', ort: TATORTE.museum, helfer: ['Goethe', 'Schiller', 'student'], truppen: [[P, A, P, A], [G, A, P, G, A, H], [A, L, P, A, G, L, A]] },
      { art: 'suchen', ziel: 'Sammle die Kronjuwelen von den Dächern', orte: [dach(-190, -196), dach(-196, -150), dach(-120, -160), dach(-50, -62)] },
      { art: 'reden', ziel: 'Zähl die Juwelen', zeilen: [f('Krone, Zepter, Kette, Ring. Alles aus Glas. Warum klaut man das?'), ka('Aus GLAS? Psst hat gesagt, die sind echt! Der wartet doch im Park auf uns!'), go('Dann bringen wir ihm die Wahrheit. Sie tut manchmal weh.')] },
      { art: 'rauferei', ziel: 'Schlag dich zum Park durch', ort: TATORTE.demokratie, helfer: ['Goethe', 'Schiller', 'student'], truppen: [[G, A, G, A], [P, G, A, L, G, P, A]] },
      { art: 'rauferei', ziel: 'Stell Psst im Park', ort: REVIERE.park, helfer: ['Goethe', 'Schiller', 'student', 'frau'], truppen: [[A, A, G, A], [S, A, G, A, G, A]] },
      { art: 'reden', ziel: 'Vorhang auf', zeilen: [ps('Aus Glas … Und dafür der ganze Krach.'), si('Sag mal, du kannst dich unsichtbar machen? Ich brauche noch ein Gespenst für den dritten Akt!'), ps('… Muss ich dabei reden?'), si('Kein Wort!'), ps('Bin dabei.'), f('Und Goethes Hut?'), go('Den hatte ich die ganze Zeit auf.')] },
    ],
  },
  {
    id: 'n-gross-hunde', gross: true, name: 'Alle Hunde sind weg', text: 'In einer Nacht sind alle Hunde von Weimar verschwunden. Bring sie nach Hause', ort: REVIERE.hof, koepfe: [H, L, G], gerettet: 'Alle siebenundzwanzig Hunde von Weimar',
    funk: ['Flo, wach auf, Großeinsatz! In ganz Weimar bellt nichts mehr. Alle Hunde sind weg, siebenundzwanzig Stück!', 'Die Glatzen haben sie eingesammelt. Sie sollen für eine Bande Taschen klauen. Die armen Kerle!', 'Im Hof an der Gerberstraße hab ich ein Jaulen gehört. Elli ist schon hingerannt, ihr Dackel fehlt auch!'],
    stufen: [
      { art: 'rauferei', ziel: 'Lass die Hunde im Hof frei', ort: REVIERE.hof, helfer: ['Elli', 'frau'], truppen: [[L, H, L], [L, H, G, H, L], [G, H, L, H, L, G]] },
      { art: 'reden', ziel: 'Sprich mit Elli', zeilen: [el('Sechs Hunde sind schon nach Hause gelaufen! Aber mein Waldi war nicht dabei.'), gl('Der Dackel? Der beißt! Den haben sie weiter zur Bühne gebracht. Der hat drei von uns in die Wade gezwickt.'), el('Das ist mein Waldi!')] },
      { art: 'rauferei', ziel: 'Such bei der Bühne weiter', ort: REVIERE.buehne, helfer: ['Elli', 'frau', 'mann'], truppen: [[P, H, P, L], [L, H, A, P, H, A], [G, L, H, A, L, G, H]] },
      { art: 'jagd', wer: 'autonom', ziel: 'Einer flüchtet mit allen Leinen. Hinterher!', weg: strecke([[-66, -110], [-130, -150], [-180, -110], [-240, -140], [-200, -60], [-120, -40]]), tempo: 9.3 },
      { art: 'reden', ziel: 'Frag ihn aus', zeilen: [ka('Ich mag Hunde doch! Ich hab denen heimlich Wurst gegeben.'), f('Wo sind die anderen?'), ka('Am Schloss. Der Chef will sie heute Nacht verkaufen. Beeil dich, bitte.'), f('Komm mit. Du kannst die Leinen halten.')] },
      { art: 'rauferei', ziel: 'Befrei die letzten Hunde am Schloss', ort: TATORTE.burg, helfer: ['Elli', 'frau', 'mann', 'student'], truppen: [[G, H, G, L], [L, G, H, L, A, H], [C, L, G, H, G, L, G]] },
      { art: 'reden', ziel: 'Alle da?', zeilen: [el('Fünfundzwanzig, sechsundzwanzig … WALDI!'), ch('Nehmen Sie ihn! Bitte! Er hat meinen Stiefel gefressen!'), t('Horch mal, Flo. Ganz Weimar bellt wieder.'), f('Schön. Aber schlafen kann jetzt keiner mehr.')] },
    ],
  },
  {
    id: 'n-gross-alle', gross: true, name: 'Der Tag der Banden', text: 'Alle Banden, alle drei Anführer, fünf Schauplätze. Halb Weimar steht an deiner Seite', ort: TATORTE.demokratie, koepfe: [C, Z, S], gerettet: 'Ganz Weimar, von der Ilm bis zum Theater',
    funk: ['Flo, das ist der größte Einsatz, den es je gab. Alle Banden haben sich zusammengetan!', 'Der Chef, Zoff und Psst wollen sich heute die Stadt aufteilen. Einer nimmt den Markt, einer das Schloss, einer den Park.', 'Ich hab alle angefunkt, die ich kenne. Rosi, Kolja, Mika, die Kommissare. Sie kommen alle. Führ sie an!'],
    stufen: [
      { art: 'rauferei', ziel: 'Schlag die Vorhut zurück', ort: TATORTE.demokratie, helfer: ['Rosi', 'Kolja', 'Mika'], truppen: [[G, A, L, P], [G, L, A, G, P, H], [L, G, A, P, L, G, A]] },
      { art: 'reden', ziel: 'Sprich mit allen', zeilen: [ro('Ich hab die große Zange dabei.'), ko('Und ich die ganze Baustelle.'), mi('Zoff hat sich am Theater breitgemacht. Hört ihr das?'), f('Leider ja. Los geht’s!')] },
      { art: 'rauferei', ziel: 'Nimm Zoff das Theater ab', ort: TATORTE.theater, helfer: ['Rosi', 'Kolja', 'Mika'], truppen: [[P, A, P, G, L], [Z, P, G, A, P, L]] },
      { art: 'reden', ziel: 'Einer weniger', zeilen: [zo('Pah! Psst findet ihr nie. Der sitzt da, wo es am leisesten ist.'), t('Am leisesten? Der Herderplatz! Da hat seit einer Stunde keine Taube mehr gegurrt.')] },
      { art: 'rauferei', ziel: 'Überrasch Psst am Herderplatz', ort: REVIERE.herder, helfer: ['Brandt', 'Wieland', 'Mika'], truppen: [[A, G, A, A, G], [S, A, G, A, L, A]] },
      { art: 'jagd', wer: 'gangster', ziel: 'Ein Bote will den Chef warnen. Hol ihn ein!', weg: strecke([[60, -60], [20, -110], [-30, -110], [-66, -110], [-130, -150], [-180, -110]]), tempo: 9.4 },
      { art: 'reden', ziel: 'Lies den Zettel', zeilen: [f('„Boss, sie sind zu viele. Komm mit allen zum Schloss.“'), b('Dann stellen wir uns auch mit allen ans Schloss.'), w('Ich habe Verstärkung gerufen. Es ist meine Mutter. Unterschätzt sie nicht.')] },
      { art: 'rauferei', ziel: 'Die große Rauferei am Schloss', ort: TATORTE.burg, helfer: ['Rosi', 'Kolja', 'Mika', 'Brandt', 'Wieland'], truppen: [[G, L, G, A, L, G], [P, A, L, H, G, A, P, L], [C, G, L, A, G, L, A]] },
      { art: 'rauferei', ziel: 'Alle drei Anführer im Park', ort: REVIERE.park, helfer: ['Rosi', 'Kolja', 'Mika', 'Brandt', 'Wieland'], truppen: [[C, Z, G, A], [S, C, L, G, A, L]] },
      { art: 'reden', ziel: 'Weimar gehört allen', zeilen: [ch('Gut. Wir teilen Weimar NICHT auf.'), zo('War eh zu viel zum Putzen.'), ps('Pst.'), ro('Bratwurst für alle! Auch für euch drei. Aber hinten anstellen!'), t('Flo? Von hier oben sieht das aus wie ein Volksfest. Und du mittendrin.'), f('Komm runter, Tim. Das hier ist auch dein Fest.')] },
    ],
  },
];
export const grossVon = (id: string) => GROSSEINSAETZE.find((q) => q.id === id);

/** Mehr stehen nie zugleich da: So viele behält man auf dem Handy noch im Blick. */
export const GEDRAENGE = 8;
/** Zwischen die ersten Truppen und die letzte schieben sich noch zwei gemischte: Fünf Truppen je Platz, sonst wäre nach einer halben Minute alles vorbei. */
const DAZWISCHEN = 2;
/** Und jeder hält mehr aus als bei den kleinen Einsätzen, schließlich haut Flo nicht allein. */
export const ZAEH = 1.45;
/**
 * Baut die Raufereien aus. `mehr` ist die Verstärkung beim Wiedersehen: je Truppe so viele Leute mehr, höchstens drei. Von den Werfern und Hunden
 * nie mehr, als das Bild zeigen kann.
 */
export function verstaerkt(q: Einsatz, mehr: number): readonly Stufe[] {
  const dazu = Math.max(0, Math.min(3, Math.floor(mehr))); const w = rng(`${q.id}-${dazu}`);
  const voller = (l: readonly GegnerArt[], n: number): GegnerArt[] => [...l, ...Array.from({ length: Math.max(0, Math.min(n, GEDRAENGE - l.length)) }, () => w.waehlen([G, L, A] as const))];
  return q.stufen.map((s) => {
    if (s.art !== 'rauferei') return s;
    // Die gemischten bestehen aus denen, die hier ohnehin herumstehen, ohne Anführer: Der kommt zuletzt.
    const hier = s.truppen.flat().filter((a) => a === G || a === L || a === A); const vorletzte = s.truppen.at(-2)!.length;
    const neue = Array.from({ length: DAZWISCHEN }, (_, i) => Array.from({ length: Math.min(6, vorletzte + i) }, (): GegnerArt => w.waehlen(hier)));
    return { ...s, zaeh: ZAEH, truppen: [...s.truppen.slice(0, -1), ...neue, s.truppen.at(-1)!].map((l) => voller(l, dazu)) };
  });
}
/** So viele Teile hat ein Einsatz, und der wievielte gerade läuft: Bei einer Viertelstunde will man wissen, wie weit man ist. */
export const teilText = (q: Einsatz, stufe: number) => `Teil ${Math.min(stufe + 1, q.stufen.length)} von ${q.stufen.length}`;
