import { rng } from '../core/rng';
import { parcoursRecks, parcoursTeile } from './parkour';
import { LINIENHAEUSER, radTeile } from './radbau';
import { GRENZE, HAEUSER, ILM, PLAETZE, RAND, STRASSEN, abstand, bodenHoehe, dachHoehe, einsortieren, grund, haus, nahe, richtung, strahl, trifft, welt, type Haus, type Kasten, bahnRand } from './stadt';

/**
 * Alles, worüber man springt, woran man schwingt und was einen hochwirft — rein. Bild und Bewegung lesen dieselbe Liste: Was man
 * sieht, trägt auch, und was trägt, sieht man.
 */
export type DingArt = 'kamin' | 'gaube' | 'markise' | 'schirm' | 'stand' | 'bank' | 'kiste' | 'kuebel' | 'mauer' | 'becken' | 'figur' | 'sockel' | 'saeule' | 'karren' | 'stamm' | 'tisch' | 'auto' | 'laterne' | 'theke' | 'palette' | 'container' | 'trommel' | 'balken' | 'rampe' | 'podest' | 'reifen' | 'kissen' | 'stein' | 'rohr' | 'block' | 'pfosten';
export type Ding = Kasten & { art: DingArt; y0: number; y1: number; nr: number; ton: number; haus: number };
/** Federndes Tuch: wirft hoch, umso höher, je schneller man fällt. */
export const FEDERT: ReadonlySet<DingArt> = new Set(['markise', 'schirm', 'stand']);
const MASS: Record<DingArt, [number, number, number]> = { kamin: [0.95, 0.65, 1], gaube: [1.7, 1.5, 1.5], markise: [5, 1.5, 0.35], schirm: [3, 3, 0.4], stand: [3.4, 2.3, 0.35], bank: [1.9, 0.6, 0.5], kiste: [1.1, 1.1, 1], kuebel: [1.4, 1.4, 0.75], mauer: [5, 0.6, 1.1], becken: [5, 5, 0.85], figur: [1, 1, 3.2], sockel: [3, 2.4, 2.5], saeule: [1.5, 1.5, 3.4], karren: [3, 1.6, 1.25], stamm: [0.5, 0.5, 3], tisch: [0.9, 0.9, 0.75], auto: [4.3, 1.8, 1.42], laterne: [0.3, 0.3, 4.4], theke: [2, 0.8, 1.05], palette: [1.4, 1.2, 0.45], container: [6, 2.4, 2.5], trommel: [1.5, 1.5, 1], balken: [5, 0.7, 0.2], rampe: [3.4, 2, 1.1], podest: [2.4, 1.8, 1.2], reifen: [1.2, 1.2, 0.75], kissen: [9, 7, 1.7], stein: [2, 1.7, 1], rohr: [3, 1.5, 1.5], block: [4.4, 0.5, 1.1], pfosten: [0.14, 0.14, 3.2] };
/** Höhe der Oberseite an einer Stelle: Eine Rampe steigt mit ihrer Länge (+x) an, alles andere ist oben eben. */
export function obenAuf(d: Ding, x: number, z: number): number { return d.art !== 'rampe' ? d.y1 : d.y0 + (d.y1 - d.y0) * Math.max(0, Math.min(1, ((x - d.x) * d.c + (z - d.z) * d.s) / d.b + 0.5)); }
/** Buden zum Einkehren. Wer verkauft, steht hier; der Tresen steht einen Schritt davor. */
export const BUDENORTE = [{ id: 'b-wurst', art: 'wurst', x: 17, z: 16, blick: -2.3 }, { id: 'b-eis', art: 'eis', x: -126, z: 72.5, blick: -1.7 }, { id: 'b-wurst2', art: 'wurst', x: -248, z: -10, blick: 2.8 }, { id: 'b-eis2', art: 'eis', x: 112, z: 108, blick: 0.4 }, { id: 'b-laden', art: 'laden', x: -20, z: 8, blick: 0.2 }] as const;

