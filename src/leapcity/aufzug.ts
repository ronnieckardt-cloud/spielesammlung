import { rng } from '../core/rng';
/**
 * Aufzugdienst im Langen Jakob — rein. Der Automat ist kaputt, Flo fährt von Hand. Ein Tipp auf ein Stockwerk schickt den Aufzug dorthin,
 * weitere Tipps werden der Reihe nach angefahren. Wer eingestiegen ist, will woandershin. Die Entscheidung ist der Weg: Wer leer hin und her fährt oder
 * überall hält, verliert Zeit, und die Leute nehmen die Treppe.
 */
export const HALTE = ['E', '2', '4', '6', '8', '10', '12'] as const;
export const OBEN = HALTE.length - 1;
export const PLAETZE = 4;
export type Liftschicht = { id: string; name: string; schwer: 1 | 2 | 3; dauer: number; /** Sekunden zwischen zwei Leuten. */ takt: number; geduld: number; /** Wie oft jemand ein Fahrrad dabeihat, das zwei Plätze braucht. */ rad: number; marken: readonly [number, number, number]; saat: number };
export const LIFTSCHICHTEN: readonly Liftschicht[] = [
  { id: 'j-lift1', name: 'Morgens um acht', schwer: 1, dauer: 75, takt: 2.7, geduld: 32, rad: 0, marken: [120, 280, 450], saat: 5 },
  { id: 'j-lift2', name: 'Mittagspause', schwer: 2, dauer: 90, takt: 2, geduld: 28, rad: 0.18, marken: [180, 380, 600], saat: 18 },
  { id: 'j-lift3', name: 'Party im Zwölften', schwer: 3, dauer: 100, takt: 1.5, geduld: 25, rad: 0.22, marken: [200, 400, 620], saat: 31 },
];
export type Fahrgast = { nr: number; typ: string; von: number; nach: number; /** Plätze: 1, mit Fahrrad 2. */ platz: 1 | 2; wartet: number; geduld: number; kommt: number };
export type Raus = Fahrgast & { stock: number; geht: number; froh: boolean };
export type Liftstand = { uhr: number; /** Wo der Aufzug gerade ist, in Stockwerken. */ hoehe: number; v: number; ziele: number[]; /** So lange bleibt die Tür noch offen. */ offen: number; faehrt: boolean; kabine: Fahrgast[]; warten: Fahrgast[]; raus: Raus[]; nr: number; naechster: number; punkte: number; befoerdert: number; verloren: number; vorbei: boolean };
export type Liftereignis = { was: 'halt' | 'ein' | 'aus' | 'weg' | 'neu' | 'los' | 'voll' | 'schluss'; punkte?: number; zahl?: number };
const LEUTE = ['student', 'frau', 'mann', 'maedchen', 'tourist', 'oma', 'student', 'kleid', 'opa'] as const;
/** Höchstes Tempo in Stockwerken je Sekunde, und wie schnell es erreicht ist. */
const [VMAX, SCHUB] = [1.7, 3];
export function gastNr(s: Liftschicht, nr: number): Fahrgast {
  const z = rng(`${s.id}-${s.saat}-${nr}`); const irgendwo = () => 1 + Math.floor(z.zahl() * OBEN); const w = z.zahl();
  // Die meisten wollen vom Eingang nach oben oder von oben hinaus.
  let [von, nach] = w < 0.42 ? [0, irgendwo()] : w < 0.78 ? [irgendwo(), 0] : [irgendwo(), irgendwo()];
  if (s.schwer === 3 && w < 0.42 && z.zahl() < 0.5) nach = OBEN;
  if (von === nach) nach = von === OBEN ? 1 : OBEN;
  return { nr, typ: LEUTE[(nr * 4 + s.saat) % LEUTE.length]!, von, nach, platz: z.zahl() < s.rad ? 2 : 1, wartet: 0, geduld: s.geduld * (0.9 + z.zahl() * 0.25), kommt: 0.7 };
}
export const liftAnfang = (s: Liftschicht): Liftstand => ({ uhr: 0, hoehe: 0, v: 0, ziele: [], offen: 0.6, faehrt: false, kabine: [], warten: [gastNr(s, 0), gastNr(s, 1)], raus: [], nr: 2, naechster: s.takt * 0.7, punkte: 0, befoerdert: 0, verloren: 0, vorbei: false });
export const belegt = (n: Pick<Liftstand, 'kabine'>) => n.kabine.reduce((a, g) => a + g.platz, 0);
/** An welchem Stockwerk die Tür offen steht, oder null während der Fahrt. */
export const steht = (n: Liftstand): number | null => (n.faehrt ? null : Math.round(n.hoehe));

