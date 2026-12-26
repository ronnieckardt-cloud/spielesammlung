import type { Ereignis, Gegner, GegnerArt, Kampf } from './gauner';
import { bodenHoehe, strahl } from './stadt';

/**
 * Der Waffenmodus — rein, getestet. Beide Seiten schießen, und zwar mit **Farbe**: dicke Kleckse aus knallbunten Blastern, wie beim Paintball.
 * Niemand blutet, niemand hält etwas, das wie eine echte Waffe aussieht. Der Modus ist ab Werk an und in den Optionen abzuschalten;
 * ohne ihn ist jede Rauferei genau wie vorher.
 *
 * **Fair:** Wer schießt, zielt vorher sichtbar, und ab dem letzten Drittel folgt er nicht mehr. Die Kugeln sind langsam genug zum Ausweichen,
 * und Häuser halten sie auf. Nahkampf bleibt stärker, Schießen sicherer.
 */
export type BlasterId = 'klecks' | 'doppel' | 'flink' | 'faecher' | 'weit' | 'kanone';
export type Blaster = { name: string; preis: number; kraft: number; takt: number; magazin: number; laedt: number; weit: number; tempo: number; kugeln: number; streut: number; /** Größe des Kleckses, und in welchem Umkreis er trifft. */ dick: number; rund: number; text: string; gut: string };
export const BLASTER: Readonly<Record<BlasterId, Blaster>> = {
  klecks: { name: 'Kleckser', preis: 0, kraft: 0.85, takt: 0.27, magazin: 10, laedt: 1.1, weit: 20, tempo: 34, kugeln: 1, streut: 0.02, dick: 0.11, rund: 0, text: 'Der gehört dir von Anfang an. Schießt, solange du hältst', gut: 'Kann alles ein bisschen' },
  doppel: { name: 'Doppelkleckser', preis: 250, kraft: 0.85, takt: 0.36, magazin: 9, laedt: 1.1, weit: 20, tempo: 34, kugeln: 2, streut: 0.05, dick: 0.11, rund: 0, text: 'Zwei Rohre, zwei Kleckse auf einmal', gut: 'Gut gegen Glatzen' },
  flink: { name: 'Flinke Tinte', preis: 400, kraft: 0.52, takt: 0.09, magazin: 34, laedt: 1.4, weit: 17, tempo: 32, kugeln: 1, streut: 0.06, dick: 0.075, rund: 0, text: 'Spuckt Tinte wie ein Gartenschlauch', gut: 'Gut gegen Kapuzen, die herumflitzen' },
  faecher: { name: 'Farbfächer', preis: 600, kraft: 1, takt: 0.62, magazin: 6, laedt: 1.4, weit: 13, tempo: 30, kugeln: 6, streut: 0.4, dick: 0.1, rund: 0, text: 'Sechs Kleckse im Fächer. Nur aus der Nähe', gut: 'Gut, wenn sie dich einkreisen' },
  weit: { name: 'Fernkleckser', preis: 800, kraft: 3.1, takt: 1, magazin: 4, laedt: 1.6, weit: 34, tempo: 62, kugeln: 1, streut: 0, dick: 0.14, rund: 0, text: 'Trifft vom einen Dach zum anderen', gut: 'Gut gegen Punks, bevor sie werfen' },
  kanone: { name: 'Kleckskanone', preis: 1200, kraft: 3.4, takt: 1.05, magazin: 4, laedt: 1.9, weit: 24, tempo: 22, kugeln: 1, streut: 0, dick: 0.26, rund: 3.2, text: 'PLATSCH! Ein Klecks, groß wie ein Fußball', gut: 'Gut gegen viele auf einmal' },
};
/** Aus dem Laden, je drei Stufen. Jede kostet doppelt so viel wie die davor. */
export type AusbauId = 'magazin' | 'laden' | 'wucht' | 'panzer';
export const AUSBAU: Readonly<Record<AusbauId, { name: string; preis: number; text: string }>> = {
  magazin: { name: 'Größerer Farbtank', preis: 150, text: 'Je Stufe ein Drittel mehr Farbe im Tank' },
  laden: { name: 'Schnelle Pumpe', preis: 150, text: 'Je Stufe füllt sich der Tank ein Fünftel schneller' },
  wucht: { name: 'Dickere Farbe', preis: 200, text: 'Je Stufe trifft jeder Klecks ein Achtel härter' },
  panzer: { name: 'Gepolsterte Weste', preis: 250, text: 'Je Stufe ein Herz mehr, in jedem Kampf' },
};
export const STUFEN_MAX = 3;
export type Ausbau = Record<AusbauId, number>;
export const AUSBAU_NEU: Ausbau = { magazin: 0, laden: 0, wucht: 0, panzer: 0 };
export const ausbauPreis = (id: AusbauId, stufe: number) => AUSBAU[id].preis * 2 ** stufe;
/** Farbe im Tank. Regenbogen wechselt mit jedem Schuss. */
export type TinteId = 'orange' | 'blau' | 'gruen' | 'pink' | 'gelb' | 'lila' | 'gold' | 'bunt';
export const TINTEN: Readonly<Record<TinteId, { name: string; preis: number; farbe: string }>> = {
  orange: { name: 'Orange', preis: 0, farbe: '#ff8a1f' }, blau: { name: 'Meerblau', preis: 60, farbe: '#2f8fff' }, gruen: { name: 'Giftgrün', preis: 60, farbe: '#5fdd2f' }, pink: { name: 'Knallpink', preis: 60, farbe: '#ff3fa0' },
  gelb: { name: 'Neongelb', preis: 80, farbe: '#f4f02a' }, lila: { name: 'Zauberlila', preis: 80, farbe: '#9a4fff' }, gold: { name: 'Flüssiges Gold', preis: 300, farbe: '#ffc62f' }, bunt: { name: 'Regenbogen', preis: 500, farbe: '' },
};
const BUNT = ['#ff4a3c', '#ff9a1f', '#f7e02a', '#4fd44a', '#2f9dff', '#a04fff'];
export const tinteVon = (id: TinteId, nr: number) => TINTEN[id].farbe || BUNT[((nr % 6) + 6) % 6]!;
/** Schwebt neben Flo und kleckst von allein mit. */
export const DROHNE = { preis: 1500, takt: 0.85, kraft: 1, weit: 16 } as const;
export const drohnenOrt = (h: { x: number; y: number; z: number; blick: number }, uhr: number, ruhig = false) => { const a = h.blick + 2.2; return { x: h.x + Math.cos(a) * 0.95, y: h.y + 2.05 + (ruhig ? 0 : Math.sin(uhr * 2.3) * 0.09), z: h.z + Math.sin(a) * 0.95 }; };

