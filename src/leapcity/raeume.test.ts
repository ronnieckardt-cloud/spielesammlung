import { describe, expect, it } from 'vitest';
import { ANFANG, KEINE, heldAmStart, standHoehe, takt, type Held } from './bewegung';
import { dingeNah, obenAuf } from './dinge';
import { auftragTakt, laufAnfang, zielOrte } from './auftrag';
import { HAUSMISSIONEN } from './hausmission';
import { steckbrief } from './personen';
import { verschmelzen } from './sicherung';
import { STAND_NEU, standBereinigen } from './stand';
import { ATRIUM, RAEUME, THEATER, SCHLOSS, WUERFEL } from './bauplaene';
import { VERSUCHE, sprungVersuch } from './bot';
import { AUFZUG, DACHTUER, FENSTER, HAUSTUEREN, SAAL, SCHAETZE, ZIMMER, aufDemJakob, drinnen, durchDieTuer, hinterDerTuer, imRaum, oval, raumBei, zimmerName, type RaumId } from './raeume';
import { bodenHoehe, deckeUeber, grund, haus, hinaus, nahe, ortsName, randHoehe, strahl } from './stadt';

/** Passt Flo hier hin, ohne dass ihn etwas wegschiebt? */
const frei = (x: number, y: number, z: number) => nahe(x, z, 0.43).every((k) => y + 1.6 < k.y0 || y >= randHoehe(k, x, z) - 0.38 || !hinaus(k, x, z, 0.43)) && dingeNah(x, z, 0.43).every((d) => y + 1.6 <= d.y0 || y >= obenAuf(d, x, z) - 0.35);
/** Alles, was man allein mit Gehen erreicht. */
function begehen(raum: RaumId) {
  const t = HAUSTUEREN.find((q) => q.id === raum)!.innen;
  const S = 0.3;
  const da = new Map<string, { x: number; y: number; z: number }>();
  const offen = [{ x: t.x, y: t.y, z: t.z }];
  while (offen.length) {
    const p = offen.pop()!;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [x, z] = [p.x + i * S, p.z + j * S];
      const y = standHoehe(x, z, p.y + 0.42);
      if (Math.abs(y - p.y) > 0.42 || !frei(x, y, z)) continue;
      const k = `${Math.round((x - t.x) / S)},${Math.round((z - t.z) / S)},${Math.round(y)}`;
      if (da.has(k)) continue;
      const q = { x, y, z }; da.set(k, q); offen.push(q);
    }
  }
  return [...da.values()];
}
const wege = Object.fromEntries(RAEUME.map((r) => [r, begehen(r)])) as unknown as Readonly<Record<RaumId, { x: number; y: number; z: number }[]>>;
const MIT_ZIMMERN = RAEUME.filter((r) => r !== 'saal');
/** Auf den Würfeln, dem Steg und den Turmbalken: Da kommt man nur springend hin. */
const springen = (o: { x: number; y: number; z: number }) => (raumBei(o.x, o.z) === 'atrium' && (WUERFEL.some(([, , y]) => y === o.y) || o.y > 15)) || (raumBei(o.x, o.z) === 'rathaus' && [7.3, 11.7, 16.1, 20.5].includes(o.y)) || (raumBei(o.x, o.z) === 'theater' && [THEATER.fels, THEATER.podest, THEATER.steg].includes(o.y as 3.6));
/** In irgendeinem Zimmer, auch der Höhe nach. */
const imZimmer = (p: { x: number; y: number; z: number }, luft = 0.4) => ZIMMER.some((q) => p.x > q.x0 - luft && p.x < q.x1 + luft && p.z > q.z0 - luft && p.z < q.z1 + luft && p.y > (q.raum === 'goethe' ? 0 : q.y) - 0.3 && p.y < q.y + q.h + 0.5);

