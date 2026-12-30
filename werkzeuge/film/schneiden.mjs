/**
 * Schneidet den Vorspann zusammen: node werkzeuge/film/schneiden.mjs <ordner mit den Szenen> <ton.wav> <ziel.mp4> [leapcity|goldhafen]
 * Jede Szene liegt als Ordner voller JPGs da. Der Plan steht in `src/<spiel>/film/schnitt.ts`; passt eine Szene nicht genau, läuft sie ein wenig langsamer oder schneller.
 */
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const [ordner, ton, ziel, spiel = 'leapcity'] = process.argv.slice(2);
const plan = fs.readFileSync(new URL(`../../src/${spiel}/film/schnitt.ts`, import.meta.url), 'utf8');
const szenen = [...plan.matchAll(/\{ name: '(\w+)', schlaege: (\d+) \}/g)].map((m) => ({ name: m[1], schlaege: +m[2] }));
const [SCHLAG, B] = [60 / +(/SCHLAG = 60 \/ (\d+)/.exec(plan)?.[1] ?? 94), 24];
const gesamt = szenen.reduce((n, s) => n + s.schlaege, 0) * SCHLAG;
const ein = []; const filter = []; let ab = 0;
szenen.forEach((s, i) => {
  const zahl = fs.readdirSync(`${ordner}/${s.name}`).filter((f) => f.endsWith('.jpg')).length;
  // Bilder je Szene aus Anfang und Ende auf der Zeitleiste: So summiert sich kein Rundungsfehler auf, und der Schnitt bleibt auf dem Schlag.
  const bilder = Math.round((ab + s.schlaege) * SCHLAG * B) - Math.round(ab * SCHLAG * B); ab += s.schlaege;
  const dehn = Math.max(0.8, Math.min(1.15, bilder / zahl));
  ein.push('-framerate', String(B), '-i', `${ordner}/${s.name}/%05d.jpg`);
  filter.push(`[${i}:v]setpts=${dehn.toFixed(4)}*PTS,fps=${B},tpad=stop_mode=clone:stop=${bilder},trim=end_frame=${bilder},setpts=PTS-STARTPTS,setsar=1,format=yuv420p[v${i}]`);
  console.log(s.name, zahl, '->', bilder, dehn.toFixed(2));
});
filter.push(`${szenen.map((_, i) => `[v${i}]`).join('')}concat=n=${szenen.length}:v=1,fade=in:0:14,fade=out:st=${(gesamt - 0.35).toFixed(2)}:d=0.35[v]`);
filter.push(`[${szenen.length}:a]atrim=end=${gesamt.toFixed(3)},afade=out:st=${(gesamt - 1.6).toFixed(2)}:d=1.6[a]`);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ein, '-i', ton, '-filter_complex', filter.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '1200k', '-bufsize', '2400k', '-profile:v', 'high', '-level', '4.0', '-g', '48', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', ziel], { stdio: 'inherit' });
console.log(gesamt.toFixed(2), 's', (fs.statSync(ziel).size / 1e6).toFixed(1), 'MB');
