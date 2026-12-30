/** Waren, Gebäude und Bedürfnisse als Daten. Alle Zahlen des Spiels stehen hier, `bot.ts` prüft, ob sie zusammenpassen. */
export const WAREN = ['holz', 'werkzeug', 'ziegel', 'fisch', 'wolle', 'tuch', 'korn', 'brot', 'lehm', 'erz', 'gewuerz'] as const;
export type Ware = (typeof WAREN)[number];
export const WARE: Record<Ware, { name: string; preis: number }> = {
  holz: { name: 'Holz', preis: 12 }, werkzeug: { name: 'Werkzeug', preis: 34 }, ziegel: { name: 'Ziegel', preis: 24 }, fisch: { name: 'Fisch', preis: 8 },
  wolle: { name: 'Wolle', preis: 9 }, tuch: { name: 'Tuch', preis: 26 }, korn: { name: 'Korn', preis: 9 }, brot: { name: 'Brot', preis: 24 },
  lehm: { name: 'Lehm', preis: 8 }, erz: { name: 'Eisenerz', preis: 14 }, gewuerz: { name: 'Gewürze', preis: 40 },
};
export type Lager = Partial<Record<Ware, number>>;

export type Stufe = 0 | 1 | 2 | 3;
export type Art = 'kontor' | 'weg' | 'haus' | 'holz' | 'fischer' | 'markt' | 'schaefer' | 'weberei' | 'kapelle' | 'lehmgrube' | 'ziegelei' | 'hof' | 'muehle' | 'schule' | 'mine' | 'schmiede' | 'plantage' | 'theater' | 'speicher' | 'brunnen' | 'garten' | 'leuchtturm';
/** Was ein Betrieb ringsum braucht. Jedes Feld gehört nur einem Betrieb, zu dicht gebaute nehmen sich also etwas weg. */
export type Gebiet = { feld: 'wald' | 'wasser' | 'gras' | 'lehm' | 'berg'; radius: number; voll: number; wort: string };
export type Bauart = {
  name: string; sagt: string; b: number; t: number; gold: number; braucht?: Lager; unterhalt: number;
  gruppe: 'wohnen' | 'waren' | 'schoen'; ab?: { stufe: Stufe; leute: number };
  arbeit?: { rein?: Lager; raus: Ware; dauer: number }; gebiet?: Gebiet;
  /** Wirkt auf Wohnhäuser im Umkreis. */
  umkreis?: number; ufer?: boolean; nurInsel?: number; ohneWeg?: boolean;
};
export const BAU: Record<Art, Bauart> = {
  kontor: { name: 'Kontor', sagt: 'Der Hafen einer Insel. Hier legen Schiffe an, hier liegen die Waren.', b: 3, t: 3, gold: 600, braucht: { holz: 15, werkzeug: 5 }, unterhalt: 10, gruppe: 'waren', ufer: true, ohneWeg: true, ab: { stufe: 2, leute: 1 } },
  weg: { name: 'Straße', sagt: 'Zieh mit dem Finger. Alles muss an der Straße liegen.', b: 1, t: 1, gold: 2, unterhalt: 0, gruppe: 'wohnen', ohneWeg: true },
  haus: { name: 'Wohnhaus', sagt: 'Hier ziehen Siedler ein und zahlen Steuern.', b: 2, t: 2, gold: 20, braucht: { holz: 3 }, unterhalt: 0, gruppe: 'wohnen' },
  markt: { name: 'Marktplatz', sagt: 'Häuser im Umkreis brauchen ihn. Auch Karren laden hier ab.', b: 3, t: 3, gold: 150, braucht: { holz: 6, werkzeug: 2 }, unterhalt: 8, gruppe: 'wohnen', umkreis: 11 },
  holz: { name: 'Holzfäller', sagt: 'Braucht viele Bäume ringsum.', b: 2, t: 2, gold: 60, braucht: { werkzeug: 2 }, unterhalt: 5, gruppe: 'waren', arbeit: { raus: 'holz', dauer: 11 }, gebiet: { feld: 'wald', radius: 4.6, voll: 18, wort: 'Bäume' } },
  fischer: { name: 'Fischerhütte', sagt: 'Muss ans Ufer.', b: 2, t: 2, gold: 80, braucht: { holz: 4, werkzeug: 2 }, unterhalt: 6, gruppe: 'waren', arbeit: { raus: 'fisch', dauer: 10 }, gebiet: { feld: 'wasser', radius: 5, voll: 20, wort: 'Wasser' }, ufer: true },
  schaefer: { name: 'Schäferei', sagt: 'Schafe brauchen freie Wiese.', b: 2, t: 2, gold: 120, braucht: { holz: 5, werkzeug: 2 }, unterhalt: 7, gruppe: 'waren', arbeit: { raus: 'wolle', dauer: 15 }, gebiet: { feld: 'gras', radius: 4.2, voll: 20, wort: 'freie Wiese' }, ab: { stufe: 0, leute: 24 } },
  weberei: { name: 'Weberei', sagt: 'Macht aus zwei Wolle ein Tuch.', b: 2, t: 2, gold: 180, braucht: { holz: 6, werkzeug: 3 }, unterhalt: 10, gruppe: 'waren', arbeit: { rein: { wolle: 2 }, raus: 'tuch', dauer: 15 }, ab: { stufe: 0, leute: 24 } },
  kapelle: { name: 'Kapelle', sagt: 'Für alle Häuser im Umkreis.', b: 2, t: 3, gold: 260, braucht: { holz: 10, werkzeug: 4 }, unterhalt: 12, gruppe: 'wohnen', umkreis: 10, ab: { stufe: 1, leute: 1 } },
  lehmgrube: { name: 'Lehmgrube', sagt: 'Muss an rotbraunen Lehmboden.', b: 2, t: 2, gold: 140, braucht: { holz: 6, werkzeug: 3 }, unterhalt: 8, gruppe: 'waren', arbeit: { raus: 'lehm', dauer: 11 }, gebiet: { feld: 'lehm', radius: 3, voll: 5, wort: 'Lehmboden' }, ab: { stufe: 1, leute: 20 } },
  ziegelei: { name: 'Ziegelei', sagt: 'Brennt aus zwei Lehm einen Ziegel.', b: 2, t: 2, gold: 220, braucht: { holz: 8, werkzeug: 3 }, unterhalt: 12, gruppe: 'waren', arbeit: { rein: { lehm: 2 }, raus: 'ziegel', dauer: 12 }, ab: { stufe: 1, leute: 20 } },
  hof: { name: 'Kornhof', sagt: 'Braucht freie Wiese für seine Felder.', b: 3, t: 2, gold: 220, braucht: { holz: 6, ziegel: 3, werkzeug: 3 }, unterhalt: 9, gruppe: 'waren', arbeit: { raus: 'korn', dauer: 13 }, gebiet: { feld: 'gras', radius: 4.6, voll: 24, wort: 'freie Wiese' }, ab: { stufe: 2, leute: 1 } },
  muehle: { name: 'Windmühle', sagt: 'Mahlt zwei Korn und backt ein Brot.', b: 2, t: 2, gold: 300, braucht: { holz: 6, ziegel: 6, werkzeug: 4 }, unterhalt: 14, gruppe: 'waren', arbeit: { rein: { korn: 2 }, raus: 'brot', dauer: 13 }, ab: { stufe: 2, leute: 1 } },
  schule: { name: 'Schule', sagt: 'Für alle Häuser im Umkreis.', b: 3, t: 2, gold: 450, braucht: { holz: 8, ziegel: 12, werkzeug: 5 }, unterhalt: 18, gruppe: 'wohnen', umkreis: 11, ab: { stufe: 2, leute: 1 } },
  mine: { name: 'Eisenmine', sagt: 'Nur auf der Eiseninsel, direkt am Berg.', b: 2, t: 2, gold: 400, braucht: { holz: 8, werkzeug: 5 }, unterhalt: 16, gruppe: 'waren', arbeit: { raus: 'erz', dauer: 14 }, gebiet: { feld: 'berg', radius: 3, voll: 5, wort: 'Berg' }, nurInsel: 1, ab: { stufe: 2, leute: 1 } },
  schmiede: { name: 'Schmiede', sagt: 'Schmiedet aus Eisenerz und Holz Werkzeug.', b: 2, t: 2, gold: 350, braucht: { ziegel: 8, werkzeug: 3 }, unterhalt: 16, gruppe: 'waren', arbeit: { rein: { erz: 1, holz: 1 }, raus: 'werkzeug', dauer: 14 }, ab: { stufe: 2, leute: 1 } },
  plantage: { name: 'Gewürzgarten', sagt: 'Wächst nur auf der Gewürzinsel.', b: 3, t: 2, gold: 420, braucht: { holz: 8, ziegel: 4, werkzeug: 4 }, unterhalt: 14, gruppe: 'waren', arbeit: { raus: 'gewuerz', dauer: 14 }, gebiet: { feld: 'gras', radius: 4.6, voll: 22, wort: 'freie Wiese' }, nurInsel: 2, ab: { stufe: 2, leute: 40 } },
  theater: { name: 'Theater', sagt: 'Für alle Häuser im Umkreis.', b: 3, t: 3, gold: 900, braucht: { holz: 15, ziegel: 25, werkzeug: 10 }, unterhalt: 34, gruppe: 'wohnen', umkreis: 13, ab: { stufe: 3, leute: 1 } },
  speicher: { name: 'Speicherhaus', sagt: 'Platz für 30 mehr von jeder Ware. Karren laden auch hier ab.', b: 2, t: 2, gold: 160, braucht: { holz: 8, werkzeug: 2 }, unterhalt: 5, gruppe: 'waren', ab: { stufe: 1, leute: 1 } },
  brunnen: { name: 'Brunnen', sagt: 'Schön! Häuser ringsum zahlen etwas mehr.', b: 1, t: 1, gold: 60, braucht: { ziegel: 1 }, unterhalt: 1, gruppe: 'schoen', umkreis: 4, ohneWeg: true, ab: { stufe: 1, leute: 20 } },
  garten: { name: 'Blumengarten', sagt: 'Schön! Häuser ringsum zahlen etwas mehr.', b: 2, t: 2, gold: 90, unterhalt: 2, gruppe: 'schoen', umkreis: 5, ohneWeg: true, ab: { stufe: 0, leute: 24 } },
  leuchtturm: { name: 'Goldener Leuchtturm', sagt: 'Dein großes Ziel. Er wächst in fünf Bauabschnitten.', b: 3, t: 3, gold: 1500, braucht: { holz: 20, ziegel: 20, werkzeug: 10 }, unterhalt: 0, gruppe: 'schoen', ab: { stufe: 3, leute: 60 } },
};
export const ARTEN = Object.keys(BAU) as Art[];
/** Vier weitere Bauabschnitte nach dem Fundament. */
export const TURMBAU: readonly { gold: number; braucht: Lager }[] = [
  { gold: 1500, braucht: { ziegel: 35, holz: 25, werkzeug: 10 } },
  { gold: 2000, braucht: { ziegel: 40, tuch: 20, werkzeug: 15 } },
  { gold: 2500, braucht: { ziegel: 40, brot: 30, gewuerz: 15 } },
  { gold: 3500, braucht: { werkzeug: 30, tuch: 25, gewuerz: 30 } },
];

