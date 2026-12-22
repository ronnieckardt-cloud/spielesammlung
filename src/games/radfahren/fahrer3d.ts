import * as THREE from 'three';
import { Haut, Teile, rohr, tabelle, v3 } from './koerper3d';
import type { P, Skelett } from './fahrer';
import { GRIFF_Z } from './radgeo';
import type { Stoffe } from './stoffe';

/**
 * Der Fahrer: ein Körper aus durchgehenden Häuten, kein Gestell aus Kugeln und Zylindern.
 *
 * Die Gelenke kommen fertig aus `skelettBerechnen` (rein, getestet). Hier kommt die dritte Dimension dazu:
 * Die Ellbogen stehen **außen**, die Knie leicht geöffnet — von der Seite gesehen erst das macht aus einem
 * Sitzenden einen Fahrer in Angriffshaltung.
 *
 * Achsen: x nach vorn, y nach oben, +z ist die rechte Seite des Fahrers und zeigt zur Kamera.
 */

export type Fahrer3D = {
  gruppe: THREE.Group;
  /** `frei` = im Sturz: Die Glieder hängen, wie das Skelett sie vorgibt, statt am Lenker anzugreifen. */
  setzen: (s: Skelett, frei?: boolean) => void;
};

const OBERARM = 0.35;
const UNTERARM = 0.31;
const nw = (p: P, z = 0) => v3(p.x, -p.y, z);

/** Punkt auf dem Glied A–B–C, `s` von 0 bis 2, am Gelenk weich um die Ecke. */
function glied(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, s: number, w = 0.24): { p: THREE.Vector3; t: THREE.Vector3 } {
  const ab = b.clone().sub(a);
  const bc = c.clone().sub(b);
  if (s <= 1 - w) return { p: a.clone().addScaledVector(ab, s), t: ab };
  if (s >= 1 + w) return { p: b.clone().addScaledVector(bc, s - 1), t: bc };
  const u = (s - (1 - w)) / (2 * w);
  const A = a.clone().addScaledVector(ab, 1 - w);
  const C = b.clone().addScaledVector(bc, w);
  const p = A.clone().multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(C, u * u);
  return { p, t: b.clone().sub(A).multiplyScalar(1 - u).addScaledVector(C.clone().sub(b), u) };
}

/** Zwei-Knochen-IK im Raum: Das Gelenk weicht in Richtung `pol` aus. */
function gelenk(a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pol: THREE.Vector3): THREE.Vector3 {
  const ac = c.clone().sub(a);
  const d = Math.min(ac.length(), l1 + l2 - 0.001);
  ac.normalize();
  const x = (l1 * l1 + d * d - l2 * l2) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const q = pol.clone().addScaledVector(ac, -pol.dot(ac)).normalize();
  return a.clone().addScaledVector(ac, x).addScaledVector(q, h);
}

// Querschnitte in Metern: [Stelle, vorn, hinten, Seite].
const RUMPF = tabelle([
  [-0.2, 0.05, 0.06, 0.08],
  [-0.12, 0.1, 0.128, 0.152],
  [-0.02, 0.107, 0.14, 0.164],
  [0.14, 0.106, 0.112, 0.157],
  [0.38, 0.112, 0.1, 0.158],
  [0.62, 0.128, 0.104, 0.178],
  [0.8, 0.128, 0.108, 0.192],
  [0.93, 0.108, 0.1, 0.182],
  [1.03, 0.084, 0.092, 0.132],
  [1.1, 0.07, 0.078, 0.084],
  [1.16, 0.064, 0.066, 0.07],
]);
const BEIN = tabelle([
  [-0.12, 0.03, 0.03, 0.03],
  [-0.07, 0.074, 0.08, 0.076],
  [0, 0.102, 0.112, 0.1],
  [0.14, 0.106, 0.11, 0.104],
  [0.4, 0.1, 0.092, 0.092],
  [0.75, 0.079, 0.072, 0.076],
  [1, 0.074, 0.066, 0.072],
  [1.25, 0.062, 0.078, 0.069],
  [1.5, 0.056, 0.074, 0.064],
  [1.8, 0.049, 0.052, 0.052],
  [1.9, 0.05, 0.053, 0.053],
]);
const ARM = tabelle([
  [-0.3, 0.07, 0.07, 0.075],
  [0, 0.084, 0.078, 0.082],
  [0.3, 0.073, 0.07, 0.072],
  [0.7, 0.059, 0.06, 0.059],
  [1, 0.057, 0.055, 0.055],
  [1.3, 0.055, 0.052, 0.053],
  [1.6, 0.042, 0.042, 0.043],
  [1.74, 0.039, 0.039, 0.041],
]);

