import { describe, expect, it } from 'vitest';
import {
  ARTEN, DRIFT_FRIST, HART, KISTEN, LIEFERORTE, SICHERN_NACH, STUFEN, TOR_RADIUS, auftragErzeugen, auftragTakt, laufAmStart, offen,
  route, standBereinigen, sterneGesamt, verbuchen, type Auftrag, type Ereignis, type Lauf,
} from './auftrag';
import { botFahren } from './bot';
import { KEINE_EINGABE, autoAmStart, autoTakt, type Auto } from './fahren';
import { ORT, abstandQuer, hindernisseNah } from './ort';
import { menschenAmStart, menschenTakt, ringAbstand, verkehrAmStart, verkehrKaesten, verkehrTakt } from './verkehr';

const DT = 1 / 60;
const MESSEN = (globalThis as { process?: { env: Record<string, string> } }).process?.env.MESSEN;
const still = (x: number, z: number, mehr: Partial<Auto> = {}): Auto => ({ ...autoAmStart(), x, z, ...mehr });

/** Fährt einen ganzen Auftrag im echten Verkehr. `warten` verschiebt den Verkehr gegen den Start. */
const unfaelle: string[] = [];
function spielen(auftrag: Auftrag, start: Auto, mut: number, warten = 0) {
  let v = verkehrAmStart();
  for (let i = 0; i < warten * 60; i++) v = verkehrTakt(v, start, DT);
  let a = start;
  let l = laufAmStart(auftrag);
  let hinfahrt = 0;
  let steht = 0;
  let geduld = 0;
  let rueck = 0;
  for (let i = 0; i < 60 * 260 && l.ausgang === 'offen'; i++) {
    const n = l.naechstes;
    v = verkehrTakt(v, a, DT);
    let e = botFahren(a, auftrag.ziele[n]!, auftrag.ziele[n + 1] ?? null, auftrag.art === 'lieferung', geduld > 3 ? v.filter((w) => Math.abs(ringAbstand(w.z - a.z)) < 13) : v, mut);
    // Wer irgendwo ansteht, setzt ein Stück zurück.
    steht = Math.abs(a.v) < 0.4 ? steht + DT : 0;
    // Irgendwann traut man sich in die Lücke: Der Verkehr bremst für einen.
    geduld = Math.abs(a.v) < 1.5 ? geduld + DT : Math.max(0, geduld - DT * 2);
    if (steht > 2.5) rueck = 1.4;
    if (rueck > 0) {
      rueck -= DT;
      e = { lenken: -Math.sign(e.lenken), gas: 0, bremse: 1, handbremse: false };
    }
    a = autoTakt(a, e, DT, [...hindernisseNah(a.z), ...verkehrKaesten(v, a.z)]);
    const k = l.kisten;
    l = auftragTakt(l, a, DT).lauf;
    if (l.kisten < k) unfaelle.push(`${auftrag.stufe}/${n} x${a.x.toFixed(1)} z${(((a.z % 240) + 240) % 240).toFixed(1)} v${a.v.toFixed(0)} auto${verkehrKaesten(v, a.z).filter((q) => Math.hypot(q.x - a.x, q.z - a.z) < 5.5).length}`);
    if (!l.laeuft) hinfahrt += DT;
  }
  return { l, a, hinfahrt };
}

