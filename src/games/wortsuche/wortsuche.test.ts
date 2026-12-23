import { describe, expect, it } from 'vitest';
import { RICHTUNGEN, auswahl, fertig, finden, mitLuecken, neuerZustand, planFuer, punkte, raetselFuer, strecke, tippGeben, treffer } from './logik';
import { THEMEN } from './themen';

const alle = Array.from({ length: 60 }, (_, i) => raetselFuer(i + 1));

describe('Wortschatz', () => {
  it.each(THEMEN.map((t) => [t.name, t] as const))('%s ist sauber', (_, t) => {
    const w = [...t.woerter, ...t.loesungen];
    expect(new Set(w.map((x) => x.wort)).size).toBe(w.length);
    for (const x of w) {
      expect(x.wort, x.wort).toMatch(/^[A-ZÄÖÜ]{3,9}$/);
      expect(x.frage.length, x.wort).toBeGreaterThan(5);
      expect(x.frage.length, x.wort).toBeLessThanOrEqual(42);
      // Die Frage darf das Wort nicht verraten.
      expect(x.frage.toUpperCase(), x.wort).not.toContain(x.wort);
    }
    expect(t.woerter.every((x) => x.wort.length <= 8)).toBe(true);
    // Für jede Zahl übriger Felder von 4 bis 8 gibt es genau eine Lösung.
    const l = t.loesungen.map((x) => x.wort.length);
    expect(new Set(l).size).toBe(l.length);
    expect(l).toEqual(expect.arrayContaining([4, 5, 6, 7, 8]));
  });
});

describe('Jedes Gitter', () => {
  it('hat jedes Wort genau einmal, und der Rest ergibt die Lösung', () => {
    for (const r of alle) {
      const { breite, hoehe } = r.plan;
      const belegt = new Set<number>();
      // Eigene, einfache Zählung: alle geraden Strecken lesen. Nicht die Rechnung des Erzeugers.
      const stellen = new Map<string, Set<string>>();
      for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        let t = '';
        const f: number[] = [];
        for (let a = x, b = y; a >= 0 && b >= 0 && a < breite && b < hoehe; a += dx, b += dy) {
          t += r.buchstaben[b * breite + a];
          f.push(b * breite + a);
          if (!stellen.has(t)) stellen.set(t, new Set());
          stellen.get(t)!.add([...f].sort((p, q) => p - q).join());
        }
      }
      for (const q of r.plaetze) {
        expect(q.felder.map((i) => r.buchstaben[i]).join('')).toBe(q.wort);
        expect(stellen.get(q.wort)!.size, `Level ${r.level} ${q.wort}`).toBe(1);
        q.felder.forEach((i) => belegt.add(i));
      }
      const rest = r.buchstaben.map((_, i) => i).filter((i) => !belegt.has(i));
      expect(rest).toEqual(r.rest);
      expect(rest.map((i) => r.buchstaben[i]).join('')).toBe(r.loesung.wort);
    }
  });

  it('hat genug Wörter und nutzt nur erlaubte Richtungen', () => {
    for (const r of alle) {
      expect(r.plaetze.length, `Level ${r.level}`).toBeGreaterThanOrEqual(5);
      const erlaubt = RICHTUNGEN.slice(0, r.plan.richtungen).map(String);
      for (const { felder: f } of r.plaetze) {
        const b = r.plan.breite;
        const d = [(f[1]! % b) - (f[0]! % b), Math.floor(f[1]! / b) - Math.floor(f[0]! / b)];
        expect(erlaubt).toContain(String(d));
      }
    }
  });

  it('zeigt von jeder angekündigten Richtungsart mindestens ein Wort', () => {
    for (const r of alle) {
      const b = r.plan.breite;
      const s = new Set(r.plaetze.map((q) => q.felder[1]! - q.felder[0]!));
      expect(s.size, `Level ${r.level}`).toBeGreaterThanOrEqual(Math.min(3, r.plan.richtungen));
      if (r.level >= 3) expect([...s].some((x) => ![1, b].includes(Math.abs(x))), `schräg ${r.level}`).toBe(true);
      if (r.level >= 10) expect(s.has(-1) || s.has(-b), `rückwärts ${r.level}`).toBe(true);
    }
  });

  it('nutzt in späten Leveln viele verschiedene Richtungen', () => {
    const viele = alle.slice(16).map((r) => new Set(r.plaetze.map((q) => (q.felder[1]! - q.felder[0]!))).size);
    expect(viele.reduce((a, b) => a + b) / viele.length).toBeGreaterThan(3.5);
  });

  it('ist bei gleicher Nummer dasselbe, und jedes Thema kommt je Durchgang einmal', () => {
    expect(raetselFuer(9)).toEqual(alle[8]);
    expect(new Set(alle.slice(16, 32).map((r) => r.thema.name)).size).toBe(16);
  });
});

