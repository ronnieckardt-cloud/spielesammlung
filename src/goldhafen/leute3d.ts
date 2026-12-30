import * as THREE from 'three';
import type { Bauer } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';
import { EIGEN, HAAR, HAUT, haut, teil, type Gelenk, type Phase, type Schnitt } from './gelenk3d';
import type { Epoche } from './waren';

/**
 * Die Leute von Goldhafen: runde Körper aus Querschnitten, in der Kleidung ihrer Zeit. Knapp 1,85 Meter hoch, schauen nach +z.
 * `ph = null` baut die laufende Fassung (die Grafikkarte bewegt Arme und Beine), eine Zahl friert den Schritt an dieser Stelle ein.
 */
export type Wer = 0 | 1 | 2 | 3;
type Extra = { hut?: boolean; ringel?: readonly [string, string]; arme?: readonly [links: Gelenk, rechts: Gelenk]; steht?: boolean; z?: number; /** Zweite Garderobe, mit etwas in der Hand. */ zwei?: boolean };
const H = Math.PI / 2;
const HAUTTON = ['#efbf9a', '#c98f68', '#8d5a3c', '#e2ad86'];
const HAARTON = ['#4a3020', '#8f5a2c', '#2b221c', '#c9a05a'];
/** Oberteil, Unterteil, Akzent. `EIGEN` heißt: jede Figur bekommt ihre eigene Farbe. */
const KLEID: readonly (readonly (readonly [string, string, string])[])[] = [
  [[EIGEN, '#5a4a38', '#7a4f2e'], [EIGEN, '#8d3f30', '#f1e8d3'], [EIGEN, '#4a4038', '#7a4f2e'], [EIGEN, '#6b5a44', '#f1e8d3']],
  [[EIGEN, '#e0d5bb', '#e2ad3b'], [EIGEN, '#f1e6d2', '#f7efe0'], [EIGEN, '#cfc2a4', '#e2ad3b'], [EIGEN, '#e0d5bb', '#f7efe0']],
  [['#2c3036', '#4a4a4c', EIGEN], [EIGEN, EIGEN, '#f4ecd9'], [EIGEN, '#3f3b38', '#c9b48a'], [EIGEN, '#33363c', '#f4f6f6']],
  [[EIGEN, '#33425c', '#f4f6f6'], [EIGEN, '#4a5a7a', '#f4f6f6'], [EIGEN, '#5a5348', '#33424b'], [EIGEN, '#3a4a68', '#f2c83c']],
  [['#eef2f3', '#c3d0d4', '#5fe6e0'], [EIGEN, '#d9d2ea', '#ff9ac8'], ['#33424b', '#dbe4e6', '#ffd27a'], [EIGEN, '#e6ecee', '#5fe6e0']],
];

const KLEID2: typeof KLEID = [
  [['#8c6a42', '#4f4336', EIGEN], ['#8a4a38', EIGEN, '#e9d9b0'], ['#e6dcc2', '#5a4a38', EIGEN], ['#d9c49a', EIGEN, '#8c3b2c']],
  [['#33425c', '#d9cdb0', '#e2ad3b'], ['#f1e2cf', EIGEN, '#d98aa0'], ['#e9dfc8', '#6b5a44', EIGEN], [EIGEN, '#4a5a7a', '#f7efe0']],
  [['#7a5f42', '#5a4a3c', '#8c3b2c'], ['#f1e9da', EIGEN, '#33425c'], ['#33425c', '#33425c', '#e2ad3b'], ['#f4ecd9', '#6e5a44', EIGEN]],
  [['#4a5560', '#2b2f36', EIGEN], ['#f1efe9', EIGEN, '#c98a3f'], ['#f28a2c', '#33424b', '#f4f6f6'], [EIGEN, '#8a7a5a', '#2f7fa5']],
  [[EIGEN, '#33424b', '#ffd27a'], ['#f4f6f6', EIGEN, '#8ff5b0'], ['#e8eef0', '#5a6a72', '#ff9a5a'], ['#ffd27a', EIGEN, '#ff9ac8']],
];
/** Steinzeit (Fell und Leder) und Antike (Tunika), je zwei Garderoben. */
const FRUEH: Record<-2 | -1, readonly [typeof KLEID[number], typeof KLEID[number]]> = {
  [-2]: [[['#8a5a34', '#d8c4a0', '#e8952a'], ['#b98a56', '#efe6d0', '#b5432a'], ['#6b4a30', '#b98a56', '#efe6d0'], ['#a87244', '#d8c4a0', '#e8952a']], [['#d8c4a0', '#8a5a34', '#b5432a'], ['#7a4f30', '#e2cfa8', '#e8952a'], ['#a87244', '#6b4a30', '#efe6d0'], ['#8a5a34', '#efe6d0', '#3f7f8a']]],
  [-1]: [[['#f6f1e4', EIGEN, '#e2ad3b'], [EIGEN, '#f6f1e4', '#e2ad3b'], ['#d9c49a', '#8a5a34', EIGEN], ['#f6f1e4', EIGEN, '#e2ad3b']], [['#efe3c8', '#a63a2c', '#e2ad3b'], ['#f6f1e4', EIGEN, '#e2ad3b'], [EIGEN, '#8a5a34', '#d9c49a'], [EIGEN, '#f6f1e4', '#e2ad3b']]],
};
/** Arm, der etwas hält: Der Unterarm zeigt nach vorn und schwingt nicht mit. */
const HAELT: Gelenk = { y: 1.4, knie: 1.14, weite: 0, beugt: -1.45, takt: 1, versatz: 0 };
const klein = (g: Gelenk, k: number): Gelenk => ({ ...g, y: g.y * k, knie: g.knie === undefined ? undefined : g.knie * k });

/** Wer seine rechte Hand ruhig hält, weil er darin etwas trägt, das nicht schwingen darf. */
const GREIFT = [[1, 1, 0, 0], [1, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1]];

