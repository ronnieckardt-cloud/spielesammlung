import { NACHBARN, bootBei, fest, gefechtBauen, mannschaftMax, mutVon, xy, zahlVon, zugKosten, type Festung, type Gefecht, type Platz, type Strand, type Trupp } from './eroberung';
import { INSELN, KARTE, N, inselAn, nr } from './karte';
import { ableiten, besatzer, deckel, einwohner, geldWeg, kosten, leeresAbgeleitet, leer, mitte, takt, type Abgeleitet, type Besatzung, type Nein, type Tribut, type Welt } from './logik';
import { ERTRAG_MAX } from './nachbarn';
import { WARE, WAREN, bekannteWaren, gibtGeld, type Lager, type Ware } from './waren';

/**
 * Streit unter früheren Verbündeten — rein. Wer ein Bündnis beendet, kann angreifen und angegriffen werden. Gekämpft wird in der echten Stadt des anderen, zwischen seinen
 * Häusern und gegen seine Wachtürme, wie immer nur mit Wasser. Der Sieger raubt die Lager aus oder besetzt die Insel.
 *
 * Zwei Dinge gelten immer: Kein Haus geht je kaputt, und wer besetzt ist, kommt wieder frei. Befreien kostet nichts, und nach jedem Versuch stehen dort weniger Wachen.
 */

