import { FEDERT, dingeNah, obenAuf, type Ding } from './dinge';
import { NACHSICHT, SCHRITT, SCHWERE, ausDemWasser, hangFaktor, heldAmStart, kopie, standHoehe, steigung, type Eingabe, type Ereignis, type Held, type P3, type Uhr } from './bewegung';
import { GRENZE, WASSER, hinaus, imWasser, nahe, neigung, randHoehe } from './stadt';

/**
 * Flo auf dem Trial-Rad — rein, getestet. Dieselbe Stadt, andere Regeln.
 *
 * **Zwei Arten zu springen.** In Fahrt lädt man und nimmt den Schwung mit. Aus dem Stand zielt der Stick: Wohin und wie weit,
 * zeigt der Ring, und genau dort bleibt das Rad stehen. Das ist Trial: von Kiste zu Kiste, ohne einen Fuß abzusetzen.
 *
 * **Echte Kräfte.** Eine Rampe wirft einen so hoch, wie man schnell ist, Dächer ziehen seitlich hinunter, und ein Hang, der mit
 * einem fällt, landet weich. Am Vorderrad hängt ein Pendel: Wer den Kipppunkt hält, fährt auf dem Hinterrad.
 *
 * **Ein Knopf, drei Kunststücke.** In Fahrt hebt er das Vorderrad, beim Bremsen das Hinterrad (und wer mag, dreht darauf um), im Stand
 * hüpft Flo auf dem Hinterrad. Aus diesem Hüpfen heraus springt es sich höher und weiter, genau wie im echten Trial.
 */
export type Rad = {
  /** Vorderrad hoch (plus), Schräglage, Lenkeinschlag: fürs Bild. */
  nick: number; neig: number; lenk: number;
  /** Kurbelwinkel und gerollter Weg. */
  tritt: number; weg: number;
  /** So lange steht das Rad nach einer Punktlandung noch still. */
  halt: number;
  /** Zielt oder fliegt aus dem Stand. */
  steh: boolean;
  /** Fahren auf dem Hinterrad: Winkel, Winkeltempo und wie lange schon. */
  hoch: number; hochV: number; hochZeit: number;
  /** Hinterrad hoch beim Bremsen: Winkel und wie lange schon. */
  vorn: number; vornZeit: number; sinkt: boolean;
  /** Hüpfen auf dem Hinterrad: wie lange schon, und wie lange der Schwung daraus noch für einen Sprung reicht. */
  pogo: number; frisch: number;
  /** Rest des Abrollens nach einem Sturz. */
  liegt: number;
  /** Welches Rad, nur fürs Bild und die Werte. */
  art: number;
};
/** Wie ein Rad fährt. 1 ist das Zwanzig-Zoll, das Flo zuerst hat. */
export type RadWerte = { tempo: number; sprung: number; wendig: number; feder: number; stufe: number };
export const RAD_ANFANG: RadWerte = { tempo: 1, sprung: 1, wendig: 1, feder: 1, stufe: 0.34 };
export const neuesRad = (art = 0): Rad => ({ nick: 0, neig: 0, lenk: 0, tritt: 0, weg: 0, halt: 0, steh: false, hoch: 0, hochV: 0, hochZeit: 0, vorn: 0, vornZeit: 0, sinkt: false, pogo: 0, frisch: 0, liegt: 0, art });
export const aufsRad = (h: Held, art = 0): Held => heldAmStart({ x: h.x, y: h.y, z: h.z, blick: h.blick, modus: h.modus === 'boden' ? 'boden' : 'luft', rad: neuesRad(art) });

