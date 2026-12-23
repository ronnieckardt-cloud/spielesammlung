import { expect, it } from 'vitest';
import { rng } from '../../core/rng';
import { PLAETZE } from './bahnen';
import { spieleBahn } from './bot';

/** Je Platz eine eigene Testdatei (`bot1` bis `bot4`): So laufen sie nebeneinander statt eine halbe Minute am Stück. */
export function pruefePlatz(nr: number): void {
  const platz = PLAETZE[nr]!;
  for (const bahn of platz.bahnen) {
    it(`${platz.name}, ${bahn.name}: genau gespielt unter oder auf Par, ungenau meist zu schaffen`, () => {
      const z = rng(bahn.name);
      const genau = spieleBahn(bahn, () => z.zahl());
      expect(genau.drin).toBe(true);
      expect(genau.schlaege).toBeLessThanOrEqual(bahn.par);
      // Vier Grad und zwölf Prozent daneben: so ungefähr zielt jemand, der das Spiel zum ersten Mal sieht.
      const kind = Array.from({ length: 6 }, () => spieleBahn(bahn, () => z.zahl(), { grad: 4, kraft: 0.12 }, 48));
      const schlaege = kind.map((k) => (k.drin ? k.schlaege : 9)).sort((a, b) => a - b);
      expect(schlaege[3]!, schlaege.join(' ')).toBeLessThanOrEqual(bahn.par + 2);
    }, 60000);
  }
}
