import { describe, expect, it } from 'vitest';
import { anzahl, bit, kandidaten, loesen } from './loeser';
import { HERZEN, eintragen, fehlerWeg, neuerZustand, notieren, punkte, tippGeben, tippSuchen, tippText } from './logik';
import type { Zustand } from './logik';
import { haengtZusammen, kaesten, planFuerLevel, raetselErzeugen } from './raetsel';
import type { Raetsel } from './raetsel';

const LEVEL = Array.from({ length: 60 }, (_, i) => i + 1);
const alle = LEVEL.map(raetselErzeugen);

/** Zählt Lösungen durch bloßes Ausprobieren, mit eigenen Regeln statt denen des Lösers. */
function loesungen(r: Raetsel, grenze = 2): number {
  const { n } = r;
  const w = [...r.vorgabe];
  const passt = (i: number, v: number) => {
    const [x, y] = [i % n, Math.floor(i / n)];
    if (r.rund[i] && v % 2) return false;
    for (let j = 0; j < n * n; j++) {
      if (w[j] !== v || j === i) continue;
      const [a, b] = [j % n, Math.floor(j / n)];
      if (a === x || b === y || r.gebiete[j] === r.gebiete[i]) return false;
      if (r.art === 'diagonal' && ((x === y && a === b) || (x + y === n - 1 && a + b === n - 1))) return false;
    }
    return true;
  };
  let k = 0;
  const suchen = () => {
    let feld = -1;
    let moeglich: number[] = [];
    for (let i = 0; i < n * n; i++) {
      if (w[i]) continue;
      const m = Array.from({ length: n }, (_, v) => v + 1).filter((v) => passt(i, v));
      if (feld < 0 || m.length < moeglich.length) [feld, moeglich] = [i, m];
    }
    if (feld < 0) return void k++;
    for (const v of moeglich) {
      w[feld] = v;
      suchen();
      w[feld] = 0;
      if (k >= grenze) return;
    }
  };
  suchen();
  return k;
}

describe('Rätsel', () => {
  it('haben genau eine Lösung', () => {
    for (const r of alle) expect(loesungen(r), `Level ${r.level}`).toBe(1);
  });

  it('gehen ohne Raten auf, und zwar in die gespeicherte Lösung', () => {
    for (const r of alle) {
      const w = loesen(r.netz, r.vorgabe, r.technik);
      expect(w.geloest, `Level ${r.level}`).toBe(true);
      expect(w.werte).toEqual(r.loesung);
    }
  });

  it('sind bei gleicher Nummer immer gleich', () => {
    for (const l of [1, 7, 14, 20]) expect(raetselErzeugen(l)).toEqual(alle[l - 1]);
  });

  it('werden schwerer: Spätere Level lassen sich mit einfachen Schlüssen meist nicht mehr lösen', () => {
    const leicht = (r: Raetsel, t: 1 | 2) => loesen(r.netz, r.vorgabe, t).geloest;
    expect(alle.slice(0, 1).concat(alle[2]!).every((r) => leicht(r, 1))).toBe(true);
    const spaet = alle.slice(10);
    expect(spaet.filter((r) => !leicht(r, 2)).length / spaet.length).toBeGreaterThan(0.6);
  });

  it('haben zusammenhängende Gebiete, beim Puzzle wirklich krumme', () => {
    for (const r of alle) {
      for (let g = 0; g < r.n; g++) expect(haengtZusammen(r.gebiete, g, r.n)).toBe(true);
      const gleich = r.gebiete.filter((g, i) => g === kaesten(r.n)[i]).length;
      if (r.art === 'puzzle') expect(gleich).toBeLessThan(r.n * r.n - r.n);
      else expect(gleich).toBe(r.n * r.n);
    }
  });

  it('bringen jede Sonderregel einzeln und lassen auf runden Feldern nur gerade Zahlen zu', () => {
    expect([5, 7, 9, 10].map((l) => [planFuerLevel(l).art, planFuerLevel(l).n])).toEqual([['rund', 6], ['puzzle', 6], ['diagonal', 6], ['normal', 8]]);
    for (const r of alle.filter((x) => x.art === 'rund')) {
      expect(r.rund.filter(Boolean).length).toBeGreaterThan(3);
      r.rund.forEach((rund, i) => rund && expect(r.loesung[i]! % 2).toBe(0));
    }
  });
});

