import { describe, expect, it } from 'vitest';
import { ANFANG, GRIFF, KEINE, KLETTERN, VAULT, heldAmStart, hindernis, standHoehe, takt, type Eingabe, type Ereignis, type Held } from './bewegung';
import { DAECHER, DINGE, dingeNah, type Ding } from './dinge';
import { PARCOURSBAU, aufBahn, bahnOrt } from './parkour';
import { grund, nahe, randHoehe, welt } from './stadt';

/** Parkour, wie man ihn kennt: überwinden, klettern, hängen, hochziehen, abrollen. */
const dt = 1 / 60;
function spiele(h: Held, sek: number, e: (t: number, h: Held) => Partial<Eingabe>, bis?: (h: Held, was: Ereignis[]) => boolean) {
  const uhr = { rest: 0 };
  const was: Ereignis[] = [];
  let hoch = h.y;
  let t = 0;
  for (; t < sek; t += dt) { const n = takt(h, { ...KEINE, sofort: true, ...e(t, h) }, ANFANG, dt, uhr); h = n.h; hoch = Math.max(hoch, h.y); was.push(...n.ereignisse.map((q) => q.was)); if (bis?.(h, was)) break; }
  return { h, was, hoch, t };
}
/** Hindernisse mit freiem Anlauf quer zur langen Seite. */
type Anlauf = { d: Ding; ux: number; uz: number; start: Held };
const anlaeufe = (arten: readonly Ding['art'][], winkel = 0): Anlauf[] => DINGE.flatMap((d) => {
  if (!arten.includes(d.art) || d.y0 > grund(d.x, d.z) + 0.3) return [];
  const w = Math.atan2(d.c, -d.s) + winkel;
  const [ux, uz] = [Math.cos(w), Math.sin(w)];
  const weit = d.t / 2 + 6;
  for (let s = 0; s < weit + 5; s += 0.4) { const [x, z] = [d.x + ux * (s - weit), d.z + uz * (s - weit)]; if (nahe(x, z, 0.7).length || dingeNah(x, z, 0.7).some((q) => q !== d) || grund(x, z) < -1 || Math.abs(grund(x, z) - grund(d.x, d.z)) > 0.5) return []; }
  const [x, z] = [d.x - ux * weit, d.z - uz * weit];
  return [{ d, ux, uz, start: heldAmStart({ x, z, y: standHoehe(x, z, grund(x, z) + 0.2), modus: 'boden', vx: ux * 10, vz: uz * 10, blick: w, dauer: 9 }) }];
});
const lauf = (a: Anlauf, stil: boolean) => spiele(a.start, 2.5, (t) => ({ x: a.ux, z: a.uz, ueber: stil && t > 0.1 }), (h, was) => was.length > 0 && h.modus === 'boden');

