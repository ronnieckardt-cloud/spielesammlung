import * as THREE from 'three';
import { gemaeldeMalen } from './gemaelde';
import { SAAL, zimmerIn, type RaumId } from './raeume';
import { schilderMalen } from './schilder';

/**
 * Der Werkstoff der Innenräume. Ein einziger für alles: `marke` sagt, woraus ein Stück ist, `mass` trägt Meter entlang der Fläche und ihre Höhe.
 *
 * Das Licht kommt aus den Fenstern: Jedes Fenster und jede Lampe beleuchtet genau das Zimmer, zu dem es gehört, und wird je Bildpunkt
 * ausgerechnet. Dadurch wird es zur Zimmertiefe hin dunkler, wie in einem echten alten Haus, ohne dass eine einzige Lampe zur Szene dazukommt —
 * die Zahl der Lampen zu ändern hieße, jeden Werkstoff der Stadt neu zu übersetzen.
 */
export const I = { matt: 0, gold: 1, holz: 2, dielen: 3, buecher: 4, gips: 5, bild: 6, fenster: 7, juno: 8, stuck: 9, stoff: 10, lampe: 11, saalboden: 12, marmor: 13, bronze: 14, wand: 15, glas: 16, steine: 17, salve: 18, gelb: 19, hell: 20, holzlack: 21, metall: 22, urbino: 23, platten: 24, terracotta: 25, parkett: 26, himmel: 27, schild: 28, leuchtschild: 29, marmorsockel: 30, dichter: 31, ziegel: 32, quader: 33, granit: 34, tapete: 35, spiegel: 36, plastik: 37, taefel: 38, leuchtband: 39, wasser: 40 } as const;
export type Lichtquelle = { x: number; y: number; z: number; /** Wohin sie strahlt. */ nx: number; ny: number; nz: number; raum: number; tag: number; nacht: number };
export const LICHTER = 48;
/** So viele Zimmer kennt der Werkstoff auf einmal, mehr hat kein Haus. */
export const RAUMZAHL = 18;
export type Innenuni = { uLo: { value: THREE.Vector4[] }; uLn: { value: THREE.Vector4[] }; uLz: { value: number }; uTag: { value: number }; uBilder: { value: THREE.Texture }; uSchilder: { value: THREE.Texture }; /** Ecken der Räume: erst der Saal, dann die Zimmer der Reihe nach. */ uKa: { value: THREE.Vector4[] }; uKb: { value: THREE.Vector4[] } };

