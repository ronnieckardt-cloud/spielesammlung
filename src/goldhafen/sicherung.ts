import { kontoBeobachten, kontoJetzt, spielstandHolen, spielstandSichern } from '../shell/konto';
import { goldhafenSchreiben } from '../shell/speicher';
import { tresorLesen, tresorSchreiben } from '../shell/tresor';
import type { Gespeichert } from './stand';

/**
 * Die Stadt liegt an drei Orten: im kleinen Speicher, als Kopie im Tresor des Geräts und im Konto. Führend ist das Gerät, gespielt wird nie auf das Netz wartend.
 *
 * Zwei Städte lassen sich nicht vereinen wie Fundstücke. Es gewinnt darum immer eine ganz, die andere wird aufgehoben.
 */
const zeit = (g: Gespeichert) => (typeof g.welt['zeit'] === 'number' ? (g.welt['zeit'] as number) : 0);
export function besserer(a: Gespeichert, b: Gespeichert): Gespeichert {
  // Wer bewusst neu angefangen hat, will nicht die alte Stadt zurückbekommen.
  if (a.stadt !== b.stadt) { if (a.ersetzt?.includes(b.stadt)) return a; if (b.ersetzt?.includes(a.stadt)) return b; }
  return zeit(b) > zeit(a) + 0.5 ? b : a;
}
/** Beiseitegelegte Städte, die neueste vorn. */
export const alteStaedte = async (): Promise<Gespeichert[]> => { const q = await tresorLesen<Gespeichert[]>('goldhafen-alte'); return (Array.isArray(q) ? q : []).filter((g) => g && typeof g === 'object' && Array.isArray(g.bauten) && !!g.welt); };
const aufheben = async (g: Gespeichert, ohne?: number) => { await tresorSchreiben('goldhafen-alte', [g, ...(await alteStaedte()).filter((r) => r.stadt !== g.stadt && r.stadt !== ohne)].slice(0, 5)); };
/** Eine alte Stadt bekommt beim Zurückholen eine neue Kennung und löst die jetzige ab. Sonst wüsste ein zweites Gerät nicht, welche von beiden gerade gilt. */
export const wiederbelebt = (g: Gespeichert, jetzige: Gespeichert, kennung: number): Gespeichert => ({ ...g, stadt: kennung, ersetzt: [...new Set([jetzige.stadt, g.stadt, ...(jetzige.ersetzt ?? []), ...(g.ersetzt ?? [])])].slice(0, 20) });
export type Lage = 'laeuft' | 'gesichert' | 'offen';

/** `holen` packt die laufende Stadt ein, `setzen` tauscht sie aus. */
export function sicherungBauen(holen: () => Gespeichert, setzen: (g: Gespeichert | null) => void, melden: (l: Lage) => void) {
  let [fassung, weg, laeuft, zuletzt, vorher]: [number | null, boolean, boolean, number, boolean] = [null, false, false, 0, false];
  const ablegen = (g: Gespeichert) => { const wer = kontoJetzt()?.benutzerId ?? g.wer; const q = { ...g, wer }; goldhafenSchreiben(q); void tresorSchreiben('goldhafen', q); return q; };
  async function hochladen(): Promise<void> {
    if (laeuft || weg || !kontoJetzt()) return;
    fremdesBeiseite();
    laeuft = true; zuletzt = Date.now(); melden('laeuft');
    try {
      for (let i = 0; i < 4; i++) {
        const wer = kontoJetzt()?.benutzerId;
        const g = holen();
        if (fassung === null) {
          // Zuerst nachsehen, was schon da ist. Eine gerade erst begonnene Stadt darf nie eine große verdrängen.
          const q = await spielstandHolen('goldhafen');
          if (weg || wer !== kontoJetzt()?.benutzerId) return;
          if (q) { fassung = q.fassung; vergleichen(g, q.stand as Gespeichert); }
        }
        const h = holen();
        if (!h.wege.length && h.bauten.length < 2 && fassung === null) break;
        const q = await spielstandSichern('goldhafen', h, fassung, vorher);
        if (weg || wer !== kontoJetzt()?.benutzerId) return;
        fassung = q.fassung;
        if (q.gesichert) { vorher = false; break; }
        vergleichen(h, q.stand as Gespeichert);
      }
      melden('gesichert');
    } catch { if (!weg) melden('offen'); } finally { laeuft = false; }
  }
  /** Die Stadt eines anderen kommt zu den alten, nicht in das fremde Konto. */
  const fremdesBeiseite = () => { const [k, g] = [kontoJetzt(), holen()]; if (k && g.wer && g.wer !== k.benutzerId) { void aufheben(g); setzen(null); } };
  const vergleichen = (hier: Gespeichert, dort: Gespeichert) => {
    if (!dort || typeof dort !== 'object' || !dort.welt || !Array.isArray(dort.bauten)) return;
    if (besserer(hier, dort) !== dort) return;
    if (hier.stadt !== dort.stadt && hier.bauten.length > 2) void aufheben(hier);
    setzen(dort);
  };
  const abmelden = kontoBeobachten(() => {
    fassung = null;
    void hochladen();
  });
  return {
    sichern() { ablegen(holen()); if (Date.now() - zuletzt > 45000) void hochladen(); },
    jetzt: hochladen,
    /** Vor einem Neuanfang: Die alte Stadt bleibt aufgehoben, hier und im Konto. */
    neuanfang() { void aufheben(holen()); vorher = true; },
    /** Zwei Städte tauschen die Plätze: Die jetzige wird aufgehoben, die alte geht weiter. */
    async zurueckholen(g: Gespeichert) { const jetzige = holen(); await aufheben(jetzige, g.stadt); vorher = true; setzen(wiederbelebt(g, jetzige, Date.now())); void hochladen(); },
    ende() { ablegen(holen()); if (kontoJetzt() && fassung !== null) void spielstandSichern('goldhafen', holen(), fassung, vorher).catch(() => {}); weg = true; abmelden(); },
  };
}
