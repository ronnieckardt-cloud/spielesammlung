import { KARTE, MEER, N, hoehe, inselAn, nr } from './karte';
import { einlagern, geldWeg, hatInsel, mitte, type Abgeleitet, type Bau, type Welt } from './logik';
import { reichweite } from './gefahr';
import { eimerPause, freuen } from './laune';
import { BAU, WAREN, gibtGeld, type Lager, type Ware } from './waren';

/**
 * Räuber und Wachtürme — rein. Räuber kommen mit dem Boot, laufen zum nächsten Lager, packen ein, was am meisten daliegt, und rennen zurück. Wachtürme und der eigene
 * Finger spritzen sie nass. Wer durchgeweicht ist, lässt alles fallen und flieht. Geschossen wird nur mit Wasser, und es wird nie jemand verletzt.
 */
export type Raeuber = { x: number; y: number; /** Wie viel Wasser er noch aushält. */ mut: number; weg: number[]; schritt: number; heim: boolean; ware: Ware | null; menge: number; nass: number; weg_: boolean };
/** `von` ist der Wachturm oder das Haus, 0 der Eimer des Spielers, −1 und −2 sind Schiffe von Verbündeten. */
export type Strahl = { von: number; x: number; y: number; alter: number };
export type Raubzug = { /** Bootsplatz im Wasser und das Feld, auf dem sie an Land gehen. */ boot: { x: number; y: number }; land: number; leute: Raeuber[]; strahlen: Strahl[]; laden: Record<number, number>; beute: Lager; verjagt: number };

const LAUFTEMPO = 1.15;
const TRAGEN = 5;
const LADEZEIT = 1.25;
const NACHBARN = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const begehbar = (a: Abgeleitet, i: number) => !a.belegt[i] && KARTE.feld[i] !== 'wasser' && KARTE.feld[i] !== 'berg';

/** Wege von einem Feld aus über freies Land: von jedem Feld der Schritt zurück zum Start. */
function wegeAb(a: Abgeleitet, start: number): Int32Array {
  const her = new Int32Array(N * N).fill(-1);
  her[start] = start;
  const reihe = [start];
  for (let k = 0; k < reihe.length; k++) {
    const i = reihe[k]!;
    const [x, y] = [i % N, Math.floor(i / N)];
    for (const [dx, dy] of NACHBARN) { const [u, v] = [x + dx, y + dy]; if (u < 0 || v < 0 || u >= N || v >= N) continue; const j = nr(u, v); if (her[j] !== -1 || !begehbar(a, j)) continue; her[j] = i; reihe.push(j); }
  }
  return her;
}
const lagerhaeuser = (w: Welt) => w.bauten.filter((b) => b.insel === 0 && (b.art === 'kontor' || b.art === 'markt' || b.art === 'speicher'));
/** Das Feld neben einem Gebäude, das auf dem kürzesten Weg liegt. */
function tuerVon(her: Int32Array, b: Bau): number[] | null {
  let best: number[] | null = null;
  const q = BAU[b.art];
  for (let y = -1; y <= q.t; y++) for (let x = -1; x <= q.b; x++) {
    if ((x === -1 || x === q.b) === (y === -1 || y === q.t)) continue;
    const [u, v] = [b.x + x, b.y + y];
    if (u < 0 || v < 0 || u >= N || v >= N || her[nr(u, v)] === -1) continue;
    const l = [nr(u, v)];
    while (her[l[l.length - 1]!] !== l[l.length - 1] && l.length < 400) l.push(her[l[l.length - 1]!]!);
    if (!best || l.length < best.length) best = l;
  }
  return best?.reverse() ?? null;
}

