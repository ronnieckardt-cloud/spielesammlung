import { describe, expect, it } from 'vitest';
import { nahe } from './stadt';
import { notplatz, versteckLohn, GUT, TARN_IDS, VERSTECKREVIERE, VERSTECKSPIELE, freiHier, marken, platzGeht, revier, stellen, verdeckt, versteckAnfang, versteckStart, versteckTakt, wegFrei, wohinKichern, type Spielart, type Versteck, type VersteckEreignis, type VersteckEingabe } from './versteck';

const MESSEN = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['MESSEN'];
const flo = (o: { x: number; y: number; z: number }) => ({ ...o, vx: 0, vz: 0, modus: 'boden' });
type Flo = ReturnType<typeof flo>;
/** Spielt eine Runde. `tun` sagt, wohin Flo will und ob er klopft; Mauern überwindet er hier einfach, dafür ist er nur 5 m/s schnell. */
function runde(s: Spielart, tun: (v: Versteck, h: Flo) => { zu?: { x: number; z: number } | null } & Partial<VersteckEingabe>, tempo = 5) {
  let v = versteckAnfang(s); let h = flo(versteckStart(s.revier)); const alle: VersteckEreignis[] = [];
  for (let i = 0; i < 30 * 260 && v.phase !== 'aus'; i++) {
    const q = tun(v, h); const dt = 1 / 30;
    if (q.zu && !(s.art === 'suchen' && v.phase === 'zaehlen')) { const d = Math.hypot(q.zu.x - h.x, q.zu.z - h.z); const m = Math.min(tempo, d / dt); h = { ...h, vx: d > 0.05 ? ((q.zu.x - h.x) / d) * m : 0, vz: d > 0.05 ? ((q.zu.z - h.z) / d) * m : 0 }; h.x += h.vx * dt; h.z += h.vz * dt; } else h = { ...h, vx: 0, vz: 0 };
    const t = versteckTakt(v, s, h, { klopfen: !!q.klopfen, ...(q.tarnen !== undefined ? { tarnen: q.tarnen } : {}) }, dt); v = t.v; alle.push(...t.ereignisse);
  }
  return { v, h, alle };
}
const such = VERSTECKSPIELE.filter((q) => q.spiel.art === 'suchen'); const hide = VERSTECKSPIELE.filter((q) => q.spiel.art === 'verstecken');

