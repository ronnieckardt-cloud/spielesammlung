import * as THREE from 'three';
import { DINGE, SEILE, STREIFE, STANGEN, seilPunkt, type Ding } from './dinge';
import { autoForm } from './auto3d';
import { Form, ton } from './form3d';
import { HAEUSER, welt, type Haus } from './stadt';
import { einbauen, mitSonne, type Uni } from './stoffe3d';
import { schildZeile } from './haus3d';
import { neuDing, neuZierat, streife } from './neu3d';
import { radDing, radZierat } from './raddinge3d';

/**
 * Alles, was in der Stadt herumsteht: Kamine, Gauben, Marktstände, Schirme, Bänke, Laternen. Jede Vorlage wird einmal gebaut
 * und dann in das Netz ihres Stadtstücks gestempelt. `marke` sagt dem Werkstoff, woraus ein Teil besteht.
 */
export const M = { matt: 0, glas: 1, metall: 2, stoff: 3, licht: 4, stein: 5, bronze: 6, wasser: 7, gruen: 8, holz: 9, lack: 10, ziegel: 11, rueck: 12 } as const;
const T = Math.PI / 2;
/** Dieselben Putzfarben wie im Shader der Häuser, damit Gauben zu ihrem Haus passen. */
const PUTZ = ([[0.74, 0.55, 0.27], [0.78, 0.7, 0.53], [0.7, 0.47, 0.38], [0.5, 0.57, 0.42], [0.63, 0.62, 0.58], [0.66, 0.38, 0.26], [0.66, 0.56, 0.41], [0.8, 0.78, 0.71]] as const).map(([r, g, b]) => `#${new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace).getHexString()}`);
const DACHTON = ['#944a33', '#74442f', '#5c6168', '#83b39c'];

export function dingStoff3(u: Uni): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide });
  einbauen(m, u, 'attribute float marke; varying float vMk; varying vec3 vOrt3;', `#ifdef USE_COLOR_ALPHA
  vMk = color.a * 255.; vColor = vec4(color.rgb * color.rgb, 1.); /* gestempelt, siehe Haufen */
#else
  vMk = marke;
#endif
vOrt3 = position;`, 'varying float vMk;', /* glsl */ `
float mk = floor(vMk + .5); vec3 W = vWelt; float fw = fwidth(W.x) + fwidth(W.y) + fwidth(W.z); float nah = clamp(1.6 - fw * 14., 0., 1.), nahR = clamp(1.7 - fw * 34., 0., 1.), nahF = clamp(1.7 - fw * 70., 0., 1.); vec2 Q = abs(vWeltN.y) > .6 ? W.xz : vec2(abs(vWeltN.x) > .6 ? W.z : W.x, W.y);
float fl = viel(Q * 2.3); vec3 k = vec3(1.);
if (mk == 0.) { k *= .82 + .32 * fl + (rausch(Q * 31.) - .5) * .12 * nahR; gRau = .9; }
else if (mk == 1.) { gGlas = .9; gRau = .08; k *= .6; }
else if (mk == 2.) { k *= .75 + .4 * fl; gRau = .42; }
else if (mk == 3.) { float g = sin(Q.x * 420.) * sin(Q.y * 420.); k *= .9 + .12 * fl + g * .05 * clamp(1.6 - fw * 420., 0., 1.); gRau = .95; }
else if (mk == 5.) { k *= .74 + .42 * fl + (rausch(Q * 44.) - .5) * .16 * nahF; k = mix(k, k * vec3(.62,.7,.5), smoothstep(.55, .8, viel(Q * 1.1 + 4.)) * .6); gHoch += rausch(Q * 18.) * .008 * nahR; gRau = .88; }
else if (mk == 6.) { float p = smoothstep(.42, .72, viel(Q * 2.1 + W.y)); k = mix(vec3(1.), vec3(1.6,3.6,3.4), p * .55) * (.8 + .4 * fl); gRau = mix(.38, .75, p); }
else if (mk == 7.) { gGlas = 1.; gRau = .06; gHoch += viel(Q * 5. + uZeit * .7) * .03; }
else if (mk == 8.) { k *= .55 + .9 * mix(.5, rausch(Q * 17.), nah) * (.6 + .6 * mix(.5, rausch(Q * 41.), nahF)); gHoch += rausch(Q * 21.) * .035 * nahR; gRau = .8; }
else if (mk == 9.) { float ma = rausch(vec2(Q.x * 3., Q.y * 40.)) * .6 + rausch(vec2(Q.x * 40., Q.y * 3.)) * .4; ma = mix(.5, ma, nahF); k *= .72 + .5 * ma; gHoch += ma * .004; gRau = .78; }
else if (mk == 10.) { gRau = .26; k *= .95 + .08 * fl; gGlas = .35; }
else if (mk == 11.) { vec2 z = Q / vec2(.2, .17); z.x += mod(floor(z.y), 2.) * .5; vec2 f = fract(z); k *= (.72 + .5 * h1(floor(z))) * mix(1., .6 + .4 * smoothstep(0., .25, f.y), nah); gHoch += (1. - f.y) * .015 * nah; gRau = .85; }
diffuseColor.rgb *= k * mix(1., .75, uNass * step(mk, 9.5) * (1. - step(.5, gGlas))); gRau = mix(gRau, gRau * .55, uNass);`, /* glsl */ `
if (gGlas > .01) { vec3 n2 = normalize(normal); vec3 nn = normalize((vec4(n2, 0.) * viewMatrix).xyz); vec3 r = reflect(sicht, nn); r.y = abs(r.y); float fr = .05 + .95 * pow(1. - max(0., abs(dot(sicht, nn))), 4.); gLicht += himmel(normalize(r)) * gGlas * (fr * .85 + .03); }
if (mk == 4.) gLicht += diffuseColor.rgb * (.06 + 3.4 * uNacht * (1. - uDunkel)); if (mk == 1.) gLicht += vec3(1.,.7,.38) * uNacht * step(.55, h1(floor(vWelt.xz * .4))) * .5 * (1. - uDunkel); if (mk == 12.) gLicht += diffuseColor.rgb * (.15 + 1.2 * uNacht);
if (mk == 3. && dot(normalize(vWeltN), vec3(0., 1., 0.)) < 0.) gLicht += diffuseColor.rgb * .22 * (1. - uNacht);`);
  const alt = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float mkm = floor(vMk + .5); float metalnessFactor = mkm == 2. ? .75 : mkm == 6. ? .7 : 0.;'); };
  return mitSonne(m, u, 3.1, 'liegt');
}

