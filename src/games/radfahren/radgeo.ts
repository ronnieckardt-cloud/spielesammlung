/**
 * Die Maße des Rades — rein, ohne three.js und ohne Canvas.
 *
 * Meter, x nach vorn, **y nach unten**, Ursprung auf dem Boden mittig zwischen den Rädern.
 *
 * **Die Zahlen sind die eines echten Enduro-Rades** (Größe L, 29 Zoll): Reach 480, Stack 630, Kettenstrebe 440,
 * Lenkwinkel 64,5°, Tretlager 345 über dem Boden, Kurbel 170, Lenker 780 breit — alles mal 1,135, weil das
 * Laufrad hier 42 statt 37 cm Halbmesser hat. Die frühere Fassung war nach Augenmaß gezeichnet, und genau so
 * sah sie aus. Ein Rad erkennt man an seinen Winkeln, lange bevor man ein Detail sieht.
 *
 * Der Hauptrahmen ist **starr**: Beim Einfedern sinkt und kippt er als Ganzes, die Gabel taucht entlang ihrer Achse
 * ein, die Schwinge dreht sich um ihr Lager.
 */

export type P = { x: number; y: number };

export const RAD_R = 0.42;
export const RADSTAND = 1.42;
/** Lenkwinkel von der Senkrechten: 25,5°. */
export const GABEL_NEIGUNG = 0.445;
export const KURBEL = 0.19;
/** Seitlicher Abstand der Griffmitte und der Pedalmitte von der Radebene. */
export const GRIFF_Z = 0.37;
export const PEDAL_Z = 0.165;
export const GABEL_VERSATZ = 0.05;

const TL: P = { x: -0.211, y: -0.39 };
/** Die Punkte des starren Rahmens in Ruhelage. */
export const RUHE = {
  tretlager: TL,
  steuerOben: { x: 0.334, y: -1.105 },
  steuerUnten: { x: 0.388, y: -0.992 },
  sitzrohrOben: { x: -0.334, y: -0.85 },
  schwingenlager: { x: -0.185, y: -0.47 },
  nabeHinten: { x: -0.71, y: -RAD_R },
  klemme: { x: 0.366, y: -1.15 },
  griff: { x: 0.33, y: -1.188 },
} as const;

export type RadGeo = {
  radR: number;
  /** Kippung des Rahmens gegenüber der Ruhelage, Radiant (positiv = Nase tiefer). */
  kippung: number;
  nabeHinten: P;
  nabeVorn: P;
  tretlager: P;
  schwingenlager: P;
  /** Oberes Ende des Sitzrohrs. */
  sattel: P;
  sattelRichtung: P;
  /** Oberkante des Sattels. */
  sitz: P;
  gabelAchse: P;
  gabelOben: P;
  steuerkopf: P;
  oberEnde: P;
  klemme: P;
  /** Mitte der Griffe. */
  lenker: P;
  /** Wie weit die Sattelstütze ausgefahren ist, 0 bis 1. */
  stuetze: number;
  wegVorn: number;
  wegHinten: number;
};

/**
 * @param federVorn  0 bis 1: wie weit die Gabel eingefedert ist
 * @param federHinten 0 bis 1: wie weit der Hinterbau eingefedert ist
 * @param stuetze    0 bis 1: die absenkbare Sattelstütze — oben zum Treten, unten zum Springen
 */
export function radGeometrie(federVorn: number, federHinten: number, stuetze = 1): RadGeo {
  const wegVorn = federVorn * 0.14;
  const wegHinten = federHinten * 0.12;
  const senk = 0.35 * wegVorn + 0.65 * wegHinten;
  const kippung = Math.atan((wegVorn - senk) / (RUHE.steuerUnten.x - TL.x));
  const c = Math.cos(kippung);
  const s = Math.sin(kippung);
  const drehen = (p: P): P => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c });
  const starr = (p: P): P => {
    const d = drehen({ x: p.x - TL.x, y: p.y - TL.y });
    return { x: TL.x + d.x, y: TL.y + d.y + senk };
  };

  const gabelAchse = drehen({ x: -Math.sin(GABEL_NEIGUNG), y: -Math.cos(GABEL_NEIGUNG) });
  const gabelOben = starr(RUHE.steuerUnten);
  // Die Vorderradnabe bleibt auf Radhöhe: So weit taucht die Gabel entlang ihrer Achse ein.
  const quer = { x: -gabelAchse.y, y: gabelAchse.x };
  const lang = (-RAD_R - gabelOben.y - quer.y * GABEL_VERSATZ) / -gabelAchse.y;
  const nabeVorn = { x: gabelOben.x - gabelAchse.x * lang + quer.x * GABEL_VERSATZ, y: -RAD_R };

  const schwingenlager = starr(RUHE.schwingenlager);
  const arm = Math.hypot(RUHE.nabeHinten.x - RUHE.schwingenlager.x, RUHE.nabeHinten.y - RUHE.schwingenlager.y);
  const dy = -RAD_R - schwingenlager.y;
  const nabeHinten = { x: schwingenlager.x - Math.sqrt(arm * arm - dy * dy), y: -RAD_R };

  const sattel = starr(RUHE.sitzrohrOben);
  const sattelRichtung = drehen({ x: -0.25, y: -0.968 });
  const hoch = 0.13 + 0.19 * Math.max(0, Math.min(1, stuetze));
  const steuerkopf = starr(RUHE.steuerOben);
  return {
    radR: RAD_R,
    kippung,
    nabeHinten,
    nabeVorn,
    tretlager: { x: TL.x, y: TL.y + senk },
    schwingenlager,
    sattel,
    sattelRichtung,
    sitz: { x: sattel.x + sattelRichtung.x * hoch, y: sattel.y + sattelRichtung.y * hoch },
    gabelAchse,
    gabelOben,
    steuerkopf,
    oberEnde: starr({ x: 0.345, y: -1.06 }),
    klemme: starr(RUHE.klemme),
    lenker: starr(RUHE.griff),
    stuetze,
    wegVorn,
    wegHinten,
  };
}
