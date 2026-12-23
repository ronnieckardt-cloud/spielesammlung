import type { Runde } from './logik';
import { notenZeit, sek } from './logik';

/** Farbe und Form je Spur. Die Form steht auf Note und Taste, Farbe allein genügt also nirgends. */
export const FARBEN = ['#ff5d7a', '#ffc93c', '#4ade80', '#5cc8ff'];
const DUNKEL = ['#a11d3d', '#a86a00', '#137a3f', '#1464a8'];
const TREFFER_Y = 0.83;
/** Stärke der Fluchtung: Am Horizont ist die Straße nur noch so breit wie 1 / (1 + TIEFE). */
const TIEFE = 2.4;

export type Funke = { spur: number; alter: number; art: 'perfekt' | 'gut' | 'verpasst' | 'leer' };
export type Buehne = { funken: Funke[]; gedrueckt: boolean[]; ruhig: boolean };

/** Rückt die Welt an die Bildschirmmitte: `p` = 0 am Horizont, 1 an den Tasten. */
export function ort(p: number, quer: number, breite: number, hoehe: number): { x: number; y: number; s: number } {
  const s = 1 / (1 + (1 - p) * TIEFE);
  const s0 = 1 / (1 + TIEFE);
  return { x: breite / 2 + quer * s * breite * 0.48, y: (hoehe * TREFFER_Y * (s - s0)) / (1 - s0), s };
}

/** Welche Spur unter dem Finger liegt. Die ganze Höhe zählt, nur links und rechts entscheidet. */
export function spurUnter(x: number, breite: number, spuren: number): number {
  return Math.max(0, Math.min(spuren - 1, Math.floor(((x / breite - 0.02) / 0.96) * spuren)));
}

function form(c: CanvasRenderingContext2D, spur: number, x: number, y: number, r: number) {
  c.beginPath();
  if (spur === 0) c.arc(x, y, r, 0, 7);
  else {
    const ecken = [0, 3, 4, 10][spur]!;
    for (let k = 0; k < ecken; k++) {
      const w = -Math.PI / 2 + (k * 2 * Math.PI) / ecken + (spur === 2 ? Math.PI / 4 : 0);
      const l = r * (spur === 3 ? (k % 2 ? 0.58 : 1.3) : 1.25);
      c.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l);
    }
    c.closePath();
  }
  c.fill();
}

