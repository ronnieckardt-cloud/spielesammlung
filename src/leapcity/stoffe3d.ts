import * as THREE from 'three';

/**
 * Die Oberflächen der Stadt. Fassaden, Straßen und Wasser entstehen ganz im Shader aus der Lage in Metern: keine Bilddatei,
 * ein Zeichenaufruf für alle Häuser, und jedes Fenster hat seinen eigenen Raum, sein eigenes Licht und spiegelt den Himmel.
 */
export type Uni = ReturnType<typeof uniBauen>;
export function uniBauen() {
  return {
    uZeit: { value: 0 }, uNacht: { value: 0 }, uNass: { value: 0 }, uDunkel: { value: 0 },
    uHimmelA: { value: null as THREE.Texture | null }, uHimmelB: { value: null as THREE.Texture | null }, uMisch: { value: 0 },
    uHell: { value: 1 },
    /** Sonnenschatten der ganzen Stadt, einmal je Sonnenstand gebacken. */
    uSs: { value: null as THREE.Texture | null }, uSm: { value: new THREE.Matrix4() }, uSan: { value: 0 }, uWolk: { value: 0 },
    /** Richtung zur Sonne, für Schatten in Fensternischen. */
    uSonne: { value: new THREE.Vector3(0, 1, 0) },
    /** Wo die Figur steht: Was zwischen ihr und der Kamera ist, wird durchlässig. */
    uHeld: { value: new THREE.Vector3(0, -99, 0) },
    /** Winter: wie hoch der Schnee liegt (0 bis 1), und die Stadt von oben gesehen. Wo etwas drüber ist, bleibt es trocken. */
    uSchnee: { value: 0 }, uOben: { value: null as THREE.Texture | null }, uOm: { value: new THREE.Matrix4() },
  };
}
export const HIMMEL = /* glsl */ `
uniform sampler2D uHimmelA, uHimmelB; uniform float uMisch, uNacht, uNass, uZeit, uDunkel, uHell;
vec3 himmel(vec3 r){ // Genau auf der Naht (z = 0) liefert atan auf manchen Karten Unsinn: ein Hauch daneben.
  vec2 q = vec2(atan(abs(r.z) < 1e-5 ? 1e-5 : r.z, r.x) * .1591549 + .5, asin(clamp(r.y, -.9999, .9999)) * .3183099 + .5);
  // Ohne diese Zeile zöge die Naht des Rundumbilds einen Strich durch die Scheiben.
  return min(mix(textureLod(uHimmelA, q, 0.).rgb, textureLod(uHimmelB, q, 0.).rgb, uMisch), vec3(3.)) * uHell; }
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float rausch(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float viel(vec2 p){ return rausch(p) * .55 + rausch(p * 2.7) * .3 + rausch(p * 6.1) * .15; }
float kante(float a, float b, float x, float w){ return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
`;
/**
 * Lässt die Sonne nur dort scheinen, wo kein Haus davorsteht — über die ganze Stadt, nicht nur im Umkreis der Schattenkarte.
 * Dazu ziehen Wolkenschatten über die Dächer.
 */
