import * as THREE from 'three';
import type { Bauer } from '../abenteuer/bauer';
import type { Art as Stoff } from '../abenteuer/oberflaechen';

/**
 * Runde Körper und Gelenke für alles, was sich bewegt.
 *
 * Beine, Arme, Hufe und Räder drehen sich in der Grafikkarte: Jede Ecke weiß, um welches Gelenk sie sich dreht, und jede Figur bekommt nur eine Zahl
 * mit, nämlich ihren zurückgelegten Weg. So kosten siebzig Leute nicht mehr als stehende.
 */
type P = readonly [number, number, number];
/** Ein Querschnitt: Lage auf der Achse, halbe Breite (x), halbe Tiefe oder Höhe, Versatz davon. */
export type Schnitt = readonly [t: number, rx: number, rq: number, ox?: number, oq?: number];

/** Von weit weg genügen weniger Ecken, und Knöpfe sieht dann niemand. Gilt nur, während `tu` baut. */
let grob = false;
export const istGrob = () => grob;
export function inGrob(tu: () => void) { grob = true; try { tu(); } finally { grob = false; } }

/** Spannt eine glatte Haut über Querschnitte. `ecke`: 2 ist rund, 5 ist ein Kasten mit weichen Kanten. */
export function haut(schnitte: readonly Schnitt[], n = 10, achse: 'y' | 'z' = 'y', ecke = 2, falten = 0): THREE.BufferGeometry {
  if (grob) { n = ecke > 2 ? Math.max(8, 2 * Math.round(n * 0.25)) : Math.max(5, Math.round(n * 0.5)); falten = 0; }
  const p: number[] = [];
  const idx: number[] = [];
  const rund = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / ecke);
  const punkt = (s: Schnitt, a: number, q: number) => { const [x, r] = [(s[3] ?? 0) + a, (s[4] ?? 0) + q]; if (achse === 'y') p.push(x, s[0], r); else p.push(x, r, s[0]); };
  for (const [j, s] of schnitte.entries()) for (let i = 0; i < n; i++) { const w = ((i + 0.5) / n) * Math.PI * 2; const f = falten ? 1 + Math.cos(i * Math.PI) * falten * (j / (schnitte.length - 1)) : 1; punkt(s, rund(Math.cos(w)) * s[1] * f, rund(Math.sin(w)) * s[2] * f); }
  const m = schnitte.length;
  for (let j = 0; j + 1 < m; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [j * n + i, j * n + ((i + 1) % n), (j + 1) * n + ((i + 1) % n), (j + 1) * n + i]; idx.push(a, b, c, a, c, d); }
  for (const [j, um] of [[0, true], [m - 1, false]] as const) { const o = p.length / 3; punkt(schnitte[j]!, 0, 0); for (let i = 0; i < n; i++) { const [a, b] = [j * n + i, j * n + ((i + 1) % n)]; if (um) idx.push(o, b, a); else idx.push(o, a, b); } }
  // Der Umlaufsinn hängt von Achse und Richtung ab. Am Rauminhalt sieht man, ob außen auch außen ist.
  let inhalt = 0;
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3]; inhalt += p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) - p[a + 1]! * (p[b]! * p[c + 2]! - p[b + 2]! * p[c]!) + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!); }
  if (inhalt < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2]!, idx[i + 1]!];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * Ein Gelenk dreht um eine Querachse bei (y, z): `ruhe + weite · sin(weg · takt + versatz)`. Unterhalb von `knie` biegt es sich noch einmal:
 * positiv wie ein Knie (nur beim Vorschwingen), negativ wie ein Ellbogen (immer etwas). `rad`: rollt statt zu schwingen.
 */
export type Gelenk = { y: number; z?: number; knie?: number; beugt?: number; weite?: number; takt?: number; versatz?: number; ruhe?: number; rad?: number };
const SEHR_TIEF = -99;
const gelenkWerte = (g: Gelenk): [number[], number[]] => [[g.y, g.z ?? 0, g.knie ?? SEHR_TIEF, g.versatz ?? 0], g.rad ? [0, 1 / g.rad, 0, 99] : [g.weite ?? 0, g.beugt ?? 0, g.takt ?? 4.2, g.ruhe ?? 0]];

