import { describe, expect, it } from 'vitest';
import { GESCHICHTE, auftragTakt, auftritteVon, ereignis, gelesen, laufAnfang, rennauftrag, sprungauftrag, zielOrte, type Auftrag, type Passiert } from './auftrag';
import { ANFANG, KEINE, heldAmStart, takt, type Held } from './bewegung';
import { VERSUCHE, rennen, sprungVersuch } from './bot';
import { dingeNah } from './dinge';
import { KAMPF_LEER, WERTE, kampfTakt, nahesterRobo, robosSetzen, type RoboArt } from './kampf';
import { GARDEROBE_NEU, KLEIDER, outfitAus } from './kleider';
import { DACH, LAENGE, LEUTE, menschenNah, verkehrAmStart, verkehrTakt, wagenDach, wagenOrt } from './leben';
import { AUSSICHTEN, BLAETTER, BUDEN, KUEREN, RENNEN, SEITEN, SPRUENGE, SZENEN, TALER, sprungSterne } from './orte';
import { PERSONEN, personOrt, steckbrief } from './personen';
import { bodenHoehe, dachHoehe, imWasser, lokal, nahe } from './stadt';
import { BISSEN_LANG, FAEHIGKEITEN, GEWINNE, SCHWEREN, STAND_NEU, anziehen, gehoert, kaufbar, kaufen, koennen, lernbar, medaille, neuGewonnen, punkteFrei, standBereinigen, stufe, type Stand } from './stand';

const frei = (o: { x: number; y: number; z: number }) => !nahe(o.x, o.z, 0).some((h) => o.y > h.y0 + 0.1 && o.y < dachHoehe(h, ...lokal(h, o.x, o.z)) - 0.3);
const MITTE = { x: 4, y: 0, z: 4 };

/** Ein Kämpfer mit Reaktionszeit: Er sieht das Ausholen erst nach `traege` Sekunden. */
function kaempfen(arten: RoboArt[], traege: number, haut = true, haerte = 1) {
  let k = robosSetzen(KAMPF_LEER(), arten, MITTE);
  let h: Held = heldAmStart({ ...MITTE, x: 9, modus: 'boden' });
  const uhr = { rest: 0 };
  let [leben, t] = [100, 0];
  for (; t < 120 && leben > 0 && k.robos.some((r) => r.zustand !== 'aus'); t += 1 / 30) {
    const droht = k.robos.some((r) => r.zustand === 'holtAus' && r.uhr > traege && Math.hypot(r.x - h.x, r.z - h.z) < WERTE[r.art].reich + 1);
    const z = nahesterRobo(k, h, 40);
    const d = z ? Math.hypot(z.x - h.x, z.z - h.z) : 0;
    const r = kampfTakt(k, h, { schlag: haut && !droht && Math.floor(t * 30) % 9 === 0, stampf: 0, ausweichen: droht, staerke: 1, haerte }, 1 / 30);
    k = r.k;
    h = takt(r.h, { ...KEINE, x: z && d > 5 ? (z.x - h.x) / d : 0, z: z && d > 5 ? (z.z - h.z) / d : 0 }, ANFANG, 1 / 30, uhr).h;
    for (const e of r.ereignisse) if (e.was === 'aua') leben -= e.schaden!;
    leben = Math.min(100, leben + 1.2 / 30);
  }
  return { leben: Math.round(leben), aus: !k.robos.some((r) => r.zustand !== 'aus') };
}

