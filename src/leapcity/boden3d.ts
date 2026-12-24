import * as THREE from 'three';
import { BAEUME, DINGE } from './dinge';
import { FELD, FN, HAEUSER, HOEHEN, ILM, PLAETZE, RAND, STRASSEN, WASSER, welt } from './stadt';
import { einbauen, mitSonne, type Uni } from './stoffe3d';

/**
 * Boden, Ilm und das Land ringsum. Eine kleine Karte speichert je Bildpunkt, wie weit es bis zum nächsten Straßenrand ist —
 * Abstände lassen sich weichzeichnen und bleiben trotzdem scharf. Pflaster, Platten, Wiese und Kies rechnet der Shader.
 */
const SEITE = 1024;
export const BREIT = RAND * 2;
/** R Asphalt, G Pflaster, B Parkweg, A Stadt: je Abstand zum Rand in Metern. */
function abstandskarte(): { bild: THREE.DataTexture; k: Float32Array[] } {
  const k = [0, 1, 2, 3].map(() => new Float32Array(SEITE * SEITE).fill(9));
  const m = BREIT / SEITE;
  const linie = (f: Float32Array, ax: number, az: number, bx: number, bz: number, halb: number, rund: number) => {
    const r = halb + 9;
    const [ux, uz] = [bx - ax, bz - az];
    const q = ux * ux + uz * uz || 1;
    const [i0, i1, j0, j1] = [Math.min(ax, bx) - r, Math.max(ax, bx) + r, Math.min(az, bz) - r, Math.max(az, bz) + r].map((v) => Math.max(0, Math.min(SEITE - 1, Math.round((v + RAND) / m)))) as [number, number, number, number];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, z] = [(i + 0.5) * m - RAND - ax, (j + 0.5) * m - RAND - az];
      const t = Math.max(0, Math.min(1, (x * ux + z * uz) / q));
      const d = Math.hypot(x - ux * t, z - uz * t) - halb;
      const n = j * SEITE + i;
      const a = f[n]!;
      // Weiches Minimum: Straßen münden in runden Bögen ineinander.
      const h = Math.max(0, rund - Math.abs(a - d));
      f[n] = Math.min(a, d) - (h * h) / (4 * rund);
    }
  };
  for (const s of STRASSEN) for (let i = 1; i < s.p.length; i++) {
    const [a, b] = [s.p[i - 1]!, s.p[i]!];
    linie(k[s.art === 'asphalt' ? 0 : s.art === 'pflaster' ? 1 : 2]!, a[0], a[1], b[0], b[1], s.b / 2 - (s.art === 'asphalt' ? 0.5 : 0), s.art === 'weg' ? 1 : 3);
    if (s.reihe) linie(k[3]!, a[0], a[1], b[0], b[1], s.villen ? 1 : 19, 4);
  }
  for (const p of PLAETZE) { linie(k[1]!, p.x, p.z, p.x, p.z, p.r + 1.5, 3); linie(k[3]!, p.x, p.z, p.x, p.z, p.r + 16, 4); }
  const d = new Uint16Array(SEITE * SEITE * 4);
  for (let i = 0; i < SEITE * SEITE; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = THREE.DataUtils.toHalfFloat(k[c]![i]!);
  const t = new THREE.DataTexture(d, SEITE, SEITE, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { bild: t, k };
}
/** R Hausschatten, G Baumschatten, B Laternenlicht. Weich gemalt: Ohne das schweben die Häuser. */
export function lichtkarte(): THREE.CanvasTexture {
  const N = 2048;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffff00'; g.fillRect(0, 0, N, N);
  const k = N / BREIT;
  const zu = (v: number) => (v + RAND) * k;
  g.fillStyle = '#000';
  // Verschoben gezeichnet, damit nur der weiche Rand stehen bleibt.
  for (const [r, a] of [[5, 0.55], [1.5, 0.6]] as const) {
    g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = r * k * 1.6; g.shadowOffsetX = N * 2;
    g.beginPath();
    for (const h of HAEUSER) if (h.art !== 'bruecke') { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], i) => { const [x, z] = welt(h, (p! * h.b) / 2, (q! * h.t) / 2); if (i) g.lineTo(zu(x) - N * 2, zu(z)); else g.moveTo(zu(x) - N * 2, zu(z)); }); g.closePath(); }
    g.fill();
  }
  g.shadowColor = 'transparent';
  g.globalCompositeOperation = 'multiply';
  for (const b of BAEUME) { const [x, z, r] = [zu(b.x), zu(b.z), b.r * k * 1.25]; const v = g.createRadialGradient(x, z, 0, x, z, r); v.addColorStop(0, '#ff6a00'); v.addColorStop(0.6, '#ff9c00'); v.addColorStop(1, '#ffff00'); g.fillStyle = v; g.fillRect(x - r, z - r, r * 2, r * 2); }
  for (const d of DINGE) if (d.y0 < 0.4 && d.art !== 'stamm' && d.art !== 'laterne') { const [x, z, r] = [zu(d.x), zu(d.z), (Math.hypot(d.b, d.t) / 2) * k * 1.3]; const v = g.createRadialGradient(x, z, r * 0.2, x, z, r); v.addColorStop(0, '#7a7a00'); v.addColorStop(1, '#ffff00'); g.fillStyle = v; g.fillRect(x - r, z - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'lighter';
  for (const d of DINGE) if (d.art === 'laterne') { const [x, z, r] = [zu(d.x), zu(d.z), 13 * k]; const v = g.createRadialGradient(x, z, 0, x, z, r); v.addColorStop(0, 'rgba(0,0,255,.95)'); v.addColorStop(0.25, 'rgba(0,0,255,.5)'); v.addColorStop(0.6, 'rgba(0,0,255,.13)'); v.addColorStop(1, 'rgba(0,0,255,0)'); g.fillStyle = v; g.fillRect(x - r, z - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false; t.anisotropy = 4;
  return t;
}

export function bodenBauen(u: Uni, licht: THREE.Texture) {
  const { bild: karte, k: abstaende } = abstandskarte();
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.25 });
  einbauen(stoff, { ...u, uKarte: { value: karte }, uLa: { value: licht } } as Uni, '', '', /* glsl */ `uniform sampler2D uKarte, uLa;
// Segmentbogen: kleine Steine in Fächern, wie sie hier überall liegen. Liefert Farbe des Steins und Fugentiefe.
vec4 faecher(vec2 P, float w, float s){ float x = P.x / w; float ix = floor(x); float fx = (fract(x) - .5) * 2.; float y = P.y / s + (1. - fx * fx) * w * .25 / s; float iy = floor(y); float lx = asin(clamp(fx * .6, -1., 1.)) * w * .84 / s + mod(iy, 2.) * .5; vec2 id = vec2(floor(lx) + ix * 37., iy); vec2 f = vec2(fract(lx), fract(y)); f = abs(f - .5); float d = length(max(f - .3, 0.)); return vec4(h1(id), h1(id + 41.), smoothstep(.1, .2, d), max(0., 1. - d * 4.)); }
// Runde Kiesel am Ufer, jeder ein wenig anders groß und getönt. Liefert Ton und Wölbung.
vec2 kiesel(vec2 q){ vec2 i = floor(q), f = fract(q); vec2 e = vec2(0.); for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)); float z = h1(i + g); vec2 d = f - g - .5 - .5 * (vec2(h1(i + g + 7.), h1(i + g + 19.)) - .5); d.x *= .75 + .5 * z; float w = 1. - length(d) / (.3 + .2 * z); if (w > e.y) e = vec2(.55 + .6 * h1(i + g + 31.), w); } return e; }
vec4 reihen(vec2 P, vec2 s){ vec2 q = P / s; q.x += mod(floor(q.y), 2.) * .5; vec2 id = floor(q); vec2 f = abs(fract(q) - .5) * s; vec2 r = s * .5 - f; float d = min(r.x, r.y); return vec4(h1(id), h1(id + 41.), 1. - smoothstep(.0, .022, d), smoothstep(0., .05, d)); }`, /* glsl */ `
vec2 P = vWelt.xz; vec2 uv = P / ${BREIT.toFixed(1)} + .5; float fw = max(fwidth(P.x), fwidth(P.y)) + .0005; float nah = clamp(1.7 - fw * 26., 0., 1.); float nahG = clamp(1.7 - fw * 7., 0., 1.);
// Was feiner ist als ein Bildpunkt, rauscht bei jeder Bewegung: Jedes Muster blendet aus, bevor es so weit ist.
float nahF = clamp(1.7 - fw * 75., 0., 1.), nahR = clamp(1.7 - fw * 42., 0., 1.);
vec4 K = texture2D(uKarte, uv); float zit = (rausch(P * 1.3) - .5) * .5; vec3 fg; float korn = mix(.5, rausch(P * 14.), clamp(1.8 - fw * 24., 0., 1.)); float gross = viel(P * .06); float pf = 0.; gRau = .93;
float asph = K.r, pfl = K.g, weg = K.b + zit, stadt = K.a + zit * 3.; float hoehe = vWelt.y;
// --- Wiese: die Grundlage ---
// Halme liegen büschelweise in wechselnde Richtungen, sonst sähe die Wiese aus wie gewebter Stoff.
float g1 = viel(P * .5); float rw = rausch(P * .9) * 5.; vec2 rq = mat2(cos(rw), sin(rw), -sin(rw), cos(rw)) * P; float halm = mix(mix(.5, rausch(rq * vec2(15., 4.)), nah), rausch(rq * vec2(58., 9.)) * .6 + rausch(P.yx * vec2(31., 27.) + 7.) * .4, nahF); float bue = rausch(P * 3.1 + 5.); vec3 gras = mix(vec3(.07,.13,.028), vec3(.19,.265,.062), g1 * .6 + bue * .4) * (.5 + halm) * (.82 + .36 * mix(.5, bue, nahG)); gras = mix(gras, vec3(.2,.2,.07), smoothstep(.72, .9, halm) * .35 * nah); gras = mix(gras, vec3(.3,.28,.1), smoothstep(.6, .82, viel(P * .11 + 60.)) * .4);
float blume = step(.93, h1(floor(P * 11.))) * step(length(fract(P * 11.) - .5), .3) * smoothstep(.5, .62, viel(P * .09 + 13.)); gras = mix(gras, h1(floor(P * 11.) + 3.) > .5 ? vec3(.8,.76,.66) : vec3(.8,.58,.08), blume * nah);
// Halme stehen nur auf der Wiese: Auf Pflaster und Wegen lägen sie sonst als Rillen in der Sonne.
float hart = max(max(1. - smoothstep(-.1, .3, pfl), 1. - smoothstep(0., 2.4, asph)), max(1. - smoothstep(-.25, .35, weg), 1. - smoothstep(0., .4, stadt))); gHoch += halm * .012 * nahF * (1. - hart);
// Ufer: feuchte Erde, dann Kies
float ufer = smoothstep(-3.9, -5., hoehe + zit); { vec2 ks = kiesel(P * 5.5); vec3 kies = mix(vec3(.12,.09,.055) * (.7 + .5 * korn), vec3(.3,.275,.23) * ks.x, smoothstep(.0, .22, ks.y)); gras = mix(gras, mix(vec3(.17,.14,.09), kies, nahG), ufer); gHoch += sqrt(max(0., ks.y)) * .03 * ufer * nahG; } float laub = smoothstep(.62, .78, viel(P * .17 + 31.)) * step(.82, h1(floor(P * 7.))) * step(length(fract(P * 7.) - .5), .42); gras = mix(gras, mix(vec3(.45,.24,.05), vec3(.36,.12,.04), h1(floor(P * 7.) + 9.)), laub * clamp(1.7 - fw * 14., 0., 1.) * .8);
fg = gras;
// --- Hof und Gehweg: Platten, Kies, da und dort ein Streifen Grün ---
if (stadt < .4) {
  float sorte = viel(P * .045 + 7.); vec4 p1 = reihen(P, vec2(.62, .42)); vec3 hof = mix(vec3(.3,.28,.25), vec3(.42,.39,.35), p1.x) * (.84 + .3 * korn); hof *= 1. - .5 * p1.z * nah; gHoch -= p1.z * .012 * nahR;
  vec3 kies = mix(vec3(.36,.31,.24), vec3(.5,.45,.36), mix(.5, rausch(P * 21.), nahR)) * (.8 + .3 * gross); hof = mix(hof, kies, smoothstep(.55, .6, sorte)); hof = mix(hof, gras * .9, smoothstep(.4, .34, sorte) * smoothstep(2., 3., min(pfl, asph)));
  fg = mix(hof, fg, smoothstep(0., .4, stadt)); gRau = .9;
}
// --- Parkwege ---
if (weg < .5) { vec3 kies = mix(vec3(.46,.39,.28), vec3(.6,.53,.41), mix(.5, rausch(P * 19.), nahR)) * (.78 + .3 * gross + .12 * korn); fg = mix(fg, kies, 1. - smoothstep(-.25, .35, weg)); gHoch += rausch(P * 33.) * .005 * nahF; }
// --- Pflaster: Fächer in der Mitte, Platten am Rand, dazwischen die Rinne ---
if (pfl < .3 && asph > -.1) {
  // Auf den Plätzen wechselt der Bogen von Feld zu Feld die Richtung. Durchgehende Reihen sähen aus wie Hügel.
  vec2 fe = floor(P / 9. + .5); float dr = pfl < -9. ? floor(h1(fe + 3.) * 4.) : 0.; vec2 Pb = dr < 1. ? P : dr < 2. ? P.yx : dr < 3. ? -P : -P.yx;
  vec4 s = faecher(Pb, 1.26, .104); vec3 a = mix(vec3(.2,.2,.205), vec3(.34,.33,.32), s.x); a = mix(a, vec3(.36,.25,.2), step(.8, s.y)); a = mix(a, vec3(.44,.41,.35), step(.93, s.y)); a = mix(vec3(.275,.265,.255) * (.9 + .25 * gross), a, .3 * clamp(1.5 - fw * 8., 0., 1.) + .7 * nah); a *= 1. - .62 * s.z * nah; gHoch += s.w * .01 * nahR; float gl = s.w * nah;
  // Auf den Plätzen helle Bänder im Raster
  if (pfl < -9.) { vec2 b = abs(fract(P / 9. + .5) - .5) * 9.; float bd = min(b.x, b.y); if (bd < .24) { vec4 r = reihen(P, vec2(.24, .24)); gHoch -= (s.w * .01 + r.z * .006) * nahR; a = mix(vec3(.46,.43,.37), vec3(.56,.52,.45), r.x) * (1. - .45 * r.z * nah); } }
  if (pfl > -1.35) { gHoch -= s.w * .01 * nahR; if (pfl > -1.1) { vec4 r = reihen(vec2(P.x + P.y, P.x - P.y) * .7071, vec2(.36, .36)); a = mix(vec3(.38,.36,.33), vec3(.5,.475,.43), r.x) * (.86 + .24 * korn); a *= 1. - .5 * r.z * nah; gHoch -= r.z * .01 * nahR; } else { vec4 r = reihen(P, vec2(.19, .19)); a = mix(vec3(.17,.17,.175), vec3(.26,.255,.25), r.x) * (1. - .55 * r.z * nah); gHoch -= .02; } }
  a *= .8 + .4 * viel(P * .3); a = mix(a, vec3(.13,.15,.06), smoothstep(.6, .8, viel(P * .8 + 5.)) * s.z * nah * .7); fg = mix(fg, a, 1. - smoothstep(-.1, .3, pfl)); gRau = mix(.82, .6, gl); pf = smoothstep(.55, .62, viel(P * .13 + 4.)) * smoothstep(.2, .8, uNass);
}
// --- Fahrbahn und Bordstein ---
if (asph < .34 + 2.4) {
  if (stadt < 1. && asph > .3) { vec4 r = reihen(P, vec2(.34, .34)); vec3 a = mix(vec3(.36,.345,.32), vec3(.46,.44,.41), r.x) * (.84 + .28 * korn); a *= 1. - .5 * r.z * nah; fg = mix(a, fg, smoothstep(2., 2.6, asph)); }
  vec3 st = vec3(.5,.48,.44) * (.85 + .25 * korn); float fug = step(.985, fract((P.x + P.y) * .7)); fg = mix(fg, st * (1. - fug * .5 * nah), kante(0., .3, asph, .02 + fw * .4)); fg *= 1. - .5 * kante(-.1, .02, asph, .03 + fw * .3); gHoch += smoothstep(-.03, .05, asph) * .05 * nah * step(asph, .4);
  if (asph < 0.) { float fein = .5 + (rausch(P * 40.) - .5) * .5 * nahR + (rausch(P * 95.) - .5) * .5 * clamp(1.6 - fw * 170., 0., 1.); vec3 a = mix(vec3(.105,.106,.11), vec3(.165,.163,.16), gross) * (.84 + .32 * korn) * (1. + (fein - .5) * .7 * nah); float riss = abs(rausch(P * .35 + rausch(P * 1.4) * .8) - .5); a *= 1. - .4 * step(riss, .008) * nahG; float fl = step(.8, h1(floor(P / vec2(7., 5.)))) * kante(.1, .9, fract(P.x / 7.), .01) * kante(.2, .7, fract(P.y / 5.), .01); a *= 1. - .2 * fl; a *= 1. - .2 * smoothstep(-1., -.1, asph) * viel(P * 2.); a = mix(a, vec3(.55,.54,.5), kante(-.46, -.34, asph, .02 + fw * .4) * .55 * (.6 + .4 * korn)); fg = mix(a, fg, smoothstep(-.03, .0, asph)); gRau = mix(.9, .4, uNass); pf = smoothstep(.54, .6, viel(P * .11 + 4.)) * smoothstep(.2, .8, uNass); }
}
// --- Schnee: frisch auf Wiese und Hof, festgetreten auf den Wegen, zwei Spuren in der Fahrbahn, Wälle am Bordstein ---
float schn = 0.;
if (uSchnee > .01) {
  float fahr = smoothstep(.02, -.3, asph), platz = smoothstep(.3, -.35, pfl) * (1. - fahr), wegs = smoothstep(.3, -.35, weg);
  float tr = max(wegs * .5, max(platz * .8, fahr)); float un = viel(P * .7 + 3.); float fl = viel(P * 2.3);
  float spur = fahr * max(kante(-1.75, -1.15, asph + (un - .5) * .25, .12), kante(-3.4, -2.8, asph + (un - .5) * .25, .12));
  schn = offen() * uSchnee * (1. - platz * .8 * smoothstep(.5, .66, un * .55 + fl * .45) - wegs * .4 * smoothstep(.56, .7, fl)) * (1. - spur * .8) * (1. - fahr * .35 * smoothstep(.45, .6, fl));
  vec2 tritt = kiesel(P * 4.6 + 5.); vec3 frisch = WEISS * (.92 + .14 * gross); vec3 fest = mix(vec3(.4,.43,.48), vec3(.57,.61,.67), un) * (.88 + .2 * korn) * (.9 + .16 * fl);
  vec3 sc = mix(frisch, fest, tr); sc *= 1. - tr * .13 * smoothstep(.12, .5, tritt.y) * nahG; float wall = kante(.12, .95, asph + (un - .5) * .5, .22); sc = mix(sc, mix(vec3(.5,.54,.6), frisch, un), wall);
  float glitzer = step(.9965, h1(floor(P * 42.) + floor(cameraPosition.xz * 1.4))) * nah * (1. - tr); sc += glitzer * .9 * (1. - uNacht * .5);
  fg = mix(fg, sc, schn); gHoch = mix(gHoch, (viel(P * 1.1) * .07 + korn * .008) * nahG * (1. - tr) - sqrt(max(0., tritt.y)) * .012 * tr * nahG + wall * .12 * nahG, schn); gRau = mix(gRau, mix(.9, .62, tr * fl), schn); gGlas *= 1. - schn; pf *= 1. - schn;
}
gRau = mix(gRau, min(gRau, .5), uNass * step(stadt, 0.)); fg *= mix(1., .62, uNass) * (1. - .35 * pf); gRau = mix(gRau, .05, pf); gGlas = pf * .7 + uNass * .12 * step(min(pfl, asph), 0.);
vec4 la = texture2D(uLa, uv); fg *= mix(.4, 1., la.r) * mix(.62, 1., la.g); gGlas *= mix(.5, 1., la.r);
if (uNacht > .02) gLicht += fg * vec3(1.,.7,.38) * la.b * 2.4 * uNacht * (1. - uDunkel);
diffuseColor.rgb = fg;`, /* glsl */ `
if (gGlas > .01) { vec3 n = normalize(nw + vec3(rausch(vWelt.xz * 3. + uZeit) - .5, 0., rausch(vWelt.zx * 3. - uZeit) - .5) * .05 * uNass); vec3 r = reflect(sicht, n); r.y = abs(r.y); float fr = .04 + .96 * pow(1. - max(0., -dot(sicht, n)), 4.);
  gLicht += himmel(r) * gGlas * fr; }`);
  mitSonne(stoff, u);
  const netze: THREE.Mesh[] = [];
  // Neun mal neun Stücke, damit nur gezeichnet wird, was man sieht.
  const T = 8;
  const N = FN - 1;
  const st = Math.ceil(N / T);
  const nrm = (i: number, j: number): [number, number, number] => { const q = (a: number, b: number) => HOEHEN[Math.max(0, Math.min(N, b)) * FN + Math.max(0, Math.min(N, a))]!; const [dx, dz] = [(q(i - 1, j) - q(i + 1, j)) / (2 * FELD), (q(i, j - 1) - q(i, j + 1)) / (2 * FELD)]; const l = Math.hypot(dx, 1, dz); return [dx / l, 1 / l, dz / l]; };
  for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) {
    const [i0, i1, j0, j1] = [a * st, Math.min(N, (a + 1) * st), b * st, Math.min(N, (b + 1) * st)];
    if (i1 <= i0 || j1 <= j0) continue;
    const [p, n, idx]: number[][] = [[], [], []];
    const w = i1 - i0 + 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { p.push(i * FELD - RAND, HOEHEN[j * FN + i]!, j * FELD - RAND); n.push(...nrm(i, j)); }
    for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < w - 1; i++) { const q = j * w + i; idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, stoff); m.receiveShadow = true; m.matrixAutoUpdate = false; netze.push(m);
  }
  /** Wiese ist, wo weder Straße noch Pflaster, Weg oder Hof liegt; dieselbe Karte wie im Bild. */
  const wiese = (x: number, z: number) => { const [i, j] = [Math.floor(((x + RAND) / BREIT) * SEITE), Math.floor(((z + RAND) / BREIT) * SEITE)]; if (i < 0 || j < 0 || i >= SEITE || j >= SEITE) return false; const q = j * SEITE + i; return abstaende[0]![q]! > 0.4 && abstaende[1]![q]! > 0.4 && abstaende[2]![q]! > 0.6 && abstaende[3]![q]! > 1.2; };
  return { netze, karte, wiese, aufraeumen() { karte.dispose(); } };
}

