import { noten, type Instrument, type Note } from './musik';
import type { Epoche } from './waren';

/** Der Klang von Goldhafen: spielt die Noten aus `musik.ts` und ein paar Geräusche. Alles im Browser gerechnet, keine Tondateien. */
export type Laut = 'tak' | 'axt' | 'fall' | 'glocke' | 'wind' | 'knall' | 'wasser';
type Rezept = { teile: readonly [form: OscillatorType, faktor: number, laut: number][]; an: number; /** Nachklang in Sekunden, bei `halten` Ausklingen nach dem Ton. */ aus: number; halten?: boolean; filter?: number; zu?: number; beben?: number; hall: number; laut: number };
const REZEPT: Partial<Record<Instrument, Rezept>> = {
  laute: { teile: [['triangle', 1, 1], ['sawtooth', 1, 0.24], ['sine', 2, 0.3]], an: 0.004, aus: 1.1, filter: 3400, zu: 700, hall: 0.3, laut: 0.5 },
  cembalo: { teile: [['sawtooth', 1, 0.5], ['square', 2, 0.2], ['sawtooth', 4, 0.1]], an: 0.002, aus: 0.55, filter: 6500, zu: 1500, hall: 0.3, laut: 0.34 },
  klavier: { teile: [['triangle', 1, 1], ['sine', 2, 0.34], ['sine', 3, 0.12], ['sawtooth', 1.002, 0.12]], an: 0.003, aus: 1.3, filter: 4200, zu: 800, hall: 0.2, laut: 0.5 },
  epiano: { teile: [['sine', 1, 1], ['sine', 2.001, 0.24], ['sine', 7, 0.07]], an: 0.004, aus: 1.4, hall: 0.3, laut: 0.52 },
  synth: { teile: [['sawtooth', 1, 0.5], ['sawtooth', 1.007, 0.5]], an: 0.004, aus: 0.32, filter: 4200, zu: 700, hall: 0.4, laut: 0.4 },
  glas: { teile: [['sine', 1, 1], ['sine', 2.76, 0.24], ['sine', 5.4, 0.08], ['triangle', 0.5, 0.3]], an: 0.004, aus: 1.7, hall: 0.55, laut: 0.52 },
  floete: { teile: [['sine', 1, 1], ['triangle', 1, 0.34], ['sine', 2, 0.16]], an: 0.05, aus: 0.14, halten: true, beben: 0.006, hall: 0.4, laut: 0.42 },
  geige: { teile: [['sawtooth', 1, 0.6], ['sawtooth', 1.004, 0.4]], an: 0.07, aus: 0.2, halten: true, filter: 2600, zu: 2600, beben: 0.007, hall: 0.4, laut: 0.27 },
  horn: { teile: [['sawtooth', 1, 0.5], ['triangle', 1, 0.8]], an: 0.05, aus: 0.18, halten: true, filter: 1900, zu: 1200, beben: 0.003, hall: 0.35, laut: 0.5 },
  leit: { teile: [['triangle', 1, 0.8], ['square', 1.003, 0.16], ['sine', 2, 0.2]], an: 0.02, aus: 0.2, halten: true, filter: 3200, zu: 2400, beben: 0.005, hall: 0.35, laut: 0.42 },
  flaeche: { teile: [['sawtooth', 1, 0.4], ['sawtooth', 1.006, 0.4], ['sine', 0.5, 0.5]], an: 0.5, aus: 0.9, halten: true, filter: 1300, zu: 1300, hall: 0.6, laut: 0.26 },
  bass: { teile: [['triangle', 1, 1], ['sine', 2, 0.5], ['sawtooth', 1, 0.16]], an: 0.01, aus: 0.18, halten: true, filter: 1200, zu: 700, hall: 0.05, laut: 0.55 },
};