export type Baum = { x: number; y: number; z: number; /** Kronenhalbmesser. */ r: number; /** Höhe der Kronenmitte über dem Boden. */ h: number; art: 0 | 1 | 2 | 3; nr: number };
/** Stange an einer Hauswand: Ausleger eines Zunftschilds oder Fahnenmast. Man schwingt quer dazu, also die Straße entlang. */
export type Stange = { nr: number; x: number; y: number; z: number; /** Von der Wand weg. */ ax: number; az: number; lang: number; fahne: boolean; ton: number; /** Steht frei auf zwei Pfosten statt an einer Wand. */ reck?: boolean };
export const DAECHER: readonly Haus[] = HAEUSER.filter((h) => h.art !== 'bruecke' && h.art !== 'schuppen');
export const first = (h: Haus) => dachHoehe(h, 0, 0);

const PARKT = new Set(['Wielandstraße', 'Coudraystraße', 'Marienstraße', 'Amalienstraße', 'Cranachstraße', 'Lisztstraße', 'Prellerstraße', 'Friedensstraße', 'Am Horn']);
const frei = (x: number, z: number, r: number) => nahe(x, z, r).length === 0;
function baeume(): Baum[] {
  const z = rng('baeume');
  const l: Baum[] = [];
  const raster = new Map<number, Baum[]>();
  const fach = (x: number, zz: number) => Math.floor((x + 500) / 9) * 1000 + Math.floor((zz + 500) / 9);
  const setzen = (x: number, zz: number, r: number, art: Baum['art'], luft = 0.62) => {
    if (!frei(x, zz, Math.min(r * 0.8, 2.6)) || bahnRand(x, zz) < 0.6) return;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of raster.get(fach(x + i * 9, zz + j * 9)) ?? []) if (Math.hypot(b.x - x, b.z - zz) < (b.r + r) * luft) return;
    const y = grund(x, zz);
    if (y < -4.9) return;
    const b: Baum = { x, y, z: zz, r, h: art === 1 ? r * 2.1 : 2.6 + r * 0.95, art, nr: l.length };
    l.push(b);
    const k = fach(x, zz); raster.set(k, [...(raster.get(k) ?? []), b]);
  };
  // Alleen: Schillerstraße, Theaterplatz, Graben
  const reihe = (name: string, seit: number, takt: number, r: number) => { const s = STRASSEN.find((q) => q.name === name)!; for (let i = 0; i < s.p.length - 1; i++) { const [a, b] = [s.p[i]!, s.p[i + 1]!]; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let p = takt / 2; p < g; p += takt) for (const v of seit ? [-1, 1] : [1]) setzen(a[0] + ((b[0] - a[0]) * p) / g - ((b[1] - a[1]) / g) * seit * v, a[1] + ((b[1] - a[1]) * p) / g + ((b[0] - a[0]) / g) * seit * v, r, 0); } };
  reihe('Schillerstraße', 2.6, 15, 2.2); reihe('Leibnizallee', 6.5, 12, 2.9); reihe('Belvederer Blick', 3, 11, 2.6);
  for (let i = 0; i < 9; i++) { const a = -0.9 + (i / 9) * Math.PI * 2; if (Math.abs(Math.cos(a)) < 0.88) setzen(-268 + Math.cos(a) * 26, Math.sin(a) * 26, 2.4, 0); }
  for (const [x, zz] of [[-104, -178], [-104, -148], [-50, -188], [98, 60], [70, 62], [-120, -318], [-104, -322], [-140, 216], [-126, 196]] as const) setzen(x, zz, 2.6, 0);
  // Park, Uferbäume, Gärten und der Wald ringsum
  for (let i = 0; i < 11000; i++) {
    const [x, zz] = [(z.zahl() - 0.5) * RAND * 2, (z.zahl() - 0.5) * RAND * 2];
    const [g, t] = [z.zahl(), z.zahl()];
    const rand = Math.max(Math.abs(x), Math.abs(zz)) - GRENZE;
    if (rand > 5) { if (t < 0.55) setzen(x, zz, 3 + g * 2.2, t < 0.18 ? 1 : 2, 0.5); continue; }
    if (rand > -4) continue;
    if (STRASSEN.some((s) => abstand(s.p, x, zz).d < s.b / 2 + (s.art === 'weg' ? 1.4 : 3)) || PLAETZE.some((p) => Math.hypot(p.x - x, p.z - zz) < p.r + 2)) continue;
    const ilm = abstand(ILM, x, zz).d;
    const park = (x > 104 && zz > 78) || x > 224;
    if (park) {
      // Lichtungen und Gehölze: Der Park ist gemalt, nicht gestreut.
      const w = Math.sin(x * 0.031 + 1.3) * Math.cos(zz * 0.027 + 0.4) + Math.sin((x + zz) * 0.017) * 0.6;
      if (ilm < 16 && t < 0.3) setzen(x, zz, 2.6 + g * 1.2, 3);
      else if (w > 0.15 && t < 0.42) setzen(x, zz, 2.8 + g * 2.4, t < 0.05 ? 1 : 2, 0.7);
      else if (t < 0.012) setzen(x, zz, 3.6 + g * 1.6, 2);
    } else if (t < 0.085) setzen(x, zz, 1.7 + g * 1.7, g < 0.12 ? 1 : 0, 0.9);
  }
  return l;
}
export const BAEUME: readonly Baum[] = baeume();

