import type { CSSProperties } from 'react';
import type { Ort } from './orte';

/** Alles Gezeichnete. Ein Feld ist `F` groß; gezeichnet wird von seiner oberen linken Ecke aus. */
export const F = 40;
/** So hoch steht die Erde über dem Boden. */
const WAND = 7;
const P = (p: readonly (readonly [number, number])[]) => `M${p.map((q) => q.join(',')).join(' L')} Z`;
/** Streuwert aus der Feldnummer: gleiche Stelle, gleiches Aussehen. */
export const streu = (i: number, k = 0) => {
  const s = Math.sin(i * 12.9898 + k * 78.233 + 4.1) * 43758.5453;
  return s - Math.floor(s);
};

const STEINE = [
  ['#ffd0da', '#ff5c83', '#c22755', '#7e1236'],
  ['#c9ffe4', '#3ee3a0', '#129a6b', '#07593f'],
  ['#cfeaff', '#4fb4ff', '#1f6fd6', '#0d3c86'],
  ['#f2d6ff', '#c879ff', '#8a3cd6', '#4d1a86'],
] as const;

/** Ein Kristall. Vier Farben, vier Schliffe: Es soll sich lohnen, sie anzusehen. */
export function Kristall({ art, riese = false }: { art: number; riese?: boolean }) {
  if (riese)
    return (
      <g strokeLinejoin="round">
        <path d={P([[20, 2], [27, 11], [25, 34], [14, 34], [12, 12]])} fill="#ffc93a" stroke="#7a4a00" strokeWidth={1.4} />
        <path d={P([[20, 2], [12, 12], [14, 34], [19, 34], [18.5, 13]])} fill="#fff0ae" />
        <path d={P([[27, 11], [25, 34], [21.5, 34], [22, 14]])} fill="#dc8f12" />
        <path d={P([[8, 14], [13, 21], [14, 35], [7, 35], [3, 21]])} fill="#ffb02e" stroke="#7a4a00" strokeWidth={1.4} />
        <path d={P([[8, 14], [3, 21], [7, 35], [9.5, 35], [8, 22]])} fill="#ffe48a" />
        <path d={P([[32, 14], [37, 21], [33, 35], [25, 35], [27, 21]])} fill="#f09a1c" stroke="#7a4a00" strokeWidth={1.4} />
        <path d={P([[32, 14], [27, 21], [25, 35], [29, 35], [31, 22]])} fill="#ffd766" />
      </g>
    );
  const [hell, mitte, dunkel, rand] = STEINE[art % 4]!;
  const kante = { stroke: rand, strokeWidth: 1.4, strokeLinejoin: 'round' as const };
  if (art % 4 === 0)
    return (
      <g>
        <path d={P([[7, 16], [13, 9], [27, 9], [33, 16], [20, 33]])} fill={mitte} {...kante} />
        <path d={P([[13, 9], [27, 9], [25, 16], [15, 16]])} fill={hell} />
        <path d={P([[15, 16], [25, 16], [20, 33]])} fill={hell} opacity={0.55} />
        <path d={P([[25, 16], [33, 16], [20, 33]])} fill={dunkel} />
      </g>
    );
  if (art % 4 === 1)
    return (
      <g>
        <path d={P([[20, 6], [32, 13], [32, 27], [20, 34], [8, 27], [8, 13]])} fill={mitte} {...kante} />
        <path d={P([[32, 13], [32, 27], [20, 34], [20, 28], [26.5, 24], [26.5, 16]])} fill={dunkel} />
        <path d={P([[20, 6], [8, 13], [8, 27], [13.5, 24], [13.5, 16], [20, 12]])} fill={hell} opacity={0.8} />
        <path d={P([[20, 12], [26.5, 16], [26.5, 24], [20, 28], [13.5, 24], [13.5, 16]])} fill={hell} opacity={0.45} />
      </g>
    );
  if (art % 4 === 2)
    return (
      <g>
        <path d={P([[20, 5], [27, 14], [25, 33], [15, 33], [13, 14]])} fill={mitte} {...kante} />
        <path d={P([[20, 5], [13, 14], [15, 33], [18.5, 33], [18, 15]])} fill={hell} />
        <path d={P([[27, 14], [25, 33], [22, 33], [23, 16]])} fill={dunkel} />
        <path d={P([[31, 19], [35, 24], [33, 33], [27, 33], [28, 24]])} fill={mitte} {...kante} />
        <path d={P([[9, 21], [13, 26], [13, 33], [7, 33], [5, 26]])} fill={hell} {...kante} />
      </g>
    );
  return (
    <g>
      <path d={P([[20, 5], [33, 20], [20, 35], [7, 20]])} fill={mitte} {...kante} />
      <path d={P([[20, 5], [7, 20], [14, 20], [20, 13]])} fill={hell} />
      <path d={P([[33, 20], [20, 35], [20, 27], [26, 20]])} fill={dunkel} />
      <path d={P([[20, 13], [26, 20], [20, 27], [14, 20]])} fill={hell} opacity={0.6} />
    </g>
  );
}

