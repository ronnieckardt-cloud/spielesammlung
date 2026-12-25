import * as THREE from 'three';
import { bodenBauen, ilmBauen, landBauen, lichtkarte, mahnmalBauen, teicheBauen, tunnelBauen } from './boden3d';
import { BAEUME, BUDENORTE, DINGE } from './dinge';
import { beckenBauen } from './wasser3d';
import { aufschriften, dingStoff3, dingeBauen, Haufen, M } from './ding3d';
import { Form } from './form3d';
import { haeuserBauen, hausStoff, schilderBild } from './haus3d';
import { grund, nahe, zumRand } from './stadt';
import { kroneForm, laubStoff, mitSonne, type Uni } from './stoffe3d';

/** Setzt die Stadt zusammen: Boden, Häuser, Dinge, Bäume, Gras, Laternenschein. */
const ZELLE = 88;
/** Weimar im frühen Oktober: Grün, dazwischen Gold und Rostrot. */
const LAUB = ['#7f9a45', '#8fa84e', '#6f8f3f', '#a8a83f', '#d9a92f', '#c9782a', '#89a350', '#b8652a'];

function kroneFern(saat: number): THREE.BufferGeometry {
  // Dieselbe Krone mit einem Drittel der Karten, dafür größer: Aus achtzig Metern sieht man keinen Unterschied.
  const g = kroneForm(saat);
  const n = Math.floor(g.attributes['position']!.count / 4 / 3);
  const e = new THREE.BufferGeometry();
  for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) {
    const a = g.attributes[name]!.array;
    const b = new Float32Array(n * 4 * k);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4 * k; j++) b[i * 4 * k + j] = a[i * 3 * 4 * k + j]!;
    if (name === 'position') for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const m = (b[i * 12 + c]! + b[i * 12 + 3 + c]! + b[i * 12 + 6 + c]! + b[i * 12 + 9 + c]!) / 4; for (let q = 0; q < 4; q++) b[i * 12 + q * 3 + c] = m + (b[i * 12 + q * 3 + c]! - m) * 1.62; }
    e.setAttribute(name, new THREE.BufferAttribute(b, k));
  }
  e.setIndex(Array.from({ length: n }, (_, i) => [i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3]).flat());
  g.dispose();
  return e;
}
/** Fichte: Zweige in Etagen, jeder am Rückgrat geknickt und zur Spitze hin hängend. */
function tanne(etagen: number, je: number): THREE.BufferGeometry {
  const [p, n, uv, c, idx]: number[][] = [[], [], [], [], []];
  for (let e = 0; e < etagen; e++) {
    const t = e / (etagen - 1);
    const zahl = Math.max(4, Math.round(je * (1 - t * 0.45)));
    for (let i = 0; i < zahl; i++) {
      const s = Math.sin(e * 12.9 + i * 78.2) * 43758.5; const w = s - Math.floor(s);
      const a = (i / zahl) * Math.PI * 2 + e * 0.83 + (w - 0.5) * 0.5;
      const r = ((1 - t) ** 0.95 * 0.64 + 0.13) * (0.84 + w * 0.3);
      const y = -1 + t ** 0.94 * 1.93 + (w - 0.5) * 0.05;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const breit = r * 0.62;
      const b = p.length / 3;
      // Innen steigt der Zweig leicht, außen hängt er; die Seiten fallen ab wie ein Zelt.
      for (const [u, v] of [[0, -1], [0, 0], [0, 1], [0.55, -1], [0.55, 0], [0.55, 1], [1, -1], [1, 0], [1, 1]] as const) {
        const q = breit * v; const hang = 0.1 * (1 - t) + 0.02 - u * u * r * 0.52 - Math.abs(v) * breit * 0.3 + t ** 6 * u * 0.17;
        p.push(ca * r * u - sa * q, y + hang, sa * r * u + ca * q);
        n.push(ca * (0.35 + u * 0.4) - sa * v * 0.4, 0.75, sa * (0.35 + u * 0.4) + ca * v * 0.4); uv.push(u, v / 2 + 0.5);
        const h = (0.3 + 0.7 * u) * (0.72 + 0.28 * t) * (0.88 + w * 0.2); c.push(h, h, h);
      }
      for (const [k, q] of [[0, 1], [1, 2], [3, 4], [4, 5]] as const) idx.push(b + k, b + q, b + q + 3, b + k, b + q + 3, b + k + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
  return g;
}

/** `atem` gibt zwischen den großen Brocken kurz ab, damit der Ladebalken weiterläuft. */
export async function stadtBauen(szene: THREE.Scene, u: Uni, atem: (t: number) => Promise<void> = async () => {}) {
  const licht = lichtkarte();
  const schilder = schilderBild();
  const wurzel = new THREE.Group();
  szene.add(wurzel);
  const hStoff = hausStoff(u, schilder, licht);
  const dStoff = dingStoff3(u);
  await atem(0.1);
  const haeuser = haeuserBauen(hStoff);
  await atem(0.3);
  const boden = bodenBauen(u, licht);
  await atem(0.45);
  const dinge = dingeBauen(dStoff, wurzel);
  await atem(0.75);
  const wort = aufschriften(schilder);
  const ilm = ilmBauen(u);
  const land = landBauen(u);
  const mahnmal = mahnmalBauen(); mahnmal.name = 'mahnmal';
  wurzel.add(...haeuser, ...boden.netze, ...dinge.fern, wort, ilm, land, teicheBauen(u), beckenBauen(u), mahnmal, tunnelBauen());

  // --- Bäume ---
  const laub = laubStoff(u);
  const nadeln = laubStoff(u, 'nadeln');
  const kahl = laubStoff(u, 'kahl');
  let winter = false;
  const maß = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const b = g.boundingBox!; return Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; };
  const formen = [1, 2, 3].map((s) => [kroneForm(s), kroneFern(s)] as const);
  const fichte = [tanne(15, 11), tanne(8, 7)] as const;
  const k0 = maß(formen[0]![0]);
  const zellen = new Map<string, { x: number; z: number; b: (typeof BAEUME)[number][] }>();
  for (const b of BAEUME) { const [i, j] = [Math.floor(b.x / ZELLE), Math.floor(b.z / ZELLE)]; const k = `${i},${j},${b.art === 1 ? 3 : b.nr % 3}`; let q = zellen.get(k); if (!q) zellen.set(k, (q = { x: (i + 0.5) * ZELLE, z: (j + 0.5) * ZELLE, b: [] })); q.b.push(b); }
  const o = new THREE.Object3D();
  const farbe = new THREE.Color();
  const kronen: { x: number; z: number; laub: boolean; nah: THREE.InstancedMesh; fern: THREE.InstancedMesh }[] = [];
  for (const [k, q] of zellen) {
    const art = Number(k.split(',')[2]);
    const [gn, gf] = art === 3 ? fichte : formen[art]!;
    const [nah, fern] = [gn, gf].map((g) => {
      const n = new THREE.InstancedMesh(g, art === 3 ? nadeln : laub, q.b.length);
      q.b.forEach((b, i) => { o.position.set(b.x, b.y + b.h, b.z); o.rotation.set(0, b.nr * 1.7, 0); if (art === 3) o.scale.set(b.r * 1.15, b.h * 0.95, b.r * 1.15); else o.scale.set(b.r / k0, ((b.r / k0) * (b.art === 3 ? 1.5 : 0.95 + (b.nr % 5) * 0.04)), b.r / k0); o.updateMatrix(); n.setMatrixAt(i, o.matrix); const z = (b.nr * 7919) % 97; n.setColorAt(i, farbe.set(art === 3 ? ['#6f8f5e', '#5f8558', '#7d9a62'][z % 3]! : b.art === 0 ? LAUB[z % 7]! : LAUB[z % 8]!).multiplyScalar(0.92 + (z % 11) * 0.016)); });
      n.castShadow = n.receiveShadow = true; n.computeBoundingSphere(); n.matrixAutoUpdate = false; wurzel.add(n);
      return n;
    }) as unknown as [THREE.InstancedMesh, THREE.InstancedMesh];
    kronen.push({ x: q.x, z: q.z, laub: art !== 3, nah, fern });
  }
  // Stämme mit ein paar Ästen, ins Dingnetz gestempelt
  const staemme = new Map<string, Haufen>();
  const stamm = (dick: boolean) => { const f = new Form(); f.marke = M.holz; const c = dick ? '#6f5b46' : '#5b4634'; f.rein(new THREE.CylinderGeometry(0.55, 1, 0.55, 7, 1), c, [0, 0.27, 0]).rein(new THREE.CylinderGeometry(0.42, 0.55, 0.5, 7, 1), c, [0.03, 0.78, 0]); if (dick) for (let i = 0; i < 4; i++) f.rein(new THREE.CylinderGeometry(0.1, 0.24, 0.62, 5, 1).translate(0, 0.31, 0), c, [0, 0.86, 0], [0.75 * Math.cos(i * 1.7), 0, 0.75 * Math.sin(i * 1.7)], [1, 1, 1]); return f.fertig(); };
  const [st0, st1] = [stamm(true), stamm(false)];
  for (const b of BAEUME) { const k = `${Math.floor(b.x / ZELLE)},${Math.floor(b.z / ZELLE)}`; let q = staemme.get(k); if (!q) staemme.set(k, (q = new Haufen())); const r = 0.13 + b.r * 0.055; o.position.set(b.x, b.y - 0.2, b.z); o.rotation.set(0, b.nr, 0); o.scale.set(r, b.art === 1 ? b.h : b.h - b.r * 0.12, r); o.updateMatrix(); q.stempeln(b.art === 1 ? st1 : st0, o.matrix); }
  st0.dispose(); st1.dispose();
  const stammNetze = [...staemme.values()].map((q) => { const n = new THREE.Mesh(q.fertig(), dStoff); n.castShadow = n.receiveShadow = true; n.matrixAutoUpdate = false; wurzel.add(n); return n; });

  // --- Gras rund um den Helden: Halme nur dort, wo Wiese ist ---
  const G = 3600;
  const halm = (() => {
    const [p, n, c, idx]: number[][] = [[], [], [], []];
    for (let i = 0; i < 11; i++) {
      const w = (k: number) => { const s = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return s - Math.floor(s); };
      const [a, d] = [w(1) * 6.283, Math.sqrt(w(2)) * 0.27];
      const [x, z] = [Math.cos(w(3) * 6.283) * d, Math.sin(w(3) * 6.283) * d];
      const [dx, dz] = [Math.cos(a) * 0.012, Math.sin(a) * 0.012];
      const [h, l] = [0.13 + w(4) * 0.15, 0.03 + w(5) * 0.1];
      const [lx, lz] = [-Math.sin(a) * l, Math.cos(a) * l];
      const e = p.length / 3;
      p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dx * 0.75 + lx * 0.35, h * 0.6, z - dz * 0.75 + lz * 0.35, x + dx * 0.75 + lx * 0.35, h * 0.6, z + dz * 0.75 + lz * 0.35, x + lx, h, z + lz);
      const t = 0.8 + w(6) * 0.4;
      for (const [k, g] of [[0.42, 0.92], [0.42, 0.92], [0.76, 0.96], [0.76, 0.96], [1.12, 1]] as const) { n.push(0, 1, 0); c.push(k * t * g, k * t, k * t * (0.8 + 0.1 * g)); }
      idx.push(e, e + 1, e + 3, e, e + 3, e + 2, e + 2, e + 3, e + 4);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
    return g;
  })();
  const grasStoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, color: '#7f9a48', envMapIntensity: 0.3 });
  grasStoff.customProgramCacheKey = () => 'leapgras';
  grasStoff.onBeforeCompile = (s) => { s.uniforms['uZeit'] = u.uZeit; s.uniforms['uHeldG'] = u.uHeld; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit; uniform vec3 uHeldG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = uZeit * 1.8 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .2; transformed.xz += vec2(sin(w), cos(w * .8)) * position.y * .22; /* Zum Rand hin wächst es aus dem Boden, statt aufzuploppen. */ transformed.y *= 1. - smoothstep(8.5, 13., distance(instanceMatrix[3].xz, uHeldG.xz)); }'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  const gras = new THREE.InstancedMesh(halm, mitSonne(grasStoff, u), G);
  gras.frustumCulled = false; gras.receiveShadow = true; gras.count = 0; wurzel.add(gras);
  let [gx, gz] = [1e9, 1e9];
  const zufall = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  // Gesät wird Ring für Ring über mehrere Bilder in ein zweites Feld. Auf einen Schlag kostete es alle anderthalb Meter acht Millisekunden.
  const [W, R] = [0.42, 14.5];
  const saat = { i0: 0, j0: 0, r: -1, n: 0, feld: new Float32Array(G * 16) };
  function zelle(a: number, b: number) {
    if (saat.n >= G) return;
    const [px, pz] = [(a + zufall(a, b, 1)) * W, (b + zufall(a, b, 2)) * W];
    if (!boden.wiese(px, pz)) return;
    const y = grund(px, pz);
    if (y < -4.3 || nahe(px, pz, 0.1).length) return;
    const s = 0.55 + zufall(a, b, 3) * 0.75;
    const w = zufall(a, b, 4) * 6.28;
    const [c, si, q, f] = [Math.cos(w) * s * 1.15, Math.sin(w) * s * 1.15, saat.n++ * 16, saat.feld];
    f[q] = c; f[q + 2] = -si; f[q + 5] = s; f[q + 8] = si; f[q + 10] = c; f[q + 12] = px; f[q + 13] = y - 0.02; f[q + 14] = pz; f[q + 15] = 1;
  }
  function saeen(x: number, z: number) {
    const weg = Math.hypot(x - gx, z - gz);
    if (saat.r < 0 || weg > 6) { if (weg <= 1.5) return; gx = x; gz = z; saat.i0 = Math.floor(x / W); saat.j0 = Math.floor(z / W); saat.r = saat.n = 0; }
    const bis = performance.now() + (weg > 6 ? 30 : 0.8);
    const { i0, j0 } = saat;
    do {
      const r = saat.r++;
      if (r === 0) zelle(i0, j0);
      else { for (let i = -r; i <= r; i++) { zelle(i0 + i, j0 - r); zelle(i0 + i, j0 + r); } for (let j = 1 - r; j < r; j++) { zelle(i0 - r, j0 + j); zelle(i0 + r, j0 + j); } }
      if (saat.r > R / W || saat.n >= G) { gras.instanceMatrix.array.set(saat.feld); gras.count = saat.n; gras.instanceMatrix.needsUpdate = true; saat.r = -1; return; }
    } while (performance.now() < bis);
  }

  // --- Laternenschein bei Nacht ---
  const lampen = DINGE.filter((d) => d.art === 'laterne');
  const schein = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNacht: u.uNacht, uDunkel: u.uDunkel }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; vec4 m = viewMatrix * modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); m.xy += position.xy * 3.4; m.z += .3; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 q; uniform float uNacht, uDunkel; void main(){ float d = length(q); float k = pow(max(0., 1. - d), 3.) * .8 + exp(-d * 16.) * 1.6; gl_FragColor = vec4(vec3(1., .72, .4) * k * uNacht * (1. - uDunkel), 1.); }' }), lampen.length);
  lampen.forEach((d, i) => { o.position.set(d.x, d.y1 - 0.5, d.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); schein.setMatrixAt(i, o.matrix); });
  schein.frustumCulled = false; wurzel.add(schein);

  const werfer = [...haeuser, ...dinge.fern, ...stammNetze, ...kronen.map((k) => k.fern)];
  for (const n of [...werfer, ...boden.netze]) n.layers.enable(2);
  for (const n of [...haeuser, ...dinge.fern, ...boden.netze]) n.layers.enable(3);
  const kamine = DINGE.filter((d) => d.art === 'kamin' && d.nr % 9 === 0).slice(0, 26).map((d) => ({ x: d.x, y: d.y1 + 0.4, z: d.z, art: 0 }));
  const grills = BUDENORTE.filter((b) => b.art === 'wurst').map((b) => ({ x: b.x + Math.cos(b.blick), y: grund(b.x, b.z) + 1.1, z: b.z + Math.sin(b.blick), art: 1 }));
  /** Fahrzeuge und Leute sehen genauso aus wie die Dinge der Stadt. */
  return {
    dingStoff: dStoff, rauch: [...grills, ...kamine],
    /** Herbst oder Winter: Die Laubbäume werden kahl, das Gras verschwindet unter dem Schnee. */
    jahreszeit(w: boolean) { if (w === winter) return; winter = w; for (const q of kronen) if (q.laub) q.nah.material = q.fern.material = w ? kahl : laub; },
    stellen(k: THREE.Vector3, h: { x: number; z: number }, stufe: number) {
      const weit = stufe >= 2 ? 95 : 55;
      for (const q of kronen) { const n = Math.max(Math.abs(q.x - k.x), Math.abs(q.z - k.z)) < weit && zumRand(q.x, q.z) > -20; if (q.nah.visible !== n) { q.nah.visible = n; q.fern.visible = !n; } }
      dinge.nah.stellen(k.x, k.z);
      gras.visible = stufe >= 1 && !winter;
      if (gras.visible) saeen(h.x, h.z);
      schein.visible = u.uNacht.value > 0.02;
    },
    aufraeumen() { licht.dispose(); schilder.dispose(); boden.aufraeumen(); laub.map?.dispose(); nadeln.map?.dispose(); kahl.map?.dispose(); },
  };
}
