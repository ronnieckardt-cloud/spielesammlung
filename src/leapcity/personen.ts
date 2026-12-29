import { BUDEN, amBoden, type Ort } from './orte';
import { bodenHoehe, glaetten, hinaus, nahe, ort, type Weg } from './stadt';
import { dingeNah } from './dinge';
import { JAKOB } from './bauplaene';

/** Wer in Weimar einen Namen hat. Goethe und die anderen Berühmten sind Darsteller im Kostüm; was sie erzählen, stimmt. */
export type PersonId = 'Goethe' | 'Schiller' | 'Anna Amalia' | 'Liszt' | 'Rosi' | 'Elli' | 'Mika' | 'Tilda' | 'Kolja' | 'Vera' | 'Brandt' | 'Wieland' | 'Tim' | 'Sammler' | 'Nele';
export type Person = { id: PersonId; rolle: string; farbe: string; ort?: Ort; blick?: number; weg?: Weg; tempo?: number; spricht: readonly string[] };
/** Ein Spaziergang neben der Kutschenspur: Von allen Abständen zur Mitte wird der genommen, auf dem am wenigsten im Weg steht. */
const weg = (p: readonly (readonly [number, number])[]): Weg => {
  const w = glaetten(p, 3);
  const linie = (quer: number): Weg => { const n = Array.from({ length: Math.floor(w.lang) }, (_, i) => ort(w, i, quer)); return { x: Float32Array.from(n.map((o) => o.x)), z: Float32Array.from(n.map((o) => o.z)), n: n.length, lang: n.length - 1 }; };
  const stoert = (l: Weg) => { let n = 0; for (let i = 0; i < l.n; i++) { const [x, z] = [l.x[i]!, l.z[i]!]; if (nahe(x, z, 0.4).length || dingeNah(x, z, 0.4).some((d) => d.y0 < 1.9)) n++; } return n; };
  const b = Array.from({ length: 28 }, (_, i) => (1.6 + (i >> 1) * 0.22) * (i % 2 ? -1 : 1)).map(linie).reduce((a, b) => (stoert(b) < stoert(a) ? b : a));
  // Was dann noch im Weg steht, wird in weitem Bogen umgangen, alle Schritte auf derselben Seite.
  const seite = new Map<number, number>();
  for (let r = 0; r < 60; r++) {
    for (let i = 1; i < b.n - 1; i++) { b.x[i] = b.x[i]! * 0.5 + (b.x[i - 1]! + b.x[i + 1]!) * 0.25; b.z[i] = b.z[i]! * 0.5 + (b.z[i - 1]! + b.z[i + 1]!) * 0.25; }
    for (let i = 1; i < b.n - 1; i++) {
      const [x, z] = [b.x[i]!, b.z[i]!];
      const [tx, tz] = [b.x[i + 1]! - b.x[i - 1]!, b.z[i + 1]! - b.z[i - 1]!];
      const l = Math.hypot(tx, tz) || 1;
      for (const d of dingeNah(x, z, 0.9)) if (d.y0 < 1.9) {
        const q = ((x - d.x) * -tz + (z - d.z) * tx) / l;
        const s = seite.get(d.nr) ?? (Math.sign(q) || 1);
        seite.set(d.nr, s);
        const fehlt = Math.hypot(d.b, d.t) / 2 + 0.4 - q * s;
        if (fehlt > 0) { b.x[i] = b.x[i]! - (tz / l) * s * fehlt * 0.8; b.z[i] = b.z[i]! + (tx / l) * s * fehlt * 0.8; }
      }
      for (const k of nahe(b.x[i]!, b.z[i]!, 0.5)) { const p = hinaus(k, b.x[i]!, b.z[i]!, 0.5); if (p) { b.x[i] = p.x; b.z[i] = p.z; } }
    }
  }
  return b;
};
const an = (art: string) => { const b = BUDEN.find((q) => q.id === art)!; return { ort: { x: b.x, y: b.y, z: b.z }, blick: b.blick }; };
export const PERSONEN: readonly Person[] = [
  { id: 'Goethe', rolle: 'Darsteller im blauen Rock', farbe: '#7fb2ff', tempo: 1.05, weg: weg([[-256, 2], [-240, 12], [-196, 58], [-140, 81], [-64, 77], [-40, 73], [-20, 64], [-20, 90], [-30, 130], [-34, 172]]), spricht: [
    'Der echte Goethe kam 1775 nach Weimar. Er wollte nur kurz bleiben. Es wurden über fünfzig Jahre.', 'Am Frauenplan stand sein großes gelbes Haus. Vorn die Gäste, hinten ein kleines Zimmer zum Schreiben.', 'Den Park an der Ilm hat er mitgeplant. Kein Beet, keine gerade Hecke: Es soll aussehen, als wäre es von selbst so schön.',
    'Goldene Ginkgoblätter? Über so eines hat Goethe ein Gedicht geschrieben. Ein Blatt oder zwei? Das fragte er sich.', 'Man sagt, seine letzten Worte seien „Mehr Licht!“ gewesen. Bewiesen ist es nicht. Aber schön.', 'Ich bin nur der Darsteller. Der Rock kratzt, der Ruhm auch.'] },
  { id: 'Schiller', rolle: 'Darsteller, meistens in Eile', farbe: '#ffb07a', tempo: 1.35, weg: weg([[-90, 74], [-140, 74], [-196, 52], [-226, 27]]), spricht: [
    'Der echte Schiller wohnte gleich hier. Darum heißt sie Schillerstraße. Praktisch, oder?', 'In diesem Haus ist der „Wilhelm Tell“ fertig geworden. Der mit dem Apfel.', 'Es heißt, er hatte faule Äpfel in der Schublade, weil er bei dem Geruch besser schreiben konnte. Goethe wurde davon schlecht.', 'Goethe und Schiller haben sich über tausend Briefe geschrieben. Obwohl sie Nachbarn waren!'] },
  { id: 'Anna Amalia', rolle: 'Darstellerin der Herzogin', farbe: '#e9a6ff', ort: amBoden(95, 60.5), blick: 2.6, spricht: [
    'Herzogin Anna Amalia machte aus einem alten Schloss eine Bibliothek. Der Saal darin ist weiß und golden, mit Büchern bis unter die Decke.', '2004 hat es hier gebrannt. Die Weimarer bildeten eine Menschenkette und trugen die Bücher von Hand hinaus.', 'Sie holte Dichter und Musiker nach Weimar. Ohne sie gäbe es hier viel weniger zu erzählen.'] },
  { id: 'Liszt', rolle: 'Darsteller mit sehr viel Haar', farbe: '#d9e4ea', ort: amBoden(70, 38), blick: -0.8, spricht: [
    'Franz Liszt spielte so wild Klavier, dass die Leute in Ohnmacht fielen. Die Hochschule hier trägt seinen Namen.', 'Hörst du den Beat? Darunter liegt ein Stück von Johann Sebastian Bach. Der war hier Organist.', 'Bach wollte 1717 weg aus Weimar. Der Herzog ließ ihn dafür vier Wochen einsperren. Hartes Pflaster!'] },
  { id: 'Rosi', rolle: 'am Grill', farbe: '#ff9d6b', ...an('b-wurst'), spricht: ['Rostbratwurst! Vom Rost, darum heißt sie so. Mit Senf. Frag nicht nach Ketchup.', 'In Thüringen gibt es Bratwurst seit über sechshundert Jahren. Da steht’s sogar auf einer alten Rechnung.', 'Im Oktober ist Zwiebelmarkt. Dann passt hier keine Maus mehr durch.'] },
  { id: 'Elli', rolle: 'im Eiscafé', farbe: '#9fe8d0', ...an('b-eis'), spricht: ['Zwei Kugeln? Ich empfehle Holunder und Walnuss.', 'Schiller hätte Zitrone genommen. Behaupte ich einfach mal.', 'Eis macht leicht. Zumindest springst du danach so.'] },
  { id: 'Mika', rolle: 'im „Sprungbrett“', farbe: '#ffd23f', ...an('b-laden'), spricht: ['Weit, eng, kurz, lang: Hauptsache, du kannst drin springen.', 'Die Baggys sind gerade erst reingekommen. Vorsicht an den Regenrinnen.', 'Aufdrucke mache ich selbst. Der Ginkgo ist mein Liebling, den gibt es aber nicht für Geld.'] },
  { id: 'Tim', rolle: 'am Funk, mit Fernglas', farbe: '#8fd6ff', ort: { x: 1201.2, y: JAKOB.stock[2], z: 3202.2 }, blick: Math.PI / 2, spricht: [
    'Von hier oben sehe ich alles. Auch dass du gestern bei Rot gegangen bist.', 'Das große Rohr da ist für die Sterne. Tagsüber nehme ich es für dich.', 'Funk ist besser als Telefon. Da hört niemand mit. Außer … na ja, alle.', 'Ich bin nicht faul. Einer muss doch oben bleiben und aufpassen!', 'Im Atelier nebenan haben sie ganz Weimar aus Holz gebaut. Dich hab ich auch schon draufgestellt.'] },
  { id: 'Nele', rolle: 'druckt im Gerberhaus', farbe: '#ff8fc0', ort: { x: 1212.4, y: 0, z: 3596.6 }, blick: Math.PI / 2, spricht: [
    'Vorsicht, die Plakate sind noch nass. Und jetzt deine Jacke auch.', 'Hier darf jeder mitmachen. Nur den Pinsel auswaschen, das macht keiner.', 'Der Tisch mit den vier Armen ist ein Karussell für Siebe. Jede Farbe bekommt ihre eigene Runde.', 'Das Haus ist laut, bunt und meistens offen. So soll es sein.'] },
];
/** Sie gibt es nur in der Geschichte. Sie stehen dort, wo ihr Kapitel spielt, und sonst nirgends in der Stadt. */
const NUR_GESCHICHTE: Readonly<Partial<Record<PersonId, { rolle: string; farbe: string }>>> = { Tilda: { rolle: 'zieht die Rathausuhr auf', farbe: '#b9d98a' }, Kolja: { rolle: 'Dachdeckermeister', farbe: '#ffa25c' }, Vera: { rolle: 'hat das Lichtnetz gebaut', farbe: '#d3b8ff' }, Brandt: { rolle: 'Kommissarin', farbe: '#9cc7ff' }, Wieland: { rolle: 'Kommissar, wie der Dichter', farbe: '#e6d29a' }, Tim: { rolle: 'am Funk, mit Fernglas', farbe: '#8fd6ff' }, Sammler: { rolle: 'mit Zylinder und Handschuhen', farbe: '#d9b8ff' } };
/** Kommissarin Brandt und Kommissar Wieland warten am Schloss auf jemanden, der schneller ist als ihre Leute. */
export const WACHE: Ort = amBoden(104, -56);
export const WACHE_FRAUENPLAN: Ort = amBoden(-66, 150);
export const steckbrief = (id: PersonId): { rolle: string; farbe: string } => NUR_GESCHICHTE[id] ?? PERSONEN.find((p) => p.id === id)!;
export const person = (id: string) => PERSONEN.find((p) => p.id === id);
/** Wo jemand gerade ist: Spaziergänger gehen hin und her und bleiben stehen, sobald der Held nahe ist. */
export function personOrt(p: Person, uhr: number): Ort & { blick: number; geht: boolean } {
  if (p.ort) return { ...p.ort, blick: p.blick ?? 0, geht: false };
  const w = p.weg!;
  const [lauf, pause] = [w.lang / p.tempo!, 14];
  const t = uhr % ((lauf + pause) * 2);
  const hin = t < lauf + pause;
  const q = Math.min(1, (hin ? t : t - lauf - pause) / lauf);
  const o = ort(w, (hin ? q : 1 - q) * w.lang, 0);
  return { x: o.x, y: bodenHoehe(o.x, o.z, 1.5), z: o.z, blick: o.blick + (hin ? 0 : Math.PI), geht: q < 1 };
}