describe('Spielzüge', () => {
  const frei = (z: Zustand) => z.werte.indexOf(0);

  it('nehmen eine richtige Zahl an und räumen passende Notizen weg', () => {
    let z = neuerZustand(3);
    const i = frei(z);
    const zahl = z.raetsel.loesung[i]!;
    const j = z.raetsel.netz.sicht[i]!.find((k) => !z.werte[k])!;
    z = notieren(notieren(z, j, zahl), i, 1);
    expect(z.notizen[j]).toBe(bit(zahl));
    z = eintragen(z, i, zahl);
    expect(z.werte[i]).toBe(zahl);
    expect([z.notizen[i], z.notizen[j]]).toEqual([0, 0]);
    expect(eintragen(z, i, zahl)).toBe(z);
  });

  it('kosten ein Herz nur bei einem Denkfehler, nicht wenn die Zahl sichtbar schon dasteht', () => {
    const z = neuerZustand(8);
    const kand = kandidaten(z.raetsel.netz, z.werte);
    const i = kand.findIndex((m) => anzahl(m) > 1);
    const falsch = [1, 2, 3, 4, 5, 6].find((v) => kand[i]! & bit(v) && v !== z.raetsel.loesung[i])!;
    const klar = [1, 2, 3, 4, 5, 6].find((v) => !(kand[i]! & bit(v)))!;
    expect(eintragen(z, i, klar)).toMatchObject({ herzen: HERZEN, zug: { art: 'doppelt' } });
    expect(fehlerWeg(eintragen(z, i, klar)).zug).toMatchObject({ art: 'notiz', felder: [] });
    let v = eintragen(z, i, falsch);
    expect(v).toMatchObject({ herzen: HERZEN - 1, zug: { art: 'falsch' }, phase: 'spielt' });
    expect(v.werte[i]).toBe(0);
    v = eintragen(eintragen(v, i, falsch), i, falsch);
    expect(v.phase).toBe('verloren');
    expect(eintragen(v, i, z.raetsel.loesung[i]!)).toBe(v);
  });

  it('führen allein mit Tipps durch jedes Level, und jeder Tipp stimmt', () => {
    let schwer = 0;
    let gesamt = 0;
    for (const l of LEVEL) {
      let z = neuerZustand(l);
      while (z.phase === 'spielt') {
        const t = tippSuchen(z);
        expect(t, `Level ${l}`).not.toBeNull();
        expect(t!.zahl).toBe(z.raetsel.loesung[t!.feld]);
        expect(tippText(z, t!).length).toBeLessThan(95);
        gesamt++;
        if (t!.davor === 'schwer') schwer++;
        z = eintragen(z, t!.feld, t!.zahl);
      }
      expect(z).toMatchObject({ phase: 'gewonnen', herzen: HERZEN });
    }
    // Fast immer kann der Panda seinen Tipp auch begründen.
    expect(schwer / gesamt).toBeLessThan(0.03);
  });

  it('zählen Punkte: Tipps und Herzen kosten, der höchste Stand bleibt unter 1000', () => {
    const fertig = (l: number, mitTipp: boolean) => {
      let z = neuerZustand(l);
      if (mitTipp) z = tippGeben(z);
      z.raetsel.loesung.forEach((v, i) => (z = eintragen(z, i, v)));
      return punkte(z);
    };
    expect(fertig(12, false) - fertig(12, true)).toBe(20);
    expect(Math.max(...LEVEL.map((l) => fertig(l, false)))).toBeLessThan(1000);
    expect(punkte(neuerZustand(1))).toBe(0);
  });
});
