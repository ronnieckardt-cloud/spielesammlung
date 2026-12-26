import { rng } from '../core/rng';
import { baeumeNah, dingeNah } from './dinge';
import { amBoden, type Ort } from './orte';
import { bahnRand, grund, imWasser, lokal, nahe, strahl, welt } from './stadt';

/**
 * Verstecken — rein, getestet. Zwei Seiten: Flo **sucht** (Kinder hocken hinter Kisten und Ecken, später auch als Busch oder Tonne verkleidet), oder er
 * **versteckt sich** vor Suchern, die nur sehen, was vor ihnen liegt. Gegen Freunde gilt dieselbe Suche, nur hat ein Mensch das Versteck gewählt.
 *
 * Verkleidete stehen zwischen lauter echten Büschen und Tonnen. Wer genau hinsieht, erkennt sie: Alle paar Sekunden wackeln sie.
 */
export type TarnId = 'busch' | 'kiste' | 'tonne' | 'fass' | 'kuebel' | 'schnee' | 'kegel' | 'goethe';
export const TARNUNGEN: Readonly<Record<TarnId, { name: string; preis: number }>> = {
  busch: { name: 'Busch', preis: 0 }, kiste: { name: 'Holzkiste', preis: 0 }, tonne: { name: 'Mülltonne', preis: 80 }, fass: { name: 'Fass', preis: 80 },
  kegel: { name: 'Verkehrshütchen', preis: 120 }, kuebel: { name: 'Blumenkübel', preis: 150 }, schnee: { name: 'Schneemann', preis: 250 }, goethe: { name: 'Goethe aus Gips', preis: 400 },
};
export const TARN_IDS = Object.keys(TARNUNGEN) as TarnId[];
export type RevierId = 'markt' | 'herder' | 'theater' | 'schloss' | 'frauenplan';
export type Revier = { id: RevierId; name: string; x: number; z: number; r: number };
export const VERSTECKREVIERE: readonly Revier[] = [
  { id: 'markt', name: 'Markt', x: 4, z: 6, r: 44 }, { id: 'herder', name: 'Herderplatz', x: -70, z: -160, r: 46 }, { id: 'theater', name: 'Theaterplatz', x: -268, z: 4, r: 46 },
  { id: 'schloss', name: 'Platz der Demokratie', x: 82, z: 48, r: 46 }, { id: 'frauenplan', name: 'Frauenplan', x: -35, z: 190, r: 44 },
];
export const revier = (id: RevierId): Revier => VERSTECKREVIERE.find((q) => q.id === id) ?? VERSTECKREVIERE[0]!;

export type Versteckt = Ort & { blick: number; tarnung: TarnId | null };
export type Spielart = { revier: RevierId; saat: number } & (
  | { art: 'suchen'; dauer: number; anzahl: number; tarnen: number; rennt: boolean; /** Gegen Freunde: Genau hier hockt jemand. */ feste?: readonly Versteckt[] }
  | { art: 'verstecken'; dauer: number; sucher: number; tempo: number; sicht: number }
  | { art: 'platz'; dauer: number });