export type Band = { note: (n: Note, t: number, schlag: number) => void; laut: (l: Laut, t: number, staerke?: number, hoehe?: number) => void; staerke: (v: number, sek?: number) => void };
export function bandBauen(c: BaseAudioContext, ziel: AudioNode): Band {
  const summe = c.createGain(); summe.gain.value = 0.9;
  const deckel = c.createDynamicsCompressor(); deckel.threshold.value = -14; deckel.ratio.value = 3; deckel.attack.value = 0.005; deckel.release.value = 0.18;
  summe.connect(deckel).connect(ziel);
  // Ein kleiner Raum aus abklingendem Rauschen. Fester Würfel, damit es immer gleich klingt.
  let s = 7;
  const w = () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; };
  const raum = c.createConvolver(); const h = c.createBuffer(2, Math.floor(c.sampleRate * 1.7), c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let tief = 0; for (let i = 0; i < d.length; i++) { tief += (w() - tief) * 0.35; d[i] = tief * Math.pow(1 - i / d.length, 2.6); } }
  raum.buffer = h; const hall = c.createGain(); hall.gain.value = 0.55; hall.connect(raum).connect(summe);
  const rausch = c.createBuffer(1, c.sampleRate, c.sampleRate); { const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = w(); }

  const huelle = (t: number, an: number, laut: number, ende: number, haelt: number, wieviel: number) => {
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + an);
    if (haelt > 0) g.gain.setValueAtTime(laut, t + Math.max(an, haelt));
    g.gain.exponentialRampToValueAtTime(0.0001, ende);
    g.connect(summe); if (wieviel) { const z = c.createGain(); z.gain.value = wieviel; g.connect(z).connect(hall); }
    return g;
  };
  const geraeusch = (t: number, dauer: number, art: BiquadFilterType, von: number, bis: number, laut: number, an = 0.002, raumAnteil = 0.2, guete = 0.8) => {
    const q = c.createBufferSource(); q.buffer = rausch; q.loop = true; const f = c.createBiquadFilter(); f.type = art; f.Q.value = guete; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    q.connect(f).connect(huelle(t, an, laut, t + dauer, 0, raumAnteil)); q.start(t, (t * 7.3) % 0.9); q.stop(t + dauer + 0.02);
  };
  const schlagTon = (t: number, von: number, bis: number, dauer: number, laut: number, form: OscillatorType = 'sine', raumAnteil = 0.1) => {
    const o = c.createOscillator(); o.type = form; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(bis, t + dauer * 0.6);
    o.connect(huelle(t, 0.002, laut, t + dauer, 0, raumAnteil)); o.start(t); o.stop(t + dauer + 0.02);
  };
  return {
    note(n, t, schlag) {
      if (n.i === 'kick') return schlagTon(t, 130, 46, 0.26, n.l * 0.9);
      if (n.i === 'trommel') { schlagTon(t, 190, 95, 0.3, n.l * 0.7, 'sine', 0.3); return geraeusch(t, 0.07, 'bandpass', 900, 500, n.l * 0.3); }
      if (n.i === 'snare') { schlagTon(t, 220, 160, 0.1, n.l * 0.3, 'triangle'); return geraeusch(t, 0.17, 'highpass', 1500, 2500, n.l * 0.5); }
      if (n.i === 'hat' || n.i === 'schelle') return geraeusch(t, n.i === 'hat' ? 0.05 : 0.16, 'highpass', 7000, 8000, n.l * 0.5);
      const r = REZEPT[n.i]!;
      const f = 440 * Math.pow(2, (n.n - 69) / 12);
      const lang = n.d * schlag;
      const ende = r.halten ? t + lang + r.aus : t + Math.max(0.2, r.aus * Math.min(1.5, Math.pow(330 / f, 0.35)));
      const g = huelle(t, r.an, n.l * r.laut * 0.42, ende, r.halten ? lang : 0, r.hall);
      let ein: AudioNode = g;
      if (r.filter) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = 0.9; q.frequency.setValueAtTime(Math.min(18000, r.filter * Math.pow(f / 330, 0.4)), t); q.frequency.exponentialRampToValueAtTime(Math.max(300, r.zu! * Math.pow(f / 330, 0.4)), ende); q.connect(g); ein = q; }
      for (const [form, faktor, laut] of r.teile) {
        const o = c.createOscillator(); o.type = form; o.frequency.value = f * faktor;
        if (r.beben && lang > 0.3) { const v = c.createOscillator(); v.frequency.value = 5.2; const tief = c.createGain(); tief.gain.setValueAtTime(0, t); tief.gain.linearRampToValueAtTime(f * faktor * r.beben, t + 0.35); v.connect(tief).connect(o.frequency); v.start(t); v.stop(ende); }
        const z = c.createGain(); z.gain.value = laut; o.connect(z).connect(ein); o.start(t); o.stop(ende + 0.02);
      }
    },
    laut(l, t, staerke = 1, hoehe = 0) {
      const k = Math.pow(2, hoehe / 12);
      if (l === 'tak') { schlagTon(t, 820 * k, 560 * k, 0.09, 0.3 * staerke, 'triangle', 0.35); geraeusch(t, 0.03, 'bandpass', 2600 * k, 1800 * k, 0.24 * staerke); }
      else if (l === 'axt') { schlagTon(t, 300, 150, 0.12, 0.4 * staerke, 'triangle', 0.4); geraeusch(t, 0.06, 'bandpass', 1700, 700, 0.55 * staerke, 0.001, 0.4); }
      else if (l === 'fall') { geraeusch(t, 1.1, 'bandpass', 500, 2300, 0.32 * staerke, 0.7); schlagTon(t + 1.1, 90, 38, 0.5, 0.7 * staerke); geraeusch(t + 1.08, 0.5, 'lowpass', 1300, 200, 0.55 * staerke, 0.004, 0.4); }
      else if (l === 'glocke') for (const [f, v] of [[1, 1], [2.76, 0.4], [5.4, 0.16]] as const) schlagTon(t, 780 * k * f, 779 * k * f, 1.7 / f + 0.3, 0.16 * v * staerke, 'sine', 0.6);
      else if (l === 'wind') geraeusch(t, 1.1, 'bandpass', 350, 2600, 0.26 * staerke, 0.55, 0.4, 1.4);
      else if (l === 'wasser') geraeusch(t, 2.4, 'lowpass', 900, 380, 0.16 * staerke, 1.1, 0.1);
      else { schlagTon(t, 120, 40, 0.4, 0.4 * staerke); geraeusch(t + 0.02, 0.7, 'highpass', 1800, 5200, 0.16 * staerke, 0.004, 0.6); }
    },
    staerke(v, sek = 0.4) { summe.gain.cancelScheduledValues(c.currentTime); summe.gain.setTargetAtTime(v, c.currentTime, sek / 3); },
  };
}

