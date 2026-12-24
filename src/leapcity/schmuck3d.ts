import * as THREE from 'three';
import { Form } from './form3d';
import type { Ort } from './orte';
import type { Uni } from './stoffe3d';

/** Alles Kleine, das sich von selbst bewegt: Blätter, Seiten und Taler zum Sammeln, Rauch, Brunnen, fallendes Laub. */
/** Ein Ginkgoblatt: zwei Fächer mit einem Einschnitt, wie in Goethes Gedicht. */
function ginkgo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.03, 0);
  s.bezierCurveTo(-0.12, 0.2, -0.42, 0.3, -0.62, 0.34);
  s.bezierCurveTo(-0.66, 0.56, -0.5, 0.78, -0.3, 0.8);
  s.bezierCurveTo(-0.2, 0.84, -0.1, 0.8, -0.045, 0.72);
  s.lineTo(0, 0.46);
  s.lineTo(0.045, 0.72);
  s.bezierCurveTo(0.1, 0.8, 0.2, 0.84, 0.3, 0.8);
  s.bezierCurveTo(0.5, 0.78, 0.66, 0.56, 0.62, 0.34);
  s.bezierCurveTo(0.42, 0.3, 0.12, 0.2, 0.03, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.01);
  // Das Blatt wölbt sich, und die Adern laufen vom Stiel strahlenförmig hinaus.
  const p = g.attributes['position']!;
  for (let i = 0; i < p.count; i++) { const [x, y] = [p.getX(i), p.getY(i)]; const a = Math.atan2(x, y + 0.02); const r = Math.hypot(x, y); p.setZ(i, p.getZ(i) + Math.sin(a * 26) * 0.008 * r + r * r * 0.12 - Math.abs(x) * 0.1); }
  const f = new Form().rein(g, '#ffc23a', [0, -0.35, 0]).rein(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.33, 0), new THREE.Vector3(0.02, -0.55, 0.01), new THREE.Vector3(0.1, -0.78, 0.02)]), 8, 0.022, 6), '#e0982a');
  return f.fertig();
}
function seitenbild(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 340;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, 256, 340);
  g.strokeStyle = '#3a2a1e'; g.lineWidth = 2.2; g.lineCap = 'round';
  // Geschwungene Handschrift, von weitem echt, von nahem nur Schnörkel
  for (let z = 0; z < 13; z++) { const y = 52 + z * 20; let x = 28 + (z % 2) * 8; const ende = 226 - ((z * 37) % 60); g.beginPath(); g.moveTo(x, y); while (x < ende) { const w = 5 + ((x * 7 + z * 13) % 6); const h = (x * 3 + z * 5) % 4 === 0 ? -13 : -6; g.bezierCurveTo(x + w * 0.2, y + h, x + w * 0.9, y + h, x + w * 0.6, y); x += w; if ((x * 11 + z) % 9 < 1.4) { g.stroke(); x += 7; g.beginPath(); g.moveTo(x, y); } } g.stroke(); }
  g.lineWidth = 3; g.beginPath(); g.moveTo(80, 30); g.bezierCurveTo(110, 10, 150, 44, 180, 24); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function sammelBauen(szene: THREE.Scene) {
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, schatten = false) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; q.castShadow = schatten; szene.add(q); return q; };
  const blatt = inst(ginkgo(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.28, emissive: '#c97a10', emissiveIntensity: 0.55, envMapIntensity: 1.4 }), 60, true);
  const papier = (() => { const g = new THREE.PlaneGeometry(0.75, 1, 8, 10); const p = g.attributes['position']!; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4 + p.getY(i) * 3) * 0.05 + (p.getY(i) < -0.35 && p.getX(i) > 0.2 ? 0.08 : 0)); g.computeVertexNormals(); return g; })();
  const bild = seitenbild();
  const seite = inst(papier, new THREE.MeshStandardMaterial({ map: bild, side: THREE.DoubleSide, roughness: 0.9, emissive: '#ffdca0', emissiveMap: bild, emissiveIntensity: 0.35 }), 8, true);
  const muenze = new Form().rein(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 20).rotateX(Math.PI / 2), '#f0b93a').rein(new THREE.TorusGeometry(0.33, 0.035, 5, 20), '#ffd766');
  // Prägung: ein Sprung, als Pfeil im Bogen
  for (const s of [-1, 1]) muenze.rein(new THREE.TorusGeometry(0.15, 0.028, 3, 8, Math.PI * 0.8), '#c98a1e', [-0.02, -0.05, s * 0.03], [0, 0, 0.5]).rein(new THREE.ConeGeometry(0.075, 0.13, 4), '#c98a1e', [0.13, -0.02, s * 0.03], [0, 0, Math.PI + 0.25], [1, 1, 0.4]);
  const taler = inst(muenze.fertig(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.25, emissive: '#a86a08', emissiveIntensity: 0.4, envMapIntensity: 1.5 }), 130);
  // Ventilkappe: sechs Rippen, oben eine kleine Kuppel
  const kappenform = new Form().rolle(0.2, 0.24, 0.42, '#f2b632', [0, 0, 0], [0, 0, 0], 18).rolle(0.27, 0.27, 0.09, '#ffd35c', [0, -0.2, 0], [0, 0, 0], 18).kugel(0.2, '#ffd35c', [0, 0.2, 0], [1, 0.7, 1], [0, 0, 0], 16); for (let i = 0; i < 9; i++) kappenform.rein(new THREE.BoxGeometry(0.035, 0.36, 0.035), '#c98a1e', [Math.cos(i * 0.698) * 0.225, 0.01, Math.sin(i * 0.698) * 0.225], [0, -i * 0.698, 0]);
  const kappe = inst(kappenform.fertig(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.22, emissive: '#a86a08', emissiveIntensity: 0.45, envMapIntensity: 1.5 }), 30, true);
  // Weicher Schein um alles, was man mitnehmen kann
  const schein = inst(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q; varying float t; void main(){ q = uv * 2. - 1.; vec4 m = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.); float s = instanceMatrix[0][0]; t = instanceMatrix[1][1]; m.xy += position.xy * s; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 q; varying float t; void main(){ float r = length(q); float a = pow(max(0., 1. - r), 2.2); gl_FragColor = vec4(mix(vec3(1., .62, .16), vec3(1., .9, .66), t) * a * .85, 1.); }' }), 70);
  const o = new THREE.Object3D();
  return {
    stellen(l: { blaetter: readonly (Ort & { id: string })[]; seiten: readonly (Ort & { id: string })[]; taler: readonly Ort[]; kappen: readonly (Ort & { id: string })[] }, h: Ort, k: THREE.Vector3, uhr: number, gefunden: ReadonlySet<string>, weg: ReadonlySet<number>, menue: boolean) {
      let [b, s, t, g, v] = [0, 0, 0, 0, 0];
      const glanz = (x: number, y: number, z: number, gr: number, art: number) => { if (g >= 70) return; o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(gr, art, 1); o.updateMatrix(); schein.setMatrixAt(g++, o.matrix); };
      if (!menue) {
        l.blaetter.forEach((q, i) => { if (gefunden.has(q.id) || b >= 60) return; const d = Math.hypot(q.x - k.x, q.z - k.z); if (d > 420) return; const y = q.y + Math.sin(uhr * 1.7 + i) * 0.14; o.position.set(q.x, y, q.z); o.rotation.set(0.12, uhr * 1.1 + i, Math.sin(uhr * 0.9 + i) * 0.12); o.scale.setScalar(1.1 + Math.min(1.4, d * 0.008)); o.updateMatrix(); blatt.setMatrixAt(b++, o.matrix); glanz(q.x, y, q.z, 3.6 + d * 0.03, 0); });
        l.seiten.forEach((q, i) => { if (gefunden.has(q.id)) return; const y = q.y + 0.5 + Math.sin(uhr * 1.2 + i) * 0.12; o.position.set(q.x, y, q.z); o.rotation.set(0.1 + Math.sin(uhr * 1.6 + i) * 0.12, uhr * 0.6 + i, 0.08); o.scale.setScalar(1); o.updateMatrix(); seite.setMatrixAt(s++, o.matrix); if (Math.hypot(q.x - h.x, q.z - h.z) < 60) glanz(q.x, y, q.z, 3, 1); });
        l.kappen.forEach((q, i) => { if (gefunden.has(q.id)) return; const d = Math.hypot(q.x - k.x, q.z - k.z); if (d > 260) return; const y = q.y + 0.75 + Math.sin(uhr * 1.9 + i) * 0.1; o.position.set(q.x, y, q.z); o.rotation.set(0.25, uhr * 1.5 + i, 0); o.scale.setScalar(1 + Math.min(1, d * 0.008)); o.updateMatrix(); kappe.setMatrixAt(v++, o.matrix); glanz(q.x, y, q.z, 2.6 + d * 0.025, 0); });
        l.taler.forEach((q, i) => { if (weg.has(i) || t >= 130 || Math.abs(q.x - h.x) > 105 || Math.abs(q.z - h.z) > 105) return; o.position.set(q.x, q.y + Math.sin(uhr * 2 + i) * 0.06, q.z); o.rotation.set(0, uhr * 2.2 + i * 0.5, 0); o.scale.setScalar(1); o.updateMatrix(); taler.setMatrixAt(t++, o.matrix); });
      }
      for (const [n, z] of [[blatt, b], [seite, s], [taler, t], [kappe, v], [schein, g]] as const) { n.count = z; n.visible = z > 0; n.instanceMatrix.needsUpdate = true; }
    },
  };
}

