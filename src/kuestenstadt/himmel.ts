import * as THREE from 'three';

/**
 * Der Himmel als **einmal** gerechnetes Rundumbild.
 *
 * Wolken aus geschichtetem Rauschen sind teuer. Je Bild auf dem ganzen Schirm gerechnet, wäre das
 * auf einem iPad die halbe Bildzeit. Hier entsteht einmal ein 2048er Panorama in HDR; danach ist
 * es nur noch ein Bild — und zugleich die Lichtquelle für alle Spiegelungen.
 */

export type Tageszeit = {
  sonne: THREE.Vector3;
  sonnenfarbe: THREE.Color;
  sonnenkraft: number;
  umgebung: number;
  zenit: THREE.Color;
  mitte: THREE.Color;
  horizont: THREE.Color;
  wolkeHell: THREE.Color;
  wolkeDunkel: THREE.Color;
  /** Dunst über dem Horizont, zugleich Nebelfarbe. */
  dunst: THREE.Color;
  wasser: number;
  /** 0 = Tag, 1 = Lichter an. */
  lichter: number;
  belichtung: number;
  /** Sternenhimmel mit Mondscheibe statt Sonne (nur Flow MTB). */
  nacht?: boolean;
  /** 0 bis 1: wie viel Himmel bewölkt ist. Fehlt es, gilt die Bewölkung von Palm Drive. */
  wolken?: number;
};

const f = (r: number, g: number, b: number) => new THREE.Color(r, g, b);

export const ZEITEN: Record<'tag' | 'abend', Tageszeit> = {
  tag: {
    // Tiefer Nachmittag über dem Meer: Die Häuserfronten liegen im vollen Licht.
    sonne: new THREE.Vector3(-0.78, 0.44, 0.34).normalize(),
    sonnenfarbe: f(1, 0.9, 0.76),
    sonnenkraft: 4.4,
    umgebung: 0.85,
    zenit: f(0.055, 0.17, 0.46),
    mitte: f(0.17, 0.4, 0.78),
    horizont: f(0.62, 0.78, 0.92),
    wolkeHell: f(1.35, 1.3, 1.24),
    wolkeDunkel: f(0.52, 0.6, 0.72),
    dunst: f(0.6, 0.74, 0.86),
    wasser: 0x0a5f74,
    lichter: 0,
    belichtung: 1.0,
  },
  abend: {
    sonne: new THREE.Vector3(-0.8, 0.13, -0.58).normalize(),
    sonnenfarbe: f(1, 0.5, 0.22),
    sonnenkraft: 3.6,
    umgebung: 0.8,
    zenit: f(0.05, 0.075, 0.24),
    mitte: f(0.34, 0.2, 0.42),
    horizont: f(1.35, 0.5, 0.2),
    wolkeHell: f(1.7, 0.62, 0.34),
    wolkeDunkel: f(0.26, 0.17, 0.32),
    dunst: f(0.62, 0.36, 0.36),
    wasser: 0x20304e,
    lichter: 1,
    belichtung: 0.98,
  },
};

export function himmelBacken(renderer: THREE.WebGLRenderer, t: Tageszeit, breite = 2048) {
  const ziel = new THREE.WebGLRenderTarget(breite, breite / 2, {
    type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping,
  });
  const stoff = new THREE.ShaderMaterial({
    depthTest: false,
    toneMapped: false,
    uniforms: {
      uSonne: { value: t.sonne }, uSonnenfarbe: { value: t.sonnenfarbe },
      uZenit: { value: t.zenit }, uMitte: { value: t.mitte }, uHorizont: { value: t.horizont },
      uHell: { value: t.wolkeHell }, uDunkel: { value: t.wolkeDunkel }, uDunst: { value: t.dunst },
      uNacht: { value: t.nacht ? 1 : 0 }, uWolken: { value: t.wolken ?? 1 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uSonne, uSonnenfarbe, uZenit, uMitte, uHorizont, uHell, uDunkel, uDunst;
      uniform float uNacht, uWolken;
      float h(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*n(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
      float dichte(vec2 p){ float g=fbm(vec3(p*.42,4.)); float d=fbm(vec3(p*1.5+g*1.2,1.)); return smoothstep(.5,.78,g*.55+d*.58); }
      void main(){
        float w=(vUv.x-.5)*6.2831853, e=(vUv.y-.5)*3.1415927;
        vec3 r=vec3(cos(w)*cos(e), sin(e), sin(w)*cos(e));
        float y=max(r.y,0.);
        vec3 c=mix(uHorizont,uMitte,smoothstep(0.,.28,y)); c=mix(c,uZenit,smoothstep(.2,.95,y));
        float s=max(dot(r,uSonne),0.);
        c+=uSonnenfarbe*(pow(s,6.)*.16+pow(s,48.)*.45+pow(s,420.)*2.5*(1.-uNacht));
        if(uNacht>.5){
          vec3 z=r*190.; vec3 zi=floor(z); float st=h(zi+.5); float a=length(fract(z)-.5);
          c+=vec3(.8,.9,1.2)*smoothstep(.972,1.,st)*smoothstep(.34,.0,a)*smoothstep(.02,.25,r.y)*2.2;
          float m=acos(clamp(dot(r,uSonne),-1.,1.));
          c=mix(c,vec3(1.9,1.95,2.1)*(.78+.3*fbm(r*26.)),smoothstep(.036,.0335,m));
        }
        if(r.y>.015){
          vec2 p=r.xz/(r.y+.13)*1.15+vec2(3.4,1.2);
          float d=dichte(p)*uWolken;
          // Selbstschatten: ein Schritt zur Sonne hin. Ist es dort dichter, liegt man im Schatten.
          float d2=dichte(p+normalize(uSonne.xz)*.16)*uWolken;
          float licht=clamp(.75+(d-d2)*1.5-d*.35,0.,1.);
          vec3 wk=mix(uDunkel,uHell,licht)+uSonnenfarbe*pow(s,12.)*.7*(1.-d*.6);
          float cirrus=smoothstep(.52,.9,fbm(vec3(p.x*.35,p.y*1.6,9.)))*.3;
          c=mix(c,uHell*.85,cirrus*smoothstep(.1,.4,r.y));
          c=mix(c,wk,d*.94*smoothstep(.015,.16,r.y));
        }
        c=mix(uDunst,c,smoothstep(-.01,.1,r.y));
        // Unterhalb des Horizonts: warmer Bodenschein für die Spiegelungen.
        c=mix(c,uDunst*vec3(.42,.4,.36),smoothstep(0.,-.12,r.y));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const netz = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), stoff);
  const alt = renderer.getRenderTarget();
  renderer.setRenderTarget(ziel);
  renderer.render(new THREE.Scene().add(netz), new THREE.Camera());
  renderer.setRenderTarget(alt);
  netz.geometry.dispose();
  stoff.dispose();
  ziel.texture.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const umgebung = pmrem.fromEquirectangular(ziel.texture);
  pmrem.dispose();
  return {
    bild: ziel.texture,
    umgebung: umgebung.texture,
    aufraeumen: () => { ziel.dispose(); umgebung.dispose(); },
  };
}
