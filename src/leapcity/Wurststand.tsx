import { useEffect, useRef, useState, type PointerEvent as Zeiger } from 'react';
import { BRETT, FELDER, GAR, ROST, senfGuete, GUT_GENUG, standAnfang, standTakt, standTun, type Kunde, type Schicht, type Stand, type WurstAktion } from './wurst';

/**
 * Die Arbeitsfläche am Bratwurststand. Darüber stehen die Kunden wirklich in der Stadt; hier unten liegen Rost, Brötchen und Senf.
 * Antippen: Wurst auflegen und herunternehmen. Quer wischen: Senf. Nach oben ziehen oder den Kunden antippen: verkaufen.
 */
const [B, H] = [390, 424];
const SPALTE = [70, 195, 320] as const;
const [ROST_Y, BRETT_Y] = [92, 262];
const mische = (a: readonly number[], b: readonly number[], t: number) => `rgb(${a.map((q, i) => Math.round(q + (b[i]! - q) * Math.max(0, Math.min(1, t)))).join(',')})`;
const ROH = [226, 176, 160]; const GOLD = [186, 104, 44]; const DUNKEL = [104, 52, 26]; const KOHLE = [38, 30, 28];
const farbe = (g: number) => (g < 1 ? mische(ROH, GOLD, g) : g < GAR.dunkel ? mische(GOLD, DUNKEL, ((g - 1) / (GAR.dunkel - 1)) * 0.75) : mische(DUNKEL, KOHLE, (g - GAR.dunkel) / (GAR.kohle - GAR.dunkel)));

