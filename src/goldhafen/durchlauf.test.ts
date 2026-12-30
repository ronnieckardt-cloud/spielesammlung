import { describe, expect, it } from 'vitest';
import { alleAufgaben, aufgabe, wohin } from './aufgaben';
import { botSpielt, wieWeit } from './bot';
import { einwohner, freigeschaltet } from './logik';
import { bilanz, ratschlag } from './rat';

/** Ein ganzes Spiel vom ersten Strohdach bis zu den Sternen: auf Gemütlich, und auf Normal mit Nachsehen in jeder Minute. Stürmisch steht nebenan, damit beide zugleich laufen. */
describe('Durchlauf', () => {
  it('spielt sich mit dem Testspieler ganz durch', () => {
    const { w, zeiten, pleite } = botSpielt(240, undefined, undefined, 0);
    expect(wieWeit(w)).toContain('fertig');
    expect(w.epoche).toBe(4);
    expect(zeiten).toHaveLength(alleAufgaben(0));
    // Die ersten Schritte gehen schnell, das Ganze trägt über mehrere Abende.
    expect(zeiten[4]!.minute).toBeLessThan(6);
    // Keine Aufgabe zieht sich ewig.
    zeiten.forEach((z, i) => expect(z.minute - (zeiten[i - 1]?.minute ?? 0), z.titel).toBeLessThan(26));
    expect(w.zeit / 60).toBeGreaterThan(60);
    expect(pleite).toBeLessThan(2);
    expect(einwohner(w)).toBeGreaterThan(200);
  });
  it('verlangt nie etwas, das es noch nicht gibt', () => {
    // Beim Durchspielen muss jedes Gebäude, das eine Aufgabe will, in dem Augenblick auch gebaut werden dürfen.
    let r = botSpielt(1);
    const gesehen = new Set<string>();
    for (let i = 0; i < 220 && !r.w.fertig; i++) {
      const q = aufgabe(r.w);
      if (q && !gesehen.has(q.titel)) { gesehen.add(q.titel); if (q.bau) expect(freigeschaltet(r.w, q.bau), q.titel).toBe(true); }
      // Der Knopf unter der Aufgabe führt immer irgendwohin, und dort darf man auch bauen.
      const ziel = wohin(r.w, r.a);
      if (q) expect(ziel, q.titel).not.toBeNull();
      if (ziel?.bau) expect(freigeschaltet(r.w, ziel.bau), `${q!.titel}: ${ziel.bau}`).toBe(true);
      const rat = ratschlag(r.w, r.a);
      if (rat?.bau) expect(freigeschaltet(r.w, rat.bau), rat.sagt).toBe(true);
      expect(Object.values(bilanz(r.w, r.a, 0)).every(Number.isFinite)).toBe(true);
      r = botSpielt(1, r.w);
    }
    expect(r.w.fertig).toBe(true);
  });
});
