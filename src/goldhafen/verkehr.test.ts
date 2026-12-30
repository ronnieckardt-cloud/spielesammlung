import { describe, expect, it } from 'vitest';
import { N } from './karte';
import { unterwegs, verkehrTakt, type Fahrt } from './verkehr';

/** Eine lange gerade Straße mit einer Kreuzung in der Mitte. */
const gerade = Array.from({ length: 14 }, (_, i) => 20 * N + 10 + i);
const quer = [...Array.from({ length: 7 }, (_, i) => (14 + i) * N + 16), ...Array.from({ length: 6 }, (_, i) => 20 * N + 17 + i)];
const kurz = gerade.slice(0, 7);

describe('Verkehr in Goldhafen', () => {
  it('fährt niemand durch den Vordermann, auch nicht auf gemeinsamen Straßen', () => {
    const wagen: Fahrt[] = Array.from({ length: 14 }, (_, i) => ({ weg: [gerade, quer, kurz][i % 3]!, t: 999, tempo: 0.9 + (i % 4) * 0.25 }));
    let [schritte, eng, unterwegsZahl] = [0, 0, 0];
    for (let s = 0; s < 60 * 240; s++) {
      const orte = verkehrTakt(wagen, 1 / 60);
      for (let i = 0; i < orte.length; i++) for (let k = 0; k < i; k++) { const [a, b] = [orte[i], orte[k]]; if (!a || !b || a.dx * b.dx + a.dy * b.dy <= 0) continue; schritte++; if (Math.hypot(a.x - b.x, a.y - b.y) < 0.6) eng++; }
      unterwegsZahl += orte.filter(Boolean).length;
    }
    // Nur wo zwei Straßen zusammenlaufen, kommen sie sich kurz näher.
    expect(eng / schritte).toBeLessThan(0.02);
    expect(unterwegsZahl / (60 * 240)).toBeGreaterThan(3);
  });
  it('bleibt nie stecken: Jeder kommt immer wieder heim', () => {
    const wagen: Fahrt[] = Array.from({ length: 10 }, (_, i) => ({ weg: [gerade, quer, kurz][i % 3]!, t: 999, tempo: 1 }));
    const heim = wagen.map(() => 0); let war = wagen.map(unterwegs);
    for (let s = 0; s < 60 * 400; s++) { verkehrTakt(wagen, 1 / 60); wagen.forEach((f, i) => { const u = unterwegs(f); if (war[i] && !u) heim[i]!++; }); war = wagen.map(unterwegs); }
    expect(Math.min(...heim)).toBeGreaterThan(1);
  });
});