export function Scherben() {
  return (
    <g strokeLinejoin="round" stroke="#3b3f4d" strokeWidth={1.2}>
      <path d={P([[6, 24], [13, 12], [17, 22], [12, 31]])} fill="#9aa1b3" />
      <path d={P([[22, 9], [31, 14], [26, 22], [20, 18]])} fill="#c0c6d4" />
      <path d={P([[22, 25], [33, 23], [30, 33], [21, 32]])} fill="#7d8498" />
      <path d="M10,9 L30,33 M30,9 L10,33" stroke="#ff5a5a" strokeWidth={3.4} strokeLinecap="round" fill="none" />
    </g>
  );
}

export function Fels({ i }: { i: number }) {
  return (
    <g transform={streu(i, 3) > 0.5 ? `translate(${F} 0) scale(-1 1)` : undefined} strokeLinejoin="round">
      <ellipse cx={20} cy={33} rx={17} ry={4} fill="#000" opacity={0.35} />
      <path d={P([[4, 31], [6, 17], [14, 7], [25, 5], [34, 14], [37, 28], [32, 34], [10, 35]])} fill="#6b7080" stroke="#2d303b" strokeWidth={1.5} />
      <path d={P([[6, 17], [14, 7], [25, 5], [21, 14], [11, 19]])} fill="#a9aebd" />
      <path d={P([[21, 14], [25, 5], [34, 14], [37, 28], [27, 25]])} fill="#858a9b" />
      <path d="M11,19 L15,28 L27,25" stroke="#454958" strokeWidth={1.3} fill="none" />
    </g>
  );
}

export function Nebel() {
  return (
    <g>
      <path d="M8,27 a6.5,6.5 0 0 1 1,-12.8 a9,9 0 0 1 16.6,-2.6 a7.6,7.6 0 0 1 7.4,15.4 Z" fill="#c9d3ea" opacity={0.5} />
      <text x={20} y={25.5} textAnchor="middle" fontSize={16} fontWeight={900} fill="#fff" opacity={0.9}>?</text>
    </g>
  );
}

type Offen = (dx: number, dy: number) => boolean;
/** Umriss eines Erdstücks: rund, wo es an zwei Seiten frei steht, sonst nahtlos am Nachbarn. */
function umriss(offen: Offen): string {
  const r = 11;
  const [o, u, l, re] = [offen(0, -1), offen(0, 1), offen(-1, 0), offen(1, 0)];
  const [lo, ro, ru, lu] = [o && l ? r : 0, o && re ? r : 0, u && re ? r : 0, u && l ? r : 0];
  return `M${lo},0 H${F - ro} Q${F},0 ${F},${ro} V${F - ru} Q${F},${F} ${F - ru},${F} H${lu} Q0,${F} 0,${F - lu} V${lo} Q0,0 ${lo},0 Z`;
}