export function innenUni(): Innenuni {
  const bild = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const leer = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
  return { uLo: { value: leer(LICHTER) }, uLn: { value: leer(LICHTER) }, uLz: { value: 0 }, uTag: { value: 1 }, uBilder: { value: bild(gemaeldeMalen()) }, uSchilder: { value: bild(schilderMalen()) }, uKa: { value: leer(RAUMZAHL) }, uKb: { value: leer(RAUMZAHL) } };
}
/** Die Ecken der Zimmer dieses Hauses: Dort wird es dunkler. Platz 0 gehört dem Saal. */
export function eckenSetzen(u: Innenuni, raum: RaumId) {
  u.uKa.value[0]!.set(1200 + SAAL.x0, 0, -SAAL.z, 0); u.uKb.value[0]!.set(1200 + SAAL.x1, SAAL.decke, SAAL.z, 0);
  if (raum !== 'saal') zimmerIn(raum).forEach((q, i) => { u.uKa.value[i + 1]!.set(q.x0, q.y, q.z0, 0); u.uKb.value[i + 1]!.set(q.x1, q.y + q.h, q.z1, 0); });
}
export function lichterSetzen(u: Innenuni, l: readonly Lichtquelle[]) {
  u.uLz.value = Math.min(LICHTER, l.length);
  l.slice(0, LICHTER).forEach((q, i) => { u.uLo.value[i]!.set(q.x, q.y, q.z, q.raum); u.uLn.value[i]!.set(q.nx, q.ny, q.nz, q.tag >= 0 ? q.tag : -q.nacht); });
}
const FARBE = /* glsl */ `
float mk = floor(vMk + .5); vec3 T = vMass; float fw = max(fwidth(T.x), fwidth(T.y)); float nah = clamp(1.5 - fw * 22., 0., 1.), fein = clamp(1.6 - fw * 90., 0., 1.);
vec3 k = diffuseColor.rgb; gRau = .8; gMet = 0.; gHoch = 0.; gLeucht = vec3(0.);
if (mk == 0.) { k *= .94 + .1 * wolke(T.xy * 1.3); gRau = .62; }
else if (mk == 1.) { k *= .8 + .35 * wolke(T.xy * 5. + vOrt.zy * 3.); gRau = .3; gMet = .92; }
else if (mk == 2. || mk == 21.) { vec2 g = abs(vNw.y) > .6 ? T.xy : T.yx + vec2(0., .25 * wolke(T.xy * vec2(3., 1.6))); float r = maser(g); k *= .68 + .5 * mix(.5, r, nah); gHoch = 0.; gRau = mk == 2. ? .5 : .34; }
else if (mk == 3. || mk == 20.) {
  // Dielen: lange Bretter, versetzt gestoßen, mit Nagelköpfen. Alte Häuser haben breite Bretter.
  float b = mk == 3. ? .19 : .27; float r = floor(T.y / b); float v = h1(vec2(r, 3.)) * 4.; float s = floor((T.x + v) / 4.6); vec2 f = vec2(fract((T.x + v) / 4.6) * 4.6, fract(T.y / b) * b);
  float m = maser(vec2(T.x * .8 + s * 7., T.y * 1.4 + r * 3.)); float fuge = 1. - max(naht(min(f.y, b - f.y), .0035, fw), naht(min(f.x, 4.6 - f.x), .003, fw));
  k *= (.72 + .42 * h1(vec2(r, s))) * (.72 + .5 * mix(.5, m, nah)) * mix(.3, 1., fuge); gHoch = fuge * .0015 * fein; gRau = (mk == 3. ? .4 : .66) + .2 * wolke(T.xy * 2.) + (1. - fuge) * .3; }
else if (mk == 4.) {
  // Buchrücken: Jeder Band hat Breite, Höhe, Farbe und Bünde. Über den Büchern ist es dunkel, da sieht man ins Regal.
  float fach = floor(T.y / T.z); float y = T.y - fach * T.z; vec2 z2 = vec2(floor(T.x / .62), fach); float x = fract(T.x / .62) * .62;
  float n = 0., x0 = 0., br = .05; for (int i = 0; i < 16; i++) { br = .026 + .05 * pow(h1(z2 + vec2(float(i) * .37, 1.7)), 1.6); if (x < x0 + br || i == 15) break; x0 += br; n += 1.; }
  vec2 id = z2 * vec2(17., 5.) + n; float a = h1(id), c = h1(id + 9.1), d = h1(id + 4.4); float reihe = h1(z2 + 2.2);
  float ho = T.z * (.6 + .26 * h1(vec2(z2.y * 3., floor(T.x / 1.9))) + .08 * a) - .04; float q = clamp((x - x0) / br, 0., 1.);
  vec3 leder = a < .3 ? vec3(.36, .26, .15) : a < .55 ? vec3(.2, .1, .045) : a < .68 ? vec3(.46, .39, .27) : a < .84 ? vec3(.11, .06, .036) : a < .9 ? vec3(.2, .035, .025) : a < .94 ? vec3(.05, .075, .055) : vec3(.3, .2, .1);
  if (reihe < .34) leder = mix(vec3(.5, .42, .29), leder, .25); else if (reihe > .74) leder = mix(vec3(.15, .08, .045), leder, .35);
  float rund = sqrt(max(0., 1. - pow(q * 2. - 1., 2.))); float bund = smoothstep(.012, .004, abs(fract(y / ho * 5. + .5) - .5) * ho / 5.); float gold = step(.45, c) * (smoothstep(.01, .004, abs(y - ho * .72)) + smoothstep(.01, .004, abs(y - ho * .58)) + smoothstep(.007, .003, abs(y - ho * .1)));
  float schild = step(.7, d) * step(abs(y - ho * .65), ho * .055); leder = mix(leder, vec3(.4, .06, .04), schild * .8);
  float drin = step(y, ho); vec3 weit = vec3(.24, .165, .1) * (.8 + .4 * h1(floor(T.xy * 3.)));
  k = mix(vec3(.03, .024, .02), mix(weit, leder * (.35 + .75 * rund) * (.8 + .3 * c), clamp(1.7 - fw * 16., 0., 1.)), drin); k += vec3(.75, .52, .2) * clamp(gold, 0., 1.) * drin * fein * .55 * rund;
  gHoch = drin * (rund * .008 + bund * .002) * nah; gRau = .5; k *= .55 + .45 * smoothstep(T.z, T.z * .55, y); }
else if (mk == 5.) { float w = wolke(T.xy * 3. + vOrt.xz * 5.); k *= .92 + .12 * w; gRau = .55; }
else if (mk == 6.) { k = texture2D(uBilder, T.xy).rgb; gRau = .42; }
else if (mk == 7.) { vec3 b = texture2D(uBilder, T.xy).rgb; k = vec3(0.); float auf = smoothstep(.0, .5, T.z); gLeucht = mix(vec3(.012, .02, .05) + b * vec3(.01, .014, .03), mix(b, vec3(1.), .16) * (1. + .5 * auf), uTag); }
else if (mk == 8. || mk == 23.) {
  // Junozimmer: unten ein Netz goldener Rauten auf hellem Blau, darüber eine gemalte Borte, dann ruhiges Blau, oben ein Fries.
  float s = T.z; vec3 blau = k * (.88 + .2 * wolke(T.xy * 1.7)); vec3 ocker = vec3(.42, .33, .17), grau = vec3(.34, .36, .37); k = blau;
  if (mk == 8.) { vec2 r = vec2(T.x / .46, (T.y - .3) / .74); vec2 g = abs(fract(vec2(r.x + r.y, r.x - r.y)) - .5); float netz = smoothstep(.028 + fw, .012, min(g.x, g.y)); float knoten = smoothstep(.09, .05, length(fract(vec2(r.x + r.y, r.x - r.y)) - .5)); float unten = step(T.y, 1.12) * step(.3, T.y); k = mix(k, k * 1.35 + .04, unten); k = mix(k, ocker, max(netz, knoten * .7) * unten * .85); k = mix(k, grau * (.8 + .4 * wolke(T.xy * 9.)), step(T.y, .3)); }
  else k = mix(k, k * .62, step(T.y, .92));
  float u1 = mk == 8. ? 1.12 : .92; float o = max(step(u1, T.y) * step(T.y, u1 + .17), step(s - .3, T.y)); float bt = T.y > s * .5 ? (T.y - s + .3) / .3 : (T.y - u1) / .17; float ranke = smoothstep(.2, .05, abs(abs(sin(T.x * 9.)) * .55 + .22 - bt)) + smoothstep(.22, .1, length(vec2(fract(T.x * 2.865) - .5, (bt - .5) * .5)));
  k = mix(k, mix(grau, ocker * 1.35 + .1, clamp(ranke, 0., 1.) * mix(.45, 1., nah)), o); float li = smoothstep(.014 + fw, .005, min(abs(T.y - u1), min(abs(T.y - u1 - .17), abs(T.y - s + .3)))); k = mix(k, ocker * 1.5, li); gRau = .86; }
else if (mk == 19.) { float w = wolke(T.xy * 1.4); k *= .9 + .16 * w; float li = smoothstep(.02 + fw, .008, min(abs(T.y - .9), abs(T.y - T.z + .22))); k = mix(k, k * .58, step(T.y, .86)); k = mix(k, vec3(.5, .36, .16), li); float zahn = step(T.z - .2, T.y) * step(.5, fract(T.x * 6.)); k = mix(k, k * 1.35, zahn * .5 * nah); gRau = .86; }
else if (mk == 15.) {
  // Gestrichene Wand mit gespritztem Sockel und einer Girlande unter der Decke, wie im Arbeitszimmer
  float s = T.z; k *= .88 + .2 * wolke(T.xy * 1.3); float sp = h1(floor(T.xy * 62.)); vec3 so = mix(vec3(.16, .15, .13), vec3(.42, .4, .34), smoothstep(.35, .7, wolke(T.xy * 17.)) * .8 + sp * .2 * fein); k = mix(k, so, step(T.y, .78));
  float o = step(s - .17, T.y); vec2 g = vec2(fract(T.x * 5.2) - .5, (T.y - s + .085) / .17); float pe = smoothstep(.34, .22, length(vec2(g.x, g.y))); k = mix(k, mix(vec3(.13, .09, .06), vec3(.5, .36, .17), pe), o); k = mix(k, vec3(.1, .08, .06), smoothstep(.016 + fw, .006, min(abs(T.y - .78), abs(T.y - s + .17)))); gRau = .88; }
else if (mk == 9.) { float w = wolke(T.xy * .9); k *= .9 + .12 * w; gRau = .9; gHoch = wolke(T.xy * 6.) * .0015 * fein; }
else if (mk == 10.) { float g = sin(T.x * 700.) * sin(T.y * 700.); k *= .86 + .2 * wolke(T.xy * 4.) + g * .06 * clamp(1.6 - fw * 700., 0., 1.); gRau = .95; }
else if (mk == 11.) { gLeucht = vec3(1., .72, .4) * (.5 + 2.6 * (1. - uTag)); k = vec3(.8, .7, .5); }
else if (mk == 12.) {
  // Der Saalboden: dunkles Nadelholz, darin eingelegt schwarze Bänder, die das Oval und die Achse nachzeichnen.
  vec2 P = T.xy; float b = .2; float r = floor(P.y / b); float v = h1(vec2(r, 3.)) * 5.; float s = floor((P.x + v) / 5.2); vec2 f = vec2(fract((P.x + v) / 5.2) * 5.2, fract(P.y / b) * b);
  float m = maser(vec2(P.x * .7 + s * 7., P.y * 1.3 + r * 3.)); float fuge = 1. - max(naht(min(f.y, b - f.y), .0035, fw), naht(min(f.x, 5.2 - f.x), .003, fw));
  vec2 A = abs(P); vec2 e = vec2(max(0., A.x - 6.8), A.y); float ring = A.x < 6.8 ? A.y - 2.35 : (length(e / vec2(3.4, 2.35)) - 1.) * 2.6; float pass = length(vec2(A.x - 5.05, A.y - 2.35)) - .95; float d = abs(A.y) - .1;
  d = min(d, abs(min(ring, 99.)) - .13); d = max(d, -(pass + .13)); d = min(d, max(abs(pass) - .13, A.y - 2.5)); d = min(d, max(abs(length(P) - 1.15) - .12, -1.)); d = min(d, abs(A.y - 5.75) - .1);
  float band = smoothstep(fw, -fw, d); k *= (.74 + .4 * h1(vec2(r, s))) * (.7 + .52 * mix(.5, m, nah)); k = mix(k, vec3(.018, .016, .016) * (.7 + .6 * m), band * .94); k *= mix(.4, 1., mix(fuge, 1., band)); gHoch = mix(fuge, 1., band) * .0014 * fein; gRau = .36 + .2 * wolke(P * 1.7); }
else if (mk == 13.) { float w = wolke(T.xy * 5.); float ad = smoothstep(.09, .0, abs(wolke(T.xy * 3.4 + w * 1.6) - .5)); k *= .8 + .4 * w; k = mix(k, k * vec3(.42, .24, .2), ad * .75); gRau = .3; }
else if (mk == 14.) { k *= .75 + .5 * wolke(T.xy * 4. + vOrt.yz * 6.); gRau = .42; gMet = .72; }
else if (mk == 16.) { gRau = .05; k *= .5; }
else if (mk == 17.) { float w = wolke(vOrt.xz * 30. + vOrt.y * 20.); k *= .6 + .8 * w; gRau = .28; gHoch = w * .01 * nah; }
else if (mk == 18.) {
  // SALVE: dunkle Buchstaben in hellem Holz, davor und dahinter ein Rahmen
  vec2 p = vec2(T.x, T.y); float s = salve(p); float ra = smoothstep(.012, .004, abs(max(abs(p.x) - .72, abs(p.y) - .2)) - .014); float m = maser(p * 2.); k *= .75 + .4 * m; k = mix(k, vec3(.03, .018, .012), max(s, ra)); gRau = .3; }
else if (mk == 22.) { k *= .85 + .25 * wolke(T.xy * 9.); gRau = .38; gMet = .8; }
else if (mk == 24.) {
  // Steinplatten, unregelmäßig versetzt, mit Kratzern
  float r = floor(T.y / .62); vec2 c = vec2(T.x + h1(vec2(r, 2.)) * .9, T.y); float s = floor(c.x / .93); vec2 f = vec2(fract(c.x / .93) * .93, fract(c.y / .62) * .62); float fu = max(naht(min(f.x, .93 - f.x), .006, fw), naht(min(f.y, .62 - f.y), .006, fw)); k *= (.8 + .28 * h1(vec2(s, r))) * (.82 + .3 * wolke(T.xy * 3.)); k *= 1. - .5 * fu; gHoch = -(fu * .003) * fein + wolke(T.xy * 8.) * .002 * fein; gRau = .55 + .2 * wolke(T.xy * 2.); }
else if (mk == 25.) { vec2 q = T.xy / .21; float r = floor(q.y); q.x += mod(r, 2.) * .5; vec2 i = floor(q), f = fract(q); float fu = max(naht(min(f.x, 1. - f.x), .035, fw / .21), naht(min(f.y, 1. - f.y), .035, fw / .21)); k *= mix(.95, .78 + .4 * h1(i), nah) * (.9 + .2 * wolke(T.xy * 2.)); k = mix(k, vec3(.55, .48, .42), fu * .6); gRau = .5; gHoch = -fu * .002 * fein; }
else if (mk == 26.) {
  // Tafelparkett: Quadrate mit Rahmen und einer Raute aus dunklerem Holz
  vec2 q = T.xy / .86; vec2 i = floor(q), f = fract(q) - .5; float rand = max(abs(f.x), abs(f.y)); float raute = abs(f.x) + abs(f.y); bool quer = mod(i.x + i.y, 2.) > .5; float teil = rand > .4 ? 1. : raute < .22 ? 3. : raute < .4 ? 2. : 4.; vec2 g = teil == 1. ? (abs(f.x) > abs(f.y) ? T.yx : T.xy) : teil == 3. ? T.xy * mat2(.707, -.707, .707, .707) : quer ? T.xy : T.yx;
  float m = maser(g * 1.4 + i * 3.); k *= (teil == 2. ? .6 : teil == 1. ? .78 : teil == 3. ? .98 : 1.08) * (.8 + .24 * h1(i + teil)) * (.74 + .46 * mix(.5, m, nah)); float w = fw / .86; float fu = max(naht(abs(rand - .4), .004, w), max(naht(abs(raute - .22), .004, w), naht(.5 - rand, .004, w))); k *= 1. - .6 * fu; gRau = .28 + .14 * wolke(T.xy * 2.); }
else if (mk == 27.) { float w = wolke(T.xy * .12 + 3.); gLeucht = mix(vec3(.006, .01, .03), mix(vec3(.32, .55, .92), vec3(1.25), smoothstep(.42, .7, w)), uTag); k = vec3(0.); gRau = .3; }
else if (mk == 28.) { k = texture2D(uSchilder, T.xy).rgb; gRau = .5; }
else if (mk == 29.) { vec3 b = texture2D(uSchilder, T.xy).rgb; k = b * .4; gLeucht = b * T.z; gRau = .3; }
else if (mk == 30.) {
  // Gartenhaus: gestrichene Wand, unten ein grauer, gemalter Marmorsockel mit dunkler Linie, oben eine feine Leiste
  k *= .9 + .16 * wolke(T.xy * 1.3); float w = wolke(T.xy * 3.); vec3 m = vec3(.4, .42, .45) * (.8 + .4 * w); float ad = smoothstep(.05, .0, abs(wolke(T.xy * vec2(2.2, 3.6) + w * 1.4) - .5)); m = mix(m, vec3(.75), ad * .5 * nah); k = mix(k, m, step(T.y, .62)); k = mix(k, k * .35, smoothstep(.014 + fw, .004, min(abs(T.y - .62), abs(T.z - .12 - T.y)))); gRau = .85; }
else if (mk == 31.) {
  // Dichterzimmer: unten dunkle Felder mit Goldlinien, darüber die farbige Wand, oben ein breiter Rankenfries auf Dunkel
  float s = T.z; vec3 gold = vec3(.72, .5, .18); vec3 w = k * (.9 + .16 * wolke(T.xy * 1.5)); float x = fract(T.x / 1.25) * 1.25; float unten = step(T.y, 1.42); vec3 d = vec3(.035, .03, .032) * (.8 + .5 * wolke(T.xy * 6.)); vec2 p = abs(vec2(x - .625, T.y - .74)) - vec2(.5, .44); float feld = max(p.x, p.y); d = mix(d, vec3(.075, .035, .028) * (.7 + .6 * maser(T.yx)), step(feld, 0.)); d = mix(d, gold, smoothstep(.012 + fw, .003, abs(feld)) + smoothstep(.008 + fw, .002, abs(feld + .07)));
  k = mix(w, d, unten); float o = step(s - .62, T.y); float y = (T.y - s + .62) / .62; float ph = T.x * 5.2; float ra = smoothstep(.16, .05, abs(y - .5 - .22 * sin(ph))) + smoothstep(.13, .07, abs(length(vec2(fract(ph / 3.1416) - .5, (y - .5) * .9)) - .24)); vec3 fr = mix(vec3(.045, .05, .045), vec3(.62, .58, .46), clamp(ra, 0., 1.) * mix(.5, 1., nah)); k = mix(k, fr, o);
  float li = smoothstep(.02 + fw, .007, min(abs(T.y - 1.42), min(abs(T.y - s + .62), abs(T.y - s + .06)))); k = mix(k, gold, li); gMet = li * .7; gRau = mix(.75, .35, max(li, unten * .6)); }
else if (mk == 32.) { float r = floor(T.y / .085); vec2 q = vec2(T.x / .26 + mod(r, 2.) * .5, T.y / .085); vec2 i = floor(q), f = fract(q); float fu = max(naht(min(f.x, 1. - f.x), .03, fw / .26), naht(min(f.y, 1. - f.y), .08, fw / .085)); k *= mix(.95, .66 + .6 * h1(i), nah) * (.75 + .5 * wolke(T.xy * .8)); k = mix(k, vec3(.3, .27, .24), fu * .75); gHoch = -fu * .006 * fein; gRau = .95; }
else if (mk == 33.) { float r = floor(T.y / .46); float x = T.x + mod(r, 2.) * .49; vec2 f = vec2(fract(x / .98) * .98, fract(T.y / .46) * .46); float fu = max(naht(min(f.x, .98 - f.x), .004, fw), naht(min(f.y, .46 - f.y), .004, fw)); k *= (.95 + .07 * h1(vec2(floor(x / .98), r))) * (.94 + .1 * wolke(T.xy * 1.4)); k *= 1. - .2 * fu; gRau = .5; }
else if (mk == 34.) { vec2 q = T.xy / 1.2; vec2 i = floor(q), f = fract(q); float fu = max(naht(min(f.x, 1. - f.x), .003, fw / 1.2), naht(min(f.y, 1. - f.y), .003, fw / 1.2)); float ko = h1(floor(T.xy * 90.)); k *= (.92 + .1 * h1(i)) * mix(1., .86 + .28 * ko, fein); float band = step(5., mod(i.x + 100., 6.)) + step(5., mod(i.y + 100., 6.)); k = mix(k, vec3(.23, .26, .3) * mix(1., .8 + .4 * ko, fein), min(1., band)); k *= 1. - .35 * fu; gRau = .16 + .1 * wolke(T.xy * 1.5); }
else if (mk == 35.) {
  // Papiertapete: schmale Streifen, ein Blütchen dazwischen, oben und über dem Sockel eine bunte Borte
  float s = T.z; float x = fract(T.x / .19); k *= .9 + .14 * wolke(T.xy * 1.2); float st = smoothstep(.04, .0, abs(x - .5) - .16); vec2 bl = vec2(fract(T.x / .19 + .5) - .5, (fract(T.y / .24 + .5 * floor(T.x / .19 + .5)) - .5) * 1.26); float bt = smoothstep(.14, .08, length(bl) * (1. + .3 * sin(atan(bl.y, bl.x) * 5.))); vec3 w = mix(k, k * 1.18, st * nah); w = mix(w, k * .55, bt * nah * .8);
  float bo = max(step(s - .24, T.y), step(.82, T.y) * step(T.y, .94)); float by = T.y > s * .5 ? (T.y - s + .24) / .24 : (T.y - .82) / .12; float bg = smoothstep(.3, .18, length(vec2(fract(T.x * 4.) - .5, by - .5))); vec3 bf = mix(k * .42, k * 1.3, bg * mix(.5, 1., nah)); k = mix(w, bf, bo); k = mix(k, vec3(.62, .6, .55) * (.9 + .15 * wolke(T.xy * 2.)), step(T.y, .82)); k *= 1. - .5 * smoothstep(.01 + fw, .003, abs(T.y - .82)); gRau = .9; }
else if (mk == 36.) { gRau = .04; gMet = 1.; k = vec3(.82, .86, .86); }
else if (mk == 37.) { gRau = .32; }
else if (mk == 38.) {
  // Holztäfelung bis Schulterhöhe mit Spitzbögen, darüber ruhiger Putz und ein gemaltes Band
  float s = T.z; float hoch = min(2.1, s * .4); float x = fract(T.x / .72) - .5; vec3 w = k * (.9 + .15 * wolke(T.xy * 1.1)); vec3 h = vec3(.16, .085, .04) * (.6 + .7 * maser(T.yx)); float y = T.y - .25; float bo = hoch - .5; float ax = abs(x) * .72; float inn = y < bo - .32 ? ax - .29 : length(vec2(ax + .3, max(0., y - bo + .32))) - .59; float li = smoothstep(.035 + fw, .01, abs(inn)) * step(0., y); h *= mix(1., .62, step(inn, 0.) * step(0., y)); h *= 1. + li * .9; k = mix(w, h, step(T.y, hoch)); k = mix(k, vec3(.1, .05, .025), smoothstep(.05, .03, abs(T.y - hoch)));
  float b2 = step(hoch + .25, T.y) * step(T.y, hoch + .55); vec2 v4 = vec2(fract(T.x / .36) - .5, (T.y - hoch - .4) / .36); float vp = min(length(abs(v4) - vec2(.13, 0.)), length(abs(v4) - vec2(0., .13))); k = mix(k, mix(vec3(.4, .12, .08), vec3(.8, .6, .25), smoothstep(.13, .1, vp) * mix(.5, 1., nah)), b2 * .85); gHoch = li * .004 * nah * step(T.y, hoch); gRau = T.y < hoch ? .42 : .88; }
else if (mk == 39.) { gLeucht = k * (.7 + 1.1 * (1. - uTag)); k *= .5; gRau = .4; }
else if (mk == 40.) { gRau = .06; gHoch = wolke(T.xy * 9.) * .004 * nah; k *= .7 + .5 * wolke(T.xy * 6.); }
diffuseColor.rgb = k;`;
const KOPF = /* glsl */ `
varying vec3 vMass; varying vec3 vOrt; varying vec3 vNw; varying float vMk; varying float vRaum; uniform sampler2D uBilder, uSchilder; uniform vec4 uLo[${LICHTER}]; uniform vec4 uLn[${LICHTER}]; uniform float uLz, uTag;
float gRau, gMet, gHoch; vec3 gLeucht;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rau(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
float wolke(vec2 p){ return rau(p) * .5 + rau(p * 2.1 + 7.) * .3 + rau(p * 4.3 + 3.) * .2; }
/** Eine schmale Fuge: Wird sie feiner als ein Bildpunkt, verblasst sie, statt breiter zu werden. */
float naht(float d, float w, float f){ return smoothstep(w + f, w * .4, d) * min(1., 2. * w / (f + 1e-5)); }
/** Holz: lange Fasern, dazwischen ruhige Bögen. */
float maser(vec2 p){ float b = rau(vec2(p.x * .9, p.y * 7.)); return fract((b * 2.4 + p.y * 3.) * 3.) * .35 + rau(vec2(p.x * 3., p.y * 90.)) * .4 + b * .25; }
uniform vec4 uKa[${RAUMZAHL}], uKb[${RAUMZAHL}];
/** In den Ecken eines Zimmers ist es dunkler. Gerechnet aus den Maßen des Raums, unter der Empore und hinter den Regalen des Saals extra. */
float ecken(){ int r = int(vRaum + .5); r = r > 1 ? r - 9 : 0; vec4 a = uKa[r], b = uKb[r]; vec3 u = vOrt - a.xyz, o = b.xyz - vOrt; vec3 n = abs(vNw); vec3 d = max(vec3(0.), min(u, o)); vec3 q = 1. - .42 * exp(-d * vec3(2.3, 2.6, 2.3)); q = mix(q, vec3(1.), step(vec3(.7), n)); float k = q.x * q.y * q.z;
  if (r == 0) { vec2 p = vOrt.xz - vec2(1200., 0.); vec2 e = vec2(max(0., abs(p.x) - 6.8) / 4.6, p.y / 3.55); float aus = smoothstep(.94, 1.25, length(e)); float unten = step(vOrt.y, 5.12); float y = unten > .5 ? 5.1 - vOrt.y : vOrt.y - 5.6; k *= 1. - aus * unten * (.3 + .16 * exp(-abs(y) * .9)); if (n.y < .7) k *= 1. - .34 * exp(-max(0., y) * 3.) ; k *= 1. - .25 * exp(-abs(length(e) - 1.42) * 9.) * step(.7, n.y) * unten; }
  return k; }
float strich(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, r = b - a; return length(q - r * clamp(dot(q, r) / dot(r, r), 0., 1.)); }
float salve(vec2 p){ float d = 9.; vec2 q = p + vec2(.5, 0.);
  d = min(d, abs(length(q - vec2(0., .055)) - .05) + step(0., q.x) * step(q.y, .055) * 9.); d = min(d, abs(length(q - vec2(0., -.055)) - .055) + step(q.x, 0.) * step(-.055, q.y) * 9.);
  q = p + vec2(.25, 0.); d = min(d, min(strich(q, vec2(-.08, -.11), vec2(0., .11)), min(strich(q, vec2(.08, -.11), vec2(0., .11)), strich(q, vec2(-.045, -.03), vec2(.045, -.03)))));
  q = p; d = min(d, min(strich(q, vec2(-.05, .11), vec2(-.05, -.11)), strich(q, vec2(-.05, -.11), vec2(.06, -.11))));
  q = p - vec2(.25, 0.); d = min(d, min(strich(q, vec2(-.08, .11), vec2(0., -.11)), strich(q, vec2(.08, .11), vec2(0., -.11))));
  q = p - vec2(.5, 0.); d = min(d, min(strich(q, vec2(-.05, .11), vec2(-.05, -.11)), min(strich(q, vec2(-.05, .11), vec2(.06, .11)), min(strich(q, vec2(-.05, 0.), vec2(.04, 0.)), strich(q, vec2(-.05, -.11), vec2(.06, -.11))))));
  return smoothstep(.021, .013, d); }`;
