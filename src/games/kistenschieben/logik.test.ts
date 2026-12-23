import { describe, expect, it } from 'vitest';
import { LEVEL, RAETSEL } from './level';
import { lebendigeFelder, naechsterSchub } from './loeser';
import {
  LEVEL_ANZAHL,
  alsFeld,
  bestmarke,
  gehen,
  levelLesen,
  neuesLevel,
  neustart,
  punkteFuerZuege,
  stufe,
  wegZu,
  zurueck,
} from './logik';
import type { Richtung, Zustand } from './logik';

const RICHTUNGEN: readonly Richtung[] = ['oben', 'unten', 'links', 'rechts'];

describe('levelLesen', () => {
  it('liest Wände, Ziele, Kisten und Spieler heraus', () => {
    const { brett, spieler, kisten } = levelLesen(['####', '#@$#', '#. #', '####']);
    expect(brett.breite).toBe(4);
    expect(brett.hoehe).toBe(4);
    expect(spieler).toEqual({ x: 1, y: 1 });
    expect(kisten).toEqual([alsFeld({ x: 2, y: 1 }, 4)]);
    expect(brett.ziel[alsFeld({ x: 1, y: 2 }, 4)]).toBe(true);
  });

  it('versteht eine Kiste, die schon auf ihrem Ziel steht', () => {
    const { brett, kisten } = levelLesen(['###', '#*#', '###']);
    expect(kisten).toHaveLength(1);
    expect(brett.ziel[kisten[0]!]).toBe(true);
  });

  it('füllt kürzere Zeilen mit Boden auf', () => {
    const { brett } = levelLesen(['#####', '#@', '#####']);
    expect(brett.breite).toBe(5);
    expect(brett.wand).toHaveLength(15);
  });
});

describe('Die Level selbst', () => {
  it('hat überall genau einen Spieler und gleich viele Kisten wie Ziele', () => {
    for (let i = 0; i < LEVEL.length; i++) {
      const zeilen = LEVEL[i]!;
      const text = zeilen.join('');
      const spieler = (text.match(/[@+]/g) ?? []).length;
      const kisten = (text.match(/[$*]/g) ?? []).length;
      const ziele = (text.match(/[.*+]/g) ?? []).length;
      expect(spieler, `Level ${i + 1}: Spielerzahl`).toBe(1);
      expect(kisten, `Level ${i + 1}: Kisten passen zu Zielen`).toBe(ziele);
      expect(kisten, `Level ${i + 1}: mindestens eine Kiste`).toBeGreaterThan(0);
    }
  });

  it('ist überall ringsum von Wänden umschlossen', () => {
    // Ohne geschlossenen Rand könnte der Spieler aus dem Brett laufen —
    // die Regeln fangen das zwar ab, aber es wäre ein Baufehler.
    for (let i = 0; i < LEVEL.length; i++) {
      const { brett, spieler } = levelLesen(LEVEL[i]!);
      const { breite, hoehe, wand } = brett;
      for (let x = 0; x < breite; x++) {
        expect(wand[x], `Level ${i + 1}: obere Kante`).toBe(true);
        expect(wand[(hoehe - 1) * breite + x], `Level ${i + 1}: untere Kante`).toBe(true);
      }
      for (let y = 0; y < hoehe; y++) {
        expect(wand[y * breite], `Level ${i + 1}: linke Kante`).toBe(true);
        expect(wand[y * breite + breite - 1], `Level ${i + 1}: rechte Kante`).toBe(true);
      }
      expect(wand[alsFeld(spieler, breite)], `Level ${i + 1}: Spieler nicht in der Wand`).toBe(false);
    }
  });

  it('passt auf ein Handy', () => {
    // Mehr als zehn Felder Kantenlänge wird auf 375 Pixeln zu klein zum
    // Treffen — dann ist es kein Rätsel mehr, sondern Fingerakrobatik.
    for (const zeilen of LEVEL) {
      const { brett } = levelLesen(zeilen);
      expect(brett.breite).toBeLessThanOrEqual(10);
      expect(brett.hoehe).toBeLessThanOrEqual(10);
    }
  });
});

