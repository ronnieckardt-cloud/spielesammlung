import * as THREE from 'three';
import { AUGE, GELENK as G, KURZHOSE } from './anatomie';
import { Form } from './form3d';
import type { Teil } from './haut';
import { GESICHT, gesichtBild } from './gesicht3d';
import { GLATT } from './mensch3d';
import { ablaeufeBacken, skelettBauen, type AblaufName, type Pose } from './posen';
import { mitSonne, type Uni } from './stoffe3d';
import { naehen, schliessen, type Stueck } from './werkstatt';
import { DARSTELLER, EINWOHNER, GANOVEN, type Extra, type Farben, type Typ } from './typen';

/**
 * Die Leute von Weimar: aus denselben weichen Körpern wie Flo, in drei Feinheiten. Jede Bauart ist eine Gruppe von Instanzen;
 * Gehen, Reden und Sitzen liegen fertig gerechnet in einem Bild, das der Shader je Eckpunkt nachschlägt.
 */
const TEILNR: Record<Teil, number> = { kopf: 0, hand: 0, bein: 0, oben: 1, unten: 2, schuh: 3, haar: 4, hut: 5, ruck: 6 };
const FEIN: Record<Teil, number> = { kopf: 0.0135, hand: 0.0185, oben: 0.031, unten: 0.033, bein: 0.03, schuh: 0.024, haar: 0.021, hut: 0.018, ruck: 0.034 };
const teileVon = (t: Typ): Teil[] => ['kopf', 'hand', 'oben', 'schuh', ...(t.leib.oben === 'kleid' ? [] : ['unten' as const]), ...(KURZHOSE.has(t.leib.unten) || t.leib.oben === 'kleid' ? ['bein' as const] : []), ...(t.leib.haar === 'glatze' ? [] : ['haar' as const]), ...(t.hut ? ['hut' as const] : []), ...(t.ruck ? ['ruck' as const] : [])];
const wuensche = (t: Typ) => ({ ...(t.hut ? { hut: t.hut } : {}), ruck: !!t.ruck, hoch: false });

