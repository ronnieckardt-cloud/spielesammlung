import { rng } from '../core/rng';
import { parcoursRecks, parcoursTeile } from './parkour';
import { MOEBEL } from './raeume';
import { LINIENHAEUSER, radTeile } from './radbau';
import { STEGE, STEG_HOCH } from './wasser';
import { HAEUSER, ILM, KARTE, PLAETZE, PLAETZE_ALT, PLAETZE_NEU, STRASSEN, STRASSEN_ALT, STRASSEN_NEU, VORPLATZ, abstand, altstadt, teichBei, zumRand, type Platz, type Strasse, bodenHoehe, dachHoehe, einsortieren, grund, haus, nahe, randHoehe, richtung, strahl, trifft, welt, type Haus, type Kasten, bahnRand } from './stadt';

/**
 * Alles, worüber man springt, woran man schwingt und was einen hochwirft — rein. Bild und Bewegung lesen dieselbe Liste: Was man
 * sieht, trägt auch, und was trägt, sieht man.
 */
export const BOLZPLATZ = { x: -663, z: -118, b: 25, t: 15 } as const;
/** Das Publikum schaut nach Süden: Im Norden steht der Turm der Gedenkstätte, und der ist keine Kulisse. */
export const BUEHNE = { x: 92, z: -415 } as const;
export type DingArt = 'kamin' | 'gaube' | 'markise' | 'schirm' | 'stand' | 'bank' | 'kiste' | 'kuebel' | 'mauer' | 'becken' | 'figur' | 'sockel' | 'saeule' | 'karren' | 'stamm' | 'tisch' | 'auto' | 'laterne' | 'theke' | 'palette' | 'container' | 'trommel' | 'balken' | 'rampe' | 'podest' | 'reifen' | 'kissen' | 'stein' | 'rohr' | 'block' | 'pfosten' | 'wagon' | 'wartehaus' | 'ballen' | 'netzstand' | 'tor' | 'buehne' | 'turm' | 'steg';
export type Ding = Kasten & { art: DingArt; y0: number; y1: number; nr: number; ton: number; haus: number };
/** Federndes Tuch: wirft hoch, umso höher, je schneller man fällt. */
export const FEDERT: ReadonlySet<DingArt> = new Set(['markise', 'schirm', 'stand']);
const MASS: Record<DingArt, [number, number, number]> = { turm: [1.4, 2.2, 3], steg: [6, 1.8, 0.16], kamin: [0.95, 0.65, 1], gaube: [1.7, 1.5, 1.5], markise: [5, 1.5, 0.35], schirm: [3, 3, 0.4], stand: [3.4, 2.3, 0.35], bank: [1.9, 0.6, 0.5], kiste: [1.1, 1.1, 1], kuebel: [1.4, 1.4, 0.75], mauer: [5, 0.6, 1.1], becken: [5, 5, 0.85], figur: [1, 1, 3.2], sockel: [3, 2.4, 2.5], saeule: [1.5, 1.5, 3.4], karren: [3, 1.6, 1.25], stamm: [0.5, 0.5, 3], tisch: [0.9, 0.9, 0.75], auto: [4.3, 1.8, 1.42], laterne: [0.3, 0.3, 4.4], theke: [2, 0.8, 1.05], palette: [1.4, 1.2, 0.45], container: [6, 2.4, 2.5], trommel: [1.5, 1.5, 1], balken: [5, 0.7, 0.2], rampe: [3.4, 2, 1.1], podest: [2.4, 1.8, 1.2], reifen: [1.2, 1.2, 0.75], kissen: [9, 7, 1.7], stein: [2, 1.7, 1], rohr: [3, 1.5, 1.5], block: [4.4, 0.5, 1.1], pfosten: [0.14, 0.14, 3.2], wagon: [19, 2.9, 3.8], wartehaus: [4.2, 1.7, 2.6], ballen: [1.7, 1.5, 1.5], netzstand: [3, 2.2, 2.4], tor: [4.4, 1.3, 2.1], buehne: [9, 5, 1] };
/** Höhe der Oberseite an einer Stelle: Eine Rampe steigt mit ihrer Länge (+x) an, alles andere ist oben eben. */
export function obenAuf(d: Ding, x: number, z: number): number { return d.art !== 'rampe' ? d.y1 : d.y0 + (d.y1 - d.y0) * Math.max(0, Math.min(1, ((x - d.x) * d.c + (z - d.z) * d.s) / d.b + 0.5)); }
/** Buden zum Einkehren. Wer verkauft, steht hier; der Tresen steht einen Schritt davor. */
export const BUDENORTE = [{ id: 'b-wurst', art: 'wurst', x: 17, z: 16, blick: -2.3 }, { id: 'b-eis', art: 'eis', x: -126, z: 72.5, blick: -1.7 }, { id: 'b-wurst2', art: 'wurst', x: -248, z: -10, blick: 2.8 }, { id: 'b-eis2', art: 'eis', x: 112, z: 108, blick: 0.4 }, { id: 'b-laden', art: 'laden', x: -20, z: 8, blick: 0.2 },
  // In Weimar steht an jeder Ecke ein Rost: Bahnhof, Einkaufszentrum, Hallenpark, Freibad, Weimar-West, Belvedere
  { id: 'b-wurst3', art: 'wurst', x: -272, z: -128, blick: -2.1 }, { id: 'b-wurst4', art: 'wurst', x: -224, z: -619, blick: 2.5 }, { id: 'b-wurst5', art: 'wurst', x: 6, z: -350, blick: 0.5 }, { id: 'b-wurst6', art: 'wurst', x: -636, z: -228, blick: -2.4 }, { id: 'b-wurst7', art: 'wurst', x: -444, z: -178, blick: 2.7 }, { id: 'b-wurst8', art: 'wurst', x: 87, z: 655, blick: 0.6 }, { id: 'b-wurst9', art: 'wurst', x: -61, z: 186, blick: 0.2 }, { id: 'b-wurst10', art: 'wurst', x: -46, z: -140, blick: 2.6 },
  { id: 'b-eis3', art: 'eis', x: 24, z: 688, blick: 2.6 }] as const;

