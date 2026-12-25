import { rng } from '../core/rng';
/**
 * Die Theaterkasse — rein. Karten von den Stapeln aufs Tablett, dann das Rückgeld. Bedient wird immer, wer vorn steht.
 */
export type Karte = 'parkett' | 'rang' | 'kind';
export type Stueck = 'faust' | 'zauber';
export const KARTEN: readonly { id: Karte; name: string; preis: number; farbe: string }[] = [{ id: 'parkett', name: 'Parkett', preis: 8, farbe: '#d8414a' }, { id: 'rang', name: 'Rang', preis: 6, farbe: '#3a7fd0' }, { id: 'kind', name: 'Kind', preis: 3, farbe: '#4aa85a' }];
export const STUECKE: Readonly<Record<Stueck, { name: string; kurz: string }>> = { faust: { name: 'Faust', kurz: 'Faust' }, zauber: { name: 'Der Zauberlehrling', kurz: 'Zauber' } };
export const GELD = [1, 2, 5, 10] as const;
/** Wie viel die Kasse vorrechnet: alles, nur die Summe, oder gar nichts. */
export type Hilfe = 'alles' | 'summe' | 'nichts';
export type Kassenschicht = { id: string; name: string; schwer: 1 | 2 | 3; dauer: number; geduld: number; stuecke: readonly Stueck[]; hoechstens: number; hilfe: Hilfe; marken: readonly [number, number, number]; saat: number };
export const KASSENSCHICHTEN: readonly Kassenschicht[] = [
  { id: 'j-kasse1', name: 'Nachmittagsvorstellung', schwer: 1, dauer: 80, geduld: 34, stuecke: ['zauber'], hoechstens: 2, hilfe: 'alles', marken: [380, 700, 1050], saat: 11 },
  { id: 'j-kasse2', name: 'Zwei Stücke, eine Schlange', schwer: 2, dauer: 90, geduld: 32, stuecke: ['zauber', 'faust'], hoechstens: 3, hilfe: 'summe', marken: [410, 650, 950], saat: 27 },
  { id: 'j-kasse3', name: 'Premiere', schwer: 3, dauer: 100, geduld: 28, stuecke: ['zauber', 'faust'], hoechstens: 4, hilfe: 'nichts', marken: [220, 380, 700], saat: 42 },
];
export type Gast = { nr: number; typ: string; stueck: Stueck; will: Readonly<Record<Karte, number>>; gibt: number; summe: number; wartet: number; geduld: number; geht: number | null; froh: boolean; kommt: number; patzer: number };
export type Kassenstand = { uhr: number; /** Wer vorn steht, dann die Nächsten. */ schlange: Gast[]; tablett: { stueck: Stueck; karte: Karte }[]; /** Stehen die Karten, geht es ums Geld. */ phase: 'karten' | 'geld'; geld: number[]; punkte: number; serie: number; bedient: number; verloren: number; nr: number; vorbei: boolean };
export type Kassenereignis = { was: 'karte' | 'passt' | 'muenze' | 'fertig' | 'zuviel' | 'falsch' | 'weg' | 'neu' | 'schluss'; punkte?: number; text?: string };
export type Kassenaktion = { art: 'karte'; stueck: Stueck; karte: Karte } | { art: 'zurueck'; platz: number } | { art: 'geld'; wert: number } | { art: 'leeren' };
const LEUTE = ['frau', 'mann', 'student', 'maedchen', 'tourist', 'kleid', 'opa', 'oma'] as const;
export const SCHLANGE = 3;
export function gastVon(s: Kassenschicht, nr: number): Gast {
  const z = rng(`${s.id}-${s.saat}-${nr}`); const will = { parkett: 0, rang: 0, kind: 0 }; const n = nr === 0 ? 1 : 1 + Math.floor(z.zahl() * s.hoechstens);
  for (let i = 0; i < n; i++) will[i === 0 ? z.waehlen(['parkett', 'rang'] as const) : z.waehlen(['parkett', 'rang', 'kind', 'kind'] as const)] += 1;
  const summe = KARTEN.reduce((a, k) => a + k.preis * will[k.id], 0);
  // Bezahlt wird mit einem Schein, der reicht und nicht genau passt: Sonst gäbe es nichts zu rechnen.
  const gibt = z.waehlen([10, 20, 30, 50].filter((q) => q > summe).slice(0, s.schwer === 3 ? 3 : 1));
  return { nr, typ: LEUTE[(nr * 3 + s.saat) % LEUTE.length]!, stueck: z.waehlen(s.stuecke), will, gibt, summe, wartet: 0, geduld: s.geduld * (0.92 + z.zahl() * 0.2), geht: null, froh: false, kommt: 0.8, patzer: 0 };
}
/** Was er sagt. Null Karten einer Sorte kommen nicht vor. */
export function wunschText(g: Gast, mitStueck: boolean): string {
  const l = KARTEN.filter((k) => g.will[k.id]).map((k) => `${g.will[k.id]}× ${k.name}`);
  return `${mitStueck ? `${STUECKE[g.stueck].kurz}: ` : ''}${l.join(', ')}`;
}
export const kassenAnfang = (s: Kassenschicht): Kassenstand => ({ uhr: 0, schlange: [gastVon(s, 0), gastVon(s, 1), gastVon(s, 2)], tablett: [], phase: 'karten', geld: [], punkte: 0, serie: 0, bedient: 0, verloren: 0, nr: 3, vorbei: false });
export const rueckgeld = (g: Gast) => g.gibt - g.summe;
export const gelegt = (n: Kassenstand) => n.geld.reduce((a, b) => a + b, 0);
const liegt = (n: Kassenstand, stueck: Stueck, karte: Karte) => n.tablett.filter((q) => q.stueck === stueck && q.karte === karte).length;

