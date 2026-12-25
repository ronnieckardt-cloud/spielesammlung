import * as THREE from 'three';
import type { Uni } from './stoffe3d';
import { BUDENORTE, DINGE } from './dinge';

/** Staub- und Lichtringe am Boden, dazu Rauch aus Kaminen und Dampf vom Rost. Alles Verläufe im Shader, keine Bilddateien. */
const RINGE = 6;
const [JE, QUELLEN] = [7, 14];
export function wirkungBauen(szene: THREE.Scene, u: Uni) {
  const gruppe = new THREE.Group(); szene.add(gruppe);
  const flach = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ringe = Array.from({ length: RINGE }, () => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uF: { value: new THREE.Color() }, uT: { value: 0 }, uK: { value: 1 }, uGlut: { value: 0 } },
      vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 q; uniform vec3 uF; uniform float uT, uK, uGlut;
        void main(){ float r = length(q), a = atan(q.y, q.x); float e = .28 + .66 * (1. - pow(1. - uT, 3.));
        float zacken = .5 + .5 * sin(a * 13. + sin(a * 5.) * 2.); float b = mix(.2 + .05 * zacken, .045, uGlut) * (1. - .5 * uT);
        float d = smoothstep(b, 0., abs(r - e)) * smoothstep(1., .9, r) * (1. - uT) * uK; d *= mix(.5 + .3 * zacken, 1., uGlut); if (d < .004) discard; gl_FragColor = vec4(uF, d);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    const n = new THREE.Mesh(flach, m); n.visible = false; n.renderOrder = 6; gruppe.add(n); return { n, m, alter: 9, dauer: 1 };
  });
  let nr = 0;
  /** `glut`: ein schmaler Lichtreif statt einer Staubwolke. */
  const ring = (x: number, y: number, z: number, gross: number, farbe: string, k: { glut?: boolean; kraft?: number; dauer?: number } = {}) => {
    const r = ringe[nr]!; nr = (nr + 1) % RINGE; r.alter = 0; r.dauer = k.dauer ?? 0.5; r.n.position.set(x, y + 0.05, z); r.n.scale.setScalar(gross); r.n.rotation.y = nr * 1.7;
    r.m.uniforms['uF']!.value.set(farbe).multiplyScalar(k.glut ? 2.2 : 0.85); r.m.uniforms['uGlut']!.value = k.glut ? 1 : 0; r.m.uniforms['uK']!.value = k.kraft ?? 0.8;
    r.m.blending = k.glut ? THREE.AdditiveBlending : THREE.NormalBlending;
  };

  // --- Rauch und Dampf: Schwaden, deren Lage nur an der Uhr hängt ---
  const orte = [
    ...BUDENORTE.filter((b) => b.art === 'wurst').map((b) => ({ x: b.x, y: NaN, z: b.z, rost: true })),
    ...DINGE.filter((d) => d.art === 'kamin' && d.nr % 3 === 0).map((d) => ({ x: d.x, y: d.y1, z: d.z, rost: false })),
  ];
  const g = new THREE.InstancedBufferGeometry(); g.index = new THREE.PlaneGeometry(1, 1).index; for (const n of ['position', 'uv'] as const) g.setAttribute(n, new THREE.PlaneGeometry(1, 1).attributes[n]!);
  const quelle = new THREE.InstancedBufferAttribute(new Float32Array(JE * QUELLEN * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const eigen = new THREE.InstancedBufferAttribute(new Float32Array(JE * QUELLEN * 2), 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aQ', quelle); g.setAttribute('aE', eigen); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uZeit: u.uZeit, uNacht: u.uNacht },
    vertexShader: `attribute vec4 aQ; attribute vec2 aE; varying vec2 q; varying float vD, vR; uniform float uZeit;
      void main(){ q = uv * 2. - 1.; float t = fract(uZeit * mix(.13, .3, aQ.w) + aE.x); vR = aQ.w; float h = mix(5.2, 1.9, aQ.w);
      vec3 p = aQ.xyz + vec3(t * t * h * .5 + sin(uZeit * .7 + aE.y * 6. + t * 4.) * .16 * t, t * h, t * t * h * .22 + cos(uZeit * .6 + aE.y * 9.) * .12 * t);
      float s = mix(.34, .26, aQ.w) + t * mix(1.7, .75, aQ.w); vec4 v = viewMatrix * vec4(p, 1.); float w = aE.y * 6. + uZeit * .25; v.xy += mat2(cos(w), -sin(w), sin(w), cos(w)) * position.xy * s;
      vD = smoothstep(0., .16, t) * pow(1. - t, 1.5) * smoothstep(1.6, 3.5, -v.z); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 q; varying float vD, vR; uniform float uNacht;
      void main(){ float r = dot(q, q); float d = exp(-r * 2.4) * smoothstep(1., .6, r) * vD * mix(.62, .8, vR); if (d < .004) discard;
      gl_FragColor = vec4(mix(vec3(1., .98, .95), vec3(.17, .19, .27), uNacht) + vR * uNacht * vec3(.2, .13, .06), d);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const rauch = new THREE.Mesh(g, m); rauch.frustumCulled = false; rauch.renderOrder = 7; gruppe.add(rauch);
  let seit = 9;
  return {
    ring,
    stellen(k: { x: number; z: number }, boden: (x: number, z: number) => number, drin: boolean, stufe: number, dt: number) {
      for (const r of ringe) { r.alter += dt; const t = r.alter / r.dauer; r.n.visible = t < 1; r.m.uniforms['uT']!.value = Math.min(1, t); }
      rauch.visible = !drin && stufe > 0; seit += dt;
      if (!rauch.visible || seit < 0.7) return;
      seit = 0;
      const nah = orte.map((o) => ({ o, d: Math.hypot(o.x - k.x, o.z - k.z) })).filter((q) => q.d < (q.o.rost ? 60 : 130)).sort((a, b) => a.d - b.d).slice(0, stufe > 1 ? QUELLEN : 6);
      nah.forEach(({ o }, i) => { const y = o.rost ? boden(o.x, o.z) + 1.25 : o.y; for (let j = 0; j < JE; j++) { quelle.setXYZW(i * JE + j, o.x + (o.rost ? (j - 3) * 0.12 : 0), y, o.z, o.rost ? 1 : 0); eigen.setXY(i * JE + j, j / JE + ((o.x * 7.3) % 1), ((j * 0.618) % 1)); } });
      g.instanceCount = nah.length * JE; quelle.needsUpdate = true; eigen.needsUpdate = true;
    },
  };
}
