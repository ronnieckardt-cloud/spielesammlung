import * as THREE from 'three';
import type { Held } from './bewegung';
import { M } from './ding3d';
import { Form } from './form3d';
import { TEICHE, WASSER, beckenBoden, grund, teichTiefe } from './stadt';
import { FELSEN, STEGE, aufDerIlm, spiegel } from './wasser';
import { naechstesTor, ortVon, type Kurs, type Slalom } from './slalom';
import { rng } from '../core/rng';
import { einbauen, mitSonne, type Uni } from './stoffe3d';

/** Alles Sichtbare rund ums Wasser: gekacheltes Becken, Felsen, Schilf und Seerosen, Kajaks, Ringe auf der Oberfläche. */
type P3 = readonly [number, number, number];

/** Wände und Boden des Schwimmbeckens. Im Gelände ist an der Stelle ein Loch (`bodenBauen`). */
export function beckenBauen(u: Uni): THREE.Mesh {
  const q = TEICHE[1]!; const [p, n, k, idx]: number[][] = [[], [], [], []];
  const feld = (a: P3, b: P3, c: P3, d: P3, nv: P3, w: number) => { const e = p.length / 3; for (const v of [a, b, c, d]) { p.push(...v); n.push(...nv); k.push(w ? v[0] + v[2] : v[0] - q.x, w ? v[1] : v[2] - q.z, w); } idx.push(e, e + 1, e + 2, e, e + 2, e + 3); };
  const [x0, x1, z0, z1] = [q.x - q.b / 2, q.x + q.b / 2, q.z - q.t / 2, q.z + q.t / 2]; const N = 40; const oben = 0.04;
  for (let i = 0; i < N; i++) {
    const [a, b] = [x0 + (q.b * i) / N, x0 + (q.b * (i + 1)) / N]; const [ya, yb] = [beckenBoden(a), beckenBoden(b)];
    feld([a, ya, z0], [a, ya, z1], [b, yb, z1], [b, yb, z0], [0, 1, 0], 0);
    feld([a, ya, z0], [b, yb, z0], [b, oben, z0], [a, oben, z0], [0, 0, 1], 1); feld([b, yb, z1], [a, ya, z1], [a, oben, z1], [b, oben, z1], [0, 0, -1], 1);
  }
  feld([x0, beckenBoden(x0), z1], [x0, beckenBoden(x0), z0], [x0, oben, z0], [x0, oben, z1], [1, 0, 0], 1); feld([x1, beckenBoden(x1), z0], [x1, beckenBoden(x1), z1], [x1, oben, z1], [x1, oben, z0], [-1, 0, 0], 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('lage3', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.35, envMapIntensity: 0.3, side: THREE.DoubleSide });
  einbauen(m, u, 'attribute vec3 lage3; varying vec3 vLage3;', 'vLage3 = lage3;', 'varying vec3 vLage3;', /* glsl */ `
vec2 q = vLage3.xy; float unter = max(0., ${q.y.toFixed(2)} - vWelt.y); vec2 f2 = fract(q * 4.); float fu = min(min(f2.x, 1. - f2.x), min(f2.y, 1. - f2.y)); float sicht2 = 1. - smoothstep(.06, .3, fwidth(q.x * 4.) + fwidth(q.y * 4.));
vec3 c = mix(vec3(.5,.74,.8), vec3(.62,.82,.86), h1(floor(q * 4.))); c = mix(c, vec3(.86,.9,.9), step(fu, .05) * sicht2 * .7);
if (vLage3.z < .5) { float bahn = abs(fract(q.y / 4. + .5) - .5) * 4.; if (abs(q.x) < 22.5 && bahn < .14) c = vec3(.03,.13,.3); if (abs(abs(q.x) - 22.) < .14 && bahn < .6) c = vec3(.03,.13,.3); } else if (vWelt.y > ${(q.y - 0.02).toFixed(2)}) c = mix(vec3(.12,.36,.6), vec3(.9), step(.5, fract(q.x * 2.)) * .15);
vec2 W = vWelt.xz + vWelt.y * .6; float li = pow(1. - abs(viel(W * 1.3 + uZeit * .3) - .5) * 2., 9.) + pow(1. - abs(viel(W * 1.9 - uZeit * .22 + 7.) - .5) * 2., 11.); c += vec3(.28,.4,.38) * li * step(.01, unter) * (1. - uNacht * .85);
c = mix(c, vec3(.03,.3,.44), 1. - exp(-unter * .34)); diffuseColor.rgb = c;`, 'if (uNacht > .02) gLicht += vec3(.02,.16,.2) * uNacht;');
  const netz = new THREE.Mesh(g, mitSonne(m, u)); netz.receiveShadow = true; netz.matrixAutoUpdate = false; return netz;
}

