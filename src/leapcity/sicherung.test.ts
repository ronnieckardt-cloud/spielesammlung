import { describe, expect, it } from 'vitest';
import { BLAETTER } from './orte';
import { fundstand, KOPIEN, kopieDazu, kopieFaellig, verschmelzen, zurueckholen, type Kopie } from './sicherung';
import { STAND_NEU, standBereinigen, type Stand } from './stand';

const [b1, b2, b3] = BLAETTER.map((q) => q.id) as [string, string, string];
const st = (q: Partial<Stand>): Stand => ({ ...STAND_NEU, begonnen: true, ...q });
describe('Spielstände zusammenführen', () => {
  it('verliert nichts, wenn ein altes Fenster später speichert', () => {
    const weit = st({ stempel: 100, xp: 900, geschichte: 6, taler: 40, blaetter: [b1, b2], besitz: ['x'], rennen: { r: 3 }, rad: { ...STAND_NEU.rad, kapitel: 4, kappen: ['k1'] } });
    const alt = st({ stempel: 200, xp: 100, geschichte: 1, taler: 90, blaetter: [b3], rennen: { r: 1, q: 2 } });
    for (const m of [verschmelzen(weit, alt), verschmelzen(alt, weit)]) {
      expect(m).toMatchObject({ xp: 900, geschichte: 6, taler: 90, besitz: ['x'], rennen: { r: 3, q: 2 } });
      expect([...m.blaetter].sort()).toEqual([b1, b2, b3].sort()); expect(m.rad).toMatchObject({ kapitel: 4, kappen: ['k1'] });
    }
  });
  it('ist beim zweiten Mal fertig', () => { const a = st({ stempel: 5, xp: 10, blaetter: [b1] }); const b = st({ stempel: 9, xp: 5, blaetter: [b2] }); const m = verschmelzen(a, b); expect(verschmelzen(m, b)).toEqual(m); expect(verschmelzen(m, m)).toEqual(m); });
  it('lässt einen leeren Stand nie gewinnen, auch wenn er jünger ist', () => { const a = st({ xp: 500 }); const leer = { ...STAND_NEU, stempel: 1e12 }; expect(verschmelzen(a, leer)).toBe(a); expect(verschmelzen(leer, a)).toBe(a); });
  it('achtet ein absichtlich neues Spiel, aber keinen kurzen Neuanfang vor dem Anmelden', () => {
    const alt = st({ xp: 5000 }); const absicht = st({ spiel: 'neu-1', ersetzt: ['erstes'], xp: 3 }); const kurz = st({ spiel: 'neu-2', xp: 20, stempel: 1e12 });
    expect(verschmelzen(alt, absicht)).toBe(absicht); expect(verschmelzen(absicht, alt)).toBe(absicht);
    expect(verschmelzen(kurz, alt)).toBe(alt); expect(verschmelzen(alt, kurz)).toBe(alt);
  });
  it('findet nach dem Anmelden den Stand, der ohne Konto erspielt wurde, und fragt nach einem Nein nie wieder', () => {
    const meiner = st({ xp: 4200 }); const frueher = st({ xp: 900 }); const leer: Stand = { ...STAND_NEU };
    expect(fundstand([frueher, meiner], leer)).toBe(meiner); expect(fundstand([meiner], st({ spiel: 'neu-1', xp: 30 }))).toBe(meiner);
    expect(fundstand([meiner], st({ spiel: 'neu-1', xp: 5000 }))).toBe(null); expect(fundstand([meiner], { ...leer, ersetzt: [meiner.spiel] })).toBe(null);
    expect(fundstand([st({ xp: 0 }), { ...meiner, begonnen: false }], leer)).toBe(null); expect(fundstand([], leer)).toBe(null);
    expect(fundstand([meiner], zurueckholen(meiner, leer, 'neu-2', 7))).toBe(null);
  });
  it('holt einen alten Stand so zurück, dass ihn der jetzige nicht wieder verdrängt', () => {
    const alt = st({ xp: 900 }); const jetzt = st({ spiel: 'neu-1', ersetzt: ['erstes'], xp: 2000, musik: 0.1 }); const z = zurueckholen(alt, jetzt, 'neu-2', 7);
    expect(z).toMatchObject({ xp: 900, musik: 0.1, spiel: 'neu-2' }); expect(verschmelzen(jetzt, z)).toBe(z); expect(verschmelzen(z, alt)).toBe(z);
  });
  it('liest alte Spielstände ohne Kennung als denselben Durchgang und behält die Kennung beim Bereinigen', () => {
    const { spiel, ersetzt, stempel, ...frueher } = st({ xp: 700, geschichte: 3 }); expect([spiel, ersetzt.length, stempel]).toEqual(['erstes', 0, 0]);
    expect(standBereinigen(frueher)).toMatchObject({ spiel: 'erstes', xp: 700, geschichte: 3 });
    expect(standBereinigen(st({ spiel: 'neu-9', ersetzt: ['erstes'], stempel: 1766500000000 }))).toMatchObject({ spiel: 'neu-9', ersetzt: ['erstes'], stempel: 1766500000000 });
    expect(standBereinigen({ spiel: '<b>', ersetzt: 'x', stempel: NaN })).toMatchObject({ spiel: 'erstes', ersetzt: [], stempel: 0 });
  });
  it('behält gekaufte Kräfte und nimmt nur eine mit, die einem gehört', () => {
    const v = verschmelzen(st({ kraefte: ['stampf'], kraft: 'stampf', stempel: 2 }), st({ kraefte: ['tauben'], stempel: 1 })); expect(v.kraefte.sort()).toEqual(['stampf', 'tauben']); expect(v.kraft).toBe('stampf');
    expect(standBereinigen({ kraefte: ['zeit', 'quatsch'], kraft: 'herz' })).toMatchObject({ kraefte: ['zeit'], kraft: 'wirbel' }); expect(standBereinigen({ kraefte: ['zeit'], kraft: 'zeit' }).kraft).toBe('zeit');
  });
  it('hebt genug Kopien auf, ohne den Platz zu füllen', () => {
    let k: Kopie[] = []; for (let i = 0; i < 40; i++) k = kopieDazu(k, { am: i, stand: i }); expect(k.length).toBe(KOPIEN); expect(k[0]!.am).toBe(39);
    expect(kopieFaellig(undefined, 0, 0, 0)).toBe(true); expect(kopieFaellig({ am: 0, stand: 0 }, 60000, 1, 2)).toBe(false); expect(kopieFaellig({ am: 0, stand: 0 }, 2e6, 1, 2)).toBe(true); expect(kopieFaellig({ am: 0, stand: 0 }, 2e6, 2, 2)).toBe(false);
  });
});