/** Eine Bratwurst, liegend, rund 112 lang. */
function Wurst({ gar, x, y, hoch }: { gar: number; x: number; y: number; hoch?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})${hoch ? ' rotate(90)' : ''}`}>
      <path d="M-54 5C-58-9-44-14-32-12C-10-8 12-8 32-12C46-14 58-8 54 6C50 15 40 14 30 13C8 10-10 10-30 14C-44 16-52 13-54 5Z" fill={farbe(gar)} stroke="rgba(50,22,10,.55)" strokeWidth="1.500" />
      <path d="M-46-3C-34-8-10-3 6-3.500C22-4 36-8 46-4" fill="none" stroke="rgba(255,240,220,.5)" strokeWidth="4" strokeLinecap="round" opacity={gar < 2 ? 1 : 0.25} />
      {gar > 0.55 && [-34, -17, 0, 17, 34].map((q) => <path key={q} d={`M${q - 4} -9L${q + 4} 11`} stroke="#3a1a0c" strokeWidth="3" strokeLinecap="round" opacity={Math.min(0.75, (gar - 0.55) * 1.2)} />)}
    </g>
  );
}
const Broetchen = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="0" cy="22" rx="52" ry="12" fill="rgba(40,20,8,.35)" />
    <path d="M-47-8C-50-28-22-34 0-34C22-34 50-28 47-8C45 0 30 2 0 2C-30 2-45 0-47-8Z" fill="#d9964a" /><path d="M-40-14C-38-26-18-30 0-30C16-30 32-27 38-18" fill="none" stroke="#f0bd7a" strokeWidth="5" strokeLinecap="round" />
    <path d="M-47-6C-30-12 30-12 47-6C46 6 30 8 0 8C-30 8-46 6-47-6Z" fill="#fbeccd" />
  </g>
);
const Unterseite = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><path d="M-48 6C-34 14 34 14 48 6C50 24 28 30 0 30C-28 30-50 24-48 6Z" fill="#c98138" /><path d="M-40 14C-22 20 22 20 40 14" fill="none" stroke="#e8b06a" strokeWidth="3" strokeLinecap="round" /></g>;
/** Senf als Schlangenlinie, Stück für Stück so dick, wie die Flasche darüber war. */
const Senfspur = ({ senf, x, y }: { senf: readonly number[]; x: number; y: number }) => (
  <g transform={`translate(${x - 46} ${y})`} fill="none" stroke="#f2b705" strokeLinecap="round">{senf.map((q, i) => (q < 0.15 ? null : <path key={i} d={`M${i * 9.2} ${i % 2 ? -5 : 5}Q${i * 9.2 + 4.6} ${i % 2 ? -1 : 1} ${(i + 1) * 9.2} ${i % 2 ? 5 : -5}`} strokeWidth={3 + Math.min(1, q) * 3 + Math.max(0, q - 1.2) * 6} />))}</g>
);
const Flasche = ({ x, y, kipp }: { x: number; y: number; kipp: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${kipp})`}><path d="M-3 0L3 0L6-16L-6-16Z" fill="#e23b2e" /><path d="M-15-22C-15-17 15-17 15-22L15-66C15-74-15-74-15-66Z" fill="#f6c21c" stroke="#a87708" strokeWidth="1.500" /><rect x="-15" y="-56" width="30" height="21" fill="#fff6dc" /><text x="0" y="-41" textAnchor="middle" fontSize="11" fontWeight="900" fill="#8a3a12">SENF</text><path d="M-10-26L-10-64" stroke="rgba(255,255,255,.65)" strokeWidth="3.500" strokeLinecap="round" /></g>
);
/** Was der Kunde möchte: ein Brötchen mit keinem, einem oder doppeltem Senf. Form und Wort, nicht nur Farbe. */
function Blase({ k, x }: { k: Kunde; x: number }) {
  const rest = Math.max(0, 1 - k.wartet / k.geduld); const eilig = rest < 0.35;
  return (
    <g transform={`translate(${x} 8)`} opacity={k.kommt > 0.4 ? 0.4 : 1}>
      <path d="M-54 0H54A10 10 0 0164 10V58A10 10 0 0154 68H-54A10 10 0 01-64 58V10A10 10 0 01-54 0ZM-9 1L0-12L9 1Z" fill="#fffaf0" stroke={eilig ? '#e2452e' : '#3a2a1c'} strokeWidth={eilig ? 4 : 2} />
      {k.geht !== null ? <text x="0" y="42" textAnchor="middle" fontSize="19" fontWeight="900" fill={k.froh ? '#24713c' : '#b8321c'}>{k.froh ? 'Mmmh!' : 'Zu lange!'}</text> : <>
        <g transform={`translate(${k.will > 1 ? -14 : 0} 24) scale(.62)`}><path d="M-48-2C-46-22 46-22 48-2Z" fill="#d9964a" /><Wurst gar={1.15} x={0} y={0} />{k.senf > 0 && <Senfspur senf={Array.from({ length: FELDER }, () => (k.senf === 2 ? 2.1 : 0.9))} x={0} y={-1} />}</g>
        {k.will > 1 && <text x="44" y="31" textAnchor="middle" fontSize="19" fontWeight="900" fill="#2a1c12">{k.will - k.hat}×</text>}
        <text x="0" y="51" textAnchor="middle" fontSize="13.500" fontWeight="800" fill="#2a1c12">{k.senf === 0 ? 'ohne Senf' : k.senf === 2 ? 'EXTRA Senf' : 'mit Senf'}</text>
        <rect x="-52" y="57" width="104" height="6" rx="3" fill="#dccfb8" /><rect x="-52" y="57" width={104 * rest} height="6" rx="3" fill={eilig ? '#e2452e' : '#3c9a55'} /></>}
    </g>
  );
}