// --- Kleinigkeiten ---
const [HAND_L, HAND_R, KOPF, BRUST, HUEFTE] = [9, 19, 4, 2, 0];
/** Mitte der Hand in Ruhehaltung (Arme 45 Grad abgespreizt). */
const handOrt = (s: number): [number, number, number] => { const u = G.oberarm + G.unterarm + 0.07; return [s * (G.schulterX + u * Math.SQRT1_2), G.schulterY - u * Math.SQRT1_2, 0.01]; };
function extrasBauen(t: Typ, augeR: number = AUGE.r): { g: THREE.BufferGeometry; knochen: number; gibt?: [number, number, number][] }[] {
  const erg: { g: THREE.BufferGeometry; knochen: number }[] = [];
  const an = (knochen: number, bau: (f: Form) => void) => { const f = new Form(); bau(f); erg.push({ g: f.fertig(), knochen }); };
  // Augäpfel: die einzige Kleinigkeit, die jeder hat.
  an(KOPF, (f) => { f.marke = 8; for (const s of [-1, 1]) f.rein(new THREE.SphereGeometry(augeR * 0.975, 14, 10), '#ffffff', [s * AUGE.x, AUGE.y, AUGE.z]); });
  for (const e of t.extras ?? []) extra(e, an, t.farben[0]!);
  return erg;
}
function extra(e: Extra, an: (k: number, bau: (f: Form) => void) => void, c: Farben) {
  const [hl, hr] = [handOrt(1), handOrt(-1)];
  // In der Ruhehaltung zeigt der Unterarm schräg nach unten außen; was in der Hand steckt, wird mitgedreht.
  const inHand = (s: number): [number, number, number] => [0, 0, (s * Math.PI) / 4];
  switch (e) {
    case 'brille': an(KOPF, (f) => { for (const s of [-1, 1]) f.rein(new THREE.TorusGeometry(0.0205, 0.0018, 5, 18), '#3a2a1c', [s * 0.0325, 1.686, 0.0985]).rein(new THREE.CylinderGeometry(0.0014, 0.0014, 0.09, 5), '#3a2a1c', [s * 0.066, 1.69, 0.056], [Math.PI / 2, 0, s * 0.22]); f.rein(new THREE.CylinderGeometry(0.0016, 0.0016, 0.026, 5), '#3a2a1c', [0, 1.691, 0.1005], [0, 0, Math.PI / 2]); }); break;
    case 'schleife': an(KOPF, (f) => { for (const s of [-1, 1]) f.rein(new THREE.SphereGeometry(0.03, 8, 6), '#15151a', [s * 0.03, 1.6, -0.118], [0, 0, s * 0.4], [1.2, 0.6, 0.35]); f.kugel(0.013, '#15151a', [0, 1.6, -0.125], [1, 1, 1], [0, 0, 0], 8); for (const s of [-1, 1]) f.kasten(s * 0.014, 1.545, -0.122, 0.018, 0.1, 0.006, '#15151a'); }); break;
    case 'stock': an(HAND_R, (f) => { const [x, y, z] = hr; const d = -Math.PI / 4; f.rein(new THREE.CylinderGeometry(0.009, 0.007, 0.86, 7).translate(0, -0.36, 0), '#4a2c18', [x, y, z], [0, 0, d]).kugel(0.02, '#d9b45a', [x - 0.05, y + 0.05, z], [1, 1, 1], [0, 0, 0], 8); }); break;
    case 'buch': an(HAND_L, (f) => { const [x, y, z] = hl; f.rein(new THREE.BoxGeometry(0.03, 0.2, 0.15), '#6e2a22', [x + 0.02, y, z], inHand(1)).rein(new THREE.BoxGeometry(0.022, 0.19, 0.152), '#efe6cf', [x + 0.02, y, z + 0.004], inHand(1)); }); break;
    case 'zange': an(HAND_R, (f) => { const [x, y, z] = hr; for (const s of [-1, 1]) f.rein(new THREE.BoxGeometry(0.012, 0.012, 0.34).translate(0, 0, 0.17), '#a8b0b4', [x + s * 0.012, y, z], [0, s * 0.05, 0]); f.rein(new THREE.CapsuleGeometry(0.014, 0.12, 3, 7), '#9a5426', [x, y, z + 0.34], [0, 0, 1.2]); }); break;
    case 'eis': an(HAND_R, (f) => { const [x, y, z] = hr; f.rein(new THREE.ConeGeometry(0.026, 0.12, 9), '#d59a55', [x, y + 0.02, z + 0.05], [Math.PI - 0.5, 0, 0]).kugel(0.034, '#f6ead0', [x, y + 0.075, z + 0.02], [1, 0.95, 1], [0, 0, 0], 9).kugel(0.03, '#e88aa2', [x + 0.01, y + 0.112, z + 0.004], [1, 0.95, 1], [0, 0, 0], 9); }); break;
    case 'faecher': an(HAND_R, (f) => { const [x, y, z] = hr; for (let i = 0; i < 9; i++) f.rein(new THREE.BoxGeometry(0.02, 0.2, 0.003).translate(0, 0.1, 0), i % 2 ? '#efe0b8' : '#c98a9e', [x, y, z + 0.03], [0.5, 0, (i - 4) * 0.17]); }); break;
    case 'perlen': an(BRUST, (f) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; f.rein(new THREE.IcosahedronGeometry(0.0075, 1), '#fbf6ea', [Math.sin(a) * 0.072, 1.47 + Math.cos(a) * -0.018 - Math.max(0, Math.cos(a)) * 0.022, Math.cos(a) * 0.075 - 0.004]); } }); an(KOPF, (f) => { f.rein(new THREE.SphereGeometry(0.075, 14, 10), c.haar, [0, 1.79, -0.035], [-0.3, 0, 0], [0.95, 1.05, 0.95]); for (let i = 0; i < 3; i++) f.rein(new THREE.SphereGeometry(0.02, 7, 5), '#f4e7c4', [-0.05, 1.82 + i * 0.03, -0.02 - i * 0.02], [0.4, 0, 0.5], [0.4, 2, 0.8]); for (const s of [-1, 1]) f.rein(new THREE.CylinderGeometry(0.014, 0.016, 0.07, 7), c.haar, [s * 0.078, 1.62, -0.015]); }); break;
    case 'rockweit': an(HUEFTE, (f) => { const p = [[0.13, 1.06], [0.2, 1.0], [0.34, 0.86], [0.41, 0.62], [0.45, 0.34], [0.48, 0.06], [0.485, 0.02], [0.44, 0.03]].reverse().map(([r, y]) => new THREE.Vector2(r, y)); const g = new THREE.LatheGeometry(p, 36); const a = g.attributes['position']!; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]; const w = Math.atan2(z, x); const k = 1 + 0.045 * Math.sin(w * 13) * Math.min(1, (1.02 - y) * 1.6); a.setXYZ(i, x * k * 1.12, y, z * k * 0.9); } g.computeVertexNormals(); f.marke = 9; f.rein(g, '#ffffff'); }); break;
    case 'noten': an(HAND_L, (f) => { const [x, y, z] = hl; f.rein(new THREE.BoxGeometry(0.006, 0.26, 0.2), '#f3ecd8', [x + 0.02, y, z + 0.03], inHand(1)); for (let i = 0; i < 5; i++) f.rein(new THREE.BoxGeometry(0.008, 0.006, 0.16), '#4a4038', [x + 0.02 + (i - 2) * 0.03, y + (i - 2) * 0.03, z + 0.03], inHand(1)); }); break;
    case 'handtasche': an(HAND_L, (f) => { const [x, y, z] = hl; const k = '#5a3324'; f.rein(new THREE.BoxGeometry(0.09, 0.17, 0.25), k, [x + 0.1, y - 0.1, z], inHand(1)).rein(new THREE.TorusGeometry(0.07, 0.007, 5, 14, Math.PI), k, [x + 0.03, y - 0.03, z], [0, Math.PI / 2, 0]); }); break;
    case 'kopftuch': an(KOPF, (f) => { f.rein(new THREE.SphereGeometry(0.108, 18, 10, 0, 6.3, 0, 1.55), '#f4efe2', [0, 1.725, -0.014], [-0.32, 0, 0], [0.9, 1, 1.02]); f.kugel(0.02, '#f4efe2', [0, 1.68, -0.125], [1.6, 0.8, 0.8], [0, 0, 0], 8); }); break;
    case 'handy': an(HAND_R, (f) => { const [x, y, z] = hr; f.rein(new THREE.BoxGeometry(0.008, 0.145, 0.07), '#15161a', [x + 0.02, y, z + 0.045], inHand(-1)); }); break;
    case 'schluessel': an(HUEFTE, (f) => { f.rein(new THREE.TorusGeometry(0.035, 0.005, 5, 14), '#c9a24a', [0.17, 0.87, 0.08], [0, 1.1, 0]); for (let i = 0; i < 4; i++) f.kasten(0.172 + i * 0.004, 0.8 - (i % 2) * 0.02, 0.07 + i * 0.01, 0.008, 0.09, 0.012, '#c9a24a'); }); break;
    case 'zylinder': an(KOPF, (f) => { f.rolle(0.098, 0.09, 0.15, '#17181c', [0, 1.85, -0.015], [-0.08, 0, 0], 18).rolle(0.152, 0.152, 0.012, '#17181c', [0, 1.775, -0.012], [-0.08, 0, 0], 22).rolle(0.0925, 0.0915, 0.025, '#7a2f3a', [0, 1.795, -0.013], [-0.08, 0, 0], 18); }); break;
    case 'goldkette': an(BRUST, (f) => { for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; const v = Math.max(0, Math.cos(a)); f.rein(new THREE.TorusGeometry(0.0085, 0.0034, 5, 9), '#f0bd3a', [Math.sin(a) * (0.078 + v * 0.012), 1.475 - v * v * 0.13, Math.cos(a) * 0.085 + v * 0.05 - 0.006], [i % 2 ? 0 : 1.57, a, 0.5]); } }); break;
    case 'bauchtasche': an(HUEFTE, (f) => { f.rein(new THREE.TorusGeometry(0.168, 0.012, 6, 28), '#17181b', [0, 1.0, 0.004], [Math.PI / 2, 0, 0], [1.03, 0.84, 1.6]).rein(new THREE.CapsuleGeometry(0.052, 0.13, 5, 12), '#22242a', [0.02, 0.985, 0.158], [0, 0, Math.PI / 2], [1.05, 1, 0.62]).kasten(0.02, 1.002, 0.194, 0.15, 0.006, 0.006, '#d8dcd8'); }); break;
    case 'iro': an(KOPF, (f) => { for (let i = 0; i < 11; i++) { const a = -0.62 + i * 0.235; const [y, z] = [1.708 + Math.cos(a) * 0.1, -0.012 - Math.sin(a) * 0.105]; f.marke = 9.5; f.rein(new THREE.ConeGeometry(0.017, 0.13 - Math.abs(i - 4) * 0.005, 6).translate(0, 0.055, 0), '#ffffff', [0, y, z], [-a, 0, 0], [0.62, 1, 1.5]); } f.marke = 0; }); an(BRUST, (f) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.rein(new THREE.ConeGeometry(0.008, 0.02, 6), '#d8dcd8', [s * (0.1 + i * 0.022), 1.488 - i * 0.008, 0.012]); }); break;
    case 'gehoerschutz': an(KOPF, (f) => { f.rein(new THREE.TorusGeometry(0.112, 0.0085, 8, 26, Math.PI), '#26282c', [0, 1.69, -0.012], [-0.08, 0, 0], [0.86, 1.14, 1.5]); for (const s of [-1, 1]) f.rein(new THREE.CylinderGeometry(0.036, 0.04, 0.034, 18), '#f2b51e', [s * 0.098, 1.672, -0.008], [0, 0, Math.PI / 2], [1.15, 1, 1]).rein(new THREE.TorusGeometry(0.034, 0.011, 8, 18), '#26282c', [s * 0.082, 1.672, -0.008], [0, Math.PI / 2, 0], [1, 1.15, 1]); }); break;
    case 'farbschuerze':
      an(BRUST, (f) => { f.rein(new THREE.CylinderGeometry(0.15, 0.168, 0.4, 16, 3, true, -0.85, 1.7), '#7a6a58', [0, 1.2, 0.012], [0, 0, 0], [1, 1, 0.92]); for (const s of [-1, 1]) f.haut([[s * 0.1, 1.38, 0.115], [s * 0.095, 1.49, 0.03], [s * 0.07, 1.47, -0.08]], [[0.014, 0.006, 0.006], [0.014, 0.006, 0.006], [0.014, 0.006, 0.006]], '#7a6a58', 6); ['#e8307a', '#22b8d8', '#ffd22a', '#58b04a', '#e8703a', '#22b8d8', '#e8307a'].forEach((c, i) => { const w = -0.6 + ((i * 5) % 7) * 0.2; f.kugel(0.017 + (i % 3) * 0.006, c, [Math.sin(w) * 0.163, 1.04 + i * 0.048, Math.cos(w) * 0.15 + 0.014], [1.2, 1, 0.25], [0, w, 0], 10); }); });
      an(HUEFTE, (f) => { f.rein(new THREE.CylinderGeometry(0.17, 0.215, 0.36, 16, 2, true, -0.95, 1.9), '#7a6a58', [0, 0.83, 0.012], [0, 0, 0], [1, 1, 0.92]); ['#ffd22a', '#e8307a', '#22b8d8', '#58b04a'].forEach((c, i) => { const w = -0.5 + i * 0.33; f.kugel(0.02 + (i % 2) * 0.008, c, [Math.sin(w) * 0.2, 0.72 + ((i * 3) % 4) * 0.06, Math.cos(w) * 0.182 + 0.014], [1.2, 1, 0.25], [0, w, 0], 10); }); });
      an(KOPF, (f) => { f.kugel(0.125, '#b0452e', [0.018, 1.775, -0.014], [1, 0.42, 1.04], [-0.1, 0, -0.16], 22).rolle(0.007, 0.009, 0.03, '#b0452e', [0.028, 1.835, -0.016], [0, 0, -0.16], 8).rein(new THREE.TorusGeometry(0.099, 0.0075, 6, 26), '#2a2c30', [0, 1.742, -0.01], [Math.PI / 2 - 0.12, 0, 0], [0.88, 1.02, 1.2]); for (const s of [-1, 1]) f.rein(new THREE.TorusGeometry(0.026, 0.007, 8, 18), '#22b8d8', [s * 0.032, 1.755, 0.092], [-0.25, s * 0.25, 0]).kugel(0.024, '#17232a', [s * 0.032, 1.755, 0.09], [1, 1, 0.3], [-0.25, s * 0.25, 0], 12); }); break;
    case 'larve': an(KOPF, (f) => { f.rein(new THREE.SphereGeometry(0.1, 26, 18, 0, 6.3, 0, 3.15), '#f4f1ea', [0, 1.655, 0.034], [-0.04, 0, 0], [0.8, 1.16, 0.78]); for (const s of [-1, 1]) f.kugel(0.019, '#17151c', [s * 0.031, 1.683, 0.1], [1.25, 0.62, 0.55], [0, 0, s * -0.18], 12).kugel(0.014, '#c98f2e', [s * 0.046, 1.635, 0.092], [0.75, 1.3, 0.35], [0, s * 0.5, 0], 10); f.kugel(0.016, '#e6e1d6', [0, 1.654, 0.114], [0.7, 1.5, 0.8], [0, 0, 0], 10).kasten(0, 1.609, 0.104, 0.036, 0.0045, 0.008, '#17151c'); }); break;
    case 'maske': break; // liegt als Stoff auf dem Gesicht, siehe `verbinden` und der Shader
    case 'werkzeug': an(HUEFTE, (f) => { f.rein(new THREE.TorusGeometry(0.17, 0.014, 6, 24), '#5a3b22', [0, 0.95, 0], [Math.PI / 2, 0, 0], [1, 0.76, 1.6]).kasten(0.17, 0.87, 0.02, 0.05, 0.15, 0.1, '#6b4628').kasten(0.185, 0.93, 0.02, 0.02, 0.2, 0.02, '#c8452e').kasten(-0.17, 0.87, 0.02, 0.05, 0.13, 0.1, '#6b4628'); }); break;
  }
}

