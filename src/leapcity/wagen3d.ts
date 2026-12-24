import * as THREE from 'three';
import { grund } from './stadt';
import { LACK, M, autoForm, klotzschrift } from './ding3d';
import { Form } from './form3d';
import { LAENGE, wagenOrt, type Wagen, type WagenArt } from './leben';

/** Autos, Busse und Pferdekutschen. Lack und Rest sind getrennt, damit jede Instanz ihre eigene Farbe tragen kann. */
const T = Math.PI / 2;
const EINZEL = 20;
/** Trennt eine Form nach „trägt die Farbe des Stücks" und „bleibt, wie es ist". */
function teilen(bau: (f: Form) => void): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const f = new Form(); bau(f);
  const g = f.fertig();
  const marke = g.attributes['marke']!;
  const raus = (an: boolean) => { const e = new THREE.BufferGeometry(); const wahl: number[] = []; for (let i = 0; i < marke.count; i++) if (marke.getX(i) >= EINZEL === an) wahl.push(i); for (const [n, k] of [['position', 3], ['normal', 3], ['color', 3], ['marke', 1]] as const) { const a = g.attributes[n]!.array; const b = new Float32Array(wahl.length * k); wahl.forEach((q, i) => { for (let c = 0; c < k; c++) b[i * k + c] = a[q * k + c]! - (n === 'marke' && an ? EINZEL : 0); }); e.setAttribute(n, new THREE.BufferAttribute(b, k)); } return e; };
  const erg: [THREE.BufferGeometry, THREE.BufferGeometry] = [raus(true), raus(false)];
  g.dispose();
  return erg;
}
const profil = (f: Form, p: [number, number][], breit: number, rund: number, farbe: string) => f.rein(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: breit - rund * 2, bevelEnabled: true, bevelSize: rund, bevelThickness: rund, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -breit / 2 + rund), farbe);
const rad = (f: Form, x: number, r: number, b: number) => { for (const s of [-1, 1]) { f.marke = M.matt; f.rolle(r, r, 0.26, '#17181a', [x, r, s * b], [T, 0, 0], 18); f.marke = M.metall; f.rolle(r * 0.62, r * 0.62, 0.28, '#a9aeb2', [x, r, s * b], [T, 0, 0], 12).rolle(r * 0.2, r * 0.2, 0.3, '#4a4e52', [x, r, s * b], [T, 0, 0], 8); } };
function wagenForm(art: Exclude<WagenArt, 'kutsche'>, bau = 0) {
  const L = LAENGE[art];
  const h = L / 2 - 0.08;
  return teilen((f) => {
    if (art === 'auto' || art === 'taxi') {
      autoForm(f, art === 'taxi' ? 1 : bau);
      if (art === 'taxi') {
        f.marke = M.matt; f.kasten(-0.2, 1.515, 0, 0.34, 0.03, 0.96, '#1c1d1f');
        f.marke = M.licht; f.kasten(-0.2, 1.62, 0, 0.22, 0.19, 0.86, '#ffd070');
        f.marke = M.matt; klotzschrift(f, 'TAXI', -0.084, 1.62, 0, 0.021, 'vorn', '#14161a'); klotzschrift(f, 'TAXI', -0.316, 1.62, 0, 0.021, 'hinten', '#14161a');
        for (const s of [-1, 1]) klotzschrift(f, 'TAXI SIMON', 0, 0.735, s * 0.905, 0.026, s > 0 ? 'rechts' : 'links', '#14161a');
        klotzschrift(f, 'TAXI SIMON', -2.185, 0.84, 0, 0.015, 'hinten', '#14161a');
      }
      return;
    }
    if (art === 'bus') {
      f.marke = EINZEL + M.lack; profil(f, [[-h, 0.45], [h, 0.45], [h, 2.5], [h - 0.35, 3], [-h + 0.2, 3], [-h, 2.8]], 2.5, 0.12, '#ffffff');
      f.marke = M.lack; f.kasten(0, 0.72, 0, L - 0.05, 0.22, 2.53, '#e8e2d2').kasten(-1.5, 3.12, 0, 3, 0.26, 1.7, '#cfd3d4');
      f.marke = M.glas; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) f.kasten(-4.05 + i * 1.32, 1.95, s * 1.255, 1.22, 0.95, 0.03, '#0d1418'); f.kasten(h + 0.08, 1.85, 0, 0.03, 1.2, 2.1, '#0d1418').kasten(-h - 0.08, 2.1, 0, 0.03, 0.8, 1.9, '#0d1418');
      f.marke = M.licht; f.kasten(h + 0.09, 2.72, 0, 0.03, 0.24, 1.4, '#ffb050'); rad(f, -3.1, 0.48, 1.14); rad(f, 3.2, 0.48, 1.14);
    } else {
      f.marke = EINZEL + M.lack; profil(f, [[-h, 0.4], [h, 0.4], [h, 1.05], [h - 0.5, 1.3], [h - 1.25, 2.3], [h - 1.6, 2.45], [-h, 2.45]], 1.98, 0.1, '#ffffff');
      f.marke = M.glas; f.rein(new THREE.BoxGeometry(1.15, 0.03, 1.62), '#0d1418', [h - 0.82, 1.84, 0], [0, 0, -0.93]); for (const s of [-1, 1]) f.kasten(h - 1.85, 1.7, s * 0.995, 0.85, 0.6, 0.02, '#0d1418');
      f.marke = M.matt; f.kasten(-0.9, 1.45, 0, 2.6, 0.5, 2.0, '#e9e4d6').kasten(0, 0.45, 0, L - 0.1, 0.16, 2, '#26282a'); rad(f, -1.85, 0.38, 0.9); rad(f, 1.85, 0.38, 0.9);
    }
    const [b, y] = art === 'bus' ? [1, 0.95] : [0.8, 0.82];
    for (const s of [-1, 1]) { f.marke = M.licht; f.kugel(0.13, '#fff4da', [h + 0.05, y, s * b], [0.5, 0.75, 1.5], [0, 0, 0], 8); f.marke = M.rueck; f.kasten(-h - 0.08, y + 0.06, s * b, 0.05, 0.16, 0.34, '#d42a1c'); }
  });
}
/** Ein Pferd ohne Beine; +x ist vorn. Auch das Reiterdenkmal benutzt es. */
export function pferdRumpf(f: Form, fell: string, dunkel: string, marke: number = M.matt) {
  f.marke = marke;
  f.haut([[-0.84, 1.3, 0], [-0.66, 1.34, 0], [-0.3, 1.27, 0], [0.12, 1.24, 0], [0.45, 1.3, 0], [0.66, 1.38, 0]], [[0.12, 0.1, 0.1], [0.33, 0.27, 0.27], [0.33, 0.29, 0.29], [0.34, 0.3, 0.3], [0.33, 0.25, 0.25], [0.16, 0.12, 0.12]], fell, 18);
  f.haut([[0.36, 1.36, 0], [0.62, 1.62, 0], [0.82, 1.9, 0], [0.95, 2.08, 0]], [[0.33, 0.17, 0.17], [0.23, 0.115, 0.115], [0.165, 0.09, 0.09], [0.12, 0.075, 0.075]], fell, 14);
  f.haut([[0.88, 2.12, 0], [1.04, 2.05, 0], [1.24, 1.88, 0], [1.42, 1.72, 0]], [[0.1, 0.075, 0.075], [0.135, 0.088, 0.088], [0.09, 0.062, 0.062], [0.066, 0.055, 0.055]], fell, 12);
  f.kugel(0.075, dunkel, [1.42, 1.72, 0], [0.9, 0.9, 0.85], [0, 0, 0], 10);
  for (const s of [-1, 1]) { f.rein(new THREE.ConeGeometry(0.035, 0.13, 6), fell, [0.9, 2.24, s * 0.055], [s * 0.2, 0, 0.1]); f.kugel(0.02, '#15100c', [1.1, 2.06, s * 0.08], [1, 1, 0.6], [0, 0, 0], 7); for (const x of [-0.52, 0.42]) f.kugel(0.2, fell, [x, 1.12, s * 0.17], [0.95, 1.35, 0.68], [0, 0, 0], 10); }
  for (let i = 0; i < 11; i++) { const t = i / 10; f.rein(new THREE.SphereGeometry(0.075, 7, 5), dunkel, [0.42 + t * 0.44, 1.7 + t * 0.44, (i % 2 ? 0.035 : -0.03)], [0, 0, -0.75], [0.7, 1.7, 0.7]); }
  f.haut([[-0.82, 1.42, 0], [-1.0, 1.3, 0], [-1.06, 0.95, 0], [-1.02, 0.58, 0]], [[0.05, 0.045, 0.045], [0.08, 0.07, 0.07], [0.1, 0.09, 0.09], [0.03, 0.03, 0.03]], dunkel, 9);
}
export function pferdBein(f: Form, fell: string, dunkel: string, oben: boolean, hinten: boolean, marke: number = M.matt) {
  f.marke = marke;
  if (oben) f.haut([[0, 0.1, 0], [hinten ? -0.03 : 0.01, -0.22, 0], [0, -0.5, 0]], [[0.09, 0.15, 0.15], [0.065, 0.09, 0.09], [0.048, 0.055, 0.055]], fell, 9);
  else { f.haut([[0, 0.02, 0], [hinten ? 0.03 : 0, -0.2, 0], [0, -0.42, 0]], [[0.05, 0.06, 0.055], [0.034, 0.038, 0.038], [0.045, 0.048, 0.048]], fell, 8); f.kugel(0.05, dunkel, [0.01, -0.42, 0], [1, 0.8, 1], [0, 0, 0], 8).rolle(0.052, 0.07, 0.1, '#211a14', [0.03, -0.5, 0], [0, 0, 0.12], 9); }
}
function kutscheForm(f: Form) {
  // Offener Landauer: schwarzer Kasten, rote Polster, zurückgeklapptes Verdeck
  f.marke = M.lack; profil(f, [[-2.75, 1.45], [-2.6, 0.85], [-2.0, 0.62], [-1.0, 0.6], [-0.55, 0.85], [-0.4, 1.35], [-0.62, 1.35], [-0.78, 0.98], [-1.15, 0.78], [-1.9, 0.8], [-2.3, 1.0], [-2.5, 1.5]], 1.36, 0.05, '#17202c');
  f.kasten(-1.55, 0.72, 0, 1.6, 0.06, 1.2, '#17202c').kasten(0.0, 1.0, 0, 0.75, 0.5, 1.05, '#17202c').kasten(0.42, 0.86, 0, 0.5, 0.05, 0.9, '#17202c'); f.rein(new THREE.BoxGeometry(0.05, 0.45, 0.95), '#17202c', [0.62, 1.05, 0], [0, 0, -0.35]);
  f.marke = M.metall; for (const s of [-1, 1]) f.rein(new THREE.CylinderGeometry(0.014, 0.014, 2.1, 6), '#d9a13c', [-1.55, 0.95, s * 0.7], [0, 0, T]);
  f.marke = M.stoff; f.kasten(-2.05, 0.98, 0, 0.6, 0.2, 1.18, '#8e2430').kasten(-0.98, 0.94, 0, 0.42, 0.18, 1.18, '#8e2430').kasten(0.0, 1.3, 0, 0.55, 0.12, 0.95, '#8e2430'); f.rein(new THREE.BoxGeometry(0.14, 0.55, 1.18), '#8e2430', [-2.38, 1.25, 0], [0, 0, 0.18]);
  for (let i = 0; i < 4; i++) f.rein(new THREE.BoxGeometry(0.16, 0.16, 1.42), '#26282c', [-2.62 - i * 0.07, 1.62 - i * 0.12, 0], [0, 0, 0.4 + i * 0.2]);
  f.marke = M.metall; for (const x of [-2.1, -0.15]) f.rolle(0.03, 0.03, 1.55, '#2c3130', [x, x < -1 ? 0.56 : 0.44, 0], [T, 0, 0], 7).kasten(x, 0.6, 0, 0.9, 0.05, 0.08, '#2c3130'); f.kasten(-1.1, 0.5, 0, 2.2, 0.06, 0.08, '#2c3130');
  f.marke = M.holz; f.rolle(0.035, 0.03, 3.1, '#5a3b22', [1.5, 0.78, 0], [0, 0, T - 0.05], 7).kasten(0.75, 0.62, 0, 0.06, 0.06, 1.4, '#5a3b22');
  for (const s of [-1, 1]) { f.marke = M.metall; f.rolle(0.012, 0.012, 0.3, '#d9a13c', [0.28, 1.25, s * 0.62], [0, 0, 0], 5); f.marke = M.licht; f.rolle(0.07, 0.055, 0.17, '#ffd9a0', [0.28, 1.45, s * 0.62], [0, 0, 0], 6); f.marke = M.matt; f.rein(new THREE.CylinderGeometry(0.009, 0.009, 1.5, 4), '#3a2416', [1.05, 1.5, s * 0.22], [0, 0, T - 0.02]); }
}
const radForm = (r: number) => (f: Form) => { f.marke = M.holz; f.rein(new THREE.TorusGeometry(r - 0.035, 0.03, 6, 26), '#8e2430').rolle(0.075, 0.075, 0.16, '#8e2430', [0, 0, 0], [T, 0, 0], 10); for (let i = 0; i < 7; i++) f.rein(new THREE.BoxGeometry(r * 2 - 0.08, 0.026, 0.026), '#8e2430', [0, 0, 0], [0, 0, (i * Math.PI) / 7]); f.marke = M.metall; f.rein(new THREE.TorusGeometry(r, 0.014, 5, 30), '#6d7072').rolle(0.04, 0.04, 0.2, '#d9a13c', [0, 0, 0], [T, 0, 0], 8); };

