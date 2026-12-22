import { describe, it, expect } from 'vitest';
import {
  SPALTEN,
  STUFEN,
  ZEILEN,
  aufgeben,
  einwerfen,
  einwurfZeile,
  feldMitStein,
  feldVoll,
  gewinnlinieAb,
  kannZurueck,
  leeresFeld,
  moeglicheSpalten,
  neuesSpiel,
  punkteFuer,
  zurueck,
} from './logik';
import type { Feld, Spieler, Zelle, Zustand } from './logik';
import { besterZug, bewerten } from './gegner';
import { EINBLICK } from './Icon';
import { BAND_OBEN } from '../../core/AppSymbol';

/**
 * Baut ein Feld aus Textzeilen — oben ist oben.
 * `.` leer, `M` Mensch (0), `C` Computer (1).
 */
function feldAus(...zeilen: string[]): Feld {
  expect(zeilen).toHaveLength(ZEILEN);
  return zeilen.map((zeile) => {
    expect(zeile).toHaveLength(SPALTEN);
    return [...zeile].map<Zelle>((z) => (z === 'M' ? 0 : z === 'C' ? 1 : null));
  });
}

const LEER = ['.......', '.......', '.......', '.......', '.......', '.......'] as const;

describe('einwurfZeile / moeglicheSpalten', () => {
  it('lässt einen Stein bis ganz unten fallen', () => {
    expect(einwurfZeile(leeresFeld(), 0)).toBe(ZEILEN - 1);
  });

  it('stapelt auf dem vorhandenen Stein', () => {
    const feld = feldMitStein(leeresFeld(), 3, ZEILEN - 1, 0);
    expect(einwurfZeile(feld, 3)).toBe(ZEILEN - 2);
  });

  it('meldet eine volle Spalte als nicht bespielbar', () => {
    let feld = leeresFeld();
    for (let y = 0; y < ZEILEN; y++) feld = feldMitStein(feld, 2, y, 0);
    expect(einwurfZeile(feld, 2)).toBeNull();
    expect(moeglicheSpalten(feld)).not.toContain(2);
    expect(moeglicheSpalten(feld)).toHaveLength(SPALTEN - 1);
  });

  it('weist Spalten außerhalb des Bretts ab', () => {
    expect(einwurfZeile(leeresFeld(), -1)).toBeNull();
    expect(einwurfZeile(leeresFeld(), SPALTEN)).toBeNull();
  });
});

describe('gewinnlinieAb', () => {
  it('erkennt waagerecht', () => {
    const feld = feldAus(...LEER.slice(0, 5), 'MMMM...');
    expect(gewinnlinieAb(feld, 3, 5)).toHaveLength(4);
  });

  it('erkennt senkrecht', () => {
    const feld = feldAus('.......', '.......', '..C....', '..C....', '..C....', '..C....');
    expect(gewinnlinieAb(feld, 2, 2)).toHaveLength(4);
  });

  it('erkennt beide Diagonalen', () => {
    const ab = feldAus('.......', '.......', 'M......', '.M.....', '..M....', '...M...');
    expect(gewinnlinieAb(ab, 0, 2)).toHaveLength(4);

    const auf = feldAus('.......', '.......', '...C...', '..C....', '.C.....', 'C......');
    expect(gewinnlinieAb(auf, 3, 2)).toHaveLength(4);
  });

  it('zählt in beide Richtungen, nicht nur nach vorn', () => {
    // Der zuletzt gelegte Stein steht in der Mitte der Reihe.
    const feld = feldAus(...LEER.slice(0, 5), '.MMMM..');
    expect(gewinnlinieAb(feld, 2, 5)).toHaveLength(4);
  });

  it('lässt sich von einer fremden Farbe nicht täuschen', () => {
    const feld = feldAus(...LEER.slice(0, 5), 'MMCM...');
    expect(gewinnlinieAb(feld, 3, 5)).toBeNull();
    expect(gewinnlinieAb(feld, 0, 5)).toBeNull();
  });

  it('meldet auf einem leeren Feld nichts', () => {
    expect(gewinnlinieAb(leeresFeld(), 3, 5)).toBeNull();
  });
});

