import { describe, expect, it } from 'vitest';
import { FIGUR_RADIUS, WOHNVIERTEL } from './welt';
import { abstandEben, spielerAmStart } from './logik';
import {
  AUTO_MAX_TEMPO,
  AUTO_RADIUS,
  aussteigen,
  autoAmStart,
  autoHindernisse,
  autoTakt,
  einsteigenMoeglich,
  type Auto,
} from './fahrzeug';
import {
  KURIER_FRIST,
  KURIER_RING,
  KURIER_RINGE,
  LEERER_KURIER,
  kurierBereinigen,
  kurierTakt,
  paulaAnsprechen,
  type Kurier,
} from './kurier';

const KAESTEN = autoHindernisse(WOHNVIERTEL);
const DT = 1 / 60;

function fahren(a: Auto, x: number, z: number, sekunden: number): Auto {
  for (let t = 0; t < sekunden; t += DT) a = autoTakt(a, { x, z }, WOHNVIERTEL, DT, KAESTEN);
  return a;
}

/** Tiefe, mit der ein Kreis in einem Kasten steckt (0 = berührt ihn nicht). */
function steckt(x: number, z: number, r: number): number {
  let tief = 0;
  for (const k of KAESTEN) {
    const nx = Math.max(k.x - k.breite / 2, Math.min(x, k.x + k.breite / 2));
    const nz = Math.max(k.z - k.tiefe / 2, Math.min(z, k.z + k.tiefe / 2));
    tief = Math.max(tief, r - Math.hypot(x - nx, z - nz));
  }
  return tief;
}

describe('Fahren', () => {
  it('steht geparkt und frei von Hindernissen', () => {
    const a = autoAmStart(WOHNVIERTEL);
    expect(a.tempo).toBe(0);
    expect(steckt(a.x, a.z, AUTO_RADIUS)).toBeLessThanOrEqual(0);
    expect(fahren(a, 0, 0, 1)).toMatchObject({ x: a.x, z: a.z, tempo: 0 });
  });

  it('beschleunigt, kommt aber nie über das Höchsttempo', () => {
    let a: Auto = { ...autoAmStart(WOHNVIERTEL), x: -18, z: 0 };
    let hoechst = 0;
    for (let i = 0; i < 120; i++) {
      a = autoTakt(a, { x: 1, z: 0 }, WOHNVIERTEL, DT, KAESTEN);
      hoechst = Math.max(hoechst, a.tempo);
    }
    expect(hoechst).toBeGreaterThan(AUTO_MAX_TEMPO * 0.9);
    expect(hoechst).toBeLessThanOrEqual(AUTO_MAX_TEMPO + 1e-9);
  });

  it('dreht sich dorthin, wohin der Stick zeigt — auch nach hinten', () => {
    const a = fahren({ ...autoAmStart(WOHNVIERTEL), x: 0, z: 0 }, -1, 0, 1.6);
    expect(Math.cos(a.blick)).toBeLessThan(-0.95);
  });

  it('rollt ohne Gas aus', () => {
    const a = { ...autoAmStart(WOHNVIERTEL), x: 0, z: 0, tempo: 8 };
    expect(fahren(a, 0, 0, 2).tempo).toBe(0);
  });

  it('kommt durch keine Wand und verlässt die Zone nicht, bei wildem Lenken', () => {
    // Feste Pseudofolge statt Zufall: Ein roter Test soll wieder rot sein.
    let w = 7;
    const naechste = () => ((w = (w * 16807) % 2147483647) / 2147483647);
    let a = autoAmStart(WOHNVIERTEL);
    let rx = 1;
    let rz = 0;
    for (let i = 0; i < 40000; i++) {
      if (i % 45 === 0) {
        const r = naechste() * Math.PI * 2;
        rx = Math.cos(r);
        rz = Math.sin(r);
      }
      a = autoTakt(a, { x: rx, z: rz }, WOHNVIERTEL, DT, KAESTEN);
      expect(steckt(a.x, a.z, AUTO_RADIUS)).toBeLessThan(0.05);
      expect(Math.max(Math.abs(a.x), Math.abs(a.z))).toBeLessThanOrEqual(WOHNVIERTEL.grenze);
    }
  });

  it('bremst an einer Wand, statt mit Vollgas dagegenzuhalten', () => {
    const a = fahren({ ...autoAmStart(WOHNVIERTEL), x: 11.5, z: 0 }, 0, -1, 3);
    expect(a.tempo).toBeLessThan(2);
  });
});

