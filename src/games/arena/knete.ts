import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type P = readonly [number, number, number];

/** Sammelt gefärbte Grundkörper und backt sie zu **einem** Körper zusammen: viele Einzelheiten, ein Zeichenaufruf. */
export class Knete {
  private teile: THREE.BufferGeometry[] = [];

  rein(geo: THREE.BufferGeometry, farbe: string, p: P = [0, 0, 0], dreh: P = [0, 0, 0], s: P = [1, 1, 1]): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)), new THREE.Vector3(...s)));
    const c = new THREE.Color(farbe);
    const f = new Float32Array(g.attributes['position']!.count * 3);
    for (let i = 0; i < f.length; i += 3) f.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(f, 3));
    this.teile.push(g);
    return this;
  }
  kugel(r: number, farbe: string, p: P, s: P = [1, 1, 1], dreh: P = [0, 0, 0]) {
    return this.rein(new THREE.SphereGeometry(r, r > 0.17 ? 22 : r > 0.1 ? 16 : 9, r > 0.17 ? 16 : r > 0.1 ? 11 : 6), farbe, p, dreh, s);
  }
  kasten(m: P, farbe: string, p: P, rund = 0.05, dreh: P = [0, 0, 0]) {
    return this.rein(new RoundedBoxGeometry(...m, 3, Math.min(rund, Math.min(...m) / 2 - 1e-4)), farbe, p, dreh);
  }
  rolle(r1: number, r2: number, h: number, farbe: string, p: P, dreh: P = [0, 0, 0], ecken = 20) {
    return this.rein(new THREE.CylinderGeometry(r1, r2, h, ecken), farbe, p, dreh);
  }
  kapsel(r: number, l: number, farbe: string, p: P, dreh: P = [0, 0, 0]) {
    return this.rein(new THREE.CapsuleGeometry(r, l, 5, 14), farbe, p, dreh);
  }
  reif(r: number, d: number, farbe: string, p: P, dreh: P = [0, 0, 0], bogen = Math.PI * 2) {
    return this.rein(new THREE.TorusGeometry(r, d, 10, 26, bogen), farbe, p, dreh);
  }
  /** Drehkörper aus [Radius, Höhe]. */
  drehen(punkte: readonly (readonly [number, number])[], farbe: string, p: P = [0, 0, 0], dreh: P = [0, 0, 0]) {
    return this.rein(new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), 28), farbe, p, dreh);
  }
  fertig(): THREE.BufferGeometry {
    const g = mergeGeometries(this.teile)!;
    this.teile.forEach((t) => t.dispose());
    this.teile = [];
    return g;
  }
}

/**
 * Lackiertes Spielzeug. Die helle Kante gegen den Grund ist ein Streiflicht im Werkstoff: Von schräg oben verschwimmen
 * kleine Figuren sonst mit dem Boden.
 */
export function lackBauen(glatt = 0.36, kante = 0.55): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: glatt, envMapIntensity: 0.75, emissive: '#000000' });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance += vColor.rgb * pow(1. - max(0., dot(normalize(vNormal), normalize(vViewPosition))), 2.6) * ${kante.toFixed(2)};`,
    );
  };
  m.customProgramCacheKey = () => `lack${kante}`;
  return m;
}