/** Stoff staut sich dort, wo ein Gelenk knickt: kleine Querwülste auf der Innenseite. */
const falten = (mitte: number, breite: number, zahl: number, tiefe: number) => (t: number, w: number) => {
  const g = Math.exp(-(((t - mitte) / breite) ** 2));
  return g * tiefe * Math.sin(t * zahl + Math.sin(w * 2) * 1.3) * (0.55 - 0.45 * Math.cos(w));
};

function helmBauen(F: Stoffe['fahrer']): THREE.Group {
  const g = new THREE.Group();
  const t = new Teile();
  /** Oberfläche des Helms: Azimut (0 = vorn) und Höhe, beide in Radiant. */
  const flaeche = (az: number, el: number, auf = 0): THREE.Vector3 => {
    const vorn = Math.max(0, Math.cos(az));
    // Kinnbügel: unterhalb der Augen springt die Form nach vorn.
    const kinn = Math.exp(-(((el + 0.52) / 0.3) ** 2)) * vorn ** 1.6 * 0.062;
    // Hinten unten zieht der Helm zum Nacken hin ein, oben läuft er zu einem leichten Grat aus.
    const nacken = 1 - 0.13 * Math.max(0, -Math.cos(az)) * Math.max(0, -el);
    const grat = Math.exp(-((Math.sin(az) / 0.35) ** 2)) * Math.max(0, Math.sin(el)) ** 0.7 * 0.007;
    const x = Math.cos(el) * Math.cos(az) * (0.15 * nacken + auf + grat) + kinn * Math.cos(az);
    const y = Math.sin(el) * (0.143 + auf + grat);
    const z = Math.cos(el) * Math.sin(az) * (0.119 * nacken + auf);
    return v3(x, y, z);
  };
  const schale = new THREE.BufferGeometry();
  {
    const N = 64;
    const M = 34;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= M; j++) {
      const el = -1.12 + (j / M) * (Math.PI / 2 + 1.12);
      for (let i = 0; i <= N; i++) {
        const p = flaeche((i / N) * Math.PI * 2, el);
        pos.push(p.x, p.y, p.z);
        uv.push(i / N, j / M);
        if (i < N && j < M) {
          const a = j * (N + 1) + i;
          idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
        }
      }
    }
    schale.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    schale.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    schale.setIndex(idx);
    schale.computeVertexNormals();
  }
  t.dazu(F.helm, schale);
  /** Ein Feld auf der Schale mit rundem Umriss: Öffnung, Brille, Lüftung, Zierstreifen. */
  const feld = (az: number, el: number, b: number, h: number, auf: number, wulst: number, kante = 3, dreh = 0) => {
    const R = 7;
    const K = 40;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let r = 0; r <= R; r++) {
      const f = r / R;
      for (let k = 0; k <= K; k++) {
        const w = (k / K) * Math.PI * 2;
        const c = Math.cos(w);
        const s = Math.sin(w);
        const e = 2 / kante;
        const x = Math.sign(c) * Math.abs(c) ** e * b * f;
        const y = Math.sign(s) * Math.abs(s) ** e * h * f;
        const p = flaeche(az + x * Math.cos(dreh) - y * Math.sin(dreh), el + x * Math.sin(dreh) + y * Math.cos(dreh), r === R ? -0.004 : auf + wulst * (1 - f * f));
        pos.push(p.x, p.y, p.z);
        uv.push(0.5 + x, 0.5 + y);
        if (r < R && k < K) {
          const a = r * (K + 1) + k;
          idx.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  t.dazu(F.dunkel, feld(0, 0.02, 1.12, 0.33, 0.0015, 0, 3.4));
  t.dazu(F.brille, feld(0, 0.03, 1.0, 0.25, 0.007, 0.008, 3.6));
  t.dazu(F.linse, feld(0, 0.035, 0.84, 0.17, 0.0135, 0.007, 3.2));
  for (const s of [1, -1] as const) {
    // Brillenband, Zierfelder, Lüftung an Kinn und Schläfe.
    t.dazu(F.brille, feld(s * 1.75, 0.04, 0.72, 0.075, 0.003, 0, 8));
    t.dazu(F.helmFarbe, feld(s * 1.62, 0.52, 1.0, 0.15, 0.0012, 0, 2.4, -s * 0.24));
    t.dazu(F.akzent, feld(s * 1.72, 0.36, 0.82, 0.035, 0.0018, 0, 2.2, -s * 0.24));
    t.dazu(F.helmFarbe, feld(s * 1.05, -0.62, 0.72, 0.15, 0.0012, 0, 2.6, s * 0.12));
    t.dazu(F.dunkel, feld(s * 0.52, -0.56, 0.17, 0.085, 0.0026, 0, 3, s * 0.2));
    t.dazu(F.dunkel, feld(s * 2.35, 0.62, 0.2, 0.07, 0.0026, 0, 3));
    t.dazu(F.dunkel, feld(s * 0.62, 0.86, 0.3, 0.05, 0.0026, 0, 3, s * 0.5));
  }
  t.dazu(F.dunkel, feld(0, -0.5, 0.2, 0.1, 0.0028, 0, 4));
  // Unterkante: dunkle Polsterung.
  t.dazu(F.dunkel, new THREE.TorusGeometry(1, 0.13, 8, 40).rotateX(Math.PI / 2).scale(0.078, 0.09, 0.062).translate(0.004, -0.126, 0));

  // Schirm: gewölbte Platte über der Stirn, mit Dicke.
  {
    const N = 12;
    const M = 16;
    const ober: THREE.Vector3[][] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const zeile: THREE.Vector3[] = [];
      for (let k = 0; k <= M; k++) {
        const q = (k / M) * 2 - 1;
        const breit = 0.112 - 0.026 * u * u - 0.02 * u ** 6;
        zeile.push(v3(0.062 + u * 0.165 - Math.abs(q) ** 3 * 0.03 * u, 0.128 + u * 0.018 - 0.03 * u * u - q * q * (0.05 - 0.022 * u) + (Math.abs(q) < 0.24 ? 0.005 * (1 - u) : 0), q * breit));
      }
      ober.push(zeile);
    }
    const pos: number[] = [];
    const uv: number[] = [];
    const vier = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
      for (const p of [a, b, c, b, d, c]) {
        pos.push(p.x, p.y, p.z);
        uv.push(0, 0);
      }
    };
    const unter = (p: THREE.Vector3) => v3(p.x, p.y - 0.006, p.z);
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
      const [a, b, c, d] = [ober[i]![k]!, ober[i]![k + 1]!, ober[i + 1]![k]!, ober[i + 1]![k + 1]!];
      vier(a, b, c, d);
      vier(unter(b), unter(a), unter(d), unter(c));
    }
    for (let k = 0; k < M; k++) vier(ober[N]![k]!, ober[N]![k + 1]!, unter(ober[N]![k]!), unter(ober[N]![k + 1]!));
    for (let i = 0; i < N; i++) {
      vier(ober[i]![M]!, unter(ober[i]![M]!), ober[i + 1]![M]!, unter(ober[i + 1]![M]!));
      vier(unter(ober[i]![0]!), ober[i]![0]!, unter(ober[i + 1]![0]!), ober[i + 1]![0]!);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    t.dazu(F.helmFarbe, geo);
  }
  t.nach(g);
  return g;
}

