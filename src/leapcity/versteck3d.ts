import * as THREE from 'three';
import type { Held } from './bewegung';
import { GRUND } from './figuren3d';
import { Form } from './form3d';
import type { Auftritt } from './leben3d';
import { grund, strahl } from './stadt';
import { TARN_IDS, type Spielart, type TarnId, type Versteck } from './versteck';

/**
 * Das Bild zum Versteckspiel: alles, als was man sich verkleiden kann, die Kinder, die Sucher und wohin sie sehen. Keine Regeln.
 * Ein verkleidetes Kind sieht genauso aus wie die echten Büsche und Tonnen daneben. Nur Flo selbst hat Augen und Füße, damit man ihn wiederfindet.
 */
const [GRUEN, HELL, HOLZ, LEISTE, BLECH, DUNKEL, ROT, WEISS, TON, GIPS] = ['#2f5a24', '#47762f', '#8a6338', '#6b4a28', '#4d6a58', '#2a3330', '#b3421c', '#b9b6ad', '#8c5236', '#aaa79c'];
function form(id: TarnId): THREE.BufferGeometry {
  const f = new Form();
  const reihe = (n: number, tun: (a: number, i: number) => void) => { for (let i = 0; i < n; i++) tun((i / n) * Math.PI * 2, i); };
  switch (id) {
    case 'busch':
      f.kugel(0.52, GRUEN, [0, 0.55, 0], [1, 0.95, 1], [0, 0, 0], 18);
      reihe(9, (a, i) => f.kugel(0.24 + (i % 3) * 0.035, i % 2 ? HELL : GRUEN, [Math.cos(a) * 0.4, 0.34 + (i % 3) * 0.2, Math.sin(a) * 0.4], [1, 0.9, 1], [0, a, 0], 11));
      reihe(5, (a, i) => f.kugel(0.21, i % 2 ? GRUEN : HELL, [Math.cos(a) * 0.22, 0.98, Math.sin(a) * 0.22], [1, 0.8, 1], [0, 0, 0], 10));
      break;
    case 'kiste':
      f.kasten(0, 0.52, 0, 0.92, 0.96, 0.92, HOLZ);
      for (const y of [0.09, 0.95]) for (const s of [-1, 1]) f.kasten(0, y, s * 0.47, 1, 0.13, 0.05, LEISTE).kasten(s * 0.47, y, 0, 0.05, 0.13, 1, LEISTE);
      for (const x of [-1, 1]) for (const z of [-1, 1]) f.kasten(x * 0.46, 0.52, z * 0.46, 0.1, 1.02, 0.1, LEISTE);
      for (const s of [-1, 1]) f.rein(new THREE.BoxGeometry(0.1, 1.12, 0.04), LEISTE, [0, 0.52, s * 0.475], [0, 0, 0.78]);
      break;
    case 'tonne':
      f.rolle(0.4, 0.34, 1, BLECH, [0, 0.52, 0], [0, 0, 0], 24).rolle(0.45, 0.45, 0.07, DUNKEL, [0, 1.04, 0], [0, 0, 0], 24).kugel(0.42, BLECH, [0, 1.06, 0], [1, 0.34, 1], [0, 0, 0], 22).rolle(0.05, 0.05, 0.2, DUNKEL, [0, 1.23, 0], [0, 0, Math.PI / 2], 8);
      for (const y of [0.3, 0.72]) f.rolle(0.41, 0.4, 0.05, DUNKEL, [0, y, 0], [0, 0, 0], 24);
      break;
    case 'fass':
      f.rein(new THREE.LatheGeometry([[0.001, 0], [0.33, 0], [0.4, 0.26], [0.43, 0.54], [0.4, 0.82], [0.33, 1.08], [0.3, 1.08], [0.3, 1.03], [0.001, 1.03]].map(([x, y]) => new THREE.Vector2(x, y)), 22), HOLZ);
      for (const [y, r] of [[0.13, 0.382], [0.36, 0.424], [0.72, 0.424], [0.95, 0.382]] as const) f.rolle(r, r, 0.055, '#4a4d50', [0, y, 0], [0, 0, 0], 22);
      break;
    case 'kegel':
      f.kasten(0, 0.035, 0, 0.8, 0.07, 0.8, DUNKEL).rolle(0.07, 0.3, 1.05, ROT, [0, 0.58, 0], [0, 0, 0], 22).rolle(0.165, 0.215, 0.2, WEISS, [0, 0.56, 0], [0, 0, 0], 22).rolle(0.105, 0.145, 0.15, WEISS, [0, 0.86, 0], [0, 0, 0], 22);
      break;
    case 'kuebel':
      f.rolle(0.46, 0.33, 0.56, TON, [0, 0.28, 0], [0, 0, 0], 22).rolle(0.5, 0.5, 0.09, TON, [0, 0.55, 0], [0, 0, 0], 22).kugel(0.44, GRUEN, [0, 0.72, 0], [1, 0.75, 1], [0, 0, 0], 16);
      reihe(11, (a, i) => { const r = i % 2 ? 0.4 : 0.24; const [x, y, z] = [Math.cos(a) * r, i % 2 ? 0.86 : 1.02, Math.sin(a) * r]; f.kugel(0.085, ['#b8324a', '#c78a1c', '#8a4aa8'][i % 3]!, [x, y, z], [1, 0.7, 1], [0, 0, 0], 9).kugel(0.035, '#c9a92e', [x, y + 0.055, z], [1, 1, 1], [0, 0, 0], 6); });
      break;
    case 'schnee':
      f.kugel(0.45, WEISS, [0, 0.4, 0], [1, 0.92, 1], [0, 0, 0], 22).kugel(0.32, WEISS, [0, 0.96, 0], [1, 0.95, 1], [0, 0, 0], 20).kugel(0.23, WEISS, [0, 1.38, 0], [1, 1, 1], [0, 0, 0], 20);
      f.rein(new THREE.ConeGeometry(0.045, 0.24, 9), '#b85a14', [0, 1.37, 0.32], [Math.PI / 2, 0, 0]).rolle(0.28, 0.28, 0.035, DUNKEL, [0, 1.56, 0], [0, 0, 0], 18).rolle(0.17, 0.18, 0.26, DUNKEL, [0, 1.7, 0], [0, 0, 0], 18).rolle(0.24, 0.27, 0.1, ROT, [0, 1.19, 0], [0, 0, 0], 18);
      for (const y of [0.85, 1, 1.12]) f.kugel(0.028, DUNKEL, [0, y, 0.31 - Math.abs(y - 0.98) * 0.12], [1, 1, 0.6], [0, 0, 0], 7);
      for (const s of [-1, 1]) f.kugel(0.03, DUNKEL, [s * 0.085, 1.44, 0.205], [1, 1, 0.6], [0, 0, 0], 7).rolle(0.018, 0.024, 0.5, LEISTE, [s * 0.5, 1.1, 0], [0, 0, -s * 1.05], 6);
      break;
    default: // Goethe: eine Büste auf ihrer Säule, wie im Museumsladen.
      f.kasten(0, 0.05, 0, 0.62, 0.1, 0.62, GIPS).rolle(0.23, 0.25, 0.6, GIPS, [0, 0.4, 0], [0, 0, 0], 20).kasten(0, 0.73, 0, 0.56, 0.08, 0.56, GIPS);
      // Breite Schultern im Mantel, unten rund abgeschnitten, hoher Kragen, das Haar zurückgekämmt.
      f.kugel(0.29, GIPS, [0, 0.93, 0], [1.12, 0.6, 0.66], [0, 0, 0], 20).kugel(0.2, GIPS, [0, 0.83, 0.02], [1.05, 0.7, 0.8], [0, 0, 0], 16);
      for (const s of [-1, 1]) f.kasten(s * 0.075, 1.02, 0.15, 0.1, 0.24, 0.05, GIPS, s * 0.35).kugel(0.1, GIPS, [s * 0.24, 0.98, 0], [1, 0.85, 1], [0, 0, 0], 12);
      f.rolle(0.105, 0.14, 0.15, GIPS, [0, 1.13, 0], [0, 0, 0], 16).kugel(0.15, GIPS, [0, 1.35, 0.03], [0.86, 1.22, 0.98], [0, 0, 0], 22).kugel(0.09, GIPS, [0, 1.225, 0.075], [0.95, 0.7, 0.9], [0, 0, 0], 12);
      f.rein(new THREE.ConeGeometry(0.036, 0.13, 8), GIPS, [0, 1.35, 0.185], [0.25, 0, 0]).kugel(0.05, GIPS, [0, 1.262, 0.158], [1, 0.35, 0.5], [0, 0, 0], 8);
      for (const s of [-1, 1]) f.kugel(0.045, GIPS, [s * 0.055, 1.415, 0.142], [1.1, 0.35, 0.5], [0, 0, 0], 8).kugel(0.022, '#7d7a70', [s * 0.055, 1.378, 0.148], [1.2, 0.9, 0.5], [0, 0, 0], 8);
      f.kugel(0.155, GIPS, [0, 1.43, -0.035], [0.95, 0.85, 1], [0, 0, 0], 18);
      for (const [x, y, z, r] of [[0.118, 1.4, 0.0, 0.055], [0.122, 1.31, -0.03, 0.055], [0.1, 1.23, -0.07, 0.055], [0.06, 1.53, 0.05, 0.055], [0.09, 1.49, -0.08, 0.06], [0.04, 1.2, -0.11, 0.06]] as const) for (const s of [-1, 1]) f.kugel(r, GIPS, [s * x, y, z], [0.75, 1.1, 1], [0, 0, 0], 10);
  }
  return f.fertig();
}
/** Wo bei Flo die Augen herausschauen: Höhe und wie weit vorn. */
const AUGEN: Record<TarnId, readonly [number, number]> = { busch: [0.74, 0.53], kiste: [0.7, 0.49], tonne: [0.86, 0.4], fass: [0.8, 0.41], kegel: [0.71, 0.19], kuebel: [0.76, 0.42], schnee: [1.02, 0.31], goethe: [0.42, 0.24] };
const [STRAHLEN, RINGE, SUCHER] = [15, 4, 4];

