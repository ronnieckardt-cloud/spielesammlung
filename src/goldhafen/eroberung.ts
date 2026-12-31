import { INSELN, KARTE, N, drin, inselAn, nr } from './karte';
import { ableiten, darfStehen, einlagern, einwohner, geldWeg, hafenSuchen, kosten, platzGeht, seeweg, leer, setzen, streckeLang, besatzer, type Abgeleitet, type Nein, type Welt } from './logik';
import { WARE, gibtGeld, type Epoche, type Lager, type Ware } from './waren';

/**
 * Käpt’n Krähes Inseln erobern — rein, ohne Bild und ohne Uhr.
 *
 * Es spritzt nur Wasser: Wer durchnässt ist, läuft zum Boot und trocknet sich ab. Gewonnen hat, wer die Fahne zum Schiff bringt. Verloren gehen nie Leute oder Häuser,
 * nur der Proviant. Alles rechnet in Feldern; `Gefecht` wird verändert, nicht kopiert, genau wie `Welt`.
 */
export type Sorte = 'spritzer' | 'schild' | 'laeufer';
export const SORTEN: readonly Sorte[] = ['spritzer', 'schild', 'laeufer'];
export type Trupp = Record<Sorte, number>;
type Werte = { name: string; einer: string; sagt: string; tempo: number; mut: number; /** Mit der Fahne in der Hand. */ traegt: number; kostet: Lager };
export const KANN: Record<Sorte, Werte> = {
  spritzer: { name: 'Spritzer', einer: 'Spritzer', sagt: 'Spritzen von selbst, sobald sie stehen.', tempo: 0.85, mut: 5, traegt: 0.65, kostet: { fisch: 1, holz: 1 } },
  schild: { name: 'Schildträger', einer: 'Schildträger', sagt: 'Halten viel aus. Die Wachen zielen zuerst auf sie.', tempo: 0.75, mut: 18, traegt: 0.65, kostet: { fisch: 1, holz: 2 } },
  laeufer: { name: 'Läufer', einer: 'Läufer', sagt: 'Sehr schnell. Holen die Fahne und drehen Wassertürme zu.', tempo: 1.45, mut: 4, traegt: 0.8, kostet: { fisch: 2 } },
};
const SPRITZT = { reich: 2.9, pause: 1.5 };
const WACHE = { tempo: 0.8, reich: 2.75, pause: 1.6, sieht: 4.6, leine: 5.5 };
const KAPITAEN = { tempo: 0.65, reich: 3.2, pause: 1.1, wurf: 10 };
export const TURM = { reich: 4.2, pause: 1.1, zudrehen: 3.6 };
/** Ansage, Kreis und Wucht einer Wasserbombe. */
export const BOMBE = { fliegt: 0.9, kommt: 2, r: 1.7, nass: 3 };
/** So lange dauert es, die Fahne vom Mast zu holen, und so weit weg muss jede trockene Wache sein. */
export const MAST = { holt: 4.5, ruhe: 2.1 };
/** So viele Sekunden braucht man zum Trocknen: die eigenen Leute und Krähes Wachen. */
export const TROCKNET = { wir: 24, sie: 34 };
export const ZEITLIMIT = 240;
/** So schnell läuft die Uhr des Gefechts im Spiel. Mit vollem Tempo war alles vorbei, ehe man einmal nachgedacht hatte. */
export const GEMACH = 0.72;
export const FAHRZEIT = 7;

// --- Das Lager ---
export type Festung = { /** Felder mit Zelten. */ zelte: number[];
  insel: number; mast: { x: number; y: number }; /** Felder der Palisade. `quer`: Sie läuft von links nach rechts. */ wand: { feld: number; quer: boolean; ecke: boolean }[]; tor: number; luecke: number;
  tuerme: number[]; posten: number[]; /** Zwei Strände: vorn kurz und gut bewacht, hinten weit und ruhig. */ straende: Strand[]; /** Alles, was zum Lager gehört: Dort wachsen keine Bäume. */ felder: Set<number>;
};
export type Strand = { land: number; boot: { x: number; y: number }; name: string; sagt: string };
const HALB = 3;
export const NACHBARN = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export const xy = (i: number): [number, number] => [i % N, Math.floor(i / N)];
export const fest = (i: number, insel: number) => KARTE.insel[i] === insel && KARTE.feld[i] !== 'wasser' && KARTE.feld[i] !== 'berg';

