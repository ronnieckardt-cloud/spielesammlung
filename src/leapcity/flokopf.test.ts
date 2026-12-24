import { describe, expect, it } from 'vitest';
import { AUGE, hutFeld } from './anatomie';
import { floAnsatz, floKopf, LAECHELN, LID, MUND } from './flokopf';
import { GARDEROBE_NEU, KLEIDER } from './kleider';
import { standBereinigen, STAND_NEU } from './stand';

const Z0 = 0.004;
/** Wo die Oberfläche liegt, wenn man von außen in Richtung (x, y, z) zur Kopfmitte geht. */
function aussen(f: (x: number, y: number, z: number) => number, rx: number, ry: number, rz: number): [number, number, number] {
  const [mx, my, mz] = [0, AUGE.y + 0.036, -0.008];
  let a = 0.02; let b = 0.2;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(mx + rx * m, my + ry * m, mz + rz * m) < 0) a = m; else b = m; }
  return [mx + rx * a, my + ry * a, mz + rz * a];
}
describe('Flos Kopf', () => {
  const [ernst, froh] = [floKopf(0), floKopf(1)];
  it('ist links und rechts gleich und hat offene Augen', () => {
    for (const f of [ernst, froh]) {
      for (let i = 0; i < 200; i++) { const [x, y, z] = [((i * 37) % 80) / 1000, 1.57 + ((i * 53) % 230) / 1000, ((i * 71) % 200) / 1000 - 0.1]; expect(f(x, y, z)).toBeCloseTo(f(-x, y, z), 9); }
      // Vor dem Augapfel liegt keine Haut, das Lid darüber schon.
      expect(f(AUGE.x, AUGE.y, AUGE.z + AUGE.r + 0.001)).toBeGreaterThan(0);
      expect(f(AUGE.x, AUGE.y + 0.0105, AUGE.z + AUGE.r - 0.006)).toBeLessThan(0);
    }
    // Beim Lachen werden die Augen schmaler.
    expect(LID[1][0] + LID[1][1]).toBeLessThan(LID[0][0] + LID[0][1]);
  });
  it('zeigt im Lachen die obere Zahnreihe und darunter einen schmalen Spalt', () => {
    const y = (v: number) => AUGE.y + v;
    // Zahnreihe: Oberfläche knapp hinter den Lippen
    expect(froh(0, y(-0.07), 0.0825 + Z0)).toBeLessThan(0);
    expect(froh(0, y(-0.07), 0.0875 + Z0)).toBeGreaterThan(0);
    // Zwischen Zahnkante und Unterlippe ist der Mund offen.
    const spalt = (MUND.zahn + MUND.unten) / 2;
    expect(froh(0, y(spalt), 0.075 + Z0)).toBeGreaterThan(0);
    // Der Spalt bleibt klein: Ein offenes Loch unter den Zähnen sah nach Grimasse aus.
    expect(MUND.zahn - MUND.unten).toBeLessThan(0.0025);
    // Geschlossen ist an derselben Stelle Lippe.
    expect(ernst(0, y(LAECHELN.mitte - 0.004), 0.083 + Z0)).toBeLessThan(0);
    // Beide Male steigen die Mundwinkel.
    expect(MUND.winkel).toBeGreaterThan(MUND.oben);
    expect(LAECHELN.steigt).toBeGreaterThan(0.005);
  });
  it.each(['kappe', 'kappeh', 'radhelm', 'muetze', 'fischer'] as const)('schaut nirgends durch: %s', (art) => {
    const hut = hutFeld(art, ernst);
    for (let i = 0; i < 24; i++) for (const h of [0.45, 0.65, 0.85, 0.97]) {
      const a = (i / 24) * Math.PI * 2; const q = Math.sqrt(1 - h * h);
      const [x, y, z] = aussen(ernst, Math.sin(a) * q, h, Math.cos(a) * q);
      if (y < AUGE.y + 0.07) continue;
      // Ein Radhelm hat Schlitze, darf dort aber nicht unter der Kopfhaut liegen.
      expect(hut(x, y, z), `${art} ${i} ${h}`).toBeLessThan(art === 'radhelm' ? 0.012 : 0.0005);
    }
  });
  it('hat unter der Frisur keinen Haaransatz im Gesicht', () => {
    for (const [x, y, z] of [[0, 0.03, 0.095], [0.03, 0.02, 0.085], [0.05, 0, 0.06], [0, -0.05, 0.09]]) expect(floAnsatz(x!, AUGE.y + y!, z!)).toBeGreaterThan(0);
  });
});
describe('Flos neue Ausstattung', () => {
  const ALT = { oben: 'o-tee', hose: 'h-weit', schuh: 's-weiss', kopf: 'k-cap', ruck: 'r-ohne' };
  it('gehört ihm von Anfang an', () => { for (const id of Object.values(GARDEROBE_NEU)) expect(KLEIDER.find((q) => q.id === id)?.preis).toBe(0); });
  it('ersetzt nur die allererste, und nur einmal', () => {
    const { look: _, ...frueher } = STAND_NEU;
    expect(standBereinigen({ ...frueher, an: ALT }).an).toEqual(GARDEROBE_NEU);
    // Selbst ausgesuchte Sachen bleiben.
    expect(standBereinigen({ ...frueher, an: { ...ALT, kopf: 'k-caph' } }).an.kopf).toBe('k-caph');
    // Wer die alten Sachen später wieder anzieht, behält sie.
    expect(standBereinigen({ ...STAND_NEU, an: ALT }).an).toEqual(ALT);
  });
});
