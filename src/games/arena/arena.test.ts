import { describe, expect, it } from 'vitest';
import { rng } from '../../core/rng';
import { spielen } from './bot';
import { KRAEFTE, KRAFT_IDS, angebot, keineKraft } from './kraefte';
import { ANSAGE, ARTEN, BOSSE, DT, FAKTOR_MAX, HELD_ARTEN, faktor, neuerLauf, naechsterRaum, sicht, superLos, superMoeglich, takt, waehlen } from './logik';
import type { Lauf, Meldung, Tun } from './logik';
import { BOSSRAUM, BREITE, GRUNDRISSE, HALB_L, LAENGE, NEU_AB, START, feldNr, ortVon, raumBauen } from './raum';

const still = { x: 0, z: 0 };
const nichts = () => {};
const mitte = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
/** Rechnet Sekunden durch und sammelt, was gemeldet wurde. */
function laufen(l: Lauf, sek: number, e = still, dt = DT + 1e-9): Meldung[] {
  const m: Meldung[] = [];
  for (let t = 0; t < sek; t += dt) takt(l, e, dt, (x) => m.push(x));
  return m;
}
/** Ein leerer Raum mit genau einem Gegner, der schon gelandet ist. */
function duell(art: Parameters<typeof gegner>[1], x: number, z: number) {
  const l = neuerLauf('mika', 1);
  l.raum = { ...l.raum, felder: new Uint8Array(BREITE * LAENGE), wellen: [[]] };
  l.gegner = [gegner(l, art, x, z)];
  return l;
}
function gegner(l: Lauf, art: keyof typeof ARTEN, x: number, z: number) {
  return { ...l.gegner[0]!, art, x, z, r: ARTEN[art].r, leben: 9999, maxLeben: 9999, hoch: 0, phase: 'ruhe' as const, uhr: 0.05, dauer: 0.05, tun: ARTEN[art].folge[0]!, groesse: 2 };
}

describe('Räume', () => {
  it('jeder Grundriss hat die richtige Größe, und man erreicht jedes freie Feld vom Start aus', () => {
    for (const plan of [...GRUNDRISSE, BOSSRAUM]) {
      expect(plan.length).toBe(LAENGE);
      expect(plan.every((z) => z.length === BREITE)).toBe(true);
      const f = plan.join('');
      const da = new Set([feldNr(START.x, START.z)]);
      for (const n of da) for (const k of [n % BREITE ? n - 1 : -1, n % BREITE < BREITE - 1 ? n + 1 : -1, n - BREITE, n + BREITE]) if (f[k] === '.') da.add(k);
      expect(da.size).toBe([...f].filter((c) => c === '.').length);
      // Vor dem Tor und um den Start herum ist frei.
      expect(da.has(4)).toBe(true);
    }
  });
  it('niemand steht im Klotz oder dicht am Start, und Neue kommen genau dann, wenn sie angekündigt sind', () => {
    for (let saat = 0; saat < 25; saat++) for (let nr = 1; nr <= 30; nr++) {
      const { raum } = raumBauen(nr, rng(saat * 100 + nr));
      expect(raum.boss).toBe(nr % 5 === 0);
      expect(raum.ort).toBe(ortVon(nr));
      for (const w of raum.wellen) {
        expect(w.length).toBeGreaterThan(0);
        expect(w.length).toBeLessThanOrEqual(7);
        for (const p of w) {
          expect(raum.felder[feldNr(p.x, p.z)]).toBe(0);
          expect(Math.hypot(p.x - START.x, p.z - START.z)).toBeGreaterThan(3.5);
          if (p.art !== 'boss') expect(NEU_AB.find(([a]) => a === p.art)![1]).toBeLessThanOrEqual(nr);
        }
      }
      const neu = NEU_AB.find(([, ab]) => ab === nr);
      if (neu) expect(raum.wellen.flat().some((p) => p.art === neu[0])).toBe(true);
    }
  });
});

