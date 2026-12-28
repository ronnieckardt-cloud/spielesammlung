import * as THREE from 'three';
import { AUGE, FLO, GELENK as G, KNOCHEN, KURZHOSE, type Leib } from './anatomie';
import { TREIBT, type Held } from './bewegung';
import { HAEUSER } from './stadt';
import { spiegel } from './wasser';
import { auflegen, laeufer, springer } from './aufnahme';
import { floDeckung, floSchlag, floTreffer } from './raufposen';
import { FEDER_NEU, federTakt } from './federkraft';
import { figurLage } from './figurlage';
import type { TrickArt } from './tricks';
import { Form } from './form3d';
import { floAugen, floHaar } from './flo3d';
import { floGesicht } from './gesicht3d';
import { haarStoff, hosenStoff, hutStoff, oberStoff, ruckStoff, schuhStoff } from './kleidung3d';
import { felder, netzAus, teilNetz, type Teil } from './mensch3d';
import { naehen } from './werkstatt';
import type { Outfit } from './kleider';
import type { Radsitz } from './rad3d';
import type { Uni } from './stoffe3d';

/**
 * Flo: ein Junge in Straßenklamotten, die man im Kleiderschrank zusammenstellt.
 *
 * Der Körper ist aus weichen Volumen modelliert (`anatomie.ts`) und hängt als eine Haut an einem Skelett. An Schulter, Ellbogen,
 * Leiste und Knie sitzt je ein **halbes Gelenk**, das nur halb mitdreht: So rundet sich der Stoff, statt einzuknicken.
 *
 * Vorn ist +z, die rechte Hand liegt bei −x. Drehung um x: Rumpf vor = plus, Arm oder Bein vor = minus.
 */
type D3 = [number, number, number];
/** Abspreizen eines **erhobenen** Arms: Über dem Kopf kehrt sich die Seite um, positive Werte führten die Hände wie an einem Seil zusammen. */
const ARM_AUF = -0.3;
const v3k = new THREE.Vector3();
type Haltung = { rumpf: number; dreh: number; kopf: number; al: D3; ar: D3; bl: D3; br: D3; tief: number; kipp: number };
/** Wie weit er unter die Lage getaucht ist, in der er oben schwimmt. */
const spiegelTief = (h: Held) => { const s = spiegel(h.x, h.z); return s === null ? 0 : s - TREIBT - h.y; };
const unterBruecke = (h: Held) => HAEUSER.some((q) => q.art === 'bruecke' && Math.abs(q.x - h.x) < 14 && Math.abs(q.z - h.z) < 14 && ((h.x - q.x) * -q.s + (h.z - q.z) * q.c) ** 2 < (q.t / 2 + 1.8) ** 2);
const H = (o: Partial<Haltung>): Haltung => ({ rumpf: 0, dreh: 0, kopf: 0, al: [0, 0.14, -0.2], ar: [0, 0.14, -0.2], bl: [0, 0.05, 0.05], br: [0, 0.05, 0.05], tief: 0, kipp: 0, ...o });
const FELDER = ['rumpf', 'dreh', 'kopf', 'tief', 'kipp'] as const;
const GLIEDER = ['al', 'ar', 'bl', 'br'] as const;
export type Zusatz = { traegt: boolean; /** Winkt mit der rechten Hand, solange er steht. */ winkt?: boolean; /** Klassischer Parkour: Die Spiralen bleiben in der Sohle, sie leuchtet nicht. */ flach?: boolean; /** Weniger Bewegung: kein Strecken und Stauchen. */ ruhig?: boolean; aua: number; /** Tief eingeknickt nach einer harten Landung, 1 bis 0. */ hart?: number; /** Rest eines Saltos und einer Rolle, 1 bis 0. */ salto: number; rolle: number; trick: { art: TrickArt; t: number; seite: number } | null; /** Auf dem Rad: wo Hände, Füße und Hüfte hingehören. */ sitz?: Radsitz | null; /** Offenes Lachen statt Lächeln: im Gespräch, beim Feiern, in der Umkleide. */ lacht?: boolean; /** Spricht gerade: Der Mund bewegt sich. */ redet?: boolean; /** Mitten in einer Rauferei: der wievielte Schlag überhaupt, welcher der Folge, ob er etwas in der Hand hält, und von welcher Seite er zuletzt getroffen wurde. */ rauf?: { hiebe: number; griff: number; ding: boolean; seite?: number; /** Waffenmodus: Er hält einen Blaster, im Anschlag oder locker vor sich. */ blaster?: 'zielt' | 'traegt'; /** Nur zum Prüfen: Sekunden seit dem Schlag. */ seit?: number } | null };
const HAUTTON = '#e4b498';
const HAAR = '#6d5340';
/** Größe der Figur und des Kopfes gegenüber dem erwachsenen Grundmaß: Kinder haben verhältnismäßig große Köpfe. */
const GROESSE = 0.86;
const KOPF = 1.215;
/** Schmale Schultern: Um so viel rücken die Arme nach innen. */
const SCHMAL = 0.03;
const FEIN: Record<Teil, number> = { kopf: 0.0042, hand: 0.0046, oben: 0.0085, unten: 0.0085, bein: 0.008, schuh: 0.0052, haar: 0.0045, hut: 0.0025, ruck: 0.0078 };
/** Beim Spielen ist der Kopf keine sechzig Bildpunkte groß: Dort genügt ein gröberes Netz, das feine gibt es im Gespräch und in der Umkleide. */
const GROB = { kopf: 0.0092, hut: 0.0055 } as const;
/** Fertige Netze: Ein Kleiderwechsel oder ein zweiter Besuch rechnet nichts noch einmal. */
const NETZE = new Map<string, THREE.BufferGeometry>();
const leibVon = (o: Outfit): Leib => ({ ...FLO, oben: o.oben, unten: o.unten });
const kennung = (teil: Teil, o: Outfit) => teil === 'hut' ? `hut-${o.kopf}` : teil === 'oben' || teil === 'hand' || teil === 'ruck' ? `${teil}-${o.oben}` : teil === 'unten' ? `unten-${o.unten}` : teil === 'schuh' ? `schuh-${o.hoch}` : teil === 'kopf' ? `${teil}-${o.kopf === 'haar' ? 'frei' : o.kopf === 'kapuze' ? 'kapuze' : 'hut'}` : teil;
const wuensche = (o: Outfit) => ({ feder: true, hoch: o.hoch, ruck: !!o.rucksack, ...(o.kopf === 'haar' ? {} : { hut: o.kopf }) });
/** So weit vom Handgelenk sitzen die drei Gelenke eines Fingers. */
const FINGER = [0.086, 0.127, 0.152] as const;
/** Verteilt die starren Finger der Hand auf ihre Glieder. Das Netz wird geteilt, darum nur einmal. */
function fingern(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (g.userData['finger']) return g;
  g.userData['finger'] = true;
  const [ort, si, sw] = [g.attributes['position']!, g.attributes['skinIndex']!, g.attributes['skinWeight']!];
  const s = (a: number, b: number, v: number) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
  for (let i = 0; i < ort.count; i++) {
    const [x, y, z] = [ort.getX(i), ort.getY(i), ort.getZ(i) - G.schulterZ];
    const u = (Math.abs(x) - G.schulterX) * Math.SQRT1_2 - (y - G.schulterY) * Math.SQRT1_2 - G.oberarm - G.unterarm;
    if (u < 0.076 || z > 0.041) continue;
    const zeige = s(0.015, 0.023, z) > 0.5 ? 0 : 3;
    const basis = KNOCHEN.length + (x > 0 ? 0 : 6) + zeige;
    const [a, b, c] = [s(0.076, 0.098, u), s(0.119, 0.135, u), s(0.146, 0.158, u)];
    si.setXYZW(i, x > 0 ? 9 : 19, basis, basis + 1, basis + 2);
    sw.setXYZW(i, 1 - a, a * (1 - b), a * b * (1 - c), a * b * c);
  }
  return g;
}
function netzVon(teil: Teil, o: Outfit, grob = 0): THREE.BufferGeometry {
  const id = (grob ? 'grob-' : '') + kennung(teil, o);
  const leib = leibVon(o);
  let g = NETZE.get(id);
  if (!g) NETZE.set(id, (g = teilNetz(leib, felder(leib, wuensche(o)), teil, grob || FEIN[teil])));
  return g;
}
/** Welche Teile ein Outfit zeigt. */
const teileVon = (o: Outfit): Teil[] => ['kopf', 'hand', 'oben', 'unten', 'schuh', ...(KURZHOSE.has(o.unten) ? ['bein' as const] : []), ...(o.rucksack ? ['ruck' as const] : []), ...(o.kopf === 'haar' ? ['haar' as const] : ['hut' as const])];
/** Lässt die fehlenden Netze nebenher rechnen, damit weder der Ladebildschirm noch die Umkleide einfriert. */
export async function heldVorbereiten(o: Outfit): Promise<void> {
  const leib = leibVon(o);
  const alle: [string, Teil, number][] = [...teileVon(o).map((t): [string, Teil, number] => [kennung(t, o), t, FEIN[t]]), ['grob-' + kennung('kopf', o), 'kopf', GROB.kopf], ...(o.kopf === 'haar' ? [] : [['grob-' + kennung('hut', o), 'hut', GROB.hut] as [string, Teil, number]])];
  await Promise.all(alle.filter(([id]) => !NETZE.has(id)).map(async ([id, t, h]) => { const [n] = await naehen({ leib, o: wuensche(o), teile: [[t, h]] }); NETZE.set(id, netzAus(n!)); }));
}

