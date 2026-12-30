import { describe, expect, it } from 'vitest';
import { FESTE, FEST_DAUER, STAUNEN, festFeiern, festHindernis, festKraft, freuen, launeGruende, launeStufe, launeTakt, launeTempo, launeZiel, staunen } from './laune';
import { ableiten, einlagern, leeresAbgeleitet, neueWelt, takt, type Bau, type Welt } from './logik';
import { helferPlatz, ueberfallBeginnen, ueberfallTakt } from './feinde';
import { auspacken, einpacken } from './stand';
import { botSpielt } from './bot';
import { WAREN } from './waren';

const stadt = (): Welt => {
  const w = neueWelt(1);
  const b = (art: Bau['art'], x: number, y: number, leute = 0) => w.bauten.push({ id: w.naechste++, art, x, y, insel: 0, fertig: 0, vorrat: {}, arbeit: 0, karre: null, pause: false, wartet: 0, stufe: 0, leute, laune: 0.9, zeit: 0 });
  b('markt', 38, 52); for (let i = 0; i < 12; i++) b('haus', 30 + (i % 6) * 2, 56 + Math.floor(i / 6) * 2, 4);
  w.gold = 5000; for (const k of WAREN) w.lager[0]![k] = 40;
  return w;
};

describe('Laune', () => {
  it('nennt jeden Grund, und zusammen ergeben sie das Ziel', () => {
    const w = stadt(); const a = ableiten(w, leeresAbgeleitet());
    freuen(w, 12, 'Probe');
    const g = launeGruende(w, a);
    expect(g.some((q) => q.text.includes('Probe'))).toBe(true);
    expect(launeZiel(w, a)).toBe(Math.min(100, 50 + g.reduce((s, q) => s + q.wert, 0)));
  });
  it('bremst höchstens ein wenig, auf Gemütlich nie', () => {
    const w = neueWelt(1);
    w.moral = 0; expect(launeTempo(w)).toBeCloseTo(0.94);
    w.schwere = 0; expect(launeTempo(w)).toBe(1);
    w.moral = 100; expect(launeTempo(w)).toBeCloseTo(1.15);
    expect([0, 40, 55, 70, 100].map(launeStufe)).toEqual([0, 1, 2, 3, 4]);
  });
  it('feiert, bezahlt genau einmal und braucht danach eine Pause', () => {
    const w = stadt(); const a = ableiten(w, leeresAbgeleitet());
    const vor = w.lager[0]!.fisch;
    expect(festFeiern(w, 'fischfest')).toBeNull();
    expect(w.lager[0]!.fisch).toBe(vor - 14);
    expect(festFeiern(w, 'maitanz')?.grund).toContain('schon gefeiert');
    const moral = w.moral;
    let aus = 0;
    for (let i = 0; i < FEST_DAUER + 2; i++) if (launeTakt(w, a, 1) === 'festaus') aus++;
    expect(aus).toBe(1);
    expect(w.moral).toBeGreaterThan(moral + 8);
    expect(festHindernis(w, 'maitanz')?.grund).toContain('ruhen');
  });
  it('macht Abwechslung schöner als immer dasselbe', () => {
    const w = stadt();
    const neu = festKraft(w, 'maitanz');
    w.festAlt = ['maitanz', 'fischfest', 'erntedank'];
    expect(festKraft(w, 'maitanz')).toBeLessThan(festKraft(w, 'fischfest'));
    expect(festKraft(w, 'fischfest')).toBeLessThan(festKraft(w, 'erntedank'));
    expect(festKraft(w, 'erntedank')).toBeLessThan(neu);
  });
  it('kennt in jedem Zeitalter mindestens zwei neue Feste oder drei zum Anfang', () => {
    expect(FESTE.filter((f) => f.ab === 0).length).toBe(3);
    for (const e of [-1, 1, 2, 3, 4]) expect(FESTE.filter((f) => f.ab === e).length, `${e}`).toBeGreaterThanOrEqual(2);
    expect(FESTE.filter((f) => f.ab === -2).length).toBe(3);
    expect(new Set(FESTE.map((f) => f.id)).size).toBe(FESTE.length);
  });
  it('zeigt die Wunder reihum, nie während einer Not, und belohnt das Hinschauen nur einmal', () => {
    const w = stadt(); const a = ableiten(w, leeresAbgeleitet());
    const gesehen = new Set<string>();
    for (let i = 0; i < 1800; i++) if (launeTakt(w, a, 1) === 'staunen') { gesehen.add(w.staunen!.art); const v = w.freude; staunen(w); expect(w.freude).toBeGreaterThan(v); const n = w.freude; staunen(w); expect(w.freude).toBe(n); }
    expect(gesehen.size).toBe(Object.keys(STAUNEN).length);
    w.staunen = null; w.staunZeit = 1; w.not = { art: 'ernte', kommt: 0, rest: 99, brennt: {} };
    for (let i = 0; i < 30; i++) launeTakt(w, a, 1);
    expect(w.staunen).toBeNull();
  });
  it('übersteht Speichern und kaputte Stände', () => {
    const w = stadt(); festFeiern(w, 'maitanz'); w.moral = 77; w.freunde = ['Mia'];
    const n = auspacken(JSON.parse(JSON.stringify(einpacken(w, 1))))!;
    expect([n.moral, n.festAlt[0], n.freunde[0]]).toEqual([77, 'maitanz', 'Mia']);
    const g = einpacken(w, 1); Object.assign(g.welt, { moral: 'x', freude: -5, festAlt: ['gibtsnicht', 3], freunde: [7, 'A', 'B', 'C'] });
    const k = auspacken(JSON.parse(JSON.stringify(g)))!;
    expect([k.moral, k.freude, k.festAlt.length, k.freunde.length]).toEqual([55, 0, 0, 2]);
  });
  it('gute Laune und Verbündete halten Räuber auf', () => {
    const beute = (moral: number, freunde: string[]) => {
      let summe = 0;
      for (const saat of [0, 3, 6, 9]) {
        const { w, a } = botSpielt(14, undefined, undefined, 2);
        w.bauten = w.bauten.filter((b) => b.art !== 'wachturm'); ableiten(w, a);
        w.moral = moral; w.freunde = freunde; w.notNr = saat; w.not = { art: 'raub', kommt: 0, rest: 600, brennt: {} };
        for (const k of ['holz', 'fisch', 'werkzeug'] as const) einlagern(w, 0, k, 40);
        ueberfallBeginnen(w, a);
        for (let i = 0; i < 4000; i++) { const b = ueberfallTakt(w, a, 0.05); if (b) { summe += Object.values(b).reduce((s, n) => s + n, 0); break; } }
      }
      return summe;
    };
    const ohne = beute(40, []);
    expect(ohne).toBeGreaterThan(0);
    expect(beute(90, [])).toBeLessThan(ohne);
    expect(beute(40, ['Mia', 'Ben'])).toBeLessThan(ohne);
  });
  it('legt Helferschiffe zu beiden Seiten des Räuberboots', () => {
    const z = { boot: { x: 30, y: 80 }, land: 72 * 96 + 30 };
    const [p, q] = [helferPlatz(z, 0), helferPlatz(z, 1)];
    expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(6);
  });
  it('macht eine gut geführte Stadt mit der Zeit fröhlicher', () => {
    const { w, a } = botSpielt(40, undefined, undefined, 1);
    expect(w.moral).toBeGreaterThan(48);
    takt(w, a, 0.05);
    expect(Number.isFinite(w.moral)).toBe(true);
  });
});