describe('Laufen oder schießen', () => {
  it('wer steht, schießt; wer läuft, schießt nicht', () => {
    const steht = duell('ente', 0, -2);
    expect(laufen(steht, 1).some((m) => m.art === 'schuss')).toBe(true);
    const laeuft = duell('ente', 0, -2);
    expect(laufen(laeuft, 1, { x: 1, z: 0 }).some((m) => m.art === 'schuss')).toBe(false);
  });
  it('Klötze halten Kugeln auf, Wasser nur die Füße', () => {
    const l = duell('ente', 0, -2);
    l.raum.felder[feldNr(0, 1.5)] = 2;
    expect(sicht(l, 0, 5, 0, -2)).toBe(true);
    expect(sicht(l, 0, 5, 0, -2, true)).toBe(false);
    l.raum.felder[feldNr(0, 1.5)] = 1;
    expect(sicht(l, 0, 5, 0, -2)).toBe(false);
  });
  it('rechnet bei jeder Bildrate denselben Lauf', () => {
    const lauf = (fps: number) => {
      const l = neuerLauf('flitz', 9, 3);
      for (let i = 0; i < 12 * fps; i++) takt(l, Math.floor(i / fps) % 2 ? { x: 1, z: 0.2 } : still, 1 / fps + 1e-10, nichts);
      return [l.held.x, l.held.z, l.punkte, l.held.herz, l.gegner.length];
    };
    expect(lauf(30)).toEqual(lauf(60));
  });
});

describe('Kein Angriff ohne Ansage', () => {
  it('jeder Angriff steht mindestens eine Reaktionszeit lang am Boden', () => {
    const alle = new Set<Tun>([...Object.values(ARTEN).flatMap((a) => a.folge), ...BOSSE.flatMap((b) => b.folge)]);
    for (const t of alle) expect(ANSAGE[t]).toBeGreaterThanOrEqual(0.35);
  });
  it('fremde Kugeln fliegen erst, nachdem sie angesagt wurden', () => {
    for (const art of ['ente', 'kreisel', 'boss'] as const) {
      const l = duell(art, 0, -3);
      const m = laufen(l, 6).map((x) => x.art);
      expect(m.indexOf('feuer')).toBeGreaterThan(m.indexOf('ansage'));
      expect(m.indexOf('ansage')).toBeGreaterThanOrEqual(0);
    }
  });
  it('ein Frosch landet dort, wo der Kreis lag: wer weggeht, wird nicht getroffen', () => {
    const l = duell('frosch', 0, 1);
    laufen(l, 0.2);
    expect(l.gegner[0]!.phase).toBe('ansage');
    laufen(l, 0.7, { x: 1, z: 0 });
    laufen(l, 0.3);
    expect(l.held.herz).toBe(l.held.maxHerz);
  });
  it('nach einem Treffer ist man kurz unverwundbar', () => {
    const l = duell('maus', 0, 5.8);
    laufen(l, 1.1);
    expect(l.held.herz).toBe(l.held.maxHerz - 1);
  });
});

