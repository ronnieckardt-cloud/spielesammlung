import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { nachbearbeitungBauen } from '../../games/laufen/effekte';
import { heldAmStart } from '../bewegung';
import { Form } from '../form3d';
import { heldBauen, heldVorbereiten, type Zusatz } from '../held3d';
import { neuesRad } from '../rad';
import { lack, modell } from '../raeder';
import { radBauen, type Radsitz } from '../rad3d';
import { STAND_NEU, outfitVon } from '../stand';
import { uniBauen } from '../stoffe3d';

/**
 * Das Zimmer für den Introfilm. Läuft nur beim Drehen (`werkzeuge/film`), nicht im Spiel: Dort gibt es das fertige Video.
 * Flo sitzt am Schreibtisch unterm Dach, zeichnet einen Schuh mit Federn und schaut dann aus dem Fenster auf die Dächer.
 */
const G = globalThis as typeof globalThis & { __zimmer?: (t: number, b: number, h: number) => string };
const T = Math.PI / 2;
const bild = (b: number, h: number, malen: (g: CanvasRenderingContext2D) => void, wdh?: [number, number]) => { const c = document.createElement('canvas'); c.width = b; c.height = h; malen(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wdh) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...wdh); } return t; };
let saat = 7;
const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
const holz = (grund: string, bretter: number, wdh: [number, number]) => bild(1024, 1024, (g) => {
  g.fillStyle = grund; g.fillRect(0, 0, 1024, 1024);
  const b = 1024 / bretter;
  for (let i = 0; i < bretter; i++) {
    const h = 0.88 + z() * 0.24; g.fillStyle = h > 1 ? `rgba(255,220,170,${(h - 1) * 0.9})` : `rgba(30,12,0,${(1 - h) * 1.6})`; g.fillRect(0, i * b, 1024, b);
    for (let k = 0; k < 46; k++) { const y = i * b + z() * b; const w = 2 + z() * 8; g.strokeStyle = `rgba(${z() > 0.5 ? '40,18,4' : '255,214,160'},${0.05 + z() * 0.1})`; g.lineWidth = 0.6 + z() * 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, Math.max(i * b, Math.min(i * b + b, y + Math.sin(x * 0.006 + k) * w))); g.stroke(); }
    if (bretter > 1) { g.fillStyle = 'rgba(15,6,0,.65)'; g.fillRect(0, i * b, 1024, 2.5); }
  }
}, wdh);
/** Flos Zeichnung: ein Schuh mit einer Feder unter der Sohle, Dächer mit Sprungbögen. `t` = wie viel schon da ist. */
const skizze = (t: number) => (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#f3eddd'; g.fillRect(0, 0, 1024, 720); g.strokeStyle = 'rgba(90,130,170,.16)'; g.lineWidth = 2; for (let i = 36; i < 1024; i += 36) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 720); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  g.lineCap = g.lineJoin = 'round';
  const zug = (p: number[][], ab: number, bis: number, farbe = '#2b3a4a', dick = 9) => { const m = Math.max(0, Math.min(1, (t - ab) / (bis - ab))); const n = Math.floor((p.length - 1) * m); if (m <= 0) return; g.strokeStyle = farbe; g.lineWidth = dick; g.beginPath(); g.moveTo(p[0]![0]!, p[0]![1]!); for (let i = 1; i <= n; i++) g.lineTo(p[i]![0]!, p[i]![1]!); const r = (p.length - 1) * m - n; if (n + 1 < p.length) g.lineTo(p[n]![0]! + (p[n + 1]![0]! - p[n]![0]!) * r, p[n]![1]! + (p[n + 1]![1]! - p[n]![1]!) * r); g.stroke(); };
  zug([[110, 330], [118, 200], [190, 176], [270, 196], [300, 262], [390, 300], [500, 330], [545, 372], [540, 410], [120, 412], [104, 372], [110, 330]], 0, 0.3);
  zug([[100, 414], [550, 414], [545, 448], [104, 448], [100, 414]], 0.28, 0.4, '#d9652b', 11);
  zug([[285, 250], [330, 222], [318, 282], [366, 252], [352, 300], [400, 278]], 0.36, 0.46, '#2b3a4a', 6);
  for (const x of [190, 440]) zug([[x - 44, 462], [x + 44, 476], [x - 44, 498], [x + 44, 512], [x - 44, 534], [x + 44, 548], [x - 44, 570], [x + 48, 582]], 0.44, 0.62, '#d9652b', 10);
  zug([[600, 600], [600, 470], [680, 380], [760, 470], [760, 600]], 0.6, 0.74, '#2b3a4a', 7); zug([[830, 600], [830, 420], [905, 320], [980, 420], [980, 600]], 0.7, 0.82, '#2b3a4a', 7);
  zug(Array.from({ length: 20 }, (_, i) => [680 + (225 * i) / 19, 372 - Math.sin((i / 19) * Math.PI) * 190 - (62 * i) / 19]), 0.8, 0.95, '#d9652b', 9); zug([[872, 250], [908, 306], [930, 246]], 0.94, 1, '#d9652b', 9);
  if (t > 0.9) { g.globalAlpha = Math.min(1, (t - 0.9) * 10); g.fillStyle = '#d9652b'; g.font = 'italic 900 78px Inter, sans-serif'; g.fillText('BOING!', 600, 130); g.globalAlpha = 1; }
};

