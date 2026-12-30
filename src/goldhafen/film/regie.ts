/**
 * Die Regie des Vorspanns: dieselbe Szene wie im Spiel, nur mit freier Kamera und einer Stadt im Zeitraffer. Nur Werkzeug — `werkzeuge/film/goldhafen.html` lädt sie,
 * im Spiel wird sie nirgends eingebunden.
 */
import { N, hoehe } from '../karte';
import { ableiten, leeresAbgeleitet, mitte, takt, type Bau, type Welt } from '../logik';
import { auspacken } from '../stand';
import { szeneBauen, type Blick } from '../szene';
import { BAU, type Epoche } from '../waren';
import dorfRoh from '../../../werkzeuge/film/goldhafen-dorf.json';
import stadtRoh from '../../../werkzeuge/film/goldhafen-stadt.json';
import { SCHLAG } from './schnitt';

type P3 = [number, number, number];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const sanft = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
const g = globalThis as unknown as Record<string, unknown>;

const leinwand = document.getElementById('c') as HTMLCanvasElement;
const szene = szeneBauen(leinwand, false);
szene.groesseAendern(innerWidth, innerHeight);
const hoch = innerHeight > innerWidth;
/** Im Hochformat steht die Kamera weiter weg, sonst fehlt links und rechts die halbe Stadt. */
const weit = hoch ? 1.45 : 1;

const dorf = (n: number): Welt => {
  const w = auspacken(dorfRoh.stand)!;
  // Kennungen bleiben über alle Bilder gleich: Sonst wüchse jedes Haus bei jedem Schlag neu aus dem Boden.
  w.bauten = w.bauten.filter((b, i) => { b.id = i + 1; return dorfRoh.ab[i]! <= n; });
  w.wege = new Set(dorfRoh.wege.filter(([, k]) => k! <= n).map(([i]) => i!));
  w.haendler = { zeit: 40, da: false, geschaeft: [] }; w.treibgut = null;
  return w;
};
const stadt = (e: Epoche): Welt => {
  const w = auspacken(stadtRoh)!;
  w.bauten.forEach((b, i) => { b.id = i + 1; });
  w.epoche = e; w.ansicht = e;
  w.bauten = w.bauten.filter((b) => (BAU[b.art].epoche ?? 0) <= e || b.art === 'kontor');
  for (const b of w.bauten) { b.zeit = e; if (b.art === 'haus') b.stufe = Math.min(b.stufe, e ? 3 : 2) as Bau['stufe']; }
  w.haendler = { zeit: 40, da: false, geschaeft: [] }; w.treibgut = null;
  return w;
};

let w = dorf(0);
let a = ableiten(w, leeresAbgeleitet());
let uhr = 0;
const setze = (q: Welt) => { w = q; a = ableiten(w, a); };
const vorlauf = (sek: number) => { for (let i = 0; i < sek * 10; i++) takt(w, a, 0.1); };
/** Zeit vergehen lassen, ohne dass man es sieht: Ringe und wachsende Häuser sind danach fertig. */
const ruhe = () => { szene.zeichnen(w, a, { x: 130, z: 180, weit: 40, frei: { von: [130, 60, 240], nach: [130, 0, 180], fov: 38 } }, null, null, 12, w.zeit); szene.zeichnen(w, a, { x: 130, z: 180, weit: 40, frei: { von: [130, 60, 240], nach: [130, 0, 180], fov: 38 } }, null, null, 1, w.zeit); uhr += 13; };
const ort = (b: Bau, y = 0): P3 => { const m = mitte(b); return [m.x * 3, y, m.y * 3]; };
const finde = (art: string) => w.bauten.filter((b) => b.art === art);

