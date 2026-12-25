import { describe, expect, it } from 'vitest';
import { besser, bilanzTakt, ERFOLGE, erreicht, naechsteZiele, neueErfolge, rekordDazu, verlaufDazu, VERLAUF_LANG, wertText } from './erfolge';
import { PARCOURS } from './parkour';
import { verschmelzen } from './sicherung';
import { STAND_NEU, standBereinigen, type Stand } from './stand';

const s = (q: Partial<Stand>): Stand => ({ ...STAND_NEU, begonnen: true, ...q });
describe('Erfolge', () => {
  it('haben eigene Kennungen und ein erreichbares Ziel, und am Anfang ist keiner geschafft', () => {
    expect(new Set(ERFOLGE.map((q) => q.id)).size).toBe(ERFOLGE.length);
    for (const q of ERFOLGE) { expect(q.von, q.id).toBeGreaterThan(0); expect(erreicht(STAND_NEU, q), q.id).toBe(false); }
  });
  it('werden auch für alte Spielstände nachgetragen, und jeder nur einmal', () => {
    const alt = standBereinigen({ begonnen: true, geschichte: 3, faelle: ['f-juno'] });
    const l = neueErfolge(alt).map((q) => q.id); expect(l).toContain('erstes'); expect(l).toContain('fall1');
    expect(neueErfolge({ ...alt, erfolge: l })).toEqual([]);
  });
  it('nennen als nächstes Ziel das, wo am wenigsten fehlt', () => { expect(naechsteZiele(s({ bilanz: { ueber: 95 }, blaetter: ['a'] }), 1)[0]!.q.id).toBe('ueber100'); });
});
describe('Rekorde', () => {
  const zeit = PARCOURS[0]!.id;
  it('sind bei Zeiten die kleineren und bei Punkten die größeren', () => {
    expect(besser(zeit, 20, 25)).toBe(true); expect(besser(zeit, 26, 25)).toBe(false); expect(besser('j-wurst1', 300, 250)).toBe(true); expect(besser('j-wurst1', 200, 250)).toBe(false);
    expect(rekordDazu({ [zeit]: 25 }, zeit, 30)).toEqual({ [zeit]: 25 }); expect(wertText(zeit, 12.34)).toBe('12,3 s');
  });
  it('überstehen Speichern und Zusammenführen', () => {
    const a = standBereinigen({ begonnen: true, rekorde: { [zeit]: 25, 'j-wurst1': 300, 'B@d': 3 }, bilanz: { meter: 500, quatsch: 9 }, verlauf: [{ id: zeit, name: 'P', sterne: 9, wert: 25, am: 5 }, null, { id: 3 }] });
    expect(a.rekorde).toEqual({ [zeit]: 25, 'j-wurst1': 300 }); expect(a.bilanz).toEqual({ meter: 500 }); expect(a.verlauf).toEqual([{ id: zeit, name: 'P', sterne: 3, wert: 25, am: 5 }]);
    const n = verschmelzen(a, s({ rekorde: { [zeit]: 22, 'j-wurst1': 100 }, erfolge: ['erstes'], bilanz: { meter: 200, taler: 4 } }));
    expect(n.rekorde).toEqual({ [zeit]: 22, 'j-wurst1': 300 }); expect(n.erfolge).toEqual(['erstes']); expect(n.bilanz).toEqual({ meter: 500, taler: 4 }); expect(n.verlauf).toHaveLength(1);
  });
  it('halten den Verlauf kurz', () => { let l = [] as ReturnType<typeof verlaufDazu>; for (let i = 0; i < 30; i++) l = verlaufDazu(l, { id: 'x', name: 'x', sterne: 1, wert: i, am: i }); expect(l).toHaveLength(VERLAUF_LANG); expect(l[0]!.am).toBe(29); });
});
describe('Bilanz', () => { it('zählt nur, was war, und trennt Rad und Füße', () => { const b = {}; expect(bilanzTakt(b, {}, false)).toBe(b); expect(bilanzTakt({ meter: 1 }, { laufen: 2, ueber: 1 }, false)).toEqual({ meter: 3, ueber: 1 }); expect(bilanzTakt({}, { radeln: 4, ueber: 1 }, true)).toEqual({ radmeter: 4 }); }); });
