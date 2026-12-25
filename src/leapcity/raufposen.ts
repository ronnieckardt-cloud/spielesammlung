import { SPALTEN, aufnahme, tiefe, tiefster, type AufnahmeName } from './aufnahme';

/**
 * Raufen nach Aufnahmen echter Boxer — rein, rechnet nur mit Zahlen. Aus einzelnen Stücken werden hier ganze Bewegungen: Jeder Schlag beginnt und
 * endet in der Deckung, jeder Sturz mit dem Treffer. So springt nichts, wenn eine Bewegung die nächste ablöst.
 */
export type Folge = { bilder: number; takt: number; d: Float32Array };
type Z = Float32Array;
const bildVon = (n: AufnahmeName, i: number): Z => { const a = aufnahme(n); return a.d.slice(i * SPALTEN, (i + 1) * SPALTEN); };
/** Ein Bild zwischen zwei Bildern, `t` von 0 bis 1. */
const bei = (n: AufnahmeName, t: number): Z => { const a = aufnahme(n); const p = Math.max(0, Math.min(1, t)) * (a.bilder - 1); const i = Math.min(a.bilder - 2, Math.floor(p)); return misch(bildVon(n, i), bildVon(n, i + 1), p - i); };
const misch = (a: Z, b: Z, w: number): Z => a.map((x, i) => x + (b[i]! - x) * w);
const weich = (t: number) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); };
/** Spalten: Hüfte 3, Brust 6, Kopf 9, Arme 12 und 15, Beine 18 und 21, Ellbogen 30 und 31, Knie 32 und 33. */
const [HUEFTE, BRUST, KOPF, ARM_L, ARM_R, EL_L, EL_R, KNIE_L, KNIE_R, BEIN_L, BEIN_R] = [3, 6, 9, 12, 15, 30, 31, 32, 33, 18, 21];

/** Ein Treffer: Der Kopf fliegt zuerst, dann dreht die Schulter weg, die Knie geben nach. `s` ist die Seite, `w` die Wucht. */
function einstecken(z: Z, s: number, w: number): Z {
  const q = z.slice();
  q[KOPF]! -= 0.55 * w; q[KOPF + 1]! += 0.6 * s * w; q[KOPF + 2]! += 0.16 * s * w;
  q[BRUST]! -= 0.3 * w; q[BRUST + 1]! += 0.42 * s * w; q[HUEFTE]! -= 0.13 * w; q[HUEFTE + 1]! += 0.16 * s * w;
  q[EL_L]! += 0.5 * w; q[EL_R]! += 0.5 * w; q[ARM_L + 2]! += 0.4 * w; q[ARM_R + 2]! -= 0.4 * w;
  q[KNIE_L]! += 0.22 * w; q[KNIE_R]! += 0.16 * w; q[BEIN_L]! -= 0.12 * w; q[BEIN_R]! -= 0.08 * w;
  return q;
}
const boden = (z: Z, liegt = false): Z => { z[1] = liegt ? tiefster(z) : tiefe(z); return z; };
const folge = (bilder: number, takt: number, f: (i: number) => Z): Folge => { const d = new Float32Array(bilder * SPALTEN); for (let i = 0; i < bilder; i++) d.set(f(i), i * SPALTEN); return { bilder, takt, d }; };
/**
 * Deckung: Rumpf und Arme vom Boxer, der Stand gerechnet. In der Aufnahme hüpft er von Fuß zu Fuß, und einzelne Bilder davon sehen aus, als kippte er um.
 * Hier steht der linke Fuß vorn, der rechte hinten, und die Knie wippen einmal je Umlauf.
 */
function deckung(t: number): Z {
  const a = aufnahme('deckung'); const p = (((t % 1) + 1) % 1) * a.bilder; const i = Math.floor(p) % a.bilder; const z = misch(bildVon('deckung', i), bildVon('deckung', (i + 1) % a.bilder), p - Math.floor(p));
  const w = Math.sin(t * Math.PI * 2); const m = aufnahme('deckung').d;
  for (let k = 0; k < 3; k++) { let q = 0; for (let j = 0; j < a.bilder; j++) q += m[j * SPALTEN + HUEFTE + k]!; z[HUEFTE + k] = q / a.bilder + (z[HUEFTE + k]! - q / a.bilder) * 0.35; }
  z.set([-0.56 - 0.05 * w, 0.1, 0.1], BEIN_L); z.set([0.02 - 0.05 * w, -0.25, -0.14], BEIN_R); z[KNIE_L] = 0.6 + 0.09 * w; z[KNIE_R] = 0.62 + 0.1 * w;
  return z;
}
const wacht = () => deckung(0);