/** Hosen brauchen auch grob ein feineres Netz: Sonst wachsen die Beine zusammen, und aus zehn Metern trägt jeder einen Rock. */
const bestellen = (t: Typ, faktor: number) => naehen({ leib: t.leib, o: wuensche(t), teile: teileVon(t).map((q) => [q, FEIN[q] * (q === 'bein' ? Math.min(faktor, 1.45) : q === 'unten' ? (faktor > 2 ? 1.7 : faktor < 1 ? 0.6 : 0.95) : q === 'hut' && faktor < 1 ? faktor * 0.7 : (q === 'haar' || q === 'ruck') && faktor < 1 ? faktor * (q === 'ruck' ? 0.7 : 0.8) : faktor)]) });
/** Bestellt die groben Fassungen aller Leute, bevor es die Stadt überhaupt gibt: Sie werden nebenher fertig. */
const vorrat = new Map<string, Promise<[Stueck[], Stueck[]]>>();
const benanntIst = (t: Typ) => !EINWOHNER.includes(t);
const alleTypen = (): Typ[] => [...EINWOHNER, ...Object.values(DARSTELLER), ...Object.values(GANOVEN)];
export function leuteBestellen() { for (const t of alleTypen()) if (!vorrat.has(t.id)) vorrat.set(t.id, Promise.all([bestellen(t, 1.65), bestellen(t, benanntIst(t) ? 2.6 : 3)])); }

