import { describe, expect, it } from 'vitest';
import { rng } from '../core/rng';
import { heldAmStart, type Held } from './bewegung';
import { parcoursLauf } from './bot';
import { STAND_NEU } from './stand';
import { WEG_NACH, abbildJetzt, aufzugSauber, auspacken, dazu, packen, pufferNeu, sendeAbstand, verzugTakt, type Gestik } from './mitspieler';
import { KLASSISCH, strecke } from './rennen';
import { neuesRad } from './rad';
import { HAEUSER } from './stadt';

const RUHE: Gestik = { salto: 0, rolle: 0, hart: 0, trick: null };
const hin = (h: Held, g = RUHE) => auspacken(JSON.parse(JSON.stringify(packen(h, g, 1000))))!;
describe('Freunde: Bündel', () => {
  it('bringt jede Art der Bewegung heil hinüber', () => {
    const haus = HAEUSER[17]!; const p = { x: 12.34, y: 5.6, z: -78.9, blick: 1.23, dauer: 0.4 };
    const alle: Partial<Held>[] = [{ modus: 'boden' }, { modus: 'luft', vy: -12 }, { modus: 'wand', wand: { haus, nx: 1, nz: 0 } }, { modus: 'kante', kante: { haus, nx: 0, nz: -1, oben: 9.5, zieht: 0.4, x: 12, z: -78 } }, { modus: 'stange', stange: { nr: 2, w: 0.5, v: 1, dx: 1, dz: 0, p: 0.3 } }, { modus: 'seil', seil: { nr: 1, t: 0.4, v: 9 } }, { modus: 'schwimmt' }, { modus: 'boot' }, { modus: 'boden', rad: { ...neuesRad(2), hoch: 0.7, tritt: 5 } }, { modus: 'ueber', ueber: { art: 'kong', t: 0.3, dauer: 0.5, ax: 1, ay: 2, az: 3, bx: 4, by: 5, bz: 6, oben: 3, vor: 0.4, nach: 0.6, aus: 9, stil: true } }];
    for (const q of alle) { const a = hin(heldAmStart({ ...p, ...q })); expect(a.held.modus).toBe(q.modus); expect(a.held).toMatchObject({ x: 12.34, y: 5.6, z: -78.9, blick: 1.23 }); if (q.kante) expect(a.held.kante!.haus).toBe(haus); if (q.wand) expect(a.held.wand!.haus).toBe(haus); if (q.rad) expect(a.held.rad).toMatchObject({ art: 2, hoch: 0.7 }); if (q.ueber) expect(a.held.ueber).toMatchObject({ art: 'kong', bz: 6, stil: true }); }
    expect(hin(heldAmStart(p), { salto: 0.5, rolle: 0, hart: 0, trick: { art: 'salto', t: 0.25, seite: -1 } }).gestik).toMatchObject({ salto: 0.5, trick: { art: 'salto', t: 0.25, seite: -1 } });
    expect(JSON.stringify(packen(heldAmStart({ ...p, ...alle[9] }), RUHE, 123456)).length).toBeLessThan(330);
  });
  it('wirft weg, was nicht stimmt, statt es zu zeichnen', () => {
    const gut = packen(heldAmStart({ x: 1 }), RUHE, 5);
    const falsch: unknown[] = [null, 'x', {}, { ...gut, f: 99 }, { ...gut, t: NaN }, { ...gut, p: gut.p.slice(1) }, { ...gut, p: gut.p.map(() => 1e9) }, { ...gut, p: [...gut.p.slice(0, 5), 'a', ...gut.p.slice(6)] }, { ...gut, p: [44, ...gut.p.slice(1)] }, { ...gut, p: [2, ...gut.p.slice(1)], e: [99999, 1, 0] }, { ...gut, p: [6, ...gut.p.slice(1)], e: [1] }, { ...gut, r: [1, 2] }];
    for (const q of falsch) expect(auspacken(q)).toBeNull();
    expect(auspacken({ ...gut, z: 1e9 })!.tore).toBeLessThan(100);
  });
  it('zieht nur an, was es gibt', () => {
    const a = aufzugSauber({ an: { oben: '<b>', hose: STAND_NEU.an.hose }, rad: 'x'.repeat(99), lack: 5 });
    expect(a.an.hose).toBe(STAND_NEU.an.hose); expect(a.an.oben).toMatch(/^o-/); expect([a.rad, a.lack]).toEqual(['', '']); expect(aufzugSauber(null).an.kopf).toMatch(/^k-/);
  });
});

