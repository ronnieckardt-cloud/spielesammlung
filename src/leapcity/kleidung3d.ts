import * as THREE from 'three';
import { rng } from '../core/rng';
import { mitSonne, type Uni } from './stoffe3d';

/**
 * Oberflächen für Menschen: Haut, Baumwolle, Denim, Schuh, Haar. Gemalt wird in Ruhehaltung (`vR`), darum wandert kein
 * Muster, wenn sich der Körper bewegt. `ecke` ist die Verschattung in Achseln, Falten und unter dem Kinn.
 */
const KOPF = /* glsl */ `
varying vec3 vR; varying float vE;
float hh(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float hn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hh(i), hh(i+vec3(1,0,0)), f.x), mix(hh(i+vec3(0,1,0)), hh(i+vec3(1,1,0)), f.x), f.y), mix(mix(hh(i+vec3(0,0,1)), hh(i+vec3(1,0,1)), f.x), mix(hh(i+vec3(0,1,1)), hh(i+vec3(1,1,1)), f.x), f.y), f.z); }
float gH, gRau; float fein(float f){ return 1. - smoothstep(.25, .8, fwidth(f)); } float strich(float d, float b){ float w = fwidth(d) + 1e-6; return 1. - smoothstep(b, b + w * 1.5, abs(d)); }
float armU(vec3 p){ return (abs(p.x) - .178) * .70711 - (p.y - 1.45) * .70711; } float armM(vec3 p){ return -(abs(p.x) - .178) * .70711 - (p.y - 1.45) * .70711; }
`;
export function bauen(schluessel: string, u: Uni | null, eig: THREE.MeshStandardMaterialParameters, zusatz: Record<string, { value: unknown }>, kopf: string, farbe: string, rand: string, vertex = ''): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: 0.55, ...eig });
  m.customProgramCacheKey = () => `leap-${schluessel}-${rand.length}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, zusatz);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float ecke; varying vec3 vR; varying float vE; ${vertex ? 'uniform float uBlink;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvR = position; vE = ecke; ${vertex}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${KOPF}${kopf}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat nah = 1. - smoothstep(3., 9., length(vViewPosition)); gH = 0.; gRau = roughness; vec3 fg = diffuseColor.rgb;\n{ ${farbe} }\ndiffuseColor.rgb = fg;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRau;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 gg = sign(dt) * (dFdx(gH) * r1 + dFdy(gH) * r2); normal = normalize(abs(dt) * normal - gg); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float kante = 1. - max(0., dot(normalize(vViewPosition), normal)); ${rand} }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vE; reflectedLight.indirectSpecular *= vE * vE; reflectedLight.directDiffuse *= mix(1., vE, .35);');
  };
  return u ? mitSonne(m, u) : m;
}
export const F = (f: string) => ({ value: new THREE.Color(f) });

/** Haut mit Gesicht: Lippen, Brauen, Wimpern, Röte. Schatten kippen ins Rötliche, weil Licht durch Haut scheint. */
export function hautStoff(u: Uni | null, haut: string, haar: string, o: { socke?: string; bart?: number; sprossen?: number; laecheln?: number; frau?: boolean; alter?: number } = {}) {
  const blink = { value: 0 };
  const m = bauen('haut', u, { color: haut, roughness: 0.5 }, { uHaar: F(haar), uSocke: F(o.socke ?? '#000000'), uHatS: { value: o.socke ? 1 : 0 }, laech: { value: o.laecheln ?? 1.2 }, uBart: { value: o.bart ?? 0 }, uSpr: { value: o.sprossen ?? 0 }, uFrau: { value: o.frau ? 1 : 0 }, uAlt: { value: o.alter ?? 0 }, uBlink: blink },
    'uniform vec3 uHaar, uSocke; uniform float uHatS, laech, uBart, uSpr, uFrau, uAlt;', /* glsl */ `
  vec3 p = vR - vec3(0., 1.688, .004); float x = abs(p.x); float vorn = smoothstep(.03, .06, p.z);
  float fein = hn(vR * 900.) ; float grob = hn(vR * 95.);
  fg *= .93 + .1 * grob; vec3 rot = fg * vec3(1.12, .74, .68);
  float ro = .75 * exp(-(pow((x - .038) / .017, 2.) + pow((p.y + .034) / .017, 2.))) * vorn + .55 * exp(-(x*x / .00012 + pow((p.y + .034) / .011, 2.))) * vorn + .55 * smoothstep(.072, .08, x) * step(-.05, p.y) * step(p.y, .04) + .25 * exp(-pow((p.y + .103) / .012, 2.) - x*x/.0004) * vorn;
  fg = mix(fg, rot, clamp(ro, 0., 1.));
  // Hand: Knöchel und Nägel leicht rötlicher
  if (p.y < -.24) { fg = mix(fg, rot, .35 * smoothstep(.45, .6, hn(vR * 60.))); }
  if (vorn > 0. && p.y > -.13) {
    // Lippen
    float my = p.y + .067 - x*x*laech; float ende = smoothstep(.027, .012, x); float li = smoothstep(1.15, .82, abs(my + .0007) / (.0088 * (.3 + .7 * ende))) * smoothstep(.0275, .023, x) * step(.07, p.z);
    vec3 lippe = fg * mix(vec3(.93, .6, .56), vec3(.9, .42, .42), uFrau); fg = mix(fg, lippe, li * .85); gRau = mix(gRau, .33, li); gH += li * sin(p.x * 3200.) * .000018 * nah;
    fg *= 1. - .72 * smoothstep(.0016, .0002, abs(my - .0004)) * smoothstep(.0275, .02, x);
    // Augen: Lidstrich, Wimpern, Lidschatten
    vec2 e = vec2(x - .0315, p.y); float ue = clamp(1. - pow(e.x / .0152, 2.), 0., 1.); float n0 = e.x * .07; float ob = e.y - n0 - .0052 * ue, un = -(e.y - n0) - .0044 * ue; float beim = smoothstep(.0172, .0135, abs(e.x));
    fg = mix(fg, vec3(.045, .028, .022), beim * smoothstep(.0021 + .0012 * uFrau, .0004, abs(ob - .0007)) * .92); fg = mix(fg, fg * vec3(.5, .33, .3), beim * smoothstep(.0014, .0002, abs(un - .0002)) * .75);
    float hof = exp(-(e.x*e.x / .00026 + pow((p.y + .002) / .0115, 2.))); fg *= 1. - vec3(.13, .24, .22) * hof;
    // Brauen aus einzelnen Härchen
    float bx = (x - .0125) / .036; float by = p.y - (.0205 + .0062 * sin(clamp(bx, 0., 1.) * 2.4) - .004 * bx); float dicke = mix(.0043, .0014, smoothstep(.25, 1., bx)) * (1. - uFrau * .35) * smoothstep(-.04, .08, bx) * smoothstep(1.06, .92, bx);
    float haer = hn(vec3((x * .8 + p.y * 1.7) * 900., (p.y - x * .5) * 190., 3.)); fg = mix(fg, uHaar * .7 * mix(vec3(1.), vec3(1.6), uAlt), smoothstep(1.1, .55, abs(by) / max(dicke, 1e-4)) * smoothstep(.28, .5, haer) * step(0., dicke - .0005) * .92);
    // Sommersprossen
    float sp = smoothstep(.76, .84, hn(vec3(p.xy * 420., 1.))) * exp(-(x*x / .0022 + pow((p.y + .018) / .02, 2.))); fg = mix(fg, fg * vec3(.72, .52, .42), sp * uSpr);
  }
  // Bartschatten
  float ba = smoothstep(-.03, -.052, p.y + .25 * max(0., x - .05)) * smoothstep(-.02, .02, p.z) * step(-.16, p.y) * smoothstep(.003, .009, abs(p.y + .067)) ; fg = mix(fg, fg * .55 + uHaar * .22, ba * uBart * (.55 + .45 * hn(vR * 1500.)));
  // Kopfhaut unter dem Haar
  float an = smoothstep(.0, .012, p.y - (.066 - x * .25)) + smoothstep(.012, -.004, p.z) * smoothstep(-.05, -.03, p.y) * step(x, .0735); fg = mix(fg, uHaar * .6, clamp(an, 0., 1.) * .8 * step(-.06, p.y));
  // Bein: rötliche Knie; Socke mit Rippen
  if (vR.y < .9) { fg = mix(fg, rot, .3 * exp(-pow((vR.y - .505) / .035, 2.)) * step(0., vR.z)); float so = step(vR.y, .23) * uHatS; float rw = atan(x - .092, vR.z + .01); fg = mix(fg, uSocke * (.86 + .14 * sin(rw * 44.)), so); gH += so * sin(rw * 44.) * .0007 * max(nah, .2); gRau = mix(gRau, .95, so); }
  fg *= mix(vec3(.5, .24, .19), vec3(1.), pow(vE, .85));
  gH += (fein - .5) * .00006 * nah + (hn(vR * 260.) - .5) * .0001 * nah + uAlt * (hn(vec3(p.x * 60., p.y * 420., p.z * 60.)) - .5) * .0011 * nah;`,
    'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .42, .28) * pow(kante, 2.5) * .22;',
    /* glsl */ `if (uBlink > .001) { vec3 mi = vec3(sign(position.x) * .0315, 1.688, .0775); vec3 q = position - mi; float di = length(q); float gw = (1. - smoothstep(.0165, .0215, di)) * smoothstep(-.002, .002, q.y - q.x * sign(position.x) * .07 - .002) * smoothstep(.0145, .0075, q.y) * step(.0, q.z); float an = uBlink * gw * .66; transformed = mi + vec3(q.x, q.y * cos(an) - q.z * sin(an), q.y * sin(an) + q.z * cos(an)); }`);
  return { m, blink };
}
/** Augapfel mit Iris, dunklem Rand, Pupille und dem Schatten des Oberlids. */
export function augenStoff(iris: string) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.06, envMapIntensity: 1.1 });
  m.customProgramCacheKey = () => 'leap-auge';
  m.onBeforeCompile = (s) => {
    s.uniforms['uIris'] = F(iris);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; attribute vec3 blick;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = blick;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; uniform vec3 uIris;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 a = normalize(vA); float w = acos(clamp(a.z, -1., 1.)); float ph = atan(a.y, a.x); vec3 weiss = mix(vec3(.86,.83,.79), vec3(.75,.5,.45), smoothstep(.45, 1.05, w)); float fa = .5 + .5 * sin(ph * 37. + sin(ph * 11.) * 2.); vec3 ir = uIris * (.65 + .7 * fa * smoothstep(.12, .4, w)) + uIris * .7 * smoothstep(.27, .2, w); ir *= 1. - .75 * smoothstep(.4, .475, w); vec3 f = mix(ir, weiss, smoothstep(.465, .5, w)); f = mix(vec3(.01), f, smoothstep(.17, .2, w)); f *= mix(.38, 1., smoothstep(.42, .1, a.y)); diffuseColor.rgb = f; }`);
  };
  return m;
}
/** Aufdrucke für Brust und Rücken, gemalt: links vorn, rechts hinten. */
const DRUCKE = new Map<string, THREE.CanvasTexture>();
function druckBild(was: string): THREE.CanvasTexture {
  let t = DRUCKE.get(was);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d')!;
  const N = 512;
  const wort = (w: string, x: number, y: number, gr: number, dreh = 0, zug = 1) => { g.save(); g.translate(x, y); g.rotate(dreh); g.scale(1, zug); g.font = `900 italic ${gr}px "Arial Black", Impact, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.fillText(w, 0, 0); g.restore(); };
  const spray = (n: number, x: number, y: number, b: number, h: number) => { const z = rng(`spray-${was}`); for (let i = 0; i < n; i++) { g.globalAlpha = z.zahl() * 0.8; const r = z.zahl() * z.zahl() * 7; g.beginPath(); g.arc(x + (z.zahl() - 0.5) * b, y + (z.zahl() - 0.5) * h, r, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const blatt = (x: number, y: number, r: number) => { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, r * 0.95); g.quadraticCurveTo(-r * 0.05, r * 0.3, -r * 0.12, r * 0.12); g.quadraticCurveTo(-r * 0.7, 0, -r * 0.98, -r * 0.42); g.quadraticCurveTo(-r * 0.6, -r * 0.95, -r * 0.08, -r * 0.72); g.lineTo(0, -r * 0.28); g.lineTo(r * 0.08, -r * 0.72); g.quadraticCurveTo(r * 0.6, -r * 0.95, r * 0.98, -r * 0.42); g.quadraticCurveTo(r * 0.7, 0, r * 0.12, r * 0.12); g.quadraticCurveTo(r * 0.05, r * 0.3, r * 0.05, r * 0.95); g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = r * 0.022; for (let i = -7; i <= 7; i++) if (i) { g.beginPath(); g.moveTo(0, r * 0.1); g.quadraticCurveTo(i * r * 0.05, -r * 0.2, i * r * 0.12, -r * (0.78 - Math.abs(i) * 0.035)); g.stroke(); } g.restore(); };
  const stern = (x: number, y: number, r: number, s = 5) => { g.beginPath(); for (let i = 0; i < s * 2; i++) { const a = (i / (s * 2)) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  const zackig = (x: number, y: number, r: number) => { g.beginPath(); for (const [i, [a, b]] of ([[0.16, -1], [-0.5, 0.12], [-0.06, 0.12], [-0.24, 1], [0.52, -0.22], [0.06, -0.22], [0.42, -1]] as const).entries()) (i ? g.lineTo : g.moveTo).call(g, x + a * r, y + b * r); g.closePath(); g.fill(); };
  const dach = (y: number, gr: number, x0: number) => { const z = rng('skyline'); g.beginPath(); g.moveTo(x0 + 30, y); let x = x0 + 30; const turm = [3, 6]; for (let i = 0; i < 9; i++) { const b = 50; const h = (0.4 + z.zahl() * 0.35) * gr; if (turm.includes(i)) { g.lineTo(x + 10, y - gr * 0.8); g.lineTo(x + 25, y - gr * (i === 3 ? 1.55 : 1.25)); g.lineTo(x + 40, y - gr * 0.8); g.lineTo(x + b, y); } else { g.lineTo(x, y - h); g.lineTo(x + b / 2, y - h - gr * 0.32); g.lineTo(x + b, y - h); } x += b; } g.lineTo(x, y); g.closePath(); g.fill(); g.fillRect(x0 + 30, y + 14, 450, 8); };
  // Weiß heißt Zweitfarbe, Rot mischt einen dunkleren Ton dazu.
  g.fillStyle = g.strokeStyle = '#fff';
  for (const [x, hinten] of [[N / 2, false], [N * 1.5, true]] as const) {
    const y = hinten ? 215 : 205;
    if (was === 'leap') { if (hinten) { wort('LEAP', x, 170, 190, -0.06, 1.15); wort('WEIMAR', x, 320, 74, -0.06); spray(60, x, 240, 420, 260); } else { wort('LEAP', x, y, 118, -0.06, 1.1); g.fillRect(x - 120, y + 74, 240, 9); } }
    if (was === 'flo') { g.lineWidth = 26; g.save(); g.translate(x, y + 8); g.rotate(-0.12); g.font = `900 italic ${hinten ? 270 : 210}px "Arial Black", Impact, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeText('FLO', 0, 0); g.fillStyle = '#f00'; g.fillText('FLO', 0, 0); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const q = -150 + i * 78; g.fillRect(q, 70, 9, 40 + ((i * 37) % 60)); g.beginPath(); g.arc(q + 4.5, 112 + ((i * 37) % 60), 8, 0, 7); g.fill(); } g.restore(); spray(120, x, y, 470, 330); }
    if (was === 'zahl') { wort('99', x, y + 10, hinten ? 320 : 170, 0, 1.12); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) g.fillRect(x - 230, y - 118 + i * 30, 460, 4); g.globalCompositeOperation = 'source-over'; if (hinten) wort('FLO', x, 70, 70); }
    if (was === 'blitz') { zackig(x, y + 10, hinten ? 190 : 118); if (hinten) wort('VOLL GELADEN', x, 455, 46); }
    if (was === 'ginkgo') { blatt(x, y, hinten ? 175 : 100); if (hinten) wort('WEIMAR', x, 440, 78); }
    if (was === 'skyline') { dach(hinten ? 300 : 260, hinten ? 150 : 100, x - 256); if (hinten) wort('WEIMAR', x, 385, 92); }
    if (was === 'welle') for (let k = 0; k < 4; k++) { g.lineWidth = 22 - k * 3; g.beginPath(); for (let i = 0; i <= 60; i++) { const q = x - 200 + (i / 60) * 400; const w = y - 40 + k * 42 + Math.sin(i * 0.32 + k * 0.9) * 22; (i ? g.lineTo : g.moveTo).call(g, q, w); } g.stroke(); }
    if (was === 'flamme') { const z = rng('flamme'); for (let i = 0; i < 9; i++) { const q = x - 220 + i * 55; const h = 130 + z.zahl() * 200; g.beginPath(); g.moveTo(q - 34, 512); g.bezierCurveTo(q - 40, 512 - h * 0.5, q + 24, 512 - h * 0.55, q - 6 + z.zahl() * 26, 512 - h); g.bezierCurveTo(q + 50, 512 - h * 0.45, q + 22, 512 - h * 0.2, q + 36, 512); g.fill(); } wort('LEAP', x, 150, hinten ? 150 : 96, -0.05); }
    if (was === 'stern') { stern(x, y, hinten ? 130 : 78); const z = rng('sterne'); for (let i = 0; i < 26; i++) { g.globalAlpha = 0.5 + z.zahl() * 0.5; stern(x + (z.zahl() - 0.5) * 460, 40 + z.zahl() * 430, 6 + z.zahl() * 17, 4); } g.globalAlpha = 1; }
    if (was === 'farben') {
      // Zwei Winkel, aus denen bunte Farbe herunterläuft; dazu der Schriftzug.
      const z = rng('farben'); const bunt = ['#e8442e', '#f59a23', '#f7d23e', '#43b05c', '#3a8fd8', '#8a55c9', '#ef6aa5']; const gr = hinten ? 1.45 : 1;
      g.lineCap = 'round'; const n = 13;
      for (let i = 0; i < n; i++) { const t0 = i / (n - 1) - 0.5; const q = x + t0 * 250 * gr; const o = y - 62 * gr + Math.abs(t0) * 150 * gr; const l = (46 + z.zahl() * 82) * gr; g.strokeStyle = g.fillStyle = bunt[Math.floor((i / n) * bunt.length)]!; g.lineWidth = 11 * gr; g.beginPath(); g.moveTo(q, o); g.lineTo(q, o + l); g.stroke(); g.beginPath(); g.arc(q, o + l, 8.5 * gr, 0, 7); g.fill(); }
      g.strokeStyle = g.fillStyle = '#fff'; g.lineJoin = 'miter'; g.lineCap = 'butt'; g.lineWidth = 17 * gr; g.beginPath(); g.moveTo(x - 135 * gr, y + 14 * gr); g.lineTo(x, y - 68 * gr); g.lineTo(x + 135 * gr, y + 14 * gr); g.stroke();
      wort('LEAP', x, y + (hinten ? 205 : 128), 62 * gr, 0, 1.05);
    }
    if (was === 'herz') { g.beginPath(); g.moveTo(x, y + 90); g.bezierCurveTo(x - 190, y - 20, x - 80, y - 150, x, y - 50); g.bezierCurveTo(x + 80, y - 150, x + 190, y - 20, x, y + 90); g.fill(); }
  }
  t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.premultiplyAlpha = false;
  DRUCKE.set(was, t);
  return t;
}
let leer: THREE.DataTexture | null = null;
/** Baumwolle und andere Oberteile. Art: 0 Hoodie, 1 Jacke, 2 Mantel, 3 Shirt, 4 Hemd, 5 Kleid, 6 Tanktop, 7 Longsleeve, 8 Radtrikot, 9 Downhill-Jersey. */
export function oberStoff(u: Uni | null, farbe: string, zweite: string, art = 0, o: { druck?: string; muster?: number } = {}) {
  leer ??= new THREE.DataTexture(new Uint8Array(4), 1, 1); leer.needsUpdate = true;
  return bauen('ober', u, { color: farbe, roughness: art === 1 ? 0.62 : art >= 8 ? 0.7 : 0.93 }, { uZwei: F(zweite), uArt: { value: art }, uMu: { value: o.muster ?? 0 }, uDr: { value: o.druck ? druckBild(o.druck) : leer }, uHatD: { value: o.druck === 'farben' ? 2 : o.druck ? 1 : 0 } }, 'uniform vec3 uZwei; uniform float uArt, uMu, uHatD; uniform sampler2D uDr;', /* glsl */ `
  vec3 p = vR; float x = abs(p.x); float u = armU(p), m = armM(p); bool arm = u > .02 && x > .17; float saum = uArt < .5 ? .875 : .88;
  float dicht = uArt > 7.5 ? .45 : 1.;
  float web = mix(.5, hn(p * 1350.) * .55 + hn(p * 640.) * .45, fein((p.x + p.y + p.z) * 900.)); fg *= 1. + (web - .5) * .2 * nah * dicht; gH += (web - .5) * .0009 * nah * dicht; fg *= .93 + .14 * hn(p * 34.);
  // Muster über den ganzen Stoff
  if (uMu > .5 && uMu < 1.5) { float r = arm ? u * 17. : p.y * 17.; fg = mix(fg, uZwei, smoothstep(.47, .5, fract(r)) * smoothstep(1., .97, fract(r))); }
  else if (uMu > 1.5 && uMu < 2.5) { vec3 c = p - vec3(.02, 1.2, 0.); float w = atan(c.y, c.x) + length(c.xy) * 13. + (hn(p * 13.) - .5) * 1.8; float s = .5 + .5 * sin(w * 4.); s = smoothstep(.25, .75, s + (hn(p * 38.) - .5) * .5); vec3 dritt = mix(fg, uZwei, .5) * vec3(1.25, .8, 1.2); fg = mix(fg, mix(uZwei, dritt, smoothstep(.3, .7, hn(p * 7. + 4.))), s * .9); }
  else if (uMu > 2.5 && uMu < 3.5) { if (arm && u > .06) { float a2 = atan(m, p.z + .008) * 1.273; float f = mod(floor(u * 24.) + floor(a2 * 2.), 2.); fg = mix(fg, uZwei, uArt > .5 && uArt < 1.5 ? 1. : f); } }
  else if (uMu > 3.5 && uMu < 4.5) { float c1 = hn(p * vec3(17., 23., 17.)) * .7 + hn(p * 47.) * .3, c2 = hn(p * vec3(19., 26., 19.) + 9.) * .7 + hn(p * 51. + 3.) * .3; fg = mix(fg, uZwei, smoothstep(.52, .535, c1)); fg = mix(fg, mix(fg, vec3(.62, .55, .38), .8), smoothstep(.6, .615, c2)); }
  else if (uMu > 4.5 && uMu < 5.5) { float t = arm ? step(.0, p.x) : step(1.27 + x * .25, p.y); fg = mix(fg, uZwei, t); fg *= 1. - .3 * strich(arm ? 1. : p.y - 1.27 - x * .25, .001); }
  else if (uMu > 6.5 && uMu < 7.5) { float r = arm ? u - .12 : 1.33 - p.y - abs(fract(p.x * 9.) - .5) * .05; float b = arm ? step(abs(u - .3), .05) : step(0., r) * step(r, .045) + step(.062, r) * step(r, .074); fg = mix(fg, uZwei, b); }
  // Aufdruck: vorn auf der Brust, hinten über die Schulterblätter
  if (uHatD > .5 && !arm) { float vo = step(.0, p.z); vec2 q = vo > .5 ? vec2(p.x / .235 + .5, (p.y - 1.075) / .3) : vec2(-p.x / .29 + .5, (p.y - 1.03) / .34); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { vec4 d = texture2D(uDr, vec2((q.x + (1. - vo)) * .5, q.y)); float ab = smoothstep(.12, .4, hn(p * 240.)) * .25 + .75; vec3 df = uHatD > 1.5 ? pow(d.rgb, vec3(2.2)) * .72 : mix(uZwei * .42 + vec3(.02), uZwei, step(.5, d.g)); fg = mix(fg, df, d.a * ab); gRau = mix(gRau, .62, d.a); gH += d.a * .0006; } }
  // Zip-Hoodie: meliert, mit einer glatten Bahn über Schulter und Ärmel und zwei hellen Streifen darin
  if (uMu > 7.5) {
    float mel = hn(vec3(p.x * 760., p.y * 210., p.z * 760.)) * .62 + hn(vec3(p.x * 260., p.y * 90., p.z * 260.)) * .38; fg *= mix(1., .82 + .36 * smoothstep(.2, .8, mel), max(nah, .35));
    float q = arm ? atan(p.z + .008, -m) * .056 : p.z + .01; float geht = arm ? step(u, .487) : step(1.4, p.y) * step(.075, x);
    float bahn = smoothstep(.0008, -.0008, abs(q) - .046) * geht; fg = mix(fg, uZwei * .5 * (.94 + .1 * hn(p * 60.)), bahn); gRau = mix(gRau, .7, bahn); fg *= 1. - .3 * strich(abs(q) - .046, .0008) * geht;
    float str2 = smoothstep(.0006, -.0006, abs(abs(q) - .0165) - .0052) * geht; fg = mix(fg, uZwei, str2); gH += str2 * .0005;
    if (!arm && p.z > .02) { float zi = step(x, .0046); fg = mix(fg, vec3(.2, .205, .215) * (.7 + .7 * step(.5, fract(p.y * 260.))), zi); gRau = mix(gRau, .4, zi); fg *= 1. - .34 * strich(x - .0125, .0009); gH -= smoothstep(.0125, .009, x) * .0012;
      vec2 e2 = vec2(p.x - .072, p.y - 1.315); float em = step(abs(e2.y + abs(e2.x) * .8 - .006), .0032) * step(abs(e2.x), .017) + step(abs(e2.y + abs(e2.x) * .8 + .006), .0027) * step(abs(e2.x), .0105); fg = mix(fg, uZwei, clamp(em, 0., 1.)); }
  }
  float bund = 0.; float rip = 0.;
  if (uArt < 1.5) { float win = arm ? atan(m, p.z + .008) * 24. : atan(p.x, p.z) * 62.; float lage = arm ? u - .487 : saum + .054 - p.y; bund = smoothstep(-.001, .001, lage); rip = sin(win * 2.); gH += bund * rip * .0011 * max(nah, .25); if (uArt > .5) fg = mix(fg, uZwei * .85, bund); fg *= mix(1., .86 + .09 * rip, bund); float naht = strich(lage, .0011); fg *= 1. - .42 * naht; gH -= naht * .0011; }
  // Rippkragen am Shirt
  if (((uArt > 2.5 && uArt < 3.5) || (uArt > 6.5 && uArt < 7.5)) && !arm && p.y > 1.38) { vec3 ab2 = vec3(0., .1755, -.03), a2 = p - vec3(0., 1.4745 - .046 * smoothstep(.055, .2, x), .03); float t2 = clamp(dot(a2, ab2) / dot(ab2, ab2), 0., 1.); float h2 = length(a2 - ab2 * t2) - (.0525 + .016 * t2); float kr = 1. - smoothstep(.0128, .0136, h2); gH += kr * sin(atan(p.x, p.z + .01) * 130.) * .0005 * max(nah, .2); fg *= mix(1., .93, kr); fg *= 1. - .4 * strich(h2 - .0142, .0009); }
  // Armloch, Schulternaht, Seitennaht: eine Rille und daneben die Steppung
  float al = u + .012 + m * .35; float gn = max(strich(al, .0008) * step(.12, x), arm ? strich(p.z + .008, .0007) * step(m, 0.) * step(u, .49) : strich(p.z + .004, .0007) * step(p.y, 1.27) * step(.1, x)); gn *= step(uArt, 4.5) + step(6.5, uArt); fg *= 1. - .4 * gn; gH -= gn * .0013; float st = strich(al - .0045, .0005) * step(.12, x) * step(.4, fract(p.y * 190.)); fg = mix(fg, fg * 1.25, st * nah * .6);
  if (uArt < .5) {
    // Bauchtasche mit Steppnaht
    float h = clamp((p.y - .955) / .17, 0., 1.); float halb = .132 - smoothstep(.35, 1., h) * .05; float ka = max(x - halb, max(.952 - p.y, p.y - 1.128)); if (p.z > .05) { fg *= 1. - .34 * strich(ka, .001); fg = mix(fg, fg * 1.22, strich(ka + .005, .0005) * step(.4, fract((p.x + p.y) * 210.)) * nah * .7); }
    // Kapuze innen
    fg = mix(fg, uZwei * .82, step(1.47, p.y) * smoothstep(.0, .003, .072 - length(vec2(p.x / 1.12, p.z + .018))) );
  } else if (uArt < 2.5) {
    // Reißverschluss oder Knopfreihe, Taschen, Futter am Kragen
    if (p.z > .0) { float r = abs(p.x - .004); if (uArt < 1.5) { fg = mix(fg, vec3(.42,.42,.43), step(r, .003)); fg *= 1. - .35 * strich(r - .015, .0008); fg *= 1. - .5 * strich(x - .118 + (p.y - 1.02) * .3, .0016) * step(.93, p.y) * step(p.y, 1.09); } else { vec2 kn = vec2(p.x - .03, mod(p.y - .72, .13) - .065); fg = mix(fg, uZwei * .5, step(length(kn), .0105) * step(.7, p.y) * step(p.y, 1.4)); fg *= 1. - .4 * strich(p.x - .015, .001) * step(p.y, 1.42); fg *= 1. - .42 * strich(p.y - .985, .0016) * step(.06, x) * step(x, .16); } }
  } else if (uArt < 3.5) { float s2 = arm ? u - .212 : .861 - p.y; fg *= 1. - .3 * strich(s2, .0009); fg = mix(fg, fg * 1.2, strich(s2 - .003, .0005) * nah * .5); }
  else if (uArt < 4.5) { vec2 kn = vec2(p.x - .004, mod(p.y - .9, .085) - .0425); if (p.z > .03) fg = mix(fg, vec3(.85), step(length(kn), .006)); float k2 = max(step(.86, fract(p.y * 21.)), step(.86, fract((arm ? m : p.x) * 21.))); fg = mix(fg, uZwei, k2 * .55); }
  else if (uArt > 5.5 && uArt < 6.5) {
    // Meliert, nach unten in graue Streifen übergehend; eingefasste Ausschnitte
    float ve = smoothstep(1.13, 1.02, p.y + (hn(vec3(p.x * 9., p.y * 60., p.z * 9.)) - .5) * .06); float st2 = smoothstep(.35, .62, hn(vec3(p.x * 14., p.y * 260., p.z * 14.))); fg = mix(fg, mix(fg, uZwei, .35 + .6 * st2), ve * .85 * step(5.5, uMu)); fg *= .93 + .12 * hn(vec3(p.x * 200., p.y * 900., p.z * 200.));
    fg *= 1. - .3 * strich(p.y - .899, .0009); }
  else if (uArt > 6.5 && uArt < 7.5) { float s2 = arm ? u - .5 : .892 - p.y; fg *= 1. - .3 * strich(s2, .0009); }
  else if (uArt > 7.5) {
    // Funktionsstoff: feines Netz; Trikot mit Reißverschluss, Jersey mit Kontrastkragen
    vec2 g = vec2(p.x + p.z, p.y) * 310.; gH -= smoothstep(.24, .1, length(fract(g) - .5)) * .0006 * nah; fg *= 1. - .16 * smoothstep(.24, .1, length(fract(g) - .5)) * nah;
    if (uArt < 8.5) { if (p.z > 0.) fg = mix(fg, vec3(.2), step(abs(p.x), .0022) * step(1.18, p.y)); float g2 = arm ? u - .158 : .912 - p.y; fg = mix(fg, uZwei, smoothstep(-.001, .001, g2) * .9); } else { float kr = length(vec2(p.x, p.z + .01)) ; fg = mix(fg, uZwei, step(1.46, p.y) * step(kr, .078)); if (arm) fg = mix(fg, uZwei, step(.485, u)); } }
  else if (uArt > 4.5) { vec3 g = floor(p * 24.); vec3 lo = fract(p * 24.) - .5 - (vec3(hh(g), hh(g + 3.), hh(g + 7.)) - .5) * .5; fg = mix(fg, uZwei, smoothstep(.23, .17, length(lo))); }
  fg *= mix(vec3(.42, .38, .42), vec3(1.), vE);`, 'totalEmissiveRadiance += diffuseColor.rgb * pow(kante, 3.) * .26;');
}
/** Jeans, Stoffhose oder Rock. */
/** Art: 0 Jeans, 1 Stoff, 2 Cargo, 3 Rad, 4 Downhill, 5 Karo. `saum` = Höhe des Hosenbunds unten. */
export function hosenStoff(u: Uni | null, farbe: string, art = 0, zweite = '#9a7a4a', saum = 0.088) {
  return bauen('hose', u, { color: farbe, roughness: art === 3 ? 0.6 : 0.88 }, { uJ: { value: art === 0 ? 1 : 0 }, uArt: { value: art }, uZwei: F(zweite), uSaum: { value: saum } }, 'uniform float uJ, uArt, uSaum; uniform vec3 uZwei;', /* glsl */ `
  vec3 p = vR; float x = abs(p.x) - .092; float win = atan(x, p.z); vec2 s = vec2(win * .075, p.y);
  float koe = mix(.5, sin((s.x + s.y) * 3600.) * .5 + .5, fein((s.x + s.y) * 1100.)); float wb = hn(vec3(s * 900., 1.)); fg *= 1. + ((koe - .5) * .14 + (wb - .5) * .3) * nah * uJ; gH += ((koe - .5) * .00035 + (wb - .5) * .0005) * nah;
  // Ausgewaschen an Oberschenkel, Knie und Kanten
  float hell = exp(-pow((p.y - .69) / .13, 2.)) * smoothstep(.0, .06, p.z) + .7 * exp(-pow((p.y - .5) / .05, 2.)) * smoothstep(.02, .06, p.z); hell = clamp(hell * (.55 + .7 * hn(vec3(win * 3., p.y * 22., 2.))), 0., 1.); fg = mix(fg, fg * 1.75 + .035, hell * uJ * .62); fg *= .88 + .24 * hn(p * 21.);
  float sn = min(abs(win - 1.5708), abs(win + 1.5708)); float na = strich(sn * .075, .0009) * step(p.y, .9); fg *= 1. - .45 * na; gH -= na * .0012; vec3 garn = mix(fg * 1.3, uZwei, uJ); fg = mix(fg, garn, strich(sn * .075 - .0045, .0006) * step(.38, fract(p.y * 170.)) * step(p.y, .9) * nah * .5);
  // Saum, Gesäßtaschen, Hosentasche
  fg *= 1. - .35 * strich(p.y - uSaum - .024, .0012); fg = mix(fg, garn, strich(p.y - uSaum - .0265, .0007) * step(.38, fract(win * 14.)) * nah * .8);
  if (p.z < -.05) { vec2 q = vec2(abs(x + .012), p.y - .865); float ta = max(q.x - .05, max(q.y - .055, -q.y - .05 - .018 * (1. - q.x / .05))); fg *= 1. - .35 * strich(ta, .0012); fg = mix(fg, garn, strich(ta + .005, .0006) * step(.38, fract((p.x + p.y) * 180.)) * nah * uJ * .85); }
  else fg *= 1. - .35 * strich(p.y - .93 + (x + .01) * .8, .0012) * step(-.02, x) * step(.84, p.y);
  if (uArt > 1.5 && uArt < 2.5 && x > .0) { vec2 q = vec2(p.z, p.y - .6); float ta = max(abs(q.x) - .055, abs(q.y) - .075); fg *= 1. - .38 * strich(ta, .0014); float kl = max(abs(q.x) - .058, abs(q.y - .055) - .022); fg *= 1. - .34 * strich(kl, .0014); fg = mix(fg, uZwei, step(length(vec2(q.x, q.y - .046)), .006)); }
  if (uArt > 2.5 && uArt < 3.5) { float se = smoothstep(.02, .018, abs(p.z + .005)) * step(.0, x); fg = mix(fg, uZwei, se); fg *= 1. - .3 * strich(abs(p.z + .005) - .02, .0008) * step(0., x); fg = mix(fg, uZwei, step(p.y, uSaum + .02)); }
  if (uArt > 3.5 && uArt < 4.5) { float kn = max(abs(p.y - .5) - .075, abs(x) - .045); if (p.z > 0.) { fg = mix(fg, fg * .55, step(kn, 0.)); fg *= 1. - .4 * strich(kn, .0014); fg = mix(fg, uZwei, step(kn, 0.) * step(abs(fract((p.y + abs(x) * .6) * 26.) - .5), .12)); } float bl = p.y * 2.2 + p.z * 1.6; fg = mix(fg, uZwei, step(.0, x) * step(.62, p.y) * step(p.y, .86) * step(abs(fract(bl * 3.2) - .5), .16) * step(abs(p.z), .07)); }
  if (uArt > 4.5) { float a = step(.5, fract(win * 2.6)), b = step(.5, fract(p.y * 26.)); fg = mix(fg, mix(fg, uZwei, .5), abs(a - b)); fg = mix(fg, uZwei, a * b); }
  fg *= mix(vec3(.36, .36, .42), vec3(1.), vE);`, 'totalEmissiveRadiance += diffuseColor.rgb * pow(kante, 3.) * .2;');
}
export function schuhStoff(u: Uni | null, farbe: string, akzent: string, feder: boolean, hoch = false) {
  return bauen(feder ? 'schuhf' : 'schuh', u, { color: farbe, roughness: 0.6 }, { uAk: F(akzent), uHo: { value: hoch ? 0.045 : 0 } }, `uniform vec3 uAk; uniform float uHo; const float DY = ${feder ? '.03' : '0.'};`, /* glsl */ `
  vec3 p = vR; float s = sign(p.x); float x = abs(p.x) - .096; float y = p.y - DY; float z = p.z + .012;
  float sohle = 1. - smoothstep(.0275, .0285, y); vec3 ob = fg; float le = hn(p * 420.); gH += (le - .5) * .0004 * nah; 
  // Netz auf dem Spann, glattes Leder an Kappe und Ferse
  float netz = step(z, .13) * step(.0, z) * step(.055, y); vec2 g = vec2(p.x + p.z * .6, p.z) * 420.; ob *= 1. - .3 * netz * smoothstep(.25, .1, length(fract(g) - .5)) * nah; 
  // Zwei schräge Streifen an der Seite, Fersenlasche
  float sch = z - .012 + (y - .05) * .75; float str = max(step(abs(sch - .018), .0062), step(abs(sch - .042), .0062)) * step(.026, abs(x)) * step(y, .075); ob = mix(ob, uAk, str); ob = mix(ob, uAk, step(z, -.052) * step(.045, y));
  ob = mix(ob, vec3(.16,.16,.17), step(.112 + uHo, y)); ob = mix(ob, uAk, step(.01, uHo) * step(length(vec2(z + .02, y - .1)), .017) * step(.02, abs(x))); ob *= .9 + .14 * hn(p * 60.);
  vec3 so = mix(vec3(.88,.86,.81), vec3(.1), step(y, .0035)); so *= 1. - .25 * strich(y - .0185, .0008); so = mix(so, uAk, step(abs(y - .011), .0022)); so *= 1. - .3 * smoothstep(.5, .75, hn(p * vec3(70., 130., 70.)));
  if (DY > 0. && p.y < .02) so = vec3(.12, .13, .14);
  fg = mix(ob, so, sohle); gRau = mix(gRau, .72, sohle); fg *= mix(vec3(.4), vec3(1.), vE);`, 'totalEmissiveRadiance += diffuseColor.rgb * pow(kante, 3.) * .1;');
}
export function ruckStoff(u: Uni | null, farbe: string, akzent: string) {
  return bauen('ruck', u, { color: farbe, roughness: 0.7 }, { uAk: F(akzent) }, 'uniform vec3 uAk;', /* glsl */ `
  vec3 p = vR; float x = abs(p.x); vec2 s = p.xy * 520.; float web = max(abs(sin(s.x)), abs(sin(s.y))); fg *= 1. + (web - .8) * .22 * nah; gH += web * .0005 * nah; fg *= .9 + .18 * hn(p * 26.);
  bool sack = p.z < -.15; vec3 dkl = fg * .58; 
  if (sack) { fg = mix(fg, dkl, step(p.y, 1.045)); float rv = strich(p.y - 1.172, .0032) * step(x, .094) * step(p.z, -.3); fg = mix(fg, vec3(.07), rv); fg = mix(fg, uAk, strich(p.y - 1.215, .005) * step(p.z, -.27) * step(x, .11)); fg = mix(fg, dkl, step(abs(x - .072), .0115) * step(1.172, p.y) * step(p.y, 1.425)); gH += step(abs(x - .072), .0115) * step(1.172, p.y) * .0016; fg = mix(fg, vec3(.75), step(abs(x - .072), .0165) * step(abs(p.y - 1.29), .009) * step(p.z, -.27)); fg *= 1. - .4 * strich(x - .118, .0012) * step(p.z, -.2); }
  else { float ra = abs(x - (p.z > -.03 ? .105 + smoothstep(1.35, 1.12, p.y) * .042 : .095)); fg = mix(fg, dkl, step(.0205, ra)); fg = mix(fg, fg * 1.5, strich(ra - .0178, .0004) * step(.4, fract(p.y * 190.)) * nah * .5); fg = mix(fg, vec3(.13), step(p.y, 1.17)); fg = mix(fg, vec3(.7), step(abs(p.y - 1.172), .007)); }
  fg *= mix(vec3(.36), vec3(1.), vE);`, 'totalEmissiveRadiance += diffuseColor.rgb * pow(kante, 3.) * .12;');
}
/** Mütze, Kappe, Kapuze: Art 0, 1, 2; Helm 3; Radhelm 4; Fischerhut 5; Kappe nach hinten 6. */
export function hutStoff(u: Uni | null, farbe: string, art: number, zweite = '#eee6d4') {
  return bauen('hut', u, { color: farbe, roughness: art === 3 || art === 4 ? 0.3 : 0.92 }, { uArt: { value: art }, uZwei: F(zweite) }, 'uniform float uArt; uniform vec3 uZwei;', /* glsl */ `
  vec3 p = vR - vec3(0., 1.688, .004); float win = atan(p.x, p.z);
  if (uArt < .5) { float ri = sin(win * 46.); float ma = sin(p.y * 1250. + abs(sin(win * 46.)) * 2.); gH += (ri * .0011 + ma * .0003) * max(nah, .2); fg *= .9 + .1 * ri; fg *= 1. - .3 * strich(p.y - .036 + p.z * .22 - .044, .0015); }
  else if (uArt < 1.5 || uArt > 5.5) { if (uArt > 5.5) p.z = -p.z - .018; float na = min(abs(p.x), min(abs(p.x * .5 - p.z * .866 - .01), abs(p.x * .5 + p.z * .866 + .01))); fg *= 1. - .3 * strich(na, .0008) * step(.05, p.y); { vec2 q = vec2(p.x, p.y - .0915); float ze = uArt > 5.5 ? 0. : step(abs(q.y + abs(q.x) * .8 - .008), .0055) * step(abs(q.x), .024) + step(abs(q.y + abs(q.x) * .8 + .008), .0045) * step(abs(q.x), .015); fg = mix(fg, uZwei, ze * step(.05, p.z)); gH += ze * .0006; if (uArt > 5.5 && p.z > .06) { float lo = length(vec2(p.x / 1.5, p.y - .052)); fg = mix(fg, vec3(.2, .13, .09), step(lo, .021) * step(.05, p.y)); } } fg *= 1. + (hn(vR * 900.) - .5) * .2 * nah; if (p.z > .085 && p.y < .06) fg *= 1. - .2 * strich(fract(length(vec2(p.x, p.z - .08)) * 95.) - .5, .09) * nah; }
  else if (uArt < 2.5) { float web = hn(vR * 1300.); fg *= 1. + (web - .5) * .22 * nah; gH += web * .0008 * nah; fg *= 1. - .3 * strich(p.x, .001); }
  else if (uArt > 4.5) { float web = hn(vR * 1100.); fg *= 1. + (web - .5) * .24 * nah; gH += web * .0007 * nah; float r = length(vec2(p.x / .86, p.z + .012)); fg *= 1. - .3 * strich(fract(r * 90.) - .5, .08) * step(.1, r) * nah; float ba = step(abs(p.y - .07 - p.z * .06), .011) * step(r, .115); fg = mix(fg, uZwei, ba); }
  else if (uArt > 3.5) { float ka = .03 + p.z * .13 + smoothstep(.05, .1, p.z) * .012; float re = length(vec3(p.x / .0985, (p.y - .05) / .101, (p.z + .012) / .1255)); float ri = step(p.y, ka + .0065) * step(ka - .0125, p.y) * step(re, 1.); fg = mix(fg, vec3(.62,.64,.66), ri); gRau = mix(gRau, .8, ri); if (p.y < ka - .0125) { fg = vec3(.045); gRau = .85; } float ti = smoothstep(.985, .9, length(vec3(p.x / .103, (p.y - .05) / .098, (p.z + .014) / .132))) * step(.06, p.y); fg = mix(fg, vec3(.012), ti); gRau = mix(gRau, .9, ti); fg *= .9 + .2 * hn(vR * 60.); }
  fg *= mix(vec3(.4), vec3(1.), vE);`, art === 4 ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * pow(kante, 3.) * .22;');
}
/** Haar als Volumen: Strähnen aus gestrecktem Rauschen, Glanz quer dazu. */
export function haarStoff(u: Uni | null, farbe: string) {
  return bauen('haar', u, { color: farbe, roughness: 0.62 }, {}, '', /* glsl */ `
  vec3 p = vR - vec3(0., 1.71, .0); float win = atan(p.x, p.z + .02); float s1 = hn(vec3(win * 70., p.y * 26., p.z * 20.)), s2 = hn(vec3(win * 210., p.y * 34., 5.)); float s = s1 * .55 + s2 * .45; fg *= .55 + .95 * s; gH += s * .0035; fg *= mix(vec3(.3), vec3(1.), vE);
  float band = exp(-pow((p.y - .055 + (s - .5) * .03) / .017, 2.)); fg += fg * band * .9;`, 'totalEmissiveRadiance += diffuseColor.rgb * pow(kante, 2.5) * .3;');
}

// --- Einzelne Strähnen für die Hauptfigur ---
function straehnenBild(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  const z = rng('straehnen');
  for (let b = 0; b < 4; b++) for (let i = 0; i < 46; i++) {
    const x = b * 64 + 32 + (z.zahl() - 0.5) * 46; const e = b * 64 + 32 + (x - b * 64 - 32) * (0.15 + z.zahl() * 0.7) + (z.zahl() - 0.5) * 12; const lang = 256 * (0.62 + z.zahl() * 0.38); const h = 120 + z.zahl() * 135;
    g.strokeStyle = `rgb(${h},${h},${h})`; g.lineWidth = 0.8 + z.zahl() * 1.5; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (z.zahl() - 0.5) * 14, lang * 0.35, e + (z.zahl() - 0.5) * 14, lang * 0.7, e, lang); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
/** Haarkarten: schmale gebogene Streifen, die der Wuchsrichtung folgen. `oben` = Länge am Oberkopf in Metern. */
export function straehnen(farbe: string, o: { oben: number; seite: number; unterHut?: boolean; pony?: boolean; locke?: number }): { geo: THREE.BufferGeometry; stoff: THREE.MeshStandardMaterial } {
  const z = rng('haar-jaro');
  const [pos, nor, uv, tan, ton, idx]: number[][] = [[], [], [], [], [], []];
  const v = new THREE.Vector3(); const n = new THREE.Vector3(); const f = new THREE.Vector3(); const p = new THREE.Vector3(); const b = new THREE.Vector3(); const alt = new THREE.Vector3();
  const zahl = 1700;
  const wirbel = new THREE.Vector3(0.25, 0.86, -0.42).normalize();
  for (let i = 0; i < zahl; i++) {
    const y = 1 - (i / zahl) * 1.42; const q = Math.sqrt(Math.max(0, 1 - y * y)); const a = i * 2.39996 + z.zahl() * 0.3;
    n.set(Math.cos(a) * q, y, Math.sin(a) * q);
    if (n.z > 0.2 - n.y * 0.1 && n.y < 0.3 + (1 - Math.abs(n.x)) * 0.1) continue;
    if (n.y < 0.12 && n.z > -0.12 - (0.12 - n.y) * 0.75) continue;
    if (o.unterHut && (n.y > 0.42 || (n.z > 0 && !o.pony))) continue;
    const top = THREE.MathUtils.smoothstep(n.y, 0.35, 0.8);
    const lang = (o.seite + (o.oben - o.seite) * top) * (0.75 + z.zahl() * 0.5);
    // Vom Wirbel weg, oben nach vorn, an den Seiten nach unten
    f.copy(n).addScaledVector(wirbel, -n.dot(wirbel)); f.copy(n).sub(wirbel).normalize(); f.multiplyScalar(0.45).add(v.set(0.28 * top, -(1 - top) * 1.1, 0.95 * top + 0.12 * (n.z > 0 ? 1 : -1) * (1 - top))); f.x += (z.zahl() - 0.5) * 0.75; f.z += (z.zahl() - 0.5) * 0.5; f.y += (z.zahl() - 0.5) * 0.4;
    f.addScaledVector(n, -f.dot(n)).normalize();
    p.set(n.x * 0.0795, 1.688 + 0.036 + n.y * 0.0925, 0.004 - 0.013 + n.z * 0.0995);
    b.crossVectors(f, n).normalize();
    const breit = 0.0042 + z.zahl() * 0.0048; const kachel = Math.floor(z.zahl() * 4) * 0.25; const t0 = 0.6 + z.zahl() * 0.6; const e = pos.length / 3; const SEG = 6;
    const [ph, lo] = [z.zahl() * 6.28, (o.locke ?? 0.5) * (0.35 + z.zahl() * 0.9)];
    const heb = 0.55 + top * 0.45;
    const r = f.clone();
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG;
      alt.copy(r);
      const w = breit * (1 - 0.55 * t * t);
      for (const k of [-1, 1]) { pos.push(p.x + b.x * w * k, p.y + b.y * w * k, p.z + b.z * w * k); const m = v.copy(n).multiplyScalar(0.8).addScaledVector(b, k * 0.35).add(new THREE.Vector3(0, 0.12, 0)).normalize(); nor.push(m.x, m.y, m.z); uv.push(kachel + (k > 0 ? 0.245 : 0.005), 1 - t * 0.98); tan.push(r.x, r.y, r.z); ton.push(t0 * (0.42 + 0.7 * t)); }
      if (s < SEG) idx.push(e + s * 2, e + s * 2 + 1, e + s * 2 + 2, e + s * 2 + 1, e + s * 2 + 3, e + s * 2 + 2);
      // Erst anheben, dann fallen, dabei locken
      r.addScaledVector(n, (0.75 - t * 1.75) * heb * 0.62).addScaledVector(b, Math.sin(ph + t * 5.5) * lo * 0.55); r.y -= 0.16 + t * 0.12; r.addScaledVector(n, Math.cos(ph + t * 6.5) * lo * 0.3).normalize();
      p.addScaledVector(r, lang / SEG);
      // Nie in den Kopf hinein
      v.set(p.x / 0.082, (p.y - 1.724) / 0.095, (p.z + 0.009) / 0.102); const l = v.length(); if (l < 1.02) { v.multiplyScalar(1.02 / l); p.set(v.x * 0.082, v.y * 0.095 + 1.724, v.z * 0.102 - 0.009); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('faser', new THREE.Float32BufferAttribute(tan, 3)); geo.setAttribute('ton', new THREE.Float32BufferAttribute(ton, 1)); geo.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.55, map: straehnenBild(), alphaTest: 0.3, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  m.customProgramCacheKey = () => 'leap-straehne';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 faser; attribute float ton; varying vec3 vF; varying float vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = normalMatrix * faser; vT = ton;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; varying float vT;')
      .replace('#include <map_fragment>', 'vec4 hb = texture2D(map, vMapUv); diffuseColor.rgb *= vT * (.35 + .85 * hb.r); diffuseColor.a = hb.a;')
      // Beide Seiten einer Strähne werden beleuchtet wie der Kopf darunter.
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
{ vec3 T = normalize(vF); vec3 H = normalize(directionalLights[0].direction + normalize(vViewPosition)); float th = dot(T, H + normal * .12); float s1 = pow(max(0., 1. - th * th), 46.); float th2 = dot(T, H - normal * .1); float s2 = pow(max(0., 1. - th2 * th2), 14.); float li = max(0., dot(normal, directionalLights[0].direction) * .7 + .3); outgoingLight += directionalLights[0].color * li * (vec3(.035) * s1 + diffuseColor.rgb * .26 * s2) * hb.r; }
#endif
#include <opaque_fragment>`);
  };
  return { geo, stoff: m };
}
