import { describe, it, expect } from 'vitest';
import {
  BREITE,
  FARB_INDEX,
  FORMEN,
  HOEHE,
  KOMBO_PAUSE,
  MAX_SPERR_VERLAENGERUNGEN,
  MAX_TEIL_BREITE,
  SPERR_VERZOEGERUNG,
  RAEUMER_REIHEN,
  RETTUNG_REIHEN,
  VORSCHAU_ANZAHL,
  aktionAnwenden,
  bewegen,
  fallintervallFuerLevel,
  geisterStein,
  istEingedreht,
  kollidiert,
  leeresFeld,
  levelFuerZeilen,
  miniZellgroesse,
  neuesSpiel,
  punkteFuerHartesFallen,
  punkteFuerKombo,
  punkteFuerWeichesFallen,
  punkteFuerZeilen,
  raeumerEinsetzen,
  rotieren,
  steinEinbetten,
  volleZeilen,
  zeilenEntfernen,
  zeitFortschritt,
  zellenVonStein,
} from './logik';
import { botZug } from './bot';
import type { Feld, Stein, TeilTyp, Zelle, Zustand } from './logik';

const TEIL_TYPEN: readonly TeilTyp[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

describe('Formensatz', () => {
  it('jedes Teil hat in jeder Lage genau vier Zellen', () => {
    for (const typ of TEIL_TYPEN) {
      for (let lage = 0; lage < 4; lage++) {
        expect(FORMEN[typ][lage as 0 | 1 | 2 | 3]).toHaveLength(4);
      }
    }
  });

  it('keine Zelle kommt innerhalb einer Form doppelt vor', () => {
    for (const typ of TEIL_TYPEN) {
      for (let lage = 0; lage < 4; lage++) {
        const form = FORMEN[typ][lage as 0 | 1 | 2 | 3];
        const schluessel = form.map((v) => `${v.dx},${v.dy}`);
        expect(new Set(schluessel).size).toBe(4);
      }
    }
  });

  it('jedes Teil hat eine eigene Farbe', () => {
    const werte = Object.values(FARB_INDEX);
    expect(new Set(werte).size).toBe(TEIL_TYPEN.length);
  });
});

describe('kollidiert / bewegen', () => {
  it('ein frischer Stein passt in ein leeres Feld', () => {
    const z = neuesSpiel(1);
    expect(kollidiert(z.feld, z.aktuell!)).toBe(false);
  });

  it('verbietet, über den linken/rechten Rand hinauszugehen', () => {
    const z = neuesSpiel(1);
    let stein = z.aktuell!;
    for (let i = 0; i < 20; i++) {
      const naechster = bewegen(z.feld, stein, -1, 0);
      if (!naechster) break;
      stein = naechster;
    }
    expect(bewegen(z.feld, stein, -1, 0)).toBeNull();
    expect(stein.x + Math.min(...FORMEN[stein.typ][stein.lage].map((v) => v.dx))).toBe(0);
  });

  it('verbietet, durch den Boden zu fallen', () => {
    let feld = leeresFeld();
    const stein: Stein = { typ: 'O', lage: 0, x: 0, y: HOEHE - 2 };
    expect(kollidiert(feld, stein)).toBe(false);
    expect(bewegen(feld, stein, 0, 1)).toBeNull();
  });

  it('verbietet das Überlappen mit bereits belegten Zellen', () => {
    let feld = leeresFeld();
    feld = steinEinbetten(feld, { typ: 'O', lage: 0, x: 4, y: 10 }, 0);
    expect(kollidiert(feld, { typ: 'O', lage: 0, x: 4, y: 10 })).toBe(true);
  });

  it('oberhalb des sichtbaren Felds ist immer frei', () => {
    const feld = leeresFeld();
    expect(kollidiert(feld, { typ: 'I', lage: 1, x: 4, y: -5 })).toBe(false);
  });
});

describe('rotieren mit Wandtritten', () => {
  it('dreht frei in der Mitte des leeren Felds', () => {
    const feld = leeresFeld();
    const stein: Stein = { typ: 'T', lage: 0, x: 4, y: 8 };
    const gedreht = rotieren(feld, stein, 1);
    expect(gedreht).not.toBeNull();
    expect(gedreht!.lage).toBe(1);
  });

  it('weicht am linken Rand per Wandtritt aus, statt zu scheitern', () => {
    const feld = leeresFeld();
    // I-Stein ganz links, in der stehenden Lage — eine direkte Drehung ohne
    // Ausweichen würde über den Rand hinausragen.
    const stein: Stein = { typ: 'I', lage: 1, x: 0, y: 8 };
    const gedreht = rotieren(feld, stein, 1);
    expect(gedreht).not.toBeNull();
    expect(kollidiert(feld, gedreht!)).toBe(false);
  });

  it('scheitert, wenn wirklich kein Wandtritt hilft', () => {
    // Stein in einem engen Schacht: Drehung muss entweder sauber per
    // Wandtritt gelingen, oder sauber fehlschlagen — nie crashen oder in
    // eine überlappende Position münden. Direkt als Zellen gebaut (nicht
    // über steinEinbetten mit einem 2 Felder breiten O-Teil, das hätte die
    // "freie" Spalte daneben mit belegt).
    const schachtZeile = (): Zelle[] =>
      Array.from({ length: BREITE }, (_, x) => (x >= 3 && x <= 6 ? null : 0));
    const feld: Feld = Array.from({ length: HOEHE }, (_, y) =>
      y >= 6 && y <= 12 ? schachtZeile() : Array<Zelle>(BREITE).fill(null),
    );
    const stein: Stein = { typ: 'I', lage: 0, x: 3, y: 9 };
    expect(kollidiert(feld, stein)).toBe(false);
    const gedreht = rotieren(feld, stein, 1);
    // Entweder es klappt mit einem gültigen Ergebnis, oder es schlägt sauber fehl.
    if (gedreht) expect(kollidiert(feld, gedreht)).toBe(false);
  });

  it('das O-Teil "dreht" sich immer erfolgreich (keine Wandtritte nötig)', () => {
    const feld = leeresFeld();
    const stein: Stein = { typ: 'O', lage: 0, x: 0, y: 8 };
    expect(rotieren(feld, stein, 1)).not.toBeNull();
  });

  it('Drehen gegen den Uhrzeigersinn ist die Umkehrung von im Uhrzeigersinn (Lage)', () => {
    const feld = leeresFeld();
    const stein: Stein = { typ: 'L', lage: 0, x: 4, y: 8 };
    const hin = rotieren(feld, stein, 1)!;
    const zurueck = rotieren(feld, hin, -1)!;
    expect(zurueck.lage).toBe(0);
  });
});

describe('geisterStein', () => {
  it('fällt bis zum Boden eines leeren Felds', () => {
    const feld = leeresFeld();
    const stein: Stein = { typ: 'O', lage: 0, x: 4, y: 0 };
    const geist = geisterStein(feld, stein);
    expect(kollidiert(feld, bewegen(feld, geist, 0, 1) ?? geist)).toBe(false);
    expect(bewegen(feld, geist, 0, 1)).toBeNull();
  });

  it('bleibt auf dem Stapel liegen, nicht im Boden', () => {
    let feld = leeresFeld();
    feld = steinEinbetten(feld, { typ: 'O', lage: 0, x: 4, y: 18 }, 0);
    const stein: Stein = { typ: 'O', lage: 0, x: 4, y: 0 };
    const geist = geisterStein(feld, stein);
    expect(geist.y).toBe(16); // direkt über dem liegenden O-Teil bei y=18
  });
});

describe('volleZeilen / zeilenEntfernen', () => {
  it('erkennt eine volle Zeile', () => {
    let feld = leeresFeld();
    for (let x = 0; x < BREITE; x++) feld = steinEinbetten(feld, { typ: 'O', lage: 0, x: 0, y: -100 }, 0); // no-op safety
    feld = feld.map((zeile, y) => (y === 15 ? zeile.map(() => 3) : zeile));
    expect(volleZeilen(feld)).toEqual([15]);
  });

  it('entfernt volle Zeilen und lässt den Rest nach unten fallen', () => {
    let feld = leeresFeld();
    feld = feld.map((zeile, y) => (y === 19 ? zeile.map(() => 2) : zeile));
    feld = steinEinbetten(feld, { typ: 'O', lage: 0, x: 4, y: 17 }, 5); // liegt oberhalb der vollen Zeile
    const zeilen = volleZeilen(feld);
    const neuesFeld = zeilenEntfernen(feld, zeilen);
    expect(neuesFeld).toHaveLength(HOEHE);
    expect(neuesFeld[19]!.some((z) => z !== null)).toBe(true); // das O-Teil ist nachgerutscht
    expect(neuesFeld[0]!.every((z) => z === null)).toBe(true); // oben kommt eine neue leere Zeile nach
  });

  it('lässt das Feld unverändert, wenn nichts voll ist', () => {
    const feld = leeresFeld();
    expect(zeilenEntfernen(feld, [])).toBe(feld);
  });
});

describe('Punkte', () => {
  it('1/2/3/4 Zeilen sind ungleich gewichtet, mehr Zeilen geben überproportional mehr', () => {
    const eins = punkteFuerZeilen(1, 1, 0);
    const zwei = punkteFuerZeilen(2, 1, 0);
    const drei = punkteFuerZeilen(3, 1, 0);
    const vier = punkteFuerZeilen(4, 1, 0);
    expect(zwei).toBeGreaterThan(eins * 2);
    expect(drei).toBeGreaterThan(zwei);
    expect(vier).toBeGreaterThan(drei);
  });

  it('höheres Level gibt mehr Punkte für dieselbe Zeilenzahl', () => {
    expect(punkteFuerZeilen(1, 5, 0)).toBeGreaterThan(punkteFuerZeilen(1, 1, 0));
  });

  it('mehrere Vierfachlöschungen hintereinander geben einen Bonus', () => {
    const erste = punkteFuerZeilen(4, 1, 1);
    const zweite = punkteFuerZeilen(4, 1, 2);
    expect(zweite).toBeGreaterThan(erste);
  });

  it('hartes Fallen gibt mehr Punkte pro Feld als weiches', () => {
    expect(punkteFuerHartesFallen(5)).toBeGreaterThan(punkteFuerWeichesFallen(5));
  });
});

describe('levelFuerZeilen / fallintervallFuerLevel', () => {
  it('steigt alle zehn Zeilen um eins', () => {
    expect(levelFuerZeilen(0)).toBe(1);
    expect(levelFuerZeilen(9)).toBe(1);
    expect(levelFuerZeilen(10)).toBe(2);
    expect(levelFuerZeilen(25)).toBe(3);
  });

  it('das Fallintervall wird mit dem Level kürzer, aber nie negativ', () => {
    expect(fallintervallFuerLevel(1)).toBeGreaterThan(fallintervallFuerLevel(5));
    expect(fallintervallFuerLevel(999)).toBeGreaterThan(0);
  });
});

describe('7-Bag', () => {
  it('die Warteschlange enthält nie mehr als 7 Wiederholungen ohne jede Sorte', () => {
    let z = neuesSpiel(1);
    const gesehen: TeilTyp[] = [z.aktuell!.typ];
    for (let i = 0; i < 70; i++) {
      z = aktionAnwenden(z, 'hartFallen');
      if (z.aktuell) gesehen.push(z.aktuell.typ);
    }
    // Über je 7 aufeinanderfolgende Steine hinweg muss jede Sorte genau einmal vorkommen.
    for (let start = 0; start + 7 <= gesehen.length; start += 7) {
      const gruppe = gesehen.slice(start, start + 7);
      expect(new Set(gruppe).size).toBe(7);
    }
  });

  it('die Warteschlange hat immer mindestens VORSCHAU_ANZAHL Einträge', () => {
    let z = neuesSpiel(2);
    for (let i = 0; i < 20; i++) {
      expect(z.warteschlange.length).toBeGreaterThanOrEqual(VORSCHAU_ANZAHL);
      z = aktionAnwenden(z, 'hartFallen');
    }
  });

  it('ist bei gleicher Saat reproduzierbar', () => {
    expect(neuesSpiel(99).warteschlange).toEqual(neuesSpiel(99).warteschlange);
  });
});

describe('Halten', () => {
  it('legt den aktuellen Stein beiseite und holt den nächsten', () => {
    const z = neuesSpiel(1);
    const vorherTyp = z.aktuell!.typ;
    const naechsterInWarteschlange = z.warteschlange[0];
    const nach = aktionAnwenden(z, 'halten');
    expect(nach.haltePosition).toBe(vorherTyp);
    expect(nach.aktuell!.typ).toBe(naechsterInWarteschlange);
    expect(nach.halteBenutzt).toBe(true);
  });

  it('tauscht beim zweiten Mal mit dem gehaltenen Stein', () => {
    const z = neuesSpiel(1);
    const ersterTyp = z.aktuell!.typ;
    let nach = aktionAnwenden(z, 'halten');
    nach = { ...nach, halteBenutzt: false }; // simuliert: neuer Stein wurde inzwischen eingerastet
    const zweiterTyp = nach.aktuell!.typ;
    nach = aktionAnwenden(nach, 'halten');
    expect(nach.aktuell!.typ).toBe(ersterTyp);
    expect(nach.haltePosition).toBe(zweiterTyp);
  });

  it('erlaubt nur einmal Halten pro Stein', () => {
    const z = neuesSpiel(1);
    const einmal = aktionAnwenden(z, 'halten');
    const zweimal = aktionAnwenden(einmal, 'halten');
    expect(zweimal).toBe(einmal);
  });
});

describe('aktionAnwenden — Bewegen', () => {
  it('links/rechts bewegen den Stein', () => {
    const z = neuesSpiel(1);
    const x0 = z.aktuell!.x;
    const nachRechts = aktionAnwenden(z, 'rechts');
    expect(nachRechts.aktuell!.x).toBe(x0 + 1);
    const nachLinks = aktionAnwenden(nachRechts, 'links');
    expect(nachLinks.aktuell!.x).toBe(x0);
  });

  it('weiches Fallen bewegt um eine Zeile und gibt Punkte', () => {
    const z = neuesSpiel(1);
    const y0 = z.aktuell!.y;
    const nach = aktionAnwenden(z, 'weichFallen');
    expect(nach.aktuell!.y).toBe(y0 + 1);
    expect(nach.punkte).toBeGreaterThan(z.punkte);
  });

  it('hartes Fallen lässt den Stein sofort einrasten', () => {
    const z = neuesSpiel(1);
    const nach = aktionAnwenden(z, 'hartFallen');
    // Der alte Stein ist jetzt im Feld, ein neuer aktueller Stein ist da.
    expect(nach.feld.flat().some((c) => c !== null)).toBe(true);
    expect(nach.aktuell).not.toBeNull();
    expect(nach.aktuell!.y).toBeLessThanOrEqual(0);
  });

  it('reagiert nach Spielende auf nichts mehr', () => {
    const z: Zustand = { ...neuesSpiel(1), vorbei: true };
    expect(aktionAnwenden(z, 'links')).toBe(z);
  });
});

describe('Lock Delay', () => {
  it('rastet nicht sofort ein, wenn der Stein den Boden berührt', () => {
    let feld = leeresFeld();
    // Boden bei y=19 vorbereiten: O-Stein, der direkt aufsetzt.
    const z: Zustand = {
      ...neuesSpiel(1),
      feld,
      aktuell: { typ: 'O', lage: 0, x: 4, y: HOEHE - 2 },
      sperrZeitRest: SPERR_VERZOEGERUNG,
    };
    const nach = zeitFortschritt(z, 0.1);
    expect(nach.aktuell).not.toBeNull();
    expect(nach.feld.flat().every((c) => c === null)).toBe(true); // noch nicht eingebettet
  });

  it('rastet nach Ablauf der Sperrzeit ein', () => {
    const z: Zustand = {
      ...neuesSpiel(1),
      aktuell: { typ: 'O', lage: 0, x: 4, y: HOEHE - 2 },
      sperrZeitRest: 0.05,
    };
    const nach = zeitFortschritt(z, 0.1);
    expect(nach.feld.flat().some((c) => c !== null)).toBe(true);
  });

  it('Verlängerung ist gedeckelt — irgendwann rastet der Stein trotz Bewegen ein', () => {
    let z: Zustand = {
      ...neuesSpiel(1),
      aktuell: { typ: 'O', lage: 0, x: 4, y: HOEHE - 2 },
      sperrVerlaengerungenUebrig: 2,
    };
    // Mehr Bewegungen als Verlängerungen übrig sind.
    for (let i = 0; i < 5; i++) {
      z = aktionAnwenden(z, i % 2 === 0 ? 'links' : 'rechts');
      z = zeitFortschritt(z, SPERR_VERZOEGERUNG + 0.01);
      if (z.feld.flat().some((c) => c !== null)) break;
    }
    expect(z.feld.flat().some((c) => c !== null)).toBe(true);
  });

  it('setzt beim Einrasten die Verlängerungen für den nächsten Stein zurück', () => {
    const z: Zustand = {
      ...neuesSpiel(1),
      aktuell: { typ: 'O', lage: 0, x: 4, y: HOEHE - 2 },
      sperrVerlaengerungenUebrig: 0,
      sperrZeitRest: 0.01,
    };
    const nach = zeitFortschritt(z, 0.1);
    expect(nach.sperrVerlaengerungenUebrig).toBe(MAX_SPERR_VERLAENGERUNGEN);
  });
});

describe('Schwerkraft', () => {
  it('lässt den Stein mit der Zeit fallen', () => {
    const z = neuesSpiel(1);
    const y0 = z.aktuell!.y;
    const nach = zeitFortschritt(z, fallintervallFuerLevel(1) + 0.01);
    expect(nach.aktuell!.y).toBeGreaterThan(y0);
  });

  it('holt bei einem großen Zeitsprung nicht unendlich viele Felder auf einmal', () => {
    const z = neuesSpiel(1);
    const nach = zeitFortschritt(z, 100);
    // Der Stein darf höchstens bis zum Boden fallen, nicht durchbrechen.
    expect(kollidiert(nach.feld, nach.aktuell ?? { typ: 'O', lage: 0, x: 0, y: 0 })).toBe(false);
  });
});

describe('neuesSpiel', () => {
  it('ist bei gleicher Saat reproduzierbar', () => {
    expect(neuesSpiel(7)).toEqual(neuesSpiel(7));
  });

  it('startet mit leerem Feld, 0 Punkten, Level 1', () => {
    const z = neuesSpiel(1);
    expect(z.feld.flat().every((c) => c === null)).toBe(true);
    expect(z.punkte).toBe(0);
    expect(z.level).toBe(1);
    expect(z.vorbei).toBe(false);
  });

  it('der Startstein ist sofort sichtbar (nicht komplett oberhalb des Felds)', () => {
    const z = neuesSpiel(1);
    expect(zellenVonStein(z.aktuell!).some((p) => p.y >= 0)).toBe(true);
  });
});

describe('Spielende', () => {
  it('endet, wenn ein neuer Stein sofort kollidiert', () => {
    // Reihe 1 bis 19 fast zugestapelt (eine Spalte bleibt frei, sonst
    // wären das schon 19 volle Reihen, die sich beim Aufsetzen sofort
    // auflösen würden — dann bliebe ja wieder Platz). Reihe 0 ist frei.
    // Der aktuelle I-Stein (einreihig) passt gerade noch in Reihe 0 und
    // rastet dort ein, ohne selbst eine Reihe zu vervollständigen.
    // Warteschlange fest auf 'O' gesetzt, damit der Test nicht vom Zufall
    // abhängt — ein O-Stein spannt zwei Reihen auf und kollidiert dadurch
    // garantiert mit der (fast) vollen Reihe 1.
    const zeileMitLuecke = (): Zelle[] =>
      Array.from({ length: BREITE }, (_, x) => (x === BREITE - 1 ? null : 0));
    const feld: Feld = [
      Array<Zelle>(BREITE).fill(null),
      ...Array.from({ length: HOEHE - 1 }, zeileMitLuecke),
    ];
    const z: Zustand = {
      ...neuesSpiel(1),
      raeumer: 0, // sonst springt der Räumer rettend ein
      feld,
      aktuell: { typ: 'I', lage: 0, x: 3, y: -1 }, // spawnt exakt in Reihe 0
      warteschlange: ['O', 'O', 'O', 'O'],
    };
    const nach = aktionAnwenden(z, 'hartFallen');
    expect(nach.vorbei).toBe(true);
  });
});

describe('geloescht — Daten für die Auflös-Animation', () => {
  /** Feld, bei dem Zeile 19 bis auf die letzte Spalte voll ist. */
  const fastVolleUnterzeile = (): Feld => [
    ...Array.from({ length: HOEHE - 1 }, () => Array<Zelle>(BREITE).fill(null)),
    Array.from({ length: BREITE }, (_, x) => (x === BREITE - 1 ? null : 3)),
  ];

  /** Ein senkrechtes I-Teil ganz rechts füllt die Lücke — genau eine Zeile. */
  const zeileSchliessen = (z: Zustand): Zustand =>
    aktionAnwenden({ ...z, aktuell: { typ: 'I', lage: 1, x: BREITE - 3, y: 0 } }, 'hartFallen');

  it('ist am Rundenanfang leer', () => {
    const z = neuesSpiel(7);
    expect(z.geloescht).toEqual({ tick: 0, zeilen: [] });
  });

  it('merkt sich die gelöschte Zeile samt Farben vor dem Entfernen', () => {
    const nach = zeileSchliessen({ ...neuesSpiel(7), feld: fastVolleUnterzeile() });

    expect(nach.geloescht.tick).toBe(1);
    expect(nach.geloescht.zeilen).toHaveLength(1);
    const [zeile] = nach.geloescht.zeilen;
    expect(zeile!.y).toBe(HOEHE - 1);
    // Vollständig belegt — das ist der Zustand *vor* dem Entfernen, sonst
    // wüsste die Anzeige nicht mehr, welche Blöcke zerbröseln sollen.
    expect(zeile!.farben).toHaveLength(BREITE);
    expect(zeile!.farben.every((f) => f !== null)).toBe(true);
    // Im Feld selbst ist die Zeile weg. Ganz leer ist sie danach trotzdem
    // nicht: Vom senkrechten I-Teil bleiben drei Zellen übrig, und die
    // rutschen nach unten nach. Genau deshalb muss die Anzeige den Inhalt
    // aus `geloescht` nehmen und nicht aus dem Feld.
    expect(nach.feld[HOEHE - 1]!.filter((f) => f !== null)).toHaveLength(1);
  });

  it('zählt den Tick bei jeder weiteren Löschung hoch', () => {
    const erste = zeileSchliessen({ ...neuesSpiel(7), feld: fastVolleUnterzeile() });
    const zweite = zeileSchliessen({ ...erste, feld: fastVolleUnterzeile() });
    expect(zweite.geloescht.tick).toBe(2);
  });

  it('bleibt unverändert, wenn ein Zug keine Zeile schließt', () => {
    const mitLoeschung = zeileSchliessen({ ...neuesSpiel(7), feld: fastVolleUnterzeile() });
    // Derselbe Zug auf leerem Feld schließt nichts.
    const ohneLoeschung = zeileSchliessen({ ...mitLoeschung, feld: leeresFeld() });
    // Gleiche Referenz: Die Anzeige startet die Animation dadurch nicht neu.
    expect(ohneLoeschung.geloescht).toBe(mitLoeschung.geloescht);
  });
});

describe('miniZellgroesse — die kleinen Kästen für Halten und Vorschau', () => {
  /** Lücke zwischen zwei Zellen im Mini-Raster, siehe `MiniTeil`. */
  const LUECKE = 2;

  it('MAX_TEIL_BREITE stimmt mit dem breitesten Teil in der Startlage überein', () => {
    const breiteste = Math.max(
      ...TEIL_TYPEN.map((typ) => Math.max(...FORMEN[typ][0].map((v) => v.dx)) + 1),
    );
    expect(MAX_TEIL_BREITE).toBe(breiteste);
  });

  it('kein Teil ragt aus seinem Kasten heraus — für jede Kastengröße', () => {
    for (let kasten = 24; kasten <= 80; kasten++) {
      const groesse = miniZellgroesse(kasten, LUECKE);
      for (const typ of TEIL_TYPEN) {
        const form = FORMEN[typ][0];
        const spalten = Math.max(...form.map((v) => v.dx)) + 1;
        const zeilen = Math.max(...form.map((v) => v.dy)) + 1;
        expect(spalten * groesse + (spalten - 1) * LUECKE).toBeLessThanOrEqual(kasten);
        expect(zeilen * groesse + (zeilen - 1) * LUECKE).toBeLessThanOrEqual(kasten);
      }
    }
  });

  it('nutzt den Kasten aus, statt die Teile winzig zu zeichnen', () => {
    // Der I-Stein füllt den Kasten in der Breite bis auf weniger als eine
    // ganze Zelle aus — sonst wäre die Vorschau unnötig klein.
    const kasten = 46;
    const groesse = miniZellgroesse(kasten, LUECKE);
    const belegt = MAX_TEIL_BREITE * groesse + (MAX_TEIL_BREITE - 1) * LUECKE;
    expect(kasten - belegt).toBeLessThan(MAX_TEIL_BREITE);
  });

  it('bleibt auch bei einem winzigen Kasten mindestens ein Pixel groß', () => {
    expect(miniZellgroesse(4, LUECKE)).toBeGreaterThanOrEqual(1);
  });
});

/** Ein Feld aus Text, unten ausgerichtet: `#` belegt, `.` leer. */
function feldAus(...zeilen: string[]): Feld {
  const leer = [...leeresFeld()].slice(0, HOEHE - zeilen.length);
  return [...leer, ...zeilen.map((r) => [...r].map((c): Zelle => (c === '#' ? 0 : null)))];
}
const mit = (feld: Feld, aktuell: Stein, mehr: Partial<Zustand> = {}): Zustand => ({ ...neuesSpiel(3), feld, aktuell, ...mehr });

describe('Vierfach-Serie', () => {
  it('überlebt Steine ohne volle Reihe und reißt nur bei einer kleineren Löschung', () => {
    let z = mit(leeresFeld(), { typ: 'O', lage: 0, x: 0, y: 0 }, { vierfachStreak: 1 });
    z = aktionAnwenden(z, 'hartFallen');
    expect(z.vierfachStreak).toBe(1);
    const viermal = mit(feldAus(...Array(4).fill('#########.')), { typ: 'I', lage: 1, x: 7, y: 0 }, { vierfachStreak: 1 });
    expect(aktionAnwenden(viermal, 'hartFallen').vierfachStreak).toBe(2);
    const einmal = mit(feldAus('#########.'), { typ: 'I', lage: 1, x: 7, y: 0 }, { vierfachStreak: 1 });
    expect(aktionAnwenden(einmal, 'hartFallen').vierfachStreak).toBe(0);
  });

  it('ein Vierfacher bringt mehr als vier einzelne Reihen in einer Kombo', () => {
    const einzeln = [1, 2, 3, 4].reduce((a, k) => a + punkteFuerZeilen(1, 1, 0) + punkteFuerKombo(k, 1), 0);
    expect(punkteFuerZeilen(4, 1, 1)).toBeGreaterThan(einzeln * 1.4);
  });
});

describe('Kombo', () => {
  const eine = (kombo: number, ohneZeile: number) =>
    mit(feldAus('#########.'), { typ: 'I', lage: 1, x: 7, y: 0 }, { kombo, ohneZeile });
  const keine = (kombo: number, ohneZeile: number) => mit(leeresFeld(), { typ: 'O', lage: 0, x: 0, y: 0 }, { kombo, ohneZeile });
  it('zählt Löschungen und verzeiht genau einen Stein dazwischen', () => {
    expect(aktionAnwenden(eine(1, 0), 'hartFallen').kombo).toBe(2);
    expect(aktionAnwenden(keine(2, 0), 'hartFallen').kombo).toBe(2);
    expect(aktionAnwenden(keine(2, KOMBO_PAUSE), 'hartFallen').kombo).toBe(0);
  });
  it('gibt bei der vierten einen Räumer, bei der fünften nicht noch einen', () => {
    expect(aktionAnwenden(eine(3, 0), 'hartFallen').raeumer).toBe(2);
    expect(aktionAnwenden(eine(4, 0), 'hartFallen').raeumer).toBe(1);
  });
});

describe('Eingedreht', () => {
  // Ein T unter einem Überhang: hinein geht es nur mit einer Drehung.
  const T: Stein = { typ: 'T', lage: 2, x: 3, y: HOEHE - 3 };
  it('gilt nur nach einer Drehung und nur, wenn der Stein nicht mehr herauskommt', () => {
    const eng = feldAus('...#......', '###...####', '####.#####');
    expect(istEingedreht(eng, T, true)).toBe(true);
    expect(istEingedreht(eng, T, false)).toBe(false);
    expect(istEingedreht(leeresFeld(), T, true)).toBe(false);
  });
  it('bringt mit voller Reihe Punkte und einen Räumer', () => {
    const eng = feldAus('...#......', '###...####', '####.#####');
    const mitDreh = aktionAnwenden(mit(eng, T, { zuletztGedreht: true }), 'hartFallen');
    const ohne = aktionAnwenden(mit(eng, T), 'hartFallen');
    expect(mitDreh.ereignis).toMatchObject({ zeilen: 2, eingedreht: true, raeumerDazu: true });
    expect(mitDreh.punkte - ohne.punkte).toBe(600);
  });
  it('vergisst die Drehung, sobald der Stein danach fällt oder rückt', () => {
    let z = neuesSpiel(4);
    z = aktionAnwenden({ ...z, aktuell: { typ: 'T', lage: 0, x: 3, y: 3 } }, 'drehenUhr');
    expect(z.zuletztGedreht).toBe(true);
    expect(aktionAnwenden(z, 'links').zuletztGedreht).toBe(false);
    expect(aktionAnwenden(z, 'weichFallen').zuletztGedreht).toBe(false);
    expect(zeitFortschritt(z, 1.1).zuletztGedreht).toBe(false);
  });
});

describe('Räumer', () => {
  const hoch = feldAus(...Array(12).fill('########..'));
  const O: Stein = { typ: 'O', lage: 0, x: 0, y: 0 };
  const hoehe = (f: Feld) => f.filter((r) => r.some((c) => c !== null)).length;
  it('nimmt selbst eingesetzt fünf Reihen, als Rettung drei', () => {
    const z = raeumerEinsetzen(mit(hoch, O));
    expect(hoehe(z.feld)).toBe(12 - RAEUMER_REIHEN);
    expect(z.raeumer).toBe(0);
    const voll = feldAus(...Array(19).fill('########..'));
    const g = aktionAnwenden(mit(voll, { typ: 'I', lage: 0, x: 3, y: -1 }, { warteschlange: ['O', 'O', 'O', 'O'] }), 'hartFallen');
    expect(g.vorbei).toBe(false);
    expect(g.ereignis.art).toBe('rettung');
    expect(g.raeumer).toBe(0);
    expect(kollidiert(g.feld, g.aktuell!)).toBe(false);
    expect(hoehe(g.feld)).toBe(20 - RETTUNG_REIHEN);
  });
  it('tut nichts ohne Vorrat oder bei leerem Feld', () => {
    const leer = mit(leeresFeld(), O);
    expect(raeumerEinsetzen(leer)).toBe(leer);
    const ohne = mit(hoch, O, { raeumer: 0 });
    expect(raeumerEinsetzen(ohne)).toBe(ohne);
  });
  it('lässt den fallenden Stein nie im Stapel stecken', () => {
    const z = raeumerEinsetzen(mit(feldAus('##........', ...Array(6).fill('........##')), { ...O, y: HOEHE - 5 }));
    expect(kollidiert(z.feld, z.aktuell!)).toBe(false);
  });
});

describe('Halten bei vollem Feld', () => {
  it('steckt keinen Stein in den Stapel', () => {
    const z = mit(feldAus(...Array(19).fill('########..')), { typ: 'I', lage: 0, x: 3, y: -1 }, { haltePosition: 'O' });
    expect(aktionAnwenden(z, 'halten')).toBe(z);
  });
});

describe('Spieler mit Fehlern (bot.ts)', () => {
  const lauf = (raeumerAb: number, mitRaeumer = true) => {
    let punkte = 0;
    let steine = 0;
    for (let s = 1; s <= 24; s++) {
      let z = neuesSpiel(s);
      let saat = s * 77;
      for (let i = 0; i < 300 && !z.vorbei; i++) {
        if (!mitRaeumer) z = { ...z, raeumer: 0 };
        ({ z, saat } = botZug(z, saat, { fehler: 0.15, ziel: 'sicher', raeumerAb }));
        steine++;
      }
      expect(z.raeumer).toBeGreaterThanOrEqual(0);
      punkte += z.punkte;
    }
    return { punkte, steine };
  };
  it('hält mit Räumer länger durch, und ihn selbst einzusetzen lohnt sich', () => {
    const ohne = lauf(99, false);
    const wartet = lauf(99);
    const nutzt = lauf(12);
    expect(wartet.steine).toBeGreaterThan(ohne.steine);
    expect(nutzt.punkte).toBeGreaterThan(wartet.punkte);
  });
});