export function heldBauen(a: Outfit, u: Uni | null) {
  const wurzel = new THREE.Group();
  const huefte = new THREE.Group();
  wurzel.add(huefte);
  const muell: { dispose(): void }[] = [];
  const merken = <T extends { dispose(): void }>(q: T): T => { muell.push(q); return q; };
  const gelenk = (wo: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); wo.add(g); return g; };
  const netz = (g: THREE.BufferGeometry, m: THREE.Material, wo: THREE.Object3D) => { const n = new THREE.Mesh(merken(g), m); n.castShadow = true; n.receiveShadow = true; wo.add(n); return n; };

  // --- Skelett ---
  huefte.position.y = G.huefte;
  const taille = gelenk(huefte, 0, G.brust - G.huefte, 0);
  const brust = gelenk(huefte, 0, G.brust - G.huefte, 0);
  const hals = gelenk(brust, 0, G.kopf - G.brust, 0);
  const kopf = gelenk(brust, 0, G.kopf - G.brust, 0);
  const arm = (s: number) => { const [x, y] = [s * G.schulterX, G.schulterY - G.brust]; const h0 = gelenk(brust, x, y, G.schulterZ); const o = gelenk(brust, x, y, G.schulterZ); const h1 = gelenk(o, 0, -G.oberarm, 0); const u2 = gelenk(o, 0, -G.oberarm, 0); const h = gelenk(u2, 0, -G.unterarm, 0); const finger = [0, 1].map(() => { let wo: THREE.Object3D = h; return FINGER.map((y, i) => (wo = gelenk(wo, 0, i ? FINGER[i - 1]! - y : -y, 0))); }); return { h0, o, h1, u: u2, h, finger }; };
  const bein = (s: number) => { const [x, y] = [s * G.beinX, G.beinY - G.huefte]; const h0 = gelenk(huefte, x, y, 0); const o = gelenk(huefte, x, y, 0); const h1 = gelenk(o, 0, -G.oberschenkel, 0); const u2 = gelenk(o, 0, -G.oberschenkel, 0); const f = gelenk(u2, 0, -G.unterschenkel, 0); return { h0, o, h1, u: u2, f }; };
  const [ar, al, br, bl] = [arm(-1), arm(1), bein(-1), bein(1)];
  // Ruhehaltung: Arme 45 Grad abgespreizt. Hier entstehen die Bezugslagen der Knochen.
  for (const [q, s] of [[al, 1], [ar, -1]] as const) { q.h0.rotation.z = q.o.rotation.z = (s * Math.PI) / 4; }
  wurzel.updateMatrixWorld(true);
  const knochen: THREE.Object3D[] = [huefte, taille, brust, hals, kopf, al.h0, al.o, al.h1, al.u, al.h, bl.h0, bl.o, bl.h1, bl.u, bl.f, ar.h0, ar.o, ar.h1, ar.u, ar.h, br.h0, br.o, br.h1, br.u, br.f];
  if (knochen.length !== KNOCHEN.length) throw new Error('Skelett passt nicht zur Haut');
  // Nur Flo hat Fingerglieder: erst der Zeigefinger (er liegt am Bremshebel), dann die drei anderen.
  for (const q of [al, ar]) for (const f of q.finger) knochen.push(...f);
  const skelett = new THREE.Skeleton(knochen as THREE.Bone[], knochen.map((q) => q.matrixWorld.clone().invert()));
  const stoffe: THREE.MeshStandardMaterial[] = [];
  const haut = (teil: Teil, m: THREE.MeshStandardMaterial) => { const n = new THREE.SkinnedMesh(teil === 'hand' ? fingern(netzVon(teil, a)) : netzVon(teil, a), merken(m)); n.bind(skelett, new THREE.Matrix4()); n.frustumCulled = false; n.castShadow = true; n.receiveShadow = true; wurzel.add(n); stoffe.push(m); return n; };

  const blink = { value: 0 };
  const ernst = floGesicht(u, HAUTTON, HAAR, a.kopf === 'haar');
  const teile = teileVon(a);
  for (const t of ['hand', 'bein'] as const) if (teile.includes(t)) haut(t, ernst);
  const antlitz = haut('kopf', ernst);
  haut('oben', oberStoff(u, a.c1, a.c2, { hoodie: 0, jacke: 1, shirt: 3, tank: 6, longsleeve: 7, trikot: 8, jersey: 9 }[a.oben], { druck: a.druck, muster: a.muster }));
  haut('unten', hosenStoff(u, a.hose, a.stoff, a.hose2, { weit: 0.036, hose: 0.062, eng: 0.095, kurz: 0.535, radhose: 0.585, downhill: 0.1 }[a.unten]));
  haut('schuh', schuhStoff(u, a.schuh, a.sohle, true, a.hoch));
  if (a.rucksack) haut('ruck', ruckStoff(u, a.rucksack, a.ruck2));
  const hut = a.kopf === 'haar' ? null : haut('hut', hutStoff(u, a.kopfton, { muetze: 0, kappe: 1, kappeh: 6, fischer: 5, kapuze: 2, radhelm: 4 }[a.kopf], a.kopf2));
  if (a.kopf === 'haar') haut('haar', haarStoff(u, new THREE.Color(HAAR).multiplyScalar(0.55).getStyle()));
  { const s = floHaar(HAAR, a.kopf !== 'haar'); s.geo.translate(0, -G.kopf, 0); netz(s.geo, merken(s.stoff), kopf); }
  /** Nah an der Kamera das feine Netz, sonst das grobe. Von weitem sieht man kein Lachen, dort bleibt es beim Lächeln. */
  let nahDran = true;
  const fein = (an2: boolean) => { if (an2 === nahDran) return; nahDran = an2; antlitz.geometry = netzVon('kopf', a, an2 ? 0 : GROB.kopf); if (hut) hut.geometry = netzVon('hut', a, an2 ? 0 : GROB.hut); };
  // Augen
  const augen = [-1, 1].map((s) => { const g = new THREE.SphereGeometry(((antlitz.geometry.userData['augeR'] as number | undefined) ?? AUGE.r) * 0.975, 24, 18); g.setAttribute('blick', g.attributes['position']!.clone()); const n = netz(g, merken(floAugen('#4a2f1c')), gelenk(kopf, s * AUGE.x, AUGE.y - G.kopf, AUGE.z)); n.castShadow = false; return n.parent!; });

  // --- Kleinteile, die starr mitgehen ---
  const bunt = merken(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.7 }));
  stoffe.push(bunt);
  const an = (f: Form, wo: THREE.Object3D, von: THREE.Vector3, m: THREE.Material = bunt) => netz(f.fertig().translate(-von.x, -von.y, -von.z), m, wo);
  const vBrust = new THREE.Vector3(0, G.brust, 0);
  if (a.oben === 'hoodie') { // Kordeln mit Metallenden
    const f = new Form();
    for (const s of [-1, 1]) {
      const k = new THREE.CatmullRomCurve3(([[s * 0.034, 1.462, 0.099], [s * 0.043, 1.425, 0.133], [s * 0.047, 1.36, 0.1495], [s * (0.045 + (s > 0 ? 0.004 : 0)), 1.29 - (s > 0 ? 0.02 : 0), 0.157]] as D3[]).map((p) => new THREE.Vector3(...p)));
      f.rein(new THREE.TubeGeometry(k, 18, 0.0036, 7), a.c2).kugel(0.0062, a.c2, [s * 0.034, 1.462, 0.1], [1, 1, 0.6]);
      const e = k.getPoint(1); f.rolle(0.0042, 0.0042, 0.018, '#c9c4b8', [e.x, e.y - 0.006, e.z], [0.04, 0, 0], 8);
    }
    an(f, brust, vBrust);
  }
  if (a.oben === 'shirt' || a.oben === 'tank' || a.oben === 'longsleeve') { // Silberne Gliederkette: Sie liegt auf dem Stoff, darum wird jedes Glied einzeln auf die Brust gesetzt.
    const stoff = felder(leibVon(a), wuensche(a)).f.oben!; const k: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const s = i / 24 - 1; const [x, y] = [0.07 * Math.sin(s * 1.3), 1.335 + 0.135 * Math.abs(s) ** 2.1];
      let zz = 0.2; while (zz > -0.03 && stoff(x, y, zz) > 0.003) zz -= 0.0015;
      k.push(new THREE.Vector3(x, y, Math.max(zz, 0.045)));
    }
    const kurve = new THREE.CatmullRomCurve3(k); const n = Math.round(kurve.getLength() / 0.0078); const f = new Form(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
    for (let i = 0; i <= n; i++) { const p = kurve.getPointAt(i / n); const t2 = kurve.getTangentAt(i / n); q.setFromUnitVectors(v3k.set(1, 0, 0), t2).multiply(new THREE.Quaternion().setFromAxisAngle(v3k, i % 2 ? 1.05 : -0.35)); e.setFromQuaternion(q); f.rein(new THREE.TorusGeometry(0.0043, 0.00125, 5, 9), '#ffffff', [p.x, p.y, p.z], [e.x, e.y, e.z], [1.35, 1, 1]); }
    an(f, brust, vBrust, merken(new THREE.MeshStandardMaterial({ color: '#d6dade', metalness: 0.95, roughness: 0.26, envMapIntensity: 1.5 })));
  }
  if (a.rucksack) { // Rücklicht, Schlaufe und Anhänger am Rucksack
    an(new Form().rolle(0.0035, 0.0035, 0.05, '#e8e2d2', [0.072, 1.172, -0.345], [0, 0, 0.2], 6).kasten(0.066, 1.142, -0.347, 0.014, 0.022, 0.006, a.sohle).rein(new THREE.TorusGeometry(0.03, 0.005, 6, 16, Math.PI), a.c2, [0, 1.45, -0.225]), brust, vBrust);
    const licht = merken(new THREE.MeshStandardMaterial({ color: '#ff7a3c', emissive: '#ff5a24', emissiveIntensity: 2 }));
    netz(new THREE.CapsuleGeometry(0.0075, 0.04, 4, 8).rotateZ(Math.PI / 2).translate(0, 1.075 - G.brust, -0.345), licht, brust);
  }
  const sohle = merken(new THREE.MeshStandardMaterial({ color: a.sohle, roughness: 0.35, metalness: 0.3, emissive: a.sohle, emissiveIntensity: 0.25 }));
  for (const [q, s] of [[br, -1], [bl, 1]] as const) {
    const von = new THREE.Vector3(s * G.beinX, G.beinY - G.oberschenkel - G.unterschenkel, 0);
    const X = s * (G.beinX + 0.004);
    // Schnürsenkel: gekreuzt über die Zunge, oben eine Schleife
    const f = new Form();
    const [weiss, spann] = [new THREE.Color(a.schuh).getHSL({ h: 0, s: 0, l: 0 }).l < 0.35 ? '#e9e2d2' : '#ffffff', (z: number) => 0.137 - (z - 0.02) * 0.62];
    for (let i = 0; i < 5; i++) { const z0 = 0.032 + i * 0.0165; for (const r of [-1, 1]) f.rein(new THREE.CapsuleGeometry(0.0026, 0.036, 3, 6), weiss, [X, spann(z0) + 0.002, z0], [0.55, 0, Math.PI / 2 + r * 0.32]); }
    for (const r of [-1, 1]) f.rein(new THREE.TorusGeometry(0.0125, 0.0022, 5, 14), weiss, [X + r * 0.014, 0.142, 0.036], [1.0, 0, r * 0.5], [1.25, 0.8, 1]).rein(new THREE.CapsuleGeometry(0.0022, 0.026, 3, 5), weiss, [X + r * 0.017, 0.134, 0.052], [0.9, 0, r * 0.7]);
    an(f, q.f, von);
    // Flache Uhrfedern zwischen den Platten: Sie glühen beim Aufladen.
    const fe = new Form();
    for (const z of [-0.055, -0.02, 0.02, 0.06, 0.1]) for (const x of [-0.021, 0.021]) for (const r of [0, 1]) fe.rein(new THREE.TorusGeometry(0.0095, 0.0024, 5, 14), '#ffffff', [X + x, 0.0215 + r * 0.005, z], [Math.PI / 2 + (r ? 0.2 : -0.2), 0, 0]);
    an(fe, q.f, von, sohle);
  }

  // Unter jeder Platte eine Spirale mit Fuß: am Boden eingefahren, in der Luft sieht man sie arbeiten.
  const windung = new THREE.CatmullRomCurve3(Array.from({ length: 55 }, (_, i) => { const w = (i / 54) * Math.PI * 2 * 4.5; return new THREE.Vector3(Math.cos(w) * 0.037, -i / 54, Math.sin(w) * 0.037 + 0.02); }));
  const stahl = merken(new THREE.MeshStandardMaterial({ color: a.sohle, roughness: 0.3, metalness: 0.55, emissive: a.sohle, emissiveIntensity: 0.5 }));
  const spiralen = [bl, br].map((q) => { const g = new THREE.Group(); g.position.set(0, -0.085, 0); const w = new THREE.Mesh(merken(new THREE.TubeGeometry(windung, 90, 0.0085, 6)), stahl); const p = new THREE.Mesh(merken(new THREE.CapsuleGeometry(0.042, 0.085, 4, 12).rotateX(Math.PI / 2).scale(1, 0.24, 1)), stahl); p.position.z = 0.02; w.castShadow = p.castShadow = true; g.add(w, p); g.visible = false; q.f.add(g); return { g, w, p }; });
  let feder = FEDER_NEU; let flog = false;

  // --- Bewegen ---
  let z = H({});
  /** Laufen und Stehen nach echten Aufnahmen; `echt` blendet zwischen ihnen und den gerechneten Haltungen. */
  const gang = laeufer(); const flug = springer();
  /** Mal springt und rollt er über links, mal über rechts. */
  let andersherum = false; let warLuft = false; let warRolle = false; let luft = 0; let rollt = 0;
  /** Raufen nach echten Boxern: der laufende Schlag, die geglättete Haltung und wie sehr sie gerade gilt. */
  let [hiebNr, seitHieb, rauft] = [0, 9, 0]; let hieb: ReturnType<typeof floSchlag> = null; let raufhaltung: Float32Array | null = null;
  let echt = 0; let echtArme = 0; let tempo = 0;
  let phase = 0;
  /** 0 aufrecht im Wasser, 1 liegt lang auf der Oberfläche. */
  let flach = 0;
  /** Abstand der Figur vom gerechneten Punkt, geglättet: an der Rinne und auf steilen Dächern. */
  const weg = new THREE.Vector3();
  let erst = true;
  let rot = false;
  const QI = new THREE.Quaternion();
  const QL = al.h0.quaternion.clone();
  const QR = ar.h0.quaternion.clone();
  const qd = new THREE.Quaternion();
  /** Stellt `h` auf die halbe Drehung zwischen Ruhelage `ruhe` und `o`. */
  const halb = (h: THREE.Object3D, o: THREE.Object3D, ruhe: THREE.Quaternion) => { qd.copy(o.quaternion).multiply(h0.copy(ruhe).invert()); h.quaternion.copy(QI).slerp(qd, 0.5).multiply(ruhe); h.position.copy(o.position); };
  const h0 = new THREE.Quaternion();
  const [v0, v1, v2, v3] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [q0, inv, m] = [new THREE.Quaternion(), new THREE.Matrix4(), new THREE.Matrix4()];
  const mische = (a1: number, b1: number, g: number) => a1 + (b1 - a1) * g;
  const nahe = { grip: new THREE.Mesh(merken(new THREE.CapsuleGeometry(0.018, 0.34, 4, 8).rotateZ(Math.PI / 2)), merken(new THREE.MeshStandardMaterial({ color: '#2b3034', roughness: 0.5 }))) };
  nahe.grip.visible = false; wurzel.add(nahe.grip);

  /** Krümmt die Finger: 0 locker, 1 um einen Griff. Der Zeigefinger hat seinen eigenen Wert, auf dem Rad ruht er am Bremshebel. */
  const greifen = (kraft: number, zeige: number) => { for (const [q, s] of [[al, 1], [ar, -1]] as const) q.finger.forEach((f, n) => { const k = n ? kraft : zeige; f[0]!.rotation.z = -s * k * 0.95; f[1]!.rotation.z = -s * k * 1.4; f[2]!.rotation.z = -s * k * 0.9; }); };
  /** Der Fuß bleibt am Boden flach, rollt beim Laufen über den Ballen ab und setzt mit der Ferse auf. */
  const fussWinkel = (b: D3, vh: number, seite: number) => { const flach = -(b[0] + b[2]); if (vh < 0.6) return Math.max(-0.5, Math.min(0.9, flach)); const s = Math.sin(phase) * seite; return Math.max(-0.45, Math.min(0.8, flach * 0.8 + (s < 0 ? 0.35 : -0.18) * Math.min(1, vh / 8))); };
  // --- Auf dem Rad ---
  const [r0, r1, r2, r3, r4, r5] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** So steil zeigt die Hand am Lenker nach unten. */
  const [HS, HC] = [Math.sin(0.5), Math.cos(0.5)];
  const [rm, rq, rq2] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion()];
  /**
   * Zwei Knochen von `von` nach `ziel` (beides in den Achsen des Elterngelenks), geknickt zur Seite `pol`. `beugt` ist +1 fürs Knie
   * und −1 für den Ellbogen: So herum lassen sie sich biegen.
   */
  const strecken = (o: THREE.Object3D, u2: THREE.Object3D, von: THREE.Vector3, ziel: THREE.Vector3, l1: number, l2: number, pol: THREE.Vector3, beugt: 1 | -1) => {
    r3.copy(ziel).sub(von);
    const d = Math.min(l1 + l2 - 0.002, Math.max(Math.abs(l1 - l2) + 0.02, r3.length()));
    r3.normalize();
    const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    r4.copy(pol).addScaledVector(r3, -pol.dot(r3)).normalize();
    // Oberer Knochen, dann der untere, beide als Richtungen
    r5.copy(r3).multiplyScalar(c).addScaledVector(r4, Math.sqrt(Math.max(0, 1 - c * c)));
    r4.copy(r3).multiplyScalar(d).addScaledVector(r5, -l1).normalize();
    r3.crossVectors(r5, r4).normalize().multiplyScalar(beugt);
    r5.negate();
    rm.makeBasis(r3, r5, r4.clone().crossVectors(r3, r5));
    o.quaternion.setFromRotationMatrix(rm);
    u2.rotation.set(beugt * Math.acos(Math.max(-1, Math.min(1, -r5.dot(r4)))), 0, 0);
  };
  function sitzen(s: Radsitz, h: Held, uhr: number) {
    const k = 1 / GROESSE;
    wurzel.position.copy(s.ort); wurzel.quaternion.copy(s.dreh); wurzel.scale.setScalar(GROESSE);
    const atem = Math.sin(uhr * 2) * 0.008;
    const huf = r0.copy(s.huefte).multiplyScalar(k);
    // Der Rumpf beugt sich genau so weit vor, dass die Arme fast gestreckt an den Griffen ankommen.
    const griff = r1.copy(s.griffe[0]).add(s.griffe[1]).multiplyScalar(0.5 * k);
    const breite = Math.abs(s.griffe[0].x - s.griffe[1].x) * 0.5 * k - G.schulterX;
    const reich = (G.oberarm + G.unterarm + 0.05) * (h.modus === 'luft' ? 0.88 : 0.91);
    let lehn = 0.35;
    for (; lehn < 1.35; lehn += 0.03) { const y = huf.y + 0.1 + 0.36 * Math.cos(lehn); const zz = huf.z + 0.36 * Math.sin(lehn) + 0.02; if (Math.hypot(griff.y - y, griff.z - zz, breite) < reich) break; }
    lehn += atem;
    huefte.position.set(huf.x, huf.y, huf.z);
    huefte.rotation.set(lehn * 0.42, 0, s.kipp * 0.5);
    brust.rotation.set(lehn * 0.58, 0, s.kipp * 0.5);
    kopf.rotation.set(-lehn * 0.78 - 0.05 + (s.kopf?.[0] ?? 0), s.kopf?.[1] ?? 0, -s.kipp * 0.6);
    kopf.position.y = G.kopf - G.brust - 0.054; kopf.scale.setScalar(KOPF); hals.scale.setScalar((1 + KOPF) / 2);
    // Arme in den Achsen der Brust, Beine in denen der Hüfte
    rq.copy(huefte.quaternion).multiply(brust.quaternion).invert();
    [al, ar].forEach((q, i) => {
      const seit = i ? -1 : 1;
      q.o.position.set(seit * (G.schulterX - SCHMAL), G.schulterY - G.brust - 0.045, G.schulterZ + 0.02);
      r2.copy(s.griffe[i]!).multiplyScalar(k).sub(huefte.position);
      // Der Griff liegt quer unter den Fingerwurzeln, das Handgelenk also ein Stück dahinter und darüber.
      r2.y += 0.074 * HS + 0.031 * HC; r2.z -= 0.074 * HC - 0.031 * HS; r2.x -= seit * 0.004;
      r2.applyQuaternion(rq2.copy(huefte.quaternion).invert()).sub(brust.position).applyQuaternion(rq2.copy(brust.quaternion).invert());
      // Ellbogen nach außen und unten, vom Rad aus gesehen: In den Achsen der vorgebeugten Brust zeigten sie zum Himmel.
      strecken(q.o, q.u, q.o.position, r2, G.oberarm, G.unterarm, v2.set(seit * 0.62, -0.62, -0.3).applyQuaternion(rq), -1);
      // Handrücken nach oben, Finger über den Griff nach vorn unten
      rq2.copy(rq).invert().multiply(q.o.quaternion).multiply(q.u.quaternion).invert();
      v1.set(0, HS, -HC); v2.set(-seit, 0, 0);
      rm.makeBasis(v0.crossVectors(v1, v2), v1, v2);
      q.h.quaternion.setFromRotationMatrix(rm).premultiply(rq2);
    });
    greifen(1 - s.los.hand, 0.42 * (1 - s.los.hand));
    [bl, br].forEach((q, i) => {
      const seit = i ? -1 : 1;
      r2.copy(s.pedale[i]!).multiplyScalar(k); r2.y += 0.098; r2.z -= 0.035; r2.x -= seit * 0.012;
      r2.sub(huefte.position).applyQuaternion(rq2.copy(huefte.quaternion).invert());
      strecken(q.o, q.u, q.o.position, r2, G.oberschenkel, G.unterschenkel, v2.set(seit * 0.34, 0.1, 1), 1);
      rq2.copy(huefte.quaternion).multiply(q.o.quaternion).multiply(q.u.quaternion).invert();
      q.f.quaternion.setFromAxisAngle(v3.set(1, 0, 0), h.modus === 'luft' ? 0.24 : 0.1).premultiply(rq2);
    });
    wurzel.updateMatrixWorld(true);
    halb(taille, brust, QI); halb(hals, kopf, QI);
    halb(al.h0, al.o, QL); halb(ar.h0, ar.o, QR); halb(al.h1, al.u, QI); halb(ar.h1, ar.u, QI);
    for (const q of [bl, br]) { halb(q.h0, q.o, QI); halb(q.h1, q.u, QI); }
  }
  let sass = false;
  /** Der Wechsel des Gesichts versteckt sich hinter einem Lidschlag. */
  let froehlich = 0; let mund = 0;
  /** Mienen auf dem Netz: Lidschlag, Lachen, Reden, gehobene Brauen. Alles gleitet, nichts springt. */
  const miene = (lacht: boolean, redet: boolean, dt: number, uhr: number) => {
    froehlich += ((lacht ? 1 : 0) - froehlich) * (1 - Math.exp(-9 * dt)); mund += ((redet ? 1 : 0) - mund) * (1 - Math.exp(-14 * dt));
    const m2 = antlitz.morphTargetInfluences; if (!m2) return;
    // Silben: mal weiter, mal schmaler, dazwischen kurz geschlossen
    const silbe = Math.max(0, Math.sin(uhr * 17) * 0.55 + Math.sin(uhr * 10.3 + 1) * 0.35 + 0.25);
    m2[0] = Math.min(1, blink.value * (1 - froehlich * 0.25)); m2[1] = froehlich; m2[2] = mund * silbe * (1 - froehlich * 0.5); m2[3] = 0.12 + 0.35 * froehlich + mund * 0.3 * Math.max(0, Math.sin(uhr * 2.1));
  };
  let faust = 0.1;
  function stellen(h: Held, w: Zusatz, dt: number, uhr: number): void {
    if (w.sitz) {
      for (const q of spiralen) q.g.visible = false; feder = FEDER_NEU; flog = false;
      sitzen(w.sitz, h, uhr);
      sass = true; erst = true; nahe.grip.visible = false;
      blink.value = (uhr + Math.sin(uhr * 0.31) * 0.8) % 3.7 < 0.16 ? 1 : 0;
      miene(!!w.lacht, !!w.redet, dt, uhr);
      sohle.emissiveIntensity = 0.25 + Math.max(0, h.ladung) * 2.6;
      if (w.aua > 0 || rot) { rot = w.aua > 0; for (const m2 of stoffe) m2.emissive.setRGB(w.aua * 0.2, w.aua * 0.02, 0); }
      return;
    }
    // Vom Rad gestiegen: Hände und Füße stehen wieder gerade am Gelenk.
    if (sass) { sass = false; for (const q of [al, ar]) q.h.quaternion.identity(); for (const q of [bl, br]) q.f.quaternion.identity(); brust.quaternion.identity(); huefte.quaternion.identity(); }
    const vh = Math.hypot(h.vx, h.vz);
    let ziel: Haltung;
    /** Seitliches Kippen des ganzen Körpers, wenn eine Hand auf der Mauer stützt. */
    let rolle = 0;
    let schnell = 13;
    const lad = Math.max(0, h.ladung);
    const atem = Math.sin(uhr * 2) * 0.018;
    const lage = figurLage(h);
    const steil = lage.steil;
    if (h.modus === 'boden') {
      phase += dt * (vh < 0.6 ? 0 : 5 + vh * 0.82);
      const g = Math.min(1, vh / 11);
      const [s, c] = [Math.sin(phase), Math.cos(phase)];
      // Im Stehen ruht das Gewicht mal auf dem einen, mal auf dem anderen Bein.
      const bein = Math.tanh(Math.sin(uhr * 0.42) * 3.5);
      ziel = vh < 0.6
        ? H({ rumpf: 0.03 + atem, kopf: -0.02 - atem + Math.sin(uhr * 0.5) * 0.05, dreh: 0.12 * bein + Math.sin(uhr * 0.37) * 0.05, kipp: 0.05 * bein, al: [0.05 + atem, 0.15 + 0.05 * bein, -0.38 - atem * 2], ar: [-0.05 + atem, 0.15 - 0.05 * bein, -0.44 - atem * 2], bl: [-0.13 - 0.12 * bein, 0.09 - 0.05 * bein, 0.18 + 0.2 * bein], br: [-0.01 + 0.12 * bein, 0.09 + 0.05 * bein, 0.18 - 0.2 * bein + 0.08], tief: 0.014 })
        : H({ rumpf: 0.1 + g * 0.24, dreh: -s * 0.3 * g, kopf: -0.06 - g * 0.12, tief: 0.02 + Math.abs(c) * 0.07 * g, kipp: s * 0.05 * g,
          bl: [-s * (0.4 + g * 0.68) - 0.2 * g, 0.02, Math.max(0.1, 0.35 + c * (0.45 + g * 1.0))], br: [s * (0.4 + g * 0.68) - 0.2 * g, 0.02, Math.max(0.1, 0.35 - c * (0.45 + g * 1.0))],
          al: [s * (0.4 + g * 0.72), 0.16, -0.5 - g * 1.05], ar: [-s * (0.4 + g * 0.72), 0.16, -0.5 - g * 1.05] });
      if (lad > 0.05) { ziel.tief += 0.24 * lad; ziel.rumpf += 0.42 * lad; ziel.kopf -= 0.3 * lad; ziel.bl[0] -= 0.55 * lad; ziel.br[0] -= 0.55 * lad; ziel.bl[2] += 0.95 * lad; ziel.br[2] += 0.95 * lad; ziel.al = [mische(ziel.al[0], 0.95, lad * 0.8), 0.3, mische(ziel.al[2], -0.5, lad)]; ziel.ar = [mische(ziel.ar[0], 0.95, lad * 0.8), 0.3, mische(ziel.ar[2], -0.5, lad)]; }
      // Abfedern nach der Landung
      if ((h.dauer < 0.24 || (w.hart ?? 0) > 0) && w.rolle <= 0) { const f = Math.max(1 - h.dauer / 0.24, Math.min(1, (w.hart ?? 0) * 2.2)); ziel.tief += 0.26 * f; ziel.rumpf += 0.4 * f; ziel.bl = [-1.1 * f + ziel.bl[0] * (1 - f), 0.14, 1.75 * f + ziel.bl[2] * (1 - f)]; ziel.br = [-0.85 * f + ziel.br[0] * (1 - f), 0.16, 1.6 * f + ziel.br[2] * (1 - f)]; schnell = 26; }
      if (w.rolle > 0) { schnell = 30; ziel = H({ rumpf: 1.05, kopf: 0.45, tief: 0.5, al: [-1.2, 0.3, -1.5], ar: [-1.2, 0.3, -1.5], bl: [-2.0, 0.12, 2.25], br: [-1.8, 0.12, 2.1] }); }
      if (w.winkt && vh < 0.6) ziel.ar = [-2.55, ARM_AUF - 0.12 + Math.sin(uhr * 9) * 0.24, -0.45];
      if (h.satz > 0.1) { ziel.al = [-1.1, 0.35, -0.2]; ziel.ar = [0.6, 0.5, -0.4]; }
      // Auf einer schmalen Mauer: Arme weit, der Körper pendelt aus.
      if (h.schmal && w.rolle <= 0 && lad < 0.1 && vh < 7) { const p = Math.sin(uhr * 2.4) * 0.16 + Math.sin(uhr * 3.7) * 0.07; ziel.al = [-0.12, 1.32 + p, -0.18]; ziel.ar = [-0.12, 1.32 - p, -0.18]; ziel.kipp += p * 0.35; ziel.rumpf = 0.06; if (vh < 0.6) { ziel.bl = [-0.22, 0.02, 0.35]; ziel.br = [0.12, 0.02, 0.3]; } }
    } else if (h.modus === 'wand' && h.wand) {
      const v = Math.hypot(vh, h.vy);
      const klettert = h.dauer > 0.5 && vh < 3.5 && h.vy < 7.5;
      phase += dt * (v < 0.8 ? 0 : klettert ? 1.5 + v * 1.5 : 9 + v * 0.35);
      const [s, c] = [Math.sin(phase), Math.cos(phase)];
      ziel = h.vy < -1 && vh < 4
        ? H({ rumpf: 0.1, kopf: -0.25, tief: 0.1, al: [-2.5, -0.26, -0.6], ar: [-2.2, -0.26, -0.9], bl: [-0.95, 0.35, 1.5], br: [-0.5, 0.3, 1.1] })
        // Griff für Griff: Eine Hand langt hinauf, das Bein gegenüber drückt nach.
        : klettert ? H({ rumpf: 0.08, kopf: -0.5, dreh: s * 0.16, kipp: s * 0.07, al: [-2.2 - s * 0.6, ARM_AUF, -0.75 + s * 0.6], ar: [-2.2 + s * 0.6, ARM_AUF, -0.75 - s * 0.6], bl: [-1.0 + s * 0.62, 0.42, 1.55 - s * 0.62], br: [-1.0 - s * 0.62, 0.42, 1.55 + s * 0.62] })
        : H({ rumpf: 0.22, kopf: -0.32, dreh: -s * 0.2, bl: [-0.35 - s * 0.95, 0.05, 0.8 + c * 0.75], br: [-0.35 + s * 0.95, 0.05, 0.8 - c * 0.75], al: [s * 1.05 - 0.2, 0.22, -1.35], ar: [-s * 1.05 - 0.2, 0.22, -1.35] });
    } else if (h.modus === 'kante' && h.kante) {
      schnell = 18;
      const t = h.kante.zieht;
      phase += dt * vh * 3.2;
      const s = vh > 0.5 ? Math.sin(phase) : 0;
      if (t <= 0) { const a2 = Math.sin(uhr * 1.7) * 0.06; ziel = H({ rumpf: 0.02, kopf: -0.3, tief: -0.02, al: [-2.82 - a2 * 0.3, -0.12 + s * 0.16, -0.2], ar: [-2.82 - a2 * 0.3, -0.12 - s * 0.16, -0.2], bl: [-0.85 + a2 + s * 0.2, 0.18, 1.25], br: [-0.5 - a2 - s * 0.2, 0.2, 0.95] }); }
      // Zug, dann stützen, dann das Knie über die Kante.
      else if (t < 0.45) { const q = t / 0.45; ziel = H({ rumpf: 0.15 + q * 0.4, kopf: -0.2, al: [-2.8 + q * 1.7, -0.12 + q * 0.67, -0.2 - q * 1.75], ar: [-2.8 + q * 1.7, -0.12 + q * 0.67, -0.2 - q * 1.75], bl: [-0.6, 0.12, 1.1], br: [-0.2 + q * 0.3, 0.1, 0.7] }); }
      else { const q = Math.min(1, (t - 0.45) / 0.55); ziel = H({ rumpf: 0.75 - q * 0.45, kopf: -0.35, al: [-0.75 + q * 0.4, 0.22, -0.55 + q * 0.3], ar: [-0.75 + q * 0.5, 0.22, -0.55 + q * 0.2], bl: [-2.0 + q * 0.7, 0.3, 2.05 - q * 0.8], br: [0.25 - q * 0.3, 0.1, 0.5 + q * 0.5] }); }
    } else if (h.modus === 'ueber' && h.ueber) {
      schnell = 30;
      const { art, t, vor, nach } = h.ueber;
      // −1 im Anlauf, 0 genau über dem Hindernis, 1 dahinter.
      const mitte = (vor + nach) / 2;
      const p = t < mitte ? -1 + t / Math.max(0.05, mitte) : (t - mitte) / Math.max(0.05, 1 - mitte);
      const [ab2, zu] = [Math.max(0, -p), Math.max(0, p)];
      const eng = 1 - Math.abs(p);
      const li = h.bein > 0;
      if (art === 'kong') ziel = H({ rumpf: 1.12 - zu * 0.75 - ab2 * 0.15, kopf: -0.75 + zu * 0.4, tief: 0.66 * eng, al: [-1.95 + (p + 1) * 0.72, 0.14, -0.06], ar: [-1.95 + (p + 1) * 0.72, 0.14, -0.06], bl: [0.75 * ab2 - 2.0 * eng - 0.95 * zu, 0.12, 0.6 + 1.75 * eng], br: [0.5 * ab2 - 1.9 * eng - 0.7 * zu, 0.12, 0.7 + 1.65 * eng] });
      else if (art === 'flanke') {
        // Eine Hand stützt, der Körper liegt quer in der Luft, die Beine fliegen auf der anderen Seite vorbei.
        rolle = (li ? -0.78 : 0.78) * eng;
        const [stuetz, frei]: [D3, D3] = [[-0.45 + p * 0.5, 0.1 + 0.72 * eng, -0.04], [-0.35, 1.3, -0.4]];
        const [oben, unten]: [D3, D3] = [[-1.0 - 0.15 * eng, 0.15 + 0.6 * eng, 0.35 + 0.2 * eng], [-1.05 - 0.55 * eng, 0.1 + 0.15 * eng, 0.8 + 1.0 * eng]];
        ziel = H({ rumpf: 0.42 * (1 - zu * 0.6), kopf: -0.25, tief: 0.58 * eng, dreh: (li ? -0.2 : 0.2) * eng, al: li ? stuetz : frei, ar: li ? frei : stuetz, bl: li ? unten : oben, br: li ? oben : unten });
      } else if (art === 'lazy') {
        const [stuetz, frei]: [D3, D3] = [[0.3 + p * 0.45, 0.15 + 0.4 * eng, -0.06], [-0.75, 0.9, -0.5]];
        rolle = (li ? -0.42 : 0.42) * eng;
        ziel = H({ rumpf: 0.12 - 0.3 * eng, kopf: -0.05, tief: 0.68 * eng, dreh: (li ? 0.5 : -0.5) * eng, al: li ? stuetz : frei, ar: li ? frei : stuetz, bl: [-1.0 - 0.6 * eng, 0.2, 0.35], br: [-0.75 - 0.65 * eng, 0.2, 0.5] });
      } else if (art === 'dash') ziel = H({ rumpf: 0.25 - 0.65 * eng, kopf: 0.05, tief: 0.7 * eng, al: [0.25 + 0.65 * eng, 0.25, -0.1], ar: [0.25 + 0.65 * eng, 0.25, -0.1], bl: [-0.9 - 0.75 * eng, 0.1, 0.55 - 0.3 * eng], br: [-0.6 - 0.85 * eng, 0.1, 0.7 - 0.35 * eng] });
      else if (art === 'hoch') {
        const [v2t, q] = [t / 0.28, Math.min(1, Math.max(0, (t - 0.28) / 0.72))];
        ziel = t < 0.28 ? H({ rumpf: 0.05, kopf: -0.4, al: [-2.6, 0.2, -0.3], ar: [-2.3 - v2t * 0.3, 0.2, -0.4], bl: [-1.5, 0.1, 1.3], br: [0.35, 0.05, 0.4] })
          : q < 0.5 ? H({ rumpf: 0.2 + q * 0.9, kopf: -0.3, al: [-2.6 + q * 3.2, 0.35, -0.3 - q * 2.8], ar: [-2.6 + q * 3.2, 0.35, -0.3 - q * 2.8], bl: [-0.8, 0.15, 1.3], br: [-0.1, 0.1, 0.7] })
          : H({ rumpf: 0.75 - (q - 0.5) * 1.1, kopf: -0.3, al: [-0.8, 0.2, -0.3], ar: [-0.7, 0.2, -0.3], bl: [-2.0 + (q - 0.5) * 1.6, 0.25, 2.0 - (q - 0.5) * 1.8], br: [0.3, 0.08, 0.6] });
      } else {
        // Hürdenschritt und Aufsteigen: ein Bein gestreckt voraus, das andere seitlich nachgezogen.
        const [voran, nachz]: [D3, D3] = art === 'huerde' ? [[-1.45 + zu * 0.9, 0.05, 0.3 + zu * 0.2], [0.5 * ab2 - 0.55 * eng - 0.7 * zu, 0.75 * eng, 0.7 + 1.0 * eng]] : [[-1.7 + zu * 1.2, 0.12, 1.7 - zu * 1.2], [0.35 - zu * 0.3, 0.06, 0.6]];
        const [aV, aH]: [D3, D3] = [[-1.35, 0.2, -0.5], [0.65, 0.45, -0.7]];
        ziel = H({ rumpf: 0.32, kopf: -0.2, dreh: li ? 0.2 : -0.2, al: li ? aH : aV, ar: li ? aV : aH, bl: li ? voran : nachz, br: li ? nachz : voran });
      }
    } else if (h.modus === 'schwimmt') {
      // Kraulen, wenn er vorankommt, sonst Wassertreten; unter Wasser große Brustzüge. Die Arme beim Kraulen kreisen, das macht `zug` weiter unten.
      const v = vh; const unten = spiegelTief(h) > 0.35;
      flach += (Math.min(1, unten ? 0.75 + v * 0.2 : v / 1.7) - flach) * (erst ? 1 : 1 - Math.exp(-4.5 * dt));
      phase += dt * (unten ? 2.6 + v * 0.7 : flach > 0.4 ? 4.4 + v * 0.75 : 3.4);
      const s = Math.sin(phase); const c = Math.cos(phase);
      if (unten) { const q = (1 - Math.cos(phase)) / 2; const auf = Math.max(0, s); schnell = 14;
        ziel = H({ rumpf: 0.02, kopf: -0.62, al: [-2.95 + q * 2.35, ARM_AUF * (1 - q) + 1.15 * auf + 0.12 * q, -0.12 - auf * 0.9], ar: [-2.95 + q * 2.35, ARM_AUF * (1 - q) + 1.15 * auf + 0.12 * q, -0.12 - auf * 0.9], bl: [-0.75 * auf, 0.08 + 0.5 * auf, 1.5 * auf + 0.08], br: [-0.75 * auf, 0.08 + 0.5 * auf, 1.5 * auf + 0.08] }); }
      else if (flach > 0.4) { const k = phase * 3; schnell = 26; ziel = H({ rumpf: -0.06, kopf: -0.78, dreh: s * 0.34, kipp: s * 0.05, bl: [Math.sin(k) * 0.24 + 0.04, 0.05, 0.16 + Math.max(0, Math.cos(k)) * 0.42], br: [-Math.sin(k) * 0.24 + 0.04, 0.05, 0.16 + Math.max(0, -Math.cos(k)) * 0.42] }); }
      else { schnell = 9; ziel = H({ rumpf: 0.14, kopf: -0.14, al: [-0.95 + c * 0.16, 0.85 + s * 0.34, -0.75 - s * 0.2], ar: [-0.95 + c * 0.16, 0.85 + s * 0.34, -0.75 - s * 0.2], bl: [-0.75 + s * 0.35, 0.3, 1.15 - c * 0.45], br: [-0.75 - s * 0.35, 0.3, 1.15 + c * 0.45] }); }
    } else if (h.modus === 'boot') {
      // Im Kajak: Beine lang nach vorn unter das Deck, der Oberkörper führt das Paddel, links und rechts im Wechsel. Unter tiefen Brücken duckt er sich.
      schnell = 16; flach = 0;
      phase += dt * (vh < 0.7 ? 0.9 : 2.2 + vh * 0.42) * (h.wandpause > 0.2 ? 1.7 : 1);
      const e = Math.min(1, 0.25 + vh / 4); const [s, c] = [Math.sin(phase) * e, Math.cos(phase) * e]; const duck = unterBruecke(h) ? 1 : 0;
      ziel = H({ rumpf: 0.12 + duck * 0.85, kopf: -0.08 - duck * 0.1, dreh: -c * 0.42, kipp: -s * 0.07, tief: 0.81, al: [-1.2 + s * 0.42 - c * 0.12, 0.2 + Math.max(0, s) * 0.14, -0.72 + s * 0.34], ar: [-1.2 - s * 0.42 + c * 0.12, 0.2 + Math.max(0, -s) * 0.14, -0.72 - s * 0.34], bl: [-1.52, 0.05, 0.02], br: [-1.52, 0.05, 0.02] });
    } else if (h.modus === 'seil') {
      const s = Math.sin(uhr * 3.1) * 0.12;
      ziel = H({ rumpf: -0.12, kopf: -0.1, al: [-2.98, 0.02, -0.12], ar: [-2.98, 0.02, -0.12], bl: [-0.75 + s, 0.05, 0.9], br: [-0.35 - s, 0.05, 1.05] });
      schnell = 16;
    } else if (h.modus === 'stange' && h.stange) {
      // Am Pendel: vorn die Beine hoch, hinten durchgestreckt.
      const k = Math.max(-1, Math.min(1, h.stange.w / 1.1)) * Math.sign(h.stange.v || 1);
      schnell = 14;
      ziel = H({ rumpf: -0.1 + k * 0.28, kopf: 0.1, al: [-3.02, 0.1, -0.05], ar: [-3.02, 0.1, -0.05], bl: [-0.15 - Math.max(0, k) * 1.15 + Math.max(0, -k) * 0.5, 0.04, 0.25 + Math.max(0, -k) * 0.8], br: [-0.05 - Math.max(0, k) * 1.25 + Math.max(0, -k) * 0.42, 0.04, 0.3 + Math.max(0, -k) * 0.7] });
    } else if (h.rutscht) {
      schnell = 14;
      ziel = H({ rumpf: -0.32, kopf: 0.25, al: [0.65, 0.75, -0.5], ar: [-0.4, 0.95, -0.5], bl: [-1.25, 0.12, 0.75], br: [-0.75, 0.16, 1.35], tief: 0.42 });
    } else if (h.rollt > 0) {
      // Klein machen: Kinn auf die Brust, eine Schulter voraus.
      schnell = 22;
      ziel = H({ rumpf: 0.72, kopf: 0.35, dreh: 0.35, al: [-1.35, 0.35, -1.1], ar: [-1.7, 0.2, -0.7], bl: [-1.35, 0.14, 1.5], br: [-1.05, 0.14, 1.35] });
    } else if (h.satz > 0) {
      schnell = 26;
      ziel = H({ rumpf: 0.55, kopf: -0.35, al: [-0.9, 0.2, -0.1], ar: [-0.7, 0.75, -0.5], bl: [-1.75, 0.25, 1.5], br: [-1.1, 0.5, 1.75] });
    } else if (h.vy > 3) {
      // Steigen: ein Knie hoch, der Gegenarm voraus — bei jedem Sprung das andere Bein.
      const hoch = Math.min(1, h.vy / 22);
      const [vorn, hint]: [D3, D3] = [[-1.55, 0.06, 1.5], [0.42 + hoch * 0.2, 0.06, 0.55]];
      const [aV, aH]: [D3, D3] = [[-2.2 - hoch * 0.5, 0.3, -0.45], [0.75, 0.55, -0.55]];
      ziel = H({ rumpf: 0.1 - hoch * 0.18, kopf: -0.12, dreh: h.bein * 0.3, bl: h.bein > 0 ? vorn : hint, br: h.bein > 0 ? hint : vorn, al: h.bein > 0 ? aH : aV, ar: h.bein > 0 ? aV : aH });
    } else {
      const f = Math.sin(uhr * 8) * 0.12;
      const fall = Math.min(1, Math.max(0, -h.vy) / 20);
      ziel = H({ rumpf: 0.16 + fall * 0.22, kopf: 0.02 - fall * 0.2, al: [-0.35 + f, 1.0 + fall * 0.45, -0.45], ar: [-0.35 - f, 1.0 + fall * 0.45, -0.45], bl: [-0.85 + f * 0.6, 0.14, 0.95], br: [-0.25 - f * 0.6, 0.14, 0.85] });
    }
    if (w.salto > 0) { schnell = 28; ziel = H({ rumpf: 0.95, kopf: 0.35, al: [-1.15, 0.12, -1.35], ar: [-1.15, 0.12, -1.35], bl: [-2.05, 0.1, 2.2], br: [-1.95, 0.1, 2.1] }); }
    if (w.trick) {
      // Erst zusammenziehen, dann drehen, kurz vor dem Ende wieder lang werden: So sieht man, wann man landen kann.
      const { art, t, seite } = w.trick;
      const eng = Math.min(1, Math.sin(Math.min(1, t * 1.15) * Math.PI) * 1.5);
      schnell = 30;
      if (t < 0.9) {
        if (art === 'salto') ziel = H({ rumpf: 0.35 + 0.75 * eng, kopf: 0.4 * eng, al: [-0.95, 0.16, -0.66], ar: [-0.95, 0.16, -0.66], bl: [-0.7 - 1.4 * eng, 0.12, 0.6 + 1.65 * eng], br: [-0.6 - 1.4 * eng, 0.12, 0.6 + 1.6 * eng] });
        else if (art === 'rueck') ziel = H({ rumpf: -0.3 + 0.7 * eng, kopf: -0.45 + 0.4 * eng, al: [-2.7 + 1.5 * eng, 0.4 - 0.2 * eng, -0.25 - 0.8 * eng], ar: [-2.7 + 1.5 * eng, 0.4 - 0.2 * eng, -0.25 - 0.8 * eng], bl: [-0.35 - 1.5 * eng, 0.08, 0.7 + 1.3 * eng], br: [-0.2 - 1.45 * eng, 0.08, 0.5 + 1.4 * eng] });
        else if (art === 'schraube') ziel = H({ rumpf: 0.02, kopf: 0, dreh: -seite * 0.35, al: [-0.12, 0.05, -0.3], ar: [-3.0, 0.1, -0.12], bl: [-0.12, 0.01, 0.2], br: [0.04, 0.01, 0.22] });
        else if (art === 'cork') ziel = H({ rumpf: 0.3, kopf: -0.1, dreh: -seite * 0.5, al: [-1.3, 0.75, -1.1], ar: [0.55, 1.05, -0.9], bl: [-1.75, 0.3, 1.5], br: [0.25, 0.32, 1.35] });
        else if (art === 'voll') ziel = H({ rumpf: 0.04, kopf: 0, dreh: -seite * 0.25, al: [-0.32, -0.12, -2.35], ar: [-0.42, -0.16, -2.2], bl: [-0.1, 0, 0.16], br: [0.02, 0, 0.2] });
        // Lang wie ein Brett, die Brust offen: Von allen Überschlägen sieht der am leichtesten aus und ist es nicht.
        else if (art === 'strecke') ziel = H({ rumpf: -0.26 - 0.1 * eng, kopf: -0.38, al: [-0.5, 1.45 + 0.2 * eng, -0.2], ar: [-0.5, 1.45 + 0.2 * eng, -0.2], bl: [0.16, 0.01, 0.08], br: [0.2, 0.01, 0.1] });
        else if (art === 'doppel') ziel = H({ rumpf: 0.35 + 0.85 * eng, kopf: 0.5 * eng, al: [-0.92, 0.14, -0.62], ar: [-0.92, 0.14, -0.62], bl: [-0.7 - 1.5 * eng, 0.1, 0.6 + 1.75 * eng], br: [-0.6 - 1.5 * eng, 0.1, 0.6 + 1.7 * eng] });
        else if (art === 'halten') ziel = H({ rumpf: -0.2, kopf: -0.55, al: [-0.1, 1.62, -0.08], ar: [-0.1, 1.62, -0.08], bl: [-0.42, 0.2, 1.05], br: [0.5, 0.16, 0.25] });
        else ziel = H({ rumpf: 0.62, kopf: -0.35, dreh: 0.45, al: [-0.95, 0.1, -0.12], ar: [-0.6, 2.35, -0.3], bl: [-1.95, 0.42, 1.95], br: [-1.5, 0.3, 2.15] });
      }
    }
    if (w.traegt && !['seil', 'stange', 'kante', 'wand', 'ueber'].includes(h.modus)) { ziel.al = [-1.05, 0.05, -1.25]; ziel.ar = [-1.05, 0.05, -1.25]; }
    const haelt = () => !!w.rauf?.blaster && !hieb && w.rolle <= 0 && !w.trick;
    if (w.rauf) {
      const { griff, ding } = w.rauf;
      if (w.rauf.hiebe !== hiebNr) { if (w.rauf.hiebe > hiebNr) seitHieb = 0; hiebNr = w.rauf.hiebe; } else seitHieb += dt;
      if (w.rauf.seit !== undefined) seitHieb = w.rauf.seit;
      hieb = seitHieb < 1.2 ? floSchlag(griff, seitHieb) : null;
      // Mit Pfanne, Degen oder Stab macht der Körper den Schlag des Boxers, der Arm führt das Ding: erst ausholen, dann durchziehen.
      if (ding && hieb && griff !== 3) {
        const q = Math.min(1, seitHieb / 0.13); schnell = 38;
        ziel = H(griff !== 1 ? { rumpf: 0.1 + 0.3 * q, dreh: 0.75 - 1.5 * q, ar: [-2.5 + 1.5 * q, 0.35 - 0.3 * q, -0.9 + 0.75 * q], al: [0.35, 0.45, -1.2], bl: [-0.75, 0.1, 0.8], br: [0.4, 0.12, 0.25] } : { rumpf: 0.26, dreh: -0.7 + 1.5 * q, ar: [-1.45, -0.5 + 1.1 * q, -0.5 + 0.35 * q], al: [0.3, 0.5, -1.4], bl: [-0.6, 0.12, 0.7], br: [0.35, 0.12, 0.3] });
      }
      if (haelt()) { const z2 = w.rauf.blaster === 'zielt'; schnell = Math.max(schnell, z2 ? 34 : 14); ziel.al = z2 ? [-1.24, -0.16, -0.4] : [-0.72, -0.12, -0.9]; ziel.ar = z2 ? [-0.94, 0.04, -1] : [-0.4, 0.06, -1.3]; }
    } else { hieb = null; hiebNr = 0; seitHieb = 9; }
    // Auf der steilen Mansarde klettert er bäuchlings, Hand über Hand.
    if (steil && h.modus === 'boden') {
      const v = Math.hypot(vh, h.vy); phase += dt * ((v < 0.5 || h.rutscht ? 0 : 1.2 + v * 0.35) - (vh < 0.6 ? 0 : 5 + vh * 0.82)); const s = Math.sin(phase);
      ziel = H({ rumpf: 0.06, kopf: -0.5, dreh: s * 0.14, kipp: s * 0.06, al: [-2.2 - s * 0.55, ARM_AUF, -0.75 + s * 0.55], ar: [-2.2 + s * 0.55, ARM_AUF, -0.75 - s * 0.55], bl: [-0.95 + s * 0.55, 0.42, 1.5 - s * 0.55], br: [-0.95 - s * 0.55, 0.42, 1.5 + s * 0.55] });
    }
    const g = 1 - Math.exp(-schnell * dt);
    for (const f of FELDER) z[f] = mische(z[f], ziel[f], erst ? 1 : g);
    for (const f of GLIEDER) z[f] = [0, 1, 2].map((i) => mische(z[f][i]!, ziel[f][i]!, erst ? 1 : g)) as D3;

    if (h.modus !== 'schwimmt') flach = 0;
    // Kraularme kreisen: vorn eintauchen, unter dem Körper durchziehen, seitlich zurück. Ein Winkel, der umläuft, lässt sich nicht überblenden.
    else if (flach > 0.4 && spiegelTief(h) <= 0.35) {
      const zug = (a: number, alt: D3): D3 => { const w2 = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI; const k = Math.min(1, (flach - 0.4) / 0.35); const rueck = Math.max(0, Math.sin(w2)); const vorn2 = Math.max(0, -Math.cos(w2)); const n: D3 = [w2, 0.1 + 0.62 * rueck * (1 - vorn2) + ARM_AUF * vorn2, -0.1 - 0.75 * Math.max(0, -Math.sin(w2)) - 0.3 * rueck]; return k > 0.95 ? n : [alt[0] + Math.atan2(Math.sin(n[0] - alt[0]), Math.cos(n[0] - alt[0])) * k, mische(alt[1], n[1], k), mische(alt[2], n[2], k)]; };
      z.al = zug(phase, z.al); z.ar = zug(phase + Math.PI, z.ar);
    }

    // --- Lage im Raum ---
    weg.lerp(v2.set(lage.x - h.x, lage.y - h.y, lage.z - h.z), erst ? 1 : 1 - Math.exp(-22 * dt));
    wurzel.position.set(h.x, h.y, h.z).add(weg);
    wurzel.scale.setScalar(GROESSE);
    v0.set(0, 1, 0);
    v1.set(Math.cos(h.blick), 0, Math.sin(h.blick));
    let ab = 0;
    if (steil) { const l = Math.hypot(1, steil.st); v0.set(steil.gx / l, steil.st / l, steil.gz / l); v1.set(steil.gx, 0, steil.gz); }
    else if (h.modus === 'wand' && h.wand) {
      const n = h.wand;
      if (h.vy < -1 && vh < 4) v1.set(-n.nx, 0, -n.nz);
      else if (h.dauer > 0.5 && vh < 3.5 && h.vy < 7.5) v1.set(-n.nx, 0, -n.nz);
      else if (Math.abs(h.vy) > vh) { v0.set(n.nx, 0.42, n.nz).normalize(); v1.set(h.vx, Math.max(2, h.vy), h.vz); ab = 0.32; }
      else { v0.set(n.nx * 0.72, 1, n.nz * 0.72).normalize(); v1.set(h.vx, h.vy * 0.4, h.vz); }
    } else if (h.modus === 'schwimmt') {
      // Vom Stehen ins Liegen: Der Kopf zeigt voraus, die Brust nach unten. Unter Wasser folgt der Körper der Richtung, in die er taucht.
      const unten = spiegelTief(h) > 0.35; const [c, s] = [Math.cos(h.blick), Math.sin(h.blick)];
      const steigt = unten ? Math.max(-1.1, Math.min(0.8, h.vy / Math.max(1.1, vh))) : 0.1;
      v3.set(c, steigt, s).normalize(); v0.set(0, 1, 0).lerp(v3, THREE.MathUtils.smoothstep(flach, 0, 1)).normalize(); v1.set(c * (1 - flach), -flach - 0.02, s * (1 - flach));
      const mitte = 0.92 * GROESSE; const m2 = h.y + mitte + (unten ? 0 : flach * (TREIBT - mitte - 0.13) + (1 - flach) * Math.sin(uhr * 2.1) * 0.035);
      wurzel.position.set(h.x - v0.x * mitte, m2 - v0.y * mitte, h.z - v0.z * mitte);
    } else if (h.modus === 'boot') { wurzel.position.set(h.x - Math.cos(h.blick) * 0.36, h.y - 0.02, h.z - Math.sin(h.blick) * 0.36);
    } else if (h.modus === 'stange' && h.stange) {
      // Der ganze Körper hängt an der Stange und schwingt mit ihr.
      const [si, co] = [Math.sin(h.stange.w), Math.cos(h.stange.w)];
      v0.set(-h.stange.dx * si, co, -h.stange.dz * si); v1.set(h.stange.dx * co, si, h.stange.dz * co);
    } else if (h.modus === 'boden' && Math.abs(h.hang) > 0.05) { const k = -h.hang * 0.22; v0.set(Math.cos(h.blick) * -k, 1, Math.sin(h.blick) * -k).normalize(); }
    else if (h.modus === 'luft') { const k = Math.min(0.34, vh / 60) * (h.vy > 0 ? 1 : 0.5); v0.set(Math.cos(h.blick) * k, 1, Math.sin(h.blick) * k).normalize(); }
    v1.addScaledVector(v0, -v1.dot(v0));
    if (v1.lengthSq() < 1e-4) v1.set(Math.sin(h.blick), 0, -Math.cos(h.blick));
    v1.normalize();
    v3.crossVectors(v0, v1);
    m.makeBasis(v3, v0, v1);
    q0.setFromRotationMatrix(m);
    wurzel.quaternion.slerp(q0, erst ? 1 : 1 - Math.exp(-(h.modus === 'stange' ? 40 : 14) * dt));
    const um = w.salto > 0 ? w.salto : 0;
    huefte.rotation.set(um > 0 ? (1 - um) * Math.PI * 2 : 0, 0, z.kipp + rolle);
    if (w.trick) {
      const { art, t, seite } = w.trick;
      const e = Math.min(1, 0.3 * t + 0.7 * t * t * (3 - 2 * t)) * Math.PI * 2;
      if (art === 'griff') huefte.rotation.set(-0.12 * Math.sin(t * Math.PI), -0.5 * Math.sin(t * Math.PI), 0.42 * Math.sin(t * Math.PI));
      // Brust nach unten, Arme weit: So lange er schwebt, liegt er in der Luft.
      else if (art === 'halten') { const g2 = Math.min(1, Math.sin(t * Math.PI) * 1.2); huefte.rotation.set(1.02 * g2, 0, seite * 0.1 * g2); }
      else if (art === 'voll' || art === 'doppel') huefte.quaternion.setFromAxisAngle(art === 'voll' ? v2.set(0, -seite, 0) : v2.set(1, 0, 0), e * 2);
      else huefte.quaternion.setFromAxisAngle(art === 'schraube' ? v2.set(0, -seite, 0) : art === 'cork' ? v2.set(0.8, -0.75 * seite, 0.35 * seite).normalize() : v2.set(art === 'rueck' || art === 'strecke' ? -1 : 1, 0, 0), e);
    }
    huefte.position.set(0, 0.965 - z.tief - ab, (h.modus === 'wand' && (h.vy < -1 || h.dauer > 0.5)) || (h.modus === 'kante' && h.kante!.zieht <= 0) || (steil && h.modus === 'boden') ? 0.12 : 0);
    // Der tiefere Fuß steht wirklich auf dem Boden: Die Hüfte richtet sich nach den Beinen, nicht umgekehrt.
    if (h.modus === 'boden' && um === 0 && w.rolle <= 0 && !h.rutscht && !steil) {
      const unten = ([z.bl, z.br] as const).map((b, i) => { const [k1, k2] = [b[0], b[0] + b[2]]; const f = k2 + fussWinkel(b, vh, i ? -1 : 1); const y = G.beinY - G.huefte - G.oberschenkel * Math.cos(k1) - G.unterschenkel * Math.cos(k2); return Math.min(y - 0.09 * Math.cos(f) + 0.062 * Math.sin(f), y - 0.09 * Math.cos(f) - 0.15 * Math.sin(f)); });
      const hopp = vh > 3 ? Math.min(1, (vh - 3) / 9) * 0.075 * Math.max(0, Math.sin(phase * 2 + 0.9)) : 0;
      huefte.position.y = mische(huefte.position.y, -Math.min(unten[0]!, unten[1]!) + hopp, h.dauer < 0.15 ? 0.5 : 1);
    }
    brust.rotation.set(z.rumpf, z.dreh, -z.kipp - rolle * 0.3);
    kopf.rotation.set(z.kopf - z.rumpf * 0.45, -z.dreh * 0.75, 0);
    kopf.position.y = G.kopf - G.brust - 0.054; kopf.scale.setScalar(KOPF); hals.scale.setScalar((1 + KOPF) / 2);
    al.o.rotation.set(z.al[0], 0, z.al[1], 'ZXY'); al.u.rotation.x = z.al[2];
    ar.o.rotation.set(z.ar[0], 0, -z.ar[1], 'ZXY'); ar.u.rotation.x = z.ar[2];
    // Hebt sich der Arm, hebt sich die Schulter mit.
    for (const [q, s, g2] of [[al, 1, z.al], [ar, -1, z.ar]] as const) { const hoch = THREE.MathUtils.smoothstep(Math.max(Math.abs(g2[0]), Math.abs(g2[1])), 0.6, 2.6); q.o.position.set(s * (G.schulterX - SCHMAL - hoch * 0.03), G.schulterY - G.brust - 0.086 + hoch * 0.141, G.schulterZ + (g2[0] < 0 ? hoch * 0.012 : -hoch * 0.02)); }
    bl.o.rotation.set(z.bl[0], 0, z.bl[1], 'ZXY'); bl.u.rotation.x = z.bl[2];
    br.o.rotation.set(z.br[0], 0, -z.br[1], 'ZXY'); br.u.rotation.x = z.br[2];
    for (const [q, b, i] of [[bl, z.bl, 1], [br, z.br, -1]] as const) q.f.rotation.set(h.modus === 'boden' || h.modus === 'wand' ? fussWinkel(b, vh, i) : h.modus === 'schwimmt' || h.modus === 'boot' ? 1.05 : 0.42, 0, 0);
    {
      const frei = h.modus === 'boden' && um === 0 && w.rolle <= 0 && !w.trick && !(w.rauf && (hieb || vh < 3)) && !steil && !h.rutscht && !(h.schmal && vh < 7) && h.satz <= 0.1;
      const feder = Math.max(1 - h.dauer / 0.24, Math.min(1, (w.hart ?? 0) * 2.2), Math.min(1, lad * 6));
      const soll = frei ? 1 - Math.max(0, Math.min(1, feder)) : 0;
      const g3 = erst ? 1 : 1 - Math.exp(-(soll > echt ? 14 : 26) * dt);
      echt += (soll - echt) * g3; echtArme += ((w.traegt || w.winkt || haelt() ? 0 : soll) - echtArme) * g3; tempo += (vh - tempo) * (erst ? 1 : 1 - Math.exp(-12 * dt));
      const koerper = { huefte, brust, kopf, al, ar, bl, br };
      if (echt > 0.004) auflegen(koerper, gang.bild(tempo, dt, uhr), echt, echtArme);
      const wacht = !!w.rauf && !haelt() && (h.modus === 'boden' || !!hieb) && um === 0 && w.rolle <= 0 && (!!hieb || vh < 3 || w.aua > 0.2);
      rauft += ((wacht ? 1 : 0) - rauft) * (erst ? 1 : 1 - Math.exp(-(wacht ? 26 : 12) * dt));
      if (w.rauf && rauft > 0.004) {
        let soll2 = floDeckung(uhr); if (hieb) soll2 = soll2.map((x, i) => x + (hieb!.d[i]! - x) * hieb!.g); if (w.aua > 0.05 && !hieb) soll2 = floTreffer(soll2, w.aua, w.rauf.seite ?? 1);
        // Von Schlag zu Schlag wird überblendet, so schnell, dass der Treffer hart bleibt.
        if (!raufhaltung) raufhaltung = soll2.slice(); else { const g4 = 1 - Math.exp(-(hieb ? 60 : 22) * dt); for (let i = 0; i < soll2.length; i++) raufhaltung[i]! += (soll2[i]! - raufhaltung[i]!) * g4; }
        auflegen(koerper, raufhaltung, rauft, w.rauf.ding && w.rauf.griff !== 3 && hieb ? rauft * 0.15 : rauft);
      } else raufhaltung = null;
      // Im Sprung und beim Abrollen: Aufnahmen, die nicht umlaufen. Tricks, Saltos und tiefe Stürze bleiben gerechnet.
      const inLuft = h.modus === 'luft' && um === 0 && !w.trick; const inRolle = w.rolle > 0 && h.modus === 'boden';
      if ((inLuft && !warLuft) || (inRolle && !warRolle)) andersherum = !andersherum;
      if (inLuft && !warLuft) luft = Math.max(luft, erst ? 1 : 0); warLuft = inLuft; warRolle = inRolle;
      const sollLuft = inLuft ? 0.92 * (1 - THREE.MathUtils.smoothstep(-h.vy, 17, 26)) : 0;
      luft += (sollLuft - luft) * (erst ? 1 : 1 - Math.exp(-(sollLuft > luft ? 16 : 24) * dt)); rollt += ((inRolle ? 1 : 0) - rollt) * (erst ? 1 : 1 - Math.exp(-(inRolle ? 30 : 12) * dt));
      if (luft > 0.004) { const b = flug.sprung(h.vy, vh, andersherum); const y = huefte.position.y; const [x0, z0] = [huefte.position.x, huefte.position.z]; auflegen(koerper, b, luft, w.traegt ? 0 : luft); huefte.position.set(x0, y, z0); }
      if (rollt > 0.004 && inRolle) auflegen(koerper, flug.rolle(1 - w.rolle, andersherum), rollt, rollt);
    }
    wurzel.updateMatrixWorld(true);
    inv.copy(wurzel.matrixWorld).invert();

    // Halbe Gelenke: Sie drehen nur halb mit.
    halb(taille, brust, QI); halb(hals, kopf, QI);
    halb(al.h0, al.o, QL); halb(ar.h0, ar.o, QR); halb(al.h1, al.u, QI); halb(ar.h1, ar.u, QI);
    for (const q of [bl, br]) { halb(q.h0, q.o, QI); halb(q.h1, q.u, QI); }
    erst = false;
    // Augen: kleine Sprünge, dazu alle paar Sekunden ein Lidschlag
    const bl0 = (uhr + Math.sin(uhr * 0.31) * 0.8) % 3.7;
    blink.value = bl0 < 0.16 ? Math.sin((bl0 / 0.16) * Math.PI) : h.modus === 'luft' && h.vy < -25 ? 0.35 : 0;
    miene(!!w.lacht, !!w.redet, dt, uhr);
    const [bx, by] = [Math.sin(Math.floor(uhr * 0.9) * 12.9) * 0.16, Math.sin(Math.floor(uhr * 0.9) * 7.7) * 0.07];
    for (const q of augen) q.rotation.set(q.rotation.x + (by - q.rotation.x) * 0.4, q.rotation.y + (bx - q.rotation.y) * 0.4, 0);
    // Im Lauf ballen sich die Hände halb, an Seil und Kante greifen sie zu.
    { const f = w.rauf ? 1 : h.modus === 'boot' ? 1 : h.modus === 'seil' || h.modus === 'stange' ? 0.9 : h.modus === 'boden' ? 0.12 + 0.5 * Math.min(1, Math.hypot(h.vx, h.vz) / 7) : 0.2; faust += (f - faust) * Math.min(1, 9 * dt); greifen(faust, faust * 0.85); }
    nahe.grip.visible = h.modus === 'seil';
    if (h.modus === 'seil') { wurzel.updateMatrixWorld(true); inv.copy(wurzel.matrixWorld).invert(); v0.setFromMatrixPosition(al.h.matrixWorld).add(v2.setFromMatrixPosition(ar.h.matrixWorld)).multiplyScalar(0.5).applyMatrix4(inv); nahe.grip.position.copy(v0); nahe.grip.position.y -= 0.02; }
    {
      const inLuft = h.modus === 'luft'; const los = inLuft && !flog && h.vy > 1; const da = !inLuft && flog && h.modus === 'boden';
      feder = federTakt(feder, { luft: inLuft, stoss: los ? Math.min(1, h.vy / 16) : 0, aufprall: da ? Math.min(1, 0.35 + (w.hart ?? 0)) : 0, vy: h.vy, ruhig: !!w.ruhig }, dt); flog = inLuft;
      const zeigt = !w.flach && feder.lang > 0.012 && (inLuft || h.modus === 'boden');
      for (const q of spiralen) { q.g.visible = zeigt; if (zeigt) { q.w.scale.y = feder.lang; q.p.position.y = -feder.lang; } }
      stahl.emissiveIntensity = 0.35 + Math.min(1.6, Math.abs(feder.v) * 0.5);
      if (Math.abs(feder.zug) > 0.002 && (inLuft || h.modus === 'boden') && w.rolle <= 0) { const k = 1 + feder.zug; wurzel.scale.set(GROESSE / Math.sqrt(k), GROESSE * k, GROESSE / Math.sqrt(k)); }
    }
    sohle.emissiveIntensity = w.flach ? 0 : 0.25 + lad * 2.6;
    if (w.aua > 0 || rot) { rot = w.aua > 0; for (const m2 of stoffe) m2.emissive.setRGB(w.aua * 0.2, w.aua * 0.02, 0); }
  }
  /** Fußspitzen in der Welt, für die Lichtspur. */
  const fuesse = (l: THREE.Vector3, r: THREE.Vector3) => [bl.f.localToWorld(l.set(0, -0.08, -0.05)), br.f.localToWorld(r.set(0, -0.08, -0.05))] as const;
  const haende = (l: THREE.Vector3, r: THREE.Vector3) => [al.h.localToWorld(l.set(0, -0.08, 0.02)), ar.h.localToWorld(r.set(0, -0.08, 0.02))] as const;
  return { wurzel, stellen, fein, fuesse, haende, rechteHand: ar.h, aufraeumen: () => { skelett.dispose(); for (const t of muell) t.dispose(); } };
}