function bauen(): { dinge: Ding[]; stangen: Stange[] } {
  const l: Ding[] = [];
  const stangen: Stange[] = [];
  const legen = (art: DingArt, x: number, z: number, y: number, w: number, o: Partial<{ b: number; t: number; h: number; ton: number; haus: number }> = {}) => { const [b, t, h] = MASS[art]; const d: Ding = { art, x, z, b: o.b ?? b, t: o.t ?? t, c: Math.cos(w), s: Math.sin(w), y0: y, y1: y + (o.h ?? h), nr: l.length, ton: o.ton ?? 0, haus: o.haus ?? -1 }; l.push(d); return d; };
  const boden: Ding[] = [];
  /** Am Boden: nur, wo weder Haus noch anderes steht. */
  const stellen = (art: DingArt, x: number, z: number, w: number, o: Parameters<typeof legen>[5] = {}, luft = 0.9) => {
    const [b, t] = [o.b ?? MASS[art][0], o.t ?? MASS[art][1]];
    const k = { x, z, b, t, c: Math.cos(w), s: Math.sin(w) };
    if (art !== 'auto' && bahnRand(x, z) < Math.min(1.6, Math.hypot(b, t) / 2)) return null;
    if (nahe(x, z, Math.hypot(b, t) / 2 + 0.2).some((h) => trifft(h, k, 0.05)) || boden.some((d) => trifft(d, k, luft)) || BAEUME.some((q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(b, t) / 2 + 0.5)) return null;
    const y = art === 'schirm' ? 2.35 : art === 'stand' ? 2.45 : 0;
    const d = legen(art, x, z, grund(x, z) + y, w, o); boden.push(d); return d;
  };
  for (const h of DAECHER) {
    const w = Math.atan2(h.s, h.c);
    const z = rng(`haus-${h.nr}`);
    const quer = h.dach === 'giebel';
    const aufs = (lx: number, lz: number) => { const [x, zz] = welt(h, lx, lz); return [x, zz, dachHoehe(h, lx, lz)] as const; };
    if (h.dach === 'sattel' || h.dach === 'giebel' || h.dach === 'mansard' || ((h.dach === 'walm') && !h.name)) {
      // Kamine sitzen dicht am First, damit sie den Lauf über die Dächer gliedern.
      const lang = quer ? h.t : h.b;
      const n = lang > 24 ? 3 : z.zahl() < 0.72 ? 1 : 2;
      for (let i = 0; i < n; i++) { const p = (((i + 0.5) / n - 0.5) * 0.72 + (z.zahl() - 0.5) * 0.12) * lang; const q = (z.zahl() < 0.5 ? -1 : 1) * (0.9 + z.zahl() * 0.8 + (LINIENHAEUSER.has(h.nr) ? 1 : 0)); const [x, zz, y] = quer ? aufs(q, p) : aufs(p, q); if (Math.abs(p) > 1.6) legen('kamin', x, zz, y - 0.6, w + (quer ? Math.PI / 2 : 0), { h: h.hoch - y + 1.5 + z.zahl() * 0.5, haus: h.nr, ton: z.ganzzahl(3) }); }
    }
    if ((h.dach === 'sattel' || h.dach === 'mansard') && h.art !== 'kirche') {
      const n = Math.max(1, Math.floor(h.b / 4.4));
      const an = z.zahl() < (h.dach === 'mansard' ? 0.95 : 0.6);
      const [tief, hoch] = h.dach === 'mansard' ? [0.75, 1.7] : [1.5, 1.45];
      if (an) for (const v of [1, -1]) for (let i = 0; i < n; i++) {
        const lx = ((i + 0.5) / n - 0.5) * h.b * 0.86;
        const lzv = h.t / 2 - tief;
        const y0 = dachHoehe(h, lx, lzv);
        // Nach hinten so tief, bis das Dach die Gaube einholt.
        let t = 0.6; while (t < 3.4 && dachHoehe(h, lx, lzv - t) < y0 + hoch - 0.1) t += 0.2;
        const [x, zz] = welt(h, lx, (lzv - t / 2) * v);
        legen('gaube', x, zz, y0 - 0.25, w + (v < 0 ? Math.PI : 0), { t, h: hoch + 0.25, haus: h.nr, ton: h.ton });
      }
    }
    if (h.laden && z.zahl() < 0.62) { const b = h.b * (0.5 + z.zahl() * 0.3); const [x, zz] = welt(h, (z.zahl() - 0.5) * (h.b - b - 1.4), h.t / 2 + 0.75); if (nahe(x, zz, 0.6).every((q) => q === h) && !PLAETZE.some((p) => Math.hypot(p.x - x, p.z - zz) < p.r - 3)) legen('markise', x, zz, 2.75, w, { b, ton: z.ganzzahl(6), haus: h.nr }); }
    if (h.h > 7.5 && h.art !== 'kirche' && h.art !== 'turm' && h.art !== 'villa' && (h.name ? z.zahl() < 0.5 : z.zahl() < 0.24)) {
      const lang = 1.9 + z.zahl() * 0.5;
      const lx = (z.zahl() < 0.5 ? -1 : 1) * h.b * 0.3;
      const [x, zz] = welt(h, lx, h.t / 2);
      const [ax, az] = richtung(h, 0, 1);
      // Die Bahn die Straße entlang muss frei sein, sonst schwingt man gegen den Nachbarn.
      if ([-4, -2, 0, 2, 4].every((p) => frei(x + ax * 1.4 - az * p, zz + az * 1.4 + ax * p, 0.4))) stangen.push({ nr: stangen.length, x, y: 5.4 + z.zahl() * 1.6, z: zz, ax, az, lang, fahne: z.zahl() < 0.45, ton: z.ganzzahl(6) });
    }
  }
  // --- Plätze ---
  const z = rng('plaetze');
  const kreisF = (x: number, zz: number, n: number, r: number, f: (x: number, z: number, w: number, i: number) => void, ab = 0) => { for (let i = 0; i < n; i++) { const a = ab + (i / n) * Math.PI * 2; f(x + Math.cos(a) * r, zz + Math.sin(a) * r, a - Math.PI / 2, i); } };
  const cafe = (x: number, zz: number, w: number) => { if (stellen('schirm', x, zz, w, { ton: z.ganzzahl(5) }, 1.1)) for (const [a, b] of [[-0.9, 0], [0.9, 0.3]] as const) legen('tisch', x + a * Math.cos(w) - b * Math.sin(w), zz + a * Math.sin(w) + b * Math.cos(w), grund(x, zz), w); };
  BUDENORTE.forEach((q, i) => { const [x, zz] = [q.x + Math.cos(q.blick), q.z + Math.sin(q.blick)]; boden.push(legen('theke', x, zz, grund(x, zz), q.blick - Math.PI / 2, { ton: q.art === 'wurst' ? 0 : q.art === 'eis' ? 1 : 2, haus: i })); });
  // Alte Laternen, immer abwechselnd links und rechts
  for (const s of STRASSEN) { let seite = 1; for (let i = 0; i < s.p.length - 1; i++) { const [a, b] = [s.p[i]!, s.p[i + 1]!]; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); const [dx, dz] = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]; const takt = s.art === 'weg' ? 34 : 21; for (let p = takt * 0.4; p < g; p += takt) { seite = -seite; for (const v of [seite, -seite]) { const q = (s.art === 'asphalt' ? s.b / 2 + 0.35 : s.art === 'weg' ? s.b / 2 + 0.6 : s.b / 2 - 0.45) * v; if (stellen('laterne', a[0] + dx * p - dz * q, a[1] + dz * p + dx * q, Math.atan2(dz, dx), {}, 1.2)) break; } } } }
  for (const p of PLAETZE) kreisF(p.x, p.z, Math.round(p.r / 4.5), p.r - 4.6, (x, zz, w) => { stellen('laterne', x, zz, w, { h: 4.7 }, 1.2); }, 0.9);
  // Markt: Brunnen im Norden, Stände in zwei Reihen
  stellen('becken', 2, -15, 0); legen('figur', 2, -15, 0.6, 0, { h: 3.4 });
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) stellen('stand', -12 + i * 8.4, 3.5 + q * 5, q > 0 ? 0 : Math.PI, { ton: (i * 2 + (q > 0 ? 1 : 0)) % 6 });
  for (let i = 0; i < 5; i++) cafe(-20 + i * 4.6, -25, 0); for (let i = 0; i < 4; i++) cafe(23.5, -8 + i * 5, 0); for (let i = 0; i < 3; i++) cafe(-6 + i * 5, 25, 0);
  // Theaterplatz: das Dichterdenkmal vor dem Theater
  stellen('sockel', -286, 0, -Math.PI / 2, { b: 3.6, t: 2.6, h: 2.6 }); legen('figur', -286, 0, 2.6, -Math.PI / 2, { b: 2.4, t: 1.2, h: 3.3, ton: 1 });
  for (let i = 0; i < 5; i++) cafe(-262 + i * 4.8, -24, 0); for (let i = 0; i < 4; i++) cafe(-256 + i * 4.8, 22, 0);
  // Herderplatz und Frauenplan
  stellen('sockel', -66, -136, 0, { b: 1.8, t: 1.8, h: 2 }); legen('figur', -66, -136, 2, 0, { b: 0.9, t: 0.8, h: 2.5, ton: 1 });
  for (let i = 0; i < 4; i++) cafe(-94 + i * 5, -132, 0.2); for (let i = 0; i < 4; i++) cafe(-50 + i * 4.8, 172, 0); stellen('becken', -20, 200, 0, { b: 3.4, t: 3.4 }); legen('figur', -20, 200, 0.5, 0, { b: 0.7, t: 0.7, h: 2.2 });
  stellen('sockel', 82, 44, 0, { b: 2.6, t: 3.6, h: 2.8 }); legen('figur', 82, 44, 2.8, 0, { b: 1.1, t: 3, h: 3.2, ton: 2 });
  stellen('becken', -302, -138, 0, { b: 6, t: 6, h: 0.7 });
  for (const p of PLAETZE) { kreisF(p.x, p.z, Math.round(p.r / 3), p.r - 2.6, (x, zz, w, i) => { if (i % 2) stellen('bank', x, zz, w); else stellen('kuebel', x, zz, w, { ton: z.ganzzahl(4) }); }, 0.3); const a = z.zahl() * 6; stellen('saeule', p.x + Math.cos(a) * (p.r - 5), p.z + Math.sin(a) * (p.r - 5), 0, { ton: z.ganzzahl(4) }); }
  // Schillerstraße: Bänke zwischen den Bäumen, Cafés, Karren
  for (const s of STRASSEN) for (let i = 0; i < s.p.length - 1; i++) {
    const [a, b] = [s.p[i]!, s.p[i + 1]!];
    const g = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / g, (b[1] - a[1]) / g];
    const w = Math.atan2(dz, dx);
    for (let p = 5 + z.zahl() * 4; p < g - 4; p += (s.art === 'weg' ? 26 : 8.5) + z.zahl() * 7) {
      const v = z.zahl() < 0.5 ? -1 : 1;
      const seit = (s.art === 'weg' ? s.b / 2 + 0.7 : s.b / 2 + (s.art === 'asphalt' ? 1.25 : 0.1)) * v;
      const [x, zz] = [a[0] + dx * p - dz * seit, a[1] + dz * p + dx * seit];
      const was = z.zahl();
      if (s.art === 'weg') stellen('bank', x, zz, w); else if (was < 0.3) stellen('kuebel', x, zz, w, { ton: z.ganzzahl(4) }); else if (was < 0.5) stellen('kiste', x, zz, w + (z.zahl() - 0.5) * 0.5, { ton: z.ganzzahl(3) }); else if (was < 0.68) stellen('bank', x, zz, w); else if (was < 0.76 && s.b > 7) stellen('karren', x, zz, w, { ton: z.ganzzahl(4) }); else if (was < 0.8 && s.b > 7) stellen('saeule', x, zz, w, { ton: z.ganzzahl(4), b: 1.3, t: 1.3 });
      if (s.name === 'Schillerstraße' && z.zahl() < 0.4) cafe(a[0] + dx * (p + 4) - dz * v * 5.6, a[1] + dz * (p + 4) + dx * v * 5.6, w);
    }
  }
  // Geparkt wird nur, wo niemand fährt.
  for (const s of STRASSEN) if (PARKT.has(s.name)) for (let i = 0; i < s.p.length - 1; i++) { const [a, b] = [s.p[i]!, s.p[i + 1]!]; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); const [dx, dz] = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]; for (let p = 7; p < g - 7; p += 5.6 + z.zahl() * 9) { const v = z.zahl() < 0.5 ? -1 : 1; const q = (s.b / 2 - 1.05) * v; if (z.zahl() < 0.6) stellen('auto', a[0] + dx * p - dz * q, a[1] + dz * p + dx * q, Math.atan2(dz, dx) + (v < 0 ? Math.PI : 0), { ton: z.ganzzahl(7) }); } }
  // Park: alte Mauerreste zum Balancieren
  for (let i = 0; i < 26; i++) { const [x, zz] = [120 + z.zahl() * 230, 90 + z.zahl() * 290]; if (grund(x, zz) > -4 && !STRASSEN.some((s) => abstand(s.p, x, zz).d < s.b / 2 + 2)) stellen('mauer', x, zz, z.zahl() * 3.1, { b: 3 + z.zahl() * 5, h: 0.8 + z.zahl() * 1.3 }); }
  for (const b of BAEUME) if (b.r > 1.5 && Math.max(Math.abs(b.x), Math.abs(b.z)) < GRENZE + 3) legen('stamm', b.x, b.z, b.y - 0.3, b.nr, { b: 0.3 + b.r * 0.09, t: 0.3 + b.r * 0.09, h: b.h - b.r * 0.4 + 0.3 });
  // Fürs Trial-Rad. Ganz am Ende, damit alles andere seinen Platz und seine Nummer behält.
  for (const q of radTeile()) legen(q.art, q.x, q.z, q.y0, q.w, { b: q.b, t: q.t, h: q.y1 - q.y0, ton: q.ton, haus: -2 });
  // Und zuletzt die Parcours, aus demselben Grund.
  for (const q of parcoursTeile()) legen(q.art, q.x, q.z, q.y0, q.w, { b: q.b, t: q.t, h: q.y1 - q.y0, ton: q.ton });
  for (const q of parcoursRecks()) stangen.push({ nr: stangen.length, ...q, fahne: false, reck: true });
  return { dinge: l, stangen };
}
const alles = bauen();
export const DINGE: readonly Ding[] = alles.dinge;
export const STANGEN: readonly Stange[] = alles.stangen;
/** Sitzplätze an Cafétischen und auf Bänken. */
export type Sitz = { x: number; y: number; z: number; blick: number; /** Höhe der Sitzfläche über dem Boden. */ hoch: number };
export const TISCHE: readonly Sitz[] = DINGE.flatMap((d): Sitz[] => {
  const w = Math.atan2(d.s, d.c);
  if (d.art === 'tisch') return [-1, 1].map((v) => { const [x, z] = welt(d, 0, v * 0.66); return { x, y: d.y0, z, blick: w - (v * Math.PI) / 2, hoch: 0.47 }; });
  if (d.art === 'bank' && d.nr % 2) { const [x, z] = welt(d, d.nr % 3 === 0 ? 0.4 : -0.35, -0.02); return [{ x, y: d.y0, z, blick: w + Math.PI / 2, hoch: 0.49 }]; }
  return [];
});
export const dingeNah = einsortieren(DINGE);
export const baeumeNah = einsortieren(BAEUME.map((b) => ({ ...b, b: b.r * 2, t: b.r * 2, c: 1, s: 0 })));
export const stangenNah = einsortieren(STANGEN.map((q) => ({ x: q.x + (q.ax * q.lang) / 2, z: q.z + (q.az * q.lang) / 2, b: 4, t: 4, c: 1, s: 0, q })));

