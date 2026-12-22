import * as THREE from 'three';
import type { Fuss } from './fuss';
import { RENNEN } from './fuss';

/**
 * Die eigene Figur zu Fuß. Steht groß im Bild und bekommt deshalb echte Gelenke — anders als die
 * Passanten, die als Instanzen gezeichnet werden. Man sieht sie fast immer von hinten: Kappe verkehrt
 * herum, Rucksack und Schuhe tragen das Bild.
 *
 * Vorn ist +z (der Aufrufer dreht um 180°, wie beim Wagen ist „geradeaus" −z).
 */
export function heldBauen() {
  const stoff = (farbe: number, rauh = 0.85) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rauh });
  const haut = stoff(0xd9a07a, 0.6);
  const hemd = stoff(0xf4f1e8);
  const hose = stoff(0x2b3c58, 0.95);
  const tuerkis = stoff(0x12a89c, 0.7);
  const dunkel = stoff(0x23272c, 0.8);
  const haar = stoff(0x4a3020, 0.9);
  const weiss = stoff(0xf5f5f2, 0.55);

  const gruppe = new THREE.Group();
  const teil = (eltern: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const n = new THREE.Mesh(geo, m);
    n.position.set(x, y, z);
    n.castShadow = true;
    n.receiveShadow = true;
    eltern.add(n);
    return n;
  };
  const gelenk = (eltern: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    eltern.add(g);
    return g;
  };
  /** Glied, das sich von `r0` nach `r1` verjüngt; hängt nach unten. */
  const glied = (r0: number, r1: number, lang: number) => {
    const p: THREE.Vector2[] = [];
    for (let i = 0; i <= 5; i++) p.push(new THREE.Vector2(Math.sin((i / 5) * (Math.PI / 2)) * r1, -lang - Math.cos((i / 5) * (Math.PI / 2)) * r1));
    for (let i = 1; i <= 5; i++) p.push(new THREE.Vector2(r1 + (r0 - r1) * (i / 5) + Math.sin((i / 5) * Math.PI) * r0 * 0.07, -lang + (lang * i) / 5));
    for (let i = 1; i <= 5; i++) p.push(new THREE.Vector2(Math.cos((i / 5) * (Math.PI / 2)) * r0, Math.sin((i / 5) * (Math.PI / 2)) * r0));
    return new THREE.LatheGeometry(p, 18);
  };

  const huefte = gelenk(gruppe, 0, 0.92, 0);
  const becken = teil(huefte, new THREE.SphereGeometry(0.165, 22, 16), hose, 0, 0.01, 0);
  becken.scale.set(1.02, 0.78, 0.74);
  const oben = gelenk(huefte, 0, 0.06, 0);

  // Rumpf: schmale Taille, breite Schultern, flacher als breit.
  const profil = [[0.0, -0.05], [0.142, -0.05], [0.15, 0.0], [0.143, 0.12], [0.158, 0.26], [0.18, 0.38], [0.176, 0.45], [0.13, 0.515], [0.058, 0.55], [0, 0.555]];
  const rumpf = teil(oben, new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r!, y!)), 26), hemd);
  rumpf.scale.set(1.12, 1, 0.7);
  teil(oben, new THREE.CylinderGeometry(0.05, 0.058, 0.13, 14), haut, 0, 0.58, 0.005);

  const kopf = gelenk(oben, 0, 0.64, 0.012);
  teil(kopf, new THREE.SphereGeometry(0.105, 24, 18), haut, 0, 0.075, 0).scale.set(0.88, 1.16, 1);
  teil(kopf, new THREE.SphereGeometry(0.111, 24, 16, 0, Math.PI * 2, 0, 2.05), haar, 0, 0.082, -0.012).scale.set(0.9, 1.08, 1);
  teil(kopf, new THREE.SphereGeometry(0.119, 24, 14, 0, Math.PI * 2, 0, 1.42), tuerkis, 0, 0.098, -0.004).scale.set(0.92, 1.02, 1.03);
  // Schirm nach hinten: so sieht man ihn auch.
  const schirm = teil(kopf, new THREE.CylinderGeometry(0.105, 0.105, 0.014, 24, 1, false, Math.PI / 2, Math.PI), tuerkis, 0, 0.108, -0.085);
  schirm.scale.set(0.82, 1, 1.05);
  schirm.rotation.x = -0.2;
  teil(kopf, new THREE.SphereGeometry(0.016, 8, 6), haut, 0, 0.065, 0.107);
  for (const s of [-1, 1]) {
    teil(kopf, new THREE.SphereGeometry(0.023, 10, 8), haut, s * 0.093, 0.07, 0).scale.set(0.5, 1.2, 0.9);
    teil(kopf, new THREE.SphereGeometry(0.0115, 8, 6), dunkel, s * 0.036, 0.088, 0.094);
  }

  // Rucksack: runder Korpus, Fach, Gurte über den Schultern.
  const sack = teil(oben, new THREE.CapsuleGeometry(0.115, 0.17, 8, 20), tuerkis, 0, 0.29, -0.165);
  sack.scale.set(1.06, 1, 0.62);
  teil(oben, new THREE.CapsuleGeometry(0.07, 0.07, 6, 16), stoff(0x0d7f76, 0.75), 0, 0.22, -0.225).scale.set(1.15, 1, 0.5);
  for (const s of [-1, 1]) {
    const gurt = teil(oben, new THREE.TorusGeometry(0.135, 0.016, 8, 24, Math.PI * 1.15), dunkel, s * 0.092, 0.37, -0.005);
    gurt.rotation.set(0, Math.PI / 2, 0);
    gurt.rotation.z = -0.25;
    gurt.scale.set(0.95, 1.1, 1);
  }

  const beine = [-1, 1].map((s) => {
    const h = gelenk(huefte, s * 0.085, -0.02, 0);
    teil(h, glied(0.087, 0.06, 0.42), hose);
    const knie = gelenk(h, 0, -0.42, 0);
    teil(knie, glied(0.062, 0.05, 0.37), hose);
    const fuss = gelenk(knie, 0, -0.41, 0);
    teil(fuss, new THREE.SphereGeometry(0.07, 18, 12), weiss, 0, -0.005, 0.045).scale.set(0.72, 0.68, 1.75);
    teil(fuss, new THREE.CylinderGeometry(0.05, 0.054, 0.07, 14), weiss, 0, 0.03, -0.005);
    const sohle = teil(fuss, new THREE.SphereGeometry(0.072, 18, 8), dunkel, 0, -0.04, 0.045);
    sohle.scale.set(0.76, 0.2, 1.78);
    return { h, knie, fuss };
  });
  const arme = [-1, 1].map((s) => {
    const sch = gelenk(oben, s * 0.183, 0.435, 0);
    teil(sch, glied(0.06, 0.055, 0.15), hemd);
    teil(sch, glied(0.044, 0.038, 0.27), haut);
    const ell = gelenk(sch, 0, -0.27, 0);
    teil(ell, glied(0.039, 0.029, 0.23), haut);
    const hand = teil(ell, new THREE.SphereGeometry(0.041, 14, 10), haut, 0, -0.275, 0.005);
    hand.scale.set(0.72, 1.15, 0.9);
    teil(ell, new THREE.SphereGeometry(0.016, 8, 6), haut, -s * 0.024, -0.262, 0.028).scale.set(0.9, 1.5, 0.9);
    return { sch, ell, s };
  });

  let lauf = 0;
  let luft = 0;
  return {
    gruppe,
    /** Stellt die Haltung aus dem Laufzustand. Kennt keine Regel. */
    stellen(f: Fuss, dt: number, zeit: number) {
      const weich = Math.min(1, dt * 12);
      lauf += (Math.min(1, f.v / RENNEN) - lauf) * weich;
      luft += ((f.amBoden ? 0 : 1) - luft) * Math.min(1, dt * 16);
      gruppe.position.set(f.x, f.y, f.z);
      gruppe.rotation.y = f.blick + Math.PI;
      const geht = Math.min(1, lauf * 4);
      const weit = geht * (0.42 + lauf * 0.5);
      const s = Math.sin(f.phase);
      const c = Math.cos(f.phase);
      const atem = Math.sin(zeit * 1.9) * (1 - geht);
      huefte.position.y = 0.92 - geht * 0.02 - lauf * 0.035 + Math.abs(c) * geht * (0.02 + lauf * 0.035);
      huefte.rotation.set(0, s * weit * 0.16, 0);
      oben.rotation.set(0.02 + lauf * 0.2 + atem * 0.008 + luft * 0.1, -s * weit * 0.3, 0);
      kopf.rotation.set(-lauf * 0.13 - luft * 0.1, s * weit * 0.14, 0);
      beine.forEach((b, i) => {
        const h = i === 0 ? s : -s;
        const heben = i === 0 ? c : -c;
        b.h.rotation.x = -h * weit * (1 - luft) - luft * (i === 0 ? 0.75 : 0.1);
        b.knie.rotation.x = (0.05 + Math.max(0, heben) * weit * 1.55 + geht * 0.12) * (1 - luft) + luft * (i === 0 ? 1.1 : 0.5);
        b.fuss.rotation.x = Math.max(-0.35, -b.h.rotation.x - b.knie.rotation.x + lauf * Math.max(0, heben) * 0.5) * 0.8;
      });
      arme.forEach((a, i) => {
        const h = i === 0 ? s : -s;
        a.sch.rotation.set(h * weit * 0.9 * (1 - luft) - luft * 0.7, 0, a.s * (0.1 + atem * 0.006 + luft * 0.5));
        a.ell.rotation.x = -0.12 - geht * 0.2 - lauf * 1.05 - Math.max(0, -h) * lauf * 0.3 - luft * 0.4;
      });
    },
  };
}
