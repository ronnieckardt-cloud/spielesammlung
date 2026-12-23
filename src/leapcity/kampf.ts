import type { Held } from './bewegung';
import { bodenHoehe, hinaus, nahe, randHoehe } from './stadt';

/**
 * Kampf gegen durchgedrehte Wartungsroboter — rein, getestet. Menschen greifen hier nie an und werden nie getroffen.
 *
 * Jeder Angriff kündigt sich an (`holtAus`). Wer in diesem Augenblick ausweicht, kontert: Die Zeit wird kurz langsam und
 * der nächste Schlag sitzt doppelt. Nie mehr als zwei Roboter holen gleichzeitig aus.
 */
export type RoboArt = 'greifer' | 'brocken' | 'flitzer' | 'spucker' | 'koloss';
export type RoboZustand = 'sucht' | 'jagt' | 'holtAus' | 'schlaegt' | 'taumelt' | 'benommen' | 'aus';
export type Robo = { nr: number; art: RoboArt; x: number; y: number; z: number; vx: number; vz: number; vy: number; blick: number; leben: number; zustand: RoboZustand; uhr: number; pause: number; heim: { x: number; z: number }; phase: number; getroffen: number };
export type Kugel = { x: number; y: number; z: number; vx: number; vy: number; vz: number; alter: number };
export type Kampf = { robos: Robo[]; kugeln: Kugel[]; combo: number; comboUhr: number; schlag: number; schlagArt: number; ausweichen: number; konter: number; schutz: number; zeitlupe: number; naechste: number };
export const WERTE: Record<RoboArt, { leben: number; tempo: number; reich: number; aushol: number; schaden: number; pause: number; r: number; masse: number; xp: number }> = {
  greifer: { leben: 6, tempo: 3.6, reich: 2.1, aushol: 0.62, schaden: 10, pause: 1.5, r: 0.7, masse: 1, xp: 12 },
  brocken: { leben: 16, tempo: 2.1, reich: 3, aushol: 1, schaden: 22, pause: 2.2, r: 1.15, masse: 3, xp: 30 },
  flitzer: { leben: 5, tempo: 7.2, reich: 2.2, aushol: 0.42, schaden: 8, pause: 1.7, r: 0.6, masse: 0.7, xp: 15 },
  spucker: { leben: 5, tempo: 2.8, reich: 17, aushol: 0.85, schaden: 9, pause: 2.4, r: 0.7, masse: 1, xp: 18 },
  koloss: { leben: 60, tempo: 2.6, reich: 4.6, aushol: 1.1, schaden: 24, pause: 1.6, r: 2.1, masse: 12, xp: 200 },
};
export const KAMPF_LEER = (): Kampf => ({ robos: [], kugeln: [], combo: 0, comboUhr: 0, schlag: 0, schlagArt: 0, ausweichen: 0, konter: 0, schutz: 0, zeitlupe: 0, naechste: 1 });
export const SICHT = 24;

export function robosSetzen(k: Kampf, arten: readonly RoboArt[], ort: { x: number; y: number; z: number }, r = 6): Kampf {
  let nr = k.naechste;
  const neu = arten.map((art, i): Robo => {
    const a = (i / arten.length) * Math.PI * 2 + 0.4;
    const weit = art === 'koloss' ? 0 : r * (0.6 + (i % 3) * 0.2);
    const [x, z] = [ort.x + Math.cos(a) * weit, ort.z + Math.sin(a) * weit];
    return { nr: nr++, art, x, y: ort.y, z, vx: 0, vz: 0, vy: 0, blick: a, leben: WERTE[art].leben, zustand: 'sucht', uhr: i * 0.7, pause: 0.6 + i * 0.35, heim: { x: ort.x, z: ort.z }, phase: 0, getroffen: 0 };
  });
  return { ...k, robos: [...k.robos, ...neu], naechste: nr };
}

export type KampfEreignis = { was: 'treffer' | 'umgehauen' | 'aua' | 'konter' | 'stampf' | 'ansage' | 'schuss' | 'phase' | 'daneben'; x: number; y: number; z: number; art?: RoboArt; schaden?: number };
export type KampfEingabe = { /** Wie weh ein Treffer tut, je nach Schwierigkeit. */ haerte?: number; schlag: boolean; /** Radius eines Stampfers in diesem Bild, sonst 0. */ stampf: number; ausweichen: boolean; staerke: number };

