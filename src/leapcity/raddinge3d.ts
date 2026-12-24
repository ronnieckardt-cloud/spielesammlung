import * as THREE from 'three';
import type { Ding } from './dinge';
import { Form, ton } from './form3d';
import { HALB, PARCOURSBAU, bahnOrt } from './parkour';
import { LINIENBAU, SEKTIONSBAU, aufzug, linienhaus } from './radbau';
import { dachHoehe, grund } from './stadt';

/** Wie die Hindernisse fürs Trial-Rad aussehen: Baustelle, Hafen, Werkstatt. Die Maße kommen aus dem Ding: Was man sieht, trägt. */
type Marken = { matt: number; metall: number; stoff: number; stein: number; gruen: number; holz: number; lack: number };
const T = Math.PI / 2;
const BRETT = ['#b98d5a', '#a97e4c', '#c39a67', '#9c7343'];
const ROHR = '#b3b9bd';

function eine(f: Form, M: Marken, y: number, b: number, t: number, z: () => number) {
  f.marke = M.holz;
  const dx = (z() - 0.5) * 0.06;
  for (let i = 0; i < 5; i++) f.kasten(dx, y + 0.139, -t / 2 + 0.1 + i * ((t - 0.2) / 4), b, 0.022, i % 2 ? 0.1 : 0.145, BRETT[Math.floor(z() * 4)]!);
  for (const x of [-1, 0, 1]) { f.kasten(dx + x * (b / 2 - 0.075), y + 0.117, 0, 0.14, 0.022, t, '#8f6a3d'); for (const q of [-1, 0, 1]) f.kasten(dx + x * (b / 2 - 0.075), y + 0.062, q * (t / 2 - 0.07), 0.14, 0.09, 0.12, '#7d5b34'); }
  for (const q of [-1, 0, 1]) f.kasten(dx, y + 0.009, q * (t / 2 - 0.07), b, 0.018, 0.1, '#8f6a3d');
}
/** Gerüstbock: vier Stiele, Streben und ein Boden aus Bohlen. */
function geruest(f: Form, M: Marken, b: number, t: number, h: number, z: () => number, farbe: string) {
  const [x, q] = [b / 2 - 0.1, t / 2 - 0.1];
  f.marke = M.metall;
  for (const a of [-1, 1]) for (const c of [-1, 1]) f.rolle(0.035, 0.035, h - 0.1, ROHR, [a * x, (h - 0.1) / 2, c * q], [0, 0, 0], 8).rolle(0.07, 0.09, 0.03, '#8b9196', [a * x, 0.015, c * q], [0, 0, 0], 8);
  const lagen = Math.max(1, Math.round(h / 1.1));
  for (let i = 1; i <= lagen; i++) { const y = (i * (h - 0.16)) / lagen; for (const c of [-1, 1]) f.rolle(0.026, 0.026, b - 0.2, ROHR, [0, y, c * q], [0, 0, T], 7).rolle(0.026, 0.026, t - 0.2, ROHR, [c * x, y, 0], [T, 0, 0], 7); }
  for (let i = 0; i < lagen; i++) { const [y0, y1] = [(i * (h - 0.16)) / lagen, ((i + 1) * (h - 0.16)) / lagen]; const l = Math.hypot(b - 0.2, y1 - y0); for (const c of [-1, 1]) f.rolle(0.02, 0.02, l, '#e0752a', [0, (y0 + y1) / 2, c * (q + 0.03)], [0, 0, (i % 2 ? -1 : 1) * Math.atan2(b - 0.2, y1 - y0)], 6); }
  f.marke = M.holz;
  const n = Math.max(5, Math.round(t / 0.24));
  for (let i = 0; i < n; i++) f.kasten((z() - 0.5) * 0.05, h - 0.03, -t / 2 + (i + 0.5) * (t / n), b, 0.06, t / n - 0.016, BRETT[Math.floor(z() * 4)]!);
  // Bordbretter in der Farbe der Sektion
  f.marke = M.lack;
  for (const c of [-1, 1]) f.kasten(0, h - 0.09, c * (t / 2 + 0.012), b + 0.05, 0.16, 0.025, farbe).kasten(c * (b / 2 + 0.012), h - 0.09, 0, 0.025, 0.16, t, farbe);
}
const FARBEN = ['#e2622b', '#2b7f97', '#e0b32d', '#3f7d4c', '#b43a4b'];

