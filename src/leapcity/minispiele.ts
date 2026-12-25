import type { Auftrag } from './auftrag';
import { BUDEN, amBoden, type Ort } from './orte';
import { BOLZPLATZ } from './dinge';
import { PARTIEN } from './fussball';
import { SCHICHTEN, type Schicht } from './wurst';

/** Fußball und Bratwurststand als Aufträge — rein. Ihre Sterne liegen im Spielstand bei denen vom Wasser (`stand.wasser`). */
export type Minispiel = { id: string; name: string; text: string; ort: Ort; auftrag: Auftrag };
const mach = (id: string, name: string, text: string, ort: Ort, stufe: Auftrag['stufen'][number]): Minispiel => ({ id, name, text, ort, auftrag: { id, titel: name, start: ort, xp: 40, stufen: [stufe] } });
/** Neben dem Stand, damit „Bratwurst kaufen“ ein eigenes Angebot bleibt. */
const neben = (s: Schicht): Ort => { const b = BUDEN.find((q) => q.id === s.bude)!; const [c, n] = [Math.cos(b.blick), Math.sin(b.blick)]; const q = PLATZ_NEBEN[s.id]!; return amBoden(b.x + c * q[0] - n * q[1], b.z + n * q[0] + c * q[1]); };
const PLATZ_NEBEN: Record<string, readonly [number, number]> = { 'j-wurst1': [3, -7.8], 'j-wurst2': [3.8, -9.8], 'j-wurst3': [5.2, 6.6] };
const RAND = [amBoden(BOLZPLATZ.x - 9, BOLZPLATZ.z + BOLZPLATZ.t / 2 + 2), amBoden(BOLZPLATZ.x, BOLZPLATZ.z + BOLZPLATZ.t / 2 + 2), amBoden(BOLZPLATZ.x + 9, BOLZPLATZ.z + BOLZPLATZ.t / 2 + 2)];
export const MINISPIELE: readonly Minispiel[] = [
  ...PARTIEN.map((p, i) => mach(p.id, `Fußball: gegen ${p.gegen}`, `${p.dauer} Sekunden, ${p.leute} Gegner und ein Torwart, ${['', 'leicht', 'mittel', 'schwer'][p.schwer]}`, RAND[i]!, { art: 'fussball', ziel: `Gegen ${p.gegen}`, partie: p })),
  ...SCHICHTEN.map((s) => mach(s.id, `Bratwurst: ${s.name}`, `Wurst vom Rost, Senf drauf, verkaufen. ${['', 'Leicht', 'Mittel', 'Schwer'][s.schwer]}`, neben(s), { art: 'wurst', ziel: 'Bedien die Leute', schicht: s })),
];
