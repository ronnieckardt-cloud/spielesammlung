import { ausDerBande } from './auftrag';
import { describe, expect, it } from 'vitest';
import { auftragTakt, laufAnfang, sektionauftrag, type Lauf, type Passiert } from './auftrag';
import { heldAmStart, standHoehe, type Eingabe, type Ereignis, type Held } from './bewegung';
import { DINGE, dingeNah, obenAuf } from './dinge';
import { BUDEN } from './orte';
import { PERSONEN, steckbrief } from './personen';
import { ABGANG, FAHRT, KIPPZONE, RAD_ANFANG, aufsRad, neuesRad, radLandeOrt, radTakt } from './rad';
import { LINIENBAU, aufzug } from './radbau';
import { absprünge, linieFahren, radkuerLauf, rennenFahren, sektionFahren } from './radbot';
import { RADGESCHICHTE } from './radgeschichte';
import { FUSS_MAX, KAPPEN, LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN, sektionSterne, stelle } from './radorte';
import { HELME, LACKE, RAEDER } from './raeder';
import { RADTEILE, TEILE_SERIE, mitTeilen, teileSauber, type Teile } from './radteile';
import { STAND_NEU, radGehoert, radKaufen, radNehmen, radOutfit, radWerte, standBereinigen, type Stand } from './stand';
import { bodenHoehe, grund, nahe } from './stadt';
import { KUER_LEER, RADTRICKS, kuerTakt } from './tricks';

const RUHE: Eingabe = { x: 0, z: 0, knopf: false };
/** Freie Fläche auf dem Markt, Blick nach Osten. */
const markt = (dazu: Partial<Held> = {}): Held => heldAmStart({ x: -6, y: grund(-6, 11), z: 11, modus: 'boden', blick: 0, dauer: 9, rad: neuesRad(), ...dazu });
function fahre(h: Held, sek: number, e: (t: number, h: Held) => Partial<Eingabe>, k = RAD_ANFANG, dt = 1 / 60) {
  const uhr = { rest: 0 };
  const was: Ereignis[] = [];
  let hoch = h.y;
  for (let t = 0; t < sek; t += dt) { const n = radTakt(h, { ...RUHE, ...e(t, h) }, k, dt, uhr); h = n.h; hoch = Math.max(hoch, h.y); was.push(...n.ereignisse.map((q) => q.was)); }
  return { h, was, hoch };
}

describe('Fahren', () => {
  it('rollt los, bremst und bleibt stehen', () => {
    const a = fahre(markt(), 1.2, () => ({ x: 1 }));
    expect(a.h.vx).toBeGreaterThan(6);
    const b = fahre(a.h, 2.5, () => ({}));
    expect(Math.hypot(b.h.vx, b.h.vz)).toBeLessThan(0.3);
    const c = fahre(a.h, 0.6, () => ({ x: -1 }));
    expect(c.h.vx).toBeLessThan(a.h.vx * 0.4);
  });
  it('lenkt in die Richtung des Sticks und rutscht nicht seitlich weg', () => {
    const a = fahre(markt(), 1.6, (t) => (t < 0.7 ? { x: 1 } : { z: 1 }));
    expect(Math.abs(a.h.vz)).toBeGreaterThan(Math.abs(a.h.vx) * 3);
  });
  it('fährt bei jeder Bildrate fast gleich weit', () => {
    const w = [1 / 30, 1 / 60, 1 / 120].map((dt) => fahre(markt(), 1.5, () => ({ x: 1 }), RAD_ANFANG, dt).h.x);
    expect(Math.max(...w) - Math.min(...w)).toBeLessThan(0.35);
  });
  it('fährt eine Rampe hinauf und hebt an der Kante ab', () => {
    for (const r of DINGE.filter((d) => d.art === 'rampe')) {
      const [x, z] = [r.x - r.c * (r.b / 2 + 5), r.z - r.s * (r.b / 2 + 5)];
      const a = fahre(heldAmStart({ x, z, y: grund(x, z), modus: 'boden', blick: Math.atan2(r.s, r.c), vx: r.c * 9, vz: r.s * 9, rad: neuesRad() }), 1.1, () => ({ x: r.c, z: r.s }));
      expect(a.hoch, `${r.x.toFixed(0)} ${r.z.toFixed(0)}`).toBeGreaterThan(r.y1 + 0.2);
      expect(obenAuf(r, r.x, r.z)).toBeCloseTo((r.y0 + r.y1) / 2, 5);
    }
  });
});

