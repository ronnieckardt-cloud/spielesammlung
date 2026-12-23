import * as THREE from 'three';
import type { Leib } from './anatomie';
import { felder, rohNetz, type Rohnetz, type Teil } from './haut';

export { felder, type Teil } from './haut';
/** Aus dem gerechneten Netz wird ein Körper für three.js. */
export function netzAus(n: Rohnetz): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(n.ort, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(n.normale, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(n.si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(n.sw, 4));
  geo.setAttribute('ecke', new THREE.BufferAttribute(n.ao, 1));
  geo.setIndex(new THREE.BufferAttribute(n.index, 1));
  return geo;
}
export const teilNetz = (l: Leib, f: ReturnType<typeof felder>, teil: Teil, h: number) => netzAus(rohNetz(l, f, teil, h));
