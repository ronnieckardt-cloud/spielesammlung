import type { Auftrag } from './auftrag';
import { BUDEN, amBoden, type Ort } from './orte';
import { BOLZPLATZ } from './dinge';
import { PARTIEN } from './fussball';
import { SCHICHTEN, type Schicht } from './wurst';
import { KASSENSCHICHTEN } from './kasse';
import { JAKOB, KASSE } from './bauplaene';
import { LIFTSCHICHTEN, OBEN } from './aufzug';
import { AUFZUG, imRaum } from './raeume';
import { VERSTECKSPIELE, type RevierId } from './versteck';

export const kassenPlatz = () => ({ ...imRaum('theater', KASSE.x, 0, KASSE.z), blick: KASSE.blick });

/** Der Blick aus dem Aufzug: unten der Eingang, ganz oben der zwölfte Stock, dazwischen sieht jeder Flur gleich aus. */
export const liftPlatz = (stock: number) => ({ ...imRaum('jakob', JAKOB.aufzug.x - 0.75, JAKOB.stock[stock === 0 ? 0 : stock === OBEN ? 2 : 1], JAKOB.aufzug.z), blick: Math.PI });

/** Fußball, Theaterkasse und Bratwurststand als Aufträge — rein. Ihre Sterne liegen im Spielstand bei denen vom Wasser (`stand.wasser`). */
export type Minispiel = { id: string; name: string; text: string; ort: Ort; /** Beginnt in einem Haus. */ drin?: Ort; auftrag: Auftrag };
const mach = (id: string, name: string, text: string, ort: Ort, stufe: Auftrag['stufen'][number]): Minispiel => ({ id, name, text, ort, auftrag: { id, titel: name, start: ort, xp: 40, stufen: [stufe] } });
/** Neben dem Stand, damit „Bratwurst kaufen“ ein eigenes Angebot bleibt. */
const neben = (s: Schicht): Ort => { const b = BUDEN.find((q) => q.id === s.bude)!; const [c, n] = [Math.cos(b.blick), Math.sin(b.blick)]; const q = PLATZ_NEBEN[s.id]!; return amBoden(b.x + c * q[0] - n * q[1], b.z + n * q[0] + c * q[1]); };
const PLATZ_NEBEN: Record<string, readonly [number, number]> = { 'j-wurst1': [3, -7.8], 'j-wurst2': [3.8, -9.8], 'j-wurst3': [5.2, 6.6] };
const RAND = [amBoden(BOLZPLATZ.x - 9, BOLZPLATZ.z + BOLZPLATZ.t / 2 + 2), amBoden(BOLZPLATZ.x, BOLZPLATZ.z + BOLZPLATZ.t / 2 + 2), amBoden(BOLZPLATZ.x + 9, BOLZPLATZ.z + BOLZPLATZ.t / 2 + 2)];
/** Je Schicht ein eigener Platz im Foyer und auf dem Stadtplan: Sonst verdeckte ein Angebot das andere. */
const VOR_DER_KASSE = ([[7, 15], [-1.5, 13.2], [-9.5, 18.4]] as const).map(([x, z]) => imRaum('theater', x, 0, z));
/** Ein paar Schritte vor der Aufzugtür, je Schicht ein Stockwerk. */
const VOR_DEM_AUFZUG = AUFZUG.map((o) => ({ ...o, x: o.x - 3.4 }));
const VOR_DEM_JAKOB = [amBoden(60, -266), amBoden(75, -266), amBoden(36, -266)];
const AUF_DEM_PLAN = [amBoden(-294, 9), amBoden(-294, 18), amBoden(-294, -9)];
/** Je Spiel ein eigener Fleck im Revier, acht Meter weg von allem anderen, was dort beginnt. */
const VERSTECKSTART: Record<string, readonly [number, number]> = { 'j-such1': [1, -2], 'j-such2': [-74, -146], 'j-such3': [-262, 4], 'j-hide1': [82, 58], 'j-hide2': [-42, 190], 'j-hide3': [-11, 4] };
export const VERSTECKNAME: Record<RevierId, string> = { markt: 'am Markt', herder: 'am Herderplatz', theater: 'am Theaterplatz', schloss: 'am Platz der Demokratie', frauenplan: 'am Frauenplan' };
export const MINISPIELE: readonly Minispiel[] = [
  ...VERSTECKSPIELE.map((q) => { const [x, z] = VERSTECKSTART[q.id]!; return mach(q.id, `Verstecken: ${q.name}`, q.text, amBoden(x, z), { art: 'versteck', ziel: q.spiel.art === 'suchen' ? 'Finde die Kinder' : 'Lass dich nicht finden', spiel: q.spiel }); }),
  ...PARTIEN.map((p, i) => mach(p.id, `Fußball: gegen ${p.gegen}`, `${p.dauer} Sekunden, ${p.leute} Gegner und ein Torwart, ${['', 'leicht', 'mittel', 'schwer'][p.schwer]}`, RAND[i]!, { art: 'fussball', ziel: `Gegen ${p.gegen}`, partie: p })),
  ...SCHICHTEN.map((s) => mach(s.id, `Bratwurst: ${s.name}`, `Wurst vom Rost, Senf drauf, verkaufen. ${['', 'Leicht', 'Mittel', 'Schwer'][s.schwer]}`, neben(s), { art: 'wurst', ziel: 'Bedien die Leute', schicht: s })),
  ...KASSENSCHICHTEN.map((s, i): Minispiel => ({ ...mach(s.id, `Theaterkasse: ${s.name}`, `Karten verkaufen und Rückgeld rechnen. ${['', 'Leicht', 'Mittel', 'Schwer'][s.schwer]}`, VOR_DER_KASSE[i]!, { art: 'kasse', ziel: 'Verkauf die Karten', schicht: s }), ort: AUF_DEM_PLAN[i]!, drin: VOR_DER_KASSE[i]! })),
  ...LIFTSCHICHTEN.map((s, i): Minispiel => ({ ...mach(s.id, `Aufzug: ${s.name}`, `Alle ans Ziel fahren, im Langen Jakob. ${['', 'Leicht', 'Mittel', 'Schwer'][s.schwer]}`, VOR_DEM_AUFZUG[i]!, { art: 'lift', ziel: 'Fahr die Leute ans Ziel', schicht: s }), ort: VOR_DEM_JAKOB[i]!, drin: VOR_DEM_AUFZUG[i]! })),
];