describe('gehen', () => {
  const einfach = () => neuesLevel(1);

  it('läuft auf ein freies Feld', () => {
    const z = gehen(einfach(), 'links');
    expect(z.spieler.x).toBe(2);
    expect(z.zuege).toBe(1);
  });

  it('schiebt eine Kiste, wenn dahinter Platz ist', () => {
    const start = einfach();
    const z = gehen(start, 'unten');
    expect(z.kisten).not.toEqual(start.kisten);
    expect(z.geloest).toBe(true);
  });

  it('bleibt an der Wand stehen und zählt das nicht als Zug', () => {
    let z = neuesLevel(1);
    // Nach oben ist bei Level 1 nach einem Schritt die Wand.
    z = gehen(z, 'oben');
    const anDerWand = gehen(z, 'oben');
    expect(anDerWand).toBe(z);
  });

  it('schiebt keine zwei Kisten hintereinander', () => {
    // Zwei Kisten in einer Reihe, Spieler davor: Das darf nicht gehen.
    const zeilen = ['#######', '#     #', '#@$$  #', '#  .. #', '#######'];
    const { brett, spieler, kisten } = levelLesen(zeilen);
    const z: Zustand = {
      level: 1,
      brett,
      spieler,
      kisten,
      zuege: 0,
      tipps: 0,
      verlauf: [],
      geloest: false,
    };
    expect(gehen(z, 'rechts')).toBe(z);
  });

  it('schiebt keine Kiste in eine Wand', () => {
    const zeilen = ['#####', '#@$##', '#    #', '#  .#', '#####'];
    const { brett, spieler, kisten } = levelLesen(zeilen);
    const z: Zustand = { level: 1, brett, spieler, kisten, zuege: 0, tipps: 0, verlauf: [], geloest: false };
    expect(gehen(z, 'rechts')).toBe(z);
  });

  it('rührt ein gelöstes Level nicht mehr an', () => {
    const geloest = gehen(neuesLevel(1), 'unten');
    expect(geloest.geloest).toBe(true);
    for (const r of RICHTUNGEN) expect(gehen(geloest, r)).toBe(geloest);
  });

  it('lässt eine geschobene Kiste auf ihrem Platz in der Liste', () => {
    // Daran hängt die Schub-Animation: Nur wenn Kiste Nummer 1 nach dem Zug
    // immer noch Nummer 1 ist, kann die Anzeige sie fahren lassen statt
    // springen. Wurde die Liste neu sortiert, überholte die geschobene
    // Kiste ihre Nachbarin und beide sprangen.
    const zeilen = ['#######', '#     #', '# $ $ #', '#  @  #', '# . . #', '#######'];
    const { brett, spieler, kisten } = levelLesen(zeilen);
    const z: Zustand = { level: 1, brett, spieler, kisten, zuege: 0, tipps: 0, verlauf: [], geloest: false };
    // Die rechte Kiste (Platz 1) einen Schritt nach oben schieben — sie
    // liegt danach vor der linken, darf aber nicht nach vorn rutschen.
    const rechts = gehen(z, 'rechts');
    const geschoben = gehen(rechts, 'oben');
    expect(geschoben.kisten[0]).toBe(z.kisten[0]);
    expect(geschoben.kisten[1]).toBeLessThan(z.kisten[1]!);
    expect(geschoben.kisten).toHaveLength(2);
  });
});

describe('stufe', () => {
  it('fängt nach dem letzten Level wieder von vorn an', () => {
    expect(stufe(1)).toBe(1);
    expect(stufe(LEVEL_ANZAHL)).toBe(LEVEL_ANZAHL);
    expect(stufe(LEVEL_ANZAHL + 1)).toBe(1);
    expect(stufe(0)).toBe(1);
  });
});

