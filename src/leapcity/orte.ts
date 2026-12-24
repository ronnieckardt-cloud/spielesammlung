import { rng } from '../core/rng';
import { BUDENORTE, DAECHER as ALLE_DAECHER, SEILE, STANGEN, dingeNah, first, seilPunkt, turm } from './dinge';
import { PLAETZE, PLAETZE_ALT, PLAETZE_NEU, STRASSEN, altstadt, bodenHoehe, grund, haus, nahe, type Haus, type Ort2 } from './stadt';

/** Feste Orte der Stadt: Ginkgoblätter, verlorene Seiten, Aussichten, Rennstrecken, Buden. Alles aus dem Grundriss abgeleitet. */
export type Ort = { x: number; y: number; z: number };
/** Die Dächer der alten Stadt. Was hier zufällig verteilt wird, liegt noch genau dort, wo es vor der Erweiterung lag. */
const DAECHER = ALLE_DAECHER.filter((h) => altstadt(h.x, h.z));
const DAECHER_NEU = ALLE_DAECHER.filter((h) => !altstadt(h.x, h.z));
const z = rng('leapcity-orte');
export const platz = (name: string): Ort => { const p = PLAETZE.find((q) => q.name === name)!; return { x: p.x, y: bodenHoehe(p.x, p.z, 1.5), z: p.z }; };
export const amBoden = (x: number, zz: number): Ort => ({ x, y: Math.max(grund(x, zz), bodenHoehe(x, zz, 1.5)), z: zz });
export const aufDach = (h: Haus): Ort => ({ x: h.x, y: first(h), z: h.z });
export const freiesDach = (h: Haus) => !dingeNah(h.x, h.z, 0.7).some((d) => d.y1 > first(h));

/** Fünfzig goldene Ginkgoblätter: auf Firsten, an Seilen, unter Stangen, auf Türmen und im Park. */
export const BLAETTER: readonly (Ort & { id: string })[] = (() => {
  const l: Ort[] = [];
  const weg = (o: Ort, r: number) => l.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > r);
  for (const n of ['Rathausturm', 'Schlossturm', 'Kasseturm', 'Bücherturm', 'Nationaltheater', 'Römisches Haus', 'Goethes Gartenhaus', 'Bauhaus-Museum', 'Turmruine', 'Haus Am Horn', 'Naturbrücke', 'Goethes Wohnhaus', 'Schillers Wohnhaus', 'Musikhochschule']) { const t = turm(n); l.push({ x: t.x, y: t.y + 1.2, z: t.z }); }
  for (const s of z.mischen(SEILE)) { if (l.length >= 22) break; const p = seilPunkt(s, 0.45); const o = { x: p.x, y: p.y - 0.8, z: p.z }; if (weg(o, 60)) l.push(o); }
  for (const s of z.mischen(STANGEN)) { if (l.length >= 28) break; const o = { x: s.x + s.ax * s.lang * 0.6 - s.az * 5.5, y: s.y + 1.6, z: s.z + s.az * s.lang * 0.6 + s.ax * 5.5 }; if (weg(o, 60) && nahe(o.x, o.z, 0.8).length === 0) l.push(o); }
  for (const h of z.mischen(DAECHER.filter((q) => !q.name && freiesDach(q)))) { if (l.length >= 45) break; const o = { x: h.x, y: first(h) + 1.2, z: h.z }; if (weg(o, 58)) l.push(o); }
  for (const [x, zz] of [[150, 130], [205, 330], [290, 300], [270, 20], [130, 160], [280, -40]] as const) if (l.length < 50) { const y = grund(x, zz); l.push({ x, y: y + 1.4, z: zz }); }
  // Zwanzig weitere draußen in den neuen Vierteln
  const w = rng('blaetter-neu');
  const alt = l.length;
  for (const n of ['Langer Jakob', 'Atrium', 'Hauptbahnhof', 'Polizei', 'Hochhaus West', 'Kaufhalle', 'Gerberhaus', 'Belvedere-Kuppel', 'Orangerie', 'Haus Hohe Pappeln']) { const t = turm(n); l.push({ x: t.x, y: t.y + 1.2, z: t.z }); }
  for (const h of w.mischen(DAECHER_NEU.filter((q) => (!q.name || q.name === 'Plattenbau') && q.dach !== 'spitz' && freiesDach(q)))) { if (l.length >= alt + 20) break; const o = { x: h.x, y: first(h) + 1.2, z: h.z }; if (weg(o, 85)) l.push(o); }
  return l.map((o, i) => ({ ...o, id: `blatt-${i}` }));
})();

