import * as THREE from 'three';
import { GRUND } from './figuren3d';
import { Form } from './form3d';
import { BEUTEL, KRAEFTE, type Gegner, type Kampf, type Liegender, type WaffeId } from './gauner';

/** Alles, was bei einer Rauferei dazukommt und kein Mensch ist: Hunde, Flaschen, Warnzeichen und das Ding in Flos Hand. Keine Regeln. */
/** Gezeichnet wird der Bereich, in dem Rennen gefährlich wird, etwas enger als `LAUSCHT`. */
const HOERT = 9.5;
const FELL = ['#6b4a32', '#3a3431', '#a98a62'];

function hundBauen(farbe: string) {
  const g = new THREE.Group();
  const [hell, dunkel] = ['#d9c3a2', '#1c1917'];
  const m = GRUND(0.8);
  // Bullig: breite Brust, schmale Hüfte, kurzer dicker Hals. Das Halsband hat Nieten.
  const rumpf = new Form().haut([[0, 0.5, -0.36], [0, 0.52, -0.2], [0, 0.52, 0.02], [0, 0.55, 0.22], [0, 0.66, 0.36], [0, 0.76, 0.43]], [[0.1, 0.1, 0.1], [0.14, 0.14, 0.14], [0.16, 0.17, 0.17], [0.2, 0.2, 0.2], [0.14, 0.14, 0.14], [0.11, 0.11, 0.11]], farbe, 18, hell)
    .rein(new THREE.TorusGeometry(0.135, 0.022, 7, 20), '#8c1f2b', [0, 0.69, 0.385], [0.75, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; rumpf.rein(new THREE.ConeGeometry(0.013, 0.035, 5), '#d8dcd8', [Math.sin(a) * 0.155, 0.69 + Math.cos(a) * 0.105, 0.385 - Math.cos(a) * 0.11], [0.75, 0, -a]); }
  g.add(new THREE.Mesh(rumpf.fertig(), m));
  const kopf = new THREE.Group(); kopf.position.set(0, 0.8, 0.46);
  const k = new Form().kugel(0.145, farbe, [0, 0.02, 0.02], [1.08, 0.92, 1], [0, 0, 0], 18).kugel(0.09, hell, [0, -0.04, 0.14], [1.2, 0.72, 1.1], [0, 0, 0], 14).kugel(0.032, dunkel, [0, 0.0, 0.235], [1.3, 0.85, 0.8], [0, 0, 0], 10);
  for (const s of [-1, 1]) { k.kugel(0.021, '#f4efe4', [s * 0.062, 0.055, 0.135], [1, 1, 0.7], [0, 0, 0], 10).kugel(0.012, dunkel, [s * 0.062, 0.052, 0.15], [1, 1, 0.6], [0, 0, 0], 8).rein(new THREE.ConeGeometry(0.05, 0.1, 6), farbe, [s * 0.115, 0.12, 0], [-0.5, 0, -s * 0.9], [1, 1, 0.45]).kasten(s * 0.062, 0.088, 0.142, 0.055, 0.014, 0.02, dunkel, 0); k.rein(new THREE.ConeGeometry(0.009, 0.03, 5), '#fbf7ec', [s * 0.045, -0.075, 0.2], [Math.PI, 0, 0]); }
  kopf.add(new THREE.Mesh(k.fertig(), m));
  const kiefer = new THREE.Group(); kiefer.position.set(0, -0.075, 0.07); kiefer.add(new THREE.Mesh(new Form().kugel(0.07, hell, [0, -0.008, 0.07], [1.1, 0.42, 1.2], [0, 0, 0], 12).kugel(0.036, '#c9505a', [0, 0.012, 0.09], [1, 0.3, 1.5], [0, 0, 0], 10).fertig(), m)); kopf.add(kiefer);
  g.add(kopf);
  const beine = ([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([sx, sz]) => { const b = new THREE.Group(); b.position.set(sx * (sz > 0 ? 0.13 : 0.1), 0.46, sz > 0 ? 0.2 : -0.28); b.add(new THREE.Mesh(new Form().rolle(0.062, 0.042, 0.4, farbe, [0, -0.2, 0], [0, 0, 0], 10).kugel(0.055, hell, [0, -0.42, 0.02], [1, 0.62, 1.35], [0, 0, 0], 10).fertig(), m)); g.add(b); return b; });
  const schwanz = new THREE.Group(); schwanz.position.set(0, 0.58, -0.4); schwanz.add(new THREE.Mesh(new Form().rolle(0.016, 0.032, 0.24, farbe, [0, 0.06, -0.09], [-0.95, 0, 0], 8).fertig(), m)); g.add(schwanz);
  g.traverse((q) => { q.castShadow = true; });
  g.scale.setScalar(1.12);
  return { g, kopf, kiefer, beine, schwanz };
}

/** Die goldene Feder: der Kiel unten im Ursprung, die Spitze oben. */
export const federForm = (f = new Form()): Form => {
  const s = new THREE.Shape(); s.moveTo(0, 0.1); s.bezierCurveTo(-0.09, 0.2, -0.085, 0.42, 0.02, 0.56); s.bezierCurveTo(0.075, 0.44, 0.07, 0.24, 0.006, 0.1); s.closePath();
  f.rein(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }).translate(0, 0, -0.003), '#ffc93d').rolle(0.0035, 0.007, 0.56, '#fff0b8', [0.002, 0.26, 0], [0, 0, -0.02], 6);
  for (let i = 0; i < 5; i++) f.rein(new THREE.BoxGeometry(0.05, 0.004, 0.009), '#d99a1e', [-0.03, 0.18 + i * 0.065, 0], [0, 0, -0.7]);
  return f;
};
/** Das Ding in der Hand: Der Griff liegt im Ursprung, die Spitze zeigt nach +y. */
function waffeBauen(id: WaffeId): THREE.Mesh | null {
  const f = new Form();
  switch (id) {
    case 'faust': return null;
    case 'pfanne': f.rolle(0.017, 0.015, 0.24, '#2a1c14', [0, 0.06, 0], [0, 0, 0], 8).rolle(0.17, 0.145, 0.045, '#26282c', [0, 0.35, 0], [Math.PI / 2, 0, 0], 26).rolle(0.15, 0.15, 0.006, '#3c4046', [0, 0.35, 0.021], [Math.PI / 2, 0, 0], 26); break;
    case 'holzschwert': f.rolle(0.018, 0.018, 0.17, '#5a3822', [0, 0, 0], [0, 0, 0], 8).kasten(0, 0.1, 0, 0.2, 0.03, 0.045, '#8a5a30').rein(new THREE.CylinderGeometry(0.032, 0.036, 0.62, 4), '#d2a468', [0, 0.42, 0], [0, 0.785, 0], [1, 1, 0.45]).rein(new THREE.ConeGeometry(0.032, 0.09, 4), '#d2a468', [0, 0.775, 0], [0, 0.785, 0], [1, 1, 0.45]); break;
    case 'degen': f.rolle(0.014, 0.014, 0.13, '#2a1c14', [0, -0.01, 0], [0, 0, 0], 8).rein(new THREE.SphereGeometry(0.075, 18, 8, 0, 6.3, 0, 1.3), '#d9b45a', [0, 0.045, 0]).rolle(0.004, 0.009, 0.82, '#dfe5e8', [0, 0.47, 0], [0, 0, 0], 6).kugel(0.016, '#c8452e', [0, 0.885, 0], [1, 1, 1], [0, 0, 0], 8); break;
    case 'stab': f.rolle(0.018, 0.018, 1.5, '#a9743c', [0, 0.18, 0], [0, 0, 0], 9).rolle(0.022, 0.022, 0.1, '#8c1f2b', [0, 0.86, 0], [0, 0, 0], 9).rolle(0.022, 0.022, 0.1, '#8c1f2b', [0, -0.5, 0], [0, 0, 0], 9); break;
  }
  const n = new THREE.Mesh(f.fertig(), GRUND(id === 'degen' || id === 'pfanne' ? 0.35 : 0.75)); n.castShadow = true;
  return n;
}