describe('zurueck', () => {
  it('macht einen Schritt rückgängig', () => {
    const start = neuesLevel(3);
    const nachher = gehen(start, 'oben');
    const wieder = zurueck(nachher);
    expect(wieder.spieler).toEqual(start.spieler);
    expect(wieder.kisten).toEqual(start.kisten);
  });

  it('holt auch eine geschobene Kiste zurück', () => {
    // Das ist der eigentliche Sinn: Eine Kiste in der Ecke ist sonst für
    // immer verloren.
    const start = neuesLevel(1);
    const geschoben = gehen(start, 'unten');
    const wieder = zurueck(geschoben);
    expect(wieder.kisten).toEqual(start.kisten);
    expect(wieder.geloest).toBe(false);
  });

  it('zählt als eigener Zug', () => {
    // Sonst könnte man beliebig lange probieren und trotzdem die volle
    // Punktzahl abräumen.
    const z = zurueck(gehen(neuesLevel(3), 'oben'));
    expect(z.zuege).toBe(2);
  });

  it('tut am Anfang nichts', () => {
    const start = neuesLevel(1);
    expect(zurueck(start)).toBe(start);
  });
});

describe('neustart', () => {
  it('stellt alles zurück, lässt aber den Zug-Zähler stehen', () => {
    const start = neuesLevel(3);
    const gelaufen = gehen(gehen(start, 'oben'), 'links');
    const frisch = neustart(gelaufen);
    expect(frisch.spieler).toEqual(start.spieler);
    expect(frisch.kisten).toEqual(start.kisten);
    expect(frisch.verlauf).toHaveLength(0);
    expect(frisch.zuege).toBe(gelaufen.zuege);
  });
});

describe('punkteFuerZuege', () => {
  it('belohnt kurze Lösungen und höhere Level', () => {
    expect(punkteFuerZuege(1, 10)).toBeGreaterThan(punkteFuerZuege(1, 40));
    expect(punkteFuerZuege(9, bestmarke(9))).toBeGreaterThan(punkteFuerZuege(1, bestmarke(1)));
  });

  it('fällt nie unter den Mindestwert', () => {
    expect(punkteFuerZuege(1, 5000)).toBe(50);
  });

  it('schmilzt mit jedem Zug, bis der Mindestwert erreicht ist', () => {
    // Daran hängt die Kopfzeile: Sie zeigt diesen Wert jetzt **laufend** an,
    // nicht mehr nur beim Lösen. Wäre der Wert eine Weile gleich, sähe es
    // aus, als koste ein Zug nichts — und genau das soll man sehen.
    for (let zuege = 0; zuege < 20; zuege++) {
      expect(punkteFuerZuege(5, zuege + 1)).toBeLessThan(punkteFuerZuege(5, zuege));
    }
  });

  it('rechnet nach der letzten Levelnummer wieder von vorn', () => {
    // Sonst wächst die Punktzahl endlos weiter, obwohl sich die Rätsel
    // wiederholen: Level 13 ist wieder das Ein-Schub-Rätsel aus Level 1 und
    // brächte trotzdem mehr Punkte als das schwerste Level überhaupt.
    expect(punkteFuerZuege(LEVEL_ANZAHL + 1, 4)).toBe(punkteFuerZuege(1, 4));
    expect(punkteFuerZuege(LEVEL_ANZAHL + 1, 4)).toBeLessThan(punkteFuerZuege(LEVEL_ANZAHL, 4));
  });
});

/**
 * Der wichtigste Test des ganzen Spiels: Bei einem Schiebe-Rätsel ist „unlösbar" kein
 * theoretisches Risiko, und ein Kind schriebe den Fehler sich selbst zu. Deshalb wird jede
 * mitgelieferte Lösung wirklich nachgespielt, mit denselben Regeln wie im Spiel.
 */