/** Schnee liegt, wo der Himmel hinsieht. `offen` fragt das Bild der Stadt von oben, `decke` nimmt die Neigung dazu. */
const SCHNEE = /* glsl */ `
uniform float uSchnee; uniform sampler2D uOben; uniform mat4 uOm;
float offen(){ vec3 p = (uOm * vec4(vSw, 1.)).xyz; if (any(greaterThan(abs(p - .5), vec3(.5)))) return 1.; float z = p.z - .0125; vec2 e = vec2(.7 / float(textureSize(uOben, 0).x), 0.); return (step(z, texture2D(uOben, p.xy + e.xy).r) + step(z, texture2D(uOben, p.xy - e.xy).r) + step(z, texture2D(uOben, p.xy + e.yx).r) + step(z, texture2D(uOben, p.xy - e.yx).r)) * .25; }
float decke(){ if (uSchnee < .01) return 0.; vec3 n = normalize(vSn); float r = swr(vSw.xz * 1.3 + vSw.y * .7) * .6 + swr(vSw.xz * 5.1 + vSw.y * 3.) * .4; return smoothstep(.34, .56, n.y + (r - .5) * .34) * uSchnee; }
const vec3 WEISS = vec3(.62, .67, .75);
`;
/** `selbst`: Der Werkstoff kennt den Schnee schon oder bekommt keinen, wie Leute, Räder und Wasser. */
export function mitSonne<M extends THREE.MeshStandardMaterial>(m: M, u: Uni, /** Löst sich im Punktraster auf, wenn es die Sicht auf die Figur versperrt oder der Linse näher kommt als so viele Meter. */ weicht = 0, schnee: 'liegt' | 'laub' | 'selbst' = 'selbst'): M {
  const [alt, schluessel] = [m.onBeforeCompile, m.customProgramCacheKey];
  m.customProgramCacheKey = () => `${schluessel.call(m)}|sonne${weicht ? `|weicht${weicht}` : ''}|${schnee}`;
  m.onBeforeCompile = (s, r) => {
    alt.call(m, s, r);
    Object.assign(s.uniforms, { uSs: u.uSs, uSm: u.uSm, uSan: u.uSan, uWolk: u.uWolk, uWz: u.uZeit, uHeldO: u.uHeld, uSchnee: u.uSchnee, uOben: u.uOben, uOm: u.uOm });
    if (weicht) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{ vec3 zk = uHeldO - cameraPosition, zp = vSw - cameraPosition; float t = clamp(dot(zp, zk) / max(.01, dot(zk, zk)), 0., 1.); float dicht = max(1.02 * (1. - smoothstep(${(weicht * 0.4).toFixed(2)}, ${weicht.toFixed(2)}, length(zp))), .93 * (1. - smoothstep(.4, 1.05, length(zp - zk * t))) * (1. - smoothstep(.7, .84, t)));
  if (dicht > .01 && dot(zk, zk) < 900. && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < dicht) discard; }`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 sw = vec4(transformed, 1.); vec3 sn = objectNormal;\n#ifdef USE_INSTANCING\nsw = instanceMatrix * sw; sn = mat3(instanceMatrix) * sn;\n#endif\nvSw = (modelMatrix * sw).xyz; vSn = mat3(modelMatrix) * sn; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSw; varying vec3 vSn; uniform vec3 uHeldO; uniform sampler2D uSs; uniform mat4 uSm; uniform float uSan, uWolk, uWz;
float swr(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9, 78.2)), dot(i + vec2(1,0), vec2(12.9, 78.2)), dot(i + vec2(0,1), vec2(12.9, 78.2)), dot(i + vec2(1,1), vec2(12.9, 78.2)))) * 4375.85); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float stadtSonne(){
  vec2 w = vSw.xz * .0042 + vec2(uWz * .011, uWz * .006); float c = swr(w) * .6 + swr(w * 2.3 + 7.) * .4; float wolke = 1. - uWolk * smoothstep(.46, .66, c);
  if (uSan < .5) return wolke;
  vec3 p = (uSm * vec4(vSw + normalize(vSn) * .28, 1.)).xyz; if (any(greaterThan(abs(p - .5), vec3(.5)))) return wolke;
  // Neun Nachbarn, nach Abstand gewichtet: Die Kante ist glatt und bleibt in der Bewegung ruhig, anders als mit gewürfelten Proben.
  float gr = float(textureSize(uSs, 0).x); vec2 q = p.xy * gr, f = fract(q); vec2 o = (floor(q) + .5) / gr; float z = p.z - .00042; vec3 gx = vec3(1. - f.x, 1., f.x), gy = vec3(1. - f.y, 1., f.y); float l = 0.;
  for (int b = 0; b < 3; b++) for (int a = 0; a < 3; a++) l += gx[a] * gy[b] * step(z, textureLod(uSs, o + vec2(float(a) - 1., float(b) - 1.) / gr, 0.).r);
  return wolke * l * .25; }
${SCHNEE}`).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= stadtSonne();\n#ifdef GSCHATT\ndirectLight.color *= gSchatt;\n#endif\n'));
    // Der Schnee deckt Farbe und Fugen zu, glättet die Oberfläche und schluckt, was darunter glänzt.
    if (schnee !== 'selbst') s.fragmentShader = s.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>', `float sd = decke()${schnee === 'liegt' ? ' * offen()' : ' * .8'};
if (sd > .01) { float sk = swr(vSw.xz * 2.1) * .5 + swr(vSw.xz * 7.3) * .5; diffuseColor.rgb = mix(diffuseColor.rgb, WEISS * (.9 + .14 * sk), sd); roughnessFactor = mix(roughnessFactor, .82, sd); metalnessFactor *= 1. - sd; normal = normalize(mix(normal, nonPerturbedNormal, sd * .92)); }
#include <clearcoat_normal_fragment_begin>`).replace('#include <lights_physical_fragment>', 'totalEmissiveRadiance *= 1. - sd;\n#include <lights_physical_fragment>');
  };
  return m;
}
export const einbauen = (m: THREE.MeshStandardMaterial, u: Uni, kopfV: string, rumpfV: string, kopfF: string, farbe: string, leucht: string, rau = '') => {
  // three.js erkennt gleiche Programme am Quelltext dieser Funktion — und der ist für alle Werkstoffe hier derselbe.
  m.customProgramCacheKey = () => farbe + leucht;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWelt; varying vec3 vWeltN;\n${kopfV}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wp = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvWelt = (modelMatrix * wp).xyz; vWeltN = normalize(mat3(modelMatrix) * objectNormal);\n${rumpfV}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWelt; varying vec3 vWeltN;\n#define GSCHATT\n${HIMMEL}\nfloat gRau; float gGlas; vec3 gLicht; float gHoch; float gSchatt;\n${kopfF}`)
      .replace('#include <map_fragment>', `gRau = roughness; gGlas = 0.; gLicht = vec3(0.); gHoch = 0.; gSchatt = 1.;\n${farbe}`)
      // Relief: Die Höhe aus dem Farbteil kippt die Normale, damit Fugen und Kanten Licht fangen.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 gg = sign(dt) * (dFdx(gHoch) * r1 + dFdy(gHoch) * r2); gg *= min(1., .62 * abs(dt) / max(1e-12, length(gg))); vec3 nn = abs(dt) * normal - gg; if (dot(nn, nn) > 1e-24) normal = normalize(nn); if (!(dot(normal, normal) > .5)) normal = vec3(0., 0., 1.); }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = gRau;\n${rau}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 sicht = normalize(vWelt - cameraPosition); vec3 nw = normalize(vWeltN);\n${leucht}\ntotalEmissiveRadiance += gLicht; }`);
  };
};

