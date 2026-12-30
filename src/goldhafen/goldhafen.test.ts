import { describe, expect, it } from 'vitest';
import { INSELN, KARTE, N, feldAn, hoehe, inselAn, nr } from './karte';
import { START_KONTOR, ableiten, abreissen, aufruesten, darfVersetzen, fleiss, liefert, saft, strassenVorschlag, veraltet, versetzen, wuensche, ausbauen, bauen, darfBauen, deckel, gueteFuer, leeresAbgeleitet, neueWelt, rand, seeweg, hafenSuchen, takt, turmLiefern, wegeBauen, type Welt } from './logik';
import { KAPITEL, kapitelVon } from './aufgaben';
import { BITTEN, bitteErfuellen, bitteTakt } from './bitten';
import { ARTEN, BAU, STUFEN, WUNDER, WAREN, bekannteWaren, type Ware } from './waren';
import { auspacken, einpacken } from './stand';
import { EPOCHEN, ZEITEN, BAU as BAUTEN } from './waren';
import { epocheHindernis, epocheStarten } from './logik';
import { modellBauen, modellFuer, wandelbar } from './modelle3d';
import { besserer } from './sicherung';
import { botSpielt } from './bot';

const reich = (): { w: Welt; a: ReturnType<typeof leeresAbgeleitet> } => {
  const w = neueWelt();
  w.gold = 1e5; w.meiste = [500, 500, 500, 500];
  for (const k of WAREN) w.lager[0]![k] = 50;
  return { w, a: ableiten(w, leeresAbgeleitet()) };
};
const erster = (w: Welt, a: ReturnType<typeof leeresAbgeleitet>, art: (typeof ARTEN)[number], insel = 0): [number, number] | null => {
  for (let y = N - 1; y >= 0; y--) for (let x = 0; x < N; x++) if (inselAn(x, y) === insel && !darfBauen(w, a, art, x, y)) return [x, y];
  return null;
};

describe('Karte', () => {
  it('hat auf jeder Insel, was sie verspricht', () => {
    const zahl = (insel: number, feld: string) => KARTE.feld.reduce((n, f, i) => n + (f === feld && KARTE.insel[i] === insel ? 1 : 0), 0);
    expect(zahl(0, 'lehm')).toBeGreaterThan(20);
    expect(zahl(0, 'gras') + zahl(0, 'wald')).toBeGreaterThan(900);
    expect(zahl(1, 'berg')).toBeGreaterThan(40);
    expect(zahl(2, 'gras')).toBeGreaterThan(120);
  });
  it('ist auf bebaubarem Land eben', () => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (['gras', 'wald', 'lehm'].includes(feldAn(x, y))) expect(Math.abs(hoehe(x + 0.5, y + 0.5))).toBeLessThan(0.3);
  });
  it('lässt Schiffe von jeder möglichen Küste nach Hause', () => {
    const daheim = hafenSuchen(START_KONTOR.x, START_KONTOR.y)!;
    for (const insel of [1, 2]) {
      const { w, a } = reich();
      w.epoche = 1;
      let zahl = 0;
      for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (inselAn(x + 1, y + 1) === insel && !darfBauen(w, a, 'kontor', x, y)) { zahl++; expect(seeweg(hafenSuchen(x, y)!, daheim).length).toBeGreaterThan(1); }
      expect(zahl).toBeGreaterThan(5);
    }
  });
});

