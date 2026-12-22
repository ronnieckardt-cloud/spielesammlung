import { useCallback, useEffect, useRef, useState } from 'react';
import { haptik } from '../core/haptik';
import { sfx } from '../core/sfx';
import type { Einstellungen } from '../core/types';
import { KEINE_EINGABE, autoAmStart, autoTakt, stickLesen, type Auto, type Eingabe } from './fahren';
import { hindernisseNah } from './ort';
import type { Szene } from './szene';
import { SPUREN, menschenAmStart, menschenTakt, nahe, verkehrAmStart, verkehrKaesten, verkehrTakt } from './verkehr';

/**
 * Palm Drive — Schleife, Eingaben, Anzeige.
 *
 * Kennt weder Fahrphysik noch three.js. Alles Laufende liegt in Refs und wird direkt ins DOM
 * geschrieben; React rendert nur, wenn sich an der Oberfläche etwas ändert.
 */

const STICK = 62;

/** Nur für Bildschirmfotos — auf einem echten Gerät nie gesetzt. */
type Haken = { auto?: Partial<Auto>; zeit?: 'tag' | 'abend'; halt?: boolean };

export function KuestenstadtSeite({ einstellungen, onZurueck }: { einstellungen: Einstellungen; onZurueck: () => void }) {
  const buehne = useRef<HTMLDivElement>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const radar = useRef<HTMLCanvasElement>(null);
  const tacho = useRef<HTMLSpanElement>(null);
  const knubbel = useRef<HTMLDivElement>(null);
  const szene = useRef<Szene | null>(null);
  const eingabe = useRef<Eingabe>({ ...KEINE_EINGABE });
  const haken = useRef((globalThis as { __kuesteStart?: Haken }).__kuesteStart).current;
  const auto = useRef<Auto>({ ...autoAmStart(), ...haken?.auto });
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState(false);
  const [zeit, setZeit] = useState<'tag' | 'abend'>(haken?.zeit ?? 'tag');
  const [hinweis, setHinweis] = useState(true);
  const zeitRef = useRef(zeit);

  useEffect(() => {
    let weg = false;
    let bild = 0;
    let abmelden = () => {};
    const { sound, reducedMotion } = einstellungen;
    const los = async () => {
      let s: Szene;
      try {
        const { szeneBauen } = await import('./szene');
        // Ein Bild Luft, damit „wird geladen" wirklich zu sehen ist: Der Aufbau rechnet am Stück.
        await new Promise((r) => setTimeout(r, 40));
        if (weg || !leinwand.current) return;
        s = szeneBauen(leinwand.current, reducedMotion, zeitRef.current);
      } catch {
        if (!weg) setFehler(true);
        return;
      }
      szene.current = s;
      const messen = () => {
        const k = buehne.current?.getBoundingClientRect();
        if (k && k.width > 0) s.groesseAendern(k.width, k.height);
      };
      messen();
      window.addEventListener('resize', messen);
      abmelden = () => window.removeEventListener('resize', messen);

      let verkehr = verkehrAmStart();
      let menschen = menschenAmStart();
      let letzte = performance.now();
      let radarZeit = 0;
      const schritt = (jetzt: number) => {
        if (weg) return;
        const dt = Math.min(0.05, (jetzt - letzte) / 1000);
        letzte = jetzt;
        const vorher = auto.current;
        if (!haken?.halt) {
          verkehr = verkehrTakt(verkehr, vorher, dt);
          const a = autoTakt(vorher, eingabe.current, dt, [...hindernisseNah(vorher.z), ...verkehrKaesten(verkehr, vorher.z)]);
          menschen = menschenTakt(menschen, a, dt);
          if (a.stoss > 0.18 && a.stoss > vorher.stoss + 0.1) {
            if (sound) sfx('schlecht', -5);
            haptik('fehler');
          }
          auto.current = a;
        }
        s.zeichnen({ auto: auto.current, eingabe: eingabe.current, verkehr, menschen }, dt);
        if (tacho.current) tacho.current.textContent = String(Math.round(Math.abs(auto.current.v) * 3.6));
        radarZeit += dt;
        if (radarZeit > 0.066) {
          radarZeit = 0;
          radarMalen(radar.current, auto.current, verkehr);
        }
        bild = requestAnimationFrame(schritt);
      };
      bild = requestAnimationFrame((j) => {
        letzte = j;
        schritt(j);
        setLaedt(false);
      });
    };
    void los();
    return () => {
      weg = true;
      cancelAnimationFrame(bild);
      abmelden();
      szene.current?.aufraeumen();
      szene.current = null;
    };
  }, [einstellungen, haken]);

  // --- Tastatur (Zugabe für den Rechner) ---
  useEffect(() => {
    const unten = new Set<string>();
    const lesen = () => {
      const h = (...k: string[]) => (k.some((n) => unten.has(n)) ? 1 : 0);
      eingabe.current = {
        lenken: h('arrowright', 'd') - h('arrowleft', 'a'),
        gas: h('arrowup', 'w'),
        bremse: h('arrowdown', 's'),
        handbremse: unten.has(' '),
      };
    };
    const TASTEN = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];
    const taste = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!TASTEN.includes(k) || (k === ' ' && e.target instanceof HTMLButtonElement)) return;
      e.preventDefault();
      if (e.type === 'keydown') unten.add(k);
      else unten.delete(k);
      setHinweis(false);
      lesen();
    };
    const los = () => {
      unten.clear();
      lesen();
    };
    window.addEventListener('keydown', taste);
    window.addEventListener('keyup', taste);
    window.addEventListener('blur', los);
    return () => {
      window.removeEventListener('keydown', taste);
      window.removeEventListener('keyup', taste);
      window.removeEventListener('blur', los);
    };
  }, []);

  // --- Stick: entsteht dort, wo der Daumen aufsetzt ---
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const basis = useRef<HTMLDivElement>(null);
  const ziehen = useCallback((x: number, y: number) => {
    const f = finger.current;
    if (!f) return;
    const dx = x - f.x;
    const dy = y - f.y;
    const k = Math.min(1, STICK / (Math.hypot(dx, dy) || 1));
    if (knubbel.current) knubbel.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    Object.assign(eingabe.current, stickLesen((dx * k) / STICK, (dy * k) / STICK));
  }, []);
  const loslassen = useCallback((id: number) => {
    if (finger.current?.id !== id) return;
    finger.current = null;
    Object.assign(eingabe.current, { lenken: 0, gas: 0, bremse: 0 });
    if (knubbel.current) knubbel.current.style.transform = '';
    if (basis.current) basis.current.style.transform = '';
  }, []);

  const umschalten = () => {
    const z = zeit === 'tag' ? 'abend' : 'tag';
    zeitRef.current = z;
    setZeit(z);
    szene.current?.zeitSetzen(z);
  };

  return (
    <div ref={buehne} className="relative min-h-0 flex-1 overflow-hidden bg-black select-none">
      <canvas ref={leinwand} className="absolute inset-0 size-full touch-none" />

      {/* Linke zwei Drittel: Stick */}
      <div
        data-testid="stick"
        className="absolute inset-y-0 left-0 w-2/3 touch-none"
        onPointerDown={(e) => {
          if (finger.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const k = e.currentTarget.getBoundingClientRect();
          finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          if (basis.current) {
            basis.current.style.transform = `translate(${e.clientX - k.left - 24 - STICK}px, ${e.clientY - k.bottom + 28 + STICK}px)`;
          }
          setHinweis(false);
        }}
        onPointerMove={(e) => finger.current?.id === e.pointerId && ziehen(e.clientX, e.clientY)}
        onPointerUp={(e) => loslassen(e.pointerId)}
        onPointerCancel={(e) => loslassen(e.pointerId)}
      >
        <div
          ref={basis}
          className="pointer-events-none absolute bottom-7 left-6 grid place-items-center rounded-full border border-white/40 bg-black/20"
          style={{ width: STICK * 2, height: STICK * 2 }}
        >
          <div ref={knubbel} className="size-14 rounded-full border border-white/60 bg-white/35" />
        </div>
      </div>

      <button
        type="button"
        className="druckbar absolute right-5 bottom-9 grid size-20 touch-none place-items-center rounded-full border border-white/45 bg-black/30 text-sm font-black text-white"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          eingabe.current.handbremse = true;
        }}
        onPointerUp={() => { eingabe.current.handbremse = false; }}
        onPointerCancel={() => { eingabe.current.handbremse = false; }}
        onContextMenu={(e) => e.preventDefault()}
      >
        Drift
      </button>

      <div className="pointer-events-none absolute right-5 bottom-32 text-right text-white" style={{ textShadow: '0 1px 5px rgb(0 0 0 / 0.75)' }}>
        <span ref={tacho} className="block text-4xl leading-none font-black tabular-nums">0</span>
        <span className="text-xs font-bold">km/h</span>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-3"
        style={{ paddingTop: 'calc(0.6rem + env(safe-area-inset-top))' }}
      >
        <button type="button" onClick={onZurueck} className="spielknopf pointer-events-auto text-sm font-medium">
          <span aria-hidden="true">←</span> Zurück
        </button>
        <div className="flex flex-col items-end gap-2">
          <canvas ref={radar} width={208} height={208} aria-hidden="true" className="size-26 rounded-full border-2 border-white/70" />
          <button type="button" onClick={umschalten} className="spielknopf pointer-events-auto text-sm font-medium">
            {zeit === 'tag' ? 'Abend' : 'Tag'}
          </button>
        </div>
      </div>

      {hinweis && !laedt && (
        <p className="pointer-events-none absolute inset-x-6 top-44 mx-auto max-w-xs rounded-2xl bg-black/60 px-4 py-3 text-center text-sm font-bold text-white">
          Daumen auflegen und schieben: vor = Gas, seitlich = lenken, zurück = bremsen.
        </p>
      )}

      {laedt && !fehler && (
        <div role="status" className="absolute inset-0 grid place-items-center" style={{ background: 'linear-gradient(180deg, #17304f, #d9764a 78%, #f3b46a)' }}>
          <p className="text-center text-white">
            <span className="block text-4xl font-black">Palm Drive</span>
            <span className="mt-2 block text-sm font-bold">Die Stadt wird aufgebaut …</span>
          </p>
        </div>
      )}
      {fehler && (
        <div className="absolute inset-0 grid place-content-center gap-4 bg-grund p-6 text-center">
          <p className="font-bold">Die Stadt ließ sich nicht aufbauen.</p>
          <button type="button" onClick={onZurueck} className="spielknopf">Zurück</button>
        </div>
      )}
    </div>
  );
}

