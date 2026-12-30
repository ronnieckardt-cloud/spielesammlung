import { festHindernis, festOffen } from './laune';
import { beduerfnisse, deckel, fleiss, freigeschaltet, liefert, saft, veraltet, type Abgeleitet, type Bau, type Welt } from './logik';
import { ARTEN, BAU, STUFEN, WARE, bedarfVon, gibtGeld, nameVon, wuenscheVon, type Art, type Stufe, type Ware } from './waren';

/** Was je Minute dazukommt und weggeht, gerechnet aus dem, was dasteht. Läuft gerade nichts herein, sieht man es hier zuerst. */
export function bilanz(w: Welt, a: Abgeleitet, insel: number): Partial<Record<Ware, number>> {
  const r: Partial<Record<Ware, number>> = {};
  const dazu = (k: Ware, m: number) => { r[k] = (r[k] ?? 0) + m; };
  for (const b of w.bauten) if (b.insel === insel) {
    const q = BAU[b.art].arbeit;
    if (q && !b.pause && a.tuer.has(b.id)) {
      // Fehlt der Rohstoff, steht der Betrieb: Dann zählt er nicht mit.
      const satt = (Object.entries(q.rein ?? {}) as [Ware, number][]).every(([k, m]) => (b.vorrat[k] ?? 0) >= m || w.lager[insel]![k] >= m);
      const n = satt ? ((a.guete.get(b.id) ?? 1) * fleiss(w, b) * 60) / q.dauer : 0;
      if (q.raus) dazu(q.raus, n);
      for (const [k, m] of Object.entries(q.rein ?? {}) as [Ware, number][]) dazu(k, -n * m);
    }
    if (b.art === 'haus') {
      for (const s of bedarfVon(b.stufe as Stufe, b.zeit)) if ('ware' in s) dazu(s.ware, -b.leute * s.je);
      for (const s of wuenscheVon(b.zeit)) if (s !== 'strom' && 'ware' in s) dazu(s.ware, -b.leute * s.je);
    }
  }
  return r;
}