/** Halber Radstand. */
export const ACHSE = 0.5;
export const FAHRT = 12.5;
/** Voll geladen in einer guten halben Sekunde. */
export const RADLADEN = 0.55;
/** Darunter steht das Rad so gut wie: Der Stick zielt, statt zu fahren. */
export const STEHT = 2.6;
/** So weit über den Füßen packt das Rad eine Kante noch sauber; darüber kostet es einen Fuß. */
export const KANTE = 0.36;
export const KANTE_FUSS = 0.85;
/** Zwischen diesen Winkeln rollt das Hinterrad von allein weiter. */
export const KIPP = 0.8;
export const KIPPZONE = [0.45, 1.12] as const;
/** Ab diesem Tempo hebt sich beim Bremsen das Hinterrad. */
export const STOPPIE = 4;
/** Ein Hüpfer auf dem Hinterrad dauert so lange. */
export const POGOTAKT = 0.38;
/** Aus dem Hüpfen heraus geht es um so viel höher und weiter. */
export const POGOSCHWUNG = [1.1, 1.22] as const;
/** So kurz nach dem Aufsetzen wieder abgesprungen, zählt es als im Takt. */
const TAKTZEIT = 0.2;
/** Aufpralltempo, ab dem Flo absteigt. */
export const ABGANG = 20;
export const radkraft = (l: number, k: RadWerte) => (5.6 + 5.8 * Math.max(0, Math.min(1, l))) * Math.sqrt(k.sprung);
export const standweite = (l: number, will: number, k: RadWerte) => Math.min(1, will) * (1.5 + 4.3 * Math.max(0, l)) * Math.sqrt(k.sprung);
const wickeln = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const klemm = (v: number, g: number) => Math.max(-g, Math.min(g, v));

type Melden = (e: Ereignis, kraft?: number) => void;
/** Schmales, auf dem man balanciert: Mauer, Balken. */
export const schmal = (d: Ding) => d.b > 2.2 && d.t < 1.35 && d.art !== 'rampe';

/** Stößt sich das Rad an Haus oder Ding? Schiebt es hinaus und sagt, was mit ihm geschieht. */
function anstossen(h: Held, k: RadWerte, melden: Melden) {
  const [c, s] = [Math.cos(h.blick), Math.sin(h.blick)];
  const luft = h.modus === 'luft';
  const gipfel = h.y + (h.vy > 0 ? (h.vy * h.vy) / (2 * SCHWERE) : 0);
  const abbremsen = (nx: number, nz: number, prall: boolean) => {
    const r = h.vx * nx + h.vz * nz;
    if (r >= 0) return;
    if (r < -5) melden('stoss', Math.min(1, -r / 16));
    const f = prall ? 1.25 : 1;
    h.vx -= nx * r * f; h.vz -= nz * r * f;
    if (r < -4) { h.rad!.hoch = 0; h.rad!.hochV = 0; }
  };
  for (const [weit, r] of [[0, 0.3], [ACHSE, 0.2]] as const) {
    const [px, pz] = [h.x + c * weit, h.z + s * weit];
    for (const d of dingeNah(px, pz, r)) {
      if (h.y + 1.7 <= d.y0) continue;
      const oben = obenAuf(d, px, pz);
      if (!luft) { if (h.y >= oben - (d.art === 'rampe' ? 0.45 : k.stufe)) continue; }
      else {
        if (h.y >= oben - 0.03) continue;
        // Das Vorderrad ist beim Springen oben: Es stößt nur an, wo ohnehin kein Hinaufkommen ist.
        if (weit > 0 && gipfel > oben - KANTE_FUSS) continue;
        if (weit === 0 && h.vy <= 2.5 && oben - h.y <= KANTE_FUSS && d.y0 < h.y + 0.6) {
          const sauber = oben - h.y <= KANTE;
          h.y = oben + 0.01; h.vy = Math.min(0, h.vy) * 0.2; h.satz = 0.3;
          if (!sauber) { h.vx *= 0.3; h.vz *= 0.3; melden('fuss', 0.5); }
          continue;
        }
      }
      const p = hinaus(d, px, pz, r);
      if (!p) continue;
      h.x += p.x - px; h.z += p.z - pz;
      // Reicht der Sprung hinauf, gleitet das Rad an der Kante hoch und behält den Schwung.
      if (luft && h.vy > 2.5 && gipfel > oben - KANTE_FUSS) continue;
      abbremsen(p.nx, p.nz, luft);
    }
    for (let runde = 0; runde < 3; runde++) {
      let da = false;
      for (const w of nahe(h.x + c * weit, h.z + s * weit, r)) {
        const [qx, qz] = [h.x + c * weit, h.z + s * weit];
        const rand = randHoehe(w, qx, qz);
        if (h.y + 1.7 < w.y0 || h.y >= rand - (luft ? 0.04 : 0.42)) continue;
        if (luft && h.vy <= 2.5 && weit === 0 && rand - h.y <= KANTE_FUSS && w.y0 < h.y) { const sauber = rand - h.y <= KANTE + 0.2; h.y = rand + 0.02; h.vy = 0; if (!sauber) { h.vx *= 0.3; h.vz *= 0.3; melden('fuss', 0.5); } continue; }
        const p = hinaus(w, qx, qz, r, runde > 1);
        if (!p) continue;
        da = true;
        h.x += p.x - qx; h.z += p.z - qz;
        if (luft && h.vy > 2.5 && gipfel > rand - KANTE_FUSS) continue;
        abbremsen(p.nx, p.nz, luft);
      }
      if (!da) break;
    }
  }
}

