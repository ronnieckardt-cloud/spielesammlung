import { describe, expect, it } from 'vitest';
import { FIGUR_RADIUS, RING, WOHNVIERTEL, bodenhoehe, hindernisse, viertel } from './welt';
import { KEINE_EINGABE, kollisionLoesen, spielerAmStart, takt, type Spieler } from './logik';
import { autoAmStart, autoHindernisse, autoTakt, type Auto } from './fahrzeug';
import { AUTO_KREIS, FAHRSTRECKEN, GEHSTRECKEN, WAGEN_HALB, beruehrt, leuteKaesten, stelle, verkehrAmStart, verkehrTakt, wagenKaesten, type Hindernis } from './verkehr';
import { LEERER_KURIER, TOUREN, kurierBereinigen, kurierTakt, type Kurier } from './kurier';
import { GESCHICHTE_ANFANG, SCHRITTE, aufheben, geschichteBereinigen, geschichteZiel, liegtDa, obenAngekommen, plaudern, sprechen, struppiIstFreund, zuEnde, type Geschichte } from './geschichte';
import { HUETE, KUEKEN } from './spass';
import { BALL_RADIUS, ballAmStart, ballTakt } from './ball';
import { BOLZPLATZ } from './stadt';
import { STRECKE, begleiten } from './gegner';
import { stimmung, uhrzeit } from './tageszeit';
import { rng } from '../core/rng';

const Z = WOHNVIERTEL;
const K = hindernisse(Z);
const SCHRITTWEITE = 0.4;

/**
 * Flutfüllung mit Sprüngen: Ein Feld ist erreichbar, wenn man mit höchstens 1,25 m Anstieg (gesprungen werden 1,42) und
 * höchstens zwei Metern Weite hinkommt. Beweist, dass jeder Stern zu holen ist — auch der im Baumhaus.
 */
const erreichbar = (() => {
  const n = Math.floor((Z.grenze - FIGUR_RADIUS) / SCHRITTWEITE);
  const hoehen = new Map<number, number>();
  const nr = (i: number, j: number) => (i + n) * (2 * n + 1) + j + n;
  /** Standhöhe in diesem Feld für jemanden, der von `von` kommt, oder null, wenn dort eine Wand ist. */
  const stand = (x: number, z: number, von: number, nahK: typeof K) => {
    const h = bodenhoehe(Z, x, z, von + 1.25);
    return nahK.some((k) => k.hoehe > h + 0.05 && Math.hypot(Math.max(0, Math.abs(x - k.x) - k.breite / 2), Math.max(0, Math.abs(z - k.z) - k.tiefe / 2)) < FIGUR_RADIUS) ? null : h;
  };
  const offen: [number, number, number][] = [[Math.round(Z.spawn.x / SCHRITTWEITE), Math.round(Z.spawn.z / SCHRITTWEITE), 0]];
  hoehen.set(nr(offen[0]![0], offen[0]![1]), 0);
  while (offen.length) {
    const [i, j, h] = offen.pop()!;
    const [px, pz] = [i * SCHRITTWEITE, j * SCHRITTWEITE];
    const nahK = K.filter((k) => Math.abs(k.x - px) < k.breite / 2 + 2.6 && Math.abs(k.z - pz) < k.tiefe / 2 + 2.6);
    // Gesprungen wird nur dort, wo es etwas zum Hinaufspringen gibt — sonst rechnete die Suche ewig.
    const weit = h > 0.3 || nahK.some((k) => k.hoehe < 1.6 || (k as { begehbar?: boolean }).begehbar) ? 4 : 1;
    for (let a = -weit; a <= weit; a++) for (let b = -weit; b <= weit; b++) {
      const [ni, nj] = [i + a, j + b];
      if (Math.abs(ni) > n || Math.abs(nj) > n || Math.hypot(a, b) > 4) continue;
      const nh = stand(ni * SCHRITTWEITE, nj * SCHRITTWEITE, h, nahK);
      if (nh === null || nh > h + 1.25) continue;
      const alt = hoehen.get(nr(ni, nj));
      if (alt !== undefined && alt >= nh) continue;
      // Beim Springen darf nichts Höheres im Weg stehen.
      const oben = Math.max(h, nh) + 0.4;
      const quer = Array.from({ length: 3 }, (_, q) => [(i + (a * (q + 1)) / 4) * SCHRITTWEITE, (j + (b * (q + 1)) / 4) * SCHRITTWEITE] as const);
      if (quer.some(([x, z]) => nahK.some((k) => k.hoehe > oben && Math.abs(x - k.x) < k.breite / 2 + 0.3 && Math.abs(z - k.z) < k.tiefe / 2 + 0.3))) continue;
      hoehen.set(nr(ni, nj), nh);
      offen.push([ni, nj, nh]);
    }
  }
  return (x: number, z: number, y: number, r: number) => {
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const [i, j] = [Math.round(x / SCHRITTWEITE) + a, Math.round(z / SCHRITTWEITE) + b];
      const h = hoehen.get(nr(i, j));
      // Greifhöhe im Stehen 1,9 m, im Sprung gut einen Meter mehr.
      if (h !== undefined && Math.hypot(i * SCHRITTWEITE - x, j * SCHRITTWEITE - z) < r && h + 1.9 + 1.1 > y) return true;
    }
    return false;
  };
})();