export function bootBei(land: number): { x: number; y: number } | null {
  const [x, y] = xy(land);
  let [best, weit] = [null as { x: number; y: number } | null, 7];
  for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const [u, v] = [x + a, y + b]; const d = Math.hypot(a, b); if (drin(u, v) && d < weit && KARTE.tiefe[nr(u, v)]! < -1.5) { best = { x: u + 0.5, y: v + 0.5 }; weit = d; } }
  return best;
}
const gebaut = new Map<number, Festung>();
/** Das Lager auf einer von Krähes Inseln. Immer dasselbe, es folgt allein aus der Karte. */
export function festung(insel: number): Festung {
  const da = gebaut.get(insel);
  if (da) return da;
  const q = INSELN[insel]!;
  const stark = q.kraehe!;
  // Der Mast steht dort, wo ringsum am meisten flaches Land liegt.
  let [best, mast] = [-1, 0];
  for (let y = 5; y < N - 5; y++) for (let x = 5; x < N - 5; x++) {
    if (inselAn(x, y) !== insel) continue;
    let gut = -Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) * 0.6;
    for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (fest(nr(x + a, y + b), insel)) gut += Math.max(Math.abs(a), Math.abs(b)) <= HALB ? 2 : 1;
    if (gut > best) { best = gut; mast = nr(x, y); }
  }
  const [mx, my] = xy(mast);
  // Vier Seiten: Das Tor schaut dorthin, wo das Land bis zum Strand am schmalsten ist, die Lücke zur Seite daneben oder gegenüber.
  const seite = NACHBARN.map(([dx, dy]) => { let l = HALB + 1; while (l < 20 && fest(nr(mx + dx * l, my + dy * l), insel)) l++; return { dx, dy, l, frei: fest(nr(mx + dx * (HALB + 1), my + dy * (HALB + 1)), insel) && fest(nr(mx + dx * HALB, my + dy * HALB), insel) }; }).filter((s) => s.frei).sort((a, b) => a.l - b.l);
  const strandAuf = (s: { dx: number; dy: number }) => {
    let [wo, gut]: [{ land: number; boot: { x: number; y: number }; muehe: number } | null, number] = [null, -1e9];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = nr(x, y);
      if (KARTE.feld[i] !== 'strand' || inselAn(x, y) !== insel) continue;
      const [a, b] = [x - mx, y - my];
      const [lang, schief] = [a * s.dx + b * s.dy, Math.abs(a * s.dy - b * s.dx)];
      if (lang <= HALB || lang - schief * 1.4 <= gut - 6) continue;
      const boot = bootBei(i);
      const d = boot ? Math.hypot(boot.x - x - 0.5, boot.y - y - 0.5) : 99;
      const q = lang - schief * 1.4 - d * 1.2;
      if (boot && q > gut) { wo = { land: i, boot, muehe: lang + schief + Math.max(0, d - 3) * 3 }; gut = q; }
    }
    return wo;
  };
  const wahl = seite.map((s) => ({ ...s, wo: strandAuf(s) })).filter((s) => s.wo).sort((a, b) => a.wo!.muehe - b.wo!.muehe);
  const vorn = wahl[0]!;
  // Hinten braucht es Platz zum Aufstellen: Zwischen Berg und Palisade käme man nur im Gänsemarsch voran.
  const luft = (s: { dx: number; dy: number }) => { let n = 0; for (let l = HALB + 1; l < HALB + 4; l++) for (let q = -2; q <= 2; q++) if (fest(nr(mx + s.dx * l - s.dy * q, my + s.dy * l + s.dx * q), insel)) n++; return n >= 11 ? 1 : 0; };
  const hinten = wahl.slice(1).sort((a, b) => luft(b) - luft(a) || a.dx * vorn.dx + a.dy * vorn.dy - (b.dx * vorn.dx + b.dy * vorn.dy) || a.wo!.muehe - b.wo!.muehe)[0]!;
  const auf = (s: { dx: number; dy: number }, raus: number, seit = 0) => nr(mx + s.dx * raus - s.dy * seit, my + s.dy * raus + s.dx * seit);
  const [tor, luecke] = [auf(vorn, HALB), auf(hinten, HALB, stark % 2 ? 1 : -1)];
  const wand: Festung['wand'] = [];
  const felder = new Set<number>();
  for (let b = -HALB; b <= HALB; b++) for (let a = -HALB; a <= HALB; a++) {
    const i = nr(mx + a, my + b);
    felder.add(i);
    const [rx, ry] = [Math.abs(a) === HALB, Math.abs(b) === HALB];
    if ((rx || ry) && i !== tor && i !== luecke && fest(i, insel)) wand.push({ feld: i, quer: ry && !rx, ecke: rx && ry });
  }
  const straende: Strand[] = [
    { land: vorn.wo!.land, boot: vorn.wo!.boot, name: 'Vor dem Tor', sagt: 'Kurzer Weg, aber hier stehen die meisten Wachen und Türme.' },
    { land: hinten.wo!.land, boot: hinten.wo!.boot, name: 'Hinter dem Lager', sagt: 'Weiter Weg. Dafür rechnet hier kaum jemand mit euch.' },
  ];
  // Türme stehen in der Palisade, damit man von außen herankommt.
  const tuerme = [auf(vorn, HALB, 1), auf(vorn, HALB, -1), auf(vorn, 1, 2), auf(hinten, HALB, stark % 2 ? 2 : -2)].slice(0, stark);
  for (const t of tuerme) { felder.add(t); const k = wand.findIndex((r) => r.feld === t); if (k >= 0) wand.splice(k, 1); }
  // Wer wo Wache steht: am Tor, an der Fahne, an der Lücke und auf Streife.
  const plaetze = [auf(vorn, HALB + 1), auf(vorn, HALB + 1, 2), auf(vorn, 1, 1), auf(hinten, HALB + 1, stark % 2 ? 1 : -1), auf(vorn, 1, -1), auf(vorn, HALB + 1, -2), auf(hinten, 1), auf(vorn, 2), auf(vorn, HALB + 2), auf(hinten, HALB + 1), auf(vorn, 2, -1), auf(vorn, 2, 1), auf(vorn, HALB + 2, 1), auf(hinten, 2, 1), auf(vorn, HALB + 2, -1)];
  const zu = new Set([...wand.map((r) => r.feld), ...tuerme]);
  const posten = plaetze.filter((i, k) => fest(i, insel) && !zu.has(i) && plaetze.indexOf(i) === k);
  // In den Ecken stehen Zelte. Durch die läuft niemand hindurch.
  const zelte = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => nr(mx + a! * (HALB - 1), my + b! * (HALB - 1))).filter((i) => fest(i, insel) && !zu.has(i) && !posten.includes(i)).slice(0, 3);
  const f: Festung = { insel, zelte, mast: { x: mx + 0.5, y: my + 0.5 }, wand, tor, luecke, tuerme, posten, straende, felder };
  gebaut.set(insel, f);
  return f;
}