describe('Kampf', () => {
  it('ist mit Ausweichen zu schaffen und ohne nicht umsonst', () => {
    for (const w of [['greifer', 'greifer', 'greifer'], ['brocken', 'greifer', 'spucker'], ['brocken', 'spucker', 'spucker', 'greifer'], ['flitzer', 'flitzer', 'flitzer'], ['koloss']] as RoboArt[][]) {
      const gut = kaempfen(w, 0.3);
      expect(gut.aus, w.join()).toBe(true);
      expect(gut.leben).toBeGreaterThan(20);
    }
    expect(kaempfen(['koloss'], 9).aus).toBe(false);
    expect(kaempfen(['greifer', 'greifer', 'greifer'], 9, false).aus).toBe(false);
  });
  it('trifft auf Schwer härter und auf Leicht sanfter', () => {
    const [l, m, s] = SCHWEREN.map((q) => kaempfen(['brocken', 'greifer', 'spucker'], 0.75, true, q.schaden).leben);
    expect(l!).toBeGreaterThanOrEqual(m!);
    expect(m!).toBeGreaterThanOrEqual(s!);
    expect(l!).toBeGreaterThan(s!);
  });
  it('lässt nie mehr als zwei gleichzeitig ausholen', () => {
    let k = robosSetzen(KAMPF_LEER(), ['greifer', 'greifer', 'greifer', 'flitzer', 'flitzer'], MITTE);
    const h = heldAmStart({ ...MITTE, modus: 'boden' });
    for (let i = 0; i < 900; i++) { k = kampfTakt(k, h, { schlag: false, stampf: 0, ausweichen: false, staerke: 1 }, 1 / 30).k; expect(k.robos.filter((r) => r.zustand === 'holtAus').length).toBeLessThanOrEqual(2); }
  });
});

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
  it('lässt einen auf Wagendächern abfedern', () => {
    const w = verkehrAmStart()[0]!;
    const o = { ...wagenOrt(w), w };
    expect(wagenDach({ x: o.x, y: o.y + DACH[w.art] - 0.2, z: o.z, vy: -9 }, [o])).toBe(true);
    expect(wagenDach({ x: o.x, y: o.y + DACH[w.art] - 0.2, z: o.z, vy: 3 }, [o])).toBe(false);
    expect(wagenDach({ x: o.x + 9, y: o.y + 1, z: o.z + 9, vy: -9 }, [o])).toBe(false);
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
      for (let u = 0; u < 1200; u += 0.5) { const o = personOrt(p, u); expect(Math.hypot(o.x - v.x, o.z - v.z)).toBeLessThan(1.2); expect(nahe(o.x, o.z, 0.2), p.id).toHaveLength(0); expect(dingeNah(o.x, o.z, 0.1).filter((d) => d.y0 < 1.9).map((d) => d.art), `${p.id} ${o.x.toFixed(1)},${o.z.toFixed(1)}`).toHaveLength(0); v = o; }
      expect(p.spricht.length).toBeGreaterThan(2);
    }
  });
});

/** Spielt einen Auftrag durch: Wege wirklich gelaufen, Kämpfe und Übungen gemeldet. */
function durchspielen(a: Auftrag, laufen: boolean) {
  let l = laufAnfang(a);
  let k = KAMPF_LEER();
  let h = heldAmStart({ ...a.start, modus: 'boden' });
  let geschafft = false;
  for (let i = 0; i < 900 && !geschafft; i++) {
    const s = l.a.stufen[l.stufe]!;
    if (s.art === 'reden') { if (laufen && s.ort) { const e = rennen(h, s.ort, 60, { nah: 7 }); expect(e.da, `${a.titel}: ${s.ziel}`).toBe(true); h = e.h; } const n = gelesen(l, k); l = n.l; geschafft = n.meldung === 'geschafft'; continue; }
    const p: Passiert = s.art === 'lernen' ? { [s.was]: 1, ...(s.was === 'seite' ? { seite: 3 } : {}) } : s.art === 'rollen' ? { rollt: s.anzahl } : {};
    k = { ...k, robos: k.robos.map((r) => ({ ...r, zustand: 'aus' as const })) };
    if (s.art === 'sprung') {
      // Hinstellen, abheben, in der Mitte landen.
      for (const q of [heldAmStart({ ...s.sprung.von, modus: 'boden' }), heldAmStart({ ...s.sprung.von, modus: 'luft' }), heldAmStart({ ...s.sprung.nach, modus: 'boden' })]) { const n = auftragTakt(l, q, k, p, 0.05); l = n.l; if (n.meldung === 'geschafft') geschafft = true; h = q; }
      continue;
    }
    const z = zielOrte(l)[0];
    if (z && s.art !== 'jagd') {
      const ziel = s.art === 'ringe' ? { ...z, y: z.y - 1 } : z;
      const nah = s.art === 'hin' ? s.nah - 1.5 : s.art === 'kampf' ? 20 : s.art === 'ringe' ? 4.6 : l.traegt !== null ? 6 : 3.4;
      if (laufen && s.art !== 'lernen') { const e = rennen(h, ziel, 60, { nah, hoch: s.art === 'ringe' ? 5.8 : 2.4 }); expect(e.da, `${a.titel}: ${s.ziel}`).toBe(true); h = e.h; if (l.traegt !== null) h = heldAmStart({ x: h.x, y: h.y, z: h.z, modus: 'boden' }); } else h = heldAmStart({ ...z, modus: 'boden' });
    } else if (z) h = heldAmStart({ ...z, modus: 'boden' });
    const n = auftragTakt(l, h, k, p, 0.05);
    l = n.l; k = n.kampf; geschafft = n.meldung === 'geschafft';
  }
  return geschafft;
}
describe('Aufträge', () => {
  it('die ganze Geschichte ist zu schaffen, jeder Weg wirklich gelaufen', () => { for (const a of GESCHICHTE) expect(durchspielen(a, true), a.titel).toBe(true); });
  it('zufällige Ereignisse gehen auf, egal wo man steht', () => {
    for (let nr = 0; nr < 70; nr++) { const o = SZENEN[nr % SZENEN.length]!; const a = ereignis(nr, o); expect(durchspielen(a, nr % 5 === 0 && a.stufen[0]!.art !== 'jagd'), `${nr} ${a.titel}`).toBe(true); for (const s of a.stufen) if (s.art === 'hin' || s.art === 'kampf') expect(frei(s.ort)).toBe(true); }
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
      expect(d.filter((w) => sprungSterne(w) > 0).length / d.length, q.name).toBeLessThan(0.6);
    }
  });
  it('eine Sprungprobe zählt nur echte Landungen', () => {
    const q = SPRUENGE[3]!;
    const a = sprungauftrag(q);
    const mach = (orte: [typeof q.von, Held['modus']][]) => { let l = laufAnfang(a); let m: string | null = null; for (const [o, modus] of orte) { const n = auftragTakt(l, heldAmStart({ ...o, modus }), KAMPF_LEER(), {}, 0.05); l = n.l; m = n.meldung ?? m; } return { m, d: l.d }; };
    expect(mach([[q.von, 'boden'], [q.von, 'luft'], [q.von, 'boden']]).m).toBeNull();
    expect(mach([[q.von, 'boden'], [q.von, 'luft'], [{ ...q.nach, x: q.nach.x + 1.5 }, 'boden']])).toEqual({ m: 'geschafft', d: 1.5 });
    expect(mach([[q.von, 'boden'], [q.von, 'luft'], [{ ...q.nach, y: 0 }, 'boden']]).m).toBe('daneben');
    expect(mach([[{ ...q.von, x: q.von.x + 30 }, 'boden'], [q.von, 'luft'], [q.nach, 'boden']]).m).toBeNull();
  });
});