/** Ein wachsendes Netz, in das Vorlagen gestempelt werden. Es füllt gleich die Felder, die die Grafikkarte bekommt. */
type Guss = { p: Float32Array; n: Float32Array; c: Float32Array; g: Float32Array; i: Uint32Array };
/** Gleiche Ecken einer Vorlage nur einmal: Ohne das trug jede Kugel jede ihrer Ecken sechsmal, in jedem Stück der Stadt aufs Neue. */
const GUSS = new WeakMap<THREE.BufferGeometry, Guss>();
function giessen(v: THREE.BufferGeometry): Guss {
  let q = GUSS.get(v);
  if (q) return q;
  const [p, n, c, g] = (['position', 'normal', 'color', 'marke'] as const).map((k) => v.attributes[k]!.array as Float32Array) as [Float32Array, Float32Array, Float32Array, Float32Array];
  const index = new Uint32Array(p.length / 3);
  const ecken: number[] = [];
  const bekannt = new Map<string, number>();
  for (let i = 0; i < index.length; i++) {
    const o = i * 3;
    const k = `${Math.round(p[o]! * 5000)},${Math.round(p[o + 1]! * 5000)},${Math.round(p[o + 2]! * 5000)},${Math.round(n[o]! * 100)},${Math.round(n[o + 1]! * 100)},${Math.round(n[o + 2]! * 100)},${Math.round(c[o]! * 999)},${Math.round(c[o + 1]! * 999)},${Math.round(c[o + 2]! * 999)},${g[i]!}`;
    let e = bekannt.get(k);
    if (e === undefined) { e = ecken.length; ecken.push(i); bekannt.set(k, e); }
    index[i] = e;
  }
  const drei = (a: Float32Array) => { const r = new Float32Array(ecken.length * 3); ecken.forEach((i, e) => { r[e * 3] = a[i * 3]!; r[e * 3 + 1] = a[i * 3 + 1]!; r[e * 3 + 2] = a[i * 3 + 2]!; }); return r; };
  q = { p: drei(p), n: drei(n), c: drei(c), g: Float32Array.from(ecken, (i) => g[i]!), i: index };
  GUSS.set(v, q);
  return q;
}
export class Haufen {
  private p = new Float32Array(3000); private n = new Int8Array(4000); private c = new Uint8Array(4000); private l = 0;
  private ix = new Uint32Array(3000); private li = 0;
  private v = new THREE.Vector3(); private nm = new THREE.Matrix3();
  /** Wer vorher weiß, wie viel hineinkommt, spart das Umkopieren beim Wachsen und am Ende. */
  constructor(private genau?: { ecken: number; index: number }) { if (genau) { this.p = new Float32Array(genau.ecken * 3); this.n = new Int8Array(genau.ecken * 4); this.c = new Uint8Array(genau.ecken * 4); this.ix = (genau.ecken > 65535 ? new Uint32Array(genau.index) : new Uint16Array(genau.index)) as typeof this.ix; } }
  private platz(mehr: number, ixMehr: number) {
    const [e, i] = [this.l + mehr, this.li + ixMehr];
    if (e * 4 > this.c.length) { const k = Math.max(e, Math.ceil(this.c.length * 0.4)); const p = new Float32Array(k * 3); p.set(this.p); this.p = p; const n = new Int8Array(k * 4); n.set(this.n); this.n = n; const c = new Uint8Array(k * 4); c.set(this.c); this.c = c; }
    if (i > this.ix.length) { const x = new Uint32Array(Math.max(i, Math.ceil(this.ix.length * 1.6))); x.set(this.ix); this.ix = x; }
  }
  /** `von` und `hoechstens` stempeln nur einen Teil der Ecken: Ein einzelnes großes Ding dauert sonst länger als ein ganzes Bild. Liefert, wie weit es kam. */
  stempeln(vorlage: THREE.BufferGeometry, m: THREE.Matrix4, farbe?: THREE.Color, von = 0, hoechstens = Infinity): number {
    const { p: a, n: b, c, g, i: ix } = giessen(vorlage);
    this.nm.getNormalMatrix(m);
    if (!von) this.platz(g.length, ix.length);
    const bis = Math.min(g.length, von + hoechstens);
    // Die Wurzel gibt dunklen Tönen mehr Stufen, der Werkstoff quadriert wieder: So reicht ein Byte je Farbe. Im vierten steckt die Marke.
    const voll = (w: number) => Math.round(Math.sqrt(Math.max(0, Math.min(1, w))) * 255);
    for (let e = von; e < bis; e++) {
      const [i, o, q] = [e * 3, (this.l + e) * 3, (this.l + e) * 4];
      const v = this.v.set(a[i]!, a[i + 1]!, a[i + 2]!).applyMatrix4(m); this.p[o] = v.x; this.p[o + 1] = v.y; this.p[o + 2] = v.z;
      v.set(b[i]!, b[i + 1]!, b[i + 2]!).applyMatrix3(this.nm).normalize(); this.n[q] = Math.round(v.x * 127); this.n[q + 1] = Math.round(v.y * 127); this.n[q + 2] = Math.round(v.z * 127);
      // Marke + 20: Dieser Teil trägt die Farbe des einzelnen Stücks.
      const mk = g[e]!;
      const f = farbe && mk >= 20 ? farbe : null;
      this.c[q] = voll(c[i]! * (f ? f.r : 1)); this.c[q + 1] = voll(c[i + 1]! * (f ? f.g : 1)); this.c[q + 2] = voll(c[i + 2]! * (f ? f.b : 1)); this.c[q + 3] = mk >= 20 ? mk - 20 : mk;
    }
    if (bis < g.length) return bis;
    for (let i = 0; i < ix.length; i++) this.ix[this.li + i] = ix[i]! + this.l;
    this.l += g.length; this.li += ix.length;
    return bis;
  }
  get leer() { return this.l === 0; }
  fertig() {
    const g = new THREE.BufferGeometry();
    const k = this.l;
    if (this.genau && k === this.genau.ecken) {
      g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4, true)); g.setIndex(new THREE.BufferAttribute(this.ix, 1));
      return g;
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, k * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, k * 4), 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, k * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(k > 65535 ? this.ix.slice(0, this.li) : Uint16Array.from(this.ix.subarray(0, this.li)), 1));
    g.computeBoundingSphere();
    return g;
  }
}
const EINZEL = 20;
const TUCH = ['#c8463a', '#2f7d5b', '#e0a83c', '#3a6b98', '#d98a9f', '#7a8f3a'];
const HELL = '#f3ead8';
/** Kleine Kugeln für Obst, Blüten, Zwiebeln: grob gerechnet, im Haufen sieht man es nicht. */
const perle = (f: Form, r: number, farbe: string, p: readonly [number, number, number], s: readonly [number, number, number] = [1, 1, 1]) => f.rein(new THREE.IcosahedronGeometry(r, 1), farbe, p, [0, 0, 0], s);
let wurf = 7;
const z = () => { wurf = (wurf * 16807) % 2147483647; return wurf / 2147483647; };

function strauch(f: Form, x: number, y: number, zz: number, r: number, blumen: string | null, n = 6) {
  f.marke = M.gruen;
  for (let i = 0; i < n; i++) { const a = z() * 6.28; const d = z() * r * 0.6; f.rein(new THREE.IcosahedronGeometry(r * (0.5 + z() * 0.25), 1), ['#5f8a3a', '#4c7531', '#78a048'][i % 3]!, [x + Math.cos(a) * d, y + z() * r * 0.7, zz + Math.sin(a) * d], [z(), z(), 0], [1, 0.85, 1], '#25401c'); }
  if (blumen) { f.marke = M.matt; for (let i = 0; i < n * 4; i++) { const a = z() * 6.28; const d = r * (0.3 + z() * 0.75); f.rein(new THREE.OctahedronGeometry(0.045 + z() * 0.02), i % 5 === 0 ? '#fff3d8' : blumen, [x + Math.cos(a) * d, y + r * 0.35 + z() * r * 0.65, zz + Math.sin(a) * d]); } }
}
/** Tisch mit zwei Stühlen, wie sie vor jedem Café stehen. */
function tisch(f: Form) {
  f.marke = M.holz; f.rolle(0.36, 0.36, 0.035, '#a9774a', [0, 0.74, 0], [0, 0, 0], 16);
  f.marke = M.metall; f.rolle(0.022, 0.022, 0.72, '#2c3130', [0, 0.36, 0], [0, 0, 0], 6).rolle(0.2, 0.22, 0.025, '#2c3130', [0, 0.02, 0], [0, 0, 0], 10);
  f.marke = M.matt; f.rolle(0.035, 0.028, 0.07, '#f6f2e8', [0.12, 0.79, 0.05], [0, 0, 0], 8).rolle(0.05, 0.05, 0.01, '#f6f2e8', [0.12, 0.76, 0.05], [0, 0, 0], 8);
  for (const s of [-1, 1]) {
    f.marke = M.metall; for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const) f.rolle(0.012, 0.012, 0.45, '#2c3130', [a, 0.225, s * 0.68 + b], [0, 0, 0], 5);
    for (const a of [-0.17, 0.17]) f.rolle(0.012, 0.012, 0.46, '#2c3130', [a, 0.67, s * 0.86], [s * 0.08, 0, 0], 5);
    f.marke = M.holz; for (let i = 0; i < 4; i++) f.kasten(-0.14 + i * 0.095, 0.455, s * 0.68, 0.08, 0.02, 0.38, '#b98654'); for (let i = 0; i < 2; i++) f.kasten(0, 0.72 + i * 0.12, s * (0.865 + i * 0.01), 0.38, 0.07, 0.018, '#b98654');
  }
}
const VOR = new Map<string, THREE.BufferGeometry>();
const vorlage = (name: string, bau: (f: Form) => void) => { let g = VOR.get(name); if (!g) { const f = new Form(); wurf = 7 + name.length * 131; for (const c of name) wurf = (wurf * 31 + c.charCodeAt(0)) % 2147483000 + 1; bau(f); VOR.set(name, (g = f.fertig())); /* Gegossen reicht, die lange Fassung darf gehen. */ giessen(g); for (const k of ['position', 'normal', 'color', 'marke']) g.deleteAttribute(k); } return g; };