export type Versteckspiel = { id: string; name: string; text: string; schwer: 1 | 2 | 3; spiel: Spielart };
export const VERSTECKSPIELE: readonly Versteckspiel[] = [
  { id: 'j-such1', name: 'Du suchst: drei Kinder', text: 'Leicht. Am Markt, sie hocken hinter Kisten und Ecken', schwer: 1, spiel: { art: 'suchen', revier: 'markt', saat: 3, dauer: 120, anzahl: 3, tarnen: 0, rennt: false } },
  { id: 'j-such2', name: 'Du suchst: fünf, und sie rennen weg', text: 'Mittel. Am Herderplatz, zwei sind verkleidet', schwer: 2, spiel: { art: 'suchen', revier: 'herder', saat: 8, dauer: 150, anzahl: 5, tarnen: 2, rennt: true } },
  { id: 'j-such3', name: 'Du suchst: sechs Verkleidete', text: 'Schwer. Am Theaterplatz. Welcher Busch ist echt?', schwer: 3, spiel: { art: 'suchen', revier: 'theater', saat: 21, dauer: 150, anzahl: 6, tarnen: 6, rennt: true } },
  { id: 'j-hide1', name: 'Du versteckst dich: zwei Sucher', text: 'Leicht. Eine Minute am Platz der Demokratie', schwer: 1, spiel: { art: 'verstecken', revier: 'schloss', saat: 5, dauer: 60, sucher: 2, tempo: 2.4, sicht: 13 } },
  { id: 'j-hide2', name: 'Du versteckst dich: drei Sucher', text: 'Mittel. Fünfundsiebzig Sekunden am Frauenplan', schwer: 2, spiel: { art: 'verstecken', revier: 'frauenplan', saat: 9, dauer: 75, sucher: 3, tempo: 3, sicht: 15 } },
  { id: 'j-hide3', name: 'Du versteckst dich: vier Sucher', text: 'Schwer. Anderthalb Minuten am Markt, und sie sind schnell', schwer: 3, spiel: { art: 'verstecken', revier: 'markt', saat: 14, dauer: 90, sucher: 4, tempo: 3.5, sicht: 17 } },
];
/** Was zählt: gefundene Kinder oder überstandene Sekunden. */
export const marken = (s: Spielart): readonly [number, number, number] => (s.art === 'suchen' ? (s.anzahl === 3 ? [1, 2, 3] : [Math.ceil(s.anzahl / 2), s.anzahl - 1, s.anzahl]) : s.art === 'verstecken' ? [Math.round(s.dauer * 0.4), Math.round(s.dauer * 0.75), s.dauer] : [1, 1, 1]);
/** Verstecken ist der beste Weg zu Talern: je gefundenem Kind so viel, oder für jede überstandene Sekunde einen. Wer alles schafft, bekommt noch einmal die Hälfte. */
export const versteckLohn = (s: Spielart, punkte: number): number => { const n = s.art === 'suchen' ? punkte * 25 : s.art === 'verstecken' ? punkte : 0; return Math.round(n * (punkte >= marken(s)[2] ? 1.5 : 1)); };