/** Rauch aus Kaminen, Dampf vom Rost: weiche Scheiben, die immer zur Kamera schauen. */
export function dampfBauen(szene: THREE.Scene, quellen: readonly { x: number; y: number; z: number; art: number }[]) {
  const [JE, MAX] = [7, 16];
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hell: { value: 1 } }, vertexShader: 'varying vec2 q; varying float a, w; void main(){ q = uv * 2. - 1.; a = instanceMatrix[1][1]; w = instanceMatrix[2][2]; vec4 m = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.); float c = cos(w), s = sin(w); m.xy += mat2(c, s, -s, c) * position.xy * instanceMatrix[0][0]; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 q; varying float a, w; uniform float hell; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float r = length(q); float d = n(q * 2.6 + w * 3.) * .6 + n(q * 6. + w) * .4; float s = smoothstep(1., .2, r + (d - .5) * .7); gl_FragColor = vec4(vec3(.86, .85, .83) * hell * (.75 + .35 * d), s * a); }' });
  const n = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, JE * MAX);
  n.frustumCulled = false; n.renderOrder = 6; szene.add(n);
  const o = new THREE.Object3D();
  let nah: number[] = [];
  let naechstes = 0;
  return {
    stellen(k: THREE.Vector3, uhr: number, hell: number) {
      m.uniforms['hell']!.value = 0.25 + 0.75 * hell;
      if (uhr > naechstes || uhr < naechstes - 2) { naechstes = uhr + 0.7; nah = quellen.map((q, i) => [Math.hypot(q.x - k.x, q.z - k.z) - q.art * 40, i] as const).filter((q) => q[0] < 170).sort((a, b) => a[0] - b[0]).slice(0, MAX).map((q) => q[1]); }
      let z = 0;
      for (const i of nah) { const q = quellen[i]!; const grill = q.art === 1; for (let j = 0; j < JE; j++) { const t = (uhr * (grill ? 0.34 : 0.11) + j / JE + i * 0.13) % 1; const [weit, hoch, gr] = grill ? [0.9, 2.6, 0.35 + t * 1.5] : [7, 7.5, 0.6 + t * 4.2]; o.position.set(q.x + t * t * weit + Math.sin(j * 2 + t * 4) * 0.12 * gr, q.y + t * hoch, q.z + Math.cos(j * 3 + t * 3) * 0.2 * gr); o.scale.set(gr, (grill ? 0.34 : 0.24) * Math.min(1, t * 6) * (1 - t) ** 1.2, j * 0.9 + t * 0.7); o.updateMatrix(); n.setMatrixAt(z++, o.matrix); } }
      n.count = z; n.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Oktoberlaub, das um die Kamera herum zu Boden trudelt. */
export function laubfallBauen(szene: THREE.Scene) {
  const N = 70;
  // Ein Blatt mit fünf Zipfeln, am Stiel leicht gefaltet
  const rand = [[0, -0.05], [0.03, -0.02], [0.062, -0.024], [0.04, 0.008], [0.058, 0.036], [0.026, 0.03], [0, 0.068]] as const;
  const punkte = [...rand, ...rand.slice(1, -1).reverse().map(([x, y]) => [-x, y] as const)];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([[0, 0.005] as const, ...punkte].flatMap(([x, y]) => [x, y, Math.abs(x) * 0.4]), 3)); g.setIndex(punkte.flatMap((_, i) => [0, i + 1, ((i + 1) % punkte.length) + 1]));
  g.computeVertexNormals();
  const n = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N);
  const c = ['#d9a92f', '#c9782a', '#b8562a', '#e0bf4a', '#9a7a30'];
  for (let i = 0; i < N; i++) n.setColorAt(i, new THREE.Color(c[i % 5]!));
  n.frustumCulled = false; szene.add(n);
  const o = new THREE.Object3D();
  const um = (a: number, m: number, w: number) => ((((a - m + w / 2) % w) + w) % w) + m - w / 2;
  return { stellen(k: THREE.Vector3, uhr: number, da: number) { n.visible = da > 0.4; if (!n.visible) return; for (let i = 0; i < N; i++) { const [a, b, d] = [(i * 0.618) % 1, (i * 0.381) % 1, (i * 0.137) % 1]; o.position.set(um(a * 34 + uhr * 0.55 + Math.sin(uhr * 1.1 + i) * 0.7, k.x, 34), um(b * 16 - uhr * (0.7 + d * 0.5), k.y, 16), um(d * 34 + Math.cos(uhr * 0.9 + i * 2) * 0.7, k.z, 34)); o.rotation.set(uhr * (1 + a) + i, uhr * 0.8 + i, Math.sin(uhr * 2 + i)); o.scale.setScalar(Math.max(0, Math.min(1, o.position.distanceTo(k) / 1.5 - 0.8))); o.updateMatrix(); n.setMatrixAt(i, o.matrix); } n.instanceMatrix.needsUpdate = true; } };
}

