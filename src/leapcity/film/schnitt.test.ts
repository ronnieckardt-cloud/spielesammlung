import { describe, expect, it } from 'vitest';
import { DAUER, SCHLAG, STADT_AB, SZENEN, TEXTE, beginn, textBei } from './schnitt';

describe('Vorspann', () => {
  it('schneidet zur Stadt auf den ersten Schlag eines Taktes', () => { expect(beginn('schloss') % 4).toBe(0); expect(STADT_AB).toBeCloseTo(16 * SCHLAG); });
  it('bleibt kurz genug für ein Ladebild', () => { expect(DAUER).toBeGreaterThan(25); expect(DAUER).toBeLessThan(36); });
  it('zeigt nie zwei Untertitel zugleich und lässt Zeit zum Lesen', () => {
    TEXTE.forEach((q, i) => { const n = TEXTE[i + 1]; if (n) expect(n.von).toBeGreaterThanOrEqual(q.bis); expect((q.bis - q.von) * SCHLAG).toBeGreaterThan(Math.max(1.6, q.text.length * 0.055)); });
  });
  it('lässt keinen Untertitel über den Schnitt in eine andere Geschichte laufen', () => {
    for (const [name, text] of [['flug', 'Flo springt.'], ['rad', 'Oder er fährt.'], ['gang', 'Nicht allen gefällt das.']] as const) { const q = TEXTE.find((t) => t.text === text)!; expect(q.von).toBeGreaterThanOrEqual(beginn(name)); }
    expect(textBei(beginn('gang') * SCHLAG + 1)?.text).toBe('Nicht allen gefällt das.');
    expect(SZENEN.at(-1)!.name).toBe('schluss');
  });
});
