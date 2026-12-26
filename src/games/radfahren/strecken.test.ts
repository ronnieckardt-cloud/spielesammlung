import { describe, expect, it } from 'vitest';
import { wischRichtung } from './eingabe';
import { skelettBerechnen } from './fahrer';
import {
  HOPSER_FENSTER, SCHWERKRAFT, STAMM_PUNKTE, TEMPO_MAX, bodenHoehe, bodenWinkel, lueckeEnde, neuesSpiel, punkte, restFlugzeit, streckeStarten,
  streckenPlan, streckenSaat, takt, winkelKuerzen, type Eingabe, type Lauf,
} from './logik';
import { radGeometrie } from './radgeo';
import { TRICKS, TRICK_ARTEN, trickBogen, trickFuer, trickGewinn, whipDrehung, type TrickArt } from './tricks';

const DT = 1 / 60;
/** Auf `true` zeigt der Tricktest jede Fahrt einzeln (`--disable-console-intercept`). */
const messen = false as boolean;
const STRECKEN = Array.from({ length: 30 }, (_, i) => i + 1);

/**
 * Ein Fahrer mit Reaktionszeit und Knöpfen, die nur ganz oder gar nicht kennen (derselbe wie in
 * `logik.test.ts`). `tricks`: 'nie', 'klug' (nur, was vor der Landung fertig wird) oder 'gierig' (immer den längsten).
 */
function fahrer(tricks: 'nie' | 'klug' | 'gierig' = 'nie', stamm = true) {
  let ziel = 0;
  let lehnen = 0;
  let rest = 0;
  let rueck = false;
  return (l: Lauf): Eingabe => {
    rest -= 1;
    let trick: TrickArt | null = null;
    let pop = false;
    if (l.amBoden) {
      const hang = bodenWinkel(l.gelaende, l.x);
      if (!rueck && hang > 0.55) rueck = true;
      else if (rueck && hang < 0.2) rueck = false;
      if (rueck) return { gas: false, bremse: false, lehnen: 0 };
      if (rest <= 0) {
        rest = 6;
        ziel = 0;
        const marke = l.gelaende.absprung.find((a) => a > l.x && a - l.x < l.vx * 0.14);
        const baum = marke !== undefined && l.gelaende.staemme.some((s) => s > l.x && s - marke < 3 && s > marke);
        pop = marke !== undefined && (stamm || !baum);
      }
    } else {
      rueck = false;
      if (rest <= 0) {
        rest = 6;
        const r = (l.vy + Math.sqrt(Math.max(0, l.vy * l.vy + 2 * SCHWERKRAFT * Math.max(0, l.y)))) / SCHWERKRAFT;
        const wunsch = -winkelKuerzen(bodenWinkel(l.gelaende, l.x + l.vx * r) - l.winkel) * 2 + l.drehen * 1.2;
        ziel = wunsch > 0.25 ? 1 : wunsch < -0.25 ? -1 : 0;
        if (!l.trick && tricks !== 'nie' && l.luftZeit > 0.05) {
          const offen = [...TRICK_ARTEN].reverse().filter((a) => !l.sprungTricks.includes(a));
          trick = (tricks === 'gierig' ? offen[0] : offen.find((a) => TRICKS[a].dauer < restFlugzeit(l) - 0.06)) ?? null;
        }
      }
    }
    const d = ziel - lehnen;
    const m = DT / 0.1;
    lehnen = Math.abs(d) <= m ? ziel : lehnen + Math.sign(d) * m;
    return { gas: true, bremse: false, lehnen, hinten: ziel < 0, pop, trick };
  };
}
function fahren(l: Lauf, e: (l: Lauf) => Eingabe, sekunden = 120, dt = DT): Lauf {
  for (let t = 0; t < sekunden && !l.vorbei; t += dt) l = takt(l, dt, e(l));
  return l;
}

