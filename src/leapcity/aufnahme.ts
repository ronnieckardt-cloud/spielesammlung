import * as THREE from 'three';
import { GELENK as G } from './anatomie';
import { AUFNAHMEN } from './aufnahmen';

/** Echte Bewegungen lesen, mischen und auf ein Skelett legen. Rein: rechnet nur mit Zahlen und Gelenken. */
export type AufnahmeName = keyof typeof AUFNAHMEN;
/** Zahlen je Bild: Ort der Hüfte (3), neun Drehvektoren (27), vier Beugewinkel. */
export const SPALTEN = 34;
export type Glied = { o: THREE.Object3D; u: THREE.Object3D };
export type Koerper = { huefte: THREE.Object3D; brust: THREE.Object3D; kopf: THREE.Object3D; al: Glied; ar: Glied; bl: Glied & { f: THREE.Object3D }; br: Glied & { f: THREE.Object3D } };
const [q, q2, v] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3()];

function drehung(d: ArrayLike<number>, i: number, ziel: THREE.Quaternion): THREE.Quaternion {
  const w = Math.hypot(d[i]!, d[i + 1]!, d[i + 2]!);
  return w < 1e-6 ? ziel.identity() : ziel.setFromAxisAngle(v.set(d[i]! / w, d[i + 1]! / w, d[i + 2]! / w), w);
}
/** Ferse und Ballen unter dem Fußgelenk. */
const SOHLE = [[-0.09, -0.062], [-0.09, 0.15]] as const;
/** Kopf, Schultern, Rücken und Gesäß: Darauf rollt man ab. Ort im jeweiligen Gelenk und Halbmesser. */
const RUND = [['kopf', 0, 0.14, 0, 0.11], ['brust', 0.15, 0.34, -0.03, 0.08], ['brust', -0.15, 0.34, -0.03, 0.08], ['brust', 0, 0.18, -0.05, 0.1], ['huefte', 0, -0.02, -0.03, 0.125]] as const;
/** Wie tief der tiefste Punkt des ganzen Körpers unter der Hüfte liegt. */
export function tiefster(d: ArrayLike<number>): number {
  let y = -tiefe(d);
  for (const [wo, px, py, pz, r] of RUND) {
    drehung(d, 3, qh); let h = 0;
    if (wo !== 'huefte') { h += v0.set(0, G.brust - G.huefte, 0).applyQuaternion(qh).y; qh.multiply(drehung(d, 6, q)); }
    if (wo === 'kopf') { h += v0.set(0, G.kopf - G.brust, 0).applyQuaternion(qh).y; qh.multiply(drehung(d, 9, q)); }
    y = Math.min(y, h + v0.set(px, py, pz).applyQuaternion(qh).y - r);
  }
  return -y;
}
/** Wie tief der tiefere Fuß unter der Hüfte hängt. */
export function tiefe(d: ArrayLike<number>): number {
  let y = 0;
  for (const [b, f, k] of [[18, 24, 32], [21, 27, 33]] as const) {
    const h = v0.set(b === 18 ? G.beinX : -G.beinX, G.beinY - G.huefte, 0).applyQuaternion(drehung(d, 3, qh)).y;
    qa.copy(qh).multiply(drehung(d, b, q));
    const knie = h + v0.set(0, -G.oberschenkel, 0).applyQuaternion(qa).y;
    qa.multiply(q.setFromAxisAngle(v.set(1, 0, 0), d[k]!));
    const knoechel = knie + v0.set(0, -G.unterschenkel, 0).applyQuaternion(qa).y;
    qa.multiply(drehung(d, f, q));
    for (const [sy, sz] of SOHLE) y = Math.min(y, knoechel + v0.set(0, sy, sz).applyQuaternion(qa).y);
  }
  return -y;
}
const [v0, qh, qa] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()];

export type Aufnahme = { bilder: number; /** Sekunden je Umlauf. */ dauer: number; /** Meter je Umlauf, 0 im Stehen. */ weg: number; /** Bei Schlägen: wann er trifft, 0 bis 1. */ trifft: number; d: Float32Array };
/**
 * Kein Mensch läuft ganz gleichmäßig: In der Aufnahme hing beim Laufen der rechte Arm. In einer Schleife, die man stundenlang von hinten sieht,
 * wirkt das wie ein Fehler. Darum ist jeder Schritt das Mittel aus sich selbst und dem gespiegelten Schritt mit dem anderen Bein.
 */
