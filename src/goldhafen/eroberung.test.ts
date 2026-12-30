import { describe, expect, it } from 'vitest';
import { botSpielt } from './bot';
import { REIHE, begehbar, beuteVon, erobert, festung, gefechtBauen, gefechtTakt, inselHindernis, kontorPlatz, mannschaftMax, naechsteInsel, vorschlag, werfen, zugBeginnen, zugGewonnen, zugHindernis, zugKosten, zugVerloren, schicken, FAHRZEIT, type Gefecht, type Trupp } from './eroberung';
import { ausfechten } from './feldherr';
import { schwereSetzen } from './gefahr';
import { INSELN, KARTE, N, inselAn, nr } from './karte';
import { ableiten, darfBauen, fleiss, hafenSuchen, hatInsel, leeresAbgeleitet, neueWelt, platzGeht, seeweg, type Welt } from './logik';
import { auspacken, einpacken } from './stand';

const xy = (i: number) => [i % N, Math.floor(i / N)] as const;
const flut = (g: Gefecht, von: number, zu: ReadonlySet<number> = new Set()) => { const da = new Set([von]); for (const i of da) { const [x, y] = xy(i); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = nr(x + a, y + b); if (g.frei[j] && !zu.has(j)) da.add(j); } } return da; };
const vorlage = botSpielt(26, undefined, undefined, 0).w;
const stadt = () => { const w = structuredClone(vorlage); schwereSetzen(w, 1); w.moral = 50; w.gold = 5000; for (const k of ['fisch', 'holz', 'werkzeug', 'stein'] as const) w.lager[0]![k] = 40; return { w, a: ableiten(w, leeresAbgeleitet()) }; };

describe('Karte', () => {
  it('hat an den drei alten Inseln kein einziges Feld verändert', () => {
    // Prüfsummen von vor den neuen Inseln. Ändert sich eine, stehen in alten Städten Häuser im Wasser.
    const h = (l: string[]) => { let q = 7; for (const s of l) for (const c of s) q = (Math.imul(q, 31) + c.charCodeAt(0)) >>> 0; return q; };
    const soll = [[1999, 712652384], [557, 866551858], [592, 3201246034]];
    soll.forEach(([n, q], k) => { const f: string[] = []; for (let i = 0; i < N * N; i++) if (KARTE.insel[i] === k) f.push(`${i}${KARTE.feld[i]}`); expect([f.length, h(f)]).toEqual([n, q]); });
  });
  it('hat überall Kontorplätze mit Hafen, und jeder Hafen ist von daheim aus zu erreichen', () => {
    const heim = ableiten(neueWelt(1), leeresAbgeleitet()).hafen[0]!;
    for (let k = 0; k < INSELN.length; k++) {
      let n = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (inselAn(x + 1, y + 1) !== k || !platzGeht('kontor', x, y)) continue; const h = hafenSuchen(x, y); if (h === null) continue; n++; if (n % 9 === 1 && h !== heim) expect(seeweg(heim, h).length, `${INSELN[k]!.name} ${x},${y}`).toBeGreaterThan(1); }
      expect(n, INSELN[k]!.name).toBeGreaterThan(20);
    }
  });
});

describe('Krähes Lager', () => {
  it('sind dicht, haben ein Tor und eine Lücke, und beide Strände führen zum Mast', () => {
    for (const insel of REIHE) for (const strand of [0, 1]) {
      const g = gefechtBauen({ insel, strand, trupp: vorschlag(8) });
      const { f } = g;
      const mast = nr(Math.floor(f.mast.x), Math.floor(f.mast.y));
      expect(flut(g, f.straende[strand]!.land).has(mast)).toBe(true);
      expect(flut(g, mast, new Set([f.tor, f.luecke])).size, 'undicht').toBeLessThan(26);
      for (const p of f.posten) expect(g.frei[p]).toBe(1);
      for (const t of f.tuerme) { const [x, y] = xy(t); expect(begehbar(g, x + 0.5, y + 0.5)).not.toBeNull(); expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => flut(g, mast).has(nr(x + a!, y + b!))), 'Turm unerreichbar').toBe(true); }
      const b = f.straende[strand]!.boot;
      expect(KARTE.tiefe[nr(Math.floor(b.x), Math.floor(b.y))]!).toBeLessThan(-1.2);
      expect(Math.hypot(b.x - (f.straende[strand]!.land % N), b.y - Math.floor(f.straende[strand]!.land / N))).toBeLessThan(5.5);
    }
    expect(festung(REIHE[0]!)).toBe(festung(REIHE[0]!));
  });
  it('lassen nach dem Sieg Platz für ein Kontor', () => { for (const i of REIHE) expect(kontorPlatz(i), INSELN[i]!.name).not.toBeNull(); });
});

