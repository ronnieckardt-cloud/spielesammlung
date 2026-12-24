// Rechnet den Ton zum Vorspann: node werkzeuge/film/ton.mjs ziel.wav [sekunden] — der Entwicklungsserver muss laufen
import { chromium } from 'playwright'; import fs from 'node:fs';
const [ziel, sek = '36'] = process.argv.slice(2); const b = await chromium.launch(); const s = await b.newPage(); s.on('pageerror', (e) => console.log('FEHLER', e.message));
await s.goto('http://127.0.0.1:5180/werkzeuge/film/ton.html'); await s.waitForFunction(() => globalThis.__ton);
const [l, r] = await s.evaluate((n) => globalThis.__ton(n), +sek); await b.close();
const d = Buffer.alloc(44 + l.length * 4); d.write('RIFF', 0); d.writeUInt32LE(36 + l.length * 4, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(2, 22); d.writeUInt32LE(44100, 24); d.writeUInt32LE(176400, 28); d.writeUInt16LE(4, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(l.length * 4, 40);
for (let i = 0; i < l.length; i++) { d.writeInt16LE(l[i], 44 + i * 4); d.writeInt16LE(r[i], 46 + i * 4); }
fs.writeFileSync(ziel, d);