export const AUSSICHTEN: readonly (Ort & { id: string; name: string; text: string })[] = ([
  ['aus-herder', 'Herderkirche', 'Auf der Spitze der Stadtkirche. Drinnen steht ein Altar aus der Werkstatt Cranachs.'], ['aus-schloss', 'Schlossturm', 'Der Hausmannsturm bewacht das Stadtschloss seit Jahrhunderten.'], ['aus-rathaus', 'Rathausturm', 'Von hier siehst du den ganzen Markt. Nach Bratwurst riecht es bis hier oben.'], ['aus-kasse', 'Kasseturm', 'Ein Rest der alten Stadtmauer. Früher lagerte hier das Geld des Landes.'], ['aus-theater', 'Nationaltheater', 'Hier tagte 1919 die Nationalversammlung und gab Deutschland eine Verfassung.'], ['aus-jakob', 'Jakobskirche', 'Auf dem Kirchhof hier wurde Schiller zuerst begraben.'],
  ['aus-langer', 'Langer Jakob', 'Höher geht es in Weimar nicht. Im Norden liegt der Ettersberg. Der Turm dort gehört zur Gedenkstätte Buchenwald und erinnert an die Menschen, die in dem Konzentrationslager gefangen waren und ermordet wurden. Weimar vergisst sie nicht.'], ['aus-bahnhof', 'Hauptbahnhof', 'Von hier rollt die Allee schnurgerade in die Stadt hinunter.'], ['aus-west', 'Hochhaus West', 'Elf Stockwerke Platte. Von oben siehst du bis zum Schwanseebad.'], ['aus-belvedere', 'Belvedere-Kuppel', '„Belvedere“ heißt „schöne Aussicht“. Herzog Ernst August hatte recht.'],
] as const).map(([id, name, text]) => ({ id, name, text, ...turm(name === 'Rathausturm' ? 'Rathausturm' : name) }));

/** Goethes „Zauberlehrling“, vom Winde verweht: Acht Seiten, jede mit einem Hinweis, wo sie liegt. */
export const SEITEN: readonly (Ort & { id: string; hinweis: string; vers: string })[] = (() => {
  const auf = (n: string, dy = 0.5): Ort => { const t = turm(n); return { x: t.x, y: t.y + dy, z: t.z }; };
  const denkmal = { x: -286, y: 6.4, z: 0 };
  const roh: [Ort, string, string][] = [
    [denkmal, 'Zwei Freunde aus Bronze halten einen Kranz. Sieh ihnen auf die Köpfe.', 'Hat der alte Hexenmeister sich doch einmal wegbegeben! Und nun sollen seine Geister auch nach meinem Willen leben.'],
    [{ x: 2, y: 4.6, z: -15 }, 'Mitten auf dem Markt trägt einer einen Dreizack und wird nie trocken.', 'Walle! walle manche Strecke, dass, zum Zwecke, Wasser fließe …'],
    [auf('Goethes Gartenhaus'), 'Jenseits der Ilm steht ein weißes Häuschen mit spitzem Dach. Hier schrieb er im Grünen.', 'Und nun komm, du alter Besen! Nimm die schlechten Lumpenhüllen!'],
    [auf('Anna-Amalia-Bibliothek'), 'Eine Herzogin sammelte Bücher. Schau aufs Dach über dem grünen Schloss voller Regale.', 'Stehe! stehe! Denn wir haben deiner Gaben vollgemessen!'],
    [auf('Römisches Haus'), 'Im Park träumt ein kleiner Tempel von Italien.', 'Ach, das Wort, worauf am Ende er das wird, was er gewesen.'],
    [{ ...amBoden(236, 152), y: bodenHoehe(236, 152) + 0.6 }, 'Eine schmale Brücke, ein Fluss, und links und rechts nur Wiesen.', 'Seht, er läuft zum Ufer nieder; wahrlich! ist schon an dem Flusse.'],
    [auf('Musikhochschule'), 'Aus diesem Haus klingt den ganzen Tag Klavier. Oben auf dem First ist es am schönsten.', 'Herr, die Not ist groß! Die ich rief, die Geister, werd ich nun nicht los.'],
    [auf('Bauhaus-Museum'), 'Alles andere hier hat ein spitzes Dach. Dieses Haus ist ein grauer Würfel.', '„In die Ecke, Besen! Besen! Seid’s gewesen.“'],
  ];
  return roh.map(([o, hinweis, vers], i) => ({ ...o, id: `seite-${i}`, hinweis, vers }));
})();

