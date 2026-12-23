import { describe, expect, it } from 'vitest';
import { WETTER_DAUER, regenAbschnitt, vorhersage, wetter } from './wetter';
import { KARUSSELL, RAD, ausstieg, einstieg, ganzOben, gondel, platzWaehlen, sitz } from './rummel';
import { BOJEN, INSEL, INSEL_DINGE, PFEILER, REGATTA_LEER, SEGLER, aufInsel, anlegen, bootAmStart, bootEinstieg, bootTakt, inselRand, regattaTakt, type Boot } from './boot';
import { ENTEN_LEER, FLUG_DAUER, HUETE, HYDRANTEN, KUEKEN, TEICH, TRAMPOLIN, entenBereinigen, entenTakt, federn, kuekenOrt, pfiffSagt, schwaermeAmStart, schwarmTakt, spurTakt, type Spur } from './spass';
import { LEUCHTTURM_AN, SCHRITTE, geschichteBereinigen, schritt, turmLeuchtet, zuEnde } from './geschichte';
import { KEINE_EINGABE, eingesammelt, kollisionLoesen, spielerAmStart, takt, type Spieler } from './logik';
import { WOHNVIERTEL as Z, hindernisse, viertel } from './welt';

const K = hindernisse(Z);
const DT = 1 / 60;

describe('Wetter', () => {
  it('beginnt trocken, regnet manchmal und springt nie', () => {
    let nass = 0;
    let alt = wetter(0);
    for (let t = 0; t < WETTER_DAUER * 60; t += 0.5) {
      const w = wetter(t);
      for (const k of ['regen', 'wolken', 'nass', 'bogen'] as const) {
        expect(w[k]).toBeGreaterThanOrEqual(0);
        expect(w[k]).toBeLessThanOrEqual(1);
        expect(Math.abs(w[k] - alt[k])).toBeLessThan(0.12);
      }
      // Ein Regenbogen steht nie im Regen.
      expect(w.regen * w.bogen).toBe(0);
      if (w.regen > 0.5) nass++;
      alt = w;
    }
    expect(nass / (WETTER_DAUER * 120)).toBeGreaterThan(0.12);
    expect(nass / (WETTER_DAUER * 120)).toBeLessThan(0.4);
    expect(wetter(WETTER_DAUER * 0.9).regen).toBe(0);
  });
  it('regnet nie zweimal hintereinander, und die Enten haben recht', () => {
    for (let n = 0; n < 200; n++) {
      expect(regenAbschnitt(n) && regenAbschnitt(n + 1)).toBe(false);
      expect(vorhersage(n * WETTER_DAUER + 5) === 'nass').toBe(wetter((n + 1.5) * WETTER_DAUER).regen > 0.5);
    }
  });
});

describe('Mitfahren', () => {
  it('setzt einen in die unterste Gondel und einmal ganz nach oben', () => {
    for (let t = 0; t < 48; t += 1.7) {
      const i = platzWaehlen('rad', RAD, t);
      expect(sitz('rad', i, t).y).toBeLessThan(0.6);
      expect(Array.from({ length: 48 }, (_, k) => ganzOben(i, t + k)).some(Boolean)).toBe(true);
      expect(ganzOben(i, t)).toBe(false);
    }
  });
  it('lässt einen dort einsteigen, wo man stehen kann, und frei wieder absteigen', () => {
    for (const f of ['rad', 'karussell'] as const) {
      const a = ausstieg(f);
      const g = kollisionLoesen(a.x, a.z, 0.42, K);
      expect(Math.hypot(g.x - a.x, g.z - a.z)).toBeLessThan(0.01);
      expect(einstieg(a)).toBe(f);
    }
    expect(einstieg({ x: KARUSSELL.x, z: 0, y: 0 })).toBe(null);
  });
  it('fährt am hohen Stern vorbei', () => {
    const stern = Z.sammelstuecke.find((s) => s.id === 'st-51')!;
    expect(Array.from({ length: 480 }, (_, k) => sitz('rad', 0, k / 10)).some((s) => eingesammelt(s, [stern], new Set()).length > 0)).toBe(true);
    expect(gondel(0, 0).y).toBeCloseTo(RAD.y + RAD.r);
  });
});

