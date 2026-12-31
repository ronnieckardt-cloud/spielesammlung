import { describe, expect, it } from 'vitest';
import { HELFER_MAX, HILFT, ausladen, fairFuer, herIst, lageLesen, postLesen, sendungText, tauschWert, tauschbar, uebrig, verbuendete, verladen, type Nachbar } from './nachbarn';
import { deckel, neueWelt } from './logik';
import { NOT, type NotArt } from './gefahr';
import { bekannteWaren } from './waren';

const mia: Nachbar = { name: 'Mia', am: '', epoche: 1, leute: 80, da: false, bund: null, friede: null, not: null };
describe('Nachbarn', () => {
  it('nimmt vom Server nur, was stimmt', () => {
    const l = lageLesen({ nachbarn: [{ name: 'Mia', epoche: 9, leute: '12', da: 1, bund: 'quatsch', not: 'raub' }, { name: '' }, null, 5], angebote: [{ id: 'a', name: 'Mia', ware: 'holz', menge: 5, will: 'fisch', willMenge: 7 }, { id: 'b', name: 'Mia', ware: 'gold', menge: 5, will: 'fisch', willMenge: 7 }, { id: 'c', name: 'Mia', ware: 'holz', menge: 500, will: 'fisch', willMenge: 7 }] });
    expect(l.nachbarn).toEqual([{ name: 'Mia', am: '', epoche: 4, leute: 12, da: false, bund: null, friede: null, not: 'raub' }]);
    expect(l.angebote.map((q) => q.id)).toEqual(['a']);
    expect(lageLesen(null)).toEqual({ nachbarn: [], angebote: [], meine: [] });
    expect(postLesen([{ name: 'Mia', art: 'geschenk', ware: 'holz', menge: 3 }, { name: 'Mia', art: 'geschenk', ware: 'constructor', menge: 3 }, 'x'])).toHaveLength(1);
  });
  it('lässt beim Verladen und Ausladen nichts verschwinden und nichts entstehen', () => {
    const w = neueWelt(1);
    const vor = w.lager[0]!.holz;
    expect(verladen(w, 'holz', 10)).toBe(true);
    expect(w.lager[0]!.holz).toBe(vor - 10);
    ausladen(w, 'holz', 10);
    expect(w.lager[0]!.holz).toBe(vor);
    expect(verladen(w, 'glas', 1)).toBe(false);
    w.lager[0]!.fisch = deckel(w, 0);
    ausladen(w, 'fisch', 20);
    expect(w.lager[0]!.fisch).toBe(deckel(w, 0) + 20);
    expect(uebrig(w, 'fisch')).toBe(40);
  });
  it('bietet nur an, was beide schon kennen', () => {
    const w = neueWelt(1); w.epoche = 4;
    expect(tauschbar(w, mia)).toContain('glas');
    expect(tauschbar(w, mia)).not.toContain('plastik');
    expect(tauschbar(w, { ...mia, epoche: 4 })).toEqual(bekannteWaren(4));
  });
  it('schlägt einen fairen Tausch vor', () => {
    for (const [p, m, q] of [['holz', 20, 'fisch'], ['tuch', 5, 'brot'], ['fisch', 10, 'werkzeug']] as const) { const v = tauschWert(p, m, q, fairFuer(p, m, q)); expect(v).toBeGreaterThan(0.6); expect(v).toBeLessThan(1.6); }
  });
  it('kennt für jede Not etwas, das hilft', () => { for (const k of Object.keys(NOT) as NotArt[]) expect(HILFT[k].menge).toBeGreaterThan(0); });
  it('nimmt höchstens zwei Verbündete mit', () => {
    const l = lageLesen({ nachbarn: ['A', 'B', 'C'].map((name) => ({ name, bund: 'bund' })) });
    expect(verbuendete(l)).toHaveLength(HELFER_MAX);
  });
  it('spricht verständlich', () => {
    expect(sendungText({ name: 'Mia', art: 'geschenk', ware: 'holz', menge: 5 })).toBe('Geschenk von Mia: 5 Holz');
    const j = Date.parse('2026-12-30T12:00:00Z');
    expect([herIst('2026-12-30T11:59:00Z', j), herIst('2026-12-30T11:20:00Z', j), herIst('2026-12-29T08:00:00Z', j), herIst('x', j)]).toEqual(['gerade eben', 'vor 40 Min.', 'gestern', '']);
  });
});
