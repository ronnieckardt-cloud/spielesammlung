import { describe, expect, it } from 'vitest';
import { AUSBAU_NEU, BLASTER, NAH, SCHUETZEN, ausbauPreis, freieBahn, schussziel, tinteVon, type Ausruestung } from './blaster';
import { HERZEN, kampfAnfang, kampfTakt, truppe, type Eingabe, type Ereignis, type Kampf } from './gauner';
import { HAEUSER } from './stadt';

const ORT = { x: 14, y: 0, z: 22 };
const flo = () => ({ x: 14, y: 0, z: 32, vx: 0, vy: 0, vz: 0, blick: -Math.PI / 2, modus: 'boden' });
const KLECKS: Ausruestung = { id: 'klecks', ausbau: AUSBAU_NEU, drohne: false };
const E: Eingabe = { schlag: false, sprung: false, waffe: 'faust', schwer: 1, blaster: KLECKS, feuer: false };
function lauf(k: Kampf, sek: number, e: (t: number) => Partial<Eingabe>, geht: (t: number, h: ReturnType<typeof flo>) => ReturnType<typeof flo> = (_, h) => h) {
  let h = flo(); const alle: Ereignis[] = [];
  for (let t = 0; t < sek; t += 1 / 60) { h = geht(t, h); const q = kampfTakt(k, h, { ...E, ...e(t) }, 1 / 60); k = q.k; h = { ...flo(), x: h.x, z: h.z, vx: h.vx, vz: h.vz, blick: q.h.blick }; alle.push(...q.ereignisse); }
  return { k, h, alle };
}
const nur = (a: Ereignis[], was: Ereignis['was']) => a.filter((q) => q.was === was).length;