/** Wer läuft, hebt das in der Grafikkarte; wer nur dasteht (Arbeiter am Gerüst, Seeleute), wird gleich gebogen. */
export type Phase = number | null;
const LISTE = new WeakMap<Bauer, { von: number; bis: number; werte: [number[], number[]] }[]>();
const merken = (b: Bauer, von: number, werte: [number[], number[]]) => { const l = LISTE.get(b); const q = { von, bis: b.zahl, werte }; if (l) l.push(q); else LISTE.set(b, [q]); };

/**
 * Was an Gebäuden läuft: Räder, Kräne, Hämmer, Fahnen. Alles, was `bau` hinzufügt, bewegt sich, solange der Betrieb arbeitet.
 * `x`, `y`, `z`: dreht um diese Achse durch den Punkt `p` (die beiden anderen Richtungen). `pendel`: schwingt um die z-Achse. `hub`: geht auf und ab
 * (`weite`) und dabei nach vorn (`p[1]`) oder zur Seite. `wimpel`: eine Fahne, die nach vorn oder hinten weht statt zur Seite. `flamme`: züngelt über ihrem Fuß `y`, oben am stärksten. `schwing`: geht um die x-Achse vor und zurück wie ein Ruder, `p` = (y, z). `schaut`: dreht sich ein wenig hin und her, wie jemand, der sich umsieht. `fahne`: weht von der Stange bei `p` = (x, z) weg. `tuch`: hängt an einer Leine in Höhe `p[0]`.
 */
export type Antrieb = { art: 'x' | 'y' | 'z' | 'pendel' | 'hub' | 'fahne' | 'tuch' | 'flamme' | 'schaut' | 'schwing' | 'wimpel'; p: readonly [number, number]; tempo: number; weite?: number; versatz?: number; y?: number };
const CODE = { x: 99, z: 98, y: 97, hub: 96, fahne: 95, pendel: 94, tuch: 93, flamme: 91, schaut: 90, wimpel: 89, schwing: 0 };
export function bewegt(b: Bauer, a: Antrieb, bau: () => void) {
  const von = b.zahl; bau();
  if (a.art === 'schwing') { merken(b, von, [[a.p[0], a.p[1], SEHR_TIEF, a.versatz ?? 0], [a.weite ?? 0.3, 0, a.tempo, 0]]); return; }
  merken(b, von, a.art === 'hub' ? [[a.weite ?? 0.3, a.p[1], a.p[0], a.versatz ?? 0], [0, a.tempo, 0, CODE.hub]] : [[a.p[0], a.p[1], a.art === 'y' ? a.weite ?? 0 : a.y ?? 0, a.versatz ?? 0], [a.weite ?? 0.1, a.tempo, 3.2, CODE[a.art]]]);
}

/** Vogelflügel: dreht an der Schulter (|x| = `schulter`), die Hand ab `hand` hinkt nach. Der Weg der Figur ist hier die Phase des Schlags, `weite` Null heißt gleiten. */
/** Eine Flamme: außen rot, innen gelb, jede Zunge flackert für sich, dazu ein paar Funken. `h` ist ihre Höhe. */
export function flamme(b: Bauer, x: number, y: number, z: number, h: number, zungen = 5) {
  for (let i = 0; i < zungen; i++) {
    const w = i * 2.4; const d = i ? h * 0.17 : 0; const l = h * (i ? 0.62 + ((i * 5) % 3) * 0.14 : 1);
    for (const [k, f] of i ? [[1, i % 2 ? '#ff6a00' : '#ff8c00']] as const : [[1, '#ff5000'], [0.72, '#ffae00'], [0.46, '#ffe94a']] as const)
      bewegt(b, { art: 'flamme', p: [x, z], y, tempo: 7.5 + (i % 3) * 1.9, weite: 0.24, versatz: i * 1.7 + k }, () => b.rein(haut([[0, 0.05 * h * k, 0.05 * h * k], [l * 0.22 * k, 0.17 * h * k, 0.17 * h * k], [l * 0.6 * k, 0.09 * h * k, 0.09 * h * k, 0.03 * h], [l * k, 0.006, 0.006, -0.02 * h]], 7), f, 'leuchte', [x + Math.cos(w) * d + (1 - k) * 0.42 * h, y + (1 - k) * 0.02, z + Math.sin(w) * d + (1 - k) * 0.52 * h]));
  }
  if (h > 0.5) for (let i = 0; i < 5; i++) bewegt(b, { art: 'hub', p: [Math.cos(i * 2.4) * 0.3 * h, Math.sin(i * 2.4) * 0.3 * h], tempo: 2.2 + (i % 3) * 0.7, weite: h * (0.9 + (i % 2) * 0.5), versatz: i * 1.9 }, () => b.rein(new THREE.OctahedronGeometry(0.028 * Math.min(1.4, h)), '#ffd27a', 'leuchte', [x, y + 0.25 * h, z]));
}
/** Wer an einem Haus steht, ist kein Denkmal: Er sieht sich um. */
export const schautSich = (b: Bauer, x: number, z: number, bau: () => void) => bewegt(b, { art: 'schaut', p: [x, z], tempo: 0.55 + ((Math.abs(x * 7 + z * 13) % 5) / 5) * 0.4, weite: 0.3, versatz: x * 3 + z * 5 }, bau);