describe('Häuser von innen', () => {
  it('sind rundum zu: Zu Fuß kommt niemand hinaus', () => {
    for (const p of wege.saal) { expect(Math.abs(p.z)).toBeLessThan(SAAL.z); expect(p.x).toBeGreaterThan(1200 + SAAL.x0); expect(p.x).toBeLessThan(1200 + SAAL.x1); }
    for (const r of MIT_ZIMMERN) { const weg = wege[r].filter((p) => !imZimmer(p)); expect(weg.slice(0, 3), r).toEqual([]); }
  });
  it('lassen jedes Zimmer und die Empore zu Fuß erreichen', () => {
    expect(ZIMMER.filter((q) => !wege[q.raum].some((p) => zimmerName(p.x, p.y, p.z) === q.name)).map((q) => `${q.raum}: ${q.name}`)).toEqual([]);
    expect(wege.saal.filter((p) => p.y > SAAL.empore - 0.1).length).toBeGreaterThan(1500);
    // Auch in die Mitte des Ovals und einmal ganz herum
    for (const [x, z] of [[0, 0], [0, 6.6], [0, -6.6], [-13, 0], [14, 0]] as const) expect(wege.saal.some((p) => p.y < 0.1 && Math.hypot(p.x - 1200 - x, p.z - z) < 0.8), `${x},${z}`).toBe(true);
  });
  it('haben überall eine Decke, durch die man nicht springt', () => {
    for (const p of RAEUME.flatMap((r) => wege[r]).filter((_, i) => i % 61 === 0)) {
      expect(deckeUeber(p.x, p.z, p.y)).toBeLessThan(35);
      let h = heldAmStart({ ...p, modus: 'boden', dauer: 9 });
      const uhr = { rest: 0 };
      let hoch = p.y;
      const frueh = deckeUeber(p.x, p.z, p.y);
      for (let i = 0; i < 90; i++) { h = takt(h, { ...KEINE, knopf: i < 40 || (i > 50 && i < 54) }, ANFANG, 1 / 60, uhr).h; hoch = Math.max(hoch, h.y); }
      expect(hoch, JSON.stringify(p)).toBeLessThan(frueh - 1.6);
    }
    expect(deckeUeber(0, 0, 0)).toBe(Infinity);
  });
  it.each(HAUSTUEREN.map((t) => [t.haus, t] as const))('halten einen blinden Zufallsläufer aus, der rennt, springt und klettert: %s', (_, t) => {
    let z = 77 + RAEUME.indexOf(t.id);
    const w = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    for (let r = 0; r < 25; r++) {
      let h = heldAmStart({ ...t.innen, modus: 'boden' });
      const uhr = { rest: 0 };
      let [a, dauer, knopf] = [w() * 6.28, 0, false];
      for (let i = 0; i < 1800; i++) {
        if (dauer-- < 0) { a = w() * 6.28; dauer = 10 + w() * 60; knopf = w() < 0.4; }
        h = takt(h, { x: Math.cos(a), z: Math.sin(a), knopf, ueber: w() < 0.05 }, ANFANG, 1 / 60, uhr).h;
      }
      const o = JSON.stringify([t.id, r, h.x, h.y, h.z, h.modus]);
      expect(raumBei(h.x, h.z), o).toBe(t.id);
      expect(h.y, o).toBeGreaterThan(-0.1);
      if (t.id === 'saal') { expect(Math.abs(h.z), o).toBeLessThan(SAAL.z); expect(h.x, o).toBeGreaterThan(1200 + SAAL.x0); expect(h.x, o).toBeLessThan(1200 + SAAL.x1); expect(h.y, o).toBeLessThan(SAAL.scheitel); }
      else expect(imZimmer(h, 0.3), o).toBe(true);
    }
  });
  it('lassen Flo am Regal im Oval bis auf die Empore klettern', () => {
    let h: Held = heldAmStart({ ...imRaum('saal', 1.2, 0, 0), modus: 'boden', dauer: 9 });
    const uhr = { rest: 0 };
    for (let i = 0; i < 420 && !(h.modus === 'boden' && h.y > SAAL.empore - 0.1); i++) h = takt(h, { ...KEINE, z: 1 }, ANFANG, 1 / 60, uhr).h;
    expect(h.y).toBeGreaterThan(SAAL.empore - 0.1);
    expect(h.z).toBeGreaterThan(SAAL.halb);
  });
});

