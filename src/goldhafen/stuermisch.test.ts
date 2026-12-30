import { expect, it } from 'vitest';
import { botSpielt, wieWeit } from './bot';

/** Auch mit wenig Vorräten, Missernten, Feuer und Räubern gibt es nie eine Sackgasse. */
it('lässt sich auch auf Stürmisch ganz durchspielen', () => {
  const { w, zeiten, pleite } = botSpielt(320, undefined, undefined, 2);
  expect(wieWeit(w)).toContain('fertig');
  zeiten.forEach((z, i) => expect(z.minute - (zeiten[i - 1]?.minute ?? 0), z.titel).toBeLessThan(35));
  expect(w.raubNr).toBeGreaterThan(8);
  // Sekunden ohne Gold im ganzen Spiel. Seit die Preise schwanken, sind es gut zwanzig statt zehn: spürbar, aber nie das Ende.
  expect(pleite).toBeLessThan(60);
});
