import { ei, kapsel, ohne, sanft, weich, type Feld } from './skulptur';

/**
 * Flos eigener Kopf als Abstandsfeld — rein. Gleiche Lage und Gelenke wie `kopfFeld`, aber von Hand für ihn geformt: ovales
 * Kindergesicht, volle Wangen, breite runde Nasenspitze, schmales Kinn.
 *
 * Es gibt ihn zweimal: mit geschlossenem Lächeln und mit offenem Lachen. Beim Lachen heben sich die Wangen, die Augen werden
 * schmal, und die obere Zahnreihe wird sichtbar. Der Hautstoff malt mit denselben Zahlen (`MUND`, `LID`), darum stehen sie hier.
 */
const [AX, AY, AZ, AR] = [0.0315, 1.688, 0.0775, 0.0128];
/** Öffnung der Lider über und unter der Augenmitte. */
export const LID = [[0.0059, 0.0045], [0.0053, 0.003]] as const;
/** Lachmund, relativ zur Augenhöhe: halbe Breite, Ober- und Unterkante in der Mitte, Mundwinkel, Kante der Zahnreihe. */
export const MUND = { halb: 0.0298, oben: -0.0645, unten: -0.077, winkel: -0.0588, zahn: -0.0757, zahnB: 15 } as const;
/** Lächeln mit geschlossenem Mund: halbe Breite, Höhe der Mitte, wie weit die Winkel steigen. */
export const LAECHELN = { halb: 0.0295, mitte: -0.0688, steigt: 0.0084 } as const;
/** Lippenlinie im Lächeln: in der Mitte fast gerade, erst außen steigend. */
const linie = (x: number) => LAECHELN.steigt * Math.min(1.2, x / LAECHELN.halb) ** 2.1;

/** Eine weiche Falte entlang einer Strecke: flach und breit, damit kein Loch entsteht. */
const falte = (x: number, y: number, z: number, a: readonly number[], b: readonly number[], tief: number, breit: number) => { const q = kapsel(x, y, z, a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, 0) / breit; return q > 2.4 ? 0 : tief * Math.exp(-q * q); };

