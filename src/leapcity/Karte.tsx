import { useEffect, useRef } from 'react';
import type { Ort } from './orte';
import { GRENZE, HAEUSER, ILM, PLAETZE, STRASSEN } from './stadt';

export type Zeichen = Ort & { art: 'held' | 'ziel' | 'geschichte' | 'rennen' | 'sprung' | 'ereignis' | 'blatt' | 'aussicht' | 'marke' | 'wurst' | 'eis' | 'laden' | 'kuer' | 'sektion' | 'linie' | 'kappe' | 'parcours' | 'probe' | 'lava' | 'duell' | 'zuruf' };
/** Farbe, Zeichen, Größe. Jede Art hat ihr eigenes Zeichen, die Farbe allein sagt nichts. */
const ZEICHEN: Record<Exclude<Zeichen['art'], 'held'>, [string, string, number]> = {
  ziel: ['#ffb648', '◆', 22], geschichte: ['#ffb648', '★', 23], rennen: ['#5fd0e8', '◎', 17], sprung: ['#ff8a5c', '⤴', 16], kuer: ['#8a63d8', '↻', 17], ereignis: ['#ff7a5c', '!', 22], blatt: ['#e0a92e', '', 7], aussicht: ['#8fce7a', '▲', 17], marke: ['#d0342c', '✕', 20], wurst: ['#b5532a', 'W', 16], eis: ['#d76f92', 'E', 16], laden: ['#4a78c8', 'K', 16], sektion: ['#e2824b', 'T', 18], linie: ['#b9a0ff', '⌂', 18], kappe: ['#f2b632', '', 7], parcours: ['#8fe3a4', '⊓', 18], probe: ['#7fe3f2', '✓', 15], lava: ['#ff6a3c', '≈', 17], duell: ['#ffd24a', 'F', 17], zuruf: ['#f29ac0', '☎', 16],
};
const klein = (a: Zeichen['art']) => a === 'blatt' || a === 'kappe';
const W = GRENZE + 22;
const N = 1100;
const p = (v: number) => ((v + W) / (2 * W)) * N;

