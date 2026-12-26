import { rng } from '../core/rng';
import type { Auftrag } from './auftrag';
import { reihum } from './ruhe';
import { baeumeNah, dingeNah } from './dinge';
import { WERTE, kampfAnfang, type Gegner, type GegnerArt, type Kampf } from './gauner';
import { STRASSEN, bodenHoehe, glaetten, grund, nahe, ort, type Strasse, type Weg } from './stadt';

/**
 * Banden, die durch die Stadt ziehen — rein. Man sieht sie die Straße entlangkommen und entscheidet selbst, ob man sie aufhält:
 * Ohne einen Tipp auf „Aufhalten!“ passiert nichts, niemand wird überfallen. Jede Bande hat etwas ausgefressen, sonst gäbe es keinen Grund.
 */
type Sorte = { name: string; leute: readonly GegnerArt[]; grund: string; danach: string; spruch: string };
export const SORTEN: readonly Sorte[] = [
  { name: 'Goldketten', leute: ['gangster', 'gangster'], grund: 'Sie haben einer Frau die Handtasche weggerissen', danach: 'Die Handtasche ist wieder bei ihrer Besitzerin', spruch: 'Was guckst du so, Kleiner?' },
  { name: 'Punks', leute: ['punk', 'punk', 'punk'], grund: 'Sie haben die Trinkgeldkasse vom Eiscafé', danach: 'Elli zählt die Trinkgeldkasse nach. Alles da', spruch: 'Ey, das ist unsere Straße!' },
  { name: 'Glatzen', leute: ['glatze', 'glatze'], grund: 'Sie haben einem Jungen das Fahrrad abgenommen', danach: 'Der Junge hat sein Fahrrad zurück', spruch: 'Verzieh dich!' },
  { name: 'Kapuzen', leute: ['autonom', 'autonom', 'autonom'], grund: 'Sie haben die Kasse vom Buchladen dabei', danach: 'Die Kasse steht wieder im Buchladen', spruch: 'Wir waren das nicht. Also … nicht alle.' },
  { name: 'Glatzen mit Hund', leute: ['glatze', 'glatze', 'hund'], grund: 'Sie haben dem Straßenmusiker den Hut geklaut', danach: 'Der Straßenmusiker hat Hut und Münzen zurück', spruch: 'Rex, zeig ihm mal die Zähne.' },
  { name: 'Goldketten zu viert', leute: ['gangster', 'gangster', 'gangster', 'gangster'], grund: 'Vier Handys und eine Uhr, alles geklaut', danach: 'Vier Handys und eine Uhr sind zurück', spruch: 'Vier gegen einen. Rechne mal.' },
];
/** Was sie ausgefressen haben. Truppe und Tat werden getrennt reihum gemischt, so kommt dieselbe Mischung fast nie wieder. */
export const TATEN: readonly { grund: string; danach: string }[] = [
  ...SORTEN.map((q) => ({ grund: q.grund, danach: q.danach })),
  { grund: 'Sie haben die Klassenkasse der 4b mitgenommen', danach: 'Die 4b fährt doch noch ins Freibad' },
  { grund: 'Sie haben einem Paketboten den ganzen Wagen ausgeräumt', danach: 'Alle Pakete kommen heute noch an' },
  { grund: 'Sie haben den Gartenzwerg von Frau Krause entführt', danach: 'Der Gartenzwerg steht wieder am Teich' },
  { grund: 'Sie haben alle Torten vom Konditor eingepackt', danach: 'Zwölf Torten gerettet, eine ist angebissen' },
  { grund: 'Sie verlangen Wegzoll an der Brücke, zwei Taler pro Kind', danach: 'Alle Kinder haben ihre Taler wieder' },
  { grund: 'Sie haben dem Zeitungsjungen die Tasche weggenommen', danach: 'Die Zeitung kommt heute etwas später, aber sie kommt' },
  { grund: 'Sie haben die Trompete aus der Musikschule mitgehen lassen', danach: 'Die Trompete ist zurück, verbeult war sie vorher schon' },
  { grund: 'Sie haben den Spendentopf fürs Tierheim eingesteckt', danach: 'Das Tierheim kann wieder Futter kaufen' },
  { grund: 'Sie haben einer alten Dame den Einkauf abgenommen', danach: 'Frau Krause bekommt ihre Kartoffeln zurück' },
  { grund: 'Sie haben auf dem Flohmarkt drei Tische leer geräumt', danach: 'Der Flohmarkt geht weiter' },
  { grund: 'Sie haben die neuen Schuhe aus dem Schaufenster', danach: 'Die Schuhe stehen wieder im Schaufenster' },
  { grund: 'Sie haben den Bollerwagen vom Kindergarten geklaut', danach: 'Der Kindergarten rollt wieder' },
];
export type Bande = { nr: number; sorte: Sorte; strasse: string; weg: Weg; quer: number; s: number; richtung: 1 | -1; steht: boolean; /** Sekunden, bis sie weiterziehen, wenn sie niemand aufhält. */ rest: number; leute: Gegner[] };
/** So nah muss man heran, damit sie stehen bleiben. */
export const BANDE_NAH = 9;
const TEMPO = 1.35;
const BREIT = 0.75;