describe('Hüpfen', () => {
  const gehalten = (sek: number, x: number) => (t: number): Partial<Eingabe> => ({ x, knopf: t > 0.1 && t < 0.1 + sek });
  it('landet aus dem Stand genau dort, wo der Ring steht, und bleibt stehen', () => {
    for (const sek of [0.15, 0.35, 0.7]) {
      const h = fahre(markt(), 0.1 + sek, gehalten(sek, 0.8)).h;
      const ring = radLandeOrt(h, { ...RUHE, x: 0.8 }, RAD_ANFANG)!;
      const nach = fahre(h, 1.6, (t) => ({ x: t < 0.5 ? 0.8 : 0 }));
      expect(nach.was).toContain('punkt');
      expect(Math.hypot(nach.h.x - ring.x, nach.h.z - ring.z), `${sek} s`).toBeLessThan(0.2);
      expect(Math.hypot(nach.h.vx, nach.h.vz)).toBeLessThan(0.05);
    }
  });
  it('springt länger geladen höher', () => {
    const [kurz, lang] = [0.05, 0.7].map((s) => fahre(markt(), 1.4, gehalten(s, 0)).hoch);
    expect(lang!).toBeGreaterThan(kurz! + 1);
    // Mehr als zwei Kisten übereinander gehen nur mit Anlauf über etwas anderes.
    expect(lang!).toBeLessThan(2.9);
  });
  it('im Fahren bleibt das Tempo', () => {
    const a = fahre(markt({ vx: 8 }), 1.3, (t) => ({ x: 1, knopf: t < 0.3 }));
    expect(a.was).toContain('landung');
    expect(a.h.vx).toBeGreaterThan(8);
  });
  it('Dauerhüpfen ist nicht schneller als Fahren', () => {
    const hoch = heldAmStart({ x: -6, z: 11, y: 400, modus: 'luft', vx: 9, rad: neuesRad() });
    expect(fahre(hoch, 2.5, () => ({ x: 1 })).h.vx).toBeLessThan(FAHRT * 1.06);
  });
  it('wer aus großer Höhe flach aufschlägt, steigt ab; aufs Kissen fällt man weich', () => {
    const hoch = (ABGANG + 3) ** 2 / 2 / 24;
    const a = fahre(markt({ y: grund(-6, 11) + hoch, modus: 'luft' }), 2, () => ({}));
    expect(a.was).toContain('abgang');
    const k = DINGE.find((d) => d.art === 'kissen')!;
    const b = fahre(heldAmStart({ x: k.x, z: k.z, y: k.y1 + 14, modus: 'luft', rad: neuesRad() }), 2, () => ({}));
    expect(b.was).toContain('kissen');
    expect(b.was).not.toContain('abgang');
  });
});

describe('Hinterrad', () => {
  it('wer den Zeiger im grünen Feld hält, rollt weiter; wer nur drückt, kippt', () => {
    const start = markt({ x: -20, vx: 6 });
    const klug = fahre(start, 3, (_t, h) => ({ x: 1, hoch: h.rad!.hoch + h.rad!.hochV * 0.28 < 0.8 }));
    expect(klug.was).not.toContain('fuss');
    expect(klug.h.rad!.hochZeit).toBeGreaterThan(2);
    expect(klug.h.rad!.hoch).toBeGreaterThan(KIPPZONE[0]);
    const stur = fahre(start, 3, () => ({ x: 1, hoch: true }));
    expect(stur.was).toContain('fuss');
  });
  it('hält den Punktetopf offen', () => {
    let k = KUER_LEER;
    for (let t = 0; t < 3; t += 0.05) k = kuerTakt(k, { modus: 'boden', rollt: 0 }, { druck: null, bewegt: [], rollt: { id: 'wheelie', name: 'Wheelie', zeit: t } }, 0.05, RADTRICKS).k;
    expect(k.teile.map((q) => q.name)).toEqual(['Wheelie']);
    expect(k.teile[0]!.punkte).toBeGreaterThan(80);
  });
});