export type Baum = { x: number; y: number; z: number; /** Kronenhalbmesser. */ r: number; /** Höhe der Kronenmitte über dem Boden. */ h: number; art: 0 | 1 | 2 | 3; nr: number };
/** Stange an einer Hauswand: Ausleger eines Zunftschilds oder Fahnenmast. Man schwingt quer dazu, also die Straße entlang. */
export type Stange = { nr: number; x: number; y: number; z: number; /** Von der Wand weg. */ ax: number; az: number; lang: number; fahne: boolean; ton: number; /** Steht frei auf zwei Pfosten statt an einer Wand. */ reck?: boolean };
export const DAECHER: readonly Haus[] = HAEUSER.filter((h) => h.art !== 'bruecke' && h.art !== 'schuppen');
export const first = (h: Haus) => dachHoehe(h, 0, 0);

const PARKT = new Set(['Wielandstraße', 'Coudraystraße', 'Marienstraße', 'Amalienstraße', 'Cranachstraße', 'Lisztstraße', 'Prellerstraße', 'Friedensstraße', 'Am Horn', 'Am Kirschberg', 'Warschauer Straße', 'Budapester Straße', 'Freiherr-vom-Stein-Allee', 'Haeckelstraße']);
const frei = (x: number, z: number, r: number) => nahe(x, z, r).length === 0;
/** Hier wächst nichts: die Gleise hinter dem Bahnhof, Vorplätze, die Höfe der Garagen und die Schauseite von Belvedere. */
export const BRACHE: readonly (readonly [number, number, number, number])[] = [[-240, -722, 700, 52], [22, -350, 50, 32], [-507, -318, 40, 60], [-2, 712, 66, 60], [102, 690, 66, 26], [-470, -200, 66, 44]];
function baeume(): Baum[] {
  const z = rng('baeume');
  const l: Baum[] = [];
  const raster = new Map<number, Baum[]>();
  const fach = (x: number, zz: number) => Math.floor((x + 1500) / 9) * 1000 + Math.floor((zz + 1500) / 9);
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
  // Park, Uferbäume und Gärten der alten Stadt
  for (let i = 0; i < 11000; i++) {
    const [x, zz] = [(z.zahl() - 0.5) * 880, (z.zahl() - 0.5) * 880];
    const [g, t] = [z.zahl(), z.zahl()];
    if (!altstadt(x, zz, -4)) continue;
    if (teichBei(x, zz, 2)) continue;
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
  // --- Alles, was dazukam ---
  // Zwei Reihen Linden den Bahnhofsberg hinauf, Pappeln und Kastanien an der Allee nach Belvedere
  reihe('Carl-August-Allee', 6.6, 10.5, 2.7); reihe('Belvederer Allee', 6.4, 11, 3); reihe('Schwanseestraße', 6, 17, 2.4); reihe('Erfurter Landstraße', 6.6, 16, 2.5); reihe('Berkaer Straße', 5.9, 15, 2.5);
  for (const [x, zz, r] of [[-332, -262, 3.4], [-384, -262, 3], [-392, -206, 3.2], [-338, -196, 2.6], [-500, -232, 3], [-436, -224, 2.8], [-440, -196, 2.6], [-512, -186, 2.6], [-634, -256, 2.4], [-668, -222, 2.4], [70, 676, 2.6], [134, 690, 2.4], [-2, 700, 2.2], [-24, 716, 2], [22, 716, 2]] as const) setzen(x, zz, r, 0);
  const w = rng('baeume-neu');
  const [KB, KT] = [KARTE.x1 - KARTE.x0, KARTE.z1 - KARTE.z0];
  for (let i = 0; i < 21000; i++) {
    const [x, zz] = [KARTE.x0 + w.zahl() * KB, KARTE.z0 + w.zahl() * KT];
    const [g, t] = [w.zahl(), w.zahl()];
    if (altstadt(x, zz, -2)) continue;
    // Der Waldsaum, durch den man nicht hinauskommt
    const rand = zumRand(x, zz);
    if (rand < -5) { if (t < 0.6) setzen(x, zz, 3 + g * 2.2, t < 0.2 ? 1 : 2, 0.5); continue; }
    if (rand < 4 || teichBei(x, zz, 7) || BRACHE.some((q) => Math.abs(x - q[0]) < q[2] / 2 && Math.abs(zz - q[1]) < q[3] / 2)) continue;
    if (STRASSEN.some((s) => abstand(s.p, x, zz).d < s.b / 2 + (s.art === 'weg' ? 1.6 : 4.4)) || PLAETZE.some((p) => Math.hypot(p.x - x, p.z - zz) < p.r + 2)) continue;
    const ilm = abstand(ILM, x, zz).d;
    const hain = Math.sin(x * 0.027 + 0.6) * Math.cos(zz * 0.023 + 1.4) + Math.sin((x - zz) * 0.013) * 0.6;
    const [halle, belvedere] = [x > -402 && x < -300 && zz < -180 && zz > -300, zz > 610 && x > -60];
    if (ilm < 17) { if (t < 0.3) setzen(x, zz, 2.6 + g * 1.2, 3); }
    else if (halle || belvedere) { if (t < (hain > 0.1 ? 0.26 : 0.03)) setzen(x, zz, 2.6 + g * 2.4, t < 0.04 ? 1 : 2, 0.8); }
    // Draußen vor der Stadt: Wiesen und Felder, dazwischen Wäldchen
    else if (hain > 0.62) { if (t < 0.34) setzen(x, zz, 2.6 + g * 2.2, t < 0.1 ? 1 : 2, 0.62); }
    else if (t < 0.035) setzen(x, zz, 1.8 + g * 1.9, g < 0.12 ? 1 : 0, 0.9);
  }
  return l;
}
export const BAEUME: readonly Baum[] = baeume();

/** Farbnummer der Streifenwagen. */
export const STREIFE = 40;
type Zufall = ReturnType<typeof rng>;
/** Haltestellen der Stadtbusse. Wer an einer steht, kann zu jeder anderen fahren, umsonst: Die Karte ist groß. */
export type Halt = { id: string; name: string; x: number; z: number; w: number };
export const HALTESTELLEN: readonly Halt[] = [
  { id: 'h-goethe', name: 'Goetheplatz', x: -262, z: -140, w: -1.9 }, { id: 'h-bahn', name: 'Hauptbahnhof', x: -260, z: -620, w: 0.75 }, { id: 'h-west', name: 'Weimar-West', x: -617, z: -221, w: -2.2 }, { id: 'h-bad', name: 'Schwanseebad', x: -468, z: -148.4, w: 0.32 },
  { id: 'h-wieland', name: 'Wielandplatz', x: -139, z: 198, w: 1.57 }, { id: 'h-villen', name: 'Berkaer Straße', x: -169, z: 470, w: -1.62 }, { id: 'h-belvedere', name: 'Schloss Belvedere', x: 114, z: 648, w: 2.5 },
];
function bauen(): { dinge: Ding[]; stangen: Stange[] } {
  const l: Ding[] = [];
  const stangen: Stange[] = [];
  const legen = (art: DingArt, x: number, z: number, y: number, w: number, o: Partial<{ b: number; t: number; h: number; ton: number; haus: number }> = {}) => { const [b, t, h] = MASS[art]; const d: Ding = { art, x, z, b: o.b ?? b, t: o.t ?? t, c: Math.cos(w), s: Math.sin(w), y0: y, y1: y + (o.h ?? h), nr: l.length, ton: o.ton ?? 0, haus: o.haus ?? -1 }; l.push(d); return d; };
  const boden: Ding[] = [];
  /** Am Boden: nur, wo weder Haus noch anderes steht. */
  const stellen = (art: DingArt, x: number, z: number, w: number, o: Parameters<typeof legen>[5] = {}, luft = 0.9) => {
    const [b, t] = [o.b ?? MASS[art][0], o.t ?? MASS[art][1]];
    const k = { x, z, b, t, c: Math.cos(w), s: Math.sin(w) };
    if (art !== 'laterne' && zumRand(x, z) < 2) return null;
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
    if (h.laden && z.zahl() < 0.62) { const b = h.b * (0.5 + z.zahl() * 0.3); const [x, zz] = welt(h, (z.zahl() - 0.5) * (h.b - b - 1.4), h.t / 2 + 0.75); if (nahe(x, zz, 0.6).every((q) => q === h) && !PLAETZE_ALT.some((p) => Math.hypot(p.x - x, p.z - zz) < p.r - 3)) legen('markise', x, zz, 2.75, w, { b, ton: z.ganzzahl(6), haus: h.nr }); }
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
  const beleuchten = (strassen: readonly Strasse[]) => { for (const s of strassen) { let seite = 1; for (let i = 0; i < s.p.length - 1; i++) { const [a, b] = [s.p[i]!, s.p[i + 1]!]; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); const [dx, dz] = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]; const takt = s.art === 'weg' ? 34 : 21; for (let p = takt * 0.4; p < g; p += takt) { seite = -seite; for (const v of [seite, -seite]) { const q = (s.art === 'asphalt' ? s.b / 2 + 0.35 : s.art === 'weg' ? s.b / 2 + 0.6 : s.b / 2 - 0.45) * v; if (stellen('laterne', a[0] + dx * p - dz * q, a[1] + dz * p + dx * q, Math.atan2(dz, dx), {}, 1.2)) break; } } } } };
  beleuchten(STRASSEN_ALT);
  const lampenkreis = (plaetze: readonly Platz[]) => { for (const p of plaetze) kreisF(p.x, p.z, Math.round(p.r / 4.5), p.r - 4.6, (x, zz, w) => { stellen('laterne', x, zz, w, { h: 4.7 }, 1.2); }, 0.9); };
  lampenkreis(PLAETZE_ALT);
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
  const moebel = (plaetze: readonly Platz[], z: Zufall) => { for (const p of plaetze) { kreisF(p.x, p.z, Math.round(p.r / 3), p.r - 2.6, (x, zz, w, i) => { if (i % 2) stellen('bank', x, zz, w); else stellen('kuebel', x, zz, w, { ton: z.ganzzahl(4) }); }, 0.3); const a = z.zahl() * 6; stellen('saeule', p.x + Math.cos(a) * (p.r - 5), p.z + Math.sin(a) * (p.r - 5), 0, { ton: z.ganzzahl(4) }); } };
  moebel(PLAETZE_ALT, z);
  // Schillerstraße: Bänke zwischen den Bäumen, Cafés, Karren
  const strassenrand = (strassen: readonly Strasse[], z: Zufall) => { for (const s of strassen) for (let i = 0; i < s.p.length - 1; i++) {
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
  } };
  strassenrand(STRASSEN_ALT, z);
  // Geparkt wird nur, wo niemand fährt.
  const parken = (strassen: readonly Strasse[], z: Zufall) => { for (const s of strassen) if (PARKT.has(s.name)) for (let i = 0; i < s.p.length - 1; i++) { const [a, b] = [s.p[i]!, s.p[i + 1]!]; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); const [dx, dz] = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]; for (let p = 7; p < g - 7; p += 5.6 + z.zahl() * 9) { const v = z.zahl() < 0.5 ? -1 : 1; const q = (s.b / 2 - 1.05) * v; if (z.zahl() < 0.6) stellen('auto', a[0] + dx * p - dz * q, a[1] + dz * p + dx * q, Math.atan2(dz, dx) + (v < 0 ? Math.PI : 0), { ton: z.ganzzahl(7) }); } } };
  parken(STRASSEN_ALT, z);
  // Park: alte Mauerreste zum Balancieren
  for (let i = 0; i < 26; i++) { const [x, zz] = [120 + z.zahl() * 230, 90 + z.zahl() * 290]; if (grund(x, zz) > -4 && !STRASSEN_ALT.some((s) => abstand(s.p, x, zz).d < s.b / 2 + 2)) stellen('mauer', x, zz, z.zahl() * 3.1, { b: 3 + z.zahl() * 5, h: 0.8 + z.zahl() * 1.3 }); }
  for (const b of BAEUME) if (b.r > 1.5 && zumRand(b.x, b.z) > -3) legen('stamm', b.x, b.z, b.y - 0.3, b.nr, { b: 0.3 + b.r * 0.09, t: 0.3 + b.r * 0.09, h: b.h - b.r * 0.4 + 0.3 });
  // Fürs Trial-Rad. Ganz am Ende, damit alles andere seinen Platz und seine Nummer behält.
  for (const q of radTeile()) legen(q.art, q.x, q.z, q.y0, q.w, { b: q.b, t: q.t, h: q.y1 - q.y0, ton: q.ton, haus: -2 });
  // Und zuletzt die Parcours, aus demselben Grund.
  for (const q of parcoursTeile()) legen(q.art, q.x, q.z, q.y0, q.w, { b: q.b, t: q.t, h: q.y1 - q.y0, ton: q.ton });
  // --- Die neuen Viertel ---
  const n = rng('dinge-neu');
  beleuchten(STRASSEN_NEU); lampenkreis(PLAETZE_NEU); moebel(PLAETZE_NEU, n); strassenrand(STRASSEN_NEU, n); parken(STRASSEN_NEU, n);
  // Weimar-West: Autos auf den Höfen, Bänke und Teppichstangen dazwischen, Kisten und Reifen an den Garagen
  for (const h of HAEUSER) if (h.name === 'Plattenbau') for (let i = 0; i < Math.floor(h.b / 7.5); i++) { const [x, zz] = welt(h, -h.b / 2 + 4 + i * 7.5, -h.t / 2 - 4.4); const w = Math.atan2(h.s, h.c); if (n.zahl() < 0.55) stellen('auto', x, zz, w + Math.PI / 2 + (n.zahl() < 0.5 ? 0 : Math.PI), { ton: n.ganzzahl(7) }, 0.3); else if (n.zahl() < 0.4) stellen('bank', x, zz, w); }
  for (const [x, zz, w] of [[-512, -300, 0.3], [-503.5, -328, 1.7], [-511, -336, 0]] as const) stellen('auto', x, zz, w, { ton: n.ganzzahl(7) });
  for (const [x, zz] of [[-514, -312], [-502, -308], [-513.4, -322], [-501.5, -318]] as const) stellen('kiste', x, zz, n.zahl(), { ton: 1 + n.ganzzahl(2) });
  // Bahnhof: zwei Züge am Bahnsteig, Wartehäuschen der Buslinien
  for (const [zz, ab, zahl, ton] of [[-713.5, -300, 5, 0], [-727, -262, 4, 1]] as const) for (let i = 0; i < zahl; i++) stellen('wagon', ab + i * 19.8, zz, 0, { ton: ton * 10 + (i === 0 ? 1 : i === zahl - 1 ? 2 : 0) }, 0.1);
  for (const q of HALTESTELLEN) stellen('wartehaus', q.x, q.z, q.w, {}, 0.2);
  // Streifenwagen vor der Wache
  { const wache = HAEUSER.find((h) => h.name === 'Polizei')!; for (const s of [-13, -7.5, 8]) { const [x, zz] = welt(wache, s, wache.t / 2 + 4); stellen('auto', x, zz, Math.atan2(wache.s, wache.c) + (s > 0 ? 0 : Math.PI), { ton: STREIFE }, 0.2); } }
  // Freibad: Startblöcke, Liegen und der Sprungturm
  stellen('turm', -441.5, -212, 0, { b: 3.4, t: 3.2, h: 5, ton: 2 }); for (let i = 0; i < 7; i++) stellen('bank', -492 + i * 7.4, -228.5, 0); for (let i = 0; i < 4; i++) stellen('schirm', -488 + i * 11, -232, 0, { ton: i });
  // Felder vor der Stadt: Strohballen zum Draufspringen
  for (let i = 0; i < 260; i++) { const [x, zz, w] = [KARTE.x0 + n.zahl() * (KARTE.x1 - KARTE.x0), KARTE.z0 + n.zahl() * (KARTE.z1 - KARTE.z0), n.zahl() * 3]; if (altstadt(x, zz, 8) || zumRand(x, zz) < 8 || x > 190 || (zz > 600 && x > -120) || teichBei(x, zz, 8) || nahe(x, zz, 16).length || STRASSEN.some((s) => abstand(s.p, x, zz).d < s.b / 2 + 12)) continue; stellen('ballen', x, zz, w, {}, 2); }
  // Belvedere: Kübel mit Orangenbäumen im Halbrund, Bänke an den Wegen
  for (let i = 0; i < 9; i++) { const a = ((-64 + i * 16 - 90) * Math.PI) / 180; stellen('kuebel', -2 + Math.cos(a) * 34, 716 + Math.sin(a) * 34, a, { ton: 1 }); }
  for (const q of VORPLATZ.slice(0, 1)) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stellen('kuebel', q[0] + s * 17, q[1] - 10 + i * 8, 0, { ton: i });
  // Der Bolzplatz in Weimar-West und die Bühne, die sich eine Band hinterm Atrium zusammengeklaut hat
  for (const s of [-1, 1]) stellen('tor', BOLZPLATZ.x + s * (BOLZPLATZ.b / 2 + 0.5), BOLZPLATZ.z, s * Math.PI / 2, {}, 0.2);
  stellen('buehne', BUEHNE.x, BUEHNE.z, Math.PI, {}, 0.3);
  // Der Sprungturm im Schwanseebad: 3, 5, 7,5 und 10 Meter, von Plattform zu Plattform zu erspringen. Jede steht auf ihrem Pfeiler und ragt übers Wasser.
  for (const [zz, hoch, vor] of [[-218.6, 3, 1.6], [-207.4, 7.5, 1.2], [-203.4, 10, 2.4]] as const) { legen('turm', -441.2, zz, 0, 0, { b: 1.4, t: 2.2, h: hoch - 0.4, ton: 0 }); legen('turm', (-439.6 - 445 - vor) / 2, zz, hoch - 0.4, 0, { b: 5.4 + vor, t: 2.8, h: 0.4, ton: 1 }); }
  // Bootsstege an der Ilm
  for (const q of STEGE) legen('steg', q.x, q.z, STEG_HOCH - 0.16, q.w, { b: q.lang, t: 1.8, h: 0.16 });
  for (const q of parcoursRecks()) stangen.push({ nr: stangen.length, ...q, fahne: false, reck: true });
  return { dinge: l, stangen };
}
const alles = bauen();
export const DINGE: readonly Ding[] = alles.dinge;
/** Wo man auf den Bus wartet und aussteigt: vor dem Häuschen. */
export const haltOrt = (q: Halt): { x: number; y: number; z: number; blick: number } => { const [x, z] = welt({ x: q.x, z: q.z, b: 0, t: 0, c: Math.cos(q.w), s: Math.sin(q.w) }, 0, 2.3); return { x, y: grund(x, z), z, blick: q.w + Math.PI / 2 }; };
export const STANGEN: readonly Stange[] = alles.stangen;
/** Sitzplätze an Cafétischen und auf Bänken. */
export type Sitz = { x: number; y: number; z: number; blick: number; /** Höhe der Sitzfläche über dem Boden. */ hoch: number };
export const TISCHE: readonly Sitz[] = DINGE.flatMap((d): Sitz[] => {
  const w = Math.atan2(d.s, d.c);
  if (d.art === 'tisch') return [-1, 1].map((v) => { const [x, z] = welt(d, 0, v * 0.66); return { x, y: d.y0, z, blick: w - (v * Math.PI) / 2, hoch: 0.47 }; });
  if (d.art === 'bank' && d.nr % 2) { const [x, z] = welt(d, d.nr % 3 === 0 ? 0.4 : -0.35, -0.02); return [{ x, y: d.y0, z, blick: w + Math.PI / 2, hoch: 0.49 }]; }
  return [];
});
const festeNah = einsortieren<Ding>([...DINGE, ...MOEBEL]);
/** Autos, Busse und Kutschen in der Nähe, für ein Bild als Dinge: So kann man auf ihnen landen, stehen und an ihnen hochklettern wie an allem anderen. */
let fahrende: readonly Ding[] = [];
export const fahrendeSetzen = (l: readonly Ding[]) => { fahrende = l; };
export const dingeNah = (x: number, z: number, r: number): Ding[] => {
  const l = festeNah(x, z, r) as Ding[];
  if (!fahrende.length) return l;
  const m = fahrende.filter((d) => { const [dx, dz] = [x - d.x, z - d.z]; return Math.abs(dx * d.c + dz * d.s) < d.b / 2 + r && Math.abs(dz * d.c - dx * d.s) < d.t / 2 + r; });
  return m.length ? [...l, ...m] : l;
};
export const baeumeNah = einsortieren(BAEUME.map((b) => ({ ...b, b: b.r * 2, t: b.r * 2, c: 1, s: 0 })));
export const stangenNah = einsortieren(STANGEN.map((q) => ({ x: q.x + (q.ax * q.lang) / 2, z: q.z + (q.az * q.lang) / 2, b: 4, t: 4, c: 1, s: 0, q })));