function umsteigen(n: Liftstand, was: Liftereignis[]) {
  const st = Math.round(n.hoehe); const aus = n.kabine.filter((g) => g.nach === st);
  if (aus.length) {
    n.kabine = n.kabine.filter((g) => g.nach !== st); let p = 0;
    for (const g of aus) p += 10 + Math.round(10 * Math.max(0, 1 - g.wartet / (g.geduld * 1.6))) + (g.platz === 2 ? 6 : 0);
    // Wer mehrere auf einmal ans Ziel bringt, hat klug geplant.
    p += aus.length * (aus.length - 1) * 6; n.punkte += p; n.befoerdert += aus.length; n.raus = [...n.raus, ...aus.map((g) => ({ ...g, stock: st, geht: 0, froh: true }))]; n.offen = Math.max(n.offen, 1.1 + aus.length * 0.15); was.push({ was: 'aus', punkte: p, zahl: aus.length });
  }
  let ein = 0;
  for (const g of [...n.warten]) if (g.von === st && g.kommt <= 0 && belegt(n) + g.platz <= PLAETZE) { n.warten = n.warten.filter((q) => q !== g); n.kabine = [...n.kabine, g]; ein++; }
  if (ein) { n.offen = Math.max(n.offen, 0.7 + ein * 0.15); was.push({ was: 'ein', zahl: ein }); }
  return aus.length + ein;
}
export function liftTakt(alt: Liftstand, s: Liftschicht, dt: number): { s: Liftstand; was: Liftereignis[] } {
  if (alt.vorbei) return { s: alt, was: [] };
  const n: Liftstand = { ...alt, uhr: alt.uhr + dt, ziele: [...alt.ziele] }; const was: Liftereignis[] = [];
  n.raus = n.raus.map((g) => ({ ...g, geht: g.geht + dt })).filter((g) => g.geht < 1.6);
  n.kabine = n.kabine.map((g) => ({ ...g, wartet: g.wartet + dt }));
  n.warten = n.warten.map((g) => (g.kommt > 0 ? { ...g, kommt: Math.max(0, g.kommt - dt) } : { ...g, wartet: g.wartet + dt }));
  const weg = n.warten.filter((g) => g.wartet >= g.geduld);
  if (weg.length) { n.warten = n.warten.filter((g) => g.wartet < g.geduld); n.verloren += weg.length; n.raus = [...n.raus, ...weg.map((g) => ({ ...g, stock: g.von, geht: 0, froh: false }))]; for (const _ of weg) was.push({ was: 'weg' }); }
  if (n.uhr < s.dauer && n.uhr >= n.naechster) { if (n.warten.length < 9) { n.warten = [...n.warten, gastNr(s, n.nr)]; n.nr += 1; was.push({ was: 'neu' }); } n.naechster += s.takt * (n.uhr > s.dauer * 0.5 ? 0.88 : 1); }
  if (n.faehrt) {
    const ziel = n.ziele[0]!; const weit = Math.abs(ziel - n.hoehe);
    n.v = Math.min(VMAX, n.v + SCHUB * dt, Math.sqrt(2 * SCHUB * weit) + 0.12);
    if (n.v * dt >= weit) { n.hoehe = ziel; n.v = 0; n.faehrt = false; n.ziele.shift(); n.offen = 1.1; was.push({ was: 'halt' }); umsteigen(n, was); }
    else n.hoehe += Math.sign(ziel - n.hoehe) * n.v * dt;
  } else {
    n.offen = Math.max(0, n.offen - dt);
    // Steht die Tür offen, steigt auch ein, wer gerade erst kommt.
    umsteigen(n, was);
    while (n.ziele.length && n.ziele[0] === n.hoehe) n.ziele.shift();
    if (n.offen <= 0 && n.ziele.length) { n.faehrt = true; n.v = 0; was.push({ was: 'los' }); }
  }
  // Nach Schluss kommt niemand mehr dazu; wer drin ist, darf noch ankommen.
  if (n.uhr >= s.dauer && ((!n.kabine.length && !n.faehrt) || n.uhr > s.dauer + 12)) { n.vorbei = true; was.push({ was: 'schluss' }); }
  return { s: n, was };
}
/** Ein Tipp auf ein Stockwerk: dazu, oder wieder heraus, wenn es schon in der Reihe steht. */
export function liftTipp(alt: Liftstand, stock: number): Liftstand {
  if (alt.vorbei || stock < 0 || stock > OBEN) return alt;
  if (alt.ziele.includes(stock)) {
    const ziele = alt.ziele.filter((q) => q !== stock);
    // Mitten im Schacht kann er nicht stehen bleiben: Dann hält er am nächsten Stockwerk.
    if (alt.faehrt && !ziele.length) return { ...alt, ziele: [Math.round(alt.hoehe)] };
    return { ...alt, ziele };
  }
  if (!alt.faehrt && alt.hoehe === stock && !alt.ziele.length) return alt;
  return alt.ziele.length >= 5 ? alt : { ...alt, ziele: [...alt.ziele, stock] };
}
/** Testspieler. `klug` wägt Weg gegen Leute ab, `reihe` fährt einen nach dem anderen heim, `pendel` hält stur überall, `blind` tippt irgendwohin. */
export function liftBot(s: Liftschicht, art: 'klug' | 'reihe' | 'pendel' | 'blind', denkt: number): Liftstand {
  const z = rng(`blind-${s.id}`); let n = liftAnfang(s); let [warte, richtung] = [denkt, 1];
  for (let i = 0; i < 9000 && !n.vorbei; i++) {
    n = liftTakt(n, s, 1 / 30).s; if (n.faehrt || n.ziele.length || n.offen > 0) continue;
    warte -= 1 / 30; if (warte > 0) continue; warte = denkt; const st = Math.round(n.hoehe);
    if (art === 'blind') { n = liftTipp(n, Math.floor(z.zahl() * HALTE.length)); continue; }
    if (art === 'pendel') { if (st === OBEN) richtung = -1; if (st === 0) richtung = 1; n = liftTipp(n, st + richtung); continue; }
    if (art === 'reihe') { const ziel = n.kabine[0]?.nach ?? n.warten.find((g) => g.kommt <= 0)?.von; if (ziel !== undefined) n = liftTipp(n, ziel); continue; }
    const wert = (q: number) => { if (q === st) return -1; const aus = n.kabine.filter((g) => g.nach === q).length; const frei = PLAETZE - belegt(n) + n.kabine.filter((g) => g.nach === q).reduce((a, g) => a + g.platz, 0); const ein = Math.min(frei, n.warten.filter((g) => g.von === q && g.kommt <= 0).length); return (aus * 1.5 + ein * (n.kabine.length ? 0.8 : 1.2)) / (Math.abs(q - st) + 1.6); };
    const best = HALTE.map((_, q) => q).reduce((a, q) => (wert(q) > wert(a) ? q : a)); if (wert(best) > 0) n = liftTipp(n, best);
  }
  return n;
}