describe('Bauen', () => {
  it('findet für jedes Gebäude einen Platz', () => {
    for (const art of ARTEN) {
      const { w, a } = reich();
      // Jäger und Ölhaine baut ab 1500 niemand mehr.
      w.epoche = BAU[art].bis ?? 4;
      const insel = BAU[art].nurInsel ?? (art === 'kontor' ? 1 : 0);
      if (insel && art !== 'kontor') { w.lager[insel] = { ...w.lager[0]! }; }
      expect(erster(w, a, art, insel), art).not.toBeNull();
    }
  });
  it('verbraucht Gold und Baustoffe und sagt, was fehlt', () => {
    const { w, a } = reich();
    const p = erster(w, a, 'haus')!;
    bauen(w, a, 'haus', ...p);
    expect(w.lager[0]!.holz).toBe(47);
    expect(darfBauen(w, a, 'haus', ...p)?.grund).toContain('steht schon');
    w.lager[0]!.holz = 1;
    expect(darfBauen(w, a, 'haus', ...erster({ ...w, lager: [{ ...w.lager[0]!, holz: 50 }, null, null] }, a, 'haus')!)?.grund).toBe('Es fehlt Holz: 1 von 3');
  });
  it('rechnet zwei Betrieben nie dasselbe Feld an', () => {
    const { w, a } = reich();
    const p = erster(w, a, 'schaefer')!;
    const vorher = gueteFuer(a, 'schaefer', p[0], p[1]);
    bauen(w, a, 'schaefer', ...p);
    const rechts = gueteFuer(a, 'schaefer', p[0] + 2, p[1]);
    expect(rechts).toBeLessThan(vorher);
    expect([...a.guete.values()].every((g) => g <= 1)).toBe(true);
  });
  it('schließt nur an, was wirklich mit dem Kontor verbunden ist', () => {
    const { w, a } = reich();
    const k = w.bauten[0]!;
    const weg = rand(k).map((i) => [i % N, Math.floor(i / N)] as const).filter(([x, y]) => !darfBauen(w, a, 'weg', x, y))[0]!;
    const p = erster(w, a, 'haus')!;
    bauen(w, a, 'haus', ...p);
    expect(a.tuer.size).toBe(0);
    wegeBauen(w, a, [nr(...weg)]);
    expect(a.weit[nr(...weg)]).toBe(0);
    expect(a.tuer.has(k.id)).toBe(true);
  });
  it('lässt Kontore stehen und gibt beim Abreißen die Hälfte zurück', () => {
    const { w, a } = reich();
    expect(abreissen(w, a, START_KONTOR.x, START_KONTOR.y)?.grund).toBe('Das bleibt stehen');
    const p = erster(w, a, 'markt')!;
    bauen(w, a, 'markt', ...p);
    const holz = w.lager[0]!.holz;
    abreissen(w, a, ...p);
    expect(w.lager[0]!.holz).toBe(holz + 3);
    expect(w.bauten).toHaveLength(1);
  });
  it('kann mit vollem Lager jeden Preis im Spiel bezahlen', () => {
    // Sonst gäbe es einen Bau, für den nie genug Platz im Lager ist.
    for (const art of ARTEN) for (const m of Object.values(BAU[art].braucht ?? {})) expect(m).toBeLessThanOrEqual(deckel(neueWelt(), 0));
    for (const s of STUFEN) for (const m of Object.values(s.ausbau ?? {})) expect(m).toBeLessThanOrEqual(50);
    for (const q of Object.values(WUNDER)) for (const s of q!) for (const m of Object.values(s.braucht)) expect(m).toBeLessThanOrEqual(50);
  });
});

describe('Lauf', () => {
  it('hält Lager, Gold und Bewohner immer in gültigen Grenzen und übersteht Speichern', () => {
    let r = botSpielt(6);
    for (let i = 0; i < 6; i++) {
      const w = r.w;
      expect(w.gold).toBeGreaterThanOrEqual(0);
      w.lager.forEach((l, k) => l && WAREN.forEach((q: Ware) => { expect(l[q]).toBeGreaterThanOrEqual(-1e-6); expect(l[q]).toBeLessThanOrEqual(deckel(w, k) + 60); }));
      for (const b of w.bauten) expect(b.leute).toBeLessThanOrEqual(b.art === 'haus' ? STUFEN[b.stufe]!.platz + 0.01 : 0);
      const neu = auspacken(JSON.parse(JSON.stringify(einpacken(w, 1))))!;
      expect(neu.bauten).toHaveLength(w.bauten.length);
      expect(neu.wege.size).toBe(w.wege.size);
      expect(neu.lager).toEqual(w.lager);
      expect([neu.epoche, neu.schritt, neu.reif]).toEqual([w.epoche, w.schritt, w.reif]);
      expect(neu.bauten.map((b) => b.zeit)).toEqual(w.bauten.map((b) => b.zeit));
      r = botSpielt(6, neu);
    }
  });
  it('schickt Hilfe, wenn Gold und Werkzeug weg sind', () => {
    const { w, a } = reich();
    w.gold = 0; w.lager[0]!.werkzeug = 0; w.lager[0]!.holz = 0;
    expect(takt(w, a, 0.1).some((e) => e.art === 'hilfe')).toBe(true);
    expect(w.gold).toBeGreaterThan(90);
    expect(takt(w, a, 0.1).some((e) => e.art === 'hilfe')).toBe(false);
  });
  it('nimmt für den Leuchtturm auch Teillieferungen', () => {
    const { w, a } = reich();
    bauen(w, a, 'leuchtturm', ...erster(w, a, 'leuchtturm')!);
    const t = w.bauten.find((b) => b.art === 'leuchtturm')!;
    w.lager[0]!.stein = 9;
    expect(turmLiefern(w, a, t)).toBeNull();
    expect(t.stufe).toBe(0);
    w.lager[0]!.stein = 9;
    turmLiefern(w, a, t);
    expect(t.stufe).toBe(1);
    expect(w.lager[0]!.stein).toBe(3);
  });
  it('baut nur glückliche Häuser aus', () => {
    const { w, a } = reich();
    bauen(w, a, 'haus', ...erster(w, a, 'haus')!);
    expect(ausbauen(w, a, w.bauten[1]!)?.grund).toContain('fehlt');
  });
});

