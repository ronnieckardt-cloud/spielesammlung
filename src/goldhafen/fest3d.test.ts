import { expect, it } from 'vitest';
import { MODELLE, modellBauen } from './modelle3d';
import { EPOCHEN, type Epoche } from './waren';

// Ein Viereck, dessen erste und letzte Ecke zusammenfallen, hat keine Normale: Es wird schwarz. So sahen Karusselldach und Sternenlicht erst aus.
it('hat an jeder Fläche der Festplätze eine Lichtrichtung', () => {
  for (const m of ['festmitte', 'wimpel', 'wal'] as const) for (let e = 0; e < EPOCHEN.length; e++) {
    expect(MODELLE).toContain(m);
    const n = modellBauen(m, e as Epoche).attributes['normal']!;
    let leer = 0; for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.5)) leer++;
    expect(leer, `${m} ${e}`).toBe(0);
  }
});
