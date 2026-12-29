import { ausDerBande } from './auftrag';
import { describe, expect, it } from 'vitest';
import { GESCHICHTE, auftragTakt, auftritteVon, ereignis, gelesen, laufAnfang, rennauftrag, sprungauftrag, zielOrte, type Auftrag, type Passiert } from './auftrag';
import { ANFANG, heldAmStart, takt, type Held } from './bewegung';
import { VERSUCHE, rennen, sprungVersuch } from './bot';
import { dingeNah, fahrendeSetzen, DINGE, HALTESTELLEN, haltOrt } from './dinge';
import { GARDEROBE_NEU, KLEIDER, outfitAus } from './kleider';
import { AUFBAU, LAENGE, LEUTE, fahrendeDinge, menschenNah, mitgenommen, traegerVon, verkehrAmStart, verkehrTakt, wagenOrt, wagenStrahl } from './leben';
import { AUSSICHTEN, BLAETTER, BUDEN, KUEREN, RENNEN, SEITEN, SPRUENGE, SZENEN, TALER, sprungSterne } from './orte';
import { PERSONEN, personOrt, steckbrief } from './personen';
import { PARCOURS } from './parkour';
import { LAVA, PROBEN, RIVALEN } from './proben';
import { bodenHoehe, dachHoehe, imWasser, lokal, nahe } from './stadt';
import { BISSEN_LANG, FAEHIGKEITEN, GEWINNE, STAND_NEU, anziehen, gehoert, kaufbar, kaufen, koennen, lernbar, medaille, neuGewonnen, punkteFrei, standBereinigen, stufe, type Stand } from './stand';

const frei = (o: { x: number; y: number; z: number }) => !nahe(o.x, o.z, 0).some((h) => o.y > h.y0 + 0.1 && o.y < dachHoehe(h, ...lokal(h, o.x, o.z)) - 0.3);