/** Steuert das Boot auf ein Ziel, weicht Pfeilern und Seglern seitlich aus. */
function fahren(b: Boot, ziel: { x: number; z: number }, nah: number, sekunden = 60): { b: Boot; zeit: number } {
  for (let i = 0; i < sekunden / DT; i++) {
    if (Math.hypot(ziel.x - b.x, ziel.z - b.z) < nah) return { b, zeit: i * DT };
    let [zx, zz] = [ziel.x, ziel.z];
    // Durch die Brücke geht es nur zwischen zwei Pfeilern.
    if ((b.x < 67 && zx > 71) || (b.x > 71 && zx < 67)) {
      const l = PFEILER.map((p) => p + 4.5).reduce((a, p) => (Math.abs(p - b.z) < Math.abs(a - b.z) ? p : a));
      [zx, zz] = Math.abs(b.z - l) > 1.6 ? [b.x < 67 ? 66 : 72, l] : [b.x < 67 ? 73 : 65, l];
    }
    let w = Math.atan2(zz - b.z, zx - b.x);
    for (const s of [...SEGLER, INSEL]) if (Math.hypot(s.x - b.x, s.z - b.z) < (s === INSEL ? INSEL.r + 3 : 5) && Math.cos(Math.atan2(s.z - b.z, s.x - b.x) - w) > 0.4 && Math.hypot(ziel.x - s.x, ziel.z - s.z) > 1) w += 1;
    b = bootTakt(b, { x: Math.cos(w), z: Math.sin(w) }, DT);
  }
  return { b, zeit: Infinity };
}