// --- Das Schlachtfeld ---
/** Wie viel Platz ringsum ist, höchstens 25 Felder. In einer Gasse käme man nur im Gänsemarsch voran. */
const luftUm = (frei: Uint8Array, i: number) => { const [x, y] = xy(i); let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (frei[nr(x + a, y + b)]) n++; return n; };
function schritteAb(frei: Uint8Array, start: number): Int16Array {
  const w = new Int16Array(N * N).fill(-1);
  const reihe = [start];
  w[start] = 0;
  for (let k = 0; k < reihe.length; k++) { const i = reihe[k]!; const [x, y] = xy(i); for (const [dx, dy] of NACHBARN) { const j = nr(x + dx, y + dy); if (x + dx >= 0 && y + dy >= 0 && x + dx < N && y + dy < N && frei[j] && w[j] === -1) { w[j] = w[i]! + 1; reihe.push(j); } } }
  return w;
}
/** Welche Wachtürme den Weg vom Strand zur Fahne beschießen könnten. */
const TURM_NAH = 5;
export const TUERME_MAX = 6;
/** Eine Stadt, wie sie dasteht, als Schlachtfeld. `null` heißt: Vom Wasser kommt man hier nirgends bis in die Mitte. */
export function stadtFeld(z: Welt, za: Abgeleitet, insel: number, mitTuermen = true): { f: Festung; frei: Uint8Array } | null {
  const frei = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) if (fest(i, insel) && !za.belegt[i]) frei[i] = 1;
  const kern = z.bauten.find((b) => b.insel === insel && b.art === 'markt') ?? z.bauten.find((b) => b.insel === insel && b.art === 'kontor');
  if (!kern) return null;
  const m = mitte(kern);
  // Vom Wasser aus gedacht: Nur wohin man vom Strand kommt, darf die Fahne stehen.
  const straende: number[] = [];
  const boote = new Map<number, Strand['boot']>();
  for (let i = 0; i < N * N; i++) { if (KARTE.feld[i] !== 'strand' || !frei[i] || inselAn(...xy(i)) !== insel) continue; const b = bootBei(i); if (b) { straende.push(i); boote.set(i, b); } }
  const orte: [number, number][] = [];
  for (let i = 0; i < N * N; i++) if (frei[i]) { const [x, y] = xy(i); const d = Math.hypot(x + 0.5 - m.x, y + 0.5 - m.y); if (d < 14) orte.push([i, d - luftUm(frei, i) * 0.5]); }
  orte.sort((p, q) => p[1] - q[1]);
  let [mast, weg]: [number, Int16Array | null] = [-1, null];
  // Ein ummauerter Hof mitten in der Stadt taugt nicht: Es muss mindestens zwei weit entfernte Strände geben.
  const zu = new Set<number>();
  for (const [i] of orte) { if (zu.has(i)) continue; const w = schritteAb(frei, i); if (straende.filter((s) => w[s]! >= 6).length > 12) { [mast, weg] = [i, w]; break; } for (let j = 0; j < N * N; j++) if (w[j]! >= 0) zu.add(j); }
  if (!weg) return null;
  const [mx, my] = xy(mast);
  const muehe = (s: number) => { const b = boote.get(s)!; const [x, y] = xy(s); return weg![s]! + Math.max(0, Math.hypot(b.x - x - 0.5, b.y - y - 0.5) - 3) * 3; };
  const winkel = (s: number) => { const [x, y] = xy(s); return Math.atan2(y - my, x - mx); };
  const gut = straende.filter((s) => weg![s]! >= 7).sort((p, q) => muehe(p) - muehe(q));
  // Zu nah wäre alles vorbei, ehe jemand gemerkt hat, dass Besuch da ist.
  const weiter = gut.filter((s) => weg![s]! >= 11);
  const nah = weiter[0] ?? gut[0] ?? straende.filter((s) => weg![s]! >= 6)[0]!;
  const anders = (grad: number) => gut.find((s) => Math.abs(Math.atan2(Math.sin(winkel(s) - winkel(nah)), Math.cos(winkel(s) - winkel(nah)))) > grad);
  const fern = anders(1.9) ?? anders(1.2) ?? gut[gut.length - 1] ?? nah;
  const pfad = (s: number) => { const r = [s]; while (weg![r[r.length - 1]!]! > 0) { const [x, y] = xy(r[r.length - 1]!); r.push(NACHBARN.map(([dx, dy]) => nr(x + dx, y + dy)).filter((j) => weg![j]! >= 0).sort((p, q) => weg![p]! - weg![q]!)[0]!); } return r; };
  const [pn, pf] = [pfad(nah), pfad(fern)];
  const alle = mitTuermen ? z.bauten.filter((b) => b.art === 'wachturm' && b.insel === insel && !b.kaputt).map((b) => nr(b.x, b.y)) : [];
  const abstand = (t: number, p: number[]) => Math.min(...p.map((i) => { const [[a, b], [x, y]] = [xy(t), xy(i)]; return Math.hypot(a - x, b - y); }));
  const tuerme = alle.map((t) => [t, Math.min(abstand(t, pn), abstand(t, pf))] as const).filter(([, d]) => d < TURM_NAH + 1).sort((p, q) => p[1] - q[1]).slice(0, TUERME_MAX).map(([t]) => t);
  const amWeg = (p: number[]) => { const n = tuerme.filter((t) => abstand(t, p) < TURM_NAH).length; return n === 0 ? 'Kein Wachturm am Weg.' : n === 1 ? 'Ein Wachturm am Weg.' : `${n} Wachtürme am Weg.`; };
  // Wachen: zwei an der Fahne, dann auf den beiden Wegen dorthin, der Rest verteilt sich ringsum. Dicht gedrängt in einer Gasse käme niemand an ihnen vorbei.
  const ring = [...Array(N * N).keys()].filter((i) => weg![i]! >= 1 && weg![i]! <= 6).sort((p, q) => weg![p]! - weg![q]! || luftUm(frei, q) - luftUm(frei, p));
  const vor = (p: number[], k: number) => p[Math.max(0, p.length - 1 - k)]!;
  const grenze = Math.min(weg[nah]!, weg[fern]!) - 3;
  const posten: number[] = [];
  const dazu = (i: number | undefined, luft: number) => { if (i === undefined || i === mast || posten.length >= 12 || weg![i]! > grenze) return; const [x, y] = xy(i); if (posten.every((p) => { const [a, b] = xy(p); return Math.hypot(a - x, b - y) >= luft; })) posten.push(i); };
  dazu(ring[0], 1); dazu(ring[1], 1); dazu(ring[2], 1);
  for (const k of [3, 6]) for (const p of [pn, pf]) dazu(vor(p, k), 1.9);
  for (const luft of [2.9, 1.9]) for (const i of ring) dazu(i, luft);
  if (!posten.length) posten.push(ring[0] ?? mast);
  const f: Festung = {
    insel, zelte: [], mast: { x: mx + 0.5, y: my + 0.5 }, wand: [], tor: mast, luecke: mast, tuerme, posten, felder: new Set(),
    straende: [{ land: nah, boot: boote.get(nah)!, name: 'Kurzer Weg', sagt: amWeg(pn) }, { land: fern, boot: boote.get(fern)!, name: 'Von der anderen Seite', sagt: amWeg(pf) }],
  };
  return { f, frei };
}