describe('Blaster', () => {
  it('bleibt ohne Waffenmodus still: Keiner schießt, auch wenn man drückt', () => {
    const q = lauf(truppe(kampfAnfang(), ['gangster', 'autonom', 'glatze'], ORT, flo()), 8, () => ({ blaster: null, feuer: true }));
    expect(nur(q.alle, 'schuss')).toBe(0); expect(q.k.kugeln).toHaveLength(0);
  });
  it('zielt von selbst, leert den Tank und füllt ihn wieder', () => {
    const q = lauf(truppe(kampfAnfang(), ['chef'], ORT, flo()), 5, () => ({ feuer: true }));
    expect(nur(q.alle, 'leer')).toBeGreaterThan(0); expect(nur(q.alle, 'geladen')).toBeGreaterThan(0); expect(nur(q.alle, 'treffer')).toBeGreaterThan(6);
    expect(q.k.feuer.tank).toBeLessThanOrEqual(BLASTER.klecks.magazin);
  });
  it('trifft bei jeder Bildrate gleich: Schnelle Kleckse fliegen durch niemanden hindurch', () => {
    for (const id of Object.keys(BLASTER) as (keyof typeof BLASTER)[]) for (const fps of [20, 60, 120]) {
      let k = truppe(kampfAnfang(), ['chef'], ORT, flo()); let n = 0;
      for (let i = 0; i < fps; i++) { const q = kampfTakt(k, flo(), { ...E, blaster: { ...KLECKS, id }, feuer: i < fps * 0.4 }, 1 / fps); k = q.k; n += nur(q.ereignisse, 'treffer'); }
      expect(n, `${id} ${fps}`).toBeGreaterThan(0);
    }
  });
  it('schießt nie durch Häuser, in keine Richtung', () => {
    const w = HAEUSER.find((q) => q.b > 8 && q.t > 8 && q.art !== 'bruecke')!;
    const [a, b] = [{ x: w.x - w.b / 2 - 3, y: 0, z: w.z }, { x: w.x + w.b / 2 + 3, y: 0, z: w.z }];
    expect(freieBahn(a, b)).toBe(false); expect(freieBahn(b, a)).toBe(false); expect(freieBahn(flo(), { ...ORT })).toBe(true);
    const k = truppe(kampfAnfang(), ['gangster'], ORT, flo()); k.leute[0] = { ...k.leute[0]!, ...b };
    expect(schussziel(k, { ...flo(), ...a }, 60)).toBeNull();
  });
  it('kündigt jeden Schuss der anderen an, und wer dabei quer läuft oder springt, wird nicht getroffen', () => {
    for (const art of Object.keys(SCHUETZEN) as (keyof typeof SCHUETZEN)[]) {
      const steht = lauf(truppe({ ...kampfAnfang(), schutz: 0 }, [art], ORT, flo()), 9, () => ({}));
      expect(steht.k.herzen, art).toBeLessThan(HERZEN);
      const erster = steht.alle.findIndex((q) => q.was === 'schuss'); expect(steht.alle.slice(0, erster).some((q) => q.was === 'ansage'), art).toBe(true);
      // Hin und her: Er wechselt die Richtung schneller, als eine Kugel fliegt.
      const quer = lauf(truppe({ ...kampfAnfang(), schutz: 0 }, [art], ORT, flo()), 9, () => ({}), (t, h) => { const v = Math.floor(t / 0.8) % 2 ? -7 : 7; return { ...h, vx: v, x: h.x + v / 60 }; });
      expect(quer.k.herzen, art).toBeGreaterThan(steht.k.herzen);
      const springt = lauf(truppe({ ...kampfAnfang(), schutz: 0 }, [art], ORT, flo()), 9, (t) => ({ sprung: Math.round(t * 60) % 42 === 0 }));
      expect(springt.k.herzen, art).toBeGreaterThan(steht.k.herzen);
    }
  });
  it('lässt aus der Nähe weiter die Fäuste fliegen', () => {
    const k = truppe(kampfAnfang(), ['gangster'], ORT, flo()); k.leute[0] = { ...k.leute[0]!, x: 14, z: 32 - NAH + 1.4, pause: 0, zustand: 'kommt' };
    const q = lauf(k, 2.5, () => ({})); expect(q.k.herzen).toBeLessThan(HERZEN); expect(nur(q.alle, 'schuss')).toBe(0);
  });
  it('gibt die Weste genau einmal je Kampf und nimmt sie nie weg', () => {
    const b = { ...KLECKS, ausbau: { ...AUSBAU_NEU, panzer: 2 } };
    let k = kampfAnfang(); for (let i = 0; i < 5; i++) k = kampfTakt(k, flo(), { ...E, blaster: b }, 1 / 60).k;
    expect([k.herzen, k.voll]).toEqual([HERZEN + 2, HERZEN + 2]);
    k = kampfTakt({ ...k, herzen: 3 }, flo(), { ...E, blaster: b }, 1 / 60).k; expect(k.herzen).toBe(3);
  });
  it('trifft mit der Kanone alle ringsum, aber keine Hunde', () => {
    const k = truppe(kampfAnfang(), ['gangster', 'hund', 'gangster'], ORT, flo()); k.leute = k.leute.map((g, i) => ({ ...g, x: 14 + (i - 1) * 0.9, z: 24, pause: 9, zustand: 'wartet' as const }));
    const q = lauf(k, 0.9, (t) => ({ blaster: { ...KLECKS, id: 'kanone' }, feuer: t < 0.02 }));
    expect(q.alle.filter((e) => e.was === 'treffer').length).toBe(2); expect(nur(q.alle, 'verscheucht')).toBeLessThanOrEqual(1);
  });
  it('rechnet Preise und Farben', () => {
    expect([0, 1, 2].map((n) => ausbauPreis('panzer', n))).toEqual([250, 500, 1000]);
    expect(tinteVon('blau', 7)).toBe('#2f8fff'); expect(new Set([0, 1, 2, 3, 4, 5].map((n) => tinteVon('bunt', n))).size).toBe(6); expect(tinteVon('bunt', -1)).toMatch(/^#/);
  });
});
