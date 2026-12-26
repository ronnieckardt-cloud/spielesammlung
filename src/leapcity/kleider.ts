/**
 * Flos Kleiderschrank — rein. Fünf Plätze, frei zu kombinieren: Oberteil, Hose, Schuhe, Kopf, Rucksack. Jedes Stück ist von
 * Anfang an da, wird mit Talern gekauft oder für etwas Geschafftes gewonnen. Alles eigene Entwürfe, keine fremden Marken.
 */
export type Platz = 'oben' | 'hose' | 'schuh' | 'kopf' | 'ruck';
export type Schnitt = 'hoodie' | 'shirt' | 'longsleeve' | 'tank' | 'jacke' | 'trikot' | 'jersey';
export type Hosenschnitt = 'weit' | 'hose' | 'eng' | 'kurz' | 'radhose' | 'downhill';
export type Kopfart = 'haar' | 'kappe' | 'kappeh' | 'muetze' | 'fischer' | 'kapuze' | 'radhelm';
export type Druck = '' | 'leap' | 'flo' | 'blitz' | 'ginkgo' | 'skyline' | 'zahl' | 'welle' | 'flamme' | 'stern' | 'herz' | 'farben';
/** 0 glatt, 1 Ringel, 2 Batik, 3 Schachbrett an den Ärmeln, 4 Tarnfleck, 5 geteilt, 6 meliert auslaufend, 7 Zacken über die Brust, 8 Reißverschluss mit Streifen über Schulter und Ärmel. */
export type Muster = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** 0 Jeans, 1 Stoff, 2 Cargo, 3 Rad, 4 Downhill, 5 Karo. */
export type Stoffart = 0 | 1 | 2 | 3 | 4 | 5;
type Basis = { id: string; name: string; /** Taler; 0 = von Anfang an da. */ preis?: number; /** Zu gewinnen statt zu kaufen. */ fuer?: Gewinn; c1: string; c2: string };
export type Gewinn = 'kapitel2' | 'kapitel5' | 'ende' | 'blatt15' | 'blatt30' | 'blatt50' | 'seiten' | 'sprung8' | 'sprungGold' | 'rennGold' | 'aussicht' | 'kuer4' | 'parcoursGold' | 'flohAlle' | 'probenAlle' | 'lava8';
export type Stueck = Basis & ({ platz: 'oben'; schnitt: Schnitt; druck: Druck; muster: Muster } | { platz: 'hose'; schnitt: Hosenschnitt; stoff: Stoffart } | { platz: 'schuh'; hoch: boolean } | { platz: 'kopf'; schnitt: Kopfart } | { platz: 'ruck' });

