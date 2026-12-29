import { describe, expect, it } from 'vitest';
import { abkuerzung, davor, nebenan } from './abkuerzung';
import { auftragTakt, GESCHICHTE, laufAnfang } from './auftrag';
import { heldAmStart } from './bewegung';
import { dingeNah } from './dinge';
import { EXTRAS } from './extras';
import { FAELLE } from './faelle';
import { KRAEFTE, offen, type KraftId } from './gauner';
import { AUSBAU_NEU, BLASTER, type Ausruestung, type BlasterId } from './blaster';
import { ENDLOS_TRUPPEN, KAEMPFE, kampfauftrag, kampfSterne, kampfStart, naechsterKampf, type KampfArt } from './kampfmodus';
import { bodenHoehe, nahe } from './stadt';
import { raufbot, type BotRest } from './raufbot';
import { STAND_NEU, standBereinigen } from './stand';
import { verschmelzen } from './sicherung';

const spiele = (q: KampfArt, ...rest: BotRest) => raufbot(kampfauftrag(q), kampfStart(q), ...rest);

describe('Kampfmodus', () => {
  it('stellt Flo frei vor die Bande, und der Kampf beginnt sofort', () => {
    for (const q of KAEMPFE) {
      const o = kampfStart(q);
      expect(nahe(o.x, o.z, 0.6), q.id).toHaveLength(0); expect(dingeNah(o.x, o.z, 0.6), q.id).toHaveLength(0);
      const a = auftragTakt(laufAnfang(kampfauftrag(q)), heldAmStart({ ...o, modus: 'boden' }), {}, 1 / 60);
      expect(a.meldung, q.id).toBe('welle'); expect(offen(a.l.kampf!)).toBe(q.truppen[0]!.length);
    }
  });
  it('schafft ein aufmerksamer Spieler jeden Kampf, und keiner dauert länger als drei Minuten', () => {
    for (const q of KAEMPFE) if (!q.endlos) { const r = spiele(q, 0.3); expect(r.m, `${q.id}: ${r.herzen} Herzen nach ${r.t.toFixed(0)} s`).toBe('geschafft'); expect(r.t, q.id).toBeLessThan(180); }
  });
  it('hört bei „Immer weiter“ irgendwann auf, und wer ausweicht, kommt weiter', () => {
    const q = KAEMPFE.find((w) => w.endlos)!;
    const [klug, stur] = [spiele(q, 0.3, true, 1500), spiele(q, 0.3, false, 1500)];
    expect(stur.m).toBe('gescheitert'); expect(klug.truppen).toBeGreaterThan(stur.truppen); expect(klug.truppen).toBeGreaterThan(4);
  });
  it('macht jede Kraft nützlich, aber keine ersetzt das Ausweichen', () => {
    const q = KAEMPFE.find((w) => w.endlos)!;
    const weit = (kraft: KraftId | null, weicht: boolean) => [0.25, 0.35, 0.45].reduce((n, re) => n + spiele(q, re, weicht, 1500, kraft).truppen, 0) / 3;
    const [ohne, stur] = [weit(null, true), weit(null, false)];
    const z: string[] = [`ohne ${ohne.toFixed(1)} / ${stur.toFixed(1)}`];
    for (const id of Object.keys(KRAEFTE) as KraftId[]) {
      const [mit, stumpf] = [weit(id, true), weit(id, false)];
      z.push(`${id} ${mit.toFixed(1)} / ${stumpf.toFixed(1)}`);
      // Die geschenkte darf schwächer sein, jede gekaufte bringt spürbar weiter.
      expect(mit, z.join(', ')).toBeGreaterThan(ohne * (KRAEFTE[id].preis ? 1.08 : 0.9)); expect(stumpf, z.join(', ')).toBeLessThan(ohne * 0.75);
    }
  }, 180000);
  it('mischt die Truppen so, wie das Bild sie zeigen kann', () => {
    for (const q of KAEMPFE) for (const w of q.truppen) { const n = (a: string) => w.filter((k) => k === a).length; expect(n('hund')).toBeLessThanOrEqual(2); expect(n('punk')).toBeLessThanOrEqual(3); expect(n('chef') + n('zoff') + n('psst') + n('bluete')).toBeLessThanOrEqual(1); expect(w.length).toBeGreaterThan(0); expect(w.length).toBeLessThanOrEqual(5); }
  });
  it('zählt Sterne, schlägt den nächsten offenen Kampf vor und verliert nichts beim Zusammenführen', () => {
    expect([8, 6, 5, 3, 2, 1].map(kampfSterne)).toEqual([3, 3, 2, 2, 1, 1]);
    expect(naechsterKampf('x-herder', {}).id).toBe('x-bolz'); expect(naechsterKampf('x-herder', { 'x-bolz': 1 }).id).toBe('x-gerber');
    expect(naechsterKampf('x-endlos', Object.fromEntries(KAEMPFE.map((q) => [q.id, 3])))).toBeTruthy();
    const a = standBereinigen({ ...STAND_NEU, begonnen: true, kaempfe: { 'x-herder': 2, quatsch: 3 }, truppen: 7 });
    expect(a.kaempfe).toEqual({ 'x-herder': 2 }); expect(a.truppen).toBe(7); expect(standBereinigen({ ...STAND_NEU, truppen: 999 }).truppen).toBe(ENDLOS_TRUPPEN);
    const v = verschmelzen({ ...a, stempel: 2 }, { ...STAND_NEU, begonnen: true, kaempfe: { 'x-herder': 3 }, truppen: 4, stempel: 1 });
    expect(v.kaempfe['x-herder']).toBe(3); expect(v.truppen).toBe(7);
  });
});
describe('Gleich hin', () => {
  const vomMarkt = { x: 9, y: 0, z: 7 };
  it('landet überall frei und in der Nähe, in den Fällen wie in der Geschichte', () => {
    let n = 0;
    for (const a of [...FAELLE.map((q) => q.auftrag), ...GESCHICHTE]) a.stufen.forEach((s, stufe) => {
      const q = abkuerzung({ ...laufAnfang(a), stufe }, vomMarkt);
      if (!q) return;
      n++;
      expect(Math.hypot(q.nach.x - q.ziel.x, q.nach.z - q.ziel.z), `${a.id} ${stufe} ${s.art}`).toBeLessThan(45);
      expect(nahe(q.nach.x, q.nach.z, 0.8)).toHaveLength(0); expect(Math.abs(bodenHoehe(q.nach.x, q.nach.z, q.nach.y + 1) - q.nach.y)).toBeLessThan(0.4);
    });
    expect(n).toBeGreaterThan(20);
    for (const q of FAELLE) expect(nebenan(q.auftrag.start), q.id).toBeTruthy();
  });
  it('stellt Flo bei jeder Mission aus der Liste ein paar Schritte vor den, der dort wartet', () => {
    for (const q of EXTRAS) if (q.art === 'fall' || q.art === 'haus') { const o = q.drin ?? q.auftrag().start; const d = davor(o); const w = Math.hypot(d.x - o.x, d.z - o.z); expect(w, q.id).toBeGreaterThan(1.5); expect(w, q.id).toBeLessThan(4); }
  });
  it('gibt es nicht, wo die Uhr läuft oder ein Rätsel wartet', () => {
    for (const a of FAELLE.map((q) => q.auftrag)) a.stufen.forEach((s, stufe) => { if (('frist' in s && s.frist) || (s.art === 'hin' && s.raet)) expect(abkuerzung({ ...laufAnfang(a), stufe }, vomMarkt), a.id).toBeNull(); });
    expect(abkuerzung(null, vomMarkt)).toBeNull();
  });
});

