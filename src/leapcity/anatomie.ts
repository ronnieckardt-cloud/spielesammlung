import { ei, kapsel, kiste, klemm, kurve, ohne, rauschen, sanft, weich, type Feld } from './skulptur';

/**
 * Der Mensch als Abstandsfelder, in Metern — rein. Alles steht in Ruhehaltung: aufrecht, Arme 45 Grad abgespreizt,
 * Handflächen zum Körper. +z ist vorn, +x die linke Körperseite.
 *
 * Die Gelenke (`GELENK`) sind dieselben, die `held3d.ts` bewegt. Wer hier ein Maß ändert, ändert beides.
 */
export const GELENK = { huefte: 0.965, brust: 1.065, kopf: 1.565, schulterX: 0.178, schulterY: 1.45, schulterZ: -0.008, oberarm: 0.275, unterarm: 0.255, beinX: 0.092, beinY: 0.935, oberschenkel: 0.43, unterschenkel: 0.415 } as const;
const G = GELENK;
const R = Math.SQRT1_2;
/** Mitte des Kopfes auf Augenhöhe. */
export const AUGE = { x: 0.0315, y: 1.688, z: 0.0775, r: 0.0128 } as const;

export type Leib = {
  frau: boolean;
  /** 1 = schlank bis normal; bis 1.35 kräftig. */ breit: number;
  bauch: number;
  /** 0 = jung, 1 = alt. */ alter: number;
  /** 0 = erwachsen, 1 = etwa zehn Jahre: runderes Gesicht, kleine Nase, dünner Hals. */ kind: number;
  oben: 'hoodie' | 'jacke' | 'mantel' | 'shirt' | 'hemd' | 'kleid' | 'tank' | 'longsleeve' | 'trikot' | 'jersey';
  unten: 'hose' | 'kurz' | 'rock' | 'weit' | 'eng' | 'radhose' | 'downhill';
  haar: 'locken' | 'kurz' | 'lang' | 'dutt' | 'glatze' | 'bob' | 'zopf';
  /** Eigenheiten des Gesichts, je −1 bis 1. */ nase: number; kinn: number; wange: number; saat: number;
  /** Flo hat seinen eigenen, von Hand geformten Kopf (`flokopf.ts`). */ flo?: true;
  /** Einzelne Regler von Hand, siehe `koepfe.ts`. */ gesicht?: Record<string, number>;
  /** Anteil afrikanischer und asiatischer Gesichtszüge; ohne Angabe ein wenig von allem, aus der Saat. */ zuege?: readonly [number, number];
};
/** Die Hauptfigur: ein schmaler Junge von etwa zehn Jahren. */
export const FLO: Leib = { frau: false, breit: 0.8, bauch: 0, alter: 0, kind: 1, oben: 'hoodie', unten: 'hose', haar: 'locken', nase: -0.5, kinn: -0.3, wange: 1, saat: 3, flo: true };

