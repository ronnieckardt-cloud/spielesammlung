import type { ReactNode } from 'react';
import type { Form } from './geometrie';

/**
 * Woraus eine Form besteht. Nur Optik, die Rechnung kennt sie nicht.
 *
 * Alles wird einmal über die ganze Fläche gezeichnet und dann auf das Stück
 * beschnitten: So geht ein halber Kern genau an der Schnittkante weiter, und die
 * beiden Hälften passen sichtbar zusammen.
 */
export const ZUTATEN = ['melone', 'kaese', 'pizza', 'schoko', 'keks'] as const;
export type Zutatart = (typeof ZUTATEN)[number];

const FARBE: Record<Zutatart, { oben: string; unten: string; rand: string; seite: string }> = {
  melone: { oben: '#fb7185', unten: '#e11d48', rand: '#4ade80', seite: '#166534' },
  kaese: { oben: '#fde047', unten: '#facc15', rand: '#f59e0b', seite: '#b45309' },
  pizza: { oben: '#fcd34d', unten: '#f59e0b', rand: '#d97706', seite: '#92400e' },
  schoko: { oben: '#a16207', unten: '#78350f', rand: '#713f12', seite: '#3b1d08' },
  keks: { oben: '#e7bd83', unten: '#cf9651', rand: '#b7793a', seite: '#7c4a1c' },
};

/** Feste, gleichmäßig verteilte Stellen (Sonnenblumenmuster) — kein Zufall nötig. */
const STELLEN = Array.from({ length: 26 }, (_, i) => {
  const r = 7.6 * Math.sqrt(i + 0.4);
  const w = i * 2.39996;
  return { x: Math.cos(w) * r, y: Math.sin(w) * r, w: (w * 180) / Math.PI, i };
});

function belag(art: Zutatart): ReactNode {
  switch (art) {
    case 'melone':
      return STELLEN.map((s) => (
        <ellipse key={s.i} cx={s.x} cy={s.y} rx="1" ry="1.9" fill="#1f2937" transform={`rotate(${s.w + 90} ${s.x} ${s.y})`} />
      ));
    case 'kaese':
      return STELLEN.filter((s) => s.i % 2 === 0).map((s) => {
        const r = 2.2 + ((s.i * 7) % 5) * 0.7;
        return (
          <g key={s.i}>
            <circle cx={s.x} cy={s.y} r={r} fill="#ca8a04" />
            <circle cx={s.x + 0.5} cy={s.y + 0.8} r={r * 0.82} fill="#eab308" />
          </g>
        );
      });
    case 'pizza':
      return STELLEN.map((s) =>
        s.i % 3 === 0 ? (
          <g key={s.i}>
            <circle cx={s.x} cy={s.y} r="4.6" fill="#b91c1c" />
            <circle cx={s.x - 0.6} cy={s.y - 0.7} r="3.7" fill="#dc2626" />
          </g>
        ) : (
          <ellipse key={s.i} cx={s.x} cy={s.y} rx="1.9" ry="0.9" fill="#15803d" transform={`rotate(${s.w} ${s.x} ${s.y})`} />
        ),
      );
    case 'schoko':
      return Array.from({ length: 64 }, (_, i) => {
        const x = (i % 8) * 11 - 43;
        const y = Math.floor(i / 8) * 11 - 43;
        return (
          <g key={i}>
            <rect x={x} y={y} width="9.4" height="9.4" rx="1.4" fill="#92500f" />
            <path d={`M${x + 1} ${y + 8}V${y + 1}h7.4`} fill="none" stroke="#c98a45" strokeWidth="0.9" opacity="0.8" />
          </g>
        );
      });
    case 'keks':
      return STELLEN.map((s) => (
        <g key={s.i}>
          <circle cx={s.x} cy={s.y} r={1.6 + (s.i % 3) * 0.6} fill="#4a2508" />
          <circle cx={s.x - 0.5} cy={s.y - 0.6} r="0.6" fill="#a87647" />
        </g>
      ));
  }
}

const alsPunkte = (form: Form) => form.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

/**
 * Ein Stück. `id` muss auf der Seite eindeutig sein (Beschneidung und Verlauf).
 * `dicke` zeigt nach unten auf dem Bildschirm — dreht sich die Form, dreht die
 * Aufruferin den Vektor zurück.
 */
export function Zutat({ form, ganz, art, id, dicke }: {
  form: Form; ganz: Form; art: Zutatart; id: string; dicke: { x: number; y: number };
}) {
  const f = FARBE[art];
  return (
    <g>
      <defs>
        <clipPath id={`${id}-schnitt`}><polygon points={alsPunkte(form)} /></clipPath>
        <linearGradient id={`${id}-farbe`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={f.oben} />
          <stop offset="1" stopColor={f.unten} />
        </linearGradient>
      </defs>
      {/* Die Dicke: dieselbe Form in Stufen nach unten versetzt. */}
      {[1, 0.75, 0.5, 0.25].map((t) => (
        <polygon
          key={t} points={alsPunkte(form)} fill={f.seite} stroke={f.seite} strokeWidth="1" strokeLinejoin="round"
          transform={`translate(${dicke.x * t} ${dicke.y * t})`}
        />
      ))}
      <g clipPath={`url(#${id}-schnitt)`}>
        <polygon points={alsPunkte(form)} fill={`url(#${id}-farbe)`} />
        {belag(art)}
        {/* Rinde an der **ganzen** Form: An der Schnittkante ist deshalb keine. */}
        <polygon points={alsPunkte(ganz)} fill="none" stroke={f.rand} strokeWidth="6" strokeLinejoin="round" />
        <polygon points={alsPunkte(ganz)} fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" opacity="0.4" />
      </g>
    </g>
  );
}