describe('Freunde: Bild', () => {
  // Ein echter Lauf über drei Strecken, durch eine wacklige Leitung geschickt.
  for (const id of ['h-0', 'h-2', 'h-5']) it(`zeigt einen Läufer auf ${id} dort, wo er eben war`, () => {
    const spur: { t: number; h: Held }[] = []; parcoursLauf(strecke(id), true, KLASSISCH, undefined, (h, s) => spur.push({ t: s * 1000, h }));
    const z = rng(id); const UHR = 5e5; let [puffer, gesendet, zuletzt, vor] = [pufferNeu(), -1e9, null as Held | null, '']; const post: { an: number; b: unknown }[] = [];
    const fehler: number[] = []; let ruck = 0;
    for (const { t, h } of spur) {
      if (t - gesendet >= sendeAbstand({ nah: true, bewegt: true, rennen: true }) || (h.modus !== vor && t - gesendet > 90)) { gesendet = t; vor = h.modus; if (z.zahl() > 0.03) post.push({ an: t + 40 + z.zahl() * 70, b: JSON.parse(JSON.stringify(packen(h, RUHE, t + UHR))) }); }
      while (post.length && post[0]!.an <= t) puffer = dazu(puffer, auspacken(post.shift()!.b)!, t);
      puffer = verzugTakt(puffer, 1 / 60);
      const a = abbildJetzt(puffer, t); if (!a || t < 1500) continue;
      const echt = spur.reduce((d, q) => (Math.abs(q.t + UHR - a.t) < Math.abs(d.t + UHR - a.t) ? q : d)).h;
      if (a.t - UHR < t - 60) fehler.push(Math.hypot(a.held.x - echt.x, a.held.y - echt.y, a.held.z - echt.z));
      if (zuletzt) ruck = Math.max(ruck, Math.hypot(a.held.x - zuletzt.x, a.held.y - zuletzt.y, a.held.z - zuletzt.z)); zuletzt = a.held;
    }
    fehler.sort((a, b) => a - b); expect(fehler.length).toBeGreaterThan(300);
    expect(fehler[Math.floor(fehler.length / 2)]!).toBeLessThan(0.12); expect(fehler[Math.floor(fehler.length * 0.95)]!).toBeLessThan(0.7); expect(ruck).toBeLessThan(1.6);
  });
  it('verschwindet, wenn lange nichts kommt, und läuft bis dahin nicht davon', () => {
    let p = pufferNeu(); for (let i = 0; i < 6; i++) p = dazu(p, { t: i * 200, held: heldAmStart({ x: i * 2, vx: 10, modus: 'boden' }), gestik: RUHE, tore: 0 }, 1000 + i * 200);
    const spaet = abbildJetzt(p, 6000)!; expect(spaet.held.x).toBeLessThan(13); expect(spaet.held.vx).toBe(0); expect(abbildJetzt(p, 2000 + WEG_NACH + 1)).toBeNull();
  });
  it('gleitet nie quer durch die Stadt, wenn jemand Bus fährt', () => {
    let p = pufferNeu(); p = dazu(p, { t: 0, held: heldAmStart({ x: 0 }), gestik: RUHE, tore: 0 }, 0); p = dazu(p, { t: 200, held: heldAmStart({ x: 700 }), gestik: RUHE, tore: 0 }, 200); p = { ...p, verzug: 100 };
    for (let t = 100; t < 320; t += 10) expect([0, 700]).toContain(abbildJetzt(p, t)!.held.x);
  });
  it('fängt neu an, wenn der andere neu geladen hat', () => { let p = dazu(pufferNeu(), { t: 9e5, held: heldAmStart(), gestik: RUHE, tore: 0 }, 1000); p = dazu(p, { t: 50, held: heldAmStart({ x: 5 }), gestik: RUHE, tore: 0 }, 2000); expect(abbildJetzt(p, 2100)!.held.x).toBe(5); });
});
