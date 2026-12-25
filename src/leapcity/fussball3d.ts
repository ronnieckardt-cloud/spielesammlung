import * as THREE from 'three';
import type { AblaufName } from './posen';
import type { Auftritt } from './leben3d';
import { BALL_R, schussziel, welt, type Kick } from './fussball';
import { Form } from './form3d';
import { grund } from './stadt';

/** Ball, Ringe unter den Spielern und der Pfeil beim Zielen. Die Spieler selbst sind gewöhnliche Leute aus `leben3d`. */
export function fussballBauen(szene: THREE.Scene) {
  // Schwarze Flecken rund um die zwölf Ecken des Ikosaeders: genau so ist ein klassischer Ball genäht.
  const ecken = (() => { const g = new THREE.IcosahedronGeometry(1, 0); const p = g.attributes['position']!; const l: THREE.Vector3[] = []; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); if (!l.some((q) => q.distanceTo(v) < 0.1)) l.push(v); } g.dispose(); return l; })();
  const geo = new THREE.IcosahedronGeometry(BALL_R * 1.3, 14); const farben: number[] = []; const v = new THREE.Vector3();
  for (let i = 0; i < geo.attributes['position']!.count; i++) { v.fromBufferAttribute(geo.attributes['position']!, i).normalize(); const w = ecken.map((q) => q.angleTo(v)).sort((a, b) => a - b); const naht = Math.abs(w[0]! - w[1]!) < 0.05 && w[0]! > 0.34; const c = w[0]! < 0.36 ? 0.02 : naht ? 0.3 : 0.9; farben.push(c, c, c); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
  const ball = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.4 })); ball.castShadow = true; ball.visible = false; szene.add(ball);
  const klar = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
  const fleck = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20).rotateX(-Math.PI / 2), klar('#0b1210', 0.4)); fleck.visible = false; szene.add(fleck);
  const reif = new THREE.RingGeometry(0.42, 0.5, 36).rotateX(-Math.PI / 2);
  const zacken = (() => { const f = new Form(); for (let i = 0; i < 8; i++) f.rein(new THREE.RingGeometry(0.42, 0.53, 4, 1, (i / 8) * Math.PI * 2, 0.5).rotateX(-Math.PI / 2), '#ffffff', [0, 0, 0]); return f.fertig(); })();
  const [rot, blau] = [klar('#ff6a4a', 0.85), klar('#5fd0ff', 0.9)];
  // Eigene Leute stehen in einem ganzen Ring, Gegner in einem unterbrochenen.
  const ringe = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(i < 2 ? reif : zacken, i < 2 ? blau : rot); m.visible = false; szene.add(m); return m; });
  const ruf = new Form().rein(new THREE.CylinderGeometry(0.085, 0.04, 0.34, 10), '#ff5a36', [0, 0.17, 0]).kugel(0.058, '#ff5a36', [0, -0.07, 0], [1, 1, 1], [0, 0, 0], 12).fertig();
  const rufe = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(ruf, new THREE.MeshBasicMaterial({ color: '#ff7a3c', toneMapped: false })); m.visible = false; szene.add(m); return m; });
  const pfeil = (() => { const s = new THREE.Shape(); s.moveTo(0.5, -0.09); s.lineTo(1.6, -0.09); s.lineTo(1.6, -0.26); s.lineTo(2.1, 0); s.lineTo(1.6, 0.26); s.lineTo(1.6, 0.09); s.lineTo(0.5, 0.09); s.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), klar('#ffd24a', 0.9)); (m.material as THREE.Material).side = THREE.DoubleSide; m.visible = false; szene.add(m); return m; })();
  const [achse, dq] = [new THREE.Vector3(), new THREE.Quaternion()]; let [alt, ax, az] = [0, 0, 0];
  return {
    stellen(k: Kick | null, flo: { x: number; y: number; z: number }, zielt: { x: number; z: number } | null, uhr: number) {
      ball.visible = fleck.visible = !!k; pfeil.visible = false; for (const m of [...ringe, ...rufe]) m.visible = false;
      if (!k) return;
      const o = welt(k.ball.x, k.ball.z); const y = grund(o.x, o.z); ball.position.set(o.x, y + k.ball.y * 1.3, o.z); fleck.position.set(o.x, y + 0.045, o.z); fleck.scale.setScalar(1 + k.ball.y * 0.3);
      const [dx, dz] = [o.x - ax, o.z - az]; const l = Math.hypot(dx, dz); if (l > 0.002 && l < 2) ball.quaternion.premultiply(dq.setFromAxisAngle(achse.set(dz / l, 0, -dx / l), Math.max(0, k.ball.dreh - alt) / 1.3)); [alt, ax, az] = [k.ball.dreh, o.x, o.z];
      ringe[0]!.visible = true; ringe[0]!.position.set(flo.x, y + 0.05, flo.z); let [r, a] = [2, 0];
      k.leute.forEach((q) => { const p = welt(q.x, q.z); const m = q.team ? ringe[r++] : ringe[1]; if (m) { m.visible = true; m.position.set(p.x, y + 0.05, p.z); } if (q.ansage !== null) { const w = rufe[a++]; if (w) { w.visible = true; w.position.set(p.x, y + 2.05, p.z); w.rotation.y = uhr * 2; } } });
      if (k.ball.bei === 0 && k.laden > 0 && zielt) { const z = schussziel(k.ball, zielt.x, zielt.z); pfeil.visible = true; pfeil.position.set(o.x, y + 0.07, o.z); pfeil.rotation.y = -Math.atan2(z.z, z.x); pfeil.scale.set(0.8 + k.laden * 1.3, 1, 1); }
    },
  };
}

/** Die Mannschaften als Auftritte. */
export function mannschaft(k: Kick, uhr: number): Auftritt[] {
  return k.leute.map((q, i): Auftritt => {
    const o = welt(q.x, q.z); const v = Math.hypot(q.vx, q.vz); const n = i * 7;
    const wer = { id: q.typ, nr: i, redet: false, ort: { x: o.x, y: grund(o.x, o.z), z: o.z }, blick: q.blick };
    const a = (ablauf: AblaufName, bild?: number): Auftritt => ({ ...wer, ablauf, ...(bild === undefined ? {} : { bild }) });
    if (k.jubel !== null) return k.jubel === q.team ? a('jubelt') : a('japst');
    if (q.weg > 0) return a(i % 2 ? 'getroffenL' : 'getroffenR', Math.min(15, Math.max(0, 1.4 - q.weg) * 16));
    if (q.wart && v < 1.2) return a('rauft');
    if (v > 2.2) return a('rennt', uhr * v * 9 + n);
    return v > 0.5 ? { ...a('gehtFlott'), tempo: v / 1.4 } : a('rauft');
  });
}