const platz = (x: number, z: number) => grund(x, z) > -5 && !nahe(x, z, 0.7).some((h) => h.art !== 'bruecke') && dingeNah(x, z, 0.6).every((d) => d.y0 > 1.9) && !baeumeNah(x, z, 0.4).length;
/** Das längste Stück einer Straße, auf dem eine Gruppe nebeneinander gehen kann. An Autostraßen bleibt sie auf dem Gehweg. */
function stueck(s: Strasse): { weg: Weg; quer: number } | null {
  const w = glaetten(s.p, 2);
  let best: { weg: Weg; quer: number } | null = null;
  for (const quer of s.art === 'asphalt' ? [s.b / 2 + 1.5, -s.b / 2 - 1.5] : [0, s.b / 4, -s.b / 4]) {
    let a = 2;
    for (let q = 2; q <= w.lang - 2; q++) {
      const frei = q < w.lang - 3 && [-BREIT, BREIT].every((e) => { const o = ort(w, q, quer + e); return platz(o.x, o.z); });
      if (frei) continue;
      if (q - a > (best?.weg.lang ?? 26)) best = { weg: { x: w.x.slice(a, q), z: w.z.slice(a, q), n: q - a, lang: q - a - 1 }, quer };
      a = q + 1;
    }
  }
  return best;
}
const STUECKE = new Map<Strasse, ReturnType<typeof stueck>>();
const stueckVon = (s: Strasse) => { if (!STUECKE.has(s)) STUECKE.set(s, stueck(s)); return STUECKE.get(s)!; };

