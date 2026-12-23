import { memo } from 'react';
import { EXTRA_DAUER_SCHRITTE } from './logik';
import type { Extra, Punkt, Rand, Richtung } from './logik';
import { endeAbtrennen, kachelMitte, pfadDurch } from './geometrie';

/**
 * Snake Rush — die gezeichneten Teile.
 *
 * Alles im Koordinatensystem „eine Einheit = eine Kachel"; das umgebende
 * `<svg>` in `Schlange.tsx` legt die viewBox darüber. Vorher bestand die
 * Schlange aus einzelnen Kacheln mit einer Fuge dazwischen — sie konnten
 * sich also gar nicht berühren, und übrig blieb ein grüner Streifen.
 *
 * Jetzt ist der Körper ein durchgehender Linienzug aus vier Schichten:
 * Schatten, dunkle Kante, Fläche, helle Lichtkante. Das ist derselbe
 * Kniff wie bei `GlanzBlock` in den App-Symbolen und `.glanzstein` auf den
 * Spielfeldern — er lässt eine flache Form rund wirken. Die Kurven
 * entstehen von selbst durch `stroke-linejoin="round"`, es braucht also
 * keine Eckvarianten.
 */

const KOERPER_DUNKEL = '#0b3d2c';
const KOERPER = '#0f8f4d';
const STREIFEN = '#f5c843';
const KOERPER_HELL = '#8df5bd';
const KOPF_HELL = '#17a85c';
const ZUNGE = '#f43f5e';
const APFEL = '#f43f5e';
const GOLD = '#facc15';
const HOF = '#2f5a1e';
/** So viele Schritte liegt ein Extra — der Ring um das Extra schrumpft darauf bezogen. */
const EXTRA_DAUER = EXTRA_DAUER_SCHRITTE;

/** Strichstärken der vier Schichten. */
const BREIT_KANTE = 0.92;
const BREIT_FLAECHE = 0.76;
const BREIT_LICHT = 0.26;

const RUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const WINKEL: Record<Richtung, number> = { rechts: 0, runter: 90, links: 180, hoch: 270 };

/**
 * Der Körper als Linienzüge aus `gleitend`, je einer zwischen zwei Rand-Umschlägen.
 *
 * Reihenfolge ist wichtig: **erst alle dunklen Kanten, dann alle Flächen.** Zeichnet man den Schwanz stückweise fertig,
 * malt dessen schmale Kante einen sichtbaren Ring quer über den breiten Körper. Die Querstreifen sind ein Strichmuster,
 * das am Kopf beginnt: So wandern sie mit der Schlange, statt auf den Feldern stehen zu bleiben.
 */
export function Koerper({ teile }: { teile: readonly (readonly Punkt[])[] }) {
  const [vorn, duenn] = endeAbtrennen(teile[teile.length - 1]!, 0.8);
  const [, spitze] = endeAbtrennen(duenn, 0.4);
  const dick = [...teile.slice(0, -1), vorn].map((t) => pfadDurch(t));
  return (
    <>
      <g transform="translate(0.06 0.2)" opacity="0.28">
        {[...dick, pfadDurch(duenn)].map((d, i) => <path key={i} d={d} stroke="#12330f" strokeWidth={i === dick.length ? 0.5 : BREIT_KANTE} {...RUND} />)}
      </g>
      <path d={pfadDurch(spitze)} stroke={KOERPER_DUNKEL} strokeWidth={0.42} {...RUND} />
      <path d={pfadDurch(duenn)} stroke={KOERPER_DUNKEL} strokeWidth={0.66} {...RUND} strokeLinecap="butt" />
      {dick.map((d, i) => <path key={i} d={d} stroke={KOERPER_DUNKEL} strokeWidth={BREIT_KANTE} {...RUND} />)}
      <path d={pfadDurch(spitze)} stroke={KOERPER} strokeWidth={0.24} {...RUND} />
      <path d={pfadDurch(duenn)} stroke={KOERPER} strokeWidth={0.48} {...RUND} strokeLinecap="butt" />
      {dick.map((d, i) => <path key={i} d={d} stroke={KOERPER} strokeWidth={BREIT_FLAECHE} {...RUND} />)}
      {dick.map((d, i) => <path key={i} d={d} stroke={STREIFEN} strokeWidth={BREIT_FLAECHE} {...RUND} strokeLinecap="butt" strokeDasharray="0.34 0.66" />)}
      <g transform="translate(-0.04 -0.15)" opacity="0.55">
        {dick.map((d, i) => <path key={i} d={d} stroke={KOERPER_HELL} strokeWidth={BREIT_LICHT} {...RUND} />)}
      </g>
    </>
  );
}

