import { describe, expect, it } from 'vitest';
import { rng } from '../core/rng';
import { HAUSFRONT, L, ORT, SPERRE_X, WASSERKANTE, abstandQuer, grund, hindernisseNah } from './ort';
import { KEINE_EINGABE, KREIS, KREISE, V_MAX, autoAmStart, autoTakt, stickLesen, type Auto, type Eingabe } from './fahren';
import {
  MENSCH_ABSTAND, WAGEN_LAENGE, menschenAmStart, menschenTakt, ringAbstand, verkehrAmStart, verkehrKaesten, verkehrTakt,
} from './verkehr';

const DT = 1 / 60;
const fahren = (a: Auto, e: Partial<Eingabe>, s: number, frei = false) => {
  for (let t = 0; t < s; t += DT) a = autoTakt(a, { ...KEINE_EINGABE, ...e }, DT, frei ? [] : hindernisseNah(a.z));
  return a;
};
const tiefe = (a: Auto, kaesten = hindernisseNah(a.z)) => {
  let t = 0;
  for (const s of KREISE) {
    const x = a.x - Math.sin(a.blick) * s;
    const z = a.z - Math.cos(a.blick) * s;
    for (const k of kaesten) {
      const nx = Math.max(k.x - k.breite / 2, Math.min(x, k.x + k.breite / 2));
      const nz = Math.max(k.z - k.tiefe / 2, Math.min(z, k.z + k.tiefe / 2));
      t = Math.max(t, KREIS - Math.hypot(x - nx, z - nz));
    }
  }
  return t;
};

describe('Grundriss', () => {
  it('wiederholt sich nahtlos', () => {
    for (const z of [0, 37, 119, 200]) {
      const a = hindernisseNah(z).map((k) => [k.x, k.z - z].map((n) => n.toFixed(3)).join()).sort();
      const b = hindernisseNah(z + 5 * L).map((k) => [k.x, k.z - z - 5 * L].map((n) => n.toFixed(3)).join()).sort();
      expect(b).toEqual(a);
      expect(grund(20, z)).toBe(grund(20, z - 3 * L));
    }
  });
  it('hält Fahrspuren und Querstraßen frei', () => {
    for (let z = 0; z < L; z++) {
      for (const k of hindernisseNah(z, 1)) {
        expect(Math.abs(k.x) - k.breite / 2).toBeGreaterThan(6.3);
        // Volle Breite der Einmündung, nicht nur ihre Mitte; allein die Sperre am Ende darf dort stehen.
        if (k.x > 0 && k.x < SPERRE_X) expect(abstandQuer(k.z) - k.tiefe / 2).toBeGreaterThan(7);
      }
    }
    for (const h of ORT.haeuser) expect(abstandQuer(h.z) - h.laenge / 2).toBeGreaterThan(7);
  });
});

describe('Fahren', () => {
  it('beschleunigt, bleibt unter dem Höchsttempo, bremst und fährt rückwärts', () => {
    const schnell = fahren(autoAmStart(), { gas: 1 }, 12, true);
    expect(schnell.v).toBeGreaterThan(V_MAX * 0.85);
    expect(schnell.v).toBeLessThanOrEqual(V_MAX);
    expect(fahren(schnell, { bremse: 1 }, 1.5, true).v).toBeLessThan(V_MAX * 0.5);
    const zurueck = fahren(autoAmStart(), { bremse: 1 }, 3, true);
    expect(zurueck.v).toBeLessThan(-3);
    expect(zurueck.v).toBeGreaterThan(-9);
    const steht = fahren(autoAmStart(), {}, 2);
    expect(Math.hypot(steht.x - 5, steht.z - 40, steht.v)).toBe(0);
  });
  it('lenkt nach rechts, wenn man nach rechts drückt', () => {
    const a = fahren(autoAmStart(), { gas: 0.6, lenken: 0.5 }, 1.2, true);
    expect(a.x).toBeGreaterThan(5.5);
    expect(a.z).toBeLessThan(40);
  });
  it('wendet auf der Straße', () => {
    let a = autoAmStart();
    let zeit = 0;
    while (Math.cos(a.blick) > -0.9 && zeit < 8) {
      a = fahren(a, { gas: 0.35, lenken: -1 }, DT, true);
      zeit += DT;
    }
    expect(zeit).toBeLessThan(5);
    expect(Math.abs(a.x - 5)).toBeLessThan(15);
  });
  it('rutscht mit Handbremse, fängt sich ohne', () => {
    const a = fahren(autoAmStart(), { gas: 1 }, 4, true);
    const drift = fahren(a, { gas: 1, lenken: 1, handbremse: true }, 0.8, true);
    const normal = fahren(a, { gas: 1, lenken: 1 }, 0.8, true);
    expect(Math.abs(drift.rutsch)).toBeGreaterThan(Math.abs(normal.rutsch) * 1.8);
    expect(Math.abs(fahren(drift, { gas: 1 }, 1.2, true).rutsch)).toBeLessThan(0.3);
  });
  it('fährt bei jeder Bildrate praktisch gleich', () => {
    const weg = (n: number) => {
      let a = autoAmStart();
      for (let i = 0; i < 6 * n; i++) a = autoTakt(a, { ...KEINE_EINGABE, gas: 1, lenken: Math.sin(i / n) * 0.2 }, 1 / n, []);
      return a;
    };
    expect(Math.hypot(weg(30).x - weg(60).x, weg(30).z - weg(60).z)).toBeLessThan(4);
  });
  it('kommt bei wildem Fahren durch keine Wand und nicht ins Meer', () => {
    const w = rng(3);
    let a = autoAmStart();
    let e = { ...KEINE_EINGABE };
    let schlimmste = 0;
    for (let i = 0; i < 40000; i++) {
      if (i % 40 === 0) {
        e = { lenken: w.zahl() * 2 - 1, gas: w.zahl() < 0.8 ? 1 : 0, bremse: w.zahl() < 0.15 ? 1 : 0, handbremse: w.zahl() < 0.1 };
      }
      a = autoTakt(a, e, DT, hindernisseNah(a.z));
      schlimmste = Math.max(schlimmste, tiefe(a));
      expect(a.x).toBeGreaterThanOrEqual(WASSERKANTE);
    }
    expect(schlimmste).toBeLessThan(0.35);
    expect(Number.isFinite(a.z)).toBe(true);
  });
  it('kommt mit Rückwärtsgang von einer Hauswand wieder los', () => {
    const a = fahren({ ...autoAmStart(), x: 11.6, z: 30, blick: -Math.PI / 2 }, { gas: 1 }, 2);
    expect(a.x).toBeLessThan(HAUSFRONT);
    expect(fahren(a, { bremse: 1 }, 1.5).x).toBeLessThan(a.x - 2);
  });
  it('liest den Stick: ein Daumen reicht für alles', () => {
    expect(stickLesen(0, 0)).toEqual({ lenken: 0, gas: 0, bremse: 0 });
    expect(stickLesen(0, -1).gas).toBe(1);
    expect(stickLesen(1, 0)).toMatchObject({ lenken: 1, gas: 1 });
    expect(stickLesen(0, 1).bremse).toBe(1);
  });
});

