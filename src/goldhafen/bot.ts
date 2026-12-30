import { INSELN, N, inselAn } from './karte';
import { ableiten, aufruesten, aufruestPreis, ausbauen, bauen, bereit, darfBauen, einlagern, epocheStarten, freigeschaltet, gueteFuer, kosten, leeresAbgeleitet, linieSetzen, mitte, neueWelt, saft, schiffKaufen, strassenVorschlag, takt, turmLiefern, veraltet, wegeBauen, wunderFertig, type Abgeleitet, type Welt } from './logik';
import { allesGeschafft, aufgabe, aufgabePruefen } from './aufgaben';
import { bitteErfuellen, bitteTakt } from './bitten';
import { flicken, loeschen, notHelfen, schwereSetzen, type Schwere } from './gefahr';
import { festFeiern, festOffen, staunen } from './laune';
import { BAU, NEUSTOFF, STEINZEIT, STUFEN, WUNDER, gibtGeld, type Art, type Stufe, type Ware } from './waren';

/**
 * Ein Testspieler: baut vernünftig, aber nicht klug. Er beweist, dass man alle Kapitel ohne Sackgasse schafft, und misst, wie lange es dauert.
 */
const zahl = (w: Welt, art: Art, insel = 0) => w.bauten.reduce((n, b) => n + (b.art === art && b.insel === insel ? 1 : 0), 0);

/** Ohne Geld ist alles bezahlbar, solange die Baustoffe reichen. */
const kasse = (w: Welt) => (gibtGeld(w.epoche) ? w.gold : 1e6);
export type Bauauftrag = { art: Art; x: number; y: number; weg: number[] };
/** Guter Platz für ein Gebäude: Betriebe an den Rand, Öffentliches dahin, wo es die meisten Häuser erreicht. */
export function platzFuer(w: Welt, a: Abgeleitet, art: Art, insel: number): Bauauftrag | null {
  const q = BAU[art];
  const kern = w.bauten.find((b) => b.insel === insel && b.art === 'markt') ?? w.bauten.find((b) => b.insel === insel && b.art === 'kontor');
  const m = kern ? mitte(kern) : INSELN[insel]!;
  const haeuser = w.bauten.filter((b) => b.art === 'haus' && b.insel === insel).map(mitte);
  const maerkte = w.bauten.filter((b) => b.insel === insel && b.art === 'markt').map(mitte);
  // Wachtürme: einer am Hafen, einer am Markt, dann reihum an die übrigen Lager.
  if (art === 'wachturm') { const l = w.bauten.filter((b) => b.insel === insel && (b.art === 'kontor' || b.art === 'markt' || b.art === 'speicher')); const z = mitte(l[zahl(w, 'wachturm') % l.length]!); m.x = z.x; m.y = z.y; }
  const orte: [number, number, number][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (inselAn(x, y) !== insel || darfBauen(w, a, art, x, y)) continue;
    const g = gueteFuer(a, art, x, y);
    if (q.gebiet && g < 0.6) continue;
    const d = Math.hypot(x + q.b / 2 - m.x, y + q.t / 2 - m.y);
    if (art === 'haus' && maerkte.length && !maerkte.some((p) => Math.hypot(x + 1 - p.x, y + 1 - p.y) < BAU.markt.umkreis! - 1)) continue;
    const nah = (r: number) => haeuser.filter((h) => Math.hypot(h.x - x - q.b / 2, h.y - y - q.t / 2) < r).length;
    orte.push([x, y, d - g * 6 - (q.umkreis && !q.wunder ? nah(q.umkreis) * 3 : 0) + (q.schmutz ? nah(q.schmutz) * 9 : 0) + (art !== 'haus' && !q.umkreis && d < 11 && kern?.art === 'markt' ? 7 : 0)]);
  }
  orte.sort((p, r) => p[2] - r[2]);
  let best: (Bauauftrag & { s: number }) | null = null;
  for (const [x, y, s] of orte.slice(0, 40)) {
    const weg = q.ohneWeg ? [] : strassenVorschlag(w, a, art, x, y);
    if (weg && (!best || s + weg.length * 0.8 < best.s)) best = { art, x, y, weg, s: s + weg.length * 0.8 };
  }
  return best;
}
function hinstellen(w: Welt, a: Abgeleitet, art: Art, insel: number): boolean {
  if (!freigeschaltet(w, art) || kasse(w) < BAU[art].gold + 30) return false;
  const p = platzFuer(w, a, art, insel);
  if (!p || bauen(w, a, art, p.x, p.y)) return false;
  wegeBauen(w, a, p.weg);
  return true;
}

