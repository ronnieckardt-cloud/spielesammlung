import { describe, expect, it } from 'vitest';
import { botSpielt } from './bot';
import { gefechtTakt, trocken, vorschlag, zahlVon, zugKosten, zugVerloren, ausruestungHeim, FAHRZEIT, type Gefecht } from './eroberung';
import { ausgeraubt, befreiungBeginnen, befreiungFertig, besatzung, ertragVon, fehdeEintragen, fehdeLesen, neuigkeitText, stadtFeld, ueberfallBeginnen, ueberfallHindernis, verteidiger, zuHolen } from './fehde';
import { feldherrDenkt, type Plan } from './feldherr';
import { schwereSetzen } from './gefahr';
import { N, nr } from './karte';
import { ableiten, besatzer, einwohner, leeresAbgeleitet, takt, type Welt } from './logik';
import { auspacken, einpacken } from './stand';
import { WAREN, type Ware } from './waren';

// Zwei echte Städte des Testspielers: eine mittlere und eine große.
const vorlagen = [26, 60].map((min) => botSpielt(min, undefined, undefined, 0).w);
const stadt = (k = 0) => { const w = structuredClone(vorlagen[k]!); schwereSetzen(w, 1); w.moral = 50; w.gold = 5000; w.not = null; for (const q of ['fisch', 'holz', 'werkzeug'] as const) w.lager[0]![q] = 60; return { w, a: ableiten(w, leeresAbgeleitet()) }; };
const spiele = (g: Gefecht, plan: Plan = 'klug') => {
  const merk = { nr: 0 }; let denk = 0.6;
  for (let i = 0; i < FAHRZEIT * 20 + 2; i++) gefechtTakt(g, 0.05);
  while (g.phase === 'kampf') { gefechtTakt(g, 0.05); denk -= 0.05; if (denk <= 0) { denk = 0.8; feldherrDenkt(g, plan, merk); } }
  return g;
};
const los = (g: Gefecht | { grund: string }) => { if ('grund' in g) throw new Error(g.grund); return g; };
const holz = (w: Welt) => w.lager[0]!.holz;

describe('Eine Stadt als Kampfplatz', () => {
  it('hat zwei Strände, und von beiden kommt man zur Fahne und zu jeder Wache', () => {
    for (const k of [0, 1]) {
      const { w, a } = stadt(k);
      const { f, frei } = stadtFeld(w, a, 0)!;
      expect(f.straende).toHaveLength(2);
      for (const s of f.straende) {
        const da = new Set([s.land]);
        for (const i of da) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = nr((i % N) + dx, Math.floor(i / N) + dy); if (frei[j]) da.add(j); }
        for (const p of [nr(Math.floor(f.mast.x), Math.floor(f.mast.y)), ...f.posten]) expect(da.has(p)).toBe(true);
      }
      // Niemand läuft durch Häuser.
      for (const b of w.bauten) if (b.insel === 0) expect(frei[nr(b.x, b.y)], b.art).toBe(0);
    }
  });
});

describe('Angreifen', () => {
  it('ist mit einer guten Mannschaft zu gewinnen, durch bloßes Danebenstehen nie', () => {
    const [mein, sein] = [stadt(1), stadt(0)];
    const t = vorschlag(18);
    const siege = [0, 1].map((s) => spiele(los(ueberfallBeginnen(stadt(1).w, sein.w, sein.a, 'Ben', 0, s, t))).phase);
    expect(siege).toContain('gewonnen');
    expect(spiele(los(ueberfallBeginnen(mein.w, sein.w, sein.a, 'Ben', 0, 0, t)), 'wartet').phase).toBe('verloren');
  });
  it('kostet Proviant, den man nach einer Niederlage nicht wiederbekommt', () => {
    const { w } = stadt(1); const z = stadt(0);
    const t = vorschlag(8); const vor = holz(w); const preis = zugKosten(w, t);
    const g = los(ueberfallBeginnen(w, z.w, z.a, 'Ben', 0, 0, t));
    expect(holz(w)).toBe(vor - (preis.braucht.holz ?? 0));
    expect(g.gegen).toMatchObject({ art: 'stadt', name: 'Ben', wir: w.epoche, sie: z.w.epoche });
    expect(g.leute.filter((p) => !p.hilft)).toHaveLength(zahlVon(t));
    spiele(g, 'wartet'); zugVerloren(w, g);
    expect(w.unterwegs).toBeNull(); expect(holz(w)).toBeLessThanOrEqual(vor);
  });
  it('geht nicht, solange die eigene Stadt besetzt ist, und nicht mit zu wenig Leuten', () => {
    const { w } = stadt(1); const z = stadt(0);
    expect(ueberfallHindernis(w)).toBeNull();
    expect(ueberfallBeginnen(w, z.w, z.a, 'Ben', 0, 0, { spritzer: 1, schild: 0, laeufer: 0 })).toHaveProperty('grund');
    w.besetzt = [{ insel: 0, von: 'Ben', wache: 6, versuche: 0, frei: false }];
    expect(ueberfallHindernis(w)?.grund).toContain('befreien');
  });
  it('tut der fremden Stadt beim Kämpfen nichts', () => {
    const { w } = stadt(1); const z = stadt(0); const vor = JSON.stringify(z.w);
    const g = spiele(los(ueberfallBeginnen(w, z.w, z.a, 'Ben', 0, 0, vorschlag(18))));
    ausruestungHeim(w, g); zuHolen(w, z.w, 0); ertragVon(w, z.w, 0);
    expect(JSON.stringify(z.w)).toBe(vor);
    expect(trocken(g)).toBeLessThanOrEqual(18);
  });
  it('stehen Verbündete dem anderen bei', () => { const { w } = stadt(0); const vor = verteidiger(w, 0); w.freunde = ['Mia']; expect(verteidiger(w, 0)).toBe(Math.min(16, vor + 2)); });
});