export function versteckBauen(szene: THREE.Scene) {
  const stoff = GRUND(0.78); stoff.envMapIntensity = 0.5;
  let netze: Record<TarnId, THREE.InstancedMesh> | null = null;
  // Erst beim ersten Spiel gebaut: Wer nie Verstecken spielt, soll dafür keinen Speicher hergeben.
  const holen = () => (netze ??= Object.fromEntries(TARN_IDS.map((id) => { const n = new THREE.InstancedMesh(form(id), stoff, 26); n.frustumCulled = false; n.castShadow = n.receiveShadow = true; n.count = 0; szene.add(n); return [id, n]; })) as unknown as Record<TarnId, THREE.InstancedMesh>);
  const flo = new THREE.Group(); const augen = new THREE.Group();
  { const f = new Form(); for (const s of [-1, 1]) f.kugel(0.075, '#c9c7c0', [s * 0.095, 0, 0], [1, 1.2, 0.6], [0, 0, 0], 14).kugel(0.036, '#14181c', [s * 0.09, -0.005, 0.036], [1, 1.2, 0.6], [0, 0, 0], 10); augen.add(new THREE.Mesh(f.fertig(), GRUND(0.35))); }
  const fuesse = [-1, 1].map((s) => { const n = new THREE.Mesh(new Form().kugel(0.11, WEISS, [0, 0.055, 0.05], [0.8, 0.6, 1.5], [0, 0, 0], 12).kugel(0.112, ROT, [0, 0.03, 0.05], [0.82, 0.3, 1.52], [0, 0, 0], 12).fertig(), stoff); n.position.x = s * 0.17; flo.add(n); return n; });
  flo.add(augen); flo.visible = false; szene.add(flo);

  // Was ein Sucher sieht, liegt als heller Fächer am Boden und endet an der Hauswand. Verloren geht er nach außen hin.
  const kegel = Array.from({ length: SUCHER }, () => {
    const geo = new THREE.BufferGeometry(); const n = (STRAHLEN + 1) * (RINGE + 1); const farbe = new Float32Array(n * 4).fill(1); const idx: number[] = [];
    for (let i = 0; i <= STRAHLEN; i++) for (let j = 0; j <= RINGE; j++) { const k = i * (RINGE + 1) + j; farbe[k * 4 + 3] = 0.34 * (1 - j / RINGE) + 0.05; if (i < STRAHLEN && j < RINGE) idx.push(k, k + 1, k + RINGE + 1, k + 1, k + RINGE + 2, k + RINGE + 1); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(farbe, 4)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, vertexColors: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 3; szene.add(m); return m;
  });
  const ruf = Array.from({ length: SUCHER }, () => { const n = new THREE.Mesh(new Form().rolle(0.09, 0.05, 0.36, '#c8321c', [0, 0.3, 0], [0, 0, 0], 12).kugel(0.07, '#c8321c', [0, 0, 0], [1, 1, 1], [0, 0, 0], 12).fertig(), GRUND(0.5)); n.visible = false; szene.add(n); return n; });
  const obj = new THREE.Object3D();
  return {
    /** Stellt alles auf und nennt die Leute dazu. */
    stellen(v: Versteck | null, s: Spielart | null, h: Held, uhr: number): Auftritt[] {
      flo.visible = false;
      for (const n of [...kegel, ...ruf]) n.visible = false;
      if (!v || !s) { if (netze) for (const n of Object.values(netze)) { n.count = 0; n.visible = false; } return []; }
      const alle = holen(); for (const n of Object.values(alle)) { n.count = 0; n.visible = true; }
      const setze = (id: TarnId, x: number, y: number, z: number, blick: number, wackelt: number, hoch = 0) => { const n = alle[id]; if (n.count >= 26) return; const w = Math.min(1, wackelt * 2.5); obj.position.set(x, y + hoch, z); obj.rotation.set(0, Math.PI / 2 - blick, Math.sin(uhr * 24) * 0.13 * w); obj.scale.set(1 + Math.sin(uhr * 17) * 0.03 * w, 1, 1); obj.updateMatrix(); n.setMatrixAt(n.count++, obj.matrix); };
      for (const k of v.attrappen) setze(k.tarnung, k.x, k.y, k.z, k.blick, k.wackelt);
      for (const k of v.kinder) if (k.tarnung) setze(k.tarnung, k.x, k.y, k.z, k.blick, k.wackelt);
      if (v.tarnung) {
        const t = Math.hypot(h.vx, h.vz); const geht = Math.min(1, t / 3); const hoch = 0.07 + Math.abs(Math.sin(uhr * 9)) * 0.1 * geht;
        setze(v.tarnung, h.x, h.y, h.z, h.blick, 0, geht > 0.1 ? hoch : 0.02);
        flo.visible = true; flo.position.set(h.x, h.y, h.z); flo.rotation.y = Math.PI / 2 - h.blick;
        const [y, z] = AUGEN[v.tarnung]; augen.position.set(0, y + (geht > 0.1 ? hoch : 0), z); augen.scale.y = uhr % 3.4 < 0.12 ? 0.15 : 1;
        fuesse.forEach((n, i) => { n.position.z = (geht > 0.1 ? Math.sin(uhr * 9 + i * Math.PI) * 0.2 * geht : 0.06) + z * 0.6; });
      }
      for (const n of Object.values(alle)) n.instanceMatrix.needsUpdate = true;

      v.sucher.forEach((k, i) => {
        const m = kegel[i]; if (!m || s.art !== 'verstecken' || v.phase !== 'laeuft') return;
        m.visible = true; (m.material as THREE.MeshBasicMaterial).color.set(k.sieht ? '#ff3d1f' : '#ffd23f');
        const p = m.geometry.attributes['position'] as THREE.BufferAttribute;
        for (let a = 0; a <= STRAHLEN; a++) { const w = k.blick + (a / STRAHLEN - 0.5) * 1.24; const [c, n] = [Math.cos(w), Math.sin(w)]; const weit = strahl(k.x, k.y + 1.2, k.z, c, 0, n, s.sicht)?.weit ?? s.sicht; for (let j = 0; j <= RINGE; j++) { const d = 0.5 + (weit - 0.5) * (j / RINGE); const [x, z] = [k.x + c * d, k.z + n * d]; p.setXYZ(a * (RINGE + 1) + j, x, grund(x, z) + 0.09, z); } }
        p.needsUpdate = true;
        if (k.sieht) { const n = ruf[i]!; n.visible = true; n.position.set(k.x, k.y + 1.95 + Math.sin(uhr * 7) * 0.04, k.z); }
      });

      const wer = (nr: number) => (nr % 2 ? 'maedchen' : 'junge');
      const kinder = v.kinder.filter((k) => !k.tarnung).map((k): Auftritt => { const q = { id: wer(k.nr), nr: k.nr, redet: false, ort: { x: k.x, y: k.y, z: k.z }, blick: k.blick }; return k.gefunden ? { ...q, blick: Math.atan2(h.z - k.z, h.x - k.x), ablauf: 'jubelt' } : k.rennt ? { ...q, ablauf: 'rennt', bild: uhr * 46 + k.nr * 7 } : { ...q, ablauf: 'kauert' }; });
      const sucher = v.sucher.map((k): Auftritt => { const q = { id: wer(k.nr + 1), nr: k.nr + 3, redet: false, ort: { x: k.x, y: k.y, z: k.z }, blick: k.blick }; const t = s.art === 'verstecken' ? s.tempo : 2; return k.geht ? (t > 2.6 ? { ...q, ablauf: 'rennt', bild: uhr * t * 8 + k.nr * 7 } : { ...q, ablauf: 'gehtFlott', tempo: t / 1.4 }) : { ...q, ablauf: v.phase === 'zaehlen' ? 'steht' : 'schaut' }; });
      return [...kinder, ...sucher];
    },
  };
}