/** Flocken: Punkte in einem Kasten, der mit der Kamera wandert. Alles Fallen und Schaukeln rechnet die Grafikkarte. */
export function schneefallBauen(szene: THREE.Scene) {
  const N = 1500;
  const ort = new Float32Array(N * 3); const art = new Float32Array(N);
  let s = 17; const z = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < N; i++) { ort.set([z(), z(), z()], i * 3); art[i] = z(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ort, 3)); g.setAttribute('art', new THREE.BufferAttribute(art, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uZ: { value: 0 }, uDa: { value: 0 }, uHell: { value: 1 }, uK: { value: new THREE.Vector3() }, uPx: { value: 900 } },
    vertexShader: `attribute float art; varying float a; uniform float uZ, uDa, uPx; uniform vec3 uK; const vec3 B = vec3(34., 20., 34.);
      void main(){ vec3 p = position * B; float w = uZ * (.7 + art * .5) + art * 40.; p += vec3(uZ * .9 + sin(w) * .5, -uZ * (1.1 + art * .8), cos(w * .8) * .5 + uZ * .3); p = mod(p - uK + B * .5, B) - B * .5; vec4 q = viewMatrix * vec4(p + uK, 1.); float d = length(q.xyz); a = (art < uDa ? 1. : 0.) * smoothstep(17., 11., d) * smoothstep(.5, 1.6, d); gl_PointSize = min(26., (.028 + .03 * fract(art * 7.)) * uPx / max(.4, -q.z)); gl_Position = projectionMatrix * q; }`,
    fragmentShader: 'varying float a; uniform float uHell; void main(){ float r = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., .35, r) * a * .92; if (k < .02) discard; gl_FragColor = vec4(vec3(.93, .96, 1.) * uHell, k); }' });
  const n = new THREE.Points(g, m); n.frustumCulled = false; n.renderOrder = 7; n.visible = false; szene.add(n);
  return { stellen(k: THREE.Vector3, uhr: number, da: number, nacht: number) { n.visible = da > 0.01; if (!n.visible) return; const u = m.uniforms; u['uZ']!.value = uhr; u['uDa']!.value = da; u['uHell']!.value = 1 - nacht * 0.45; (u['uK']!.value as THREE.Vector3).copy(k); u['uPx']!.value = window.innerHeight * Math.min(2, window.devicePixelRatio); } };
}