/** Schlag mit Ausholen: am Anfang aus der Deckung heraus, am Ende wieder hinein. */
const hieb = (n: AufnahmeName): Folge => folge(30, 30, (i) => boden(misch(wacht(), bei(n, i / 29), Math.min(weich(i / 5), weich((29 - i) / 6)))));
const getroffen = (s: number): Folge => folge(16, 34, (i) => { const t = i / 15; return boden(einstecken(wacht(), s, Math.min(1, t * 5) * Math.exp(-Math.max(0, t - 0.2) * 3.4) * (1 - weich((t - 0.8) / 0.2)))); });
/** Benommen: Arme unten, der Kopf hängt, und der ganze Mensch schwankt. */
const benommen = (): Folge => folge(48, 26, (i) => { const a = (i / 48) * Math.PI * 2; const z = bildVon('steht', 0); const [si, co] = [Math.sin(a), Math.cos(a)]; z[HUEFTE]! += 0.05 * co; z[HUEFTE + 2]! += 0.07 * si; z[BRUST]! += 0.3 + 0.08 * co; z[BRUST + 2]! -= 0.12 * si; z[KOPF]! += 0.38 + 0.12 * Math.sin(a * 2); z[KOPF + 2]! += 0.2 * co; z[KNIE_L]! += 0.34 + 0.1 * si; z[KNIE_R]! += 0.34 - 0.1 * si; z[BEIN_L]! -= 0.2 + 0.05 * si; z[BEIN_R]! -= 0.12 - 0.05 * si; z[ARM_L]! -= 0.22; z[ARM_R]! -= 0.14; z[24]! -= 0.14; z[27]! -= 0.22; return boden(z); });
/** Die ersten Augenblicke gehören dem Treffer, dann übernimmt der Sturz. */
export const STURZ_BILDER = 40;
/** Auf dem Rücken fallen die Arme zur Seite: In der Aufnahme stützt er sich gerade auf, das sähe im Liegen aus, als schwebte er. */
function schlaff(z: Z, n: AufnahmeName, w: number): Z { if (n === 'stuerztRueck') for (const [k, ziel] of [[ARM_L, [0.1, 0, 0.8]], [ARM_R, [0.16, 0, -0.55]], [24, [0, 0, 0]], [27, [0, 0, 0]], [EL_L, [0.25]], [EL_R, [0.5]]] as const) ziel.forEach((v, i) => { z[k + i]! += (v - z[k + i]!) * w; }); return z; }
const stuerzt = (n: AufnahmeName, s: number): Folge => folge(STURZ_BILDER, 32, (i) => { const t = i / (STURZ_BILDER - 1); const hit = einstecken(wacht(), s, Math.min(1, i / 3)); return boden(schlaff(misch(hit, bei(n, (i - 3) / (STURZ_BILDER - 4)), weich((i - 2) / 9)), n, weich((t - 0.68) / 0.32)), t > 0.12); });
/** Liegen und atmen. */
const liegt = (n: AufnahmeName): Folge => folge(40, 11, (i) => { const a = (i / 40) * Math.PI * 2; const z = boden(schlaff(bei(n, 1), n, 1), true); z[BRUST]! += 0.018 * Math.sin(a); z[KOPF]! += 0.02 * Math.sin(a - 0.6); return z; });

export const RAUFFOLGEN = {
  rauft: (): Folge => folge(36, 36, (i) => boden(deckung(i / 36))),
  hiebA: () => hieb('hiebA'), hiebB: () => hieb('hiebB'), wurf: () => hieb('wurf'), getroffenL: () => getroffen(1), getroffenR: () => getroffen(-1), benommen,
  stuerztRueck: () => stuerzt('stuerztRueck', 1), stuerztVor: () => stuerzt('stuerztVor', -1), liegtRueck: () => liegt('stuerztRueck'), liegtVor: () => liegt('stuerztVor'),
} satisfies Record<string, () => Folge>;
/** Wo im Schlag das Ausholen aufhört und wo er trifft, 0 bis 1. Dazwischen liegt `schlag`, davor `ansage`, danach `erholt`. */
export const HIEBE = { hiebA: [0.44, aufnahme('hiebA').trifft], hiebB: [0.33, aufnahme('hiebB').trifft], wurf: [0.36, aufnahme('wurf').trifft] } as const;
export type HiebId = keyof typeof HIEBE;
/** Bild im Ablauf: `ansage`, `schlag` und `erholt` laufen je von 0 bis 1. */
export function hiebBild(id: HiebId, teil: 'ansage' | 'schlag' | 'erholt', t: number): number {
  const [a, b] = HIEBE[id]; const q = Math.max(0, Math.min(1, t));
  // Ausgeholt wird zügig, dann kurz gehalten: Das ist die Warnung.
  return 29 * (teil === 'ansage' ? a * (1 - (1 - Math.min(1, q * 1.5)) ** 2) : teil === 'schlag' ? a + (b - a) * Math.min(1, q * 1.4) : b + (1 - b) * q);
}

/** Flos vier Schläge der Reihe nach: links, rechts, Aufwärtshaken, Tritt. */
const FLO_FOLGE = ['linke', 'rechte', 'haken', 'tritt'] as const;
/** So lange nach dem Tippen trifft der Schlag: Erst fliegt die Faust, dann der andere. */
export const TRIFFT_NACH = [0.045, 0.045, 0.05, 0.07] as const;
/** Die Hand kommt schneller zurück als in der Aufnahme: Der nächste Schlag wartet schon. */
const ZURUECK = 1.7;
const VORLAUF = [0.13, 0.13, 0.16, 0.22] as const;
/** Haltung im Schlag Nummer `griff`, `t` Sekunden nach dem Tippen. Null, wenn er vorbei ist. `spiegelt` sich nie: Die Fäuste wechseln von selbst. */
export function floSchlag(griff: number, t: number): { d: Float32Array; g: number } | null {
  const n = FLO_FOLGE[griff]!; const a = aufnahme(n); const [mitte, vor, nach] = [a.trifft * a.dauer, VORLAUF[griff]!, TRIFFT_NACH[griff]!];
  const s = t < nach ? mitte - vor + (t / nach) * vor : mitte + (t - nach) * ZURUECK;
  if (s >= a.dauer) return null;
  return { d: boden(bei(n, s / a.dauer)), g: Math.min(1, t / 0.03) * weich((a.dauer - s) / 0.16) };
}
export const floDeckung = (uhr: number): Float32Array => boden(deckung(uhr / 1.05));
/** Flo steckt ein: `n` läuft von 1 auf 0. */
export const floTreffer = (z: Float32Array, n: number, seite: number): Float32Array => boden(einstecken(z, seite, Math.sin(Math.min(1, n) * Math.PI * 0.62)));
