import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bodenHoehe, lueckeEnde, lueckeKante } from './logik';
import type { Gelaende } from './logik';
import { mischen } from './farben';
import { SPUR, Z_HINTEN, landHoehe, wellig } from './gelaende3d';
import { streu } from './umgebung';
import type { Palette } from './umgebung';

/**
 * Was hinter und neben der Strecke steht: Hügel, Wald, Berge, Gras, Büsche, Felsen.
 *
 * In der 2-D-Fassung hatte Ronni Berge und Bäume abgelehnt — flache Kulissen, die an der Strecke
 * vorbeirutschten. Hier steht alles **an seinem Ort im Raum**: Nahes zieht schnell vorbei, der Wald langsam, die
 * Berge praktisch gar nicht. Alles sind Instanzen in Stücken, was nicht im Bild ist, wird nicht gezeichnet.
 */
const FERN = -175;
const STUECK = 60;

export type Landschaft3D = { gruppe: THREE.Group; aktualisieren: (kameraX: number, uhr: number) => void; freigeben: () => void };

/** Einheitliche Attribute, damit sich Teile verschmelzen lassen. `mal` färbt je Eckpunkt. */
export function farbig(geo: THREE.BufferGeometry, mal: (x: number, y: number, z: number, i: number) => THREE.Color): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.getAttribute('position');
  const f = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) mal(pos.getX(i), pos.getY(i), pos.getZ(i), i).toArray(f, i * 3);
  const neu = new THREE.BufferGeometry();
  neu.setAttribute('position', pos);
  neu.setAttribute('normal', g.getAttribute('normal'));
  neu.setAttribute('color', new THREE.BufferAttribute(f, 3));
  // Alles Undurchsichtige liest die volle Fläche unten im Laubbild.
  neu.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2).fill(0.1), 2));
  return neu;
}

/**
 * Das Laubbild: links oben ein Büschel Blätter, rechts oben ein Fichtenzweig, unten eine volle Fläche für Stämme.
 * Nur Helligkeit und Umriss — die Farbe bekommt jeder Baum für sich.
 */
