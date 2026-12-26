import { describe, expect, it } from 'vitest';
import { GESCHICHTE, auftragTakt, kuerauftrag, laufAnfang } from './auftrag';
import { heldAmStart, type Ereignis } from './bewegung';
import { kuerLauf } from './bot';
import { dingeNah } from './dinge';
import { BUDEN, KUEREN, RENNEN, SPRUENGE } from './orte';
import { PERSONEN, personOrt } from './personen';
import { nahe } from './stadt';
import { FERTIG, KUER_LEER, MAL_MAX, OFFEN, GROSSE, HALTEN, RADTRICKS, TRICKARTEN, TRICKS, kuerLohn, kuerSterne, kuerTakt, malVon, passt, topf, trickAus, trickWisch, type Kuer, type KuerEreignis, type TrickArt } from './tricks';

const [LUFT, BODEN, WAND] = [{ modus: 'luft', rollt: 0 }, { modus: 'boden', rollt: 0 }, { modus: 'wand', rollt: 0 }] as const;
const dt = 1 / 60;
/** Lässt Zeit vergehen; getippt wird nur im ersten Bild. */
function lauf(k: Kuer, h: Parameters<typeof kuerTakt>[1], sek: number, art: TrickArt | null = null, bewegt: Ereignis[] = []) {
  const alle: KuerEreignis[] = [];
  for (let t = 0; t < sek; t += dt) { const e = kuerTakt(k, h, { druck: t === 0 && art ? { art, seite: 1 } : null, bewegt: t === 0 ? bewegt : [] }, dt); k = e.k; alle.push(...e.ereignisse); }
  return { k, alle };
}
const dreh = (k: Kuer, art: TrickArt) => lauf(k, LUFT, TRICKS[art].dauer + 0.05, art).k;

