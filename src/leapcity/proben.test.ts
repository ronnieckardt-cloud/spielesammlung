import { describe, expect, it } from 'vitest';
import { GESCHICHTE, auftragTakt, laufAnfang, parcoursauftrag, probenauftrag, zurufauftrag, type Passiert } from './auftrag';
import { heldAmStart } from './bewegung';
import { VERSUCHE, parcoursLauf, sprungVersuch } from './bot';
import { DINGE, dingeNah } from './dinge';
import { DUELL_NEU, FRIST, WORT, ansage, duellTakt, schwere, type Duell, type DuellEreignis, type Rivale } from './duell';
import { EXTRAS } from './extras';
import { HEUTE_LEER, aufgabenFuer, heuteFuer, heuteTakt } from './heute';
import { BUDEN, KUEREN, RENNEN, SPRUENGE } from './orte';
import { PARCOURS, PARCOURSBAU, HALB, aufBahn, bahnOrt, torGenommen } from './parkour';
import { LAVA, PATZER_MAX, PROBEN, RADPROBEN, RIVALEN, ZURUFE, probeTakt, zuruf } from './proben';
import { LINIEN, RADRENNEN, RADSHOWS, SEKTIONEN } from './radorte';
import { RADGESCHICHTE } from './radgeschichte';
import { imWasser, nahe } from './stadt';
import { medaille } from './stand';
import { GROSSE, RADTRICKS, TRICKARTEN, TRICKS, type TrickArt } from './tricks';

describe('Parcours', () => {
  it('sind alle zu schaffen, und wer im Stil springt, ist schneller', () => {
    for (const p of PARCOURS) {
      const [stil, ohne] = [parcoursLauf(p, true), parcoursLauf(p, false)];
      expect(stil.tore, p.name).toBe(p.tore.length);
      expect(ohne.tore, p.name).toBe(p.tore.length);
      expect(medaille(p.gold, stil.zeit), `${p.name} ${stil.zeit.toFixed(1)}`).toBe(3);
      // Gold gibt es nur mit ÜBER; darüberklettern bringt trotzdem eine Medaille.
      expect(medaille(p.gold, ohne.zeit), `${p.name} ohne Stil ${ohne.zeit.toFixed(1)}`).toBe(2);
    }
  }, 120000);
  it('stehen frei: kein Haus, kein Baum, kein Wasser auf der Bahn', () => {
    for (const p of PARCOURSBAU) for (let u = -HALB - 1; u <= HALB + 1; u += 0.5) for (const v of [-1.5, 0, 1.5]) {
      const o = bahnOrt(p, u, v);
      expect(nahe(o.x, o.z, 0.5).length, `${p.name} ${u}`).toBe(0);
      expect(imWasser(o.x, o.z), p.name).toBe(false);
      expect(dingeNah(o.x, o.z, 0.3).filter((d) => d.art !== 'block' && d.art !== 'pfosten' && d.y0 < o.y + 3).map((d) => d.art), `${p.name} ${u}`).toEqual([]);
    }
    expect(DINGE.filter((d) => d.art === 'block').length).toBe(PARCOURSBAU.flatMap((p) => p.teile).filter((q) => q.art !== 'reck').length);
  });
  it('zählt ein Hindernis nur, wenn man wirklich hinüber ist', () => {
    const p = PARCOURS[0]!;
    const mauer = p.tore[1]!;
    const [u, v] = aufBahn(p.bau, mauer.x, mauer.z);
    const auf = (q: number, y: number) => torGenommen(p, mauer, { ...bahnOrt(p.bau, u, v + q), y, modus: 'ueber' });
    expect([auf(0, mauer.y), auf(0, mauer.y - 1), auf(0, mauer.y + 6), auf(4, mauer.y)]).toEqual([true, false, false, false]);
  });
  it('startet die Uhr erst an der Linie', () => {
    const p = PARCOURS[0]!;
    const l = laufAnfang(parcoursauftrag(p));
    const steht = heldAmStart({ ...p.start, modus: 'boden' });
    expect(auftragTakt(l, steht, {}, 3).l.uhr).toBe(0);
    expect(auftragTakt(l, { ...steht, x: steht.x + 2 }, {}, 0.1).l.aktiv).toBe(true);
  });
});

describe('Der Boden ist Lava', () => {
  it('lässt auf jeder Kette mehrere Absprünge von Dach zu Dach gelingen', () => {
    for (const q of LAVA) for (let i = 0; i + 1 < q.daecher.length; i++) {
      const n = VERSUCHE.filter((v) => sprungVersuch(q.daecher[i]!, q.daecher[i + 1]!, v) < 7).length;
      expect(n, `${q.name}, Sprung ${i + 1}`).toBeGreaterThanOrEqual(3);
    }
  }, 120000);
});