describe('Verkehr', () => {
  it('fährt nie aufeinander auf, auch nicht auf ein stehendes Auto', () => {
    let alle = verkehrAmStart();
    const spieler = { x: 5, z: 40, vz: 0 };
    for (let i = 0; i < 60 * 90; i++) {
      alle = verkehrTakt(alle, spieler, DT);
      if (i % 6) continue;
      for (const a of alle) {
        for (const b of alle) {
          if (a !== b && a.spur === b.spur) expect(Math.abs(ringAbstand(a.z - b.z))).toBeGreaterThan(WAGEN_LAENGE);
        }
        if (a.spur === 0) expect(Math.abs(ringAbstand(a.z - 40))).toBeGreaterThan(WAGEN_LAENGE);
      }
    }
    // Hinter dem Hindernis steht ein Stau, die anderen Spuren rollen weiter.
    expect(alle.filter((a) => a.spur === 0 && a.v < 0.5).length).toBeGreaterThan(2);
    expect(alle.filter((a) => a.spur > 0).every((a) => a.v > 5)).toBe(true);
  });
  it('gibt nur die Wagen in der Nähe als Hindernis heraus', () => {
    for (const k of verkehrKaesten(verkehrAmStart(), 5000)) expect(Math.abs(k.z - 5000)).toBeLessThan(14);
  });
});

describe('Fußgänger', () => {
  it('werden nie berührt — auch nicht mit Vollgas über den Gehweg', () => {
    let alle = menschenAmStart();
    const w = rng(9);
    let engste = 99;
    let auto = { x: 12, z: 0, v: 30 };
    for (let i = 0; i < 60 * 60; i++) {
      auto = {
        x: Math.max(-45, Math.min(13.4, auto.x + (w.zahl() - 0.5) * 1.2)), z: auto.z - 30 * DT, v: 30,
      };
      alle = menschenTakt(alle, auto, DT);
      for (const m of alle) engste = Math.min(engste, Math.hypot(m.x - auto.x, ringAbstand(m.z - auto.z)));
    }
    expect(engste).toBeGreaterThan(MENSCH_ABSTAND - 0.05);
  });
  it('bleiben auf ihrer Seite und gehen danach auf ihre Linie zurück', () => {
    let alle = menschenAmStart();
    for (let i = 0; i < 600; i++) alle = menschenTakt(alle, { x: 12, z: 10, v: 0 }, DT);
    for (const m of alle) expect(m.bahn > 0 ? m.x > 9 : m.x < -9).toBe(true);
  });

  it('hält Vollgas in jeder Querstraße vor der Sperre auf', () => {
    for (const z of [0, 120, 116, 124, -240]) {
      let a = { ...autoAmStart(), x: 12, z, blick: -Math.PI / 2 };
      for (let i = 0; i < 600; i++) a = autoTakt(a, { ...KEINE_EINGABE, gas: 1 }, 1 / 60, hindernisseNah(a.z));
      expect(a.x).toBeLessThan(SPERRE_X);
      expect(a.x).toBeGreaterThan(24);
    }
  });
});
