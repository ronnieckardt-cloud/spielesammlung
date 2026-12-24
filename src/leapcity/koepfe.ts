import { AUGE, type Leib } from './anatomie';
import { rng } from '../core/rng';
import type { Feld } from './skulptur';

/**
 * Gesichter — rein, getestet. Ein einziger, sauber modellierter Kopf (MakeHuman, CC0) wird über Regler zu jedem Einwohner: Alter,
 * Geschlecht, Nase, Kinn, Wangen. Alle Köpfe werden so gesetzt, dass die Augen an derselben Stelle sitzen (`AUGE`), und legen sich
 * oben und am Hals an die alte Kopfform an: Deshalb passen Mützen, Frisuren und Kragen unverändert.
 */
type Kopfdatei = { punkte: number; haut: number; augeR: number; regler: Record<string, [ab: number, zahl: number, mass: number, ax: number, ay: number, az: number, r: number]>; felder: Record<string, [ab: number, zahl: number]> };
type Daten = { k: Kopfdatei; ort: Int16Array; uv: Uint16Array; ao: Uint8Array; maske: Uint8Array; zahn: Uint8Array; index: Uint16Array[]; /** Gleich liegende Punkte teilen sich eine Normale. */ gem: Uint16Array; roh: ArrayBuffer; ab: number };
let daten: Daten | null = null;
/** Mischung der Regler. */
export type Gesicht = Record<string, number>;
export const koepfeDa = () => !!daten;
export function koepfeLesen(roh: ArrayBuffer): void {
  const n = new DataView(roh).getUint32(0, true);
  const k = JSON.parse(new TextDecoder().decode(new Uint8Array(roh, 4, n))) as Kopfdatei;
  const ab = 4 + n;
  const f = <T>(T: { new (b: ArrayBuffer, o: number, n: number): T }, name: string) => new T(roh, ab + k.felder[name]![0], k.felder[name]![1]);
  const ort = f(Int16Array, 'ort'); const zahn = f(Uint8Array, 'zahn');
  const gem = new Uint16Array(k.punkte); const ident = new Map<string, number>();
  for (let i = 0; i < k.punkte; i++) { const s = `${zahn[i]},${ort[i * 3]},${ort[i * 3 + 1]},${ort[i * 3 + 2]}`; const g = ident.get(s); gem[i] = g ?? i; if (g === undefined) ident.set(s, i); }
  daten = { k, ort, zahn, gem, uv: f(Uint16Array, 'uv'), ao: f(Uint8Array, 'ao'), maske: f(Uint8Array, 'maske'), index: [0, 1, 2, 3].map((i) => f(Uint16Array, `index${i}`)), roh, ab };
}
export const reglerNamen = (): string[] => Object.keys(daten!.k.regler);

