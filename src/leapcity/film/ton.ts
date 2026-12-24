/**
 * Der Ton zum Vorspann, mit dem Klang des Spiels gerechnet. Nur Werkzeug: Diese Datei wird nirgends eingebunden, `werkzeuge/film/ton.html` ruft sie auf.
 * Gerechnet wird ohne Echtzeit; alle 50 ms hält der Rechner an und das Spiel plant wie sonst auch seine nächsten Noten.
 */
import { klangBauen, type Klang } from '../klang';

import { SCHLAG } from './schnitt';
type Laut = Parameters<Klang['an']>[0];
/** Auf welchem Schlag was zu hören ist. */
const LAUTE: readonly (readonly [number, Laut, number])[] = [
  [0.6, 'turmuhr', 3], [6, 'feder', 1], [7.5, 'feder', 1], [9, 'feder', 1], [12.2, 'perfekt', 1], [15.6, 'schwung', 1],
  [26, 'sprung', 1], [28, 'schwung', 1], [31.6, 'sauber', 1], [32.3, 'stuetz', 1], [34.4, 'sprung', 0.8], [35.6, 'schwung', 1],
  [37.2, 'huepf', 1], [38.6, 'punkt', 1], [40.2, 'huepf', 1], [42.4, 'punkt', 1], [43, 'ansage', 1], [47.4, 'perfekt', 1],
];
(globalThis as unknown as { __ton: unknown }).__ton = async (sek: number, versatz = 0.1): Promise<number[][]> => {
  const rate = 44100;
  let offen: OfflineAudioContext | null = null;
  const Echt = window.OfflineAudioContext;
  (window as unknown as { AudioContext: unknown }).AudioContext = function () { offen = new Echt(2, Math.ceil((sek + versatz) * rate), rate); Object.defineProperty(offen, 'state', { get: () => 'running' }); return offen; };
  const k = klangBauen()!; const c = offen! as OfflineAudioContext;
  k.laut(0.75, 0.55);
  const lage = (t: number) => k.lage({ tempo: 0, schwung: t < 15.6 * SCHLAG ? 0.15 : t < 43 * SCHLAG ? 1 : 0.8, luft: false, regen: 0, hoehe: 0, stumm: false, stueck: 'theater', nacht: t < 15 * SCHLAG, leute: 0, brunnen: 0, kutsche: 0 });
  const rest = LAUTE.map((q) => [...q] as [number, Laut, number]);
  // Erst schlägt nur die Turmuhr. Das Klavier setzt auf Schlag 8 ein, so fällt der Beat genau auf das erste Bild der Stadt.
  const ab = 8 * SCHLAG;
  const schritt = () => { const t = c.currentTime; if (t >= ab - 0.001) lage(t - versatz); while (rest[0] && rest[0][0] * SCHLAG <= t - versatz) { const [, n, w] = rest.shift()!; k.an(n, w); } };
  for (let t = 0.05 + (ab % 0.05); t < sek; t += 0.05) void c.suspend(t).then(() => { schritt(); return Echt.prototype.resume.call(c); });
  const b = await c.startRendering();
  return [0, 1].map((i) => Array.from(b.getChannelData(i).subarray(Math.floor(versatz * rate)), (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)));
};
