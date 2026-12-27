import { describe, expect, it } from 'vitest';
import { spiele } from '../core/registry';
import { anzeige, dazugekommen, ortSauber, type Anwesend } from './online';

const a = (q: Partial<Anwesend>): Anwesend => ({ name: 'Max', wo: 'leapcity', was: '', level: 0, stufe: 12, ...q });
const titel = (id: string) => spiele.find((q) => q.id === id)?.title;
describe('Wer gerade online ist', () => {
  it('sagt, wo jemand spielt, mit Stufe und Level', () => {
    expect(anzeige(a({ was: 'g5' }), titel)).toEqual({ wo: 'LEAP CITY', genau: 'Stufe 12 · Kapitel 5' });
    expect(anzeige(a({ was: 'n-gross-zug' }), titel).genau).toContain('Großeinsatz'); expect(anzeige(a({ was: 'n-plan' }), titel).genau).toContain('Tim');
    expect(anzeige(a({}), titel).genau).toContain('unterwegs'); expect(anzeige(a({ was: 'zz' }), titel).genau).toContain('Aufgabe');
    expect(anzeige(a({ wo: 'schlange', level: 3, stufe: 4 }), titel)).toEqual({ wo: 'Snake Rush', genau: 'Level 3 · Stufe 4' });
    expect(anzeige(a({ wo: 'menue', stufe: 4 }), titel)).toEqual({ wo: 'Startseite', genau: 'Stufe 4' });
    expect(anzeige(a({ wo: 'gibtesnicht' }), titel).wo).toBe('Startseite');
  });
  it('meldet nur, wer wirklich dazukommt', () => {
    expect(dazugekommen(null, [a({})])).toHaveLength(0); expect(dazugekommen([], [a({})])).toHaveLength(1); expect(dazugekommen([a({})], [a({ was: 'g6' })])).toHaveLength(0);
  });
  it('schickt nichts, was der Server ablehnt, und jedes Spiel hat eine gültige Kennung', () => {
    for (const q of spiele) expect(ortSauber({ wo: q.id, was: '', level: 1, stufe: 1 }).wo).toBe(q.id);
    expect(ortSauber({ wo: 'Ü!', was: '<b>', level: -4, stufe: 1e9 })).toEqual({ wo: 'menue', was: '', level: 0, stufe: 999 }); expect(ortSauber({ wo: 'menue', was: '', level: NaN, stufe: NaN })).toEqual({ wo: 'menue', was: '', level: 0, stufe: 1 });
  });
});
