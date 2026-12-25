import { describe, expect, it } from 'vitest';
import { HALTE, LIFTSCHICHTEN, OBEN, PLAETZE, belegt, gastNr, liftAnfang, liftBot, liftTakt, liftTipp, type Fahrgast, type Liftstand } from './aufzug';

const messen = !!(globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN'];
const s1 = LIFTSCHICHTEN[0]!;
const gast = (nr: number, von: number, nach: number, platz: 1 | 2 = 1): Fahrgast => ({ nr, typ: 'frau', von, nach, platz, wartet: 0, geduld: 90, kommt: 0 });
const mit = (warten: Fahrgast[]): Liftstand => ({ ...liftAnfang(s1), warten, naechster: 1e9 });
const laufen = (n: Liftstand, zeit: number) => { const was: string[] = []; for (let t = 0; t < zeit; t += 1 / 30) { const r = liftTakt(n, s1, 1 / 30); n = r.s; was.push(...r.was.map((q) => q.was)); } return { n, was }; };
describe('Aufzugdienst', () => {
  it('schickt jeden woandershin, und immer gleich', () => { for (const s of LIFTSCHICHTEN) for (let i = 0; i < 120; i++) { const g = gastNr(s, i); expect(g.von).not.toBe(g.nach); for (const q of [g.von, g.nach]) { expect(q).toBeGreaterThanOrEqual(0); expect(q).toBeLessThanOrEqual(OBEN); } expect(gastNr(s, i)).toEqual(g); } expect(HALTE.length).toBe(OBEN + 1); });
  it('nimmt mit, wer wartet, und bringt ihn hin', () => {
    let { n } = laufen(mit([gast(1, 0, 3), gast(2, 0, 3)]), 1.2); expect(n.kabine).toHaveLength(2);
    n = liftTipp(n, 3); const r = laufen(n, 5); expect(r.was).toContain('los'); expect(r.was).toContain('aus'); expect(r.n.hoehe).toBe(3); expect(r.n.befoerdert).toBe(2);
    // Zwei auf einmal sind mehr wert als zwei einzeln.
    expect(r.n.punkte).toBeGreaterThan(40);
  });
  it('fährt an anderen vorbei und hält nur, wo man es sagt', () => { let { n } = laufen(mit([gast(1, 2, 0)]), 1); n = liftTipp(n, 5); n = laufen(n, 5).n; expect(n.hoehe).toBe(5); expect(n.warten).toHaveLength(1); });
  it('ist irgendwann voll, und ein Fahrrad braucht zwei Plätze', () => { const { n } = laufen(mit([gast(1, 0, 3, 2), gast(2, 0, 3), gast(3, 0, 3, 2), gast(4, 0, 3)]), 1.5); expect(belegt(n)).toBe(PLAETZE); expect(n.warten.map((g) => g.nr)).toEqual([3]); });
  it('nimmt ein Ziel wieder heraus und bleibt nie zwischen zwei Stockwerken stehen', () => {
    let n = laufen(mit([]), 1).n; n = liftTipp(n, 5); n = laufen(n, 1).n; expect(n.faehrt).toBe(true); n = liftTipp(n, 5); n = laufen(n, 3).n; expect(n.faehrt).toBe(false); expect(Number.isInteger(n.hoehe)).toBe(true);
    n = liftTipp(liftTipp(liftTipp(n, 6), 0), 6); expect(n.ziele).toEqual([0]);
  });
  it('macht pünktlich Schluss, auch wenn niemand fährt', () => { let n = liftAnfang(s1); let t = 0; while (!n.vorbei && t < 300) { n = liftTakt(n, s1, 0.1).s; t += 0.1; } expect(n.vorbei).toBe(true); expect(t).toBeLessThan(s1.dauer + 13); expect(n.punkte).toBe(0); expect(n.verloren).toBeGreaterThan(5); });
  it('belohnt Planen: Drei Sterne gibt es nur mit Überblick, blindes Tippen bringt höchstens einen', () => {
    for (const s of LIFTSCHICHTEN) {
      const [flott, ruhig, blind] = [liftBot(s, 'klug', 0.6), liftBot(s, 'klug', 1.5), liftBot(s, 'blind', 1)];
      if (messen) console.log(s.id, [flott, ruhig, blind].map((q) => `${q.punkte} (${q.befoerdert}/${q.verloren})`).join('  '));
      expect(flott.punkte, s.id).toBeGreaterThanOrEqual(s.marken[2]); expect(ruhig.punkte, s.id).toBeGreaterThanOrEqual(s.marken[1]); expect(ruhig.punkte, s.id).toBeLessThan(s.marken[2] + 60); expect(blind.punkte, s.id).toBeLessThan(s.marken[1]);
    }
  });
  it('lohnt den klugen Weg über viele Schichten mehr als stures Hin und Her', () => {
    for (const s of LIFTSCHICHTEN.slice(1)) { const mittel = (art: 'klug' | 'reihe' | 'pendel', denkt: number) => { let a = 0; for (let k = 0; k < 12; k++) a += liftBot({ ...s, saat: k + 60 }, art, denkt).punkte; return a / 12; }; const klug = mittel('klug', 0.6); expect(klug, s.id).toBeGreaterThan(mittel('reihe', 0.6) * 1.1); expect(klug, s.id).toBeGreaterThan(mittel('pendel', 0.05) * 1.25); }
  });
});