/** Wimpelketten: straffe Seile von einem hohen Dach auf ein tieferes. Daran rutscht man hinunter. */
export type Seil = { nr: number; ax: number; ay: number; az: number; bx: number; by: number; bz: number; lang: number };
function spannen(): Seil[] {
  const z = rng('seile');
  const erg: Seil[] = [];
  const voll = new Set<number>();
  const spitze = (h: Haus) => ({ h, x: h.x, z: h.z, y: first(h) });
  const alleS = DAECHER.filter((h) => h.b * h.t > 70 && !h.name).map(spitze);
  const kopf = ['Herderkirche', 'Schlossturm', 'Rathausturm', 'Kasseturm', 'Jakobskirche', 'Nationaltheater', 'Bücherturm', 'Bauhaus-Museum', 'Neues Museum'].flatMap((n) => { const t = HAEUSER.filter((h) => h.name === n).reduce((a, b) => (b.hoch > a.hoch ? b : a)); return [spitze(t)]; });
  for (const a of [...kopf, ...kopf, ...z.mischen(alleS)]) {
    const turm = kopf.includes(a);
    if ((!turm && voll.has(a.h.nr)) || erg.length >= 38) continue;
    const ziele = alleS.filter((b) => !voll.has(b.h.nr) && a.y - b.y > 3 && a.y - b.y < (turm ? 50 : 14) && Math.hypot(a.x - b.x, a.z - b.z) > (turm ? 60 : 34) && Math.hypot(a.x - b.x, a.z - b.z) < (turm ? 135 : 90));
    for (const b of z.mischen(ziele).slice(0, 14)) {
      const g = Math.hypot(b.x - a.x, b.z - a.z);
      const [dx, dz] = [(b.x - a.x) / g, (b.z - a.z) / g];
      const [ax, az, bx, bz] = [a.x + dx * 0.5, a.z + dz * 0.5, b.x - dx * 0.6, b.z - dz * 0.6];
      const [ay, by] = [a.y + 3.1, b.y + 2.8];
      const lang = Math.hypot(bx - ax, by - ay, bz - az);
      const e = [(bx - ax) / lang, (by - ay) / lang, (bz - az) / lang] as const;
      const [sx, sz] = [-e[2] * 0.9, e[0] * 0.9];
      // Weder Seil noch Beine dürfen unterwegs an ein Dach stoßen.
      if ([0.1, 2.25].some((t) => [-1, 0, 1].some((s) => strahl(ax + dx * 2 + sx * s, ay - t + e[1] * 2, az + dz * 2 + sz * s, e[0], e[1], e[2], lang - 5) !== null))) continue;
      if (baumDazwischen(ax, ay, az, e, lang)) continue;
      erg.push({ nr: erg.length, ax, ay, az, bx, by, bz, lang });
      voll.add(a.h.nr); voll.add(b.h.nr);
      break;
    }
  }
  return erg;
}
function baumDazwischen(x: number, y: number, z: number, e: readonly [number, number, number], lang: number) { for (let t = 4; t < lang - 4; t += 4) { const p = [x + e[0] * t, y + e[1] * t - 1.5, z + e[2] * t] as const; if (baeumeNah(p[0], p[2], 0).some((b) => p[1] < b.y + b.h + b.r)) return true; } return false; }
export const SEILE: readonly Seil[] = spannen();
export const seilPunkt = (s: Seil, t: number) => ({ x: s.ax + (s.bx - s.ax) * t, y: s.ay + (s.by - s.ay) * t, z: s.az + (s.bz - s.az) * t });
export const turm = (name: string) => { const h = HAEUSER.filter((q) => q.name === name).reduce((a, b) => (b.hoch > a.hoch ? b : a), haus(name)); return { x: h.x, y: bodenHoehe(h.x, h.z), z: h.z }; };