describe('Trial-Sektionen', () => {
  it.each(SEKTIONEN.map((s) => [s.name, s] as const))('%s geht ohne einen Fuß, und jedes Tor verzeiht etwas', (_n, s) => {
    const f = sektionFahren(s);
    expect(f.warum).toBeUndefined();
    expect([f.geschafft, f.fuss]).toEqual([true, 0]);
    expect(Math.min(...f.spiel)).toBeGreaterThanOrEqual(8);
    expect(f.zeit).toBeLessThan(s.frist * 0.45);
  });
  it('gehen auch mit dem trägsten Rad', () => {
    const k = RAEDER.find((q) => q.id === 'berg')!.werte;
    for (const s of SEKTIONEN.slice(0, 4)) expect(sektionFahren(s, k).geschafft, s.name).toBe(true);
  });
  it('gehen auch mit jedem angebauten Teil, einzeln und alle zusammen', () => {
    const w = RAEDER[0]!.werte; const alle = RADTEILE.filter((q) => q.wirkt);
    expect(mitTeilen(w, TEILE_SERIE)).toEqual(w);
    for (const q of alle) for (const n of Object.values(q.wirkt!)) { expect(n, q.name).toBeGreaterThan(0.9); expect(n, q.name).toBeLessThan(1.16); }
    const satz: Teile[] = [{ reifen: 'glatt', felge: 'stern', lenker: 'hoch', pedal: 'baer', extra: 'ohne' }, { reifen: 'stollen', felge: 'stern', lenker: 'breit', pedal: 'serie', extra: 'korb' }];
    // Der Testfahrer tippt grob und verschätzt sich mit fremden Werten schon einmal. Dann nimmt er einen anderen Absprung.
    for (const t of [...satz, ...alle.map((q): Teile => ({ ...TEILE_SERIE, [q.platz]: q.id }))]) for (const s of SEKTIONEN) { let da = false; for (let nr = 0; nr < 4 && !da; nr++) { const f = sektionFahren(s, mitTeilen(w, t), 120, nr); da = f.geschafft && f.fuss === 0; } expect(da, `${s.name} ${JSON.stringify(t)}`).toBe(true); }
  }, 240_000);
  it('stehen frei: weder in Häusern noch in anderen Dingen', () => {
    for (const s of SEKTIONEN) { expect(nahe(s.start.x, s.start.z, 0.8).length, s.name).toBe(0); for (const t of s.tore) expect(nahe(t.x, t.z, 0.5).length, s.name).toBe(0); }
  });
  const q = SEKTIONEN[0]!;
  const am = (zahl: number): Held => { const o = stelle(q, zahl); return heldAmStart({ x: o.x, y: o.y, z: o.z, modus: 'boden', rad: neuesRad() }); };
  const schritt = (l: Lauf, h: Held, p: Passiert = {}) => auftragTakt(l, h, p, 0.02);
  it('zählt Tore der Reihe nach und den Fuß am Boden', () => {
    let l = laufAnfang(sektionauftrag(q));
    expect(schritt(l, am(2)).l.zahl).toBe(0);
    l = schritt(l, am(1)).l;
    expect([l.zahl, l.fuss, l.aktiv]).toEqual([1, 0, true]);
    const unten = heldAmStart({ ...q.start, modus: 'boden', rad: neuesRad() });
    const n = schritt(l, unten);
    expect([n.meldung, n.l.fuss, n.l.zahl]).toEqual(['zurueck', 1, 1]);
    expect(schritt(l, am(1), { fuss: 1 }).meldung).toBe('fuss');
  });
  it('ist nach fünf Füßen vorbei und fängt von vorn an', () => {
    const n = schritt({ ...laufAnfang(sektionauftrag(q)), zahl: 3, fuss: FUSS_MAX - 1, aktiv: true }, am(3), { fuss: 1 });
    expect([n.meldung, n.l.zahl, n.l.fuss]).toEqual(['gescheitert', 0, 0]);
  });
  it('meldet am letzten Tor die Füße für die Sterne', () => {
    const n = schritt({ ...laufAnfang(sektionauftrag(q)), zahl: q.tore.length - 1, fuss: 2, aktiv: true }, am(q.tore.length));
    expect([n.meldung, n.l.fuss]).toEqual(['geschafft', 2]);
    expect([0, 1, 2, 3, 4, 5].map(sektionSterne)).toEqual([3, 2, 2, 1, 1, 0]);
  });
});