export function fluegelschlag(b: Bauer, a: { schulter: number; hand: number; weite: number }, bau: () => void) { const von = b.zahl; bau(); merken(b, von, [[a.schulter, a.hand, 0, 0], [a.weite, 0, 0, 92]]); }

function drehen(v: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, w: number, y: number, z: number) { const [a, b, c, s] = [v.getY(i) - y, v.getZ(i) - z, Math.cos(w), Math.sin(w)]; v.setY(i, y + a * c - b * s); v.setZ(i, z + a * s + b * c); }
export function teil(b: Bauer, ph: Phase, g: Gelenk | undefined, geo: THREE.BufferGeometry, f: string, art: Stoff, p: P = [0, 0, 0], dreh: P = [0, 0, 0], s: P = [1, 1, 1], unten?: string) {
  if (grob) { geo.computeBoundingSphere(); if (geo.boundingSphere!.radius * Math.max(...s) < 0.05) { geo.dispose(); return; } }
  if (!g) { b.rein(geo, f, art, p, dreh, s, unten); return; }
  if (ph === null) { const von = b.zahl; b.rein(geo, f, art, p, dreh, s, unten); merken(b, von, gelenkWerte(g)); return; }
  geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)), new THREE.Vector3(...s)));
  const [pos, nor] = [geo.attributes['position']!, geo.attributes['normal']!];
  const u = ph + (g.versatz ?? 0);
  const [oben, beugt] = [(g.ruhe ?? 0) + (g.weite ?? 0) * Math.sin(u), g.beugt ?? 0];
  for (let i = 0; i < pos.count; i++) {
    const k = beugt * (beugt > 0 ? Math.max(0, -Math.cos(u)) : 1) * THREE.MathUtils.smoothstep((g.knie ?? SEHR_TIEF) + 0.05 - pos.getY(i), 0, 0.1);
    drehen(pos as THREE.BufferAttribute, i, k, g.knie ?? 0, g.z ?? 0); drehen(nor as THREE.BufferAttribute, i, k, 0, 0);
    drehen(pos as THREE.BufferAttribute, i, oben, g.y, g.z ?? 0); drehen(nor as THREE.BufferAttribute, i, oben, 0, 0);
  }
  b.rein(geo, f, art, [0, 0, 0], [0, 0, 0], [1, 1, 1], unten);
}
/** Jeder Schornstein sagt selbst, wo es aus ihm raucht. */
const SCHLOTE = new WeakMap<Bauer, [number, number, number][]>();
export const schlotMerken = (b: Bauer, x: number, y: number, z: number) => { const l = SCHLOTE.get(b); if (l) l.push([x, y, z]); else SCHLOTE.set(b, [[x, y, z]]); };
export const schloteVon = (b: Bauer) => SCHLOTE.get(b) ?? [];

/** Hängt die Gelenke an das fertige Netz. */
export function gelenkeAnhaengen(b: Bauer, g: THREE.BufferGeometry) {
  const l = LISTE.get(b);
  if (!l) return;
  LISTE.delete(b);
  const n = g.attributes['position']!.count;
  const [a, k] = [new Float32Array(n * 4), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) a[i * 4 + 2] = SEHR_TIEF;
  for (const q of l) { const [x, y] = q.werte; for (let i = q.von; i < q.bis; i++) { a.set(x, i * 4); k.set(y, i * 4); } }
  g.setAttribute('aGelenk', new THREE.BufferAttribute(a, 4)); g.setAttribute('aKraft', new THREE.BufferAttribute(k, 4));
  g.userData['geht'] = true;
}