// --- Angreifen ---
export const leuteAuf = (z: Welt, insel: number) => Math.round(z.bauten.reduce((s, b) => s + (b.insel === insel ? b.leute : 0), 0));
/** So viele Leute verteidigen eine Insel. Verbündete des Verteidigers stehen mit da. */
export const verteidiger = (z: Welt, insel: number) => Math.max(4, Math.min(16, 3 + Math.floor(leuteAuf(z, insel) / 16) + (insel === 0 ? z.freunde.length * 2 : 0)));
export const ANGRIFF_AB = 30;
/** Eine Stadt, die gerade erst entsteht, lässt man in Ruhe. */
export const STADT_AB = 14;
export function ueberfallHindernis(w: Welt): Nein {
  if (besatzer(w, 0)) return { grund: 'Erst müsst ihr eure eigene Stadt befreien' };
  if (einwohner(w) < ANGRIFF_AB) return { grund: `Dafür braucht die Stadt ${ANGRIFF_AB} Leute, jetzt sind es ${einwohner(w)}` };
  if (w.not) return { grund: 'Erst muss daheim alles in Ordnung sein' };
  return null;
}
export const inselnVon = (z: Welt) => z.lager.flatMap((l, i) => (l ? [i] : []));
export function truppHindernis(w: Welt, t: Trupp, umsonst = false): Nein {
  if (zahlVon(t) < 3) return { grund: 'Nimm mindestens drei Leute mit' };
  if (zahlVon(t) > mannschaftMax(w)) return { grund: `Mehr als ${mannschaftMax(w)} kommen gerade nicht mit` };
  if (umsonst) return null;
  const q = zugKosten(w, t);
  return kosten(w, 0, q.gold, q.braucht);
}
export function ueberfallBeginnen(w: Welt, z: Welt, za: Abgeleitet, name: string, insel: number, strand: number, t: Trupp): Gefecht | { grund: string } {
  const n = ueberfallHindernis(w) ?? truppHindernis(w, t);
  if (n) return n;
  const q = stadtFeld(z, za, insel);
  if (!q) return { grund: 'Hier kommt man vom Wasser nirgends an Land' };
  const bezahlt = zugKosten(w, t);
  geldWeg(w, bezahlt.gold);
  for (const [k, m] of Object.entries(bezahlt.braucht) as [Ware, number][]) w.lager[0]![k] -= m;
  w.unterwegs = bezahlt;
  const platz: Platz = { ...q, wachen: verteidiger(z, insel), mut: 5 + mutVon(z), gegen: { art: 'stadt', name, wir: w.epoche, sie: z.epoche } };
  return gefechtBauen({ insel, strand, trupp: t, mut: mutVon(w), helfer: w.freunde.length, bezahlt, platz });
}

// --- Befreien ---
/** Wie viele fremde Wachen noch da sind. Nie mehr, als die eigene Mannschaft schaffen kann, und nach jedem Versuch zwei weniger. */
export const besatzung = (w: Welt, q: Besatzung) => Math.max(2, Math.min(q.wache, Math.round(mannschaftMax(w) * 0.8)) - q.versuche * 2);
/** Kostet nichts: Wer nichts mehr hat, soll trotzdem kämpfen können. Die eigenen Türme spritzen nicht auf die eigenen Leute. */
export function befreiungBeginnen(w: Welt, a: Abgeleitet, insel: number, strand: number, t: Trupp): Gefecht | { grund: string } {
  const q = besatzer(w, insel);
  if (!q) return { grund: 'Hier ist niemand mehr' };
  const n = truppHindernis(w, t, true);
  if (n) return n;
  const feld = stadtFeld(w, a, insel, false);
  if (!feld) return { grund: 'Hier kommt man vom Wasser nirgends an Land' };
  return gefechtBauen({ insel, strand, trupp: t, mut: mutVon(w), helfer: w.freunde.length, platz: { ...feld, wachen: besatzung(w, q), mut: 5, gegen: { art: 'frei', name: q.von, wir: w.epoche, sie: w.epoche } } });
}
export function befreiungFertig(w: Welt, insel: number, gewonnen: boolean) { const q = besatzer(w, insel); if (!q) return; if (gewonnen) q.frei = true; else q.versuche++; }

// --- Was es zu holen gibt ---
/** Alles, was im Lager liegt und was die eigenen Leute schon kennen. Die Kasse steht immer in der Heimatstadt. */
export function zuHolen(w: Welt, z: Welt, insel: number): { gold: number; waren: Lager } {
  const kennt = new Set(bekannteWaren(w.epoche));
  return { gold: insel === 0 && gibtGeld(w.epoche) && gibtGeld(z.epoche) ? Math.floor(z.gold) : 0, waren: Object.fromEntries(WAREN.flatMap((k) => { const m = Math.floor(z.lager[insel]?.[k] ?? 0); return m > 0 && kennt.has(k) ? [[k, m]] : []; })) };
}
/** Beute passt immer ins Lager, auch über den Rand: Sie steht dann eben draußen. */
export function beuteLagern(w: Welt, b: { gold: number; waren: Lager }) { geldWeg(w, -b.gold); for (const [k, m] of Object.entries(b.waren) as [Ware, number][]) w.lager[0]![k] = Math.min(5000, w.lager[0]![k] + m); }
export function ausgeraubt(w: Welt, insel: number, b: { gold: number; waren: Lager }) {
  w.gold = Math.max(0, w.gold - b.gold);
  const l = w.lager[insel];
  if (l) for (const [k, m] of Object.entries(b.waren) as [Ware, number][]) l[k] = Math.max(0, l[k] - m);
}
/**
 * Was die Insel je Minute abwirft: Steuern und alles, was übrig bleibt, wenn die Leute dort versorgt sind. Gemessen an einer Abschrift, die zwei Minuten läuft, denn
 * Wege, Strom und fehlende Rohstoffe rechnet nur die Stadt selbst richtig aus.
 */
