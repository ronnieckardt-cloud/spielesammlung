import { describe, expect, it } from 'vitest';
import { GESCHICHTE, auftragTakt, ausDerBande, laufAnfang, wartend, type Lauf } from './auftrag';
import { heldAmStart } from './bewegung';
import { baeumeNah, dingeNah } from './dinge';
import { EINSAETZE, ERSTER_FUNK, TATORTE, eileFuer, einsatzauftrag, funkspruch, naechsterEinsatz, stoertNicht } from './einsaetze';
import { GROSSEINSAETZE } from './grosseinsaetze';
import { extra } from './extras';
import { REVIERE } from './faelle';
import { kampfTakt, offen, steht } from './gauner';
import { KAEMPFE } from './kampfmodus';
import { steckbrief } from './personen';
import { verschmelzen } from './sicherung';
import { nahe } from './stadt';
import { STAND_NEU, standBereinigen } from './stand';

const platz = (o: { x: number; y: number; z: number }) => heldAmStart({ x: o.x, y: o.y, z: o.z, modus: 'boden' });
describe('Tim am Funk', () => {
  it('ruft nur an freie Plätze', () => {
    for (const [name, o] of Object.entries(TATORTE)) for (let a = 0; a < 16; a++) for (const r of [3.2, 6, 9]) {
      const [x, z] = [o.x + Math.cos((a / 8) * Math.PI) * r, o.z + Math.sin((a / 8) * Math.PI) * r];
      expect(nahe(x, z, 0.4).length, `${name} ${a} ${r}`).toBe(0); expect(baeumeNah(o.x, o.z, 8), name).toHaveLength(0);
      if (r < 4) expect(dingeNah(x, z, 0.3).filter((d) => d.y0 < o.y + 1).length, name).toBe(0);
    }
  });
  it('hat acht verschiedene Gründe, die in zwei Zeilen passen, und kennt jeden, der spricht', () => {
    expect(EINSAETZE).toHaveLength(8); expect(new Set(EINSAETZE.map((q) => q.id)).size).toBe(8); expect(new Set(EINSAETZE.map((q) => q.gerettet)).size).toBe(8);
    for (const q of EINSAETZE) {
      expect(q.id).toMatch(/^n-/); expect(extra(q.id)).toBeUndefined(); expect(q.stufen[0]!.art).toBe('rauferei'); expect(q.stufen.at(-1)!.art).toBe('reden');
      for (const satz of [...q.funk, ...funkspruch(q, true)]) expect(satz.length, satz).toBeLessThanOrEqual(150);
      for (const s of q.stufen) if (s.art === 'reden') for (const z of s.zeilen) if (!['Flo', 'Juno'].includes(z.wer) && !ausDerBande(z.wer)) expect(steckbrief(z.wer as 'Tim')?.rolle, z.wer).toBeTruthy();
    }
    for (const q of KAEMPFE) { expect(q.grund.length, q.id).toBeLessThanOrEqual(150); if (!q.endlos) expect(q.danach.length, q.id).toBeGreaterThan(10); }
  });
  it('lässt sich von vorn bis hinten durchspielen', () => {
    for (const q of EINSAETZE) {
      let l: Lauf = laufAnfang(einsatzauftrag(q, { x: 9, z: 7 })); let h = platz({ x: 9, y: 0, z: 7 }); let [n, fertig] = [0, false];
      for (; n < 60000 && !fertig; n++) {
        const s = l.a.stufen[l.stufe]!;
        if (s.art === 'hin' || s.art === 'rauferei') { if (!l.aktiv) h = platz(s.ort); }
        else if (s.art === 'jagd') { const d = l.drohne ?? s.weg[0]!; h = platz({ x: d.x, y: d.y, z: d.z }); }
        if (s.art === 'reden') { l = { ...laufAnfang(l.a), stufe: l.stufe + 1 }; fertig = l.stufe >= l.a.stufen.length; continue; }
        if (l.kampf && offen(l.kampf)) { const g = l.kampf.leute.find(steht)!; h = { ...h, x: h.x + Math.max(-0.1, Math.min(0.1, g.x - h.x)), z: h.z + Math.max(-0.1, Math.min(0.1, g.z - h.z)) }; const k = kampfTakt({ ...l.kampf, schutz: 1 }, h, { schlag: n % 20 === 0, sprung: false, waffe: 'stab', schwer: 1 }, 1 / 60); l = { ...l, kampf: k.k }; h = k.h; }
        const a = auftragTakt(l, h, {}, 1 / 60); l = a.l; if (a.meldung === 'geschafft') fertig = true;
      }
      expect(fertig, `${q.id} bleibt in Stufe ${l.stufe} stehen`).toBe(true);
    }
  });
  it('zeigt die Bande schon von weitem, und beim Loslegen stehen alle noch am selben Fleck', () => {
    const l = laufAnfang(einsatzauftrag(EINSAETZE[0]!, { x: 0, z: 0 })); const w = wartend(l)!; expect(w.leute).toHaveLength(2); expect(wartend(l)).toBe(w);
    const m = auftragTakt({ ...laufAnfang(l.a), stufe: 1 }, platz({ ...REVIERE.bolzplatz, x: REVIERE.bolzplatz.x - 10 }), {}, 0.016).l;
    expect(m.kampf!.leute.map((g) => [g.x, g.z])).toEqual(w.leute.map((g) => [g.x, g.z])); expect(wartend(m)).toBeNull(); expect(wartend(null)).toBeNull();
  });
  it('gibt für den Weg genug Zeit, aber nicht zum Trödeln', () => {
    // Zu Fuß schafft Flo gut elf Meter in der Sekunde, mit Umwegen rund acht.
    for (const q of EINSAETZE) for (const von of [{ x: 0, z: 0 }, { x: -268, z: 0 }, { x: 90, z: -80 }]) { const d = Math.hypot(q.ort.x - von.x, q.ort.z - von.z); const e = eileFuer(von, q.ort); expect(e, q.id).toBeGreaterThan((d - 22) / 8.5); expect(e, q.id).toBeLessThan(Math.max(31, 25 + d / 5)); }
  });
  it('meldet sich der Reihe nach, nach je zwei kleinen mit einem großen, und hört nie auf', () => {
    expect(naechsterEinsatz([]).id).toBe('n-plan'); expect(naechsterEinsatz(['n-plan']).id).toBe('n-ringe'); expect(naechsterEinsatz(['n-plan', 'n-ringe']).id).toBe(GROSSEINSAETZE[0]!.id);
    // Wer die kleinen längst alle hat, bekommt nur noch große.
    const klein = EINSAETZE.map((q) => q.id); expect(naechsterEinsatz(klein).id).toBe(GROSSEINSAETZE[0]!.id);
    const da: string[] = []; for (let i = 0; i < 14; i++) da.push(naechsterEinsatz(da).id); expect(new Set(da).size).toBe(14);
    const weiter = Array.from({ length: 24 }, (_, i) => naechsterEinsatz(da, 6 + i).id); expect(new Set(weiter).size).toBe(6); weiter.slice(1).forEach((id, i) => expect(id).not.toBe(weiter[i]));
  });
  it('stört ein Kapitel nur, wenn dort gerade nichts läuft', () => {
    expect(stoertNicht(null)).toBe(true);
    const g = GESCHICHTE[0]!; const l = laufAnfang(g);
    const nr = (art: string) => g.stufen.findIndex((s) => s.art === art);
    expect(stoertNicht({ ...l, stufe: nr('hin') })).toBe(true); expect(stoertNicht({ ...l, stufe: nr('hin'), aktiv: true })).toBe(false); expect(stoertNicht({ ...l, stufe: nr('hin'), traegt: 1 })).toBe(false);
    expect(stoertNicht(laufAnfang(einsatzauftrag(EINSAETZE[0]!, null)))).toBe(false); expect(stoertNicht({ ...l, a: { ...g, id: 'h-1' } })).toBe(false);
  });
  it('merkt sich alles über zwei Geräte, und alte Spielstände warten nicht noch einmal eine Viertelstunde', () => {
    const a = standBereinigen({ ...STAND_NEU, begonnen: true, einsaetze: ['n-plan', 'quatsch'], spielzeit: 1200, funk: 1500 }); expect(a.einsaetze).toEqual(['n-plan']); expect(a.funk).toBe(1500); expect(a.film).toBe(true);
    const v = verschmelzen({ ...a, stempel: 1 }, { ...a, einsaetze: ['n-ringe'], spielzeit: 90, stempel: 2 }); expect([...v.einsaetze].sort()).toEqual(['n-plan', 'n-ringe']); expect(v.spielzeit).toBe(1200);
    const alt: Record<string, unknown> = { ...STAND_NEU, begonnen: true, xp: 900 }; delete alt['spielzeit']; delete alt['funk']; const b = standBereinigen(alt); expect(b.funk - b.spielzeit).toBe(45);
    const neu = standBereinigen({}); expect(neu.funk - neu.spielzeit).toBe(ERSTER_FUNK); expect(neu.film).toBe(false);
    // Eine verstellte Zahl darf Tim nicht für immer stumm machen.
    expect(standBereinigen({ ...STAND_NEU, funk: 9e7 }).funk).toBe(ERSTER_FUNK);
  });
});
