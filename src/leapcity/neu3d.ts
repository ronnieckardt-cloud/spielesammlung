import * as THREE from 'three';
import type { Form } from './form3d';
import { BOLZPLATZ } from './dinge';
import { HAEUSER, TEICHE, grund, type Haus, strahl } from './stadt';
import { HAUSTUEREN } from './raeume';

/** Was mit der größeren Karte dazukam: Züge, Wartehäuschen, Strohballen, Streifenwagen, Gleise, Beckenrand, Säulen am Schloss Belvedere. */
type Marken = { stein: number; ziegel: number; holz: number; metall: number; stoff: number; matt: number; glas: number; licht: number; lack: number; rueck: number };
const T = Math.PI / 2;

/** Ein Personenwagen von 19 Metern. `ton`: Zehner = Zug, Einer = Führerstand vorn oder hinten. */
function wagon(f: Form, M: Marken, ton: number, b: number, t: number, h: number) {
  const [zug, ende] = [Math.floor(ton / 10), ton % 10];
  const [haut, band, dach] = zug ? ['#2f5b46', '#e3d7b4', '#5a5d5c'] : ['#d9d7cf', '#a83226', '#7b8083'];
  f.marke = M.metall;
  f.kasten(0, 0.62, 0, b - 0.5, 0.34, t - 0.5, '#23272a');
  for (const x of [-b / 2 + 3, b / 2 - 3]) {
    f.kasten(x, 0.5, 0, 3.1, 0.3, t - 0.8, '#2b2f32');
    for (const v of [-1, 1]) for (const s of [-1, 1]) f.rolle(0.43, 0.43, 0.13, '#4a4f53', [x + v * 1.05, 0.43, s * 0.74], [T, 0, 0], 16).rolle(0.12, 0.12, 0.2, '#8d9599', [x + v * 1.05, 0.43, s * 0.74], [T, 0, 0], 8);
  }
  f.marke = M.lack;
  f.kasten(0, 2.05, 0, b - 0.3, 2.5, t, haut).kasten(0, 1.05, 0, b - 0.28, 0.42, t + 0.02, band).kasten(0, 3.18, 0, b - 0.28, 0.14, t + 0.02, band);
  f.marke = M.metall;
  f.rein(new THREE.CylinderGeometry(t / 2, t / 2, b - 0.3, 18, 1, false, 0, Math.PI).rotateX(-T).rotateY(T), dach, [0, 3.28, 0], [0, 0, 0], [1, (h - 3.28) / (t / 2), 1]);
  for (let i = 0; i < 4; i++) f.kasten(-b / 2 + 3 + i * 4.3, h - 0.02, 0, 1.6, 0.16, 1, '#6d7275');
  for (const s of [-1, 1]) {
    const zz = s * (t / 2 + 0.012);
    f.marke = M.glas;
    for (let i = 0; i < 8; i++) f.kasten(-6.1 + i * 1.74, 2.35, zz, 1.36, 0.98, 0.03, '#17222a');
    f.marke = M.matt;
    for (let i = 0; i < 8; i++) f.kasten(-6.1 + i * 1.74, 2.88, zz, 1.5, 0.06, 0.05, '#efece2').kasten(-6.1 + i * 1.74, 1.83, zz, 1.5, 0.06, 0.05, '#efece2').kasten(-6.1 + i * 1.74, 2.6, zz * 1.004, 1.36, 0.03, 0.03, '#efece2');
    for (const x of [-8.1, 8.1]) {
      f.marke = M.lack; f.kasten(x, 2.02, zz, 1.3, 2.36, 0.05, zug ? '#274b3a' : '#a83226');
      f.marke = M.glas; for (const q of [-0.31, 0.31]) f.kasten(x + q, 2.4, zz * 1.02, 0.44, 1, 0.03, '#17222a');
      f.marke = M.metall; f.kasten(x, 2, zz * 1.03, 0.03, 2.3, 0.03, '#101214').kasten(x, 0.86, zz, 1.4, 0.05, 0.3, '#9aa3a6').rolle(0.02, 0.02, 1.1, '#e7bd5a', [x + 0.75, 1.9, zz * 1.03], [0, 0, 0], 6);
    }
  }
  if (ende) {
    // Führerstand: Frontscheibe, Lampen, Puffer
    const v = ende === 1 ? -1 : 1; const x = v * (b / 2 - 0.13);
    f.marke = M.lack; f.kasten(x, 1.7, 0, 0.1, 1.7, t - 0.1, band); f.marke = M.glas; f.kasten(x + v * 0.04, 2.62, 0, 0.06, 0.95, t - 0.5, '#17222a');
    f.marke = v > 0 ? M.licht : M.rueck; for (const s of [-1, 1]) f.rolle(0.14, 0.14, 0.08, v > 0 ? '#fff0c8' : '#d42a1c', [x + v * 0.07, 1.35, s * 0.95], [0, 0, T], 12);
    f.marke = M.metall; for (const s of [-1, 1]) f.rolle(0.24, 0.24, 0.08, '#55595c', [x + v * 0.2, 0.85, s * 0.8], [0, 0, T], 14).rolle(0.09, 0.09, 0.3, '#3a3f42', [x + v * 0.08, 0.85, s * 0.8], [0, 0, T], 8);
  } else { f.marke = M.matt; for (const v of [-1, 1]) f.kasten(v * (b / 2 - 0.05), 1.9, 0, 0.3, 2.3, 1.4, '#1b1d1f'); }
}
/** Wartehäuschen: Glas auf drei Seiten, Bank, Fahrplan und das Haltestellenschild. */
function wartehaus(f: Form, M: Marken, b: number, t: number, h: number) {
  const c = '#33403f';
  f.marke = M.metall;
  for (const x of [-1, 1]) for (const zz of [-1, 1]) f.kasten(x * (b / 2 - 0.08), h / 2, zz * (t / 2 - 0.1), 0.09, h, 0.09, c);
  f.kasten(0, h - 0.07, 0, b, 0.14, t, c).kasten(0, h - 0.16, t / 2 - 0.05, b, 0.1, 0.06, '#e0b13a').kasten(0, 0.14, -t / 2 + 0.1, b - 0.2, 0.06, 0.06, c);
  f.marke = M.glas; f.kasten(0, h / 2 + 0.05, -t / 2 + 0.1, b - 0.2, h - 0.5, 0.025, '#30464d'); f.kasten(-b / 2 + 0.08, h / 2 + 0.05, 0, 0.025, h - 0.5, t - 0.3, '#30464d');
  f.marke = M.holz; for (let i = 0; i < 3; i++) f.kasten(-0.3, 0.5, -0.5 + i * 0.13, 2.6, 0.04, 0.1, '#a5743f'); f.marke = M.metall; for (const x of [-1.4, 0.8]) f.kasten(x, 0.25, -0.38, 0.05, 0.5, 0.34, c);
  f.marke = M.licht; f.kasten(b / 2 - 0.08, 1.35, 0, 0.08, 1.6, 1.05, '#f3ead2'); f.marke = M.matt; f.kasten(b / 2 - 0.03, 1.55, 0, 0.02, 0.9, 0.86, '#2f6b8a').kasten(b / 2 - 0.03, 0.88, 0, 0.02, 0.24, 0.86, '#c8463a');
  // Schild auf eigenem Mast über dem Dach
  f.marke = M.metall; f.rolle(0.035, 0.035, 1.1, c, [b / 2 - 0.3, h + 0.5, t / 2 - 0.15], [0, 0, 0], 8);
  f.marke = M.licht; f.rolle(0.36, 0.36, 0.06, '#f2c230', [b / 2 - 0.3, h + 1.15, t / 2 - 0.15], [T, 0, 0], 24);
  f.marke = M.matt; for (const s of [-1, 1]) { const zz = t / 2 - 0.15 + s * 0.036; f.kasten(b / 2 - 0.42, h + 1.15, zz, 0.06, 0.36, 0.012, '#1f6b3a').kasten(b / 2 - 0.18, h + 1.15, zz, 0.06, 0.36, 0.012, '#1f6b3a').kasten(b / 2 - 0.3, h + 1.15, zz, 0.2, 0.06, 0.012, '#1f6b3a'); }
}
function ballen(f: Form, M: Marken, b: number, t: number, h: number) {
  f.marke = M.stoff; f.rein(new THREE.CylinderGeometry(h / 2, h / 2, b, 20).rotateZ(T), '#c9a653', [0, h / 2, 0], [0, 0, 0], [1, 1, t / h]);
  for (const x of [-1, 1]) for (let i = 1; i < 5; i++) f.rein(new THREE.TorusGeometry((h / 2) * (i / 5), 0.022, 4, 18).rotateY(T), i % 2 ? '#a5823a' : '#dcbb6a', [x * (b / 2 + 0.005), h / 2, 0]);
  f.marke = M.matt; for (const x of [-0.5, 0, 0.5]) f.rein(new THREE.TorusGeometry(h / 2 + 0.008, 0.014, 4, 24).rotateY(T), '#e8dcae', [x, h / 2, 0], [0, 0, 0], [1, 1, t / h]);
}
/** Teppichstange, wie sie zwischen den Plattenbauten steht. */
function netzstand(f: Form, M: Marken, b: number, h: number) {
  f.marke = M.metall; for (const x of [-1, 1]) f.rolle(0.05, 0.05, h, '#5f6d6a', [x * (b / 2 - 0.05), h / 2, 0], [0, 0, 0], 8); f.rolle(0.05, 0.05, b, '#5f6d6a', [0, h - 0.05, 0], [0, 0, T], 8);
}
/** Ein Tor vom Bolzplatz: vorn = +z. Das Netz ist aus Ketten, wie auf jedem Hof. */
function tor(f: Form, M: Marken, b: number, t: number, h: number) {
  f.marke = M.metall; const w = '#eceae2';
  for (const x of [-1, 1]) { f.rolle(0.055, 0.055, h, w, [x * (b / 2 - 0.06), h / 2, t / 2 - 0.08], [0, 0, 0], 10).rolle(0.035, 0.035, h, '#9aa2a4', [x * (b / 2 - 0.06), h / 2, -t / 2 + 0.05], [0, 0, 0], 8).kasten(x * (b / 2 - 0.06), h - 0.05, 0, 0.05, 0.05, t - 0.1, '#9aa2a4'); for (let i = 0; i < 4; i++) f.kasten(x * (b / 2 - 0.06), h / 2, -t / 2 + 0.2 + i * 0.27, 0.014, h, 0.014, '#7d8688'); }
  f.rolle(0.055, 0.055, b, w, [0, h - 0.05, t / 2 - 0.08], [0, 0, T], 10).rolle(0.035, 0.035, b, '#9aa2a4', [0, h - 0.05, -t / 2 + 0.05], [0, 0, T], 8);
  for (let i = 0; i < 17; i++) f.kasten(-b / 2 + 0.25 + i * ((b - 0.5) / 16), h / 2, -t / 2 + 0.05, 0.014, h, 0.014, '#7d8688');
  for (let i = 1; i < 8; i++) f.kasten(0, (i * h) / 8, -t / 2 + 0.05, b - 0.12, 0.014, 0.014, '#7d8688');
}
/** Die zusammengeklaute Bühne: Paletten, Lautsprecher aus drei verschiedenen Läden, Pauke aus dem Theater, Lichterkette. Vorn = +z. */
function buehne(f: Form, M: Marken, b: number, t: number, h: number) {
  f.marke = M.holz; for (let i = 0; i < 18; i++) f.kasten(-b / 2 + 0.25 + i * 0.5, h - 0.05, 0, 0.46, 0.1, t, i % 3 ? '#a27a4c' : '#8a6438');
  for (let i = 0; i < 6; i++) f.kasten(-b / 2 + 0.75 + i * 1.5, h / 2 - 0.05, t / 2 - 0.12, 1.36, 0.1, 0.1, '#7a5630').kasten(-b / 2 + 0.75 + i * 1.5, h / 2 - 0.3, t / 2 - 0.12, 1.36, 0.1, 0.1, '#8a6438'); f.kasten(0, h / 2 - 0.05, 0, b - 0.3, h - 0.12, t - 0.4, '#2b2320');
  // Boxentürme links und rechts
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = h + 0.5 + i * 0.98; const x = s * (b / 2 - 0.75) + (i % 2 ? 0.05 : -0.03); f.marke = M.matt; f.kasten(x, y, -0.5, 1.2, 0.95, 0.9, ['#1b1c20', '#4a2028', '#24343c'][i]!); for (const [q, r] of [[-0.26, 0.24], [0.28, 0.17]] as const) f.rolle(r, r, 0.03, '#0c0d0f', [x + q, y, -0.04], [T, 0, 0], 18).rolle(r * 0.4, r * 0.4, 0.05, '#8d9599', [x + q, y, -0.03], [T, 0, 0], 12); }
  // Schlagzeug, hinten die Pauke
  f.marke = M.lack; f.rolle(0.46, 0.46, 0.5, '#2f9e8f', [0, h + 0.5, -0.7], [T, 0, 0], 26).rolle(0.24, 0.24, 0.26, '#2f9e8f', [-0.42, h + 1.08, -0.72], [0.25, 0, 0], 20).rolle(0.24, 0.24, 0.26, '#2f9e8f', [0.42, h + 1.08, -0.72], [0.25, 0, 0], 20);
  f.marke = M.matt; f.rolle(0.43, 0.43, 0.02, '#efe9da', [0, h + 0.5, -0.44], [T, 0, 0], 26); for (const [i, q] of [1, 1, 1, 0.5].entries()) f.kasten(-0.24 + i * 0.16, h + 0.4 + q * 0.12, -0.425, 0.12, 0.24 * q, 0.01, '#e8357f').kasten(-0.24 + i * 0.16, h + 0.4 + q * 0.12, -0.42, 0.12, 0.05, 0.01, '#1b1c20');
  f.marke = M.metall; for (const s of [-1, 1]) f.rolle(0.018, 0.018, 1.5, '#b9c0c2', [s * 0.95, h + 0.75, -0.9], [0, 0, 0], 6).rolle(0.3, 0.3, 0.015, '#d9a93c', [s * 0.95, h + 1.5, -0.9], [0.2, 0, s * 0.15], 22); f.kugel(0.62, '#b8713a', [2, h + 0.62, -1.3], [1, 0.85, 1], [0, 0, 0], 20); f.marke = M.matt; f.rolle(0.62, 0.62, 0.04, '#efe9da', [2, h + 0.76, -1.3], [0, 0, 0], 26);
  // Mikrofon, dahinter ein Bettlaken als Vorhang, darüber die Lichterkette
  f.marke = M.metall; f.rolle(0.016, 0.016, 1.45, '#8d9599', [0, h + 0.72, 1.3], [0, 0, 0], 6).rolle(0.2, 0.2, 0.03, '#55595c', [0, h + 0.02, 1.3], [0, 0, 0], 16).kugel(0.05, '#33383b', [0, h + 1.5, 1.33], [1, 1.2, 1], [0, 0, 0], 12);
  for (const s of [-1, 1]) f.rolle(0.045, 0.045, 3.9, '#5f6d6a', [s * (b / 2 - 0.15), h + 1.95, -t / 2 + 0.2], [0, 0, 0], 8); f.rolle(0.045, 0.045, b, '#5f6d6a', [0, h + 3.9, -t / 2 + 0.2], [0, 0, T], 8);
  f.marke = M.stoff; for (let i = 0; i < 24; i++) f.rolle(0.19, 0.19, 3.5, ['#6a2f5e', '#7a3869'][i % 2]!, [-b / 2 + 0.45 + i * 0.353, h + 2.1, -t / 2 + 0.2 + (i % 2) * 0.08], [0, 0, 0], 8);
  f.marke = M.licht; for (let i = 0; i < 19; i++) { const q = i / 18; f.kugel(0.075, ['#ffd23f', '#ff6a5c', '#57e0ff'][i % 3]!, [-b / 2 + 0.2 + q * (b - 0.4), h + 3.86 - Math.sin(q * Math.PI * 3) ** 2 * 0.3, -t / 2 + 0.42], [1, 1.15, 1], [0, 0, 0], 10); }
}
/** Baut das Modell zu einer der neuen Dingarten; `false`, wenn es keine ist. */
export function neuDing(art: string, M: Marken, ton: number, b: number, t: number, h: number): { name: string; bau: (f: Form) => void } | null {
  if (art === 'wagon') return { name: `wagon${ton}`, bau: (f) => wagon(f, M, ton, b, t, h) };
  if (art === 'wartehaus') return { name: 'wartehaus', bau: (f) => wartehaus(f, M, b, t, h) };
  if (art === 'ballen') return { name: 'ballen', bau: (f) => ballen(f, M, b, t, h) };
  if (art === 'tor') return { name: 'tor', bau: (f) => tor(f, M, b, t, h) };
  if (art === 'buehne') return { name: 'buehne', bau: (f) => buehne(f, M, b, t, h) };
  // Sprungturm: Betonpfeiler mit Leiter, darauf die Plattform mit Geländer, vorn offen (−x, zum Wasser)
  if (art === 'turm' && ton === 2) return { name: 'turm5', bau: (f) => {
    f.marke = M.matt; f.kasten(0.3, h / 2 - 0.2, 0, b - 1.4, h - 0.4, t - 1, '#e4e2da').kasten(0, h - 0.2, 0, b, 0.4, t, '#e9e7df'); f.marke = M.lack; for (const s of [-1, 1]) f.kasten(0.3, h / 2 - 0.2, s * (t / 2 - 0.49), 0.6, h - 0.4, 0.03, '#2a7fae'); f.kasten(0, h + 0.008, 0, b - 0.2, 0.016, t - 0.2, '#3f93bd').kasten(-b / 2 - 0.012, h - 0.2, 0, 0.03, 0.4, t, '#d8432e');
    f.marke = M.metall; for (const s of [-1, 1]) { const zz = s * (t / 2 - 0.06); for (const y of [0.55, 1.05]) f.rolle(0.028, 0.028, 2.2, '#d5dcde', [b / 2 - 1.1, h + y, zz], [0, 0, T], 8); for (let i = 0; i <= 2; i++) f.rolle(0.026, 0.026, 1.08, '#d5dcde', [b / 2 - i * 1.08 - 0.03, h + 0.54, zz], [0, 0, 0], 8); }
  } };
  if (art === 'turm') return ton === 0 ? { name: `turmpfeiler${h}`, bau: (f) => {
    f.marke = M.matt; f.kasten(0, h / 2, 0, b, h, t, '#e4e2da'); f.kasten(0, 0.1, 0, b + 0.5, 0.2, t + 0.5, '#b9b5aa'); f.marke = M.lack; for (const s of [-1, 1]) f.kasten(0, h / 2, s * (t / 2 + 0.01), b * 0.34, h, 0.03, '#2a7fae');
    f.marke = M.metall; for (const s of [-0.26, 0.26]) f.rolle(0.028, 0.028, h + 1.2, '#cfd6d8', [b / 2 + 0.16, (h + 1.2) / 2, s], [0, 0, 0], 8); for (let y = 0.3; y < h + 0.3; y += 0.3) f.rolle(0.018, 0.018, 0.52, '#cfd6d8', [b / 2 + 0.16, y, 0], [T, 0, 0], 6);
  } } : { name: `turmplatte${b}`, bau: (f) => {
    f.marke = M.matt; f.kasten(0, h / 2, 0, b, h, t, '#e9e7df'); f.marke = M.lack; f.kasten(0, h + 0.008, 0, b - 0.2, 0.016, t - 0.2, '#3f93bd').kasten(-b / 2 + 0.3, h + 0.02, 0, 0.5, 0.01, t - 0.2, '#f4f2ea').kasten(-b / 2 - 0.012, h / 2, 0, 0.03, h, t, '#d8432e');
    f.marke = M.metall; const l = b - 2.1; for (const s of [-1, 1]) { const zz = s * (t / 2 - 0.06); for (const y of [0.55, 1.05]) f.rolle(0.028, 0.028, l, '#d5dcde', [b / 2 - l / 2, h + y, zz], [0, 0, T], 8); for (let i = 0; i <= 4; i++) f.rolle(0.026, 0.026, 1.08, '#d5dcde', [b / 2 - (l * i) / 4, h + 0.54, zz], [0, 0, 0], 8); }
    for (const s of [-1, 1]) f.rolle(0.026, 0.026, 0.8, '#d5dcde', [b / 2 - 0.03, h + 1.05, s * (t / 2 - 0.44)], [T, 0, 0], 8);
  } };
  if (art === 'steg') return { name: `steg${b.toFixed(1)}`, bau: (f) => {
    const n = Math.round(b / 0.2); f.marke = M.holz; for (let i = 0; i < n; i++) f.kasten(-b / 2 + (i + 0.5) * (b / n), h - 0.03, 0, b / n - 0.016, 0.06, t, ['#8d7352', '#97795a', '#7f684a'][(i * 7) % 3]!); for (const s of [-1, 1]) f.kasten(0, h - 0.14, s * (t / 2 - 0.16), b, 0.16, 0.12, '#6b5539');
    const m = Math.round(b / 2.6); for (let i = 0; i <= m; i++) for (const s of [-1, 1]) { const x = -b / 2 + 0.15 + (i * (b - 0.3)) / m; const hoch = x > b / 2 - 3 ? 0.75 : 0.06; f.marke = M.holz; f.rolle(0.085, 0.1, 2.4 + hoch, '#5a4730', [x, h + hoch - (2.4 + hoch) / 2, s * (t / 2 + 0.05)], [0, 0, 0], 9); if (hoch > 0.5) { f.marke = M.lack; f.rolle(0.09, 0.09, 0.05, '#f1ede2', [x, h + hoch, s * (t / 2 + 0.05)], [0, 0, 0], 9); } }
  } };
  if (art === 'netzstand') return { name: 'netzstand', bau: (f) => netzstand(f, M, b, h) };
  return null;
}
/** Blaulicht und Streifen für die Wagen vor der Wache; die Schrift setzt `ding3d`. */
export function streife(f: Form, M: Marken) {
  f.marke = M.matt; for (const s of [-1, 1]) f.kasten(-0.3, 0.7, s * 0.908, 3, 0.2, 0.012, '#1f55a8');
  f.kasten(1.5, 0.84, 0, 0.9, 0.012, 1.1, '#1f55a8');
  f.marke = M.metall; f.kasten(-0.3, 1.54, 0, 0.28, 0.06, 1.2, '#2a2e31'); f.marke = M.glas; for (const s of [-1, 1]) f.kasten(-0.3, 1.63, s * 0.4, 0.24, 0.13, 0.38, '#1f63e0');
}
const HAUS = (name: string, i = 0): Haus => HAEUSER.filter((h) => h.name === name)[i]!;
/** Fester Schmuck an den neuen Wahrzeichen. `an` arbeitet im Maß des Hauses (vorn = +z), `frei` in Weltkoordinaten. */
export function neuZierat(M: Marken, an: (h: Haus, bau: (f: Form) => void) => void, frei: (x: number, z: number, bau: (f: Form) => void) => void, saeule: (f: Form, x: number, z: number, y0: number, h: number, r: number, c?: string) => void, uhr: (f: Form, x: number, y: number, z: number, r: number, dreh: number) => void) {
  // Gleise und Bahnsteig, in Stücken, damit die Kamera ferne weglassen kann
  for (const [zz, ab, bis] of [[-713.5, -580, 100], [-727, -580, 100]] as const) for (let x = ab; x < bis; x += 34) frei(x, zz, (f) => {
    const y = grund(x + 17, zz);
    if (Math.abs(grund(x, zz) - y) > 0.6 || Math.abs(grund(x + 34, zz) - y) > 0.6) return;
    f.marke = M.stein; f.kasten(x + 17, y + 0.03, zz, 34, 0.1, 3.4, '#6f675c');
    f.marke = M.holz; for (let i = 0; i < 40; i++) f.kasten(x + 0.4 + i * 0.85, y + 0.09, zz, 0.24, 0.1, 2.4, '#4b3b2d');
    f.marke = M.metall; for (const s of [-1, 1]) f.kasten(x + 17, y + 0.2, zz + s * 0.74, 34, 0.14, 0.07, '#9a8f86');
  });
  const bf = HAUS('Hauptbahnhof', 1);
  an(bf, (f) => { const v = bf.t / 2; const y = bf.y0; for (let i = 0; i < 4; i++) saeule(f, -bf.b / 2 + 2 + i * ((bf.b - 4) / 3), v + 0.7, y + 0.2, 11, 0.55); f.marke = M.stein; f.kasten(0, y + 11.6, v + 0.6, bf.b, 0.8, 1.7, '#d8cbb0'); uhr(f, 0, y + 14, v + 0.05, 1.3, 0); });
  const at = HAUS('Atrium', 1);
  an(at, (f) => { const v = at.t / 2; const y = at.y0; f.marke = M.metall; f.kasten(0, y + 4.7, v + 1.5, at.b - 4, 0.22, 3.2, '#3a4144'); f.marke = M.licht; for (let i = 0; i < 9; i++) f.rolle(0.12, 0.12, 0.04, '#ffe2ac', [-at.b / 2 + 3.6 + i * ((at.b - 7.2) / 8), y + 4.57, v + 1.6], [0, 0, 0], 10); f.marke = M.stoff; for (const [i, c] of ['#c8463a', '#e0a83c', '#2f7d5b', '#3a6b98'].entries()) f.kasten([-13.4, -11.2, 11.2, 13.4][i]!, y + 11, v + 0.35, 1.5, 8.5, 0.05, c); });
  const sb = HAUS('Schloss Belvedere', 1);
  an(sb, (f) => {
    // Sechs hohe Säulen vor dem Mittelbau, Balkon und Freitreppe: sonst wäre es nur ein großes gelbes Haus.
    const v = sb.t / 2; const y = sb.y0;
    for (const x of [-6.9, -4.1, -1.35, 1.35, 4.1, 6.9]) saeule(f, x, v + 1, y + 0.55, 13.4, 0.42, '#efe7d4');
    f.marke = M.stein; f.kasten(0, y + 14.35, v + 0.8, 15.6, 0.85, 1.7, '#efe7d4').kasten(0, y + 14.9, v + 0.85, 16.1, 0.25, 2, '#f4ecda');
    f.marke = M.metall; f.kugel(0.6, '#d9a93c', [0, y + 16.6, v + 0.1], [1.6, 1, 0.35], [0, 0, 0], 14);
    f.marke = M.stein; f.kasten(0, y + 5.1, v + 0.8, 14.6, 0.25, 1.7, '#d9cdb4'); for (let i = 0; i < 31; i++) f.rolle(0.07, 0.09, 0.7, '#efe7d4', [-7.1 + i * 0.473, y + 5.55, v + 1.5], [0, 0, 0], 6); f.kasten(0, y + 5.95, v + 1.5, 14.6, 0.14, 0.26, '#efe7d4');
    for (let i = 0; i < 4; i++) f.kasten(0, y + 0.08 + i * 0.14, v + 1.8 - i * 0.35, 16.6 - i * 0.3, 0.14, 3.6 - i * 0.6, '#b7ab96');
  });
  const pz = HAUS('Polizei');
  an(pz, (f) => { const v = pz.t / 2; const y = pz.y0; f.marke = M.licht; for (const s of [-1, 1]) f.kasten(s * 1.9, y + 3.1, v + 0.3, 0.3, 0.5, 0.3, '#3f86ff'); f.marke = M.stein; for (let i = 0; i < 3; i++) f.kasten(0, y + 0.08 + i * 0.15, v + 0.9 - i * 0.3, 4.2 - i * 0.4, 0.15, 2 - i * 0.5, '#a79d8b'); });
  // Echte Türen, wo man hineinkann: Vorher war dort nur ein Fenster, und niemand kam auf die Idee.
  for (const [id, holz, rahmen] of [['saal', '#6a3f22', '#efe6d0'], ['goethe', '#4a5f48', '#efe6d0'], ['schloss', '#5c3820', '#e6ddca'], ['rathaus', '#5a3a24', '#cfc2a6'], ['garten', '#4f7048', '#f0e8d6'], ['schiller', '#3f6a62', '#efe6d0'], ['theater', '#5c3820', '#e6ddca'], ['gerber', '#d8482e', '#f2b430']] as const) {
    const t = HAUSTUEREN.find((q) => q.id === id)!.aussen; const [c, s] = [Math.cos(t.blick), Math.sin(t.blick)]; const y = grund(t.x, t.z); const weit = strahl(t.x, y + 1, t.z, c, 0, s, 6)?.weit ?? 1.5; const [wx, wz] = [t.x + c * weit, t.z + s * weit]; const auf = id === 'theater' ? 0.9 : 0;
    frei(wx - c, wz - s, (f) => {
      const [dreh, vor] = [-Math.atan2(s, c) + Math.PI / 2, 0.1]; const teil = (u: number, v: number, w: number, b: number, h: number, d: number, farbe: string) => f.kasten(wx - c * (w + vor) - s * u, y + auf + v, wz - s * (w + vor) + c * u, b, h, d, farbe, dreh);
      f.marke = M.stein; teil(0, 1.42, 0.02, 2.7, 2.84, 0.16, rahmen); teil(0, 2.92, 0.1, 3, 0.16, 0.36, rahmen); teil(0, 0.06, 0.3, 2.9, 0.12, 0.7, '#a79d8b');
      f.marke = M.holz; for (const u of [-1, 1]) { teil(u * 0.54, 1.2, 0.12, 1.04, 2.3, 0.08, holz); for (const v of [0.62, 1.66]) teil(u * 0.54, v, 0.17, 0.74, v > 1 ? 1 : 0.72, 0.04, holz); }
      f.marke = M.glas; teil(0, 2.52, 0.11, 2.1, 0.26, 0.05, '#7f9fae'); f.marke = M.metall; for (const u of [-1, 1]) teil(u * 0.12, 1.14, 0.22, 0.05, 0.26, 0.07, '#d9a93c');
    });
  }
  // Langer Jakob: gelber Eingang mit Vordach, oben am Dachhäuschen die rote Tür. Durch beide kommt man hinein.
  frei(56, -276, (f) => {
    const [x, y, z] = [56, grund(56, -276), -277]; f.marke = M.stein; f.kasten(x, y + 1.45, z + 0.06, 3.3, 2.9, 0.16, '#f2b430'); f.marke = M.glas; for (const s of [-1, 1]) f.kasten(x + s * 0.62, y + 1.2, z + 0.16, 1.14, 2.3, 0.05, '#7fb0c8');
    f.marke = M.metall; for (const s of [-1.26, 0, 1.26]) f.kasten(x + s, y + 1.2, z + 0.2, 0.08, 2.4, 0.08, '#e8ecee'); for (const s of [-0.16, 0.16]) f.kasten(x + s, y + 1.1, z + 0.26, 0.04, 0.6, 0.05, '#d8dee2'); f.kasten(x, y + 2.42, z + 0.2, 2.6, 0.08, 0.08, '#e8ecee');
    f.kasten(x, y + 2.68, z + 0.75, 3.7, 0.14, 1.5, '#e8703a'); f.marke = M.licht; f.kasten(x, y + 2.59, z + 0.75, 2.6, 0.04, 0.3, '#ffe2ac'); f.marke = M.stein; f.kasten(x, y + 0.03, z + 0.8, 3.5, 0.08, 1.6, '#a9a7a0');
  });
  frei(52.6, -284, (f) => {
    const [x, y, z] = [52.5, 43.9, -284]; f.marke = M.metall; f.kasten(x + 0.05, y + 1.15, z, 0.12, 2.3, 1.36, '#5a6068'); f.kasten(x + 0.11, y + 1.1, z, 0.06, 2.12, 1.08, '#d8482e'); f.kasten(x + 0.17, y + 1.05, z + 0.38, 0.06, 0.1, 0.22, '#d8dee2'); f.marke = M.glas; f.kasten(x + 0.15, y + 1.65, z, 0.02, 0.5, 0.5, '#7fb0c8');
    f.marke = M.metall; f.kasten(x + 0.4, y + 2.5, z, 0.8, 0.08, 1.8, '#5a6068'); f.marke = M.licht; f.kasten(x + 0.12, y + 2.72, z, 0.14, 0.24, 0.5, '#ffe2ac');
  });
  // Bolzplatz: weiße Linien auf dem Hof, der Mittelkreis ist nicht ganz rund. Den haben Kinder gemalt.
  frei(BOLZPLATZ.x, BOLZPLATZ.z, (f) => {
    const { x, z, b, t } = BOLZPLATZ; const y = grund(x, z) + 0.022; const w = '#e9e6da'; f.marke = M.matt;
    for (const s of [-1, 1]) { f.kasten(x, y, z + (s * t) / 2, b, 0.02, 0.1, w).kasten(x + (s * b) / 2, y, z, 0.1, 0.02, t, w).kasten(x + s * (b / 2 - 3.4), y, z, 0.1, 0.02, 7.6, w); for (const q of [-1, 1]) f.kasten(x + s * (b / 2 - 1.7), y, z + q * 3.8, 3.4, 0.02, 0.1, w); }
    f.kasten(x, y, z, 0.1, 0.02, t, w); for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; const r = 2.4 + Math.sin(a * 3) * 0.07; f.kasten(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.1, 0.02, 0.54, w, -a); }
  });
  // Schwanseebad: heller Beckenrand, Bahnleinen, Leitern
  const bad = TEICHE.find((q) => q.name === 'Schwanseebad')!;
  frei(bad.x, bad.z, (f) => {
    const y = grund(bad.x, bad.z - bad.t / 2 - 2); const [b, t] = [bad.b, bad.t];
    f.marke = M.stein; for (const s of [-1, 1]) f.kasten(bad.x, y + 0.03, bad.z + s * (t / 2 + 0.55), b + 2.4, 0.12, 1.3, '#dcd6c6').kasten(bad.x + s * (b / 2 + 0.55), y + 0.03, bad.z, 1.3, 0.12, t, '#dcd6c6');
    for (let i = 1; i < 6; i++) for (let k = 0; k < 24; k++) { f.marke = M.matt; f.kasten(bad.x - b / 2 + (k + 0.5) * (b / 40), bad.y + 0.04, bad.z - t / 2 + (i * t) / 6, b / 40 - 0.12, 0.12, 0.12, Math.floor(k / 3) % 2 ? '#f2efe6' : '#c8372c'); }
    f.marke = M.metall; for (const s of [-1, 1]) for (const q of [-1, 1]) for (const d of [-0.28, 0.28]) f.rein(new THREE.TorusGeometry(0.42, 0.025, 6, 14, Math.PI).rotateY(T), '#c9cfd1', [bad.x + s * (b / 2 - 4) + d, y + 0.1, bad.z + q * (t / 2 + 0.2)]);
    f.marke = M.lack; for (let i = 0; i < 6; i++) f.kasten(bad.x - b / 2 - 0.5, y + 0.4, bad.z - t / 2 + ((i + 0.5) * t) / 6, 0.7, 0.62, 0.7, '#2f7fa8');
  });
}