describe('Überwinden', () => {
  const niedrig = anlaeufe(['mauer', 'kiste', 'kuebel', 'bank']).filter((a) => a.d.y1 - a.d.y0 < VAULT && a.d.t < 1.8);
  it('findet genug Mauern, Kisten und Bänke mit freiem Anlauf', () => { expect(niedrig.length).toBeGreaterThan(60); });
  it('trägt über alles, was niedriger ist als die Brust, und macht im Stil genommen schneller als von allein', () => {
    let schneller = 0;
    for (const a of niedrig) {
      const [mit, ohne] = [lauf(a, true), lauf(a, false)];
      for (const q of [mit, ohne]) { const weit = (q.h.x - a.d.x) * a.ux + (q.h.z - a.d.z) * a.uz; expect(weit, `${a.d.art} ${a.d.nr}`).toBeGreaterThan(-0.2); }
      expect(['kong', 'flanke', 'lazy', 'huerde', 'dash', 'satz'], `${a.d.art} ${a.d.x.toFixed(1)} ${a.d.z.toFixed(1)}`).toContain(mit.was[0]);
      expect(ohne.was[0]).toBe('satz');
      if (Math.hypot(mit.h.vx, mit.h.vz) > Math.hypot(ohne.h.vx, ohne.h.vz) + 1) schneller++;
    }
    expect(schneller).toBeGreaterThan(niedrig.length * 0.85);
  });
  it('wählt nach Tempo, Winkel und Höhe', () => {
    const erste = (l: Anlauf[], v = 10) => new Set(l.map((a) => lauf({ ...a, start: { ...a.start, vx: a.ux * v, vz: a.uz * v } }, true).was[0]));
    const hoch = (l: Anlauf[]) => l.filter((a) => a.d.y1 - a.d.y0 > 0.8 && a.d.y1 - a.d.y0 < VAULT);
    expect(erste(hoch(anlaeufe(['mauer'])))).toContain('kong');
    expect(erste(hoch(anlaeufe(['mauer'], 0.9)))).toContain('lazy');
    expect(erste(anlaeufe(['bank']))).toContain('huerde');
    expect(erste(anlaeufe(['mauer', 'container', 'sockel']).filter((a) => a.d.y1 - a.d.y0 > 1.8 && a.d.y1 - a.d.y0 < 3.2))).toEqual(new Set(['hoch']));
  });
  it('nimmt zwei Mauern hintereinander nie auf dieselbe Art', () => {
    const p = PARCOURSBAU[0]!;
    const o = bahnOrt(p, -30);
    const { was } = spiele(heldAmStart({ ...o, modus: 'boden', blick: p.w, vx: Math.cos(p.w) * 10, vz: Math.sin(p.w) * 10 }), 6, () => ({ x: Math.cos(p.w), z: Math.sin(p.w), ueber: true }));
    const griffe = was.filter((q) => q === 'kong' || q === 'flanke' || q === 'dash');
    expect(griffe.length).toBeGreaterThan(2);
    griffe.slice(1).forEach((g, i) => { if (g === 'kong') expect(griffe[i]).not.toBe('kong'); });
    expect(griffe).toContain('kong'); expect(griffe).toContain('flanke');
  });
  it('steckt danach nie in etwas', () => {
    for (const a of [...anlaeufe(['auto', 'karren', 'kiste', 'mauer', 'sockel', 'becken']), ...anlaeufe(['auto', 'mauer', 'kiste'], 0.7)]) { const { h } = lauf(a, true); expect(dingeNah(h.x, h.z, 0.1).some((q) => h.y < q.y1 - 0.3 && h.y + 1.2 > q.y0 && q.art !== 'rampe'), `${a.d.art} ${a.d.nr}`).toBe(false); }
  });
  it('sieht ein Hindernis, das der Knopf anbieten kann, und keines, wo der Weg frei ist', () => {
    const a = niedrig[0]!;
    expect(hindernis(a.start, a.ux, a.uz, 7)?.d).toBe(a.d);
    expect(hindernis(a.start, -a.ux, -a.uz, 0.4)).toBeNull();
  });
});

describe('Klettern', () => {
  /** Freie Fassaden: davor nichts, oben ein Dach, auf dem man stehen kann. */
  const fassaden = DAECHER.filter((q) => q.dach === 'sattel' && q.h > 7).flatMap((q) => { const [x, z] = welt(q, 0, q.t / 2 + 5); const [nx, nz] = [(x - q.x) / Math.hypot(x - q.x, z - q.z), (z - q.z) / Math.hypot(x - q.x, z - q.z)]; const g = grund(x, z); for (let s = 0; s < 5.5; s += 0.5) if (dingeNah(x - nx * s, z - nz * s, 0.8).length || nahe(x - nx * s, z - nz * s, 0.3).some((w) => w !== q)) return []; return [{ q, nx, nz, start: heldAmStart({ x, z, y: g, modus: 'boden', vx: -nx * 10, vz: -nz * 10, dauer: 9 }) }]; }).slice(0, 40);
  it('erst Anlauf, dann Griff für Griff, dann über die Kante', () => {
    expect(fassaden.length).toBeGreaterThan(12);
    for (const f of fassaden) {
      const a = spiele(f.start, 9, () => ({ x: -f.nx, z: -f.nz }), (_, was) => was.includes('dach'));
      expect(a.was.filter((w) => ['wand', 'kante', 'dach'].includes(w)), `Haus ${f.q.nr}`).toEqual(['wand', 'kante', 'dach']);
      const hoehe = randHoehe(f.q, a.h.x, a.h.z) - f.start.y;
      // Nicht wie ein Aufzug, aber auch nicht so langsam, dass es langweilt.
      expect(a.t).toBeGreaterThan(hoehe / (KLETTERN * 2.4)); expect(a.t).toBeLessThan(1.6 + hoehe / KLETTERN);
    }
  });
  it('hängt an der Kante, bis man etwas will: hochziehen, hangeln, loslassen, abstoßen', () => {
    const f = fassaden[0]!;
    const oben = spiele(f.start, 9, () => ({ x: -f.nx, z: -f.nz }), (h) => h.modus === 'kante').h;
    const haengt = spiele(oben, 2, () => ({}));
    expect(haengt.h.modus).toBe('kante'); expect(Math.abs(haengt.h.y - (haengt.h.kante!.oben - GRIFF))).toBeLessThan(0.05);
    const seite = spiele(haengt.h, 1, () => ({ x: -f.nz, z: f.nx }));
    expect(seite.h.modus).toBe('kante'); expect(Math.hypot(seite.h.x - oben.x, seite.h.z - oben.z)).toBeGreaterThan(1);
    expect(spiele(haengt.h, 1, (t) => ({ knopf: t > 0.1 })).was).toContain('wandsprung');
    expect(spiele(haengt.h, 1.5, () => ({ x: -f.nx, z: -f.nz })).was).toContain('dach');
    const los = spiele(haengt.h, 0.4, (t) => ({ rolle: t < 0.05 }));
    expect(los.h.modus).toBe('luft'); expect(los.h.y).toBeLessThan(oben.y - 0.5);
  });
  it('fasst im Armsprung nach der Kante gegenüber', () => {
    let gefasst = 0;
    for (const f of fassaden) { const kante = randHoehe(f.q, f.start.x - f.nx * 5.4, f.start.z - f.nz * 5.4); const a = spiele({ ...f.start, y: kante - 1.2, vy: 5, modus: 'luft', dauer: 0.3, x: f.start.x, z: f.start.z }, 1.2, () => ({ x: -f.nx, z: -f.nz }), (h) => h.modus === 'kante'); if (a.was.includes('armsprung')) gefasst++; }
    expect(gefasst).toBeGreaterThan(fassaden.length * 0.8);
  });
});

