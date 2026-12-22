import { route, type Punkt } from './auftrag';
import type { Auto, Eingabe } from './fahren';
import { SPUREN, nahe, type Wagen } from './verkehr';

/**
 * Ein Fahrer mit Augenmaß — **nur für die Tests**.
 *
 * Er folgt der Wegführung, bremst vor Knicken, wechselt auf die freiere Spur und fährt niemandem hinten
 * drauf. `hoechstens` ist sein Mut in m/s. Er beweist, dass jeder Auftrag mit echtem Verkehr zu schaffen ist.
 */
export function botFahren(a: Auto, ziel: Punkt, danach: Punkt | null, halten: boolean, verkehr: readonly Wagen[], hoechstens: number): Eingabe {
  const weg = route(a, ziel);
  let p = weg[0]!;
  let folge = weg[1] ?? danach;
  if (weg.length > 1 && Math.hypot(p.x - a.x, p.z - a.z) < 5) {
    p = weg[1]!;
    folge = weg[2] ?? danach;
  }
  const d = Math.hypot(p.x - a.x, p.z - a.z);
  let zx = p.x;
  let zz = p.z;

  // Lange Gerade auf der Straße: in der freieren eigenen Spur bleiben.
  const aufStrasse = Math.abs(a.x) < 9;
  const richtung = Math.sign(p.z - a.z) || -1;
  const freiAuf = (x: number) => {
    let frei = 80;
    for (const w of verkehr) {
      const s = SPUREN[w.spur]!;
      if (Math.abs(s.x - x) > 2.2) continue;
      const v = (nahe(w.z, a.z) - a.z) * richtung;
      if (v > -5 && v < 80) frei = Math.min(frei, Math.max(0, v - 5));
    }
    return frei;
  };
  if (aufStrasse && Math.abs(p.z - a.z) > 22 && Math.abs(p.x) < 9) {
    const spuren = [-richtung * 1.9, -richtung * 5.1];
    const wert = (x: number) => freiAuf(x) - Math.abs(x - a.x) * 1.5;
    zx = wert(spuren[0]!) >= wert(spuren[1]!) ? spuren[0]! : spuren[1]!;
    zz = a.z + richtung * Math.max(13, Math.abs(a.v) * 0.8);
  }

  const soll = Math.atan2(-(zx - a.x), -(zz - a.z));
  let w = soll - a.blick;
  while (w > Math.PI) w -= Math.PI * 2;
  while (w < -Math.PI) w += Math.PI * 2;

  // Tempo am Knick aus dem Winkel zum nächsten Stück.
  let anKnick = hoechstens;
  if (p === ziel && halten) anKnick = 0;
  else if (folge) {
    const e = Math.atan2(-(folge.x - p.x), -(folge.z - p.z)) - Math.atan2(-(p.x - a.x), -(p.z - a.z));
    if (Math.cos(e) < 0.9) anKnick = a.x < -20 ? 5.5 : 8; // Sand hält schlechter
  }
  let v = Math.min(hoechstens, Math.sqrt(anKnick * anKnick + 2 * 7 * Math.max(0, d - 2)));
  if (Math.abs(w) > 0.5) v = Math.min(v, Math.abs(w) > 1.2 ? 4.5 : 8);

  // Niemandem hinten drauf — geprüft im Schlauch vor der Nase.
  const fx = -Math.sin(a.blick);
  const fz = -Math.cos(a.blick);
  for (const k of verkehr) {
    const s = SPUREN[k.spur]!;
    const dx = s.x - a.x;
    const dz = nahe(k.z, a.z) - a.z;
    const vorn = dx * fx + dz * fz;
    const quer = Math.abs(dx * fz - dz * fx);
    const schraeg = Math.abs(fz) < 0.8 ? 4.4 : 2.2;
    if (vorn > 0 && vorn < 45 && quer < schraeg) {
      const kv = Math.max(0, k.v * s.richtung * fz);
      v = Math.min(v, kv + Math.sqrt(2 * 6 * Math.max(0, vorn - 6.5)));
    }
  }
  // Quer über die Fahrbahn: Wer einem Wagen in die Bahn käme, wartet davor.
  if (Math.abs(fx) > 0.6 && Math.abs(w) < 0.6) {
    for (const k of verkehr) {
      const s = SPUREN[k.spur]!;
      const dx = (s.x - a.x) * Math.sign(fx);
      if (dx < 1 || dx > 22) continue;
      const t = dx / Math.max(6, Math.abs(a.v));
      if (Math.abs(nahe(k.z, a.z) - a.z + s.richtung * k.v * t) < 7.5) v = Math.min(v, Math.sqrt(2 * 7 * Math.max(0, dx - 5)));
    }
  }
  const lenken = Math.max(-1, Math.min(1, -w * 2.4));
  if (Math.abs(a.v) > v + 0.6) return { lenken, gas: 0, bremse: Math.min(1, (Math.abs(a.v) - v) / 4), handbremse: false };
  return { lenken, gas: v < 0.5 ? 0 : Math.min(1, 0.3 + (v - a.v) / 5), bremse: 0, handbremse: false };
}
