import { rng } from '../core/rng';
import type { Kasten } from '../abenteuer/welt';
import { LACKFARBEN } from './ort';

/**
 * Verkehr und Fußgänger — rein, ohne three.js.
 *
 * Beide laufen auf einem **Ring**: Wer hinten hinausfährt, kommt vorn wieder herein, immer dort, wo
 * es der Dunst verdeckt. So bleibt die Straße belebt, ohne dass etwas erzeugt oder gelöscht wird.
 */

export const RING = 480;
export const SPUREN = [
  { x: 5.1, richtung: -1 },
  { x: 1.9, richtung: -1 },
  { x: -1.9, richtung: 1 },
  { x: -5.1, richtung: 1 },
] as const;
export const WAGEN_LAENGE = 4.8;

export type Wagen = {
  spur: number;
  z: number;
  v: number;
  wunsch: number;
  typ: number;
  farbe: number;
  bremst: boolean;
};

export type Mensch = {
  /** Eigentliche Linie auf dem Gehweg. */
  bahn: number;
  x: number;
  z: number;
  richtung: 1 | -1;
  tempo: number;
  /** 0…1 — wie sehr gerade gerannt wird. */
  flucht: number;
  look: number;
  phase: number;
};

const ring = (d: number) => ((d % RING) + RING) % RING;
/** Vorzeichenbehafteter kürzester Abstand auf dem Ring. */
export const ringAbstand = (d: number) => ring(d + RING / 2) - RING / 2;

/** Etwas, vor dem der Verkehr hält: der eigene Wagen oder jemand zu Fuß (`zuFuss`). */
export type ImWeg = { x: number; z: number; vz: number; zuFuss?: boolean };

export function verkehrAmStart(): Wagen[] {
  const w = rng(77);
  const alle: Wagen[] = [];
  SPUREN.forEach((_, spur) => {
    const anzahl = 7;
    for (let i = 0; i < anzahl; i++) {
      alle.push({
        spur,
        z: ring((i + 0.5 + (w.zahl() - 0.5) * 0.5) * (RING / anzahl) + 60),
        v: 9,
        wunsch: (spur === 1 || spur === 2 ? 14 : 11) + w.zahl() * 3,
        typ: w.ganzzahl(3),
        farbe: LACKFARBEN[w.ganzzahl(LACKFARBEN.length)]!,
        bremst: false,
      });
    }
  });
  // Platz um den eigenen Startpunkt (x = 5, z = 40).
  return alle.filter((a) => !(a.spur === 0 && Math.abs(ringAbstand(a.z - 40)) < 26));
}

/**
 * Ein Zeitschritt nach dem „Intelligent Driver Model": Gas nach Wunschtempo, Bremse
 * nach Abstand **und** Annäherung. Dadurch entstehen weiche Bremsungen und echte Staus von selbst.
 */
export function verkehrTakt(
  alle: readonly Wagen[],
  spieler: ImWeg | readonly ImWeg[],
  dtRoh: number,
): Wagen[] {
  const imWeg = Array.isArray(spieler) ? (spieler as readonly ImWeg[]) : [spieler as ImWeg];
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  return alle.map((a) => {
    const s = SPUREN[a.spur]!;
    let luecke = Infinity;
    let vVorn = 0;
    const pruefen = (z: number, v: number) => {
      const d = ring((z - a.z) * s.richtung);
      if (d > 0.01 && d < RING / 2 && d - WAGEN_LAENGE < luecke) {
        luecke = d - WAGEN_LAENGE;
        vVorn = v;
      }
    };
    for (const b of alle) if (b !== a && b.spur === a.spur) pruefen(b.z, b.v);
    // Hinter dem Spieler bleibt mehr Luft: Dort hängt die Kamera, sonst stünde sie im Kühler.
    for (const p of imWeg) {
      const d = ring((p.z - a.z) * s.richtung);
      if (p.zuFuss) {
        // Wer am Fahrbahnrand steht, bekommt Vorrang — wie am Zebrastreifen.
        if (Math.abs(p.x - s.x) < 2 && d > WAGEN_LAENGE / 2) pruefen(p.z + s.richtung * (WAGEN_LAENGE / 2 - Math.min(1.6, Math.max(0, d - WAGEN_LAENGE - 0.1))), 0);
      } else if (Math.abs(p.x - s.x) < 2.3 && d > WAGEN_LAENGE) {
        pruefen(p.z - s.richtung * Math.min(6.5, d - WAGEN_LAENGE - 0.05), p.vz * s.richtung);
      }
    }

    const frei = 1 - Math.pow(a.v / a.wunsch, 4);
    let b = 2.2 * frei;
    if (luecke < 90) {
      const soll = 2.5 + Math.max(0, a.v * 1.3 + (a.v * (a.v - vVorn)) / (2 * Math.sqrt(2.2 * 4)));
      b = 2.2 * (frei - Math.pow(soll / Math.max(luecke, 0.4), 2));
    }
    b = Math.max(-11, b);
    const v = Math.max(0, a.v + b * dt);
    return { ...a, v, z: ring(a.z + s.richtung * v * dt), bremst: b < -1.2 };
  });
}