describe('Die Stadt', () => {
  it('lässt jeden Stern, jedes Werkzeug und jedes Fundstück erreichen', () => {
    // Was auf dem Meer liegt oder nur im Flug zu holen ist, prüft `neues.test.ts`.
    const dinge = [...Z.sammelstuecke, ...Z.werkzeuge, ...HUETE, ...KUEKEN.map((k, i) => ({ ...k, id: `kueken-${i}`, y: 0.3 })), ...SCHRITTE.flatMap((s) => ('stuecke' in s ? s.stuecke : []))]
      .filter((d) => d.x < 62 && !['st-49', 'st-50', 'st-51'].includes(d.id));
    expect(dinge.filter((d) => !erreichbar(d.x, d.z, d.y, 1)).map((d) => d.id)).toEqual([]);
  });
  it('hat hohe Sterne, die vom Boden aus niemand bekommt', () => {
    // Greifen 1,9 plus Sprung 1,42: Was darüber liegt, braucht wirklich einen Aufstieg.
    expect(Z.sammelstuecke.filter((s) => s.y > 3.4).length).toBeGreaterThanOrEqual(3);
  });
  it('stellt alle Leute frei hin und erreichbar', () => {
    for (const n of [...Z.npcs, ...STRECKE]) {
      const g = kollisionLoesen(n.x, n.z, 0.35, K);
      expect(Math.hypot(g.x - n.x, g.z - n.z)).toBeLessThan(0.01);
      expect(erreichbar(n.x, n.z, 0, 1)).toBe(true);
    }
  });
  it('hält Fahrspuren und Gehwege frei', () => {
    for (const s of FAHRSTRECKEN) for (let w = 0; w < s.laenge; w += 0.5) {
      const p = stelle(s, w);
      const g = kollisionLoesen(p.x, p.z, 1, K);
      expect(Math.hypot(g.x - p.x, g.z - p.z)).toBeLessThan(0.01);
    }
    for (const s of GEHSTRECKEN) for (let w = 0; w < s.laenge; w += 0.5) {
      const p = stelle(s, w);
      const g = kollisionLoesen(p.x, p.z, FIGUR_RADIUS, K);
      expect(Math.hypot(g.x - p.x, g.z - p.z), `${p.x.toFixed(1)} ${p.z.toFixed(1)}`).toBeLessThan(0.01);
    }
  });
  it('kreuzt keine Fahrspur mit einer anderen', () => {
    const reihen = FAHRSTRECKEN.map((s) => Array.from({ length: Math.floor(s.laenge) }, (_, i) => stelle(s, i)));
    for (let a = 0; a < reihen.length; a++) for (let b = a + 1; b < reihen.length; b++) {
      for (const p of reihen[a]!) for (const q of reihen[b]!) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.9);
    }
  });
  it('nennt jedes Viertel beim Namen', () => {
    expect(new Set(Z.sammelstuecke.map((s) => viertel(s.x, s.z))).size).toBe(11);
  });
});

