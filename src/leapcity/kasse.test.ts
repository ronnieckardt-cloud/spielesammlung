import { describe, expect, it } from 'vitest';
import { gastVon, GELD, KARTEN, KASSENSCHICHTEN, kassenAnfang, kassenBot, kassenTakt, kassenTun, rueckgeld, type Kassenstand } from './kasse';

const messen = !!(globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN'];
const [s1, , s3] = KASSENSCHICHTEN as [(typeof KASSENSCHICHTEN)[0], (typeof KASSENSCHICHTEN)[0], (typeof KASSENSCHICHTEN)[0]];
const steht = (s: Kassenstand): Kassenstand => ({ ...s, schlange: s.schlange.map((g) => ({ ...g, kommt: 0 })) });
describe('Theaterkasse', () => {
  it('rechnet nach: Jeder Schein reicht, und es gibt immer etwas heraus', () => {
    for (const s of KASSENSCHICHTEN) for (let i = 0; i < 80; i++) { const g = gastVon(s, i); let summe = 0; for (const k of KARTEN) for (let j = 0; j < g.will[k.id]; j++) summe += k.preis; expect(g.summe).toBe(summe); expect(rueckgeld(g)).toBeGreaterThan(0); expect(summe).toBeGreaterThan(0); expect(g.will.kind + g.will.rang + g.will.parkett).toBeLessThanOrEqual(s.hoechstens); expect(gastVon(s, i)).toEqual(g); }
  });
  it('bedient von der Karte bis zum Rückgeld', () => {
    let n = steht(kassenAnfang(s1)); const g = n.schlange[0]!;
    for (const k of KARTEN) for (let j = 0; j < g.will[k.id]; j++) n = kassenTun(n, { art: 'karte', stueck: g.stueck, karte: k.id }).s;
    expect(n.phase).toBe('geld'); let rest = rueckgeld(g); let was = '';
    while (rest > 0) { const w = [...GELD].reverse().find((q) => q <= rest)!; rest -= w; const r = kassenTun(n, { art: 'geld', wert: w }); n = r.s; was = r.was[0]!.was; }
    expect(was).toBe('fertig'); expect(n.punkte).toBeGreaterThan(20); expect(n.schlange[0]!.froh).toBe(true);
    expect(kassenTun(n, { art: 'geld', wert: 1 }).was).toEqual([]);
  });
  it('merkt falsche Karten und zu viel Geld, ohne dass die Runde verloren ist', () => {
    let n = steht(kassenAnfang(s1)); const g = n.schlange[0]!; const falsch = KARTEN.find((k) => !g.will[k.id])!;
    let r = kassenTun(n, { art: 'karte', stueck: g.stueck, karte: falsch.id }); expect(r.was[0]!.was).toBe('falsch'); expect(r.s.tablett).toEqual([]); n = r.s;
    for (const k of KARTEN) for (let j = 0; j < g.will[k.id]; j++) n = kassenTun(n, { art: 'karte', stueck: g.stueck, karte: k.id }).s;
    for (let i = 0; i < 6 && n.schlange[0]!.patzer < 2; i++) { r = kassenTun(n, { art: 'geld', wert: 10 }); n = r.s; }
    expect(r.was[0]!.was).toBe('zuviel'); expect(n.geld).toEqual([]);
  });
  it('schließt pünktlich, auch wenn niemand bedient wird', () => { let n = kassenAnfang(s3); let t = 0; while (!n.vorbei && t < 400) { n = kassenTakt(n, s3, 0.1).s; t += 0.1; } expect(n.vorbei).toBe(true); expect(t).toBeLessThan(s3.dauer + s3.geduld * 1.3); expect(n.punkte).toBe(0); });
  it('ist fair: Zügig und genau gibt drei Sterne, gemütlich mit Fehlern mindestens einen, blind tippen keinen', () => {
    for (const s of KASSENSCHICHTEN) {
      const [gut, mittel, blind] = [kassenBot(s, 0.9, 0.01).punkte, kassenBot(s, 1.6, 0.06).punkte, kassenBot(s, 1, 0.85).punkte];
      if (messen) { console.log(s.id, gut, mittel, blind, 'langsam', kassenBot(s, 2.6, 0.08).punkte); continue; }
      expect(gut, s.id).toBeGreaterThanOrEqual(s.marken[2]); expect(mittel, s.id).toBeGreaterThanOrEqual(s.marken[0]); expect(mittel, s.id).toBeLessThan(s.marken[2]); expect(blind, s.id).toBeLessThan(s.marken[0]);
    }
  });
});
