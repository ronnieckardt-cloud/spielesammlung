import { BOLZPLATZ } from './dinge';

/**
 * Fußball auf dem Bolzplatz — rein. Flo spielt nach oben (+x). Der Ball klebt nicht am Fuß: Er läuft bei jedem Schritt ein Stück voraus,
 * und wer zu scharf abbiegt, verliert ihn. Gegner kündigen jede Grätsche an, eine Finte im richtigen Augenblick lässt sie ins Leere rutschen.
 */
const [L, B] = [BOLZPLATZ.b / 2, BOLZPLATZ.t / 2];
export const TORWEITE = 2.05;
const TORHOCH = 1.95;
export const BALL_R = 0.13;
/** Flos Tempo am Platz als Anteil an seinem sonstigen: Mit Federsohlen wäre er in zwei Sekunden vor dem Tor. */
export const KICKTEMPO = 0.5;
/** Mit dem Ball am Fuß ist jeder etwas langsamer. */
export const kicktempo = (k: { ball: { bei: number } }) => (k.ball.bei === 0 ? KICKTEMPO * 0.88 : KICKTEMPO);
export type Partie = { id: string; gegen: string; /** Feldspieler. */ leute: number; dauer: number; tempo: number; /** Wie lange sie eine Grätsche ansagen. */ ansage: number; /** Reaktionszeit des Torwarts. */ wart: number; schwer: 1 | 2 | 3; wer: readonly string[]; saat: number };
export const PARTIEN: readonly Partie[] = [
  { id: 'j-kick1', gegen: 'die Hofbande', leute: 1, dauer: 75, tempo: 4.4, ansage: 0.6, wart: 0.36, schwer: 1, wer: ['junge', 'maedchen'], saat: 5 },
  { id: 'j-kick2', gegen: 'Weimar-West', leute: 2, dauer: 90, tempo: 4.7, ansage: 0.54, wart: 0.32, schwer: 2, wer: ['student', 'junge', 'maedchen'], saat: 9 },
  { id: 'j-kick3', gegen: 'die Trainingsanzüge', leute: 3, dauer: 90, tempo: 4.9, ansage: 0.47, wart: 0.28, schwer: 3, wer: ['gangster', 'gangster', 'gangster', 'gangster'], saat: 3 },
];
/** Vorsprung in Toren für einen, zwei, drei Sterne. */
export const KICKMARKEN: readonly [number, number, number] = [1, 2, 4];

export type Spieler = { team: 0 | 1; wart: boolean; typ: string; x: number; z: number; vx: number; vz: number; blick: number; /** Läuft bis zur Grätsche; darunter null heißt: Pause danach. */ ansage: number | null; pause: number; /** Liegt oder rutscht noch so lange. */ weg: number; /** Holt zum Schuss aus. */ holt: number };
export type Ball = { x: number; y: number; z: number; vx: number; vy: number; vz: number; /** -1 frei, 0 Flo, sonst Spieler Nummer - 1. */ bei: number; /** Wer eben geschossen hat, kommt kurz nicht wieder dran. */ von: number; frei: number; dreh: number; schritt: number };
export type KickEreignis = 'schuss' | 'tor' | 'gegentor' | 'gehalten' | 'geklaut' | 'erobert' | 'finte' | 'bande' | 'anstoss' | 'verloren' | 'schluss';
export type Kick = { uhr: number; leute: Spieler[]; ball: Ball; tore: [number, number]; /** Bis zum Anstoß. */ halt: number; laden: number; finte: number; finteAb: number; eng: number; saat: number; /** Sekunden seit dem letzten Schuss: So lange braucht ein Torwart, bis er springt. */ flug: number; /** Wer Anstoß hat. */ dran: 0 | 1; jubel: 0 | 1 | null; vorbei: boolean };
export type Laeufer = { x: number; z: number; vx: number; vz: number; blick: number };
export type KickEingabe = { schuss: boolean; finte: boolean; /** Wohin der Stick zeigt, in Weltrichtungen; Länge 0 bis 1. */ x: number; z: number };

export const welt = (x: number, z: number) => ({ x: BOLZPLATZ.x + x, z: BOLZPLATZ.z + z });
const wurf = (k: { saat: number }) => { k.saat = (Math.imul(k.saat, 48271) >>> 0) % 2147483647 || 1; return k.saat / 2147483647; };
const zu = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const klemm = (v: number, u: number, o: number) => Math.max(u, Math.min(o, v));

