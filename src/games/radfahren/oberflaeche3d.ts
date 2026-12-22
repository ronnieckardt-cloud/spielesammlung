import * as THREE from 'three';

/**
 * Die Oberflächen der Landschaft, im Code gerechnet: Gras, Erde, Fels.
 *
 * Alle drei sind **Helligkeitsbilder** um den Wert 1 herum. Die Farbe kommt aus den Eckpunkten, so genügt ein
 * Satz Bilder für alle vier Umgebungen. Jedes hat ein passendes Relief — erst daran bricht sich das Licht, und
 * eine Fläche hört auf, bemalte Pappe zu sein.
 */

const S = 256;

/** Rauschen, das an den Kanten nahtlos weitergeht (`p` = Zellen je Bild). */
export function rauschen(x: number, y: number, p: number, saat: number): number {
  const h = (i: number, j: number) => {
    const v = Math.sin((((i % p) + p) % p) * 127.1 + (((j % p) + p) % p) * 311.7 + saat * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const fx = x * p;
  const fy = y * p;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const u = fx - i;
  const v = fy - j;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
export const fbm = (x: number, y: number, p: number, saat: number, n = 4) => {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < n; i++) {
    s += a * rauschen(x, y, p << i, saat + i);
    a *= 0.5;
  }
  return s / (1 - Math.pow(0.5, n));
};

export function backen(hoehe: (x: number, y: number) => number, hell: (h: number, x: number, y: number) => number, relief: number) {
  const feld = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) feld[j * S + i] = hoehe(i / S, j / S);
  const bild = new Uint8Array(S * S * 4);
  const norm = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const k = (j * S + i) * 4;
      const w = Math.max(0, Math.min(255, hell(feld[j * S + i]!, i / S, j / S) * 190));
      bild[k] = bild[k + 1] = bild[k + 2] = w;
      const dx = (feld[j * S + ((i + 1) % S)]! - feld[j * S + ((i + S - 1) % S)]!) * relief;
      const dy = (feld[((j + 1) % S) * S + i]! - feld[((j + S - 1) % S) * S + i]!) * relief;
      const l = Math.hypot(dx, dy, 1);
      norm[k] = (-dx / l) * 127 + 128;
      norm[k + 1] = (-dy / l) * 127 + 128;
      norm[k + 2] = (1 / l) * 127 + 128;
      bild[k + 3] = norm[k + 3] = 255;
    }
  }
  return [bild, norm].map((d) => {
    const t = new THREE.DataTexture(d, S, S);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }) as [THREE.DataTexture, THREE.DataTexture];
}

/** Kiesel: Abstand zum nächsten von `p`×`p` verstreuten Punkten, als runde Buckel. */
function kiesel(x: number, y: number, p: number, saat: number, fuell: number): number {
  const i0 = Math.floor(x * p);
  const j0 = Math.floor(y * p);
  let best = 0;
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const i = i0 + di;
      const j = j0 + dj;
      const w = (k: number) => {
        const v = Math.sin((((i % p) + p) % p) * 91.7 + (((j % p) + p) % p) * 237.1 + saat * 13.1 + k * 53.3) * 24634.63;
        return v - Math.floor(v);
      };
      if (w(3) > fuell) continue;
      const r = 0.18 + w(2) * 0.3;
      const d = Math.hypot(x * p - i - 0.5 - (w(0) - 0.5) * 0.7, (y * p - j - 0.5 - (w(1) - 0.5) * 0.7) * 1.25) / r;
      if (d < 1) best = Math.max(best, Math.sqrt(1 - d * d) * r * 1.6);
    }
  }
  return best;
}

export function oberflaechenBauen() {
  const gras = backen(
    (x, y) => 0.55 * fbm(x, y, 8, 3) + 0.45 * rauschen(x + 0.02 * Math.sin(y * 40), y, 64, 5) * rauschen(x, y, 16, 9),
    (h, x, y) => 0.55 + h * 0.75 + (fbm(x, y, 16, 21, 3) - 0.5) * 0.4,
    3.4,
  );
  const erde = backen(
    (x, y) => 0.5 * fbm(x, y, 6, 1, 5) + 0.9 * kiesel(x, y, 14, 2, 0.45) + 0.55 * kiesel(x, y, 34, 7, 0.55),
    (h, x, y) => 0.66 + h * 0.62 + (fbm(x, y, 3, 31, 3) - 0.5) * 0.45,
    3.2,
  );
  const fels = backen(
    (x, y) => {
      // Schichtstein: waagerechte Bänke, von Rissen gebrochen.
      const w = y * 6 + fbm(x, y, 3, 11) * 1.4;
      const bank = w - Math.floor(w);
      // Grobes Bruchgestein: gekippte Flächen, dazu feine Risse.
      const bruch = Math.abs(fbm(x, y, 6, 17, 4) * 2 - 1);
      return 0.13 * Math.min(1, bank * 6) * (1 - bank * 0.4) + 0.3 * fbm(x, y * 0.5, 10, 23, 3) + 0.5 * fbm(x, y, 8, 13, 5) + 0.45 * Math.sqrt(bruch);
    },
    (h) => 0.42 + h * 0.85,
    3,
  );
  const wasser = backen((x, y) => 0.6 * fbm(x, y, 5, 41, 3) + 0.4 * rauschen(x, y, 22, 43), () => 1, 2.4);
  return { gras, erde, fels, wasser, freigeben: () => [...gras, ...erde, ...fels, ...wasser].forEach((t) => t.dispose()) };
}
export type Oberflaechen = ReturnType<typeof oberflaechenBauen>;

/**
 * Ein Bodenstoff, der je Eckpunkt zwischen Gras, Erde und Fels mischt (`mischung.x` = Erde, `.y` = Fels).
 * Ein einziger Werkstoff für die ganze Landschaft: keine Nähte zwischen Wiese, Weg und Schlucht.
 */
export function bodenStoff(o: Oberflaechen): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: o.gras[0], normalMap: o.gras[1], roughness: 0.94, metalness: 0 });
  m.normalScale.set(0.9, 0.9);
  m.onBeforeCompile = (s) => {
    s.uniforms['erdeBild'] = { value: o.erde[0] };
    s.uniforms['erdeRelief'] = { value: o.erde[1] };
    s.uniforms['felsBild'] = { value: o.fels[0] };
    s.uniforms['felsRelief'] = { value: o.fels[1] };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mischung;\nvarying vec2 vMischung;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMischung = mischung;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMischung;\nuniform sampler2D erdeBild, erdeRelief, felsBild, felsRelief;\nvec2 gMisch;')
      .replace('#include <map_fragment>', /* glsl */ `
        float korn = texture2D(map, vMapUv * .37).r;
        // Die Grenze zwischen Gras und Erde franst am Korn aus, statt weich zu verlaufen.
        gMisch = vec2(smoothstep(.35, .65, vMischung.x + (korn - .62) * .55), smoothstep(.3, .7, vMischung.y));
        float bild = mix(mix(texture2D(map, vMapUv).r, texture2D(erdeBild, vMapUv).r, gMisch.x), texture2D(felsBild, vMapUv * .5).r, gMisch.y);
        float gross = texture2D(map, vMapUv * .09).r;
        diffuseColor.rgb *= bild * bild * 1.95 * (.86 + gross * .22);`)
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = mix(mix(texture2D(normalMap, vNormalMapUv).xyz, texture2D(erdeRelief, vNormalMapUv).xyz, gMisch.x), texture2D(felsRelief, vNormalMapUv * .5).xyz, gMisch.y) * 2.0 - 1.0;');
  };
  return m;
}
