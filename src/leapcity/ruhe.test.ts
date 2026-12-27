import { describe, expect, it } from 'vitest';
import { ereignis } from './auftrag';
import { SORTEN, TATEN, neueBande } from './banden';
import { ABSTAND, PAUSE, UEBERFAELLIG, gemeldet, istDran, reihum, ruheAnfang, ruheTakt, type Melder } from './ruhe';

const frei = { marke: '', offen: false, belegt: false };
describe('Ruhe zwischen den Aufgaben', () => {
  it('lässt nach jeder Aufgabe erst einmal Zeit, ganz gleich wer dran wäre', () => {
    let t = ruheTakt(ruheAnfang(), frei, 1000); expect(istDran(t, 'tim')).toBe(true);
    t = ruheTakt(t, { ...frei, marke: 'h-1/0' }, 1); t = ruheTakt(t, { ...frei, marke: 'h-1/0' }, 500); expect(t.frei).toBe(0);
    t = ruheTakt(t, frei, 1); for (const w of ['tim', 'ereignis', 'bande'] as const) expect(istDran(ruheTakt(t, frei, PAUSE - 5), w)).toBe(false);
    expect(istDran(ruheTakt(t, frei, PAUSE), 'ereignis')).toBe(true);
  });
  it('zählt nicht weiter, solange geredet wird oder Flo in einem Haus ist, und ein offenes Kapitel hat Vorrang', () => {
    let t = ruheTakt(ruheAnfang(), frei, 140); t = ruheTakt(t, { ...frei, belegt: true }, 1); expect(t.frei).toBe(0);
    const kapitel = { marke: 'g3/1', offen: true, belegt: false }; t = ruheTakt(t, kapitel, 1); t = ruheTakt(t, kapitel, PAUSE * 2); expect(istDran(t, 'tim')).toBe(false); expect(istDran(ruheTakt(t, kapitel, PAUSE * 1.1), 'tim')).toBe(true);
  });
  it('bringt in einer halben Stunde Herumlaufen höchstens elf Meldungen und nie zwei kurz hintereinander', () => {
    let t = ruheAnfang(); const wann: number[] = []; const wer: Melder[] = [];
    for (let s = 0; s < 1800; s++) { t = ruheTakt(t, frei, 1); const w = (['tim', 'ereignis', 'bande'] as const).find((q) => istDran(t, q)); if (w) { t = gemeldet(t, w); wann.push(s); wer.push(w); } }
    expect(wann.length).toBeLessThanOrEqual(11); expect(new Set(wer).size).toBe(3); wann.slice(1).forEach((w, i) => { expect(w - wann[i]!).toBeGreaterThanOrEqual(PAUSE - 1); expect(wer[i + 1]).not.toBe(wer[i]); });
    expect(Math.min(...Object.values(ABSTAND))).toBeGreaterThan(PAUSE * 2);
  });
  it('lässt Tim auch dann zu Wort kommen, wenn Flo dauernd kleine Sachen macht', () => {
    // Alle anderthalb Minuten ein Rennen oder eine Kür: Die lange Pause käme so nie zustande.
    const lauf = (wartet: number) => { let t = ruheAnfang(); for (let s = 0; s < 1200; s++) { t = ruheTakt(t, { ...frei, marke: s % 90 < 30 ? `h-${Math.floor(s / 90)}/0` : '' }, 1); if (istDran(t, 'tim', wartet)) return s; } return null; };
    expect(lauf(0)).toBeNull(); expect(lauf(UEBERFAELLIG + 1)).toBeLessThan(90);
  });
  it('wiederholt nichts, bevor alles einmal dran war', () => {
    for (const n of [6, 18, 22]) for (let k = 0; k < 12; k++) expect(new Set(Array.from({ length: n }, (_, i) => reihum('x', n, k * n + i))).size).toBe(n);
    for (let i = 1; i < 400; i++) expect(reihum('y', 6, i)).not.toBe(reihum('y', 6, i - 1));
    const titel = Array.from({ length: 20 }, (_, i) => ereignis(i, { x: 0, z: 0 }).titel); expect(new Set(titel).size).toBe(20);
    const taten = Array.from({ length: TATEN.length }, (_, i) => neueBande(i + TATEN.length, { x: -120, z: 60 })?.sorte.grund).filter(Boolean); expect(new Set(taten).size).toBe(taten.length); expect(taten.length).toBeGreaterThan(8);
    expect(SORTEN.length * TATEN.length).toBeGreaterThan(80);
  });
});