describe('Trickproben', () => {
  it('kennen nur, was Flo auch kann', () => {
    const KANN = new Set(['wandsprung', 'stange', 'seil', 'feder', 'kong', 'flanke', 'lazy', 'dash', 'huerde', 'armsprung', 'sauber', 'praezise', 'dach', 'hoch', 'adler', 'perfekt', 'wheelie', 'stoppie', 'pogo', 'punkt', 'superman']);
    for (const [liste, tricks] of [[PROBEN, TRICKS], [RADPROBEN, RADTRICKS]] as const) for (const p of liste) for (const s of p.folge) { expect(KANN.has(s.id) || s.id.replace(/^w-/, '') in tricks, `${p.name}: ${s.id}`).toBe(true); expect(s.name.length).toBeGreaterThan(2); }
  });
  it('zählen Schritt für Schritt und werten erst, wenn die Kür steht', () => {
    const p = PROBEN[0]!;
    const ids = p.folge.map((s) => s.id);
    let q = probeTakt(p, [], { folge: [ids[0]!], gezaehlt: false, sturz: false });
    expect([q.erledigt.length, q.was]).toEqual([1, 'fund']);
    q = probeTakt(p, q.erledigt, { folge: ids.slice(1), gezaehlt: false, sturz: false });
    expect(q.erledigt.length).toBe(ids.length);
    expect(probeTakt(p, q.erledigt, { gezaehlt: true, sturz: false }).was).toBe('geschafft');
    expect(probeTakt(p, [0], { gezaehlt: true, sturz: false }).was).toBe('daneben');
    expect(probeTakt(p, [0], { gezaehlt: false, sturz: true }).erledigt).toEqual([]);
    const l = laufAnfang(probenauftrag(p));
    expect(auftragTakt(l, heldAmStart(), { folge: ids }, 0.02).l.erledigt.length).toBe(ids.length);
  });
});

describe('F-L-O-H', () => {
  /** Ein Gegenspieler, der jeden Trick mit seiner eigenen Sicherheit schafft und etwas Passendes vormacht. */
  function duell(r: Rivale, kann: number, saat: number, mut: readonly TrickArt[]): { gewonnen: boolean; dauer: number } {
    let d: Duell = DUELL_NEU;
    let [t, wurf] = [0, saat];
    const zahl = () => { wurf = (wurf * 16807) % 2147483647; return wurf / 2147483647; };
    let [plan, seit]: [readonly TrickArt[] | null, number] = [null, 0];
    let nr = 0;
    for (; t < 900; t += 0.1) {
      let e: { boden: boolean; fertig: string[]; sturz: boolean } = { boden: true, fertig: [], sturz: false };
      if (d.phase === 'nach' || d.phase === 'vor') {
        seit += 0.1;
        if (!plan) { plan = d.phase === 'nach' ? d.folge : [mut[nr++ % mut.length]!, ...(nr > mut.length ? [mut[(nr * 2) % mut.length]!] : [])]; seit = 0; }
        else if (seit > 1 && seit < 1.9) e = { boden: false, fertig: [], sturz: false };
        else if (seit >= 1.9) { const gut = zahl() < kann ** schwere(plan); e = gut ? { boden: false, fertig: [...plan], sturz: false } : { boden: true, fertig: [], sturz: true }; }
        if (seit >= 1.95) plan = null;
      } else plan = null;
      const n: { d: Duell; ereignisse: DuellEreignis[] } = duellTakt(d, r, e, 0.1, 1);
      d = n.d;
      if (d.phase === 'ende') return { gewonnen: d.er >= WORT.length, dauer: t };
    }
    return { gewonnen: false, dauer: Infinity };
  }
  const quote = (r: Rivale, kann: number, mut: readonly TrickArt[]) => { let [n, max] = [0, 0]; for (let i = 1; i <= 60; i++) { const e = duell(r, kann, i * 7919, mut); n += Number(e.gewonnen); max = Math.max(max, e.dauer); } expect(max, r.wer).toBeLessThan(900); return n / 60; };
  it('endet immer, wird von Gegner zu Gegner schwerer und ist für Geübte zu gewinnen', () => {
    const geuebt = RIVALEN.map((r) => quote(r, 0.93, ['voll', 'strecke', 'doppel', 'cork']));
    const anfang = RIVALEN.map((r) => quote(r, 0.75, ['salto', 'rueck', 'schraube', 'cork']));
    expect(anfang[0]).toBeGreaterThan(0.3);
    expect(Math.min(...geuebt)).toBeGreaterThan(0.4);
    expect(anfang[3]!).toBeLessThan(anfang[0]!);
    expect(FRIST).toBeGreaterThan(10);
  }, 120000);
  it('sagt nur Tricks an, die in einen Sprung passen', () => {
    for (const r of RIVALEN) for (let i = 0; i < 30; i++) { const f = ansage(r, i); expect(f.length).toBeGreaterThan(0); expect(f.length).toBeLessThanOrEqual(r.mut); expect(f.reduce((s, a) => s + TRICKS[a].dauer, 0), `${r.wer} ${f.join('+')}`).toBeLessThan(2.4); }
  });
});

