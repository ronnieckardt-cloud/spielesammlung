import { INSELN, N, drin, inselAn, nr } from './karte';
import { ableiten, ausbauen, bauen, bereit, darfBauen, einlagern, epocheReif, epocheStarten, naechsteEpoche, freigeschaltet, gueteFuer, leeresAbgeleitet, linieSetzen, mitte, neueWelt, rand, schiffKaufen, takt, turmLiefern, wegeBauen, zufrieden, type Abgeleitet, type Welt } from './logik';
import { AUFGABEN, aufgabePruefen, zeitaufgabe } from './aufgaben';
import { BAU, STUFEN, TURMBAU, type Art, type Stufe, type Ware } from './waren';

/**
 * Ein Testspieler: baut vernünftig, aber nicht klug. Er beweist, dass man das Spiel ohne Sackgasse bis zum Leuchtturm schafft, und misst, wie lange es dauert.
 */
const NAHE = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Kürzester freier Weg vom Bauplatz zur nächsten angeschlossenen Straße. */
function anschluss(w: Welt, a: Abgeleitet, art: Art, x: number, y: number): number[] | null {
  const b = { art, x, y };
  const eigen = new Set<number>();
  for (let j = 0; j < BAU[art].t; j++) for (let i = 0; i < BAU[art].b; i++) eigen.add(nr(x + i, y + j));
  const kontorRand = new Set(w.bauten.filter((q) => q.art === 'kontor').flatMap(rand));
  const her = new Map<number, number>();
  const reihe: number[] = [];
  const frei = (i: number) => !eigen.has(i) && (w.wege.has(i) || !darfBauen({ ...w, gold: 1e6 }, a, 'weg', i % N, Math.floor(i / N)));
  for (const i of rand(b)) if (frei(i)) { her.set(i, -1); reihe.push(i); }
  for (let k = 0; k < reihe.length && k < 2500; k++) {
    const i = reihe[k]!;
    if (a.weit[i]! >= 0 || kontorRand.has(i)) { const p = []; for (let q = i; q !== -1; q = her.get(q)!) p.push(q); return p; }
    for (const [dx, dy] of NAHE) { const [u, v] = [(i % N) + dx, Math.floor(i / N) + dy]; const j = nr(u, v); if (drin(u, v) && !her.has(j) && frei(j)) { her.set(j, i); reihe.push(j); } }
  }
  return null;
}
const zahl = (w: Welt, art: Art, insel = 0) => w.bauten.reduce((n, b) => n + (b.art === art && b.insel === insel ? 1 : 0), 0);

function hinstellen(w: Welt, a: Abgeleitet, art: Art, insel: number): boolean {
  if (!freigeschaltet(w, art)) return false;
  const q = BAU[art];
  if (w.gold < q.gold + 30) return false;
  const kern = w.bauten.find((b) => b.insel === insel && b.art === 'markt') ?? w.bauten.find((b) => b.insel === insel && b.art === 'kontor');
  const m = kern ? mitte(kern) : INSELN[insel]!;
  const haeuser = w.bauten.filter((b) => b.art === 'haus' && b.insel === insel).map(mitte);
  const orte: [number, number, number][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (inselAn(x, y) !== insel || darfBauen(w, a, art, x, y)) continue;
    const g = gueteFuer(a, art, x, y);
    if (q.gebiet && g < 0.6) continue;
    const d = Math.hypot(x + q.b / 2 - m.x, y + q.t / 2 - m.y);
    if (art === 'haus' && kern?.art === 'markt' && d > BAU.markt.umkreis! - 1) continue;
    // Betriebe kommen an den Rand, Öffentliches dahin, wo es die meisten Häuser erreicht.
    const nutzt = q.umkreis ? haeuser.filter((h) => Math.hypot(h.x - x - q.b / 2, h.y - y - q.t / 2) < q.umkreis!).length : 0;
    orte.push([x, y, d - g * 6 - nutzt * 3 + (art !== 'haus' && !q.umkreis && d < 11 && kern?.art === 'markt' ? 7 : 0)]);
  }
  orte.sort((p, r) => p[2] - r[2]);
  let best: { x: number; y: number; weg: number[]; s: number } | null = null;
  for (const [x, y, s] of orte.slice(0, 40)) {
    const weg = q.ohneWeg ? [] : anschluss(w, a, art, x, y);
    if (weg && (!best || s + weg.length * 0.8 < best.s)) best = { x, y, weg, s: s + weg.length * 0.8 };
  }
  if (!best || bauen(w, a, art, best.x, best.y)) return false;
  wegeBauen(w, a, best.weg.filter((i) => !w.wege.has(i)));
  return true;
}