/** Kopf mit Hals. Augen, Haare und Ohrläppchen-Ringe kommen getrennt. */
export function kopfFeld(l: Leib): Feld {
  const w = l.frau ? 1 : 0;
  const kn = l.kinn + (l.frau ? -0.5 : 0.25);
  const alt = l.alter;
  const nl = 1 + l.nase * 0.18 + alt * 0.12 - w * 0.12 - l.kind * 0.12;
  const kd = l.kind;
  /** Wie weit die Mundwinkel nach oben gehen. */
  const laecheln = 1.2 + kd * 3.6;
  return (X, Y, Z) => {
    const x = Math.abs(X);
    const y = Y - AUGE.y;
    const z = Z - 0.004;
    // Schädel, Gesichtsblock, Stirn
    let d = ei(x, y - 0.034, z + 0.012, 0.0765, 0.0885, 0.0965);
    if (d > 0.09 && y > -0.1) return d - 0.02;
    d = weich(d, ei(x, y + 0.018, z - 0.028, 0.0605, 0.085, 0.062), 0.03);
    d = weich(d, ei(x, y - 0.05, z - 0.039, 0.059, 0.041, 0.052), 0.028);
    // Kiefer und Kinn
    d = weich(d, kapsel(x, y, z, 0.049 + kn * 0.0035, -0.056, 0.002, 0.014, -0.103, 0.062, 0.0175 + kn * 0.0015, 0.0135), 0.034);
    d = weich(d, ei(x, y + 0.1025 + kn * 0.002, z - 0.0655 - kn * 0.0025, 0.0175 + kn * 0.0035, 0.0145, 0.0135), 0.022);
    d = weich(d, ei(x, y + 0.072, z - 0.035, 0.0465, 0.036, 0.046), 0.03);
    // Wangenknochen, Wangenfett: jung und weiblich voller
    d = weich(d, ei(x - 0.0475, y + 0.018, z - 0.054, 0.02, 0.0125, 0.021), 0.024);
    d = weich(d, ei(x - 0.034 - kd * 0.002, y + 0.045 - kd * 0.004, z - 0.059, 0.022 + l.breit * 0.002 + kd * 0.003, 0.027, 0.0225 - alt * 0.003 + (l.breit - 1) * 0.014 + l.wange * 0.002), 0.026);
    d = ohne(d, ei(x - 0.092, y - 0.024, z - 0.045, 0.02, 0.032, 0.026), 0.03);
    if (z > 0.035 && d < 0.03 && d > -0.05) {
      if (y > -0.04 && y < 0.05) {
        // Augenbrauenwulst, Augenhöhle
        d = weich(d, kapsel(x, y, z, 0.013, 0.0185, 0.0855, 0.045, 0.0205, 0.0725, 0.0058 - w * 0.0016 - kd * 0.0016, 0.0054 - w * 0.0014 - kd * 0.0014), 0.016);
        d = ohne(d, ei(x - 0.0325, y - 0.0005, z - 0.0975, 0.0195, 0.0122, 0.0165), 0.016);
        // Lider: Haut um den Augapfel, vorn ein mandelförmiger Spalt
        const [ax, ay, az] = [x - AUGE.x, y, z + 0.004 - AUGE.z];
        const kugel = Math.hypot(ax, ay, az);
        d = weich(d, Math.max(kugel - AUGE.r - 0.0026, 0.055 - z), 0.0045);
        const u = ax / 0.0152;
        const bogen = Math.max(0, 1 - u * u);
        const neig = ax * 0.07;
        const [ob, un] = [(0.0052 - alt * 0.0012 + w * 0.0006 + kd * 0.0004) * bogen, (0.0044 - alt * 0.0004) * bogen];
        d = ohne(d, Math.max(ay - neig - ob, -(ay - neig) - un, 0.066 - z) * 0.8 + sanft(0.0128, 0.0155, Math.abs(ax)) * 0.004, 0.0016);
        // Lidfalte
        d += 0.0011 * sanft(0.0017, 0, Math.abs(ay - neig - 0.0046 - ob * 0.92)) * sanft(0.017, 0.011, Math.abs(ax));
      }
      if (y > -0.075) {
        // Nase: Rücken, Spitze, Flügel, Löcher
        const nz = 0.0885 + 0.0145 * nl;
        d = weich(d, kapsel(x, y, z, 0, 0.0125, 0.079, 0, -0.026, nz - 0.0035, 0.006, 0.0072 + l.nase * 0.001), 0.013);
        d = weich(d, ei(x, y + 0.0318, z - nz + 0.001, 0.0089 + l.nase * 0.0012, 0.0078, 0.0086), 0.009);
        d = weich(d, ei(x - 0.0112 - l.nase * 0.0015, y + 0.036, z - 0.0895, 0.0064, 0.0064, 0.0086), 0.0075);
        d = ohne(d, ei(x - 0.0058, y + 0.0415, z - 0.0965, 0.0031, 0.003, 0.0048), 0.003);
      }
      if (y < -0.03) {
        // Mund: Vorwölbung, Lippen mit Amorbogen, Spalt, Kinnfurche
        d = weich(d, ei(x, y + 0.0655, z - 0.0665, 0.0275, 0.0225, 0.022), 0.018);
        const lippe = 0.0056 - alt * 0.0016 + w * 0.0012;
        const vor = 0.0895 - x * x * 13;
        const my = y + 0.067 - x * x * laecheln;
        const amor = 0.0016 * Math.exp(-((x / 0.0045) ** 2)) - 0.0008 * Math.exp(-(((x - 0.007) / 0.004) ** 2));
        const ende = sanft(0.026, 0.012, x);
        d = weich(d, Math.hypot((my - 0.0032 + amor * 0.5) / (0.35 + 0.65 * ende), z - vor + 0.0008) - lippe * (0.35 + 0.65 * ende) + Math.max(0, x - 0.022) * 0.9, 0.0045);
        d = weich(d, Math.hypot((my + 0.0045) / (0.35 + 0.65 * ende), z - vor + 0.0014) - lippe * 1.12 * (0.3 + 0.7 * ende) + Math.max(0, x - 0.021) * 0.9, 0.0045);
        d += 0.003 * sanft(0.0026, 0, Math.abs(my - 0.0004)) * sanft(0.026, 0.017, x) * sanft(0.075, 0.085, z);
        d = ohne(d, ei(x - 0.0258, my, z - 0.0835, 0.0026, 0.0016, 0.004), 0.007);
        d = ohne(d, ei(x, y + 0.0868, z - 0.101, 0.014, 0.005, 0.0095), 0.01);
        d = ohne(d, kapsel(x, y, z, 0, -0.047, 0.0985, 0, -0.056, 0.099, 0.0022), 0.005);
      }
      if (alt > 0.4) { const n = (alt - 0.4) * 0.0032; d += n * sanft(0.004, 0, Math.abs(Math.hypot(x - 0.012, y + 0.052) - 0.024)) * (y < -0.03 ? 1 : 0) + n * 0.6 * sanft(0, 1, Math.sin(y * 620 + Math.sin(x * 60))) * sanft(0.028, 0.045, y); }
    }
    // Ohren
    if (x > 0.05 && z < 0.04 && z > -0.05) {
      const [ox, oy, oz] = [x - 0.0765 - (z + 0.012) * -0.22, y + 0.008, z + 0.006 + (y + 0.012) * 0.18];
      let o = ei(ox, oy, oz, 0.0056, 0.0295 + alt * 0.003, 0.017);
      o = ohne(o, ei(ox - 0.0052, oy - 0.003, oz - 0.0015, 0.0048, 0.0205, 0.0108), 0.003);
      o = weich(o, ei(ox - 0.001, oy + 0.001, oz - 0.0115, 0.0038, 0.0062, 0.0042), 0.003);
      d = weich(d, o, 0.005);
    }
    // Hals mit den beiden schrägen Muskeln und dem Kehlkopf
    const hr = 0.052 - w * 0.0085 - kd * 0.004 + (l.breit - 1) * 0.02;
    let h = kapsel(x, y, z, 0, -0.09, -0.012, 0, -0.27, -0.03, hr, hr * 1.12);
    h = weich(h, kapsel(x, y, z, 0.05, -0.045, -0.016, 0.022, -0.225, 0.016, 0.0095, 0.008), 0.026);
    if (!l.frau && kd < 0.5) h = weich(h, ei(x, y + 0.145, z - 0.0315, 0.0075, 0.013, 0.009), 0.016);
    return weich(d, h, 0.022);
  };
}

/** Linke Hand, in ihren eigenen Achsen: u = weg vom Unterarm, z = vorn (Daumen), m = zum Körper hin. */
function handFeld(u: number, m: number, z: number): number {
  let d = kiste(u - 0.05, m - 0.002, z, 0.046, 0.0128, 0.0385, 0.012);
  d = weich(d, ei(u - 0.012, m, z, 0.036, 0.0185, 0.027), 0.03);
  for (let i = 0; i < 4; i++) {
    const fz = 0.0285 - i * 0.0188;
    const lang = [0.94, 1.04, 0.98, 0.78][i]!;
    const r = i === 3 ? 0.0071 : 0.0082;
    const beug = 0.004 + i * 0.0022;
    const [a, b, c] = [0.09 + (i === 1 ? 0.004 : i === 3 ? -0.007 : 0), 0.04 * lang, 0.024 * lang];
    let q = kapsel(u, m, z, a, 0, fz, a + b, beug, fz * 1.02, r * 1.08, r);
    q = weich(q, kapsel(u, m, z, a + b, beug, fz * 1.02, a + b + c, beug * 3.4, fz * 1.0, r, r * 0.95), 0.004);
    q = weich(q, kapsel(u, m, z, a + b + c, beug * 3.4, fz, a + b + c + 0.02 * lang, beug * 6.2, fz * 0.97, r * 0.95, r * 0.8), 0.004);
    d = weich(d, q, 0.0055);
  }
  let t = kapsel(u, m, z, 0.018, 0.006, 0.024, 0.056, 0.014, 0.0525, 0.0148, 0.0108);
  t = weich(t, kapsel(u, m, z, 0.056, 0.014, 0.0525, 0.089, 0.02, 0.0565, 0.0102, 0.0076), 0.006);
  return weich(d, t, 0.013);
}
const KURZARM: ReadonlySet<Leib['oben']> = new Set(['tank', 'shirt', 'kleid', 'trikot']);
export const KURZHOSE: ReadonlySet<Leib['unten']> = new Set(['kurz', 'radhose']);
/** Achsen des linken Arms in Ruhe: `u` längs ab der Schulter, `m` nach innen-unten, `z` vorn. */
const armU = (x: number, y: number) => (x - G.schulterX) * R - (y - G.schulterY) * R;
const armM = (x: number, y: number) => -(x - G.schulterX) * R - (y - G.schulterY) * R;
export const ARM = G.oberarm + G.unterarm;