/** Was Flo dabeihat. */
export type Ausruestung = { id: BlasterId; ausbau: Ausbau; drohne: boolean };
export type Kugel = { x: number; y: number; z: number; vx: number; vy: number; vz: number; /** Wem sie gehört. */ von: 'flo' | 'drohne' | 'gegner'; kraft: number; dick: number; rund: number; /** Sekunden, bis sie zu Boden fällt. */ rest: number; /** Zählt durch, daraus wird die Farbe. */ nr: number; /** Farbe der anderen. */ farbe?: string };
export type Feuer = { tank: number; voll: number; laedt: number; dauer: number; uhr: number; /** Schüsse bisher. */ schuesse: number; /** So lange schaut Flo noch dorthin, wohin er geschossen hat. */ zielt: number; wohin: number; seit: number; drohne: number };
export const FEUER_NEU: Feuer = { tank: -1, voll: 0, laedt: 0, dauer: 1, uhr: 0, schuesse: 0, zielt: 0, wohin: 0, seit: 0, drohne: 0.5 };

/** Wer von ihnen schießt. Punks behalten ihre Flaschen, Hunde und Anführer ihre eigenen Künste. */
export type Schuetze = { kugeln: number; takt: number; tempo: number; abstand: number; dick: number; farbe: string; /** Wie weit jede Kugel vorhält, von 0 (dahin, wo Flo ist) bis 1 (dahin, wo er sein wird). */ vor: readonly number[] };
export const SCHUETZEN: Readonly<Partial<Record<GegnerArt, Schuetze>>> = {
  gangster: { kugeln: 1, takt: 0, tempo: 14, abstand: 9, dick: 0.13, farbe: '#ffd52a', vor: [0.7] },
  // Drei schnelle hintereinander, jede ein Stück weiter vorn.
  autonom: { kugeln: 3, takt: 0.13, tempo: 15, abstand: 10, dick: 0.09, farbe: '#7b2fff', vor: [0, 0.5, 1] },
  // Langsam und riesig.
  glatze: { kugeln: 1, takt: 0, tempo: 10, abstand: 7.5, dick: 0.3, farbe: '#7fae2f', vor: [0.5] },
};
/** Näher als so schießt keiner mehr, dann fliegen die Fäuste. */
export const NAH = 3.6;
const [MUND, BRUST] = [1.3, 1.05];