describe('Nummerierte Strecken', () => {
  it('sind bei gleicher Nummer gleich und werden länger und härter, aber nicht endlos', () => {
    expect(streckeStarten(4)).toEqual(streckeStarten(4));
    let vorher = streckenPlan(1);
    for (const n of STRECKEN.slice(1)) {
      const p = streckenPlan(n);
      for (const k of ['laenge', 'haerte', 'luecken', 'staemme'] as const) expect(p[k]).toBeGreaterThanOrEqual(vorher[k]);
      vorher = p;
    }
    expect(streckenPlan(200)).toEqual(streckenPlan(16));
  });
  it('sind alle zu schaffen, von einem Fahrer mit Reaktionszeit', () => {
    const verloren = STRECKEN.filter((n) => !fahren(streckeStarten(n), fahrer()).gewonnen);
    expect(verloren).toEqual([]);
  }, 120000);
  it('schafft keine, wer nur rollt', () => {
    const geschafft = STRECKEN.filter((n) => fahren(streckeStarten(n), () => ({ gas: true, bremse: false, lehnen: 0 })).gewonnen);
    expect(geschafft).toEqual([]);
  });
  it('haben die geplanten Lücken und Baumstämme, mit Platz drumherum', () => {
    for (const n of STRECKEN) {
      const g = streckeStarten(n).gelaende;
      const p = streckenPlan(n);
      expect(g.luecken.length, `Lücken ${n}`).toBeGreaterThanOrEqual(Math.min(2, p.luecken));
      if (p.staemme > 0) expect(g.staemme.length, `Stämme ${n}`).toBeGreaterThan(0);
      else expect(g.staemme).toEqual([]);
      for (const s of g.staemme) {
        expect(s).toBeLessThan(g.laenge - 20);
        for (const l of g.luecken) expect(s < l.x0 - 40 || s > lueckeEnde(l) + l.hang + 20, `Strecke ${n}, Stamm ${s}`).toBe(true);
        expect(Math.abs(bodenWinkel(g, s)), `Hang am Stamm, Strecke ${n}`).toBeLessThan(0.25);
      }
    }
  });
  it('lassen die freien Strecken unverändert', () => {
    expect(neuesSpiel(streckenSaat(3)).gelaende.staemme).toEqual([]);
  });
});

describe('Baumstämme', () => {
  const n = STRECKEN.find((k) => streckeStarten(k).gelaende.staemme.length > 0)!;
  const vor = (abstand: number, vx = TEMPO_MAX): Lauf => {
    const l = streckeStarten(n);
    const x = l.gelaende.staemme[0]! - abstand;
    return { ...l, x, y: bodenHoehe(l.gelaende, x), vx, winkel: bodenWinkel(l.gelaende, x), flow: 4 };
  };
  const rueber = (sekVorher: number, vx = TEMPO_MAX) => {
    let l = vor(12, vx);
    const s = l.gelaende.staemme[0]!;
    let weg = false;
    while (l.x < s + 1 && !l.vorbei) {
      const pop = !weg && s - l.x <= l.vx * sekVorher;
      if (pop) weg = true;
      l = takt(l, DT, { gas: true, bremse: false, lehnen: 0, pop });
    }
    return l;
  };
  it('überspringt jeder, der im Fenster wischt, auch langsamer', () => {
    for (const vx of [TEMPO_MAX, 13, 9]) {
      for (const t of [0.12, 0.2, 0.3, 0.35, 0.4]) {
        const l = rueber(t, vx);
        expect(l.stammZahl, `${t} s vorher bei ${vx}`).toBe(1);
        expect(l.stammTreffer).toBe(0);
      }
    }
    expect(punkte(rueber(0.3)) - punkte(rueber(0))).toBeGreaterThanOrEqual(STAMM_PUNKTE);
  });
  it('kosten ohne Sprung Tempo und Flow, aber nie die Fahrt', () => {
    const l = rueber(0);
    expect(l.vorbei).toBe(false);
    expect(l.stammTreffer).toBe(1);
    expect(l.flow).toBe(1);
    expect(l.vx).toBeLessThan(TEMPO_MAX * 0.65);
    expect(STRECKEN.filter((k) => !fahren(streckeStarten(k), fahrer('nie', false)).gewonnen)).toEqual([]);
  }, 120000);
  it('erlauben den Hüpfer nur vor einem Stamm', () => {
    const weit = takt(vor(TEMPO_MAX * HOPSER_FENSTER + 3), DT, { gas: true, bremse: false, lehnen: 0, pop: true });
    expect(weit.amBoden).toBe(true);
    const nah = takt(vor(5), DT, { gas: true, bremse: false, lehnen: 0, pop: true });
    expect(nah.amBoden).toBe(false);
  });
});