// --- Vorbereiten ---
export const erobert = (w: Welt, insel: number) => !!INSELN[insel]?.kraehe && !!w.lager[insel];
const LEUTE_AB = [0, 36, 90, 150, 220];
/** Krähes Inseln der Reihe nach, die leichteste zuerst. */
export const REIHE = INSELN.flatMap((q, i) => (q.kraehe ? [i] : [])).sort((a, b) => INSELN[a]!.kraehe! - INSELN[b]!.kraehe!);
export const naechsteInsel = (w: Welt) => REIHE.find((i) => !erobert(w, i));
/** Warum man hier noch nicht hin kann, `null` heißt: Leinen los. */
export function inselHindernis(w: Welt, insel: number): Nein {
  const k = INSELN[insel]?.kraehe;
  if (!k || erobert(w, insel)) return { grund: 'Diese Insel gehört schon euch' };
  const vor = REIHE.find((i) => INSELN[i]!.kraehe! < k && !erobert(w, i));
  if (vor !== undefined) return { grund: `Zuerst die ${INSELN[vor]!.name}` };
  if (einwohner(w) < LEUTE_AB[k]!) return { grund: `Dafür braucht die Stadt ${LEUTE_AB[k]} Leute, jetzt sind es ${einwohner(w)}` };
  if (w.not) return { grund: 'Erst muss daheim alles in Ordnung sein' };
  if (besatzer(w, 0)) return { grund: 'Erst müsst ihr eure eigene Stadt befreien' };
  return null;
}
/** Wie viele mitkommen dürfen. Eine größere Stadt hat mehr Freiwillige. */
export const mannschaftMax = (w: Welt) => Math.max(6, Math.min(20, 4 + Math.floor(einwohner(w) / 18)));
export const zahlVon = (t: Trupp) => t.spritzer + t.schild + t.laeufer;
export const JE_SCHIFF = 8;
export function zugKosten(w: Welt, t: Trupp): { gold: number; braucht: Lager } {
  const braucht: Lager = {};
  for (const s of SORTEN) for (const [k, m] of Object.entries(KANN[s].kostet) as [Ware, number][]) if (t[s]) braucht[k] = (braucht[k] ?? 0) + m * t[s];
  return { gold: gibtGeld(w.epoche) ? zahlVon(t) * (12 + 6 * (w.epoche + 1)) : 0, braucht };
}
export function zugHindernis(w: Welt, insel: number, t: Trupp): Nein {
  const n = inselHindernis(w, insel);
  if (n) return n;
  if (zahlVon(t) < 3) return { grund: 'Nimm mindestens drei Leute mit' };
  if (zahlVon(t) > mannschaftMax(w)) return { grund: `Mehr als ${mannschaftMax(w)} kommen gerade nicht mit` };
  const q = zugKosten(w, t);
  return kosten(w, 0, q.gold, q.braucht);
}
/** Eine gute Mischung zum Anfangen. */
export const vorschlag = (max: number): Trupp => { const schild = Math.max(1, Math.round(max * 0.28)); const laeufer = Math.max(1, Math.round(max * 0.16)); return { spritzer: max - schild - laeufer, schild, laeufer }; };
/** Gut gelaunte Leute sind mutiger, Verbündete kommen mit. */
export const mutVon = (w: Welt) => (w.moral >= 82 ? 2 : w.moral >= 66 ? 1 : 0);
export const HELFER_JE_FREUND = 2;

