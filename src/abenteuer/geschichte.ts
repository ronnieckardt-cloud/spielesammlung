import type { Sammelstueck } from './welt';
import type { Dialog, Zeile } from './mission';

/**
 * Wie es nach Kurts Werkzeug weitergeht: Wer hat die Kiste aufgemacht?
 *
 * Eine **Kette von Schritten**, rein und ohne Uhr. Jeder Schritt ist entweder ein Gespräch, etwas zum Einsammeln oder
 * eine Fährte (dasselbe in fester Reihenfolge). Mehr Arten braucht es nicht: Die Abwechslung steckt darin, wo man
 * hinmuss und wer einen begleitet. Es gibt keinen Bösewicht und keine Frist.
 */

export type Ding = 'apfel' | 'spur' | 'birne' | 'spiegel' | 'kabel';
export type Schritt =
  | { art: 'reden'; wer: string; ziel: string; dialog: Dialog; xp: number }
  | { art: 'suchen' | 'faehrte'; ziel: string; stuecke: readonly (Sammelstueck & { ding: Ding })[]; xp: number }
  | { art: 'struppi'; ziel: string; dialog: Dialog; xp: number };

const z = (wer: string, ...texte: string[]): Zeile[] => texte.map((text) => ({ wer, text }));
const d = (ding: Ding, nr: number, x: number, zz: number, y = 0.7) => ({ id: `${ding}-${nr}`, ding, x, y, z: zz });

const LEO = 'Leo';
const WILMA = 'Wilma Wurzel';
const BRUMMEL = 'Frau Brummel';
const MIMI = 'Mimi Funke';
const KNUT = 'Käpt’n Knut';
const KURT = 'Kurt Zange';

