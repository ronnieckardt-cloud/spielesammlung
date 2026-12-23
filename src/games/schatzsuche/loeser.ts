/**
 * Der Löser von Gem Dig: Er schließt nur aus dem, was auch der Spieler sieht. Damit beweist er, dass ein Feld ohne
 * Raten aufgeht, und gibt die Tipps.
 *
 * `werte`: 0 = leer, 1 = Kristall, 2 = Riesenkristall (zählt doppelt), −1 = Fels.
 */
export type Feld = {
  breite: number;
  hoehe: number;
  werte: readonly number[];
  /** Leere Felder, die ihre Zahl nicht verraten. */
  nebel: readonly boolean[];
  riesen: boolean;
};
export const FELS = -1;
/** Was man über ein Feld weiß: verdeckt, offen, geborgen. */
export const VERDECKT = -1;

export function nachbarnVon(f: Feld): number[][] {
  return f.werte.map((w, i) => {
    if (w === FELS) return [];
    const [x, y] = [i % f.breite, Math.floor(i / f.breite)];
    const l: number[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const [a, b] = [x + dx, y + dy];
        if ((dx || dy) && a >= 0 && b >= 0 && a < f.breite && b < f.hoehe && f.werte[b * f.breite + a] !== FELS) l.push(b * f.breite + a);
      }
    return l;
  });
}
export const zahlVon = (f: Feld, nb: readonly (readonly number[])[], i: number) => nb[i]!.reduce((s, j) => s + f.werte[j]!, 0);

/**
 * `quelle`: die Zahlen, aus denen es folgt. Stufe 1 = eine Zahl genügt, 2 = zwei Zahlen vergleichen, 3 = mehrere
 * zusammen durchdenken. `rest`: es folgt aus der Zahl der noch fehlenden Kristalle.
 */
export type Schluss = { stufe: 1 | 2 | 3; rest?: boolean; quelle: number[]; leer: number[]; kristall: number[] };
type Bedingung = { i: number; offen: number[]; summe: number };

/** Der einfachste nächste Schluss, oder null, wenn man raten müsste. `wissen[i]`: VERDECKT, sonst der Wert. */
export function schliessen(f: Feld, nb: readonly (readonly number[])[], wissen: readonly number[]): Schluss | null {
  const max = f.riesen ? 2 : 1;
  const verdeckt: number[] = [];
  let fehlen = 0;
  const bed: Bedingung[] = [];
  for (let i = 0; i < wissen.length; i++) {
    if (f.werte[i] === FELS) continue;
    if (wissen[i] === VERDECKT) {
      verdeckt.push(i);
      if (f.werte[i]! > 0) fehlen++;
    } else if (wissen[i] === 0 && !f.nebel[i]) {
      let summe = 0;
      const offen: number[] = [];
      for (const j of nb[i]!) {
        summe += f.werte[j]!;
        if (wissen[j] === VERDECKT) offen.push(j);
        else summe -= wissen[j]!;
      }
      if (offen.length) bed.push({ i, offen, summe });
    }
  }
  if (!verdeckt.length) return null;
  for (const b of bed) {
    if (b.summe === 0) return { stufe: 1, quelle: [b.i], leer: b.offen, kristall: [] };
    if (b.summe > (b.offen.length - 1) * max) return { stufe: 1, quelle: [b.i], leer: [], kristall: b.offen };
  }
  if (fehlen === 0) return { stufe: 1, rest: true, quelle: [], leer: verdeckt, kristall: [] };
  if (fehlen === verdeckt.length) return { stufe: 1, rest: true, quelle: [], leer: [], kristall: verdeckt };

  for (let p = 0; p < bed.length; p++)
    for (let q = p + 1; q < bed.length; q++) {
      const [a, b] = [bed[p]!, bed[q]!];
      const beide = a.offen.filter((x) => b.offen.includes(x));
      if (!beide.length) continue;
      const nurA = a.offen.filter((x) => !beide.includes(x));
      const nurB = b.offen.filter((x) => !beide.includes(x));
      const von = Math.max(0, a.summe - nurA.length * max, b.summe - nurB.length * max);
      const bis = Math.min(beide.length * max, a.summe, b.summe);
      const leer: number[] = [];
      const kristall: number[] = [];
      for (const [menge, u, o] of [[nurA, a.summe - bis, a.summe - von], [nurB, b.summe - bis, b.summe - von], [beide, von, bis]] as const) {
        if (!menge.length) continue;
        if (o === 0) leer.push(...menge);
        else if (u > (menge.length - 1) * max) kristall.push(...menge);
      }
      if (leer.length || kristall.length) return { stufe: 2, quelle: [a.i, b.i], leer, kristall };
    }
  return durchdenken(bed, max);
}