// --- Das Gefecht ---
type Figur = { x: number; y: number; dreh: number; mut: number; max: number; /** So lange schüttelt er sich noch. */ nass: number; lade: number; geht: boolean; /** Zurückgelegter Weg, für die Schritte. */ weg: number; /** Durchnässt. Nach einer Weile ist er wieder trocken und kommt zurück. */ raus: boolean; trocknet: number };
export type Kaempfer = Figur & { sorte: Sorte; ziel: { x: number; y: number }; laeuft: boolean; fahne: boolean; hilft: boolean; warNass: boolean };
export type Wache = Figur & { art: 'wache' | 'kapitaen'; heim: { x: number; y: number }; wach: boolean; wurf: number };
export type Turm = { feld: number; x: number; y: number; lade: number; /** 0 bis 1, bei 1 ist er zugedreht. */ zu: number };
export type Wasser = { ax: number; ay: number; hoch: number; bx: number; by: number; alter: number; freund: boolean };
export type Bombe = { x: number; y: number; rest: number; dauer: number; freund: boolean };
export type Gefecht = {
  insel: number; strand: number; f: Festung; phase: 'fahrt' | 'kampf' | 'gewonnen' | 'verloren'; zeit: number; /** Seeweg von daheim, für die Fahrt. */ route: number[];
  leute: Kaempfer[]; wachen: Wache[]; tuerme: Turm[]; fahne: { x: number; y: number; /** Nummer des Trägers. */ bei: number | null; amMast: boolean; /** 0 bis 1: wie weit sie schon eingeholt ist. */ unten: number };
  wasser: Wasser[]; bomben: Bombe[]; vorrat: number; frei: Uint8Array; wege: Map<number, Int16Array>; bezahlt: { gold: number; braucht: Lager }; /** Kein Lager von Krähe, sondern eine Stadt: überfallen oder zurückgeholt (`fehde.ts`). */ gegen: Gegen | null; warum?: 'nass' | 'zeit' | 'heim';
};
/** `wir` und `sie` sind Zeitalter: Jeder kämpft mit dem, was er hat. */
export type Gegen = { art: 'stadt' | 'frei'; name: string; wir: Epoche; sie: Epoche };
/** Ein Schlachtfeld, das nicht aus der Karte allein folgt. */
export type Platz = { f: Festung; frei: Uint8Array; wachen: number; mut: number; gegen: Gegen };
export type Ruf = 'nass' | 'raus' | 'vertrieben' | 'turmzu' | 'fahne' | 'faellt' | 'zurueck' | 'platsch' | 'gewonnen' | 'verloren' | 'land' | 'trocken' | 'wieder';

const figur = (x: number, y: number, mut: number): Figur => ({ x, y, dreh: 0, mut, max: mut, nass: 0, lade: 0, geht: false, weg: 0, raus: false, trocknet: 0 });
/** So viele Wachen stehen auf einer Insel. */
export const wachenZahl = (stark: number, schwere: number) => Math.round([0, 5, 8, 11, 14][stark]! * (schwere === 0 ? 0.7 : schwere === 2 ? 1.12 : 1));

export function gefechtBauen(o: { insel: number; strand: number; trupp: Trupp; mut?: number; helfer?: number; schwere?: number; hafen?: number | null; bezahlt?: Gefecht['bezahlt']; platz?: Platz }): Gefecht {
  const f = o.platz?.f ?? festung(o.insel);
  const s = f.straende[o.strand]!;
  const stark = o.platz ? 1 : INSELN[o.insel]!.kraehe!;
  const schwere = o.schwere ?? 1;
  const frei = o.platz ? new Uint8Array(o.platz.frei) : new Uint8Array(N * N);
  if (!o.platz) for (let i = 0; i < N * N; i++) if (fest(i, o.insel)) frei[i] = 1;
  for (const w of f.wand) frei[w.feld] = 0;
  for (const t of [...f.tuerme, ...f.zelte]) frei[t] = 0;
  const g: Gefecht = {
    insel: o.insel, strand: o.strand, f, phase: 'fahrt', zeit: 0, route: o.hafen != null ? seeweg(o.hafen, nr(Math.floor(s.boot.x), Math.floor(s.boot.y))) : [],
    leute: [], wachen: [], tuerme: f.tuerme.map((i) => ({ feld: i, x: (i % N) + 0.5, y: Math.floor(i / N) + 0.5, lade: 0.4, zu: 0 })),
    fahne: { ...f.mast, bei: null, amMast: true, unten: 0 }, wasser: [], bomben: [], vorrat: 2, frei, wege: new Map(), bezahlt: o.bezahlt ?? { gold: 0, braucht: {} }, gegen: o.platz?.gegen ?? null,
  };
  const [lx, ly] = xy(s.land);
  const reihe: [Sorte, boolean][] = [...(['schild', 'spritzer', 'laeufer'] as const).flatMap((k) => Array.from({ length: o.trupp[k] }, (): [Sorte, boolean] => [k, false])), ...Array.from({ length: (o.helfer ?? 0) * HELFER_JE_FREUND }, (): [Sorte, boolean] => ['spritzer', true])];
  for (const [k, hilft] of reihe) { const p = { ...figur(lx + 0.5, ly + 0.5, KANN[k].mut + (k === 'laeufer' ? Math.min(1, o.mut ?? 0) : (o.mut ?? 0))), sorte: k, ziel: { x: lx + 0.5, y: ly + 0.5 }, laeuft: false, fahne: false, hilft, warNass: false }; g.leute.push(p); }
  aufstellen(g, g.leute, lx + 0.5, ly + 0.5);
  for (const p of g.leute) { p.x = p.ziel.x; p.y = p.ziel.y; p.laeuft = false; }
  const n = Math.min(o.platz?.wachen ?? wachenZahl(stark, schwere), f.posten.length * 2);
  for (let i = 0; i < n; i++) {
    const [x, y] = xy(f.posten[i % f.posten.length]!);
    const chef = stark === 4 && i === 2;
    const heim = { x: x + (i >= f.posten.length ? 0.75 : 0.35), y: y + (i >= f.posten.length ? 0.7 : 0.35) };
    g.wachen.push({ ...figur(heim.x, heim.y, chef ? 24 : o.platz ? o.platz.mut : [0, 5, 5, 7, 6][stark]! + (schwere === 2 ? 1 : 0)), art: chef ? 'kapitaen' : 'wache', heim, wach: false, wurf: 5 });
  }
  return g;
}