describe('Gefecht', () => {
  const nur = (s: keyof Trupp, n: number): Trupp => ({ spritzer: 0, schild: 0, laeufer: 0, [s]: n });
  it('ist auf jeder Insel und an jedem Strand mit einer guten Mischung zu gewinnen, auch wenn man langsam überlegt', () => {
    for (const [stark, n] of [[1, 6], [2, 11], [3, 15]] as const) for (const strand of [0, 1]) for (const bedenkt of [0.8, 2]) expect(ausfechten({ insel: REIHE[stark - 1]!, strand, trupp: vorschlag(n) }, 'klug', bedenkt).g.phase, `${stark} ${strand} ${bedenkt}`).toBe('gewonnen');
    // Krähe selbst ist zäh: Da hilft gute Laune oder ein Verbündeter.
    for (const strand of [0, 1]) expect(ausfechten({ insel: REIHE[3]!, strand, trupp: vorschlag(20), mut: 1, helfer: 1 }).g.phase, `4 ${strand}`).toBe('gewonnen');
  });
  it('gewinnt niemand durch bloßes Stürmen, nur mit Schilden oder nur mit Läufern', () => {
    for (const strand of [0, 1]) {
      expect(ausfechten({ insel: REIHE[3]!, strand, trupp: vorschlag(20) }, 'stur').g.phase).toBe('verloren');
      for (const stark of [2, 3, 4]) for (const s of ['schild', 'laeufer'] as const) expect(ausfechten({ insel: REIHE[stark - 1]!, strand, trupp: nur(s, 12) }, 'stur').g.phase, `${stark} ${s}`).toBe('verloren');
      expect(ausfechten({ insel: REIHE[0]!, strand, trupp: vorschlag(6) }, 'wartet').g.phase).toBe('verloren');
    }
  });
  it('ist auf Gemütlich leichter und auf Stürmisch schwerer', () => {
    const wachen = ([0, 1, 2] as const).map((schwere) => gefechtBauen({ insel: REIHE[3]!, strand: 0, trupp: vorschlag(8), schwere }).wachen.length);
    expect(wachen[0]).toBeLessThan(wachen[1]!); expect(wachen[1]).toBeLessThan(wachen[2]!);
  });
  it('lässt niemanden durch Wände laufen und rechnet jedes Mal gleich', () => {
    const lauf = () => {
      const g = gefechtBauen({ insel: REIHE[2]!, strand: 0, trupp: vorschlag(14) });
      const spur: number[] = [];
      for (let i = 0; i < 20 * 60 && (g.phase === 'fahrt' || g.phase === 'kampf'); i++) {
        gefechtTakt(g, 0.05);
        if (i % 30 === 0) schicken(g, (['alle', 'spritzer', 'schild', 'laeufer'] as const)[(i / 30) % 4]!, g.f.mast.x + ((i * 7) % 13) - 6, g.f.mast.y + ((i * 5) % 11) - 5);
        if (i === 300) werfen(g, g.f.mast.x, g.f.mast.y);
        for (const p of [...g.leute, ...g.wachen]) expect(g.frei[nr(Math.floor(p.x), Math.floor(p.y))], `${p.x},${p.y}`).toBe(1);
        spur.push(g.leute.reduce((s, p) => s + p.x * 3 + p.y, 0));
      }
      return spur;
    };
    expect(lauf()).toEqual(lauf());
  });
  it('gibt die Fahne erst her, wenn keine trockene Wache mehr daneben steht', () => {
    const g = gefechtBauen({ insel: REIHE[0]!, strand: 0, trupp: nur('laeufer', 6) });
    for (let i = 0; i <= FAHRZEIT * 20; i++) gefechtTakt(g, 0.05);
    for (const p of g.leute) { p.x = g.f.mast.x; p.y = g.f.mast.y; p.mut = 99; }
    for (const q of g.wachen) { q.x = g.f.mast.x + 1; q.y = g.f.mast.y; q.heim = { x: q.x, y: q.y }; }
    for (let i = 0; i < 100; i++) gefechtTakt(g, 0.05);
    expect(g.fahne.unten).toBe(0);
    for (const q of g.wachen) q.raus = true;
    for (const q of g.wachen) q.trocknet = 99;
    for (let i = 0; i < 100 && g.fahne.amMast; i++) gefechtTakt(g, 0.05);
    expect(g.fahne.bei).not.toBeNull();
  });
});