export function mensch(b: Bauer, e: Epoche, wer: Wer, ph: Phase, x: Extra = {}) {
  const g = wer === 3 ? 0.68 : 1;
  const frau = wer === 1;
  const dz = x.z ?? 0;
  const lauf = ph === null;
  const echt = (f: string) => (lauf ? f : f === EIGEN ? ['#4f7f9f', '#b5563f', '#6f8a4a', '#d49a2f', '#7a4f7a'][(wer + e * 2 + 10) % 5]! : f === HAUT ? HAUTTON[(wer + e + 4) % 4]! : f === HAAR ? HAARTON[(wer + e * 3 + 8) % 4]! : f);
  const [ober, unter, akzent] = (e < 0 ? FRUEH[e as -2 | -1][x.zwei ? 1 : 0] : (x.zwei ? KLEID2 : KLEID)[e]!)[wer]!.map(echt) as [string, string, string];
  const [hf, haar] = [echt(HAUT), echt(HAAR)];
  // Dunkler Saum nur bei festen Farben: Eigene Farben kommen erst beim Zeichnen dazu.
  const t = (geo: THREE.BufferGeometry, f: string, art: Stoff = 'stoff', gel?: Gelenk, p: readonly [number, number, number] = [0, 0, 0], dreh: readonly [number, number, number] = [0, 0, 0], s: readonly [number, number, number] = [1, 1, 1]) => { geo.scale(g, g, g); teil(b, ph, gel && dz ? { ...gel, z: dz } : gel, geo, f, art, [p[0] * g, p[1] * g, p[2] * g + dz], dreh, s); };
  const h = (q: readonly Schnitt[], f: string, art: Stoff = 'stoff', gel?: Gelenk, n = 9, falten = 0, ecke = 2) => t(haut(q, n, 'y', ecke, falten), f, art, gel);
  const kugel = (r: number, f: string, px: number, py: number, pz: number, s: readonly [number, number, number] = [1, 1, 1], art: Stoff = 'glatt', gel?: Gelenk, n = 8) => t(new THREE.SphereGeometry(r, n, Math.max(4, n - 3)), f, art, gel, [px, py, pz], [0, 0, 0], s);
  const takt = 4.2 / g;
  const lang = frau && e < 3 && e !== -2;
  const [ur, alt, tuch] = [e === -2, e === -1, (e === -2 ? 'fell' : 'stoff') as Stoff];
  const lampe: Stoff = 'leuchte';

  for (const s of [-1, 1] as const) {
    // --- Bein ---
    const bein: Gelenk = x.steht ? { y: 0.92 * g } : { y: 0.92 * g, knie: 0.5 * g, weite: lang ? 0.3 : e < 0 ? 0.32 : 0.44, beugt: lang ? 0.36 : 0.6, takt, versatz: s > 0 ? 0 : Math.PI };
    const o = s * 0.088;
    const knick = e === 1 && !frau;
    if (!lang) {
      const w = e === 3 ? 1.08 : e === 4 ? 0.92 : 1;
      h([[0.94, 0.095 * w, 0.115 * w, o], [0.72, 0.086 * w, 0.1 * w, o], [0.52, 0.068 * w, 0.078 * w, o], [knick ? 0.46 : 0.32, 0.066 * w, 0.078 * w, o, knick ? 0 : -0.012], [knick ? 0.44 : 0.09, 0.05 * (e === 3 ? 1.3 : 1), 0.056 * (e === 3 ? 1.3 : 1), o]], e < 0 ? hf : unter, e < 0 ? 'glatt' : 'stoff', bein, 8);
      // Fellstiefel, kreuzweise geschnürt; in der Antike Sandalen mit Riemen bis zur Wade.
      if (ur) { h([[0.36, 0.078, 0.09, o, -0.01], [0.3, 0.072, 0.084, o, -0.01], [0.08, 0.06, 0.072, o]], '#7a5232', 'fell', bein, 8); for (const y of [0.14, 0.22, 0.3]) h([[y, 0.074 + y * 0.02, 0.086 + y * 0.02, o, -0.006], [y + 0.018, 0.074 + y * 0.02, 0.086 + y * 0.02, o, -0.006]], '#d6c08a', 'stoff', bein, 8); }
      if (alt) for (const y of [0.12, 0.2, 0.28]) h([[y, 0.058 + y * 0.03, 0.066 + y * 0.03, o, -0.004], [y + 0.016, 0.058 + y * 0.03, 0.066 + y * 0.03, o, -0.004]], '#7a4a2a', 'fell', bein, 8);
      if (knick) h([[0.5, 0.054, 0.062, o], [0.32, 0.054, 0.066, o, -0.014], [0.09, 0.036, 0.042, o]], '#f3eee0', 'stoff', bein, 8);
      if (e === 0 || (e === 2 && wer === 2)) h([[0.3, 0.07, 0.082, o, -0.01], [0.08, 0.055, 0.065, o]], '#4a3324', 'fell', bein, 8);
    } else h([[0.6, 0.06, 0.07, o], [0.09, 0.04, 0.045, o]], '#efe6d6', 'stoff', bein, 6);
    const schuh = ur ? '#6b4628' : alt ? '#8a5a34' : e === 4 ? '#f4f7f8' : e === 3 ? '#f0efe9' : '#2e231b';
    t(haut([[-0.075, 0.034, 0.032, o, 0.05], [-0.03, 0.05, 0.05, o, 0.052], [0.06, 0.053, 0.045, o, 0.046], [0.14, 0.05, 0.032, o, 0.034], [0.185, 0.028, 0.018, o, 0.024]], 8, 'z'), schuh, 'glatt', bein);
    if (e > 2) t(haut([[-0.08, 0.036, 0.014, o, 0.014], [0.06, 0.057, 0.014, o, 0.014], [0.19, 0.032, 0.014, o, 0.014]], 7, 'z'), e === 4 ? akzent : '#fcfcfa', e === 4 ? lampe : 'glatt', bein);
    if (e === 1 && !frau) t(new THREE.BoxGeometry(0.045, 0.03, 0.015), '#e2ad3b', 'lack', bein, [o, 0.088, 0.105]);

    // --- Arm ---
    const arm: Gelenk = x.arme ? x.arme[s < 0 ? 0 : 1] : x.zwei && s > 0 && (e < 0 ? wer !== (ur ? 1 : 2) : GREIFT[e]![wer]) ? klein(HAELT, g) : x.steht ? { y: 1.4 * g } : { y: 1.4 * g, knie: 1.14 * g, weite: 0.42, beugt: -0.38, takt, versatz: s > 0 ? Math.PI : 0 };
    const gel: Gelenk = { ...arm };
    const kurz = e < 0 || (e === 3 && wer !== 0) || (e === 0 && wer === 2);
    const [sx, puff] = [s * 0.2, e === 1 && frau ? 1.25 : e === 2 && frau ? 1.5 : 1];
    const ae: Schnitt[] = [[1.435, 0.03, 0.035, sx - s * 0.02], [1.4, 0.062 * puff, 0.066 * puff, sx + s * 0.005], [1.3, 0.06 * puff, 0.064 * puff, sx + s * 0.018], [1.16, 0.05, 0.054, sx + s * 0.03]];
    if (x.ringel) for (let i = 0; i < 5; i++) h([[1.43 - i * 0.1, i ? 0.066 - i * 0.004 : 0.04, i ? 0.07 - i * 0.004 : 0.045, sx + s * (i * 0.012 - 0.005)], [1.33 - i * 0.1, 0.064 - i * 0.004, 0.068 - i * 0.004, sx + s * ((i + 1) * 0.012 - 0.005)]], x.ringel[i % 2]!, 'stoff', gel, 7);
    else h(kurz ? ae : [...ae, [0.94, e === 0 && frau ? 0.06 : 0.043, 0.046, sx + s * 0.045], [0.91, e === 1 ? 0.066 : 0.042, e === 1 ? 0.07 : 0.045, sx + s * 0.046]], ur && !frau && s > 0 ? hf : ober, ur && !frau && s > 0 ? 'glatt' : tuch, gel, 8);
    if (e < 0 && wer !== 3) h([[1.0, 0.036, 0.04, sx + s * 0.04], [0.96, 0.036, 0.04, sx + s * 0.043]], akzent, ur ? 'glatt' : 'lack', gel, 8);
    if (kurz) h([[1.2, 0.041, 0.044, sx + s * 0.027], [1.1, 0.038, 0.042, sx + s * 0.034], [0.92, 0.028, 0.032, sx + s * 0.046]], hf, 'glatt', gel, 7);
    if (e === 1) h([[0.93, 0.045, 0.05, sx + s * 0.046], [0.87, 0.06, 0.066, sx + s * 0.05]], '#fbf6ea', 'stoff', gel, 8, 0.12);
    if (e === 4) h([[1.02, 0.05, 0.053, sx + s * 0.04], [0.99, 0.05, 0.053, sx + s * 0.042]], akzent, lampe, gel, 8);
    t(haut([[0.93, 0.026, 0.03, sx + s * 0.047], [0.86, 0.03, 0.042, sx + s * 0.05, 0.004], [0.8, 0.022, 0.034, sx + s * 0.048, 0.01], [0.765, 0.01, 0.018, sx + s * 0.045, 0.014]], 7), e === 4 && wer === 2 ? '#33424b' : hf, 'glatt', gel);
  }

  // --- Rumpf ---
  const [taille, huefte, brust] = frau ? [0.118, 0.165, 0.158] : [0.15, 0.152, 0.186];
  const rumpf: Schnitt[] = [[0.86, huefte * 0.92, 0.112], [0.95, huefte, 0.122], [1.08, taille, 0.104], [1.2, (taille + brust) / 2 + 0.008, 0.118, 0, 0.004], [1.3, brust, frau ? 0.128 : 0.122, 0, frau ? 0.018 : 0.006], [1.4, brust * 1.02, 0.1], [1.455, 0.1, 0.075], [1.48, 0.06, 0.058]];
  if (x.ringel) for (let i = 0; i < 6; i++) { const y0 = 0.86 + i * 0.1; const br = (y: number) => 0.158 + Math.max(0, y - 1.1) * 0.12; h([[y0, br(y0), 0.122], [y0 + 0.1, i === 5 ? 0.09 : br(y0 + 0.1), i === 5 ? 0.07 : 0.124]], x.ringel[i % 2]!, 'stoff', undefined, 12); }
  else h(rumpf, ober, tuch, undefined, 12);
  // Knöpfe, Westen, Kragen: vorn sitzt, was die Zeit verrät.
  const vorn = (f: string, y0: number, y1: number, br: number, art: Stoff = 'stoff', raus = 0.006) => h([[y0, br, 0.012, 0, 0.12 + raus], [(y0 + y1) / 2, br, 0.012, 0, 0.118 + raus], [y1, br * 0.9, 0.012, 0, 0.094 + raus]], f, art, undefined, 6, 0, 4);
  if (ur) {
    // Kittel aus Fell mit Zotteln am Saum, Gürtel mit Beutel, Kette aus Zähnen oder Bernstein.
    h([[1.04, frau ? 0.13 : 0.16, 0.12], [0.86, frau ? 0.2 : 0.185, 0.16], [frau ? 0.5 : 0.62, frau ? 0.23 : 0.205, frau ? 0.215 : 0.2]], ober, 'fell', undefined, 14, 0.05); const saum = frau ? 0.5 : 0.62; for (let i = 0; i < 12; i++) { const w = i * 0.5236; t(new THREE.ConeGeometry(0.035, 0.13, 4), unter, 'fell', undefined, [Math.sin(w) * (frau ? 0.22 : 0.195), saum - 0.03, Math.cos(w) * (frau ? 0.205 : 0.19)], [Math.PI, 0, 0]); }
    h([[1.03, frau ? 0.136 : 0.166, 0.126], [0.98, frau ? 0.146 : 0.17, 0.13]], '#4a3020', 'fell', undefined, 12); t(new THREE.SphereGeometry(0.055, 7, 5), unter, 'fell', undefined, [-0.15, 0.93, 0.08], [0, 0, 0], [0.8, 1.1, 0.7]);
    for (let i = 0; i < 7; i++) { const w = (i - 3) * 0.32; kugel(0.018, i === 3 ? '#e8952a' : akzent, Math.sin(w) * 0.1, 1.44 - Math.cos(w) * 0.09, 0.075 + Math.cos(w) * 0.05, [1, i % 2 ? 1.5 : 1, 0.8], 'lack', undefined, 5); }
    if (!frau && wer !== 3) h([[1.47, 0.13, 0.1, 0.02, -0.01], [1.4, 0.215, 0.13, 0.015, -0.01], [1.3, 0.2, 0.135, 0.05, -0.01], [1.22, 0.12, 0.13, 0.1, 0]], unter, 'fell', undefined, 12, 0.06);
  } else if (alt) {
    if (frau) { h([[1.12, 0.124, 0.11], [0.9, 0.185, 0.15], [0.5, 0.22, 0.2], [0.07, 0.26, 0.25]], ober, 'stoff', undefined, 20, 0.07); h([[1.15, 0.136, 0.121], [1.1, 0.138, 0.123]], akzent, 'lack', undefined, 12); h([[0.13, 0.284, 0.274], [0.07, 0.268, 0.258]], akzent, 'stoff', undefined, 20, 0.07);
      // Die Palla: ein breites Tuch schräg über die Brust, das über dem linken Arm nach unten fällt.
      for (const s of [1, -1]) t(haut([[-0.27, 0.05, 0.03, 0, s * -0.085], [-0.14, 0.07, 0.034, 0, s * -0.022], [0, 0.078, 0.034], [0.14, 0.07, 0.034, 0, s * -0.02], [0.27, 0.06, 0.03, 0, s * -0.075]], 10, 'y', 2, 0.1), unter, 'stoff', undefined, [0.01, 1.2, s > 0 ? 0.118 : -0.108], [0, 0, 0.62]); h([[1.47, 0.09, 0.09, -0.12, -0.005], [1.36, 0.1, 0.125, -0.16, 0], [1.2, 0.062, 0.12, -0.225, 0.02], [0.6, 0.055, 0.15, -0.265, 0.04], [0.42, 0.045, 0.12, -0.27, 0.05]], unter, 'stoff', undefined, 12, 0.12); }
    else { h([[1.04, 0.16, 0.12], [0.86, 0.185, 0.15], [wer === 0 ? 0.4 : 0.58, wer === 0 ? 0.215 : 0.2, 0.205]], ober, 'stoff', undefined, 16, 0.07); h([[1.02, 0.174, 0.134], [0.97, 0.18, 0.14]], wer === 2 ? '#6b4628' : akzent, wer === 2 ? 'fell' : 'lack', undefined, 12); const y = wer === 0 ? 0.4 : 0.58; h([[y + 0.05, 0.229 - (wer ? 0.014 : 0), 0.216], [y, 0.221 - (wer ? 0.014 : 0), 0.211]], unter, 'stoff', undefined, 16, 0.07);
      // Die Toga liegt über der linken Schulter und läuft schräg nach unten.
      if (wer === 0) { for (const s of [1, -1]) { for (const [r, q, f] of [[1, 0, '#fffaf0'], [0.24, 0.006, unter]] as [number, number, string][]) t(haut([[-0.31, 0.07 * r, 0.03, 0, s * (q - 0.09)], [-0.16, 0.098 * r, 0.036, 0, s * (q - 0.02)], [0, 0.105 * r, 0.036, 0, s * q], [0.15, 0.092 * r, 0.036, 0, s * (q - 0.022)], [0.29, 0.07 * r, 0.03, 0, s * (q - 0.08)]], r < 1 ? 6 : 12, 'y', 2, r < 1 ? 0 : 0.1), f, 'stoff', undefined, [0.02, 1.17, s > 0 ? 0.122 : -0.11], [0, 0, 0.6]); } h([[1.48, 0.09, 0.095, -0.12, -0.005], [1.36, 0.105, 0.13, -0.16, 0], [1.2, 0.065, 0.125, -0.225, 0.02], [0.62, 0.06, 0.15, -0.265, 0.03], [0.48, 0.05, 0.12, -0.27, 0.04]], '#fffaf0', 'stoff', undefined, 12, 0.12); } else if (wer === 3) kugel(0.026, akzent, 0, 1.3, 0.13, [1, 1, 0.5], 'lack', undefined, 7); }
  } else if (e === 0) {
    if (frau) { h([[1.02, 0.128, 0.114], [0.9, 0.185, 0.17], [0.5, 0.25, 0.25], [0.08, 0.32, 0.33]], ober, 'stoff', undefined, 18, 0.07); h([[1, 0.09, 0.02, 0, 0.118], [0.6, 0.15, 0.02, 0, 0.24], [0.22, 0.17, 0.02, 0, 0.305]], akzent, 'stoff', undefined, 8, 0, 3); h([[1.05, 0.126, 0.112], [0.99, 0.13, 0.118]], akzent, 'stoff', undefined, 12); h([[1.47, 0.085, 0.08], [1.4, 0.16, 0.13, 0, 0.012], [1.33, 0.13, 0.135, 0, 0.012]], '#f4ecd9', 'stoff', undefined, 12); }
    else { h([[1.04, 0.158, 0.118], [0.9, 0.178, 0.142], [0.68, 0.205, 0.172]], ober, 'stoff', undefined, 14, 0.06); h([[1.02, 0.163, 0.124], [0.96, 0.168, 0.13]], akzent, 'fell', undefined, 12); t(new THREE.BoxGeometry(0.05, 0.05, 0.02), '#d9b45a', 'lack', undefined, [0, 0.99, 0.128]); t(new THREE.SphereGeometry(0.06, 7, 5), akzent, 'fell', undefined, [0.16, 0.9, 0.06], [0, 0, 0], [0.8, 1.1, 0.7]); kugel(0.03, '#efe3c8', 0, 1.42, 0.085, [1.5, 1, 0.5], 'stoff', undefined, 6); }
  } else if (e === 1) {
    if (frau) { h([[1.04, 0.124, 0.11], [0.96, 0.24, 0.16], [0.82, 0.36, 0.25], [0.4, 0.42, 0.34], [0.07, 0.45, 0.4]], ober, 'stoff', undefined, 20, 0.05); h([[0.98, 0.08, 0.02, 0, 0.15], [0.7, 0.16, 0.02, 0, 0.29], [0.1, 0.24, 0.02, 0, 0.395]], unter, 'stoff', undefined, 8, 0, 3); for (const y of [0.18, 0.36]) h([[y, 0.225, 0.024, 0, 0.375 + (0.3 - y) * 0.05], [y + 0.07, 0.215, 0.018, 0, 0.36]], akzent, 'stoff', undefined, 12, 0.1, 3); for (let i = 0; i < 4; i++) kugel(0.022, akzent, 0, 1.12 + i * 0.07, 0.13, [1.8, 0.8, 0.6], 'stoff', undefined, 5); h([[1.44, 0.115, 0.09, 0, 0.01], [1.38, 0.15, 0.118, 0, 0.018]], '#fbf6ea', 'stoff', undefined, 14, 0.12); }
    else { h([[1.06, 0.158, 0.118], [0.9, 0.2, 0.16, 0, -0.012], [0.56, 0.255, 0.215, 0, -0.03]], ober, 'stoff', undefined, 18, 0.05); vorn('#efe3c4', 0.8, 1.42, 0.062, 'stoff', 0.012); h([[0.86, 0.062, 0.02, 0, 0.145], [0.62, 0.075, 0.02, 0, 0.185]], '#efe3c4', 'stoff', undefined, 6, 0, 4); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) kugel(0.011, akzent, s * 0.075, 0.86 + i * 0.11, 0.138, [1, 1, 0.6], 'lack', undefined, 5); h([[1.5, 0.05, 0.03, 0, 0.055], [1.4, 0.05, 0.022, 0, 0.12], [1.28, 0.035, 0.014, 0, 0.142]], '#fbf6ea', 'stoff', undefined, 8, 0.15); }
  } else if (e === 2) {
    if (frau) { h([[1.06, 0.122, 0.108], [0.94, 0.175, 0.17, 0, -0.03], [0.82, 0.2, 0.27, 0, -0.1], [0.45, 0.235, 0.3, 0, -0.075], [0.07, 0.275, 0.35, 0, -0.06]], ober, 'stoff', undefined, 18, 0.06); h([[0.96, 0.13, 0.13, 0, -0.14], [0.84, 0.17, 0.16, 0, -0.24], [0.68, 0.16, 0.12, 0, -0.26]], ober, 'stoff', undefined, 12, 0.1); h([[0.2, 0.268, 0.34, 0, -0.062], [0.09, 0.285, 0.36, 0, -0.06]], akzent, 'stoff', undefined, 20, 0.08); h([[1.52, 0.055, 0.056], [1.43, 0.09, 0.075, 0, 0.012]], akzent, 'stoff', undefined, 10); for (let i = 0; i < 5; i++) kugel(0.011, akzent, 0, 1.08 + i * 0.065, 0.128 + (i > 2 ? 0.012 : 0), [1, 1, 0.7], 'lack', undefined, 5); }
    else if (wer === 0) { h([[1.08, 0.156, 0.114], [0.9, 0.182, 0.14, 0, -0.015], [0.55, 0.2, 0.165, 0, -0.035]], ober, 'stoff', undefined, 14); vorn('#f7f4ec', 1.2, 1.44, 0.045, 'stoff', 0.012); vorn(akzent, 1.05, 1.24, 0.05, 'stoff', 0.01); for (const s of [-1, 1]) kugel(0.03, akzent, s * 0.026, 1.45, 0.092, [1.1, 0.7, 0.5], 'stoff', undefined, 6); t(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 4), '#e2ad3b', 'lack', undefined, [0.05, 1.12, 0.135], [0, 0, H]); }
    else if (wer === 2) { vorn('#efe6d2', 1.12, 1.46, 0.05, 'stoff', 0.008); for (const s of [-1, 1]) h([[0.9, 0.014, 0.01, s * 0.085, 0.125], [1.2, 0.014, 0.01, s * 0.095, 0.126], [1.42, 0.016, 0.02, s * 0.1, 0.085]], '#5a3a26', 'fell', undefined, 5); h([[0.96, 0.158, 0.128], [0.9, 0.158, 0.126]], '#3a2a20', 'fell', undefined, 12); }
    else { h([[1.49, 0.075, 0.07], [1.42, 0.17, 0.115, 0, -0.01], [1.3, 0.16, 0.03, 0, -0.12]], akzent, 'stoff', undefined, 12); kugel(0.03, '#c9402e', 0, 1.36, 0.12, [1.6, 1, 0.6], 'stoff', undefined, 6); h([[1, 0.155, 0.12], [0.84, 0.18, 0.148]], unter, 'stoff', undefined, 14, 0.08); }
  } else if (e === 3) {
    if (wer === 0) { h([[1.06, 0.158, 0.114], [0.86, 0.168, 0.128]], ober, 'stoff', undefined, 12); vorn('#f4f6f6', 0.92, 1.45, 0.035, 'stoff', 0.008); h([[1.5, 0.085, 0.09, 0, -0.012], [1.42, 0.11, 0.095, 0, -0.02]], ober, 'stoff', undefined, 10); t(new THREE.BoxGeometry(0.28, 0.2, 0.08), '#5a4030', 'fell', undefined, [-0.2, 0.86, -0.02], [0, 0.3, 0]); }
    else { h([[1, frau ? 0.14 : 0.155, 0.112], [0.88, frau ? 0.172 : 0.168, 0.142]], ober, 'stoff', undefined, 12); if (wer !== 1) vorn(akzent, 1.2, 1.32, 0.07, 'glatt', 0.008); t(haut([[0.98, 0.115, 0.055, 0, -0.17], [1.12, 0.13, 0.075, 0, -0.18], [1.32, 0.12, 0.066, 0, -0.17], [1.42, 0.07, 0.035, 0, -0.145]], 10, 'y', 3), wer === 3 ? '#d8402f' : frau ? '#c98a3f' : '#3d464c', 'stoff'); for (const s of [-1, 1]) h([[1.02, 0.016, 0.012, s * 0.11, 0.118], [1.3, 0.018, 0.012, s * 0.1, 0.126], [1.44, 0.02, 0.05, s * 0.095, 0.03]], '#2b3236', 'stoff', undefined, 5); }
    if (frau) h([[0.96, 0.166, 0.128], [0.91, 0.168, 0.13]], '#7a4f2e', 'fell', undefined, 12);
  } else {
    h([[0.98, 0.16, 0.124], [0.84, 0.17, 0.134]], ober, 'stoff', undefined, 12); vorn(akzent, 0.9, 1.42, 0.012, lampe, 0.01); h([[1.51, 0.075, 0.07], [1.45, 0.1, 0.085]], ober === EIGEN ? '#eef2f3' : ober, 'lack', undefined, 12); h([[1.452, 0.106, 0.09], [1.435, 0.12, 0.098]], akzent, lampe, undefined, 12); h([[0.98, 0.166, 0.13], [0.945, 0.168, 0.132]], akzent, lampe, undefined, 12);
    if (wer === 0) h([[1.44, 0.17, 0.05, 0, -0.085], [1.1, 0.2, 0.03, 0, -0.18], [0.5, 0.26, 0.035, 0, -0.28]], '#3f7f8a', 'stoff', undefined, 12, 0.05); if (wer === 2) t(haut([[1.05, 0.1, 0.05, 0, -0.16], [1.36, 0.1, 0.05, 0, -0.16]], 10, 'y', 4), '#eef2f3', 'lack');
  }

  // --- Kopf: Hals, Gesicht mit Kinn, Nase, Ohren, Augen ---
  h([[1.44, 0.056, 0.06], [1.56, 0.05, 0.054, 0, 0.005]], hf, 'glatt', undefined, 8);
  h([[1.515, 0.03, 0.035, 0, 0.05], [1.54, 0.064, 0.074, 0, 0.026], [1.59, 0.089, 0.1, 0, 0.01], [1.66, 0.1, 0.113, 0, 0.002], [1.73, 0.101, 0.115, 0, -0.004], [1.79, 0.08, 0.092, 0, -0.008], [1.825, 0.035, 0.04, 0, -0.01]], hf, 'glatt', undefined, 12);
  t(new THREE.ConeGeometry(0.019, 0.055, 5), hf, 'glatt', undefined, [0, 1.645, 0.118], [-0.35, 0, 0]);
  for (const s of [-1, 1]) { kugel(0.021, hf, s * 0.101, 1.645, -0.004, [0.5, 1.2, 0.9], 'glatt', undefined, 6); kugel(0.017, '#fbfaf6', s * 0.041, 1.672, 0.102, [1.15, 0.85, 0.6], 'glatt', undefined, 6); kugel(0.0105, '#2a201b', s * 0.041, 1.671, 0.112, [1, 1, 0.6], 'glatt', undefined, 5); t(new THREE.BoxGeometry(0.04, 0.009, 0.012), haar, 'fell', undefined, [s * 0.042, 1.7, 0.111], [0, s * 0.2, s * -0.08]); }
  t(new THREE.BoxGeometry(0.05, 0.009, 0.01), '#a4574a', 'glatt', undefined, [0, 1.588, 0.108]);
  const maennlich = !frau && wer !== 3;
  const schopf = (f: string, weit = 1, tief = 1.6) => h([[tief, 0.09 * weit, 0.05, 0, -0.062], [1.68, 0.11 * weit, 0.098, 0, -0.03], [1.75, 0.112 * weit, 0.12, 0, -0.012], [1.81, 0.092 * weit, 0.102, 0, -0.01], [1.85, 0.04, 0.045, 0, -0.012]], f, 'fell', undefined, 12);
  if (e === 1) { schopf(maennlich ? '#efe9dc' : haar, 1.06); if (maennlich) { for (const s of [-1, 1]) kugel(0.035, '#efe9dc', s * 0.115, 1.625, -0.01, [0.8, 1, 1.2], 'fell', undefined, 7); h([[1.62, 0.03, 0.03, 0, -0.12], [1.42, 0.022, 0.022, 0, -0.145], [1.34, 0.008, 0.008, 0, -0.15]], '#efe9dc', 'fell', undefined, 7); kugel(0.03, '#2b2522', 0, 1.6, -0.135, [1.6, 0.8, 0.6], 'stoff', undefined, 6); } }
  else schopf(haar, 1, e === 3 && wer === 2 ? 1.55 : 1.6);
  if (ur) { schopf(haar, 1.12, frau ? 1.32 : 1.42); if (maennlich) { h([[1.62, 0.096, 0.055, 0, 0.055], [1.53, 0.088, 0.066, 0, 0.055], [1.4, 0.045, 0.04, 0, 0.1]], haar, 'fell', undefined, 10); t(new THREE.BoxGeometry(0.075, 0.018, 0.025), haar, 'fell', undefined, [0, 1.612, 0.112]); } }
  if (alt && frau) { kugel(0.068, haar, 0, 1.76, -0.13, [1, 0.95, 0.9], 'fell', undefined, 9); h([[1.77, 0.112, 0.122, 0, -0.01], [1.8, 0.106, 0.116, 0, -0.01]], akzent, 'lack', undefined, 14); }
  if (maennlich && (e === 2 || e === 0) && wer === 0) { h([[1.6, 0.093, 0.05, 0, 0.062], [1.545, 0.07, 0.055, 0, 0.05], [1.48, 0.03, 0.03, 0, 0.07]], haar, 'fell', undefined, 10); t(new THREE.BoxGeometry(0.06, 0.013, 0.02), haar, 'fell', undefined, [0, 1.612, 0.112]); }
  if (frau && e === 3) { h([[1.76, 0.032, 0.036, 0, -0.13], [1.68, 0.042, 0.042, 0, -0.17], [1.5, 0.03, 0.03, 0, -0.175], [1.42, 0.01, 0.01, 0, -0.16]], haar, 'fell', undefined, 8); }
  if (frau && e === 4) kugel(0.062, haar, 0, 1.86, -0.05, [1, 0.9, 1], 'fell', undefined, 9);

  if (x.zwei) {
    const schwingt: Gelenk = { y: 1.4 * g, knie: 1.14 * g, weite: 0.42, beugt: -0.38, takt, versatz: 0 };
    // Beide Hände: die linke schwingt mit, die rechte hält still. Dort liegt sie bei (0,25 | 1,13 | 0,33).
    const links = (geo: THREE.BufferGeometry, f: string, art: Stoff, p: readonly [number, number, number], d: readonly [number, number, number] = [0, 0, 0]) => t(geo, f, art, schwingt, p, d);
    const fest = (geo: THREE.BufferGeometry, f: string, art: Stoff, p: readonly [number, number, number], d: readonly [number, number, number] = [0, 0, 0], sk: readonly [number, number, number] = [1, 1, 1]) => t(geo, f, art, undefined, p, d, sk);
    const [K, Z, T] = [(w: number, ho: number, ti: number) => new THREE.BoxGeometry(w, ho, ti), (r: number, r2: number, ho: number, n = 8) => new THREE.CylinderGeometry(r, r2, ho, n), (r: number, d: number, n = 14, bogen = Math.PI * 2) => new THREE.TorusGeometry(r, d, 5, n, bogen)];
    const schirm = (f: string, f2: string, y: number, r: number) => { fest(Z(0.012, 0.012, 1.15, 5), '#6e4a2c', 'holz', [0.25, y - 0.45, 0.3], [0, 0, 0.12]); for (let i = 0; i < 8; i++) { const w = i * 0.785; const [a, c] = [w, w + 0.785]; const o: [number, number, number] = [0.18, y + 0.22, 0.3]; const q = (u: number, h2: number, rr: number): [number, number, number] => [o[0] + Math.sin(u) * rr, o[1] + h2, o[2] + Math.cos(u) * rr]; const geo = new THREE.BufferGeometry(); const [p1, p2, p3, p4] = [q(a, -0.24, r), q(c, -0.24, r), q(a, -0.06, r * 0.6), q(c, -0.06, r * 0.6)]; geo.setAttribute('position', new THREE.Float32BufferAttribute([...p1, ...p2, ...p4, ...p1, ...p4, ...p3, ...p3, ...p4, ...o, ...p2, ...p1, ...p4, ...p4, ...p1, ...p3, ...p4, ...p3, ...o], 3)); geo.computeVertexNormals(); fest(geo, i % 2 ? f2 : f, 'stoff', [0, 0, 0]); } };
    const stock = (f: string, knauf: string) => { fest(Z(0.014, 0.012, 1.1, 5), f, 'holz', [0.26, 0.58, 0.37], [-0.08, 0, 0]); fest(new THREE.SphereGeometry(0.03, 7, 5), knauf, 'lack', [0.26, 1.14, 0.33]); };
    const korb = (f: string, py: number, voll: readonly string[]) => { links(haut([[py - 0.02, 0.1, 0.13, -0.27], [py + 0.14, 0.14, 0.18, -0.27], [py + 0.16, 0.13, 0.17, -0.27]], 10), f, 'fell', [0, 0, 0]); links(T(0.13, 0.012, 10, Math.PI), f, 'fell', [-0.27, py + 0.15, 0], [0, H, 0]); voll.forEach((k, i) => links(new THREE.SphereGeometry(0.055, 7, 5), k, 'glatt', [-0.31 + (i % 2) * 0.08, py + 0.18, -0.08 + Math.floor(i / 2) * 0.09])); };
    if (ur) {
      if (wer === 0) { fest(Z(0.018, 0.022, 1.9, 6), '#8a6440', 'rinde', [0.27, 0.95, 0.36], [-0.05, 0, 0]); fest(new THREE.ConeGeometry(0.04, 0.17, 5), '#454b50', 'lack', [0.27, 1.98, 0.31]); fest(T(0.03, 0.014, 7), '#d6c08a', 'stoff', [0.27, 1.88, 0.315], [H, 0, 0]); t(haut([[-0.34, 0.1, 0.09], [0, 0.13, 0.11], [0.34, 0.1, 0.09]], 10, 'z'), '#5e4230', 'fell', undefined, [-0.16, 1.55, -0.03], [0, 1.2, 0]); }
      else if (wer === 1) { korb('#a07c50', 0.62, ['#b5432a', '#c2452f', '#6f8a3a', '#b5432a']); t(haut([[1.02, 0.13, 0.08, 0, -0.17], [1.24, 0.15, 0.1, 0, -0.18], [1.34, 0.11, 0.08, 0, -0.17]], 10), '#8a5a34', 'fell'); kugel(0.085, HAUTTON[1]!, 0, 1.4, -0.2, [1, 1, 1], 'glatt', undefined, 9); kugel(0.09, '#4a3020', 0, 1.42, -0.215, [1, 0.95, 0.95], 'fell', undefined, 8); }
      else if (wer === 2) { fest(Z(0.022, 0.028, 0.8, 6), '#a37c50', 'holz', [0.26, 1.3, 0.36], [0.25, 0, 0]); fest(haut([[-0.12, 0.04, 0.05], [0.02, 0.055, 0.06], [0.18, 0.012, 0.09]], 8, 'z'), '#5f7a6c', 'lack', [0.26, 1.64, 0.46], [0.25, 0, 0]); fest(T(0.045, 0.018, 7), '#d6c08a', 'stoff', [0.26, 1.63, 0.44], [H, 0, 0]); }
      else { fest(Z(0.012, 0.015, 0.9, 5), '#8a6440', 'rinde', [0.22, 1.05, 0.36], [0.5, 0, 0]); links(haut([[-0.16, 0.01, 0.05], [0, 0.03, 0.05], [0.16, 0.01, 0.02]], 7), '#a9bcc4', 'lack', [-0.27, 0.62, 0.02]); }
    } else if (alt) {
      if (wer === 0) { fest(Z(0.03, 0.03, 0.34, 8), '#f3ead4', 'glatt', [0.25, 1.13, 0.36], [0, 0, H]); for (const s of [-1, 1]) fest(new THREE.SphereGeometry(0.026, 6, 5), akzent, 'lack', [0.25 + s * 0.19, 1.13, 0.36]); }
      else if (wer === 1) { fest(haut([[0, 0.035, 0.035], [0.12, 0.09, 0.09], [0.32, 0.13, 0.13], [0.46, 0.06, 0.06], [0.56, 0.055, 0.055], [0.6, 0.085, 0.085]], 12), '#c26a40', 'glatt', [0.24, 1.12, 0.34]); fest(Z(0.131, 0.131, 0.05, 12), '#3a2320', 'glatt', [0.24, 1.43, 0.34]); }
      else if (wer === 2) { t(haut([[-0.32, 0.03, 0.03], [-0.2, 0.09, 0.09], [0.05, 0.16, 0.16], [0.2, 0.13, 0.13], [0.3, 0.055, 0.055], [0.44, 0.07, 0.07]], 12, 'z'), '#c26a40', 'glatt', undefined, [-0.17, 1.56, -0.02], [0.2, 0, 0]); }
      else { links(T(0.3, 0.016, 18), '#b07a2c', 'lack', [-0.42, 0.62, 0.1], [0, H, 0]); fest(Z(0.01, 0.01, 0.4, 5), '#a87b4f', 'holz', [0.25, 1.12, 0.42], [1.1, 0, 0]); }
    } else if (e === 0) {
      if (wer === 0) { // Hausierer mit Kiepe und Wanderstab
        t(haut([[0.86, 0.13, 0.09, 0, -0.22], [1.35, 0.19, 0.13, 0, -0.26], [1.5, 0.2, 0.14, 0, -0.27]], 12, 'y', 3), '#b58a4c', 'fell'); for (let i = 0; i < 4; i++) kugel(0.075, ['#d8c79f', '#c9402e', '#e2ad3b', '#7a9a4a'][i]!, -0.11 + i * 0.075, 1.54, -0.27 + (i % 2) * 0.05, [1, 1, 1], 'stoff'); fest(Z(0.018, 0.022, 1.75, 6), '#7a5a38', 'rinde', [0.27, 0.88, 0.36], [-0.05, 0, 0]);
      } else if (wer === 1) { korb('#b58a4c', 0.62, ['#c98f4a', '#d9a45a', '#c98f4a', '#7a9a4a']); fest(haut([[0, 0.05, 0.05], [0.05, 0.11, 0.11], [0.2, 0.1, 0.1], [0.27, 0.05, 0.05], [0.31, 0.06, 0.06]], 10), '#a5654a', 'glatt', [0.24, 1.08, 0.36]); }
      else if (wer === 2) { t(haut([[-0.3, 0.13, 0.12], [0, 0.19, 0.16], [0.28, 0.15, 0.13], [0.36, 0.05, 0.05], [0.42, 0.08, 0.07]], 12, 'z'), '#d3c098', 'stoff', undefined, [-0.17, 1.56, -0.12], [0.35, 0, 0]); }
      else { links(T(0.36, 0.022, 20), '#a87b4f', 'holz', [-0.42, 0.62, 0.1], [0, H, 0]); }
    } else if (e === 1) {
      if (wer === 0) { stock('#2b2019', '#e2ad3b'); links(K(0.03, 0.26, 0.36), '#7a4a2a', 'fell', [-0.27, 0.62, 0]); }
      else if (wer === 1) { schirm('#f7e2e6', '#e9a8b8', 2.2, 0.62); links(Z(0.075, 0.055, 0.14, 9), '#c98a9a', 'stoff', [-0.27, 0.66, 0]); }
      else if (wer === 2) { fest(K(0.5, 0.03, 0.4), '#a87b4f', 'holz', [0.12, 1.12, 0.46]); for (let i = 0; i < 6; i++) fest(new THREE.SphereGeometry(0.075, 8, 6), ['#d9a45a', '#c98f4a'][i % 2]!, 'stoff', [-0.04 + (i % 3) * 0.16, 1.18, 0.37 + Math.floor(i / 3) * 0.17], [0, i, 0], [1.25, 0.7, 0.9]); h([[1, 0.16, 0.13], [0.84, 0.18, 0.155], [0.58, 0.19, 0.17]], '#f7f2e4', 'stoff', undefined, 14, 0.06); }
      else { fest(Z(0.018, 0.018, 1.25, 6), '#a87b4f', 'holz', [0.12, 0.72, 0.25], [0.75, 0, 0]); fest(haut([[-0.1, 0.05, 0.09], [0.08, 0.055, 0.08], [0.24, 0.035, 0.045]], 8, 'z'), '#8a5a34', 'fell', [0.12, 1.24, 0.66], [0.7, 0, 0]); fest(haut([[-0.1, 0.02, 0.05], [0.14, 0.02, 0.09], [0.24, 0.01, 0.03]], 6), '#f3ead4', 'fell', [0.12, 1.24, 0.56], [-0.5, 0, 0]); }
    } else if (e === 2) {
      if (wer === 0) { stock('#3a2418', '#c9d0d3'); links(haut([[0.52, 0.055, 0.17, -0.27], [0.56, 0.075, 0.19, -0.27], [0.72, 0.055, 0.18, -0.27], [0.76, 0.015, 0.14, -0.27]], 10, 'y', 4), '#5a2f1e', 'fell', [0, 0, 0]); links(T(0.05, 0.012, 8, Math.PI), '#3a2418', 'fell', [-0.27, 0.76, 0], [0, H, 0]); }
      else if (wer === 1) { schirm('#33425c', '#f4ecd9', 2.24, 0.56); links(K(0.2, 0.17, 0.26), '#d9b48a', 'glatt', [-0.28, 0.62, 0]); links(K(0.21, 0.175, 0.03), '#c9402e', 'stoff', [-0.28, 0.62, 0]); links(K(0.03, 0.175, 0.265), '#c9402e', 'stoff', [-0.28, 0.62, 0]); }
      else if (wer === 2) { // Laternenanzünder in Uniform
        fest(Z(0.014, 0.018, 2.5, 6), '#6e4a2c', 'holz', [0.27, 1.45, 0.34], [0.04, 0, 0]); fest(new THREE.SphereGeometry(0.05, 7, 6), '#ffd98a', 'leuchte', [0.27, 2.72, 0.39], [0, 0, 0], [0.8, 1.4, 0.8]); fest(T(0.05, 0.01, 8, Math.PI), '#e2ad3b', 'lack', [0.27, 2.6, 0.38]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kugel(0.014, '#e2ad3b', s * 0.06, 1 + i * 0.12, 0.134, [1, 1, 0.6], 'lack', undefined, 5); }
      else { links(K(0.06, 0.24, 0.3), '#f3ead4', 'glatt', [-0.27, 0.68, 0.02]); links(K(0.065, 0.03, 0.22), '#2b2522', 'glatt', [-0.27, 0.74, 0.02]); t(haut([[0.84, 0.13, 0.05, 0.2, -0.02], [1.02, 0.15, 0.07, 0.2, -0.02]], 10, 'y', 4), '#8a6a42', 'stoff'); t(K(0.035, 0.72, 0.012), '#8a6a42', 'stoff', undefined, [0.02, 1.2, 0.135], [0, 0, 0.55]); }
    } else if (e === 3) {
      if (wer === 0) { fest(K(0.075, 0.15, 0.012), '#17191c', 'lack', [0.25, 1.2, 0.36], [-0.7, 0, 0]); fest(K(0.063, 0.13, 0.006), '#8fd4f0', 'leuchte', [0.25, 1.205, 0.352], [-0.7, 0, 0]); links(haut([[0.5, 0.05, 0.19, -0.27], [0.74, 0.045, 0.18, -0.27]], 10, 'y', 5), '#2b2f36', 'fell', [0, 0, 0]); links(T(0.05, 0.012, 8, Math.PI), '#17191c', 'glatt', [-0.27, 0.75, 0], [0, H, 0]); h([[1.5, 0.075, 0.075], [1.46, 0.1, 0.085]], akzent, 'stoff', undefined, 12); vorn(akzent, 1.05, 1.42, 0.028, 'stoff', 0.016); }
      else if (wer === 1) { for (const [q, f] of [[0, '#e2ad3b'], [1, '#d8536a']] as const) { links(K(0.09, 0.28, 0.24), f, 'glatt', [-0.25 - q * 0.11, 0.55, q * 0.05]); links(T(0.05, 0.008, 8, Math.PI), '#f4f6f6', 'glatt', [-0.25 - q * 0.11, 0.69, q * 0.05], [0, H, 0]); } h([[1.68, 0.115, 0.122, 0, -0.01], [1.72, 0.115, 0.124, 0, -0.01]], '#2b2f36', 'glatt', undefined, 14); }
      else if (wer === 2) { for (const y of [1.02, 1.24]) h([[y, 0.176, 0.13], [y + 0.055, 0.184, 0.132]], '#f1f3c8', 'leuchte', undefined, 14); links(K(0.16, 0.18, 0.36), '#d8402f', 'lack', [-0.28, 0.62, 0]); links(K(0.03, 0.05, 0.2), '#2b2f36', 'glatt', [-0.28, 0.75, 0]); }
      else { links(haut([[-0.38, 0.015, 0.05], [-0.3, 0.015, 0.1], [0.3, 0.015, 0.1], [0.38, 0.015, 0.05]], 8, 'z', 3), '#2f7fa5', 'lack', [-0.3, 0.74, 0.02]); for (const u of [-0.24, 0.24]) for (const v of [-0.06, 0.06]) links(Z(0.03, 0.03, 0.03, 7), '#f2c83c', 'glatt', [-0.34, 0.74 + v, 0.02 + u], [0, 0, H]); }
    } else {
      if (wer === 0) { // Drohne als Begleiterin
        kugel(0.09, '#f4f6f5', -0.42, 2.02, 0.05, [1, 0.6, 1], 'lack'); kugel(0.032, akzent, -0.42, 2, 0.135, [1, 1, 0.6], lampe); for (const s of [-1, 1]) { t(T(0.06, 0.012, 9), '#33424b', 'lack', undefined, [-0.42 + s * 0.14, 2.04, 0.05], [H, 0, 0]); t(Z(0.05, 0.05, 0.005, 8), '#7fe9ec', 'glas', undefined, [-0.42 + s * 0.14, 2.04, 0.05]); } h([[1.3, 0.2, 0.05, 0, -0.1], [0.9, 0.2, 0.06, 0, -0.15], [0.55, 0.23, 0.05, 0, -0.17]], ober, 'stoff', undefined, 12, 0.06); }
      else if (wer === 1) { t(haut([[0.22, 0.13, 0.2], [0.28, 0.16, 0.23], [0.62, 0.16, 0.23], [0.66, 0.13, 0.2]], 12, 'y', 4), '#f4f6f5', 'lack', undefined, [-0.42, 0, -0.35]); t(K(0.3, 0.02, 0.44), akzent, lampe, undefined, [-0.42, 0.2, -0.35]); t(K(0.33, 0.02, 0.47), akzent, lampe, undefined, [-0.42, 0.45, -0.35]); h([[1, 0.15, 0.125], [0.8, 0.21, 0.18], [0.56, 0.27, 0.24]], unter, 'stoff', undefined, 16, 0.06); }
      else if (wer === 2) { h([[1.42, 0.2, 0.13], [1.28, 0.2, 0.135], [1.16, 0.17, 0.128]], '#ff9a5a', 'lack', undefined, 14); links(haut([[0.5, 0.07, 0.17, -0.28], [0.68, 0.07, 0.17, -0.28]], 10, 'y', 4), '#33424b', 'lack', [0, 0, 0]); links(K(0.15, 0.02, 0.3), akzent, lampe, [-0.28, 0.6, 0]); }
      else { fest(Z(0.006, 0.006, 1.1, 4), '#dfe7e8', 'glatt', [0.25, 1.65, 0.34]); fest(haut([[0, 0.02, 0.02], [0.1, 0.13, 0.13], [0.26, 0.2, 0.2], [0.42, 0.15, 0.15], [0.48, 0.03, 0.03]], 14), '#ff9ac8', 'glas', [0.25, 2.18, 0.34]); fest(T(0.21, 0.014, 16), '#ffd27a', lampe, [0.25, 2.44, 0.34], [H + 0.2, 0, 0]); }
    }
  }

  if (x.hut === false) return;
  const krempe = (r: number, y: number, f: string, kipp = 0, dick = 0.012) => t(new THREE.CylinderGeometry(r, r * 1.02, dick, 18), f, 'stoff', undefined, [0, y, -0.005], [kipp, 0, 0]);
  if (ur) {
    // Lederband mit Knochennadel im Haar, Fellmütze oder ein Kranz aus Blumen.
    if (frau) { h([[1.74, 0.122, 0.13, 0, -0.012], [1.77, 0.12, 0.128, 0, -0.012]], akzent, 'stoff', undefined, 12); for (let i = 0; i < 6; i++) kugel(0.022, ['#f2c83c', '#f6f0e4', '#d8536a'][i % 3]!, Math.sin(i * 1.05) * 0.122, 1.77, Math.cos(i * 1.05) * 0.125 - 0.01, [1, 0.8, 1], 'stoff', undefined, 5); }
    else if (wer === 0) { h([[1.73, 0.124, 0.132, 0, -0.012], [1.765, 0.122, 0.13, 0, -0.012]], '#6d4a30', 'fell', undefined, 12); t(new THREE.CylinderGeometry(0.009, 0.006, 0.26, 5), '#efe6d0', 'glatt', undefined, [0, 1.84, -0.11], [0, 0, 1.2]); kugel(0.05, haar, 0, 1.84, -0.11, [1, 0.9, 1], 'fell', undefined, 7); }
    else { h([[1.7, 0.128, 0.136, 0, -0.012], [1.8, 0.125, 0.132, 0, -0.012], [1.88, 0.08, 0.085, 0, -0.012], [1.9, 0.02, 0.02, 0, -0.012]], unter, 'fell', undefined, 12, 0.04); for (const s of wer === 3 ? [-1, 1] : []) t(new THREE.ConeGeometry(0.035, 0.09, 5), unter, 'fell', undefined, [s * 0.085, 1.91, -0.01], [0, 0, -s * 0.3]); }
  }
  if (alt && !frau) {
    if (wer === 0) for (let i = 0; i < 12; i++) { const w = (i - 5.5) * 0.44; kugel(0.026, i % 2 ? '#6d8a36' : '#87a548', Math.sin(w) * 0.115, 1.765 + (i % 2) * 0.018, Math.cos(w) * -0.12 - 0.01, [0.6, 1.5, 0.8], 'laub', undefined, 5); }
    else if (wer === 2) { krempe(0.25, 1.785, '#d9bb7a', -0.06, 0.014); h([[1.78, 0.122, 0.13, 0, -0.01], [1.87, 0.09, 0.095, 0, -0.012], [1.89, 0.03, 0.03, 0, -0.012]], '#cfae6a', 'fell', undefined, 12); }
  }
  if (e === 0) {
    if (frau) { h([[1.55, 0.085, 0.07, 0, -0.07], [1.66, 0.118, 0.112, 0, -0.03], [1.76, 0.118, 0.126, 0, -0.012], [1.83, 0.08, 0.09, 0, -0.02], [1.855, 0.03, 0.03, 0, -0.02]], akzent, 'stoff', undefined, 12); h([[1.6, 0.05, 0.035, 0, -0.13], [1.4, 0.09, 0.02, 0, -0.15]], akzent, 'stoff', undefined, 8); }
    else if (wer !== 3) { krempe(0.27, 1.78, '#c9a458', -0.08, 0.016); h([[1.78, 0.125, 0.135, 0, -0.01], [1.9, 0.11, 0.115, 0, -0.012], [1.94, 0.06, 0.06, 0, -0.012]], '#c09a4f', 'fell', undefined, 12); h([[1.785, 0.13, 0.14, 0, -0.01], [1.815, 0.128, 0.137, 0, -0.01]], '#7a3f2a', 'stoff', undefined, 12); }
    else h([[1.74, 0.118, 0.128, 0, -0.01], [1.82, 0.108, 0.115, 0, -0.012], [1.9, 0.05, 0.05, 0, -0.03]], '#8a4a2f', 'stoff', undefined, 10);
  }
  if (e === 1) {
    if (frau) { h([[1.8, 0.105, 0.115, 0, -0.02], [1.94, 0.095, 0.1, 0, -0.03], [2, 0.05, 0.05, 0, -0.03]], haar, 'fell', undefined, 12); for (const s of [-1, 1]) for (const y of [1.66, 1.58]) kugel(0.028, haar, s * 0.108, y, -0.045, [0.9, 1.1, 0.9], 'fell', undefined, 6); kugel(0.035, akzent, 0.07, 1.96, 0.05, [1.3, 0.8, 1], 'stoff', undefined, 6); }
    else { for (let i = 0; i < 3; i++) { const w = i * 2.094 + Math.PI; t(haut([[-0.17, 0.012, 0.03, 0, 0.02], [0, 0.018, 0.062, 0, 0.035], [0.17, 0.012, 0.03, 0, 0.02]], 6, 'z', 3), '#2b2522', 'stoff', undefined, [Math.cos(w) * 0.135, 1.8, Math.sin(w) * 0.135 - 0.01], [0, -w, 0]); } h([[1.79, 0.12, 0.13, 0, -0.01], [1.87, 0.105, 0.112, 0, -0.012], [1.9, 0.05, 0.05, 0, -0.012]], '#2b2522', 'stoff', undefined, 12); kugel(0.022, akzent, -0.1, 1.86, 0.09, [1, 1, 0.6], 'lack', undefined, 6); }
  }
  if (e === 2) {
    if (frau) { krempe(0.24, 1.835, '#4a3a4a', -0.12); h([[1.84, 0.11, 0.115], [1.92, 0.095, 0.1], [1.93, 0.03, 0.03]], '#4a3a4a', 'stoff', undefined, 12); for (const [q, f] of [[0, '#d8536a'], [1, '#f0c33e'], [2, '#f6f0e4']] as const) kugel(0.035, f, 0.11 - q * 0.03, 1.875, 0.05 + q * 0.03, [1, 0.8, 1], 'stoff', undefined, 6); }
    else if (wer === 0) { krempe(0.165, 1.785, '#1f1d1c'); h([[1.785, 0.115, 0.122, 0, -0.008], [2, 0.108, 0.115, 0, -0.008], [2.04, 0.118, 0.125, 0, -0.008], [2.045, 0.04, 0.04, 0, -0.008]], '#1f1d1c', 'stoff', undefined, 14); h([[1.79, 0.119, 0.126, 0, -0.008], [1.83, 0.117, 0.124, 0, -0.008]], akzent, 'stoff', undefined, 14); }
    else { h([[1.78, 0.12, 0.128, 0, -0.01], [1.83, 0.145, 0.155, 0, -0.005], [1.865, 0.06, 0.07, 0, -0.01]], wer === 3 ? '#33425c' : '#6e5a44', 'stoff', undefined, 12); if (wer === 2) t(haut([[0.06, 0.1, 0.01, 0, 1.795], [0.17, 0.075, 0.008, 0, 1.775]], 8, 'z'), '#5a4836', 'stoff'); }
  }
  if (e === 3 && wer === 3) { h([[1.75, 0.116, 0.125, 0, -0.008], [1.83, 0.095, 0.105, 0, -0.01], [1.86, 0.03, 0.03, 0, -0.01]], '#d8402f', 'stoff', undefined, 12); t(haut([[0.09, 0.09, 0.009, 0, 1.765], [0.21, 0.065, 0.008, 0, 1.75]], 8, 'z'), '#d8402f', 'stoff'); }
  if (e === 4) { t(haut([[1.65, 0.103, 0.1, 0, 0.018], [1.7, 0.104, 0.102, 0, 0.018]], 12, 'y', 3), wer === 1 ? '#ffb0d4' : '#7fe9ec', 'glas'); for (const s of [-1, 1]) kugel(0.026, akzent, s * 0.108, 1.675, 0, [0.5, 1, 1], lampe, undefined, 7); }
}

