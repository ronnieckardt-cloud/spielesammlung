import * as THREE from 'three';
import { GELENK as G, KNOCHEN } from './anatomie';
import { aufnahme, auflegen, SPALTEN, type AufnahmeName } from './aufnahme';
import { RAUFFOLGEN, type Folge } from './raufposen';

/** Skelett und Bewegungen der Leute. Jeder Ablauf wird einmal durchgerechnet und als Bild gespeichert; den Rest macht die Grafikkarte. */
type D3 = [number, number, number];
/** Vorn ist +z. Drehung um x: Rumpf vor = plus, Arm oder Bein vor = minus. Drittes Maß: Ellbogen (minus) oder Knie (plus). */
export type Pose = { rumpf: number; dreh: number; neig: number; nick: number; kopfdreh: number; al: D3; ar: D3; bl: D3; br: D3; /** Fußneigung gegen den Boden, Zehen hinunter = plus. */ fl: number; fr: number; /** Feste Hüfthöhe; sonst steht der tiefere Fuß auf dem Boden. */ sitz?: number; seit: number };
export const P = (o: Partial<Pose>): Pose => ({ rumpf: 0.02, dreh: 0, neig: 0, nick: 0, kopfdreh: 0, al: [0, 0.1, -0.16], ar: [0, 0.1, -0.16], bl: [0, 0.03, 0.03], br: [0, 0.03, 0.03], fl: 0, fr: 0, seit: 0, ...o });
const TAU = Math.PI * 2;
/** Rundlauf durch Stützstellen, weich. */
const lauf = (t: readonly (readonly [number, number])[]) => (p0: number) => { const p = ((p0 % 1) + 1) % 1; let i = 0; while (i < t.length - 2 && t[i + 1]![0] <= p) i++; const [a, b] = [t[i]!, t[i + 1]!]; const [v, n] = [t[(i - 1 + t.length - 1) % (t.length - 1)]!, t[(i + 2) % (t.length - 1) || 1]!]; const u = (p - a[0]) / (b[0] - a[0]); const h = b[0] - a[0]; const s1 = (b[1] - v[1]) / 2; const s2 = (n[1] - a[1]) / 2; void h; const u2 = u * u, u3 = u2 * u; return (a[1] * (2 * u3 - 3 * u2 + 1) + s1 * (u3 - 2 * u2 + u) * 0.7 + b[1] * (3 * u2 - 2 * u3) + s2 * (u3 - u2) * 0.7) * (Math.PI / 180); };
// Winkel aus der Ganganalyse: Hüfte, Knie, Fuß über einen Doppelschritt
const hueft = lauf([[0, 28], [0.1, 24], [0.3, 3], [0.5, -11], [0.62, -3], [0.75, 21], [0.87, 31], [1, 28]]);
const knie = lauf([[0, 4], [0.14, 16], [0.38, 5], [0.5, 11], [0.62, 37], [0.73, 58], [0.87, 28], [0.96, 5], [1, 4]]);
const fuss = lauf([[0, -18], [0.08, 0], [0.38, 0], [0.5, 20], [0.62, 52], [0.75, 36], [0.87, 0], [1, -18]]);