/** Buden zum Einkehren: Ein Bissen gibt Leben zurück und eine Weile Schwung. */
export type Bude = Ort & { id: string; art: 'wurst' | 'eis' | 'laden' | 'werk'; name: string; blick: number; preis: number };
const TAFEL = { 'b-wurst': ['Rostbratwurst vom Grill', 4], 'b-eis': ['Eiscafé an der Schillerstraße', 3], 'b-wurst2': ['Rostbratwurst am Theater', 4], 'b-eis2': ['Eiswagen am Park', 3], 'b-laden': ['Klamottenladen „Sprungbrett“', 0], 'b-wurst3': ['Rostbratwurst am Goetheplatz', 4], 'b-wurst4': ['Rostbratwurst am Bahnhof', 4], 'b-wurst5': ['Rostbratwurst am Atrium', 4], 'b-wurst6': ['Rostbratwurst in Weimar-West', 4], 'b-wurst7': ['Rostbratwurst am Freibad', 4], 'b-wurst8': ['Rostbratwurst am Belvedere', 4], 'b-wurst9': ['Rostbratwurst am Frauenplan', 4], 'b-wurst10': ['Rostbratwurst am Herderplatz', 4], 'b-eis3': ['Eis an der Orangerie', 3], 'b-werk': ['Vera Knotens Fadenwerkstatt', 0] } as const;
export const BUDEN: readonly Bude[] = BUDENORTE.map((b) => ({ id: b.id, art: b.art, name: TAFEL[b.id][0], ...amBoden(b.x, b.z), blick: b.blick, preis: TAFEL[b.id][1] }));

