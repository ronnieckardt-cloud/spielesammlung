import type { Geschichte } from './geschichte';
import { geschichteZiel, liegtDa, schritt, struppiIstFreund, zuEnde } from './geschichte';
import { STRECKE } from './gegner';
import { teilSichtbar, zielText, type Missionsstand } from './mission';
import { RAD } from './rummel';
import { WOHNVIERTEL } from './welt';

export type Wohin = { text: string; orte: readonly { x: number; z: number }[] };

/** Was gerade zu tun ist und wo. Speist Zielzeile, Pfeil und Karte, damit alle drei dasselbe sagen. */
export function wohin(m: Missionsstand, g: Geschichte, sterne: number): Wohin {
  const npc = (id: string) => WOHNVIERTEL.npcs.filter((n) => n.id === id);
  if (m.phase === 'suchen') return { text: zielText(m)!, orte: WOHNVIERTEL.werkzeuge.filter((w) => teilSichtbar(m, w.id)) };
  if (m.phase !== 'fertig') return { text: m.phase === 'zurueck' ? zielText(m)! : 'Sprich mit Kurt Zange', orte: npc('mechaniker') };
  const s = schritt(g);
  if (s) {
    const orte = 'stuecke' in s ? liegtDa(g) : s.art === 'struppi' ? [{ x: STRECKE[0].x, z: (STRECKE[0].z + STRECKE[1].z) / 2 }] : s.art === 'fahren' ? [{ x: RAD.x, z: RAD.z + 2.2 }] : npc(s.wer);
    return { text: geschichteZiel(g)!, orte };
  }
  const offen = WOHNVIERTEL.sammelstuecke.length - sterne;
  return { text: offen > 0 ? `Noch ${offen} Sterne in der Stadt` : 'Du hast alles geschafft!', orte: [] };
}

/** Das Zeichen über einer Figur in der Geschichte nach Kurts Werkzeug. */
export function geschichteMarker(m: Missionsstand, g: Geschichte, wer: string): '!' | null {
  if (m.phase !== 'fertig' || zuEnde(g)) return null;
  const s = schritt(g)!;
  if (s.art === 'reden') return s.wer === wer ? '!' : null;
  return s.art === 'struppi' && wer === 'struppi' && !struppiIstFreund(g) ? '!' : null;
}