/** Schultern und Brustansatz, wo ein Tanktop sie zeigt. */
function rumpfHaut(l: Leib): Feld {
  const e = (v: number) => v * (0.62 + 0.38 * l.breit);
  const t = kurve([[1.2, e(0.15), e(0.1), e(0.1), 0], [1.32, e(0.168), e(0.112), e(0.112), -0.004], [1.4, e(0.166), e(0.1), e(0.108), -0.012], [1.462, e(0.126), e(0.07), e(0.086), -0.02], [1.505, e(0.072), e(0.05), e(0.06), -0.022], [1.55, 0.046, 0.044, 0.05, -0.02]]);
  return (X, y, z0) => {
    const z = z0 - t(y, 3); const [rx, rz] = [t(y, 0), z > 0 ? t(y, 1) : t(y, 2)];
    let d = (Math.pow(Math.abs(X / rx) ** 2.3 + Math.abs(z / rz) ** 2.3, 1 / 2.3) - 1) * Math.min(rx, rz);
    // Schlüsselbein
    d = weich(d, kapsel(Math.abs(X), y, z0, 0.018, 1.447, 0.046, 0.105, 1.462, 0.018, 0.0045), 0.018);
    return Math.max(d, 1.24 - y, y - 1.54);
  };
}
/** Nackter Unterarm und Hand; bei kurzen Ärmeln der ganze Arm. */
/** `ohneHand`: Der Arm endet am Handgelenk, dort setzt eine fertige Hand an. */
export function armFeld(l: Leib, ohneHand = false): Feld {
  const k = (l.frau ? 0.86 : 1) * (0.72 + l.breit * 0.28);
  const r = kurve([[0, 0.052], [0.08, 0.05], [0.2, 0.043], [0.275, 0.0385], [0.33, 0.041], [0.42, 0.034], [0.5, 0.0262], [0.545, 0.0255]].map(([a, b]) => [a!, b! * k]));
  const hk = l.frau ? 0.9 : 1;
  const haut = KURZARM.has(l.oben) ? (l.oben === 'tank' ? rumpfHaut(l) : ((r: Feld): Feld => (X, y, z) => Math.max(r(X, y, z), Math.abs(X) - 0.105, 1.36 - y))(rumpfHaut(l))) : null;
  return (X, y, z0) => {
    const x = Math.abs(X);
    const z = z0 - G.schulterZ;
    const [u, m] = [armU(x, y), armM(x, y)];
    const flach = 1 + 0.18 * sanft(0.4, 0.53, u);
    const a = u < 0 ? Math.hypot(m, z, u) - r(0, 0) : Math.max(Math.hypot(m * flach, z / (0.9 + 0.1 * flach)) - r(u, 0), u - ARM - 0.02);
    const d = ohneHand ? a : weich(a, handFeld((u - ARM + 0.004) / hk, m / hk, z / hk) * hk, 0.012);
    return haut && u < 0.3 ? (l.oben === 'tank' ? weich(d, haut(X, y, z0), 0.07) : Math.min(u < 0.09 ? Math.max(d, 0.09 - u) : d, haut(X, y, z0))) : d;
  };
}