export const SCHRITTE: readonly Schritt[] = [
  {
    art: 'reden', wer: 'leo', ziel: 'Leo weiß etwas. Sprich mit ihm', xp: 15,
    dialog: {
      zeilen: [
        ...z(LEO, 'Pst! Du suchst den mit der Taschenlampe, oder?', 'Der ist durch den Stadtpark gelaufen. Aber da passt Struppi auf.', 'Struppi mag niemanden. Außer Würstchen. Wilma am Markt hat welche.'),
      ],
      antworten: [
        { text: 'Dann auf zum Markt!', erwiderung: { wer: LEO, text: 'Nordosten, hinter dem Buchladen. Bring mir eins mit!' } },
        { text: 'Und du kommst nicht mit?', erwiderung: { wer: LEO, text: 'Ich? Ich muss hier … äh … den Zebrastreifen bewachen.' } },
      ],
    },
  },
  {
    art: 'reden', wer: 'wilma', ziel: 'Geh zu Wilma auf den Markt', xp: 15,
    dialog: {
      zeilen: z(WILMA, 'Ein Würstchen für Struppi? Gern, mein Schatz.', 'Aber erst: Mir sind drei Äpfel vom Stand gerollt. Kreuz und quer über den Markt!', 'Sammelst du sie mir ein?'),
    },
  },
  { art: 'suchen', ziel: 'Sammle Wilmas Äpfel', xp: 20, stuecke: [d('apfel', 1, 19.6, -24, 0.4), d('apfel', 2, 30.4, -20.2, 0.4), d('apfel', 3, 24.2, -30, 0.4)] },
  {
    art: 'reden', wer: 'wilma', ziel: 'Bring Wilma die Äpfel', xp: 20,
    dialog: { zeilen: z(WILMA, 'Alle drei, und keine Druckstelle. Du bist ein Goldstück!', 'Hier, das beste Würstchen der Stadt. Halt es Struppi einfach hin.', 'Und lauf nicht weg. Weglaufen findet er lustig.') },
  },
  {
    art: 'struppi', ziel: 'Gib Struppi das Würstchen (Parktor)', xp: 40,
    dialog: { zeilen: [...z('Struppi', 'Wuff? … Schnüff schnüff.', 'WUFF!'), { wer: 'Du', text: 'Ich glaube, wir sind jetzt Freunde.' }] },
  },
  {
    art: 'reden', wer: 'nachbarin', ziel: 'Zeig Struppi Frau Brummel', xp: 15,
    dialog: {
      zeilen: z(BRUMMEL, 'Huch! Der beißt doch? … Nein? … Na, der ist ja weich.', 'Hier, das lag heute Nacht vor meiner Tür. Ein Handschuh voller Glitzerstaub.', 'Lass ihn mal dran riechen. Marder glitzern nicht. Ich habe mich wohl geirrt.'),
      antworten: [
        { text: 'Struppi, such!', erwiderung: { wer: 'Struppi', text: 'Wuff wuff!' } },
        { text: 'Sie irren sich doch nie?', erwiderung: { wer: BRUMMEL, text: 'Einmal im Jahr. Heute war’s so weit.' } },
      ],
    },
  },
  {
    art: 'faehrte', ziel: 'Folge der Glitzerspur mit Struppi', xp: 60,
    stuecke: [d('spur', 1, -15.6, 5.3, 0.3), d('spur', 2, -22, 15.4, 0.3), d('spur', 3, -20.6, 24.6, 0.3), d('spur', 4, 0, 36, 0.3), d('spur', 5, 22, 24, 0.3), d('spur', 6, 35.6, 5.4, 0.3), d('spur', 7, 51, -8, 0.3), d('spur', 8, 53.4, -29.4, 0.3)],
  },
  {
    art: 'reden', wer: 'mimi', ziel: 'Da ist jemand am Leuchtturm!', xp: 40,
    dialog: {
      zeilen: z(MIMI, 'Oh nein. Ihr habt mich gefunden.', 'Ja, ich war an Kurts Kiste. Ich wollte alles zurückbringen, ehrlich!', 'Der Leuchtturm ist seit drei Jahren dunkel. Käpt’n Knut sagt, das sei nicht schlimm. Ist es aber.', 'Ich repariere ihn. Heimlich, als Überraschung. Mir fehlen nur noch drei Teile.'),
      antworten: [
        { text: 'Ich helfe dir!', erwiderung: { wer: MIMI, text: 'Wirklich? Eine Glühbirne, ein Spiegel und ein Kabel. Nimm lieber das Auto!' } },
        { text: 'Und das Schloss von Kurt?', erwiderung: { wer: MIMI, text: 'Repariere ich danach. Versprochen! Ich brauche Birne, Spiegel und Kabel.' } },
      ],
    },
  },
  {
    art: 'suchen', ziel: 'Teile für den Leuchtturm', xp: 60,
    stuecke: [d('birne', 1, 30.6, 27.6), d('spiegel', 1, -14.4, -50.4), d('kabel', 1, -25.4, -17.6)],
  },
  {
    art: 'reden', wer: 'mechaniker', ziel: 'Frag Kurt, ob er den Schalter hat', xp: 20,
    dialog: {
      zeilen: z(KURT, 'Mimi war das? Die kleine Mimi Funke?', 'Hm. Für den alten Leuchtturm also. Dann hätte sie doch nur fragen müssen!', 'Hier, der große Hauptschalter. Lag seit Jahren unter meinem Rasenmäher.'),
    },
  },
  {
    art: 'reden', wer: 'mimi', ziel: 'Bring alles zu Mimi am Leuchtturm', xp: 30,
    dialog: { zeilen: z(MIMI, 'Alles da, sogar der Schalter! Moment … hier rein, da drehen …', 'Fertig. Aber einschalten soll ihn der Käpt’n. Holst du ihn dazu?') },
  },
  {
    art: 'reden', wer: 'knut', ziel: 'Hol Käpt’n Knut dazu', xp: 200,
    dialog: { zeilen: z(KNUT, 'Was soll ich? Einen Schalter drücken? Ich alter Seebär?', '…', 'Bei allen Möwen. Er leuchtet!', 'Dreißig Jahre war ich Leuchtturmwärter. Heute ist der schönste Abend von allen.') },
  },
];

export type Geschichte = { schritt: number; gefunden: string[] };
export const GESCHICHTE_ANFANG: Geschichte = { schritt: 0, gefunden: [] };
/** Ab hier begleitet einen Struppi. */
const STRUPPI = SCHRITTE.findIndex((s) => s.art === 'struppi');

export const struppiIstFreund = (g: Geschichte): boolean => g.schritt > STRUPPI;
export const zuEnde = (g: Geschichte): boolean => g.schritt >= SCHRITTE.length;
export const schritt = (g: Geschichte): Schritt | null => SCHRITTE[g.schritt] ?? null;