/** Steht ein Haus dazwischen? */
export function freieBahn(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean {
  const [dx, dy, dz] = [b.x - a.x, b.y + BRUST - a.y - MUND, b.z - a.z]; const d = Math.hypot(dx, dy, dz);
  return d < 0.5 || strahl(a.x, a.y + MUND, a.z, dx / d, dy / d, dz / d, d - 0.3) === null;
}
type Flo = { x: number; y: number; z: number; vx: number; vy: number; vz: number; blick: number; modus: string };
const steht = (g: Gegner) => g.zustand !== 'sitzt' && g.zustand !== 'weg';
const winkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Auf wen Flo jetzt schösse: der Nächste mit freier Bahn, wer vor ihm steht zuerst. Hunde nie. */
export function schussziel(k: Kampf, h: Flo, weit: number): Gegner | null {
  const l = k.leute.filter((g) => steht(g) && g.art !== 'hund').map((g) => ({ g, d: Math.hypot(g.x - h.x, g.y - h.y, g.z - h.z) })).filter((q) => q.d < weit)
    .map((q) => ({ ...q, s: q.d * (1 + 0.3 * Math.abs(winkel(Math.atan2(q.g.z - h.z, q.g.x - h.x) - h.blick))) })).sort((a, b) => a.s - b.s);
  return l.find((q) => freieBahn(h, q.g))?.g ?? null;
}
function kugelAuf(von: { x: number; y: number; z: number }, zu: { x: number; y: number; z: number }, tempo: number, seite: number, hoch: number): Pick<Kugel, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz'> {
  const [dx, dy, dz] = [zu.x - von.x, zu.y - von.y, zu.z - von.z]; const d = Math.hypot(dx, dy, dz) || 1; const w = Math.atan2(dz, dx) + seite; const f = Math.hypot(dx, dz) / d;
  return { ...von, vx: Math.cos(w) * f * tempo, vy: (dy / d + hoch) * tempo, vz: Math.sin(w) * f * tempo };
}
/** Der Gegner drückt ab. `nr` ist die wievielte Kugel der Salve. */
export function gegnerSchuss(k: Kampf, g: Gegner, h: Flo, s: Schuetze, nr: number, schwer: number) {
  const d = Math.hypot(h.x - g.x, h.z - g.z) || 1; const halt = (s.vor[nr] ?? 0) * ([0.5, 0.85, 1][schwer] ?? 0.85) * (d / s.tempo);
  // Seitlich steht fest, wohin er beim Zielen geschaut hat; vorgehalten wird nur nach dem Tempo von eben.
  const w = g.zielt; const [zx, zz] = [g.x + Math.cos(w) * d + g.vor[0] * halt, g.z + Math.sin(w) * d + g.vor[1] * halt];
  k.kugeln.push({ ...kugelAuf({ x: g.x + Math.cos(w) * 0.8, y: g.y + MUND, z: g.z + Math.sin(w) * 0.8 }, { x: zx, y: h.y + BRUST, z: zz }, s.tempo, 0, 0), von: 'gegner', kraft: 1, dick: s.dick, rund: 0, rest: 2.2, nr: 0, farbe: s.farbe });
}

