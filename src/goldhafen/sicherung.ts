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
const aufheben = (g: Gespeichert) => { void tresorLesen<Gespeichert[]>('goldhafen-alte').then((q) => tresorSchreiben('goldhafen-alte', [g, ...(Array.isArray(q) ? q : []).filter((r) => r.stadt !== g.stadt)].slice(0, 5))); };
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
  const fremdesBeiseite = () => { const [k, g] = [kontoJetzt(), holen()]; if (k && g.wer && g.wer !== k.benutzerId) { aufheben(g); setzen(null); } };
  const vergleichen = (hier: Gespeichert, dort: Gespeichert) => {
    if (!dort || typeof dort !== 'object' || !dort.welt || !Array.isArray(dort.bauten)) return;
    if (besserer(hier, dort) !== dort) return;
    if (hier.stadt !== dort.stadt && hier.bauten.length > 2) aufheben(hier);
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
    neuanfang() { aufheben(holen()); vorher = true; },
    ende() { ablegen(holen()); if (kontoJetzt() && fassung !== null) void spielstandSichern('goldhafen', holen(), fassung, vorher).catch(() => {}); weg = true; abmelden(); },
  };
}