type Dreh = { tag: number; los: () => void; bild?: (k: number, schlag: number) => void; kamera: (k: number) => { von: P3; nach: P3; fov: number } };
/** Kreisfahrt um einen Punkt: Winkel in Grad, 0 ist Süden. */
const kreis = (um: P3, grad: number, r: number, h: number): P3 => [um[0] + Math.sin((grad * Math.PI) / 180) * r, um[1] + h, um[2] + Math.cos((grad * Math.PI) / 180) * r];
let ziel: P3 = [0, 0, 0];
const wunder = (art: string, tag: number, um: number, r: [number, number], h: [number, number], hoheAb: [number, number], grad: [number, number]): Dreh => ({
  tag, los: () => { setze(stadt(BAU[art as 'schloss'].epoche!)); vorlauf(6); ruhe(); ziel = ort(finde(art)[um] ?? finde(art)[0]!); },
  kamera: (k) => ({ von: kreis(ziel, mix(grad[0], grad[1], k), mix(r[0], r[1], k) * weit, mix(h[0], h[1], k)), nach: [ziel[0], mix(hoheAb[0], hoheAb[1], k), ziel[2]], fov: 36 }),
});
let stand = -1;
const DREH: Record<string, Dreh> = {
  ankunft: {
    tag: 0.16,
    los: () => { setze(dorf(0)); w.haendler.zeit = 8.6; ruhe(); },
    bild: (k) => { w.haendler = { zeit: mix(8.6, 3.4, k), da: false, geschaeft: [] }; },
    kamera: (k) => {
      const h = a.hafen[0]!; const q = Math.pow(mix(8.6, 3.4, k) / 12, 2);
      const s: P3 = [((h % N) + 0.5 - 2.6 + q * 26) * 3, 0, (Math.floor(h / N) + 1.6 + q * 30) * 3];
      return { von: [s[0] + mix(13, 21, sanft(k)) * weit, mix(3.4, 12, sanft(k)), s[2] + mix(9, 19, sanft(k)) * weit], nach: [s[0] - mix(1, 9, sanft(k)), mix(4.4, 2.5, k), s[2] - mix(1, 11, sanft(k))], fov: hoch ? 50 : 42 };
    },
  },
  axt: {
    tag: 0.14,
    los: () => {
      setze(dorf(9)); vorlauf(10); ruhe();
      const b = finde('holz')[0]!; const f: number[] = []; a.gebiet.forEach((id, i) => { if (id === b.id) f.push(i); });
      // Bis kurz vor den letzten Axthieb vorspulen: Der Baum fällt genau in dieser Einstellung.
      const u = ((uhr + b.id * 3.7) % 13) / 13; const vor = ((0.805 - u + 1) % 1) * 13;
      szene.zeichnen(w, a, { x: 120, z: 200, weit: 40 }, null, null, vor, w.zeit); uhr += vor;
      const i = f[Math.floor((uhr + b.id * 3.7) / 13 + b.id) % f.length]!;
      // Was zwischen Kamera und Holzfäller steht, bleibt für diese Einstellung draußen.
      for (let y = -3; y < 1; y++) for (let x = -2; x < 3; x++) if (!a.belegt[i + y * N + x]) a.belegt[i + y * N + x] = 9999;
      a.fassung++;
      ziel = [((i % N) + 0.5) * 3, hoehe((i % N) + 0.5, Math.floor(i / N) + 0.92), (Math.floor(i / N) + 0.92) * 3];
    },
    kamera: (k) => ({ von: [ziel[0] + mix(-0.6, 0.2, k), ziel[1] + mix(1.7, 2.3, k), ziel[2] + mix(-4.6, -5.6, k) * (hoch ? 1.25 : 1)], nach: [ziel[0] + 0.4, ziel[1] + mix(1.9, 1.5, k), ziel[2] + mix(0.4, 1.2, k)], fov: 42 }),
  },
  dorf: {
    tag: 0.13,
    los: () => { stand = -1; setze(dorf(0)); ruhe(); },
    bild: (k, schlag) => {
      // Zwei Häuser je Schlag, ab der Mitte immer mehr. Genau auf dem Schlag, dort klopft auch der Hammer.
      const halb = Math.floor(schlag * 2 + 0.02); const n = Math.round(1 + halb * 1.7 + Math.pow(halb / 23, 2) * 34);
      if (n !== stand) { stand = n; const alt = w.zeit; setze(dorf(n)); w.zeit = alt; }
      // Aus Hütten werden Fachwerkhäuser, vom Hafen aus eins nach dem anderen.
      const kern = ort(w.bauten[0]!);
      for (const b of w.bauten) if (b.art === 'haus') { const m = ort(b); const ab = 6.5 + Math.hypot(m[0] - kern[0], m[2] - kern[2]) / 14; if (schlag < ab) b.stufe = 0; else if (schlag < ab + 1.2) b.stufe = Math.min(1, b.stufe) as Bau['stufe']; else b.stufe = Math.max(b.stufe, dorfRoh.stand.bauten[b.id - 1]![3] as number) as Bau['stufe']; }
      a.fassung++;
      void k;
    },
    kamera: (k) => { const m: P3 = [mix(134, 142, k), 0, mix(192, 181, sanft(k))]; const r = mix(38, 74, sanft(k)) * weit; return { von: kreis(m, mix(48, 26, k), r, r * 0.68), nach: m, fov: 38 }; },
  },
  hafen: {
    tag: 0.17,
    los: () => { setze(dorf(200)); vorlauf(4); ruhe(); },
    bild: (k) => { w.haendler = { zeit: mix(4.6, 2.4, k), da: false, geschaeft: [] }; },
    kamera: (k) => {
      const h = a.hafen[0]!; const q = Math.pow(mix(4.6, 2.4, k) / 12, 2);
      const s: P3 = [((h % N) + 0.5 - 2.6 + q * 26) * 3, 0, (Math.floor(h / N) + 1.6 + q * 30) * 3];
      return { von: [s[0] + mix(4, 11, k) * weit, mix(3, 5, k), s[2] + 19 * weit], nach: [s[0] + mix(-1, -2, k), 5.4, s[2] - 5], fov: 44 };
    },
  },
  feld: {
    tag: 0.13,
    los: () => { setze(dorf(200)); vorlauf(40); ruhe(); const b = finde('muehle')[0] ?? finde('hof')[0]!; ziel = ort(b); },
    kamera: (k) => ({ von: kreis(ziel, mix(34, 14, k), 17 * weit, mix(6.5, 8.5, k)), nach: [ziel[0] - 0.5, 3, ziel[2]], fov: 40 }),
  },
  zeiten: {
    tag: 0.14,
    los: () => { stand = 0; setze(stadt(0)); vorlauf(8); ruhe(); },
    bild: (_k, schlag) => { const e = Math.min(4, Math.floor(schlag / 4) + (schlag >= 0.35 ? 1 : 0)) as Epoche; if (e !== stand) { stand = e; const alt = w.zeit; setze(stadt(e)); w.zeit = alt; vorlauf(3); } },
    kamera: (k) => { const m: P3 = [mix(134, 140, k), 2, mix(182, 178, k)]; const r = mix(58, 72, k) * weit; return { von: kreis(m, mix(40, 12, k), r, r * mix(0.55, 0.62, k)), nach: m, fov: 38 }; },
  },
  schloss: wunder('schloss', 0.15, 0, [24, 20], [11, 13], [5, 6], [64, 46]),
  riesenrad: wunder('riesenrad', 0.33, 0, [27, 22], [15, 13], [8, 8.5], [30, 14]),
  windrad: wunder('windrad', 0.14, 5, [22, 18], [9, 12], [8, 8], [40, 58]),
  sternenlift: wunder('sternenlift', 0.35, 0, [38, 32], [16, 7], [14, 30], [38, 20]),
  schluss: {
    tag: 0.44,
    los: () => { setze(stadt(4)); vorlauf(8); ruhe(); szene.feuerwerk(); },
    kamera: (k) => { const m: P3 = [142, mix(9, 17, sanft(k)), 172]; const r = mix(88, 104, sanft(k)) * (hoch ? 1.3 : 1); return { von: kreis(m, mix(18, 30, k), r, mix(20, 27, k)), nach: m, fov: hoch ? 46 : 38 }; },
  },
};

/** Ein Bild: Szene, Zeit in Sekunden ab Szenenbeginn, Länge in Schlägen. */
g['__dreh'] = (name: string, t: number, schlaege: number, los: boolean, nehmen: boolean): string | null => {
  const d = DREH[name]!;
  const k = Math.min(1, t / (schlaege * SCHLAG));
  g['__goldTag'] = d.tag;
  if (los) d.los();
  const dt = los ? 0.001 : 1 / 24;
  if (name !== 'hafen' && name !== 'ankunft') takt(w, a, dt);
  d.bild?.(k, t / SCHLAG);
  const f = d.kamera(k);
  const b: Blick = { x: f.nach[0], z: f.nach[2], weit: Math.max(30, Math.hypot(f.von[0] - f.nach[0], f.von[1], f.von[2] - f.nach[2])), frei: f };
  szene.zeichnen(w, a, b, null, null, dt, w.zeit); uhr += dt;
  return nehmen ? leinwand.toDataURL('image/jpeg', 0.94) : null;
};
g['__fertig'] = true;
