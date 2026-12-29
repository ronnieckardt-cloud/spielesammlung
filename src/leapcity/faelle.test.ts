import { describe, expect, it } from 'vitest';
import { MERKMALE, SCHEIN, getroffen, scharfeAugen } from './schein';
import { GESCHICHTE, LAUSCHT, auftritteVon, verdachtOrt, ausDerBande, auftragTakt, laufAnfang, type Lauf } from './auftrag';
import { standHoehe } from './bewegung';
import { EINSAETZE, einsatzauftrag } from './einsaetze';
import { SATZ, fluchtort, fluchtweg } from './flucht';
import { heldAmStart } from './bewegung';
import { BOLZPLATZ, DINGE, baeumeNah, dingeNah } from './dinge';
import { EXTRAS } from './extras';
import { FAELLE, LAUSCHER, REVIERE } from './faelle';
import { WERTE, kampfTakt, offen } from './gauner';
import { steckbrief } from './personen';
import { bodenHoehe, nahe } from './stadt';
import { STAND_NEU, standBereinigen } from './stand';
import { verschmelzen } from './sicherung';

const platz = (o: { x: number; y: number; z: number }) => heldAmStart({ x: o.x, y: o.y, z: o.z, modus: 'boden' });
describe('Fälle der Kommissare', () => {
  it('stehen ringsum frei: Wo gerauft wird, ist Platz', () => {
    for (const [name, o] of Object.entries(REVIERE)) for (let a = 0; a < 16; a++) for (const r of [3.2, 6, 9]) {
      const [x, z] = [o.x + Math.cos((a / 16) * Math.PI * 2) * r, o.z + Math.sin((a / 16) * Math.PI * 2) * r];
      expect(nahe(x, z, 0.4).length, `${name} ${a} ${r}`).toBe(0); expect(Math.abs(bodenHoehe(x, z, o.y + 3) - o.y), name).toBeLessThan(1.6);
      if (r < 4) expect(dingeNah(x, z, 0.3).filter((d) => d.y0 < o.y + 1).length, name).toBe(0);
    }
  });
  it('beginnen an einem eigenen Platz, den kein anderes Angebot verdeckt', () => { for (const q of FAELLE) { for (const g of GESCHICHTE) expect(Math.hypot(g.start.x - q.auftrag.start.x, g.start.z - q.auftrag.start.z), g.id).toBeGreaterThan(8); for (const e of EXTRAS) if (e.id !== q.id) expect(Math.hypot(e.ort.x - q.auftrag.start.x, e.ort.z - q.auftrag.start.z), e.id).toBeGreaterThan(8); } });
  it('kennen jeden, der spricht', () => { for (const q of FAELLE) for (const s of q.auftrag.stufen) if (s.art === 'reden') for (const z of s.zeilen) if (!['Flo', 'Juno'].includes(z.wer) && !ausDerBande(z.wer)) expect(steckbrief(z.wer as 'Brandt')?.rolle, z.wer).toBeTruthy(); });
  it('lassen sich von vorn bis hinten durchspielen', () => {
    for (const q of FAELLE) {
      let l: Lauf = laufAnfang(q.auftrag);
      let h = platz(q.auftrag.start);
      let [n, fertig] = [0, false];
      for (; n < 60000 && !fertig; n++) {
        const s = l.a.stufen[l.stufe]!;
        if (s.art === 'hin' || s.art === 'rauferei' || s.art === 'schleichen') { if (!l.aktiv) h = platz(s.ort); }
        else if (s.art === 'suchen') h = platz(s.orte.find((_, i) => !l.erledigt.includes(i))!);
        else if (s.art === 'ringe') { const q = s.ringe[l.zahl]!; h = platz({ ...q, y: q.y - 1 }); }
        else if (s.art === 'jagd') { const d = l.drohne ?? s.weg[0]!; h = platz({ x: d.x, y: d.y, z: d.z }); }
        if (s.art === 'reden' || s.art === 'verdacht' || s.art === 'vergleich') { l = { ...laufAnfang(l.a), stufe: l.stufe + 1 }; fertig = l.stufe >= l.a.stufen.length; continue; }
        if (l.kampf && offen(l.kampf)) { const g = l.kampf.leute.find((w) => w.zustand !== 'sitzt')!; h = { ...h, x: h.x + Math.max(-0.1, Math.min(0.1, g.x - h.x)), z: h.z + Math.max(-0.1, Math.min(0.1, g.z - h.z)) }; const k = kampfTakt({ ...l.kampf, schutz: 1 }, h, { schlag: n % 20 === 0, sprung: false, waffe: 'stab', schwer: 1 }, 1 / 60); l = { ...l, kampf: k.k }; h = k.h; }
        const a = auftragTakt(l, h, {}, 1 / 60);
        l = a.l; if (a.meldung === 'geschafft') fertig = true;
      }
      expect(fertig, `${q.id} bleibt in Stufe ${l.stufe} stehen`).toBe(true);
    }
  });
  it('bricht eine Rauferei ab, wenn Flo wegläuft, und lässt nach einer Niederlage kurz Ruhe', () => {
    const a = FAELLE[0]!.auftrag; const nr = a.stufen.findIndex((s) => s.art === 'rauferei');
    let l = auftragTakt({ ...laufAnfang(a), stufe: nr }, platz(REVIERE.herder), {}, 0.016).l;
    expect(l.aktiv).toBe(true);
    expect(auftragTakt(l, platz({ x: REVIERE.herder.x + 80, y: 0, z: REVIERE.herder.z }), {}, 0.016).meldung).toBe('weg');
    l = { ...l, kampf: { ...l.kampf!, herzen: 0 } };
    const q = auftragTakt(l, platz(REVIERE.herder), {}, 0.016);
    expect(q.meldung).toBe('gescheitert'); expect(q.l.stufe).toBe(nr);
    expect(auftragTakt({ ...q.l, d: 2 }, platz(REVIERE.herder), {}, 0.016).l.aktiv).toBe(false);
  });
  it('lässt Flüchtende auf den Dächern rennen, nur kurz über Gassen springen und immer einzuholen sein', () => {
    const jagden = [...FAELLE.map((q) => q.auftrag), ...EINSAETZE.map((q) => einsatzauftrag(q, null))].flatMap((a) => a.stufen.map((s, nr) => ({ a, s, nr }))).filter((q) => q.s.art === 'jagd' && q.s.wer);
    expect(jagden.length).toBeGreaterThan(5);
    for (const { a, s, nr } of jagden) {
      if (s.art !== 'jagd') continue;
      const f = fluchtweg(s.weg); const laeuft = f.teile.filter((q) => q.art === 'lauf').reduce((n, q) => n + q.lang, 0);
      expect(laeuft / f.lang, a.id).toBeGreaterThan(0.6); for (const q of f.teile) if (q.art === 'satz') expect(q.lang, a.id).toBeLessThan(SATZ + 3);
      let alt = fluchtort(f, 0); for (let d = 0; d < f.lang; d += 0.5) { const o = fluchtort(f, d); if (o.art === 'lauf') expect(Math.abs(o.y - standHoehe(o.x, o.z, o.y + 0.3)), a.id).toBeLessThan(1.1); expect(Math.hypot(o.x - alt.x, o.z - alt.z)).toBeLessThan(1.6); alt = o; }
      // Einer, der ihm mit gewöhnlichem Tempo hinterherläuft und an jeder Wand kurz braucht.
      let l: Lauf = { ...laufAnfang(a), stufe: nr }; let [weg, zeit, da] = [0, 0, false];
      for (; zeit < 120 && !da; zeit += 0.1) { const o = fluchtort(f, Math.min(weg, (l.drohne?.s ?? 0))); if (zeit > 2) weg += 8.2 * (o.art === 'lauf' ? 1 : 0.6) * 0.1; const q = auftragTakt(l, platz(o), {}, 0.1); if (zeit > 2) { da = q.meldung !== null; } else if (q.meldung) { l = { ...l, drohne: { s: 22, ...fluchtort(f, 22) }, aktiv: true }; continue; } l = q.l; }
      expect(da, `${a.id} nach ${zeit}`).toBe(true); expect(zeit, a.id).toBeLessThan(75); expect(WERTE[s.wer as 'gangster'] ?? s.wer).toBeTruthy();
    }
  });
  it('merkt sich gelöste Fälle und Gekauftes auch über zwei Geräte', () => {
    const a = standBereinigen({ ...STAND_NEU, begonnen: true, faelle: ['f-kunstraub', 'quatsch'], waffen: ['pfanne', 'kanone'], waffe: 'pfanne' });
    expect(a.faelle).toEqual(['f-kunstraub']); expect(a.waffen).toEqual(['pfanne']); expect(a.waffe).toBe('pfanne');
    expect(standBereinigen({ ...STAND_NEU, waffe: 'degen' }).waffe).toBe('faust');
    const v = verschmelzen({ ...a, stempel: 2 }, { ...STAND_NEU, begonnen: true, waffen: ['stab'], stempel: 1 });
    expect(v.faelle).toEqual(['f-kunstraub']); expect([...v.waffen].sort()).toEqual(['pfanne', 'stab']);
  });
});
describe('Befragen', () => {
  const alle = FAELLE.flatMap((q) => q.auftrag.stufen).filter((s) => s.art === 'verdacht');
  it('hat immer genau einen Täter, und zu jedem gibt es eine Erklärung', () => {
    expect(alle).toHaveLength(2);
    for (const s of alle) { expect(s.leute).toHaveLength(3); expect(s.leute.filter((q) => q.tat)).toHaveLength(1); expect(new Set(s.leute.map((q) => q.name)).size).toBe(3); for (const q of s.leute) { expect(q.antwort.length).toBeGreaterThan(20); expect(q.sagt.length).toBeLessThan(110); } for (let i = 0; i < 3; i++) { const o = verdachtOrt(s.ort, i); expect(nahe(o.x, o.z, 0.4)).toHaveLength(0); expect(dingeNah(o.x, o.z, 0.3)).toHaveLength(0); } }
  });
  it('der Zettel hat genau eine Lösung: Nur einer sagt die Wahrheit', () => {
    // 0 Glatze: „Der Punk hat ihn“, 1 Punk: „Ich nicht“, 2 Gangster: „Ich auch nicht“
    const wahr = (d: number) => [d === 1, d !== 1, d !== 2].filter(Boolean).length;
    expect([0, 1, 2].filter((d) => wahr(d) === 1)).toEqual([alle[1]!.leute.findIndex((q) => q.tat)]);
  });
  it('zeigt die drei schon, während Flo noch hinläuft', () => {
    const a = FAELLE.find((q) => q.id === 'f-niemand')!.auftrag; const nr = a.stufen.findIndex((s) => s.art === 'verdacht');
    for (const stufe of [nr - 1, nr]) expect(auftritteVon({ ...laufAnfang(a), stufe }, null, 0).filter((q) => q.id === 'Goethe').map((q) => q.nr)).toEqual([0, 1, 2]);
  });
});
describe('Scheine vergleichen', () => {
  const alle = FAELLE.flatMap((q) => q.auftrag.stufen).filter((s) => s.art === 'vergleich');
  it('hat je fünf Fehler, jeder einzeln mit dem Daumen zu treffen, und keiner kommt zweimal vor', () => {
    expect(alle).toHaveLength(2); expect(new Set(alle.flatMap((s) => s.fehler)).size).toBe(10);
    for (const s of alle) { expect(s.fehler).toHaveLength(5); for (const a of s.fehler) { const p = MERKMALE[a]; expect(p.x).toBeGreaterThan(24); expect(p.x).toBeLessThan(SCHEIN.b - 24); expect(p.y).toBeGreaterThan(14); expect(p.y).toBeLessThan(SCHEIN.h - 14); expect(p.klar.length).toBeLessThan(100); for (const b of s.fehler) if (a !== b) expect(Math.hypot(p.x - MERKMALE[b].x, p.y - MERKMALE[b].y), `${a} ${b}`).toBeGreaterThan(56); } }
  });
  it('findet, was unter dem Daumen liegt, auch auf einem kleinen Handy, und sonst nichts', () => {
    const f = alle[0]!.fehler; for (const id of f) for (const mass of [0.75, 1, 2]) expect(getroffen(f, MERKMALE[id].x + 14, MERKMALE[id].y - 12, mass)).toBe(id);
    expect(getroffen(f, 180, 100, 1)).toBeNull(); expect(getroffen(f.filter((q) => q !== 'hut'), MERKMALE.hut.x, MERKMALE.hut.y, 1)).toBeNull();
    expect(scharfeAugen(2, 0)).toBe(true); expect(scharfeAugen(3, 0)).toBe(false); expect(scharfeAugen(0, 1)).toBe(false);
  });
});
describe('Schleichen', () => {
  const s = FAELLE.find((q) => q.id === 'f-psst')!.auftrag.stufen.find((q) => q.art === 'schleichen')!;
  if (s.art !== 'schleichen') throw new Error('fehlt');
  const a = { ...FAELLE[0]!.auftrag, stufen: [s, s] };
  /** Geht mit festem Tempo über die Wegpunkte bis zur Kiste. */
  const gang = (tempo: number, punkte: readonly (readonly [number, number])[], dt = 1 / 60) => {
    let l = laufAnfang(a); let h = platz(s.von); let laut = 0;
    for (const [x, z] of [...punkte, [s.ort.x, s.ort.z] as const]) for (let i = 0; i < 9000; i++) {
      const d = Math.hypot(x - h.x, z - h.z); if (d < 0.3) break;
      const [vx, vz] = [((x - h.x) / d) * tempo, ((z - h.z) / d) * tempo];
      h = { ...h, vx, vz, x: h.x + vx * dt, z: h.z + vz * dt }; h.y = bodenHoehe(h.x, h.z, h.y + 0.6);
      expect(nahe(h.x, h.z, 0.3), `Haus im Weg bei ${h.x.toFixed(0)}, ${h.z.toFixed(0)}`).toHaveLength(0);
      const q = auftragTakt(l, h, {}, dt); l = q.l; laut = Math.max(laut, l.d ?? 0);
      if (q.meldung) return { m: q.meldung, laut };
    }
    return { m: null, laut };
  };
  it('gelingt, wer langsam geht, und nicht dem, der rennt', () => {
    expect(gang(3.8, [])).toEqual({ m: 'weiter', laut: 0 });
    for (const dt of [1 / 30, 1 / 60, 1 / 120]) expect(gang(10, [], dt).m).toBe('gescheitert');
    expect(gang(6, []).m).toBe('gescheitert');
  });
  it('fängt außer Hörweite an, und keiner steht im Weg oder in einer Wand', () => {
    for (const o of LAUSCHER) { expect(Math.hypot(o.x - s.von.x, o.z - s.von.z)).toBeGreaterThan(LAUSCHT + 3); expect(Math.hypot(o.x - s.ort.x, o.z - s.ort.z)).toBeGreaterThan(8); expect(nahe(o.x, o.z, 0.5)).toHaveLength(0); expect(dingeNah(o.x, o.z, 0.5)).toHaveLength(0); expect(baeumeNah(o.x, o.z, 1)).toHaveLength(0); }
    expect(nahe(s.ort.x, s.ort.z, 0.6)).toHaveLength(0); expect(dingeNah(s.ort.x, s.ort.z, 0.6)).toHaveLength(0);
  });
  it('vergisst Lärm, wenn man stehen bleibt, und hört eine harte Landung', () => {
    const da = platz({ x: LAUSCHER[0]!.x + 4, y: LAUSCHER[0]!.y, z: LAUSCHER[0]!.z });
    let l = auftragTakt({ ...laufAnfang(a), d: 0.8 }, da, {}, 0.5).l; expect(l.d!).toBeLessThan(0.8);
    l = auftragTakt(laufAnfang(a), { ...da, modus: 'luft' }, {}, 0.016).l; expect(l.d).toBe(0);
    expect(auftragTakt(l, da, {}, 0.016).l.d!).toBeGreaterThan(0.2);
  });
});
describe('Bolzplatz und Bühne', () => {
  it('stehen wirklich da: zwei Tore, eine Bühne, und davor ist Platz', () => {
    expect(DINGE.filter((d) => d.art === 'tor' && Math.hypot(d.x - BOLZPLATZ.x, d.z - BOLZPLATZ.z) < 14)).toHaveLength(2);
    expect(DINGE.filter((d) => d.art === 'buehne')).toHaveLength(1);
    // Das Spielfeld selbst ist leer.
    for (let x = -BOLZPLATZ.b / 2 + 0.5; x < BOLZPLATZ.b / 2; x += 1.5) for (let z = -BOLZPLATZ.t / 2 + 0.5; z < BOLZPLATZ.t / 2; z += 1.5) expect(nahe(BOLZPLATZ.x + x, BOLZPLATZ.z + z, 0.3).length + dingeNah(BOLZPLATZ.x + x, BOLZPLATZ.z + z, 0.2).length + baeumeNah(BOLZPLATZ.x + x, BOLZPLATZ.z + z, 0.5).length, `${x},${z}`).toBe(0);
  });
  it('verlangen nichts, was die Uhr nicht hergibt', () => { for (const q of FAELLE) q.auftrag.stufen.forEach((s, i) => { if (s.art === 'hin' && s.frist) { const v = q.auftrag.stufen.slice(0, i).reverse().find((k) => 'ort' in k && k.ort) as { ort: { x: number; z: number } }; expect(Math.hypot(v.ort.x - s.ort.x, v.ort.z - s.ort.z) / s.frist, `${q.id} ${s.ziel}`).toBeLessThan(5.6); } }); });
});
