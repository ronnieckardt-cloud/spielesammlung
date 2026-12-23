import { rng, saatAus } from '../../core/rng';
import type { Zufall } from '../../core/rng';

/** Ein Ton der Melodie. Zeiten in Schlägen, `midi` als Tonhöhe, `spur` von links nach rechts. */
export type Note = { schlag: number; laenge: number; midi: number; spur: number; lang: boolean };
export type Begleitung = { schlag: number; art: 'bass' | 'flaeche' | 'trommel' | 'klatsch' | 'becken'; midi: number; laenge: number };
export type Lied = {
  level: number;
  name: string;
  bpm: number;
  spuren: 3 | 4;
  schlaege: number;
  noten: readonly Note[];
  begleitung: readonly Begleitung[];
};

/** Fünf Töne ohne Halbtonschritte: Darin klingt jede Folge richtig, auch eine erwürfelte. */
const DUR = [0, 2, 4, 7, 9];
const MOLL = [0, 3, 5, 7, 10];
type Akkord = readonly [grund: number, moll: boolean];
const FOLGEN_DUR: readonly (readonly Akkord[])[] = [
  [[0, false], [7, false], [9, true], [5, false]],
  [[0, false], [9, true], [5, false], [7, false]],
  [[0, false], [5, false], [0, false], [7, false]],
  [[9, true], [5, false], [0, false], [7, false]],
];
const FOLGEN_MOLL: readonly (readonly Akkord[])[] = [
  [[0, true], [8, false], [3, false], [10, false]],
  [[0, true], [10, false], [8, false], [10, false]],
  [[0, true], [5, true], [3, false], [10, false]],
];

/** Wo im Takt gespielt wird, in Achteln. */
const RHYTHMEN: readonly (readonly (readonly number[])[])[] = [
  [[0, 4], [0, 2, 4], [0, 4, 6], [0, 2, 4, 6]],
  [[0, 2, 4, 6], [0, 2, 4, 5, 6], [0, 2, 3, 4, 6], [0, 3, 4, 6], [0, 1, 2, 4, 6]],
  [[0, 1, 2, 4, 5, 6], [0, 3, 6, 7], [0, 2, 3, 4, 6, 7], [0, 1, 3, 4, 6], [0, 2, 3, 5, 6]],
];

const NAMEN_A = ['Sonnen', 'Mond', 'Regen', 'Sternen', 'Wüsten', 'Insel', 'Dschungel', 'Schnee', 'Feuer', 'Wolken', 'Meeres', 'Neon'];
const NAMEN_B = ['tanz', 'parade', 'beat', 'marsch', 'hüpfer', 'express', 'fest', 'swing', 'welle', 'party'];

export const AB_LANG = 3;
export const AB_VIER = 6;

export function planFuerLevel(level: number) {
  return {
    // Bei 138 liegen zwei Achtel noch 0,217 s auseinander: Mehr schafft ein einzelner Daumen nicht sicher.
    bpm: Math.min(138, 84 + 3 * (level - 1)),
    spuren: (level >= AB_VIER ? 4 : 3) as 3 | 4,
    /** Anteil der mittleren und der schweren Rhythmen. */
    mittel: Math.min(1, Math.max(0, (level - 1) * 0.16)),
    schwer: Math.min(0.75, Math.max(0, (level - 8) * 0.07)),
    lang: level >= AB_LANG,
  };
}

const TONSTUFEN = 9;