/** Wasserstrahlen der Marktbrunnen: Röhren in Wurfbahn, durch die ein Muster läuft. */
export function fontaenenBauen(szene: THREE.Scene, u: Uni) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: u.uZeit, hell: u.uHell }, vertexShader: 'varying vec2 q; varying vec3 n; void main(){ q = uv; n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; varying vec3 n; uniform float t, hell; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float s = r(vec2(q.x * 14. - t * 9., q.y * 5.)); float a = mix(.62, .25, q.x) * (.45 + .75 * s) * (.5 + .5 * abs(normalize(n).z)); gl_FragColor = vec4(vec3(.82, .92, .96) * (.35 + .75 * hell), a); }' });
  const f = new Form();
  // Markt: vier Speier an der Säule. Frauenplan: zwei Röhren in das Eisenbecken.
  for (const [x, y, z, anzahl, weite, dreh] of [[2, 1.28, -15, 4, 0.95, 0], [-20, 1.62, 200, 4, 0.8, 0.78]] as const) for (let i = 0; i < anzahl; i++) { const a = (i / anzahl) * Math.PI * 2 + dreh; const punkte = [0, 0.33, 0.66, 1].map((t) => new THREE.Vector3(x + Math.cos(a) * (0.6 + t * weite), y + 0.12 * t - 0.85 * t * t, z + Math.sin(a) * (0.6 + t * weite))); f.rein(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte), 14, 0.028, 7), '#ffffff'); }
  const g = f.fertig();
  // Die Form wirft UV weg; hier wird die Länge des Strahls neu aus der Höhe bestimmt.
  const p = g.attributes['position']!; const uv = new Float32Array(p.count * 2); g.computeBoundingBox(); for (let i = 0; i < p.count; i++) { uv[i * 2] = Math.max(0, Math.min(1, 1 - (p.getY(i) - 0.5) / 1.2)); uv[i * 2 + 1] = Math.atan2(p.getZ(i), p.getX(i)); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const n = new THREE.Mesh(g, m); n.renderOrder = 5; n.frustumCulled = false; szene.add(n);
}
