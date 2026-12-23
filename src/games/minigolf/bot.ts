import type { Bahn, Punkt } from './bahnen';
import { startTempo } from './logik';
import { DT, boden, flaecheBei, inPolygon, neuerBall, schritt, weltBauen } from './physik';
import type { Welt } from './physik';

/**
 * Ein Testspieler. Er probiert viele Schläge durch und nimmt den, nach dem der **Weg** zum Loch am kürzesten ist — um
 * Ecken und durch Rohre gerechnet, nicht als Luftlinie. Nur für Tests und Messungen.
 */
const Z = 0.2;
export type Karte = (x: number, v: number) => number;

/** Weglänge zum Loch über das freie Feld. Wasser zählt mit, sonst gäbe es über einen Graben keinen Weg. */
export function wegkarte(bahn: Bahn): Karte {
  const xs = bahn.rand.map((p) => p[0]);
  const vs = bahn.rand.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const v0 = Math.min(...vs);
  const B = Math.ceil((Math.max(...xs) - x0) / Z);
  const H = Math.ceil((Math.max(...vs) - v0) / Z);
  const frei = (i: number) => {
    const x = x0 + ((i % B) + 0.5) * Z;
    const v = v0 + (Math.floor(i / B) + 0.5) * Z;
    return inPolygon(bahn.rand, x, v) && !bahn.inseln?.some((p) => inPolygon(p, x, v)) && !(bahn.muehle && Math.abs(v - bahn.muehle.v) < 0.45 && Math.abs(x - bahn.muehle.x) > 0.34);
  };
  const feld = (p: Punkt) => Math.min(H - 1, Math.max(0, Math.floor((p[1] - v0) / Z))) * B + Math.min(B - 1, Math.max(0, Math.floor((p[0] - x0) / Z)));
  const d = new Float64Array(B * H).fill(Infinity);
  const offen = [feld(bahn.loch)];
  d[offen[0]!] = 0;
  // Kleine Felder, wenige hundert: Eine einfache Korrekturschleife genügt.
  while (offen.length) {
    const i = offen.shift()!;
    const setze = (j: number, w: number) => {
      if (d[i]! + w < d[j]! - 1e-9 && frei(j)) {
        d[j] = d[i]! + w;
        offen.push(j);
      }
    };
    const s = i % B;
    const z = Math.floor(i / B);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      if (s + a < 0 || s + a >= B || z + b < 0 || z + b >= H) continue;
      setze((z + b) * B + s + a, Z * Math.hypot(a, b));
    }
    for (const r of bahn.rohre ?? []) if (feld(r.nach) === i) setze(feld(r.von), 0.5);
  }
  return (x, v) => d[feld([x, v])]!;
}

export type Ausgang = { wie: 'loch' | 'wasser' | 'steht'; x: number; v: number; t: number };
export function probe(w: Welt, von: Punkt, winkel: number, kraft: number, t0: number): Ausgang {
  const b = neuerBall(w.bahn, von);
  const s = startTempo(kraft);
  b.vx = Math.cos(winkel) * s;
  b.vv = Math.sin(winkel) * s;
  let t = t0;
  for (let i = 0; i < 14 / DT; i++) {
    t += DT;
    const wie = schritt(w, b, t);
    if (wie !== 'rollt') return { wie, x: b.x, v: b.v, t };
  }
  return { wie: 'steht', x: b.x, v: b.v, t };
}

/**
 * Spielt eine Bahn. `ungenau`: Streuung in Grad und Anteil der Kraft (gleichverteilt), `zufall` liefert 0 bis 1.
 * `raster` ist die Zahl der geprüften Richtungen.
 */
export function spieleBahn(bahn: Bahn, zufall: () => number, ungenau = { grad: 0, kraft: 0 }, raster = 72): { schlaege: number; drin: boolean; wege: Punkt[] } {
  const w = weltBauen(bahn);
  const karte = wegkarte(bahn);
  let von: Punkt = bahn.start;
  let t = zufall() * 10;
  let schlaege = 0;
  const wege: Punkt[] = [von];
  while (schlaege < 8) {
    let beste = { wert: Infinity, winkel: Math.PI / 2, kraft: 0.5, t };
    // Wo sich etwas dreht, darf er kurz warten — das tut ein Mensch auch.
    const warten = bahn.muehle || bahn.schieber || bahn.dreher ? [0, 0.5, 1, 1.5] : [0];
    for (const wt of warten) for (let i = 0; i < raster / (warten.length > 1 ? 2 : 1); i++) {
      const winkel = (i / raster) * Math.PI * 2 * (warten.length > 1 ? 2 : 1) + 0.0001;
      for (const kraft of [0.12, 0.22, 0.32, 0.42, 0.52, 0.64, 0.78, 0.94]) {
        const a = probe(w, von, winkel, kraft, t + wt);
        const wert = a.wie === 'loch' ? -1 : a.wie === 'wasser' ? 60 : karte(a.x, a.v) + (flaecheBei(bahn, a.x, a.v)?.art === 'sand' ? 1.5 : 0);
        // Bei Gleichstand der sanftere Schlag: Er verzeiht mehr.
        if (wert < beste.wert - 0.02) beste = { wert, winkel, kraft, t: t + wt };
      }
    }
    schlaege += 1;
    const a = probe(w, von, beste.winkel + ((zufall() * 2 - 1) * ungenau.grad * Math.PI) / 180, beste.kraft * (1 + (zufall() * 2 - 1) * ungenau.kraft), beste.t);
    t = a.t + 0.5;
    if (a.wie === 'loch') return { schlaege, drin: true, wege: [...wege, bahn.loch] };
    if (a.wie === 'wasser') schlaege += 1;
    else von = [a.x, a.v];
    wege.push(von);
  }
  return { schlaege, drin: false, wege };
}
export const hoeheBei = (b: Bahn, x: number, v: number) => boden(b, x, v).h;