// --- Kleidung ---
/** Grate wie gestauchter Stoff: 0 bis 1. */
const grat = (n: number) => { const v = 1 - Math.abs(n * 2 - 1); return v * v; };
export type Kleid = { feld: Feld; rumpf: Feld; aermel: Feld; saum: number; aermelBis: number };
export function oberteil(l: Leib): Kleid {
  const dick = { hoodie: 0.026, jacke: 0.03, mantel: 0.032, shirt: 0.0155, hemd: 0.013, kleid: 0.006, tank: 0.0085, longsleeve: 0.0125, trikot: 0.0065, jersey: 0.0215 }[l.oben];
  const saum = { hoodie: 0.875, jacke: 0.88, mantel: 0.5, shirt: 0.845, hemd: 0.87, kleid: 0.52, tank: 0.885, longsleeve: 0.875, trikot: 0.9, jersey: 0.85 }[l.oben];
  const bis = l.oben === 'tank' ? 0 : l.oben === 'shirt' ? 0.225 : l.oben === 'trikot' ? 0.17 : l.oben === 'kleid' ? 0.12 : ARM - 0.012;
  const [w, b, ba] = [l.frau ? 1 : 0, l.breit, l.bauch];
  const e = (v: number) => v * (0.62 + 0.38 * b) + dick;
  const lang = l.oben === 'mantel' || l.oben === 'kleid';
  const weite = l.oben === 'kleid' ? 0.07 : 0.02;
  // y: halbe Breite, vorn, hinten, Mittellinie
  const t = kurve([
    ...(lang ? [[0.48, e(0.175 + weite), e(0.13 + weite), e(0.13 + weite), -0.005], [0.7, e(0.17 + weite * 0.6), e(0.12 + weite * 0.5), e(0.125 + weite * 0.5), -0.005]] : [[0.84, e(0.17), e(0.106), e(0.124), -0.006]]),
    [0.93, e(0.168 + w * 0.012), e(0.106 + ba * 0.05), e(0.128 + w * 0.006), -0.006],
    [1.06, e(0.147 - w * 0.022 + ba * 0.03), e(0.106 + ba * 0.09), e(0.096), -0.002],
    [1.18, e(0.153 - w * 0.016 + ba * 0.02), e(0.108 + ba * 0.06), e(0.102), 0], [1.31, e(0.172 - w * 0.014), e(0.12 + w * 0.012), e(0.116), -0.004],
    [1.4, e(0.17 - w * 0.012), e(0.105), e(0.112), -0.012], [1.465, e(0.128 - w * 0.008), e(0.074), e(0.09), -0.02], [1.51, e(0.075), e(0.055), e(0.066), -0.022], [1.56, e(0.056), e(0.05), e(0.056), -0.02],
  ]);
  const ar = kurve([[0, 0.0625], [0.04, 0.0655], [0.1, 0.063], [0.2, 0.0555], [0.28, 0.051], [0.36, 0.0495], [0.45, 0.046], [0.51, 0.047], [0.54, 0.04]].map(([a, v]) => [a!, (v! - 0.012) * (0.7 + b * 0.3) * (1 - w * 0.12) + dick * 0.62 + (l.oben === 'shirt' ? 0.006 + a! * 0.05 : l.oben === 'kleid' ? 0.006 : l.oben === 'jersey' ? a! * 0.012 : 0)]));
  const [stark, sa] = [{ hoodie: 1, jacke: 1.1, mantel: 0.75, shirt: 0.72, hemd: 0.8, kleid: 0.5, tank: 0.6, longsleeve: 0.62, trikot: 0.12, jersey: 0.95 }[l.oben], l.saat * 7.3];
  const buendchen = l.oben === 'hoodie' || l.oben === 'jacke';
  const rumpf: Feld = (X, y, z0) => {
    const z = z0 - t(y, 3);
    let [rx, rz] = [t(y, 0), z > 0 ? t(y, 1) : t(y, 2)];
    if (l.oben === 'tank' || l.oben === 'shirt' || l.oben === 'jersey') { const g = sanft(1.02, 0.92, y) * 0.013; rx += g; rz += g; }
    // Bund: eng, darüber bauscht der Stoff.
    if (buendchen) { const bund = sanft(saum + 0.062, saum + 0.05, y); const bausch = sanft(saum + 0.045, saum + 0.085, y) * sanft(saum + 0.2, saum + 0.08, y) * 0.014; rx += bausch - bund * 0.006; rz += bausch - bund * 0.005; }
    const [a, c] = [Math.abs(X) / rx, Math.abs(z) / rz];
    const q = Math.pow(a ** 2.35 + c ** 2.35, 1 / 2.35);
    let d = (q - 1) * Math.min(rx, rz);
    // Falten: quer über dem Bund, schräg von der Achsel, senkrecht am Saum eines Mantels
    if (Math.abs(d) > 0.05) return Math.max(d, saum - y, y - 1.545);
    const f1 = grat(rauschen(X * 7 + sa, y * 27 + Math.sin(X * 9 + sa) * 1.2, z0 * 7)) * (sanft(1.2, 0.95, y) * 0.75 + 0.2);
    const f2 = grat(rauschen(Math.abs(X) * 17 + y * 13 + sa, y * 9 - Math.abs(X) * 9, z0 * 8 + 4)) * sanft(0.06, 0.15, Math.abs(X)) * sanft(1.12, 1.3, y);
    const f3 = lang ? grat(rauschen(X * 15 + sa, y * 1.6, z0 * 15)) * sanft(1.0, 0.7, y) : 0;
    d -= (f1 * 0.0085 + f2 * 0.008 + f3 * 0.016) * stark * (1 - (buendchen ? sanft(saum + 0.07, saum + 0.05, y) : 0));
    return Math.max(d, saum - y, y - 1.545);
  };
  const aermel: Feld = (X, y, z0) => {
    const x = Math.abs(X);
    const [u, m, z] = [armU(x, y), armM(x, y), z0 - G.schulterZ];
    let r = ar(u, 0);
    if (buendchen) r += sanft(0.455, 0.485, u) * -0.0135 * sanft(0.47, 0.495, u) + sanft(0.36, 0.45, u) * sanft(0.5, 0.455, u) * 0.006;
    if (u < 0) return Math.hypot(m, z, u) - ar(0, 0);
    if (Math.abs(Math.hypot(m, z) - r) > 0.05) return Math.max(Math.hypot(m, z) - r, u - bis);
    const ell = Math.exp(-(((u - 0.275) / 0.085) ** 2)); const ende = buendchen ? sanft(0.34, 0.44, u) * sanft(0.485, 0.45, u) : 0; const achsel = sanft(0.12, 0.0, u);
    const f = grat(rauschen(u * 33 + Math.sin(z * 30 + sa) * 0.9 + (X < 0 ? 9 : 0), m * 13 + sa, z * 13));
    const f2 = grat(rauschen(u * 13 + sa, m * 11 + 5, z * 11 + (X < 0 ? 4 : 0)));
    const d = Math.hypot(m, z) - r - (f * (0.003 + ell * 0.0095 + ende * 0.0095 + achsel * 0.004) + f2 * 0.0055) * stark * (buendchen ? sanft(0.492, 0.47, u) : 1);
    return Math.max(d, u - bis);
  };
  const extra: Feld | null = l.oben === 'hoodie' ? (X, y, z0) => {
    const x = Math.abs(X);
    // Kragenring und die liegende Kapuze im Nacken
    const ky = y - 1.505 + (z0 + 0.02) * 0.42;
    const ring = Math.hypot(Math.hypot(x / 1.12, z0 + 0.018) - 0.083, ky * 0.75) - 0.0195 - grat(rauschen(X * 26, y * 20, z0 * 26)) * 0.005;
    const f = grat(rauschen(X * 13 + 3, y * 25 + x * 9, z0 * 17)) * 0.014;
    let k = ei(x, y - 1.452 + x * 0.16, z0 + 0.112, 0.122, 0.082, 0.052) - f;
    k = ohne(k, ei(x, y - 1.508, z0 + 0.075, 0.078, 0.052, 0.04), 0.02);
    return weich(ring, k, 0.03);
  } : l.oben === 'jacke' || l.oben === 'mantel' || l.oben === 'hemd' ? (X, y, z0) => {
    // Kragen: ein stehender, umgelegter Streifen, vorn offen
    const x = Math.abs(X);
    const ky = y - 1.512 + (z0 + 0.02) * 0.4;
    const ro = Math.hypot(x / 1.08, z0 + 0.02) - 0.079 - ky * -0.35;
    const d = Math.max(Math.abs(ro) - (l.oben === 'hemd' ? 0.004 : 0.0075), Math.abs(ky) - (l.oben === 'hemd' ? 0.024 : 0.034));
    return ohne(d, kapsel(x, y, z0, 0, 1.43, 0.11, 0, 1.6, 0.07, 0.012, 0.045), 0.01);
  } : null;
  const eng = l.flo && (l.oben === 'shirt' || l.oben === 'longsleeve');
  const aus = eng ? 0.0565 : l.oben === 'hoodie' ? 0.063 : l.oben === 'shirt' || l.oben === 'longsleeve' || l.oben === 'jersey' ? 0.066 : l.oben === 'trikot' ? 0.058 : l.oben === 'tank' ? 0.078 : l.oben === 'kleid' ? 0.085 : 0.06;
  const feld: Feld = (X, y, z) => {
    // Beim Tanktop: große Armausschnitte statt Ärmel
    let d = l.oben === 'tank' ? ohne(rumpf(X, y, z), kapsel(Math.abs(X), y, z, 0.205, 1.5, -0.01, 0.212 - (1 - b) * 0.06, 1.335, -0.004, 0.073, 0.056), 0.012) : weich(rumpf(X, y, z), aermel(X, y, z), 0.055);
    if (extra) d = weich(d, extra(X, y, z), 0.014);
    if (l.oben === 'tank') return ohne(d, ei(X, y - 1.54, z - 0.028, 0.086, 0.125, 0.142), 0.008);
    // Halsausschnitt
    d = ohne(d, kapsel(Math.abs(X), y, z, 0, 1.478 + (aus - 0.06), l.oben === 'hoodie' ? 0.014 : 0.03, 0, 1.65, 0.0, aus - (l.oben === 'hoodie' ? 0.011 : 0.004), aus + 0.012), 0.008);
    // Rippkragen: ein schmaler Streifen, der dem Halsausschnitt folgt
if (eng && y > 1.4) { const h = kapsel(Math.abs(X), y, z, 0, 1.4745, 0.03, 0, 1.65, 0, aus - 0.004, aus + 0.012); d = Math.max(d, y - 1.492 + (z + 0.012) * 0.3) - sanft(0.0145, 0.0125, h) * 0.0022; }
    // Bauchtasche des Hoodies: aufgenähtes Trapez
    if (l.oben === 'hoodie' && z > 0.05) { const h = klemm((y - 0.955) / 0.17); const halb = 0.132 - sanft(0.35, 1, h) * 0.05; const kante = Math.max(Math.abs(X) - halb, 0.952 - y, y - 1.128); d -= sanft(0.004, -0.004, kante) * 0.0065; }
    // Knopfleiste oder Reißverschluss
    if ((l.oben === 'jacke' || l.oben === 'mantel' || l.oben === 'hemd') && z > 0.03) d -= sanft(0.017, 0.013, Math.abs(X - 0.004)) * 0.0035;
    return d;
  };
  return { feld, rumpf, aermel, saum, aermelBis: bis };
}

