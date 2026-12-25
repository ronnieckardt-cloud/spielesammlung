import * as THREE from 'three';
import { DACHTUER, HAUSTUEREN } from './raeume';
import { bodenHoehe, strahl } from './stadt';
/**
 * Türen, durch die man hineinkann — Ronni: „Die müssten markiert sein, auch mit so einem Leuchtstreifen.“ Grünes Licht um den Türrahmen, drei Pfeile am
 * Boden und ein Türschild darüber. Grün gehört nur den Türen: Orange ist das Ziel, Hellblau sind die freiwilligen Aufgaben.
 */
const GRUEN = '#4dff9a';
function schildBild(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#0c3b26'; g.beginPath(); g.roundRect(6, 6, 116, 116, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = GRUEN; g.stroke();
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(62, 26, 40, 76, 4); g.fill(); g.fillStyle = '#0c3b26'; g.beginPath(); g.arc(71, 66, 4, 0, 7); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(22, 64); g.lineTo(50, 64); g.moveTo(38, 50); g.lineTo(52, 64); g.lineTo(38, 78); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function tuerlichterBauen(): { gruppe: THREE.Group; stellen: (h: { x: number; y: number; z: number }, zeit: number, ruhig: boolean, an: boolean) => void } {
  const gruppe = new THREE.Group(); const p: number[] = []; const a: number[] = []; const schilder: THREE.Sprite[] = [];
  const bild = new THREE.SpriteMaterial({ map: schildBild(), transparent: true, depthWrite: false, fog: false });
  for (const t of [...HAUSTUEREN.map((q) => ({ ...q.aussen, y: bodenHoehe(q.aussen.x, q.aussen.z, 1.5), /** Vor dem Theater stehen Stufen und Säulen, vor dem Atrium hängt eine Markise. */ vor: q.id === 'theater' ? 2.1 : 0.34, hoch: q.id === 'theater' ? 3.7 : q.id === 'atrium' ? 2.35 : 3.1 })), { ...DACHTUER.aussen, vor: 0.34, hoch: 2.45 }]) {
    const [c, s] = [Math.cos(t.blick), Math.sin(t.blick)]; const y = bodenHoehe(t.x, t.z, t.y + 0.5); const weit = strahl(t.x, y + 1, t.z, c, 0, s, 6)?.weit ?? 1.5;
    // u quer zur Tür, v nach oben, w von der Wand weg
    const punkt = (u: number, v: number, w: number, k: number) => { const d = weit - w; p.push(t.x + c * d - s * u, y + v, t.z + s * d + c * u); a.push(k); };
    const viereck = (q: readonly (readonly [number, number, number, number])[]) => { for (const i of [0, 1, 2, 0, 2, 3]) punkt(...q[i]!); };
    const oben = t.hoch; const B = t.y > 40 ? 0.85 : 1.5; const W = t.vor;
    // Rahmen: kräftiger Streifen, außen herum ein weicher Schein
    for (const [d, k] of [[0.09, 1], [0.34, 0.22]] as const) for (const u of [-1, 1]) viereck([[u * B - d, 0.04, W, k], [u * B + d, 0.04, W, k], [u * B + d, oben + d, W, k], [u * B - d, oben + d, W, k]]);
    for (const [d, k] of [[0.09, 1], [0.34, 0.22]] as const) viereck([[-B, oben - d, W, k], [B, oben - d, W, k], [B, oben + d, W, k], [-B, oben + d, W, k]]);
    // Drei Pfeile auf dem Boden zeigen hinein
    for (let i = 0; i < 3; i++) { const w = weit + 0.2 + i * 0.95; const k = 0.95 - i * 0.22; for (const u of [-1, 1]) viereck([[0, 0.07, w - 0.42, k], [0, 0.07, w - 0.12, k], [u * 0.75, 0.07, w + 0.42, k], [u * 0.75, 0.07, w + 0.12, k]]); }
    const m = new THREE.Sprite(bild); m.position.set(t.x + c * (weit - 0.9), y + oben + 1.15, t.z + s * (weit - 0.9)); gruppe.add(m); schilder.push(m);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(a, 1));
  const stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(GRUEN).multiplyScalar(1.5) }, a: { value: 1 } }, vertexShader: 'attribute float k; varying float d; void main(){ d = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float d; uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c, d * a); }' });
  gruppe.add(new THREE.Mesh(g, stoff)); gruppe.matrixAutoUpdate = false;
  return { gruppe, stellen(h, zeit, ruhig, an) {
    gruppe.visible = an; if (!an) return;
    // Ein langsames Atmen, kein Blinken: gut ein Hertz ist die Grenze, das hier ist ein halbes.
    stoff.uniforms['a']!.value = ruhig ? 0.95 : 0.88 + Math.sin(zeit * 3) * 0.12;
    // Aus der Ferne wächst das Schild etwas mit, damit man es überhaupt findet.
    for (const m of schilder) { const d = Math.hypot(m.position.x - h.x, m.position.z - h.z); m.visible = d < 190 && Math.abs(m.position.y - h.y) < 60; m.scale.setScalar(Math.min(3.2, Math.max(1, d / 26))); }
  } };
}