/** Freier Boden, auf dem man stehen kann: kein Haus, nichts im Weg, keine Fahrbahn, kein Wasser. */
export function freiHier(x: number, z: number, r = 0.55): boolean {
  if (imWasser(x, z) || bahnRand(x, z) < 1.4 || nahe(x, z, r).length) return false;
  const y = grund(x, z);
  if (dingeNah(x, z, r).some((d) => d.y0 < y + 1.9 && d.y1 > y + 0.15) || baeumeNah(x, z, 0).some((b) => Math.hypot(b.x - x, b.z - z) < r + 0.3)) return false;
  return Math.abs(amBoden(x, z).y - y) < 0.3;
}
/** Steht zwischen zwei Augen etwas im Weg: ein Haus, eine Kiste, ein Baumstamm? `hoch` ist, worauf man schaut (hockend wenig, stehend viel). */
export function verdeckt(a: Ort, b: Ort, hoch: number): boolean {
  const [dx, dy, dz] = [b.x - a.x, b.y + hoch - a.y - 1.45, b.z - a.z]; const d = Math.hypot(dx, dy, dz);
  if (d < 0.8) return false;
  if (strahl(a.x, a.y + 1.45, a.z, dx / d, dy / d, dz / d, d - 0.25)) return true;
  for (let s = 0.7; s < d - 0.35; s += 0.35) {
    const [x, y, z] = [a.x + (dx * s) / d, a.y + 1.45 + (dy * s) / d, a.z + (dz * s) / d];
    if (dingeNah(x, z, 0).some((k) => { if (y < k.y0 || y > k.y1) return false; const [lx, lz] = lokal(k, x, z); return Math.abs(lx) < k.b / 2 && Math.abs(lz) < k.t / 2; })) return true;
    if (baeumeNah(x, z, 0).some((t) => Math.hypot(t.x - x, t.z - z) < 0.3 && y < t.y + t.h)) return true;
  }
  return false;
}
/** Geradeaus zu Fuß, ohne irgendwo anzustoßen. */
export function wegFrei(a: { x: number; z: number }, b: { x: number; z: number }): boolean {
  const d = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.ceil(d / 0.8);
  for (let i = 1; i <= n; i++) { const [x, z] = [a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n]; if (nahe(x, z, 0.35).length || imWasser(x, z)) return false; const y = grund(x, z); if (dingeNah(x, z, 0.3).some((k) => k.y0 < y + 1.8 && k.y1 > y + 0.3) || baeumeNah(x, z, 0).some((t) => Math.hypot(t.x - x, t.z - z) < 0.6)) return false; }
  return true;
}
/** Ab hier ist es ein gutes Versteck. */
export const GUT = 7;
type Stelle = Ort & { blick: number; /** Aus wie vielen von zwölf Richtungen einen hier keiner sieht. */ gut: number };
const gemerkt = new Map<RevierId, readonly Stelle[]>();
/** Alle Plätze eines Reviers, einmal gerechnet. */
export function stellen(id: RevierId): readonly Stelle[] {
  let l = gemerkt.get(id);
  if (!l) {
    const q = revier(id); const z = rng(`versteck-${id}`); const neu: Stelle[] = [];
    const orte: [number, number][] = [];
    for (let i = -q.r; i <= q.r; i += 2.6) for (let j = -q.r; j <= q.r; j += 2.6) orte.push([q.x + i + (z.zahl() - 0.5) * 1.8, q.z + j + (z.zahl() - 0.5) * 1.8]);
    // Die besten Verstecke liegen direkt hinter Kisten, Karren und Mauern. Ein grobes Raster trifft sie fast nie.
    for (const d of dingeNah(q.x, q.z, q.r)) { if (d.y1 - d.y0 < 0.7 || d.y1 - d.y0 > 4 || Math.abs(d.y0 - grund(d.x, d.z)) > 0.4) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) orte.push(welt(d, a * (d.b / 2 + 0.62), b * (d.t / 2 + 0.62))); }
    for (const [x, zz] of orte) {
      if (Math.hypot(x - q.x, zz - q.z) > q.r - 2 || !freiHier(x, zz)) continue;
      const o = amBoden(x, zz); let [gut, wx, wz] = [0, 0, 0];
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; const f = { x: x + Math.cos(a) * 9, y: grund(x + Math.cos(a) * 9, zz + Math.sin(a) * 9), z: zz + Math.sin(a) * 9 }; if (nahe(f.x, f.z, 0).length || verdeckt(f, o, 0.55)) { gut++; wx += Math.cos(a); wz += Math.sin(a); } }
      // Man hockt mit dem Gesicht zu dem, was einen verdeckt.
      neu.push({ ...o, gut, blick: Math.atan2(wz, wx) });
    }
    gemerkt.set(id, (l = neu));
  }
  return l;
}
/** Zieht `n` Plätze, die mindestens `luft` auseinanderliegen. */
function ziehen(l: readonly Stelle[], n: number, luft: number, z: ReturnType<typeof rng>, belegt: readonly { x: number; z: number }[] = []): Stelle[] {
  const rest = [...l]; const da: Stelle[] = [];
  while (rest.length && da.length < n) { const q = rest.splice(Math.floor(z.zahl() * rest.length), 1)[0]!; if ([...da, ...belegt].every((w) => Math.hypot(w.x - q.x, w.z - q.z) > luft)) da.push(q); }
  return da;
}

