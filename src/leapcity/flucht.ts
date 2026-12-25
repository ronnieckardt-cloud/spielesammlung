import { standHoehe } from './bewegung';
import { grund, imWasser, zumRand } from './stadt';

/** Der Weg eines Flüchtenden über die Dächer — rein, getestet. Vorher flog er im Bogen von Dach zu Dach, vierzig Meter am Stück. */
type P = { x: number; y: number; z: number };
export type Strecke = { von: P; bis: P; art: 'lauf' | 'satz' | 'kletter'; ab: number; lang: number };
export type Flucht = { teile: readonly Strecke[]; lang: number };
const RASTER = 2;
/** So weit springt er höchstens. Weiter sind die meisten Gassen nicht, und das kann Flo auch. */
export const SATZ = 10;
const bogen = (weit: number) => 0.7 + weit * 0.13;

function route(a: P, b: P): P[] {
  const RAND = 34; const [x0, z0] = [Math.min(a.x, b.x) - RAND, Math.min(a.z, b.z) - RAND];
  const [n, m] = [Math.ceil((Math.max(a.x, b.x) + RAND - x0) / RASTER), Math.ceil((Math.max(a.z, b.z) + RAND - z0) / RASTER)];
  const hoch = new Float32Array(n * m).fill(NaN); const erde = new Float32Array(n * m);
  const y = (i: number, j: number) => { const k = j * n + i; if (Number.isNaN(hoch[k]!)) { const [x, z] = [x0 + i * RASTER, z0 + j * RASTER]; erde[k] = grund(x, z); hoch[k] = zumRand(x, z) > 6 && !imWasser(x, z) ? standHoehe(x, z, 99) : 999; } return hoch[k]!; };
  const zelle = (p: P) => Math.round((p.z - z0) / RASTER) * n + Math.round((p.x - x0) / RASTER);
  const [start, ziel] = [zelle(a), zelle(b)]; const [zi, zj] = [ziel % n, Math.floor(ziel / n)];
  const kosten = new Float32Array(n * m).fill(Infinity); const her = new Int32Array(n * m).fill(-1); const fertig = new Uint8Array(n * m);
  // Kleiner Haufen: immer der bisher billigste Weg zuerst.
  const heap: number[] = []; const wert: number[] = [];
  const rein = (k: number, w: number) => { let i = heap.length; heap.push(k); wert.push(w); while (i > 0) { const e = (i - 1) >> 1; if (wert[e]! <= w) break; heap[i] = heap[e]!; wert[i] = wert[e]!; i = e; } heap[i] = k; wert[i] = w; };
  const raus = () => { const k = heap[0]!; const lk = heap.pop()!; const lw = wert.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && wert[c + 1]! < wert[c]!) c++; if (wert[c]! >= lw) break; heap[i] = heap[c]!; wert[i] = wert[c]!; i = c; } heap[i] = lk; wert[i] = lw; } return k; };
  const rest = (k: number) => Math.hypot((k % n) - zi, Math.floor(k / n) - zj) * RASTER;
  kosten[start] = 0; rein(start, rest(start));
  while (heap.length) {
    const k = raus(); if (fertig[k]) continue; fertig[k] = 1; if (k === ziel) break;
    const [i, j] = [k % n, Math.floor(k / n)]; const yk = y(i, j);
    for (let di = -5; di <= 5; di++) for (let dj = -5; dj <= 5; dj++) {
      const weit = Math.hypot(di, dj) * RASTER; if (!weit || weit > SATZ) continue;
      const nah = Math.abs(di) <= 1 && Math.abs(dj) <= 1; if (!nah && Math.max(Math.abs(di), Math.abs(dj)) < 2) continue;
      const [u, v] = [i + di, j + dj]; if (u < 0 || v < 0 || u >= n || v >= m) continue;
      const l = v * n + u; if (fertig[l]) continue; const yl = y(u, v); if (yl > 900) continue;
      const dy = yl - yk; let c: number;
      if (nah) { if (yl - erde[l]! > 2.5 && standHoehe(x0 + (i + di / 2) * RASTER, z0 + (j + dj / 2) * RASTER, 99) > Math.max(yk, yl) + 2) continue; const unten = yl - erde[l]! < 2.5; c = Math.abs(dy) < weit * 1.15 ? weit * (unten ? 2.2 : 1) : 9 + Math.abs(dy) * (dy > 0 ? 3 : 2); }
      else {
        // Ein Satz lohnt sich nur über eine Lücke, und nichts darf im Weg stehen.
        if (dy > 1.8 || dy < -6) continue; let [luecke, frei] = [false, true]; const s = Math.ceil(weit / 1);
        for (let q = 1; q < s && frei; q++) { const t = q / s; const w = y(Math.round(i + di * t), Math.round(j + dj * t)); const o = yk + dy * t + 4 * bogen(weit) * t * (1 - t); if (w > o - 0.1) frei = false; if (w < Math.min(yk, yl) - 1.6) luecke = true; }
        if (!frei || !luecke) continue; c = weit * 1.25 + 3;
      }
      const neu = kosten[k]! + c; if (neu < kosten[l]!) { kosten[l] = neu; her[l] = k; rein(l, neu + rest(l)); }
    }
  }
  const w: P[] = []; for (let k = ziel; k >= 0; k = her[k]!) w.push({ x: x0 + (k % n) * RASTER, y: y(k % n, Math.floor(k / n)), z: z0 + Math.floor(k / n) * RASTER });
  return w.reverse();
}
const merk = new WeakMap<readonly P[], Flucht>();
export function fluchtweg(weg: readonly P[]): Flucht {
  const da = merk.get(weg); if (da) return da;
  const p: P[] = []; for (let i = 0; i + 1 < weg.length; i++) { const r = route(p.at(-1) ?? weg[i]!, weg[i + 1]!); p.push(...(p.length ? r.slice(1) : r)); }
  const teile: Strecke[] = []; let ab = 0;
  for (let i = 0; i + 1 < p.length; i++) { const [von, bis] = [p[i]!, p[i + 1]!]; const [weit, dy] = [Math.hypot(bis.x - von.x, bis.z - von.z), Math.abs(bis.y - von.y)]; // Zwischen zwei Punkten auf zwei Dächern kann auch ein schmaler Spalt liegen.
    const spalt = [0.25, 0.5, 0.75].some((t) => standHoehe(von.x + (bis.x - von.x) * t, von.z + (bis.z - von.z) * t, 99) < Math.min(von.y, bis.y) - 1);
    const art = weit > 3 || (spalt && dy < 4) ? 'satz' : dy < weit * 1.15 ? 'lauf' : 'kletter'; const lang = Math.hypot(weit, dy); teile.push({ von, bis, art, ab, lang }); ab += lang; }
  const f = { teile, lang: ab }; merk.set(weg, f); return f;
}
export type Fluchtort = P & { blick: number; art: Strecke['art'] };
export function fluchtort(f: Flucht, s: number): Fluchtort {
  let [a, b] = [0, f.teile.length - 1]; while (a < b) { const m = (a + b + 1) >> 1; if (f.teile[m]!.ab <= s) a = m; else b = m - 1; }
  const q = f.teile[a]!; const t = Math.max(0, Math.min(1, (s - q.ab) / q.lang)); const [x, z] = [q.von.x + (q.bis.x - q.von.x) * t, q.von.z + (q.bis.z - q.von.z) * t]; const g = q.von.y + (q.bis.y - q.von.y) * t;
  const auf = q.bis.y > q.von.y;
  // An einer Wand geht es erst senkrecht, dann waagerecht; im Lauf folgt er der Dachfläche.
  if (q.art === 'kletter') { const w = auf ? Math.max(0, (t - 0.8) / 0.2) : Math.min(1, t / 0.2); return { x: q.von.x + (q.bis.x - q.von.x) * w, y: q.von.y + (q.bis.y - q.von.y) * (auf ? Math.min(1, t / 0.85) : Math.max(0, (t - 0.15) / 0.85)), z: q.von.z + (q.bis.z - q.von.z) * w, blick: Math.atan2(q.bis.z - q.von.z, q.bis.x - q.von.x), art: q.art }; }
  const y = q.art === 'satz' ? g + 4 * bogen(Math.hypot(q.bis.x - q.von.x, q.bis.z - q.von.z)) * t * (1 - t) : ((oben) => (Math.abs(oben - g) < 6 ? oben : g))(standHoehe(x, z, 99));
  // Um die Ecke dreht er sich, er springt nicht herum.
  const v = f.teile[Math.min(f.teile.length - 1, a + 1)]!; const w0 = Math.atan2(q.bis.z - q.von.z, q.bis.x - q.von.x); const w1 = Math.atan2(v.bis.z - v.von.z, v.bis.x - v.von.x); const d = Math.atan2(Math.sin(w1 - w0), Math.cos(w1 - w0));
  return { x, y, z, blick: w0 + d * t * 0.5, art: q.art };
}