describe('Kräfte und Superkraft', () => {
  it('bietet immer drei an, nie eine volle, das Pflaster nur bei Bedarf', () => {
    const z = rng(4);
    for (let i = 0; i < 400; i++) {
      const b = keineKraft();
      for (const k of KRAFT_IDS) if (k !== 'heilen') b[k] = z.ganzzahl(KRAEFTE[k].hoechstens + 1);
      const w = angebot(b, i % 4, z);
      expect(w.length).toBe(3);
      for (const k of w) if (k !== 'heilen') expect(b[k]).toBeLessThan(KRAEFTE[k].hoechstens);
      const echte = w.filter((k) => k !== 'heilen');
      expect(new Set(echte).size).toBe(echte.length);
    }
    expect(angebot(keineKraft(), 0, z)).not.toContain('heilen');
  });
  it('die Seifenblase fängt genau einen Treffer ab und ist im nächsten Raum wieder da', () => {
    const l = duell('maus', 0, 5.8);
    l.kraefte.schild = 1;
    l.held.schild = true;
    laufen(l, 0.9);
    expect(l.held.schild).toBe(false);
    expect(l.held.herz).toBe(l.held.maxHerz);
    naechsterRaum(l, nichts);
    expect(l.held.schild).toBe(true);
  });
  it('die Superkraft geht nur voll geladen, wirkt bei jedem Helden und ist danach leer', () => {
    for (const art of HELD_ARTEN) {
      const l = neuerLauf(art, 3);
      expect(superLos(l, nichts)).toBe(false);
      laufen(l, 1.4, { x: 1, z: 0 });
      l.held.super = 1;
      expect(superMoeglich(l)).toBe(true);
      expect(superLos(l, nichts)).toBe(true);
      expect(l.held.super).toBe(0);
    }
  });
  it('nimmt nur, was angeboten wurde', () => {
    const l = neuerLauf('mika', 1);
    expect(waehlen(l, 'kraft')).toBe(false);
    Object.assign(l, { phase: 'wahl', wahl: ['herz', 'takt', 'eis'] });
    expect(waehlen(l, 'kraft')).toBe(false);
    expect(waehlen(l, 'herz')).toBe(true);
    expect(l.held.maxHerz).toBe(6);
    expect(l.phase).toBe('offen');
  });
  it('der Faktor wächst mit der Serie und ist gedeckelt', () => {
    expect([0, 5, 6, 12, 18, 99].map(faktor)).toEqual([1, 1, 2, 3, 4, FAKTOR_MAX]);
  });
});

/** Alle Zahlen gemessen über mehrere Saaten; die Grenzen lassen Luft, damit nur echte Verschiebungen auffallen. */
describe('Schwierigkeit', () => {
  const saaten = Array.from({ length: 9 }, (_, i) => i + 1);
  const raeume = (held: (typeof HELD_ARTEN)[number], b: Parameters<typeof spielen>[2], bis = 40) => saaten.map((s) => spielen(held, s, b, bis));

  it.each(HELD_ARTEN)('%s schafft mit gewöhnlicher Reaktionszeit den ersten Boss, und der Lauf endet irgendwann', (held) => {
    const l = raeume(held, { reaktion: 0.25 });
    expect(mitte(l.map((x) => x.raum.nr))).toBeGreaterThanOrEqual(6);
    for (const x of l) expect(x.zeit).toBeLessThan(1190);
  }, 180000);
  it('nur stehen reicht nicht, nur laufen erst recht nicht', () => {
    expect(mitte(raeume('mika', { reaktion: 0.2, mut: 'steht' }).map((x) => x.raum.nr))).toBeLessThanOrEqual(5);
    expect(mitte(raeume('mika', { reaktion: 0.2, mut: 'laeuft' }).map((x) => x.raum.nr))).toBe(1);
  }, 180000);
  it('ohne Kräfte kommt man nicht so weit wie mit', () => {
    const mit = mitte(raeume('mika', { reaktion: 0.25 }).map((x) => x.raum.nr));
    const ohne = mitte(raeume('mika', { reaktion: 0.25, ohneKraefte: true }).map((x) => x.raum.nr));
    expect(ohne).toBeLessThan(mit);
  }, 180000);
  it('der nächste Raum beginnt am Start, leer und mit offenem Weg', () => {
    const l = neuerLauf('mika', 2, 4);
    l.schuesse.push({ x: 0, z: 0, vx: 0, vz: 0, r: 1, eigen: false, weg: 9, schaden: 1, durch: false, prall: 0, stark: false, schon: [] });
    const m: Meldung[] = [];
    naechsterRaum(l, (x) => m.push(x));
    expect(l.raum.nr).toBe(5);
    expect(l.schuesse.length).toBe(0);
    expect([l.held.x, l.held.z]).toEqual([START.x, START.z]);
    expect(l.held.z).toBeLessThan(HALB_L);
    expect(m[0]).toEqual({ art: 'boss', name: 'Blechkönig' });
  });
});
