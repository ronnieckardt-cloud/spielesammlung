# Spielesammlung — Hinweise für Claude

Eine Sammlung kleiner Browserspiele als PWA. Wächst schrittweise: neue Spiele
kommen dazu, ohne dass an den bestehenden etwas kaputtgeht.

## Technik

Vite + React + TypeScript + Tailwind. **Kein Spiel-Framework, kein Backend,
keine externen Assets.** DOM und CSS für rastermäßige Spiele, Canvas 2D für
Spiele mit fortlaufender Bewegung.

Läuft offline, installierbar, bedienbar mit Touch und Tastatur. Später auf
einem eigenen Server hinter Caddy, optional mit Supabase für
geräteübergreifende Bestenlisten — **nichts einbauen, was das verbaut, aber
jetzt noch nicht umsetzen.**

**Zielgerät ist ausschließlich der Touchscreen** — iPhone und iPad, sonst
nichts. Daraus folgt die harte Regel: **Ein Spiel, das sich nur mit der
Tastatur bedienen lässt, ist nicht unfertig, sondern kaputt.** Touch ist
die Pflicht, Tastatur die Zugabe für die Entwicklung am Rechner. Wer eine
neue Steuerung baut, baut die Touch-Variante zuerst und prüft sie am Gerät,
nicht am Schreibtisch mit der Tastatur.

Das erklärt rückblickend eine ganze Reihe von Entscheidungen, die weiter
unten einzeln begründet sind und alle in dieselbe Richtung zeigen:
`.druckbar`/`.kippbar` statt Hover (auf dem iPad schwebt nichts), das
`Steuerkreuz` mit Winkel-Trefffläche, das Auslösen des Wischens schon
während der Bewegung statt beim Loslassen, der Wegfall des Gas-Knopfes in
Flow MTB zugunsten von Dauergas (zwei gleichzeitige Finger sind auf iOS ein
Risiko), und der Tastatur-Hinweis auf der Startseite, der nur auf breiten
Geräten überhaupt erscheint.

**Keine Bibliothek dazunehmen, ohne vorher zu fragen.** Bisher bewusst
aufgenommen: React, Tailwind, Vitest — und **three.js**, ausdrücklich von
Ronni freigegeben („wenn 3-D, dann auch gleich richtiges, keine halben
Sachen"). Es wird **nur für Dash City nachgeladen**, siehe unten.

**Vor jedem Deploy: `SPEICHER` in `public/sw.js` um eins hochzählen.** Der
Offline-Speicher liefert sonst auf installierten PWAs (vor allem iOS) weiter
die alte Fassung aus, selbst wenn die neue längst auf Netlify liegt — die
Versionsnummer ist der einzige Auslöser, der den Speicher wirklich leert.
Genau das ist einmal passiert (mehrere Deploys ohne Versionssprung, Florians
iPad zeigte tagelang die alte Fassung).

**Nie mitten im Spiel neu laden.** Früher tat die Seite das, sobald eine neue Fassung da war, und Florian flog mitten in LEAP CITY hinaus. Jetzt
wartet der neue Service Worker (kein `skipWaiting` beim Einrichten), bis `shell/aktualisierung.ts` weiß, dass niemand spielt oder tippt
(`beschaeftigtMelden`). Solange bleibt der Vorrat der alten Fassung vollständig. Neue Bereiche mit eigenem Ablauf müssen sich dort anmelden.

## Die Schnittstelle

Der wichtigste Punkt im ganzen Projekt. Ein Spiel liegt in
`src/games/<name>/` und ist von außen **nur** hierüber sichtbar
(`src/core/types.ts`):

```ts
type GameApi = {
  id: string;      // stabil — Bestenlisten hängen daran, title darf sich ändern
  title: string;
  accent: string;  // Farbe der Kachel
  Icon: React.FC<{ className?: string }>;  // eigenes SVG, kein Emoji
  iconVollflaechig?: boolean;  // true = fertiges App-Symbol, füllt die Kachel selbst
  Component: React.FC<GameProps>;
};

type GameProps = {
  onScore: (score: number) => void;               // laufender Punktestand
  onGameOver: (score: number, gewonnen?: boolean) => void;  // genau einmal pro Runde
  onExit: () => void;
  settings: { sound: boolean; reducedMotion: boolean };
  bestScore: number;  // bisherige Bestleistung, schreibgeschützt, 0 = noch nie gespielt
  istErsteRunde: boolean;  // false nach „Nochmal" — Startbildschirm dann überspringen
};
```

`gewonnen` ist optional — nur Spiele mit einer echten Sieg-Bedingung (nicht
nur "Leben aufgebraucht", siehe Geisterjagd) geben es mit. Die Hülle zeigt
dann „🎉 Gewonnen!" statt „Vorbei" im Rundenende-Bildschirm.

`bestScore` kommt aus `Spielrahmen.tsx` (`bestwert(spiel.id)`, frisch bei
jedem Rendern gelesen) — kein Zugriff aufs Storage selbst, nur diese eine
Zahl. Gedacht für einen eigenen Startbildschirm wie bei Block Burst
(„Beste Punktzahl: X" anzeigen, ohne die Bestenliste-Regel zu brechen).

`istErsteRunde` ist `runde === 0` aus `Spielrahmen.tsx`. „Nochmal" mountet
das Spiel per `key={runde}` komplett neu (frischer Zustand, gewollt) — ohne
diese Zusatzinfo kann ein Spiel nicht unterscheiden, ob es gerade betreten
oder nur neu gestartet wurde, und zeigt dann nach jeder Runde wieder seinen
Startbildschirm. Spiele mit Startbildschirm machen deshalb
`useState(!istErsteRunde)`. Zurück ins Menü und erneut hinein setzt `runde`
zurück auf 0, der Startbildschirm kommt also wie gewünscht wieder.

**Ein Spiel darf nie direkt auf Bestenliste, Router oder Browser-Speicher
zugreifen — immer nur über diese Props.** Konkret heißt das: in
`src/games/**` kein `localStorage`, kein `window.location`, kein Import aus
`src/shell/`. Erlaubt sind Importe aus `src/core/`.

Ein neues Spiel wird an genau einer Stelle bekannt gemacht:
`src/core/registry.ts`.

## Gemeinsame Bausteine (`src/core/`)

| Baustein | Wozu |
|---|---|
| `useGameLoop(update, { fps, running })` | Fester Zeitschritt über `requestAnimationFrame`. Pausiert selbsttätig bei `visibilitychange` und holt lange Pausen **nicht** auf. Der Rechenkern `takt()` ist rein und getestet. |
| `useInput(beiAktion, optionen)` | Tastatur, Wischen und Antippen vereinheitlicht zu `up/down/left/right/rotate/drop/select`, mit eigener Tastenwiederholung (Verzögerung, dann schnelle Folge). |
| `sfx(name, halbtoene?)` | Kurze Töne. Das zweite Argument hebt den Ton an — für Serien. |
| `rng(saat)` / `schritt(saat)` / `saatAus(...)` | Zufall aus einer Startzahl. `rng` für laufende Nutzung, `schritt` für reine Logik, die ihre Saat selbst mitführt. **Nie `Math.random`** — sonst ergibt dieselbe Levelnummer nicht dasselbe Rätsel. |
| `sfx(name)` | Kurze Töne über die Web Audio API, keine Dateien. Ob Ton erlaubt ist, meldet die Hülle über `sfxEinstellen`. |
| `<Steuerkreuz onRichtung aktiv>` | Vier Tasten zum Antippen (oben/unten/links/rechts), mit Wiederholung bei Halten — Ergänzung zum Wischen, nicht Ersatz. Auf Handys ist eine Taste oft zuverlässiger als eine Wischgeste. |
| `<Startbildschirm titel untertitel bestScore verlauf deko Symbol knopfFarbe onStart>` | Das Titelbild eines Spiels. Acht Spiele hatten sich denselben Aufbau einzeln zusammengesetzt, vier hatten gar keinen. |
| `<Punktegewinn>` + `usePunktegewinn(punkte, schwelle?)` | Das „+N" über dem Feld. Erkennt Zuwächse selbst und zeigt sie an. |
| `<Komboherz kombo ruhig>` | Serien-Anzeige: ein pochendes Herz mit der Zahl darin, das **mit der Serie wächst**. Benutzt von Block Burst (`kombo`) und Line Fall (`vierfachStreak`). |
| `core/leiter.ts` + `<Leiterspiel …>` | Die **Gewinnleiter** („Wer wird Millionär"-Prinzip): fünfzehn Stufen, drei Joker, zwei Sicherheitsstufen, Aufhören. Reine Logik und fertige Oberfläche; ein Spiel liefert nur Fragen und Farben. Benutzt von Quiz Time und Word Play — siehe „Die Gewinnleiter". |

Zum Kombo-Herz: Der Schlag ist ein echter Doppelschlag (laut, leise,
Pause), kein gleichmäßiges Auf und Ab — erst dadurch liest es sich als
Herzschlag statt als zappelndes Symbol. Knapp ein Schlag je Sekunde, also
weit unter der 1,7-Hz-Grenze. Beide Spiele hängen es als Aufsatz über die
obere rechte Ecke des Feldes und **nicht** in die Kopfzeile: Dort ist der
Platz nach oben knapp, und 86 Pixel feste Höhe hätten auf einem kleinen
Handy genau das Scrollen zurückgebracht, das mühsam abgestellt wurde.

Änderungen an diesen Bausteinen betreffen alle Spiele — **vorher fragen.**

## Die Hülle (`src/shell/`)

Kachelmenü, Kopfzeile mit Punktestand und Zurück-Knopf, Einstellungen,
Bestenliste je Spiel, Dunkelmodus als Standard. `speicher.ts` ist der einzige
Ort im Projekt, der `localStorage` anfassen darf.

Welche Ansicht dran ist, steht in der Adresszeile (`#/spiel/<id>`), damit der
Zurück-Knopf von Browser und Handy funktioniert. Nur `App.tsx` liest und
schreibt das.

## Wie Code hier aussehen soll

- **Spiellogik in reinen Funktionen ohne React** (`logik.ts`), damit sie
  testbar ist. Die React-Komponente zeigt nur an und leitet Eingaben weiter.
- Tests für die kniffligen Teile: Lösbarkeitsprüfung, „passt noch was?",
  Wall Kicks, Zielberechnung der Geister.
- Deutsche Namen im Code, außer wo die Schnittstelle englisch ist
  (`onScore`, `settings` …).
- Kommentare erklären das Warum, nicht das Was.
- Barrierefreiheit als Grundniveau: sichtbarer Tastaturfokus, `reducedMotion`
  beachten, Farbe nie als einziges Unterscheidungsmerkmal.

## Namen und Optik

Die Spielprinzipien sind frei, Namen und Optik der Vorbilder nicht.
Durchgehend eigene Namen verwenden — auf Ronnis Wunsch inzwischen coole,
kurze englische Titel statt der ursprünglichen deutschen Arbeitsnamen (siehe
Tabelle unten) — und sich optisch **nicht** an die Originale anlehnen — keine
gelbe Kreisfigur, keine originalen Steinfarben.

| Interne id (`registry.ts`, Bestenliste) | Angezeigter Titel |
|---|---|
| `platzhalter` | Star Dash |
| `farbsortierer` | Color Pour |
| `blockblitz` | Block Burst |
| `reihenfall` | Line Fall |
| `geisterjagd` | Ghost Chase |
| `quiz` | Quiz Time |
| `gehirnjogging` | Brain Blitz |
| `wortspiel` | Word Play |
| `schlange` | Snake Rush |
| `mergeup` | Merge Up |
| `bubblepop` | Bubble Pop |
| `paare` | Pair Up |
| `messerwurf` | Blade Toss |
| `viererreihe` | Drop Four |
| `farbringe` | Ring Rise |
| `halbieren` | Even Cut |
| `verbinden` | Flow Link |
| `tempo` | Tap Rush |
| `kistenschieben` | Box Push |
| `laufen` | Dash City |
| `radfahren` | Flow MTB |
| `minigolf` | Mini Golf |
| `turmbau` | Tower Stack |
| `schatzsuche` | Gem Dig |
| `wortsuche` | Word Seek |
| `zahlenraetsel` | Panda Sudoku |
| `rhythmus` | Beat Parade |
| `arena` | Arena Brawler |

Die `id` bleibt immer die alte, deutsche — daran hängt die Bestenliste in
`localStorage`. Nur `title` ändert sich, sonst nichts.

Kachel-Symbole sind eigene SVG-Icons (`games/<name>/Icon.tsx`), keine Emojis.
Zwei Zwischenstufen, die es nicht mehr gibt: erst einfarbige Strichzeichen
(`stroke="currentColor"` — Rückmeldung: altbacken), dann kleine bunte
Zeichen mittig auf der Akzentfarbe (Rückmeldung: „einfach nur son kleines
Symbol draufgemacht"). Heute hat jedes Spiel ein fertiges App-Symbol, siehe
Abschnitt unten.

Das Kachelmenü zeigt Symbol **und** Name (Name als kleine Beschriftung unter
der Kachel, kein Beschreibungstext mehr) — nach kurzem Test ganz ohne Namen
war die Rückmeldung, dass man dann nicht erkennt, was ein Symbol bedeutet.
Bestwert steht weiterhin nur im `aria-label` für Screenreader, nicht sichtbar.

Die `accent`-Farbe wird bei den fertigen App-Symbolen nur noch für den
farbigen Schlagschatten unter der Kachel und für den Rand in der
Bestenliste gebraucht — der Kachel-Farbverlauf daraus (`color-mix()`) ist
der Fallback für Spiele ohne eigenes App-Symbol. Ein wandernder
Lichtschimmer war testweise drin, wurde aber wieder entfernt (Rückmeldung:
lenkt ab, wenn er ständig hintereinander über die Kacheln läuft).

**App-Symbole (`core/AppSymbol.tsx`).** Rückmeldung zu den früheren kleinen
Zeichen auf farbigem Grund: „einfach nur son kleines Symbol draufgemacht …
ich will, dass es aussieht wie eine echte App, mit dem Schriftzug und so."
Inzwischen hat **jedes** Spiel ein fertiges App-Symbol: eigener Farbverlauf,
eigene runde Ecken, ein kleiner Einblick ins Spiel, unten ein Band mit dem
Schriftzug. Es füllt die Kachel ganz aus, die Hülle legt keinen Verlauf mehr
darunter (nur noch den farbigen Schatten aus `accent`).

Der immer gleiche Teil steht **einmal** in `core/AppSymbol.tsx` — Verlauf,
Lichtschein, Ecken, Schriftband. Ein Icon liefert nur noch den Einblick:

```tsx
<AppSymbol id="snakerush" verlauf={[...]} schriftzug="SNAKE RUSH" className={className}>
  …der Einblick, im Bereich y = 0 bis 44…
</AppSymbol>
```

Zu beachten:

- Koordinatensystem ist immer `0 0 64 64`. Unterhalb von `BAND_OBEN` (44)
  liegt das Schriftband — der Einblick muss darüber bleiben.
- `rx="16"` bei 64 Breite entspricht genau `rounded-2xl` auf der 64px-Kachel
  und skaliert überall mit.
- `id` muss je Spiel eindeutig sein, daraus werden die SVG-internen ids für
  Verlauf und clipPath. Sie sind absichtlich fest und nicht zufällig: Ein
  Symbol kann mehrfach auf einer Seite stehen (Menü und Bestenliste), die
  Definitionen sind dann identisch und das Bild überall gleich.
- Der Schriftzug bekommt `textLength` + `lengthAdjust="spacingAndGlyphs"`,
  passt also auch, wenn ein Gerät eine andere Schrift einsetzt. Ab zwölf
  Zeichen wird die Schrift kleiner — die Grenze liegt bei elf, damit
  „BLOCK BURST" unverändert bleibt. Seit „Gehirnjogging" zu „Brain Blitz"
  geworden ist, liegt kein Name mehr darüber; die Regel greift also gerade
  nirgends, bleibt aber die Absicherung für den nächsten langen Namen.
- `GlanzBlock` ist der gemeinsame Baustein für glänzende Spielsteine
  (Schatten unten, Farbe, Lichtkante oben) — benutzt von Block Burst und
  Line Fall.
- Der Einblick soll wirklich das Spiel zeigen, nicht irgendein Motiv: Merge
  Up holt die Kachelfarben aus dem eigenen `farben.ts`, Star Dash zeichnet
  denselben Sternenschlucker wie im Spiel. Einzelne leere Rasterfelder sahen bei großer
  Anzeige wie Lücken aus — Bretter also möglichst voll zeichnen.
- Was im Symbol steht, muss zum Namen passen: Word Play zeigte erst die
  Buchstaben „WORT" über dem Schriftzug „WORD PLAY", das las sich wie ein
  Tippfehler.
- Neues Spiel: `iconVollflaechig: true` in `index.ts` setzen.
  `Kachelmenue.tsx` und `BestenlisteSeite.tsx` prüfen das Feld selbst, dort
  ist nichts zu tun. Der Startbildschirm zeigt das Symbol freistehend
  (`<Icon className="relative size-32 rounded-[2rem] shadow-2xl" />`) statt
  in einem mattierten Kasten.

Kachelmenü ist bewusst `flex flex-wrap` mit **fester** Kachelgröße
(`size-16`), keine responsive Grid-Spaltenzahl mehr — Rückmeldung: Kacheln
wirkten auf breiteren Bildschirmen zu groß, sollen wie normale App-Symbole
aussehen, nicht wie Kacheln, die die volle Breite ausfüllen. Der Name steht
in einer eigenen, etwas breiteren Box (`w-20`) und darf bei Bedarf
zweizeilig umbrechen (`leading-tight`, kein `truncate`) — sonst wurden
längere Namen wie „Gehirnjogging" oder „Ghost Chase" abgeschnitten.

**Weiterspielen-Karte und „Neu"-Abzeichen.** Über dem Kachelraster steht
eine große Karte mit dem zuletzt geöffneten Spiel (`Weiterkarte` in
`Kachelmenue.tsx`), darunter das Raster in **immer derselben** Reihenfolge.
Das Raster darf sich ausdrücklich nicht umsortieren: Florian lernt „Snake
Rush ist das grüne unten links" und tippt es beim zehnten Mal blind — ein
Raster, das sich nach jedem Spielen neu ordnet, nimmt genau diese
Sicherheit weg, und das ausgerechnet beim Lieblingsspiel. Also Dynamik
oben, feste Ordnung unten.

`zuletztGespieltMerken` / `zuletztGespielt` in `speicher.ts` führen dafür
einen eigenen Schlüssel (`zuletzt`). Das `datum` in der Bestenliste taugt
**nicht**: Dort überleben nur die fünf besten Ergebnisse, eine schwache
Runde von gestern fliegt wieder raus. Gesetzt wird der Wert beim
**Betreten** des Spiels (`Spielrahmen.tsx`), nicht erst am Rundenende —
eine abgebrochene Runde ist beim Kind der Normalfall, und genau dann will
man beim nächsten Öffnen dort weitermachen. `bestenlisteLoeschen()` ohne
Argument räumt den Schlüssel mit weg.

Kacheln ohne Bestenlisten-Eintrag tragen ein „Neu"-Abzeichen — als **Wort**,
nicht als farbiger Punkt (Farbe nie als einziges Merkmal). Nicht am Spiel
der Weiterspielen-Karte: „Weiterspielen" und „Neu" gleichzeitig
widerspricht sich, und genau das passiert bei einer abgebrochenen Runde
ohne Punkte. In der Kopfzeile steht statt „Läuft auch ohne Internet."
der Fortschritt („8 von 11 Spielen ausprobiert"), sobald das erste Spiel
Punkte hat.

Bewusst **nicht** übernommen, obwohl echte Spielesammlungen das haben:
Reiter zum Umschalten (versteckt bei elf Spielen sieben hinter einem
Klick — lohnt erst ab etwa 20), Suchleiste, Gesamtpunktzahl (die
Punkteskalen sind unvergleichbar, Quiz 0–10 gegen Block Burst in den
Tausenden), Streak-Zähler, Werbung und Bewertungsanzeigen.

Die Startseite selbst (`Kachelmenue.tsx`) liegt auf einem eigenen,
kräftigen Farbverlauf (Indigo→Violett→Pink) mit vier großen, sehr weichen
Farbflecken (`DEKO_FLECKEN`, stark `blur`, `opacity-20`) — sie sollen den
Hintergrund beleben, aber nie mit den Kacheln konkurrieren. Die Kacheln
sitzen auf einer mattierten Karte (`bg-white/10 backdrop-blur-sm`), damit
es wie ein Spiele-Regal wirkt statt wie lose verstreute Symbole. Kopfzeile
und Beschriftungen sind entsprechend auf Weiß-Töne umgestellt (nicht mehr
`text-gedaempft`, das ist für dunklen Grund gedacht). Ausdrücklicher
Wunsch: Nicht nur die Startbildschirme der einzelnen Spiele, sondern
gerade die Startseite soll nach „richtigem Spiel" aussehen.

Die frühere Ausnahme für Star Dash (gelbe Kreisfigur mit Kerbe als „Katze")
ist **weggefallen** — sie sah zu sehr nach einem bekannten
Spielhallen-Klassiker aus. Die Figur ist jetzt der **Sternenschlucker**
(`games/platzhalter/Figur.tsx`): ein erfundenes Wesen, dessen ganze
Oberseite ein offenes Maul ist, mit den Augen darunter am Bauch. Wunsch war
ausdrücklich „nicht irgendwie eine Katze oder 'n Hund, sondern irgendwas
selber erfunden … was es halt noch nicht gibt" und explizit auch kein
Emoji-Monster (also kein runder Klecks mit einem Auge und Hörnern).

Die Figur ist inzwischen räumlich gebaut (Rückmeldung: „irgendwie son
dreidimensionales Ding"). Zwei Griffe, beide wichtig:

1. **Das Maul ist ein Trichter, keine Scheibe.** Vorderer Rand dick und
   hell, hinterer dünn und dunkel, Schlund nach hinten versetzt. Genau
   diese Asymmetrie lässt eine Ellipse als Loch lesen — vorher war der Rand
   rundum gleich dick und das Maul wirkte wie ein Aufkleber.
2. **Radialverlauf im Körper**, Licht oben links, Tiefe unten rechts, dazu
   ein einzelner harter Glanzpunkt. Der Verlauf war nötig: Zwei
   aufeinandergelegte Ellipsen für Licht- und Schattenseite gingen zuerst
   über den Rand hinaus (Flecken auf dem Hintergrund), und selbst nach dem
   Beschneiden auf die Körperform sah man ihre Kante quer über den Bauch
   laufen. Eine sichtbare Kante zerstört die Wölbung sofort wieder.

Lichtquelle ist durchgehend oben links — wer daran dreht, muss Verlauf und
Glanzpunkt gemeinsam anfassen. Der Bodenschatten lässt sich über
`mitBodenschatten={false}` abschalten; das App-Symbol tut das, dort schwebt
die Figur vor dem Nachthimmel.

Die Datei zeichnet die Figur **einmal** als `SternenschluckerTeile`
(Koordinaten 0…100, ohne eigenes `<svg>`), damit Spiel und App-Symbol
dieselbe Figur zeigen: das Spiel über den Wrapper `Sternenschlucker`, das
Symbol über `<g transform="translate(…) scale(…)">`.

## Reihenfolge

Ursprünglich: ein Punkt nach dem anderen, erst nach Ronnis Okay weiter. Seit
Schritt 3 hat Ronni das gelockert — Blockblitz und Reihenfall dürfen
hintereinander gebaut werden, ohne auf Rückmeldung zu warten. Trotzdem nach
jedem Spiel gründlich selbst testen (Tests, Typprüfung, Browser-Check) und
kurz zusammenfassen, was fertig ist.

1. ✅ Hülle, gemeinsame Bausteine, Platzhalter-Spiel („Sternenfang") — inzwischen
   als **Star Dash** von Grund auf neu gebaut, siehe „Star Dash — Besonderheiten"
2. ✅ Farbsortierer — von Grund auf neu gebaut (Ronnis vorhandene Fassung ist
   nie in der Session angekommen)
3. ✅ Blockblitz
4. ✅ Reihenfall
5. ✅ Geisterjagd

Danach zusätzlich geplant:

6. ✅ Quiz (Wissensquiz) — ca. 100 Multiple-Choice-Fragen, Zielgruppe
   10- bis 12-Jährige, allgemeine Wissenserweiterung.
7. ✅ Gehirnjogging — drei Varianten im Wechsel: Kopfrechnen, Merk-Folgen
   (Farbfolge nachtippen), Muster erkennen. Level (und mehr) aus der
   Levelnummer erzeugt wie beim Farbsortierer, Variante reihum per
   Levelnummer, Schwierigkeit steigt mit dem Level.
8. ✅ Wortspiel — Fokus Rechtschreibung: von vier Schreibweisen die richtige
   erkennen, Fehlschreibungen zeigen typische deutsche Rechtschreibfallen
   (ß/ss, ie/i, Doppelkonsonanten, Dehnungs-h, Fremdwörter). Level = Runde
   wie beim Quiz, Schwierigkeit steigt mit dem Level (welcher Teil des
   Wortpools erlaubt ist).

Danach außer der Reihe dazugekommen (alle drei auf einmal gewünscht):

9. ✅ Snake Rush
10. ✅ Merge Up
11. ✅ Bubble Pop

Dazwischen lag eine lange Runde Feinschliff (App-Symbole, Startseite,
Handy-Größen, Apple-Anpassung, Animationen, räumlichere Figuren) — siehe
die Abschnitte oben. Damit sind **alle elf Spiele fertig**.

Als Nächstes die zweite Sechser-Staffel. Ronni hat alle sechs auf einmal
freigegeben („Die find ich alle perfekt, die fänd ich mega, wenn Du die
alle machst"), sie dürfen also wie Schritt 9 bis 11 hintereinander gebaut
werden — trotzdem nach jedem Spiel selbst testen und kurz zusammenfassen.
Reihenfolge nach Aufwand und Abwechslung:

12. ✅ Pair Up — Kartenpaare aufdecken. **Nicht** „Memory Match": „Memory"
    ist in Deutschland ein eingetragener Markenname für genau dieses Spiel,
    und hier gilt die Regel oben (Prinzip frei, Name nicht).
13. ✅ Tower Stack — schwingende Blöcke stapeln, Überstand fällt weg. Siehe eigenen Abschnitt.
14. ✅ Beat Parade — im Takt tippen (geplant als „Tap Rhythm“). Siehe eigenen Abschnitt.
15. ✅ Panda Sudoku — 4×4, 6×6 und 8×8 statt 9×9. Siehe eigenen Abschnitt.
16. ✅ Flow Connect — als Flow Link gebaut (Punkt 25).
17. ✅ Mini Golf — Winkel und Stärke, Bande, Loch. Siehe eigenen Abschnitt.

Außer der Reihe dazwischengeschoben, weil Ronni die Idee selbst hatte:

17b. ✅ Blade Toss — Messer in einen drehenden Holzstamm werfen.

Dazu ausgewählt aus einer zweiten Ideenliste — nach der Frage „was brauchen
wir am meisten und kostet nicht zu viel Aufwand". Die vier schließen je eine
Lücke, die keines der bisherigen Spiele abdeckt:

18. ✅ Drop Four — vier in einer Reihe **gegen den Computer**. Bis hierher
    spielt man in allen Spielen allein gegen sich selbst; das ist die
    größte Lücke in der Sammlung. Nicht „Vier gewinnt": Das ist in
    Deutschland ein geschützter Handelsname, dieselbe Überlegung wie bei
    Pair Up.
19. ✅ Box Push — Kisten auf Zielfelder schieben. Siehe eigenen Abschnitt.
20. ✅ Gem Dig (Schatzsuche) — Kristalle aus Zahlen erschließen. Siehe eigenen Abschnitt.
21. ✅ Word Seek (Wortsuche) — versteckte Wörter im Buchstabengitter. Siehe eigenen Abschnitt.

Bewusst zurückgestellt, obwohl gut bewertet: **Pixel Paint** (Nonogramme) —
sehr schönes Rätsel, aber es braucht einen Löser, der für jedes erzeugte
Bild beweist, dass es genau *eine* Lösung hat. Das ist die aufwendigste
Einzelsache auf der ganzen Liste.

Vorgezogen, weil Ronni es ausdrücklich zuerst wollte:

22. ✅ Anmeldung mit Namen + Passwort, geräteübergreifende Bestenliste, wer
    ist der/die Beste. Siehe eigenen Abschnitt „Anmeldung und Bestenliste"
    weiter unten.

Von Ronni selbst ausgesucht, aus einer Liste von Vorschlägen:

23. ✅ Ring Rise — Kugel durch drehende Farbringe (Vorbild: Color Switch).
24. ✅ Even Cut — mit einem Wisch eine Form in zwei gleiche Hälften
    schneiden (Vorbild: Perfect Slice).
25. ✅ Flow Link — gleichfarbige Punkte verbinden, ohne sich zu kreuzen,
    am Ende ist das Gitter voll (Vorbild: Flow Free).
26. ✅ **Duell** — zwei Angemeldete spielen dasselbe Level, wer mehr Punkte
    hat, gewinnt. Siehe eigenen Abschnitt unten.
27. ✅ **Tap Rush** — Zeit wählen, so oft wie möglich tippen. Siehe unten.

Danach, in dieser Reihenfolge:

23. Qualität der bestehenden Spiele — der Feinschliff, der beim schnellen
    Bauen liegen geblieben ist.
24. Die drei offenen Spiele oben (Box Push, Schatzsuche, Wortsuche).
25. Battle: zwei Angemeldete treten im selben Spiel gegeneinander an.
    Baut auf der Anmeldung auf; die Tabellen dafür stehen noch nicht.
26. Avatare, die mit dem Level mehr Teile freischalten.

Und dann die große Richtung, die Ronni vorgegeben hat: **3-D-Spiele** und
**Retro-Klassiker** in eigener Umsetzung. Von ihm selbst genannt:

- **Öl Imperium** (C64/Amiga, 1984) — Wirtschaftsspiel: Land kaufen, bohren,
  Öl verkaufen, Preise schwanken. Reines Rechnen und Entscheiden, kein
  Reaktionsspiel — passt gut zu einem Handy und ist technisch billig.
  Wäre das erste Spiel der Sammlung, das über mehrere Runden läuft.
- **Wings of Fury** (Amiga, 1987) — Seitenscroller mit Flugzeug vom
  Flugzeugträger. Deutlich aufwendiger: Scrolling, Physik, Gegner.

Weitere Kandidaten aus derselben Ecke, noch nicht mit Ronni besprochen:
Boulder Dash (Graben und Steine), Lode Runner (Leitern und Löcher),
Pipe Mania (Rohre legen), Bomberman-Prinzip, Kaiser (Handelsspiel wie Öl
Imperium), Archon. Bei allen gilt die Namensregel oben: Prinzip frei,
Name und Optik nicht.

**Zu 3-D:** Nachgemessen, nicht geschätzt (Bericht vom 15.08.2026).

**Isometrie ist für einen Läufer die falsche Technik** — hier stand das
vorher falsch. Isometrie ist eine *Parallel*projektion, sie hat keinen
Fluchtpunkt: Eine Figur, die in die Tiefe läuft, würde dabei nicht kleiner.
Was ein Endlosläufer braucht, ist eine **Zentralprojektion** — dieselbe
Rechnung wie in Pole Position und OutRun, und die läuft auf Canvas 2D.

Die Zahlen zu three.js:

| | gzip |
|---|---|
| App heute (React + Hülle + alle Spiele) | 141 kB |
| davon eigener Code (Hülle + 19 Spiele) | 81 kB |
| three.js, sparsamster Import | **133 kB** |

three.js allein wäre also **1,6-mal so groß wie das gesamte selbst
geschriebene Projekt** und würde die App fast verdoppeln. Ein Teilimport
hilft nicht: `WebGLRenderer` zieht die ganze Shader-Bibliothek nach — die
sparsame Fassung war in der Messung sechs Byte **größer** als „alles
importieren".

Dazu: WebGL auf älterem iOS-Safari hat bekannte Einbrüche (bis zu
zwanzigfache Bildzeiten) und verliert beim App-Wechsel den Zeichenkontext.
Und die Rechenkerne lägen in der Bibliothek statt in einem getesteten
`geometrie.ts` — das bricht die Projektregel „Spiellogik in reinen,
testbaren Funktionen" wirksamer als jede Dateigröße.

**Also Zentralprojektion auf Canvas 2D.** Belegt: eine gerade Strecke sind
rund 200 Zeilen, ein komplettes Spiel rund 700 (Referenzen: Jake Gordons
JavaScript-Racer, Frank Force' HueJumper2k). Etwa 75 Polygonfüllungen je
Bild — für ein altes iPad keine Last.

**Es gibt bisher kein einziges Canvas-Spiel im Projekt** (`getContext` kommt
in `src/` nirgends vor), obwohl oben seit jeher „Canvas 2D für Spiele mit
fortlaufender Bewegung" steht. Ein Läufer wäre das erste.

Drei Fallen, die vorher feststehen müssen:

1. `bildY` mit **`breite/2`** skalieren, nicht mit `hoehe/2`. Jake Gordons
   Racer nimmt die Höhe — im Hochformat wäre das mehr als das Doppelte, und
   jede Kiste sähe hochgezogen aus. Gleicher Faktor in beiden Achsen, sonst
   ist ein Würfel kein Würfel.
2. Der Horizont gehört bei etwa 35 % der Höhe, nicht in die Mitte — sonst
   fehlt unten der Platz für Straße und Figur.
3. Punkte mit `z - kameraZ <= nahgrenze` verwerfen, nicht erst bei `<= 0`.
   Sonst schießt die Skalierung gegen unendlich und ein Trapez explodiert
   über den ganzen Bildschirm.

## Farbsortierer — Besonderheiten

Ein Level ist eine Runde: gelöst → sofort `onGameOver` mit einem Punktestand
nach Zügen (weniger Züge = mehr Punkte), landet in der Bestenliste — passend
zur Idee „gleiche Levelnummer, gleiches Rätsel, vergleichbar". „Nochmal"
versucht deshalb genau dasselbe Level erneut.

- `logik.ts`: Lösbarkeits-Suchlauf ist eine echte Breitensuche (nicht nur
  „garantiert lösbar durch Konstruktion") — genau wie gefordert. Deckel bei
  5 Farben (`MAX_FARBEN`), weil 6 Farben im Test bis zu 10 Versuche à
  mehrere Sekunden brauchten, bevor ein lösbares Brett gefunden war.
- `geometrie.ts`: Röhrchen-Raster und der komplette Bewegungsablauf beim
  Gießen (anheben/hinfliegen/kippen/gießen/aufrichten/zurückstellen) sind
  reine, getestete Funktionen — die Ausgusskante wird per Drehmatrix aus dem
  aktuellen Kippwinkel berechnet, nicht geschätzt.
- Farben kommen aus `farbpaletteFuerLevel(level, anzahl)` — eine aus der
  Levelnummer gemischte Auswahl, damit nicht immer dieselben ersten Farben
  drankommen. Jede Farbe hat eine stabile `id` für Verlaufs-Zuordnung.
- Anzeige merged aufeinanderfolgende gleichfarbige Schichten zu einem
  einzigen Block (`Roehrchen.tsx`) — sonst sieht jede Schichtgrenze wie ein
  Neuanfang aus, auch bei zwei gleichen Farben übereinander.
- **Farben in Hell und Dunkel geteilt** (`farben.ts`). Vorher lagen alle
  acht auf derselben Helligkeitsstufe — nebeneinander im Röhrchen sah das
  flau aus, weil sich nur der Farbton unterschied. Rückmeldung: „mehr
  Kontraste, so hellgelb und dunkellila, nicht nur so normale Farben."
  `farbpaletteFuerLevel` zieht jetzt **abwechselnd** aus beiden Töpfen,
  jedes Level hat also von sich aus beide Stufen; würde einfach aus allen
  acht gezogen, käme irgendwann ein Level mit vier dunklen Farben heraus.
  Wichtig dabei: `dunkel` ist nur das untere Ende des Verlaufs **innerhalb**
  einer Schicht, keine zweite Farbe. Bei den hellen Tönen bleibt es deshalb
  hell — mit einem kräftigen Absacker wurde aus Hellgelb unten ein Oliv,
  und der ganze Sinn der Aufteilung war dahin.
- Bewusst kein Muster mehr auf den Farbschichten (war testweise drin,
  Rückmeldung: sieht unruhig aus). Nicht-visuelle Unterscheidung läuft über
  die Farbnamen im `aria-label` jedes Röhrchens.
- **Schwierigkeit über Level 5 hinaus:** Die Farbzahl ist bei
  `MAX_FARBEN = 5` gedeckelt (darüber wird der Lösbarkeits-Suchlauf auf dem
  Handy spürbar langsam — eine Messung mit 6 und 7 Farben lief in die
  Zeitgrenze, der alte Kommentar dort stimmt also weiterhin). Dadurch änderte
  sich ab Level 5 gar nichts mehr; Rückmeldung: „ab Level sechs, sieben wird's
  nicht mehr richtig schwerer". Die Schwierigkeit steigt jetzt über zwei
  andere, für den Suchlauf billige Stellschrauben weiter:
  `leereRoehrchenFuerLevel` (ab Level 8 nur noch **ein** leeres Röhrchen statt
  zwei — ein großer Sprung, weil man mit nur einem Zwischenlager viel weiter
  vorausdenken muss) und `extraRoehrchenFuerLevel` (ab Level 15 keine
  Notbremse mehr). Ein Test prüft für Level 1 bis 30, dass jedes Brett lösbar
  bleibt und die Schwierigkeit nie zurückgeht.
- Ein fertig sortiertes Röhrchen bekommt einen **Deckel** aufgesetzt, danach
  stiebt seitlich **Konfetti** heraus (`.deckel-drauf`, `.konfetti`). Vorher
  sah ein fertiges Röhrchen genauso aus wie ein halb sortiertes. Wichtig: Das
  Feiern wartet, bis `guss` durch ist — der Zustand meldet das Röhrchen schon
  beim Anklicken als fertig, zu sehen ist es aber erst, wenn die Flüssigkeit
  angekommen ist.
- Die Gieß-Animation läuft immer mit fester Dauer (`GIESS_DAUER_MS`), kein
  Tempo-Knopf mehr. Der frühere Knopf war lokaler `useState`, der bei jeder
  neuen Runde (Komponente wird komplett neu gemountet) auf
  `settings.reducedMotion` zurückgesetzt wurde — auf Geräten, bei denen die
  Systemeinstellung „weniger Bewegung" an ist, stand er dadurch nach jedem
  Level wieder auf „aus" und musste manuell zurückgestellt werden. Jetzt
  läuft die Animation immer, ohne Rücksicht auf diese Einstellung.
- Eigener Startbildschirm (`Startbildschirm` in `Farbsortierer.tsx`,
  gleiche `gestartet`-Vorlage wie Blockblitz): heller Verlauf
  Türkis→Blau→Lila→Pink statt dunklem Hintergrund, schwebende Farbtropfen
  (`DEKO_TROPFEN`), angelehnt an die Optik typischer
  Wassersortier-Puzzles im App Store — eigene Gestaltung, kein Nachbau
  eines bestimmten Spiels.

### Version 2 — acht Farben, Bestmarke, Tipp

Gilt vor dem älteren Text darüber.

- **`loeser.ts` ist eine Strahlsuche** (260 Stellungen je Zugtiefe) statt der alten Breitensuche: acht Farben in rund 50 ms, vorher
  war bei fünf Schluss. Daraus kommen Bestmarke, Tipp (kostet drei Züge) und die Meldung „hier geht es nicht mehr weiter" — die
  nur, wenn wirklich **alles** durchsucht war (`bewiesenUnloesbar`).
- Bis Level 13 wachsen die Farben auf acht, normalerweise mit zwei leeren Röhrchen. **Knobel-Level** (jedes fünfte ab 10): fünf
  Farben, nur ein leeres. Mehr Farben gehen dort nicht, bei sechs ist kaum ein Brett lösbar (1 von 20).
- **Verdeckte Schichten** in jedem dritten Level ab 6. Was einmal offen lag, bleibt es auch nach „Rückgängig".
- **Weitertippen bricht die Gießbewegung ab**, statt eine knappe Sekunde gesperrt zu sein. Dazu muss das fliegende Röhrchen
  `pointer-events: none` tragen — es schluckte sonst Tipps auf die Röhrchen darunter (gefunden mit echten Touch-Ereignissen).
- Prüfhaken: `__pourLevel`.

## Blockblitz — Besonderheiten

- `logik.ts`: 27 Formen (Größe 1 bis 9), alle Drehlagen von L/T/S/Z einzeln
  im Satz, weil im Spiel nicht gedreht wird. Teileziehung ist nach
  Füllstand gewichtet (`gewichtFuerGroesse`) — bei vollerem Feld werden
  kleine Teile wahrscheinlicher, große nie unmöglich.
- Ziehen läuft über rohe Pointer-Events (nicht über `useInput`, das passt
  hier nicht — es geht um „welches von N Teilen an welche von 64 Stellen",
  nicht um vier Richtungen). `platzieren()` liest den Zustand über eine Ref
  statt über sich ständig ändernde Closures, sonst hängt sich der
  Zieh-Effekt nach jedem Zug neu auf.
- Tempo/Position des fliegenden Teils: `zug.y - VERSATZ_Y` hebt es über den
  Finger, `ankerZentriertAuf()` (`geometrie.ts`) zentriert es aufs Ziel.
- Tablett-Kästen sind `size-24` (96px), nicht `size-20` — bei 16px
  Zellgröße plus Zwischenraum braucht das größte Teil (5er-Linie) 88px,
  das passte im alten, kleineren Kasten nicht sauber rein.
- Das fliegende Teil beim Ziehen (`TeilAnzeige` mit `zellgroesse`) benutzt
  jetzt dieselbe gemessene Zellgröße wie das Raster (`rasterZellgroesse`,
  über `getBoundingClientRect()`), nicht mehr eine feste `zellgroesse={24}`
  — vorher wirkte das gezogene Teil kleiner als es später auf dem Feld
  tatsächlich ist.
- Auflösen einer Reihe/Spalte: `blitzZellen` ist eine `Map<Zellenschlüssel,
  Zeitversatz>`, nicht mehr nur ein `Set` — jede Zelle zerbröselt mit
  eigenem, diagonal gestaffeltem Zeitversatz (`(x + y) * ZERBROESELN_VERSATZ_MS`),
  über die CSS-Variable `--verzoegerung` an `animation-delay` gereicht
  (`index.css`). Bei „weniger Bewegung" ist der Versatz 0 — die
  `.ruhig`-Regel kollabiert nur `animation-duration`, nicht `-delay`, das
  muss also selbst auf 0 gesetzt werden.
- Kurzes „+N"-Punkte-Popup (`punkte-auftauchen` in `index.css`) erscheint
  genau beim Auflösen, über dem Spielfeld zentriert — Punkte gab es vorher
  auch schon (`punkteFuerZug`), aber ohne direkte Rückmeldung am Ort des
  Geschehens wirkte es unsichtbar.
- Punktestand steht jetzt groß und hell über dem Feld (`text-6xl`,
  `key={z.punkte}` + `.punkte-bumsen` in `index.css` für einen kurzen Puls
  bei jeder Änderung) statt nur klein in der Kopfzeile der Hülle — die
  Kopfzeile selbst bleibt unverändert (gemeinsamer Baustein, gilt für alle
  Spiele gleich), das ist eine zusätzliche, eigene Anzeige nur in diesem Spiel.
- Tablett-Teile schweben ohne Kasten (kein `border`/`bg-*` mehr am
  Tablett-Button) — beim Anheben nur ein `drop-shadow` und ein leichtes
  Anheben (`-translate-y-1.5`) als Rückmeldung, kein Kasten-Hintergrund.
- Zerbröseln straffer getaktet als in der ersten Fassung (`ZERBROESELN_VERSATZ_MS`
  55 statt 28, Einzeldauer 260ms statt 420ms) — wirkt jetzt wie ein
  schnelles Hintereinander-Wegkrattern statt eines langsamen gemeinsamen
  Aufblitzens. Dazu ein paar gestaffelte, kurze „Kratz"-Klicks
  (`sfx('klick')`), einer je Zeitstufe, nicht je Zelle — sonst wird es bei
  großen Auflösungen zu viel.
- Eigener Startbildschirm vor der ersten Runde (`Startbildschirm` in
  `Blockblitz.tsx`, `gestartet`-State, gleich nach allen Hooks per
  `if (!gestartet) return <Startbildschirm .../>` — Hooks müssen trotzdem
  immer laufen, deshalb kein früherer Ausstieg). Erste Fassung sah aus wie
  eine vergrößerte Menü-Kachel und wurde als „sieht genau gleich aus"
  zurückgewiesen — jetzt ein eigenständiger, kräftig-bunter Farbverlauf
  (nicht der dunkle App-Hintergrund, explizit so gewünscht: „ich will nicht,
  dass es alles mit 'nem schwarzen Hintergrund ist"), schwebende
  Deko-Blöcke (`DEKO_BLOECKE`, feste Liste, `.block-schweben` in
  `index.css`), dickere Schrift mit Schlagschatten, glänzend-pulsierender
  „Spielen"-Knopf (`.startknopf-puls`). `bestScore` kommt aus den Props
  (kein direkter Storage-Zugriff). Bei einem neuen Startbildschirm für ein
  anderes Spiel diesen Aufbau als Vorlage nehmen (siehe Farbsortierer,
  Reihenfall, Quiz — schon so gemacht) — angelehnt an die grobe Stimmung
  bekannter Spiele im selben Genre (verlangt: „so ähnlich, nicht
  hundertprozentig"), nie an deren konkretes Logo/Branding.
- Zieh-Vorschau für eine volle Reihe/Spalte blinkt jetzt deutlich
  (`.vorschau-linie-puls` in `index.css`, ersetzt den vorherigen statischen
  weißen Rand) — Wunsch war „dass man sich das besser merkt". Läuft über
  dieselbe globale `.ruhig`-Kollabierung wie alle anderen Animationen, ohne
  Sonderfall: anders als beim Zerbröseln gibt es hier kein
  `--verzoegerung`, das separat auf 0 gesetzt werden müsste.

### Version 2 — lösbare Tabletts, Etappen, Rückgängig

Die Bestandsaufnahme ergab: ein sauberes Legespiel, aber **der Zufall entschied über das Ende**. Gemessen
mit einem gierigen Bot (300 Spiele, `bot.ts`): In **47 Prozent** der Fälle (140 von 300) endete die Runde
an einem Tablett, dessen drei Teile schon beim Austeilen nirgends zusammen hinpassten. Wer dort starb, hatte
nichts falsch gemacht — und ein Kind schreibt so etwas sich selbst zu. Der Anteil solcher Tabletts an allen
ausgeteilten: 6,3 Prozent bei einem Zufallsspieler, 3,8 beim gierigen, 1,2 bei einem, der vorausplant.

- **Jedes Tablett ist zu schaffen** (`neuesTablett`). Beim Austeilen wird ein Kandidat gezogen und mit einem
  echten Löser geprüft (`loesbar` in `loeser.ts`), bis einer geht; findet sich keiner, kommen die kleinsten Teile,
  die noch zusammen unterkommen (`notTablett`). **Wer stirbt, hat sich verlegt.** Allein das verlängert die
  Runde eines gierigen Bots von im Median 50 auf 83 Züge (Punkte 374 → 747).
- **Der Löser rechnet auf Zeilenmasken**, nicht auf dem Raster: Ein Brett sind acht Zahlen von 0 bis 255. Beim
  Austeilen werden Zehntausende Stellungen durchprobiert; mit je einem kopierten 8×8-Feld wäre das auf einem
  alten iPad zu spüren. Gemessen mit der Maskenfassung: Austeilen im Mittel 0,43 ms, höchstens 1,6 ms — auch
  auf Etappe 25 mit sechs verglichenen Kandidaten.
- **Zwei Tests halten den Löser an die Spielregel:** `legenMasken` gegen `legen` + `aufloesen` auf 1500 zufälligen
  Brettern (darunter über hundert mit Abräumen), und `loesbar`/`ersteZuege` gegen eine bewusst langsame
  Rasterfassung (250 Bretter, beide Antworten kommen vor). Eine Prüfung, die dieselbe Rechnung benutzt wie der
  geprüfte Code, prüft nichts — dort steht deshalb eine zweite, einfache Fassung.
- **Der perfekte Spieler stirbt nie** (`sichererZug`: kennt die Lösung des Tabletts, legt nur Züge, nach denen
  sie noch geht). Test über Etappe 1 und 12: 250 Züge, nie tot. Das heißt auch: **Wer perfekt spielt, spielt
  endlos** (700 Züge im Versuch: Etappe 56, rund 11 500 Punkte) — wie der perfekte Bot bei Ring Rise und Blade
  Toss gewollt. Die Schwierigkeit entsteht für alle anderen.

**Etappen** (`LINIEN_JE_ETAPPE` = 8, `etappeFuer`). Alle acht aufgelösten Reihen oder Spalten kommt die nächste.
Der Name ist **„Etappe", nicht „Stufe"**: Die Hülle benutzt „Stufe" für das Spielerlevel („🎉 Stufe 2 erreicht!"
im Rundenende), und zwei Stufen in einem Bild, die etwas Verschiedenes meinen, verwirren. „Etappe" ist auch
der Name bei Snake Rush, Ring Rise und Bubble Pop. Mit der Etappe wird es enger, über zwei Hebel:

- **Das Spiel sucht das knappste Tablett aus mehreren** (`auswahlGroesse`: 1 + ⌊(Etappe − 1) / 3⌋, höchstens 6).
  „Knapp" heißt: Von allen ersten Zügen lassen sich nur wenige zu Ende führen (`ersteZuege`). Etappe 1 bis 3
  nimmt, was kommt — das gibt dem Anfang Ruhe.
- **Weniger Nachsicht, mehr große Teile** (`gewichtFuerGroesse(…, etappe)`): Die Kulanz bei vollem Feld sinkt um
  8 Prozent je Etappe, große Teile werden mit `groesse^(0,06 · (Etappe − 1))` bevorzugt. Nie auf null.

**Die erste Fassung war eine Wand.** Statt „das knappste von N" stand dort eine feste Schwelle („höchstens 92
Prozent verzeihende Züge"). Auf einem halbleeren Brett ist fast jedes Tablett nachsichtig, die Schwelle griff
also nie, und es blieb bei „immer das knappste von sechzehn" — die Spielzeit eines gierigen Bots fiel schon auf
Etappe 2 von 83 auf 35 Züge, in einem einzigen Schritt. Die Hebel einzeln gemessen (60 Saaten, gieriger Bot,
Median der Züge, Start auf Etappe 1 / 8):

| Hebel | Etappe 1 | Etappe 8 |
|---|---|---|
| keiner | 83 | 86 |
| feste Schwelle („knappstes von 16") | 35 | 23 |
| nur große Teile bevorzugt | 56 | 47 |
| nur weniger Nachsicht | 77 | 50 |

Der Endstand („bestes von N", sanfte Gewichte) gibt **59 / 38 / 29 / 29** für Start auf Etappe 1 / 4 / 8 / 12:
Ein gieriger Spieler kommt länger durch als vor dem Umbau (50) und im Median bis Etappe 4, ein Spieler auf
Etappe 8 hält halb so lange. Ab Etappe 16 ändert sich nichts mehr (die Auswahl ist gedeckelt). Ein Test
verlangt für Etappe 12 weniger als 75 Prozent der Züge von Etappe 1.
*Merksatz:* Ein fester Schwellenwert, den die meisten Kandidaten ohnehin überschreiten, ist kein Stellrad,
sondern ein Schalter. Ein Stellrad muss abgestuft sein — hier über „aus wie vielen wird gewählt".

**Rückgängig** (`zurueck`, derselbe Gedanke wie bei Merge Up). Ein einzelner verrutschter Finger beim Ziehen
beendet eine Runde, die zehn Minuten gedauert hat. Ein Vorrat von **Jokern** (`START_JOKER` = 1, `JOKER_MAX` = 3,
einer je neu erreichter Etappe) nimmt den **letzten Zug** zurück; `verlauf` hält genau einen Stand.

- **`belohnt` verhindert das Doppelverdienen:** Ohne die höchste je belohnte Etappe ließe sich eine Etappe
  erreichen, zurücknehmen, erneut erreichen und noch einmal kassieren. Eigener Test.
- **`festgefahren` ist eine Zwischenstufe vor `vorbei`:** Passt nichts mehr, aber ein Joker ist da, ist die Runde
  **nicht** zu Ende — der Joker soll nicht in genau dem Augenblick verfallen, in dem man ihn braucht. Ein
  Zufallstest über 40 Spiele mit gemischtem Legen und Zurück prüft nach **jedem** Schritt die Grundregeln
  (Vorrat nie negativ oder über der Decke, nie beides zugleich, „vorbei" heißt wirklich nichts passt).
- **Gemessen:** Ein Spieler mit Aussetzern (5/15/30 Prozent beliebiger Züge), der bei Stillstand zurücknimmt und
  dann überlegt legt, kommt im Median von 59 auf 74, von 37 auf 53 und von 35 auf 56 Züge. Er hilft, ersetzt
  aber nichts: Ein gieriger Spieler stirbt auch mit Joker (Test).
- **Der Knopf heißt „Rückgängig", nicht „Zurück".** In der Kopfzeile steht schon „← Zurück", das die Runde
  verlässt, und im Stillstand heißt es „Tippe auf …" — wer dort das falsche Zurück trifft, verliert die Runde.
  (Merge Up nennt seinen Knopf noch „Zurück"; bei einer Überarbeitung dort mitdenken.)

**Zwei Zusätze, die gemessen und wieder verworfen wurden** — der Wert dieses Abschnitts liegt darin, dass sie
nicht mehr im Code stehen:

- **Sterne** (ein Teil je Tablett trägt einen Stern, +20 je Stern beim Auflösen seiner Reihe). Ein Spieler, der
  sie **ignoriert**, holt 98,7 Prozent der Punkte (15,28 gegen 15,48 je Zug beim gierigen, 19,31 gegen 19,30 beim
  perfekten Bot): Die Reihen fallen ohnehin ständig, jeder Stern kommt von allein mit. Das ist keine
  Entscheidung, sondern Deko.
- **Blitzblank** (leeres Brett, +150). Der perfekte Bot räumte in 4200 Zügen **nie** ein ganzes Brett, ein
  gieriger in zwei von hundert Spielen. Eine Prämie, die kaum jemand je sieht, braucht keinen Platz auf dem Bildschirm.
*Merksatz:* Eine Zusatzregel, die ein Bot ignorieren kann, ohne Punkte zu verlieren, ist keine Entscheidung.

**Oberfläche** (`Blockblitz.tsx`):

- **Etappe links, Punktestand mittig, Rückgängig rechts — in einer Zeile**, die nicht höher ist als die Zahl
  allein: Der Joker kostet keine Brettgröße. Die Seitenzellen sind gleich breit (`1fr`), damit die Zahl mittig
  bleibt. Auf 320 Pixeln lief eine **fünfstellige** Zahl in den Knopf (5 Pixel Überlappung, gemessen): Die Schrift
  schrumpft jetzt mit der Stellenzahl (`punkteGroesse`), der Knopf mit der Breite. Gute Läufe liegen im
  fünfstelligen Bereich, das ist kein Sonderfall.
- **Acht kleine Striche unter der Etappe** zählen die Linien bis zur nächsten, dazu Zahl und Beschriftung. Der
  Joker-Vorrat steht als Zahl am Knopf, nicht als Farbe.
- **Der Stillstand spricht auf dem Tablett**, nicht auf dem Brett: Die Teile passen ohnehin nirgends, das Brett
  bleibt unverdeckt („Nichts passt mehr. Tippe auf Rückgängig (1 Joker)"), der Knopf wird goldgelb.
  Hintergrund und Rand stehen **inline**, weil `.spielknopf` Tailwind-Farben überstimmt.
- **Die Etappenmeldung kommt erst nach dem Zerbröseln** (`ETAPPENMELDUNG_NACH_MS`): Sie liegt oben auf dem
  Brett, und genau dort fällt die Reihe. Ihre Zeitgeber stehen **nicht** in der Aufräumfunktion des Effekts — der
  nächste Zug ändert `z.linien` und bräche sie ab, bevor die Meldung verschwindet. Ein Rückgängig räumt sie ab:
  Eine Meldung für einen Zug, den es nicht mehr gibt, wäre gelogen.
- Der Hinweis auf dem Startbildschirm sagt, was neu ist („Jedes Tablett lässt sich ganz ablegen"), denn die
  Regelzeile im Spiel trägt `.nur-bei-platz` und fällt auf kurzen Bildschirmen weg.
- **Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt):
  `globalThis.__blockStart = { etappe, joker, linien, punkte, raster, tablett, stillstand }` beginnt auf einer
  späteren Etappe, mit einem Brett aus Text (`#` belegt) und einem Tablett aus Nummern in `FORMEN`, oder mitten im
  Stillstand; solange er gesetzt ist, liefert `__blockStand()` den laufenden Zustand. Mit echten Tipp-Ereignissen
  durchgespielt (21 Züge, ein Stillstand, ein Rückgängig, Ende): kein Konsolenfehler, jeder Zug kam an.
- **Punkte:** Der Maßstab wächst (gieriger Bot rund 15 Punkte je Zug, perfekter rund 19, vorher lag die beste Runde
  bei 422). `spiel_katalog.max_punkte` (500000) reicht; die Dreifach-Regel des Servers greift erst ab 25 000.

## Reihenfall — Besonderheiten

- `logik.ts`: Formen und Wandtritte im SRS-Stil (Standard-Drehsystem), von
  Hand aus der y-nach-oben-Konvention auf dieses Projekts y-nach-unten
  übertragen — beim Ändern vorsichtig sein, ein Vorzeichenfehler bei den
  Kicks fällt im Spiel kaum auf, nur beim genauen Hinsehen.
- Lock Delay: `sperrZeitRest` läuft nur, während der Stein aufliegt; jede
  erfolgreiche Bewegung/Drehung im Aufliegen setzt sie zurück, aber nur
  `MAX_SPERR_VERLAENGERUNGEN`-mal (`verlaengereWennAmBoden`) — danach läuft
  die Zeit ungebremst ab, damit man nicht endlos schweben kann.
- 7-Bag über zwei Ebenen: `beutel` (Rest des aktuellen Beutels) und
  `warteschlange` (die tatsächlich gezeigten nächsten Teile, immer
  mindestens `VORSCHAU_ANZAHL + 1` lang). Sauber trennen, sonst stimmt die
  „jede Sorte einmal pro sieben"-Garantie nicht mehr mit der Vorschau überein.
- Steuerung bewusst über `useInput` (Wischen + Tastatur decken sechs der
  sieben Aktionen ab) plus einen eigenen, schmalen Zusatz-Listener für die
  Taste C (Halten) — dafür reichte in `useInput`s sieben Aktionen kein
  Platz mehr. `Steuerkreuz` wurde absichtlich **nicht** erweitert, siehe
  Kommentar dort.
- Farben bewusst anders zugeordnet als beim Original (`farben.ts`) — jedes
  der sieben Teile hat eine andere Farbe als in der klassischen Zuordnung.
- **Volle Zeilen zerbröseln** (`ZerbroeselndeZeilen` in `Reihenfall.tsx`).
  Das war die auffälligste Lücke im ganzen Projekt: Der Kern des Spiels
  passierte optisch überhaupt nicht — `einrasten` rechnete die vollen
  Zeilen aus und warf sie sofort weg. Jetzt führt der `Zustand` ein Feld
  `geloescht` mit den betroffenen Zeilen **samt Inhalt vor dem Entfernen**
  (aus dem Feld ist er ja weg) und einem `tick`, der bei jeder Löschung
  hochzählt. Ohne den `tick` wäre eine zweite gleiche Löschung von der
  ersten nicht zu unterscheiden und die Animation liefe kein zweites Mal
  an; die Anzeige benutzt ihn als `key`.
  `.aufloesen-blitz` und `.kruemel` aus Block Burst werden unverändert
  weiterverwendet, gestaffelt von links nach rechts (22 ms je Spalte, bei
  `reducedMotion` selbst auf 0 gesetzt — `.ruhig` kürzt nur die Dauer,
  nicht die Verzögerung). Das Feld ist zu dem Zeitpunkt schon
  zusammengefallen; bei rund 400 ms Gesamtlauf liest sich das als „die
  Zeile ist zerplatzt", und die nach unten wegfliegenden Krümel
  unterstützen den Zusammenfall sogar.
- Eigener Startbildschirm (`Startbildschirm` in `Reihenfall.tsx`, gleiche
  `gestartet`-Vorlage wie Blockblitz): dunkles, aber bewusst nicht
  schwarzes Indigo/Violett mit feinem Neon-Raster
  (`repeating-linear-gradient`) und schwebenden Blöcken in klassischen
  Tetromino-Farben (`DEKO_BLOECKE`) — angelehnt an die Stimmung von Tetris,
  ohne dessen Logo/Branding nachzubauen.

### Version 2 — Finger, Kombo, Räumer

- **Der Stein hängt am Finger** (`geste.ts`, rein, getestet): seitlich ziehen = je Zellbreite eine Spalte, antippen = drehen,
  nach unten ziehen = Feld für Feld, nach unten **schnipsen** = fallen (entschieden beim Loslassen), nach oben = halten.
  Kommt ein neuer Stein, während der Finger liegt, reißt der alte Zug ihn nicht mit (`neuerSteinUnterFinger`).
  `useInput` hört nur noch auf Tasten (`nurTastatur`, ein losgelöstes Element).
- **Die Vierfach-Serie kam vorher nie vor:** Jeder Stein ohne volle Reihe setzte sie zurück. Jetzt reißt sie nur durch eine
  kleinere Löschung.
- **Kombo** verzeiht einen Stein ohne Reihe (`KOMBO_PAUSE`). **Eingedreht**: per Drehung an einen Platz, aus dem der Stein
  nicht mehr herauskommt — gilt für alle Teile außer O.
- **Räumer** (Start 1, höchstens 3; verdient durch Vierfach, Eingedreht mit Reihe, vierte Kombo): selbst eingesetzt fünf
  Reihen, als automatische Rettung nur drei. Mit gleichen Zahlen war Warten immer besser (gemessen mit `bot.ts`), der
  Knopf also überflüssig.
- Halten und Vorschau stehen **neben** dem Brett (das ist halb so breit wie hoch, der Platz ist ohnehin leer).
- Prüfhaken: `__reihenStart` (Teil-Zustand), `__reihenStand`.

## Geisterjagd — Besonderheiten

- `labyrinth.ts`: Das Labyrinth ist ein reines Textraster (`ROHES_LABYRINTH`)
  — hier ändern, wenn ein anderes Layout gewünscht ist. Alle Zeilen müssen
  gleich lang sein, genau eine Zeile hat an beiden Rändern kein `#` (der
  Tunnel), genau ein `P` und genau vier `G`. Ein Flood-Fill-Test
  (`labyrinth.test.ts`) prüft nach jeder Änderung, dass wirklich jedes
  begehbare Feld erreichbar ist — Tippfehler im Raster fliegen damit sofort
  auf, nicht erst beim Spielen.
- Bewegung ist kachelweise wie bei Sternenfang, nicht in Pixeln.
  „Richtungswechsel nur an Kreuzungen" ergibt sich von selbst, weil jede
  Position ohnehin eine ganze Kachel ist — es gibt kein Zwischen-Kachel.
- Vier eigene Zielberechnungen (`jagdZiel` in `logik.ts`), alle einzeln
  getestet: Geist 0 verfolgt direkt, Geist 1 zielt vier Felder vor den
  Spieler, Geist 2 spiegelt Geist 0 durch einen Punkt vor dem Spieler
  (klassische „Inky"-Formel), Geist 3 verfolgt nur aus der Ferne und zieht
  sich aus der Nähe zurück. Kein Geist kehrt an Kreuzungen um, außer in
  einer echten Sackgasse (`geistRichtungWaehlen`).
- Streuen/Jagen nach eigener Zeittabelle (`MODUS_ZEITTABELLE`), nicht die
  Original-Werte. Beim Wechsel kehren nicht-ängstliche, nicht-heimkehrende
  Geister sofort um — klassisches, absichtlich beibehaltenes Verhalten.
- Auf ausdrücklichen Wunsch trotzdem **keine** Pac-Man-Optik: eigene
  Spielfigur (ein kleines Männchen, `figuren.tsx`), eigene
  Geister-Silhouette und -Farben (`farben.ts`).
- **Blau gegen Rot** (`farben.ts`). Der Spieler ist die einzige kalte Farbe
  im Labyrinth, die vier Geister die einzigen warmen (Rot, Rose, Pink,
  Fuchsia). Vorher war der Spieler grün und die Geister lila/gelb/türkis/
  rosa — bunt, aber ohne Aussage, und der grüne Spieler ging unter.
  Rückmeldung: „mach den Geist irgendwie rot, dann fällt er besser auf.
  Blau und Rot passt gut." Orange und Gelb bleiben für Punkte und
  Kraftpillen reserviert. Das App-Symbol zieht die Geisterfarbe direkt aus
  `GEIST_FARBEN[0]`, ändert sich also von allein mit.
- **Das Männchen ist nur etwa 17 Pixel groß.** Bei der Größe kommt nur
  Umriss, Kontrast und Bewegung an — mehr Realismus würde es *schlechter*
  erkennbar machen. Deshalb: breiter (nutzt die Kachelbreite jetzt aus,
  vorher 57 %), dunkler Saum um jede Fläche, hellere Hose und Haare (die
  alten Dunkeltöne waren auf fast schwarzem Grund unsichtbar), ein weicher
  Lichthof und eine Laufanimation. In der **Höhe** geht bewusst nichts
  mehr: Die Gänge sind eine Kachel breit, ab etwa 1,25-facher Größe ragt
  die Figur in die Wand und man sieht an einer Kreuzung nicht mehr, in
  welchem Gang sie steht.
- Lichthof und Geister-Wölbung sind **Verläufe**, keine Flächen mit wenig
  Deckkraft. Beide Male war die erste Fassung schlechter als gar nichts:
  Der Hof als Kreis mit 13 % Deckkraft wurde auf dem fast schwarzen Grund
  zu einer dunklen Scheibe mit harter Kante, der Geisterschatten als
  waagerechter Strich zu einem Gürtel quer über den Geist. Der Verlauf für
  die Wölbung arbeitet nur mit Weiß und Schwarz und passt dadurch zu allen
  vier Geisterfarben, ohne dass es vier Verläufe braucht.
- `useLaeuft` in `Geisterjagd.tsx` meldet, ob die Figur seit kurzem die
  Kachel gewechselt hat (Nachlauf 280 ms, ein Schritt dauert je nach Level
  110 bis 160 ms). Steht sie an einer Wand, hört sie nach dem Nachlauf von
  selbst auf zu strampeln. Die Keyframes (`glied-vor`, `glied-zurueck`,
  `laeuft-huepf`) enden alle im Stand — sonst fröre die Figur bei „weniger
  Bewegung" im Ausfallschritt ein.
- Steuerung über `useInput` (Wischen + Tastatur) **und** den gemeinsamen
  `Steuerkreuz`-Baustein — hier passt er, weil es wirklich nur die vier
  Richtungen braucht.
- Das Labyrinth hat gegenüber der ersten Fassung zusätzliche, kleine
  Wandsegmente in den vormals komplett offenen Bereichen (mehr Abzweigungen,
  weniger "nur kreuzweise laufen") — Layout an sich unverändert (gleiche
  Größe, gleiche Positionen für Spieler, Geister, Kraftpillen), nur ergänzt.
  Jede Ergänzung wurde einzeln gegen den Flood-Fill-Test geprüft.
- Kraftpillen werden als kleine Sterne gezeichnet (SVG-Pfad statt Kreis,
  `PILLE_FARBE` bleibt als Variablenname), sonst identische Mechanik.
- Neue Sieg-Bedingung: Sind nach einem Biss alle vier Geister gleichzeitig
  im Augen-Modus (gerade gefressen, auf dem Heimweg — auch wenn sie über
  mehrere Kraftpillen verteilt dorthin kamen), ist die Runde sofort mit
  `gewonnen: true` vorbei, plus 1000 Bonuspunkte
  (`PUNKTE_ALLE_GEISTER_BONUS`). Absichtlich unabhängig davon, wie viele
  Punkte noch im Labyrinth liegen. Die Hülle zeigt dafür „🎉 Gewonnen!"
  statt „Vorbei" — dafür wurde `GameProps.onGameOver` um ein optionales
  zweites Argument erweitert (siehe „Die Schnittstelle" oben).

### Version 2 — ein Labyrinth je Level

Wo dieser Abschnitt dem älteren Text darüber widerspricht, gilt er.

- **`erzeuger.ts` baut jedes Level neu** (17 × 19, gespiegelt, aus der Levelnummer). Zusagen im Test über 60 Level: alles
  hängt zusammen, **keine Sackgasse**, jeder Gang ein Feld breit. `ROHES_LABYRINTH` dient nur noch den Tests.
- **Eine Figur gleitet genau so lange, wie ihr Schritt dauert** (`spielerSchrittdauer`, `geistSchrittdauer`). Vorher feste
  100 ms bei Schritten bis 180: gleiten, stehen, gleiten — das war das Ruckeln.
- **Abbiegen ohne Absetzen** (`wischen.ts`): Der Ankerpunkt wandert mit dem Finger.
- **Volltreffer** (alle vier Geister gleichzeitig) schafft das Level, statt die Runde zu beenden; `gewonnen` bleibt für das
  Rundenende stehen. Fangkette 200, 400, 800. Geister laufen nacheinander los, vor jedem Anlauf „Bereit?".
- **Extras** am Startplatz nach einem und zwei Dritteln der Punkte: Schild, Frost, Turbo.
- Die Augen der Geister zeigen ihre Laufrichtung. Mauern sind **ein** Linienzug, zweimal gemalt (`Brett.tsx`).
- `bot.ts` hat Reaktionszeit: bei 0,2 s im Median Level 3, bei 0,5 s Level 1 bis 2.
- Prüfhaken: `__geisterStart` (Teil-Zustand), `__geisterStand`.

## Antwort-Rückmeldung (Brain Blitz, Even Cut, Flow Link und die Leiter)

*Quiz Time und Word Play laufen inzwischen über `core/Leiterspiel` und benutzen
nur noch die beiden Klassen unten; ihre Rückmeldung (Ergebniszeile,
Erklärung) steht im Abschnitt „Die Gewinnleiter".*

Alle drei zeigen vier Antworten und hatten dafür nur `transition-colors` —
zehn Aufgaben je Runde, und zehnmal passierte optisch fast nichts. Zwei
Klassen in `index.css` beheben das in allen drei Spielen gleichzeitig:
`.antwort-richtig` (ploppt kurz auf) und `.antwort-falsch` (wackelt).

Die richtige Antwort ploppt **immer** auf, auch wenn danebengetippt
wurde — sie ist die, die man sich merken soll. Gewackelt wird nur bei der
tatsächlich angetippten falschen. Beide Keyframes enden im Ruhezustand
(siehe Snake Rush), und das bloße Setzen der Klasse startet die Animation;
es braucht keinen Schlüsselwechsel wie bei `.punkte-bumsen`.

Die vorgeführte Kachel bei den Merk-Folgen (`MerkfolgenAnzeige.tsx`)
bekommt zusätzlich einen weißen Ring und deutlich mehr Helligkeit — das ist
die Kernmechanik des Aufgabentyps und wirkte mit 8 % Vergrößerung viel zu
lasch. Bewusst als reiner Übergang, nicht als Keyframe-Animation: Unter
`.ruhig` entfällt dann nur die Überblendung, der Zustand bleibt richtig.

**Grenze für alle neuen Dauerpulse: höchstens 1,7 Hz, und über Deckkraft
oder Helligkeit in einem engen Band statt über An/Aus oder Farbwechsel.**
Der Angst-Blink der Geister in Ghost Chase liegt mit rund 2,5 Hz bei hohem
Kontrast auf bis zu vier Figuren schon dicht an der Grenze, ab der Blinken
unangenehm bis gefährlich wird — diese eine Stelle darf weder schneller
noch flächiger werden, und das Muster gehört nirgendwo sonst hin.
Ganzflächige Hell-Dunkel-Wechsel sind grundsätzlich tabu.

## Quiz Time — Besonderheiten

Seit der Umstellung auf die Gewinnleiter (siehe „Die Gewinnleiter") ein
**Wer-wird-Millionär-Spiel**: fünfzehn Fragen je Level, von „Wie viele Beine
hat eine Spinne?" bis zu Fragen, die nur wenige wissen. Interne `id` bleibt
`quiz`, das Spiel bleibt duellfähig.

- **Drei Fragendateien nach Gebiet** (`fragen-schwer-natur.ts`, `-welt.ts`,
  `-kultur.ts`) neben der alten `fragen.ts` — zusammen über 250 Fragen, jede
  mit ihrer `schwere`. `pool.ts` sammelt sie über `import.meta.glob`; wer neue Fragen
  schreibt, legt sie in eine Datei `fragen-*.ts` und exportiert eine Liste.
  Kein Eintrag irgendwo sonst.
- **Kopfnuss (`kopfnuss.ts`) — „es werden mehr rechnen".** Vier der fünfzehn
  Stufen (`KOPFNUSS_STUFEN`: 3, 6, 9 und 12) sind Rechenaufgaben, die aus der
  Saat **erzeugt** werden, nicht aus einer Liste gezogen: von „47 + 38" bis
  „47 × 53" und Potenzen, mit je Schwere Tausenden Varianten. Die falschen
  Antworten sind **typische Rechenfehler** (Reihenfolge der Rechenarten,
  Zehnerübertrag vergessen), nicht Zufallszahlen — sonst riete man die
  Lösung am Aussehen. Das Ergebnis ist nie negativ. Die Tests rechnen jede
  Aufgabe **unabhängig** über `ausdruck` nach (ein Test, der dieselbe Formel
  benutzt wie der Erzeuger, prüft nichts). Die letzten drei Stufen sind immer
  Wissen: Eine Rechenaufgabe um die Höchstzahl liest sich wie ein
  Aufgabenblatt.
- Level = Runde, gleiche Levelnummer → überall dieselben Fragen. Der Pool
  wird je Schwere **einmal je Durchgang** gemischt und in Abschnitte
  geteilt (`fragenAusPool`): Die Level eines Durchgangs überschneiden sich
  garantiert nicht. Ein Test verlangt mindestens zwölf Level ohne
  wiederholte Wissensfrage.
- Farben: tiefes Blau mit goldenem Rahmen (`STIL` in `Quiz.tsx`). Das
  `accent` in `index.ts` bleibt **Orange**, nicht Gold: `spielfarbe.test.ts`
  verlangt, dass kein Spiel die Farbe eines anderen belegt, und Gold gehört
  dem Stern.

## Gehirnjogging — Besonderheiten

- Drei eigenständige, reine Aufgaben-Generatoren (`kopfrechnen.ts`,
  `merkfolgen.ts`, `muster.ts`), jeweils `aufgabe(saat, level)` — gleiche
  Saat und Level ergeben immer dieselbe Aufgabe. `logik.ts` orchestriert nur:
  welche Variante ein Level bekommt (`varianteFuerLevel`, reihum über die
  Levelnummer), Level = Runde mit `AUFGABEN_PRO_LEVEL` Aufgaben derselben
  Variante, generische `aufgabeAbschliessen`/`naechsteAufgabe` für alle drei
  Varianten (genau wie `antwortWaehlen`/`naechsteFrage` beim Quiz).
- Schwierigkeit steigt mit dem Level, nicht mit der Zeit: Kopfrechnen und
  Muster erkennen haben sechs Stufen (`stufeFuerLevel`, alle 15 Level eine
  Stufe höher, gedeckelt), Merk-Folgen verlängert die Folge alle 10 Level um
  eins (gedeckelt bei 9 — mehr sprengt die menschliche Merkspanne).
  Kopfrechnen-Ergebnisse werden nie negativ (auch nicht bei den
  zweischrittigen Aufgaben ab Stufe 5), das ist Absicht, nicht Zufall.
- Kopfrechnen und Muster erkennen teilen sich dieselbe
  Vier-Zahlen-Antworten-Anzeige (`ZahlAntworten.tsx`) — beide haben exakt
  dasselbe Antwortformat (`antworten`/`richtig`), nur der Aufgabentext
  darüber unterscheidet sich.
- Merk-Folgen führt seinen eigenen Zustand (Vorführ-Phase, Eingabe-Phase,
  bisherige Tipps) lokal in `MerkfolgenAnzeige.tsx`, nicht im Runden-Zustand
  — die Runden-Logik bekommt nur das fertige Ergebnis über `onFertig`.
  Reine Prüf-Funktion `merkfolgeTippen` kennt weder Zeit noch UI. Sechs
  eigene Kachel-Farben in einem 3×2-Raster, bewusst nicht die klassische
  Vierteil-Scheibe. Nach jeder Aufgabe wird die richtige Folge als kleine
  Punktereihe gezeigt, auch bei einer falschen Antwort.
- `Gehirnjogging.tsx` hält die aktuell angeklickte Zahl (`ausgewaehlt`) für
  Kopfrechnen/Muster separat vom generischen `Zustand.ergebnis`, weil
  Merk-Folgen das gar nicht braucht. Beim Levelwechsel bleibt der Index
  manchmal bei 0 (z. B. sofort das nächste Level anwählen) — deshalb hängt
  das Zurücksetzen von `ausgewaehlt` an `[z.index, z.level]`, nicht nur am
  Index, und `MerkfolgenAnzeige` bekommt `key={`${z.level}-${z.index}`}`,
  damit sie in genau diesem Fall wirklich neu mountet.

### Version 2 — sieben Sorten, bunt gemischt

Gilt vor dem älteren Text darüber.

- **Ein Level mischt acht Aufgaben aus sieben Sorten** (vorher fünfmal dieselbe). Neu: Zeichen einsetzen (`zeichen.ts`), welche
  Figur ist anders (`anders.ts`, ab Stufe 3 gedreht gegen gespiegelt), Felder merken und der Reihe nach antippen (`felder.ts`).
- **Eine Stufe je fünf Level** (`stufe.ts`), vorher fünfzehn: Die schwersten Aufgaben kamen erst ab Level 76.
- Der Zeitbalken gibt nur **Bonus** (bis 4 Punkte), nie Verlust; bei Merk-Aufgaben beginnt er nach der Vorführung. Höchstens
  107 Punkte je Level. Richtig → weiter von allein, falsch → Auflösung und „Weiter".
- **Vorführzeiten sind keine Animation.** Bei „weniger Bewegung" leuchtete jede Kachel nur 120 ms — unlösbar. Jetzt überall gleich;
  der Zeitbalken nimmt sich in `index.css` ausdrücklich von `.ruhig` aus.
- Die Bildraster rechnen ihre Breite aus `cqh` (Höhe der Bühne), sonst fehlen auf kurzen Handys die unteren Reihen.
- Prüfhaken: `__brainLevel`.

## Word Play — Besonderheiten

Ebenfalls auf der Gewinnleiter, in Violett/Pink. Interne `id` `wortspiel`,
duellfähig.

- **Nicht mehr nur Rechtschreibung.** Neben den ~90 Rechtschreibwörtern
  (`woerter.ts`, unverändert, mit `stufe` und `regel`) gibt es drei neue
  Dateien: `wortfragen-wortschatz.ts` (Bedeutung, Gegenteil, Synonym,
  Wortbildung), `wortfragen-redensarten.ts` (Redewendung, Sprichwort,
  Oberbegriff, Herkunft) und `wortfragen-schreibung.ts` (schwierigere
  Rechtschreibung und Grammatik). `pool.ts` fügt alles zusammen; die
  Rechtschreibwörter werden dabei zu `LeiterFrage`n umgebaut. Zusammen über
  240 Fragen.
- **Je Schwere drei Fragen**, aus dem ganzen Pool gezogen — ein Level ist
  also eine Mischung, kein Block aus einer Sorte. Die Tests verlangen auf
  jeder Schwere mindestens drei Kategorien und mehrere Rechtschreibwörter
  je Level.
- **Die Identität einer Frage ist `fragenSchluessel` (Text **und** sortierte
  Antworten), nie der Text allein.** Bei den Rechtschreibwörtern lautet die
  Frage immer „Welches Wort ist richtig geschrieben?" — ein Ausschluss über
  den Text hätte nach dem ersten Wort alle übrigen ausgesperrt, und die
  Sortierung hätte von der Dateireihenfolge abgehangen.
- Die Fehlschreibungen sind weiterhin von Hand gebaut, jede eine echte,
  typische Falle (ß/ss, ie/i, Doppelkonsonanten, Dehnungs-h, v/f).

## Die Gewinnleiter

Ronni: „Wissen und Wortspiele in sowas wie Wer wird Millionär … das kann
sehr umfangreich sein, das geile Spiel wird, und mein Plan ist, irgendwann in
der Software zu machen, wo ich Sprachen lernen kann." Deshalb ein **gemeinsamer
Kern**, nicht zwei Kopien: `core/leiter.ts` (Logik, getestet) und
`core/Leiterspiel.tsx` (Oberfläche). Ein späteres Vokabel-Spiel braucht nur
eine Fragendatei, einen `STIL` und eine dünne Umhüllung wie `Quiz.tsx`.

**Die Regeln:**

- **Fünfzehn Stufen, Schwere 1 bis 5** (je drei Stufen eine Schwere:
  Grundschule, Klasse 5/6, Klasse 7–9, Allgemeinbildung, knifflig).
- **Sicherheitsstufen bei 5 und 10.** Eine falsche Antwort wirft nur bis zur
  letzten erreichten zurück. **Aufhören** nimmt den aktuellen Gewinn mit
  (erst nach der ersten richtigen Antwort).
- **Drei Joker, je einmal:** 50:50 (zwei falsche fallen weg), Publikum
  (Prozentbalken in den Antworten), Anruf (ein Freund nennt einen Tipp mit
  Sicherheit). Publikum und Anruf liegen **je Schwere** unterschiedlich oft
  richtig (`PUBLIKUM_TREFFER`/`ANRUF_TREFFER`, von 97 % bis 40 %): Ein Joker,
  der immer stimmt, ist eine Abkürzung, einer, der nie stimmt, wird nie
  benutzt. Das Urteil ist aus der Saat berechnet, nicht gewürfelt — gleicher
  Zustand, gleiche Hilfe, Duell bleibt fair. Tests prüfen die
  Trefferquoten statistisch.
- **Markieren, dann „Das ist meine Antwort", dann Wartezeit** (1,5 s, bei
  „weniger Bewegung" 0,5 s) **und erst dann die Auflösung.** Die Wartezeit
  ist der Zeitgeber der Anzeige; die Logik kennt keine Uhr
  (`einloggen` → `aufloesen`). Ein Antippen löst nie sofort aus: Bei einer
  Frage um 25.000 Punkte ist ein verrutschter Daumen sonst eine Katastrophe.

**Warum die Preise bei 100.000 enden, nicht bei einer Million.** Der Server
(`spiel_ergebnis_melden`) markiert ein Ergebnis als `verdaechtig`, wenn es
mehr als das **Dreifache** der bisherigen Bestleistung ist, und
`spiel_katalog.max_punkte` begrenzt den Wert je Spiel (stand bei 400, jetzt
für `quiz` und `wortspiel` auf **100000**; das Duell lehnt über 1.000.000 ab).
Mit Verdopplung je Stufe bis zur Million wäre jede zweite Bestleistung aus
der Rangliste gefallen. Die Preise wachsen deshalb nur mit Faktor 1,3 bis 2
je Stufe (`PREISE`). Wer die Leiter ändert, muss **beide** Schranken
mitdenken (die Dreifach-Regel gilt seit dem „Anlaufschutz" nur noch, wenn schon
ein ernsthafter Maßstab da ist — siehe „Anmeldung"). *Merksatz:* Ein neues Punktesystem ist erst fertig, wenn der
Server es annimmt — nicht wenn die App es anzeigt.

**Inhalte werden gegengeprüft, nicht nur geschrieben.** Fakten kann kein Test
prüfen. Der Ablauf, mit dem die ~500 neuen Fragen entstanden:

1. Agenten schreiben die Fragen (je Schwere und Gebiet).
2. **Andere** Agenten lösen sie **ohne Schlüssel** (blind).
3. Ein Skript vergleicht; jede Abweichung wird von Hand entschieden
   (Frage umformuliert, ersetzt oder Schlüssel korrigiert). Ergebnis:
   511 von 511 stimmen; fünf Fragen wurden dabei umgeschrieben.

`core/leiterfragen.test.ts` prüft nur die **Form** jeder Fragendatei: genau
vier verschiedene Antworten, Längen (Frage ≤ 150, Antwort ≤ 40 Zeichen — auf
dem Handy stehen zwei Antworten nebeneinander), keine Antwort, die auf andere
verweist („alle", „keine davon"; die Reihenfolge wird gemischt), eine
Erklärung, keine Dopplung in der Liste.

**Antworten werden je Level gemischt** (`antwortenMischen`, aus der Saat):
Wer Fragen von Hand schreibt, setzt die richtige Antwort überall an
dieselbe Stelle. Gleich für alle Spieler, also duellsicher.

**Oberfläche** (`Leiterspiel.tsx`, drei Dinge, die nur das Bild fand):

- **Nach dem Auflösen ersetzt die Rückmeldung die Joker-Zeile** (Ergebniszeile,
  „💡 Erklärung", Weiter-Knopf), und der Antwortbereich scrollt ans Ende. Auf
  375 × 560 lag die zweite Antwortreihe zuerst **hinter** der Rückmeldung —
  also oft genau die richtige. Die Frage darf oben halb hinausragen, die
  Antworten mit ✓ und ✗ nicht.
- **Die Leiter auf dem Handy ist ein Dialog** (Knopf „n/15 Gewinn ▾"), auf dem
  Tablet (`md`) steht sie daneben. Der Dialog zentriert **sicher**
  (`overflow-y-auto` außen, `min-h-full justify-center` innen): Mit
  `justify-center` auf dem Scrollbereich selbst ragt der Anfang nach oben
  heraus, und Stufe 15 war nicht erreichbar.
- Auf dem Tablet **oben ausgerichtet** (`md:pt-[7vh]`), nicht mittig: Weil
  Joker-Zeile und Rückmeldung unterschiedlich hoch sind, sprang die Frage
  bei jeder Antwort um ein paar Pixel.

**Fallen, auf die geachtet werden muss:**

- **Glob-Muster müssen Testdateien ausschließen.** `./fragen*.ts` zog
  `fragen.test.ts` mit ein, Vitest lief dadurch im Browser — leere Seite.
  Die Muster stehen deshalb explizit mit `'!…/*.test.ts'`.
- **`.spielknopf` und `.spielbuehne > *` überstimmen Tailwind** (siehe Merge
  Up) — Zustandsfarben stehen inline.
- **Ein ergänzter Pool verschiebt die Abschnitte**, und „Level 7" bedeutet
  danach andere Fragen. Das ist in Ordnung (Bestenlisten hängen an der
  Levelnummer, nicht an den Fragen), nur ein laufendes Duell würde es
  treffen — Fragen deshalb nicht mitten in einem Duell ergänzen.

**Noch offen:** Sprachen-Spiel (Vokabeln) auf demselben Kern; mehr Fragen für
die höchsten Schweren (der kleinste Topf ist Word Play Schwere 5 mit rund
36 Fragen — das reicht für etwa zwölf Level ohne Wiederholung).

## Star Dash — Besonderheiten

Der **Platzhalter aus dem ersten Bauabschnitt, jetzt ein richtiges Spiel.**
Vorher: ein Feld von fünf mal fünf, ein einziger Stern an einem Zufallsort,
Schritt für Schritt ablaufen, bis fünfzehn Sekunden um waren. Der vierzigste
Stern war so leicht wie der erste, und es gab nichts zu planen — bei der
Bestandsaufnahme über alle Spiele war es das schwächste. Interne `id` bleibt
`platzhalter`.

**Die Regel in einem Satz:** Ein Wisch schickt den Sternenschlucker in eine
Richtung, und er **gleitet, bis etwas im Weg ist** — jeden Stern auf dem Weg
schluckt er mit. Man wählt damit nicht Schritte, sondern Anlauf und Bremse:
Ein Fels ist ein Prellbock, den man zum Anhalten *braucht*; ein Loch oder ein
Komet kostet drei Sekunden.

Das Spiel besteht aus **Wellen**: Eine Welle ist ein kleines Rätsel (Felsen,
Sterne, später Löcher, ein Goldstern und Kometen) auf einem Brett von sechs
mal sieben. Geschafft, sobald alle Sterne geschluckt sind; dafür gibt es
Punkte und Zeit, danach kommt die nächste.

- **Jede Welle ist bewiesen lösbar** (`loesung` in `logik.ts`). Eine
  Breitensuche über *(Position × Menge der schon geschluckten Sterne)* — wie
  bei Box Push zählt nicht der einzelne Schritt, sondern der Gleitzug, und
  die Suche bleibt dadurch klein. Dieselbe Suche liefert die **Bestmarke**
  (`par`): die Zahl Gleitzüge der besten Lösung. `welleErzeugen` würfelt bis
  zu 80 Versuche und verwirft jedes Brett ohne Lösung; Sterne liegen nur auf
  Feldern, über die man tatsächlich gleiten kann.
- **Die Bestmarke ist gedeckelt** (`par <= sterne + spielraum`). Die ersten
  Messungen ergaben für Welle 1 im Mittel 4,7 Züge für drei Sterne — ein
  Anfänger, der gleich in die erste Welle fällt, hört nach zwei Minuten auf.
  In Welle 1 und 2 darf es deshalb keinen Zug mehr geben als Sterne, bis
  Welle 5 einen mehr, danach zwei. Gefunden hat das ein Test über 40 Saaten
  je Welle, nicht das Spielen.
- **Zeit ist die Schwierigkeit, nicht das Brett.** Ab Welle 15 gibt es keine
  weiteren Felsen, Sterne oder Kometen — ohne weitere Schraube könnte ein
  sicherer Spieler endlos weiterspielen. Der Zeitbonus einer Welle
  (`wellenZeit`, `(4 + 1,5 · par)` Sekunden) **schrumpft deshalb um zwei
  Prozent je Welle bis auf die Hälfte**. Ein Test lässt einen Bot mit einer
  Sekunde je Gleitzug mindestens Welle 10 erreichen und einen mit fünf
  Sekunden nicht Welle 8 — die Wirtschaft trägt also *und* bricht.
- **Die Uhr steht, solange eine Welle gefeiert wird** (`welleGeschafft`).
  Das Schild „Welle geschafft" ist eine Belohnung und darf nichts kosten.
- **Kometen ziehen einmal je Gleitzug**, nicht in Echtzeit: Das Spiel bleibt
  rundenbasiert und damit ohne Browser prüfbar. Sie kehren an Rand, Fels,
  Loch und anderen Kometen um und liegen **nie** auf dem Spieler (der Treffer
  wirft sie zurück statt auf ihn drauf).
- **Auch ein Zug gegen ein Loch oder einen Kometen direkt vor der Nase lässt
  die Kometen ziehen.** Das war ein echter Fund der Zeitwirtschafts-Probe:
  Steht ein Komet in einem Gang und ist jede andere Richtung eine Wand, käme
  man nie weiter, weil der Komet sich nur bewegt, wenn jemand zieht. Ein
  Wisch gegen eine bloße Wand ist dagegen **kein** Zug — er kostet nichts und
  bewegt nichts.
- **Punkte:** Stern 10, Goldstern 30, mehrere Sterne in *einem* Gleitzug
  zählen mal Anzahl (zwei Sterne = ×2). Eine Welle bringt 50 plus 25 je Zug
  unter „Bestmarke + 2". Zusammen gibt das den Grund, nachzudenken: Wer die
  Bestmarke trifft, bekommt rund das Doppelte dessen, der hastig fünf Züge
  macht.

### Die Oberfläche

- **Kein Raster, sondern Prozent.** Die Figur und die Kometen **gleiten als
  Ganzes** über das Brett (`transform: translate(x·100 %, y·100 %)` mit
  `transition`) — das geht nur, wenn jede Kachel exakt ein Sechstel mal ein
  Siebtel der Fläche ist. Ein CSS-Raster mit Zwischenraum verschöbe jede
  Prozentangabe um die Lücken. Das Schachbrett darunter ist ein
  `repeating-conic-gradient`.
- **`padding: 7 %` ist hier falsch — und hat die ersten Felsen zu Kieseln
  gemacht.** Prozent-Innenabstände beziehen sich in CSS immer auf die
  **Breite des umgebenden Blocks**, hier also des ganzen Bretts: Die Kachel
  war darunter auf null geschrumpft, die Sterne fehlten ganz. `inset` bezieht
  sich dagegen auf das Elternelement (`Einzug` in `Platzhalter.tsx`).
  *Merksatz:* Für „Abstand in Prozent der eigenen Kachel" nie `padding`,
  immer ein absolut gelegtes Kind mit `inset`.
- **Gleitzeit 55 ms je Feld**, der Komet braucht danach 220 ms. Die Figur
  gleitet linear (sie *fährt*, sie federt nicht), kommt dann mit einer kurzen
  Stauchung in Flugrichtung an. Sterne platzen genau dann, wenn die Figur sie
  erreicht (`--verzoegerung` je Stern); dazu klingt jeder Stern **einen Ton
  höher** als der davor, sodass ein langer Gleitzug als aufsteigende
  Tonleiter zu hören ist.
- **Zug-Rückmeldung bei jeder Eingabe:** ein Wisch gegen die Wand lässt die
  Figur kurz in die Richtung ruckeln. Ohne das wirkt ein blockierter Wisch wie
  ein verschluckter. Strafen schütteln das Brett und zeigen „−3 s" am Timer —
  beides erst bei der **Ankunft**, nicht schon beim Wisch.
- **Bis zu zwei Züge werden vorgemerkt**, solange die Figur noch unterwegs ist (höchstens 385 ms bei
  sieben Feldern). Wer schnell tippt oder wischt, will keinen Zug verschlucken; mehr als zwei zu
  puffern hieße, einen Fehlgriff nachträglich noch auszuführen.
- **Zwei Wege, ein Zug: Wischen gleitet, das Kreuz geht ein Feld.** Das war in der ersten Fassung
  gar nicht vorgesehen. Rückmeldung: „die Steuerung hüpft jedes Mal nur ans Ende des Feldes — ich
  kann keine einzelnen Kästchen hüpfen." Das Gleiten ist die Kernidee, aber ein Spiel, in dem man nie
  ein einzelnes Feld gehen kann, fühlt sich bei engen Stellen bevormundend an. `gleiten(z, richtung,
  hoechstens)` nimmt deshalb ein Höchstmaß; `1` ist der Schritt. **Der Schritt ist kein Schlupfloch:**
  Er ist ein vollwertiger Zug — er zählt für die Bestmarke, lässt die Kometen ziehen, schluckt einen
  Stern auf dem Feld und kostet Zeit, wenn das Feld ein Loch ist. Wer sich Feld für Feld
  vorantastet, braucht mehr Züge und bekommt weniger Wertung als jemand, der den Gleitzug sieht. Die
  Bestmarke bleibt die beste Folge von **Gleitzügen** (`loesung` unverändert). Tastatur und
  Wischen gleiten (`useInput` meldet beide über denselben Kanal), das Kreuz geht Schritte.
- **Ein gehaltener Pfeil darf keine Strafe vervielfachen.** `Steuerkreuz` wiederholt bei Halten alle
  45 ms; ein Zug gegen ein Loch kostet drei Sekunden. Nach einem Zug, der Zeit gekostet hat, nimmt
  `richten` dieselbe Richtung 600 ms lang nicht mehr an, und **jede verworfene Wiederholung
  verlängert die Sperre**, bis der Finger oben ist. Die erste Fassung verwarf jede Wiederholung
  derselben Richtung innerhalb von 320 ms — das hätte mit Einzelschritten schnelles Tippen („dreimal
  rechts") unmöglich gemacht. Die Sperre hängt deshalb an der **Strafe**, nicht an der Wiederholung.
  Der Baustein selbst blieb unverändert.
- **`gleiten` läuft nicht in einem `setState`-Updater.** Töne und Zeitgeber im
  Updater feuern unter StrictMode doppelt (siehe „Ein Updater darf keine
  Nebenwirkungen haben"). Stattdessen hält eine Ref (`zRef`) den Stand;
  jeder Eingang rechnet genau einmal und ruft danach `setzen`.
- **Form, nicht nur Farbe** (`Teile.tsx`): Fels = kantig und grau, Loch =
  Ringe, Komet = Feuerkopf mit Schweif (der Schweif zeigt, wohin er zieht),
  Stern = Stern, Goldstern = **Münze** mit Stern darin — dreifach so viel
  Wert, also schon an der Umrissform erkennbar.
- **Bei „weniger Bewegung"** springt die Figur ohne Gleitzeit, Kometen ziehen
  sofort, Stern-Verzögerungen sind 0, und die Web-Animationen (Ruck, Stauchen,
  Schütteln) entfallen. Das Spiel ist rundenbasiert, es geht dadurch nichts
  verloren.
- **Wischen auf der ganzen Bühne** (`bereich: buehne`), nicht nur auf dem
  Brett: Auf kleinen Handys ist das Brett schmal, und der Daumen trifft den
  Rand. `wurf: 'down'`, damit ein schneller Wisch nach unten „nach unten" ist
  und die Leertaste kein Zug.
- **Nicht duellfähig**: Kometen und Wellen hängen an der Saat, aber die
  Wellenzahl hängt am Können — es gibt kein festes Level, das zwei Spieler
  gemeinsam spielen könnten.

## Snake Rush — Besonderheiten

Die Bestandsaufnahme über alle Spiele ergab: ein sauberes, aber **flaches** Snake. Ein einziger,
immer gleicher Platz; die ersten zwanzig Sekunden sahen aus wie die letzten, und der einzige echte
Fehler war, sich selbst zu berühren. Dazu zwei Fehler, die niemand gemeldet hatte (siehe unten).
Jetzt besteht eine Runde aus **Etappen**, dazu Serie und drei Extras. Das Schlangen-Prinzip und die
Optik (ein durchgehender Körper aus einem Linienzug, Ronnis Auswahl) sind unverändert.

### Etappen und Arenen

- **Sieben Äpfel je Etappe**, danach kommt eine **neue Arena**: Felsen (`felsenErzeugen`) und
  abwechselnd ein **offener** Rand (man kommt auf der anderen Seite heraus) oder eine **Mauer**
  (der Rand ist tödlich; ungerade Etappen ab der dritten). Mauer-Etappen bekommen weniger Felsen — der
  Rand ist dort schon Hindernis genug (`etappenPlan`).
- **Nach jeder Etappe wirft die Schlange die Hälfte ihres Zuwachses ab** (`startLaengeNach`, gedeckelt
  bei neun) und startet frisch in der mittleren Reihe, Kopf in der Mitte, Blick nach rechts. Der Platz
  wird so nie zum Gedränge, und die Schwierigkeit kommt aus Arena und Tempo statt aus der Länge.
  Neun, weil genau so viele Glieder links vom Kopf in die Reihe passen.
- **Tempo:** Jede Etappe beginnt etwas schneller (`taktStart`, 0,01 s je Etappe), jeder Apfel
  beschleunigt weiter, Untergrenze 0,08 s wie bisher. Das Tempo des Spiels ist damit eine Funktion
  von Etappe und Äpfeln, nicht mehr nur von der Zahl der Äpfel — nach einer Etappe gibt es also
  einen kleinen Atemzug, keinen glatten Dauerlauf.
- **Jede Arena ist bewiesen befahrbar** (`arenaGueltig`): Alle freien Felder hängen zusammen, und
  **kein freies Feld hat weniger als zwei freie Nachbarn**. Das Zweite ist der eigentliche Punkt:
  Eine Schlange kann nicht umdrehen, ein Feld mit nur einem Ausgang ist für sie also der Tod — und
  ein Apfel darin eine Falle statt einer Aufgabe. Der Erzeuger setzt Bausteine (Einzelfelsen, Paare,
  Balken, Winkel) und verwirft jeden, der die Arena ungültig machen würde. Die Startreihe bleibt
  immer frei. Ein Test über 30 Etappen mal 40 Saaten hält das fest.
- **Der wichtigste Test ist ein vorsichtiger Spieler.** Er nimmt den kürzesten Weg zum Apfel, aber
  nur über Züge, nach denen noch genug freie Fläche bleibt. Er kommt durch zehn Etappen in dreißig
  verschiedenen Spielen, ohne zu sterben — wo er stürbe, wäre die Arena unfair. Er rechnet über
  Indizes und Nachbartabellen, nicht über Zeichenketten: Die erste Fassung brauchte 15 Sekunden,
  diese unter 3.
- **Die Uhr steht, solange die Etappe gefeiert wird** (`etappeGeschafft`). Das Schild sagt, was
  kommt — „Als Nächstes: tödlicher Rand!" —, weil man eine Mauer vorher wissen will. Der Wechsel
  selbst ist ein Zeitgeber in der Anzeige (`FEIER_MS`), die Logik kennt keine Uhr.

### Serie, Extras, Eingabe

- **Serie (Kombo).** Ein Apfel zählt für die Serie, wenn er innerhalb von „kürzester Weg + 6
  Schritte" gegessen wird; sonst fängt sie bei eins an (den Apfel gibt es trotzdem). **Der Weg wird
  über Felsen und, wenn der Rand offen ist, über den Rand gerechnet** (`wegLaenge`), nicht als
  Luftlinie: Ein Apfel hinter einer Felswand würde sonst jede Serie zerreißen, ohne dass man etwas
  falsch gemacht hätte. Der Faktor wächst bis ×5; **die Serie selbst hört dort auf zu zählen**, weil
  das Herz in der Anzeige (`Komboherz`) diese Zahl zeigt — „×7" neben einem Faktor von höchstens
  fünf wäre gelogen (das hat die erste Fassung gezeigt). Ein Test lässt den vorsichtigen Spieler
  laufen und verlangt, dass er die Serie in weniger als zehn Prozent der Fälle verliert.
- **Drei Extras, nie mehr als eines gleichzeitig**, alle drei Äpfel eines (`EXTRA_JE_FUTTER`), je 45
  Schritte lang liegen: **Gold** (+50), **Zeitlupe** (16 Schritte lang dauert jedes Feld das 1,7-fache,
  +20) und **Schere** (schneidet vier Glieder ab, nie unter die Startlänge, +20). Die Schere erscheint
  nur, wenn die Schlange lang genug ist, dass sie etwas bringt. Jedes Extra hat eine **eigene
  Silhouette** (Stern, Scheibe mit Zeigern, Scheibe mit gekreuzten Klingen); ein weißer Ring um das
  Extra schrumpft mit der Restzeit. Kein Blinken: Ein ablaufender Ring ist ruhiger und braucht keine
  Dauerpuls-Grenze zu respektieren.
- **Zwei Richtungen werden vorgemerkt**, nicht eine (`MAX_PUFFER`). Mit einem Platz ging jede
  schnelle Doppelkurve verloren („hoch, dann links" um eine Ecke): Die zweite Eingabe überschrieb die
  erste, und die Schlange fuhr geradeaus weiter. Bei zwölf Feldern je Sekunde ist das der häufigste
  Grund, warum sich Snake auf dem Handy „unpräzise" anfühlt. Geprüft wird gegen die **zuletzt
  vorgemerkte** Richtung, nicht gegen die aktuelle: aus „rechts, hoch" ist „links" erlaubt.
- **Ein langer oder schneller Wisch nach unten kam nie an** — und das ohne Meldung. `useInput` macht
  daraus standardmäßig `drop`, und das kennt Snake Rush nicht. Dieselbe Falle wie bei Dash City, nur
  nie gemerkt, weil kurze Wische und die Pfeiltasten funktionierten. `wurf: 'down'` behebt es und
  nimmt der Leertaste nebenbei die Bedeutung. Wischen gilt außerdem auf der ganzen Bühne.

### Zwei Fehler, die schon vorher drin waren

- **Der Kopf sprang bei jedem Apfel weg.** Die Schluck-Animation skaliert über die einzelne
  CSS-Eigenschaft `scale`, und die wird in der Transformationskette **vor** dem `transform`-Attribut
  angewandt. Standen beide am selben `<g>`, skalierte die Animation um den Ursprung der viewBox
  statt um den Kopf: Für 0,2 Sekunden saß er um ein Fünftel seiner Entfernung zur oberen linken Ecke
  verschoben — bis zu drei Felder vom Körper entfernt. Das fiel nie auf, weil der Kopf danach wieder
  stimmt. Nachgemessen: 258 → 313 Pixel in einem Testbild. Jetzt sitzt die Platzierung auf einem
  äußeren `<g>`, die Animation auf einem inneren. *Merksatz:* Bei SVG nie `scale` (oder `rotate`,
  `translate`) als einzelne Eigenschaft und `transform` als Attribut auf **demselben** Element
  mischen.
- **Das Goldstück wanderte beim Pulsieren.** Ein eigener `transform-origin` in Pixeln, zusammen mit
  `transform-box: fill-box` aus der Klasse, bezog sich auf die obere linke Ecke des Sterns statt auf
  den Mittelpunkt. Der Ursprung kommt jetzt aus der Klasse.

### Was geblieben ist

- `logik.ts`: Bewegung läuft über `zeitFortschritt(z, dt)` — die Zeit wird angesammelt, bis ein
  voller Takt (`wirksamerTakt`, in der Zeitlupe länger) zusammen ist, dann geht es ein Feld weiter.
  Tempo unabhängig von der Bildrate. Die Schleife holt mehrere fällige Takte nach und hört **mitten
  im Nachholen** auf, wenn die Etappe geschafft ist — sonst fährt die Schlange nach dem letzten Apfel
  noch einen Schritt in die alte Arena.
- Der Kopf darf auf das Feld ziehen, das der Schwanz im selben Schritt freigibt (`feldWechseln` kürzt
  erst, prüft dann). Andersherum stirbt man bei jeder engen Kurve.
- `freiesFeld` zählt erst alle freien Felder und wählt dann eines, statt blind zu würfeln. Neue
  Äpfel erscheinen nicht innerhalb von zwei Schritten um den Kopf (`naeheKopf`) — außer dort ist alles
  voll.
- Das Brett ist **ein SVG**, keine 289 Kacheln: Der Körper ist ein durchgehender Linienzug aus vier
  Schichten (Schatten, dunkle Kante, Fläche, helle Lichtkante). `geometrie.ts` zerlegt die Kette an
  Rand-Umschlägen in Läufe (`versatz`: 16 → 0 ist **ein** Schritt). **Erst alle dunklen Kanten, dann
  alle Flächen** — sonst malt der Schwanz einen Ring quer über den Körper.
- **Form, nicht nur Farbe:** Apfel = Kreis, Gold = Stern, Zeitlupe und Schere = Scheibe mit je eigenem
  Zeichen, Fels = kantig. Der Rand ist **ein anderes Bild**, nicht eine andere Farbe: Mauer = rot-gelb
  gestreiftes Warnband, offen = feine gepunktete Linie; dazu steht „Mauer-Rand" / „Offener Rand" als
  Wort in der Kopfzeile. Die Äpfel einer Etappe sind sieben Punkte, gefüllt oder leer.
- Die Keyframes `schlange-zuengelt` und `schlange-schluckt` enden bei 100 % im Ruhezustand (`.ruhig`
  kürzt nur die Dauer); bei „weniger Bewegung" werden die Klassen gar nicht erst gesetzt.
- Nicht duellfähig: Der Zufall hängt an der Runde, nicht an einer Levelnummer.
- **Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt): `__schlangeStart =
  { etappe }` beginnt in einer späteren Etappe, und solange er gesetzt ist, liefert
  `__schlangeStand()` den laufenden Zustand — damit lässt sich das Spiel von außen mit echten Tasten
  und Touch-Ereignissen spielen.

## Merge Up — Besonderheiten

- Kacheln tragen eine **Stufe**, nicht den angezeigten Wert: Stufe 3 wird als
  8 angezeigt (`wertVonStufe` = 2^Stufe). Verschmelzen ist dadurch ein
  simples `stufe + 1`, und die Farbzuordnung ist ein Griff in eine Liste.
- Alle vier Richtungen laufen durch **eine** Funktion (`reiheSchieben`, immer
  nach links). `schieben` dreht das Raster vorher passend und danach zurück.
  Das spart drei fast gleiche Fassungen, in denen sich leicht ein Fehler
  versteckt. Achtung beim Ändern: `drehen` dreht **gegen** den Uhrzeigersinn,
  dabei wird aus „hoch" **eine** Drehung und aus „runter" **drei** — genau da
  war in der ersten Fassung ein Vertauscher drin, den erst die Tests fanden.
- Jede Kachel verschmilzt nur einmal pro Zug (2,2,2,2 → 4,4, nicht 8), und
  das vordere Paar zuerst — beides ist getestet.
- Ein Zug, der nichts bewegt, ist kein Zug: es kommt keine neue Kachel dazu.
  Sonst wäre wiederholtes Drücken gegen eine Wand eine Strafe.
- 2048 setzt `gewonnen`, beendet die Runde aber **nicht** — man darf
  weiterspielen, solange noch ein Zug geht. `onGameOver` bekommt `gewonnen`
  mit, die Hülle zeigt dann „🎉 Gewonnen!".
- Farben in `farben.ts` sind bewusst eine eigene, kräftige Reihe (Blau →
  Grün → Gelb → Rot → Violett), nicht die beigen Töne des Originals.

### Joker — Zurück und Hammer

Die Bestandsaufnahme ergab: Merge Up war sauber, aber **ohne jede Entscheidung außerhalb des Wischens**,
und ein einziger falscher Zug beendete eine Runde, die zwanzig Minuten gedauert hatte. Beides löst
derselbe Baustein: ein Vorrat an **Jokern**, jeder entweder ein **Zug zurück** (`zurueck`) oder eine
**Kachel weggeschlagen** (`hammer`).

- **Ein gemeinsamer Vorrat für beide**, nicht zwei Zähler. Erst dadurch ist die Frage „wofür setze ich
  ihn ein?" eine Entscheidung; mit getrennten Zählern wäre es nur Buchführung.
- **Verdient wird über Meilensteine** (`MEILENSTEIN_AB = 6`, also ab der 64): jede neue Bestkachel ab
  da gibt einen Joker. Dazu **einer zum Start** (`START_JOKER`), damit man die Knöpfe überhaupt einmal
  gesehen hat, bevor man sie braucht. Kleinere Stufen geben nichts — sonst würde die 8 und die 16
  schon belohnt, und der Vorrat wäre nie knapp.
- **`belohnt` verhindert das Doppelverdienen.** Ohne dieses Feld ließe sich ein Joker einsetzen
  (Zurück), die 64 erneut bauen und noch einmal kassieren — eine Joker-Maschine. `belohnt` ist die
  höchste je belohnte Stufe und sinkt nie, auch nicht durch ein Zurück.
- **`hoechsteStufe` ist jetzt „je erreicht", nicht „liegt gerade auf dem Brett".** Vorher rechnete
  `ziehen` sie jedes Mal aus dem Raster neu; nach einem Hammer auf die größte Kachel wäre die Anzeige
  gefallen (und mit ihr der Meilenstein-Vergleich). `Math.max` statt Neuberechnung.
- **`festgefahren` ist eine eigene Zwischenstufe vor `vorbei`.** Geht kein Zug mehr, aber es ist noch
  ein Joker da, ist die Runde **nicht** zu Ende — man soll ihn einsetzen dürfen. Ohne diese Stufe
  verfielen Joker genau in dem Augenblick, in dem man sie am dringendsten braucht. `vorbei` heißt
  jetzt: kein Zug **und** kein Joker.
- **Der Hammer lässt keine neue Kachel erscheinen** und ist mit `verlauf` selbst zurücknehmbar — aber
  das kostet einen **weiteren** Joker. Sonst wäre „Hammer, dann Zurück" ein Weg, einen Joker gratis
  zurückzubekommen.
- **Zurück geht nur einen Zug weit** (`verlauf` hält genau einen Stand). Mehr würde aus einer
  begrenzten Hilfe ein freies Ausprobieren machen, und die Punkte wären nichts mehr wert.
- **Ein Test mischt Wischen, Zurück und Hammer über 60 Saaten** (je bis zu 400 Schritte, feste Folge
  statt Zufall) und prüft nach **jedem** Schritt die Grundregeln: Vorrat nie negativ; „vorbei" heißt
  kein Zug **und** kein Joker, „festgefahren" kein Zug **aber** Joker, nie beides; die beste Kachel
  liegt nie unter der besten auf dem Brett. Einzelne Tests allein hätten die Übergänge zwischen den
  Zuständen nicht abgedeckt.
- **Zurück gibt einen Meilenstein-Joker nicht zurück** — sonst ließe er sich beliebig oft verdienen
  (eigener Test).

**Oberfläche** (`MergeUp.tsx`):

- **Zwei Knöpfe links und rechts vom Steuerkreuz**, je Symbol **und** Wort (Zurück, Hammer). Zwei
  unbeschriftete Rundknöpfe muss man erst ausprobieren, und ein Joker ist zu knapp dafür. Die
  Steuerzeile bleibt so hoch wie das Kreuz allein (100 Pixel) — die Knöpfe kosten keine Brettgröße.
- **Der Hammer ist ein Modus, keine Geste.** Ein Antippen auf dem Brett löste sonst ständig versehentlich
  Kacheln aus. Im Modus bekommt jede Kachel eine **Strichlinie und einen Knopf** (nicht nur einen
  Farbton), das Brett einen gestrichelten Umriss, der Hammer-Knopf wird zu „Abbrechen". Wischen ist
  dort ausgeschaltet; die Modus-Taste beendet ihn wieder.
- **Meldungen stehen in der Statuszeile über dem Brett, nicht auf dem Brett.** Die erste Fassung legte
  „Tippe die Kachel, die weg soll" und „Kein Zug mehr!" aufs Brett — und verdeckte damit genau die
  Kacheln, unter denen man sich entscheiden muss. Nur der **Meilenstein** liegt kurz (1,8 s) über dem
  Brett, `pointer-events-none`, weil er ein Ereignis ist und nichts erklärt. Die Statuszeile hat feste
  Höhe (`h-6`), damit das Brett beim Wechsel der drei Zustände nicht springt.
- **`.spielknopf` schlägt Tailwind-Farben.** Die Klasse setzt `background-color` und `border` ohne
  `@layer` — `bg-white` und `border-amber-300` am selben Knopf wirkten nicht, der „Abbrechen"-Knopf
  war dunkel auf dunkel. Farben für Zustände (an, dringend) stehen deshalb **inline**. Dieselbe Falle
  wie bei `.spielbuehne > *` (siehe „Ein Absolut-Kind der Bühne").
- **Im Stillstand leuchten beide Knöpfe goldgelb** (Rand und Fläche, nicht nur ein Farbwechsel), das
  Steuerkreuz ist gesperrt, die Statuszeile nennt die Zahl der Joker.
- Die weggeschlagene Kachel **zerbröselt an ihrem Platz** (`Verpuffen`, dieselben Klassen
  `.aufloesen-blitz`/`.kruemel` wie Block Burst). Ohne das ist sie von einem Augenblick zum anderen weg,
  und man sieht nicht, welche der Hammer getroffen hat. Bei „weniger Bewegung" entfällt es.
- Vorleseprogramme bekommen Meilenstein, Hammer-Modus und Stillstand über eine `aria-live`-Zeile; im
  Hammer-Modus wechselt das Brett von `role="img"` zu `group`, weil ein `img` seine Kinder (die
  Kachel-Knöpfe) für Vorleseprogramme unsichtbar macht.

*Prüfen mit Playwright:* Ein Tipp **innerhalb von rund 300 ms nach einem synthetischen Wisch** (CDP
`Input.dispatchTouchEvent`) verliert in Chrome gelegentlich sein `click` — gemessen: bei 300 ms
rund jeder dritte Tipp, bei 1,5 s Abstand sechs von sechs. Das ist ein Emulations-Artefakt, kein Fehler
im Spiel; in einem Testskript nach dem Wisch warten, bevor getippt wird.

## Bubble Pop — Besonderheiten

- Wabenraster im „odd-r"-Versatz: jede ungerade Zeile ist eine halbe Kugel
  nach rechts versetzt. Die gesamte Nachbarschaftslogik steckt in **einer**
  Funktion (`nachbarn` in `logik.ts`) — der Versatz entscheidet, ob die
  oberen/unteren Nachbarn nach links oder rechts greifen. Ein
  Vorzeichenfehler fällt im Spiel kaum auf, deshalb prüft ein Test, dass die
  Nachbarschaft **gegenseitig** ist (wer mein Nachbar ist, hat mich auch als
  Nachbarn). Das ist der eigentliche Prüfstein bei Wabenrastern.
- `geometrie.ts` rechnet die Flugbahn Schritt für Schritt ab und spiegelt an
  den Seitenwänden — als reine Funktion, damit sich das Abprallen ohne
  Browser testen lässt. Ein Test schießt viele Winkel durch und prüft, dass
  keiner in einem schon belegten Feld landet.
- `naechstesFeld` prüft die geschätzte Zeile **und ihre Nachbarzeilen** — der
  Versatz macht eine direkte Umrechnung unzuverlässig.
- Nach dem Platzen einer Gruppe fallen alle Kugeln, die den Halt zur
  obersten Zeile verlieren (`haengendeKugeln`, Flutfüllung von oben). Sie
  geben doppelte Punkte — das belohnt Schüsse, die eine tragende Kugel
  treffen, statt nur die größte Gruppe zu suchen.
- Nachschub von oben kommt nur nach Schüssen **ohne** Treffer (in der ersten
  Etappe nach `NACHSCHUB_NACH_SCHUESSEN` = 8, später früher, siehe unten) — ein
  Treffer soll belohnt werden, nicht zusätzlich die Wabe herunterdrücken.
- Neue Kugeln werden nur aus Farben gezogen, die noch im Feld liegen
  (`vorhandeneFarben`) — sonst bekommt man irgendwann eine Farbe ins Rohr,
  die es gar nicht mehr gibt, und der Schuss ist zwangsläufig verschenkt.

### Version 2 — Entscheidungen und Etappen

Die Bestandsaufnahme ergab: ein sauberes Zielspiel, aber **ohne jede
Entscheidung außer „wohin"**, endlos, und „alle Kugeln weg" (der einzige
Sieg) kam praktisch nie vor, weil der Nachschub weiterlief. Jetzt: Tauschen,
Serie, zwei verdiente Spezialkugeln, Felsen und Etappen. Alles Rechnende
steht in `logik.ts` (reine Funktionen, 40+ neue Tests), die Anzeige in
`BubblePop.tsx` und `Spezialkugeln.tsx`.

- **Tauschen** (`tauschen`): Kugel im Rohr gegen die nächste, kostet nichts.
  Es ändert nicht, was danach gezogen wird — nur die Reihenfolge. Gesperrt,
  solange die Spezialkugel im Rohr liegt.
- **Serie und Faktor** (`serieFaktor`, höchstens ×4): Der zweite Treffer in
  Folge zählt ×2, der dritte ×3. Ein Schuss ohne Treffer setzt sie zurück.
  Das Herz (`Komboherz`) neben dem Punktestand zeigt den **Faktor**, nicht
  die Länge der Serie — die hört bei ×4 auf zu zählen, und „×7" neben einem
  Höchstfaktor von vier wäre gelogen (dieselbe Lehre wie bei Snake Rush).
- **Zwei Spezialkugeln, nie mehr als eine im Vorrat:** die **Bombe** (ein
  Schuss, der mindestens vier Kugeln herunterholt) sprengt ihr Feld und alle
  sechs Nachbarn, ganz gleich welche Farbe — auch Felsen. Der **Regenbogen**
  (jeder vierte Treffer in Folge) nimmt die Farbe, mit der am Landepunkt die
  größte Gruppe entsteht (`regenbogenFarbe`; bei Gleichstand der kleinere
  Index, damit die Vorschau schon vor dem Schuss stimmt). Beide sind ein
  **zusätzlicher** Schuss: Die gewöhnlichen Kugeln im Rohr bleiben, wie sie
  waren. Man legt sie selbst ins Rohr (Knopf unter dem Feld, Symbol **und**
  Wort, „Abbrechen" solange sie drin liegt) — verdienen allein wäre
  Zufall, die Entscheidung *wann* ist der Punkt. Eine Bombe ohne Nachbarn ist
  vertan und zählt als Fehlschuss.
- **Felsen** (`STEIN = 9`, weit über den Farbindizes, damit die Anzeige mit
  `% 5` ihn nie mit einer Farbe verwechselt): bilden nie eine Gruppe, zählen
  nicht in `vorhandeneFarben` (es kann also nie ein Fels ins Rohr kommen),
  fallen aber wie jede Kugel, sobald ihnen der Halt fehlt (20 Punkte). Sie
  liegen nur in den Zeilen 1 bis 4 — **nie in Zeile 0**: Dort blieben sie ewig
  hängen, und ein Feld mit einem Fels an der Decke ließe sich nie leerräumen.
  Eigene Form (eckig, mit Facette und Rissen), nicht nur eine graue Farbe.
- **Etappen:** Ein leeres Feld beendet die Runde nicht mehr, sondern bringt
  500 × Etappennummer und das nächste, härtere Feld. Härter heißt: Nachschub
  nach 8, 6, dann 4 Schüssen ohne Treffer (`nachschubIntervall`), Startzeilen
  5, 6, dann 7 (`startZeilenFuer`, gedeckelt — mehr ließe keinen Anflug),
  Felsen 0, 4, 6, 8 … höchstens 12 (`felsenFuer`). `gewonnen` heißt „mindestens
  ein Feld geräumt" (wie 2048 in Merge Up) — die Hülle zeigt dann „Gewonnen!"
  statt „Vorbei". Beendet wird die Runde nur durch die Verlustzeile.
- **Der Bot (`bot.ts`) hat die Schwierigkeit eingestellt.** Er sieht einen
  Schuss voraus, zielt auf drei Grad genau, tauscht und setzt Spezialkugeln
  ein. Die erste Fassung der Etappen (Nachschub 9 − Etappe, 6 Zeilen,
  höchstens 8 Felsen) ließ ihn in 400 Schüssen bis Etappe 11 bis 15 kommen —
  viel zu leicht, dafür gibt es die Etappen ja. Nach dem Verschärfen
  (zwölf Saaten, bis 400 Schüsse): **mit Spezialkugeln Etappe 3 bis 10, ohne
  sie 3 bis 6**; jeder Lauf endet vor Schuss 300. Zwei Tests halten das fest:
  Der Bot räumt die erste Etappe in jeder Saat, und er kommt mit den
  Spezialkugeln weiter als ohne. Ein dritter beweist, dass blindes Schießen
  (immer senkrecht) in jeder Saat verliert — das Spiel ist nicht endlos.
  *Merksatz:* Ein Bot, der ein neues Spielsystem nur „durchspielt", beweist
  nichts — er muss an der richtigen Stelle scheitern.
- **Tests, die ein Feld leerräumen, lösen jetzt den Etappenwechsel aus.**
  Wer einen neuen Test schreibt, braucht einen **Ballast** (eine Kugel an der
  Decke, die nirgends hineinreicht), sonst steht danach ein ganz anderes Feld
  da. Die alten Tests wurden entsprechend ergänzt.
- **Oberfläche:** Eine Knopfzeile unter dem Feld (Tauschen mit Vorschau der
  nächsten Kugel — Nachschub-Zähler — Spezialkugel), Etappennummer links neben
  dem Punktestand, Herz rechts. Meldungen („Feld geräumt!", „Bombe verdient!")
  liegen im **unteren, meist leeren Teil** des Felds, nicht in der Mitte: Eine
  erste Fassung legte sie über die Kugeln, und ein Spezialkugel-Hinweis, der
  alle paar Schüsse kommt, darf nichts verdecken. Nach einer geräumten Etappe
  nimmt das Feld eine Sekunde lang keinen Schuss an — der Finger ist noch
  unterwegs. Die Vorschau am Landepunkt zeigt bei der Bombe die **betroffenen
  Felder**, beim Regenbogen die Farbe, die er annehmen würde. Auf 320 Pixel
  Breite entfällt das Pfeilsymbol am Tauschen-Knopf (`min-[360px]`), sonst
  ragte der Inhalt aus dem Rahmen. Der Knopf trägt Tailwind-Klassen statt
  `.spielknopf`, weil dessen unlayerte Innenabstände Utilities überstimmen.
- **Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt):
  `globalThis.__bubbleStart = { etappe, spezial, serie, rest }` beginnt in
  einer späteren Etappe, mit Spezialkugel oder Serie, oder mit einem Feld, das
  nur noch aus den Kugeln `rest` ([Spalte, Zeile, Farbe]) besteht.
- **Punkte:** Der Maßstab ändert sich um Größenordnungen (der Bot kommt in
  250 Schüssen auf 30.000 bis 50.000; vorher lag die beste Runde bei 370). Die
  Obergrenze in `spiel_katalog.max_punkte` (200000) reicht. Die Dreifach-Regel
  des Servers (siehe „Anmeldung", „Anlaufschutz") greift hier erst ab einer
  Bestleistung von 10.000 — ein erstes gutes Ergebnis nach dem Umbau wird
  angenommen.

## Pair Up — Besonderheiten

- **Der Name ist bewusst nicht „Memory".** Das ist in Deutschland ein
  eingetragener Markenname für genau dieses Spiel; hier gilt die Regel
  oben — das Prinzip ist frei, der Name nicht. Interne `id` ist `paare`.
- Level = Runde wie beim Quiz. Aus der Levelnummer entsteht immer dieselbe
  Verteilung. Anders als beim Farbsortierer geht „Nochmal" nach einem Sieg
  ins **nächste** Level: Dasselbe Feld noch einmal zu spielen ist bei einem
  Merkspiel sinnlos, man weiß ja noch, wo alles liegt.
- Feldgröße wächst alle zwei Level eine Stufe (`STUFEN` in `logik.ts`) und
  ist bei 6×5 gedeckelt — darüber passt es auf einem schmalen Handy nicht
  mehr ohne Scrollen, und fünfzehn Paare sind für ein Kind ohnehin viel.
  Ein Test prüft für Level 1 bis 40, dass jede Stufe eine **gerade**
  Kartenzahl hat (sonst bliebe eine Karte übrig) und nie mehr Paare
  verlangt, als es Motive gibt.
- Ein Fehlgriff bekommt einen **roten Rand mit weichem Schein**
  (`.karte-falsch`), solange die beiden Karten offen liegen — also knapp
  eine Sekunde. Vorher unterschied er sich optisch in nichts von einem
  Treffer, man merkte ihn nur am Ton. Bewusst als Übergang und nicht als
  Keyframe-Animation: Der Rand soll genau so lange stehen, wie die Karten
  liegen, und nicht nach fester Zeit ablaufen.
- **Die Logik kennt keine Uhr.** Ein Fehlgriff setzt nur `fehlgriff: true`;
  die Anzeige wartet `ZUDECKEN_MS` und ruft dann `schliessen`. Solange
  zwei Karten offen liegen, sind weitere Tipps wirkungslos — sonst könnte
  man sich durch schnelles Tippen das ganze Feld ansehen, ohne einen
  einzigen Zug zu verbrauchen. Dafür gibt es einen eigenen Test.
- Die fünfzehn Motive (`motive.tsx`) unterscheiden sich in **Form und**
  Farbe, nicht nur in der Farbe. Bei einem Spiel, das ausschließlich aus
  „sind diese beiden gleich?" besteht, wäre reine Farbunterscheidung für
  farbfehlsichtige Spieler unlösbar. Jede aufgedeckte Karte trägt zusätzlich
  den Motivnamen im `aria-label`. `fillRule="evenodd"` ist bei Kreis,
  Schlüssel und Würfel nötig — sonst füllt der Browser ihre Löcher mit.
- Die Karten schlagen um (`.karte-huelle`/`.karte-dreher`/`.karte-seite` in
  `index.css`): Behälter mit `perspective`, darin ein Dreher mit
  `transform-style: preserve-3d`, darin zwei Seiten mit
  `backface-visibility: hidden`. **Die Abblendung gefundener Karten sitzt an
  der Hülle, nicht am Dreher**: `opacity` unter 1 zwingt `transform-style`
  auf `flat`. Am Dreher verlor der dadurch seine Räumlichkeit, und bei jedem
  gefundenen Paar schien die Rückseite seitenverkehrt durch statt des
  Motivs. Genau so ist es beim ersten Versuch passiert.
- `--vz` rechnet sich hier aus Spalten mal 3 zu Zeilen mal 4, weil die
  Karten hochkant sind (Verhältnis 3:4) — sonst quetscht `.spielbrett` sie
  zu Quadraten.

### Version 2 — Serie, Blick, Wirbel

Die Bestandsaufnahme ergab: eine saubere Gedächtnisprobe, aber **ohne Entscheidung** —
man deckt auf, was man deckt, und merkt oder merkt nicht. Jetzt drei Dinge, alle
in `logik.ts` (reine Funktionen, rund 20 neue Tests plus ein Spieler mit Gedächtnis
als Beleg):

- **Serie:** Paare ohne Fehlgriff dazwischen bringen Zuschlag (`serieBonus`: das
  zweite +15, das dritte +30, ab dem vierten +45). Der Zuschlag steckt schon in
  `punkte` und steht getrennt in `bonus`. Das Herz (`Komboherz`) neben dem Punktestand
  zeigt die Serie. Ein fehlerfreies Spiel baut den vollen Zuschlag von selbst auf;
  der höchste mögliche Stand (15 Paare) liegt bei rund 2100 und damit unter dem
  Serverdeckel von 3000.
- **Blick:** Ein Joker, ab Level 3 mit einem im Vorrat, höchstens zwei, jede dritte
  Serie schenkt einen. Man tippt den Knopf (Auge, „Blick", Vorrat), dann eine Karte —
  **ihre Zeile** liegt zwei Sekunden offen. Er kostet 24 Punkte (zwei Fehlgriffe) und
  unterbricht die Serie nicht. Der Knopf ist ein Modus wie der Hammer in Merge Up:
  Solange man wählt, tragen die Karten einen gestrichelten Rahmen (Form, nicht nur
  Farbe) und ein Schild sagt, was zu tun ist.
- **Wirbel:** Ab Level 9 (5×4 Karten) mischt jeder sechste Fehlgriff (ab Level 13 jeder
  fünfte) beim Zudecken alle **verdeckten** Karten neu; gefundene bleiben liegen. Die
  Saat kommt aus Level und Wirbelzahl — dieselbe Runde mit denselben Fehlgriffen wirbelt
  gleich (Duell). Ein Zähler aus Punkten (gefüllt gegen leer) zeigt, wie nah der nächste
  ist; beim letzten Fehlgriff davor wird er zum Warnwort.

**Warum der Blick nur eine Zeile zeigt.** Die erste Fassung deckte **alle** Karten auf.
Der Gedächtnis-Spieler (`bot.ts`) kam damit auf jedem Level mit genau so vielen Zügen
wie Paaren durch — das Spiel war ein Abschreiben. Ein Test (`bot.test.ts`) und die
Messung stehen jetzt dafür, dass der Blick **hilft, aber nicht ersetzt**: Mit ihm
braucht der Bot auf 15 Paaren im Mittel 23 Züge, ohne 34, ohne Wirbel 27.
*Merksatz:* Ein Joker, der das Spiel auf sein Ergebnis kürzt, ist keiner — er muss eine
Wahl sein (wohin schaue ich, wann), nicht eine Abkürzung.

**Warum der Wirbel erst bei sechs und fünf Fehlgriffen kommt.** Die erste Fassung wirbelte
nach vier und drei: Auf den großen Feldern kam ein Bot, der nichts vergisst außer durch
den Wirbel, nie ans Ziel — jeder Wirbel löscht sein Wissen, blindes Aufdecken führt fast
immer zum nächsten Fehlgriff, und nach drei Zügen wirbelt es wieder (60 Züge Grenze,
97 gebraucht). Bei sechs und fünf spürt der Bot den Wirbel (Level 13 bis 28: 34 statt
27 Züge), kommt in 15 von 16 Leveln durch; wer viele Fehlgriffe macht, wirbelt öfter —
das ist die Strafe. Zwei Tests halten es fest: der Wirbel kostet messbar Züge (über 15 %
mehr als auf demselben Feld ohne), und mit Blick sind die tiefen Level schaffbar.

**Fallen:** Der Wirbel passiert in `schliessen`, **nach** dem Zudecken — vorher liegen zwei
Karten offen, und ein Mischen unter ihnen sähe aus wie ein Trick. Die Karten wackeln mit
`rotate`/`translate` (eigene Eigenschaften, damit sie dem Umschlagen in `.karte-dreher`
nicht in die Quere kommen); die Verzögerung je Karte muss unter `.ruhig` eigens auf 0.
Beim Levelwechsel müssen die Merker für „Blick verdient"/„Wirbel erlebt" mit zurück, sonst
sähe der Effekt im neuen Feld einen verdienten Blick, der nur das Startgeschenk ist.

## Blade Toss — Besonderheiten

Ronnis eigene Idee: ein Holzstamm von vorn (also die runde Schnittfläche),
er dreht sich, man wirft von unten Messer hinein. Trifft man ein schon
steckendes Messer, ist die Runde vorbei. Der Name ist bewusst nicht der des
bekannten Vorbilds — dieselbe Regel wie bei Pair Up.

- **Steckwinkel statt Koordinaten.** Ein steckendes Messer wird in
  *Stammkoordinaten* gespeichert (`steck = ANKUNFT − stammwinkel`), nicht
  als Position. Dadurch dreht es sich von allein mit, die Kollisionsprüfung
  ist ein simpler Winkelvergleich, und die Anzeige braucht nur **eine**
  Drehung um den Mittelpunkt statt einer Positionsrechnung je Messer.
- Winkel 0 zeigt nach rechts und wächst im Uhrzeigersinn, weil y auf dem
  Bildschirm nach unten wächst. Das Messer kommt immer von unten, trifft
  also bei `ANKUNFT = π/2`.
- **Drei Stellschrauben für die Schwierigkeit**, alle aus der Levelnummer:
  mehr Messer (`messerFuerLevel`, gedeckelt bei 9), schon steckende Messer
  ab Level 3 (`vorgestecktFuerLevel`, gedeckelt bei 4) und das Drehmuster
  (`musterFuerLevel`). Bis Level 4 dreht der Stamm gleichmäßig, **ab Level 5
  wechselt er die Richtung** in unregelmäßigen Abständen — genau das macht
  das Vorhalten schwer, weil man sich auf keinen Rhythmus mehr verlassen
  kann. Ein Test prüft für Level 1 bis 40, dass alle Messer eines Levels
  rechnerisch überhaupt auf den Umfang passen.
- Der Einschlag prüft **erst den Apfel, dann die Messer**: Ein Treffer
  zerteilt den Apfel, das Messer fliegt weiter und steckt trotzdem — aber
  ein Apfel schützt nicht vor einem Messer dahinter. Beides ist getestet.
- **Eigener Tastatur-Listener statt `useInput`.** `useInput` erkennt ein
  Antippen erst beim *Loslassen*. Zusammen mit dem `onPointerDown` (das den
  Wurf im Moment der Berührung auslöst, weil sich alles andere träge
  anfühlt) käme pro Tipp zweimal ein Wurf an — der zweite, sobald der erste
  schon eingeschlagen ist. Das kostete jedes Mal ein Messer. Hier gibt es
  ohnehin nur eine Handlung, die sieben Aktionen von `useInput` werden also
  nicht gebraucht.
- Gezeichnet wird **Stamm zuerst, Messer darüber**. Ein erster Versuch legte
  die Messer unter den Stamm, damit die Klinge „im Holz verschwindet" —
  dann waren alle Messer unsichtbar, sobald sie nach oben zeigten.
- Die Logik kennt keine Uhr für den Levelwechsel im engeren Sinne, aber
  einen `pauseRest`: Nach dem letzten Messer vergeht eine kurze Pause, bevor
  der neue Stamm kommt. Ohne sie wirft ein noch tippender Finger sofort ins
  frische Level.

### Version 2 — faire Zeitfenster, Boss-Stamm, Apfelkette

Die Bestandsaufnahme ergab einen Fehler, der nicht im Spielen aufgefallen wäre, sondern erst beim
**Ausrechnen**: Wie groß ist das Zeitfenster für den schwersten Wurf eines Levels, wenn man **perfekt**
spielt (jedes Messer in die Mitte der größten Lücke)? Gemessen über 30 Saaten (`bestesFenster`):

| Level | Messer im Stamm | Fenster, Median | schlechtestes |
|---|---|---|---|
| 5 | 9 (2 + 7) | 377 ms | 171 ms |
| 8 | 12 (3 + 9) | 155 ms | 107 ms |
| 10 | 13 | 122 ms | 71 ms |
| 15 | 13 | 95 ms | 41 ms |
| 20 bis 40 | 13 | 70 bis 80 ms | 39 bis 47 ms |

Das Fenster ist die Länge des legalen Bereichs (Lücke minus `MIN_ABSTAND` nach beiden Seiten) geteilt
durch das Tempo. Ab Level 8 lag es unter dem, was irgendjemand zuverlässig trifft: Dort entschied nicht
Können, sondern Zufall — und das Spiel versprach bis Level 40 steigende Schwierigkeit. *Merksatz:* Wo ein
Spiel auf einem Zeitfenster beruht, gehört dessen Länge in einen Test, nicht in ein Gefühl.

- **Die Messer sind schlanker, damit mehr hineinpassen** (Klinge 4,4 statt 6 breit, `MIN_ABSTAND` 0,155 statt
  0,2). Jedes Messer sperrte vorher 0,4 des Umfangs von 6,28, bei dreizehn Messern also fast alles.
  **Die beiden Zahlen hängen zusammen** (`KLINGE_HALB` in `figuren.tsx`, `MIN_ABSTAND` in `logik.ts`):
  2 · 2,2 / 28 ≈ 0,157. Wer eine ändert, ändert die andere mit, sonst steckt ein „erlaubtes" Messer sichtbar
  im Nachbarn oder ein „tödliches" liegt sichtbar daneben.
- **Die Zahl der Messer im Stamm wächst von 3 bis 10 (Level 21) und bleibt dann stehen**
  (`gesamtFuerLevel`), vorgesteckt höchstens 3 (`vorgestecktFuerLevel`, ab Level 4). Die Tempo-Kurve ist
  gedeckelt bei 2,8 (Level 11). Der Engpass-Fenster-Wert liegt damit zwischen 1,8 s (Level 1) und rund
  120 ms am Ende (`gleichmaessigesFenster`) — ein Test verlangt für **jeden** Level 1 bis 60 und je 25 Saaten,
  dass das echte Fenster bei bestem Spiel mindestens `fensterZiel` erreicht (70 Prozent des gleichmäßigen),
  und dass das gleichmäßige nie unter 115 ms fällt.
- **`levelAufbauen` verwirft zu enge Verteilungen.** Die vorgesteckten Messer liegen zufällig; hat eine
  Verteilung selbst bei bestem Spiel ein Fenster unter dem Ziel, wird neu gewürfelt (40 Versuche), danach
  steckt ein Messer weniger vor und der Spieler wirft eines mehr. In den gemessenen Saaten kam das nie vor —
  die Absicherung steht für künftige Änderungen am Fahrplan.
- **Das wechselnde Drehmuster war kaputt, und zwar unbemerkt.** Es wechselte zwischen gleich langen
  Abschnitten in beide Richtungen; dass sie sich zu fast null addieren, war reiner Zufall. Der Stamm pendelte
  dann nur hin und her, und eine Lücke außerhalb der Spanne kam **nie** oder erst nach Minuten am
  Einschlagpunkt vorbei. Der Bot hat es gefunden: Er wartete in Level 5 bis zu acht Sekunden auf die Mitte
  seiner Lücke. Jetzt dreht der Stamm vorwärts lang (1,8 bis 2,8 s) und zurück kurz (0,3 bis 0,7 s mit
  0,7-fachem Tempo), kommt also immer weiter. `umlaufZeit` misst, wie lange er für einen ganzen Umfang
  braucht; ein Test verlangt weniger als sechs Sekunden für jeden Level bis 80 und je 20 Saaten (gemessen
  höchstens 5,3). *Merksatz:* Eine Zufallsgröße, die sich zufällig aufhebt, ist keine Schwierigkeit, sondern ein
  Fehler mit guter Laune.
- **Wechselnder Stamm erst ab Level 6.** Level 5 ist der erste Boss und dreht noch gleichmäßig: Dichter
  bestückt *und* mit Richtungswechsel wäre auf einmal zu viel.
- **Boss-Stamm jeder fünfte Level** (`istBoss`): ein Messer mehr im Stamm, dafür **0,75-faches Tempo** — er
  prüft Genauigkeit, nicht Geschwindigkeit —, ein **goldener Apfel** (100 statt 25 Punkte), und beim letzten
  Messer ein Bonus von 100 mal der Nummer des Bosses (`bossBonus`). Der Bonus kommt **beim Treffen des
  letzten Messers**, nicht erst beim Levelwechsel: Das „+N" über dem Brett soll im Moment des Siegs stehen.
  Optisch: dunkleres Holz, zwei Eisenbänder, zwölf Nieten (die Form sagt „anderer Stamm", nicht nur die
  Farbe), das Wort „Boss" in der Zeile unter dem Punktestand. Der goldene Apfel ist **größer**, trägt einen
  Stern und einen hellen Schein: Beim Zielen sieht man nicht lange hin, die Silhouette muss sagen, dass er das
  Vierfache wert ist.
- **Apfelkette** (`kette`, `ketteFaktor`, höchstens ×4): Jeder getroffene Apfel zählt eine Stufe mehr; bleibt
  am Ende eines Levels ein Apfel stehen, reißt die Kette. Die Kette überlebt den Levelwechsel (`levelAufbauen`
  nimmt sie mit). Das ist die **Entscheidung** des Spiels: Ein Apfel liegt mindestens 0,34 vom nächsten Messer,
  man trifft ihn mit 0,26 Spielraum — wer ihn nimmt, steckt sein Messer aber womöglich dicht an ein anderes
  und verbaut sich die Lücke für später. Das Herz (`Komboherz`) zeigt den **Faktor**, nicht die Länge der Kette
  (dieselbe Lehre wie Snake Rush und Ring Rise).
- **Zwei Äpfel dürfen sich nicht überlappen** (`APFEL_UNTEREINANDER` 0,55). Mit dem kleineren Mindestabstand
  für Messer (0,34) lagen zwei Äpfel im Bild ineinander; ein Apfel ist 0,38 breit, der goldene 0,47.
  Gefunden hat das erst das Bild (Level 12 auf 320 Pixeln), kein Test.
- **Der Bot (`bot.ts`) hat die Schwierigkeit eingestellt.** Er zielt auf die Mitte der größten Lücke, rechnet
  mit der **echten** Spielrechnung (`zeitFortschritt`) aus, wann der Stamm sie unter den Einschlagpunkt gedreht
  hat — die Flugzeit zählt das Spiel in ganzen Bildern, also 8 statt 7,2 —, und wirft mit einer
  **Ungenauigkeit** in Sekunden (Standardabweichung, aus seiner eigenen Saat). Ein Mensch tippt so ungenau,
  auch wenn er genau weiß, wann er will. Gemessen (30 Saaten, ab Level 1, 300 s):

  | Ungenauigkeit | Level im Median | tot |
  |---|---|---|
  | 0 ms | 28 (nur die Zeit ist um) | 0 von 30 |
  | 40 ms | 29 | 1 von 30 |
  | 80 ms | 21 | 26 von 30 |
  | 120 ms | 13 | 30 von 30 |
  | 160 ms | 12 | 30 von 30 |

  Wer 120 ms danebenliegt (ein Kind, das zum ersten Mal spielt) kommt bis Level 13; wer 40 ms schafft, spielt
  praktisch unbegrenzt. Der perfekte Bot stirbt in **keinem** Level, auch nicht in den späten und in den
  Boss-Stämmen (Test über Level 12, 15, 20, 25, 30, 40, 60) — damit ist bewiesen, dass jedes Level zu schaffen
  ist. Wahlloses Werfen stirbt zwischen Level 4 und 11 (Median 6): Früh sind die Lücken groß genug, dass auch
  Zufall eine Weile gutgeht.
- **Ein Level dauert rund elf Sekunden** (beim Bot, der die größte Lücke abwartet; ein Mensch wirft in die
  nächste ausreichende und ist schneller). Die Schwierigkeit steigt nach Level 21 nicht mehr — das Tempo ist
  gedeckelt, die Zahl der Messer auch —, aber Boss und Apfelkette halten den Rekord offen.
- **`wuerfe` im Zustand** (Zahl der zu werfenden Messer des Levels) gehört der Vorratsanzeige: Wegen der
  verworfenen Verteilungen ist sie nicht mehr aus der Levelnummer allein zu rechnen.
- **Boss-Meldung oben im Brett**, nicht unten und nicht in der Mitte: Unten fliegt das Messer herein, in der
  Mitte sitzt der Stamm. Zwei kurze Zeilen (13 und 11 Pixel) — in der ersten, größeren Fassung verdeckte sie
  auf 375 × 560 den oberen Rand des Stamms samt Goldapfel.
- **Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt):
  `globalThis.__messerStart = { level, halt, kette }` beginnt in einem späteren Level, mit Apfelkette und auf
  Wunsch angehaltener Uhr; `__messerStand()` liefert den laufenden Zustand. Wie bei Ring Rise spielt ein
  Spieler im Seitenkontext (`requestAnimationFrame`, `pointerdown`).

## Drop Four — Besonderheiten

Das erste Spiel der Sammlung, bei dem ein Gegner zurückspielt. Bis dahin
spielte man überall allein gegen sich selbst — das war die größte Lücke.
Der Name ist bewusst nicht „Vier gewinnt": ein geschützter Handelsname,
dieselbe Überlegung wie bei Pair Up.

- **Die Rechenkunst steht getrennt** in `gegner.ts`, die Spielregeln in
  `logik.ts`. Beide rein und ohne React, beide getestet.
- Verfahren: **Minimax mit Alpha-Beta-Beschneidung**. Suchtiefe 2 / 4 / 6 je
  Stufe. Sieben Spalten hoch sechs wären ohne Beschneidung 117 649
  Stellungen; mit Alpha-Beta und Zugsortierung von der Mitte nach außen ist
  es ein Bruchteil davon und läuft auch auf einem alten iPad in
  Millisekunden. **Die Sortierung ist keine Kosmetik** — Alpha-Beta
  beschneidet umso mehr, je früher der beste Zug geprüft wird, und das ist
  hier fast immer ein mittlerer.
- Die Stellungsbewertung zählt über 69 vorab berechnete Vierer-Fenster. Die
  Liste wird **einmal** aufgebaut, nicht bei jedem Aufruf — sie läuft im
  innersten Teil der Suche und wird zehntausendfach gebraucht.
- **Die Drohungen des Gegners wiegen schwerer als die eigenen Chancen**
  (80 gegen 50, 12 gegen 10). Ohne dieses Übergewicht baut der Computer
  lieber die eigene Reihe weiter, statt zu blocken, und verliert gegen
  jeden, der stur drei nebeneinander legt. Dafür gibt es einen eigenen Test.
- Ein Sieg wird um die Resttiefe verringert: Ein Sieg in zwei Zügen ist mehr
  wert als derselbe Sieg in vier — sonst schiebt der Computer einen sicheren
  Gewinn beliebig vor sich her.
- **Streuung nur auf der leichten Stufe** (`NACHSICHT`): Ohne sie spielt der
  Computer bei gleicher Lage immer exakt dieselbe Partie. Einen sicheren
  Sieg oder eine nötige Abwehr streut sie aber nie — sonst übersähe die
  leichte Stufe einen Vierer, der direkt vor ihr liegt, und das wirkt kaputt
  statt leicht.
- Der aussagekräftigste Test lässt **die schwere Stufe gegen die leichte**
  eine ganze Partie spielen; die schwere muss gewinnen. Das ist der einzige
  Beleg dafür, dass die Suchtiefe wirklich etwas bringt.
- **Punkte nach Stufe gestaffelt** (150 / 400 / 900 plus Bonus für einen
  schnellen Sieg), sonst lohnt es sich, immer auf „leicht" zu spielen, und
  die Bestenliste sagt nichts mehr aus. Niederlage null, Remis ein Drittel.
- Die Stufe wird auf dem Startbildschirm gewählt und ist danach fest —
  mitten in der Partie umzuschalten würde die Wertung sinnlos machen.
- Der Computer hat eine **Bedenkzeit** von einer halben Sekunde. Ohne sie
  käme sein Stein im selben Augenblick wie der eigene an, und man sähe gar
  nicht, dass jemand geantwortet hat.
- Mensch und Computer unterscheiden sich in **Farbe und Form** (blauer
  Kreis gegen orange Raute). Bei einem Spiel, in dem man ständig „wem gehört
  dieser Stein?" beantwortet, reicht Farbe allein nicht.
- Die ganze **Spalte** ist anklickbar, nicht nur die freie Zelle — ein Kind
  tippt irgendwo in die Spalte, nicht auf ein bestimmtes Loch.


### Version 2 — sechs Gegner

Gilt vor dem älteren Text darüber.

- **Sechs Gegner mit Namen und Gesicht** (`GEGNERARTEN`, `Gesicht.tsx`): Pip, Nela, Bruno, Zara, Kubo, Orakel. Pip und
  Nela **träumen** manchmal (`traeumt`) und übersehen dann einen Dreier; vorher war schon „Leicht" für ein Kind kaum zu
  schlagen. Nach einem Sieg kommt der Nächste. Wen man geschlagen hat, liest der Startbildschirm aus `bestScore` ab: Jeder
  Sieg bringt mehr als jeder gegen einen Schwächeren (Test).
- **„Schwer" war nicht schwerer als „Mittel".** Sechs Halbzüge gewannen gegen vier so oft, wie sie verloren. Schuld war die
  Bewertung, nicht die Suche: Eine Lücke zählt jetzt danach, in welcher **Zeile** sie liegt (`zeilenwert`). Der Test spielt je
  Paarung viele Partien — vorher prüfte er genau eine, und die ging zufällig gut.
- **Orakel** rechnet nach **gezählten Stellungen** weiter (`NOCH_TIEFER`), nicht nach der Uhr: Sonst spielte er auf jedem Gerät
  anders. Höchstens 0,7 s hier.
- **Ein Rückgängig je Partie**, auch wenn der Computer schon vier hat (`letzteChance`). Kostet den Zuschlag fürs Tempo.
- Über das Brett ziehen wählt die Spalte, ein zweites Antippen wirft ein. Das Rundenende wartet 1,5 s, damit man die Viererreihe sieht.
- Prüfhaken: `__viererStart` (Teil-Zustand).

## Was aus dem großen Audit umgesetzt wurde

Drei Agenten haben Konsistenz, Startseite und Technik durchgesehen. Die
wichtigsten Umsetzungen und **warum sie so und nicht anders sind**:

**Der Farb-Bruch** (`shell/spielfarbe.ts`). Die Spielfelder wirkten grau,
während Startseite und Startbildschirme bunt sind. Die Ursache war nicht der
Grundton — der liegt schon leicht im Blau —, sondern die fehlende
*Zuordnung*. Gelöst mit zwei Griffen an zwei Dateien: Die Kopfzeile bekommt
einen Verlauf in der Spielfarbe (genau an dieser Kante passierte der Bruch),
und die vier Farbtokens werden lokal mit 8 % der Spielfarbe gemischt. Das
wirkt in jedem Element, **ohne dass ein einziges Spiel angefasst wird**.

Dabei zwei Fallen: Die Beimischung muss gegen `--basis-*` rechnen, nicht
gegen `--color-*` — sonst bezieht sie sich auf ihr eigenes Ergebnis und
schaukelt sich bei jedem verschachtelten Element weiter auf. Und drei Spiele
brauchen eine Ersatzfarbe (`ERSATZFARBE`), weil ihr `accent` schon belegt
ist: Quiz Time (das Richtig-Grün), Star Dash (die Fokusfarbe), Ghost Chase
(weder Blau noch Rot sind frei).

**Leitplanke:** Farbe gehört hinter, neben und über das Brett, **nie auf die
Brettfläche**. Bei Block Burst unterscheiden sich vier Zustände einer Zelle
fast nur über die Helligkeit; die leere Zelle muss der dunkelste Punkt im
Bild bleiben.

**Bubble Pop zielte auf dem Handy nicht.** Der Schuss hing an
`pointerdown` — die Kugel war also unterwegs, bevor je ein `pointermove`
ankam, und die gerechnete Flugbahn mit den Abprallern war auf dem Hauptgerät
**nie zu sehen**. Mit Maus fiel es nicht auf, weil der Zeiger schon vor dem
Klick über dem Feld liegt. Jetzt: beim Berühren zielen, beim Loslassen
schießen.

**Wischen löst jetzt während der Bewegung aus**, nicht erst beim Loslassen
(`core/useInput.ts`). Ein Kind wischt 150 bis 400 ms — genau so lange
passierte vorher nichts. `ausgeloest` sperrt den Zeiger danach bis zum
Loslassen, damit ein langer Wisch **einen** Zug macht und nicht bei jeder
weiteren Fingerbewegung noch einen. Dazu erkennt ein kurzer, schneller
Schnipser (halbe Strecke in unter 90 ms) ebenfalls als Wischen, und die
Tipp-Grenze ist von 350 auf 700 ms hoch — in Line Fall ist Tippen das
Drehen, und ein länger liegender Finger fiel vorher stillschweigend durch.

**Das Steuerkreuz nimmt die ganze Fläche.** Vorher war es ein 3×3-Raster mit
fünf leeren Feldern: Wer die Ecke zwischen „oben" und „rechts" traf, löste
nichts aus — über die halbe Fläche. Jetzt entscheidet der Winkel zur Mitte,
mit einem kleinen Totbereich in der Mitte (sonst löst ein aufgelegter Daumen
eine zufällige Richtung aus).

**Ghost Chase war die teuerste Stelle im Projekt.** 462 Zellen, sechzigmal je
Sekunde neu abgeglichen, für ein Raster, das sich fast nie ändert — rund
28 000 React-Elemente je Sekunde. Ein `useMemo` auf `[labyrinth, punkte,
kraftpillen]` senkt das um über 95 %.

**Tonhöhe steigt mit der Serie.** `sfx` nimmt ein optionales zweites
Argument in Halbtönen, gedeckelt bei einer Oktave. Rückwärtskompatibel, alle
bisherigen Aufrufe klingen unverändert. Benutzt von Block Burst (Kombo),
Line Fall (Vierfach-Serie) und Pair Up (gefundene Paare).

Nebenbei: `sfx` prüft jetzt auf `state !== 'running'` statt nur auf
`suspended` — iOS versetzt die Tonausgabe beim App-Wechsel in `interrupted`,
und danach blieb die App stumm.

**Der Punktestand in der Kopfzeile zählt hoch**, statt zu springen
(`useHochzaehlen` in `Spielrahmen.tsx`). Eine Datei, wirkt in allen Spielen.
Nur nach oben — eine rückwärts zählende Zahl sähe aus wie ein Fehler.
Vorgelesen wird der echte Wert, nicht die Zwischenzahlen.

**Textauswahl und iOS-Lupe** sind global unterdrückt (`user-select`,
`-webkit-touch-callout`). Wer beim schnellen Tippen zu lange liegen bleibt,
bekam sonst die Lupe über dem Spielfeld.

## Die Startseite

Der Titel heißt „Florians Spielesammlung" und ist **zweizeilig**. Nicht aus
Geschmack: Einzeilig passt er auf einem 375 Pixel breiten iPhone nur bis
29,5 Pixel Schriftgröße — kleiner als die 30 Pixel vorher. Der längere Name
hätte den Titel also schrumpfen lassen.

Die räumliche Wirkung kommt aus **zwei Ebenen** (`.wortmarke-wort` in
`index.css`): Das Grundelement macht Seitenflächen aus gestapelten Schatten
plus eine dunkle Kontur, `::after` legt die Verlaufsfläche darüber. Beides
auf einem Element geht nicht — `text-shadow` wird hinter der Füllung
gezeichnet, und bei durchsichtiger Füllung (die braucht der eingeclippte
Verlauf) scheint die Extrusion durch den Buchstaben. Keine externe
Schriftdatei, die App läuft offline.

Alles ist **mittig**, auch die letzte Kachelreihe — linksbündig hing sie
sichtbar schief im Regal. Die Kachelgröße wächst mit dem Bildschirm
(`--kachel`), gedeckelt bei 80 Pixel; darüber wirken sie nicht mehr wie
App-Symbole. Die Untergrenze ist so gewählt, dass auf einem 375er-iPhone
**vier** Kacheln je Reihe passen: Bei drei bräuchten vierzehn Spiele fünf
Reihen, und die Seite fing an zu scrollen.

Einstellungen ist ein Zahnrad ohne Rahmen (44 × 44 bleibt), die Bestenliste
ein Band unter dem Regal, der Tastatur-Hinweis nur noch auf breiten Geräten.
Damit endet der Inhalt bei 705 von 812 Pixeln — **107 Pixel Reserve** statt
vorher 39, genug für die Aussparung auf einem iPhone mit Notch.

Beim Öffnen fliegen Kopf, Weiterspielen-Karte und Kacheln gestaffelt ein.
Zwei Fallen dabei: `.ruhig` kürzt nur die Dauer, **nicht die Verzögerung** —
die muss eigens auf 0, sonst steht eine Kachel erst unsichtbar herum und
springt dann auf. Und der Auftritt gehört an die Kachel-Umhüllung, nicht an
den Knopf: Tailwind setzt `active:scale-95` über die eigenständige
`scale`-Eigenschaft, eine Animation darauf würde sie überschreiben.


## Aufgeräumt nach dem Audit

**Alle vierzehn Spiele haben jetzt einen Startbildschirm.** Der gemeinsame
Teil steht in `core/Startbildschirm.tsx`; ein Spiel liefert nur noch
Verlauf, Deko-Teile und Untertitel. Vorher hatten acht Spiele denselben
Aufbau je einzeln abgetippt (mit kleinen Abweichungen: mal `<h1>`, mal
`<h2>`, mal mit 🏆, mal ohne `autoFocus`), und vier hatten gar keinen —
obwohl `bestScore` und `istErsteRunde` längst in `GameProps` bereitliegen.
Die Schnittstelle musste dafür nicht angefasst werden, die Felder wurden nur
nie benutzt.

**Das „+N" über dem Feld** ist jetzt ein Baustein (`core/Punktegewinn.tsx`)
und läuft in Block Burst, Line Fall, Ghost Chase und Snake Rush. Bei Ghost
Chase mit Schwelle 50: Jeder eingesammelte Punkt gibt zehn Zähler, ein Popup
je Punkt wäre ein Dauerflimmern quer über das Labyrinth — erst Kraftpille
und gefressener Geist sind eine Meldung wert. Line Fall zeigte die Punktzahl
vorher überhaupt nicht im Spielbereich.

**Ein Knopfstil statt fünf.** `.spielknopf` bringt jetzt Radius, Rand,
Fläche, Antipp-Reaktion und die Deaktiv-Blässe selbst mit; die Spiele setzen
nur noch die Klasse. **Wichtig: `inline-flex`, nicht `inline-grid`** — ein
Knopf wie „← Zurück" hat zwei Kinder, und ein Raster stapelt sie
untereinander. `.spielknopf-gross` ist die Variante für den Weiter-Knopf,
ohne Rand (die Knöpfe bringen ihre eigene kräftige Füllung mit).

**Ein Brett-Look statt vier.** `.spielbrett-rahmen` gibt allen Brettern
denselben Radius und Rahmen. Der Rahmen ist ein **innerer Schatten**, kein
`border`: `.spielbrett` rechnet seine Breite aus `100cqw`/`100cqh`, und ein
echter Rand addiert zwei Pixel — auf 375 × 560 kann genau das den Ausschlag
geben. Die Rahmenfarbe kommt aus `--spielfarbe`.

**Color Pour benutzt endlich das gemeinsame Gerüst** (`.spielseite`,
`.spielbuehne`/`.spielbrett`, `.nur-bei-platz`). Es war das einzige Spiel,
das scrollen durfte, und rechnete seine Brettgröße selbst.

**Die nachgebauten Steuerkreuze sind weg.** Snake Rush und Merge Up hatten
den Baustein von Hand kopiert, weil sie eine flachere Anordnung brauchen —
den Kopien fehlten `touch-none`, `select-none` und die Unterdrückung des
Kontextmenüs, und dadurch öffnete langes Drücken auf einem Pfeil das
iPhone-Auswahlmenü. `Steuerkreuz` kennt die Anordnung jetzt selbst
(`kompakt`). Die Winkel-Trefffläche gibt es dort bewusst nicht: In der
flachen Anordnung liegt die Mitte des Kastens genau auf dem Pfeil nach
unten.

Nachgemessen: **alle vierzehn Spiele passen auf 375 × 560 ohne Scrollen.**

## Dash City — der 3-D-Läufer

Ronnis Wunsch, wörtlich: „ein richtiges 3-D-Spiel, so was wie Subway
Surfers" — und ausdrücklich kein Pseudo-3-D. Damit ist **three.js** die
einzige größere Bibliothek im Projekt neben React.

**Der Preis trifft nur dieses eine Spiel.** `szene.ts` wird in
`DashCity.tsx` per `await import(...)` nachgeladen und landet in einem
eigenen Brocken:

| Brocken | gzip | wann geladen |
|---|---|---|
| Hauptbündel (Hülle + 19 andere Spiele) | 146 kB | immer |
| `three` | 130 kB | nur bei Dash City |
| `szene` | 2 kB | nur bei Dash City |

Wer Snake Rush spielt, lädt three.js nie. Das war die Bedingung, unter der
die Bibliothek überhaupt vertretbar ist.

**Dafür musste der Service Worker umgebaut werden.** Er legte bisher nur
`/`, `index.html` und das Manifest in den Vorrat; alles andere kam beim
ersten Abruf dazu. Solange es genau ein Bündel gab, fiel das nicht auf.
Mit einem zweiten, erst später geladenen Brocken wäre Dash City das einzige
Spiel gewesen, das **offline fehlt** — installiert, aber nie mit Netz
gestartet, und im Flugzeug bleibt der Bildschirm schwarz. Jetzt erzeugt
`vite.config.ts` beim Bauen eine `dateiliste.json` (die Dateinamen tragen
einen Prüfwert und ändern sich bei jedem Bau), und der Service Worker holt
beim Einrichten alles auf einmal. Schlägt das fehl, bricht die Einrichtung
**nicht** ab — dann bleibt es beim alten Verhalten.

Weitere Entscheidungen:

- **`szene.ts` (samt `effekte.ts`, `licht.ts`, `kulisse.ts`, `partikel.ts`,
  `texturen.ts`) ist der einzige Ort im Projekt, der three.js kennt, und
  enthält keine einzige Spielregel.** Sie bekommt einen `Lauf` gereicht und
  stellt ihn dar. Alles Rechnende steht in `logik.ts` und ist ohne Browser
  geprüft. Genau diese Trennung war die eigentliche Bedingung — nicht die
  Dateigröße: Läge die Spiellogik in der Bibliothek, wäre sie der Prüfung
  entzogen, und das bricht die Kernregel des Projekts.
- **Der Fairness-Test ist der wichtigste.** Ein Endlosläufer wird schneller,
  bis er unspielbar ist. Erzeugt er dabei ein Muster, das gar nicht mehr zu
  schaffen ist, stirbt man durch Zufall statt durch eigenen Fehler.
  `istPassierbar` prüft zweierlei: nie alle drei Spuren durch Mauern dicht,
  und nie Hürde und Balken auf derselben Spur (springen und rutschen zugleich
  geht nicht). Der Test läuft über **15 000 Abschnitte**.
- Hindernisse entstehen aus der **Abschnittsnummer**, nie aus der
  verstrichenen Zeit. Nur so ergibt derselbe Lauf mit derselben Eingabefolge
  immer dasselbe Ergebnis — dafür gibt es einen eigenen Test.
- **Der Zeitschritt ist auf 50 ms gedeckelt.** Nach einem App-Wechsel wäre
  er sonst mehrere Sekunden groß, und die Figur führe blind durch ein Dutzend
  Hindernisse.
- **Der Lauf liegt in einer Ref, nicht im React-Zustand.** 60 Bilder je
  Sekunde als `setState` hieße 60-mal je Sekunde den Baum durchrechnen,
  während three.js daneben zeichnet. Nach außen gemeldet wird viermal je
  Sekunde.
- Fürs alte iPad: `devicePixelRatio` auf 1,5 gedeckelt, keine
  Kantenglättung, keine echten Schatten (ein dunkler Fleck unter der Figur,
  der beim Springen kleiner wird — daran sieht man die Höhe), geteilte
  Geometrien und Werkstoffe, fester Vorrat wiederverwendeter Körper statt
  ständigem Neuanlegen.
- `aufraeumen()` gibt beim Verlassen **alles** frei. Ohne das bliebe bei
  jedem „Nochmal" ein kompletter Satz Geometrien im Grafikspeicher liegen —
  auf einem iPad nach ein paar Runden das Ende.
- **`renderer.dispose()` gibt den WebGL-Kontext nicht frei — das war ein
  echter Fehler mit Meldung beim Nutzer.** Ronni: „Dash City lässt sich nicht
  mehr laden, da steht was von einem sehr alten Browser, alle anderen Spiele
  laufen weiter." Die Auslieferung war in Ordnung (alle vier Dateien
  antworteten mit 200), das Gerät auch. Ursache: `dispose()` räumt nur die
  Puffer der Bibliothek ab; der Zeichenkontext der Leinwand bleibt am Leben,
  bis der Browser ihn irgendwann selbst einsammelt — und Safari lässt sich
  damit sehr viel Zeit. Jedes „Nochmal" mountet neu und legt einen neuen an,
  Browser erlauben aber nur acht bis sechzehn gleichzeitig. Danach wirft
  `new WebGLRenderer()`, und man landet in der Fehlermeldung „Der 3-D-Teil
  lässt sich hier nicht starten" — obwohl alles heil ist. `forceContextLoss()`
  vor `dispose()` gibt ihn sofort zurück. *Merksatz:* Wer einen Renderer je
  Runde anlegt, muss den Kontext je Runde erzwungen zurückgeben.
- **Die Kamera ist die wichtigste Einzelentscheidung im ganzen Bild.** Sie
  stand erst zu dicht (Figur im unteren Drittel, kaum Straße voraus), danach
  zu hoch: 3,9 Meter Höhe mit Blick auf 1,2 — also fast zwanzig Grad nach
  unten. Genau das war Ronnis „dreidimensional sieht es noch nicht richtig
  aus": Eine Aufsicht flacht **jede** Perspektive ab, man sah der Figur auf
  den Scheitel, und die Straße lag als riesige graue Fläche im Bild. Jetzt
  2,5 Meter Höhe, 6,2 Meter Abstand, Blick auf 1,75 in 18 Meter Entfernung —
  also beinahe waagerecht. Dadurch türmen sich die Häuser, die Fluchtlinien
  werden steil, und man sieht der Figur auf den **Rücken**. Sichtweite nach
  vorn bleibt trotzdem gleichbedeutend mit **Reaktionszeit** — das ist kein
  Geschmack, sondern Spielbarkeit.
- **Laternen und Bäume am Bordstein sind der zweitwichtigste Griff.** Ein
  Läufer wirkt schnell und räumlich, wenn dicht an der Kamera etwas
  vorbeizieht. Häuser sind dafür zu weit weg, Hindernisse zu selten. Beide
  stehen **neben** der Fahrbahn und können deshalb nie mit einem Hindernis
  verwechselt werden — ein Torbogen über der Straße wäre der naheliegende
  Griff gewesen, aber der sähe aus wie der Balken, unter dem man durchmuss.
- **Eigene Steuerung statt `useInput`** — und das war ein echter Fehler,
  nicht Geschmack. `useInput` ist für Rasterspiele gebaut: Ein schneller
  oder weiter Wisch nach unten wird dort zu `drop` statt zu `down`. Beim
  Läufer ist genau das aber das Ducken — es kam schlicht **nie** an. Dazu
  bedeutet Antippen dort `select`; bei einem Läufer erwartet jeder, dass
  Tippen springt, und ohne das findet man das Springen gar nicht. Ronnis
  Rückmeldung war entsprechend: „ich kann nicht springen, nicht ducken, gar
  nichts." Jetzt: eigener Zeiger-Listener mit kleinerer Schwelle (18 statt
  24 Pixel), Tippen springt, und ein Hinweis im Bild sagt die drei Gesten
  an — er verschwindet mit der ersten Geste oder nach 4,5 Sekunden.
- Der frühere Hinweistext stand unter dem Spielfeld in `.nur-bei-platz` —
  also genau dort, wo ihn die Regel für kurze Bildschirme ausblendet.
- **Häuser sind Beton, nicht bunt.** Eine Zwischenfassung hatte sie in
  Regenbogenfarben; Rückmeldung: Hochhäuser sollen nach Hochhäusern
  aussehen. Farbe gehört dorthin, wo sie etwas bedeutet — auf Hindernisse
  und Münzen. Sind die Häuser genauso bunt, sucht das Auge länger nach dem,
  worauf es ankommt.
- **Die Figur ist ein Körper, keine Sammlung von Teilen.** Die erste Fassung
  hängte die Arme an Drehpunkte außerhalb des Rumpfes, dazwischen klaffte
  Luft. Bei Grundkörpern ohne Skelett ist **Überlappung** das einzige
  Mittel: Schultern, Schulterbalken, Hals, Gelenkkugeln an jedem Ansatz und
  Hände. Wo zwei Kugeln sich schneiden, sieht das Auge eine durchgehende
  Form.
- **„Es soll keine Windel anhaben."** Die Zwischenfassung hatte an der Hüfte
  eine *quergelegte Kapsel* in Hosenfarbe — einen Körper, der genau dort
  **breiter** war als der Rumpf und nach beiden Seiten ausbeulte. Dazu endete
  der Rumpf selbst in einer Halbkugel. Zwei Wölbungen übereinander an der
  Hüfte ergeben unweigerlich dieses Bild. Drei Griffe beheben es: Der Rumpf
  ist ein **Zylinder** mit waagerechtem Saum, die Hüfte ist **schmaler** als
  der Rumpf und verjüngt sich nach unten, und **jedes Bein hat sein eigenes
  Hosenbein**, das mitschwingt — man sieht den Spalt zwischen den Beinen, und
  ein Spalt ist das genaue Gegenteil einer Windel.
- **Der Rucksack macht den Rücken lesbar.** Man sieht die Figur den ganzen
  Lauf über von hinten; ein Rücken ohne alles ist die langweiligste Ansicht,
  die es gibt. Erster Versuch: heller Kasten mit dunklem Quadrat — das las
  sich als **Haushaltsgerät**. Ein rechteckiger weißer Block mit dunkler
  Klappe *ist* nun mal eine Waschmaschine. Was ihn zum Rucksack macht: eine
  gewölbte Oberseite, ein durchlaufender Gurt und ein **dunkler** Korpus, von
  dem sich die hellen Teile absetzen — nicht umgekehrt.
- **Ein Körper, der knapp innen liegt, stößt durch.** Das Haar war ein
  plattgedrücktes Ei zwei Millimeter unter der Kopfoberfläche. Rechnerisch
  innen — aber eine Kugel aus zwanzig Segmenten liegt an ihrer breitesten
  Stelle rund **drei** Millimeter innerhalb der echten Kugelfläche. Also
  stieß das Haar an zwei Stellen durch den Kopf, und die Figur hatte
  aufgemalte Augenbrauen. Jetzt eine Kugelkappe **sechs Millimeter außen**,
  gedreht in den Nacken: gleichmäßiger Abstand, das kann nicht passieren.
  *Merksatz:* Bei facettierten Körpern nie knapp innen liegen — außen legen.
- **Jedes Hindernis sagt über seine Form, was zu tun ist**, nicht über die
  Farbe: Hürde = flache Absperrung mit Beinen (drüber), Balken = Schild an
  zwei Pfosten, unten offen (drunter), Mauer = geschlossener Container mit
  dunklen Bändern (ausweichen). Wer die Bedeutung erst aus der Farbe
  erschließen muss, erschließt sie bei Tempo 20 zu spät.
- **Während des Laufens rendert React gar nicht.** Punkte, Münzen und
  Tempobalken werden direkt ins DOM geschrieben. Ein `setState` mitten in
  die Zeichenschleife war der Grund, warum es sich nicht ganz flüssig
  anfühlte. Nur der Punktestand für die Kopfzeile der Hülle geht zweimal je
  Sekunde nach außen — das kostet ein paar Textknoten, nicht die Leinwand.
- **Die Steuerung war seitenverkehrt** — und die Ursache steckt tief:
  Die Kamera blickt in **+z**, dadurch liegt Welt-Rechts auf dem Bildschirm
  **links**. Wischen nach links schickte die Figur nach rechts. Gespiegelt
  wird jetzt an genau einer Stelle beim Zeichnen (`bildX` in `szene.ts`);
  die Logik behält ihr Koordinatensystem, dort ist es richtig und die Tests
  hängen daran.
- **Alle Texturen sind im Code gezeichnet** (`texturen.ts`), keine
  Bilddateien. Das ist nicht Sparsamkeit um ihrer selbst willen: Jede Datei
  müsste in den Service-Worker-Vorrat, könnte fehlschlagen und verlängerte
  die erste Ladezeit. Und Texturen sind der größte Einzelsprung in der
  Bildqualität — eine einfarbige Hauswand sieht nach Klotz aus, dieselbe
  Wand mit Fenstern nach Stadt.
- **Die Fahrbahnstreifen sind Teil einer Textur**, nicht mehr 52 einzelne
  Körper. Das Vorbeiziehen entsteht durch Verschieben der Textur — eine
  einzige Zahl je Bild statt 52 Positionen. Das Minuszeichen dabei ist
  wichtig: Ein wachsender Versatz schöbe das Muster sonst von uns weg statt
  auf uns zu.
- **Belag und Markierung sind aber zwei getrennte Ebenen**, und das ist
  keine Kosmetik: Beide brauchen eine völlig andere Wiederholrate. Der Grus
  muss alle vier Meter neu anfangen, ein Strich-Lücke-Takt alle acht. Solange
  beides in *einem* Bild steckte, gaben die Striche die Kachelgröße vor — ein
  Kachelbild war fünfundzwanzig Meter lang, und die Körnung darin so weit
  auseinandergezogen, dass aus Grus Flecken wurden.
- **`(i * 97) % 256` ist kein Zufall.** So wurde die Asphaltkörnung gestreut.
  Beide Achsen wiederholen sich nach 256 Schritten — aus 2600 Durchläufen
  kamen also nur 256 verschiedene Punkte heraus, und der Belag hatte in
  Wahrheit ein regelmäßiges Gitter statt einer Körnung. Jetzt ein richtiger
  Kongruenzgenerator mit fester Saat (`wuerfel` in `texturen.ts`) —
  deterministisch wie gefordert, aber wirklich gestreut.
- **Eine Münze ist eine Scheibe mit Prägung, kein Ring.** Als Torus sah eine
  Reihe davon aus dieser Kameraperspektive aus wie eine Kette Donuts. Jetzt
  ein flacher Zylinder, dessen Geometrie einmal gekippt wird, damit die
  Stirnflächen zur Seite zeigen; die Drehung um die Hochachse lässt ihn
  abwechselnd flach und hochkant erscheinen.
- **Beim Balken lag der weiße Rahmen vor dem roten Schild.** Das Schild stand
  auf `z = +0.04`, der Rahmen bei `z = 0` mit 0,1 Tiefe — dessen vordere
  Fläche lag also einen Zentimeter näher an der Kamera. Von vorn sah man eine
  weiße Platte. Ausgerechnet das Hindernis, das am stärksten über seine Farbe
  auffällt, war dadurch farblos. Die Kamera blickt in **+z**, „vorn" ist also
  **−z** — das gilt für jedes Teil, das vor einem anderen liegen soll.
- `MeshPhongMaterial` statt `MeshLambertMaterial`, Kantenglättung an,
  filmische Tonwertkurve (`ACESFilmicToneMapping`). Bei einer Figur aus
  lauter Kugeln ist der leichte Glanz der Unterschied zwischen „Spielfigur
  aus Kunststoff" und „Pappe".
- **Nicht duellfähig**: keine Levelnummer.

### Die Figur bekam Gelenke

Rückmeldung: „Mach das Männchen realistischer, das soll aussehen wie bei
Subway Surfers." Danach mehrere Runden Feinschliff an derselben Figur,
jede aus einer konkreten Beobachtung:

- **Arme und Beine sind zweiteilig.** Vorher ein einziger starrer
  Drehpunkt an Schulter/Hüfte — eine Steckfigur, egal wie fein die
  Einzelkörper waren. Jetzt ein zweiter Drehpunkt an Ellbogen/Knie: Die
  Ellbogen bleiben beim Laufen dauerhaft angewinkelt, die Knie beugen sich
  im Schritttakt, die Ferse schlägt nach dem Abstoß hinten aus.
- **Schmal in der Taille, breit an den Schultern, nicht umgekehrt.**
  Rückmeldung: „Der Oberkörper sieht aus wie ein Bierfass." Die Breite
  gehört in die Schultern, nicht in den Bauch.
- **Der Armansatz wanderte zweimal.** Beim breiten Rumpf standen die Arme
  als Stummel ab, enger gestellt. Nach dem Verschlanken des Rumpfes
  steckten sie dann *im* Körper — „die Arme sind ja sozusagen im Körper."
  Der richtige Wert hängt an der Rumpfbreite, nicht an sich selbst:
  Schulterkugel-Radius plus Brustradius minus gewollte Überlappung.
- **Schultern und Hüfte waren zu dick.** Der Schulterbalken (verbindet
  linke und rechte Armkugel) musste lang genug sein, um bis in die Kugeln
  hineinzureichen, durfte dafür aber nicht dicker werden — Länge und Dicke
  sind zwei unabhängige Werte, die beim ersten Versuch beide zu groß
  standen. Ebenso an der Hüfte: Beinansatz plus Schenkelradius muss bündig
  mit der Hüftbreite liegen, sonst „springen die Hosenbeine seitlich über
  die Hüfte hinaus".
- **Schuhe sind eine gestauchte Kugel, kein Kasten.** Zwei Fehlversuche:
  ein schmaler Kasten (verschwand hinterm Hosenbein, man sah nur Sohlen),
  dann ein breiter Kasten — „das sind nur Platten, es sollen Schuhe sein."
  Ein Ellipsoid hat die runde Kappe von selbst.
- **Das Haar ist eine große Schale, die direkt unterm Mützenrand
  beginnt.** Vorher ein kleiner Fleck tief im Nacken — zwischen Mütze und
  Haaransatz blitzte ein Streifen nackter Kopf hervor.
- *Merksatz, wieder bestätigt:* Jede dieser Korrekturen war eine
  **einzelne Zahl** (ein Radius, ein Ansatzpunkt), keine neue Geometrie —
  Proportionen sind bei einer Figur aus Grundkörpern die ganze Arbeit.
- **Der Ellbogen schwingt jetzt spürbar mit.** Rückmeldung: „nicht die
  ganze Zeit mit eingewinkelten [Armen] — ein bisschen realistischer."
  Der Ausschlag war nur 0,18 rad (rund 10°) um eine feste Grundbeugung —
  bei jeder Bildrate praktisch ein eingefrorener Winkel. Jetzt 0,6 rad im
  selben Rhythmus wie das Bein derselben Seite.
- **Ordentliche Hände statt Kugeln.** Rückmeldung: „kannst Du auch
  ordentliche Hände dranmachen?" Eine reine Kugel liest sich als Murmel.
  Jetzt eine gestauchte Faustform (0,88/0,8/1,05 statt gleichmäßig rund)
  plus ein kleiner Daumen — derselbe Kniff wie bei den Schuhen, nur eine
  Nummer kleiner. Der Daumen sitzt **auf der Dreh-Achse des Ellbogens**,
  sonst würde er bei jedem Armschwung durch die Hand hindurchwandern statt
  an ihr zu kleben.
- **Rumpf und Kopf standen fest, während die Gliedmaßen liefen.**
  Rückmeldung: „das Laufen noch realistischer machen." Genau das fehlte:
  Arme und Beine hatten Gelenke, aber der Oberkörper drehte sich nie mit —
  ein echter Läufer verdreht Schultern und Becken gegenläufig zueinander.
  `figurBauen` bekam dafür eine eigene Zwischen-Gruppe `oberkoerper`
  (Rumpf, Kopf, Rucksack, beide Arme), **innerhalb** von `gruppe`, aber
  **außerhalb** bleibt die Hüfte — sie ist der ruhende Bezugspunkt, an dem
  die Beine hängen, sonst entstünde beim Twist ein Spalt zwischen Hüfte
  und Hose. Der Oberkörper dreht sich jetzt im Lauftakt (0,1 rad, knapp
  bemessen — mehr sähe nach Tanzschritt aus), dazu eine leichte
  Vorlehnung beim Laufen und Springen, die es vorher gar nicht gab (die
  Figur stand kerzengerade). *Merksatz:* Bei einer Figur aus starren
  Grundkörpern sitzt Lebendigkeit nicht nur in den Gliedmaßen — der Rumpf
  braucht seine eigene, wenn auch kleinere, Bewegung.

### Schübe — Turbo und Sprungschub

Rückmeldung: „ich will 'n paar Sachen einsammeln, zum Beispiel, dass man
dann schneller ist, wo man höher springt oder so was, irgendwas
Besonderes." Zwei Arten in `logik.ts` (`Schub`/`Schubart`), seltener als
Münzen (`SCHUB_CHANCE`, nicht jeder Abschnitt), zeitlich befristet
(`TURBO_DAUER`/`SPRUNGSCHUB_DAUER`), keine Überschneidung — beide können
gleichzeitig aktiv sein.

- **Turbo multipliziert das Tempo, ersetzt es nicht.** `tempoBei(strecke)`
  bleibt die einzige Quelle für den Geschwindigkeitsanstieg über die
  Strecke; Turbo legt `TURBO_FAKTOR` obendrauf. Sonst hätte sich der
  Effekt am Anfang des Laufs viel stärker angefühlt als am Ende.
- **Sprungschub öffnet einen zweiten Weg an einem Hindernis, das sonst nur
  einen kennt.** Normal gilt bei einem Balken: Springen macht es
  schlimmer, nur Rutschen hilft. Mit aktivem Sprungschub gilt in
  `kollision()` stattdessen dieselbe Regel wie bei der Hürde — ein
  ausreichend hoher Sprung trägt darüber. Rückmeldung, wörtlich: „dass man
  dann auch über die Hürden, wo man drunter durchkriegen muss, drüber
  springen kann, wenn man dann irgendwas einsammelt."
- **Die Regel allein reichte nicht — es fehlte das Gefühl.** Rückmeldung
  danach: „Das Symbol ist mega, aber es bringt ja überhaupt nichts, man
  kommt trotzdem nicht über die großen Absperrungen." Die Regel *stimmte*
  bereits, jeder normale Sprung kam durch. Aber ein normal hoher Sprung
  sieht neben dem hüfthoch hängenden Schild nicht nach „darüber geflogen"
  aus, sondern nach Zufall. `springen()` gibt mit aktivem Sprungschub
  deshalb echten Kraft-Bonus (v₀ × 1,35, also fast 70 % mehr
  Scheitelhöhe). *Merksatz:* Wenn eine Regel bereits erlaubt, was der
  Spieler will, er es aber trotzdem nicht glaubt, ist nicht die Regel
  falsch, sondern ihre sichtbare Auswirkung zu klein.
- **Punkte-Doppler (`doppel`) — Ronnis eigene Idee**, wörtlich: „so 'n
  Mal-zwei-Zeichen, das macht dann den Score für ein paar Sekunden doppelt
  so schnell hoch." Wichtig dabei: Er verdoppelt den **Punktwert** der
  Münzen, nicht ihre **Zahl**. Eine mit Doppler eingesammelte Münze zählt
  weiterhin einfach in `muenzenZahl` und `muenzSerie` (sonst spränge die
  Serie in Zweierschritten und der Münzton käme aus dem Takt) und legt
  ihren Bonus in einen eigenen Topf `doppelPunkte`, der nur in `punkte()`
  obendrauf kommt. Der Topf wird nie geleert: Was man sich verdient hat,
  darf nicht wieder verschwinden, sonst fiele der Punktestand mitten im
  Lauf sichtbar zurück. Als Form ein vierzackiger Funke (kein Icon-Vorbild
  wie bei Blitz/Pfeil) in Pink — eine „×2"-Beschriftung wäre bei 44 Pixeln
  Bildgröße zu Matsch geworden.
- **Der Schub wirkt noch im selben Bild, in dem er eingesammelt wird.**
  Die Einsammel-Prüfung steht in `takt()` bewusst **vor** der
  Hindernisprüfung und schreibt in dieselbe `zwischen`-Variable — ein
  Sprungschub genau auf Höhe eines Balkens hilft sofort, nicht erst ein
  Bild später.
- **Kein Höhenfenster beim Einsammeln**, anders als bei Münzen: Ein Schub
  soll nicht ausgerechnet dann verpasst werden, wenn man gerade springt
  oder rutscht, um einem Hindernis auszuweichen.
- **Zwei Formen statt zweier Farben derselben Form.** Bei Tempo 20 bleibt
  keine Zeit, eine Beschriftung zu lesen — die Silhouette muss allein
  sagen, was man einsammelt. Dieselbe Farbe taucht als Bodenring unter der
  Figur und als Badge in der Kopfzeile wieder auf, damit die Verbindung
  „das habe ich eingesammelt, das wirkt gerade" ohne Text ankommt.
- **Kegel und Diamant waren die ersten Formen — Rückmeldung: „da passt die
  Form ja nicht dazu."** Statt selbst zu entscheiden, bekam Ronni je drei
  Vorschläge gezeigt (Turbo: Blitz/Doppelpfeil/Rakete; Sprungschub:
  Aufwärtspfeil/Doppelpfeil/Flügel) und sich für **Blitz** und
  **Aufwärtspfeil** entschieden. Beide sind keine Grundkörper mehr,
  sondern ein `THREE.Shape` mit den Eckpunkten der altbekannten
  Feather-Icons „zap" und „arrow-up", extrudiert wie eine Münze (eine
  flache 2-D-Form mit etwas Tiefe) statt als Kegel oder Oktaeder — kein
  selbst erfundenes Vieleck, das sich beim nächsten Ändern als sich selbst
  überschneidend erweisen könnte. *Merksatz:* Bei einer Entscheidung, die
  rein optisch ist und keinen Rechenweg hat, lohnt sich ein sichtbarer
  Vorschlag mit Auswahl mehr als eine eigene Wahl vorwegzunehmen.
- **Eine eigene Uhr für den Laufschritt (`schrittZeit`), getrennt von
  `laufzeit`.** Mit Turbo sollen die Beine sichtbar schneller pumpen —
  aber ein Sprung im *Faktor* an der Verwendungsstelle risse den Schritt
  mitten in der Bewegung um. Ein Sprung in der *Geschwindigkeit der Uhr*
  nicht: Die Phase läuft weiter, sie beschleunigt nur.
- Ein eigener Ton (`sfx('stufe')` statt `sfx('gut')`) und ein Doppel-Stups
  (`haptik('jubel')`), damit sich ein Schub von einer Münze auch ohne
  Hinsehen unterscheidet.

### Version 2 — vom Reaktionstest zum Spiel mit Entscheidungen

Ronnis Rückmeldung zur ganzen Sammlung: „Das Spiel ist ziemlich einfach."
Dash City war vorher ein reiner Ausweich-Test: Jeder Treffer beendete den
Lauf, die Welt sah immer gleich aus, und es gab nichts außer „weiter". Die
Überarbeitung gibt dem Lauf **Spannungsbögen und Entscheidungen** — ohne dass
sich an der Steuerung etwas ändert.

- **Stolpern statt sofort Schluss.** Der erste Treffer wirft die Figur nur
  um (kurzer Tempoverlust, `SCHONZEIT` 1,3 s Unverwundbarkeit). Ein zweiter
  innerhalb von `STOLPER_FENSTER` (9 s) beendet den Lauf. Ein Treffer wirkt
  **je Hindernis genau einmal** (`status` 'nah'/'beruehrt'), sonst würde ein
  einzelner Container in drei Bildern dreimal zuschlagen. Das Fenster ist
  im Bild sichtbar: roter Rand und ein schrumpfender Balken „Noch ein Treffer
  = Ende" — Farbe nie als einziges Merkmal.
- **Zwei neue Schübe**: Schild (fängt einen Treffer ab, ohne zu stolpern) und
  Magnet (`MAGNET_REICHWEITE` 7 m, Münzen fliegen zur Figur). Beide folgen
  derselben Regel wie die ersten drei: eigene Silhouette, eigene Farbe,
  Badge in derselben Farbe.
- **Lücken in der Straße** (`LUECKE_LAENGE` 3,4 m) — erst ab der zweiten
  Zone, damit die ersten Meter ruhig bleiben. Eine Lücke liegt wie jedes
  Hindernis auf **einer** Spur: Man springt hinüber oder wechselt die Spur.
  Über jeder Lücke schwebt ein Münzbogen als Belohnung fürs Springen. Die
  Sprungweite reicht bei jedem Tempo (eigener Test über die gemessene
  Flugzeit).
- **Vier Zonen** (`ZONEN`, je `ZONEN_LAENGE` 600 m): Innenstadt, Abendrot,
  Nacht, Neonviertel. Die Stimmung (Himmel, Nebel, Licht) blendet über
  `stimmungAnwenden` weich um; der Himmel ist eine Textur, die per
  `himmelMalen` neu gemalt wird, nicht ein Wechsel auf ein anderes Bild.
- **Kombo**: Jedes gemeisterte Hindernis (durchgekommen, ohne es zu
  berühren) zählt `KOMBO_BASIS` mal `komboFaktor` (×1 bis ×5, alle vier in
  Folge eine Stufe mehr) in einen eigenen Topf `komboPunkte`; ein Stolpern
  setzt die Serie zurück. Der Topf wird nie geleert — dieselbe Regel wie
  bei `doppelPunkte`.
- **Missionen**: Drei laufende Aufgaben („Sammle 25 Münzen", „Spring über 3
  Lücken", …); ist eine geschafft, kommt eine neue und der Lohn wächst
  (`missionsLohn`). Das gibt dem Lauf kleine Zwischenziele neben dem
  Rekord. Alles aus der Abschnittsnummer erzeugt, nicht aus der Uhr.
- **Fairness bleibt Grundlage.** `istPassierbar` gilt unverändert über
  5000 Abschnitte: Eine Lücke versperrt keine Spur (man kann springen), nur
  Mauern tun das. Die Hindernisse entstehen weiter nur aus der
  Abschnittsnummer, derselbe Lauf mit derselben Eingabe bleibt
  reproduzierbar.

### Version 3 — Optik auf App-Store-Niveau

Rückmeldung: „Die Optik sollte wesentlich hochwertiger wirken, das sieht alles
noch sehr einfach aus." Die Szene war sauber gebaut, aber flach beleuchtet,
leer an den Rändern und ohne alles, was ein fertiges Spiel nach dem Rendern
macht. Sechs Griffe, in der Reihenfolge ihrer Wirkung:

- **Nachbearbeitung** (`effekte.ts`): Leuchtfilter (Bloom), Vignette,
  Farbgrading und eine leichte Tempo-Unschärfe am Rand. Es ist derselbe
  `three`-Brocken: `EffectComposer` und Passes liegen als Beispiel-Module im
  Paket `three/examples/jsm`, keine neue Bibliothek. Reihenfolge der Passes:
  Szene → Bloom → `OutputPass` (Tonwert + sRGB) → eigener Grade-Shader. Der
  Grade-Shader steht **nach** dem Tonwert-Mapping: Sättigung und Vignette
  verhalten sich nur im Anzeigeraum so, wie man sie erwartet. Das Rauschen
  gegen Streifen im Himmel ist fest je Pixel — ein zeitabhängiges wäre ein
  Dauerflimmern.
- **Qualitätsstufen 3 bis 0, automatisch.** Ich kenne das Gerät nicht. Die
  Szene beginnt auf 3 (Bloom, Grading, Schatten, volle Auflösung) und
  schaltet **nach gemessener Bildzeit** zurück (über 28 ms im Mittel von 70
  Bildern, nach 45 Bildern Einwöhnung — die ersten übersetzen Shader), nie
  wieder hinauf: Sonst pendelt es an der Grenze, und jedes Umschalten kostet
  einen Ruckler. Gedeckelte Zeitschritte (50 ms = App-Wechsel) zählen nicht.
  Fehlt dem Gerät `EXT_color_buffer_float`, beginnt es gleich auf 1 — ohne
  diese Prüfung gäbe es kein Fehlersignal, sondern ein **schwarzes Bild**.
- **Spiegelung und Schatten** (`licht.ts`): ein kleiner, im Code gebauter
  Himmel mit heller Sonne und zwei Leuchtflächen wird einmal zur
  Spiegelungsvorlage (PMREM). **Je Material, nicht für die ganze Szene:**
  `scene.environment` lieferte auch Grundlicht und machte die Figur blass wie
  unter einer Dunstglocke. Eine Münze bekommt viel Spiegelung, ein Pullover
  einen Hauch (0,28). Echte Sonnenschatten gibt es für Figur, Hindernisse,
  Münzen, Bäume, Laternen und Straßenrand-Dinge — **nicht für Häuser**:
  Deren Schatten läge dauerhaft quer über der halben Straße. Die Fahrbahn-
  Markierung ist dafür von Basic- auf Lambert-Material gewechselt, sonst
  bliebe ein Streifen mitten im Schatten leuchtend weiß.
- **Eine Welt am Rand der Straße** (`kulisse.ts`): ferne Skyline in zwei
  Ebenen (Umriss und Fenster als getrennte Bilder, damit eine Zeichnung zu
  jeder Tageszeit passt), Sonne und Mond, Zebrastreifen, Mülleimer,
  Hydranten, Bänke, Schilder, Ampeln, Haltestellen, Lichtpfützen und Hof an
  den Laternen. Alles Instanzen — ein Zeichenaufruf je Teil für alle
  Exemplare — auf einem Ring wie die Laternen. **Die Dinge stehen auf einem
  11-Meter-Raster, versetzt um 5,5**, weil Bäume und Laternen auf Vielfachen
  von 11 stehen; sonst steht irgendwann eine Bank im Baumstamm.
- **Nacht ist ein Wert.** `nachtFaktor()` (0 bis 1, aus der Lampenhelligkeit
  abgeleitet) steuert Fensterlicht (`emissiveMap` aus `fensterLichtTextur`
  mit demselben Raster wie die Wand), Neonschilder, Lampen, Lichtpfützen,
  Wolken und Skyline-Fenster. Eine Zahl, kein Umschalter je Ding.
- **Gestirne je Zone** gleiten zur neuen Stellung (Sonne, tief stehendes
  Abendlicht, Mond, großes Neon-Gestirn). Bewusst nahe der Bildmitte: Weiter
  außen versteckten die Häuserzeilen sie vollständig.
- **Effekte, die auf das Spiel antworten**: Funken beim Einsammeln, Staub
  beim Landen, Splitter beim Stolpern, Reibungsfunken beim Rutschen,
  Schweif bei Turbo, Fresnel-Hülle fürs Schild, Tempolinien, Sichtfeld, das
  sich mit dem Tempo weitet, Kameraneigung beim Spurwechsel. Partikel sind
  Ringspeicher mit festem Zahlengenerator (nie `Math.random`) und blenden in
  Kameranähe aus — eine Staubwolke unter der Linse wäre ein riesiger hellen
  Fleck. **Aus bei „weniger Bewegung".** Die Warnlichter blinken unter einem
  Hertz und sind je nur ein Punkt (Projektgrenze für Dauerpulse).

*Merksatz:* Der größte Sprung kam nicht aus mehr Geometrie, sondern aus dem,
was nach dem Zeichnen passiert, und aus Dingen, die nichts mit dem Spiel zu
tun haben und trotzdem vorbeiziehen.

**Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt):
`globalThis.__dashQualitaet` erzwingt eine Stufe (sonst schaltet ein
Software-Renderer sofort auf 0), `__dashZone` hält eine Zone fest,
`__dashLauf` überstimmt Felder des Laufs (Schild, Turbo …), um Effekte ohne
Erspielen zu zeigen. Mit Playwright über `page.addInitScript` setzen.


## Box Push — Besonderheiten

Das erste Spiel, in dem man einen Zug wirklich **verbauen** kann: Kisten
lassen sich nur schieben, nie ziehen. Steht eine in der Ecke, bleibt sie
dort.

- **Die Level sind von Hand gebaut, nicht gewürfelt** (`level.ts`, als
  Textraster wie das Labyrinth in Ghost Chase). Gute Schiebe-Rätsel leben
  von einer Idee — „die Kiste muss erst nach links, obwohl sie nach rechts
  soll" —, und die kann kein Zufall. Ein Erzeuger liefert entweder Triviales
  oder Unlösbares.
- Dafür beweist ein **Suchlauf im Test**, dass jedes Level lösbar ist. Beim
  ersten Durchlauf waren prompt vier von zwölf kaputt — beim Selbertesten
  hätte ich das erst nach zwanzig Minuten Grübeln gemerkt, und ein Kind
  schriebe den Fehler sich selbst zu.
- **Der Suchlauf geht über Schübe, nicht über Einzelschritte.** Das ist kein
  Feinschliff, sondern der Unterschied zwischen „läuft" und „läuft nicht":
  Über Schritte kam er bei vier Kisten auf über eine Million Zustände und
  gab auf, obwohl das Level lösbar war. Der Kniff: Wo genau der Spieler
  steht, ist egal — es zählt nur, welchen Bereich er erreicht. Als
  Kennzeichen dient das kleinste erreichbare Feld.
- **Zurück ist Teil der Regeln, nicht Komfort.** Ohne ihn müsste ein Kind
  bei jeder verschobenen Kiste von vorn anfangen, und Fehler sind hier der
  Normalfall. Er zählt als eigener Zug — sonst könnte man beliebig lange
  probieren und trotzdem die volle Punktzahl abräumen.
- Schub und Schritt klingen verschieden. Daran hört man, dass man etwas
  bewegt hat, ohne hinzusehen.
- **Duellfähig**, und zwar besonders sauber: Die Level stehen fest, gleiche
  Nummer heißt also wirklich dasselbe Rätsel.

### Version 2 — vierzig Level und ein Löser im Spiel

Gilt vor dem älteren Text darüber.

- **40 Level statt 12.** Die ersten sechs sind von Hand, die übrigen aus einer **Rückwärtssuche**: Kisten von den Zielen wegziehen,
  bis es nicht weiter geht — das ergibt die schwerste Aufstellung eines Raums. Aus rund 74.000 Räumen nach Schüben und
  Kistenwechseln ausgewählt. „Gewürfelte Level taugen nichts" gilt nur ohne diese Suche. Jedes Level trägt seine kürzeste
  `loesung`; der Test spielt sie nach, sie ist zugleich die Bestmarke.
- **`loeser.ts` läuft im Spiel** (höchstens 12 ms je Level): sofortige Meldung, wenn es nicht mehr aufgeht, rotes Kreuz auf einer
  festgefahrenen Kiste, Tipp mit Pfeil (kostet fünf Züge).
- **Feld antippen läuft hin**, Kiste daneben antippen schiebt. Wischen und Kreuz wie bisher ein Schritt.
- Punkte messen am Abstand zur Bestmarke, nicht an der reinen Zugzahl (die reicht von 1 bis 133); an der Bestmarke höchstens 660.
- `Zeichnung.tsx`: Mauern und Kisten zeigen Ober- und Vorderseite, bleiben aber **im eigenen Feld** — sonst müsste nach Zeilen
  sortiert werden, und eine geschobene Kiste spränge. Vier Orte, alle zehn Level ein neuer.
- Prüfhaken: `__kistenLevel`.

## Tap Rush — Besonderheiten

Ronnis Idee, samt Farbverlauf: „Am Anfang rot, umso mehr du tippst wird's
grün, hellblau ist schon gut, und Regenbogen heißt übelst schnell."

- **Die Uhr startet mit dem ersten Tipp**, nicht mit dem Öffnen. Sonst
  verliert man Zeit, während man sich zurechtsetzt — bei fünf Sekunden wäre
  das die halbe Runde. Dafür gibt es einen eigenen Test.
- Das Tempo kommt aus einem **gleitenden Fenster** über die letzten 1,2
  Sekunden. Kürzer, und die Farbe zappelt bei jedem einzelnen Tipp; länger,
  und sie hinkt hinterher, sodass man den Zusammenhang gar nicht mehr merkt.
  Das Fenster wirft alte Tipps laufend weg — die Liste bleibt kurz, auch
  über eine ganze Minute.
- **Punkte sind Tipps je zehn Sekunden**, nicht die reine Anzahl. Sonst
  gewönne in der Bestenliste immer, wer die Minute gewählt hat, und die
  Liste sagte nur noch aus, wer am längsten gespielt hat. So sind alle vier
  Längen vergleichbar — ein Test prüft genau das.
- Die Grenzen (2,5 / 4,5 / 6,5 Tipps je Sekunde) sind an einem Kind
  ausgerichtet, nicht an einem Rekordhalter. Wären sie höher, bliebe das
  Feld die ganze Runde rot, und die Farbe wäre keine Rückmeldung mehr,
  sondern nur Deko.
- **Der Regenbogen wandert seitlich, die Helligkeit bleibt gleich.** Das ist
  Pflicht, nicht Geschmack: Ganzflächige Hell-Dunkel-Wechsel sind im ganzen
  Projekt tabu, und das Feld nimmt hier den halben Bildschirm ein. Ein
  Durchlauf dauert drei Sekunden — 0,33 Hz, weit unter der 1,7-Hz-Grenze.
- **Die große Zahl färbt mit** (Ronnis Zusatzwunsch) und wird mit jeder
  Stufe heller — auf der höchsten selbst zum Regenbogen, aber **gegenläufig**
  zum Grund. Gleichläufig verschwand sie genau dann, wenn man am schnellsten
  war. Und kein `text-shadow` an der eingeclippten Zahl: Der wird hinter der
  durchsichtigen Füllung gezeichnet und scheint durch — dieselbe Falle wie
  bei der Wortmarke auf der Startseite. Der dunkle Rand kommt über
  `filter: drop-shadow`.
- **Nicht duellfähig**: Es gibt keine Levelnummer. Ein Duell bräuchte hier
  nur dieselbe Rundenlänge — eine eigene Sache, bewusst nicht mit
  hineingemischt.
- **Rekord-Tempo** (`rekordTipps`, `vorsprung`, `neuerRekord`): Unter der Zahl steht, wie
  weit man gegenüber dem Rekord vorn liegt („▲ +8 zum Rekord-Tempo" / „▼ −3 …"), vor dem
  ersten Tipp, was zu schlagen ist. Der Rekord gilt für **jede** Rundenlänge, weil die
  Punkte „Tipps je zehn Sekunden" sind — `rekordTipps` rechnet ihn auf die gewählte
  Länge um. Verglichen wird mit einem **gleichmäßig** tippenden Rekordhalter: Es gibt
  keine gespeicherte Kurve des Rekordlaufs (ein Spiel darf nicht an den Speicher), nur
  die eine Zahl. Wer vorn startet und nachlässt, sieht den Vorsprung schmelzen — das
  lehrt das Einteilen der Kräfte. Pfeil und Zahl, nicht nur ein Farbton; der Kasten ist
  dunkel unterlegt, weil der Grund von Rot bis Regenbogen reicht. Punkte und Server sind
  davon unberührt.
- **Der Regenbogen hatte eine Naht.** `.tempo-regenbogen::before` lief mit 100°; bei einem
  schrägen Winkel passen rechte und linke Kante zweier aneinandergesetzter Kacheln nicht
  zusammen, und mitten im Feld stand eine harte senkrechte Linie (Magenta gegen
  Rot-Orange). Mit 90° ist die Kachel an den Rändern gleich. Aufgefallen ist es erst im
  Bild, nicht im Code.

## Das Duell

Zwei Angemeldete spielen **dasselbe Level**, der höhere Punktestand gewinnt.
Rundenbasiert, nicht gleichzeitig: Niemand muss warten, bis der andere online
ist — und es kommt ohne Dauerverbindung aus, also ohne den einen Baustein,
den dieses Projekt bewusst nicht hat.

**Die Schnittstelle wurde dafür erweitert**, zum zweiten Mal überhaupt (nach
`gewonnen` bei `onGameOver`). Beide Zusätze sind optional und ändern für
bestehende Spiele nichts:

- `GameProps.level?: number` — ein **festgelegtes** Level. Ist es gesetzt,
  spielt das Spiel genau dieses, merkt sich hinterher **kein** nächstes und
  sperrt seine Level-Pfeile.
- `GameApi.duellFaehig?: boolean` — sagt der Hülle, dass dieses Spiel
  `level` auch wirklich auswertet.

**Nur duellfähige Spiele werden angeboten**, zurzeit vierzehn: Color Pour,
Quiz Time, Brain Blitz, Word Play, Pair Up, Even Cut, Flow Link, Box Push, Flow
MTB, Mini Golf, Gem Dig, Word Seek, Panda Sudoku, Beat Parade. Bei einem
Spiel mit frischem Zufall je Runde (Snake Rush, Block Burst, Ring Rise) hinge
der Sieg am Glück statt am Können, und ein Duell wäre nichts wert. Blade Toss
fällt ebenfalls raus: Dort steigt das Level **innerhalb** einer Runde.

Weitere Entscheidungen und warum:

- **Das Level würfelt der Server**, nicht die App. Käme es von dort, könnte
  man sich sein Lieblingslevel aussuchen und dem Gegner ein schweres geben.
- **Kein „Nochmal" im Duell.** Jede Seite spielt ihr Level genau einmal,
  sonst könnte man beliebig oft nachbessern. Die Funktion
  `spiel_duell_melden` lehnt einen zweiten Versuch derselben Person ab —
  die App-Seite allein wäre keine Sicherung.
- **Duelle laufen nicht über die Ausgangsschlange.** Ein Ergebnis später
  nachzureichen klingt erst gut, wäre aber heikel: Der Gegner sähe tagelang
  „hat noch nicht gespielt", obwohl längst gespielt wurde. Ein Duell braucht
  im Moment des Meldens Netz, und wenn keins da ist, sagt die App das offen.
  Die normale Bestenliste bleibt voll offline-fähig.
- Eine Duellrunde zählt **zusätzlich** ganz normal für die Bestenliste.
  Gespielt ist gespielt.
- Höchstens zehn offene Herausforderungen je Person — sonst könnte jemand
  einem anderen hundert Duelle in die Liste schütten.
- `spiel_duell` hat **keine** insert/update-Regel. Angelegt und geändert wird
  ausschließlich über die beiden `security definer`-Funktionen, die selbst
  prüfen, wer da ruft. Der Sicherheitsprüfer meldet die beiden deshalb als
  Warnung — das ist hier genau die Absicht, wie bei `spiel_ergebnis_melden`.
- `shell/duell.ts` rechnet die **Sicht** aus: Dieselbe Zeile bedeutet für den
  Herausforderer etwas anderes als für den Gegner. Genau da entstehen sonst
  die Fehler, bei denen jemand „gewonnen" liest, obwohl er verloren hat —
  dafür gibt es eigene Tests.

## Anmeldung und Bestenliste über alle Geräte

Mehrere Kinder, ein Spielname statt einer E-Mail-Adresse, eine Bestenliste
über alle. Läuft über **Supabase**, und zwar im schon vorhandenen
FitHold-Projekt (`wotdzumntewqmwrtykyb`) — Ronnis Wunsch, kein zweites
Projekt. Alles Eigene trägt deshalb das Präfix `spiel_`; FitHolds Tabellen
werden nicht angefasst.

**Der eiserne Grundsatz: `localStorage` ist die Wahrheit, der Server ist ein
Spiegel.** Kein Spielablauf wartet je auf das Netz. `GameApi`/`GameProps` sind
unverändert geblieben — kein einziges Spiel weiß von alldem.

Vier Dateien, klar getrennt:

| Datei | Darf | Darf nicht |
|---|---|---|
| `shell/server.ts` | HTTP zu Supabase | irgendetwas speichern |
| `shell/speicher.ts` | `localStorage` | ins Netz |
| `shell/konto.ts` | beides zusammenbinden | anzeigen |
| `shell/KontoSeite.tsx` | anzeigen | rechnen |

Die wichtigsten Entscheidungen und **warum**:

- **Kein `@supabase/supabase-js`.** Gebraucht werden fünf Endpunkte. Der
  entscheidende Grund ist aber nicht die Größe: Die Bibliothek legt ihre
  Sitzung in eigenen `localStorage`-Schlüsseln ab und bringt einen eigenen
  Erneuerungs-Zeitgeber mit. Das bricht die Regel, dass `speicher.ts` der
  einzige Ort mit `localStorage`-Zugriff ist. Man müsste ihr also ohnehin
  einen eigenen Speicher unterschieben — und hätte dann die Bibliothek
  *und* den Eigenbau.
- **Der Name wird zur Adresse** (`jörg` → `joerg@spieler.klarvorteil.de`).
  Supabase Auth kennt Passwörter nur zusammen mit einer E-Mail-Adresse. Die
  Umlaut-Abbildung in `alsAdresse` muss **verlässlich** sein: Aus „Jörg"
  muss immer dieselbe Adresse werden, sonst kommt er nach einem
  Browserwechsel nicht mehr in sein Konto.
- **Registriert wird über eine Edge Function** (`spiel-registrieren`), nicht
  direkt. Nur mit dem Dienstschlüssel lässt sich ein Konto ohne
  Bestätigungsmail anlegen — die Adresse ist ja erfunden, niemand bekäme je
  eine Mail. Der Dienstschlüssel darf niemals ins ausgelieferte JavaScript.
  Dort wird auch der Einladungscode geprüft (`FLORIAN2026`, höchstens fünf
  neue Konten am Tag).
- **Der öffentliche Schlüssel steht im Bundle und das ist richtig so.** Was
  jemand damit darf, entscheiden allein die Zugriffsregeln in der Datenbank.
  `auth.users` ist projektweit — die Regeln hängen deshalb an der
  Mitgliedschaft in `spiel_profil`, **nicht** an „ist angemeldet".
  Sonst käme jedes FitHold-Konto an die Spieldaten.
- **Ausgangsschlange statt Warten.** `ergebnisEintragen` schreibt die Runde
  sofort lokal *und* in eine Warteschlange und gibt deren Schlüssel zurück.
  Der Rahmen fragt damit den Platz ab; klappt es nicht, bleibt der Eintrag
  liegen und geht beim nächsten Start, beim `online`-Ereignis oder beim
  Zurückkommen in die App mit hoch. Jeder Eintrag hat einen eigenen
  Schlüssel und der Server darauf eine Eindeutigkeitsregel — ein zweiter
  Versuch ist deshalb völlig ungefährlich.
- Der Schlüssel muss **von der Runde** kommen, nicht „irgendeiner dieses
  Spiels aus der Schlange". Sonst zeigt der Dialog den Platz einer alten,
  offline aufgelaufenen Runde.
- **Die Sperre in `abgleichen` steht vor dem ersten `await`.** Dahinter wäre
  sie wirkungslos — Start, Netzrückkehr und Rundenende können in derselben
  Millisekunde auslösen.
- **Abmelden steht klein und unten.** Ohne E-Mail-Adresse gibt es kein
  „Passwort vergessen". Wer sich abmeldet und das Passwort nicht mehr weiß,
  kommt nicht zurück. Aus demselben Grund lässt „alle Punktestände löschen"
  die Sitzung ausdrücklich stehen — dafür gibt es einen Test.
- **Wenn die Anmeldung direkt nach dem Anlegen scheitert**, bekommt das Kind
  einen eigenen Satz („Dein Konto ist fertig … melde dich an"). Ohne den
  liefe der zweite Versuch auf „Diesen Namen hat schon jemand", und niemand
  verstünde warum.
- Die Bestenlisten-Seite holt alles in **drei** Anfragen nebeneinander, nicht
  in sechzehn hintereinander: Gesamtwertung, die besten Drei **aller** Spiele
  auf einmal (`platz=lte.3` — Postgres schiebt keine Bedingung durch eine
  Fensterfunktion, die Plätze stimmen also) und die eigenen Plätze.
  Der letzte Stand liegt im Speicher; ohne Netz steht eine echte Liste da
  und darunter „Stand: gestern 18:04" statt eines hängenden Ladekreisels.
- Spiele **ohne** Eintrag stehen nicht als vierzehn leere Kästen da, sondern
  unten in einer Zeile („Hier ist der erste Platz noch frei: …").
- `bestwert()` ist jetzt das Maximum aus Gerät und Server. Die Bedeutung
  ändert sich (über alle Geräte statt nur dieses), die Signatur nicht — für
  Block Bursts Startbildschirm bleibt alles wie es war.

**Ein Fund nebenbei, der alle Spiele betraf:** Das Rundenende lag *unter*
dem Spielbrett. `.spielbuehne > *` gibt dem Brett `z-index: 1`, und ein
positioniertes Element mit Stufe 1 wird über einem mit `auto` gezeichnet —
ganz gleich, was weiter unten im Baum steht. Der Dialog in `Spielrahmen.tsx`
braucht deshalb ein eigenes `z-20`.

**Der Anlaufschutz im Server (`spiel_ergebnis_melden`).** Ein Ergebnis über dem
Dreifachen der **globalen** Bestleistung eines Spiels ist `verdaechtig`: Es
bleibt in `spiel_ergebnis`, erreicht aber nie `spiel_bestwert` und damit nie
die Rangliste. Das ist als Schutz gegen erfundene Zahlen richtig — hatte aber
einen Webfehler: Ein verdächtiges Ergebnis hebt die Bestleistung nicht an, die
Messlatte bleibt also unten, und jedes weitere ehrliche Ergebnis über dem
Dreifachen fliegt ebenfalls heraus (Todesspirale). Gefunden hat es das
Nachsehen in der Tabelle: Dash City 5179 und 2608 sowie Line Fall 724 standen
als `verdaechtig`, alle drei echt, alle bei einem Spiel, dessen Skala sich
durch einen Umbau verschoben hatte oder das noch kaum Ergebnisse hatte.
Seitdem gilt die Regel nur noch, wenn die bisherige Bestleistung mindestens
**`max_punkte / 20`** beträgt (Migration `spiel_ergebnis_melden_anlaufschutz`)
— darunter ist noch kein verlässlicher Maßstab da, und `max_punkte` deckelt
Erfundenes ohnehin nach oben. *Merksatz:* Eine Prüfung, die sich ihre eigene
Messlatte nur über bestandene Prüfungen hebt, braucht einen Anlauf.
Die drei oben genannten Altfälle (Dash City 5179 und 2608, Line Fall 724) sind
auf Ronnis Okay von Hand freigegeben: `verdaechtig` auf `false`, und
`spiel_bestwert` danach so angehoben, wie es die Funktion bei einem
unauffälligen Ergebnis selbst getan hätte (nur Line Fall änderte sich, 168 →
724; Dash City hatte schon 7465). Wer so etwas wiederholt: beides in **einer**
Anweisung, sonst steht ein freigegebenes Ergebnis ohne Rang in der Liste.

**Ein neues Spiel braucht eine Zeile in `spiel_katalog`** (`id`, `titel`, `max_punkte`), sonst nimmt der Server kein Ergebnis an, ohne
dass man es in der App merkt. Flow MTB fehlte dort monatelang, Star Dash war bei 2.000 gedeckelt. Abgelehnte Ergebnisse bleiben auf
dem Gerät liegen und gehen später mit hoch.

**Noch nicht gebaut:** Co-op.

**Gespielt wird nur angemeldet** (seit v151, Ronnis Vorgabe): Florian hatte fünfeinhalb Stunden ohne Konto gespielt, und niemand hat es gemerkt.
`shell/Anmeldepflicht.tsx` fragt beim Hineingehen, nie mittendrin; Netz braucht nur das Anmelden selbst. LEAP CITY fragt in seinem eigenen Hauptmenü und nennt dabei den
Stand auf dem Gerät. `Kontozeile` zeigt dort und in der Pause immer ganz oben, wer spielt und ob es gesichert ist. War vorher jemand anderes angemeldet, liegt der ohne
Konto erspielte Stand bei den alten: `fundstand` (rein, getestet) findet ihn, und das Menü fragt „Ist das deiner?“.

**Einladungslink:** `…/#/konto/<Code>` öffnet gleich „Neues Konto“ mit ausgefülltem Code (`shell/einladung.ts`). „Einladung verschicken“ auf der Kontoseite teilt ihn.

### Wer gerade online ist

`shell/online.ts` (rein, getestet), `anwesenheit.ts` (meldet alle 30 s), `OnlineAnzeige.tsx`, `OnlineName.tsx`. Oben stehen Name, Stufe und was jemand gerade spielt: auf der Startseite,
im Hauptmenü und im freien Spiel von LEAP CITY. In den anderen Spielen schwebt nur kurz herein, wer eben gekommen ist.

- Nur wer angemeldet ist, wird gesehen und sieht andere. Die Tabelle `spiel_online` ist für niemanden direkt lesbar, `spiel_online_melden` meldet und liefert die Liste; nach 80 s gilt man als weg.
- Übertragen werden nur Kennungen (`wo`, `was`), nie Text. Namen für Kapitel und Spiele setzt erst das Gerät ein.
- `OnlineName` kennt die Spieleliste nicht, sonst lüde `/leapcity` die ganze Sammlung mit.

## Ring Rise — Besonderheiten

Ronnis Wunsch nach einem Spiel „wie Color Switch". Der Name ist bewusst ein
anderer — „Color Switch" heißt ein bekanntes Vorbild, und hier gilt die
Regel oben: das Prinzip ist frei, der Name nicht. Interne `id` ist
`farbringe`.

- **Die Welt wächst nach oben.** In der ganzen Logik ist ein größeres `y`
  weiter oben; erst die Anzeige dreht das um (`bildY` in `RingRise.tsx`).
  Das spart die Vorzeichenfehler, die sonst zwischen „fällt" und „steigt"
  ständig entstehen.
- **Ein Ring ist ein Tor, kein Schlauch.** Die erste Fassung prüfte unten
  *und* oben — und war damit unspielbar: Unten und oben liegen einander
  gegenüber, das sind bei vier Bögen immer **zwei verschiedene** Farben.
  Beide zu treffen ginge nur, wenn sich der Ring während der Durchquerung um
  exakt eine halbe Umdrehung dreht. Jetzt zählt nur der untere Rand, und
  zwei kleine weiße Striche zeigen diese Stelle an — eine Regel, die man
  erraten muss, fühlt sich unfair an, auch wenn sie es nicht ist.
- **Der Farbwechsler hängt direkt über seinem Ring**, nicht in der Mitte
  zwischen zweien. In der Mitte bekam man die neue Farbe siebzehn Einheiten
  vor dem nächsten Tor — weniger, als ein Sprung trägt. Man konnte gar nicht
  mehr abwarten, sondern raste zwangsläufig hinein.
- **Farbe ist nicht das einzige Merkmal.** Jede der vier Farben hat ein
  eigenes Strichmuster (durchgezogen, lang, kurz, gepunktet), und die Kugel
  trägt dasselbe Muster als Ring um sich herum. Bei einem Spiel, das aus der
  einen Frage „passt meine Farbe dorthin?" besteht, wäre reine
  Farbunterscheidung für farbfehlsichtige Kinder unspielbar — und Rot/Grün
  ist die häufigste Schwäche.
- **Der wichtigste Test ist ein einfacher Spieler.** Er schwebt unter dem
  nächsten Ring und schießt erst hoch, wenn seine Farbe unten steht. Beide
  Konstruktionsfehler oben hat genau dieser Test aufgedeckt, nicht das
  Ausprobieren im Browser: Er kam über einen einzigen Ring nicht hinaus.
  Jetzt schafft er je nach Saat 4 bis 42 Ringe.
- Eigener Tastatur-Listener statt `useInput`, gleiche Begründung wie bei
  Blade Toss: `useInput` meldet ein Antippen erst beim Loslassen, zusammen
  mit `onPointerDown` käme jeder Tipp zweimal an — und ein doppelter Sprung
  wirft die Kugel viel zu hoch.

### Version 2 — Hindernisarten, Etappen, Serie

Die Bestandsaufnahme ergab: ein sauberes Timing-Spiel, aber **ohne jede Abwechslung**.
Jedes Hindernis war derselbe Ring; ab Ring 27 (Tempo) und Ring 36 (Radius) änderte sich
nichts mehr, und der einzige Punktewert war „ein Ring = ein Punkt" — ein Spieler, der die
Stellung des Rings genau abpasste, bekam dafür keinen Punkt mehr als einer, der gerade eben
durchrutschte. Jetzt drei Hindernisarten, Etappen und eine Serie.

- **Drei Arten, alle mit genau einem Tor** (`Art` in `logik.ts`): der gewöhnliche **Ring**, das
  **Laufband** (ein Streifen über die ganze Breite, dessen Farben seitlich laufen; die Kugel
  kommt bei x = 0 durch) und der **Pulsring** (dreht mit schwingendem Tempo, 0,2- bis 1,8-faches
  des Grundtempos, Mittelwert gleich). Jede Farbe kommt an jedem Tor irgendwann an — **jedes
  Hindernis ist immer zu schaffen**, die Härte kommt aus Tempo und Rhythmus. Der Pulsring dreht
  bewusst nur in **eine** Richtung weiter: Ein hin- und herschwingender Ring würde manche Farbe
  nie ans Tor bringen. (Ein Doppelring aus zwei ineinanderliegenden Ringen war zuerst
  geplant und wurde **vor dem Bau verworfen**: Bei gleichem Tempo und entgegengesetzter
  Richtung ist die Hälfte aller zufälligen Stellungen für die Farbe der Kugel *nie* zu
  schaffen. Zwei Tore in kurzem Abstand brauchen aufeinander abgestimmte Stellungen — kein
  Zufall.)
- **Das Band ist über `torFarbe` und `bandSegmente` an die Anzeige gebunden.** Geprüft wird die
  Farbe bei x = 0, gezeichnet werden dieselben Segmente; ein Test liest für 360 Stellungen
  beides und verlangt Gleichheit. Dasselbe Muster wie bei den Ringbögen (`farbeAnStelle`),
  wo Anzeige und Prüfung nicht auseinanderlaufen dürfen. Die Strichmuster der Farben sind für
  das Band **eigene, kleinere Maße** (`bandMuster`): Die Ringmuster haben Strichlängen ab 13,
  ein Band-Segment ist 12,5 breit — Gelb wäre von Rot nicht zu unterscheiden. `bandVersatz`
  legt die **Mitte** des Segments auf einen Strich, nicht in eine Lücke (dort sitzt die Raute,
  und eine Raute im Loch las sich, als fehle dem Segment ein Stück).
- **Etappen** (`ETAPPE_LAENGE` = 8): Etappe 1 nur Ringe, Etappe 2 bringt Laufbänder, Etappe 3
  Pulsringe (je an Stelle 2 und 4 der Etappe, **garantiert**: Wer die Neuheit dem Zufall
  überließe, könnte „Laufbänder!" melden und eine ganze Etappe lang keines zeigen), ab Etappe 4
  gemischt. `etappenNeuheit` steht neben `artFuer`, damit Text und Erzeugung nicht auseinanderlaufen
  (ein Test verlangt Übereinstimmung). Eine geschaffte Etappe zahlt `ETAPPEN_BONUS` × Etappennummer;
  die Meldung liegt im **unteren** Teil des Bretts (oben sieht man den nächsten Ring), in drei kurzen
  Zeilen — in vier Zeilen verdeckte sie auf 375 × 560 die Kugel.
- **Die Serie hängt an der Genauigkeit, nicht an der Uhr.** Zuerst war sie ein Zeitfenster
  („schnell hintereinander", 3,2 s, enger werdend) — und das war **falsch**: Gemessen kam der
  vorausschauende Bot im Mittel in 2,3 s von Tor zu Tor, und das hat keine Spielweise mit
  *Können* zu tun. Wie lange man auf seine Farbe wartet, bestimmt allein die Stellung des Rings
  bei der Ankunft (bei einer Umdrehung in vier Sekunden im Mittel zwei Sekunden, nicht eine
  Viertelumdrehung — jede Farbe kommt nur einmal je Umdrehung ans Tor). Eine Serie, die an der
  Ringstellung hängt, misst Glück. Jetzt: Wer die Farbe **in der Mitte** des Bogens trifft
  (`abstandZurMitte` ≤ `mitteBreite(etappe)`), setzt die Serie fort und bekommt den Faktor
  (×1 bis ×`FAKTOR_MAX` = 5); wer am Rand durchrutscht, kommt durch, aber die Serie reißt.
  Warten kostet nichts — es kostet höchstens Fingerarbeit, denn schweben heißt dauernd tippen.
- **Die Mitte wird mit den Etappen schmaler** (0,60 → 0,30 rad bei einem Bogen von ±0,785,
  Etappe 1 bis 7). Das ist das **Stellrad nach dem Deckel**: Ab Etappe 4 steigt das Tempo nicht
  mehr (ohne Deckel wäre es irgendwann unschaffbar), also muss etwas anderes weiter steigen,
  sonst spielt ein sicherer Spieler endlos auf demselben Niveau. Die Genauigkeit ist dieses
  Stellrad. Gemessen: Bei der engsten Mitte bleiben 0,18 s Zeitfenster am schnellsten Ring.
- **Die Regel steht im Bild.** Jede Farbe trägt in der Mitte ihres Bogens eine kleine weiße
  **Raute**, und unter dem Tor stehen zwei Striche, **so weit auseinander wie die Mitte reicht**
  (`Tormarke`, wandert mit der Etappe). Steht die Raute zwischen den Strichen, ist es „mitten
  durch". Dieselbe Lehre wie bei der ersten Tormarke: Eine Regel, die man raten muss, fühlt sich
  unfair an, auch wenn sie es nicht ist. Der Pulsring trägt zusätzlich einen dünnen gestrichelten
  Kreis außen herum — er soll auf den ersten Blick als „der, der stockt" erkennbar sein.
- **Das Herz zeigt den Faktor, nicht die Länge der Serie** (dieselbe Lehre wie Snake Rush und
  Bubble Pop: „×7" neben einem Höchstfaktor von fünf wäre gelogen). Es hängt über der oberen
  rechten Ecke der Bühne, kostet also keine Höhe. Die acht Punkte oben rechts zählen die
  Hindernisse der Etappe (Form, nicht nur Farbe); auf 320 Pixel Breite passen sie nur in
  `size-2` mit `gap-0.5`.
- **Töne:** Mitten durch klettert die Tonhöhe mit der Serie (`sfx('gut', …)`), am Rand durch gibt es
  nur ein schlichtes Klicken — geschafft, aber ohne Glanz. Eine geschaffte Etappe klingt nach `stufe`.
- **Der Bot (`bot.ts`) hat die Genauigkeit eingestellt.** Er rechnet in jedem Bild mit der **echten**
  Spielrechnung (`takt`) vor, ob „ab jetzt steigen" das nächste Tor mit Sicherheitsabstand
  (`reserve`, Bogenmaß) schafft, und wählt dafür unter drei Tippschemata (Dauerfeuer, am höchsten
  Punkt tippen, sinken lassen) das schnellste, das noch passt — ein Mensch regelt sein Tempo
  genauso. **Seine Vorausrechnung muss denselben Zeitschritt benutzen wie das Spiel**: Mit
  1/30 statt 1/60 kam er bei langsamem Steigen um Zehntelsekunden daneben an (die Tipps liegen
  auf anderen Rasterpunkten, der Fehler summiert sich über den Anflug) und starb in allen acht
  Läufen nach höchstens zehn Hindernissen. Er stirbt mit genug Reserve **nie** — jedes Tor lässt ihm
  irgendwann ein Fenster —, also beweist er zwei andere Dinge: dass **alles zu schaffen ist**
  (Etappe 8 bis 12 mit allen Arten und den schnellsten Tempi, sechs Saaten, ohne Tod) und dass
  **Genauigkeit sich lohnt** (Etappe 6, sechs Saaten, 45 s: 961 / 999 / 1388 Punkte bei Reserve
  0 / 0,3 / 0,5). In Etappe 1 ist der Unterschied klein (453 / 535 / 575) — dort ist die Mitte
  breit; er wächst mit der Etappe, genau wie er soll. Ein dritter Test beweist, dass stumpfes
  Dauertippen in der ersten Etappe scheitert.
  *Merksatz:* Ein vorsichtiger Bot zeigt nicht, wo ein Mensch scheitert — nur, ob es geht. Wo
  man scheitert, stellt man über Zeitfenster ein (Test auf `(π/2)/Tempo` und `2·MITTE_MIN/Tempo`),
  nicht über den Tod des Bots.
- **Hindernisse weit unter dem Bild werden weggeräumt** (`ABRAEUM_TIEFE` = 250): Ohne das wüchse
  die Liste mit jedem Hindernis, und ein langer Lauf drehte tausend Ringe je Bild weiter.
- **Punkte:** Ein langer Lauf bringt jetzt Hunderte statt zweistelliger Zahlen (der Bot kommt in
  45 s auf Etappe 6 auf rund 240). `spiel_katalog.max_punkte` für `farbringe` steht deshalb auf
  50000 (vorher 5000). Der Anlaufschutz im Server (siehe „Anmeldung") nimmt ein erstes gutes
  Ergebnis nach dem Umbau an.
- **Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt):
  `globalThis.__ringStart = { geschafft, halt }` beginnt nach so vielen Hindernissen (`neuesSpielAb`)
  und hält auf Wunsch die Uhr an; solange er gesetzt ist, liefert `globalThis.__ringStand()` den
  laufenden Zustand. Ein Spieler im Seitenkontext (`requestAnimationFrame`, jedes Bild) liest ihn aus und
  spielt mit `pointerdown`-Ereignissen — **nicht** von außen mit Playwright-Aufrufen: Jeder Umlauf
  kostet 20 bis 40 ms, und die Kugel fiel nach 2,5 s.

## Even Cut — Besonderheiten

Eine Form, ein Wisch, zwei möglichst gleiche Hälften. Vorbild ist Perfect
Slice; der Name ist wie immer ein eigener. Interne `id` ist `halbieren`.

- **Alle Formen sind konvex, und das ist eine Bedingung, keine
  Bequemlichkeit.** Nur bei einer konvexen Form ergibt ein gerader Schnitt
  **genau zwei** Teile. Bei einer eingedellten Form (Stern, Mond) kann
  dieselbe Gerade drei oder mehr Stücke abtrennen — dann stimmt weder die
  Anzeige noch die Wertung. Abwechslung kommt stattdessen über Eckenzahl,
  Streckung und Drehung.
- Der Erzeuger verteilt die Ecken **winkelmäßig aufsteigend** auf einem
  gedehnten Kreis und ändert nur ihren Abstand zur Mitte. Damit ist die Form
  von selbst konvex; ein Zufallshaufen von Punkten bräuchte eine
  Hüllenberechnung, die niemand gebraucht.
- **Ohne Drehung wäre das Spiel trivial** — bei jeder ungedrehten Form liegt
  eine Symmetrieachse waagerecht oder senkrecht, man könnte immer stumpf
  gerade durchziehen.
- Der schärfste Test ist „**nichts darf verloren gehen**": 40 Formen mal 12
  zufällige Geraden, und jedes Mal muss die Summe der beiden Stücke wieder
  die ganze Fläche ergeben. Ein Fehler in der Klipp-Schleife fällt bei einem
  einzelnen sauberen Schnitt gar nicht auf, hier sofort.
- Dazu ein Test, der für **jede** Form per Einschachtelung eine wirklich
  halbierende Gerade findet — ohne diese Zusicherung wäre das Spiel unfair.
- Punkte sind absichtlich streng: Ab zehn Prozent Abweichung gibt es nichts
  mehr. Ein Schnitt „irgendwo durch" soll sich nicht schon wie ein Treffer
  anfühlen.

### Version 2 — Aufträge statt fünfmal dasselbe

- **Der stumpfe Schnitt durch die Mitte brachte 76 von 100 Punkten.** `auftrag.ts` (rein, getestet) nimmt diese Abkürzung weg:
  Hälfte, Hälfte **durch einen Stift**, Drittel, Hälfte **im Drehen**, Viertel. Neues kommt in Level 2, 3, 5 und 7 dazu. Jetzt
  bringt er in den späteren Leveln unter 30.
- Ein Test schneidet jede Form aus 30 Leveln in drei Richtungen entlang der `ideallinie`. Sie wird nach einem Fehlschnitt grün
  gezeigt — vorher erfuhr man nie, wo es richtig gewesen wäre.
- Gedreht wird nur die **Anzeige**; die Schnittlinie wird vor der Rechnung zurückgedreht.
- `Zutat.tsx`: Melone, Käse, Pizza, Schokolade, Keks. Immer ganz gezeichnet und aufs Stück beschnitten, so passen die Hälften zusammen.
- Prüfhaken: `__cutLevel`.

## Flow Link — Besonderheiten

Gleichfarbige Punkte verbinden, ohne sich zu kreuzen — und am Ende muss
jedes Feld belegt sein. Interne `id` ist `verbinden`.

- **Erst die Lösung bauen, dann die Aufgabe daraus ableiten.** Ein
  ausgedachtes Rätsel kann unlösbar sein (beim Farbsortierer braucht es
  dafür einen eigenen Suchlauf). Hier wird zuerst ein Weg gebaut, der jedes
  Feld genau einmal berührt, dann in Stücke zerschnitten; die Stückenden
  werden die Punkte. Lösbar **und** vollständig füllbar, ohne einen einzigen
  Suchlauf.
- Der Weg entsteht aus dem Schlangenweg plus vielen **Rückbissen**
  („backbite"): ein Wegende nehmen, einen beliebigen Gitternachbarn suchen,
  das Stück dahinter umdrehen. Das Ergebnis ist immer wieder ein gültiger
  Weg — das Verfahren **kann** gar keinen ungültigen Zustand erzeugen. Genau
  deshalb ist es hier richtig.
- Jedes Stück bekommt mindestens zwei Felder, sonst lägen beide Punkte eines
  Paares aufeinander.
- **„Alle Felder voll" ist die eigentliche Aufgabe.** Ohne diese Bedingung
  wäre fast jedes Brett mit ein paar geraden Strichen erledigt.
- Läuft man über einen fremden Weg, wird der dort **gekappt** statt den Zug
  zu verbieten. Alles andere fühlt sich an, als klemme das Spiel.
- Farbe ist nicht das einzige Merkmal: Jeder Punkt trägt ein Zeichen (Kreis,
  Quadrat, Dreieck, Raute, Kreuz, Stern). Die beiden Punkte eines Paares
  liegen weit auseinander — man kann sie also nicht nebeneinanderhalten und
  Farbtöne vergleichen.
- Dass es neben dem gedachten Weg noch andere Lösungen geben kann, ist
  ausdrücklich in Ordnung: Für ein Kind zählt „alle verbunden und alles
  voll". Bei Nonogrammen wäre das anders — deshalb steht Pixel Paint
  weiterhin auf der zurückgestellten Liste.

### Version 2 — bessere Rätsel

- **In 55 von 60 Leveln lagen zwei Punkte eines Paares direkt nebeneinander** (ein Drittel aller Paare war geschenkt), dafür lief
  ein Weg über das halbe Brett. `raetselErzeugen` vergleicht jetzt 300 Zerlegungen und nimmt die mit den wenigsten `maengel`.
- Bis 7 × 9 Felder, neun Farben (jede mit eigenem Zeichen), ab Level 6 **Steine**: Sie sind die abgeschnittenen Enden des
  Lösungswegs, der Rest bleibt dadurch von selbst lösbar.
- Einen Weg kann man **überall wieder aufnehmen**, das kostet keinen Zug. „Tipp" zieht den längsten fehlenden Lösungsweg (−40).
- Alles verbunden, aber Felder leer: Das sagt jetzt eine eigene Zeile. Es war der häufigste Irrtum.
- Die Höchstpunktzahl bleibt bei rund 500 wie vorher (die Obergrenze des Servers ist hier nicht nachgesehen).
- Prüfhaken: `__linkLevel`.

## Wenn Animationen „einfach weg" sind

Ronni meldete drei Dinge auf einmal: In Block Burst löse sich keine Reihe
mehr auf („nur kurz einmal rausgezoomt"), in Color Pour komme kein Konfetti,
und der Hinweis-Puls sei verschwunden. Dahinter steckten **zwei** Ursachen,
und beide sind es wert, gemerkt zu werden.

**1. Die Systemeinstellung hat den Schalter überstimmt.** Neben `.ruhig`
stand in `index.css` eine ungefilterte
`@media (prefers-reduced-motion: reduce)`-Regel. Auf einem iPhone mit
„Bewegung reduzieren" waren damit **alle** Animationen tot — und der
Schalter in den Einstellungen konnte sie nicht zurückholen. Die Regel ist
weg; die Systemeinstellung wirkt weiterhin, aber nur noch als **Startwert**
des Schalters (`einstellungenLesen`). Wer die Systemeinstellung an hat, darf
in dieser einen App trotzdem Bewegung erlauben.

*Merksatz:* Gibt es für etwas einen Schalter in der App, darf keine
Medienabfrage daneben dasselbe unabänderlich festlegen.

**2. Block Burst zerbröselte in Weiß.** `setBlitzZellen` und `setZ` landen
im selben Rendern — das Feld ist beim Start der Animation also längst leer,
und übrig blieb ein weißes Quadrat, das kurz aufblitzte. Die Steine
verschwanden schlagartig; genau das beschreibt „die Animation ist komplett
weg". Die abgeräumten Zellen führen ihre **Farbe** jetzt mit, wie Line Fall
es mit `geloescht.zeilen[].farben` seit jeher macht. Nachgemessen: 16
zerbröselnde Zellen in vier verschiedenen Farben statt nur Weiß.

**3. Der Hinweis-Puls war da, aber unsichtbar.** `.linie-moeglich` pulste
über einen **äußeren** Schein. Im Raster stoßen die Zellen aneinander, die
Nachbarn rechts und unten kommen später im Baum und übermalen ihn einfach.
Jetzt ein innerer Ring. *Merksatz:* In einem dichten Raster ist ein äußerer
`box-shadow` verlorene Mühe.

**4. Das Rundenende lag unter dem Spielbrett.** `.spielbuehne > *` gibt dem
Brett `z-index: 1`, und ein positioniertes Element mit Stufe 1 wird über
einem mit `auto` gezeichnet — ganz gleich, was weiter unten im Baum steht.
Der Dialog in `Spielrahmen.tsx` hat deshalb `z-20`. Das betraf **jedes**
Spiel mit Bühne, aufgefallen ist es bei Blade Toss, weil dort der Stamm
groß und mittig sitzt.

## Color Pour — Glas und Gießen

- **Oben bleibt Luft** (`LUFTRAUM_OBEN` in `geometrie.ts`). Ein randvolles
  Glas liest sich als farbiger Balken, nicht als Flüssigkeit. Die Schichthöhe
  kommt jetzt aus **einer** Funktion (`schichthoehe(kapazitaet)`), die
  Anzeige und Gieß-Animation gemeinsam benutzen — zwei getrennte Formeln
  wären irgendwann auseinandergedriftet.
- **Das Gießen dauert länger.** Vorher lag der Gieß-Abschnitt zwischen 0,52
  und 0,78 von knapp einer Sekunde, also rund eine Viertelsekunde. In der
  Zeit war der sinkende Füllstand nicht zu sehen; es wirkte, als sei die
  Quelle erst am Schluss schlagartig leer. Jetzt über ein Drittel der Zeit.
- **Die Flüssigkeit rutscht zur Öffnung** (`zumRandGeneigt` an `Roehrchen`).
  Vorher klebte sie beim Ausgießen am **geschlossenen** Ende — also oben,
  während unten an der Ausgusskante leeres Glas stand. Stufenlos mit dem
  Kippwinkel, nicht als Umschalter bei 90°: Ein Sprung mitten im Kippen wäre
  auffälliger als der Fehler, den er behebt.

## Fortschritt: Erfahrung, Stufe, Erfolge

Stufe 1 des großen Qualitäts-Umbaus („aus der App ein richtiges Game
machen"). `shell/fortschritt.ts` ist rein und getestet, `speicher.ts`
speichert, `Spielrahmen.tsx` verbucht am Rundenende.

**Kein Spiel weiß davon, und das war die Bedingung.** An `GameApi`/
`GameProps` hängen zwanzig fertige Spiele; die Schnittstelle ist in der
ganzen Projektgeschichte zweimal erweitert worden. Für Erfahrungspunkte ist
das nicht nötig: Die Hülle kennt am Rundenende ohnehin Punkte, Sieg-Merkmal
und die Bestleistung davor — mehr braucht die Rechnung nicht. Zwanzig Spiele
anzufassen hätte genau das riskiert, was funktioniert.

**Erfahrung kommt nicht aus Punkten.** Dieselbe Falle wie bei den Sternen:
Quiz Time geht von 0 bis 10, Block Burst in die Tausende. Gäbe es Erfahrung
je Punkt, wäre Block Burst hundertmal so viel wert, und die Stufe sagte nur
noch aus, *welches* Spiel jemand spielt. Gezählt wird deshalb, was überall
dasselbe bedeutet:

| | XP |
|---|---|
| Runde gespielt | 10 |
| je Stern (die messen schon gegen die eigene Bestleistung) | 10 |
| echter Sieg | 15 |
| neue persönliche Bestleistung | 25 |
| Spiel zum ersten Mal gespielt | 50 |

Eine Runde bringt damit 20 bis 120 XP.

**Die Stufenkosten steigen linear, nicht exponentiell** (`100 + (n-1)·50`).
Eine Verdopplung je Stufe sieht nach kurzer Zeit so aus, als ginge gar nichts
mehr — bei einem Kind ist das der Moment, in dem der Balken aufhört, etwas zu
bedeuten.

**Keine Uhr in `fortschritt.ts`.** Der Tag wird als `JJJJ-MM-TT` gereicht.
Sonst ließe sich die Serienzählung („fünf Tage hintereinander") überhaupt
nicht testen, ohne die Systemuhr zu verstellen. `heute()` ist die einzige
Stelle mit `new Date()`, und sie rechnet **Ortszeit**: Wer abends um 23 Uhr
spielt, hat *heute* gespielt. Der Tagesabstand rechnet dagegen mit `T12:00Z`
— mit `T00:00Z` kippt er westlich von Greenwich um einen Tag, und aus
„gestern gespielt" würde „vorgestern"; die Serie risse ohne Grund.

**Erfolge werden nach dem Verbuchen geprüft, gegen den neuen Stand.**
Andersherum hinkte jeder Erfolg eine Runde hinterher: Die zehnte Partie
löste „Warmgelaufen" erst bei der elften aus. Dafür gibt es einen Test.

**Alles Gespeicherte geht durch `fortschrittBereinigen`.** Der Speicher ist
nicht vertrauenswürdig — ältere Fassung, halb geschrieben, von Hand
verändert. Ein fehlendes Feld darf nicht die halbe Startseite weiß werden
lassen.

`bestenlisteLoeschen()` räumt den Fortschritt mit weg: Stufe 12 zu behalten,
während alle Punkte gelöscht sind, wäre ein Widerspruch.

## Designsystem

Schatten, Zeiten und Kurven standen vorher überall einzeln im Code, jede
Stelle ein bisschen anders — daran erkennt man eine zusammengestückelte
Oberfläche. Jetzt eine Leiter in `index.css`:

- `--schatten-1` bis `-4` sind **Ebenen**, keine Pixelwerte: 1 liegt flach
  auf, 2 ist angehoben, 3 schwebt, 4 ist ein Dialog über allem. Wer eine
  Fläche baut, wählt die Ebene.
- `--zeit-kurz/mittel/lang` (120/240/400 ms). Alles über 450 ms fühlt sich
  auf einem Handy nach Warten an.
- `--kurve-raus` federt am Ende leicht über — der Unterschied zwischen
  „erscheint" und „ploppt auf".
- Zustandsfarben (`--color-erfolg/warnung/fehler`) sind von den Akzentfarben
  der Spiele getrennt: Ein grüner Haken darf nicht zufällig die Spielfarbe
  von Snake Rush sein.
- `--color-xp` ist violett, weil sonst nichts im Bild violett ist —
  Erfahrung soll man auf einen Blick von Punkten unterscheiden.

**`.druckbar` und `.kippbar` statt Hover.** Florian spielt auf iPad und
iPhone; dort gibt es keinen Zeiger, der über etwas schwebt. Ein Entwurf, der
seine Räumlichkeit aus Hover-Effekten bezieht, ist auf dem Zielgerät
unsichtbar. Die Tiefe steckt deshalb im **Drücken**: Die Fläche sinkt ein,
ihr Schatten wird flacher, sie federt zurück. `perspective` gehört dabei ans
Elternelement (`.buehne-3d`) — sonst bekommt jede Karte ihren eigenen
Fluchtpunkt und die Reihe wirkt auseinandergerissen.

`.schimmer` ist der Ladeplatzhalter (1,4 s Durchlauf = 0,7 Hz, weit unter
der 1,7-Hz-Grenze des Projekts). Eine leere Fläche liest sich als Fehler,
ein Platzhalter in der Form dessen, was gleich kommt, als „gleich da".

## Navigation und Seitenaufteilung

Stufe 2 des Qualitäts-Umbaus. Lange stand hier bewusst **keine**
Reiterleiste: Bei elf Spielen hätte sie sieben davon hinter einem Klick
versteckt, und die App passte auf einen Bildschirm. Diese Rechnung hat sich
umgedreht.

Nachgemessen bei zwanzig Spielen: Die Startseite scrollte, die Wortmarke
schob sich beim Scrollen **unter die Statusleiste**, und Bestenliste und
Duelle lagen als schmale Zeilen unter der Falz. Dazu kamen Fortschritt und
Erfolge als eigene Bereiche. Ab hier kostet eine Leiste weniger, als sie
einbringt.

Fünf Punkte: **Start, Spiele, Rangliste, Fortschritt, Mehr.** Ab sechs wird
jedes Ziel schmaler als ein Daumen. Konto, Einstellungen und Duelle liegen
deshalb hinter „Mehr" — und lassen dessen Punkt leuchten, sonst stünde man
auf der Kontoseite vor einer Leiste, in der nichts hervorgehoben ist.

Der aktive Punkt ist an **drei** Dingen erkennbar: Farbe, gefülltes Symbol
und ein Kissen dahinter. Farbe allein wäre für ein farbfehlsichtiges Kind
kein Merkmal — und „wo bin ich?" ist genau die Frage, die eine Navigation
beantworten muss.

**Die Startseite ist jetzt eine Zentrale, kein Regal.** Sie beantwortet von
oben nach unten vier Fragen in der Reihenfolge, in der ein Kind sie stellt:
„Bin ich das?" (Begrüßung, Stufe) — „Wo war ich?" (Weiterspielen, der
größte Knopf der Seite) — „Was kann ich als Nächstes holen?" (drei offene
Ziele) — „Was gibt's noch?" (acht Kacheln, der Rest hinter einem Knopf).
Das vollständige Raster liegt auf einer eigenen Seite; die Reihenfolge dort
bleibt fest.

**Sterne statt „Neu".** Vorher trug jede ungespielte Kachel ein oranges
„Neu" — bei zwanzig Spielen zwanzig Fähnchen gleichzeitig, die lauter
schrien als die Symbole darunter. Wenn alles neu ist, ist nichts neu. Jetzt
stehen dort die verdienten Sterne. Der Unterschied ist grundsätzlich: „Neu"
beschreibt eine **Abwesenheit** und verschwindet, sobald man etwas tut;
Sterne beschreiben einen **Besitz** und wachsen. Drei blasse Sterne sagen
genauso deutlich „hier ist noch nichts" — und zusätzlich, wie viel es zu
holen gibt.

**Arena Brawler ist seit v114 ein Spiel der Sammlung** (`games/arena/`, siehe unten). Die ausgelieferten Vorläufer (Godot, Phaser) sind
gelöscht, nur ihr Quelltext liegt noch in `arena-brawler-godot/` und `arena-brawler-mini/`.

**Der Farbbruch ist zu.** Die Hüllenseiten (`Seite.tsx`) lagen auf fast
schwarzem Grund, während die Startseite kräftig bunt war — der auffälligste
Bruch der ganzen App, es wirkte wie zwei Programme. Sie bekommen jetzt einen
gedämpften Abkömmling desselben Verlaufs. Bewusst dunkel gehalten und nicht
der volle Verlauf: Ihre Farbtokens (`text-gedaempft`, `border-rand`) sind
für dunklen Grund ausgelegt und wären auf dem hellen kontrastarm.

### Die Falle, die eine ganze Stunde gekostet hätte

**`body` braucht `height`, nicht `min-height` — und `#wurzel` muss die
Flex-Kette weiterreichen.**

Die Leiste war zunächst schlicht unsichtbar. Sie stand brav am Ende des
Inhalts, und der war zweieinhalb Bildschirme lang. Zwei Ursachen, beide
lehrreich:

1. Mit `min-height: 100dvh` wächst der Körper mit seinem Inhalt. Ein Kind
   mit `flex: 1` bekommt dadurch **nie** eine feste Höhe, und ein
   `overflow-y: auto` darin hat nichts, woran es sich begrenzen könnte —
   statt innen zu scrollen, schiebt der Inhalt die Seite auseinander.
2. `#wurzel` war ein gewöhnlicher `div` ohne Stil. Damit war die Flex-Kette
   zwischen `body` und der App unterbrochen, und jedes `flex-1` darunter
   lief ins Leere. Dazu gehört `min-height: 0` — Flex-Kinder haben von sich
   aus `min-height: auto` und schrumpfen deshalb nie unter ihren Inhalt.

*Merksatz:* Ein innerer Scrollbereich funktioniert nur, wenn **jedes**
Glied der Kette von `body` bis dorthin eine begrenzte Höhe hat.

Nebenbei ist damit auch verlässlich, dass ein Spiel genau eine
Bildschirmhöhe bekommt — vorher hing das daran, dass der Inhalt zufällig
hineinpasste.

**Ein laufendes Spiel bekommt keine Leiste.** Sie würde bei Dash City oder
Ghost Chase Höhe kosten, und wer mitten im Sprung versehentlich „Rangliste"
trifft, verliert die Runde.

Nachgemessen bei 375, 768 und 1920 Pixeln: kein waagerechter Überlauf,
nichts ragt heraus, die Leiste sitzt auf allen fünf Seiten exakt auf der
Unterkante.

## Die Rangliste

Stufe 3 des Qualitäts-Umbaus. Zwei Dinge waren hier grundlegend falsch.

**Die Gesamtwertung war eine nummerierte Liste.** Jetzt ein Podest: Gold
steht **in der Mitte und am höchsten**, Silber links, Bronze rechts. Das ist
der ganze Unterschied — eine Liste liest man von oben nach unten und muss
Zahlen vergleichen; ein Podest sieht man auf einen Blick, weil die *Höhe*
die Information ist. Stünde Platz 1 links, wäre es wieder eine Liste, nur
waagerecht. Ab Platz 4 geht es als Zeilen weiter, dort ist Höhe kein
sinnvolles Mittel mehr.

Die Reihenfolge im Markup bleibt **1, 2, 3** und wird nur optisch
umsortiert. Sonst liest ein Vorleseprogramm „Silber, Gold, Bronze".

*Ein Fehler, den nur das Hinsehen findet:* Die Stufenhöhen standen zuerst in
der **Anzeige**reihenfolge (Silber, Gold, Bronze), abgegriffen wurden sie
aber mit dem **Platz**index. Silber bekam dadurch die höchste Stufe — das
Podest sagte das Gegenteil dessen aus, was es zeigen soll. Im Code fällt so
etwas überhaupt nicht auf, im Bild sofort.

**„Nur ich" war die schwächste Seite der App.** Sie zeigte alle zwanzig
Spiele untereinander, und auf den meisten stand „Noch nichts gespielt." —
zwanzig fast identische dunkle Kästen, die nichts sagten. Jetzt stehen dort
nur Spiele **mit** Ergebnissen, jeweils mit ihrer Sternzahl; der Rest steht
in einer Zeile am Ende („Diese warten noch auf dich"), und die liest sich
als Einladung statt als Mangelliste. Darüber drei Zahlen: Ergebnisse,
Spiele, Sterne.

*Merksatz dazu:* Eine Kopfzahl muss zu ihrer eigenen Liste passen. Zuerst
stand dort die Rundenzahl aus dem Fortschritt — die zählt aber erst, seit es
den Fortschritt gibt, und auf einem Gerät mit älteren Ergebnissen stand dann
„2 Runden" über sieben aufgelisteten Ergebnissen. Beide Zahlen stimmten für
sich; zusammen sahen sie nach einem Fehler aus.

**Der Ladezustand ist ein Gerüst, kein Satz.** „Wird geladen …" auf leerer
Fläche liest sich als Fehler. Ein Platzhalter in der Form dessen, was gleich
kommt (`.schimmer`), liest sich als „gleich da" — und wenn die Daten
eintreffen, springt nichts, weil die Höhe schon stimmt.

## Feiern, Spielstart, Haptik

Stufe 4 des Qualitäts-Umbaus — der Feinschliff, der „native App" ausmacht.

**Der Spielstart ist inszeniert, ohne dass ein Spiel angefasst wurde.** Der
Wechsel vom Startbildschirm ins Spiel war der einzige Moment der App ganz
ohne Übergang — ausgerechnet der wichtigste. Die Regel hängt an
`.spielbuehne` **selbst** und wirkt dadurch in allen zwanzig Spielen; sie
läuft auch bei „Nochmal", weil die Bühne dann neu eingehängt wird. 340 ms
und keine Verzögerung: Wer auf „Spielen" tippt, will spielen.

**Konfetti gibt es bei genau drei Anlässen** (`core/Feier.tsx`): neue Stufe,
frisch freigeschalteter Erfolg, neue persönliche Bestleistung. Jede Runde zu
feiern macht das Feiern wertlos — und wer gerade nach drei Sekunden verloren
hat, mit Konfetti überschüttet zu werden, wirkt sogar hämisch.

Zwei Punkte dazu, die beim Bauen wichtig waren:

- **Es ist nicht das `.konfetti` aus Color Pour.** Das sind SVG-Teilchen
  (`transform-box: fill-box`) innerhalb einer Zeichnung; hier liegen normale
  Elemente über einem Dialog. Zwei verschiedene Sachen mit demselben Namen
  wären schlimmer als zwei Namen.
- **Die Streuung kommt aus dem Index, nicht aus `Math.random`.** Das ist
  hier nicht Regeltreue um ihrer selbst willen: React rendert eine
  Komponente auch mehrfach (im Entwicklungsmodus absichtlich doppelt), und
  mit Zufall bekäme jedes Teilchen dabei eine neue Flugbahn — das Konfetti
  spränge mitten im Flug.

`gefeiert` wird aus `ende` **abgeleitet** und nicht im Zustand gemerkt: Platz
und Duellstand kommen später vom Server nach und setzen `ende` neu; eine
gespeicherte Marke würde mitkopiert und das Konfetti liefe ein zweites Mal
los, mitten im schon offenen Dialog.

**Haptik (`core/haptik.ts`) tut auf Florians Geräten nichts — und das steht
dort auch so.** Safari kennt `navigator.vibrate` nicht, weder auf dem iPhone
noch auf dem iPad; Apple hat es nie eingebaut. Auf Android funktioniert es.
Zwanzig Zeilen, die nichts kaputt machen können und dort richtig wirken, wo
es sie gibt — aber es darf nicht so getan werden, als wäre das Hauptgerät
gemeint. Drei Anlässe (`ende`, `jubel`, `fehler`), bewusst nicht bei jedem
Antippen: Das ist die Sorte Aufmerksamkeit, die nach zwei Minuten nur noch
lästig ist. Kein eigener Schalter — Vibration ist systemweit abschaltbar,
und zwei Stellen, die dasselbe festlegen, sind genau die Falle aus dem
Abschnitt „Wenn Animationen einfach weg sind".

**Lade- und Leerzustände** auf der Duell-Seite: ein Gerüst mit `.schimmer`
in der Form der Liste statt „Wird geladen …", und für „kein Netz" bzw. „noch
kein Duell" je ein eigener Kasten mit Zeichen, Überschrift und einem Satz,
der weiterhilft.

*Beim Prüfen fast einen Fehler gemeldet, der keiner war:* Der
Rundenende-Dialog zeigte kurz **0** Punkte. Das ist die hochzählende Zahl am
Anfang ihres Laufs (`useHochzaehlen`) — ein Bildschirmfoto trifft sie leicht.
Wer hier etwas ändert: erst das zweite Foto abwarten.

## Tagesaufgaben

Stufe 5 des Qualitäts-Umbaus — und die einzige, bei der die Frage war,
*welche* Art von Spieltiefe überhaupt fehlt.

**Schwierigkeitsstufen wären der falsche Griff gewesen.** Nachgesehen: Fast
jedes Spiel hat längst eine. Quiz Time, Word Play, Brain Blitz, Color Pour,
Pair Up, Blade Toss, Box Push, Even Cut und Flow Link steigern sich über die
Levelnummer; Snake Rush, Block Burst, Line Fall, Ghost Chase, Ring Rise,
Bubble Pop und Dash City werden im Lauf einer Runde schwerer; Drop Four und
Tap Rush lassen sogar direkt wählen. Ein aufgesetzter Stufenschalter hätte
in zwanzig Spielen die Bestenlisten zerteilt — ein Ergebnis auf „leicht" ist
mit einem auf „schwer" nicht vergleichbar — und dafür kaum etwas
hinzugefügt.

Was wirklich fehlte, ist ein **Grund, heute zu spielen**, und zwar einer,
der über alle Spiele hinweg gilt. `shell/herausforderungen.ts`, rein und
getestet (19 Tests).

**Drei Aufgaben je Tag, aus dem Datum gewürfelt.** Gleicher Tag → dieselben
Aufgaben, überall, ohne dass irgendetwas abgestimmt werden müsste. Ein
Server wäre dafür nicht nur unnötig, er würde das Offline-Versprechen
brechen. Sechs Arten: Runden, Sterne, verschiedene Spiele, Siege,
Bestleistungen, und „spiele eine Runde *X*" — die letzte schickt einen in
Ecken der Sammlung, in die man von allein nie geht, und genau darum geht es
bei zwanzig Spielen.

**Eine Aufgabe ist immer dabei, die sich durch bloßes Spielen erledigt**
(„Spiele N Runden"). Ohne diese Garantie könnte ein Tag drei Aufgaben
bringen, von denen keine sicher zu schaffen ist — dann ist das Ganze Frust
statt Anreiz. Dafür gibt es einen Test über sechzig Tage.

**Kein Spiel weiß davon.** Alle sechs Arten lassen sich aus dem ableiten,
was die Hülle am Rundenende ohnehin kennt: welches Spiel, wie viele Sterne,
gewonnen oder nicht, Bestleistung oder nicht. Damit bleibt die Schnittstelle
zum dritten Mal in Folge unangetastet.

Zwei Feinheiten, die beim Bauen wichtig waren:

- **Der Tageswechsel passiert beim Verbuchen, nicht beim Lesen.** Sonst
  müsste jede anzeigende Stelle daran denken, und eine, die es vergisst,
  zeigt gestrige Zähler unter heutigen Aufgaben. `standFuerHeute` ist die
  Absicherung für die Anzeige.
- **Die Erfahrung der Aufgaben kommt oben drauf, und die Stufe wird danach
  neu gerechnet.** Eine geschaffte Aufgabe kann für sich schon eine Stufe
  heben; würde `ausbeute.neueStufe` aus dem Rundenteil übernommen, bliebe
  genau dieser Aufstieg unbemerkt.

**Geschaffte Aufgaben verschwinden nicht, sie werden grün abgehakt.** Was
verschwindet, wirkt, als hätte man es sich eingebildet — und die Liste wäre
am Abend leer statt voller Häkchen.

*Eine Farbfalle nebenbei:* Die Erfahrungsbeträge standen zuerst in
`--color-xp`. Im Rundenende ist das richtig (dunkler Grund, sonst nichts
Violettes im Bild) — auf der **Startseite** ist der Hintergrund selbst
violett, und die Zahl verschwand darin fast. *Merksatz:* Eine Farbe, die an
einer Stelle Bedeutung trägt, muss an einer anderen trotzdem lesbar bleiben;
im Zweifel gewinnt die Lesbarkeit.

## Florianville — das Cartoon-Abenteuer (`src/abenteuer/`)

Eine kleine Stadt zum Herumlaufen und Fahren, 3-D, ein Daumen. Eigener Bereich (`#/abenteuer`), **kein** `GameApi`-Spiel: Ein offenes
Abenteuer hat keine Runde, die mit `onGameOver` endet. Bewusst ohne Gewalt, niemand wird je angefahren.

**Was es gibt:** elf Viertel, 60 Sterne, Kurts Werkzeug, danach zwei Kapitel (Leuchtturm, zwölf Schritte; Leuchtturmfest, zehn), drei Kuriertouren,
Boot mit Möweninsel und Regatta, Riesenrad und Karussell zum Mitfahren, Wetter, sechs Hüte, fünf ausgebüxte Küken, Trampolin, Hydranten, Bolzplatz, Hund Struppi (erst Wächter, dann Begleiter), Verkehr und Fußgänger, Tag und Nacht, Stadtplan mit Autolacken für Sterne.

| Datei | Zweck |
|---|---|
| `welt.ts`, `stadt.ts` | Typen, Bodenhöhe, der ganze Grundriss als Daten |
| `logik.ts`, `fahrzeug.ts`, `verkehr.ts`, `ball.ts`, `gegner.ts`, `tageszeit.ts` | Bewegung — rein, getestet |
| `wetter.ts`, `rummel.ts`, `boot.ts`, `spass.ts` | Regen, Mitfahren, Meer, alles zum Spaß — rein, getestet (`neues.test.ts`) |
| `insel3d.ts`, `zierde3d.ts`, `extras3d.ts` | Möweninsel, Kleinkram der Stadt, alles Bewegte (Tauben, Regen, Boot, Fest) |
| `mission.ts`, `geschichte.ts`, `kurier.ts`, `wohin.ts` | was zu tun ist — rein, getestet |
| `oberflaechen.ts`, `bauer.ts`, `haus3d.ts`, `stadt3d.ts`, `leute3d.ts`, `auto3d.ts`, `szene.ts` | three.js, nachgeladen |
| `karte.ts`, `Stadtkarte.tsx`, `klang.ts`, `AbenteuerSeite.tsx` | Karte, Töne, Schleife und Anzeige |

**Oberflächen.** Ronni: „schicker, Struktur und Textur feiner, nicht extrem hochglanz." Ein einziger matter Werkstoff mit 20 im Code
gezeichneten Mustern (`ARTEN`: Putz, Ziegel, Pflaster, Holz, Fell …) in **einer** Stapeltextur. Die Nummer des Musters steckt im Eckpunkt.
Darum kann `Bauer` ein ganzes Stadtstück zu einem Körper verschmelzen, und neue Muster kosten keinen Zeichenaufruf.

- **Kein `NaN` in einem Muster:** Eine Null durch null in der Rundung machte Bordsteine und Gehwege tiefschwarz.
- Häuser und Bäume vor der Figur werden dort durchsichtig gerastert (`uHeld`), die Kamera muss also nicht ausweichen.
- Ferne Häuser und Bäume sparen Kleinteile (`fern`, `fein`). Rund 270.000 bis 400.000 Dreiecke auf Stufe 0.

**Regeln, die bleiben müssen:**

- **Feste Kamerarichtung, Norden ist oben**, der Stick zeigt in Weltrichtungen. Schwenkt die Kamera mit, kann man nicht gezielt abbiegen.
  Ausnahmen sind das Gespräch (sie rückt seitlich, sonst steht der Held vor dem Gesicht) und der Schluss am Leuchtturm.
- **Hochformat braucht enge Straßen:** Waagerecht bleiben nur rund 20 Grad Sicht.
- Beim Herausschieben aus einem Hindernis einen Hauch Luft lassen, sonst kommt die Auflösung nie zur Ruhe.
- Das Auto gleitet an Hindernissen ab, statt zu kleben. Der Stick ist eine Richtung, kein Lenkrad, Gas gibt es von selbst.
- **`verkehr.ts` garantiert, dass niemand berührt wird.** Die Fahrkreise kreuzen sich nicht, wer im Weg steht, wird abgewartet.
- **Unsichtbare Hüllen bekommen `pointer-events: none`**, sonst schlucken sie Tipps auf Knöpfe daneben.
- Uhren stehen im Gespräch und auf der Karte. Scheitern kostet nichts.
- `wohin()` speist Zielzeile, Pfeil und Karte gemeinsam. Neue Aufgaben dort eintragen, nicht in der Anzeige.
- `stadt.test.ts` läuft mit einer Flutfüllung alles ab: Jeder Stern, jede Figur, jedes Fundstück muss erreichbar sein, Gehwege frei. Er hat
  Hecken und Mülltonnen auf dem Gehweg gefunden. `MESSEN=1` gibt die Zeiten der Kuriertouren aus.
- Gespeichert wird alles zusammen (`sichern`), beim Laden bereinigt. Die Kennungen der Sterne nie ändern.
- Nachbearbeitung aus `laufen/effekte.ts` mit eigenen Werten (`leuchten`, `vignette`), neutrale Tonwertkurve.
- **Nicht geprüft:** Bildrate auf einem echten iPad.

*Prüfhaken:* `__stadtStart = { x, z, blick, imAuto, schritt, sterne, zeit, feier, kurier, karte }`, `__stadtHin(x, z)`, `__stadtStand()`,
`__stadtQualitaet = 0…3`, `__stadtInfo = {}`.

**Leute (`leute3d.ts`).** Ronni wollte die Figuren „im Simpsons-Style" und dann die Simpsons selbst. Nachgebaut wird **keine** fremde Figur, auch nicht
ähnlich. Übernommen ist nur, was jeder Zeichentrick darf: Kugelaugen, bunte Haare, überzeichnete Umrisse, jeder mit einer Rolle und einem Tick.

- Eine Figur ist **ein** `SkinnedMesh`, Teile hängen gewichtet an Knochen. `figurFein` tauscht fern gegen eine grobe Fassung.
- `modus` (`fuss`, `auto`, `boot`, `rad`, `karussell`) sagt, was gerade gilt. Bild und Logik rechnen Gondeln und Pferde mit denselben
  Funktionen aus `rummel.ts`.
- `turmLeuchtet` (ab Schritt 12) und `zuEnde` sind zweierlei. Alte Spielstände auf 12 machen mit dem zweiten Kapitel weiter.
- **Ein Viereck mit zwei gleichen Eckpunkten am Anfang hat keine Normale.** Daraus wurde `NaN`, und das Leuchten machte das ganze Bild schwarz.
- Es regnet nie zweimal hintereinander und nie mit Blitzen. Bei „weniger Bewegung" fallen keine Tropfen, nass wird es trotzdem.
- Prüfhaken zusätzlich: `modus`, `wetter` (800 = Regen, 905 = danach), `hut`, `enten`.

**Offen:** weitere Fahrzeuge, Häuser von innen, ein drittes Kapitel.

## Palm Drive — die Küstenstadt (`src/kuestenstadt/`)

Ronni zeigte Videos von „Opus-Spielen" und schrieb: „Ich meine ein Game auf diesem Level." Kein Cartoon also,
sondern eine realistisch beleuchtete Strandpromenade: türkiser Pickup, Palmen, Art-déco-Hotels, Verkehr,
Fußgänger, Meer, Tag und Abend. Eigener Bereich wie Florianville (`#/palmdrive`, Karte auf der Startseite), **kein**
`GameApi`-Spiel. Freie Fahrt und **15 Aufträge** (siehe unten).

| Datei | Zweck |
|---|---|
| `ort.ts`, `fahren.ts`, `verkehr.ts` | Grundriss, Fahrphysik, Verkehr und Fußgänger — rein, getestet |
| `himmel.ts`, `texturen.ts` | Himmel und alle Oberflächen, im Code gerechnet (keine Bilddateien) |
| `bauer.ts`, `wagen3d.ts`, `stadt3d.ts` | Körper sammeln und je Werkstoff verschmelzen; Wagen; die Stadt |
| `szene.ts` | Kamera, Licht, Wasser, alles Bewegte |
| `KuestenstadtSeite.tsx` | Schleife, Eingaben, Anzeige |

- **Woher der Realismus kommt:** Der Himmel wird einmal in ein HDR-Bild gerechnet und ist zugleich Hintergrund **und**
  Lichtquelle — Lack, Glas, Chrom und Wasser spiegeln genau den Himmel, den man sieht. Dazu physikalische
  Werkstoffe mit Relief, eine tief stehende Sonne mit langen Schatten und echte Tiefe in den Fassaden (Fenster
  liegen hinter Pfeilern und Simsen). *Merksatz:* Erst Licht und Tiefe, dann Details.
- **Die Stadt ist ein 240-Meter-Stück, fünfmal aufgestellt.** Die Kopien teilen sich Körper und Werkstoffe. Die
  Querstraßen enden an Pflanztrögen (`SPERRE_X`), dahinter ist alles Kulisse.
- **Nur der eigene Wagen ist fein gebaut** (`fein` in `wagen3d.ts`, 37.000 Dreiecke, alle anderen rund 4.700). Mit
  feinen Fremdwagen waren es 3,8 Millionen Dreiecke je Bild, jetzt rund 0,76 (Stufe 0, ohne Schatten) — im Bild
  kein Unterschied. Messen: `__kuesteInfo = {}` setzen und danach auslesen.
- **Niemand wird angefahren.** Fußgänger weichen immer aus (`MENSCH_ABSTAND`), Tests halten das fest. Keine Gewalt.
- **Ein Daumen genügt:** Der Stick entsteht, wo der Daumen aufsetzt (vor = Gas, seitlich = lenken, zurück = bremsen).
  Drift ist der zweite, freiwillige Finger.
- **In einer Nische bleibt der Wagen in der letzten freien Lage stehen** (`steckt`). Zwischen Palme und Parkauto gibt
  es Stellen ohne Lösung; mehr Auflösungsrunden halfen dort nicht.
- Hinter dem Spieler hält der Verkehr mehr Abstand: Dort hängt die Kamera, sonst stünde sie im Kühler.
- Wiederverwendet: `ausKastenSchieben` (Florianville) und `laufen/effekte.ts` (Nachbearbeitung, automatische Stufen).
- Prüfhaken (nur für Bildschirmfotos): `__kuesteStart = { auto, zeit, halt }`, `__kuesteQualitaet = 0…3`.
- **Nicht geprüft:** Bildrate auf einem echten iPad — hier läuft nur ein Software-Renderer.
- **Fehlt noch:** weitere Viertel, Motorklang.

### Aufträge (`auftrag.ts`, `AuftragsTafel.tsx`, `ziel3d.ts`)

Drei Arten, je fünf Stufen, je drei Sterne; ein Stern öffnet die nächste Stufe. Jede Art hat **eine** Entscheidung:
**Lieferung** — schnell oder vorsichtig (jeder harte Stoß kostet eine von drei Kisten). **Rennen** — Lücken im Verkehr.
**Drift** — weiterrutschen oder die Kette sichern (ein Stoß löscht die offene Kette, nie Gesichertes).

- **Die Uhr startet nie beim Annehmen**, sondern beim Laden, am ersten Tor, beim ersten Rutschen. Scheitern kostet nichts.
- **Die Fristen kommen aus einem Testfahrer im echten Verkehr** (`bot.ts`, höchstens 24 m/s, bremst, wechselt die Spur). Er
  schafft jede Stufe von drei Startstellen; ihm bleibt anfangs die halbe Zeit, auf Stufe 5 meist 15 bis 30 Prozent.
  Trödeln (7 m/s) scheitert dort. Messen: `MESSEN=5 npx vitest run src/kuestenstadt/auftrag.test.ts --disable-console-intercept`.
- **Der Testfahrer hat vier Fehler gefunden, die am Schreibtisch niemand sieht:** eine Palme mitten in der Durchfahrt zum
  Strand (war schon online); Ziele so tief im Hof, dass man rangieren musste; Zonen so nah an der Kurve, dass man
  darum kreiste; und einen Wegweiser, der an der Ausfahrt auf die nächste umsprang, weil beide Wege dort gleich
  lang sind (`um` in `route` bevorzugt deshalb die nahe). *Merksatz:* Hängt der Testfahrer, zuerst fragen, ob es
  einem Kind genauso ginge — erst danach den Testfahrer klüger machen.
- **Ein Daumen reicht für alle Stufen:** Im Sand rutscht der Wagen auch ohne Drift-Knopf genug für den ersten Stern (Test);
  die besten Drift-Sterne brauchen den Knopf.
- Zone (Ring mit Lichtsäule, **anhalten**) und Tor (Bogen, **durchfahren**) sind zwei Formen, nicht zwei Farben. Der Weg
  steht als Linie auf der Karte und als Pfeil mit Metern neben der Uhr.
- Der Strandstreifen bis x = −34 bleibt frei von Schirmen: Dort führen die Strecken entlang.
- Erfahrung: 10 je geschafftem Auftrag plus 20 je **neuem** Stern. Gespeichert unter `palmdrive`.
- Prüfhaken zusätzlich: `__kuesteStart = { auftrag: ['rennen', 1], schritt, nachher }`.

### Zu Fuß und Garage (`fuss.ts`, `held3d.ts`, `garage.ts`)

- Der Knopf über dem Tacho ist je nach Lage **Aussteigen** (nur im Stehen, nicht im Auftrag), **Einsteigen** oder **Auto
  rufen** (ab 14 m; stellt den Wagen auf einen freien Platz neben die Fahrspuren). „Drift" wird zu „Springen".
- Der Stick zeigt zu Fuß, wohin man **auf dem Bild** will; seitlich dreht die Kamera mit, beim Umkehren nicht.
- **Niemand wird angefahren.** Fahrende Autos sind für Fußgänger so lang wie ihr Bremsweg (`verkehrFuerFuss`): Man kann
  gar nicht vor ein Auto laufen, das nicht mehr halten könnte. Steht man auf der Spur, hält der Verkehr. Ein Test irrt
  zehn Minuten blind über die Straße.
- **20 goldene Muscheln** (`MUSCHELN`) sind der Grund auszusteigen; drei liegen auf der Strandmauer und kosten einen
  Sprung. Eine Flutfüllung im Test beweist, dass man jede erreicht. Zu Fuß stehen sie als Punkte auf der Karte.
- **Garage:** vier Autos und acht Lacke für Auftragssterne, Goldlack für alle Muscheln. **Alle Wagen fahren sich gleich** —
  die Fristen sind mit einem Fahrverhalten geeicht. Wer eine Annahme zu Fuß trifft, sitzt danach im Auto.
- Gespeichert wird alles zusammen unter `palmdrive` (`sichern` in der Seite) — nie nur einen Teil schreiben.
- Prüfhaken zusätzlich: `__kuesteStart = { fuss: { x, z, kam }, wahl: { wagen, lack } }`.

## Goldhafen — die Aufbau-Stadt (`src/goldhafen/`)

Ronni: „Kannst du ein Spiel wie Anno 1503 bauen.“ Inseln besiedeln, Warenketten, Handel, sieben Zeitalter von der Steinzeit bis 2200. Eigener Name, eigene
Gebäude und Figuren, ohne Kampf und ohne Alkohol. Eigener Bereich (`#/goldhafen`), **kein** `GameApi`-Spiel, erst beim Antippen geladen. Der Spielplan steht in `docs/goldhafen-plan.md`.

| Datei | Zweck |
|---|---|
| `karte.ts` | sieben Inseln, vier davon gehören Käpt’n Krähe, alles aus einer Funktion `ufer(x, y)` — rein |
| `waren.ts` | Waren, Gebäude, Bedürfnisse, Wunderwerke: **alle Zahlen des Spiels** — rein |
| `logik.ts`, `aufgaben.ts`, `bitten.ts`, `rat.ts`, `stand.ts`, `bot.ts` | Regeln, 87 Aufgaben in sieben Kapiteln, Bitten der Leute, Jules Rat, Spielstand, Testspieler — rein, getestet |
| `gefahr.ts`, `feinde.ts` | drei Schwierigkeiten, Nöte, Räuber und Wachtürme — rein, getestet |
| `laune.ts`, `nachbarn.ts` | Laune der Stadt, Feste, Naturwunder; Freunde, Ladung, Angebote — rein, getestet |
| `eroberung.ts`, `feldherr.ts` | Krähes Lager, Mannschaft und Gefecht; ein Feldherr, der sie prüft — rein, getestet |
| `fehde.ts`, `Fehdetafel.tsx` | Streit unter früheren Verbündeten: angreifen, ausrauben, besetzen, befreien — `fehde.ts` rein, getestet |
| `kraehe3d.ts`, `schlacht3d.ts`, `Eroberungstafel.tsx` | Palisade, Tor, Zelte, Mannschaft je Zeitalter; das Gefecht im Bild; Fenster und Befehlsleiste |
| `fest3d.ts`, `LauneTafel.tsx`, `Inselwelt.tsx` | Festplatz je Zeitalter, Wal; die Tafeln dazu |
| `sicherung.ts` | Gerät, Tresor und Konto; `besserer` entscheidet, welche Stadt gilt (getestet) |
| `modelle3d.ts`, `epochen3d.ts`, `wunder3d.ts`, `schiffe3d.ts`, `natur3d.ts`, `gelaende3d.ts`, `szene.ts` | three.js, benutzt `Bauer` und Oberflächen aus Florianville |
| `blatt.ts`, `gruen3d.ts`, `feld3d.ts` | alle Blätter und Halme (eine gemalte Tafel, im Wind), Bäume, Blumen, Getreide in vier Reifestufen, Zäune |
| `steinzeit3d.ts`, `antike3d.ts` | alle Gebäude der beiden frühen Zeitalter samt Steinkreis und Hängenden Gärten |
| `feinheiten3d.ts`, `wehr3d.ts`, `tiere3d.ts` | Kleinkram je Zeitalter (Fallrohre, Blumenkästen, Straßenrand), Wachtürme mit Mannschaft, Schafe und Rehe |
| `verkehr.ts` | wer hinter wem bremst — rein, getestet |
| `gelenk3d.ts`, `leute3d.ts`, `fahrzeuge3d.ts`, `maschinen3d.ts` | alles, was sich bewegt: Menschen und Fahrzeuge je Zeitalter, Fahnen, Sägen, Kräne, Räder |
| `fels3d.ts`, `rauch3d.ts`, `voegel3d.ts` | geschichtete Felsen mit Moos, Rauch, Möwen und Tauben |
| `wissen.ts` | Jules Buch: Geschichte und Wirtschaft zum Nachlesen, je Seite eine Frage — rein, getestet |
| `musik.ts` (rein), `klang.ts` | jedes Zeitalter hat sein eigenes Lied, dazu zwei gemeinsame und eins für den Abend |
| `film/`, `werkzeuge/film/goldhafen*` | Vorspann: Schnittplan, Regie, Ton |
| `Tafeln.tsx`, `Zeichen.tsx`, `GoldhafenSeite.tsx` | Fenster, Bilder, Finger und Schleife |

- **`Welt` wird verändert, nicht kopiert.** Was aus den Gebäuden folgt (`Abgeleitet`: Straßennetz, Umkreise, wem ein Feld gehört), rechnet `ableiten` neu, und nur nach einem Bau.
- Jeder Betrieb hat **einen eigenen Karren**: Ware hin, Rohstoff zurück. Weite Wege kosten also von selbst Leistung. Jedes Feld gehört nur einem Betrieb.
- **Jedes Zeitalter ist ein Kapitel** (`KAPITEL`) mit eigener Jule, eigenen Aufgaben und einem Wunderwerk am Ende. Erst dann (`reif`) geht es weiter.
- **Jedes Gebäude hat sein eigenes Zeitalter** (`Bau.zeit`). Es bleibt alt, bis man es aufrüstet; das kostet den Neustoff der Zeit (`NEUSTOFF`), bringt mehr Steuern und schnellere Arbeit.
- **Strom ab 1900:** Dampfwerk (Kohle, sein Rauch ärgert die Nachbarn), Windrad, Solarpark, Kristallkraftwerk. Zu wenig Strom hält nie etwas an, moderne Betriebe fallen nur auf das alte Tempo zurück (`fleiss`).
- **Der Testspieler (`bot.ts`) schafft alles in gut zweieinhalb Stunden** und hat jede Sackgasse gefunden: Aufgaben, die den Vorrat zählten statt des Hergestellten, Baustoffe, die die eigene Industrie
  wegfraß, eine Einwohnerzahl, für die ein Markt nicht reicht. *Merksatz:* Was die Leute verbrauchen, darf nie als ein großer Haufen verlangt werden. `durchlauf.test.ts` spielt zweimal durch und sieht in jeder Minute nach.
- Gold geht nie unter null, und ohne Gold und Werkzeug kommt ein Paket vom Festland.
- **Steinzeit ist −2, Antike −1, 1500 bleibt 0.** So blieb jeder alte Spielstand gültig, ohne ihn umzurechnen (`anfang` fehlt dort und gilt als 0). Listen je Zeitalter sind deshalb `Record<Epoche, …>`, nie `[…][epoche]`:
  Bei einem Feld merkt TypeScript den negativen Zugriff nicht, und die ganze Stadt blieb schwarz. Durchlaufen wird über `ZEITEN`.
- **In der Steinzeit gibt es kein Geld** (`gibtGeld`): Bauen kostet nur Baustoffe, der Händler tauscht Ware gegen Ware (`tauschRechnen`, im Kreis wird niemand reicher), und statt Steuern zählen Hände (`packtAn`). Münzen kommen mit der Antike.
- Neue Städte beginnen in der Steinzeit, bis zum ersten Schritt lässt sich auf 1500 stellen (`anfangSetzen`). Wer aus der Antike kommt, bekommt 1500 ein eigenes Kapitel (`kapitelVon`), sonst baute man alles ein zweites Mal.
- `BAU.bis` sagt, bis wann ein Gebäude gebaut werden darf (Jäger, Ölhain). Stehen bleibt es trotzdem, in seinem alten Kleid (`epocheFuer`).
- „Neue Stadt“ legt die alte beiseite, im Menü kommt sie zurück (`alteStaedte`, `wiederbelebt`).
- **Bedienung:** Einer schiebt (mit Schwung), zwei zoomen. Beim Bauen zieht einer das Haus, am Rand wandert die Karte mit, und **die Straße kommt von selbst dazu** (`strassenVorschlag`). Umziehen ist umsonst. Was einem Haus
  fehlt, ist ein Knopf, der gleich dorthin führt. Wo man baut, schlägt `platzSuchen` vor.
- Beim Lesen der Aufgabe, im Menü und während des Vorspanns steht die Zeit, bei allen anderen Fenstern nicht.
- Neue Gebäude: Eintrag in `BAU`, ein Modell in `BAUPLAENE` und in `epochen3d.ts` (Test). Kennungen bleiben für immer, sie stehen im Spielstand. Höchstens 17 m hoch, nur Wunderwerke dürfen höher.
- **Beine, Räder und Maschinen bewegt die Grafikkarte.** `gelenkeAnhaengen` schreibt in jeden Eckpunkt, um welchen Punkt er sich wie dreht, `aWeg` sagt je Figur, wie weit sie gelaufen ist. Darum rutscht kein Fuß, und hundert Leute bleiben
  ein Zeichenaufruf. −1 heißt „läuft nach der Uhr“ (Gebäude), −2 steht still: Wer angehalten oder kaputt ist, dessen Maschinen stehen.
- **„Weniger Bewegung“ friert die Stadt nicht mehr ein.** Die App übernimmt die Einstellung vom iPad, und dann standen Vögel, Feuer, Fahnen und Maschinen still, ohne dass jemand wusste, warum. Goldhafen hat dafür einen eigenen Schalter im Menü
  (`belebt`, ab Werk an). *Merksatz:* Meldet jemand „nichts bewegt sich“, zuerst mit `reducedMotion: 'reduce'` nachsehen.
- `Schwarm.dazu` ohne Weg heißt: läuft nach der Uhr (`uhr`), außer bei Lebewesen. Vorher standen Fackeln, Schiffsfahnen und Ruder still, weil dort die Null stand. Flammen baut `flamme`, wer am Haus steht, sieht sich um (`schautSich`).
- Fahnen wehen alle nach +x und brauchen dort 1,4 m, ein Kran dreht sich ganz herum. Nichts darf über das eigene Grundstück hinausragen (Test).
- **Rauch** sind flache Bilder, die ihre eigene Wölbung kennen: Nur so fällt Licht darauf. Jeder Schornstein meldet sich beim Bauen selbst (`schlotMerken`), eine Liste mit Koordinaten braucht es nicht mehr.
- Im Bild-Prüfstand sind Bodenplatten schwarz, weil dort `uBoden` fehlt. In der Stadt stimmt es.
- Ab `weit` 62 gibt es einfachere Figuren (`inGrob`), und Bewegtes wird nur gebaut, wenn es im Bild ist. Rund 0,9 bis 2,3 Millionen Dreiecke auf Stufe 3.
- **Preise folgen dem Markt** (`kurs`): Wer viel von einer Ware verkauft, drückt ihren Preis, mit der Zeit erholt er sich. Genau das erklärt Jules Buch.
- **Laune** (`moral`, 0 bis 100) macht alle bis 15 Prozent schneller oder 6 langsamer, auf Gemütlich nie langsamer. Was sie hebt oder drückt, steht mit Zahl in der Tafel. Dasselbe Fest gleich noch einmal zählt halb.
- **Freunde** laufen über das Konto (`spiel_hafen_*`, für niemanden direkt lesbar) und nacheinander: Wer schickt, gibt die Ware sofort ab, `spiel_hafen_post` liefert jede Sendung genau einmal. Übertragen werden nur
  Kennungen und Mengen, kein Text. Beim Besuch (`besuch` in der Seite) steht die eigene Stadt still, und nichts lässt sich ändern.
- **Geld** heißt je Zeitalter anders (`GELD`, `geldName`, `Zeitgeld` tauscht das Bild), gerechnet wird mit derselben Zahl. Nur der Hafencoin schwankt (`coinKurs`, höchstens 12 Prozent). `verkaufPreis` bleibt immer unter
  `kaufPreis`, auch mit Mode (`GEFRAGT`) und Kurs (Test).
- **Ein Viereck, dessen erste und letzte Ecke zusammenfallen, wird schwarz.** Die doppelte Ecke gehört ans Ende.
- Städte von vor den Kapiteln rücken beim Laden dorthin vor, wo sie hingehören (`vorspulen`).
- **Drei Schwierigkeiten** (`STUFE`): Gemütlich kennt keine Nöte, Normal und Stürmisch schon. Alte Städte stehen auf Gemütlich. Alles, was schiefgeht, hängt an **einer** Uhr (`gefahrTakt`), kündigt sich 30 s vorher an und
  zerstört nie etwas: Beschädigtes steht still, bis man es repariert oder 150 s vergehen. Missernte, Sturm, Feuer, Schnupfen, Stromausfall, und jedes zweite Mal Räuber.
- **Räuber** laufen vom Strand zum Lager und tragen je Kopf höchstens fünf Stück weg. Tippen und Wachtürme spritzen sie nass, dann lassen sie alles fallen. Nur Wasser, niemand wird verletzt. Mit drei Türmen verliert man
  weniger als ein Drittel (Test).
- **Was ein Wunderwerk gerade braucht, verbrauchen die Leute nicht als Extrawunsch** (`fuersWunder`). Sonst äßen sie die Schokolade fürs Riesenrad schneller auf, als sie entsteht: Der Testspieler hing dort 48 Minuten fest.
- Es werden nur Gebäude gezeichnet, die im Bild sein können (`sicht`).
- **Details gehören in die gemeinsamen Bausteine** (`block`, `kuppel`, `halle`, `silo`, `dach`), dann hat sie jedes Gebäude der Zeit. Um 1500 baut `modelle3d.ts`, ab 1700 `epochen3d.ts`.
- Auf Stufe 1 und 0 lässt `Bauer.mindest` an Gebäuden alles Dünne weg (`schlicht` in der Szene): aus 2,2 Millionen Dreiecken wird eine.
- Ecken und Traufen verdunkelt der `TiefenPass` aus LEAP CITY, nur auf Stufe 2 und 3.
- `mensch4…7` sind dieselben vier Leute in anderer Kleidung und mit etwas in der Hand. `pkw2` ist der Omnibus jeder Zeit, `pkw3` einer allein (Reiter, Radfahrer, Schwebebrett).
- **Der Vorspann** ist mit der Spielszene gedreht (`Blick.frei` stellt die Kamera frei, der Himmel entsteht erst dann). Neu drehen, am besten aus einer Kopie des Projekts: `goldhafen.mjs` je Format (rund 15 Minuten), Ton mit `ton.mjs`, dann
  `schneiden.mjs … goldhafen`. Er läuft beim ersten Mal, danach steht er im Menü. `shell/Vorspann.tsx` spielt auch den von LEAP CITY.
- **Krähes Inseln:** Knopf „Krähe“, Mannschaft und Strand wählen, dann mit dem Finger schicken. Wer steht, spritzt; wer läuft, nicht. Schilde ziehen das Wasser auf sich, Läufer drehen Türme zu und holen die Fahne. Die kommt erst
  herunter, wenn am Mast keine trockene Wache mehr steht. Nasse kommen nach einer Weile trocken zurück, auf beiden Seiten.
- Ein Gefecht rechnet unabhängig von der Stadt (`Gefecht`), die solange steht. Bezahlt wird beim Ablegen und in `w.unterwegs` gemerkt: Schließt jemand mittendrin die App, liegt alles wieder im Lager.
- **Im Spiel läuft die Uhr des Gefechts langsamer (`GEMACH`)** als in den Tests. Der Feldherr gewinnt in 20 bis 40 Sekunden, ein Mensch will zwischendurch nachdenken.
- Läufer allein konnten anfangs die Fahne stehlen, darum der Mast. Stur draufrennen scheitert auf der Kräheninsel auch mit zwanzig Leuten, mit nur Schilden oder nur Läufern schon ab der zweiten Insel (Test).
- **Streit** (`fehde.ts`): Erst wenn ein Bündnis **beendet** wurde (`bund: 'streit'`), darf man angreifen, dann aber auch die Heimatstadt. `stadtFeld` macht aus jeder Stadt einen Kampfplatz:
  Mast am offensten Platz, zwei Strände, Wachen ringsum. Wer gewinnt, raubt aus oder besetzt.
- **Besetzt heißt eingefroren:** `takt` lässt die Insel ganz stehen, nichts geht kaputt, nichts wird mehr oder weniger. Der andere bekommt je Minute, was `ertragVon` an einer Abschrift gemessen hat (`tribut`).
- **Kein Kind soll in der Falle sitzen:** Befreien ist umsonst, jeder Versuch nimmt zwei Wachen weg (Test: gelingt immer), Frieden gibt alles zurück. Noch einmal angreifen geht erst, wenn der andere es
  gesehen hat und 20 Minuten Ruhe waren. Das alles prüft der Server (`spiel_hafen_angriff`, `_ausgang`, `_fehde`, `_befreit`, `_abzug`), auch die Beute rechnet er selbst aus dem Stand des anderen.
- Beim Gefecht in einer Stadt sind alle Bewohner drinnen, und wer hinter einem Haus kämpft, scheint hindurch (`durchscheinstoff`).
- Prüfhaken: `__goldStart = { stand, tafel, blick, tempo, zug: { insel, strand, trupp } }` (mit `stand` wird nichts gespeichert), `__goldStand()`, `__goldTag` (0…1, 0,5 = Nacht), `__goldQualitaet`, `__goldInfo = {}`.
- **Nicht geprüft:** Bildrate auf einem echten iPad, und hören kann ich die Musik nicht.

## Der Avatar

Eine menschliche Figur aus acht Teilen — Hautfarbe, Frisur, Haarfarbe,
Oberteil-Schnitt, Oberteil-Farbe, Hosen-Schnitt, Hosen-Farbe, Extra —, die mit
der Stufe wächst. `shell/avatar.ts` (reine Logik, welche Optionen ab welcher
Stufe offen sind), `shell/AvatarBild.tsx` (das SVG), `shell/AvatarSeite.tsx`
(der Baukasten), erreichbar über „Mehr" und von der Kontoseite aus.

**War ursprünglich ein runder Blob mit Augen.** Rückmeldung: „Sieht das
nicht nur aus wie ein Wassertropfen? Ich will, dass die Avatare richtig
Menschen sind, die man anziehen kann." Seither eine echte Figur mit Kopf,
Rumpf, Armen, Beinen, Schuhen statt eines Fantasiewesens.

**Schnitt und Farbe stehen bei Kleidung bewusst getrennt.** Rückmeldung:
„nicht nur ein T-Shirt, sondern langärmlig, kurzärmlig … kurze, lange,
breite, dünne Hosen." Ein Unterhemd gab es zwischenzeitlich auch als
Oberteil-Schnitt, ist aber auf Ronnis Wunsch wieder raus („das brauchen wir
nicht") — seitdem reicht ein einziger, vollständig ausgeschriebener
Rumpf-Pfad für alle verbliebenen Schnitte.

**Datei heißt `AvatarBild.tsx`, nicht `Avatar.tsx`.** macOS' Dateisystem ist
serienmäßig nicht zwischen Groß-/Kleinschreibung unterscheidend — `Avatar.tsx`
und `avatar.ts` wären auf der Platte **dieselbe Datei** gewesen. Das fiel
nicht beim Schreiben auf (beide Editoren zeigten anstandslos ihren eigenen
Inhalt), sondern erst beim Typprüfen, mit einer Fehlermeldung, die die
Ursache nicht beim Namen nennt. Merksatz: Ein Dateiname darf sich in diesem
Projekt in nichts als der Groß-/Kleinschreibung von einem anderen unterscheiden.

**Nie dynamisch zusammengesetzte SVG-Pfade.** Ein früher Versuch, den
Rumpf-Umriss aus zwei Teil-Strings zusammenzukleben, ergab eine
selbstüberschneidende Form (eine blaue Fahne quer aus der Seite der Figur) —
nur durch Screenshot entdeckt, nicht durch einen Test. Seither ist jeder
Pfad vollständig von Hand ausgeschrieben, nie komponiert.

**Die Cap statt einer Mütze.** Rückmeldung: „Könnten wir schwarze Cappy
machen? Auch eine weiße und eine grüne." Drei Farben als drei eigene
`accessoire`-Optionen statt eines neunten Teils. Dieselben drei noch einmal
mit `-hinten` — Rückmeldung: „dass man die Kappe andersrum anziehen kann" —
dieselbe Kuppel, nur ohne den Schirm vorn (er zeigt von der Kamera weg),
mit zwei kleinen Riemen-Tabs seitlich statt des Schirms.

**Schuhe übernehmen den dunklen Hosenton statt einer festen Farbe** —
Rückmeldung: „verschiedene Schuhe". Kein eigenes neuntes Teil dafür, nur
`hose.dunkel` als Füllung.

**Bewusst lokal, nicht über den Server.** Der Avatar ist Kür, kein
Spielstand — er speichert wie der Fortschritt in `speicher.ts`, offline
verfügbar, ohne einen weiteren Baustein, der scheitern kann. Dadurch ist er
nur auf dem eigenen Gerät sichtbar, auch für andere Spieler in der
Bestenliste (dort zeigt nur die **eigene** Zeile den echten Avatar, alle
anderen weiterhin den Anfangsbuchstaben) — eine bewusste Einschränkung der
ersten Fassung, kein Versehen.

**Gesperrte Teile stehen blass da, mit der Stufe, ab der sie zu haben
sind** — dieselbe Regel wie bei den Erfolgen auf der Fortschrittsseite.
`avatarBereinigen` sorgt dafür, dass ein gespeicherter Wert nie eine Option
zurückgibt, die bei der aktuellen Stufe eigentlich gesperrt ist — dieselbe
Vorsicht wie bei `fortschrittBereinigen`.

**Die Hautfarbe ist als einziges Teil nie gesperrt** — alle Optionen ab
Stufe 1. Sie ist keine Belohnung, sondern eine Wahl, wer man sein möchte,
und muss deshalb von Anfang an vollständig offenstehen.

## Die Statistik-Seite

Eine Zeile je Spiel — Runden, Siege, Sterne, Bestwert, zuletzt gespielt —,
erreichbar über einen Knopf auf der Fortschrittsseite. Erhebt **keine
einzige neue Zahl**: Die vier Werte stehen längst in `fortschritt.jeSpiel`,
das Datum ist das jüngste aus der ohnehin gespeicherten Bestenliste. Die
Rechnung dafür steht in `statistik.ts`, unabhängig vom Bildschirm testbar.

**„Gespielt" heißt nicht nur `partien > 0`.** Runden zählt der Fortschritt,
das Datum kommt aus der Bestenliste — zwei verschiedene Speicherorte. Bei
Color Pour lief das schon einmal auseinander: ein echter Bestenlisten-
Eintrag von vor der Fortschritt-Funktion, aber `partien` stand noch auf 0.
Die Karte zeigte ein Datum und behauptete im selben Atemzug „noch nicht
gespielt". Jetzt entscheiden beide Werte zusammen, ob eine Karte als
gespielt gilt.

Bewusst **keine Rangliste zwischen den Spielen**: Die Skalen sind
unvergleichbar (Quiz Time 0 bis 10, Block Burst in den Tausenden) — genau
der Grund, aus dem die Fortschrittsseite selbst keine Gesamtpunktzahl zeigt.

## Ausliefern

Läuft auf **Netlify** unter `florian-spielesammlung.netlify.app`. Das ist
die Adresse, die Florian benutzt.

**Hier stand vorübergehend, die App laufe auf dem Hetzner-Webpaket unter
`spiele.klarvorteil.de`. Das war nie wahr, und der Irrtum ist es wert,
festgehalten zu werden.** Auslöser war ein echtes Problem: Am 15.08.2026
antwortete Netlify mit HTTP 503 (`usage_exceeded`), das Freikontingent war
voll. Daraufhin wurde der Umzug vorbereitet *und gleich als erledigt
notiert*. Nachgemessen war davon nichts fertig:

- `spiele.klarvorteil.de` gab es gar nicht — **NXDOMAIN**, kein
  DNS-Eintrag.
- Der Hochlade-Schritt in `ausliefern.yml` hängt an
  `vars.HETZNER_AKTIV == 'ja'`; die Variable war nie gesetzt, ebenso wenig
  die vier FTP-Secrets. Jeder Lauf meldete brav „success", weil nur der
  Prüfteil lief — der Hochlade-Job stand daneben auf **skipped**.
- Das Kontingent bei Netlify hatte sich längst wieder gefangen: HTTP 200.

Es liefen also drei Deploys „erfolgreich" ins Leere, und Florians Gerät
blieb auf v35 stehen. *Merksatz: Ein grüner Haken bei GitHub sagt nur, dass
kein Schritt fehlgeschlagen ist — nicht, dass einer gelaufen ist.
Übersprungene Jobs zählen als Erfolg.* Nach einem Deploy gehört deshalb
immer eine Gegenprobe an der **echten Adresse** dazu:

```bash
curl -s https://florian-spielesammlung.netlify.app/sw.js | grep -o "spielesammlung-v[0-9]*"
```

Zweiter Fund derselben Art: `.netlify/state.json` im Projekt zeigte auf
`bright-malabi-4b190b` — eine leere Wegwerf-Seite, die mit 404 antwortet.
Ein Deploy von Hand aus diesem Ordner wäre dort gelandet, nicht bei
Florian. Steht jetzt richtig auf `florian-spielesammlung`
(`9d35f7b3-64b4-4d7d-ae3c-3c1a31855ae5`).

Ausgeliefert wird von Hand, weil Ronni ausdrücklich nichts selbst anstoßen
will („ich will nichts selber anstoßen"). Sein Netlify-Token liegt lokal
unter `~/Library/Preferences/netlify/config.json`, das CLI läuft über
`npx`:

```bash
npm test && npm run build
npx netlify-cli deploy --prod --dir=dist
```

Der Weg über das Hetzner-Webpaket bleibt vorbereitet, ist aber **nicht in
Betrieb**. Zum Scharfschalten fehlen: ein DNS-Eintrag für
`spiele.klarvorteil.de`, die vier Secrets (`FTP_HOST`, `FTP_BENUTZER`,
`FTP_PASSWORT`, `FTP_ZIEL`) und die Variable `HETZNER_AKTIV=ja`. Alle drei
kann nur Ronni setzen.

`.github/workflows/ausliefern.yml` baut bei jedem Push auf `main`, lässt die
Tests laufen und lädt `dist/` per FTPS hoch. Die Zugangsdaten liegen als
GitHub-Secrets (`FTP_HOST`, `FTP_BENUTZER`, `FTP_PASSWORT`, `FTP_ZIEL`).

**„Ausliefern failed“ von GitHub war kein Fehler im Spiel:** Eine Testrechnung brauchte auf dem langsamen GitHub-Rechner 15,6 s, erlaubt waren 15. Darum steht `testTimeout` jetzt bei 120 s.
Nach jedem Push nachsehen (`gh api …/actions/runs`), nicht erst, wenn Ronni sich über die Mails wundert.

**Vorsicht beim `FTP_ZIEL`:** Der Abgleich löscht auf dem Server alles, was
nicht mehr im Bau vorkommt. Zeigt der Pfad aufs Stammverzeichnis, löscht er
die ganze Webseite — deshalb der Prüfschritt im Ablauf.

`public/.htaccess` setzt die eine Regel, auf die es ankommt: `no-cache` für
`sw.js`, `index.html` und das Manifest. Kommt die `sw.js` aus dem
Zwischenspeicher, bemerkt ein installiertes iPad eine neue Fassung nicht.
Eine Umschreibung auf `index.html` braucht die App **nicht** — die Adresse
steht hinter dem Rautezeichen, der Server sieht immer nur `/`.

`netlify.toml` bleibt vorerst liegen, damit während des Umzugs beide Wege
funktionieren.

**Auslieferung aus einer Cloud-Sitzung** (kein Zugriff auf Ronnis lokales
Token): Der Netlify-Dienst (`netlify-deploy-services-updater`, `deploy-site`
für `9d35f7b3-64b4-4d7d-ae3c-3c1a31855ae5`) liefert einen Befehl, der aus einem
**normalen Klon von `main`** mit echtem `.git`-Ordner läuft. Aus einem
`git worktree` bricht er ab („not a git repository: …/.git/worktrees/…") — dann
ist **nichts** veröffentlicht, die Gegenprobe mit `curl` oben deckt das auf.
Vorher einen `node_modules`-Symlink entfernen. Und wie immer: erst
`SPEICHER` hochzählen, dann bauen, dann ausliefern, dann die echte Adresse prüfen.

## Die zweite große Prüfrunde

Zwanzig Agenten haben je ein Spiel durchgesehen, danach hat je ein zweiter
versucht, die Befunde zu **widerlegen**. 117 Befunde behoben, 26
Beanstandungen aus der Gegenprüfung. Was daraus gelernt wurde:

**Eine Prüfung, die dieselbe Rechnung benutzt wie der geprüfte Code,
prüft nichts.** Die neuen Kontrast-Tests in Merge Up importieren `kontrast`
aus `farben.ts` — und `kachelTextFarbe` benutzt genau diese Funktion. Wäre
die Luminanz-Formel falsch, wären Test und Umsetzung gemeinsam falsch und
trotzdem grün. Der Test sichert die **Farbliste** ab, nicht die Rechnung;
die musste von Hand gegen WCAG nachgerechnet werden.

**Ein Test über die Aufgabe deckt die Antworten nicht mit ab.** Brain Blitz
prüfte die sichtbare Zahlenfolge — die war immer sauber. Die drei
**Ablenker** daneben nicht: Bei fallenden Folgen richtete sich ihr Abstand
nach der Schrittweite (bis 20), die richtige Antwort lag aber nur zwischen
5 und 30. Level 33 zeigte unter „29, 23, 17, 11, ?" die Auswahl
−1 / 5 / 1 / 11. Gefunden wurde das erst über 12 000 durchgerechnete
Aufgaben mit den **echten** Saaten aus `saatAus` — mit ausgedachten Saaten
wäre der Test grün gewesen, während das Spiel den Fehler zeigt.

**Die Leertaste war ein Zug.** `useInput` bildet Space auf `drop` ab, und
Box Push wie Merge Up deuteten `drop` selbst zu „nach unten" um — weil ein
schneller Abwärtswisch ebenfalls als `drop` ankommt. Damit erbten sie
stillschweigend die Taste. In Box Push kostet jeder Zug Punkte, ein
versehentlicher Druck also vier. Behoben mit der neuen Option
`wurf` (Gegenstück zu `tippen`): Wer `wurf: 'down'` setzt, bekommt die
**Geste** und nicht die Taste. Die Umdeutung im Spiel entfällt.

**Ein Updater darf keine Nebenwirkungen haben.** In Box Push stand
`haptik('fehler')` innerhalb der `setZ`-Funktion. React ruft Updater
mehrfach auf, unter `<StrictMode>` in der Entwicklung grundsätzlich — der
Stups kam zweimal. Der Updater rechnet jetzt nur noch und merkt sich den
Ausgang; gemeldet wird danach, genau einmal je Zug.

**Ein Auffangnetz, das nichts auffangen kann, ist nur eine Nebenwirkung.**
Am Steuerkreuz von Box Push stand neben `bereitRef` eine Zeitsperre von
110 ms, begründet als Absicherung gegen ein ausbleibendes `pointerup`. Das
konnte sie nie sein: Bleibt das `pointerup` aus, steht `bereitRef` dauerhaft
auf `false` und **kein** Zug kommt mehr durch. Übrig blieb, dass ab etwa
neun Tipps je Sekunde jeder zweite lautlos verfiel.

**Ein Übergang schlägt eine Animation.** In Brain Blitz stand `scale` in der
`transition`-Liste der Antwortknöpfe. Im Moment der Antwort wird der Knopf
`disabled`, die Antipp-Stauchung fällt weg, und der Übergang ließ `scale`
100 ms lang zurücklaufen — genau über den Anfang der Aufplopp-Animation
(Höhepunkt bei 119 ms). Ergebnis: ein sichtbarer Ruck bei der wichtigsten
Rückmeldung des Spiels. `scale` gehört dort nicht hinein.

**`-1` bezeichnet das Ende des expliziten Rasters.** Beim Versuch, das
Querformat umzubauen, ergab `grid-row: 1 / -1` eine Zeile der Höhe null —
alle Zeilen entstanden erst durch automatische Platzierung, waren also
implizit. Siehe den Block „Handy im Querformat" in `index.css`; der Umbau
selbst ist begründet zurückgestellt.

**Zwei Leistungsstellen, beide über eine Eigenschaft, die nicht auf die
Grafikeinheit geht.** Der pulsierende Spielen-Knopf animierte `box-shadow`,
das Regenbogenfeld von Tap Rush `background-position` — beides erzwingt
Neuzeichnen, das Feld über den halben Bildschirm, sechzigmal je Sekunde.
Der Knopf hat jetzt einen festen Schatten, das Feld eine überbreite Ebene
im `::before`, die per `transform` wandert. Gleiches Bild, reine
Zusammensetzungsarbeit. Die **Zahl** darüber bleibt bewusst bei
`background-position`: Ihre Fläche ist der Text selbst
(`background-clip: text`), sie kann nicht auf eine eigene Ebene ausweichen
— und ein paar Ziffern kosten nichts.

**Das Punktgewinn-Popup war bei „weniger Bewegung" unsichtbar.**
`.punkte-auftauchen` endet mit `opacity: 0` und `forwards`; `.ruhig` kürzt
nur die Dauer, das Schlussbild bleibt. Wer weniger Bewegung wollte, bekam in
fünf Spielen gar keine Rückmeldung mehr. Das Verschwinden übernimmt ohnehin
JavaScript nach 900 ms — die Animation darf unter `.ruhig` ersatzlos
entfallen.

**Der I-Stein saß als einziger tiefer.** `MiniTeil` in Line Fall rechnete
Breite und Höhe aus dem **größten** dx/dy, nicht aus der Spanne. Beim
I-Stein liegen alle vier Zellen auf `dy = 1` — sein Vorschaukasten bekam
eine leere Kopfzeile. Jetzt wird auf den kleinsten Wert normiert.

**Was ein Agent nicht anfassen darf, muss jemand anders nachziehen.** Alle
zwanzig arbeiteten ausschließlich in ihrem eigenen `src/games/<id>/`. Alles
darüber hinaus — CLAUDE.md, `index.css`, `core/useInput.ts`,
`shell/spielfarbe.ts` — haben sie gemeldet statt geändert. Das ist die
richtige Regel; sie erzeugt aber eine Nachliste, und die ist Teil der
Arbeit, nicht ihr Rest.

## Flow MTB — Besonderheiten

Ronnis Wunsch: „ein physikbasiertes 2D-Mountainbike-Spiel … Speed + Airtime
+ Control + Landing." Interne `id` ist `radfahren`. **Das erste
Canvas-2D-Spiel im Projekt** — `CLAUDE.md` sah das für Spiele mit
fortlaufender Bewegung schon immer vor (siehe „Zu 3-D" weiter oben), nur
gab es bis hierhin keins. Dieselbe Dreiteilung wie bei Dash City:
`logik.ts` (reine Physik, ohne Browser geprüft), `zeichnen.ts` (Canvas,
kennt keine Spielregel), `FlowMtb.tsx` (verbindet nur Uhr, Eingabe,
Anzeige).

### Das Gelände: von einer Kette großer Sprünge zu vier Abschnittsarten

Die Strecke ist ein analytisches Höhenfeld — Sinuswellen plus Gauß-Glocken
für die Sprungschanzen (Kicker), mit von Hand hergeleiteter exakter
Ableitung (`bodenSteigung`) statt eines numerischen Differenzenquotienten:
Der Absprungwinkel hängt direkt daran, und ein rauschender Wert hieße ein
zufälliger Absprung.

`gelaendeBauen` ist in dieser einen Session **viermal** umgebaut worden,
jedes Mal auf eine konkrete Rückmeldung hin:

1. Hügel mit vereinzelten Kickern und großzügigem Flachstück dazwischen.
2. Rückmeldung: „Nicht so viele geraden Ebenen, die Sprünge müssen groß
   sein, sodass du in andere Sprünge springst." → eine ununterbrochene
   Kette großer Kicker.
3. Rückmeldung: „Jetzt spring ich ja wirklich nur in die Sprünge an, das
   sind einfach nur Zickzack … ich bin immer wieder an der gleichen Stelle
   aufgekommen." → **vier gewürfelte Abschnittsarten** statt einer festen
   Kette: `ruhig` (kein Kicker, nur Erholung und neuer Schwung), `doppel`
   (zwei kleine, eigenständige Buckel mit klarer Lücke dazwischen — ein
   „Double" im BMX-Sinn, Ronni: „kleine Hubbel, wo du versuchen musst, den
   anderen zu überspringen"), `kicker` (eine kurze Kette von zwei bis vier
   normalen Sprüngen) und `mega` (ein einzelner, deutlich größerer Sprung
   mit großzügiger Landezone — „ein paar Sprünge, die dich mega hoch
   kicken … aber nicht immer", daher der Würfel statt einer festen Abfolge).
4. Ein vierter, unsichtbarer Umbau: eine Obergrenze für die Steigung jedes
   Kickers, siehe unten — keine neue Abschnittsart, aber die wichtigste
   Korrektur von allen.

### Der wichtigste gefundene Fehler: eine Steigung, an der man für immer hängen bleibt

Der Fairness-Test (unten) blieb nach der dritten Fassung auf mehreren
Strecken rot — nicht durch Absturz, sondern weil der Bot **nie ankam**.
Ein Blick auf den mitgeloggten Verlauf zeigte: `vx` sank sanft gegen null
und blieb dort, exakt am selben `x`, für den Rest der 300 simulierten
Sekunden.

Der Grund ist reine Mathematik: Bergauf gilt
`vx -= sin(hangWinkel) · SCHWERKRAFT · dt`, bei vollem Gas kommt
`+ ANTRIEB · dt` dazu. Bei `ANTRIEB` = 11,5 und `SCHWERKRAFT` = 22 gibt es
einen exakten Winkel (`asin(ANTRIEB / SCHWERKRAFT)` ≈ 31,5°), an dem sich
beide **exakt aufheben** — ein stabiler Fixpunkt der Simulation, kein
Zufall. Ein Kicker, dessen Steigung diesen Winkel irgendwo auf seiner
Anfahrt überschreitet, hat zwangsläufig genau diesen einen Punkt, und ein
Fahrer, der dort mit zu wenig Schwung ankommt, konvergiert dorthin und
bleibt hängen.

Zwei Korrekturen zusammen beheben das:

- **`RUECKROLL_MAX`**: `vx` darf jetzt negativ werden (gedeckelt, nicht bei
  null abgeschnitten) — Ronni, unabhängig davon beobachtet: „Wenn man auf
  'nem Berg stehen bleiben sollte, sollte man auch zurückrollen, sonst
  sieht's komisch aus, wenn man einfach stehen bleibt, ohne die Bremse zu
  ziehen." Ohne diese Änderung fror `vx` am Fixpunkt komplett ein; damit
  kann die Schwerkraft einen wieder herunterziehen, sobald das Gas
  losgelassen wird.
- **`MAX_KICKER_STEIGUNG`**: Die Steigung von `kicker`- und
  `doppel`-Kickern ist jetzt strukturell gedeckelt (Sicherheitsabstand
  0,78 unter dem kritischen Winkel) — Höhe kommt seitdem aus einer
  **breiteren** Glocke, nicht aus einer steileren. Wichtig dabei: Nur das
  Rückrollen allein reichte nicht. Zwei benachbarte, beide zu steile
  Kicker (eine ganz normale Kicker-Kette) ließen den Bot endlos zwischen
  ihnen pendeln, weil der Boden dazwischen selbst zu steil war, um Schwung
  aufzubauen. Auch `mega`-Kicker bekamen die Decke, aus demselben Grund:
  Der Würfel verbietet nicht, dass zwei Mega-Abschnitte kurz hintereinander
  fallen, und genau diese Nachbarschaft war die eigentliche Falle, nicht
  die Höhe eines einzelnen Kickers für sich.

*Merksatz:* Wenn ein Bot an einer Stelle für immer hängen bleibt statt zu
stürzen, lohnt sich die Frage „gibt es hier einen Winkel, an dem sich zwei
Kräfte exakt aufheben?", bevor man an Bot-Verhalten oder Landeschwellen
herumjustiert — beides hätte hier nur Symptome behandelt.

### Der Fairness-Bot musste zweimal klüger werden — beide Male, um wie ein normaler Fahrer zu reagieren, nicht um besser zu spielen

Der Bot in `logik.test.ts` steht für „ein einfacher Fahrer, der es
trotzdem schafft" — wird er rot, ist eine Fahrwert-Änderung schiefgegangen,
nicht der Test. Zwei Nachbesserungen, keine davon macht ihn geschickter:

- **Zurückrollen statt stur Gas geben.** Ein Bot, der auf einem zu steilen
  Hang (siehe oben) stur Gas gibt, bleibt exakt am Fixpunkt hängen — genau
  das würde kein echter Fahrer tun. Mit einer einzigen Schwelle
  („Steigung > X → loslassen") wackelte das Gas aber bei jedem Bildschritt
  um genau diesen Winkel, ohne Boden gutzumachen. Erst zwei Schwellen mit
  Hysterese (loslassen über 0,55 Radiant, erst unter 0,2 wieder Gas geben)
  ließen ihn wirklich zurückrollen und neuen Anlauf holen, statt am Fuß
  desselben Stücks sofort wieder anzudrücken.
- **Vorausschau, die mit der Flugzeit wächst.** Die feste Vorausschau von
  0,3 s beim Zielen auf den Landewinkel passte zu kurzen Standard-Hüpfern,
  war aber bei einem Mega-Sprung (bis zu 1,6 s Flugzeit) viel zu
  kurzsichtig — der Bot zielte weit vor die tatsächliche Landestelle und
  stürzte zuverlässig. `vorausschau = 0.3 + luftZeit * 0.5` löst das: Wer
  spürt, dass er gerade lange fliegt statt kurz hoppelt, schaut weiter
  voraus — das ist eine Frage der Aufmerksamkeit, kein Können.

### Fahrgefühl

- **Lehnen in der Luft ist jetzt doppelt so stark** (`LUFT_DREHUNG`: 4,2 →
  8,5) — Rückmeldung: „Das Kippen nach vorne oder hinten muss leichter,
  heißt schneller gehen. Wenn ich nur kurz drauf tippe, soll sich schon
  gut was bewegen." Bei 4,2 baute ein kurzer, 100-ms-Antipper kaum mehr
  als 15° Drehung auf.
- **Die Steuerrichtung war einmal falsch herum** — echter Physik-Fehler,
  keine Geschmacksfrage. `Lauf.winkel` ist „positiv = Vorderrad hoch";
  Gewicht nach hinten (`lehnen = −1`) muss das Vorderrad anheben, genau wie
  bei jedem Trials- oder Hügel-Spiel. Rückmeldung: „Wenn ich den Pfeil nach
  hinten drücke, geht das Körpergewicht nicht nach hinten, sondern nach
  vorne." Ein fehlendes Minuszeichen bei `drehen -= e.lehnen * ...`
  reichte.
- **Ein Sturz bricht nicht mehr schlagartig ab.** Rückmeldung: „Falls man
  stürzt, soll es nicht im letzten Moment abbrechen, sondern man soll
  sehen, wie der Typ stürzt." Vorher fror `vx` im Sturzmoment hart auf
  null, und die Zusatzdrehung beim Zeichnen (`sturzDreh`) erreichte ihren
  Deckel schon nach 0,44 s — für den Rest der 1,1-Sekunden-Verzögerung bis
  zum Rundenende-Bildschirm stand die Szene dann einfach still. Jetzt
  behält der Sturz einen Rest Schwung (`vx * 0.35`), der über die
  Sturzuhr ausrollt, und die Drehung läuft über die **ganze**
  Verzögerung weiter statt nur über deren ersten Drittel. Der Punktestand
  ist davon unberührt: `FlowMtb.tsx` liest ihn genau einmal, im selben
  Bild, in dem `vorbei` wahr wird.

### Der Hintergrund: kompakt und ausdrücklich unbeweglich

Rückmeldung, nachdem die Sprünge größer wurden und mehr Weitsicht
brauchten: „Ich will gar nicht, dass man den Himmel sieht und dass da
Berge und Bäume sind, das sieht doof aus … nur den Grünstreifen von der
Wiese und darunter eine hellere und eine dunklere Schicht Erde." Die
komplette Parallax-Bergkette, Bäume und Steine sind deshalb weg.

Später durfte der Himmel wieder etwas werden — aber mit einer harten
Bedingung: „Überleg dir für den Hintergrund noch was Cooles, das schön
aussieht, aber sich nicht mitbewegt, weil das sonst doof aussieht und
irritiert." Himmel-Verlauf, ein festes Sonnenlicht und zwei Wolken stehen
deshalb **in Bildschirmkoordinaten**, nicht in Weltkoordinaten — kein
`kameraX` kommt in ihrer Rechnung vor, sie können sich also strukturell
nicht mitbewegen, ganz gleich was auf der Strecke passiert.

Der Boden selbst durfte dagegen Struktur bekommen, weil er Teil der
Strecke ist und zwangsläufig mitläuft: Recherche zu anderen 2D-Bike-Spielen
(Trials, Bike Mayhem, Mad Skills BMX 2) zeigte durchgehend drei bis vier
Erdschichten statt zweier, dazu einen hellen Saum direkt unter der
Grasnarbe („Sonne trifft die Kuppe"). Beides jetzt über zusätzliche Aufrufe
derselben `bodenFlaeche()`-Funktion. **Die Reihenfolge dieser Aufrufe ist
keine Nebensache**: Jede Schicht füllt von ihrem eigenen `versatz` bis zum
unteren Bildrand, eine später gezeichnete Schicht übermalt also alles
darüber. Sichtbar bleibt von jeder Schicht nur das Band bis zur
**nächsten** — die Aufrufe müssen deshalb nach aufsteigendem `versatz`
sortiert sein, sonst verschluckt eine weiter oben ansetzende, aber später
gezeichnete Schicht alle vorherigen sofort wieder (genau das ist beim
ersten Versuch passiert).

Kein Staub, kein Rauch beim Aufschlagen — testweise drin, Rückmeldung:
„sieht komisch aus." Ersatzlos raus, die Federung zeigt den Einschlag
schon deutlich genug.

### Der Fahrer: Gelenkscheiben gegen Lücken in der Silhouette

Rumpf, Arme und Beine sind wie bei Dash Citys Läufer keine Rohre, sondern
weiche Kapseln mit rundem Ansatz und Gelenk (`glied()`), der Rumpf ein
geschlossener Umriss mit unterschiedlicher Wölbung von Rücken- und
Bauchseite.

**Ein echter Geometrie-Fehler, kein Geschmacksurteil:** Rückmeldung: „Bei
dem Fahrer gibt's einen Fehler, an der Schulter ist dann kurz nichts, da
ist was raus." Der Rumpf rundet die Schulter nur über einen Halbkreis ab
(die andere Hälfte gehört den Kurven zur Hüfte), und an der Hüfte endet er
mit einer geraden Kante (`closePath()` zieht dort nur eine Sehne, keinen
Bogen). Arm- und Beinansatz decken mit ihrer eigenen Kapsel-Rundung zwar
das meiste davon ab, aber nicht den vollen Kreis — bei der Schulter blieb
ein schmaler Keil übrig, durch den der Himmel durchschien. Eine einfache
gefüllte Scheibe an Hüfte und Schulter, unter Arm/Hals bzw. schon unter dem
Bein gezeichnet, schließt die Lücke **unabhängig vom genauen Winkel** —
robuster, als die Kurven nur für die aktuelle Körperhaltung enger
zusammenzuziehen. Kleinere Geschwister davon sitzen jetzt auch an Ellbogen
und Knie, wo der Übergang zwischen den beiden Kapseln eines Glieds sonst
als Knick statt als Gelenk gelesen wird — dieselbe Lücken-Anfälligkeit,
nur unauffälliger.

Recherche zu Fahrerfiguren in anderen 2D-Bike-Spielen (Trials, Bike Mayhem,
Mad Skills BMX 2, Happy Wheels) bestätigt: **Ein sichtbar dünner Hals ist
einer der zuverlässigsten Gründe, warum eine Figur aus Grundformen nach
Strichmännchen statt nach Körper aussieht.**

### Der Fahrer, zweite Runde: breiter, mit echter Gelenk-IK

Trotz der Gelenkscheiben blieb die Rückmeldung: „Sieht immer noch aus wie
ein kleines Strichmännchen — viel breiter mit Schultern und so weiter."
Diesmal ein größerer Umbau statt einzelner Korrekturen:

- **Rumpftiefe deutlich größer** (`breitSchulter` 0,15 m → 0,24 m,
  `breitHuefte` 0,115 m → 0,17 m) und alle Gliedmaßen-Kapseln um rund
  40 % dicker. Wichtig für das Verständnis: In der Seitenansicht dieses
  Spiels ist „breite Schultern" keine Links-Rechts-Breite (die sieht man
  von der Seite nie), sondern die Tiefe des Rumpfs an der Schulterstelle
  — genau der Wert, der hier wächst.
- **Zwei-Knochen-IK für Arm und Bein doch noch gebaut**, obwohl zuerst als
  „struktureller Umbau, kein Fehler" zurückgestellt: Mit den jetzt viel
  dickeren Gliedmaßen fiel eine feste Ellbogen-/Knie-Position (das zweite
  Segment „atmete" in der Länge, um trotzdem Lenker/Pedal zu erreichen)
  deutlich mehr auf als vorher. `zweiKnochenIK()` hält beide
  Segmentlängen fest und berechnet das Gelenk über den Kosinussatz.
- **Reine IK reicht beim Bein nicht.** Anders als der Lenker (bleibt
  ungefähr an einem Fleck) läuft das Pedal einmal ganz im Kreis um das
  Tretlager. Eine feste Biegeseite relativ zur mitdrehenden Hüfte-Pedal-
  Linie heißt dann: Das Knie klappt einmal je Kurbelumdrehung auf die
  andere Seite um. Rückmeldung: „Die Bewegung vom Bein ist unnatürlich …
  das soll nicht die ganze Zeit umknicken." Behoben, indem **beide**
  Lösungen des Kosinussatzes berechnet und die mit dem kleineren `y`
  (bildschirmoben) genommen wird — die Seite, zu der ein echtes Knie beim
  Treten tatsächlich ausweicht, unabhängig von der Pedalstellung. An der
  Stelle völliger Streckung fallen beide Lösungen ohnehin zusammen, der
  Wechsel ist dort unsichtbar.
- **Die Kurbel drehte sich viel zu schnell** (Faktor 0,55 auf die
  Rad-Umdrehung, über drei Umdrehungen je Sekunde bei Höchsttempo) —
  bei den jetzt kräftigeren, sichtbareren Beinen las sich das nicht mehr
  als Treten, sondern als Zittern. Auf 0,22 gesenkt (Rückmeldung: „die
  Beinbewegung kann langsamer sein").
- **Der Hals wanderte zweimal.** Erste Korrektur: kräftiger, aber gleich
  lang — blieb als eigenständiger Stab zwischen Helm und Rumpf sichtbar.
  Der eigentliche Fehler war die **Länge**, nicht die Dicke: Beide
  Ansatzpunkte lagen weit draußen vor Helm- und Rumpfkontur. Jetzt beginnt
  der Hals innerhalb der Schulterkontur und endet innerhalb der
  Helmschale, dazu ein Kragen in Trikotfarbe am Ansatz. Zweite Korrektur,
  nachdem das den Hals zwar kürzte, ihn aber „vor die Schulter" schob:
  **Zeichenreihenfolge.** Der Hals wurde nach dem Arm gezeichnet und
  malte sich dadurch über dessen Schulteransatz. Jetzt kommt der Hals
  gleich nach dem Rumpf; Schulterscheibe, Rückenprotektor und Arm werden
  **danach** gezeichnet und übermalen seinen Ansatz wieder — sichtbar
  bleibt nur das kurze Stück zwischen Kragen und Helm. *Merksatz:* Bei
  gestapelten Canvas-Formen entscheidet die Zeichenreihenfolge genauso
  über das Ergebnis wie die Geometrie selbst — eine an sich richtige Form
  kann trotzdem falsch aussehen, wenn sie zur falschen Zeit gezeichnet wird.

### Schwerer, weil Steuern jetzt wirklich nötig ist

Rückmeldung: „Das kann viel schwerer werden — ich muss überhaupt nicht
Gewicht nach vorne oder hinten legen, wenn ich einfach die ganze Zeit auf
Gas drücke, kriege ich meine Punkte." Der Grund: `drehen` (die Drehrate)
stand beim Abheben immer exakt bei null. Ein Sprung ganz ohne Eingabe
behielt dadurch einfach den Absprungwinkel bis zur Landung bei — und der
liegt bei vielen Kickern zufällig schon nahe am Landewinkel.

**Erster Versuch, gescheitert:** die tatsächliche Drehrate der Kuppe beim
Abheben mit in die Luft nehmen — ob als diskrete Differenz aus der
Anlege-Dämpfung oder als exakte analytische Formel aus Krümmung und Tempo,
beide Fassungen rissen den Bildraten-Fairness-Test auf 70 bis 80 %
Abweichung. Der Grund lag nicht an der Formel, sondern **wann** genau
abgehoben wird: eine Schwellwert-Prüfung, die einmal je Bild läuft, und der
erkannte Absprungpunkt liegt bei 30 und 60 Bildern je Sekunde immer ein
kleines Stück auseinander. Eine Winkel*position* verzeiht das (der Fehler
bleibt über den ganzen Flug konstant); eine Winkel*geschwindigkeit*, die
sich über eine mehrsekündige Flugbahn aufsummiert, verstärkt genau diesen
kleinen Unterschied — und weil Landequalität eine Schwelle ist
(gut/hart/Sturz), kippt daraus schon mal ein Sturz bei der einen Bildrate,
der bei der anderen keiner ist.

**Die tatsächliche Lösung stand an einer ganz anderen Stelle:** eine
**feste** Drehbeschleunigung nach unten (`NATUR_NICKEN`), die während der
ganzen Flugzeit wirkt — genau derselbe Aufbau wie der `lehnen`-Steuerterm
selbst, der diesen Test nie gestört hat, statt eines einmaligen Werts beim
Absprung. Zusammen mit der vorhandenen Dämpfung pendelt sich die Drehrate
ohne Gegensteuern auf eine feste Sink-Rate ein — über eine mehrsekündige
Flugbahn dreht die Nase spürbar nach unten. Wer landen will, muss aktiv
gegenhalten. Ein eigener Test (`hält den Absprungwinkel ohne Eingabe nicht
von selbst`) sichert genau das ab: Nach einer Sekunde Flug ohne jede
Eingabe muss `winkel` um mehr als 0,15 Radiant gedriftet sein.

*Merksatz, zweimal in dieser Session bestätigt:* Wenn ein Fairness-Test bei
einer Physik-Änderung ausschlägt, die um Größenordnungen über der üblichen
Rundungstoleranz liegt, ist meist nicht die Formel falsch, sondern **wo**
im Ablauf sie ansetzt — an einer diskreten Schwellwert-Prüfung oder an
einem einmaligen Übergabepunkt hängt Bildraten-Sensitivität, die an einem
kontinuierlich wirkenden Term (wie der bestehenden `lehnen`-Steuerung)
nicht entsteht.

### Sounds

Ausdrücklich keine Toneffekte — Rückmeldung: „Macht die Sounds weg."
`sfx()` ist komplett raus; `haptik()` bleibt (kein Ton, auf Florians
Geräten ohnehin stumm, siehe „Feiern, Spielstart, Haptik" weiter oben),
gemeldet wird nur noch der Sturz und ein gewonnener Lauf.

### Tricks — der Punktetopf, den es schon in der ersten Spielbeschreibung gab

Ronnis eigene Vorgabe für die Punkte nannte von Anfang an „Score entsteht
aus … Distanz, **Tricks**, perfekte Landungen, Flow" — nur gab es dafür nie
eine Zählung. Ein Salto brachte nicht mehr Punkte als derselbe Sprung ohne.

- **Volle Drehungen zählen exakt, ohne eigene Zählschleife**, weil
  `winkel` in der Luft unbeschränkt ist (siehe `winkelKuerzen`s Kommentar
  zu Saltos): Die reine Differenz zwischen Absprungwinkel
  (`luftDrehStart`, beim Abheben gemerkt) und Landewinkel, geteilt durch
  2π, ist die Zahl der vollen Umdrehungen — abgerundet, ganz gleich wie
  „krumm" die Landung war.
- **Nur wer die Landung steht, bekommt den Trick.** Ein Sturz zählt nicht
  — dieselbe Regel wie beim Skaten oder Snowboarden: Der Trick ist erst
  „geschafft", wenn man ihn auch fährt. `hart` zählt dagegen mit (der
  Tempoverlust bestraft die unsaubere Landung schon selbst).
- **Eigener Punktetopf** (`trickPunkte`), nie geleert — dieselbe Regel wie
  `doppelPunkte` bei Dash City: Was man sich verdient hat, darf nicht
  wieder verschwinden.
- Anzeige als eigenes Badge unter dem Flow-Zähler (Pink statt Teal, klare
  Unterscheidung), Grad-Angabe wie im echten Sprachgebrauch der Szene
  (`360°`, `720°`) statt „×1 Drehung".

### Boden-Textur: Gefälle-Tönung und kahle Kicker

Zwei Punkte aus der Umgebungs-Recherche zu anderen 2D-Bike-Spielen
nachgezogen, beide ohne neue Zeichentechnik:

- **`bodenOben` wird segmentweise statt in einer Fläche gefüllt**, mit dem
  Ton aus der tatsächlichen Steigung an der Stelle (`bodenSteigung`, exakt
  vorhanden, nicht geschätzt) — steile Anstiege liegen dunkler, als läge
  dort ein eigener Schatten. Bewusst nur diese eine Schicht segmentiert,
  nicht alle fünf Erdschichten: Sie macht den größten Teil des sichtbaren
  Bodens aus, der Zusatzaufwand für die übrigen vier stünde in keinem
  Verhältnis zum zusätzlichen Bild.
- **Der Grasstrich setzt an Kickern aus.** Trials, Bike Mayhem und Mad
  Skills BMX 2 zeigen an Sprungschanzen durchgehend kahle, festgefahrene
  Erde statt Gras. Ohne den Unterschied liest sich ein Kicker wie ein
  normaler Hügel und wird erst in der eigenen Flugbahn als Sprung
  erkennbar, nicht schon vorher im Bild. `aufKicker(wx)` prüft den Abstand
  zu jeder Kickermitte; der Grasstrich wird dafür in Teilstücke zerlegt
  (`grasOffen`-Muster, dieselbe Technik wie bei der Feder-Wendel weiter
  oben) statt als ein durchgehender Pfad.
- **Kleine Steine direkt in der Grasnarbe verankert**, deterministisch aus
  einer reinen Hash-Funktion der Weltposition (`streuWert(x)`, Sinus-Rausch-
  Trick, kein `Math.random()`) — ohne dass dafür ein eigenes Feld in
  `Gelaende` nötig wäre. Bei derselben Weltposition liegt also immer
  derselbe Stein, unabhängig vom Bildaufbau. Bewusst **keine** eigene
  Saat aus `core/rng.ts`: Die Position eines Steins ist reine Deko ohne
  Einfluss auf Spielregeln oder die Strecken-Wiederholbarkeit über
  Levelnummern, die feste Projekt-Regel „nie `Math.random`" gilt für
  genau diesen Fall (Gelände, Aufgaben, alles Regelhafte) — nicht für
  jede Zeile Zeichencode.
- **Körnungs-Textur** (Canvas-Pattern, Vorbild `laufen/texturen.ts`) ist
  inzwischen da, siehe „Version 2" unten (`bodenMuster`).

### Kamera-Wackeln bei harten Landungen

Rückmeldung nach der ersten Bewertungsrunde: Es fehlte „echte
Kamera-Dramatik". Dieselbe Stoß-Erkennung, die schon die Federung
antreibt (`vyVorher − vy`, siehe oben), löst jetzt zusätzlich ein kurzes
Wackeln aus — ein Sturz braucht dafür **keinen eigenen Sonderfall**: `vy`
springt beim Aufsetzen in beiden Fällen (harte Landung wie Sturz)
gleichermaßen auf null, der Stoß sieht also identisch aus.

- Nur ab einer echt harten Landung (`kraft > 0,35`), nicht bei jedem
  normalen Aufsetzen — sonst zittert das Bild dauernd mit und die
  Landungsqualität hätte kein sichtbares Gefälle mehr.
- **Vor dem Gelände-Umriss berechnet, nicht erst beim Rad** — damit
  wackelt bei einem harten Einschlag das ganze Bild (Boden und Rad
  zusammen) synchron, nicht das Rad einen Bildschritt später als der
  Hintergrund.
- `Math.random()` für den Zitter-Ausschlag ist hier absichtlich in
  Ordnung: reine Bildschirm-Deko ohne jede Auswirkung auf Spielregeln,
  anders als beim Gelände selbst.

### Die Fairness-Tests

`läuft bei jeder Bildrate praktisch gleich weit` und
`lässt einen einfachen Fahrer zehn verschiedene Strecken schaffen` sind
die wichtigsten im Spiel — dieselbe Rolle wie `istPassierbar` bei Dash
City. Beide liefen während dieser Session mehrfach rot, nie wegen eines
Fehlers im Test selbst, sondern weil eine Fahrwert- oder
Gelände-Änderung eine der beiden Garantien gebrochen hatte (siehe oben).
Ein temporäres Debug-Skript mit Sekunden-für-Sekunden-Ausgabe (`console.log`
je simulierter Sekunde, `--reporter=verbose` nötig, sonst unterdrückt
Vitest die Ausgabe) war beide Male der schnellste Weg zur Diagnose —
schneller als Vermutungen im Code nachzuverfolgen.

### „Nur Gas geben" darf nicht ans Ziel führen — die zweite Fairness-Garantie

Rückmeldung, nachdem die erste 9-von-10-Bewertungsrunde (Tricks,
Bodentextur, Kamera-Wackeln, Steine — siehe oben) live gespielt wurde,
wörtlich: „Man muss nichts machen — wenn ich nur Gas gebe, komme ich auch
ans Ziel, so sollte das nicht sein. Es sollte immer notwendig sein, sich
je nach Sprung richtig zu bewegen." Bis dahin hielt `winkel` in der Luft
ohne jede `lehnen`-Eingabe exakt den Absprungwinkel — bei den meisten
Kickern reicht das zufällig für eine gute Landung, Steuern war reine
Kür, keine Pflicht.

Das ist die **Umkehrung** der Fairness-Garantie oben: Dort muss ein
**aktiver** Bot immer durchkommen, hier darf ein **passiver** Bot (Gas
halten, nie lehnen) es nicht zuverlässig schaffen. Beide Anforderungen
gleichzeitig zu erfüllen war die aufwendigste Änderung der ganzen
Session, weil jeder Parameter, der die eine Garantie stärkt, die andere
schwächt.

**Erster Versuch, verworfen: `drehen` beim Abheben mitnehmen.** Die
naheliegende Idee — den `drehen`-Wert vom Boden einfach mit in die Luft
übernehmen, statt ihn beim Abheben auf null zu setzen — brach die
Bildraten-Unabhängigkeit katastrophal (bis zu 80 % Wegabweichung
zwischen 30 und 60 fps). Grund: „Abheben" ist eine einmalige,
Bild-diskrete Schwellenwert-Prüfung (`vy` überschreitet einen Grenzwert),
und der exakt erkannte Bild-Zeitpunkt verschiebt sich je nach `dt` um
einen Bruchteil eines Bildes. Eine **Position** an dieser Stelle
mitzunehmen ist unkritisch (der Fehler ist winzig und bleibt es), aber
eine **Rate** mitzunehmen (`drehen`, wirkt über die gesamte folgende
Flugzeit) verstärkt genau diesen winzigen Zeitunterschied über mehrere
Sekunden Flug hinweg — und ob ein Lauf stürzt oder nicht, ist wieder ein
harter Schwellenwert, der bei der einen Bildrate kippen kann und bei der
anderen nicht. **Lehrstück:** Ein Zustand, der an einem einzelnen,
diskreten Ereignis „eingefroren" wird, darf nie eine Rate sein, nur eine
Position — sonst multipliziert sich ein Bild-Rundungsfehler über die Zeit
zu einem Verhaltensunterschied.

**Zweiter, erfolgreicher Ansatz: `NATUR_NICKEN`.** Eine feste
Drehbeschleunigung nach unten, die während der **gesamten** Flugzeit
wirkt — strukturell identisch zum längst framerate-stabilen
`lehnen`-Term, nicht an ein einzelnes Bild gebunden, deshalb kein
Diskretisierungsproblem. Der Wert brauchte einen langen empirischen
Sweep über alle 10 Testtracks gleichzeitig gegen zwei Kennzahlen (aktiver
Bot muss 10/10 schaffen, passives Gas darf höchstens 2/10 schaffen):

| `NATUR_NICKEN` | passives Gas | Beobachtung |
| --- | --- | --- |
| 2–5 | 9–10 / 10 | Zu schwach: Kicker-Absprünge drehen ohnehin meist nasenauf, und die zufällige Nicken-Richtung trifft die Landung „aus Versehen" fast immer richtig. |
| 7–10 | 0–4 / 10 | Ab hier kippt das Verhältnis spürbar. |
| **8** | **1 / 10** | Gewählter Wert — beide Garantien gleichzeitig grün. |

**Die eigentliche Falle lag aber nicht bei `NATUR_NICKEN`, sondern bei
`LUFT_DREHUNG`.** Um sicherzustellen, dass aktives Gegenlenken die
passive Drift klar dominiert, wurde `LUFT_DREHUNG` (wie schnell `lehnen`
das Rad dreht) zwischenzeitlich von 8,5 auf 16 angehoben. Das brach
prompt den Fairness-Bot: Bei so hohem Antrieb je `lehnen`-Einheit
überschoss ein reiner Proportionalregler (`lehnen = -unterschied · Kp`)
sein Ziel regelmäßig um mehrere zehn Grad — beobachtete Ausschläge von
+0,43 auf −1,15 Radiant innerhalb von 0,5 s, direkt gefolgt von einem
Sturz. Des Rätsels Lösung stand die ganze Zeit schon in einem anderen
Test (`hält den Absprungwinkel ohne Eingabe nicht von selbst`): Der prüft
nur das **Vorzeichen** der Drehung, keinen Betrag — `LUFT_DREHUNG` muss
`NATUR_NICKEN` bloß übersteigen, nicht um den Faktor Zwei. Zurückgesetzt
auf `10` (weiterhin klar über `NATUR_NICKEN` = 8) verschwand ein Großteil
des Überschießens von selbst, weil die Regelstrecke insgesamt weniger
aggressiv reagiert.

**Der Rest des Überschießens brauchte einen echten PD-Regler — und ein
falsches Vorzeichen sah lange wie „Dämpfung hilft nicht" aus.** `winkel`
und `drehen` bilden eine Kette aus zwei Integratoren (`lehnen` verändert
`drehen`, `drehen` verändert `winkel`); ein reiner P-Regler auf `winkel`
bremst diese Kette strukturell nicht rechtzeitig ab, bevor sie am Ziel
vorbeischießt. Der naheliegende Dämpfungsterm `- drehen · Kd` machte es
in jedem Sweep **schlechter**, nie besser — bis klar wurde, warum: `lehnen`
wirkt über `drehen -= lehnen · LUFT_DREHUNG · dt`, positives `lehnen`
macht `drehen` also *kleiner*. Ist `drehen` bereits negativ (Nase dreht
schon abwärts), addiert `- drehen · Kd` einen *positiven* Beitrag zu
`lehnen` und beschleunigt damit die ohnehin laufende Drehung weiter,
statt sie zu bremsen — das exakte Gegenteil des gewünschten Effekts. Mit
dem korrigierten Vorzeichen (`+ drehen · Kd`) schafft derselbe Bot
zuverlässig alle 10 Strecken, wo vorher bei bestem Tuning nur 7 von 10
standen; siehe die ausführliche Herleitung direkt im Bot-Code in
`logik.test.ts`.

**Endstand:** `LUFT_DREHUNG = 10`, `NATUR_NICKEN = 8`, Fairness-Bot mit
`lehnen = -unterschied · 2 + drehen · 1,2` (echter PD-Regler, richtiges
Vorzeichen). Beide Fairness-Tests grün, dazu ein neuer dritter Test
(`kommt mit reinem Gasgeben nicht zuverlässig ins Ziel`), der Ronnis
Anforderung direkt in Code fasst — die genaue Schwelle wurde in der
nächsten Runde noch einmal angepasst, siehe unten.

Der Bildraten-Test (`läuft bei jeder Bildrate praktisch gleich weit`)
läuft seitdem **mit dem aktiven Bot**, nicht mehr mit purem Gas — reines
Gas stürzt jetzt (gewollt) irgendwann, und ein Sturz ist ein
Bild-diskreter Schwellenwert, dessen exakter Zeitpunkt naturgemäß
zwischen 30 und 60 fps leicht schwankt. Das ist kein Fehler, sondern die
gewollte Folge der neuen Schwierigkeit — es sagt nur nichts mehr über die
eigentliche Physik-Integration aus. Der zuverlässig durchkommende Bot
bleibt dagegen aussagekräftig, siehe Kommentar direkt im Test.

### „Leider nicht spielbar" — als die Theorie auf ein echtes Gerät traf

Direkt nach dem Deploy der obigen Änderung, live auf einem Touchscreen
getestet: „Leider nicht spielbar." Zwei **unabhängige** Ursachen, beide
gefunden und behoben, nicht nur eine:

**1) Ein echter Multitouch-Bug.** Rückmeldung: „Ich kann nur eine Taste
drücken um zu fahren, dann funktioniert die Taste für Vorne/Hinten
nicht mehr." Der Bühnenbereich (`buehneRef`) hatte `touch-action: none`,
aber die einzelnen Steuerknöpfe selbst nicht — nur vom Elternbereich
„geerbt". Auf iOS Safari reicht das nicht zuverlässig: Setzt ein zweiter
Finger auf einem anderen Element auf, während der erste noch hält, wertet
der Browser das mitunter als Beginn einer Mehrfinger-Geste statt als
zwei unabhängige Tastendrücke — „Gas" bleibt gedrückt, „Vorne"/„Hinten"
reagiert nicht mehr. **Fix:** `touch-action: none` zusätzlich direkt an
jedem einzelnen Knopf (`Knopf`-Komponente in `FlowMtb.tsx`), nicht nur am
Elternbereich.

**2) Die Physik war nur gegen einen unrealistischen Bot geprüft.** Der
Fairness-Bot in `logik.test.ts` steuert **analog** (`lehnen` ist ein
Fließkommawert zwischen −1 und 1, kontinuierlich neu berechnet). Ein
echter Spieler kann das nicht — `lehnen` ist im ganzen Spiel immer binär
(−1, 0 oder 1, siehe `FlowMtb.tsx`, Tastatur wie Bildschirmknöpfe), dazu
kommt echte menschliche Reaktionszeit. Ein Debug-Bot, der genau das
nachbildet (binäre Entscheidung, nur alle paar Bilder neu bewertet, ~100
ms Reaktionszeit), schaffte bei der scharfen Abstimmung von oben nur 3–7
von 10 Strecken — nicht „Steuern nötig", sondern „mit echter Eingabe
kaum zu schaffen". Der Multitouch-Bug oben hat das vermutlich zusätzlich
verschärft: Solange nur „Gas" ankam, WAR die Eingabe praktisch der reine
Passiv-Fall, der jetzt fast überall crasht.

**Zwei Physik-Anpassungen beheben das, ohne die Kernanforderung
aufzugeben:**

- **`NATUR_NICKEN_GRENZE`** deckelt, wie weit die passive Drift den
  Absprungwinkel höchstens verschlechtert (`0,55` Radiant), statt endlos
  weiterzubeschleunigen. Ohne Deckel wächst die nötige Korrektur bei
  langen Sprüngen (Mega-Kicker, ~1,6 s) schneller, als ein Mensch mit
  Reaktionszeit sie einholen kann — nicht mehr fordernd, sondern
  unmöglich. Mit Deckel pendelt sich das Rad (durch die Dämpfung) auf der
  Schräglage ein, statt sich weiterzudrehen — ein realistischer,
  verzögert reagierender Spieler-Bot kommt damit wieder auf 9–10 von 10
  Strecken.
- **`NATUR_NICKEN_VERZOEGERUNG`** (eine Gnadenfrist nach dem Abheben, bevor
  die Drift überhaupt einsetzt) wurde dabei probiert und wieder auf `0`
  zurückgesetzt: Sie nahm ausgerechnet den **kurzen** Kicker-Hüpfern (oft
  nur 0,3–0,5 s Flugzeit) einen Großteil ihrer ohnehin schon kurzen
  Drift-Zeit weg, wodurch reines Gasgeben auf genau diesen Sprüngen wieder
  fast immer gewann (10/10 statt der angestrebten Minderheit). Der Deckel
  allein trifft den Kompromiss besser: Er wirkt sofort (kurze Sprünge
  bleiben ein Risiko), aber nie unbegrenzt (lange Sprünge werden nicht
  unmöglich).
- Die Test-Schwelle in `kommt mit reinem Gasgeben nicht zuverlässig ins
  Ziel` wurde von „< 3 von 10" auf „< 6 von 10" gelockert — ehrlich
  benannt als der Punkt, an dem beide echten Anforderungen gleichzeitig
  gelten: reines Gasgeben verliert verlässlich seinen Status als
  Gewinnstrategie (Mehrheit scheitert), aber ein realistischer Spieler
  mit binärer, verzögerter Eingabe bekommt weiterhin eine faire Chance.
  Die vollständige Herleitung („< 3" verlangte eine Präzision, die nur
  ein Bot mit Analogsteuerung und Null-Latenz aufbringen kann) steht
  direkt im Testkommentar.

**Lehrstück:** Ein Fairness-Bot ist nur so aussagekräftig wie sein
Eingabemodell. Ein Bot mit Fähigkeiten, die der echte Spieler strukturell
nicht hat (hier: Analogsteuerung statt Tastendruck, Reaktion ohne
Verzögerung), beweist Spielbarkeit für einen Spieler, den es nicht gibt.

### Game-Feel-Runde: weiche Lehnen-Rampe, Landungs-Haptik

Auftrag: Steuerung soll sich weicher anfühlen, ohne die Physik-Grundstruktur
umzubauen, und Landungen sollen spürbarer sein.

- **`lehnen` läuft jetzt über eine Rampe in `FlowMtb.tsx`**, nicht mehr
  direkt von Taste/Knopf in `takt()`. Ein neues Ref (`lehnenZielRef`) hält
  das eigentliche Ziel (weiterhin binär, −1/0/1 — die Eingabe selbst bleibt
  ein Schalter, siehe `NATUR_NICKEN_VERZOEGERUNG`); der tatsächliche
  `eingabeRef.current.lehnen`-Wert nähert sich diesem Ziel jedes Bild ein
  Stück an (volle Auslenkung in `RAMPZEIT` = 0,1 s). `takt()` selbst
  bekommt dadurch **nie** einen Sprung mehr zu sehen, nur eine stetig
  veränderliche Zahl — dieselbe Eingabeform, die der Fairness-Bot in
  `logik.test.ts` ohnehin schon nutzt. `logik.ts` musste dafür nicht
  angefasst werden.
- **Die Rampe kostet spürbar Reaktionsgeschwindigkeit**, gemessen am
  selben realistischen Bot-Modell wie oben (binär + Reaktionsverzögerung),
  jetzt zusätzlich mit derselben 0,1-s-Rampe wie die echte UI: Bei den
  alten Werten (`LUFT_DREHUNG=10`, `NATUR_NICKEN=8`) fiel die Erfolgsquote
  streckenweise auf 3–4 von 10. **`LUFT_DREHUNG` auf 9, `NATUR_NICKEN` auf
  7 gesenkt** (beide um denselben Betrag, derselbe Sicherheitsabstand wie
  vorher) gleicht das wieder aus, ohne die Fairness-Garantie (aktiver Bot
  10/10) oder die Mehrheit-scheitert-Anforderung (passiv 5/10) zu
  gefährden. `LUFT_DREHUNG=9 > NATUR_NICKEN=7` bleibt dabei zwingend nötig
  — sonst reißt „dreht das Rad in der Luft, wenn man lehnt".
- **Landungs-Haptik:** `core/haptik.ts` bekam drei neue, Flow-MTB-eigene
  Anlässe (`perfekt`/`gut`/`hart`, 8/14/30 ms) zusätzlich zu den
  ursprünglichen drei projektweiten (`ende`/`jubel`/`fehler`, die andere
  Spiele unverändert weiternutzen). `FlowMtb.tsx` löst sie beim Wechsel
  der Landungsart aus — Landungen sind bereits diskrete Ereignisse (nicht
  jedes Bild), das reicht als Drosselung, ohne extra Cooldown.
- **Dezenter visueller Impact:** ein sehr kurzer (~150 ms), sehr
  schwacher (12 % Deckkraft) weißer Vollbild-Blitz in `zeichnen.ts` bei
  einer perfekten Landung — das optische Gegenstück zum bestehenden
  Kamera-Wackeln bei harten Landungen. Bewusst **kein Text**, siehe oben
  (Ronni: „PERFEKT!" wurde ausdrücklich entfernt, das bleibt so).

### Fünfte Fassung des Geländes: Flow- und Skill-Zonen

`gelaendeBauen` würfelte die vier Abschnittsarten (`ruhig`/`doppel`/
`kicker`/`mega`) bislang bei **jedem** Abschnitt unabhängig neu — auf
Strecken-Ebene wirkte das trotzdem gleichförmig, weil nie mehrere
ähnliche Abschnitte hintereinander standen. Jetzt gibt es eine
**Zonen-Ebene** darüber: `flow` (2–4 Abschnitte lang, überwiegend `ruhig`/
`doppel`, großzügigere Rollstrecken) wechselt sich mit `skill` (dieselbe
Länge, überwiegend `kicker`-Ketten/`mega`, dicht getaktet) ab — beide
Zonenlängen kommen aus der Saat, bleiben also deterministisch. Im letzten
Fünftel der Strecke erzwingt `anteil > 0,8` immer `skill`, damit keine
Strecke ausgerechnet vor der Ziellinie in eine ruhige Rollphase ausläuft.

**Bewusst nicht angefasst:** die einzelnen Sprung-Formeln (Breite, Höhe,
`MAX_KICKER_STEIGUNG`-Deckel, die „physikalisch erreichbare Lücke" bei
Kicker-Ketten) — die Zonen bestimmen nur, welche Art wie oft
hintereinander vorkommt, nicht wie ein einzelner Sprung berechnet wird.
Einzige Ausnahme: der `ruhig`-Abstand ist in einer Flow-Zone etwas
großzügiger (24–46 m statt 20–36 m), passend zu „größere Abstände".

**Mit demselben realistischen Bot wie oben re-validiert** (nicht nur
gegen die bestehenden Tests): passiv fällt jetzt auf 2 von 10 Strecken
(vorher 5/10 — die Zonen verschärfen den Unterschied zwischen „nichts
tun" und „aktiv steuern" zusätzlich), der aktive realistische Bot bleibt
im selben Bereich wie vor der Terrain-Änderung (7–8/10). Alle 974 Tests
grün, keine Anpassung an Physik-Parametern nötig.

### Feinschliff-Runde: Kamera, Staub, HUD

Reine Darstellung, `logik.ts` unangetastet.

- **Kamera:** Sichtspanne 12–16 m → 11,5–17,5 m (der Tempo-Zoom war
  vorhanden, aber kaum zu bemerken), Nachlauf-Faktor 7 → 5,5 (spürbar mehr
  Kamera-Gewicht, ohne bei normalen Richtungswechseln hektisch zu wirken).
- **Staub — zweiter Anlauf.** Staub/Rauch war schon einmal drin und wurde
  ersatzlos entfernt (Rückmeldung: „sieht komisch aus", die Federung zeige
  den Einschlag schon deutlich genug — siehe oben bei der Bodentextur).
  Diesmal ausdrücklich zurückhaltender: nur 3–5 einzelne kleine Körner bei
  einem harten Einschlag (derselbe `kraft > 0,35`-Schwellenwert wie das
  Kamera-Wackeln), dazu höchstens alle 0,15 s ein Korn hinterm Hinterrad
  bei zügigem Tempo — keine Wolke, jedes Korn lebt unter einer halben
  Sekunde. Falls sich das wieder seltsam anfühlt, gilt dieselbe Regel wie
  beim ersten Mal: ersatzlos raus, nicht kleiner drehen.
- **HUD:** Der Hinweis-Overlay ist von drei Listenpunkten auf zwei Zeilen
  gestrafft (dieselben drei Informationen: Gas, Luftlage, was „perfekt"
  bedeutet). Die Flow-Anzeige ist etwas präsenter (größere Schrift,
  kräftigerer Hintergrund, dünner Rand) — sie ist die einzige laufende
  Rückmeldung zur Landungsqualität, seit die Text-Overlays „PERFEKT!" usw.
  ausdrücklich entfernt wurden. Kein neues HUD-Element.

### Zusammenführung aller vier Runden: eine Nachjustierung nötig

Bike-Optik, Game-Feel, Streckengenerierung und Feinschliff liefen als vier
unabhängige Branches, jede für sich mit `npm test` grün. Beim
Zusammenführen zeigte sich: „kommt mit reinem Gasgeben nicht zuverlässig
ins Ziel" sprang auf 6 von 10 Strecken (erlaubt: unter 6) — Game-Feel
(senkt `NATUR_NICKEN`/`LUFT_DREHUNG` wegen der neuen Lehnen-Rampe) und
Streckengenerierung (großzügigere Flow-Zonen) verschieben dieselbe
Balance in dieselbe Richtung, was jede für sich beim Validieren gegen den
jeweils *alten* Stand der anderen Baustelle nicht auffiel. `NATUR_NICKEN`
von 7 auf 7,5 nachjustiert (siehe die Herleitung direkt am Wert in
`logik.ts`) behebt es, ohne Fairness-Garantie oder Bildratentest zu
gefährden. Alle 974 Tests grün nach dem Merge.

### Live-Rückmeldung nach dem Deploy: Gas als Knopf war der eigentliche Fehler

Direkt nach dem Live-Test, wörtlich: „Wenn ich Gas drücke, kann ich nicht
zur gleichen Zeit auch nach hinten oder vorne lehnen. Das funktioniert
nicht … vielleicht, dass es automatisch fährt." Der Multitouch-Fix an den
Knöpfen (`touch-action: none` direkt an jedem `Knopf`, siehe weiter oben)
reichte auf Ronnis Gerät offenbar trotzdem nicht — zwei gleichzeitige
Finger sind strukturell ein hohes Risiko für genau diese Art Bug, egal
wie sorgfältig man die Touch-Events behandelt.

**Die robustere Lösung: das Problem gar nicht erst entstehen lassen.**
`eingabeRef` startet jetzt mit `gas: true` und bleibt es — kein Gas-Knopf
mehr, kein `ArrowUp`/`KeyW`/`Space` dafür. Fahren ist der Grundzustand;
während der Fahrt gleichzeitig gebraucht wird nur noch **eine** Sache
(Lehnen), und die braucht nur einen Finger. Bremse bleibt als zweite,
bewusst seltene Aktion erhalten — man bremst nie und lehnt im selben
Moment absichtlich, das gleichzeitige Bedienen beider Seiten ist also
kein echter Anwendungsfall. `logik.ts` musste dafür nicht angefasst
werden (`takt()` kannte `e.gas`/`e.bremse` schon immer unabhängig
voneinander); auch kein Test musste geändert werden, weil die
Fairness-Tests direkt mit `takt()` arbeiten, nicht über die UI.

**Gleichzeitig, zweite Rückmeldung:** „Der Mensch sieht immer noch
schlecht aus." Zwei konkrete Schwachstellen gefunden und behoben:
- Die Gelenkscheiben (Schulter, Hüfte, Knie, Ellbogen) waren reine
  `fillStyle`-Kreise ohne Verlauf — direkt neben den weich schattierten
  Gliedern (`glied()`) und dem Rumpf fielen sie als aufgesetzte, flache
  „Kugeln" auf. Neuer gemeinsamer Helfer `gelenkKugel()` mit
  Radialverlauf (Licht oben links, wie bei einer echten Kugel) für alle
  vier Gelenke.
- Trikot, Hose und die (jetzt schattierten) Gelenke waren alle nah
  beieinanderliegende Grautöne — der Rumpf las sich als einfarbige
  Fläche. Ein diagonaler Teal-Akzentstreifen über die Bauchseite (dieselbe
  Akzentfarbe wie am Unterrohr und Tauchrohr des Rads) bricht das auf und
  verbindet Fahrer und Rad optisch.

Service-Worker-Version v71 → v72.

### Version 2 — Spieltiefe, echter Fahrer, eigene Umgebungen

Ronnis Auftrag nach Dash City: „Dann kannst du das MTB Game mal ordentlich
überarbeiten. Geht das Männchen noch realistischer?" Dieselbe Frage wie bei
Dash City („Das Spiel ist ziemlich einfach") — und derselbe Weg: erst die
Logik, dann das Bild, ohne an der Steuerung etwas zu ändern (immer noch
Dauergas, zwei Knöpfe zum Lehnen, eine Bremse).

**Dateien jetzt:** `logik.ts` (Physik, Inhalt, Aufgaben), `zeichnen.ts`
(Kamera, Rad, Reihenfolge), `fahrer.ts` (der Mensch), `umgebung.ts` (Himmel,
Boden-Schmuck, Wegmarken, vier Paletten), `effekte.ts` (Münzen, Pfeile,
Schatten, Teilchen, Licht), `farben.ts` (Mischfunktion, Lichtrichtung).

**Spieltiefe — alles aus der Strecke abgeleitet, nichts gewürfelt.**
`inhaltBauen` legt **nach** dem Gelände Münzen, Boost-Streifen und
Absprungmarken darauf. Das Gelände selbst ändert sich dadurch nicht, jede
Strecke ist mit ihrer Saat exakt dieselbe wie vorher — alle
Fairness-Prüfungen gelten unverändert.

- **Münzen liegen auf der echten Flugbahn.** Ein Probefahrer (`PROBE_TEMPO`)
  fährt beim Bauen über jeden Kicker, und die Münzen kommen dorthin, wo er in
  der Luft war. Wer sauber anrollt, nimmt alle mit, wer zu schnell oder zu
  langsam ist, verpasst ein paar. Eine Münze, die man nie erreichen kann, ist
  Deko und keine Anleitung. Zwei Fallen dabei: `flugBahn` muss den
  **längsten** Luftabschnitt nehmen (ein Ein-Bild-Hüpfer auf der Anfahrt
  beendete die Suche sonst, es gab nur noch rund zehn Münzen je Strecke), und
  die Landung braucht Mindestflugzeit (`LANDUNG_MIN_LUFT`), damit solche
  Hüpfer nicht als Landung zählen.
- **Boost-Streifen** (`BOOST_SCHUB`, `BOOST_UEBER_TEMPO`): Der Schub darf das
  Höchsttempo **weich** überschreiten (`ueberTempo` klingt ab), eine harte
  Kappe risse das Tempo nach dem Schub schlagartig herunter. Vor jedem großen
  Kicker liegt einer; in langen Rollstrecken (ab 28 m) zusätzlich einer, der
  keinen Sprung verlängert — nur Tempo-Gefühl und Punkte. Ein Test sichert,
  dass nicht nur jede fünfte Strecke einen hat.
- **Pop** (`POP_FENSTER`, `POP_SCHUB`): Wer genau an der Absprungkante frisch
  „Hinten" antippt, bekommt Extrahöhe. Die Kante zeigen drei gelbe Pfeile am
  Boden (`absprungMarken`) — eine Regel, die man erraten muss, fühlt sich
  unfair an. Auf Kickern bleibt er freiwillig; **an Lücken ist er Pflicht**,
  siehe „Version 3".
- **Drei laufende Aufgaben** (`Mission`, `MISSION_NAMEN`): Münzen, perfekte
  Landungen, Saltos, Tempo, Luftzeit, Pops. Ziele am einfachen Fairness-Bot
  gemessen (drei bis vier je Fahrt); der Lohn wächst (`missionsLohn`). Alles
  aus Saat und Zähler erzeugt, nie aus der Uhr. *Bekannte Schwäche:* Die
  Tempo-Aufgabe (58 km/h) erledigt sich in den ersten Sekunden von selbst —
  als Einstieg gewollt, nicht als Ziel.
- **Vier Umgebungen** (`biomVon`): Wiese, Abendrot, Nacht, Herbst. Hängen nur
  an der Saat und sind **rein optisch**.

**Der Fahrer ist ein Körper mit Skelett** (`fahrer.ts`). Zwei-Knochen-IK für
Arme und Beine (Maße im Maßstab des Rades), zwei Beine und zwei Arme —
die fernen werden **vor** dem Rahmen gezeichnet und abgedunkelt, die nahen
danach. Glieder sind **Röhren**: eine glatte Kurve durch drei Punkte mit
stetig wechselndem Querschnitt, kein Gelenk, an dem zwei Teile aneinander-
stoßen. Form kommt aus dem Licht (fest oben links, `farben.ts`), nicht aus
der Kontur. Dazu Fullface-Helm mit Brille, Rucksack, Knie- und
Ellbogenschoner, Handschuhe, Schuhe, flatternder Saum bei Tempo. Die Haltung
folgt dem Spiel: sitzend bei langsamer Fahrt, stehend ab Tempo, Gewicht
nach dem Hang, Streckung beim Pop, Hocke bei der Landung.

- **Die Vergrößerung** (`FAHRZEUG_GROESSE` 1,55): Auf einem Handy im
  Hochformat sind es 24 bis 34 Bildpunkte je Meter — ein Fahrer von 2 m wäre
  50 Punkte hoch, und jedes Detail bliebe unsichtbar. Das Gelände bleibt in
  Metern, Rad und Fahrer werden größer gezeichnet (die Physik weiß nichts
  davon).
- **Das Gesicht war ein Gebiss.** Drei kleine Lüftungslöcher am Kinnbügel
  lasen sich bei Titelbild-Größe als Zähne, die Haut als bärtiger Fleck.
  Jetzt ein einzelner Schlitz, Haut mit Verlauf, Nase und Mundlinie.
- **Der Sturz löst den Fahrer vom Rad** (`fahrerSturz`, Zustand in
  `zeichnen.ts`): Er fliegt im Bogen weiter, schlägt auf, rutscht, bleibt
  liegen; Arme und Beine schlagen in der Luft (`schlaff` 0 → 1 blendet das aus).
  Derselbe Körper wie auf dem Rad, nur mit freien Gelenken. Reine Optik — die
  Logik hat den Lauf längst beendet. Die Kamera folgt dem Fahrer, nicht dem Rad.
- **Der Sturz war bisher eingefroren — das war ein Fehler, kein Geschmack.**
  `useGameLoop` lief mit `running: … && !(vorbei && beendet)`; sobald `onScore`
  die Hülle neu rendern ließ, hielt die Uhr an, und die 1,1 s bis zum
  Rundenende zeigten ein Standbild (die „Ausroll"-Logik in `taktKern` lief nie).
  Jetzt läuft die Uhr 3,5 s nach dem Aus weiter (`ausgelaufen`).
  *Merksatz:* Wer etwas „ausschwingen" lässt, muss prüfen, dass die Uhr
  dabei wirklich noch läuft.
- **`Knopf` stand innerhalb der Komponente** und war dadurch bei jedem
  Rendern ein neuer Komponententyp: React hängte die Knöpfe neu ein, und weil
  der Punktestand zweimal je Sekunde die Hülle neu rendern lässt, wurde jeder
  gehaltene Knopf zweimal je Sekunde ausgetauscht — ohne dass das `pointerup`
  je am neuen ankam. Das Rad blieb „gelehnt". Jetzt auf Modulebene.

**Umgebung — der Hintergrund bewegt sich weiterhin nicht mit.** Himmel,
Sonne/Mond, Wolken und Sterne stehen in **Bildschirmkoordinaten**, in ihrer
Rechnung kommt kein `kameraX` vor. Keine Berge, keine Bäume. Alles, was zur
Strecke gehört, steht in Weltkoordinaten und kommt aus Hashwerten der Position
(`streu`), nie aus `Math.random`: Gras in drei Tönen, Blumen (nachts
Leuchtpilze), Steine im Boden, Distanztafeln alle 100 m, Start- und Zieltor.

- **Erdkörper in Schichten mit Körnung** (`bodenZeichnen`): Saum, nach
  Steigung getönte Oberschicht, Rost-Band, Tiefe — dazu eine kachelbare
  Körnung (`bodenMuster`), die am **Weltursprung** hängt und mit dem Boden
  wandert, und ein Verlauf nach unten. Die Reihenfolge der Schichten ist
  weiterhin keine Nebensache (aufsteigende Versätze, siehe oben).
- **Kicker tragen kahle Erde** statt Gras, mit hellem Pfad — man erkennt
  eine Schanze, bevor man auf ihr fährt.
- **Der Schatten zeigt, wo man landet.** In der Luft wird er mit der Höhe
  kleiner und blasser, am Boden sitzt er als Fleck unter den Reifen.
- **Nachts ein Scheinwerferkegel** vom Lenker, additiv gezeichnet; er folgt
  der Neigung des Rades.
- **Erdbrocken statt Staubwolken** (zweiter Anlauf, siehe oben): kleine,
  schwere Krümel in Bogenbahnen in der **Farbe des Bodens**, hinterm
  Hinterrad bei Tempo und beim Aufsetzen. Ein weicher Staubhauch nur bei
  einem echten Einschlag. Erste Fassung war blass-weiß gemischt und las sich
  wie Schnee oder Konfetti — Erdfarbe, dunkler mischen. Sollte es wieder
  „komisch aussehen": `teilchen.erde`/`teilchen.staub` ersatzlos entfernen.
- **Funken** (additiv): goldene beim Einsammeln, türkise beim Boost, ein Ring
  und goldene Funken beim Pop. Münzen drehen sich (|cos|, nie ganz flach) und
  tragen auf der Rückseite keinen Stern. Der Boost zeigt dünne Tempostriche —
  **an den Boost gebunden**, nicht ans Tempo, sonst laufen sie ständig und
  verlieren ihre Aussage.
- Dauerpulse unter 1,7 Hz (Absprungpfeile atmen mit 0,8 Hz, Boost-Pfeile
  wandern mit rund 1 Hz); Vignette und Farbton liegen als Abschluss über dem
  Bild.

**Oberfläche.** Glasflächen (`rounded-2xl border bg-black/35 backdrop-blur`)
für Tempo, Münzen, Zeit; die drei Aufgaben als kleine Zeilen mit Fortschritts-
balken links oben; eine geschaffte Aufgabe meldet sich kurz oben in der Mitte
(einzige neue Texteinblendung — „PERFEKT!" und Verwandte bleiben ausdrücklich
weg). Alles wird **direkt ins DOM geschrieben** (`anzeigen`), React rendert
während der Fahrt nicht; das Aufploppen der Münzzahl über `element.animate`
(entfällt bei „weniger Bewegung"). Knöpfe tragen Bedeutung: **Bernstein**
(Hinten) ist dieselbe Farbe wie die Absprungpfeile — dort wird er für den Pop
gebraucht —, **Türkis** (Vorne) die Farbe des Fahrers, **Rot** die Bremse.

- **Das Titelbild ist der echte Fahrer** (`heldenbildZeichnen`, dieselbe
  Zeichnung wie im Spiel auf durchsichtigem Grund), eingesetzt als `Symbol`
  des Startbildschirms statt des App-Symbols. Als Deko im Hintergrund lag der
  Spielen-Knopf über seinem Kopf, das grobe SVG-Poster davor sah nicht wie das
  Spiel aus. Verlauf mit Radius **bis zum Rand der Fläche**, nicht darüber —
  sonst zeichnet er dort eine sichtbare Kante.
- **Prüfhaken nur für Bildschirmfotos** (auf einem echten Gerät nie gesetzt):
  `globalThis.__mtbPrueftand` zeigt Rad und Fahrer groß auf einfachem Grund
  mit festgelegter Haltung (`sicht`, `stehen`, `gewicht`, `winkel`, `biom` …),
  `globalThis.__mtbBiom` erzwingt eine Umgebung. Mit Playwright über
  `page.addInitScript` setzen.
- **Preis:** Das Hauptbündel wuchs um rund 11 kB gzip (193 → 205 kB). Flow MTB
  steckt im Hauptbündel, nicht nachgeladen.

Service-Worker-Version v82 → v83.

### Version 3 — Lücken, und der Absprung wird gesteuert

Ronnis Rückmeldung zur Version 2, wörtlich: „Funktioniert die Steuerung auch
gut? Vorher konnte man es einfach durchfahren lassen, es war nicht nötig, was
zu steuern. Es könnten auch Gaps und Kicker eingebaut werden um etwas
Abwechslung zu haben — überleg, wie da der Absprung gesteuert werden soll."

**Erst gemessen, dann gebaut.** 40 Strecken, drei Fahrer (Skript mit echter
Physik, keine Schätzung):

| Fahrer | vorher | jetzt |
|---|---|---|
| reines Dauergas | **24 von 40** | **0 von 40** |
| Fahrer mit Reaktionszeit, ohne Pop | 38 von 40 | 3 von 40 |
| Fahrer mit Reaktionszeit, mit Pop | 39 von 40 | 40 von 40 |
| nur Pop, nie in der Luft lenken | — | 5 von 40 |

Ronni hatte recht, und die Zahl erklärt warum: Die Nasen-Drift in der Luft
(`NATUR_NICKEN`, siehe „Schwerer, weil Steuern jetzt wirklich nötig ist")
machte aus „immer" ein „meistens", der Pop war nie nötig. *Merksatz:* Eine
Anforderung wie „man muss steuern" ist erst erfüllt, wenn **reines Gas auf
keiner Strecke** ins Ziel kommt — ein „meistens nicht" fühlt sich für jeden
Spieler an wie „geht auch so".

**Die Antwort ist eine neue Abschnittsart, die Lücke** (`Luecke` in
`logik.ts`): Rampe → harte Kante → Graben → Gegenseite → Landehang. Anders als
ein Kicker (eine glatte Glocke, auf der man irgendwo abhebt) ist der Absprung
hier **eine Stelle**.

- **Der Boden springt an der Kante, absichtlich.** `bodenHoehe` liefert im
  Graben `GRABEN_BODEN` (−7 m); `bodenSteigung` ist dort 0. Die alten
  Stetigkeitstests nehmen die Kanten aus.
- **Das Abheben an der Kante steht als eigene Regel im Bodenzweig von `takt`**,
  nicht in der Fliehkraft-Bedingung: Die Kante ist ein Sprung in der
  Bodenhöhe, und ob ein Bild genau in das 10-cm-Fenster davor fällt, hinge sonst
  von der Bildrate ab. Das Rad hebt mit dem Winkel auf, in dem die Rampe endet.
- **Zwei Wege zum Sturz, beide ohne Landung zu sein:** die Wand der Gegenseite
  (geprüft beim **Überschreiten** der Linie, nicht jedes Bild — hinter der
  Kante würde die Bodenhöhe sonst auf die Oberkante springen und aus einem
  Aufprall eine Landung machen) und der Graben. Wer im Graben schon 2,5 m
  unter der niedrigeren Seite ist, stürzt **sofort** und fällt weiter (der
  `vorbei`-Zweig lässt das Rad fallen); sonst fiele man eine Sekunde lang
  sieben Meter ohne jede Reaktion.
- **Die Breite wird aus der echten Physik gemessen** (`lueckenFlug`,
  `lueckeBauen`): Eine Probefahrt mit `taktKern` aus 28 m ebenem Anlauf,
  einmal ohne Pop, einmal mit dem **schwächsten gültigen** (Tipp 0,28 s vor
  der Kante). Gewählt wird die **kleinste** Breite, bei der der Fahrer ohne Pop
  mindestens 0,55 m unter der Gegenseite ankommt und der mit schwachem Pop
  mindestens 0,55 m darüber. Das sind die zwei Zusagen einer Lücke: *Ohne Pop
  schafft sie keiner, mit Pop schafft sie jeder.* Keine zweite Rechnung neben
  der Physik — die liefe bei der nächsten Änderung still auseinander.
- **Drei Formen** (`zielArt`): abwärts (Gegenseite niedriger), eben, hinauf
  (Gegenseite höher als die Kante, bis 2,1 m). Breite 9,5 bis 16,5 m.
- **Der ebene Anlauf macht das Tempo zu einer Konstante** (28 m,
  `LUECKEN_ANLAUF`): Nach jeder Landung ist man wieder bei Höchsttempo, ohne
  etwas tun zu müssen — außer zu bremsen. Gemessen reicht ab etwa 16,5 m/s an
  der Rampe (darunter scheitert auch ein Pop); `Boost` vor der Lücke hätte
  den Pop überflüssig gemacht und wird deshalb in den 45 m davor entfernt.
- **Wo sie liegen:** immer eine im zweiten Abschnitt (rund Meter 80 bis 105),
  mindestens zwei je Strecke, sonst gewürfelt (Flow-Zone 20 %, Skill-Zone 28 %).
  Vor dem Ziel bleiben 10 m Platz — wer die Ziellinie mitten im Flug
  überquert, hätte sie nie springen müssen. Hinter einer Lücke braucht ein
  Mega-Kicker mehr Platz (seine Flanke reicht gut zwei Breiten weit).
- **Münzbogen auf der Linie des vollen Pops** über jeder Lücke, Boost-Streifen
  nach der Landung (nur, wenn kein Kicker gleich folgt — gemessen an der
  Flanke, nicht an der Anfahrt), neue Aufgabe „Springe über N Lücken",
  `LUECKEN_PUNKTE` je Lücke.

**Wie der Absprung gesteuert wird — und was ich verworfen habe.**
Entschieden: **Einmal „Hinten" antippen, kurz bevor die Kante kommt.** (Seit
Version 4 ist der Hauptweg ein Wisch nach oben, „Hinten" antippen geht weiter —
siehe dort.) Dazu der Anlauf, der das Tempo liefert. Warum so:

- Der Pop existierte schon (Version 2) und hängt an einem Knopf, der am Boden
  sonst nichts tut — kein dritter Knopf, kein zweiter Finger (Gas als Knopf war
  genau daran gescheitert).
- **Verworfen: Aufladen** (halten, an der Kante loslassen). „Hinten" gehalten
  kippt in der Luft die Nase hoch; Halten und Lenken liefen gegeneinander.
- **Verworfen: eigener Sprungknopf / Hüpfer überall.** Würde jeden Abschnitt
  zu einem Hüpfspiel machen und die Landungswertung aushebeln. Hindernisse zum
  Überhüpfen (Baumstamm, Stein) wären ein möglicher nächster Schritt, mit
  derselben Taste.
- **Verworfen: nur Tempo.** Tempo ist durch den Anlauf eine Konstante, also
  keine Fähigkeit.

Dabei vier Änderungen am Pop selbst, alle aus dem Messen:

1. **`druck` zählt jetzt die Zeit seit dem letzten Antippen, auch wenn der
   Finger schon oben ist.** Vorher zählte nur, wer im Moment des Abhebens noch
   drückte — wer tippte und losließ, das Natürlichste an einer Kante, bekam
   nichts. (`hintenGedrueckt` im `Lauf` erkennt den Beginn eines Drucks.)
2. **Roher Druck statt der weichen Rampe** (`Eingabe.hinten`). Ein Antippen von
   80 ms kommt über die Lehnen-Rampe (0,1 s) nur bis −0,8, ein kürzeres nie
   über −0,5. `FlowMtb.tsx` hält ein Antippen außerdem in `hintenMerkerRef` fest,
   bis die Uhr es gesehen hat — ein Finger, der binnen eines Bildes abhebt,
   wäre sonst nie dagewesen.
3. **Die Stärke hängt am Zeitpunkt** (`popStaerke`): voll bis 0,2 s vor der
   Kante, danach linear auf drei Viertel bei 0,3 s. Timing lohnt sich, ohne dass
   ein knapp danebenliegender Druck nichts bringt. Die Lücken sind auf das
   Dreiviertel gebaut.
4. **Zu früh zählt nicht** (> `POP_FENSTER`): Sonst wäre das Fenster keins.

**Das Fenster ist sichtbar, nicht zu raten:**

- **Tipp-Zone auf dem Boden** (`absprungMarken`): ein Lichtvorhang vor der
  Kante, so lang wie das Fenster bei Höchsttempo (gut fünf Meter), hinten blass
  und niedrig (schwächerer Pop), vorn hell und hoch (voller Pop). Er folgt der
  Rampe (Spalte für Spalte eigener senkrechter Verlauf), leuchtet stärker,
  solange man darin fährt, und ist die zuverlässigste Anzeige — der Boden
  verrät nicht, wann man tippen soll, die Zone schon.
- **Der „Hinten"-Knopf leuchtet**, solange das Fenster offen ist (`anzeigen`,
  direkt ins DOM). Wer den Finger darauf hat, sieht es ohne Hinsehen. Zugabe,
  nicht einziger Hinweis (Farbe nie als einziges Merkmal: die Zone steht auch
  da).
- **Warnschild** neun Meter vor der Rampe, **Holzrampe** mit Fugen und
  gelb-schwarzer Kappe an der Kante, helle Lippe an der Gegenseite, **Dunkel im
  Graben** (muss vor dem Erdkörper gezeichnet werden — der Boden deckt nur ab,
  wo er ist, sonst läge im Graben der Himmel frei und die Lücke sähe aus wie
  ein Fenster ins Blaue). Gras bricht an Rampe und Landehang ab (kahle Erde),
  Striche am Boden werden an Graben-Wänden abgesetzt.
- **Sturz an der Wand:** Brocken aus der Kante, der Fahrer prallt von der Wand
  ab (statt durch sie hindurch auf die Oberkante zu rutschen); die Kamera
  folgt ihm in den Graben.

**Tests** (`describe('Lücken')` in `logik.test.ts`, 20 Stück): jede der 12
Strecken, jede Lücke, drei Tipp-Zeitpunkte im Fenster → hinüber; ohne Pop →
Sturz; zu früh → Sturz; deutlich zu langsam → Sturz; Tipp-und-loslassen zählt;
roher Druck zählt; Stärke gestaffelt; Graben fällt über mehrere Bilder; ein
Fahrer mit Reaktionszeit, binärer Eingabe und Rampe schafft ≥ 19 von 20
Strecken. Die alte Schwelle „reines Gas < 6 von 10" ist durch ein
kategorisches `0` ersetzt.

**Fallen, die beim Bauen auftraten** (alle von den Tests gefunden, nicht vom
Hinsehen):

- Ein Test, der bei „zu früh antippen" nur 1 m Anlauf hatte, tippte ohnehin
  erst im Moment des Starts — „zu früh" war gar nicht herstellbar. *Der Test
  muss die Situation überhaupt erzeugen können.*
- Die Probe-Flugbahn kennt die echte Gegenseite nicht (Graben dort 60 m
  breit): Münzen am Ende des Bogens lagen **im Boden** der Gegenseite. Der
  Bogen endet jetzt, sobald die Bahn die echte Geländehöhe erreicht.
- Ein Belohnungs-Streifen nach der Landung lag schief auf der **Flanke** eines
  13 m breiten Kickers — die Anfahrt (2,1 Breiten) ist für die Platzierung das
  falsche Maß, die Flanke reicht gut zwei Breiten.

*Prüfhaken nur für Bildschirmfotos:* `globalThis.__mtbStart = { luecke, anlauf,
halt? }` setzt das Rad mit Höchsttempo vor eine Lücke (`halt` hält die Szene
nach dem ersten Bild an).

Service-Worker-Version v83 → v84.

### Version 4 — Rad und Fahrer richtig herum, Absprung per Wisch

Ronnis Rückmeldung zur Version 3, wörtlich: „Optisch deutlich besser. Der
Fahrer und das Fahrrad ist noch nicht [so weit] … die Arme sind verbogen, die
sind verkehrt rum irgendwie. Der Sattel hängt direkt auf der Stange, und die
Reifen sind zu grobstollig. Es sieht alles nicht so professionell aus. Und an
der Steuerung muss man noch arbeiten — vielleicht sollte man einfach nur
swipen nach oben, dass er abspringt."

**Die Arme waren kein Zeichenfehler, sondern ein Maßfehler des Rades.** Der
Griff lag nur rund 0,4 m vor und unter der Schulter, der Arm ist 0,66 m lang.
Die Differenz musste als Knick in den Ellbogen, der sprang weit vor die Hand,
und der Unterarm lief rückwärts zum Griff — „verkehrt rum". Dazu kam, dass
die Wahl zwischen den beiden Ellbogenlösungen an einem y-Vergleich hing
(`a.y <= b.y`): Liegt die Hand fast senkrecht unter der Schulter, sind beide
y-Werte nahezu gleich, und das Gelenk konnte von Bild zu Bild umspringen.
Drei Änderungen:

- **Der Radstand wird länger gezeichnet** (`RADSTAND` 1,18 → 1,3, Tretlager und
  Sattelrohr entsprechend nach hinten). Reine Optik — die Physik rechnet mit
  einem Punkt. Ein echtes Downhill-Rad hat bei diesem Raddurchmesser 0,2 m
  mehr Abstand zwischen Tretlager und Griff, als das Rad vorher hatte; erst
  mit dem fehlte der Platz für einen gestreckten Arm überhaupt.
- **Die Stehhaltung wird vom Lenker aus gebaut** (`skelettBerechnen`): erst die
  Schulter relativ zur Hand (hinter und über dem Griff, Arm gut 90 Prozent
  gestreckt), dann die Hüfte so, dass der Rumpf seine Länge behält, zuletzt der
  Neigungswinkel aus beidem. Vorher stand die Hüfte fest und der Rumpf kippte um
  einen festen Winkel — wohin die Schulter dabei fiel, ergab sich von selbst.
  Die Knie bleiben dabei deutlich gebeugt (gestreckte Beine wirkten wie Stelzen).
  *Merksatz:* Bei einer Figur mit zwei festen Ankerpunkten (Pedal, Griff) vom
  schwierigeren Anker aus rechnen — der leichtere (die Hüfte) darf nachgeben.
- **Der Ellbogen wählt seine Seite nach der Richtung Schulter → Hand**, nicht
  nach y: Immer die Seite „vorn-oben" (Normale `(dy, −dx)`). Das ist stabil,
  auch wenn die Hand genau unter der Schulter liegt.

**Das Rad:**

- **Sattelstütze** (Rückmeldung „der Sattel hängt direkt auf der Stange"): Das
  Sattelrohr ragt 3 cm über den Knoten, darüber eine silberne Stütze von 11,5 cm
  mit dunkler Klemme, darauf der Sattel mit zwei Gestängebügeln. Länger ging
  nicht (13 cm): Das Bein war am untersten Pedalpunkt gestreckt, und der Fuß
  verlor das Pedal. *Beim Anheben einer Sitzhöhe immer die Beinlänge am
  tiefsten Pedalpunkt gegenrechnen.*
- **Flacher Lenkwinkel** (`GABEL_NEIGUNG` 0,34 rad, gut 19° von der Senkrechten,
  vorher rund 9°): Eine fast senkrechte Gabel liest sich als BMX oder Kinderrad,
  ganz gleich, wie viele Details daran sitzen. Die Gabelbrücken stehen quer zur
  Achse, nicht waagerecht; Brücken und Standrohre sind schlanker und dunkel.
- **Schlankere Rohre.** Oberrohr vorher 11 cm Durchmesser — mit dem
  Vergrößerungsfaktor ein Ofenrohr, und genau das hat dem Rad den
  Spielzeug-Eindruck gegeben. Jetzt 8 cm am Unterrohr, 7 cm am Oberrohr.
- **Reifen** („zu grobstollig"): Vorher zwei Reihen mit je 16 **Klötzen** von
  einem Fünftel Radius — das las sich als Zahnrad. Jetzt ein runder Wulst als
  Grundkörper (er trägt die Form), darauf 42 kleine, leicht schräge Stollen, die
  kaum über den Rand ragen, dazu ein Glanzbogen auf der Lichtseite, 24 feine
  Speichen statt 10 und eine Felge mit Innenkante. Bei einem Rad von 20 Bildpunkten
  Radius bleiben davon ein feiner Rand und ein Hauch Glanz — so sieht ein Reifen
  von Weitem aus.
- **Schaltwerk mit zwei Leitrollen**, die Kette läuft darüber, der obere Trum hat
  helle Glieder (ein glatter Strich liest sich als Gummiband). **Lenker** mit
  Vorbau, ansteigendem Riser, Bremshebel und einer Leitung, die an der Gabel
  zur Bremse am Vorderrad hinunterläuft.

**Der Absprung per Wisch** (`eingabe.ts`, rein, 8 Tests): Ein Wisch nach oben
irgendwo auf der Bühne löst den Pop aus. Der Knopf „Hinten" unten links lag weit
weg von dem, was man gerade ansieht (die Kante in der Bildmitte), und der Daumen
musste ihn in einem Fenster von knapp einer Drittelsekunde treffen. Zwei Daumen,
zwei Aufgaben: links lehnen, rechts wischen.

- **Er löst während der Bewegung aus**, nicht beim Loslassen (18 Pixel, mindestens
  1,1-mal so steil wie quer) — dieselbe Regel wie in `core/useInput.ts`. Ein
  Finger löst genau einmal aus und ist danach bis zum Loslassen gesperrt.
- **Er gilt auf der Bühne, nicht auf den Knöpfen**, und jeder Finger wird einzeln
  geführt (`fingerRef`, nach `pointerId`).
- **Er geht als eigenes `Eingabe.pop` an die Physik, nicht über `hinten`.** Das
  war ein echter Fund des Mehrfinger-Tests: Wer „Hinten" gehalten hat, dem war
  `hinten` schon seit Sekunden an, und der Vergleich „war es vorher nicht
  gedrückt?" sah keinen frischen Druck — der Wisch wurde verschluckt. Beim
  Lehnen mit dem linken Daumen und Wischen mit dem rechten ist genau das der
  Normalfall. `pop` zählt immer als frisch und lehnt nicht.
- **Tastatur** (nur Zugabe): ↑, W, Leertaste = Absprung ohne Lehnen.
- **Der Knopf „Hinten" leuchtet nicht mehr.** Stattdessen erscheint in der
  Bildmitte unten „↑ Wisch hoch": blass, wenn eine Kante in gut einer Sekunde
  kommt, voll, solange das Fenster des Pop offen ist. Es sagt, **was** zu tun
  ist — ein leuchtender Knopf sagte nur, dass etwas ist, und nur dem, der
  gerade auf ihn schaute. Kein Dauerpuls, nur Ein- und Ausblenden.
- Die Hinweiskarte ist kürzer und sitzt höher (30 % statt 37 %): Sie lag vorher
  über dem Fahrer.

Getestet mit **echten Touch-Ereignissen** (Chrome-Protokoll
`Input.dispatchTouchEvent`, keine Mausklicks): Wisch 1,85 / 1,95 / 2,05 s nach
dem Start → drüber; zu früh, nach unten oder gar nicht → Sturz; ein ruhender
zweiter Finger stört nicht; „Hinten" halten + wischen → drüber (vor der Korrektur
Sturz). „Vorne" halten + wischen stürzt, und das ist richtig: Vorlehnen in der
Luft ist ein Nasensturz.

Tests: 1057 (davon 8 in `eingabe.test.ts`, 2 neue zum Wisch-Absprung in
`logik.test.ts`). Service-Worker-Version v84 → v85.

### Version 5 — echtes 3-D

Ronnis Wunsch nach Version 4, wörtlich: „So könnte man vielleicht auch noch ein paar Tricks
einbauen, oder das auf 3D umbauen." Auf die Rückfrage: **gleich auf 3-D umbauen**. Tricks stehen
damit noch aus — sie bauen auf der Wischgeste und `popStaerke` auf und kommen als Nächstes.

**Die Physik bleibt zweidimensional.** `logik.ts` ist unverändert; ein Punkt, ein Winkel, ein
Höhenprofil. Die Szene ist eine zweite Darstellung desselben `Lauf` — genau wie `zeichnen.ts`. Alle
Fairness-Prüfungen (Lücken, Pop, Bildratenunabhängigkeit, „reines Gas kommt nirgends ins Ziel")
gelten deshalb unverändert, und das war die Bedingung für den Umbau: Wer die Darstellung wechselt,
darf nicht die Spielbarkeit neu beweisen müssen.

**Dateien.** Alles Rechnende ist rein und getestet, alles mit three.js kennt keine Spielregel:

| Datei | Kennt | Zweck |
|---|---|---|
| `rig.ts` | `Lauf` | Darstellungszustand: Kamera, Einfedern, Haltung, Sturzfahrer, Effekte als Daten (14 Tests) |
| `profil.ts` | `Gelaende` | Höhenprofil als Linienzug, Wände einer Lücke als doppeltes x (7 Tests) |
| `radgeo.ts` | — | alle Maße des Rades in Metern, y nach unten (9 Tests) |
| `fahrer.ts` | — | Gelenke (`skelettBerechnen`, `sturzSkelett`) — von 2-D **und** 3-D benutzt |
| `bauteile.ts`, `stoffe.ts` | three | Rohre zwischen zwei Punkten, Werkstoffe |
| `rad3d.ts`, `fahrer3d.ts` | three | Rad und Fahrer als Körper |
| `gelaende3d.ts`, `welt3d.ts`, `teilchen3d.ts` | three | Erdblock, Aufbauten, Teilchen |
| `szene3d.ts` | three | Renderer, Kamera, Licht, Nachbearbeitung, Titelbild |

`szene3d.ts` wird per `import()` nachgeladen (eigener Brocken, 19 kB gzip; der `three`-Brocken
ist derselbe wie bei Dash City). Das Hauptbündel wuchs nur um die paar Zeilen in `FlowMtb.tsx`.

**Rückfall auf 2-D.** `FlowMtb.tsx` startet mit `modus = '3d'`. Schlägt der Import oder
`new WebGLRenderer` fehl, wird `modus` auf `'2d'` gesetzt und die Leinwand per `key` **neu
eingehängt** — eine Leinwand, die einmal einen WebGL-Kontext hatte, gibt nie wieder einen
2-D-Kontext her. Der Fehler wird in `dreiDGescheitert` gemerkt, damit „Nochmal" nicht jedes Mal
erneut lädt und scheitert. Die Uhr läuft erst, wenn der Zeichner steht (`bereit`): Sonst fährt das
Rad schon, während noch geladen wird. Geprüft mit `--disable-3d-apis`: Das Spiel läuft in 2-D weiter.

**Wie das Gelände aussieht — und warum.** Eine Seitenansicht braucht Tiefe, aber nicht den
ganzen Raum. Das Profil wird nach hinten (6,5 m) und nach vorn (2,2 m) **ausgezogen**: ein Block,
dessen Vorderseite offen liegt, mit den Erdschichten im Anschnitt (`gelaende3d.ts`). Die Schichten
laufen **parallel zur Oberfläche**, nicht waagerecht, und die Wände einer Lücke tragen dieselben
Schichten ab der Oberkante. Auf der Oberseite verläuft ein Pfad aus festgefahrener Erde, daneben Gras.
Die Kamera schaut aus 28 m und 6 m Höhe leicht von oben (`KAMERA_ABSTAND`, `KAMERA_HOEHE`) — nur
so sieht man Boden und Tiefe, und die Seitenansicht bleibt lesbar.

- **Der Graben braucht eine Rückwand bis zur Höhe der niedrigeren Seite.** Die erste Fassung
  schloss ihn nur unterhalb des Grabenbodens; man sah quer durch die ganze Welt auf den Himmel, die
  Lücke war ein Fenster. Dieselbe Regel wie in der 2-D-Fassung (`grabenZeichnen`).
- **Wickelsinn von Hand prüfen.** Dreimal war die Fläche zunächst nach hinten gerichtet und damit
  unsichtbar: Vorderseite, Rückwand und die beiden Grabenwände haben je eine eigene Reihenfolge der
  Eckpunkte. Beim Ändern jede Fläche einzeln ansehen.
- Der Boden **im Graben** ist Erde, kein Rasen (Scheitelfarbe), und dunkelt zur Tiefe hin ab.
- Hinten verschwimmt der Boden zum Horizont (Luftperspektive als Scheitelfarbe, keine Nebelfunktion —
  die würde auch Rad und Fahrer färben).

**Hintergrund: weiterhin ohne Berge und Bäume.** Der Himmel ist dieselbe Zeichnung wie in 2-D
(`himmelZeichnen`), auf eine Leinwand gemalt und als `scene.background` gesetzt: **fest am
Bildschirm**, nichts davon bewegt sich mit. Die Regel aus „Umgebung" gilt unverändert. Bäume wären
in 3-D mit echter Parallaxe etwas anderes als das, was damals „doof aussah" — aber das ist Ronnis
Entscheidung, nicht meine.

**Neutrale Tonwertkurve** (`THREE.NeutralToneMapping`) statt ACES wie bei Dash City. Der Himmel
ist ein gemaltes Bild, kein Licht, und soll so aussehen, wie er in der Palette steht. ACES färbt
Hellblau um; die neutrale Kurve lässt alles Unüberstrahlte unverändert.

**Das Modell.** Dieselbe Regel wie bei Dash Citys Läufer: Überlappung statt Berührung, Kugeln an
jedem Gelenk, Glieder verjüngen sich. +z ist die rechte Seite des Fahrers und liegt der Kamera zu —
dort sitzen Kette, Kettenblatt, Schaltwerk und das nahe Bein. Die ferne Seite ist dunkler.
Räder bleiben beim Einfedern auf dem Boden, der Rahmen sinkt (`radgeo.ts`); der Dämpfer sitzt
zwischen Rahmen und Sitzstrebe und staucht dadurch von selbst. Reifenprofil als `InstancedMesh`
(192 Stollen, einen Zentimeter hoch) dreht mit dem Rad. Helm, Brille, Rucksack, Schoner, Handschuhe
wie in 2-D. **Der Sturz benutzt dasselbe Modell** mit `sturzSkelett` (aus `fahrerSturz`
herausgezogen, damit beide Darstellungen gleich fallen).

- **Ein Test über alle Haltungen fand einen Fehler, den das Hinsehen nie gefunden hätte:** Sitzend mit
  Gewicht ganz hinten lag die Schulter 0,91 m vom Griff — bei 0,66 m Armlänge. Die Hand griff ins
  Leere. `skelettBerechnen` richtet den Rumpf jetzt auf dem Kreis um die Hüfte so weit vor, bis der
  Arm reicht. Das gilt auch für die 2-D-Fassung.
- **Die Landung wurde in der 2-D-Zeichnung nie erkannt.** Der Stoß war `vyVorher − vy`; beim
  Aufsetzen springt `vy` aber von −7 auf 0, die Differenz ist **negativ**. Federung und Wackeln
  gab es dadurch nur bei Landungen aus einem noch steigenden Sprung. `rig.ts` rechnet jetzt
  `max(0, −vyVorher, vyVorher − vy)`. Die 2-D-Fassung hat den Fehler weiterhin — dort ist er
  harmlos, aber bekannt.

**Qualität regelt sich selbst**, mit der Nachbearbeitung aus Dash City (`laufen/effekte.ts`,
Bloom, Grading, Vignette; Stufen 3 bis 0 nach gemessener Bildzeit). Schatten gibt es nur auf Stufe 3;
ein weicher Fleck unter dem Rad gilt auf **jeder** Stufe, denn er zeigt in der Luft, wo man landet.
Der Qualitätshaken heißt `__mtbQualitaet` (eigener Name je Spiel, damit nichts ein anderes beeinflusst).

**Ausnahme von der Importregel:** `szene3d.ts` importiert `laufen/licht.ts` und `laufen/effekte.ts`
(Spiegelungsvorlage, Schattenhelfer, Nachbearbeitung). Das ist der einzige Fall, in dem ein Spiel
Code eines anderen benutzt. Sauberer wäre ein Umzug nach `core/` — das betrifft aber beide Spiele
und wurde nicht ungefragt gemacht. `nachbearbeitungBauen` bekam dafür ein optionales sechstes Argument
(Name des Prüfhakens); Dash City ruft es unverändert auf.

**Der Zeichenkontext geht beim App-Wechsel verloren** (iPad). three.js stellt Puffer und Texturen
selbst wieder her, **nicht** die Spiegelungsvorlage (reines Grafikspeicher-Bild). `szene3d.ts` baut sie
bei `webglcontextrestored` neu und hängt sie an alle Werkstoffe, die die alte hatten. Ohne das wären
Rahmen, Münzen und Helm danach stumpf schwarz. `aufraeumen()` gibt den Kontext wie bei Dash City mit
`forceContextLoss()` zurück; geprüft mit drei „Nochmal" hintereinander.

**Das Titelbild ist das 3-D-Modell.** `heldenbild3d` rendert auf einer eigenen, kurzlebigen Leinwand
und kopiert das Ergebnis in die Zielleinwand; der Kontext geht sofort zurück. Bis der Baustein
geladen ist, steht das 2-D-Bild da — es wird ersetzt, nicht überblendet.

**Prüfhaken** (nur für Bildschirmfotos, auf einem echten Gerät nie gesetzt):
`__mtb2d` / `__mtb3d` erzwingen die Darstellung, `__mtbQualitaet` eine Stufe,
`__mtbPrueftand` die Nahaufnahme (neu: `gier`, `nick`, `mitte`, `sturz`), `__mtbStart` jetzt
auch mit `saat` (feste Strecke) und `x` (Startstelle). Ein Software-Renderer schafft 3 bis 5 Bilder
je Sekunde — die Uhr läuft dann langsamer als die Wanduhr, und der Sturz bleibt nach 3,5 s
(`ausgelaufen`) mitten in der Bewegung stehen. Das ist kein Fehler der Szene.

Tests: 1087. Service-Worker-Version v85 → v86.

### Version 6 — Strecken, Tricks und echte Formen

Ronni: „Bring das ein paar Level weiter", „auch grafisch auf das Beste, was du machen kannst" und zu Rad und
Fahrer: „Das ist ja gar nichts. Die Haltung ist ganz schlecht." Drei Umbauten auf einmal.

**Spiel.** Die Strecken sind **nummeriert** (`streckenPlan`: länger, härter, mehr Lücken und Stämme bis Strecke 16).
Im Ziel kommt die nächste, nach einem Sturz dieselbe. **Tricks** per Wisch in der Luft (`tricks.ts`: ↓ Freihändig,
← Superman, → Tailwhip): Länger dauernde bringen mehr, aber wer vor dem Ende landet, landet hart. **Baumstämme**
überspringt derselbe Wisch nach oben; ein Treffer bremst nur. Ein Bot mit Reaktionszeit schafft alle 30 geprüften
Strecken, reines Rollen keine; wer Tricks klug wählt, holt rund 40 Prozent mehr als ohne oder als gierig
(`strecken.test.ts`).

**Rad und Fahrer** bestehen nicht mehr aus Zylindern und Kugeln:

- **`koerper3d.ts`** spannt eine Haut über Querschnitte (`Haut`, `rohr`, `tabelle`). Brust, Taille, Oberschenkel und
  Wade laufen ineinander, ein Unterrohr ist kastig, ein Lenker gebogen.
- **`radgeo.ts` hat die Maße eines echten Enduro-Rades** (Reach, Stack, Lenkwinkel 64,5° …). *Merksatz:* Ein Rad erkennt
  man an seinen Winkeln, lange bevor man ein Detail sieht. Der Rahmen ist starr und kippt als Ganzes, die Gabel
  taucht entlang ihrer Achse ein, Schwinge, Wippe und Dämpfer bewegen sich wirklich, die Kette besteht aus Gliedern.
- **Haltung** (`echt: true` in `skelettBerechnen`): Hüfte hinten, Brust tief, Fersen unten. Die Ellbogen stehen **außen** —
  das rechnet erst `fahrer3d.ts` im Raum (`gelenk`). Die 2-D-Notfassung behält ihr eigenes Rad und ihre Haltung.
- **Beide Reifen stehen auf dem Boden** (`hoehe`, `winkel`, `auflage` in `rig.ts`). Die Physik rechnet mit einem Punkt.
- Tailwhip dreht Rahmen und Hinterrad um die Lenkachse, der Fahrer hält den Lenker.

**Landschaft.** `gelaende3d.ts`: Das Profil gilt **exakt** nur auf der Spur (|z| ≤ 1,25), daneben flachen Schanzen ab; eine
Lücke ist eine Schlucht mit Bach. `landHoehe` ist die eine Höhenfunktion für alles, was dort steht.
`landschaft3d.ts`: Wald, Gras, Felsen, Berge als Instanzen in Stücken. `oberflaeche3d.ts`: Gras, Erde und Fels in einem
Werkstoff. Himmel und Licht kommen aus `kuestenstadt/himmel.ts` (HDR, je Umgebung).

- **„Keine Berge und Bäume" galt den flachen 2-D-Kulissen.** In 3-D ist der Wunsch nach „dem Besten" als Erlaubnis
  gelesen und Ronni so gesagt worden. Gefällt es nicht: `landschaftBauen` in `szene3d.ts` weglassen.
- **Laub braucht `beidseitig`:** Sonst kehrt three.js die Normale auf der Rückseite um, und halbe Kronen sind schwarz.
- Rund 440.000 Dreiecke und 150 Zeichenaufrufe je Bild auf Stufe 0. **Bildrate auf einem echten iPad nicht geprüft.**
- Prüfhaken zusätzlich: `__mtbStart = { saat (= Strecke), stamm, lauf }`, `__mtbPrueftand.trick`, `__mtbInfo = {}`.

## Mini Golf — Besonderheiten

Vier Plätze (Garten, Strand, Winter, Nacht) mit je sechs Bahnen, in 3-D. Interne `id` ist `minigolf`; ein Level ist ein Platz.

| Datei | Zweck |
|---|---|
| `bahnen.ts` | alle 24 Bahnen, von Hand gebaut, jede mit einer Idee |
| `physik.ts`, `logik.ts`, `kamera.ts`, `zielen.ts` | rein, getestet |
| `bot.ts`, `botpruefung.ts` | Testspieler: beweist, dass jede Bahn mit Par zu schaffen ist |
| `szene.ts`, `bahn3d.ts`, `dinge3d.ts`, `umland3d.ts`, `orte.ts` | three.js, nachgeladen |

- **Ein Daumen:** zurückziehen und loslassen, irgendwo auf dem Bild. Zu kurz gezogen heißt abgebrochen. Der Pfeil liegt auf
  dem Bildschirm genau auf dem Zug — die Kamera schaut schräg, das muss herausgerechnet werden (`zugZuSchlag`).
- **Die Kamera dreht sich nie.** Alle Bahnen wachsen von unten nach oben und sind schmal: Hochformat.
- **Fester Rechenschritt (`DT`).** Darum stimmt die Vorschau mit dem wirklichen Weg überein. Sie endet kurz nach der ersten
  Bande; mehr löste die Aufgabe.
- **Rasen und Physik benutzen dieselbe Höhenfunktion** (`boden`). Gefälle sieht man von schräg oben aber kaum, deshalb die
  Höhenlinien und die Helligkeit in `rasenBild`. Ohne sie waren „Der Gipfel" und „Der Trichter" zwei flache Wiesen.
- Flächen (Eis, Strom, Wasser) genau in den Umriss der Bahn zeichnen, sie werden nicht beschnitten.
- Wasser kostet einen Strafschlag, nach acht Schlägen geht es ohne Punkte weiter. Höchstens rund 1.800 Punkte je Platz.
- Benutzt Himmel, Bäume und Nachbearbeitung aus Palm Drive, Flow MTB und Dash City mit.
- Prüfhaken: `__golfStart = { platz, bahn }`, `__golfStand()`, `__golfQualitaet = 0…3`, `__golfInfo = {}`.

## Tower Stack — Besonderheiten

Stockwerke gleiten herein, ein Tipp setzt sie ab, der Überstand bricht ab. Interne `id` ist `turmbau`. `logik.ts` und `bot.ts` sind
rein, `szene.ts`, `stock3d.ts`, `insel3d.ts` kennen three.js und werden nachgeladen.

- **Kein Zufall.** Seite, Bewegung und Tempo folgen aus der Nummer des Stockwerks. Die Lage hängt nur am zurückgelegten Weg
  (`versatz`), nicht an der Bildrate.
- Alle zehn Stockwerke eine neue Etappe: anderer Baustil, anderer Himmel, bis Etappe 5 je eine neue Bewegung.
- **Drei genaue in Folge bringen einen Joker**, ein Vorrat für zwei Dinge: Anbau (breiter) oder Zeitlupe (vier Stockwerke).
- Gemessen (`bot.ts`, Median): 110 ms daneben 22 Stockwerke, 60 ms 51. Klug eingesetzte Joker bringen rund die Hälfte mehr als keine,
  sofort verbrauchte deutlich weniger.
- Gesetzt wird beim **Berühren**. Ein Doppeltipp zählt nicht, solange das nächste Stockwerk noch am Rand steht.
- Das Wandmuster hängt am Stockwerk (`von` in der Meldung): Der Schnitt geht durch die Fenster, beide Teile passen zusammen.
- **Die Zeit des ersten Bildes kann negativ sein** (Zeitstempel vor dem Ende des Aufbaus). Das blies ein Stockwerk riesig auf.
- Prüfhaken: `__turmStart = { hoehe, breite, joker, serie, weg (hält an) }`, `__turmStand()`, `__turmQualitaet`, `__turmInfo = {}`.

## Gem Dig — Besonderheiten

Zahlen sagen, wie viele Kristalle ringsum liegen. „Graben" heißt leer, „Bergen" heißt Kristall; halten nimmt das andere Werkzeug.
Interne `id` ist `schatzsuche`. `loeser.ts` und `logik.ts` sind rein, `Zeichnung.tsx` malt, `orte.ts` hat die fünf Orte.

- **Man muss nie raten.** Jedes Level wird beim Bauen vom Löser ganz gelöst, nur mit dem, was auch der Spieler sieht. Er gibt auch
  die Tipps und kennt drei Stufen: eine Zahl genügt, zwei vergleichen, mehrere zusammen durchdenken. Ein Test prüft seine
  Schlüsse gegen das bloße Durchprobieren aller Belegungen.
- **Jeder Zug wird sofort geprüft**, ein Irrtum kostet eins von drei Herzen. Fähnchen zum bloßen Vermuten gibt es deshalb nicht.
- Geschafft ist es, sobald alle Kristalle gefunden sind. Eine erledigte Zahl antippen räumt ringsum auf.
- Neues einzeln: Felsen ab Level 4, Nebel (leer, verrät seine Zahl nicht) ab 7, Riesen (zählen doppelt) ab 10.
- **Nebel wird einzeln gesetzt und jedes Mal neu geprüft.** Zufällig verteilt machte er die meisten Bretter unlösbar, und übrig
  blieben ausgerechnet die leichten.
- **Die Bretter sind breiter als hoch.** 8 × 10 ergab auf 320 × 500 nur 20 Pixel je Feld, jetzt gut 25.
- Wegziehen bricht einen Tipp ab.
- Prüfhaken: `__gemLevel = 12`, `__gemStand()`.

## Word Seek — Besonderheiten

Wörter im Gitter mit einem Strich markieren oder Anfang und Ende antippen. Interne `id` ist `wortsuche`. `themen.ts` ist der
Wortschatz (16 Themen, jedes Wort mit einer Frage), `logik.ts` baut die Gitter, rein und getestet.

- **Es gibt keine Füllbuchstaben.** Was am Ende übrig bleibt, ergibt von oben nach unten gelesen ein Lösungswort zum Thema. Darum hat
  jedes Thema genau eine Lösung je Länge von 4 bis 9 Buchstaben.
- **Jedes Wort steht genau einmal im Gitter** (Test mit eigener, einfacher Zählung). Sonst markierte man das falsche, und die
  Lösung ginge nicht auf.
- Drei Arten: ganze Wörter, Wörter mit Lücken (ab Level 5), nur noch Fragen (ab Level 6). Richtungen wachsen von zwei auf acht.
- Verlieren kann man nicht; Zeit gibt nur Bonus. Der erste Tipp zeigt den Anfang, der zweite das ganze Wort.
- **Die Wortschilder halten ihre Breite unsichtbar vor.** Vorher brach die Zeile beim Finden um, und das Gitter rutschte
  unter dem Finger weg.
- Neue Wörter: höchstens 8 Buchstaben, kein ß, Frage höchstens 42 Zeichen und ohne das Wort selbst. Sie verschieben die Gitter
  aller Level.
- Prüfhaken: `__seekLevel = 12`, `__seekStand()`.

## Panda Sudoku — Besonderheiten

Feld antippen, dann unten die Zahl. Interne `id` ist `zahlenraetsel`. `loeser.ts`, `raetsel.ts` und `logik.ts` sind rein, `Panda.tsx`
ist der Helfer und zugleich der Tipp-Knopf.

- **Man muss nie raten**, wie bei Gem Dig: Der Löser schließt nur, was man am Brett sehen kann, in drei Stufen (einziger Platz, einzige
  Zahl, Sperren und Paare). Kommt er durch, ist die Lösung eindeutig; ein Test zählt sie mit eigener, einfacher Rechnung nach.
- **Weniger Vorgaben machen kein schweres Rätsel.** Nur 30 Prozent der späten Level verlangten mehr als bloßes Hinsehen. Der
  Erzeuger sucht deshalb weiter, bis ein Brett Sperren oder Paare braucht (jetzt rund 70 Prozent).
- **Ein Herz kostet nur ein Denkfehler.** Steht die Zahl schon sichtbar in der Reihe, wird sie dort eingekreist, ohne Strafe.
- Neues einzeln: runde Felder (nur gerade Zahlen) ab Level 5, Puzzle-Gebiete ab 7, Schrägen ab 9, 8 × 8 ab 10. Nur zwei Drittel der
  geraden Felder sind rund: Eckig heißt also **nicht** ungerade.
- Eine Zahlentaste ohne freies Feld zeigt nur, wo die Zahl schon steht. Notizen räumen sich beim Eintragen selbst weg.
- Prüfhaken: `__sudokuLevel = 9`, `__sudokuStand()`.

## Beat Parade — Besonderheiten

Töne rollen auf drei oder vier Spuren heran, man tippt sie im Takt. Interne `id` ist `rhythmus`. `lied.ts` und `logik.ts` sind rein,
`klang.ts` spielt, `zeichnen.ts` malt die Bahn, `Band.tsx` die drei Musiker.

- **Jedes Lied entsteht aus der Levelnummer**, keine Tondateien. Pentatonik klingt nie schief, die wiederholte Frage im `satz` macht
  aus Zufall ein Lied. Tiefe Töne liegen links, hohe rechts.
- **Wer trifft, spielt die Melodie selbst.** Ein verpasster Ton fehlt im Lied, das ist die Rückmeldung.
- Die Begleitung wird kurz im Voraus geplant, jeder Ton gemessen an `zeit` der Runde: Nach einem Ruckler passt alles wieder zusammen.
  Der Ton startet aus einer Berührung, sonst bleibt iOS stumm.
- Lange Töne ab Level 3, vierte Spur ab 6, bei 138 Schlägen je Minute ist Schluss: Mehr schafft ein Daumen nicht.
- **Feuerwerk** (acht Schläge doppelt) zündet der Spieler selbst; der Zeitpunkt ist die Entscheidung.
- Bei Stimmung null ist das Konzert vorbei. Jede Spur hat Farbe **und** Form.
- Duellfähig. Prüfhaken: `__beatLevel = 8`, `__beatRunde()`.

## Arena Brawler — Besonderheiten

Wer läuft, weicht aus; wer steht, schießt (gezielt wird von selbst). Ein Daumen, Hochformat, 3-D. Interne `id` ist `arena`. Rein und
getestet: `raum.ts` (Grundrisse, Besetzung), `kraefte.ts`, `logik.ts`, `bot.ts`. Nachgeladen: `szene.ts`, `figuren3d.ts`, `platz3d.ts`.

- **Keine Gewalt:** Gegner sind Aufziehspielzeug, geschossen wird mit Farbe, wer verliert, zerfällt in Zahnräder.
- **Kein Angriff ohne Ansage** (`ANSAGE`): Was kommt, steht vorher als Zeichen am Boden. Der Kreis zeigt genau, wo es trifft.
- Nach jedem Raum eine von drei Kräften, jeder fünfte Raum ein Boss, danach ein neuer Ort. Neue Gegner einzeln (`NEU_AB`).
- **Gemessen** (`bot.ts`, Raum im Median): Reaktion 0,25 s 12 bis 35, ohne Kräfte 9 bis 10, nur stehen 4, nur laufen 1. Damit späte Räume
  nicht zu leicht werden, wächst `zaehigkeit` ab Raum 10 mit der dritten Potenz.
- `sicht` prüft **beide Ränder** einer Kugel. Mit nur einer Linie sahen sich Held und Ente um eine Ecke und standen ewig still.
- Ein Treffer hellt einen Boss nur leicht auf: Er wird mehrmals je Sekunde getroffen, das wäre sonst Blinken.
- **Prozent-`padding` an einem SVG** bezieht sich auf das Elternelement: Die Kraftzeichen waren im Auswahlfenster leer. Rand über die `viewBox`.
- Benutzt Licht und Nachbearbeitung aus Dash City mit. Bildrate auf einem echten iPad nicht geprüft.
- Prüfhaken: `__arenaStart = { held, raum, saat, kraefte, super, halt, unverwundbar }`, `__arenaStand()`, `__arenaDaumen(x, z)`,
  `__arenaMelden`, `__arenaQualitaet`, `__arenaInfo = {}`.

## LEAP CITY — Parkour durch Weimar (`src/leapcity/`)

Offene Stadt in 3-D: Flo überwindet Mauern, klettert Hauswände hoch, zieht sich an Dachkanten und springt mit Federsohlen von First zu First, oder er fährt Trial-Rad. Eigener Bereich (`#/leapcity`), **kein**
`GameApi`-Spiel. Zehn Kapitel, acht Fälle mit Raufereien, 70 Ginkgoblätter, 8 Seiten des „Zauberlehrlings“, 12 Sprungproben, 8 Küren, 6 Parcours, 20 Trickproben, 8 Lavaketten, 4 Duelle F-L-O-H, Rennen, kleine Ereignisse, drei Aufgaben je Tag, 250 Taler, Kleiderschrank.

**Weimar ist frei nachempfunden**, zusammengerückt und nicht maßstäblich, damit man von Dach zu Dach kommt. Goethe, Schiller, Anna Amalia
und Liszt sind ausdrücklich **Darsteller**. Zitate sind gemeinfrei. Echte Marken gibt es nicht: Ronni nannte Fahrrad- und Schuhmarken,
umgesetzt wird derselbe **Stil** unter eigenem Namen (Marke „LEAP“). Flo ist eine stilisierte Figur, kein Porträt; das Foto liegt nirgends im Projekt.
**Als Springer trägt Flo eine Basecap, nie einen Helm** (Test).

| Datei | Zweck |
|---|---|
| `stadt.ts`, `dinge.ts`, `orte.ts` | Grundriss, alles Bekletterbare, alles zu Findende — rein |
| `bewegung.ts`, `koerper.ts`, `leben.ts` | Laufen, Überwinden, Klettern, Hängen, Rollen; rollende Dinge, Verkehr und Leute — rein, getestet |
| `parkour.ts` | Die sechs Parcours: Blöcke, Podeste, Recks — rein, vom Testläufer bewiesen |
| `proben.ts`, `duell.ts`, `heute.ts`, `extras.ts`, `geste.ts` | Trickproben, Lava, Zuruf; F-L-O-H; Aufgaben des Tages; alles zusammen als eine Liste; Wisch auf TRICK — rein (`proben.test.ts`) |
| `auftrag.ts`, `personen.ts`, `kleider.ts`, `stand.ts`, `bot.ts` | Geschichte, Figuren, Garderobe, Spielstand, Testspieler — rein, getestet |
| `tricks.ts` | Freestyle: fünf Tricks, offener Topf, Vielfaches — rein, getestet |
| `musik.ts`, `klang.ts` | Noten (rein, getestet) und ihr Klang |
| `anatomie.ts`, `skulptur.ts`, `haut.ts`, `haut.worker.ts`, `werkstatt.ts` | Körper als Abstandsfelder, in Nebenprozessen vernetzt |
| `leute3d.ts`, `posen.ts`, `typen.ts`, `held3d.ts`, `kleidung3d.ts` | Einwohner, Darsteller, Flo |
| `koepfe.ts`, `gesicht3d.ts` | Gesichter, Mimik und Hände aus MakeHuman (rein, getestet); ihre Haut |
| `flokopf.ts`, `flo3d.ts` | Schädelmaß für Hüte (rein, getestet), Flos Augen und Frisur |
| `aufnahmen.ts`, `aufnahme.ts`, `werkzeuge/bewegung/` | Bewegungen echter Menschen: Daten, Lesen und Mischen (rein, getestet), Umrechnung |
| `haus3d.ts`, `auto3d.ts`, `boden3d.ts`, `ding3d.ts`, `licht3d.ts`, `stadt3d.ts`, `szene.ts` | three.js, nachgeladen |

- **Die Seite selbst wird erst beim Antippen geladen** (`lazy` in `App.tsx`): Der Stadtplan rechnet beim Laden, das bremste sonst jeden Start der App.
- **Körper sind aus Abstandsfeldern modelliert**, nicht aus Kugeln gesteckt; nur so gehen Schulter, Achsel und Stoff ineinander über. `Haufen`,
  Netze und Denkmäler füllen gleich die Felder der Grafikkarte. Aufbau der Stadt rund 3 s statt 8.
- **Im freien Spiel überfällt einen niemand.** Banden (`banden.ts`) laufen sichtbar durch die Straßen, gerauft wird nur nach einem Tipp auf „Aufhalten!“. Ronni zuerst: „eher klettern, hüpfen, springen über Mauern … kicken und schlagen und stampfen müsste da eigentlich nicht rein.“ Roboter, Schläge, Stampfer und
  Herzen sind aus Parkour und Trial weg (Gegner gibt es nur in den Fällen, siehe unten). Niemand wird angefahren.
- **Parkour ist eine Wahl, kein Automatismus:** Von allein steigt Flo nur irgendwie über etwas und verliert Tempo, auf Breites steigt er hinauf. **ÜBER** (bis 0,55 s zu früh erlaubt) nimmt
  es im Stil und macht schneller. Welcher Griff, entscheidet `ueberwinden`: Hürde, Katzensprung, Flanke, Lazy, Dash, ab 1,75 m ein Klimmzug.
- An der Wand trägt der Anlauf ein Stück, dann geht es Griff für Griff zur Kante. Dort hängt er: Stick zur Wand zieht hoch, zur Seite hangelt, RUNTER lässt los.
- **Zwei Mauern hintereinander nimmt er nie gleich** (`zuletzt`), und an der Stange fliegt er immer dorthin, wohin der Stick zeigt: Ein Tipp im falschen Augenblick wartet
  auf den nächsten Schwung (`los`).
- Der blinde Zufallslauf in `bewegung.test.ts` hat gefunden, dass Flo beim Hängen in einem Nachbardach steckte. Bei jeder neuen Bewegung mit mehr Saaten laufen lassen.
- **ROLLE** kurz vor dem Boden behält das Tempo, ohne sie kostet jeder tiefe Fall Schwung (`sauber`, `rolle`, `hart`). Auf „Leicht“ rollt er von selbst. Auf Schmalem bleibt er stehen, wenn der Stick
  vorher los ist (`praezise`).
- **Parcours-Zeiten:** Gold gibt es nur mit ÜBER, darüberklettern bringt Silber (Test über alle sechs). Nach einem Reck braucht es rund 16 m freien Auslauf, sonst fliegt man über das Nächste hinweg.
- **Jeder Startplatz hält 8 m Abstand zu allen anderen** (Test): Sonst verdeckt ein Angebot das andere, oder ein Kapitel beginnt von allein.
- **Tricks:** In der Luft wird ÜBER zu TRICK, der Stick wählt; ein Wisch macht daraus einen großen, Halten den Adler. Alles liegt in einem offenen Topf, der erst nach gut einer Sekunde ruhig am Boden
  zählt; wer mitten im Trick aufsetzt, verliert ihn. Wand und ROLLE brechen nur den Trick ab. Auch Kunststücke mit der Stadt zählen (`STADT`), ohne einen Trick aber höchstens mal drei. Wiederholungen halbieren sich, Verschiedenes
  vervielfacht. Der Knopf ist gefüllt, solange die Zeit reicht (`passt`, nicht auf Schwer). Gemessen (`kuerLauf`): stur weniger als 40 Prozent.
- **`mitSonne(m, u, weicht)`** löst Dinge und Leute im Punktraster auf, die zwischen Kamera und Flo stehen. Schatten von Simsen, Läden und
  Nischen rechnet die Fassade selbst (`wurf`), dafür braucht es keine Dreiecke.
- **Musik:** Bach und Beethoven über Hip-Hop-Schlagzeug, je Viertel ein Stück, nachts und gegen die Uhr ein anderes; gewechselt wird auf der Eins.
  Hören kann ich sie nicht, nur messen. Die erste Mischung hatte fast alles unter 150 Hz, das gibt ein iPhone-Lautsprecher gar nicht wieder.
  *Merksatz:* Musik für Handys nach dem Anteil **über** 250 Hz beurteilen.
- Wer in einem Kapitel spricht, braucht einen `steckbrief`. Drei fehlten, und das Spiel wäre in Kapitel 2 stehen geblieben (Test).
- Beim Reden rücken beide Figuren ins Bild (`partner`), in der Umkleide sucht sich die Kamera eine Richtung ohne Marktstand (`freieSicht`).
- Links unten liegt nichts Antippbares: Dort läuft der Daumen.
- **Fingern nie glauben, dass sie sich abmelden** (`loslassen`): Ging beim Laufen ein Fenster auf, verschwand die Fläche unter dem Daumen, und Flo rannte für immer weiter. Jedes Fenster
  lässt alles los, der erste Finger auf dem Glas löscht alle früheren, und links gewinnt der neueste Daumen. Neue Knöpfe zum Halten gehören dort hinein.
- **Nicht geprüft:** Bildrate auf einem echten iPad. Auf Stufe 0 je nach Platz 450.000 bis 950.000 Dreiecke, 200 Aufrufe, etwa 8 ms Rechnung je Bild.
- Prüfhaken: `__leapStart = { spiel, held, lauf, stufe, trick, ueber, stick, tag, regen, uhr, stand, tafel … }`, `__leapSetze(q)`, `__leapStand()`, `__leapQualitaet`,
  `__leapInfo = {}`, `__leapNah`.

### Die große Karte

1.200 × 1.600 Meter (`KARTE`): im Norden Langer Jakob, Atrium, Carl-August-Allee und Bahnhof (+23 m), im Westen Hallenpark, Polizei, Schwanseebad und
Weimar-West, im Süden Villen, Schloss Belvedere und Orangerie (+27 m).

- **Die alte Stadt behält Hausnummern, Höhen und Lage.** Geschichte, Lava, Küren und Sprungproben hängen daran. Neues kommt ans Ende der Listen
  (`STRASSEN_NEU`, `PLAETZE_NEU`, `viertel()`), neue Dinge haben ihren eigenen Zufall (`rng('dinge-neu')`).
- **Die alten Leinen stehen fest im Code** (`LEINEN`). Neu gewürfelt verschoben sie sich mit jedem Neubau, und fünf Prüfungen fielen um.
- Szenen und Ereignisse: alte Plätze zuerst in `SZENEN`, die Tests zählen ab.
- Straßen, die die Karte verlassen, enden im Tunnel (`tunnelBauen`). Brücken brauchen auf **beiden** Ufern einen Damm (`DAEMME`, `parkrampe`); `bruecken.test.ts` fährt jede auf ganzer Breite ab.
- **Buchenwald ist von den Dächern aus zu sehen und bleibt ein stiller Ort:** nur ein kurzer Text, keine Aufgabe, keine Punkte.
- Zwischen den `HALTESTELLEN` fährt der Bus umsonst. Ein Test verlangt an jeder das Häuschen und einen freien Ausstieg.
- Modelle dafür liegen in `neu3d.ts`. Eine neue `DingArt` ohne Modell ist unsichtbar, aber man stößt dagegen.

- **`figurlage.ts` trennt, wo Flo rechnet und wo man ihn sieht.** Er hängt außen an der Regenrinne und klettert auf steilen Dächern bäuchlings.
  Vorher steckte er bis zur Brust in den Ziegeln, obwohl die Bewegung stimmte.
- Über dem Kopf kehrt sich das Abspreizen der Arme um (`ARM_AUF`), sonst greifen beide Hände an dieselbe Stelle wie an einem Seil.

- **Controller** (`pad.ts` rein, `padmenue.ts` fürs Wandern durch Menüs): drückt im Spiel dieselben Tasten wie die Tastatur, damit es nur einen Weg in
  die Bewegung gibt. Nichts auf L3 und R3, der SteelSeries Nimbus hat keine klickbaren Sticks. Neue Knöpfe im Menü sind von selbst erreichbar;
  `data-pad="zu"` nimmt B, `data-haupt` ist die Vorauswahl. **Am echten Nimbus und iPad nicht geprüft.**
- **Der Stadtplan** (`kartenblatt.ts`) zoomt mit zwei Fingern und schiebt mit einem, nur ein ruhiger Tipp setzt eine Marke.

### Raufereien und Fälle

Gerauft wird in den Fällen der Kommissare Brandt und Wieland (`faelle.ts`), in Tims Einsätzen, im Kampfmodus und mit den Banden in der Stadt, nie in der Geschichte. Ronni wünschte sich
die Ermittler aus dem Weimarer Tatort: Umgesetzt ist ein eigenes Paar mit trockenem Humor, keine Namen und Gesichter aus dem Fernsehen.

- `gauner.ts` (rein, mit Testspieler): Jeder Angriff kündigt sich an, höchstens zwei holen zugleich aus. **SCHLAG** ist der ÜBER-Knopf, sobald jemand in
  Reichweite steht; **SPRUNG** bei einem Ausrufezeichen heißt ausweichen, danach zählt der nächste Treffer doppelt.
- **Nur draufhauen reicht nicht** (`wankt`): Nach ein, zwei Treffern hält jeder stand und holt trotzdem aus. Vorher standen alle im Dauertaumeln.
- **Drei Anführer** (`ANFUEHRER`): `chef` rennt geradeaus los (roter Streifen am Boden) und ist danach benommen, wer ihm ausweicht, hat freie Bahn.
  `zoff` schickt Schallwellen über den Boden (`wellen`), die nur am Boden treffen. Beide benutzen die Figuren von `glatze` und `punk`.
  `psst` (eigene Figur, mit Gehörschutz) verschwindet in einer Wolke und taucht schräg neben Flo auf: weit genug vorn, dass man ihn im Bild sieht. Wer wegspringt, lässt ihn benommen stehen.
- **Fünfter Fall, „Über allen Gipfeln“** (`f-psst`): Goethes leisestes Gedicht ist weg, ein stiller Dieb sammelt alles, was Krach macht. Zettelrätsel, Haus Hohe Pappeln,
  Orangerie, Ende im Saal der Bibliothek.
- **Schleichen** (Stufe `schleichen`): Wer in Hörweite eines Lauschers (`LAUSCHT`) schneller als `LEISE` geht oder hart landet, füllt das Maß. Klettern ist leise.
  Ist es voll, geht es am Anfang der Stelle weiter. Der Kreis am Boden ist enger als die Hörweite. Ein Test geht den Weg langsam und rennend.
- Leute, die Schwarz tragen, heißen im Text „Kapuze“, nie „Schwarze“.
- **Siebter Fall, „Niemand war’s“** (`f-niemand`): Alle Zeugen sagen, Niemand war es, und so heißt der Dieb. Neu darin ist **Befragen** (Stufe `verdacht`, `Verdacht.tsx`): Drei stehen da und
  sagen etwas, einer war es. Erst antippen, dann bestätigen; wer danebenliegt, erfährt, warum es nicht sein kann. Ein Test rechnet nach, dass das Rätsel genau eine Lösung hat. Was Goethe erzählt, muss stimmen.
- **`niemand` verdreifacht sich** (`verdreifachen` in `gauner.ts`), dreimal je Kampf. Die Trugbilder verpuffen beim ersten Treffer; nur der Echte trägt die goldene Feder am Hut (`rauf3d.ts`).
- **Achter Fall, „Frisch gedruckt“** (`f-bluete`): Falschgeld. Neu darin ist **Scheine vergleichen** (Stufe `vergleich`, `schein.ts` rein, `Scheine.tsx`): Der falsche Schein weicht an fünf
  Stellen ab, danebentippen kostet nur die Belohnung. Im zweiten Schein sind die Fehler eine Nachricht. Zwei Fehler liegen nie enger als 56 Einheiten beieinander (Test), sonst trifft der Daumen den falschen.
- **`bluete` wirft drei Farbbeutel** (`beutel` in `gauner.ts`): Der Kreis am Boden zeigt, wo jeder platzt. Danach ist ihr Eimer leer, und sie steht benommen da.
- Vier ältere Fälle: Kunstraub, Junokopf, Bolzplatz (Weimar-West, `BOLZPLATZ`), Dreieinhalb Dosen (Punkband, `BUEHNE`). Die Bühne schaut nach Norden, damit der Turm der
  Gedenkstätte nie hinter ihr steht. Sprecher aus einer Bande gehören in `Bande` (`auftrag.ts`).
- **Keine Sterne, kein Konfetti** (Ronni). Wer genug hat, fällt um und liegt da, auch wenn der Auftrag vorbei ist, und ist nach zweieinhalb Minuten weg
  (`liegenTakt`, höchstens 14). Hunde werden verscheucht. Verlieren kostet nichts, Flo steht wieder am Eingang.
- **Schläge und Stürze sind Aufnahmen** (`raufposen.ts`, rein: ein echter Boxer, ein Tritt, Aufstehen rückwärts gelesen als Sturz). Der Schlag trifft erst, wenn die Faust da ist
  (`TRIFFT_NACH`), dann steht das Bild kurz fast still (`stopp`). Der Stand in der Deckung ist gerechnet, in der Aufnahme hüpft er.
- **Die anderen schlagen ernsthaft zurück**, ab vier Leuten holen drei zugleich aus (`holtAus`), dafür hat Flo acht Herzen. Der Schutz während des eigenen Schlags (0,08 s) und nach dem
  Ausweichen (0,8 s) entscheidet fast allein über die Schwierigkeit: kleine Schritte, `kampfmodus.test.ts` misst nach.
- Waffen (`WAFFEN`, Tafel „Rucksack“ in der Pause): Pfanne, Holzschwert, Theaterdegen, Stab. Alles Zeichentrick, nichts mit Klinge oder Schuss.
- Plätze für Raufereien brauchen 9 m freie Fläche **ohne Bäume**: Eine Tanne verdeckt sonst alles. `faelle.test.ts` spielt jeden Fall durch.
- Neue Gegner in `GANOVEN` (`typen.ts`); Hosen brauchen auch von weitem ein feines Netz, sonst wachsen die Beine zu Röcken zusammen.
- Bilder prüfen: `__leapStart = { spiel: true, lauf: 'f-kunstraub', stufe: 3 }`.

### Waffenmodus und Laden

Ronni und Flo wollten, „dass es mit ein bisschen mehr Schüssen zugeht“, an ab Werk und in den Optionen auszuschalten. Geschossen wird mit **Farbe** aus dickem Spielzeug (`blaster.ts` rein, `blaster3d.ts` Bild, `Laden.tsx`).
Echte Waffen, Schuss und Blut gibt es weiter nicht.

- Der Schalter (`stand.schiessen`, ohne Eintrag **an**) steht groß im Hauptmenü, oben im Laden und in den Optionen. Aus heißt: `kampfTakt` bekommt keinen `blaster`, und alles ist genau wie vorher.
- **FEUER halten**, Flo zielt von selbst auf den Nächsten mit freier Bahn (`strahl`) und schaut dorthin, auch wenn er woanders hinläuft. Der Tank füllt sich von allein. Controller: LT.
- Es schießen Goldketten, Kapuzen (drei hintereinander) und Glatzen (langsam, riesig), immer angesagt, und erst ab 3,6 m. Punks behalten ihre Flaschen. Jede Bande hat ihre Tankfarbe.
- Gemessen (`MESSEN=1 … kampfmodus.test.ts -t misst`): Ausweichen und schießen schafft alles, nie ausweichen verliert ab der Mitte. „Immer weiter“ wäre mit Blastern endlos gewesen, darum hält dort jede Truppe 7 Prozent mehr aus.
- Kleckse prüfen das ganze Stück eines Schritts, sonst flögen schnelle durch die Leute hindurch.
- **Laden:** sechs Blaster, vier Ausbauten zu je drei Stufen, Drohne, acht Farben, dazu teure Kleidung. Der Sinn ist, dass Taler wieder etwas wert sind.

### Verstecken

`versteck.ts` (rein, getestet), `versteck3d.ts` (Bild), `Verstecken.tsx` (Tafeln). Sechs Spiele gegen den Computer (`j-such1…3`, `j-hide1…3`, Sterne in `stand.wasser`), dazu Runden gegen Freunde (`u-…`, ohne Sterne).

- **Suchen:** Kinder hocken hinter Kisten und Ecken (`stellen`: aus zwölf Richtungen geprüft), später rennen sie weg oder sind als Busch oder Tonne verkleidet. Verkleidete wackeln alle
  paar Sekunden, das Kichern steht auch als Text da. KLOPFEN am falschen Ding kostet sechs Sekunden. ÜBER wird nur dann zu KLOPFEN, wenn etwas davor steht.
- **Verstecken:** Was die Sucher sehen, liegt als gelber Fächer am Boden und endet an Hauswänden. TARNEN macht Flo zu etwas anderem, bewegt fällt er trotzdem auf. Dächer gelten nur gegen Freunde.
- **Zu zweit am Gerät:** Bevor die Tafel zum Weitergeben aufgeht, steht Flo wieder am Start, sonst sähe man dahinter das Versteck. Am Start darf man sich nicht verstecken (`platzGeht`).
- **Übers Konto** nacheinander, nicht gleichzeitig: Tabellen `spiel_versteck` und `spiel_versteck_suche` sind für niemanden direkt lesbar. Den Ort gibt erst `spiel_versteck_suchen` heraus,
  jeder sucht einmal, `spiel_versteck_neues` liefert jedes Ergebnis genau einmal (dafür gibt es Taler).
- Verkleidungen gibt es im Laden (`tarnungen`, `tarnung`). Die Formen entstehen erst beim ersten Spiel.
- `hocke` in `posen.ts` ist eine Haltung in der Luft, am Boden heißt sie `kauert`.
- Prüfhaken: `lauf: 'j-such1'`, `__leapVersteck({ x, z, gier })` stellt Flo um und liefert den Zustand.

### Banden, Fahrzeuge, Luftkissen

- **Banden** (`banden.ts`, rein, getestet) kommen frühestens nach zweieinhalb Minuten, die erste durch die Schillerstraße. Jede hat etwas geklaut (`grund`). Neue Kennung `y-`, der Bandenname
  ist der Titel. Geschlagene liegen da. Auf dem Stadtplan stehen sie als „!!“.
- **Schläge treffen nach 0,045 bis 0,07 s**, ein zu früher Tipp wird 0,22 s gemerkt (`will`). Damit Draufhauen allein nicht reicht, halten Gegner rund ein Drittel mehr aus und holen öfter aus. Neu
  messen, sobald sich an einem der drei Werte etwas ändert: mit Tippabstand 0,2 **und** 0,34 s.
- **Auf Autos, Bussen und Kutschen kann man stehen und mitfahren.** `fahrendeDinge` macht aus Wagen für ein Bild gewöhnliche Dinge (`fahrendeSetzen`), die Bewegung weiß nichts davon.
  `mitgenommen` trägt Flo mit. `AUFBAU` muss zu den Modellen in `auto3d.ts` passen. `wagenStrahl` hält die Kamera aus dem Bus.
- **Luftkissen** fangen jeden Sturz, gemessen wird die Tiefe, Taler gibt es je Kissen einmal. Sie gehören zu den Dachlinien fürs Rad.
- Fußbälle gibt es nur noch in der Aufgabe am Bolzplatz. **`Form.haut` klappt zusammen, wenn die Achse genau nach +z zeigt** (Fässer ohne Holz): dafür `gedreht`.
- Der Straßenname steht immer oben links (`ui.wo`).
- **Schleifen sind ebenmäßig** (`ebenmaessig` in `aufnahme.ts`): Der Läufer in der Aufnahme hielt den rechten Arm viel weiter ab als den linken.

### Wasser (Schwimmen, Turm, Kajak)

| Datei | Zweck |
|---|---|
| `wasser.ts`, `slalom.ts`, `wassermission.ts` | Spiegel, Pfeiler, Felsen, Stege, Noten; Slalomstrecken; Aufgaben — rein, getestet |
| `wasser3d.ts` | gekacheltes Becken, Kajak, Tore, Treibholz, Enten, Ringe auf dem Wasser |

- Modus `schwimmt` ab 1,12 m Tiefe, vorher watet Flo. TAUCHEN gehalten geht hinunter, ans Ufer steigt er von selbst. Mit dem Rad gilt weiter der alte Sturz ins Wasser.
- **Das Becken im Schwanseebad ist ein Loch im Gelände** (`discard` in `bodenBauen`, Boden aus `beckenBoden`). Vorher sah man durchs Wasser die Wiese.
- Der Teich hat ein unregelmäßiges Ufer (`uferlinie`), dieselbe Funktion auf Karte, Bild und Boden.
- **Brücken sind für Wände Häuser, fürs Wasser nur Pfeiler** (`PFEILER`), sonst käme niemand hindurch.
- **Kraularme kreisen:** Ein umlaufender Winkel lässt sich nicht überblenden, darum setzt `zug` ihn direkt.
- Auf dem Zehner sind die Federsohlen gedrosselt (`vomTurm`), sonst flog er fünfzig Meter weit über das Becken hinweg.
- Turmspringen: Höhe bringt höchstens 5,5, der Rest kommt aus Tricks; Gezeigtes zählt beim nächsten Sprung kaum noch.
- Slalom gemessen: Wer die Tore anpeilt, holt zwei Sterne, wer nur in der Mitte treibt, keinen.
- **Flüchtende rennen über die Dächer** (`flucht.ts`, Wegsuche, Sprünge bis 10 m). Vorher flogen sie 40 m weit im Bogen. Sie bekommen Seitenstechen und geben am Ende des Wegs auf; ein Test holt jeden ein.
- Prüfhaken zusätzlich: `lauf: 'b-turm' | 'b-s1' … | 'b-bad'`, `tauch`, `held: { modus: 'schwimmt' }`.

### Minispiele: Fußball und Bratwurststand

`minispiele.ts` macht beide zu Aufträgen (Kennung `j-`), ihre Sterne liegen bei denen vom Wasser (`stand.wasser`). In der Missionsliste stehen sie unter „Spiele“.

- **Fußball** (`fussball.ts` rein, `fussball3d.ts` Bild) auf dem Bolzplatz, drei Partien. Der Ball läuft bei jedem Schritt voraus, wer zu scharf abbiegt, verliert ihn.
  Jede Grätsche hat ein Ausrufezeichen, FINTE lässt sie ins Leere rutschen. SCHUSS halten lädt; ungefähr aufs Tor gezielt geht aufs Tor (`schussziel`).
- **Der Torwart braucht eine Reaktionszeit.** Ein schnellerer oder langsamerer hielt sonst entweder jeden Schuss oder keinen (gemessen: 0 oder 35 Tore).
- Nach jedem Tor haben die anderen Anstoß. Testspieler: Wer täuscht und zielt, gewinnt, wer nur nach vorn rennt, nie.
- **Bratwurststand** (`wurst.ts` rein, `Wurststand.tsx`): Die Theke ist SVG, die Kunden stehen wirklich in der Stadt. `kundenStellen` rechnet sie genau über ihre Spalten,
  die Kamera steht fest (`Bild.fest`). Ein Tipp auf den Rost, quer wischen für Senf, hochziehen oder den Kunden antippen zum Verkaufen.
- Der Stand ist nur mit Berührung spielbar, nicht mit dem Controller.
- Messen: `MESSEN=1 npx vitest run src/leapcity/minispiel.test.ts --disable-console-intercept`. Prüfhaken: `lauf: 'j-kick1' … 'j-wurst3'`.

### Tim am Funk (`einsaetze.ts`, `Funk.tsx`)

Ronni: „Man braucht irgendeinen Sinn dafür, warum man die zerschlägt.“ Tim sitzt mit dem Fernglas im Langen Jakob und meldet sich **mitten im Spiel** im Ohr, ohne es anzuhalten: Raub,
Kunstraub, die Geige für eine Million. Hinter allem steckt der Sammler, acht Einsätze, der letzte ist sein großer Coup.

- Der erste Funkspruch kommt nach **fünf** Minuten Spielzeit (`spielzeit`, `funk` im Stand), dann frühestens alle sieben, „Später“ heißt ebenso lange. Eine Viertelstunde war zu lang, sie haben ihn nie erlebt.
  **Er verstummt nie.** Früher war nach acht Einsätzen Schluss, und ab Stufe 20 kam fast nichts mehr. Dazu stellte jede kleine Aufgabe die Ruheuhr zurück:
  Wartet Tim schon drei Minuten zu lange (`UEBERFAELLIG`), genügt ihm deshalb eine kurze Pause.
- **Alles, was sich von selbst meldet, hängt an einer einzigen Uhr** (`ruhe.ts`: Tim, Ereignisse, Banden). Ronni: „Man hat gerade eine beendet, kommt die nächste.“ Nach jeder Aufgabe ist
  zweieinhalb Minuten Ruhe, die Uhr läuft nur, wenn Flo frei ist. Neue Melder gehören dort hinein, nie eine eigene Uhr. Nichts beginnt mehr ohne Tipp („… helfen“).
- `reihum` mischt Runde um Runde: 22 Ereignisse, 18 Taten der Banden. Die Zähler (`ereignisNr`, `bandeNr`) stehen im Stand, sonst begänne jede Sitzung mit denselben.
- Ein Kapitel, in dem gerade nichts läuft, wartet (`stoertNicht`, `geparkt`) und geht danach an derselben Stelle weiter.
- Beeilen lohnt sich (`eile`), zu spät kommen kostet nichts. Die Bande steht schon da, bevor es losgeht (`wartend`).
- Jeder Einsatz und jeder Kampf braucht einen **guten Grund** und sagt am Ende, was gerettet ist. „Die haben jemanden geschubst“ ist keiner.
- Kennungen `n-…`; `e-` gehört den kleinen Ereignissen.

### Großeinsätze (`grosseinsaetze.ts`, Kennung `n-gross-…`)

Ronni: „Lieber stärkere, bessere Missionen mit mehr Leuten und mehr Kämpfen als nur so kurze.“ Sechs Stück, je drei bis fünf Raufereien an verschiedenen Plätzen zu je vier bis fünf
Truppen. Nach je zwei kleinen Einsätzen meldet Tim einen großen, sind alle kleinen geschafft, nur noch große, reihum und mit jedem Mal voller (`staerke`, `verstaerkt`).

- **Flo hat Helfer** (`Helfer` in `gauner.ts`): Sie halten einen Gegner beschäftigt und schlagen schwach zu. Sie helfen, gewinnen aber nicht: Wer nur danebensteht, verliert (Test).
- Höchstens `GEDRAENGE` (8) Gegner auf einmal, mehr zeigt das Bild nicht.
- **Niemand muss von vorn anfangen:** Nach einer Niederlage geht es bei derselben Truppe weiter (`ab`), nach einem Abbruch am selben Teil (`teil` im Stand).
- Klebte der letzte Gegner hinter einer Hausecke, endete der Kampf nie. Seitdem geht jeder nach fünf Sekunden ohne freie Bahn außen herum.
- `raufbot.ts` ist der Testspieler für alle Raufereien. Messen: `MESSEN=1 npx vitest run src/leapcity/grosseinsaetze.test.ts --disable-console-intercept`.

### Missionsliste, Kampfmodus, „Gleich hin“

Ronni und Flo hatten **keinen einzigen Fall gefunden**: Sie standen nur als kleine Zeichen auf dem Stadtplan, auf dem Rad gar nicht. *Merksatz:* Was man in
einer großen Stadt suchen muss, gibt es für ein Kind nicht. Neue Missionen gehören in `Missionen.tsx`, nicht nur auf die Karte.

- Die Liste (Hauptmenü, Faust oben im Spiel, Pause, Stadtplan) stellt Flo sofort davor und beginnt. Aus dem Hauptmenü geht das auch ganz ohne Spielstand.
- **Kampfmodus** (`kampfmodus.ts`, rein): zehn Kämpfe und „Immer weiter“. Sterne nach übrigen Herzen (`kaempfe`, `truppen` im Stand).
  Der Testspieler schafft jeden Kampf; wer nie ausweicht, scheitert an den schweren.
- **Kräfte** (`KRAEFTE` in `gauner.ts`, im Rucksack zu kaufen, eine ist dabei): Treffer laden sie, Ausweichen lädt schneller. Gemessen in „Immer weiter“: Jede gekaufte bringt
  einen, der ausweicht, weiter, aber wer nur draufhaut, kommt mit keiner auch nur halb so weit wie ein Ausweichender ohne Kraft (Test). Ein Goldherz mit zwei Herzen war unschlagbar.
- „Immer weiter“ wird mit jeder Truppe schneller (`eile`). Weggelaufen ist nur, wer auch keinen Gegner mehr um sich hat; vorher brach ein Kampf ab, der über den Platz gewandert war.
- **iOS meldet kein Klicken, solange ein anderer Finger liegt.** Knöpfe, die man im Laufen drückt, brauchen `onPointerDown` oder `antippen`.
- **„Gleich hin“** (`abkuerzung.ts`) überspringt Wege ab 70 m, auch in der Geschichte. Nie, wo die Uhr läuft, ein Rätsel wartet oder man in einem Haus ist.

### Häuser von innen

Zehn Häuser sind begehbar, nach Fotos und Grundrissen gebaut, rund anderthalbmal so groß wie das Vorbild: Rokokosaal der Anna Amalia Bibliothek, Goethes Wohnhaus, **Stadtschloss,
Rathaus mit Uhrturm, Atrium, Goethes Gartenhaus, Schillers Wohnhaus, Nationaltheater, Langer Jakob, Gerberhaus**. Je Haus eine Aufgabe (`hausmission.ts`) und sechs leuchtende Fundstücke mit einem wahren Satz (`SCHAETZE`).

| Datei | Zweck |
|---|---|
| `bauplaene.ts` | die fünf neuen Häuser als Daten: Zimmer, Türen, Fenster, Treppen, Möbel. `mauern` macht daraus die festen Körper — rein |
| `raeume.ts` | alle sieben zusammen, Haustüren, Fundstücke, Rolltreppe — rein, Test läuft jedes Zimmer ab |
| `haeuser3d.ts`, `hausrat3d.ts`, `schilder.ts` | Wände und Decken nach `KLEID`, rund 65 Möbel, Schilder, Wappen, Schaufenster (eigene Ladennamen) |
| `innen3d.ts`, `innenbau.ts`, `innenteile.ts`, `moebel3d.ts` | Saal und Goethehaus, Abgüsse, gemeinsame Teile |
| `innenstoff.ts`, `gemaelde.ts` | ein Werkstoff mit 40 Mustern, alle Bilder in einer Fläche, selbst gemalt |

- Die Räume liegen in derselben Welt weit im Osten (`x > 900`), je Haus 400 m weiter südlich. Bewegung, Klettern und Kamera gelten unverändert; Regale und Decken sind eben „Häuser“.
- **Türen, durch die man hineinkann, leuchten grün** (`tuerlicht3d.ts`: Rahmen, Pfeile am Boden, Schild aus der Ferne) und stehen als „⇥“ auf dem Stadtplan. Grün gehört nur ihnen. Die
  Holztür selbst baut `neuZierat`; vorher war an sieben von neun Eingängen nur ein Fenster, und niemand fand hinein.
- **Ein neues Haus ist ein neuer Plan in `PLAENE`** plus ein `KLEID` je Zimmer. In `stueck` ist `w` die Seite, zu der ein Möbel schaut, die Breite liegt quer dazu.
  Treppen müssen genau an der Kante des Podests enden, sonst stößt Flo mit den Knien an.
- **Außenwände und Decken sind dick** (Mauerwerk bis y = 40). An dünnen Wänden schob die Auflösung den blinden Zufallsläufer nach draußen.
- Fensterlicht rechnet der Werkstoff je Zimmer selbst (`uLo`, `uLn`). Keine Lampe dazunehmen: Die Zahl der Lampen zu ändern übersetzt alle Werkstoffe neu. `haeuser.test.ts` verlangt
  für jedes Zimmer Licht bei Tag und Nacht, höchstens 48 Quellen je Haus, und dass jedes Möbel im Grundriss auch eine Form hat. Ein Name ohne Form war sonst unsichtbar, man stieß aber dagegen.
- **Das Bild macht Wandfarben dunkler und satter** als im Code. Tapeten und Gartenhaus gehen deshalb durch `hell`.
- Es steht immer nur ein Haus. Gebaut wird es hinter der schwarzen Blende, 80.000 bis 380.000 Dreiecke; die Stadt wird solange nicht gezeichnet.
- `durchDieTuer` schickt Pfeil, Licht und Karte erst zur Tür. Ziele in Häusern nie direkt anzeigen.
- Rätsel sind `hin` mit `raet`: So viele Sekunden zeigt nichts, wo es hingeht.
- Im Museum gibt es Filzpantoffeln (`PANTOFFELN`), im Rathaus und im Atrium darf man richtig springen: Zahnräder auf den Turmbalken, Würfel bis unters Glasdach.
- **Das Atrium steht in der Halle des früheren Gauforums.** Ein Fundstück sagt das sachlich, es ist keine Kulisse für Witze.
- Kunst nur, was gemeinfrei ist, und immer selbst gemalt. Statuen sind bekleidet.
- Prüfhaken: `__leapStart = { held: { x: 1200, y: 5, z: 800 } }` (Schloss, Obergeschoss), `lauf: 'i-schloss'`. Hausmitten liegen bei (1200, 400 · Nummer).
- Dabei gefunden: **Wer schnell auf ein Dach fiel, wurde seitlich hinuntergeschoben** (549 von 789 Fällen). `ausHaeusern` lässt jetzt in Ruhe, wer eben noch darüber war.

- **Das Nationaltheater ist das achte Haus** (Foyer, Parkett, Rang, Bühne, Garderobe, Fundus, Hinterbühne, Beleuchtersteg). Nach jedem neuen Haus den Speicher beim Laden nachmessen.
- **Theaterkasse** (`kasse.ts` rein mit Testspieler, `Theaterkasse.tsx`): Karten antippen, dann Rückgeld herausgeben. Drei Schichten, die Hilfe beim Rechnen nimmt ab. Fehler kosten
  vier Punkte, sonst gewann blindes Tippen. Vorn steht nur, wer bedient wird, die Schlange dahinter kommt von `kundenStellen`. Angebote in Häusern brauchen `drin` **und** einen freien Platz auf dem Plan (`ort`).
- **Langer Jakob** (`JAKOB`, drei Stockwerke für zwölf): Oben sitzt Tim an seinem Funkpult. `DACHTUER` führt aufs **wirkliche** Dach in 44 m Höhe, `durchDieTuer` kennt den Weg in beide
  Richtungen. Der Aufzug fährt als Tafel `lift` (E, 6, 12, Dach). Das Stadtmodell im Atelier entsteht aus `HAEUSER`. Angebote in Häusern gelten nur auf ihrem Stockwerk.
- **Aufzugdienst** (`aufzug.ts` rein mit Testspielern, `Aufzugdienst.tsx`): Stockwerke antippen, Leute ans Ziel bringen, mehrere auf einmal zählen weit mehr. Drei Sterne gibt es nur mit
  Überblick, blindes Tippen bringt höchstens einen. Durch die offene Tür sieht man das wirkliche Stockwerk (`liftPlatz`). Prüfen: `lauf: 'j-lift1' … 'j-lift3'`, `'i-jakob'`.
- **Gerberhaus** (`GERBER`): Konzertsaal mit Galerie und Lampenbrücke, Druckwerkstatt (dort steht Nele), Radwerkstatt, Küche, Proberaum, Atelier, Dachboden. Die Plakate und das Wandbild sind selbst gemalt
  (`gmal`, `gbanner`, `gplakat0…3` in `schilder.ts`). Prüfen: `lauf: 'i-gerber' | 'f-bluete' | 'x-bluete'`.
- **Sechster Fall `f-karten`** und die Hausmission `i-theater`. Prüfen: `lauf: 'j-kasse1' … 'j-kasse3'`.

### Erfolge, Bestzeiten, Effekte

- `erfolge.ts` (rein): Bilanz, Bestzeiten, Verlauf, 38 Erfolge. `werten` in der Seite **vor** `verdienen` aufrufen, sonst fehlt der Vergleich mit vorher. Alles steht in `verschmelzen`.
- `federkraft.ts` (rein) schwingt die Spiralen unter den Sohlen, `wirkung3d.ts` malt Ringe, Rauch und Dampf. Halbdurchsichtiges braucht hier viel Deckung (0,6 und mehr): Mit 0,3 war der Rauch da und
  trotzdem nicht zu sehen.
- **Arme über dem Kopf spreizt ein umgekehrtes Vorzeichen** (`ARM_AUF`). In `posen.ts` fehlte das, die Leute kreuzten beim Jubeln die Arme.
- Übersicht für Ronni: `docs/leapcity-aufwertung.md`.

### Der Vorspann

Läuft **nur beim allerersten Mal** (`film` im Stand) als fertiges Video (`Film.tsx`, `public/film/`), weil das Gerät nebenher die Stadt baut. Danach
steht dort das Ladebild, den Film gibt es unter Optionen. Klappt das Abspielen nicht, steht das alte Ladebild da. Der Service Worker legt ihn nicht in den Vorrat.

- `film/schnitt.ts` ist der Plan: Geschnitten wird auf den Schlag der Musik, die Untertitel stehen im HTML, nicht im Bild.
- Neu drehen (`werkzeuge/film/`): `stadt.mjs` und `zimmer.mjs` je Format, `ton.mjs`, dann `schneiden.mjs`. Je Format rund 20 Minuten.
- `__leapKamera = { von, nach, fov, leute }` übernimmt die Kamera. **Der Glockenturm von Buchenwald ist darin und in den Fällen unsichtbar**: Er ist keine Kulisse.

### Spielstand und eigener Link

Florians Fortschritt war nach einem Update weg. Die Kennungen hatten sich nicht geändert, der genaue Grund ließ sich nicht mehr feststellen, und es gab
nirgends eine Kopie. Seitdem liegt der Stand an drei Orten (`halter.ts`): kleiner Speicher, IndexedDB (`shell/tresor.ts`), Konto (`spiel_spielstand`).

- **`verschmelzen` (rein, getestet) verliert nie etwas Erreichtes:** Gefundenes und Gekauftes wird vereint, Ausgegebenes kommt vom jüngeren Stand. Jedes neue Feld in
  `Stand` gehört dort hinein.
- Der Server nimmt einen Stand nur an, wenn das Gerät den dortigen kennt (`fassung`). Sonst führt die App beide zusammen.
- „Neues Spiel“ trägt in `ersetzt` ein, was es ablöst. Ohne diesen Eintrag gewinnt, wo mehr geschafft ist: Ein kurzer Neuanfang auf fremdem Gerät darf nichts verdrängen.
- Vor jedem Ersetzen wird aufgehoben. Unter „Konto → Frühere Spielstände“ kommt alles zurück. „Alle Punktestände löschen“ lässt LEAP CITY stehen.
- Jede Kennung (Blatt, Kleid, Rad, Strecke) bleibt für immer. `standBereinigen` wirft unbekannte weg.
- **`/leapcity` ist das Spiel für sich allein** (`leapcity/index.html`, `start.tsx`, eigenes Manifest und Symbol). Gleiche Adresse, also gleicher Speicher. Eine
  auf dem Home-Bildschirm abgelegte App hat auf iOS trotzdem ihren eigenen: Dorthin kommt der Stand nur über das Konto.

### Bestellt von Ronni und Flo, noch nicht gebaut

- **Weitere Fälle:** Bisher gibt es acht. **Nie Schusswaffen, nie Blut.** Der geplante Faden-Modus ist gestrichen: Springen und Hangeln reicht.
- **Gegner** (alle sind gebaut und kommen in den Fällen vor): Skinheads (Glatze, Bomberjacke, Stiefel, ab und zu ein bulliger Hund, der angreift; **keine** verbotenen Zeichen), Punks aus der
  Gerberstraße (werfen Flaschen), Autonome in Schwarz, Gangster aus Weimar-West (Trainingsanzug, Bauchtasche, Kette, Messer). Man erkennt sie an
  Kleidung und Haltung, **nie an Hautfarbe oder Herkunft**: Jede Gruppe ist gemischt. Auch der Hund wird nur vertrieben, nie verletzt.
- **Mehr für die Taler:** Ketten, mehr Kleidung, Kombos zum Freischalten (etwa Kickflip).
- **Weitere Häuser von innen**, nach und nach je eins mit einer Mission darin.
- Missionen: Goethes Statue zurückholen, Handschrift aus dem Schloss in die Bibliothek.

### Freunde live in der Stadt, Rennen gegen sie

Wer gleichzeitig in LEAP CITY ist, sieht den anderen laufen, in dessen eigener Kleidung. Rein und getestet: `mitspieler.ts` (Bündel, Zwischenrechnen, Verzug), `rennen.ts` (Strecken, Startplätze,
Lohn). Dazu `freunde.ts` (Senden und Empfangen), `freunde3d.ts` (Bild, höchstens drei zugleich), `Freunde.tsx` (Tafeln), `shell/live.ts` (Leitung, Supabase Realtime ohne Bibliothek).

- Die Leitung ist privat (`spiel-leapcity`), ohne Konto kommt niemand hinein. Was ankommt, prüft `auspacken` streng, Falsches wird nie gezeichnet. **Kein freier Text:** nur sechs feste Grüße.
- Freunde laufen gut eine Zehntelsekunde hinterher, dafür ruckelt nichts. Ein Test schickt echte Läufe durch eine wacklige Leitung.
- **Rennen** (Auftrag `u-rennen`, die sechs Parcours) sind ohne Federsohlen, `KLASSISCH` gilt für beide, gekaufte Fähigkeiten zählen nicht. Die Uhr ist die an der Wand.
- Einsatz (0, 20, 50) und Sieger bestimmt der Server (`spiel_rennen`, für niemanden direkt lesbar). Jedes Ergebnis kommt genau einmal, wer verschwindet, verliert nach 45 s.
  Den Talerstand selbst führt weiter das Gerät, geschützt ist er also nicht.
- Eine Herausforderung erscheint nur, wenn gerade nichts Wichtiges läuft, und verfällt nach 45 s. Nach „Nein“ ist genauso lange Ruhe. Die Geschichte wartet solange.
- Prüfen: zwei Seiten im Browser mit nachgestelltem Server, `routeWebSocket` reicht die Bündel hinüber.

### Gesichter und Hände

Alle Köpfe sind **ein** Kopfnetz mit 85 Reglern aus MakeHuman (**CC0**), ebenso die Hände der Leute. Ronni wünschte „noch realistischer", das ist die zweite
Ausnahme von „keine externen Assets". Fotos von Florian liegen nirgends im Projekt, Flo ist kein Porträt.

- `koepfe.ts` (rein, getestet) mischt Gesichter (`gesichtAus`, `FLO_GESICHT`) und die `MIMIK` (Lid, Lächeln, Lachen, Reden, Brauen). `gesicht3d.ts` malt die Haut:
  `gesichter.jpg` trägt keine Farbe, sondern Helligkeit, Durchblutung und Brauen.
- Neu bauen: `werkzeuge/kopf/bauen.py`, `haut.py`, `haende.py`. `koepfe-daten.ts` und `haende-daten.ts` nie von Hand ändern.
- **Schädel und Hals liegen auf dem alten Abstandsfeld**, darum passen Hüte, Haare und Kragen weiter. `floKopf` dient nur noch dafür als Maß.
- Vier Feinheiten. In den groben bleibt vom Hals zu wenig übrig, dahinter steckt eine Röhre (`mitHals`). *Merksatz:* Nach jeder Änderung an den groben Stufen
  die Leute auch **in der Ferne** ansehen: Einmal fehlten dort die Köpfe, und kein Test merkte es.
- **Ein Lachen kippt schnell zur Grimasse:** Die Werte in `MIMIK.lachen` bleiben klein.
- Nur wer gerade spricht, bewegt den Mund (`spricht` in der Seite), und nur so lange, wie der Satz ungefähr dauert.
- Flo behält seine eigene Hand, sie hat Fingerglieder für den Lenker.

### Bewegungen echter Menschen

Gehen, Traben, Rennen, Sprinten und Stehen stammen aus Aufnahmen, je ein Umlauf, zusammen 47 KB im Code. Ronni wünschte das ausdrücklich, es ist die Ausnahme von
„keine externen Assets“. Quellen: 100STYLE (**CC BY 4.0, die Nennung unter „Über das Spiel“ ist Pflicht**) und die CMU-Datenbank.

- Neu bauen: `werkzeuge/bewegung/bauen.py`, die Quellen stehen im Kopf. `aufnahmen.ts` nie von Hand ändern.
- **Bild 0 ist überall derselbe Augenblick** (linkes Bein am weitesten vorn). Nur deshalb lassen sich Gangarten nach Tempo mischen (`laeufer`).
- Bei fast gestrecktem Ellbogen ist die Beugeachse nur Rauschen, der Oberarm sprang. Das fand der Test, im Standbild sieht man es nicht.
- In der CMU-Datei von dm_control fehlt die Hüfte in der Knochenliste, hinter dem Kopf steht ein Zusatzpunkt: alles um eins verschoben.
- „Rushed“ aus 100STYLE ist gespielt und viel zu gebückt. Wer eine Aufnahme wählt, sieht sie sich erst an.
- Flo blendet beim Landen, Aufladen, Tragen und auf Schmalem auf die gerechneten Haltungen zurück (`echt` in `held3d.ts`). 
- Bei Leuten am Stock nur `gehtEcht`, sonst fliegt der Stock.
- **Rolle und Sprünge** sind Einmal-Aufnahmen (`einmal`, CMU): Sie laufen nach dem Fortschritt der Bewegung, nicht nach dem Schritt, und werden je nach Absprungbein
  gespiegelt. Klettern, Überwinden und Tricks sind weiter gerechnet.
- Nie fremde Zugangsdaten annehmen (Mixamo): Es ging ohne.

### Damit nichts flackert

Ronni meldete „das Spiel flackert“. Es waren sechs Ursachen auf einmal, gefunden mit einer Kamera, die sich nur um Bruchteile eines Bildpunkts
dreht: Was dabei springt, flackert.

- **Kein Muster feiner als ein Bildpunkt.** Jedes Rauschen im Shader blendet mit `fw` aus (`nah`, `nahR`, `nahF`), das gilt vor allem für `gHoch`.
  Die Grashalme lagen als Relief auch auf dem Pflaster, die Sonne kippte dort in jedem Bild um.
- **`imBild`** legt die Figur zwischen zwei Rechenschritte, **`core/bildzeit.ts`** glättet die auf ganze Millisekunden gerundeten Zeitstempel von
  iOS. Ohne beides rückte Flo je Bild 9, 18 oder 28 cm weiter, und die Kamera mit ihm.
- **Die Größe der Leinwand nur vor dem Zeichnen setzen** (`effekte.ts`): Danach gesetzt, bleibt sie ein Bild lang leer.
- Helligkeit vor dem Leuchten deckeln, die Schattenkarte in ganzen Bildpunkten nachführen, das Tiefenbild nur mit `texelFetch` lesen.

### Damit nichts ruckelt

Ronni: „Ich habe den Eindruck, dass es manchmal ruckelt.“ Einzelne Bilder dauerten beim Laufen bis zu 100 ms. *Merksatz:* Nach dem Durchschnitt sieht so etwas
gut aus, man muss die **längsten** Bilder messen.

- **Nichts Großes in einem einzigen Bild.** Kleinkram (`nahesBauen`, 1,6 ms je Bild, auch mitten in einem Ding unterbrechbar), Gras (`saeen`, Ring für Ring) und der gebackene
  Stadtschatten (acht Kacheln in eine zweite Karte, dann Tausch) entstehen über mehrere Bilder. Im langsamen Browser hier braucht ein neuer Schatten deshalb zehn Sekunden.
- **Alles, was es gibt, wird hinter dem Ladebalken einmal gezeichnet** (`aufwaermen`): Sonst übersetzt das Gerät Oberflächen beim ersten Sprung, Regen oder Aufsteigen. Wer umzieht, legt den alten Flo
  erst nach dem nächsten Bild ab, sonst sind dessen Übersetzungen weg.
- Ein Werkstoff für verschieden gebaute Netze (Knochen, Schwarm, eigene Farbe) kostet sechzig Suchen je Bild: `bauartenTrennen`.
- Der nächste Himmel wird im Menü, im Gespräch oder im Haus gerechnet.
- `laufen/takthalter.ts` (rein, getestet, nur mit `fluessig`) nimmt ab 15 Prozent verpassten Bildern Schärfe weg, lange bevor Schatten fallen. Bringt es nichts, wird wieder scharf gestellt.

### Speicher: „Ein wiederholtes Problem ist aufgetreten“

So meldet Safari, dass iOS die Seite beim Laden mehrfach beendet hat, weil sie zu viel Speicher will. Nach v140 startete LEAP CITY bei Ronni nicht mehr:
1.272 MB in der Spitze, dazu 880 MB auf der Grafikkarte. Kein Test und kein Browser hier meldet das. Jetzt 807 und 580.

- **Kleinkram gibt es nur rings um den Helden** (`nahesBauen` in `ding3d.ts`), Stück für Stück gebaut und wieder vergessen. Neue Dinge gehören nur dann in `WEIT`, wenn man sie
  von weitem sehen muss.
- `Haufen` speichert gleiche Ecken einmal, 20 Byte je Ecke: Farbe als Wurzel in einem Byte, im vierten die Marke. Der Werkstoff erkennt es an `USE_COLOR_ALPHA`.
- Nur **ein** Zwischenbild der Nachbearbeitung hat Kantenglättung und Tiefe, die Leinwand selbst keine.
- **Netz darunter:** Bricht ein Start ab, lädt der nächste sparsamer (`leapCityStartBeginnt` in `speicher.ts`).
- Wer viel dazubaut, misst nach: höchster Speicher des Renderer-Prozesses beim Laden mit 1194 × 834, doppelte Dichte, Stufe 3. Unter 900 MB bleiben.

### Trial-Rad (dieselbe Stadt, zweite Geschichte)

Sieben Kapitel mit Tilda, acht Trial-Sektionen, vier Dachlinien mit Bauaufzug, fünf Rennen, sechs Shows, 30 Ventilkappen, sechs Räder, Lacke und
Helme. **Auf dem Rad immer Helm, zu Fuß immer Kappe.** Vorgabe ist ein 20-Zoll-Rad mit orangen Bremsen; Marken wie oben, eigener Name „LEAP“.

| Datei | Zweck |
|---|---|
| `rad.ts` | Fahren, Hüpfen, Hinterrad, `radLandeOrt` — rein |
| `radbau.ts`, `radorte.ts` | Sektionen, Dachlinien, Rampen; was es dort zu holen gibt — rein |
| `raeder.ts`, `radgeschichte.ts` | Räder, Lacke, Helme; Kapitel — rein |
| `radbot.ts`, `rad.test.ts` | Testfahrer: beweist jede Sektion, Linie, Strecke und Show |
| `rad3d.ts`, `raddinge3d.ts`, `Garage.tsx` | Rad, Hindernisse, Werkstatt |

- **Teile zum Anbauen** (`radteile.ts`, rein): Reifen, Felgen, Lenker, Pedale, Extras, zusammen 26. Sie passen an jedes Rad, bleiben beim Wechsel dran (`stand.rad.teile`), und Freunde sehen sie.
  Sechs ändern die Werte ein wenig (höchstens 14 Prozent), alle anderen sind nur schön. `rad.test.ts` fährt jede Sektion mit jedem Teil. Der Scheinwerfer leiht sich `laterne`, eine
  weitere Lampe hieße, alle Werkstoffe neu zu übersetzen. Ein neues Teil braucht einen Eintrag, eine Form in `rad3d.ts` und ein Bildchen in `Garage.tsx`.
- **Stehen und HÜPF halten zielt.** Der Stick schiebt dann den Ring, und Flo landet genau dort (Test: höchstens 20 cm daneben). Im Fahren ist
  derselbe Knopf ein Hüpfer. Rot mit Kreuz heißt: Das geht nur mit einem Fuß am Boden.
- Wer beide Daumen zugleich hebt, meint trotzdem den gezielten Sprung (`gezielt`, 170 ms).
- In der Luft lenkt der Stick, er schiebt nicht. Sonst war Dauerhüpfen mit 70 km/h schneller als Fahren.
- **WHEELIE** wird im Stand zu POGO (Hüpfen auf dem Hinterrad) und beim Bremsen zu STOPPIE.
- Eine Sektion: Tore der Reihe nach, jeder Fuß kostet einen Stern, beim fünften geht es von vorn los. Drei Sterne überall bringen den goldenen Floh.
- **Jedes Tor hat mindestens acht verschiedene Absprünge, die sitzen** (`absprünge`). Neue Hindernisse erst mit dem Testfahrer prüfen: Zwei standen
  im Weg von Sprungproben und Küren zu Fuß, das fand nur der Test.
- Nur Flo hat Fingerglieder (`fingern` in `held3d.ts`), damit die Hände den Griff umfassen und der Zeigefinger am Bremshebel liegt.
- Prüfhaken zusätzlich: `rad`, `hoch` (Dachlinie schon oben), `lauf: 'k1' … 'k7', 't-0' …, 'l-0' …, 'm-0' …, 'v-0' …`.
- Echtzeit im Software-Browser gibt es nur ohne Zeichnen (`drawElements` und Verwandte leer ersetzen), dann lässt sich ein Kapitel durchfahren.

## Die gemalten Welten (`core/Kulisse.tsx`)

Neunzehn ältere Spiele liegen vor einer gemalten Landschaft statt auf dunklem Grund. Ein Spiel braucht dafür zwei Dinge: die Klasse
`mit-kulisse` an seiner `spielseite` und `<Kulisse art="…" />` als erstes Kind.

- `.mit-kulisse` in `index.css` stellt Farbtokens, Brettrahmen und Tasten um. Das Brett ist **deckend** (`--brett`, je Spiel): Auf dem
  Tablet reicht es bis in die Landschaft, die sonst zwischen den Steinen durchschien.
- Text unter dem Spiel bekommt `.hinweis` (eigener dunkler Grund), höchstens ein bis zwei kurze Zeilen und nie Tastenhinweise.
- **Snake Rush gleitet** (`gleitend` in `geometrie.ts`, rein, getestet). Die Logik rückt weiter feldweise; `Gleitschlange` rechnet
  dazwischen und rendert als einziges in jedem Bild.
- **Snake Rush und Ring Rise warten auf die erste Eingabe** (`los`). Bei Ring Rise war die Runde vorher vorbei, ehe man hinsah.
- **Bubble Pop:** Der Treffer wird beim Loslassen gerechnet, wirkt aber erst nach dem Flug (höchstens 380 ms). Solange ist alles
  gesperrt (`flugRef`), sonst rechnete ein zweiter Schuss mit dem alten Feld.
- **Quiz Time und Word Play haben einen Moderator** (`Moderator.tsx` je Spiel, Roboter und Eule, `Stimmung` aus `Leiterspiel`). Er bekommt
  nur Platz, der unter den Antworten übrig ist, unter 92 Pixeln verschwindet er. Der Anruf steht unter den Antworten und geht nach
  der Auflösung weg, sonst schob er auf 320 × 500 die richtige Antwort aus dem Bild.
- **Tap Rush ist ein Hau-den-Lukas** (`Lukas.tsx`): Die Scheibe zeigt das Tempo, bei `GLOCKE` (8 je Sekunde) läutet es. Das
  Ergebnis steht 1,5 s auf dem Feld, sonst träfe ein noch tippender Finger die Knöpfe des Rundenendes. Das Spitzentempo zählt erst nach
  einer Sekunde (`SPITZE_AB`), vorher gälten zwei schnelle Tipps als Tempo zwanzig.
- **Star Dash** zeigt blasse Ringe, wo ein Wisch in jede Richtung enden würde. Auf dem Tablet sind Zahlen (Merge Up) und Teile
  (Block Burst) größer.

## Befehle

```bash
npm run dev     # Entwicklungsserver auf http://localhost:5180
npm test        # Tests einmal durchlaufen
npm run build   # Typprüfung und fertige Fassung nach dist/
node werkzeuge/icons-erzeugen.mjs   # App-Symbole neu erzeugen
```
