import { describe, expect, it } from 'vitest';
import { mitte, spielen } from './bot';
import { ANBAU, BREITE, ETAPPE_LAENGE, FAKTOR_MAX, JOKER_MAX, MIN_BREITE, TOLERANZ, absetzen, anbauMoeglich, anbauen, artFuer, hoehe, laufendes, neuerTurm, takt, tempoFuer, verlangsamen, versatz } from './logik';
import type { Meldung, Turm } from './logik';

const nichts = () => undefined;
/** Setzt mit genau diesem Abstand zur Mitte ab. */
function setze(t: Turm, ab: number, melde: (m: Meldung) => void = nichts) {
  const nr = t.stock.length;
  const m = mitte(nr);
  const vorzeichen = Math.sign((versatz(nr, m + 0.01).dx || versatz(nr, m + 0.01).dz));
  t.weg = m;
  const lies = () => { const v = versatz(nr, t.weg); return v.dx || v.dz; };
  while (Math.abs(lies()) < Math.abs(ab)) t.weg += 0.0005 * (Math.sign(ab) === vorzeichen ? 1 : -1);
  absetzen(t, melde);
}
const flaeche = (s: { b: number; t: number }) => s.b * s.t;

describe('Absetzen', () => {
  it('nimmt einem genau gesetzten Stockwerk nichts weg und rückt es gerade', () => {
    const t = neuerTurm();
    setze(t, TOLERANZ * 0.8);
    expect(t.stock[1]).toEqual({ x: 0, z: 0, b: BREITE, t: BREITE });
    expect(t.punkte).toBe(20);
  });

  it('schneidet ab, was übersteht, und nichts geht verloren', () => {
    for (let nr = 1; nr <= 70; nr++) {
      const t = neuerTurm();
      while (t.stock.length < nr) t.stock.push({ x: 0.3, z: -0.2, b: 2, t: 2.4 });
      const vorher = t.stock[nr - 1]!;
      const m: Meldung[] = [];
      setze(t, 0.7, (x) => m.push(x));
      const g = m[0]!;
      if (g.art !== 'gesetzt') throw new Error(`Stockwerk ${nr} fiel`);
      const neu = t.stock[nr]!;
      expect(flaeche(neu) + g.reste.reduce((s, r) => s + flaeche(r), 0)).toBeCloseTo(flaeche(vorher), 6);
      // Das neue Stockwerk ragt nirgends über das alte hinaus.
      expect(Math.abs(neu.x - vorher.x) + neu.b / 2).toBeLessThanOrEqual(vorher.b / 2 + 1e-9);
      expect(Math.abs(neu.z - vorher.z) + neu.t / 2).toBeLessThanOrEqual(vorher.t / 2 + 1e-9);
      expect(g.reste).toHaveLength(artFuer(nr) === 'schraeg' ? 2 : 1);
    }
  });

  it('beendet die Runde, wenn es daneben fällt, und zählt danach nichts mehr', () => {
    const t = neuerTurm();
    setze(t, BREITE - MIN_BREITE / 2);
    expect(t.vorbei).toBe(true);
    expect(absetzen(t, nichts)).toBe(false);
    expect(t.punkte).toBe(0);
  });

  it('lässt auch einen Splitter stehen, wenn er genau sitzt', () => {
    const t = neuerTurm();
    t.stock[0] = { x: 0, z: 0, b: MIN_BREITE, t: MIN_BREITE };
    setze(t, 0.05);
    expect(t.vorbei).toBe(false);
  });
});