/** Kleine Karte: Fahrtrichtung oben, Meer links blau, Straße hell, andere Autos als Punkte. */
function radarMalen(c: HTMLCanvasElement | null, a: Auto, verkehr: ReturnType<typeof verkehrAmStart>) {
  const g = c?.getContext('2d');
  if (!c || !g) return;
  const M = 104;
  const f = 1.5; // Bildpunkte je Meter
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#2b3036';
  g.fillRect(0, 0, 208, 208);
  g.translate(M, M);
  g.rotate(a.blick);
  g.scale(f, f);
  g.translate(-a.x, -a.z);
  const z0 = a.z - 110;
  const streifen = (x0: number, x1: number, farbe: string) => {
    g.fillStyle = farbe;
    g.fillRect(x0, z0, x1 - x0, 220);
  };
  streifen(-170, -50, '#2f7f9b');
  streifen(-50, -22.6, '#d9c194');
  streifen(-22.6, -13, '#5d7f45');
  streifen(-9.2, 9.2, '#aeb4b8');
  g.fillStyle = '#aeb4b8';
  for (let q = Math.floor(z0 / 120) * 120; q < z0 + 240; q += 120) g.fillRect(9, q - 7, 120, 14);
  g.fillStyle = '#e8b53a';
  g.fillRect(-0.4, z0, 0.8, 220);
  g.fillStyle = '#1f2327';
  for (const w of verkehr) g.fillRect(SPUREN[w.spur]!.x - 1.3, nahe(w.z, a.z) - 2.6, 2.6, 5.2);
  g.setTransform(1, 0, 0, 1, M, M);
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#101316';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -13);
  g.lineTo(9, 10);
  g.lineTo(0, 5);
  g.lineTo(-9, 10);
  g.closePath();
  g.stroke();
  g.fill();
}
