import * as THREE from 'three';
import { rng } from '../core/rng';
import type { Zone } from './welt';

/**
 * Alles, was das Viertel nach Ort aussehen lässt — ohne Einfluss aufs Spiel.
 *
 * **Fast alles sind Instanzen**: ein Zeichenaufruf je Sorte, egal ob zwanzig
 * oder zweihundert Blumen. Einzeln gezeichnet wären es mehrere hundert
 * Aufrufe, mit Schatten doppelt so viele, und das spürt ein altes iPad.
 *
 * Die Streuung kommt aus fester Saat: Derselbe Busch steht immer am selben Fleck.
 */

const toon = (farbe: number | string = 0xffffff) => new THREE.MeshToonMaterial({ color: farbe });

type Stelle = {
  x: number; y: number; z: number;
  sx?: number; sy?: number; sz?: number;
  dreh?: number;
  farbe?: number | string;
};

function streuen(geo: THREE.BufferGeometry, stoff: THREE.Material, stellen: readonly Stelle[]) {
  const netz = new THREE.InstancedMesh(geo, stoff, stellen.length);
  const o = new THREE.Object3D();
  const f = new THREE.Color();
  stellen.forEach((s, i) => {
    o.position.set(s.x, s.y, s.z);
    o.scale.set(s.sx ?? 1, s.sy ?? 1, s.sz ?? 1);
    o.rotation.y = s.dreh ?? 0;
    o.updateMatrix();
    netz.setMatrixAt(i, o.matrix);
    netz.setColorAt(i, f.set(s.farbe ?? 0xffffff));
  });
  netz.frustumCulled = false;
  return netz;
}