/** Eine Hand um den Griff. Griffachse = z, Ursprung in der Griffmitte, der Unterarm kommt aus −x. */
function handBauen(F: Stoffe['fahrer'], seite: 1 | -1): THREE.Group {
  const g = new THREE.Group();
  const t = new Teile();
  // Handrücken: vom Handgelenk über den Griff bis zu den Knöcheln.
  t.dazu(F.handschuh, rohr([v3(-0.112, 0.012), v3(-0.07, 0.024), v3(-0.02, 0.04), v3(0.018, 0.036)], tabelle([[0, 0.027, 0.027, 0.035], [0.35, 0.023, 0.026, 0.045], [0.8, 0.017, 0.02, 0.05], [1, 0.014, 0.014, 0.046]]), { vorn: v3(0, 1, 0), kante: 2.6, ringe: 14 }));
  t.dazu(F.handschuhHell, rohr([v3(-0.075, 0.049), v3(-0.045, 0.055), v3(-0.012, 0.061)], () => [0.0015, 0.006, 0.028], { vorn: v3(0, 1, 0), kante: 3, ringe: 8 }));
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.0245;
    const kurz = i === 0 || i === 3 ? 0.9 : 1;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 9; k++) {
      const w = 1.25 - (k / 9) * 3.9 * kurz;
      const r = 0.0355 + (k === 0 ? 0.004 : 0);
      pts.push(v3(Math.cos(w) * r, Math.sin(w) * r, z));
    }
    t.dazu(F.handschuh, rohr(pts, (q) => {
      const kn = 0.0122 + 0.0016 * Math.exp(-(((q - 0.34) / 0.07) ** 2)) + 0.0014 * Math.exp(-((q / 0.08) ** 2)) - q * 0.002;
      return [kn, kn, kn];
    }, { ringe: 20, seiten: 10 }));
  }
  // Daumen: innen unter dem Griff herum.
  t.dazu(F.handschuh, rohr([v3(-0.055, 0.004, -seite * 0.036), v3(-0.036, -0.022, -seite * 0.056), v3(-0.002, -0.034, -seite * 0.058), v3(0.026, -0.024, -seite * 0.054)], (q) => [0.0155 - q * 0.003, 0.0155 - q * 0.003, 0.0155 - q * 0.003], { ringe: 12, seiten: 10 }));
  t.nach(g);
  return g;
}