export type Botlauf = { w: Welt; a: Abgeleitet; zeiten: number[]; pleite: number };
export function botSpielt(minuten: number, vorher?: Welt): Botlauf {
  const w = vorher ?? neueWelt();
  const a = ableiten(w, leeresAbgeleitet());
  const zeiten: number[] = [];
  let pleite = 0;
  const [dt, ende] = [0.25, w.zeit + minuten * 60];
  let denken = 0;
  while (w.zeit < ende && !(w.fertig && w.epoche === 4 && !zeitaufgabe(w))) {
    takt(w, a, dt);
    if (aufgabePruefen(w, (k, m) => einlagern(w, 0, k, m))) zeiten.push(w.zeit / 60);
    if (w.gold < 1) pleite += dt;
    if ((denken += dt) < 2.5) continue;
    denken = 0;
    zug(w, a);
  }
  return { w, a, zeiten, pleite };
}

function zug(w: Welt, a: Abgeleitet) {
  const l = w.lager[0]!;
  const haeuser = w.bauten.filter((b) => b.art === 'haus');
  const plus = w.einnahmen - w.ausgaben;
  const regel = (k: Ware, art: 'kauf' | 'verkauf', grenze: number) => { w.regeln[k] = { art, grenze }; };
  // Auf ein neues Zeitalter wird gespart: Dafür müssen mehr Werkzeuge im Lager liegen als sonst.
  const zeitalter = naechsteEpoche(w);
  const spart = !!zeitalter && epocheReif(w);
  regel('werkzeug', 'kauf', spart ? 14 + (zeitalter.braucht.werkzeug ?? 0) : 14);
  regel('fisch', 'verkauf', 30);
  if (w.meiste[0]! > 30) { regel('tuch', 'verkauf', 14); regel('holz', 'verkauf', 48); }
  if (zahl(w, 'ziegelei')) { if (w.gold > 2500 && l.ziegel < 45) regel('ziegel', 'kauf', 45); else regel('ziegel', 'verkauf', 48); }
  if (zahl(w, 'muehle')) regel('brot', 'verkauf', 34);
  if (zahl(w, 'schmiede') && l.werkzeug > 25) regel('werkzeug', 'verkauf', 34);
  for (const [k, n] of [['glas', 14], ['stahl', 20], ['technik', w.epoche < 4 ? 18 : (w.verkauftJe.technik ?? 0) < 8 ? 3 : 20], ['energie', 2]] as [Ware, number][]) if ((w.gemacht[k] ?? 0) > 0) regel(k, 'verkauf', n);
  if (l.gewuerz > 30) regel('gewuerz', 'verkauf', 32);

  const leute = haeuser.reduce((s, b) => s + b.leute, 0);
  const ab = (s: Stufe) => haeuser.reduce((n, b) => n + (b.stufe >= s ? STUFEN[b.stufe]!.platz : 0), 0);
  const fehlt = (art: Art, soll: number, insel = 0) => zahl(w, art, insel) < soll;
  const plan: [Art, number][] = [];
  const muss = (art: Art, soll: number, insel = 0) => { if (fehlt(art, soll, insel) && freigeschaltet(w, art)) plan.push([art, insel]); };
  if (haeuser.length < 4) muss('haus', 4);
  muss('holz', 1); muss('fischer', 1); muss('markt', 1);
  if (haeuser.length < 10) muss('haus', 10);
  muss('holz', w.meiste[2]! > 0 ? 4 : 2);
  muss('fischer', Math.ceil((ab(0) * 0.1) / 5.4));
  muss('schaefer', 2); muss('weberei', 1); muss('kapelle', 1);
  const tuch = Math.ceil((ab(1) * 0.035) / 3.4);
  muss('schaefer', Math.ceil(tuch * 2.4)); muss('weberei', tuch);
  // Fehlt den Leuten etwas auf Dauer, kommt ein Betrieb mehr dazu, wie bei einem Menschen auch.
  const knapp = (k: Ware) => (w.versorgt[0]![k] ?? 0) < 0.85;
  if (ab(1) && knapp('tuch') && w.zeit % 60 < 3) { const s = zahl(w, 'weberei'); if (zahl(w, 'schaefer') < s * 3) muss('schaefer', zahl(w, 'schaefer') + 1); else muss('weberei', s + 1); }
  if (leute > 60) muss('haus', 18);
  muss('lehmgrube', 2); muss('ziegelei', 1); if (w.epoche >= 2) { muss('lehmgrube', 4); muss('ziegelei', 2); }
  muss('speicher', 1);
  if (ab(2) > 0) {
    const brot = Math.max(1, Math.ceil((ab(2) * 0.045) / 3.6));
    muss('schule', 1); muss('hof', brot * 2); muss('muehle', brot);
    muss('kontor', 1, 1);
    if (w.lager[1]) { if (!w.schiffe.length) schiffKaufen(w); muss('mine', 1, 1); muss('schmiede', 1); }
    if (w.schiffe.length && w.meiste[2]! >= 40) { muss('kontor', 1, 2); if (w.lager[2]) { if (w.schiffe.length < 2) schiffKaufen(w); muss('plantage', 1 + (ab(3) > 60 ? 1 : 0), 2); } }
  }
  if (ab(2) && knapp('brot') && zahl(w, 'muehle') && w.zeit % 60 < 3) { const s = zahl(w, 'muehle'); if (zahl(w, 'hof') < s * 3) muss('hof', zahl(w, 'hof') + 1); else muss('muehle', s + 1); }
  if (ab(3) > 0) muss('theater', 1);
  if (w.meiste[3]! >= 60) muss('leuchtturm', 1);
  if (w.epoche >= 1) { muss('sandgrube', w.epoche >= 3 ? 2 : 1); muss('glashuette', 1); muss('station', 1); }
  if (w.epoche >= 2) { muss('kohlemine', 1); muss('mine', 2, 1); muss('stahlwerk', 1); if (w.schiffe.length < 3) schiffKaufen(w); }
  if (w.epoche >= 3) { muss('kupfermine', 1, 1); muss('technikwerk', 1); muss('garten', 3); }
  if (w.epoche >= 4) { muss('kristallmine', 1, 2); muss('kraftwerk', 1); if (w.bauten.some((b) => b.art === 'theater') && zahl(w, 'kraftwerk')) { muss('technikwerk', 2); muss('sandgrube', 3); muss('glashuette', 2); } if (zahl(w, 'kraftwerk') && leute < 380) muss('haus', haeuser.length + 1); }
  if (plus < 20 || leute > haeuser.length * 5) muss('haus', 30);
  for (const s of w.schiffe) if (!s.laeuft) linieSetzen(w, s, { nach: w.schiffe.indexOf(s) === 1 ? 2 : 1, hin: ['holz', 'werkzeug', 'ziegel'], zurueck: [w.schiffe.indexOf(s) === 1 ? 'gewuerz' : 'erz'], laeuft: true });
  w.schiffe.forEach((s, i) => { const da = w.lager[i === 1 ? 2 : 1]; if (!da) return; if (i === 1 && w.epoche >= 4) s.zurueck = ['gewuerz', 'kristall']; if (i !== 1 && w.epoche >= 3) s.zurueck = ['erz', 'kupfer']; s.hin = (['holz', 'werkzeug', 'ziegel'] as const).filter((k) => da[k] < 14 && l[k] > 6); });

  // Ausbauen, wenn danach noch genug für das Nächste bleibt.
  // Die Kette des Zeitalters geht vor.
  const neu = plan.filter(([k]) => BAU[k].epoche && !zahl(w, k) && (Object.entries(BAU[k].braucht ?? {}) as [Ware, number][]).every(([g, m]) => l[g] >= m));
  plan.splice(0, plan.length, ...neu, ...plan.filter((q) => !neu.includes(q)));
  if (spart && w.gold > zeitalter.gold + 100) epocheStarten(w, a);
  const naechster = plan[0];
  for (const b of haeuser) if (bereit(w, a, b) && zufrieden(w, a, b)) {
    const q = STUFEN[b.stufe + 1]!;
    if (spart && b.stufe > 0 && (l.ziegel < (zeitalter.braucht.ziegel ?? 0) + (q.ausbau!.ziegel ?? 0) || w.gold < zeitalter.gold)) continue;
    if (w.gold < q.gold! + 150 || l.werkzeug < q.ausbau!.werkzeug! + 3 || (b.stufe === 0 && !zahl(w, 'weberei')) || (b.stufe === 2 && !w.lager[2])) continue;
    if (!ausbauen(w, a, b)) break;
  }
  const turm = w.bauten.find((b) => b.art === 'leuchtturm');
  if (turm && TURMBAU[turm.stufe] && !spart) turmLiefern(w, a, turm);
  const fastDa = spart && (Object.entries(zeitalter.braucht) as [Ware, number][]).every(([k, m]) => k === 'ziegel' || l[k] >= m * 0.7);
  if (naechster && !(fastDa && (BAU[naechster[0]].braucht?.ziegel ?? 0) > 0) && (plus > 0 || BAU[naechster[0]].unterhalt < 13 || w.gold > 600)) hinstellen(w, a, ...naechster);
}
export const wieWeit = (w: Welt) => AUFGABEN[w.aufgabe]?.titel ?? 'fertig';
