import { BOMBE, FAHRZEIT, gefechtBauen, gefechtTakt, schicken, trocken, werfen, type Gefecht, type Kaempfer, type Trupp, type Wache } from './eroberung';

/**
 * Testspieler für die Eroberung — rein. `klug` denkt wie ein Kind nach zwei Versuchen: Schilde vor, Spritzer dahinter, Türme zudrehen, dann holt ein Läufer die Fahne.
 * Er entscheidet nur alle paar Zehntelsekunden etwas, so schnell wie ein Daumen.
 */
export type Plan = 'klug' | 'stur' | 'wartet';
const weit = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const mitteVon = (l: { x: number; y: number }[]) => ({ x: l.reduce((s, p) => s + p.x, 0) / l.length, y: l.reduce((s, p) => s + p.y, 0) / l.length });

export function feldherrDenkt(g: Gefecht, plan: Plan, merk: { nr: number }) {
  merk.nr++;
  if (plan === 'wartet') return;
  if (plan === 'stur') { schicken(g, 'alle', g.fahne.x, g.fahne.y); return; }
  const da = (s: Kaempfer['sorte']) => g.leute.filter((p) => !p.raus && !p.fahne && p.sorte === s);
  const [spritzer, schilde, laeufer] = [da('spritzer'), da('schild'), da('laeufer')];
  const vorn = spritzer.length ? spritzer : schilde.length ? schilde : laeufer;
  if (!vorn.length) return;
  const wir = mitteVon(vorn);
  const wach = g.wachen.filter((q) => !q.raus);
  // Vor einer angesagten Bombe läuft man weg.
  const droht = g.bomben.find((b) => !b.freund && weit(b, wir) < BOMBE.r + 0.6);
  if (droht) { const d = weit(droht, wir) || 1; const [ux, uy] = d < 0.3 ? [1, 0] : [(wir.x - droht.x) / d, (wir.y - droht.y) / d]; schicken(g, 'alle', droht.x + ux * 3, droht.y + uy * 3); return; }
  const nah = wach.map((q) => ({ q, d: weit(q, wir) })).sort((a, b) => a.d - b.d);
  // Stehen drei dicht beisammen, fliegt eine Wasserbombe.
  if (g.vorrat) { let [best, n]: [Wache | null, number] = [null, 1]; for (const { q, d } of nah) if (d < 6) { const k = wach.filter((o) => weit(o, q) < BOMBE.r * 0.8).length; if (k > n) { n = k; best = q; } } if (best && !g.bomben.some((b) => b.freund)) werfen(g, best.x, best.y); }
  const turm = g.tuerme.filter((t) => t.zu < 1).map((t) => ({ t, d: weit(t, wir) })).sort((a, b) => a.d - b.d)[0];
  const ziel = nah[0];
  if (ziel && ziel.d < 7 && spritzer.length) {
    // Bis auf Reichweite heran, Schilde ein Stück davor.
    const [dx, dy] = [(ziel.q.x - wir.x) / (ziel.d || 1), (ziel.q.y - wir.y) / (ziel.d || 1)];
    if (ziel.d > 2.6) schicken(g, 'spritzer', ziel.q.x - dx * 2.1, ziel.q.y - dy * 2.1);
    if (merk.nr % 2) schicken(g, 'schild', ziel.q.x - dx * 1.1, ziel.q.y - dy * 1.1);
    if (turm && laeufer.length && weit(turm.t, ziel.q) > 2.8) schicken(g, 'laeufer', turm.t.x, turm.t.y);
    return;
  }
  if (turm && turm.d < 7) { schicken(g, laeufer.length ? 'laeufer' : 'alle', turm.t.x, turm.t.y); schicken(g, 'schild', turm.t.x, turm.t.y); return; }
  if (wach.length > 3 && spritzer.length > 1 && ziel) { schicken(g, 'schild', ziel.q.x, ziel.q.y); schicken(g, 'spritzer', ziel.q.x, ziel.q.y); return; }
  schicken(g, laeufer.length ? 'laeufer' : 'alle', g.fahne.x, g.fahne.y);
  if (ziel && spritzer.length) { schicken(g, 'spritzer', ziel.q.x, ziel.q.y); schicken(g, 'schild', ziel.q.x, ziel.q.y); }
}
/** Spielt ein ganzes Gefecht. `bedenkt` ist die Zeit zwischen zwei Entscheidungen. */
export function ausfechten(o: { insel: number; strand: number; trupp: Trupp; mut?: number; schwere?: number; helfer?: number }, plan: Plan = 'klug', bedenkt = 0.8): { g: Gefecht; sekunden: number; trocken: number } {
  const g = gefechtBauen(o);
  const merk = { nr: 0 };
  let denk = 0.6;
  for (let i = 0; i < FAHRZEIT * 20 + 2; i++) gefechtTakt(g, 0.05);
  while (g.phase === 'kampf') { gefechtTakt(g, 0.05); denk -= 0.05; if (denk <= 0) { denk = bedenkt; feldherrDenkt(g, plan, merk); } }
  return { g, sekunden: g.zeit, trocken: trocken(g) };
}