describe('Die neuen Häuser', () => {
  it('haben oben im Schloss eine Galerie, einen Turm bis zu den Glocken und ein Atrium mit drei Ebenen', () => {
    const hoch = (r: RaumId) => Math.max(...wege[r].map((p) => p.y));
    expect(hoch('schloss')).toBeCloseTo(SCHLOSS.galerie, 1); expect(hoch('rathaus')).toBeCloseTo(27, 1); expect(hoch('atrium')).toBeGreaterThan(10.7); expect(hoch('garten')).toBeCloseTo(4, 1); expect(hoch('schiller')).toBeCloseTo(8.8, 1);
  });
});

describe('Die Würfel im Atrium', () => {
  const w = (i: number) => { const [x, z, y] = WUERFEL[i]!; return imRaum('atrium', x, y, z); };
  const [A1, A2] = [ATRIUM.ebenen[1], ATRIUM.ebenen[2]];
  it.each([['vom Boden auf den ersten', imRaum('atrium', -18, 0, -3), w(0)], ['weiter', w(0), w(1)], ['weiter', w(1), w(2)], ['von der Brücke', imRaum('atrium', 1.5, A1, -1.4), w(3)], ['weiter', w(3), w(4)], ['von der oberen Brücke', imRaum('atrium', -1.5, A2, 2), w(6)], ['weiter', w(6), w(7)], ['auf den Steg', w(7), imRaum('atrium', -7.6, 15.9, 0)]] as const)('sind mit den Federsohlen zu erspringen: %s', (_, von, ziel) => {
    expect(Math.min(...VERSUCHE.map((v) => sprungVersuch(von, ziel, v)))).toBeLessThan(0.9);
  });
});

describe('Die Bühne im Theater', () => {
  const o = (x: number, y: number, z: number) => imRaum('theater', x, y, z); const T = THEATER;
  it.each([['auf das Podest', o(5.2, T.fels, -18), o(-6.6, T.podest, -18)], ['auf den Steg', o(-6.6, T.podest, -17.4), o(-5, T.steg, -13.6)]] as const)('ist mit den Federsohlen bis zum Beleuchtersteg zu erspringen: %s', (_, von, ziel) => { expect(Math.min(...VERSUCHE.map((v) => sprungVersuch(von, ziel, v)))).toBeLessThan(0.9); });
  it('fängt mit einem Felsen an, auf den man klettert', () => {
    let h: Held = heldAmStart({ ...o(6.3, T.buehne, -14.5), modus: 'boden', dauer: 9 }); const uhr = { rest: 0 };
    for (let i = 0; i < 420 && !(h.modus === 'boden' && h.y > T.fels - 0.1); i++) h = takt(h, { ...KEINE, z: -1 }, ANFANG, 1 / 60, uhr).h;
    expect(h.y).toBeCloseTo(T.fels, 1);
  });
});

