import { describe, expect, it } from 'vitest';
import { ANFANG, KEINE, NACHSICHT, SCHUBZEIT, heldAmStart, landeOrt, takt, type Eingabe, type Ereignis, type Held } from './bewegung';
import { DAECHER, first } from './dinge';
import { LIEGT, gesteAb, gestenTakt, type Geste } from './geste';
import { RAD_ANFANG, neuesRad, radLandeOrt, radTakt } from './rad';
import { grund } from './stadt';

/** Was sich in den Fingern gut anfühlen soll, steht hier als Zahl. */
const dt = 1 / 60;
function spiele(h: Held, sek: number, e: (t: number, h: Held) => Partial<Eingabe>) {
  const uhr = { rest: 0 };
  const was: { was: Ereignis; t: number }[] = [];
  let hoch = h.y;
  for (let t = 0; t < sek; t += dt) { const ein = { ...KEINE, ...e(t, h) }; const n = h.rad ? radTakt(h, ein, RAD_ANFANG, dt, uhr) : takt(h, ein, ANFANG, dt, uhr); h = n.h; hoch = Math.max(hoch, h.y); was.push(...n.ereignisse.map((q) => ({ was: q.was, t }))); }
  return { h, was, hoch, namen: was.map((q) => q.was) };
}
const laeuft = (dazu: Partial<Held> = {}) => heldAmStart({ x: -10, y: grund(-10, 4), z: 4, modus: 'boden', vx: 11, dauer: 9, ...dazu });
const rad = (dazu: Partial<Held> = {}) => heldAmStart({ x: -20, y: grund(-20, 11), z: 11, modus: 'boden', blick: 0, dauer: 9, rad: neuesRad(), ...dazu });
/** Eine Stelle, an der man über die Traufe läuft und lange fällt. */
const kante = (() => {
  for (const d of DAECHER) { if (first(d) < 14) continue; let [h, seit]: [Held, number] = [heldAmStart({ x: d.x, y: first(d), z: d.z, modus: 'boden', vx: 9, dauer: 9 }), 0]; const uhr = { rest: 0 }; for (let i = 0; i < 150; i++) { h = takt(h, { ...KEINE, x: 1 }, ANFANG, dt, uhr).h; seit = h.modus === 'luft' ? seit + dt : 0; if (seit > 0.7) return { x: d.x, y: first(d), z: d.z }; if (h.modus !== 'luft' && h.y < first(d) - 6) break; } }
  throw new Error('kein Dach');
})();

describe('Springen aus dem Lauf', () => {
  it('hebt im selben Bild ab, in dem der Knopf gedrückt wird', () => {
    const a = spiele(laeuft(), 0.3, (t) => ({ x: 1, sofort: true, knopf: t > 0.1 }));
    expect(a.was.find((q) => q.was === 'sprung')!.t).toBeLessThan(0.1 + 2 * dt);
  });
  it('geht höher und weiter, je länger man hält', () => {
    const w = [0.05, 0.2, SCHUBZEIT + 0.1].map((sek) => { let ab: number | null = null; const a = spiele(laeuft(), 3, (t, h) => { if (h.modus !== 'luft' && t > 0.3 && ab === null) ab = h.x; return { x: 1, sofort: true, knopf: t < sek }; }); return { hoch: a.hoch, weit: ab! + 10 }; });
    expect(w[1]!.hoch).toBeGreaterThan(w[0]!.hoch + 0.8);
    expect(w[2]!.hoch).toBeGreaterThan(w[1]!.hoch + 0.8);
    expect(w[2]!.weit).toBeGreaterThan(w[0]!.weit + 4);
  });
  it('zielt im Stehen weiter: Dort lädt der Knopf, und Loslassen springt', () => {
    const steht = laeuft({ vx: 0 });
    const a = spiele(steht, 0.4, () => ({ sofort: true, knopf: true }));
    expect(a.h.modus).toBe('boden');
    expect(a.h.ladung).toBeGreaterThan(0.6);
    expect(landeOrt(a.h, { ...KEINE, x: 1, sofort: true }, ANFANG)).not.toBeNull();
  });
  it('zeigt schon beim Halten, wo es hingeht, wenn man jetzt loslässt', () => {
    const orte = [0.1, 0.25, 0.4].map((sek) => landeOrt(spiele(laeuft(), sek, () => ({ x: 1, sofort: true, knopf: true })).h, { ...KEINE, x: 1, sofort: true, knopf: true }, ANFANG)!.x);
    expect(orte[1]!).toBeGreaterThan(orte[0]!); expect(orte[2]!).toBeGreaterThan(orte[1]!);
  });
});

