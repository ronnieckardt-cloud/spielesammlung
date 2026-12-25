import { describe, expect, it } from 'vitest';
import { ANFANG, heldAmStart, takt } from './bewegung';
import { auftragTakt, laufAnfang } from './auftrag';
import { WASSER } from './stadt';
import { EILPOST, KURSE, lageAufDerIlm, naechstesTor, querVon, slalomAnfang, slalomTakt, stegVon, type Kurs } from './slalom';
import { FELSEN, STEGE, aufDerIlm, sprungnote } from './wasser';
import { VERSUNKEN, WASSERMISSIONEN, einstieg } from './wassermission';
import { spiegel } from './wasser';

/** Paddelt die Strecke. `kann`: wie gut er zielt. Ohne Ziel hält er nur die Flussmitte. */
function fahren(k: Kurs, zielt: boolean, blatt = false) {
  const b = stegVon(k).boot; let h = heldAmStart({ x: b.x, y: WASSER, z: b.z, modus: 'boot', blick: b.blick }); let q = slalomAnfang(h.x, h.z); const u = { rest: 0 }; let t = 0;
  for (; t < 240; t += 1 / 60) {
    const tor = naechstesTor(k, q); const nah = tor && tor.s - q.s < 24 ? tor : null;
    let [s, quer] = [q.s + 9, 0];
    if (zielt && nah) [s, quer] = [Math.max(q.s + 5, nah.s), nah.quer];
    if (zielt) for (const d of k.dinge) { if (d.s < q.s + 1 || d.s > q.s + 13 || d.art === 'tor') continue; const w = querVon(d, q.uhr + (d.s - q.s) / 7); if (d.art === 'blatt') { if (blatt && !q.weg.includes(k.dinge.indexOf(d))) [s, quer] = [d.s + 0.5, d.quer]; } else if (Math.abs(w - q.quer) < 2.8 && d.s < q.s + 9) [s, quer] = [d.s, w > q.quer ? w - 3.4 : w + 3.4]; }
    for (const f of FELSEN) { const o = lageAufDerIlm(f.x, f.z); if (o.s > q.s && o.s < q.s + 9 && Math.abs(o.quer - q.quer) < 2.2 && (!nah || nah.s > o.s)) [s, quer] = [o.s, o.quer > q.quer ? o.quer - 3 : o.quer + 3]; }
    const z = aufDerIlm(s, Math.max(-6, Math.min(6, quer))); const l = Math.hypot(z.x - h.x, z.z - h.z) || 1;
    const r = takt(h, { x: (z.x - h.x) / l, z: (z.z - h.z) / l, knopf: false }, ANFANG, 1 / 60, u); h = r.h;
    const n = slalomTakt(q, k, h.x, h.z, r.ereignisse.some((w) => w.was === 'rums'), 1 / 60); q = n.q; if (n.fertig) break;
  }
  return { q, t };
}
describe('Slalom', () => {
  it('kennt jede Stelle des Flusses in beide Richtungen', () => { for (let s = 200; s < 1500; s += 37) for (const quer of [-4, 0, 3]) { const o = aufDerIlm(s, quer); const l = lageAufDerIlm(o.x, o.z); expect(Math.abs(l.s - s)).toBeLessThan(2.6); expect(Math.abs(l.quer - quer)).toBeLessThan(1); } });
  it('belohnt Zielen: Wer die Tore trifft, holt Sterne, wer nur geradeaus paddelt, kaum einen', () => {
    const erg = KURSE.map((k) => { const [gut, faul] = [fahren(k, true, true), fahren(k, false)]; return { id: k.id, tore: k.dinge.filter((d) => d.art === 'tor').length, marken: k.marken, gut: gut.q.punkte, getroffen: gut.q.tore, t: Math.round(gut.t), faul: faul.q.punkte }; });
    if ((globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN']) console.log(erg);
    for (const e of erg) { expect(e.tore, e.id).toBeGreaterThan(8); expect(e.gut, JSON.stringify(e)).toBeGreaterThanOrEqual(e.marken[1]); expect(e.faul, JSON.stringify(e)).toBeLessThan(e.marken[1]); expect(e.t).toBeLessThan(110); expect(e.t).toBeGreaterThan(20); }
  });
  it('lässt die Eilpost auch gemütlich ankommen', () => { expect(fahren(EILPOST, false).t).toBeLessThan(120); });
  it('zählt die Serie, bricht sie bei einem verfehlten Tor und zieht für Treibholz ab', () => {
    const k: Kurs = { ...KURSE[0]!, bis: 900, dinge: [{ art: 'tor', s: 810, quer: 0, weit: 2, takt: 0, phase: 0 }, { art: 'tor', s: 820, quer: 0, weit: 2, takt: 0, phase: 0 }, { art: 'stamm', s: 830, quer: 0, weit: 0, takt: 0, phase: 0 }, { art: 'tor', s: 840, quer: 5, weit: 1, takt: 0, phase: 0 }] };
    let q = { ...slalomAnfang(0, 0), s: 800 }; const w: (string | null)[] = []; for (let s = 800; s < 850; s += 0.5) { const o = aufDerIlm(s, 0); q = slalomTakt(q, k, o.x, o.z, false, 0.05).q; if (q.was) w.push(q.was); }
    expect(w).toEqual(['tor', 'tor', 'treffer', 'vorbei']); expect(q.punkte).toBe(15); expect(q.serie).toBe(0);
  });
});
describe('Turmspringen und Wassermissionen', () => {
  it('braucht für drei Sterne Tricks, bloßes Hinunterhüpfen reicht für höchstens einen', () => {
    const a = WASSERMISSIONEN.find((q) => q.id === 'b-turm')!.auftrag; const nass = heldAmStart({ x: -450, y: -1, z: -203, modus: 'schwimmt' });
    const spiel = (s: string[][]) => { let l = laufAnfang(a); let m = null as string | null; for (const teile of s) { const r = auftragTakt(l, nass, { platsch: { tief: 10.4, teile, offen: false } }, 0.016); l = r.l; m = r.meldung; } return { m, note: l.zahl }; };
    expect(spiel([[], [], []])).toMatchObject({ m: 'geschafft', note: 16.5 }); expect(spiel([['Salto'], ['Schraube', 'Cork'], ['Rückwärts']]).note).toBeGreaterThanOrEqual(24); expect(spiel([['Salto'], ['Salto'], ['Salto']]).note).toBeLessThan(24);
    expect(auftragTakt({ ...laufAnfang(a), noten: [1, 1] }, nass, { platsch: { tief: 10, teile: [], offen: true } }, 0.016).meldung).toBe('gescheitert');
    expect(sprungnote(10, ['a', 'b', 'c'], false)).toBe(10);
  });
  it('versenkt die Kisten wirklich im Teich und stellt jeden Einstieg auf den Steg', () => { for (const o of VERSUNKEN) { expect(spiegel(o.x, o.z)! - o.y).toBeGreaterThan(2); } for (const q of STEGE) expect(Math.hypot(einstieg(q).x - q.boot.x, einstieg(q).z - q.boot.z)).toBeLessThan(3.4); });
});