describe('Türen und Wege', () => {
  it('stehen draußen frei auf der Straße vor ihrem Haus', () => {
    for (const t of HAUSTUEREN) {
      const k = haus(t.haus);
      expect(frei(t.aussen.x, grund(t.aussen.x, t.aussen.z), t.aussen.z), t.id).toBe(true);
      expect(Math.hypot(t.aussen.x - k.x, t.aussen.z - k.z)).toBeLessThan(t.id === 'atrium' || t.id === 'theater' ? 32 : t.id === 'schloss' ? 60 : 12);
      const s = strahl(t.aussen.x, 2, t.aussen.z, Math.cos(t.aussen.blick), 0, Math.sin(t.aussen.blick), 6);
      expect(t.id === 'atrium' ? 'Atrium' : s?.haus.name, t.id).toBe(t.haus); expect(s, t.id).toBeTruthy();
      expect(frei(t.innen.x, t.innen.y, t.innen.z), t.id).toBe(true);
    }
  });
  it('führen den Wegweiser durch die Tür', () => {
    const drin = imRaum('saal', 3, 0, 1);
    expect(durchDieTuer({ x: 0, y: 0, z: 0 }, drin).x).toBe(HAUSTUEREN[0]!.aussen.x);
    expect(durchDieTuer(drin, { x: 0, y: 0, z: 0 }).x).toBe(HAUSTUEREN[0]!.innen.x);
    expect(durchDieTuer(drin, imRaum('saal', 0, 0, 0)).x).toBe(1200);
    expect(drinnen(440)).toBe(false);
    expect(ortsName(1200, 0, 6)).toContain('Empore');
  });
  it('haben Fenster, vor denen kein Regal und keine Zwischenwand steht', () => {
    for (const f of FENSTER) for (const q of [-0.4, 0, 0.4]) {
      const [x, z] = [f.x + f.nz * f.b * q, f.z + f.nx * f.b * q];
      const y = (f.y0 + f.y1) / 2;
      expect(nahe(x - f.nx * 0.5, z - f.nz * 0.5, 0).some((k) => y > k.y0 && y < k.h), `${f.x},${f.z},${y}`).toBe(false);
    }
  });
});

describe('Der Lange Jakob', () => {
  it('hat auf jedem Stockwerk einen Aufzug, vor dem man stehen kann, und oben eine Tür aufs wirkliche Dach', () => {
    for (const o of AUFZUG) { expect(frei(o.x, o.y, o.z), JSON.stringify(o)).toBe(true); expect(wege.jakob.some((p) => Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) < 1), JSON.stringify(o)).toBe(true); }
    const { innen, aussen } = DACHTUER; expect(frei(innen.x, innen.y, innen.z)).toBe(true); expect(frei(aussen.x, aussen.y, aussen.z)).toBe(true); expect(bodenHoehe(aussen.x, aussen.z, 44.3)).toBeCloseTo(44, 0); expect(frei(aussen.x + 1.8, 44, aussen.z)).toBe(true);
    // Davor steht wirklich das Häuschen auf dem Dach.
    expect(strahl(aussen.x, 45, aussen.z, -1, 0, 0, 4)?.haus.name).toBe('Langer Jakob');
  });
  it('zeigt den Weg aufs Dach durch das Haus und nicht die Fassade hinauf', () => {
    const [dach, tim] = [{ x: 64, y: 44, z: -284 }, imRaum('jakob', 1, 8.8, 2)];
    expect(durchDieTuer(tim, dach).x).toBe(DACHTUER.innen.x); expect(durchDieTuer(dach, tim)).toMatchObject({ x: DACHTUER.aussen.x, y: 44 }); expect(durchDieTuer({ x: 60, y: 0, z: -262 }, dach).z).toBeCloseTo(-275.7); expect(durchDieTuer({ x: 60, y: 44, z: -284 }, dach)).toBe(dach);
  });
});

describe('Schätze', () => {
  it('sind alle zu erreichen, die meisten zu Fuß', () => {
    for (const s of SCHAETZE) {
      const nah = Math.min(...wege[s.raum].map((p) => Math.hypot(p.x - s.x, p.y + 0.9 - s.y, p.z - s.z)));
      // Einer liegt auf einem freien Regal: ein Klimmzug.
      expect(nah, s.was).toBeLessThan(s.y - bodenHoehe(s.x, s.z, s.y) < 1.4 && s.was !== 'Goethe, Chef der Bücher' ? 2.4 : 4);
      expect(s.satz.length, s.was).toBeLessThan(130);
    }
    expect(new Set(SCHAETZE.map((s) => s.id)).size).toBe(SCHAETZE.length);
  });
  it('das Oval ist rund und schließt sich', () => {
    expect(oval(0).x).toBeCloseTo(SAAL.gerade + SAAL.bogen);
    expect(oval(Math.PI / 2).z).toBeCloseTo(SAAL.halb);
  });
});