/** Wo ein Ring-Punkt gerade am nächsten zu `bei` liegt. */
export const nahe = (z: number, bei: number) => bei + ringAbstand(z - bei);

export function verkehrKaesten(alle: readonly Wagen[], z: number): Kasten[] {
  return alle
    .map((a) => ({
      x: SPUREN[a.spur]!.x, z: nahe(a.z, z), breite: 1.9, tiefe: WAGEN_LAENGE, hoehe: 1.4,
    }))
    .filter((k) => Math.abs(k.z - z) < 14);
}

// ---------------------------------------------------------------------

export const MENSCH_ABSTAND = 2.3;

export function menschenAmStart(anzahl = 64): Mensch[] {
  const w = rng(5150);
  return Array.from({ length: anzahl }, (_, i) => {
    // Gehweg vor den Häusern, Promenade am Park, ein paar am Strand.
    const ort = i % 8;
    const bahn = ort < 4 ? 12.3 + w.zahl() * 1.1 : ort < 7 ? -11.2 - w.zahl() * 1.2 : -28 - w.zahl() * 15;
    return {
      bahn, x: bahn, z: w.zahl() * RING,
      richtung: w.zahl() < 0.5 ? 1 : -1,
      tempo: 1.1 + w.zahl() * 0.5,
      flucht: 0, look: w.ganzzahl(1000), phase: w.zahl() * 6,
    } as Mensch;
  });
}

/**
 * Menschen gehen, und vor einem heranfahrenden Auto **springen sie beiseite**.
 *
 * Niemand wird je angefahren: Am Ende jedes Schritts steht fest, dass jeder
 * mindestens `MENSCH_ABSTAND` vom Wagen entfernt ist. Das ist eine Zusage
 * (mit Test), keine Wahrscheinlichkeit — in diesem Spiel gibt es keine Verletzten.
 */
export function menschenTakt(
  alle: readonly Mensch[],
  auto: { x: number; z: number; v: number },
  dtRoh: number,
): Mensch[] {
  const dt = Math.min(0.05, Math.max(0, dtRoh));
  return alle.map((m) => {
    const dx = m.x - auto.x;
    const dz = ringAbstand(m.z - auto.z);
    const d = Math.hypot(dx, dz);
    const schnell = Math.abs(auto.v);
    const angst = d < 4 + schnell * 0.45 && schnell > 1.5 && Math.abs(dx) < 4.5;
    const flucht = Math.max(0, Math.min(1, m.flucht + (angst ? 6 : -1.2) * dt));

    let x = m.x;
    let z = m.z + m.richtung * m.tempo * (1 + flucht * 2) * dt;
    if (angst) x += (dx >= 0 ? 1 : -1) * 6 * dt;
    else x += Math.max(-1.4 * dt, Math.min(1.4 * dt, m.bahn - x));

    const ost = m.bahn > 0;
    const klemmen = () => {
      x = ost ? Math.max(9.6, Math.min(14.2, x)) : Math.max(-49, Math.min(-9.7, x));
    };
    klemmen();
    for (let i = 0; i < 2; i++) {
      const ex = x - auto.x;
      const ez = ringAbstand(z - auto.z);
      const e = Math.hypot(ex, ez);
      if (e >= MENSCH_ABSTAND) break;
      if (i === 0) {
        const n = e || 1;
        x = auto.x + (ex / n) * MENSCH_ABSTAND;
        z = auto.z + (ez / n) * MENSCH_ABSTAND;
        klemmen();
      } else {
        // An der Hauswand ist seitlich kein Platz: der Länge nach ausweichen.
        const rest = Math.sqrt(MENSCH_ABSTAND ** 2 - Math.min(MENSCH_ABSTAND, Math.abs(ex)) ** 2);
        z = auto.z + (ez >= 0 ? 1 : -1) * (rest + 0.01);
      }
    }
    return {
      ...m, x, z: ring(z), flucht,
      phase: m.phase + dt * m.tempo * (4.2 + flucht * 6),
    };
  });
}