describe('einwerfen', () => {
  it('wechselt den Zug', () => {
    const z = einwerfen(neuesSpiel('mittel'), 3);
    expect(z.amZug).toBe(1);
    expect(z.letzter).toEqual({ x: 3, y: ZEILEN - 1 });
  });

  it('lässt einen unmöglichen Zug wirkungslos', () => {
    let z = neuesSpiel('mittel');
    for (let i = 0; i < ZEILEN; i++) z = { ...einwerfen(z, 0), amZug: z.amZug };
    expect(einwerfen(z, 0)).toBe(z);
    expect(einwerfen(z, 99)).toBe(z);
  });

  it('beendet die Partie beim Vierer und merkt sich die Linie', () => {
    let z = { ...neuesSpiel('mittel'), feld: feldAus(...LEER.slice(0, 5), 'MMM....') };
    z = einwerfen(z, 3);
    expect(z.vorbei).toBe(true);
    expect(z.gewinner).toBe(0);
    expect(z.gewinnlinie).toHaveLength(4);
    expect(z.punkte).toBeGreaterThan(0);
  });

  it('gibt bei einer Niederlage null Punkte', () => {
    let z = {
      ...neuesSpiel('schwer'),
      amZug: 1 as Spieler,
      feld: feldAus(...LEER.slice(0, 5), 'CCC....'),
    };
    z = einwerfen(z, 3);
    expect(z.gewinner).toBe(1);
    expect(z.punkte).toBe(0);
  });

  it('nimmt nach dem Ende keine Züge mehr an', () => {
    let z = { ...neuesSpiel('mittel'), feld: feldAus(...LEER.slice(0, 5), 'MMM....') };
    z = einwerfen(z, 3);
    expect(einwerfen(z, 5)).toBe(z);
  });

  it('erkennt ein volles Brett als unentschieden', () => {
    // Muster, das nirgends vier gleiche in einer Reihe ergibt.
    const muster = ['MMCCMMC', 'MMCCMMC', 'CCMMCCM', 'CCMMCCM', 'MMCCMMC', 'MMCCMMC'];
    const fastVoll: Feld = feldAus(...muster).map((zeile, y) =>
      y === 0 ? zeile.map<Zelle>((z, x) => (x === 6 ? null : z)) : zeile,
    );
    let z = { ...neuesSpiel('mittel'), feld: fastVoll };
    z = einwerfen(z, 6);
    expect(feldVoll(z.feld)).toBe(true);
    expect(z.unentschieden).toBe(true);
    expect(z.gewinner).toBeNull();
    expect(z.punkte).toBeGreaterThan(0); // ein Remis ist nicht nichts
  });
});

describe('Punkte', () => {
  it('belohnt die schwerere Stufe deutlich stärker', () => {
    // Sonst lohnt es sich, immer auf „leicht" zu spielen.
    expect(punkteFuer('schwer', 10, 'gewonnen')).toBeGreaterThan(punkteFuer('mittel', 10, 'gewonnen'));
    expect(punkteFuer('mittel', 10, 'gewonnen')).toBeGreaterThan(punkteFuer('leicht', 10, 'gewonnen'));
  });

  it('belohnt den schnelleren Sieg', () => {
    expect(punkteFuer('mittel', 4, 'gewonnen')).toBeGreaterThan(punkteFuer('mittel', 15, 'gewonnen'));
  });

  it('gibt für eine Niederlage nichts und fürs Remis etwas', () => {
    expect(punkteFuer('schwer', 20, 'verloren')).toBe(0);
    expect(punkteFuer('schwer', 20, 'unentschieden')).toBeGreaterThan(0);
    expect(punkteFuer('schwer', 20, 'unentschieden')).toBeLessThan(punkteFuer('schwer', 20, 'gewonnen'));
  });
});

describe('Gegner — Bewertung', () => {
  it('sieht eine eigene Dreierreihe als gut und die des Gegners als schlecht', () => {
    const meine = feldAus(...LEER.slice(0, 5), 'CCC....');
    const seine = feldAus(...LEER.slice(0, 5), 'MMM....');
    expect(bewerten(meine, 1)).toBeGreaterThan(0);
    expect(bewerten(seine, 1)).toBeLessThan(0);
  });

  it('gewichtet die Drohung des Gegners stärker als die eigene Chance', () => {
    // Sonst baut der Computer lieber weiter, statt zu blocken — und
    // verliert gegen jeden, der stur drei nebeneinander legt.
    const meine = feldAus(...LEER.slice(0, 5), 'CCC....');
    const seine = feldAus(...LEER.slice(0, 5), 'MMM....');
    expect(Math.abs(bewerten(seine, 1))).toBeGreaterThan(bewerten(meine, 1));
  });

  it('bewertet die Mitte höher als den Rand', () => {
    const mitte = feldAus(...LEER.slice(0, 5), '...C...');
    const rand = feldAus(...LEER.slice(0, 5), 'C......');
    expect(bewerten(mitte, 1)).toBeGreaterThan(bewerten(rand, 1));
  });
});