describe('Ausrauben', () => {
  it('nimmt genau das weg, was der andere bekommt, und lässt alle Häuser stehen', () => {
    const [rein, raus] = [stadt(1).w, stadt(0).w];
    const beute = zuHolen(rein, raus, 0);
    const [vorRein, vorRaus, haeuser] = [{ ...rein.lager[0]! }, { ...raus.lager[0]! }, JSON.stringify(raus.bauten)];
    const [goldRein, goldRaus] = [rein.gold, raus.gold];
    const zeile = { name: 'Ben', insel: 0, gold: beute.gold, waren: beute.waren, am: '' };
    fehdeEintragen(raus, fehdeLesen({ neues: [{ ...zeile, art: 'geraubt' }] }, raus.stadt));
    fehdeEintragen(rein, fehdeLesen({ neues: [{ ...zeile, art: 'beute' }] }, rein.stadt));
    for (const k of WAREN) expect(rein.lager[0]![k] - vorRein[k], k).toBeCloseTo(vorRaus[k] - raus.lager[0]![k]);
    expect(rein.gold - goldRein).toBeCloseTo(goldRaus - raus.gold);
    expect(raus.gold).toBeLessThan(1);
    expect(JSON.stringify(raus.bauten)).toBe(haeuser);
  });
  it('macht nie weniger als nichts daraus', () => { const { w } = stadt(0); ausgeraubt(w, 0, { gold: 1e6, waren: { holz: 1e6 } }); expect([w.gold, holz(w)]).toEqual([0, 0]); });
});

describe('Besetzen', () => {
  it('hält die Stadt an: Alles bleibt stehen, aber Geld und Waren kommen nicht mehr', () => {
    const { w, a } = stadt(0);
    const [frei, fa] = [structuredClone(w), ableiten(structuredClone(w), leeresAbgeleitet())];
    w.besetzt = [{ insel: 0, von: 'Ben', wache: 8, versuche: 0, frei: false }];
    const [haeuser, leute, lager] = [w.bauten.length, einwohner(w), JSON.stringify(w.lager[0])];
    const vor = w.gold;
    for (let i = 0; i < 480; i++) { takt(w, a, 0.25); takt(frei, fa, 0.25); }
    expect([w.bauten.length, einwohner(w), JSON.stringify(w.lager[0])]).toEqual([haeuser, leute, lager]);
    expect(w.gold).toBeLessThanOrEqual(vor); expect(frei.gold).toBeGreaterThan(vor);
    // Nach der Befreiung läuft alles weiter.
    befreiungFertig(w, 0, true); expect(besatzer(w, 0)).toBeFalsy();
    const g = w.gold; for (let i = 0; i < 480; i++) takt(w, a, 0.25); expect(w.gold).toBeGreaterThan(g);
  });
  it('bringt dem anderen jede Minute, was vorher dasteht', () => {
    const [ich, sie] = [stadt(1), stadt(0)];
    const ertrag = ertragVon(ich.w, sie.w, 0);
    expect(ertrag.gold).toBeGreaterThan(0);
    const [mit, ohne] = [ich.w, stadt(1).w]; const oa = ableiten(ohne, leeresAbgeleitet());
    for (const k of WAREN) mit.lager[0]![k] = ohne.lager[0]![k] = Math.min(20, ohne.lager[0]![k]);
    mit.tribut = [{ name: 'Ben', insel: 0, ...ertrag }];
    for (let i = 0; i < 240; i++) { takt(mit, ich.a, 0.25); takt(ohne, oa, 0.25); }
    expect(mit.gold - ohne.gold).toBeGreaterThan(ertrag.gold * 0.9);
  });
});

