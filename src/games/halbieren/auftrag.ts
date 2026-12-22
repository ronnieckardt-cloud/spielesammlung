import { rng, saatAus } from '../../core/rng';
import { flaeche, schneiden, schwerpunkt } from './geometrie';
import type { Form, Punkt } from './geometrie';

/**
 * Was mit einer Form zu tun ist.
 *
 * Fünfmal „halbiere das" hat eine Abkürzung: Ein Schnitt durch die Mitte liegt immer
 * ungefähr richtig. Die Aufträge nehmen genau die weg — beim Stift ist der Punkt
 * vorgegeben und nur der Winkel frei, bei Drittel und Viertel hilft die Mitte nicht.
 */
export type Auftragsart = 'haelfte' | 'stift' | 'drittel' | 'viertel' | 'dreht';

export type Auftrag = {
  art: Auftragsart;
  /** Anteil, den das **kleinere** Stück haben soll. */
  anteil: number;
  /** Durch diesen Punkt geht jeder Schnitt. */
  stift: Punkt | null;
  /** Bogenmaß je Sekunde. Rein für die Anzeige; geschnitten wird in Form-Koordinaten. */
  drehung: number;
};

/** Ab welchem Level eine Art vorkommt. */
export const AB_LEVEL: Record<Auftragsart, number> = { haelfte: 1, stift: 2, drittel: 3, dreht: 5, viertel: 7 };
const ARTEN: readonly Auftragsart[] = ['haelfte', 'stift', 'drittel', 'dreht', 'viertel'];

export function auftragsart(level: number, index: number): Auftragsart {
  // Was neu ist, kommt im selben Level als Zweites — nach einer Form zum Warmwerden.
  const neu = ARTEN.find((a) => a !== 'haelfte' && AB_LEVEL[a] === level);
  if (index === 0) return 'haelfte';
  if (index === 1 && neu) return neu;
  const offen = ARTEN.filter((a) => AB_LEVEL[a] <= level);
  return offen[(level + index) % offen.length]!;
}

export function auftragFuer(level: number, index: number, form: Form): Auftrag {
  const art = auftragsart(level, index);
  const zufall = rng(saatAus('halbieren-auftrag', level, index));
  let stift: Punkt | null = null;
  if (art === 'stift') {
    // Zwischen Schwerpunkt und einer Ecke: immer im Inneren (die Form ist konvex),
    // aber nie so mittig, dass jeder Winkel passt.
    const mitte = schwerpunkt(form);
    const ecke = form[zufall.ganzzahl(form.length)]!;
    const t = 0.35 + zufall.zahl() * 0.25;
    stift = { x: mitte.x + (ecke.x - mitte.x) * t, y: mitte.y + (ecke.y - mitte.y) * t };
  }
  const tempo = 0.35 + Math.min(0.45, Math.max(0, level - 5) * 0.03);
  return {
    art,
    anteil: art === 'drittel' ? 1 / 3 : art === 'viertel' ? 1 / 4 : 1 / 2,
    stift,
    drehung: art === 'dreht' ? tempo * (zufall.zahl() < 0.5 ? 1 : -1) : 0,
  };
}

/** Verschiebt den Wisch so, dass er durch den Stift geht. Die Richtung bleibt. */
export function durchStift(auftrag: Auftrag, a: Punkt, b: Punkt): { a: Punkt; b: Punkt } {
  if (!auftrag.stift) return { a, b };
  const dx = (b.x - a.x) / 2;
  const dy = (b.y - a.y) / 2;
  const s = auftrag.stift;
  return { a: { x: s.x - dx, y: s.y - dy }, b: { x: s.x + dx, y: s.y + dy } };
}

/** Anteil des kleineren Stücks, 0 bis 0,5. */
export function kleinerAnteil(links: Form, rechts: Form): number {
  const l = flaeche(links);
  const r = flaeche(rechts);
  return l + r <= 0 ? 0 : Math.min(l, r) / (l + r);
}

/**
 * Wie genau der gewünschte Anteil getroffen ist, 0 bis 100. Bei der Hälfte dieselbe
 * Zahl wie `genauigkeit`. Ein Schnitt daneben zählt immer null: Beim Viertel wäre „gar
 * nichts abgeschnitten" sonst schon halb richtig.
 */
export function treffer(links: Form, rechts: Form, anteil: number): number {
  const k = kleinerAnteil(links, rechts);
  if (k <= 0.001) return 0;
  return Math.max(0, 100 - Math.abs(k - anteil) * 200);
}

/**
 * Die Gerade, die richtig gewesen wäre: parallel zum eigenen Schnitt verschoben. Beim
 * Stift geht das nicht, dort dreht sie sich um ihn. Gesucht wird die **nächste**.
 */
export function ideallinie(form: Form, auftrag: Auftrag, a: Punkt, b: Punkt): { a: Punkt; b: Punkt } | null {
  const laenge = Math.hypot(b.x - a.x, b.y - a.y);
  if (laenge < 1e-6) return null;
  const dx = ((b.x - a.x) / laenge) * 60;
  const dy = ((b.y - a.y) / laenge) * 60;
  const gerade = (t: number) => {
    if (auftrag.stift) {
      const s = auftrag.stift;
      const c = Math.cos(t);
      const n = Math.sin(t);
      const x = dx * c - dy * n;
      const y = dx * n + dy * c;
      return { a: { x: s.x - x, y: s.y - y }, b: { x: s.x + x, y: s.y + y } };
    }
    const m = { x: (a.x + b.x) / 2 - (dy / 60) * t, y: (a.y + b.y) / 2 + (dx / 60) * t };
    return { a: { x: m.x - dx, y: m.y - dy }, b: { x: m.x + dx, y: m.y + dy } };
  };
  const wert = (t: number) => {
    const g = gerade(t);
    const { links, rechts } = schneiden(form, g.a, g.b);
    return treffer(links, rechts, auftrag.anteil);
  };
  const weite = auftrag.stift ? Math.PI / 2 : 100;
  const schritte = 400;
  const h = weite / schritte;
  for (let i = 0; i <= schritte; i++) {
    for (const v of i === 0 ? [0] : [i, -i]) {
      // Grob von innen nach außen, dann fein um das erste gute Stück.
      if (wert(v * h) < (auftrag.stift ? 98 : 97)) continue;
      let bestes = v * h;
      for (let f = -500; f <= 500; f++) if (wert(v * h + (f / 20) * h) > wert(bestes)) bestes = v * h + (f / 20) * h;
      return gerade(bestes);
    }
  }
  return null;
}
