import * as THREE from 'three';
import { TISCHE } from './dinge';
import { menschenNah, wagenNah, type Haltung, type Wagen } from './leben';
import { leuteBauen, statueForm } from './leute3d';
import { PERSONEN, personOrt, type PersonId } from './personen';
import { P, type AblaufName } from './posen';
import type { Uni } from './stoffe3d';
import { DARSTELLER, EINWOHNER } from './typen';
import { pferdBein, pferdRumpf, wagenBauen } from './wagen3d';
import { M } from './ding3d';
import { Form } from './form3d';

/** Setzt Leute, Wagen und Berühmtheiten in die Stadt und lässt sie auf Flo reagieren. */
const ABLAUF: Record<Haltung, AblaufName> = { geht: 'gehtEcht', steht: 'stehtEcht', redet: 'redet', schaut: 'schaut', sitzt: 'sitzt' };
/** Jeder geht und steht auf seine Art; wer es eilig hat, geht flott. */
const GAENGE = ['gehtEcht', 'gehtTaschen', 'gehtWeit', 'gehtLocker', 'gehtHandy', 'gehtStolz', 'gehtLocker'] as const satisfies readonly AblaufName[];
const STAENDE = ['stehtEcht', 'stehtTaschen', 'stehtArme', 'stehtHandy', 'stehtEcht'] as const satisfies readonly AblaufName[];
const BERUF: Partial<Record<PersonId, AblaufName>> = { Rosi: 'grillt', Liszt: 'spielt', Elli: 'stehtEcht', Mika: 'handy', 'Anna Amalia': 'stehtEcht' };
type Ort = { x: number; y: number; z: number };
/** Wer gerade eine Szene spielt: steht dort, wo die Geschichte ihn braucht. */
export type Auftritt = { id: string; ort: Ort; redet: boolean; nr?: number; ablauf?: AblaufName; blick?: number; /** Fester Stand im Ablauf statt laufender Uhr: für einen einzelnen Schlag. */ bild?: number; tempo?: number; /** Dreht die ganze Figur um die Hüfte. */ dreh?: { um: 'x' | 'y' | 'schraeg'; w: number } };

