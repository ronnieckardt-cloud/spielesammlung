import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { beidseitig, farbig, fichte, laub, laubBild } from '../radfahren/landschaft3d';
import { streu } from '../radfahren/umgebung';
import type { Bahn, Ort } from './bahnen';
import type { Sammler } from './bahn3d';
import type { OrtBild } from './orte';

/**
 * Was um die Bahn herum wächst. Hohe Bäume stehen nur hinten und weit seitlich: Zwischen Kamera und Bahn darf nichts
 * ragen, sonst verdeckt es den Ball. Direkt an der Bande liegt Kleines, davon sieht man auf dem Handy am meisten.
 */
type Ding = { x: number; z: number; s: number; sy?: number; farbe: THREE.Color; neig?: number; y?: number };

function palmwedel(): THREE.BufferGeometry {
  const teile: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) {
    const w = i * 2.4;
    const steil = 0.9 - (i / 13) * 1.1;
    const pos: number[] = [];
    const idx: number[] = [];
    let r = 0;
    let y = 0;
    let a = steil;
    for (let k = 0; k <= 9; k++) {
      const t = k / 9;
      const b = 0.42 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) + 0.015;
      for (const s of [-1, 0, 1]) pos.push(Math.cos(w) * r - Math.sin(w) * s * b, y - Math.abs(s) * b * 0.55 - (k % 2) * Math.abs(s) * 0.1, Math.sin(w) * r + Math.cos(w) * s * b);
      r += Math.cos(a) * 0.3;
      y += Math.sin(a) * 0.3;
      a -= 0.22;
      if (k < 9) for (const s of [0, 1]) {
        const q = k * 3 + s;
        idx.push(q, q + 1, q + 4, q, q + 4, q + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    teile.push(farbig(g, (x, yy, z) => new THREE.Color().setScalar(0.65 + Math.min(0.5, Math.hypot(x, z) * 0.16) + yy * 0.05)));
  }
  return mergeGeometries(teile)!;
}

export function umlandBauen(bahn: Bahn, ort: Ort, o: OrtBild, unten: number, bilder: { gras: readonly [THREE.Texture, THREE.Texture] }, merke: Sammler, ruhig: boolean, saat: number) {
  const gruppe = new THREE.Group();
  const uhr = { value: 0 };
  const xs = bahn.rand.map((p) => p[0]);
  const vs = bahn.rand.map((p) => p[1]);
  const [x0, x1, v0, v1] = [Math.min(...xs), Math.max(...xs), Math.min(...vs), Math.max(...vs)];
  /** Abstand zur Bande (grob: zu den Kanten des Umrisses). */
  const abstand = (x: number, v: number) => {
    let best = Infinity;
    bahn.rand.forEach((a, i) => {
      const b = bahn.rand[(i + 1) % bahn.rand.length]!;
      const dx = b[0] - a[0];
      const dv = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (v - a[1]) * dv) / (dx * dx + dv * dv || 1)));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, v - a[1] - dv * t));
    });
    return best;
  };
  let drinTest: ((x: number, v: number) => boolean) | null = null;
  const drin = (x: number, v: number) => {
    drinTest ??= (px, pv) => {
      let d = false;
      const p = bahn.rand;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[i]!;
        const b = p[j]!;
        if (a[1] > pv !== b[1] > pv && px < ((b[0] - a[0]) * (pv - a[1])) / (b[1] - a[1]) + a[0]) d = !d;
      }
      return d;
    };
    return drinTest(x, v);
  };

  // --- Boden ---
  const grund = merke(new THREE.PlaneGeometry(90, 90, 60, 60).rotateX(-Math.PI / 2).translate(0, unten + 0.12, -(v0 + v1) / 2));
  const gp = grund.getAttribute('position');
  const far: number[] = [];
  const uv: number[] = [];
  const [f1, f2] = o.boden.map((s) => new THREE.Color(s)) as [THREE.Color, THREE.Color];
  const c = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i);
    const z = gp.getZ(i);
    const fern = Math.max(0, Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, v0 + z, -z - v1)) - 2.5);
    gp.setY(i, gp.getY(i) + (fern > 0 ? Math.min(3.5, fern * 0.12) * (0.6 + 0.5 * Math.sin(x * 0.35 + saat) * Math.cos(z * 0.3)) : 0));
    c.copy(f1).lerp(f2, 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2 + saat)).multiplyScalar(1.5);
    far.push(c.r, c.g, c.b);
    uv.push(x / 2.2, z / 2.2);
  }
  grund.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
  grund.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  grund.computeVertexNormals();
  const wiese = merke(new THREE.MeshStandardMaterial({ vertexColors: true, map: bilder.gras[0], normalMap: bilder.gras[1], roughness: 0.96 }));
  if (ort === 'winter' || ort === 'strand') wiese.normalScale.set(0.5, 0.5);
  const boden = new THREE.Mesh(grund, wiese);
  boden.receiveShadow = true;
  gruppe.add(boden);
  const y0 = unten + 0.1;

  const verteilen = (geo: THREE.BufferGeometry, m: THREE.Material, dinge: readonly Ding[], schatten = true) => {
    if (!dinge.length) return;
    const n = merke(new THREE.InstancedMesh(geo, m, dinge.length));
    const h = new THREE.Object3D();
    dinge.forEach((d, i) => {
      h.position.set(d.x, y0 + (d.y ?? 0), d.z);
      h.rotation.set((streu(i, 5) - 0.5) * (d.neig ?? 0.08), streu(i, 6) * 6.28, (streu(i, 7) - 0.5) * (d.neig ?? 0.08));
      h.scale.set(d.s, d.s * (d.sy ?? 1), d.s);
      h.updateMatrix();
      n.setMatrixAt(i, h.matrix);
      n.setColorAt(i, d.farbe);
    });
    n.castShadow = schatten;
    n.receiveShadow = true;
    n.frustumCulled = false;
    gruppe.add(n);
  };
  const schnee = ort === 'winter';
  const laubStoff = merke(new THREE.MeshStandardMaterial({ vertexColors: true, map: merke(laubBild()), alphaTest: 0.42, roughness: 0.9, side: THREE.DoubleSide }));
  laubStoff.onBeforeCompile = (s) => {
    s.fragmentShader = beidseitig(s.fragmentShader);
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (uv.y < .3) vColor.xyz = color.xyz * vec3(.15, .11, .082);');
    if (schnee) {
      // Schnee liegt außen auf den Zweigen, innen bleibt es dunkel.
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSchnee;').replace('#include <color_vertex>', '#include <color_vertex>\nvSchnee = uv.y < .3 ? 0. : smoothstep(.62, .95, color.g);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSchnee;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .95), vSchnee);');
    }
    if (ruhig) return;
    s.uniforms['uUhr'] = uhr;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUhr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wi = sin(uUhr * 1.3 + instanceMatrix[3].x + instanceMatrix[3].z * .8);\ntransformed.x += wi * position.y * .007;');
  };

  // --- Bäume ---
  const baeume: Ding[] = [];
  const zweit: Ding[] = [];
  const blatt = { garten: ['#6f9a3a', '#8aa84a', '#4f7f35', '#d98a9c'], strand: ['#5f9a3f', '#79a848'], winter: ['#2f5a48', '#3a6650'], nacht: ['#4a3f9a', '#6a3f9a', '#2f6a8a'] }[ort];
  const farbe = (i: number, n = blatt.length) => new THREE.Color(blatt[Math.floor(streu(i, 20) * n)]!).multiplyScalar(0.85 + streu(i, 21) * 0.35);
  for (let i = 0; i < 260; i++) {
    const x = (streu(i, saat) - 0.5) * 46;
    const v = v0 - 1 + streu(i, saat + 1) * (v1 - v0 + 26);
    const seite = Math.max(x0 - x, x - x1);
    const hinten = v - v1;
    // Je weiter vorn, desto weiter weg müssen sie stehen.
    if (!(hinten > 1.9 && (Math.abs(x) > 0 || hinten > 3)) && seite < 2.7) continue;
    if ([...baeume, ...zweit].some((d) => Math.hypot(d.x - x, d.z + v) < 2)) continue;
    const ersteWahl = streu(i, saat + 2) < 0.75;
    (ersteWahl ? baeume : zweit).push({ x, z: -v, s: 0.42 + streu(i, saat + 3) * 0.28, sy: 0.9 + streu(i, 8) * 0.3, farbe: farbe(i, ersteWahl ? blatt.length : 2) });
  }
  if (ort === 'garten' || ort === 'nacht') {
    verteilen(merke(laub(230, 4.8, 4.4, 1.6, 0.55, 3)), laubStoff, baeume);
    verteilen(merke(fichte(false, 2)), laubStoff, zweit.map((d) => ({ ...d, farbe: d.farbe.clone().multiplyScalar(0.7) })));
  } else if (ort === 'winter') {
    verteilen(merke(fichte(true, 1)), laubStoff, baeume);
    verteilen(merke(fichte(false, 4)), laubStoff, zweit);
  } else {
    const kurve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.12, 1.4, 0], [0.42, 2.9, 0], [0.95, 4.2, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    const stamm = merke(farbig(new THREE.TubeGeometry(kurve, 22, 0.13, 9), (_x, y) => new THREE.Color().setScalar(Math.floor(y * 6) % 2 ? 0.95 : 0.72)));
    const alle = [...baeume, ...zweit].map((d) => ({ ...d, s: d.s * 1.35, neig: 0.02 }));
    const rinde = merke(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#b08d64', roughness: 0.95 }));
    const wedel = merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
    verteilen(stamm, rinde, alle.map((d) => ({ ...d, farbe: new THREE.Color('#ffffff') })));
    verteilen(merke(palmwedel().translate(0.95, 4.2, 0)), wedel, alle);
  }

  // --- Kleines an der Bande ---
  const busch: Ding[] = [];
  const stein: Ding[] = [];
  const bluete: Ding[] = [];
  const halm: Ding[] = [];
  const bluetenfarbe = { garten: ['#ff6b8a', '#ffd23f', '#ffffff', '#b57bff'], strand: ['#ff7a59', '#ffd23f'], winter: ['#ffffff'], nacht: ['#7df9ff', '#ff8df7', '#b6ff8a'] }[ort];
  const wieseFarbe = o.boden.map((s) => new THREE.Color(s));
  for (let i = 0; i < 5200; i++) {
    const x = x0 - 6 + streu(i, saat + 31) * (x1 - x0 + 12);
    const v = v0 - 3 + streu(i, saat + 32) * (v1 - v0 + 9);
    if (drin(x, v)) continue;
    const a = abstand(x, v);
    if (a < 0.3) continue;
    const u = streu(i, saat + 33);
    const vorn = v < v0 + 1;
    if (u < 0.018 && a > 0.75 && !vorn) busch.push({ x, z: -v, s: 0.45 + streu(i, 4) * 0.6, sy: 0.85, farbe: farbe(i, 3 > blatt.length ? blatt.length : 3) });
    else if (u < 0.045 && a > 0.45) stein.push({ x, z: -v, s: 0.07 + streu(i, 9) ** 3 * 0.3, sy: 0.7, farbe: new THREE.Color(ort === 'nacht' ? '#5a5380' : ort === 'strand' ? '#cbb89a' : '#9a978f').multiplyScalar(0.8 + streu(i, 3) * 0.4), neig: 1.5 });
    else if (u < 0.14 && ort !== 'winter' && Math.sin(x * 1.1 + saat) * Math.cos(v * 0.9) > -0.1) bluete.push({ x, z: -v, y: 0.13, s: 1.9 + streu(i, 9) * 1.3, farbe: new THREE.Color(bluetenfarbe[Math.floor(streu(i, 10) * bluetenfarbe.length)]!), neig: 0.7 });
    else if (ort === 'garten' || ort === 'nacht' || (ort === 'strand' && u > 0.93)) halm.push({ x, z: -v, s: 0.75 + streu(i, 11) * 0.6, farbe: wieseFarbe[i % 2]!.clone().multiplyScalar(ort === 'strand' ? 0.75 : 1.25), neig: 0.3 });
  }
  verteilen(merke(laub(60, 1, 1.15, 0, 0.24, 9)), laubStoff, busch);
  const kies = new THREE.IcosahedronGeometry(1, 1);
  verteilen(merke(farbig(kies, (_x, y) => new THREE.Color().setScalar(0.7 + 0.35 * Math.max(0, y)))), merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })), stein);
  {
    const teile: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) teile.push(farbig(new THREE.CircleGeometry(0.03, 8).rotateX(-1.25).translate(0, 0, 0.036).rotateY((i / 5) * Math.PI * 2), () => new THREE.Color(1, 1, 1)));
    teile.push(farbig(new THREE.SphereGeometry(0.02, 8, 6).translate(0, 0.006, 0), () => new THREE.Color(1, 0.75, 0.2)));
    verteilen(merke(mergeGeometries(teile)!), merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: ort === 'nacht' ? '#7fd8ff' : '#000000', emissiveIntensity: 0.7 })), bluete, false);
    const pos: number[] = [];
    const col: number[] = [];
    const nor: number[] = [];
    for (let i = 0; i < 9; i++) {
      const w = streu(i, 1) * 6.28;
      const r = streu(i, 2) * 0.1;
      const h = 0.09 + streu(i, 3) * 0.12;
      const [bx, bz] = [Math.cos(w) * r, Math.sin(w) * r];
      const q = streu(i, 5) * 6.28;
      const [dx, dz] = [Math.cos(q) * 0.011, Math.sin(q) * 0.011];
      for (const [p, t] of [[[bx - dx, 0, bz - dz], 0], [[bx + dx, 0, bz + dz], 0], [[bx * 1.8, h, bz * 1.8], 1]] as const) {
        pos.push(...p);
        col.push(0.6 + t * 0.7, 0.65 + t * 0.7, 0.6 + t * 0.3);
        nor.push(0, 1, 0);
      }
    }
    const g = merke(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    verteilen(g, merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), halm, false);
  }

  // --- Laternen am Abend, Zuckerstangen im Winter ---
  if (ort === 'nacht' || ort === 'winter') {
    const pfahl = merke(farbig(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 10).translate(0, 0.45, 0), (_x, y) => (ort === 'winter' ? new THREE.Color(Math.floor(y * 9) % 2 ? '#ffffff' : '#d92b2b') : new THREE.Color('#3a3160'))));
    const kugel = merke(new THREE.SphereGeometry(0.13, 20, 14).translate(0, 1.0, 0));
    const orte: Ding[] = [];
    for (let v = v0 + 0.8; v < v1; v += 2.6) for (const s of [-1, 1]) {
      const kante = s;
      let x = kante > 0 ? x1 + 0.6 : x0 - 0.6;
      // An schmalen Stellen rücken sie an die Bande heran.
      while (Math.abs(x) > 0.5 && abstand(x, v) > 0.75) x -= s * 0.1;
      orte.push({ x, z: -v, s: 1, farbe: new THREE.Color('#ffffff'), neig: 0 });
    }
    verteilen(pfahl, merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })), orte);
    verteilen(kugel, merke(new THREE.MeshStandardMaterial({ color: ort === 'nacht' ? '#ffe2a0' : '#ffffff', emissive: ort === 'nacht' ? '#ffb84a' : '#fff1d6', emissiveIntensity: ort === 'nacht' ? 2.4 : 0.3, roughness: 0.4 })), orte, false);
    if (ort === 'nacht') orte.filter((_, i) => i % 3 === 0).slice(0, 5).forEach((d) => {
      const l = new THREE.PointLight('#ffb84a', 3.4, 4.5, 1.7);
      l.position.set(d.x, y0 + 1, d.z);
      gruppe.add(l);
    });
  }
  return { gruppe, aktualisieren: (u: number) => (uhr.value = u) };
}