/** Schuh: Ursprung im Knöchel, Sohle waagerecht, Zehen nach +x. */
function schuhBauen(F: Stoffe['fahrer']): THREE.Group {
  const g = new THREE.Group();
  const t = new Teile();
  const profil = tabelle([
    // [Stelle, oben, unten, Breite]
    [0, 0.02, 0.03, 0.03], [0.1, 0.05, 0.036, 0.043], [0.28, 0.06, 0.036, 0.045], [0.5, 0.046, 0.034, 0.047], [0.72, 0.03, 0.03, 0.056], [0.9, 0.02, 0.026, 0.049], [1, 0.006, 0.014, 0.024],
  ]);
  const laenge = [v3(-0.078, -0.066), v3(0, -0.066), v3(0.12, -0.072), v3(0.2, -0.074), v3(0.232, -0.076)];
  t.dazu(F.schuh, rohr(laenge, profil, { vorn: v3(0, 1, 0), kante: 2.7, ringe: 30, seiten: 22 }));
  // Schaft um den Knöchel, Sohle, Kappe, Riemen.
  t.dazu(F.schuh, rohr([v3(-0.012, 0.045), v3(-0.008, 0), v3(0.006, -0.05)], tabelle([[0, 0.047, 0.047, 0.043], [0.5, 0.05, 0.05, 0.046], [1, 0.062, 0.05, 0.047]]), { kante: 2.3, ringe: 10, seiten: 20, vorn: v3(1, 0, 0) }));
  const sohle = [v3(-0.086, -0.108), v3(0, -0.11), v3(0.12, -0.111), v3(0.2, -0.109), v3(0.243, -0.1)];
  t.dazu(F.sohle, rohr(sohle, tabelle([[0, 0.011, 0.011, 0.034], [0.12, 0.013, 0.013, 0.047], [0.45, 0.012, 0.012, 0.047], [0.72, 0.012, 0.012, 0.06], [0.92, 0.011, 0.011, 0.05], [1, 0.008, 0.008, 0.026]]), { vorn: v3(0, 1, 0), kante: 4.5, ringe: 26, seiten: 20 }));
  t.dazu(F.schuhHell, rohr([v3(0.05, -0.05), v3(0.075, -0.056)], () => [0.044, 0.02, 0.05], { vorn: v3(0, 1, 0), kante: 2.6, ringe: 4, seiten: 20 }));
  t.dazu(F.schuhHell, rohr([v3(0.098, -0.059), v3(0.114, -0.062)], () => [0.037, 0.02, 0.0525], { vorn: v3(0, 1, 0), kante: 2.6, ringe: 4, seiten: 20 }));
  t.nach(g);
  return g;
}

