import { auftragTakt, laufAnfang, type Auftrag, type Lauf } from './auftrag';
import { heldAmStart } from './bewegung';
import { BLASTER, freieBahn, type Ausruestung } from './blaster';
import { kampfTakt, WERTE, type KraftId } from './gauner';
import type { Ort } from './orte';
import { bodenHoehe, nahe } from './stadt';

/** Der Testspieler für alle Raufereien — nur für Tests. */
/** Haut zu, wenn einer nah ist, und springt nach seiner Reaktionszeit weg. */
export function raufbot(auftrag: Auftrag, start: Ort, reaktion: number, weicht = true, sek = 400, kraft: KraftId | null = null, /** Waffenmodus: was er dabeihat, und ob er lieber haut, schießt oder nur dasteht. */ mit: Ausruestung | null = null, art: 'haut' | 'schiesst' | 'steht' = 'haut') {
  let l: Lauf = laufAnfang(auftrag);
  let h = heldAmStart({ ...start, modus: 'boden', blick: -Math.PI / 2 });
  const dt = 1 / 60;
  let [hoch, naechster, t, vy, leute] = [0, 0, 0, 0, 0];
  let gezuendet = 0;
  for (; t < sek; t += dt) {
    const a = auftragTakt(l, h, {}, dt);
    if (a.meldung === 'geschafft' || a.meldung === 'gescheitert' || a.meldung === 'weg') return { m: a.meldung, t, herzen: l.kampf?.herzen ?? 0, truppen: l.zahl + (a.meldung === 'geschafft' ? 1 : 0), leute, gezuendet };
    l = a.l; const k = l.kampf; if (!k) continue;
    leute = Math.max(leute, k.leute.length);
    const droht = k.leute.find((g) => g.zustand === 'ansage' && g.uhr >= reaktion && Math.hypot(g.x - h.x, g.z - h.z) < (g.schiesst ? 15 : WERTE[g.art].reich + 1)) ?? k.kugeln.find((f) => f.von === 'gegner' && Math.hypot(f.x - h.x, f.z - h.z) < 4) ?? k.flaschen.find((f) => Math.hypot(f.x - h.x, f.z - h.z) < 5) ?? k.beutel.find((w) => Math.hypot(w.x - h.x, w.z - h.z) < 2.1 && w.uhr > reaktion) ?? k.wellen.find((w) => { const d = Math.hypot(w.x - h.x, w.z - h.z) - w.r; return !w.traf && d > 0 && d < 1.6; });
    const boden = h.modus === 'boden';
    const sprung = weicht && !!droht && boden && hoch <= 0;
    const n = k.leute.filter((g) => g.zustand !== 'sitzt' && g.zustand !== 'weg').sort((x, y) => Math.hypot(x.x - h.x, x.z - h.z) - Math.hypot(y.x - h.x, y.z - h.z))[0];
    const d = n ? Math.hypot(n.x - h.x, n.z - h.z) : 99;
    const schlag = art !== 'steht' && !sprung && boden && t > naechster && d < (art === 'haut' ? 4.6 : 2.6);
    if (schlag) naechster = t + 0.25;
    // Vor einem Schlag nach hinten weg, bei Werfern schräg nach vorn: Sonst käme man nie an sie heran.
    const wohin = n && d > 5 ? Math.atan2(n.z - h.z, n.x - h.x) + 0.6 : h.blick + 2.4;
    let q2 = { ...h };
    if (sprung) { vy = 9; hoch = 0.9; q2 = { ...q2, modus: 'luft', vy, vx: Math.cos(wohin) * 5, vz: Math.sin(wohin) * 5 }; }
    hoch -= dt;
    if (q2.modus === 'luft') { vy -= 27 * dt; q2.y += vy * dt; q2.x += q2.vx * dt; q2.z += q2.vz * dt; const u = bodenHoehe(q2.x, q2.z, h.y + 0.6); if (q2.y <= u) { q2 = { ...q2, y: u, modus: 'boden', vx: 0, vz: 0 }; vy = 0; } }
    else if (art !== 'steht' && n && d > (art === 'haut' ? 4 : freieBahn(h, n) ? BLASTER[mit!.id].weit * 0.6 : 4) && !droht) { q2.x += ((n.x - h.x) / d) * 6 * dt; q2.z += ((n.z - h.z) / d) * 6 * dt; }
    // Durch Häuser läuft auch der Testspieler nicht.
    if (nahe(q2.x, q2.z, 0.4).length && q2.y < 2.5) q2 = { ...q2, x: h.x, z: h.z };
    // Eingesetzt wird sie, wenn sich jemand nähert, das Goldherz erst, wenn zwei Herzen fehlen.
    const jetzt = !!kraft && k.ladung >= 1 && d < 5 && (kraft !== 'herz' || k.herzen <= k.voll - 2);
    const r = kampfTakt(k, q2, { schlag, sprung, waffe: 'faust', schwer: 1, kraft: jetzt ? kraft : null, blaster: mit, feuer: art !== 'haut' && d > 2.6 }, dt);
    if (jetzt) gezuendet++;
    l = { ...l, kampf: r.k }; h = r.h;
  }
  return { m: 'zeit', t, herzen: l.kampf?.herzen ?? 0, truppen: l.zahl, leute, gezuendet };
}

export type BotRest = Parameters<typeof raufbot> extends [Auftrag, Ort, ...infer R] ? R : never;