/** Ein Zweig mit Nadeln: links am Stamm, rechts die Spitze. */
function nadelBild(g: CanvasRenderingContext2D, r: () => number) {
  g.lineCap = 'round';
  const nadeln = (x0: number, y0: number, x1: number, y1: number, lang: number, n: number) => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.strokeStyle = '#4d3b28'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const t = i / n; const l = lang * (1 - t * 0.45) * (0.8 + r() * 0.35); const w = a + s * (0.75 + r() * 0.35 - t * 0.25);
      const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; const h = 0.62 + 0.38 * t + (r() - 0.5) * 0.3;
      g.strokeStyle = `rgb(${Math.round(128 * h)},${Math.round(172 * h)},${Math.round(96 * h)})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l); g.stroke();
    }
  };
  for (const [t, l] of [[0.12, 96], [0.27, 104], [0.42, 92], [0.57, 74], [0.71, 54], [0.84, 34]] as const) for (const s of [-1, 1]) { const x = 6 + t * 240; nadeln(x, 128, x + l * 0.68, 128 + s * l * 0.86, 21, 17); }
  nadeln(4, 128, 250, 128, 24, 34);
}
/** Kahle Zweige, die sich verästeln; auf jedem liegt ein Strich Schnee. */
function zweigBild(g: CanvasRenderingContext2D, r: () => number) {
  g.lineCap = 'round';
  const ast = (x: number, y: number, a: number, l: number, d: number) => {
    const [x1, y1] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
    const [mx, my] = [(x + x1) / 2 + (r() - 0.5) * l * 0.3, (y + y1) / 2 + (r() - 0.5) * l * 0.3];
    const h = 0.75 + r() * 0.4;
    g.strokeStyle = `rgb(${Math.round(92 * h)},${Math.round(76 * h)},${Math.round(64 * h)})`; g.lineWidth = d + 1.1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
    if (r() < 0.75) { g.strokeStyle = 'rgba(236,242,250,.95)'; g.lineWidth = Math.max(1.1, d * 0.6); g.beginPath(); g.moveTo(x, y - d * 0.5); g.quadraticCurveTo(mx, my - d * 0.5, x1, y1 - d * 0.5); g.stroke(); }
    if (d < 0.9) return;
    for (let i = 0, n = 2 + (r() < 0.6 ? 1 : 0); i < n; i++) { const t = 0.45 + r() * 0.55; ast(x + (x1 - x) * t, y + (y1 - y) * t, a + (r() - 0.5) * 1.7, l * (0.55 + r() * 0.25), d * 0.62); }
  };
  for (let i = 0; i < 6; i++) ast(128, 128, i * 1.047 + r() * 0.6, 46 + r() * 14, 3.6);
}
/** Laub: Karten mit gemalten Blättern. Die Normalen zeigen aus der Krone heraus, darum wirkt sie weich statt zackig. */
export function laubStoff(u: Uni, art: 'laub' | 'nadeln' | 'kahl' = 'laub'): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  let z = 11;
  const r = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  if (art === 'nadeln') nadelBild(g, r); else if (art === 'kahl') zweigBild(g, r); else {
  g.strokeStyle = '#4a3a28'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + r(); g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60 + 10, 128 + Math.cos(a + 0.3) * 105, 128 + Math.sin(a + 0.3) * 105); g.stroke(); }
  for (let i = 0; i < 230; i++) {
    const [a, d] = [r() * 6.28, Math.sqrt(r()) * 108];
    const k = 9 + r() * 8;
    g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 1.6);
    const h = 0.55 + 0.45 * (i / 230) + (r() - 0.5) * 0.25;
    g.fillStyle = `rgb(${Math.round((120 + r() * 40) * h)},${Math.round((165 + r() * 30) * h)},${Math.round((62 + r() * 20) * h)})`;
    g.beginPath(); g.moveTo(-k, 0); g.quadraticCurveTo(0, -k * 0.62, k, 0); g.quadraticCurveTo(0, k * 0.62, -k, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,200,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-k, 0); g.lineTo(k, 0); g.stroke();
    g.restore();
  }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.35, vertexColors: true });
  m.customProgramCacheKey = () => (art === 'kahl' ? 'webkahl' : 'weblaub');
  m.onBeforeCompile = (s) => {
    s.uniforms['uZeit'] = u.uZeit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = uZeit * 1.3 + instanceMatrix[3].x + position.x * 1.7; transformed += vec3(sin(w), sin(w * 1.7) * .4, cos(w * 1.2)) * .035; }');
    // Kahle Zweige kennen kein Gold und Rot, nur heller und dunkler.
    if (art === 'kahl') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= .55 + dot(vColor.rgb, vec3(.9));');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // Gegenlicht scheint durch die Blätter.
      .replace('#include <alphatest_fragment>', `// Dicht vor der Linse löst sich das Laub im Punktraster auf, sonst versperrt ein einziger Zweig das Bild.
{ float d = length(vViewPosition); float k = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (d < 1.6 + 2.6 * k) discard; }
#include <alphatest_fragment>`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse += directionalLights[0].color * pow(max(0., dot(normalize(vViewPosition), -directionalLights[0].direction)), 3.) * diffuseColor.rgb * .35;
#endif`);
  };
  return mitSonne(m, u, 0, art === 'laub' ? 'selbst' : 'laub');
}
/** Krone aus gekreuzten Karten auf einer lockeren Kugelschale. */
export function kroneForm(saat: number): THREE.BufferGeometry {
  let z = saat * 7919 + 13;
  const r = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  const [p, n, uv, c, idx]: number[][] = [[], [], [], [], []];
  const [a, b, m, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const ballen = Array.from({ length: 5 }, (_, i) => [Math.cos(i * 1.257 + r()) * 1, (r() - 0.35) * 1.3, Math.sin(i * 1.257 + r()) * 1, 1 + r() * 0.35] as const).concat([[0, 0.9, 0, 1.25]]);
  for (let i = 0; i < 78; i++) {
    const q = ballen[i % 6]!;
    const [t, h] = [r() * 6.283, r() * 2 - 0.8];
    const s = Math.sqrt(Math.max(0, 1 - Math.min(1, h * h)));
    v.set(Math.cos(t) * s, h, Math.sin(t) * s).normalize();
    m.set(q[0], q[1], q[2]).addScaledVector(v, q[3] * (0.62 + r() * 0.42));
    a.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    b.crossVectors(a, v).normalize(); a.crossVectors(b, v).applyAxisAngle(b, (r() - 0.5) * 1.5).normalize();
    const g = 0.72 + r() * 0.42;
    const e = p.length / 3;
    // Innen und unten dunkler: Dort kommt kein Licht hin.
    const hell = 0.42 + 0.58 * Math.min(1, Math.max(0, (m.length() - 0.5) / 1.5)) * (0.62 + 0.38 * Math.min(1, Math.max(0, m.y * 0.5 + 0.5)));
    const nn = m.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { p.push(m.x + (a.x * x + b.x * y) * g, m.y + (a.y * x + b.y * y) * g, m.z + (a.z * x + b.z * y) * g); n.push(nn.x, nn.y, nn.z); uv.push(x / 2 + 0.5, y / 2 + 0.5); c.push(hell, hell, hell * 0.95); }
    idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
  return g;
}