export function radSchritt(h: Held, eRoh: Eingabe, k: RadWerte, melden: Melden) {
  const dt = SCHRITT;
  const r = h.rad!;
  r.liegt = Math.max(0, r.liegt - dt);
  r.halt = Math.max(0, r.halt - dt);
  r.frisch = Math.max(0, r.frisch - dt);
  const e = r.liegt > 0 ? { ...eRoh, x: 0, z: 0, knopf: false, hoch: false } : eRoh;
  const druck = e.knopf && !h.gedrueckt;
  const los = !e.knopf && h.gedrueckt;
  h.gedrueckt = e.knopf;
  h.dauer += dt;
  h.satz = Math.max(0, h.satz - dt);
  const willRoh = Math.hypot(e.x, e.z);
  const will = Math.min(1, willRoh);
  let [wx, wz] = will > 0.1 ? [e.x / willRoh, e.z / willRoh] : [0, 0];
  const wechsel = (m: 'boden' | 'luft') => { h.modus = m; h.dauer = 0; h.rutscht = false; };
  const vh0 = Math.hypot(h.vx, h.vz);
  h.fluss = Math.max(0, h.fluss - dt * (vh0 < 1.5 && h.modus === 'boden' ? 0.12 : 0.03));
  const gelungen = (f: number) => { h.fluss = Math.min(1, h.fluss + f); h.kette += 1; };
  if (druck) { h.ladung = 0; if (h.modus === 'boden') r.steh = vh0 < STEHT; }
  if (e.knopf && h.ladung >= 0) h.ladung = Math.min(1, h.ladung + dt / RADLADEN);
  let sl = 0;
  let v = 0;

  const springen = (stand: boolean) => {
    const l = Math.max(0, h.ladung);
    const [c, s] = [Math.cos(h.blick), Math.sin(h.blick)];
    const imTakt = !stand && h.kette > 0 && h.dauer < TAKTZEIT;
    const [hoeher, weiter] = stand && r.frisch > 0 ? POGOSCHWUNG : [1, 1];
    h.vy = radkraft(l, k) * hoeher * (imTakt ? 1.06 : 1);
    if (stand) { const w = standweite(l, will > 0.1 ? will : 0, k) * weiter; h.vx = c * w; h.vz = s * w; } else { const mehr = klemm(FAHRT * k.tempo * 1.3 - vh0, 1.4 * l); if (mehr > 0) { h.vx += c * mehr; h.vz += s * mehr; } h.vy += klemm(v * sl, 11) * (sl > 0 ? 1 : 0.4); }
    h.y += 0.03; h.ladung = 0; h.bein = -h.bein; r.steh = stand; r.hoch = 0; r.hochV = 0; r.vorn = r.vornZeit = r.pogo = r.frisch = 0; r.sinkt = false; h.gleich = false;
    wechsel('luft');
    melden(l > 0.55 ? 'gross' : 'sprung', l);
    if (imTakt) { gelungen(0.1); melden('perfekt'); }
  };

  if (h.modus === 'boden') {
    const zielt = r.steh && e.knopf;
    if (!e.knopf && !los) r.steh = false;
    // Auf Mauern und Balken hält Flo von selbst die Spur, solange man ungefähr geradeaus lenkt.
    if (will > 0.1 && !zielt) for (const d of dingeNah(h.x, h.z, 0.25)) {
      if (Math.abs(d.y1 - h.y) > 0.12 || !schmal(d)) continue;
      const lz = -(h.x - d.x) * d.s + (h.z - d.z) * d.c;
      const laengs = wx * d.c + wz * d.s;
      if (Math.abs(laengs) < 0.72) break;
      const v2 = Math.sign(laengs);
      const zur = klemm(-lz * 1.1, 0.5);
      const [ax, az] = [d.c * v2 - d.s * zur, d.s * v2 + d.c * zur];
      const n = Math.hypot(ax, az);
      [wx, wz] = [ax / n, az / n];
      break;
    }
    let [c, s] = [Math.cos(h.blick), Math.sin(h.blick)];
    v = h.vx * c + h.vz * s;
    let q = -h.vx * s + h.vz * c;
    const ab = will > 0.1 ? wickeln(Math.atan2(wz, wx) - h.blick) : 0;
    const bremst = !zielt && will > 0.1 && Math.abs(ab) > 2.1 && v > 2.5;
    // Langsam hüpft das Rad auf der Stelle herum, schnell legt es sich in die Kurve.
    // Auf dem Vorderrad geht es fast geradeaus, bis kaum noch Fahrt da ist. Dann schwingt das Heck herum.
    const rate = zielt || r.pogo > 0 ? 7 : r.vorn > 0.2 ? (v < 4 ? 8.5 : 0.8) : Math.min(6.5, (19 * k.wendig) / Math.max(1.6, Math.abs(v))) * (bremst ? 0.35 : 1);
    const dreh = r.halt > 0 ? 0 : klemm(ab * 10, rate);
    h.blick += dreh * dt;
    [c, s] = [Math.cos(h.blick), Math.sin(h.blick)];
    const [px, pz] = steigung(h.x, h.z, h.y);
    sl = px * c + pz * s;
    const sq = -px * s + pz * c;
    const steil = Math.hypot(px, pz);
    const v0 = v;
    const oben = FAHRT * k.tempo * (1 + 0.18 * h.fluss);
    // --- Hinterrad hoch: beim Bremsen mit gehaltenem Knopf ---
    const kippt = !zielt && e.hoch === true && r.halt === 0 && !r.sinkt && (r.vorn > 0.05 ? v > 0.5 : r.hoch < 0.03 && r.pogo === 0 && bremst && v > STOPPIE);
    if (kippt) { r.vorn += (0.74 - r.vorn) * Math.min(1, 9 * dt); r.vornZeit += dt; } else if (r.vorn > 0) { r.sinkt = true; r.vorn -= 4.4 * dt; if (r.vorn <= 0) { r.vorn = 0; r.sinkt = false; if (r.vornZeit > 0.3) { gelungen(0.08); melden('stoppie', Math.min(1, r.vornZeit)); } r.vornZeit = 0; } }
    // --- Hüpfen auf dem Hinterrad: im Stand mit gehaltenem Knopf ---
    const huepft = !zielt && e.hoch === true && r.halt === 0 && r.vorn === 0 && (r.pogo > 0 ? Math.abs(v) < 2.2 : r.hoch < 0.03 && Math.abs(v) < 0.8);
    if (huepft) {
      const n = Math.floor(r.pogo / POGOTAKT);
      r.pogo += dt; r.hoch += (0.9 - r.hoch) * Math.min(1, 10 * dt); r.hochV = 0; r.hochZeit = 0;
      if (Math.floor(r.pogo / POGOTAKT) > n) melden('pogo', 0.3);
      if (r.pogo > POGOTAKT) r.frisch = 0.7;
    } else if (r.pogo > 0) r.pogo = 0;
    const ziel = kippt ? 0 : huepft ? will * 1.7 * Math.max(0, Math.cos(ab)) : zielt || bremst || r.halt > 0 || will <= 0.1 ? 0 : oben * will * Math.max(0.12, Math.cos(ab)) * hangFaktor(sl) * (Math.abs(v) < 1.5 && Math.abs(ab) > 0.45 ? 0 : 1);
    const kraft = ziel > v ? 13 * (1 - (0.6 * Math.max(0, v)) / oben) + (v < 3 ? 6 : 0) : zielt || r.halt > 0 ? 40 : kippt ? 15 : bremst ? 19 : will <= 0.1 ? (r.hoch > 0 ? 1.5 : 7) : sl < -0.12 ? 1 : 9;
    v += klemm(ziel - v, kraft * dt);
    // Bergab zieht es, bergauf bremst es.
    if (steil > 0.05 && !(zielt && steil < 0.6)) v -= ((SCHWERE * 0.42 * sl) / (1 + sl * sl)) * dt;
    v = Math.max(-3, Math.min(24, v));
    // Quer am steilen Dach hält kein Reifen: Man rutscht zur Traufe.
    if (Math.abs(sq) > 0.62) { q -= ((SCHWERE * 0.75 * sq) / (1 + sq * sq)) * dt; h.rutscht = true; } else { q *= Math.exp(-14 * dt); h.rutscht = false; }
    h.vx = c * v - s * q; h.vz = s * v + c * q; h.vy = 0;
    h.hang += (sl - h.hang) * Math.min(1, 14 * dt);
    // Hinterrad: ein umgekehrtes Pendel mit einem Knopf
    if (huepft) { /* oben schon gerechnet */ }
    else if (zielt && r.frisch > 0 && r.hoch > 0) { r.hoch += (0.5 - r.hoch) * Math.min(1, 8 * dt); r.frisch = Math.max(r.frisch, 0.3); }
    else if ((e.hoch || r.hoch > 0) && r.vorn === 0 && !zielt && r.halt === 0 && Math.abs(v) > 0.8) {
      const f = 1 - Math.min(1, r.hoch / 0.3);
      r.hochV += ((e.hoch ? 5 + 9 * f : -5.4) + (r.hoch - KIPP) * 3) * dt;
      r.hochV *= Math.exp(-2.1 * dt);
      r.hoch += r.hochV * dt;
      if (r.hoch > KIPPZONE[0]) { if (r.hochZeit === 0) melden('hopser', 0.3); r.hochZeit += dt; }
      if (r.hoch <= 0) { r.hoch = 0; r.hochV = 0; r.hochZeit = 0; }
      else if (r.hoch > 1.32) { r.hoch = 0; r.hochV = 0; r.hochZeit = 0; h.vx *= 0.25; h.vz *= 0.25; h.kette = 0; melden('fuss', 0.8); }
    } else if (r.hoch > 0) { r.hoch = Math.max(0, r.hoch - 4 * dt); r.hochV = 0; r.hochZeit = 0; }
    // --- Bild ---
    const gl = Math.min(1, 9 * dt);
    r.lenk += (klemm(ab * 0.9, 0.75) * Math.max(0.12, 1 - Math.abs(v) / 14) - r.lenk) * gl;
    r.neig += (klemm((v * dreh) / 34, 0.55) - r.neig) * gl;
    const [hv, hh] = [ACHSE, -ACHSE].map((w) => { const o = standHoehe(h.x + c * w, h.z + s * w, h.y + 0.45); return o < h.y - 0.42 ? h.y : o; }) as [number, number];
    r.nick += (Math.atan2(hv - hh, 2 * ACHSE) + (zielt ? h.ladung * 0.1 : 0) + klemm((v - v0) / dt / 160, 0.07) - (bremst && v > 5 && r.vorn === 0 ? 0.28 : 0) - r.nick) * Math.min(1, 16 * dt);
    if (ziel > v + 0.2 && v >= 0) r.tritt += Math.max(3.5, v * 1.25) * dt; else if (Math.abs(v) < 0.6 || zielt) { const w = wickeln(r.tritt * 2) / 2; r.tritt -= w * Math.min(1, 9 * dt); }
    r.weg += v * dt;
    // Kurz vor dem Aufsetzen losgelassen: Der Sprung kommt, sobald die Reifen unten sind.
    if (h.gleich) springen(false);
    else if (los && h.ladung >= 0) springen(r.steh); else if (los) h.ladung = 0;
  } else {
    h.hang *= 0.96;
    h.vy = Math.max(-46, h.vy - SCHWERE * dt);
    if (druck) h.gleich = false;
    if (los) { if (h.ladung > 0 && !r.steh && h.vy < 0 && h.y + h.vy * NACHSICHT < standHoehe(h.x + h.vx * 0.08, h.z + h.vz * 0.08, h.y + 0.2)) h.gleich = true; else h.ladung = 0; }
    if (!r.steh) {
      // In der Luft lenkt der Stick, er schiebt aber nicht: Sonst wäre Dauerhüpfen schneller als Fahren.
      const g = Math.min(24, Math.max(Math.hypot(h.vx, h.vz), FAHRT * k.tempo * 1.05));
      h.vx += e.x * 7 * k.wendig * dt; h.vz += e.z * 7 * k.wendig * dt;
      const vh = Math.hypot(h.vx, h.vz);
      if (vh > g) { h.vx *= g / vh; h.vz *= g / vh; }
      if (vh > 2.5) h.blick += klemm(wickeln(Math.atan2(h.vz, h.vx) - h.blick) * 8, 4) * dt;
    }
    r.nick += (klemm(h.vy * 0.045, h.vy > 0 ? 0.55 : 0.22) - r.nick) * Math.min(1, 9 * dt);
    r.neig *= 1 - 5 * dt; r.lenk *= 1 - 5 * dt;
    r.weg += vh0 * dt;
  }

  const fall = h.vy;
  h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
  if (Math.abs(h.x) > GRENZE) { h.x = Math.sign(h.x) * GRENZE; h.vx = 0; }
  if (Math.abs(h.z) > GRENZE) { h.z = Math.sign(h.z) * GRENZE; h.vz = 0; }
  anstossen(h, k, melden);

  if (h.y < WASSER - 0.35 && imWasser(h.x, h.z)) { melden('wasser'); return; }
  const b = standHoehe(h.x, h.z, h.y + (h.modus === 'boden' ? 0.45 : Math.max(0.2, -fall * dt + 0.08) + vh0 * dt * 1.4));
  if (h.modus === 'boden') {
    if (h.y > b + 0.3) {
      // Geladen über die Kante springt es von allein, ohne Ladung wirft einen nur die Rampe.
      if (e.knopf && h.ladung > 0.1 && !r.steh) springen(false); else { wechsel('luft'); h.vy = klemm(v * sl, 12); r.steh = false; if (e.knopf) h.ladung = -1; if (sl > 0.15) melden('sprung', 0.5); }
    } else {
      h.y = b;
      // Oben an der Schanze zieht der Boden unter den Reifen weg, auch wenn dahinter gleich ein Tisch steht.
      if (sl > 0.2 && v * sl > 2.2 && !(r.steh && e.knopf)) { const [qx, qz] = steigung(h.x, h.z, h.y); if (sl - (qx * Math.cos(h.blick) + qz * Math.sin(h.blick)) > 0.28) { if (e.knopf && h.ladung > 0.1) springen(false); else { wechsel('luft'); h.vy = klemm(v * sl, 12); h.y += 0.02; r.steh = false; if (e.knopf) h.ladung = -1; melden('sprung', 0.4); } } }
    }
    return;
  }
  if (h.y > b || h.vy > 2) return;
  // --- Landung ---
  h.y = b;
  const [px, pz] = steigung(h.x, h.z, h.y);
  const nl = Math.hypot(px, 1, pz);
  const hart = -Math.min(0, (-h.vx * px + fall - h.vz * pz) / nl);
  const stand = r.steh;
  const unter = dingeNah(h.x, h.z, 0.25).find((d) => Math.abs(obenAuf(d, h.x, h.z) - h.y) < 0.1);
  if (unter && FEDERT.has(unter.art)) { h.vy = Math.max(9, Math.min(20, -fall * 0.7 + 4)); r.steh = h.gleich = false; if (e.knopf) h.ladung = -1; gelungen(0.08); wechsel('luft'); melden('feder', h.vy / 24); return; }
  h.vy = 0;
  // Wer schon in der Luft wieder drückt, zielt nach der Punktlandung gleich weiter. In Fahrt bleibt die Spannung erhalten.
  r.steh = stand && e.knopf && h.ladung >= 0; if (r.steh) h.ladung = 0;
  wechsel('boden');
  if (stand || unter?.art === 'kissen' || hart > ABGANG * k.feder * 0.75) h.gleich = false;
  if (unter?.art === 'kissen') { h.vx *= 0.25; h.vz *= 0.25; melden('kissen', Math.min(1, hart / 30)); return; }
  const grenze = ABGANG * k.feder;
  if (hart > grenze) { h.vx *= 0.45; h.vz *= 0.45; r.liegt = 1.2; h.kette = 0; h.fluss = 0; h.ladung = 0; melden('abgang', Math.min(1, hart / 40)); return; }
  if (hart > grenze * 0.75) { h.vx *= 0.6; h.vz *= 0.6; melden('fuss', 0.7); }
  if (stand) { h.vx = h.vz = 0; r.halt = 0.26; gelungen(0.03); melden('punkt', Math.min(1, hart / 22)); }
  else { if (hart > 5) gelungen(0.05); melden('landung', Math.min(1, hart / 26)); }
}

