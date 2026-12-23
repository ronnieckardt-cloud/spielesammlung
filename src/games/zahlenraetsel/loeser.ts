/**
 * Der Löser. Er schließt nur so, wie es auch ein Mensch am Brett kann, und probiert nie aus. Kommt er durch, ist die Lösung
 * eindeutig **und** ohne Raten zu finden. Dieselben Schlüsse liefern die Tipps.
 */
export type EinheitArt = 'reihe' | 'spalte' | 'kasten' | 'diagonale';
export type Einheit = { art: EinheitArt; felder: readonly number[] };
export type Netz = {
  n: number;
  einheiten: readonly Einheit[];
  /** Felder, die sich mit diesem eine Einheit teilen. */
  sicht: readonly (readonly number[])[];
  /** Erlaubte Zahlen je Feld als Bits (Bit 0 = Zahl 1). Runde Felder erlauben nur gerade. */
  erlaubt: readonly number[];
};

/** 1: Eine Zahl hat in einer Einheit nur einen Platz. 2: In ein Feld passt nur eine Zahl. 3: Sperren und Paare. */
export type Technik = 1 | 2 | 3;
export type Schluss = { feld: number; zahl: number; technik: 1 | 2; einheit: Einheit | null };
export type Ausschluss = { art: 'sperre' | 'paar'; grund: readonly number[]; bits: number; a: Einheit; b: Einheit; weg: readonly number[] };

export const bit = (zahl: number) => 1 << (zahl - 1);
export function anzahl(m: number): number {
  let k = 0;
  for (; m; m &= m - 1) k++;
  return k;
}
export const zahlen = (m: number): number[] => {
  const r: number[] = [];
  for (let z = 1; m; z++, m >>= 1) if (m & 1) r.push(z);
  return r;
};

export function netzBauen(n: number, gebiete: readonly number[], diagonal: boolean, rund: readonly boolean[]): Netz {
  const reihe = Array.from({ length: n }, (_, i) => i);
  const einheiten: Einheit[] = [
    ...reihe.map((k): Einheit => ({ art: 'kasten', felder: gebiete.flatMap((g, i) => (g === k ? [i] : [])) })),
    ...reihe.map((y): Einheit => ({ art: 'reihe', felder: reihe.map((x) => y * n + x) })),
    ...reihe.map((x): Einheit => ({ art: 'spalte', felder: reihe.map((y) => y * n + x) })),
  ];
  if (diagonal)
    einheiten.push({ art: 'diagonale', felder: reihe.map((k) => k * n + k) }, { art: 'diagonale', felder: reihe.map((k) => k * n + n - 1 - k) });
  const sicht = gebiete.map((_, i) => [...new Set(einheiten.filter((e) => e.felder.includes(i)).flatMap((e) => e.felder))].filter((j) => j !== i));
  const alle = (1 << n) - 1;
  return { n, einheiten, sicht, erlaubt: rund.map((r) => (r ? alle & 0b10101010 : alle)) };
}

/** Was nach dem bloßen Hinsehen in jedes leere Feld noch passt. */
export function kandidaten(netz: Netz, werte: readonly number[]): number[] {
  return werte.map((w, i) => {
    if (w) return 0;
    let m = netz.erlaubt[i]!;
    for (const j of netz.sicht[i]!) if (werte[j]) m &= ~bit(werte[j]!);
    return m;
  });
}

export function schluss(netz: Netz, kand: readonly number[], technik: Technik): Schluss | null {
  for (const e of netz.einheiten) {
    let einmal = 0;
    let mehrfach = 0;
    for (const i of e.felder) {
      mehrfach |= einmal & kand[i]!;
      einmal |= kand[i]!;
    }
    const nur = einmal & ~mehrfach;
    if (nur) {
      const zahl = zahlen(nur)[0]!;
      return { feld: e.felder.find((i) => kand[i]! & bit(zahl))!, zahl, technik: 1, einheit: e };
    }
  }
  if (technik >= 2) {
    const feld = kand.findIndex((m) => m !== 0 && (m & (m - 1)) === 0);
    if (feld >= 0) return { feld, zahl: zahlen(kand[feld]!)[0]!, technik: 2, einheit: null };
  }
  return null;
}

export function ausschluesse(netz: Netz, kand: readonly number[]): Ausschluss[] {
  const r: Ausschluss[] = [];
  for (const a of netz.einheiten) {
    for (let zahl = 1; zahl <= netz.n; zahl++) {
      const grund = a.felder.filter((i) => kand[i]! & bit(zahl));
      if (grund.length < 2) continue;
      for (const b of netz.einheiten) {
        if (b === a || !grund.every((i) => b.felder.includes(i))) continue;
        const weg = b.felder.filter((i) => !grund.includes(i) && kand[i]! & bit(zahl));
        if (weg.length) r.push({ art: 'sperre', grund, bits: bit(zahl), a, b, weg });
      }
    }
    const zweier = a.felder.filter((i) => anzahl(kand[i]!) === 2);
    zweier.forEach((i, k) => {
      for (const j of zweier.slice(k + 1)) {
        if (kand[i] !== kand[j]) continue;
        const weg = a.felder.filter((f) => f !== i && f !== j && kand[f]! & kand[i]!);
        if (weg.length) r.push({ art: 'paar', grund: [i, j], bits: kand[i]!, a, b: a, weg });
      }
    });
  }
  return r;
}

export function streichen(kand: readonly number[], a: Ausschluss): number[] {
  const neu = [...kand];
  for (const i of a.weg) neu[i]! &= ~a.bits;
  return neu;
}

export type Loesungsweg = { geloest: boolean; werte: number[]; /** Wie oft jede Technik nötig war. */ schritte: [number, number, number] };

export function loesen(netz: Netz, start: readonly number[], technik: Technik): Loesungsweg {
  const werte = [...start];
  let kand = kandidaten(netz, werte);
  const schritte: [number, number, number] = [0, 0, 0];
  let offen = werte.filter((w) => !w).length;
  while (offen) {
    const s = schluss(netz, kand, technik);
    if (s) {
      werte[s.feld] = s.zahl;
      kand[s.feld] = 0;
      for (const j of netz.sicht[s.feld]!) kand[j]! &= ~bit(s.zahl);
      schritte[s.technik - 1]!++;
      offen--;
      continue;
    }
    const weg = technik === 3 ? ausschluesse(netz, kand)[0] : undefined;
    if (!weg) return { geloest: false, werte, schritte };
    kand = streichen(kand, weg);
    schritte[2]++;
  }
  return { geloest: true, werte, schritte };
}