function ebenmaessig(n: AufnahmeName, d: Float32Array, bilder: number): void {
  if (!['geht', 'trabt', 'rennt', 'sprintet'].includes(n)) return;
  const roh = d.slice();
  for (let i = 0; i < bilder; i++) for (let k = 0; k < SPALTEN; k++) d[i * SPALTEN + k] = (roh[i * SPALTEN + k]! + (UMGEKEHRT.has(k) ? -1 : 1) * roh[((i + bilder / 2) % bilder) * SPALTEN + GESPIEGELT[k]!]!) / 2;
}
const fertig = new Map<AufnahmeName, Aufnahme>();
export function aufnahme(n: AufnahmeName): Aufnahme {
  let a = fertig.get(n);
  if (a) return a;
  const { bilder, dauer, weg, d: text } = AUFNAHMEN[n]; const einmal = 'einmal' in AUFNAHMEN[n]; const q0 = AUFNAHMEN[n] as { trifft?: number }; const trifft = q0.trifft ?? 0;
  const roh = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const d = Float32Array.from(new Int16Array(roh.buffer), (x) => x / (einmal ? 5000 : 10000));
  if (einmal) {
    // Wer rollt, liegt in jedem Bild auf dem Boden auf; wer springt, bekommt seine Höhe vom Spiel.
    for (let i = 0; i < bilder; i++) { const z = d.subarray(i * SPALTEN, (i + 1) * SPALTEN); z[1] = n === 'rolle' || n.startsWith('stuerzt') ? tiefster(z) : trifft ? tiefe(z) : G.huefte; }
    fertig.set(n, (a = { bilder, dauer, weg, trifft, d })); return a;
  }
  ebenmaessig(n, d, bilder);
  // Unsere Beine sind anders lang als die des Menschen in der Aufnahme: Die Hüfte rückt so, dass im Schnitt der tiefste Fuß den Boden trifft.
  let luft = 9;
  for (let i = 0; i < bilder; i++) luft = Math.min(luft, d[i * SPALTEN + 1]! - tiefe(d.subarray(i * SPALTEN, (i + 1) * SPALTEN)));
  // Wer geht, hat immer einen Fuß am Boden; nur beim Laufen fliegt man ein Stück.
  const flug = weg / dauer > 2.3 ? 1 : 0.012;
  for (let i = 0; i < bilder; i++) { const z = d.subarray(i * SPALTEN, (i + 1) * SPALTEN); const t = tiefe(z); z[1] = t + Math.min(flug, z[1]! - luft - t); }
  fertig.set(n, (a = { bilder, dauer, weg, trifft, d }));
  return a;
}
/** Zählt den Stand `t` (0 bis 1, läuft um) mit dem Gewicht `g` zu `ziel`. */
export function dazu(ziel: Float32Array, a: Aufnahme, t: number, g: number): void {
  const p = (((t % 1) + 1) % 1) * a.bilder; const i = Math.floor(p) % a.bilder; const j = (i + 1) % a.bilder; const f = p - Math.floor(p);
  for (let k = 0; k < SPALTEN; k++) ziel[k]! += g * (a.d[i * SPALTEN + k]! * (1 - f) + a.d[j * SPALTEN + k]! * f);
}
/** Dasselbe für Stücke, die nicht umlaufen: `t` von 0 bis 1, auf Wunsch gespiegelt (rechts wird links). */
export function dazuEinmal(ziel: Float32Array, a: Aufnahme, t: number, g: number, spiegel = false): void {
  const p = Math.max(0, Math.min(1, t)) * (a.bilder - 1); const i = Math.min(a.bilder - 2, Math.floor(p)); const f = p - i;
  for (let k = 0; k < SPALTEN; k++) {
    const s = spiegel ? GESPIEGELT[k]! : k; const m = spiegel && UMGEKEHRT.has(k) ? -1 : 1;
    ziel[k]! += g * m * (a.d[i * SPALTEN + s]! * (1 - f) + a.d[(i + 1) * SPALTEN + s]! * f);
  }
}
const TAUSCH = [[12, 15], [18, 21], [24, 27]] as const;
const GESPIEGELT = Array.from({ length: SPALTEN }, (_, k) => { for (const [a, b] of TAUSCH) { if (k >= a && k < a + 3) return k - a + b; if (k >= b && k < b + 3) return k - b + a; } return k === 30 ? 31 : k === 31 ? 30 : k === 32 ? 33 : k === 33 ? 32 : k; });
/** Beim Spiegeln an der Körpermitte drehen sich die Achsen y und z um, dazu der seitliche Ort. */
const UMGEKEHRT = new Set([0, ...Array.from({ length: 9 }, (_, i) => [4 + i * 3, 5 + i * 3]).flat()]);
/** Kein Fuß steckt im Boden, auch wenn zwei Gangarten gemischt sind. */
export const aufDenBoden = (d: Float32Array): void => { d[1] = Math.max(d[1]!, tiefe(d)); };