describe('Ein- und Aussteigen', () => {
  it('geht nur in der Nähe', () => {
    const s = spielerAmStart(WOHNVIERTEL);
    const a = autoAmStart(WOHNVIERTEL);
    expect(einsteigenMoeglich({ ...s, x: a.x + 2, z: a.z }, a)).toBe(true);
    expect(einsteigenMoeglich({ ...s, x: a.x + 6, z: a.z }, a)).toBe(false);
  });

  it('stellt die Figur nie in eine Wand, auch dicht geparkt', () => {
    for (let x = -20; x <= 20; x += 1.3) {
      for (let z = -20; z <= 20; z += 1.3) {
        if (steckt(x, z, AUTO_RADIUS) > 0) continue;
        for (let b = 0; b < 6; b++) {
          const f = aussteigen(
            { ...autoAmStart(WOHNVIERTEL), x, z, blick: b },
            KAESTEN,
            WOHNVIERTEL,
          );
          expect(steckt(f.x, f.z, FIGUR_RADIUS)).toBeLessThan(0.02);
        }
      }
    }
  });
});

/** Fährt die Tour wie ein Mensch: über die Kreuzung, immer aufs Ziel zu. */
function tour(tempoAnteil: number): { zeit: number; geschafft: boolean; ueber: number } {
  let a = autoAmStart(WOHNVIERTEL);
  let k: Kurier = paulaAnsprechen(LEERER_KURIER).nachher;
  let ueberKreuzung = true;
  let zeit = 0;
  for (let i = 0; i < 60 * 120; i++) {
    const ring = KURIER_RINGE[k.naechster]!;
    if (abstandEben(a, { x: 0, z: 0 }) < 2.5) ueberKreuzung = true;
    const ziel = ueberKreuzung ? ring : { x: 0, z: 0 };
    const w = Math.atan2(ziel.z - a.z, ziel.x - a.x);
    a = autoTakt(a, { x: Math.cos(w) * tempoAnteil, z: Math.sin(w) * tempoAnteil }, WOHNVIERTEL, DT, KAESTEN);
    const vorher = k.phase;
    const s = kurierTakt(k, a, true, DT);
    if (vorher === 'unterwegs') zeit += DT;
    k = s.stand;
    if (s.ereignis === 'ring') ueberKreuzung = false;
    if (s.ereignis === 'geschafft') return { zeit, geschafft: true, ueber: k.rest };
    if (s.ereignis === 'zeit') return { zeit, geschafft: false, ueber: 0 };
  }
  return { zeit, geschafft: false, ueber: 0 };
}

describe('Die Kuriertour', () => {
  it('hat Ringe, in die das Auto wirklich hineinpasst', () => {
    for (const r of KURIER_RINGE) expect(steckt(r.x, r.z, AUTO_RADIUS)).toBeLessThanOrEqual(0);
  });

  it('ist mit Vollgas locker und auch gemütlich zu schaffen', () => {
    const schnell = tour(1);
    const langsam = tour(0.6);
    expect(schnell.geschafft).toBe(true);
    expect(langsam.geschafft).toBe(true);
    // Wer Gas gibt, soll es an der Restzeit merken.
    expect(schnell.ueber).toBeGreaterThan(langsam.ueber + 3);
  });

  it('läuft bei Stillstand ab, wirft zurück auf Anfang und verliert nichts', () => {
    let k: Kurier = { ...LEERER_KURIER, phase: 'unterwegs', naechster: 2, beste: 12 };
    let ereignis: string | null = null;
    for (let t = 0; t < KURIER_FRIST + 1 && !ereignis; t += DT) {
      const s = kurierTakt(k, { x: 10, z: 10 }, true, DT);
      k = s.stand;
      ereignis = s.ereignis;
    }
    expect(ereignis).toBe('zeit');
    expect(k).toMatchObject({ phase: 'bereit', naechster: 0, rest: KURIER_FRIST, beste: 12 });
  });

  it('zählt Ringe nur der Reihe nach, nur im Auto, und startet die Uhr am ersten', () => {
    const k = paulaAnsprechen(LEERER_KURIER).nachher;
    expect(kurierTakt(k, KURIER_RINGE[1]!, true, DT).ereignis).toBeNull();
    expect(kurierTakt(k, KURIER_RINGE[0]!, false, DT).ereignis).toBeNull();
    expect(kurierTakt(k, { x: 9, z: 9 }, true, 5).stand.rest).toBe(KURIER_FRIST);
    const s = kurierTakt(k, KURIER_RINGE[0]!, true, DT);
    expect(s.ereignis).toBe('ring');
    expect(s.stand.phase).toBe('unterwegs');
  });

  it('behält den Rekord und lässt sich wiederholen', () => {
    const fertig: Kurier = { ...LEERER_KURIER, phase: 'fertig', naechster: 5, rest: 20, beste: 20, geschafft: 1 };
    const n = paulaAnsprechen(fertig).nachher;
    expect(n.phase).toBe('bereit');
    expect(n.beste).toBe(20);
  });

  it('verträgt kaputte Speicherstände', () => {
    expect(kurierBereinigen(null)).toEqual(LEERER_KURIER);
    expect(kurierBereinigen({ phase: 'quatsch', beste: 9999 })).toEqual(LEERER_KURIER);
    expect(kurierBereinigen({ phase: 'unterwegs', naechster: 3, rest: 5 }).phase).toBe('bereit');
    expect(KURIER_RING).toBeGreaterThan(AUTO_RADIUS);
  });
});