export function geschichteBereinigen(roh: unknown): Geschichte {
  const q = (roh ?? {}) as Partial<Geschichte>;
  const nr = typeof q.schritt === 'number' && Number.isInteger(q.schritt) ? Math.max(0, Math.min(SCHRITTE.length, q.schritt)) : 0;
  const s = SCHRITTE[nr];
  const erlaubt = new Set(s && 'stuecke' in s ? s.stuecke.map((t) => t.id) : []);
  const gefunden = Array.isArray(q.gefunden) ? [...new Set(q.gefunden.filter((i): i is string => typeof i === 'string' && erlaubt.has(i)))] : [];
  // Alles gefunden, aber nicht weitergezählt: Das gäbe einen Schritt, den man nie mehr abschließen kann.
  if (erlaubt.size > 0 && gefunden.length >= erlaubt.size) return { schritt: nr + 1, gefunden: [] };
  return { schritt: nr, gefunden };
}

/** Was gerade in der Welt liegt. Bei einer Fährte immer nur die nächste Spur. */
export function liegtDa(g: Geschichte): readonly (Sammelstueck & { ding: Ding })[] {
  const s = schritt(g);
  if (!s || !('stuecke' in s)) return [];
  const offen = s.stuecke.filter((t) => !g.gefunden.includes(t.id));
  return s.art === 'faehrte' ? offen.slice(0, 1) : offen;
}

export type Folge = { nachher: Geschichte; dialog: Dialog | null; xp: number };
const weiter = (g: Geschichte): Geschichte => ({ schritt: g.schritt + 1, gefunden: [] });

/** `wer` ist eine NPC-Kennung oder `struppi`. `null`: Diese Figur hat zur Geschichte gerade nichts zu sagen. */
export function sprechen(g: Geschichte, wer: string): Folge | null {
  const s = schritt(g);
  if (!s) return null;
  if ((s.art === 'reden' && s.wer === wer) || (s.art === 'struppi' && wer === 'struppi')) return { nachher: weiter(g), dialog: s.dialog, xp: s.xp };
  return null;
}

export function aufheben(g: Geschichte, id: string): Folge {
  const s = schritt(g);
  if (!s || !('stuecke' in s) || !liegtDa(g).some((t) => t.id === id)) return { nachher: g, dialog: null, xp: 0 };
  const gefunden = [...g.gefunden, id];
  if (gefunden.length >= s.stuecke.length) return { nachher: weiter(g), dialog: null, xp: s.xp };
  return { nachher: { ...g, gefunden }, dialog: null, xp: 0 };
}

export function geschichteZiel(g: Geschichte): string | null {
  const s = schritt(g);
  if (!s) return null;
  return 'stuecke' in s ? `${s.ziel}: ${g.gefunden.length} von ${s.stuecke.length}` : s.ziel;
}

/** Was die Leute sagen, wenn sie gerade nicht an der Reihe sind. Der zweite Satz gilt, sobald der Leuchtturm leuchtet. */
const PLAUDERN: Record<string, readonly [string, readonly string[], readonly string[]]> = {
  wilma: [WILMA, ['Frisches Obst, frisches Gemüse! Und Würstchen, falls jemand fragt.', 'Oben auf dem Brunnen glitzert was. Ich komm da nicht hoch.'], ['Der Leuchtturm strahlt bis auf meinen Marktstand. Jetzt verkaufe ich auch nachts Äpfel!']],
  knut: [KNUT, ['Moin. Schöner Turm, was? Leuchtet nur nicht mehr.', 'Von den Kisten da drüben hat man den besten Blick. Früher bin ich da hochgesprungen.'], ['Hörst du das? Nein? Eben. Ein zufriedener Leuchtturm macht kein Geräusch.']],
  mimi: [MIMI, ['Äh … ich angle hier nur. Ohne Angel. Ganz normal.'], ['Als Nächstes baue ich einen Raketenrasenmäher. Kurt hat schon Ja gesagt!']],
  mechaniker: [KURT, ['Alles wieder da, dank dir.', 'Wenn du den findest, der das war — der schuldet mir ein Schloss.'], ['Mimi hat mir ein neues Schloss gebaut. Es singt, wenn man es öffnet. Leider.']],
  nachbarin: [BRUMMEL, ['Kurts Werkzeug ist wieder da? Dann war’s doch der Marder.'], ['Ein Leuchtturm, der leuchtet! Jetzt sehe ich endlich, was nachts hier los ist.']],
  leo: [LEO, ['Hast du schon alle Sterne? Achtundvierzig sollen es sein!', 'Einer liegt oben im Baumhaus. Über die Kisten kommst du hoch.'], ['Du bist jetzt der berühmteste Mensch der Stadt. Nach mir.']],
};
export function plaudern(wer: string, ende: boolean): Dialog {
  const p = PLAUDERN[wer];
  return { zeilen: p ? z(p[0], ...(ende ? p[2] : p[1])) : [{ wer: '?', text: '…' }] };
}