export function lebenBauen(szene: THREE.Scene, u: Uni, dingStoff: THREE.Material) {
  const leute = leuteBauen(szene, u);
  const wagen = wagenBauen(szene, dingStoff);
  const zeit = (a: AblaufName, uhr: number, versatz: number) => uhr * leute.ab[a].takt + versatz * 7.3;
  /** Seit wann jemand staunt; so klatscht die Straße nicht auf einen Schlag los. */
  let jubel = 0;
  return {
    leute,
    vorbereiten: leute.vorbereiten,
    beeindruckt() { jubel = 3; },
    stellen(h: Ort & { vy: number; modus: string }, k: THREE.Vector3, blick: { x: number; z: number }, alle: readonly Wagen[], uhr: number, dt: number, voll: number, auftritte: readonly Auftritt[], /** Wen man gerade in Ruhe sehen soll: Zwischen Kamera und diesen Leuten läuft niemand durchs Bild. */ gasse: readonly Ort[] = [], spricht: string | null = null) {
      jubel = Math.max(0, jubel - dt);
      leute.anfang();
      const nah = wagenNah(alle, h, 40);
      const sicht = (x: number, z: number, r: number) => { const [dx, dz] = [x - k.x, z - k.z]; const d = Math.hypot(dx, dz); if (d < 1.4 && k.y < h.y + 4) return -1; /* sonst füllt ein Hinterkopf das Bild */ return d < r || (dx * blick.x + dz * blick.z) / d > 0.42 ? d : -1; };
      const stoert = (x: number, z: number) => gasse.some((q) => { const [ax, az] = [q.x - k.x, q.z - k.z]; const t = Math.max(0, Math.min(1, ((x - k.x) * ax + (z - k.z) * az) / (ax * ax + az * az || 1))); return Math.hypot(x - k.x - ax * t, z - k.z - az * t) < 0.55 + 0.55 * t; });
      for (const m of menschenNah(h, uhr, 92, voll, nah)) {
        if (gasse.length && stoert(m.x, m.z)) continue;
        const d = sicht(m.x, m.z, 7);
        if (d < 0) continue;
        const t = EINWOHNER[(m.nr * 7 + (m.nr >> 3)) % EINWOHNER.length]!;
        // Wer am Stock geht, braucht seine Hände, und ein Kleid macht keine Riesenschritte.
        const stock = t.id === 'opa' || t.id === 'oma';
        let a: AblaufName = m.haltung === 'geht' ? (stock || t.id === 'kleid' ? 'gehtEcht' : m.tempo > 1.36 ? 'gehtFlott' : GAENGE[m.nr % GAENGE.length]!) : m.haltung === 'steht' ? (stock ? 'stehtEcht' : STAENDE[m.nr % STAENDE.length]!) : ABLAUF[m.haltung];
        let wohin = m.blick;
        const dh = Math.hypot(m.x - h.x, m.z - h.z);
        // Wer steht, schaut dem Springer nach; einer zeigt hinauf, einer filmt, und nach einem Kunststück jubeln sie.
        if (m.haltung !== 'geht' && m.haltung !== 'sitzt' && dh < 30 && (h.y > m.y + 3 || (h.y > m.y + 1.4 && ['luft', 'kante', 'wand', 'stange'].includes(h.modus)))) { a = jubel > 0 && m.nr % 3 !== 0 ? 'jubelt' : m.nr % 5 === 1 ? 'handy' : m.nr % 5 === 2 ? 'staunt' : 'schautHoch'; wohin = Math.atan2(h.z - m.z, h.x - m.x); }
        else if (m.haltung === 'schaut' && m.nr % 3 === 0) a = 'handy';
        else if (m.haltung === 'geht' && jubel > 1 && dh < 14 && m.nr % 2) { a = 'jubelt'; wohin = Math.atan2(h.z - m.z, h.x - m.x); }
        // Ein Schritt ist so lang wie der Weg: Kein Fuß rutscht.
        const bild = m.haltung === 'geht' && a !== 'jubelt' ? (uhr + m.nr * 3.1) * m.tempo * leute.ab[a].takt / t.groesse : zeit(a, uhr, m.nr);
        leute.setzen(t.id, m.x, m.y, m.z, wohin, a, bild, m.nr, d, 0.96 + (m.nr % 5) * 0.02);
      }
      TISCHE.forEach((s, i) => { if (Math.abs(s.x - h.x) > 80 || Math.abs(s.z - h.z) > 80 || (i * 7) % 10 > voll * 7) return; const d = sicht(s.x, s.z, 6); if (d < 0) return; const t = EINWOHNER[(i * 3 + 1) % EINWOHNER.length]!; const g = 0.96; leute.setzen(t.kopf ? 'student' : t.id, s.x, s.y + (s.hoch - 0.46 * t.groesse * g), s.z, s.blick, 'sitzt', zeit('sitzt', uhr, i), i * 5, d, g); });
      for (const m of wagen.stellen(h, alle)) { const d = Math.hypot(m.x - k.x, m.z - k.z); leute.setzen(m.kutscher ? 'Kutscher' : (['frau', 'opa', 'kleid', 'mann', 'oma', 'tourist'] as const)[m.nr % 6]!, m.x, m.y, m.z, m.blick, m.kutscher ? 'lenkt' : 'sitzt', zeit('sitzt', uhr, m.nr), m.nr, d); }
      for (const p of PERSONEN) {
        if (auftritte.some((a) => a.id === p.id)) continue;
        const o = personOrt(p, uhr);
        const d = sicht(o.x, o.z, 8);
        if (d < 0 || d > 120) continue;
        const dh = Math.hypot(o.x - h.x, o.z - h.z);
        const nahe = dh < 5 && Math.abs(h.y - o.y) < 2.5;
        const a: AblaufName = o.geht && !nahe ? 'gehtEcht' : nahe ? 'redet' : BERUF[p.id] ?? 'stehtEcht';
        const t = DARSTELLER[p.id];
        leute.setzen(p.id, o.x, o.y, o.z, nahe ? Math.atan2(h.z - o.z, h.x - o.x) : o.blick, a, a === 'gehtEcht' ? (uhr * (p.tempo ?? 1) * leute.ab.gehtEcht.takt) / t.groesse : zeit(a, uhr, 1), 0, d, 1, undefined, spricht === p.id);
      }
      for (const a of auftritte) { const d = Math.hypot(a.ort.x - k.x, a.ort.z - k.z); const ab = a.ablauf ?? (a.redet ? 'redet' : 'stehtEcht'); leute.setzen(a.id, a.ort.x, a.ort.y, a.ort.z, a.blick ?? Math.atan2(h.z - a.ort.z, h.x - a.ort.x), ab, a.bild ?? zeit(ab, uhr * (a.tempo ?? 1), a.nr ?? 0), a.nr ?? 0, d, 1, a.dreh, spricht === a.id); }
      leute.fertig();
    },
    aufraeumen() { leute.aufraeumen(); wagen.aufraeumen(); },
  };
}