describe('Aufträge erzeugen', () => {
  const starts = [still(5, 40), still(-3, -777, { blick: Math.PI }), still(-30, 95), still(20, 120, { blick: -1.5 })];

  it('stellt kein Ziel in ein Hindernis und keines hinter das vorige', () => {
    for (const s of starts) {
      for (const art of ['lieferung', 'rennen'] as const) {
        for (let stufe = 1; stufe <= STUFEN; stufe++) {
          const a = auftragErzeugen(art, stufe, s);
          const d = Math.cos(s.blick) >= 0 ? -1 : 1;
          a.ziele.forEach((z, i) => {
            for (const k of hindernisseNah(z.z)) {
              const dx = Math.max(0, Math.abs(z.x - k.x) - k.breite / 2);
              const dz = Math.max(0, Math.abs(z.z - k.z) - k.tiefe / 2);
              expect(Math.hypot(dx, dz), `${art} ${stufe} Ziel ${i}`).toBeGreaterThan(1.6);
            }
            if (i > 0) expect((z.z - a.ziele[i - 1]!.z) * d).toBeGreaterThan(-0.01);
          });
          expect((a.ziele[0]!.z - s.z) * d).toBeGreaterThan(20);
          expect(a.frist).toBeGreaterThan(8);
        }
      }
    }
  });
  it('hält die Durchfahrten zum Strand frei', () => {
    for (const p of ORT.palmen) if (p.x < -9) expect(abstandQuer(p.z)).toBeGreaterThan(4);
  });
  it('bleibt bei einer Ausfahrt, statt im letzten Augenblick umzuspringen', () => {
    for (const nach of [{ x: 13.5, z: 120 }, { x: 4, z: 90 }]) {
      for (let z = 0; z < 8; z += 0.5) {
        expect(route({ x: -25, z }, nach).some((p) => p.x === -3 && p.z === 0), `${z}`).toBe(true);
      }
    }
  });
  it('führt nie durch Mauer oder Häuser', () => {
    const orte = [...LIEFERORTE, { x: 4, z: 50 }, { x: -4, z: 190 }, { x: -17, z: 0 }];
    for (const von of orte) {
      for (const nach of orte) {
        let p: { x: number; z: number } = von;
        for (const q of route(von, nach)) {
          for (let t = 0; t <= 1; t += 0.01) {
            const x = p.x + (q.x - p.x) * t;
            const z = p.z + (q.z - p.z) * t;
            if (Math.abs(x + 22.6) < 1 || x > 12) expect(abstandQuer(z), `${x} ${z}`).toBeLessThan(7);
          }
          p = q;
        }
      }
    }
  });
});

describe('Ein Fahrer mit Augenmaß', () => {
  // Der wichtigste Test: jeder Auftrag, mit Verkehr, von verschiedenen Stellen.
  for (const art of ['lieferung', 'rennen'] as const) {
    it(`schafft jede Stufe: ${art}`, () => {
      const zeilen: string[] = [];
      for (let stufe = 1; stufe <= STUFEN; stufe++) {
        for (const [s, warten] of [[still(5, 40), 0], [still(-4, 300, { blick: Math.PI }), 13], [still(5, -160), 31]] as const) {
          const auftrag = auftragErzeugen(art, stufe, s);
          const { l, hinfahrt } = spielen(auftrag, s, 24, warten);
          zeilen.push(`${stufe}: ${l.ausgang} rest ${l.rest.toFixed(0)}/${auftrag.frist} kisten ${l.kisten} ziel ${l.naechstes}/${auftrag.ziele.length} hin ${hinfahrt.toFixed(0)}`);
        }
      }
      if (MESSEN) console.info(`\n${art}\n${zeilen.join('\n')}\n${unfaelle.splice(0).join('\n')}`);
      for (const z of zeilen) expect(z).toContain('geschafft');
    }, 180000);
    it(`scheitert auf Stufe 5, wenn er trödelt: ${art}`, () => {
      const s = still(5, 40);
      expect(spielen(auftragErzeugen(art, 5, s), s, 7).l.ausgang).toBe('zeit');
    }, 180000);
  }
});

