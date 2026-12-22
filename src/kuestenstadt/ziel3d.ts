import * as THREE from 'three';
import { TOR_RADIUS, ZONE_RADIUS } from './auftrag';
import { bodenhoehe } from './ort';

/** Was die Szene von einem Auftrag zeigt. Kennt keine Regel, nur Plätze. */
export type Markierung = { x: number; z: number; art: 'zone' | 'tor'; quer: boolean };

/**
 * Markierungen in der Welt: die **Zone** (Ring am Boden mit Lichtsäule, hier wird angehalten) und das
 * **Tor** (leuchtender Bogen, hier wird durchgefahren). Zwei Formen, nicht nur zwei Farben.
 * Das übernächste Tor steht blass dahinter, damit man die Linie schon vorher legen kann.
 */
export function zieleBauen(szene: THREE.Scene) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 128);
  v.addColorStop(0, 'rgba(255,255,255,0)');
  v.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = v;
  g.fillRect(0, 0, 4, 128);
  const verlauf = new THREE.CanvasTexture(c);

  const stoff = (farbe: number, deckung: number, karte?: THREE.Texture) =>
    new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: deckung, map: karte ?? null, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const netz = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, in_: THREE.Group) => {
    const n = new THREE.Mesh(geo, m);
    n.position.y = y;
    in_.add(n);
    return n;
  };

  const zone = new THREE.Group();
  const bernstein = 0xffb01f;
  const ringG = new THREE.RingGeometry(ZONE_RADIUS - 0.45, ZONE_RADIUS, 48);
  ringG.rotateX(-Math.PI / 2);
  netz(ringG, stoff(bernstein, 0.95), 0.06, zone);
  const flaecheG = new THREE.CircleGeometry(ZONE_RADIUS - 0.45, 40);
  flaecheG.rotateX(-Math.PI / 2);
  netz(flaecheG, stoff(bernstein, 0.22), 0.05, zone);
  netz(new THREE.CylinderGeometry(ZONE_RADIUS, ZONE_RADIUS, 2.6, 48, 1, true), stoff(bernstein, 0.55, verlauf), 1.36, zone);
  // Weithin sichtbar, auch hinter Autos: schmale Lichtsäule.
  netz(new THREE.CylinderGeometry(0.7, 0.7, 26, 16, 1, true), stoff(bernstein, 0.6, verlauf), 13, zone);
  szene.add(zone);

  const torBauen = (deckung: number) => {
    const t = new THREE.Group();
    const r = TOR_RADIUS - 0.3;
    const bogen = new THREE.TorusGeometry(r, 0.2, 10, 40, Math.PI);
    netz(bogen, stoff(0x2fe6d2, deckung), 1.1, t);
    for (const s of [-1, 1]) {
      const p = netz(new THREE.CylinderGeometry(0.2, 0.26, 1.2, 12), stoff(0xffffff, deckung), 0.55, t);
      p.position.x = s * r;
    }
    const vorhang = new THREE.CircleGeometry(r, 32, 0, Math.PI);
    netz(vorhang, stoff(0x2fe6d2, deckung * 0.13), 1.1, t);
    szene.add(t);
    return t;
  };
  const tore = [torBauen(1), torBauen(0.32)];

  return (marken: readonly Markierung[], zeit: number, ruhig: boolean) => {
    zone.visible = false;
    for (const t of tore) t.visible = false;
    marken.slice(0, 2).forEach((m, i) => {
      if (m.art === 'zone') {
        if (i > 0) return;
        zone.visible = true;
        zone.position.set(m.x, Math.max(0, bodenhoehe(m.x, m.z)), m.z);
        // Atmet langsam (0,5 Hz), damit das Auge es findet.
        zone.scale.setScalar(ruhig ? 1 : 1 + Math.sin(zeit * Math.PI) * 0.025);
      } else {
        const t = tore[i]!;
        t.visible = true;
        t.position.set(m.x, bodenhoehe(m.x, m.z), m.z);
        t.rotation.y = m.quer ? Math.PI / 2 : 0;
      }
    });
  };
}