/** Die Ilm: ein flaches Band, das nach Norden zieht, mit Himmel und Ufer darin. */
export function ilmBauen(u: Uni): THREE.Mesh {
  const [p, lauf, idx]: number[][] = [[], [], []];
  let s = 0; let n = 0;
  const k = new THREE.CatmullRomCurve3(ILM.map(([x, z]) => new THREE.Vector3(x, WASSER, z)));
  const N = 150;
  for (let i = 0; i <= N; i++) { const q = k.getPointAt(i / N); const t = k.getTangentAt(i / N); if (i) s += k.getLength() / N; for (const v of [-17, 17]) { p.push(q.x - t.z * v, WASSER, q.z + t.x * v); lauf.push(v, s); } if (i < N) { idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 2; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('lauf', new THREE.Float32BufferAttribute(lauf, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0, envMapIntensity: 0.2, transparent: true, side: THREE.DoubleSide });
  einbauen(m, u, 'attribute vec2 lauf; varying vec2 vLauf;', 'vLauf = lauf;', 'varying vec2 vLauf;', 'float mitte = 1. - smoothstep(3., 9.5, abs(vLauf.x)); diffuseColor = vec4(mix(vec3(.1,.115,.06), vec3(.035,.07,.05), mitte), mix(.72, .93, mitte)); float eis = 0.; if (uSchnee > .01) { vec2 E = vWelt.xz; float riss = min(abs(viel(E * .22) - .5), abs(viel(E * .55 + 9.) - .5) * 1.6); float kratz = smoothstep(.035, .0, abs(rausch(E * vec2(.9, 3.1) + 4.) - .5)) * .5; eis = uSchnee; float drauf = smoothstep(.47, .6, viel(E * .35 + 2.)) * .85 + smoothstep(5.5, 8., abs(vLauf.x)) * .6; vec3 ec = mix(vec3(.2,.3,.37), vec3(.36,.47,.54), viel(E * .15)) + vec3(.38) * smoothstep(.016, .0, riss) + vec3(.2) * kratz; diffuseColor = mix(diffuseColor, vec4(mix(ec, WEISS * .95, min(1., drauf)), 1.), eis); gRau = mix(gRau, mix(.12, .8, min(1., drauf)), eis); }', /* glsl */ `
vec2 p = vLauf * vec2(1., .55) + vec2(0., -uZeit * .55); float g = (1. - eis * .96) / (1. + length(vWelt - cameraPosition) * .02);
#define WELLE(q) (viel((q) * .5) * .8 + viel((q) * 1.7 + vec2(uZeit * .2, 0.)) * .32)
vec2 e = vec2(.12, 0.); float h0 = WELLE(p); vec3 n = normalize(vec3((h0 - WELLE(p + e.xy)) * 1.1 * g + .0001, 1., (h0 - WELLE(p + e.yx)) * 1.1 * g)); vec3 r = reflect(sicht, n); r.y = abs(r.y) + .02; float fr = .035 + .965 * pow(1. - max(0., -dot(sicht, n)), 5.);
gLicht += himmel(normalize(r)) * fr * vec3(.76,.82,.74) * (1. - eis * smoothstep(.3, .7, gRau)); float schaum = smoothstep(.7, .8, viel(vec2(vLauf.x * 1.4, vLauf.y * .5 - uZeit * .8))) * smoothstep(5.5, 8.8, abs(vLauf.x)); gLicht += (1. - eis) * vec3(.2,.21,.2) * schaum * (1. - uNacht * .85);`);
  const netz = new THREE.Mesh(g, mitSonne(m, u));
  netz.receiveShadow = true; netz.renderOrder = 1;
  return netz;
}

/** Bewaldete Hügel bis zum Horizont, im Norden der Ettersberg. */
export function landBauen(u: Uni): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  const [p, idx]: number[][] = [[], []];
  const [W, R] = [128, 16];
  const r2 = (a: number, k: number) => Math.sin(a * 3 + k) * 0.5 + Math.sin(a * 7 + k * 2.3) * 0.3 + Math.sin(a * 13 + k * 5.1) * 0.2;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= W; i++) {
    const a = (i / W) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    // Innen folgt der Ring dem Quadrat der Karte, außen dem Kreis.
    const q = RAND / Math.max(Math.abs(c), Math.abs(s)) - 3;
    const t = j / R;
    const r = q + (1750 - q) * t ** 1.4;
    const nord = Math.max(0, -s);
    const h = t === 0 ? 0 : (12 + 46 * t + r2(a, 1 + j * 0.6) * 26 * t + nord * nord * 95 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.6)) * Math.min(1, t * 3);
    const [ix, iz] = [Math.round((c * q + RAND) / FELD), Math.round((s * q + RAND) / FELD)];
    const basis = HOEHEN[Math.max(0, Math.min(FN - 1, iz)) * FN + Math.max(0, Math.min(FN - 1, ix))]!;
    p.push(c * r, basis * (1 - t) + h - (j === 0 ? 0.4 : 0), s * r);
    if (j < R && i < W) { const e = j * (W + 1) + i; idx.push(e, e + 1, e + W + 1, e + 1, e + W + 2, e + W + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.2 });
  einbauen(m, u, '', '', '', /* glsl */ `vec2 P = vWelt.xz; float f = smoothstep(.44, .5, viel(P * .0052 + 3.)); // Lauter einzelne Kronen, jede mit eigenem Ton, dazwischen Schatten
vec2 kq = P / 9.5; vec2 ki = floor(kq); float bes = 9.; vec2 wer = ki; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 c = ki + vec2(float(a), float(b)); float d = length(kq - c - .5 - (vec2(h1(c), h1(c + 7.)) - .5) * .8) / (.75 + .5 * h1(c + 3.)); if (d < bes) { bes = d; wer = c; } } float kw = h1(wer + 11.); float kr = sqrt(max(0., 1. - bes * bes)); float weit = smoothstep(500., 1300., length(vWelt - cameraPosition)); kr = mix(kr, .62, weit); vec3 wald = kw < .5 ? vec3(.055,.1,.028) : kw < .74 ? vec3(.095,.13,.035) : kw < .88 ? vec3(.21,.15,.035) : vec3(.2,.085,.025); wald *= .35 + .95 * kr; vec2 fe = floor(P / vec2(140., 90.) + rausch(P * .004) * 2.); float w = h1(fe); vec3 feld = w < .35 ? vec3(.14,.2,.05) : w < .6 ? vec3(.36,.3,.13) : w < .8 ? vec3(.2,.24,.07) : vec3(.22,.15,.09); if (uSchnee > .01) { float wz = kw * .5 + .25 + .5 * smoothstep(.55, 1., kr); wald = mix(vec3(.05,.065,.07) * (.4 + .8 * kr), WEISS * .82, uSchnee * wz * .62); feld = mix(feld, WEISS * (.86 + .1 * w), uSchnee); } diffuseColor.rgb = mix(feld, wald, max(f, smoothstep(40., 90., vWelt.y))) * (.8 + .4 * viel(P * .02)); gHoch += kr * max(f, smoothstep(40., 90., vWelt.y)) * 5. * (1. - weit);`, '');
  const n = new THREE.Mesh(g, mitSonne(m, u));
  n.matrixAutoUpdate = false; n.frustumCulled = false;
  return n;
}
