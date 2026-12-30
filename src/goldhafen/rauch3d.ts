import * as THREE from 'three';
import { rng } from '../core/rng';

/**
 * Rauch aus flachen Bildern, die immer zur Kamera schauen. Jedes Bild ist ein kleiner Haufen gerundeter Ballen und merkt sich, wohin jede Stelle zeigt:
 * Darum fällt die Sonne auch auf eine Rauchwolke von der Seite. Mit dem Alter frisst sich der Rand auf, bis nur noch Fetzen übrig sind.
 */
const K = 128;
function ballenBild(): THREE.DataTexture {
  const d = new Uint8Array(K * 2 * K * 2 * 4);
  for (let v = 0; v < 4; v++) {
    const w = rng(4711 + v * 97).zahl;
    const l: [number, number, number, number][] = [[0, 0, 0, 0.5]];
    for (let i = 0; i < 26; i++) { const a = w() * 6.28; const q = 0.2 + w() * 0.42; l.push([Math.cos(a) * q, Math.sin(a) * q, w() * 0.3, 0.13 + w() * 0.2 * (1.1 - q)]); }
    for (let i = 0; i < 40; i++) { const a = w() * 6.28; const q = 0.3 + w() * 0.45; l.push([Math.cos(a) * q, Math.sin(a) * q, w() * 0.22, 0.05 + w() * 0.08]); }
    for (let py = 0; py < K; py++) for (let px = 0; px < K; px++) {
      const [x, y] = [((px + 0.5) / K) * 2 - 1, ((py + 0.5) / K) * 2 - 1];
      let [hoch, nx, ny, tief] = [-1, 0, 0, 0];
      for (const [bx, by, bz, r] of l) { const [dx, dy] = [x - bx, y - by]; const q = r * r - dx * dx - dy * dy; if (q > 0) { const h = bz + Math.sqrt(q); tief += Math.sqrt(q) * 1.6; if (h > hoch) { hoch = h; nx = dx / r; ny = dy / r; } } }
      const rand = Math.max(0, 1 - Math.hypot(x, y));
      const i = ((py + (v >> 1) * K) * K * 2 + px + (v & 1) * K) * 4;
      // Die Ballen nur leicht betonen, sonst sieht es nach Blumenkohl aus.
      d[i] = 128 + (nx * 0.55 + x * 0.6) * 110; d[i + 1] = 128 + (ny * 0.55 + y * 0.6) * 110; d[i + 2] = Math.max(0, Math.min(255, (hoch + 0.2) * 230)); d[i + 3] = Math.min(255, tief * 255 * Math.min(1, rand * 5));
    }
  }
  const t = new THREE.DataTexture(d, K * 2, K * 2);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export type Rauch = { netz: THREE.Mesh; beginne: () => void; wolke: (x: number, y: number, z: number, gr: number, alter: number, dreh: number, sorte: number, grau: number, deck: number) => void; fertig: (sonne: THREE.DirectionalLight, grund: THREE.HemisphereLight) => void; weg: () => void };
export function rauchBauen(platz: number): Rauch {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const [ort, art] = [new THREE.InstancedBufferAttribute(new Float32Array(platz * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(platz * 4), 4)];
  for (const q of [ort, art]) q.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aOrt', ort); g.setAttribute('aSorte', art);
  const bild = ballenBild();
  const s = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uBild: { value: bild }, uSonne: { value: new THREE.Vector3() }, uHell: { value: new THREE.Color() }, uDunkel: { value: new THREE.Color() } },
    vertexShader: `attribute vec4 aOrt, aSorte; varying vec2 vUv, vKern; varying vec4 vSorte; varying mat2 vDreh;
void main() { float c = cos(aSorte.y), s = sin(aSorte.y); vDreh = mat2(c, s, -s, c); vKern = position.xy; float n = floor(aSorte.z); vUv = (position.xy * .485 + .5 + vec2(mod(n, 2.), floor(n / 2.))) * .5; vSorte = aSorte;
  vec4 p = viewMatrix * vec4(aOrt.xyz, 1.); p.xy += vDreh * position.xy * aOrt.w; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D uBild; uniform vec3 uSonne, uHell, uDunkel; varying vec2 vUv, vKern; varying vec4 vSorte; varying mat2 vDreh;
void main() { vec4 t = texture2D(uBild, vUv); float alter = vSorte.x;
  float d = t.a * smoothstep(alter * .95 - .12, alter * .95 + .3, t.b * .75 + t.a * .5 - length(vKern) * .25);
  float a = d * fract(vSorte.z) * 1.02; if (a < .012) discard;
  vec2 q = vDreh * (t.rg * 2. - 1.); vec3 n = normalize(vec3(q, sqrt(max(.05, 1. - dot(q, q)))));
  float l = clamp(dot(n, uSonne) * .5 + .5, 0., 1.); l = mix(l * l, l, .3) * (.72 + .28 * t.b);
  gl_FragColor = vec4(mix(uDunkel, uHell, l) * vSorte.w, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const netz = new THREE.Mesh(g, s);
  netz.frustumCulled = false; netz.renderOrder = 3;
  let n = 0;
  const richtung = new THREE.Vector3();
  netz.onBeforeRender = (_r, _s, kamera) => { (s.uniforms['uSonne']!.value as THREE.Vector3).copy(richtung).transformDirection(kamera.matrixWorldInverse); };
  return {
    netz,
    beginne() { n = 0; },
    wolke(x, y, z, gr, alter, dreh, sorte, grau, deck) {
      if (n >= platz || gr <= 0 || deck <= 0) return;
      ort.setXYZW(n, x, y, z, gr); art.setXYZW(n++, alter, dreh, (Math.abs(Math.floor(sorte)) % 4) + Math.min(0.98, deck), grau);
    },
    fertig(sonne, grund) {
      g.instanceCount = n; netz.visible = n > 0; ort.needsUpdate = art.needsUpdate = true;
      richtung.copy(sonne.position).sub(sonne.target.position).normalize();
      // Rauch streut Licht: Auch die Schattenseite wird nie ganz dunkel.
      (s.uniforms['uDunkel']!.value as THREE.Color).copy(grund.color).multiplyScalar(grund.intensity * 0.3); (s.uniforms['uHell']!.value as THREE.Color).copy(sonne.color).multiplyScalar(sonne.intensity * 0.2).add(s.uniforms['uDunkel']!.value as THREE.Color);
    },
    weg() { g.dispose(); s.dispose(); bild.dispose(); },
  };
}
