import { describe, expect, it } from 'vitest';
import { FELS, VERDECKT, loesen, nachbarnVon, oeffnen, schliessen } from './loeser';
import { HERZEN, fehlen, gesamt, neuerZustand, planFuer, punkte, raetselFuer, tippGeben, tippText, ziehen } from './logik';
import type { Zustand } from './logik';

const LEVEL = 45;
const alle = Array.from({ length: LEVEL }, (_, i) => raetselFuer(i + 1));

/** Spielt nur nach den Schlüssen des Lösers, mit den echten Zügen des Spiels. */
function durchspielen(z: Zustand): Zustand {
  for (let k = 0; k < 200 && z.phase === 'spielt'; k++) {
    const s = schliessen(z.raetsel.feld, z.nb, z.wissen);
    if (!s) break;
    for (const i of s.kristall) z = ziehen(z, i, 'bergen');
    for (const i of s.leer) if (z.wissen[i] === VERDECKT) z = ziehen(z, i, 'graben');
  }
  return z;
}

describe('Jedes Level', () => {
  it('geht ohne Raten und ohne Herzverlust auf', () => {
    for (const r of alle) {
      const z = durchspielen(neuerZustand(r.level, r));
      expect(z.phase, `Level ${r.level}`).toBe('gewonnen');
      expect(z.herzen).toBe(HERZEN);
      expect(z.geborgen).toBe(gesamt(z));
    }
  });

  it('ist so schwer wie geplant', () => {
    for (const r of alle) {
      const p = planFuer(r.level);
      expect(r.stufe, `Level ${r.level}`).toBeLessThanOrEqual(p.bis);
      expect(r.feld.werte.filter((w) => w > 0)).toHaveLength(p.kristalle);
    }
    // In den späten Leveln reicht eine Zahl allein fast nie.
    expect(alle.slice(5).filter((r) => r.stufe >= 2).length).toBeGreaterThanOrEqual(LEVEL - 7);
    for (const r of alle.slice(15)) expect(r.schwer + (r.stufe === 3 ? 4 : 0), `Level ${r.level}`).toBeGreaterThanOrEqual(7);
  });

  it('ist bei gleicher Nummer dasselbe', () => {
    expect(raetselFuer(12)).toEqual(alle[11]);
  });

  it('beginnt mit einer offenen Fläche, aber nie mit dem halben Feld', () => {
    for (const r of alle) {
      const offen = neuerZustand(r.level, r).wissen.filter((w) => w === 0).length;
      expect(offen, `Level ${r.level}`).toBeGreaterThanOrEqual(4);
      expect(offen).toBeLessThan(r.feld.werte.length * 0.4);
    }
  });
});

describe('Der Löser', () => {
  // Zweite, bewusst einfache Fassung: alle Belegungen der verdeckten Felder, ohne jede Abkürzung.
  it('behauptet nie etwas, das nicht in jeder möglichen Belegung stimmt', () => {
    let geprueft = 0;
    for (const r of alle.slice(0, 14)) {
      const { feld } = r;
      const nb = nachbarnVon(feld);
      const wissen = feld.werte.map(() => VERDECKT);
      oeffnen(feld, nb, wissen, r.start);
      const max = feld.riesen ? 2 : 1;
      for (;;) {
        const s = schliessen(feld, nb, wissen);
        if (!s) break;
        const zahlen = feld.werte.map((_, i) => i).filter((i) => wissen[i] === 0 && !feld.nebel[i]);
        const zellen = [...new Set(zahlen.flatMap((i) => nb[i]!.filter((j) => wissen[j] === VERDECKT)))];
        if (!s.rest && zellen.length <= (max === 2 ? 9 : 14)) {
          geprueft++;
          const soll = zahlen.map((i) => nb[i]!.reduce((q, j) => q + feld.werte[j]!, 0));
          const basis = max + 1;
          for (let k = 0; k < basis ** zellen.length; k++) {
            const b = new Map(zellen.map((c, i) => [c, Math.floor(k / basis ** i) % basis]));
            const passt = zahlen.every((i, n) => nb[i]!.reduce((q, j) => q + (b.get(j) ?? wissen[j]!), 0) === soll[n]);
            if (!passt) continue;
            if (s.leer.some((i) => b.get(i) !== 0) || s.kristall.some((i) => !b.get(i))) throw new Error(`Level ${r.level}: falscher Schluss`);
          }
        }
        for (const i of s.kristall) wissen[i] = feld.werte[i]!;
        for (const i of s.leer) oeffnen(feld, nb, wissen, i);
      }
    }
    expect(geprueft).toBeGreaterThan(40);
  });

  it('gibt auf, wo man raten müsste', () => {
    // Zwei verdeckte Felder, ein Kristall, und nichts unterscheidet sie.
    const feld = { breite: 2, hoehe: 3, werte: [0, 0, 0, 0, 1, 0], nebel: Array(6).fill(false), riesen: false };
    expect(loesen(feld, 0)).toBeNull();
  });
});