/** Schritte bis zu einem Feld, von überall auf der Insel. Gemerkt, denn oft wollen viele dorthin. */
function wegfeld(g: Gefecht, ziel: number): Int16Array {
  let w = g.wege.get(ziel);
  if (w) return w;
  if (g.wege.size > 40) g.wege.delete(g.wege.keys().next().value!);
  w = new Int16Array(N * N).fill(-1);
  const reihe = [ziel];
  w[ziel] = 0;
  for (let k = 0; k < reihe.length; k++) { const i = reihe[k]!; const [x, y] = xy(i); for (const [dx, dy] of NACHBARN) { const j = nr(x + dx, y + dy); if (drin(x + dx, y + dy) && g.frei[j] && w[j] === -1) { w[j] = w[i]! + 1; reihe.push(j); } } }
  g.wege.set(ziel, w);
  return w;
}
const feldBei = (p: { x: number; y: number }) => nr(Math.floor(p.x), Math.floor(p.y));
/** Das nächste Feld, auf dem man stehen kann. */
export function begehbar(g: Gefecht, x: number, y: number): number | null {
  let [best, weit] = [null as number | null, 5];
  for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const [u, v] = [Math.floor(x) + a, Math.floor(y) + b]; if (!drin(u, v) || !g.frei[nr(u, v)]) continue; const d = Math.hypot(u + 0.5 - x, v + 0.5 - y); if (d < weit) { weit = d; best = nr(u, v); } }
  return best;
}
/** Einen Schritt auf dem kürzesten Weg. Wahr, wenn er angekommen ist. */
function gehen(g: Gefecht, p: Figur, zx: number, zy: number, tempo: number, dt: number): boolean {
  const ziel = nr(Math.floor(zx), Math.floor(zy));
  const hier = feldBei(p);
  let [tx, ty] = [zx, zy];
  if (hier !== ziel) {
    const w = wegfeld(g, ziel);
    const [x, y] = xy(hier);
    let best = w[hier] === -1 ? 9999 : w[hier]!;
    let wohin = -1;
    for (const [dx, dy] of NACHBARN) { const j = nr(x + dx, y + dy); if (drin(x + dx, y + dy) && w[j]! >= 0 && w[j]! < best) { best = w[j]!; wohin = j; } }
    // Über Eck nur, wenn beide Seiten frei sind: Durch die Ecke der Palisade passt niemand.
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const j = nr(x + dx, y + dy); if (drin(x + dx, y + dy) && w[j]! >= 0 && w[j]! < best && g.frei[nr(x + dx, y)] && g.frei[nr(x, y + dy)]) { best = w[j]!; wohin = j; } }
    if (wohin < 0) { p.geht = false; return true; }
    if (wohin !== ziel) { const [u, v] = xy(wohin); tx = u + 0.5; ty = v + 0.5; }
  }
  const [dx, dy] = [tx - p.x, ty - p.y];
  const l = Math.hypot(dx, dy);
  const s = tempo * dt;
  if (l > 1e-4) { p.dreh = Math.atan2(dx, dy); const k = Math.min(1, s / l); p.x += dx * k; p.y += dy * k; p.weg += Math.min(s, l); }
  p.geht = l > 0.03;
  return hier === ziel && l <= s + 0.02;
}
/** Verteilt eine Gruppe rings um eine Stelle: Schilde nach vorn, zum Mast hin. */
function aufstellen(g: Gefecht, gruppe: Kaempfer[], x: number, y: number): boolean {
  const mitte = begehbar(g, x, y);
  if (mitte === null || !gruppe.length) return false;
  const w = wegfeld(g, mitte);
  const [mx, my] = [g.f.mast.x, g.f.mast.y];
  const plaetze: { x: number; y: number; d: number }[] = [];
  const [cx, cy] = xy(mitte);
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = nr(cx + a, cy + b); if (!drin(cx + a, cy + b) || !g.frei[i] || w[i]! < 0 || w[i]! > 4) continue; for (const [u, v] of [[0.28, 0.28], [0.72, 0.72], [0.28, 0.72], [0.72, 0.28]] as const) plaetze.push({ x: cx + a + u, y: cy + b + v, d: Math.hypot(cx + a + u - x, cy + b + v - y) + w[i]! * 0.05 }); }
  plaetze.sort((a, b) => a.d - b.d);
  const nah = plaetze.slice(0, gruppe.length).sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my));
  const rang: Record<Sorte, number> = { schild: 0, spritzer: 1, laeufer: 2 };
  [...gruppe].sort((a, b) => rang[a.sorte] - rang[b.sorte]).forEach((p, i) => { const z = nah[Math.min(i, nah.length - 1)]!; p.ziel = { x: z.x, y: z.y }; p.laeuft = true; });
  return true;
}
/** Alle oder nur eine Sorte irgendwohin schicken. Wer die Fahne trägt, läuft weiter zum Schiff. */
export function schicken(g: Gefecht, wer: Sorte | 'alle', x: number, y: number): boolean {
  if (g.phase !== 'kampf') return false;
  return aufstellen(g, g.leute.filter((p) => !p.raus && !p.fahne && (wer === 'alle' || p.sorte === wer)), x, y);
}
/** Eine Wasserbombe vom Schiff. */
export function werfen(g: Gefecht, x: number, y: number): boolean {
  if (g.phase !== 'kampf' || g.vorrat < 1) return false;
  g.vorrat--;
  g.bomben.push({ x, y, rest: BOMBE.fliegt, dauer: BOMBE.fliegt, freund: true });
  return true;
}
export const aufgeben = (g: Gefecht) => { if (g.phase === 'kampf') { g.phase = 'verloren'; g.warum = 'heim'; } };

