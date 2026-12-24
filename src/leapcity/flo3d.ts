import * as THREE from 'three';
import { rng } from '../core/rng';
import { F } from './kleidung3d';

/** Dunkelbraune Augen mit Faserzeichnung, dunklem Rand und einem Lichtpunkt, der immer oben zur Seite sitzt. */
export function floAugen(iris: string) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.08, envMapIntensity: 1 });
  m.customProgramCacheKey = () => 'leap-floauge';
  m.onBeforeCompile = (s) => {
    s.uniforms['uIris'] = F(iris);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; attribute vec3 blick;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = blick;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; uniform vec3 uIris;').replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
{ vec3 a = normalize(vA); float w = acos(clamp(a.z, -1., 1.)) * 1.1; float ph = atan(a.y, a.x); vec3 weiss = mix(vec3(.84, .81, .78), vec3(.74, .52, .47), smoothstep(.55, 1.1, w)); float fa = .5 + .5 * sin(ph * 43. + sin(ph * 13.) * 2.);
  vec3 ir = uIris * (.55 + .75 * fa * smoothstep(.16, .42, w)) + uIris * vec3(1.5, 1.05, .6) * .75 * smoothstep(.34, .23, w); ir += uIris * .9 * smoothstep(.15, -.35, a.y) * smoothstep(.2, .35, w); ir *= 1. - .82 * smoothstep(.43, .525, w);
  vec3 f = mix(ir, weiss, smoothstep(.515, .555, w)); f = mix(vec3(.008), f, smoothstep(.205, .235, w)); f *= mix(.3, 1., smoothstep(.46, .06, a.y)); diffuseColor.rgb = f; }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
{ vec3 a = normalize(vA); vec3 n = normalize(vNormal); float w = acos(clamp(a.z, -1., 1.)); float hof = smoothstep(.62, .5, w);
  float gl = smoothstep(.13, .07, length((n.xy - vec2(-.22, .24)) * vec2(1., .85))) + .35 * smoothstep(.07, .03, length(n.xy - vec2(.2, -.16))); totalEmissiveRadiance += vec3(.95, .97, 1.) * gl * hof * .8; }`);
  };
  return m;
}

// --- Haar ---
/** Faserbild einer Strähne: dicht an der Wurzel, zur Spitze in einzelne Haare zerfallend. */
function faserBild(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const q = c.getContext('2d')!; const z = rng('flo-haar');
  for (let b = 0; b < 4; b++) for (let i = 0; i < 70; i++) {
    const m = b * 64 + 32; const x = m + (z.zahl() - 0.5) * 56; const e = m + (x - m) * (0.05 + z.zahl() * 0.5) + (z.zahl() - 0.5) * 7; const lang = 256 * (0.55 + z.zahl() * 0.45); const h = 105 + z.zahl() * 150;
    q.strokeStyle = `rgb(${h},${h},${h})`; q.lineWidth = 0.9 + z.zahl() * 1.6; q.beginPath(); q.moveTo(x, 0); q.bezierCurveTo(x + (z.zahl() - 0.5) * 6, lang * 0.4, e + (z.zahl() - 0.5) * 8, lang * 0.75, e, lang); q.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
/**
 * Flos Frisur aus Haarkarten: oben länger, vom Wirbel am Hinterkopf nach vorn und leicht zur Seite, mit Ponysträhnen bis über die
 * Brauen. Zuerst entstehen Leitsträhnen, dann legen sich viele Karten zu ihnen: Erst durch solche Büschel sieht Haar nach Haar
 * aus. Unter Kappe und Helm bleibt nur, was unten herausschaut.
 */
export function floHaar(farbe: string, unterHut: boolean): { geo: THREE.BufferGeometry; stoff: THREE.MeshStandardMaterial } {
  const z = rng('flo-frisur');
  const SEG = 8;
  const [RX, RY, RZ] = [0.0765, 0.0885, 0.0962]; const MITTE = new THREE.Vector3(0, 1.688 + 0.036, 0.004 - 0.012);
  const wirbel = new THREE.Vector3(-0.18, 0.72, -0.67).normalize();
  const glatt = THREE.MathUtils.smoothstep;
  type Weg = { n: THREE.Vector3[]; h: number[] };
  const [f, seit] = [new THREE.Vector3(), new THREE.Vector3()];
  /** Bis in welche Höhe über den Augen eine Strähne reichen darf, je nachdem, wo sie hängt. */
  const bis = (n: THREE.Vector3, w: number) => { const vorn = glatt(n.z, 0.42, 0.72); const schlaefe = glatt(n.z, 0.02, 0.3) * (1 - vorn); const ohr = glatt(n.z, -0.42, -0.2) * (1 - glatt(n.z, 0.02, 0.2)); return vorn * (0.021 + w * w * 0.034 + Math.sin(n.x * 9 + 0.6) * 0.004) + schlaefe * (-0.024 + w * 0.026) + ohr * (-0.001 + w * 0.012) + (1 - Math.min(1, vorn + schlaefe + ohr)) * (-0.062 + w * 0.028); };
  const laufen = (n0: THREE.Vector3, wild: number, lage: number, w: number): Weg => {
    const n = n0.clone(); const oben = glatt(n0.y, 0.25, 0.75);
    const lang = unterHut ? 0.075 : (0.052 + 0.05 * oben) * (0.8 + 0.4 * w);
    const weg: Weg = { n: [n.clone()], h: [unterHut ? lage * 0.85 : 0.001] };
    const ph = z.zahl() * 6.28;
    for (let i = 1; i <= SEG; i++) {
      const t = i / SEG;
      f.copy(n).sub(wirbel).addScaledVector(n, -n.dot(f.copy(n).sub(wirbel))).normalize();
      // Oben zur Seite gekämmt, vorn und an den Seiten fällt es
      f.x += 0.5 * glatt(n.y, 0.3, 0.8) * (unterHut ? 0.4 : 1) + 0.34 * glatt(n.z, 0.45, 0.8); f.y -= 0.55 * (1 - glatt(n.y, 0.3, 0.75));
      seit.crossVectors(n, f).normalize(); f.addScaledVector(seit, wild + Math.sin(ph + t * 4.2) * 0.3);
      f.addScaledVector(n, -f.dot(n)).normalize();
      const vor = n.clone();
      n.addScaledVector(f, (lang / SEG) / 0.088).normalize();
      // Unten angekommen: Die Strähne endet hier, der Rest wird gestaucht
      if (n.y * RY + 0.036 < bis(n, w) && n.y < vor.y) { const y0 = vor.y * RY + 0.036, y1 = n.y * RY + 0.036; const k = Math.max(0, Math.min(1, (y0 - bis(vor, w)) / Math.max(1e-5, y0 - y1))); n.lerpVectors(vor, n, k).normalize(); }
      weg.n.push(n.clone());
      const bauch = unterHut ? 0.85 + 0.15 * t : Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.5);
      weg.h.push(lage * bauch * (1 - 0.35 * t * t) + 0.0012 + Math.sin(ph * 2 + t * 5) * 0.0012 * t);
    }
    return weg;
  };
  const wurzel = (y: number, a: number) => { const q = Math.sqrt(Math.max(0, 1 - y * y)); return new THREE.Vector3(Math.sin(a) * q, y, Math.cos(a) * q); };
  /** Wo überhaupt Haare wachsen. */
  const waechst = (n: THREE.Vector3) => { const y = n.y * RY + 0.036; const v = glatt(n.z, 0.1, 0.55); return y > v * (0.064 - Math.abs(n.x) * 0.012) + (1 - v) * (n.z > -0.42 ? 0.018 : -0.042); };
  const starten = (i: number, zahl: number): THREE.Vector3 | null => {
    if (unterHut) { const a = i % 5 < 2 ? (z.zahl() - 0.5) * 1.9 : z.zahl() * Math.PI * 2; const n = wurzel(0.12 + z.zahl() * 0.2 + 0.1 * Math.max(0, Math.cos(a)), a); return n; }
    const n = wurzel(1 - ((i + z.zahl()) / zahl) * 1.75, i * 2.39996 + z.zahl() * 0.4); return waechst(n) ? n : null;
  };
  const leit: Weg[] = [];
  const LEIT = unterHut ? 120 : 210;
  for (let i = 0; i < LEIT; i++) { const n = starten(i, LEIT); if (n) leit.push(laufen(n, (z.zahl() - 0.5) * (unterHut ? 0.6 : 0.95), unterHut ? 0.0035 + z.zahl() * 0.002 + 0.0062 * glatt(n.z, 0.35, 0.75) : (0.0095 + z.zahl() * 0.0125) * (0.62 + 0.38 * glatt(n.y, 0.1, 0.7)), z.zahl())); }
  const [pos, nor, uv, tan, ton, idx]: number[][] = [[], [], [], [], [], []];
  const [n, p, vor, r, b, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const ort = (aus: THREE.Vector3, h: number, ziel: THREE.Vector3) => ziel.set(aus.x * (RX + h), aus.y * (RY + h), aus.z * (RZ + h)).add(MITTE);
  const KARTEN = unterHut ? 1300 : 2900;
  for (let i = 0; i < KARTEN; i++) {
    const n0 = starten(i, KARTEN); if (!n0) continue;
    // Eine von den beiden nächsten Leitsträhnen
    let [d1, d2, l1, l2] = [9, 9, leit[0]!, leit[0]!];
    for (const l of leit) { const d = l.n[0]!.distanceToSquared(n0); if (d < d1) { d2 = d1; l2 = l1; d1 = d; l1 = l; } else if (d < d2) { d2 = d; l2 = l; } }
    const l = z.zahl() < 0.78 ? l1 : l2;
    const lose = z.zahl() < 0.07;
    const eigen = laufen(n0, (z.zahl() - 0.5) * (lose ? 1.6 : 0.5), (unterHut ? 0.003 + 0.0062 * glatt(n0.z, 0.35, 0.75) : 0.0045) + z.zahl() * (unterHut ? 0.003 : 0.0125), z.zahl());
    const breit = (0.0021 + z.zahl() * 0.0025) * (unterHut ? 0.85 : 1); const kachel = Math.floor(z.zahl() * 4) * 0.25; const hell = 0.74 + z.zahl() * 0.46; const roll = (z.zahl() - 0.5) * 0.8; const e0 = pos.length / 3;
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG; const zu = lose ? 0 : 0.82 * glatt(t, 0.08, 0.95);
      n.lerpVectors(eigen.n[s]!, l.n[s]!, zu).normalize(); const h = eigen.h[s]! + (l.h[s]! - eigen.h[s]!) * zu * 0.85 + (lose ? 0.007 * t : 0);
      ort(n, h, p);
      if (s < SEG) { const n2 = b.lerpVectors(eigen.n[s + 1]!, l.n[s + 1]!, lose ? 0 : 0.82 * glatt((s + 1) / SEG, 0.08, 0.95)).normalize(); ort(n2, eigen.h[s + 1]! + (l.h[s + 1]! - eigen.h[s + 1]!) * zu * 0.85 + (lose ? 0.007 * t : 0), r).sub(p); if (r.lengthSq() < 1e-10) r.copy(vor); r.normalize(); vor.copy(r); } else r.copy(vor);
      b.crossVectors(r, n).normalize().applyAxisAngle(r, roll);
      const w = breit * (1 - 0.72 * t * t) * (s === 0 ? 0.7 : 1);
      for (const k of [-1, 1]) { pos.push(p.x + b.x * w * k, p.y + b.y * w * k, p.z + b.z * w * k); m.copy(n).multiplyScalar(0.85).addScaledVector(b, k * 0.4).normalize(); nor.push(m.x, m.y, m.z); uv.push(kachel + (k > 0 ? 0.245 : 0.005), 1 - t * 0.98); tan.push(r.x, r.y, r.z); ton.push(hell * (0.34 + 0.76 * glatt(h, 0, unterHut ? 0.004 : 0.012)), t); }
      if (s < SEG) idx.push(e0 + s * 2, e0 + s * 2 + 1, e0 + s * 2 + 2, e0 + s * 2 + 1, e0 + s * 2 + 3, e0 + s * 2 + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [name, w, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['faser', tan, 3], ['ton', ton, 2]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(w, k));
  geo.setIndex(idx);
  const stoff = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.58, map: faserBild(), alphaTest: 0.32, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  stoff.customProgramCacheKey = () => 'leap-flohaar';
  stoff.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 faser; attribute vec2 ton; varying vec3 vF; varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = normalMatrix * faser; vT = ton;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; varying vec2 vT;')
      // Zur Spitze hin von der Sonne gebleicht
      .replace('#include <map_fragment>', 'vec4 hb = texture2D(map, vMapUv); diffuseColor.rgb *= vT.x * (.42 + .8 * hb.r) * mix(vec3(.84, .8, .76), vec3(1.22, 1.17, 1.1), vT.y); diffuseColor.a = hb.a;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <opaque_fragment>', /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{ vec3 T = normalize(vF); vec3 H = normalize(directionalLights[0].direction + normalize(vViewPosition)); float th = dot(T, H + normal * .12); float s1 = pow(max(0., 1. - th * th), 60.); float th2 = dot(T, H - normal * .1); float s2 = pow(max(0., 1. - th2 * th2), 16.); float li = max(0., dot(normal, directionalLights[0].direction) * .7 + .3); outgoingLight += directionalLights[0].color * li * (vec3(.03) * s1 + diffuseColor.rgb * .22 * s2) * hb.r; }
#endif
#include <opaque_fragment>`);
  };
  return { geo, stoff };
}