/** Farben, die erst beim Zeichnen feststehen: Lack und Kleidung nimmt die Farbe der einzelnen Figur, Haut und Haar würfelt sie daraus. */
export const [EIGEN, HAUT, HAAR] = ['#ffffff', '#ff00ff', '#00ff00'];

/** Der Werkstoff dazu: derselbe wie für alle Dinge, nur dreht er vorher die Gelenke. */
export function gehstoff(vorlage: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  const s = vorlage.clone();
  const alt = vorlage.onBeforeCompile;
  s.onBeforeCompile = (p, r) => {
    alt.call(vorlage, p, r);
    p.vertexShader = p.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aGelenk, aKraft; attribute float aWeg; uniform float uNacht;
vec2 dreh(vec2 q, float w) { float c = cos(w), s = sin(w); return vec2(q.x * c - q.y * s, q.x * s + q.y * c); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float gw = 0., gk = 0., weg = aWeg;
// Gebäude tragen −1 statt eines Weges: Sie laufen nach der Uhr, jedes ein wenig versetzt. −2 heißt, dass der Betrieb steht.
#ifdef USE_INSTANCING
if (aWeg < -.5) weg = aWeg < -1.5 ? 0. : uZeit + instanceMatrix[3].x * .37 + instanceMatrix[3].z * .61;
#endif
int gm = aKraft.w > 50. ? int(aKraft.w + .5) : 0;
if (gm == 99) gw = weg * aKraft.y;
else if (gm == 98) objectNormal.xy = dreh(objectNormal.xy, weg * aKraft.y);
else if (gm == 97) objectNormal.xz = dreh(objectNormal.xz, weg * aKraft.y);
else if (gm == 94) objectNormal.xy = dreh(objectNormal.xy, aKraft.x * sin(weg * aKraft.y + aGelenk.w));
else if (gm == 90) objectNormal.xz = dreh(objectNormal.xz, aKraft.x * (sin(weg * aKraft.y + aGelenk.w) + .5 * sin(weg * aKraft.y * 2.3 + aGelenk.w * 3.)));
else if (gm == 92) { float s = sign(position.x); objectNormal.xy = dreh(objectNormal.xy, s * (aKraft.x * sin(weg) + .1 + step(aGelenk.y, abs(position.x)) * (aKraft.x * .85 * sin(weg - 1.05) - .16))); }
else if (gm == 89) objectNormal = normalize(objectNormal + vec3(0., 0., cos(distance(position.xz, aGelenk.xy) * 3.2 - weg * aKraft.y) * .35));
else if (gm == 95) objectNormal = normalize(objectNormal + vec3(cos(distance(position.xz, aGelenk.xy) * 3.2 - weg * aKraft.y) * .35, 0., 0.));
else if (gm == 0) { float u = weg * aKraft.z + aGelenk.w; gw = aKraft.w + aKraft.x * sin(u); gk = aKraft.y * (aKraft.y > 0. ? max(0., -cos(u)) : 1.) * smoothstep(0., .1, aGelenk.z + .05 - position.y); }
objectNormal.yz = dreh(objectNormal.yz, gw + gk);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
if (gm == 98) transformed.xy = dreh(transformed.xy - aGelenk.xy, weg * aKraft.y) + aGelenk.xy;
else if (gm == 97) { transformed.xz = dreh(transformed.xz - aGelenk.xy, weg * aKraft.y) + aGelenk.xy; transformed.y += aGelenk.z * sin(weg * aKraft.y * 2.7 + aGelenk.w); }
else if (gm == 94) transformed.xy = dreh(transformed.xy - aGelenk.xy, aKraft.x * sin(weg * aKraft.y + aGelenk.w)) + aGelenk.xy;
else if (gm == 92) { float s = sign(position.x); vec2 q = transformed.xy; if (abs(q.x) > aGelenk.y) q = dreh(q - vec2(s * aGelenk.y, 0.), s * (aKraft.x * .85 * sin(weg - 1.05) - .16)) + vec2(s * aGelenk.y, 0.); transformed.xy = dreh(q - vec2(s * aGelenk.x, 0.), s * (aKraft.x * sin(weg) + .1)) + vec2(s * aGelenk.x, 0.); }
else if (gm == 90) transformed.xz = dreh(transformed.xz - aGelenk.xy, aKraft.x * (sin(weg * aKraft.y + aGelenk.w) + .5 * sin(weg * aKraft.y * 2.3 + aGelenk.w * 3.))) + aGelenk.xy;
else if (gm == 91) { float h = max(0., position.y - aGelenk.z); float u = weg * aKraft.y + aGelenk.w; transformed.y += h * aKraft.x * (sin(u) + .6 * sin(u * 1.7 + 1.)); transformed.xz += h * aKraft.x * 1.1 * vec2(sin(u * .9 - h * 4.), cos(u * .73 - h * 3.3)); }
else if (gm == 96) { float h = .5 - .5 * cos(weg * aKraft.y + aGelenk.w); transformed.y += aGelenk.x * h; transformed.z += aGelenk.y * h; transformed.x += aGelenk.z * h; }
else if (gm == 93) transformed.z += sin(position.x * 1.9 - weg * aKraft.y + position.y) * aKraft.x * max(0., aGelenk.x - position.y);
else if (gm == 89) { float d = distance(position.xz, aGelenk.xy); float q = d * 3.2 - weg * aKraft.y + position.y * .8; transformed.x += sin(q) * aKraft.x * d; transformed.y += cos(q * .7) * aKraft.x * d * .35; }
else if (gm == 95) { float d = distance(position.xz, aGelenk.xy); float q = d * 3.2 - weg * aKraft.y + position.y * .8; transformed.z += sin(q) * aKraft.x * d; transformed.y += cos(q * .7) * aKraft.x * d * .35; }
else {
transformed.yz = dreh(transformed.yz - aGelenk.zy, gk) + aGelenk.zy;
transformed.yz = dreh(transformed.yz - aGelenk.xy, gw) + aGelenk.xy; }`)
      .replace('#include <color_vertex>', `vColor = vec4(1.); vColor.rgb = color.rgb;
// Leuchtendes strahlt nachts viel stärker. Eine Flamme würde davon rosa.
if (aKraft.w > 90.5 && aKraft.w < 91.5) vColor.rgb *= 1. - .66 * uNacht;
{ vec3 eigen = vec3(.09, .2, .3);
#ifdef USE_INSTANCING_COLOR
eigen = instanceColor.rgb;
#endif
float wurf = fract(dot(eigen, vec3(17.3, 31.7, 9.1)));
if (aWeg < -.5) {
#ifdef USE_INSTANCING_COLOR
vColor.rgb *= instanceColor.rgb;
#endif
}
else if (min(color.r, min(color.g, color.b)) > .995) vColor.rgb = eigen;
else if (color.r > .995 && color.b > .995) vColor.rgb = wurf < .5 ? vec3(.85, .52, .34) : wurf < .72 ? vec3(.6, .3, .16) : wurf < .88 ? vec3(.28, .115, .055) : vec3(.92, .62, .46);
else if (color.g > .995 && color.r + color.b < .01) { float h = fract(wurf * 7.); vColor.rgb = h < .35 ? vec3(.07, .032, .014) : h < .6 ? vec3(.02, .014, .011) : h < .8 ? vec3(.42, .24, .08) : h < .92 ? vec3(.3, .085, .02) : vec3(.5, .48, .45); } }`);
  };
  s.customProgramCacheKey = () => 'goldhafen-geht';
  return s;
}
/** Wer in einer Gasse hinter einem Haus steht, scheint hindurch: Gemalt wird nur, was mindestens zwei Meter hinter etwas anderem liegt. */
export function durchscheinstoff(vorlage: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  const s = gehstoff(vorlage);
  const alt = s.onBeforeCompile;
  s.onBeforeCompile = (p, r) => {
    alt.call(s, p, r);
    p.vertexShader = p.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 q = projectionMatrix * (mvPosition + vec4(0., 0., 2., 0.)); gl_Position.z = q.z / q.w * gl_Position.w; }');
  };
  s.customProgramCacheKey = () => 'goldhafen-durch';
  s.transparent = true; s.opacity = 0.62; s.depthWrite = false; s.depthFunc = THREE.GreaterDepth;
  return s;
}
