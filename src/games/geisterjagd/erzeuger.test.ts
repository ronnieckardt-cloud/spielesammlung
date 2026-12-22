import { describe, expect, it } from 'vitest';
import { REIHEN, SPALTEN, labyrinthFuerLevel } from './erzeuger';
import { istWand, schluessel } from './labyrinth';
import { gueltigeRichtungen } from './logik';
import { wischen } from './wischen';

describe('Ein Labyrinth je Level', () => {
  const level = Array.from({ length: 60 }, (_, i) => i + 1);
  it('hängt zusammen, hat keine Sackgasse und nur schmale Gänge', () => {
    for (const n of level) {
      const l = labyrinthFuerLevel(n);
      expect([l.breite, l.hoehe]).toEqual([SPALTEN, REIHEN]);
      const frei: string[] = [];
      for (let y = 0; y < REIHEN; y++)
        for (let x = 0; x < SPALTEN; x++) {
          if (istWand(l, x, y)) continue;
          frei.push(schluessel(x, y));
          expect(gueltigeRichtungen(l, { x, y }, null).length, `Level ${n}, ${x}/${y}`).toBeGreaterThanOrEqual(2);
          if (x + 1 < SPALTEN && y + 1 < REIHEN)
            expect(!istWand(l, x + 1, y) && !istWand(l, x, y + 1) && !istWand(l, x + 1, y + 1)).toBe(false);
        }
      const gesehen = new Set([schluessel(l.spielerStart.x, l.spielerStart.y)]);
      const offen = [l.spielerStart];
      while (offen.length) {
        const p = offen.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const q = { x: (p.x + dx + SPALTEN) % SPALTEN, y: p.y + dy };
          if (istWand(l, q.x, q.y) || gesehen.has(schluessel(q.x, q.y))) continue;
          gesehen.add(schluessel(q.x, q.y));
          offen.push(q);
        }
      }
      expect(gesehen.size).toBe(frei.length);
      expect(l.kraftpillenStart.size).toBe(4);
    }
  });
  it('ist je Level ein anderes und immer dasselbe', () => {
    const bilder = level.map((n) => [...labyrinthFuerLevel(n).waende].sort().join(' '));
    expect(new Set(bilder).size).toBe(level.length);
  });
});

describe('Wischen ohne Absetzen', () => {
  const zug = (punkte: readonly (readonly [number, number])[]) => {
    let w = { x: 0, y: 0, zuletzt: null } as Parameters<typeof wischen>[0];
    return punkte.flatMap(([x, y]) => {
      const e = wischen(w, x, y);
      w = e.wisch;
      return e.richtung ? [e.richtung] : [];
    });
  };
  it('meldet jede neue Richtung einmal', () => {
    expect(zug([[10, 0], [20, 1], [40, 2], [60, 2], [61, 20], [60, 40], [40, 41]])).toEqual(['right', 'down', 'left']);
  });
  it('wartet bei Zittern und genau schrägem Zug ab', () => {
    expect(zug([[4, 3], [-5, 6], [15, 15.5], [20, 21]])).toEqual([]);
  });
});