export function raufBauen(szene: THREE.Scene) {
  const hunde = FELL.map(hundBauen);
  for (const h of hunde) { h.g.visible = false; szene.add(h.g); }
  const glas = new Form().rolle(0.045, 0.045, 0.17, '#3f7a4c', [0, 0, 0], [0, 0, 0], 12).rolle(0.017, 0.043, 0.07, '#3f7a4c', [0, 0.12, 0], [0, 0, 0], 12).rolle(0.018, 0.017, 0.07, '#3f7a4c', [0, 0.19, 0], [0, 0, 0], 10).rolle(0.0465, 0.0465, 0.07, '#efe6cf', [0, -0.01, 0], [0, 0, 0], 12).fertig();
  const flaschen = Array.from({ length: 6 }, () => { const n = new THREE.Mesh(glas, GRUND(0.25)); n.scale.setScalar(1.35); n.visible = false; szene.add(n); return n; });
  // Das Ausrufezeichen sagt „gleich“, der Ring am Boden zeigt, wie weit es reicht, und schließt sich dabei.
  const rufForm = new Form().rein(new THREE.CylinderGeometry(0.075, 0.035, 0.3, 10), '#ff5a36', [0, 0.17, 0]).kugel(0.05, '#ff5a36', [0, -0.05, 0], [1, 1, 1], [0, 0, 0], 12).fertig();
  const leuchtet = new THREE.MeshBasicMaterial({ color: '#ff7a3c', toneMapped: false });
  const ringStoff = new THREE.MeshBasicMaterial({ color: '#ff5a36', transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false });
  const ringForm = new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2);
  const warnt = Array.from({ length: 4 }, () => { const g = new THREE.Group(); const a = new THREE.Mesh(rufForm, leuchtet); const b = new THREE.Mesh(ringForm, ringStoff); a.scale.setScalar(0.72); g.add(a, b); g.visible = false; szene.add(g); return { g, a, b }; });
  // Schallwelle: ein heller Ring mit zwei blasseren dahinter. So hoch wie das, worüber man springen muss.
  const wellenStoff = new THREE.MeshBasicMaterial({ color: '#57e0ff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const wellenZart = wellenStoff.clone(); wellenZart.opacity = 0.32;
  const reif = new THREE.CylinderGeometry(1, 1, 1, 56, 1, true).translate(0, 0.5, 0);
  const wellen = Array.from({ length: 3 }, () => { const g = new THREE.Group(); const q = [wellenStoff, wellenZart, wellenZart].map((m) => { const n = new THREE.Mesh(reif, m); g.add(n); return n; }); g.visible = false; szene.add(g); return { g, q }; });
  // Farbbeutel: Am Boden wächst ein Kleckskreis, bis er den Rand erreicht. Dann platzt es genau dort.
  const beutelForm = new Form().kugel(0.17, '#ffffff', [0, 0, 0], [1, 0.9, 1], [0, 0, 0], 16).rolle(0.03, 0.07, 0.09, '#ffffff', [0, 0.18, 0], [0, 0, 0], 10).fertig();
  const beutel = BEUTEL.farben.map((farbe) => { const g = new THREE.Group(); const rand = new THREE.Mesh(ringForm, new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })); const voll = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })); const ball = new THREE.Mesh(beutelForm, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.35 })); ball.castShadow = true; g.add(rand, voll); g.visible = ball.visible = false; szene.add(g, ball); return { g, rand, voll, ball }; });
  // Der Weg des Chefs: ein Streifen am Boden, der sich füllt.
  const spurForm = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
  const spurBlass = ringStoff.clone(); spurBlass.opacity = 0.25;
  const spur = new THREE.Group(); const [spurGanz, spurVoll] = [new THREE.Mesh(spurForm, spurBlass), new THREE.Mesh(spurForm, ringStoff)]; spurGanz.scale.set(9.5, 1, 1.5); spurVoll.position.y = 0.01; spur.add(spurGanz, spurVoll); spur.visible = false; szene.add(spur);
  // Zoffs Gitarre: gezackt, pink und mit nur fünf Saiten.
  const gitarre = (() => { const s = new THREE.Shape(); [[0.12, 0.05], [0.3, 0.2], [0.12, 0.17], [-0.06, 0.24], [-0.02, 0.1], [-0.3, 0.16], [-0.16, -0.02], [-0.32, -0.2], [0, -0.13], [0.24, -0.22], [0.14, -0.05]].forEach(([x, y], i) => (i ? s.lineTo(x!, y!) : s.moveTo(x!, y!))); s.closePath(); const f = new Form().rein(new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), '#e8357f', [0, 0, -0.02]).kasten(0.42, 0, 0.012, 0.66, 0.05, 0.03, '#2a1c14').kasten(0.8, 0.015, 0.012, 0.16, 0.1, 0.028, '#17181b').kasten(-0.02, 0, 0.034, 0.06, 0.1, 0.016, '#17181b').kasten(0.09, 0, 0.034, 0.03, 0.1, 0.016, '#d8dcd8'); for (let i = 0; i < 5; i++) f.kasten(0.35, -0.018 + i * 0.009, 0.034, 0.86, 0.0025, 0.0025, '#eef2f2'); const n = new THREE.Mesh(f.fertig(), GRUND(0.35)); n.castShadow = true; n.visible = false; szene.add(n); return n; })();
  // Nur der echte Niemand trägt die Feder am Hut. Sie leuchtet, damit man sie auch im Getümmel findet.
  const feder = new THREE.Mesh(federForm().fertig(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide })); feder.scale.setScalar(1.25); feder.visible = false; szene.add(feder);
  // So weit hört ein Lauscher: ein gestrichelter Kreis. Er wird kräftiger, je lauter es gerade ist.
  const hoerStoff = new THREE.MeshBasicMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const hoerForm = (() => { const f = new Form(); for (let i = 0; i < 30; i++) f.rein(new THREE.RingGeometry(HOERT - 0.16, HOERT, 3, 1, (i / 30) * Math.PI * 2, 0.12).rotateX(-Math.PI / 2), '#ffffff', [0, 0, 0]); return f.fertig(); })();
  const hoert = Array.from({ length: 6 }, () => { const n = new THREE.Mesh(hoerForm, hoerStoff); n.visible = false; szene.add(n); return n; });
  // --- Kräfte: ein goldener Wirbel, Risse im Boden, eine Uhr am Boden, eine goldene Hülle mit Herzen ---
  const klar = (farbe: string, opacity: number) => new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const [goldStoff, bebenStoff, uhrStoff] = [klar('#ffc93d', 0.8), klar('#ff9a3c', 0.85), klar('#8fe3ff', 0.75)];
  const wirbel = [0, 1, 2].map((i) => { const n = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.86, 0.16, 40, 1, true, i * 2.1, 4.4), goldStoff); n.visible = false; szene.add(n); return n; });
  const beben = new THREE.Group(); { const f = new Form(); for (let i = 0; i < 9; i++) { let [a, r] = [(i / 9) * Math.PI * 2, 0.08]; for (let j = 0; j < 5; j++) { const a2 = a + (((i * 7 + j * 5) % 5) - 2) * 0.09; const r2 = r + 0.19; const [x0, z0, x1, z1] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(a2) * r2, Math.sin(a2) * r2]; f.rein(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), 0.034 * (1 - j * 0.17)).rotateX(-Math.PI / 2), '#ffffff', [(x0 + x1) / 2, 0, (z0 + z1) / 2], [0, -Math.atan2(z1 - z0, x1 - x0), 0]); [a, r] = [a2, r2]; } } f.rein(new THREE.RingGeometry(0.95, 1, 56).rotateX(-Math.PI / 2), '#ffffff', [0, 0, 0]); beben.add(new THREE.Mesh(f.fertig(), bebenStoff)); } beben.visible = false; szene.add(beben);
  const zeiger = new THREE.Group(); const [gross, klein] = [0.62, 0.4].map((l) => { const n = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.045).rotateX(-Math.PI / 2).translate(l / 2, 0, 0), uhrStoff); zeiger.add(n); return n; });
  { const f = new Form().rein(new THREE.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2), '#ffffff', [0, 0, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; f.rein(new THREE.PlaneGeometry(i % 3 ? 0.08 : 0.15, 0.035).rotateX(-Math.PI / 2), '#ffffff', [Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86], [0, -a, 0]); } zeiger.add(new THREE.Mesh(f.fertig(), uhrStoff)); } zeiger.scale.setScalar(2.5); zeiger.visible = false; szene.add(zeiger);
  // Die Hülle leuchtet nur am Rand, sonst sähe man Flo nicht mehr.
  const huelle = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uStark: { value: 1 } }, vertexShader: 'varying float vRand; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vRand = pow(1. - abs(dot(n, normalize(-p.xyz))), 2.4); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vRand; uniform float uStark; void main(){ gl_FragColor = vec4(1., .72, .2, vRand * .9 * uStark); }' })); huelle.visible = false; szene.add(huelle);
  const herzForm = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.bezierCurveTo(-0.2, 0.03, -0.12, 0.17, 0, 0.07); s.bezierCurveTo(0.12, 0.17, 0.2, 0.03, 0, -0.1); return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02); })();
  const herzen = Array.from({ length: 5 }, () => { const n = new THREE.Mesh(herzForm, new THREE.MeshBasicMaterial({ color: '#ff5a52', toneMapped: false })); n.visible = false; szene.add(n); return n; });
  const waffen = new Map<WaffeId, THREE.Mesh>();
  let [ding, dingId] = [null as THREE.Mesh | null, 'faust' as WaffeId];
  // Ein weicher Fleck unter jedem: Ohne ihn schwebt, wer am Boden liegt, sobald das Gerät keine Schatten zeichnet.
  const flecken = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; void main(){ gl_FragColor = vec4(0., 0., 0., .5 * pow(max(0., 1. - length(q)), .9)); }' }), 32);
  flecken.frustumCulled = false; flecken.count = 0; szene.add(flecken); const [hm, hq, hv, hs, oben] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  return {
    stellen(k: Kampf | null, uhr: number, ruhig: boolean, liegen: readonly Liegender[] = []) {
      let nf = 0;
      for (const g of [...(k?.leute ?? []), ...liegen.map((q) => q.g), ...(k?.helfer ?? [])]) if (nf < 32) { const l = g.zustand === 'sitzt' ? Math.min(1, g.uhr / 1.1) : 0; flecken.setMatrixAt(nf++, hm.compose(hv.set(g.x, g.y + 0.045, g.z), hq.setFromAxisAngle(oben, -g.blick), hs.set(1.1 + l * 1.3, 1, 1.1 + l * 0.2))); }
      flecken.count = nf; flecken.instanceMatrix.needsUpdate = true;
      let [nh, nw] = [0, 0];
      for (const h of hunde) h.g.visible = false;
      for (const w of warnt) w.g.visible = false;
      spur.visible = gitarre.visible = feder.visible = false;
      wellen.forEach(({ g, q }, i) => { const w = k?.wellen[i]; g.visible = !!w; if (w) { g.position.set(w.x, w.y + 0.03, w.z); q.forEach((n, j) => { const r = Math.max(0.1, w.r - j * 0.55); n.scale.set(r, 0.42 - j * 0.12, r); }); } });
      for (const w of beutel) w.g.visible = w.ball.visible = false;
      for (const q of k?.beutel ?? []) { const w = beutel[q.nr % 3]!; const t = Math.min(1, q.uhr / q.lang); w.g.visible = w.ball.visible = true; w.g.position.set(q.x, q.y + 0.06, q.z); w.rand.scale.set(BEUTEL.weit, 1, BEUTEL.weit); const r = Math.max(0.05, BEUTEL.weit * t); w.voll.scale.set(r, 1, r); w.ball.position.set(q.von[0] + (q.x - q.von[0]) * t, q.von[1] + (q.y - q.von[1]) * t + Math.sin(t * Math.PI) * (2.4 + q.nr * 1.1), q.von[2] + (q.z - q.von[2]) * t); w.ball.rotation.set(t * 5, q.nr, t * 3); }
      flaschen.forEach((n, i) => { const q = k?.flaschen[i]; n.visible = !!q; if (q) { n.position.set(q.x, q.y, q.z); n.rotation.set(uhr * 11 + i, 0.4 * i, uhr * 7); } });
      for (const g of k?.leute ?? []) {
        if (g.art === 'hund') { const h = hunde[nh++]; if (h) hundStellen(h, g, uhr); }
        if (g.art === 'zoff') { const v = g.zustand === 'schlag' || (g.zustand === 'erholt' && g.uhr < 0.3) ? 1 : 0; gitarre.visible = true; const [c, s] = [Math.cos(g.blick), Math.sin(g.blick)]; gitarre.position.set(g.x + c * 0.3, g.y + (g.zustand === 'sitzt' ? 0.55 : 1.08) + v * 0.12, g.z + s * 0.3); gitarre.rotation.set(0, Math.PI / 2 - g.blick, 0.45 + v * 0.35 + (ruhig || g.zustand === 'sitzt' ? 0 : Math.sin(uhr * 12) * 0.05), 'YXZ'); }
        if (g.art === 'niemand' && !g.trug && g.zustand !== 'sitzt') { const [c, s] = [Math.cos(g.blick), Math.sin(g.blick)]; feder.visible = true; feder.position.set(g.x - s * 0.12, g.y + 1.86, g.z + c * 0.12); feder.rotation.set(-0.25 + (ruhig ? 0 : Math.sin(uhr * 5) * 0.05), Math.PI / 2 - g.blick, 0.35, 'YXZ'); }
        if (g.art === 'chef' && (g.zustand === 'ansage' || g.zustand === 'schlag')) { spur.visible = true; spur.position.set(g.x, g.y + 0.05, g.z); spur.rotation.y = -g.zielt; spurGanz.visible = spurVoll.visible = g.zustand === 'ansage'; spurVoll.scale.set(Math.max(0.05, 9.5 * Math.min(1, g.uhr / 1.05)), 1, 1.5); }
        if (g.zustand === 'ansage') { const w = warnt[nw++]; if (w) { w.g.visible = true; w.g.position.set(g.x, g.y, g.z); w.a.position.y = (g.art === 'hund' ? 1.25 : 2.15) + (ruhig ? 0 : Math.sin(g.uhr * 9) * 0.04); const r = Math.max(0.55, (g.art === 'glatze' ? 1.25 : 1) * (1.5 - g.uhr * 0.8)); w.b.scale.set(r, 1, r); w.b.position.y = 0.06; } }
      }
    },
    /** Was die Kraft gerade tut. Die Tauben fliegen bei den anderen Tauben mit (`szene.ts`). */
    kraft(k: Kampf | null, h: { x: number; y: number; z: number }, uhr: number, ruhig: boolean) {
      const w = k?.wirkt ?? null;
      const n = w ? w.t / KRAEFTE[w.art].dauer : 1;
      const aus = Math.min(1, (1 - n) * 4);
      wirbel.forEach((q, i) => { q.visible = w?.art === 'wirbel'; if (q.visible) { const r = 0.9 + (1 - (1 - n) ** 3) * (3.7 - i * 0.6); q.position.set(h.x, h.y + 0.35 + i * 0.55, h.z); q.scale.set(r, 1.4 + n, r); q.rotation.y = ruhig ? i : w!.t * 15 + i; } });
      goldStoff.opacity = 0.75 * aus;
      beben.visible = w?.art === 'stampf'; if (beben.visible) { const r = 1 + (1 - (1 - n) ** 3) * 8.5; beben.position.set(w!.x, w!.y + 0.07, w!.z); beben.scale.setScalar(r); bebenStoff.opacity = 0.9 * aus; }
      zeiger.visible = w?.art === 'zeit'; if (zeiger.visible) { zeiger.position.set(h.x, h.y + 0.08, h.z); gross!.rotation.y = -w!.t * 1.25; klein!.rotation.y = -w!.t * 0.3 + 1.2; uhrStoff.opacity = 0.75 * aus * Math.min(1, w!.t * 4); }
      huelle.visible = w?.art === 'herz'; if (huelle.visible) { huelle.position.set(h.x, h.y + 0.95, h.z); (huelle.material as THREE.ShaderMaterial).uniforms['uStark']!.value = aus; }
      herzen.forEach((q, i) => { q.visible = w?.art === 'herz'; if (q.visible) { const a = (ruhig ? 0 : uhr * 1.6) + (i / 5) * Math.PI * 2; q.position.set(h.x + Math.cos(a) * 1.05, h.y + 0.7 + (i % 2) * 0.5 + n * 0.7, h.z + Math.sin(a) * 1.05); q.rotation.y = -a + Math.PI / 2; q.scale.setScalar(1.5 * aus); } });
    },
    lauschen(leute: readonly { x: number; y: number; z: number }[], laut: number) { hoert.forEach((n, i) => { const o = leute[i]; n.visible = !!o; if (o) n.position.set(o.x, o.y + 0.09, o.z); }); hoerStoff.opacity = 0.32 + Math.min(1, laut) * 0.55; },
    /** Steckt das Ding in Flos Hand, solange gerauft wird. */
    inDieHand(id: WaffeId, hand: THREE.Object3D, da: boolean) {
      if (id !== dingId) { ding?.removeFromParent(); dingId = id; if (!waffen.has(id)) { const n = waffeBauen(id); if (n) waffen.set(id, n); } ding = waffen.get(id) ?? null; }
      if (!ding) return;
      if (ding.parent !== hand) hand.add(ding);
      ding.visible = da;
    },
    aufraeumen() { for (const n of waffen.values()) { n.geometry.dispose(); (n.material as THREE.Material).dispose(); } },
  };
}
function hundStellen(h: ReturnType<typeof hundBauen>, g: Gegner, uhr: number) {
  h.g.visible = true;
  const v = Math.hypot(g.vx, g.vz);
  const laeuft = Math.min(1, v / 3);
  const t = uhr * (6 + v * 1.7) + g.nr;
  const duckt = g.zustand === 'ansage' ? 1 : 0;
  const springt = g.zustand === 'schlag' ? Math.sin(Math.min(1, g.uhr / 0.42) * Math.PI) : 0;
  h.g.position.set(g.x, g.y - duckt * 0.08 + springt * 0.42 + Math.abs(Math.sin(t)) * 0.05 * laeuft, g.z);
  h.g.rotation.set(duckt * 0.16 - springt * 0.25, Math.PI / 2 - g.blick, 0, 'YXZ');
  h.beine.forEach((b, i) => { const vorn = i < 2; b.rotation.x = springt > 0 ? (vorn ? -1.1 : 1.0) * springt : duckt ? (vorn ? -0.5 : 0.5) : Math.sin(t + (i % 2 ? 0.5 : 0) + (vorn ? 0 : Math.PI)) * 0.85 * laeuft; });
  h.kopf.rotation.x = duckt * 0.25 - springt * 0.3 + Math.sin(uhr * 2.2 + g.nr) * 0.05;
  h.kiefer.rotation.x = springt > 0 || duckt ? 0.5 : 0.1 + Math.max(0, Math.sin(uhr * 9 + g.nr)) * 0.16;
  // Wer wegläuft, klemmt den Schwanz ein.
  h.schwanz.rotation.set(g.zustand === 'weg' ? 1.5 : Math.sin(uhr * 3) * 0.1, g.zustand === 'weg' ? 0 : Math.sin(uhr * 7) * 0.35, 0);
}