const oben = (id: string, name: string, schnitt: Schnitt, c1: string, c2: string, druck: Druck, muster: Muster, wie: number | Gewinn): Stueck => ({ platz: 'oben', id, name, schnitt, c1, c2, druck, muster, ...(typeof wie === 'number' ? { preis: wie } : { fuer: wie }) });
const hose = (id: string, name: string, schnitt: Hosenschnitt, c1: string, c2: string, stoff: Stoffart, wie: number | Gewinn): Stueck => ({ platz: 'hose', id, name, schnitt, c1, c2, stoff, ...(typeof wie === 'number' ? { preis: wie } : { fuer: wie }) });
const schuh = (id: string, name: string, c1: string, c2: string, hoch: boolean, wie: number | Gewinn): Stueck => ({ platz: 'schuh', id, name, c1, c2, hoch, ...(typeof wie === 'number' ? { preis: wie } : { fuer: wie }) });
const kopf = (id: string, name: string, schnitt: Kopfart, c1: string, c2: string, wie: number | Gewinn): Stueck => ({ platz: 'kopf', id, name, schnitt, c1, c2, ...(typeof wie === 'number' ? { preis: wie } : { fuer: wie }) });
export const KLEIDER: readonly Stueck[] = [
  oben('o-farben', 'Shirt Farbläufer', 'shirt', '#17181b', '#f1efe9', 'farben', 0, 0),
  oben('o-zip', 'Zip-Hoodie grau', 'hoodie', '#a2a5aa', '#f0f1f3', '', 8, 0),
  oben('o-tank', 'Sommertank', 'tank', '#efb9ac', '#a39b9c', '', 6, 0),
  oben('o-tee', 'Oversize-Shirt', 'shirt', '#d9d5ca', '#1d1f24', 'leap', 0, 0),
  oben('o-blitz', 'Blitz-Shirt', 'shirt', '#23262d', '#ffd23f', 'blitz', 0, 80),
  oben('o-welle', 'Shirt Ilmwelle', 'shirt', '#3f7f94', '#f3ead6', 'welle', 0, 90),
  oben('o-ringel', 'Ringel-Longsleeve', 'longsleeve', '#e9e4d8', '#b3372e', '', 1, 110),
  oben('o-schach', 'Longsleeve Schach', 'longsleeve', '#191b20', '#f1efe9', 'flo', 3, 160),
  oben('o-99', 'Longsleeve 99', 'longsleeve', '#5c6b4a', '#f0e6c8', 'zahl', 0, 150),
  oben('o-senf', 'Hoodie Senf', 'hoodie', '#e3a02a', '#f3ead6', 'leap', 0, 140),
  oben('o-nacht', 'Hoodie Graffiti', 'hoodie', '#1b1d23', '#ff5fa8', 'flo', 0, 220),
  oben('o-batik', 'Batik-Hoodie', 'hoodie', '#2f6fb3', '#f6c0d8', '', 2, 300),
  oben('o-zwei', 'Hoodie Zweifarbig', 'hoodie', '#d9472f', '#22262e', 'zahl', 5, 240),
  oben('o-tarn', 'Hoodie Parkwald', 'hoodie', '#5f6b45', '#2f3a28', '', 4, 260),
  oben('o-wind', 'Windjacke', 'jacke', '#2fa58f', '#f2f0ea', '', 5, 280),
  oben('o-college', 'College-Jacke', 'jacke', '#2b3f66', '#efe6d2', 'flo', 3, 340),
  oben('o-trikot', 'Radtrikot Sprint', 'trikot', '#e8412f', '#ffffff', 'leap', 7, 180),
  oben('o-trikot2', 'Radtrikot Belvedere', 'trikot', '#1f6fd1', '#ffd23f', 'zahl', 1, 200),
  oben('o-dh', 'Downhill-Jersey Flamme', 'jersey', '#17181c', '#ff6a1f', 'flamme', 7, 260),
  oben('o-herz', 'Shirt Großes Herz', 'shirt', '#f6c9d4', '#d42f55', 'herz', 0, 120),
  oben('o-tiger', 'Tiger-Hoodie', 'hoodie', '#f0a02c', '#1b1a1c', 'blitz', 7, 420),
  oben('o-klecks', 'Farbschlacht-Hoodie', 'hoodie', '#f4f1ea', '#ff5fa8', 'farben', 2, 550),
  oben('o-eis', 'Eisjacke', 'jacke', '#dff2fa', '#3f9dd8', 'stern', 5, 650),
  oben('o-gluehend', 'Jacke Vulkan', 'jacke', '#1a1415', '#ff5a1f', 'flamme', 5, 800),
  oben('o-koenig', 'Königsjacke', 'jacke', '#5b2a86', '#ffce3f', 'stern', 3, 1500),
  oben('o-dhneon', 'Downhill-Jersey Neon', 'jersey', '#c9f53a', '#1a1d22', 'blitz', 5, 'rennGold'),
  oben('o-backstein', 'Hoodie Altstadt', 'hoodie', '#a14a35', '#f0dfba', 'skyline', 0, 'kapitel2'),
  oben('o-schloss', 'Longsleeve Schlossturm', 'longsleeve', '#dfe6ea', '#c9973a', 'skyline', 1, 'kapitel5'),
  oben('o-ginkgo', 'Ginkgo-Hoodie', 'hoodie', '#3f6a45', '#f2d14c', 'ginkgo', 0, 'blatt15'),
  oben('o-gold', 'Goldblatt-Jacke', 'jacke', '#c9973a', '#2b2520', 'ginkgo', 5, 'blatt50'),
  oben('o-flieger', 'Shirt Freiflug', 'shirt', '#f28c38', '#ffffff', 'stern', 2, 'sprung8'),
  oben('o-kuer', 'Kürmeister', 'longsleeve', '#f3efe6', '#7a3fd0', 'blitz', 3, 'kuer4'),
  oben('o-floh', 'Hoodie F-L-O-H', 'hoodie', '#efe9dc', '#d9472f', 'flo', 5, 'flohAlle'),
  oben('o-lava', 'Shirt Lava', 'shirt', '#1c1516', '#ff6a1f', 'flamme', 2, 'lava8'),
  oben('o-stern', 'Sternennacht', 'hoodie', '#1a2350', '#f7edb8', 'stern', 2, 'ende'),
  hose('h-bermuda', 'Weite Jeansshorts', 'kurz', '#35557f', '#dcc48e', 0, 0),
  hose('h-denim', 'Jeansshorts dunkel', 'kurz', '#3b3d43', '#c9b48a', 0, 0),
  hose('h-weit', 'Baggy schwarz', 'weit', '#24262b', '#8a8d94', 1, 0),
  hose('h-weitjeans', 'Baggy Jeans', 'weit', '#56749a', '#c9a45e', 0, 120),
  hose('h-weitgrau', 'Schlabber-Jogger', 'weit', '#a9abb0', '#4a4d55', 1, 100),
  hose('h-cargo', 'Cargo Oliv', 'weit', '#66704c', '#3d442e', 2, 170),
  hose('h-jeans', 'Gerade Jeans', 'hose', '#2f3f5c', '#c9a45e', 0, 70),
  hose('h-eng', 'Enge Jeans', 'eng', '#1f2228', '#7c808a', 0, 90),
  hose('h-tights', 'Lauftights', 'eng', '#20242c', '#ff5fa8', 3, 110),
  hose('h-karo', 'Karo-Shorts', 'kurz', '#b5483a', '#f0e6d2', 5, 80),
  hose('h-tarn', 'Cargo Schwarz', 'weit', '#25272c', '#4b4f58', 2, 220),
  hose('h-pink', 'Karo-Shorts Pink', 'kurz', '#e0508f', '#ffe9f2', 5, 150),
  hose('h-goldnaht', 'Baggy mit Goldnaht', 'weit', '#1c2136', '#ffce3f', 0, 700),
  hose('h-traceur', 'Jogger Traceur', 'weit', '#1b1d22', '#3f9d6a', 1, 'parcoursGold'),
  hose('h-rad', 'Radhose', 'radhose', '#17191e', '#e8412f', 3, 130),
  hose('h-dh', 'Downhill-Hose', 'downhill', '#2a2d34', '#ff6a1f', 4, 210),
  hose('h-dhneon', 'Downhill-Hose Neon', 'downhill', '#1a1d22', '#c9f53a', 4, 'sprungGold'),
  schuh('s-weiss', 'Leap One', '#e6e8ea', '#2f86d6', false, 0),
  schuh('s-skate', 'Skate Low', '#22242a', '#f1efe9', false, 80),
  schuh('s-retro', 'Retro Grün', '#f0ead9', '#2f7d4f', false, 110),
  schuh('s-rot', 'High Top Rot', '#c8372c', '#f5f1e8', true, 150),
  schuh('s-high', 'High Top Creme', '#efe4cd', '#c98a3a', true, 150),
  schuh('s-neon', 'Neonläufer', '#2b2f38', '#c9f53a', false, 180),
  schuh('s-dh', 'Trail-Schuh', '#5a5148', '#ff8a2a', true, 160),
  schuh('s-blau', 'High Top Blau', '#2360c4', '#f5f1e8', true, 150),
  schuh('s-pink', 'Neonläufer Pink', '#f0489a', '#ffe14a', false, 260),
  schuh('s-wolke', 'Wolkenläufer', '#ffffff', '#8fe0ff', true, 600),
  schuh('s-koenig', 'Königssohle', '#5b2a86', '#ffce3f', true, 1200),
  schuh('s-probe', 'High Top Meister', '#1d1f24', '#7fe3f2', true, 'probenAlle'),
  schuh('s-gold', 'Goldsohle', '#f7f2e4', '#e0a92e', true, 'aussicht'),
  kopf('k-capbraun', 'Basecap braun', 'kappe', '#3a2a21', '#f4f2ec', 0),
  kopf('k-cap', 'Basecap schwarz', 'kappe', '#1c1e23', '#f1efe9', 0),
  kopf('k-caph', 'Cap nach hinten', 'kappeh', '#1c1e23', '#f1efe9', 0),
  kopf('k-haar', 'Ohne alles', 'haar', '#6d5340', '#6d5340', 0),
  kopf('k-caprot', 'Basecap rot', 'kappe', '#b8322a', '#f7efe0', 50),
  kopf('k-capweiss', 'Basecap weiß', 'kappe', '#ece9e0', '#2f6fb3', 50),
  kopf('k-capoliv', 'Cap oliv, nach hinten', 'kappeh', '#5f6b45', '#e8c05a', 60),
  kopf('k-beanie', 'Beanie grau', 'muetze', '#7b8087', '#d7d9dc', 60),
  kopf('k-beanieo', 'Beanie orange', 'muetze', '#e2682a', '#f4d9b8', 60),
  kopf('k-fischer', 'Fischerhut', 'fischer', '#d8c7a0', '#4d5a3c', 100),
  kopf('k-kapuze', 'Kapuze auf', 'kapuze', '#1b1d23', '#1b1d23', 40),
  kopf('k-neon', 'Neon-Cap', 'kappe', '#c9f53a', '#1a1d22', 140),
  kopf('k-tiger', 'Tiger-Beanie', 'muetze', '#f0a02c', '#1b1a1c', 180),
  kopf('k-koenig', 'Königs-Cap', 'kappeh', '#5b2a86', '#ffce3f', 500),
  kopf('k-blatt', 'Goldblatt-Cap', 'kappe', '#3f6a45', '#f2d14c', 'blatt30'),
  kopf('k-seiten', 'Zauberlehrling-Mütze', 'muetze', '#5b3f8a', '#f7edb8', 'seiten'),
  { platz: 'ruck', id: 'r-ohne', name: 'Ohne Rucksack', preis: 0, c1: '', c2: '' },
  { platz: 'ruck', id: 'r-kurier', name: 'Kurier-Rucksack', preis: 90, c1: '#2f6d6a', c2: '#f3ead6' },
  { platz: 'ruck', id: 'r-schwarz', name: 'Rucksack schwarz', preis: 90, c1: '#22252b', c2: '#ff6a1f' },
  { platz: 'ruck', id: 'r-gelb', name: 'Rucksack gelb', preis: 90, c1: '#e0a92e', c2: '#22252b' },
  { platz: 'ruck', id: 'r-pink', name: 'Rucksack pink', preis: 160, c1: '#e0508f', c2: '#ffe14a' },
  { platz: 'ruck', id: 'r-koenig', name: 'Königsrucksack', preis: 600, c1: '#5b2a86', c2: '#ffce3f' },
];
export type Garderobe = Record<Platz, string>;
export const GARDEROBE_NEU: Garderobe = { oben: 'o-farben', hose: 'h-bermuda', schuh: 's-weiss', kopf: 'k-capbraun', ruck: 'r-ohne' };
export const PLAETZE_NAMEN: readonly (readonly [Platz, string])[] = [['oben', 'Oberteile'], ['hose', 'Hosen'], ['schuh', 'Schuhe'], ['kopf', 'Kopf'], ['ruck', 'Rucksäcke']];
export const stueck = (id: string): Stueck | undefined => KLEIDER.find((q) => q.id === id);