/** Freie Sicht? Über die Palisade spritzen nur die Türme hinweg. */
function sicht(g: Gefecht, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
  for (let i = 1; i < n; i++) if (!g.frei[nr(Math.floor(a.x + ((b.x - a.x) * i) / n), Math.floor(a.y + ((b.y - a.y) * i) / n))]) return false;
  return true;
}
const weit = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const strahl = (g: Gefecht, a: { x: number; y: number }, hoch: number, b: Figur, freund: boolean) => { g.wasser.push({ ax: a.x, ay: a.y, hoch, bx: b.x, by: b.y, alter: 0, freund }); };
/** Wen eine Wache nass macht: den Nächsten, aber ein Schild davor zieht den Strahl auf sich. */
function opfer(g: Gefecht, von: { x: number; y: number }, reich: number, drueber: boolean): Kaempfer | null {
  let [best, nah]: [Kaempfer | null, number] = [null, 1e9];
  for (const p of g.leute) {
    if (p.raus) continue;
    const d = weit(p, von);
    if (d > reich || (!drueber && !sicht(g, von, p))) continue;
    const r = d * (p.sorte === 'schild' ? 0.4 : 1);
    if (r < nah) { best = p; nah = r; }
  }
  return best;
}

/** Steht keine trockene Wache mehr am Mast? Vorher kommt niemand an die Fahne. */
export const mastFrei = (g: Gefecht) => !g.wachen.some((q) => !q.raus && weit(q, g.f.mast) < MAST.ruhe);
export function gefechtTakt(g: Gefecht, dt: number): Ruf[] {
  const r: Ruf[] = [];
  g.zeit += dt;
  if (g.phase === 'fahrt') { if (g.zeit >= FAHRZEIT) { g.phase = 'kampf'; g.zeit = 0; r.push('land'); } return r; }
  for (const s of g.wasser) s.alter += dt;
  g.wasser = g.wasser.filter((s) => s.alter < 0.4);
  if (g.phase !== 'kampf') { for (const p of [...g.leute, ...g.wachen]) p.geht = false; return r; }

  const nassMachen = (p: Kaempfer, m: number) => {
    if (p.raus) return;
    p.mut -= m; p.nass = 0.4; r.push('nass');
    if (p.mut > 0) return;
    p.raus = true; p.warNass = true; p.trocknet = TROCKNET.wir; p.laeuft = false; r.push('raus');
    if (p.fahne) { p.fahne = false; g.fahne = { x: p.x, y: p.y, bei: null, amMast: false, unten: 1 }; r.push('faellt'); }
  };
  const vertreiben = (q: Wache, m: number) => { if (q.raus) return; q.mut -= m; q.nass = 0.4; q.wach = true; if (q.mut <= 0) { q.raus = true; q.trocknet = TROCKNET.sie; r.push('vertrieben'); } };

  // --- Bomben ---
  for (const b of g.bomben) {
    b.rest -= dt;
    if (b.rest > 0) continue;
    r.push('platsch');
    if (b.freund) { for (const q of g.wachen) if (weit(q, b) < BOMBE.r) vertreiben(q, BOMBE.nass); } else for (const p of g.leute) if (weit(p, b) < BOMBE.r) nassMachen(p, BOMBE.nass);
  }
  g.bomben = g.bomben.filter((b) => b.rest > 0);

  // --- Die eigenen Leute ---
  const [lx, ly] = xy(g.f.straende[g.strand]!.land);
  const land = { x: lx + 0.5, y: ly + 0.5 };
  const ruhig = mastFrei(g);
  g.leute.forEach((p, i) => {
    p.nass = Math.max(0, p.nass - dt);
    p.lade = Math.max(0, p.lade - dt);
    if (p.raus) {
      const da = gehen(g, p, land.x, land.y, 1.5, dt);
      if (da && (p.trocknet -= dt) <= 0) { p.raus = false; p.mut = Math.ceil(p.max * 0.6); p.ziel = { ...land }; r.push('trocken'); }
      return;
    }
    const k = KANN[p.sorte];
    if (p.fahne) {
      gehen(g, p, land.x, land.y, k.tempo * k.traegt, dt);
      g.fahne.x = p.x; g.fahne.y = p.y;
      if (weit(p, land) < 1.1) { g.phase = 'gewonnen'; r.push('gewonnen'); }
      return;
    }
    if (g.fahne.bei === null && weit(p, g.fahne) < 1.1) {
      if (g.fahne.amMast && ruhig) g.fahne.unten += (dt / MAST.holt) * (p.sorte === 'laeufer' ? 1.6 : 0.6);
      if (!g.fahne.amMast || g.fahne.unten >= 1) { p.fahne = true; g.fahne = { x: p.x, y: p.y, bei: i, amMast: false, unten: 1 }; r.push('fahne'); return; }
    }
    if (p.laeuft) { if (gehen(g, p, p.ziel.x, p.ziel.y, k.tempo, dt)) { p.laeuft = false; p.geht = false; } }
    else p.geht = false;
    // Wer an einem Turm steht, dreht ihn zu.
    for (const t of g.tuerme) if (t.zu < 1 && weit(p, t) < 1.45) { t.zu += (dt / TURM.zudrehen) * (p.sorte === 'laeufer' ? 1.8 : 0.7); if (t.zu >= 1) { t.zu = 1; r.push('turmzu'); } break; }
    if (p.sorte !== 'spritzer' || p.laeuft) return;
    let [wen, nah]: [Wache | null, number] = [null, 4.6];
    for (const q of g.wachen) { if (q.raus) continue; const d = weit(p, q); if (d < nah && sicht(g, p, q)) { wen = q; nah = d; } }
    if (!wen) return;
    p.dreh = Math.atan2(wen.x - p.x, wen.y - p.y);
    if (nah <= SPRITZT.reich) { if (p.lade <= 0) { p.lade = SPRITZT.pause; strahl(g, p, 1.2, wen, true); vertreiben(wen, 1); } }
    // Ein kleines Stück gehen sie von selbst vor, aber nie weit weg von ihrem Platz.
    else if (weit(p, p.ziel) < 1.6) gehen(g, p, wen.x, wen.y, k.tempo * 0.8, dt);
  });
  if (g.phase !== 'kampf') return r;

  // --- Krähes Bande ---
  const traeger = g.fahne.bei !== null ? g.leute[g.fahne.bei]! : null;
  for (const q of g.wachen) {
    q.nass = Math.max(0, q.nass - dt);
    q.lade = Math.max(0, q.lade - dt);
    if (q.raus) {
      // Nasse Wachen verschwinden im Zelt am Mast und kommen von dort zurück. Krähe selbst hat nach einem Bad genug.
      q.geht = false;
      if (q.art === 'wache' && (q.trocknet -= dt) <= 0) { q.raus = false; q.mut = Math.ceil(q.max * 0.6); q.x = q.heim.x; q.y = q.heim.y; q.wach = true; q.lade = 1; r.push('wieder'); }
      continue;
    }
    const v = q.art === 'kapitaen' ? { ...WACHE, ...KAPITAEN } : WACHE;
    if (!q.wach) { if (g.leute.some((p) => !p.raus && weit(p, q) < v.sieht && (weit(p, q) < 2.5 || sicht(g, p, q)))) { q.wach = true; for (const o of g.wachen) if (weit(o, q) < 3) o.wach = true; } else { q.geht = false; continue; } }
    // Liegt die Fahne herum, trägt der Nächste sie zurück.
    if (!g.fahne.amMast && !traeger) { if (weit(q, g.fahne) < 0.7) { g.fahne = { ...g.f.mast, bei: null, amMast: true, unten: 0 }; r.push('zurueck'); } }
    const wen = opfer(g, q, v.reich, false);
    if (q.art === 'kapitaen' && (q.wurf -= dt) <= 0) {
      const z = opfer(g, q, 5.5, true);
      if (z) { q.wurf = KAPITAEN.wurf; g.bomben.push({ x: z.x, y: z.y, rest: BOMBE.kommt, dauer: BOMBE.kommt, freund: false }); }
    }
    if (wen) { q.geht = false; q.dreh = Math.atan2(wen.x - q.x, wen.y - q.y); if (q.lade <= 0) { q.lade = v.pause; strahl(g, q, 1.2, wen, false); nassMachen(wen, 1); } continue; }
    let ziel: { x: number; y: number } = q.heim;
    if (traeger) ziel = traeger;
    else if (!g.fahne.amMast) ziel = g.fahne;
    else { let nah = v.sieht + 1; for (const p of g.leute) if (!p.raus && weit(p, q.heim) < v.leine && weit(p, q) < nah) { nah = weit(p, q); ziel = p; } }
    if (weit(q, ziel) > 0.3) gehen(g, q, ziel.x, ziel.y, v.tempo, dt); else q.geht = false;
  }
  for (const t of g.tuerme) {
    if (t.zu >= 1) continue;
    if ((t.lade -= dt) > 0) continue;
    const wen = opfer(g, t, TURM.reich, true);
    if (!wen) { t.lade = 0.15; continue; }
    t.lade = TURM.pause; strahl(g, t, 5.4, wen, false); nassMachen(wen, 1);
  }
  // Niemand steht im anderen.
  const alle: Figur[] = [...g.leute.filter((p) => !p.raus), ...g.wachen.filter((q) => !q.raus)];
  for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) {
    const [p, q] = [alle[i]!, alle[j]!];
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const d = Math.hypot(dx, dy);
    if (d > 0.4 || d < 1e-5) continue;
    const s = Math.min((0.4 - d) * 0.5, dt * 1.5) / d;
    if (g.frei[nr(Math.floor(p.x - dx * s), Math.floor(p.y - dy * s))]) { p.x -= dx * s; p.y -= dy * s; }
    if (g.frei[nr(Math.floor(q.x + dx * s), Math.floor(q.y + dy * s))]) { q.x += dx * s; q.y += dy * s; }
  }
  if (g.leute.every((p) => p.raus)) { g.phase = 'verloren'; g.warum = 'nass'; r.push('verloren'); } else if (g.zeit > ZEITLIMIT) { g.phase = 'verloren'; g.warum = 'zeit'; r.push('verloren'); }
  return r;
}
/** Wo die Schiffe gerade sind, 0 daheim bis 1 am Strand. */
export const fahrtAnteil = (g: Gefecht) => (g.phase === 'fahrt' ? Math.min(1, g.zeit / FAHRZEIT) : 1);
export const trocken = (g: Gefecht) => g.leute.filter((p) => !p.warNass && !p.hilft).length;
/** Wo das vorderste Schiff gerade ist. Gezeigt werden nur die letzten Felder der Reise. */
export function schiffBei(g: Gefecht): { x: number; y: number } {
  const boot = g.f.straende[g.strand]!.boot;
  const k = fahrtAnteil(g);
  if (k >= 1 || g.route.length < 2) return boot;
  let rest = Math.min(34, routeLang(g)) * (1 - k * k * (3 - 2 * k));
  for (let i = g.route.length - 1; i > 0; i--) { const [ax, ay] = xy(g.route[i]!); const [bx, by] = xy(g.route[i - 1]!); const l = Math.hypot(bx - ax, by - ay); if (rest <= l) return { x: ax + 0.5 + ((bx - ax) * rest) / l, y: ay + 0.5 + ((by - ay) * rest) / l }; rest -= l; }
  return boot;
}
export const routeLang = (g: Gefecht) => streckeLang(g.route);