export function kulisseBauen(szene: THREE.Scene, zone: Zone) {
  const zufall = rng(4711);
  const z01 = () => zufall.zahl();
  const sichtblocker: THREE.Object3D[] = [];

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const kugel = new THREE.IcosahedronGeometry(1, 1);
  const klotz: Stelle[] = [];
  const box = (
    x: number, y: number, z: number, sx: number, sy: number, sz: number, farbe: number | string,
  ) => klotz.push({ x, y, z, sx, sy, sz, farbe });

  // --- Fahrbahn: Mittelstriche, Haltelinien, Zebrastreifen ---
  const WEISS = 0xf4f1e6;
  // Verlängerung der Straßen über die Zone hinaus: Eine Straße, die im Gras
  // endet, verrät sofort, dass dahinter nichts ist.
  const asphalt = 0x6b6f77;
  for (const s of [-1, 1]) {
    box(s * 43, 0.0, 0, 42, 0.04, 9, asphalt);
    box(0, 0.0, s * 43, 9, 0.04, 42, asphalt);
  }
  for (let d = 9.5; d < 60; d += 3) {
    for (const s of [-1, 1]) {
      box(s * d, 0.025, 0, 1.5, 0.02, 0.16, WEISS);
      box(0, 0.025, s * d, 0.16, 0.02, 1.5, WEISS);
    }
  }
  for (let q = -3.6; q <= 3.7; q += 1.2) {
    for (const s of [-1, 1]) {
      box(s * 6.3, 0.025, q, 1.9, 0.02, 0.55, WEISS);
      box(q, 0.025, s * 6.3, 0.55, 0.02, 1.9, WEISS);
    }
  }
  // Bordsteine. Unterbrochen an der Kreuzung, damit sie nicht quer darüberlaufen.
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      box(a * 27.6, 0.04, b * 4.6, 46, 0.12, 0.2, 0xe4e0d3);
      box(a * 4.6, 0.04, b * 27.6, 0.2, 0.12, 46, 0xe4e0d3);
    }
  }

  // --- Baustellen-Schranken an den Straßenenden: Sie erklären die Grenze ---
  const ende = zone.grenze + 0.5;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const q = -4 + i;
      const f = i % 2 === 0 ? 0xe8452f : WEISS;
      box(s * ende, 0.85, q, 0.14, 0.34, 1, f);
      box(q, 0.85, s * ende, 1, 0.34, 0.14, f);
    }
    for (const q of [-3.4, 0, 3.4]) {
      box(s * ende, 0.42, q, 0.16, 0.84, 0.16, 0x4a5060);
      box(q, 0.42, s * ende, 0.16, 0.84, 0.16, 0x4a5060);
    }
  }

  // --- Häuser: Sockel, Traufe, Tür, Fenster rundum, Schornstein ---
  /*
   * Fenster auf **allen** Seiten. Vorher hatten die Häuser nur zur Kreuzung hin
   * welche — die Kamera schaut aber immer nach Norden und sah bei den beiden
   * südlichen Häusern dadurch ausschließlich die kahle Rückwand.
   */
  const RAHMEN = 0xfff8e8;
  zone.haeuser.forEach((h, nr) => {
    const vz = h.z > 0 ? -1 : 1;
    box(h.x, 0.25, h.z, h.breite + 0.16, 0.5, h.tiefe + 0.16, 0x9a948a);
    box(h.x, h.hoehe, h.z, h.breite + 0.9, 0.22, h.tiefe + 1.5, RAHMEN);
    box(h.x + h.breite * 0.24, h.hoehe + 1.7, h.z - 0.6, 0.8, 1.8, 0.8, 0xa85a44);
    box(h.x + h.breite * 0.24, h.hoehe + 2.65, h.z - 0.6, 1, 0.18, 1, 0x6d5148);

    const fenster = (x: number, y: number, z: number, laengsX: boolean, aussen: number) => {
      const b = laengsX ? 1 : 0;
      const t = 1 - b;
      const dx = t * aussen;
      const dz = b * aussen;
      box(x, y, z, b * 1.5 + t * 0.14, 1.45, t * 1.5 + b * 0.14, RAHMEN);
      box(x + dx * 0.05, y, z + dz * 0.05, b * 1.2 + t * 0.1, 1.15, t * 1.2 + b * 0.1, 0x8fd0ee);
      // Schräger Lichtfleck oben links — macht aus einer blauen Fläche Glas.
      box(
        x + dx * 0.08 - b * 0.28, y + 0.25, z + dz * 0.08 - t * 0.28,
        b * 0.4 + t * 0.08, 0.42, t * 0.4 + b * 0.08, 0xd8f3ff,
      );
      box(x + dx * 0.1, y, z + dz * 0.1, b * 0.08 + t * 0.06, 1.15, t * 0.08 + b * 0.06, RAHMEN);
      box(x + dx * 0.16, y - 0.8, z + dz * 0.16, b * 1.7 + t * 0.4, 0.12, t * 1.7 + b * 0.4, RAHMEN);
      for (const s of [-1, 1]) {
        box(
          x + b * s * 0.98 + dx * 0.03, y, z + t * s * 0.98 + dz * 0.03,
          b * 0.4 + t * 0.1, 1.45, t * 0.4 + b * 0.1, h.dachfarbe,
        );
      }
    };
    for (let g = 0; g < h.geschosse; g++) {
      const y = 1.75 + g * 3;
      for (const s of [-1, 1]) {
        for (const seite of [-1, 1]) {
          fenster(h.x + s * h.breite * 0.3, y, h.z + (seite * h.tiefe) / 2, true, seite);
          fenster(h.x + (seite * h.breite) / 2, y, h.z + s * h.tiefe * 0.25, false, seite);
        }
      }
    }
    // Tür mit Rahmen, Vordach, Stufe und Knauf.
    const tz = h.z + (vz * h.tiefe) / 2;
    const tuer = [0x2f7f86, 0x9c3f4f, 0x3f6fa8, 0xc9762b][nr % 4]!;
    box(h.x, 1.25, tz, 1.5, 2.5, 0.16, RAHMEN);
    box(h.x, 1.2, tz + vz * 0.06, 1.15, 2.2, 0.14, tuer);
    box(h.x + 0.38, 1.15, tz + vz * 0.16, 0.1, 0.1, 0.1, 0xffd23c);
    box(h.x, 2.75, tz + vz * 0.45, 2.1, 0.16, 1, h.dachfarbe);
    box(h.x, 0.12, tz + vz * 0.55, 1.9, 0.24, 1.1, 0xc9c6bd);
  });

  // --- Zäune als Latten, Hecken als Büsche, Tonnen als Tonnen ---
  const buesche: Stelle[] = [];
  const blumen: Stelle[] = [];
  const GRUEN = [0x4f9e3f, 0x5fae48, 0x3f8a3a];
  const gruen = () => GRUEN[Math.floor(z01() * GRUEN.length)]!;
  for (const s of zone.sperren) {
    const laengs = s.breite >= s.tiefe;
    const laenge = laengs ? s.breite : s.tiefe;
    if (s.hoehe > 1.2) {
      for (const [seite, f] of [[-1, 0x3b7d53], [1, 0x3d5f8c]] as const) {
        const x = s.x + seite * 0.55;
        box(x, 0.6, s.z, 0.95, 1.08, s.tiefe * 0.85, f);
        box(x, 1.2, s.z, 1.05, 0.16, s.tiefe, 0x2c3345);
        box(x, 0.75, s.z + s.tiefe * 0.43, 0.5, 0.3, 0.04, WEISS);
      }
    } else if (laenge > 6) {
      for (let d = -laenge / 2 + 0.4; d < laenge / 2; d += 0.62) {
        const r = 0.55 + z01() * 0.12;
        buesche.push({
          x: s.x + (laengs ? d : 0), y: 0.55, z: s.z + (laengs ? 0 : d),
          sx: r, sy: r * 1.05, sz: r, dreh: z01() * 6, farbe: gruen(),
        });
      }
    } else {
      for (const y of [0.4, 0.8]) {
        box(s.x, y, s.z, laengs ? laenge : 0.08, 0.11, laengs ? 0.08 : laenge, 0xe8e2d4);
      }
      for (let d = -laenge / 2 + 0.12; d < laenge / 2; d += 0.38) {
        const x = s.x + (laengs ? d : 0);
        const z = s.z + (laengs ? 0 : d);
        box(x, 0.55, z, 0.22, 1.1, 0.12, 0xfffaf0);
      }
      // Blumenbeet auf der Hausseite.
      const zurWand = Math.sign(s.z);
      for (let d = -laenge / 2 + 0.2; d < laenge / 2; d += 0.3) {
        blumen.push({
          x: s.x + d, y: 0.26 + z01() * 0.1, z: s.z + zurWand * (0.35 + z01() * 0.4),
          sx: 0.13, sy: 0.13, sz: 0.13,
          farbe: [0xff6f91, 0xffd23c, 0xffffff, 0xb07cff][Math.floor(z01() * 4)]!,
        });
      }
    }
  }

  // --- Bäume: Stamm und fünf Laubballen statt zweier Kugeln übereinander ---
  const staemme: Stelle[] = [];
  const laub: Stelle[] = [];
  const baum = (x: number, z: number, g: number) => {
    staemme.push({ x, y: 1 * g, z, sx: g, sy: g, sz: g });
    for (const [dx, dy, dz, r] of [
      [0, 2.9, 0, 1.15], [0.65, 2.45, 0.25, 0.8], [-0.7, 2.5, 0.1, 0.82],
      [0.1, 2.4, 0.7, 0.75], [0.1, 3.6, -0.1, 0.75],
    ] as const) {
      laub.push({
        x: x + dx * g, y: dy * g, z: z + dz * g,
        sx: r * g, sy: r * g * 0.92, sz: r * g, dreh: z01() * 6, farbe: gruen(),
      });
    }
  };
  for (const b of zone.baeume) {
    baum(b.x, b.z, b.groesse);
    // Unsichtbarer Ersatzkörper für den Sichtstrahl — gegen alle Instanzen zu
    // prüfen kostete je Bild ein Vielfaches.
    const ball = new THREE.Mesh(kugel, new THREE.MeshBasicMaterial({ visible: false }));
    ball.position.set(b.x, 2.8 * b.groesse, b.z);
    ball.scale.setScalar(1.35 * b.groesse);
    ball.updateMatrixWorld();
    szene.add(ball);
    sichtblocker.push(ball);
  }

  // --- Nachbarschaft jenseits der Grenze ---
  /*
   * Unerreichbar, deshalb ohne Kollision. Im Süden erst ab z = 40: Die Kamera
   * steht bis zu zehn Meter südlich der Figur und führe sonst durch die Häuser.
   */
  const daecher: Stelle[] = [];
  const WAND = [0xf2c14e, 0x7fc7a4, 0xe58b6f, 0x9fb8dd, 0xe7a3c0, 0xbcd47f];
  const DACH = [0xb4453f, 0x3f6f88, 0x8a5a2b, 0x3d5a8a, 0x8c4667, 0x5a7d3a];
  const nachbar = (x: number, z: number) => {
    const i = Math.floor(z01() * WAND.length);
    const h = 3.4 + Math.floor(z01() * 3) * 2.9;
    const b = 7 + z01() * 2;
    box(x, h / 2, z, b, h, 7, WAND[i]!);
    daecher.push({ x, y: h + 1.2, z, sx: b * 0.78, sy: 2.4, sz: 6.2, farbe: DACH[i]! });
    for (let y = 1.6; y < h - 0.8; y += 2.9) {
      for (const s of [-1, 1]) {
        box(x + s * b * 0.26, y, z + 3.52, 1.5, 1.4, 0.1, RAHMEN);
        box(x + s * b * 0.26, y, z + 3.56, 1.2, 1.1, 0.1, 0x8fd0ee);
      }
    }
  };
  for (const x of [-42, -31.5, -21, -10.5, 10.5, 21, 31.5, 42]) {
    nachbar(x, -31 - z01() * 2);
    nachbar(x + 4, -45 - z01() * 3);
    if (Math.abs(x) > 5) nachbar(x, 41);
  }
  for (const z of [-19, -9.5, 10, 20]) {
    for (const s of [-1, 1]) nachbar(s * (31 + z01() * 2), z);
  }
  for (let i = 0; i < 34; i++) {
    const s = z01() < 0.5 ? -1 : 1;
    if (i % 2 === 0) baum(s * (6.5 + z01() * 38), -25 - z01() * 2, 0.9 + z01() * 0.4);
    else baum(s * (24.5 + z01() * 2), (z01() < 0.5 ? -1 : 1) * (7 + z01() * 14), 0.9 + z01() * 0.4);
  }

  // --- Gras und Blumen auf den Wiesen, nie auf Straße oder in Häusern ---
  const halme: Stelle[] = [];
  for (let i = 0; i < 520; i++) {
    const x = (z01() - 0.5) * 48;
    const z = (z01() - 0.5) * 48;
    if (Math.abs(x) < 6.2 || Math.abs(z) < 6.2) continue;
    if (zone.haeuser.some((h) => Math.abs(x - h.x) < h.breite / 2 + 0.3 && Math.abs(z - h.z) < h.tiefe / 2 + 0.3)) continue;
    if (i % 5 === 0) {
      blumen.push({
        x, y: 0.2, z, sx: 0.1, sy: 0.1, sz: 0.1,
        farbe: [0xffffff, 0xffd23c, 0xff8fb0][i % 3]!,
      });
    } else {
      const h = 0.7 + z01() * 0.6;
      halme.push({ x, y: 0.12 * h, z, sx: h, sy: h, sz: h, dreh: z01() * 6, farbe: gruen() });
    }
  }

  szene.add(
    streuen(wuerfel, toon(), klotz),
    streuen(kugel, toon(), buesche),
    streuen(new THREE.CylinderGeometry(0.17, 0.27, 2, 8), toon(0x7a5538), staemme),
    streuen(kugel, toon(), laub),
    streuen(new THREE.OctahedronGeometry(1, 1), toon(), blumen),
    streuen(new THREE.ConeGeometry(0.12, 0.28, 4), toon(), halme),
  );
  const dachGeo = new THREE.ConeGeometry(1, 1, 4);
  dachGeo.rotateY(Math.PI / 4);
  szene.add(streuen(dachGeo, toon(), daecher));

  /*
   * --- Hügel am Horizont ---
   * Flachgedrückte Kugeln, nach hinten immer blauer (Luftperspektive). Ohne
   * sie endete jede Straße in einem leeren hellen Streifen.
   */
  const huegel: Stelle[] = [];
  for (let i = 0; i < 26; i++) {
    const w = (i / 26) * Math.PI * 2;
    const fern = i % 2 === 0;
    const r = fern ? 150 : 118;
    huegel.push({
      x: Math.cos(w) * r, y: -4, z: Math.sin(w) * r,
      sx: 30 + z01() * 14, sy: (fern ? 26 : 15) + z01() * 8, sz: 30 + z01() * 10,
      farbe: fern ? 0x8fc3d6 : 0x86c27f,
    });
  }
  szene.add(
    streuen(new THREE.IcosahedronGeometry(1, 4), new THREE.MeshBasicMaterial({ fog: false }), huegel),
  );

  // --- Wolken: weiße Ballen, die langsam ziehen. Ohne Dunst, sonst schluckt er sie. ---
  const wolkenStoff = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
  const wolken = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const w = new THREE.Group();
    w.position.set(-105 + i * 30, 46 + z01() * 26, -135 - z01() * 20);
    for (let k = 0; k < 5; k++) {
      const ball = new THREE.Mesh(kugel, wolkenStoff);
      ball.position.set((k - 2) * 4, z01() * 1.6, 0);
      ball.scale.set(4.4, 2.4 + (2 - Math.abs(k - 2)) * 1.1, 2);
      w.add(ball);
    }
    wolken.add(w);
  }
  szene.add(wolken);

  const bewegen = (zeit: number) => {
    wolken.position.x = ((zeit * 0.5) % 60) - 30;
  };
  return { sichtblocker, bewegen };
}