/** Ein Strand, von dem aus man ein Lager zu Fuß erreicht, aber nicht zu nah: Man soll sie kommen sehen. */
export function landungSuchen(w: Welt, a: Abgeleitet): { land: number; boot: { x: number; y: number } } | null {
  const lager = lagerhaeuser(w).map(mitte);
  const orte: number[] = [];
  for (let i = 0; i < N * N; i++) {
    const [x, y] = [i % N, Math.floor(i / N)];
    if (KARTE.feld[i] !== 'strand' || inselAn(x, y) !== 0 || !begehbar(a, i)) continue;
    const d = Math.min(...lager.map((m) => Math.hypot(m.x - x, m.y - y)));
    if (d > 11 && d < 24 && x > 2 && y > 2 && x < N - 3 && y < N - 3) orte.push(i);
  }
  for (let k = 0; k < Math.min(12, orte.length); k++) {
    const land = orte[(w.notNr * 37 + k * 17) % orte.length]!;
    const her = wegeAb(a, land);
    if (!lagerhaeuser(w).some((b) => tuerVon(her, b))) continue;
    const [x, y] = [land % N, Math.floor(land / N)];
    for (let r = 2; r < 9; r++) for (let q = 0; q < 16; q++) { const [u, v] = [x + Math.cos((q * Math.PI) / 8) * r, y + Math.sin((q * Math.PI) / 8) * r]; if (hoehe(u, v) < MEER - 0.9) return { land, boot: { x: u, y: v } }; }
  }
  return null;
}
export const bandengroesse = (w: Welt) => Math.max(2, Math.ceil(Math.min(4 + Math.max(0, w.epoche) * 2, 2 + w.schwere + Math.floor(w.raubNr / 2) + w.epoche) * (hatInsel(w, 4) ? 0.5 : 1)));

export function ueberfallBeginnen(w: Welt, a: Abgeleitet) {
  const o = landungSuchen(w, a);
  if (!o) { w.raub = null; return; }
  const her = wegeAb(a, o.land);
  const ziele = lagerhaeuser(w).map((b) => tuerVon(her, b)).filter((l): l is number[] => !!l).sort((p, q) => p.length - q.length).slice(0, 3);
  const [x, y] = [(o.land % N) + 0.5, Math.floor(o.land / N) + 0.5];
  w.raub = { ...o, strahlen: [], laden: {}, beute: {}, verjagt: 0, leute: Array.from({ length: bandengroesse(w) }, (_, i) => ({ x: x + ((i % 3) - 1) * 0.35, y: y + Math.floor(i / 3) * 0.35, mut: Math.max(1, 2 + Math.floor((w.epoche + w.schwere) / 2)), weg: ziele[i % ziele.length]!, schritt: -i * 0.9, heim: false, ware: null, menge: 0, nass: 0, weg_: false })) };
  w.raubNr++;
}

/** Nass gespritzt. Wahr, wenn er jetzt genug hat. */
function treffen(w: Welt, r: Raeuber): boolean {
  if (r.weg_ || r.mut <= 0) return false;
  r.mut--; r.nass = 0.5;
  if (r.mut > 0) return false;
  // Er lässt alles fallen, und die Leute tragen es zurück.
  if (r.ware) { einlagern(w, 0, r.ware, r.menge); r.ware = null; r.menge = 0; }
  r.heim = true; w.raub!.verjagt++;
  return true;
}
/** Ein Tipp mit dem Finger: trifft den nächsten Räuber dort. */
export function spritzen(w: Welt, x: number, y: number): 'nass' | 'verjagt' | null {
  const z = w.raub;
  if (!z || !w.not || w.not.kommt > 0) return null;
  let [best, nah]: [Raeuber | null, number] = [null, 2.2];
  for (const r of z.leute) { const d = Math.hypot(r.x - x, r.y - y); if (!r.weg_ && r.mut > 0 && r.schritt >= 0 && d < nah) { best = r; nah = d; } }
  if (!best) return null;
  z.strahlen.push({ von: 0, x: best.x, y: best.y, alter: 0 });
  return treffen(w, best) ? 'verjagt' : 'nass';
}

/** Wo das Schiff eines Verbündeten liegt: neben dem Räuberboot, ein Stück weiter draußen. */
export function helferPlatz(z: Pick<Raubzug, 'boot' | 'land'>, i: number): { x: number; y: number } {
  const [lx, ly] = [(z.land % N) + 0.5, Math.floor(z.land / N) + 0.5];
  const [dx, dy] = [z.boot.x - lx, z.boot.y - ly];
  const l = Math.hypot(dx, dy) || 1;
  const s = i ? -3.4 : 3.4;
  return { x: z.boot.x + (dx / l) * 1.6 - (dy / l) * s, y: z.boot.y + (dy / l) * 1.6 + (dx / l) * s };
}

