import * as THREE from 'three';
import { GRABEN_BODEN, bodenHoehe, lueckeEnde } from './logik';
import type { Gelaende } from './logik';
import { mischen } from './farben';
import { gelaendeProfil } from './profil';
import type { ProfilPunkt } from './profil';
import { streu } from './umgebung';
import type { Palette } from './umgebung';

/**
 * Das Gelände als Landschaft.
 *
 * Die Physik kennt nur das Profil `bodenHoehe(x)` in der Fahrspur. Die erste 3-D-Fassung zog es einfach nach
 * vorn und hinten aus: eine Platte mit Anschnitt, jeder Kicker eine quer durchlaufende Welle. Jetzt ist das
 * Profil nur noch **auf der Spur** gültig; daneben flacht jede Schanze ab wie ein aufgeschütteter Erdhügel, vorn
 * fällt eine Böschung zur Kamera hin ab, hinten schließt die Landschaft an (`landschaft3d.ts`). Eine Lücke
 * ist eine Schlucht, die quer durchs Bild läuft, mit Felswänden und einem Bach.
 *
 * Auf der Spur (|z| ≤ 1,25) stimmt die Höhe exakt mit der Physik überein. Das darf sich nie ändern: Sonst
 * schwebt das Rad oder steckt im Boden.
 */
export const SPUR = 1.25;
export const Z_HINTEN = -20;
export const Z_VORN = 15;

const REIHEN = [Z_VORN, 11, 8.2, 6.2, 4.8, 3.7, 2.9, 2.3, 1.8, SPUR, 0.8, 0.42, 0, -0.42, -0.8, -SPUR, -1.8, -2.4, -3.1, -4.1, -5.6, -8, -11, -15, Z_HINTEN];
const STUECK = 40;