/** Legt ein Bild auf das Skelett: `g` von 0 (alte Haltung bleibt) bis 1, `arme` eigens, weil Flo damit auch etwas tragen kann. */
export function auflegen(k: Koerper, d: Float32Array, g = 1, arme = g): void {
  const dreh = (o: THREE.Object3D, i: number, w: number) => { if (w > 0) o.quaternion.slerp(drehung(d, i, q), w); };
  const beuge = (o: THREE.Object3D, i: number, w: number) => { if (w > 0) o.quaternion.slerp(q2.setFromAxisAngle(v.set(1, 0, 0), d[i]!), w); };
  k.huefte.position.lerp(v.set(d[0]!, d[1]!, d[2]!), g);
  dreh(k.huefte, 3, g); dreh(k.brust, 6, g); dreh(k.kopf, 9, g);
  dreh(k.al.o, 12, arme); dreh(k.ar.o, 15, arme); beuge(k.al.u, 30, arme); beuge(k.ar.u, 31, arme);
  dreh(k.bl.o, 18, g); dreh(k.br.o, 21, g); dreh(k.bl.f, 24, g); dreh(k.br.f, 27, g); beuge(k.bl.u, 32, g); beuge(k.br.u, 33, g);
}

/** Tempo in m/s, Gangart, Umläufe je Sekunde. Dazwischen wird gemischt; das geht, weil Bild 0 überall derselbe Augenblick ist. */
const GAENGE: readonly (readonly [number, AufnahmeName, number])[] = [[1.3, 'geht', 1.08], [3.4, 'trabt', 1.55], [6, 'rennt', 1.8], [10, 'sprintet', 2.25]];
/** Läuft mit: merkt sich, wo im Schritt die Figur gerade ist. */
export function laeufer() {
  const d = new Float32Array(SPALTEN);
  let phase = 0;
  return {
    /** Haltung bei diesem Tempo; `uhr` treibt das Stehen. */
    bild(tempo: number, dt: number, uhr: number): Float32Array {
      d.fill(0);
      let i = 0; while (i < GAENGE.length - 2 && GAENGE[i + 1]![0] < tempo) i++;
      const [a, b] = [GAENGE[i]!, GAENGE[i + 1]!];
      const f = Math.max(0, Math.min(1, (tempo - a[0]) / (b[0] - a[0])));
      const steht = 1 - Math.max(0, Math.min(1, (tempo - 0.15) / 0.75));
      phase += dt * (a[2] + (b[2] - a[2]) * f) * Math.max(0.45, Math.min(1, tempo / 1.3)) * (tempo > 0.15 ? 1 : 0);
      if (steht > 0) { const s = aufnahme('steht'); dazu(d, s, uhr / s.dauer, steht); }
      if (steht < 1) { dazu(d, aufnahme(a[1]), phase, (1 - steht) * (1 - f)); if (f > 0) dazu(d, aufnahme(b[1]), phase, (1 - steht) * f); }
      aufDenBoden(d);
      return d;
    },
  };
}

/** Wo im Sprung man gerade ist, nur aus dem Tempo nach oben: 0 beim Absprung, 0,45 ganz oben, 1 kurz vor dem Aufsetzen. */
export const sprungStand = (vy: number): number => { const s = vy / (Math.abs(vy) + 5.5); return Math.max(0, Math.min(1, s > 0 ? 0.45 - 0.62 * s : 0.45 - 0.78 * s)); };
/** Springen und Abrollen nach Aufnahmen. Wer läuft, springt mit einem Bein ab, wer steht, mit beiden. */
export function springer() {
  const d = new Float32Array(SPALTEN);
  return {
    sprung(vy: number, vh: number, spiegel: boolean): Float32Array {
      d.fill(0); const t = sprungStand(vy); const lauf = Math.max(0, Math.min(1, (vh - 1.5) / 3.5));
      if (lauf < 1) dazuEinmal(d, aufnahme('hoch'), t, 1 - lauf); if (lauf > 0) dazuEinmal(d, aufnahme('sprung'), t, lauf, spiegel);
      return d;
    },
    /** `t` von 0 (Hände fassen den Boden) bis 1 (steht wieder und läuft weiter). */
    rolle(t: number, spiegel: boolean): Float32Array { d.fill(0); dazuEinmal(d, aufnahme('rolle'), t, 1, spiegel); d[0] = 0; d[2] = 0; return d; },
  };
}
