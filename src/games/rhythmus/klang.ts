import type { Begleitung } from './lied';

/**
 * Die Musik, vollständig im Browser erzeugt. Die Begleitung wird kurz im Voraus eingeplant, die Melodie spielt der Spieler:
 * Jeder Treffer lässt genau seinen Ton erklingen, ein verpasster fehlt hörbar.
 */
let ctx: AudioContext | null = null;
let rausch: AudioBuffer | null = null;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export type Klang = {
  planen: (b: Begleitung, inSek: number, dauer: number) => void;
  /** Gibt eine Funktion zurück, die den Ton vorzeitig beendet. */
  ton: (midi: number, dauer: number, hell: boolean) => () => void;
  zaehlen: (betont: boolean) => void;
  daneben: () => void;
  aufraeumen: () => void;
};
const STUMM: Klang = { planen: () => {}, ton: () => () => {}, zaehlen: () => {}, daneben: () => {}, aufraeumen: () => {} };

/** Muss aus einer Berührung heraus aufgerufen werden, sonst gibt iOS keinen Ton frei. */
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
    rausch = c.createBuffer(1, c.sampleRate / 4, c.sampleRate);
    const d = rausch.getChannelData(0);
    // Rauschen aus einem festen Zahlengenerator: klingt gleich und braucht keine Datei.
    let s = 7;
    for (let i = 0; i < d.length; i++) {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      d[i] = s / 0x3fffffff - 1;
    }
  }
  const summe = c.createDynamicsCompressor();
  const pegel = c.createGain();
  pegel.gain.value = 0.8;
  summe.connect(pegel).connect(c.destination);

  const stimme = (form: OscillatorType, f: number, start: number, dauer: number, laut: number, bis = f) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = form;
    o.frequency.setValueAtTime(f, start);
    if (bis !== f) o.frequency.exponentialRampToValueAtTime(bis, start + dauer);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(laut, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    o.connect(g).connect(summe);
    o.start(start);
    o.stop(start + dauer + 0.03);
    return { o, g };
  };
  const zischen = (start: number, dauer: number, laut: number, hoch: number) => {
    const q = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    q.buffer = rausch;
    f.type = 'highpass';
    f.frequency.value = hoch;
    g.gain.setValueAtTime(laut, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    q.connect(f).connect(g).connect(summe);
    q.start(start);
    q.stop(start + dauer + 0.02);
  };

  return {
    planen(b, inSek, dauer) {
      const t = c.currentTime + Math.max(0, inSek);
      if (b.art === 'trommel') stimme('sine', 130, t, 0.2, 0.55, 45);
      else if (b.art === 'klatsch') zischen(t, 0.13, 0.22, 1400);
      else if (b.art === 'becken') zischen(t, 0.04, 0.06, 7000);
      else if (b.art === 'bass') stimme('triangle', hz(b.midi), t, dauer, 0.3);
      else stimme('sine', hz(b.midi), t, dauer, 0.05);
    },
    ton(midi, dauer, hell) {
      const t = c.currentTime;
      const lang = Math.max(0.28, dauer);
      const a = stimme('triangle', hz(midi + 12), t, lang, 0.34);
      const b = stimme(hell ? 'square' : 'sine', hz(midi + 24), t, lang * 0.6, hell ? 0.05 : 0.07);
      return () => {
        for (const { g, o } of [a, b]) {
          g.gain.cancelScheduledValues(c.currentTime);
          g.gain.setTargetAtTime(0.0001, c.currentTime, 0.03);
          o.stop(c.currentTime + 0.2);
        }
      };
    },
    zaehlen: (betont) => void stimme('square', betont ? 1320 : 880, c.currentTime, 0.06, 0.09),
    daneben: () => void stimme('sawtooth', 110, c.currentTime, 0.09, 0.1, 80),
    aufraeumen: () => summe.disconnect(),
  };
}
