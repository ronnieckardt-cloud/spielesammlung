import * as THREE from 'three';
import { Bauer, ton } from './bauer';
import { BOJEN, INSEL, type Boot } from './boot';
import { LEUTE, hutBauen } from './leute3d';
import type { Werkstoffe } from './oberflaechen';
import { FLUG_DAUER, HUETE, KUEKEN, TEICH, TRAMPOLIN, kuekenOrt, type Enten, type Schwarm, type Spur } from './spass';

/** Alles Bewegte, das nur zum Spaß da ist: Tauben, Küken, Fontänen, Hüte, das Boot, Regen, Schmetterlinge und das Fest. */
export type ExtraBild = {
  boot: Boot; imBoot: boolean; boje: number | null;
  tauben: readonly Schwarm[]; wasser: ReadonlyMap<number, { x: number; z: number; rest: number }>;
  enten: Enten; spur: Spur; huete: ReadonlySet<string>; regen: number; fest: boolean; feiert: boolean;
};

const glatt = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

export function extrasBauen(szene: THREE.Scene, w: Werkstoffe, ruhig: boolean) {
  const B = () => new Bauer(0, true);
  const o = new THREE.Object3D();
  const netz = (g: THREE.BufferGeometry, eltern: THREE.Object3D = szene) => {
    const m = new THREE.Mesh(g, w.ding);
    m.castShadow = m.receiveShadow = true;
    eltern.add(m);
    return m;
  };

  // --- Tauben, auf der Insel Möwen. Körper und Flügel getrennt, damit sie schlagen können. ---
  const JE = 9;
  const vogel = (rumpf: string, hals: string, kopf: string, schnabel: string) => B().kugel(0.11, rumpf, 'fell', [0, 0.13, 0], [0.82, 0.86, 1.4]).kugel(0.07, hals, 'fell', [0, 0.21, 0.11], [0.9, 1.3, 0.9]).kugel(0.058, kopf, 'fell', [0, 0.3, 0.14])
    .rein(new THREE.ConeGeometry(0.018, 0.07, 6), schnabel, 'glatt', [0, 0.295, 0.215], [Math.PI / 2, 0, 0]).kugel(0.022, '#fffef9', 'glatt', [0.042, 0.315, 0.165]).kugel(0.022, '#fffef9', 'glatt', [-0.042, 0.315, 0.165]).kugel(0.009, '#17161c', 'glatt', [0.054, 0.317, 0.18]).kugel(0.009, '#17161c', 'glatt', [-0.054, 0.317, 0.18])
    .kasten(0, 0.13, -0.2, 0.1, 0.025, 0.16, ton(rumpf, 0.75), 'fell').rolle(0.008, 0.008, 0.08, '#e0705a', 'glatt', [0.035, 0.03, 0.01], [0, 0, 0], 5).rolle(0.008, 0.008, 0.08, '#e0705a', 'glatt', [-0.035, 0.03, 0.01], [0, 0, 0], 5).eins();
  const fluegel = (f: string) => B().rein(new THREE.SphereGeometry(0.16, 10, 6), f, 'fell', [0.13, 0, -0.02], [0, 0.25, 0], [1, 0.12, 0.55], ton(f, 0.7)).eins();
  const arten = [[vogel('#8f9bb0', '#6f8f94', '#7d88a4', '#4a4650'), fluegel('#a3adc0')], [vogel('#f4f1e8', '#f4f1e8', '#f7f5ee', '#f0a82e'), fluegel('#b9c4cf')]] as const;
  const voegel = arten.map(([k, f], i) => {
    const n = (i ? 1 : 4) * JE;
    const mach = (g: THREE.BufferGeometry, m: number) => {
      const q = new THREE.InstancedMesh(g, w.ding, m);
      q.castShadow = true;
      q.frustumCulled = false;
      szene.add(q);
      return q;
    };
    return { koerper: mach(k, n), fluegel: mach(f, n * 2) };
  });
  const st = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
  const voegelZeigen = (alle: readonly Schwarm[], uhr: number) => {
    alle.forEach((t, s) => {
      const [v, ab] = s < 4 ? [voegel[0]!, s] : [voegel[1]!, 0];
      for (let i = 0; i < JE; i++) {
        const [a, r] = [st(s * 31 + i) * 6.283, 0.35 + st(s * 17 + i * 3) * 1.5];
        let [x, y, z] = [t.x + Math.cos(a) * r, 0.05, t.z + Math.sin(a) * r];
        let blick = st(i * 7 + s) * 6.283 + (ruhig ? 0 : Math.floor(uhr * 0.4 + i * 0.37) * 1.1);
        let schlag = 0;
        // Am Boden trippeln und picken sie; aufgescheucht fliegen sie einen Bogen und landen wieder.
        const pick = ruhig ? 0 : Math.max(0, Math.sin(uhr * 5 + i * 2.7)) * (st(i + Math.floor(uhr * 0.5)) > 0.5 ? 0.5 : 0);
        if (t.flug >= 0) {
          const q = Math.max(0, t.flug - st(i + 5) * 0.35) / (FLUG_DAUER - 0.35);
          const hoch = glatt(q * 3.2) * (1 - glatt((q - 0.72) / 0.28));
          const b = t.weg + (q * 5.6 + st(i) * 0.5) * (i % 2 ? 1 : -1) * 0.8;
          const weit = Math.sin(Math.min(1, q) * Math.PI) * (9 + st(i * 5) * 5);
          [x, y, z] = [x + Math.cos(b) * weit, 0.05 + hoch * (5 + st(i * 9) * 3), z + Math.sin(b) * weit];
          blick = -b;
          schlag = hoch > 0.02 ? Math.sin(uhr * 21 + i) * 0.95 : 0;
        }
        o.position.set(x, y, z);
        o.rotation.set(pick, blick, 0, 'YXZ');
        o.scale.setScalar(s < 4 ? 1.15 : 1.6);
        o.updateMatrix();
        v.koerper.setMatrixAt(ab * JE + i, o.matrix);
        const wurzel = o.matrix.clone();
        for (const e of [0, 1]) {
          o.position.set(e ? -0.03 : 0.03, 0.17, 0);
          o.rotation.set(0, e ? Math.PI : 0, t.flug >= 0 ? schlag : -1.25);
          if (e) o.rotation.set(0, Math.PI, t.flug >= 0 ? schlag : -1.25);
          o.scale.setScalar(t.flug >= 0 ? 1 : 0.8);
          o.updateMatrix();
          v.fluegel.setMatrixAt((ab * JE + i) * 2 + e, wurzel.clone().multiply(o.matrix));
        }
      }
    });
    for (const v of voegel) v.koerper.instanceMatrix.needsUpdate = v.fluegel.instanceMatrix.needsUpdate = true;
  };

  // --- Küken ---
  const kuekenGeo = B().kugel(0.15, '#ffd53a', 'fell', [0, 0.17, 0], [0.92, 0.85, 1.15]).kugel(0.115, '#ffdb4a', 'fell', [0, 0.36, 0.08]).kugel(0.05, '#f0932e', 'glatt', [0, 0.335, 0.2], [1.1, 0.4, 1]).kugel(0.036, '#fffef9', 'glatt', [0.052, 0.4, 0.165]).kugel(0.036, '#fffef9', 'glatt', [-0.052, 0.4, 0.165]).kugel(0.014, '#17161c', 'glatt', [0.054, 0.4, 0.198]).kugel(0.014, '#17161c', 'glatt', [-0.054, 0.4, 0.198])
    .kugel(0.07, '#f2c22e', 'fell', [0.13, 0.19, -0.02], [0.4, 0.7, 1.2]).kugel(0.07, '#f2c22e', 'fell', [-0.13, 0.19, -0.02], [0.4, 0.7, 1.2]).rein(new THREE.ConeGeometry(0.03, 0.1, 6), '#ffd53a', 'fell', [0, 0.49, 0.03], [-0.5, 0, 0]).rein(new THREE.ConeGeometry(0.05, 0.1, 6), '#f2c22e', 'fell', [0, 0.22, -0.18], [-1.1, 0, 0]).kugel(0.045, '#f0932e', 'glatt', [0.06, 0.02, 0.05], [0.9, 0.4, 1.5]).kugel(0.045, '#f0932e', 'glatt', [-0.06, 0.02, 0.05], [0.9, 0.4, 1.5]).eins();
  const kueken = KUEKEN.map(() => netz(kuekenGeo));
  const kuekenZeigen = (e: Enten, spur: Spur, uhr: number) => kueken.forEach((m, i) => {
    m.visible = e.phase !== 'offen';
    const platz = e.dabei.indexOf(i);
    const q = ruhig ? 0 : uhr * 9 + i * 1.7;
    if (e.phase === 'fertig') {
      const a = (ruhig ? 0 : uhr * 0.22) + i * 0.36;
      m.position.set(TEICH.x + Math.cos(a) * 2.3, 0.02 + Math.sin(q * 0.25) * 0.02, TEICH.z + Math.sin(a) * 2.3);
      m.rotation.set(0, -a, 0);
    } else if (platz >= 0 && spur.length) {
      const p = kuekenOrt(spur, platz);
      const lief = Math.hypot(m.position.x - p.x, m.position.z - p.z);
      m.position.set(p.x, 0.06 + (lief > 0.004 ? Math.abs(Math.sin(q)) * 0.07 : 0), p.z);
      m.rotation.set(0, -p.blick + Math.PI / 2, lief > 0.004 ? Math.sin(q) * 0.22 : 0);
    } else {
      m.position.set(KUEKEN[i]!.x, 0.06 + Math.max(0, Math.sin(q * 0.5)) * 0.12, KUEKEN[i]!.z);
      m.rotation.set(0, Math.sin(q * 0.1) * 1.2, 0);
    }
  });

  // --- Hüte schweben, bis man sie aufsetzt ---
  const huete = HUETE.map((h) => {
    const b = B();
    hutBauen(b, { ...LEUTE['held']!, hut: h.hut }, (p) => [p[0], p[1] - 0.12, p[2]]);
    const m = netz(b.eins());
    m.scale.setScalar(1.25);
    m.position.set(h.x, h.y, h.z);
    return { h, m };
  });

  // --- Fontänen ---
  const TROPFEN = 260;
  const punktBild = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d')!;
    const v = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    v.addColorStop(0.6, 'rgba(225,243,250,0.7)');
    v.addColorStop(1, 'rgba(200,232,244,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const fontaenen = [0, 1, 2].map(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TROPFEN * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.3, map: punktBild, transparent: true, depthWrite: false, opacity: 0.8 }));
    p.frustumCulled = false;
    p.visible = false;
    szene.add(p);
    return p;
  });
  const fontaenenZeigen = (alle: ExtraBild['wasser'], uhr: number) => {
    const an = [...alle.values()];
    fontaenen.forEach((p, k) => {
      const f = an[k];
      p.visible = !!f && f.rest > 0;
      if (!f || !p.visible) return;
      const kraft = Math.min(1, f.rest / 0.8);
      const a = p.geometry.attributes['position']!;
      for (let i = 0; i < TROPFEN; i++) {
        const t = ((ruhig ? 0.5 : uhr * 0.62) + i / TROPFEN) % 1;
        const [w0, r] = [st(i) * 6.283, (0.25 + st(i * 3) * 1.15) * t];
        const lang = t * 1.75;
        a.setXYZ(i, f.x + Math.cos(w0) * r, Math.max(0.05, 0.85 + (9.3 * lang - 6.1 * lang * lang) * kraft), f.z + Math.sin(w0) * r);
      }
      a.needsUpdate = true;
    });
  };

  // --- Die „Flotte Frieda" ---
  const bootNetz = new THREE.Group();
  szene.add(bootNetz);
  {
    const b = B();
    // Rumpf aus Spanten: vorn spitz und hochgezogen, hinten breit.
    const spant = (t: number, h: number, innen: number): [number, number, number] => {
      const br = (t > 0 ? 1 - t ** 2.6 : 1 - (t * t) * 0.16) * (0.94 - innen);
      return [br * (0.55 + h * 0.45), -0.32 + h * (0.74 + Math.max(0, t) ** 2 * 0.36) + innen * 0.4 * (1 - h), t * (1.95 - innen)];
    };
    for (let i = 0; i < 20; i++) for (let j = 0; j < 5; j++) for (const s of [-1, 1]) for (const innen of [0, 0.08]) {
      const [t0, t1] = [i / 10 - 1, (i + 1) / 10 - 1];
      const p = (t: number, h: number): [number, number, number] => { const q = spant(t, h, innen); return [q[0] * s, q[1], q[2]]; };
      const e = [p(t0, j / 5), p(t1, j / 5), p(t1, (j + 1) / 5), p(t0, (j + 1) / 5)] as const;
      const f = innen ? '#c79a68' : j > 3 ? '#f7f0e2' : j > 2 ? '#e0a82e' : '#2f7fb0';
      if ((s > 0) === (innen === 0)) b.viereck(e[1], e[0], e[3], e[2], f, innen ? 'holz' : 'lack');
      else b.viereck(e[0], e[1], e[2], e[3], f, innen ? 'holz' : 'lack');
    }
    for (let i = 0; i < 20; i++) for (const s of [-1, 1]) {
      const [q, r] = [spant(i / 10 - 1, 1, 0.03), spant((i + 1) / 10 - 1, 1, 0.03)];
      b.kapsel(0.05, Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]), '#8a5a36', 'holz', [((q[0] + r[0]) / 2) * s, (q[1] + r[1]) / 2 + 0.02, (q[2] + r[2]) / 2], [Math.PI / 2 - Math.atan2(r[1] - q[1], r[2] - q[2]), 0, -Math.atan2((r[0] - q[0]) * s, r[2] - q[2])]);
    }
    b.kasten(0, 0, -1.93, 1.4, 0.75, 0.09, '#c79a68', 'holz').kasten(0, -0.15, -0.45, 1.05, 0.05, 2.3, '#b98a5c', 'holz').kasten(0, 0.2, -0.55, 1.62, 0.07, 0.42, '#d9b07c', 'holz').kasten(0, 0.22, 0.75, 1.35, 0.07, 0.36, '#d9b07c', 'holz');
    // Außenborder, Rettungsring, Laterne am Bug.
    b.kasten(0, 0.45, -2.14, 0.34, 0.42, 0.4, '#e9e2d2', 'lack').kasten(0, 0.68, -2.14, 0.36, 0.08, 0.42, '#d2453a', 'lack').kasten(0, 0, -2.14, 0.12, 0.7, 0.18, '#4a4f58', 'lack').rolle(0.03, 0.03, 0.7, '#4a4f58', 'glatt', [0.16, 0.52, -1.75], [Math.PI / 2, 0, 0.2], 8);
    b.rein(new THREE.TorusGeometry(0.27, 0.085, 10, 22), '#f7f3ea', 'glatt', [0.72, 0.16, 0.25], [0, Math.PI / 2 - 0.1, 0.12]);
    for (let i = 0; i < 4; i++) b.kasten(0.72, 0.16 + Math.sin(i * 1.571 + 0.785) * 0.27, 0.25 + Math.cos(i * 1.571 + 0.785) * 0.27, 0.19, 0.12, 0.12, '#d2453a', 'stoff');
    b.rolle(0.025, 0.03, 0.6, '#c9973a', 'lack', [0, 0.95, 1.6], [0, 0, 0], 8).kugel(0.1, '#ffe2a0', 'leuchte', [0, 1.3, 1.6]).rein(new THREE.ConeGeometry(0.13, 0.1, 12), '#c9973a', 'lack', [0, 1.42, 1.6]);
    netz(b.eins(), bootNetz);
  }
  const GISCHT = 70;
  const gischtStoff = new THREE.MeshBasicMaterial({ map: punktBild, transparent: true, depthWrite: false, opacity: 0.42 });
  const gischt = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), gischtStoff, GISCHT);
  gischt.frustumCulled = false;
  szene.add(gischt);
  const schaum = Array.from({ length: GISCHT }, () => ({ x: 0, z: 0, alter: 9, vx: 0, vz: 0 }));
  let [schaumNr, schaumUhr] = [0, 0];
  const bojenlicht = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 9, 24, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(1., .72, .3, pow(1. - h, 1.5) * .6); }',
  }));
  szene.add(bojenlicht);
  const bootZeigen = (b: Boot, faehrt: boolean, uhr: number, dt: number) => {
    const welle = ruhig ? 0 : 1;
    bootNetz.position.set(b.x, -0.2 + Math.sin(uhr * 1.5) * 0.05 * welle, b.z);
    bootNetz.rotation.set(-Math.min(0.13, b.tempo * 0.016) + Math.sin(uhr * 1.1) * 0.02 * welle, -b.blick + Math.PI / 2, b.lenk * Math.min(1, b.tempo / 5) * 0.16 + Math.sin(uhr * 0.9 + 1) * 0.03 * welle, 'YXZ');
    schaumUhr -= dt * b.tempo;
    if (faehrt && b.tempo > 1 && schaumUhr < 0) {
      schaumUhr = 0.42;
      for (const s of [-1, 1]) {
        const [c, n] = [Math.cos(b.blick), Math.sin(b.blick)];
        schaum[schaumNr] = { x: b.x - c * 1.7 - n * s * 0.5, z: b.z - n * 1.7 + c * s * 0.5, alter: 0, vx: -n * s * 0.55, vz: c * s * 0.55 };
        schaumNr = (schaumNr + 1) % GISCHT;
      }
    }
    schaum.forEach((q, i) => {
      q.alter += dt;
      q.x += q.vx * dt;
      q.z += q.vz * dt;
      const t = q.alter / 2.2;
      o.position.set(q.x, -0.34, q.z);
      o.rotation.set(0, i, 0);
      o.scale.setScalar(t < 1 ? 0.35 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 1.05 : 0.0001);
      o.updateMatrix();
      gischt.setMatrixAt(i, o.matrix);
    });
    gischt.instanceMatrix.needsUpdate = true;
  };

  // --- Regen: Striche in einem Kasten um die Kamera, der Shader lässt sie fallen ---
  const N = 1100;
  const regenGeo = new THREE.BufferGeometry();
  const [rp, re] = [new Float32Array(N * 6), new Float32Array(N * 2)];
  for (let i = 0; i < N; i++) for (const e of [0, 1]) {
    rp.set([st(i) * 26, st(i * 3 + 1) * 14, st(i * 7 + 2) * 26], (i * 2 + e) * 3);
    re[i * 2 + e] = e;
  }
  regenGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  regenGeo.setAttribute('ende', new THREE.BufferAttribute(re, 1));
  const regenUni = { mitte: { value: new THREE.Vector3() }, uZeit: { value: 0 }, dicht: { value: 0 }, farbe: { value: new THREE.Color('#e4eef4') } };
  const regen = new THREE.LineSegments(regenGeo, new THREE.ShaderMaterial({
    uniforms: regenUni, transparent: true, depthWrite: false,
    vertexShader: `attribute float ende; uniform vec3 mitte; uniform float uZeit, dicht; varying float a;
void main(){ vec3 p = position; p.y -= uZeit * (17. + fract(position.x * 7.3) * 5.); p.x += uZeit * 1.4;
 p = mod(p - mitte + vec3(13., 1.5, 13.), vec3(26., 14., 26.)) + mitte - vec3(13., 1.5, 13.);
 p += vec3(-.035, .5, 0.) * ende; a = step(fract(position.z * 3.7), dicht) * (1. - ende * .8) * smoothstep(-.2, .3, p.y);
 gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform vec3 farbe; varying float a; void main(){ if (a < .02) discard; gl_FragColor = vec4(farbe, a * .42);\n#include <colorspace_fragment>\n}',
  }));
  regen.frustumCulled = false;
  regen.renderOrder = 4;
  szene.add(regen);

  // --- Regenschirme für alle, die draußen sind ---
  const schirme = new Map<string, THREE.BufferGeometry>();
  const schirmBauen = (nr: number) => {
    const f = ['#d2504a', '#e0a82e', '#4f8fc0', '#7a5a9a', '#4f9f6a', '#e8609a'][nr % 6]!;
    let g = schirme.get(f);
    if (!g) {
      const b = B().rolle(0.014, 0.014, 1.3, '#5a4030', 'holz', [0, 0.65, 0], [0, 0, 0], 8).kugel(0.03, '#e6b93c', 'lack', [0, 1.36, 0]);
      for (let i = 0; i < 8; i++) {
        const p = (a: number, t: number): [number, number, number] => [Math.sin(a) * t * 0.82, 1.3 - t * t * 0.32 - (t > 0.9 ? 0 : 0), Math.cos(a) * t * 0.82];
        for (let k = 0; k < 4; k++) {
          const [a, e, u, v] = [i * 0.7854, (i + 1) * 0.7854, k / 4, (k + 1) / 4];
          b.viereck(p(a, v), p(e, v), p(e, u), p(a, u), i % 2 ? ton(f, 1.25) : f, 'stoff').viereck(p(e, v), p(a, v), p(a, u), p(e, u), ton(f, 0.7), 'stoff');
        }
      }
      schirme.set(f, (g = b.eins()));
    }
    const m = new THREE.Mesh(g, w.ding);
    m.castShadow = true;
    m.visible = false;
    return m;
  };

  // --- Schmetterlinge über Beeten und Wiesen ---
  const falter = [[-14, -6.4], [14.4, -6.6], [-28, 20], [-33, -26], [-12, 9.6], [30, -18], [88, -4], [93, -7]].map(([x, z], i) => {
    const g = new THREE.Group();
    const f = ['#f0b92e', '#e8609a', '#6fb6e0', '#f7f0e2'][i % 4]!;
    const seiten = [1, -1].map((s) => netz(B().rein(new THREE.SphereGeometry(0.09, 9, 6), f, 'glatt', [s * 0.075, 0, 0.03], [0, s * 0.5, 0], [1, 0.05, 0.85], ton(f, 0.7)).rein(new THREE.SphereGeometry(0.06, 9, 6), ton(f, 0.8), 'glatt', [s * 0.055, 0, -0.06], [0, s * -0.4, 0], [1, 0.05, 0.9]).eins(), g));
    netz(B().kapsel(0.012, 0.12, '#2f2a30', 'glatt', [0, 0, 0], [Math.PI / 2, 0, 0]).eins(), g);
    szene.add(g);
    return { g, seiten, x: x!, z: z!, i };
  });

  // --- Trampolin wippt ein wenig nach ---
  const matte = netz(B().rolle(1.38, 1.38, 0.02, '#35354a', 'stoff', [0, 0, 0], [0, 0, 0], 32).rein(new THREE.RingGeometry(0.4, 0.55, 28), '#f0c040', 'stoff', [0, 0.012, 0], [-Math.PI / 2, 0, 0]).eins());
  matte.position.set(TRAMPOLIN.x, TRAMPOLIN.hoehe, TRAMPOLIN.z);
  let wipp = 0;

  // --- Das Fest vor dem Rathaus: Lampions, Drehorgel, Kuchen. Bleibt danach stehen. ---
  const fest = new THREE.Group();
  szene.add(fest);
  const lampions = new THREE.Group();
  {
    const b = B();
    const F = ['#e0523f', '#f0b92e', '#4f9f6a', '#4f8fc0', '#e8609a'];
    const pf = [[-11, -47.4], [-5.6, -46.4], [5.6, -46.4], [11, -47.4], [-11, -52], [11, -52]] as const;
    for (const [x, z] of pf) b.rolle(0.05, 0.08, 5, '#e6dfcf', 'holz', [x, 2.5, z], [0, 0, 0], 8).kugel(0.12, '#e6b93c', 'lack', [x, 5.05, z]);
    const l = B();
    let nr = 0;
    for (const [a, e] of [[0, 1], [1, 2], [2, 3], [4, 1], [2, 5], [4, 5]] as const) {
      const [p, q] = [pf[a]!, pf[e]!];
      const n = 6;
      const ort = (t: number): [number, number, number] => [p[0] + (q[0] - p[0]) * t, 4.95 - Math.sin(t * Math.PI) * 0.9, p[1] + (q[1] - p[1]) * t];
      for (let i = 0; i < 30; i++) {
        const [u, v] = [ort(i / 30), ort((i + 1) / 30)];
        const lang = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]);
        b.kasten((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2, lang, 0.02, 0.02, '#4a4038', 'glatt', -Math.atan2(v[2] - u[2], v[0] - u[0]));
      }
      for (let i = 1; i < n; i++) {
        const o3 = ort(i / n);
        const f = F[nr++ % 5]!;
        l.kugel(0.24, f, 'leuchte', [o3[0], o3[1] - 0.32, o3[2]], [1, 0.86, 1], [0, 0, 0], ton(f, 1.3));
        b.rolle(0.09, 0.09, 0.05, '#3a3028', 'glatt', [o3[0], o3[1] - 0.11, o3[2]], [0, 0, 0], 10).rolle(0.09, 0.09, 0.05, '#3a3028', 'glatt', [o3[0], o3[1] - 0.53, o3[2]], [0, 0, 0], 10);
      }
    }
    // Drehorgel auf Rädern, die Pfeifen vorn.
    const [x, z] = [-4.6, -51.9];
    b.kasten(x, 1, z, 1.3, 0.9, 0.7, '#b8433a', 'lack').kasten(x, 1.48, z, 1.42, 0.1, 0.8, '#e6b93c', 'lack').kasten(x, 0.52, z, 1.42, 0.08, 0.8, '#e6b93c', 'lack');
    for (let i = 0; i < 9; i++) b.rolle(0.045, 0.045, 0.32 + Math.abs(i - 4) * 0.07, '#f0cf6a', 'lack', [x - 0.48 + i * 0.12, 1.02, z + 0.38], [0, 0, 0], 10);
    for (const s of [-0.5, 0.5]) for (const t of [-0.36, 0.36]) { b.rein(new THREE.TorusGeometry(0.26, 0.035, 8, 22), '#5a4030', 'holz', [x + s, 0.29, z + t]); for (let i = 0; i < 6; i++) b.rolle(0.014, 0.014, 0.5, '#e6b93c', 'lack', [x + s, 0.29, z + t], [0, 0, i * 0.5236], 5); }
    // Festkuchen, drei Stockwerke, mit einer Gurkenscheibe obendrauf.
    const [kx, kz] = [7, -51.8];
    b.rolle(0.95, 0.95, 0.06, '#f7f0e2', 'holz', [kx, 0.8, kz], [0, 0, 0], 26).rein(new THREE.CylinderGeometry(0.97, 1.05, 0.72, 26, 1, true), '#e8609a', 'stoff', [kx, 0.44, kz]);
    [[0.62, 0.98], [0.44, 1.28], [0.27, 1.56]].forEach(([r, y], i) => {
      b.rolle(r!, r!, 0.3, ['#fff2dc', '#f7b8cc', '#fff2dc'][i]!, 'glatt', [kx, y!, kz], [0, 0, 0], 26);
      for (let k = 0; k < 14 - i * 3; k++) { const a = (k / (14 - i * 3)) * 6.283; b.kugel(0.06, ['#e0523f', '#fff8ec', '#f0b92e'][k % 3]!, 'glatt', [kx + Math.sin(a) * r!, y! + 0.15, kz + Math.cos(a) * r!]); }
    });
    b.rolle(0.15, 0.15, 0.05, '#7fb55a', 'glatt', [kx, 1.8, kz + 0.02], [1.2, 0, 0], 18).rolle(0.12, 0.12, 0.06, '#d3ecaa', 'glatt', [kx, 1.8, kz + 0.025], [1.2, 0, 0], 18);
    netz(b.eins(), fest);
    netz(l.eins(), lampions);
    fest.add(lampions);
  }
  const kurbel = netz(B().rolle(0.02, 0.02, 0.3, '#f0c040', 'leuchte', [0, 0.13, 0], [0, 0, 0], 8).rolle(0.03, 0.03, 0.2, '#f0c040', 'leuchte', [0.1, 0.28, 0], [0, 0, Math.PI / 2], 8).eins(), fest);
  kurbel.position.set(-3.86, 1.05, -51.9);

  return {
    schirmBauen,
    federt: () => { wipp = 1; },
    zeigen: (e: ExtraBild, uhr: number, dt: number, mitte: THREE.Vector3, nah: { x: number; z: number }) => {
      voegelZeigen(e.tauben, uhr);
      kuekenZeigen(e.enten, e.spur, uhr);
      fontaenenZeigen(e.wasser, uhr);
      bootZeigen(e.boot, e.imBoot, uhr, dt);
      for (const { h, m } of huete) {
        m.visible = !e.huete.has(h.id);
        m.rotation.y = ruhig ? 0.4 : uhr * 1.1;
        m.position.y = h.y + 0.25 + (ruhig ? 0 : Math.sin(uhr * 2 + h.x) * 0.1);
      }
      bojenlicht.visible = e.boje !== null;
      if (e.boje !== null) bojenlicht.position.set(BOJEN[e.boje]!.x, -0.3, BOJEN[e.boje]!.z);
      regen.visible = e.regen > 0.01 && !ruhig;
      regenUni.uZeit.value = uhr % 600;
      regenUni.dicht.value = e.regen;
      regenUni.mitte.value.copy(mitte);
      for (const q of falter) {
        q.g.visible = e.regen < 0.2 && Math.hypot(q.x - nah.x, q.z - nah.z) < 30;
        if (!q.g.visible) continue;
        const t = ruhig ? q.i : uhr * 0.7 + q.i * 2.1;
        q.g.position.set(q.x + Math.sin(t) * 1.6 + Math.sin(t * 2.3) * 0.4, 0.95 + Math.sin(t * 1.7) * 0.35, q.z + Math.cos(t * 0.8) * 1.3);
        q.g.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t * 0.8));
        q.seiten.forEach((m, k) => { m.rotation.z = (k ? -1 : 1) * (ruhig ? 0.5 : 0.35 + Math.sin(uhr * 17 + q.i) * 0.75); });
      }
      wipp = Math.max(0, wipp - dt * 1.6);
      matte.position.y = TRAMPOLIN.hoehe + (ruhig ? 0 : -Math.sin(wipp * 18) * wipp * 0.1);
      fest.visible = e.fest;
      kurbel.rotation.x = e.feiert && !ruhig ? uhr * 5 : 0.5;
    },
    aufraeumen: () => { punktBild.dispose(); for (const g of schirme.values()) g.dispose(); },
    insel: INSEL,
  };
}
