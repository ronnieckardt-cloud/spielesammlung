import { INSELN, N } from './karte';
import { MAX_TAUSCH, ableiten, leeresAbgeleitet, neueWelt, type Bau, type Welt } from './logik';
import type { Schwere } from './gefahr';
import { SEITE } from './wissen';
import { FEST } from './laune';
import { ERTRAG_MAX, HELFER_MAX } from './nachbarn';
import { kapitelVon, vorspulen } from './aufgaben';
import { BAU, WAREN, WUNDER, stufeAb, type Art, type Epoche, type Lager, type Ware } from './waren';

/** Vom gespeicherten Stand zur Welt und zurück. Der Speicher ist nicht vertrauenswürdig: Was nicht passt, fliegt einzeln heraus, nie der ganze Stand. */
type Kurz = [art: Art, x: number, y: number, stufe: number, leute: number, laune: number, fertig: number, pause: 0 | 1, vorrat: Lager, zeit?: number];
export type Gespeichert = { v: 1; am: number; stadt: number; ersetzt?: number[]; wer?: string; welt: Record<string, unknown>; bauten: Kurz[]; wege: number[] };
const zwei = (n: number) => Math.round(n * 100) / 100;
export function einpacken(w: Welt, am: number): Gespeichert {
  const { bauten, wege, stadt, ersetzt, wer, ...rest } = w;
  return { v: 1, am, stadt, ersetzt, ...(wer ? { wer } : {}), welt: JSON.parse(JSON.stringify(rest)) as Record<string, unknown>, wege: [...wege], bauten: bauten.map((b) => [b.art, b.x, b.y, b.stufe, zwei(b.leute), zwei(b.laune), b.fertig + (b.karre?.ladung ?? 0), b.pause ? 1 : 0, vereint(b), b.zeit]) };
}
/** Was der Karren gerade nach Hause fährt, gilt als angekommen. Sonst verschwände bei jedem Laden ein wenig. */
function vereint(b: Bau): Lager {
  const v: Lager = { ...b.vorrat };
  for (const [k, m] of Object.entries(b.karre?.rein ?? {}) as [Ware, number][]) v[k] = (v[k] ?? 0) + m;
  return v;
}
const z = (v: unknown, min: number, max: number, sonst: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : sonst);
const waren = (v: unknown, max: number): Lager => Object.fromEntries(WAREN.flatMap((k) => { const m = (v as Lager | null)?.[k]; return typeof m === 'number' && Number.isFinite(m) && m > 0 ? [[k, Math.min(max, m)]] : []; }));

