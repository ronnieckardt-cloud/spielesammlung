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