/**
 * Der Kopf — einmal nach rechts gezeichnet und dann in die Laufrichtung
 * gedreht. Die zwei Augen sind nicht nur Zierde: Vorher unterschied sich
 * der Kopf allein durch einen etwas dunkleren Grünton, also nur durch die
 * Farbe. Jetzt sieht man auf einen Blick, wo vorn ist.
 *
 * `key` von außen auf die Schlangenlänge gesetzt lässt beim Fressen die
 * Schluck-Animation neu anlaufen.
 */
export function Kopf({
  kopf,
  richtung,
  ruhig,
}: {
  kopf: Punkt;
  richtung: Richtung;
  ruhig: boolean;
}) {
  const m = kachelMitte(kopf);
  return (
    // **Zwei Ebenen, und das ist kein Zierrat.** Die Schluck-Animation skaliert über die einzelne
    // CSS-Eigenschaft `scale`, und die wird in der Transformationskette *vor* dem `transform`-Attribut
    // angewandt. Stand beides am selben Element, skalierte die Animation um den Ursprung der
    // viewBox statt um den Kopf: Bei jedem Apfel sprang der Kopf für 0,2 Sekunden um rund ein
    // Fünftel seiner Entfernung zur oberen linken Ecke weg — bis zu drei Felder vom Körper. Außen
    // sitzt deshalb nur die Platzierung, innen die Animation.
    <g transform={`translate(${m.x} ${m.y}) rotate(${WINKEL[richtung]})`}>
      <g className={ruhig ? undefined : 'schlange-schluckt'}>
        {/* Zunge, züngelt gelegentlich. Liegt hinter dem Kopf, damit sie
            scheinbar aus dem Maul kommt. */}
        <path
          className={ruhig ? undefined : 'schlange-zuengelt'}
          d="M0.66 0 h0.42 l0.22 -0.15 M1.08 0 l0.22 0.15"
          stroke={ZUNGE}
          strokeWidth="0.1"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse rx="0.7" ry="0.56" fill={KOERPER_DUNKEL} />
        <ellipse rx="0.6" ry="0.46" fill={KOPF_HELL} />
        <ellipse cx="-0.06" cy="-0.14" rx="0.44" ry="0.17" fill="#ffffff" opacity="0.28" />
        {[-1, 1].map((seite) => (
          <g key={seite}>
            <circle cx="0.18" cy={0.24 * seite} r="0.19" fill="#ffffff" />
            <circle cx="0.24" cy={0.24 * seite} r="0.1" fill="#0b1020" />
          </g>
        ))}
      </g>
    </g>
  );
}

/**
 * Apfel und Goldstück. Beide bekommen einen dunklen Hof, damit sie sich
 * vom Grün abheben, wenn der Körper direkt daneben liegt.
 *
 * Wichtig: Das Goldstück ist ein **Stern**, kein Kreis. Vorher waren beide
 * Kreise und nur an der Farbe zu unterscheiden — das verstieß gegen die
 * Projektregel, dass Farbe nie das einzige Merkmal sein darf.
 */
export function Apfel({ ort }: { ort: Punkt }) {
  const m = kachelMitte(ort);
  return (
    <g transform={`translate(${m.x} ${m.y})`}>
      <ellipse cx="0.06" cy="0.5" rx="0.46" ry="0.14" fill={HOF} opacity="0.4" />
      <path d="M0,-0.3 C0.2,-0.52 0.6,-0.42 0.58,-0.02 C0.56,0.36 0.24,0.6 0,0.5 C-0.24,0.6 -0.56,0.36 -0.58,-0.02 C-0.6,-0.42 -0.2,-0.52 0,-0.3 Z" fill={APFEL} stroke="#8f1230" strokeWidth="0.07" />
      <path d="M0.34,0.3 C0.5,0.12 0.52,-0.1 0.46,-0.24" stroke="#8f1230" strokeWidth="0.1" fill="none" strokeLinecap="round" opacity="0.45" />
      <ellipse cx="-0.27" cy="-0.12" rx="0.13" ry="0.18" fill="#fff" opacity="0.7" transform="rotate(20)" />
      <path d="M0,-0.3 Q0.02,-0.52 0.1,-0.62" stroke="#5a3214" strokeWidth="0.1" strokeLinecap="round" fill="none" />
      <path d="M0.08,-0.5 Q0.3,-0.78 0.52,-0.6 Q0.34,-0.4 0.08,-0.5 Z" fill="#2f9e3f" stroke="#1d6426" strokeWidth="0.05" />
    </g>
  );
}