describe('Gegner — Zugwahl', () => {
  const STUFEN = ['leicht', 'mittel', 'schwer'] as const;

  it.each(STUFEN)('nimmt auf Stufe %s den eigenen Sieg mit', (stufe) => {
    const feld = feldAus(...LEER.slice(0, 5), 'CCC....');
    expect(besterZug(feld, 1, stufe, 7)).toBe(3);
  });

  it.each(STUFEN)('blockt auf Stufe %s die Vierer-Drohung des Menschen', (stufe) => {
    const feld = feldAus(...LEER.slice(0, 5), 'MMM....');
    expect(besterZug(feld, 1, stufe, 7)).toBe(3);
  });

  it('zieht den eigenen Sieg dem Blocken vor', () => {
    // Beides liegt an: Wer am Zug ist, gewinnt — also gewinnen, nicht blocken.
    const feld = feldAus('.......', '.......', '.......', '.......', 'MMM....', 'CCC....');
    expect(besterZug(feld, 1, 'schwer', 7)).toBe(3);
  });

  it('spielt auf einem leeren Feld in die Mitte', () => {
    expect(besterZug(leeresFeld(), 1, 'schwer', 1)).toBe(3);
  });

  it('meldet auf vollem Feld keinen Zug', () => {
    let feld = leeresFeld();
    for (let x = 0; x < SPALTEN; x++) {
      for (let y = 0; y < ZEILEN; y++) feld = feldMitStein(feld, x, y, x % 2 === 0 ? 0 : 1);
    }
    expect(besterZug(feld, 1, 'mittel', 1)).toBeNull();
  });

  it('gibt bei gleicher Saat immer denselben Zug', () => {
    const feld = feldAus('.......', '.......', '.......', '.......', '..M....', '..MC...');
    expect(besterZug(feld, 1, 'mittel', 5)).toBe(besterZug(feld, 1, 'mittel', 5));
  });

  it('vermeidet den Zug, der dem Menschen sofort den Sieg schenkt', () => {
    // Legt der Computer in Spalte 3, kommt der Mensch darüber und hat vier
    // diagonal. Die schwere Stufe muss das sehen.
    const feld = feldAus(
      '.......',
      '.......',
      '.......',
      '...M...',
      '..MC...',
      '.MCC...',
    );
    const zug = besterZug(feld, 1, 'schwer', 3);
    expect(zug).not.toBe(3);
  });

  it.each([
    ['locker', 'winzig'],
    ['leicht', 'locker'],
    ['mittel', 'leicht'],
    ['schwer', 'mittel'],
  ] as const)('%s gewinnt deutlich öfter gegen %s als umgekehrt', (stark, schwach) => {
    // Der eigentliche Beweis, dass die Gegner eine Reihenfolge haben. Eine einzelne
    // Partie sagt nichts: Mit der früheren Bewertung gewann „schwer" genau die eine,
    // die hier geprüft wurde — und im Schnitt so oft, wie sie verlor.
    let gewonnen = 0;
    let verloren = 0;
    for (let n = 0; n < (schwach === 'winzig' ? 60 : 14); n++) {
      const starkIst: Spieler = n % 2 === 0 ? 0 : 1;
      let z = { ...neuesSpiel('leicht'), joker: 0 };
      z = einwerfen(einwerfen(z, n % 7), (n * 3 + 2) % 7);
      for (let i = 1; !z.vorbei; i++) {
        z = einwerfen(z, besterZug(z.feld, z.amZug, z.amZug === starkIst ? stark : schwach, n * 100 + i)!);
      }
      if (z.gewinner === starkIst) gewonnen++;
      else if (z.gewinner !== null) verloren++;
    }
    expect(gewonnen).toBeGreaterThan(verloren * 1.5);
  }, 30_000);
});