/** Zählt Regler zusammen. Ergebnis in Metern, dazu wohin das Auge dabei wandert. */
function mischen(g: Gesicht, ziel: Float32Array): [number, number, number, number] {
  const { k, roh, ab } = daten!;
  const e: [number, number, number, number] = [0, 0, 0, 0];
  for (const [name, w] of Object.entries(g)) {
    if (!w) continue;
    const r = k.regler[name]; if (!r) throw new Error(`Diesen Regler gibt es nicht: ${name}`);
    const [o, zahl, mass] = r;
    const wo = new Uint16Array(roh, ab + o, zahl); const d = new Int8Array(roh, ab + o + ((zahl * 2 + 3) & ~3), zahl * 3); const m = mass * w;
    for (let i = 0; i < zahl; i++) { const j = wo[i]! * 3; ziel[j] = ziel[j]! + d[i * 3]! * m; ziel[j + 1] = ziel[j + 1]! + d[i * 3 + 1]! * m; ziel[j + 2] = ziel[j + 2]! + d[i * 3 + 2]! * m; }
    for (let i = 0; i < 4; i++) e[i] = e[i]! + r[3 + i]! * w;
  }
  return e;
}
const stufig = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export type Kopfnetz = { ort: Float32Array; normale: Float32Array; uv: Float32Array; ao: Float32Array; index: Uint32Array; /** Je Mimik die Verschiebung jedes Punktes. */ mimik: Float32Array[]; mimikNormale: Float32Array[]; augeR: number };
function normalen(ort: Float32Array, index: ArrayLike<number>, gem: Uint16Array): Float32Array {
  const n = new Float32Array(ort.length);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i]! * 3, index[i + 1]! * 3, index[i + 2]! * 3];
    const [ux, uy, uz] = [ort[b]! - ort[a]!, ort[b + 1]! - ort[a + 1]!, ort[b + 2]! - ort[a + 2]!]; const [vx, vy, vz] = [ort[c]! - ort[a]!, ort[c + 1]! - ort[a + 1]!, ort[c + 2]! - ort[a + 2]!];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const q of [index[i]!, index[i + 1]!, index[i + 2]!]) { const j = gem[q]! * 3; n[j] = n[j]! + x; n[j + 1] = n[j + 1]! + y; n[j + 2] = n[j + 2]! + z; }
  }
  for (let i = 0; i < gem.length; i++) { const j = gem[i]! * 3; const l = Math.hypot(n[j]!, n[j + 1]!, n[j + 2]!) || 1; if (gem[i] === i) { n[j] = n[j]! / l; n[j + 1] = n[j + 1]! / l; n[j + 2] = n[j + 2]! / l; } else { n[i * 3] = n[j]!; n[i * 3 + 1] = n[j + 1]!; n[i * 3 + 2] = n[j + 2]!; } }
  return n;
}
/**
 * Baut einen Kopf. `unter` ist die alte Kopfform, an die sich Schädel und Hals anlegen; `mimik` sind zusätzliche Mischungen,
 * zwischen denen die Anzeige überblendet. Bei gröberer Stufe bleiben nur die gebrauchten Punkte übrig.
 */