describe('Lieferung', () => {
  const auftrag = auftragErzeugen('lieferung', 1, still(5, 40));
  const [laden, bringen] = auftrag.ziele as [Auftrag['ziele'][0], Auftrag['ziele'][0]];
  const beladen = () => auftragTakt(laufAmStart(auftrag), still(laden.x, laden.z), DT).lauf;

  it('startet die Uhr erst beim Laden, und nur im Stehen', () => {
    let l = laufAmStart(auftrag);
    for (let i = 0; i < 600; i++) l = auftragTakt(l, still(5, 40), DT).lauf;
    expect(l.rest).toBe(auftrag.frist);
    expect(auftragTakt(l, still(laden.x, laden.z, { v: 9 }), DT).ereignis).toBe(null);
    expect(auftragTakt(l, still(laden.x, laden.z), DT).ereignis).toBe('geladen');
  });
  it('kostet je hartem Stoß genau eine Kiste, ein Streifen keine', () => {
    let l = beladen();
    l = auftragTakt(l, still(0, 0, { stoss: HART - 0.05 }), DT).lauf;
    expect(l.kisten).toBe(KISTEN);
    for (let i = 0; i < 20; i++) l = auftragTakt(l, still(0, 0, { stoss: 1 - i * 0.04 }), DT).lauf;
    expect(l.kisten).toBe(KISTEN - 1);
  });
  it('endet mit Bruch, wenn die letzte Kiste fällt', () => {
    let l = beladen();
    for (let k = 0; k < KISTEN; k++) {
      l = auftragTakt(l, still(0, 0, { stoss: 1 }), DT).lauf;
      for (let i = 0; i < 100; i++) l = auftragTakt(l, still(0, 0), DT).lauf;
    }
    expect(l).toMatchObject({ ausgang: 'bruch', sterne: 0 });
  });
  it('gibt drei Sterne nur für schnell und heil', () => {
    expect(auftragTakt(beladen(), still(bringen.x, bringen.z), DT).lauf).toMatchObject({ ausgang: 'geschafft', sterne: 3 });
    const lahm: Lauf = { ...beladen(), rest: 1, kisten: 2 };
    expect(auftragTakt(lahm, still(bringen.x, bringen.z), DT).lauf.sterne).toBe(1);
  });
  it('zählt Ankommen im letzten Augenblick als angekommen', () => {
    expect(auftragTakt({ ...beladen(), rest: DT / 2 }, still(bringen.x, bringen.z), DT).lauf.ausgang).toBe('geschafft');
  });
});

describe('Rennen', () => {
  it('zählt Tore nur der Reihe nach', () => {
    const auftrag = auftragErzeugen('rennen', 1, still(5, 40));
    const l = laufAmStart(auftrag);
    const [eins, zwei] = auftrag.ziele;
    expect(auftragTakt(l, still(zwei!.x, zwei!.z, { v: 30 }), DT).ereignis).toBe(null);
    expect(auftragTakt(l, still(eins!.x + TOR_RADIUS - 0.1, eins!.z, { v: 30 }), DT).ereignis).toBe('tor');
  });
});