describe('Rückgängig', () => {
  const verlorenes = (): Zustand => {
    // Computer hat drei nebeneinander, der Mensch legt daneben.
    const z = { ...neuesSpiel('leicht'), feld: feldAus(...LEER.slice(0, 5), 'CCC..MM') };
    return einwerfen(einwerfen(z, 6), 3);
  };

  it('gibt eine letzte Chance, statt die Partie zu beenden', () => {
    const z = verlorenes();
    expect(z.letzteChance).toBe(true);
    expect(z.vorbei).toBe(false);
    expect(einwerfen(z, 0)).toBe(z);
  });

  it('stellt den Stand vor dem eigenen Zug wieder her und ist danach verbraucht', () => {
    const z = zurueck(verlorenes());
    expect(z.amZug).toBe(0);
    expect(z.gewinner).toBeNull();
    expect(z.feld[4]![6]).toBeNull();
    expect(z.joker).toBe(0);
    expect(kannZurueck(einwerfen(einwerfen(z, 3), 0))).toBe(false);
  });

  it('beendet die Partie beim Aufgeben ohne Punkte', () => {
    const z = aufgeben(verlorenes());
    expect(z.vorbei).toBe(true);
    expect(z.punkte).toBe(0);
  });

  it('verliert ohne Joker sofort', () => {
    const z = { ...neuesSpiel('leicht'), joker: 0, feld: feldAus(...LEER.slice(0, 5), 'CCC..MM') };
    expect(einwerfen(einwerfen(z, 6), 3).vorbei).toBe(true);
  });

  it('ordnet Siege so, dass der stärkere Gegner immer mehr bringt', () => {
    for (let i = 1; i < STUFEN.length; i++) {
      expect(punkteFuer(STUFEN[i]!, 21, 'gewonnen', true)).toBeGreaterThan(punkteFuer(STUFEN[i - 1]!, 4, 'gewonnen'));
    }
  });
});

/**
 * Am App-Symbol war dreierlei falsch, und alles drei sind Zahlen: Das Brett
 * ragte unter das Schriftband, der fallende Stein wurde von den runden Ecken
 * angeschnitten, und die gezeigte Stellung war im Zugwechsel gar nicht
 * erreichbar (fünf blaue gegen drei orange, ohne Viererreihe). Als Test
 * fällt so etwas beim nächsten Mal sofort auf statt erst auf dem Handy.
 */
describe('App-Symbol — der Einblick', () => {
  const { spalten, zeilen, steine, fallSpalte } = EINBLICK;

  /** Vier gleiche in einer Geraden — dieselben vier Richtungen wie im Spiel. */
  function hatVierer(stellung: Record<string, 'm' | 'c'>): boolean {
    const richtungen = [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ];
    for (let x = 0; x < spalten; x++) {
      for (let y = 0; y < zeilen; y++) {
        const wer = stellung[`${x},${y}`];
        if (!wer) continue;
        // Nur vorwärts zählen reicht, weil jedes Feld einmal Startfeld ist.
        for (const [dx, dy] of richtungen) {
          let laenge = 1;
          while (stellung[`${x + dx! * laenge},${y + dy! * laenge}`] === wer) laenge++;
          if (laenge >= 4) return true;
        }
      }
    }
    return false;
  }

  it('bleibt über dem Schriftband und ganz im Bild', () => {
    expect(EINBLICK.brettUnten).toBeLessThanOrEqual(BAND_OBEN);
    expect(EINBLICK.fallOben).toBeGreaterThan(0);
    // Der fallende Stein schwebt über dem Brett, er steckt nicht darin.
    expect(EINBLICK.fallUnten).toBeLessThanOrEqual(EINBLICK.brettOben);
    expect(EINBLICK.brettLinks).toBeGreaterThan(0);
    expect(EINBLICK.brettRechts).toBeLessThan(64);
  });

  it('füllt jede Spalte von unten — die Schwerkraft gilt auch im Symbol', () => {
    for (let x = 0; x < spalten; x++) {
      const belegt = Array.from({ length: zeilen }, (_, y) => Boolean(steine[`${x},${y}`]));
      const oberster = belegt.indexOf(true);
      if (oberster >= 0) expect(belegt.slice(oberster).every(Boolean)).toBe(true);
    }
  });

  it('zeigt eine Stellung, die im Zugwechsel erreichbar ist', () => {
    const anzahl = (art: 'm' | 'c') => Object.values(steine).filter((w) => w === art).length;
    // Der Mensch fängt an; als Nächstes fällt wieder ein blauer Stein.
    // Dann müssen bis dahin gleich viele von beiden liegen.
    expect(anzahl('m')).toBe(anzahl('c'));
  });

  it('zeigt noch keine Viererreihe, und der fallende Stein macht sie voll', () => {
    expect(hatVierer(steine)).toBe(false);

    let landung: number | null = null;
    for (let y = zeilen - 1; y >= 0; y--) {
      if (!steine[`${fallSpalte},${y}`]) {
        landung = y;
        break;
      }
    }
    expect(landung).not.toBeNull();

    expect(hatVierer({ ...steine, [`${fallSpalte},${landung}`]: 'm' })).toBe(true);
  });
});
