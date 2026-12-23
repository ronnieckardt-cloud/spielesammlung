import { PLAETZE, platzVon } from './bahnen';
import type { Bahn, Platz, Punkt } from './bahnen';
import { DT, TEMPO_MAX, neuerBall, schritt, tempo, weltBauen } from './physik';
import type { Ball, Ereignis, Welt } from './physik';

/**
 * Eine Runde: die sechs Bahnen eines Platzes nacheinander.
 *
 * Der Stand wird **verändert**, nicht kopiert — 120 Schritte je Sekunde mit je einem neuen Objekt wären auf einem alten
 * iPad unnötige Arbeit. Die Anzeige hält ihn in einer Ref und liest nur.
 */
/** Nach so vielen Schlägen geht es weiter, ohne Punkte. Ein Kind soll nie an einer Bahn festhängen. */
export const SCHLAEGE_MAX = 8;
export const STERN_PUNKTE = 25;
/** Länger rollt kein Ball — Absicherung gegen Endlosrunden zwischen Strom und Banden. */
const ROLL_MAX = 14;

export type Phase = 'zielen' | 'rollt' | 'wasser' | 'drin' | 'aufgegeben' | 'ende';
export type Runde = {
  level: number;
  platz: Platz;
  nr: number;
  welt: Welt;
  ball: Ball;
  /** Hierhin kommt der Ball nach dem Wasser zurück. */
  vorher: Punkt;
  phase: Phase;
  /** Zeit in der laufenden Phase. */
  seit: number;
  uhr: number;
  rest: number;
  schlaege: number;
  sterne: boolean[];
  punkte: number;
  karte: { schlaege: number; par: number; sterne: number; punkte: number; drin: boolean }[];
};

export type Meldung = Ereignis | { art: 'stern'; nr: number } | { art: 'fertig'; punkte: number };

const bahnVon = (r: { platz: Platz; nr: number }): Bahn => r.platz.bahnen[r.nr]!;

export function neueRunde(level: number, nr = 0): Runde {
  const platz = platzVon(level);
  const bahn = platz.bahnen[nr]!;
  return {
    level, platz, nr, welt: weltBauen(bahn), ball: neuerBall(bahn, bahn.start), vorher: bahn.start, phase: 'zielen', seit: 0, uhr: 0, rest: 0,
    schlaege: 0, sterne: bahn.sterne.map(() => false), punkte: 0, karte: [],
  };
}

/** Punkte einer Bahn, ohne Sterne. */
export function bahnPunkte(schlaege: number, par: number, drin: boolean): number {
  if (!drin) return 0;
  if (schlaege === 1) return 250;
  return [200, 150, 100, 60, 35][Math.min(4, Math.max(0, schlaege - par + 2))]!;
}
export function bahnName(schlaege: number, par: number, drin: boolean): string {
  if (!drin) return 'Weiter geht’s!';
  if (schlaege === 1) return 'Hole-in-One!';
  const d = schlaege - par;
  if (d < 0) return `${-d} unter Par!`;
  return d === 0 ? 'Par!' : `${d} über Par`;
}

/** `winkel`: 0 = rechts, π/2 = nach vorn. `kraft`: 0 bis 1. */
export const startTempo = (kraft: number) => 0.7 + (TEMPO_MAX - 0.7) * Math.max(0, Math.min(1, kraft)) ** 1.25;

export function schlagen(r: Runde, winkel: number, kraft: number): boolean {
  if (r.phase !== 'zielen') return false;
  const s = startTempo(kraft);
  r.vorher = [r.ball.x, r.ball.v];
  r.ball.vx = Math.cos(winkel) * s;
  r.ball.vv = Math.sin(winkel) * s;
  r.schlaege += 1;
  r.phase = 'rollt';
  r.seit = 0;
  return true;
}

function abrechnen(r: Runde, drin: boolean, melde: (m: Meldung) => void) {
  const bahn = bahnVon(r);
  const sterne = drin ? r.sterne.filter(Boolean).length : 0;
  const punkte = bahnPunkte(r.schlaege, bahn.par, drin) + sterne * STERN_PUNKTE;
  r.punkte += punkte;
  r.karte.push({ schlaege: r.schlaege, par: bahn.par, sterne, punkte, drin });
  r.phase = drin ? 'drin' : 'aufgegeben';
  r.seit = 0;
  melde({ art: 'fertig', punkte });
}