describe('Spielstand', () => {
  it('verträgt Unsinn', () => {
    for (const q of [null, 7, {}, { v: 1 }, { v: 1, welt: {}, bauten: [], wege: [] }, { v: 2, welt: {}, bauten: [], wege: [] }]) expect(auspacken(q)).toBeNull();
    const g = einpacken(neueWelt(), 1) as unknown as { bauten: unknown[]; wege: unknown[]; welt: Record<string, unknown> };
    g.bauten.push(['drachen', 1, 1], ['haus', 43, 66, 9, NaN], ['haus', 30, 50, 99, 'x', null, 3, 0, { holz: 'a' }], 5);
    g.wege.push(-4, 'x', 1e9);
    g.welt['gold'] = 'viel'; g.welt['schiffe'] = [{ nach: 99 }]; g.welt['lager'] = 3;
    const w = auspacken(g)!;
    expect(w.bauten).toHaveLength(2);
    expect(w.bauten[1]!.stufe).toBe(3);
    expect(w.wege.size).toBe(0);
    expect(w.gold).toBe(500);
    expect(INSELN[w.schiffe[0]!.nach]).toBeDefined();
  });
});

describe('Welche Stadt gilt', () => {
  const g = (stadt: number, zeit: number, ersetzt: number[] = []) => ({ ...einpacken(neueWelt(stadt, ersetzt), 1), welt: { zeit } });
  it('nimmt dieselbe Stadt dort, wo länger gespielt wurde', () => {
    const [alt, neu] = [g(1, 100), g(1, 400)];
    expect(besserer(alt, neu)).toBe(neu);
    expect(besserer(neu, alt)).toBe(neu);
  });
  it('lässt eine frisch begonnene Stadt nie eine große verdrängen, außer man wollte es so', () => {
    const [gross, klein, gewollt] = [g(1, 4000), g(2, 5), g(3, 5, [1])];
    expect(besserer(klein, gross)).toBe(gross);
    expect(besserer(gross, klein)).toBe(gross);
    expect(besserer(gross, gewollt)).toBe(gewollt);
    expect(besserer(gewollt, gross)).toBe(gewollt);
  });
});

