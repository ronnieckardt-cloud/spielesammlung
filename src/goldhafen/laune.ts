import { besatzer, einwohner, geldWeg, kosten, saft, wuensche, wunderFertig, type Abgeleitet, type Welt } from './logik';
import { INSELN, KARTE, N, drin, nr } from './karte';
import { BAU, nameVon, type Art, type Epoche, type Lager, type Ware } from './waren';

/**
 * Die Laune der ganzen Stadt, Feste und kleine Wunder — rein.
 *
 * Gute Laune macht alles ein wenig schneller, und wer seine Stadt mag, hilft gegen Räuber mit. Schlechte Laune bremst nur sanft: Eine Stadt, der es schlecht geht, noch weiter
 * herunterzuziehen, wäre eine Sackgasse. Alles Schöne, was gerade passiert ist, landet in einem Topf (`freude`), der langsam leer wird.
 */
export type Fest = { id: string; name: string; ab: Epoche; /** Danach feiert man es nicht mehr, weil es die Zutaten nicht mehr gibt. */ bis?: Epoche; sagt: string; gold: number; braucht: Lager };
export const FESTE: readonly Fest[] = [
  { id: 'sonnwend', name: 'Sonnwendfeuer', ab: -2, sagt: 'Am längsten Tag des Jahres brennt das Feuer, bis die Sonne wieder aufgeht.', gold: 30, braucht: { holz: 10, fisch: 8 } },
  { id: 'trommeln', name: 'Trommelnacht', ab: -2, bis: -1, sagt: 'Aus Fell und Holz werden Trommeln, und alle stampfen im Takt.', gold: 20, braucht: { fell: 5, holz: 4 } },
  { id: 'kornfest', name: 'Fest des ersten Korns', ab: -2, bis: -1, sagt: 'Auf heißen Steinen backen Fladen, für jeden einer.', gold: 20, braucht: { korn: 8 } },
  { id: 'lampenfest', name: 'Fest der Öllampen', ab: -1, bis: -1, sagt: 'In jeder Straße flackern kleine Lampen aus Ton.', gold: 60, braucht: { krug: 5, oliven: 6 } },
  { id: 'wettspiele', name: 'Wettspiele', ab: -1, bis: -1, sagt: 'Laufen, Springen, Speerwurf. Wer gewinnt, bekommt einen Kranz aus Olivenzweigen.', gold: 90, braucht: { oliven: 8, tuch: 3 } },
  { id: 'fischfest', name: 'Fischerfest', ab: 0, sagt: 'Gebratener Fisch am Hafen, und die Netze werden mit Bändern geschmückt.', gold: 40, braucht: { fisch: 14 } },
  { id: 'maitanz', name: 'Maitanz', ab: 0, sagt: 'Ein hoher Baum mit bunten Bändern, und alle tanzen darum herum.', gold: 80, braucht: { holz: 10, tuch: 4 } },
  { id: 'erntedank', name: 'Erntedank', ab: 0, sagt: 'Kornkränze an jeder Tür und frisches Brot für alle.', gold: 60, braucht: { korn: 6, brot: 6 } },
  { id: 'drachen', name: 'Drachensteigen', ab: 1, sagt: 'Der Himmel hängt voller Drachen aus Tuch und dünnem Holz.', gold: 120, braucht: { tuch: 6, holz: 8 } },
  { id: 'maskenball', name: 'Maskenball', ab: 1, sagt: 'Goldene Masken, Geigen und heiße Schokolade bis spät in die Nacht.', gold: 220, braucht: { tuch: 6, schoko: 5 } },
  { id: 'lichterfest', name: 'Lichterfest', ab: 2, sagt: 'Zum ersten Mal leuchten tausend bunte Glühlampen auf einmal.', gold: 320, braucht: { glas: 10 } },
  { id: 'jahrmarkt', name: 'Jahrmarkt', ab: 2, sagt: 'Karussells, Zuckerbuden und eine Kapelle auf dem Marktplatz.', gold: 300, braucht: { holz: 12, schoko: 6 } },
  { id: 'konzert', name: 'Großes Konzert', ab: 3, sagt: 'Eine riesige Bühne, und die ganze Stadt singt mit.', gold: 650, braucht: { technik: 4 } },
  { id: 'sportfest', name: 'Sportfest', ab: 3, sagt: 'Staffellauf quer durch die Stadt, danach Brote für alle.', gold: 450, braucht: { brot: 14, plastik: 5 } },
  { id: 'sternenfest', name: 'Sternenfest', ab: 4, sagt: 'Für eine Nacht holen wir uns ein Stück Sternenhimmel auf den Platz.', gold: 900, braucht: { energie: 3 } },
  { id: 'drohnen', name: 'Drohnenballett', ab: 4, sagt: 'Hundert leuchtende Drohnen malen Bilder in die Luft.', gold: 850, braucht: { technik: 6 } },
];
export const FEST = new Map(FESTE.map((f) => [f.id, f]));
export const FEST_DAUER = 75;
export const FEST_PAUSE = 200;
export const FEST_LEUTE = 30;

