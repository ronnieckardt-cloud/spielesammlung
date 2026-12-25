import { describe, expect, it } from 'vitest';
import { SCHAERFEN, takthalter } from './takthalter';

/** Ein Gerät, das je Bild `grafik` Sekunden bei voller Schärfe braucht; der Bildschirm zeigt nur alle 1/60 s ein neues. */
function laufen(kosten: (schaerfe: number, nr: number) => number, bilder = 1500, takt = 1 / 60) {
  const t = takthalter();
  let gesenkt = 0;
  let letzte = 1;
  for (let i = 0; i < bilder; i++) {
    const dt = Math.max(1, Math.ceil(kosten(t.schaerfe(), i) / takt - 1e-6)) * takt;
    const w = t.bild(dt);
    if (w?.stufeSenken) gesenkt++;
    letzte = dt;
  }
  return { schaerfe: t.schaerfe(), gesenkt, letzte };
}

describe('takthalter', () => {
  it('lässt ein schnelles Gerät in Ruhe, auch wenn ab und zu ein Bild hängt', () => {
    expect(laufen((_, i) => (i % 12 === 0 ? 0.03 : 0.012))).toMatchObject({ schaerfe: 1, gesenkt: 0 });
  });
  it('nimmt Schärfe weg, bis jedes Bild rechtzeitig fertig ist', () => {
    const e = laufen((s) => 0.019 * s * s);
    expect(e.schaerfe).toBe(SCHAERFEN[1]); expect(e.gesenkt).toBe(0); expect(e.letzte).toBeCloseTo(1 / 60);
  });
  it('schaltet im Stromsparmodus nichts ab: Dreißig gleichmäßige Bilder bleiben scharf', () => {
    expect(laufen(() => 0.01, 1500, 1 / 30)).toMatchObject({ schaerfe: 1, gesenkt: 0 });
  });
  it('senkt auf einem viel zu langsamen Gerät auch die Stufe', () => {
    expect(laufen((s) => 0.06 * s * s).gesenkt).toBeGreaterThan(0);
  });
  it('bleibt scharf, wenn nicht die Grafik bremst', () => {
    expect(laufen((_, i) => (i % 3 ? 0.012 : 0.025)).schaerfe).toBe(1);
  });
  it('pendelt nicht', () => {
    const t = takthalter(); let wechsel = 0;
    for (let i = 0; i < 6000; i++) if (t.bild(i % 2 ? 0.0167 : 0.0333)) wechsel++;
    expect(wechsel).toBeLessThanOrEqual(3);
  });
});
