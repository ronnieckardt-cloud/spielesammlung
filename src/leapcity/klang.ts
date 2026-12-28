import { noten, STUECKE, type Instrument, type Note, type Stueck } from './musik';

/**
 * Klang von LEAP CITY: alles gerechnet, keine Tondatei. `musik.ts` schreibt die Noten, hier werden sie gespielt — Trommeln aus
 * vorberechneten Proben, Tasten und Bass aus Schwingungen, darüber das Knistern einer Schallplatte.
 */
type Laut = 'knatter' | 'klingel' | 'kichern' | 'pfft' | 'klatsch' | 'plopp' | 'pumpe' | 'zischt' | 'kick' | 'netz' | 'senf' | 'taucht' | 'quak' | 'funk' | 'umfall' | 'gitarre' | 'hau' | 'bong' | 'klirr' | 'wuff' | 'luft' | 'los' | 'laden' | 'feder' | 'gleiten' | 'stange' | 'schwung' | 'laub' | 'taler' | 'kauf' | 'essen' | 'huf' | 'rollen' | 'seite' | 'scratch' | 'turmuhr' | 'seil' | 'perfekt' | 'sprung' | 'landung' | 'stuetz' | 'griff' | 'sauber' | 'hart' | 'aua' | 'ansage' | 'kern' | 'ring' | 'geschafft' | 'schade' | 'knopf' | 'platsch' | 'wand' | 'huepf' | 'punkt' | 'fuss' | 'abgang' | 'stoss' | 'kissen' | 'pfiff' | 'aufzug';
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

