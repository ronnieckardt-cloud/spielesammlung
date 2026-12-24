import * as THREE from 'three';
import { bauen, F } from './kleidung3d';
import type { Uni } from './stoffe3d';
import bildUrl from './gesichter.jpg';

/**
 * Hautzeichnung der Köpfe. Das Bild trägt keine Farbe, sondern drei Werte: Helligkeit gegen den Hautton, Durchblutung und Haar.
 * So passt eine Zeichnung zu jedem Hautton. Bis es geladen ist, steht dort glatte Haut.
 */
let bild: THREE.Texture | null = null;
export function gesichtBild(): THREE.Texture {
  if (bild) return bild;
  const t = new THREE.DataTexture(new Uint8Array([128, 0, 0, 255]), 1, 1) as THREE.Texture;
  t.needsUpdate = true; bild = t;
  if (typeof Image === 'undefined') return t;
  const i = new Image();
  i.onload = () => { t.dispose(); Object.assign(t, { isDataTexture: false, image: i, flipY: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, unpackAlignment: 4 }); t.needsUpdate = true; };
  i.src = bildUrl;
  return t;
}
/** Malt Haut nach der Zeichnung. `q` ist die Bildstelle, `haar` die Farbe der Brauen. Liefert 1 auf den Zähnen. */
export const GESICHT = /* glsl */ `
float gesicht(inout vec3 fg, inout float rau, out float relief, vec2 q, vec3 haar){
  relief = 0.; if (q.x > 1.2) { fg = vec3(.74, .7, .61); rau = .28; return 1.; }
  vec3 b = texture2D(uGes, q).rgb; float hell = b.r * 2.; relief = hell - 1.;
  fg *= pow(clamp(hell, .12, 1.6), 1.9); fg = mix(fg, fg * vec3(1.02, .5, .46), b.g * .82); rau = mix(rau, .36, smoothstep(.35, .8, b.g));
  fg = mix(fg, haar, min(1., b.b * 1.15)); return 0.; }`;

/** Flos Haut: gemeinsame Zeichnung, dazu Sommersprossen, Poren, Kopfhaut, Knie und Socken. */
export function floGesicht(u: Uni | null, haut: string, haar: string, frei: boolean) {
  return bauen(`floges${frei ? 'f' : ''}`, u, { color: haut, roughness: 0.5, envMapIntensity: 0.5 }, { uHaar: F(haar), uSocke: F('#f2f1ec'), uGes: { value: gesichtBild() } }, `uniform vec3 uHaar, uSocke; uniform sampler2D uGes; varying vec2 vG; ${GESICHT}`, /* glsl */ `
  vec3 p = vR - vec3(0., 1.688, .004); float x = abs(p.x); float vorn = smoothstep(.03, .06, p.z); float relief; vec3 ton = fg;
  float zahn = gesicht(fg, gRau, relief, vG, uHaar * .5); { float ha = smoothstep(-.133, -.188, p.y); fg = mix(fg, ton, ha); relief *= 1. - ha; }
  float grob = hn(vR * 95.), wolke = hn(vR * 31.); vec3 rot = ton * vec3(1.06, .72, .68);
  if (zahn < .5) {
    fg *= .96 + .04 * grob + .04 * wolke;
    // Durchblutung der Wangen und der Nasenspitze
    float ro = .34 * exp(-(pow((x - .042) / .017, 2.) + pow((p.y + .03) / .016, 2.))) * vorn + .22 * exp(-(x*x / .00016 + pow((p.y + .031) / .011, 2.))) * vorn;
    if (p.y < -.24) ro += .35 * smoothstep(.45, .6, hn(vR * 60.));
    fg = mix(fg, fg * vec3(1.06, .76, .72), clamp(ro, 0., 1.));
    // Sommersprossen: Punkte in versetzten Zellen, dicht auf der Nase, dünner auf den Wangen
    float wo = exp(-(x*x / .0024 + pow((p.y + .02) / .017, 2.))) * smoothstep(.052, .066, p.z);
    if (wo > .02) for (int i = 0; i < 2; i++) { float f = i == 0 ? 215. : 340.; vec2 q = vec2(p.x + p.y * .13, p.y) * f + float(i) * 7.3; vec2 c = floor(q); vec3 h = vec3(hh(vec3(c, 1.)), hh(vec3(c, 5.)), hh(vec3(c, 9.))); float r = .12 + .15 * h.z; float s = smoothstep(r, r * .4, length(fract(q) - .25 - .5 * h.xy)) * step(1. - wo * (i == 0 ? .75 : .55), hh(vec3(c, 13.))); fg = mix(fg, fg * vec3(.74, .58, .48), s * (.25 + .4 * h.x)); }
  }
  // Kopfhaut unter dem Haar
  ${frei ? 'fg *= 1. - .3 * smoothstep(.026, .052, p.y) * vorn;' : ''} // Rund ums Ohr: Koteletten davor, rasierter Ansatz dahinter
  float rund = smoothstep(.036, .024, p.z) * smoothstep(1., 1.12, length(vec2((p.z - .012) / .017, (p.y + .015) / .026))) * smoothstep(-.004, .012, p.y + .3 * max(0., p.z)) + smoothstep(.004, -.012, p.z) * smoothstep(-.05, -.028, p.y) * smoothstep(1., 1.15, length(vec2((p.z - .012) / .017, (p.y + .015) / .026)));
  rund *= smoothstep(.084, .078, x);
  float an = smoothstep(.0, .014, p.y - (${frei ? '.057' : '.069'} - x * .2)) + smoothstep(.016, .0, p.z) * smoothstep(-.055, -.035, p.y) * step(x, .0735) + rund; fg = mix(fg, uHaar * .62, clamp(an, 0., 1.) * .8 * step(-.06, p.y));
  // Beine: rötliche Knie, Socken mit Rippen
  if (vR.y < .9) { fg = mix(fg, rot, .3 * exp(-pow((vR.y - .505) / .035, 2.)) * step(0., vR.z)); float so = step(vR.y, .23); float rw = atan(x - .092, vR.z + .01); fg = mix(fg, uSocke * (.86 + .14 * sin(rw * 44.)), so); gH += so * sin(rw * 44.) * .0007 * max(nah, .2); gRau = mix(gRau, .95, so); }
  fg *= mix(vec3(.5, .27, .22), vec3(1.), pow(vE, .9));
  gH += (relief * .0011 + (hn(vR * 900.) - .5) * .00005 + (hn(vR * 260.) - .5) * .00007) * nah * (1. - zahn);`,
    'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .45, .32) * pow(kante, 2.5) * .18;', 'vG = uv;', 'varying vec2 vG;');
}
