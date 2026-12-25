import * as THREE from 'three';
import { himmelBacken, type Tageszeit } from '../kuestenstadt/himmel';
import type { Uni } from './stoffe3d';

/** Himmel, Sonne, Wolkenschatten, Regen und Nacht. Vier Tageszeiten reihum, dazwischen wird weich überblendet. */
const f = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
const HIMMEL: readonly (Tageszeit & { nebel: number; hell: number })[] = [
  { sonne: v(-0.5, 0.52, 0.69), sonnenfarbe: f(1, 0.88, 0.7), sonnenkraft: 4, umgebung: 1, zenit: f(0.07, 0.2, 0.46), mitte: f(0.22, 0.45, 0.74), horizont: f(0.7, 0.81, 0.88), wolkeHell: f(1.3, 1.27, 1.2), wolkeDunkel: f(0.5, 0.58, 0.68), dunst: f(0.62, 0.72, 0.78), wasser: 0, lichter: 0, belichtung: 1, wolken: 0.8, nebel: 0.0012, hell: 1 },
  { sonne: v(-0.86, 0.23, 0.45), sonnenfarbe: f(1, 0.58, 0.28), sonnenkraft: 5, umgebung: 0.8, zenit: f(0.07, 0.12, 0.3), mitte: f(0.4, 0.28, 0.4), horizont: f(1.25, 0.6, 0.28), wolkeHell: f(1.6, 0.76, 0.45), wolkeDunkel: f(0.3, 0.22, 0.34), dunst: f(0.88, 0.52, 0.34), wasser: 0, lichter: 0.5, belichtung: 1, wolken: 0.9, nebel: 0.0016, hell: 0.85 },
  { sonne: v(-0.5, 0.5, -0.6), sonnenfarbe: f(0.5, 0.62, 0.95), sonnenkraft: 0.75, umgebung: 0.5, zenit: f(0.008, 0.014, 0.045), mitte: f(0.022, 0.04, 0.1), horizont: f(0.12, 0.11, 0.17), wolkeHell: f(0.1, 0.12, 0.2), wolkeDunkel: f(0.02, 0.026, 0.05), dunst: f(0.09, 0.09, 0.15), wasser: 0, lichter: 1, belichtung: 1, wolken: 0.55, nacht: true, nebel: 0.0017, hell: 0.6 },
  { sonne: v(0.8, 0.26, 0.42), sonnenfarbe: f(1, 0.74, 0.55), sonnenkraft: 3.4, umgebung: 0.85, zenit: f(0.1, 0.2, 0.42), mitte: f(0.42, 0.5, 0.68), horizont: f(1.05, 0.8, 0.68), wolkeHell: f(1.35, 1.05, 0.95), wolkeDunkel: f(0.42, 0.42, 0.54), dunst: f(0.84, 0.74, 0.7), wasser: 0, lichter: 0.2, belichtung: 1, wolken: 0.7, nebel: 0.0026, hell: 0.9 },
];
/** Winter: Die Sonne kommt kaum über die Dächer, und am Nachmittag beginnt schon die blaue Stunde. */
const WINTER: typeof HIMMEL = [
  { sonne: v(-0.62, 0.36, 0.7), sonnenfarbe: f(1, 0.8, 0.56), sonnenkraft: 3.3, umgebung: 0.86, zenit: f(0.1, 0.22, 0.47), mitte: f(0.33, 0.5, 0.74), horizont: f(0.9, 0.84, 0.82), wolkeHell: f(1.3, 1.2, 1.12), wolkeDunkel: f(0.5, 0.56, 0.68), dunst: f(0.72, 0.76, 0.84), wasser: 0, lichter: 0.16, belichtung: 1, wolken: 0.75, nebel: 0.0019, hell: 0.95 },
  { sonne: v(-0.88, 0.15, 0.44), sonnenfarbe: f(1, 0.5, 0.3), sonnenkraft: 1.5, umgebung: 0.62, zenit: f(0.035, 0.07, 0.24), mitte: f(0.15, 0.17, 0.42), horizont: f(0.86, 0.4, 0.36), wolkeHell: f(0.95, 0.46, 0.46), wolkeDunkel: f(0.13, 0.13, 0.28), dunst: f(0.36, 0.3, 0.46), wasser: 0, lichter: 0.85, belichtung: 1, wolken: 0.8, nebel: 0.0024, hell: 0.62 },
  { sonne: v(-0.5, 0.55, -0.6), sonnenfarbe: f(0.55, 0.68, 1), sonnenkraft: 1.1, umgebung: 0.55, zenit: f(0.01, 0.018, 0.055), mitte: f(0.03, 0.05, 0.12), horizont: f(0.13, 0.13, 0.21), wolkeHell: f(0.13, 0.15, 0.25), wolkeDunkel: f(0.025, 0.03, 0.06), dunst: f(0.1, 0.115, 0.19), wasser: 0, lichter: 1, belichtung: 1, wolken: 0.5, nacht: true, nebel: 0.0022, hell: 0.6 },
  { sonne: v(0.82, 0.2, 0.44), sonnenfarbe: f(1, 0.66, 0.52), sonnenkraft: 2.7, umgebung: 0.8, zenit: f(0.12, 0.2, 0.42), mitte: f(0.45, 0.46, 0.64), horizont: f(1.05, 0.74, 0.7), wolkeHell: f(1.3, 0.95, 0.92), wolkeDunkel: f(0.42, 0.4, 0.54), dunst: f(0.82, 0.72, 0.76), wasser: 0, lichter: 0.45, belichtung: 1, wolken: 0.7, nebel: 0.0034, hell: 0.86 },
];
/** Ein Tag dauert zwanzig Minuten. */
export const TAG = 1200;