/** Wimpelketten: straffe Seile von einem hohen Dach auf ein tieferes. Daran rutscht man hinunter. */
export type Seil = { nr: number; ax: number; ay: number; az: number; bx: number; by: number; bz: number; lang: number };
/**
 * Die Leinen der alten Stadt, einmal gespannt und dann festgehalten: Anfang und Ende in Metern. Lava-Ketten, Küren und Sprungproben
 * sind um sie herum geeicht. Würden sie neu gewürfelt, sobald irgendwo ein Haus dazukommt, wäre davon jedes Mal etwas kaputt.
 */
const LEINEN: readonly (readonly [number, number, number, number, number, number])[] = [[-90.7825539, 65.1, -164.4502413, -41.0632996, 21.7652175, -267.3983196], [136.2641243, 47.1, -112.8811838, 105.3935456, 22.1124556, -222.2048247], [-44.4356003, 36.1, -8.7545363, -101.4649526, 19.8785783, 23.3818849], [-318.6966379, 26.6, -118.3974562, -252.2109562, 21.5198224, -205.5050744], [-136.9939102, 35.1, -333.9222006, -262.1121754, 21.967376, -314.2138977], [-340.5898253, 31.5, 0.2859313, -242.6218175, 18.3160633, 68.579077], [126.5038849, 28.1, 70.4377925, 52.7173912, 19.3035619, 61.1857603], [-215.5405945, 24.1, -275.8026512, -96.0317693, 20.1644777, -224.4647304], [-205.6602122, 23.5, -326.6331973, -125.130899, 20.1763183, -239.7013845], [-91.4546734, 65.1, -164.2080195, -197.5478656, 21.7596841, -212.7471555], [135.9081957, 47.1, -112.4901582, 64.6091374, 18.5759503, -125.5607949], [-43.8247199, 36.1, -8.5317299, -9.967285, 16.6689859, 81.9202016], [-319.4717753, 26.6, -118.1656142, -380.7468694, 21.8601479, -139.6759087], [-136.0209677, 35.1, -333.856724, -58.196193, 20.5298353, -310.579744], [-340.5112083, 31.5, -0.1052745, -236.2703498, 18.9432695, -22.556364], [126.6521695, 28.1, 70.1408149, 73.8410258, 21.8783855, 15.6057016], [-215.5129493, 24.1, -276.113056, -124.5791832, 20.6815438, -297.2209294], [-206.2977294, 23.5, -326.5983071, -248.8102511, 19.7088341, -269.2409178], [-16.0762915, 21.2418376, 129.2741561, 64.9927272, 14.5320527, 132.7569669], [-57.3434959, 21.4067674, 371.5644573, -143.3136125, 17.7725916, 382.8219013], [-33.8577455, 20.7004724, -110.713747, 0.2252755, 15.6792732, -141.4063989], [374.9079159, 20.9392705, 350.4418056, 349.6851253, 16.5453135, 304.8460595], [-101.4529157, 18.5137902, 90.2160643, -114.5271338, 15.094072, 158.1358883], [-118.8207192, 19.9270362, 63.8611935, -103.3902598, 15.4305493, 136.8833327], [13.9656611, 22.1594043, -35.5553029, 59.7571462, 15.3559617, -103.4225174], [-139.8798237, 21.1952485, -158.6400388, -200.2478397, 17.1067802, -133.4538268], [-168.7021867, 22.3236446, -154.5929551, -101.8748385, 15.5698552, -100.7260137], [-175.5105765, 20.3557725, -255.0890619, -175.5527002, 17.0293586, -314.6659024], [-8.8062754, 21.5813595, -46.5570277, 27.7743631, 17.6671057, -124.7739646], [-8.3169229, 22.5180934, -262.4095116, -23.4523103, 16.3169094, -303.8079177], [-62.6254416, 22.8488227, -271.0174163, 8.0742519, 19.0686179, -312.2978358], [-28.0588977, 20.8958293, -173.8377277, 40.5890907, 15.0841356, -141.9458437], [70.5260799, 22.8930324, -80.0937246, 52.3693685, 15.4947001, -134.4265613], [-82.569601, 20.6045622, 1.5007014, -102.2695235, 17.1566874, -60.0164293], [38.812154, 20.9141798, -250.1068339, 22.7675235, 16.6696869, -315.2266792], [-60.9956439, 21.2243113, 172.4139965, -102.8791934, 17.6863373, 177.4841827], [-53.0512857, 20.773228, 53.6494725, -87.0486441, 15.589252, 106.3687317], [-4.2780593, 22.4240714, 61.45246, -14.4695981, 17.4866411, 107.8005404]];
function spannen(): Seil[] {
  return LEINEN.flatMap(([ax, ay, az, bx, by, bz]) => {
    const g = Math.hypot(bx - ax, bz - az);
    const lang = Math.hypot(bx - ax, by - ay, bz - az);
    const [dx, dz] = [(bx - ax) / g, (bz - az) / g];
    const e = [(bx - ax) / lang, (by - ay) / lang, (bz - az) / lang] as const;
    // Wo ein Neubau dazwischensteht oder ein Endhaus weg ist, hängt keine Leine mehr.
    const fest = [[ax - dx * 0.5, az - dz * 0.5, ay - 3.1], [bx + dx * 0.6, bz + dz * 0.6, by - 2.8]].every(([x, z, y]) => nahe(x!, z!, 0).some((h) => Math.abs(randHoehe(h, x!, z!) - y!) < 1));
    if (!fest || [0.1, 2.25].some((t) => strahl(ax + dx * 2, ay - t + e[1] * 2, az + dz * 2, e[0], e[1], e[2], lang - 5) !== null)) return [];
    return [{ ax, ay, az, bx, by, bz, lang }];
  }).map((s, nr) => ({ ...s, nr }));
}
function baumDazwischen(x: number, y: number, z: number, e: readonly [number, number, number], lang: number) { for (let t = 4; t < lang - 4; t += 4) { const p = [x + e[0] * t, y + e[1] * t - 1.5, z + e[2] * t] as const; if (baeumeNah(p[0], p[2], 0).some((b) => p[1] < b.y + b.h + b.r)) return true; } return false; }
/** Lange Leinen in den neuen Vierteln. Vom Langen Jakob geht es weiter hinunter als irgendwo sonst. */
function spannenNeu(alt: readonly Seil[]): Seil[] {
  const erg: Seil[] = [];
  const paare: readonly (readonly [string, number, number, number])[] = [['Langer Jakob', -66, -164, 100], ['Langer Jakob', 150, -176, 90], ['Langer Jakob', 22, -391, 40], ['Hochhaus West', -656, -309, 20], ['Hochhaus West', -652, -352, 20], ['Belvedere-Kuppel', 57, 708, 20], ['Belvedere-Kuppel', -2, 668, 40]];
  for (const [name, zx, zz, mind] of paare) {
    const a = HAEUSER.filter((h) => h.name === name).sort((p, q) => q.hoch - p.hoch || Math.hypot(p.x - zx, p.z - zz) - Math.hypot(q.x - zx, q.z - zz))[0]!;
    const ziele = DAECHER.filter((h) => a.hoch - first(h) > 4 && Math.hypot(h.x - a.x, h.z - a.z) > mind).sort((p, q) => Math.hypot(p.x - zx, p.z - zz) - Math.hypot(q.x - zx, q.z - zz)).slice(0, 26);
    for (const b of ziele) {
      const g = Math.hypot(b.x - a.x, b.z - a.z); const [dx, dz] = [(b.x - a.x) / g, (b.z - a.z) / g];
      const [ax, az, bx, bz, ay, by] = [a.x + dx * 0.5, a.z + dz * 0.5, b.x - dx * 0.6, b.z - dz * 0.6, a.hoch + 3.1, first(b) + 2.8];
      const lang = Math.hypot(bx - ax, by - ay, bz - az); const e = [(bx - ax) / lang, (by - ay) / lang, (bz - az) / lang] as const;
      const [sx, sz] = [-e[2] * 0.9, e[0] * 0.9];
      if ([0.1, 2.25].some((t) => [-1, 0, 1].some((s) => strahl(ax + dx * 2 + sx * s, ay - t + e[1] * 2, az + dz * 2 + sz * s, e[0], e[1], e[2], lang - 5) !== null)) || baumDazwischen(ax, ay, az, e, lang)) continue;
      if ([...alt, ...erg].some((s) => Math.hypot(s.bx - bx, s.bz - bz) < 6)) continue;
      erg.push({ nr: alt.length + erg.length, ax, ay, az, bx, by, bz, lang });
      break;
    }
  }
  return erg;
}
const SEILE_ALT = spannen();
export const SEILE: readonly Seil[] = [...SEILE_ALT, ...spannenNeu(SEILE_ALT)];
export const seilPunkt = (s: Seil, t: number) => ({ x: s.ax + (s.bx - s.ax) * t, y: s.ay + (s.by - s.ay) * t, z: s.az + (s.bz - s.az) * t });
export const turm = (name: string) => { const h = HAEUSER.filter((q) => q.name === name).reduce((a, b) => (b.hoch > a.hoch ? b : a), haus(name)); return { x: h.x, y: bodenHoehe(h.x, h.z), z: h.z }; };