describe('Verkehr', () => {
  it('fährt niemanden an, auch wenn jemand zehn Minuten blind durch die Stadt läuft', () => {
    const z = rng('blind');
    let v = verkehrAmStart(1);
    let s: Spieler = spielerAmStart(Z);
    let e = { ...KEINE_EINGABE };
    let naechst = 9;
    for (let i = 0; i < 60 * 600; i++) {
      if (i % 50 === 0) {
        const w = z.zahl() * 6.283;
        // Meist auf der Straße unterwegs: Dort ist es am gefährlichsten.
        e = { x: Math.cos(w) - s.x * 0.02, z: Math.sin(w) - s.z * 0.02, rennen: z.zahl() < 0.6, springen: z.zahl() < 0.1 };
      }
      s = takt(s, e, Z, 1 / 60, [...K, ...wagenKaesten(v, s)]);
      v = verkehrTakt(v, [{ x: s.x, z: s.z, r: FIGUR_RADIUS }], null, 1 / 60);
      for (const w of v.wagen) {
        if (Math.abs(w.x - s.x) > 6 || Math.abs(w.z - s.z) > 6 || w.tempo < 0.05) continue;
        if (beruehrt(w, WAGEN_HALB[w.art], { x: s.x, z: s.z, r: FIGUR_RADIUS }, -0.02)) naechst = -1;
      }
    }
    expect(naechst).toBe(9);
  });
  it('kommt ohne Störung überall durch und staut sich nie', () => {
    let v = verkehrAmStart(3);
    const start = v.wagen.map((w) => w.weg);
    const gefahren = start.map(() => 0);
    for (let i = 0; i < 60 * 90; i++) {
      const alt = v;
      v = verkehrTakt(v, [], null, 1 / 60);
      v.wagen.forEach((w, k) => { gefahren[k]! += (w.weg - alt.wagen[k]!.weg + FAHRSTRECKEN[w.strecke]!.laenge) % FAHRSTRECKEN[w.strecke]!.laenge; });
    }
    for (const g of gefahren) expect(g).toBeGreaterThan(250);
  });
  it('wartet hinter einem Hindernis und fährt danach weiter', () => {
    let v = verkehrAmStart(3);
    const sperre: Hindernis = { ...stelle(FAHRSTRECKEN[4]!, 40), r: AUTO_KREIS };
    for (let i = 0; i < 60 * 80; i++) v = verkehrTakt(v, [sperre], null, 1 / 60);
    const stau = v.wagen.filter((w) => w.strecke === 4 && w.tempo < 0.1).length;
    expect(stau).toBeGreaterThan(3);
    for (let i = 0; i < 60 * 12; i++) v = verkehrTakt(v, [], null, 1 / 60);
    expect(v.wagen.every((w) => w.tempo > 1.5)).toBe(true);
  });
});

/** Fährt eine Tour auf den Straßen, rechts und mit Überholen. `gas` 1 = Vollgas. */
function tourFahren(nr: number, gas: number): number {
  const ecken = [-RING, 0, RING].flatMap((x) => [-RING, 0, RING].map((z) => ({ x, z })));
  const aufStrasse = (a: { x: number; z: number }, b: { x: number; z: number }) => (Math.abs(a.x - b.x) < 3 && Math.min(...[-RING, 0, RING].map((q) => Math.abs(q - a.x))) < 3.5) || (Math.abs(a.z - b.z) < 3 && Math.min(...[-RING, 0, RING].map((q) => Math.abs(q - a.z))) < 3.5);
  const weg = (von: { x: number; z: number }, nach: { x: number; z: number }) => {
    const knoten = [von, nach, ...ecken];
    const weit = knoten.map(() => Infinity);
    const vor = knoten.map(() => -1);
    weit[0] = 0;
    const offen = new Set(knoten.keys());
    while (offen.size) {
      const i = [...offen].reduce((a, b) => (weit[a]! <= weit[b]! ? a : b));
      offen.delete(i);
      for (const j of offen) if (aufStrasse(knoten[i]!, knoten[j]!)) {
        const w = weit[i]! + Math.hypot(knoten[i]!.x - knoten[j]!.x, knoten[i]!.z - knoten[j]!.z) + 2;
        if (w < weit[j]!) { weit[j] = w; vor[j] = i; }
      }
    }
    const r: { x: number; z: number }[] = [];
    for (let i = 1; i > 0; i = vor[i]!) r.unshift(knoten[i]!);
    return r;
  };
  const kaesten = autoHindernisse(Z);
  let v = verkehrAmStart(5);
  let a: Auto = { ...autoAmStart(Z), x: 0, z: 0 };
  let k: Kurier = { ...LEERER_KURIER, phase: 'bereit', tour: nr, rest: TOUREN[nr]!.frist, geschafft: nr };
  let route = weg(a, TOUREN[nr]!.ringe[0]!);
  for (let i = 0; i < 60 * 200; i++) {
    const p = route[0] ?? TOUREN[nr]!.ringe[k.naechster]!;
    if (route.length > 1 && Math.hypot(p.x - a.x, p.z - a.z) < 5) route.shift();
    let w = Math.atan2(p.z - a.z, p.x - a.x);
    // Steht oder kriecht vorn einer, lenkt man links vorbei.
    const vorn = v.wagen.some((f) => { const d = Math.hypot(f.x - a.x, f.z - a.z); return d < 5.5 && Math.cos(Math.atan2(f.z - a.z, f.x - a.x) - w) > 0.6; });
    if (vorn && a.tempo < 3) w -= 1;
    a = autoTakt(a, { x: Math.cos(w) * gas, z: Math.sin(w) * gas }, Z, 1 / 60, [...kaesten, ...wagenKaesten(v, a), ...leuteKaesten(v, a)]);
    v = verkehrTakt(v, [{ x: a.x, z: a.z, r: AUTO_KREIS }], a, 1 / 60);
    const s = kurierTakt(k, a, true, 1 / 60);
    k = s.stand;
    if (s.ereignis === 'ring') route = weg(a, TOUREN[nr]!.ringe[k.naechster]!);
    if (s.ereignis === 'geschafft') return k.rest;
    if (s.ereignis === 'zeit') return -1;
  }
  return -2;
}