/** Vorlage samt Farbe für ein Ding. Maße kommen aus dem Ding selbst: Was man sieht, trägt. */
function vorlageFuer(d: Ding): { g: THREE.BufferGeometry; farbe?: THREE.Color } | null {
  const [b, t, h] = [d.b, d.t, d.y1 - d.y0];
  const h1 = d.haus >= 0 ? HAEUSER[d.haus]! : null;
  const trial = radDing(d, { ...M, einzel: EINZEL });
  if (trial) return { g: vorlage(trial.name, (f) => trial.bau(f, z)), ...(trial.farbe ? { farbe: new THREE.Color(trial.farbe) } : {}) };
  const neu = neuDing(d.art, M, d.ton, b, t, h);
  if (neu) return { g: vorlage(neu.name, neu.bau) };
  switch (d.art) {
    case 'kamin': { const hh = Math.round(h * 5) / 5; return { g: vorlage(`kamin${d.ton}${hh}`, (f) => { f.marke = d.ton === 2 ? M.matt : M.ziegel; f.kasten(0, hh / 2, 0, b, hh, t, ['#a35b41', '#8d4c38', '#cdbf9f'][d.ton]!); f.marke = M.stein; f.kasten(0, hh - 0.22, 0, b + 0.12, 0.1, t + 0.12, '#a89c88').kasten(0, hh - 0.02, 0, b + 0.18, 0.1, t + 0.18, '#a89c88'); f.marke = M.matt; for (const x of b > 0.9 ? [-0.24, 0.2] : [0]) { f.rolle(0.09, 0.12, 0.34, '#b7613f', [x, hh + 0.17, 0], [0, 0, 0], 9).rolle(0.12, 0.12, 0.05, '#a5553a', [x, hh + 0.32, 0], [0, 0, 0], 9).rolle(0.07, 0.07, 0.02, '#15100d', [x, hh + 0.35, 0], [0, 0, 0], 8); } }) }; }
    case 'gaube': {
      const tt = Math.round(t * 4) / 4;
      const zg = h1?.ziegel ?? 0;
      const form = (d.haus * 7) % 3;
      return { g: vorlage(`gaube${form}${tt}${zg}${Math.round(h * 10)}`, (f) => {
        const [B, H] = [b / 2 - 0.12, h];
        f.marke = EINZEL + M.matt; f.kasten(0, (H - 0.32) / 2, -0.03, b - 0.24, H - 0.32, t - 0.06, '#ffffff');
        // Fenster mit Rahmen, Kreuz und Sohlbank
        const [w, g0, g1] = [0.42, 0.42, H - 0.42]; const m = (g0 + g1) / 2; const v = t / 2;
        f.marke = M.glas; f.kasten(0, m, v - 0.02, w * 2, g1 - g0, 0.03, '#18242b');
        f.marke = M.matt; const ra = '#efe9dc'; for (const s of [-1, 1]) f.kasten(s * w, m, v + 0.005, 0.07, g1 - g0 + 0.07, 0.07, ra); f.kasten(0, m, v + 0.005, 0.05, g1 - g0, 0.06, ra).kasten(0, g1, v + 0.005, w * 2 + 0.07, 0.07, 0.07, ra).kasten(0, g0, v + 0.005, w * 2 + 0.07, 0.07, 0.07, ra).kasten(0, m + 0.12, v + 0.005, w * 2, 0.035, 0.05, ra);
        f.marke = M.stein; f.kasten(0, g0 - 0.07, v + 0.05, w * 2 + 0.2, 0.06, 0.16, '#b9ab90');
        if (form === 0) { // Schleppdach
          f.marke = M.ziegel; f.rein(new THREE.BoxGeometry(b + 0.16, 0.1, t + 0.3), DACHTON[zg]!, [0, H - 0.14, 0.06], [0.16, 0, 0]);
        } else if (form === 1) { // Satteldach mit kleinem Giebel
          const g = new THREE.Shape([new THREE.Vector2(-B, 0), new THREE.Vector2(B, 0), new THREE.Vector2(0, 0.52)]); f.marke = EINZEL + M.matt; f.rein(new THREE.ExtrudeGeometry(g, { depth: t - 0.08, bevelEnabled: false }).translate(0, H - 0.34, -t / 2), '#ffffff');
          const l = Math.hypot(B + 0.16, 0.6); f.marke = M.ziegel; for (const s of [-1, 1]) f.rein(new THREE.BoxGeometry(l, 0.08, t + 0.2), DACHTON[zg]!, [s * (B + 0.16) / 2, H - 0.04, 0.04], [0, 0, -s * Math.atan2(0.6, B + 0.16)]);
        } else { // Runddach aus Zink
          f.marke = M.metall; f.rein(new THREE.CylinderGeometry(B + 0.1, B + 0.1, t + 0.2, 14, 1, false, 0, Math.PI), zg === 3 ? '#7fae98' : '#6f757a', [0, H - 0.36, 0.04], [T, T, 0], [1, 1, 0.75]);
        }
      }), farbe: new THREE.Color(PUTZ[d.ton % 8]) };
    }
    case 'markise': { const n = Math.max(4, Math.round(b / 0.42)); return { g: vorlage(`markise${n}`, (f) => { const B = n * 0.42; const l = Math.hypot(t, h); const a = Math.atan2(h, t); for (let i = 0; i < n; i++) { f.marke = i % 2 ? M.stoff : EINZEL + M.stoff; const x = -B / 2 + (i + 0.5) * 0.42; f.rein(new THREE.BoxGeometry(0.42, 0.025, l), i % 2 ? HELL : '#ffffff', [x, h / 2, 0], [a, 0, 0]); f.rein(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 8, 1, false, 0, Math.PI), i % 2 ? HELL : '#ffffff', [x, -0.12, t / 2], [T, T, 0]); f.rein(new THREE.BoxGeometry(0.42, 0.14, 0.02), i % 2 ? HELL : '#ffffff', [x, -0.06, t / 2]); } f.marke = M.metall; f.rolle(0.035, 0.035, B, '#565c5e', [0, h + 0.02, -t / 2 + 0.04], [0, 0, T], 7); for (const s of [-1, 1]) f.rein(new THREE.CylinderGeometry(0.014, 0.014, t * 1.05, 5), '#565c5e', [s * (B / 2 - 0.1), -0.02, 0], [T - 0.1, 0, 0]); }), farbe: new THREE.Color(TUCH[d.ton % 6]) }; }
    case 'schirm': return { g: vorlage('schirm', (f) => { const r = 1.62; for (let i = 0; i < 8; i++) { const [a, c] = [(i / 8) * Math.PI * 2 + 0.39, ((i + 1) / 8) * Math.PI * 2 + 0.39]; f.marke = EINZEL + M.stoff; const g = new THREE.BufferGeometry(); const [p, q] = [[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(c) * r, 0, Math.sin(c) * r]] as const; g.setAttribute('position', new THREE.Float32BufferAttribute([0, h + 0.12, 0, ...q, ...p, ...p, ...q, q[0], -0.2, q[2], ...p, q[0], -0.2, q[2], p[0], -0.2, p[2]], 3)); g.computeVertexNormals(); f.rein(g, '#ffffff'); f.marke = M.holz; f.rein(new THREE.BoxGeometry(0.03, 0.03, r), '#9a7347', [Math.cos(a) * r / 2, h / 2 - 0.02, Math.sin(a) * r / 2], [0, T - a, 0]); } f.marke = M.holz; f.rolle(0.03, 0.03, h + 2.5, '#9a7347', [0, (h + 0.12 - 2.35) / 2, 0], [0, 0, 0], 8); f.marke = M.stein; f.rolle(0.3, 0.34, 0.12, '#8d8678', [0, -2.29, 0], [0, 0, 0], 10); }), farbe: new THREE.Color(['#e8dcc0', '#b8433a', '#2f6b55', '#d9a13c', '#e8dcc0'][d.ton % 5]) };
    case 'stand': return { g: vorlage(`stand${d.ton}`, (f) => {
      const n = 9; const B = b + 0.3; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { f.marke = i % 2 ? M.stoff : EINZEL + M.stoff; const x = -B / 2 + (i + 0.5) * (B / n); const l = Math.hypot(t / 2 + 0.1, h); f.rein(new THREE.BoxGeometry(B / n, 0.025, l), i % 2 ? HELL : '#ffffff', [x, h / 2, s * (t / 4 + 0.05)], [s * Math.atan2(h, t / 2 + 0.1), 0, 0]); f.rein(new THREE.BoxGeometry(B / n, 0.2, 0.02), i % 2 ? HELL : '#ffffff', [x, -0.1, s * (t / 2 + 0.1)]); }
      f.marke = M.holz; for (const a of [-1, 1]) for (const c of [-1, 1]) f.kasten(a * (b / 2 - 0.05), -1.2, c * (t / 2 - 0.1), 0.08, 2.5, 0.08, '#8a6440');
      const y0 = -2.45; f.kasten(0, y0 + 0.86, 0.5, b - 0.1, 0.05, 1.05, '#a87b4c').kasten(0, y0 + 0.42, 0.98, b - 0.1, 0.8, 0.04, '#96693f').kasten(0, y0 + 0.86, -0.7, b - 0.4, 0.05, 0.5, '#a87b4c');
      // Ware: Zwiebelzöpfe, Obst, Käse, Blumen, Töpfe, Bücher
      for (let i = 0; i < 6; i++) { const x = -b / 2 + 0.38 + i * ((b - 0.76) / 5); f.marke = M.holz; f.kasten(x, y0 + 0.93, 0.5, 0.48, 0.1, 0.86, '#c39a63'); f.marke = M.matt; const sorte = (d.ton + i) % 6; for (let k = 0; k < 16; k++) { const [px, pz] = [x - 0.17 + (k % 4) * 0.115 + z() * 0.03, 0.18 + Math.floor(k / 4) * 0.2 + z() * 0.05]; const y = y0 + 1 + z() * 0.03; if (d.ton % 3 === 0) perle(f, 0.055, ['#c77f3b', '#8c2f3f', '#efe4c8'][k % 3]!, [px, y, pz], [1, 0.95, 1]); else if (sorte === 1) perle(f, 0.055, '#c8321f', [px, y, pz]); else if (sorte === 2) perle(f, 0.06, '#e08a1e', [px, y, pz]); else if (sorte === 3) perle(f, 0.06, '#7fa23a', [px, y, pz], [1, 1.2, 1]); else if (sorte === 4) { if (k % 3 === 0) f.rolle(0.09, 0.09, 0.07, '#e3b04a', [px, y, pz], [0, 0, 0], 10); } else if (k % 2) f.kasten(px, y + 0.02, pz, 0.07, 0.16, 0.12, ['#7a2f3a', '#2f5670', '#46633a', '#c79a3d'][(k >> 1) % 4]!); else perle(f, 0.05, '#7d3f6e', [px, y, pz]); } }
      if (d.ton % 3 === 0) for (let i = 0; i < 7; i++) { const x = -b / 2 + 0.3 + i * ((b - 0.6) / 6); for (let k = 0; k < 7; k++) perle(f, 0.05 - k * 0.003, k % 2 ? '#c77f3b' : '#8c2f3f', [x + (k % 2 ? 0.035 : -0.035), -0.28 - k * 0.075, t / 2 + 0.02]); f.kasten(x, -0.2, t / 2 + 0.02, 0.015, 0.2, 0.015, '#d8c48a'); }
      f.marke = M.licht; for (let i = 0; i < 5; i++) perle(f, 0.05, '#ffcf8a', [-b / 2 + 0.4 + i * ((b - 0.8) / 4), -0.14, t / 2 - 0.05]);
    }), farbe: new THREE.Color(TUCH[d.ton % 6]) };
    case 'tisch': return { g: vorlage('tisch', tisch) };
    case 'bank': return { g: vorlage('bank', (f) => { f.marke = M.metall; for (const s of [-1, 1]) { f.kasten(s * 0.72, 0.23, 0, 0.06, 0.46, 0.06, '#2a302d').kasten(s * 0.72, 0.43, 0.02, 0.05, 0.05, 0.56, '#2a302d').kasten(s * 0.72, 0.03, 0, 0.06, 0.05, 0.52, '#2a302d'); f.rein(new THREE.BoxGeometry(0.05, 0.5, 0.05), '#2a302d', [s * 0.72, 0.66, -0.27], [-0.18, 0, 0]); } f.marke = M.holz; for (let i = 0; i < 5; i++) f.kasten(0, 0.475, -0.2 + i * 0.105, b, 0.035, 0.085, '#8d5f38'); for (let i = 0; i < 3; i++) f.rein(new THREE.BoxGeometry(b, 0.085, 0.03), '#8d5f38', [0, 0.6 + i * 0.115, -0.265 - i * 0.02], [-0.18, 0, 0]); }) };
    case 'kiste': return { g: vorlage(`kiste${d.ton}`, (f) => { f.marke = M.holz; if (d.ton === 2) { f.rolle(0.42, 0.42, 1, '#8a5a34', [0, 0.5, 0], [0, 0, 0], 14); f.rolle(0.47, 0.47, 0.46, '#94643b', [0, 0.5, 0], [0, 0, 0], 14); f.marke = M.metall; for (const y of [0.12, 0.3, 0.7, 0.88]) f.rolle(y < 0.2 || y > 0.8 ? 0.44 : 0.49, y < 0.2 || y > 0.8 ? 0.44 : 0.49, 0.05, '#54585a', [0, y, 0], [0, 0, 0], 14); } else { f.kasten(0, h / 2, 0, b - 0.1, h - 0.06, t - 0.1, '#6e4a2b'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 0.1 + i * 0.2; f.kasten(0, y, s * (t / 2 - 0.03), b, 0.17, 0.035, i % 2 ? '#a87c4d' : '#9b7044').kasten(s * (b / 2 - 0.03), y, 0, 0.035, 0.17, t, i % 2 ? '#9b7044' : '#a87c4d'); } for (let i = 0; i < 5; i++) f.kasten(-b / 2 + 0.11 + i * 0.22, h - 0.02, 0, 0.2, 0.04, t, i % 2 ? '#b08655' : '#a2774a'); } }) };
    case 'kuebel': return { g: vorlage(`kuebel${d.ton}`, (f) => { f.marke = M.stein; f.rolle(0.7, 0.55, 0.62, '#b3a68f', [0, 0.31, 0], [0, 0, 0], 12).rolle(0.74, 0.74, 0.13, '#c0b39b', [0, 0.68, 0], [0, 0, 0], 12); f.marke = M.matt; f.rolle(0.62, 0.62, 0.02, '#3a2a1c', [0, 0.745, 0], [0, 0, 0], 12); strauch(f, 0, 0.85, 0, 0.55, ['#d8425c', '#e6b23a', '#b05ac2', null][d.ton % 4]!, 9); }) };
    case 'mauer': return { g: vorlage(`mauer${Math.round(b)}${Math.round(h * 4)}`, (f) => { f.marke = M.stein; const [nx, ny] = [Math.round(b / 0.55), Math.max(1, Math.round(h / 0.3))]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (j === ny - 1 && z() < 0.12) continue; const w = b / nx; f.rein(new THREE.BoxGeometry(w * (0.92 + z() * 0.1), (h / ny) * (0.94 + z() * 0.08), t * (0.86 + z() * 0.16)), ton('#a99b83', 0.8 + z() * 0.35), [-b / 2 + (i + 0.5 + (j % 2 ? 0.2 : -0.15)) * w, ((j + 0.5) * h) / ny, (z() - 0.5) * 0.04], [(z() - 0.5) * 0.05, (z() - 0.5) * 0.08, (z() - 0.5) * 0.04]); } f.marke = M.gruen; for (let i = 0; i < 4; i++) f.rein(new THREE.IcosahedronGeometry(0.18 + z() * 0.14, 1), '#4f7434', [(z() - 0.5) * b, h * 0.9 * z(), (z() < 0.5 ? -1 : 1) * t * 0.45], [0, 0, 0], [1.3, 1, 0.5]); }) };
    case 'becken': return { g: vorlage(`becken${b}`, (f) => { const r = b / 2; f.marke = M.stein; f.rein(new THREE.LatheGeometry([[r * 1.02, 0], [r * 1.02, 0.12], [r * 0.94, 0.16], [r * 0.92, h * 0.6], [r, h * 0.82], [r, h], [r * 0.86, h], [r * 0.84, h * 0.8], [r * 0.82, 0.1]].map(([a, c]) => new THREE.Vector2(a, c)), 16), '#b9ab92'); f.marke = M.wasser; f.rolle(r * 0.85, r * 0.85, 0.02, '#20383a', [0, h * 0.78, 0], [0, 0, 0], 24); }) };
    case 'sockel': return { g: vorlage(`sockel${b}${t}${h}`, (f) => { f.marke = M.stein; f.kasten(0, 0.14, 0, b + 0.9, 0.28, t + 0.9, '#8f8778').kasten(0, 0.38, 0, b + 0.45, 0.22, t + 0.45, '#9a9182').kasten(0, h * 0.5 + 0.2, 0, b * 0.86, h - 0.55, t * 0.86, '#a79d8b').kasten(0, h - 0.13, 0, b, 0.26, t, '#b0a693').kasten(0, 0.6, 0, b * 0.95, 0.24, t * 0.95, '#a0968a'); }) };
    case 'saeule': return { g: vorlage(`saeule${b.toFixed(1)}${d.ton}`, (f) => { const r = b / 2; f.marke = M.matt; f.rolle(r, r, h - 0.62, '#cfc7b4', [0, (h - 0.62) / 2 + 0.18, 0], [0, 0, 0], 22).rolle(r * 1.06, r * 1.1, 0.22, '#4d5a4e', [0, 0.11, 0], [0, 0, 0], 22).rolle(r * 1.12, r * 1.05, 0.16, '#3f5a49', [0, h - 0.4, 0], [0, 0, 0], 22); f.marke = M.metall; f.rein(new THREE.SphereGeometry(r * 1.02, 18, 8, 0, 6.3, 0, 1.6), '#4f7261', [0, h - 0.33, 0], [0, 0, 0], [1, 0.42, 1]); f.rolle(0.02, 0.05, 0.3, '#c9a24a', [0, h + 0.08, 0], [0, 0, 0], 8); f.marke = M.matt; const farben = ['#c2402f', '#e9c04a', '#1f4f74', '#efe6d2', '#2e6b52', '#e07d9b', '#1d1d22', '#d97a2b']; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; const w = 0.7 / r / 1.6; for (const [y, hh] of [[1.02 + z() * 0.06, 1.25], [2.2 + z() * 0.05, 0.9]] as const) { const c = farben[(i * 3 + d.ton * 2 + (y > 2 ? 5 : 0)) % 8]!; const c2 = farben[(i * 5 + d.ton + 3) % 8]!; f.rein(new THREE.CylinderGeometry(r + 0.012, r + 0.012, hh, 5, 1, true, a, w), c, [0, y, 0]); f.rein(new THREE.CylinderGeometry(r + 0.016, r + 0.016, hh * 0.12, 5, 1, true, a + w * 0.12, w * 0.76), c2 === c ? '#fff6e0' : c2, [0, y + hh * 0.3, 0]); f.rein(new THREE.CylinderGeometry(r + 0.016, r + 0.016, hh * 0.3, 5, 1, true, a + w * 0.2, w * (0.3 + z() * 0.3)), c2 === c ? '#fff6e0' : c2, [0, y - hh * 0.05, 0]); for (let k = 0; k < 3; k++) f.rein(new THREE.CylinderGeometry(r + 0.016, r + 0.016, 0.03, 5, 1, true, a + w * 0.15, w * (0.4 + z() * 0.3)), '#f5eedd', [0, y - hh * (0.3 + k * 0.05), 0]); } } }) };
    case 'karren': return { g: vorlage(`karren${d.ton}`, (f) => { f.marke = M.holz; f.kasten(0, 0.72, 0, b - 0.3, 0.08, t - 0.3, '#8a6138'); for (const s of [-1, 1]) f.kasten(0, 0.9, s * (t / 2 - 0.16), b - 0.3, 0.3, 0.04, '#a1764a').kasten(s * (b / 2 - 0.17), 0.9, 0, 0.04, 0.3, t - 0.3, '#a1764a'); for (const s of [-1, 1]) { f.rein(new THREE.TorusGeometry(0.46, 0.04, 6, 20), '#6b4a2c', [0.35, 0.47, s * (t / 2 - 0.06)]); for (let i = 0; i < 5; i++) f.rein(new THREE.BoxGeometry(0.88, 0.035, 0.035), '#8a6138', [0.35, 0.47, s * (t / 2 - 0.06)], [0, 0, i * 0.628]); f.rein(new THREE.BoxGeometry(1.1, 0.05, 0.05), '#8a6138', [-b / 2 - 0.2, 0.66, s * 0.42], [0, 0, 0.2]); f.kasten(-b / 2 + 0.3, 0.34, s * 0.5, 0.06, 0.68, 0.06, '#8a6138'); } for (let i = 0; i < 4; i++) strauch(f, -1 + i * 0.64, 1.05, 0, 0.36, ['#d8425c', '#e6b23a', '#f0ead8', '#b05ac2'][(i + d.ton) % 4]!, 5); }) };
    case 'auto': if (d.ton === STREIFE) return { g: vorlage('streife', (f) => { autoForm(f, 1); streife(f, M); f.marke = M.matt; for (const s of ['links', 'rechts'] as const) klotzschrift(f, 'POLIZEI', 0.05, 0.7, s === 'rechts' ? 0.917 : -0.917, 0.026, s, '#ffffff'); klotzschrift(f, 'POLIZEI', -2.24, 0.78, 0, 0.02, 'hinten', '#1f55a8'); }), farbe: new THREE.Color('#e9ebec') };
      return { g: vorlage(`auto${d.nr % 3}`, (f) => autoForm(f, d.nr % 3)), farbe: new THREE.Color(LACK[d.ton % 7]) };
    case 'laterne': return { g: vorlage(`laterne${h.toFixed(1)}`, (f) => { f.marke = M.metall; const c = '#26302c'; f.rolle(0.1, 0.17, 0.5, c, [0, 0.25, 0], [0, 0, 0], 8).rolle(0.13, 0.13, 0.06, c, [0, 0.52, 0], [0, 0, 0], 8).rolle(0.045, 0.07, h - 1.3, c, [0, (h - 1.3) / 2 + 0.5, 0], [0, 0, 0], 8).rolle(0.08, 0.05, 0.1, c, [0, h - 0.78, 0], [0, 0, 0], 8); f.rein(new THREE.BoxGeometry(0.5, 0.03, 0.03), c, [0, h - 0.95, 0]); f.marke = M.licht; f.rolle(0.17, 0.1, 0.42, '#ffd9a0', [0, h - 0.5, 0], [0, 0, 0], 4); f.marke = M.metall; for (let i = 0; i < 4; i++) { const a = i * T; f.rein(new THREE.BoxGeometry(0.02, 0.44, 0.02), c, [Math.sin(a) * 0.14, h - 0.5, Math.cos(a) * 0.14], [Math.cos(a) * 0.17, 0, -Math.sin(a) * 0.17]); } f.rolle(0.05, 0.24, 0.17, c, [0, h - 0.2, 0], [0, 0, 0], 4).rolle(0.012, 0.03, 0.14, c, [0, h - 0.06, 0], [0, 0, 0], 6); }) };
    case 'theke': return { g: vorlage(`theke${d.ton}`, (f) => theke(f, d.ton, b, t, h)) };
    default: return null;
  }
}
function theke(f: Form, art: number, b: number, t: number, h: number) {
  if (art === 0) {
    // Der Rost: Trommelgrill mit Glut, Rauchabzug und einer langen Reihe Bratwürste
    f.marke = M.metall; f.rein(new THREE.CylinderGeometry(0.42, 0.42, b, 16, 1, false, Math.PI / 2, Math.PI).rotateZ(T).rotateX(Math.PI), '#2d2a28', [0, h - 0.16, 0], [0, 0, 0], [1, 0.8, 1]); for (const s of [-1, 1]) for (const q of [-1, 1]) f.kasten(s * (b / 2 - 0.15), 0.35, q * 0.26, 0.05, 0.7, 0.05, '#3b3936');
    f.marke = M.licht; f.kasten(0, h - 0.13, 0, b - 0.1, 0.02, 0.7, '#ff5a1a');
    f.marke = M.metall; for (let i = 0; i < 26; i++) f.kasten(-b / 2 + 0.08 + i * 0.074, h - 0.03, 0, 0.012, 0.012, 0.78, '#6d7072');
    f.marke = M.matt; for (let i = 0; i < 18; i++) for (const q of [-0.18, 0.18]) f.rein(new THREE.CapsuleGeometry(0.026, 0.26, 3, 7), ['#a8602c', '#8d4a20', '#b97538'][(i + (q > 0 ? 1 : 0)) % 3]!, [-b / 2 + 0.16 + i * 0.1, h, q + (i % 2) * 0.02], [T, 0, 0.1 * (i % 3 - 1)]);
    f.marke = M.matt; f.rolle(0.05, 0.05, 0.2, '#e8b41e', [b / 2 + 0.22, h + 0.06, 0.1], [0, 0, 0], 8).kasten(b / 2 + 0.3, h - 0.12, 0, 0.5, 0.05, 0.7, '#a87b4c'); for (let i = 0; i < 5; i++) perle(f, 0.09, '#d9a45a', [b / 2 + 0.2 + (i % 2) * 0.17, h - 0.02 + (i > 2 ? 0.08 : 0), -0.24 + (i % 3) * 0.15], [1.3, 0.7, 0.8]);
    f.marke = M.stoff; for (let i = 0; i < 8; i++) f.kasten(-b / 2 + (i + 0.5) * (b / 8), 0.55, t / 2 + 0.06, b / 8, 0.6, 0.02, i % 2 ? '#f3ead8' : '#c8463a');
  } else if (art === 1) {
    f.marke = M.lack; f.kasten(0, 0.5, 0, b, 0.86, t, '#f4d9dc').kasten(0, 0.16, 0, b + 0.02, 0.16, t + 0.02, '#e79aa6'); f.marke = M.metall; f.kasten(0, h - 0.06, 0, b + 0.06, 0.05, t + 0.06, '#c9cfd1');
    const eis = ['#f6ead0', '#6b3f28', '#e88aa2', '#b9d98a', '#f3d36b', '#9b6ab0', '#f4f1ea', '#c98a4a']; for (let i = 0; i < 8; i++) { const [x, zz] = [-b / 2 + 0.28 + (i % 4) * 0.48, i < 4 ? -0.18 : 0.18]; f.marke = M.metall; f.rolle(0.17, 0.17, 0.05, '#9aa3a6', [x, h - 0.02, zz], [0, 0, 0], 12); f.marke = M.matt; perle(f, 0.15, eis[i]!, [x, h + 0.01, zz], [1, 0.55, 1]); }
    f.marke = M.glas; f.rein(new THREE.BoxGeometry(b, 0.34, 0.015), '#bcd6dc', [0, h + 0.18, t / 2], [-0.35, 0, 0]); f.marke = M.metall; for (const s of [-1, 1]) for (const q of [-1, 1]) f.rolle(0.02, 0.02, 1.5, '#e9e4d6', [s * (b / 2 - 0.04), h + 0.75, q * (t / 2 - 0.04)], [0, 0, 0], 6);
    for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { f.marke = M.stoff; f.rein(new THREE.BoxGeometry((b + 0.5) / 9, 0.025, 0.72), i % 2 ? '#f7f0e2' : '#e8748a', [-(b + 0.5) / 2 + (i + 0.5) * ((b + 0.5) / 9), h + 1.62, q * 0.33], [q * 0.38, 0, 0]); }
    f.marke = M.matt; for (const s of [-1, 1]) { f.rein(new THREE.ConeGeometry(0.13, 0.42, 10), '#d59a55', [s * (b / 2 - 0.2), h + 1.95, 0], [Math.PI, 0, 0]); perle(f, 0.15, s > 0 ? '#e88aa2' : '#f6ead0', [s * (b / 2 - 0.2), h + 2.2, 0]); }
    f.marke = M.metall; for (const s of [-1, 1]) f.rein(new THREE.TorusGeometry(0.3, 0.035, 6, 18), '#3a3f42', [s * 0.6, 0.3, t / 2 + 0.05]);
  } else {
    // Kleiderstange mit Hoodies und Hosen, daneben Schuhe auf einer Kiste
    f.marke = M.metall; for (const s of [-1, 1]) f.rolle(0.02, 0.02, 1.6, '#2c3130', [s * (b / 2), 0.8, 0], [0, 0, 0], 6).kasten(s * (b / 2), 0.03, 0, 0.05, 0.04, 0.6, '#2c3130'); f.rolle(0.018, 0.018, b, '#8d9599', [0, 1.6, 0], [0, 0, T], 6);
    f.marke = M.stoff; const farb = ['#e0653a', '#2d3b52', '#d9c9a4', '#4d7a5a', '#1f1f24', '#b23f55', '#5a88b0', '#c9a03a', '#6d5a8a', '#e8e2d2']; for (let i = 0; i < 13; i++) { const x = -b / 2 + 0.14 + i * 0.143; f.rein(new THREE.BoxGeometry(0.075, 0.62 + (i % 3) * 0.08, 0.46), farb[(i * 7) % 10]!, [x, 1.2 - (i % 3) * 0.04, 0], [0, 0.12 * ((i % 3) - 1), 0]); f.rein(new THREE.BoxGeometry(0.065, 0.13, 0.5), farb[(i * 7) % 10]!, [x, 1.46, 0]); }
    f.marke = M.holz; f.kasten(b / 2 + 0.55, 0.25, 0, 0.7, 0.5, 0.6, '#a87b4c'); f.marke = M.matt; for (let i = 0; i < 3; i++) for (const q of [-0.05, 0.05]) f.rein(new THREE.CapsuleGeometry(0.045, 0.16, 3, 7), ['#f3efe4', '#e0653a', '#1f1f24'][i]!, [b / 2 + 0.32 + i * 0.22, 0.55, q], [T, 0, 0]);
  }
}
export const LACK = ['#a8392d', '#e6e2d8', '#2f5f86', '#33383d', '#5f7f5a', '#c79f45', '#8d9aa5'];
const ZEICHENBILD: Record<string, string> = { A: '0e11111f111111', X: '11110a040a1111', I: '0e04040404040e', S: '0f10100e01011e', M: '111b1515111111', O: '0e11111111110e', N: '11191513111111', P: '1e11111e101010', B: '1e11111e11111e', H: '1111111f111111', F: '1f10101e101010', '1': '040c040404040e', L: '1010101010101f', Z: '1f01020408101f', E: '1f10101e10101f' };
/** Schrift aus kleinen Klötzchen, mittig um (x, y). `seite` ist die Richtung, aus der man sie liest. */
export function klotzschrift(f: Form, text: string, x: number, y: number, z: number, punkt: number, seite: 'links' | 'rechts' | 'vorn' | 'hinten', farbe: string) {
  const breit = text.length * 6 - 1;
  [...text].forEach((c, n) => {
    if (c === ' ') return;
    const zeilen = c === 'T' ? [31, 4, 4, 4, 4, 4, 4] : ZEICHENBILD[c]!.match(/../g)!.map((q) => parseInt(q, 16));
    zeilen.forEach((b, r) => {
      for (let i = 0; i < 5; i++) {
        if (!(b & (16 >> i))) continue;
        let l = 1; while (i + l < 5 && b & (16 >> (i + l))) l++;
        const u = (n * 6 + i + l / 2 - breit / 2) * punkt;
        const h = y + (3 - r) * punkt;
        if (seite === 'rechts') f.kasten(x + u, h, z, l * punkt, punkt, 0.012, farbe); else if (seite === 'links') f.kasten(x - u, h, z, l * punkt, punkt, 0.012, farbe);
        else f.kasten(x, h, z + (seite === 'vorn' ? -u : u), 0.012, punkt, l * punkt, farbe);
        i += l;
      }
    });
  });
}
const lageVon = (d: { x: number; z: number; c: number; s: number }, y: number) => new THREE.Matrix4().compose(new THREE.Vector3(d.x, y, d.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(d.s, d.c)), new THREE.Vector3(1, 1, 1));
/** Zwei Lagen je Stadtstück: Dachkram sieht man von weitem, Tische nicht. */
/**
 * Kleinkram gibt es nur rings um den Helden: Die ganze Stadt auf einmal waren 250 MB, und daran ist das iPad beim Laden gescheitert.
 * Jedes Stück wird gestempelt, wenn man in seine Nähe kommt, und wieder vergessen, wenn man weit weg ist.
 */
