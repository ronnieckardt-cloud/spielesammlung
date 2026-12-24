import * as THREE from 'three';
import type { Leib } from './anatomie';
import { felder, rohNetz, type Rohnetz, type Teil } from './haut';

export { felder, type Teil } from './haut';
/** Fleck in der Ecke der Hautzeichnung ohne jede Zeichnung. */
export const GLATT = 0.004;
/** Aus dem gerechneten Netz wird ein Körper für three.js. */
export function netzAus(n: Rohnetz): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(n.ort, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(n.normale, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(n.si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(n.sw, 4));
  geo.setAttribute('ecke', new THREE.BufferAttribute(n.ao, 1));
  // Ohne eigene Zeichnung (Hände, Beine) zeigt die Bildstelle auf glatte Haut.
  geo.setAttribute('uv', new THREE.BufferAttribute(n.gesicht?.uv ?? new Float32Array((n.ort.length / 3) * 2).fill(GLATT), 2));
  if (n.gesicht) { geo.morphTargetsRelative = true; geo.morphAttributes['position'] = n.gesicht.mimik.map((q) => new THREE.BufferAttribute(q, 3)); geo.morphAttributes['normal'] = n.gesicht.mimikNormale.map((q) => new THREE.BufferAttribute(q, 3)); geo.userData['augeR'] = n.gesicht.augeR; }
  geo.setIndex(new THREE.BufferAttribute(n.index, 1));
  return geo;
}
export const teilNetz = (l: Leib, f: ReturnType<typeof felder>, teil: Teil, h: number) => netzAus(rohNetz(l, f, teil, h));
