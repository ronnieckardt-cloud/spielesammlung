import * as THREE from 'three';
import { bodenHoehe } from './stadt';
import { heldBauen, heldVorbereiten } from './held3d';
import { outfitAus, type Outfit } from './kleider';
import { helm, lack, modell } from './raeder';
import { radBauen } from './rad3d';
import { raumBei } from './raeume';
import type { FreundBild } from './freunde';

/** Freunde in der Stadt: dieselbe Figur wie Flo in ihren eigenen Sachen, darüber der Name und, wenn sie grüßen, eine Sprechblase. */
type Uni = NonNullable<Parameters<typeof heldBauen>[1]>;
const PLAETZE = 3;
/** Ab hier genügt der Name. */
const SICHTBAR = 170;
const [BREIT, HOCH] = [512, 208];

function schildBauen(szene: THREE.Scene) {
  const c = document.createElement('canvas'); c.width = BREIT; c.height = HOCH;
  const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.generateMipmaps = false; bild.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bild, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  s.center.set(0.5, 0); s.renderOrder = 30; s.visible = false; szene.add(s);
  let steht = '';
  const pille = (g: CanvasRenderingContext2D, text: string, y: number, h: number, grund: string, schrift: string, groesse: number, punkt: boolean) => {
    g.font = `900 ${groesse}px system-ui, sans-serif`; let t = text; while (g.measureText(t).width > BREIT - 110 && t.length > 3) t = `${t.slice(0, -2)}…`;
    const b = g.measureText(t).width + (punkt ? 84 : 52); const x = (BREIT - b) / 2;
    g.fillStyle = grund; g.beginPath(); g.roundRect(x, y, b, h, h / 2); g.fill();
    if (punkt) { g.fillStyle = '#6fe39a'; g.beginPath(); g.arc(x + 32, y + h / 2, 13, 0, 7); g.fill(); }
    g.fillStyle = schrift; g.textBaseline = 'middle'; g.fillText(t, x + (punkt ? 58 : 26), y + h / 2 + 3);
  };
  return {
    s,
    zeigen(name: string, gruss: string | null) {
      const k = `${name}|${gruss ?? ''}`; if (k === steht) return; steht = k;
      const g = c.getContext('2d')!; g.clearRect(0, 0, BREIT, HOCH);
      pille(g, name, 126, 72, 'rgba(8,24,34,.86)', '#ffffff', 42, true);
      if (gruss) { pille(g, gruss, 14, 84, '#ffffff', '#10212b', 48, false); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(BREIT / 2 - 16, 94); g.lineTo(BREIT / 2 + 16, 94); g.lineTo(BREIT / 2, 118); g.fill(); }
      bild.needsUpdate = true;
    },
    weg() { bild.dispose(); s.material.dispose(); },
  };
}

