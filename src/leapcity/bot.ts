import { aufBahn, torGenommen, type Parcours } from './parkour';
import { ANFANG, heldAmStart, landeOrt, takt, type Held, type Koennen } from './bewegung';
import { KUER_LEER, TRICKARTEN, TRICKS, kuerTakt, passt, wert, type TrickArt } from './tricks';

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
    const e = takt(h, { x: qx / l, z: qz / l, knopf: druck }, o.koennen ?? ANFANG, 1 / 60, uhr);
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
    const e = takt(h, { x: qx / l, z: qz / l, knopf }, k, 1 / 60, uhr);
    h = e.h;
    if (h.modus === 'luft') flog = true;
    if (flog && e.ereignisse.some((q) => q.was === 'landung' || q.was === 'rolle' || q.was === 'gleiten' || q.was === 'feder' || q.was === 'dach')) { const d = Math.hypot(h.x - ziel.x, h.z - ziel.z); if (Math.abs(h.y - ziel.y) < 2.5 && d < 8) return d; if (Math.hypot(h.x - von.x, h.z - von.z) > 9) return 99; }
    if (h.modus === 'wand' || h.modus === 'kante' || h.modus === 'seil' || h.modus === 'stange') return 99;
  }
  return 99;
}
export const VERSUCHE: readonly Sprungart[] = [0.25, 0.4, 0.55, 0.8, 1.2].flatMap((los) => [0, 4, 10, 16].flatMap((zwei) => [0.12, 0.3, 0.5].map((brems) => ({ los, zwei, brems }))));

/** Wie jemand eine Kür angeht. `luft` = Sicherheitsabstand in Sekunden zum Boden, unter 0 heißt: Er schaut gar nicht hin. */
export type Kuerstil = { luft: number; vielfalt: boolean; /** Ab so vielen Teilen lässt er den Topf zählen. */ genug: number; /** Zeit zwischen Entschluss und Tipp. */ traege: number };
/** Vierzig Sekunden Freestyle rund um einen Platz: laufen, laden, springen, drehen. Gibt gezählte Punkte, Stürze und die beste Kür zurück. */
export function kuerLauf(ort: { x: number; y: number; z: number }, sekunden: number, stil: Kuerstil, koennen: Koennen = ANFANG) {
  let h = heldAmStart({ ...ort, modus: 'boden' });
  const uhr = { rest: 0 };
  let k = KUER_LEER;
  let [punkte, stuerze, beste, warte, w] = [0, 0, 0, 0, 0];
  for (let t = 0; t < sekunden || k.teile.length || k.trick; t += 1 / 60) {
    if (t > sekunden + 8) break;
    const schluss = t >= sekunden;
    const ziel = { x: ort.x + Math.cos(w) * 11, z: ort.z + Math.sin(w) * 11 };
    const [dx, dz] = [ziel.x - h.x, ziel.z - h.z];
    const l = Math.max(1, Math.hypot(dx, dz));
    if (l < 4 || (h.modus === 'boden' && h.dauer > 2.5)) w += 2.1;
    const ruht = schluss || k.teile.length >= stil.genug;
    let [knopf, qx, qz] = [false, dx / l, dz / l];
    if (h.modus === 'boden') { if (ruht) [qx, qz] = [0, 0]; else knopf = h.ladung < 0.95; }
    else if (h.modus === 'luft') knopf = !schluss && h.vy < -5 && h.luftspruenge > 0 && !h.gedrueckt && !k.trick;
    else knopf = !h.gedrueckt && h.dauer > 0.3;
    let druck: { art: TrickArt; seite: number } | null = null;
    if (h.modus === 'luft' && !k.trick && !schluss) {
      warte += 1 / 60;
      if (warte > stil.traege) {
        const zeit = stil.luft < 0 ? 9 : (landeOrt(h, { x: qx, z: qz, knopf: false }, koennen)?.zeit ?? 0) - stil.luft;
        const moeglich = TRICKARTEN.filter((a) => passt(a, zeit));
        const lohn = (a: TrickArt) => (stil.vielfalt ? wert(k, a, TRICKS[a].punkte) / TRICKS[a].dauer + (k.teile.some((q) => q.id === a) ? 0 : 900) : a === 'salto' ? 1 : 0);
        const art = moeglich.sort((a, b) => lohn(b) - lohn(a))[0];
        if (art && lohn(art) > 0) { druck = { art, seite: 1 }; warte = 0; }
      }
    } else if (h.modus !== 'luft') warte = 0;
    const e = takt(h, { x: qx, z: qz, knopf }, koennen, 1 / 60, uhr);
    h = e.h;
    const q = kuerTakt(k, h, { druck, bewegt: e.ereignisse.map((n) => n.was) }, 1 / 60);
    k = q.k;
    for (const n of q.ereignisse) if (n.was === 'gezaehlt') { punkte += n.punkte; beste = Math.max(beste, n.punkte); } else if (n.was === 'sturz') { stuerze++; h = { ...h, vx: 0, vz: 0 }; }
  }
  return { punkte, stuerze, beste };
}

