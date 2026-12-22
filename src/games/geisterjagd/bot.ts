/**
 * Ein Spieler zum Messen, kein Teil des Spiels. Er geht den kürzesten Weg zum
 * nächsten Punkt und meidet Felder, die ein Geist vor ihm erreicht. `traege`
 * ist seine Reaktionszeit: So alt ist das Bild, nach dem er entscheidet.
 */
import { istWand, schluessel } from './labyrinth';
import type { Labyrinth, Position } from './labyrinth';
import { richtungEingeben, zeitFortschritt } from './logik';
import type { Richtung, Zustand } from './logik';

const RICHTUNGEN: readonly (readonly [Richtung, number, number])[] = [
  ['up', 0, -1],
  ['left', -1, 0],
  ['down', 0, 1],
  ['right', 1, 0],
];

function weite(l: Labyrinth, von: readonly Position[]): Map<string, number> {
  const w = new Map(von.map((p) => [schluessel(p.x, p.y), 0]));
  const offen = [...von];
  for (let i = 0; i < offen.length; i++) {
    const p = offen[i]!;
    for (const [, dx, dy] of RICHTUNGEN) {
      const q = { x: (p.x + dx + l.breite) % l.breite, y: p.y + dy };
      const k = schluessel(q.x, q.y);
      if (istWand(l, q.x, q.y) || w.has(k)) continue;
      w.set(k, w.get(schluessel(p.x, p.y))! + 1);
      offen.push(q);
    }
  }
  return w;
}

function entscheiden(alt: Zustand, jetzt: Zustand): Richtung | null {
  const l = jetzt.labyrinth;
  if (alt.labyrinth !== l) return null;
  const boese = weite(l, alt.geister.filter((g) => g.modus === 'jagen' || g.modus === 'streuen').map((g) => g.position));
  const beute = new Set(alt.geister.filter((g) => g.modus === 'angst' && g.angstZeitRest > 1.5).map((g) => schluessel(g.position.x, g.position.y)));
  let best: Richtung | null = null;
  let bester = -Infinity;
  for (const [r, dx, dy] of RICHTUNGEN) {
    const s = jetzt.spieler.position;
    const start = { x: (s.x + dx + l.breite) % l.breite, y: s.y + dy };
    if (istWand(l, start.x, start.y)) continue;
    // Breitensuche nur über Felder, die man vor den Geistern erreicht.
    const w = new Map([[schluessel(start.x, start.y), 1]]);
    const offen = [start];
    let ziel = 99;
    for (let i = 0; i < offen.length; i++) {
      const p = offen[i]!;
      const k = schluessel(p.x, p.y);
      const d = w.get(k)!;
      if ((boese.get(k) ?? 99) <= d + 1) continue;
      if (beute.has(k)) ziel = Math.min(ziel, d - 4);
      if (jetzt.punkte.has(k) || (jetzt.kraftpillen.has(k) && (boese.get(k) ?? 99) < 9)) ziel = Math.min(ziel, d);
      if (jetzt.extra && k === schluessel(jetzt.extra.position.x, jetzt.extra.position.y)) ziel = Math.min(ziel, d - 5);
      for (const [, ex, ey] of RICHTUNGEN) {
        const q = { x: (p.x + ex + l.breite) % l.breite, y: p.y + ey };
        const kq = schluessel(q.x, q.y);
        if (istWand(l, q.x, q.y) || w.has(kq) || kq === schluessel(s.x, s.y)) continue;
        w.set(kq, d + 1);
        offen.push(q);
      }
    }
    const nah = boese.get(schluessel(start.x, start.y)) ?? 99;
    const wert = Math.min(20, w.size) * 1.5 - ziel + (nah <= 2 ? -60 + nah * 10 : 0);
    if (wert > bester) [bester, best] = [wert, r];
  }
  return best;
}

export function botLauf(start: Zustand, sekunden: number, traege: number): { z: Zustand; zeit: number } {
  const dt = 1 / 30;
  const bilder: Zustand[] = [];
  let z = start;
  let zeit = 0;
  for (; zeit < sekunden && !z.vorbei; zeit += dt) {
    bilder.push(z);
    const alt = bilder[Math.max(0, bilder.length - 1 - Math.round(traege / dt))]!;
    if (bilder.length > 40) bilder.shift();
    if (z.spieler.bewegungRest <= dt) {
      const r = entscheiden(alt, z);
      if (r) z = richtungEingeben(z, r);
    }
    z = zeitFortschritt(z, dt);
  }
  return { z, zeit };
}