/** Die Denkmäler: Goethe und Schiller, der Herzog zu Pferd, Neptun auf dem Marktbrunnen, Herder. */
export function denkmaelerBauen(szene: THREE.Scene, stoff: THREE.Material): { netze: THREE.Mesh[]; fertig: Promise<unknown> } {
  const [bronze, sandstein] = ['#5b4a2f', '#c2b496'];
  const netze: THREE.Mesh[] = [];
  const fertig: Promise<unknown>[] = [];
  // Die Figuren rechnet ein Nebenprozess; bis sie da sind, steht der Sockel leer.
  const setzen = (g: THREE.BufferGeometry | Promise<THREE.BufferGeometry>, x: number, y: number, z: number, blick: number, s: number, dx = 0, dz = 0) => { const n = new THREE.Mesh(g instanceof THREE.BufferGeometry ? g : new THREE.BufferGeometry(), stoff); if (g instanceof Promise) { n.visible = false; fertig.push(g.then((q) => { n.geometry = q; n.visible = true; })); } const [c, si] = [Math.cos(blick), Math.sin(blick)]; n.position.set(x + c * dz + si * dx, y, z + si * dz - c * dx); n.rotation.y = Math.PI / 2 - blick; n.scale.setScalar(s); n.castShadow = n.receiveShadow = true; n.updateMatrix(); n.matrixAutoUpdate = false; netze.push(n); szene.add(n); return n; };
  const ohne = <T extends { extras?: unknown }>(t: T): T => { const q = { ...t }; delete q.extras; return q; };
  // Beide halten den Kranz; Goethes Linke liegt auf Schillers Schulter. Vom Theater weg, zum Platz hin.
  const [x, y, z, b] = [-286, 2.6, 0, 0];
  setzen(statueForm(ohne({ ...DARSTELLER.Goethe, leib: { ...DARSTELLER.Goethe.leib, haar: 'kurz' } }), P({ rumpf: -0.02, kopfdreh: 0.12, nick: -0.04, al: [-0.35, 1.02, -0.35], ar: [-0.28, 0.12, -0.75], bl: [-0.1, 0.05, 0.14], br: [0.02, 0.05, 0.03] }), M.bronze, bronze, 0.62), x, y, z, b, 1.78, -0.62);
  setzen(statueForm(ohne(DARSTELLER.Schiller), P({ rumpf: -0.03, kopfdreh: -0.18, nick: -0.2, al: [0.05, 0.14, -0.35], ar: [-0.42, -0.05, -0.85], bl: [0.02, 0.05, 0.03], br: [-0.16, 0.05, 0.22] }), M.bronze, bronze, 0.62), x, y, z, b, 1.78, 0.62);
  { const f = new Form(); f.marke = M.bronze; f.rein(new THREE.TorusGeometry(0.17, 0.035, 7, 22), bronze, [0, 0, 0], [0.3, 0, 0]); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.28; f.rein(new THREE.SphereGeometry(0.05, 6, 4), bronze, [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0], [0, 0, a + 0.8], [0.5, 1.2, 0.4]); } setzen(f.fertig(), x, y + 1.72, z, b, 1.5, -0.05, 0.62); }
  setzen(statueForm(ohne({ ...DARSTELLER.Liszt, leib: { ...DARSTELLER.Liszt.leib, haar: 'lang', breit: 1.05 } }), P({ nick: -0.05, al: [-0.3, 0.15, -1.1], ar: [-0.5, 0.2, -0.7], bl: [-0.12, 0.05, 0.16] }), M.bronze, bronze, 0.9), -66, 2, -136, Math.PI / 2, 1.42);
  // Neptun mit Dreizack und Fisch
  setzen(statueForm({ ...DARSTELLER.Kolja, leib: { ...DARSTELLER.Kolja.leib, oben: 'tank', unten: 'kurz', haar: 'lang', bauch: 0 }, kost: 0, extras: [] }, P({ rumpf: -0.04, dreh: 0.2, kopfdreh: -0.3, nick: 0.12, al: [0.1, 0.35, -0.9], ar: [-1.35, 0.35, -0.75], bl: [-0.35, 0.1, 0.55], br: [0.05, 0.08, 0.04] }), M.stein, sandstein, 0.9), 2, 1.7, -15, Math.PI / 2, 1.25);
  { const f = new Form(); f.marke = M.stein; f.rolle(0.42, 0.62, 1.2, sandstein, [0, 0.6, 0], [0, 0, 0], 12).kasten(0, 1.13, 0, 1.05, 0.16, 1.05, sandstein); for (let i = 0; i < 4; i++) f.kugel(0.14, sandstein, [Math.cos(i * 1.57) * 0.52, 0.72, Math.sin(i * 1.57) * 0.52], [1.2, 0.8, 1.2]); f.marke = M.bronze; f.rolle(0.022, 0.022, 2.5, bronze, [-0.62, 2.1, 0.62], [0, 0, 0], 7).kasten(-0.62, 3.3, 0.62, 0.36, 0.04, 0.04, bronze); for (const s of [-0.16, 0, 0.16]) f.rolle(0.008, 0.02, 0.32, bronze, [-0.62 + s, 3.46, 0.62], [0, 0, 0], 6); setzen(f.fertig(), 2, 0.55, -15, Math.PI / 2, 1); }
  // Carl August zu Pferd
  { const f = new Form(); pferdRumpf(f, bronze, bronze, M.bronze); const fell = bronze; for (const [bx, bz, w1, w2, h] of [[0.46, 0.15, 0.05, 0, 0], [0.46, -0.15, 0.75, -0.65, 0], [-0.6, 0.15, 0.2, -0.05, 1], [-0.6, -0.15, -0.25, -0.35, 1]] as const) { for (const oben of [true, false]) { const g = new Form(); pferdBein(g, fell, fell, oben, h === 1, M.bronze); const o = oben ? [bx, 1.03, bz] : [bx + Math.sin(w1) * 0.5, 1.03 - Math.cos(w1) * 0.5, bz]; const q = g.fertig(); f.marke = M.bronze; f.rein(q.clone(), fell, o as [number, number, number], [0, 0, oben ? w1 : w2]); q.dispose(); } } setzen(f.fertig(), 82, 2.8, 44, 0, 1.35).rotation.y = 0; const n = netze.at(-1)!; n.updateMatrix();
    setzen(statueForm(ohne({ ...DARSTELLER.Goethe, leib: { ...DARSTELLER.Goethe.leib, haar: 'kurz' } }), P({ sitz: 1.5, rumpf: -0.02, nick: -0.05, al: [-0.65, 0.12, -0.9], ar: [-0.3, 0.3, -0.6], bl: [-0.75, 0.42, 1.0], br: [-0.75, 0.42, 1.0] }), M.bronze, bronze, 1), 81.9, 2.95, 44, 0, 1.3); }
  return { netze, fertig: Promise.all(fertig) };
}