/** Licht aus Fenstern und Lampen: eine kleine leuchtende Fläche, weich, nur im eigenen Zimmer. */
const LICHT = /* glsl */ `
{ vec3 n = normalize(vNw); if (!gl_FrontFacing) n = -n; vec3 a = vec3(0.); a += mix(vec3(.02, .017, .014), vec3(.13, .13, .135), uTag); int zahl = int(uLz + .5);
  for (int i = 0; i < ${LICHTER}; i++) { if (i >= zahl) break; vec4 o = uLo[i]; if (abs(o.w - vRaum) > .5) continue; vec4 r = uLn[i]; vec3 d = o.xyz - vOrt; float w2 = dot(d, d); d *= inversesqrt(w2 + 1e-4); bool lampe = r.w < 0.;
    float f = max(0., dot(n, d) * .82 + .18) * (lampe ? .5 + .5 * max(0., dot(-d, r.xyz)) : max(0., dot(-d, r.xyz) * .86 + .14)) / (w2 + 1.6);
    a += f * (lampe ? vec3(1., .7, .42) * -r.w * (1.12 - uTag) : mix(vec3(.05, .08, .17), vec3(1.2, 1.25, 1.36), uTag) * r.w); }
  gLeucht += diffuseColor.rgb * a * (1. - gMet * .35) * ecken(); totalEmissiveRadiance += gLeucht; }`;