describe('Serie, Joker, Etappe', () => {
  it('steigert den Faktor bis zur Grenze und fängt nach einem Schnitt neu an', () => {
    const t = neuerTurm();
    for (let i = 0; i < 7; i++) setze(t, 0);
    expect(t.punkte).toBe(70 + 10 * (1 + 2 + 3 + 4 + 5 + 5 + 5));
    setze(t, 0.5);
    expect(t.serie).toBe(0);
    expect(t.besteSerie).toBe(7);
    expect(FAKTOR_MAX).toBe(5);
  });

  it('schenkt für je drei genaue einen Joker, aber nie mehr als drei', () => {
    const t = neuerTurm();
    for (let i = 0; i < 3; i++) setze(t, 0);
    expect(t.joker).toBe(2);
    for (let i = 0; i < 9; i++) setze(t, 0);
    expect(t.joker).toBe(JOKER_MAX);
  });

  it('meldet die neue Etappe mit Prämie', () => {
    const t = neuerTurm();
    const m: Meldung[] = [];
    for (let i = 0; i < ETAPPE_LAENGE; i++) setze(t, 0, (x) => m.push(x));
    expect(m.filter((x) => x.art === 'etappe')).toEqual([{ art: 'etappe', etappe: 2, punkte: 50 }]);
  });

  it('baut an, aber nur, wenn es etwas bringt', () => {
    const t = neuerTurm();
    expect(anbauMoeglich(t)).toBe(false);
    setze(t, 1);
    const vorher = t.stock[1]!;
    expect(anbauen(t)).toBe(true);
    expect(Math.min(t.stock[1]!.b, t.stock[1]!.t)).toBeCloseTo(Math.min(BREITE, Math.min(vorher.b, vorher.t) + ANBAU));
    expect(laufendes(t).b).toBe(t.stock[1]!.b);
    expect(anbauen(t)).toBe(false);
  });

  it('halbiert mit der Zeitlupe das Tempo für vier Stockwerke', () => {
    const t = neuerTurm();
    verlangsamen(t);
    takt(t, 1);
    expect(t.weg).toBeCloseTo(tempoFuer(1) / 2);
    for (let i = 0; i < 4; i++) setze(t, 0);
    expect(t.zeitlupe).toBe(0);
  });
});

describe('Bewegung', () => {
  it('zieht bei jedem Stockwerk über die Mitte, und das nicht sofort', () => {
    for (let nr = 1; nr <= 150; nr++) {
      const m = mitte(nr);
      expect(m / tempoFuer(nr), `Stockwerk ${nr}`).toBeGreaterThan(0.35);
      expect(m / tempoFuer(nr), `Stockwerk ${nr}`).toBeLessThan(2.2);
      const v = versatz(nr, m);
      expect(Math.hypot(v.dx, v.dz)).toBeLessThan(0.01);
    }
  });

  it('läuft bei 30 und 120 Bildern je Sekunde gleich', () => {
    const [a, b] = [neuerTurm(), neuerTurm()];
    for (let i = 0; i < 60; i++) takt(a, 1 / 30);
    for (let i = 0; i < 240; i++) takt(b, 1 / 120);
    expect(laufendes(a).x).toBeCloseTo(laufendes(b).x, 6);
  });
});

describe('Testspieler', () => {
  const median = (streuung: number, joker: 'nie' | 'klug' | 'sofort' = 'klug') =>
    Array.from({ length: 60 }, (_, i) => hoehe(spielen(i + 1, streuung, joker))).sort((a, b) => a - b)[30]!;

  it('kommt ohne Fehler beliebig hoch', () => {
    expect(hoehe(spielen(1, 0))).toBe(200);
  });

  it('auch wer 110 Millisekunden danebenliegt, baut ein ordentliches Stück, aber nicht endlos', () => {
    expect(median(0.11)).toBeGreaterThanOrEqual(ETAPPE_LAENGE);
    expect(median(0.11)).toBeLessThan(40);
  });

  it('Genauigkeit entscheidet', () => {
    expect(median(0.05)).toBeGreaterThan(median(0.09) * 1.5);
  });

  it('ein klug eingesetzter Joker bringt mehr als keiner und mehr als ein sofort verbrauchter', () => {
    expect(median(0.06)).toBeGreaterThan(median(0.06, 'nie') * 1.25);
    expect(median(0.06)).toBeGreaterThan(median(0.06, 'sofort'));
  });
});