/** Wo Flo beim Anstoß steht: hinter dem Ball, oder mit Abstand, wenn die anderen dran sind. */
export const ANSTOSS = [{ x: -1.6, z: 0 }, { x: -4.6, z: 0 }] as const;
function aufstellen(p: Partie, dran: 0 | 1 = 0): Spieler[] {
  const mann = (team: 0 | 1, wart: boolean, typ: string, x: number, z: number): Spieler => ({ team, wart, typ, x, z, vx: 0, vz: 0, blick: team ? Math.PI : 0, ansage: null, pause: 0.6, weg: 0, holt: 0 });
  return [mann(0, true, 'Kolja', -L + 0.7, 0), mann(1, true, p.wer[0]!, L - 0.7, 0), ...Array.from({ length: p.leute }, (_, i) => mann(1, false, p.wer[i + 1]!, dran && !i ? 0.7 : 5.5 + (i % 2) * 2, dran && !i ? 0 : p.leute === 1 ? 0 : (i - (p.leute - 1) / 2) * 4.6))];
}
const ballNeu = (): Ball => ({ x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0, bei: -1, von: -1, frei: 0, dreh: 0, schritt: 0 });
export const kickAnfang = (p: Partie): Kick => ({ uhr: 0, leute: aufstellen(p), ball: ballNeu(), tore: [0, 0], halt: 1.6, laden: 0, finte: 0, finteAb: 0, eng: 0, saat: p.saat, flug: 9, dran: 0, jubel: null, vorbei: false });

/** Worauf ein Schuss wirklich geht: Wer ungefähr aufs Tor zielt, trifft es auch. */
export function schussziel(b: { x: number; z: number }, dx: number, dz: number): { x: number; z: number } {
  if (dx > 0.15) { const z = b.z + (dz / dx) * (L - b.x); if (Math.abs(z) < TORWEITE + 3.4) { const w = klemm(z, -TORWEITE + 0.32, TORWEITE - 0.32) - b.z; const l = Math.hypot(L - b.x, w) || 1; return { x: (L - b.x) / l, z: w / l }; } }
  return { x: dx, z: dz };
}