export type Hilfe = {
  melde: (was: Ereignis['was'], o: { x: number; y: number; z: number; art?: GegnerArt }, mehr?: { farbe?: string; nr?: number; kraft?: number }) => void;
  treffen: (g: Gegner, kraft: number, stoss: number) => void; verletzt: (o: { x: number; z: number }) => void; laden: (n: number) => void;
};
/** Ein Schritt für Flos Blaster, die Drohne und alles, was gerade fliegt. `ihre` ist die Zeit der anderen, in der Zeitlupe weniger. */
export function feuerTakt(k: Kampf, h: Flo, a: Ausruestung, drueckt: boolean, dt: number, ihre: number, { melde, treffen, verletzt, laden }: Hilfe) {
  const B = BLASTER[a.id]; const f = k.feuer;
  const voll = Math.round(B.magazin * (1 + a.ausbau.magazin / 3));
  if (f.voll !== voll || f.tank < 0) { f.voll = voll; f.tank = voll; f.laedt = 0; }
  f.uhr = Math.max(0, f.uhr - dt); f.zielt = Math.max(0, f.zielt - dt); f.seit += dt;
  if (f.laedt > 0) { f.laedt = Math.max(0, f.laedt - dt); if (f.laedt === 0) { f.tank = voll; melde('geladen', h); } }
  // Leer füllt er sich von allein, und auch halb leer, sobald man kurz Ruhe gibt.
  else if (f.tank <= 0 || (f.tank < voll && f.seit > 1.6)) { f.dauer = B.laedt * (1 - a.ausbau.laden * 0.2) * Math.max(0.35, 1 - Math.max(0, f.tank) / voll); f.laedt = f.dauer; if (f.tank <= 0) melde('leer', h); }
  const kann = k.herzen > 0 && (h.modus === 'boden' || h.modus === 'luft');
  if (drueckt && kann && f.uhr === 0 && f.tank > 0 && !k.faust) {
    const z = schussziel(k, h, B.weit);
    // Ohne Ziel fliegt der Klecks einfach geradeaus.
    const w = z ? Math.atan2(z.z - h.z, z.x - h.x) : h.blick;
    const von = { x: h.x + Math.cos(w) * 0.55, y: h.y + MUND, z: h.z + Math.sin(w) * 0.55 };
    const d = z ? Math.hypot(z.x - h.x, z.z - h.z) : 12;
    const nach = z ? { x: z.x + z.vx * (d / B.tempo), y: z.y + BRUST, z: z.z + z.vz * (d / B.tempo) } : { x: h.x + Math.cos(w) * 12, y: von.y, z: h.z + Math.sin(w) * 12 };
    f.laedt = 0; f.tank -= 1; f.uhr = B.takt; f.schuesse += 1; f.zielt = Math.max(0.45, B.takt + 0.2); f.wohin = w; f.seit = 0;
    const war = !!z && k.konter > 0; if (war) k.konter = 0;
    for (let i = 0; i < B.kugeln; i++) {
      const quer = B.kugeln > 1 ? (i / (B.kugeln - 1) - 0.5) * B.streut * 2 : Math.sin(f.schuesse * 2.4) * B.streut;
      k.kugeln.push({ ...kugelAuf(von, nach, B.tempo, quer, 0), von: 'flo', kraft: B.kraft * (1 + a.ausbau.wucht / 8) * (war ? 2 : 1), dick: B.dick, rund: B.rund, rest: (B.weit * 1.15) / B.tempo, nr: f.schuesse + i });
    }
    melde('schuss', { ...von, y: von.y - 1.1 }, { nr: f.schuesse });
  }
  if (f.zielt > 0 && h.modus === 'boden') h.blick = f.wohin;
  if (a.drohne && kann) {
    f.drohne -= dt;
    if (f.drohne <= 0) { f.drohne = 0.25; const z = schussziel(k, h, DROHNE.weit); if (z) { f.drohne = DROHNE.takt; const o = drohnenOrt(h, 0, true); const d = Math.hypot(z.x - o.x, z.z - o.z); k.kugeln.push({ ...kugelAuf(o, { x: z.x + z.vx * (d / 28), y: z.y + BRUST, z: z.z + z.vz * (d / 28) }, 28, 0, 0), von: 'drohne', kraft: DROHNE.kraft, dick: 0.08, rund: 0, rest: 0.9, nr: Math.round(k.feuer.schuesse + k.kugeln.length) }); melde('schuss', { ...o, y: o.y - 1.1 }, { nr: -1 }); } }
  }

  k.kugeln = k.kugeln.filter((q) => {
    const eigene = q.von !== 'gegner'; const t = eigene ? dt : ihre;
    q.rest -= t; if (q.rest <= 0) q.vy -= 24 * t;
    const v = Math.hypot(q.vx, q.vy, q.vz); const weg = v * t;
    const platsch = (x: number, y: number, z: number) => {
      if (q.rund) for (const g of k.leute) if (steht(g) && Math.hypot(g.x - x, g.z - z) < q.rund && Math.abs(g.y - y) < 3) { laden(0.02); treffen(g, q.kraft * (Math.hypot(g.x - x, g.z - z) < 1 ? 1 : 0.7), 5); }
      melde('klecks', { x, y: y - 1.1, z }, { nr: q.nr, kraft: q.dick, ...(q.farbe ? { farbe: q.farbe } : {}) }); return false;
    };
    // Das ganze Stück dieses Schritts zählt, nicht nur der Endpunkt: Sonst flögen schnelle Kleckse durch die Leute hindurch.
    const nahAn = (ox: number, oy: number, oz: number, r: number) => { const s = Math.max(0, Math.min(weg, ((ox - q.x) * q.vx + (oz - q.z) * q.vz) / (v || 1))); const [x, y, z] = [q.x + (q.vx / v) * s, q.y + (q.vy / v) * s, q.z + (q.vz / v) * s]; return Math.hypot(ox - x, oz - z) < r + q.dick && y > oy - 0.15 && y < oy + 1.95 ? { x, y, z } : null; };
    if (eigene) {
      for (const g of k.leute) { if (!steht(g) || g.art === 'hund') continue; const o = nahAn(g.x, g.y, g.z, 0.48); if (!o) continue; if (!q.rund) { laden(q.von === 'flo' ? 0.012 * Math.min(1.5, q.kraft) : 0.004); treffen(g, q.kraft, 1.6); if (steht(g) && q.von === 'flo') { k.folge += 1; k.folgeUhr = 1.7; } } return platsch(o.x, o.y, o.z); }
    } else { const o = nahAn(h.x, h.y, h.z, 0.4); if (o && k.schutz <= 0) { verletzt({ x: q.x - q.vx, z: q.z - q.vz }); return platsch(o.x, o.y, o.z); } }
    const wand = strahl(q.x, q.y, q.z, q.vx / v, q.vy / v, q.vz / v, weg + q.dick);
    if (wand) return platsch(q.x + (q.vx / v) * wand.weit, q.y + (q.vy / v) * wand.weit, q.z + (q.vz / v) * wand.weit);
    q.x += q.vx * t; q.y += q.vy * t; q.z += q.vz * t;
    const b = bodenHoehe(q.x, q.z, q.y + 0.5);
    return q.y < b ? platsch(q.x, b + 0.03, q.z) : true;
  });
}