/** Musik im Spiel: leise, langsam, mit langen Pausen dazwischen. Der Ton startet erst nach der ersten Berührung, sonst bleibt iOS stumm. */
export type Musik = { an: () => void; aus: () => void; epoche: (e: Epoche) => void; weg: () => void };
const SCHLAG = 60 / 82;
/** Ein Durchgang nur begleitet, einer mit Melodie, dann vier Takte Stille. */
const RUNDE = 36;
export function musikBauen(): Musik {
  let c: AudioContext | null = null;
  let band: Band | null = null;
  let e: Epoche = 0;
  let [takt, naechster, uhr, soll] = [0, 0, 0, false];
  const planen = () => {
    if (!c || !band || !soll || c.state !== 'running') return;
    if (naechster < c.currentTime) naechster = c.currentTime + 0.15;
    while (naechster < c.currentTime + 1.2) {
      const r = takt % RUNDE;
      if (r < 32) for (const n of noten(e, r, r < 16 ? 0.35 : 0.65)) band.note(n, naechster + n.s * SCHLAG, SCHLAG);
      naechster += 4 * SCHLAG; takt++;
    }
  };
  const sicht = () => { if (!c) return; if (document.hidden) void c.suspend(); else if (soll) void c.resume(); };
  document.addEventListener('visibilitychange', sicht);
  return {
    an() {
      soll = true;
      try {
        if (!c) { c = new AudioContext(); const g = c.createGain(); g.gain.value = 0.32; g.connect(c.destination); band = bandBauen(c, g); uhr = window.setInterval(planen, 250); }
        if (c.state !== 'running') void c.resume();
        band!.staerke(0.9, 1.5);
      } catch { c = null; }
    },
    aus() { soll = false; band?.staerke(0, 0.5); },
    epoche(q) { e = q; },
    weg() { soll = false; window.clearInterval(uhr); document.removeEventListener('visibilitychange', sicht); void c?.close().catch(() => {}); c = null; },
  };
}