describe('Züge', () => {
  const r = alle[9]!;
  const w = r.feld.werte;
  const z0 = neuerZustand(10, r);
  const kristall = w.findIndex((x) => x > 0);
  const leer = w.findIndex((x, i) => x === 0 && z0.wissen[i] === VERDECKT);

  it('Bergen auf einem Kristall bringt Punkte, Graben zerbricht ihn', () => {
    const gut = ziehen(z0, kristall, 'bergen');
    expect([gut.herzen, gut.geborgen, fehlen(gut)]).toEqual([3, 1, gesamt(z0) - 1]);
    expect(punkte(gut)).toBeGreaterThan(0);
    const schlecht = ziehen(z0, kristall, 'graben');
    expect([schlecht.herzen, schlecht.geborgen, punkte(schlecht)]).toEqual([2, 0, 0]);
    // Man weiß danach trotzdem, was dort lag.
    expect(schlecht.wissen[kristall]).toBe(w[kristall]);
  });

  it('Bergen auf einem leeren Feld kostet ein Herz und deckt es auf', () => {
    const z = ziehen(z0, leer, 'bergen');
    expect([z.herzen, z.wissen[leer], z.zug.art]).toEqual([2, 0, 'nichts']);
  });

  it('nach drei Fehlern ist Schluss', () => {
    let z = z0;
    for (const i of w.map((x, k) => (x > 0 ? k : -1)).filter((k) => k >= 0).slice(0, 3)) z = ziehen(z, i, 'graben');
    expect(z.phase).toBe('verloren');
    expect(ziehen(z, leer, 'graben')).toBe(z);
  });

  it('Felsen und offene Felder kosten nie etwas', () => {
    for (const [i, x] of w.entries()) if (x === FELS || z0.wissen[i] !== VERDECKT) {
      expect(ziehen(z0, i, 'graben').herzen).toBe(3);
      expect(ziehen(z0, i, 'bergen').herzen).toBe(3);
    }
  });

  it('eine erledigte Zahl räumt ringsum auf, eine offene nicht', () => {
    let geraeumt = 0;
    for (const i of w.map((_, k) => k).filter((k) => z0.wissen[k] === 0 && !r.feld.nebel[k])) {
      let z = z0;
      const verdeckt = z0.nb[i]!.filter((j) => z0.wissen[j] === VERDECKT);
      if (verdeckt.some((j) => w[j]! > 0)) expect(ziehen(z, i, 'graben')).toBe(z);
      for (const j of verdeckt) if (w[j]! > 0) z = ziehen(z, j, 'bergen');
      const danach = ziehen(z, i, 'graben');
      if (danach !== z) {
        geraeumt++;
        expect(danach.nb[i]!.every((j) => danach.wissen[j] !== VERDECKT)).toBe(true);
        expect(danach.herzen).toBe(3);
      }
    }
    expect(geraeumt).toBeGreaterThan(0);
  });

  it('ein Tipp zählt einmal, bis man zieht, und hat immer einen Satz', () => {
    const t = tippGeben(z0);
    expect(tippGeben(t).tipps).toBe(1);
    expect(tippText(t, t.tipp!).length).toBeGreaterThan(20);
    expect(ziehen(t, leer, 'graben').tipp).toBeNull();
  });

  it('bleibt unter 1500 Punkten, und spätere Level bringen mehr', () => {
    const p = alle.map((x) => punkte(durchspielen(neuerZustand(x.level, x))));
    expect(Math.max(...p)).toBeLessThan(1500);
    expect(p[29]!).toBeGreaterThan(p[0]! + 200);
  });
});