export type Botlauf = { w: Welt; a: Abgeleitet; zeiten: { minute: number; titel: string; epoche: number }[]; pleite: number };
/** `merken` wird bei jedem Zug gerufen: So entsteht der Zeitraffer im Vorspann. */
export function botSpielt(minuten: number, vorher?: Welt, merken?: (w: Welt) => void, schwere?: Schwere): Botlauf {
  const w = vorher ?? neueWelt();
  if (schwere !== undefined) schwereSetzen(w, schwere);
  const a = ableiten(w, leeresAbgeleitet());
  const zeiten: Botlauf['zeiten'] = [];
  let pleite = 0;
  const [dt, ende] = [0.25, w.zeit + minuten * 60];
  let denken = 0;
  while (w.zeit < ende && !allesGeschafft(w)) {
    takt(w, a, dt);
    bitteTakt(w, dt);
    const e = w.epoche;
    const q = aufgabePruefen(w, a, (k, m) => einlagern(w, 0, k, m));
    if (q) zeiten.push({ minute: w.zeit / 60, titel: q.q.titel, epoche: e });
    if (kasse(w) < 1) pleite += dt;
    if ((denken += dt) < 2.5) continue;
    denken = 0;
    zug(w, a);
    merken?.(w);
  }
  return { w, a, zeiten, pleite };
}