export type Nahes = { stellen(x: number, z: number): void; netze(): number };
/** Eine Kugel um alle Ecken, in einem einzigen Durchgang. */
function kugelUm(p: Float32Array): THREE.Sphere {
  let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
}
function nahesBauen(stoff: THREE.Material, wurzel: THREE.Object3D, stuecke: Map<string, Ding[]>, S: number): Nahes {
  const [SEHEN, BAUEN, WEG] = [150, 178, 235];
  /** So lange darf das Bauen je Bild dauern, in Millisekunden. Ein ganzes Stück auf einmal waren bis zu hundert: Daran ruckelte das Laufen. */
  const JE_BILD = 1.6;
  const alle = [...stuecke].map(([k, dinge]) => { const [i, j] = k.split(',').map(Number) as [number, number]; return { x0: i * S, z0: j * S, dinge, netz: null as THREE.Mesh | null, d: 0 }; });
  // Alle Vorlagen entstehen hinter dem Ladebalken. Ein einziges Auto kostet sonst mitten im Lauf ein paar Bilder.
  for (const q of alle) for (const d of q.dinge) vorlageFuer(d);
  type Stueck = (typeof alle)[number];
  let bau: { q: Stueck; h: Haufen; i: number; ecke: number } | null = null;
  const beginnen = (q: Stueck) => {
    let [ecken, index] = [0, 0];
    for (const d of q.dinge) { const v = vorlageFuer(d); if (v) { const g = giessen(v.g); ecken += g.g.length; index += g.i.length; } }
    return { q, h: new Haufen({ ecken, index }), i: 0, ecke: 0 };
  };
  let [vx, vz] = [1e9, 1e9];
  return {
    netze: () => alle.filter((q) => q.netz).length,
    stellen(x, z) {
      // Nach einem Sprung quer durch die Stadt darf das Bauen einmal stocken, beim Laufen nie.
      const gesprungen = Math.hypot(x - vx, z - vz) > 60;
      [vx, vz] = [x, z];
      for (const q of alle) {
        q.d = Math.hypot(Math.max(q.x0 - x, 0, x - q.x0 - S), Math.max(q.z0 - z, 0, z - q.z0 - S));
        if (q.netz) { q.netz.visible = q.d < SEHEN; if (q.d > WEG) { wurzel.remove(q.netz); q.netz.geometry.dispose(); q.netz = null; } }
      }
      const bis = performance.now() + (gesprungen ? 400 : JE_BILD);
      if (bau && (gesprungen || bau.q.d > WEG)) bau = null;
      do {
        if (!bau) {
          let naechstes: Stueck | null = null;
          for (const q of alle) if (!q.netz && q.d < BAUEN && (!naechstes || q.d < naechstes.d)) naechstes = q;
          if (!naechstes) return;
          bau = beginnen(naechstes);
        }
        const { q, h } = bau;
        while (bau.i < q.dinge.length && performance.now() < bis) {
          const d = q.dinge[bau.i]!; const v = vorlageFuer(d);
          if (v) { const n = giessen(v.g).g.length; bau.ecke = h.stempeln(v.g, lageVon(d, d.y0), v.farbe, bau.ecke, 1500); if (bau.ecke < n) continue; }
          bau.i += 1; bau.ecke = 0;
        }
        if (bau.i < q.dinge.length) return;
        const g = h.fertig(); g.boundingSphere = kugelUm(g.attributes['position']!.array as Float32Array);
        const n = new THREE.Mesh(g, stoff); n.castShadow = n.receiveShadow = true; n.matrixAutoUpdate = false; n.visible = q.d < SEHEN;
        q.netz = n; wurzel.add(n); bau = null;
      } while (performance.now() < bis);
    },
  };
}
export function dingeBauen(stoff: THREE.Material, wurzel: THREE.Object3D) {
  const S = 88;
  const fern = new Map<string, Haufen>();
  const nah = new Map<string, Ding[]>();
  const h = (m: Map<string, Haufen>, x: number, zz: number) => { const k = `${Math.floor(x / S)},${Math.floor(zz / S)}`; let q = m.get(k); if (!q) m.set(k, (q = new Haufen())); return q; };
  const WEIT = new Set(['kamin', 'gaube', 'stand', 'schirm', 'saeule', 'sockel', 'markise', 'becken', 'container', 'kissen', 'balken', 'podest', 'block', 'wagon', 'turm', 'steg']);
  for (const d of DINGE) {
    if (!WEIT.has(d.art)) { const k = `${Math.floor(d.x / S)},${Math.floor(d.z / S)}`; const q = nah.get(k); if (q) q.push(d); else nah.set(k, [d]); continue; }
    const v = vorlageFuer(d); if (v) h(fern, d.x, d.z).stempeln(v.g, lageVon(d, d.y0), v.farbe);
  }
  // Wimpelketten und ihre Pfosten
  for (const s of SEILE) {
    const f = new Form();
    const [dx, dy, dz] = [(s.bx - s.ax) / s.lang, (s.by - s.ay) / s.lang, (s.bz - s.az) / s.lang];
    const gier = Math.atan2(-dz, dx);
    const m = seilPunkt(s, 0.5);
    f.marke = M.metall; f.rein(new THREE.CylinderGeometry(0.018, 0.018, s.lang, 5), '#d8d2c4', [m.x, m.y, m.z], [0, 0, 0]);
    const g = f.fertig(); g.dispose();
    const seil = new Form(); seil.marke = M.matt; seil.rein(new THREE.CylinderGeometry(0.02, 0.02, s.lang, 5).rotateZ(T), '#3a3632');
    const dreh = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx, dy, dz)));
    const ziel = h(fern, m.x, m.z);
    ziel.stempeln(seil.fertig(), dreh.clone().setPosition(m.x, m.y, m.z));
    const w = new Form(); w.marke = M.stoff;
    for (let i = 1; i < s.lang / 0.85 - 1; i++) { const p = seilPunkt(s, (i * 0.85) / s.lang); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-0.26, 0, 0, 0.26, 0, 0, 0, -0.55, 0.05 * Math.sin(i * 1.7)], 3)); q.computeVertexNormals(); w.rein(q, TUCH[i % 6]!, [p.x, p.y - 0.03, p.z], [0, gier, 0]); }
    if (!w.leer) ziel.stempeln(w.fertig(), new THREE.Matrix4());
    for (const [x, y, zz] of [[s.ax, s.ay, s.az], [s.bx, s.by, s.bz]] as const) { const p = new Form(); p.marke = M.holz; p.rolle(0.06, 0.09, 3.4, '#7d5836', [0, -1.6, 0], [0, 0, 0], 8); p.marke = M.metall; p.rolle(0.1, 0.1, 0.1, '#d9a13c', [0, 0.12, 0], [0, 0, 0], 8); h(fern, x, zz).stempeln(p.fertig(), new THREE.Matrix4().makeTranslation(x, y, zz)); }
  }
  // Ausleger und Fahnenmasten
  for (const q of STANGEN) {
    // Die Recks der Parcours zeichnet `radZierat` samt Pfosten.
    if (q.reck) continue;
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(-q.az, q.ax)).setPosition(q.x, q.y, q.z);
    h(fern, q.x, q.z).stempeln(vorlage(`stange${q.fahne}${q.ton}${q.lang.toFixed(1)}`, (f) => {
      f.marke = M.metall; f.rolle(0.045, 0.045, q.lang, '#2c3130', [q.lang / 2, 0, 0], [0, 0, T], 8).kugel(0.08, '#d9a13c', [q.lang + 0.04, 0, 0], [1, 1, 1], [0, 0, 0], 8).kasten(0.02, 0, 0, 0.05, 0.5, 0.16, '#2c3130'); f.rein(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 5), '#2c3130', [0.42, -0.36, 0], [0, 0, -0.86]);
      // Gelbe Griffbandagen: Hier kann man sich festhalten.
      f.marke = M.stoff; for (const x of [0.5, 0.66]) f.rolle(0.052, 0.052, 0.1, '#ffc24a', [q.lang * x, 0, 0], [0, 0, T], 8);
      if (q.fahne) { for (let i = 0; i < 6; i++) f.rein(new THREE.BoxGeometry(0.5, 0.36, 0.015), i < 3 ? TUCH[q.ton % 6]! : HELL, [q.lang - 0.45, -0.24 - i * 0.35, Math.sin(i * 0.9) * 0.05], [Math.cos(i * 0.9) * 0.14, 0, 0]); }
      else { f.marke = M.metall; for (const x of [-0.24, 0.24]) f.rolle(0.01, 0.01, 0.34, '#2c3130', [q.lang - 0.5 + x, -0.17, 0], [0, 0, 0], 4); f.marke = M.matt; f.rolle(0.42, 0.42, 0.05, ['#1f4a3a', '#7a2a24', '#24394f', '#4c3420', '#c9a24a', '#5a2f4a'][q.ton % 6]!, [q.lang - 0.5, -0.74, 0], [T, 0, 0], 22); f.marke = M.metall; f.rein(new THREE.TorusGeometry(0.42, 0.03, 6, 24), '#d9a13c', [q.lang - 0.5, -0.74, 0]); for (const s of [-1, 1]) zeichen(f, q.ton % 6, q.lang - 0.5, -0.74, s * 0.035); }
    }), m);
  }
  zierat((x, zz) => h(fern, x, zz));
  radZierat(M, (x, zz, f, m) => h(fern, x, zz).stempeln(f.fertig(), m));
  const netze = (m: Map<string, Haufen>) => [...m.values()].map((q) => { const n = new THREE.Mesh(q.fertig(), stoff); n.castShadow = n.receiveShadow = true; n.matrixAutoUpdate = false; return n; });
  const f = netze(fern);
  VOR.clear();
  return { fern: f, nah: nahesBauen(stoff, wurzel, nah, S) };
}
/** Goldene Zeichen auf den Zunftschildern: Brezel, Schlüssel, Kanne, Schere, Stern, Ginkgo. */
function zeichen(f: Form, art: number, x: number, y: number, zz: number) {
  f.marke = M.metall; const c = art === 4 ? '#5a2f14' : '#e7bd5a';
  if (art === 0) { f.rein(new THREE.TorusGeometry(0.1, 0.03, 6, 14), c, [x - 0.1, y + 0.05, zz]).rein(new THREE.TorusGeometry(0.1, 0.03, 6, 14), c, [x + 0.1, y + 0.05, zz]).rein(new THREE.TorusGeometry(0.17, 0.03, 6, 14, Math.PI), c, [x, y - 0.02, zz], [0, 0, Math.PI]); }
  else if (art === 1) f.rein(new THREE.TorusGeometry(0.09, 0.028, 6, 14), c, [x - 0.15, y, zz]).kasten(x + 0.08, y, zz, 0.34, 0.045, 0.02, c).kasten(x + 0.2, y - 0.06, zz, 0.04, 0.1, 0.02, c).kasten(x + 0.12, y - 0.05, zz, 0.04, 0.08, 0.02, c);
  else if (art === 2) f.rolle(0.09, 0.14, 0.3, c, [x, y - 0.02, zz], [0, 0, 0], 10).rein(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI), c, [x + 0.12, y - 0.02, zz], [0, 0, -T]).kugel(0.04, c, [x, y + 0.17, zz]);
  else if (art === 3) { for (const s of [-1, 1]) f.rein(new THREE.BoxGeometry(0.045, 0.4, 0.02), c, [x + s * 0.05, y + 0.04, zz], [0, 0, s * 0.35]).rein(new THREE.TorusGeometry(0.06, 0.02, 5, 12), c, [x + s * 0.13, y - 0.19, zz]); }
  else if (art === 4) for (let i = 0; i < 5; i++) f.rein(new THREE.ConeGeometry(0.065, 0.24, 4), c, [x - Math.sin(i * 1.2566) * 0.11, y + Math.cos(i * 1.2566) * 0.11, zz], [0, 0, i * 1.2566], [1, 1, 0.3]);
  else f.rein(new THREE.CircleGeometry(0.22, 16, 0.4, 2.35), c, [x, y - 0.1, zz + Math.sign(zz) * 0.006], [0, zz < 0 ? Math.PI : 0, 0]).kasten(x, y - 0.16, zz, 0.025, 0.18, 0.02, c);
}