describe('Suchen', () => {
  const r = alle[11]!;
  const p = r.plan;

  it('rastet auf acht Richtungen ein und bleibt im Gitter', () => {
    expect(auswahl(p, 0, 0.2, 0.3)).toEqual([0]);
    expect(auswahl(p, 0, 2.1, 0.4)).toEqual([0, 1, 2]);
    expect(auswahl(p, 0, 2.2, 1.8)).toEqual([0, p.breite + 1, 2 * p.breite + 2]);
    expect(auswahl(p, 0, 50, 0)).toHaveLength(p.breite);
    expect(auswahl(p, 0, -3, 0)).toEqual([0]);
  });

  it('verbindet zwei angetippte Felder nur auf einer Linie', () => {
    expect(strecke(p, 0, 3)).toEqual([0, 1, 2, 3]);
    expect(strecke(p, 2 * p.breite + 2, 0)).toEqual([2 * p.breite + 2, p.breite + 1, 0]);
    expect(strecke(p, 0, p.breite + 2)).toBeNull();
    expect(strecke(p, 4, 4)).toBeNull();
    for (const q of r.plaetze) expect(strecke(p, q.felder[0]!, q.felder.at(-1)!)).toEqual(q.felder);
  });

  it('findet Wörter in beiden Leserichtungen, jedes einmal', () => {
    let z = neuerZustand(12, r);
    r.plaetze.forEach((q, i) => {
      const f = i % 2 ? [...q.felder].reverse() : q.felder;
      expect(treffer(z, f)).toBe(i);
      expect(finden(z, f.slice(1))).toBe(z);
      z = finden(z, f);
      expect(finden(z, f)).toBe(z);
    });
    expect(fertig(z)).toBe(true);
  });

  it('Tipp: erst der Anfang, dann das ganze Wort, danach kostet er nichts mehr', () => {
    let z = tippGeben(neuerZustand(12, r), 2);
    expect(z.tipp).toEqual({ nr: 2, stufe: 1 });
    z = tippGeben(z, 2);
    expect(z.tipp?.stufe).toBe(2);
    expect(tippGeben(z, 2)).toBe(z);
    expect(finden(z, r.plaetze[2]!.felder).tipp).toBeNull();
  });

  it('schnell und ohne Tipp bringt mehr, langsam kostet nie etwas', () => {
    const loesen = (sekunden: number, tipps: number) => punkte({ ...neuerZustand(12, r), gefunden: r.plaetze.map((_, i) => i), sekunden, tipps });
    expect(loesen(30, 0)).toBeGreaterThan(loesen(90, 0));
    expect(loesen(30, 0)).toBeGreaterThan(loesen(30, 2));
    expect(loesen(5000, 99)).toBe(loesen(99999, 9999));
    for (const x of alle) expect(punkte({ ...neuerZustand(x.level, x), gefunden: x.plaetze.map((_, i) => i) })).toBeLessThan(1500);
  });

  it('Lücken lassen den Anfang stehen und verstecken immer etwas', () => {
    expect(mitLuecken('LÖWE')).toBe('L_W_');
    for (const t of THEMEN) for (const { wort } of t.woerter) {
      expect(mitLuecken(wort)[0]).toBe(wort[0]);
      expect(mitLuecken(wort)).toContain('_');
    }
  });

  it('wird stufenweise größer', () => {
    expect([1, 5, 9, 16, 30].map((l) => planFuer(l).breite * planFuer(l).hoehe)).toEqual([36, 42, 49, 56, 64]);
  });
});