export type Ablauf = { bilder: number; /** Bilder je Sekunde; beim Gehen je Meter Weg. */ takt: number; pose: (t: number) => Pose; /** Statt der gerechneten Haltung eine echte Aufnahme, Bild für Bild. */ echt?: AufnahmeName; /** Fertig gerechnete Bilder aus mehreren Aufnahmen. */ folge?: Folge };
const echt = (n: AufnahmeName): Ablauf => { const a = aufnahme(n); return { bilder: a.bilder, takt: a.weg ? a.bilder / a.weg : a.bilder / a.dauer, pose: () => P({}), echt: n }; };
const rauf = (n: keyof typeof RAUFFOLGEN): Ablauf => { const f = RAUFFOLGEN[n](); return { bilder: f.bilder, takt: f.takt, pose: () => P({}), folge: f }; };
const s = (t: number, k = 1, ph = 0) => Math.sin(t * TAU * k + ph);
export const ABLAEUFE = {
  geht: { bilder: 32, takt: 23, pose: (t) => { const c = Math.cos(t * TAU); return P({ rumpf: 0.045 + 0.012 * s(t, 2), dreh: -0.075 * c, neig: 0.025 * s(t, 1, 0.5), nick: -0.03, kopfdreh: 0.05 * c, al: [0.36 * c, 0.1, -0.24 - 0.14 * (1 - c)], ar: [-0.36 * c, 0.1, -0.24 - 0.14 * (1 + c)], bl: [-hueft(t), 0.0, knie(t)], br: [-hueft(t + 0.5), 0.0, knie(t + 0.5)], fl: fuss(t), fr: fuss(t + 0.5), seit: 0.018 * s(t, 1, 0.6) }); } },
  steht: { bilder: 48, takt: 9, pose: (t) => P({ rumpf: 0.02 + 0.01 * s(t, 2), dreh: 0.05 * s(t), neig: 0.03 * s(t), nick: 0.02 * s(t, 2, 1), kopfdreh: 0.32 * s(t, 1, 0.4), al: [0.03, 0.11, -0.18 + 0.03 * s(t, 2)], ar: [-0.04, 0.12, -0.24], bl: [-0.03 - 0.05 * (1 + s(t)), 0.06, 0.05 + 0.09 * (1 + s(t))], br: [0, 0.05, 0.03], seit: -0.02 * s(t) }) },
  redet: { bilder: 60, takt: 12, pose: (t) => P({ rumpf: 0.03 + 0.02 * s(t, 2), dreh: 0.09 * s(t), neig: 0.02 * s(t, 2), nick: 0.06 * s(t, 5), kopfdreh: 0.12 * s(t, 2, 0.6), al: [-0.42 + 0.16 * s(t, 2), 0.2 + 0.1 * s(t, 3), -1.25 + 0.3 * s(t, 3, 0.4)], ar: [-0.5 + 0.22 * s(t, 3, 1.4), 0.26 + 0.12 * s(t, 2), -1.35 + 0.34 * s(t, 2, 2)], bl: [-0.05, 0.06, 0.06], br: [0.03, 0.05, 0.04] }) },
  schaut: { bilder: 48, takt: 8, pose: (t) => P({ rumpf: 0.0, dreh: 0.16 * s(t), nick: -0.14 + 0.08 * s(t, 2), kopfdreh: 0.5 * s(t), al: [0.38, 0.22, -0.95], ar: [0.38, 0.22, -0.95], bl: [-0.04, 0.09, 0.04], br: [0.02, 0.09, 0.03] }) },
  /** Breitbeinig, Schultern vor, Fäuste an den Seiten: Mit dem ist nicht zu spaßen. */
  droht: { bilder: 48, takt: 10, pose: (t) => P({ rumpf: 0.09 + 0.012 * s(t, 2), dreh: 0.07 * s(t), nick: -0.1 + 0.03 * s(t, 2, 1), kopfdreh: 0.12 * s(t, 1, 0.7), al: [-0.16, 0.42 + 0.02 * s(t, 2), -0.72], ar: [-0.16, 0.42 + 0.02 * s(t, 2, 0.6), -0.72 - 0.12 * Math.max(0, s(t, 1, 2))], bl: [-0.05, 0.1, 0.07], br: [0.03, 0.1, 0.05] }) },
  handy: { bilder: 40, takt: 8, pose: (t) => P({ rumpf: 0.07, nick: 0.42 + 0.03 * s(t, 2), kopfdreh: 0.05 * s(t), al: [0.02, 0.1, -0.2], ar: [-0.62 + 0.02 * s(t, 3), 0.06, -1.75], bl: [-0.12, 0.05, 0.2], br: [0, 0.04, 0.02] }) },
  // Über dem Kopf kehrt sich das Abspreizen um: Minus führt die Arme auseinander. Mit Plus kreuzten sie sich, als kletterte jemand an einem Seil.
  staunt: { bilder: 40, takt: 12, pose: (t) => P({ rumpf: -0.06, nick: -0.42, kopfdreh: 0.05 * s(t), al: [0.03, 0.12, -0.24], ar: [-1.95 + 0.05 * s(t, 3), -0.12, -0.12], bl: [-0.05, 0.07, 0.06], br: [0.04, 0.06, 0.04] }) },
  /** Schaut nur hoch, die Hände bleiben unten. */
  schautHoch: { bilder: 48, takt: 8, pose: (t) => P({ rumpf: -0.05, nick: -0.4 + 0.03 * s(t, 2), kopfdreh: 0.08 * s(t), al: [0.03, 0.12, -0.2], ar: [-0.03, 0.12, -0.24], bl: [-0.05, 0.07, 0.06], br: [0.03, 0.06, 0.04] }) },
  jubelt: { bilder: 32, takt: 22, pose: (t) => P({ rumpf: -0.05, nick: -0.32, al: [-2.6 + 0.2 * s(t, 2), -0.5, -0.5 - 0.3 * s(t, 2)], ar: [-2.6 + 0.2 * s(t, 2, 0.3), -0.5, -0.5 - 0.3 * s(t, 2, 0.3)], bl: [-0.1 - 0.06 * s(t, 2), 0.08, 0.2 + 0.12 * s(t, 2)], br: [-0.1 - 0.06 * s(t, 2), 0.08, 0.2 + 0.12 * s(t, 2)] }) },
  sitzt: { bilder: 48, takt: 9, pose: (t) => P({ sitz: 0.57, rumpf: 0.1 + 0.015 * s(t, 2), dreh: 0.06 * s(t), nick: 0.05 * s(t, 2), kopfdreh: 0.26 * s(t, 1, 1), al: [-0.62, 0.12, -0.95], ar: [-0.8 + 0.12 * s(t, 1, 2), 0.14, -1.2 - 0.3 * Math.max(0, s(t, 1, 2))], bl: [-1.5, 0.08, 1.5], br: [-1.42, 0.07, 1.32], fl: 0, fr: 0 }) },
  lenkt: { bilder: 32, takt: 10, pose: (t) => P({ sitz: 0.57, rumpf: 0.06 + 0.02 * s(t, 2), nick: 0.03, kopfdreh: 0.2 * s(t), al: [-0.75, 0.1, -0.85 + 0.05 * s(t, 2)], ar: [-0.75, 0.1, -0.85 + 0.05 * s(t, 2, 1)], bl: [-1.3, 0.12, 1.15], br: [-1.3, 0.12, 1.15] }) },
  grillt: { bilder: 48, takt: 14, pose: (t) => P({ rumpf: 0.16 + 0.03 * s(t, 2), dreh: 0.2 * s(t), nick: 0.22 - 0.2 * Math.max(0, s(t, 1, 2.4)), kopfdreh: 0.14 * s(t, 1, 1), al: [-0.42, 0.2, -1.25], ar: [-0.72 + 0.14 * s(t, 4), 0.16 + 0.12 * s(t), -0.95 + 0.2 * s(t, 4, 1)], bl: [-0.04, 0.09, 0.06], br: [0.02, 0.08, 0.05] }) },
  winkt: { bilder: 32, takt: 24, pose: (t) => P({ rumpf: 0.02, neig: 0.04 * s(t), nick: -0.02, al: [0, 0.14, -0.3], ar: [-0.2, 2.5 + 0.22 * s(t, 2), -0.3], bl: [-0.03, 0.07, 0.05], br: [0.02, 0.07, 0.04] }) },
  huckepack: { bilder: 24, takt: 20, pose: (t) => P({ sitz: 0.93, rumpf: 0.34 + 0.03 * s(t, 2), nick: -0.12, kopfdreh: 0.35, al: [-1.25, 0.02, -0.5], ar: [-1.25, 0.02, -0.5], bl: [-1.15, 0.32, 1.35 + 0.05 * s(t)], br: [-1.15, 0.32, 1.35 - 0.05 * s(t)], fl: 0.6, fr: 0.6 }) },
  spielt: { bilder: 64, takt: 16, pose: (t) => P({ rumpf: 0.1 + 0.12 * s(t, 2), neig: 0.05 * s(t), nick: -0.1 + 0.2 * s(t, 2, 1), kopfdreh: 0.2 * s(t), al: [-1.05 + 0.4 * s(t, 3), 0.42 + 0.3 * s(t, 2), -0.95 + 0.4 * s(t, 3, 1)], ar: [-1.2 + 0.45 * s(t, 4, 1.4), 0.4 + 0.32 * s(t, 3), -0.9 + 0.45 * s(t, 4, 2)], bl: [-0.12, 0.08, 0.14], br: [0.05, 0.07, 0.05] }) },
  // Für die Duelle: zusammengezogen im Salto und lang ausgestreckt. Gedreht wird die ganze Figur um die Hüfte.
  /** Tief am Boden zusammengekauert, die Hände auf den Knien: So macht man sich klein. */
  kauert: { bilder: 24, takt: 6, pose: (t) => P({ rumpf: 0.62 + 0.02 * s(t, 2), nick: 0.02, kopfdreh: 0.22 * s(t), al: [-0.95, 0.12, -0.75], ar: [-0.95, 0.12, -0.75], bl: [-1.95, 0.16, 2.3], br: [-1.88, 0.16, 2.24], fl: 0.3, fr: 0.3 }) },
  hocke: { bilder: 2, takt: 1, pose: () => P({ sitz: G.huefte, rumpf: 0.85, nick: 0.35, al: [-1.0, 0.14, -0.7], ar: [-1.0, 0.14, -0.7], bl: [-2.0, 0.12, 2.1], br: [-1.9, 0.12, 2.05], fl: 0.4, fr: 0.4 }) },
  /** Außer Atem: Hände auf die Knie, der Rücken pumpt. */
  japst: { bilder: 32, takt: 26, pose: (t) => P({ rumpf: 0.92 + 0.09 * s(t, 1), nick: -0.42 + 0.14 * s(t, 1, 0.5), al: [-1.18, 0.14, -0.32], ar: [-1.18, 0.14, -0.32], bl: [-0.42, 0.13, 0.62], br: [-0.42, 0.13, 0.62] }) },
  klettert: { bilder: 24, takt: 30, pose: (t) => P({ rumpf: 0.06, nick: -0.5, dreh: 0.14 * s(t), al: [-2.3 - 0.5 * s(t), -0.12, -0.6 + 0.5 * s(t)], ar: [-2.3 + 0.5 * s(t), -0.12, -0.6 - 0.5 * s(t)], bl: [-0.95 + 0.5 * s(t), 0.3, 1.4 - 0.5 * s(t)], br: [-0.95 - 0.5 * s(t), 0.3, 1.4 + 0.5 * s(t)] }) },
  /** Waffenmodus: beide Hände am Blaster, einmal im Anschlag und einmal locker vor dem Bauch. */
  zielt: { bilder: 24, takt: 10, pose: (t) => P({ rumpf: 0.08, dreh: 0.16, nick: 0.06 + 0.01 * s(t, 2), kopfdreh: -0.14, al: [-1.22, -0.14, -0.42], ar: [-0.92, 0.04, -0.98], bl: [-0.34, 0.12, 0.42], br: [0.26, 0.14, 0.3], fr: 0.2 }) },
  lauert: { bilder: 40, takt: 10, pose: (t) => P({ rumpf: 0.07 + 0.012 * s(t, 2), dreh: 0.08 * s(t), nick: -0.04, kopfdreh: 0.14 * s(t, 1, 0.7), al: [-0.72, -0.1, -0.85], ar: [-0.4, 0.06, -1.25], bl: [-0.1, 0.11, 0.12], br: [0.05, 0.11, 0.08] }) },
  fliegt: { bilder: 2, takt: 1, pose: () => P({ sitz: G.huefte, rumpf: -0.15, nick: -0.5, al: [-0.1, 1.6, -0.08], ar: [-0.1, 1.6, -0.08], bl: [-0.4, 0.2, 1.0], br: [0.45, 0.16, 0.25], fl: 0.6, fr: 0.6 }) },
  rennt: { ...echt('rennt'), takt: 42 },
  // Raufen nach echten Boxern (`raufposen.ts`). Nur Zoff braucht seine Hände für die Gitarre und holt gerechnet aus.
  rauft: rauf('rauft'),
  holtaus: { bilder: 16, takt: 16, pose: (t) => { const q = Math.min(1, t * 1.6); return P({ rumpf: 0.02 - 0.14 * q, dreh: 0.28 + 0.6 * q, kopfdreh: -0.24 - 0.45 * q, al: [-1.1, 0.25, -1.3], ar: [0.75 * q - 0.2, 0.45 + 0.4 * q, -1.7], bl: [-0.42, 0.14, 0.5], br: [0.22, 0.16, 0.5], fr: 0.2 }); } },
  hiebA: rauf('hiebA'), hiebB: rauf('hiebB'), wurf: rauf('wurf'), getroffenL: rauf('getroffenL'), getroffenR: rauf('getroffenR'), benommen: rauf('benommen'),
  stuerztRueck: rauf('stuerztRueck'), stuerztVor: rauf('stuerztVor'), liegtRueck: rauf('liegtRueck'), liegtVor: rauf('liegtVor'),
  // Echte Menschen: jeder geht und steht anders.
  gehtEcht: echt('geht'), gehtFlott: echt('gehtFlott'), gehtLocker: echt('gehtLocker'), gehtWeit: echt('gehtWeit'), gehtTaschen: echt('gehtTaschen'), gehtHandy: echt('gehtHandy'), gehtStolz: echt('gehtStolz'),
  stehtEcht: echt('steht'), stehtTaschen: echt('stehtTaschen'), stehtHandy: echt('stehtHandy'), stehtArme: echt('stehtArme'),
} satisfies Record<string, Ablauf>;
export type AblaufName = keyof typeof ABLAEUFE;

