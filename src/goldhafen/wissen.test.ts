import { describe, expect, it } from 'vitest';
import { botSpielt } from './bot';
import { ableiten, kaufPreis, leeresAbgeleitet, neueWelt, takt, verkaufPreis } from './logik';
import { auspacken, einpacken } from './stand';
import { WAREN, ZEITEN } from './waren';
import { LOHN, SEITEN, antworten, buchTakt, gemischt, seitenVon } from './wissen';

describe('Jules Buch', () => {
  it('hat nur Seiten, die auf ein Handy passen, und Fragen mit drei verschiedenen Antworten', () => {
    expect(new Set(SEITEN.map((q) => q.id)).size).toBe(SEITEN.length);
    for (const q of SEITEN) {
      expect(q.titel.length, q.id).toBeLessThan(36); expect(q.text.length, q.id).toBeLessThan(290); expect(q.frage.length, q.id).toBeLessThan(75);
      expect(new Set(q.antworten).size, q.id).toBe(3); for (const t of q.antworten) expect(t.length, q.id).toBeLessThan(56);
      expect([...gemischt(q)].sort()).toEqual([...q.antworten].sort());
    }
    // Die richtige Antwort steht nicht immer an derselben Stelle.
    expect(new Set(SEITEN.map((q) => gemischt(q).indexOf(q.antworten[0]))).size).toBe(3);
  });
  it('schlägt sich beim Spielen ganz von selbst auf', () => {
    // Nachgesehen wird seltener als im Spiel: Es genügt, dass jede Seite irgendwann dran ist.
    const offen = new Set<string>();
    let n = 0;
    botSpielt(320, undefined, (w) => { if (n++ % 6) return; w.buchZeit = 0; const q = buchTakt(w, 1); if (q) offen.add(q.id); }, 2);
    expect(seitenVon(neueWelt(1)).filter((q) => !offen.has(q.id)).map((q) => q.id)).toEqual([]);
  });
  it('gibt für die richtige Antwort genau einmal Gold und bestraft die falsche nicht', () => {
    const w = neueWelt(1); const q = SEITEN[0]!; const g = w.gold;
    expect(antworten(w, q.id, q.antworten[0])).toBe(false);
    w.buch.push(q.id);
    expect(antworten(w, q.id, q.antworten[1])).toBe(false); expect(w.gold).toBe(g);
    expect(antworten(w, q.id, q.antworten[0])).toBe(true); antworten(w, q.id, q.antworten[0]);
    expect(w.gold).toBe(g + LOHN);
    const neu = auspacken(JSON.parse(JSON.stringify(einpacken(w, 1))))!;
    expect(neu.buch).toEqual([q.id]); expect(neu.gewusst).toEqual([q.id]);
  });
});

describe('Angebot und Nachfrage', () => {
  it('drückt den Preis, wenn man immer dasselbe verkauft, und erholt sich danach', () => {
    const w = neueWelt(1); const a = ableiten(w, leeresAbgeleitet());
    const zuerst = verkaufPreis(w, 'tuch');
    w.regeln.tuch = { art: 'verkauf', grenze: 0 };
    for (let i = 0; i < 6000; i++) { w.lager[0]!.tuch = 60; takt(w, a, 0.2); }
    expect(verkaufPreis(w, 'tuch')).toBeLessThan(zuerst * 0.85);
    delete w.regeln.tuch;
    for (let i = 0; i < 6000; i++) takt(w, a, 0.2);
    expect(verkaufPreis(w, 'tuch')).toBe(zuerst);
  });
  it('macht auch mit Mode und schwankendem Kurs nie den Einkauf billiger als den Verkauf', () => {
    // Heute einkaufen, wenn der Hafencoin tief steht, und verkaufen, wenn er hoch steht: Auch das darf kein Goldesel sein.
    const w = neueWelt(1);
    for (const e of ZEITEN) for (const k of WAREN) {
      w.epoche = e; let [hoch, tief] = [0, Infinity];
      for (w.zeit = 0; w.zeit < 900; w.zeit += 5) { w.markt[k] = 1; hoch = Math.max(hoch, verkaufPreis(w, k)); tief = Math.min(tief, kaufPreis(w, k)); }
      expect(hoch, `${e} ${k}`).toBeLessThanOrEqual(tief);
    }
  });
  it('lässt niemanden im Kreis Gold drucken', () => {
    const w = neueWelt(1);
    for (const k of WAREN) { w.markt[k] = 1.5; const teuer = verkaufPreis(w, k); w.markt[k] = 1; expect(teuer, k).toBeLessThanOrEqual(kaufPreis(w, k)); }
  });
});
