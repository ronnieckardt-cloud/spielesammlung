import * as THREE from 'three';
import { backen, fbm, rauschen } from './oberflaeche3d';

/**
 * Die Werkstoffe von Rad und Fahrer: Klarlack, eloxiertes Alu, Gummi, Trikotstoff.
 *
 * Alle Bilder (Trikotdruck, Rahmenschrift, Faltenwurf) entstehen im Code. Der Schriftzug ist der Name des
 * Spiels, keine echte Marke.
 */

function bild(b: number, h: number, malen: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  malen(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const TEAL = '#12b3a2';
const PETROL = '#0a3f49';
const NACHT = '#111826';
const WEISS = '#f1f4f6';

/** Trikotrumpf: u = 0 Bauch, 0,25 ferne Seite, 0,5 Rücken, 0,75 nahe Seite; v = 0 Saum, 1 Kragen. */
const trikotBild = () =>
  bild(1024, 512, (c) => {
    const v = c.createLinearGradient(0, 512, 0, 0);
    v.addColorStop(0, NACHT);
    v.addColorStop(0.3, PETROL);
    v.addColorStop(0.62, TEAL);
    v.addColorStop(1, '#19c9b5');
    c.fillStyle = v;
    c.fillRect(0, 0, 1024, 512);
    // Schwünge über beide Flanken.
    for (const [x, sp] of [[256, 1], [768, -1]] as const) {
      c.save();
      c.translate(x, 0);
      c.scale(sp, 1);
      const band = (f: string, a: number, d: number) => {
        c.fillStyle = f;
        c.beginPath();
        c.moveTo(-190, 512 - a);
        c.bezierCurveTo(-60, 512 - a - 30, 40, 512 - a - 150, 200, 512 - a - 190);
        c.lineTo(200, 512 - a - 190 - d);
        c.bezierCurveTo(40, 512 - a - 150 - d, -60, 512 - a - 30 - d * 0.6, -190, 512 - a - d * 0.4);
        c.fill();
      };
      band(WEISS, 88, 30);
      band('#ff5a36', 136, 12);
      c.restore();
    }
    // Rückennummer.
    c.fillStyle = WEISS;
    c.font = '900 150px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('07', 512, 235);
    c.fillStyle = NACHT;
    c.fillRect(0, 0, 1024, 14);
    c.fillRect(0, 496, 1024, 16);
  });

const aermelBild = () =>
  bild(256, 512, (c) => {
    const v = c.createLinearGradient(0, 512, 0, 0);
    v.addColorStop(0, '#19c9b5');
    v.addColorStop(0.42, TEAL);
    v.addColorStop(0.75, PETROL);
    v.addColorStop(1, NACHT);
    c.fillStyle = v;
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = WEISS;
    c.fillRect(0, 268, 256, 26);
    c.fillStyle = '#ff5a36';
    c.fillRect(0, 252, 256, 9);
    c.fillStyle = NACHT;
    c.fillRect(0, 0, 256, 20);
  });

const hosenBild = () =>
  bild(512, 512, (c) => {
    c.fillStyle = '#1b2436';
    c.fillRect(0, 0, 512, 512);
    // Das Knie ist mit robusterem Stoff besetzt, an beiden Seiten läuft ein Streifen hinunter.
    c.fillStyle = '#10151f';
    c.fillRect(0, 190, 74, 120);
    c.fillRect(438, 190, 74, 120);
    for (const x of [128, 384]) {
      c.fillStyle = TEAL;
      c.fillRect(x - 11, 60, 22, 400);
      c.fillStyle = WEISS;
      c.fillRect(x + 15, 60, 5, 400);
    }
    c.fillStyle = '#0c1018';
    c.fillRect(0, 0, 512, 16);
  });

/** Lack des Unterrohrs mit Schriftzug auf beiden Seiten. u läuft um das Rohr, v vom Steuerrohr zum Tretlager. */
const rahmenBild = () =>
  bild(256, 1024, (c) => {
    c.fillStyle = '#c3190f';
    c.fillRect(0, 0, 256, 1024);
    const g = c.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, 'rgba(20,4,6,0.85)');
    g.addColorStop(0.3, 'rgba(20,4,6,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 1024);
    c.fillStyle = WEISS;
    c.font = 'italic 900 112px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // `vorn` ist +z, also die nahe Seite bei u = 0 (Naht) und die ferne bei u = 0,5.
    for (const [x, dreh] of [[0, 1], [256, 1], [128, -1]] as const) {
      c.save();
      c.translate(x, 500);
      c.rotate((dreh * Math.PI) / 2);
      c.scale(1.5, 0.8);
      c.fillText('FLOW', 0, 4);
      c.restore();
    }
  });

const nummernBild = () =>
  bild(128, 128, (c) => {
    c.fillStyle = WEISS;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#ff5a36';
    c.fillRect(0, 0, 128, 24);
    c.fillStyle = NACHT;
    c.font = '900 82px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('07', 64, 104);
  });

export type Stoffe = ReturnType<typeof stoffeBauen>;

export function stoffeBauen(umgebung: THREE.Texture | null) {
  const liste: { stoff: THREE.MeshStandardMaterial; basis: number }[] = [];
  const aufnehmen = <T extends THREE.MeshStandardMaterial>(m: T, spiegelung: number): T => {
    m.envMap = umgebung;
    m.envMapIntensity = spiegelung;
    liste.push({ stoff: m, basis: spiegelung });
    return m;
  };
  const std = (farbe: string, rauheit: number, metall: number, spiegelung = 1, extra: THREE.MeshStandardMaterialParameters = {}) =>
    aufnehmen(new THREE.MeshStandardMaterial({ color: farbe, roughness: rauheit, metalness: metall, ...extra }), spiegelung);
  const lack = (farbe: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    aufnehmen(new THREE.MeshPhysicalMaterial({ color: farbe, roughness: 0.42, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.07, ...extra }), 1);

  // Faltenwurf: lange, weiche Wülste quer zum Körper, darüber feines Gewebe.
  const [faltenHell, falten] = backen(
    (x, y) => 0.75 * Math.pow(1 - Math.abs(fbm(x + 0.12 * fbm(x, y, 3, 4, 3), y * 1, 4, 8, 3) * 2 - 1), 2.2) + 0.1 * rauschen(x, y, 96, 3),
    (h) => 0.98 + h * 0.4,
    2.2,
  );
  falten.repeat.set(2, 2);
  const stoffig = (map: THREE.Texture | null, farbe = '#ffffff', staerke = 0.75) =>
    std(farbe, 0.82, 0, 0.75, { map, normalMap: falten, normalScale: new THREE.Vector2(staerke, staerke) });

  const rahmenTex = rahmenBild();

  const rad = {
    rahmen: lack('#c3190f'),
    unterrohr: lack('#ffffff', { map: rahmenTex }),
    rahmenDunkel: lack('#1c1a1e', { roughness: 0.5 }),
    akzent: std('#14c2ad', 0.28, 0.75, 1.1),
    /** Standrohre: goldbraun beschichtet, wie bei hochwertigen Gabeln. */
    standrohr: std('#a9783a', 0.16, 1, 1.25),
    chrom: std('#d4d8de', 0.16, 1, 1.2),
    gabel: lack('#16181c', { roughness: 0.35, metalness: 0.4 }),
    schwarzMetall: std('#202328', 0.38, 0.85, 1),
    alu: std('#9aa0a8', 0.3, 1, 1.1),
    gummi: std('#1a1a1c', 0.92, 0, 0.55),
    profil: std('#1f1f22', 0.95, 0, 0.5),
    felge: std('#1b1d21', 0.3, 0.7, 1.1),
    felgenRing: std('#14c2ad', 0.35, 0.5, 1),
    speiche: std('#c9ced4', 0.25, 1, 1.2),
    scheibe: std('#a7adb5', 0.28, 1, 1.2, { side: THREE.DoubleSide }),
    kette: std('#8d8f92', 0.34, 1, 1.1),
    sattel: std('#121317', 0.48, 0, 0.8),
    griff: std('#15161a', 0.85, 0, 0.5),
    feder: std('#ff5a36', 0.36, 0.35, 1),
    schrift: std('#f1f4f6', 0.5, 0, 0.8),
    nummer: std('#ffffff', 0.5, 0, 0.8, { map: nummernBild() }),
    kabel: std('#0d0e11', 0.5, 0, 0.7),
  };

  const fahrer = {
    trikot: stoffig(trikotBild(), '#ffffff', 0.9),
    aermel: stoffig(aermelBild(), '#ffffff', 0.7),
    hose: stoffig(hosenBild(), '#ffffff', 1),
    hosenboden: stoffig(null, '#1b2436', 1),
    haut: std('#c98d68', 0.55, 0, 0.7),
    halstuch: stoffig(null, '#0c1018', 0.6),
    handschuh: std('#15181f', 0.7, 0, 0.7),
    handschuhHell: std('#14b3a2', 0.55, 0, 0.7),
    schuh: std('#22262e', 0.6, 0, 0.8),
    schuhHell: std('#e8ecef', 0.45, 0, 0.8),
    sohle: std('#b08a5a', 0.85, 0, 0.6),
    helm: lack('#eef1f3', { roughness: 0.3, metalness: 0 }),
    helmFarbe: lack('#0fa392', { roughness: 0.3, metalness: 0.1 }),
    helmDunkel: lack('#10151f', { roughness: 0.45, metalness: 0.1 }),
    akzent: lack('#ff5a36', { roughness: 0.3, metalness: 0 }),
    dunkel: std('#07080b', 0.7, 0, 0.5),
    brille: std('#14171d', 0.45, 0, 0.9),
    linse: aufnehmen(
      new THREE.MeshPhysicalMaterial({ color: '#2b1608', roughness: 0.04, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 420] }),
      1.7,
    ),
  };

  return {
    rad,
    fahrer,
    /** Setzt die Umgebung, die sich in allem spiegelt, und wie stark. */
    spiegeln: (tex: THREE.Texture | null, faktor: number) => {
      for (const { stoff, basis } of liste) {
        if (stoff.envMap !== tex) {
          stoff.envMap = tex;
          stoff.needsUpdate = true;
        }
        stoff.envMapIntensity = basis * faktor;
      }
    },
    freigeben: () => {
      faltenHell.dispose();
      falten.dispose();
      for (const { stoff } of liste) {
        stoff.map?.dispose();
        stoff.dispose();
      }
    },
  };
}
