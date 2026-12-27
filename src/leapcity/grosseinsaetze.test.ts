import { describe, expect, it } from 'vitest';
import { ausDerBande, auftragTakt, laufAnfang, zielOrte, type Lauf } from './auftrag';
import { heldAmStart } from './bewegung';
import { AUSBAU_NEU } from './blaster';
import { baeumeNah } from './dinge';
import { EINSAETZE, einsatzVon, einsatzauftrag, funkspruch, staerke } from './einsaetze';
import { GEDRAENGE, GROSSEINSAETZE, verstaerkt } from './grosseinsaetze';
import { helferStellen, kampfAnfang, kampfTakt, offen, steht, truppe, WERTE, type GegnerArt } from './gauner';
import { steckbrief } from './personen';
import { raufbot } from './raufbot';
import { nahe } from './stadt';
import { STAND_NEU, standBereinigen } from './stand';
import { verschmelzen } from './sicherung';

const raufereien = (l: readonly { art: string }[]) => l.filter((s): s is Extract<(typeof GROSSEINSAETZE)[number]['stufen'][number], { art: 'rauferei' }> => s.art === 'rauferei');
const leute = (l: readonly { art: string }[]) => raufereien(l).flatMap((s) => s.truppen.flat()).length;
describe('Großeinsätze', () => {
  it('sind wirklich groß: mehrere Schauplätze, viele Leute, und Flo ist nie allein', () => {
    expect(GROSSEINSAETZE).toHaveLength(6); expect(new Set(GROSSEINSAETZE.map((q) => q.id)).size).toBe(6);
    for (const q of GROSSEINSAETZE) {
      const r = raufereien(q.stufen); expect(einsatzVon(q.id)).toBe(q); expect(EINSAETZE.map((w) => w.id)).not.toContain(q.id); expect(q.id).toMatch(/^n-gross-[a-z]+$/); expect(q.id.length).toBeLessThanOrEqual(24);
      expect(r.length, q.id).toBeGreaterThanOrEqual(3); expect(new Set(r.map((s) => `${s.ort.x},${s.ort.z}`)).size, q.id).toBe(r.length); expect(leute(verstaerkt(q, 0)), q.id).toBeGreaterThanOrEqual(65);
      expect(leute(verstaerkt(q, 0))).toBeGreaterThan(Math.max(...EINSAETZE.map((w) => leute(w.stufen))) * 3);
      for (const s of r) expect(s.helfer?.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.stufen[0]!.art).toBe('rauferei'); expect(q.stufen.at(-1)!.art).toBe('reden');
      for (const satz of [...q.funk, ...funkspruch(q, true), ...funkspruch(q, true, true)]) expect(satz.length, satz).toBeLessThanOrEqual(150);
      for (const s of q.stufen) if (s.art === 'reden') for (const z of s.zeilen) if (z.wer !== 'Flo' && !ausDerBande(z.wer)) expect(steckbrief(z.wer as 'Tim')?.rolle, z.wer).toBeTruthy();
    }
  });
  it('finden auf freien Plätzen statt, und das Bild kann alle zeigen, auch beim dritten Mal', () => {
    for (const q of GROSSEINSAETZE) for (const mehr of [0, 1, 3]) for (const s of raufereien(verstaerkt(q, mehr))) {
      expect(baeumeNah(s.ort.x, s.ort.z, 6), q.id).toHaveLength(0); expect(nahe(s.ort.x, s.ort.z, 5), q.id).toHaveLength(0);
      for (const l of s.truppen) { const n = (a: GegnerArt) => l.filter((k) => k === a).length; expect(l.length).toBeLessThanOrEqual(GEDRAENGE); expect(n('hund')).toBeLessThanOrEqual(2); expect(n('punk')).toBeLessThanOrEqual(3); for (const a of ['chef', 'zoff', 'psst'] as const) expect(n(a)).toBeLessThanOrEqual(1); }
    }
    expect(leute(verstaerkt(GROSSEINSAETZE[0]!, 2))).toBeGreaterThan(leute(verstaerkt(GROSSEINSAETZE[0]!, 0))); expect(staerke(0, 3)).toBe(0); expect(staerke(0, 20)).toBe(1); expect(staerke(6, 20)).toBe(2);
  });
  it('lassen sich von vorn bis hinten durchspielen', () => {
    for (const q of GROSSEINSAETZE) {
      let l: Lauf = laufAnfang(einsatzauftrag(q, null)); let [n, fertig] = [0, false]; let h = heldAmStart({ ...q.ort, modus: 'boden' });
      for (; n < 200000 && !fertig; n++) {
        const s = l.a.stufen[l.stufe]!; const ziel = zielOrte(l)[0];
        if (s.art === 'reden') { l = { ...laufAnfang(l.a), stufe: l.stufe + 1 }; fertig = l.stufe >= l.a.stufen.length; continue; }
        if (!l.aktiv || s.art !== 'rauferei') { if (ziel) h = heldAmStart({ ...ziel, modus: 'boden' }); }
        if (l.kampf && offen(l.kampf)) { const g = l.kampf.leute.find(steht)!; h = { ...h, x: h.x + Math.max(-0.1, Math.min(0.1, g.x - h.x)), z: h.z + Math.max(-0.1, Math.min(0.1, g.z - h.z)) }; const k = kampfTakt({ ...l.kampf, schutz: 1 }, h, { schlag: n % 14 === 0, sprung: false, waffe: 'stab', schwer: 1 }, 1 / 60); l = { ...l, kampf: k.k }; h = k.h; }
        const a = auftragTakt(l, h, {}, 1 / 60); l = a.l; if (a.meldung === 'geschafft') fertig = true;
      }
      expect(fertig, `${q.id} bleibt in Stufe ${l.stufe} stehen`).toBe(true);
    }
  });
  const einzeln = (q: (typeof GROSSEINSAETZE)[number], mehr: number) => raufereien(verstaerkt(q, mehr)).map((s) => ({ a: { id: q.id, titel: '', start: s.ort, xp: 0, stufen: [s] }, start: { x: s.ort.x, y: s.ort.y, z: s.ort.z + 7 } }));
  const farbe = { id: 'klecks' as const, ausbau: AUSBAU_NEU, drohne: false };
  it('sind für einen aufmerksamen Spieler zu schaffen, mit Fäusten wie mit Farbe, und dauern', () => {
    for (const q of GROSSEINSAETZE) {
      let zeit = 0;
      for (const [i, k] of einzeln(q, 0).entries()) { const [r, s] = [raufbot(k.a, k.start, 0.3), raufbot(k.a, k.start, 0.3, true, 400, null, farbe, 'schiesst')]; expect(r.m, `${q.id} ${i}: ${r.herzen} Herzen nach ${r.t.toFixed(0)} s`).toBe('geschafft'); expect(s.m, `${q.id} ${i} schießend`).toBe('geschafft'); zeit += Math.min(r.t, s.t); }
      expect(zeit, q.id).toBeGreaterThan(180);
    }
  }, 180000);
  it('gewinnen sich nicht von allein: Wer nur danebensteht oder nie ausweicht, verliert', () => {
    let [steht2, stur, n] = [0, 0, 0];
    for (const q of GROSSEINSAETZE) for (const k of einzeln(q, 1)) { n++; if (raufbot(k.a, k.start, 0.3, false, 300, null, farbe, 'steht').m !== 'geschafft') steht2++; if (raufbot(k.a, k.start, 0.3, false, 300).m !== 'geschafft') stur++; }
    expect(steht2, `${steht2} von ${n}`).toBeGreaterThan(n * 0.8); expect(stur, `${stur} von ${n}`).toBeGreaterThan(n * 0.5);
  }, 180000);
  it('Helfer suchen sich verschiedene Gegner, halten sie auf und kommen danach zurück', () => {
    const o = GROSSEINSAETZE[0]!.ort; const h0 = heldAmStart({ x: o.x, y: o.y, z: o.z + 7, modus: 'boden' });
    const lauf = (mit: boolean) => { let k = truppe({ ...kampfAnfang(), schutz: 1e6 }, ['gangster', 'autonom', 'gangster', 'glatze'], o, h0); if (mit) k = helferStellen(k, ['Rosi', 'Kolja'], h0, o); let h = h0; let ansagen = 0; const ziele = new Set<number>(); for (let i = 0; i < 1500; i++) { const q = kampfTakt(k, h, { schlag: false, sprung: false, waffe: 'faust', schwer: 1 }, 1 / 60); k = { ...q.k, schutz: 9 }; h = q.h; ansagen += q.ereignisse.filter((e) => e.was === 'ansage').length; if (k.helfer.length === 2 && k.helfer[0]!.ziel >= 0) { expect(k.helfer[0]!.ziel).not.toBe(k.helfer[1]!.ziel); ziele.add(k.helfer[0]!.ziel); } } return { k, ansagen, ziele }; };
    const [ohne, mit] = [lauf(false), lauf(true)]; expect(offen(ohne.k)).toBe(4); expect(offen(mit.k)).toBeLessThan(4); expect(mit.ansagen).toBeLessThan(ohne.ansagen);
    for (const g of mit.k.helfer) { expect(nahe(g.x, g.z, 0.3)).toHaveLength(0); expect(Number.isFinite(g.x + g.y + g.z + g.blick)).toBe(true); }
    let k = { ...mit.k, leute: [] as typeof mit.k.leute }; for (let i = 0; i < 400; i++) k = kampfTakt(k, h0, { schlag: false, sprung: false, waffe: 'faust', schwer: 1 }, 1 / 60).k;
    for (const g of k.helfer) { expect(g.zustand).toBe('schaut'); expect(Math.hypot(g.x - h0.x, g.z - h0.z)).toBeLessThan(6); }
  });
  it('geht nach einer Niederlage bei derselben Truppe weiter, nicht von vorn', () => {
    const q = GROSSEINSAETZE[1]!; let l = laufAnfang(einsatzauftrag(q, null)); const h = heldAmStart({ ...q.ort, modus: 'boden' }); l = auftragTakt(l, h, {}, 0.016).l; expect(l.kampf!.helfer).toHaveLength(2);
    l = auftragTakt({ ...l, zahl: 3, kampf: { ...l.kampf!, herzen: 0 } }, h, {}, 0.016).l; expect(l.aktiv).toBe(false); expect(l.ab).toBe(3);
    const s = l.a.stufen[0] as unknown as { truppen: readonly unknown[][] }; l = auftragTakt(l, h, {}, 0.016).l; expect(l.zahl).toBe(3); expect(offen(l.kampf!)).toBe(s.truppen[3]!.length); expect(l.kampf!.herzen).toBe(l.kampf!.voll);
  });
  it('merkt sich den angefangenen Teil und wie viele es schon waren', () => {
    const id = GROSSEINSAETZE[2]!.id; const a = standBereinigen({ ...STAND_NEU, begonnen: true, einsaetze: [id, 'quatsch'], grosse: 4, teil: { id, stufe: 3 } }); expect(a.einsaetze).toEqual([id]); expect(a.grosse).toBe(4); expect(a.teil).toEqual({ id, stufe: 3 });
    expect(standBereinigen({ ...STAND_NEU, teil: { id: 'n-plan', stufe: 1 } }).teil).toBeNull(); expect(standBereinigen({ ...STAND_NEU, teil: { id, stufe: 99 } }).teil!.stufe).toBe(GROSSEINSAETZE[2]!.stufen.length - 1); expect(standBereinigen({}).teil).toBeNull();
    expect(verschmelzen({ ...a, stempel: 2 }, { ...a, grosse: 7, teil: null, stempel: 1 })).toMatchObject({ grosse: 7, teil: { id, stufe: 3 } });
  });
  it('misst', () => {
    if (!(globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN']) return;
    for (const q of GROSSEINSAETZE) for (const mehr of [0, 1, 3]) console.log(q.id.padEnd(16), mehr, einzeln(q, mehr).map((k) => [raufbot(k.a, k.start, 0.3), raufbot(k.a, k.start, 0.45), raufbot(k.a, k.start, 0.3, true, 400, null, farbe, 'schiesst'), raufbot(k.a, k.start, 0.3, false, 400)].map((r) => `${r.m === 'geschafft' ? '' : 'X'}${r.herzen}/${r.t.toFixed(0)}`).join(' ')).join(' | '));
    void WERTE;
  }, 600000);
});
