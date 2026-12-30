import { describe, expect, it } from 'vitest';
import { KAPITEL, alleAufgaben, aufgabe, kapitelVon, wohin } from './aufgaben';
import { botSpielt, wieWeit } from './bot';
import { ableiten, anfangSetzen, freigeschaltet, handelMenge, leeresAbgeleitet, neueWelt, packtAn, takt, tauschRechnen, type Welt } from './logik';
import { verladen } from './nachbarn';
import { ratschlag } from './rat';
import { wiederbelebt } from './sicherung';
import { auspacken, einpacken } from './stand';
import { BAU, STEINZEIT, ZEITEN, bekannteWaren, gibtGeld, nameVon, sagtVon, type Art } from './waren';
import { SEITEN, buchTakt, seitenVon } from './wissen';

const steinzeit = () => neueWelt(1, [], STEINZEIT);

describe('Steinzeit und Antike', () => {
  it('spielen sich auf Normal bis 1500 durch, und jeder Rat und jeder Knopf führt zu etwas, das es schon gibt', () => {
    let r = botSpielt(0.5, steinzeit(), undefined, 1);
    const zeiten = [...r.zeiten];
    for (let i = 0; i < 160 && r.w.epoche < 0; i++) {
      const q = aufgabe(r.w); const ziel = wohin(r.w, r.a); const rat = ratschlag(r.w, r.a);
      if (q) expect(ziel, q.titel).not.toBeNull();
      for (const art of [q?.bau, ziel?.bau, rat?.bau]) if (art) expect(freigeschaltet(r.w, art), `${q?.titel}: ${art}`).toBe(true);
      if (!gibtGeld(r.w.epoche)) expect([r.w.gold, r.w.einnahmen, r.w.ausgaben]).toEqual([0, 0, 0]);
      for (const m of Object.values(r.w.lager[0]!)) expect(m).toBeGreaterThanOrEqual(0);
      r = botSpielt(0.5, r.w); zeiten.push(...r.zeiten);
    }
    expect(r.w.epoche, wieWeit(r.w)).toBe(0);
    expect(zeiten.filter((z) => z.epoche === -2)).toHaveLength(KAPITEL[-2].aufgaben.length);
    expect(zeiten.filter((z) => z.epoche === -1)).toHaveLength(KAPITEL[-1].aufgaben.length);
    // Selbst für den schnellsten Spieler ist es ein eigener Abschnitt, aber keiner muss ewig auf 1500 warten.
    expect(r.w.zeit / 60).toBeGreaterThan(15);
    expect(r.w.zeit / 60).toBeLessThan(75);
  }, 120000);
  it('lassen auch auf Stürmisch niemanden stecken', () => {
    let r = botSpielt(1, steinzeit(), undefined, 2);
    for (let i = 0; i < 120 && r.w.epoche < 0; i++) r = botSpielt(1, r.w);
    expect(r.w.epoche, wieWeit(r.w)).toBe(0);
  }, 120000);
  it('zählen für eine neue Stadt sieben Kapitel, für eine von 1500 wie bisher fünf', () => {
    expect(alleAufgaben(-2)).toBeGreaterThan(alleAufgaben(0));
    // Wer schon eine Stadt hat, fängt 1500 nicht noch einmal mit dem ersten Strohdach an.
    expect(kapitelVon({ anfang: -2, epoche: 0 })).not.toBe(kapitelVon({ anfang: 0, epoche: 0 }));
    for (const e of ZEITEN) for (const q of KAPITEL[e].aufgaben) if (q.bau) expect(BAU[q.bau].epoche ?? 0, q.titel).toBeLessThanOrEqual(Math.max(e, 0));
  });
  it('beginnen mit wenig, und mit jedem Zeitalter gibt es mehr zu handeln und zu bauen', () => {
    const arten = (e: number) => (Object.keys(BAU) as Art[]).filter((k) => (BAU[k].epoche ?? 0) <= e).length;
    for (const e of ZEITEN.slice(1)) { const vor = (e - 1) as typeof e; if (e) expect(bekannteWaren(e).length).toBeGreaterThan(bekannteWaren(vor).length); expect(arten(e)).toBeGreaterThan(arten(vor)); }
    expect(bekannteWaren(-2).length).toBeLessThan(8);
  });
  it('reden in der Steinzeit weder von Steuern noch von Straßen', () => {
    for (const art of Object.keys(BAU) as Art[]) if ((BAU[art].epoche ?? 0) === STEINZEIT) { expect(nameVon(art, STEINZEIT), art).toBeTruthy(); expect(sagtVon(art, STEINZEIT), art).not.toMatch(/Steuer|Straße|Karren|Gold|zahlen/); }
    for (const q of KAPITEL[-2].aufgaben) expect(`${q.titel} ${q.sagt}`, q.titel).not.toMatch(/Steuer|Straße|Goldstück|Münze/);
  });
});