describe('Dachlinien', () => {
  const huerden = DINGE.filter((d) => d.haus === -2).flatMap((d) => { const n = Math.max(1, Math.round(d.b)); return Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n - 0.5) * d.b; return { x: d.x + d.c * u, z: d.z + d.s * u, y0: d.y0, y1: d.y1 }; }); });
  it.each(LINIEN.map((s) => [s.name, s] as const))('%s führt von First zu First bis ins Kissen', (_n, s) => {
    const f = linieFahren(s, s.oben!, huerden);
    expect(f.warum).toBeUndefined();
    expect([f.geschafft, f.fuss]).toEqual([true, 0]);
  });
  it('der Aufzug steht frei an der Wand und endet auf dem Steg', () => {
    for (const l of LINIENBAU) { const a = aufzug(l); expect(nahe(a.unten.x, a.unten.z, 0.6).length, l.name).toBe(0); expect(standHoehe(a.oben.x, a.oben.z, a.oben.y + 0.5), l.name).toBeCloseTo(a.oben.y, 1); expect(a.oben.y - a.unten.y).toBeGreaterThan(8); }
  });
});

describe('Rennen, Shows, Ventilkappen', () => {
  it.each(RADRENNEN.map((r) => [r.name, r] as const))('%s geht mit jedem Rad, Gold mit dem ersten', (_n, r) => {
    for (const q of RAEDER) expect(rennenFahren(r.start, r.ringe, q.werte).geschafft, q.name).toBe(true);
    expect(rennenFahren(r.start, r.ringe).zeit).toBeLessThan(r.gold);
  });
  it('eine Show belohnt Abwechslung, nicht Sturheit', () => {
    for (const s of RADSHOWS.slice(0, 3)) { const [klug, stur] = [radkuerLauf(s.ort, 'klug'), radkuerLauf(s.ort, 'stur')]; expect(klug.punkte, s.name).toBeGreaterThan(s.marken[2]); expect(stur.punkte, s.name).toBeLessThan(s.marken[0]); }
  });
  it('dreißig Kappen, jede vom Boden aus erreichbar', () => {
    expect(KAPPEN).toHaveLength(30);
    expect(new Set(KAPPEN.map((q) => q.id)).size).toBe(30);
    for (const k of KAPPEN) {
      const d = dingeNah(k.x, k.z, 0.1).find((q) => Math.abs(q.y1 - k.y) < 0.01)!;
      const wege = [0, 1, 2, 3].map((i) => { const a = Math.atan2(d.s, d.c) + (i * Math.PI) / 2; const r = (i % 2 ? d.t : d.b) / 2 + 1.7; const [x, z] = [d.x + Math.cos(a) * r, d.z + Math.sin(a) * r]; return absprünge(heldAmStart({ x, z, y: grund(x, z), modus: 'boden', rad: neuesRad() }), { ...k, r: 1, blick: 0 }).length; });
      expect(Math.max(...wege), `${k.id} ${d.art}`).toBeGreaterThan(5);
    }
  });
});

describe('Geschichte auf dem Rad', () => {
  it('hat sieben Kapitel, und jeder, der spricht, steht wirklich da', () => {
    expect(RADGESCHICHTE).toHaveLength(7);
    for (const a of RADGESCHICHTE) for (const s of a.stufen) if (s.art === 'reden') for (const q of s.zeilen) if (q.wer !== 'Flo' && q.wer !== 'Juno' && !ausDerBande(q.wer)) expect(() => steckbrief(q.wer as Parameters<typeof steckbrief>[0]), q.wer).not.toThrow();
    for (const a of RADGESCHICHTE) { expect(nahe(a.start.x, a.start.z, 0.5).length, a.titel).toBe(0); expect(Math.abs(bodenHoehe(a.start.x, a.start.z, a.start.y + 0.5) - a.start.y), a.titel).toBeLessThan(0.6); }
  });
  it('jede Fahrt ist in der Zeit zu schaffen', () => {
    for (const a of RADGESCHICHTE) { let vor = a.start; for (const s of a.stufen) { if (s.art === 'hin' && s.frist) expect((Math.hypot(s.ort.x - vor.x, s.ort.z - vor.z) * 1.35) / 9.5, s.ziel).toBeLessThan(s.frist); if ('ort' in s && s.ort) vor = s.ort; } }
    expect(BUDEN.length + PERSONEN.length).toBeGreaterThan(8);
  });
});