export type Bedarf = { ware: Ware; je: number } | { bau: Art };
/** Bewohner je Stufe. Jede Stufe will alles, was die vorigen wollten, und zwei Dinge mehr. `je` ist der Verbrauch je Kopf und Minute. */
export const STUFEN: readonly { name: string; einer: string; platz: number; steuer: number; bedarf: Bedarf[]; ausbau?: Lager; gold?: number }[] = [
  { name: 'Siedler', einer: 'Hütte', platz: 4, steuer: 1.5, bedarf: [{ ware: 'fisch', je: 0.1 }, { bau: 'markt' }] },
  { name: 'Bürger', einer: 'Bürgerhaus', platz: 7, steuer: 1.75, bedarf: [{ ware: 'tuch', je: 0.035 }, { bau: 'kapelle' }], ausbau: { holz: 3, werkzeug: 1 }, gold: 20 },
  { name: 'Händler', einer: 'Händlerhaus', platz: 11, steuer: 2.1, bedarf: [{ ware: 'brot', je: 0.045 }, { bau: 'schule' }], ausbau: { ziegel: 4, werkzeug: 1 }, gold: 50 },
  { name: 'Kaufleute', einer: 'Kaufmannshaus', platz: 16, steuer: 2.6, bedarf: [{ ware: 'gewuerz', je: 0.03 }, { bau: 'theater' }], ausbau: { ziegel: 6, werkzeug: 2 }, gold: 100 },
];
export const bedarfBis = (s: Stufe): Bedarf[] => STUFEN.slice(0, s + 1).flatMap((q) => q.bedarf);