/** Ein Bild. `flo` in Platzkoordinaten. `los`: Beim Anstoß soll Flo auf seinen Platz. */
export function kickTakt(alt: Kick, p: Partie, flo: Laeufer, e: KickEingabe, dtRoh: number): { k: Kick; was: KickEreignis[]; los: boolean } {
  const k: Kick = { ...alt, leute: alt.leute.map((q) => ({ ...q })), ball: { ...alt.ball }, tore: [...alt.tore] };
  const was: KickEreignis[] = [];
  if (k.vorbei) return { k, was, los: false };
  const dt = Math.min(0.05, dtRoh);
  if (k.halt > 0) {
    k.halt -= dt;
    // Nach einem Tor rollt der Ball noch im Netz aus, dann stellen sich alle neu auf.
    if (k.jubel !== null) { bewegen(k, dt, []); if (k.halt <= 0) { k.dran = k.jubel === 0 ? 1 : 0; k.leute = aufstellen(p, k.dran); k.ball = ballNeu(); k.halt = 1.1; k.jubel = null; k.laden = 0; if (k.uhr >= p.dauer) { k.vorbei = true; was.push('schluss'); } return { k, was, los: true }; } }
    else if (k.halt <= 0) was.push('anstoss');
    return { k, was, los: false };
  }
  k.uhr += dt; k.flug += dt;
  const b = k.ball;
  b.frei = Math.max(0, b.frei - dt);
  k.finte = Math.max(0, k.finte - dt); k.finteAb = Math.max(0, k.finteAb - dt);
  const v = Math.hypot(flo.vx, flo.vz);

  // --- Flo am Ball ---
  if (b.bei === -1 && b.y < 0.9 && zu(flo, b) < 0.95 && !(b.von === 0 && b.frei > 0)) { b.bei = 0; if (b.von > 0) was.push('erobert'); }
  if (b.bei > 0) {
    // Wer dem Gegner dicht auf den Füßen steht, nimmt ihm den Ball ab.
    k.eng = !k.leute[b.bei - 1]!.wart && v > 1 && zu(flo, b) < 1.05 ? k.eng + dt : Math.max(0, k.eng - dt * 2);
    if (k.eng > 0.22) { const q = k.leute[b.bei - 1]!; q.weg = 0.75; q.holt = 0; b.bei = 0; b.von = 0; k.eng = 0; was.push('erobert'); }
  } else k.eng = 0;
  if (e.finte && k.finteAb === 0) {
    k.finteAb = 1.1;
    if (b.bei === 0) {
      k.finte = 0.42;
      for (const q of k.leute) if (q.team && !q.wart && zu(q, flo) < 3 && (q.ansage !== null || zu(q, flo) < 1.5)) { q.weg = q.ansage !== null ? 1.5 : 0.7; q.ansage = null; q.pause = 1.2; was.push('finte'); }
    }
  }
  if (b.bei === 0) {
    const [c, s] = v > 0.6 ? [flo.vx / v, flo.vz / v] : [Math.cos(flo.blick), Math.sin(flo.blick)];
    // Bei jedem zweiten Schritt ein Stups: Der Ball läuft voraus und wird wieder eingeholt.
    b.schritt += v * dt;
    const vor = 0.5 + Math.min(0.5, v * 0.075) * (0.35 + 0.65 * Math.abs(Math.sin(b.schritt * 1.45)));
    const quer = k.finte > 0 ? Math.sin(k.finte * 15) * 0.42 : 0;
    const [zx, zz] = [flo.x + c * vor - s * quer, flo.z + s * vor + c * quer];
    const zieh = 1 - Math.exp(-13 * dt);
    const [ax, az] = [b.x, b.z];
    b.x += (zx - b.x) * zieh; b.z += (zz - b.z) * zieh; b.y += (BALL_R - b.y) * zieh; b.vx = (b.x - ax) / dt; b.vz = (b.z - az) / dt; b.vy = 0; b.dreh += Math.hypot(b.vx, b.vz) * dt / BALL_R;
    if (zu(flo, b) > 1.75) { b.bei = -1; b.von = 0; b.frei = 0; was.push('verloren'); }
    if (e.schuss) k.laden = Math.min(1, k.laden + dt / 0.6);
    else if (k.laden > 0) {
      const l = Math.hypot(e.x, e.z); const [dx, dz] = l > 0.25 ? [e.x / l, e.z / l] : [c, s];
      const g = schussziel(b, dx, dz);
      // Aus vollem Lauf, mit voller Wucht oder unter Druck geht der Schuss nicht ganz dahin, wo er soll.
      const eng = Math.min(...k.leute.filter((q) => q.team && !q.wart && q.weg <= 0).map((q) => zu(q, flo)), 3);
      const w = (wurf(k) + wurf(k) - 1) * (0.05 + 0.1 * k.laden + v * 0.012 + (3 - eng) * 0.05); const z = { x: g.x * Math.cos(w) - g.z * Math.sin(w), z: g.x * Math.sin(w) + g.z * Math.cos(w) };
      const kraft = 9 + 10 * k.laden;
      Object.assign(b, { vx: z.x * kraft, vz: z.z * kraft, vy: 0.5 + 3.4 * k.laden * k.laden, bei: -1, von: 0, frei: 0.45 }); k.laden = 0; k.flug = 0; was.push('schuss');
    }
  } else k.laden = e.schuss && b.bei === -1 && zu(flo, b) < 3 ? Math.min(0.25, k.laden + dt) : 0;

  // --- Die anderen ---
  const feld = k.leute.filter((q) => !q.wart); const hat = b.bei > 0 ? k.leute[b.bei - 1]! : null;
  const jaeger = b.bei === 0 || b.bei === -1 ? feld.filter((q) => q.weg <= 0).sort((m, n) => zu(m, b) - zu(n, b))[0] : undefined;
  k.leute.forEach((q, i) => {
    q.pause = Math.max(0, q.pause - dt);
    if (q.weg > 0) { q.weg -= dt; q.vx *= Math.exp(-5 * dt); q.vz *= Math.exp(-5 * dt); q.x += q.vx * dt; q.z += q.vz * dt; return; }
    let [zx, zz, tempo] = [q.x, q.z, p.tempo];
    if (q.wart) {
      const s = q.team ? 1 : -1; const fern = Math.abs(s * L - b.x);
      // Der Torwart steht auf der Linie zwischen Ball und Tor; fliegt ein Schuss, wirft er sich dorthin, wo er ankommt.
      const ankunft = b.bei === -1 && b.vx * s > 5 && k.flug > (q.team ? p.wart : 0.2) ? (s * L - b.x) / b.vx : 9;
      zx = s * (L - 0.7 - (fern > 9 ? 0.7 : fern < 3.4 && b.bei !== -1 ? 0.9 : 0.25)); zz = klemm(ankunft < 1.2 ? b.z + b.vz * ankunft : b.z * 0.42, -TORWEITE + 0.2, TORWEITE - 0.2);
      tempo = ankunft < 1.2 ? 4.6 : 2.2;
      if (b.bei !== i + 1 && b.y < 2 && zu(q, b) < 0.8 && !(b.von === i + 1 && b.frei > 0)) {
        if (b.bei === -1 && Math.hypot(b.vx, b.vz) > 5 && b.von !== i + 1) was.push(q.team ? 'gehalten' : 'gehalten');
        if (b.bei === -1 || (b.bei === 0) === !!q.team) { b.bei = i + 1; q.holt = 0.75; b.vx = b.vz = b.vy = 0; k.laden = 0; }
      }
      if (b.bei === i + 1) {
        q.holt -= dt; tempo = 0;
        if (q.holt <= 0) { const freund = q.team ? feld.filter((w) => w.weg <= 0).sort((m, n) => zu(n, flo) - zu(m, flo))[0] ?? null : flo; const o = freund ? { x: freund.x, z: freund.z } : { x: 0, z: 0 }; const d = Math.hypot(o.x - q.x, o.z - q.z) || 1; const kraft = klemm(d * 1.35, 5, 13); Object.assign(b, { vx: ((o.x - q.x) / d) * kraft, vz: ((o.z - q.z) / d) * kraft, vy: 2.2, bei: -1, von: i + 1, frei: 0.6 }); }
      }
    } else if (hat === q) {
      const nah = Math.hypot(-L - q.x, q.z);
      [zx, zz] = [-L, klemm(q.z * 0.5 + Math.sin(k.uhr * 1.7 + i * 2) * 2.4, -4.5, 4.5)]; tempo = p.tempo * 0.86;
      // Vor Flo zieht er zur Seite weg.
      if (zu(flo, q) < 3 && flo.x < q.x) zz = klemm(q.z + (q.z >= flo.z ? 3 : -3), -B + 1, B - 1);
      if (q.holt > 0) { q.holt -= dt; tempo *= 0.25; if (q.holt <= 0) { const ecke = (wurf(k) < 0.5 ? -1 : 1) * TORWEITE * (0.35 + wurf(k) * (1.05 - p.schwer * 0.08)); const d = Math.hypot(-L - q.x, ecke - q.z) || 1; const kraft = 11 + p.schwer * 1.6; Object.assign(b, { vx: ((-L - q.x) / d) * kraft, vz: ((ecke - q.z) / d) * kraft, vy: 1 + wurf(k) * 2.2, bei: -1, von: i + 1, frei: 0.5 }); k.flug = 0; was.push('schuss'); return; } }
      else if (nah < 6.2 + p.schwer * 0.7) q.holt = 0.62 - p.schwer * 0.06;
    } else if (q === jaeger) {
      const t = Math.min(0.7, zu(q, b) / 9); [zx, zz] = b.bei === 0 ? [flo.x + flo.vx * t * 0.6 + 0.6, flo.z + flo.vz * t * 0.6] : [b.x + b.vx * t, b.z + b.vz * t];
      if (b.bei === 0 && q.ansage === null && q.pause === 0 && zu(q, b) < 1.9) q.ansage = p.ansage;
      if (q.ansage !== null) {
        tempo *= 0.8; q.ansage -= dt;
        if (b.bei !== 0 || zu(q, b) > 3) { q.ansage = null; q.pause = 0.4; }
        else if (q.ansage <= 0) { q.ansage = null; q.pause = 1.5; if (k.finte > 0) { q.weg = 1.4; was.push('finte'); } else if (zu(q, b) < 1.55) { b.bei = i + 1; b.von = i + 1; k.laden = 0; q.pause = 0.5; was.push('geklaut'); } else { q.weg = 0.7; } }
      }
    } else {
      // Die übrigen stellen sich zwischen Ball und Tor, jeder auf seiner Seite.
      const n = feld.indexOf(q); const seite = (n - (feld.length - 1) / 2) * 3.4;
      [zx, zz] = hat ? [klemm(hat.x + 2, -4, L - 3), klemm(hat.z + (seite >= hat.z ? 4 : -4), -B + 1, B - 1)] : [klemm(b.x + 4.4, -2, L - 2.4), klemm(b.z * 0.5 + seite, -B + 1, B - 1)];
      tempo = p.tempo * 0.82;
    }
    const [dx, dz] = [zx - q.x, zz - q.z]; const d = Math.hypot(dx, dz); const soll = Math.min(tempo, d * 5); const f = 1 - Math.exp(-(q.wart ? 14 : 6) * dt);
    q.vx += ((d > 0.05 ? (dx / d) * soll : 0) - q.vx) * f; q.vz += ((d > 0.05 ? (dz / d) * soll : 0) - q.vz) * f;
    q.x = klemm(q.x + q.vx * dt, -L + 0.3, L - 0.3); q.z = klemm(q.z + q.vz * dt, -B + 0.3, B - 0.3);
    // Niemand steht im anderen.
    for (const w of [flo, ...k.leute.filter((m) => m !== q)]) { const l = zu(w, q); if (l < 0.62 && l > 0.001) { q.x += ((q.x - w.x) / l) * (0.62 - l); q.z += ((q.z - w.z) / l) * (0.62 - l); } }
    const w = q.wart || Math.hypot(q.vx, q.vz) < 0.7 ? Math.atan2(b.z - q.z, b.x - q.x) : Math.atan2(q.vz, q.vx); const dw = Math.atan2(Math.sin(w - q.blick), Math.cos(w - q.blick)); q.blick += dw * (1 - Math.exp(-10 * dt));
    if (b.bei === -1 && !q.wart && b.y < 0.9 && zu(q, b) < 0.8 && !(b.von === i + 1 && b.frei > 0) && Math.hypot(b.vx, b.vz) < 15) { b.bei = i + 1; if (b.von === 0) was.push('geklaut'); }
    if (b.bei === i + 1) { const [c, s] = [Math.cos(q.blick), Math.sin(q.blick)]; b.schritt += Math.hypot(q.vx, q.vz) * dt; const vor = q.wart ? 0.35 : 0.5 + 0.22 * Math.abs(Math.sin(b.schritt * 1.5)); const zieh = 1 - Math.exp(-14 * dt); b.x += (q.x + c * vor - b.x) * zieh; b.z += (q.z + s * vor - b.z) * zieh; b.y += ((q.wart ? 1 : BALL_R) - b.y) * zieh; b.dreh += Math.hypot(q.vx, q.vz) * dt / BALL_R; }
  });

  if (b.bei === -1) bewegen(k, dt, was);
  if (was.includes('tor') || was.includes('gegentor')) return { k, was, los: false };
  if (k.uhr >= p.dauer && (b.bei !== -1 || Math.hypot(b.vx, b.vz) < 3 || k.uhr > p.dauer + 2)) { k.vorbei = true; was.push('schluss'); }
  return { k, was, los: false };
}

