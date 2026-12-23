import { describe, expect, it } from 'vitest';
import { PLAETZE, platzNummer } from './bahnen';
import type { Bahn } from './bahnen';
import { imBild, spielAusschnitt, uebersicht } from './kamera';
import { PUNKTE_MAX, SCHLAEGE_MAX, bahnPunkte, neueRunde, schlagen, takt, vorschau, weiter } from './logik';
import type { Meldung } from './logik';
import { BALL_R, DT, LOCH_R, boden, inFlaeche, inPolygon, neuerBall, schritt, tempo, torZu, weltBauen } from './physik';
import { zugZuSchlag } from './zielen';

const ALLE = PLAETZE.flatMap((p) => p.bahnen);
const gerade: Bahn = { name: 't', tipp: '', par: 2, rand: [[-3, -1], [3, -1], [3, 12], [-3, 12]], start: [0, 0], loch: [0, 8], sterne: [] };
const rollen = (bahn: Bahn, vx: number, vv: number, zeit = 14, x = bahn.start[0], v = bahn.start[1]) => {
  const w = weltBauen(bahn);
  const b = neuerBall(bahn, [x, v]);
  b.vx = vx;
  b.vv = vv;
  let wie = 'rollt';
  let t = 0;
  let hoch = 0;
  while (t < zeit && wie === 'rollt') {
    t += DT;
    wie = schritt(w, b, t);
    hoch = Math.max(hoch, b.y - boden(bahn, b.x, b.v).h);
  }
  return { b, wie, t, hoch };
};

describe('Bahnen', () => {
  it('Abschlag, Loch und Sterne liegen frei auf der Bahn', () => {
    for (const b of ALLE) for (const [art, [x, v]] of [['start', b.start], ['loch', b.loch], ...b.sterne.map((s) => ['stern', s] as const)] as const) {
      expect(inPolygon(b.rand, x, v), `${b.name} ${art}`).toBe(true);
      expect(b.inseln?.some((p) => inPolygon(p, x, v)) ?? false, `${b.name} ${art} in Insel`).toBe(false);
      expect(b.pilze?.some(([px, pv, r]) => Math.hypot(px - x, pv - v) < r + BALL_R) ?? false, `${b.name} ${art} im Pilz`).toBe(false);
      if (art !== 'stern') expect(b.flaechen?.some((f) => f.art === 'wasser' && inFlaeche(f, x, v)) ?? false, `${b.name} ${art} im Wasser`).toBe(false);
    }
  });
  it('am Abschlag und im Loch ist es eben genug, um liegen zu bleiben', () => {
    for (const b of ALLE) expect(rollen(b, 0, 0, 2).wie, b.name).toBe('steht');
  });
  it('Platznummern laufen im Kreis', () => {
    expect([1, 4, 5, 8, 9].map(platzNummer)).toEqual([1, 4, 1, 4, 1]);
  });
});