/** Kajak, Bug bei +x, Wasserlinie bei y = 0. */
export function kajakForm(f: Form, farbe: string): void {
  const [L, B] = [2.1, 0.36]; const N = 22; const R = 14;
  const breit = (t: number) => B * Math.max(0.012, 1 - Math.abs(t) ** 2.4) ** 0.9; const kiel = (t: number) => -0.15 + 0.3 * Math.abs(t) ** 3.2; const deck = (t: number) => 0.2 + 0.11 * Math.abs(t) ** 2.6;
  const punkt = (t: number, a: number): THREE.Vector3 => { const c = Math.cos(a); const s = Math.sin(a); const [y0, y1] = [kiel(t), deck(t)]; const m = y0 + (y1 - y0) * 0.62; return new THREE.Vector3(t * L, s > 0 ? m + (y1 - m) * s ** 1.4 : m + (m - y0) * -(Math.abs(s) ** 0.75), c * breit(t)); };
  const teil = (von: number, bis: number, ton: string, r = 0) => { const p: number[] = []; const idx: number[] = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) { const v = punkt(-1 + (2 * i) / N, von + ((bis - von) * j) / R); if (r) v.y += r; p.push(v.x, v.y, v.z); if (i < N && j < R) { const e = i * (R + 1) + j; idx.push(e, e + 1, e + R + 1, e + 1, e + R + 2, e + R + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); f.rein(g, ton); };
  f.marke = M.lack; teil(-Math.PI, 0, '#f1ede2'); teil(0, Math.PI, farbe);
  // Einstieg mit Süllrand, Sitz, Fußluke, Griffe an beiden Enden
  f.marke = M.matt; f.rein(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), '#101418', [-0.16, 0.236, 0], [0, 0, 0], [0.5, 1, 0.255]); f.rein(new THREE.TorusGeometry(1, 0.055, 8, 32).rotateX(Math.PI / 2), '#1b2126', [-0.16, 0.238, 0], [0, 0, 0], [0.5, 0.6, 0.26]);
  f.kasten(-0.52, 0.33, 0, 0.05, 0.2, 0.3, '#20262b'); for (const s of [-1, 1]) f.rolle(0.018, 0.018, 0.16, '#20262b', [s * 1.93, 0.32, 0], [Math.PI / 2, 0, 0], 8);
  f.marke = M.lack; f.kasten(0.95, 0.262, 0, 0.62, 0.012, 0.1, '#f1ede2');
}
export function paddelForm(f: Form): void {
  f.marke = M.matt; f.rolle(0.016, 0.016, 1.9, '#2b3034', [0, 0, 0], [0, 0, Math.PI / 2], 8);
  f.marke = M.lack; for (const s of [-1, 1]) f.kugel(1, '#f2b21d', [s * 1.08, 0, 0], [0.24, 0.022, 0.095], [s * 0.7, 0, 0], 12);
}