export function klangBauen() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const c = new AC();
  const gain = (wert: number, ziel?: AudioNode) => { const g = c.createGain(); g.gain.value = wert; if (ziel) g.connect(ziel); return g; };
  const seite = (wo: number, ziel: AudioNode): AudioNode => { if (!c.createStereoPanner) return ziel; const p = c.createStereoPanner(); p.pan.value = wo; p.connect(ziel); return p; };
  const presse = c.createDynamicsCompressor();
  presse.threshold.value = -16; presse.ratio.value = 5; presse.attack.value = 0.004; presse.release.value = 0.16;
  // Dahinter eine Sicherung: Auch wenn Orgel, Trommel und Konfetti zusammenkommen, übersteuert nichts.
  const deckel = c.createDynamicsCompressor(); deckel.threshold.value = -5; deckel.knee.value = 0; deckel.ratio.value = 20; deckel.attack.value = 0.001; deckel.release.value = 0.09;
  presse.connect(gain(0.6, deckel)); deckel.connect(gain(0.95, c.destination));
  // In der Pause klingt die Musik wie aus dem Nebenzimmer: Ein Filter macht zu, das Stück läuft weiter.
  const decke = c.createBiquadFilter(); decke.type = 'lowpass'; decke.frequency.value = 12000; decke.Q.value = 0.4; decke.connect(presse);
  // Abgemischt für kleine Lautsprecher: Unter 48 Hertz bewegt ein iPhone nichts mehr, dafür trägt es zwischen 300 und 3000.
  const [tiefab, praesenz] = [c.createBiquadFilter(), c.createBiquadFilter()]; tiefab.type = 'highpass'; tiefab.frequency.value = 48; tiefab.Q.value = 0.7; praesenz.type = 'peaking'; praesenz.frequency.value = 2300; praesenz.Q.value = 0.7; praesenz.gain.value = 4; tiefab.connect(praesenz); praesenz.connect(decke);
  const [musik, effekte] = [gain(0.6, tiefab), gain(0.8, presse)];
  // Unter jeder Basstrommel duckt sich alles andere kurz weg. Das ist der Puls eines Beats.
  const bett = gain(1, musik);
  let saat = 7;
  const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const probe = (sek: number, f: (t: number, i: number) => number) => { const n = Math.floor(sek * c.sampleRate); const b = c.createBuffer(1, n, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = f(i / c.sampleRate, i); return b; };
  const rausch = probe(2, () => zufall() * 2 - 1);
  const zerr = (x: number) => Math.tanh(x * 1.8) / Math.tanh(1.8);
  let [p1, tief, hp, hp2] = [0, 0, 0, 0];
  const TROMMELN: Partial<Record<Instrument, AudioBuffer>> = {
    kick: probe(0.42, (t) => { p1 += (2 * Math.PI * (44 + 96 * Math.exp(-t * 34))) / c.sampleRate; return zerr(Math.sin(p1) * Math.exp(-t * 8) * 1.1 + (zufall() * 2 - 1) * Math.exp(-t * 420) * 0.45); }),
    snare: probe(0.3, (t) => { const r = zufall() * 2 - 1; tief += (r - tief) * 0.52; hp = r - tief; return zerr((Math.sin(2 * Math.PI * 186 * t * (1 - t * 0.5)) * Math.exp(-t * 24) * 0.75 + (tief * 0.8 + hp * 0.4) * Math.exp(-t * 17) * 0.8)); }),
    hat: probe(0.07, (t) => { const r = zufall() * 2 - 1; const e = r - hp2; hp2 = r; return e * 0.42 * Math.exp(-t * 74); }),
    offen: probe(0.34, (t) => { const r = zufall() * 2 - 1; const e = r - hp2; hp2 = r; return e * 0.36 * Math.exp(-t * 11); }),
    schnipp: probe(0.14, (t) => { const k = [0, 0.011, 0.023].reduce((a, q) => a + (t > q ? Math.exp(-(t - q) * 95) : 0), 0); return (zufall() * 2 - 1) * k * 0.4 * (0.6 + 0.4 * Math.sin(t * 9000)); }),
  };
  // Ein kleiner Hinterhof als Hall
  const hall = c.createConvolver();
  hall.buffer = (() => { const n = Math.floor(c.sampleRate * 1.1); const b = c.createBuffer(2, n, c.sampleRate); for (const k of [0, 1]) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += ((zufall() * 2 - 1) - l) * 0.45; d[i] = l * Math.exp((-i / n) * 6.2) * 0.5; } } return b; })();
  hall.connect(gain(0.55, bett));
  const tastenBus = c.createBiquadFilter(); tastenBus.type = 'lowpass'; tastenBus.frequency.value = 5200; tastenBus.connect(bett); tastenBus.connect(gain(0.35, hall));
  const flaechenBus = c.createBiquadFilter(); flaechenBus.type = 'lowpass'; flaechenBus.frequency.value = 1900; flaechenBus.connect(bett); flaechenBus.connect(gain(0.4, hall));
  const bassBus = c.createWaveShaper(); { const k = new Float32Array(257); for (let i = 0; i < 257; i++) k[i] = zerr((i / 128 - 1) * 2.4); bassBus.curve = k; } bassBus.connect(gain(0.23, bett));
  // Orgelpfeifen: Grundton, Oktaven und die Quinte darüber
  const orgelwelle = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.62, 0.34, 0.42, 0.06, 0.2, 0.02, 0.18]));
  const pfeifwelle = c.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, 0.16, 0.05]));

  const ton = (ziel: AudioNode, hz: number, t: number, dauer: number, laut: number, art: OscillatorType = 'sine', hin = hz, an = 0.006) => { const o = c.createOscillator(); const g = c.createGain(); o.type = art; o.frequency.setValueAtTime(hz, t); if (hin !== hz) o.frequency.exponentialRampToValueAtTime(Math.max(20, hin), t + dauer); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); o.connect(g).connect(ziel); o.start(t); o.stop(t + dauer + 0.05); };
  const zisch = (ziel: AudioNode, t: number, dauer: number, laut: number, von: number, bis: number, q = 1) => { const s = c.createBufferSource(); s.buffer = rausch; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + dauer); const g = c.createGain(); g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(f).connect(g).connect(ziel); s.start(t, (t * 7) % 1); s.stop(t + dauer + 0.05); };
  // Fahrtwind, Regen, Stimmengewirr und Brunnen laufen durch und werden nur lauter und leiser.
  const dauerton = (hz: number, q: number) => { const s = c.createBufferSource(); s.buffer = rausch; s.loop = true; s.loopEnd = 1.9; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; const g = gain(0, effekte); s.connect(f).connect(g); s.start(); return { f, g }; };
  const [wind, regen, stadt, brunnen] = [dauerton(500, 0.8), dauerton(3800, 0.4), dauerton(170, 0.7), dauerton(2300, 0.5)];
  // Freilauf: ein Kranz aus Klicks, der sich mit dem Rad dreht; darunter rollen die Reifen.
  const frei = (() => { const s = c.createBufferSource(); s.buffer = probe(1, (_t, i) => { const k = i % Math.floor(c.sampleRate / 26); return k < 90 ? (zufall() - 0.5) * Math.exp(-k / 22) * 1.5 : 0; }); s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4300; f.Q.value = 1.1; const g = gain(0, effekte); s.connect(f).connect(g); s.start(); return { s, g }; })();
  const reifen = dauerton(420, 0.6);
  // Gemurmel: Rauschen durch drei Vokalfilter, deren Lautstärke wie Silben zittert.
  const gemurmel = gain(0, effekte);
  for (const [hz, q, tempo] of [[430, 5, 3.1], [980, 7, 4.3], [620, 6, 2.3]] as const) { const s = c.createBufferSource(); s.buffer = rausch; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; const g = gain(0.5, gemurmel); const l = c.createOscillator(); l.frequency.value = tempo; l.connect(gain(0.42, g.gain as unknown as AudioNode)); s.connect(f).connect(g); s.start(); l.start(); }
  // Knistern: ein paar Staubkörner in der Rille, dazu ganz leises Rauschen
  { const n = c.createBufferSource(); let k = 0; n.buffer = probe(3.1, () => { if (zufall() < 0.00016) k = (zufall() - 0.5) * 1.6; k *= 0.82; return k + (zufall() - 0.5) * 0.012; }); n.loop = true; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900; n.connect(f).connect(gain(0.32, musik)); n.start(); }

  const huell = (t: number, an: number, laut: number, dauer: number, aus: number, ziel: AudioNode) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + an); g.gain.setTargetAtTime(laut * 0.35, t + an, dauer * 0.6); g.gain.setTargetAtTime(0, t + dauer, aus); g.connect(ziel); return g; };
  const osz = (t: number, bis: number, hz: number, art: OscillatorType | PeriodicWave, ziel: AudioNode, verstimmt = 0) => { const o = c.createOscillator(); if (art instanceof PeriodicWave) o.setPeriodicWave(art); else o.type = art; o.frequency.setValueAtTime(hz, t); o.detune.value = verstimmt; o.connect(ziel); o.start(t); o.stop(bis); return o; };
  function spielen(n: Note, t: number, schlag: number) {
    const d = n.d * schlag;
    const hz = midi(n.n);
    const buf = TROMMELN[n.i];
    if (buf) { const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = n.i === 'hat' ? 0.94 + (n.l * 7 % 1) * 0.12 : 1; const g = gain(n.l * { kick: 0.46, snare: 0.86, hat: 1, offen: 0.85, schnipp: 1 }[n.i as 'kick'], n.i === 'kick' ? musik : n.i === 'hat' ? seite(0.3, bett) : n.i === 'offen' ? seite(-0.3, bett) : bett); s.connect(g); if (n.i === 'snare' || n.i === 'schnipp') g.connect(gain(0.28, hall)); s.start(t); if (n.i === 'kick') { bett.gain.setTargetAtTime(0.5, t, 0.006); bett.gain.setTargetAtTime(1, t + 0.05, 0.1); } return; }
    // Wie am Klavier: tiefe Töne eher links, hohe eher rechts.
    const ort = n.i === 'bass' || n.i === 'flaeche' ? tastenBus : seite(Math.max(-0.65, Math.min(0.65, (n.n - 65) / 20)), tastenBus);
    switch (n.i) {
      case 'bass': { const g = huell(t, 0.01, n.l * 0.42, d, 0.05, bassBus); osz(t, t + d + 0.4, hz, 'sine', g); const h = gain(0.6, g); osz(t, t + d + 0.4, hz * 2, 'triangle', h); osz(t, t + d + 0.4, hz * 3, 'sine', gain(0.22, g)); break; }
      // Bühnenpiano: Ein zweiter Ton rüttelt am ersten, der Glockenklang ist nach einem Wimpernschlag vorbei.
      case 'tasten': { const g = huell(t, 0.004, n.l * 0.6, Math.max(0.25, d), 0.14, ort); const bis = t + Math.max(0.25, d) + 0.9; const o = osz(t, bis, hz, 'sine', g); const m = c.createGain(); m.gain.setValueAtTime(hz * 1.5 * n.l, t); m.gain.exponentialRampToValueAtTime(hz * 0.12, t + 0.32); m.connect(o.frequency); osz(t, bis, hz * 1.002, 'sine', m); break; }
      case 'zupf': { const g = huell(t, 0.003, n.l * 0.52, 0.09 + d * 0.3, 0.09, ort); osz(t, t + d + 0.7, hz, 'triangle', g); osz(t, t + d + 0.7, hz * 2, 'sine', gain(0.3, g), 6); break; }
      case 'flaeche': { const g = huell(t, 0.5, n.l * 0.17, d, 0.4, flaechenBus); for (const v of [-9, 8]) osz(t, t + d + 1.8, hz, 'sawtooth', g, v); break; }
      case 'orgel': { const g = huell(t, 0.008, n.l * 0.32, d, 0.05, ort); osz(t, t + d + 0.4, hz, orgelwelle, g); osz(t, t + d + 0.4, hz, orgelwelle, gain(0.5, g), 9); break; }
      default: { const g = huell(t, 0.05, n.l * 0.4, d, 0.08, ort); const o = osz(t, t + d + 0.5, hz, pfeifwelle, g); const v = osz(t, t + d + 0.5, 5.2, 'sine', gain(hz * 0.008, o.frequency as unknown as AudioNode)); void v; }
    }
  }
  let stueck: Stueck = 'altstadt';
  let [takt, taktAb] = [0, 0];
  let wartet: { n: Note; t: number }[] = [];
  const planen = (soll: Stueck, schwung: number) => {
    const jetzt = c.currentTime;
    if (taktAb < jetzt - 0.3) { taktAb = jetzt + 0.1; wartet = []; }
    while (taktAb < jetzt + 0.4) {
      // Gewechselt wird nur auf der Eins. Eine Jagd wartet nicht, bis die Strophe zu Ende ist, alles andere bis zum vierten Takt.
      if (soll !== stueck && (soll === 'jagd' || stueck === 'jagd' || takt % 4 === 0)) { if (soll === 'jagd') L.scratch(taktAb - 0.35 > jetzt ? taktAb - 0.35 : jetzt, 0); stueck = soll; takt = soll === 'jagd' ? 2 : 0; }
      const S = STUECKE[stueck];
      const schlag = 60 / S.bpm;
      for (const n of noten(stueck, takt, { schwung })) wartet.push({ n, t: taktAb + n.s * schlag });
      taktAb += S.schlaege * schlag; takt++;
    }
    const schlag = 60 / STUECKE[stueck].bpm;
    wartet = wartet.filter((q) => { if (q.t > jetzt + 0.18) return true; if (q.t > jetzt - 0.05) spielen(q.n, Math.max(jetzt, q.t), schlag); return false; });
  };
  const L: Record<Laut, (t: number, k: number) => void> = {
    luft: (t) => { zisch(effekte, t, 0.2, 0.2, 600, 2600, 1); ton(effekte, 420, t, 0.16, 0.08, 'triangle', 880); },
    // Treffer im Zeichentrick: ein Plopp, kein Knochen. Die Pfanne macht BONG.
    // Ein dumpfer Bums, darüber das Klatschen auf der Jacke. Mit der Folge wird er etwas heller.
    hau: (t, k) => { ton(effekte, 190 + k * 9, t, 0.13, 0.55, 'sine', 62, 0.002); ton(effekte, 420 + k * 22, t, 0.05, 0.16, 'triangle', 150, 0.002); zisch(effekte, t, 0.05, 0.5, 2600, 700, 0.8); zisch(effekte, t + 0.012, 0.09, 0.22, 900, 260, 0.7); },
    /** Jemand fällt um: erst die Knie, dann der Rest. */
    umfall: (t) => { ton(effekte, 130, t, 0.09, 0.26, 'sine', 70, 0.003); ton(effekte, 150, t + 0.13, 0.2, 0.5, 'sine', 48, 0.003); zisch(effekte, t + 0.13, 0.18, 0.3, 700, 180, 0.6); },
    /** Funkgerät: Rauschen geht auf, zwei Pieptöne, Rauschen geht zu. */
    funk: (t, k) => { zisch(effekte, t, k ? 0.08 : 0.16, 0.16, 3200, 1500, 1.4); if (!k) { ton(effekte, 1180, t + 0.15, 0.09, 0.09, 'square'); ton(effekte, 1560, t + 0.27, 0.14, 0.09, 'square'); zisch(effekte, t + 0.44, 0.1, 0.12, 2600, 1200, 1.4); } },
    bong: (t, k) => { for (const [h, l, d] of [[1, 0.2, 0.9], [2.4, 0.1, 0.6], [3.9, 0.06, 0.4]] as const) ton(effekte, (410 + k * 25) * h, t, d, l, 'sine'); zisch(effekte, t, 0.05, 0.25, 2400, 900, 2); },
    // Blaster klingen nach Spielzeug: ein Korken und ein Zischen, nie ein Knall.
    pfft: (t, k) => { ton(effekte, 520 - k * 260, t, 0.07, 0.17 + k * 0.1, 'triangle', 180 - k * 60, 0.002); zisch(effekte, t, 0.07 + k * 0.08, 0.2, 2400 - k * 1200, 700, 0.9); },
    kichern: (t) => { for (let i = 0; i < 5; i++) ton(effekte, 980 - i * 60 + (i % 2) * 210, t + i * 0.105, 0.075, 0.15, 'triangle', 760 - i * 40, 0.006); },
    plopp: (t) => { ton(effekte, 340, t, 0.09, 0.16, 'sine', 150, 0.002); zisch(effekte, t, 0.05, 0.12, 1600, 600, 1); },
    klatsch: (t, k) => { zisch(effekte, t, 0.09 + k * 0.16, 0.2 + k * 0.22, 1500 - k * 600, 320, 0.7); ton(effekte, 260 - k * 120, t, 0.08 + k * 0.1, 0.14 + k * 0.16, 'sine', 80, 0.002); },
    pumpe: (t) => { for (const i of [0, 1, 2]) zisch(effekte, t + i * 0.13, 0.09, 0.14, 700 + i * 260, 1500 + i * 300, 1.4); },
    klirr: (t) => { zisch(effekte, t, 0.16, 0.2, 5200, 3600, 2); for (let i = 0; i < 6; i++) ton(effekte, 2600 + ((i * 743) % 1900), t + i * 0.026, 0.12, 0.035, 'sine'); },
    wuff: (t) => { for (const q of [0, 0.2]) { ton(effekte, 300, t + q, 0.13, 0.22, 'sawtooth', 130); zisch(effekte, t + q, 0.1, 0.16, 900, 400, 1.4); } },
    laden: (t) => { for (let i = 0; i < 6; i++) ton(effekte, 1900 + i * 130, t + i * 0.07, 0.03, 0.035, 'square'); },
    // Markisen und Schirme federn wie ein Trampolin.
    feder: (t) => { ton(effekte, 120, t, 0.42, 0.34, 'sine', 420); ton(effekte, 240, t + 0.02, 0.3, 0.1, 'triangle', 760); zisch(effekte, t, 0.12, 0.2, 500, 1800, 0.8); },
    gleiten: (t) => zisch(effekte, t, 0.5, 0.18, 900, 2100, 0.9),
    stange: (t) => { ton(effekte, 1480, t, 0.5, 0.08, 'triangle', 1460); ton(effekte, 2210, t, 0.3, 0.04, 'sine'); zisch(effekte, t, 0.06, 0.2, 2600, 1200, 2); },
    /** Die Spielkarte an den Speichen. */
    knatter: (t, k) => zisch(effekte, t, 0.018, 0.09 + k * 0.06, 2300 + k * 900, 1300, 1.6),
    klingel: (t) => { for (const q of [0, 0.16]) for (const [h, l] of [[1, 0.11], [2.76, 0.05], [5.4, 0.02]] as const) ton(effekte, 1980 * h, t + q, 0.5, l, 'sine'); },
    schwung: (t) => zisch(effekte, t, 0.42, 0.28, 400, 2200, 1.4),
    laub: (t) => { for (let i = 0; i < 9; i++) zisch(effekte, t + i * 0.035, 0.09, 0.16, 3600 + ((i * 731) % 2400), 1800, 0.9); },
    taler: (t, k) => { const h = Math.min(12, k); ton(effekte, midi(83 + h), t, 0.09, 0.11, 'square'); ton(effekte, midi(88 + h), t + 0.07, 0.4, 0.12, 'triangle'); ton(effekte, midi(95 + h), t + 0.07, 0.25, 0.05, 'sine'); },
    kauf: (t) => { zisch(effekte, t, 0.05, 0.2, 5000, 3000, 2); [83, 88, 91, 95].forEach((n, i) => ton(effekte, midi(n), t + 0.06 + i * 0.05, 0.35, 0.08, 'triangle')); },
    essen: (t) => { for (const i of [0, 1, 2]) { zisch(effekte, t + i * 0.24, 0.07, 0.3, 1700, 600, 1.2); ton(effekte, 170, t + i * 0.24 + 0.02, 0.07, 0.1, 'triangle', 110); } },
    huf: (t, k) => { for (const i of [0, 1]) { ton(effekte, 900 - i * 160, t + i * 0.13, 0.05, 0.1 * k, 'triangle', 420); zisch(effekte, t + i * 0.13, 0.03, 0.16 * k, 2100, 1100, 3); } },
    rollen: (t, k) => { ton(effekte, 170, t, 0.16, 0.14 + 0.2 * k, 'sine', 70); zisch(effekte, t, 0.05, 0.14 + 0.1 * k, 1400, 500); },
    seite: (t) => { zisch(effekte, t, 0.28, 0.24, 2600, 5200, 0.7); [79, 83, 86, 91].forEach((n, i) => ton(effekte, midi(n), t + 0.12 + i * 0.09, 0.7, 0.08, 'triangle')); },
    // Der Plattenspieler ruckt: Das sagt „etwas Neues“, ohne ein Wort.
    scratch: (t) => { for (const [d, v, b] of [[0, 700, 2600], [0.11, 2400, 600], [0.2, 600, 3000], [0.33, 2800, 500]] as const) zisch(effekte, t + d, 0.1, 0.3, v, b, 5); },
    turmuhr: (t, k) => { for (let i = 0; i < k; i++) for (const [h, l, d] of [[1, 0.16, 3], [2.02, 0.09, 2.2], [2.98, 0.06, 1.5], [4.16, 0.035, 1]] as const) ton(effekte, 233 * h, t + i * 1.5, d, l, 'sine'); },
    seil: (t) => { zisch(effekte, t, 0.3, 0.2, 2600, 4200, 3); ton(effekte, 1400, t, 0.25, 0.05, 'triangle', 1900); },
    los: (t) => zisch(effekte, t, 0.12, 0.13, 3200, 900),
    perfekt: (t) => { zisch(effekte, t, 0.35, 0.24, 700, 3600, 0.8); ton(effekte, 660, t, 0.3, 0.09, 'triangle'); ton(effekte, 990, t + 0.06, 0.35, 0.08, 'triangle'); },
    // Eine Uhrfeder, die losschnellt: je mehr Spannung, desto tiefer der Schlag und höher der Ausklang.
    sprung: (t, k) => { zisch(effekte, t, 0.14, 0.1 + k * 0.12, 500, 1400 + k * 900); ton(effekte, 190 - k * 50, t, 0.14 + k * 0.1, 0.1 + k * 0.14, 'triangle', 380 + k * 460); if (k > 0.5) ton(effekte, 1180, t + 0.03, 0.35, 0.05, 'triangle', 1560); },
    landung: (t, k) => { ton(effekte, 120, t, 0.18 + k * 0.1, 0.16 + k * 0.25, 'sine', 45); zisch(effekte, t, 0.12 + k * 0.1, 0.1 + k * 0.15, 700, 200); },
    wand: (t) => zisch(effekte, t, 0.09, 0.14, 1200, 500),
    // Zwei Handflächen auf Stein, dann der Stoff im Vorbeiflug.
    stuetz: (t, k) => { for (const v of [0, 0.028]) { ton(effekte, 210, t + v, 0.07, 0.2, 'triangle', 90); zisch(effekte, t + v, 0.045, 0.24, 2600, 900); } zisch(effekte, t + 0.07, 0.16 + k * 0.12, 0.1 + k * 0.05, 700, 2100, 0.7); },
    griff: (t, k) => { for (const v of [0, 0.02]) zisch(effekte, t + v, 0.06, 0.2 + k * 0.08, 1700, 600); ton(effekte, 140, t, 0.12, 0.16 + k * 0.1, 'sine', 70); },
    sauber: (t, k) => { zisch(effekte, t, 0.34, 0.16 + k * 0.1, 420, 1500, 0.6); ton(effekte, 95, t, 0.1, 0.14, 'sine', 55); ton(effekte, 80, t + 0.17, 0.1, 0.12, 'sine', 50); ton(effekte, 784, t + 0.24, 0.16, 0.05, 'sine'); },
    hart: (t, k) => { ton(effekte, 110, t, 0.32, 0.36 + k * 0.14, 'sine', 34); zisch(effekte, t, 0.2, 0.3, 800, 160); zisch(effekte, t + 0.22, 0.2, 0.08, 500, 900, 0.8); },
    aua: (t) => { ton(effekte, 160, t, 0.22, 0.32, 'sawtooth', 60); zisch(effekte, t, 0.16, 0.25, 900, 250); },
    // Ein kräftiger Quintgriff, etwas verstimmt: Zoff übt noch.
    gitarre: (t) => { for (const [h, l] of [[110, 0.13], [165.6, 0.1], [221.5, 0.09], [330, 0.05]] as const) { ton(effekte, h, t, 0.75, l, 'sawtooth', h * 0.985); ton(effekte, h * 1.006, t, 0.6, l * 0.6, 'square'); } zisch(effekte, t, 0.12, 0.16, 2600, 700, 1.2); },
    ansage: (t) => { ton(effekte, 740, t, 0.09, 0.07, 'square'); ton(effekte, 880, t + 0.1, 0.12, 0.07, 'square'); },
    kern: (t) => [0, 4, 7, 12].forEach((n, i) => ton(effekte, midi(76 + n), t + i * 0.06, 0.35, 0.1, 'triangle')),
    ring: (t, k) => ton(effekte, midi(72 + (k % 12)), t, 0.32, 0.15, 'triangle'),
    geschafft: (t) => [0, 3, 7, 12, 15].forEach((n, i) => ton(effekte, midi(62 + n), t + i * 0.1, 0.7, 0.12, 'triangle')),
    schade: (t) => [5, 3, 0].forEach((n, i) => ton(effekte, midi(57 + n), t + i * 0.16, 0.4, 0.13, 'triangle')),
    knopf: (t) => ton(effekte, 620, t, 0.07, 0.08, 'triangle'),
    // Reifen und Kette: ein kurzer, satter Schlag, das Klappern sagt, wie hart es war.
    huepf: (t, k) => { zisch(effekte, t, 0.09, 0.16 + k * 0.12, 900, 340, 1.4); ton(effekte, 150, t, 0.1, 0.16 + k * 0.1, 'sine', 240 + k * 120); ton(effekte, 2300, t + 0.02, 0.03, 0.03, 'square'); },
    punkt: (t, k) => { ton(effekte, 190, t, 0.12, 0.26 + k * 0.1, 'sine', 90); zisch(effekte, t, 0.05, 0.22, 1500, 500, 1.2); for (let i = 0; i < 3; i++) ton(effekte, 1700 + i * 310, t + 0.03 + i * 0.028, 0.03, 0.028, 'square'); ton(effekte, midi(84), t + 0.05, 0.22, 0.06, 'triangle'); },
    fuss: (t) => { zisch(effekte, t, 0.12, 0.3, 800, 300, 1); ton(effekte, 330, t, 0.16, 0.14, 'triangle', 200); },
    abgang: (t) => { zisch(effekte, t, 0.45, 0.35, 1100, 200, 0.7); ton(effekte, 110, t, 0.3, 0.34, 'sine', 40); for (let i = 0; i < 8; i++) ton(effekte, 1200 + ((i * 487) % 1500), t + 0.05 + i * 0.06, 0.05, 0.045, 'square'); },
    stoss: (t, k) => { ton(effekte, 140, t, 0.14, 0.18 + k * 0.2, 'triangle', 60); for (let i = 0; i < 3; i++) ton(effekte, 1500 + i * 420, t + i * 0.022, 0.04, 0.03 + k * 0.03, 'square'); },
    kissen: (t) => { zisch(effekte, t, 0.9, 0.4, 700, 180, 0.6); ton(effekte, 90, t, 0.4, 0.3, 'sine', 40); },
    pfiff: (t) => { ton(effekte, 2350, t, 0.16, 0.05, 'square', 2480); ton(effekte, 2350, t + 0.2, 0.3, 0.05, 'square', 2420); },
    aufzug: (t) => { ton(effekte, 90, t, 2.3, 0.09, 'sawtooth', 130); ton(effekte, 181, t, 2.3, 0.04, 'square', 262); zisch(effekte, t + 2.2, 0.2, 0.3, 900, 300, 1); },
    platsch: (t, k) => { zisch(effekte, t, 0.5 + k * 0.5, 0.3 + k * 0.25, 1400, 260, 0.5); ton(effekte, 200, t, 0.3, 0.16 + k * 0.12, 'sine', 60); },
    taucht: (t, k) => { zisch(effekte, t, 0.28, 0.1 + k * 0.12, 900, 420, 0.8); },
    zischt: (t) => { zisch(effekte, t, 0.7, 0.16, 5200, 3600, 0.8); },
    kick: (t, k) => { ton(effekte, 170 + k * 60, t, 0.1, 0.4, 'sine', 70, 0.002); zisch(effekte, t, 0.05, 0.3, 1900, 600, 0.8); },
    netz: (t) => { zisch(effekte, t, 0.35, 0.3, 2400, 900, 0.7); ton(effekte, 120, t, 0.16, 0.2, 'sine', 60); },
    senf: (t) => { zisch(effekte, t, 0.16, 0.1, 700, 1300, 2.5); },
    quak: (t) => { for (const i of [0, 1]) { ton(effekte, 520, t + i * 0.16, 0.11, 0.09, 'sawtooth', 340); zisch(effekte, t + i * 0.16, 0.1, 0.08, 900, 700, 3); } },
  };
  let [hufUhr, vogelUhr] = [0, 0];
  return {
    an(name: Laut, k = 0) { if (c.state === 'running') L[name](c.currentTime + 0.005, k); },
    wecken() { if (c.state !== 'running') void c.resume(); },
    laut(m: number, e: number) { musik.gain.setTargetAtTime(m, c.currentTime, 0.1); effekte.gain.setTargetAtTime(e, c.currentTime, 0.1); },
    lage(o: { tempo: number; schwung: number; luft: boolean; regen: number; hoehe: number; stumm: boolean; stueck: Stueck; nacht: boolean; /** Wie nah Leute, Brunnen und Kutschen sind, je 0 bis 1. */ leute: number; brunnen: number; kutsche: number; /** Auf dem Rad: Rolltempo am Boden, und ob Flo gerade tritt. */ roll?: number; tritt?: boolean }) {
      if (c.state !== 'running') return;
      const t = c.currentTime;
      const da = o.stumm ? 0 : 1;
      const w = o.luft ? da * Math.min(1, o.tempo / 45) : 0;
      wind.g.gain.setTargetAtTime(w * w * 0.5, t, 0.12); wind.f.frequency.setTargetAtTime(350 + w * 1300, t, 0.12);
      regen.g.gain.setTargetAtTime(da * o.regen * 0.055, t, 0.6);
      const roll = da * (o.roll ?? 0);
      frei.s.playbackRate.setTargetAtTime(Math.max(0.2, roll / 5.5), t, 0.08); frei.g.gain.setTargetAtTime(roll > 0.6 && !o.tritt ? 0.34 : 0, t, 0.03);
      reifen.g.gain.setTargetAtTime(Math.min(1, roll / 13) * 0.12, t, 0.08); reifen.f.frequency.setTargetAtTime(260 + roll * 34, t, 0.1);
      stadt.g.gain.setTargetAtTime(da * 0.07 * Math.max(0.12, 1 - o.hoehe / 60), t, 0.5);
      brunnen.g.gain.setTargetAtTime(da * o.brunnen * 0.05, t, 0.4);
      gemurmel.gain.setTargetAtTime(da * o.leute * 0.2, t, 0.5);
      decke.frequency.setTargetAtTime(o.stumm ? 700 : o.nacht ? 7000 : 14000, t, 0.25);
      if (da && o.kutsche > 0.05 && t > hufUhr) { hufUhr = t + 0.36; L.huf(t, o.kutsche); }
      // Vögel am Tag, vor allem weg vom Gedränge
      if (da && !o.nacht && o.regen < 0.3 && t > vogelUhr) { vogelUhr = t + 2.5 + zufall() * 6; const h = 2600 + zufall() * 1500; const n = 2 + Math.floor(zufall() * 4); for (let i = 0; i < n; i++) ton(effekte, h * (1 + 0.12 * Math.sin(i * 2)), t + i * 0.13, 0.09, 0.012, 'sine', h * (1.1 + zufall() * 0.25)); }
      planen(o.stueck, o.schwung);
    },
    stueck: () => stueck,
    ruhe(an: boolean) { if (an) void c.suspend(); else void c.resume(); },
    ende() { void c.close(); },
  };
}
export type Klang = NonNullable<ReturnType<typeof klangBauen>>;