export function auspacken(roh: unknown): Welt | null {
  const g = roh as Gespeichert | null;
  if (!g || typeof g !== 'object' || g.v !== 1 || !Array.isArray(g.bauten) || !Array.isArray(g.wege) || !g.welt) return null;
  const q = g.welt as Partial<Welt>;
  const w = neueWelt();
  w.bauten = []; w.naechste = 1;
  w.stadt = z(g.stadt, 0, 1e15, 0);
  w.ersetzt = Array.isArray(g.ersetzt) ? g.ersetzt.filter((i) => typeof i === 'number').slice(0, 20) : [];
  if (typeof g.wer === 'string') w.wer = g.wer;
  // Städte von vor der Steinzeit kennen kein `anfang`: Sie haben 1500 begonnen, und dabei bleibt es.
  w.anfang = q.anfang === -2 ? -2 : 0;
  w.epoche = Math.floor(z(q.epoche, w.anfang, 4, w.anfang)) as Epoche; w.ansicht = Math.floor(z(q.ansicht, w.anfang, w.epoche, w.epoche)) as Epoche;
  const belegt = new Set<number>();
  for (const k of g.bauten) {
    if (!Array.isArray(k)) continue;
    const [art, x, y] = k;
    const bau = Object.hasOwn(BAU, art) ? BAU[art] : null;
    if (!bau || art === 'weg' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x + bau.b > N || y + bau.t > N) continue;
    const felder = Array.from({ length: bau.b * bau.t }, (_, i) => (y + Math.floor(i / bau.b)) * N + x + (i % bau.b));
    if (felder.some((i) => belegt.has(i))) continue;
    felder.forEach((i) => belegt.add(i));
    const insel = INSELN.reduce((b, p, i) => (Math.hypot(x - p.x, y - p.y) / p.r < Math.hypot(x - INSELN[b]!.x, y - INSELN[b]!.y) / INSELN[b]!.r ? i : b), 0);
    const stufe = Math.floor(z(k[3], 0, WUNDER[art]?.length ?? 3, 0));
    const zeitAb = Math.min(w.epoche, Math.max(w.anfang, art === 'haus' ? stufeAb(stufe) : art === 'kontor' ? -2 : bau.epoche ?? 0));
    w.bauten.push({ id: w.naechste++, art, x, y, insel, stufe, leute: z(k[4], 0, 16, 0), laune: z(k[5], 0, 1, 0.5), fertig: z(k[6], 0, 9, 0), pause: k[7] === 1, vorrat: waren(k[8], 60), arbeit: 0, karre: null, wartet: 0, zeit: Math.floor(z(k[9], zeitAb, w.epoche, w.epoche)) as Epoche });
  }
  if (!w.bauten.some((b) => b.art === 'kontor' && b.insel === 0)) return null;
  w.wege = new Set(g.wege.filter((i) => Number.isInteger(i) && i >= 0 && i < N * N && !belegt.has(i)));
  w.lager = INSELN.map((_, i) => (w.bauten.some((b) => b.art === 'kontor' && b.insel === i) ? { ...(Object.fromEntries(WAREN.map((k) => [k, 0])) as Record<Ware, number>), ...waren(q.lager?.[i], 5000) } : null));
  w.versorgt = INSELN.map((_, i) => waren(q.versorgt?.[i], 1));
  w.zeit = z(q.zeit, 0, 1e9, 0); w.gold = z(q.gold, 0, 1e9, 500);
  w.meiste = [0, 1, 2, 3].map((i) => z(q.meiste?.[i], 0, 1e5, 0));
  // Wer mitten in einer Eroberung aufhört, bekommt alles zurück.
  if (q.unterwegs) { w.gold += z(q.unterwegs.gold, 0, 1e5, 0); for (const [k, m] of Object.entries(waren(q.unterwegs.braucht, 200)) as [Ware, number][]) w.lager[0]![k] += m; }
  w.verkauft = z(q.verkauft, 0, 1e9, 0); w.gemacht = waren(q.gemacht, 1e9);
  // siehe oben: Das Zeitalter wird schon für die Häuser gebraucht.
  w.verkauftJe = waren(q.verkauftJe, 1e9);
  w.vorMuenzen = z(q.vorMuenzen, 0, 1e9, 0);
  w.tausch = (Array.isArray(q.tausch) ? q.tausch : []).filter((t) => t && WAREN.includes(t.gibt) && WAREN.includes(t.nimmt)).slice(0, MAX_TAUSCH).map((t) => ({ gibt: t.gibt, nimmt: t.nimmt }));
  w.fertig = q.fertig === true; w.hilfeZeit = z(q.hilfeZeit, 0, 300, 0); w.treibZeit = z(q.treibZeit, 1, 80, 50);
  w.haendler = { zeit: z(q.haendler?.zeit, 1, 90, 40), da: false, geschaeft: [] };
  for (const k of WAREN) { const r = q.regeln?.[k]; if (r && (r.art === 'kauf' || r.art === 'verkauf')) w.regeln[k] = { art: r.art, grenze: z(r.grenze, 0, 500, 20) }; }
  const liste = (v: unknown) => (Array.isArray(v) ? v.filter((k): k is Ware => WAREN.includes(k as Ware)) : []);
  w.schiffe = (Array.isArray(q.schiffe) ? q.schiffe : []).slice(0, 4).map((s) => ({ name: String(s.name ?? 'Schiff').slice(0, 20), von: 0, nach: Math.floor(z(s.nach, -1, INSELN.length - 1, -1)), hin: liste(s.hin), zurueck: liste(s.zurueck), ladung: waren(s.ladung, 60), weit: z(s.weit, 0, 500, 0), heim: s.heim === true, liegt: z(s.liegt, 0, 10, 0), laeuft: s.laeuft === true }));
  w.bitteZeit = z(q.bitteZeit, 0, 400, 120); w.bitteNr = Math.floor(z(q.bitteNr, 0, 1e6, 0));
  // Wer seine Stadt vor den Schwierigkeiten begonnen hat, soll nicht plötzlich überfallen werden. Umstellen kann man jederzeit.
  w.moral = z(q.moral, 0, 100, 55); w.freude = z(q.freude, 0, 34, 0); w.freudeVon = typeof q.freudeVon === 'string' ? q.freudeVon.slice(0, 40) : '';
  w.festZeit = z(q.festZeit, 0, 400, 0); w.festAlt = Array.isArray(q.festAlt) ? [...new Set(q.festAlt.filter((s): s is string => typeof s === 'string' && FEST.has(s)))] : [];
  w.staunZeit = z(q.staunZeit, 5, 400, 150); w.staunNr = Math.floor(z(q.staunNr, 0, 1e6, 0));
  w.freunde = Array.isArray(q.freunde) ? q.freunde.filter((s): s is string => typeof s === 'string' && s.length <= 24).slice(0, HELFER_MAX) : [];
  w.besetzt = (Array.isArray(q.besetzt) ? q.besetzt : []).filter((s) => s && typeof s.von === 'string' && Number.isInteger(s.insel) && w.lager[s.insel]).slice(0, INSELN.length).map((s) => ({ insel: s.insel, von: s.von.slice(0, 24), wache: Math.floor(z(s.wache, 2, 20, 6)), versuche: Math.floor(z(s.versuche, 0, 20, 0)), frei: s.frei === true }));
  w.tribut = (Array.isArray(q.tribut) ? q.tribut : []).filter((s) => s && typeof s.name === 'string' && Number.isInteger(s.insel) && !!INSELN[s.insel]).slice(0, 40).map((s) => ({ name: s.name.slice(0, 24), insel: s.insel, gold: z(s.gold, 0, ERTRAG_MAX.gold, 0), waren: waren(s.waren, ERTRAG_MAX.ware) }));
  w.schwere = Math.floor(z(q.schwere, 0, 2, 0)) as Schwere;
  for (const k of WAREN) { const m = z((q.markt as Partial<Record<string, number>> | undefined)?.[k], 0.6, 1.5, 1); if (m !== 1) w.markt[k] = m; }
  const seiten = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && SEITE.has(s)))] : []);
  w.buch = seiten(q.buch); w.gewusst = seiten(q.gewusst).filter((s) => w.buch.includes(s));
  w.notZeit = Math.max(60, z(q.notZeit, 0, 2000, 300)); w.notNr = Math.floor(z(q.notNr, 0, 1e6, 0)); w.raubNr = Math.floor(z(q.raubNr, 0, 1e6, 0));
  // Städte von vor den Kapiteln kennen kein `schritt`: Was längst dasteht, gilt als geschafft.
  if (typeof q.schritt === 'number') { w.schritt = Math.floor(z(q.schritt, 0, kapitelVon(w).aufgaben.length, 0)); w.reif = w.schritt >= kapitelVon(w).aufgaben.length; }
  else { const a = ableiten(w, leeresAbgeleitet()); vorspulen(w, a); }
  return w;
}