describe('Befreien', () => {
  it('kostet nichts und gelingt immer, spätestens nach ein paar Versuchen', () => {
    for (const k of [0, 1]) for (const strand of [0, 1]) {
      const { w, a } = stadt(k); w.gold = 0; for (const q of WAREN) w.lager[0]![q] = 0;
      w.besetzt = [{ insel: 0, von: 'Ben', wache: 16, versuche: 0, frei: false }];
      let n = 0;
      while (besatzer(w, 0) && n < 6) { n++; const g = los(befreiungBeginnen(w, a, 0, strand, vorschlag(8))); expect(g.tuerme).toHaveLength(0); spiele(g); befreiungFertig(w, 0, g.phase === 'gewonnen'); }
      expect(besatzer(w, 0), `Stadt ${k}, Strand ${strand}`).toBeFalsy();
    }
  });
  it('macht jeder Versuch leichter', () => { const { w } = stadt(0); const q = { insel: 0, von: 'Ben', wache: 16, versuche: 0, frei: false }; const a = besatzung(w, q); q.versuche = 1; expect(besatzung(w, q)).toBe(a - 2); q.versuche = 99; expect(besatzung(w, q)).toBe(2); });
});

describe('Was der Server erzählt', () => {
  it('nimmt nur, was stimmt, und eine neue Stadt erbt keine Besatzer', () => {
    const roh = { besetzt: [{ insel: 0, name: 'Ben', wache: 99, stadt: 7 }, { insel: 0, name: 'Ben', wache: 5, stadt: 8 }, { insel: 77, name: 'Ben', stadt: 7 }], haelt: [{ name: 'Mia', insel: 1, gold: 1e9, waren: { holz: 1e9, quatsch: 5, erz: -3 } }], neues: [{ art: 'zauberei', name: 'Ben', insel: 0 }, null] };
    const l = fehdeLesen(roh, 7);
    expect(l.besetzt).toEqual([{ insel: 0, name: 'Ben', wache: 20 }]);
    expect(l.haelt[0]!.gold).toBeLessThan(5000); expect(Object.keys(l.haelt[0]!.waren)).toEqual(['holz']);
    expect(l.neues).toEqual([]); expect(fehdeLesen(null, 1)).toEqual({ besetzt: [], haelt: [], neues: [] });
  });
  it('merkt sich eine Befreiung, bis der Server sie kennt, aber keine alte bei einer neuen Besetzung', () => {
    const { w } = stadt(0);
    const roh = { besetzt: [{ insel: 0, name: 'Ben', wache: 9, stadt: w.stadt }] };
    expect(fehdeEintragen(w, fehdeLesen(roh, w.stadt))).toEqual([]);
    befreiungFertig(w, 0, true);
    expect(fehdeEintragen(w, fehdeLesen(roh, w.stadt))).toEqual([0]); expect(besatzer(w, 0)).toBeFalsy();
    fehdeEintragen(w, fehdeLesen({ ...roh, neues: [{ art: 'besetzt', name: 'Ben', insel: 0 }] }, w.stadt)); expect(besatzer(w, 0)?.von).toBe('Ben');
    fehdeEintragen(w, fehdeLesen({}, w.stadt)); expect(w.besetzt).toEqual([]);
  });
  it('übersteht Speichern und Laden', () => {
    const { w } = stadt(0);
    w.besetzt = [{ insel: 0, von: 'Ben', wache: 9, versuche: 1, frei: false }]; w.tribut = [{ name: 'Mia', insel: 1, gold: 40, waren: { erz: 3 } }];
    const q = auspacken(JSON.parse(JSON.stringify(einpacken(w, 0))))!;
    expect(q.besetzt).toEqual(w.besetzt); expect(q.tribut).toEqual(w.tribut);
  });
  it('hat für jede Nachricht einen Satz', () => { for (const art of ['geraubt', 'besetzt', 'abgewehrt', 'beute', 'befreit', 'abgezogen', 'ende', 'friede'] as const) for (const insel of [0, 1]) { const t = neuigkeitText({ art, name: 'Ben', insel, gold: 3, waren: { holz: 2 } as Partial<Record<Ware, number>>, am: '' }, 'Taler'); expect(t.titel.length + t.text.length, art).toBeGreaterThan(20); expect(t.titel + t.text).not.toContain('undefined'); } });
});