export function kopfNetz(g: Gesicht, stufe: 0 | 1 | 2 | 3, unter: Feld | null, mimik: readonly Gesicht[] = []): Kopfnetz {
  const D = daten!; const N = D.k.punkte;
  const d = new Float32Array(N * 3); const [ex, ey, ez, er] = mischen(g, d);
  const s = AUGE.x / (AUGE.x + ex);
  const ort = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    ort[i * 3] = (D.ort[i * 3]! / 2e5 + d[i * 3]!) * s;
    ort[i * 3 + 1] = AUGE.y + (D.ort[i * 3 + 1]! / 2e5 + d[i * 3 + 1]! - ey) * s;
    ort[i * 3 + 2] = AUGE.z + (D.ort[i * 3 + 2]! / 2e5 + d[i * 3 + 2]! - ez - AUGE.z) * s;
  }
  const gebraucht = new Int32Array(N).fill(-1); const idx = D.index[stufe]!; const liste: number[] = [];
  for (const i of idx) if (gebraucht[i]! < 0) { gebraucht[i] = liste.length; liste.push(i); }
  if (unter) for (const i of liste) {
    let [x, y, z] = [ort[i * 3]!, ort[i * 3 + 1]!, ort[i * 3 + 2]!]; const h = 0.0008;
    // Eine Stirn, die vorsteht, stieße durch den Mützenrand: Sie wird früher zurückgenommen als eine flache.
    const m = Math.max(D.maske[i]! / 255, y > 1.712 && z > 0.02 && unter(x, y, z) > 0 ? Math.min(1, (y - 1.712) / 0.022) : 0); if (m <= 0) continue;
    // Über den Ohren liegt der Schädel ein paar Millimeter tiefer, damit das Haar darauf Platz hat.
    const tief = 0.0045 * stufig(1.69, 1.712, y) * stufig(0.05, 0.02, z);
    for (let k = 0; k < 8; k++) { const w = unter(x, y, z) + tief; if (Math.abs(w) < 1e-4) break; const [a, b, c] = [unter(x + h, y, z) - unter(x - h, y, z), unter(x, y + h, z) - unter(x, y - h, z), unter(x, y, z + h) - unter(x, y, z - h)]; const l = Math.hypot(a, b, c) || 1; x -= (a / l) * w; y -= (b / l) * w * 0.75; z -= (c / l) * w; }
    ort[i * 3] = ort[i * 3]! + (x - ort[i * 3]!) * m; ort[i * 3 + 1] = ort[i * 3 + 1]! + (y - ort[i * 3 + 1]!) * m; ort[i * 3 + 2] = ort[i * 3 + 2]! + (z - ort[i * 3 + 2]!) * m;
  }
  // Der Hals reicht bis unter jeden Kragen: Sonst sieht man von schräg oben seinen Rand.
  let unten = 9; for (const i of liste) unten = Math.min(unten, ort[i * 3 + 1]!);
  const zug = 1.555 - unten; if (zug > 0) for (const i of liste) { const t = 1.555 - ort[i * 3 + 1]!; if (t <= 0 || D.zahn[i]) continue; const a = Math.min(1, (t / zug) * 1.6); ort[i * 3 + 1] = 1.555 - Math.max(t, a * 0.15); ort[i * 3] = ort[i * 3]! * (1 - 0.06 * a); }
  const nor = normalen(ort, idx, D.gem);
  const kurz = (q: Float32Array) => { const e = new Float32Array(liste.length * 3); liste.forEach((v, i) => { e[i * 3] = q[v * 3]!; e[i * 3 + 1] = q[v * 3 + 1]!; e[i * 3 + 2] = q[v * 3 + 2]!; }); return e; };
  const [md, mn]: [Float32Array[], Float32Array[]] = [[], []];
  for (const q of mimik) {
    const e = new Float32Array(N * 3); mischen(q, e); for (let i = 0; i < N * 3; i++) e[i] = e[i]! * s;
    const da = new Float32Array(ort); for (let i = 0; i < N * 3; i++) da[i] = da[i]! + e[i]!;
    const n2 = normalen(da, idx, D.gem); for (let i = 0; i < N * 3; i++) n2[i] = n2[i]! - nor[i]!;
    md.push(kurz(e)); mn.push(kurz(n2));
  }
  const [uv, ao, index] = [new Float32Array(liste.length * 2), new Float32Array(liste.length), new Uint32Array(idx.length)];
  liste.forEach((v, i) => { uv[i * 2] = D.zahn[v] ? 1.5 : D.uv[v * 2]! / 65535; uv[i * 2 + 1] = D.uv[v * 2 + 1]! / 65535; const hals = stufig(1.55, 1.5, ort[v * 3 + 1]!); ao[i] = (D.ao[v]! / 255) * (1 - hals) + hals; });
  for (let i = 0; i < idx.length; i++) index[i] = gebraucht[idx[i]!]!;
  const fertig: Kopfnetz = { ort: kurz(ort), normale: kurz(nor), uv, ao, index, mimik: md, mimikNormale: mn, augeR: (D.k.augeR + er) * s };
  return stufe > 1 && unter ? mitHals(fertig, unter) : fertig;
}