describe('Tricks', () => {
  /** In der Luft über ebenem Boden, `hoehe` Meter hoch, gerade fallend. */
  const inLuft = (hoehe: number, mehr: Partial<Lauf> = {}): Lauf => {
    const roh = neuesSpiel(streckenSaat(1));
    const gelaende = { ...roh.gelaende, kicker: [], luecken: [], staemme: [], wellen: [], muenzen: [], pads: [] };
    return { ...roh, gelaende, x: 200, y: hoehe, vx: 12, vy: 0, amBoden: false, luftZeit: 0.3, luftDrehStart: 0, winkel: 0, ...mehr };
  };
  const mit = (l: Lauf, folge: readonly TrickArt[]) => {
    let i = 0;
    return fahren(l, (k) => {
      const trick = !k.trick && i < folge.length && !k.trickWunsch ? folge[i++]! : null;
      return { gas: true, bremse: false, lehnen: Math.max(-1, Math.min(1, k.winkel * 2 + k.drehen * 1.2)), trick };
    }, 1.9);
  };
  it('zählen erst bei der Landung und mal Flow', () => {
    const l = mit(inLuft(6, { flow: 3 }), ['superman']);
    expect(l.amBoden).toBe(true);
    expect(l.trickZahl).toBe(1);
    expect(l.trickPunkte).toBe(TRICKS.superman.punkte * l.flow);
    expect(l.letzteTricks).toEqual(['superman']);
  });
  it('bringen zu zweit mehr als einzeln, und jeder zählt nur einmal je Sprung', () => {
    expect(trickGewinn(['freihand', 'superman'], 1)).toBeGreaterThan(trickGewinn(['freihand'], 1) + trickGewinn(['superman'], 1));
    const l = mit(inLuft(14), ['freihand', 'freihand', 'superman']);
    expect(l.letzteTricks).toEqual(['freihand', 'superman']);
  });
  it('enden mittendrin mit einer harten Landung, nie mit einem Sturz', () => {
    const l = mit(inLuft(2.4, { flow: 5 }), ['whip']);
    expect(l.vorbei).toBe(false);
    expect(l.letzteLandung).toBe('hart');
    expect(l.flow).toBe(1);
    expect(l.trickPunkte).toBe(0);
    expect(l.verpatzt).toBe(1);
  });
  it('gibt es am Boden nicht', () => {
    const l = takt(streckeStarten(1), DT, { gas: true, bremse: false, lehnen: 0, trick: 'whip' });
    expect(l.trick).toBeNull();
    expect(l.trickWunsch).toBeNull();
  });
  it('lohnen sich für den, der die Zeit einschätzt — nicht für den Gierigen', () => {
    const summe = (art: 'nie' | 'klug' | 'gierig') =>
      STRECKEN.slice(0, 16).reduce((n, k) => {
        const l = fahren(streckeStarten(k), fahrer(art));
        if (messen) console.log(art, k, l.gewonnen, punkte(l), 'Tricks', l.trickZahl, l.trickPunkte, 'verpatzt', l.verpatzt, 'Flow', l.flow, 'Zeit', l.zeit.toFixed(0));
        return n + punkte(l);
      }, 0);
    const [nie, klug, gierig] = [summe('nie'), summe('klug'), summe('gierig')];
    if (messen) console.log({ nie, klug, gierig });
    expect(klug).toBeGreaterThan(nie * 1.15);
    expect(klug).toBeGreaterThan(gierig * 1.1);
  }, 120000);
});

describe('Wischen und Haltung', () => {
  it('erkennt vier Richtungen, jede nur einmal je Finger', () => {
    const f = () => ({ x: 100, y: 100, ausgeloest: false });
    expect(wischRichtung(f(), 105, 78)).toBe('hoch');
    expect(wischRichtung(f(), 96, 122)).toBe('runter');
    expect(wischRichtung(f(), 70, 106)).toBe('links');
    expect(wischRichtung(f(), 130, 94)).toBe('rechts');
    expect(wischRichtung(f(), 108, 105)).toBeNull();
    const g = f();
    wischRichtung(g, 130, 94);
    expect(wischRichtung(g, 160, 94)).toBeNull();
    expect(trickFuer('hoch')).toBeNull();
    expect(TRICK_ARTEN.map((a) => trickFuer(TRICKS[a].wisch))).toEqual(TRICK_ARTEN);
  });
  it('fährt jede Haltung aus und wieder ein; das Rad dreht genau einmal', () => {
    expect([trickBogen(0), trickBogen(0.5), trickBogen(1)]).toEqual([0, 1, 0]);
    expect(whipDrehung(0)).toBe(0);
    expect(whipDrehung(1)).toBeCloseTo(Math.PI * 2);
  });
  it('dehnt in keinem Trick Arme oder Beine', () => {
    const geo = radGeometrie(0, 0);
    const weit = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    for (const art of TRICK_ARTEN) {
      for (let t = 0; t <= 1; t += 0.05) {
        for (const gewicht of [-1, 0, 1]) {
          const s = skelettBerechnen(
            { m: 1, tretlager: geo.tretlager, sattel: geo.sitz, lenker: geo.lenker },
            { stehen: 1, hocke: 0.4, gewicht, streck: 0, kurbel: 0.6, wind: 0, zeit: 0, trick: { art, t } },
          );
          expect(weit(s.schulter, s.hand), `${art} ${t} Arm`).toBeLessThan(0.67);
          expect(weit(s.schulter, s.handFern ?? s.hand)).toBeLessThan(0.67);
          for (const k of [s.knoechelNah, s.knoechelFern]) expect(weit(s.huefte, k), `${art} ${t} Bein`).toBeLessThan(1.03);
          expect(weit(s.huefte, s.schulter)).toBeCloseTo(0.6, 2);
        }
      }
    }
  });
});