/** Ein Rechenschritt des Überfalls. Gibt die Beute zurück, wenn alle wieder im Boot sind. */
export function ueberfallTakt(w: Welt, a: Abgeleitet, dt: number): Lager | null {
  const z = w.raub;
  if (!z) return {};
  for (const r of z.leute) {
    if (r.weg_) continue;
    r.nass = Math.max(0, r.nass - dt);
    const flieht = r.mut <= 0;
    // Wer nass wird, bleibt kurz stehen und schüttelt sich.
    if (r.nass > 0 && !flieht) continue;
    r.schritt += dt * LAUFTEMPO * (flieht ? 1.9 : r.ware ? 0.8 : 1) * (r.heim ? -1 : 1);
    const ende = r.weg.length - 1;
    if (!r.heim && r.schritt >= ende) {
      r.schritt = ende; r.heim = true;
      // Genommen wird, wovon am meisten da ist. Von keiner Ware mehr als die Hälfte: Eine Aufgabe soll nie am Räuber scheitern.
      const l = w.lager[0]!;
      const k = WAREN.reduce((p, q) => (l[q] > l[p] ? q : p));
      const m = Math.min(TRAGEN, Math.floor(l[k] / 2));
      if (m > 0) { l[k] -= m; r.ware = k; r.menge = m; }
    }
    if (r.heim && r.schritt <= 0) { r.weg_ = true; if (r.ware) z.beute[r.ware] = (z.beute[r.ware] ?? 0) + r.menge; continue; }
    const s = Math.max(0, r.schritt);
    const [p, q] = [r.weg[Math.floor(s)]!, r.weg[Math.min(ende, Math.floor(s) + 1)]!];
    const f = s - Math.floor(s);
    r.x = (p % N) + 0.5 + ((q % N) - (p % N)) * f; r.y = Math.floor(p / N) + 0.5 + (Math.floor(q / N) - Math.floor(p / N)) * f;
  }
  for (const s of z.strahlen) s.alter += dt;
  z.strahlen = z.strahlen.filter((s) => s.alter < 0.45);
  for (const b of w.bauten) if (b.art === 'wachturm' && !b.pause) {
    const l = (z.laden[b.id] = (z.laden[b.id] ?? 0) + dt * (1 + b.zeit * 0.15));
    if (l < LADEZEIT) continue;
    const m = mitte(b);
    let [best, nah]: [Raeuber | null, number] = [null, reichweite(b)];
    for (const r of z.leute) { const d = Math.hypot(r.x - m.x, r.y - m.y); if (!r.weg_ && r.mut > 0 && r.schritt >= 0 && d < nah) { best = r; nah = d; } }
    if (!best) { z.laden[b.id] = LADEZEIT; continue; }
    z.laden[b.id] = 0;
    z.strahlen.push({ von: b.id, x: best.x, y: best.y, alter: 0 });
    treffen(w, best);
  }
  // Gut gelaunte Leute kommen selbst mit dem Eimer vor die Tür.
  const pause = eimerPause(w);
  if (pause && (z.laden[0] = (z.laden[0] ?? 0) + dt) >= pause) {
    let [best, haus, nah]: [Raeuber | null, number, number] = [null, 0, 5];
    for (const r of z.leute) if (!r.weg_ && r.mut > 0 && r.schritt >= 0) for (const b of w.bauten) if (b.art === 'haus' && b.insel === 0) { const m = mitte(b); const d = Math.hypot(r.x - m.x, r.y - m.y); if (d < nah) { best = r; haus = b.id; nah = d; } }
    if (best) { z.laden[0] = 0; z.strahlen.push({ von: haus, x: best.x, y: best.y, alter: 0 }); treffen(w, best); } else z.laden[0] = pause;
  }
  // Verbündete liegen mit ihrem Schiff neben dem Räuberboot und spritzen, was in ihre Nähe kommt.
  w.freunde.forEach((_, i) => {
    const k = -1 - i;
    if ((z.laden[k] = (z.laden[k] ?? 0) + dt) < 2.4) return;
    const o = helferPlatz(z, i);
    let [best, nah]: [Raeuber | null, number] = [null, 13];
    for (const r of z.leute) { const d = Math.hypot(r.x - o.x, r.y - o.y); if (!r.weg_ && r.mut > 0 && r.schritt >= 0 && d < nah) { best = r; nah = d; } }
    if (!best) { z.laden[k] = 2.4; return; }
    z.laden[k] = 0; z.strahlen.push({ von: k, x: best.x, y: best.y, alter: 0 }); treffen(w, best);
  });
  void a;
  if (z.leute.some((r) => !r.weg_)) return null;
  const beute = z.beute;
  // Wer sie mit leeren Händen heimschickt, bekommt etwas aus der Räuberkasse.
  if (!Object.keys(beute).length) { geldWeg(w, -80 - z.leute.length * 25); if (!gibtGeld(w.epoche)) einlagern(w, 0, 'bernstein', 2 + z.leute.length); freuen(w, 9, 'Räuber verjagt'); }
  w.raub = null;
  return beute;
}
