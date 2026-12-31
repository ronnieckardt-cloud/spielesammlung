import type { NotArt } from './gefahr';
import { deckel, type Welt } from './logik';
import { WARE, WAREN, bekannteWaren, type Epoche, type Ware } from './waren';

/**
 * Freunde in derselben Inselwelt — rein. Jeder hat seine eigene Insel, besucht wird die zuletzt gesicherte Stadt. Was man verschickt, geht sofort aus dem eigenen Lager,
 * und der Server liefert jede Sendung genau einmal aus. Freien Text gibt es nirgends.
 */
/** `streit`: Das Bündnis wurde beendet. Erst dann darf man einander angreifen (`fehde.ts`). */
export type Bund = 'bund' | 'gefragt' | 'fragt' | 'streit' | null;
export type Nachbar = { name: string; am: string; epoche: Epoche; leute: number; da: boolean; bund: Bund; /** Wer im Streit Frieden angeboten hat. */ friede: 'ich' | 'er' | null; not: NotArt | null };
export type Angebot = { id: string; name: string; ware: Ware; menge: number; will: Ware; willMenge: number };
export type HafenLage = { nachbarn: Nachbar[]; angebote: Angebot[]; meine: Angebot[] };
export type Sendung = { name: string; art: 'geschenk' | 'tausch' | 'zurueck'; ware: Ware; menge: number };
export const MENGE_MAX = 40;
/** So viele Verbündete schicken bei einem Überfall ein Schiff. */
export const HELFER_MAX = 2;
/** Mehr gibt eine besetzte Insel je Minute nie her. Dieselben Grenzen stehen im Server. */
export const ERTRAG_MAX = { gold: 3000, ware: 60 } as const;

const istWare = (k: unknown): k is Ware => typeof k === 'string' && WAREN.includes(k as Ware);
const text = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length <= 24 ? v : null);
const menge = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= MENGE_MAX ? v : null);
const NOETE: readonly NotArt[] = ['ernte', 'sturm', 'feuer', 'schnupfen', 'strom', 'raub'];
/** Was vom Server kommt, wird Stück für Stück geprüft: Eine kaputte Zeile fällt heraus, die anderen bleiben. */
export function lageLesen(roh: unknown): HafenLage {
  const q = (roh ?? {}) as Record<string, unknown>;
  const liste = (v: unknown) => (Array.isArray(v) ? (v.filter((z) => z && typeof z === 'object') as Record<string, unknown>[]) : []);
  const angebot = (z: Record<string, unknown>): Angebot[] => { const [n, m, wm] = [text(z['name']), menge(z['menge']), menge(z['willMenge'])]; return typeof z['id'] === 'string' && n && m && wm && istWare(z['ware']) && istWare(z['will']) ? [{ id: z['id'], name: n, ware: z['ware'], menge: m, will: z['will'], willMenge: wm }] : []; };
  return {
    nachbarn: liste(q['nachbarn']).flatMap((z) => {
      const n = text(z['name']);
      if (!n) return [];
      const bund = z['bund'];
      return [{ name: n, am: String(z['am'] ?? ''), epoche: Math.max(-2, Math.min(4, Math.floor(Number(z['epoche']) || 0))) as Epoche, leute: Math.max(0, Math.round(Number(z['leute']) || 0)), da: z['da'] === true, bund: bund === 'bund' || bund === 'gefragt' || bund === 'fragt' || bund === 'streit' ? bund : null, friede: z['friede'] === 'ich' || z['friede'] === 'er' ? z['friede'] : null, not: NOETE.find((k) => k === z['not']) ?? null }];
    }),
    angebote: liste(q['angebote']).flatMap(angebot), meine: liste(q['meine']).flatMap(angebot),
  };
}
export const postLesen = (roh: unknown): Sendung[] => (Array.isArray(roh) ? roh : []).flatMap((z: Record<string, unknown> | null) => {
  const [n, m, art] = [text(z?.['name']), menge(z?.['menge']), z?.['art']];
  return z && n && m && istWare(z['ware']) && (art === 'geschenk' || art === 'tausch' || art === 'zurueck') ? [{ name: n, art, ware: z['ware'], menge: m }] : [];
});

/** Verschicken kann man nur, was beide schon kennen: Computer nützen in einem Dorf von 1500 niemandem. */
export const tauschbar = (w: Welt, n: Nachbar) => bekannteWaren(Math.min(w.epoche, n.epoche) as Epoche);
/** Wie viel davon gerade übrig ist. */
export const uebrig = (w: Welt, k: Ware) => Math.min(MENGE_MAX, Math.floor(w.lager[0]![k]));
export function verladen(w: Welt, k: Ware, m: number): boolean {
  if (m < 1 || uebrig(w, k) < m) return false;
  w.lager[0]![k] -= m;
  return true;
}
/** Was ankommt, darf das Lager ausnahmsweise überfüllen: Ein Geschenk, das ins Meer fällt, wäre keins. */
export function ausladen(w: Welt, k: Ware, m: number) { w.lager[0]![k] = Math.min(w.lager[0]![k] + m, Math.max(deckel(w, 0) * 2, w.lager[0]![k])); }
export function sendungText(s: Sendung): string {
  const was = `${s.menge} ${WARE[s.ware].name}`;
  return s.art === 'geschenk' ? `Geschenk von ${s.name}: ${was}` : s.art === 'tausch' ? `Tausch mit ${s.name}: ${was} sind da` : `${s.name} wollte nicht tauschen. ${was} sind wieder im Lager`;
}
/** Wie fair ein Tausch ist, nach den üblichen Preisen. 1 heißt: genau gleich viel wert. */
export const tauschWert = (gibt: Ware, m: number, will: Ware, n: number) => (WARE[will].preis * n) / (WARE[gibt].preis * m);
/** Ein fairer Vorschlag für die andere Seite. */
export const fairFuer = (gibt: Ware, m: number, will: Ware) => Math.max(1, Math.min(MENGE_MAX, Math.round((WARE[gibt].preis * m) / WARE[will].preis)));

/** Womit man einem Freund in seiner Not hilft. */
export const HILFT: Record<NotArt, { ware: Ware; menge: number; sagt: string }> = {
  ernte: { ware: 'korn', menge: 12, sagt: 'Korn würde helfen.' }, sturm: { ware: 'holz', menge: 12, sagt: 'Holz zum Flicken würde helfen.' },
  feuer: { ware: 'holz', menge: 12, sagt: 'Holz zum Reparieren würde helfen.' }, schnupfen: { ware: 'fisch', menge: 12, sagt: 'Fisch für Suppe würde helfen.' },
  strom: { ware: 'werkzeug', menge: 8, sagt: 'Werkzeug würde helfen.' }, raub: { ware: 'holz', menge: 12, sagt: 'Holz für einen Wachturm würde helfen.' },
};
export const verbuendete = (l: HafenLage) => l.nachbarn.filter((n) => n.bund === 'bund').map((n) => n.name).slice(0, HELFER_MAX);
/** Wie lange etwas her ist, in einem kurzen Wort. */
export function herIst(am: string, jetzt: number): string {
  const m = (jetzt - Date.parse(am)) / 60000;
  if (!Number.isFinite(m)) return '';
  return m < 3 ? 'gerade eben' : m < 60 ? `vor ${Math.round(m)} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : m < 2880 ? 'gestern' : `vor ${Math.floor(m / 1440)} Tagen`;
}