/** Eine Hand als Netz am Ende des Arms in Ruhehaltung; das Handgelenk legt sich an den Unterarm an. `dicke` ist dessen Maß, `lang` die Größe der Hand. */
export type Handform = { ort: Int16Array; index: Uint16Array };
let haende: Handform[] = [];
export function haendeLesen(roh: ArrayBuffer[]): void { haende = roh.map((b) => { const [n, k] = new Uint16Array(b, 0, 2) as unknown as [number, number]; return { ort: new Int16Array(b, 4, n * 3), index: new Uint16Array(b.slice(4 + n * 6, 4 + n * 6 + k * 2)) }; }); }
export const haendeDa = () => haende.length > 0;
export function handNetz(stufe: 0 | 1 | 2, ansatz: readonly [x: number, y: number, z: number], dicke: number, lang: number): { ort: Float32Array; normale: Float32Array; index: Uint32Array } {
  const h = haende[stufe]!; const n = h.ort.length / 3; const R = Math.SQRT1_2;
  const [ort, index] = [new Float32Array(n * 6), new Uint32Array(h.index.length * 2)];
  for (let i = 0; i < n; i++) {
    const u = (h.ort[i * 3]! / 2e5) * lang; let [m, z] = [(h.ort[i * 3 + 1]! / 2e5) * lang, (h.ort[i * 3 + 2]! / 2e5) * lang];
    const w = stufig(0.022, -0.012, u); const r = Math.hypot(m * 1.18, z / 1.018) || 1; const s = (1 + (dicke / r - 1) * w) * (1 - 0.3 * stufig(-0.008, -0.028, u)); m *= s; z *= s;
    for (const v of [0, 1]) { const j = (i + v * n) * 3; ort[j] = (ansatz[0] + (u - m) * R) * (v ? -1 : 1); ort[j + 1] = ansatz[1] - (u + m) * R; ort[j + 2] = ansatz[2] + z; }
  }
  // Rechts gespiegelt, also läuft jedes Dreieck dort andersherum.
  for (let i = 0; i < h.index.length; i += 3) { const [a, b, c] = [h.index[i]!, h.index[i + 1]!, h.index[i + 2]!]; index.set([a, b, c], i); index.set([a + n, c + n, b + n], h.index.length + i); }
  return { ort, normale: normalen(ort, index, Uint16Array.from({ length: n * 2 }, (_, i) => i)), index };
}

/** Grob bleibt vom Hals zu wenig übrig, und man sähe hindurch: Dahinter steckt deshalb eine einfache Röhre nach der alten Halsform. */
function mitHals(n: Kopfnetz, unter: Feld): Kopfnetz {
  const S = 7; const z = n.ort.length / 3; const neu: number[] = []; const quer: number[] = []; const index = [...n.index];
  for (const y of [1.605, 1.52, 1.405]) for (let i = 0; i < S; i++) {
    const a = (i / S) * Math.PI * 2; const [x1, z1] = [Math.sin(a), Math.cos(a)]; let r = 0.02; while (r < 0.075 && unter(x1 * r, y, -0.012 + z1 * r) < 0) r += 0.003;
    neu.push(x1 * r * 0.95, y, -0.012 + z1 * r * 0.95); quer.push(x1, 0, z1);
  }
  for (let k = 0; k < 2; k++) for (let i = 0; i < S; i++) { const [a, b] = [z + k * S + i, z + k * S + ((i + 1) % S)]; index.push(a, a + S, b, b, a + S, b + S); }
  const dran = (q: Float32Array, m: readonly number[]) => { const e = new Float32Array(q.length + m.length); e.set(q); e.set(m, q.length); return e; };
  const [nichts, zwei, eins] = [neu.map(() => 0), new Array<number>(S * 6).fill(0.012), new Array<number>(S * 3).fill(0.8)];
  return { ...n, ort: dran(n.ort, neu), normale: dran(n.normale, quer), uv: dran(n.uv, zwei), ao: dran(n.ao, eins), index: Uint32Array.from(index), mimik: n.mimik.map((q) => dran(q, nichts)), mimikNormale: n.mimikNormale.map((q) => dran(q, nichts)) };
}