export function innenStoff(u: Innenuni): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.45, shadowSide: THREE.DoubleSide, fog: false });
  m.customProgramCacheKey = () => 'leapinnen';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mass; attribute vec2 sorte; varying vec3 vMass, vOrt, vNw; varying float vMk, vRaum;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMass = mass; vMk = sorte.x; vRaum = sorte.y; vOrt = (modelMatrix * vec4(position, 1.)).xyz; vNw = mat3(modelMatrix) * normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${KOPF}`).replace('#include <map_fragment>', '').replace('#include <color_fragment>', `#include <color_fragment>\n${FARBE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 gg = sign(dt) * (dFdx(gHoch) * r1 + dFdy(gHoch) * r2); normal = normalize(abs(dt) * normal - gg); }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= .16;'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRau;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMet;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LICHT}`);
  };
  return m;
}
/**
 * Was sich im Haus spiegelt: helle Fenster, dunkler Boden, warme Wände. Ohne diese Vorlage spiegelte sich im Parkett der freie Himmel.
 */
export function spiegelBacken(renderer: THREE.WebGLRenderer): { bild: THREE.Texture; aufraeumen: () => void } {
  const s = new THREE.Scene(); const k = (f: string, l: number, b: number, h: number, t: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(l), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  k('#8f8a80', 0.42, 16, 7, 12, 0, 2, 0); k('#5a3c26', 0.2, 15.9, 0.1, 11.9, 0, -1.4, 0); k('#d8d6cf', 0.5, 15.9, 0.1, 11.9, 0, 5.4, 0);
  for (const z of [-5.9, 5.9]) for (const x of [-4.6, 0, 4.6]) k('#e8f2ff', 2.8, 1.5, 3, 0.1, x, 2.2, z);
  const g = new THREE.PMREMGenerator(renderer); const z = g.fromScene(s, 0.03); g.dispose(); s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  return { bild: z.texture, aufraeumen: () => z.dispose() };
}