export function fahrerBauen(stoffe: Stoffe): Fahrer3D {
  const wurzel = new THREE.Group();
  const F = stoffe.fahrer;
  const netz = (h: Haut, stoff: THREE.Material) => {
    const m = new THREE.Mesh(h.geo, stoff);
    m.frustumCulled = false;
    wurzel.add(m);
    return h;
  };

  const RINGE_RUMPF = 34;
  const RINGE_GLIED = 38;
  const rumpf = netz(new Haut(RINGE_RUMPF, 36, 2.25, (t, w) => falten(0.18, 0.16, 58, 0.022)(t, w + Math.PI) + 0.009 * Math.sin(t * 34 + w * 3)), F.trikot);
  const becken = netz(new Haut(22, 32, 2.15), F.hosenboden);
  const hals = netz(new Haut(8, 18), F.halstuch);
  const beinHaut = [0, 1].map(() => netz(new Haut(RINGE_GLIED, 26, 2.1, (t, w) => falten(0.54, 0.09, 88, 0.05)(t, w) + falten(0.97, 0.09, 70, 0.045)(t, w) + falten(0.1, 0.12, 60, 0.03)(t, w + Math.PI)), F.hose));
  const socke = [0, 1].map(() => netz(new Haut(5, 16), F.halstuch));
  const armHaut = [0, 1].map(() => netz(new Haut(RINGE_GLIED, 22, 2, (t, w) => falten(0.63, 0.1, 80, 0.06)(t, w) + falten(0.94, 0.07, 90, 0.04)(t, w) + falten(0.2, 0.12, 52, 0.03)(t, w + 1.6)), F.aermel));
  const manschette = [0, 1].map(() => netz(new Haut(5, 16), F.handschuh));
  const helm = helmBauen(F);
  const haende = [handBauen(F, 1), handBauen(F, -1)];
  const schuhe = [schuhBauen(F), schuhBauen(F)];
  wurzel.add(helm, ...haende, ...schuhe);

  const setzen = (s: Skelett, frei = false) => {
    const H = nw(s.huefte);
    const S = nw(s.schulter);
    const achse = S.clone().sub(H).normalize();
    const bauch = v3(achse.y, -achse.x); // rechtwinklig zum Rumpf, nach vorn-unten
    const lang = S.distanceTo(H);
    /** Die Wirbelsäule: Der Rücken wölbt sich, das Becken bleibt aufrechter als die Brust. */
    const spine = (t: number) => {
      const b = Math.max(0, Math.min(1, t));
      return H.clone().addScaledVector(achse, lang * t).addScaledVector(bauch, -0.052 * Math.sin(b * Math.PI) - 0.02 * Math.max(0, t - 1) * 6);
    };
    const bahn = (t: number) => ({ mitte: spine(t), tangente: spine(t + 0.02).sub(spine(t - 0.02)) });
    rumpf.formen((i) => {
      const t = -0.2 + (i / (RINGE_RUMPF - 1)) * 1.36;
      const [v, h, q] = RUMPF(t);
      return { ...bahn(t), vorn: bauch, rVorn: v!, rHinten: h!, rSeite: q! };
    });
    becken.formen((i) => {
      const u = i / 21;
      const t = -0.31 + u * 0.4;
      const f = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, u * 2.1)) ** 2)) * (1 - 0.3 * Math.max(0, (u - 0.62) / 0.38) ** 2);
      return { ...bahn(t), vorn: bauch, rVorn: 0.1 * f, rHinten: 0.135 * f, rSeite: 0.15 * f };
    });
    const K = nw(s.kopf);
    const nacken = spine(1.03);
    hals.formen((i) => {
      const u = i / 7;
      return { mitte: nacken.clone().lerp(K, u * 0.85), tangente: K.clone().sub(nacken), vorn: bauch, rVorn: 0.066 - 0.006 * u, rHinten: 0.068 - 0.004 * u, rSeite: 0.08 - 0.02 * u };
    });
    helm.position.copy(K).add(v3(0.022, 0.012));
    // Der Blick geht voraus, auch wenn der Rücken flach liegt.
    helm.rotation.z = frei ? -s.lehn : -0.1 - 0.1 * s.lehn;

    ([0, 1] as const).forEach((i) => {
      const z = i === 0 ? 1 : -1;
      // ---- Bein ----
      const hue = H.clone().add(v3(0, 0, z * 0.092));
      const kn = nw(i === 0 ? s.knieNah : s.knieFern, z * (frei ? 0.13 : 0.165));
      const fu = nw(i === 0 ? s.knoechelNah : s.knoechelFern, z * (frei ? 0.12 : 0.158));
      const vorn = kn.clone().sub(hue.clone().lerp(fu, 0.5)).setZ(0);
      if (vorn.lengthSq() < 0.002) vorn.set(1, 0.3, 0);
      beinHaut[i]!.formen((r) => {
        const t = -0.12 + (r / (RINGE_GLIED - 1)) * 2.02;
        const g = glied(hue, kn, fu, t);
        const [v, h, q] = BEIN(t);
        return { mitte: g.p, tangente: g.t, vorn, rVorn: v!, rHinten: h!, rSeite: q! };
      });
      socke[i]!.formen((r) => {
        const g = glied(hue, kn, fu, 1.84 + r * 0.05);
        return { mitte: g.p, tangente: g.t, vorn, rVorn: 0.043, rHinten: 0.045, rSeite: 0.041 };
      });
      const sch = schuhe[i]!;
      sch.position.copy(fu);
      sch.rotation.set(0, z * -0.1, (i === 0 ? s.sohleNah : s.sohleFern) ?? 0, 'ZYX');

      // ---- Arm ----
      const sj = spine(0.9).addScaledVector(bauch, 0.012).add(v3(0, 0, z * 0.19));
      const innen = spine(0.84).add(v3(0, 0, z * 0.07));
      const handP = i === 1 && s.handFern ? s.handFern : s.hand;
      const hd = nw(handP, z * (frei || s.handFern ? 0.34 : GRIFF_Z));
      const el = frei ? nw(i === 0 ? s.ellbogenNah : s.ellbogenFern, z * 0.27) : gelenk(sj, hd, OBERARM, UNTERARM, v3(-0.12, 0.42, z * 0.95));
      const knick = el.clone().sub(sj.clone().lerp(hd, 0.5));
      if (knick.lengthSq() < 0.001) knick.set(0, 0.2, z);
      armHaut[i]!.formen((r) => {
        const t = -0.3 + (r / (RINGE_GLIED - 1)) * 2.04;
        // Der Ärmel setzt im Rumpf an und läuft in einem Zug über die Schulter.
        const g = t < 0.2 ? glied(innen, sj, el, 1 + t * (t < 0 ? 3 : 1), 0.3) : glied(sj, el, hd, t);
        const [v, h, q] = ARM(t);
        return { mitte: g.p, tangente: g.t, vorn: knick, rVorn: v!, rHinten: h!, rSeite: q! };
      });
      manschette[i]!.formen((r) => {
        const g = glied(sj, el, hd, 1.56 + r * 0.035);
        const w = r === 0 ? 0.037 : 0.0415 - r * 0.0022;
        return { mitte: g.p, tangente: g.t, vorn: knick, rVorn: w, rHinten: w, rSeite: w };
      });
      const ha = haende[i]!;
      ha.position.copy(hd);
      const zu = hd.clone().sub(el).normalize();
      ha.rotation.set(0, -Math.asin(Math.max(-0.6, Math.min(0.6, zu.z))) * 0.7, Math.atan2(zu.y, zu.x), 'ZYX');
    });
  };

  return { gruppe: wurzel, setzen };
}