describe('Jedes Level ist lösbar', () => {
  const NAME: Record<string, Richtung> = { o: 'oben', u: 'unten', l: 'links', r: 'rechts' };

  it('die mitgelieferte Lösung löst es', () => {
    RAETSEL.forEach(({ loesung }, i) => {
      let z = neuesLevel(i + 1);
      for (const zeichen of loesung) {
        const neu = gehen(z, NAME[zeichen.toLowerCase()]!);
        expect(neu, `Level ${i + 1}: Zug ohne Wirkung`).not.toBe(z);
        z = neu;
      }
      expect(z.geloest, `Level ${i + 1}`).toBe(true);
      expect(z.zuege).toBe(bestmarke(i + 1));
    });
  });

  it('wird von Viertel zu Viertel schwerer', () => {
    const schuebe = RAETSEL.map((r) => r.loesung.replace(/[a-z]/g, '').length);
    const viertel = [0, 1, 2, 3].map((v) => {
      const teil = schuebe.slice(v * 10, v * 10 + 10);
      return teil.reduce((a, b) => a + b, 0) / teil.length;
    });
    for (let v = 1; v < 4; v++) expect(viertel[v]).toBeGreaterThan(viertel[v - 1]! * 1.2);
  });

  it('hat lauter verschiedene Rätsel', () => {
    expect(LEVEL_ANZAHL).toBe(40);
    expect(new Set(LEVEL.map((z) => z.join('|'))).size).toBe(40);
  });
});

describe('Der Löser', () => {
  const lage = (zeilen: string[]) => {
    const { brett, spieler, kisten } = levelLesen(zeilen);
    return naechsterSchub(brett, alsFeld(spieler, brett.breite), kisten);
  };

  it('führt mit seinen Tipps in jedem Level bis ans Ziel', () => {
    for (let level = 1; level <= LEVEL_ANZAHL; level++) {
      let z = neuesLevel(level);
      const { breite } = z.brett;
      let rest = naechsterSchub(z.brett, alsFeld(z.spieler, breite), z.kisten).schuebe;
      while (!z.geloest) {
        const { schub, schuebe } = naechsterSchub(z.brett, alsFeld(z.spieler, breite), z.kisten);
        expect(schuebe).toBe(rest);
        rest -= 1;
        const d = schub!.nach - schub!.kiste;
        for (const r of wegZu(z, schub!.kiste - d)!) z = gehen(z, r);
        z = gehen(z, d === 1 ? 'rechts' : d === -1 ? 'links' : d > 0 ? 'unten' : 'oben');
        expect(z.kisten).toContain(schub!.nach);
      }
    }
  });

  it('erkennt eine Kiste in der Ecke', () => {
    expect(lage(['######', '#$   #', '#  @.#', '######']).unloesbar).toBe(true);
  });

  it('erkennt zwei Kisten, die sich gegenseitig festklemmen', () => {
    expect(lage(['######', '# $$ #', '#  @ #', '# .. #', '######']).unloesbar).toBe(true);
  });

  it('hält kein Startbrett für verloren', () => {
    for (const zeilen of LEVEL) expect(lage([...zeilen]).unloesbar).toBe(false);
  });

  it('kennt Felder, von denen keine Kiste mehr wegkommt', () => {
    const { brett } = levelLesen(['######', '#@ $ #', '#  . #', '#    #', '######']);
    const lebt = lebendigeFelder(brett);
    expect(lebt.has(alsFeld({ x: 1, y: 1 }, 6))).toBe(false);
    // An der oberen Wand entlang: nach unten bekommt sie niemand mehr.
    expect(lebt.has(alsFeld({ x: 3, y: 1 }, 6))).toBe(false);
    expect(lebt.has(alsFeld({ x: 2, y: 2 }, 6))).toBe(true);
  });
});

describe('wegZu', () => {
  it('findet den kürzesten Weg um Kisten herum', () => {
    const z = neuesLevel(2);
    const ueberKiste = wegZu(z, alsFeld({ x: 3, y: 1 }, z.brett.breite))!;
    expect(ueberKiste).toHaveLength(4);
    let lauf = z;
    for (const r of ueberKiste) lauf = gehen(lauf, r);
    expect(lauf.spieler).toEqual({ x: 3, y: 1 });
    expect(lauf.kisten).toEqual(z.kisten);
  });

  it('gibt für Wand und Kiste keinen Weg', () => {
    const z = neuesLevel(2);
    expect(wegZu(z, 0)).toBeNull();
    expect(wegZu(z, z.kisten[0]!)).toBeNull();
  });
});