export function wasserBauen(szene: THREE.Scene, u: Uni, stoff: THREE.Material) {
  const alles: THREE.Object3D[] = []; const muell: THREE.BufferGeometry[] = [];
  const netz = (bau: (f: Form) => void) => { const f = new Form(); bau(f); const g = f.fertig(); muell.push(g); const m = new THREE.Mesh(g, stoff); m.castShadow = m.receiveShadow = true; szene.add(m); alles.push(m); return m; };
  const kajak = netz((f) => kajakForm(f, '#ee6a22')); kajak.rotation.order = 'YXZ';
  const farben = ['#2f7fa8', '#d8392c', '#3d9a5c', '#e9b21e'];
  const liegend = STEGE.map((q, i) => { const m = netz((f) => { kajakForm(f, farben[i % 4]!); f.marke = M.matt; f.rolle(0.016, 0.016, 1.9, '#2b3034', [0.3, 0.27, 0.05], [0, 0.12, Math.PI / 2], 8); f.marke = M.lack; for (const s of [-1, 1]) f.kugel(1, '#f2b21d', [0.3 + s * 1.07, 0.27, 0.05 - s * 0.13], [0.24, 0.02, 0.09], [0, 0.12, 0], 10); }); m.position.set(q.boot.x, WASSER + 0.02, q.boot.z); m.rotation.order = 'YXZ'; m.rotation.y = -q.boot.blick; return m; });
  // Felsen: nass glänzend, dicht unter dem Rand dunkler
  netz((f) => { for (const [i, q] of FELSEN.entries()) { const z = rng(`fels${i}`); const g = new THREE.IcosahedronGeometry(1, 2); const p = g.attributes['position']!; const gl = new Map<string, number>(); for (let k = 0; k < p.count; k++) { const s = [p.getX(k), p.getY(k), p.getZ(k)].map((v) => v.toFixed(3)).join(); let r = gl.get(s); if (r === undefined) gl.set(s, (r = 0.82 + z.zahl() * 0.3)); p.setXYZ(k, p.getX(k) * r, p.getY(k) * r, p.getZ(k) * r); } g.computeVertexNormals(); f.marke = M.stein; f.rein(g, '#9a948a', [q.x, WASSER + q.hoch - q.r * 0.62, q.z], [0, q.w, 0], [q.r * 1.04, q.r * 0.8, q.r * 0.96], '#4a4a42'); } });
  // Schilf und Seerosen im Teich
  netz((f) => {
    const q = TEICHE[0]!; const z = rng('teich'); f.marke = M.gruen;
    for (let i = 0; i < 2600; i++) { const [x, zz] = [q.x + (z.zahl() - 0.5) * q.b, q.z + (z.zahl() - 0.5) * q.t]; const t = teichTiefe(q, x, zz); const y = grund(x, zz);
      if (y < q.y + 0.05 && y > q.y - 0.75 && Math.sin(x * 0.42 + 1) + Math.cos(zz * 0.37) > 0.35) { const h = 1.1 + z.zahl() * 1.1; const n = z.zahl() * 6; f.rein(new THREE.PlaneGeometry(0.05, h, 1, 3).translate(0, h / 2, 0), z.zahl() < 0.5 ? '#6f7d34' : '#8a7f3d', [x, y, zz], [z.zahl() * 0.3 - 0.15, n, z.zahl() * 0.3 - 0.15], [1, 1, 1], '#3f4a20'); if (z.zahl() < 0.2) f.rolle(0.035, 0.035, 0.2, '#5a3a20', [x, y + h, zz], [0, 0, 0], 6); }
      else if (t > 0.3 && y < q.y - 1 && Math.sin(x * 0.5 + 2) * Math.cos(zz * 0.45) > 0.45 && z.zahl() < 0.35) { const r = 0.2 + z.zahl() * 0.2; f.rein(new THREE.CircleGeometry(r, 12, 0.25, 5.8).rotateX(-Math.PI / 2), z.zahl() < 0.5 ? '#46702e' : '#5b8436', [x, q.y + 0.035, zz], [0, z.zahl() * 6, 0]); if (z.zahl() < 0.16) f.kugel(0.09, '#f6d9e4', [x, q.y + 0.1, zz], [1, 0.8, 1], [0, 0, 0], 8); } }
  });
  // --- Slalom: Tore aus zwei hängenden Stangen, Treibholz, Entenfamilien, goldene Blätter ---
  const vorrat = (n: number, bau: (f: Form) => void) => { const f = new Form(); bau(f); const g = f.fertig(); muell.push(g); return Array.from({ length: n }, () => { const m = new THREE.Mesh(g, stoff); m.castShadow = true; m.visible = false; szene.add(m); return m; }); };
  const stange = (farbe: string) => (f: Form) => { f.marke = M.lack; for (let i = 0; i < 8; i++) f.rolle(0.065, 0.065, 0.32, i % 2 ? '#f7f5ee' : farbe, [0, 0.4 + i * 0.32, 0], [0, 0, 0], 12); f.kugel(0.11, farbe, [0, 2.96, 0], [1, 1, 1], [0, 0, 0], 12); f.marke = M.matt; f.kugel(0.3, farbe, [0, 0.04, 0], [1, 0.6, 1], [0, 0, 0], 14); f.rolle(0.31, 0.31, 0.07, '#f7f5ee', [0, 0.06, 0], [0, 0, 0], 16); };
  const [stangenGruen, stangenRot] = [vorrat(16, stange('#1f9e57')), vorrat(16, stange('#d8392c'))];
  const banner = vorrat(8, (f) => { f.marke = M.stoff; f.kasten(0, 3.02, 0, 0.05, 0.34, 1, '#f2b21d'); });
  const staemme = vorrat(6, (f) => { f.marke = M.holz; f.haut([[0, 0.02, -1.6], [0.05, 0.07, -0.5], [-0.04, 0.06, 0.6], [0, 0.03, 1.6]], [[0.17, 0.17, 0.17], [0.24, 0.23, 0.23], [0.22, 0.22, 0.22], [0.14, 0.14, 0.14]], '#6d4f33', 14, '#3b2a1b'); f.rolle(0.045, 0.07, 0.6, '#5d422b', [0.05, 0.38, 0.55], [0.5, 0, 0.35], 8).rolle(0.035, 0.055, 0.42, '#5d422b', [-0.06, 0.3, -0.7], [-0.6, 0, -0.3], 8); f.marke = M.gruen; for (const [x, y, z] of [[0.2, 0.64, 0.72], [0.12, 0.7, 0.6]] as const) f.kugel(0.13, '#7f9a35', [x, y, z], [1, 0.25, 0.6], [0.4, 0, 0.5], 8); });
  const enten = vorrat(6, (f) => { const ente = (x: number, z: number, g: number, koerper: string, kopf: string) => { f.marke = M.matt; f.kugel(0.2 * g, koerper, [x, 0.1 * g, z], [0.85, 0.66, 1.35], [0, 0, 0], 14); f.kugel(0.1 * g, koerper, [x, 0.17 * g, z - 0.26 * g], [0.7, 0.6, 1.2], [0.5, 0, 0], 10); f.kugel(0.105 * g, kopf, [x, 0.36 * g, z + 0.2 * g], [0.9, 1, 1], [0, 0, 0], 12); f.rolle(0.05 * g, 0.075 * g, 0.2 * g, kopf, [x, 0.24 * g, z + 0.17 * g], [0.15, 0, 0], 10); f.kasten(x, 0.34 * g, z + 0.33 * g, 0.07 * g, 0.03 * g, 0.13 * g, '#e0972a'); for (const s of [-1, 1]) f.kugel(0.016 * g, '#111', [x + s * 0.075 * g, 0.39 * g, z + 0.25 * g], [1, 1, 1], [0, 0, 0], 6); }; ente(0, 0.35, 1.7, '#8a7a66', '#1f6b45'); for (let i = 0; i < 3; i++) ente(i % 2 ? 0.16 : -0.12, -0.5 - i * 0.48, 0.8, '#e2c253', '#e2c253'); });
  const blaetter = vorrat(6, (f) => { f.marke = M.licht; const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.1, -0.2, 0.62, -0.12, 0.6, 0.22); s.bezierCurveTo(0.5, 0.5, 0.16, 0.5, 0.04, 0.28); s.lineTo(0, 0.12); s.lineTo(-0.04, 0.28); s.bezierCurveTo(-0.16, 0.5, -0.5, 0.5, -0.6, 0.22); s.bezierCurveTo(-0.62, -0.12, -0.1, -0.2, 0, -0.5); f.rein(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -0.045), '#f0b429', [0, 1.05, 0], [0, Math.PI / 2, 0]); });
  const kisten = vorrat(3, (f) => { f.marke = M.holz; f.kasten(0, 0.2, 0, 0.7, 0.4, 0.46, '#8a5a34').rein(new THREE.CylinderGeometry(0.23, 0.23, 0.7, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0), '#9a673c', [0, 0.4, 0], [-Math.PI / 2 + Math.PI / 2, 0, 0], [1, 0.8, 1]); f.marke = M.metall; for (const x of [-0.25, 0.25]) f.kasten(x, 0.21, 0, 0.07, 0.43, 0.48, '#d9a93a'); f.marke = M.licht; f.kugel(0.07, '#ffd766', [0, 0.36, 0.25], [1, 1, 0.6], [0, 0, 0], 10); });
  const pools = [stangenGruen, stangenRot, banner, staemme, enten, blaetter];
  // Ringe: Wer sich im Wasser bewegt, zieht Kreise. Ein kleiner Vorrat, der reihum benutzt wird.
  const RINGE = 18; const rg = new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2); muell.push(rg);
  const ringe = Array.from({ length: RINGE }, () => { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#dff1f2', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 2; szene.add(m); alles.push(m); return { m, t: 9, gross: 1 }; });
  let [rn, seit] = [0, 0];
  const ring = (x: number, y: number, z: number, gross: number) => { const q = ringe[rn++ % RINGE]!; q.t = 0; q.gross = gross; q.m.position.set(x, y + 0.03, z); };
  return {
    ring,
    /** `boot`: Welches Kajak vom Steg fehlt, weil Flo darin sitzt. */
    /** Kisten am Grund des Teichs und alles, was gerade zum Slalom gehört. */
    spiel(kurs: Kurs | null, q: Slalom | null, versunken: readonly { x: number; y: number; z: number }[], h: Held, uhr: number) {
      kisten.forEach((m, i) => { const o = versunken[i]; m.visible = !!o; if (o) { m.position.set(o.x, o.y - 0.2, o.z); m.rotation.y = i * 2.1; } });
      const n = pools.map(() => 0); const nimm = (k: number) => pools[k]![n[k]!++];
      if (kurs) {
        const s0 = q?.s ?? kurs.ab - 40; const naechst = naechstesTor(kurs, q);
        kurs.dinge.forEach((d, i) => {
          if (d.s < s0 - 9 || d.s > s0 + 88) return;
          const o = ortVon(d, q?.uhr ?? 0); const y = WASSER + 0.03 + Math.sin(uhr * 1.7 + i) * 0.03;
          if (d.art === 'tor') {
            for (const s of [-1, 1]) { const m = nimm(s < 0 ? 0 : 1); if (!m) continue; const p = aufDerIlm(d.s, d.quer + s * (d.weit + 0.1)); m.visible = true; m.position.set(p.x, y, p.z); m.rotation.set(Math.sin(uhr * 1.3 + i + s) * 0.04, 0, Math.cos(uhr * 1.1 + i) * 0.04); }
            // Das Banner spannt über dem Tor, das als Nächstes dran ist.
            if (d === naechst) { const m = nimm(2)!; m.visible = true; m.position.set(o.x, y, o.z); m.rotation.y = -o.blick; m.scale.set(1, 1, d.weit * 2 + 0.2); }
          } else if (!q?.weg.includes(i) || d.art !== 'blatt') { const m = nimm(d.art === 'stamm' ? 3 : d.art === 'ente' ? 4 : 5); if (!m) return; m.visible = true; m.position.set(o.x, y, o.z); m.rotation.y = d.art === 'stamm' ? -o.blick + 0.25 * Math.sin(d.phase) : d.art === 'ente' ? -o.blick + (Math.cos((q?.uhr ?? 0) * d.takt + d.phase) > 0 ? 0 : Math.PI) : -o.blick + Math.sin(uhr * 1.6) * 0.7; }
        });
      }
      pools.forEach((p, k) => { for (let i = n[k]!; i < p.length; i++) p[i]!.visible = false; });
      void h;
    },
    stellen(h: Held, uhr: number, dt: number, drin: boolean, ruhig: boolean, steg: number) {
      const boot = h.modus === 'boot'; const da = !drin;
      for (const m of alles) if (!ringe.some((q) => q.m === m)) m.visible = da;
      kajak.visible = boot;
      const w = ruhig ? 0 : 1;
      if (boot) { kajak.position.set(h.x, WASSER + 0.03 + Math.sin(uhr * 1.9) * 0.02 * w, h.z); kajak.rotation.set(Math.sin(uhr * 1.4) * 0.03 * w, -h.blick, Math.sin(uhr * 1.7 + 1) * 0.012 * w); }
      liegend.forEach((m, i) => { m.visible = da && !(boot && i === steg); m.position.y = WASSER + 0.02 + Math.sin(uhr * 1.6 + i) * 0.02 * w; m.rotation.x = Math.sin(uhr * 1.2 + i) * 0.03 * w; });
      const s = h.modus === 'schwimmt' || boot ? spiegel(h.x, h.z) : null; seit += dt;
      const v = Math.hypot(h.vx, h.vz);
      if (s !== null && (boot || h.y > s - 1.7) && seit > (v > 1 ? 0.3 : 0.9)) { seit = 0; ring(h.x + Math.cos(h.blick) * (boot ? -1.4 : 0.3), s, h.z + Math.sin(h.blick) * (boot ? -1.4 : 0.3), boot ? 1.6 : 1.1); }
      for (const q of ringe) { q.t += dt; const t = q.t / 1.7; q.m.visible = da && t < 1; if (t < 1) { q.m.scale.setScalar(0.35 + q.gross * t * 1.5); (q.m.material as THREE.MeshBasicMaterial).opacity = 0.26 * (1 - t) ** 1.5 * (1 - u.uNacht.value * 0.6); } }
    },
    aufraeumen() { for (const g of muell) g.dispose(); for (const q of ringe) (q.m.material as THREE.Material).dispose(); },
  };
}