export function laubBild(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, 1024, 1024);
  x.fillStyle = '#e6e6e6';
  x.fillRect(0, 700, 1024, 324);
  const grau = (h: number) => `rgb(${h * 255},${h * 255},${h * 245})`;
  // Blätter
  for (let i = 0; i < 74; i++) {
    const w = streu(i, 1) * 6.28;
    const r = Math.sqrt(streu(i, 2)) * 205;
    x.save();
    x.translate(256 + Math.cos(w) * r, 256 + Math.sin(w) * r);
    x.rotate(w + (streu(i, 3) - 0.5) * 2.4);
    const g = 34 + streu(i, 4) * 26;
    const hell = 0.5 + streu(i, 5) * 0.5;
    x.fillStyle = grau(hell);
    x.beginPath();
    x.moveTo(-g * 0.9, 0);
    x.bezierCurveTo(-g * 0.4, -g * 0.62, g * 0.5, -g * 0.5, g, 0);
    x.bezierCurveTo(g * 0.5, g * 0.5, -g * 0.4, g * 0.62, -g * 0.9, 0);
    x.fill();
    x.strokeStyle = grau(hell * 0.72);
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(-g, 0);
    x.lineTo(g * 0.85, 0);
    x.stroke();
    x.restore();
  }
  // Fichtenzweig: wächst von unten (y = 660) nach oben (y = 20)
  x.lineCap = 'round';
  const nadeln = (x0: number, y0: number, x1: number, y1: number, l: number, n: number, saat: number) => {
    x.strokeStyle = grau(0.42);
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(x0, y0);
    x.lineTo(x1, y1);
    x.stroke();
    const ri = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      for (const s of [1, -1]) {
        const a = ri + s * (0.85 - t * 0.3 + (streu(i, saat + s) - 0.5) * 0.3);
        const g = l * (0.8 + streu(i, saat + 7) * 0.4) * (1 - t * 0.35);
        const px = x0 + (x1 - x0) * t;
        const py = y0 + (y1 - y0) * t;
        x.strokeStyle = grau(0.5 + t * 0.35 + streu(i, saat + 9 + s) * 0.2);
        x.lineWidth = 4.5;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px + Math.cos(a) * g, py + Math.sin(a) * g);
        x.stroke();
      }
    }
  };
  nadeln(768, 668, 768, 60, 34, 60, 40);
  for (let i = 0; i < 11; i++) {
    const t = i / 11;
    for (const s of [1, -1]) {
      const y = 640 - t * 520 - (s > 0 ? 18 : 0);
      const l = 215 * (1 - t) ** 0.8 * (0.85 + streu(i, 50 + s) * 0.25) + 26;
      nadeln(768, y, 768 + s * l * 0.86, y - l * 0.52, 30, Math.round(8 + l / 7), 60 + i * 3 + s);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

type Roh = { pos: number[]; nor: number[]; far: number[]; uv: number[] };
const roh = (): Roh => ({ pos: [], nor: [], far: [], uv: [] });
const alsGeo = (r: Roh): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(r.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(r.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(r.far, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(r.uv, 2));
  return g;
};

/** Fichte: Kränze aus hängenden Zweigen um einen dunklen Kern. `fein` für die nahen. */
export function fichte(fein: boolean, saat: number): THREE.BufferGeometry {
  const o = roh();
  const KR = fein ? 24 : 12;
  const ZA = fein ? 9 : 6;
  for (let k = 0; k < KR; k++) {
    // Zur Spitze hin rücken die Kränze zusammen: Dort sind die Zweige kurz, sonst sähe man den nackten Stamm.
    const t = 1 - (1 - k / (KR - 1)) ** 1.45;
    const y = 1.1 + t * 7.0;
    const r = (1 - t) ** 0.82 * 2.0 + 0.36;
    for (let i = 0; i < ZA; i++) {
      const w = (i / ZA) * Math.PI * 2 + k * 2.4 + saat + streu(k * 13 + i, saat) * 0.4;
      const lang = r * (0.8 + 0.4 * streu(k * 31 + i, saat));
      const breit = lang * (fein ? 0.5 : 0.66) + t * 0.12;
      const c = Math.cos(w);
      const s = Math.sin(w);
      const steil = 0.3 - 0.75 * (1 - t);
      const punkt = (u: number, q: number) => {
        // Der Zweig steigt erst und hängt zur Spitze hin durch; die Ränder hängen tiefer als die Mitte.
        const h = u * lang * steil * 0.4 - u * u * lang * (0.42 + t * 0.9) - Math.abs(q) * breit * 0.42;
        return [c * u * lang - s * q * breit, y + 0.2 + h, s * u * lang + c * q * breit];
      };
      const N = fein ? 2 : 1;
      for (let a = 0; a < N; a++) {
        const u0 = a / N;
        const u1 = (a + 1) / N;
        for (const [u, q] of [[u0, -1], [u0, 1], [u1, 1], [u0, -1], [u1, 1], [u1, -1]] as const) {
          o.pos.push(...punkt(u, q));
          const n = new THREE.Vector3(c * 0.8, 0.55, s * 0.8).normalize();
          o.nor.push(n.x, n.y, n.z);
          const hell = 0.38 + u * 0.72 + t * 0.12;
          o.far.push(hell, hell, hell * 0.95);
          o.uv.push(0.75 + q * 0.245, 0.355 + u * 0.625);
        }
      }
    }
  }
  const kern = farbig(new THREE.ConeGeometry(fein ? 0.4 : 0.85, 6.9, 7, 1, true).translate(0, 4.7, 0), () => new THREE.Color(0.34, 0.37, 0.34));
  // Der Kern gehört zum Nadelkleid und nimmt dessen Farbe an: volle Fläche, aber oberhalb der Rindengrenze gelesen.
  kern.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(kern.getAttribute('position').count * 2).fill(0.31), 2));
  const stamm = farbig(new THREE.CylinderGeometry(0.09, 0.19, 3, 7).translate(0, 1.0, 0), () => new THREE.Color(1, 0.94, 0.9));
  return mergeGeometries([alsGeo(o), kern, stamm])!;
}

/** Laubbaum oder Busch: eine Krone aus Blattbüscheln, von innen dunkel, außen hell. */
export function laub(bueschel: number, hoch: number, breit: number, stammHoehe: number, gross: number, saat: number): THREE.BufferGeometry {
  const r0 = roh();
  const ballen = Array.from({ length: stammHoehe > 0 ? 9 : 4 }, (_, i) => ({
    x: (streu(i, saat) - 0.5) * breit * 1.05, y: stammHoehe + hoch * (0.2 + 0.62 * streu(i, saat + 1)), z: (streu(i, saat + 2) - 0.5) * breit * 1.05, r: breit * (0.24 + 0.17 * streu(i, saat + 3)),
  }));
  const m = new THREE.Vector3(0, stammHoehe + hoch * 0.36, 0);
  const o = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < bueschel; i++) {
    const b = ballen[i % ballen.length]!;
    const w = streu(i, saat + 5) * Math.PI * 2;
    const c = streu(i, saat + 6) * 1.8 - 0.8;
    const s = Math.sqrt(Math.max(0, 1 - c * c));
    const tief = streu(i, saat + 7);
    const r = b.r * (0.62 + 0.45 * tief);
    o.set(Math.cos(w) * s, c, Math.sin(w) * s);
    const p = new THREE.Vector3(b.x + o.x * r, b.y + o.y * r * 0.85, b.z + o.z * r);
    // Die Büschel stehen nicht flach auf der Kugel, sondern verkippt: Sonst sähe man lauter Schuppen.
    const q = o.clone().add(new THREE.Vector3(streu(i, 21) - 0.5, streu(i, 22) - 0.5, streu(i, 23) - 0.5).multiplyScalar(1.5)).normalize();
    u.set(streu(i, 11) - 0.5, streu(i, 12) - 0.5, streu(i, 13) - 0.5).cross(q).normalize().multiplyScalar(gross * (0.8 + streu(i, 14) * 0.5));
    v.copy(u).cross(q).normalize().multiplyScalar(u.length());
    // Die Normalen zeigen von der Kronenmitte weg: So wird die Krone rund beleuchtet, nicht Blatt für Blatt.
    const n = p.clone().sub(m).normalize().add(o.multiplyScalar(0.7)).normalize();
    const hell = Math.max(0.28, Math.min(1.2, (0.42 + ((p.y - stammHoehe) / hoch) * 0.5) * (0.55 + tief * 0.55) + (streu(i, 15) - 0.5) * 0.18));
    for (const [a, k] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) {
      r0.pos.push(p.x + u.x * a + v.x * k, p.y + u.y * a + v.y * k, p.z + u.z * a + v.z * k);
      r0.nor.push(n.x, n.y, n.z);
      r0.far.push(hell, hell, hell * 0.94);
      r0.uv.push(0.25 + a * 0.245, 0.75 + k * 0.245);
    }
  }
  if (stammHoehe <= 0) return alsGeo(r0);
  const braun = () => new THREE.Color(1, 1, 1);
  const teile = [alsGeo(r0), farbig(new THREE.CylinderGeometry(breit * 0.03, breit * 0.06, stammHoehe + hoch * 0.45, 8).translate(0, (stammHoehe + hoch * 0.45) / 2 - 0.2, 0), braun)];
  for (let i = 0; i < 4; i++) {
    const b = ballen[i]!;
    const von = new THREE.Vector3(0, stammHoehe * 0.95, 0);
    const nach = new THREE.Vector3(b.x, b.y, b.z);
    const ast = new THREE.CylinderGeometry(breit * 0.01, breit * 0.026, von.distanceTo(nach), 6);
    ast.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nach.clone().sub(von).normalize())).translate((von.x + nach.x) / 2, (von.y + nach.y) / 2, (von.z + nach.z) / 2);
    teile.push(farbig(ast, braun));
  }
  return mergeGeometries(teile)!;
}

