import * as THREE from 'three';
import type { Bahn, Ort } from './bahnen';
import type { Sammler } from './bahn3d';
import type { OrtBild } from './orte';
import { MUEHLE_TIEF, SCHIEBER_DICK, TOR_BREITE, boden, dreherWinkel, muehlenWinkel, schieberMitte } from './physik';

/** Alles, was auf der Bahn steht und sich bewegt: Fahne, Sterne, Pilze, Schieber, Kreuze, Mühle, Rohre. */
export type Dinge3D = {
  gruppe: THREE.Group;
  /** `ballNah`: Abstand Ball–Loch. `genommen`: welche Sterne schon weg sind. */
  aktualisieren: (uhr: number, dt: number, ballNah: number, genommen: readonly boolean[]) => void;
  pilzStoss: (x: number, v: number) => void;
};

function streifenBild(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = a;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = b;
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(32, 0); g.lineTo(0, 32);
  g.moveTo(64, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.lineTo(0, 64);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function sternForm(r: number, tief: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const w = Math.PI / 2 + (i * Math.PI) / 5;
    const l = i % 2 ? r * 0.5 : r;
    if (i) s.lineTo(Math.cos(w) * l, Math.sin(w) * l);
    else s.moveTo(Math.cos(w) * l, Math.sin(w) * l);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: true, bevelSize: r * 0.14, bevelThickness: r * 0.14, bevelSegments: 3 }).translate(0, 0, -tief / 2) as THREE.ExtrudeGeometry;
}