describe('Orte', () => {
  it('nichts liegt in einer Wand oder im Wasser', () => {
    expect([BLAETTER.length, SEITEN.length, AUSSICHTEN.length, RENNEN.length, SPRUENGE.length]).toEqual([50, 8, 6, 8, 12]);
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
    const s: Stand = { ...STAND_NEU, begonnen: true, geschichte: 3, xp: 900, taler: 55, schwer: 2, blaetter: [BLAETTER[2]!.id], rennen: { [RENNEN[1]!.id]: 3 }, spruenge: { [SPRUENGE[0]!.id]: 2 }, kueren: { [KUEREN[2]!.id]: 1 }, kuer: 4200, faehig: ['luft'], besitz: ['o-senf'], an: { ...GARDEROBE_NEU, oben: 'o-senf', kopf: 'k-caph' } };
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
    for (const id of ['luft', 'sprung', 'wand', 'tempo', 'dreifach'] as const) expect(koennen({ ...viel, faehig: [id] })).not.toEqual(koennen(viel));
    expect(koennen(viel, { art: 'wurst', rest: BISSEN_LANG }).tempo).toBeGreaterThan(1);
    expect(koennen(viel, { art: 'eis', rest: BISSEN_LANG }).sprung).toBeGreaterThan(1);
  });
  it('kennt jede Figur, die in einem Auftrag spricht oder auftritt', () => {
    const alle = [...GESCHICHTE, ...Array.from({ length: 12 }, (_, i) => ereignis(i, heldAmStart()))];
    for (const a of alle) a.stufen.forEach((s, stufeNr) => {
      if (s.art === 'reden') for (const z of [...s.zeilen, ...(s.wahl ?? []).map((w) => w.antwort)]) if (z.wer !== 'Flo' && z.wer !== 'Juno') expect(steckbrief(z.wer)?.rolle, `${a.id}: ${z.wer}`).toBeTruthy();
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
    const alles: Stand = { ...STAND_NEU, geschichte: GESCHICHTE.length, blaetter: BLAETTER.map((b) => b.id), seiten: SEITEN.map((b) => b.id), aussichten: AUSSICHTEN.map((b) => b.id), rennen: Object.fromEntries(RENNEN.map((r) => [r.id, 3])), spruenge: Object.fromEntries(SPRUENGE.map((r) => [r.id, 3])), kueren: Object.fromEntries(KUEREN.map((r) => [r.id, 3])) };
    for (const [id, g] of Object.entries(GEWINNE)) { expect(g.frei(STAND_NEU), id).toBe(false); expect(g.frei(alles), id).toBe(true); expect(KLEIDER.some((k) => k.fuer === id), id).toBe(true); }
    expect(neuGewonnen(STAND_NEU, alles).length).toBe(KLEIDER.filter((k) => k.fuer).length);
  });
});