describe('Zeitalter', () => {
  it('verlangt ein geschafftes Kapitel und Baustoffe, zahlt genau einmal und geht nie über die Zukunft hinaus', () => {
    const w = neueWelt(); const a = ableiten(w, leeresAbgeleitet());
    expect(epocheStarten(w, a)).not.toBeNull();
    for (const i of ZEITEN.filter((e) => e > 0)) {
      expect(epocheHindernis(w)?.grund).toContain('Aufgaben');
      w.reif = true; w.gold = EPOCHEN[i].gold;
      for (const [k, m] of Object.entries(EPOCHEN[i].braucht)) w.lager[0]![k as 'holz'] = m!;
      expect(epocheHindernis(w)).toBeNull();
      expect(epocheStarten(w, a)).toBeNull();
      expect([w.epoche, w.ansicht, w.gold, w.schritt, w.reif]).toEqual([i, i, 0, 0, false]);
    }
    expect(epocheStarten(w, a)).not.toBeNull();
  });
  it('kostet nie mehr, als ein Lager fassen kann', () => {
    for (const q of ZEITEN.map((e) => EPOCHEN[e])) for (const m of Object.values(q.braucht)) expect(m).toBeLessThanOrEqual(50);
  });
  it('übersteht Speichern und Laden, und niemand reist weiter, als er gekommen ist', () => {
    const w = neueWelt(); w.epoche = 3; w.ansicht = 1;
    expect(auspacken(einpacken(w, 1))).toMatchObject({ epoche: 3, ansicht: 1 });
    w.epoche = 1; w.ansicht = 4;
    expect(auspacken(einpacken(w, 1))).toMatchObject({ epoche: 1, ansicht: 1 });
  });
  it('hat jedes Gebäude in jedem Zeitalter, auf seinem Platz und nicht zu hoch', () => {
    for (const art of Object.keys(BAUTEN) as (keyof typeof BAUTEN)[]) if (art !== 'weg' && art !== 'leuchtturm') for (let stufe = 0; stufe < (art === 'haus' ? 4 : WUNDER[art] ? 4 : 1); stufe++) for (const id of art === 'haus' ? [0, 1, 2, 3] : [0]) {
      const m = modellFuer(art, stufe, id);
      expect(wandelbar(m) || !!WUNDER[art], m).toBe(true);
      for (const e of (WUNDER[art] ? [BAUTEN[art].epoche!] : ZEITEN.filter((z) => z <= (BAUTEN[art].bis ?? 4) && (z >= 0 || (z >= (BAUTEN[art].epoche ?? 0) && (art !== 'haus' || stufe <= z + 2)))))) {
        const g = modellBauen(m, e); g.computeBoundingBox();
        const k = g.boundingBox!;
        const wo = `${m} ${EPOCHEN[e]!.jahr}`;
        expect(g.attributes['position'], wo).toBeTruthy();
        expect(g.attributes['position']!.array.every(Number.isFinite), wo).toBe(true);
        expect(g.attributes['normal']!.array.every(Number.isFinite), wo).toBe(true);
        // Wunderwerke dürfen in den Himmel wachsen, alles andere nicht: Es verdeckte sonst die Reihe dahinter.
        if (!WUNDER[art]) expect(k.max.y, wo).toBeLessThan(17.5);
        if (e && art !== 'kontor') { const [b, t] = [BAUTEN[art].b * 1.5 + 0.5, BAUTEN[art].t * 1.5 + 0.5]; expect(Math.max(-k.min.x / b, k.max.x / b, -k.min.z / t, k.max.z / t), wo).toBeLessThan(1); }
        // Ein Wunderwerk steht nur einmal in der Stadt, das darf etwas mehr kosten.
        expect(g.attributes['position']!.count / 3, wo).toBeLessThan(WUNDER[art] ? 14600 : 12600);
      }
    }
  });
});

describe('Kapitel', () => {
  it('hat in jedem Zeitalter eigene Aufgaben und ein Wunderwerk am Ende', () => {
    Object.values(KAPITEL).forEach((k) => { expect(k.aufgaben.length).toBeGreaterThan(7); expect(k.aufgaben.at(-1)!.titel).toContain('Vollende'); expect(k.aufgaben.at(-2)!.bau && WUNDER[k.aufgaben.at(-2)!.bau!]).toBeTruthy(); });
    // Niemand bekommt dieselbe Aufgabe zweimal, ganz gleich, wann seine Stadt begonnen hat.
    for (const anfang of [-2, 0] as const) { const titel = ZEITEN.filter((e) => e >= anfang).flatMap((epoche) => kapitelVon({ anfang, epoche }).aufgaben.map((q) => q.titel)); expect(titel.filter((t, i) => titel.indexOf(t) !== i)).toEqual([]); }
  });
  it('setzt eine Stadt von früher dort ein, wo sie hingehört', () => {
    const alt = JSON.parse(JSON.stringify(einpacken(botSpielt(30).w, 1)));
    const schritt = alt.welt.schritt;
    delete alt.welt.schritt; delete alt.welt.reif; alt.welt.aufgabe = 9;
    for (const b of alt.bauten) b.length = 9;
    const w = auspacken(alt)!;
    expect(w.schritt).toBeGreaterThanOrEqual(schritt);
    expect(w.bauten.every((b) => b.zeit === 0)).toBe(true);
  });
  it('bittet nur um Dinge, die es in dieser Zeit gibt', () => {
    for (const e of ZEITEN) for (const q of BITTEN[e]) { expect(bekannteWaren(e), q.wer).toContain(q.ware); expect(q.sagt.length).toBeLessThan(110); }
    const { w } = reich();
    w.schritt = 9; w.bitteZeit = 0;
    expect(bitteTakt(w, 1)).toBe(false);
    w.gemacht.holz = 5; w.bitteZeit = 0;
    expect(bitteTakt(w, 1)).toBe(true);
    const [gold, holz] = [w.gold, w.lager[0]!.holz];
    expect(bitteErfuellen(w)).toBe(true);
    expect(w.gold).toBeGreaterThan(gold); expect(w.lager[0]!.holz).toBe(holz - 10); expect(w.bitte).toBeNull();
  });
});