describe('Physik', () => {
  it('ein Ball rollt aus und bleibt stehen', () => {
    const { b, wie } = rollen(gerade, 0.5, 4);
    expect(wie).toBe('steht');
    expect(b.v).toBeGreaterThan(3);
    expect(b.v).toBeLessThan(7);
  });
  it('an der Bande gilt Einfallswinkel gleich Ausfallswinkel, mit etwas Verlust', () => {
    const w = weltBauen(gerade);
    const b = neuerBall(gerade, [2.5, 3]);
    b.vx = 5;
    b.vv = 5;
    for (let i = 0; i < 30; i++) schritt(w, b, i * DT);
    expect(b.vx).toBeLessThan(0);
    expect(b.vv).toBeGreaterThan(0);
    expect(Math.abs(b.vx)).toBeLessThan(b.vv);
  });
  it('kein Ball verlässt je die Bahn, egal wie hart und wohin', () => {
    for (const bahn of ALLE) for (let i = 0; i < 24; i++) {
      const w = (i / 24) * Math.PI * 2;
      const { b } = rollen(bahn, Math.cos(w) * 10, Math.sin(w) * 10, 5);
      expect(inPolygon(bahn.rand, b.x, b.v), `${bahn.name} ${i}`).toBe(true);
    }
  });
  it('zu schnell rollt über das Loch, sanft fällt hinein', () => {
    expect(rollen(gerade, 0, 9.5, 0.95).wie).toBe('rollt');
    expect(rollen(gerade, 0, 7.6).wie).toBe('loch');
  });
  it('Sand bremst, Eis nicht', () => {
    const mit = (art: 'sand' | 'eis'): Bahn => ({ ...gerade, loch: [2.5, 11], flaechen: [{ art, form: { art: 'eck', punkte: [[-3, 1], [3, 1], [3, 12], [-3, 12]] } }] });
    const gras = rollen({ ...gerade, loch: [2.5, 11] }, 0, 4).b.v;
    expect(rollen(mit('sand'), 0, 4).b.v).toBeLessThan(gras - 2);
    expect(rollen(mit('eis'), 0, 2.5, 3).b.v).toBeGreaterThan(rollen(gerade, 0, 2.5, 3).b.v + 2);
  });
  it('über die Schanze hebt er ab, auf einer Kuppe bleibt er am Boden', () => {
    const bach = PLAETZE[1]!.bahnen[3]!;
    expect(rollen(bach, 0, 8).hoch).toBeGreaterThan(0.3);
    expect(rollen(bach, 0, 8).wie).not.toBe('wasser');
    expect(rollen(bach, 0, 5).wie).toBe('steht');
    expect([5.5, 6, 6.5, 7].map((t) => rollen(bach, 0, t).wie)).toContain('wasser');
    expect(rollen(PLAETZE[0]!.bahnen[3]!, 0, 5.5).hoch).toBeLessThan(0.08);
  });
  it('das Mühlentor ist offen und zu, und länger offen als zu', () => {
    const m = PLAETZE[0]!.bahnen[5]!.muehle!;
    const zu = Array.from({ length: 1000 }, (_, i) => torZu(m, (i / 1000) * m.dauer)).filter(Boolean).length;
    expect(zu).toBeGreaterThan(200);
    expect(zu).toBeLessThan(500);
  });
});