describe('Boot und Möweninsel', () => {
  it('liegt am Steg, kommt durch die Brücke zur Insel und wieder heim', () => {
    const steg: Spieler = { ...spielerAmStart(Z), x: 60.8, z: 9 };
    expect(bootEinstieg(steg, bootAmStart())).toBe(true);
    const hin = fahren(bootAmStart(), INSEL, INSEL.r + 2.2);
    expect(hin.zeit).toBeLessThan(25);
    let b = hin.b;
    for (let i = 0; i < 240; i++) b = bootTakt(b, KEINE_EINGABE, DT);
    const land = anlegen(b)!;
    expect(aufInsel(land)).toBe(true);
    expect(viertel(land.x, land.z)).toBe('Möweninsel');
    const heim = fahren(b, { x: 63, z: 9 }, 2);
    expect(heim.zeit).toBeLessThan(40);
    for (b = heim.b; b.tempo > 1; ) b = bootTakt(b, KEINE_EINGABE, DT);
    expect(anlegen(b)!.x).toBeLessThan(61.6);
  });
  it('gibt einen mitten auf dem Wasser nicht frei und bleibt in der Bucht', () => {
    expect(anlegen({ ...bootAmStart(), x: 100, z: 30 })).toBe(null);
    let b: Boot = { ...bootAmStart(), x: 100, z: 30 };
    for (let i = 0; i < 6000; i++) {
      b = bootTakt(b, { x: Math.cos(i * 0.004), z: Math.sin(i * 0.007) }, DT);
      expect(b.x).toBeGreaterThan(56);
      expect(b.x).toBeLessThan(115);
      expect(aufInsel({ x: b.x, z: b.z })).toBe(false);
    }
  });
  it('lässt auf der Insel alles erreichen und niemanden ins Wasser fallen', () => {
    const dinge = [...Z.sammelstuecke, ...HUETE, ...SCHRITTE.flatMap((s) => ('stuecke' in s ? s.stuecke : []))].filter((d) => viertel(d.x, d.z) === 'Möweninsel');
    expect(dinge.length).toBeGreaterThanOrEqual(8);
    for (const d of dinge) {
      expect(Math.hypot(d.x - INSEL.x, d.z - INSEL.z), d.id).toBeLessThan(INSEL.r - 0.4);
      const g = kollisionLoesen(d.x, d.z, 0.42, INSEL_DINGE);
      expect(Math.hypot(g.x - d.x, g.z - d.z), d.id).toBeLessThan(d.y > 2 ? 1.2 : 0.01);
    }
    const weg = { ...Z, grenze: 200 };
    let s: Spieler = { ...spielerAmStart(Z), x: INSEL.x, z: INSEL.z + 5 };
    for (let i = 0; i < 3000; i++) {
      s = inselRand(takt(s, { x: Math.cos(i * 0.01), z: Math.sin(i * 0.013), rennen: true, springen: false }, weg, DT, INSEL_DINGE));
      expect(Math.hypot(s.x - INSEL.x, s.z - INSEL.z)).toBeLessThan(INSEL.r - 0.8);
    }
  });
  it('lässt die Sterne auf dem Meer mit dem Boot holen', () => {
    for (const s of Z.sammelstuecke.filter((q) => viertel(q.x, q.z) === 'Auf dem Meer')) {
      const f = fahren({ ...bootAmStart(), x: s.x > 71 ? 76 : 63, z: 8 }, s, 0.9, 90);
      expect(f.zeit, s.id).toBeLessThan(60);
    }
  });
  it('gibt eine Regatta, die man mit Gas schafft und trödelnd nicht', () => {
    const runde = (gas: number) => {
      let b: Boot = { ...bootAmStart(), x: 73, z: 10 };
      let r = REGATTA_LEER;
      for (let i = 0; i < 9000; i++) {
        const z = BOJEN[r.naechste]!;
        const w = Math.atan2(z.z - b.z, z.x - b.x);
        b = bootTakt(b, { x: Math.cos(w) * gas, z: Math.sin(w) * gas }, DT);
        const e = regattaTakt(r, b, true, DT);
        r = e.r;
        if (e.ereignis === 'geschafft') return r.beste;
        if (e.ereignis === 'zeit') return -1;
      }
      return -2;
    };
    if ((globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN']) console.log('Regatta', runde(1), runde(0.7), runde(0.5));
    expect(runde(1)).toBeGreaterThan(6);
    expect(runde(1)).toBeLessThan(22);
    expect(runde(0.4)).toBeLessThan(0);
  });
});

describe('Spaß', () => {
  const springen = (x: number, z: number, y: number, sekunden: number) => {
    let s: Spieler = { ...spielerAmStart(Z), x, z, y, amBoden: false };
    let hoch = 0;
    for (let i = 0; i < sekunden / DT; i++) {
      s = federn(s, takt(s, KEINE_EINGABE, Z, DT, K)).s;
      hoch = Math.max(hoch, s.y);
    }
    return hoch;
  };
  it('wirft einen vom Trampolin immer höher, bis zum Stern', () => {
    expect(springen(TRAMPOLIN.x, TRAMPOLIN.z, 1.4, 1.2)).toBeLessThan(3);
    const oben = springen(TRAMPOLIN.x, TRAMPOLIN.z, 1.4, 14);
    const stern = Z.sammelstuecke.find((s) => s.id === 'st-49')!;
    expect(oben + 1.9).toBeGreaterThan(stern.y);
    expect(oben).toBeLessThan(6.5);
  });
  it('trägt einen auf der Fontäne zum Stern über dem Hydranten', () => {
    const h = HYDRANTEN[2]!;
    const stern = Z.sammelstuecke.find((s) => s.id === 'st-50')!;
    expect(Math.hypot(stern.x - h.x, stern.z - h.z)).toBeLessThan(0.5);
    expect(springen(h.x, h.z, 1.4, 3) + 1.9).toBeGreaterThan(stern.y);
  });
  it('scheucht Tauben nur auf, wenn jemand kommt, und sie kehren zurück', () => {
    let alle = schwaermeAmStart();
    const t = alle[0]!;
    expect(schwarmTakt(alle, { x: 0, z: 0, tempo: 7 }, DT).auf).toBe(false);
    const r = schwarmTakt(alle, { x: t.x + 3, z: t.z, tempo: 7 }, DT);
    expect(r.auf).toBe(true);
    alle = r.alle;
    for (let i = 0; i < FLUG_DAUER / DT + 5; i++) alle = schwarmTakt(alle, { x: 0, z: 0, tempo: 0 }, DT).alle;
    expect(alle[0]!.flug).toBe(-1);
  });
  it('bringt alle Küken im Gänsemarsch zum Teich', () => {
    let e = pfiffSagt(ENTEN_LEER, 0, false).nachher;
    let spur: Spur = [];
    KUEKEN.forEach((k, i) => {
      const r = entenTakt(e, { ...k, y: 0 });
      expect(r.ereignis).toBe('gefunden');
      e = entenBereinigen(JSON.parse(JSON.stringify(r.e)));
      expect(e.dabei).toHaveLength(i + 1);
    });
    for (let x = 0; x < 20; x += 0.1) spur = spurTakt(spur, { x, z: 0 });
    for (let i = 1; i < 5; i++) expect(kuekenOrt(spur, i).x).toBeLessThan(kuekenOrt(spur, i - 1).x);
    expect(entenTakt(e, { ...TEICH, z: TEICH.z + 6, y: 0 }).ereignis).toBe('daheim');
    expect(entenBereinigen({ phase: 'x', dabei: [99] })).toEqual(ENTEN_LEER);
  });
});

describe('Zweites Kapitel', () => {
  it('schließt an alte Spielstände an: Der Turm leuchtet, die Geschichte geht weiter', () => {
    const alt = geschichteBereinigen({ schritt: 12, gefunden: [] });
    expect(turmLeuchtet(alt)).toBe(true);
    expect(zuEnde(alt)).toBe(false);
    expect(schritt(alt)).toMatchObject({ art: 'reden', wer: 'ada' });
    expect(turmLeuchtet({ schritt: LEUCHTTURM_AN - 1, gefunden: [] })).toBe(false);
  });
});
