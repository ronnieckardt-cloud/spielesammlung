import type { Brett } from './logik';

/**
 * Der Löser für Box Push — für den Tipp und die Meldung „hier geht es nicht mehr".
 *
 * Gesucht wird über **Schübe**, nicht über Schritte: Wo genau der Spieler steht, ist egal, es
 * zählt nur, welchen Bereich er erreicht. Erst dadurch sind es Tausende statt Hunderttausende
 * Stellungen und die Suche ist auf dem Gerät möglich.
 */
export type Schub = { kiste: number; nach: number };
export type Ergebnis = { schub: Schub | null; schuebe: number; unloesbar: boolean };

const HOECHSTENS = 60_000;

/** Felder, von denen aus eine Kiste noch irgendein Ziel erreichen kann. */
export function lebendigeFelder(brett: Brett): Set<number> {
  const { breite, wand, ziel } = brett;
  const lebt = new Set(ziel.flatMap((z, f) => (z ? [f] : [])));
  // Rückwärts: Eine Kiste kam von `f + d`, wenn dort und noch ein Feld weiter Platz war.
  for (const f of lebt) {
    for (const d of [-breite, breite, -1, 1]) if (!wand[f + d] && !wand[f + 2 * d] && imBrett(brett, f + 2 * d)) lebt.add(f + d);
  }
  return lebt;
}

const imBrett = (brett: Brett, f: number) => f >= 0 && f < brett.wand.length;

export function naechsterSchub(brett: Brett, spieler: number, kisten: readonly number[]): Ergebnis {
  const { breite, wand, ziel } = brett;
  const RICHTUNGEN = [-breite, breite, -1, 1];
  const lebt = lebendigeFelder(brett);
  if (kisten.every((k) => ziel[k])) return { schub: null, schuebe: 0, unloesbar: false };
  if (kisten.some((k) => !lebt.has(k))) return { schub: null, schuebe: 0, unloesbar: true };

  /* Eine Marke je Feld statt einer Menge je Stellung: Das läuft zehntausendfach. */
  const marke = new Int32Array(wand.length);
  const reihe = new Int32Array(wand.length);
  let m = 0;
  const bereich = (von: number, k: readonly number[]): number => {
    m += 1;
    for (const f of k) marke[f] = -m;
    let kleinstes = von;
    let laenge = 1;
    reihe[0] = von;
    marke[von] = m;
    for (let i = 0; i < laenge; i++) {
      for (const d of RICHTUNGEN) {
        const n = reihe[i]! + d;
        if (wand[n] || Math.abs(marke[n]!) === m) continue;
        marke[n] = m;
        reihe[laenge++] = n;
        if (n < kleinstes) kleinstes = n;
      }
    }
    return kleinstes;
  };
  // Höchstens zehn mal zehn Felder und vier Kisten, das passt genau in eine Zahl.
  const kennung = (kleinstes: number, k: readonly number[]) => k.reduce((zahl, f) => zahl * 128 + f, kleinstes);

  type Stand = { kisten: readonly number[]; spieler: number; erster: Schub | null };
  const start = [...kisten].sort((a, b) => a - b);
  const gesehen = new Set([kennung(bereich(spieler, start), start)]);
  let ebene: Stand[] = [{ kisten: start, spieler, erster: null }];

  for (let schuebe = 1; ebene.length > 0; schuebe++) {
    const naechste: Stand[] = [];
    for (const stand of ebene) {
      bereich(stand.spieler, stand.kisten);
      const moeglich: Schub[] = [];
      for (const kiste of stand.kisten) {
        for (const d of RICHTUNGEN) {
          if (marke[kiste - d] !== m || wand[kiste + d] || marke[kiste + d] === -m) continue;
          if (lebt.has(kiste + d)) moeglich.push({ kiste, nach: kiste + d });
        }
      }
      for (const schub of moeglich) {
        const neu = stand.kisten.map((k) => (k === schub.kiste ? schub.nach : k)).sort((a, b) => a - b);
        const erster = stand.erster ?? schub;
        if (neu.every((k) => ziel[k])) return { schub: erster, schuebe, unloesbar: false };
        const k = kennung(bereich(schub.kiste, neu), neu);
        if (gesehen.has(k)) continue;
        gesehen.add(k);
        naechste.push({ kisten: neu, spieler: schub.kiste, erster });
      }
      if (gesehen.size > HOECHSTENS) return { schub: null, schuebe: 0, unloesbar: false };
    }
    ebene = naechste;
  }
  return { schub: null, schuebe: 0, unloesbar: true };
}