describe('Aufrüsten, Strom, Umziehen', () => {
  it('holt ein Haus über mehrere Zeitalter in die Gegenwart und kostet je Schritt', () => {
    const { w, a } = reich();
    bauen(w, a, 'haus', ...erster(w, a, 'haus')!);
    const h = w.bauten[1]!;
    expect(veraltet(w, h)).toBe(false);
    expect(aufruesten(w, a, h)).not.toBeNull();
    w.epoche = 2;
    const { glas, stahl } = w.lager[0]!;
    expect(aufruesten(w, a, h)).toBeNull();
    expect([h.zeit, w.lager[0]!.glas, w.lager[0]!.stahl]).toEqual([2, glas - 1, stahl - 1]);
    expect(wuensche(w, a, h).map((q) => q.wunsch)).toHaveLength(2);
  });
  it('macht Betriebe schneller, und ohne Strom fallen sie nur auf das alte Tempo zurück', () => {
    const { w, a } = reich();
    w.epoche = 2;
    bauen(w, a, 'weberei', ...erster(w, a, 'weberei')!);
    const b = w.bauten[1]!;
    w.strom = { da: 10, will: 10 };
    const voll = fleiss(w, b);
    w.strom = { da: 0, will: 10 };
    expect(saft(w)).toBe(0);
    expect(fleiss(w, b)).toBe(1);
    expect(voll).toBeGreaterThan(1.2);
  });
  it('macht mit Wind Strom und mit Kohle nur, solange Kohle da ist', () => {
    const { w, a } = reich();
    w.epoche = 3;
    bauen(w, a, 'windrad', ...erster(w, a, 'windrad')!);
    bauen(w, a, 'dampfwerk', ...erster(w, a, 'dampfwerk')!);
    for (const b of w.bauten) if (!BAU[b.art].ohneWeg) wegeBauen(w, a, strassenVorschlag(w, a, b.art, b.x, b.y)!);
    const [wind, kohle] = [w.bauten[1]!, w.bauten[2]!];
    expect(liefert(a, wind)).toBe(true);
    expect(liefert(a, kohle)).toBe(false);
    for (let i = 0; i < 400; i++) takt(w, a, 0.1);
    expect(liefert(a, kohle)).toBe(true);
    expect(w.strom.da).toBeGreaterThan(50);
    kohle.pause = true;
    expect(liefert(a, kohle)).toBe(false);
  });
  it('schlägt von überall eine Straße vor, die wirklich anschließt', () => {
    const { w, a } = reich();
    let geprueft = 0;
    for (let y = 40; y < 80; y += 7) for (let x = 30; x < 70; x += 7) {
      if (inselAn(x, y) !== 0 || darfBauen(w, a, 'haus', x, y)) continue;
      const v = strassenVorschlag(w, a, 'haus', x, y);
      if (!v) continue;
      bauen(w, a, 'haus', x, y); wegeBauen(w, a, v); geprueft++;
      expect(a.tuer.has(w.bauten.at(-1)!.id), `${x},${y}`).toBe(true);
    }
    expect(geprueft).toBeGreaterThan(5);
  });
  it('lässt Gebäude umsonst umziehen, aber nie aufeinander', () => {
    const { w, a } = reich();
    bauen(w, a, 'haus', ...erster(w, a, 'haus')!);
    const h = w.bauten[1]!;
    const [gold, x, y] = [w.gold, h.x, h.y];
    // Um ein Feld verrücken überlappt den alten Platz: Das muss gehen.
    const neben = ([[1, 0], [-1, 0], [0, -1], [0, 1]] as const).find(([dx, dy]) => !darfVersetzen(w, a, h, x + dx, y + dy))!;
    expect(versetzen(w, a, h, x + neben[0], y + neben[1])).toBeNull();
    expect(w.gold).toBe(gold);
    expect(darfVersetzen(w, a, h, START_KONTOR.x, START_KONTOR.y)?.grund).toContain('steht schon');
    expect(darfVersetzen(w, a, w.bauten[0]!, 40, 40)?.grund).toBe('Das bleibt stehen');
  });
});