describe('Kuriertouren im Verkehr', () => {
  it('sind alle mit Gas zu schaffen, und Trödeln merkt man', () => {
    TOUREN.forEach((t, i) => {
      const schnell = tourFahren(i, 1);
      if ((globalThis as { process?: { env: Record<string, string> } }).process?.env['MESSEN']) console.log(t.name, t.frist, schnell.toFixed(1), tourFahren(i, 0.6).toFixed(1));
      expect(schnell / t.frist).toBeGreaterThan(0.2);
      expect(tourFahren(i, 0.6)).toBeLessThan(schnell);
    });
  });
  it('schaltet der Reihe nach frei und versteht alte Spielstände', () => {
    expect(kurierBereinigen({ phase: 'fertig', beste: 20 })).toMatchObject({ geschafft: 1, tour: 0, phase: 'fertig' });
    expect(kurierBereinigen({ phase: 'bereit', tour: 2, geschafft: 1 }).tour).toBe(1);
  });
});

describe('Die Geschichte', () => {
  it('lässt sich von Anfang bis Ende durchspielen und zählt nichts doppelt', () => {
    let g: Geschichte = GESCHICHTE_ANFANG;
    let xp = 0;
    for (let i = 0; i < 100 && !zuEnde(g); i++) {
      expect(geschichteZiel(g)).toBeTruthy();
      // Unterwegs neu gestartet: Der Stand muss derselbe bleiben.
      expect(geschichteBereinigen(JSON.parse(JSON.stringify(g)))).toEqual(g);
      const s = SCHRITTE[g.schritt]!;
      const f = s.art === 'reden' ? sprechen(g, s.wer)! : s.art === 'struppi' ? sprechen(g, 'struppi')! : s.art === 'fahren' ? obenAngekommen(g)! : aufheben(g, liegtDa(g)[0]!.id);
      xp += f.xp;
      expect(f.nachher).not.toEqual(g);
      g = f.nachher;
    }
    expect(zuEnde(g)).toBe(true);
    expect(struppiIstFreund(g)).toBe(true);
    expect(xp).toBe(SCHRITTE.reduce((a, s) => a + s.xp, 0));
    expect(liegtDa(g)).toEqual([]);
  });
  it('zeigt bei einer Fährte immer nur die nächste Spur', () => {
    const g = { schritt: SCHRITTE.findIndex((s) => s.art === 'faehrte'), gefunden: [] };
    expect(liegtDa(g)).toHaveLength(1);
    expect(aufheben(g, 'spur-3').nachher).toBe(g);
  });
  it('redet nur mit Leuten, die es gibt, und hat für jeden einen Satz', () => {
    const da = new Set(Z.npcs.map((n) => n.id));
    for (const s of SCHRITTE) if (s.art === 'reden') expect(da.has(s.wer)).toBe(true);
    for (const n of da) if (n !== 'paula' && n !== 'emil' && n !== 'pfiff') for (const e of [0, 12, SCHRITTE.length]) expect(plaudern(n, { schritt: e, gefunden: [] }).zeilen[0]!.wer).not.toBe('?');
  });
  it('verträgt Unsinn aus dem Speicher', () => {
    expect(geschichteBereinigen(null)).toEqual(GESCHICHTE_ANFANG);
    expect(geschichteBereinigen({ schritt: 999, gefunden: ['x'] })).toEqual({ schritt: SCHRITTE.length, gefunden: [] });
    expect(geschichteBereinigen({ schritt: 2, gefunden: ['apfel-1', 'apfel-1', 'apfel-2', 'apfel-3'] }).schritt).toBe(3);
  });
});

