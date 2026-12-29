import { describe, expect, it } from 'vitest';
import { HERZEN, LIEGT_LANG, LIEGT_MAX, WAFFEN, liegenTakt, type Liegender, WERTE, kampfAnfang, kampfTakt, offen, truppe, type Eingabe, type Ereignis, type GegnerArt, type Kampf, type KraftId, type WaffeId } from './gauner';
import { nahe } from './stadt';

/** Freie Fläche auf dem Markt. */
const ORT = { x: 14, y: 0, z: 24 };
const flo = () => ({ x: 14, y: 0, z: 32, vx: 0, vy: 0, vz: 0, blick: -Math.PI / 2, modus: 'boden' });
const NICHTS: Eingabe = { schlag: false, sprung: false, waffe: 'faust', schwer: 1 };

/** Ein Spieler: haut zu, wenn jemand nah ist, springt weg, wenn einer ausholt — aber erst nach seiner Reaktionszeit. */
function kampf(arten: readonly GegnerArt[], o: { reaktion: number; weicht?: boolean; haut?: boolean; waffe?: WaffeId; schwer?: number; takt?: number; sek?: number }) {
  let k: Kampf = truppe(kampfAnfang(), arten, ORT, flo());
  let h = flo();
  const dt = o.takt ?? 1 / 60;
  const alle: Ereignis[] = [];
  let [hoch, naechster, t, meiste] = [0, 0, 0, 0];
  for (; t < (o.sek ?? 90) && offen(k) > 0 && k.herzen > 0; t += dt) {
    const droht = k.leute.find((g) => g.zustand === 'ansage' && g.uhr >= o.reaktion && Math.hypot(g.x - h.x, g.z - h.z) < WERTE[g.art].reich + 1) ?? k.flaschen.find((q) => Math.hypot(q.x - h.x, q.z - h.z) < 5) ?? k.beutel.find((w) => Math.hypot(w.x - h.x, w.z - h.z) < 2.1 && w.uhr > o.reaktion) ?? k.wellen.find((q) => { const d = Math.hypot(q.x - h.x, q.z - h.z) - q.r; return !q.traf && d > 0 && d < 1.6; });
    const sprung = o.weicht !== false && !!droht && h.modus === 'boden' && hoch <= 0;
    const schlag = o.haut !== false && !sprung && h.modus === 'boden' && t > naechster && k.leute.some((g) => Math.hypot(g.x - h.x, g.z - h.z) < 4.6 && g.zustand !== 'sitzt');
    if (schlag) naechster = t + 0.34;
    if (sprung) { h.vy = 9; h.modus = 'luft'; hoch = 0.9; const weg = droht && 'zustand' in droht && droht.art !== 'punk' ? Math.atan2(h.z - droht.z, h.x - droht.x) + 0.6 : h.blick + 2.4; h.vx = Math.cos(weg) * 5; h.vz = Math.sin(weg) * 5; }
    hoch -= dt;
    if (h.modus === 'luft') { h.vy -= 27 * dt; h.y += h.vy * dt; h.x += h.vx * dt; h.z += h.vz * dt; if (h.y <= 0) { h.y = 0; h.vy = 0; h.modus = 'boden'; } } else { const n = o.haut === false ? null : k.leute.filter((g) => g.zustand !== 'sitzt').sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0]; const d = n ? Math.hypot(n.x - h.x, n.z - h.z) : 0; const lauf = n && d > 4 && !droht ? 6.5 : 0; h.vx = n && lauf ? ((n.x - h.x) / d) * lauf : h.vx * 0.9; h.vz = n && lauf ? ((n.z - h.z) / d) * lauf : h.vz * 0.9; h.x += h.vx * dt; h.z += h.vz * dt; }
    const q = kampfTakt(k, h, { schlag, sprung, waffe: o.waffe ?? 'faust', schwer: o.schwer ?? 1 }, dt);
    k = q.k; h = q.h;
    // Wände gibt es hier nicht: Wer nur dasteht, wird sonst mit jedem Treffer ein Stück weiter in ein Haus geschoben.
    if (o.haut === false) { h.x = flo().x; h.z = flo().z; }
    alle.push(...q.ereignisse);
    meiste = Math.max(meiste, k.leute.filter((g) => g.zustand === 'ansage').length);
  }
  return { k, h, t, alle, meiste, gewonnen: offen(k) === 0 };
}