type Griff = { id: number; platz: number; x0: number; y0: number; x: number; y: number; was: 'neu' | 'senf' | 'zug' };
type Schrift = { nr: number; text: string; x: number; y: number; gut: boolean; ab: number };
export function Wurststand({ schicht, halt, ruhig, ton, onKunden, onFertig }: { schicht: Schicht; halt: boolean; ruhig: boolean; ton: (n: 'zischt' | 'senf' | 'kauf' | 'schade' | 'perfekt' | 'taler' | 'knopf' | 'pfiff', k?: number) => void; /** Wer gerade am Tresen steht, und wie weit rechts und links die Spalten im Bild liegen (-1 bis 1). */ onKunden: (k: readonly (Kunde | null)[], spalten: readonly number[], oben: number) => void; onFertig: (punkte: number, bedient: number) => void }) {
  const s = useRef<Stand>(standAnfang());
  const [, male] = useState(0);
  const [los, setLos] = useState(false);
  const griff = useRef<Griff | null>(null);
  const schrift = useRef<Schrift[]>([]);
  const bild = useRef<SVGSVGElement>(null);
  const uhr = useRef(0);
  const [melde, fertig, klingt] = [useRef(onKunden), useRef(onFertig), useRef(ton)];
  melde.current = onKunden; fertig.current = onFertig; klingt.current = ton;

  const sage = (text: string, x: number, y: number, gut: boolean) => { schrift.current = [...schrift.current.slice(-4), { nr: (schrift.current.at(-1)?.nr ?? 0) + 1, text, x, y, gut, ab: uhr.current }]; };
  function geschehen(l: ReturnType<typeof standTakt>['was']) {
    for (const q of l) {
      const x = SPALTE[q.platz ?? 1] ?? 195; const xr = 45 + (q.platz ?? 0) * 60; const t = klingt.current;
      if (q.was === 'zischt') t('zischt'); else if (q.was === 'gold') t('taler', 2); else if (q.was === 'belegt') { t('knopf'); t('zischt'); }
      else if (q.was === 'fertig' || q.was === 'verkauft') { t('kauf'); if (q.was === 'fertig' && s.current.serie >= 3) t('perfekt'); sage(`+${q.punkte}`, x, 96, true); }
      else if (q.was === 'falsch') { t('schade'); sage(q.text!, x, 96, false); } else if (q.was === 'weg') t('schade');
      else if (q.was === 'roh') sage('Noch roh', xr, ROST_Y + 50, false); else if (q.was === 'voll') sage('Erst verkaufen!', xr, ROST_Y + 50, false); else if (q.was === 'kohle') sage('Verkohlt!', xr, ROST_Y + 50, false);
      else if (q.was === 'schluss') { t('pfiff'); const [p, b] = [s.current.punkte, s.current.bedient]; window.setTimeout(() => fertig.current(p, b), 900); }
    }
  }
  const tu = (a: WurstAktion) => { const r = standTun(s.current, a); s.current = r.s; geschehen(r.was); };

  useEffect(() => {
    let [id, alt, seit] = [0, 0, 0];
    const lauf = (t: number) => {
      id = requestAnimationFrame(lauf);
      const dt = Math.min(0.1, (t - (alt || t)) / 1000); alt = t;
      const b = bild.current?.getBoundingClientRect();
      if (b && b.width) { const m = Math.min(b.width / B, b.height / H); const mitte = b.left + b.width / 2; melde.current(s.current.kunden, SPALTE.map((x) => ((mitte + (x - B / 2) * m) / window.innerWidth) * 2 - 1), 1 - (b.bottom - H * m) / window.innerHeight); }
      if (halt || !los) return;
      uhr.current += dt; const r = standTakt(s.current, schicht, dt); s.current = r.s; geschehen(r.was);
      schrift.current = schrift.current.filter((q) => uhr.current - q.ab < 1.1);
      seit += dt; if (seit > 0.045) { seit = 0; male((q) => q + 1); }
    };
    id = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [halt, los, schicht]);

  const ort = (e: Zeiger) => { const m = bild.current!.getScreenCTM()!.inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return { x: p.x, y: p.y }; };
  const u = (x: number, platz: number) => Math.max(0, Math.min(1, (x - SPALTE[platz]! + 50) / 100));
  const spalteBei = (x: number) => (x < 132 ? 0 : x < 258 ? 1 : 2);
  const runter = (e: Zeiger<SVGSVGElement>) => {
    if (!los || halt) return; e.preventDefault();
    const p = ort(e);
    if (p.y > BRETT_Y - 14 && s.current.brett[spalteBei(p.x)]) { if (griff.current) return; e.currentTarget.setPointerCapture(e.pointerId); griff.current = { id: e.pointerId, platz: spalteBei(p.x), x0: p.x, y0: p.y, x: p.x, y: p.y, was: 'neu' }; }
    else if (p.y > ROST_Y - 6 && p.y < BRETT_Y - 14) tu({ art: 'rost', platz: Math.max(0, Math.min(ROST - 1, Math.floor((p.x - 15) / 60))) });
    else if (p.y < ROST_Y - 6) tu({ art: 'geben', an: spalteBei(p.x) });
    male((q) => q + 1);
  };
  const weiter = (e: Zeiger<SVGSVGElement>) => {
    const g = griff.current; if (!g || e.pointerId !== g.id) return;
    const p = ort(e); const [dx, dy] = [p.x - g.x0, p.y - g.y0];
    if (g.was === 'neu') { if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) { g.was = 'senf'; klingt.current('senf'); } else if (Math.abs(dy) > 14) g.was = 'zug'; }
    if (g.was === 'senf') { const vor = g.x === g.x0 ? g.x0 : g.x; tu({ art: 'senf', platz: g.platz, von: u(vor, g.platz), bis: u(p.x, g.platz) }); }
    if (g.was !== 'neu') { g.x = p.x; g.y = p.y; male((q) => q + 1); }
  };
  const hoch = (e: Zeiger<SVGSVGElement>) => {
    const g = griff.current; if (!g || e.pointerId !== g.id) return; griff.current = null;
    if (g.was === 'zug') { if (g.y < ROST_Y + 70) tu({ art: 'geben', an: spalteBei(g.x), platz: g.platz }); else if (g.y - g.y0 > 46) { tu({ art: 'weg', platz: g.platz }); klingt.current('knopf'); } }
    // Ein Tipp auf das Brötchen gibt es dem, der am längsten auf genau so eines wartet.
    else if (g.was === 'neu') { const b = s.current.brett[g.platz]; const an = s.current.kunden.map((k, i) => ({ k, i })).filter((q) => q.k && q.k.geht === null && q.k.kommt <= 0.4 && b && senfGuete(b.senf, q.k.senf) >= GUT_GENUG).sort((a, c) => (a.k!.geduld - a.k!.wartet) - (c.k!.geduld - c.k!.wartet))[0]; if (an) tu({ art: 'geben', an: an.i, platz: g.platz }); else sage('Quer wischen: Senf', SPALTE[g.platz]!, BRETT_Y + 20, false); }
    male((q) => q + 1);
  };
  const z = s.current; const g = griff.current; const t = uhr.current; const rest = Math.max(0, Math.ceil(schicht.dauer - z.uhr));
  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      {/* Auch wer den Menschen selbst antippt, bedient ihn. */}
      <div className="pointer-events-auto absolute inset-0" style={{ touchAction: 'none' }} onPointerDown={(e) => { if (los && !halt && e.target === e.currentTarget) { const p = ort(e); if (p.x > 0 && p.x < B) tu({ art: 'geben', an: spalteBei(p.x) }); } }} />
      <svg ref={bild} viewBox={`0 0 ${B} ${H}`} preserveAspectRatio="xMidYMax meet" className="pointer-events-auto absolute inset-x-0 bottom-0 mx-auto w-full" style={{ height: 'min(60%, 108vw)', maxWidth: 720, touchAction: 'none', overflow: 'visible' }} onPointerDown={runter} onPointerMove={weiter} onPointerUp={hoch} onPointerCancel={() => { griff.current = null; }} onContextMenu={(e) => e.preventDefault()} role="application" aria-label={`Bratwurststand, ${z.punkte} Punkte, noch ${rest} Sekunden`}>
        <defs>
          <linearGradient id="ws-holz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b07a45" /><stop offset="1" stopColor="#7d4f28" /></linearGradient>
          <linearGradient id="ws-brett" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6bf86" /><stop offset="1" stopColor="#c8965a" /></linearGradient>
          <radialGradient id="ws-glut" cx=".5" cy=".5" r=".7"><stop offset="0" stopColor="#ff9a3c" /><stop offset=".6" stopColor="#d8401a" /><stop offset="1" stopColor="#4a130a" /></radialGradient>
          <linearGradient id="ws-stahl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a5f63" /><stop offset="1" stopColor="#1f2326" /></linearGradient>
        </defs>
        {/* Theke: läuft links und rechts bis zum Bildrand weiter */}
        <rect x="-900" y={ROST_Y - 16} width="2200" height="900" fill="url(#ws-holz)" /><rect x="-900" y={ROST_Y - 16} width="2200" height="5" fill="#d9a468" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-900 ${ROST_Y + 24 + i * 78}H1300`} stroke="rgba(60,30,10,.35)" strokeWidth="2" />)}
        {/* Rost */}
        <rect x="6" y={ROST_Y - 8} width="378" height="150" rx="18" fill="url(#ws-stahl)" /><rect x="14" y={ROST_Y} width="362" height="134" rx="12" fill="url(#ws-glut)" />
        {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={26 + ((i * 53) % 340)} cy={ROST_Y + 14 + ((i * 37) % 108)} r={7 + (i % 4) * 2.5} fill={i % 3 ? '#2b1512' : '#ffb14a'} opacity={i % 3 ? 0.55 : ruhig ? 0.6 : 0.45 + 0.2 * Math.sin(t * 2.2 + i)} />)}
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M14 ${ROST_Y + 8 + i * 10}H376`} stroke="#8d9498" strokeWidth="2.600" />)}
        {z.rost.map((q, i) => { const x = 45 + i * 60; return q === null
          ? <g key={i} opacity=".85"><rect x={x - 20} y={ROST_Y + 12} width="40" height="110" rx="20" fill="rgba(15,8,6,.45)" stroke="#fff4dc" strokeWidth="2" strokeDasharray="6 6" /><path d={`M${x - 8} ${ROST_Y + 67}h16m-8-8v16`} stroke="#fff4dc" strokeWidth="3.500" strokeLinecap="round" /></g>
          : <g key={i}><ellipse cx={x + 3} cy={ROST_Y + 70} rx="17" ry="56" fill="rgba(0,0,0,.4)" /><Wurst gar={q} x={x} y={ROST_Y + 67} hoch />
            {q >= GAR.gold && q < GAR.kohle && <g><rect x={x - 23} y={ROST_Y + 7} width="46" height="120" rx="22" fill="none" stroke={q < GAR.dunkel ? '#ffe27a' : '#ff8a5c'} strokeWidth="4" /><circle cx={x + 17} cy={ROST_Y + 14} r="11" fill={q < GAR.dunkel ? '#ffe27a' : '#ff8a5c'} stroke="#3a1a0c" strokeWidth="1.500" /><path d={q < GAR.dunkel ? `M${x + 12} ${ROST_Y + 14}l4 4 7-8` : `M${x + 17} ${ROST_Y + 8}v7m0 4v.5`} fill="none" stroke="#3a1a0c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>}
            {q < GAR.gold && <rect x={x - 16} y={ROST_Y + 127} width={32 * q} height="4" rx="2" fill="#ffe27a" />}
            {q >= GAR.kohle && <path d={`M${x - 11} ${ROST_Y + 56}l22 22m0-22l-22 22`} stroke="#ff8a5c" strokeWidth="5" strokeLinecap="round" />}
            {!ruhig && q > 0.4 && [0, 1].map((j) => { const p = (t * 0.45 + i * 0.37 + j * 0.5) % 1; return <circle key={j} cx={x + Math.sin(p * 6 + i) * 7} cy={ROST_Y + 40 - p * 60} r={4 + p * 11} fill={q >= GAR.dunkel ? '#4a4440' : '#f4efe6'} opacity={(1 - p) * 0.3} />; })}</g>; })}
        {/* Brett mit drei Plätzen */}
        <rect x="8" y={BRETT_Y - 12} width="374" height="134" rx="16" fill="#6b4220" /><rect x="8" y={BRETT_Y - 16} width="374" height="130" rx="16" fill="url(#ws-brett)" />
        {[0, 1, 2].map((i) => <path key={i} d={`M20 ${BRETT_Y + 10 + i * 34}C120 ${BRETT_Y + 2 + i * 34} 260 ${BRETT_Y + 20 + i * 34} 370 ${BRETT_Y + 8 + i * 34}`} fill="none" stroke="rgba(120,74,34,.35)" strokeWidth="2" />)}
        {Array.from({ length: BRETT }, (_, i) => { const b = z.brett[i]; const [x0, y0] = [SPALTE[i]!, BRETT_Y + 48]; const zieht = g?.was === 'zug' && g.platz === i; const [x, y] = zieht ? [x0 + g.x - g.x0, y0 + g.y - g.y0] : [x0, y0];
          return b ? <g key={i}><Broetchen x={x} y={y} /><Wurst gar={b.braun} x={x} y={y - 1} /><Senfspur senf={b.senf} x={x} y={y - 1} /><Unterseite x={x} y={y} /></g>
            : <g key={i} opacity=".55"><ellipse cx={x0} cy={y0} rx="50" ry="28" fill="none" stroke="#7d4f28" strokeWidth="2.500" strokeDasharray="7 7" /></g>; })}
        <text x="195" y={BRETT_Y + 106} textAnchor="middle" fontSize="12.500" fontWeight="800" fill="#5a3516">↔ Senf   ·   ↑ verkaufen   ·   ↓ wegwerfen</text>
        {z.kunden.map((k, i) => k && <Blase key={k.nr} k={k} x={SPALTE[i]!} />)}
        {g?.was === 'senf' ? <Flasche x={g.x} y={BRETT_Y + 40} kipp={12} /> : <Flasche x={360} y={BRETT_Y + 6} kipp={8} />}
        {schrift.current.map((q) => { const a = (t - q.ab) / 1.1; return <text key={q.nr} x={Math.max(92, Math.min(298, q.x))} y={q.y - (ruhig ? 0 : a * 34)} textAnchor="middle" fontSize={q.gut ? 28 : 18} fontWeight="900" fill={q.gut ? '#ffe27a' : '#fff'} stroke="#20120a" strokeWidth="5" paintOrder="stroke" opacity={Math.min(1, (1 - a) * 3)}>{q.text}</text>; })}
      </svg>
      <div className="absolute left-3 right-[4.6rem] top-[calc(env(safe-area-inset-top)+.75rem)] flex h-12 max-w-sm items-center justify-between gap-2 rounded-xl px-3.5 text-white" style={{ background: 'rgba(8,20,28,.72)' }}>
        <span className="text-2xl font-black tabular-nums">{z.punkte}<span className="ml-1 text-sm font-bold text-white/80">P</span></span>{z.serie > 1 && <span className="text-lg font-black" style={{ color: '#ffd24a' }}>{z.serie}×</span>}<span className="text-xl font-black tabular-nums" style={{ color: rest <= 10 ? '#ff9d8a' : '#fff' }}>{rest ? `${rest} s` : 'Feierabend'}</span>
      </div>
      {!los && <div className="pointer-events-auto absolute inset-0 grid place-items-center p-4" style={{ background: 'rgba(8,16,20,.55)' }}>
        <div className="w-full max-w-sm rounded-2xl p-4 text-white" style={{ background: '#13242d', boxShadow: '0 12px 40px rgba(0,0,0,.5)' }}>
          <h2 className="text-2xl font-black">{schicht.name}</h2>
          <ol className="mt-3 flex flex-col gap-2.5 text-[17px] font-semibold">{['Tippe auf den Rost: Eine Wurst brät.', 'Ist sie goldbraun, tippe sie an. Sie landet im Brötchen.', 'Wisch quer darüber: Senf drauf! Zweimal wischen ist extra viel.', 'Zieh das Brötchen hoch zum Kunden.'].map((q, i) => <li key={q} className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full text-lg font-black" style={{ background: '#ffb648', color: '#17232a' }}>{i + 1}</span>{q}</li>)}</ol>
          <button type="button" data-haupt="ja" className="mt-4 w-full rounded-xl text-xl font-black" style={{ minHeight: 56, background: '#ffb648', color: '#17232a', touchAction: 'manipulation' }} onClick={() => { klingt.current('pfiff'); setLos(true); }}>Los geht’s</button>
        </div>
      </div>}
    </div>
  );
}