describe('Aus der Stadt', () => {
  it('geht es der Reihe nach, kostet Proviant und bringt eine Insel samt Kontor', () => {
    const { w, a } = stadt();
    const erste = naechsteInsel(w)!;
    expect(erste).toBe(REIHE[0]);
    expect(inselHindernis(w, REIHE[1]!)?.grund).toContain('Zuerst');
    const p = kontorPlatz(erste)!;
    expect(darfBauen(w, a, 'kontor', p.x, p.y)?.grund).toContain('Krähe');
    const t = vorschlag(mannschaftMax(w));
    const vorher = { gold: w.gold, fisch: w.lager[0]!.fisch };
    const g = zugBeginnen(w, a, erste, 0, t);
    if ('grund' in g) throw new Error(g.grund);
    expect(w.gold).toBe(vorher.gold - zugKosten(w, t).gold); expect(w.lager[0]!.fisch).toBeLessThan(vorher.fisch);
    expect(g.route.length).toBeGreaterThan(1);
    const fang = fleiss(w, w.bauten.find((b) => b.art === 'fischer')!);
    const b = zugGewonnen(w, a, g);
    expect(erobert(w, erste)).toBe(true); expect(hatInsel(w, 1)).toBe(true); expect(b.gold).toBeGreaterThan(0);
    expect(w.bauten.some((q) => q.art === 'kontor' && q.insel === erste)).toBe(true); expect(a.hafen[erste]).not.toBeNull();
    expect(fleiss(w, w.bauten.find((q) => q.art === 'fischer')!)).toBeGreaterThan(fang * 1.2);
    expect(naechsteInsel(w)).toBe(REIHE[1]);
    // Und nach dem Laden gehört sie immer noch euch.
    const w2 = auspacken(JSON.parse(JSON.stringify(einpacken(w, 1))))!;
    expect(erobert(w2, erste)).toBe(true); expect(erobert(w2, REIHE[1]!)).toBe(false);
  });
  it('gibt alles zurück, wenn das Spiel mitten in der Eroberung zugeht', () => {
    const { w, a } = stadt();
    const vorher = { gold: w.gold, holz: w.lager[0]!.holz, fisch: w.lager[0]!.fisch };
    const g = zugBeginnen(w, a, REIHE[0]!, 1, vorschlag(8));
    expect('grund' in g).toBe(false);
    const w2 = auspacken(JSON.parse(JSON.stringify(einpacken(w, 1))))!;
    expect(w2.gold).toBeCloseTo(vorher.gold, 3); expect(w2.lager[0]!.holz).toBeCloseTo(vorher.holz, 3); expect(w2.lager[0]!.fisch).toBeCloseTo(vorher.fisch, 3); expect(w2.unterwegs).toBeNull();
    zugVerloren(w, g as Gefecht);
    expect(w.unterwegs).toBeNull(); expect(erobert(w, REIHE[0]!)).toBe(false);
  });
  it('kostet in der Steinzeit kein Geld und bringt Bernstein', () => {
    const w: Welt = neueWelt(1, [], -2);
    expect(zugKosten(w, vorschlag(6)).gold).toBe(0);
    expect(beuteVon(w, REIHE[0]!)).toMatchObject({ gold: 0 }); expect(beuteVon(w, REIHE[0]!).waren.bernstein).toBeGreaterThan(5);
    expect(zugHindernis(w, REIHE[0]!, vorschlag(6))).not.toBeNull();
  });
});