export type Kind = Versteckt & { nr: number; gefunden: boolean; /** Rennt gerade zu einem neuen Versteck. */ rennt: Ort | null; schonGerannt: boolean; /** Zuckt noch so lange. */ wackelt: number };
export type Attrappe = Ort & { blick: number; tarnung: TarnId; wackelt: number; geklopft: boolean };
export type Sucher = Ort & { nr: number; blick: number; ziel: Ort | null; wartet: number; geht: boolean; /** Sieht Flo gerade. */ sieht: boolean; dreh: number };
export type VersteckEreignis = { was: 'los' | 'gefunden' | 'rennt' | 'kichert' | 'leer' | 'gesehen' | 'erwischt' | 'raus' | 'dach' | 'aus'; x: number; y: number; z: number; nr?: number };
export type Versteck = { phase: 'zaehlen' | 'laeuft' | 'aus'; uhr: number; kinder: Kind[]; attrappen: Attrappe[]; sucher: Sucher[]; /** 0 bis 1: Bei 1 haben sie ihn. */ entdeckt: number; war: boolean; erwischt: boolean; kichern: number; /** Als was Flo verkleidet ist. */ tarnung: TarnId | null; /** Steht so lange still. */ still: number; /** Woran er gerade klopfen kann: Nummer der Attrappe, oder ab 100 die eines Verkleideten. */ vor: number | null; punkte: number; strafe: number; nr: number };
export const ZAEHLT = { suchen: 5, verstecken: 18, platz: 0 } as const;
const [GREIF, KLOPF] = [2, 2.3];

export function versteckAnfang(s: Spielart): Versteck {
  const z = rng(`versteck-${s.revier}-${s.saat}`); const q = revier(s.revier); const alle = stellen(s.revier);
  const mitte = alle.filter((w) => Math.hypot(w.x - q.x, w.z - q.z) > 9);
  const feste = s.art === 'suchen' ? s.feste : undefined;
  const tarn = (i: number) => TARN_IDS.filter((t) => t !== 'schnee' && t !== 'goethe')[i % (TARN_IDS.length - 2)]!;
  const ecken = s.art === 'suchen' && !feste ? ziehen(mitte.filter((w) => w.gut >= GUT), s.anzahl - s.tarnen, 9, z) : [];
  // Verkleidete stehen mittendrin: Dort fällt ein Busch mehr nicht auf, und man kann sie überhaupt vergleichen.
  const offen = s.art === 'suchen' && !feste ? ziehen(mitte.filter((w) => w.gut < GUT), s.tarnen, 9, z, ecken) : [];
  const kinder: Kind[] = (feste ?? [...ecken.map((w) => ({ ...w, tarnung: null })), ...offen.map((w, i) => ({ ...w, tarnung: tarn(i) }))]).map((w, nr) => ({ x: w.x, y: w.y, z: w.z, blick: w.blick, tarnung: w.tarnung, nr, gefunden: false, rennt: null, schonGerannt: false, wackelt: 0 }));
  const n = feste ? 16 : s.art === 'suchen' ? s.tarnen * 3 : s.art === 'verstecken' ? 14 : 16;
  // Von der Sorte, als die sich ein Freund verkleidet hat, stehen immer einige herum.
  const sorten: TarnId[] = feste ? [...feste.flatMap((w) => (w.tarnung ? [w.tarnung, w.tarnung, w.tarnung, w.tarnung] : [])), ...TARN_IDS] : TARN_IDS.filter((t) => t !== 'schnee' && t !== 'goethe');
  const attrappen = ziehen(mitte, n, 5, z, kinder).map((w, i): Attrappe => ({ x: w.x, y: w.y, z: w.z, blick: z.zahl() * 6.28, tarnung: sorten[i % sorten.length]!, wackelt: 0, geklopft: false }));
  const m = [...alle].sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z));
  const sucher = s.art === 'verstecken' ? ziehen(m.slice(0, 14), s.sucher, 1.3, z).map((w, nr): Sucher => ({ x: w.x, y: w.y, z: w.z, nr, blick: Math.atan2(q.z - w.z, q.x - w.x), ziel: null, wartet: 0.3 * nr, geht: false, sieht: false, dreh: 0 })) : [];
  return { phase: s.art === 'platz' ? 'laeuft' : 'zaehlen', uhr: 0, kinder, attrappen, sucher, entdeckt: 0, war: false, erwischt: false, kichern: 7, tarnung: null, still: 0, vor: null, punkte: 0, strafe: 0, nr: 1 };
}
/** Wo Flo beginnt: mitten im Revier, auf freiem Boden. */
export function versteckStart(id: RevierId): Ort { const q = revier(id); const l = stellen(id).filter((w) => w.gut < 6); const w = [...(l.length ? l : stellen(id))].sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]!; return { x: w.x, y: w.y, z: w.z }; }
type Flo = Ort & { vx: number; vz: number; modus: string };
export type VersteckEingabe = { klopfen: boolean; /** Verkleiden oder wieder auftauchen. */ tarnen?: TarnId | null };
export const restzeit = (v: Versteck, s: Spielart) => Math.max(0, v.phase === 'zaehlen' ? ZAEHLT[s.art] - v.uhr : s.dauer - v.uhr - v.strafe);

