import { useCallback, useEffect, useRef, useState, type PointerEvent as Zeiger } from 'react';
import { haptik } from '../core/haptik';
import { sfx } from '../core/sfx';
import type { Einstellungen } from '../core/types';
import { kontoJetzt } from '../shell/konto';
import { fortschrittLesen, fortschrittSchreiben, goldhafenLesen } from '../shell/speicher';
import { tresorLesen } from '../shell/tresor';
import { AUFGABEN, aufgabePruefen, zeitaufgabe } from './aufgaben';
import { INSELN, N, inselAn, nr } from './karte';
import { START_KONTOR, abreissen, ableiten, ausbauen, bauen, bereit, darfBauen, einlagern, einwohner, epocheHindernis, epocheStarten, gueteFuer, leeresAbgeleitet, linieSetzen, mitte, neueWelt, rand, schiffKaufen, takt, treibgutHolen, turmLiefern, wegeBauen, type Bau, type Ereignis, type Welt } from './logik';
import { auspacken, einpacken, type Gespeichert } from './stand';
import { sicherungBauen, type Lage } from './sicherung';
import type { Blick, Geist, Szene } from './szene';
import { AufgabenTafel, BauInfo, BauTafel, HandelTafel, KNOPF, LagerTafel, Preis, SchiffTafel, Tafel, ZeitTafel } from './Tafeln';
import { BAU, EPOCHEN, TURMBAU, WARE, WAREN, nameVon, type Art, type Epoche } from './waren';
import { Bild, Jule, WarenBild, type Knopfbild } from './Zeichen';

/**
 * Goldhafen — Schleife, Finger, Anzeige. Rechnen tut `logik.ts`, malen `szene.ts`.
 *
 * Ein Finger schiebt die Karte, zwei Finger zoomen. Beim Bauen zieht ein Finger das Haus oder malt die Straße; die Karte geht dann mit zweien.
 */
const FELD = 3;
const XP_AUFGABE = 25;
type Offen = 'bauen' | 'lager' | 'handel' | 'schiffe' | 'aufgabe' | 'menue' | 'info' | 'zeit' | null;
type Werkzeug = { art: Art; x: number; y: number } | 'abriss' | null;
/** Nur für Prüfungen am Rechner, auf einem echten Gerät nie gesetzt. */
type Haken = { stand?: unknown; tafel?: Offen; blick?: Partial<Blick>; tempo?: number };

const nachZeit = (g: unknown) => ((g as Gespeichert | null)?.welt?.['zeit'] as number | undefined) ?? -1;

/** Höchstens sieben Waren oben: die Baustoffe immer, dazu das Neueste. Alles andere steht im Lager. */
function obenWaren(w: Welt, insel: number) {
  const da = (k: (typeof WAREN)[number]) => w.lager[insel]![k] > 0 || (w.gemacht[k] ?? 0) > 0;
  const neu = (['energie', 'technik', 'stahl', 'glas'] as const).filter(da).slice(0, 3).reverse();
  const alt = (['fisch', 'tuch', 'brot', 'gewuerz'] as const).filter((k) => k === 'fisch' || da(k));
  return [...(['holz', 'werkzeug', 'ziegel'] as const), ...(neu.length ? alt.slice(-(4 - neu.length)) : alt), ...neu];
}