const lebt = (r: Robo) => r.zustand !== 'aus';
export const nahesterRobo = (k: Kampf, h: { x: number; y: number; z: number }, weit: number): Robo | null => {
  let [b, w] = [null as Robo | null, weit];
  for (const r of k.robos) if (lebt(r)) { const d = Math.hypot(r.x - h.x, (r.y - h.y) * 1.2, r.z - h.z); if (d < w) [b, w] = [r, d]; }
  return b;
};
export const kampfNah = (k: Kampf, h: Held) => nahesterRobo(k, h, 13) !== null;

export function kampfTakt(alt: Kampf, held: Held, e: KampfEingabe, dtRoh: number): { k: Kampf; h: Held; ereignisse: KampfEreignis[] } {
  const dt = Math.min(0.05, dtRoh);
  const er: KampfEreignis[] = [];
  const k: Kampf = { ...alt, robos: alt.robos.map((r) => ({ ...r })), kugeln: alt.kugeln.map((q) => ({ ...q })) };
  const h = { ...held };
  for (const f of ['comboUhr', 'schlag', 'ausweichen', 'konter', 'schutz', 'zeitlupe'] as const) k[f] = Math.max(0, k[f] - dt);
  if (k.comboUhr === 0) k.combo = 0;

  const melden = (was: KampfEreignis['was'], r: { x: number; y: number; z: number; art?: RoboArt }, schaden?: number) => er.push({ was, x: r.x, y: r.y + 1, z: r.z, ...(r.art ? { art: r.art } : {}), ...(schaden ? { schaden } : {}) });
  const treffen = (r: Robo, kraft: number, stoss: number) => {
    const w = WERTE[r.art];
    r.leben -= kraft;
    r.getroffen = 0.22;
    const d = Math.hypot(r.x - h.x, r.z - h.z) || 1;
    r.vx += ((r.x - h.x) / d) * stoss / w.masse; r.vz += ((r.z - h.z) / d) * stoss / w.masse;
    if (r.leben <= 0) { r.zustand = 'aus'; r.uhr = 0; r.vy = 5; melden('umgehauen', r); return; }
    // Wer schon ausholt, lässt sich nur von einem starken Treffer stoppen. Darum lohnt sich das Ausweichen.
    if (r.art === 'koloss' ? false : r.art === 'brocken' || r.zustand === 'holtAus' ? kraft >= 2 : true) { r.zustand = 'taumelt'; r.uhr = 0; r.pause = Math.max(r.pause, 0.35); }
    melden('treffer', r, kraft);
    if (r.art === 'koloss') { const ph = r.leben < 20 ? 2 : r.leben < 41 ? 1 : 0; if (ph > r.phase) { r.phase = ph; r.zustand = 'taumelt'; r.uhr = 0; melden('phase', r); } }
  };

  // --- Der Held ---
  if (e.ausweichen && k.ausweichen === 0) {
    k.ausweichen = 0.45;
    k.schutz = Math.max(k.schutz, 0.42);
    const droht = k.robos.find((r) => r.zustand === 'holtAus' && Math.hypot(r.x - h.x, r.z - h.z) < WERTE[r.art].reich + 2.5) ?? null;
    if (droht) { k.konter = 1.6; k.zeitlupe = 0.45; melden('konter', h); }
  }
  if (e.schlag && k.schlag < 0.1) {
    const z = nahesterRobo(k, h, h.modus === 'boden' ? 6.5 : 11);
    if (z) {
      const reich = WERTE[z.art].r + 1.1;
      const d = Math.hypot(z.x - h.x, z.z - h.z) || 1;
      h.blick = Math.atan2(z.z - h.z, z.x - h.x);
      // Der Schlag zieht einen heran, damit er nie ins Leere geht.
      if (d > reich) { const s = d - reich; h.x += ((z.x - h.x) / d) * s; h.z += ((z.z - h.z) / d) * s; if (h.modus !== 'boden') { h.y = z.y; h.vy = 0; } }
      h.vx *= 0.2; h.vz *= 0.2;
      k.combo += 1;
      k.comboUhr = 1.5;
      k.schlagArt = (k.combo - 1) % 4;
      k.schlag = k.schlagArt === 3 ? 0.42 : 0.26;
      const kraft = (k.schlagArt === 3 ? 2 : 1) * (k.konter > 0 ? 2 : 1) * e.staerke * (z.zustand === 'benommen' ? 1.5 : 1);
      k.konter = 0;
      treffen(z, kraft, k.schlagArt === 3 ? 13 : 5);
      // Der vierte Schlag ist ein Rundumtritt.
      if (k.schlagArt === 3) for (const r of k.robos) if (r !== z && lebt(r) && Math.hypot(r.x - h.x, r.z - h.z) < 3.4 && Math.abs(r.y - h.y) < 2) treffen(r, e.staerke, 10);
    } else { k.schlag = 0.26; k.schlagArt = (k.schlagArt + 1) % 3; melden('daneben', h); }
  }
  // Der Stampfer aus der Luft wirft alle ringsum um: Von oben kommen lohnt sich.
  if (e.stampf > 0) {
    for (const r of k.robos) if (lebt(r) && Math.hypot(r.x - h.x, r.z - h.z) < e.stampf + WERTE[r.art].r && Math.abs(r.y - h.y) < 2.5) { treffen(r, 2 * e.staerke, 9); if (r.leben > 0 && r.art !== 'koloss') { r.zustand = 'benommen'; r.uhr = 0; } else r.pause += 0.4; }
    k.schutz = Math.max(k.schutz, 0.5);
    melden('stampf', h);
  }

  const verletzen = (r: { x: number; y: number; z: number }, schaden: number) => {
    if (k.schutz > 0) return;
    k.schutz = 0.75;
    k.combo = 0;
    const d = Math.hypot(h.x - r.x, h.z - r.z) || 1;
    if (h.modus === 'boden') { h.vx += ((h.x - r.x) / d) * 7; h.vz += ((h.z - r.z) / d) * 7; }
    er.push({ was: 'aua', x: h.x, y: h.y + 1, z: h.z, schaden: Math.round(schaden * (e.haerte ?? 1)) });
  };

  // --- Die Roboter ---
  let holen = k.robos.filter((r) => r.zustand === 'holtAus').length;
  for (const r of k.robos) {
    const w = WERTE[r.art];
    r.uhr += dt;
    r.getroffen = Math.max(0, r.getroffen - dt);
    r.pause = Math.max(0, r.pause - dt);
    const [dx, dz] = [h.x - r.x, h.z - r.z];
    const d = Math.hypot(dx, dz);
    const sieht = d < SICHT && Math.abs(h.y - r.y) < 9;
    let [zx, zz] = [0, 0];
    const zorn = 1 + r.phase * 0.28;
    switch (r.zustand) {
      case 'sucht': {
        // Eine Runde um den eigenen Platz; wer angegriffen wird, ruft die anderen.
        const a = r.uhr * 0.4 + r.nr;
        const [px, pz] = [r.heim.x + Math.cos(a) * 5 - r.x, r.heim.z + Math.sin(a) * 5 - r.z];
        const l = Math.hypot(px, pz) || 1;
        [zx, zz] = [(px / l) * w.tempo * 0.35, (pz / l) * w.tempo * 0.35];
        if (sieht || k.robos.some((o) => o !== r && o.zustand === 'taumelt' && Math.hypot(o.x - r.x, o.z - r.z) < 14)) { r.zustand = 'jagt'; r.uhr = 0; melden('ansage', r); }
        break;
      }
      case 'jagt': {
        if (!sieht && r.uhr > 4) { r.zustand = 'sucht'; r.uhr = 0; break; }
        const halte = r.art === 'spucker' ? 10 : w.reich * 0.75;
        const richtung = d > halte ? 1 : r.art === 'spucker' && d < 6.5 ? -1 : 0;
        const l = d || 1;
        [zx, zz] = [(dx / l) * w.tempo * zorn * richtung, (dz / l) * w.tempo * zorn * richtung];
        // Flitzer tänzeln seitlich, die anderen verteilen sich.
        const seit = (r.art === 'flitzer' ? Math.sin(r.uhr * 4 + r.nr) * 4.5 : Math.sin(r.nr * 2.1) * 1.1) * (d < 8 ? 1 : 0.4);
        zx += (-dz / l) * seit; zz += (dx / l) * seit;
        r.blick = Math.atan2(dz, dx);
        if (r.pause === 0 && d < w.reich && Math.abs(h.y - r.y) < 3 && holen < 2) { r.zustand = 'holtAus'; r.uhr = 0; holen++; }
        break;
      }
      case 'holtAus':
        r.blick = Math.atan2(dz, dx);
        if (r.uhr > w.aushol / zorn) {
          r.zustand = 'schlaegt'; r.uhr = 0; r.pause = w.pause / zorn;
          if (r.art === 'spucker') {
            const l = Math.hypot(d, h.y - r.y) || 1;
            k.kugeln.push({ x: r.x + Math.cos(r.blick) * 0.9, y: r.y + 1.3, z: r.z + Math.sin(r.blick) * 0.9, vx: (dx / l) * 15, vy: ((h.y - r.y - 0.2) / l) * 15, vz: (dz / l) * 15, alter: 0 });
            melden('schuss', r);
          } else if (r.art === 'koloss' && r.phase > 0 && r.nr % 1 === 0) {
            // In der zweiten Phase schleudert er zusätzlich einen Kranz aus Schaumkugeln.
            const n = 6 + r.phase * 3;
            for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r.uhr; k.kugeln.push({ x: r.x + Math.cos(a) * 2.3, y: r.y + 1, z: r.z + Math.sin(a) * 2.3, vx: Math.cos(a) * 9, vy: 0, vz: Math.sin(a) * 9, alter: 0 }); }
            melden('schuss', r);
          }
          if (r.art !== 'spucker' && d < w.reich + 0.7 && Math.abs(h.y - r.y) < 2.4) verletzen(r, w.schaden);
        }
        break;
      case 'schlaegt': if (r.uhr > 0.35) { r.zustand = 'jagt'; r.uhr = 0; } break;
      case 'taumelt': if (r.uhr > (r.art === 'koloss' ? 1.6 : 0.42)) { r.zustand = 'jagt'; r.uhr = 0; } break;
      case 'benommen': if (r.uhr > (r.art === 'brocken' ? 1.8 : 3)) { r.zustand = 'jagt'; r.uhr = 0; } break;
      case 'aus': break;
    }
    const g = Math.min(1, (r.zustand === 'aus' ? 1.2 : r.zustand === 'taumelt' || r.zustand === 'benommen' ? 4 : 7) * dt);
    r.vx += (zx - r.vx) * g; r.vz += (zz - r.vz) * g;
    r.x += r.vx * dt; r.z += r.vz * dt;
    // Auseinanderhalten und aus Wänden heraus.
    for (const o of k.robos) if (o !== r && lebt(o) && lebt(r)) { const [ax, az] = [r.x - o.x, r.z - o.z]; const q = Math.hypot(ax, az) || 1; const soll = w.r + WERTE[o.art].r; if (q < soll) { r.x += (ax / q) * (soll - q) * 0.5; r.z += (az / q) * (soll - q) * 0.5; } }
    for (const b of nahe(r.x, r.z, w.r)) if (r.y < randHoehe(b, r.x, r.z) - 0.4) { const p = hinaus(b, r.x, r.z, w.r); if (p) { r.x = p.x; r.z = p.z; } }
    // Auf einem Dach laufen sie nicht über die Kante, außer man stößt sie.
    const boden = bodenHoehe(r.x, r.z, r.y + 0.5);
    if (r.zustand !== 'aus' && r.zustand !== 'taumelt' && r.y > 1 && boden < r.y - 1) { r.x -= r.vx * dt * 2; r.z -= r.vz * dt * 2; r.vx = r.vz = 0; }
    if (r.y > boden || r.vy > 0) { r.vy -= 22 * dt; r.y = Math.max(boden, r.y + r.vy * dt); if (r.y === boden) { if (r.vy < -14 && lebt(r)) { r.zustand = 'aus'; r.uhr = 0; melden('umgehauen', r); } r.vy = 0; } }
  }
  k.robos = k.robos.filter((r) => r.zustand !== 'aus' || r.uhr < 2.4);

  for (const q of k.kugeln) {
    q.alter += dt;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (Math.hypot(q.x - h.x, q.z - h.z) < 0.85 && q.y > h.y - 0.2 && q.y < h.y + 2.1 && q.alter < 3) { verletzen(q, 9); q.alter = 99; }
    if (bodenHoehe(q.x, q.z) > q.y) q.alter = 99;
  }
  k.kugeln = k.kugeln.filter((q) => q.alter < 3 && q.y > bodenHoehe(q.x, q.z, q.y + 0.5) - 0.2);
  return { k, h, ereignisse: er };
}