export function unterteil(l: Leib): Feld {
  const [w, b] = [l.frau ? 1 : 0, l.breit];
  const e = (v: number) => v * (0.68 + b * 0.32);
  const kurz = l.unten === 'kurz' || l.unten === 'radhose';
  const art = l.unten;
  const eng = l.frau ? 0.88 : 1;
  const r = kurve([[0.05, 0.0545], [0.1, 0.0575], [0.2, 0.0585], [0.34, 0.0635], [0.44, 0.0655], [0.52, 0.069], [0.64, 0.077], [0.76, 0.0875], [0.84, 0.0925], [0.92, 0.08], [0.96, 0.072]].map(([y, v]) => [y!, e(v! * (y! < 0.6 ? eng : 1)) + (art === 'kurz' ? sanft(0.86, 0.74, y!) * 0.012 + sanft(0.8, 0.5, y!) * 0.02 : art === 'weit' ? sanft(0.9, 0.72, y!) * 0.017 + sanft(0.75, 0.2, y!) * 0.024 : art === 'downhill' ? sanft(0.88, 0.7, y!) * 0.012 + sanft(0.34, 0.1, y!) * -0.008 : art === 'eng' ? -0.0075 - sanft(0.8, 0.5, y!) * 0.004 - sanft(0.4, 0.15, y!) * 0.008 : art === 'radhose' ? -0.0085 : 0)]));
  const ende = art === 'kurz' ? 0.535 : art === 'radhose' ? 0.585 : art === 'weit' ? 0.036 : art === 'downhill' ? 0.1 : art === 'eng' ? 0.095 : 0.062;
  const falt = art === 'weit' ? 1.75 : art === 'downhill' ? 0.9 : art === 'eng' ? 0.5 : art === 'radhose' ? 0.05 : 1;
  const sa = l.saat * 3.1;
  return (X, y, z0) => {
    const x = Math.abs(X);
    if (l.unten === 'rock') { const u = klemm((1.0 - y) / 0.45); const rr = 0.13 + u * 0.1; const d = (Math.hypot(x / 1.12, z0 + 0.004) - rr - grat(rauschen(X * 17, y * 2, z0 * 17)) * 0.018 * u) * 0.9; return Math.max(d, 0.55 - y, y - 1.03); }
    const mitte = G.beinX + 0.003 - sanft(0.62, 0.95, y) * 0.021 + (art === 'weit' ? sanft(0.75, 0.3, y) * 0.012 : 0);
    const zm = -0.004 + sanft(0.3, 0.5, y) * 0.012 - sanft(0.34, 0.16, y) * 0.012;
    const [dx, dz] = [x - mitte, z0 - zm];
    const knie = Math.exp(-(((y - 0.505) / 0.08) ** 2)); const stau = kurz ? 0 : sanft(0.25, 0.1, y); const schritt = Math.exp(-(((y - 0.85) / 0.06) ** 2));
    if (Math.abs(Math.hypot(dx, dz) - r(y, 0)) > 0.06 && y < 0.7) return Math.max(Math.hypot(dx, dz) - r(y, 0), ende - y);
    const f = grat(rauschen(X * 9 + sa, y * 31 + Math.sin(X * 30 + sa) * 1.1 + z0 * 5, z0 * 12)); const f2 = grat(rauschen(X * 14 + sa, y * 7, z0 * 14 + 7));
    // Wade hinten, Knie vorn
    const rr = r(y, 0) + (dz < 0 ? sanft(0.2, 0.32, y) * sanft(0.46, 0.36, y) * 0.006 : knie * 0.003);
    let d = Math.hypot(dx, dz * 0.96) - rr - (f * (knie * (dz < 0 ? 0.011 : 0.004) + stau * 0.012 + schritt * 0.006) + f2 * 0.007 * sanft(0.95, 0.84, y)) * falt;
    // Aufgesetzte Seitentaschen der weiten Hose, Knieschutz der Downhill-Hose
    if (art === 'weit') d -= sanft(0.004, -0.004, Math.max(Math.abs(y - 0.6) - 0.075, Math.abs(dz) - 0.055)) * (dx > 0 ? 0.0065 : 0);
    if (art === 'downhill' && dz > 0) d -= sanft(0.006, -0.006, Math.max(Math.abs(y - 0.5) - 0.075, Math.abs(dx) - 0.045)) * 0.007;
    // Zwischen den Beinen bleibt Luft, sonst spannt sich der Stoff von Bein zu Bein.
    d = Math.max(d, ende - y, y - 0.96, sanft(0.84, 0.78, y) * 0.006 - x + (y > 0.84 ? -9 : 0));
    const becken = Math.max(ei(x, y - 0.93, z0 + 0.012 + (z0 < 0 ? 0 : 0.004), e(0.156 + w * 0.012), 0.125, e(0.108 + w * 0.006) + l.bauch * 0.03), y - (l.oben === 'tank' || l.oben === 'trikot' ? 1.0 : 0.95));
    const po = ei(x - 0.062, y - 0.882, z0 + 0.062, e(0.076), 0.08, e(0.066 + w * 0.006));
    return weich(weich(d, po, 0.04), becken, 0.05);
  };
}
/** Nackte Beine, für kurze Hosen, Röcke und Kleider. */
export function beinFeld(l: Leib): Feld {
  const k = (0.62 + l.breit * 0.38) * (l.frau ? 0.93 : 1);
  const r = kurve([[0.06, 0.036], [0.12, 0.034], [0.2, 0.041], [0.32, 0.052], [0.42, 0.049], [0.5, 0.052], [0.62, 0.064], [0.8, 0.079], [0.9, 0.083]].map(([y, v]) => [y!, v! * k]));
  return (X, y, z) => { const [dx, dz] = [Math.abs(X) - G.beinX, z + 0.01 - sanft(0.3, 0.5, y) * 0.014 + sanft(0.2, 0.3, y) * sanft(0.44, 0.36, y) * 0.012]; return Math.max(Math.hypot(dx, dz) - r(y, 0) - sanft(0.232, 0.228, y) * 0.0038 - sanft(0.236, 0.23, y) * sanft(0.212, 0.218, y) * 0.0018 - (z > 0 ? Math.exp(-(((y - 0.505) / 0.032) ** 2)) * 0.006 : 0), 0.04 - y, y - (l.unten === 'radhose' ? 0.63 : 0.9)); };
}