/** Läuft einen Parcours ab. `stil`: Er tippt ÜBER, bevor er da ist; ohne das steigt er nur irgendwie hinüber. Gibt die Zeit zurück. */
export function parcoursLauf(p: Parcours, stil: boolean, k: Koennen = ANFANG, start: { x: number; y: number; z: number } = p.start, mit?: (h: Held, zeit: number, tore: number) => void): { zeit: number; tore: number; zaehl: Record<string, number> } {
  let h = heldAmStart({ x: start.x, y: start.y, z: start.z, blick: p.blick, modus: 'boden' });
  const uhr = { rest: 0 };
  const zaehl: Record<string, number> = {};
  const [c, s] = [Math.cos(p.blick), Math.sin(p.blick)];
  let nr = 0;
  let um = false;
  for (let zeit = 0; zeit < 60; zeit += 1 / 60) {
    const [u, v] = aufBahn(p.bau, h.x, h.z);
    const tor = p.tore[nr]!;
    const [davor, plan] = [p.tore[nr - 1], nr > (p.tore.length - 2) / 2 ? -1 : 1];
    // Ist er vorbei, ohne es genommen zu haben, kehrt er um und nimmt es von der anderen Seite.
    if ((tor.u - u) * plan < -1.5) um = true;
    const hin = um ? Math.sign(tor.u - u) || plan : plan;
    const vor = (tor.u - u) * hin;
    const vu = h.vx * c + h.vz * s;
    // Auf einen Stein springt er gezielt: In der Luft nimmt er Tempo heraus.
    const zielt = tor.art === 'stein' && tor.t < 4;
    const [qu, qv] = zielt && h.modus === 'luft' ? [tor.u - u - vu * 0.3, -v] : [6 * hin, -v * 2];
    const l = Math.max(1, Math.hypot(qu, qv));
    const [a, q] = [qu / l, qv / l];
    let knopf = false;
    if (h.modus === 'boden') knopf = tor.art === 'reck' ? vor > 1.5 && vor < 4.5 : zielt && davor?.art === 'stein' && Math.abs(h.y - davor.y) < 0.2 && (u - davor.u) * hin > davor.t / 2 - 0.8;
    else if (h.modus === 'stange') knopf = !h.gedrueckt && h.stange!.w > 0.45 && h.stange!.v > 0;
    const e = takt(h, { x: a * c - q * s, z: a * s + q * c, knopf, sofort: true, ueber: stil && !zielt && vor > 0 && vor < 4 }, k, 1 / 60, uhr);
    h = e.h;
    mit?.(h, zeit, nr);
    for (const w of e.ereignisse) zaehl[w.was] = (zaehl[w.was] ?? 0) + 1;
    if (torGenommen(p, tor, h)) { nr++; um = false; if (nr >= p.tore.length) return { zeit, tore: nr, zaehl }; }
  }
  return { zeit: Infinity, tore: nr, zaehl };
}