const HAUS1 = (name: string, i = 0): Haus => HAEUSER.filter((h) => h.name === name)[i]!;
/** Was die Wahrzeichen unverwechselbar macht: Säulen, Uhren, Wetterhähne, Treppen. */
function zierat(ziel: (x: number, z: number) => Haufen) {
  const an = (h: Haus, bau: (f: Form) => void) => { const f = new Form(); bau(f); ziel(h.x, h.z).stempeln(f.fertig(), lageVon(h, 0)); };
  const saeule = (f: Form, x: number, zz: number, y0: number, h: number, r: number, c = '#d8cbb0') => { f.marke = M.stein; f.rolle(r * 0.86, r, h - 0.5, c, [x, y0 + h / 2, zz], [0, 0, 0], 16).kasten(x, y0 + 0.13, zz, r * 2.5, 0.26, r * 2.5, c).kasten(x, y0 + h - 0.12, zz, r * 2.6, 0.24, r * 2.6, c); f.rein(new THREE.TorusGeometry(r * 0.98, r * 0.16, 6, 16), c, [x, y0 + 0.32, zz], [T, 0, 0]); f.rein(new THREE.TorusGeometry(r * 0.9, r * 0.14, 6, 16), c, [x, y0 + h - 0.32, zz], [T, 0, 0]); };
  const uhr = (f: Form, x: number, y: number, zz: number, r: number, dreh: number) => { const p = (a: number, b: number, c: number): [number, number, number] => [x + a * Math.cos(dreh) + c * Math.sin(dreh), y + b, zz - a * Math.sin(dreh) + c * Math.cos(dreh)]; f.marke = M.matt; f.rein(new THREE.CylinderGeometry(r, r, 0.1, 28).rotateX(T), '#1c2a3a', p(0, 0, 0.03), [0, dreh, 0]); f.marke = M.metall; f.rein(new THREE.TorusGeometry(r, r * 0.06, 6, 32), '#e2b64a', p(0, 0, 0.08), [0, dreh, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; f.rein(new THREE.BoxGeometry(r * 0.07, r * 0.2, 0.03).rotateZ(-a), '#e2b64a', p(Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.09), [0, dreh, 0]); } for (const [a, l] of [[0.95, 0.72], [5.4, 0.5]] as const) f.rein(new THREE.BoxGeometry(r * 0.06, r * l, 0.03).translate(0, (r * l) / 2, 0).rotateZ(-a), '#f2cf6b', p(0, 0, 0.11), [0, dreh, 0]); };
  const spitze = (h: Haus, hahn = false) => an(h, (f) => { const y = h.hoch; f.marke = M.metall; f.rolle(0.04, 0.08, 1.6, '#c9a24a', [0, y + 0.6, 0], [0, 0, 0], 8).kugel(0.24, '#e2b64a', [0, y + 0.9, 0], [1, 1, 1], [0, 0, 0], 12); if (hahn) f.kasten(0, y + 1.7, 0, 0.9, 0.05, 0.05, '#e2b64a').rein(new THREE.ConeGeometry(0.18, 0.5, 4), '#e2b64a', [0.45, y + 1.85, 0], [0, 0, -T]).kugel(0.18, '#e2b64a', [-0.1, y + 1.9, 0], [1.5, 1, 0.4]); });
  // Nationaltheater: acht hohe Säulen, Freitreppe, Figurengiebel
  const nt = HAUS1('Nationaltheater', 1);
  an(nt, (f) => { const v = nt.t / 2; for (let i = 0; i < 8; i++) saeule(f, -nt.b / 2 + 1.7 + i * ((nt.b - 3.4) / 7), v + 0.75, 0.55, 15.2, 0.62); f.marke = M.stein; for (let i = 0; i < 4; i++) f.kasten(0, 0.07 + i * 0.14, v + 0.9 - i * 0.02, nt.b + 1.6 - i * 0.5, 0.14, 3.2 - i * 0.5, '#b7ab96'); f.kasten(0, 16.2, v + 0.6, nt.b + 0.8, 1.1, 1.9, '#d8cbb0').kasten(0, 16.95, v + 0.7, nt.b + 1.3, 0.3, 2.3, '#e0d4bb'); for (let i = 0; i < 26; i++) f.kasten(-nt.b / 2 + 0.6 + i * ((nt.b - 1.2) / 25), 16.7, v + 1.62, 0.4, 0.2, 0.16, '#e0d4bb'); });
  // Römisches Haus und Neues Museum: kleine Tempelfront
  const rh = HAUS1('Römisches Haus'); an(rh, (f) => { for (let i = 0; i < 4; i++) saeule(f, -rh.b / 2 + 0.9 + i * ((rh.b - 1.8) / 3), rh.t / 2 + 0.5, rh.y0 + 0.3, rh.h - rh.y0 - 0.3, 0.42, '#e4dac4'); f.marke = M.stein; for (let i = 0; i < 3; i++) f.kasten(0, rh.y0 + 0.05 + i * 0.12, rh.t / 2 + 0.6, rh.b + 0.8 - i * 0.4, 0.12, 2 - i * 0.4, '#b7ab96'); });
  const nm = HAUS1('Neues Museum', 1); an(nm, (f) => { for (let i = 0; i < 6; i++) saeule(f, -nm.b / 2 + 1 + i * ((nm.b - 2) / 5), nm.t / 2 + 0.5, 5.2, 11.4, 0.45); f.marke = M.stein; f.kasten(0, 5, nm.t / 2 + 0.5, nm.b + 0.6, 0.4, 1.5, '#c9bda5'); for (let i = 0; i < 6; i++) f.kasten(0, 0.08 + i * 0.16, nm.t / 2 + 1.8 - i * 0.3, 9 - i * 0.5, 0.16, 3 - i * 0.45, '#b7ab96'); });
  neuZierat(M, an, (x, zz, bau) => { const f = new Form(); bau(f); if (!f.leer) ziel(x, zz).stempeln(f.fertig(), new THREE.Matrix4()); }, saeule, uhr);
  // Uhren
  const rt = HAUS1('Rathausturm'); an(rt, (f) => { for (let i = 0; i < 4; i++) { const a = i * T; uhr(f, Math.sin(a) * (rt.t / 2 + 0.02), 22.6, Math.cos(a) * (rt.t / 2 + 0.02), 1.25, a); } f.marke = M.metall; for (let i = 0; i < 9; i++) f.rolle(0.09 + (i % 3) * 0.03, 0.16 + (i % 3) * 0.04, 0.3, '#c9a24a', [-1.2 + i * 0.3, 19.6 + (i % 2) * 0.5, rt.t / 2 + 0.25], [0, 0, 0], 10); }); spitze(rt, true);
  const st = HAUS1('Schlossturm'); an(st, (f) => { for (let i = 0; i < 4; i++) { const a = i * T; uhr(f, Math.sin(a) * (st.t / 2 + 0.05), 29.4, Math.cos(a) * (st.t / 2 + 0.05), 2, a); } f.marke = M.stein; for (const y of [12, 23, 33.4]) f.kasten(0, y, 0, st.b + 0.9, 0.5, st.t + 0.9, '#d2c4a5'); f.marke = M.metall; f.rolle(1.5, 1.7, 3.6, '#7fae98', [0, st.hoch + 1, 0], [0, 0, 0], 8).rein(new THREE.SphereGeometry(1.75, 14, 8, 0, 6.3, 0, 1.6), '#8abaa3', [0, st.hoch + 2.8, 0], [0, 0, 0], [1, 1.1, 1]).rolle(0.1, 0.3, 4, '#c9a24a', [0, st.hoch + 6, 0], [0, 0, 0], 8).kugel(0.4, '#e2b64a', [0, st.hoch + 6.4, 0]); });
  const hk = HAUS1('Herderkirche', 1); an(hk, (f) => { for (let i = 0; i < 4; i++) { const a = i * T; uhr(f, Math.sin(a) * (hk.t / 2 + 0.05), 25.4, Math.cos(a) * (hk.t / 2 + 0.05), 1.7, a); } f.marke = M.stein; for (const y of [10, 20, 29.6]) f.kasten(0, y, 0, hk.b + 0.7, 0.45, hk.t + 0.7, '#cdbf9f'); }); spitze(hk, true);
  const jk = HAUS1('Jakobskirche', 1); an(jk, (f) => { for (let i = 0; i < 4; i++) { const a = i * T; uhr(f, Math.sin(a) * (jk.t / 2 + 0.05), 20.6, Math.cos(a) * (jk.t / 2 + 0.05), 1.2, a); } }); spitze(jk, true); spitze(HAUS1('Kasseturm')); spitze(HAUS1('Bücherturm'));
  // Kirchenfenster brauchen Strebepfeiler
  const ks = HAUS1('Herderkirche'); an(ks, (f) => { f.marke = M.stein; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = -ks.b / 2 + 0.6 + i * ((ks.b - 1.2) / 8); if (s > 0 && x < -5 && x > -15) continue; f.kasten(x, 5, s * (ks.t / 2 + 0.55), 0.9, 10, 1.1, '#c2b698'); f.rein(new THREE.BoxGeometry(0.9, 0.3, 1.5), '#8f867a', [x, 10.2, s * (ks.t / 2 + 0.55)], [s * 0.7, 0, 0]); } });
  // Erker am Rathaus und Balkon am „Elefant“
  const el = HAUS1('Hotel Elefant'); an(el, (f) => { const v = el.t / 2; f.marke = M.stein; f.kasten(0, 4.6, v + 0.9, 6, 0.3, 1.9, '#cfc2a6'); for (const s of [-1, 1]) f.kasten(s * 2.6, 2.3, v + 1.5, 0.4, 4.6, 0.4, '#cfc2a6'); f.marke = M.metall; for (let i = 0; i < 21; i++) f.kasten(-2.9 + i * 0.29, 5.25, v + 1.78, 0.03, 0.95, 0.03, '#2c3130'); f.kasten(0, 5.72, v + 1.78, 5.9, 0.05, 0.06, '#2c3130'); });
  const cr = HAUS1('Cranachhaus'); an(cr, (f) => { f.marke = M.stein; for (const s of [-1, 1]) for (const y of [4, 7.6]) f.kasten(s * (cr.b / 2 - 0.35), y + 1.6, cr.t / 2 + 0.12, 0.55, 3.2, 0.3, ['#c96a4c', '#5f8f7a'][y > 5 ? 1 : 0]!); });
  // Weimarhalle: Glasfront hinter schlanken Pfeilern; Goethes Haus: Freitreppe
  const wh = HAUS1('Weimarhalle'); an(wh, (f) => { f.marke = M.matt; for (let i = 0; i < 12; i++) f.kasten(-wh.b / 2 + 1 + i * ((wh.b - 2) / 11), 5.3, wh.t / 2 + 1.6, 0.35, 10.6, 0.35, '#efece4'); f.kasten(0, 10.8, wh.t / 2 + 1, wh.b, 0.4, 2.4, '#e6e2d8'); });
  const gw = HAUS1('Goethes Wohnhaus'); an(gw, (f) => { f.marke = M.stein; for (let i = 0; i < 3; i++) f.kasten(0, 0.08 + i * 0.16, gw.t / 2 + 0.75 - i * 0.18, 3.6 - i * 0.4, 0.16, 1.2 - i * 0.3, '#b7ab96'); });
}