/** Wer stellt das her? */
export const herstellerVon = (k: Ware): Art | undefined => ARTEN.find((q) => BAU[q].arbeit?.raus === k);
export type Rat = { sagt: string; bau?: Art; haus?: Bau; tafel?: 'handel' | 'schiffe' | 'laune' };
/** Jules Rat: das eine, was der Stadt gerade am meisten fehlt. `null`, wenn alles läuft. */
export function ratschlag(w: Welt, a: Abgeleitet): Rat | null {
  const ab = w.bauten.find((b) => !a.tuer.has(b.id) && !BAU[b.art].ohneWeg);
  if (ab && w.wege.size) return { sagt: `Ein Gebäude hängt an keiner Straße: ${nameVon(ab.art, ab.zeit)}.`, haus: ab };
  const flick = w.bauten.find((b) => b.kaputt);
  if (flick) return { sagt: `Hier muss etwas repariert werden: ${nameVon(flick.art, flick.zeit)}.`, haus: flick };
  if (w.schwere && w.raubNr && freigeschaltet(w, 'wachturm') && !w.bauten.some((b) => b.art === 'wachturm')) return { sagt: 'Die Räuber kommen bestimmt wieder. Ein Wachturm am Hafen spritzt sie von selbst nass.', bau: 'wachturm' };
  const haeuser = w.bauten.filter((b) => b.art === 'haus');
  if (!gibtGeld(w.epoche) && w.haende.da < w.haende.will * 0.92 && haeuser.length > 2) return { sagt: `Jeder Betrieb braucht drei Leute. Zusammen fehlen gerade ${Math.ceil(w.haende.will - w.haende.da)} Hände, darum geht alles langsamer. Bau neue Hütten!`, bau: 'haus' };
  if (gibtGeld(w.epoche) && w.einnahmen < w.ausgaben && w.gold < 400 && haeuser.length > 3) return { sagt: 'Die Stadt gibt mehr aus, als sie einnimmt. Mehr Häuser bringen mehr Steuern, und Betriebe ohne Arbeit dürfen Pause machen.', bau: 'haus' };
  // Was den meisten Leuten fehlt, zuerst.
  const fehlt = new Map<string, { n: number; rat: Rat }>();
  for (const h of haeuser) for (const q of beduerfnisse(w, a, h)) if (q.erfuellt < 0.75) {
    const k = 'ware' in q.bedarf ? q.bedarf.ware : q.bedarf.bau;
    const alt = fehlt.get(k);
    if (alt) { alt.n += h.leute; continue; }
    if ('bau' in q.bedarf) { if (freigeschaltet(w, q.bedarf.bau)) fehlt.set(k, { n: h.leute, rat: { sagt: `Für manche Häuser ist der Weg zu weit: ${nameVon(q.bedarf.bau, w.epoche)}. Bau noch eins in ihre Nähe.`, bau: q.bedarf.bau } }); continue; }
    const wer = herstellerVon(q.bedarf.ware)!;
    if (!freigeschaltet(w, wer)) continue;
    const da = w.bauten.filter((b) => b.art === wer);
    const rein = Object.keys(BAU[wer].arbeit!.rein ?? {}) as Ware[];
    const leer = da.length ? rein.find((r) => w.lager[0]![r] < 1 && da.some((b) => (b.vorrat[r] ?? 0) < 1)) : undefined;
    const bau = leer ? herstellerVon(leer)! : wer;
    fehlt.set(k, { n: h.leute, rat: { sagt: leer ? `${WARE[q.bedarf.ware].name} ist knapp, weil ${WARE[leer].name} fehlt. Bau noch ein Gebäude dafür: ${nameVon(bau, w.epoche)}.` : `${WARE[q.bedarf.ware].name} reicht nicht für alle. Bau noch ein Gebäude dafür: ${nameVon(bau, w.epoche)}.`, bau } });
  }
  const best = [...fehlt.values()].sort((p, q) => q.n - p.n)[0];
  if (best && best.n > 6) return best.rat;
  if (w.strom.will > 0 && saft(w) < 0.95) {
    const steht = w.bauten.find((b) => b.art === 'dampfwerk' && !liefert(a, b) && !b.pause);
    if (steht) return { sagt: 'Dein Kraftwerk steht still, ihm fehlt Kohle.', bau: 'kohlemine' };
    return { sagt: `Der Strom reicht nicht: ${Math.round(w.strom.da)} von ${w.strom.will}.`, bau: w.epoche >= 3 ? 'windrad' : 'dampfwerk' };
  }
  const voll = w.bauten.filter((b) => { const k = BAU[b.art].arbeit?.raus; return k && b.fertig >= 5 && w.lager[b.insel]![k] >= deckel(w, b.insel) - 1; });
  if (voll.length > 3) { const k = BAU[voll[0]!.art].arbeit!.raus!; return { sagt: `Das Lager ist voll mit ${WARE[k].name}. ${gibtGeld(w.epoche) ? 'Verkauf etwas an den Händler!' : 'Tausch etwas mit dem Händler!'}`, tafel: 'handel' }; }
  if (w.moral < 52 && !w.fest && festOffen(w).some((f) => !festHindernis(w, f.id))) return { sagt: 'Die Leute könnten eine Aufmunterung gebrauchen. Feiert doch ein Fest!', tafel: 'laune' };
  const alt = w.bauten.filter((b) => veraltet(w, b));
  if (alt.length > 3 && w.gold > (w.epoche < 0 ? 700 : 1500)) return { sagt: `${alt.length} Gebäude stammen aus früheren Zeiten. Rüste sie auf, dann zahlen die Leute mehr und die Arbeit geht schneller.`, haus: alt[0] };
  if (haeuser.length < 45 && (w.gold > 800 || (!gibtGeld(w.epoche) && w.lager[0]!.holz > 25)) && haeuser.every((h) => h.leute > STUFEN[h.stufe]!.platz - 1)) return { sagt: 'Alle Häuser sind voll. Platz für neue Leute wäre schön.', bau: 'haus' };
  return null;
}