describe('Aufgaben in den Häusern', () => {
  const nahBei = (raum: RaumId, o: { x: number; y: number; z: number }, r: number) => wege[raum].some((p) => Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) < r);
  it('schicken einen nur dorthin, wo man zu Fuß hinkommt', () => {
    for (const m of HAUSMISSIONEN) {
      expect(nahBei(m.raum, m.ort, 1.5), m.id).toBe(true);
      for (const s of m.auftrag.stufen) for (const o of s.art === 'suchen' ? s.orte : 'ort' in s && s.ort ? [s.ort] : []) if (drinnen(o.x)) { if (!springen(o)) expect(nahBei(m.raum, o, 1.2), `${m.id} ${JSON.stringify(o)}`).toBe(true); } else if (aufDemJakob(o)) expect(bodenHoehe(o.x, o.z, o.y + 0.3), JSON.stringify(o)).toBeCloseTo(44, 0); else expect(nahe(o.x, o.z, 0.6).length + dingeNah(o.x, o.z, 0.6).length, JSON.stringify(o)).toBe(0);
    }
  });
  it('kennen jeden, der spricht', () => { for (const m of HAUSMISSIONEN) for (const s of m.auftrag.stufen) if (s.art === 'reden') for (const z of s.zeilen) if (z.wer !== 'Flo') expect(steckbrief(z.wer as never), z.wer).toBeTruthy(); });
  it('verraten die Lösung eines Rätsels erst nach einer Weile, zählen sie aber sofort', () => {
    const m = HAUSMISSIONEN.find((q) => q.id === 'i-goethe')!; const s = m.auftrag.stufen[1]!; if (s.art !== 'hin') throw new Error('kein Rätsel');
    let l = { ...laufAnfang(m.auftrag), stufe: 1 };
    const weg = heldAmStart({ ...hinterDerTuer('goethe', true), modus: 'boden' });
    expect(zielOrte(l)).toEqual([]);
    for (let i = 0; i < 41 * 10; i++) l = auftragTakt(l, weg, {}, 0.1).l;
    expect(zielOrte(l)).toEqual([s.ort]);
    const da = auftragTakt({ ...laufAnfang(m.auftrag), stufe: 1 }, heldAmStart({ ...s.ort, modus: 'boden' }), {}, 0.1);
    expect(da.meldung).toBe('weiter');
  });
  it('lassen hinter jeder Tür Platz zum Stehen, drinnen wie draußen', () => { for (const t of HAUSTUEREN) for (const h of [true, false]) { const o = hinterDerTuer(t.id, h); expect(frei(o.x, h ? o.y : bodenHoehe(o.x, o.z, 1.5), o.z), `${t.id} ${h}`).toBe(true); } });
  it('bleiben im Spielstand, auch wenn zwei Geräte zusammenkommen', () => {
    const a = standBereinigen({ ...STAND_NEU, begonnen: true, haeuser: ['i-saal', 'quatsch'], schaetze: ['h-0', 'h-99'] });
    expect(a.haeuser).toEqual(['i-saal']); expect(a.schaetze).toEqual(['h-0']);
    const v = verschmelzen(a, standBereinigen({ ...STAND_NEU, begonnen: true, haeuser: ['i-goethe'], schaetze: ['h-7'] }));
    expect([...v.haeuser].sort()).toEqual(['i-goethe', 'i-saal']); expect([...v.schaetze].sort()).toEqual(['h-0', 'h-7']);
  });
});