describe('Runde', () => {
  const warten = (r: ReturnType<typeof neueRunde>, bis: (p: string) => boolean, melde: (m: Meldung) => void = () => {}) => {
    for (let i = 0; i < 2000 && !bis(r.phase); i++) takt(r, 1 / 60, melde);
  };
  it('ein Schlag ins Loch gibt Punkte und Stern, danach kommt die nächste Bahn', () => {
    const r = neueRunde(1);
    const m: string[] = [];
    // Eine Kraft, mit der die gerade Bahn aufgeht, muss es geben.
    const kraft = Array.from({ length: 60 }, (_, i) => 0.3 + i * 0.01).find((k) => {
      const p = neueRunde(1);
      schlagen(p, Math.PI / 2, k);
      warten(p, (x) => x !== 'rollt');
      return p.phase === 'drin';
    })!;
    schlagen(r, Math.PI / 2, kraft);
    expect(schlagen(r, 0, 1)).toBe(false);
    warten(r, (x) => x !== 'rollt', (e) => m.push(e.art));
    expect(r.phase).toBe('drin');
    expect(m).toContain('stern');
    expect(r.punkte).toBe(275);
    weiter(r);
    expect([r.nr, r.schlaege, r.phase, r.punkte]).toEqual([1, 0, 'zielen', 275]);
  });
  it('Wasser kostet einen Strafschlag, und es geht von derselben Stelle weiter', () => {
    const r = neueRunde(2, 3);
    // Knapp zu wenig Schwung: über die Kante, aber nicht über den Bach.
    const kraft = Array.from({ length: 60 }, (_, i) => 0.4 + i * 0.01).find((k) => {
      const p = neueRunde(2, 3);
      schlagen(p, Math.PI / 2, k);
      warten(p, (x) => x !== 'rollt');
      return p.phase === 'wasser';
    })!;
    schlagen(r, Math.PI / 2, kraft);
    warten(r, (x) => x === 'wasser');
    warten(r, (x) => x === 'zielen');
    expect(r.schlaege).toBe(2);
    expect([r.ball.x, r.ball.v]).toEqual([0, 0]);
  });
  it('nach acht Schlägen geht es ohne Punkte weiter, und nach der letzten Bahn ist Schluss', () => {
    const r = neueRunde(1, 5);
    for (let i = 0; i < SCHLAEGE_MAX; i++) {
      expect(r.phase).toBe('zielen');
      schlagen(r, -Math.PI / 2, 0.05);
      warten(r, (x) => x !== 'rollt');
    }
    expect(r.phase).toBe('aufgegeben');
    expect(r.punkte).toBe(0);
    weiter(r);
    expect(r.phase).toBe('ende');
  });
  it('die Bildrate ändert nichts am Weg', () => {
    const [a, b] = [neueRunde(3, 1), neueRunde(3, 1)];
    schlagen(a, 1.2, 0.6);
    schlagen(b, 1.2, 0.6);
    for (let i = 0; i < 120; i++) takt(a, 1 / 60, () => {});
    for (let i = 0; i < 60; i++) takt(b, 1 / 30, () => {});
    expect(Math.hypot(a.ball.x - b.ball.x, a.ball.v - b.ball.v)).toBeLessThan(0.1);
  });
  it('die Vorschau liegt auf dem wirklichen Weg', () => {
    const r = neueRunde(1, 4);
    const weg = vorschau(r, 1.9, 0.6);
    expect(weg.length).toBeGreaterThan(5);
    schlagen(r, 1.9, 0.6);
    const spur: [number, number][] = [];
    for (let i = 0; i < 300; i++) {
      takt(r, DT, () => {});
      spur.push([r.ball.x, r.ball.v]);
    }
    for (const p of weg) expect(Math.min(...spur.map(([x, v]) => Math.hypot(x - p.x, v - p.v)))).toBeLessThan(0.06);
  });
  it('weniger Schläge sind nie weniger wert', () => {
    for (const par of [2, 3, 4]) for (let s = 1; s < 8; s++) expect(bahnPunkte(s, par, true)).toBeGreaterThanOrEqual(bahnPunkte(s + 1, par, true));
    expect(PUNKTE_MAX).toBeLessThan(2000);
  });
});

describe('Bild und Finger', () => {
  it('Ball und Loch sind auf jedem Gerät im freien Teil des Bildes', () => {
    for (const aspekt of [320 / 500, 390 / 780, 820 / 1110, 1180 / 750]) for (const b of ALLE) for (const [x, v] of [b.start, b.loch, ...b.sterne]) {
      const a = spielAusschnitt(b, aspekt, { x, y: 0, v });
      for (const [px, pv] of [[x, v], b.loch] as const) {
        const [bx, by] = imBild(a, aspekt, px, 0, pv);
        expect(Math.abs(bx), `${b.name} ${aspekt}`).toBeLessThan(0.97);
        expect(by, `${b.name} ${aspekt}`).toBeLessThan(0.7);
        expect(by, `${b.name} ${aspekt}`).toBeGreaterThan(-0.72);
      }
      expect(uebersicht(b, aspekt).abstand).toBeLessThan(32);
    }
  });
  it('der Ball fliegt genau entgegen dem Zug, auch schräg', () => {
    expect(zugZuSchlag(4, 6, 700)).toBeNull();
    expect(zugZuSchlag(0, 80, 700)!.winkel).toBeCloseTo(Math.PI / 2);
    // Auf dem Bild müssen Zug und Schlag auf einer Linie liegen.
    const z = zugZuSchlag(-60, 60, 700)!;
    const a = { x: 0, y: 0, v: 0, abstand: 12 };
    const [x, y] = imBild(a, 1, Math.cos(z.winkel) * 0.1, 0, Math.sin(z.winkel) * 0.1);
    expect(Math.atan2(y, x)).toBeCloseTo(Math.PI / 4, 1);
  });
  it('voll gezogen ist volle Kraft, mehr geht nicht', () => {
    expect(zugZuSchlag(0, 900, 700)!.kraft).toBe(1);
    expect(tempo(neuerBall(gerade, gerade.start))).toBe(0);
    expect(LOCH_R).toBeGreaterThan(BALL_R);
  });
});