export function lichtBauen(renderer: THREE.WebGLRenderer, szene: THREE.Scene, u: Uni) {
  const himmel = new Map<number, ReturnType<typeof himmelBacken>>();
  const holen = (i: number) => { let h = himmel.get(i); if (!h) himmel.set(i, (h = himmelBacken(renderer, (i > 3 ? WINTER : HIMMEL)[i % 4]!, 2048))); return h; };
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(2100, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...u, uGrau: { value: 0 }, uGrauTon: { value: f(0.5, 0.55, 0.6) } },
    vertexShader: 'varying vec3 vR; void main(){ vR = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vR; uniform sampler2D uHimmelA, uHimmelB; uniform float uMisch, uHell, uGrau; uniform vec3 uGrauTon;
      void main(){ vec3 r = normalize(vR); vec2 q = vec2(atan(abs(r.z) < 1e-5 ? 1e-5 : r.z, r.x) * .1591549 + .5, asin(clamp(r.y, -1., 1.)) * .3183099 + .5);
      vec3 c = mix(textureLod(uHimmelA, q, 0.).rgb, textureLod(uHimmelB, q, 0.).rgb, uMisch); c = mix(c, uGrauTon * (.7 + .3 * r.y), uGrau); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
  kuppel.frustumCulled = false; kuppel.renderOrder = -10;
  const nebel = new THREE.FogExp2('#9fb8c8', 0.0009);
  szene.fog = nebel;
  const sonne = new THREE.DirectionalLight('#ffffff', 3);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 460 });
  sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.07; sonne.shadow.radius = 2.5;
  const fuell = new THREE.HemisphereLight('#ffffff', '#5a5248', 1);
  szene.add(kuppel, sonne, sonne.target, fuell);

  // --- Stadtschatten: einmal je Sonnenstand aus Sicht der Sonne gebacken (Schicht 2) ---
  let gebacken = -1;
  let umgebung = -1;
  // Die Karte ist zu groß für ein einziges Bild: Gebacken wird ein Kilometer rings um den Helden, und wandert er weit genug, noch einmal.
  const WEIT = 520;
  const mitte = { x: 0, z: 0 };
  const sk = new THREE.OrthographicCamera(-WEIT, WEIT, WEIT, -WEIT, 10, 2600);
  sk.layers.set(2);
  // Zwei Karten im Wechsel: Die eine ist zu sehen, während die andere in Kacheln über mehrere Bilder entsteht. Auf einmal
  // gebacken stand das Bild jedes Mal kurz still, alle zweihundert Meter. Sechzehn Bit Tiefe sind vier Zentimeter, das genügt.
  const GROSS = 4096;
  const [SPALTEN, ZEILEN] = [4, 2];
  const karten = [0, 1].map(() => new THREE.WebGLRenderTarget(GROSS, GROSS, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(GROSS, GROSS, THREE.UnsignedShortType), generateMipmaps: false }));
  for (const k of karten) k.scissorTest = true;
  let sichtbar = 0;
  let kachel = -1;
  /** Für den Schatten zählt nur die Form. Laub behält seinen eigenen Werkstoff, sonst würden aus Blättern Bretter. */
  const nurForm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  function schattenAnfangen(ort: THREE.Vector3) {
    // In ganzen Bildpunkten versetzt, sonst sprängen beim Nachbacken alle Schattenkanten.
    const korn = (WEIT * 2) / GROSS;
    quer.set(ort.z, 0, -ort.x).normalize(); auf.crossVectors(ort, quer);
    const [a, b] = [Math.round((mitte.x * quer.x + mitte.z * quer.z) / korn) * korn, Math.round((mitte.x * auf.x + mitte.z * auf.z) / korn) * korn];
    ziel.set(0, 0, 0).addScaledVector(quer, a).addScaledVector(auf, b);
    sk.position.copy(ziel).addScaledVector(ort, 1300); sk.lookAt(ziel); sk.updateMatrixWorld();
    kachel = 0;
  }
  function schattenKachel() {
    const k = karten[1 - sichtbar]!;
    const [b, h] = [GROSS / SPALTEN, GROSS / ZEILEN];
    const [i, j] = [kachel % SPALTEN, Math.floor(kachel / SPALTEN)];
    // `setViewOffset` zählt von oben, der Ausschnitt im Bild von unten.
    sk.setViewOffset(GROSS, GROSS, i * b, j * h, b, h);
    k.viewport.set(i * b, GROSS - (j + 1) * h, b, h); k.scissor.copy(k.viewport);
    const getauscht: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
    for (const q of szene.children) q.traverse((w) => { const m = w as THREE.Mesh; if (m.isMesh && m.layers.isEnabled(2) && !(m as unknown as THREE.InstancedMesh).isInstancedMesh) { getauscht.push([m, m.material]); m.material = nurForm; } });
    const [alt, an, umg, san, ss, welt] = [renderer.getRenderTarget(), renderer.shadowMap.autoUpdate, szene.background, u.uSan.value, u.uSs.value, szene.matrixWorldAutoUpdate];
    renderer.shadowMap.autoUpdate = false; szene.background = null; u.uSan.value = 0;
    renderer.setRenderTarget(k); renderer.clear(); renderer.render(szene, sk); renderer.setRenderTarget(alt);
    renderer.shadowMap.autoUpdate = an; szene.background = umg; u.uSan.value = san; u.uSs.value = ss; szene.matrixWorldAutoUpdate = welt;
    for (const [m, w] of getauscht) m.material = w;
    if (++kachel < SPALTEN * ZEILEN) return;
    kachel = -1; sichtbar = 1 - sichtbar;
    sk.clearViewOffset(); sk.updateProjectionMatrix();
    u.uSs.value = karten[sichtbar]!.depthTexture;
    u.uSm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(sk.projectionMatrix).multiply(sk.matrixWorldInverse);
    u.uSan.value = 1;
  }
  /** Die Stadt von oben, einmal: Darunter bleibt es schneefrei. Baumkronen zählen im Winter nicht (Schicht 3 kennt sie nicht). */
  let ob: THREE.WebGLRenderTarget | null = null;
  function obenBacken() {
    ob = new THREE.WebGLRenderTarget(2048, 2048, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(2048, 2048), generateMipmaps: false });
    const k = new THREE.OrthographicCamera(-810, 810, 810, -810, 1, 160);
    k.layers.set(3); k.position.set(-160, 130, 20); k.up.set(0, 0, -1); k.lookAt(-160, 0, 20); k.updateMatrixWorld(); k.updateProjectionMatrix();
    const [alt, an, schnee] = [renderer.getRenderTarget(), renderer.shadowMap.autoUpdate, u.uSchnee.value];
    renderer.shadowMap.autoUpdate = false; u.uSchnee.value = 0;
    renderer.setRenderTarget(ob); renderer.clear(); renderer.render(szene, k); renderer.setRenderTarget(alt);
    renderer.shadowMap.autoUpdate = an; u.uSchnee.value = schnee;
    u.uOben.value = ob.depthTexture;
    u.uOm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
  }
  /** Seit so vielen Bildern läuft gerade ein Gespräch, ein Menü oder ein Besuch im Haus. */
  let ruhig = 0;
  const farbe = new THREE.Color();
  const ort = new THREE.Vector3();
  const [quer, auf] = [new THREE.Vector3(), new THREE.Vector3()];
  const ziel = new THREE.Vector3();
  const strahlen = { ort: new THREE.Vector3(0, 1, 0), farbe: new THREE.Color(), kraft: 1, dunkel: 1 };
  return {
    kuppel, sonne, strahlen,
    /** Neu geladene Stücke der Stadt sollen auch Schatten werfen. */
    neuBacken() { gebacken = -1; kachel = -1; u.uSs.value = null; ob?.depthTexture?.dispose(); ob?.dispose(); ob = null; },
    stellen(b: { tag: number; regen: number; dunkel: number; uhr: number; winter: boolean; /** Gespräch oder Haus: Jetzt fällt ein Ruckler nicht auf. */ ruhe?: boolean; /** Drinnen ist die Stadt ausgeblendet, sie würfe keinen Schatten. */ innen?: boolean }) {
      if (b.winter && !ob) obenBacken();
      u.uSchnee.value = b.winter ? 1 : 0;
      const [H, ab] = b.winter ? [WINTER, 4] : [HIMMEL, 0];
      // Im Winter regnet es nicht, es schneit: weniger grau, und nass wird nichts.
      const [grauer, nass] = b.winter ? [b.regen * 0.55, 0] : [b.regen, b.regen];
      const t = ((b.tag % 1) + 1) % 1 * 4;
      const i = Math.floor(t);
      const n = (i + 1) % 4;
      // Jede Tageszeit steht eine Weile, dann blendet sie über.
      const w = Math.max(0, Math.min(1, (t - i - 0.72) / 0.28));
      const [a, c] = [H[i]!, H[n]!];
      u.uHimmelA.value = holen(i + ab).bild; u.uHimmelB.value = holen((w > 0 ? n : i) + ab).bild; u.uMisch.value = w;
      const e = (w > 0.5 ? n : i) + ab;
      if (e !== umgebung) { umgebung = e; szene.environment = holen(e).umgebung; }
      const mi = (x: number, y: number) => x + (y - x) * w;
      const nacht = Math.max(0, mi(a.lichter, c.lichter));
      u.uNacht.value = Math.max(nacht, grauer * 0.35); u.uNass.value = nass; u.uZeit.value = b.uhr; u.uDunkel.value = b.dunkel;
      u.uHell.value = mi(a.hell, c.hell) * (1 - grauer * 0.35);
      const g = kuppel.material.uniforms;
      g['uGrau']!.value = grauer * 0.82;
      farbe.copy(a.dunst).lerp(c.dunst, w);
      const grau = (farbe.r + farbe.g + farbe.b) / 3;
      (g['uGrauTon']!.value as THREE.Color).setRGB(grau * 0.68, grau * 0.74, grau * 0.8);
      farbe.lerp(g['uGrauTon']!.value as THREE.Color, grauer * 0.85);
      nebel.color.copy(farbe).multiplyScalar(0.92);
      nebel.density = 0.62 * mi(a.nebel, c.nebel) * (1 + grauer * 1.3);
      // Die Sonne springt in der Mitte der Blende, wenn sie ganz schwach ist: ein Stand, ein gebackener Schatten.
      ort.copy(w > 0.5 ? c.sonne : a.sonne);
      u.uSonne.value.copy(ort);
      if (e !== gebacken && kachel < 0 && !(b.innen && u.uSs.value)) { gebacken = e; schattenAnfangen(ort); }
      // Beim allerersten Mal muss alles sofort da sein, danach entsteht je Bild eine Kachel.
      if (kachel >= 0 && !(b.innen && u.uSs.value)) do schattenKachel(); while (!u.uSs.value && kachel >= 0);
      // Der nächste Himmel wird gerechnet, wenn gerade niemand hinsieht.
      ruhig = b.ruhe ? ruhig + 1 : 0;
      if (ruhig > 90 && w === 0) for (const k of [n, (n + 1) % 4, (n + 2) % 4]) if (!himmel.has(k + ab)) { holen(k + ab); ruhig = 0; break; }
      sonne.color.copy(a.sonnenfarbe).lerp(c.sonnenfarbe, w);
      sonne.intensity = mi(a.sonnenkraft, c.sonnenkraft) * (1 - grauer * 0.8) * (w > 0 && w < 1 ? Math.min(1, Math.abs(w * 2 - 1) * 1.6) : 1);
      u.uWolk.value = (1 - nacht) * 0.55 * (1 - grauer);
      fuell.color.copy(a.mitte).lerp(c.mitte, w).lerp(farbe, 0.6); const hf = Math.max(fuell.color.r, fuell.color.g, fuell.color.b); fuell.color.multiplyScalar(1 / Math.max(0.05, hf));
      fuell.intensity = 1.05 * (0.24 + 0.76 * (1 - nacht * 0.75)) * (1 + grauer * 0.25) * (1 - b.dunkel * 0.35);
      szene.environmentIntensity = 0.7;
      strahlen.ort.copy(ort); strahlen.farbe.copy(sonne.color).multiplyScalar(0.23 * (1 - nacht * 0.75)); strahlen.kraft = 1 - grauer; strahlen.dunkel = 1;
      return { nacht, ort };
    },
    /** Drinnen gibt es keinen Himmel: Die Sonne wird zum Fensterlicht für Flo und die Leute, die Räume selbst leuchten ihre Fenster aus (`innenstoff.ts`). */
    drinnen(h: { x: number; y: number; z: number }, nacht: number) {
      u.uSan.value = 0; u.uWolk.value = 0; u.uNass.value = 0; nebel.density = 0;
      sonne.target.position.set(h.x, h.y, h.z); sonne.position.set(h.x - 60, h.y + 170, h.z - 95);
      sonne.color.setRGB(1, 0.95 - nacht * 0.18, 0.88 - nacht * 0.36); sonne.intensity = 2.1 - nacht * 0.9;
      fuell.color.setRGB(0.95, 0.97, 1); fuell.intensity = 0.95 - nacht * 0.45; szene.environmentIntensity = 0.28 - nacht * 0.1; strahlen.kraft = 0;
    },
    /** Das Licht folgt dem Helden in ganzen Bildpunkten der Schattenkarte, damit Schattenkanten weder kriechen noch springen. */
    folgen(x: number, z: number) {
      u.uSan.value = 1;
      if (Math.hypot(x - mitte.x, z - mitte.z) > 210) { mitte.x = x; mitte.z = z; gebacken = -1; }
      const korn = 92 / 2048;
      quer.set(ort.z, 0, -ort.x).normalize(); auf.crossVectors(ort, quer);
      const [a, b] = [x * quer.x + z * quer.z, x * auf.x + z * auf.z];
      sonne.target.position.set(x, 0, z).addScaledVector(quer, Math.round(a / korn) * korn - a).addScaledVector(auf, Math.round(b / korn) * korn - b);
      sonne.position.copy(sonne.target.position).addScaledVector(ort, 260);
    },
    aufraeumen() { ob?.depthTexture?.dispose(); ob?.dispose(); for (const k of karten) { k.depthTexture?.dispose(); k.dispose(); } nurForm.dispose(); for (const h of himmel.values()) h.aufraeumen(); kuppel.geometry.dispose(); kuppel.material.dispose(); },
  };
}