/** Ein Bild auf dem Rad, gerechnet in festen Schritten. */
export function radTakt(alt: Held, e: Eingabe, k: RadWerte, dtRoh: number, uhr: Uhr): { h: Held; ereignisse: { was: Ereignis; kraft: number }[] } {
  const h = kopie(alt);
  const ereignisse: { was: Ereignis; kraft: number }[] = [];
  uhr.rest += Math.min(0.05, Math.max(0, dtRoh));
  while (uhr.rest >= SCHRITT) {
    uhr.rest -= SCHRITT;
    uhr.vor = { x: h.x, y: h.y, z: h.z, blick: h.blick };
    radSchritt(h, e, k, (was, kraft = 0) => { if (was !== 'stoss' || !ereignisse.some((q) => q.was === 'stoss')) ereignisse.push({ was, kraft }); });
    if (ereignisse.some((q) => q.was === 'wasser')) return { h: { ...ausDemWasser(h), rad: neuesRad(h.rad!.art) }, ereignisse };
  }
  return { h, ereignisse };
}
/** Wo das Rad aufsetzt, vorausgerechnet mit der Bewegung, die danach wirklich stattfindet. */
export function radLandeOrt(h0: Held, e: Eingabe, k: RadWerte): (P3 & { wand: boolean; nx: number; nz: number; zeit: number; /** Bleibt nur mit abgesetztem Fuß. */ fuss: boolean }) | null {
  if (h0.modus === 'boden' ? h0.ladung < 0.08 : h0.modus !== 'luft') return null;
  const h = kopie(h0);
  h.gedrueckt = h.modus === 'boden';
  let fertig: P3 | null | undefined;
  let fuss = false;
  let n = 0;
  for (; n < 420 && fertig === undefined; n++) radSchritt(h, { ...e, knopf: false, hoch: false }, k, (was) => {
    if (was === 'fuss' || was === 'abgang') fuss = true;
    if (was === 'landung' || was === 'punkt' || was === 'feder' || was === 'kissen' || was === 'abgang') fertig = { x: h.x, y: h.y, z: h.z };
    else if (was === 'wasser') fertig = null;
  });
  if (!fertig) return null;
  const [nx, nz] = neigung(fertig.x, fertig.z, fertig.y);
  return { ...fertig, wand: false, nx, nz, zeit: n * SCHRITT, fuss };
}