export function Goldstern({ ort, ruhig }: { ort: Punkt; ruhig: boolean }) {
  const m = kachelMitte(ort);
  const zacken: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 1 ? 0.19 : 0.46;
    const w = (Math.PI / 5) * i - Math.PI / 2;
    zacken.push(`${m.x + Math.cos(w) * r} ${m.y + Math.sin(w) * r}`);
  }
  return (
    // Der Ursprung kommt aus der Klasse (`fill-box`, Mitte). Ein eigener `transform-origin` in Pixeln
    // bezöge sich bei `fill-box` auf die obere linke Ecke des Sterns — und der Stern wanderte beim
    // Pulsieren davon.
    <g className={ruhig ? undefined : 'pulsiert-sanft'}>
      <circle cx={m.x} cy={m.y} r="0.52" fill={HOF} opacity="0.7" />
      <path d={`M${zacken.join(' L')} Z`} fill={GOLD} />
    </g>
  );
}

/**
 * Ein Fels: kantig, grau, mit heller Oberseite und dunkler Schattenseite — er soll auf den ersten
 * Blick als „hier geht es nicht weiter" lesen und sich dabei vom grünen Körper und den runden Äpfeln
 * in der **Form** unterscheiden, nicht nur in der Farbe.
 *
 * Alle Felsen eines Bildes haben dieselbe Gestalt; ein Fels aus mehreren Kacheln liest sich dadurch
 * als Gruppe einzelner Steine, nicht als eine zusammenhängende Wand — und genau so ist er gebaut.
 */
export function Fels({ ort }: { ort: Punkt }) {
  return (
    <g transform={`translate(${ort.x} ${ort.y})`}>
      <ellipse cx="0.5" cy="0.9" rx="0.42" ry="0.1" fill="#000000" opacity="0.3" />
      <path
        d="M0.1 0.8 L0.06 0.46 L0.26 0.14 L0.62 0.07 L0.9 0.28 L0.94 0.66 L0.72 0.9 L0.3 0.92Z"
        fill="#6b7280"
        stroke="#374151"
        strokeWidth="0.06"
        strokeLinejoin="round"
      />
      <path d="M0.26 0.14 L0.62 0.07 L0.9 0.28 L0.56 0.36 L0.34 0.42 L0.06 0.46Z" fill="#9ca3af" />
      <path d="M0.56 0.36 L0.9 0.28 L0.94 0.66 L0.72 0.9 L0.58 0.62Z" fill="#4b5563" />
    </g>
  );
}

/**
 * Der Rand der Arena. **Zwei verschiedene Bilder, nicht zwei Farben:** Eine Mauer ist ein
 * durchgehender Streifen aus roten und gelben Strichen (Warnband), ein offener Rand nur eine feine,
 * gepunktete Linie. Wer die Farben nicht unterscheidet, sieht trotzdem sofort, dass hier etwas
 * anders ist — und genau das ist die Information, auf die es bei jedem Randfeld ankommt.
 */
export const Randrahmen = memo(function Randrahmen({
  rand,
  breite,
  hoehe,
}: {
  rand: Rand;
  breite: number;
  hoehe: number;
}) {
  if (rand === 'mauer') {
    const b = breite - 0.28;
    const h = hoehe - 0.28;
    return (
      <g aria-hidden="true">
        <rect x="0.14" y="0.14" width={b} height={h} fill="none" stroke="#b91c1c" strokeWidth="0.28" />
        <rect
          x="0.14"
          y="0.14"
          width={b}
          height={h}
          fill="none"
          stroke="#fde68a"
          strokeWidth="0.28"
          strokeDasharray="0.45 0.45"
        />
      </g>
    );
  }
  return (
    <rect
      x="0.08"
      y="0.08"
      width={breite - 0.16}
      height={hoehe - 0.16}
      fill="none"
      stroke="#3f7d2c"
      strokeWidth="0.1"
      strokeDasharray="0.2 0.3"
      opacity="0.85"
      aria-hidden="true"
    />
  );
});