/** Nach dem Wasser oder am Ende eines Schlags: weiterzielen, oder ist die Bahn vorbei? */
function schlagEnde(r: Runde, melde: (m: Meldung) => void) {
  if (r.schlaege >= SCHLAEGE_MAX) abrechnen(r, false, melde);
  else {
    r.phase = 'zielen';
    r.seit = 0;
  }
}

/** Lässt `dt` Sekunden vergehen. */
export function takt(r: Runde, dt: number, melde: (m: Meldung) => void): void {
  r.rest += Math.min(dt, 0.1);
  while (r.rest >= DT) {
    r.rest -= DT;
    r.uhr += DT;
    r.seit += DT;
    if (r.phase === 'wasser') {
      if (r.seit > 0.9) {
        r.ball = neuerBall(bahnVon(r), r.vorher);
        schlagEnde(r, melde);
      }
      continue;
    }
    if (r.phase !== 'rollt' && r.phase !== 'zielen') continue;
    // Auch beim Zielen läuft die Rechnung weiter: Ein Schieber darf einen ruhenden Ball anstoßen.
    const wie = schritt(r.welt, r.ball, r.uhr, melde);
    const bahn = bahnVon(r);
    if (r.phase === 'rollt') bahn.sterne.forEach(([x, v], i) => {
      // Im Flug zählt er auch: Über dem Bach hängt er in der Flugbahn.
      if (r.sterne[i] || r.ball.rohr > 0 || Math.hypot(r.ball.x - x, r.ball.v - v) > 0.34) return;
      r.sterne[i] = true;
      melde({ art: 'stern', nr: i });
    });
    if (wie === 'loch') abrechnen(r, true, melde);
    else if (wie === 'wasser') {
      r.schlaege += 1;
      r.phase = 'wasser';
      r.seit = 0;
    } else if (r.phase === 'rollt' && (wie === 'steht' || r.seit > ROLL_MAX)) {
      r.ball.vx = r.ball.vv = 0;
      schlagEnde(r, melde);
    }
  }
}

/** Zur nächsten Bahn. Nach der letzten steht die Runde auf `ende`. */
export function weiter(r: Runde): void {
  if (r.phase !== 'drin' && r.phase !== 'aufgegeben') return;
  if (r.nr + 1 >= r.platz.bahnen.length) {
    r.phase = 'ende';
    return;
  }
  const neu = neueRunde(r.level, r.nr + 1);
  Object.assign(r, neu, { uhr: r.uhr, punkte: r.punkte, karte: r.karte });
}

/**
 * Die Vorschau beim Zielen: der echte Weg, aber nur bis kurz nach der ersten Bande. Mehr zu zeigen hieße, die Aufgabe
 * zu lösen; weniger ließe ein Kind raten, wie ein Ball abprallt.
 */
export function vorschau(r: Runde, winkel: number, kraft: number): { x: number; v: number; y: number }[] {
  const b: Ball = { ...r.ball };
  const s = startTempo(kraft);
  b.vx = Math.cos(winkel) * s;
  b.vv = Math.sin(winkel) * s;
  const weg: { x: number; v: number; y: number }[] = [];
  let t = r.uhr;
  let laenge = 0;
  let grenze = Infinity;
  let letzte = 0;
  for (let i = 0; i < 360; i++) {
    t += DT;
    const { x, v } = b;
    const wie = schritt(r.welt, b, t, (e) => {
      if ((e.art === 'bande' || e.art === 'pilz') && grenze === Infinity) grenze = laenge + 1.1;
    });
    laenge += Math.hypot(b.x - x, b.v - v);
    if (b.rohr > 0 || laenge > grenze || laenge > 7) break;
    if (laenge - letzte > 0.3) {
      letzte = laenge;
      weg.push({ x: b.x, v: b.v, y: b.y });
    }
    if (wie !== 'rollt' || tempo(b) < 0.1) break;
  }
  return weg;
}

/** Höchstpunktzahl, wenn alles mit einem Schlag gelänge. Nur zur Einordnung (Test). */
export const PUNKTE_MAX = Math.max(...PLAETZE.map((p) => p.bahnen.reduce((s, b) => s + 250 + b.sterne.length * STERN_PUNKTE, 0)));