describe('Leben in der Stadt', () => {
  it('lässt Autos und Kutschen fahren, ohne dass sich zwei berühren', () => {
    let w = verkehrAmStart();
    expect(w.filter((q) => q.art === 'kutsche')).toHaveLength(3);
    const los = w.map((q) => q.s);
    for (let i = 0; i < 3000; i++) {
      w = verkehrTakt(w, null, 1 / 20);
      if (i % 20 === 0) for (const a of w) for (const b of w) if (a !== b && a.weg === b.weg && a.richtung === b.richtung && b.s > a.s) expect(b.s - a.s).toBeGreaterThan((LAENGE[a.art] + LAENGE[b.art]) / 2);
    }
    expect(w.filter((q, i) => q.s !== los[i]).length).toBe(w.length);
    for (const q of w) { const o = wagenOrt(q); expect(nahe(o.x, o.z, 0.9).filter((h) => h.art !== 'bruecke')).toHaveLength(0); }
  });
  it('hält vor dem Helden, auch die Pferde', () => {
    for (const art of ['auto', 'kutsche'] as const) {
      let w = verkehrAmStart();
      const n = w.findIndex((q) => q.art === art && q.s > 60 && q.s < 400);
      const vorn = wagenOrt({ ...w[n]!, s: w[n]!.s + 22 });
      const held = { x: vorn.x, y: vorn.y, z: vorn.z };
      for (let i = 0; i < 400; i++) { w = verkehrTakt(w, held, 1 / 30); for (const q of w) { const o = wagenOrt(q); const [c, s] = [Math.cos(o.blick), Math.sin(o.blick)]; const [dx, dz] = [held.x - o.x, held.z - o.z]; expect(Math.abs(dx * c + dz * s) < LAENGE[q.art] / 2 && Math.abs(dz * c - dx * s) < 0.9, art).toBe(false); } }
    }
  });
  it('lässt einen auf jedem Wagendach stehen, mitfahren und an der Seite nicht hinein', () => {
    const alle = verkehrAmStart();
    for (const art of ['auto', 'taxi', 'lieferwagen', 'bus', 'kutsche'] as const) {
      const i = alle.findIndex((q) => q.art === art); const w = { ...alle[i]!, s: 220 }; const wagen = alle.map((q, n) => (n === i ? w : { ...q, s: -999 })).filter((q) => q.s > -900 || q === w);
      const o = wagenOrt(w); const oben = Math.max(...AUFBAU[art].map((q) => q[4])); const [m] = AUFBAU[art].find((q) => q[4] === oben)!;
      const auf = { x: o.x + Math.cos(o.blick) * m, z: o.z + Math.sin(o.blick) * m };
      const dinge = fahrendeDinge(wagen, auf); fahrendeSetzen(dinge);
      let h = heldAmStart({ ...auf, y: o.y + oben + 2, modus: 'luft' }); const uhr = { rest: 0 };
      for (let n = 0; n < 90; n++) h = takt(h, { x: 0, z: 0, knopf: false }, ANFANG, 1 / 60, uhr).h;
      expect(h.y, art).toBeCloseTo(o.y + oben, 1); expect(traegerVon(h, dinge), art).toBe(0);
      const neu = wagenOrt({ ...w, s: 224 }); const mit = mitgenommen(h, o, neu); expect(Math.hypot(mit.x - neu.x, mit.z - neu.z)).toBeCloseTo(Math.hypot(h.x - o.x, h.z - o.z), 3);
      // Seitlich dagegen: Er bleibt draußen, und auch die Kamera schaut nicht durch.
      const [sx, sz] = [-Math.sin(o.blick), Math.cos(o.blick)]; let q = heldAmStart({ x: o.x + sx * 0.6, z: o.z + sz * 0.6, y: o.y + 0.02, modus: 'luft' });
      for (let n = 0; n < 30; n++) q = takt(q, { x: 0, z: 0, knopf: false }, ANFANG, 1 / 60, uhr).h;
      if (art !== 'kutsche') { expect(Math.abs((q.x - o.x) * sx + (q.z - o.z) * sz), art).toBeGreaterThan(AUFBAU[art][0]![2] / 2); expect(wagenStrahl({ x: o.x + sx * 5, y: o.y + 0.7, z: o.z + sz * 5 }, -sx, 0, -sz, 9, wagen)).toBeLessThan(4.5); }
      fahrendeSetzen([]);
    }
  });
  it('schickt Hunderte Leute herum, nie durch Häuser und ohne Sprünge', () => {
    expect(LEUTE.length).toBeGreaterThan(500);
    for (const m of [{ x: 0, z: 0 }, { x: -200, z: 40 }, { x: -70, z: -150 }]) {
      let alt = new Map<number, { x: number; z: number }>();
      for (let t = 0; t < 60; t += 0.25) {
        const l = menschenNah({ ...m, y: 20 }, 300 + t, 60);
        for (const q of l) { const v = alt.get(q.nr); if (v) expect(Math.hypot(q.x - v.x, q.z - v.z)).toBeLessThan(0.7); if (t % 5 === 0) expect(nahe(q.x, q.z, 0.05).filter((h) => h.art !== 'bruecke')).toHaveLength(0); }
        alt = new Map(l.map((q) => [q.nr, q]));
      }
    }
  });
  it('lässt Goethe, Schiller und die anderen frei herumlaufen, ohne irgendwo anzustoßen', () => {
    for (const p of PERSONEN) {
      let v = personOrt(p, 0);
      for (let u = 0; u < 1200; u += 0.5) { const o = personOrt(p, u); expect(Math.hypot(o.x - v.x, o.z - v.z)).toBeLessThan(1.2); /* Tim steht im zwölften Stock: Dort zählt nur, was auf seiner Höhe im Weg ist. */ const y = o.y ?? 0; expect(nahe(o.x, o.z, 0.2).filter((k) => (!y && o.x < 900) || (k.y0 < y + 1.9 && k.hoch > y + 0.3)), p.id).toHaveLength(0); expect(dingeNah(o.x, o.z, 0.1).filter((d) => d.y0 < y + 1.9 && (!y || d.y1 > y + 0.3)).map((d) => d.art), `${p.id} ${o.x.toFixed(1)},${o.z.toFixed(1)}`).toHaveLength(0); v = o; }
      expect(p.spricht.length).toBeGreaterThan(2);
    }
  });
});

