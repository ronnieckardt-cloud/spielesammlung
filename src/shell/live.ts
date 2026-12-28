import { leitungsAdresse } from './server';
import { leitungsMerkmal } from './konto';

/**
 * Eine dauernde Leitung zu den anderen, die gerade dasselbe spielen (Supabase Realtime, von Hand gesprochen: Es sind vier Sorten Nachrichten).
 *
 * Sie wird nur geöffnet, wenn wirklich jemand da ist, und nichts wartet je auf sie. Bricht sie ab, kommt sie von selbst wieder, immer
 * seltener. Wer mithören und senden darf, prüft der Server bei der Anmeldung am Thema.
 */
export type Leitung = { senden(was: string, inhalt: object): boolean; steht(): boolean; zu(): void };
export function leitungBauen(thema: string, an: (was: string, inhalt: Record<string, unknown>) => void, bereit: () => void): Leitung {
  let [w, da, weg, versuche, nr]: [WebSocket | null, boolean, boolean, number, number] = [null, false, false, 0, 0];
  let [herz, wieder, merkmal] = [0, 0, ''];
  const topic = `realtime:${thema}`;
  const schicken = (event: string, payload: object, t = topic) => { if (w?.readyState === 1) w.send(JSON.stringify({ topic: t, event, payload, ref: String(++nr), join_ref: '1' })); };
  const nochmal = () => { da = false; window.clearInterval(herz); if (weg || wieder) return; wieder = window.setTimeout(() => { wieder = 0; void auf(); }, Math.min(30000, 1000 * 2 ** versuche++)); };
  async function auf() {
    if (weg || document.hidden || w) return;
    const m = await leitungsMerkmal().catch(() => null);
    if (weg || w) return;
    if (!m) { nochmal(); return; }
    merkmal = m;
    const s = (w = new WebSocket(leitungsAdresse()));
    s.onopen = () => {
      schicken('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: true }, access_token: merkmal });
      herz = window.setInterval(() => { schicken('heartbeat', {}, 'phoenix'); void leitungsMerkmal().then((n) => { if (n && n !== merkmal) { merkmal = n; schicken('access_token', { access_token: n }); } }).catch(() => {}); }, 25000);
    };
    s.onmessage = (e) => {
      let q: { topic?: string; event?: string; payload?: Record<string, unknown> };
      try { q = JSON.parse(String(e.data)); } catch { return; }
      if (q.topic !== topic) return;
      if (q.event === 'phx_reply' && !da) { if (q.payload?.['status'] === 'ok') { da = true; versuche = 0; bereit(); } else s.close(); }
      else if (q.event === 'phx_error' || q.event === 'phx_close') s.close();
      else if (q.event === 'broadcast') { const i = q.payload?.['payload']; if (i && typeof i === 'object') an(String(q.payload?.['event'] ?? ''), i as Record<string, unknown>); }
    };
    s.onclose = () => { if (w === s) { w = null; nochmal(); } };
    s.onerror = () => s.close();
  }
  // Weggelegt ist weg: iOS friert die Leitung sonst ein, und die anderen sähen eine erstarrte Figur.
  const sicht = () => { if (document.hidden) { const s = w; w = null; da = false; window.clearInterval(herz); s?.close(); } else { versuche = 0; window.clearTimeout(wieder); wieder = 0; void auf(); } };
  document.addEventListener('visibilitychange', sicht);
  void auf();
  return {
    senden(was, inhalt) { if (!da) return false; schicken('broadcast', { type: 'broadcast', event: was, payload: inhalt }); return true; },
    steht: () => da,
    zu() { weg = true; da = false; document.removeEventListener('visibilitychange', sicht); window.clearInterval(herz); window.clearTimeout(wieder); const s = w; w = null; s?.close(); },
  };
}