/** Aufschriften an den Wahrzeichen: goldene oder dunkle Buchstaben aus einem gemeinsamen Bild. */
export function aufschriften(schilder: THREE.Texture): THREE.Mesh {
  const [p, uv, c, n, idx]: number[][] = [[], [], [], [], []];
  const setzen = (name: string, i: number, text: string, y: number, breit: number, farbe: string, vor = 0.12, x = 0) => {
    const h = HAEUSER.filter((q) => q.name === name)[i]!; const ze = schildZeile(text); const f = new THREE.Color(farbe); const hh = (breit / 512) * 64; const e = p.length / 3; const [s0, t0] = [(ze % 4) / 4, 1 - (Math.floor(ze / 4) + 1) / 16];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const [wx, wz] = welt(h, x + (a * breit) / 2, h.t / 2 + vor); p.push(wx, y + (b * hh) / 2, wz); uv.push(s0 + ((a + 1) / 2) * 0.25, t0 + ((b + 1) / 2) / 16); c.push(f.r, f.g, f.b); n.push(-h.s, 0, h.c); }
    idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  };
  setzen('Rathaus', 1, 'RATHAUS', 4.7, 5, '#5a4220'); setzen('Hotel Elefant', 0, 'HOTEL ELEFANT', 12.4, 9, '#c79a3a', 0.2); setzen('Nationaltheater', 1, 'NATIONALTHEATER', 16.05, 15, '#4a3a22', 1.6); setzen('Anna-Amalia-Bibliothek', 0, 'BIBLIOTHEK', 4.3, 5.4, '#c79a3a'); setzen('Bauhaus-Museum', 0, 'bauhaus museum', 17.6, 14, '#2a2a2c', 0.06, 4); setzen('Musikhochschule', 0, 'MUSIKHOCHSCHULE', 4.45, 7.4, '#5a4220'); setzen('Neues Museum', 1, 'NEUES MUSEUM', 16.3, 8, '#5a4220', 0.62); setzen('Weimarhalle', 0, 'WEIMARHALLE', 10.8, 9, '#3a3a3a', 2.24); setzen('Goethes Wohnhaus', 0, 'GOETHES WOHNHAUS', 3.35, 4.6, '#5a4220', 0.13, 0); setzen('Schillers Wohnhaus', 0, 'SCHILLERS HAUS', 3.4, 4, '#5a4220'); setzen('Wittumspalais', 0, 'WITTUMSPALAIS', 4.35, 5.2, '#5a4220'); setzen('Bauhaus-Universität', 0, 'BAUHAUS-UNIVERSITÄT', 4.5, 9, '#3a3a3a'); setzen('Kasseturm', 0, 'KASSETURM', 4.2, 4.6, '#5a4220');
  const boden = (name: string, i = 0) => HAEUSER.filter((q) => q.name === name)[i]!.y0;
  setzen('Polizei', 0, 'POLIZEI', boden('Polizei') + 4.5, 7, '#234a86'); setzen('Hauptbahnhof', 1, 'HAUPTBAHNHOF', boden('Hauptbahnhof', 1) + 11.6, 12, '#3a3226', 1.5); setzen('Atrium', 1, 'ATRIUM', boden('Atrium', 1) + 19.3, 14, '#b8322a', 0.3); setzen('Schwanseebad', 0, 'SCHWANSEEBAD', boden('Schwanseebad') + 3.6, 11, '#1f6f97'); setzen('Kaufhalle', 0, 'KAUFHALLE', boden('Kaufhalle') + 4.6, 9, '#b8322a'); setzen('Langer Jakob', 0, 'LANGER JAKOB', boden('Langer Jakob') + 3.35, 4.4, '#2d3b52', 0.12, 4); setzen('Orangerie', HAEUSER.filter((q) => q.name === 'Orangerie').findIndex((q) => q.art !== 'orangerie'), 'ORANGERIE', boden('Orangerie') + 4.4, 5.5, '#6a4f24');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, alphaMap: schilder, alphaTest: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.8 });
  const netz = new THREE.Mesh(g, m); netz.matrixAutoUpdate = false; netz.receiveShadow = true;
  return netz;
}