/** Sneaker mit Federsohle (`feder`) oder schlichter Schuh. Zone: 0 Obermaterial, 1 Sohle, 2 Kappe, 3 Zunge/Futter. */
export function schuhFeld(feder: boolean, hoch0 = false): Feld {
  const dy = feder ? 0.03 : 0;
  return (X, y0, z0) => {
    const x = Math.abs(X) - G.beinX - 0.004;
    const y = y0 - dy;
    const z = z0 + 0.012;
    // Umriss der Sohle: Ferse schmal, Ballen breit, Spitze leicht nach innen
    const m = -0.006 * sanft(0.03, 0.17, z);
    const h2 = klemm((z + 0.05) / 0.2);
    const breite = 0.0335 + sanft(0.15, 0.75, h2) * 0.0145 - sanft(0.8, 1.05, h2) * 0.004;
    const umriss = Math.hypot(x - m, Math.max(0, -0.052 - z, z - 0.135)) - breite;
    const hoch = 0.004 * sanft(0.1, 0.18, z);
    let d = Math.max(umriss - 0.0035, Math.abs(y - 0.0135 - hoch) - 0.0135);
    d = weich(d, umriss + 0.0015, 0.001);
    d = Math.max(d, Math.abs(y - 0.0145 - hoch) - 0.0145);
    // Schaft und Spann
    let s = ei(x - m, y - 0.024, z - 0.105, 0.0445, 0.0385, 0.072);
    s = weich(s, kapsel(x, y, z, 0, 0.05, -0.022, m, 0.037, 0.075, 0.039, 0.034), 0.035);
    s = weich(s, kapsel(x, y, z, 0, 0.045, -0.03, 0, 0.098, -0.022, 0.0385, 0.041), 0.02);
    if (hoch0) s = weich(s, kapsel(x, y, z, 0, 0.09, -0.024, 0, 0.142, -0.018, 0.0405, 0.0435), 0.012);
    s = ohne(s, hoch0 ? kapsel(x, y, z, 0, 0.165, -0.014, 0, 0.21, -0.01, 0.033, 0.037) : kapsel(x, y, z, 0, 0.115, -0.018, 0, 0.16, -0.01, 0.031, 0.036), 0.007);
    // Zunge
    s = weich(s, kiste(x, (y - 0.103) * 0.86 - (z - 0.03) * 0.5, (z - 0.03) * 0.86 + (y - 0.103) * 0.5, 0.0225, 0.026, 0.0065, 0.006), 0.006);
    // Nähte: Kappe, Fersenteil, Ösenleiste
    s += 0.0016 * sanft(0.0028, 0, Math.abs(z - 0.137 - y * 0.25)) + 0.0014 * sanft(0.0028, 0, Math.abs(z + 0.03 + (y - 0.06) * 0.7)) + 0.0014 * sanft(0.0026, 0, Math.abs(Math.abs(x - m) - 0.0255)) * sanft(0.02, 0.04, z) * sanft(0.12, 0.1, z);
    s = Math.max(s, 0.02 - y);
    d = weich(d, Math.max(s, umriss - 0.001), 0.0025);
    if (!feder) return d;
    // Untere Platte; die Federn dazwischen setzt `held3d` als eigene Teile ein.
    return Math.min(d, Math.max(umriss + 0.001, Math.abs(y0 - 0.0075 - hoch) - 0.0068));
  };
}

/** Rucksack; die Riemen schmiegen sich ans Oberteil, weil sie aus dessen Feld geschnitten sind. */
export function rucksackFeld(k: Kleid): Feld {
  return (X, y, z) => {
    const x = Math.abs(X);
    const by = y - 1.205;
    const bz = z + 0.232 + by * by * 0.35;
    const falt = grat(rauschen(X * 9, y * 15, z * 9)) * 0.006;
    let d = kiste(X, by, bz, 0.142 - sanft(0.05, 0.22, by) * 0.018, 0.205, 0.078, 0.055) - falt;
    // Rolldeckel
    d = weich(d, kapsel(X, y, z, -0.128, 1.418, -0.225, 0.128, 1.418, -0.225, 0.037), 0.012);
    // Fronttasche mit Reißverschlussrinne, Seitentaschen
    d = weich(d, kiste(X, y - 1.115, z + 0.305, 0.107, 0.085, 0.03, 0.026) - falt * 0.6, 0.006);
    d += 0.003 * sanft(0.004, 0, Math.abs(y - 1.172)) * (z < -0.31 && x < 0.095 ? 1 : 0);
    d = weich(d, kiste(x - 0.142, y - 1.09, z + 0.225, 0.02, 0.07, 0.05, 0.018), 0.008);
    // Riemen
    const vorn = z > -0.03;
    const mitte = vorn ? 0.105 + sanft(1.35, 1.12, y) * 0.042 : 0.095;
    const o = Math.min(k.rumpf(X, y, z), y > 1.4 ? k.feld(X, y, z) : 9);
    const riemen = Math.max(Math.abs(o - 0.005) - 0.0058, Math.abs(x - mitte) - (y > 1.17 ? 0.027 : 0.011), 1.07 - y, vorn ? -9 : 1.36 - y, y - 1.53);
    return Math.min(d, riemen);
  };
}