/** Eine Strecke über die Dächer: entlang der Punkte das jeweils passendste Dach, darüber ein Ring. */
export function strecke(punkte: readonly Ort2[], abstand = 38): Ort[] {
  const erg: Ort[] = [];
  let alt: Haus | null = null;
  const schon = new Set<number>();
  for (let e = 1; e < punkte.length; e++) {
    const [[ax, az], [bx, bz]] = [punkte[e - 1]!, punkte[e]!];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / abstand));
    for (let i = 1; i <= n; i++) {
      const [x, zz] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
      const vor: Haus | null = alt;
      const wert = (h: Haus) => Math.hypot(h.x - x, h.z - zz) + (vor ? Math.max(0, first(h) - first(vor)) * 0.8 + Math.max(0, first(vor) - first(h)) * 0.3 : 0) + (h.art === 'turm' || h.dach === 'spitz' ? 40 : 0);
      const h: Haus = DAECHER.filter((q) => q.b * q.t > 80 && !schon.has(q.nr)).reduce((p, q) => (wert(q) < wert(p) ? q : p));
      schon.add(h.nr); alt = h;
      erg.push({ x: h.x, y: first(h) + 2.2, z: h.z });
    }
  }
  return erg;
}
export type Rennen = { id: string; name: string; start: Ort; ringe: Ort[]; gold: number };
const rennen = (id: string, name: string, punkte: readonly Ort2[], tempo = 10.5): Rennen => {
  const start = amBoden(...punkte[0]!);
  const ringe = strecke(punkte);
  const lang = ringe.reduce((s, r, i) => { const v = i ? ringe[i - 1]! : start; return s + Math.hypot(r.x - v.x, r.z - v.z) + Math.max(0, r.y - v.y) * 1.8; }, 0);
  return { id, name, start, ringe, gold: Math.round(lang / tempo) };
};
export const RENNEN: readonly Rennen[] = [
  rennen('r-markt', 'Marktrunde', [[0, 20], [-10, 60], [-60, 90], [-90, 20], [-20, -40]]), rennen('r-schiller', 'Schillerstraße im Flug', [[-60, 72], [-140, 90], [-215, 50], [-240, 10]]),
  rennen('r-herder', 'Um die Herderkirche', [[-50, -130], [-20, -165], [-60, -205], [-110, -190], [-120, -140]]), rennen('r-graben', 'Am Graben entlang', [[-285, -140], [-190, -240], [-90, -265], [10, -250], [100, -215]]),
  rennen('r-schloss', 'Vom Schloss zum Theater', [[98, -80], [40, -60], [-40, -60], [-120, -60], [-190, 0], [-230, 20]]), rennen('r-frauen', 'Frauenplan und zurück', [[-35, 180], [30, 165], [90, 130], [110, 60], [40, 40], [0, 45]]),
  rennen('r-villen', 'Villenlauf', [[-138, 232], [-150, 300], [-90, 360], [-20, 355], [40, 326]], 10), rennen('r-weimar', 'Einmal quer durch Weimar', [[-285, -140], [-260, -60], [-180, 10], [-60, 20], [0, -45], [60, -60], [120, -110]]),
];
/** Ein passendes Haus in der Nähe. */
export function dachNahe(x: number, zz: number, mind = 80, ab = 0): Haus {
  return DAECHER.filter((h) => h.b * h.t >= mind && h.dach !== 'spitz' && freiesDach(h)).reduce((a, b) => { const w = (h: Haus) => Math.abs(Math.hypot(h.x - x, h.z - zz) - ab); return w(b) < w(a) ? b : a; });
}
export const HAUS = haus;

