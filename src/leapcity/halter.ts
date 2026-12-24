import { kontoBeobachten, kontoJetzt, spielstandHolen, spielstandSichern, spielstandVerlauf } from '../shell/konto';
import { leapCityBesitzer, leapCityBesitzerSetzen, leapCityLesen, leapCitySchreiben } from '../shell/speicher';
import { speicherSichern, tresorLesen, tresorSchreiben } from '../shell/tresor';
import { kopieDazu, kopieFaellig, verschmelzen, type Kopie } from './sicherung';
import { STAND_NEU, standBereinigen, type Stand } from './stand';

/**
 * Hält den Spielstand an drei Orten: im kleinen Speicher des Geräts (sofort), als Kopie in der Datenbank des Geräts und im Konto (kurz danach).
 * Führend bleibt das Gerät, das Spiel wartet nie auf das Netz.
 */
export type Sicherungslage = 'ohne' | 'laeuft' | 'gesichert' | 'offen';
export type AlterStand = { am: number; woher: 'Gerät' | 'Konto'; stand: Stand };
const [SPIEL, KOPIE, ALTE] = ['leapcity', 'leapcity', 'leapcity-alte'];
/** So lange sammelt sich Neues, bevor es ins Konto geht. */
const SAMMELN = 12000;

export function halterBauen(holen: () => Stand, setzen: (s: Stand) => void, lageMelden: (l: Sicherungslage) => void) {
  let [geschrieben, fassung, offen, laeuft, noch, weg]: [number, number | null, boolean, boolean, boolean, boolean] = [holen().stempel, null, false, false, false, false];
  let uhr = 0;
  let vorher = false;
  let xpKopie = -1;
  let alte: Promise<Kopie[]> = tresorLesen<Kopie[]>(ALTE).then((q) => (Array.isArray(q) ? q : []));
  const aufheben = (s: Stand, immer = false) => {
    if (!s.begonnen) return;
    alte = alte.then((q) => {
      const jetzt = Date.now();
      if (!immer && !kopieFaellig(q[0], jetzt, xpKopie, s.xp)) return q;
      xpKopie = s.xp;
      const neu = kopieDazu(q, { am: jetzt, stand: s });
      void tresorSchreiben(ALTE, neu);
      return neu;
    });
  };
  const ablegen = (s: Stand) => { geschrieben = s.stempel; leapCitySchreiben(s); void tresorSchreiben(KOPIE, { besitzer: leapCityBesitzer(), stand: s }); };
  const uebernehmen = (s: Stand) => { const jetzt = holen(); const m = verschmelzen(jetzt, s); if (m !== jetzt) { if (m.spiel !== jetzt.spiel) aufheben(jetzt, true); ablegen(m); setzen(m); } return m; };

  async function hochladen(): Promise<void> {
    window.clearTimeout(uhr); uhr = 0;
    if (!kontoJetzt()) { lageMelden('ohne'); return; }
    if (laeuft) { noch = true; return; }
    laeuft = true; lageMelden('laeuft');
    try {
      for (let i = 0; i < 4; i++) {
        const s = holen();
        const wer = kontoJetzt()?.benutzerId;
        // Ein leerer Stand kommt nie ins Konto, er holt höchstens den von dort.
        const q = s.begonnen ? await spielstandSichern(SPIEL, s, fassung, vorher) : await spielstandHolen(SPIEL);
        if (weg || wer !== kontoJetzt()?.benutzerId) return;
        if (!q) break;
        fassung = q.fassung;
        if (s.begonnen && q.gesichert) { vorher = false; offen = holen() !== s; break; }
        uebernehmen(standBereinigen(q.stand));
        if (!s.begonnen) break;
      }
      lageMelden(fassung === null && offen ? 'offen' : 'gesichert');
    } catch { offen = true; if (!weg) lageMelden('offen'); } finally {
      laeuft = false;
      if (!weg && (noch || (offen && !uhr))) { uhr = window.setTimeout(() => void hochladen(), noch ? 500 : 60000); noch = false; }
    }
  }
  /** Jemand hat sich angemeldet: Liegt hier der Stand eines anderen, kommt er zu den alten, nicht in das fremde Konto. */
  const kontoDa = () => {
    const k = kontoJetzt();
    fassung = null;
    if (!k) { lageMelden('ohne'); return; }
    const b = leapCityBesitzer();
    if (b && b !== k.benutzerId) { aufheben(holen(), true); leapCityBesitzerSetzen(k.benutzerId); const leer: Stand = { ...STAND_NEU, musik: holen().musik, effekte: holen().effekte, blick: holen().blick }; ablegen(leer); setzen(leer); }
    else leapCityBesitzerSetzen(k.benutzerId);
    void hochladen();
  };
  const abmelden = kontoBeobachten(kontoDa);
  const wiederDa = () => { if (offen || uhr) void hochladen(); };
  window.addEventListener('online', wiederDa);

  return {
    /** Einmal beim Öffnen. Ist der kleine Speicher leer, obwohl die Kopie noch da ist, kommt der Stand von dort zurück. */
    async start(): Promise<void> {
      speicherSichern();
      const k = await tresorLesen<{ besitzer: string | null; stand: unknown }>(KOPIE);
      if (weg) return;
      if (k && typeof k === 'object' && (k.besitzer ?? null) === leapCityBesitzer()) uebernehmen(standBereinigen(k.stand));
      else if (k && typeof k === 'object' && !leapCityBesitzer() && !holen().begonnen) { if (k.besitzer) leapCityBesitzerSetzen(k.besitzer); uebernehmen(standBereinigen(k.stand)); }
      // Die Kopie entsteht schon beim Öffnen, nicht erst beim nächsten Fund.
      if (holen().begonnen) void tresorSchreiben(KOPIE, { besitzer: leapCityBesitzer(), stand: holen() });
      aufheben(holen());
      kontoDa();
    },
    /** Speichert und gibt zurück, was wirklich gilt: Hat ein zweites Fenster inzwischen gespeichert, ist dessen Fortschritt mit dabei. */
    speichern(s: Stand): Stand {
      let n: Stand = { ...s, stempel: Math.max(Date.now(), s.stempel + 1) };
      const platte = leapCityLesen() as Partial<Stand> | null;
      if (platte && typeof platte === 'object' && platte.stempel !== geschrieben && (platte.stempel ?? 0) > 0) n = verschmelzen(n, standBereinigen(platte));
      ablegen(n);
      aufheben(n);
      offen = true;
      if (!uhr) uhr = window.setTimeout(() => void hochladen(), SAMMELN);
      return n;
    },
    /** Vor allem, was den jetzigen Stand ersetzt. */
    vorErsetzen(): void { aufheben(holen(), true); vorher = true; },
    sofort(): void { if (offen) void hochladen(); },
    async alteStaende(): Promise<AlterStand[]> {
      const hier = (await alte).map((q): AlterStand => ({ am: q.am, woher: 'Gerät', stand: standBereinigen(q.stand) }));
      const dort = kontoJetzt() ? (await spielstandVerlauf(SPIEL).catch(() => [])).map((q): AlterStand => ({ am: Date.parse(q.gesichert_am), woher: 'Konto', stand: standBereinigen(q.stand) })) : [];
      return [...hier, ...dort].filter((q) => q.stand.begonnen && q.am > 0).sort((a, b) => b.am - a.am);
    },
    ende(): void { weg = true; window.clearTimeout(uhr); abmelden(); window.removeEventListener('online', wiederDa); if (offen && kontoJetzt()) void spielstandSichern(SPIEL, holen(), fassung, vorher).catch(() => {}); },
  };
}
export type Halter = ReturnType<typeof halterBauen>;