/** Zeichnet das Hindernis in seine eigenen Achsen; `false` heißt: gibt es hier nicht. */
export function radDing(d: Ding, M: Marken & { einzel: number }): { name: string; bau: (f: Form, z: () => number) => void; farbe?: string } | null {
  const [b, t, h] = [d.b, d.t, d.y1 - d.y0];
  const farbe = FARBEN[d.ton % 5]!;
  switch (d.art) {
    case 'pfosten': return null;
    // Parcours: Beton mit bemalten Kanten. Die Farbe folgt der Höhe, die Form sagt, was zu tun ist: Kante heißt hinüber, Ring heißt landen.
    case 'block': { const hoch = h - 0.4; const f1 = d.ton ? '#e0b32d' : hoch < 0.9 ? '#3f9d6a' : hoch < 1.7 ? '#e2622b' : '#2b7f97'; return { name: `pblock${b}${t}${h.toFixed(2)}${d.ton}`, bau: (f, z) => {
      f.marke = M.stein; f.kasten(0, (h - 0.03) / 2, 0, b - 0.05, h - 0.03, t - 0.05, '#c4beb1');
      // Schalungsfugen und Ankerlöcher wie bei echtem Sichtbeton
      f.marke = M.matt; const n = Math.max(2, Math.round(b / 1.5)); for (const s of [-1, 1]) { for (let i = 1; i < n; i++) f.kasten(-b / 2 + (i * b) / n, h / 2 + 0.1, s * (t / 2 - 0.022), 0.014, h - 0.3, 0.004, '#8e8a80'); if (hoch > 0.9) for (let i = 0; i < n; i++) for (const y of [0.28, 0.72]) f.rolle(0.022, 0.022, 0.006, '#6f6b62', [-b / 2 + ((i + 0.5) * b) / n, 0.4 + hoch * y, s * (t / 2 - 0.021)], [T, 0, 0], 8); }
      f.marke = M.lack;
      for (const s of [-1, 1]) f.kasten(0, h - 0.075, s * (t / 2 - 0.012), b, 0.15, 0.03, f1).kasten(s * (b / 2 - 0.012), h - 0.075, 0, 0.03, 0.15, t, f1);
      // Schräge Streifen, aufgesprüht
      if (!d.ton && hoch > 0.6) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.rein(new THREE.BoxGeometry(0.14 - i * 0.03, Math.min(1.5, hoch) * 0.62, 0.005), i === 1 ? '#f4f0e4' : f1, [s * (b * 0.3 - i * 0.3), 0.4 + Math.min(1.5, hoch) * 0.42, s * (t / 2 - 0.021)], [0, 0, -0.42]);
      f.marke = M.stoff; f.kasten(0, h - 0.012, 0, b - 0.03, 0.024, t - 0.03, d.ton ? '#33383c' : '#5d6163');
      if (d.ton) { f.marke = M.lack; const e = Math.min(b, t) * 0.3; f.rein(new THREE.RingGeometry(e - 0.07, e, 36).rotateX(-T), '#f4f0e4', [0, h + 0.003, 0]).rein(new THREE.CircleGeometry(0.09, 18).rotateX(-T), '#f4f0e4', [0, h + 0.003, 0]); for (const s of [-1, 1]) f.kasten(0, h + 0.001, s * (t / 2 - 0.1), b - 0.2, 0.006, 0.05, f1); }
      void z;
    } }; }
    case 'palette': return { name: `palette${h.toFixed(2)}${t}${d.ton}`, bau: (f, z) => { const n = Math.max(1, Math.round(h / 0.15)); for (let i = 0; i < n; i++) eine(f, M, (i * h) / n, b, t, z); } };
    case 'kiste': if (d.haus !== -2) return null; return { name: `kistenturm${h}${d.ton % 2}`, bau: (f, z) => { const n = Math.max(1, Math.round(h)); for (let k = 0; k < n; k++) { const [y0, e] = [(k * h) / n, h / n]; const v = 1 - k * 0.012; f.marke = M.holz; f.kasten(0, y0 + e / 2, 0, b - 0.1, e - 0.06, t - 0.1, '#6e4a2b'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = y0 + 0.1 + i * ((e - 0.2) / 4); f.kasten(0, y, s * (t / 2 - 0.03), b * v, 0.17, 0.035, BRETT[Math.floor(z() * 4)]!).kasten(s * (b / 2 - 0.03), y, 0, 0.035, 0.17, t * v, BRETT[Math.floor(z() * 4)]!); } for (let i = 0; i < 5; i++) f.kasten(-b / 2 + 0.11 + i * 0.22, y0 + e - 0.02, 0, 0.2, 0.04, t, BRETT[Math.floor(z() * 4)]!); f.marke = M.metall; for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.kasten(sx * (b / 2 - 0.05), y0 + e / 2, sz * (t / 2 + 0.004), 0.12, e - 0.02, 0.012, '#6b7176'); } } };
    case 'mauer': if (d.haus !== -2) return null; return { name: `trialmauer${b}${h}`, bau: (f, z) => { f.marke = M.stein; const [nx, ny] = [Math.round(b / 0.5), Math.max(1, Math.round(h / 0.28))]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const w = b / nx; f.rein(new THREE.BoxGeometry(w * 0.97, (h / ny) * 0.96, t * (0.88 + z() * 0.12)), ton('#a99b83', 0.8 + z() * 0.35), [-b / 2 + (i + 0.5 + (j % 2 && i < nx - 1 ? 0.25 : 0)) * w, ((j + 0.5) * h) / ny, 0], [0, (z() - 0.5) * 0.04, 0]); } f.marke = M.gruen; for (let i = 0; i < 4; i++) f.rein(new THREE.IcosahedronGeometry(0.16 + z() * 0.1, 1), '#4f7434', [(z() - 0.5) * b, h * 0.5 * z(), (z() < 0.5 ? -1 : 1) * t * 0.5], [0, 0, 0], [1.3, 1, 0.5]); } };
    case 'container': return { name: `container${b}`, farbe: ['#b2452c', '#2f6f8f', '#3f7f5f', '#c98f2e', '#5a5f8a'][d.ton % 5]!, bau: (f) => {
      f.marke = M.einzel + M.lack; f.kasten(0, h / 2, 0, b - 0.12, h - 0.14, t - 0.14, '#d9d9d9');
      const n = Math.round(b / 0.28); for (let i = 0; i < n; i++) for (const s of [-1, 1]) f.kasten(-b / 2 + 0.2 + (i + 0.5) * ((b - 0.4) / n), h / 2, s * (t / 2 - 0.05), 0.14, h - 0.3, 0.06, '#ffffff');
      for (let i = 0; i < 8; i++) f.kasten(-b / 2 + 0.06, h / 2, -t / 2 + 0.25 + i * ((t - 0.5) / 7), 0.06, h - 0.3, 0.13, '#ffffff');
      for (const s of [-1, 1]) { f.kasten(0, 0.09, s * (t / 2 - 0.05), b, 0.18, 0.1, '#e6e6e6').kasten(0, h - 0.06, s * (t / 2 - 0.05), b, 0.12, 0.1, '#e6e6e6'); for (const x of [-1, 1]) f.kasten(x * (b / 2 - 0.07), h / 2, s * (t / 2 - 0.07), 0.14, h, 0.14, '#e6e6e6'); f.kasten(s * (b / 2 - 0.05), h - 0.06, 0, 0.1, 0.12, t, '#e6e6e6').kasten(s * (b / 2 - 0.05), 0.09, 0, 0.1, 0.18, t, '#e6e6e6'); }
      f.kasten(0, h - 0.02, 0, b - 0.1, 0.04, t - 0.1, '#cfcfcf');
      f.marke = M.metall; for (const q of [-0.78, -0.3, 0.3, 0.78]) { f.rolle(0.022, 0.022, h - 0.3, '#c9ced2', [b / 2 + 0.03, h / 2, q * (t / 2.4)], [0, 0, 0], 7); f.kasten(b / 2 + 0.06, h * 0.42, q * (t / 2.4) + 0.1, 0.03, 0.04, 0.26, '#c9ced2'); }
      // Griffige Matte: Hier darf man hinauf.
      f.marke = M.matt; f.kasten(0, h - 0.004, 0, b - 0.5, 0.012, t - 0.7, '#3a3d40');
    } };
    case 'trommel': return { name: `trommel${h}`, bau: (f, z) => { const n = Math.max(1, Math.round(h)); for (let k = 0; k < n; k++) { const [y0, e] = [(k * h) / n, h / n]; f.marke = M.holz; for (const y of [y0 + 0.05, y0 + e - 0.05]) { f.rolle(b / 2, b / 2, 0.1, '#a87d4a', [0, y, 0], [0, 0, 0], 26); for (let i = 0; i < 7; i++) { const x = -b / 2 + 0.11 + i * 0.213; const l = Math.sqrt(Math.max(0.01, (b / 2 - 0.02) ** 2 - x * x)) * 2; f.kasten(x, y + (y > y0 + e / 2 ? 0.048 : -0.045), 0, 0.2, 0.008, l, BRETT[Math.floor(z() * 4)]!); } } f.marke = M.matt; f.rolle(0.46, 0.46, e - 0.2, k % 2 ? '#c4501f' : '#2a2d30', [0, y0 + e / 2, 0], [0, 0, 0], 20); for (let i = 0; i < 7; i++) f.rein(new THREE.TorusGeometry(0.47, 0.045, 6, 22).rotateX(T), k % 2 ? '#d9622a' : '#34383c', [0, y0 + 0.17 + i * ((e - 0.34) / 6), 0]); f.marke = M.metall; for (let i = 0; i < 6; i++) f.rolle(0.028, 0.028, 0.02, '#7b8186', [Math.cos(i * 1.047) * 0.34, y0 + e - 0.002, Math.sin(i * 1.047) * 0.34], [0, 0, 0], 6); } } };
    case 'reifen': return { name: `reifen${h}`, bau: (f, z) => { const n = Math.max(2, Math.round(h / 0.25)); const e = h / n; f.marke = M.matt; for (let i = 0; i < n; i++) { const c = ['#1f2123', '#232628', '#c9c6bd', '#1c1e20', '#b23a2a'][Math.floor(z() * 5)]!; f.rein(new THREE.TorusGeometry(b / 2 - e * 0.62, e * 0.62, 9, 24).rotateX(T).scale(1, 0.82, 1), c, [(z() - 0.5) * 0.05, (i + 0.5) * e, (z() - 0.5) * 0.05]); } f.marke = M.holz; f.rolle(b / 2 - 0.17, b / 2 - 0.17, 0.03, '#b08655', [0, h - 0.014, 0], [0, 0, 0], 20); f.marke = M.lack; f.rein(new THREE.TorusGeometry(b / 2 - 0.2, 0.016, 5, 24).rotateX(T), '#e2622b', [0, h - 0.004, 0]); } };
    case 'stein': return { name: `stein${b.toFixed(1)}${t.toFixed(1)}${h}${d.ton}`, bau: (f, z) => {
      const g = new THREE.IcosahedronGeometry(1, 4); const p = g.attributes['position']!; const [a, c, e] = [z() * 9, z() * 9, z() * 9];
      for (let i = 0; i < p.count; i++) { let [x, y, q] = [p.getX(i), p.getY(i), p.getZ(i)]; const n = 1 + 0.1 * Math.sin(x * 3.1 + a) * Math.cos(q * 2.7 + c) + 0.07 * Math.sin(y * 5 + e + x * 2) + 0.03 * Math.sin(x * 11 + a) * Math.sin(q * 12 + c); const m = Math.max(Math.abs(x), Math.abs(q)); x *= n * (1 + 0.16 * (1 - m)); q *= n * (1 + 0.16 * (1 - m)); y = Math.min(0.72, y * n * 1.02); p.setXYZ(i, x * (b / 2) * 1.06, (y + 0.72) * (h / 1.44) - (y < -0.6 ? 0.12 : 0), q * (t / 2) * 1.06); }
      g.computeVertexNormals(); f.marke = M.stein; f.rein(g, ['#a59a86', '#978f80', '#b0a48c'][d.ton % 3]!);
      f.marke = M.gruen; for (let i = 0; i < 5; i++) { const w = z() * 6.28; f.rein(new THREE.IcosahedronGeometry(0.1 + z() * 0.09, 1), '#587a35', [Math.cos(w) * b * 0.5, 0.05, Math.sin(w) * t * 0.5], [0, 0, 0], [1.4, 0.7, 1.4]); }
    } };
    case 'rohr': return { name: `rohr${b}${h}`, bau: (f) => { const n = Math.max(1, Math.round(h / 1.5)); const r = 0.75; for (let k = 0; k < n; k++) { const y = r + k * 1.5; f.marke = M.stein; f.rein(new THREE.LatheGeometry([[r - 0.12, -b / 2], [r, -b / 2], [r, b / 2 - 0.25], [r + 0.0, b / 2 - 0.2], [r, b / 2], [r - 0.12, b / 2], [r - 0.12, -b / 2]].map(([x, yy]) => new THREE.Vector2(x!, yy!)), 26).rotateZ(T), '#b4b0a6', [0, y, 0]); f.marke = M.lack; for (const s of [-1, 1]) f.rein(new THREE.TorusGeometry(r - 0.02, 0.028, 5, 26).rotateY(T), '#e2622b', [s * (b / 2 - 0.3), y, 0]); f.marke = M.holz; for (const s of [-1, 1]) for (const q of [-1, 1]) f.rein(new THREE.BoxGeometry(0.16, 0.2, 0.34), '#8f6a3d', [s * (b / 2 - 0.5), y - r + 0.09, q * 0.42], [q * 0.35, 0, 0]); } if (n > 1) { f.marke = M.metall; for (const s of [-1, 1]) for (const q of [-1, 1]) f.kasten(s * (b / 2 - 0.12), h * 0.45, q * (r + 0.06), 0.09, h * 0.9, 0.09, '#d08a2a'); } } };
    case 'balken': return d.ton === 1 || d.ton === 2 ? { name: `dachsteg${d.x.toFixed(1)}${d.z.toFixed(1)}`, bau: (f, z) => {
      const brett = d.ton === 2;
      f.marke = M.holz; const n = brett ? 7 : 4; for (let i = 0; i < n; i++) f.kasten(0, h - 0.025, -t / 2 + (i + 0.5) * (t / n), b, 0.05, t / n - 0.014, BRETT[Math.floor(z() * 4)]!);
      for (const s of [-1, 1]) f.kasten(0, h - 0.11, s * (t / 2 - 0.1), b, 0.12, 0.07, '#8f6a3d');
      f.marke = M.lack; for (const s of [-1, 1]) f.kasten(0, h - 0.03, s * (t / 2 + 0.01), b, 0.055, 0.02, brett ? '#e2622b' : '#e0b32d');
      // Böcke bis hinunter auf die Ziegel
      f.marke = M.metall; const st = Math.max(2, Math.round(b / 1.7)); for (let i = 0; i <= st; i++) for (const s of [-1, 1]) { const [lx, lz] = [-b / 2 + 0.2 + (i * (b - 0.4)) / st, s * (t / 2 - 0.12)]; const [wx, wz] = [d.x + lx * d.c - lz * d.s, d.z + lx * d.s + lz * d.c]; const hs = linienhausBei(wx, wz); if (hs === null) continue; const l = d.y0 + h - 0.16 - hs; if (l > 0.05 && l < 9) f.rolle(0.028, 0.028, l, ROHR, [lx, h - 0.16 - l / 2, lz], [0, 0, 0], 6); }
      if (brett) { f.marke = M.lack; for (let i = 0; i < 6; i++) f.kasten(b / 2 - 0.18, h + 0.003, -t / 2 + (i + 0.5) * (t / 6), 0.36, 0.008, t / 6, i % 2 ? '#1f2327' : '#f0c02e'); }
    } } : { name: `schwebebalken${b}${t}${(d.y0 - grund(d.x, d.z)).toFixed(2)}`, bau: (f, z) => {
      const tief = d.y0 - grund(d.x, d.z);
      f.marke = M.holz; f.kasten(0, h / 2, 0, b, h, t, '#b08655'); for (let i = 0; i < 3; i++) f.kasten(0, h + 0.002, -t / 2 + (i + 0.5) * (t / 3), b - 0.02, 0.008, t / 3 - 0.012, BRETT[Math.floor(z() * 4)]!);
      f.marke = M.lack; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.kasten(s * (b / 2 - 0.06 - i * 0.12), h / 2, 0, 0.06, h + 0.012, t + 0.012, i % 2 ? '#f3efe4' : '#e2622b');
      f.marke = M.metall; for (const s of [-1, 1]) for (const q of [-1, 1]) { const l = Math.hypot(tief, 0.3); f.rolle(0.035, 0.035, l, ROHR, [s * (b / 2 - 0.5), -tief / 2, q * (t / 2 + 0.05)], [q * -Math.atan2(0.3, tief), 0, 0], 7); f.rolle(0.026, 0.026, t + 0.3, ROHR, [s * (b / 2 - 0.5), -tief * 0.55, 0], [T, 0, 0], 6); }
    } };
    case 'podest': return d.ton === 3 && Math.abs(t - 2.2) < 0.01 ? { name: `tisch${b}${h}`, bau: (f, z) => { rampenholz(f, M, b, t, h, 0, z); } } : h < 1.35 ? { name: `buehne${b}${t}${h}${d.ton}`, bau: (f, z) => { f.marke = M.holz; const n = Math.max(6, Math.round(b / 0.24)); f.kasten(0, h / 2 - 0.03, 0, b - 0.1, h - 0.06, t - 0.1, '#5e4227'); for (let i = 0; i < n; i++) { const x = -b / 2 + (i + 0.5) * (b / n); for (const s of [-1, 1]) f.kasten(x, h / 2 - 0.02, s * (t / 2 - 0.025), b / n - 0.014, h - 0.05, 0.035, BRETT[Math.floor(z() * 4)]!); f.kasten(x, h - 0.025, 0, b / n - 0.014, 0.05, t, BRETT[Math.floor(z() * 4)]!); } const m = Math.round(t / 0.24); for (let i = 0; i < m; i++) for (const s of [-1, 1]) f.kasten(s * (b / 2 - 0.025), h / 2 - 0.02, -t / 2 + (i + 0.5) * (t / m), 0.035, h - 0.05, t / m - 0.014, BRETT[Math.floor(z() * 4)]!); f.marke = M.lack; for (const s of [-1, 1]) f.kasten(0, h - 0.1, s * (t / 2 + 0.008), b + 0.03, 0.12, 0.02, farbe).kasten(s * (b / 2 + 0.008), h - 0.1, 0, 0.02, 0.12, t + 0.03, farbe); } } : { name: `geruest${b}${t}${h}${d.ton}`, bau: (f, z) => geruest(f, M, b, t, h, z, farbe) };
    case 'rampe': return { name: `rampe${b.toFixed(1)}${h}`, bau: (f, z) => { rampenholz(f, M, b, t, h, h / b, z); } };
    case 'kissen': return { name: `kissen${b}${t}${h}`, bau: (f) => {
      const N = 30; const pos: number[] = []; const farb: string[] = []; void farb;
      // Oben neun pralle Felder, an den Seiten Wülste
      const g = new THREE.PlaneGeometry(b, t, N, N).rotateX(-T); const p = g.attributes['position']!; void pos;
      for (let i = 0; i < p.count; i++) { const [x, q] = [p.getX(i), p.getZ(i)]; const w = (a: number, l: number) => Math.abs(Math.sin(((a / l + 0.5) * 3) * Math.PI)); const rand = Math.min(1, Math.min(b / 2 - Math.abs(x), t / 2 - Math.abs(q)) / 0.9); p.setY(i, h - 0.24 + 0.24 * Math.sqrt(w(x, b) * w(q, t)) - 0.3 * (1 - Math.sqrt(Math.max(0, 1 - (1 - rand) ** 2)))); }
      g.computeVertexNormals(); f.marke = M.stoff; f.rein(g, '#2b6fae');
      for (const [l, dreh, weg] of [[b, 0, t], [b, Math.PI, t], [t, T, b], [t, -T, b]] as const) for (let i = 0; i < 3; i++) f.rein(new THREE.CapsuleGeometry(h / 6 + 0.03, l - h / 3, 5, 12).rotateZ(T), i === 1 ? '#f0c02e' : '#2b6fae', [Math.sin(dreh) * (weg / 2 - 0.12), h / 6 + (i * (h - 0.3)) / 3, Math.cos(dreh) * (weg / 2 - 0.12)], [0, dreh, 0]);
      f.marke = M.lack; for (const w of [0.785, -0.785]) f.rein(new THREE.BoxGeometry(2.6, 0.02, 0.42), '#f4f1e6', [0, h - 0.02, 0], [0, w, 0]);
      f.marke = M.matt; f.kasten(b / 2 + 0.6, 0.3, t / 4, 0.7, 0.6, 0.5, '#e2622b').rolle(0.13, 0.13, 0.5, '#33383d', [b / 2 + 0.2, 0.3, t / 4], [0, 0, T], 12);
    } };
    default: return null;
  }
}
/** Sperrholzkeil auf Balken: steigt mit +x an; `k` = 0 ist ein flacher Tisch. */
function rampenholz(f: Form, M: Marken, b: number, t: number, h: number, k: number, z: () => number) {
  const l = Math.hypot(b, k * b); const w = Math.atan2(k * b, b); const y = (x: number) => (k ? k * (x + b / 2) : h);
  f.marke = M.holz;
  const n = Math.round(l / 0.24); for (let i = 0; i < n; i++) { const x = -b / 2 + ((i + 0.5) / n) * b; f.rein(new THREE.BoxGeometry(l / n - 0.012, 0.05, t), BRETT[Math.floor(z() * 4)]!, [x + Math.sin(w) * 0.025, y(x) - 0.025 * Math.cos(w), 0], [0, 0, w]); }
  for (const s of [-1, 1]) { const sh = new THREE.Shape(k ? [new THREE.Vector2(-b / 2, 0), new THREE.Vector2(b / 2, 0), new THREE.Vector2(b / 2, h - 0.05)] : [new THREE.Vector2(-b / 2, 0), new THREE.Vector2(b / 2, 0), new THREE.Vector2(b / 2, h - 0.05), new THREE.Vector2(-b / 2, h - 0.05)]); f.rein(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }).translate(0, 0, s > 0 ? t / 2 - 0.05 : -t / 2 + 0.01), '#a47a49'); }
  if (k) for (let i = 0; i < 5; i++) f.kasten(b / 2 - 0.02, 0.1 + i * ((h - 0.2) / 4), 0, 0.03, 0.18, t - 0.06, BRETT[i % 4]!);
  f.marke = M.lack;
  if (k) { for (let i = 0; i < 8; i++) f.rein(new THREE.BoxGeometry(0.2, 0.008, t / 8), i % 2 ? '#1f2327' : '#f0c02e', [b / 2 - 0.12, y(b / 2 - 0.12) + 0.006, -t / 2 + (i + 0.5) * (t / 8)], [0, 0, w]); f.rein(new THREE.BoxGeometry(0.34, 0.012, t), '#8d9499', [-b / 2 + 0.14, y(-b / 2 + 0.14) + 0.006, 0], [0, 0, w]); }
  for (const s of [-1, 1]) f.rein(new THREE.BoxGeometry(l, 0.06, 0.022), '#e2622b', [0, k ? h / 2 - 0.03 : h - 0.03, s * (t / 2 + 0.012)], [0, 0, w]);
}
const linienhausBei = (x: number, z: number): number | null => { let beste: number | null = null; for (const l of LINIENBAU) for (const nr of l.haeuser) { const h = linienhaus(nr); const [dx, dz] = [x - h.x, z - h.z]; const [u, v] = [dx * h.c + dz * h.s, -dx * h.s + dz * h.c]; if (Math.abs(u) <= h.b / 2 + 0.05 && Math.abs(v) <= h.t / 2 + 0.3) beste = Math.max(beste ?? -9, dachHoehe(h, u, v)); } return beste; };