describe('Verstecken', () => {
  it('hat in jedem Revier genug freie Plätze und genug gute Verstecke', () => {
    for (const q of VERSTECKREVIERE) {
      const l = stellen(q.id); const gut = l.filter((w) => w.gut >= GUT).length; if (MESSEN) console.log(q.id, l.length, 'gut', gut);
      expect(l.length, q.id).toBeGreaterThan(80); expect(gut, q.id).toBeGreaterThan(18);
      for (const w of l) { expect(nahe(w.x, w.z, 0.5)).toHaveLength(0); expect(freiHier(w.x, w.z)).toBe(true); }
      expect(platzGeht(q.id, flo(l.find((w) => Math.hypot(w.x - versteckStart(q.id).x, w.z - versteckStart(q.id).z) > 12)!))).toBeNull(); expect(platzGeht(q.id, flo({ x: q.x + 90, y: 0, z: q.z }))).toBe('Zu weit weg');
    }
  });
  it('stellt immer gleich viele Kinder auf, weit genug auseinander und bei gleicher Saat gleich', () => {
    for (const q of such) for (let saat = 0; saat < 12; saat++) {
      const s = { ...q.spiel, saat }; const v = versteckAnfang(s); if (s.art !== 'suchen') continue;
      expect(v.kinder, `${q.id} ${saat}`).toHaveLength(s.anzahl); expect(v.kinder.filter((k) => k.tarnung)).toHaveLength(s.tarnen);
      expect(versteckAnfang(s)).toEqual(v);
      for (const a of v.kinder) for (const b of [...v.kinder, ...v.attrappen]) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(4);
      if (s.tarnen) expect(v.attrappen.length).toBeGreaterThanOrEqual(s.tarnen * 2);
    }
  });
  it('lohnt Hinhören: Wer dem Kichern folgt, findet alle, wer nur herumläuft und überall klopft, nicht', () => {
    for (const q of such) {
      let ziel: { x: number; z: number } | null = null; let nr = 0;
      const klug = runde(q.spiel, (v) => { const k = v.kinder.find((w) => !w.gefunden && w.wackelt > 0.9); if (k) { ziel = k; nr = k.nr; } if (ziel) { const w = v.kinder[nr]!; if (w.gefunden) ziel = null; else ziel = w; } return { zu: ziel, klopfen: v.vor === 100 + nr }; });
      let i = 0; const alle = stellen(q.spiel.revier); const wild = runde(q.spiel, (v, h) => { const o = alle[(i * 37) % alle.length]!; if (Math.hypot(o.x - h.x, o.z - h.z) < 1) i++; return { zu: o, klopfen: v.vor !== null }; });
      if (MESSEN) console.log(q.id, 'klug', klug.v.punkte, klug.v.uhr.toFixed(0), 'wild', wild.v.punkte);
      expect(klug.v.punkte, q.id).toBe(marken(q.spiel)[2]); if (q.schwer > 1) expect(wild.v.punkte, q.id).toBeLessThan(marken(q.spiel)[2]);
    }
  });
  it('macht falsches Klopfen teuer, und jedes nur einmal', () => {
    const s = such[2]!.spiel; let n = 0;
    const q = runde(s, (v, h) => { const a = v.attrappen.find((w) => !w.geklopft); if (!a) return {}; const da = Math.hypot(a.x - h.x, a.z - h.z) < 1; if (da) n++; return { zu: a, klopfen: da }; });
    expect(q.v.strafe).toBe(6 * q.alle.filter((e) => e.was === 'leer').length); expect(n).toBeGreaterThan(5);
  });
  it('lässt Ausreißer nur dorthin rennen, wo der Weg frei ist', () => {
    const s = such[1]!.spiel; let gerannt = 0; const q = runde(s, (v) => { const k = v.kinder.find((w) => !w.gefunden && !w.tarnung); for (const w of v.kinder) if (w.rennt) { gerannt++; expect(nahe(w.x, w.z, 0.2)).toHaveLength(0); } return { zu: k ?? null }; }, 7);
    expect(gerannt).toBeGreaterThan(0); expect(q.alle.some((e) => e.was === 'rennt')).toBe(true);
  });
  it('erwischt den, der mitten auf dem Platz stehen bleibt, und nicht den, der ein gutes Versteck wählt und bei Gefahr weicht', () => {
    for (const q of hide) {
      const l = stellen(q.spiel.revier); const r = revier(q.spiel.revier);
      let faul = 0; let klug = 0; let tarn = 0; const zeiten: number[][] = [[], [], []];
      for (let saat = 0; saat < 8; saat++) {
        const s = { ...q.spiel, saat }; const steht = runde(s, () => ({}));
        const beste = [...l].filter((w) => Math.hypot(w.x - r.x, w.z - r.z) > r.r * 0.45).sort((a, b) => b.gut - a.gut).slice(0, 25);
        let ziel = beste[saat * 3 % beste.length]!;
        const spieler = (verkleidet: boolean) => { let bis = 0; return (v: Versteck, h: Flo) => {
          const nah = v.sucher.map((k) => ({ k, d: Math.hypot(k.x - h.x, k.z - h.z) })).sort((a, b) => a.d - b.d)[0];
          if (v.phase === 'laeuft' && v.uhr > bis && nah && (nah.k.sieht ? nah.d < 14 && !(verkleidet && v.tarnung) : false)) { bis = v.uhr + 2.5; ziel = beste.filter((w) => v.sucher.every((k) => Math.hypot(k.x - w.x, k.z - w.z) > 12)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0] ?? ziel; }
          const da = Math.hypot(ziel.x - h.x, ziel.z - h.z) < 0.4; return { zu: da ? null : ziel, tarnen: verkleidet && da ? 'busch' as const : null }; }; };
        const a = runde(s, spieler(false), 6.5); ziel = beste[saat * 3 % beste.length]!; const b = runde(s, spieler(true), 6.5);
        faul += steht.v.erwischt ? 1 : 0; klug += a.v.erwischt ? 0 : 1; tarn += b.v.erwischt ? 0 : 1; zeiten[0]!.push(steht.v.punkte); zeiten[1]!.push(a.v.punkte); zeiten[2]!.push(b.v.punkte);
      }
      if (MESSEN) console.log(q.id, 'steht', zeiten[0]!.map((t) => t.toFixed(0)).join(' '), '| versteckt', zeiten[1]!.map((t) => t.toFixed(0)).join(' '), '| als Busch', zeiten[2]!.map((t) => t.toFixed(0)).join(' '));
      expect(faul, `${q.id} steht`).toBeGreaterThanOrEqual(7); expect(klug, `${q.id} klug`).toBeGreaterThanOrEqual(3); expect(tarn, `${q.id} Busch`).toBeGreaterThanOrEqual(3);
    }
  });
  it('lässt Sucher nie durch Mauern gehen und gilt auf Dächern nicht', () => {
    const s = hide[2]!.spiel; let v = versteckAnfang(s); const o = stellen(s.revier).find((w) => w.gut > 9) ?? stellen(s.revier)[0]!; const h = flo(o);
    for (let i = 0; i < 30 * 60 && v.phase !== 'aus'; i++) { v = versteckTakt(v, s, h, { klopfen: false }, 1 / 30).v; for (const k of v.sucher) expect(nahe(k.x, k.z, 0.15)).toHaveLength(0); }
    let d = versteckAnfang(s); const e: VersteckEreignis[] = []; const oben = { ...h, y: h.y + 9 };
    for (let i = 0; i < 30 * 30 && d.phase !== 'aus'; i++) { const q = versteckTakt(d, s, oben, { klopfen: false }, 1 / 30); d = q.v; e.push(...q.ereignisse); }
    expect(d.erwischt).toBe(true); expect(e.some((q) => q.was === 'dach')).toBe(true);
  });
  it('stellt gegen Freunde genau das gewählte Versteck auf, mit genug Gleichen drumherum', () => {
    const o = stellen('markt')[30]!; const s: Spielart = { art: 'suchen', revier: 'markt', saat: 77, dauer: 150, anzahl: 1, tarnen: 1, rennt: false, feste: [{ ...o, tarnung: 'goethe' }] };
    const v = versteckAnfang(s); expect(v.kinder).toHaveLength(1); expect(v.kinder[0]).toMatchObject({ x: o.x, z: o.z, tarnung: 'goethe' }); expect(v.attrappen.filter((q) => q.tarnung === 'goethe').length).toBeGreaterThanOrEqual(4);
    const q = runde(s, (w) => ({ zu: w.kinder[0]!, klopfen: w.vor === 100 })); expect(q.v.punkte).toBe(1);
  });
  it('sagt, woher es kichert, und sieht nicht durch Kisten', () => {
    expect(wohinKichern({ x: 0, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }, 0)).toBe('vor dir, 20 Meter'); expect(wohinKichern({ x: 0, y: 0, z: 0 }, { x: 0, y: 8, z: 5 }, 0)).toBe('rechts, ganz nah, oben');
    const a = versteckStart('markt'); expect(verdeckt(a, { ...a, x: a.x + 0.5 }, 0.5)).toBe(false); expect(wegFrei(a, a)).toBe(true); expect(TARN_IDS).toHaveLength(8);
  });
  it('lässt sich für Freunde nicht am Start verstecken und findet notfalls selbst einen Platz', () => {
    for (const q of VERSTECKREVIERE) {
      const o = versteckStart(q.id); const still = { ...o, vx: 0, vz: 0, modus: 'boden' };
      expect(platzGeht(q.id, still)).not.toBeNull();
      for (const h of [o, { x: q.x + 200, z: q.z }]) expect(platzGeht(q.id, { ...still, ...notplatz(q.id, h) }), q.id).toBeNull();
      expect(platzGeht(q.id, { ...still, ...notplatz(q.id, o), vx: 3 })).not.toBeNull();
    }
  });
  it('zahlt für alles mehr als für fast alles', () => {
    for (const { spiel } of VERSTECKSPIELE) { const [a, b, c] = marken(spiel); expect(versteckLohn(spiel, a)).toBeGreaterThan(0); expect(versteckLohn(spiel, c)).toBeGreaterThan(versteckLohn(spiel, b) + 15); }
  });
});
