import { describe, expect, it } from 'vitest';
import { ANFANG, heldAmStart, takt } from './bewegung';
import { BOLZPLATZ } from './dinge';
import { ANSTOSS, KICKMARKEN, PARTIEN, TORWEITE, kickAnfang, kickTakt, kicktempo, schussziel, welt, type Kick, type KickEreignis, type Partie } from './fussball';
import { grund } from './stadt';
import { GAR, SCHICHTEN, standAnfang, standTakt, standTun, type Schicht } from './wurst';

const messen = !!(globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN'];
type Art = 'kann' | 'stur' | 'steht';
/** Spielt eine ganze Partie mit der echten Bewegung. `kann` weicht aus, täuscht und zielt neben den Torwart. */
function partie(p: Partie, art: Art, reaktion = 0.2, saat = p.saat) {
  let a = welt(ANSTOSS[0].x, 0); const y = grund(a.x, a.z);
  let h = heldAmStart({ x: a.x, y, z: a.z, blick: 0 }); let k: Kick = { ...kickAnfang(p), saat }; const u = { rest: 0 }; const was: Partial<Record<KickEreignis, number>> = {};
  let denk = 0; let e = { schuss: false, finte: false, x: 1, z: 0 }; let laedt = 0; let vmax = 0;
  for (let t = 0; t < 260 && !k.vorbei; t += 1 / 60) {
    const f = { x: h.x - BOLZPLATZ.x, z: h.z - BOLZPLATZ.z }; const b = k.ball;
    denk -= 1 / 60; e.finte = false;
    if (laedt > 0) { laedt -= 1 / 60; e.schuss = laedt > 0; }
    if (denk <= 0 && art !== 'steht') {
      denk = reaktion;
      const zum = (x: number, z: number) => { const d = Math.hypot(x - f.x, z - f.z) || 1; e = { ...e, x: (x - f.x) / d, z: (z - f.z) / d }; };
      if (b.bei !== 0) zum(b.x + b.vx * 0.25 - (b.bei > 0 ? 0.4 : 0), b.z + b.vz * 0.25);
      else if (art === 'stur') { zum(12, 0); if (f.x > 5) laedt = 0.2; }
      else {
        const wart = k.leute[1]!; const feind = k.leute.filter((q) => q.team && !q.wart && q.weg <= 0).sort((m, n) => Math.hypot(m.x - f.x, m.z - f.z) - Math.hypot(n.x - f.x, n.z - f.z))[0];
        const d = feind ? Math.hypot(feind.x - f.x, feind.z - f.z) : 9;
        if (feind && feind.ansage !== null && feind.ansage < 0.36) e.finte = true;
        if (f.x > 5.2 || (f.x > 2.5 && d > 4)) { zum(12.5, wart.z > 0 ? -TORWEITE + 0.4 : TORWEITE - 0.4); if (laedt <= 0) laedt = 0.42; }
        else if (feind && d < 3.4 && feind.x > f.x - 0.5) zum(f.x + 2, f.z + (f.z > feind.z === Math.abs(f.z) < 5.5 ? 3 : -3)); else zum(8, f.z * 0.6);
      }
    }
    const v = { x: e.x, z: e.z, knopf: false }; h = takt(h, art === 'steht' ? { x: 0, z: 0, knopf: false } : v, { ...ANFANG, tempo: kicktempo(k) }, 1 / 60, u).h; vmax = Math.max(vmax, Math.hypot(h.vx, h.vz));
    const [L, B] = [BOLZPLATZ.b / 2 - 0.2, BOLZPLATZ.t / 2 - 0.2]; h = { ...h, x: BOLZPLATZ.x + Math.max(-L, Math.min(L, h.x - BOLZPLATZ.x)), z: BOLZPLATZ.z + Math.max(-B, Math.min(B, h.z - BOLZPLATZ.z)) };
    const r = kickTakt(k, p, { x: h.x - BOLZPLATZ.x, z: h.z - BOLZPLATZ.z, vx: h.vx, vz: h.vz, blick: h.blick }, e, 1 / 60); k = r.k; for (const q of r.was) was[q] = (was[q] ?? 0) + 1;
    if (r.los) a = welt(ANSTOSS[k.dran].x, 0); if (r.los) h = heldAmStart({ x: a.x, y, z: a.z, blick: 0 });
    expect(Number.isFinite(k.ball.x + k.ball.y + k.ball.z)).toBe(true); expect(Math.abs(k.ball.x)).toBeLessThan(14); expect(Math.abs(k.ball.z)).toBeLessThan(8.5);
  }
  return { tore: k.tore, plus: k.tore[0] - k.tore[1], was, vmax, vorbei: k.vorbei };
}
const mitte = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!;
describe('Fußball', () => {
  it('lohnt Können: Wer täuscht und zielt, gewinnt, wer stur nach vorn rennt, seltener, wer steht, verliert', () => {
    for (const p of PARTIEN) {
      const viele = (a: Art, r?: number) => [3, 8, 21, 40, 77, 123, 400].map((s) => partie(p, a, r, s * 991));
      const [kann, stur, steht] = [viele('kann'), viele('stur'), viele('steht')];
      const m = (l: typeof kann) => mitte(l.map((q) => q.plus));
      if (messen) console.log(p.id, 'kann', kann.map((q) => q.tore.join(':')).join(' '), '| stur', stur.map((q) => q.tore.join(':')).join(' '), '| steht', steht.map((q) => q.tore.join(':')).join(' '), JSON.stringify(kann[0]!.was), JSON.stringify(steht[0]!.was), kann[0]!.vmax.toFixed(1));
      for (const q of [...kann, ...stur, ...steht]) expect(q.vorbei, p.id).toBe(true);
      expect(m(kann), p.id).toBeGreaterThanOrEqual(KICKMARKEN[p.schwer === 3 ? 0 : 1]); expect(m(stur), p.id).toBeLessThan(m(kann)); expect(m(steht), p.id).toBeLessThan(0);
    }
  });
  it('lenkt einen ungefähr gezielten Schuss ins Tor, aber keinen Rückpass', () => {
    for (const [dx, dz] of [[1, 0.35], [1, -0.4], [0.9, 0]] as const) { const q = schussziel({ x: 4, z: 1 }, dx, dz); expect(Math.abs(1 + (q.z / q.x) * 8.5)).toBeLessThan(TORWEITE); }
    expect(schussziel({ x: 4, z: 1 }, -1, 0)).toEqual({ x: -1, z: 0 });
  });
});

/** Bedient den Stand: eine Handlung je `hand` Sekunden. */
function schicht(s: Schicht, hand: number, sorgsam = true) {
  let q = standAnfang(); let t = 0; const zaehl: Record<string, number> = {}; const tu = (a: Parameters<typeof standTun>[1]) => { const r = standTun(q, a); q = r.s; for (const w of r.was) zaehl[w.was] = (zaehl[w.was] ?? 0) + 1; };
  let frei = 0;
  for (; t < 220 && !q.vorbei; t += 0.05) {
    const r = standTakt(q, s, 0.05); q = r.s; for (const w of r.was) zaehl[w.was] = (zaehl[w.was] ?? 0) + 1; frei -= 0.05; if (frei > 0) continue;
    const wuensche = q.kunden.flatMap((k, i) => (k && k.geht === null && k.kommt === 0 ? Array.from({ length: k.will - k.hat }, () => ({ i, senf: k.senf, rest: k.geduld - k.wartet })) : [])).sort((a, b) => a.rest - b.rest);
    frei = hand;
    const ok = (b: { senf: number[] }, w: number) => { const g = b.senf[0]!; return w === 0 ? g < 0.1 : w === 1 ? g > 0.5 && g < 1.4 : g > 1.5; };
    const lief = wuensche.flatMap((w) => { const p = q.brett.findIndex((b) => b && ok(b, w.senf)); return p < 0 ? [] : [{ ...w, p }]; })[0];
    if (lief) { tu({ art: 'geben', an: lief.i, platz: lief.p }); continue; }
    const leer = q.brett.findIndex((b) => b && b.senf[0]! < 0.1); const will = wuensche.find((w) => w.senf > 0);
    if (leer >= 0 && will) { tu({ art: 'senf', platz: leer, von: 0, bis: 1 }); if (will.senf === 2) tu({ art: 'senf', platz: leer, von: 1, bis: 0 }); continue; }
    const kohle = q.rost.findIndex((g) => g !== null && g >= GAR.kohle); if (kohle >= 0) { tu({ art: 'rost', platz: kohle }); continue; }
    const gold = q.rost.findIndex((g) => g !== null && g >= GAR.gold); if (gold >= 0 && q.brett.includes(null)) { tu({ art: 'rost', platz: gold }); continue; }
    const auf = q.rost.filter((g) => g !== null).length; if (q.rost.includes(null) && q.uhr < s.dauer + 4 && auf < (sorgsam ? 4 : 6)) tu({ art: 'rost', platz: q.rost.indexOf(null) }); else frei = 0;
  }
  return { punkte: q.punkte, bedient: q.bedient, verloren: q.verloren, t: Math.round(t), zaehl };
}
describe('Bratwurststand', () => {
  it('gibt flinken Händen drei Sterne, gemütlichen einen, und wer nichts tut, geht leer aus', () => {
    for (const s of SCHICHTEN) {
      const [flink, mittel, langsam] = [schicht(s, 0.45), schicht(s, 0.9), schicht(s, 1.6)];
      if (messen) console.log(s.id, s.marken, 'flink', JSON.stringify(flink), 'mittel', mittel.punkte, mittel.verloren, 'langsam', langsam.punkte, langsam.verloren);
      expect(flink.punkte, s.id).toBeGreaterThanOrEqual(s.marken[2]); expect(mittel.punkte, s.id).toBeGreaterThanOrEqual(s.marken[1]); expect(langsam.punkte, s.id).toBeGreaterThanOrEqual(s.marken[0]); expect(langsam.punkte, s.id).toBeLessThan(s.marken[2]); expect(flink.t).toBeLessThan(150);
      let q = standAnfang(); for (let t = 0; t < 200; t += 0.1) q = standTakt(q, s, 0.1).s; expect(q.vorbei).toBe(true); expect(q.punkte).toBe(0);
    }
  });
  it('nimmt rohe Würste nicht an, wirft verkohlte weg und merkt, wenn Senf fehlt', () => {
    const s = SCHICHTEN[0]!; let q = standAnfang(); const tu = (a: Parameters<typeof standTun>[1]) => { const r = standTun(q, a); q = r.s; return r.was[0]?.was; };
    expect(tu({ art: 'rost', platz: 0 })).toBe('zischt'); expect(tu({ art: 'rost', platz: 0 })).toBe('roh'); for (let i = 0; i < 80; i++) q = standTakt(q, s, 0.1).s;
    expect(tu({ art: 'rost', platz: 0 })).toBe('belegt'); expect(tu({ art: 'geben', an: 1 })).toBe('falsch'); tu({ art: 'senf', platz: 0, von: 0, bis: 1 }); expect(tu({ art: 'geben', an: 1 })).toBe('fertig'); expect(q.punkte).toBeGreaterThan(10);
    tu({ art: 'rost', platz: 2 }); for (let i = 0; i < 170; i++) q = standTakt(q, s, 0.1).s; expect(tu({ art: 'rost', platz: 2 })).toBe('raus'); expect(q.rost[2]).toBe(null);
  });
});