export function floKopf(lacht: 0 | 1): Feld {
  const L = lacht;
  const [ob, un] = LID[L];
  const W = L ? 1 : 0.45;
  const kO = (MUND.winkel - MUND.oben) / MUND.halb ** 2;
  const kU = (MUND.winkel - MUND.unten) / MUND.halb ** 2;
  return (X, Y, Z) => {
    const x = Math.abs(X);
    const y = Y - AY;
    const z = Z - 0.004;
    let d = ei(x, y - 0.036, z + 0.012, 0.0765, 0.0885, 0.0962);
    if (d > 0.09 && y > -0.1) return d - 0.02;
    // Gesichtsblock, Stirn, Kiefer, Kinn
    d = weich(d, ei(x, y + 0.014, z - 0.029, 0.0605, 0.08, 0.0605), 0.034);
    d = weich(d, ei(x, y - 0.046, z - 0.036, 0.06, 0.042, 0.0525), 0.032);
    d = weich(d, kapsel(x, y, z, 0.0385, -0.052, 0.004, 0.0125, -0.096, 0.068, 0.0175, 0.0145), 0.036);
    d = weich(d, ei(x, y + 0.0985, z - 0.0742, 0.0165, 0.0142, 0.0145), 0.022);
    d = weich(d, ei(x, y + 0.066, z - 0.04, 0.0395, 0.034, 0.0465), 0.032);
    // Wangen: rund und voll, beim Lachen höher und praller
    d = weich(d, ei(x - 0.0445, y + 0.0165, z - 0.0535, 0.0215, 0.0145, 0.0215), 0.028);
    d = weich(d, ei(x - 0.0322 - W * 0.0018, y + 0.0385 - W * 0.0074, z - 0.0586 - W * 0.0026, 0.0212, 0.0226 - W * 0.0026, 0.0212), 0.027);
    if (z > 0.035 && d < 0.03 && d > -0.05) {
      if (y > -0.04 && y < 0.05) {
        d = weich(d, kapsel(x, y, z, 0.012, 0.019, 0.0845, 0.046, 0.021, 0.0712, 0.0052, 0.0048), 0.018);
        d = ohne(d, ei(x - 0.0322, y - 0.001, z - 0.0985, 0.0205, 0.0128, 0.0168), 0.018);
        const [ax, ay, az] = [x - AX, y, z + 0.004 - AZ];
        const kugel = Math.hypot(ax, ay, az);
        d = weich(d, Math.max(kugel - AR - 0.0024, 0.055 - z), 0.005);
        // Lidspalt: außen einen Hauch höher als innen
        const u = ax / 0.0157;
        const bogen = Math.max(0, 1 - u * u);
        const neig = ax * 0.09;
        d = ohne(d, Math.max(ay - neig - ob * bogen, -(ay - neig) - un * bogen, 0.066 - z) * 0.8 + sanft(0.0134, 0.0162, Math.abs(ax)) * 0.004, 0.0013);
        // Lidfalte oben, beim Lachen eine weiche Falte unter dem Auge
        d += 0.0012 * sanft(0.0016, 0, Math.abs(ay - neig - 0.0036 - ob * bogen * 0.98)) * sanft(0.0175, 0.012, Math.abs(ax));
        if (L) d += 0.0008 * sanft(0.0022, 0, Math.abs(ay + 0.0092 - ax * ax * 16)) * sanft(0.019, 0.01, Math.abs(ax));
      }
      if (y > -0.08) {
        // Nase: sanfter Rücken, runde breite Spitze, Flügel, Löcher
        const nz = 0.0992;
        d = weich(d, kapsel(x, y, z, 0, 0.0115, 0.0785, 0, -0.024, nz - 0.0065, 0.0062, 0.0086), 0.016);
        d = weich(d, ei(x, y + 0.0298, z - nz + 0.0018, 0.0101, 0.0088, 0.0092), 0.012);
        d = weich(d, ei(x - 0.0125 - L * 0.0014, y + 0.034, z - 0.0885, 0.0072, 0.0068, 0.0092), 0.011);
        d = ohne(d, ei(x - 0.0063 - L * 0.0006, y + 0.0402, z - 0.0958, 0.0033, 0.0028, 0.005), 0.003);
      }
      if (y < -0.03) {
        const vor = 0.0886 - x * x * 13;
        d = weich(d, ei(x, y + 0.0655, z - 0.0662, 0.029 + L * 0.004, 0.0225, 0.0212), 0.022);
        // Mulde zwischen Lippe und Kinn: Ohne sie sieht das Kinn von der Seite wie zurückgezogen aus.
        d += falte(x, y, z, [0, -0.0868, 0.0885], [0.0115, -0.0872, 0.086], 0.0019, 0.0046);
        // Rinne unter der Nase
        d += falte(x, y, z, [0, -0.0455, 0.095], [0, -0.0555, 0.096], 0.0013, 0.0031);
        if (L) {
          const [yo, yu] = [MUND.oben + kO * x * x, MUND.unten + kU * x * x];
          const e = sanft(MUND.halb + 0.0015, 0.008, x);
          const aus = Math.max(0, x - MUND.halb + 0.001) * 1.1;
          const amor = 0.0011 * Math.exp(-(((x - 0.0052) / 0.0036) ** 2)) - 0.0006 * Math.exp(-((x / 0.0024) ** 2));
          // Zwei runde Lippen, gespannt: Sie rollen sich über die Zähne, statt eine Kante zu bilden.
          const [ro, ru] = [0.0021 + e * 0.0017 + amor * 0.5, 0.0023 + e * 0.0031];
          d = weich(d, Math.hypot(y - yo - ro * 0.95, (z - vor + 0.0016) * 0.86) - ro + aus, 0.0052);
          d = weich(d, Math.hypot(y - yu + ru * 0.92, (z - vor + 0.0016) * 0.86) - ru + aus, 0.0052);
          d = ohne(d, Math.max(yu - y, y - yo, x - MUND.halb, 0.054 - z) * 0.8, 0.0024);
          // Obere Zahnreihe: ein glatter Bogen, die einzelnen Zähne malt der Stoff
          const bogen = 0.0836 - x * x * 17;
          d = Math.min(d, Math.max(Math.abs(z - bogen + 0.003) - 0.003, y - yo - 0.004, MUND.zahn + x * x * MUND.zahnB - y, x - 0.0275));
          // Mundwinkel: weiche Grübchen, dazu die Lachfalte von der Nase abwärts
          d += falte(x, y, z, [0.0325, MUND.winkel + 0.0022, 0.0765], [0.0338, MUND.winkel - 0.0038, 0.0745], 0.0012, 0.0042) + falte(x, y, z, [0.0195, -0.0335, 0.0925], [0.0385, -0.0535, 0.0755], 0.0011, 0.0042);
        } else {
          const my = y - LAECHELN.mitte - linie(x);
          const e = sanft(LAECHELN.halb + 0.001, 0.007, x);
          const aus = Math.max(0, x - LAECHELN.halb + 0.003) * 0.9;
          const amor = 0.0013 * Math.exp(-(((x - 0.0052) / 0.0036) ** 2)) - 0.0007 * Math.exp(-((x / 0.0024) ** 2));
          const [ro, ru] = [0.0018 + e * 0.0017 + amor * 0.5, 0.002 + e * 0.0026];
          d = weich(d, Math.hypot(my - ro * 0.86, (z - vor + 0.0012) * 0.84) - ro + aus, 0.0052);
          d = weich(d, Math.hypot(my + ru * 0.86, (z - vor + 0.0014) * 0.84) - ru + aus, 0.0052);
          // Schmaler Spalt, zu den Winkeln hin auslaufend
          d += 0.0016 * Math.exp(-((my / 0.0011) ** 2)) * sanft(LAECHELN.halb + 0.002, 0.02, x) * sanft(0.07, 0.08, z);
          d += falte(x, y, z, [0.0315, LAECHELN.mitte + 0.0112, 0.0785], [0.0325, LAECHELN.mitte + 0.0052, 0.076], 0.0014, 0.0038) + falte(x, y, z, [0.0205, -0.0345, 0.0925], [0.0355, -0.0535, 0.0785], 0.0006, 0.0042);
        }
        // Furche zwischen Lippe und Kinn
        d += falte(x, y, z, [0, -0.0868 - L * 0.0015, 0.0875], [0.0105, -0.0858 - L * 0.0015, 0.0845], 0.0012, 0.0058);
      }
    }
    // Ohren, ein wenig abstehend
    if (x > 0.05 && z < 0.045 && z > -0.055) {
      const [ox, oy, oz] = [x - 0.0772 - (z + 0.012) * -0.3, y + 0.0105, z + 0.006 + (y + 0.012) * 0.2];
      let o = ei(ox, oy, oz, 0.0056, 0.0295 - sanft(0, -0.03, oy) * 0.002, 0.0175);
      o = ohne(o, ei(ox - 0.0052, oy - 0.0035, oz - 0.001, 0.0046, 0.0208, 0.0112), 0.003);
      o = weich(o, kapsel(ox, oy, oz, -0.0005, 0.013, -0.0052, 0.0005, -0.011, -0.0035, 0.0022), 0.004);
      o = weich(o, ei(ox - 0.001, oy + 0.001, oz - 0.0118, 0.0038, 0.0062, 0.0042), 0.003);
      d = weich(d, o, 0.006);
    }
    // Schmaler Kinderhals
    let h = kapsel(x, y, z, 0, -0.09, -0.012, 0, -0.27, -0.03, 0.0452, 0.053);
    h = weich(h, kapsel(x, y, z, 0.046, -0.045, -0.016, 0.02, -0.225, 0.014, 0.0085, 0.007), 0.026);
    return weich(d, h, 0.024);
  };
}
/** Der dunkle Ansatz unter den Strähnen. Er bleibt überall ein Stück innerhalb der Frisur. */
export const floAnsatz: Feld = (X, Y, Z) => {
  const [x, y, z] = [Math.abs(X), Y - AY, Z - 0.004];
  const kopf = ei(x, y - 0.036, z + 0.012, 0.0765, 0.0885, 0.0962);
  const gesicht = Math.max(0.016 + sanft(0.02, 0.066, y) * 0.03 - z, y - 0.072 + x * 0.2);
  return Math.max(kopf - 0.0055, -gesicht, -0.045 - y, z > -0.03 ? Math.min(0.02, -(y - 0.004)) : -9);
};
