import { leitungBauen, type Leitung } from '../shell/live';
import { type Held } from './bewegung';
import { GRUESSE, GRUSS_LANG, NAH, abbildJetzt, aufzugSauber, auspacken, dazu, packen, pufferNeu, sendeAbstand, verzugTakt, type Abbild, type Aufzug, type Gestik, type Puffer } from './mitspieler';

/**
 * Hält die Freunde, die gerade auch in Weimar sind, auf dem Laufenden. Die Leitung steht nur, wenn der Server jemanden kennt, der auch hier ist,
 * und nur von denen wird etwas angenommen.
 */
const THEMA = 'spiel-leapcity';
export type FreundBild = Abbild & { name: string; aufzug: Aufzug; gruss: string | null; winkt: boolean };
type Einer = { puffer: Puffer; aufzug: Aufzug | null; gruss: { nr: number; bis: number } | null };
export type Freunde = ReturnType<typeof freundeBauen>;

export function freundeBauen(o: { aufzug: () => Aufzug; /** Jemand hat etwas mit dem Rennen zu tun: beim Server nachsehen. */ onStups: () => void; onGruss: (name: string, text: string) => void }) {
  let leitung: Leitung | null = null;
  let ich = ''; let da: readonly string[] = []; let gesendet = -1e9; let modus = ''; let kleidUm = -1e9; let kleidWar = ''; let allein = 0; let grussUm = -1e9;
  const alle = new Map<string, Einer>();
  const kleid = () => { kleidUm = performance.now(); kleidWar = JSON.stringify(o.aufzug()); leitung?.senden('k', { n: ich, a: o.aufzug() }); };
  const an = (was: string, q: Record<string, unknown>) => {
    const name = q['n']; const jetzt = performance.now();
    if (typeof name !== 'string' || name === ich || !da.includes(name)) return;
    if (was === 's') { if (q['an'] === ich) o.onStups(); return; }
    let e = alle.get(name);
    if (!e) { alle.set(name, (e = { puffer: pufferNeu(), aufzug: null, gruss: null })); window.setTimeout(kleid, 200); }
    if (was === 'l') { const b = auspacken(q['b']); if (b) e.puffer = dazu(e.puffer, b, jetzt); }
    else if (was === 'k') e.aufzug = aufzugSauber(q['a']);
    else if (was === 'g') { const nr = Number(q['g']); const text = GRUESSE[nr]; if (text && (!e.gruss || jetzt > e.gruss.bis - GRUSS_LANG + 700)) { e.gruss = { nr, bis: jetzt + GRUSS_LANG }; o.onGruss(name, text); } }
  };
  return {
    /** In jedem Bild. `namen`: wer laut Server auch in LEAP CITY ist. */
    takt(q: { ich: string | null; namen: readonly string[]; held: Held; gestik: Gestik; tore: number; rennen: boolean; dt: number }): void {
      const jetzt = performance.now(); da = q.namen; ich = q.ich ?? '';
      allein = da.length && ich ? 0 : allein + q.dt;
      if (!leitung && da.length && ich) leitung = leitungBauen(THEMA, an, () => { kleid(); gesendet = -1e9; o.onStups(); });
      else if (leitung && (allein > 20 || !ich)) { leitung.zu(); leitung = null; alle.clear(); }
      for (const [name, e] of alle) { if (!da.includes(name)) { alle.delete(name); continue; } e.puffer = verzugTakt(e.puffer, q.dt); }
      if (!leitung?.steht()) return;
      if (jetzt - kleidUm > 25000 || (jetzt - kleidUm > 1000 && JSON.stringify(o.aufzug()) !== kleidWar)) kleid();
      const h = q.held;
      const nah = [...alle.values()].some((e) => { const l = e.puffer.liste.at(-1); return !!l && Math.hypot(l.held.x - h.x, l.held.z - h.z) < NAH; });
      const bewegt = Math.hypot(h.vx, h.vy, h.vz) > 0.4 || h.modus !== 'boden';
      const ab = jetzt - gesendet; const m = `${h.modus}${bewegt}${q.gestik.trick?.art ?? ''}`;
      // Ein Absprung zählt sofort, sonst käme er beim anderen erst mitten im Flug an.
      if (ab < sendeAbstand({ nah, bewegt, rennen: q.rennen }) && !((nah || q.rennen) && m !== modus && ab > 90)) return;
      gesendet = jetzt; modus = m;
      leitung.senden('l', { n: ich, b: packen(h, q.gestik, jetzt, q.tore) });
    },
    bilder(): FreundBild[] {
      const jetzt = performance.now(); const l: FreundBild[] = [];
      for (const [name, e] of alle) { const a = abbildJetzt(e.puffer, jetzt); if (a) l.push({ ...a, name, aufzug: e.aufzug ?? aufzugSauber(null), gruss: e.gruss && jetzt < e.gruss.bis ? GRUESSE[e.gruss.nr]! : null, winkt: !!e.gruss && jetzt < e.gruss.bis && (e.gruss.nr === 0 || e.gruss.nr === 5 || e.gruss.nr === 1) }); }
      return l;
    },
    gruessen(nr: number): boolean { const jetzt = performance.now(); if (jetzt - grussUm < 900 || !leitung?.senden('g', { n: ich, g: nr })) return false; grussUm = jetzt; return true; },
    stups(name: string): void { leitung?.senden('s', { n: ich, an: name }); },
    zu(): void { leitung?.zu(); leitung = null; alle.clear(); },
  };
}