export function versteckTakt(alt: Versteck, s: Spielart, h: Flo, e: VersteckEingabe, dt: number): { v: Versteck; ereignisse: VersteckEreignis[] } {
  const v: Versteck = { ...alt, uhr: alt.uhr + dt, kinder: alt.kinder.map((k) => ({ ...k, wackelt: Math.max(0, k.wackelt - dt) })), attrappen: alt.attrappen.map((k) => ({ ...k, wackelt: Math.max(0, k.wackelt - dt) })), sucher: alt.sucher.map((k) => ({ ...k })) };
  const er: VersteckEreignis[] = []; const q = revier(s.revier);
  const melde = (was: VersteckEreignis['was'], o: Ort, nr?: number) => er.push({ was, x: o.x, y: o.y, z: o.z, ...(nr !== undefined ? { nr } : {}) });
  if (v.phase === 'aus') return { v, ereignisse: er };
  const tempo = Math.hypot(h.vx, h.vz);
  v.still = tempo < 0.6 && h.modus === 'boden' ? v.still + dt : 0;
  if (e.tarnen !== undefined) v.tarnung = e.tarnen;
  // Als Busch auf ein Dach zu klettern sähe albern aus: In der Luft und an der Wand fällt die Verkleidung ab.
  if (v.tarnung && h.modus !== 'boden') v.tarnung = null;
  if (v.phase === 'zaehlen' && v.uhr >= ZAEHLT[s.art]) { v.phase = 'laeuft'; v.uhr = 0; melde('los', h); }
  const laeuft = v.phase === 'laeuft';

  if (s.art === 'suchen' && laeuft) {
    v.vor = null; let naechste: number = KLOPF;
    v.attrappen.forEach((k, i) => { const d = Math.hypot(k.x - h.x, k.z - h.z); if (!k.geklopft && d < naechste && Math.abs(k.y - h.y) < 1.6) { naechste = d; v.vor = i; } });
    v.kinder.forEach((k) => { const d = Math.hypot(k.x - h.x, k.z - h.z); if (!k.gefunden && k.tarnung && d < naechste && Math.abs(k.y - h.y) < 1.6) { naechste = d; v.vor = 100 + k.nr; } });
    const finden = (k: Kind) => { k.gefunden = true; k.tarnung = null; k.rennt = null; v.punkte += 1; melde('gefunden', k, k.nr); };
    if (e.klopfen && v.vor !== null) { if (v.vor >= 100) finden(v.kinder[v.vor - 100]!); else { const a = v.attrappen[v.vor]!; a.geklopft = true; a.wackelt = 0.6; v.strafe += 6; melde('leer', a); } v.vor = null; }
    for (const k of v.kinder) {
      if (k.gefunden) continue;
      const d = Math.hypot(k.x - h.x, k.z - h.z);
      if (k.rennt) {
        const w = Math.hypot(k.rennt.x - k.x, k.rennt.z - k.z); const m = Math.min(w, 5.3 * dt);
        if (w > 0.05) { k.blick = Math.atan2(k.rennt.z - k.z, k.rennt.x - k.x); k.x += ((k.rennt.x - k.x) / w) * m; k.z += ((k.rennt.z - k.z) / w) * m; k.y = amBoden(k.x, k.z).y; }
        if (w - m < 0.1) k.rennt = null;
      } else if (!k.tarnung && s.rennt && !k.schonGerannt && !s.feste && d < 6.5 && d > GREIF && Math.abs(k.y - h.y) < 2.5 && !verdeckt(h, k, 0.7)) {
        // Einmal reißt jeder aus, sobald er gesehen wird. Weit weg von Flo, und nur dorthin, wo der Weg frei ist.
        k.schonGerannt = true; const l = stellen(s.revier).filter((w) => { const a = Math.hypot(w.x - k.x, w.z - k.z); return a > 9 && a < 26 && w.gut >= 5 && Math.hypot(w.x - h.x, w.z - h.z) > d + 5; }).sort((a, b) => b.gut - a.gut);
        const ziel = l.find((w) => wegFrei(k, w)); if (ziel) { k.rennt = { x: ziel.x, y: ziel.y, z: ziel.z }; melde('rennt', k, k.nr); }
      }
      if (!k.tarnung && d < GREIF && Math.abs(k.y - h.y) < 2) finden(k);
    }
    v.kichern -= dt;
    const offen = v.kinder.filter((k) => !k.gefunden && !k.rennt);
    if (v.kichern <= 0 && offen.length) { v.nr += 1; const k = [...offen].sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[v.nr % Math.min(2, offen.length)]!; v.kichern = s.feste ? 13 : 9; k.wackelt = 1.1; melde('kichert', k, k.nr); }
    if (v.punkte >= v.kinder.length || restzeit(v, s) <= 0) { v.phase = 'aus'; melde('aus', h); }
  }

  if (s.art === 'verstecken') {
    v.punkte = laeuft ? Math.min(s.dauer, v.uhr) : 0;
    const grundHoehe = grund(h.x, h.z); const oben = h.y > grundHoehe + 2.1; const weg = Math.hypot(h.x - q.x, h.z - q.z) > q.r + 2;
    let sieht = 0;
    for (const k of laeuft ? v.sucher : []) {
      const d = Math.hypot(h.x - k.x, h.z - k.z);
      k.wartet -= dt; k.geht = false;
      if (k.ziel) {
        const w = Math.hypot(k.ziel.x - k.x, k.ziel.z - k.z); const m = Math.min(w, (k.sieht ? 1.5 : 1) * s.tempo * dt);
        const zu = Math.atan2(k.ziel.z - k.z, k.ziel.x - k.x); const a = Math.atan2(Math.sin(zu - k.blick), Math.cos(zu - k.blick)); k.blick += Math.max(-5 * dt, Math.min(5 * dt, a));
        if (w > 0.05 && Math.abs(a) < 0.9) { k.x += ((k.ziel.x - k.x) / w) * m; k.z += ((k.ziel.z - k.z) / w) * m; k.y = amBoden(k.x, k.z).y; k.geht = true; }
        if (w < 0.25) { k.ziel = null; k.wartet = 1.1 + ((k.nr * 7 + v.nr * 3) % 10) / 9; k.dreh = v.nr % 2 ? 1 : -1; }
      } else if (k.wartet > 0) k.blick += k.dreh * 1.5 * dt;
      else {
        // Reihum neue Ecken, mal weit, mal nah. Ab und zu sieht sich einer etwas Verkleidetes aus der Nähe an, auch wenn es Flo ist.
        v.nr += 1; const z = rng(`sucher-${s.saat}-${k.nr}-${v.nr}`); const verdacht = z.zahl() < 0.3;
        const kandidaten: Ort[] = verdacht ? [...v.attrappen, ...(v.tarnung ? [h] : [])].filter((o) => { const w = Math.hypot(o.x - k.x, o.z - k.z); return w > 3 && w < 24; }) : [];
        const l = stellen(s.revier);
        for (let i = 0; i < 14 && !k.ziel; i++) { const o = i < 4 && kandidaten.length ? kandidaten[Math.floor(z.zahl() * kandidaten.length)]! : l[Math.floor(z.zahl() * l.length)]!; const w = Math.hypot(o.x - k.x, o.z - k.z); if (w < 5 || w > 26) continue; const kurz = i < 4 && kandidaten.length ? Math.max(0, 1 - 1.7 / w) : 1; const p = { x: k.x + (o.x - k.x) * kurz, y: 0, z: k.z + (o.z - k.z) * kurz }; if (wegFrei(k, p)) k.ziel = p; }
        if (!k.ziel) k.wartet = 0.4;
      }
      const hin = Math.atan2(h.z - k.z, h.x - k.x); const a = Math.abs(Math.atan2(Math.sin(hin - k.blick), Math.cos(hin - k.blick)));
      // Wer rennt, ist weit zu sehen und in der Nähe zu hören. Wer still hockt, fällt weniger auf. Ein Busch, der sich nicht rührt, fast gar nicht.
      const ruht = v.still > 0.4; const reich = ruht ? (v.tarnung ? 3.1 : s.sicht * 0.72) : s.sicht;
      k.sieht = d < reich && a < 0.62 && Math.abs(h.y - k.y) < 5 && !verdeckt(k, h, ruht ? (v.tarnung ? 0.8 : 0.6) : 1.2);
      if (!k.sieht && !ruht && tempo > 5 && d < 8 && k.ziel === null) { const b = Math.atan2(Math.sin(hin - k.blick), Math.cos(hin - k.blick)); k.blick += Math.max(-4 * dt, Math.min(4 * dt, b)); }
      if (k.sieht) { sieht = Math.max(sieht, 1.5 - d / reich); if (d > 2) k.ziel = null; k.blick = hin; }
    }
    if (laeuft && (oben || weg)) { sieht = Math.max(sieht, 0.55); }
    v.entdeckt = Math.max(0, Math.min(1, v.entdeckt + (sieht > 0 ? sieht * dt * 0.95 : -dt * 0.4)));
    if (sieht > 0 && !v.war) melde(oben ? 'dach' : weg ? 'raus' : 'gesehen', h);
    v.war = sieht > 0 || (v.war && v.entdeckt > 0.05);
    if (v.entdeckt >= 1) { v.phase = 'aus'; v.erwischt = true; melde('erwischt', h); }
    else if (laeuft && v.uhr >= s.dauer) { v.phase = 'aus'; v.punkte = s.dauer; melde('aus', h); }
  }
  if (s.art === 'platz' && restzeit(v, s) <= 0) { v.phase = 'aus'; melde('aus', h); }
  return { v, ereignisse: er };
}
/** Darf man sich hier verstecken, damit ein Freund sucht? Überall, wo man stehen kann, auch auf Dächern, nur nicht außerhalb. */
export function platzGeht(id: RevierId, h: Flo): string | null {
  const q = revier(id);
  if (h.modus !== 'boden' || Math.hypot(h.vx, h.vz) > 0.8) return 'Bleib erst stehen';
  if (Math.hypot(h.x - q.x, h.z - q.z) > q.r) return 'Zu weit weg';
  // Dort fängt gleich der andere an zu suchen.
  const a = versteckStart(id); if (Math.hypot(h.x - a.x, h.z - a.z) < 7) return 'Hier fängt der andere an. Geh weiter weg';
  return bahnRand(h.x, h.z) < 0.4 && h.y < grund(h.x, h.z) + 1 ? 'Nicht auf der Straße' : null;
}
/** Wo es kichert, in Worten: So findet man es auch, ohne etwas zu hören. */
export function wohinKichern(h: Ort, k: Ort, gier: number): string {
  const w = Math.atan2(k.z - h.z, k.x - h.x) - gier; const a = Math.atan2(Math.sin(w), Math.cos(w)); const d = Math.hypot(k.x - h.x, k.z - h.z);
  return `${Math.abs(a) < 0.6 ? 'vor dir' : Math.abs(a) > 2.4 ? 'hinter dir' : a > 0 ? 'rechts' : 'links'}${d < 9 ? ', ganz nah' : `, ${Math.round(d / 5) * 5} Meter`}${k.y > h.y + 3 ? ', oben' : k.y < h.y - 3 ? ', unten' : ''}`;
}
/** Die Zeit ist um, und da, wo er gerade ist, geht es nicht: das nächste gute Versteck in der Nähe. */
export function notplatz(id: RevierId, h: { x: number; z: number }): Ort { const a = versteckStart(id); const w = stellen(id).filter((q) => q.gut >= GUT && Math.hypot(q.x - a.x, q.z - a.z) > 9).sort((p, q) => Math.hypot(p.x - h.x, p.z - h.z) - Math.hypot(q.x - h.x, q.z - h.z))[0]!; return { x: w.x, y: w.y, z: w.z }; }
