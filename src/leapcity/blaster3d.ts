import * as THREE from 'three';
import { SCHUETZEN, drohnenOrt, tinteVon, type BlasterId, type TinteId } from './blaster';
import { GRUND } from './figuren3d';
import { Form } from './form3d';
import type { Gegner, Kampf } from './gauner';

/**
 * Alles Bunte im Waffenmodus: die Blaster in den Händen, fliegende Kleckse, Farbflecken in der Stadt und die Drohne. Keine Regeln.
 * Die Blaster sind dickes, rundes Spielzeug mit einem durchsichtigen Farbtank obendrauf. Niemand soll sie je für etwas Echtes halten.
 */
const [WEISS, GRAU, DUNKEL] = ['#b9b6ad', '#8f9aa6', '#39424e'];
/** Mündung nach +z, der Griff liegt im Ursprung. Der Tank ist ein eigenes Netz, weil er die Farbe der Tinte trägt. */
function bauen(id: BlasterId | 'bande', ton: string): { fest: THREE.BufferGeometry; tank: THREE.BufferGeometry; mund: number } {
  const f = new Form(); const t = new Form();
  const griff = (z = -0.02) => f.kasten(0, -0.075, z, 0.045, 0.13, 0.06, DUNKEL).kugel(0.034, DUNKEL, [0, -0.14, z], [0.8, 0.6, 1]);
  const rohr = (x: number, y: number, z: number, l: number, r: number) => { f.rolle(r, r * 1.08, l, WEISS, [x, y, z], [Math.PI / 2, 0, 0], 16).rolle(r * 1.35, r * 1.2, 0.05, ton, [x, y, z + l / 2], [Math.PI / 2, 0, 0], 16).rolle(r * 0.8, r * 0.8, 0.006, DUNKEL, [x, y, z + l / 2 + 0.026], [Math.PI / 2, 0, 0], 14); };
  switch (id) {
    case 'klecks': griff(); f.kugel(0.075, ton, [0, 0.02, 0.02], [0.85, 0.85, 1.7], [0, 0, 0], 18); rohr(0, 0.03, 0.2, 0.18, 0.036); t.kugel(0.075, '#ffffff', [0, 0.115, 0], [1, 1, 1], [0, 0, 0], 18); f.rolle(0.03, 0.03, 0.03, WEISS, [0, 0.19, 0]); return { fest: f.fertig(), tank: t.fertig(), mund: 0.32 };
    case 'doppel': griff(); f.kugel(0.085, ton, [0, 0.02, 0.02], [1.15, 0.8, 1.6], [0, 0, 0], 18); for (const x of [-0.045, 0.045]) { rohr(x, 0.03, 0.21, 0.2, 0.032); t.kugel(0.055, '#ffffff', [x * 1.2, 0.11, -0.01], [1, 1, 1.25], [0, 0, 0], 16); } return { fest: f.fertig(), tank: t.fertig(), mund: 0.34 };
    case 'flink': griff(-0.05); griff(0.17); f.rolle(0.062, 0.062, 0.34, ton, [0, 0.03, 0.06], [Math.PI / 2, 0, 0], 18).kasten(0, 0.045, -0.2, 0.04, 0.08, 0.16, WEISS); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; rohr(Math.cos(a) * 0.036, 0.03 + Math.sin(a) * 0.036, 0.33, 0.2, 0.013); } t.rolle(0.075, 0.075, 0.11, '#ffffff', [0, 0.14, 0.02], [0, 0, Math.PI / 2], 20); return { fest: f.fertig(), tank: t.fertig(), mund: 0.46 };
    case 'faecher': griff(-0.05); f.kasten(0, 0.03, 0.05, 0.09, 0.1, 0.3, ton).rein(new THREE.CylinderGeometry(0.15, 0.05, 0.2, 20, 1, true), WEISS, [0, 0.03, 0.3], [Math.PI / 2, 0, 0], [1, 1, 0.45]).rein(new THREE.CylinderGeometry(0.048, 0.145, 0.19, 20, 1, true), GRAU, [0, 0.03, 0.302], [-Math.PI / 2, 0, 0], [1, 1, 0.45]).kasten(0, 0.02, -0.17, 0.045, 0.08, 0.16, WEISS); t.rolle(0.05, 0.05, 0.22, '#ffffff', [0, 0.125, 0.05], [Math.PI / 2, 0, 0], 18); return { fest: f.fertig(), tank: t.fertig(), mund: 0.42 };
    // Absichtlich ohne Fernrohr und mit dicker Kugel vorn: Es soll nach Spielzeug aussehen, nicht nach einem Gewehr.
    case 'weit': griff(-0.08); f.rolle(0.062, 0.07, 0.3, ton, [0, 0.03, 0.02], [Math.PI / 2, 0, 0], 18).kugel(0.07, WEISS, [0, 0.03, -0.15], [1, 1, 0.8]); rohr(0, 0.03, 0.34, 0.32, 0.034); for (const z of [0.25, 0.33, 0.41]) f.rolle(0.05, 0.05, 0.03, ton, [0, 0.03, z], [Math.PI / 2, 0, 0], 16); f.kugel(0.066, '#ffd23f', [0, 0.03, 0.51], [1, 1, 0.7], [0, 0, 0], 18); t.kugel(0.085, '#ffffff', [0, 0.145, 0.02], [0.9, 0.9, 1.35], [0, 0, 0], 18); return { fest: f.fertig(), tank: t.fertig(), mund: 0.56 };
    case 'kanone': griff(-0.02); griff(0.2); f.rolle(0.105, 0.1, 0.5, ton, [0, 0.07, 0.08], [Math.PI / 2, 0, 0], 24).rolle(0.14, 0.108, 0.09, WEISS, [0, 0.07, 0.36], [Math.PI / 2, 0, 0], 24).rolle(0.1, 0.1, 0.01, DUNKEL, [0, 0.07, 0.402], [Math.PI / 2, 0, 0], 22).rolle(0.11, 0.11, 0.035, WEISS, [0, 0.07, -0.08], [Math.PI / 2, 0, 0], 24).kugel(0.1, WEISS, [0, 0.07, -0.17], [1, 1, 0.6], [0, 0, 0], 20); t.kugel(0.1, '#ffffff', [0, 0.22, 0.04], [1, 0.85, 1.3], [0, 0, 0], 20); return { fest: f.fertig(), tank: t.fertig(), mund: 0.42 };
    default: griff(); f.kasten(0, 0.02, 0.03, 0.08, 0.09, 0.26, ton); rohr(0, 0.03, 0.24, 0.14, 0.04); t.rolle(0.055, 0.055, 0.12, '#ffffff', [0, 0.12, 0.02], [0, 0, 0], 16); return { fest: f.fertig(), tank: t.fertig(), mund: 0.33 };
  }
}
const KOERPER: Record<BlasterId, string> = { klecks: '#ff7a2f', doppel: '#2fa9ff', flink: '#8fdc3a', faecher: '#ff4f8f', weit: '#8a5cff', kanone: '#ffc62f' };
const KUGELN = 72;
const FLECKEN = 90;