function stellen(b: Bande, h: { x: number; z: number }): Bande {
  const n = b.leute.length;
  return { ...b, leute: b.leute.map((g, i) => {
    const reihe = Math.floor(i / 2);
    const o = ort(b.weg, Math.max(0, Math.min(b.weg.lang, b.s - b.richtung * reihe * 1.6)), b.quer + (n > 1 ? (i % 2 ? BREIT : -BREIT) : 0), 1);
    const w = b.steht ? Math.atan2(h.z - o.z, h.x - o.x) : o.blick + (b.richtung < 0 ? Math.PI : 0);
    const v = b.steht ? 0 : TEMPO;
    return { ...g, x: o.x, y: bodenHoehe(o.x, o.z, 1.5), z: o.z, blick: w, vx: Math.cos(w) * v, vz: Math.sin(w) * v, zustand: b.steht ? 'wartet' as const : 'kommt' as const };
  }) };
}
/** Die nächste Bande: in Sichtweite, aber nie direkt vor der Nase. Die allererste geht durch die Schillerstraße, wenn die nicht zu weit weg ist. */
export function neueBande(nr: number, h: { x: number; z: number }): Bande | null {
  const w = rng(`bande-${nr}`);
  const wahl: { s: Strasse; q: NonNullable<ReturnType<typeof stueck>>; ab: number }[] = [];
  for (const s of STRASSEN) {
    // Erst grob: Die genaue Suche nach Platz lohnt nur für Straßen in der Nähe.
    const erste = nr === 0 && s.name === 'Schillerstraße';
    if (!s.p.some((p, i) => { const n = s.p[i + 1] ?? p; const t = Math.max(0, Math.min(1, ((h.x - p[0]) * (n[0] - p[0]) + (h.z - p[1]) * (n[1] - p[1])) / ((n[0] - p[0]) ** 2 + (n[1] - p[1]) ** 2 || 1))); return Math.hypot(p[0] + (n[0] - p[0]) * t - h.x, p[1] + (n[1] - p[1]) * t - h.z) < (erste ? 260 : 85); })) continue;
    const q = stueckVon(s);
    if (!q) continue;
    for (let ab = 2; ab < q.weg.lang - 2; ab += 6) { const o = ort(q.weg, ab, q.quer); const d = Math.hypot(o.x - h.x, o.z - h.z); if (d > 32 && d < (erste ? 280 : 100)) { wahl.push({ s, q, ab }); if (erste) return bauen(nr, { s, q, ab }, h); } }
  }
  return wahl.length ? bauen(nr, w.waehlen(wahl), h) : null;
}
function bauen(nr: number, { s, q, ab }: { s: Strasse; q: NonNullable<ReturnType<typeof stueck>>; ab: number }, h: { x: number; z: number }): Bande {
  const sorte: Sorte = { ...SORTEN[reihum('truppen', SORTEN.length, nr)]!, ...TATEN[reihum('taten', TATEN.length, nr)]! };
  // Sie kommen einem entgegen.
  const naeher = (k: number) => { const o = ort(q.weg, Math.max(0, Math.min(q.weg.lang, k)), q.quer); return Math.hypot(o.x - h.x, o.z - h.z); };
  return stellen({ nr, sorte, strasse: s.name, weg: q.weg, quer: q.quer, s: ab, richtung: naeher(ab + 5) < naeher(ab - 5) ? 1 : -1, steht: false, rest: 150, leute: sorte.leute.map((art, i): Gegner => ({ nr: i + 1, art, farbe: nr + i, x: 0, y: 0, z: 0, vx: 0, vz: 0, blick: 0, leben: WERTE[art].leben, zustand: 'kommt', uhr: 0, pause: 0.6 + i * 0.35, zielt: 0, seite: 1, wankt: 1, schiesst: false, salve: 0, vor: [0, 0] })) }, h);
}
export const bandeWeit = (b: Bande, h: { x: number; z: number }) => Math.min(...b.leute.map((g) => Math.hypot(g.x - h.x, g.z - h.z)));
export function bandeTakt(b: Bande, h: { x: number; y: number; z: number }, dt: number): Bande | null {
  const d = bandeWeit(b, h);
  const rest = b.rest - dt;
  // Niemand löst sich vor den Augen des Spielers auf.
  if (d > 190 || (rest < 0 && d > 60)) return null;
  const nah = d < (b.steht ? BANDE_NAH + 5 : BANDE_NAH) && Math.abs(h.y - b.leute[0]!.y) < 3.5;
  let [s, richtung] = [b.s, b.richtung];
  if (!nah) { s += richtung * TEMPO * dt; if (s > b.weg.lang || s < 0) { richtung = richtung > 0 ? -1 : 1; s = Math.max(0, Math.min(b.weg.lang, s)); } }
  return stellen({ ...b, s, richtung, rest, steht: nah }, h);
}
/** Aus dem Spaziergang wird eine Rauferei, und zwar genau da, wo alle gerade stehen. */
export function bandenauftrag(b: Bande, h: { x: number; y: number; z: number }): { a: Auftrag; kampf: Kampf } {
  const o = { x: b.leute[0]!.x, y: b.leute[0]!.y, z: b.leute[0]!.z };
  return {
    a: { id: `y-${b.nr}`, titel: b.sorte.name, start: { ...o }, xp: 45, stufen: [{ art: 'rauferei', ziel: b.sorte.grund, ort: o, truppen: [b.sorte.leute] }] },
    kampf: { ...kampfAnfang(), leute: b.leute.map((g) => ({ ...g, vx: 0, vz: 0, uhr: 0, zustand: 'wartet' as const, blick: Math.atan2(h.z - g.z, h.x - g.x) })), naechste: b.leute.length + 1 },
  };
}