export function zeichnen(c: CanvasRenderingContext2D, breite: number, hoehe: number, r: Runde, b: Buehne): void {
  c.clearRect(0, 0, breite, hoehe);
  const { lied } = r;
  const n = lied.spuren;
  const sicht = 2.3 - Math.min(0.7, (lied.bpm - 84) * 0.013);
  const mitte = (spur: number) => ((spur + 0.5) / n) * 2 - 1;
  const feuer = r.feuerRest > 0;
  const radius = (breite * 0.96) / n / 2;

  // Straße mit Spuren.
  const [ol, or, ul, ur] = [ort(0, -1, breite, hoehe), ort(0, 1, breite, hoehe), ort(1.25, -1, breite, hoehe), ort(1.25, 1, breite, hoehe)];
  const grund = c.createLinearGradient(0, 0, 0, hoehe);
  grund.addColorStop(0, feuer ? 'rgba(120,60,0,.55)' : 'rgba(20,10,50,.5)');
  grund.addColorStop(1, feuer ? 'rgba(90,30,10,.95)' : 'rgba(18,9,44,.95)');
  c.fillStyle = grund;
  c.beginPath();
  c.moveTo(ol.x, ol.y);
  c.lineTo(or.x, or.y);
  c.lineTo(ur.x, ur.y);
  c.lineTo(ul.x, ul.y);
  c.fill();
  for (let k = 0; k < n; k++) {
    if (!b.gedrueckt[k]) continue;
    const [a, d, e, f] = [ort(0.2, (k / n) * 2 - 1, breite, hoehe), ort(0.2, ((k + 1) / n) * 2 - 1, breite, hoehe), ort(1.25, ((k + 1) / n) * 2 - 1, breite, hoehe), ort(1.25, (k / n) * 2 - 1, breite, hoehe)];
    const licht = c.createLinearGradient(0, a.y, 0, e.y);
    licht.addColorStop(0, `${FARBEN[k]}00`);
    licht.addColorStop(1, `${FARBEN[k]}88`);
    c.fillStyle = licht;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(d.x, d.y);
    c.lineTo(e.x, e.y);
    c.lineTo(f.x, f.y);
    c.fill();
  }
  for (let k = 0; k <= n; k++) {
    const [a, d] = [ort(0, (k / n) * 2 - 1, breite, hoehe), ort(1.25, (k / n) * 2 - 1, breite, hoehe)];
    const rand = k === 0 || k === n;
    c.strokeStyle = rand ? (feuer ? '#ffb52e' : '#b58cff') : 'rgba(255,255,255,.22)';
    c.lineWidth = rand ? 4 : 1.5;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(d.x, d.y);
    c.stroke();
  }
  // Schlaglinien, jede vierte kräftiger: Man sieht den Takt auch ohne Ton.
  const schlag = 60 / lied.bpm;
  for (let k = Math.ceil(r.zeit / schlag); k * schlag < r.zeit + sicht; k++) {
    const p = 1 - (k * schlag - r.zeit) / sicht;
    const [a, d] = [ort(p, -1, breite, hoehe), ort(p, 1, breite, hoehe)];
    c.strokeStyle = k % 4 === 0 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.14)';
    c.lineWidth = (k % 4 === 0 ? 3 : 2) * a.s;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(d.x, d.y);
    c.stroke();
  }

  // Tasten.
  for (let k = 0; k < n; k++) {
    const m = ort(1, mitte(k), breite, hoehe);
    const g = radius * (b.gedrueckt[k] ? 0.74 : 0.82);
    c.fillStyle = '#0d0624';
    c.beginPath();
    c.ellipse(m.x, m.y + (b.gedrueckt[k] ? 2 : 5), g, g * 0.62, 0, 0, 7);
    c.fill();
    c.fillStyle = b.gedrueckt[k] ? FARBEN[k]! : '#22124a';
    c.strokeStyle = FARBEN[k]!;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(m.x, m.y, g, g * 0.62, 0, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = b.gedrueckt[k] ? '#fff' : `${FARBEN[k]}cc`;
    form(c, k, m.x, m.y, radius * 0.22);
  }

  // Noten von hinten nach vorn, damit die nahe über der fernen liegt.
  for (let i = lied.noten.length - 1; i >= 0; i--) {
    const note = lied.noten[i]!;
    const t = notenZeit(lied, i);
    const gehalten = r.haelt[note.spur] === i;
    if (r.wertung[i] === 'perfekt' || r.wertung[i] === 'gut' ? !gehalten : false) continue;
    if (t > r.zeit + sicht || t + sek(lied, note.laenge) < r.zeit - 0.3) continue;
    const p = gehalten ? 1 : 1 - (t - r.zeit) / sicht;
    if (p > 1.22) continue;
    const verpasst = r.wertung[i] === 'verpasst';
    c.globalAlpha = verpasst ? 0.3 : Math.min(1, p * 5);
    const o = ort(p, mitte(note.spur), breite, hoehe);
    if (note.lang) {
      const e = ort(Math.max(0, 1 - (t + sek(lied, note.laenge) - r.zeit) / sicht), mitte(note.spur), breite, hoehe);
      const [w, v] = [radius * 0.3 * o.s, radius * 0.3 * e.s];
      c.fillStyle = gehalten ? '#fff' : FARBEN[note.spur]!;
      c.beginPath();
      c.moveTo(e.x - v, e.y);
      c.lineTo(e.x + v, e.y);
      c.lineTo(o.x + w, o.y);
      c.lineTo(o.x - w, o.y);
      c.fill();
    }
    const g = radius * 0.72 * o.s;
    c.fillStyle = DUNKEL[note.spur]!;
    c.beginPath();
    c.ellipse(o.x, o.y + g * 0.24, g, g * 0.62, 0, 0, 7);
    c.fill();
    c.fillStyle = feuer ? '#fff3c4' : FARBEN[note.spur]!;
    c.strokeStyle = '#fff';
    c.lineWidth = Math.max(1.2, 3.4 * o.s);
    c.beginPath();
    c.ellipse(o.x, o.y, g, g * 0.62, 0, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = feuer ? DUNKEL[note.spur]! : '#fff';
    form(c, note.spur, o.x, o.y, g * 0.3);
    c.globalAlpha = 1;
  }

  // Rückmeldung an der Taste: Wort und Ring.
  c.textAlign = 'center';
  for (const f of b.funken) {
    const m = ort(1, mitte(f.spur), breite, hoehe);
    const q = f.alter / 0.55;
    const farbe = f.art === 'perfekt' ? '#fff27a' : f.art === 'gut' ? '#b8ffce' : '#ffa3a3';
    c.globalAlpha = Math.max(0, 1 - q);
    if (!b.ruhig && (f.art === 'perfekt' || f.art === 'gut')) {
      c.strokeStyle = farbe;
      c.lineWidth = 6 * (1 - q);
      c.beginPath();
      c.ellipse(m.x, m.y, radius * (0.8 + q * 0.7), radius * (0.8 + q * 0.7) * 0.62, 0, 0, 7);
      c.stroke();
      if (f.art === 'perfekt') {
        c.fillStyle = farbe;
        for (let k = 0; k < 8; k++) {
          const w = (k / 8) * 2 * Math.PI + f.spur;
          c.beginPath();
          c.arc(m.x + Math.cos(w) * radius * (0.4 + q * 1.1), m.y - q * radius * 0.7 + Math.sin(w) * radius * (0.3 + q * 0.7), radius * 0.09 * (1 - q), 0, 7);
          c.fill();
        }
      }
    }
    const groesse = Math.min(30, radius * (f.art === 'perfekt' ? 0.44 : 0.38));
    c.font = `900 ${groesse}px system-ui, sans-serif`;
    c.lineWidth = 5;
    c.strokeStyle = '#150a2c';
    c.fillStyle = farbe;
    const wort = { perfekt: 'Perfekt!', gut: 'Gut', verpasst: 'Verpasst', leer: 'Daneben' }[f.art];
    const y = m.y - radius * 0.75 - (b.ruhig ? 0 : q * 22);
    const x = Math.max(groesse * 2.2, Math.min(breite - groesse * 2.2, m.x));
    c.strokeText(wort, x, y);
    c.fillText(wort, x, y);
    c.globalAlpha = 1;
  }
}
