/*
 * Offline-Betrieb, von Hand — ohne Zusatzbibliothek.
 *
 * Gedanke: Beim ersten Besuch wird alles Geladene mitgespeichert. Danach
 * funktioniert die App ohne Internet. Die SPA-Seite selbst versucht zuerst
 * das Netz (damit eine neue Fassung ankommt) und fällt sonst auf den
 * Speicher zurück; alles andere (JavaScript, Stil, Symbole) nimmt zuerst den
 * Speicher, siehe `fetch` unten.
 *
 * Beim Veröffentlichen einer neuen Fassung die Zahl in SPEICHER erhöhen.
 */

const SPEICHER = 'flow-games-v134';
const GRUNDGERUEST = ['/', '/index.html', '/manifest.webmanifest', '/leapcity/index.html', '/leapcity.webmanifest'];

/**
 * Beim Einrichten **alles** holen, was der Bau erzeugt hat.
 *
 * Vorher kam nur das Grundgerüst in den Vorrat, alles andere erst beim
 * ersten Abruf. Das ging gut, solange es genau ein JavaScript-Bündel gab —
 * das wird ja beim ersten Laden ohnehin geholt.
 *
 * Seit Dash City gibt es einen **zweiten** Brocken (three.js), der erst
 * beim Öffnen dieses Spiels geladen wird. Ohne das hier wäre genau dieses
 * Spiel offline nicht da: installiert, aber nie mit Netz gestartet = im
 * Flugzeug ein schwarzer Bildschirm.
 *
 * Die Liste erzeugt `vite.config.ts` beim Bauen (`dateiliste.json`), weil
 * die Dateinamen einen Prüfwert tragen und sich bei jedem Bau ändern.
 *
 * Schlägt das Holen fehl (kein Netz beim allerersten Besuch), wird die
 * Einrichtung **nicht** abgebrochen — das Grundgerüst steht, und der Rest
 * kommt wie früher beim ersten Abruf dazu.
 */
async function vorratFuellen() {
  const speicher = await caches.open(SPEICHER);
  await speicher.addAll(GRUNDGERUEST);
  try {
    const antwort = await fetch('/dateiliste.json', { cache: 'no-cache' });
    if (!antwort.ok) return;
    const dateien = await antwort.json();
    if (Array.isArray(dateien) && dateien.length > 0) {
      await speicher.addAll(dateien);
    }
  } catch {
    /* Ohne Netz bleibt es beim Grundgerüst. */
  }
}

self.addEventListener('install', (e) => {
  // Absichtlich **ohne** skipWaiting: Die neue Fassung wartet, bis die Seite meldet, dass niemand spielt (siehe shell/aktualisierung.ts).
  e.waitUntil(vorratFuellen());
});

self.addEventListener('message', (e) => {
  if (e.data === 'uebernehmen') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((namen) =>
        Promise.all(namen.filter((name) => name !== SPEICHER).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const anfrage = e.request;
  if (anfrage.method !== 'GET') return;

  const adresse = new URL(anfrage.url);
  if (adresse.origin !== self.location.origin) return;

  // Filme holt der Browser stückweise. Das kann der Vorrat nicht beantworten, iOS spielte sie sonst gar nicht ab.
  if (adresse.pathname.endsWith('.mp4')) return;

  // Seitenaufruf der SPA selbst: neue Fassung bevorzugen, ohne Netz die
  // gespeicherte nehmen. Nur echte SPA-Adressen laufen hier durch — welche
  // Ansicht gerade dran ist, steht ohnehin hinter dem Rautezeichen, das
  // bekommt der Server nie zu sehen, jede SPA-Navigation sieht für ihn
  // gleich aus.
  if (anfrage.mode === 'navigate') {
    // LEAP CITY hat eine eigene Startseite. Beide dürfen sich im Vorrat nicht gegenseitig überschreiben.
    const seite = adresse.pathname.startsWith('/leapcity') ? '/leapcity/index.html' : '/index.html';
    e.respondWith(
      fetch(anfrage)
        .then((antwort) => {
          if (antwort.ok) {
            const kopie = antwort.clone();
            caches.open(SPEICHER).then((speicher) => speicher.put(seite, kopie));
          }
          return antwort;
        })
        .catch(() => caches.match(seite).then((treffer) => treffer || Response.error())),
    );
    return;
  }

  // Alles andere: erst Speicher, dann Netz. Die Dateinamen tragen einen Prüfwert, eine neue Fassung heißt also anders.
  // `ignoreVary`: Skripte werden mit `Origin` angefragt, der Vorrat holt sie ohne. Schickt ein Server `Vary: Origin`, fände der
  // Speicher sie sonst nicht, und die App bliebe ohne Netz leer.
  e.respondWith(
    caches.match(anfrage, { ignoreVary: true }).then(
      (treffer) =>
        treffer ||
        fetch(anfrage).then((antwort) => {
          if (antwort.ok && antwort.type === 'basic') {
            const kopie = antwort.clone();
            caches.open(SPEICHER).then((speicher) => speicher.put(anfrage, kopie));
          }
          return antwort;
        }),
    ),
  );
});