/** Startfahnen der Sektionen und die Bauaufzüge der Dachlinien. */
export function radZierat(M: Marken & { licht: number }, stempeln: (x: number, z: number, f: Form, m: THREE.Matrix4) => void) {
  const lage = (x: number, y: number, z: number, w: number) => new THREE.Matrix4().makeRotationY(-w).setPosition(x, y, z);
  const fahne = (f: Form, x: number, q: number, farbe: string) => {
    f.marke = M.metall; f.rolle(0.022, 0.03, 3.4, '#2c3130', [x, 1.7, q], [0, 0, 0], 7).rolle(0.24, 0.28, 0.07, '#2c3130', [x, 0.035, q], [0, 0, 0], 12);
    const s = new THREE.Shape(); s.moveTo(0, 0.6); s.lineTo(0, 3.36); s.quadraticCurveTo(0.62, 3.5, 0.72, 2.7); s.quadraticCurveTo(0.7, 1.4, 0.34, 0.6); s.lineTo(0, 0.6);
    f.marke = M.stoff; f.rein(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 8 }), farbe, [x + 0.02, 0, q]);
    f.marke = M.lack; f.rein(new THREE.CircleGeometry(0.2, 18), '#f7f1e2', [x + 0.33, 2.5, q + 0.02]).rein(new THREE.CircleGeometry(0.2, 18), '#f7f1e2', [x + 0.33, 2.5, q - 0.006], [0, Math.PI, 0]).rein(new THREE.TorusGeometry(0.11, 0.022, 5, 18), '#1f2327', [x + 0.33, 2.5, q + 0.006]);
  };
  SEKTIONSBAU.forEach((s, i) => { const [c, q] = [Math.cos(s.w), Math.sin(s.w)]; const [x, z] = [s.x + s.start[0] * c - s.start[1] * q, s.z + s.start[0] * q + s.start[1] * c]; const f = new Form(); fahne(f, -0.4, 1.35, FARBEN[i % 5]!); fahne(f, -0.4, -1.35, FARBEN[i % 5]!); f.marke = M.lack; f.kasten(0.7, 0.012, 0, 0.12, 0.012, 2.5, '#f4f1e6'); stempeln(x, z, f, lage(x, grund(x, z), z, s.w)); });
  PARCOURSBAU.forEach((p) => {
    for (const [u, start] of [[-HALB, true], [HALB, false]] as const) {
      const o = bahnOrt(p, u); const f = new Form(); const farbe = ['#3f9d6a', '#3f9d6a', '#e0b32d', '#d9472f'][p.schwer]!;
      f.marke = M.lack; for (let i = 0; i < 16; i++) for (let k = 0; k < (start ? 2 : 1); k++) f.kasten(-0.14 + k * 0.28, 0.012, -2.25 + i * 0.3, 0.28, 0.014, 0.3, (i + k) % 2 ? '#1f2327' : '#f4f1e6');
      if (start) { fahne(f, -0.4, 2.75, farbe); fahne(f, -0.4, -2.75, farbe); } else fahne(f, 0.3, 2.75, farbe);
      stempeln(o.x, o.z, f, lage(o.x, o.y, o.z, p.w));
    }
    // Recks: zwei Pfosten, eine Stange mit Griffbandagen, darunter eine Matte
    for (const q of p.teile) if (q.art === 'reck') {
      const o = bahnOrt(p, q.u); const f = new Form();
      f.marke = M.metall; for (const s of [-1, 1]) { f.rolle(0.045, 0.05, q.h + 0.12, '#c9ced1', [0, (q.h + 0.12) / 2, s * 1.65], [0, 0, 0], 10).rolle(0.13, 0.16, 0.05, '#6f767b', [0, 0.025, s * 1.65], [0, 0, 0], 12).kugel(0.055, '#e2622b', [0, q.h + 0.13, s * 1.65], [1, 1, 1], [0, 0, 0], 10); f.rein(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 7), '#c9ced1', [0.36, 0.42, s * 1.65], [0, 0, 0.72]).rein(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 7), '#c9ced1', [-0.36, 0.42, s * 1.65], [0, 0, -0.72]); }
      f.rolle(0.026, 0.026, 3.3, '#dfe3e5', [0, q.h, 0], [T, 0, 0], 10);
      f.marke = M.stoff; for (const s of [-0.55, 0.55]) f.rolle(0.036, 0.036, 0.42, '#ffc24a', [0, q.h, s], [T, 0, 0], 9);
      f.kasten(0, 0.035, 0, 3.6, 0.07, 2.9, '#2b5f86').kasten(0, 0.072, 0, 3.4, 0.004, 0.07, '#e9e4d6');
      stempeln(o.x, o.z, f, lage(o.x, o.y, o.z, p.w));
    }
  });
  LINIENBAU.forEach((l) => {
    const a = aufzug(l); const f = new Form(); const hoch = a.oben.y - a.unten.y + 2.2;
    f.marke = M.metall;
    // Der Mast steht an der Wand, davor die Bühne mit Geländer.
    for (const x of [-0.75, 0.75]) f.kasten(x, hoch / 2, -1.05, 0.1, hoch, 0.1, '#d08a2a');
    for (let i = 0; i < hoch / 0.75; i++) { f.kasten(0, 0.3 + i * 0.75, -1.05, 1.5, 0.05, 0.05, '#d08a2a'); f.rein(new THREE.BoxGeometry(0.04, 1.62, 0.04), '#b87a24', [0, 0.68 + i * 0.75, -1.05], [0, 0, (i % 2 ? 1 : -1) * 1.1]); }
    f.kasten(0, 0.05, 0, 1.9, 0.09, 1.9, '#6f767b'); f.kasten(0, hoch - 0.05, -1.05, 1.7, 0.2, 0.3, '#3b4146'); f.rolle(0.16, 0.16, 0.1, '#2c3130', [0, hoch + 0.1, -0.95], [T, 0, 0], 14); f.rolle(0.012, 0.012, hoch - 1.2, '#2c3130', [0, hoch / 2 + 0.6, -0.86], [0, 0, 0], 5);
    for (const s of [-1, 1]) { for (const q of [-0.9, 0, 0.9]) f.rolle(0.022, 0.022, 1.05, '#e0b32d', [s * 0.92, 0.57, q], [0, 0, 0], 6); for (const y of [0.6, 1.08]) f.rolle(0.022, 0.022, 1.85, '#e0b32d', [s * 0.92, y, 0], [T, 0, 0], 6); }
    f.marke = M.matt; for (let i = 0; i < 6; i++) f.kasten(-0.8 + i * 0.32, 0.1, 0.92, 0.32, 0.02, 0.1, i % 2 ? '#1f2327' : '#f0c02e');
    f.marke = M.lack; f.kasten(0.92, 1.35, 0.5, 0.06, 0.34, 0.24, '#e2622b'); f.marke = M.licht; f.kugel(0.05, '#ffcf6a', [0.96, 1.42, 0.5], [1, 1, 1], [0, 0, 0], 8);
    const m = lage(a.unten.x, a.unten.y, a.unten.z, a.w); stempeln(a.unten.x, a.unten.z, f, m);
  });
}
