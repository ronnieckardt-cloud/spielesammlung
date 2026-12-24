import * as THREE from 'three';
import { rng } from '../core/rng';
import { LAECHELN, LID, MUND } from './flokopf';
import { bauen, F } from './kleidung3d';
import type { Uni } from './stoffe3d';

const g = (v: number) => { const s = String(v); return /[.e]/.test(s) ? s : `${s}.`; };
/**
 * Flos Haut: dieselben Maße wie sein Kopffeld. Sommersprossen sitzen als einzelne Punkte auf Nase und Wangen, Brauen bestehen aus
 * Härchen, und im Lachen malt der Stoff Zähne und Zahnfleisch auf die glatte Zahnreihe.
 */
export function floHaut(u: Uni | null, haut: string, haar: string, lacht: 0 | 1, blink: { value: number }, frei: boolean) {
  const [ob, un] = LID[lacht];
  const kO = (MUND.winkel - MUND.oben) / MUND.halb ** 2; const kU = (MUND.winkel - MUND.unten) / MUND.halb ** 2;
  return bauen(`flohaut${lacht}${frei ? 'f' : ''}`, u, { color: haut, roughness: 0.52, envMapIntensity: 0.5 }, { uHaar: F(haar), uSocke: F('#f2f1ec'), uBlink: blink },
    'uniform vec3 uHaar, uSocke;', /* glsl */ `
  vec3 p = vR - vec3(0., 1.688, .004); float x = abs(p.x); float vorn = smoothstep(.03, .06, p.z);
  float fein = hn(vR * 900.), grob = hn(vR * 95.), wolke = hn(vR * 31.);
  fg *= .95 + .05 * grob + .05 * wolke; vec3 rot = fg * vec3(1.08, .74, .7);
  // Durchblutung: Wangen, Nasenspitze, Ohren, Kinn; um die Augen kühler und dunkler
  float ro = .5 * exp(-(pow((x - .04) / .018, 2.) + pow((p.y + .032) / .016, 2.))) * vorn + .42 * exp(-(x*x / .00016 + pow((p.y + .031) / .011, 2.))) * vorn + .5 * smoothstep(.072, .08, x) * step(-.05, p.y) * step(p.y, .04) + .22 * exp(-pow((p.y + .098) / .012, 2.) - x*x/.0004) * vorn;
  fg = mix(fg, rot, clamp(ro, 0., 1.));
  if (p.y < -.24) fg = mix(fg, rot, .35 * smoothstep(.45, .6, hn(vR * 60.)));
  float zahn = 0.;
  if (vorn > 0. && p.y > -.13) {
    // Sommersprossen: Punkte in versetzten Zellen, dicht auf der Nase, dünner auf den Wangen
    float wo = exp(-(x*x / .0026 + pow((p.y + .02) / .0185, 2.))) * smoothstep(.052, .066, p.z);
    for (int i = 0; i < 2; i++) { float f = i == 0 ? 205. : 330.; vec2 q = vec2(p.x + p.y * .13, p.y) * f + float(i) * 7.3; vec2 c = floor(q); vec3 h = vec3(hh(vec3(c, 1.)), hh(vec3(c, 5.)), hh(vec3(c, 9.))); float r = .13 + .16 * h.z; float s = smoothstep(r, r * .45, length(fract(q) - .25 - .5 * h.xy)) * step(1. - wo * (i == 0 ? .8 : .62), hh(vec3(c, 13.))); fg = mix(fg, fg * vec3(.7, .53, .43), s * (.35 + .4 * h.x)); }
    ${lacht ? /* glsl */ `
    // Lachen: Lippen, Zähne, Zahnfleisch, dunkler Mundraum
    float yo = ${g(MUND.oben)} + ${g(kO)} * x * x, yu = ${g(MUND.unten)} + ${g(kU)} * x * x;
    float drin = smoothstep(.0004, -.0004, max(yu - p.y, max(p.y - yo, x - ${g(MUND.halb)}))) * smoothstep(.0868 - x * x * 13., .0853 - x * x * 13., p.z);
    float e = smoothstep(${g(MUND.halb + 0.0025)}, .008, x); float herz = .0013 * exp(-pow((x - .0052) / .0036, 2.)) - .0007 * exp(-pow(x / .0024, 2.));
    float oben = p.y - yo, unten = yu - p.y; float ho = .0024 + .0036 * e + herz, hu = .0026 + .0062 * e;
    float li = max(smoothstep(1.12, .78, oben / ho) * step(-.003, oben) * step(oben, .02), smoothstep(1.14, .74, unten / hu) * step(-.003, unten) * step(unten, .02)); li *= smoothstep(${g(MUND.halb + 0.003)}, ${g(MUND.halb - 0.003)}, x) * step(.066, p.z) * (1. - drin);
    fg = mix(fg, fg * mix(vec3(.96, .66, .64), vec3(.9, .5, .52), smoothstep(.9, .1, max(oben / ho, unten / hu))), li * .9); gRau = mix(gRau, .34, li); gH += li * (hn(vec3(p.x * 900., p.y * 120., 2.)) - .5) * .00016 * nah;
    if (drin > 0.) {
      float zw = p.y - (${g(MUND.zahn)} + x * x * ${g(MUND.zahnB)});
      // Grenzen der Zähne: große Schneidezähne in der Mitte, nach außen schmaler
      float k0 = x < .0083 ? 0. : x < .0148 ? .0083 : x < .0211 ? .0148 : .0211, k1 = x < .0083 ? .0083 : x < .0148 ? .0148 : x < .0211 ? .0211 : .0275;
      float m = abs((x - k0) / (k1 - k0) * 2. - 1.); float rund = m * m * m * m;
      float kante = zw - rund * .0009 - (x > .0083 && x < .0148 ? .0007 : 0.); float px = fwidth(p.y) * .7;
      float fleisch = smoothstep(-px, px, p.y - (yo - .0031 + .0016 * (1. - m * m) + x * x * 2.5));
      float z0 = smoothstep(-px, px, kante - .0003);
      float spalt = 1. - smoothstep(.00012, .00012 + fwidth(x) * 1.2, min(abs(x - k0) + step(x, .004) * 0., abs(k1 - x)));
      vec3 zf = mix(vec3(1., .97, .9), vec3(.97, .9, .79), smoothstep(.004, .009, zw)); zf *= 1. - .1 * rund; zf *= 1. - spalt * .22; zf *= 1. - .42 * smoothstep(.015, .0275, x);
      vec3 innen = mix(vec3(.42, .13, .13), vec3(.13, .03, .03), smoothstep(.0, .012, x));
      vec3 mu = mix(innen, zf, z0); mu = mix(mu, vec3(.74, .4, .38) * (1. - .4 * smoothstep(.012, .027, x)), fleisch);
      fg = mix(fg, mu, drin); zahn = drin * max(z0, fleisch); gRau = mix(gRau, mix(.7, .42, z0), drin); gH += drin * z0 * (1. - rund) * .0005;
      // Die Oberlippe wirft Schatten auf die Zähne
      fg *= mix(vec3(1.), mix(vec3(.72, .6, .55), vec3(1.), smoothstep(.0, .003, yo - p.y)), drin);
    }` : /* glsl */ `
    float my = p.y - ${g(LAECHELN.mitte)} - ${g(LAECHELN.steigt)} * pow(min(1.2, x / ${g(LAECHELN.halb)}), 2.1); float e = smoothstep(${g(LAECHELN.halb + 0.002)}, .007, x);
    float herz = .0013 * exp(-pow((x - .0052) / .0036, 2.)) - .0007 * exp(-pow(x / .0024, 2.)); float ho = .0021 + .0034 * e + herz, hu = .0023 + .0049 * e; float an0 = my > 0. ? my / ho : -my / hu;
    float li = smoothstep(1.14, .74, an0) * smoothstep(${g(LAECHELN.halb + 0.002)}, ${g(LAECHELN.halb - 0.005)}, x) * step(.066, p.z);
    fg = mix(fg, fg * mix(vec3(.96, .67, .65), vec3(.9, .53, .54), smoothstep(.9, .1, an0)), li * .85); gRau = mix(gRau, .34, li); gH += li * (hn(vec3(p.x * 900., p.y * 120., 2.)) - .5) * .00016 * nah;
    fg *= 1. - .62 * exp(-pow(my / .00075, 2.)) * smoothstep(${g(LAECHELN.halb + 0.0015)}, ${g(LAECHELN.halb - 0.006)}, x) * step(.066, p.z);`}
    // Nasenlöcher
    fg = mix(fg, fg * vec3(.2, .11, .1), smoothstep(1.35, .5, length(vec2((x - .0066) / .0034, (p.y + .0405) / .0023))) * step(.08, p.z) * .9);
    // Augen: Wimpernrand, Schatten der Lidfalte
    vec2 a = vec2(x - .0315, p.y); float ue = clamp(1. - pow(a.x / .0157, 2.), 0., 1.); float ne = a.x * .09; float o1 = a.y - ne - ${g(ob)} * ue, u1 = -(a.y - ne) - ${g(un)} * ue; float beim = smoothstep(.0182, .0142, abs(a.x));
    fg = mix(fg, vec3(.05, .03, .023), beim * smoothstep(.0022, .0003, abs(o1 - .0008)) * .94); fg = mix(fg, fg * vec3(.5, .34, .3), beim * smoothstep(.0013, .0002, abs(u1 - .0002)) * .7);
    fg *= 1. - .28 * beim * smoothstep(.0011, .0001, abs(o1 - .0044));
    fg *= 1. - vec3(.1, .19, .17) * exp(-(a.x*a.x / .0003 + pow((p.y + .003) / .0125, 2.)));
    // Brauen: fast gerade, nach außen auslaufend; ein weicher Grund und darauf Härchen
    float bx = (x - .0115) / .0395; float by = p.y - (.0203 + .0036 * sin(clamp(bx, 0., 1.) * 2.5) - .0022 * bx${lacht ? ' + .0012' : ''}); float dick = mix(.0044, .0014, smoothstep(.35, 1., bx)) * smoothstep(-.05, .1, bx) * smoothstep(1.05, .88, bx);
    float haer = hn(vec3((x * .9 + p.y * 1.5) * 1150., (p.y - x * .45) * 210., 3.)); float ba = smoothstep(1.25, .35, abs(by) / max(dick, 1e-4)) * step(.0004, dick);
    fg = mix(fg, uHaar * .42, ba * (.6 + .32 * smoothstep(.3, .65, haer)));
  }
  // Kopfhaut unter dem Haar
  ${frei ? 'fg *= 1. - .34 * smoothstep(.022, .05, p.y) * vorn;' : ''} float an = smoothstep(.0, .014, p.y - (${frei ? '.057' : '.069'} - x * .2)) + smoothstep(.016, .0, p.z) * smoothstep(-.055, -.035, p.y) * step(x, .0735); fg = mix(fg, uHaar * .62, clamp(an, 0., 1.) * .8 * step(-.06, p.y));
  // Beine: rötliche Knie, Socken mit Rippen
  if (vR.y < .9) { fg = mix(fg, rot, .3 * exp(-pow((vR.y - .505) / .035, 2.)) * step(0., vR.z)); float so = step(vR.y, .23); float rw = atan(x - .092, vR.z + .01); fg = mix(fg, uSocke * (.86 + .14 * sin(rw * 44.)), so); gH += so * sin(rw * 44.) * .0007 * max(nah, .2); gRau = mix(gRau, .95, so); }
  fg *= mix(vec3(.55, .3, .25), vec3(1.), pow(mix(vE, max(vE, .92), zahn), .85));
  gH += ((fein - .5) * .00006 + (hn(vR * 260.) - .5) * .00008) * nah * (1. - zahn);`,
    'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .45, .32) * pow(kante, 2.5) * .2;',
    /* glsl */ `if (uBlink > .001) { vec3 mi = vec3(sign(position.x) * .0315, 1.688, .0775); vec3 q = position - mi; float di = length(q); float gw = (1. - smoothstep(.0165, .0215, di)) * smoothstep(-.002, .002, q.y - q.x * sign(position.x) * .09 - .002) * smoothstep(.0145, .0075, q.y) * step(.0, q.z); float an = uBlink * gw * .74; transformed = mi + vec3(q.x, q.y * cos(an) - q.z * sin(an), q.y * sin(an) + q.z * cos(an)); }`);
}
/** Dunkelbraune Augen mit Faserzeichnung, dunklem Rand und einem Lichtpunkt, der immer oben zur Seite sitzt. */
export function floAugen(iris: string) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.08, envMapIntensity: 1 });
  m.customProgramCacheKey = () => 'leap-floauge';
  m.onBeforeCompile = (s) => {
    s.uniforms['uIris'] = F(iris);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; attribute vec3 blick;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = blick;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; uniform vec3 uIris;').replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
{ vec3 a = normalize(vA); float w = acos(clamp(a.z, -1., 1.)); float ph = atan(a.y, a.x); vec3 weiss = mix(vec3(.84, .81, .78), vec3(.74, .52, .47), smoothstep(.55, 1.1, w)); float fa = .5 + .5 * sin(ph * 43. + sin(ph * 13.) * 2.);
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
