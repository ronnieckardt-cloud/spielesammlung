/** Hupe, Bellen und Motor, im Browser erzeugt. Startet erst aus einer Berührung heraus, sonst bleibt iOS stumm. */
let ctx: AudioContext | null = null;
let motor: { o: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;

function bereit(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}
function ton(form: OscillatorType, von: number, bis: number, dauer: number, laut: number, spaeter = 0) {
  const c = bereit();
  if (!c) return;
  const t = c.currentTime + spaeter;
  const [o, f, g] = [c.createOscillator(), c.createBiquadFilter(), c.createGain()];
  o.type = form;
  o.frequency.setValueAtTime(von, t);
  o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  f.type = 'lowpass';
  f.frequency.value = 1500;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.015);
  g.gain.setValueAtTime(laut, t + dauer * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(f).connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dauer + 0.02);
}
export function hupe(fern = false) {
  const l = fern ? 0.035 : 0.09;
  for (const s of [0, 0.17]) {
    ton('square', fern ? 392 : 440, fern ? 392 : 440, s ? 0.26 : 0.12, l, s);
    ton('square', fern ? 494 : 554, fern ? 494 : 554, s ? 0.26 : 0.12, l * 0.7, s);
  }
}
export function wuff() {
  for (const s of [0, 0.22]) ton('sawtooth', 420, 170, 0.12, 0.13, s);
}
export function motorAn(an: boolean) {
  if (!an) {
    if (motor && ctx) {
      motor.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      const m = motor;
      window.setTimeout(() => { m.o.stop(); m.o2.stop(); }, 400);
    }
    motor = null;
    return;
  }
  const c = bereit();
  if (!c || motor) return;
  const [o, o2, f, g] = [c.createOscillator(), c.createOscillator(), c.createBiquadFilter(), c.createGain()];
  o.type = 'sawtooth';
  o2.type = 'triangle';
  f.type = 'lowpass';
  f.frequency.value = 260;
  g.gain.value = 0;
  o.connect(f);
  o2.connect(f);
  f.connect(g).connect(c.destination);
  o.start();
  o2.start();
  motor = { o, o2, f, g };
}
export function motorTempo(tempo: number) {
  if (!motor || !ctx) return;
  const t = ctx.currentTime;
  const n = 42 + tempo * 7.5;
  motor.o.frequency.setTargetAtTime(n, t, 0.09);
  motor.o2.frequency.setTargetAtTime(n * 1.5, t, 0.09);
  motor.f.frequency.setTargetAtTime(210 + tempo * 42, t, 0.1);
  motor.g.gain.setTargetAtTime(0.028 + tempo * 0.0022, t, 0.12);
}

export const boing = () => ton('sine', 150, 460, 0.24, 0.16);
export const quak = () => { for (const s of [0, 0.13]) ton('sawtooth', 720, 520, 0.09, 0.05, s); };

let rauschen: AudioBuffer | null = null;
function rauschQuelle(c: AudioContext): AudioBufferSourceNode {
  if (!rauschen) {
    rauschen = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = rauschen.getChannelData(0);
    let n = 7;
    for (let i = 0; i < d.length; i++) d[i] = (n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff) / 0x3fffffff - 1;
  }
  const q = c.createBufferSource();
  q.buffer = rauschen;
  q.loop = true;
  return q;
}
/** Ein kurzes Rauschen: aufspritzendes Wasser oder viele Flügel. */
export function rausch(tief: number, dauer: number, laut: number) {
  const c = bereit();
  if (!c) return;
  const [q, f, g, t] = [rauschQuelle(c), c.createBiquadFilter(), c.createGain(), c.currentTime];
  f.type = 'bandpass';
  f.frequency.value = tief;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  q.connect(f).connect(g).connect(c.destination);
  q.start(t);
  q.stop(t + dauer + 0.05);
}
let prasseln: { q: AudioBufferSourceNode; g: GainNode } | null = null;
/** Leises Prasseln, solange es regnet. 0 schaltet ab. */
export function regenKlang(staerke: number) {
  if (staerke <= 0.01) {
    prasseln?.q.stop();
    prasseln = null;
    return;
  }
  const c = ctx;
  // Erst wenn schon einmal etwas geklungen hat: Ohne Berührung bleibt iOS stumm.
  if (!c || c.state !== 'running') return;
  if (!prasseln) {
    const [q, f, g] = [rauschQuelle(c), c.createBiquadFilter(), c.createGain()];
    f.type = 'lowpass';
    f.frequency.value = 1900;
    g.gain.value = 0;
    q.connect(f).connect(g).connect(c.destination);
    q.start();
    prasseln = { q, g };
  }
  prasseln.g.gain.setTargetAtTime(staerke * 0.022, c.currentTime, 0.4);
}
/** Die Drehorgel: ein kleiner Walzer, selbst ausgedacht, zweimal durch. */
export function drehorgel() {
  const N = [0, 4, 7, 12, 11, 7, 9, 5, 9, 7, 4, 0, 2, 5, 11, 12, 7, 4, 5, 9, 12, 11, 7, 11, 12, 7, 4, 0];
  const hz = (n: number) => 392 * 2 ** (n / 12);
  for (let k = 0; k < 2; k++) N.forEach((n, i) => {
    const t = (k * N.length + i) * 0.27 + 0.1;
    ton('square', hz(n), hz(n), 0.24, 0.035, t);
    ton('triangle', hz(n + 12), hz(n + 12), 0.2, 0.03, t);
    if (i % 3 === 0) ton('triangle', hz([0, 0, 5, 7, 0, 7, 5, 7, 0, 0][i / 3]! - 24), hz([0, 0, 5, 7, 0, 7, 5, 7, 0, 0][i / 3]! - 24), 0.3, 0.07, t);
  });
}