/**
 * Blätter und Halme sind von beiden Seiten gleich hell. Ohne das kehrt three.js die Normale auf der Rückseite um,
 * und die halbe Krone läge im Schatten ihrer selbst.
 */
export const beidseitig = (fragment: string) =>
  fragment.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));

export function landschaftBauen(g: Gelaende, p: Palette, biom: number, boden: THREE.Material, dunst: THREE.Color, ruhig: boolean): Landschaft3D {
  const gruppe = new THREE.Group();
  const weg: { dispose: () => void }[] = [];
  const merke = <T extends { dispose: () => void }>(x: T): T => {
    weg.push(x);
    return x;
  };
  const nah = landHoehe(g);
  const ohne: Gelaende = { ...g, kicker: [], luecken: [] };
  const nahOhne = landHoehe(ohne);
  const von = -90;
  const bis = g.laenge + 130;

  /** Höhe hinter der Strecke: schließt an deren Hinterkante an und steigt zu Hügeln an. */
  const fern = (x: number, z: number) => {
    const t = Math.min(1, (Z_HINTEN - z) / 70);
    const rand = bodenHoehe(ohne, Math.max(-40, Math.min(g.laenge + 40, x))) + 1.12;
    return rand - 0.15 + t * 4 + wellig(x * 0.021 + 3, z * 0.024) * 11 * t + wellig(x * 0.06, z * 0.06 + 8) * 2.6 * t;
  };
  const hoehe = (x: number, z: number) => (z >= Z_HINTEN ? nah(x, z) : fern(x, z));
  const inSchlucht = (x: number, rand: number) => g.luecken.some((l) => x > lueckeKante(l) - rand && x < lueckeEnde(l) + rand);

  // ==================== Hügel ====================
  const wiese = p.gras.map((s) => new THREE.Color(s));
  const waldboden = new THREE.Color(mischen(p.gras[2], p.boden.tief, 0.35));
  {
    const zs = [Z_HINTEN + 0.4, -24, -29, -35, -42, -50, -60, -72, -87, -105, -128, -150, FERN];
    for (let x0 = von; x0 < bis; x0 += STUECK) {
      const pos: number[] = [];
      const far: number[] = [];
      const uv: number[] = [];
      const mi: number[] = [];
      const idx: number[] = [];
      const N = 15;
      const c = new THREE.Color();
      for (let i = 0; i <= N; i++) {
        for (const z of zs) {
          const x = x0 + (STUECK * i) / N;
          pos.push(x, z > Z_HINTEN ? nahOhne(x, Z_HINTEN) - 0.12 : fern(x, z), z);
          c.copy(wiese[0]!).lerp(wiese[1]!, wellig(x * 0.05, z * 0.05) * 0.5 + 0.5).lerp(waldboden, wald(x, z) > 0.5 ? 0.75 : 0);
          far.push(c.r, c.g, c.b);
          uv.push(x / 5, z / 5);
          mi.push(0, 0);
        }
      }
      const R = zs.length;
      for (let i = 0; i < N; i++) for (let r = 0; r < R - 1; r++) {
        const a = i * R + r;
        idx.push(a, a + R, a + 1, a + 1, a + R, a + R + 1);
      }
      const geo = merke(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('mischung', new THREE.Float32BufferAttribute(mi, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      gruppe.add(new THREE.Mesh(geo, boden));
    }
  }
  /** Wo Wald steht (> 0,5) und wo Lichtung ist. */
  function wald(x: number, z: number): number {
    return 0.5 + wellig(x * 0.028 + 11, z * 0.04) * 0.6 + Math.min(0.4, (-z - 50) * 0.007);
  }

  // ==================== Instanzen in Stücken ====================
  type Ding = { x: number; y: number; z: number; s: number; sy: number; farbe: THREE.Color; neig?: number };
  const verteilen = (geo: THREE.BufferGeometry, stoff: THREE.Material, dinge: readonly Ding[], schatten: boolean) => {
    const o = new THREE.Object3D();
    const stuecke = new Map<number, Ding[]>();
    for (const d of dinge) {
      const k = Math.floor(d.x / STUECK);
      const l = stuecke.get(k);
      if (l) l.push(d);
      else stuecke.set(k, [d]);
    }
    for (const l of stuecke.values()) {
      const m = merke(new THREE.InstancedMesh(geo, stoff, l.length));
      l.forEach((d, i) => {
        o.position.set(d.x, d.y, d.z);
        o.rotation.set((streu(d.x, 5) - 0.5) * (d.neig ?? 0.06), streu(d.x, 6) * 6.28, (streu(d.x, 7) - 0.5) * (d.neig ?? 0.06));
        o.scale.set(d.s, d.s * d.sy, d.s);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, d.farbe);
      });
      m.computeBoundingSphere();
      m.castShadow = schatten;
      m.receiveShadow = schatten;
      gruppe.add(m);
    }
  };

  // ==================== Bäume ====================
  const uhrWert = { value: 0 };
  /** Wind: die Spitzen wandern, die Wurzel steht. `staerke` in Metern je Meter Höhe. */
  const wind = <T extends THREE.Material>(m: T, staerke: number, tempo: number): T => {
    m.onBeforeCompile = (s) => {
      s.fragmentShader = beidseitig(s.fragmentShader);
      // Stamm und Äste (unten im Laubbild) behalten ihr Rindenbraun, sie nehmen die Laubfarbe nicht an.
      if (m === (baumStoff as THREE.Material)) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (uv.y < .3) vColor.xyz = color.xyz * vec3(.15, .11, .082);');
      if (ruhig) return;
      s.uniforms['uUhr'] = uhrWert;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUhr;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wo = instanceMatrix * vec4(0., 0., 0., 1.);
         float wi = sin(uUhr * ${tempo.toFixed(2)} + wo.x * .55 + wo.z * .8) + .5 * sin(uUhr * ${(tempo * 2.3).toFixed(2)} + wo.x * 1.7);
         transformed.x += wi * position.y * ${staerke.toFixed(4)};`,
      );
    };
    return m;
  };
  const baumStoff: THREE.Material = merke(wind(new THREE.MeshStandardMaterial({ vertexColors: true, map: merke(laubBild()), alphaTest: 0.42, roughness: 0.9, side: THREE.DoubleSide }), 0.006, 1.3));
  const nadel = ['#3c5a36', '#4a4a34', '#24415a', '#4d5a36'][biom]!;
  const nadel2 = ['#57753f', '#6b5a3c', '#2f5570', '#6d6c3a'][biom]!;
  const blatt = [['#66853a', '#829a45', '#4d6f33'], ['#a07a38', '#8a8040', '#8f5c34'], ['#2f6a66', '#3a5a86', '#2a5a5a'], ['#e0862a', '#d2552a', '#e8b338', '#b8402c']][biom]!;
  const LAUBANTEIL = [0.4, 0.3, 0.2, 0.68][biom]!;

  const fNah: Ding[] = [];
  const fFern: Ding[] = [];
  const lNah: Ding[] = [];
  const lFern: Ding[] = [];
  let nr = 0;
  for (let z = -7.5; z > FERN + 12; z -= 3.2 + (-z) * 0.022) {
    const schritt = 3.4 + -z * 0.03;
    for (let x0 = von; x0 < bis; x0 += schritt) {
      nr++;
      const x = x0 + (streu(nr, 1) - 0.5) * schritt * 1.1;
      const zz = z + (streu(nr, 2) - 0.5) * 3.4;
      if (zz > -7) continue;
      const dichte = zz > -20 ? 0.16 : wald(x, zz) > 0.5 ? 0.86 : 0.06;
      if (streu(nr, 3) > dichte || (zz > Z_HINTEN - 3 && inSchlucht(x, 1.6))) continue;
      const laubig = streu(nr, 4) < LAUBANTEIL + wellig(x * 0.03, zz * 0.03 + 77) * 0.35;
      const s = (laubig ? 0.8 : 0.72) + streu(nr, 5) * 0.75 + (zz < -40 ? 0.35 : 0);
      const farbe = laubig
        ? new THREE.Color(blatt[Math.floor(streu(nr, 6) * blatt.length)]!)
        : new THREE.Color(nadel).lerp(new THREE.Color(nadel2), streu(nr, 6));
      farbe.multiplyScalar(0.82 + streu(nr, 7) * 0.4);
      const d: Ding = { x, y: hoehe(x, zz) - 0.1, z: zz, s, sy: 0.88 + streu(nr, 8) * 0.35, farbe };
      (laubig ? (zz > -34 ? lNah : lFern) : zz > -38 ? fNah : fFern).push(d);
    }
  }
  verteilen(merke(fichte(true, 1)), baumStoff, fNah, true);
  verteilen(merke(fichte(false, 2)), baumStoff, fFern, false);
  verteilen(merke(laub(330, 4.8, 4.4, 1.6, 0.5, 3)), baumStoff, lNah, true);
  verteilen(merke(laub(70, 4.8, 4.4, 1.6, 0.95, 4)), baumStoff, lFern, false);

  // ==================== Büsche, Farn und Felsen am Weg ====================
  const buesche: Ding[] = [];
  const felsen: Ding[] = [];
  const steinTon = [mischen(p.stein, '#ffffff', 0.12), p.stein, mischen(p.stein, p.boden.saum, 0.4)];
  const frei = (x: number) => !g.luecken.some((l) => x > l.x0 - 2 && x < lueckeEnde(l) + l.hang + 1) && !g.kicker.some((k) => Math.abs(x - k.x) < k.breite * 1.7);
  for (let x0 = -30; x0 < g.laenge + 45; x0 += 1.5) {
    nr++;
    const x = x0 + streu(nr, 1) * 1.4;
    if (inSchlucht(x, 1.2)) continue;
    const vorn = streu(nr, 2) < 0.45;
    const z = vorn ? 3.6 + streu(nr, 3) ** 0.8 * 8 : -3.4 - streu(nr, 3) * 9;
    if (streu(nr, 4) < 0.5) {
      const f = new THREE.Color(blatt[Math.floor(streu(nr, 6) * blatt.length)]!).lerp(new THREE.Color(p.gras[2]), 0.4);
      buesche.push({ x, y: hoehe(x, z) - 0.08, z, s: 0.5 + streu(nr, 5) * 0.8, sy: 0.8 + streu(nr, 8) * 0.4, farbe: f });
    }
    if (streu(nr, 9) < 0.42) {
      const zf = streu(nr, 10) < 0.5 ? 2.6 + streu(nr, 11) * 8 : -2.5 - streu(nr, 11) * 10;
      const s = 0.14 + streu(nr, 12) ** 3 * (Math.abs(zf) > 4 ? 1.3 : 0.4);
      if (frei(x) || Math.abs(zf) > 5) felsen.push({ x, y: hoehe(x, zf) + s * 0.1, z: zf, s, sy: 0.72, farbe: new THREE.Color(steinTon[nr % 3]!), neig: 0.9 });
    }
    if (streu(nr, 13) < 0.5 && frei(x)) {
      const s = 0.05 + streu(nr, 14) * 0.09;
      const zf = (streu(nr, 15) < 0.5 ? 1 : -1) * (0.95 + streu(nr, 16) * 0.7);
      felsen.push({ x: x + 0.4, y: hoehe(x + 0.4, zf) + s * 0.15, z: zf, s, sy: 0.7, farbe: new THREE.Color(steinTon[nr % 3]!), neig: 2 });
    }
  }
  verteilen(merke(laub(70, 1, 1.15, 0, 0.24, 9)), baumStoff, buesche, true);
  {
    const roh = new THREE.IcosahedronGeometry(1, 2);
    const pos = roh.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      // Abgeschlagene Kanten: Die Kugel wird an ein paar Ebenen gekappt.
      let k = 1 + wellig(x * 2.1 + 4, z * 2.1 + y * 1.7) * 0.12;
      for (const [a, b, c, d] of [[0.8, 0.5, 0.3, 0.72], [-0.6, 0.7, 0.4, 0.74], [0.1, 0.4, -0.9, 0.7], [0.2, 0.96, 0.15, 0.66], [-0.75, -0.1, -0.65, 0.76], [0.3, 0.1, 0.95, 0.78]] as const) {
        const n = x * a + y * b + z * c;
        if (n > d) k = Math.min(k, d / n);
      }
      pos.setXYZ(i, x * k * 1.15, y * k, z * k * 0.95);
    }
    roh.computeVertexNormals();
    const geo = merke(farbig(roh, (_x, y) => new THREE.Color().setScalar(0.72 + 0.34 * Math.max(0, y))));
    verteilen(geo, merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })), felsen, true);
  }

  // ==================== Gras ====================
  {
    const pos: number[] = [];
    const far: number[] = [];
    const nor: number[] = [];
    const HALME = 12;
    for (let i = 0; i < HALME; i++) {
      const w = streu(i, 1) * 6.28;
      const r = streu(i, 2) * 0.17;
      const h = 0.12 + streu(i, 3) * 0.2;
      const bx = Math.cos(w) * r;
      const bz = Math.sin(w) * r;
      const nx = Math.cos(w) * (0.05 + streu(i, 4) * 0.13);
      const nz = Math.sin(w) * (0.05 + streu(i, 4) * 0.13);
      const q = streu(i, 5) * 6.28;
      const dx = Math.cos(q) * 0.013;
      const dz = Math.sin(q) * 0.013;
      const a = [bx - dx, -0.03, bz - dz];
      const b = [bx + dx, -0.03, bz + dz];
      const c = [bx + nx * 0.35 - dx * 0.8, h * 0.6, bz + nz * 0.35 - dz * 0.8];
      const d = [bx + nx * 0.35 + dx * 0.8, h * 0.6, bz + nz * 0.35 + dz * 0.8];
      const e = [bx + nx, h, bz + nz];
      for (const [v, t] of [[a, 0], [b, 0], [d, 0.6], [a, 0], [d, 0.6], [c, 0.6], [c, 0.6], [d, 0.6], [e, 1]] as const) {
        pos.push(...v);
        far.push(0.62 + t * 0.75, 0.66 + t * 0.7, 0.6 + t * 0.4);
        nor.push(0, 1, 0);
      }
    }
    const geo = merke(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
    const bueschel: Ding[] = [];
    const blueten: Ding[] = [];
    for (let x0 = -26; x0 < g.laenge + 40; x0 += 0.03) {
      nr++;
      const x = x0 + streu(nr, 1) * 0.06;
      if (inSchlucht(x, 0.15)) continue;
      const u = streu(nr, 2);
      const z = u < 0.42 ? 0.95 + (u / 0.42) ** 1.6 * 7 : -0.95 - ((u - 0.42) / 0.58) ** 1.7 * 10;
      const spur = bodenHoehe(g, x) - bodenHoehe(ohne, x);
      if (spur > 0.25 && Math.abs(z) < SPUR + 0.9 + spur) continue;
      if (z > 3 && wellig(x * 0.23 + 9, z * 0.4) > 0.4) continue;
      const rand = Math.min(1, (Math.abs(z) - 0.85) / 1.2);
      const farbe = wiese[0]!.clone().lerp(wiese[1]!, streu(nr, 4)).lerp(wiese[2]!, streu(nr, 5) * 0.35);
      const s = (0.5 + 0.75 * rand) * (0.75 + streu(nr, 3) * 0.6);
      bueschel.push({ x, y: hoehe(x, z), z, s, sy: 1, farbe, neig: 0.2 });
      if (streu(nr, 8) < 0.022 && rand > 0.4) {
        blueten.push({ x, y: hoehe(x, z) + 0.3 * s, z, s: 0.8 + streu(nr, 9) * 0.6, sy: 1, farbe: new THREE.Color(p.blumen[Math.floor(streu(nr, 10) * p.blumen.length)]!), neig: 0.8 });
      }
    }
    verteilen(geo, merke(wind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.13, 2.1)), bueschel, false);
    // Blüten: fünf Blätter um eine Mitte; nachts leuchten sie.
    const teile: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) {
      const w = (i / 5) * Math.PI * 2;
      teile.push(farbig(new THREE.CircleGeometry(0.026, 7).rotateX(-1.2).translate(0, 0, 0.032).rotateY(w), () => new THREE.Color(1, 1, 1)));
    }
    teile.push(farbig(new THREE.SphereGeometry(0.016, 6, 5).translate(0, 0.006, 0), () => new THREE.Color(0.95, 0.7, 0.15)));
    const bl = merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: p.nacht ? '#8ff0ff' : '#000000', emissiveIntensity: p.nacht ? 0.8 : 0 }));
    verteilen(merke(mergeGeometries(teile)!), bl, blueten, false);
  }

  // ==================== Berge ====================
  const berge = new THREE.Group();
  {
    const stoff = merke(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, fog: false }));
    for (const [z, h, saat, matt] of [[-300, 62, 1, 0.42], [-420, 120, 2, 0.62]] as const) {
      const pos: number[] = [];
      const far: number[] = [];
      const idx: number[] = [];
      const N = 130;
      const K = 11;
      const c = new THREE.Color();
      const fuss = new THREE.Color(mischen(p.gras[2], p.himmel[1], 0.35));
      const fels = new THREE.Color(mischen(p.stein, p.himmel[1], 0.3));
      const schnee = new THREE.Color(p.nacht ? '#8fa6d8' : biom === 1 ? '#ffc9b0' : '#f4f8fc');
      for (let i = 0; i <= N; i++) {
        const x = (i / N - 0.5) * 900;
        let k = 0;
        for (const [f, a] of [[0.011, 0.55], [0.027, 0.28], [0.07, 0.12], [0.16, 0.05]] as const) k += (1 - Math.abs(wellig(x * f + saat * 13, saat * 7.3))) * a;
        const gipfel = h * (0.2 + k ** 1.5 * 1.05);
        for (let j = 0; j <= K; j++) {
          const t = j / K;
          const y = gipfel * t * (1 + wellig(x * 0.09 + j * 5, saat) * 0.1 * (1 - t));
          pos.push(x + wellig(x * 0.13, j * 1.3 + saat) * 13 * Math.sin(t * Math.PI), y - 16, z + (1 - t) * h * 0.8);
          c.copy(fuss).lerp(fels, Math.min(1, t * 1.8)).lerp(schnee, y > h * 0.58 + wellig(x * 0.09, j * 0.7) * h * 0.16 ? 0.85 : 0).lerp(dunst, matt);
          far.push(c.r, c.g, c.b);
        }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
        const a = i * (K + 1) + j;
        idx.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2);
      }
      const geo = merke(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, stoff);
      m.frustumCulled = false;
      berge.add(m);
    }
  }
  gruppe.add(berge);

  // ==================== Streckenband ====================
  {
    const pfahl = merke(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 8).translate(0, 0.45, 0));
    const holz = merke(new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 0.85 }));
    const orte: Ding[] = [];
    const pos: number[] = [];
    const far: number[] = [];
    const idx: number[] = [];
    const rot = new THREE.Color('#e03a2c');
    const weiss = new THREE.Color('#f4f4f0');
    const Z = -2.2;
    let vorher: { x: number; y: number } | null = null;
    for (let x = 6; x < g.laenge + 14; x += 4.5) {
      if (!frei(x) || inSchlucht(x, 6)) {
        vorher = null;
        continue;
      }
      const y = nah(x, Z);
      orte.push({ x, y, z: Z, s: 1, sy: 1, farbe: new THREE.Color(1, 1, 1), neig: 0.12 });
      if (vorher) {
        const N = 12;
        for (let i = 0; i < N; i++) {
          const f = i % 2 ? rot : weiss;
          const b = pos.length / 3;
          for (const k of [i, i + 1]) {
            const t = k / N;
            const yy = vorher.y + (y - vorher.y) * t + 0.86 - Math.sin(t * Math.PI) * 0.16;
            pos.push(vorher.x + 4.5 * t, yy, Z, vorher.x + 4.5 * t, yy - 0.07, Z);
            for (let q = 0; q < 2; q++) far.push(f.r, f.g, f.b);
          }
          idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
        }
      }
      vorher = { x, y };
    }
    verteilen(pfahl, holz, orte, true);
    const geo = merke(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    gruppe.add(new THREE.Mesh(geo, merke(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }))));
  }

  return {
    gruppe,
    aktualisieren: (kameraX, uhr) => {
      uhrWert.value = uhr;
      // Die Berge stehen praktisch still: Sie wandern fast ganz mit der Kamera mit.
      berge.position.x = kameraX * 0.97 + 40;
    },
    freigeben: () => weg.forEach((x) => x.dispose()),
  };
}
