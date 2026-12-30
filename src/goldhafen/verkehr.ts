import { N } from './karte';

/**
 * Der Verkehr auf den Straßen, rein und ohne Bild. Früher rechnete jeder Wagen seinen Platz nur aus der Uhr, darum fuhren sie durcheinander hindurch.
 * Jetzt merkt sich jeder, wie weit er ist, und bremst hinter dem, der vor ihm in dieselbe Richtung fährt.
 */
export type Fahrt = { weg: readonly number[]; /** Zurückgelegte Felder: hin, zurück, dann Pause daheim. */ t: number; tempo: number; /** So lange steht er schon hinter jemandem. */ wartet?: number };
export type Ort = { x: number; y: number; dx: number; dy: number };
const GEDULD = 6;
/** So viele Felder Pause macht ein Wagen daheim. */
const PAUSE = 9;
/** So viele Felder bleiben zwischen zwei Mitten frei, ein Omnibus ist gut eines lang. */
export const ABSTAND = 1.35;

export const unterwegs = (f: Fahrt) => f.t <= (f.weg.length - 1) * 2;
export function ortVon(weg: readonly number[], t: number, zurueck: boolean, seite: number): Ort {
  const i = Math.max(0, Math.min(weg.length - 2, Math.floor(t)));
  const [p, q] = [weg[i]!, weg[i + 1] ?? weg[i]!];
  const k = Math.max(0, Math.min(1, t - i)); const r = zurueck ? -1 : 1;
  const [dx, dy] = [((q % N) - (p % N)) * r, (Math.floor(q / N) - Math.floor(p / N)) * r];
  return { x: (p % N) + 0.5 + dx * r * k - dy * seite, y: Math.floor(p / N) + 0.5 + dy * r * k + dx * seite, dx, dy };
}
export const ort = (f: Fahrt, seite = 0.15): Ort => { const lang = f.weg.length - 1; return ortVon(f.weg, f.t < lang ? f.t : lang * 2 - f.t, f.t >= lang, seite); };

/** Alle ein Stück weiter. `andere` sind Karren, auf die man Rücksicht nimmt, die selbst aber nicht warten. Gibt die Orte zurück, `null` heißt daheim. */
export function verkehrTakt(alle: readonly Fahrt[], weiter: number, andere: readonly Ort[] = []): (Ort | null)[] {
  const orte = alle.map((f) => (unterwegs(f) ? ort(f) : null));
  // Wer von hinten auf einen anderen zufährt, wartet. Stehen zwei genau gleich, hat der mit der kleineren Nummer Vorfahrt.
  const imWeg = (a: Ort, b: Ort, gleichZaehlt: boolean) => { if (a.dx * b.dx + a.dy * b.dy <= 0) return false; const [x, y] = [b.x - a.x, b.y - a.y]; const vor = x * a.dx + y * a.dy; return Math.abs(x * a.dy - y * a.dx) < 0.35 && vor < ABSTAND && (vor > 0.001 || (gleichZaehlt && vor > -0.001)); };
  alle.forEach((f, i) => {
    const hier = orte[i];
    const lang = f.weg.length - 1;
    if (!hier) {
      f.t += f.tempo * weiter;
      if (f.t <= lang * 2 + PAUSE) return;
      // Losfahren erst, wenn vor der Haustür Platz ist.
      const start = ortVon(f.weg, 0, false, 0.15);
      if ([...orte, ...andere].some((o) => o && Math.hypot(o.x - start.x, o.y - start.y) < ABSTAND)) return;
      f.t = 0; orte[i] = start; return;
    }
    // Nach einer Weile fährt er trotzdem: Lieber einmal eng aneinander vorbei als ein Stau, der sich nie löst.
    if ((f.wartet ?? 0) < GEDULD && (orte.some((o, k) => o && k !== i && imWeg(hier, o, k < i)) || andere.some((o) => imWeg(hier, o, true)))) { f.wartet = (f.wartet ?? 0) + weiter; return; }
    f.wartet = (f.wartet ?? 0) >= GEDULD && orte.some((o, k) => o && k !== i && imWeg(hier, o, k < i)) ? GEDULD : 0;
    f.t += f.tempo * weiter; orte[i] = unterwegs(f) ? ort(f) : null;
  });
  return orte;
}