describe('Raufereien', () => {
  it('schafft ein aufmerksamer Spieler jede einzelne Bande', () => {
    for (const art of ['gangster', 'glatze', 'autonom', 'punk', 'hund'] as const) { const q = kampf([art, art, art], { reaktion: 0.3 }); expect(q.gewonnen, `${art} nach ${q.t.toFixed(0)} s, ${q.k.herzen} Herzen`).toBe(true); expect(q.t).toBeLessThan(60); }
  });
  it('macht jeden Anführer schwer, aber schaffbar — und nur für den, der springt', () => {
    for (const art of ['chef', 'zoff', 'psst', 'niemand', 'bluete'] as const) {
      const klug = kampf([art], { reaktion: 0.3 });
      expect(klug.gewonnen, `${art}: ${klug.k.herzen} Herzen nach ${klug.t.toFixed(0)} s`).toBe(true);
      expect(klug.t, art).toBeGreaterThan(5); expect(klug.t).toBeLessThan(60);
      const summe = (weicht: boolean) => [0.2, 0.25, 0.3, 0.35].reduce((n, reaktion) => n + kampf([art], { reaktion, weicht }).k.herzen, 0); expect(summe(false), art).toBeLessThan(summe(true));
      for (const takt of [1 / 30, 1 / 120]) expect(kampf([art], { reaktion: 0.3, takt }).gewonnen, `${art} ${takt}`).toBe(true);
    }
  });
  it('lässt eine Schallwelle nur am Boden treffen, und jede nur einmal', () => {
    const lauf = (y: number) => { let k: Kampf = { ...kampfAnfang(), schutz: 0, wellen: [{ x: 14, y: 0, z: 27, r: 0.5, traf: false }] }; const h = { ...flo(), y, modus: y ? 'luft' : 'boden' }; for (let i = 0; i < 120; i++) k = kampfTakt(k, h, NICHTS, 1 / 60).k; return k; };
    expect(lauf(0).herzen).toBe(HERZEN - 1); expect(lauf(1).herzen).toBe(HERZEN); expect(lauf(0).wellen).toHaveLength(0);
  });
  it('lässt Psst neben Flo auftauchen, nie in einer Wand, und danebengreifen, wenn man wegspringt', () => {
    let k = truppe(kampfAnfang(), ['psst'], ORT, flo()); let h = flo(); let [auf, ab] = [0, 0];
    for (let i = 0; i < 1500; i++) { const q = kampfTakt(k, h, NICHTS, 1 / 60); const g = q.k.leute[0]!; if (q.ereignisse.some((e) => e.was === 'wolke')) { auf++; expect(Math.hypot(g.x - h.x, g.z - h.z)).toBeLessThan(2.2); expect(nahe(g.x, g.z, 0.2)).toHaveLength(0); } if (q.ereignisse.some((e) => e.was === 'benommen')) ab++; k = q.k; h = g.zustand === 'ansage' && g.uhr > 0.6 ? { ...h, x: g.x + 5, z: g.z + 1 } : h; if (i % 300 === 0) h = flo(); }
    // Wer stehen bleibt, wird erwischt, und dann ist er nicht benommen.
    let q2 = truppe(kampfAnfang(), ['psst'], ORT, flo()); for (let i = 0; i < 900 && q2.herzen === HERZEN; i++) q2 = kampfTakt(q2, flo(), NICHTS, 1 / 60).k; expect(q2.herzen).toBe(HERZEN - 1); for (let i = 0; i < 20; i++) { const q = kampfTakt(q2, flo(), NICHTS, 1 / 60); expect(q.ereignisse.some((e) => e.was === 'benommen')).toBe(false); q2 = q.k; }
    expect(auf).toBeGreaterThan(2); expect(ab).toBeGreaterThan(2); expect(k.herzen).toBe(HERZEN);
  });
  it('zeigt bei jedem Farbbeutel vorher, wo er platzt, und lässt Blüte danach mit leerem Eimer dastehen', () => {
    // Wer stehen bleibt, wird getroffen, und zwar genau da, wo der Kreis war.
    let k = truppe(kampfAnfang(), ['bluete'], ORT, flo()); let kreis: Kampf['beutel'] = []; let leer = 0;
    for (let i = 0; i < 1200 && !leer; i++) { const q = kampfTakt(k, flo(), NICHTS, 1 / 60); k = q.k; if (k.beutel.length === 3) kreis = k.beutel; if (q.ereignisse.some((e) => e.was === 'benommen')) leer = i; }
    expect(kreis).toHaveLength(3); expect(leer).toBeGreaterThan(0); expect(k.herzen).toBeLessThan(HERZEN); expect(k.herzen).toBeGreaterThanOrEqual(HERZEN - 2); expect(Math.min(...kreis.map((q) => q.lang))).toBeGreaterThan(0.6);
    // Wer aus allen Kreisen hinausläuft, bekommt nichts ab.
    k = truppe(kampfAnfang(), ['bluete'], ORT, flo()); for (let i = 0; i < 900; i++) k = kampfTakt(k, k.beutel.length ? { ...flo(), x: flo().x + 6, z: flo().z + 5 } : flo(), NICHTS, 1 / 60).k; expect(k.herzen).toBe(HERZEN);
  });
  it('verdreifacht Niemand dreimal: Trugbilder verpuffen beim ersten Treffer, und ohne den Echten bleibt keins stehen', () => {
    let k = truppe(kampfAnfang(), ['niemand'], ORT, flo()); let h = flo(); let [mal, meiste, plaetze] = [0, 0, new Set<number>()];
    for (let i = 0; i < 6000 && offen(k) > 0; i++) {
      const q = kampfTakt({ ...k, schutz: 1 }, h, { ...NICHTS, schlag: i % 22 === 0 }, 1 / 60); k = q.k; h = { ...q.h, modus: 'boden' };
      if (q.ereignisse.some((e) => e.was === 'dreifach')) { mal++; const l = [...k.leute].sort((a, b) => a.nr - b.nr); expect(l.filter((g) => !g.trug)).toHaveLength(1); for (const g of l) expect(nahe(g.x, g.z, 0.2)).toHaveLength(0); const e = l[0]!; plaetze.add(Math.round((Math.atan2(e.z - h.z, e.x - h.x) - h.blick) * 2)); }
      meiste = Math.max(meiste, k.leute.length); expect(k.leute.every((g) => !g.trug || g.zustand !== 'sitzt')).toBe(true);
    }
    expect(offen(k)).toBe(0); expect(k.leute).toHaveLength(1); expect(k.leute[0]!.trug).toBeUndefined(); expect(mal).toBe(3); expect(meiste).toBeLessThanOrEqual(5); expect(plaetze.size).toBeGreaterThan(1);
  });
  it('macht den Chef benommen, wenn er ins Leere rennt', () => {
    let k = truppe(kampfAnfang(), ['chef'], ORT, flo()); let h = flo(); let [ab, lang] = [false, 0];
    for (let i = 0; i < 900 && lang < 1; i++) { const q = kampfTakt(k, h, NICHTS, 1 / 60); k = q.k; if (k.leute[0]!.zustand === 'schlag') h = { ...h, x: 22, z: 40 }; if (q.ereignisse.some((e) => e.was === 'benommen')) ab = true; if (ab && k.leute[0]!.zustand === 'taumelt') lang += 1 / 60; }
    expect(ab).toBe(true); expect(lang).toBeGreaterThan(0.9);
  });
  it('kündigt jeden Schlag an, und nie holen mehr als drei zugleich aus', () => {
    const q = kampf(['gangster', 'gangster', 'glatze', 'autonom', 'autonom', 'punk'], { reaktion: 0.3, haut: false, weicht: false });
    expect(q.meiste).toBeLessThanOrEqual(3);
    expect(q.k.herzen).toBe(0);
    // Kein Herz ohne vorherige Ansage.
    let ansagen = 0;
    for (const e of q.alle) { if (e.was === 'ansage') ansagen++; if (e.was === 'aua') { expect(ansagen).toBeGreaterThan(0); ansagen--; } }
  });
  it('lohnt das Ausweichen: Wer nur draufhaut, verliert mehr Herzen', () => {
    const summe = (weicht: boolean) => ([['gangster', 'glatze', 'gangster', 'autonom'], ['glatze', 'glatze', 'gangster'], ['autonom', 'autonom', 'glatze', 'punk']] as GegnerArt[][]).reduce((n, a) => n + kampf(a, { reaktion: 0.28, weicht }).k.herzen, 0);
    expect(summe(true)).toBeGreaterThan(summe(false));
  });
  it('tut nichts, solange Flo wegbleibt, und wer nichts tut, verliert erst nach einer Weile', () => {
    const q = kampf(['gangster', 'gangster'], { reaktion: 9, haut: false });
    expect(q.k.herzen).toBe(0);
    expect(q.t).toBeGreaterThan(5);
  });
  it('lässt auf „Leicht“ mehr Zeit als auf „Schwer“', () => {
    const erste = (schwer: number) => { let k = truppe(kampfAnfang(), ['gangster'], ORT, flo()); const h = flo(); h.z = 27.5; let [an, t] = [-1, 0]; for (; t < 20; t += 1 / 60) { const q = kampfTakt(k, h, { ...NICHTS, schwer }, 1 / 60); k = q.k; if (q.ereignisse.some((e) => e.was === 'ansage')) an = t; if (q.ereignisse.some((e) => e.was === 'aua')) return t - an; } return 0; };
    expect(erste(0)).toBeGreaterThan(erste(1)); expect(erste(1)).toBeGreaterThan(erste(2)); expect(erste(2)).toBeGreaterThan(0.45);
  });
  it('verscheucht Hunde, statt sie zu schlagen', () => {
    const q = kampf(['hund'], { reaktion: 0.3 });
    expect(q.alle.some((e) => e.was === 'verscheucht')).toBe(true);
    expect(q.alle.some((e) => e.was === 'treffer' && e.art === 'hund')).toBe(false);
  });
  it('legt sich hin, wer genug hat, und steht nicht wieder auf', () => {
    let k = truppe(kampfAnfang(), ['autonom'], ORT, flo());
    k = { ...k, leute: k.leute.map((g) => ({ ...g, leben: 0.5, x: 14, z: 30.5 })) };
    // Erst fliegt die Faust, dann liegt er.
    let q = kampfTakt(k, flo(), { ...NICHTS, schlag: true }, 1 / 60); expect(q.k.leute[0]!.zustand).not.toBe('sitzt');
    for (let i = 0; i < 12; i++) q = kampfTakt(q.k, q.h, NICHTS, 1 / 60);
    expect(q.k.leute[0]!.zustand).toBe('sitzt'); expect(Math.hypot(q.h.x - 14, q.h.z - 32)).toBeLessThan(1);
    let w = q.k; for (let i = 0; i < 600; i++) w = kampfTakt(w, q.h, NICHTS, 1 / 60).k;
    expect(w.leute[0]!.zustand).toBe('sitzt'); expect(w.herzen).toBe(HERZEN);
  });
  it('macht jede gekaufte Waffe besser als die bloße Hand, aber keine unschlagbar', () => {
    const arten: GegnerArt[] = ['glatze', 'gangster', 'glatze', 'autonom', 'gangster'];
    const bloss = WAFFEN.faust.kraft / WAFFEN.faust.dauer;
    for (const [id, w] of Object.entries(WAFFEN) as [WaffeId, (typeof WAFFEN)['faust']][]) { if (id === 'faust') continue; expect(w.kraft / w.dauer * Math.sqrt(w.reich / 1.7), id).toBeGreaterThan(bloss); expect(kampf(arten, { reaktion: 0.3, waffe: id }).t, id).toBeGreaterThan(6); }
  });
  it('lädt die Kraft durch Treffer und Ausweichen, und verbraucht sie auf einmal', () => {
    const voll = (): Kampf => ({ ...truppe(kampfAnfang(), ['gangster', 'glatze', 'hund'], ORT, flo()), ladung: 1 });
    const nah = (k: Kampf): Kampf => ({ ...k, leute: k.leute.map((g, i) => ({ ...g, x: 14 + i - 1, z: 30, zustand: 'kommt' })) });
    const los = (k: Kampf, kraft: KraftId) => kampfTakt(k, flo(), { ...NICHTS, kraft }, 1 / 60).k;
    // Ohne volle Ladung passiert nichts.
    const leer = { ...nah(voll()), ladung: 0.9 }; expect(los(leer, 'wirbel').wirkt).toBeNull(); expect(los(leer, 'wirbel').ladung).toBe(0.9);
    const w = los(nah(voll()), 'wirbel'); expect(w.ladung).toBe(0); expect(w.leute[0]!.leben).toBe(WERTE.gangster.leben - 3); expect(w.leute[2]!.zustand).toBe('weg');
    let s = los(nah(voll()), 'stampf'); for (let i = 0; i < 170; i++) s = kampfTakt(s, flo(), NICHTS, 1 / 60).k; expect(s.leute.filter((g) => g.zustand === 'taumelt')).toHaveLength(2); expect(s.herzen).toBe(HERZEN);
    const h = los({ ...nah(voll()), herzen: 2 }, 'herz'); expect(h.herzen).toBe(3); expect(los({ ...nah(voll()), herzen: HERZEN }, 'herz').herzen).toBe(HERZEN);
    let t = los(nah(voll()), 'tauben'); for (let i = 0; i < 340; i++) { t = kampfTakt(t, flo(), NICHTS, 1 / 60).k; expect(t.leute.some((g) => g.zustand === 'ansage')).toBe(false); }
    const fliegt = { x: 14, y: 5, z: 20, vx: 0, vy: 0, vz: 0 }; const z = los({ ...voll(), leute: [], flaschen: [fliegt] }, 'zeit'); const o = kampfTakt({ ...voll(), leute: [], flaschen: [fliegt] }, flo(), NICHTS, 1 / 60).k;
    expect(5 - z.flaschen[0]!.y).toBeLessThan((5 - o.flaschen[0]!.y) * 0.4);
    // Eine ordentliche Rauferei füllt sie wenigstens einmal, aber nicht am laufenden Band.
    const q = kampf(['glatze', 'gangster', 'glatze'], { reaktion: 0.3 }); expect(q.alle.filter((e) => e.was === 'voll')).toHaveLength(1);
  });
  it('läuft bei halber Bildrate genauso', () => {
    for (const takt of [1 / 30, 1 / 120]) expect(kampf(['gangster', 'glatze', 'autonom'], { reaktion: 0.3, takt }).gewonnen).toBe(true);
  });
  it('lässt Besiegte liegen, auch wenn der Auftrag vorbei ist, und nach ein paar Minuten verschwinden', () => {
    let k: Kampf = truppe(kampfAnfang(), ['gangster', 'glatze'], ORT, flo()); k = { ...k, leute: k.leute.map((g, i) => ({ ...g, zustand: i ? 'kommt' : 'sitzt', uhr: 2 })) };
    let l: readonly Liegender[] = liegenTakt([], k, 10); expect(l).toHaveLength(1); expect(k.leute).toHaveLength(1);
    expect(liegenTakt(l, null, 60)).toBe(l); l = liegenTakt(l, null, 11 + LIEGT_LANG); expect(l).toHaveLength(0);
    const viele: Liegender[] = Array.from({ length: LIEGT_MAX }, (_, i) => ({ g: { ...k.leute[0]!, nr: 100 + i }, seit: 1 })); const m = liegenTakt(viele, { ...k, leute: [{ ...k.leute[0]!, zustand: 'sitzt', uhr: 3 }] }, 2); expect(m).toHaveLength(LIEGT_MAX); expect(m.at(-1)!.g.nr).toBe(k.leute[0]!.nr);
  });
});
