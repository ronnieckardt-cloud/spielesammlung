import { rng, saatAus } from '../../core/rng';
import type { Zufall } from '../../core/rng';
import { bit, loesen, netzBauen, zahlen } from './loeser';
import type { Netz, Technik } from './loeser';

/** Die Sonderregel eines Levels. `puzzle`: krumme Gebiete. `rund`: runde Felder nehmen nur gerade Zahlen. */
export type Art = 'normal' | 'rund' | 'puzzle' | 'diagonal';
export type Plan = { n: 4 | 6 | 8; art: Art; technik: Technik; /** So viele Zahlen stehen mindestens schon da. */ vorgaben: number };
export type Raetsel = Plan & {
  level: number;
  gebiete: readonly number[];
  rund: readonly boolean[];
  vorgabe: readonly number[];
  loesung: readonly number[];
  netz: Netz;
};

const ANFANG: readonly Plan[] = [
  { n: 4, art: 'normal', technik: 1, vorgaben: 8 },
  { n: 4, art: 'normal', technik: 2, vorgaben: 5 },
  { n: 6, art: 'normal', technik: 1, vorgaben: 20 },
  { n: 6, art: 'normal', technik: 2, vorgaben: 16 },
  { n: 6, art: 'rund', technik: 2, vorgaben: 14 },
  { n: 6, art: 'normal', technik: 2, vorgaben: 12 },
  { n: 6, art: 'puzzle', technik: 2, vorgaben: 14 },
  { n: 6, art: 'rund', technik: 3, vorgaben: 10 },
  { n: 6, art: 'diagonal', technik: 2, vorgaben: 13 },
  { n: 8, art: 'normal', technik: 2, vorgaben: 32 },
];
const RUNDE: readonly [6 | 8, Art][] = [[6, 'puzzle'], [6, 'rund'], [8, 'normal'], [6, 'diagonal'], [8, 'rund'], [6, 'normal'], [8, 'puzzle'], [6, 'puzzle'], [8, 'diagonal']];

export function planFuerLevel(level: number): Plan {
  const l = Math.max(1, Math.floor(level));
  if (l <= ANFANG.length) return ANFANG[l - 1]!;
  const k = l - ANFANG.length - 1;
  const [n, art] = RUNDE[k % RUNDE.length]!;
  // Jeder Durchgang nimmt ein paar Vorgaben mehr weg, bis fast nur noch das Nötigste dasteht.
  const durchgang = Math.min(4, Math.floor(k / RUNDE.length));
  return { n, art, technik: 3, vorgaben: n === 6 ? 10 - Math.min(3, durchgang) : 24 - 2 * durchgang };
}

/** Rechteckige Kästen: 2 × 2, 3 × 2 oder 4 × 2. */
export function kaesten(n: number): number[] {
  const b = n / 2;
  return Array.from({ length: n * n }, (_, i) => Math.floor(Math.floor(i / n) / 2) * 2 + Math.floor((i % n) / b));
}

const nachbarn = (i: number, n: number) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((j) => j >= 0 && j < n * n);

export function haengtZusammen(gebiete: readonly number[], g: number, n: number): boolean {
  const start = gebiete.indexOf(g);
  const da = new Set([start]);
  const offen = [start];
  while (offen.length) for (const j of nachbarn(offen.pop()!, n)) if (gebiete[j] === g && !da.has(j)) (da.add(j), offen.push(j));
  return da.size === n;
}

/** Krumme Gebiete: Von den Kästen aus tauschen Nachbargebiete Randfelder, solange beide zusammenhängen. */
function puzzleGebiete(n: number, z: Zufall): number[] {
  const g = kaesten(n);
  for (let k = 0; k < n * 40; k++) {
    const i = z.ganzzahl(n * n);
    const a = g[i]!;
    const b = g[z.waehlen(nachbarn(i, n))]!;
    if (a === b) continue;
    const zurueck = z.waehlen(g.flatMap((h, j) => (h === b && nachbarn(j, n).some((q) => g[q] === a) ? [j] : [])));
    g[i] = b;
    g[zurueck] = a;
    if (!haengtZusammen(g, a, n) || !haengtZusammen(g, b, n)) {
      g[i] = a;
      g[zurueck] = b;
    }
  }
  return g;
}

/** Füllt das Brett zufällig, immer dort zuerst, wo am wenigsten passt. `null`, wenn es zu lange dauert. */
function fuellen(netz: Netz, z: Zufall): number[] | null {
  const werte = netz.erlaubt.map(() => 0);
  let schritte = 0;
  const weiter = (): boolean => {
    let feld = -1;
    let beste = 0;
    let wenig = 99;
    for (let i = 0; i < werte.length; i++) {
      if (werte[i]) continue;
      let m = (1 << netz.n) - 1;
      for (const j of netz.sicht[i]!) if (werte[j]) m &= ~bit(werte[j]!);
      const k = zahlen(m).length;
      if (k < wenig) [feld, beste, wenig] = [i, m, k];
    }
    if (feld < 0) return true;
    if (++schritte > 600) return false;
    for (const w of z.mischen(zahlen(beste))) {
      werte[feld] = w;
      if (weiter()) return true;
    }
    werte[feld] = 0;
    return false;
  };
  return weiter() ? werte : null;
}

/**
 * Weniger Vorgaben allein machen kein schweres Rätsel: Fast immer genügte bloßes Hinsehen. Ab Technik 3 wird deshalb so lange
 * weitergesucht, bis ein Brett Sperren oder Paare wirklich braucht.
 */
const KANDIDATEN = 5;
const SUCHE: Record<number, number> = { 4: 5, 6: 40, 8: 20 };

export function raetselErzeugen(level: number): Raetsel {
  const plan = planFuerLevel(level);
  const { n, art, technik, vorgaben } = plan;
  const z = rng(saatAus('zahlenraetsel', level));
  let bestes: Raetsel | null = null;
  let bestwert = -1;
  let gefordert = false;
  for (let versuch = 0, gut = 0; gut < (technik === 3 && !gefordert ? SUCHE[n]! : KANDIDATEN) && versuch < 400; versuch++) {
    const gebiete = art === 'puzzle' ? puzzleGebiete(n, z) : kaesten(n);
    const leer = gebiete.map(() => false);
    const loesung = fuellen(netzBauen(n, gebiete, art === 'diagonal', leer), z);
    if (!loesung) continue;
    // Zwei Drittel der geraden Felder sind rund: Dass ein eckiges Feld ungerade wäre, darf man also nicht schließen.
    const rund = art === 'rund' ? loesung.map((w) => w % 2 === 0 && z.zahl() < 0.66) : leer;
    const netz = netzBauen(n, gebiete, art === 'diagonal', rund);
    const vorgabe = [...loesung];
    let da = n * n;
    for (const i of z.mischen(gebiete.map((_, k) => k))) {
      if (da <= vorgaben) break;
      vorgabe[i] = 0;
      if (loesen(netz, vorgabe, technik).geloest) da--;
      else vorgabe[i] = loesung[i]!;
    }
    gut++;
    // Unter mehreren Brettern gewinnt das, das die Technik seiner Stufe am meisten fordert.
    const [, zwei, drei] = loesen(netz, vorgabe, technik).schritte;
    const wert = (n * n - da) + zwei + (technik === 3 ? Math.min(3, drei) * 20 : 0);
    gefordert ||= drei > 0;
    if (wert > bestwert) {
      bestwert = wert;
      bestes = { ...plan, level, gebiete, rund, vorgabe, loesung, netz };
    }
  }
  return bestes!;
}