/** Zwei Durchgänge für das ganze Feld: erst alle Vorderseiten, dann alle Oberseiten. Sonst ragte eine Wand über den Nachbarn. */
export function ErdWand({ offen, ort }: { offen: Offen; ort: Ort }) {
  const d = umriss(offen);
  return (
    <>
      <path d={d} transform={`translate(0 ${WAND + 5})`} fill="#000" opacity={0.28} />
      <path d={d} transform={`translate(0 ${WAND})`} fill={ort.block[1]} />
    </>
  );
}
export function ErdDecke({ i, offen, ort, hell }: { i: number; offen: Offen; ort: Ort; hell: boolean }) {
  const d = umriss(offen);
  const [x, y] = [7 + streu(i) * 18, 9 + streu(i, 1) * 16];
  return (
    <>
      <path d={d} fill={ort.block[0]} />
      <path d={d} fill={streu(i, 2) > 0.5 ? '#fff' : '#000'} opacity={streu(i, 4) * 0.09} />
      {/* Fugen: Man muss die Felder einzeln zählen können. */}
      <path d={`M1.2,${F - 1.2} V1.2 H${F - 1.2}`} stroke={ort.block[2]} strokeWidth={2} opacity={0.6} fill="none" />
      <path d={`M${F - 0.8},1 V${F - 0.8} H1`} stroke={ort.block[1]} strokeWidth={2} opacity={0.75} fill="none" />
      <ellipse cx={x} cy={y} rx={4.6} ry={3.1} fill={ort.block[1]} opacity={0.55} />
      <ellipse cx={x - 0.8} cy={y - 1} rx={3.4} ry={2} fill={ort.block[2]} opacity={0.6} />
      <circle cx={F - x * 0.9} cy={F - y * 0.9} r={1.9} fill={ort.block[1]} opacity={0.6} />
      {hell && <path d={d} fill="#fff" opacity={0.34} />}
    </>
  );
}

/** Funken um einen geborgenen Kristall. */
export function Funken({ farbe }: { farbe: string }) {
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle key={k} className="gem-funke" cx={20} cy={20} r={2.6} fill={k % 2 ? '#fff' : farbe} style={{ '--fx': `${Math.cos(k * 1.047) * 25}px`, '--fy': `${Math.sin(k * 1.047) * 25}px` } as CSSProperties} />
      ))}
    </>
  );
}

/** Die Höhle hinter dem Spiel. Steht still. */
export function Hoehle({ ort }: { ort: Ort }) {
  const zapfen = [0, 34, 70, 118, 160, 214, 262, 300, 344, 380];
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="gd-himmel" x1="0" y1="0" x2="0" y2="1">
          {ort.himmel.map((f, i) => <stop key={i} offset={i / 2} stopColor={f} />)}
        </linearGradient>
        <radialGradient id="gd-licht">
          <stop offset="0" stopColor={ort.licht} stopOpacity={0.5} />
          <stop offset="1" stopColor={ort.licht} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={400} height={800} fill="url(#gd-himmel)" />
      <ellipse cx={200} cy={330} rx={330} ry={340} fill="url(#gd-licht)" />
      <path d={`M0,0 H400 V20 ${[...zapfen].reverse().map((x, k) => `L${x + 24},${18 + streu(k) * 12} L${x + 8},${38 + streu(k, 1) * 62}`).join(' ')} L0,24 Z`} fill={ort.fels} opacity={0.8} />
      <path d="M0,800 V610 L26,640 L40,700 L82,724 L130,762 L200,778 L280,758 L322,716 L362,696 L378,630 L400,600 V800 Z" fill={ort.fels} opacity={0.85} />
      {[[6, 736, 1.3, 1], [346, 734, 1.4, 2], [60, 758, 0.9, 3], [300, 760, 0.9, 0]].map(([x, y, g, a]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${g})`} opacity={0.6}>
          <ellipse cx={20} cy={24} rx={26} ry={24} fill="url(#gd-licht)" />
          <Kristall art={a!} />
        </g>
      ))}
    </svg>
  );
}

export const Schaufel = () => (
  <g fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
    <path d="M13,11 L20,4 M18,2.5 L21.5,6" />
    <path d="M13.5,10.5 L15.5,12.5 C15,17 10,21 3,21 C3,14 7,9 11.500,8.500 Z" fill="currentColor" />
  </g>
);
