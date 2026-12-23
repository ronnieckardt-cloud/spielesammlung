import { memo } from 'react';
import type { ReactNode } from 'react';

/**
 * Die Welt hinter einem Spiel: gemalter Himmel, unten eine Landschaft, oben ein Vorhang, Laternen oder Sterne.
 *
 * Gehört als **erstes Kind** in eine `.spielseite` mit der Klasse `.mit-kulisse` (index.css): Die sorgt für helle
 * Schrift, durchscheinende Flächen und einen kräftigen Brettrahmen. Alles steht still, damit nichts vom Brett ablenkt.
 */
export type KulissenArt = 'weltall' | 'garten' | 'meer' | 'zirkus' | 'theater' | 'berge' | 'nordlicht' | 'hoehle' | 'stadt' | 'spuk' | 'labor' | 'kueche' | 'studio' | 'bibliothek' | 'bambus' | 'konzert';

/** Feste Streuung in 0…1 aus einer Zahl. Reine Dekoration, muss nur bei jedem Bild gleich sein. */
const streu = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const viele = (n: number, malen: (i: number, a: number, b: number, c: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => malen(i, streu(i * 3 + 1), streu(i * 3 + 2), streu(i * 3 + 3)));

const Sterne = ({ n = 46, hoehe = 420 }: { n?: number; hoehe?: number }) => (
  <g fill="#fff">{viele(n, (i, a, b, c) => <circle key={i} cx={a * 400} cy={b * hoehe} r={0.6 + c * 1.5} opacity={0.35 + c * 0.6} />)}</g>
);
const Lampions = ({ farben }: { farben: readonly string[] }) => (
  <g>
    <path d="M-10,10 Q100,62 200,26 T410,14" fill="none" stroke="#1b1020" strokeWidth="2" />
    {[[18, 23], [62, 38], [106, 41], [150, 35], [194, 27], [238, 20], [282, 17], [326, 17], [370, 16]].map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y! + 8} r="15" fill={farben[i % farben.length]} opacity=".22" />
        <circle cx={x} cy={y! + 8} r="6.500" fill={farben[i % farben.length]} />
        <circle cx={x! - 2} cy={y! + 6} r="2" fill="#fff" opacity=".8" />
      </g>
    ))}
  </g>
);
const Tanne = ({ x, y, h, farbe }: { x: number; y: number; h: number; farbe: string }) => (
  <path d={`M${x},${y - h} l${h * 0.16},${h * 0.34} h${-h * 0.06} l${h * 0.16},${h * 0.3} h${-h * 0.07} l${h * 0.17},${h * 0.36} h${-h * 0.72} l${h * 0.17},${-h * 0.36} h${-h * 0.07} l${h * 0.16},${-h * 0.3} h${-h * 0.06} Z`} fill={farbe} />
);
const Kristall = ({ x, y, h, w, farbe, dreh = 0 }: { x: number; y: number; h: number; w: number; farbe: string; dreh?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${dreh})`}>
    <path d={`M${-w / 2},0 V${-h * 0.75} L0,${-h} L${w / 2},${-h * 0.75} V0 Z`} fill={farbe} />
    <path d={`M${-w / 2},0 V${-h * 0.75} L0,${-h} L${-w * 0.08},${-h * 0.7} V0 Z`} fill="#fff" opacity=".28" />
    <path d={`M${w * 0.24},0 V${-h * 0.72} L${w / 2},${-h * 0.75} V0 Z`} fill="#000" opacity=".25" />
  </g>
);

type Bild = { grund: string; oben?: ReactNode; unten: ReactNode };
const Bambus = ({ x, d, farbe, seite = 1 }: { x: number; d: number; farbe: string; seite?: number }) => (
  <g>
    <path d={`M${x},-10 V720`} stroke={farbe} strokeWidth={d} />
    <path d={`M${x - d * 0.26},-10 V720`} stroke="#fff" strokeOpacity=".28" strokeWidth={d * 0.16} />
    {[60, 168, 276, 384, 492, 600].map((y) => (
      <g key={y}>
        <path d={`M${x - d * 0.6},${y + x % 40} h${d * 1.2}`} stroke="#0f4a2f" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
        <path d={`M${x + seite * d * 0.5},${y + x % 40 - 4} q${seite * 22},-26 ${seite * 46},-10 q${-seite * 24},14 ${-seite * 46},10 q${seite * 16},14 ${seite * 32},34 q${-seite * 30},-8 ${-seite * 32},-34 Z`} fill={farbe} />
      </g>
    ))}
  </g>
);

const BILDER: Record<KulissenArt, Bild> = {
  bambus: {
    grund: 'linear-gradient(180deg, #ffc6d3 0%, #ffe3cf 24%, #b9dcb0 52%, #3f8f63 100%)',
    oben: (
      <>
        <circle cx="286" cy="118" r="52" fill="#fff" opacity=".35" />
        <circle cx="286" cy="118" r="37" fill="#ff7f6b" />
        <path d="M0,330 Q90,200 170,270 Q250,170 400,300 V420 H0 Z" fill="#8fbfae" opacity=".7" />
        <Bambus x={14} d={20} farbe="#3f9b56" /><Bambus x={47} d={12} farbe="#6bb765" /><Bambus x={388} d={22} farbe="#37904f" seite={-1} /><Bambus x={350} d={11} farbe="#74bd6c" seite={-1} />
      </>
    ),
    unten: (
      <>
        <path d="M0,176 Q110,128 220,164 T400,142 V360 H0 Z" fill="#5aa866" />
        <g transform="translate(286 186)">
          <path d="M-5,0 V-34 H5 V0 Z M-20,0 h40 v7 h-40 Z" fill="#b9b6a8" />
          <path d="M-15,-34 h30 v-19 h-30 Z" fill="#d8d5c8" /><path d="M-8,-37 h16 v-13 h-16 Z" fill="#ffcf5c" />
          <path d="M-29,-52 Q0,-60 29,-52 Q12,-72 0,-78 Q-12,-72 -29,-52 Z" fill="#8e8b7e" />
        </g>
        <path d="M0,226 Q130,184 260,222 T400,206 V360 H0 Z" fill="#358a58" />
        <path d="M60,306 Q120,262 214,276 T372,296 Q352,344 214,346 T60,306 Z" fill="#3aa6b9" />
        <path d="M96,304 q40,-10 80,-2 M214,322 q44,-9 90,-2" stroke="#d5f7fb" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7" />
        {viele(26, (i, a, b, c) => <path key={i} d={`M${a * 400},${238 + b * 110} q7,-9 14,0 q-7,7 -14,0 Z`} fill={c > 0.5 ? '#ffd3de' : '#ff9fb8'} transform={`rotate(${c * 90} ${a * 400} ${238 + b * 110})`} />)}
      </>
    ),
  },
  konzert: {
    grund: 'radial-gradient(80% 40% at 50% 8%, #ff5fa288, transparent 70%), linear-gradient(180deg, #2a0f52 0%, #4b1a7a 40%, #1d0d3f 100%)',
    oben: (
      <>
        <g fill="#fff" opacity=".13">
          <path d="M40,0 L-60,560 H70 Z M120,0 L90,600 H230 Z M280,0 L170,600 H310 Z M360,0 L330,560 H460 Z" />
        </g>
        <path d="M-5,6 H405 V22 H-5 Z" fill="#150a2c" />
        <path d="M0,6 L20,22 L40,6 L60,22 L80,6 L100,22 L120,6 L140,22 L160,6 L180,22 L200,6 L220,22 L240,6 L260,22 L280,6 L300,22 L320,6 L340,22 L360,6 L380,22 L400,6" stroke="#5d4791" strokeWidth="2" fill="none" />
        {[40, 120, 280, 360].map((x, i) => (
          <g key={x}><path d={`M${x - 11},20 h22 l4,18 h-30 Z`} fill="#0c0620" /><ellipse cx={x} cy="38" rx="15" ry="5" fill={['#ffd766', '#ff7ab8', '#7de3ff', '#9dff8a'][i]} /></g>
        ))}
      </>
    ),
    unten: (
      <>
        {[[18, 210], [382, 210]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <rect x="-34" y="0" width="68" height="104" rx="6" fill="#120826" stroke="#5d4791" strokeWidth="2" />
            <circle cx="0" cy="68" r="25" fill="#2b1a52" stroke="#7a5fc0" strokeWidth="3" /><circle cx="0" cy="68" r="9" fill="#7a5fc0" />
            <circle cx="0" cy="22" r="13" fill="#2b1a52" stroke="#7a5fc0" strokeWidth="2" />
          </g>
        ))}
        {viele(26, (i, a, b, c) => {
          const [x, y] = [i * 16.5 + a * 10 - 8, 318 + b * 22];
          return (
            <g key={i} fill={c > 0.5 ? '#0d0620' : '#170b33'}>
              <circle cx={x} cy={y} r="13" /><path d={`M${x - 19},360 q2,-34 19,-34 q17,0 19,34 Z`} />
              {c > 0.55 && <path d={`M${x - 14},${y + 20} l-4,-46 M${x + 14},${y + 20} l5,-44`} stroke="#0d0620" strokeWidth="7" strokeLinecap="round" />}
            </g>
          );
        })}
      </>
    ),
  },
  weltall: {
    grund: 'radial-gradient(90% 45% at 85% 18%, #a23bb8aa, transparent 70%), radial-gradient(90% 40% at 0% 55%, #2563ebaa, transparent 70%), linear-gradient(180deg, #160f3d, #2b1a6b 55%, #57206f)',
    oben: (
      <>
        <Sterne />
        <g transform="translate(338 74)">
          <circle r="25" fill="#ffb067" />
          <path d="M-24,-6 Q0,4 24,-8 M-24,6 Q0,15 23,5" stroke="#e07a3c" strokeWidth="5" fill="none" opacity=".8" />
          <path d="M-38,9 Q0,26 40,-9" stroke="#ffe3b3" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".9" />
        </g>
      </>
    ),
    unten: (
      <>
        <path d="M0,250 Q90,200 200,232 T400,214 V360 H0 Z" fill="#7a3f9d" />
        <path d="M0,290 Q120,246 230,280 T400,262 V360 H0 Z" fill="#54297f" />
        {[[58, 268, 26], [150, 312, 17], [318, 282, 30], [250, 330, 20], [380, 336, 16]].map(([x, y, r], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={r} ry={r! * 0.36} fill="#3a1a5f" />
            <path d={`M${x! - r!},${y} a${r},${r! * 0.36} 0 0 0 ${r! * 2},0`} fill="none" stroke="#b57be0" strokeWidth="2.500" />
          </g>
        ))}
      </>
    ),
  },
  garten: {
    grund: 'linear-gradient(180deg, #1583c9 0%, #4bb3e6 34%, #9fdc9a 62%, #3f9a3b 100%)',
    oben: (
      <>
        <circle cx="342" cy="66" r="62" fill="#fff3a8" opacity=".3" />
        <circle cx="342" cy="66" r="34" fill="#ffe066" />
        <g fill="#fff" opacity=".85">
          <path d="M22,96 a18,18 0 0 1 30,-14 a24,24 0 0 1 44,6 a15,15 0 0 1 8,28 H30 a13,13 0 0 1 -8,-20 Z" />
          <path d="M196,58 a12,12 0 0 1 20,-9 a16,16 0 0 1 29,4 a10,10 0 0 1 5,18 H201 a9,9 0 0 1 -5,-13 Z" opacity=".8" />
        </g>
      </>
    ),
    unten: (
      <>
        <path d="M0,130 Q80,70 180,116 T400,92 V360 H0 Z" fill="#7cc95e" />
        <path d="M0,190 Q120,140 240,180 T400,162 V360 H0 Z" fill="#55ad45" />
        <g fill="#f8f3e2" stroke="#c9bfa0" strokeWidth="1.500">
          <path d="M-5,232 H405 V240 H-5 Z M-5,258 H405 V266 H-5 Z" />
          {viele(17, (i) => <path key={i} d={`M${i * 25 - 2},284 V222 l7,-9 l7,9 V284 Z`} />)}
        </g>
        <path d="M0,280 Q100,262 200,278 T400,272 V360 H0 Z" fill="#2f8a35" />
        {viele(22, (i, a, b) => {
          const [x, y] = [i * 18.5 + a * 12, 296 + b * 54];
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M0,0 V12" stroke="#1d6426" strokeWidth="2" />
              {[0, 72, 144, 216, 288].map((w) => <circle key={w} cx={Math.cos((w * Math.PI) / 180) * 4} cy={Math.sin((w * Math.PI) / 180) * 4} r="3.200" fill={['#ff7aa8', '#ffe066', '#fff', '#c79bff'][i % 4]} />)}
              <circle r="2.400" fill={i % 4 === 1 ? '#f97316' : '#ffb703'} />
            </g>
          );
        })}
      </>
    ),
  },
  meer: {
    grund: 'linear-gradient(180deg, #1fb6d9 0%, #0b7fc0 38%, #094a94 72%, #0a2f66 100%)',
    oben: (
      <g fill="#fff">
        <path d="M40,-10 L-30,420 H50 L95,-10 Z M150,-10 L120,440 H210 L200,-10 Z M270,-10 L300,420 H400 L330,-10 Z" opacity=".09" />
        {viele(26, (i, a, b, c) => <circle key={i} cx={a * 400} cy={30 + b * 380} r={2 + c * 6} fillOpacity=".12" stroke="#fff" strokeOpacity=".5" />)}
      </g>
    ),
    unten: (
      <>
        <path d="M0,262 Q60,214 130,250 T290,236 T400,252 V360 H0 Z" fill="#0a3d78" />
        {[[26, 150, '#1aa37a'], [48, 108, '#21c08e'], [372, 160, '#21c08e'], [350, 112, '#1aa37a'], [388, 90, '#14805f']].map(([x, h, f], i) => (
          <path key={i} d={`M${x},340 q-16,${-(h as number) / 4} 0,${-(h as number) / 2} t0,${-(h as number) / 2}`} stroke={f as string} strokeWidth="11" strokeLinecap="round" fill="none" />
        ))}
        <path d="M0,316 Q100,284 200,312 T400,300 V360 H0 Z" fill="#e7c98a" />
        <path d="M0,316 Q100,284 200,312 T400,300 V308 Q300,328 200,320 T0,324 Z" fill="#fbe6b4" />
        <g stroke="#ff7a8a" strokeWidth="9" strokeLinecap="round" fill="none"><path d="M92,322 V276 M92,300 L74,280 M92,292 L112,268 M112,268 V256" /></g>
        <g stroke="#ff9f43" strokeWidth="8" strokeLinecap="round" fill="none"><path d="M306,322 V286 M306,306 L322,288 M306,300 L290,284" /></g>
        {[[150, 268, 1, '#ffd23f'], [252, 226, -1, '#ff8c5a']].map(([x, y, s, f], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s} 1)`}>
            <path d="M-14,0 L-26,-9 V9 Z" fill={f as string} /><ellipse rx="17" ry="10" fill={f as string} /><path d="M-3,-9 Q3,0 -3,9" stroke="#fff" strokeWidth="4" fill="none" /><circle cx="10" cy="-2" r="2" fill="#12213f" />
          </g>
        ))}
        <g transform="translate(206 332)" fill="#ff6b6b"><path d="M0,-13 L4,-4 L13,-4 L6,3 L9,12 L0,7 L-9,12 L-6,3 L-13,-4 L-4,-4 Z" stroke="#ff6b6b" strokeWidth="4" strokeLinejoin="round" /></g>
      </>
    ),
  },
  zirkus: {
    grund: 'radial-gradient(80% 45% at 50% 46%, #ffb34788, transparent 72%), linear-gradient(180deg, #3a1155 0%, #7c1f52 48%, #b5402f 100%)',
    oben: <><Sterne n={26} hoehe={220} /><Lampions farben={['#ffd23f', '#ff6b6b', '#5ce1e6', '#b9f36b']} /></>,
    unten: (
      <>
        <g transform="translate(66 236)">
          <path d="M0,-96 L-86,0 V110 H86 V0 Z" fill="#fff1d6" />
          {[-72, -24, 24, 72].map((x) => <path key={x} d={`M0,-96 L${x - 12},0 V110 H${x + 12} V0 Z`} fill="#e23b4e" />)}
          <path d="M-86,0 q12,18 24.500,0 q12,18 24.500,0 q12,18 24.500,0 q12,18 24.500,0 q12,18 24.500,0 q12,18 24.500,0 q12,18 25,0 Z" fill="#ffd23f" />
          <path d="M0,-96 V-122 l22,8 l-22,8" fill="#ffd23f" stroke="#6b1a2c" strokeWidth="2" />
        </g>
        <g transform="translate(330 196)" fill="none" stroke="#ffe3b3">
          <circle r="66" strokeWidth="5" /><circle r="44" strokeWidth="2" opacity=".6" />
          {viele(8, (i) => {
            const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
            return <g key={i}><path d={`M0,0 L${c * 66},${s * 66}`} strokeWidth="2.500" /><circle cx={c * 66} cy={s * 66 + 9} r="9" fill={['#ffd23f', '#5ce1e6', '#ff6b6b', '#b9f36b'][i % 4]} stroke="none" /></g>;
          })}
          <path d="M0,0 L-38,130 M0,0 L38,130" strokeWidth="6" />
        </g>
        <path d="M0,318 Q200,296 400,318 V360 H0 Z" fill="#4a1430" />
      </>
    ),
  },
  theater: {
    grund: 'radial-gradient(70% 50% at 50% 45%, #ff8f5a66, transparent 75%), linear-gradient(180deg, #5b1030 0%, #8c1a3a 60%, #4d0d28 100%)',
    oben: (
      <>
        <path d="M150,0 L40,520 H360 L250,0 Z" fill="#ffe9b0" opacity=".1" />
        {[[0, 1], [400, -1]].map(([x, s]) => (
          <g key={x} transform={`translate(${x} 0) scale(${s} 1)`}>
            <path d="M0,0 H92 Q78,130 34,190 Q44,420 22,700 H0 Z" fill="#c4213f" />
            <path d="M20,0 Q30,120 10,700 M46,0 Q50,110 24,186 M70,0 Q66,100 32,180" stroke="#7d0f28" strokeWidth="6" fill="none" opacity=".65" />
            <path d="M0,184 Q24,206 40,186" stroke="#ffd23f" strokeWidth="7" fill="none" />
          </g>
        ))}
        <path d="M0,0 H400 V30 Q366,64 333,30 Q300,64 267,30 Q234,64 200,30 Q167,64 133,30 Q100,64 67,30 Q34,64 0,30 Z" fill="#a51634" />
        <path d="M400,30 Q366,64 333,30 Q300,64 267,30 Q234,64 200,30 Q167,64 133,30 Q100,64 67,30 Q34,64 0,30" fill="none" stroke="#ffd23f" strokeWidth="5" />
      </>
    ),
    unten: (
      <>
        <path d="M0,276 H400 V360 H0 Z" fill="#a8642f" />
        <path d="M0,276 H400 V286 H0 Z" fill="#e0a05c" />
        {viele(9, (i) => <path key={i} d={`M${200 + (i - 4) * 38},286 L${200 + (i - 4) * 74},360`} stroke="#6e3c18" strokeWidth="2.500" />)}
        {viele(7, (i) => <g key={i}><path d={`M${i * 66 - 16},360 a18,17 0 0 1 36,0 Z`} fill="#5c2f10" /><ellipse cx={i * 66 + 2} cy="345" rx="11" ry="4" fill="#ffe9a6" /></g>)}
      </>
    ),
  },
  berge: {
    grund: 'linear-gradient(180deg, #2c2a7a 0%, #7b3f9e 34%, #ef6f6c 62%, #ffc46b 82%)',
    oben: <Sterne n={22} hoehe={150} />,
    unten: (
      <>
        <circle cx="200" cy="120" r="78" fill="#fff0b0" opacity=".35" /><circle cx="200" cy="120" r="48" fill="#ffe28a" />
        <path d="M0,170 L60,96 L112,150 L176,70 L250,164 L312,92 L400,176 V360 H0 Z" fill="#b8558f" />
        <path d="M176,70 L156,96 L170,92 L180,102 L192,90 Z M312,92 L298,108 L311,105 L324,108 Z M60,96 L46,113 L60,109 L73,111 Z" fill="#fff" opacity=".85" />
        <path d="M0,226 L74,160 L150,220 L236,150 L322,222 L400,170 V360 H0 Z" fill="#7a3a86" />
        <path d="M0,276 Q90,220 190,262 T400,240 V360 H0 Z" fill="#472768" />
        {viele(17, (i, a, b) => <Tanne key={i} x={i * 25 + a * 8} y={300 + b * 26} h={48 + a * 30} farbe={i % 2 ? '#2b1a4a' : '#36205c'} />)}
        <path d="M0,306 Q200,288 400,308 V360 H0 Z" fill="#23153d" />
      </>
    ),
  },
  nordlicht: {
    grund: 'linear-gradient(180deg, #071233 0%, #0d2b57 50%, #1f5d7a 100%)',
    oben: (
      <>
        <Sterne />
        <g fill="none" strokeLinecap="round">
          <path d="M-20,150 Q80,40 190,120 T420,60" stroke="#3df5b0" strokeWidth="46" opacity=".16" />
          <path d="M-20,130 Q80,20 190,100 T420,40" stroke="#6cf0ff" strokeWidth="24" opacity=".22" />
          <path d="M-20,220 Q110,120 230,190 T420,150" stroke="#b58cff" strokeWidth="38" opacity=".18" />
        </g>
      </>
    ),
    unten: (
      <>
        <path d="M0,220 L70,140 L140,214 L220,120 L310,212 L400,150 V360 H0 Z" fill="#174a6b" />
        <path d="M70,140 L46,168 L66,162 L80,172 L94,166 Z M220,120 L190,154 L214,148 L230,160 L248,150 Z" fill="#e6fbff" opacity=".8" />
        {viele(15, (i, a, b) => <Tanne key={i} x={i * 29 + a * 8} y={318 + b * 14} h={58 + a * 42} farbe={i % 2 ? '#0c2b42' : '#103a55'} />)}
        <path d="M0,310 Q100,288 210,306 T400,300 V360 H0 Z" fill="#dff4ff" /><path d="M0,330 Q120,312 240,328 T400,322 V360 H0 Z" fill="#b5dcf2" />
      </>
    ),
  },
  hoehle: {
    grund: 'radial-gradient(75% 42% at 50% 48%, #2f7be088, transparent 75%), linear-gradient(180deg, #0c1a46 0%, #17306f 50%, #1d1650 100%)',
    oben: <path d="M0,0 H400 V34 L382,78 L366,30 L340,56 L322,22 L292,38 L262,16 L226,30 L190,14 L160,34 L132,18 L104,50 L84,24 L56,92 L36,34 L16,66 L0,40 Z" fill="#0a1236" />,
    unten: (
      <>
        <path d="M0,250 L50,214 L110,262 L180,238 L260,268 L330,220 L400,254 V360 H0 Z" fill="#101a4c" />
        <Kristall x={38} y={330} h={128} w={38} farbe="#38bdf8" dreh={-8} /><Kristall x={74} y={336} h={84} w={28} farbe="#a78bfa" dreh={10} /><Kristall x={10} y={338} h={80} w={26} farbe="#f472b6" dreh={-18} />
        <Kristall x={352} y={330} h={140} w={40} farbe="#c084fc" dreh={7} /><Kristall x={316} y={336} h={78} w={26} farbe="#34d399" dreh={-10} /><Kristall x={386} y={336} h={92} w={28} farbe="#60a5fa" dreh={16} />
        <Kristall x={206} y={346} h={44} w={20} farbe="#fbbf24" dreh={-4} /><Kristall x={228} y={348} h={32} w={16} farbe="#f472b6" dreh={12} />
        <path d="M0,330 Q60,310 120,334 T260,336 T400,324 V360 H0 Z" fill="#080e2c" />
      </>
    ),
  },
  stadt: {
    grund: 'radial-gradient(90% 40% at 50% 62%, #ff4fa388, transparent 75%), linear-gradient(180deg, #100a33 0%, #3a1266 52%, #a02a7c 100%)',
    oben: <><Sterne n={34} hoehe={260} /><circle cx="200" cy="38" r="26" fill="#fff3d0" /><circle cx="211" cy="31" r="23" fill="#190b40" /></>,
    unten: (
      <>
        <path d="M0,360 V170 H34 V120 H70 V190 H96 V90 H112 V70 H120 V90 H138 V176 H170 V140 H206 V200 H232 V104 H270 V160 H300 V80 H336 V186 H362 V130 H400 V360 Z" fill="#4a1a78" />
        <path d="M0,360 V240 H46 V206 H92 V256 H128 V190 H166 V268 H210 V220 H250 V250 H282 V200 H326 V262 H360 V226 H400 V360 Z" fill="#1c0d40" />
        {viele(70, (i, a, b, c) => {
          const [x, y] = [Math.floor(a * 40) * 10 + 3, 274 + Math.floor(b * 8) * 10];
          return <rect key={i} x={x} y={y} width="4.500" height="6" fill={c > 0.66 ? '#5ce1e6' : c > 0.33 ? '#ffd23f' : '#ff7ac6'} opacity=".85" />;
        })}
        {[[46, 206, '#5ce1e6'], [128, 190, '#ff7ac6'], [282, 200, '#ffd23f']].map(([x, y, f]) => <path key={x} d={`M${x},${y} h${x === 46 ? 46 : x === 128 ? 38 : 44}`} stroke={f as string} strokeWidth="4" />)}
      </>
    ),
  },
  spuk: {
    grund: 'radial-gradient(60% 34% at 74% 14%, #ffe9a655, transparent 75%), linear-gradient(180deg, #1c1147 0%, #3c2a7a 48%, #1f5a55 100%)',
    oben: <><Sterne n={24} hoehe={260} /><circle cx="308" cy="78" r="38" fill="#ffeec2" /><g fill="#e8cf94"><circle cx="296" cy="68" r="8" /><circle cx="320" cy="90" r="6" /><circle cx="318" cy="62" r="4" /></g>
      {[[90, 96, 1], [150, 62, 0.7], [230, 130, 0.6]].map(([x, y, s]) => <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0,0 q-8,-14 -26,-10 q8,4 6,14 q8,-4 12,4 q3,-5 8,-1 q5,-4 8,1 q4,-8 12,-4 q-2,-10 6,-14 q-18,-4 -26,10 Z" fill="#120a30" />)}</>,
    unten: (
      <>
        <path d="M0,240 Q120,180 220,226 T400,206 V360 H0 Z" fill="#2a2360" />
        <path d="M282,226 V150 l-10,2 L304,110 l32,42 l-10,-2 V120 h12 V104 l12,-16 l12,16 V226 Z" fill="#140d36" />
        <g fill="#ffd23f"><rect x="296" y="164" width="12" height="16" rx="6" /><rect x="344" y="116" width="8" height="12" rx="4" /><rect x="318" y="196" width="10" height="16" rx="5" /></g>
        {[[34, 1], [366, -1]].map(([x, s]) => <path key={x} transform={`translate(${x} 330) scale(${s} 1)`} d="M-10,10 Q-4,-60 -14,-120 M-6,-40 Q24,-70 30,-108 M-10,-80 Q-34,-100 -36,-132 M20,-82 Q38,-88 48,-102" stroke="#0f0828" strokeWidth="9" fill="none" strokeLinecap="round" />)}
        <path d="M0,300 Q100,276 200,296 T400,290 V360 H0 Z" fill="#0f0828" />
        {[[108, 306], [160, 314], [246, 306]].map(([x, y], i) => i === 1
          ? <g key={x} transform={`translate(${x} ${y})`}><ellipse rx="17" ry="14" fill="#f97316" /><ellipse rx="7" ry="14" fill="#fb923c" /><path d="M-9,-3 l4,-5 l4,5 Z M1,-3 l4,-5 l4,5 Z M-10,4 q10,9 20,0 Z" fill="#ffe066" /><path d="M0,-13 q0,-7 6,-7" stroke="#3f7d2c" strokeWidth="4" fill="none" /></g>
          : <path key={x} d={`M${x! - 14},${y! + 16} V${y! - 12} a14,14 0 0 1 28,0 V${y! + 16} Z`} fill="#6b6799" />)}
      </>
    ),
  },
  labor: {
    grund: 'radial-gradient(80% 45% at 50% 42%, #7ef0e055, transparent 75%), linear-gradient(180deg, #1c5f8c 0%, #2b8aa5 55%, #255a86 100%)',
    oben: (
      <>
        <g stroke="#fff" strokeOpacity=".09" strokeWidth="1.500">{viele(9, (i) => <path key={i} d={`M${i * 50},0 V700`} />)}{viele(14, (i) => <path key={i} d={`M0,${i * 50} H400`} />)}</g>
        <g fill="#fff" opacity=".18"><path d="M50,150 l22,-13 l22,13 v26 l-22,13 l-22,-13 Z M94,150 l22,-13 l22,13 v26 l-22,13 l-22,-13 Z M330,100 l18,-10 l18,10 v21 l-18,10 l-18,-10 Z" /></g>
      </>
    ),
    unten: (
      <>
        <path d="M0,292 H400 V360 H0 Z" fill="#e8eef5" /><path d="M0,292 H400 V304 H0 Z" fill="#fff" /><path d="M0,304 H400 V310 H0 Z" fill="#a9bccd" />
        <g transform="translate(44 292)"><path d="M-9,-96 H9 V-58 L34,-8 Q36,0 28,0 H-28 Q-36,0 -34,-8 L-9,-58 Z" fill="#fff" fillOpacity=".3" stroke="#fff" strokeWidth="3" /><path d="M-19,-38 H19 L33,-8 Q34,-2 28,-2 H-28 Q-34,-2 -33,-8 Z" fill="#ff6bb0" /><circle cx="-6" cy="-18" r="4" fill="#fff" opacity=".6" /><circle cx="9" cy="-26" r="3" fill="#fff" opacity=".6" /></g>
        <g transform="translate(352 292)"><rect x="-11" y="-92" width="22" height="36" fill="#fff" fillOpacity=".3" stroke="#fff" strokeWidth="3" /><circle cy="-32" r="32" fill="#fff" fillOpacity=".3" stroke="#fff" strokeWidth="3" /><path d="M-30,-28 a30,30 0 0 0 60,0 Z" fill="#8df05a" /></g>
      </>
    ),
  },
  kueche: {
    grund: 'radial-gradient(80% 45% at 50% 45%, #fff3c488, transparent 75%), linear-gradient(180deg, #2f9c95 0%, #52b9a6 60%, #2c8b85 100%)',
    oben: (
      <>
        <g fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2">{viele(15, (i) => <path key={i} d={`M0,${i * 48} H400 ${viele(9, (k) => `M${k * 50 + (i % 2) * 25},${i * 48} v48`).join(' ')}`} />)}</g>
        <path d="M30,22 H370" stroke="#7a4a22" strokeWidth="7" strokeLinecap="round" />
        <g strokeWidth="6" strokeLinecap="round"><path d="M62,22 V68" stroke="#d8dee6" /><ellipse cx="62" cy="80" rx="12" ry="15" fill="#d8dee6" /><path d="M334,22 V64" stroke="#d8dee6" /><circle cx="334" cy="84" r="20" fill="#39424e" /></g>
      </>
    ),
    unten: (
      <>
        <path d="M0,284 H400 V360 H0 Z" fill="#c98a4b" /><path d="M0,284 H400 V298 H0 Z" fill="#f0be82" />
        <path d="M0,322 H400 M60,298 V322 M210,298 V322 M330,298 V322 M130,322 V360 M280,322 V360" stroke="#8f5a29" strokeWidth="2.500" />
        <g transform="translate(46 284)"><path d="M-24,0 L-30,-40 H30 L24,0 Z" fill="#e2574c" /><path d="M-33,-46 H33 V-36 H-33 Z" fill="#f27b6f" />{[-20, -6, 8, 20].map((x) => <path key={x} d={`M${x},-46 q${x / 2 - 6},-26 ${x / 3},-44 q10,20 2,44`} fill="#3f9d46" />)}</g>
        <g transform="translate(348 284)"><rect x="-22" y="-52" width="44" height="52" rx="8" fill="#fff" fillOpacity=".85" /><rect x="-26" y="-62" width="52" height="13" rx="5" fill="#7a4a22" /><path d="M-22,-24 H22 V-8 Q22,0 14,0 H-14 Q-22,0 -22,-8 Z" fill="#f4b942" /></g>
      </>
    ),
  },
  studio: {
    grund: 'radial-gradient(70% 38% at 50% 58%, #4f7bff99, transparent 75%), linear-gradient(180deg, #0c1250 0%, #2a2f9e 52%, #0f1452 100%)',
    oben: (
      <>
        <g fill="#fff"><path d="M60,20 L-60,560 H120 Z" opacity=".09" /><path d="M340,20 L280,560 H460 Z" opacity=".09" /><path d="M200,20 L110,640 H290 Z" opacity=".1" /></g>
        <path d="M0,10 H400 M0,26 H400" stroke="#0a0e38" strokeWidth="5" />
        <path d={viele(20, (i) => `M${i * 20},26 l10,-16 l10,16`).join(' ')} stroke="#0a0e38" strokeWidth="3" fill="none" />
        {[60, 130, 200, 270, 340].map((x, i) => <g key={x} transform={`translate(${x} 26)`}><path d="M-10,0 H10 L14,20 H-14 Z" fill="#070a2b" /><ellipse cy="21" rx="14" ry="5" fill={i % 2 ? '#ff8ad1' : '#ffe27a'} /></g>)}
      </>
    ),
    unten: (
      <>
        <ellipse cx="200" cy="262" rx="260" ry="74" fill="#0a0e3c" /><ellipse cx="200" cy="250" rx="250" ry="66" fill="#3a46c9" /><ellipse cx="200" cy="250" rx="250" ry="66" fill="none" stroke="#ffd54a" strokeWidth="5" />
        <ellipse cx="200" cy="246" rx="180" ry="42" fill="#5a6af0" /><ellipse cx="200" cy="243" rx="110" ry="24" fill="#8c9bff" />
        {/* Das Publikum von hinten. */}
        {viele(9, (i) => <g key={i} transform={`translate(${i * 50} ${322 + (i % 2) * 8})`} fill={i % 2 ? '#090c33' : '#0e1246'}><circle r="17" /><path d="M-29,46 Q-27,17 0,17 T29,46 Z" /></g>)}
      </>
    ),
  },
  bibliothek: {
    grund: 'radial-gradient(75% 40% at 50% 55%, #ffb86b88, transparent 75%), linear-gradient(180deg, #4a1c7a 0%, #7d3796 55%, #4b1b5c 100%)',
    oben: (
      <>
        {/* Regale links und rechts; die Mitte bleibt ruhig, dort stehen Frage und Antworten. */}
        {[0, 1, 2, 3, 4, 5].map((r) => [0, 306].map((x0) => (
          <g key={`${r}-${x0}`}>
            {viele(7, (i, a, b) => {
              const h = 52 + ((a * 97 + r * 31) % 1) * 26;
              return <rect key={i} x={x0 + 4 + i * 12.5} y={92 + r * 100 - h} width="11" height={h} rx="2" fill={['#ff6fae', '#4fc3f7', '#ffcf4a', '#7bd88f', '#ff8a5c', '#b388ff'][Math.floor((b * 60 + r * 7 + i) % 6)]} opacity=".8" />;
            })}
            <rect x={x0 - 4} y={92 + r * 100} width="102" height="9" fill="#5d2c14" /><rect x={x0 - 4} y={92 + r * 100} width="102" height="3" fill="#a4623a" />
          </g>
        )))}
        <path d="M200,0 V46" stroke="#2a0f3f" strokeWidth="4" /><path d="M164,74 Q166,44 200,44 T236,74 Z" fill="#ffcf4a" /><ellipse cx="200" cy="75" rx="36" ry="7" fill="#fff6cf" /><path d="M166,78 L60,520 H340 L234,78 Z" fill="#ffe9a8" opacity=".1" />
      </>
    ),
    unten: (
      <>
        <path d="M0,270 H400 V360 H0 Z" fill="#6b3418" /><path d="M0,270 H400 V280 H0 Z" fill="#a85f35" />
        <path d="M0,306 H400 M0,336 H400 M80,280 V306 M250,280 V306 M150,306 V336 M330,306 V336 M60,336 V360 M220,336 V360" stroke="#482010" strokeWidth="2.500" />
        <ellipse cx="200" cy="296" rx="170" ry="26" fill="#b8327a" /><ellipse cx="200" cy="296" rx="148" ry="20" fill="none" stroke="#ffcf4a" strokeWidth="3" />
      </>
    ),
  },
};

export const Kulisse = memo(function Kulisse({ art }: { art: KulissenArt }) {
  const b = BILDER[art];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ background: b.grund }}>
      {b.oben && <svg viewBox="0 0 400 700" className="absolute inset-x-0 top-0 h-auto w-full">{b.oben}</svg>}
      <svg viewBox="0 0 400 360" className="absolute inset-x-0 bottom-0 h-auto w-full">{b.unten}</svg>
    </div>
  );
});