/** Der Stadtplan von Weimar, gezeichnet wie ein alter Kupferstich in Farbe. Norden ist oben; ein Tipp setzt eine eigene Marke. */
export function Karte({ zeichen, blick, rad, onMarke }: { zeichen: Zeichen[]; blick: number; rad: boolean; onMarke: (o: Ort | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hat = zeichen.some((z) => z.art === 'marke');
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    c.width = c.height = N;
    const k = N / (2 * W);
    // Auf einem kleinen Handy wird der Plan stark verkleinert: Schrift und Zeichen wachsen dagegen an.
    const lupe = N / Math.max(200, c.clientWidth);
    const [schrift, zeig] = [Math.max(23, 9.5 * lupe), Math.max(1, Math.min(1.5, lupe / 2.5))];
    const zug = (l: readonly (readonly [number, number])[]) => { g.beginPath(); l.forEach(([x, z], i) => (i ? g.lineTo(p(x), p(z)) : g.moveTo(p(x), p(z)))); };
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#d9dfb2'; g.fillRect(0, 0, N, N);
    // Der Park beiderseits der Ilm
    zug([...ILM.map(([x, z]) => [x - 92, z] as const), ...[...ILM].reverse().map(([x, z]) => [x + 80, z] as const)]); g.fillStyle = '#b9cf8c'; g.fill();
    zug(ILM); g.strokeStyle = '#5f9db0'; g.lineWidth = 15 * k; g.stroke(); g.strokeStyle = '#8cc3d0'; g.lineWidth = 10 * k; g.stroke();
    for (const rand of [true, false]) {
      for (const s of STRASSEN) { zug(s.p); g.strokeStyle = rand ? '#a08c6a' : s.art === 'weg' ? '#e8dcb4' : '#f8f0da'; g.lineWidth = (s.b + (rand ? 2.4 : 0)) * k * (s.art === 'weg' ? 0.7 : 1); g.stroke(); }
      for (const q of PLAETZE) { g.beginPath(); g.arc(p(q.x), p(q.z), (q.r + (rand ? 1.2 : 0)) * k, 0, 7); g.fillStyle = rand ? '#a08c6a' : '#fbf4e2'; g.fill(); }
    }
    for (const h of HAEUSER) {
      if (h.art === 'bruecke') continue;
      g.save(); g.translate(p(h.x), p(h.z)); g.rotate(Math.atan2(h.s, h.c));
      const [b, t] = [h.b * k, h.t * k];
      g.fillStyle = 'rgba(70,45,25,.28)'; g.fillRect(-b / 2 + 2, -t / 2 + 3, b, t);
      g.fillStyle = h.name ? '#8e2f2a' : h.dach === 'flach' ? '#9a9890' : '#c4724e'; g.fillRect(-b / 2, -t / 2, b, t);
      if (h.dach !== 'flach') { g.fillStyle = 'rgba(255,240,215,.2)'; g.fillRect(-b / 2, -t / 2, b, t / 2); }
      g.restore();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [n, x, z] of [['ILM', 226, 288], ['PARK', 152, 210], ['SCHLOSS', 110, -122], ['MARKT', 0, 27], ['HERDERPLATZ', -62, -196], ['THEATERPLATZ', -262, 46], ['FRAUENPLAN', -36, 222], ['SCHILLERSTRASSE', -118, 98], ['HAUPTBAHNHOF ↑', -215, -385], ['MUSEUM', -236, -236]] as const) { g.font = `700 ${schrift}px Georgia, serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(250,243,224,.9)'; g.strokeText(n, p(x), p(z)); g.fillStyle = '#3b2a1c'; g.fillText(n, p(x), p(z)); }
    for (const z of [...zeichen].sort((a, b) => Number(a.art === 'held') - Number(b.art === 'held'))) {
      const [x, y] = [p(z.x), p(z.z)];
      if (z.art === 'held') { g.save(); g.translate(x, y); g.rotate(blick); g.scale(zeig, zeig); g.fillStyle = '#1d6fd0'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(28, 0); g.lineTo(-18, 18); g.lineTo(-8, 0); g.lineTo(-18, -18); g.closePath(); g.stroke(); g.fill(); g.restore(); continue; }
      const [farbe, s, r0] = ZEICHEN[z.art];
      const r = r0 * zeig;
      g.fillStyle = klein(z.art) ? farbe : '#1c242a'; g.strokeStyle = klein(z.art) ? '#fff8e4' : farbe; g.lineWidth = klein(z.art) ? 2 : 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      if (s) { g.fillStyle = farbe; g.font = `800 ${r * 1.25}px system-ui`; g.fillText(s, x, y + 1); }
    }
  }, [zeichen, blick]);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={ref} role="img" aria-label="Stadtplan von Weimar" className="aspect-square w-full rounded-2xl" style={{ maxWidth: 'min(100%, 62dvh)' }}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMarke({ x: ((e.clientX - r.left) / r.width) * 2 * W - W, y: 0, z: ((e.clientY - r.top) / r.height) * 2 * W - W }); }} />
      <p className="text-center text-sm text-white/80">{rad ? '★ Geschichte · T Trial-Sektion · ⌂ Dachlinie · ◎ Rennen · ↻ Show · ✓ Trickprobe · ☎ Tilda ruft · W Wurst · E Eis · gelbe Punkte: Ventilkappen' : '★ Geschichte · ◎ Rennen · ⤴ Sprungprobe · ↻ Kür · ⊓ Parcours · ✓ Trickprobe · ≈ Lava · F Duell F-L-O-H · ▲ Aussicht · ! Ereignis · W Wurst · E Eis · K Klamotten'}</p>
      {hat ? <button type="button" className="text-sm text-white underline" style={{ minHeight: 44 }} onClick={() => onMarke(null)}>Eigene Marke entfernen</button> : <p className="text-center text-sm text-white/70">Tippe auf den Plan, um eine Marke zu setzen.</p>}
    </div>
  );
}
