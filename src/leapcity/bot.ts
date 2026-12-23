import { ANFANG, heldAmStart, takt, type Held, type Koennen } from './bewegung';

/** Ein einfacher Läufer: Er hält auf das Ziel zu und hält am Boden den Knopf. Mehr weiß er nicht; so spielt ein Anfänger. */
export function rennen(start: Held, ziel: { x: number; y?: number; z: number }, sekunden: number, o: { nah?: number; hoch?: number; koennen?: Koennen; laden?: boolean } = {}) {
  let h = start;
  const uhr = { rest: 0 };
  const zaehl: Record<string, number> = {};
  let [zeit, weg, druck] = [0, 0, false];
  // Kommt er nicht näher, geht er ein Stück seitlich: So löst sich jeder, der an einer Ecke hängt.
  let [best, seit, um, seite] = [Infinity, 0, 0, 1];
  for (; zeit < sekunden; zeit += 1 / 60) {
    const [dx, dz] = [ziel.x - h.x, ziel.z - h.z];
    const d = Math.hypot(dx, dz);
    const hoch = ziel.y === undefined ? 0 : Math.abs(h.y - ziel.y);
    if (d < (o.nah ?? 6) && hoch < (o.hoch ?? 6)) return { h, da: true, zeit, weg, zaehl };
    if (d + hoch < best - 0.5) { best = d + hoch; seit = 0; } else seit += 1 / 60;
    if (seit > 2.5) { um = 0.9; seit = 0; best = Infinity; seite = -seite; }
    um = Math.max(0, um - 1 / 60);
    // Kurz vor dem Ziel nimmt er Tempo heraus.
    const br = d < 16 ? 0.45 : 0;
    let [qx, qz] = [dx - h.vx * br, dz - h.vz * br];
    if (um > 0) [qx, qz] = [-dz * seite + dx * 0.2, dx * seite + dz * 0.2];
    const l = Math.max(1, Math.hypot(qx, qz));
    // Am Boden halten, in der Luft beim Fallen einmal tippen, an der Wand im Takt, an der Stange vorn loslassen.
    if (h.modus === 'boden') druck = o.laden !== false && Math.hypot(h.vx, h.vz) > 4 && d > 9;
    else if (h.modus === 'luft') druck = h.vy < -7 && h.luftspruenge > 0 && !h.gedrueckt;
    else if (h.modus === 'wand') druck = !h.gedrueckt && h.dauer > 0.35;
    else if (h.modus === 'stange') druck = !h.gedrueckt && h.stange!.w > 0.5 && h.stange!.v > 0;
    else druck = false;
    const e = takt(h, { x: qx / l, z: qz / l, knopf: druck, sturz: false }, o.koennen ?? ANFANG, 1 / 60, uhr);
    weg += Math.hypot(e.h.x - h.x, e.h.z - h.z);
    h = e.h;
    for (const q of e.ereignisse) zaehl[q.was] = (zaehl[q.was] ?? 0) + 1;
  }
  return { h, da: false, zeit, weg, zaehl };
}

export type Sprungart = { /** Sekunden bis zum Loslassen; wer vorher über die Kante läuft, springt dort. */ los: number; /** Zweiter Sprung bei dieser Fallgeschwindigkeit, 0 = keiner. */ zwei: number; /** Wie früh er in der Luft abbremst. */ brems: number };
/** Ein Versuch an einer Sprungstelle: Anlauf aus dem Stand auf das Ziel zu, springen, in der Luft lenken. Gibt den Abstand zur Mitte zurück. */
export function sprungVersuch(von: { x: number; y: number; z: number }, ziel: { x: number; y: number; z: number }, a: Sprungart, k: Koennen = ANFANG): number {
  let h = heldAmStart({ ...von, modus: 'boden' });
  const uhr = { rest: 0 };
  let [zweimal, flog] = [false, false];
  for (let t = 0; t < 7; t += 1 / 60) {
    const [dx, dz] = [ziel.x - h.x, ziel.z - h.z];
    const br = h.modus === 'luft' ? a.brems : 0;
    const [qx, qz] = [dx - h.vx * br, dz - h.vz * br];
    const l = Math.max(1, Math.hypot(qx, qz));
    let knopf = false;
    if (h.modus === 'boden' && !flog) knopf = t < a.los;
    else if (h.modus === 'luft' && a.zwei && !zweimal && h.vy < -a.zwei && !h.gedrueckt) { knopf = true; zweimal = true; }
    const e = takt(h, { x: qx / l, z: qz / l, knopf, sturz: false }, k, 1 / 60, uhr);
    h = e.h;
    if (h.modus === 'luft') flog = true;
    if (flog && e.ereignisse.some((q) => q.was === 'landung' || q.was === 'rolle' || q.was === 'gleiten' || q.was === 'feder' || q.was === 'dach')) { const d = Math.hypot(h.x - ziel.x, h.z - ziel.z); if (Math.abs(h.y - ziel.y) < 2.5 && d < 8) return d; if (Math.hypot(h.x - von.x, h.z - von.z) > 9) return 99; }
    if (h.modus === 'wand' || h.modus === 'seil' || h.modus === 'stange') return 99;
  }
  return 99;
}
export const VERSUCHE: readonly Sprungart[] = [0.25, 0.4, 0.55, 0.8, 1.2].flatMap((los) => [0, 4, 10, 16].flatMap((zwei) => [0.12, 0.3, 0.5].map((brems) => ({ los, zwei, brems }))));