/** Spielt einen Auftrag durch: Wege wirklich gelaufen, Übungen gemeldet. */
function durchspielen(a: Auftrag, laufen: boolean) {
  let l = laufAnfang(a);
  let h = heldAmStart({ ...a.start, modus: 'boden' });
  let geschafft = false;
  for (let i = 0; i < 900 && !geschafft; i++) {
    const s = l.a.stufen[l.stufe]!;
    if (s.art === 'reden') { if (laufen && s.ort) { const e = rennen(h, s.ort, 60, { nah: 7 }); expect(e.da, `${a.titel}: ${s.ziel}`).toBe(true); h = e.h; } const n = gelesen(l); l = n.l; geschafft = n.meldung === 'geschafft'; continue; }
    const p: Passiert = s.art === 'lernen' ? { [s.was]: 1, ...(s.was === 'seite' ? { seite: 3 } : {}) } : s.art === 'rollen' ? { rollt: s.anzahl } : {};
    if (s.art === 'sprung') {
      // Hinstellen, abheben, in der Mitte landen.
      for (const q of [heldAmStart({ ...s.sprung.von, modus: 'boden' }), heldAmStart({ ...s.sprung.von, modus: 'luft' }), heldAmStart({ ...s.sprung.nach, modus: 'boden' })]) { const n = auftragTakt(l, q, p, 0.05); l = n.l; if (n.meldung === 'geschafft') geschafft = true; h = q; }
      continue;
    }
    const z = zielOrte(l)[0];
    if (z && s.art !== 'jagd') {
      const ziel = s.art === 'ringe' ? { ...z, y: z.y - 1 } : z;
      const nah = s.art === 'hin' ? s.nah - 1.5 : s.art === 'ringe' ? 4.6 : l.traegt !== null ? 6 : 3.4;
      if (laufen && s.art !== 'lernen') { const e = rennen(h, ziel, 60, { nah, hoch: s.art === 'ringe' ? 5.8 : 2.4 }); expect(e.da, `${a.titel}: ${s.ziel}`).toBe(true); h = e.h; if (l.traegt !== null) h = heldAmStart({ x: h.x, y: h.y, z: h.z, modus: 'boden' }); } else h = heldAmStart({ ...z, modus: 'boden' });
    } else if (z) h = heldAmStart({ ...z, modus: 'boden' });
    const n = auftragTakt(l, h, p, 0.05);
    l = n.l; geschafft = n.meldung === 'geschafft';
  }
  return geschafft;
}
describe('Aufträge', () => {
  it('die ganze Geschichte ist zu schaffen, jeder Weg wirklich gelaufen', () => { for (const a of GESCHICHTE) expect(durchspielen(a, true), a.titel).toBe(true); });
  it('zufällige Ereignisse gehen auf, egal wo man steht', () => {
    for (let nr = 0; nr < 70; nr++) { const o = SZENEN[nr % SZENEN.length]!; const a = ereignis(nr, o); expect(durchspielen(a, nr % 5 === 0 && a.stufen[0]!.art !== 'jagd'), `${nr} ${a.titel}`).toBe(true); for (const s of a.stufen) if (s.art === 'hin') expect(frei(s.ort)).toBe(true); }
  });
  it('jede Rennstrecke bringt einem einfachen Läufer eine Medaille', () => {
    for (const r of RENNEN) {
      // Zwei Anläufe: einer mit aufgeladenen Sprüngen, einer nur mit Tippen. Der bessere zählt.
      const lauf = (laden: boolean) => { let [h, zeit] = [heldAmStart({ ...r.start, modus: 'boden' }), 0]; for (const q of r.ringe) { const e = rennen(h, { ...q, y: q.y - 1 }, 25, { nah: 4.8, laden }); if (!e.da) return Infinity; h = e.h; zeit += e.zeit; } return zeit; };
      const zeit = Math.min(lauf(true), lauf(false));
      expect(medaille(r.gold, zeit), `${r.name} ${zeit.toFixed(0)} s, Gold ${r.gold}`).toBeGreaterThanOrEqual(2);
      const s = rennauftrag(r).stufen[0]!;
      expect(s.art === 'ringe' && s.frist! > r.gold * 1.3 * 1.2).toBe(true);
    }
  });
  it('jede Sprungprobe geht ohne Fähigkeiten genau in die Mitte, und von allein keine', () => {
    for (const q of SPRUENGE) {
      const d = VERSUCHE.map((v) => sprungVersuch(q.von, q.nach, v));
      expect(sprungSterne(Math.min(...d)), q.name).toBe(3);
      expect(d.filter((w) => sprungSterne(w) > 0).length / d.length, q.name).toBeLessThan(0.8);
    }
  });
  it('eine Sprungprobe zählt nur echte Landungen', () => {
    const q = SPRUENGE[3]!;
    const a = sprungauftrag(q);
    const mach = (orte: [typeof q.von, Held['modus']][]) => { let l = laufAnfang(a); let m: string | null = null; for (const [o, modus] of orte) { const n = auftragTakt(l, heldAmStart({ ...o, modus }), {}, 0.05); l = n.l; m = n.meldung ?? m; } return { m, d: l.d }; };
    expect(mach([[q.von, 'boden'], [q.von, 'luft'], [q.von, 'boden']]).m).toBeNull();
    expect(mach([[q.von, 'boden'], [q.von, 'luft'], [{ ...q.nach, x: q.nach.x + 1.5 }, 'boden']])).toEqual({ m: 'geschafft', d: 1.5 });
    expect(mach([[q.von, 'boden'], [q.von, 'luft'], [{ ...q.nach, y: 0 }, 'boden']]).m).toBe('daneben');
    expect(mach([[{ ...q.von, x: q.von.x + 30 }, 'boden'], [q.von, 'luft'], [q.nach, 'boden']]).m).toBeNull();
  });
});

