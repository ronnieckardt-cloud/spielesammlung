import { zielOrte, type Lauf } from './auftrag';
import { baeumeNah, dingeNah } from './dinge';
import type { Ort } from './orte';
import { durchDieTuer, raumBei } from './raeume';
import { bodenHoehe, grund, nahe, randHoehe } from './stadt';

/** Weite Wege überspringen — rein, getestet. Wer nur irgendwohin muss, darf gleich dort sein. Alles, was auf Zeit geht oder ein Rätsel ist, läuft man selbst. */
export const LOHNT = 70;
/** Eine freie Stelle auf der Straße, möglichst nah an `o` und nicht genau darauf. */
export function nebenan(o: Ort): Ort | null {
  for (const r of [7, 9, 11, 14, 17, 21, 26, 32, 40, 50]) for (let i = 0; i < 16; i++) {
    const a = Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 8);
    const [x, z] = [o.x + Math.cos(a) * r, o.z + Math.sin(a) * r];
    const y = grund(x, z);
    if (nahe(x, z, 1).length || dingeNah(x, z, 1).length || baeumeNah(x, z, 1).length || Math.abs(bodenHoehe(x, z, y + 1) - y) > 0.3) continue;
    // Nicht am Hang und nicht im Wasser: ringsum ist es gleich hoch.
    if ([0, 1, 2, 3].some((k) => Math.abs(grund(x + Math.cos((k * Math.PI) / 2) * 2, z + Math.sin((k * Math.PI) / 2) * 2) - y) > 0.8)) continue;
    return { x, y, z };
  }
  return null;
}
/** Ein paar Schritte vor jemandem, draußen wie drinnen: So weit steht man, wenn ein Auftrag aus der Liste beginnt. */
export function davor(o: Ort): Ort {
  for (const [r, luft] of [[2.4, 0.5], [3, 0.5], [3.6, 0.5], [2, 0.3], [2.6, 0.3], [3.2, 0.3], [3.8, 0.3]] as const) for (let i = 0; i < 16; i++) {
    const a = Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 8);
    const [x, z] = [o.x + Math.cos(a) * r, o.z + Math.sin(a) * r];
    const y = bodenHoehe(x, z, o.y + 0.6);
    if (Math.abs(y - o.y) < 0.35 && raumBei(x, z) === raumBei(o.x, o.z) && !nahe(x, z, luft).some((h) => randHoehe(h, x, z) > y + 0.5 && (h.y0 ?? 0) < y + 1.8) && !dingeNah(x, z, luft).some((d) => d.y1 > y + 0.4 && d.y0 < y + 1.8) && !baeumeNah(x, z, 0.6).length) return { x, y, z };
  }
  return o;
}
/** Wohin der Knopf „Gleich hin“ führt, oder null, wenn es ihn gerade nicht gibt. */
export function abkuerzung(l: Lauf | null, h: Ort): { nach: Ort; ziel: Ort; weit: number } | null {
  const s = l?.a.stufen[l.stufe];
  if (!l || !s || l.aktiv || !['hin', 'reden', 'rauferei', 'jagd', 'suchen', 'schleichen', 'verdacht'].includes(s.art)) return null;
  if ('frist' in s && s.frist) return null;
  if (s.art === 'hin' && s.raet) return null;
  const z0 = s.art === 'schleichen' ? s.von : zielOrte(l).map((o) => ({ o, d: Math.hypot(o.x - h.x, o.z - h.z) })).sort((a, b) => a.d - b.d)[0]?.o;
  if (!z0) return null;
  // Drinnen geht man selbst zur Tür. Wer draußen steht und hinein muss, landet vor der Haustür.
  if (raumBei(h.x, h.z)) return null;
  const ziel = durchDieTuer(h, z0);
  const weit = Math.hypot(ziel.x - h.x, ziel.z - h.z);
  if (weit < LOHNT) return null;
  const nach = nebenan(ziel);
  return nach ? { nach, ziel, weit } : null;
}