describe('Drift', () => {
  const auftrag = auftragErzeugen('drift', 1, still(5, 40));
  const quer = still(0, 0, { v: 15, rutsch: 6 });
  const lang = (l: Lauf, a: Auto, s: number) => {
    const e: Ereignis[] = [];
    for (let t = 0; t < s; t += DT) {
      const n = auftragTakt(l, a, DT);
      l = n.lauf;
      if (n.ereignis) e.push(n.ereignis);
    }
    return { l, e };
  };
  it('schreibt die Kette erst nach einer kurzen Ruhe gut', () => {
    const a = lang(laufAmStart(auftrag), quer, 2);
    expect(a.l.punkte).toBe(0);
    expect(a.l.kette).toBeGreaterThan(50);
    const b = lang(a.l, still(0, 0, { v: 15 }), SICHERN_NACH + 0.1);
    expect(b.e).toEqual(['kette']);
    expect(b.l.punkte).toBe(Math.round(a.l.kette));
  });
  it('löscht nur die offene Kette bei einem Stoß', () => {
    const a = lang(laufAmStart(auftrag), quer, 2).l;
    const b = auftragTakt({ ...a, punkte: 77 }, { ...quer, stoss: 1 }, DT);
    expect(b.ereignis).toBe('riss');
    expect(b.lauf).toMatchObject({ punkte: 77, kette: 0 });
  });
  it('belohnt eine lange Kette mehr als zwei halbe', () => {
    const eine = lang(laufAmStart(auftrag), quer, 4).l.kette;
    expect(eine).toBeGreaterThan(lang(laufAmStart(auftrag), quer, 2).l.kette * 2.4);
  });
  /** Fährt Kreise am Strand. `druck`/`takt`: wie lange die Handbremse in jedem Takt gedrückt ist. */
  const kreisen = (druck: number, takt: number) => {
    let a = still(-34, 60);
    let l = laufAmStart(auftragErzeugen('drift', 5, a));
    for (let i = 0; i < 60 * 60 && l.ausgang === 'offen'; i++) {
      const t = (i / 60) % takt;
      a = autoTakt(a, { lenken: 1, gas: 1, bremse: 0, handbremse: t < druck }, DT, []);
      l = auftragTakt(l, { ...a, x: -34 }, DT).lauf;
    }
    return l.punkte;
  };
  it('gibt mit nur einem Daumen Sterne, die besten aber nur mit dem Drift-Knopf', () => {
    const daumen = kreisen(0, 1);
    const knopf = kreisen(0.7, 1.9);
    if (MESSEN) console.info(`Drift Daumen ${daumen} Knopf ${knopf} ${kreisen(1.2, 3)} ${kreisen(0.4, 1.5)}`);
    const marken = auftragErzeugen('drift', 5, still(5, 40)).marken;
    expect(daumen).toBeGreaterThan(marken[0]);
    expect(daumen).toBeLessThan(marken[2]);
    expect(knopf).toBeGreaterThan(marken[2]);
  });
  it('lässt die Uhr stehen, solange niemand rutscht', () => {
    let a = still(3, 40);
    let l = laufAmStart(auftrag);
    for (let i = 0; i < 600; i++) {
      a = autoTakt(a, { ...KEINE_EINGABE, gas: 0.5 }, DT, []);
      l = auftragTakt(l, a, DT).lauf;
    }
    expect(l.rest).toBe(DRIFT_FRIST);
  });
});

describe('Spielstand', () => {
  it('übersteht Unsinn im Speicher', () => {
    for (const roh of [null, 7, 'x', { rennen: 'nein' }, { rennen: [9, -2, NaN, '3'] }]) {
      const s = standBereinigen(roh);
      for (const a of ARTEN) for (const w of s[a]) expect([0, 1, 2, 3]).toContain(w);
    }
  });
  it('schaltet die nächste Stufe mit dem ersten Stern frei und zahlt nur neue Sterne voll', () => {
    const leer = standBereinigen(null);
    expect(offen(leer, 'rennen', 1)).toBe(true);
    expect(offen(leer, 'rennen', 2)).toBe(false);
    const l: Lauf = { ...laufAmStart(auftragErzeugen('rennen', 1, still(5, 40))), ausgang: 'geschafft', sterne: 2 };
    const a = verbuchen(leer, l);
    expect(a.xp).toBe(50);
    expect(offen(a.stand, 'rennen', 2)).toBe(true);
    const b = verbuchen(a.stand, { ...l, sterne: 1 });
    expect(b.xp).toBe(10);
    expect(sterneGesamt(b.stand)).toBe(2);
  });
});

it('Fußgänger bleiben auch bei Aufträgen unversehrt', () => {
  let alle = menschenAmStart();
  for (let i = 0; i < 1200; i++) {
    const a = { x: 21 - i * 0.03, z: 120, v: 15 };
    alle = menschenTakt(alle, a, DT);
    for (const m of alle) expect(Math.hypot(m.x - a.x, ((m.z - 120 + 720) % 480) - 240)).toBeGreaterThan(2.2);
  }
});