/** Ein ausgefranster Klecks, flach auf dem Boden oder an der Wand. */
function fleckForm(): THREE.BufferGeometry {
  const s = new THREE.Shape(); const n = 26;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const r = 0.62 + 0.2 * Math.sin(a * 3 + 1) + 0.16 * Math.sin(a * 7 + 2) + 0.07 * Math.sin(a * 11); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const f = new Form().rein(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), '#ffffff', [0, 0, 0]);
  for (const [x, z, r] of [[1.05, 0.2, 0.14], [-0.95, 0.55, 0.11], [0.3, -1.1, 0.16], [-0.5, -0.98, 0.08], [0.72, 0.92, 0.1]] as const) f.rein(new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2), '#ffffff', [x, 0, z]);
  return f.fertig();
}

export function blasterBauen(szene: THREE.Scene) {
  const tankStoff = new THREE.MeshStandardMaterial({ color: '#ff8a1f', roughness: 0.12, metalness: 0, emissive: '#ff8a1f', emissiveIntensity: 0.12, envMapIntensity: 0.3 });
  const lack = GRUND(0.45); lack.envMapIntensity = 0.45; lack.color.set('#8d8d8d');
  const einer = (id: BlasterId | 'bande', ton: string, tank: THREE.Material) => { const g = new THREE.Group(); const q = bauen(id, ton); const [a, b] = [new THREE.Mesh(q.fest, lack), new THREE.Mesh(q.tank, tank)]; a.castShadow = true; g.add(a, b); g.visible = false; g.userData['mund'] = q.mund; szene.add(g); return g; };
  const meine = Object.fromEntries((Object.keys(KOERPER) as BlasterId[]).map((id) => [id, einer(id, KOERPER[id], tankStoff)])) as Record<BlasterId, THREE.Group>;
  // Jede Bande hat ihre eigene Farbe im Tank: So sieht man, wessen Klecks da kommt.
  const ihre = Object.entries(SCHUETZEN).flatMap(([art, s]) => { const t = new THREE.MeshStandardMaterial({ color: s!.farbe, roughness: 0.3, emissive: s!.farbe, emissiveIntensity: 0.12, envMapIntensity: 0.3 }); return Array.from({ length: 5 }, () => ({ art, g: einer('bande', art === 'gangster' ? '#c9a23a' : art === 'glatze' ? '#5f7a3a' : '#3f4652', t) })); });
  for (const q of ihre) if (q.art === 'glatze') q.g.scale.setScalar(1.45);

  const obj = new THREE.Object3D(); const ton = new THREE.Color();
  const kugeln = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.3, envMapIntensity: 0.25 }), KUGELN);
  kugeln.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(KUGELN * 3).fill(1), 3); kugeln.frustumCulled = false; kugeln.count = 0; szene.add(kugeln);
  const flecken = new THREE.InstancedMesh(fleckForm(), new THREE.MeshStandardMaterial({ roughness: 0.22, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), FLECKEN);
  flecken.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(FLECKEN * 3).fill(1), 3); flecken.frustumCulled = false; flecken.receiveShadow = true;
  obj.scale.setScalar(0); obj.updateMatrix(); for (let i = 0; i < FLECKEN; i++) flecken.setMatrixAt(i, obj.matrix); szene.add(flecken); let fn = 0;

  // Die Drohne: ein runder Bauch mit zwei Augen, vier Propeller, unten eine kleine Düse.
  const drohne = new THREE.Group(); const props: THREE.Mesh[] = [];
  { const f = new Form().kugel(0.13, WEISS, [0, 0, 0], [1.15, 0.8, 1.15], [0, 0, 0], 22).kugel(0.105, '#22303a', [0, 0.012, 0.075], [0.95, 0.58, 0.75], [0, 0, 0], 18).rolle(0.024, 0.03, 0.1, '#ff7a2f', [0, -0.08, 0.1], [Math.PI / 2, 0, 0], 12); for (const x of [-0.035, 0.035]) f.kugel(0.021, '#7fe3f2', [x, 0.02, 0.152], [1, 1.25, 0.5], [0, 0, 0], 10); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) f.rolle(0.011, 0.011, 0.2, GRAU, [x * 0.13, 0.03, z * 0.13], [Math.PI / 2, 0, -Math.atan2(x, z)], 8).rolle(0.026, 0.026, 0.04, '#ff7a2f', [x * 0.2, 0.045, z * 0.2], [0, 0, 0], 12); drohne.add(new THREE.Mesh(f.fertig(), lack)); }
  { const blatt = new Form().kasten(0, 0, 0, 0.19, 0.005, 0.022, '#dfe5e8').kasten(0, 0, 0, 0.022, 0.005, 0.19, '#dfe5e8').fertig(); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const n = new THREE.Mesh(blatt, lack); n.position.set(x * 0.2, 0.07, z * 0.2); drohne.add(n); props.push(n); } }
  drohne.scale.setScalar(1.25); drohne.visible = false; szene.add(drohne); const wo = new THREE.Vector3(); let warDa = false;

  return {
    /** Was Flo in den Händen hält: zwischen beiden Händen, die Mündung dorthin, wohin er schaut. */
    halten(id: BlasterId, tinte: TinteId, da: boolean, l: THREE.Vector3, r: THREE.Vector3, blick: number, zielt: boolean, stoss: number, nr: number) {
      for (const [k, g] of Object.entries(meine)) g.visible = da && k === id;
      if (!da) return;
      const g = meine[id]; const f = tinteVon(tinte, nr); tankStoff.color.set(f).multiplyScalar(0.62); tankStoff.emissive.set(f);
      const [c, s] = [Math.cos(blick), Math.sin(blick)]; const zurueck = -0.05 * stoss;
      g.position.copy(r).lerp(l, 0.35); g.position.x += c * (0.06 + zurueck); g.position.z += s * (0.06 + zurueck); g.position.y += 0.07;
      g.rotation.set(zielt ? -0.1 * stoss : 0.55, Math.PI / 2 - blick, zielt ? 0 : 0.2, 'YXZ');
    },
    bande(leute: readonly Gegner[], mit: boolean) {
      for (const q of ihre) q.g.visible = false;
      if (!mit) return;
      for (const g of leute) {
        if (g.zustand === 'weg' || g.zustand === 'sitzt') continue;
        const q = ihre.find((w) => w.art === g.art && !w.g.visible); if (!q) continue;
        const [c, s] = [Math.cos(g.blick), Math.sin(g.blick)]; q.g.visible = true;
        // Wer zielt, hat ihn vor sich. Sonst hängt er quer auf dem Rücken.
        if (g.schiesst) { const st = g.zustand === 'schlag' ? Math.exp(-g.uhr * 14) : 0; q.g.position.set(g.x + c * (0.42 - st * 0.08), g.y + 1.24, g.z + s * (0.42 - st * 0.08)); q.g.rotation.set(-0.12 * st, Math.PI / 2 - g.blick, 0, 'YXZ'); }
        else { q.g.position.set(g.x - c * 0.2, g.y + 1.12, g.z - s * 0.2); q.g.rotation.set(-0.9, Math.PI - g.blick, 0, 'YXZ'); }
      }
    },
    fliegen(k: Kampf | null, tinte: TinteId) {
      let n = 0;
      for (const q of k?.kugeln ?? []) {
        if (n >= KUGELN) break;
        const v = Math.hypot(q.vx, q.vy, q.vz) || 1; obj.position.set(q.x, q.y, q.z); obj.lookAt(q.x + q.vx, q.y + q.vy, q.z + q.vz); obj.scale.set(q.dick, q.dick, q.dick * (1 + Math.min(1.6, v / 24))); obj.updateMatrix();
        kugeln.setMatrixAt(n, obj.matrix); kugeln.setColorAt(n++, ton.set(q.farbe ?? tinteVon(tinte, q.nr)).multiplyScalar(0.72));
      }
      kugeln.count = n; if (n) { kugeln.instanceMatrix.needsUpdate = true; kugeln.instanceColor!.needsUpdate = true; }
    },
    /** Ein Klecks bleibt auf dem Boden kleben, bis neunzig neuere da sind. */
    fleck(x: number, y: number, z: number, farbe: string, dick: number) { obj.position.set(x, y + 0.02 + (fn % 7) * 0.0015, z); obj.rotation.set(0, fn * 2.4, 0); obj.scale.setScalar(0.22 + dick * 2.6); obj.updateMatrix(); flecken.setMatrixAt(fn, obj.matrix); flecken.setColorAt(fn, ton.set(farbe)); fn = (fn + 1) % FLECKEN; flecken.instanceMatrix.needsUpdate = flecken.instanceColor!.needsUpdate = true; },
    drohne(da: boolean, h: { x: number; y: number; z: number; blick: number }, uhr: number, dt: number, ruhig: boolean) {
      drohne.visible = da; if (!da) { warDa = false; return; }
      const o = drohnenOrt(h, uhr, ruhig); wo.set(o.x, o.y, o.z);
      // Sie hinkt ein wenig hinterher, statt an ihm zu kleben.
      if (!warDa || drohne.position.distanceTo(wo) > 14) drohne.position.copy(wo); else drohne.position.lerp(wo, 1 - Math.exp(-6 * dt)); warDa = true;
      drohne.rotation.set(Math.min(0.35, drohne.position.distanceTo(wo) * 0.25), Math.PI / 2 - h.blick, 0, 'YXZ'); for (const [i, p] of props.entries()) p.rotation.y = ruhig ? 0.4 : uhr * 34 * (i % 2 ? 1 : -1);
    },
    /** Liegt das alles schon bereit, stockt beim ersten Schuss nichts. */
    aufraeumen() { for (const m of [tankStoff, lack]) m.dispose(); },
  };
}