/** Alle Belegungen einer zusammenhängenden Gruppe von Zahlen durchgehen: Was überall gleich ist, steht fest. */
function durchdenken(bed: readonly Bedingung[], max: number): Schluss | null {
  const uebrig = new Set(bed);
  while (uebrig.size) {
    const gruppe: Bedingung[] = [uebrig.values().next().value!];
    uebrig.delete(gruppe[0]!);
    for (let k = 0; k < gruppe.length; k++)
      for (const b of [...uebrig])
        if (b.offen.some((x) => gruppe[k]!.offen.includes(x))) {
          uebrig.delete(b);
          gruppe.push(b);
        }
    if (gruppe.length < 2) continue;
    // Reihenfolge der Gruppe nach: So scheitert eine falsche Belegung früh.
    const zellen = [...new Set(gruppe.flatMap((b) => b.offen))];
    const wo = new Map(zellen.map((z, i) => [z, i]));
    const teil = zellen.map((z) => gruppe.map((b, i) => (b.offen.includes(z) ? i : -1)).filter((i) => i >= 0));
    const summe = gruppe.map((b) => b.summe);
    const frei = gruppe.map((b) => b.offen.length);
    const kannLeer = zellen.map(() => false);
    const kannKristall = zellen.map(() => false);
    const wahl = zellen.map(() => 0);
    let knoten = 0;
    let zuviel = false;
    const geh = (t: number): void => {
      if (zuviel || ++knoten > 30000) {
        zuviel = true;
        return;
      }
      if (t === zellen.length) {
        wahl.forEach((w, i) => (w ? (kannKristall[i] = true) : (kannLeer[i] = true)));
        return;
      }
      for (let w = 0; w <= max; w++) {
        let geht = true;
        for (const c of teil[t]!) {
          summe[c]! -= w;
          frei[c]!--;
          if (summe[c]! < 0 || summe[c]! > frei[c]! * max) geht = false;
        }
        wahl[t] = w;
        if (geht) geh(t + 1);
        for (const c of teil[t]!) {
          summe[c]! += w;
          frei[c]!++;
        }
      }
    };
    geh(0);
    if (zuviel) continue;
    const leer = zellen.filter((z) => !kannKristall[wo.get(z)!]);
    const kristall = zellen.filter((z) => !kannLeer[wo.get(z)!]);
    if (leer.length || kristall.length) {
      const fest = new Set([...leer, ...kristall]);
      return { stufe: 3, quelle: gruppe.filter((b) => b.offen.some((x) => fest.has(x))).map((b) => b.i), leer, kristall };
    }
  }
  return null;
}

/** Ein leeres Feld öffnen; eine Null öffnet ihre Nachbarn gleich mit. Gibt die Felder in der Reihenfolge des Aufgehens. */
export function oeffnen(f: Feld, nb: readonly (readonly number[])[], wissen: number[], start: number): number[] {
  if (wissen[start] !== VERDECKT) return [];
  wissen[start] = 0;
  const auf = [start];
  for (let k = 0; k < auf.length; k++) {
    const i = auf[k]!;
    if (f.nebel[i] || zahlVon(f, nb, i) > 0) continue;
    for (const j of nb[i]!) if (wissen[j] === VERDECKT) {
      wissen[j] = 0;
      auf.push(j);
    }
  }
  return auf;
}

/** Löst das ganze Feld ohne Raten. Null, wenn es nicht geht. `schwer`: wie oft eine Zahl allein nicht reichte. */
export function loesen(f: Feld, start: number): { stufe: number; schwer: number } | null {
  const nb = nachbarnVon(f);
  const wissen = f.werte.map(() => VERDECKT);
  oeffnen(f, nb, wissen, start);
  let stufe = 1;
  let schwer = 0;
  for (;;) {
    const s = schliessen(f, nb, wissen);
    if (!s) return f.werte.some((w, i) => w !== FELS && wissen[i] === VERDECKT) ? null : { stufe, schwer };
    stufe = Math.max(stufe, s.stufe);
    if (s.stufe > 1) schwer++;
    for (const i of s.kristall) wissen[i] = f.werte[i]!;
    for (const i of s.leer) oeffnen(f, nb, wissen, i);
  }
}