export function GoldhafenSeite({ einstellungen, onZurueck }: { einstellungen: Einstellungen; onZurueck: () => void }) {
  const haken = useRef((globalThis as { __goldStart?: Haken }).__goldStart).current;
  const [welt] = useState<{ w: Welt; a: ReturnType<typeof leeresAbgeleitet> }>(() => { const w = auspacken(haken?.stand ?? goldhafenLesen()) ?? neueWelt(Date.now()); return { w, a: ableiten(w, leeresAbgeleitet()) }; });
  const { a } = welt;
  const buehne = useRef<HTMLDivElement>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const szene = useRef<Szene | null>(null);
  const blick = useRef<Blick>({ x: (START_KONTOR.x + 2) * FELD, z: (START_KONTOR.y - 1) * FELD, weit: 72, ...haken?.blick });
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState(false);
  const [, malen] = useState(0);
  const neu = useCallback(() => malen((n) => n + 1), []);
  const [offen, setOffenRoh] = useState<Offen>(haken?.tafel ?? (welt.w.zeit < 1 ? 'aufgabe' : null));
  const offenRef = useRef(offen);
  const [zeig, setZeig] = useState<Art | undefined>();
  const werkzeug = useRef<Werkzeug>(null);
  const strasse = useRef<number[] | null>(null);
  const gewaehlt = useRef<number | null>(null);
  const [bilder, setBilder] = useState<Partial<Record<Art, string>>>({});
  const [zeitbilder, setZeitbilder] = useState<string[]>([]);
  /** Baumenü-Bilder je Zeitalter. Fotografiert wird erst nach dem Wandel, damit der nicht ruckelt. */
  const album = useRef<Partial<Record<Epoche, Partial<Record<Art, string>>>>>({});
  const fotografieren = useCallback((s: Szene | null, e: Epoche) => { if (s) setBilder((album.current[e] ??= s.bilder(e))); }, []);
  const tempo = useRef(haken?.tempo ?? 1);
  const [lager, setLager] = useState(0);
  const [meldung, setMeldung] = useState<{ text: string; nr: number; jule?: boolean } | null>(null);
  const meldNr = useRef(0);
  const [nochmal, setNochmal] = useState(false);
  const ton = useCallback((n: Parameters<typeof sfx>[0], h = 0) => { if (einstellungen.sound) sfx(n, h); }, [einstellungen.sound]);

  const setOffen = useCallback((o: Offen) => { offenRef.current = o; setOffenRoh(o); if (o !== 'info') gewaehlt.current = null; if (o !== 'bauen') setZeig(undefined); setNochmal(false); }, []);
  const melden = useCallback((text: string, jule = false) => { const n = ++meldNr.current; setMeldung({ text, nr: n, jule }); window.setTimeout(() => setMeldung((m) => (m?.nr === n ? null : m)), jule ? 5200 : 2800); }, []);
  const [lage, setLage] = useState<Lage>('offen');
  const halter = useRef<ReturnType<typeof sicherungBauen> | null>(null);
  const sichern = useCallback(() => halter.current?.sichern(), []);
  const insel = () => { const i = inselAn(Math.floor(blick.current.x / FELD), Math.floor(blick.current.z / FELD)); return i >= 0 && welt.w.lager[i] ? i : 0; };

  const ereignis = useCallback((e: Ereignis) => {
    const w = welt.w;
    if (e.art === 'haendler') { const g = w.haendler.geschaeft; const summe = g.reduce((s, q) => s + q.gold, 0); if (g.length) { melden(summe >= 0 ? `Händler: +${summe} Gold` : `Händler: ${summe} Gold für neue Waren`); ton('gut'); } else if (w.aufgabe === 9) melden('Der Händler ist da. Unter Handel sagst du, was er kaufen soll.'); }
    else if (e.art === 'frei') { melden(`Neu im Baumenü: ${nameVon(e.text as Art, w.ansicht)}`); ton('gut', 4); }
    else if (e.art === 'hilfe') melden('Ein Paket vom Festland: Holz, Werkzeug und etwas Gold', true);
  }, [melden, ton, welt]);

  // --- Aufbau und Schleife ---
  useEffect(() => {
    let [weg, bild] = [false, 0];
    let abmelden = () => {};
    const los = async () => {
      if (!haken?.stand) {
        // Ist der kleine Speicher leer oder älter als die Kopie, zählt die Kopie.
        const kopie = await tresorLesen<unknown>('goldhafen');
        if (weg) return;
        const w = nachZeit(kopie) > welt.w.zeit + 1 ? auspacken(kopie) : null;
        if (w) { welt.w = w; ableiten(w, a); setOffen(null); }
        halter.current = sicherungBauen(() => einpacken(welt.w, Date.now()), (g) => {
          const n = (g && auspacken(g)) ?? neueWelt(Date.now());
          n.wer = kontoJetzt()?.benutzerId;
          welt.w = n; ableiten(n, a);
          gewaehlt.current = null; werkzeug.current = null; strasse.current = null;
          setOffen(g ? null : 'aufgabe');
          if (g) melden('Deine Stadt aus dem Konto ist da');
        }, setLage);
        void halter.current.jetzt();
      }
      let s: Szene;
      try {
        const { szeneBauen } = await import('./szene');
        await new Promise((r) => setTimeout(r, 40));
        if (weg || !leinwand.current) return;
        s = szeneBauen(leinwand.current, einstellungen.reducedMotion);
        fotografieren(s, welt.w.ansicht); setZeitbilder(s.zeitbilder());
      } catch { if (!weg) setFehler(true); return; }
      szene.current = s;
      const messen = () => { const k = buehne.current?.getBoundingClientRect(); if (k && k.width > 0) s.groesseAendern(k.width, k.height); };
      messen();
      window.addEventListener('resize', messen);
      const beiWeg = () => { if (document.visibilityState === 'hidden') sichern(); };
      document.addEventListener('visibilitychange', beiWeg);
      window.addEventListener('pagehide', sichern);
      abmelden = () => { window.removeEventListener('resize', messen); document.removeEventListener('visibilitychange', beiWeg); window.removeEventListener('pagehide', sichern); };
      let [letzte, anzeige, gesichert] = [performance.now(), 0, 0];
      const schritt = (jetzt: number) => {
        if (weg) return;
        const dt = Math.max(0, Math.min(0.05, (jetzt - letzte) / 1000));
        letzte = jetzt;
        const w = welt.w;
        // Beim Lesen der Aufgabe und im Menü steht die Zeit. Beim Bauen nicht: Dabei soll man sehen, dass die Stadt lebt.
        const steht = offenRef.current === 'menue' || offenRef.current === 'aufgabe';
        if (!steht) {
          for (let i = 0; i < tempo.current; i++) for (const e of takt(w, a, dt)) ereignis(e);
          const q = aufgabePruefen(w, (k, m) => einlagern(w, 0, k, m));
          if (q) {
            const p = fortschrittLesen();
            fortschrittSchreiben({ ...p, xp: p.xp + XP_AUFGABE * (q.letzte ? 10 : 1) });
            ton('stufe'); haptik('jubel');
            const naechste = q.art === 'zeit' ? zeitaufgabe(w)?.q : AUFGABEN[w.aufgabe];
            if (q.letzte && q.art === 'zeit') { s.feuerwerk(); melden('Goldhafen reist zu den Sternen! Du hast alle Zeitalter gemeistert.', true); }
            else if (q.letzte) { s.feuerwerk(); const t = w.bauten.find((b) => b.art === 'leuchtturm'); if (t) { const m = mitte(t); blick.current = { x: m.x * FELD, z: m.y * FELD, weit: 95 }; } melden('Der Goldene Leuchtturm leuchtet! Ganz Goldhafen feiert dich.', true); }
            else melden(`Geschafft! +${q.q.gold} Gold.${naechste ? ` Als Nächstes: ${naechste.titel}` : ''}`, true);
            sichern();
          }
        }
        const z = werkzeug.current;
        let geist: Geist = null;
        if (z === 'abriss') geist = null;
        else if (z?.art === 'weg') geist = { art: 'weg', x: z.x, y: z.y, ok: true, felder: strasse.current ?? [], start: w.angebunden ? undefined : rand(w.bauten[0]!).filter((i) => !darfBauen(w, a, 'weg', i % N, Math.floor(i / N))) };
        else if (z) geist = { ...z, ok: !darfBauen(w, a, z.art, z.x, z.y) };
        const b = gewaehlt.current ? a.finde.get(gewaehlt.current) ?? null : null;
        s.zeichnen(w, a, blick.current, geist, b, dt, w.zeit);
        anzeige += dt; gesichert += dt;
        if (anzeige > 0.3) { anzeige = 0; neu(); }
        if (gesichert > 12) { gesichert = 0; sichern(); }
        bild = requestAnimationFrame(schritt);
      };
      bild = requestAnimationFrame((j) => { letzte = j; schritt(j); setLaedt(false); });
    };
    void los();
    const haken2 = globalThis as { __goldStand?: () => unknown };
    if (haken) haken2.__goldStand = () => ({ w: welt.w, a, blick: blick.current, werkzeug: werkzeug.current });
    return () => { weg = true; cancelAnimationFrame(bild); abmelden(); halter.current?.ende(); halter.current = null; szene.current?.aufraeumen(); szene.current = null; };
  }, [a, einstellungen.reducedMotion, ereignis, fotografieren, haken, melden, neu, setOffen, sichern, ton, welt]);

  // --- Finger ---
  const finger = useRef(new Map<number, { x: number; y: number }>());
  const geste = useRef<{ x0: number; y0: number; bewegt: boolean; art: 'karte' | 'haus' | 'strasse' | 'zwei'; dx: number; dy: number } | null>(null);
  const ort = (e: Zeiger) => { const k = buehne.current!.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; };
  const halten = () => { const b = blick.current; b.x = Math.max(12 * FELD, Math.min(94 * FELD, b.x)); b.z = Math.max(12 * FELD, Math.min(90 * FELD, b.z)); b.weit = Math.max(26, Math.min(170, b.weit)); };
  const feldBei = (p: { x: number; y: number }) => { const q = szene.current!.boden(p.x, p.y); return { x: Math.floor(q.x / FELD), y: Math.floor(q.z / FELD) }; };
  /** Straße über eine Ecke, damit man sie mit einem Strich legen kann. */
  const strich = (p: { x: number; y: number }, q: { x: number; y: number }) => {
    const r: number[] = [];
    const quer = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
    const lauf = (x0: number, x1: number, tu: (x: number) => void) => { const s = Math.sign(x1 - x0) || 1; for (let x = x0; x !== x1 + s; x += s) tu(x); };
    if (quer) { lauf(p.x, q.x, (x) => r.push(nr(x, p.y))); if (q.y !== p.y) lauf(p.y, q.y, (y) => r.push(nr(q.x, y))); }
    else { lauf(p.y, q.y, (y) => r.push(nr(p.x, y))); if (q.x !== p.x) lauf(p.x, q.x, (x) => r.push(nr(x, q.y))); }
    return [...new Set(r)].filter((i) => i >= 0 && i < N * N && !welt.w.wege.has(i));
  };
  const anfang = useRef({ x: 0, y: 0 });
  const runter = (e: Zeiger<HTMLDivElement>) => {
    if (!szene.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = ort(e);
    // Der erste Finger auf dem Glas löscht alles Frühere: Finger, die sich nie abgemeldet haben, hingen sonst für immer.
    if (e.isPrimary) finger.current.clear();
    finger.current.set(e.pointerId, p);
    if (finger.current.size > 1) { geste.current = { x0: 0, y0: 0, bewegt: true, art: 'zwei', dx: 0, dy: 0 }; strasse.current = null; return; }
    const z = werkzeug.current;
    const f = feldBei(p);
    let art: 'karte' | 'haus' | 'strasse' = 'karte';
    let [dx, dy] = [0, 0];
    if (z && z !== 'abriss') {
      if (z.art === 'weg') { art = 'strasse'; anfang.current = f; strasse.current = strich(f, f); }
      else { const q = BAU[z.art]; if (f.x >= z.x - 1 && f.y >= z.y - 1 && f.x <= z.x + q.b + 1 && f.y <= z.y + q.t + 1) { art = 'haus'; dx = z.x - f.x; dy = z.y - f.y; } }
    }
    geste.current = { x0: p.x, y0: p.y, bewegt: false, art, dx, dy };
  };
  const ziehen = (e: Zeiger) => {
    const alt = finger.current.get(e.pointerId);
    const g = geste.current;
    const s = szene.current;
    if (!alt || !g || !s) return;
    const p = ort(e);
    if (g.art === 'zwei' && finger.current.size >= 2) {
      const andere = [...finger.current].find(([i]) => i !== e.pointerId)![1];
      const [vor, nach] = [Math.hypot(alt.x - andere.x, alt.y - andere.y), Math.hypot(p.x - andere.x, p.y - andere.y)];
      const [m0, m1] = [s.boden((alt.x + andere.x) / 2, (alt.y + andere.y) / 2), s.boden((p.x + andere.x) / 2, (p.y + andere.y) / 2)];
      blick.current.x += m0.x - m1.x; blick.current.z += m0.z - m1.z;
      if (nach > 10) blick.current.weit *= vor / nach;
      halten();
    } else {
      if (!g.bewegt && Math.hypot(p.x - g.x0, p.y - g.y0) > 9) g.bewegt = true;
      if (g.bewegt) {
        const z = werkzeug.current;
        if (g.art === 'strasse') strasse.current = strich(anfang.current, feldBei(p));
        else if (g.art === 'haus' && z && z !== 'abriss') { const f = feldBei(p); z.x = f.x + g.dx; z.y = f.y + g.dy; }
        else if (g.art === 'karte') { const [u, v] = [s.boden(alt.x, alt.y), s.boden(p.x, p.y)]; blick.current.x += u.x - v.x; blick.current.z += u.z - v.z; halten(); }
      }
    }
    finger.current.set(e.pointerId, p);
  };
  const hoch = (e: Zeiger, abgebrochen = false) => {
    const p = finger.current.get(e.pointerId);
    finger.current.delete(e.pointerId);
    const g = geste.current;
    if (!p || !g) return;
    if (finger.current.size) return;
    geste.current = null;
    if (abgebrochen || g.art === 'zwei') { strasse.current = null; return; }
    if (g.art === 'strasse') {
      const felder = strasse.current ?? [];
      strasse.current = null;
      const n = wegeBauen(welt.w, a, felder);
      if (n) { ton('klick', Math.min(12, n)); haptik('gut'); if (felder.every((i) => a.weit[i]! < 0)) melden('Diese Straße hängt noch nicht am Kontor'); } else if (felder.length) { const i = felder[0]!; melden(darfBauen(welt.w, a, 'weg', i % N, Math.floor(i / N))?.grund ?? 'Hier geht es nicht'); }
      return;
    }
    if (!g.bewegt) tippen(p);
  };
  function tippen(p: { x: number; y: number }) {
    const [s, w] = [szene.current!, welt.w];
    const t = s.zeigt(p.x, p.y, w);
    const z = werkzeug.current;
    if (z === 'abriss') {
      const [x, y] = [Math.floor(t.x), Math.floor(t.y)];
      if (w.wege.has(nr(x, y))) { abreissen(w, a, x, y); ton('klick', -4); } else if (t.bau) { werkzeug.current = null; zeigeBau(t.bau); }
      return;
    }
    if (z) { z.x = Math.floor(t.x) - Math.floor((BAU[z.art].b - 1) / 2); z.y = Math.floor(t.y) - Math.floor((BAU[z.art].t - 1) / 2); ton('klick'); return; }
    if (t.treibgut) { const was = treibgutHolen(w); if (was) { melden(`Treibgut geborgen: ${was}`); ton('gut', 3); haptik('gut'); } return; }
    if (t.bau) zeigeBau(t.bau); else setOffen(null);
  }
  const zeigeBau = (b: Bau) => { setOffen('info'); gewaehlt.current = b.id; ton('klick'); neu(); };
  const rad = (e: React.WheelEvent) => { blick.current.weit *= 1 + e.deltaY * 0.001; halten(); };

  // --- Bauen ---
  /** Der nächste freie Platz, möglichst an einer Straße und mit gutem Boden. */
  const platzSuchen = (art: Art, mx: number, my: number): { x: number; y: number } => {
    let best = { x: Math.round(mx), y: Math.round(my), s: 1e9 };
    const w = { ...welt.w, gold: 1e9, lager: welt.w.lager.map((l) => l && { ...l, holz: 999, werkzeug: 999, ziegel: 999 }) };
    for (let y = Math.floor(my) - 14; y < my + 14; y++) for (let x = Math.floor(mx) - 14; x < mx + 14; x++) {
      const d = Math.hypot(x + BAU[art].b / 2 - mx, y + BAU[art].t / 2 - my);
      if (d > 14 || d > best.s || x < 0 || y < 0 || x >= N || y >= N || darfBauen(w, a, art, x, y)) continue;
      const am = BAU[art].ohneWeg || Array.from({ length: BAU[art].b + 2 }, (_, i) => i - 1).some((i) => Array.from({ length: BAU[art].t + 2 }, (_, j) => j - 1).some((j) => a.weit[nr(x + i, y + j)]! >= 0));
      const s = d + (am ? 0 : 5) + (BAU[art].gebiet ? (1 - gueteFuer(a, art, x, y)) * 16 : 0);
      if (s < best.s) best = { x, y, s };
    }
    return { x: best.x, y: best.y };
  };
  const waehlen = (art: Art) => {
    const m = { x: blick.current.x / FELD, y: blick.current.z / FELD };
    werkzeug.current = { art, ...(art === 'weg' ? { x: 0, y: 0 } : platzSuchen(art, m.x, m.y)) };
    setOffen(null); ton('klick');
    if (art !== 'weg') { const z = werkzeug.current; blick.current.x += (z.x + 1 - m.x) * FELD * 0.6; blick.current.z += (z.y + 1 - m.y) * FELD * 0.6; halten(); }
  };
  const bestaetigen = () => {
    const z = werkzeug.current;
    if (!z || z === 'abriss') return;
    const n = bauen(welt.w, a, z.art, z.x, z.y);
    if (n) { melden(n.grund); ton('schlecht'); haptik('fehler'); return; }
    ton('gut', z.art === 'haus' ? 2 : 0); haptik('gut'); sichern();
    if (z.art === 'haus') Object.assign(z, platzSuchen('haus', z.x + 1, z.y + 1)); else werkzeug.current = null;
    neu();
  };
  const hin = (i: number) => { const k = welt.w.bauten.find((b) => b.art === 'kontor' && b.insel === i); const m = k ? mitte(k) : { x: INSELN[i]!.x, y: INSELN[i]!.y }; blick.current = { x: m.x * FELD, z: m.y * FELD, weit: k ? 72 : 105 }; if (!k) melden(`${INSELN[i]!.name}: ${INSELN[i]!.sagt}`); neu(); };

  /** In ein anderes Zeitalter: Fenster zu, Kamera zum Kontor, damit man den Wandel sieht. */
  const reisen = (e: Epoche) => {
    welt.w.ansicht = e;
    setOffen(null);
    const k = welt.w.bauten.find((q) => q.art === 'kontor');
    if (k) { const m = mitte(k); blick.current = { x: m.x * FELD, z: (m.y - 4) * FELD, weit: Math.max(80, blick.current.weit) }; }
    window.setTimeout(() => { if (welt.w.ansicht === e) fotografieren(szene.current, e); }, einstellungen.reducedMotion ? 300 : 7500);
    sichern();
  };
  const springen = () => {
    const n = epocheStarten(welt.w, a);
    if (n) { melden(n.grund); ton('schlecht'); return; }
    const q = EPOCHEN[welt.w.epoche]!;
    const p = fortschrittLesen();
    fortschrittSchreiben({ ...p, xp: p.xp + XP_AUFGABE * 2 });
    reisen(welt.w.epoche);
    szene.current?.feuerwerk(); ton('stufe', 5); haptik('jubel');
    melden(`${q.jahr}! Die ${q.name} beginnt.`, true);
  };

  const w = welt.w;
  const z = werkzeug.current;
  const hier = insel();
  const plus = Math.round(w.einnahmen - w.ausgaben);
  const auf = zeitaufgabe(w)?.q ?? AUFGABEN[w.aufgabe];
  const [ist, soll] = auf?.stand(w) ?? [1, 1];
  const nein = z && z !== 'abriss' && z.art !== 'weg' ? darfBauen(w, a, z.art, z.x, z.y) : null;
  const gut = z && z !== 'abriss' && BAU[z.art].gebiet ? gueteFuer(a, z.art, z.x, z.y) : null;
  const b = gewaehlt.current ? a.finde.get(gewaehlt.current) : undefined;
  const fertigeHaeuser = w.bauten.filter((q) => bereit(w, a, q));
  const alleAusbauen = (stufe: number) => { let n = 0; let grund = ''; for (const q of fertigeHaeuser) if (q.stufe === stufe) { const r = ausbauen(w, a, q); if (r) { grund = r.grund; break; } n++; } if (n) { ton('stufe'); haptik('jubel'); sichern(); } melden(n ? `${n} ${n === 1 ? 'Haus' : 'Häuser'} ausgebaut${grund ? `. ${grund}` : ''}` : grund); neu(); };
  const leiste: [Offen, string, Knopfbild][] = [['bauen', 'Bauen', 'hammer'], ['lager', 'Lager', 'lager'], ['handel', 'Handel', 'handel'], ['schiffe', 'Schiffe', 'schiff'], ['aufgabe', 'Aufgabe', 'liste']];
  const GLAS = 'rounded-2xl border border-white/20 bg-[#12283a]/80 text-white shadow-lg';

  return (
    <div ref={buehne} className="relative min-h-0 flex-1 overflow-hidden select-none" style={{ background: '#6fa9b8' }}>
      <canvas ref={leinwand} className="absolute inset-0 size-full" aria-label="Goldhafen von oben" role="img" />
      <div className="absolute inset-0 touch-none" onPointerDown={runter} onPointerMove={ziehen} onPointerUp={(e) => hoch(e)} onPointerCancel={(e) => hoch(e, true)} onWheel={rad} />

      {/* Oben: Gold, Leute, Waren */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1.5 px-2 pt-[max(.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onZurueck} className={`${GLAS} pointer-events-auto h-11 touch-none shrink-0 px-3 text-sm font-bold`} aria-label="Zurück">←<span className="max-[380px]:hidden"> Zurück</span></button>
          <div className={`${GLAS} flex h-11 min-w-0 flex-1 items-center justify-center gap-2.5 px-1.5 font-black tabular-nums`}>
            <span className="flex items-center gap-1"><Bild art="gold" gross={20} />{Math.floor(w.gold)}<span className="text-xs" style={{ color: plus < 0 ? '#ff9d86' : '#a9e6a2' }}>{plus >= 0 ? `+${plus}` : `−${-plus}`}</span></span>
            <span className="flex items-center gap-1"><Bild art="leute" gross={19} />{einwohner(w)}</span>
          </div>
          <button type="button" aria-label={`Tempo ${tempo.current}-fach`} onClick={() => { tempo.current = tempo.current === 1 ? 3 : 1; neu(); }} className={`${GLAS} pointer-events-auto h-11 w-11 shrink-0 touch-none text-sm font-black`} style={tempo.current > 1 ? { background: '#e2ad3b', color: '#3b2a1a' } : undefined}>{tempo.current}×</button>
          <button type="button" aria-label="Menü" onClick={() => setOffen('menue')} className={`${GLAS} pointer-events-auto grid size-11 shrink-0 touch-none place-items-center`}><Bild art="zahnrad" gross={21} /></button>
        </div>
        <div className={`${GLAS} flex items-center justify-around gap-1 px-1.5 py-1 text-sm font-bold tabular-nums`}>
          {obenWaren(w, hier).map((k) => <span key={k} className="flex items-center gap-0.5" aria-label={WARE[k].name}><WarenBild ware={k} gross={19} />{Math.floor(w.lager[hier]![k])}</span>)}
        </div>
        <div className="flex items-start gap-1.5">
          {auf && !z && (
            <button type="button" onClick={() => setOffen('aufgabe')} className={`${GLAS} pointer-events-auto flex min-w-0 flex-1 touch-none items-center gap-2 p-1.5 text-left sm:max-w-sm`}>
              <Jule gross={36} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold">{auf.titel}</span><span className="mt-0.5 flex items-center gap-2"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-[#ffd35c]" style={{ width: `${(ist / soll) * 100}%` }} /></span><span className="text-[11px] font-bold tabular-nums">{ist}/{soll}</span></span></span>
            </button>
          )}
          {!z && <div className="ml-auto flex flex-col gap-1"><button type="button" onClick={() => setOffen('zeit')} aria-label={`Zeitalter, gerade ${EPOCHEN[w.ansicht]!.jahr}`} className={`${GLAS} pointer-events-auto flex h-11 touch-none items-center gap-1 px-2.5 text-sm font-extrabold`}><Bild art="zeit" gross={18} />{EPOCHEN[w.ansicht]!.jahr}</button>{w.meiste[2]! > 0 && INSELN.map((q, i) => <button key={q.name} type="button" onClick={() => hin(i)} className={`${GLAS} pointer-events-auto touch-none px-2.5 py-2 text-xs font-extrabold`} style={{ opacity: w.lager[i] ? 1 : 0.75 }}>{q.kurz}</button>)}</div>}
        </div>
      </div>

      {/* Meldungen */}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[34%] flex justify-center px-4">
        {meldung && <p key={meldung.nr} className="rein-von-unten flex max-w-md items-center gap-2 rounded-2xl border-2 border-[#e2ad3b] bg-[#fbf3df] px-3 py-2 text-[15px] leading-snug font-extrabold text-[#3b2a1a] shadow-xl">{meldung.jule && <Jule gross={40} />}{meldung.text}</p>}
      </div>

      {/* Unten: Leiste oder die Knöpfe des Werkzeugs */}
      {!offen && !laedt && (z ? (
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
          <div className={`${GLAS} flex max-w-full items-center gap-2 px-3 py-2 text-sm font-bold`}>
            {z === 'abriss' ? 'Tippe auf eine Straße oder ein Gebäude' : z.art === 'weg' ? <><Bild art="weg" gross={20} />Zieh mit dem Finger. Karte schieben: zwei Finger</>
              : <span>{nein ? <span className="text-[#ffb3a0]">{nein.grund}</span> : <>{nameVon(z.art, w.ansicht)} · zieh es an seinen Platz</>}{gut !== null && <span className="ml-2 rounded-lg px-1.5 py-0.5 font-black" style={{ background: gut > 0.75 ? '#2f7d5b' : gut > 0.4 ? '#b57a16' : '#a8341f' }}>{BAU[z.art].gebiet!.wort} {Math.round(gut * 100)} %</span>}</span>}
          </div>
          <div className="flex w-full max-w-md gap-2">
            <button type="button" onClick={() => { werkzeug.current = null; strasse.current = null; neu(); }} className={`${KNOPF} flex h-14 flex-1 items-center justify-center gap-2 bg-[#fbf3df] text-base text-[#3b2a1a] shadow-lg`}>{z === 'abriss' || z.art === 'weg' ? <><Bild art="haken" gross={20} />Fertig</> : <><Bild art="kreuz" gross={18} />Weg</>}</button>
            {z !== 'abriss' && z.art === 'weg' && <button type="button" onClick={() => { werkzeug.current = 'abriss'; neu(); }} className={`${KNOPF} flex h-14 flex-1 items-center justify-center gap-2 bg-[#12283a] text-base text-white shadow-lg`}><Bild art="abriss" gross={20} />Entfernen</button>}
            {z !== 'abriss' && z.art !== 'weg' && <button type="button" onClick={bestaetigen} className={`${KNOPF} flex h-14 flex-[1.700] items-center justify-center gap-2 text-base shadow-lg`} style={{ background: nein ? '#9aa5a8' : '#e2ad3b', color: '#3b2a1a' }}><Bild art="haken" gross={22} />Bauen <Preis w={w} insel={z.art === 'kontor' ? 0 : inselAn(z.x, z.y) >= 0 ? inselAn(z.x, z.y) : 0} gold={BAU[z.art].gold} braucht={BAU[z.art].braucht} klein /></button>}
          </div>
        </div>
      ) : (
        <nav aria-label="Goldhafen" className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
          {!epocheHindernis(w) && <button type="button" onClick={() => setOffen('zeit')} className={`${KNOPF} flex items-center gap-1.5 border-2 border-white bg-[#e2ad3b] px-4 py-2.5 text-sm text-[#3b2a1a] shadow-lg`}><Bild art="zeit" gross={19} />Neues Zeitalter: {EPOCHEN[w.epoche + 1]!.jahr}</button>}
          {fertigeHaeuser.length > 0 && w.meiste[0]! >= 24 && <button type="button" onClick={() => zeigeBau(fertigeHaeuser[0]!)} className={`${KNOPF} flex items-center gap-1.5 bg-[#ffd35c] px-4 py-2 text-sm text-[#3b2a1a] shadow-lg`}><Bild art="hoch" gross={18} />{fertigeHaeuser.length} {fertigeHaeuser.length === 1 ? 'Haus will' : 'Häuser wollen'} höher</button>}
          <div className="grid w-full max-w-lg grid-cols-5 gap-1.5">
            {leiste.map(([k, name, bild]) => <button key={name} type="button" onClick={() => setOffen(k)} className={`${KNOPF} flex h-16 flex-col items-center justify-center gap-0.5 text-xs shadow-lg`} style={k === 'bauen' ? { background: '#e2ad3b', color: '#3b2a1a' } : { background: '#12283a', color: '#fff' }}><Bild art={bild} gross={25} />{name}</button>)}
          </div>
        </nav>
      ))}

      {offen === 'bauen' && <BauTafel w={w} insel={hier} bilder={bilder} zeig={zeig} onWahl={waehlen} onZu={() => setOffen(null)} />}
      {offen === 'lager' && <LagerTafel w={w} insel={w.lager[lager] ? lager : 0} onInsel={setLager} onZu={() => setOffen(null)} />}
      {offen === 'handel' && <HandelTafel w={w} onRegel={(k, r) => { if (r) w.regeln[k] = r; else delete w.regeln[k]; ton('klick'); neu(); }} onZu={() => setOffen(null)} />}
      {offen === 'schiffe' && <SchiffTafel w={w} onKaufen={() => { const n = schiffKaufen(w); if (n) melden(n.grund); else { ton('stufe'); sichern(); } neu(); }} onLinie={(s, q) => { linieSetzen(w, s, q); ton('klick'); neu(); }} onZu={() => setOffen(null)} />}
      {offen === 'aufgabe' && <AufgabenTafel w={w} onZu={() => setOffen(null)} onZeigen={(q) => { if (q.bau === 'weg') waehlen('weg'); else if (q.bau) { setOffen('bauen'); setZeig(q.bau); } else setOffen(q.tafel ?? null); }} />}
      {offen === 'info' && b && <BauInfo key={b.id} w={w} a={a} b={b} bild={bilder[b.art]} onZu={() => setOffen(null)}
        onAusbauen={() => { const n = ausbauen(w, a, b); if (n) { melden(n.grund); ton('schlecht'); } else { ton('stufe'); haptik('gut'); sichern(); } neu(); }} onAlle={() => alleAusbauen(b.stufe)}
        onPause={() => { b.pause = !b.pause; neu(); }} onAbriss={() => { abreissen(w, a, b.x, b.y); ton('klick', -5); setOffen(null); sichern(); }}
        onTurm={() => { const vor = b.stufe; const n = turmLiefern(w, a, b); if (n) { melden(n.grund); ton('schlecht'); } else { ton(b.stufe > vor ? 'stufe' : 'gut'); if (b.stufe > vor && TURMBAU[b.stufe]) melden('Der Leuchtturm wächst!'); sichern(); } neu(); }} />}
      {offen === 'zeit' && <ZeitTafel w={w} bilder={zeitbilder} onStart={springen} onAnsicht={reisen} onZu={() => setOffen(null)} />}
      {offen === 'menue' && (
        <Tafel titel="Goldhafen" onZu={() => setOffen(null)}>
          <ul className="flex flex-col gap-1.5 text-sm font-semibold"><li>Ein Finger schiebt die Karte, zwei Finger zoomen.</li><li>Tippe ein Haus an, dann siehst du, was den Leuten fehlt.</li><li>Rotes Ausrufezeichen: Hier fehlt eine Straße. Goldener Pfeil: Dieses Haus kannst du ausbauen.</li><li>Eine Kiste im Meer kannst du antippen und behalten.</li><li>Deine Stadt wird von selbst gespeichert, {lage === 'gesichert' ? 'auch in deinem Konto.' : lage === 'laeuft' ? 'gerade geht sie ins Konto.' : 'ins Konto kommt sie, sobald Netz da ist.'}</li></ul>
          <button type="button" onClick={() => { if (!nochmal) { setNochmal(true); return; } halter.current?.neuanfang(); welt.w = neueWelt(Date.now(), [w.stadt, ...w.ersetzt].slice(0, 20)); welt.w.wer = w.wer; ableiten(welt.w, a); sichern(); void halter.current?.jetzt(); hin(0); setOffen('aufgabe'); }} className={`${KNOPF} mt-4 w-full p-3 text-base`} style={nochmal ? { background: '#c9402e', color: '#fff' } : { background: 'rgba(59,42,26,.1)' }}>{nochmal ? 'Ja, die Stadt aufgeben und neu anfangen' : 'Neue Stadt anfangen'}</button>
        </Tafel>
      )}

      {laedt && !fehler && <div className="absolute inset-0 z-30 grid place-items-center" style={{ background: 'linear-gradient(180deg,#2c6f8a,#7fb9bd 60%,#e6d2a0)' }}><div className="text-center text-white"><p className="text-5xl font-black drop-shadow-[0_3px_8px_rgba(0,0,0,.4)]">Goldhafen</p><p className="mt-2 text-lg font-bold">Die Segel werden gesetzt …</p></div></div>}
      {fehler && <div className="absolute inset-0 z-30 grid place-items-center bg-[#12283a] p-6 text-center text-white"><div><p className="text-lg font-bold">Die 3-D-Ansicht lässt sich hier nicht starten.</p><button type="button" onClick={onZurueck} className="spielknopf mt-4">← Zurück</button></div></div>}
      <span className="sr-only">{WAREN.length} Waren, {INSELN.length} Inseln</span>
    </div>
  );
}
