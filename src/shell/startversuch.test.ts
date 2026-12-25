import { beforeEach, describe, expect, it, vi } from 'vitest';
import { leapCityStartBeginnt, leapCityStartVorbei } from './speicher';

beforeEach(() => { const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, clear: () => m.clear(), key: () => null, length: 0 }); });

describe('Start von LEAP CITY', () => {
  it('lädt nach jedem Abbruch sparsamer, höchstens zwei Stufen', () => {
    expect([1, 2, 3, 4].map(() => leapCityStartBeginnt())).toEqual([0, 1, 2, 2]);
  });
  it('wertet Weggehen nicht als Absturz', () => {
    leapCityStartBeginnt(); leapCityStartVorbei(false);
    expect(leapCityStartBeginnt()).toBe(0);
  });
  it('bleibt nach einem Absturz sparsam und wird erst nach acht guten Starts wieder schöner', () => {
    leapCityStartBeginnt();
    const stufen = Array.from({ length: 9 }, () => { const s = leapCityStartBeginnt(); leapCityStartVorbei(true); return s; });
    expect(stufen).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 0]);
  });
});