export type StaunArt = 'wal' | 'regenbogen' | 'blueten' | 'gluehen';
/** Kleine Wunder der Natur. Wer hinschaut, freut sich, und nebenbei erfährt man etwas Wahres. */
export const STAUNEN: Record<StaunArt, { ruf: string; jule: string }> = {
  wal: { ruf: 'Ein Wal vor der Küste!', jule: 'Ein Wal! Er ist kein Fisch, sondern atmet Luft wie wir. Darum kommt er immer wieder nach oben und bläst.' },
  regenbogen: { ruf: 'Ein Regenbogen!', jule: 'Den Regenbogen malt die Sonne in die Regentropfen. Er steht immer genau auf der anderen Seite als sie.' },
  blueten: { ruf: 'Blütenregen über der Stadt!', jule: 'Der Wind trägt Blütenblätter durch alle Straßen. So reisen auch die Samen vieler Pflanzen.' },
  gluehen: { ruf: 'Glühwürmchen!', jule: 'Glühwürmchen sind in Wahrheit Käfer. Ihr Licht ist kalt, und sie rufen einander damit.' },
};
const STAUN_FOLGE = Object.keys(STAUNEN) as StaunArt[];
export const STAUN_PAUSE = 340;
export const STAUN_DAUER = 50;
export type Staunen = { art: StaunArt; rest: number; gesehen: boolean };

/** Was jedes fertige Wunderwerk der Stadt für immer schenkt. */
export const WUNDERKRAFT: Partial<Record<Art, string>> = {
  steinkreis: 'Auf allen Feldern wächst mehr',
  gaerten: 'Alle sind ein wenig fröhlicher',
  leuchtturm: 'Schiffe finden schneller heim',
  schloss: 'Die Leute zahlen etwas mehr Steuern',
  riesenrad: 'Ihr könnt öfter Feste feiern',
  fernsehturm: 'Der Händler zahlt bessere Preise',
  sternenlift: 'Liefert Strom für 60 Gebäude',
};
export const hatWunder = (w: Welt, art: Art) => w.bauten.some((b) => b.art === art && wunderFertig(b));

