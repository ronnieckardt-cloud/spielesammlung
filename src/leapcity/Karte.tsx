import { useEffect, useRef, useState, type PointerEvent as Zeiger } from 'react';
import { GANZ, HOCH, NAH, schieben, umOrt, zoomen } from './kartenblatt';
import type { Ort } from './orte';
import { HAEUSER, ILM, KARTE, PLAETZE, STRASSEN, TEICHE, uferlinie } from './stadt';

export type Zeichen = Ort & { art: 'held' | 'ziel' | 'geschichte' | 'rennen' | 'sprung' | 'ereignis' | 'blatt' | 'aussicht' | 'marke' | 'wurst' | 'eis' | 'laden' | 'kuer' | 'sektion' | 'linie' | 'kappe' | 'parcours' | 'probe' | 'lava' | 'duell' | 'zuruf' | 'fall' | 'haus' | 'wasser' | 'mini' | 'werk' | 'halt' | 'tuer' | 'freund' };
/** Farbe, Zeichen, Größe. Jede Art hat ihr eigenes Zeichen, die Farbe allein sagt nichts. */
const ZEICHEN: Record<Exclude<Zeichen['art'], 'held'>, [string, string, number]> = {
  ziel: ['#ffb648', '◆', 22], freund: ['#6fe39a', '☺', 23], geschichte: ['#ffb648', '★', 23], rennen: ['#5fd0e8', '◎', 17], sprung: ['#ff8a5c', '⤴', 16], kuer: ['#8a63d8', '↻', 17], ereignis: ['#ff7a5c', '!', 22], blatt: ['#e0a92e', '', 7], aussicht: ['#8fce7a', '▲', 17], marke: ['#d0342c', '✕', 20], wurst: ['#b5532a', 'W', 16], eis: ['#d76f92', 'E', 16], laden: ['#4a78c8', 'K', 16], werk: ['#e0523f', 'V', 16], halt: ['#8fb8d8', 'H', 15], sektion: ['#e2824b', 'T', 18], linie: ['#b9a0ff', '⌂', 18], kappe: ['#f2b632', '', 7], parcours: ['#8fe3a4', '⊓', 18], probe: ['#7fe3f2', '✓', 15], lava: ['#ff6a3c', '≈', 17], duell: ['#ffd24a', 'F', 17], zuruf: ['#f29ac0', '☎', 16], fall: ['#ff8a5c', '!!', 27], haus: ['#f0c27a', '∩', 18], wasser: ['#4fb7e6', '≋', 20], mini: ['#ffffff', '●', 17], tuer: ['#3fd98a', '⇥', 25],
};
const klein = (a: Zeichen['art']) => a === 'blatt' || a === 'kappe';
/** Fälle, Ziel und Flo liegen obenauf. */
const rang = (a: Zeichen['art']) => (a === 'held' ? 3 : a === 'ziel' || a === 'geschichte' || a === 'freund' ? 2 : a === 'fall' || a === 'tuer' ? 1 : 0);
const N = 1080;
const ORTE: readonly (readonly [string, number, number, /** Steht nur auf dem nahen Blatt. */ boolean])[] = [
  ['ILM', 226, 288, true], ['PARK', 152, 210, false], ['SCHLOSS', 110, -122, false], ['MARKT', 0, 27, false], ['HERDERPLATZ', -62, -196, true], ['THEATERPLATZ', -262, 46, false], ['FRAUENPLAN', -36, 222, false], ['SCHILLERSTRASSE', -118, 98, true], ['MUSEUM', -236, -236, true],
  ['BAHNHOF', -240, -692, false], ['ATRIUM', 22, -424, false], ['LANGER JAKOB', 52, -262, false], ['HALLENPARK', -354, -276, true], ['FREIBAD', -470, -236, false], ['POLIZEI', -334, -398, false], ['WEIMAR-WEST', -654, -262, false], ['VILLENVIERTEL', -52, 462, false], ['BELVEDERE', 102, 742, false], ['ORANGERIE', -4, 736, true], ['UNIVERSITÄT', 46, 348, true], ['GERBERSTRASSE', 104, -300, true],
];