export function dingeBauen(bahn: Bahn, ort: Ort, o: OrtBild, merke: Sammler, ruhig: boolean): Dinge3D {
  const gruppe = new THREE.Group();
  const h = (x: number, v: number) => boden(bahn, x, v).h;
  const stoff = (farbe: string, rauh = 0.5, glut = 0) => merke(new THREE.MeshStandardMaterial({ color: farbe, roughness: rauh, emissive: farbe, emissiveIntensity: glut }));
  const netz = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], in_: THREE.Object3D = gruppe) => {
    const n = new THREE.Mesh(merke(g), m);
    n.castShadow = n.receiveShadow = true;
    in_.add(n);
    return n;
  };
  const zug: ((u: number, dt: number) => void)[] = [];
  const weiss = stoff('#f5f3ee', 0.4);
  const streifen = merke(streifenBild(ort === 'strand' ? '#ffffff' : '#fff7f2', o.akzent));

  // --- Fahne ---
  const fahne = new THREE.Group();
  const [lx, lv] = bahn.loch;
  fahne.position.set(lx, h(lx, lv), -lv);
  netz(new THREE.CylinderGeometry(0.016, 0.016, 1.5, 10).translate(0, 0.6, 0), weiss, fahne);
  netz(new THREE.SphereGeometry(0.035, 12, 8).translate(0, 1.36, 0), stoff('#fbbf24', 0.25), fahne);
  const tuchGeo = new THREE.PlaneGeometry(0.56, 0.34, 14, 4).translate(0.29, 1.15, 0);
  const tuch = netz(tuchGeo, merke(new THREE.MeshStandardMaterial({ color: o.akzent, side: THREE.DoubleSide, roughness: 0.7, emissive: o.akzent, emissiveIntensity: o.glut * 0.5 })), fahne);
  const tp = tuch.geometry.getAttribute('position');
  const ursprung = Float32Array.from(tp.array);
  gruppe.add(fahne);
  let hoch = 0;

  // --- Sterne ---
  const gold = merke(new THREE.MeshStandardMaterial({ color: '#ffc21a', metalness: 0.75, roughness: 0.22, emissive: '#ff9d00', emissiveIntensity: 0.35 + o.glut * 0.5 }));
  const sterne = bahn.sterne.map(([x, v]) => {
    // Über einem Graben schwebt der Stern in der Flugbahn.
    const n = netz(sternForm(0.19, 0.06), gold);
    n.position.set(x, h(x, v) + 0.34, -v);
    return { n, y: h(x, v) + 0.34, weg: 0 };
  });

  // --- Pilze ---
  const pilze = (bahn.pilze ?? []).map(([x, v, r]) => {
    const g = new THREE.Group();
    g.position.set(x, h(x, v), -v);
    const nacht = ort === 'nacht';
    netz(new THREE.LatheGeometry([[0.62, 0], [0.5, 0.08], [0.42, 0.24], [0.4, 0.4]].map(([a, b]) => new THREE.Vector2(a! * r, b!)), 24), stoff('#f4e7cf', 0.7), g);
    const hut = stoff(nacht ? '#c46bff' : '#e23b32', 0.32, nacht ? 0.55 : 0);
    netz(new THREE.LatheGeometry([[0.38, 0.27], [0.98, 0.25], [1.08, 0.3], [1.02, 0.42], [0.78, 0.57], [0.42, 0.67], [0.001, 0.7]].map(([a, b]) => new THREE.Vector2(a! * r, b! * (0.7 + r))), 32), hut, g);
    const punkt = stoff(nacht ? '#e9ffff' : '#ffffff', 0.5, nacht ? 0.8 : 0);
    for (let i = 0; i < 7; i++) {
      const w = i * 2.4;
      const t = i === 0 ? 0 : 0.45 + (i % 2) * 0.28;
      const y = [0.7, 0.655, 0.655, 0.52][Math.min(3, i ? (i % 2 ? 3 : 1) : 0)]! * (0.7 + r);
      const p = netz(new THREE.SphereGeometry(r * 0.17, 12, 8).scale(1, 0.4, 1), punkt, g);
      p.position.set(Math.cos(w) * t * r, y - 0.012, Math.sin(w) * t * r);
      p.rotation.set(Math.sin(w) * t * 0.9, 0, -Math.cos(w) * t * 0.9);
    }
    if (nacht) {
      const l = new THREE.PointLight('#c46bff', 1.6, 2.4, 1.8);
      l.position.y = 0.2;
      g.add(l);
    }
    gruppe.add(g);
    return { g, x, v, stoss: 0 };
  });

  // --- Schieber ---
  for (const s of bahn.schieber ?? []) {
    const bild = merke(streifen.clone());
    bild.repeat.set(s.lang * 3, 0.6);
    const g = new THREE.Group();
    const m = merke(new THREE.MeshStandardMaterial({ map: bild, roughness: 0.35 }));
    netz(new THREE.CapsuleGeometry(SCHIEBER_DICK, s.lang, 8, 18).rotateZ(Math.PI / 2).translate(0, 0.15, 0), m, g);
    g.position.y = h(s.a[0], s.a[1]);
    gruppe.add(g);
    zug.push((u) => {
      const [x, v] = schieberMitte(s, u);
      g.position.x = x;
      g.position.z = -v;
    });
  }

  // --- Drehkreuze ---
  for (const d of bahn.dreher ?? []) {
    const g = new THREE.Group();
    g.position.set(d.x, h(d.x, d.v), -d.v);
    const bild = merke(streifen.clone());
    bild.repeat.set(3, 0.6);
    const m = merke(new THREE.MeshStandardMaterial({ map: bild, roughness: 0.35, emissive: '#ffffff', emissiveMap: bild, emissiveIntensity: o.glut * 0.3 }));
    for (let i = 0; i < d.arme; i++) {
      const arm = netz(new THREE.CapsuleGeometry(SCHIEBER_DICK, d.lang, 8, 18).rotateZ(Math.PI / 2).translate(d.lang / 2, 0.16, 0), m, g);
      arm.rotation.y = (i / d.arme) * Math.PI * 2;
    }
    gruppe.add(g);
    const turm = new THREE.Group();
    turm.position.copy(g.position);
    if (ort === 'strand') {
      // Leuchtturm: weiß-rot geringelt, oben die Laterne.
      for (let i = 0; i < 5; i++) netz(new THREE.CylinderGeometry(0.4 - i * 0.045, 0.445 - i * 0.045, 0.4, 28).translate(0, 0.2 + 0.24 + i * 0.4, 0), i % 2 ? stoff('#e23b32', 0.4) : weiss, turm);
      netz(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 28).translate(0, 2.47, 0), stoff('#2d3748', 0.4), turm);
      netz(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 20).translate(0, 2.64, 0), stoff('#fff2b0', 0.2, 1.2), turm);
      netz(new THREE.ConeGeometry(0.26, 0.26, 24).translate(0, 2.91, 0), stoff('#e23b32', 0.4), turm);
    } else {
      netz(new THREE.CylinderGeometry(0.2, 0.24, 0.42, 24).translate(0, 0.21, 0), stoff(o.bande, 0.4), turm);
      netz(new THREE.SphereGeometry(0.17, 24, 16).translate(0, 0.48, 0), stoff(o.akzent, 0.2, 0.3 + o.glut), turm);
    }
    gruppe.add(turm);
    zug.push((u) => (g.rotation.y = dreherWinkel(d, u)));
  }

  // --- Windmühle ---
  const m = bahn.muehle;
  if (m) {
    const g = new THREE.Group();
    g.position.set(m.x, h(m.x, m.v), -m.v);
    const nacht = ort === 'nacht';
    const wand = stoff(nacht ? '#3b2f6b' : '#f3e9d8', 0.8);
    const balken = stoff(nacht ? '#8d7be0' : '#8a5a33', 0.7, nacht ? 0.25 : 0);
    const halb = m.b / 2;
    const T = TOR_BREITE / 2;
    // Seitenmauern quer über die Bahn
    for (const s of [-1, 1]) {
      const b = halb - T;
      netz(new THREE.BoxGeometry(b, 0.62, MUEHLE_TIEF * 2).translate(s * (T + b / 2), 0.31, 0), wand, g);
      netz(new THREE.BoxGeometry(b + 0.04, 0.07, MUEHLE_TIEF * 2 + 0.08).translate(s * (T + b / 2), 0.65, 0), balken, g);
      netz(new THREE.BoxGeometry(0.07, 0.62, 0.05).translate(s * (T + 0.035), 0.31, MUEHLE_TIEF + 0.02), balken, g);
    }
    // Turm über dem Tor
    netz(new THREE.BoxGeometry(TOR_BREITE + 0.5, 0.12, MUEHLE_TIEF * 2 + 0.06).translate(0, 0.66, 0), balken, g);
    netz(new THREE.CylinderGeometry(0.4, 0.62, 1.0, 8).rotateY(Math.PI / 8).translate(0, 1.2, 0), wand, g);
    netz(new THREE.ConeGeometry(0.58, 0.62, 8).rotateY(Math.PI / 8).translate(0, 2.0, 0), stoff(nacht ? '#6d28d9' : '#c2412d', 0.6, nacht ? 0.2 : 0), g);
    const licht = stoff('#ffd977', 0.4, nacht ? 1.6 : 0.25);
    netz(new THREE.CircleGeometry(0.1, 20).translate(0, 0.98, 0.575), licht, g);
    const rad = new THREE.Group();
    rad.position.set(0, 1.42, MUEHLE_TIEF + 0.13);
    const segel = stoff(nacht ? '#d8c8ff' : '#fffaf0', 0.8, nacht ? 0.25 : 0);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group();
      f.rotation.z = (i * Math.PI) / 2;
      netz(new THREE.BoxGeometry(0.05, 1.32, 0.04).translate(0, -0.68, 0), balken, f);
      netz(new THREE.BoxGeometry(0.3, 0.86, 0.018).translate(0.13, -0.88, 0.02), segel, f);
      for (let q = 0; q < 4; q++) netz(new THREE.BoxGeometry(0.32, 0.022, 0.03).translate(0.13, -0.5 - q * 0.26, 0.026), balken, f);
      rad.add(f);
    }
    netz(new THREE.SphereGeometry(0.09, 16, 12), stoff('#fbbf24', 0.3), rad);
    g.add(rad);
    gruppe.add(g);
    // Flügel 0 zeigt nach unten: genau die Stellung, in der `torZu` sperrt.
    zug.push((u) => (rad.rotation.z = -muehlenWinkel(m, u)));
  }

  // --- Rohre: Ein- und Ausgang tragen dieselbe Farbe ---
  (bahn.rohre ?? []).forEach((r, i) => {
    const farbe = ['#f97316', '#2563eb', '#16a34a'][i % 3]!;
    const rohr = stoff(farbe, 0.28, o.glut * 0.4);
    const schwarz = stoff('#07090d', 1);
    const [x, v] = r.von;
    const g = new THREE.Group();
    g.position.set(x, h(x, v), -v);
    netz(new THREE.TorusGeometry(0.29, 0.07, 14, 40).rotateX(Math.PI / 2).translate(0, 0.02, 0), rohr, g);
    netz(new THREE.CircleGeometry(0.27, 32).rotateX(-Math.PI / 2).translate(0, 0.012, 0), schwarz, g);
    gruppe.add(g);
    const a = new THREE.Group();
    a.position.set(r.nach[0], h(r.nach[0], r.nach[1]) + 0.2, -r.nach[1]);
    a.rotation.y = r.richtung - Math.PI / 2;
    // Mündung hinter dem Ausgangspunkt, damit der Ball herausrollt.
    netz(new THREE.CylinderGeometry(0.25, 0.25, 0.42, 28, 1, true).rotateX(Math.PI / 2).translate(0, 0.02, 0.3), rohr, a);
    netz(new THREE.TorusGeometry(0.25, 0.06, 14, 36).translate(0, 0.02, 0.1), rohr, a);
    netz(new THREE.CircleGeometry(0.245, 28).rotateY(Math.PI).translate(0, 0.02, 0.3), schwarz, a);
    netz(new THREE.CircleGeometry(0.245, 28).translate(0, 0.02, 0.51), rohr, a);
    gruppe.add(a);
  });

  return {
    gruppe,
    aktualisieren: (u, dt, nah, genommen) => {
      zug.forEach((z) => z(u, dt));
      hoch += ((nah < 1.5 ? 1 : 0) - hoch) * Math.min(1, dt * 7);
      fahne.position.y = h(lx, lv) + hoch * 0.75;
      if (!ruhig) {
        for (let i = 0; i < tp.count; i++) {
          const x = ursprung[i * 3]!;
          tp.setZ(i, Math.sin(x * 9 - u * 6) * 0.07 * x * 2);
          tp.setY(i, ursprung[i * 3 + 1]! - x * x * 0.12);
        }
        tp.needsUpdate = true;
      }
      sterne.forEach((s, i) => {
        s.weg = genommen[i] ? Math.min(1, s.weg + dt * 3.2) : 0;
        s.n.visible = s.weg < 1;
        s.n.rotation.y = ruhig ? 0.4 : u * 1.8 + s.weg * 9;
        s.n.position.y = s.y + (ruhig ? 0 : Math.sin(u * 2.4 + i) * 0.035) + s.weg * 0.9;
        s.n.scale.setScalar(1 + s.weg * 0.5 - s.weg * s.weg * 1.4);
      });
      for (const p of pilze) {
        p.stoss = Math.max(0, p.stoss - dt * 2.6);
        const f = ruhig ? 0 : Math.sin(p.stoss * 16) * p.stoss * 0.3;
        p.g.scale.set(1 + f, 1 - f, 1 + f);
      }
    },
    pilzStoss: (x, v) => {
      for (const p of pilze) if (Math.hypot(p.x - x, p.v - v) < 0.05) p.stoss = 1;
    },
  };
}