export function freundeZeigen(szene: THREE.Scene, u: Uni) {
  type Figur = { kleid: string; held: ReturnType<typeof heldBauen>; rad: ReturnType<typeof radBauen> | null };
  const plaetze = Array.from({ length: PLAETZE }, () => ({ name: '', figur: null as Figur | null, laedt: '', fertig: null as { kleid: string; outfit: Outfit } | null, schild: schildBauen(szene) }));
  const fleckStoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; void main(){ gl_FragColor = vec4(0., 0., 0., .7 * pow(max(0., 1. - length(q)), 1.4)); }' });
  const flecken = plaetze.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), fleckStoff); m.visible = false; szene.add(m); return m; });
  const alt: { aufraeumen(): void }[] = [];
  let weg = false;
  const ablegen = (p: (typeof plaetze)[number]) => { const f = p.figur; if (!f) return; szene.remove(f.held.wurzel); alt.push(f.held); if (f.rad) { szene.remove(f.rad.wurzel); alt.push(f.rad); } p.figur = null; };
  return {
    stellen(liste: readonly FreundBild[], auge: THREE.Vector3, hier: { x: number; z: number }, uhr: number, dt: number, ruhig: boolean, klassisch: boolean) {
      // Der Vorige geht erst nach einem Bild: Bis dahin leihen sich beide dieselben übersetzten Oberflächen.
      for (const q of alt.splice(0)) q.aufraeumen();
      const raum = raumBei(hier.x, hier.z);
      const nah = liste.filter((q) => raumBei(q.held.x, q.held.z) === raum).map((q) => ({ q, d: Math.hypot(q.held.x - auge.x, q.held.y - auge.y, q.held.z - auge.z) })).sort((a, b) => a.d - b.d).slice(0, PLAETZE);
      for (const p of plaetze) if (p.name && !nah.some((w) => w.q.name === p.name)) { ablegen(p); p.name = ''; p.fertig = null; }
      for (const w of nah) if (!plaetze.some((p) => p.name === w.q.name)) { const p = plaetze.find((x) => !x.name); if (p) p.name = w.q.name; }
      plaetze.forEach((p, i) => {
        const w = nah.find((x) => x.q.name === p.name); const s = p.schild.s; flecken[i]!.visible = false;
        if (!w) { s.visible = false; return; }
        const { q, d } = w; const h = q.held; const a = q.aufzug;
        const kleid = JSON.stringify([a, !!h.rad]);
        if (d < SICHTBAR && p.figur?.kleid !== kleid && p.laedt !== kleid && p.fertig?.kleid !== kleid) {
          p.laedt = kleid; const hut = helm(a.helm); const outfit: Outfit = { ...outfitAus(a.an), ...(h.rad ? { kopf: 'radhelm' as const, kopfton: hut.farbe, kopf2: hut.zwei } : {}) };
          void heldVorbereiten(outfit).then(() => { if (!weg && p.laedt === kleid) { p.laedt = ''; p.fertig = { kleid, outfit }; } }, () => { p.laedt = ''; });
        }
        if (p.fertig && p.fertig.kleid === kleid && p.figur?.kleid !== kleid) {
          ablegen(p); const held = heldBauen(p.fertig.outfit, u); const rad = h.rad ? radBauen(modell(a.rad), lack(a.lack), u, a.teile) : null;
          szene.add(held.wurzel); if (rad) szene.add(rad.wurzel); p.figur = { kleid, held, rad };
        }
        const f = p.figur; const zeigt = !!f && d < SICHTBAR && !!f.rad === !!h.rad;
        if (f) { f.held.wurzel.visible = zeigt && d > 0.8; if (f.rad) f.rad.wurzel.visible = zeigt; }
        if (f && zeigt) {
          const zusatz = { traegt: false, aua: 0, ruhig, ...q.gestik, winkt: q.winkt, flach: klassisch, lacht: !!q.gruss };
          const sitz = h.rad && f.rad ? f.rad.stellen(h, q.gestik.trick, dt) : null;
          if (sitz && h.rad!.liegt <= 0) f.held.stellen(h, { ...zusatz, trick: null, sitz }, dt, uhr + 3 + i);
          else f.held.stellen(sitz ? { ...h, x: h.x + Math.sin(h.blick) * 0.7, z: h.z - Math.cos(h.blick) * 0.7, modus: 'boden', dauer: 9 } : h, zusatz, dt, uhr + 3 + i);
          f.held.fein(d < 4);
          const boden = bodenHoehe(h.x, h.z, h.y + 0.5); const ab = h.y - boden; const m = flecken[i]!;
          m.visible = ab < 25 && (h.modus === 'boden' || h.modus === 'luft' || h.modus === 'ueber') && boden > -2; m.position.set(h.x, boden + 0.045, h.z); m.scale.setScalar(1 + ab * 0.05);
        }
        p.schild.zeigen(q.name, q.gruss);
        s.visible = true; s.position.set(h.x, h.y + (h.modus === 'schwimmt' ? 0.9 : h.rad ? 2.15 : 1.85), h.z);
        const g = Math.max(0.9, Math.min(d, 900) * 0.13); s.scale.set((g * BREIT) / HOCH, g, 1);
      });
    },
    aufraeumen() { weg = true; for (const p of plaetze) { ablegen(p); p.schild.weg(); } for (const q of alt.splice(0)) q.aufraeumen(); fleckStoff.dispose(); for (const m of flecken) m.geometry.dispose(); },
  };
}