export function kassenTakt(alt: Kassenstand, s: Kassenschicht, dt: number): { s: Kassenstand; was: Kassenereignis[] } {
  if (alt.vorbei) return { s: alt, was: [] };
  const n: Kassenstand = { ...alt, uhr: alt.uhr + dt, schlange: [...alt.schlange] }; const was: Kassenereignis[] = [];
  const vorn = n.schlange[0];
  n.schlange = n.schlange.map((g, i) => (i ? { ...g, kommt: Math.max(0, g.kommt - dt) } : g.geht !== null ? { ...g, geht: g.geht + dt } : g.kommt > 0 ? { ...g, kommt: Math.max(0, g.kommt - dt) } : { ...g, wartet: g.wartet + dt }));
  const jetzt = n.schlange[0];
  if (jetzt && vorn && jetzt.geht === null && jetzt.wartet >= jetzt.geduld) { n.schlange[0] = { ...jetzt, geht: 0 }; n.serie = 0; n.verloren += 1; n.tablett = []; n.geld = []; n.phase = 'karten'; was.push({ was: 'weg' }); }
  if (jetzt?.geht !== null && jetzt && jetzt.geht > 0.7) {
    n.schlange.shift(); const offen = n.uhr < s.dauer;
    if (offen) { n.schlange.push(gastVon(s, n.nr)); n.nr += 1; was.push({ was: 'neu' }); } else n.schlange = [];
  }
  // Nach Kassenschluss wird noch zu Ende bedient, wer vorn steht.
  if (n.uhr >= s.dauer && (n.schlange.length === 0 || (n.schlange[0]!.kommt > 0 && n.schlange[0]!.wartet === 0))) { n.vorbei = true; was.push({ was: 'schluss' }); }
  return { s: n, was };
}
export function kassenTun(alt: Kassenstand, a: Kassenaktion): { s: Kassenstand; was: Kassenereignis[] } {
  const g = alt.schlange[0]; const nichts = { s: alt, was: [] };
  if (alt.vorbei || !g || g.geht !== null) return nichts;
  const n: Kassenstand = { ...alt, schlange: [...alt.schlange], tablett: [...alt.tablett], geld: [...alt.geld] };
  const patzer = () => { n.serie = 0; n.punkte = Math.max(0, n.punkte - 4); n.schlange[0] = { ...g, patzer: g.patzer + 1, wartet: Math.min(g.geduld - 1.5, g.wartet + g.geduld * 0.08) }; };
  if (a.art === 'karte') {
    if (n.phase !== 'karten') return nichts;
    if (a.stueck !== g.stueck) { patzer(); return { s: n, was: [{ was: 'falsch', text: `Nein, ${STUECKE[g.stueck].kurz}!` }] }; }
    if (liegt(n, a.stueck, a.karte) >= g.will[a.karte]) { patzer(); return { s: n, was: [{ was: 'falsch', text: g.will[a.karte] ? 'So viele nicht!' : `${KARTEN.find((k) => k.id === a.karte)!.name} nicht!` }] }; }
    n.tablett.push({ stueck: a.stueck, karte: a.karte });
    if (KARTEN.every((k) => liegt(n, g.stueck, k.id) === g.will[k.id])) { n.phase = 'geld'; return { s: n, was: [{ was: 'passt' }] }; }
    return { s: n, was: [{ was: 'karte' }] };
  }
  if (a.art === 'zurueck') { if (n.phase !== 'karten') return nichts; n.tablett.splice(a.platz, 1); return { s: n, was: [{ was: 'karte' }] }; }
  if (n.phase !== 'geld') return nichts;
  if (a.art === 'leeren') { n.geld = []; return { s: n, was: [{ was: 'muenze' }] }; }
  n.geld.push(a.wert);
  const [da, soll] = [gelegt(n), rueckgeld(g)];
  if (da > soll) { n.geld = []; patzer(); return { s: n, was: [{ was: 'zuviel', text: 'Zu viel! Noch einmal' }] }; }
  if (da < soll) return { s: n, was: [{ was: 'muenze' }] };
  const punkte = Math.round((14 + 6 * n.tablett.length + 14 * (1 - g.wartet / g.geduld) + (g.patzer ? 0 : 6)) * (1 + Math.min(5, n.serie) * 0.1));
  n.punkte += punkte; n.serie = g.patzer ? 0 : n.serie + 1; n.bedient += 1; n.tablett = []; n.geld = []; n.phase = 'karten';
  n.schlange[0] = { ...g, geht: 0, froh: true };
  return { s: n, was: [{ was: 'fertig', punkte }] };
}
/** Testspieler: braucht zum Lesen und Rechnen so lange wie ein Mensch und vertut sich ab und zu. */
export function kassenBot(s: Kassenschicht, tempo: number, fehler: number): Kassenstand {
  let n = kassenAnfang(s); const z = rng(`bot-${s.id}`); let warte = 1.5 * tempo; let [nr, phase] = [0, 'karten'];
  for (let i = 0; i < 20000 && !n.vorbei; i++) {
    n = kassenTakt(n, s, 1 / 30).s; const g = n.schlange[0]; if (!g || g.geht !== null || g.kommt > 0) continue;
    if (g.nr !== nr || n.phase !== phase) { nr = g.nr; phase = n.phase; warte = (n.phase === 'geld' ? (s.hilfe === 'alles' ? 1 : s.hilfe === 'summe' ? 2.4 : 4.2) : 1.4) * tempo; }
    warte -= 1 / 30; if (warte > 0) continue; warte = 0.5 * tempo;
    if (n.phase === 'karten') { const k = z.zahl() < fehler ? z.waehlen(KARTEN).id : KARTEN.find((q) => liegt(n, g.stueck, q.id) < g.will[q.id])!.id; n = kassenTun(n, { art: 'karte', stueck: g.stueck, karte: k }).s; }
    else { const rest = rueckgeld(g) - gelegt(n); n = kassenTun(n, { art: 'geld', wert: z.zahl() < fehler ? z.waehlen(GELD) : [...GELD].reverse().find((w) => w <= rest)! }).s; }
  }
  return n;
}