describe('Tauschhandel', () => {
  it('gibt nie mehr heraus, als hineingeht: Auch im Kreis getauscht wird niemand reicher', () => {
    const waren = bekannteWaren(STEINZEIT).filter((k) => k !== 'bernstein');
    for (const x of waren) for (const y of waren) if (x !== y) {
      const w = steinzeit(); for (const k of waren) w.lager[0]![k] = 40;
      for (let i = 0; i < 6; i++) for (const [gibt, nimmt] of [[x, y], [y, x]] as const) { const q = tauschRechnen(w, { gibt, nimmt }); if (q) { w.lager[0]![gibt] -= q.gibt; w.lager[0]![nimmt] += q.nimmt; } }
      expect(Math.min(w.lager[0]![x] - 40, w.lager[0]![y] - 40), `${x} ${y}`).toBeLessThanOrEqual(0);
    }
  });
  it('lässt immer einen Rest im Lager und tauscht nur ganze Stücke', () => {
    const w = steinzeit(); w.lager[0]!.fell = 9;
    expect(tauschRechnen(w, { gibt: 'fell', nimmt: 'stein' })).toBeNull();
    w.lager[0]!.fell = 200; const q = tauschRechnen(w, { gibt: 'fell', nimmt: 'stein' })!;
    expect(q.gibt).toBeLessThanOrEqual(handelMenge(w)); expect(Number.isInteger(q.gibt)).toBe(true); expect(q.nimmt).toBeGreaterThan(0);
  });
  it('braucht Hände: Zu wenige Leute machen alles langsamer, nie aber stehen sie still', () => {
    const w = steinzeit(); w.haende = { da: 10, will: 40 };
    expect(packtAn(w)).toBeGreaterThanOrEqual(0.3); expect(packtAn(w)).toBeLessThan(1);
    w.haende = { da: 50, will: 40 }; expect(packtAn(w)).toBe(1);
    w.epoche = 0; w.haende = { da: 0, will: 40 }; expect(packtAn(w)).toBe(1);
  });
});

describe('Alte und neue Städte', () => {
  it('lassen eine Stadt von vorher, wo sie ist', () => {
    const alt = JSON.parse(JSON.stringify(einpacken(botSpielt(12).w, 1))) as { welt: Record<string, unknown> };
    for (const k of ['anfang', 'tausch', 'haende', 'vorMuenzen']) delete alt.welt[k];
    const w = auspacken(alt)!;
    expect([w.anfang, w.epoche]).toEqual([0, 0]);
    expect(w.gold).toBeGreaterThan(0);
    for (const b of w.bauten) expect(b.zeit).toBeGreaterThanOrEqual(0);
  });
  it('überstehen Speichern in jedem frühen Zeitalter', () => {
    const w = botSpielt(6, steinzeit()).w; w.tausch = [{ gibt: 'fell', nimmt: 'stein' }];
    const n = auspacken(JSON.parse(JSON.stringify(einpacken(w, 1))))!;
    expect([n.anfang, n.epoche, n.schritt, n.bauten.length, n.tausch]).toEqual([w.anfang, w.epoche, w.schritt, w.bauten.length, w.tausch]);
    expect(n.bauten.map((b) => b.zeit)).toEqual(w.bauten.map((b) => b.zeit));
  });
  it('lassen sich vor dem ersten Schritt auf 1500 stellen, danach nicht mehr', () => {
    const w = steinzeit(); anfangSetzen(w, 0); expect([w.anfang, w.epoche, w.bauten[0]!.zeit]).toEqual([0, 0, 0]);
    anfangSetzen(w, -2); const a = ableiten(w, leeresAbgeleitet()); for (let i = 0; i < 20; i++) takt(w, a, 0.2);
    anfangSetzen(w, 0); expect(w.epoche).toBe(-2);
  });
  it('kommen aus der Kiste zurück, ohne dass die jetzige verloren geht', () => {
    const [jetzt, alt] = [einpacken(steinzeit(), 5), einpacken(neueWelt(2), 3)];
    const n = wiederbelebt({ ...alt, stadt: 7 }, { ...jetzt, stadt: 8 }, 9);
    expect(n.stadt).toBe(9); expect(n.ersetzt).toEqual(expect.arrayContaining([7, 8])); expect(n.bauten).toEqual(alt.bauten);
  });
  it('verschicken an Freunde nichts, was es noch gar nicht gibt', () => {
    const w: Welt = steinzeit(); expect(verladen(w, 'stahl', 5)).toBe(false);
  });
});

describe('Jules Buch der frühen Zeit', () => {
  it('hat für Steinzeit und Antike je mindestens fünf Seiten und öffnet sie auch', () => {
    for (const e of [-2, -1]) expect(SEITEN.filter((q) => q.e === e).length).toBeGreaterThanOrEqual(5);
    const w = steinzeit(); const ids = new Set(seitenVon(w).map((q) => q.id)); expect(ids.has('erstesfeuer')).toBe(true);
    expect(seitenVon(neueWelt(1)).some((q) => q.id === 'erstesfeuer')).toBe(false);
    const offen = new Set<string>(); let r = botSpielt(0.5, w, undefined, 1);
    for (let i = 0; i < 400 && r.w.epoche < 0; i++) { r.w.buchZeit = 0; const q = buchTakt(r.w, 1); if (q) { offen.add(q.id); expect(q.e ?? r.w.epoche, q.id).toBeLessThanOrEqual(r.w.epoche); } r = botSpielt(0.1, r.w); }
    expect(SEITEN.filter((q) => q.e !== null && q.e < 0 && !offen.has(q.id)).map((q) => q.id)).toEqual([]);
  });
});
