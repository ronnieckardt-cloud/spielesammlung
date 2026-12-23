import { anzahl, zahlen } from './loeser';
import type { Raetsel } from './raetsel';

/** Feldgröße in der Zeichnung. */
export const F = 40;
const PASTELL = ['#ffd9d4', '#d3ecc8', '#cfe4fb', '#fff0b8', '#e6d8f8', '#ffdcae', '#c6efe6', '#f8d3ea'];
const KASTEN = ['#fff8e6', '#e6f0d3'];

/** Was sich während eines Levels nie ändert: Felder in den Farben ihrer Gebiete, Schrägen, runde Felder. */
export function Grund({ r }: { r: Raetsel }) {
  const { n, gebiete, rund, art } = r;
  const farbe = (g: number) => (art === 'puzzle' ? PASTELL[g % 8]! : KASTEN[((g >> 1) + g) % 2]!);
  return (
    <>
      {gebiete.map((g, i) => (
        <rect key={i} x={(i % n) * F} y={Math.floor(i / n) * F} width={F + 0.4} height={F + 0.4} fill={farbe(g)} />
      ))}
      {art === 'diagonal' && <path d={`M0,0 L${n * F},${n * F} M${n * F},0 L0,${n * F}`} stroke="#e07a4b" strokeWidth={17} opacity={0.32} />}
      {rund.map((x, i) => x && <circle key={i} cx={(i % n) * F + 20} cy={Math.floor(i / n) * F + 20} r={16.5} fill="#fff" fillOpacity={0.6} stroke="#c2703d" strokeWidth={2.2} />)}
    </>
  );
}

/** Dünne Linien zwischen Feldern, dicke zwischen Gebieten. Die Grenze steht also nie nur in der Farbe. */
export function Linien({ r }: { r: Raetsel }) {
  const { n, gebiete } = r;
  let duenn = '';
  let dick = '';
  gebiete.forEach((g, i) => {
    const [x, y] = [(i % n) * F, Math.floor(i / n) * F];
    if (x) gebiete[i - 1] === g ? (duenn += `M${x},${y}v${F}`) : (dick += `M${x},${y}v${F}`);
    if (y) gebiete[i - n] === g ? (duenn += `M${x},${y}h${F}`) : (dick += `M${x},${y}h${F}`);
  });
  return (
    <g fill="none" strokeLinecap="round" pointerEvents="none">
      <path d={duenn} stroke="#7d9464" strokeOpacity={0.55} strokeWidth={0.9} />
      <path d={dick} stroke="#2f4a2a" strokeWidth={3} />
    </g>
  );
}

/** Kleine Zahlen, jede an ihrem festen Platz, damit man sie ohne Lesen vergleichen kann. */
export function Notizen({ bits, n, hell }: { bits: number; n: number; hell: number }) {
  if (!anzahl(bits)) return null;
  const spalten = n === 4 ? 2 : 3;
  const reihen = Math.ceil(n / spalten);
  return (
    <g transform="translate(3.500 3.500) scale(.825)" fontSize={n === 4 ? 17 : 14} fontWeight={800} textAnchor="middle">
      {zahlen(bits).map((v) => (
        <text key={v} x={((((v - 1) % spalten) + 0.5) * F) / spalten} y={((Math.floor((v - 1) / spalten) + 0.5) * F) / reihen + 4.4} fill={v === hell ? '#c2410c' : '#5a6a52'}>{v}</text>
      ))}
    </g>
  );
}