export type Grund = { text: string; wert: number };
/** Woraus sich die Laune gerade zusammensetzt. Die Mitte ist 50. */
export function launeGruende(w: Welt, a: Abgeleitet): Grund[] {
  const r: Grund[] = [];
  const dazu = (text: string, wert: number) => { const q = Math.round(wert); if (q) r.push({ text, wert: q }); };
  const haeuser = w.bauten.filter((b) => b.art === 'haus' && b.leute > 0);
  const alle = haeuser.reduce((s, b) => s + b.leute, 0) || 1;
  const teil = (f: (b: (typeof haeuser)[number]) => number) => haeuser.reduce((s, b) => s + b.leute * f(b), 0) / alle;
  const satt = teil((b) => b.laune);
  dazu(satt >= 0.75 ? 'Alle haben, was sie brauchen' : 'Vielen fehlt etwas', (satt - 0.75) * (satt < 0.75 ? 40 : 48));
  dazu('Blumen, Brunnen und Parks', teil((b) => ((a.schoen.get(b.id) ?? 0) > 0 ? 1 : 0)) * 10);
  dazu('Erfüllte Extrawünsche', teil((b) => { const q = wuensche(w, a, b); return q.length ? q.filter((k) => k.da).length / q.length : 0; }) * 8);
  dazu('Stolz auf die Wunderwerke', Math.min(20, w.bauten.filter((b) => BAU[b.art].wunder && wunderFertig(b)).length * 4));
  dazu('Stolz auf die eroberten Inseln', INSELN.filter((q, i) => q.kraehe && w.lager[i]).length * 3);
  if (hatWunder(w, 'gaerten')) dazu('Ein Spaziergang in den Hängenden Gärten', 5);
  dazu('Rauch über den Häusern', -teil((b) => (a.rauch.has(b.id) ? 1 : 0)) * 10);
  dazu(w.fest ? `${FEST.get(w.fest.id)?.name ?? 'Fest'}: Alle feiern` : `Freude: ${w.freudeVon || 'Schönes erlebt'}`, w.freude);
  if (w.not && w.not.kommt <= 0) dazu('Sorgen in der Not', -12);
  if (besatzer(w, 0)) dazu('Fremde haben die Stadt besetzt', -14);
  dazu('Beschädigte Gebäude', -Math.min(8, w.bauten.filter((b) => b.kaputt).length * 2));
  if (w.strom.will > 0 && saft(w) < 0.7) dazu('Zu wenig Strom', -5);
  return r;
}
export const launeZiel = (w: Welt, a: Abgeleitet) => Math.max(5, Math.min(100, 50 + launeGruende(w, a).reduce((s, q) => s + q.wert, 0)));
export const LAUNEN = ['Grummelig', 'Geht so', 'Zufrieden', 'Fröhlich', 'Begeistert'] as const;
export const launeStufe = (m: number): 0 | 1 | 2 | 3 | 4 => (m < 32 ? 0 : m < 48 ? 1 : m < 66 ? 2 : m < 82 ? 3 : 4);
/** Wie viel schneller oder langsamer die Betriebe dadurch sind. Nach unten höchstens sechs Prozent, auf „Gemütlich“ gar nicht. */
export const launeTempo = (w: Welt) => 1 + Math.max(w.schwere ? -0.06 : 0, ((w.moral - 50) / 50) * 0.15);
/** Ab hier helfen die Leute selbst mit dem Eimer. Je besser gelaunt, desto öfter. */
export const eimerPause = (w: Welt) => (w.moral >= 82 ? 2.2 : w.moral >= 66 ? 3.6 : 0);

/** Freude hat ein Dach: Zehn Feste hintereinander machen niemanden zehnmal so froh. */
export function freuen(w: Welt, wie: number, von: string) { w.freude = Math.min(34, w.freude + wie); w.freudeVon = von; }

export const festOffen = (w: Welt) => FESTE.filter((f) => f.ab <= w.epoche && (f.bis ?? 4) >= w.epoche);
/** Dasselbe Fest gleich noch einmal ist nur halb so schön. */
export const festKraft = (w: Welt, id: string) => { const i = w.festAlt.indexOf(id); return Math.round((i === 0 ? 0.5 : i === 1 ? 0.75 : i > 1 ? 1 : 1.25) * 24); };
export function festHindernis(w: Welt, id: string): { grund: string } | null {
  const f = FEST.get(id);
  if (!f || !festOffen(w).includes(f)) return { grund: 'Das kennt hier noch niemand' };
  if (w.fest) return { grund: 'Es wird schon gefeiert' };
  if (!w.bauten.some((b) => b.art === 'markt')) return { grund: `Dafür fehlt ein Platz in der Mitte: ${nameVon('markt', w.epoche)}` };
  if (einwohner(w) < FEST_LEUTE) return { grund: `Ab ${FEST_LEUTE} Leuten lohnt sich ein Fest` };
  if (w.not) return { grund: 'Erst muss die Not vorbei sein' };
  if (w.festZeit > 0) return { grund: `Alle ruhen sich noch aus: ${Math.ceil(w.festZeit)} s` };
  return kosten(w, 0, f.gold, f.braucht);
}
export function festFeiern(w: Welt, id: string): { grund: string } | null {
  const n = festHindernis(w, id);
  if (n) return n;
  const f = FEST.get(id)!;
  geldWeg(w, f.gold);
  for (const [k, m] of Object.entries(f.braucht) as [Ware, number][]) w.lager[0]![k] -= m;
  freuen(w, festKraft(w, id), f.name);
  w.festAlt = [id, ...w.festAlt.filter((q) => q !== id)].slice(0, FESTE.length);
  w.fest = { id, rest: FEST_DAUER };
  w.festZeit = hatWunder(w, 'riesenrad') ? FEST_PAUSE * 0.6 : FEST_PAUSE;
  return null;
}
/** Hingeschaut: Das zählt nur einmal. */
export function staunen(w: Welt): string | null {
  const q = w.staunen;
  if (!q) return null;
  if (!q.gesehen) { q.gesehen = true; freuen(w, 10, STAUNEN[q.art].ruf.replace('!', '')); }
  return STAUNEN[q.art].jule;
}

