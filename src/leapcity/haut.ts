import { ARM, GELENK as G, KURZHOSE, armFeld, armigkeit, beinFeld, gewichte, haarFeld, hutFeld, kopfFeld, oberteil, rucksackFeld, schuhFeld, unterteil, type Leib } from './anatomie';
import { floAnsatz, floKopf } from './flokopf';
import { gesichtAus, koepfeDa, haendeDa, handNetz, kopfNetz, MIMIK, zeichnungVon, type Kopfnetz } from './koepfe';
import { sanft, vernetzen, type Feld, type Netz } from './skulptur';

/** Aus den Feldern werden Netze mit Gelenkgewichten und einer weichen Eigenverschattung — rein, damit auch ein Nebenprozess sie rechnen kann. */
export type Rohnetz = { ort: Float32Array; normale: Float32Array; si: Uint8Array; sw: Float32Array; ao: Float32Array; index: Uint32Array; /** Nur beim Kopf: Bildstellen in der Hautzeichnung (Zähne liegen bei x > 1,2), Mimik und Halbmesser der Augen. */ gesicht?: { uv: Float32Array; mimik: Float32Array[]; mimikNormale: Float32Array[]; augeR: number } };
export type Teil = 'kopf' | 'hand' | 'oben' | 'unten' | 'bein' | 'schuh' | 'haar' | 'hut' | 'ruck';
type V3 = [number, number, number];
const KASTEN: Record<Teil, [V3, V3]> = {
  kopf: [[-0.1, 1.45, -0.12], [0.1, 1.83, 0.13]], hand: [[-0.75, 0.86, -0.1], [0.75, 1.5, 0.12]], oben: [[-0.62, 0.46, -0.27], [0.62, 1.58, 0.27]], unten: [[-0.3, 0.02, -0.24], [0.3, 1.04, 0.24]],
  bein: [[-0.2, 0.03, -0.14], [0.2, 0.92, 0.14]], schuh: [[-0.17, -0.01, -0.12], [0.17, 0.215, 0.2]], haar: [[-0.13, 1.36, -0.2], [0.13, 1.86, 0.15]], hut: [[-0.16, 1.46, -0.21], [0.16, 1.87, 0.21]], ruck: [[-0.2, 0.96, -0.38], [0.2, 1.56, 0.2]],
};