describe('Bolzplatz', () => {
  const lauf = (rennen: boolean, zVersatz: number) => {
    let s: Spieler = { ...spielerAmStart(Z), x: BOLZPLATZ.x - 6, z: BOLZPLATZ.z + zVersatz };
    let b = ballAmStart();
    for (let i = 0; i < 60 * 25; i++) {
      // Hinter den Ball laufen und dann aufs rechte Tor zu.
      const seite = Math.sign(BOLZPLATZ.z - b.z) || 1;
      const dahinter = s.x < b.x - 0.6;
      const zx = dahinter ? b.x + 0.3 - s.x : b.x - 1.8 - s.x;
      const zz = dahinter ? b.z - seite * Math.min(0.3, Math.abs(b.z - BOLZPLATZ.z) * 0.3) - s.z : b.z + (Math.abs(s.x - b.x) < 1 ? seite * 1.3 : 0) - s.z;
      const l = Math.hypot(zx, zz) || 1;
      s = takt(s, { x: zx / l, z: zz / l, rennen, springen: false }, Z, 1 / 60, K);
      const r = ballTakt(b, s, 1 / 60);
      b = r.ball;
      expect(Math.abs(b.x)).toBeLessThan(BOLZPLATZ.breite / 2 + 1.5);
      expect(Math.abs(b.z - BOLZPLATZ.z)).toBeLessThan(BOLZPLATZ.tiefe / 2);
      if (r.tor) return i / 60;
    }
    return -1;
  };
  it('lässt mit etwas Zielen Tore schießen', () => {
    for (const v of [-1.5, 0, 1.5]) expect(lauf(true, v)).toBeGreaterThan(0);
  });
  it('legt den Ball nach dem Tor zurück', () => {
    let b = { ...ballAmStart(), jubel: 0.5, x: 14 };
    for (let i = 0; i < 40; i++) b = ballTakt(b, null, 1 / 60).ball;
    expect(b).toEqual(ballAmStart());
    expect(b.y).toBe(BALL_RADIUS);
  });
});

describe('Struppi als Begleiter und die Tageszeit', () => {
  it('bleibt in der Nähe, ohne einem auf die Füße zu treten', () => {
    let b = { x: -5, z: 0, blick: 0, tempo: 0 };
    let s = spielerAmStart(Z);
    for (let i = 0; i < 600; i++) {
      s = takt(s, { x: 0, z: i < 400 ? -1 : 0, rennen: true, springen: false }, Z, 1 / 60, K);
      b = begleiten(b, s, 1 / 60);
      if (i > 120) expect(Math.hypot(b.x - s.x, b.z - s.z)).toBeLessThan(4);
    }
    expect(Math.hypot(b.x - s.x, b.z - s.z)).toBeGreaterThan(1);
  });
  it('läuft ohne Sprung über Mitternacht und bleibt nachts hell genug', () => {
    for (let t = 0; t < 2; t += 0.005) {
      const [a, b] = [stimmung(t), stimmung(t + 0.005)];
      expect(Math.abs(a.staerke - b.staerke)).toBeLessThan(0.2);
      expect(a.staerke + a.grund).toBeGreaterThan(2.2);
    }
    expect(uhrzeit(0)).toBe(12);
    expect(uhrzeit(0.5)).toBe(0);
  });
});