describe('Landen', () => {
  const fall = (hoch: number, e: (h: Held) => Partial<Eingabe>, dazu: Partial<Held> = {}) => spiele(heldAmStart({ x: -14, z: 0, y: hoch, vx: 9, dauer: 1, ...dazu }), 3, (_, h) => e(h), (h) => h.modus === 'boden');
  const rollen = (h: Held) => ({ x: 1, rolle: h.y < 3.4 && h.vy < 0 });
  it('sauber abgerollt behält er den Schwung, sonst lässt er umso mehr liegen, je tiefer es war', () => {
    const v = (a: ReturnType<typeof fall>) => Math.hypot(a.h.vx, a.h.vz);
    const [sauber, not8, not14] = [fall(8, rollen), fall(8, () => ({ x: 1 })), fall(14, () => ({ x: 1 }))];
    expect(sauber.was).toContain('sauber'); expect(not8.was).toContain('rolle');
    expect(v(sauber)).toBeGreaterThan(v(not8) + 1.5); expect(v(not8)).toBeGreaterThan(v(not14) + 0.4);
    expect(fall(16, () => ({})).was).toContain('hart');
  });
  it('dauernd auf ROLLE zu tippen hilft nicht immer', () => {
    let sauber = 0;
    for (let i = 0; i < 40; i++) if (fall(7 + i * 0.12, () => ({ x: 1, rolle: true })).was.includes('sauber')) sauber++;
    expect(sauber).toBeGreaterThan(12); expect(sauber).toBeLessThan(34);
  });
  it('ein Präzisionssprung steht, wenn man den Stick rechtzeitig loslässt', () => {
    const m = DINGE.filter((d) => d.art === 'mauer' && d.t < 1 && d.y1 - d.y0 > 0.7 && !dingeNah(d.x, d.z, 2).some((q) => q !== d))[0]!;
    const a = fall(m.y1 + 3, () => ({}), { x: m.x + m.s * 0.2, z: m.z, vx: 0, vz: 0, vy: 2 });
    expect(a.was).toContain('praezise'); expect(a.h.y).toBeCloseTo(m.y1, 1); expect(spiele(a.h, 0.3, () => ({})).h.schmal).toBe(true);
  });
});

describe('An der Stange', () => {
  it('fliegt immer dorthin, wohin der Stick zeigt, ganz gleich, wann man tippt', () => {
    const p = PARCOURSBAU[1]!;
    const reck = p.teile.find((q) => q.art === 'reck')!;
    const [ux, uz] = [Math.cos(p.w), Math.sin(p.w)];
    for (let wann = 0; wann < 2; wann += 0.1) {
      let an = -1;
      const { h, was } = spiele(heldAmStart({ ...bahnOrt(p, reck.u - 6), modus: 'boden', blick: p.w, vx: ux * 10, vz: uz * 10 }), 8, (t, h) => { if (h.modus === 'stange' && an < 0) an = t; const vor = (reck.u - aufBahn(p, h.x, h.z)[0]); return { x: ux, z: uz, knopf: h.modus === 'boden' ? vor > 1.5 && vor < 4.5 : an >= 0 && t - an > wann && t - an < wann + 0.1 }; }, (h) => an >= 0 && h.modus === 'boden');
      expect(was, `${wann.toFixed(1)} s`).toContain('schwung');
      expect(aufBahn(p, h.x, h.z)[0] - reck.u, `${wann.toFixed(1)} s`).toBeGreaterThan(4);
    }
  });
});