export type LauneMeldung = 'festaus' | 'staunen' | null;
export function launeTakt(w: Welt, a: Abgeleitet, dt: number): LauneMeldung {
  // Solange gefeiert wird, hält die Freude an.
  if (!w.fest) w.freude = Math.max(0, w.freude - dt / 11);
  // Wo noch niemand wohnt, kann auch niemand schlecht gelaunt sein.
  if (einwohner(w) > 0) w.moral += (launeZiel(w, a) - w.moral) * Math.min(1, dt / 14);
  w.festZeit = Math.max(0, w.festZeit - (w.fest ? 0 : dt));
  if (w.fest && (w.fest.rest -= dt) <= 0) { w.fest = null; return 'festaus'; }
  if (w.staunen) { if ((w.staunen.rest -= dt) <= 0) w.staunen = null; return null; }
  // Immer nur eins zur Zeit: Während einer Not, eines Fests oder einer Bitte wartet das Wunder.
  if (w.not || w.fest || w.bitte || w.bauten.length < 10) return null;
  if ((w.staunZeit -= dt) > 0) return null;
  w.staunZeit = STAUN_PAUSE;
  w.staunen = { art: STAUN_FOLGE[w.staunNr++ % STAUN_FOLGE.length]!, rest: STAUN_DAUER, gesehen: false };
  return 'staunen';
}

/** Wo die Wale auftauchen: das nächste tiefe Wasser vor dem Heimathafen, weit genug von der Küste. */
export function walOrt(a: Abgeleitet): { x: number; y: number } {
  const h = a.hafen[0] ?? nr(38, 84);
  const [hx, hy] = [h % N, Math.floor(h / N)];
  let best = { x: hx, y: hy + 8, d: 1e9 };
  for (let y = hy - 16; y <= hy + 16; y += 1) for (let x = hx - 16; x <= hx + 16; x += 1) { if (!drin(x, y) || x < 5 || y < 5 || x > N - 6 || y > N - 6 || KARTE.tiefe[nr(x, y)]! > -7) continue; const d = Math.hypot(x - hx, y - hy); if (d < best.d) best = { x, y, d }; }
  return { x: best.x, y: best.y };
}
/** Der Festplatz: ein freies Feld neben dem ersten Markt, zur Not mitten auf der Straße. */
export function festPlatz(w: Welt, a: Abgeleitet): { x: number; y: number } | null {
  const m = w.bauten.find((b) => b.art === 'markt' && b.insel === 0);
  if (!m) return null;
  let best: { x: number; y: number; s: number } | null = null;
  const R = 9;
  for (let y = m.y - R; y < m.y + R + 3; y++) for (let x = m.x - R; x < m.x + R + 3; x++) {
    if (!drin(x, y) || a.belegt[nr(x, y)] || KARTE.tiefe[nr(x, y)]! < 1.5 || KARTE.feld[nr(x, y)] === 'berg') continue;
    // Die Kamera schaut von vorn rechts. Steht dort ein Haus davor, sähe man vom Fest nur die Wimpel.
    let zu = 0;
    for (let k = 1; k <= 4; k++) for (const [u, v] of [[k, k], [k, k + 1], [k - 1, k]] as const) { const o = nr(Math.min(N - 1, x + u), Math.min(N - 1, y + v)); if (a.belegt[o] || KARTE.feld[o] === 'wald') zu += 5 - k; }
    let eng = 0;
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (a.belegt[nr(x + u, y + v)]) eng++;
    const s = Math.hypot(x - m.x - 1, y - m.y - 1) + (w.wege.has(nr(x, y)) ? 4 : 0) + (KARTE.feld[nr(x, y)] === 'wald' ? 3 : 0) + zu * 0.9 + eng * 0.8;
    if (!best || s < best.s) best = { x, y, s };
  }
  return best && { x: best.x + 0.5, y: best.y + 0.5 };
}
