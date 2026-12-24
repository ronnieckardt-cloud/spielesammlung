import { useEffect, useRef, useState } from 'react';
import type { Ort } from './orte';
import { HAEUSER, ILM, KARTE, PLAETZE, STRASSEN, TEICHE } from './stadt';

export type Zeichen = Ort & { art: 'held' | 'ziel' | 'geschichte' | 'rennen' | 'sprung' | 'ereignis' | 'blatt' | 'aussicht' | 'marke' | 'wurst' | 'eis' | 'laden' | 'kuer' | 'sektion' | 'linie' | 'kappe' | 'parcours' | 'probe' | 'lava' | 'duell' | 'zuruf' | 'werk' | 'halt' };
/** Farbe, Zeichen, Größe. Jede Art hat ihr eigenes Zeichen, die Farbe allein sagt nichts. */
const ZEICHEN: Record<Exclude<Zeichen['art'], 'held'>, [string, string, number]> = {
  ziel: ['#ffb648', '◆', 22], geschichte: ['#ffb648', '★', 23], rennen: ['#5fd0e8', '◎', 17], sprung: ['#ff8a5c', '⤴', 16], kuer: ['#8a63d8', '↻', 17], ereignis: ['#ff7a5c', '!', 22], blatt: ['#e0a92e', '', 7], aussicht: ['#8fce7a', '▲', 17], marke: ['#d0342c', '✕', 20], wurst: ['#b5532a', 'W', 16], eis: ['#d76f92', 'E', 16], laden: ['#4a78c8', 'K', 16], werk: ['#e0523f', 'V', 16], halt: ['#8fb8d8', 'H', 15], sektion: ['#e2824b', 'T', 18], linie: ['#b9a0ff', '⌂', 18], kappe: ['#f2b632', '', 7], parcours: ['#8fe3a4', '⊓', 18], probe: ['#7fe3f2', '✓', 15], lava: ['#ff6a3c', '≈', 17], duell: ['#ffd24a', 'F', 17], zuruf: ['#f29ac0', '☎', 16],
};
const klein = (a: Zeichen['art']) => a === 'blatt' || a === 'kappe';
const N = 1080;
/** Ausschnitt der Karte: linke obere Ecke und Breite in Metern. Beide Ansichten sind drei zu vier, wie ganz Weimar. */
type Blatt = { x0: number; z0: number; b: number };
const HOCH = 4 / 3;
const GANZ: Blatt = { x0: KARTE.x0, z0: KARTE.z0, b: KARTE.x1 - KARTE.x0 };
const UMKREIS = 520;
const ausschnitt = (x: number, z: number): Blatt => ({ b: UMKREIS, x0: Math.max(KARTE.x0, Math.min(KARTE.x1 - UMKREIS, x - UMKREIS / 2)), z0: Math.max(KARTE.z0, Math.min(KARTE.z1 - UMKREIS * HOCH, z - (UMKREIS * HOCH) / 2)) });
const ORTE: readonly (readonly [string, number, number, /** Steht nur auf dem nahen Blatt. */ boolean])[] = [
  ['ILM', 226, 288, true], ['PARK', 152, 210, false], ['SCHLOSS', 110, -122, false], ['MARKT', 0, 27, false], ['HERDERPLATZ', -62, -196, true], ['THEATERPLATZ', -262, 46, false], ['FRAUENPLAN', -36, 222, false], ['SCHILLERSTRASSE', -118, 98, true], ['MUSEUM', -236, -236, true],
  ['BAHNHOF', -240, -692, false], ['ATRIUM', 22, -424, false], ['LANGER JAKOB', 52, -262, false], ['HALLENPARK', -354, -276, true], ['FREIBAD', -470, -236, false], ['POLIZEI', -334, -398, false], ['WEIMAR-WEST', -654, -262, false], ['VILLENVIERTEL', -52, 462, false], ['BELVEDERE', 102, 742, false], ['ORANGERIE', -4, 736, true], ['UNIVERSITÄT', 46, 348, true], ['GERBERSTRASSE', 104, -300, true],
];

