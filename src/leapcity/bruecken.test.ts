import { expect, it } from 'vitest';
import { STRASSEN, bodenHoehe, glaetten, ort } from './stadt';

/** Über jede Brücke muss man fahren können, ohne dass es an einer Kante hoch oder hinunter springt, auf beiden Ufern und auf der ganzen Breite. */
it('schließt alle Brücken über die Ilm glatt an ihre Straßen an', () => {
  const fehler: string[] = [];
  for (const s of STRASSEN) {
    const w = glaetten(s.p, 2);
    for (const quer of [0, s.b / 2 - 0.6, -s.b / 2 + 0.6]) {
      let vor: number | null = null;
      for (let q = 0; q <= w.lang; q += 0.5) {
        const o = ort(w, q, quer);
        const y = bodenHoehe(o.x, o.z, 40);
        if (o.x > 170 && o.x < 290 && Math.abs(o.z) < 400) { if (vor !== null && Math.abs(y - vor) > 0.22) fehler.push(`${s.name} quer ${quer.toFixed(1)} bei ${o.x.toFixed(0)}/${o.z.toFixed(0)}: ${(y - vor).toFixed(2)}`); vor = y; } else vor = null;
      }
    }
  }
  expect(fehler).toEqual([]);
});