describe('Tricks', () => {
  it('liest den Trick aus der Stickrichtung', () => {
    expect([trickAus(0, 0), trickAus(1, 0), trickAus(-1, 0), trickAus(0, 1), trickAus(0, -1), trickAus(0.7, 0.7), trickAus(0.7, -0.7)].map((q) => `${q.art}${q.seite}`)).toEqual(['griff1', 'salto1', 'rueck1', 'schraube1', 'schraube-1', 'cork1', 'cork-1']);
  });
  it('liest den großen Trick aus der Wischrichtung', () => {
    expect([trickWisch(3, -40), trickWisch(-4, 40), trickWisch(40, 5), trickWisch(-40, 5)].map((q) => `${q.art}${q.seite}`)).toEqual(['doppel1', 'strecke1', 'voll1', 'voll-1']);
  });
  it('gibt den großen Tricks mehr je Sekunde als den schnellen', () => {
    for (const l of [TRICKS, RADTRICKS]) { const je = (a: TrickArt) => l[a].punkte / l[a].dauer; const schnell = TRICKARTEN.reduce((n, a) => n + je(a), 0) / TRICKARTEN.length; for (const a of GROSSE) expect(je(a), l[a].name).toBeGreaterThan(schnell); }
  });
  it('hält, solange der Finger liegt, und zählt jede Sekunde', () => {
    const halte = (sek: number) => { let k = KUER_LEER; for (let t = 0; t < sek + 0.8; t += dt) k = kuerTakt(k, LUFT, { druck: t === 0 ? { art: 'halten', seite: 1 } : null, bewegt: [], haelt: t < sek + TRICKS.halten.dauer / 2 }, dt).k; return topf(k); };
    expect(halte(0)).toBeCloseTo(TRICKS.halten.punkte, -1);
    expect(halte(1)).toBeCloseTo(TRICKS.halten.punkte + HALTEN, -1);
    expect(halte(5)).toBe(TRICKS.halten.punkte + 2 * HALTEN);
    // Wer nicht rechtzeitig loslässt, fällt.
    let k = dreh(KUER_LEER, 'salto');
    for (let t = 0; t < 0.6; t += dt) k = kuerTakt(k, LUFT, { druck: t === 0 ? { art: 'halten', seite: 1 } : null, bewegt: [], haelt: true }, dt).k;
    expect(kuerTakt(k, BODEN, { druck: null, bewegt: [], haelt: true }, dt).ereignisse).toEqual([{ was: 'sturz', verloren: 100 }]);
  });
  it('bringt von der Wand mehr, gilt aber als derselbe Trick', () => {
    const k = lauf(KUER_LEER, LUFT, dt, null, ['wandsprung']).k;
    const e = lauf(k, LUFT, 0.7, 'salto');
    expect(e.k.teile).toEqual([{ id: 'w-salto', name: 'Salto vorwärts von der Wand', punkte: 140 }]);
    const zwei = dreh(e.k, 'salto');
    expect([malVon(zwei), zwei.teile[1]!.punkte]).toEqual([1, 50]);
  });
  it('bringt für längere Tricks mehr', () => {
    const l = TRICKARTEN.map((a) => TRICKS[a]);
    for (let i = 1; i < l.length; i++) { expect(l[i]!.dauer).toBeGreaterThan(l[i - 1]!.dauer); expect(l[i]!.punkte).toBeGreaterThan(l[i - 1]!.punkte); }
  });
  it('zählt die Kür erst nach einem ruhigen Augenblick am Boden', () => {
    const k = dreh(KUER_LEER, 'salto');
    expect(topf(k)).toBe(100);
    const frueh = lauf(k, BODEN, OFFEN - 0.1);
    expect(frueh.alle).toEqual([]);
    const ende = lauf(k, BODEN, OFFEN + 0.1);
    expect(ende.alle).toEqual([{ was: 'gezaehlt', punkte: 100, mal: 1, teile: 1 }]);
    expect(ende.k).toEqual(KUER_LEER);
  });
  it('nimmt alles weg, wenn man mitten im Trick aufsetzt', () => {
    let k = dreh(dreh(KUER_LEER, 'salto'), 'griff');
    expect(topf(k)).toBe(320);
    k = lauf(k, LUFT, TRICKS.cork.dauer * 0.6, 'cork').k;
    expect(lauf(k, BODEN, dt).alle).toEqual([{ was: 'sturz', verloren: 320 }]);
  });
  it('lässt einen fast fertigen Trick gelten', () => {
    const k = lauf(KUER_LEER, LUFT, TRICKS.salto.dauer * (FERTIG + 0.05), 'salto').k;
    expect(lauf(k, BODEN, dt).alle[0]).toMatchObject({ was: 'fertig', art: 'salto' });
  });
  it('kennt den Notausgang: Wand und Stampfer kosten nur den Trick', () => {
    const k = lauf(dreh(KUER_LEER, 'salto'), LUFT, 0.3, 'cork').k;
    for (const h of [WAND, { modus: 'luft', rollt: 0.3 } as const]) { const e = lauf(k, h, dt); expect(e.alle).toEqual([]); expect(e.k.trick).toBeNull(); expect(topf(e.k)).toBe(100); }
  });
  it('belohnt Abwechslung und halbiert Wiederholungen', () => {
    const dreimal = dreh(dreh(dreh(KUER_LEER, 'salto'), 'salto'), 'salto');
    expect([topf(dreimal), malVon(dreimal)]).toEqual([175, 1]);
    const bunt = dreh(dreh(dreh(KUER_LEER, 'salto'), 'rueck'), 'schraube');
    expect([topf(bunt), malVon(bunt)]).toEqual([900, 3]);
  });
  it('rechnet die Stadt mit, aber nur zu einem Trick', () => {
    expect(lauf(KUER_LEER, WAND, dt, null, ['wand']).k.teile).toEqual([]);
    const k = lauf(dreh(KUER_LEER, 'salto'), WAND, dt, null, ['wand']).k;
    expect([topf(k), malVon(k)]).toEqual([250, 2]);
  });
  it('merkt sich einen etwas zu frühen Tipp', () => {
    const halb = lauf(KUER_LEER, LUFT, TRICKS.salto.dauer * 0.7, 'salto').k;
    const e = lauf(halb, LUFT, 0.4, 'griff');
    expect(e.alle.map((q) => q.was)).toEqual(['fertig', 'los']);
  });
  it('verliert die Kür im Fluss', () => { expect(lauf(dreh(KUER_LEER, 'salto'), BODEN, dt, null, ['wasser']).alle).toEqual([{ was: 'sturz', verloren: 100 }]); });
  it('deckelt Vielfaches und Lohn', () => {
    const viele: Ereignis[] = ['wand', 'wandsprung', 'stange', 'seil', 'feder', 'perfekt', 'satz', 'gleiten', 'sauber'];
    // Ein einziger Trick zieht nur zwei Kunststücke mit der Stadt mit. Erst mit dreien geht es bis ganz nach oben.
    expect(malVon(lauf(dreh(KUER_LEER, 'salto'), WAND, dt, null, viele).k)).toBe(3);
    expect(malVon(lauf(dreh(dreh(dreh(KUER_LEER, 'salto'), 'rueck'), 'cork'), WAND, dt, null, viele).k)).toBe(MAL_MAX);
    expect(kuerLohn(1e6)).toEqual({ taler: 3, xp: 10 });
  });
  it('sagt, ob die Zeit noch reicht', () => { expect([passt('griff', 0.35), passt('cork', 0.35)]).toEqual([true, false]); });
});