/** Was die Figur zum Bauen braucht: die gewählten Stücke, zusammengelegt. */
export type Outfit = { oben: Schnitt; c1: string; c2: string; druck: Druck; muster: Muster; unten: Hosenschnitt; hose: string; hose2: string; stoff: Stoffart; schuh: string; sohle: string; hoch: boolean; kopf: Kopfart; kopfton: string; kopf2: string; rucksack: string; ruck2: string };
export function outfitAus(g: Garderobe): Outfit {
  const von = <P extends Platz>(p: P) => (KLEIDER.find((q) => q.platz === p && q.id === g[p]) ?? KLEIDER.find((q) => q.platz === p)!) as Extract<Stueck, { platz: P }>;
  const [o, h, s, k, r] = [von('oben'), von('hose'), von('schuh'), von('kopf'), von('ruck')];
  // Eine Kapuze gibt es nur am Hoodie, und sie hat dessen Farbe.
  const kapuze = k.schnitt === 'kapuze';
  const kopfart: Kopfart = kapuze && o.schnitt !== 'hoodie' ? 'haar' : k.schnitt;
  return { oben: o.schnitt, c1: o.c1, c2: o.c2, druck: o.druck, muster: o.muster, unten: h.schnitt, hose: h.c1, hose2: h.c2, stoff: h.stoff, schuh: s.c1, sohle: s.c2, hoch: s.hoch, kopf: kopfart, kopfton: kopfart === 'haar' ? '#6d5340' : kapuze ? o.c1 : k.c1, kopf2: k.c2, rucksack: r.c1, ruck2: r.c2 };
}
