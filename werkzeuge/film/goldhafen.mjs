// Filmt den Vorspann von Goldhafen: NUR=dorf node werkzeuge/film/goldhafen.mjs <zielordner> <breite> <hoehe> [jedes n-te Bild] — der Entwicklungsserver muss laufen.
import { chromium } from 'playwright'; import fs from 'node:fs';
const [ziel, B, H, jedes = '1'] = process.argv.slice(2);
const plan = fs.readFileSync(new URL('../../src/goldhafen/film/schnitt.ts', import.meta.url), 'utf8');
const szenen = [...plan.matchAll(/\{ name: '(\w+)', schlaege: (\d+) \}/g)].map((m) => ({ name: m[1], schlaege: +m[2] }));
const nur = process.env.NUR?.split(',');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const s = await (await b.newContext({ viewport: { width: +B, height: +H } })).newPage();
s.on('pageerror', (e) => console.log('FEHLER', e.message.slice(0, 300)));
// Bilder, die niemand braucht, werden gerechnet, aber nicht gemalt.
await s.addInitScript((q) => { globalThis.__goldQualitaet = q; for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (!globalThis.STUMM) return o.apply(this, a); }; } }, +(process.env.GUETE ?? 3));
await s.goto(`${process.env.SERVER ?? 'http://127.0.0.1:5180'}/werkzeuge/film/goldhafen.html`); await s.waitForFunction(() => globalThis.__fertig, null, { timeout: 120000 });
const t0 = Date.now();
for (const z of szenen.filter((q) => !nur || nur.includes(q.name))) {
  const ordner = `${ziel}/${z.name}`; fs.mkdirSync(ordner, { recursive: true });
  const bilder = Math.ceil(z.schlaege * (60 / 116) * 24); let n = 0;
  for (let i = -1; i < bilder; i++) {
    const nehmen = i >= 0 && i % +jedes === 0;
    const d = await s.evaluate(([name, t, l, los, ja]) => { globalThis.STUMM = !ja && !los; return globalThis.__dreh(name, t, l, los, ja); }, [z.name, Math.max(0, i) / 24, z.schlaege, i < 0, nehmen]);
    if (d) fs.writeFileSync(`${ordner}/${String(n++).padStart(5, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log(z.name, n, `${((Date.now() - t0) / 1000) | 0}s`);
}
await b.close();
