import { describe, expect, it } from 'vitest';
import { AB_LEVEL, auftragFuer, auftragsart, durchStift, ideallinie, treffer } from './auftrag';
import { genauigkeit, schneiden, seite } from './geometrie';
import { FORMEN_PRO_LEVEL, neuesLevel, naechsteForm, schneidenAn } from './logik';

/** Alle Formen samt Auftrag aus Level 1 bis 30. */
function alle() {
  const liste = [];
  for (let level = 1; level <= 30; level++) {
    let z = neuesLevel(level);
    for (let i = 0; i < FORMEN_PRO_LEVEL; i++) {
      liste.push({ level, i, z });
      z = naechsteForm(schneidenAn(z, { x: -60, y: 0 }, { x: 60, y: 0 }));
    }
  }
  return liste;
}

describe('Aufträge', () => {
  it('beginnt mit lauter Hälften und zeigt jede neue Art im Level, in dem sie aufgeht', () => {
    for (let i = 0; i < FORMEN_PRO_LEVEL; i++) expect(auftragsart(1, i)).toBe('haelfte');
    for (const [art, level] of Object.entries(AB_LEVEL)) {
      if (level === 1) continue;
      expect(auftragsart(level, 1)).toBe(art);
      for (let l = 1; l < level; l++) for (let i = 0; i < FORMEN_PRO_LEVEL; i++) expect(auftragsart(l, i)).not.toBe(art);
    }
  });

  it('ist bei gleichem Level überall derselbe (Duell)', () => {
    const z = neuesLevel(9);
    expect(auftragFuer(9, 0, z.form)).toEqual(z.auftrag);
  });

  it('setzt den Stift immer ins Innere der Form', () => {
    for (const { z } of alle()) {
      const s = z.auftrag.stift;
      if (!s) continue;
      const seiten = z.form.map((p, i) => Math.sign(seite(s, p, z.form[(i + 1) % z.form.length]!)));
      expect(new Set(seiten).size).toBe(1);
    }
  });

  it('lässt jede Form perfekt schneiden, in welche Richtung man auch wischt', () => {
    // Beweist beides: Die Aufgabe ist lösbar, und die gezeigte Ideallinie stimmt.
    for (const { z, level, i } of alle()) {
      for (const grad of [0, 50, 115]) {
        const w = (grad * Math.PI) / 180;
        const wisch = durchStift(z.auftrag, { x: -30 * Math.cos(w), y: 9 - 30 * Math.sin(w) }, { x: 30 * Math.cos(w), y: 9 + 30 * Math.sin(w) });
        const g = ideallinie(z.form, z.auftrag, wisch.a, wisch.b);
        expect(g, `Level ${level}, Form ${i}`).not.toBeNull();
        const { links, rechts } = schneiden(z.form, g!.a, g!.b);
        expect(treffer(links, rechts, z.auftrag.anteil), `Level ${level}, Form ${i}`).toBeGreaterThan(99.5);
      }
    }
  });

  it('rechnet bei der Hälfte wie bisher', () => {
    const { links, rechts } = schneiden(neuesLevel(4).form, { x: -50, y: 7 }, { x: 50, y: -3 });
    expect(treffer(links, rechts, 0.5)).toBeCloseTo(genauigkeit(links, rechts), 6);
  });

  it('gibt für einen Schnitt daneben auch beim Viertel nichts', () => {
    const { links, rechts } = schneiden(neuesLevel(1).form, { x: -50, y: 90 }, { x: 50, y: 90 });
    expect(treffer(links, rechts, 0.25)).toBe(0);
  });

  it('macht den stumpfen Schnitt durch die Mitte wertlos, sobald Aufträge dazukommen', () => {
    const schnitt = (von: number, bis: number) => {
      const punkte = alle().filter((x) => x.level >= von && x.level <= bis)
        .map(({ z }) => schneidenAn(z, { x: -60, y: 0 }, { x: 60, y: 0 }).schnitt!.punkte);
      return punkte.reduce((s, p) => s + p, 0) / punkte.length;
    };
    // Vorher brachte er in jedem Level rund 76.
    expect(schnitt(7, 30)).toBeLessThan(40);
  });
});