/** Der Stadtplan von Weimar, gezeichnet wie ein alter Kupferstich in Farbe. Norden ist oben; ein Tipp setzt eine eigene Marke. */
export function Karte({ zeichen, blick, rad, onMarke }: { zeichen: Zeichen[]; blick: number; rad: boolean; onMarke: (o: Ort | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hat = zeichen.some((z) => z.art === 'marke');
  const held = zeichen.find((z) => z.art === 'held');
  const [v, setV] = useState(() => (held ? umOrt(held.x, held.z) : GANZ));
  /** Von weit weg fallen kleine Zeichen und Nebenorte weg, sonst liegt alles übereinander. */
  const ganz = v.b > 820;
  const amZiel = !!held && Math.abs(v.b - umOrt(held.x, held.z).b) < 1 && Math.hypot(v.x0 - umOrt(held.x, held.z).x0, v.z0 - umOrt(held.x, held.z).z0) < 1;
  // Ein Finger schiebt, zwei Finger ziehen den Plan größer oder kleiner. Nur ein ruhiger Tipp setzt die Marke.
  const finger = useRef(new Map<number, { x: number; y: number }>());
  const gezogen = useRef(0);
  const runter = (e: Zeiger<HTMLCanvasElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); if (finger.current.size === 0) gezogen.current = 0; finger.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (finger.current.size > 1) gezogen.current = 99; };
  const bewegt = (e: Zeiger<HTMLCanvasElement>) => {
    const alt = finger.current.get(e.pointerId);
    if (!alt) return;
    const r = e.currentTarget.getBoundingClientRect();
    const neu = { x: e.clientX, y: e.clientY };
    finger.current.set(e.pointerId, neu);
    const anderer = [...finger.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!anderer) { gezogen.current += Math.hypot(neu.x - alt.x, neu.y - alt.y); if (gezogen.current > 8) setV((q) => schieben(q, (neu.x - alt.x) / r.width, (neu.y - alt.y) / r.height)); return; }
    const weit = (a: { x: number; y: number }) => Math.max(20, Math.hypot(a.x - anderer.x, a.y - anderer.y));
    const mal = weit(neu) / weit(alt);
    const [mx, my] = [((neu.x + anderer.x) / 2 - r.left) / r.width, ((neu.y + anderer.y) / 2 - r.top) / r.height];
    setV((q) => zoomen(schieben(q, (neu.x - alt.x) / 2 / r.width, (neu.y - alt.y) / 2 / r.height), mal, mx, my));
  };
  const hoch = (e: Zeiger<HTMLCanvasElement>) => {
    const da = finger.current.delete(e.pointerId);
    if (!da || e.type !== 'pointerup' || finger.current.size || gezogen.current > 8) return;
    const r = e.currentTarget.getBoundingClientRect();
    onMarke({ x: v.x0 + ((e.clientX - r.left) / r.width) * v.b, y: 0, z: v.z0 + ((e.clientY - r.top) / r.height) * v.b * HOCH });
  };
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const NZ = Math.round(N * HOCH);
    if (c.width !== N || c.height !== NZ) { c.width = N; c.height = NZ; }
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
    for (const q of TEICHE) { g.beginPath(); if (q.rund) for (let a = 0; a < 6.3; a += 0.12) { const r = uferlinie(Math.atan2(Math.sin(a), Math.cos(a))); g.lineTo(px(q.x + Math.cos(a) * (q.b / 2) * r), pz(q.z + Math.sin(a) * (q.t / 2) * r)); } else g.rect(px(q.x - q.b / 2), pz(q.z - q.t / 2), q.b * k, q.t * k); g.fillStyle = q.rund ? '#8cc3d0' : '#5fc3dc'; g.fill(); }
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
    for (const z of [...zeichen].sort((a, b) => rang(a.art) - rang(b.art))) {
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
      <div className="relative w-full" style={{ maxWidth: 'min(100%, 60dvh)' }}>
        <canvas ref={ref} role="img" aria-label="Stadtplan von Weimar" className="block w-full rounded-2xl" style={{ aspectRatio: '3 / 4', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
          onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={hoch} onContextMenu={(e) => e.preventDefault()} onWheel={(e) => { const r = e.currentTarget.getBoundingClientRect(); setV((q) => zoomen(q, Math.exp(-e.deltaY * 0.002), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-2">
          {([['Näher heran', '+', 1.6, v.b <= NAH + 1], ['Weiter weg', '−', 1 / 1.6, v.b >= GANZ.b - 1]] as const).map(([name, z, mal, aus]) => <button key={z} type="button" aria-label={name} disabled={aus} className="grid size-12 place-items-center rounded-xl text-3xl font-bold leading-none disabled:opacity-40" style={{ background: 'rgba(23,35,42,.88)', color: '#fff', touchAction: 'manipulation' }} onClick={() => setV((q) => zoomen(q, mal))}>{z}</button>)}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {([['Wo bin ich?', amZiel || !held, () => held && setV(umOrt(held.x, held.z))], ['Ganz Weimar', v.b >= GANZ.b - 1, () => setV(GANZ)]] as const).map(([name, aus, tu]) => <button key={name} type="button" disabled={aus} className="rounded-full px-5 text-base font-bold disabled:opacity-45" style={{ minHeight: 44, background: '#ffb648', color: '#17232a', touchAction: 'manipulation' }} onClick={tu}>{name}</button>)}
      </div>
      <p className="text-center text-sm text-white/80">{rad ? '★ Geschichte · !! Fall mit Rauferei · T Trial-Sektion · ⌂ Dachlinie · ◎ Rennen · ↻ Show · ✓ Trickprobe · ☎ Tilda ruft · W Wurst · E Eis · H Bus · gelbe Punkte: Ventilkappen' : '★ Geschichte · !! Fall mit Rauferei · ◎ Rennen · ⤴ Sprungprobe · ↻ Kür · ⊓ Parcours · ✓ Trickprobe · ≈ Lava · F Duell F-L-O-H · ⇥ Haus, hier kannst du hinein · ▲ Aussicht · ! Ereignis · W Wurst · E Eis · K Klamotten · H Bus'}</p>
      {hat ? <button type="button" className="text-sm text-white underline" style={{ minHeight: 44 }} onClick={() => onMarke(null)}>Eigene Marke entfernen</button> : <p className="text-center text-sm text-white/70">Zwei Finger zoomen, einer schiebt. Ein Tipp setzt eine Marke.</p>}
    </div>
  );
}
