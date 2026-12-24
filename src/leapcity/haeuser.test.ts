import { describe, expect, it } from 'vitest';
import { PLAENE } from './bauplaene';
import { Bau } from './innenbau';
import { hausBauen } from './haeuser3d';
import { hausrat } from './hausrat3d';
import { LICHTER, RAUMZAHL } from './innenstoff';
import { moebelForm } from './moebel3d';
import { MOEBEL, raumBei, zimmerIn } from './raeume';

const MESSEN = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['MESSEN'];
/** Was erst mit den Abgüssen kommt (`gipse` in `innen3d.ts`). */
const GIPS = ['bacchus', 'athene', 'merkur', 'diana', 'muse', 'bueste', 'goethebueste', 'schillerbueste'];
describe('Die fünf Häuser als Bild', () => {
  it.each(PLAENE.map((p) => [p.raum] as const))('passen in den Werkstoff und auf ein iPad: %s', (raum) => {
    const b = new Bau(); const g = hausBauen(b, raum); if (MESSEN && raum === 'atrium') { const z: Record<string, number> = {}; for (const m of MOEBEL) if (raumBei(m.x, m.z) === raum) { const c = new Bau(); hausrat(c, { stueck: m.stueck, b: m.b, t: m.t, h: m.y1 - m.y0, nr: 1 }); if (!c.leer) z[m.stueck] = (z[m.stueck] ?? 0) + c.fertig().index!.count / 3; } console.log(Object.entries(z).sort((p, q) => q[1] - p[1]).slice(0, 12).map((q) => q.join(' ')).join(', ')); }
    const dreiecke = b.fertig().index!.count / 3;
    if (MESSEN) console.log(raum, 'Lichter', g.licht.length, 'Dreiecke', dreiecke, 'Zimmer', zimmerIn(raum).length);
    expect(g.licht.length).toBeLessThanOrEqual(LICHTER); expect(zimmerIn(raum).length).toBeLessThan(RAUMZAHL); expect(dreiecke).toBeLessThan(420000);
    for (const l of g.licht) for (const v of [l.x, l.y, l.z, l.tag, l.nacht]) expect(Number.isFinite(v)).toBe(true);
    // Jedes Zimmer hat Licht, bei Tag und bei Nacht.
    zimmerIn(raum).forEach((q, i) => { const l = g.licht.filter((r) => r.raum === 10 + i); expect(l.some((r) => r.tag > 0), `${q.name} bei Tag`).toBe(true); expect(l.some((r) => r.tag < 0), `${q.name} bei Nacht`).toBe(true); });
  });
  it('kennen jedes Möbelstück aus dem Grundriss', () => {
    const fehlt = new Set<string>();
    for (const m of MOEBEL) { const r = raumBei(m.x, m.z); if (r === 'saal' || r === 'goethe' || GIPS.includes(m.stueck)) continue; const b = new Bau(); if (hausrat(b, { stueck: m.stueck, b: m.b, t: m.t, h: m.y1 - m.y0, nr: 1 })) { if (b.leer) fehlt.add(m.stueck); continue; } if (!moebelForm(m.stueck, m.b, m.t, m.y1 - m.y0, 1)) fehlt.add(m.stueck); }
    expect([...fehlt]).toEqual([]);
  });
});