describe('Tilda ruft', () => {
  it('ruft nie zweimal dasselbe, lässt genug Zeit und zählt drei Patzer', () => {
    for (const z of ZURUFE) {
      for (let i = 0; i < 25; i++) { const q = zuruf(z, i); expect(q.zeit).toBeGreaterThan(RADTRICKS[q.art].dauer + 2.4); expect([...TRICKARTEN, ...GROSSE]).toContain(q.art); if (i) expect(q.art).not.toBe(zuruf(z, i - 1).art); }
      let l = laufAnfang(zurufauftrag(z));
      const [boden, luft] = [heldAmStart({ modus: 'boden' }), heldAmStart({ modus: 'luft', y: 2 })];
      const t = (h: typeof boden, p: Passiert, dt = 0.1) => { const e = auftragTakt(l, h, p, dt); l = e.l; return e.meldung; };
      t(luft, {});
      for (let i = 0; i < z.marken[0]; i++) expect(t(luft, { folge: [zuruf(z, i).art] })).toBe('ring');
      for (let i = 0; i < PATZER_MAX - 1; i++) expect(t(boden, { sturz: true })).toBe('daneben');
      expect(t(boden, { sturz: true })).toBe('geschafft');
      expect(l.zahl).toBe(z.marken[0]);
    }
  });
});

describe('Heute in Weimar', () => {
  it('würfelt je Tag drei Aufgaben, jede davon mit ihrem eigenen Zähler', () => {
    const alle = new Set<string>();
    for (let i = 1; i <= 60; i++) { const a = aufgabenFuer(`2026-01-${i}`); expect(a.length).toBe(3); a.forEach((q) => { alle.add(q.was); expect(q.anzahl).toBeGreaterThan(0); }); expect(aufgabenFuer(`2026-01-${i}`)).toEqual(a); }
    expect(alle.size).toBeGreaterThan(16);
  });
  it('zählt mit, meldet einmal und beginnt am nächsten Tag von vorn', () => {
    const tag = Array.from({ length: 90 }, (_, i) => `t${i}`).find((t) => aufgabenFuer(t)[0]!.was === 'ueber')!;
    let h = heuteFuer(HEUTE_LEER, tag);
    let fertig = 0;
    for (let i = 0; i < 30; i++) { const q = heuteTakt(h, { ueber: 1 }, false, 0, false); h = q.h; fertig += q.fertig.length; }
    expect([h.zahlen[0], fertig]).toEqual([aufgabenFuer(tag)[0]!.anzahl, 1]);
    expect(heuteTakt(h, {}, false, 0, false).h).toBe(h);
    expect(heuteFuer(h, 'morgen').zahlen).toEqual([0, 0, 0]);
  });
});

describe('Alle Plätze', () => {
  it('liegen frei und nehmen sich kein Angebot weg', () => {
    const w = (a: { x: number; y?: number; z: number }, b: { x: number; y?: number; z: number }) => Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z);
    for (const e of EXTRAS) {
      // Drinnen zählt nur, was auf Körperhöhe steht: Boden und Decke sind dort auch „Häuser“.
      const y = e.ort.y ?? 0; const imWeg = (u: number, o: number) => u < y + 1.9 && o > y + 0.3;
      if (e.art !== 'lava') expect(nahe(e.ort.x, e.ort.z, 1).filter((k) => imWeg(k.y0, k.hoch)).length + dingeNah(e.ort.x, e.ort.z, 0.8).filter((d) => imWeg(d.y0, d.y1)).length, e.titel).toBe(0);
      const andere = [...BUDEN, ...(e.rad ? [...RADGESCHICHTE.map((q) => q.start), ...SEKTIONEN.map((q) => q.start), ...LINIEN.map((q) => q.start), ...RADRENNEN.map((q) => q.start), ...RADSHOWS.map((q) => q.ort)] : [...GESCHICHTE.map((q) => q.start), ...RENNEN.map((q) => q.start), ...SPRUENGE.map((q) => q.von), ...KUEREN.map((q) => q.ort)]), ...EXTRAS.filter((q) => q !== e && q.rad === e.rad).map((q) => q.ort)];
      expect(Math.min(...andere.map((q) => w(q, e.ort))), e.titel).toBeGreaterThan(8);
    }
  });
});