export function felder(l: Leib, o: { feder?: boolean; hoch?: boolean; hut?: Parameters<typeof hutFeld>[0]; ruck?: boolean } = {}) {
  const k = oberteil(l);
  const f: Partial<Record<Teil, Feld>> = { kopf: kopfFeld(l), hand: armFeld(l, !l.flo && haendeDa()), oben: k.feld, schuh: schuhFeld(o.feder ?? false, o.hoch) };
  if (l.oben !== 'kleid') f.unten = unterteil(l);
  if (KURZHOSE.has(l.unten) || l.unten === 'rock' || l.oben === 'kleid') f.bein = beinFeld(l);
  if (l.flo) { f.kopf = floKopf(); }
  const haar = l.flo ? floAnsatz : haarFeld(l);
  if (haar) f.haar = haar;
  if (o.hut) {
    const h = hutFeld(o.hut, f.kopf);
    f.hut = h;
    // Unter der Mütze ist das Haar platt: Was über dem Rand läge, fällt weg.
    if (haar) f.haar = (x, y, z) => Math.max(haar(x, y, z), Math.min(y - 1.735 + z * 0.12, 0.012 - h(x, y, z) + (y < 1.71 ? 1 : 0)), y - 1.752);
  }
  if (o.ruck) f.ruck = rucksackFeld(k);
  // Die Ruhehaltung hat abgespreizte Arme, und damit hochgezogene Schultern. Hier fallen sie schräg vom Hals zum Arm ab.
  const stufig = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const faellt = (q: Feld): Feld => (x, y, z) => { const a = Math.abs(x); if (y < 1.3 || a < 0.055 || a > 0.34) return q(x, y, z); return q(x, y + 0.046 * stufig(0.055, 0.2, a) * (1 - stufig(0.24, 0.34, a)) * stufig(1.3, 1.45, y), z); };
  f.oben = faellt(f.oben!); f.hand = faellt(f.hand!);
  if (f.ruck) f.ruck = faellt(f.ruck);
  return { k, f };
}
/** Die sechs Hautzeichnungen liegen in einem Bild, drei nebeneinander, zwei übereinander. */
const kachel = (uv: Float32Array, nr: number) => { for (let i = 0; i < uv.length; i += 2) { if (uv[i]! > 1.2) continue; uv[i] = ((nr % 3) + uv[i]!) / 3; uv[i + 1] = (1 - Math.floor(nr / 3) + uv[i + 1]!) / 2; } return uv; };
const zusammen = (g: Netz, f: Netz, idx: number[] = Array.from(g.index)): Netz => {
  const v = g.ort.length / 3;
  for (const i of f.index) idx.push(i + v);
  const zus = (p: Float32Array, q: Float32Array) => { const e = new Float32Array(p.length + q.length); e.set(p); e.set(q, p.length); return e; };
  return { ort: zus(g.ort, f.ort), normale: zus(g.normale, f.normale), index: Uint32Array.from(idx) };
};
/** Setzt ein feines Netz in ein grobes ein. Beide folgen derselben Fläche, der Rand überlappt um eine Zelle. */
function kleben(g: Netz, f: Netz, a: V3, b: V3, rand: number): Netz {
  const drin = (i: number) => { const [x, y, z] = [g.ort[i * 3]!, g.ort[i * 3 + 1]!, g.ort[i * 3 + 2]!]; return x > a[0] + rand && x < b[0] - rand && y > a[1] + rand && y < b[1] - rand && z > a[2] + rand; };
  const idx: number[] = [];
  for (let i = 0; i < g.index.length; i += 3) { const [p, q, r] = [g.index[i]!, g.index[i + 1]!, g.index[i + 2]!]; if (!(drin(p) && drin(q) && drin(r))) idx.push(p, q, r); }
  return zusammen(g, f, idx);
}
/** Ein Teil als Netz. `nurHand`: der Arm steckt im Ärmel, also nur zeigen, was herausschaut. */
export function rohNetz(l: Leib, felderAlle: ReturnType<typeof felder>, teil: Teil, h: number): Rohnetz {
  const { k, f } = felderAlle;
  let feld = f[teil]!;
  let [von, bis] = KASTEN[teil];
  if (teil === 'hand' && k.aermelBis > 0.2) { const lang = ARM + 0.012 - (k.aermelBis + 0.0); const roh = feld; const ab = k.aermelBis - 0.05; feld = (x, y, z) => Math.max(roh(x, y, z), ab - ((Math.abs(x) - G.schulterX) * Math.SQRT1_2 - (y - G.schulterY) * Math.SQRT1_2)); void lang; }
  if (teil === 'oben') von = [von[0], Math.max(von[1], k.saum - 0.03), von[2]];
  if (teil === 'unten' && KURZHOSE.has(l.unten)) von = [von[0], 0.5, von[2]];
  // Beide Körperhälften einzeln: So bleibt der leere Raum dazwischen ungerechnet.
  let n: Netz;
  let kopf: Kopfnetz | null = null;
  if (teil === 'kopf' && koepfeDa()) {
    // Flo zeigt fünf Mienen; bei den Leuten teilen sich Lid und Mund eine einzige Verschiebung, denn sie berühren einander nie.
    kopf = kopfNetz(gesichtAus(l), h < 0.0085 ? 0 : h < 0.016 ? 1 : h < 0.03 ? 2 : 3, feld, l.flo ? [MIMIK.zu, MIMIK.lachen, MIMIK.reden, MIMIK.brauen] : [{ ...MIMIK.zu, ...MIMIK.reden }]);
    n = kopf;
  } else if (teil === 'hand' && !l.flo && haendeDa()) {
    // Der Arm endet im Handgelenk, daran sitzt eine echte Hand.
    const roh = feld; const [frau, weit] = [l.frau ? 0.86 : 1, ARM + 0.012];
    const arm = vernetzen((x, y, z) => { const u = (Math.abs(x) - G.schulterX) * Math.SQRT1_2 - (y - G.schulterY) * Math.SQRT1_2; return Math.max(roh(x, y, z) + 0.009 * sanft(weit - 0.022, weit, u), u - weit); }, von, bis, h < 0.016 ? h : Math.min(h, 0.02));
    const hand = handNetz(h < 0.016 ? 0 : h < 0.035 ? 1 : 2, [G.schulterX + ARM * Math.SQRT1_2, G.schulterY - ARM * Math.SQRT1_2, G.schulterZ], 0.0258 * frau * (0.72 + l.breit * 0.28), l.frau ? 0.86 : 0.96);
    n = zusammen(arm, hand);
  } else if (teil === 'hand' && k.aermelBis <= 0.2 && h < 0.006) {
    // Der Arm darf grob sein, nur die Finger brauchen Feinheit.
    const ab = ARM - 0.045; const u = (x: number, y: number) => (Math.abs(x) - G.schulterX) * Math.SQRT1_2 - (y - G.schulterY) * Math.SQRT1_2;
    const roh = feld;
    n = zusammen(vernetzen((x, y, z) => Math.max(roh(x, y, z), u(x, y) - ab - 0.004), von, bis, h * 2.4), vernetzen((x, y, z) => Math.max(roh(x, y, z), ab - u(x, y)), [von[0], von[1], von[2]], [bis[0], 1.16, bis[2]], h));
  } else n = vernetzen(feld, von, bis, h);
  // Das Gesicht liegt noch einmal viel feiner darüber; darunter fällt das grobe Netz weg.
  if (!kopf && teil === 'kopf' && h < 0.006) { const [a, b]: [V3, V3] = [[-0.06, 1.595, 0.047], [0.06, 1.722, 0.125]]; n = kleben(n, vernetzen(feld, a, b, h * (l.flo ? 0.33 : 0.48)), a, b, h); }
  const zahl = n.ort.length / 3;
  const [si, sw, ao] = [new Uint8Array(zahl * 4), new Float32Array(zahl * 4), new Float32Array(zahl)];
  // Nur Nachbarn können einander verschatten.
  const NAH: Record<Teil, Teil[]> = { kopf: ['kopf', 'oben', 'hut'], hand: ['hand', 'oben'], oben: ['oben', 'kopf', 'ruck'], unten: ['unten', 'oben'], bein: ['bein', 'unten', 'oben'], schuh: ['schuh', 'unten'], haar: ['haar', 'kopf'], hut: ['hut', 'kopf'], ruck: ['ruck', 'oben'] };
  const alle = (kopf ? NAH.kopf.slice(1) : NAH[teil]).flatMap((q) => f[q] ?? []);
  const gesamt = (x: number, y: number, z: number) => { let d = 9; for (const q of alle) d = Math.min(d, q(x, y, z)); return d; };
  for (let i = 0; i < zahl; i++) {
    const [x, y, z, nx, ny, nz] = [n.ort[i * 3]!, n.ort[i * 3 + 1]!, n.ort[i * 3 + 2]!, n.normale[i * 3]!, n.normale[i * 3 + 1]!, n.normale[i * 3 + 2]!];
    let g: [number, number][];
    const seite = x < 0 ? 10 : 0;
    if (teil === 'kopf' || teil === 'haar' || teil === 'hut') g = gewichte(0, y, z, 0, 0);
    else if (teil === 'hand') { const u = (Math.abs(x) - G.schulterX) * Math.SQRT1_2 - (y - G.schulterY) * Math.SQRT1_2; g = gewichte(x, y, z, k.aermelBis > 0.2 ? 1 : sanft(-0.06, 0.05, u) * sanft(0.1, 0.15, Math.abs(x)), 0); }
    else if (teil === 'schuh') g = [[14 + seite, 1]];
    else if (teil === 'bein') g = gewichte(x, y, z, 0, 1);
    else if (teil === 'unten') g = gewichte(x, y, z, 0, l.unten === 'rock' ? 0.55 * sanft(0.97, 0.8, y) : sanft(0.985, 0.86, y) * sanft(-0.02, 0.05, Math.abs(x) + (0.86 - y) * 0.6));
    else if (teil === 'ruck') g = [[2, 1]];
    else { const a = armigkeit(k.rumpf(x, y, z), k.aermel(x, y, z), x, y); g = gewichte(x, y, z, a, sanft(0.92, 0.7, y) * 0.55 * sanft(0, 0.06, Math.abs(x))); }
    g.sort((a, b) => b[1] - a[1]);
    const s = g.slice(0, 4).reduce((q, v) => q + v[1], 0) || 1;
    for (let j = 0; j < 4; j++) { si[i * 4 + j] = g[j]?.[0] ?? 0; sw[i * 4 + j] = (g[j]?.[1] ?? 0) / s; }
    let v = 0;
    for (const [w, m] of [[0.012, 0.45], [0.045, 0.55]] as const) v += m * Math.max(0, Math.min(1, gesamt(x + nx * w, y + ny * w, z + nz * w) / w));
    ao[i] = (0.25 + 0.75 * v) * (kopf ? 0.35 + 0.65 * kopf.ao[i]! : 1);
  }
  return { ort: n.ort, normale: n.normale, si, sw, ao, index: n.index, ...(kopf ? { gesicht: { uv: kachel(kopf.uv, zeichnungVon(l)), mimik: kopf.mimik, mimikNormale: kopf.mimikNormale, augeR: kopf.augeR } } : {}) };
}