export type Mitfahrer = { x: number; y: number; z: number; blick: number; kutscher: boolean; nr: number };
export function wagenBauen(szene: THREE.Scene, stoff: THREE.Material) {
  const muell: THREE.InstancedMesh[] = [];
  const inst = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, stoff, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; szene.add(m); muell.push(m); return m; };
  const form = (bau: (f: Form) => void) => { const f = new Form(); bau(f); return f.fertig(); };
  const arten = ([['auto', 0], ['auto', 1], ['auto', 2], ['taxi', -1], ['lieferwagen', -1], ['bus', -1]] as const).map(([art, bau]) => { const [l, r] = wagenForm(art, bau); const n = 14; return { art, bau, lack: inst(l, n), rest: inst(r, n) }; });
  const FELL = [['#6b4128', '#1d1410'], ['#8a5a36', '#2a1a10'], ['#d8d2c6', '#8d877c'], ['#3a2a22', '#120d0a'], ['#7a4a2a', '#20140d'], ['#a5784c', '#e8dcc4']] as const;
  const kutsche = inst(form(kutscheForm), 3);
  const [rv, rh] = [inst(form(radForm(0.42)), 6), inst(form(radForm(0.58)), 6)];
  const pferde = FELL.map(([a, b]) => inst(form((f) => { pferdRumpf(f, a, b); f.marke = M.holz; const l = '#2a1a12'; f.rein(new THREE.TorusGeometry(0.3, 0.02, 5, 20), l, [0.46, 1.34, 0], [0, T - 0.25, 0], [1, 1.25, 1]).rein(new THREE.TorusGeometry(0.33, 0.016, 5, 20), l, [-0.05, 1.27, 0], [0, T, 0]).rein(new THREE.TorusGeometry(0.105, 0.01, 5, 14), l, [1.22, 1.9, 0], [0, 0.7, 0], [1, 1, 0.9]); f.marke = M.metall; f.kugel(0.03, '#d9a13c', [0.5, 1.72, 0.1], [1, 1, 1], [0, 0, 0], 7); }), 1));
  const beine = [0, 1].map((h) => FELL.map(([a, b]) => [inst(form((f) => pferdBein(f, a, b, true, h === 1)), 2), inst(form((f) => pferdBein(f, a, b, false, h === 1)), 2)] as const));
  const [o, w, m, e] = [new THREE.Object3D(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Euler()];
  const [q, p, eins] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  const farbe = new THREE.Color();
  const teil = (n: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rz: number) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, 0, rz)), eins).premultiply(w); n.setMatrixAt(i, m); n.count = Math.max(n.count, i + 1); n.instanceMatrix.needsUpdate = true; };
  return {
    /** Gibt zurück, wer mitfährt: Kutscher und Gäste stellt die Leute-Gruppe dazu. */
    stellen(h: { x: number; z: number }, alle: readonly Wagen[]): Mitfahrer[] {
      const mit: Mitfahrer[] = [];
      for (const a of arten) {
        let i = 0;
        for (const g of alle) if (g.art === a.art && (a.bau < 0 || g.ton % 3 === a.bau) && i < a.lack.instanceMatrix.count) { const r = wagenOrt(g); if (Math.abs(r.x - h.x) > 260 || Math.abs(r.z - h.z) > 260) continue; o.position.set(r.x, r.y, r.z); { const [c, s] = [Math.cos(r.blick) * 1.4, Math.sin(r.blick) * 1.4]; const steigt = Math.abs(r.y - grund(r.x, r.z)) < 0.2 ? Math.atan2(grund(r.x + c, r.z + s) - grund(r.x - c, r.z - s), 2.8) : 0; o.rotation.set(0, -r.blick, steigt, 'YZX'); } o.updateMatrix(); a.lack.setMatrixAt(i, o.matrix); a.rest.setMatrixAt(i, o.matrix); a.lack.setColorAt(i, farbe.set(a.art === 'taxi' ? '#e6d9ae' : a.art === 'bus' ? '#a8323a' : LACK[g.ton % 7]!)); i++; }
        for (const n of [a.lack, a.rest]) { n.count = i; n.instanceMatrix.needsUpdate = true; }
        if (a.lack.instanceColor) a.lack.instanceColor.needsUpdate = true;
      }
      for (const n of [kutsche, rv, rh, ...pferde, ...beine.flat(2)]) n.count = 0;
      let k = 0;
      for (const g of alle) if (g.art === 'kutsche' && k < 3) {
        const r = wagenOrt(g);
        if (Math.hypot(r.x - h.x, r.z - h.z) > 230) continue;
        o.position.set(r.x, r.y, r.z); o.rotation.set(0, -r.blick, 0); o.updateMatrix(); w.copy(o.matrix);
        teil(kutsche, k, 0, 0, 0, 0);
        for (const s of [0, 1]) { teil(rv, k * 2 + s, -0.15, 0.42, s ? 0.74 : -0.74, -g.s / 0.42); teil(rh, k * 2 + s, -2.1, 0.58, s ? 0.74 : -0.74, -g.s / 0.58); }
        const gang = g.s * 2.5;
        const st = Math.min(1, g.v / 1.2);
        for (const s of [0, 1]) {
          const f = (g.ton * 2 + s) % 6; const [x, z] = [2.05, s ? 0.44 : -0.44]; const ph = gang + s * 0.7;
          teil(pferde[f]!, 0, x, Math.abs(Math.sin(ph)) * 0.035 * st, z, Math.sin(ph * 2) * 0.012 * st);
          // Trab: Die Beine übers Kreuz bewegen sich gemeinsam.
          for (const hinten of [0, 1]) for (const v of [0, 1]) { const a = Math.sin(ph + ((hinten + v) % 2) * Math.PI); const b = Math.cos(ph + ((hinten + v) % 2) * Math.PI); const w1 = a * 0.42 * st; const w2 = w1 - Math.max(0, b) * 0.95 * st * (hinten ? 0.8 : 1); const [bx, bz] = [x + (hinten ? -0.6 : 0.46), z + (v ? 0.15 : -0.15)]; const [no, nu] = beine[hinten]![f]!; teil(no, v, bx, 1.03, bz, w1); teil(nu, v, bx + Math.sin(w1) * 0.5, 1.03 - Math.cos(w1) * 0.5, bz, w2); }
        }
        const mann = (lx: number, ly: number, lz: number, dreh: number, kutscher: boolean, nr: number) => { p.set(lx, ly, lz).applyMatrix4(w); mit.push({ x: p.x, y: p.y, z: p.z, blick: r.blick + dreh, kutscher, nr }); };
        mann(0.02, 0.82, 0, 0, true, k); mann(-2.02, 0.54, -0.3, 0, false, g.ton * 3 + 1); mann(-2.02, 0.54, 0.3, 0, false, g.ton * 3 + 2); if (g.ton) mann(-1.0, 0.52, 0.05, Math.PI, false, g.ton * 3 + 6);
        k++;
      }
      return mit;
    },
    aufraeumen() { for (const n of muell) { n.geometry.dispose(); n.dispose(); } },
  };
}
