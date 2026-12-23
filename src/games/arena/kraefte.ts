import type { Zufall } from '../../core/rng';

/** Die Kräfte, von denen man nach jedem Raum eine aus dreien wählt. `hoechstens` sagt, wie oft sie sich stapeln lässt. */
export const KRAEFTE = {
  kraft: { titel: 'Mehr Wumms', text: 'Jede Kugel macht ein Viertel mehr Schaden.', hoechstens: 5 },
  takt: { titel: 'Schnellfeuer', text: 'Du schießt deutlich schneller.', hoechstens: 4 },
  doppel: { titel: 'Doppelkugel', text: 'Eine Kugel mehr nach vorn.', hoechstens: 2 },
  faecher: { titel: 'Fächer', text: 'Zwei Kugeln schräg zur Seite.', hoechstens: 2 },
  rueck: { titel: 'Rückschuss', text: 'Eine Kugel fliegt nach hinten.', hoechstens: 1 },
  abprall: { titel: 'Flummi', text: 'Kugeln prallen zweimal von Wänden ab.', hoechstens: 1 },
  durch: { titel: 'Durchschlag', text: 'Kugeln fliegen durch Gegner hindurch.', hoechstens: 1 },
  blitz: { titel: 'Blitzkette', text: 'Treffer springen auf den Nächsten über.', hoechstens: 2 },
  eis: { titel: 'Frostfarbe', text: 'Getroffene Gegner werden langsam.', hoechstens: 1 },
  sucher: { titel: 'Spürnase', text: 'Kugeln biegen zum Ziel ab.', hoechstens: 1 },
  kugel: { titel: 'Begleiter', text: 'Eine Kugel kreist um dich herum.', hoechstens: 3 },
  glueck: { titel: 'Volltreffer', text: 'Manche Kugeln treffen doppelt so stark.', hoechstens: 3 },
  schuhe: { titel: 'Turboschuhe', text: 'Du läufst schneller.', hoechstens: 2 },
  schild: { titel: 'Seifenblase', text: 'Fängt in jedem Raum einen Treffer ab.', hoechstens: 1 },
  super: { titel: 'Superlader', text: 'Deine Superkraft lädt schneller.', hoechstens: 2 },
  herz: { titel: 'Extraherz', text: 'Ein Herz mehr, und eins wird geheilt.', hoechstens: 3 },
  heilen: { titel: 'Pflaster', text: 'Heilt zwei Herzen.', hoechstens: 99 },
} as const;
export type Kraft = keyof typeof KRAEFTE;
export const KRAFT_IDS = Object.keys(KRAEFTE) as Kraft[];

export type Besitz = Record<Kraft, number>;
export const keineKraft = () => Object.fromEntries(KRAFT_IDS.map((k) => [k, 0])) as Besitz;

/** Drei verschiedene, keine schon volle. Das Pflaster gibt es nur, wenn etwas fehlt, und dann eher. */
export function angebot(b: Besitz, fehlend: number, z: Zufall): Kraft[] {
  const topf = KRAFT_IDS.filter((k) => b[k] < KRAEFTE[k].hoechstens && k !== 'heilen');
  const wahl: Kraft[] = [];
  if (fehlend >= 2 && z.zahl() < 0.55) wahl.push('heilen');
  while (wahl.length < 3 && topf.length) wahl.push(topf.splice(z.ganzzahl(topf.length), 1)[0]!);
  while (wahl.length < 3) wahl.push('heilen');
  return wahl;
}
