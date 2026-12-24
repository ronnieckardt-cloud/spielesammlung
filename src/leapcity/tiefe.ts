import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';

/**
 * Tiefe im Bild: dunkle Ecken dort, wo wenig Himmel hinkommt, und Strahlen, wo die Sonne zwischen Häusern steht.
 *
 * Beides wird in halber Auflösung aus dem Tiefenbild gerechnet und danach weichgezogen. Es läuft nur auf den beiden oberen
 * Qualitätsstufen; schafft ein Gerät das nicht, schaltet `nachbearbeitungBauen` von allein zurück.
 */
const V = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class TiefenPass extends Pass {
  private readonly halb = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  private readonly messen = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tT: { value: null }, tB: { value: null }, uP: { value: new THREE.Matrix4() }, uI: { value: new THREE.Matrix4() }, uG: { value: new THREE.Vector2(1, 1) }, uS: { value: new THREE.Vector3() } },
    vertexShader: V,
    fragmentShader: /* glsl */ `
      varying vec2 q; uniform sampler2D tT, tB; uniform mat4 uP, uI; uniform vec2 uG; uniform vec3 uS;
      // Immer genau auf die Mitte eines Bildpunkts: Halb so groß gerechnet läge jede Probe sonst auf der Kante zwischen zweien, mal gälte
      // die eine Reihe und mal die nächste, und über den Boden zögen sich waagerechte Streifen.
      vec3 ort(vec2 u){ vec2 g = vec2(textureSize(tT, 0)); ivec2 i = ivec2(clamp(floor(u * g), vec2(0.), g - 1.)); vec4 p = uI * vec4(vec3((vec2(i) + .5) / g, texelFetch(tT, i, 0).r) * 2. - 1., 1.); return p.xyz / p.w; }
      void main(){
        float d = texture2D(tT, q).r; float ao = 1.; ivec2 iq = ivec2(gl_FragCoord.xy) & 3; int bx = iq.x ^ iq.y; float n0 = (float(((bx & 1) << 3) | ((iq.y & 1) << 2) | (bx & 2) | ((iq.y & 2) >> 1)) + .5) / 16.; // Vier mal vier Stufen: Das Weichziehen mittelt genau ein Feld davon, es bleibt kein Rauschen übrig.
        if (d < .99999) {
          vec3 p = ort(q); vec2 e = 1. / uG;
          // Die kleinere der beiden Nachbardifferenzen: So reißt die Fläche an Kanten nicht auf.
          vec3 r = ort(q + vec2(e.x, 0.)) - p, l = p - ort(q - vec2(e.x, 0.)), o = ort(q + vec2(0., e.y)) - p, u = p - ort(q - vec2(0., e.y));
          // Am Bildrand gibt es nur einen Nachbarn.
          bool nr = q.x > 1. - e.x || (q.x > e.x && abs(l.z) < abs(r.z)), nu = q.y > 1. - e.y || (q.y > e.y && abs(u.z) < abs(o.z));
          vec3 n = normalize(cross(nr ? l : r, nu ? u : o));
          float s = 0.; float fern = -p.z;
          for (int i = 0; i < 14; i++) {
            float k = (float(i) + n0) / 14.; float a = (float(i) + n0) * 2.39996; 
            float rw = mix(.25, 4.5, k * k); vec2 rs = vec2(uP[0][0], uP[1][1]) * rw / fern * .5; rs *= min(1., .16 / max(rs.x, rs.y));
            vec2 w = q + vec2(cos(a), sin(a)) * rs; if (w.x < 0. || w.y < 0. || w.x > 1. || w.y > 1.) continue; vec3 v = ort(w) - p; float vv = dot(v, v);
            s += max(0., dot(v, n) - .012 * fern * .08 - .02) / (vv + .06) * rw * .55 * step(vv, rw * rw * 5.);
          }
          ao = mix(clamp(1. - s / 14. * 1.75, 0., 1.), 1., smoothstep(160., 420., fern));
        }
        float st = 0.;
        if (uS.z > 0.) { vec2 w = (uS.xy - q); float l = length(w * vec2(uG.x / uG.y, 1.)); for (int i = 0; i < 12; i++) { vec2 u = q + w * (float(i) + n0) / 12. * min(1., .85 / max(l, .001)); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) continue; st += step(.99999, texture2D(tT, u).r) * min(1.5, dot(texture2D(tB, u).rgb, vec3(.35))); } st = st / 12. * smoothstep(1.25, .0, l) * uS.z; }
        gl_FragColor = vec4(ao, st, 0., 1.);
      }`,
  });
  private readonly malen = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tB: { value: null }, tA: { value: null }, tT: { value: null }, uG: { value: new THREE.Vector2(1, 1) }, uF: { value: new THREE.Color() }, uK: { value: 1 } },
    vertexShader: V,
    fragmentShader: /* glsl */ `
      varying vec2 q; uniform sampler2D tB, tA, tT; uniform vec2 uG; uniform vec3 uF; uniform float uK;
      float tief(vec2 u){ return 1. / max(1e-6, 1. - texture2D(tT, u).r); }
      void main(){
        vec4 b = min(max(texture2D(tB, q), vec4(0.)), vec4(64.)); vec2 e = 1. / uG; float d0 = tief(q); vec2 s = vec2(0.); float g = 0.;
        vec2 m = floor(q * uG - .5) + .5; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 u = (m + vec2(float(x), float(y))) * e; float w = 1. / (.02 + abs(tief(u) - d0) / d0 * 12.); s += texture2D(tA, u).rg * w; g += w; }
        s /= g; float hell = dot(b.rgb, vec3(.3, .6, .1));
        // Was selbst leuchtet, wird nicht dunkler; Schatten kippen leicht ins Blaue.
        float ao = mix(1., mix(s.x, 1., smoothstep(.75, 1.6, hell)), uK);
        b.rgb *= mix(vec3(1.), pow(vec3(ao), vec3(1.12, 1.04, .94)), 1.);
        gl_FragColor = vec4(b.rgb + uF * s.y, b.a);
      }`,
  });
  private readonly quad = new FullScreenQuad(this.messen);
  private readonly k = new THREE.Vector3();
  constructor(private readonly kamera: THREE.PerspectiveCamera, private readonly licht: { ort: THREE.Vector3; farbe: THREE.Color; kraft: number; dunkel: number }) { super(); }
  override setSize(b: number, h: number) { this.halb.setSize(Math.max(1, Math.round(b / 2)), Math.max(1, Math.round(h / 2))); }
  override render(renderer: THREE.WebGLRenderer, schreib: THREE.WebGLRenderTarget, lies: THREE.WebGLRenderTarget) {
    const m = this.messen.uniforms;
    const tiefe = lies.depthTexture;
    m['tT']!.value = tiefe; m['tB']!.value = lies.texture;
    (m['uP']!.value as THREE.Matrix4).copy(this.kamera.projectionMatrix); (m['uI']!.value as THREE.Matrix4).copy(this.kamera.projectionMatrixInverse);
    (m['uG']!.value as THREE.Vector2).set(this.halb.width, this.halb.height);
    this.k.copy(this.kamera.position).addScaledVector(this.licht.ort, 1000).project(this.kamera);
    const vorn = this.kamera.getWorldDirection(new THREE.Vector3()).dot(this.licht.ort);
    (m['uS']!.value as THREE.Vector3).set(this.k.x * 0.5 + 0.5, this.k.y * 0.5 + 0.5, vorn > 0.1 ? Math.min(1, (vorn - 0.1) * 2) * this.licht.kraft : 0);
    this.quad.material = this.messen;
    renderer.setRenderTarget(this.halb); this.quad.render(renderer);
    const p = this.malen.uniforms;
    p['tB']!.value = lies.texture; p['tA']!.value = this.halb.texture; p['tT']!.value = tiefe;
    (p['uG']!.value as THREE.Vector2).set(this.halb.width, this.halb.height); (p['uF']!.value as THREE.Color).copy(this.licht.farbe); p['uK']!.value = this.licht.dunkel;
    this.quad.material = this.malen;
    renderer.setRenderTarget(this.renderToScreen ? null : schreib); this.quad.render(renderer);
  }
  override dispose() { this.halb.dispose(); this.messen.dispose(); this.malen.dispose(); this.quad.dispose(); }
}
