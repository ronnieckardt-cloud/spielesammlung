import * as THREE from 'three';
import { BOMBE, JE_SCHIFF, REIHE, TROCKNET, TURM, erobert, fahrtAnteil, festung, wachenZahl, type Festung, type Gefecht, type Kaempfer, type Wache } from './eroberung';
import { INSELN, N, hoehe } from './karte';
import type { Abgeleitet, Welt } from './logik';
import { besatzung, stadtFeld } from './fehde';
import { MAST_HOCH } from './kraehe3d';
import { FELD, type Modell } from './modelle3d';
import { SCHAF_TAKT } from './tiere3d';
import type { Epoche } from './waren';

/** Krähes Lager auf den vier Inseln und alles, was bei einer Eroberung zu sehen ist. Rechnet nichts aus, das steht in `eroberung.ts`. */
type Schwarm = { dazu: (m: THREE.Matrix4, farbe?: THREE.Color, weg?: number) => void };
export type Hilfen = {
  szene: THREE.Scene; kamera: THREE.Camera; tropfen: THREE.InstancedMesh;
  S: (m: Modell, e?: Epoche, fern?: boolean) => Schwarm; L: (m: Modell, e?: Epoche) => Schwarm;
  stell: (x: number, y: number, z: number, dreh?: number, gr?: number, hoch?: number) => THREE.Matrix4;
  sichtbar: (x: number, z: number, rand?: number) => boolean;
  schaukeln: (name: string, x: number, y: number, ziel: number, dt: number, gr?: number) => THREE.Matrix4;
  kielwasser: (x: number, y: number, dreh: number, lang: number, breit: number) => void;
  seePos: (p: readonly number[], weit: number) => { x: number; y: number; w: number } | null;
};
/** Was die Anzeige weiß: wen man gerade befehligt und wohin zuletzt geschickt wurde. */
export type Befehl = { wer: Kaempfer['sorte'] | 'alle'; ziel: { x: number; y: number; alter: number } | null };
const GR = 1.5;
/** Wer nicht zu Krähe gehört, trägt Rot: die Verteidiger einer fremden Stadt und Besatzer in der eigenen. */
const [ANDERE, KREIS_ANDERE] = [new THREE.Color('#d8452e'), new THREE.Color('#ff9a4a')];
const [BLAU, GRUEN, NASS, BANDE] = ['#2f74b8', '#3a9a5c', '#7f95a3', '#4a3a5c'].map((f) => new THREE.Color(f)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
const [KREIS, KREIS_AN, KREIS_ER, ROT, HELL] = ['#8fd0ff', '#ffe27a', '#b48ae0', '#ff5a3c', '#ffffff'].map((f) => new THREE.Color(f)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color];
const [GUT, MITTEL, SCHLECHT, DUNKEL, LILATON] = ['#5fd06a', '#ffc93c', '#ff6a4a', '#1c2530', '#c2a2ee'].map((f) => new THREE.Color(f)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color, THREE.Color];
const boden = (x: number, y: number) => Math.max(0, hoehe(x, y));

export function schlachtBauen(h: Hilfen) {
  const flach = (g: THREE.BufferGeometry, deck: number, zahl: number, reihe: number) => { const m = new THREE.InstancedMesh(g.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: deck, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), zahl); m.frustumCulled = false; m.count = 0; m.renderOrder = reihe; h.szene.add(m); return m; };
  const ringe = flach(new THREE.RingGeometry(0.84, 1, 36), 0.9, 90, 5);
  const weiten = flach(new THREE.RingGeometry(0.978, 1, 90), 0.75, 6, 4);
  const scheiben = flach(new THREE.CircleGeometry(1, 36), 0.34, 20, 4);
  const balken = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false, transparent: true }), 160);
  balken.frustumCulled = false; balken.count = 0; balken.renderOrder = 9; h.szene.add(balken);
  let [ri, sch, bal, we] = [0, 0, 0, 0];
  const [M, P, G, Q] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()];
  const lege = (m: THREE.InstancedMesh, i: number, x: number, y: number, r: number, f: THREE.Color, hoch = 0.13) => { m.setMatrixAt(i, M.compose(P.set(x * FELD, boden(x, y) + hoch, y * FELD), Q.identity(), G.set(r, 1, r))); m.setColorAt(i, f); };
  const ring = (x: number, y: number, r: number, f: THREE.Color, hoch?: number) => { if (ri < 90) lege(ringe, ri++, x, y, r, f, hoch); };
  const scheibe = (x: number, y: number, r: number, f: THREE.Color) => { if (sch < 20) lege(scheiben, sch++, x, y, r, f, 0.1); };
  const [rechts, vor] = [new THREE.Vector3(), new THREE.Vector3()];
  /** Ein Balken über dem Kopf, immer zur Kamera gedreht. */
  const leiste = (x: number, hoch: number, y: number, k: number, f: THREE.Color, b = 1.5) => {
    if (bal > 157) return;
    const v = Math.max(0.02, Math.min(1, k));
    P.set(x * FELD, hoch, y * FELD); balken.setMatrixAt(bal, M.compose(P, h.kamera.quaternion, G.set(b + 0.16, 0.36, 1))); balken.setColorAt(bal++, DUNKEL);
    P.set(x * FELD, hoch, y * FELD).addScaledVector(rechts, (-b * (1 - v)) / 2).addScaledVector(vor, 0.05); balken.setMatrixAt(bal, M.compose(P, h.kamera.quaternion, G.set(b * v, 0.2, 1))); balken.setColorAt(bal++, f);
  };
  let nass = 0;
  const tropf = (x: number, y: number, z: number, r: number) => { if (nass < 420) h.tropfen.setMatrixAt(nass++, h.stell(x, y, z, 0, r)); };
  const platsch = (x: number, y: number, z: number, u: number, n: number, weit = 1) => { for (let k = 0; k < n; k++) { const c = k * 2.4; const r = u * weit * (1.4 + (k % 3) * 0.5); tropf(x + Math.cos(c) * r, y + (u * 2.4 - u * u * 4.2) * weit + (k % 2) * 0.2, z + Math.sin(c) * r, 0.17 * (1 - u * 0.7) * (0.6 + weit * 0.4)); } };
  /** Niemand dreht sich ruckartig um. */
  const kopf = new WeakMap<object, number>();
  const gedreht = (p: { dreh: number }, dt: number) => { const alt = kopf.get(p) ?? p.dreh; const d = Math.atan2(Math.sin(p.dreh - alt), Math.cos(p.dreh - alt)); const w = alt + d * Math.min(1, dt * 11); kopf.set(p, w); return w; };
  /** Die Schrittzahl geht beim Anhalten auf, sonst stünde jemand auf einem Bein. */
  const schritt = (p: { weg: number; geht: boolean }) => { const w = (p.weg * FELD) / GR; return p.geht ? w : (Math.round((w * SCHAF_TAKT) / Math.PI) * Math.PI) / SCHAF_TAKT; };
  const platzer: { x: number; y: number; alter: number; weit: number }[] = [];
  let vorige: Gefecht['bomben'] = [];

  /** Palisade, Tor, Türme, Zelte: steht fest, solange die Insel Krähe gehört. */
  function lager(w: Welt, a: Abgeleitet, e: Epoche, schlicht: boolean) {
    for (const i of REIHE) {
      const f = festung(i);
      if (!h.sichtbar(f.mast.x * FELD, f.mast.y * FELD, 16)) continue;
      const [mx, my] = [f.mast.x - 0.5, f.mast.y - 0.5];
      if (erobert(w, i)) { const q = my * N + mx; if (!a.belegt[q] && !w.wege.has(q)) h.S('stadtmast', e).dazu(h.stell(f.mast.x * FELD, 0, f.mast.y * FELD, 0, 1.25)); continue; }
      const an = (m: Modell, q: number, dreh = 0, farbe?: THREE.Color, gr = 1) => h.S(m, e, m === 'wachturm' && schlicht).dazu(h.stell(((q % N) + 0.5) * FELD, 0, (Math.floor(q / N) + 0.5) * FELD, dreh, gr), farbe);
      const quer = (q: number) => Math.abs(Math.floor(q / N) - my) === 3;
      const ost = (q: number) => (quer(q) ? 0 : Math.PI / 2);
      for (const p of f.wand) if (p.ecke) { const [dx, dy] = [(p.feld % N) - mx, Math.floor(p.feld / N) - my]; an('pfahlecke', p.feld, dx < 0 ? (dy < 0 ? 0 : Math.PI / 2) : dy < 0 ? -Math.PI / 2 : Math.PI); } else an('pfahlwand', p.feld, ost(p.feld));
      an('kraehentor', f.tor, ost(f.tor));
      for (const t of f.tuerme) an('wachturm', t, 0, LILATON);
      f.zelte.forEach((z, k) => an('kraehenzelt', z, 0.35 - k * 0.5, undefined, 0.95));
      an('kraehenmast', my * N + mx); an('lagerplatz', my * N + mx);
    }
  }
  /** Ohne Gefecht stehen die Wachen auf ihren Posten herum. */
  function ruhe(w: Welt, f: Festung, insel: number, e: Epoche, t: number) {
    const [x, y] = [f.mast.x * FELD, f.mast.y * FELD];
    h.S('kraehentuch').dazu(h.stell(x, MAST_HOCH, y, 0, 1));
    for (const q of f.tuerme) h.S('turmbanner').dazu(h.stell(((q % N) + 0.5) * FELD, 0, (Math.floor(q / N) + 0.5) * FELD));
    const stark = INSELN[insel]!.kraehe!;
    const n = Math.min(f.posten.length, wachenZahl(stark, w.schwere));
    for (let i = 0; i < n; i++) {
      const q = f.posten[i]!;
      const [px, py] = [(q % N) + 0.35, Math.floor(q / N) + 0.35];
      const raus = Math.atan2(px - f.mast.x, py - f.mast.y);
      h.L(stark === 4 && i === 2 ? 'raeuber1' : 'raeuber0', e).dazu(h.stell(px * FELD, boden(px, py) + 0.04, py * FELD, raus + Math.sin(t * 0.5 + i * 2) * 0.7 * Math.sin(t * 0.13 + i), GR), BANDE, 0);
    }
  }
  /** Fremde Leute auf der eigenen Insel: ihre Fahne in der Mitte und Wachen ringsum. */
  const felder = new Map<string, ReturnType<typeof stadtFeld>>();
  function besatzer3d(w: Welt, a: Abgeleitet, e: Epoche, t: number, jetzt: Gefecht | null) {
    for (const q of w.besetzt) {
      if (q.frei || (jetzt?.gegen?.art === 'frei' && jetzt.insel === q.insel)) continue;
      const k = `${w.stadt},${q.insel},${a.fassung},${w.bauten.length}`;
      if (!felder.has(k)) { if (felder.size > 6) felder.clear(); felder.set(k, stadtFeld(w, a, q.insel, false)); }
      const f = felder.get(k)?.f;
      if (!f || !h.sichtbar(f.mast.x * FELD, f.mast.y * FELD, 14)) continue;
      h.L('kraehenmast', e).dazu(h.stell(f.mast.x * FELD, 0, f.mast.y * FELD)); h.S('stadttuch').dazu(h.stell(f.mast.x * FELD, MAST_HOCH, f.mast.y * FELD), ANDERE);
      const n = Math.min(f.posten.length, besatzung(w, q));
      for (let i = 0; i < n; i++) { const [px, py] = [(f.posten[i]! % N) + 0.4, Math.floor(f.posten[i]! / N) + 0.4]; h.L('spritzer', e).dazu(h.stell(px * FELD, boden(px, py) + 0.04, py * FELD, Math.atan2(px - f.mast.x, py - f.mast.y) + Math.sin(t * 0.5 + i * 2) * 0.6, GR), ANDERE, 0); ring(px, py, 0.9, KREIS_ANDERE); }
    }
  }
  function schiffe(g: Gefecht, e: Epoche, dt: number, ruhig: boolean) {
    const s = g.f.straende[g.strand]!;
    const [lx, ly] = [(s.land % N) + 0.5, Math.floor(s.land / N) + 0.5];
    const an = Math.atan2(lx - s.boot.x, ly - s.boot.y);
    const n = Math.max(1, Math.ceil(g.leute.length / JE_SCHIFF));
    const k = fahrtAnteil(g);
    const lang = g.route.length > 1 ? g.route.slice(1).reduce((r, q, i) => r + Math.hypot((q % N) - (g.route[i]! % N), Math.floor(q / N) - Math.floor(g.route[i]! / N)), 0) : 0;
    const weich = k * k * (3 - 2 * k);
    for (let i = 0; i < n; i++) {
      const seit = (i - (n - 1) / 2) * 2.3;
      const hinten = (1 - weich) * i * 3.4;
      const da = Math.max(0, lang - 34) + Math.min(34, lang) * weich - hinten;
      const o = lang && k < 1 ? h.seePos(g.route, Math.max(0, da)) : { x: s.boot.x - Math.sin(an) * (1 - weich) * 24, y: s.boot.y - Math.cos(an) * (1 - weich) * 24, w: an };
      if (!o) continue;
      const w = weich > 0.9 ? an : o.w;
      const [x, y] = [o.x + Math.cos(w) * seit * Math.min(1, 0.4 + weich), o.y - Math.sin(w) * seit * Math.min(1, 0.4 + weich)];
      h.S('schiff', e).dazu(h.schaukeln(`zug${i}`, x, y, w, dt, 0.9));
      if (k < 0.97 && !ruhig) h.kielwasser(x, y, w, 10, 6);
    }
  }
  function kampf(g: Gefecht, b: Befehl, jetzt: Epoche, t: number, dt: number, ruhig: boolean) {
    const f = g.f;
    // Jeder kommt aus seinem Zeitalter, auch wenn die Städte weit auseinander sind.
    const [e, dort] = g.gegen ? [g.gegen.wir, g.gegen.sie] : [jetzt, jetzt];
    const stadt = !!g.gegen;
    const [lila, bande] = stadt ? [KREIS_ANDERE, ANDERE] : [KREIS_ER, BANDE];
    schiffe(g, e, dt, ruhig);
    if (stadt) h.L('kraehenmast', dort).dazu(h.stell(f.mast.x * FELD, 0, f.mast.y * FELD));
    const zittert = (p: { nass: number }, i: number) => (p.nass > 0 && !ruhig ? Math.sin(t * 26 + i) * 0.3 : 0);
    // --- Fahne und Türme ---
    if (g.fahne.amMast) { h.S(stadt ? 'stadttuch' : 'kraehentuch').dazu(h.stell(f.mast.x * FELD, MAST_HOCH - g.fahne.unten * 5.2, f.mast.y * FELD), stadt ? ANDERE : undefined); if (g.fahne.unten > 0.01) leiste(f.mast.x, MAST_HOCH + 1.2, f.mast.y, g.fahne.unten, HELL, 2.6); }
    else if (g.fahne.bei === null) { const [x, y] = [g.fahne.x, g.fahne.y]; h.S(stadt ? 'stadtlast' : 'fahnenlast').dazu(h.stell(x * FELD, boden(x, y) - 0.4, y * FELD, 0.7, 1.3), stadt ? ANDERE : undefined); ring(x, y, 1.5 + (ruhig ? 0 : Math.sin(t * 5) * 0.2), KREIS_AN); }
    for (const q of g.tuerme) { h.S(q.zu >= 1 ? 'turmzu' : stadt ? 'stadtbanner' : 'turmbanner').dazu(h.stell(q.x * FELD, 0, q.y * FELD), q.zu < 1 && stadt ? ANDERE : undefined); if (q.zu > 0 && q.zu < 1) leiste(q.x, 9.6, q.y, q.zu, KREIS, 2.4); if (q.zu < 1) { if (we < 6) lege(weiten, we++, q.x, q.y, TURM.reich * FELD, lila, 0.22); } }
    if (g.phase !== 'fahrt') g.leute.forEach((p, i) => {
      const [x, y] = [p.x, p.y];
      const tritt = schritt(p);
      const hub = p.geht ? Math.abs(Math.cos(tritt * 4.2)) * 0.05 : 0;
      const m = h.stell(x * FELD, boden(x, y) + 0.04 + hub, y * FELD, gedreht(p, dt) + zittert(p, i), GR);
      h.L(p.sorte, e).dazu(m, p.raus ? NASS : p.hilft ? GRUEN : BLAU, tritt);
      if (p.fahne) { h.S(stadt ? 'stadtlast' : 'fahnenlast').dazu(m, stadt ? ANDERE : undefined); ring(x, y, 1.5 + (ruhig ? 0 : Math.sin(t * 6) * 0.2), KREIS_AN); } else if (!p.raus) ring(x, y, 0.95, b.wer === 'alle' || b.wer === p.sorte ? KREIS_AN : KREIS);
      if (p.nass > 0) platsch(x * FELD, 1.7, y * FELD, 1 - p.nass / 0.4, 6);
      if (p.raus) { leiste(x, 3.7, y, 1 - p.trocknet / TROCKNET.wir, HELL, 1.3); if (!ruhig) for (let k = 0; k < 2; k++) { const u = (t * 1.6 + i * 0.37 + k * 0.5) % 1; tropf(x * FELD + Math.sin(i * 3 + k * 4) * 0.5, 2 - u * 1.9, y * FELD + Math.cos(i * 5 + k * 3) * 0.5, 0.1); } }
      else if (p.mut < p.max) { const k = p.mut / p.max; leiste(x, 3.7, y, k, k > 0.6 ? GUT : k > 0.3 ? MITTEL : SCHLECHT, 1.3); }
    });
    g.wachen.forEach((q: Wache, i) => {
      const chef = q.art === 'kapitaen';
      let [hub, gr] = [0, chef ? GR * 1.15 : GR];
      if (q.raus) {
        // Ein Satz in die Luft, ein Platscher, weg ist er. Wieder zu sehen gibt es ihn, wenn er trocken ist.
        const u = (TROCKNET.sie - q.trocknet) / 0.7;
        if (chef) { if (u < 0) return; } else if (u > 1) return;
        if (!chef) { hub = Math.sin(u * Math.PI) * 1.6; gr *= Math.max(0.05, 1 - u * u); platsch(q.x * FELD, 1.2, q.y * FELD, u, 12, 1.4); }
      }
      const tritt = schritt(q);
      h.L(stadt ? (i % 4 === 2 ? 'schild' : 'spritzer') : chef ? 'raeuber1' : 'raeuber0', dort).dazu(h.stell(q.x * FELD, boden(q.x, q.y) + 0.04 + hub, q.y * FELD, gedreht(q, dt) + zittert(q, i) + (chef && q.raus ? Math.sin(t * 3) * 0.3 : 0), gr), bande, tritt);
      if (q.raus) return;
      ring(q.x, q.y, chef ? 1.25 : 0.9, lila);
      if (q.nass > 0) platsch(q.x * FELD, 1.7, q.y * FELD, 1 - q.nass / 0.4, 6);
      if (q.mut < q.max) leiste(q.x, chef ? 4.6 : 3.7, q.y, q.mut / q.max, lila, chef ? 2.2 : 1.3);
    });
    // --- Wasser ---
    for (const s of g.wasser) {
      const u = Math.min(1, s.alter / 0.32);
      const [ax, az, bx, bz] = [s.ax * FELD, s.ay * FELD, s.bx * FELD, s.by * FELD];
      const l = Math.hypot(bx - ax, bz - az);
      for (let k = 0; k < 9; k++) { const v = u * 1.35 - k * 0.055; if (v < 0.04 || v > 1) continue; tropf(ax + (bx - ax) * v, s.hoch * (s.hoch > 3 ? 1 : 1.35) * (1 - v) + 1.5 * v + Math.sin(v * Math.PI) * l * 0.12, az + (bz - az) * v, 0.17 - k * 0.011); }
    }
    // --- Wasserbomben: Der Kreis zeigt genau, wo es nass wird ---
    const boot = f.straende[g.strand]!.boot;
    for (const q of g.bomben) {
      const u = 1 - q.rest / q.dauer;
      const farbe = q.freund ? KREIS : ROT;
      ring(q.x, q.y, BOMBE.r * FELD, farbe, 0.2); scheibe(q.x, q.y, BOMBE.r * FELD * Math.max(0.05, u), farbe);
      if (!q.freund) h.S('ruf').dazu(h.stell(q.x * FELD, 3 + (ruhig ? 0 : Math.sin(t * 5) * 0.2), q.y * FELD, Math.PI / 4, 1.4));
      const chef = g.wachen.find((o) => o.art === 'kapitaen');
      const [vx, vy] = q.freund ? [boot.x, boot.y] : [chef?.x ?? f.mast.x, chef?.y ?? f.mast.y];
      const v = q.freund ? u : Math.max(0, (u - 0.45) / 0.55);
      if (v > 0) h.S('wasserbombe').dazu(h.stell((vx + (q.x - vx) * v) * FELD, 1.6 + Math.sin(v * Math.PI) * (q.freund ? 13 : 7) * 0.9, (vy + (q.y - vy) * v) * FELD, t * 4, 1.5));
    }
    for (const q of vorige) if (!g.bomben.includes(q)) platzer.push({ x: q.x, y: q.y, alter: 0, weit: 1 });
    vorige = [...g.bomben];
    for (const q of platzer) { q.alter += dt; const u = q.alter / 0.6; if (u < 1) { platsch(q.x * FELD, 0.6, q.y * FELD, u, 26, 2.6); ring(q.x, q.y, BOMBE.r * FELD * (0.5 + u * 0.6), HELL, 0.2); } }
    while (platzer[0] && platzer[0].alter > 0.6) platzer.shift();
    if (b.ziel && b.ziel.alter < 0.9) { const u = b.ziel.alter / 0.9; ring(b.ziel.x, b.ziel.y, 3.2 * (1 - u * 0.7), HELL, 0.24); ring(b.ziel.x, b.ziel.y, 1.1, KREIS_AN, 0.24); }
  }
  return {
    lager,
    bewegen(w: Welt, a: Abgeleitet, g: Gefecht | null, b: Befehl, e: Epoche, t: number, dt: number, ruhig: boolean) {
      [ri, sch, bal, we] = [0, 0, 0, 0]; nass = h.tropfen.count;
      rechts.set(1, 0, 0).applyQuaternion(h.kamera.quaternion); vor.set(0, 0, 1).applyQuaternion(h.kamera.quaternion);
      for (const i of REIHE) { if (erobert(w, i) || g?.insel === i) continue; const f = festung(i); if (h.sichtbar(f.mast.x * FELD, f.mast.y * FELD, 14)) ruhe(w, f, i, e, ruhig ? 0 : t); }
      if (w.besetzt.length) besatzer3d(w, a, e, ruhig ? 0 : t, g);
      if (g) kampf(g, b, e, t, dt, ruhig); else { vorige = []; platzer.length = 0; }
      for (const [m, n] of [[ringe, ri], [scheiben, sch], [weiten, we], [balken, bal], [h.tropfen, nass]] as const) { m.count = n; if (!n) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    },
    aufraeumen() { for (const m of [ringe, weiten, scheiben, balken]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } },
  };
}