describe('Nachsicht', () => {
  it('lässt kurz nach der Kante noch abspringen, ohne den Luftsprung zu verbrauchen', () => {
    for (const [spaet, geht] of [[NACHSICHT * 0.6, true], [NACHSICHT + 0.12, false]] as const) {
      let ab: number | null = null;
      const a = spiele(heldAmStart({ ...kante, modus: 'boden', vx: 9, dauer: 9 }), 3, (t, h) => { ab = h.modus === 'luft' ? ab ?? t : ab !== null && t < ab + spaet ? null : ab; return { x: 1, sofort: true, knopf: ab !== null && t > ab + spaet && t < ab + spaet + 0.05 }; });
      expect(ab).not.toBeNull();
      expect(a.namen.includes(geht ? 'sprung' : 'luftsprung'), String(spaet)).toBe(true);
    }
  });
  it('merkt sich einen Tipp kurz vor dem Boden und springt beim Aufsetzen', () => {
    const start = laeuft({ modus: 'luft', y: grund(-10, 4) + 3, vy: 0, vx: 6 });
    let unten = 0;
    spiele(start, 1.5, (t, h) => { if (!unten && h.modus === 'boden') unten = t; return { x: 1 }; });
    const a = spiele(start, unten + 0.1, (t) => ({ x: 1, sofort: true, knopf: t > unten - 0.08 && t < unten - 0.03 }));
    expect(a.namen).toContain('sprung');
    expect(a.namen).not.toContain('luftsprung');
  });
  it('bleibt an der Dachkante stehen, wenn man den Stick loslässt', () => {
    // Gemütlich bis kurz vor die Traufe, dann loslassen
    let faellt = 0;
    for (const d of DAECHER.filter((q) => q.dach === 'flach').slice(0, 12)) for (const v of [4, 7, 10]) { const h = heldAmStart({ x: d.x, y: first(d), z: d.z, modus: 'boden', vx: v, dauer: 9 }); const a = spiele(h, 2.5, () => ({})); if (a.h.y < h.y - 2) faellt++; }
    expect(faellt).toBe(0);
  });
});

