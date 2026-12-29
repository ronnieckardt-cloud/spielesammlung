import { useRef, useState, type PointerEvent as Zeiger } from 'react';
import { DAUMEN, MERKMALE, SCHEIN, getroffen, type MerkmalId } from './schein';

/** Ein Zehntalerschein. `falsch` sagt, an welchen Stellen er abweicht. */
function Schein({ falsch }: { falsch: ReadonlySet<MerkmalId> }) {
  const f = (id: MerkmalId) => falsch.has(id);
  const tinte = '#24506a';
  return (
    <g>
      <rect width="360" height="180" rx="8" fill="#e9f0dc" />
      <rect width="360" height="180" rx="8" fill="url(#lc-schein)" />
      {/* Guilloche: feine Wellen, wie auf jedem Geldschein */}
      <g fill="none" stroke="#7fb0a2" strokeWidth=".8" opacity=".55">{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M8 ${20 + i * 10}Q50 ${2 + i * 10} 92 ${20 + i * 10}T176 ${20 + i * 10}T260 ${20 + i * 10}T352 ${20 + i * 10}`} />)}</g>
      <rect x="6" y="6" width="348" height="168" rx="5" fill="none" stroke={tinte} strokeWidth="2.500" /><rect x="10" y="10" width="340" height="160" rx="3" fill="none" stroke={tinte} strokeWidth=".8" strokeDasharray="4 2" />
      <text x="41" y="50" textAnchor="middle" fontSize="40" fontWeight="900" fill="#b0452e" style={{ fontFamily: 'Georgia, serif' }}>{f('zahl') ? '01' : '10'}</text>
      <text x="108" y="30" textAnchor="middle" fontSize="16" fontWeight="800" fill={tinte} textLength="62" lengthAdjust="spacingAndGlyphs">{f('stadt') ? 'GERBER' : 'WEIMAR'}</text>
      {/* Theater */}
      <g stroke={tinte} strokeWidth="1.500" fill="#cfe0d4" strokeLinejoin="round"><path d="M28 92L66 74l38 18z" /><path d="M28 92h76v7H28z" /><path d="M24 140h84v7H24z" />{(f('saeulen') ? [36, 56, 76, 96] : [34, 50, 66, 82, 98]).map((x) => <path key={x} d={`M${x - 4} 99h8v41h-8z`} fill="#f4f6ea" />)}</g>
      {/* Goethe im Oval */}
      <ellipse cx="180" cy="84" rx="48" ry="62" fill="#d7e5dd" stroke={tinte} strokeWidth="2.500" /><ellipse cx="180" cy="84" rx="44" ry="58" fill="none" stroke={tinte} strokeWidth=".8" />
      <path d="M144 134c3-22 18-28 36-28s33 6 36 28a48 62 0 0 1-72 0z" fill="#3d5f86" stroke={tinte} strokeWidth="1.500" /><path d="M170 108h20l-4 18-6 5-6-5z" fill="#f7f5ea" stroke={tinte} strokeWidth="1.200" />
      <path d="M160 62c-8 10-9 28-4 40l10-2V62zM200 62c8 10 9 28 4 40l-10-2V62z" fill="#b9b4a6" stroke={tinte} strokeWidth="1.200" />
      <path d="M162 60c0-10 36-10 36 0v22c0 16-9 26-18 26s-18-10-18-26z" fill="#efcfae" stroke={tinte} strokeWidth="1.500" />
      <path d="M180 74l-4 16h7M172 98q8 5 16 0" fill="none" stroke={tinte} strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" />
      {f('brille') ? <path d="M162 69h36v3h-1l-2 9q-6 4-11 0l-2-8h-4l-2 8q-5 4-11 0l-2-9h-1z" fill="#17232a" /> : <g fill={tinte}><circle cx="172" cy="75" r="2.200" /><circle cx="188" cy="75" r="2.200" /><path d="M167 69q5-3 9 0M184 69q5-3 9 0" fill="none" stroke={tinte} strokeWidth="1.500" /></g>}
      {f('hut') ? <g stroke={tinte} strokeWidth="1.500" strokeLinejoin="round"><path d="M162 58L180 14l18 44q-18-7-36 0z" fill="#e8574a" /><path d="M170 40l19-3M166 50l28-3" stroke="#ffd24a" strokeWidth="4" /><circle cx="180" cy="13" r="5" fill="#ffd24a" /></g> : <g fill="#6b4a34" stroke={tinte} strokeWidth="1.500" strokeLinejoin="round"><path d="M163 54c0-22 6-30 17-28 11-2 17 6 17 28z" /><path d="M136 60q44-22 88 0-10 6-26 1-18-6-36 0-16 5-26-1z" /></g>}
      {/* Rathausturm mit Uhr */}
      <g stroke={tinte} strokeWidth="1.500" strokeLinejoin="round"><path d="M246 44L262 22l16 22z" fill="#b0705a" /><path d="M246 44h32v66h-32z" fill="#e6dfc8" /><circle cx="262" cy="62" r="13.500" fill="#fff" strokeWidth="2" /><path d={f('uhr') ? 'M262 62v-10M262 62l-6 3.500' : 'M262 62v-10M262 62h7'} strokeWidth="2.600" strokeLinecap="round" fill="none" /><path d="M256 86h12v24h-12z" fill="#8a6a50" /></g>
      {/* Die Ilm mit Ente */}
      <path d="M232 144q8-5 15 0t15 0 15 0 15 0" fill="none" stroke="#3a84b8" strokeWidth="2.500" strokeLinecap="round" /><path d="M238 152q8-5 15 0t15 0 15 0" fill="none" stroke="#3a84b8" strokeWidth="2" strokeLinecap="round" />
      <g transform={f('ente') ? 'translate(524 0) scale(-1 1)' : undefined}><path d="M246 136q1 9 15 9 15 0 18-13-7 4-13 2 1-4-2-8a6.500 6.500 0 1 0-10 5q-6 1-8 5z" fill="#f2c230" stroke={tinte} strokeWidth="1.500" strokeLinejoin="round" /><circle cx="256" cy="126" r="1.400" fill={tinte} /><path d="M250 126l-6 2 6 2z" fill="#e8703a" stroke={tinte} strokeWidth="1" /></g>
      <text x="318" y="38" textAnchor="middle" fontSize="18" fontWeight="800" fill={tinte} style={{ fontFamily: 'Georgia, serif' }}>{f('jahr') ? '1794' : '1749'}</text>
      {/* Ginkgoblatt */}
      <path d={f('blatt') ? 'M318 158l-1-16c-14-3-22-12-24-22 9-9 17-11 25-11s16 2 25 11c-2 10-10 19-24 22z' : 'M318 158l-1-16c-14-3-22-12-24-22 8-8 14-11 21-11l4 17 4-17c7 0 13 3 21 11-2 10-10 19-24 22z'} fill="#e2b32e" stroke={tinte} strokeWidth="1.600" strokeLinejoin="round" />
      {[-1, 1].map((s) => <path key={s} d={`M318 140L${318 + s * 16} 119M318 140L${318 + s * 8} 114`} stroke="#a87c12" strokeWidth=".9" fill="none" />)}
      <text x="180" y="167" textAnchor="middle" fontSize="13" fontWeight="900" letterSpacing="1.500" fill="#b0452e">{f('wort') ? 'ZEHN TAHLER' : 'ZEHN TALER'}</text>
    </g>
  );
}
const KEINER: ReadonlySet<MerkmalId> = new Set();

/**
 * Zwei Scheine vergleichen: oben der echte, darunter der falsche. Antippen darf man auf beiden. Danebentippen kostet nur die Belohnung, und wer hängen bleibt, lässt
 * sich eine Stelle zeigen. So geht es auch mit dem Controller weiter.
 */
export function Scheine({ frage, regel, fehler, onTon, onFertig }: { frage: string; regel: string; fehler: readonly MerkmalId[]; onTon: (gut: boolean | null) => void; onFertig: (daneben: number, tipps: number) => void }) {
  const [da, setDa] = useState<readonly MerkmalId[]>([]);
  const [neben, setNeben] = useState<{ x: number; y: number; bild: number; nr: number } | null>(null);
  const zahl = useRef({ daneben: 0, tipps: 0 });
  const falsch: ReadonlySet<MerkmalId> = new Set(fehler);
  const offen = fehler.filter((id) => !da.includes(id));
  const fertig = offen.length === 0;
  const letzter = da.at(-1);
  const finden = (id: MerkmalId) => { onTon(true); setNeben(null); setDa([...da, id]); };
  const tippen = (e: Zeiger<SVGSVGElement>, bild: number) => {
    if (fertig) return;
    const k = e.currentTarget.getBoundingClientRect(); const mass = k.width / SCHEIN.b;
    const [x, y] = [(e.clientX - k.left) / mass, (e.clientY - k.top) / mass];
    const id = getroffen(offen, x, y, mass);
    if (id) { finden(id); return; }
    // Auf eine schon gefundene Stelle noch einmal zu tippen ist kein Fehler.
    if (getroffen(da, x, y, mass)) return;
    zahl.current.daneben += 1; onTon(false); setNeben({ x, y, bild, nr: zahl.current.daneben });
  };
  return (
    <div data-pad="karte" className="pointer-events-auto fixed inset-0 z-30 flex flex-col overflow-y-auto text-white" style={{ background: 'rgba(8,20,28,.94)', padding: 'max(.75rem, env(safe-area-inset-top)) max(.75rem, env(safe-area-inset-right)) max(.75rem, env(safe-area-inset-bottom)) max(.75rem, env(safe-area-inset-left))' }}>
      <div className="m-auto w-full max-w-xl landscape:max-w-5xl">
      <div className="flex items-start justify-between gap-3"><h2 className="text-xl font-black leading-tight">{frage}</h2><span className="shrink-0 rounded-full px-3 py-1 text-base font-black tabular-nums" style={{ background: fertig ? '#8fe3a4' : 'rgba(255,255,255,.14)', color: fertig ? '#17232a' : '#fff' }} aria-label={`${da.length} von ${fehler.length} Fehlern gefunden`}>{da.length}/{fehler.length}</span></div>
      <p className="mt-0.5 min-h-[2.6em] landscape:min-h-[1.4em] text-[15px] leading-snug text-white/90" role="status">{letzter ? MERKMALE[letzter].klar : regel}</p>
      <div className="mt-1.5 grid gap-2 landscape:grid-cols-2">
        {[0, 1].map((bild) => (
          <figure key={bild} className="min-w-0">
            <figcaption className="mb-0.5 text-sm font-black" style={{ color: bild ? '#ff9d8a' : '#8fe3a4' }}>{bild ? '✕ Falsch' : '✓ Echt'}</figcaption>
            <svg viewBox="0 0 360 180" className="block w-full rounded-lg" style={{ touchAction: 'manipulation', cursor: 'pointer' }} role="img" aria-label={bild ? 'Der falsche Schein' : 'Der echte Schein'} onPointerDown={(e) => tippen(e, bild)}>
              <defs><linearGradient id="lc-schein" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#cfe6d6" /><stop offset=".5" stopColor="#f3ead0" stopOpacity=".6" /><stop offset="1" stopColor="#bcd9dc" /></linearGradient></defs>
              <Schein falsch={bild ? falsch : KEINER} />
              {da.map((id) => <circle key={id} cx={MERKMALE[id].x} cy={MERKMALE[id].y} r={DAUMEN - 4} fill="none" stroke={bild ? '#e8302a' : '#1f9a4a'} strokeWidth="4" strokeDasharray={bild ? undefined : '7 4'} />)}
              {neben && neben.bild === bild && <path key={neben.nr} d={`M${neben.x - 8} ${neben.y - 8}l16 16m0-16l-16 16`} stroke="#5a2a2a" strokeWidth="4" strokeLinecap="round" />}
            </svg>
          </figure>))}
      </div>
      <div className="mt-2.5 flex">
        {!fertig && <button type="button" data-haupt="ja" onClick={() => { zahl.current.tipps += 1; finden(offen[0]!); }} className="w-full rounded-xl px-4 text-lg font-black" style={{ minHeight: 48, touchAction: 'manipulation', background: '#2b3a44', color: '#fff' }}>Zeig mir einen</button>}
        {fertig && <button type="button" data-haupt="ja" onClick={() => onFertig(zahl.current.daneben, zahl.current.tipps)} className="w-full rounded-xl px-4 text-lg font-black" style={{ minHeight: 54, touchAction: 'manipulation', background: '#ffb648', color: '#17232a' }}>Alle gefunden. Weiter</button>}
      </div>
      </div>
    </div>
  );
}