/** Weiter als so viele Meter bewegt sich in keinem Gesicht ein Punkt. */
const MIMIKWEG = 0.04;
/** Fügt alle Teile zu einem Körper. `teil` sagt dem Shader, was er malt. */
function verbinden(t: Typ, teile: readonly Stueck[], mitExtras: boolean): THREE.BufferGeometry {
  const ex = extrasBauen(t, teile.find((q) => q.gesicht)?.gesicht!.augeR).slice(0, mitExtras ? undefined : 0);
  // Kleinigkeiten, die man auch von weitem sieht, bleiben immer dran.
  const immer = mitExtras ? [] : extrasBauen({ ...t, extras: (t.extras ?? []).filter((e) => ['rockweit', 'zylinder', 'kopftuch', 'perlen', 'handtasche'].includes(e)) }).slice(1);
  const alleEx = [...ex, ...immer];
  const [v, n] = [teile.reduce((q, s) => q + s.ort.length / 3, 0) + alleEx.reduce((q, s) => q + s.g.attributes['position']!.count, 0), teile.reduce((q, s) => q + s.index.length, 0) + alleEx.reduce((q, s) => q + s.g.attributes['position']!.count, 0)];
  const [ort, nor, si, sw, ecke, teil, farb, idx] = [new Float32Array(v * 3), new Int8Array(v * 3), new Uint8Array(v * 4), new Uint8Array(v * 4), new Uint8Array(v), new Uint8Array(v), new Uint8Array(v * 3).fill(255), new Uint32Array(n)];
  const [bildOrt, mimik] = [new Float32Array(v * 2).fill(GLATT), new Int16Array(v * 3)];
  let [a, b] = [0, 0];
  const k = t.kopf ?? 1;
  const kopfmass = (i: number) => { if (k === 1) return; const y = ort[i * 3 + 1]!; const w = Math.max(0, Math.min(1, (y - 1.49) / 0.09)); const s = 1 + (k - 1) * w; ort[i * 3] = ort[i * 3]! * s; ort[i * 3 + 1] = 1.565 + (y - 1.565) * s; ort[i * 3 + 2] = ort[i * 3 + 2]! * s; };
  for (const s of teile) {
    const z = s.ort.length / 3;
    if (s.gesicht) { bildOrt.set(s.gesicht.uv, a * 2); const q = s.gesicht.mimik[0]!; for (let i = 0; i < z * 3; i++) mimik[a * 3 + i] = Math.max(-32767, Math.min(32767, (q[i]! / MIMIKWEG) * 32767)); }
    ort.set(s.ort, a * 3); si.set(s.si, a * 4);
    for (let i = 0; i < z * 3; i++) nor[a * 3 + i] = Math.round(s.normale[i]! * 127);
    for (let i = 0; i < z * 4; i++) sw[a * 4 + i] = Math.round(s.sw[i]! * 255);
    for (let i = 0; i < z; i++) { ecke[a + i] = Math.round(s.ao[i]! * 255); teil[a + i] = TEILNR[s.teil]; if (s.teil === 'kopf' || s.teil === 'haar' || s.teil === 'hut') kopfmass(a + i); }
    for (let i = 0; i < s.index.length; i++) idx[b + i] = s.index[i]! + a;
    // Das Tuch der Vermummten: Das untere Gesicht wird ein paar Millimeter dicker, der Shader malt es als Stoff.
    if (s.teil === 'kopf' && t.extras?.includes('maske')) for (let i = 0; i < z; i++) { const y = s.ort[i * 3 + 1]!; const w = Math.max(0, Math.min(1, (1.674 - y) / 0.006)) * Math.max(0, Math.min(1, (y - 1.54) / 0.02)); for (let k2 = 0; k2 < 3; k2++) { ort[(a + i) * 3 + k2] = ort[(a + i) * 3 + k2]! + s.normale[i * 3 + k2]! * 0.0045 * w; mimik[(a + i) * 3 + k2] = Math.round(mimik[(a + i) * 3 + k2]! * (y < 1.66 ? 0.35 : 1)); } }
    a += z; b += s.index.length;
  }
  const farbe = new THREE.Color();
  for (const { g, knochen } of alleEx) {
    const [p, m, c, mk] = [g.attributes['position']!, g.attributes['normal']!, g.attributes['color']!, g.attributes['marke']!];
    for (let i = 0; i < p.count; i++) { ort.set([p.getX(i), p.getY(i), p.getZ(i)], (a + i) * 3); nor.set([m.getX(i) * 127, m.getY(i) * 127, m.getZ(i) * 127], (a + i) * 3); si[(a + i) * 4] = knochen; sw[(a + i) * 4] = 255; ecke[a + i] = 235; const q = mk.getX(i); if (q === 8) { bildOrt[(a + i) * 2] = Math.abs(p.getX(i)) - AUGE.x; bildOrt[(a + i) * 2 + 1] = p.getY(i) - AUGE.y; } teil[a + i] = q >= 8 ? q : 7; farbe.setRGB(c.getX(i), c.getY(i), c.getZ(i)); farb.set([Math.sqrt(farbe.r) * 255, Math.sqrt(farbe.g) * 255, Math.sqrt(farbe.b) * 255], (a + i) * 3); if (knochen === KOPF) kopfmass(a + i); idx[b + i] = a + i; }
    a += p.count; b += p.count; g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(ort, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  g.setAttribute('kn', new THREE.BufferAttribute(si, 4)); g.setAttribute('kg', new THREE.BufferAttribute(sw, 4, true));
  g.setAttribute('ecke', new THREE.BufferAttribute(ecke, 1, true)); g.setAttribute('teil', new THREE.BufferAttribute(teil, 1)); g.setAttribute('farb', new THREE.BufferAttribute(farb, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(bildOrt, 2)); g.setAttribute('mimik', new THREE.BufferAttribute(mimik, 3, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}


const HAUTNETZ = /* glsl */ `
attribute vec4 kn, kg, anim; uniform highp sampler2D uKn;
vec4 kz(float b, int r, float z){ return texelFetch(uKn, ivec2(int(b + .5) * 3 + r, int(z + .5)), 0); }
void haeuten(inout vec3 p, inout vec3 n){ float f0 = floor(anim.z), w = anim.z - f0; float a = anim.x + mod(f0, anim.y), b = anim.x + mod(f0 + 1., anim.y); vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
  for (int i = 0; i < 4; i++) { float g = kg[i]; if (g < .004) continue; float k = kn[i]; r0 += g * mix(kz(k, 0, a), kz(k, 0, b), w); r1 += g * mix(kz(k, 1, a), kz(k, 1, b), w); r2 += g * mix(kz(k, 2, a), kz(k, 2, b), w); }
  vec4 q = vec4(p, 1.); p = vec3(dot(r0, q), dot(r1, q), dot(r2, q)); n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); }`;

export function leuteBauen(szene: THREE.Scene, u: Uni) {
  const { bild, ab } = ablaeufeBacken();
  const alle = alleTypen();
  leuteBestellen();
  // --- Farbtafel: je Person eine Zeile ---
  const zeilen: Farben[] = []; const kost: number[] = []; const ersteZeile = new Map<string, number>();
  for (const t of alle) { ersteZeile.set(t.id, zeilen.length); for (const f of t.farben) { zeilen.push(f); kost.push(t.kost); } }
  const tafel = new Uint8Array(8 * zeilen.length * 4);
  const c = new THREE.Color();
  zeilen.forEach((f, y) => [f.haut, f.oben, f.unten, f.schuh, f.haar, f.hut, f.ruck, f.zwei].forEach((h, x) => { c.set(h); const s = c.getHex(THREE.SRGBColorSpace); tafel.set([s >> 16, (s >> 8) & 255, s & 255, x === 0 ? kost[y]! * 16 : x === 1 ? f.muster * 16 : 255], (y * 8 + x) * 4); }));
  const palette = new THREE.DataTexture(tafel, 8, zeilen.length, THREE.RGBAFormat); palette.colorSpace = THREE.SRGBColorSpace; palette.needsUpdate = true;

  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.45 });
  const eigen = { uKn: { value: bild }, uPal: { value: palette }, uZeit: u.uZeit, uNass: u.uNass, uGes: { value: gesichtBild() } };
  stoff.customProgramCacheKey = () => 'leapleute';
  stoff.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, eigen);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HAUTNETZ}\nattribute float ecke, teil; attribute vec3 farb, mimik; uniform sampler2D uPal; uniform float uZeit; varying vec2 vG; varying vec3 vR, vF, vZ, vO; varying float vE; flat varying float vT, vK, vMu;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; vec3 hp = position; vG = uv;
  // Lidschlag und Reden: dieselbe Verschiebung, oben die Lider, unten der Mund. Jeder blinzelt zu seiner Zeit.
  if (teil < .5 && position.y > 1.5) { float ich = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .71 + anim.w * 1.7; if (position.y > 1.66) { float lid = fract(uZeit / 3.9 + ich * .13); hp += mimik * ${MIMIKWEG.toFixed(3)} * smoothstep(0., .018, lid) * smoothstep(.05, .03, lid); } else if (fract(anim.w + .05) > .2) hp += mimik * ${MIMIKWEG.toFixed(3)} * max(0., sin(uZeit * 17. + ich) * .5 + sin(uZeit * 10.3 + ich * 2.) * .4 + .25); }
  haeuten(hp, objectNormal);`)
      .replace('#include <begin_vertex>', `vec3 transformed = hp; vR = position; vE = ecke; vT = teil; int zl = int(anim.w + .5); int sp = teil > 9.25 ? 4 : teil < 6.5 ? int(teil + .5) : teil > 8.5 ? 1 : 7; vec4 ha = texelFetch(uPal, ivec2(0, zl), 0); vF = texelFetch(uPal, ivec2(sp, zl), 0).rgb; if (teil > 6.5 && teil < 8.5) vF = farb * farb; vZ = texelFetch(uPal, ivec2(7, zl), 0).rgb; vO = texelFetch(uPal, ivec2(4, zl), 0).rgb; vK = floor(ha.a * 255. / 16. + .5); vMu = floor(texelFetch(uPal, ivec2(1, zl), 0).a * 255. / 16. + .5);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vG; varying vec3 vR, vF, vZ, vO; varying float vE; flat varying float vT, vK, vMu; uniform float uNass; uniform sampler2D uGes; float gRau;
${GESICHT}
float hh(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float hn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hh(i), hh(i+vec3(1,0,0)), f.x), mix(hh(i+vec3(0,1,0)), hh(i+vec3(1,1,0)), f.x), f.y), mix(mix(hh(i+vec3(0,0,1)), hh(i+vec3(1,0,1)), f.x), mix(hh(i+vec3(0,1,1)), hh(i+vec3(1,1,1)), f.x), f.y), f.z); }
float armU(vec3 p){ return (abs(p.x) - .178) * .70711 - (p.y - 1.45) * .70711; }`)
      .replace('#include <color_fragment>', /* glsl */ `