/** Der freie Ball: fliegt, hüpft, rollt, prallt an der Bande ab und bleibt im Netz liegen. */
function bewegen(k: Kick, dt: number, was: KickEreignis[]) {
  const b = k.ball;
  if (b.bei !== -1) return;
  b.vy -= 14 * dt; b.y += b.vy * dt;
  if (b.y < BALL_R) { b.y = BALL_R; b.vy = b.vy < -1.2 ? -b.vy * 0.5 : 0; }
  const f = Math.exp(-(b.y < BALL_R + 0.02 ? 0.75 : 0.12) * dt); b.vx *= f; b.vz *= f;
  b.x += b.vx * dt; b.z += b.vz * dt; b.dreh += (Math.hypot(b.vx, b.vz) * dt) / BALL_R;
  const s = Math.sign(b.x); const drin = k.jubel !== null;
  if (Math.abs(b.x) > L) {
    if (drin || (Math.abs(b.z) < TORWEITE && b.y < TORHOCH)) {
      if (!drin) { k.jubel = s > 0 ? 0 : 1; k.tore[s > 0 ? 0 : 1] += 1; k.halt = 2.2; k.laden = 0; was.push(s > 0 ? 'tor' : 'gegentor'); }
      if (Math.abs(b.x) > L + 0.85) { b.x = s * (L + 0.85); b.vx *= -0.12; b.vz *= 0.2; }
      if (Math.abs(b.z) > TORWEITE) { b.z = Math.sign(b.z) * TORWEITE; b.vz *= -0.2; }
      return;
    }
    b.x = s * L; b.vx *= -0.55; if (Math.abs(b.vx) > 3) was.push('bande');
  }
  if (Math.abs(b.z) > B) { b.z = Math.sign(b.z) * B; b.vz *= -0.6; if (Math.abs(b.vz) > 3) was.push('bande'); }
}