/** Haar als geschlossenes Volumen: für Passanten und als Grund unter den Strähnen des Helden. */
export function haarFeld(l: Leib): Feld | null {
  if (l.haar === 'glatze') return null;
  const sa = l.saat * 5.7;
  return (X, Y, Z) => {
    const x = Math.abs(X);
    const y = Y - AUGE.y;
    const z = Z - 0.004;
    const kopf = ei(x, y - 0.036, z + 0.013, 0.0785, 0.0915, 0.0985);
    const locke = l.haar === 'locken';
    const dick = { locken: l.saat === 3 ? 0.007 : 0.017, kurz: 0.009, lang: 0.0135, bob: 0.016, dutt: 0.0075, zopf: 0.0085, glatze: 0 }[l.haar];
    const str = grat(rauschen(X * 55 + sa, y * 16 + z * 10, z * 34)) * 0.0055 + (locke && l.saat !== 3 ? grat(rauschen(X * 42, y * 42, z * 42)) * 0.013 : 0);
    let d = kopf - dick - str;
    // Gesicht frei: Haaransatz als schräge Fläche, Schläfen und Koteletten
    const scheitel = Math.sin(X * 30 + sa) * 0.004;
    const ansatz = 0.066 + scheitel - x * 0.25 - (l.frau ? 0.003 : 0) + l.alter * (l.frau ? 0 : 0.014);
    // Schläfe: Der Ansatz läuft in einem Bogen vor dem Ohr hinunter.
    const gesicht = Math.max(0.018 + sanft(0.02, 0.066, y) * 0.028 + scheitel - z, y - ansatz);
    d = Math.max(d, -gesicht);
    const tief = { locken: -0.045, kurz: -0.05, lang: -0.29, bob: -0.105, dutt: -0.05, zopf: -0.05, glatze: 0 }[l.haar];
    if (l.haar === 'lang' || l.haar === 'bob') {
      const lang = kapsel(x, y, z, 0.03, 0.0, -0.045, 0.055, tief + 0.03, -0.05, 0.062, l.haar === 'lang' ? 0.045 : 0.058) - str * 1.4;
      const seite = kapsel(x, y, z, 0.07, 0.03, 0.0, 0.082, Math.max(tief, -0.13), 0.012, 0.02, 0.016) - str;
      d = weich(d, Math.max(weich(lang, seite, 0.03), -(kapsel(x, y, z, 0, 0.02, 0.05, 0, -0.2, 0.03, 0.074, 0.062))), 0.02);
    } else d = Math.max(d, tief - y - sanft(-0.02, -0.08, z) * 0.028, z > -0.034 ? Math.min(0.02, -(y + 0.012 - Math.max(0, z - 0.004) * 0.9) + (z < -0.004 ? 0.03 * sanft(-0.034, -0.02, z) : 0)) : -9);
    if (l.haar === 'dutt') d = weich(d, ei(x, y - 0.075, z + 0.115, 0.037, 0.034, 0.034) - str, 0.012);
    if (l.haar === 'zopf') d = weich(d, kapsel(x, y, z, 0, 0.04, -0.115, 0, -0.17, -0.14, 0.027, 0.014) - str, 0.014);
    return d;
  };
}
/** Mütze, Kappe, Kapuze. */
export function hutFeld(art: 'muetze' | 'kappe' | 'kappeh' | 'fischer' | 'kapuze' | 'helm' | 'radhelm', kopf?: Feld): Feld {
  if (art === 'kappeh') {
    // Umgedreht: dieselbe Kappe, der Schirm zeigt in den Nacken und hängt etwas tiefer.
    const k = hutFeld('kappe');
    return (X, Y, Z) => { const d = k(-X, Y + (Z + 0.012) * -0.06, -Z - 0.018); return kopf && Y > AUGE.y + 0.05 && d < 0.02 ? Math.min(d, Math.max(kopf(X, Y, Z) - 0.0035, AUGE.y + 0.053 + Z * 0.03 - Y)) : d; };
  }
  return (X, Y, Z) => {
    const x = Math.abs(X);
    const y = Y - AUGE.y;
    const z = Z - 0.004;
    if (art === 'muetze') {
      const kante = 0.036 - z * 0.22;
      let d = ei(x, y - 0.045, z + 0.014, 0.0905, 0.104, 0.1085) - grat(rauschen(X * 18, y * 26, z * 18)) * 0.005 * sanft(0.08, 0.11, y);
      d = Math.max(d, kante - y);
      return weich(d, Math.max(ei(x, y - 0.045, z + 0.014, 0.0965, 0.11, 0.1145), Math.abs(y - kante - 0.022) - 0.022), 0.004);
    }
    if (art === 'kappe') {
      // Krone: vorn steil und hoch, hinten rund; Schirm: vorn an der Stirn angesetzt, zu den Seiten heruntergebogen
      const rand = 0.052 + z * 0.03;
      let d = ei(x, y - 0.044, z + 0.012, 0.088, 0.091, z > -0.012 ? 0.106 : 0.107);
      d = weich(d, ei(x, y - 0.076, z - 0.034, 0.058, 0.044, 0.051), 0.03);
      if (kopf && d > -0.02 && d < 0.02) d = weich(d, kopf(X, Y, Z) - 0.0035, 0.006);
      d = Math.max(d, rand - y);
      // Vor der Krone fällt der Schirm mit dem Abstand: an der Naht liegt er genau am Rand, zu den Seiten biegt er sich herunter.
      const naht = 0.094 - x * x * (5 + 667 * x * x);
      const aus = Math.max(0, z - naht);
      const bieg = sanft(-0.01, 0.045, aus);
      const hoehe = rand + 0.003 - aus * 0.17 - x * x * 3.4 * bieg;
      const steil = 1 + 11 * x;
      const schirm = Math.max(Math.abs(y - hoehe) / steil - 0.0034, Math.hypot(x / 0.077, (z - 0.05) / 0.112) * 0.085 - 0.085, naht - 0.016 - z);
      return Math.min(weich(d, schirm, 0.005), ei(x, y - 0.1355, z + 0.012, 0.0078, 0.005, 0.0078));
    }
    if (art === 'fischer') {
      const f = grat(rauschen(X * 16, y * 14, z * 16)) * 0.004;
      const d = Math.max(ei(x, y - 0.052, z + 0.012, 0.0905, 0.092, 0.1085) - f, 0.044 - y);
      const r = Math.hypot(x / 0.88, z + 0.012);
      const krempe = Math.max(Math.abs(y - 0.05 - z * 0.06 + sanft(0.09, 0.16, r) * 0.034 + f) - 0.0056, r - 0.158, 0.088 - r);
      return weich(d, krempe, 0.006);
    }
    if (art === 'radhelm') {
      // Radhelm: Schale mit Lüftungsschlitzen, heller Innenrand, Schirm, Gurte bis unters Kinn
      const kante = 0.03 + z * 0.13 + sanft(0.05, 0.1, z) * 0.012;
      let d = ei(x, y - 0.05, z + 0.014, 0.103, 0.098, 0.132);
      if (d < 0.03) {
        const zz = z + 0.014; const eng = 1 - (zz / 0.17) ** 2;
        for (const [c, r] of [[0.021, 0.0078], [0.0595, 0.0085]] as const) { const q = Math.abs(x - c * eng) - r * (0.35 + 0.65 * sanft(0.118, 0.06, Math.abs(zz))); d += 0.0135 * sanft(0.0028, -0.0028, q) * sanft(0.112, 0.098, Math.abs(zz)) * sanft(0.003, 0.0085, Math.abs(zz + 0.004)) * sanft(0.06, 0.075, y); }
      }
      d = Math.max(d, kante - y);
      d = Math.min(d, Math.max(Math.abs(ei(x, y - 0.05, z + 0.012, 0.0925, 0.095, 0.1195)) - 0.0055, Math.abs(y - kante + 0.003) - 0.009));
      d = weich(d, Math.max(Math.abs(y - 0.068 + x * x * 2.6 - (z - 0.1) * 0.06) - 0.0034, Math.hypot(x * 0.93, (z - 0.086) * 0.82) - 0.0905, 0.092 - z), 0.006);
      if (!kopf) return d;
      // Die Gurte liegen auf der Haut, weil sie aus dem Feld des Kopfes geschnitten sind.
      const auf = Math.abs(kopf(X, Y, Z) - 0.0012) - 0.0021;
      if (auf > 0.02 || y > 0.05 || (y > -0.02 && x < 0.06)) return d;
      const linie = (ay: number, az: number, by: number, bz: number) => { const [u, v] = [by - ay, bz - az]; const t = klemm(((y - ay) * u + (z - az) * v) / (u * u + v * v)); return Math.hypot(y - ay - u * t, z - az - v * t) - 0.0062; };
      const seite = x > 0.05 ? Math.min(linie(0.045, 0.036, -0.052, 0.014), linie(0.03, -0.05, -0.052, 0.014)) : 9;
      const kinn = y < -0.048 ? Math.abs(z - 0.014 - (-0.052 - y) * 0.3) - 0.0062 : 9;
      return Math.min(d, Math.max(auf, Math.min(seite, kinn)), kiste(X - 0.03, y + 0.1265, z - 0.036, 0.0135, 0.007, 0.0085, 0.003));
    }
    if (art === 'helm') {
      const d = Math.max(ei(x, y - 0.05, z + 0.01, 0.098, 0.1, 0.118) - 0.003 * sanft(0.006, 0.002, Math.abs(Math.abs(X) - 0.022)), 0.045 - y);
      return Math.min(d, Math.max(Math.abs(y - 0.047) - 0.004, Math.hypot(x * 1.05, z * 0.86 - 0.012) - 0.122));
    }
    // Kapuze: weite Schale, vorn offen, unten am Kragen
    const f = grat(rauschen(X * 12, y * 14, z * 12)) * 0.008;
    let k = ei(x, y - 0.02, z + 0.028, 0.111, 0.137, 0.128);
    k = weich(k, kapsel(x, y, z, 0, -0.09, -0.02, 0, -0.18, -0.02, 0.092, 0.098), 0.04) - f;
    const innen = k + 0.013;
    k = Math.max(k, -innen);
    k = Math.max(k, -kapsel(x, y, z, 0, 0.02, 0.06, 0, 0.0, 0.3, 0.083, 0.13), -(y + 0.2));
    return k;
  };
}