/**
 * Die drei Extras. Jedes hat eine **eigene Silhouette**: das Gold einen Stern, die Zeitlupe eine
 * Scheibe mit Zeigern, die Schere eine Scheibe mit gekreuzten Klingen. Dazu läuft ein weißer Ring um
 * das Extra herum ab — er zeigt, wie lange es noch liegt, ohne zu blinken (Dauerpulse gibt es nur
 * unter 1,7 Hz, und ein schrumpfender Ring braucht nicht einmal das).
 */
export function ExtraBild({ extra, rest, ruhig }: { extra: Extra; rest: number; ruhig: boolean }) {
  const m = kachelMitte(extra);
  const anteil = Math.max(0, Math.min(1, rest / EXTRA_DAUER));
  return (
    <g>
      {extra.art === 'gold' ? (
        <Goldstern ort={extra} ruhig={ruhig} />
      ) : (
        <g>
          <circle cx={m.x} cy={m.y} r="0.52" fill={HOF} opacity="0.7" />
          <circle
            cx={m.x}
            cy={m.y}
            r="0.4"
            fill={extra.art === 'zeitlupe' ? '#0ea5e9' : '#f97316'}
          />
          {extra.art === 'zeitlupe' ? (
            <g stroke="#ffffff" strokeWidth="0.09" strokeLinecap="round" fill="none">
              <circle cx={m.x} cy={m.y} r="0.25" strokeWidth="0.07" />
              <path d={`M${m.x} ${m.y} v-0.17 M${m.x} ${m.y} l0.11 0.07`} />
            </g>
          ) : (
            <g stroke="#ffffff" strokeWidth="0.09" strokeLinecap="round" fill="none">
              <path
                d={`M${m.x - 0.22} ${m.y - 0.25} L${m.x + 0.1} ${m.y + 0.08} M${m.x + 0.22} ${m.y - 0.25} L${m.x - 0.1} ${m.y + 0.08}`}
              />
              <circle cx={m.x - 0.14} cy={m.y + 0.2} r="0.09" strokeWidth="0.06" />
              <circle cx={m.x + 0.14} cy={m.y + 0.2} r="0.09" strokeWidth="0.06" />
            </g>
          )}
        </g>
      )}
      <circle
        cx={m.x}
        cy={m.y}
        r="0.58"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.07"
        strokeLinecap="round"
        opacity="0.85"
        pathLength="1"
        strokeDasharray={`${anteil} 1`}
        transform={`rotate(-90 ${m.x} ${m.y})`}
      />
    </g>
  );
}

/**
 * Schwaches Raster im Hintergrund, damit man die Kacheln noch ahnt.
 *
 * `memo`, weil die Maße des Bretts fest sind: Ohne das baut React die 32
 * Linien bei **jedem** Bild neu auf, obwohl sich daran nie etwas ändert.
 */
export const Raster = memo(function Raster({ breite, hoehe }: { breite: number; hoehe: number }) {
  return (
    <g>
      <defs>
        <pattern id="snake-rasen" width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill="#b9e36c" />
          <path d="M0,0 H1 V1 H0 Z M1,1 H2 V2 H1 Z" fill="#aad95c" />
        </pattern>
      </defs>
      <rect width={breite} height={hoehe} fill="url(#snake-rasen)" />
      {/* Ein paar Grasbüschel und Blümchen, blass genug, um nie wie ein Apfel auszusehen. */}
      {[[1.6, 2.3], [5.2, 13.4], [9.4, 3.7], [14.1, 6.2], [12.3, 14.6], [3.4, 8.7], [15.4, 11.3], [7.7, 10.4]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} opacity="0.75">
          <path d="M-0.2,0.2 L-0.1,-0.15 L0,0.2 L0.12,-0.25 L0.2,0.2" stroke="#82b93c" strokeWidth="0.08" fill="none" strokeLinejoin="round" />
          {i % 2 === 0 && <circle cx="0.42" r="0.1" fill="#fff" />}
        </g>
      ))}
    </g>
  );
});
