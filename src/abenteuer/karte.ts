import { BOJEN, BRUECKE_X, INSEL } from './boot';
import { STRASSEN, WOHNVIERTEL } from './welt';

/** Der Stadtplan, einmal gezeichnet. Norden ist oben, wie im Spiel. */
export const KARTE = { x: -66, z: -66, breite: 182, hoehe: 132 };
export function stadtplan(proMeter: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(KARTE.breite * proMeter);
  c.height = Math.round(KARTE.hoehe * proMeter);
  const g = c.getContext('2d')!;
  g.scale(proMeter, proMeter);
  g.translate(-KARTE.x, -KARTE.z);
  const r = (k: { x: number; z: number; breite: number; tiefe: number }, f: string, mehr = 0, rund = 0) => {
    g.fillStyle = f;
    g.beginPath();
    g.roundRect(k.x - k.breite / 2 - mehr, k.z - k.tiefe / 2 - mehr, k.breite + mehr * 2, k.tiefe + mehr * 2, rund);
    g.fill();
  };
  g.fillStyle = '#8dbb68';
  g.fillRect(KARTE.x, KARTE.z, KARTE.breite, KARTE.hoehe);
  g.fillStyle = '#7fbfd0';
  g.fillRect(54.6, KARTE.z, 80, KARTE.hoehe);
  // Wellen, Bahnbrücke, Bojen.
  g.strokeStyle = 'rgb(255 255 255 / 0.28)';
  g.lineWidth = 0.5;
  for (let i = 0; i < 22; i++) {
    const [x, z] = [76 + ((i * 17) % 34), -60 + i * 5.6];
    g.beginPath();
    g.moveTo(x, z);
    g.quadraticCurveTo(x + 1.2, z - 1.2, x + 2.4, z);
    g.quadraticCurveTo(x + 3.6, z - 1.2, x + 4.8, z);
    g.stroke();
  }
  g.fillStyle = '#b5a894';
  g.fillRect(BRUECKE_X - 1.2, KARTE.z, 2.4, KARTE.hoehe);
  for (const f of WOHNVIERTEL.flaechen) r(f, { platten: '#d6cfbf', pflaster: '#d9cdb8', sand: '#e3cf9f', steg: '#c79a68', rasen: '#7db157' }[f.art], 0, 0.6);
  for (const s of STRASSEN) r(s, '#eee7d8', 1.6);
  for (const s of STRASSEN) r(s, '#a3a3a6');
  for (const s of WOHNVIERTEL.sperren) {
    if (s.art === 'hecke') r(s, '#4f8040', 0.2, 0.3);
    else if (s.art === 'rathaus' || s.art === 'bahnhof') r(s, '#c9805a', 0, 0.4);
  }
  g.fillStyle = '#7fbfd0';
  g.beginPath();
  g.arc(-28, 25, 3.8, 0, 7);
  g.arc(27, -25.5, 2, 0, 7);
  g.fill();
  for (const b of WOHNVIERTEL.baeume) {
    g.fillStyle = '#5f9148';
    g.beginPath();
    g.arc(b.x, b.z, 1.7 * b.groesse, 0, 7);
    g.fill();
  }
  for (const h of WOHNVIERTEL.haeuser) {
    r(h, h.dachfarbe, 0, 0.4);
    g.fillStyle = 'rgb(255 255 255 / 0.18)';
    g.fillRect(h.x - h.breite / 2, h.z - h.tiefe / 2, h.breite, h.tiefe / 2);
  }
  // Landmarken als kleine Zeichen.
  const rund = (x: number, z: number, R: number, f: string) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(x, z, R, 0, 7);
    g.fill();
  };
  rund(INSEL.x, INSEL.z, INSEL.r + 1, '#efdba6');
  rund(INSEL.x, INSEL.z, 6, '#8dbb68');
  for (const b of BOJEN) rund(b.x, b.z, 0.9, '#d8523c');
  rund(27.5, 14.5, 4.4, '#e9e2d2');
  rund(27.5, 14.5, 3.4, '#d8523c');
  rund(27.5, 14.5, 1.1, '#e9e2d2');
  rund(24.5, 27.5, 3, '#e0a82e');
  rund(24.5, 27.5, 1.6, '#c94f3f');
  rund(58.6, -30.8, 2.4, '#f3ede0');
  rund(58.6, -30.8, 1.4, '#c94f3f');
  return c;
}