/** Leute mit Werkzeug: Beide Hände schwingen Axt oder Hacke. In der laufenden Fassung zählt der Weg als Zeit, ein Schlag dauert 2π. */
export function arbeiter(b: Bauer, e: Epoche, was: 'axt' | 'hacke' | 'netz', ph: Phase) {
  const schwung = (v: number): Gelenk => ({ y: 1.4, knie: 1.14, weite: 0.72, beugt: -0.42, takt: 1, versatz: v, ruhe: -1.72 });
  mensch(b, e, was === 'hacke' ? 2 : 0, ph, { arme: [schwung(0), schwung(0)], steht: true });
  const g: Gelenk = { ...schwung(0), knie: undefined, beugt: 0, ruhe: -2.02 };
  // Das Werkzeug hängt an der Hand: Am ruhenden Arm gebaut, dreht es sich mit ihm.
  teil(b, ph, g, new THREE.CylinderGeometry(0.018, 0.022, 1.15, 6), '#a87b4f', 'holz', [0, 0.8, 0.4], [H, 0, 0]);
  if (was === 'axt') teil(b, ph, g, haut([[-0.07, e < 0 ? 0.035 : 0.016, 0.05], [0.02, e < 0 ? 0.04 : 0.014, 0.06], [0.12, 0.004, 0.1]], 6, 'z', 3), e === -2 ? '#5f7a6c' : e === -1 ? '#c9953a' : '#b4bec2', 'lack', [0, 0.78, 0.93], [H, 0, 0]);
  else teil(b, ph, g, new THREE.BoxGeometry(0.09, 0.3, 0.025), e === -2 ? '#efe6d0' : e === -1 ? '#c9953a' : '#8d979c', 'lack', [0, 0.66, 0.95], [0.2, 0, 0]);
}
