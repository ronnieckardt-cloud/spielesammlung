# LEAP CITY: Bestandsaufnahme, Prioritäten und Technik (Fassung 142)

## 1. Bestandsaufnahme

**Gab es schon, und es blieb unverändert:** offene 3-D-Stadt mit vier Tageszeiten und Winter, Schatten, Umgebungsverdeckung, Leuchten und Farbabstimmung, nasse Straßen mit
Spiegelung, beleuchtete Fenster, Tauben und Passanten, variable Sprunghöhe, Verzeihen an der Kante, Controller, Musik und Effekte getrennt regelbar, Stufen und
Fähigkeiten, Aufgaben des Tages, Parcours mit Medaillen, drei Schwierigkeiten, dreifach gesicherter Spielstand.

**Fehlte wirklich, jetzt eingebaut:** Bestzeiten und Verlauf, Erfolge, Ergebnisseite, Steuerung zum Nachschlagen, Pause im Querformat, sichtbare Federn, Ringe am Boden,
Rauch und Dampf, Funken am Rad.

## 2. Prioritäten

| | Quick Wins (erledigt) | Größere Vorhaben (offen) |
|---|---|---|
| Figur | Spiralfedern, Strecken und Stauchen, Lichtreif beim Absprung | Klettern und Überwinden aus echten Aufnahmen |
| Rad | Funken beim harten Bremsen und Aufkommen, Körner, Tempolinien ab 9 m/s | Teile zum Austauschen mit Wirkung |
| Stadt | Schornsteinrauch, Dampf am Rost, Nationaltheater von innen | Langer Jakob und Gerberstraße von innen |
| Spiel | Theaterkasse, Fall 6, Theatermission, Erfolge, Bestzeiten | Freunde treffen und Duell im Park (braucht Live-Verbindung) |

## 3. Technik in three.js

- **Federn:** eine `TubeGeometry` der Länge 1 je Fuß, nur über `scale.y` bewegt. Es entsteht nie neue Geometrie.
- **Ringe:** sechs wiederverwendete Flächen mit eigenem Shader. Licht addiert sich, Staub deckt.
- **Rauch und Dampf:** ein einziger Zeichenaufruf für höchstens 98 Schwaden. Ihre Lage rechnet die Grafikkarte aus der Uhr, der Prozessor sucht nur alle 0,7 s die
  nächsten Schornsteine.
- **Funken:** derselbe Ringspeicher mit 260 Teilchen wie bisher.

## 4. Oberflächen

Es gibt keine Bilddateien dafür, alles entsteht im Shader: Federstahl (Rauheit 0,3, Metall 0,55, Glut in der Farbe der Sohle), Staubring (ausgefranster Rand aus
zwei Sinuswellen), Rauch (weiche Glocke, tags hell, nachts blaugrau, über dem Rost warm angeleuchtet).

## 5. Die drei wichtigsten Effekte im Kern

```ts
// Feder: gedämpfter Schwinger in festen kleinen Schritten, deshalb auf jedem Gerät gleich
v += ((RUHE - lang) * HART - v * ZAEH) * dt;
lang = klemm(lang + v * dt, 0.015, LANG);

// Strecken und Stauchen: Das Volumen bleibt gleich
const k = 1 + zug;                       // -0,1 beim Aufkommen, bis +0,055 im Flug
figur.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
```

```glsl
// Rauch: Alter aus der Uhr, kein Zustand auf dem Prozessor
float t = fract(uZeit * 0.13 + versatz);
vec3 p = quelle + vec3(t * t * 2.6, t * 5.2, t * t * 1.1);
float deckung = smoothstep(0., .16, t) * pow(1. - t, 1.5);
```

## 6. Leistung

- Grenze für den Speicher: 900 MB in der Spitze beim Laden. Darüber beendet iOS die Seite, genau daran war Fassung 140 gescheitert.
- Stufen 3 bis 0 schalten nach gemessener Bildzeit von selbst zurück. Rauch: 14 Quellen, darunter sechs, auf Stufe 0 keiner.
- Bei „weniger Bewegung“ entfallen Strecken, Stauchen, Tempolinien und Rad-Funken.
- Nicht geprüft: Bildrate auf einem echten iPad.