// --- Gelenkgewichte ---
/** Zu welchen Knochen ein Punkt gehört. Halbe Gelenke (H…) drehen nur halb mit; ohne sie knickt der Stoff wie ein Strohhalm. */
export const KNOCHEN = ['huefte', 'taille', 'brust', 'hals', 'kopf', 'schulterL', 'oberarmL', 'ellenbogenL', 'unterarmL', 'handL', 'leisteL', 'oberschenkelL', 'knieL', 'unterschenkelL', 'fussL', 'schulterR', 'oberarmR', 'ellenbogenR', 'unterarmR', 'handR', 'leisteR', 'oberschenkelR', 'knieR', 'unterschenkelR', 'fussR'] as const;
type Topf = [number, number][];
/** Kette a → halb → b über eine Strecke der Breite 2·w um `mitte`. */
function kette(g: Topf, menge: number, s: number, glieder: readonly (readonly [number, number, number])[], anfang: number): void {
  let rest = menge;
  let jetzt = anfang;
  for (const [mitte, w, halb] of glieder) {
    const a = sanft(mitte - w, mitte, s);
    const b = sanft(mitte, mitte + w, s);
    if (a <= 0) break;
    g.push([jetzt, rest * (1 - a)], [halb, rest * a * (1 - b)]);
    rest *= a * b;
    jetzt = halb + 1;
    if (rest <= 1e-4) return;
  }
  g.push([jetzt, rest]);
}
/** `armig`: wie sehr ein Punkt zum Arm gehört, 0 bis 1; `beinig` ebenso. */
export function gewichte(x: number, y: number, z: number, armig: number, beinig: number): Topf {
  void z;
  const g: Topf = [];
  const r = x < 0 ? 10 : 0;
  const u = armU(Math.abs(x), y);
  const arm = armig;
  const rumpfAnteil = 1 - arm;
  if (arm > 0) kette(g, arm, u, [[0.05, 0.1, 5 + r], [G.oberarm, 0.075, 7 + r]], 2);
  // Hand hängt starr am Ende
  if (arm > 0) { const h = sanft(ARM - 0.03, ARM + 0.012, u); if (h > 0) { for (const q of g) if (q[0] === 8 + r) { g.push([9 + r, q[1] * h]); q[1] *= 1 - h; break; } } }
  if (rumpfAnteil > 0) {
    if (beinig > 0) { const s = -y; kette(g, rumpfAnteil * beinig, s, [[-G.beinY + 0.03, 0.1, 10 + r], [-(G.beinY - G.oberschenkel), 0.085, 12 + r]], 0); const h = sanft(0.13, 0.085, y); if (h > 0) for (const q of g) if (q[0] === 13 + r) { g.push([14 + r, q[1] * h]); q[1] *= 1 - h; break; } }
    if (beinig < 1) kette(g, rumpfAnteil * (1 - beinig), y, [[G.brust + 0.02, 0.1, 1], [G.kopf - 0.01, 0.055, 3]], 0);
  }
  return g;
}
export const armigkeit = (rumpf: number, aermel: number, x: number, y: number) => sanft(-0.035, 0.035, rumpf - aermel) * sanft(-0.075, 0.03, armU(Math.abs(x), y));