function zug(w: Welt, a: Abgeleitet) {
  const l = w.lager[0]!;
  const e = w.epoche;
  const haeuser = w.bauten.filter((b) => b.art === 'haus');
  const gold = kasse(w);
  // In der Steinzeit zählen freie Hände statt Münzen.
  const plus = e === STEINZEIT ? (w.haende.da - w.haende.will - 2) * 10 : w.einnahmen - w.ausgaben;
  const jetzt = aufgabe(w);
  const regel = (k: Ware, art: 'kauf' | 'verkauf', grenze: number) => { w.regeln[k] = { art, grenze }; };
  regel('werkzeug', zahl(w, 'schmiede') && l.werkzeug > 30 ? 'verkauf' : 'kauf', zahl(w, 'schmiede') && l.werkzeug > 30 ? 36 : 14);
  if (e === STEINZEIT) w.tausch = [{ gibt: l.fell > 16 ? 'fell' : 'fisch', nimmt: l.stein < 12 ? 'stein' : 'holz' }, { gibt: 'korn', nimmt: 'holz' }];
  regel('fisch', 'verkauf', 30);
  if (e < 0) { regel('fell', 'verkauf', 14); regel('krug', 'verkauf', jetzt?.titel === 'Verkauf 8 Krüge' ? 2 : 22); regel('oliven', 'verkauf', 22); regel('korn', 'verkauf', 20); regel('bernstein', 'verkauf', 0); }
  if (w.meiste[0]! > 30) { regel('tuch', 'verkauf', 14); regel('holz', 'verkauf', 48); }
  if (w.gold > 1500 && l.holz < 25) regel('holz', 'kauf', 30);
  if (zahl(w, 'steinbruch')) regel('stein', 'verkauf', 40);
  if (zahl(w, 'ziegelei')) { if (w.gold > 2500 && l.ziegel < 45) regel('ziegel', 'kauf', 45); else regel('ziegel', 'verkauf', 48); }
  if (zahl(w, 'muehle')) regel('brot', 'verkauf', jetzt?.titel === 'Verkauf 8 Brot' ? 4 : 34);
  const knappes = w.gold > 6000;
  for (const [k, n] of [['glas', 25], ['stahl', 25], ['schoko', 25], ['gewuerz', 32], ['plastik', 30], ['technik', 25], ['kristall', 40], ['energie', 30]] as [Ware, number][]) if ((w.gemacht[k] ?? 0) > 0) regel(k, 'verkauf', jetzt?.tafel === 'handel' ? 2 : n);
  if (knappes && jetzt?.tafel !== 'handel') for (const k of ['glas', 'stahl'] as Ware[]) if (l[k] < 15 && (w.gemacht[k] ?? 0) > 0) regel(k, 'kauf', 20);
  if (w.bitte && l[w.bitte.ware] > w.bitte.menge + 6) bitteErfuellen(w);

  // Gefeiert wird, wenn genug übrig ist, und nie zweimal dasselbe hintereinander.
  if (gold > 900 && w.festZeit <= 0 && !w.reif) { const f = festOffen(w).filter((q) => w.festAlt[0] !== q.id && q.gold < gold / 4 && (Object.entries(q.braucht) as [Ware, number][]).every(([k, m]) => l[k] > m + 14)).pop(); if (f) festFeiern(w, f.id); }
  if (w.staunen) staunen(w);
  // Löschen, flicken, Suppe kochen: ein Handgriff je Zug, wie ein Kind, das nebenher noch baut.
  if (w.not && w.not.kommt <= 0) { const id = Object.keys(w.not.brennt)[0]; if (id) loeschen(w, +id); else if (w.not.art !== 'raub' && gold > 900) notHelfen(w); }
  const kaputt = w.bauten.find((b) => b.kaputt); if (kaputt && l.holz > 12) flicken(w, kaputt);
  const leute = haeuser.reduce((s, b) => s + b.leute, 0);
  const ab = (s: Stufe) => haeuser.reduce((n, b) => n + (b.stufe >= s ? STUFEN[b.stufe]!.platz : 0), 0);
  const plan: [Art, number][] = [];
  const muss = (art: Art, soll: number, insel = 0) => { if (zahl(w, art, insel) < soll && freigeschaltet(w, art)) plan.push([art, insel]); };
  const wo = (art: Art) => BAU[art].nurInsel ?? 0;
  // Was die laufende Aufgabe will, kommt zuerst. Ein Kontor steht auf der Insel, um die es gerade geht.
  if (jetzt?.bau && jetzt.bau !== 'weg' && jetzt.bau !== 'haus' && jetzt.bau !== 'kontor' && jetzt.bau !== 'windrad' && !zahl(w, jetzt.bau, wo(jetzt.bau)) && w.lager[wo(jetzt.bau)]) muss(jetzt.bau, 1, wo(jetzt.bau));
  if (haeuser.length < 4) muss('haus', 4);
  muss('holz', 1); muss('fischer', 1); muss('markt', 1);
  if (haeuser.length < 10) muss('haus', 10);
  if (e < 0) { muss('jaeger', 1); muss('steinbruch', 1); muss('werkbank', 1); if (haeuser.length < 14) muss('haus', e === STEINZEIT ? 11 : 14); muss('hof', 1); muss('jaeger', 2); if (jetzt?.tafel || jetzt?.wunder) muss('steinbruch', 2); }
  if (e === -1) { if (w.gemacht.tuch) { muss('lehmgrube', 1); muss('toepferei', 1); muss('olivenhain', 1); } if (w.meiste[1]! > 20) { muss('lehmgrube', 2); muss('olivenhain', 2); } }
  muss('holz', e >= 1 ? 6 : w.meiste[1]! > 30 ? 4 : 2);
  muss('fischer', Math.ceil((ab(0) * 0.1) / 5.4));
  muss('schaefer', 2); muss('weberei', 1);
  muss('steinbruch', e >= 1 ? 2 : 1); muss('kapelle', 1);
  const tuch = Math.ceil((ab(1) * 0.035) / 3.4);
  muss('schaefer', Math.ceil(tuch * 2.4)); muss('weberei', tuch);
  // Fehlt den Leuten etwas auf Dauer, kommt ein Betrieb mehr dazu, wie bei einem Menschen auch.
  const knapp = (k: Ware) => (w.versorgt[0]![k] ?? 0) < 0.85;
  if (ab(1) && knapp('tuch') && w.zeit % 60 < 3) { const s = zahl(w, 'weberei'); if (zahl(w, 'schaefer') < s * 3) muss('schaefer', zahl(w, 'schaefer') + 1); else muss('weberei', s + 1); }
  if (leute > 60) muss('haus', 18);
  muss('lehmgrube', 2); muss('ziegelei', 1); if (e >= 2) { muss('lehmgrube', 4); muss('ziegelei', 2); }
  muss('speicher', 1);
  if (w.schwere && w.meiste[1]! > 12) muss('wachturm', Math.min(5, 1 + w.schwere + e));
  if (ab(2) > 0) { const brot = Math.max(1, Math.ceil((ab(2) * 0.045) / 3.6)); muss('schule', 1); muss('hof', brot * 2); muss('muehle', brot); }
  if (ab(2) && knapp('brot') && zahl(w, 'muehle') && w.zeit % 60 < 3) { const s = zahl(w, 'muehle'); if (zahl(w, 'hof') < s * 3) muss('hof', zahl(w, 'hof') + 1); else muss('muehle', s + 1); }
  if (e >= 1) {
    muss('sandgrube', 2); muss('glashuette', 1); muss('station', 1); muss('kontor', 1, 1);
    if (w.lager[1]) { if (!w.schiffe.length) schiffKaufen(w); muss('mine', 1, 1); muss('schmiede', 1); }
    if (w.schiffe.length && w.lager[0]!.werkzeug > 8) muss('kontor', 1, 2);
    if (w.lager[2]) { if (w.schiffe.length < 2) schiffKaufen(w); muss('kakaogarten', 1, 2); muss('schokohaus', 1); muss('plantage', 1 + (ab(3) > 60 ? 1 : 0), 2); if (ab(3) > 60) muss('kakaogarten', 2, 2); }
    if (ab(3) > 0) muss('theater', 1);
    if (ab(3) && knapp('gewuerz') && w.zeit % 60 < 3) muss('plantage', Math.min(5, zahl(w, 'plantage', 2) + 1), 2);
  }
  if (e >= 2) {
    muss('kohlemine', 1); muss('mine', 2, 1); muss('stahlwerk', 1); if (w.schiffe.length < 3) schiffKaufen(w);
    muss('markt', e >= 4 ? 3 : 2); if (zahl(w, 'dampfwerk')) muss('kohlemine', 1 + zahl(w, 'dampfwerk'));
    if (w.strom.will > w.strom.da * 0.95) { if (e === 2) { if (zahl(w, 'kohlemine') >= 2) muss('dampfwerk', zahl(w, 'dampfwerk') + 1); } else { muss('solarpark', Math.min(4, zahl(w, 'solarpark') + 1)); muss('windrad', Math.min(24, zahl(w, 'windrad') + 1)); } }
  }
  if (e >= 3) {
    muss('kupfermine', 1, 1); muss('oelpumpe', 2, 2); muss('raffinerie', 1); muss('technikwerk', 1); muss('garten', 3); if (w.schiffe.length < 4) schiffKaufen(w);
    if (jetzt?.bau === 'windrad') muss('windrad', 3);
    if (jetzt?.titel === 'Saubere Luft') { muss('solarpark', zahl(w, 'solarpark') + 1); muss('windrad', zahl(w, 'windrad') + 1); const sauber = w.bauten.reduce((s, b) => s + (BAU[b.art].strom && b.art !== 'dampfwerk' ? BAU[b.art].strom! * (a.guete.get(b.id) ?? 1) : 0), 0); if (sauber > w.strom.will + 1) for (const b of w.bauten) if (b.art === 'dampfwerk') b.pause = true; }
    muss('sportpark', 1);
  }
  if (e >= 4) { muss('kristallmine', 1, 2); muss('kraftwerk', 1); if (zahl(w, 'kraftwerk')) { muss('technikwerk', 2); muss('raffinerie', 2); } }
  if (plus < 20 || leute > haeuser.length * 5) muss('haus', 30 + e * 4);
  if (e >= 4 && leute < 465) muss('haus', haeuser.length + 1);

  w.schiffe.forEach((s, i) => {
    const nach = i % 2 && w.lager[2] ? 2 : 1;
    if (!w.lager[nach]) return;
    const da = w.lager[nach]!;
    const zurueck: Ware[] = nach === 1 ? (e >= 3 ? ['erz', 'kupfer'] : ['erz']) : ['gewuerz', 'kakao', ...(e >= 3 ? ['oel'] as Ware[] : []), ...(e >= 4 ? ['kristall'] as Ware[] : [])];
    const hin = (['holz', 'werkzeug', 'ziegel', 'stahl'] as Ware[]).filter((k) => da[k] < 14 && l[k] > 6);
    if (!s.laeuft) linieSetzen(w, s, { nach, hin, zurueck, laeuft: true }); else { s.hin = hin; s.zurueck = zurueck.filter((k) => da[k] > 0 || zurueck.length < 3); }
  });

  // Aufs nächste Kapitel wird gespart, sobald das alte zu Ende ist.
  if (w.reif && gold > 100) epocheStarten(w, a);
  const spart = w.reif;
  // Aufrüsten: zuerst das, was die Aufgabe will, danach alles, solange genug übrig bleibt.
  const alt = w.bauten.filter((b) => veraltet(w, b));
  const will = (b: (typeof alt)[number]) => (jetzt?.alt === 'station' ? b.art === 'station' : jetzt?.alt === 'haus' ? b.art === 'haus' : jetzt?.alt === 'betrieb' ? !!BAU[b.art].arbeit && (BAU[b.art].epoche ?? 0) < e : false);
  for (const b of [...alt.filter(will), ...alt.filter((q) => !will(q))].slice(0, 6)) {
    const p = aufruestPreis(w, b);
    if (!will(b) && (spart || gold < p.gold + (e < 0 ? 300 : 700) || l[NEUSTOFF[e]!] < 14)) continue;
    if (!kosten(w, 0, p.gold + 40, p.braucht)) aufruesten(w, a, b);
  }
  for (const b of w.bauten) if (WUNDER[b.art] && !wunderFertig(b) && !spart) turmLiefern(w, a, b);
  // Unbezahlbares hält nicht alles andere auf.
  const geht = (q: [Art, number]) => { const [art, insel] = q; const von = w.lager[art === 'kontor' ? 0 : insel]; return !!von && (Object.entries(BAU[art].braucht ?? {}) as [Ware, number][]).every(([k, m]) => von[k] >= m); };
  // Fehlt der Aufgabe ein Baustoff, wird er nicht für etwas anderes verbraucht.
  const vorn = plan[0] && jetzt?.bau === plan[0][0] ? (Object.entries(BAU[plan[0][0]].braucht ?? {}) as [Ware, number][]).filter(([k, m]) => l[k] < m).map(([k]) => k) : [];
  const naechster = plan.find((q) => geht(q) && !Object.keys(BAU[q[0]].braucht ?? {}).some((k) => vorn.includes(k as Ware))) ?? null;
  for (const b of haeuser) if (bereit(w, a, b)) {
    const q = STUFEN[b.stufe + 1]!;
    if (spart && l.ziegel < 30 && b.stufe > 0) continue;
    if (w.gold < q.gold! + 120 || l.werkzeug < q.ausbau!.werkzeug! + 3 || (b.stufe === 0 && !zahl(w, 'weberei')) || (b.stufe === 2 && !zahl(w, 'plantage', 2))) continue;
    if (Object.keys(q.ausbau!).some((k) => vorn.includes(k as Ware)) || (b.stufe > 0 && jetzt?.titel.startsWith('Vollende') && l.ziegel < 20)) continue;
    if (!ausbauen(w, a, b)) break;
  }
  if (naechster && !spart && (plus > 0 || BAU[naechster[0]].unterhalt < 13 || gold > 600)) hinstellen(w, a, ...naechster);
  if (w.strom.will && saft(w) < 0.5 && e >= 3) for (const b of w.bauten) if (b.art === 'dampfwerk' && jetzt?.titel !== 'Saubere Luft') b.pause = false;
}
export const wieWeit = (w: Welt) => `${w.epoche}.${w.schritt} ${aufgabe(w)?.titel ?? 'fertig'}`;