/** Vier Takte: Frage, Antwort, noch einmal die Frage und ein ruhiger Schluss. Das Wiederholte macht aus Zufall ein Lied. */
function satz(z: Zufall, level: number, leicht: boolean): { achtel: number; stufe: number }[] {
  const plan = planFuerLevel(level);
  const takt = () => z.waehlen(RHYTHMEN[!leicht && z.zahl() < plan.schwer ? 2 : z.zahl() < plan.mittel ? 1 : 0]!);
  let stufe = 2 + z.ganzzahl(5);
  const singen = (rhythmus: readonly number[], versatz: number) =>
    rhythmus.map((a) => {
      const sprung = z.waehlen([-2, -1, -1, 1, 1, 2, a % 4 ? 0 : 3]);
      stufe += sprung;
      if (stufe < 0 || stufe >= TONSTUFEN) stufe -= 2 * sprung;
      return { achtel: versatz + a, stufe };
    });
  const frage = singen(takt(), 0);
  const antwort = singen(takt(), 8);
  const schluss = singen([0, 2, 4], 24);
  // Der letzte Ton ist der Grundton, sonst klingt das Ende wie abgebrochen.
  schluss[2]!.stufe = schluss[2]!.stufe < 3 ? 0 : 5;
  return [...frage, ...antwort, ...frage.map((n) => ({ ...n, achtel: n.achtel + 16 })), ...schluss];
}

export function liedBauen(level: number): Lied {
  const plan = planFuerLevel(level);
  const z = rng(saatAus('rhythmus', level));
  const moll = z.zahl() < 0.4;
  const leiter = moll ? MOLL : DUR;
  const grund = 57 + z.ganzzahl(8);
  const folge = z.waehlen(moll ? FOLGEN_MOLL : FOLGEN_DUR);
  const [a, b] = [satz(z, level, false), satz(z, level, true)];
  // Schnelle Lieder bekommen mehr Takte, damit jedes rund eine Dreiviertelminute dauert.
  const form = plan.bpm < 100 ? [a, a, b, a] : plan.bpm < 122 ? [a, a, b, a, a] : [a, a, b, a, b, a];
  const roh = form.flatMap((s, k) => s.map((n) => ({ ...n, achtel: n.achtel + k * 32 })));
  const [tief, hoch] = [Math.min(...roh.map((n) => n.stufe)), Math.max(...roh.map((n) => n.stufe))];

  const noten = roh.map((n, i): Note => {
    const luecke = (roh[i + 1]?.achtel ?? form.length * 32) - n.achtel;
    const lang = plan.lang && luecke >= 4;
    return {
      schlag: n.achtel / 2,
      // Nach einem gehaltenen Ton bleibt mindestens ein Schlag, um den Daumen zu versetzen.
      laenge: lang ? luecke / 2 - 1 : Math.min(1, luecke / 2),
      midi: grund + leiter[n.stufe % 5]! + 12 * Math.floor(n.stufe / 5),
      // Tiefe Töne links, hohe rechts: Man spielt wirklich die Melodie und nicht irgendwelche Tasten.
      spur: Math.min(plan.spuren - 1, Math.floor(((n.stufe - tief) / (hoch - tief + 1)) * plan.spuren)),
      lang,
    };
  });

  const takte = form.length * 4;
  const begleitung: Begleitung[] = [];
  for (let t = 0; t < takte; t++) {
    const [akkord, m] = folge[t % 4]!;
    const s = t * 4;
    const tiefton = grund + akkord - 24 + (grund + akkord > 64 ? -12 : 0);
    for (const k of [0, 1.5, 2, 3]) begleitung.push({ schlag: s + k, art: 'bass', midi: tiefton + (k === 3 ? 7 : 0), laenge: 0.8 });
    for (const k of [0, m ? 3 : 4, 7]) begleitung.push({ schlag: s, art: 'flaeche', midi: grund + akkord - 12 + k, laenge: 3.9 });
    for (const k of [0, 2]) begleitung.push({ schlag: s + k, art: 'trommel', midi: 0, laenge: 0 });
    for (const k of [1, 3]) begleitung.push({ schlag: s + k, art: 'klatsch', midi: 0, laenge: 0 });
    for (let k = 0; k < 4; k += 0.5) begleitung.push({ schlag: s + k, art: 'becken', midi: 0, laenge: 0 });
  }
  begleitung.sort((x, y) => x.schlag - y.schlag);
  const n = level - 1;
  return { level, name: NAMEN_A[n % 12]! + NAMEN_B[(n * 7 + Math.floor(n / 12)) % 10]!, bpm: plan.bpm, spuren: plan.spuren, schlaege: takte * 4, noten, begleitung };
}