describe('Waffenmodus', () => {
  const mit = (id: BlasterId = 'klecks', q: Partial<Ausruestung> = {}): Ausruestung => ({ id, ausbau: AUSBAU_NEU, drohne: false, ...q });
  it('ist mit dem ersten Blaster überall zu schaffen, schießend wie hauend, aber nicht im Stehen', () => {
    const l = KAEMPFE.filter((w) => !w.endlos); let faul = 0;
    for (const q of l) { for (const art of ['schiesst', 'haut'] as const) { const r = spiele(q, 0.3, true, 400, null, mit(), art); expect(r.m, `${q.id} ${art}: ${r.herzen} Herzen, ${r.t.toFixed(0)} s`).toBe('geschafft'); expect(r.t).toBeLessThan(180); } if (spiele(q, 0.3, false, 400, null, mit(), 'steht').m === 'gescheitert') faul++; }
    expect(faul).toBeGreaterThanOrEqual(4);
  }, 180000);
  it('hört auch mit Blaster einmal auf, und nur draufhalten reicht nicht weit', () => {
    const q = KAEMPFE.find((w) => w.endlos)!; const klug = spiele(q, 0.35, true, 1500, null, mit(), 'schiesst'); const stur = spiele(q, 0.3, false, 1500, null, mit(), 'schiesst');
    expect(klug.m).toBe('gescheitert'); expect(stur.truppen * 2).toBeLessThan(klug.truppen);
  }, 180000);
  it('lohnt sich zu sparen: Teurere Blaster, Ausbau und Drohne sind schneller fertig', () => {
    const q = KAEMPFE.find((w) => w.id === 'x-alle')!; const zeit = (a: Ausruestung) => [0.25, 0.3, 0.35].reduce((n, r) => n + spiele(q, r, true, 400, null, a, 'schiesst').t, 0) / 3;
    const erst = zeit(mit()); const z: string[] = [`klecks ${erst.toFixed(1)}`];
    for (const [n, a] of [['doppel', mit('doppel')], ['flink', mit('flink')], ['weit', mit('weit')], ['kanone', mit('kanone')], ['drohne', mit('klecks', { drohne: true })], ['wucht', mit('klecks', { ausbau: { magazin: 3, laden: 3, wucht: 3, panzer: 0 } })]] as const) { const d = zeit(a); z.push(`${n} ${d.toFixed(1)}`); expect(d, z.join(', ')).toBeLessThan(erst); }
  }, 180000);
  it('misst', () => {
    if (!(globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN']) return;
    for (const q of KAEMPFE.filter((w) => !w.endlos)) { const z = (r: ReturnType<typeof spiele>) => `${r.m.slice(0, 7)} ${r.herzen}H ${r.t.toFixed(0)}s`; console.log(q.id.padEnd(10), 'ohne', z(spiele(q, 0.3)), '| haut', z(spiele(q, 0.3, true, 400, null, mit())), '| schießt', z(spiele(q, 0.3, true, 400, null, mit(), 'schiesst')), '| weicht nie', z(spiele(q, 0.3, false, 400, null, mit(), 'schiesst')), '| steht', z(spiele(q, 0.3, false, 400, null, mit(), 'steht'))); }
    const q = KAEMPFE.find((w) => w.endlos)!;
    for (const id of Object.keys(BLASTER) as BlasterId[]) console.log(id, [0.25, 0.35, 0.45].map((r) => spiele(q, r, true, 1500, null, mit(id), 'schiesst').truppen), 'stur', spiele(q, 0.3, false, 1500, null, mit(id), 'schiesst').truppen);
    console.log('drohne', [0.25, 0.35, 0.45].map((r) => spiele(q, r, true, 1500, null, mit('klecks', { drohne: true }), 'schiesst').truppen), 'ausbau', [0.25, 0.35, 0.45].map((r) => spiele(q, r, true, 1500, null, mit('klecks', { ausbau: { magazin: 3, laden: 3, wucht: 3, panzer: 3 } }), 'schiesst').truppen));
  }, 200_000);
});