describe('Kürplätze', () => {
  it('liegen frei und stehen niemandem im Weg', () => {
    for (const q of KUEREN) {
      expect(nahe(q.ort.x, q.ort.z, 2).length + dingeNah(q.ort.x, q.ort.z, 1.5).length, q.name).toBe(0);
      for (const r of RENNEN) expect(Math.hypot(r.start.x - q.ort.x, r.start.z - q.ort.z), `${q.name} ${r.name}`).toBeGreaterThan(15);
      for (const b of BUDEN) expect(Math.hypot(b.x - q.ort.x, b.z - q.ort.z), q.name).toBeGreaterThan(8);
      for (const s of SPRUENGE) expect(Math.hypot(s.von.x - q.ort.x, s.von.y - q.ort.y, s.von.z - q.ort.z), q.name).toBeGreaterThan(10);
      for (const p of PERSONEN) { const o = personOrt(p, 0); expect(Math.hypot(o.x - q.ort.x, o.z - q.ort.z), `${q.name} ${p.id}`).toBeGreaterThan(7); }
      for (const g of GESCHICHTE) expect(Math.hypot(g.start.x - q.ort.x, g.start.z - q.ort.z), `${q.name} ${g.titel}`).toBeGreaterThan(12);
    }
  });
  const anfaenger = { luft: 0.2, vielfalt: true, genug: 2, traege: 0.4 };
  const sicher = { luft: 0.15, vielfalt: true, genug: 5, traege: 0.25 };
  it('gibt einem Anfänger mindestens einen Stern und einem sicheren Spieler überall drei', () => {
    for (const q of KUEREN) { expect(kuerSterne(kuerLauf(q.ort, 40, anfaenger).punkte, q.marken), q.name).toBeGreaterThan(0); expect(kuerSterne(kuerLauf(q.ort, 40, sicher).punkte, q.marken), q.name).toBe(3); }
  }, 120000);
  it('lohnt weder stures noch blindes Tippen', () => {
    for (const q of KUEREN.slice(0, 5)) {
      const gut = kuerLauf(q.ort, 40, sicher).punkte;
      const stur = kuerLauf(q.ort, 40, { ...sicher, vielfalt: false }).punkte;
      const blind = kuerLauf(q.ort, 40, { luft: -1, vielfalt: true, genug: 9, traege: 0.1 });
      expect(stur, q.name).toBeLessThan(gut * 0.4);
      expect(blind.punkte, q.name).toBeLessThan(gut * 0.8);
      expect(blind.stuerze, q.name).toBeGreaterThan(1);
    }
  }, 120000);
  it('startet die Uhr mit dem ersten Sprung und wartet auf eine offene Kür', () => {
    const a = kuerauftrag(KUEREN[0]!);
    const boden = heldAmStart({ modus: 'boden' }); const luft = heldAmStart({ modus: 'luft', y: 3 });
    let l = laufAnfang(a);
    const t = (h: typeof boden, p: Parameters<typeof auftragTakt>[2], sek: number) => { const e = auftragTakt(l, h, p, sek); l = e.l; return e.meldung; };
    t(boden, {}, 5); expect(l.uhr).toBe(0);
    t(luft, {}, 0.1); t(luft, { kuer: 3000 }, 39); expect([l.zahl, l.uhr]).toEqual([3000, 39]);
    expect(t(luft, { offen: true }, 2)).toBeNull();
    expect(t(boden, { kuer: 1000 }, 0.1)).toBe('geschafft');
    expect(l.zahl).toBe(4000);
    l = { ...laufAnfang(a), aktiv: true, zahl: 900, uhr: 40 };
    expect(t(boden, {}, 0.1)).toBe('gescheitert');
  });
});