describe('Auf dem Rad', () => {
  it('springt beim Aufsetzen, wenn man kurz davor loslässt', () => {
    const start = rad({ modus: 'luft', y: grund(-20, 11) + 2, vx: 8 });
    let unten = 0;
    spiele(start, 1.5, (t, h) => { if (!unten && h.modus === 'boden') unten = t; return { x: 1 }; });
    const a = spiele(start, unten + 0.12, (t) => ({ x: 1, knopf: t < unten - 0.08 }));
    expect(a.namen.some((q) => q === 'sprung' || q === 'gross')).toBe(true);
    const zuFrueh = spiele(start, unten + 0.12, (t) => ({ x: 1, knopf: t < 0.05 }));
    expect(zuFrueh.namen.some((q) => q === 'sprung' || q === 'gross')).toBe(false);
  });
  it('hebt beim Bremsen das Heck, dreht darauf um und steht dann andersherum', () => {
    const a = spiele(rad({ vx: 11 }), 1.5, () => ({ x: -1, z: 0.02, hoch: true }));
    expect(a.namen).toContain('stoppie');
    expect(a.namen).not.toContain('fuss');
    expect(Math.cos(a.h.blick)).toBeLessThan(-0.8);
    // Ohne den Knopf ist es nur eine Bremsung.
    expect(spiele(rad({ vx: 11 }), 1.5, () => ({ x: -1, z: 0.02 })).namen).not.toContain('stoppie');
  });
  it('hüpft im Stand auf dem Hinterrad, ohne umzufallen, und kommt daraus höher und weiter', () => {
    const a = spiele(rad(), 2, () => ({ hoch: true }));
    expect(a.namen.filter((q) => q === 'pogo').length).toBeGreaterThan(3);
    expect(a.namen).not.toContain('fuss');
    expect(Math.hypot(a.h.x + 20, a.h.z - 11)).toBeLessThan(0.4);
    const sprung = (vorher: boolean) => { const h = vorher ? spiele(rad(), 1, () => ({ hoch: true })).h : rad(); const l = spiele(h, 0.4, () => ({ x: 1, knopf: true })).h; const ort = radLandeOrt(l, { ...KEINE, x: 1 }, RAD_ANFANG)!; const f = spiele(l, 1.4, (t) => ({ x: t < 0.05 ? 1 : 0 })); expect(f.h.x).toBeCloseTo(ort.x, 1); return { weit: f.h.x + 20, hoch: f.hoch }; };
    const [ohne, mit] = [sprung(false), sprung(true)];
    expect(mit.weit).toBeGreaterThan(ohne.weit * 1.15);
    expect(mit.hoch).toBeGreaterThan(ohne.hoch * 1.1);
  });
  it('belohnt den Sprung im Takt', () => {
    const a = spiele(rad({ vx: 9, dauer: 0 }), 3, (_t, h) => ({ x: 1, knopf: h.modus === 'luft' ? h.vy > 0 || h.y > 0.7 : h.dauer > 0.3 && h.dauer < 0.7 }));
    expect(a.namen).toContain('perfekt');
  });
});

describe('Der Daumen auf TRICK', () => {
  /** Spielt eine Geste ab: Wege je Zeit, Loslassen am Ende. */
  function daumen(vorn: number, quer: number, weg: (t: number) => readonly [number, number], hoch: number, frei: (t: number) => boolean = () => false) {
    let g: Geste | null = gesteAb();
    const folge: string[] = [];
    for (let t = 0; t < 2 && g; t += dt) { const [dx, dy] = weg(t); g.dx = dx; g.dy = dy; g.los = t >= hoch; const e = gestenTakt(g, vorn, quer, frei(t), dt); if (e.druck) folge.push(e.druck.art); if (e.wird) folge.push(`→${e.wird.art}`); g = e.g; }
    return folge;
  }
  const still = () => [0, 0] as const;
  it('tippen dreht sofort, was der Stick wählt', () => { expect(daumen(1, 0, still, 0.08)).toEqual(['salto']); expect(daumen(0, 0, still, 0.08)).toEqual(['griff']); });
  it('wischen macht daraus den großen Trick', () => {
    expect(daumen(1, 0, (t) => [0, -t * 300], 0.12)).toEqual(['salto', '→doppel']);
    expect(daumen(0, 0, (t) => [t * 300, 0], 0.12)).toEqual(['voll']);
    expect(daumen(0, 0, (t) => [0, t * 300], 0.12)).toEqual(['strecke']);
  });
  it('halten streckt Flo aus: bei ruhigem Stick gleich, sonst nach dem Trick', () => {
    expect(daumen(0, 0, still, LIEGT + 0.3)).toEqual(['halten']);
    expect(daumen(1, 0, still, 1.2, (t) => t > 0.55)).toEqual(['salto', 'halten']);
    expect(daumen(1, 0, still, 0.4, (t) => t > 0.55)).toEqual(['salto']);
  });
  it('macht aus einem Daumen nie zwei Wische', () => { expect(daumen(1, 0, (t) => [t * 400, -t * 100], 0.8)).toEqual(['salto', '→voll']); });
});