async function bauen() {
  const c = document.getElementById('c') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene(); szene.background = new THREE.Color('#0b1420');
  szene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; szene.environmentIntensity = 0.16;
  const kamera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  const netz = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, zz = 0, wo: THREE.Object3D = szene) => { const n = new THREE.Mesh(g, m); n.position.set(x, y, zz); n.castShadow = n.receiveShadow = true; wo.add(n); return n; };
  const stoff = (q: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...q });
  // --- Raum: Der Tisch steht vor dem Fenster, Flo schaut in Richtung +z. Links fällt die Dachschräge. ---
  const putz = stoff({ map: bild(512, 512, (g) => { g.fillStyle = '#8fa3a6'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${z() > 0.5 ? '255,255,255' : '20,40,50'},${z() * 0.07})`; g.fillRect(z() * 512, z() * 512, 1 + z() * 5, 1 + z() * 5); } }, [3, 2]), roughness: 0.95 });
  const boden = netz(new THREE.PlaneGeometry(7, 7).rotateX(-T), stoff({ map: holz('#7a4f2c', 9, [1.4, 1.4]), roughness: 0.6 })); boden.castShadow = false;
  // Fensterwand mit Loch
  const [fx0, fx1, fy0, fy1] = [-0.72, 0.72, 0.98, 2.12]; const wz = 1.24;
  for (const [x, y, b, h] of [[-2.11, 1.4, 2.78, 2.8], [2.11, 1.4, 2.78, 2.8], [0, 0.49, 1.44, 0.98], [0, 2.46, 1.44, 0.68]] as const) netz(new THREE.BoxGeometry(b, h, 0.16), putz, x, y, wz + 0.08);
  netz(new THREE.BoxGeometry(0.1, 2.8, 7), putz, 2.35, 1.4, -2.2); netz(new THREE.BoxGeometry(7, 2.8, 0.1), putz, 0, 1.4, -2.9);
  netz(new THREE.BoxGeometry(0.1, 1.2, 7), putz, -2.3, 0.6, -2.2);
  const schraege = stoff({ map: holz('#b08a5c', 12, [1, 2]), roughness: 0.75 }); netz(new THREE.BoxGeometry(0.08, 2.5, 7), schraege, -1.62, 2.02, -2.2).rotation.z = -0.72; netz(new THREE.BoxGeometry(5, 0.08, 7), schraege, 1.6, 2.86, -2.2);
  const bau = new Form(); const weiss = '#efe9dc';
  for (const [x, y, b, h] of [[0, fy0, 1.6, 0.07], [0, fy1, 1.6, 0.07], [fx0, 1.55, 0.07, 1.2], [fx1, 1.55, 0.07, 1.2], [0, 1.55, 0.055, 1.15], [0, 1.72, 1.45, 0.035]] as const) bau.kasten(x, y, wz + 0.02, b, h, 0.07, weiss);
  bau.kasten(0, fy0 - 0.02, wz - 0.1, 1.72, 0.045, 0.26, weiss);
  // Balken
  bau.kasten(-0.92, 2.8, -1, 0.16, 0.16, 5, '#5c3a20').kasten(1.5, 2.8, -1, 0.16, 0.16, 5, '#5c3a20');
  // Regal mit Büchern, Pokal, Ginkgoblatt
  bau.kasten(1.72, 1.62, 1.06, 1.0, 0.035, 0.24, '#8a5a32').kasten(1.72, 2.02, 1.06, 1.0, 0.035, 0.24, '#8a5a32');
  { let x = 1.28; const f = ['#b8432f', '#2f6f8a', '#e0b13c', '#3d6b45', '#7a4a86', '#d97a3a', '#e8e0cf', '#27455c']; for (let i = 0; i < 17 && x < 2.02; i++) { const b = 0.028 + z() * 0.03; const h = 0.2 + z() * 0.09; bau.kasten(x + b / 2, 1.638 + h / 2, 1.04, b, h, 0.16, f[i % 8]!); x += b + 0.002; } }
  bau.kugel(0.095, '#e9e5da', [1.5, 2.135, 1.05], [1, 1, 1], [0, 0, 0], 18).rolle(0.05, 0.07, 0.03, '#d8a93a', [1.85, 2.05, 1.05]).rolle(0.012, 0.02, 0.1, '#e7bd4e', [1.85, 2.11, 1.05]).rein(new THREE.LatheGeometry([[0.01, 0], [0.05, 0.02], [0.075, 0.08], [0.08, 0.13]].map(([a, b]) => new THREE.Vector2(a, b)), 24), '#e7bd4e', [1.85, 2.15, 1.05]);
  // Stuhl
  bau.kasten(0, 0.415, -0.02, 0.44, 0.05, 0.42, '#c8703a').rolle(0.028, 0.028, 0.38, '#30363b', [0, 0.21, -0.02]); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; bau.rein(new THREE.CapsuleGeometry(0.018, 0.22, 3, 8), '#30363b', [Math.sin(a) * 0.13, 0.045, -0.02 + Math.cos(a) * 0.13], [T, a, 0]); }
  bau.rein(new THREE.BoxGeometry(0.4, 0.3, 0.05), '#c8703a', [0, 0.78, -0.26], [-0.14, 0, 0]).kasten(0, 0.55, -0.235, 0.05, 0.3, 0.02, '#30363b');
  // Tischbeine
  for (const s of [-1, 1]) for (const q of [0.36, 0.98]) bau.kasten(s * 0.86, 0.34, q, 0.055, 0.68, 0.055, '#5f3d22');
  // Becher mit Stiften, Tasse, Radiergummi, Rolle Papier
  bau.rolle(0.042, 0.036, 0.1, '#2f6f8a', [-0.56, 0.77, 0.86], [0, 0, 0], 24); ['#d9652b', '#e0b13c', '#3d6b45', '#b8432f', '#efe9dc'].forEach((f, i) => bau.rolle(0.0045, 0.0045, 0.17, f, [-0.56 + Math.sin(i * 1.4) * 0.018, 0.83, 0.86 + Math.cos(i * 1.4) * 0.018], [Math.cos(i) * 0.16, 0, Math.sin(i * 2) * 0.16], 8));
  bau.rolle(0.04, 0.036, 0.085, '#f2ede2', [0.47, 0.762, 0.78], [0, 0, 0], 28).rolle(0.034, 0.034, 0.002, '#4a2a18', [0.47, 0.804, 0.78], [0, 0, 0], 24).rein(new THREE.TorusGeometry(0.024, 0.006, 8, 20), '#f2ede2', [0.512, 0.765, 0.78]);
  bau.kasten(0.2, 0.728, 0.47, 0.045, 0.014, 0.022, '#e98aa0', 0.5).rolle(0.022, 0.022, 0.5, '#e9e0c8', [-0.62, 0.745, 0.6], [0, 0.5, T], 20);
  // Topfpflanze auf dem Fensterbrett
  bau.rolle(0.055, 0.042, 0.09, '#b0603a', [0.56, 1.03, 1.14], [0, 0, 0], 20); for (let i = 0; i < 16; i++) { const a = i * 2.4; bau.rein(new THREE.SphereGeometry(0.05, 8, 5), i % 2 ? '#4f8a4c' : '#6aa35a', [0.56 + Math.sin(a) * 0.05, 1.12 + (i % 5) * 0.03, 1.13 + Math.cos(a) * 0.04], [0.5, a, 0.4], [0.35, 0.12, 1.1]); }
  netz(bau.fertig(), stoff({ vertexColors: true, roughness: 0.55 }));
  netz(new THREE.BoxGeometry(1.84, 0.045, 0.76), stoff({ map: holz('#9a6638', 3, [1, 0.5]), roughness: 0.42 }), 0, 0.697, 0.69);
  // Lampe: Gelenkarm, Schirm, warmes Licht auf dem Blatt
  const lampe = new Form(); lampe.rolle(0.075, 0.08, 0.018, '#2f6f63', [0.62, 0.73, 0.92], [0, 0, 0], 28); const [p0, p1, p2] = [new THREE.Vector3(0.62, 0.74, 0.92), new THREE.Vector3(0.74, 1.04, 0.9), new THREE.Vector3(0.42, 1.24, 0.78)];
  for (const [a, b] of [[p0, p1], [p1, p2]] as const) { const m = a.clone().add(b).multiplyScalar(0.5); const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); lampe.rolle(0.008, 0.008, a.distanceTo(b), '#3a8073', [m.x, m.y, m.z], [q.x, q.y, q.z], 10); }
  lampe.kugel(0.018, '#d8a93a', [p1.x, p1.y, p1.z]); netz(lampe.fertig(), stoff({ vertexColors: true, roughness: 0.32, metalness: 0.25 }));
  const schirm = netz(new THREE.LatheGeometry([[0.02, 0.09], [0.035, 0.08], [0.1, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 36), stoff({ color: '#2f6f63', roughness: 0.3, side: THREE.DoubleSide, emissive: '#ffb45c', emissiveIntensity: 0.05 }), p2.x, p2.y - 0.05, p2.z); schirm.rotation.set(0.12, 0, -0.35); schirm.castShadow = false;
  const birne = netz(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(2) }), p2.x - 0.01, p2.y - 0.035, p2.z); birne.castShadow = false;
  const spot = new THREE.SpotLight('#ffc27a', 1.5, 4, 1.02, 0.7, 1.7); spot.position.set(p2.x - 0.012, p2.y - 0.05, p2.z); spot.target.position.set(0.12, 0.6, 0.5); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.radius = 5; spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.01; szene.add(spot, spot.target);
  const schein = new THREE.PointLight('#ffb877', 0.9, 5, 1.8); schein.position.set(0.3, 1.45, 0.35); szene.add(schein);
  const abend = new THREE.DirectionalLight('#6f8fd6', 0.9); abend.position.set(-1.2, 3.4, 5); abend.target.position.set(0.2, 0.7, 0); abend.castShadow = true; abend.shadow.mapSize.set(2048, 2048); Object.assign(abend.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, far: 12 }); abend.shadow.bias = -0.0005; szene.add(abend, abend.target);
  szene.add(new THREE.HemisphereLight('#7f97c4', '#6b4426', 0.55));
  const kante = new THREE.SpotLight('#8fb4ff', 6, 6, 0.6, 0.8, 1.6); kante.position.set(-1.5, 2.1, -1.1); kante.target.position.set(0, 1, 0.2); szene.add(kante, kante.target);
  // Weiches Licht von vorn, damit das Gesicht nicht nur von unten beschienen ist
  const vorn = new THREE.SpotLight('#ffe2c4', 1.7, 5, 0.6, 1, 1.4); vorn.position.set(-0.9, 1.75, 1.15); vorn.target.position.set(0, 1.05, 0.1); szene.add(vorn, vorn.target);
  // Draußen: ein Bild aus dem Spiel selbst
  const aussicht = await new THREE.TextureLoader().loadAsync('/werkzeuge/film/aussicht.jpg'); aussicht.colorSpace = THREE.SRGBColorSpace; const fern = netz(new THREE.PlaneGeometry(7.2, 4.8).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: aussicht, color: new THREE.Color(1.15, 1.15, 1.2) }), 0.35, 1.42, 4.6); fern.castShadow = false;
  // Blätter auf dem Tisch und an der Wand
  const blatt = (malen: (g: CanvasRenderingContext2D) => void, b: number, h: number, x: number, y: number, zz: number, dreh: number, wand = false) => { const t = bild(1024, 720, malen); const n = netz(new THREE.PlaneGeometry(b, h, 8, 8), stoff({ map: t, roughness: 0.9, side: THREE.DoubleSide }), x, y, zz); if (wand) n.rotation.set(0, Math.PI, dreh); else n.rotation.set(-T, 0, Math.PI + dreh); return { n, t }; };
  const haupt = blatt(skizze(0), 0.4, 0.281, 0.02, 0.7225, 0.55, 0.06);
  blatt((g) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 1024, 720); g.strokeStyle = '#2b3a4a'; g.lineWidth = 8; for (const x of [320, 700]) { g.beginPath(); g.arc(x, 470, 130, 0, 7); g.stroke(); } g.lineWidth = 12; g.strokeStyle = '#d9652b'; g.beginPath(); g.moveTo(320, 470); g.lineTo(470, 440); g.lineTo(620, 300); g.lineTo(700, 470); g.moveTo(470, 440); g.lineTo(430, 330); g.lineTo(620, 300); g.lineTo(590, 230); g.lineTo(660, 215); g.stroke(); }, 0.3, 0.21, -0.36, 0.7215, 0.62, -0.42);
  blatt((g) => { g.fillStyle = '#e8dfca'; g.fillRect(0, 0, 1024, 720); g.strokeStyle = '#50606e'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { g.strokeRect(80 + i * 98, 380 - (i % 4) * 60, 80, 280); g.beginPath(); g.moveTo(80 + i * 98, 380 - (i % 4) * 60); g.lineTo(120 + i * 98, 310 - (i % 4) * 60); g.lineTo(160 + i * 98, 380 - (i % 4) * 60); g.stroke(); } g.fillStyle = '#b8432f'; g.font = '900 90px Inter, sans-serif'; g.fillText('WEIMAR', 90, 120); }, 0.52, 0.366, -1.18, 1.62, wz - 0.004, 0.03, true);
  blatt((g) => { g.fillStyle = '#17303f'; g.fillRect(0, 0, 1024, 720); g.fillStyle = '#ffb648'; g.beginPath(); g.moveTo(512, 610); g.bezierCurveTo(470, 480, 220, 470, 190, 300); g.bezierCurveTo(260, 150, 420, 110, 500, 190); g.lineTo(512, 300); g.lineTo(524, 190); g.bezierCurveTo(604, 110, 764, 150, 834, 300); g.bezierCurveTo(804, 470, 554, 480, 512, 610); g.fill(); g.fillRect(506, 590, 12, 100); }, 0.4, 0.281, -1.22, 1.2, wz - 0.004, -0.05, true);
  // --- Flo ---
  const outfit = outfitVon(STAND_NEU); await heldVorbereiten(outfit);
  const flo = heldBauen(outfit, null); szene.add(flo.wurzel); flo.fein(true);
  const stift = netz(new Form().rolle(0.0045, 0.0045, 0.15, '#e0b13c', [0, 0.075, 0], [0, 0, 0], 8).rein(new THREE.ConeGeometry(0.0045, 0.018, 8), '#f0d9b0', [0, -0.008, 0], [Math.PI, 0, 0]).fertig(), stoff({ vertexColors: true }));
  // --- Rad an der Wand ---
  const u = uniBauen(); const rad = radBauen(modell('twenty'), lack('nacht'), u); szene.add(rad.wurzel);
  rad.stellen({ ...heldAmStart({ x: 0, y: 0, z: 0 }), rad: neuesRad() }, null, 0.016); rad.wurzel.position.set(1.72, 0.02, -0.35); rad.wurzel.rotation.set(0, 0.32, -0.13);
  szene.traverse((q) => { if (q instanceof THREE.Mesh) { q.receiveShadow = true; } });
  const nach = nachbearbeitungBauen(renderer, szene, kamera, () => {}, false, '__leapQualitaet', { staerke: 0.22, schwelle: 1.15, vignette: 0.42 });
  const h = heldAmStart({ x: 0, y: 0, z: 0 });
  const w: Zusatz = { traegt: false, aua: 0, salto: 0, rolle: 0, trick: null } as Zusatz;
  const weich = (a: number, b: number, t: number) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
  let breite = 0;
  let zuletzt = -1;
  G.__zimmer = (t, b, hh) => {
    if (breite !== b) { breite = b; renderer.setPixelRatio(1); kamera.aspect = b / hh; nach.groesse(b, hh); }
    const hoch = hh > b;
    // 0 bis 7,2 s: zeichnen. Danach schaut er auf, hat die Idee und lacht.
    const auf = weich(6.6, 7.4, t); const idee = weich(7.6, 8.1, t);
    const m = weich(0.2, 6.4, t); const n = Math.min(1, t / 6.4); haupt.t.image.getContext('2d') && skizze(n)((haupt.t.image as HTMLCanvasElement).getContext('2d')!); haupt.t.needsUpdate = true;
    const kritzel = (1 - auf); const hand = new THREE.Vector3(-0.03 - 0.1 * m + 0.022 * Math.sin(t * 9.1) * kritzel, 0.752 + auf * 0.05, 0.47 + 0.02 * Math.sin(t * 6.3) * kritzel);
    const sitz: Radsitz = { ort: new THREE.Vector3(0, 0, 0), dreh: new THREE.Quaternion(), huefte: new THREE.Vector3(0, 0.505, 0), griffe: [new THREE.Vector3(0.2, 0.75, 0.46), hand], pedale: [new THREE.Vector3(0.12, 0.03, 0.34), new THREE.Vector3(-0.12, 0.03, 0.26 + 0.03 * Math.sin(t * 5))], los: { hand: 0.55, fuss: 0 }, kipp: 0.03 * Math.sin(t * 0.8), kopf: [0.42 * (1 - auf) - 0.12 * auf + 0.03 * Math.sin(t * 1.7), 0.1 * Math.sin(t * 0.6) * kritzel - 0.16 * auf] };
    w.sitz = sitz; w.lacht = idee > 0.3;
    flo.stellen(h, w, zuletzt < 0 ? 0.3 : 1 / 24, t); zuletzt = t;
    flo.wurzel.updateMatrixWorld(true); { const r = new THREE.Vector3(); flo.haende(new THREE.Vector3(), r); stift.position.set(r.x + 0.012, 0.728 + auf * 0.05, r.z + 0.05); stift.rotation.set(-0.75, 0, -0.5); }
    spot.intensity = 1.5 + 0.35 * idee; schein.intensity = 0.55 + 0.35 * idee; schirm.material instanceof THREE.MeshStandardMaterial && (schirm.material.emissiveIntensity = 0.05 + 0.2 * idee);
    // Einstellung 1: von schräg hinten ins Zimmer, Einstellung 2: aufs Blatt, Einstellung 3: Gesicht
    stift.visible = true;
    if (t < 3.6) { const q = weich(-0.8, 4.4, t); kamera.fov = hoch ? 50 : 36; kamera.position.set(THREE.MathUtils.lerp(1.35, 1.02, q), THREE.MathUtils.lerp(1.72, 1.45, q), THREE.MathUtils.lerp(-1.95, -1.4, q)); kamera.lookAt(hoch ? 0.02 : 0.1, hoch ? 1.12 : 1.05, 0.7); }
    else if (t < 6.4) { const q = weich(3.4, 6.6, t); kamera.fov = hoch ? 47 : 27; kamera.position.set(0.36 - 0.12 * q, 1.32 - 0.05 * q, 0.02 + 0.08 * q); kamera.lookAt(0.05, 0.72, 0.56); }
    else { const q = weich(6.2, 9.6, t); kamera.fov = hoch ? 34 : 24; kamera.position.set(-0.6 + 0.16 * q, 1.27 + 0.02 * q, 1.2 - 0.03 * q); kamera.lookAt(0.03, hoch ? 1.03 : 1.06, 0.1); stift.visible = false; }
    kamera.updateProjectionMatrix();
    nach.rendern(1 / 24, { tempo: 0, turbo: 0 });
    return c.toDataURL('image/jpeg', 0.94);
  };
  document.title = 'bereit';
}
void bauen().catch((e: unknown) => { document.title = `KAPUTT ${String(e)}`; throw e; });