describe('Werkstatt', () => {
  const s: Stand = { ...STAND_NEU, taler: 400 };
  it('verkauft Räder, Lacke und Helme und merkt sich die Wahl', () => {
    expect(radGehoert(s, { art: 'rad', id: 'twenty' })).toBe(true);
    const n = radKaufen(s, { art: 'rad', id: 'dirt' });
    expect([n.taler, n.rad.modell, n.rad.lack, n.rad.besitz]).toEqual([40, 'dirt', 'moos', ['rad-dirt']]);
    expect(radKaufen(n, { art: 'rad', id: 'berg' })).toBe(n);
    expect(radNehmen(n, { art: 'rad', id: 'twenty' }).rad.modell).toBe('twenty');
    expect(standBereinigen(JSON.parse(JSON.stringify(n))).rad).toEqual(n.rad);
  });
  it('den goldenen Floh und das Klapprad gibt es nur zu gewinnen', () => {
    for (const id of ['gold', 'klapp']) { expect(radGehoert({ ...s, taler: 9999 }, { art: 'rad', id })).toBe(false); expect(radKaufen({ ...s, taler: 9999 }, { art: 'rad', id }).rad.modell).toBe('twenty'); }
    const alle = { ...s, rad: { ...s.rad, kapitel: 7, sektionen: Object.fromEntries(SEKTIONEN.map((q) => [q.id, 3])) } };
    for (const id of ['gold', 'klapp']) expect(radGehoert(alle, { art: 'rad', id })).toBe(true);
  });
  it('verkauft Teile, baut sie an jedes Rad und erkennt Unsinn', () => {
    let n = radKaufen(s, { art: 'reifen', id: 'glatt' });
    expect([n.taler, n.rad.teile.reifen, n.rad.besitz]).toEqual([280, 'glatt', ['reifen-glatt']]);
    expect(radWerte(n).tempo).toBeGreaterThan(radWerte(s).tempo);
    n = radKaufen(n, { art: 'extra', id: 'funken' }); expect(n.rad.teile.extra).toBe('funken');
    expect(radKaufen(n, { art: 'felge', id: 'licht' })).toBe(n);
    expect(radNehmen(n, { art: 'rad', id: 'twenty' }).rad.teile).toEqual(n.rad.teile);
    expect(radNehmen(n, { art: 'reifen', id: 'serie' }).rad.teile.reifen).toBe('serie');
    expect(standBereinigen(JSON.parse(JSON.stringify(n))).rad).toEqual(n.rad);
    expect(standBereinigen({ ...n, rad: { ...n.rad, teile: { reifen: 'glut', felge: 5, extra: 'rakete' } } }).rad.teile).toEqual(TEILE_SERIE);
    expect(teileSauber({ reifen: '<b>', lenker: 'gold' })).toEqual({ ...TEILE_SERIE, lenker: 'gold' });
    expect(new Set(RADTEILE.map((q) => `${q.platz}-${q.id}`)).size).toBe(RADTEILE.length);
  });
  it('wirft Unsinn aus dem Spielstand', () => {
    const n = standBereinigen({ begonnen: true, rad: { modell: 'gold', lack: 'x', kapitel: 99, kappen: ['kappe-1', 'nein'], sektionen: { 't-0': 2, 't-1': 7, foo: 3 }, besitz: ['rad-gold', 'helm-orange'] } }).rad;
    expect([n.modell, n.lack, n.kapitel, n.kappen, n.besitz]).toEqual(['twenty', 'nacht', RADGESCHICHTE.length, ['kappe-1'], ['helm-orange']]);
    expect(Object.keys(n.sektionen)).toEqual(['t-0']);
    expect(standBereinigen({ begonnen: true }).rad).toEqual(STAND_NEU.rad);
  });
  it('auf dem Rad trägt Flo immer einen Helm, und jedes Rad fährt sich anders', () => {
    expect(radOutfit(s).kopf).toBe('radhelm');
    expect(new Set(RAEDER.map((q) => JSON.stringify(q.werte))).size).toBe(RAEDER.length);
    for (const l of [RAEDER, LACKE, HELME]) expect(new Set(l.map((q) => q.id)).size).toBe(l.length);
    expect(radWerte({ ...s, rad: { ...s.rad, modell: 'berg' } }).tempo).toBeGreaterThan(radWerte(s).tempo * 1.2);
    expect(aufsRad(markt(), 2).rad!.art).toBe(2);
  });
});