export function ertragVon(w: Welt, z: Welt, insel: number): { gold: number; waren: Lager } {
  const p: Welt = structuredClone(z);
  Object.assign(p, { besetzt: [], tribut: [], schiffe: [], regeln: {}, tausch: [], not: null, raub: null, notZeit: 1e9, gold: 1e6, bitte: null, hilfeZeit: 1e9, takt: 0 });
  p.bauten = p.bauten.filter((b) => b.insel === insel || b.art === 'kontor');
  const pa = ableiten(p, leeresAbgeleitet());
  const halb = deckel(p, insel) / 2;
  p.lager[insel] = Object.fromEntries(Object.keys(leer()).map((k) => [k, halb])) as Record<Ware, number>;
  for (let i = 0; i < 160; i++) takt(p, pa, 0.25);
  const vorher = { ...p.lager[insel]! };
  let steuer = 0;
  for (let i = 0; i < 480; i++) { takt(p, pa, 0.25); steuer += Math.max(0, p.einnahmen - p.ausgaben); for (const k of WAREN) if (p.lager[insel]![k] > halb * 1.7) { vorher[k] -= p.lager[insel]![k] - halb; p.lager[insel]![k] = halb; } }
  const kennt = new Set(bekannteWaren(w.epoche));
  const waren = WAREN.map((k) => [k, Math.min(ERTRAG_MAX.ware, Math.round(((p.lager[insel]![k] - vorher[k]) / 2) * 10) / 10)] as const).filter(([k, m]) => m >= 0.5 && kennt.has(k)).sort((x, y) => y[1] * WARE[y[0]].preis - x[1] * WARE[x[0]].preis).slice(0, 12);
  return { gold: gibtGeld(w.epoche) && gibtGeld(z.epoche) ? Math.min(ERTRAG_MAX.gold, Math.round(steuer / 480)) : 0, waren: Object.fromEntries(waren) };
}