/** Wo in der Stadt etwas passieren kann: auf Plätzen und mitten in den Gassen. */
export const SZENEN: readonly Ort[] = [...PLAETZE_ALT.map((p) => amBoden(p.x + (p.name === 'Herderplatz' ? 18 : 6), p.z + (p.name === 'Herderplatz' ? 24 : 7))), ...STRASSEN.filter((s) => s.art === 'pflaster' && s.b > 6.5).map((s) => { const i = Math.floor((s.p.length - 1) / 2); const [a, b] = [s.p[i]!, s.p[i + 1]!]; return amBoden((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }), ...PLAETZE_NEU.map((p) => amBoden(p.x + 6, p.z + 7))].filter((o) => nahe(o.x, o.z, 1).length === 0 && dingeNah(o.x, o.z, 0.8).length === 0);

/** Taler auf Firsten, immer ein paar hintereinander. Sie kommen bei jedem Spielstart wieder. */
export const TALER: readonly Ort[] = (() => {
  const w = rng('taler');
  const l: Ort[] = [];
  for (const h of w.mischen(DAECHER.filter((q) => (q.dach === 'sattel' || q.dach === 'mansard') && q.b > 10)).slice(0, 62)) { const n = 3 + w.ganzzahl(3); for (let i = 0; i < n; i++) { const p = ((i + 0.5) / n - 0.5) * (h.b - 2); const [x, zz] = [h.x + p * h.c, h.z + p * h.s]; const y = bodenHoehe(x, zz); if (!dingeNah(x, zz, 0.5).some((d) => d.y1 > y)) l.push({ x, y: y + 1, z: zz }); } }
  // Dazu draußen: auf den langen Dächern im Westen, am Bahnhof und über den Villen
  const w2 = rng('taler-neu');
  for (const h of w2.mischen(DAECHER_NEU.filter((q) => q.b > 10 && q.dach !== 'spitz' && q.dach !== 'haube')).slice(0, 46)) { const n = 3 + w2.ganzzahl(3); for (let i = 0; i < n; i++) { const p = ((i + 0.5) / n - 0.5) * Math.min(24, h.b - 2); const [x, zz] = [h.x + p * h.c, h.z + p * h.s]; const y = bodenHoehe(x, zz); if (y > h.h - 2 && !dingeNah(x, zz, 0.5).some((d) => d.y1 > y)) l.push({ x, y: y + 1, z: zz }); } }
  return l;
})();

/** Zwölf Sprungproben. Der Rechner hat jede gefunden und vorgesprungen: Sie gehen auf, auch ohne eine einzige Fähigkeit. */
export type Sprung = { id: string; name: string; von: Ort; nach: Ort; weit: number };
export const SPRUENGE: readonly Sprung[] = ([
  ['Am Frauentor', -39.68, 16.48, 123.96, -16.58, 18.14, 129.25],
  ['Rathausgasse', -113.49, 19.41, 20.69, -133.67, 18.62, 15.96],
  ['Über die Kaufstraße', -65.11, 14.93, -55, -63.15, 13.4, -75],
  ['Vorwerk', 41.13, 12.28, -141.69, 28.03, 14.87, -125.32],
  ['Schillers Nachbarn', -141.41, 16.36, 62.87, -118.92, 16.83, 63.37],
  ['Jakobsprung', -98.68, 18.06, -237.52, -74.63, 18.63, -239.8],
  ['Rittersprung', -141.56, 15.92, -80.1, -129.11, 14.6, -58.27],
  ['Am Graben', -151.13, 15.93, -232.35, -166.44, 16.19, -256.62],
  ['Theatergasse', -209.88, 18.03, 5.27, -191.07, 18.52, -16.05],
  ['Wielands Satz', -298.3, 18.95, -93.3, -292.26, 17.51, -62.92],
  ['Steubens Sprung', -208.17, 19.4, 129.59, -218.65, 18.46, 158.8],
  ['Der weite Weimarer', -32.39, 16.36, -185.22, -63.36, 15.92, -205.54],
] as const).map(([name, x, y, zz, x2, y2, z2], i) => ({ id: `s-${i}`, name, von: { x, y, z: zz }, nach: { x: x2, y: y2, z: z2 }, weit: Math.round(Math.hypot(x - x2, zz - z2)) }));
/** Drei Sterne für die Mitte, zwei für den inneren, einer für den äußeren Ring. */
export const SPRUNGRINGE = [0.9, 2, 3.5] as const;
export const sprungSterne = (d: number) => (d <= SPRUNGRINGE[0] ? 3 : d <= SPRUNGRINGE[1] ? 2 : d <= SPRUNGRINGE[2] ? 1 : 0);

/** Kürplätze: vierzig Sekunden Freestyle, Punkte für ein, zwei und drei Sterne. Geeicht mit einem Testspieler (`kuerLauf`). */
export const KUER_LANG = 40;
export type Kuerplatz = { id: string; name: string; ort: Ort; marken: readonly [number, number, number] };
export const KUEREN: readonly Kuerplatz[] = ([
  ['Marktkür', -8, -6, 11500], ['Goethe schaut zu', -271, -14, 10500], ['Frauenplan', -33, 202, 13000], ['Vor der Musikhochschule', 82, 48, 12500],
  ['Schlosskür', 76, -103, 12000], ['Goetheplatz', -287, -162, 10500], ['Wielandkür', -135, 205, 12000], ['Park an der Ilm', 180, 60, 9000],
] as const).map(([name, x, zz, gold], i) => ({ id: `f-${i}`, name, ort: amBoden(x, zz), marken: [2500, 6500, gold] }));