// --- Aus der Stadt hinaus und wieder zurück ---
export function zugBeginnen(w: Welt, a: Abgeleitet, insel: number, strand: number, t: Trupp): Gefecht | { grund: string } {
  const n = zugHindernis(w, insel, t);
  if (n) return n;
  const bezahlt = zugKosten(w, t);
  geldWeg(w, bezahlt.gold);
  for (const [k, m] of Object.entries(bezahlt.braucht) as [Ware, number][]) w.lager[0]![k] -= m;
  // Geht unterwegs das Spiel zu, liegt beim nächsten Mal alles wieder im Lager.
  w.unterwegs = bezahlt;
  return gefechtBauen({ insel, strand, trupp: t, mut: mutVon(w), helfer: w.freunde.length, schwere: w.schwere, hafen: a.hafen[0], bezahlt });
}
export type Beute = { gold: number; waren: Lager };
export function beuteVon(w: Welt, insel: number): Beute {
  const k = INSELN[insel]!.kraehe!;
  const e = w.epoche + 2;
  if (!gibtGeld(w.epoche)) return { gold: 0, waren: { bernstein: 4 + 4 * k, holz: 15, stein: 10 } };
  return { gold: 250 * k + 120 * e * k, waren: { werkzeug: 6 + 2 * k, stein: 8 + 4 * k } };
}
/** Wo Krähes altes Kontor steht: am Ufer, so nah am Lager wie möglich. */
export function kontorPlatz(insel: number): { x: number; y: number } | null {
  const m = festung(insel).mast;
  let [best, nah] = [null as { x: number; y: number } | null, 1e9];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inselAn(x + 1, y + 1) === insel && platzGeht('kontor', x, y) && hafenSuchen(x, y) !== null) { const d = Math.hypot(x + 1.5 - m.x, y + 1.5 - m.y); if (d < nah) { nah = d; best = { x, y }; } }
  return best;
}
/** Die Insel gehört jetzt euch, samt Kontor und allem, was Krähe dort versteckt hatte. */
export function zugGewonnen(w: Welt, a: Abgeleitet, g: Gefecht): Beute {
  const b = beuteVon(w, g.insel);
  w.unterwegs = null;
  const p = kontorPlatz(g.insel);
  if (p && !w.lager[g.insel] && !darfStehen(w, a, 'kontor', p.x, p.y)) {
    setzen(w, 'kontor', p.x, p.y);
    w.lager[g.insel] = leer();
    ableiten(w, a);
  }
  ausruestungHeim(w, g);
  geldWeg(w, -b.gold);
  for (const [k, m] of Object.entries(b.waren) as [Ware, number][]) b.waren[k] = Math.floor(einlagern(w, 0, k, m));
  w.freude = Math.min(34, w.freude + 14); w.freudeVon = `${INSELN[g.insel]!.name} erobert`;
  return b;
}
/** Wer trocken geblieben ist, bringt seine Ausrüstung wieder mit. */
export function ausruestungHeim(w: Welt, g: Gefecht) {
  const anteil = trocken(g) / Math.max(1, g.leute.filter((q) => !q.hilft).length);
  for (const [k, m] of Object.entries(g.bezahlt.braucht) as [Ware, number][]) if (k !== 'fisch') einlagern(w, 0, k, Math.floor(m * anteil));
}
export function zugVerloren(w: Welt, g: Gefecht) {
  w.unterwegs = null;
  // Wer rechtzeitig umkehrt, bringt die Hälfte der Ausrüstung heim.
  if (g.warum === 'heim') for (const [k, m] of Object.entries(g.bezahlt.braucht) as [Ware, number][]) if (k !== 'fisch') einlagern(w, 0, k, Math.floor((m * trocken(g)) / Math.max(1, g.leute.length)));
}
export const INSELKRAFT: Record<number, string> = { 1: 'Fischer fangen ein Drittel mehr', 2: 'Der Händler kommt viel öfter vorbei', 3: 'Gruben und Minen arbeiten ein Viertel schneller', 4: 'Räuber kommen nur noch halb so viele, und alle sind stolz' };
export const beuteText = (b: Beute, geld: string) => [b.gold ? `${b.gold} ${geld}` : '', ...(Object.entries(b.waren) as [Ware, number][]).filter(([, m]) => m > 0).map(([k, m]) => `${m} ${WARE[k].name}`)].filter(Boolean).join(', ');