// --- Was der Server erzählt ---
export type Neuigkeit = { art: 'geraubt' | 'besetzt' | 'abgewehrt' | 'beute' | 'befreit' | 'abgezogen' | 'ende' | 'friede'; name: string; insel: number; gold: number; waren: Lager; am: string };
export type FehdeLage = { besetzt: { insel: number; name: string; wache: number }[]; haelt: Tribut[]; neues: Neuigkeit[] };
const ARTEN: readonly Neuigkeit['art'][] = ['geraubt', 'besetzt', 'abgewehrt', 'beute', 'befreit', 'abgezogen', 'ende', 'friede'];
const zahl = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
const ladung = (v: unknown, max: number): Lager => Object.fromEntries(WAREN.flatMap((k) => { const m = zahl((v as Lager | null)?.[k], max); return m > 0 ? [[k, m]] : []; }));
const inselOk = (v: unknown): v is number => Number.isInteger(v) && !!INSELN[v as number];
/** Wie bei der Post: Eine kaputte Zeile fällt heraus, die anderen bleiben. `stadt` sagt, welche Stadt gemeint ist: Eine neue Stadt erbt keine Besatzer. */
export function fehdeLesen(roh: unknown, stadt: number): FehdeLage {
  const q = (roh ?? {}) as Record<string, unknown>;
  const liste = (v: unknown) => (Array.isArray(v) ? (v.filter((z) => z && typeof z === 'object') as Record<string, unknown>[]) : []);
  const name = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length <= 24 ? v : null);
  return {
    besetzt: liste(q['besetzt']).flatMap((z) => { const n = name(z['name']); return n && inselOk(z['insel']) && Number(z['stadt']) === stadt ? [{ insel: z['insel'], name: n, wache: Math.max(2, Math.floor(zahl(z['wache'], 20))) }] : []; }),
    haelt: liste(q['haelt']).flatMap((z) => { const n = name(z['name']); return n && inselOk(z['insel']) ? [{ name: n, insel: z['insel'], gold: zahl(z['gold'], ERTRAG_MAX.gold), waren: ladung(z['waren'], ERTRAG_MAX.ware) }] : []; }),
    neues: liste(q['neues']).flatMap((z) => { const [n, art] = [name(z['name']), ARTEN.find((k) => k === z['art'])]; return n && art && inselOk(z['insel']) ? [{ art, name: n, insel: z['insel'], gold: Math.floor(zahl(z['gold'], 1e7)), waren: ladung(z['waren'], 5000), am: String(z['am'] ?? '') }] : []; }),
  };
}
/** Trägt in die eigene Stadt ein, was der Server weiß. Zurück kommen die Inseln, deren Befreiung er noch nicht kennt. */
export function fehdeEintragen(w: Welt, l: FehdeLage): number[] {
  for (const q of l.neues) { if (q.art === 'geraubt') ausgeraubt(w, q.insel, q); if (q.art === 'beute') beuteLagern(w, q); }
  const offen: number[] = [];
  // Wo Fremde stehen, brennt und stürmt es nicht auch noch.
  if (l.besetzt.some((q) => q.insel === 0)) { w.not = null; w.raub = null; }
  w.besetzt = l.besetzt.filter((q) => w.lager[q.insel]).map((q) => {
    const alt = w.besetzt.find((r) => r.insel === q.insel && r.von === q.name);
    // Gerade erst neu besetzt? Dann gilt eine alte Befreiung nicht mehr.
    const frisch = l.neues.some((n) => n.art === 'besetzt' && n.insel === q.insel);
    if (alt?.frei && !frisch) offen.push(q.insel);
    return { insel: q.insel, von: q.name, wache: q.wache, versuche: frisch ? 0 : alt?.versuche ?? 0, frei: !frisch && !!alt?.frei };
  });
  w.tribut = l.haelt;
  return offen;
}
export const ladungText = (b: { gold: number; waren: Lager }, geld: string, hoechstens = 4) => { const l = (Object.entries(b.waren) as [Ware, number][]).sort((x, y) => y[1] * WARE[y[0]].preis - x[1] * WARE[x[0]].preis); return [b.gold ? `${Math.round(b.gold)} ${geld}` : '', ...l.slice(0, hoechstens).map(([k, m]) => `${Math.round(m * 10) / 10} ${WARE[k].name}`.replace('.', ',')), l.length > hoechstens ? 'noch mehr' : ''].filter(Boolean).join(', '); };
export function neuigkeitText(q: Neuigkeit, geld: string): { titel: string; text: string; schlimm: boolean } {
  const wo = q.insel === 0 ? 'eure Stadt' : `eure ${INSELN[q.insel]!.name}`;
  const dort = q.insel === 0 ? `die Stadt von ${q.name}` : `die ${INSELN[q.insel]!.name} von ${q.name}`;
  const was = ladungText(q, geld, 6);
  switch (q.art) {
    case 'geraubt': return { titel: `${q.name} hat ${wo} ausgeraubt`, text: was ? `Weg sind: ${was}. Die Häuser stehen alle noch.` : 'Zum Glück war das Lager leer.', schlimm: true };
    case 'besetzt': return { titel: `${q.name} hat ${wo} besetzt`, text: 'Alles steht noch, aber Geld und Waren bekommt jetzt der andere. Holt sie euch zurück!', schlimm: true };
    case 'abgewehrt': return { titel: `${q.name} hat ${wo} angegriffen`, text: 'Eure Leute und Wachtürme haben alle nass gemacht. Nichts ist weg!', schlimm: false };
    case 'beute': return { titel: 'Die Beute ist da', text: was ? `Aus ${q.insel === 0 ? 'der Stadt' : `der ${INSELN[q.insel]!.kurz}insel`} von ${q.name}: ${was}` : `Bei ${q.name} war nichts zu holen.`, schlimm: false };
    case 'befreit': return { titel: `${q.name} hat sich befreit`, text: `Eure Leute mussten ${dort} verlassen.`, schlimm: true };
    case 'abgezogen': return { titel: `${q.name} ist abgezogen`, text: `${wo[0]!.toUpperCase()}${wo.slice(1)} gehört wieder euch.`, schlimm: false };
    case 'ende': return { titel: `${q.name} hat das Bündnis beendet`, text: 'Ab jetzt könnt ihr einander angreifen. Wachtürme am Wasser helfen. Oder ihr bietet Frieden an.', schlimm: true };
    case 'friede': return { titel: `Frieden mit ${q.name}!`, text: 'Ihr seid wieder Verbündete. Besetzte Inseln sind zurückgegeben.', schlimm: false };
  }
}
