import * as THREE from 'three';
import { Form, ton } from './form3d';
import type { Kampf, Robo, RoboArt } from './kampf';
import { WERTE } from './kampf';

/** Roboter, Drohne und die Katze, die gerettet werden will. */
const T = Math.PI / 2;
const GRUND = (rau: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rau, envMapIntensity: 0.8 });
// --- Roboter: städtische Wartungsgeräte, jedes am Umriss zu erkennen ---
type Bau = { g: THREE.Group; arme: THREE.Group[]; beine: THREE.Group[]; kopf: THREE.Group; auge: THREE.MeshBasicMaterial; stoff: THREE.MeshStandardMaterial; ring: THREE.Mesh; fessel: THREE.Mesh };
const LAK: Record<RoboArt, string> = { greifer: '#d9862b', brocken: '#3f7a62', flitzer: '#c9d0d3', spucker: '#3f78a8', koloss: '#8d8478' };
function roboBauen(art: RoboArt): Bau {
  const g = new THREE.Group();
  const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, envMapIntensity: 1 });
  const auge = new THREE.MeshBasicMaterial({ color: '#7dffb0' });
  const n = (f: Form, wo: THREE.Object3D, m: THREE.Material = stoff) => { const q = new THREE.Mesh(f.fertig(), m); q.castShadow = true; wo.add(q); return q; };
  const teil = (x: number, y: number, z: number, wo: THREE.Object3D = g) => { const q = new THREE.Group(); q.position.set(x, y, z); wo.add(q); return q; };
  const F = LAK[art];
  const D = '#33383c';
  const M = '#9aa1a5';
  const k = art === 'koloss' ? 2.5 : art === 'brocken' ? 1.4 : 1;
  const kopf = teil(0, art === 'flitzer' ? 1.25 : art === 'brocken' || art === 'koloss' ? 1.42 : 1.5, 0);
  const [arme, beine]: [THREE.Group[], THREE.Group[]] = [[], []];
  const greifarm = (s: number, y: number, b: number, dick: number) => { const a = teil(s * b, y, 0); n(new Form().kugel(dick * 1.35, D, [0, 0, 0]).rolle(dick, dick * 0.85, 0.42, M, [0, -0.24, 0]).kugel(dick * 1.1, D, [0, -0.46, 0]).rolle(dick * 0.8, dick * 1.2, 0.32, F, [0, -0.6, 0.1], [-0.6, 0, 0]).kasten(-0.07, -0.78, 0.26, 0.05, 0.1, 0.24, D, 0.25).kasten(0.07, -0.78, 0.26, 0.05, 0.1, 0.24, D, -0.25), a); arme.push(a); };
  const bein = (s: number, b: number, h: number, dick: number) => { const a = teil(s * b, h, 0); n(new Form().kugel(dick * 1.2, D, [0, 0, 0]).rolle(dick, dick * 0.8, h * 0.8, M, [0, -h * 0.42, 0]).kasten(0, -h + 0.06, 0.06, dick * 2.6, 0.12, dick * 4.4, D), a); beine.push(a); };
  if (art === 'greifer') {
    n(new Form().haut([[0, 0.62, 0], [0, 0.8, 0], [0, 1.2, 0], [0, 1.4, 0]], [[0.2, 0.17, 0.17], [0.3, 0.26, 0.26], [0.34, 0.28, 0.28], [0.16, 0.14, 0.14]], F, 18, ton(F, 0.7)).kasten(0, 1.02, -0.32, 0.36, 0.42, 0.16, D).kasten(0, 1.05, 0.28, 0.26, 0.14, 0.04, '#f0e4c8'), g);
    n(new Form().rein(new THREE.SphereGeometry(0.2, 18, 10, 0, 6.3, 0, T), F, [0, 0, 0]).rolle(0.21, 0.21, 0.08, D, [0, -0.02, 0], [0, 0, 0], 18).rolle(0.012, 0.012, 0.3, M, [0.1, 0.28, 0]), kopf);
    n(new Form().kasten(0, -0.01, 0.19, 0.24, 0.07, 0.06, '#ffffff'), kopf, auge);
    for (const s of [1, -1]) { greifarm(s, 1.22, 0.4, 0.07); bein(s, 0.16, 0.66, 0.075); }
  } else if (art === 'spucker') {
    n(new Form().rolle(0.3, 0.34, 0.8, F, [0, 0.98, 0], [0, 0, 0], 20).rolle(0.31, 0.31, 0.07, '#f0e4c8', [0, 1.2, 0], [0, 0, 0], 20).kugel(0.3, F, [0, 1.38, 0], [1, 0.45, 1]).rolle(0.13, 0.13, 0.62, '#e8e2d2', [-0.2, 1.05, -0.32]).rolle(0.13, 0.13, 0.62, '#e8e2d2', [0.2, 1.05, -0.32]), g);
    n(new Form().rolle(0.09, 0.13, 0.5, D, [0, 0.04, 0.24], [T, 0, 0], 14).rolle(0.14, 0.1, 0.14, M, [0, 0.04, 0.52], [T, 0, 0], 14).kugel(0.17, D, [0, 0.04, 0]), kopf);
    n(new Form().kugel(0.05, '#ffffff', [0, 0.2, 0.1]), kopf, auge);
    for (const s of [1, -1]) bein(s, 0.19, 0.6, 0.08);
    beine.push(teil(0, 0.6, -0.2)); n(new Form().rolle(0.07, 0.06, 0.5, M, [0, -0.28, -0.1], [0.3, 0, 0]).kasten(0, -0.55, -0.2, 0.2, 0.1, 0.24, D), beine[2]!);
  } else if (art === 'flitzer') {
    n(new Form().rein(new THREE.TorusGeometry(0.34, 0.12, 12, 28), '#1d1f21', [0, 0.46, 0], [0, T, 0]).rolle(0.24, 0.24, 0.12, '#e0a21c', [0, 0.46, 0], [0, 0, T], 18), beine[beine.push(teil(0, 0, 0)) - 1]!);
    n(new Form().haut([[0, 0.72, -0.08], [0, 0.95, -0.02], [0, 1.18, 0.05]], [[0.2, 0.2, 0.24], [0.24, 0.24, 0.3], [0.12, 0.12, 0.14]], F, 16).kasten(0.19, 0.55, 0, 0.05, 0.5, 0.1, M).kasten(-0.19, 0.55, 0, 0.05, 0.5, 0.1, M).kasten(0, 0.95, -0.3, 0.05, 0.3, 0.3, '#e0a21c'), g);
    n(new Form().haut([[0, 0.02, -0.14], [0, 0.05, 0.02], [0, 0, 0.24]], [[0.05, 0.05, 0.05], [0.16, 0.11, 0.09], [0.04, 0.03, 0.03]], F, 14), kopf);
    n(new Form().kasten(0, 0.06, 0.14, 0.2, 0.04, 0.05, '#ffffff'), kopf, auge);
    for (const s of [1, -1]) greifarm(s, 1.05, 0.28, 0.045);
  } else {
    // Brocken und Koloss: Müllpresse und Kranmaschine.
    n(new Form().kasten(0, 0.98, 0, 0.95, 0.72, 0.72, F).kasten(0, 1.38, 0, 1.02, 0.1, 0.78, D).kasten(0, 0.63, 0, 0.7, 0.14, 0.5, D).kasten(0, 0.98, 0.37, 0.62, 0.4, 0.03, D), g);
    const z = new Form(); for (let i = 0; i < 5; i++) z.rein(new THREE.ConeGeometry(0.06, 0.16, 4), '#e8e2d2', [-0.24 + i * 0.12, 1.12, 0.39], [Math.PI, 0, 0]); for (let i = 0; i < 6; i++) z.kasten(-0.4 + i * 0.16, 0.68, 0.365, 0.08, 0.08, 0.02, i % 2 ? '#1d1f21' : '#e0a21c'); n(z, g);
    n(new Form().kasten(0, 0.12, 0, 0.5, 0.2, 0.4, F).kasten(0, 0.24, 0, 0.56, 0.05, 0.46, D).rolle(0.05, 0.05, 0.12, '#ff7a3a', [0.18, 0.32, 0]), kopf);
    n(new Form().kasten(0, 0.13, 0.2, 0.36, 0.06, 0.03, '#ffffff'), kopf, auge);
    for (const s of [1, -1]) { greifarm(s, 1.2, 0.62, 0.12); bein(s, 0.28, 0.6, 0.12); }
    if (art === 'koloss') n(new Form().rolle(0.09, 0.09, 1.1, M, [0.3, 1.8, -0.25], [0.3, 0, -0.2]).rolle(0.09, 0.09, 0.8, M, [-0.3, 1.7, -0.25], [0.3, 0, 0.2]).kugel(0.13, '#7df3ff', [0.42, 2.32, -0.08]).kugel(0.13, '#7df3ff', [-0.38, 2.08, -0.12]).kasten(0, 1, -0.44, 0.7, 0.6, 0.2, '#5f574c'), g);
  }
  g.scale.setScalar(k);
  // Ansage: Der Ring zeigt, wie weit der Schlag reicht, und füllt sich bis zum Treffer.
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40).rotateX(-T), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.8, depthWrite: false }));
  ring.position.y = 0.06;
  g.add(ring);
  // Benommen: Schrauben und Funken kreisen über dem Kopf.
  const f = new Form();
  for (let i = 0; i < 6; i++) f.rein(new THREE.OctahedronGeometry(i % 2 ? 0.07 : 0.1), i % 2 ? '#ffffff' : '#ffd45a', [Math.cos(i * 1.047) * 0.45, 0, Math.sin(i * 1.047) * 0.45]);
  const fessel = new THREE.Mesh(f.fertig(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  fessel.position.y = 2.05;
  g.add(fessel);
  return { g, arme, beine, kopf, auge, stoff, ring, fessel };
}
export function robosBauen(szene: THREE.Scene) {
  const da = new Map<number, Bau>();
  const lager = new Map<RoboArt, Bau[]>();
  const holen = (r: Robo) => { let b = da.get(r.nr); if (!b) { b = lager.get(r.art)?.pop() ?? roboBauen(r.art); b.g.visible = true; b.g.rotation.set(0, 0, 0); szene.add(b.g); da.set(r.nr, b); } return b; };
  const arten = new Map<number, RoboArt>();
  const schaum = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 12, 8), new THREE.MeshStandardMaterial({ color: '#dff6ff', roughness: 0.3, emissive: '#5fb8e0', emissiveIntensity: 0.5 }), 40);
  schaum.frustumCulled = false; schaum.count = 0; szene.add(schaum);
  const m = new THREE.Matrix4();
  return {
    stellen(k: Kampf, uhr: number, dt: number) {
      const hier = new Set(k.robos.map((r) => r.nr));
      for (const [nr, b] of da) if (!hier.has(nr)) { szene.remove(b.g); da.delete(nr); const a = arten.get(nr)!; lager.set(a, [...(lager.get(a) ?? []), b]); }
      for (const r of k.robos) {
        const b = holen(r);
        arten.set(r.nr, r.art);
        const w = WERTE[r.art];
        b.g.position.set(r.x, r.y, r.z);
        const v = Math.hypot(r.vx, r.vz);
        const s = Math.sin(uhr * (3 + v * 1.6) + r.nr);
        const holt = r.zustand === 'holtAus';
        const u = holt ? Math.min(1, r.uhr / w.aushol) : 0;
        const schl = r.zustand === 'schlaegt' ? Math.max(0, 1 - r.uhr / 0.35) : 0;
        const aus = r.zustand === 'aus';
        const g = 1 - Math.exp(-14 * dt);
        b.g.rotation.y = T - r.blick;
        b.g.rotation.x += ((aus ? -T * Math.min(1, r.uhr * 3.5) : r.zustand === 'taumelt' ? -0.3 : holt ? -0.14 * u : schl * 0.3) - b.g.rotation.x) * g;
        b.g.rotation.z = r.zustand === 'taumelt' || r.zustand === 'benommen' ? Math.sin(uhr * 14) * 0.07 : 0;
        b.beine.forEach((q, i) => { if (r.art === 'flitzer') q.rotation.set(0, 0, 0); else q.rotation.x = (i % 2 ? -s : s) * Math.min(0.6, v * 0.2); });
        b.arme.forEach((q, i) => { const ziel = holt ? -0.4 - u * 2 : schl ? -1.4 + schl * 0.6 : r.zustand === 'benommen' ? 0 : (i % 2 ? s : -s) * Math.min(0.5, v * 0.15) - 0.2; q.rotation.x += (ziel - q.rotation.x) * g; q.rotation.z = (i % 2 ? 1 : -1) * -0.12; });
        b.kopf.rotation.y = r.zustand === 'sucht' ? Math.sin(uhr + r.nr) * 0.7 : 0;
        b.kopf.rotation.x = r.art === 'spucker' && holt ? -0.2 : 0;
        b.auge.color.set(aus ? '#20282a' : r.zustand === 'sucht' ? '#7dffb0' : holt || schl ? '#ffa030' : '#ff6a4a').multiplyScalar(aus ? 1 : 1.6);
        b.stoff.emissive.setScalar(r.getroffen > 0 ? r.getroffen * 1.6 : 0);
        b.ring.visible = holt && r.art !== 'spucker';
        const k2 = r.art === 'koloss' ? 2.5 : r.art === 'brocken' ? 1.4 : 1;
        b.ring.scale.setScalar(((w.reich + 0.7) / k2) * (0.25 + 0.75 * u));
        b.fessel.visible = r.zustand === 'benommen'; b.fessel.rotation.y = uhr * 4;
        b.g.visible = !aus || r.uhr < 1.6 || Math.floor(r.uhr * 5) % 2 === 0;
      }
      k.kugeln.slice(0, 40).forEach((q, i) => schaum.setMatrixAt(i, m.makeTranslation(q.x, q.y, q.z)));
      schaum.count = Math.min(40, k.kugeln.length); schaum.instanceMatrix.needsUpdate = true;
    },
    aufraeumen() { for (const b of [...da.values(), ...[...lager.values()].flat()]) b.g.traverse((q) => { const n = q as THREE.Mesh; if (n.isMesh) { n.geometry.dispose(); (n.material as THREE.Material).dispose(); } }); schaum.dispose(); },
  };
}
/** Der Mensch, den Jaro trägt, oder der auf dem Dach wartet; die Drohne mit ihrer Kabelrolle. */
export function katzeBauen(): THREE.Mesh {
  const f = new Form(); const [a, b] = ['#d98a3f', '#f2e3c8'];
  // Sitzt aufrecht, der Schwanz liegt um die Pfoten.
  f.haut([[0, 0.03, -0.1], [0, 0.16, -0.08], [0, 0.32, 0.02], [0, 0.4, 0.05]], [[0.1, 0.1, 0.1], [0.105, 0.1, 0.1], [0.07, 0.07, 0.07], [0.045, 0.05, 0.05]], a, 14).kugel(0.085, a, [0, 0.47, 0.07], [1.05, 0.92, 0.95], [0, 0, 0], 14).kugel(0.035, b, [0, 0.445, 0.14], [1.2, 0.8, 0.8], [0, 0, 0], 10).kugel(0.01, '#c4606a', [0, 0.462, 0.166], [1, 0.8, 1], [0, 0, 0], 6);
  for (const s of [-1, 1]) { f.rein(new THREE.ConeGeometry(0.032, 0.08, 5), a, [s * 0.05, 0.56, 0.06], [0, 0, -s * 0.2]).kugel(0.016, '#2c4a1e', [s * 0.036, 0.485, 0.139], [1, 1.1, 0.6], [0, 0, 0], 8).rolle(0.026, 0.03, 0.26, b, [s * 0.05, 0.14, 0.07], [0.05, 0, 0], 8).kugel(0.034, b, [s * 0.05, 0.025, 0.09], [1, 0.7, 1.4], [0, 0, 0], 8).kugel(0.075, a, [s * 0.075, 0.08, -0.06], [0.75, 1, 1.3], [0, 0, 0], 9); }
  f.haut([[0, 0.05, -0.19], [0.13, 0.04, -0.17], [0.19, 0.035, -0.02], [0.12, 0.035, 0.13]], [[0.028, 0.028, 0.028], [0.03, 0.03, 0.03], [0.028, 0.028, 0.028], [0.018, 0.018, 0.018]], a, 8);
  const m = new THREE.Mesh(f.fertig(), GRUND(0.8));
  m.castShadow = true;
  return m;
}
export function drohneBauen(): THREE.Group {
  const g = new THREE.Group();
  const f = new Form().kugel(0.55, '#3b4248', [0, 0, 0], [1.3, 0.5, 1]).kugel(0.2, '#ff8a3c', [0, -0.05, 0.5]).rolle(0.34, 0.34, 0.5, '#e0a21c', [0, -0.6, 0], [0, 0, T], 18).rolle(0.46, 0.46, 0.06, '#d8d2c2', [-0.28, -0.6, 0], [0, 0, T], 18).rolle(0.46, 0.46, 0.06, '#d8d2c2', [0.28, -0.6, 0], [0, 0, T], 18);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) f.rein(new THREE.BoxGeometry(1.1, 0.08, 0.1), '#9aa1a5', [x * 0.6, 0.1, z * 0.5], [0, -Math.atan2(z * 0.5, x * 0.6), 0]).rein(new THREE.TorusGeometry(0.42, 0.04, 6, 22), '#ff8a3c', [x * 1.05, 0.16, z * 0.88], [T, 0, 0]);
  g.add(new THREE.Mesh(f.fertig(), GRUND(0.45)));
  const r = new THREE.Mesh(new Form().rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [1.05, 0.17, 0.88]).rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [-1.05, 0.17, 0.88]).rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [1.05, 0.17, -0.88]).rein(new THREE.CircleGeometry(0.38, 20).rotateX(-T), '#cfd8dc', [-1.05, 0.17, -0.88]).fertig(), new THREE.MeshBasicMaterial({ color: '#cfd8dc', transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  g.add(r);
  return g;
}
