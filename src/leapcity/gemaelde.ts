/**
 * Bilder an den Wänden — im Code gemalt, keine Dateien. Es sind eigene kleine Nachempfindungen: Motiv, Farben und Aufbau erinnern an das, was
 * in den Räumen hängt, gemalt ist es neu. Alle liegen in einer einzigen Fläche, damit ein Werkstoff genügt.
 */
export type BildId = 'carlaugust' | 'amalia' | 'rotmantel' | 'greis' | 'hochzeit' | 'genius' | 'putten' | 'rom' | 'see' | 'tempel' | 'farbkreis' | 'platz' | 'garten' | 'herzog' | 'blatt' | 'weitblick';
const N = 2048;
/** Ecke und Größe in Bildpunkten. */
const FELD: Readonly<Record<BildId, readonly [number, number, number, number]>> = {
  carlaugust: [0, 0, 420, 620], amalia: [420, 0, 380, 500], rotmantel: [800, 0, 380, 500], greis: [1180, 0, 380, 500], herzog: [1560, 0, 380, 500],
  hochzeit: [0, 640, 1024, 420], putten: [1024, 640, 600, 300], farbkreis: [1624, 520, 400, 400],
  genius: [0, 1080, 860, 620], rom: [880, 1080, 480, 340], see: [1380, 1080, 480, 340], tempel: [880, 1440, 480, 340], blatt: [1380, 1440, 300, 400],
  platz: [0, 1720, 440, 320], garten: [450, 1720, 420, 320], weitblick: [880, 1790, 490, 250],
};
/** Linke untere und rechte obere Ecke, so wie die Grafikkarte sie zählt. */
export const bildEcken = (id: BildId): [number, number, number, number] => { const [x, y, b, h] = FELD[id]; return [(x + 2) / N, 1 - (y + h - 2) / N, (x + b - 2) / N, 1 - (y + 2) / N]; };
export const seiten = (id: BildId) => FELD[id][2] / FELD[id][3];

export type G = CanvasRenderingContext2D;
let wurf = 5;
const z = () => { wurf = (wurf * 16807) % 2147483647; return wurf / 2147483647; };
export const verlauf = (g: G, x0: number, y0: number, x1: number, y1: number, f: readonly string[]) => { const v = g.createLinearGradient(x0, y0, x1, y1); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
export const rund = (g: G, x: number, y: number, r: number, innen: string, aussen: string, sx = 1, sy = 1, dreh = 0) => { g.save(); g.translate(x, y); g.rotate(dreh); g.scale(sx, sy); const v = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r); v.addColorStop(0, innen); v.addColorStop(1, aussen); g.fillStyle = v; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); };
export const form = (g: G, f: string | CanvasGradient, p: readonly (readonly number[])[]) => { g.fillStyle = f; g.beginPath(); p.forEach((q, i) => { if (!i) g.moveTo(q[0]!, q[1]!); else if (q.length > 2) g.quadraticCurveTo(q[0]!, q[1]!, q[2]!, q[3]!); else g.lineTo(q[0]!, q[1]!); }); g.closePath(); g.fill(); };
/** Pinselstriche: brechen glatte Flächen, sonst sieht jedes Bild nach Rechner aus. */
export const pinsel = (g: G, b: number, h: number, n: number, farben: readonly string[], a = 0.08, lang = 40) => { for (let i = 0; i < n; i++) { g.strokeStyle = farben[Math.floor(z() * farben.length)]!; g.globalAlpha = a * (0.4 + z()); g.lineWidth = 2 + z() * 7; const [x, y, w] = [z() * b, z() * h, z() * 6.28]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * lang * 0.5, y + Math.sin(w) * lang * 0.5 + 6, x + Math.cos(w + 0.4) * lang, y + Math.sin(w + 0.4) * lang); g.stroke(); } g.globalAlpha = 1; };

