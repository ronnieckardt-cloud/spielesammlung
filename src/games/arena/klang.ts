import type { Meldung } from './logik';

/** Die Geräusche der Arena, im Browser erzeugt. Muss aus einer Berührung heraus gestartet werden, sonst bleibt iOS stumm. */
let ctx: AudioContext | null = null;
let rausch: AudioBuffer | null = null;

export type Klang = { melden: (m: Meldung) => void; tipp: () => void; superkraft: () => void };
const STUMM: Klang = { melden: () => {}, tipp: () => {}, superkraft: () => {} };

export function klangStarten(an: boolean): Klang {
  if (!an) return STUMM;
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
  } catch {
    return STUMM;
  }
  const c = ctx;
  if (!rausch) {
    rausch = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
    const d = rausch.getChannelData(0);
    let s = 9;
    for (let i = 0; i < d.length; i++) {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      d[i] = s / 0x3fffffff - 1;
    }
  }
  const summe = c.createDynamicsCompressor();
  const pegel = c.createGain();
  pegel.gain.value = 0.7;
  summe.connect(pegel).connect(c.destination);
  const ton = (form: OscillatorType, von: number, bis: number, dauer: number, laut: number, spaeter = 0) => {
    const t = c.currentTime + spaeter;
    const [o, g] = [c.createOscillator(), c.createGain()];
    o.type = form;
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(laut, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(summe);
    o.start(t);
    o.stop(t + dauer + 0.02);
  };
  const zisch = (art: BiquadFilterType, von: number, bis: number, dauer: number, laut: number) => {
    const t = c.currentTime;
    const [q, f, g] = [c.createBufferSource(), c.createBiquadFilter(), c.createGain()];
    q.buffer = rausch;
    f.type = art;
    f.frequency.setValueAtTime(von, t);
    f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(laut, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q.connect(f).connect(g).connect(summe);
    q.start(t);
    q.stop(t + dauer + 0.02);
  };
  /** Dasselbe Geräusch nie dichter als `ms`: Zehn Treffer im selben Bild wären sonst ein Knall. */
  const zuletzt = new Map<string, number>();
  const frei = (n: string, ms: number) => {
    const t = c.currentTime * 1000;
    if (t - (zuletzt.get(n) ?? -9999) < ms) return false;
    zuletzt.set(n, t);
    return true;
  };
  let hoch = 0;
  const akkord = (f: readonly number[], schritt: number, laut = 0.16) => f.forEach((x, i) => ton('triangle', x, x, 0.3, laut, i * schritt));
  return {
    tipp: () => ton('triangle', 520, 700, 0.08, 0.16),
    superkraft: () => { ton('sawtooth', 180, 900, 0.3, 0.12); zisch('bandpass', 500, 4000, 0.35, 0.2); },
    melden(m) {
      if (m.art === 'schuss') { if (frei('s', 60)) ton('sine', 620 + (hoch = (hoch + 1) % 3) * 40, 240, 0.075, 0.13); }
      else if (m.art === 'treffer') { if (frei('t', 45)) zisch('lowpass', m.stark ? 3200 : 1800, 300, 0.09, m.stark ? 0.3 : 0.17); }
      else if (m.art === 'besiegt') { zisch('lowpass', 2600, 160, 0.26, 0.36); ton('square', 300, 90, 0.16, 0.07); ton('triangle', 1300, 1900, 0.12, 0.07, 0.05); if (m.wer === 'boss') { zisch('lowpass', 900, 50, 0.9, 0.7); akkord([523, 659, 784, 1047, 1319], 0.11); } }
      else if (m.art === 'autsch') { ton('sawtooth', 260, 85, 0.28, 0.2); zisch('lowpass', 900, 120, 0.2, 0.25); }
      else if (m.art === 'schild') { ton('sine', 900, 2200, 0.16, 0.2); zisch('highpass', 3000, 7000, 0.12, 0.14); }
      else if (m.art === 'ansage') { if (m.tun === 'sturm' && frei('a', 200)) ton('sawtooth', 110, 260, 0.6, 0.05); else if (m.tun !== 'jagd' && frei('a', 200)) ton('sine', 380, 560, 0.18, 0.05); }
      else if (m.art === 'feuer') { if (frei('f', 60)) ton('square', 240, 130, 0.12, 0.06); }
      else if (m.art === 'landung') { if (frei('l', 60)) { ton('sine', 150, 48, 0.18, m.r > 1.2 ? 0.5 : 0.22); zisch('lowpass', 600, 90, 0.12, 0.15); } }
      else if (m.art === 'kette') { if (frei('k', 70)) zisch('highpass', 6000, 1500, 0.08, 0.12); }
      else if (m.art === 'super') { zisch('lowpass', 1800, 60, 0.6, 0.6); ton('sine', 170, 38, 0.5, 0.5); }
      else if (m.art === 'superbereit') akkord([784, 1175], 0.07, 0.12);
      else if (m.art === 'heilt') akkord([659, 988], 0.07);
      else if (m.art === 'raumfrei') akkord([523, 659, 784, 1047], 0.08);
      else if (m.art === 'boss') { ton('sawtooth', 70, 60, 0.9, 0.2); ton('sawtooth', 105, 90, 0.9, 0.14, 0.1); }
      else if (m.art === 'durch') zisch('bandpass', 400, 2400, 0.35, 0.2);
      else if (m.art === 'ende') akkord([440, 370, 294, 220], 0.16);
    },
  };
}