/** Der Stadtplan von Weimar, gezeichnet wie ein alter Kupferstich in Farbe. Norden ist oben; ein Tipp setzt eine eigene Marke. */
export function Karte({ zeichen, blick, rad, onMarke }: { zeichen: Zeichen[]; blick: number; rad: boolean; onMarke: (o: Ort | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hat = zeichen.some((z) => z.art === 'marke');
  const [ganz, setGanz] = useState(false);
  const held = zeichen.find((z) => z.art === 'held');
  const v = ganz || !held ? GANZ : ausschnitt(held.x, held.z);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const NZ = Math.round(N * HOCH);
    c.width = N; c.height = NZ;
    const k = N / v.b;
    const px = (x: number) => (x - v.x0) * k;
    const pz = (z: number) => (z - v.z0) * k;
    // Auf einem kleinen Handy wird der Plan stark verkleinert: Schrift und Zeichen wachsen dagegen an.
    const lupe = N / Math.max(200, c.clientWidth);
    const [schrift, zeig] = [Math.max(23, (ganz ? 8.5 : 9.5) * lupe), Math.max(1, Math.min(1.5, lupe / 2.5)) * (ganz ? 0.82 : 1)];
    const zug = (l: readonly (readonly [number, number])[]) => { g.beginPath(); l.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z)))); };
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#d9dfb2'; g.fillRect(0, 0, N, NZ);
    // Der Park beiderseits der Ilm
    zug([...ILM.map(([x, z]) => [x - 92, z] as const), ...[...ILM].reverse().map(([x, z]) => [x + 80, z] as const)]); g.fillStyle = '#b9cf8c'; g.fill();
    zug(ILM); g.strokeStyle = '#5f9db0'; g.lineWidth = 15 * k; g.stroke(); g.strokeStyle = '#8cc3d0'; g.lineWidth = 10 * k; g.stroke();
    for (const q of TEICHE) { g.beginPath(); if (q.rund) g.ellipse(px(q.x), pz(q.z), (q.b / 2) * k, (q.t / 2) * k, 0, 0, 7); else g.rect(px(q.x - q.b / 2), pz(q.z - q.t / 2), q.b * k, q.t * k); g.fillStyle = q.rund ? '#8cc3d0' : '#5fc3dc'; g.fill(); }
    // Gleise hinter dem Bahnhof
    for (const z of [-713, -720, -727]) { zug([[KARTE.x0, z], [KARTE.x1, z]]); g.strokeStyle = '#8a7d6c'; g.lineWidth = 2; g.setLineDash([10, 5]); g.stroke(); g.setLineDash([]); }
    for (const rand of [true, false]) {
      for (const s of STRASSEN) { zug(s.p); g.strokeStyle = rand ? '#a08c6a' : s.art === 'weg' ? '#e8dcb4' : '#f8f0da'; g.lineWidth = (s.b + (rand ? 2.4 : 0)) * k * (s.art === 'weg' ? 0.7 : 1); g.stroke(); }
      for (const q of PLAETZE) { g.beginPath(); g.arc(px(q.x), pz(q.z), (q.r + (rand ? 1.2 : 0)) * k, 0, 7); g.fillStyle = rand ? '#a08c6a' : '#fbf4e2'; g.fill(); }
    }
    for (const h of HAEUSER) {
      if (h.art === 'bruecke') continue;
      g.save(); g.translate(px(h.x), pz(h.z)); g.rotate(Math.atan2(h.s, h.c));
      const [b, t] = [h.b * k, h.t * k];
      g.fillStyle = 'rgba(70,45,25,.28)'; g.fillRect(-b / 2 + 2, -t / 2 + 3, b, t);
      g.fillStyle = h.name ? '#8e2f2a' : h.dach === 'flach' ? '#9a9890' : '#c4724e'; g.fillRect(-b / 2, -t / 2, b, t);
      if (h.dach !== 'flach') { g.fillStyle = 'rgba(255,240,215,.2)'; g.fillRect(-b / 2, -t / 2, b, t / 2); }
      g.restore();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [n, x, z, nah] of ORTE) { if (ganz && nah) continue; g.font = `700 ${schrift}px Georgia, serif`; const halb = g.measureText(n).width / 2 + 8; const [tx, ty] = [Math.max(halb, Math.min(N - halb, px(x))), pz(z)]; if (px(x) < -halb || px(x) > N + halb) continue; g.lineWidth = 6; g.strokeStyle = 'rgba(250,243,224,.9)'; g.strokeText(n, tx, ty); g.fillStyle = '#3b2a1c'; g.fillText(n, tx, ty); }
    for (const z of [...zeichen].sort((a, b) => Number(a.art === 'held') - Number(b.art === 'held'))) {
      const [x, y] = [px(z.x), pz(z.z)];
      if (ganz && klein(z.art)) continue;
      if (z.art === 'held') { g.save(); g.translate(x, y); g.rotate(blick); g.scale(zeig, zeig); g.fillStyle = '#1d6fd0'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(28, 0); g.lineTo(-18, 18); g.lineTo(-8, 0); g.lineTo(-18, -18); g.closePath(); g.stroke(); g.fill(); g.restore(); continue; }
      const [farbe, s, r0] = ZEICHEN[z.art];
      const r = r0 * zeig;
      g.fillStyle = klein(z.art) ? farbe : '#1c242a'; g.strokeStyle = klein(z.art) ? '#fff8e4' : farbe; g.lineWidth = klein(z.art) ? 2 : 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      if (s) { g.fillStyle = farbe; g.font = `800 ${r * 1.25}px system-ui`; g.fillText(s, x, y + 1); }
    }
  }, [zeichen, blick, ganz, v.x0, v.z0, v.b]);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={ref} role="img" aria-label="Stadtplan von Weimar" className="w-full rounded-2xl" style={{ aspectRatio: '3 / 4', maxWidth: 'min(100%, 46dvh)' }}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMarke({ x: v.x0 + ((e.clientX - r.left) / r.width) * v.b, y: 0, z: v.z0 + ((e.clientY - r.top) / r.height) * v.b * HOCH }); }} />
      <button type="button" className="rounded-full px-5 text-base font-bold" style={{ minHeight: 44, background: '#ffb648', color: '#17232a', touchAction: 'manipulation' }} aria-pressed={ganz} onClick={() => setGanz((g) => !g)}>{ganz ? 'Wo bin ich?' : 'Ganz Weimar'}</button>
      <p className="text-center text-sm text-white/80">{rad ? '★ Geschichte · T Trial-Sektion · ⌂ Dachlinie · ◎ Rennen · ↻ Show · ✓ Trickprobe · ☎ Tilda ruft · W Wurst · E Eis · H Bus · gelbe Punkte: Ventilkappen' : '★ Geschichte · ◎ Rennen · ⤴ Sprungprobe · ↻ Kür · ⊓ Parcours · ✓ Trickprobe · ≈ Lava · F Duell F-L-O-H · ▲ Aussicht · ! Ereignis · W Wurst · E Eis · K Klamotten · V Fadenwerkstatt · H Bus'}</p>
      {hat ? <button type="button" className="text-sm text-white underline" style={{ minHeight: 44 }} onClick={() => onMarke(null)}>Eigene Marke entfernen</button> : <p className="text-center text-sm text-white/70">Tippe auf den Plan, um eine Marke zu setzen.</p>}
    </div>
  );
}