/** Brustbild: Hintergrund, Rock, Halstuch, Kopf mit Licht von links oben. */
function brustbild(g: G, b: number, h: number, o: { grund: readonly string[]; rock: readonly [string, string]; tuch: string; haut: readonly [string, string]; haar: readonly [string, string]; frau?: boolean; mantel?: string; alt?: boolean; dreh?: number }) {
  g.fillStyle = verlauf(g, 0, 0, b, h, o.grund); g.fillRect(0, 0, b, h);
  pinsel(g, b, h, 160, o.grund, 0.16, 90);
  const [x, y, r] = [b * 0.5 + (o.dreh ?? 0) * 12, h * 0.36, b * 0.135];
  if (o.mantel) form(g, verlauf(g, 0, h * 0.5, b, h, [o.mantel, '#3a0d0c']), [[b * 0.04, h], [b * 0.06, h * 0.62, b * 0.3, h * 0.56], [b * 0.5, h * 0.52, b * 0.74, h * 0.58], [b * 0.97, h * 0.66, b * 0.98, h]]);
  form(g, verlauf(g, b * 0.2, h * 0.5, b * 0.85, h, [o.rock[0], o.rock[1]]), [[b * 0.14, h], [b * 0.16, h * 0.68, b * 0.36, h * 0.59], [b * 0.5, h * 0.56, b * 0.64, h * 0.59], [b * 0.86, h * 0.68, b * 0.88, h]]);
  if (o.mantel) form(g, verlauf(g, 0, h * 0.55, b * 0.7, h, [o.mantel, '#6e1512']), [[b * 0.06, h], [b * 0.1, h * 0.66, b * 0.28, h * 0.6], [b * 0.42, h * 0.8, b * 0.86, h * 0.76], [b * 0.9, h * 0.86, b * 0.92, h]]);
  // Hals, Kopf, Haar
  form(g, o.haut[1], [[x - r * 0.42, y + r * 0.6], [x + r * 0.42, y + r * 0.6], [x + r * 0.55, y + r * 1.9], [x - r * 0.55, y + r * 1.9]]);
  form(g, verlauf(g, x - r, 0, x + r, 0, [o.tuch, '#9a968c']), [[x - r * 0.62, y + r * 1.15], [x, y + r * 1.55, x + r * 0.62, y + r * 1.15], [x + r * 0.8, y + r * 1.9, x + r * 0.2, y + r * 2.7], [x - r * 0.1, y + r * 2.9, x - r * 0.3, y + r * 2.6], [x - r * 0.9, y + r * 1.9, x - r * 0.62, y + r * 1.15]]);
  rund(g, x + r * 0.06, y - r * 0.22, r * 1.08, o.haar[0], o.haar[1], o.frau ? 1.12 : 1, o.frau ? 1.35 : 1.08);
  rund(g, x, y + r * 0.08, r, o.haut[0], o.haut[1], 0.8, 1.1);
  form(g, o.haar[0], [[x - r * 0.82, y + r * 0.1], [x - r * 0.9, y - r * 0.9, x - r * 0.1, y - r * (o.alt ? 0.98 : 0.9)], [x + r * 0.7, y - r * 0.95, x + r * 0.82, y + r * 0.05], [x + r * 0.6, y - r * 0.55, x + r * 0.05, y - r * (o.alt ? 0.8 : 0.52)], [x - r * 0.55, y - r * 0.6, x - r * 0.82, y + r * 0.1]]);
  // Schatten rechts, Augen, Nase, Mund: wenige Striche genügen auf drei Meter Abstand
  g.globalAlpha = 0.28; form(g, '#3b2013', [[x + r * 0.16, y - r * 0.4], [x + r * 0.8, y - r * 0.2, x + r * 0.74, y + r * 0.6], [x + r * 0.4, y + r * 1.16, x + r * 0.05, y + r * 1.14], [x + r * 0.42, y + r * 0.4, x + r * 0.16, y - r * 0.4]]); g.globalAlpha = 1;
  for (const s of [-1, 1]) { g.fillStyle = '#f0e6d8'; g.beginPath(); g.ellipse(x + s * r * 0.33, y - r * 0.02, r * 0.15, r * 0.075, 0, 0, 7); g.fill(); g.fillStyle = '#23180f'; g.beginPath(); g.arc(x + s * r * 0.33 + r * 0.03, y - r * 0.02, r * 0.07, 0, 7); g.fill(); g.strokeStyle = o.haar[1]; g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(x + s * r * 0.16, y - r * 0.2); g.quadraticCurveTo(x + s * r * 0.36, y - r * 0.3, x + s * r * 0.55, y - r * 0.17); g.stroke(); }
  g.strokeStyle = 'rgba(110,55,35,.7)'; g.lineWidth = r * 0.055; g.beginPath(); g.moveTo(x + r * 0.05, y - r * 0.05); g.quadraticCurveTo(x + r * 0.17, y + r * 0.34, x - r * 0.02, y + r * 0.38); g.stroke();
  g.strokeStyle = '#9a4a3a'; g.lineWidth = r * 0.075; g.beginPath(); g.moveTo(x - r * 0.24, y + r * 0.62); g.quadraticCurveTo(x, y + r * 0.7, x + r * 0.24, y + r * 0.6); g.stroke();
  if (o.alt) { g.strokeStyle = 'rgba(90,50,35,.4)'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * 0.3, y + r * 0.3); g.quadraticCurveTo(x + s * r * 0.5, y + r * 0.5, x + s * r * 0.36, y + r * 0.78); g.stroke(); } }
  pinsel(g, b, h, 90, ['#fff3d8', '#2a1a10'], 0.05, 50);
}
/** Eine stehende Gestalt im langen Gewand, für Fries und Wandbild. */
export function gestalt(g: G, x: number, y: number, h: number, f: readonly [string, string], neig = 0, arm = 0) {
  const b = h * 0.17;
  form(g, verlauf(g, x - b, 0, x + b, 0, [f[0], f[1]]), [[x - b * 0.55 + neig * h * 0.1, y - h * 0.8], [x + neig * h * 0.12, y - h * 0.86, x + b * 0.6 + neig * h * 0.1, y - h * 0.8], [x + b * 0.9, y - h * 0.4, x + b * 1.15, y], [x, y + 4, x - b * 1.1, y], [x - b * 0.8, y - h * 0.4, x - b * 0.55 + neig * h * 0.1, y - h * 0.8]]);
  g.strokeStyle = f[1]; g.lineWidth = Math.max(1.4, h * 0.008); g.globalAlpha = 0.55; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * b * 0.2 + neig * h * 0.1, y - h * 0.66); g.quadraticCurveTo(x + i * b * 0.32 - 3, y - h * 0.35, x + i * b * 0.42, y - 2); g.stroke(); } g.globalAlpha = 1;
  g.strokeStyle = '#c99c74'; g.lineWidth = h * 0.045; g.lineCap = 'round'; if (arm) { g.beginPath(); g.moveTo(x + Math.sign(arm) * b * 0.5 + neig * h * 0.1, y - h * 0.74); g.quadraticCurveTo(x + arm * h * 0.16, y - h * 0.62, x + arm * h * 0.27, y - h * 0.7); g.stroke(); }
  rund(g, x + neig * h * 0.14, y - h * 0.92, h * 0.062, '#e2bd97', '#a87650', 0.9, 1.1); g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(x + neig * h * 0.14, y - h * 0.955, h * 0.063, h * 0.046, 0, Math.PI, 0); g.fill();
}
export function landschaft(g: G, b: number, h: number, art: 0 | 1 | 2) {
  g.fillStyle = verlauf(g, 0, 0, 0, h * 0.65, [['#9fb6c4', '#e8d7b2'], ['#7f9db5', '#e9dfc6'], ['#b0bcc0', '#f0d9a6']][art]!); g.fillRect(0, 0, b, h);
  for (let i = 0; i < 9; i++) rund(g, z() * b, h * (0.08 + z() * 0.3), 30 + z() * 40, 'rgba(255,250,235,.5)', 'rgba(255,250,235,0)', 2.2, 0.7);
  for (let k = 0; k < 4; k++) { const y0 = h * (0.5 + k * 0.1); g.fillStyle = ['#93a3a4', '#7d8d78', '#66744d', '#4c5530'][k]!; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= b; x += 8) g.lineTo(x, y0 - Math.sin(x * 0.012 * (k + 1) + k * 2 + art) * h * 0.05 - Math.sin(x * 0.031 + k) * h * 0.018); g.lineTo(b, h); g.fill(); }
  if (art === 0) { for (let i = 0; i < 7; i++) form(g, verlauf(g, 0, h * 0.4, 0, h * 0.7, ['#d9b98a', '#94704a']), [[b * (0.42 + i * 0.05), h * 0.66], [b * (0.42 + i * 0.05), h * (0.42 + (i % 3) * 0.05)], [b * (0.455 + i * 0.05), h * (0.42 + (i % 3) * 0.05)], [b * (0.455 + i * 0.05), h * 0.66]]); rund(g, b * 0.5, h * 0.43, 26, '#cfae80', '#8a6848', 1, 0.8); }
  if (art === 1) { g.fillStyle = verlauf(g, 0, h * 0.62, 0, h * 0.9, ['#c9d6d4', '#5f8290']); g.fillRect(0, h * 0.62, b, h * 0.26); form(g, '#4a3826', [[b * 0.6, h * 0.72], [b * 0.64, h * 0.76, b * 0.72, h * 0.72]]); form(g, '#e9dcc0', [[b * 0.655, h * 0.71], [b * 0.66, h * 0.5], [b * 0.71, h * 0.69]]); }
  if (art === 2) { form(g, '#d8bd8c', [[b * 0.52, h * 0.44], [b * 0.68, h * 0.35], [b * 0.84, h * 0.44]]); for (let i = 0; i < 6; i++) { g.fillStyle = verlauf(g, b * (0.54 + i * 0.05), 0, b * (0.56 + i * 0.05), 0, ['#ecd6ab', '#96774d']); g.fillRect(b * (0.54 + i * 0.05), h * 0.45, b * 0.022, h * 0.2); } g.fillStyle = '#b9996a'; g.fillRect(b * 0.52, h * 0.65, b * 0.32, h * 0.03); }
  // Ein Baum vorn rahmt den Blick, wie es damals jeder malte.
  g.strokeStyle = '#33261a'; g.lineWidth = 9; g.beginPath(); g.moveTo(b * 0.12, h); g.quadraticCurveTo(b * 0.09, h * 0.6, b * 0.16, h * 0.34); g.stroke();
  for (let i = 0; i < 90; i++) rund(g, b * (0.02 + z() * 0.3), h * (0.08 + z() * 0.36), 9 + z() * 15, ['#6b7a3c', '#4d5c2b', '#87904a'][i % 3]!, '#2f3a1c', 1.2, 0.8);
  pinsel(g, b, h, 130, ['#fff0c8', '#2c2a1a', '#8a9a70'], 0.06, 46);
}
const MALEN: Readonly<Record<BildId, (g: G, b: number, h: number) => void>> = {
  carlaugust: (g, b, h) => {
    landschaft(g, b, h, 1); g.fillStyle = 'rgba(30,34,40,.35)'; g.fillRect(0, 0, b, h);
    // Der Großherzog, stehend, im dunklen Rock, mit Hund
    const [x, y] = [b * 0.5, h * 0.95];
    for (const s of [-1, 1]) form(g, verlauf(g, x - 40, 0, x + 40, 0, ['#cfc6ae', '#7d7562']), [[x + s * 16 - 15, h * 0.6], [x + s * 16 + 15, h * 0.6], [x + s * 24 + 11, h * 0.78], [x + s * 24 - 11, h * 0.78]]);
    for (const s of [-1, 1]) form(g, '#14110f', [[x + s * 24 - 13, h * 0.76], [x + s * 24 + 13, h * 0.76], [x + s * 26 + 14, y], [x + s * 26 - 14, y]]);
    form(g, verlauf(g, x - 70, 0, x + 70, 0, ['#2f4668', '#121b2b']), [[x - 48, h * 0.32], [x, h * 0.27, x + 48, h * 0.32], [x + 66, h * 0.5, x + 60, h * 0.7], [x, h * 0.62, x - 60, h * 0.7], [x - 66, h * 0.5, x - 48, h * 0.32]]);
    form(g, '#ece5d2', [[x - 13, h * 0.29], [x + 13, h * 0.29], [x + 15, h * 0.47], [x - 15, h * 0.47]]); g.fillStyle = '#d8b04a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + 23, h * (0.35 + i * 0.045), 3, 0, 7); g.fill(); }
    rund(g, x, h * 0.2, 27, '#c8b8a0', '#6e5f50', 0.95, 1.12); rund(g, x, h * 0.215, 24, '#f0c8a4', '#a5704e', 0.82, 1.1); g.fillStyle = '#2a1c12'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 8, h * 0.21, 2.3, 0, 7); g.fill(); } g.strokeStyle = '#8c4434'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, h * 0.242); g.lineTo(x + 6, h * 0.242); g.stroke();
    rund(g, b * 0.2, h * 0.86, 34, '#8a6642', '#3d2818', 1.2, 0.8); rund(g, b * 0.29, h * 0.79, 17, '#9a7450', '#47301d', 1.15, 0.9);
    pinsel(g, b, h, 120, ['#fff0d0', '#14110c'], 0.05, 40);
  },
  amalia: (g, b, h) => brustbild(g, b, h, { grund: ['#5a4a3a', '#2b221b'], rock: ['#5f7fae', '#2c3f66'], tuch: '#f4ecdf', haut: ['#f6d6bd', '#b98262'], haar: ['#d8d2c8', '#8f887c'], frau: true }),
  rotmantel: (g, b, h) => brustbild(g, b, h, { grund: ['#6b5a48', '#241c16'], rock: ['#26282e', '#101114'], tuch: '#f0e8da', haut: ['#f0c8a6', '#9c6646'], haar: ['#6a4428', '#2c1a0f'], mantel: '#c22a20', dreh: 1 }),
  greis: (g, b, h) => brustbild(g, b, h, { grund: ['#3d332a', '#151110'], rock: ['#4c3c30', '#1c1511'], tuch: '#d9cfbd', haut: ['#e2b48e', '#8a5a3e'], haar: ['#d6d0c6', '#8e877c'], alt: true }),
  herzog: (g, b, h) => brustbild(g, b, h, { grund: ['#7e95a4', '#c2b896', '#6e7d5a'], rock: ['#a8251c', '#5a110d'], tuch: '#e9dcc4', haut: ['#e6b88e', '#9a6444'], haar: ['#211812', '#0d0907'], dreh: -1 }),
  hochzeit: (g, b, h) => {
    g.fillStyle = verlauf(g, 0, 0, 0, h, ['#cbb489', '#b89c6c', '#9c8154']); g.fillRect(0, 0, b, h);
    g.fillStyle = 'rgba(120,96,58,.35)'; g.fillRect(b * 0.3, h * 0.12, b * 0.34, h * 0.68); g.fillStyle = 'rgba(90,70,44,.28)'; g.fillRect(0, h * 0.8, b, h * 0.2);
    // Braut auf dem Lager, um sie herum Frauen, die alles vorbereiten
    form(g, verlauf(g, b * 0.36, h * 0.5, b * 0.64, h * 0.8, ['#e9dcc0', '#a98a5c']), [[b * 0.34, h * 0.84], [b * 0.34, h * 0.58], [b * 0.64, h * 0.56], [b * 0.65, h * 0.84]]);
    const F: readonly (readonly [string, string])[] = [['#e2d3b0', '#9c835a'], ['#c9b7c4', '#7d6474'], ['#d8b98a', '#8a6638'], ['#a9b8a0', '#5e6f58']];
    ([[0.07, 0.72, 0, 0, 1], [0.15, 0.7, 1, 0, -1], [0.22, 0.66, 2, 0.4, 1], [0.32, 0.74, 3, 0, 0], [0.42, 0.62, 0, 0.3, 0], [0.5, 0.6, 1, -0.3, 0], [0.61, 0.62, 2, -0.6, 0], [0.74, 0.7, 0, 0, -1], [0.83, 0.74, 3, 0, 1], [0.92, 0.7, 1, 0, -1]] as const).forEach(([x, hoch, f, n, a]) => gestalt(g, x * b, h * (x > 0.38 && x < 0.56 ? 0.78 : 0.92), h * hoch, F[f]!, n, a));
    form(g, '#8c6f45', [[b * 0.775, h * 0.92], [b * 0.785, h * 0.6], [b * 0.77, h * 0.55], [b * 0.815, h * 0.55], [b * 0.8, h * 0.6], [b * 0.81, h * 0.92]]);
    pinsel(g, b, h, 420, ['#efe0b8', '#6e5632', '#cdb07c'], 0.09, 46);
  },
  putten: (g, b, h) => {
    g.fillStyle = '#231b14'; g.fillRect(0, 0, b, h);
    // Grau in grau gemalt, als wäre es Stein: zwei geflügelte Kinder mit einem Tuch
    form(g, verlauf(g, b * 0.2, 0, b * 0.8, 0, ['#c0aa86', '#6b573c']), [[b * 0.16, h * 0.9], [b * 0.3, h * 0.52, b * 0.52, h * 0.62], [b * 0.7, h * 0.5, b * 0.86, h * 0.88], [b * 0.5, h * 0.98, b * 0.16, h * 0.9]]);
    for (const [x, s] of [[0.27, 1], [0.7, -1]] as const) { const m = x * b; form(g, verlauf(g, m, 0, m - s * 120, 0, ['#d6c29c', '#6b573c']), [[m - s * 20, h * 0.42], [m - s * 110, h * 0.1, m - s * 130, h * 0.36], [m - s * 90, h * 0.56, m - s * 20, h * 0.6]]); rund(g, m, h * 0.55, 44, '#ddc9a3', '#75603f', 0.9, 1.15); rund(g, m + s * 10, h * 0.29, 27, '#e4d1ac', '#7d6745'); rund(g, m + s * 6, h * 0.24, 25, '#b39c74', '#5a4930', 1.1, 0.7); g.strokeStyle = '#cdb88f'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(m + s * 26, h * 0.46); g.quadraticCurveTo(m + s * 70, h * 0.4, m + s * 92, h * 0.56); g.stroke(); }
    pinsel(g, b, h, 120, ['#eadab8', '#1a130c'], 0.09, 34);
  },
  rom: (g, b, h) => landschaft(g, b, h, 0), see: (g, b, h) => landschaft(g, b, h, 1), tempel: (g, b, h) => landschaft(g, b, h, 2),
  genius: (g, b, h) => {
    g.fillStyle = verlauf(g, 0, 0, b, h, ['#8fb0cc', '#cfd9d6', '#e9cf9c']); g.fillRect(0, 0, b, h);
    for (let i = 0; i < 60; i++) { const w = z() * 6.28; const r = 0.3 + z() * 0.3; rund(g, b * (0.5 + Math.cos(w) * r), h * (0.5 + Math.sin(w) * r), 50 + z() * 60, i % 3 ? 'rgba(255,250,238,.6)' : 'rgba(214,190,160,.45)', 'rgba(255,240,215,0)', 1.7, 0.9); }
    // Ein Geist des Ruhms fliegt mit ausgebreiteten Flügeln und hält zwei Kränze.
    const [x, y] = [b * 0.5, h * 0.5];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const w = -0.5 - i * 0.14; form(g, verlauf(g, x, y, x + s * 200, y - 120, ['#f6efe0', '#a9a49a']), [[x + s * 16, y - 40 + i * 4], [x + s * (150 - i * 4) * Math.cos(w * 0.6), y - 150 + i * 26, x + s * (190 - i * 11), y - 120 + i * 24], [x + s * 90, y - 40 + i * 8, x + s * 16, y - 28 + i * 4]]); }
    form(g, verlauf(g, x - 80, y, x + 90, y + 150, ['#d9573a', '#7c2016']), [[x - 34, y - 46], [x + 10, y - 60, x + 40, y - 38], [x + 70, y + 60, x + 150, y + 170], [x + 60, y + 150, x + 6, y + 190], [x - 30, y + 110, x - 90, y + 150], [x - 46, y + 40, x - 34, y - 46]]);
    g.strokeStyle = '#e0b088'; g.lineWidth = 17; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 30, y - 38); g.quadraticCurveTo(x + s * 80, y - 66, x + s * 112, y - 112); g.stroke(); g.strokeStyle = '#5f7a34'; g.lineWidth = 9; g.beginPath(); g.arc(x + s * 128, y - 136, 27, 0, 7); g.stroke(); g.strokeStyle = '#e0b088'; g.lineWidth = 17; }
    rund(g, x + 2, y - 92, 27, '#f2cba6', '#aa7650', 0.86, 1.1); rund(g, x + 2, y - 106, 27, '#c08a4a', '#6a4420', 1.05, 0.72);
    pinsel(g, b, h, 260, ['#fff6e0', '#9ab0c0', '#d8b890'], 0.07, 60);
  },
  farbkreis: (g, b, h) => {
    g.fillStyle = '#efe6d0'; g.fillRect(0, 0, b, h);
    // Goethes Farbenkreis: sechs Felder, die sich gegenüberliegen, was sich fordert
    const F = ['#c8302c', '#e07a24', '#e8c02c', '#5f9a3c', '#2f62a8', '#7a3f8e'];
    F.forEach((f, i) => { const a = -Math.PI / 2 + (i - 0.5) * (Math.PI / 3); g.fillStyle = f; g.beginPath(); g.arc(b / 2, h / 2, b * 0.36, a, a + Math.PI / 3); g.arc(b / 2, h / 2, b * 0.2, a + Math.PI / 3, a, true); g.fill(); });
    pinsel(g, b, h, 160, ['#fff8e4', '#c8b890'], 0.1, 30); g.strokeStyle = '#5a4630'; g.lineWidth = 2; for (const r of [0.36, 0.2]) { g.beginPath(); g.arc(b / 2, h / 2, b * r, 0, 7); g.stroke(); }
  },
  blatt: (g, b, h) => { g.fillStyle = '#eadfc2'; g.fillRect(0, 0, b, h); g.strokeStyle = 'rgba(66,42,24,.8)'; g.lineWidth = 2; for (let y = 40; y < h - 30; y += 19) { g.beginPath(); let x = 28 + z() * 14; g.moveTo(x, y); const ende = b - 26 - z() * 70; while (x < ende) { x += 5 + z() * 5; g.lineTo(x, y + (z() - 0.5) * 10); } g.stroke(); } pinsel(g, b, h, 60, ['#c8b48a', '#fff8e0'], 0.1, 50); },
  platz: (g, b, h) => { g.fillStyle = verlauf(g, 0, 0, 0, h, ['#dfeaf2', '#f6f2e6']); g.fillRect(0, 0, b, h); for (let i = 0; i < 7; i++) { const x = i * 66 - 10; const y = h * (0.42 + (i % 3) * 0.05); g.fillStyle = ['#e6cf9c', '#d9b28c', '#dcd6c2', '#c9c39e'][i % 4]!; g.fillRect(x, y, 64, h * 0.4); form(g, '#a8644a', [[x - 4, y], [x + 32, y - 34], [x + 68, y]]); g.fillStyle = '#6f7a80'; for (let k = 0; k < 6; k++) g.fillRect(x + 9 + (k % 3) * 18, y + 14 + (k > 2 ? 34 : 0), 9, 17); } g.fillStyle = '#b8ad98'; g.fillRect(0, h * 0.84, b, h * 0.16); },
  // Aus dem zwölften Stock: Dächer, der Turm der Stadtkirche, dahinter Felder und Hügel
  weitblick: (g, b, h) => {
    g.fillStyle = verlauf(g, 0, 0, 0, h * 0.6, ['#7fb4e2', '#d6e8f2', '#f6eed8']); g.fillRect(0, 0, b, h); for (const [x, y, r] of [[80, 34, 26], [118, 40, 20], [300, 22, 22], [336, 30, 28], [440, 54, 18]] as const) rund(g, x, y, r, 'rgba(255,255,255,.9)', 'rgba(238,244,248,.7)', 1.6, 0.6);
    form(g, '#9db8c4', [[0, h * 0.56], [b * 0.2, h * 0.47, b * 0.42, h * 0.53], [b * 0.7, h * 0.45, b, h * 0.52], [b, h * 0.7], [0, h * 0.7]]); form(g, '#8fae7c', [[0, h * 0.6], [b * 0.3, h * 0.54, b * 0.55, h * 0.59], [b * 0.8, h * 0.55, b, h * 0.6], [b, h * 0.8], [0, h * 0.8]]);
    for (let i = 0; i < 130; i++) { const t = i / 130; const y = h * (0.6 + t * 0.4); const s = 5 + t * 24; const x = z() * (b + 30) - 15; if (i % 6 === 0) rund(g, x, y, s * 0.6, '#7f9e4c', '#4f6e34'); else { g.fillStyle = ['#efe2c4', '#e2cda4', '#dcd8cc', '#e8c9a8'][i % 4]!; g.fillRect(x, y, s * 1.5, s * 0.8); form(g, ['#b4593c', '#a24a34', '#c26e4a', '#8a5a4c'][i % 4]!, [[x - 1, y], [x + s * 0.3, y - s * 0.62], [x + s * 1.2, y - s * 0.62], [x + s * 1.5 + 1, y]]); } }
    g.fillStyle = '#d8cbb0'; g.fillRect(b * 0.62, h * 0.52, 14, h * 0.2); form(g, '#5a6a70', [[b * 0.62 - 2, h * 0.52], [b * 0.62 + 7, h * 0.3], [b * 0.62 + 16, h * 0.52]]); g.fillStyle = '#e6dcc4'; g.fillRect(b * 0.24, h * 0.54, 13, h * 0.17); rund(g, b * 0.24 + 6.5, h * 0.53, 9, '#6f8a80', '#4a625a');
  },
  garten: (g, b, h) => { g.fillStyle = verlauf(g, 0, 0, 0, h, ['#e6eff2', '#f4f3df']); g.fillRect(0, 0, b, h); for (let i = 0; i < 170; i++) rund(g, z() * b, h * (0.35 + z() * 0.45), 14 + z() * 22, ['#a8bf6a', '#7f9e4c', '#c6d08a'][i % 3]!, '#5d7a38'); g.fillStyle = verlauf(g, 0, h * 0.78, 0, h, ['#b8c67c', '#8ea256']); g.fillRect(0, h * 0.8, b, h * 0.2); for (let i = 0; i < 60; i++) rund(g, z() * b, h * (0.78 + z() * 0.16), 4 + z() * 3, ['#e8748a', '#fff0c8', '#e0a83c'][i % 3]!, '#c8606a'); },
};
export function gemaeldeMalen(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = '#888'; g.fillRect(0, 0, N, N);
  for (const id of Object.keys(FELD) as BildId[]) { const [x, y, b, h] = FELD[id]; wurf = 11 + id.length * 977 + id.charCodeAt(0); g.save(); g.beginPath(); g.rect(x, y, b, h); g.clip(); g.translate(x, y); MALEN[id](g, b, h); g.restore(); }
  return c;
}
