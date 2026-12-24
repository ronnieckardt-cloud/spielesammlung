/**
 * Neue Fassungen einspielen, ohne jemanden mitten im Spiel hinauszuwerfen.
 *
 * Früher lud sich die Seite neu, sobald eine neue Fassung da war, auch mitten im Sprung. Jetzt wartet der neue Service Worker, bis niemand spielt.
 * Solange er wartet, bleibt der Vorrat der alten Fassung vollständig, das laufende Spiel kann also alles nachladen.
 */
const beschaeftigt = new Set<string>();
const horcher = new Set<(da: boolean) => void>();
let wartet: ServiceWorker | null = null;
let neuLadenOffen = false;
let geladen = false;

const neuLaden = () => { if (geladen) return; geladen = true; window.location.reload(); };
function pruefen(): void {
  if (beschaeftigt.size) return;
  if (neuLadenOffen) neuLaden();
  else wartet?.postMessage('uebernehmen');
}
/** Wer gerade spielt oder etwas eintippt, meldet sich hier an und am Ende wieder ab. */
export function beschaeftigtMelden(wer: string, an: boolean): void { if (an) beschaeftigt.add(wer); else beschaeftigt.delete(wer); pruefen(); }
export const neueFassungDa = (): boolean => !!wartet || neuLadenOffen;
export function neueFassungBeobachten(f: (da: boolean) => void): () => void { horcher.add(f); return () => { horcher.delete(f); }; }
/** Auf ausdrücklichen Wunsch sofort. */
export function neueFassungLaden(): void { if (neuLadenOffen || !wartet) neuLaden(); else wartet.postMessage('uebernehmen'); beschaeftigt.clear(); }

export function dienstStarten(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // Beim allerersten Besuch gibt es nichts Altes zu ersetzen.
  const schonDa = !!navigator.serviceWorker.controller;
  const melden = () => { for (const f of horcher) f(neueFassungDa()); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!schonDa) return; wartet = null; neuLadenOffen = true; melden(); pruefen(); });
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').then((r) => {
      const merken = () => { if (r.waiting && navigator.serviceWorker.controller) { wartet = r.waiting; melden(); pruefen(); } };
      // Lag sie beim Öffnen schon bereit, ist jetzt der beste Augenblick: Noch hat niemand angefangen.
      if (r.waiting && schonDa) { beschaeftigt.clear(); }
      merken();
      r.addEventListener('updatefound', () => { const neu = r.installing; neu?.addEventListener('statechange', () => { if (neu.state === 'installed') merken(); }); });
      void r.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void r.update().catch(() => {}); });
    }).catch(() => {});
  });
}
/** Als App auf dem Home-Bildschirm oder im Browser? Nur im Browser braucht es unten Platz für Safaris Adressleiste. */
export const alsAppErkennen = (): void => {
  const eigen = (navigator as Navigator & { standalone?: boolean }).standalone === true || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
  document.documentElement.classList.toggle('eigenstaendig', eigen);
};