const weich = (a: number, b: number, t: number) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Stetiges Rauschen in der Ebene, −1 bis 1. */
export function wellig(x: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = weich(0, 1, x - i);
  const v = weich(0, 1, z - j);
  const h = (a: number, b: number) => streu(a * 1.37 + b * 57.31, 71);
  return ((h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v) * 2 - 1;
}

/** Die Höhe der Landschaft an jeder Stelle — für das Gelände und alles, was darauf steht. */
export function landHoehe(g: Gelaende): (x: number, z: number) => number {
  const ohne: Gelaende = { ...g, kicker: [], luecken: [] };
  return (x, z) => {
    const spur = bodenHoehe(g, x);
    const d = Math.abs(z);
    if (d <= SPUR) return spur;
    if (spur <= GRABEN_BODEN + 1e-6) return GRABEN_BODEN + wellig(x * 0.5, z * 0.4) * 0.35;
    const sockel = bodenHoehe(ohne, x);
    const huegel = spur - sockel;
    const f = 1 - weich(SPUR, SPUR + 1.1 + huegel * 0.95, d);
    let y = sockel + huegel * f;
    y += wellig(x * 0.55, z * 0.7) * 0.1 * weich(SPUR, 3, d) + wellig(x * 0.12 + 5, z * 0.16) * 0.7 * weich(4, 12, d);
    if (z > 2.3) y -= Math.pow(z - 2.3, 1.22) * 0.42;
    else if (z < -4) y += (-z - 4) * 0.07;
    return y;
  };
}

export type Gelaende3D = { gruppe: THREE.Group; aktualisieren: (uhr: number) => void; freigeben: () => void };

export function gelaendeBauen3d(g: Gelaende, p: Palette, stoff: THREE.Material, wellen: THREE.Texture, umgebung: THREE.Texture | null): Gelaende3D {
  const gruppe = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const hoehe = landHoehe(g);
  const ohne: Gelaende = { ...g, kicker: [], luecken: [] };
  const profil = gelaendeProfil(g, -44, g.laenge + 60);

  const c = (s: string) => new THREE.Color(s);
  const gras = p.gras.map(c);
  const erde = c(mischen(p.boden.saum, p.boden.oben, 0.35));
  const erdeHell = c(mischen(p.boden.saum, '#ffffff', 0.1));
  const erdeDunkel = c(p.boden.oben);
  const stein = c(mischen(p.stein, p.boden.saum, 0.35));
  const steinTief = c(mischen(p.stein, p.boden.tief, 0.7));
  const tmp = new THREE.Color();

  type Netz = { lage: number[]; farbe: number[]; uv: number[]; misch: number[]; index: number[] };
  const neu = (): Netz => ({ lage: [], farbe: [], uv: [], misch: [], index: [] });
  const fertig = (n: Netz) => {
    if (n.index.length === 0) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(n.lage, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(n.farbe, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(n.uv, 2));
    geo.setAttribute('mischung', new THREE.Float32BufferAttribute(n.misch, 2));
    geo.setIndex(n.index);
    geo.computeVertexNormals();
    geos.push(geo);
    const m = new THREE.Mesh(geo, stoff);
    m.receiveShadow = true;
    m.castShadow = true;
    gruppe.add(m);
  };

  const punkt = (n: Netz, x: number, z: number) => {
    const spur = bodenHoehe(g, x);
    const tief = spur <= GRABEN_BODEN + 1e-6;
    const y = hoehe(x, z);
    const d = Math.abs(z);
    const huegel = tief ? 0 : spur - bodenHoehe(ohne, x);
    const franse = wellig(x * 1.3, z * 2.1) * 0.22 + wellig(x * 0.31, z) * 0.18;
    // Weg: die Fahrspur, dazu alles, was aufgeschüttet ist, und ein paar kahle Stellen in der Böschung.
    let w = 1 - weich(0.62, 1.15, d + franse);
    w = Math.max(w, weich(0.12, 0.5, huegel) * (1 - weich(SPUR + huegel * 0.75, SPUR + 0.9 + huegel, d + franse)));
    if (z > 3) w = Math.max(w, weich(0.25, 0.75, wellig(x * 0.23 + 9, z * 0.4)) * 0.85);
    let f = z > 4 ? weich(0.45, 0.8, wellig(x * 0.17 + 40, z * 0.3 + 3)) : 0;
    if (tief) {
      w = 1;
      f = 0.75;
    }
    // Gras: große helle und dunkle Flecken, in der Tiefe gedämpft.
    const t = wellig(x * 0.09, z * 0.13 + 20) * 0.5 + 0.5;
    tmp.copy(gras[0]!).lerp(gras[1]!, t).lerp(gras[2]!, weich(0.4, 1, wellig(x * 0.4, z * 0.5 + 60)) * 0.7);
    // Reifenspur: in der Mitte festgefahren und heller, daneben lockere, dunkle Erde.
    const mitte = 1 - weich(0.12, 0.5, d);
    const e = erde.clone().lerp(erdeHell, mitte * 0.55).lerp(erdeDunkel, weich(0.5, 1.1, d) * 0.45);
    tmp.lerp(e, weich(0.3, 0.7, w)).lerp(stein, f);
    if (tief) tmp.multiplyScalar(0.5);
    n.lage.push(x, y, z);
    n.farbe.push(tmp.r, tmp.g, tmp.b);
    n.uv.push(x / 2.4, z / 2.4 + y * 0.12);
    n.misch.push(w, f);
  };

  const R = REIHEN.length;
  let netz = neu();
  let grenze = -44 + STUECK;
  let spalte = (q: number) => {
    const b = netz.lage.length / 3;
    for (const z of REIHEN) punkt(netz, q, z);
    return b;
  };
  /** Felswand quer durchs Bild; sie weicht nach unten in den Fels zurück, nie in die Flugbahn hinein. */
  const wand = (x: number, richtung: 1 | -1) => {
    const n = neu();
    const TIEFEN = 9;
    for (const z of REIHEN) {
      const oben = hoehe(x + (richtung > 0 ? -1e-4 : 1e-4), z);
      for (let k = 0; k <= TIEFEN; k++) {
        const t = k / TIEFEN;
        const y = oben + (GRABEN_BODEN - 0.4 - oben) * t;
        const aus = k === 0 ? 0 : (0.12 + 0.5 * t) * (0.5 + 0.5 * wellig(z * 0.8 + x, y * 1.4)) + (k % 2) * 0.09;
        n.lage.push(x - richtung * aus * (Math.abs(z) < SPUR ? 0.5 : 0.9), y, z);
        tmp.copy(k === 0 ? erde : stein).lerp(erdeDunkel, k <= 1 ? 0.5 : 0.15 + 0.25 * (0.5 + 0.5 * wellig(y * 2.3, z * 0.2))).lerp(steinTief, t * 0.85);
        n.farbe.push(tmp.r, tmp.g, tmp.b);
        n.uv.push(z / 2.4, y / 2.4);
        n.misch.push(k <= 1 ? 1 : 0.4, k === 0 ? 0 : 1);
      }
    }
    const H = TIEFEN + 1;
    for (let r = 0; r < R - 1; r++) {
      for (let k = 0; k < TIEFEN; k++) {
        const a = r * H + k;
        const b = a + H;
        if (richtung > 0) n.index.push(a, a + 1, b, b, a + 1, b + 1);
        else n.index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    fertig(n);
  };
  let vor = -1;
  let letzter: ProfilPunkt | null = null;
  for (const q of profil) {
    if (letzter && q.x === letzter.x) {
      // An einer Kante beginnt ein neues Netz: Das hält die Kante scharf.
      fertig(netz);
      netz = neu();
      vor = -1;
      wand(q.x, q.y < letzter.y ? 1 : -1);
      letzter = q;
      vor = spalte(q.x + 1e-5);
      continue;
    }
    // Die Spalte direkt vor einer Kante gehört noch auf diese Seite.
    const naechster = profil[profil.indexOf(q) + 1];
    const x = naechster && naechster.x === q.x ? q.x - 1e-5 : q.x;
    const b = spalte(x);
    if (vor >= 0) for (let r = 0; r < R - 1; r++) netz.index.push(vor + r, b + r, vor + r + 1, vor + r + 1, b + r, b + r + 1);
    vor = b;
    if (q.x > grenze) {
      fertig(netz);
      netz = neu();
      vor = spalte(x);
      grenze = q.x + STUECK;
    }
    letzter = q;
  }
  fertig(netz);
  spalte = () => 0;

  // --- Schlucht: Rückwand und Bach ---
  const wasser = new THREE.MeshStandardMaterial({ color: p.nacht ? '#0b1830' : '#123a35', roughness: 0.06, metalness: 0, normalMap: wellen, normalScale: new THREE.Vector2(0.35, 0.35), envMap: umgebung, envMapIntensity: 1.2 });
  for (const l of g.luecken) {
    const a = l.x0 + l.rampe;
    const e = lueckeEnde(l);
    const n = neu();
    const SP = 8;
    const ZE = 8;
    for (let i = 0; i <= SP; i++) {
      const x = a - 0.6 + ((e - a + 1.2) * i) / SP;
      const oben = bodenHoehe(ohne, x) + 1.6;
      for (let k = 0; k <= ZE; k++) {
        const y = oben + (GRABEN_BODEN - 0.5 - oben) * (k / ZE);
        n.lage.push(x, y, Z_HINTEN + 0.5 + (k / ZE) * 2.4 + wellig(x * 0.7, y) * 0.7);
        tmp.copy(stein).lerp(steinTief, (k / ZE) * 0.8);
        n.farbe.push(tmp.r, tmp.g, tmp.b);
        n.uv.push(x / 2.4, y / 2.4);
        n.misch.push(0.4, 1);
      }
    }
    for (let i = 0; i < SP; i++) for (let k = 0; k < ZE; k++) {
      const v = i * (ZE + 1) + k;
      n.index.push(v, v + 1, v + ZE + 1, v + ZE + 1, v + 1, v + ZE + 2);
    }
    fertig(n);
    const bach = new THREE.PlaneGeometry(e - a + 1, Z_VORN - Z_HINTEN).rotateX(-Math.PI / 2);
    geos.push(bach);
    {
      const uvs = bach.getAttribute('uv');
      for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * ((e - a) / 5), uvs.getY(i) * 7);
    }
    const m = new THREE.Mesh(bach, wasser);
    m.position.set((a + e) / 2, GRABEN_BODEN + 0.12, (Z_VORN + Z_HINTEN) / 2);
    m.receiveShadow = true;
    gruppe.add(m);
  }

  return {
    gruppe,
    aktualisieren: (uhr) => wellen.offset.set(Math.sin(uhr * 0.4) * 0.02, uhr * 0.12),
    freigeben: () => {
      geos.forEach((x) => x.dispose());
      wasser.dispose();
    },
  };
}