export function skelettBauen() {
  const wurzel = new THREE.Object3D();
  const gelenk = (wo: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Object3D(); g.position.set(x, y, z); wo.add(g); return g; };
  const huefte = gelenk(wurzel, 0, G.huefte, 0);
  const taille = gelenk(huefte, 0, G.brust - G.huefte, 0);
  const brust = gelenk(huefte, 0, G.brust - G.huefte, 0);
  const hals = gelenk(brust, 0, G.kopf - G.brust, 0);
  const kopf = gelenk(brust, 0, G.kopf - G.brust, 0);
  const arm = (v: number) => { const [x, y] = [v * G.schulterX, G.schulterY - G.brust]; const h0 = gelenk(brust, x, y, G.schulterZ); const o = gelenk(brust, x, y, G.schulterZ); const h1 = gelenk(o, 0, -G.oberarm, 0); const u = gelenk(o, 0, -G.oberarm, 0); return { h0, o, h1, u, h: gelenk(u, 0, -G.unterarm, 0) }; };
  const bein = (v: number) => { const [x, y] = [v * G.beinX, G.beinY - G.huefte]; const h0 = gelenk(huefte, x, y, 0); const o = gelenk(huefte, x, y, 0); const h1 = gelenk(o, 0, -G.oberschenkel, 0); const u = gelenk(o, 0, -G.oberschenkel, 0); return { h0, o, h1, u, f: gelenk(u, 0, -G.unterschenkel, 0) }; };
  const [ar, al, br, bl] = [arm(-1), arm(1), bein(-1), bein(1)];
  for (const [q, v] of [[al, 1], [ar, -1]] as const) q.h0.rotation.z = q.o.rotation.z = (v * Math.PI) / 4;
  wurzel.updateMatrixWorld(true);
  const knochen = [huefte, taille, brust, hals, kopf, al.h0, al.o, al.h1, al.u, al.h, bl.h0, bl.o, bl.h1, bl.u, bl.f, ar.h0, ar.o, ar.h1, ar.u, ar.h, br.h0, br.o, br.h1, br.u, br.f];
  if (knochen.length !== KNOCHEN.length) throw new Error('Skelett passt nicht zur Haut');
  const ruhe = knochen.map((q) => q.matrixWorld.clone().invert());
  const [QI, QL, QR, qd, hh] = [new THREE.Quaternion(), al.h0.quaternion.clone(), ar.h0.quaternion.clone(), new THREE.Quaternion(), new THREE.Quaternion()];
  const halb = (h: THREE.Object3D, o: THREE.Object3D, r: THREE.Quaternion) => { qd.copy(o.quaternion).multiply(hh.copy(r).invert()); h.quaternion.copy(QI).slerp(qd, 0.5).multiply(r); h.position.copy(o.position); };
  const erg = knochen.map(() => new THREE.Matrix4());
  /** Stellt die Pose und liefert je Knochen die Bewegung aus der Ruhelage. */
  function stellen(z: Pose): THREE.Matrix4[] {
    const unten = ([[z.bl, z.fl], [z.br, z.fr]] as const).map(([b, f]) => { const y = G.beinY - G.huefte - G.oberschenkel * Math.cos(b[0]) - G.unterschenkel * Math.cos(b[0] + b[2]); return Math.min(y - 0.09 * Math.cos(f) + 0.062 * Math.sin(f), y - 0.09 * Math.cos(f) - 0.15 * Math.sin(f)); });
    huefte.position.set(z.seit, z.sitz ?? -Math.min(unten[0]!, unten[1]!), 0);
    huefte.rotation.set(0, -z.dreh * 0.6, z.neig);
    brust.rotation.set(z.rumpf, z.dreh * 1.6, -z.neig * 1.6);
    kopf.rotation.set(z.nick - z.rumpf * 0.6, z.kopfdreh - z.dreh, 0);
    al.o.rotation.set(z.al[0], 0, z.al[1], 'ZXY'); al.u.rotation.x = z.al[2];
    ar.o.rotation.set(z.ar[0], 0, -z.ar[1], 'ZXY'); ar.u.rotation.x = z.ar[2];
    for (const [q, v, g] of [[al, 1, z.al], [ar, -1, z.ar]] as const) { const hoch = THREE.MathUtils.smoothstep(Math.max(Math.abs(g[0]), Math.abs(g[1])), 0.8, 3); q.o.position.set(v * (G.schulterX - 0.012 - hoch * 0.03), G.schulterY - G.brust - 0.06 + hoch * 0.12, G.schulterZ + (g[0] < 0 ? hoch * 0.012 : -hoch * 0.02)); }
    bl.o.rotation.set(z.bl[0], 0, z.bl[1], 'ZXY'); bl.u.rotation.x = z.bl[2]; bl.f.rotation.x = z.fl - (z.bl[0] + z.bl[2]);
    br.o.rotation.set(z.br[0], 0, -z.br[1], 'ZXY'); br.u.rotation.x = z.br[2]; br.f.rotation.x = z.fr - (z.br[0] + z.br[2]);
    return ausrechnen();
  }
  function ausrechnen(): THREE.Matrix4[] {
    wurzel.updateMatrixWorld(true);
    halb(taille, brust, QI); halb(hals, kopf, QI); halb(al.h0, al.o, QL); halb(ar.h0, ar.o, QR); halb(al.h1, al.u, QI); halb(ar.h1, ar.u, QI);
    for (const q of [bl, br]) { halb(q.h0, q.o, QI); halb(q.h1, q.u, QI); }
    wurzel.updateMatrixWorld(true);
    knochen.forEach((q, i) => erg[i]!.multiplyMatrices(q.matrixWorld, ruhe[i]!));
    return erg;
  }
  /** Dasselbe mit einem Bild einer Aufnahme. */
  function stellenEcht(d: Float32Array): THREE.Matrix4[] {
    for (const [q, v] of [[al, 1], [ar, -1]] as const) q.o.position.set(v * (G.schulterX - 0.012), G.schulterY - G.brust - 0.06, G.schulterZ);
    auflegen({ huefte, brust, kopf, al, ar, bl, br }, d);
    return ausrechnen();
  }
  return { stellen, stellenEcht };
}
/** Alle Abläufe in ein Bild: je Zeile ein Augenblick, je Knochen drei Bildpunkte. */
export function ablaeufeBacken(): { bild: THREE.DataTexture; ab: Record<AblaufName, { ab: number; bilder: number; takt: number }> } {
  const s0 = skelettBauen();
  const namen = Object.keys(ABLAEUFE) as AblaufName[];
  const hoch = namen.reduce((n, k) => n + ABLAEUFE[k].bilder, 0);
  const breit = KNOCHEN.length * 3;
  const d = new Float32Array(breit * hoch * 4);
  const ab = {} as Record<AblaufName, { ab: number; bilder: number; takt: number }>;
  let y = 0;
  for (const k of namen) {
    const a: Ablauf = ABLAEUFE[k];
    ab[k] = { ab: y, bilder: a.bilder, takt: a.takt };
    for (let i = 0; i < a.bilder; i++, y++) (a.folge ? s0.stellenEcht(a.folge.d.subarray(i * SPALTEN, (i + 1) * SPALTEN)) : a.echt ? s0.stellenEcht(aufnahme(a.echt).d.subarray(i * SPALTEN, (i + 1) * SPALTEN)) : s0.stellen(a.pose(i / a.bilder))).forEach((m, b) => { const e = m.elements; for (let r = 0; r < 3; r++) d.set([e[r]!, e[4 + r]!, e[8 + r]!, e[12 + r]!], (y * breit + b * 3 + r) * 4); });
  }
  const bild = new THREE.DataTexture(d, breit, hoch, THREE.RGBAFormat, THREE.FloatType);
  bild.needsUpdate = true;
  return { bild, ab };
}