describe('Orte', () => {
  it('an jeder Haltestelle steht ein Häuschen, und man steigt im Freien aus', () => { for (const q of HALTESTELLEN) { expect(DINGE.some((d) => d.art === 'wartehaus' && Math.hypot(d.x - q.x, d.z - q.z) < 1), q.name).toBe(true); expect(frei(haltOrt(q)), q.name).toBe(true); } });
  it('nichts liegt in einer Wand oder im Wasser', () => {
    expect([BLAETTER.length, SEITEN.length, AUSSICHTEN.length, RENNEN.length, SPRUENGE.length]).toEqual([70, 8, 10, 8, 12]);
    expect(TALER.length).toBeGreaterThan(200);
    for (const o of [...BLAETTER, ...SEITEN, ...AUSSICHTEN, ...TALER, ...SZENEN, ...BUDEN, ...RENNEN.map((r) => r.start), ...GESCHICHTE.map((g) => g.start)]) { expect(frei(o), JSON.stringify(o)).toBe(true); expect(imWasser(o.x, o.z) && o.y < bodenHoehe(o.x, o.z)).toBe(false); }
    for (const b of BUDEN) expect(nahe(b.x, b.z, 0.8)).toHaveLength(0);
  });
  it('Seiten, Aussichten und die Blätter diesseits der Ilm erreicht ein einfacher Läufer', () => {
    const f: string[] = [];
    for (const o of [...BLAETTER, ...SEITEN, ...AUSSICHTEN]) { const s = SZENEN.reduce((a, b) => (Math.hypot(a.x - o.x, a.z - o.z) < Math.hypot(b.x - o.x, b.z - o.z) ? a : b)); if (!rennen(heldAmStart({ ...s, modus: 'boden' }), o, 60, { nah: 2.8 }).da) f.push(o.id); }
    // Was an den Wimpelleinen hängt oder hinter der Brücke liegt, findet nur, wer den Weg dorthin kennt.
    expect(f.length, f.join()).toBeLessThan(10);
    expect(f.filter((id) => !id.startsWith('blatt'))).toEqual([]);
  });
});