/** Die Mimik, die es bei jedem gibt. */
export const MIMIK = {
  zu: { x_zu: 1 },
  laecheln: { x_zieht: 0.55, x_kneifen: 0.18, lachfalte: 0.15 },
  lachen: { x_zieht: 0.58, x_teilt: 0.15, x_kneifen: 0.2 },
  reden: { x_offen: 0.42, x_teilt: 0.25 },
  brauen: { x_brauen: 0.8, x_weit: 0.35 },
} as const satisfies Record<string, Gesicht>;
/** Flo: Junge von etwa elf Jahren. Rundes Gesicht, volle Wangen, breite Nasenspitze, schmales Kinn, dazu immer ein kleines Lächeln. */
export const FLO_GESICHT: Gesicht = { e_m_kind: 0.28, e_m_jung: 0.72, rund: 0.35, wangeVoll: 0.6, naseKurz: 0.55, naseFlach: 0.35, stups: 0.45, spitzeBreit: 0.2, kinnSchmal: 0.55, kinnKurz: 0.35, augenGross: 0.3, brauenHoch: 0.5, ohrAb: 0.2, x_zieht: 0.18, x_brauenInnen: 0.45 };
/** Gesicht eines Einwohners, aus seiner Bauart und seiner Saat. Gleiche Saat, gleiches Gesicht. */
export function gesichtAus(l: Leib): Gesicht {
  if (l.flo) return { ...FLO_GESICHT, ...l.gesicht };
  const z = rng(`gesicht-${l.saat}`); const g = l.frau ? 'f' : 'm';
  const kind = Math.min(1, l.kind ?? 0) * 0.85; const alt = Math.max(0, l.alter ?? 0) * (1 - kind); const jung = Math.max(0, 1 - kind - alt);
  const [a, o] = l.zuege ?? [z.zahl() * 0.16, z.zahl() * 0.16]; const e = 1 - a - o;
  const s = (staerke: number) => (z.zahl() * 2 - 1) * staerke;
  const aus: Gesicht = {};
  for (const [r, w] of [['e', e], ['a', a], ['o', o]] as const) { aus[`${r}_${g}_kind`] = w * kind; aus[`${r}_${g}_jung`] = w * jung; aus[`${r}_${g}_alt`] = w * alt; }
  const zwei = (v: number, plus: string, minus: string) => { aus[v > 0 ? plus : minus] = Math.abs(v); };
  const erw = 1 - kind;
  zwei(s(0.55) + l.nase * 0.5, 'naseVor', 'naseFlach'); zwei(s(0.6), 'naseLang', 'naseKurz'); zwei(s(0.6), 'naseBreit', 'naseSchmal');
  aus['hoecker'] = Math.max(0, s(0.7) + l.nase * 0.4) * erw; aus['stups'] = Math.max(0, s(0.6) - l.nase * 0.4);
  zwei(l.kinn * 0.7 + s(0.35), 'kinnVor', 'kinnWeg'); zwei(l.kinn * 0.5 + s(0.45) + (l.frau ? -0.25 : 0.1), 'kinnBreit', 'kinnSchmal'); zwei(s(0.5), 'kinnLang', 'kinnKurz');
  aus['kiefer'] = l.frau ? 0 : Math.max(0, l.kinn * 0.5 + s(0.5)) * erw;
  zwei((l.wange ?? 0) * 0.5 + l.bauch * 0.7 + s(0.35), 'wangeVoll', 'wangeHohl'); aus['jochbein'] = Math.max(0, s(0.7));
  aus['doppelkinn'] = Math.max(0, l.bauch - 0.3) * 1.1; aus[`${g}_dick`] = Math.max(0, l.bauch) * 0.45 * erw; aus[`${g}_duenn`] = Math.max(0, 0.95 - l.breit) * 1.4 * erw;
  zwei(s(0.6), 'mundBreit', 'mundSchmal'); zwei(s(0.5) + (l.frau ? 0.25 : -0.15), 'lippenVoll', 'lippenDuenn');
  aus['brauenVor'] = l.frau ? 0 : Math.max(0, s(0.6)) * erw; zwei(s(0.6), 'brauenHoch', 'brauenTief'); aus['augenHoch'] = Math.max(0, s(0.5)); aus['traene'] = alt * 0.5; aus['schlupf'] = alt * 0.4 + Math.max(0, s(0.4));
  aus[(['rund', 'oval', 'eckig', 'dreieck', 'birne'] as const)[Math.floor(z.zahl() * 5)]!] = 0.2 + z.zahl() * 0.35; aus['ohrGross'] = Math.max(0, s(0.6)) + alt * 0.4; aus['ohrAb'] = Math.max(0, s(0.7));
  aus['x_zieht'] = 0.12 + z.zahl() * 0.2;
  return { ...aus, ...l.gesicht };
}
/** Welche der sechs Hautzeichnungen passt: Männer und Frauen, jung, mittel und alt. */
export const zeichnungVon = (l: Leib): number => (l.alter > 0.62 ? (l.frau ? 5 : 4) : l.frau ? (l.alter > 0.3 ? 3 : 1) : l.alter > 0.25 || l.saat % 2 ? 2 : 0);
