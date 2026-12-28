import { describe, expect, it } from 'vitest';
import { auftragTakt, laufAnfang } from './auftrag';
import { heldAmStart, type Held } from './bewegung';
import { parcoursLauf } from './bot';
import { PARCOURS } from './parkour';
import { KLASSISCH, LAUF_FRIST, TORE_MAX, rennauftragGegen, rennlohn, setzbar, startplatz, vorn } from './rennen';
import { dingeNah } from './dinge';

describe('Rennen gegen Freunde', () => {
  for (const p of PARCOURS) it(`${p.name}: beide Startplätze führen ohne Federsohlen ins Ziel, und Stil lohnt sich`, () => {
    for (const seite of [-1, 1]) {
      const o = startplatz(p.id, seite); expect(dingeNah(o.x, o.z, 0.3).filter((d) => d.y1 > o.y + 0.4 && d.y0 < o.y + 1.5 && Math.hypot(d.x - o.x, d.z - o.z) < 0.6)).toEqual([]);
      const stil = parcoursLauf(p, true, KLASSISCH, o); const ohne = parcoursLauf(p, false, KLASSISCH, o);
      expect(stil.tore).toBe(p.tore.length); expect(stil.zeit).toBeLessThan(ohne.zeit); expect(stil.zeit).toBeGreaterThan(8); expect(ohne.zeit).toBeLessThan(40);
    }
    expect(p.tore.length).toBeLessThanOrEqual(TORE_MAX);
  });
  it('läuft als Auftrag von der Linie bis ins Ziel', () => {
    const p = PARCOURS[0]!; let l = { ...laufAnfang(rennauftragGegen(p.id, 'Max')), aktiv: true }; let ende = '';
    parcoursLauf(p, true, KLASSISCH, startplatz(p.id, 1), (h: Held) => { if (ende) return; const a = auftragTakt(l, h, {}, 1 / 60); l = a.l as typeof l; if (a.meldung === 'geschafft') ende = 'da'; });
    expect(ende).toBe('da'); expect(LAUF_FRIST).toBeLessThan(150);
  });
  it('weiß, wer vorn liegt', () => {
    const p = PARCOURS[0]!; const o = startplatz(p.id, 1); const w = startplatz(p.id, -1); const h = heldAmStart(p.tore[1]!);
    expect(vorn(p.id, { tore: 0, ort: o }, { tore: 0, ort: w })).toBe('gleich'); expect(vorn(p.id, { tore: 2, ort: h }, { tore: 1, ort: h })).toBe('ich'); expect(vorn(p.id, { tore: 0, ort: o }, { tore: 0, ort: p.tore[0]! })).toBe('er');
  });
  it('nimmt niemandem mehr, als er hat', () => {
    expect(rennlohn({ sieg: false, einsatz: 50, ich: 20 }, 12)).toEqual({ xp: 25, taler: -12 }); expect(rennlohn({ sieg: true, einsatz: 50, ich: 20 }, 0).taler).toBe(55);
    expect(rennlohn({ sieg: null, einsatz: 20, ich: 20 }, 99).taler).toBe(0); expect(rennlohn({ sieg: false, einsatz: 0, ich: null }, 99)).toEqual({ xp: 0, taler: -0 }); expect(setzbar(25)).toEqual([0, 20]);
  });
});
