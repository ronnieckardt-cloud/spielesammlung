import { describe, expect, it } from 'vitest';
import { BOGEN, LIEDER, TAKTE, naechstesStueck, noten, type Stueck } from '../musik';
import { DAUER, SCHLAEGE, SZENEN, TEXTE, beginn, textBei } from './schnitt';

describe('Vorspann', () => {
  it('geht in ganzen Takten auf und bleibt kurz', () => {
    expect(SCHLAEGE % 4).toBe(0);
    expect(DAUER).toBeLessThan(36);
    for (const s of SZENEN) expect(beginn(s.name) % 2).toBe(0);
  });
  it('zeigt nie zwei Texte zugleich, und jeder ist lang genug zu lesen', () => {
    TEXTE.forEach((q, i) => { expect(q.bis - q.von).toBeGreaterThan(q.text.length > 8 ? 3 : 2); if (i) expect(q.von).toBeGreaterThanOrEqual(TEXTE[i - 1]!.bis); });
    expect(textBei(DAUER - 0.5)?.titel).toBe(true);
  });
});

const ALLE = Object.keys(LIEDER) as Stueck[];
describe('Die Lieder', () => {
  it('füllen jeden Takt genau, und die Melodie passt zum Akkord', () => {
    for (const k of ALLE) {
      const l = LIEDER[k];
      expect([l.melodie.length, l.akkorde.length]).toEqual([TAKTE, TAKTE]);
      l.melodie.forEach((t, i) => {
        expect(t.reduce((n, [, d]) => n + d, 0), `${k}, Takt ${i + 1}`).toBe(l.schlaege);
        const drin = l.akkorde[i]!.map((n) => n % 12);
        // Höchstens ein Vorhalt am Anfang, und mindestens die Hälfte der Zeit klingt ein Akkordton.
        expect(drin.includes(t[0]![0] % 12) || drin.includes(t[1]![0] % 12), `${k}, Takt ${i + 1}`).toBe(true);
        expect(t.reduce((n, [ton, d]) => n + (!ton || drin.includes(ton % 12) ? d : 0), 0), `${k}, Takt ${i + 1}`).toBeGreaterThanOrEqual(l.schlaege / 2);
      });
    }
  });
  it('klingen in jedem Zeitalter anders und bleiben im Takt', () => {
    for (const k of ALLE) {
      const arten = [-2, -1, 0, 1, 2, 3, 4].map((e) => { const l = Array.from({ length: TAKTE }, (_, i) => noten(e as 0, i, 1, k)).flat(); expect(l.every((n) => n.s >= 0 && n.s < LIEDER[k].schlaege && n.l > 0 && n.l <= 1 && n.n > 20 && n.n < 110)).toBe(true); return [...new Set(l.map((n) => n.i))].sort().join(); });
      expect(new Set(arten).size).toBe(7);
    }
    expect(noten(0, 0, 0.3).some((n) => n.i === 'floete')).toBe(false);
  });
  it('wechseln sich ab, und nachts ist es ruhig', () => {
    for (const e of [-2, -1, 0, 1, 2, 3, 4] as const) { expect(new Set([0, 1, 2, 3].map((n) => naechstesStueck(n, false, e))).size).toBe(3); expect(naechstesStueck(0, true, e)).toBe('abend'); }
    expect(new Set([-2, -1, 0, 1, 2, 3, 4].map((e) => naechstesStueck(0, false, e as 0))).size).toBe(7);
    expect(BOGEN.voll(0)).toBeLessThan(0.4);
  });
});
