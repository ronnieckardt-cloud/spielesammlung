import { describe, expect, it } from 'vitest';
import { botSpielt } from './bot';
import { bandengroesse, landungSuchen, spritzen, ueberfallBeginnen, ueberfallTakt } from './feinde';
import { FLICKZEIT, NOT, VORWARNUNG, flicken, gefahrTakt, loeschen, naechsteNot, notFaktor, notHelfen, schwereSetzen, type NotArt } from './gefahr';
import { KARTE } from './karte';
import { ableiten, bauen, leeresAbgeleitet, mitte, neueWelt, type Abgeleitet, type Welt } from './logik';
import { BAU, WAREN } from './waren';

/** Eine Stadt, die der Testspieler auf „Gemütlich“ gebaut hat: groß genug, dass es etwas zu holen gibt. Mittlere Laune, sonst verjagen die Leute die Räuber selbst mit Eimern. */
const vorlage = botSpielt(26, undefined, undefined, 0).w;
const stadt = (schwere: 1 | 2 = 2) => { const w = structuredClone(vorlage); schwereSetzen(w, schwere); w.gold = 5000; w.moral = 50; w.lager[0]!.holz = 60; w.lager[0]!.stein = 40; const a = ableiten(w, leeresAbgeleitet()); return { w, a }; };
const laufen = (w: Welt, a: Abgeleitet, art: NotArt) => { w.not = { art, kommt: 0.01, rest: NOT[art].dauer, brennt: {} }; if (art === 'raub') ueberfallBeginnen(w, a); gefahrTakt(w, a, 0.05); };
const summe = (w: Welt) => WAREN.reduce((s, k) => s + w.lager[0]![k], 0);
const turmBauen = (w: Welt, a: Abgeleitet, x: number, y: number) => { for (let r = 0; r < 12; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (!bauen(w, a, 'wachturm', Math.round(x) + i, Math.round(y) + j)) return true; return false; };

describe('Schwierigkeit und Nöte', () => {
  it('gibt am Anfang verschieden viel mit und macht auf Gemütlich nie Ärger', () => {
    const gold = ([0, 1, 2] as const).map((s) => { const w = neueWelt(1); schwereSetzen(w, s); return w.gold; });
    expect(gold[0]).toBeGreaterThan(gold[1]!); expect(gold[1]).toBeGreaterThan(gold[2]!);
    const w = structuredClone(vorlage); const a = ableiten(w, leeresAbgeleitet());
    w.notZeit = 0;
    for (let i = 0; i < 4000; i++) expect(gefahrTakt(w, a, 0.5)).toBeNull();
  });
  it('kündigt jede Not an, bringt nie zwei zugleich und lässt danach Ruhe', () => {
    const { w, a } = stadt();
    const e: { t: number; art: string }[] = [];
    for (let t = 0; t < 3600; t += 0.25) { const m = gefahrTakt(w, a, 0.25); if (m) e.push({ t, art: m.art }); }
    expect(e.length).toBeGreaterThan(9);
    e.forEach((q, i) => expect(q.art).toBe((['warnt', 'da', 'vorbei'] as const)[i % 3]));
    for (let i = 0; i + 1 < e.length; i++) { if (e[i]!.art === 'warnt') expect(e[i + 1]!.t - e[i]!.t).toBeCloseTo(VORWARNUNG, 0); if (e[i]!.art === 'vorbei') expect(e[i + 1]!.t - e[i]!.t).toBeGreaterThan(200); }
  });
  it('nimmt nur, was gerade passt: keine Missernte ohne Feld, keinen Stromausfall ohne Strom', () => {
    const w = neueWelt(1);
    for (let i = 0; i < 30; i++) expect(['ernte', 'strom']).not.toContain(naechsteNot(w));
  });
  it('löscht Feuer mit ein paar Eimern, sonst steht der Betrieb eine Weile still und wird von selbst wieder heil', () => {
    const { w, a } = stadt();
    laufen(w, a, 'feuer');
    const ids = Object.keys(w.not!.brennt).map(Number);
    expect(ids.length).toBe(2);
    expect(notFaktor(w, a.finde.get(ids[0]!)!)).toBe(0);
    let n = 0; while (loeschen(w, ids[0]!) !== 'aus') n++;
    expect(n).toBeLessThan(5);
    for (let t = 0; t < 60 && w.not; t += 0.25) gefahrTakt(w, a, 0.25);
    expect(a.finde.get(ids[0]!)!.kaputt).toBeFalsy();
    const kaputt = a.finde.get(ids[1]!)!;
    expect(kaputt.kaputt).toBeGreaterThan(100);
    expect(w.bauten.includes(kaputt)).toBe(true);
    for (let t = 0; t < FLICKZEIT + 1; t++) gefahrTakt(w, a, 1);
    expect(kaputt.kaputt).toBe(0);
  });
  it('repariert für Holz und hilft gegen Hunger, Schnupfen und Dunkelheit', () => {
    const { w, a } = stadt();
    const b = w.bauten.find((q) => q.art === 'holz')!; b.kaputt = 99;
    expect(flicken(w, b)).toBeNull(); expect(b.kaputt).toBe(0); expect(w.lager[0]!.holz).toBe(57);
    laufen(w, a, 'ernte'); w.lager[0]!.korn = 0;
    expect(notHelfen(w)).toBeNull(); expect(w.lager[0]!.korn).toBeGreaterThan(10);
    laufen(w, a, 'schnupfen'); w.lager[0]!.fisch = 30;
    expect(notHelfen(w)).toBeNull(); gefahrTakt(w, a, 0.1); expect(w.not).toBeNull();
  });
});

describe('Räuber', () => {
  it('kommen vom Strand zu Fuß bis ans Lager und gehen immer wieder', () => {
    for (let nr = 0; nr < 12; nr++) {
      const { w, a } = stadt(); w.notNr = nr * 5; w.raubNr = nr;
      expect(landungSuchen(w, a)).not.toBeNull();
      const vorher = summe(w);
      laufen(w, a, 'raub');
      const n = w.raub!.leute.length;
      // Niemand läuft durch ein Haus oder über das Wasser.
      for (const r of w.raub!.leute) for (const i of r.weg) { expect(a.belegt[i]).toBeFalsy(); expect(KARTE.feld[i]).not.toBe('wasser'); }
      let t = 0; let beute = null;
      while (!beute && t < 400) { beute = ueberfallTakt(w, a, 0.05); t += 0.05; }
      expect(beute).not.toBeNull();
      expect(vorher - summe(w)).toBeLessThanOrEqual(n * 5 + 0.01);
      expect(vorher - summe(w)).toBeGreaterThan(0);
    }
  });
  it('werden von Wachtürmen vertrieben, und wer nichts verliert, bekommt Gold', () => {
    let [ohne, mit, gold] = [0, 0, 0];
    for (let nr = 0; nr < 8; nr++) for (const tuerme of [false, true]) {
      const { w, a } = stadt(1); w.notNr = nr * 5; w.raubNr = 2;
      if (tuerme) { for (const q of w.bauten.filter((b) => b.art === 'kontor' || b.art === 'markt' || b.art === 'speicher').slice(0, 3)) { const m = mitte(q); expect(turmBauen(w, a, m.x, m.y)).toBe(true); } ableiten(w, a); }
      laufen(w, a, 'raub');
      const g = w.gold;
      let beute = null; for (let t = 0; !beute && t < 400; t += 0.05) beute = ueberfallTakt(w, a, 0.05);
      const n = Object.values(beute ?? {}).reduce((s, q) => s + q!, 0);
      if (tuerme) { mit += n; gold += w.gold - g; } else ohne += n;
    }
    expect(ohne).toBeGreaterThan(100);
    expect(mit).toBeLessThan(ohne * 0.35);
    expect(gold).toBeGreaterThan(0);
  });
  it('lassen sich mit dem Finger nass spritzen und lassen dann alles fallen', () => {
    const { w, a } = stadt(1);
    laufen(w, a, 'raub');
    const vorher = summe(w);
    let beute = null;
    for (let t = 0; !beute && t < 400; t += 0.05) { beute = ueberfallTakt(w, a, 0.05); if (Math.round(t * 20) % 12 === 0) { const r = w.raub?.leute.find((q) => !q.weg_ && q.mut > 0 && q.schritt > 0); if (r) expect(spritzen(w, r.x, r.y)).not.toBeNull(); } }
    expect(beute).toEqual({});
    expect(summe(w)).toBeCloseTo(vorher, 5);
  });
  it('werden mehr, aber nie zu viele', () => {
    const w = neueWelt(1);
    for (let e = 0; e < 5; e++) for (const s of [1, 2] as const) for (let n = 0; n < 60; n += 7) { w.epoche = e as 0; w.schwere = s; w.raubNr = n; expect(bandengroesse(w)).toBeGreaterThan(1); expect(bandengroesse(w)).toBeLessThanOrEqual(12); }
    expect(BAU.wachturm.ohneWeg).toBe(true);
  });
});
