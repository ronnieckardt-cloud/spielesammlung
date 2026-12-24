/**
 * Zweiter Aufbewahrungsort für Spielstände, neben dem kleinen Speicher in `speicher.ts`: eine IndexedDB.
 *
 * Der Anlass war ernst: Nach einem Update war Florians Fortschritt weg, und es gab nirgends eine Kopie. Dieser Ort wird getrennt verwaltet und fasst
 * genug für mehrere ältere Stände. Klappt etwas nicht, kommt `null` heraus: Eine Kopie darf nie ein Spiel aufhalten.
 */
const NAME = 'spielesammlung-tresor';
const FACH = 'staende';
let offen: Promise<IDBDatabase | null> | null = null;
const oeffnen = (): Promise<IDBDatabase | null> =>
  (offen ??= new Promise((fertig) => {
    try {
      const q = indexedDB.open(NAME, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(FACH);
      q.onsuccess = () => { q.result.onclose = () => { offen = null; }; q.result.onversionchange = () => { q.result.close(); offen = null; }; fertig(q.result); };
      q.onerror = q.onblocked = () => { offen = null; fertig(null); };
    } catch { offen = null; fertig(null); }
  }));
/** iOS lässt eine Datenbank manchmal hängen. Nach anderthalb Sekunden geht es ohne sie weiter. */
const hoechstens = <T>(p: Promise<T | null>): Promise<T | null> => Promise.race([p, new Promise<null>((q) => setTimeout(() => q(null), 1500))]);

export const tresorLesen = <T>(schluessel: string): Promise<T | null> =>
  hoechstens(oeffnen().then((db) => db && new Promise<T | null>((fertig) => {
    try { const q = db.transaction(FACH).objectStore(FACH).get(schluessel); q.onsuccess = () => fertig((q.result as T | undefined) ?? null); q.onerror = () => fertig(null); } catch { offen = null; fertig(null); }
  })));
export const tresorSchreiben = (schluessel: string, wert: unknown): Promise<unknown> =>
  hoechstens(oeffnen().then((db) => db && new Promise<null>((fertig) => {
    try { const t = db.transaction(FACH, 'readwrite'); t.objectStore(FACH).put(wert, schluessel); t.oncomplete = t.onerror = t.onabort = () => fertig(null); } catch { offen = null; fertig(null); }
  })));
/** Bittet den Browser, die Daten dieser Seite nicht von sich aus wegzuräumen. */
export const speicherSichern = (): void => { void navigator.storage?.persist?.().catch(() => false); };