vec3 fg = vF; gRau = .88; float weit = length(vViewPosition); float nah = 1. - smoothstep(4., 14., weit); float x = abs(vR.x), y = vR.y, z = vR.z; float am = armU(vR); bool arm = am > .06 && x > .2;
if (vT < .5) {
  // Kopf nach der Hautzeichnung, dazu Röte. Hände und Beine nur mit etwas Leben.
  vec3 p = vR - vec3(0., 1.688, .004); float vorn = smoothstep(.03, .06, p.z); gRau = .52; fg *= mix(vec3(1.), vec3(.84, .72, .64), smoothstep(.2, .65, fg.g)); float relief; vec3 ton = fg; float zahn = gesicht(fg, gRau, relief, vG, vO * .5); fg = mix(fg, ton, smoothstep(1.555, 1.5, y));
  if (zahn < .5) { fg *= .94 + .08 * hn(vR * 95.); float ro = .3 * exp(-(pow((x - .042) / .017, 2.) + pow((p.y + .03) / .016, 2.))) + .2 * exp(-(x*x / .00016 + pow((p.y + .031) / .011, 2.))); fg = mix(fg, fg * vec3(1.06, .76, .72), clamp(ro * vorn, 0., 1.)); }
  float tuch = vK > 9.5 && y > 1.535 ? smoothstep(1.6725, 1.6705, y - x * .1 + .004 * sin(vR.x * 40.)) * step(x, .072) : 0.; if (tuch > 0.) { fg = mix(fg, vec3(.016, .017, .02) * (.7 + .6 * hn(vR * vec3(60., 240., 60.))), tuch); gRau = mix(gRau, .95, tuch); }
  float an = smoothstep(.0, .012, p.y - (.066 - x * .25)) + smoothstep(.012, -.004, p.z) * smoothstep(-.05, -.03, p.y) * step(x, .0735); fg = mix(fg, vO * .6, clamp(an, 0., 1.) * .8 * step(-.06, p.y) * step(vG.x, 1.2));
  fg *= mix(vec3(.5, .26, .2), vec3(1.), pow(vE, .8));
} else if (vT < 1.5 || vT > 8.5) {
  // Oberteil: Stoff, Muster, Kostüm
  if (vMu > .5 && vMu < 1.5) fg = mix(fg, vZ, step(.5, fract(y * 17. + (arm ? am * 9. : 0.)))); else if (vMu > 1.5 && vMu < 2.5) { vec2 k = fract(vec2(vR.x, y) * 13.); fg = mix(fg, vZ, .45 * step(.62, k.x) + .45 * step(.62, k.y)); } else if (vMu > 2.5) fg = mix(fg, vZ, step(length(vec2(vR.x, y - 1.27)), .07) * step(.05, z));
  if (vK < .5 && !arm) fg = mix(fg, fg * .55, smoothstep(.006, .003, x) * step(.04, z) * step(vMu, 2.5) * .6);
  float gold = 0.;
  if (vK == 1. || vK == 2. || vK == 4.) {
    // Offener Rock, darunter Weste und Jabot
    float w = (vK == 2. ? mix(.03, .11, smoothstep(1.0, 1.42, y)) : mix(.03, .082, smoothstep(.9, 1.4, y))) ; bool offen = x < w && z > .02 && !arm; vec3 weste = vK == 1. ? vZ : vK == 2. ? mix(vec3(.62,.55,.4), vec3(.3,.12,.09), step(.5, fract(vR.x * 60.))) : vec3(.06); if (offen) { fg = weste * (.8 + .3 * hn(vR * 60.)); float hemd = smoothstep(vK == 2. ? 1.3 : 1.36, vK == 2. ? 1.33 : 1.39, y); if (vK == 4.) hemd = smoothstep(1.12 + x * 3., 1.14 + x * 3., y); fg = mix(fg, vec3(.62,.6,.54) * (.8 + .25 * sin(y * 190. + sin(vR.x * 90.) * 2.)), hemd); fg = mix(fg, vec3(.85,.62,.2), step(x, .008) * step(fract(y * 21.), .32) * (1. - hemd)); if (y < .93) fg = vec3(.03); }
    if (vK == 1.) { gold = max(smoothstep(.007, .003, abs(x - w - .006)) * step(.02, z), smoothstep(.006, .002, abs(am - .452))) * (arm || x < .12 ? 1. : 0.); if (arm && am > .455) fg = vZ; if (!arm && z > .02 && x > w + .012 && x < w + .034 && fract(y * 14.) < .3) gold = 1.; } if (arm && am > .5) fg = vec3(.64,.62,.56); fg = mix(fg, vec3(.8,.56,.18), gold);
    if (vK == 4. && x > .1 && x < .13 && y > 1.2 && y < 1.34 && z > .05) fg = mix(fg, vec3(.7,.5,.15), step(.5, hn(vR * 90.)));
  } else if (vK == 3.) { float br = smoothstep(.55, .62, hn(vR * vec3(26., 20., 26.))) * smoothstep(.45, .6, hn(vR * 9.)); fg = mix(fg * (.85 + .3 * hn(vR * 40.)), vZ, br * .85); if (x < mix(.03, .085, smoothstep(1.02, 1.36, y)) && z > .03 && !arm && y > 1.) fg = mix(vec3(.82,.74,.6), vec3(.78,.5,.56), step(.55, fract(y * 13.))); if (vT > 8.5 && z > .0 && x < .1 + (1. - y) * .22) fg = mix(vec3(.8,.74,.62), vZ, br); if (y < .09 || (arm && am > .1 && am < .15)) fg = vec3(.85,.81,.72); }
  else if (vK == 5.) { bool latz = !arm && z > .0 && x < .125 && y < 1.3; bool band = !arm && abs(x - .1) < .016 && y > 1.28; if (latz || band) fg = vZ * (.9 + .1 * hn(vR * 70.)); if (latz && y < 1.06 && y > 1.03) fg *= .8; }
  else if (vK == 6.) { if (x < mix(.035, .085, smoothstep(1., 1.44, y)) && z > .02 && !arm) fg = vZ * (.85 + .2 * hn(vR * 70.)); if (!arm && z > .03 && y > 1.2 && y < 1.215 && x > .1 && x < .16) fg *= .6; }
  else if (vK == 7.) { // Bomberjacke: gesteppt, offen, darunter helles Hemd mit Hosenträgern. Bund und Futter in der zweiten Farbe.
    if (!arm && z > .02 && x < mix(.05, .078, smoothstep(1., 1.4, y)) && y > 1.) { fg = vec3(.72,.7,.65); if (abs(x - .052) < .009) fg = vec3(.55,.05,.06); } else { fg *= .8 + .35 * smoothstep(0., .5, abs(fract((arm ? am * 9. : y * 11.)) - .5)); if (!arm && z > .02 && x < mix(.05, .078, smoothstep(1., 1.4, y)) + .012) fg = vZ; } }
  else if (vK == 9.) { float b = arm ? step(abs(am - .3), .022) : step(abs(y - 1.2), .024) + step(abs(y - 1.12), .024); fg = mix(fg, vZ, min(1., b)); if (!arm && z > .04 && vR.x > .06 && vR.x < .1 && y > 1.3 && y < 1.345) fg = vec3(.75,.6,.2); }
  else if (vK == 8.) { if (!arm && z > .02 && x < .004) fg = vZ; if (arm) { float q = vR.z - .004; if (abs(abs(q) - .009) < .0038 || abs(abs(q) - .024) < .0038) if (vR.y > 1.45 - (x - .178) - .01) fg = vZ; } if (!arm && y > 1.33 && y < 1.36) fg = vZ; }
  fg *= .9 + .18 * hn(vR * 38.); fg *= 1. + (sin(vR.x * 1400.) * sin(y * 1400.)) * .05 * nah;
} else if (vT < 2.5) {
  if (vK == 1. || vK == 2. || vK == 4. && false) { if (y < .53) fg = vec3(.62,.6,.54); if (y > .5 && y < .54) fg = vF * .7; } else if (vK == 8. && x > .14 && (abs(z - .012) < .004 || abs(z + .008) < .004)) fg = vZ; else if (vK == 5. && z > -.02 && x < .16 && y > .5) fg = vZ * (.9 + .1 * hn(vR * 70.)); else { fg *= .84 + .3 * hn(vR * 26.); fg *= 1. + .08 * sin((y * 1100.) + vR.x * 900.) * nah; fg = mix(fg, fg * 1.35, smoothstep(.45, .8, hn(vec3(vR.x * 14., y * 6., z * 14.))) * .35); }
} else if (vT < 3.5) { gRau = .5; if (y < .022) fg = mix(vec3(.75,.72,.66), vec3(.05), step(.5, vK)); if (vK > .5 && vK < 2.5 && z > .06 && z < .095 && x > .07 && x < .115) fg = vec3(.7,.68,.6); }
else if (vT < 4.5) { float st = .55 * hn(vec3(vR.x * 420., y * 14., z * 420.)) + .45 * hn(vec3(vR.x * 150., y * 9., z * 150.)); fg *= .5 + .85 * mix(.5, st, .35 + .65 * nah); gRau = .6; }
else if (vT > 7.5 && vT < 8.5) { vec2 e = vG - vec2(.0002, .0005); float r = length(e); fg = mix(vec3(.75,.73,.7), vec3(.2,.13,.07) * (1. + 1.4 * step(.5, hn(vec3(vO.r * 90.)))), smoothstep(.0072, .0062, r)); fg = mix(fg, vec3(.01), smoothstep(.0034, .0027, r)); fg *= mix(.45, 1., smoothstep(.006, .001, e.y)); gRau = .08; }
fg *= mix(.42, 1., vE); fg *= 1. - .25 * uNass * step(.5, vT); diffuseColor.rgb = min(fg, vec3(.7));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRau;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float ka = 1. - max(0., dot(normalize(vViewPosition), normal)); if (vT < .5) totalEmissiveRadiance += fg * vec3(1., .42, .28) * pow(ka, 2.5) * .2 * (1. - smoothstep(1.515, 1.49, vR.y) * step(1.4, vR.y)); }');
  };
  mitSonne(stoff, u, 1.9);
  const tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  tiefe.customProgramCacheKey = () => 'leapleutetiefe';
  tiefe.onBeforeCompile = (s) => { s.uniforms['uKn'] = eigen.uKn; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HAUTNETZ}`).replace('#include <begin_vertex>', 'vec3 transformed = position; vec3 nn = vec3(0., 1., 0.); haeuten(transformed, nn);'); };

  const VIELE = [14, 40, 150];
  type Gruppe = { t: Typ; lod: { n: THREE.InstancedMesh; anim: THREE.InstancedBufferAttribute }[]; zahl: number[] };
  const gruppen = new Map<string, Gruppe>();
  const leer = new THREE.BufferGeometry();
  leer.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const netz = (g: THREE.BufferGeometry, l: number, name: string) => { const v = EINWOHNER.some((q) => q.id === name) ? VIELE[l]! : name in GANOVEN ? (name === 'psst' ? 3 : name === 'niemand' ? 5 : name === 'bluete' ? 2 : 16) : name === 'Goethe' ? 4 : name === 'Kutscher' || name === 'Dachdecker' ? 3 : 1; const anim = new THREE.InstancedBufferAttribute(new Float32Array(v * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('anim', anim); const n = new THREE.InstancedMesh(g, stoff, v); n.customDepthMaterial = tiefe; n.frustumCulled = false; n.castShadow = l < 2; n.receiveShadow = true; n.count = 0; szene.add(n); return { n, anim }; };
  const weg = { wert: false };
  const [dm, dn, dx, dy, dz, achse] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    ab,
    /** Baut die groben Fassungen sofort, die feinen kommen nach und nach dazu. */
    async vorbereiten(weiter?: (t: number) => void) {
      let i = 0;
      for (const t of alle) {
        const benannt = benanntIst(t);
        const [mitte, fern] = await vorrat.get(t.id)!;
        if (weg.wert) return;
        const gr: Gruppe = { t, lod: [], zahl: [0, 0, 0] };
        // Bis das feine Netz da ist, springt das mittlere ein.
        const gm = verbinden(t, mitte, true);
        gr.lod = [netz(gm.clone(), 0, t.id), netz(gm, 1, t.id), netz(verbinden(t, fern, benannt), 2, t.id)];
        gruppen.set(t.id, gr);
        void bestellen(t, benannt ? 0.52 : 0.72).then((n) => { if (weg.wert) return; const g = verbinden(t, n, true); const alt = gr.lod[0]!; g.setAttribute('anim', alt.anim); const alt0 = alt.n.geometry; alt.n.geometry = g; alt0.dispose(); });
        weiter?.(++i / alle.length);
        await new Promise((r) => setTimeout(r, 0));
        if (weg.wert) return;
      }
    },
    anfang() { for (const g of gruppen.values()) g.zahl = [0, 0, 0]; },
    /** Stellt eine Person hin. `bild` ist das laufende Bild im Ablauf, `farbe` ihre Farbzeile. */
    setzen(id: string, x: number, y: number, z: number, blick: number, ablauf: AblaufName, bildNr: number, farbe: number, entfernt: number, groesse = 1, dreh?: { um: 'x' | 'y' | 'schraeg'; w: number }, redet = ablauf === 'redet') {
      const g = gruppen.get(id); if (!g) return;
      const benannt = benanntIst(g.t);
      const l0 = entfernt < (benannt ? 17 : 9.5) ? 0 : entfernt < (benannt ? 45 : 30) ? 1 : 2;
      let l = l0;
      while (l < 3 && g.zahl[l]! >= g.lod[l]!.n.instanceMatrix.count) l++;
      if (l > 2) return;
      const { n, anim } = g.lod[l]!;
      const i = g.zahl[l]!++;
      const s = g.t.groesse * groesse;
      const [co, si] = [Math.cos(blick), Math.sin(blick)];
      // Vorn ist +z; `blick` zählt von +x aus.
      const m = n.instanceMatrix.array as Float32Array;
      m.set([-si * -s, 0, co * -s, 0, 0, s, 0, 0, co * s, 0, si * s, 0, x, y, z, 1], i * 16);
      // Um die Hüfte, nicht um die Füße: Dann sieht ein Salto wie ein Salto aus.
      if (dreh?.w) { dm.makeBasis(dx.set(si, 0, -co), dy.set(0, 1, 0), dz.set(co, 0, si)); achse.set(dreh.um === 'y' ? 0 : 1, dreh.um === 'x' ? 0 : dreh.um === 'y' ? 1 : -0.9, 0).normalize(); dm.multiply(dn.makeRotationAxis(achse, dreh.w)).scale(dx.set(s, s, s)); dy.set(0, -G.huefte, 0).applyMatrix4(dm); dm.setPosition(x + dy.x, y + G.huefte * s + dy.y, z + dy.z); dm.toArray(m, i * 16); }
      const a = ab[ablauf];
      anim.setXYZW(i, a.ab, a.bilder, ((bildNr % a.bilder) + a.bilder) % a.bilder, ersteZeile.get(id)! + (farbe % g.t.farben.length) + (redet ? 0.25 : 0));
    },
    fertig() { for (const g of gruppen.values()) g.lod.forEach((l, i) => { l.n.count = g.zahl[i]!; l.n.visible = l.n.count > 0; if (l.n.count) { l.n.instanceMatrix.needsUpdate = true; l.anim.needsUpdate = true; } }); },
    aufraeumen() { weg.wert = true; vorrat.clear(); schliessen(); bild.dispose(); palette.dispose(); tiefe.dispose(); stoff.dispose(); for (const g of gruppen.values()) for (const l of g.lod) { l.n.geometry.dispose(); l.n.dispose(); } },
  };
}
/** Eine Figur aus Bronze oder Stein: derselbe Körper, in einer Haltung erstarrt. */
export async function statueForm(t: Typ, pose: Pose, marke: number, farbe: string, fein = 1): Promise<THREE.BufferGeometry> {
  const teile = await bestellen(t, fein);
  const kn = skelettBauen().stellen(pose);
  const g = verbinden(t, teile, true);
  const [p, n, si, sw, idx, tl] = [g.attributes['position']!, g.attributes['normal']!, g.attributes['kn']!, g.attributes['kg']!, g.index!, g.attributes['teil']!];
  const [v, w, s, r] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [op, on]: [number[], number[]] = [[], []];
  for (let i = 0; i < p.count; i++) { s.set(0, 0, 0); r.set(0, 0, 0); for (let k = 0; k < 4; k++) { const a = sw.getComponent(i, k); if (a < 0.004) continue; const m = kn[si.getComponent(i, k)]!; s.addScaledVector(v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m), a); r.addScaledVector(w.set(n.getX(i), n.getY(i), n.getZ(i)).transformDirection(m), a); } op.push(s.x, s.y, s.z); r.normalize(); on.push(r.x, r.y, r.z); }
  const e = new THREE.BufferGeometry(); const [ep, en, ec, em]: number[][] = [[], [], [], []]; const c = new THREE.Color(farbe);
  for (let i = 0; i < idx.count; i++) { const q = idx.getX(i); ep.push(op[q * 3]!, op[q * 3 + 1]!, op[q * 3 + 2]!); en.push(on[q * 3]!, on[q * 3 + 1]!, on[q * 3 + 2]!); const h = tl.getX(q) === 8 ? 0.8 : 1; ec.push(c.r * h, c.g * h, c.b * h); em.push(marke); }
  e.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(en, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(ec, 3)); e.setAttribute('marke', new THREE.Float32BufferAttribute(em, 1));
  g.dispose();
  return e;
}