describe('Spielstand', () => {
  it('übersteht Müll und behält Echtes', () => {
    for (const m of [null, 7, 'x', [], { xp: NaN, blaetter: 'nein', rennen: 4, an: 3, faehig: ['luft', 'quatsch'], taler: -5 }]) { const s = standBereinigen(m); expect(s).toEqual({ ...STAND_NEU, begonnen: false }); }
    const s: Stand = { ...STAND_NEU, begonnen: true, film: true, geschichte: 3, xp: 900, taler: 55, schwer: 2, blaetter: [BLAETTER[2]!.id], rennen: { [RENNEN[1]!.id]: 3 }, spruenge: { [SPRUENGE[0]!.id]: 2 }, kueren: { [KUEREN[2]!.id]: 1 }, kuer: 4200, faehig: ['luft'], besitz: ['o-senf'], an: { ...GARDEROBE_NEU, oben: 'o-senf', kopf: 'k-caph' } };
    expect(standBereinigen(JSON.parse(JSON.stringify(s)))).toEqual(s);
    // Getragen wird nur, was einem gehört.
    expect(standBereinigen({ ...s, besitz: [] }).an.oben).toBe(GARDEROBE_NEU.oben);
  });
  it('gibt je Stufe einen Punkt, und jede Fähigkeit wirkt', () => {
    expect(stufe(0).stufe).toBe(1);
    expect(stufe(150).stufe).toBe(2);
    const viel: Stand = { ...STAND_NEU, xp: 20000 };
    expect(punkteFrei(viel)).toBeGreaterThan(FAEHIGKEITEN.length);
    for (const q of FAEHIGKEITEN) { expect(lernbar(STAND_NEU, q.id)).toBe(false); expect(lernbar(viel, q.id)).toBe(true); }
    for (const id of ['luft', 'sprung', 'wand', 'tempo', 'dreifach', 'ueber', 'rolle', 'zug', 'fluss'] as const) expect(koennen({ ...viel, faehig: [id] })).not.toEqual(koennen(viel));
    expect(koennen(viel, { art: 'wurst', rest: BISSEN_LANG }).tempo).toBeGreaterThan(1);
    expect(koennen(viel, { art: 'eis', rest: BISSEN_LANG }).sprung).toBeGreaterThan(1);
  });
  it('kennt jede Figur, die in einem Auftrag spricht oder auftritt', () => {
    const alle = [...GESCHICHTE, ...Array.from({ length: 12 }, (_, i) => ereignis(i, heldAmStart()))];
    for (const a of alle) a.stufen.forEach((s, stufeNr) => {
      if (s.art === 'reden') for (const z of [...s.zeilen, ...(s.wahl ?? []).map((w) => w.antwort)]) if (z.wer !== 'Flo' && z.wer !== 'Juno' && !ausDerBande(z.wer)) expect(steckbrief(z.wer)?.rolle, `${a.id}: ${z.wer}`).toBeTruthy();
      expect(() => auftritteVon({ ...laufAnfang(a), stufe: stufeNr }, null, 0), `${a.id} Stufe ${stufeNr}`).not.toThrow();
      expect(() => auftritteVon(null, a, 0)).not.toThrow();
    });
  });
  it('hat einen Kleiderschrank, in dem man alles kaufen oder gewinnen kann', () => {
    expect(new Set(KLEIDER.map((k) => k.id)).size).toBe(KLEIDER.length);
    for (const p of ['oben', 'hose', 'schuh', 'kopf', 'ruck'] as const) expect(KLEIDER.filter((k) => k.platz === p && !k.fuer && !k.preis).length, p).toBeGreaterThan(0);
    // Flo trägt von Haus aus eine Basecap und keinen Helm.
    expect(outfitAus(GARDEROBE_NEU).kopf).toBe('kappe');
    expect(KLEIDER.some((k) => k.platz === 'kopf' && k.schnitt === 'radhelm')).toBe(false);
    const teuer = KLEIDER.find((k) => (k.preis ?? 0) > 100)!;
    expect(kaufbar(STAND_NEU, teuer)).toBe(false);
    const reich = kaufen({ ...STAND_NEU, taler: 500 }, teuer);
    expect([reich.taler, gehoert(reich, teuer), reich.an[teuer.platz]]).toEqual([500 - teuer.preis!, true, teuer.id]);
    expect(kaufen(reich, teuer)).toBe(reich);
    expect(anziehen(STAND_NEU, teuer)).toBe(STAND_NEU);
    const alles: Stand = { ...STAND_NEU, geschichte: GESCHICHTE.length, blaetter: BLAETTER.map((b) => b.id), seiten: SEITEN.map((b) => b.id), aussichten: AUSSICHTEN.map((b) => b.id), rennen: Object.fromEntries(RENNEN.map((r) => [r.id, 3])), spruenge: Object.fromEntries(SPRUENGE.map((r) => [r.id, 3])), kueren: Object.fromEntries(KUEREN.map((r) => [r.id, 3])), proben: PROBEN.map((r) => r.id), lava: Object.fromEntries(LAVA.map((r) => [r.id, 1])), duelle: RIVALEN.map((r) => r.id), parcours: Object.fromEntries(PARCOURS.map((r) => [r.id, 3])) };
    for (const [id, g] of Object.entries(GEWINNE)) { expect(g.frei(STAND_NEU), id).toBe(false); expect(g.frei(alles), id).toBe(true); expect(KLEIDER.some((k) => k.fuer === id), id).toBe(true); }
    expect(neuGewonnen(STAND_NEU, alles).length).toBe(KLEIDER.filter((k) => k.fuer).length);
  });
});
