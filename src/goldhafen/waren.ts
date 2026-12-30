/** Waren, Gebäude und Bedürfnisse als Daten. Alle Zahlen des Spiels stehen hier, `bot.ts` prüft, ob sie zusammenpassen. */
export const WAREN = ['holz', 'werkzeug', 'ziegel', 'fisch', 'wolle', 'tuch', 'korn', 'brot', 'lehm', 'erz', 'gewuerz', 'sand', 'glas', 'kohle', 'stahl', 'kupfer', 'technik', 'kristall', 'energie', 'stein', 'kakao', 'schoko', 'oel', 'plastik', 'fell', 'bernstein', 'krug', 'oliven'] as const;
export type Ware = (typeof WAREN)[number];
export const WARE: Record<Ware, { name: string; preis: number }> = {
  holz: { name: 'Holz', preis: 12 }, werkzeug: { name: 'Werkzeug', preis: 34 }, ziegel: { name: 'Ziegel', preis: 24 }, fisch: { name: 'Fisch', preis: 8 },
  wolle: { name: 'Wolle', preis: 9 }, tuch: { name: 'Tuch', preis: 26 }, korn: { name: 'Korn', preis: 9 }, brot: { name: 'Brot', preis: 24 },
  lehm: { name: 'Lehm', preis: 8 }, erz: { name: 'Eisenerz', preis: 14 }, gewuerz: { name: 'Gewürze', preis: 40 },
  sand: { name: 'Sand', preis: 9 }, glas: { name: 'Glas', preis: 42 }, kohle: { name: 'Kohle', preis: 13 }, stahl: { name: 'Stahl', preis: 54 },
  kupfer: { name: 'Kupfer', preis: 18 }, technik: { name: 'Technik', preis: 96 }, kristall: { name: 'Kristalle', preis: 40 }, energie: { name: 'Sternenenergie', preis: 170 },
  stein: { name: 'Stein', preis: 14 }, kakao: { name: 'Kakao', preis: 14 }, schoko: { name: 'Schokolade', preis: 48 }, oel: { name: 'Öl', preis: 16 }, plastik: { name: 'Kunststoff', preis: 46 },
  fell: { name: 'Felle', preis: 18 }, bernstein: { name: 'Bernstein', preis: 45 }, krug: { name: 'Krüge', preis: 27 }, oliven: { name: 'Oliven', preis: 13 },
};
export type Lager = Partial<Record<Ware, number>>;

export type Stufe = 0 | 1 | 2 | 3;
export type Art = 'kontor' | 'weg' | 'haus' | 'holz' | 'fischer' | 'markt' | 'schaefer' | 'weberei' | 'kapelle' | 'lehmgrube' | 'ziegelei' | 'hof' | 'muehle' | 'schule' | 'mine' | 'schmiede' | 'plantage' | 'theater' | 'speicher' | 'brunnen' | 'garten' | 'leuchtturm' | 'sandgrube' | 'glashuette' | 'station' | 'kohlemine' | 'stahlwerk' | 'kupfermine' | 'technikwerk' | 'kristallmine' | 'kraftwerk'
  | 'steinbruch' | 'kakaogarten' | 'schokohaus' | 'dampfwerk' | 'oelpumpe' | 'raffinerie' | 'windrad' | 'solarpark' | 'sportpark' | 'schloss' | 'riesenrad' | 'fernsehturm' | 'sternenlift' | 'wachturm'
  | 'jaeger' | 'werkbank' | 'toepferei' | 'olivenhain' | 'steinkreis' | 'gaerten';
/** Was ein Betrieb ringsum braucht. Jedes Feld gehört nur einem Betrieb, zu dicht gebaute nehmen sich also etwas weg. */
export type Gebiet = { feld: 'wald' | 'wasser' | 'gras' | 'lehm' | 'berg' | 'strand'; radius: number; voll: number; wort: string };
export type Bauart = {
  name: string; sagt: string; b: number; t: number; gold: number; braucht?: Lager; unterhalt: number;
  gruppe: 'wohnen' | 'waren' | 'schoen'; ab?: { stufe: Stufe; leute: number };
  arbeit?: { rein?: Lager; /** Kraftwerke stellen nichts her, was man wegtragen könnte. */ raus?: Ware; dauer: number }; gebiet?: Gebiet;
  /** So viel Strom liefert es, solange es läuft. */ strom?: number; /** Rauch: Wer so nah wohnt, zahlt weniger. */ schmutz?: number; /** Wunderwerk: wächst in Bauabschnitten (`WUNDER`). */ wunder?: boolean;
  /** Wirkt auf Wohnhäuser im Umkreis. */
  umkreis?: number; ufer?: boolean; nurInsel?: number; ohneWeg?: boolean;
  /** Ab welchem Zeitalter es das gibt. Vorher war es noch nicht erfunden. */ epoche?: Epoche; /** Letztes Zeitalter, in dem man es bauen und aufrüsten kann. Was schon steht, bleibt. */ bis?: Epoche; /** Vor 1500 gibt es das ohne die Bedingung `ab`. */ frueh?: boolean; einmal?: boolean;
};
export const BAU: Record<Art, Bauart> = {
  kontor: { name: 'Kontor', sagt: 'Der Hafen einer Insel. Hier legen Schiffe an, hier liegen die Waren.', b: 3, t: 3, gold: 600, braucht: { holz: 15, werkzeug: 5 }, unterhalt: 10, gruppe: 'waren', ufer: true, ohneWeg: true, epoche: 1 },
  weg: { name: 'Straße', sagt: 'Zieh mit dem Finger. Alles muss an der Straße liegen.', b: 1, t: 1, gold: 2, unterhalt: 0, gruppe: 'wohnen', ohneWeg: true, epoche: -2 },
  haus: { name: 'Wohnhaus', sagt: 'Hier ziehen Siedler ein und zahlen Steuern.', b: 2, t: 2, gold: 20, braucht: { holz: 3 }, unterhalt: 0, gruppe: 'wohnen', epoche: -2 },
  markt: { name: 'Marktplatz', sagt: 'Häuser im Umkreis brauchen ihn. Auch Karren laden hier ab.', b: 3, t: 3, gold: 150, braucht: { holz: 6, werkzeug: 2 }, unterhalt: 8, gruppe: 'wohnen', umkreis: 11, epoche: -2 },
  holz: { name: 'Holzfäller', sagt: 'Braucht viele Bäume ringsum.', b: 2, t: 2, gold: 60, braucht: { werkzeug: 2 }, unterhalt: 5, gruppe: 'waren', arbeit: { raus: 'holz', dauer: 11 }, gebiet: { feld: 'wald', radius: 4.6, voll: 18, wort: 'Bäume' }, epoche: -2 },
  fischer: { name: 'Fischerhütte', sagt: 'Muss ans Ufer.', b: 2, t: 2, gold: 80, braucht: { holz: 4, werkzeug: 2 }, unterhalt: 6, gruppe: 'waren', arbeit: { raus: 'fisch', dauer: 10 }, gebiet: { feld: 'wasser', radius: 5, voll: 20, wort: 'Wasser' }, ufer: true, epoche: -2 },
  schaefer: { name: 'Schäferei', sagt: 'Schafe brauchen freie Wiese.', b: 2, t: 2, gold: 120, braucht: { holz: 5, werkzeug: 2 }, unterhalt: 7, gruppe: 'waren', arbeit: { raus: 'wolle', dauer: 15 }, gebiet: { feld: 'gras', radius: 4.2, voll: 20, wort: 'freie Wiese' }, ab: { stufe: 0, leute: 24 }, epoche: -1 },
  weberei: { name: 'Weberei', sagt: 'Macht aus zwei Wolle ein Tuch.', b: 2, t: 2, gold: 180, braucht: { holz: 6, werkzeug: 3 }, unterhalt: 10, gruppe: 'waren', arbeit: { rein: { wolle: 2 }, raus: 'tuch', dauer: 15 }, ab: { stufe: 0, leute: 24 }, epoche: -1 },
  kapelle: { name: 'Kapelle', sagt: 'Für alle Häuser im Umkreis.', b: 2, t: 3, gold: 260, braucht: { holz: 6, stein: 6, werkzeug: 3 }, unterhalt: 12, gruppe: 'wohnen', umkreis: 10, ab: { stufe: 1, leute: 1 }, epoche: -1 },
  lehmgrube: { name: 'Lehmgrube', sagt: 'Muss an rotbraunen Lehmboden.', b: 2, t: 2, gold: 140, braucht: { holz: 6, werkzeug: 3 }, unterhalt: 8, gruppe: 'waren', arbeit: { raus: 'lehm', dauer: 9 }, gebiet: { feld: 'lehm', radius: 3, voll: 5, wort: 'Lehmboden' }, ab: { stufe: 1, leute: 20 }, epoche: -1, frueh: true },
  ziegelei: { name: 'Ziegelei', sagt: 'Brennt aus zwei Lehm einen Ziegel.', b: 2, t: 2, gold: 220, braucht: { holz: 8, werkzeug: 3 }, unterhalt: 12, gruppe: 'waren', arbeit: { rein: { lehm: 2 }, raus: 'ziegel', dauer: 12 }, ab: { stufe: 1, leute: 20 } },
  hof: { name: 'Kornhof', sagt: 'Braucht freie Wiese für seine Felder.', b: 3, t: 2, gold: 200, braucht: { holz: 5, stein: 3, werkzeug: 2 }, unterhalt: 9, gruppe: 'waren', arbeit: { raus: 'korn', dauer: 13 }, gebiet: { feld: 'gras', radius: 4.6, voll: 24, wort: 'freie Wiese' }, ab: { stufe: 2, leute: 1 }, epoche: -2, frueh: true },
  muehle: { name: 'Windmühle', sagt: 'Mahlt zwei Korn und backt ein Brot.', b: 2, t: 2, gold: 280, braucht: { holz: 6, stein: 8, werkzeug: 3 }, unterhalt: 14, gruppe: 'waren', arbeit: { rein: { korn: 2 }, raus: 'brot', dauer: 13 }, ab: { stufe: 2, leute: 1 } },
  schule: { name: 'Schule', sagt: 'Für alle Häuser im Umkreis.', b: 3, t: 2, gold: 450, braucht: { stein: 10, ziegel: 5, werkzeug: 3 }, unterhalt: 18, gruppe: 'wohnen', umkreis: 11, ab: { stufe: 2, leute: 1 } },
  mine: { name: 'Eisenmine', sagt: 'Nur auf der Eiseninsel, direkt am Berg.', b: 2, t: 2, gold: 400, braucht: { holz: 8, werkzeug: 5 }, unterhalt: 16, gruppe: 'waren', arbeit: { raus: 'erz', dauer: 14 }, gebiet: { feld: 'berg', radius: 3, voll: 5, wort: 'Berg' }, nurInsel: 1, epoche: 1 },
  schmiede: { name: 'Schmiede', sagt: 'Schmiedet aus Eisenerz und Holz Werkzeug.', b: 2, t: 2, gold: 350, braucht: { ziegel: 8, werkzeug: 3 }, unterhalt: 16, gruppe: 'waren', arbeit: { rein: { erz: 1, holz: 1 }, raus: 'werkzeug', dauer: 14 }, epoche: 1 },
  plantage: { name: 'Gewürzgarten', sagt: 'Wächst nur auf der Gewürzinsel.', b: 3, t: 2, gold: 420, braucht: { holz: 8, ziegel: 4, werkzeug: 4 }, unterhalt: 14, gruppe: 'waren', arbeit: { raus: 'gewuerz', dauer: 14 }, gebiet: { feld: 'gras', radius: 4.6, voll: 22, wort: 'freie Wiese' }, nurInsel: 2, epoche: 1 },
  theater: { name: 'Theater', sagt: 'Für alle Häuser im Umkreis.', b: 3, t: 3, gold: 900, braucht: { stein: 15, ziegel: 20, glas: 4 }, unterhalt: 34, gruppe: 'wohnen', umkreis: 13, epoche: 1, ab: { stufe: 3, leute: 1 } },
  speicher: { name: 'Speicherhaus', sagt: 'Platz für 30 mehr von jeder Ware. Karren laden auch hier ab.', b: 2, t: 2, gold: 160, braucht: { holz: 8, werkzeug: 2 }, unterhalt: 5, gruppe: 'waren', ab: { stufe: 1, leute: 1 }, epoche: -1 },
  brunnen: { name: 'Brunnen', sagt: 'Schön! Häuser ringsum zahlen etwas mehr.', b: 1, t: 1, gold: 60, braucht: { stein: 2 }, unterhalt: 1, gruppe: 'schoen', umkreis: 4, ohneWeg: true, ab: { stufe: 1, leute: 20 }, epoche: -1 },
  wachturm: { name: 'Wachturm', sagt: 'Spritzt Räuber nass und löscht Feuer in der Nähe. Am besten einer am Ufer und einer am Markt.', b: 1, t: 1, gold: 160, braucht: { holz: 8, stein: 4 }, unterhalt: 5, gruppe: 'wohnen', ohneWeg: true, ab: { stufe: 0, leute: 30 }, epoche: -2 },
  garten: { name: 'Blumengarten', sagt: 'Schön! Häuser ringsum zahlen etwas mehr.', b: 2, t: 2, gold: 90, unterhalt: 2, gruppe: 'schoen', umkreis: 5, ohneWeg: true, ab: { stufe: 0, leute: 24 }, epoche: -1 },
  leuchtturm: { name: 'Goldener Leuchtturm', sagt: 'Das Wunderwerk von 1500. Er wächst in fünf Bauabschnitten.', b: 3, t: 3, gold: 400, braucht: { holz: 15, stein: 15 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, ab: { stufe: 2, leute: 12 } },
  // --- Steinzeit und Antike ---
  jaeger: { name: 'Jägerhütte', sagt: 'Bringt Felle aus dem Wald. Braucht viele Bäume ringsum.', b: 2, t: 2, gold: 90, braucht: { holz: 4, werkzeug: 1 }, unterhalt: 5, gruppe: 'waren', arbeit: { raus: 'fell', dauer: 13 }, gebiet: { feld: 'wald', radius: 4.6, voll: 16, wort: 'Bäume' }, epoche: -2, bis: -1 },
  werkbank: { name: 'Steinschleifer', sagt: 'Macht aus Stein und Holz gutes Werkzeug.', b: 2, t: 2, gold: 140, braucht: { holz: 5, stein: 3 }, unterhalt: 8, gruppe: 'waren', arbeit: { rein: { stein: 1, holz: 1 }, raus: 'werkzeug', dauer: 16 }, epoche: -2, bis: -1 },
  toepferei: { name: 'Töpferei', sagt: 'Formt und brennt aus zwei Lehm einen Krug.', b: 2, t: 2, gold: 180, braucht: { holz: 6, stein: 4, werkzeug: 2 }, unterhalt: 9, gruppe: 'waren', arbeit: { rein: { lehm: 2 }, raus: 'krug', dauer: 13 }, epoche: -1, bis: -1 },
  olivenhain: { name: 'Olivenhain', sagt: 'Olivenbäume brauchen freie Wiese und viel Sonne.', b: 3, t: 2, gold: 190, braucht: { holz: 5, werkzeug: 2 }, unterhalt: 8, gruppe: 'waren', arbeit: { raus: 'oliven', dauer: 12 }, gebiet: { feld: 'gras', radius: 4.2, voll: 20, wort: 'freie Wiese' }, epoche: -1, bis: -1 },
  steinkreis: { name: 'Steinkreis', sagt: 'Das Wunderwerk der Steinzeit. Er zeigt, wann der längste Tag des Jahres ist.', b: 4, t: 4, gold: 0, braucht: { holz: 10, stein: 10 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, epoche: -2 },
  gaerten: { name: 'Hängende Gärten', sagt: 'Das Wunderwerk der Antike: ein Berg aus Terrassen, Bäumen und Wasserfällen.', b: 4, t: 3, gold: 350, braucht: { holz: 12, stein: 15 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, epoche: -1, ab: { stufe: 1, leute: 12 } },
  // --- Neue Rohstoffe und Betriebe: jedes Zeitalter bringt eine eigene Kette, und die nächste baut darauf auf ---
  sandgrube: { name: 'Sandgrube', sagt: 'Gräbt feinen Sand. Muss an den Strand.', b: 2, t: 2, gold: 180, braucht: { holz: 6, werkzeug: 3 }, unterhalt: 9, gruppe: 'waren', arbeit: { raus: 'sand', dauer: 11 }, gebiet: { feld: 'strand', radius: 4, voll: 10, wort: 'Strand' }, ufer: true, epoche: 1 },
  glashuette: { name: 'Glashütte', sagt: 'Schmilzt aus Sand und Holz funkelndes Glas.', b: 2, t: 2, gold: 340, braucht: { holz: 8, werkzeug: 5 }, unterhalt: 14, gruppe: 'waren', arbeit: { rein: { sand: 2, holz: 1 }, raus: 'glas', dauer: 14 }, epoche: 1 },
  station: { name: 'Poststation', sagt: 'Der Händler kommt öfter und nimmt doppelt so viel mit.', b: 3, t: 3, gold: 600, braucht: { holz: 18, werkzeug: 8 }, unterhalt: 20, gruppe: 'waren', einmal: true, epoche: 1 },
  kohlemine: { name: 'Kohlemine', sagt: 'Holt Kohle aus dem Berg.', b: 2, t: 2, gold: 420, braucht: { holz: 12, werkzeug: 5 }, unterhalt: 16, gruppe: 'waren', arbeit: { raus: 'kohle', dauer: 12 }, gebiet: { feld: 'berg', radius: 3, voll: 5, wort: 'Berg' }, nurInsel: 0, epoche: 2 },
  stahlwerk: { name: 'Stahlwerk', sagt: 'Kocht aus Kohle und Eisenerz harten Stahl.', b: 3, t: 2, gold: 700, braucht: { ziegel: 18, glas: 4, werkzeug: 6 }, unterhalt: 26, gruppe: 'waren', arbeit: { rein: { kohle: 1, erz: 1 }, raus: 'stahl', dauer: 15 }, epoche: 2 },
  kupfermine: { name: 'Kupfermine', sagt: 'Liegt auf der Eiseninsel am Berg.', b: 2, t: 2, gold: 600, braucht: { holz: 8, werkzeug: 6 }, unterhalt: 20, gruppe: 'waren', arbeit: { raus: 'kupfer', dauer: 13 }, gebiet: { feld: 'berg', radius: 3, voll: 5, wort: 'Berg' }, nurInsel: 1, epoche: 3 },
  technikwerk: { name: 'Technikwerk', sagt: 'Baut aus Kupfer und Kunststoff Computer und Roboter.', b: 3, t: 2, gold: 1000, braucht: { ziegel: 12, stahl: 10, glas: 6 }, unterhalt: 32, gruppe: 'waren', arbeit: { rein: { kupfer: 1, plastik: 1 }, raus: 'technik', dauer: 17 }, epoche: 3 },
  kristallmine: { name: 'Kristallmine', sagt: 'Leuchtende Kristalle, tief im Berg der Gewürzinsel.', b: 2, t: 2, gold: 900, braucht: { ziegel: 8, werkzeug: 8 }, unterhalt: 26, gruppe: 'waren', arbeit: { raus: 'kristall', dauer: 15 }, gebiet: { feld: 'berg', radius: 3, voll: 5, wort: 'Berg' }, nurInsel: 2, epoche: 4 },
  kraftwerk: { name: 'Sternenkraftwerk', sagt: 'Fängt mit Kristallen und Technik Sternenenergie ein und liefert Strom.', strom: 72, b: 3, t: 3, gold: 1800, braucht: { stahl: 16, technik: 12, glas: 10 }, unterhalt: 40, gruppe: 'waren', arbeit: { rein: { kristall: 1, technik: 1 }, raus: 'energie', dauer: 18 }, epoche: 4 },
  steinbruch: { name: 'Steinbruch', sagt: 'Schlägt Steine aus dem Berg. Er muss direkt daneben stehen.', b: 2, t: 2, gold: 120, braucht: { holz: 6, werkzeug: 2 }, unterhalt: 8, gruppe: 'waren', arbeit: { raus: 'stein', dauer: 11 }, gebiet: { feld: 'berg', radius: 3, voll: 5, wort: 'Berg' }, ab: { stufe: 1, leute: 1 }, epoche: -2, frueh: true },
  kakaogarten: { name: 'Kakaogarten', sagt: 'Kakaobäume wachsen nur im warmen Süden, auf der Gewürzinsel.', b: 3, t: 2, gold: 320, braucht: { holz: 8, werkzeug: 4 }, unterhalt: 12, gruppe: 'waren', arbeit: { raus: 'kakao', dauer: 12 }, gebiet: { feld: 'gras', radius: 4.6, voll: 22, wort: 'freie Wiese' }, nurInsel: 2, epoche: 1 },
  schokohaus: { name: 'Schokoladenküche', sagt: 'Rührt aus zwei Kakao eine Tafel Schokolade.', b: 2, t: 2, gold: 380, braucht: { ziegel: 8, glas: 4, werkzeug: 3 }, unterhalt: 15, gruppe: 'waren', arbeit: { rein: { kakao: 2 }, raus: 'schoko', dauer: 14 }, epoche: 1 },
  dampfwerk: { name: 'Kohlekraftwerk', sagt: 'Verbrennt Kohle und macht viel Strom. Leider auch Rauch: nicht neben Häuser stellen!', b: 3, t: 2, gold: 800, braucht: { stahl: 10, ziegel: 15 }, unterhalt: 22, gruppe: 'waren', arbeit: { rein: { kohle: 1 }, dauer: 22 }, strom: 50, schmutz: 7, epoche: 2 },
  oelpumpe: { name: 'Ölpumpe', sagt: 'Pumpt Öl aus dem Strand der Gewürzinsel.', b: 2, t: 2, gold: 650, braucht: { stahl: 6, werkzeug: 6 }, unterhalt: 20, gruppe: 'waren', arbeit: { raus: 'oel', dauer: 11 }, gebiet: { feld: 'strand', radius: 4, voll: 9, wort: 'Strand' }, ufer: true, nurInsel: 2, epoche: 3 },
  raffinerie: { name: 'Raffinerie', sagt: 'Kocht aus zwei Öl einen Kunststoff.', b: 3, t: 2, gold: 900, braucht: { stahl: 12, ziegel: 10 }, unterhalt: 28, gruppe: 'waren', arbeit: { rein: { oel: 2 }, raus: 'plastik', dauer: 13 }, epoche: 3 },
  windrad: { name: 'Windrad', sagt: 'Sauberer Strom. Braucht freie Wiese, damit der Wind weht.', b: 1, t: 1, gold: 380, braucht: { stahl: 6, kupfer: 3 }, unterhalt: 4, gruppe: 'waren', strom: 12, gebiet: { feld: 'gras', radius: 2.5, voll: 5, wort: 'freie Wiese' }, ohneWeg: true, epoche: 3 },
  solarpark: { name: 'Solarpark', sagt: 'Sauberer Strom aus der Sonne. Braucht nur Platz.', b: 3, t: 2, gold: 600, braucht: { glas: 12, kupfer: 6 }, unterhalt: 5, gruppe: 'waren', strom: 20, ohneWeg: true, epoche: 3 },
  sportpark: { name: 'Sportpark', sagt: 'Fußball, Laufbahn, Tribüne. Für alle Häuser im Umkreis.', b: 3, t: 3, gold: 1200, braucht: { ziegel: 15, stahl: 8, plastik: 8 }, unterhalt: 26, gruppe: 'wohnen', umkreis: 14, epoche: 3 },
  schloss: { name: 'Schloss', sagt: 'Das Wunderwerk von 1700, mit Turm, Freitreppe und Garten.', b: 4, t: 3, gold: 1000, braucht: { stein: 25, ziegel: 20 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, epoche: 1, ab: { stufe: 3, leute: 12 } },
  riesenrad: { name: 'Riesenrad', sagt: 'Das Wunderwerk von 1900. Mit Strom dreht es sich.', b: 4, t: 2, gold: 1600, braucht: { stahl: 15, ziegel: 20 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, epoche: 2, ab: { stufe: 3, leute: 60 } },
  fernsehturm: { name: 'Fernsehturm', sagt: 'Das Wunderwerk von heute. Oben gibt es ein Café, das sich dreht.', b: 3, t: 3, gold: 2400, braucht: { ziegel: 35, stahl: 15 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, epoche: 3 },
  sternenlift: { name: 'Sternenlift', sagt: 'Das letzte Wunderwerk: ein Aufzug bis in den Weltraum.', b: 3, t: 3, gold: 3500, braucht: { stahl: 25, technik: 12 }, unterhalt: 0, gruppe: 'schoen', einmal: true, wunder: true, epoche: 4 },
};
export const ARTEN = Object.keys(BAU) as Art[];
/** Was nach dem Fundament noch kommt. Liefern darf man in kleinen Teilen. */
export const WUNDER: Partial<Record<Art, readonly { gold: number; braucht: Lager }[]>> = {
  steinkreis: [{ gold: 0, braucht: { stein: 14, holz: 8 } }, { gold: 0, braucht: { stein: 14, fell: 6 } }, { gold: 0, braucht: { stein: 12, korn: 8 } }],
  gaerten: [{ gold: 250, braucht: { stein: 18, krug: 6 } }, { gold: 300, braucht: { holz: 14, krug: 8 } }, { gold: 400, braucht: { oliven: 12, stein: 14 } }],
  leuchtturm: [
    { gold: 250, braucht: { stein: 15, holz: 10 } }, { gold: 300, braucht: { ziegel: 12, werkzeug: 3 } },
    { gold: 350, braucht: { tuch: 8, ziegel: 8 } }, { gold: 450, braucht: { brot: 8, stein: 12 } }],
  schloss: [{ gold: 700, braucht: { stein: 25, glas: 10 } }, { gold: 900, braucht: { ziegel: 25, tuch: 12 } }, { gold: 1200, braucht: { schoko: 10, gewuerz: 10, glas: 10 } }],
  riesenrad: [{ gold: 1200, braucht: { stahl: 20, stein: 15 } }, { gold: 1500, braucht: { stahl: 15, glas: 20 } }, { gold: 1800, braucht: { schoko: 12, stahl: 10 } }],
  fernsehturm: [{ gold: 2000, braucht: { stahl: 20, stein: 25 } }, { gold: 2400, braucht: { plastik: 20, glas: 20 } }, { gold: 2800, braucht: { technik: 15, plastik: 10 } }],
  sternenlift: [{ gold: 3000, braucht: { stahl: 25, plastik: 20 } }, { gold: 3800, braucht: { kristall: 25, technik: 12 } }, { gold: 5000, braucht: { energie: 20, technik: 10 } }],
};

export type Bedarf = { ware: Ware; je: number } | { bau: Art };
/** Bewohner je Stufe. Jede Stufe will alles, was die vorigen wollten, und zwei Dinge mehr. `je` ist der Verbrauch je Kopf und Minute. */
export const STUFEN: readonly { name: string; einer: string; platz: number; steuer: number; bedarf: Bedarf[]; ausbau?: Lager; gold?: number; /** Vorher gibt es diese Leute noch nicht. */ epoche?: Epoche }[] = [
  { name: 'Siedler', einer: 'Hütte', platz: 4, steuer: 1.5, bedarf: [{ ware: 'fisch', je: 0.1 }, { bau: 'markt' }] },
  { name: 'Bürger', einer: 'Bürgerhaus', platz: 7, steuer: 1.75, bedarf: [{ ware: 'tuch', je: 0.035 }, { bau: 'kapelle' }], ausbau: { holz: 3, werkzeug: 1 }, gold: 20, epoche: -1 },
  { name: 'Händler', einer: 'Händlerhaus', platz: 11, steuer: 2.1, bedarf: [{ ware: 'brot', je: 0.045 }, { bau: 'schule' }], ausbau: { ziegel: 3, werkzeug: 1 }, gold: 50, epoche: 0 },
  { name: 'Kaufleute', einer: 'Kaufmannshaus', platz: 16, steuer: 2.6, bedarf: [{ ware: 'gewuerz', je: 0.03 }, { bau: 'theater' }], ausbau: { ziegel: 6, werkzeug: 1 }, gold: 100, epoche: 1 },
];
export const bedarfBis = (s: Stufe): Bedarf[] => STUFEN.slice(0, s + 1).flatMap((q) => q.bedarf);
/** Was ein Haus dieser Stufe und Zeit braucht. In der Steinzeit trägt man Felle statt Tuch. */
export const bedarfVon = (s: Stufe, zeit: Epoche): Bedarf[] => (zeit === STEINZEIT ? [...bedarfBis(s), { ware: 'fell', je: 0.03 }] : bedarfBis(s));
/** Aus welcher Zeit ein Haus dieser Stufe mindestens stammt: Ein Bürgerhaus aus Fellen gibt es nicht. */
export const stufeAb = (s: number): Epoche => (s >= 2 ? 0 : s === 1 ? ANTIKE : STEINZEIT);

/**
 * Sieben Zeitalter, jedes ein Kapitel. 1500 ist die Null: Steinzeit und Antike kamen später dazu und zählen rückwärts, so blieb jede alte Stadt gültig. Beim Sprung ändern sich Straßen, Wagen, Schiffe und Leute. Die Häuser bleiben stehen, wie sie sind:
 * Jedes trägt sein eigenes Zeitalter und wird einzeln aufgerüstet. So wächst eine Stadt aus allen Zeiten.
 */
export type Epoche = -2 | -1 | 0 | 1 | 2 | 3 | 4;
export const STEINZEIT = -2; export const ANTIKE = -1;
export const ZEITEN: readonly Epoche[] = [-2, -1, 0, 1, 2, 3, 4];
/** Sieben Werte, von der Steinzeit bis 2200. */
export const jeZeit = <T>(...v: readonly [T, T, T, T, T, T, T]): Record<Epoche, T> => Object.fromEntries(ZEITEN.map((e, i) => [e, v[i]!])) as Record<Epoche, T>;
export const EPOCHEN = jeZeit<{ jahr: string; name: string; sagt: string; neu: string; gold: number; braucht: Lager }>(
  { jahr: 'Steinzeit', name: 'Das erste Feuer', sagt: 'Hütten aus Holz und Fell, Einbäume und ein großes Feuer in der Mitte.', neu: 'Holz, Stein, Felle und das erste Korn', gold: 0, braucht: {} },
  { jahr: 'Antike', name: 'Die ersten Münzen', sagt: 'Weiße Säulen, rote Dächer, Olivenbäume und Straßen aus Stein.', neu: 'Tuch, Krüge, Oliven und Münzen', gold: 0, braucht: { holz: 20, stein: 10, fell: 8 } },
  { jahr: '1500', name: 'Ein Dorf am Meer', sagt: 'Fachwerk, Windmühlen und Handkarren.', neu: 'Ziegel, Brot und Schulen', gold: 200, braucht: { holz: 20, krug: 8 } },
  { jahr: '1700', name: 'Die Entdecker', sagt: 'Barockhäuser, Kutschen und Schiffe zu neuen Inseln.', neu: 'Glas, Eisen, Schokolade und Gewürze', gold: 400, braucht: { holz: 25, stein: 10 } },
  { jahr: '1900', name: 'Dampf und Strom', sagt: 'Schornsteine, Eisenbahn und das erste elektrische Licht.', neu: 'Kohle, Stahl und Strom', gold: 900, braucht: { ziegel: 20, glas: 10 } },
  { jahr: 'Heute', name: 'Die neue Welt', sagt: 'Glastürme, Windräder und Flugzeuge.', neu: 'Öl, Kunststoff, Technik, Wind und Sonne', gold: 1600, braucht: { ziegel: 25, stahl: 15 } },
  { jahr: '2200', name: 'Zu den Sternen', sagt: 'Runde Türme, Gärten in der Luft und Wagen, die schweben.', neu: 'Kristalle und Sternenenergie', gold: 2800, braucht: { technik: 10, plastik: 15 } },
);
/** Mehr Steuern je Zeitalter eines Hauses, mehr Tempo je Zeitalter eines Betriebs, schnellere Wagen für alle. */
export const ZEIT_STEUER = 0.12;
export const ZEIT_ARBEIT = 0.15;
export const EPOCHE_TEMPO = 0.12;
/** Was ein Schritt in dieses Zeitalter kostet: der neue Stoff der Zeit. Häuser brauchen eins davon, Betriebe zwei. */
export const NEUSTOFF = jeZeit<Ware>('holz', 'stein', 'holz', 'glas', 'stahl', 'plastik', 'kristall');
export function aufruestKosten(art: Art, stufe: number, von: number, bis: number): { gold: number; braucht: Lager } {
  const braucht: Lager = {};
  for (const e of ZEITEN) if (e > von && e <= bis) braucht[NEUSTOFF[e]] = (braucht[NEUSTOFF[e]] ?? 0) + (art === 'haus' ? 1 : 2);
  return { gold: Math.round((art === 'haus' ? 15 * (stufe + 1) : BAU[art].gold * 0.2) * (bis - von)), braucht };
}
/** Was in welchem Zeitalter gerade in Mode ist: Dafür zahlt der Händler am meisten. So lohnt sich mit jeder Zeit etwas Neues. */
export const GEFRAGT = jeZeit<readonly Ware[]>(['fell', 'bernstein'], ['krug', 'oliven', 'tuch'], ['tuch', 'brot'], ['glas', 'schoko', 'gewuerz'], ['stahl', 'schoko', 'werkzeug'], ['technik', 'plastik', 'stahl'], ['energie', 'kristall', 'technik']);
export const MODE = 1.3;
/** Womit man bezahlt: In der Steinzeit mit gar nichts, da wird getauscht. Dann Silbermünzen, Goldmünzen, dann Geldscheine, heute eine Kryptowährung (ausgedacht), später der ruhige Sterncoin. Gerechnet wird immer mit derselben Zahl. */
export type Geldart = 'hand' | 'silber' | 'gold' | 'schein' | 'coin' | 'sterncoin';
export const GELD = jeZeit<{ name: string; bild: Geldart }>({ name: 'Hände', bild: 'hand' }, { name: 'Silber', bild: 'silber' }, { name: 'Gold', bild: 'gold' }, { name: 'Gold', bild: 'gold' }, { name: 'Taler', bild: 'schein' }, { name: 'Hafencoins', bild: 'coin' }, { name: 'Sterncoins', bild: 'sterncoin' });
/** Gibt es schon Geld? In der Steinzeit kostet alles nur Baustoffe, niemand zahlt Steuern, und gezählt wird, wie viele Hände mit anpacken. */
export const gibtGeld = (e: Epoche) => e > STEINZEIT;
/** So viele Leute braucht ein Betrieb in der Steinzeit. */
export const HAENDE = 3;
/** Extrawunsch der Häuser, die mindestens so neu sind. Erfüllt gibt es mehr Steuern, sonst passiert nichts. */
export const WUNSCH_STEUER = 0.15;
type Wunsch = { ware: Ware; je: number } | { bau: Art } | 'strom';
export const WUENSCHE = jeZeit<readonly Wunsch[]>([{ ware: 'korn', je: 0.03 }], [{ ware: 'oliven', je: 0.03 }, { ware: 'krug', je: 0.012 }], [], [{ ware: 'schoko', je: 0.012 }], ['strom'], [{ bau: 'sportpark' }], [{ ware: 'energie', je: 0.004 }]);
/** Alle Wünsche eines Hauses aus dieser Zeit. Ab 1500 kommt mit jedem Zeitalter einer dazu, davor hat jedes nur seine eigenen: Niemand will heute noch Korn vom Feuer. */
export const wuenscheVon = (zeit: Epoche): readonly Wunsch[] => (zeit < 0 ? WUENSCHE[zeit] : ZEITEN.filter((e) => e >= 0 && e <= zeit).flatMap((e) => WUENSCHE[e]));
/** Strom, den ein aufgerüstetes Gebäude ab 1900 braucht. */
export const stromBedarf = (art: Art) => (BAU[art].strom || BAU[art].gruppe === 'schoen' ? 0 : 1);

/** Wie ein Gebäude je Zeitalter heißt. Was hier fehlt, hieß immer schon so. */
const NAMEN: Partial<Record<Art, readonly string[]>> = {
  kontor: ['Kontor', 'Handelshaus', 'Hafenamt', 'Containerhafen', 'Schwebehafen'], markt: ['Marktplatz', 'Markthalle', 'Glasmarkt', 'Supermarkt', 'Kuppelmarkt'],
  holz: ['Holzfäller', 'Sägemühle', 'Dampfsägewerk', 'Forstbetrieb', 'Baumschule'], fischer: ['Fischerhütte', 'Fischerhaus', 'Fischräucherei', 'Fischfabrik', 'Meeresfarm'],
  schaefer: ['Schäferei', 'Schafhof', 'Schafzucht', 'Bio-Schafhof', 'Wollkuppel'], weberei: ['Weberei', 'Tuchmanufaktur', 'Textilfabrik', 'Modewerk', 'Stoffdrucker'],
  kapelle: ['Kapelle', 'Barockkirche', 'Kirche', 'Neue Kirche', 'Haus der Stille'], lehmgrube: ['Lehmgrube', 'Lehmgrube', 'Lehmgrube', 'Tagebau', 'Grabroboter'],
  ziegelei: ['Ziegelei', 'Ziegelbrennerei', 'Ringofen', 'Baustoffwerk', 'Steindrucker'], hof: ['Kornhof', 'Gutshof', 'Bauernhof', 'Bauernhof', 'Kornkuppeln'],
  muehle: ['Windmühle', 'Windmühle', 'Dampfmühle', 'Großbäckerei', 'Brotwerk'], schule: ['Lateinschule', 'Schule', 'Schule', 'Schulzentrum', 'Sternenschule'],
  mine: ['Eisenmine', 'Eisenmine', 'Eisenzeche', 'Eisenbergwerk', 'Bohrstation'], schmiede: ['Schmiede', 'Schmiede', 'Werkzeugfabrik', 'Maschinenbau', 'Roboterwerk'],
  plantage: ['Gewürzgarten', 'Gewürzgarten', 'Gewürzfarm', 'Gewürzfarm', 'Gewürzkuppel'], theater: ['Rundtheater', 'Opernhaus', 'Oper', 'Konzerthaus', 'Klangkuppel'],
  speicher: ['Speicherhaus', 'Speicherhaus', 'Lagerhaus', 'Logistikhalle', 'Lagerkapsel'], garten: ['Blumengarten', 'Schlossgarten', 'Stadtpark', 'Stadtpark', 'Lichtgarten'],
  wachturm: ['Wachturm', 'Wasserbastion', 'Spritzenturm', 'Küstenwache', 'Blasenturm'],
  steinbruch: ['Steinbruch', 'Steinbruch', 'Steinbruch', 'Steinwerk', 'Steinfräse'], kakaogarten: ['Kakaogarten', 'Kakaogarten', 'Kakaofarm', 'Kakaofarm', 'Kakaokuppel'],
  schokohaus: ['Schokoladenküche', 'Schokoladenküche', 'Schokoladenfabrik', 'Schokoladenfabrik', 'Schokodrucker'],
  sandgrube: ['Sandgrube', 'Sandgrube', 'Sandgrube', 'Sandwerk', 'Sandsauger'], glashuette: ['Glashütte', 'Glashütte', 'Glasfabrik', 'Glaswerk', 'Glasdrucker'],
  station: ['Poststation', 'Poststation', 'Bahnhof', 'Flughafen', 'Raumhafen'],
};
const NAMEN_FRUEH: Partial<Record<Art, readonly [string, string]>> = {
  weg: ['Trampelpfad', 'Steinstraße'], haus: ['Hütte', 'Wohnhaus'], kontor: ['Bootsplatz', 'Hafen'], markt: ['Feuerplatz', 'Forum'], holz: ['Holzsammler', 'Holzfäller'], fischer: ['Pfahlbau', 'Fischerhaus'],
  steinbruch: ['Feuersteingrube', 'Marmorbruch'], hof: ['Kornfeld', 'Landgut'], wachturm: ['Ausguck', 'Wachturm'], jaeger: ['Jägerhütte', 'Jagdhaus'], werkbank: ['Steinschleifer', 'Bronzeschmied'],
  schaefer: ['Schäferei', 'Schäferei'], weberei: ['Weberei', 'Webstube'], kapelle: ['Tempel', 'Tempel'], lehmgrube: ['Lehmgrube', 'Lehmgrube'], speicher: ['Vorratshaus', 'Vorratshaus'], brunnen: ['Brunnen', 'Brunnen'], garten: ['Garten', 'Säulengarten'],
};
export const nameVon = (art: Art, e: Epoche) => (e < 0 ? NAMEN_FRUEH[art]?.[e === STEINZEIT ? 0 : 1] : NAMEN[art]?.[e]) ?? BAU[art].name;
/** Manches geht in der Steinzeit anders zu: keine Steuern, keine Karren, keine Straßen. */
const SAGT_URZEIT: Partial<Record<Art, string>> = {
  weg: 'Zieh mit dem Finger. Alles muss an einem Pfad liegen.', haus: 'Hier zieht eine Familie ein. Je mehr Leute, desto mehr Hände packen mit an.',
  markt: 'Hier treffen sich alle. Hütten im Umkreis brauchen ihn, und die Träger bringen Waren auch hierher.',
};
export const sagtVon = (art: Art, e: Epoche) => (e === STEINZEIT ? SAGT_URZEIT[art] : undefined) ?? BAU[art].sagt;
/** Wie ein Wohnhaus heißt und wer darin lebt. */
export const hausName = (stufe: number, zeit: Epoche) => (zeit === STEINZEIT ? 'Hütte' : zeit === ANTIKE ? ['Lehmhaus', 'Stadtvilla'][stufe] : null) ?? STUFEN[stufe]!.einer;
/** Zeitalter, in dem eine Ware erfunden wurde: Vorher taucht sie nirgends auf. Bernstein stellt niemand her, den spült das Meer an. */
const ERFUNDEN = Object.fromEntries(WAREN.map((k) => [k, k === 'bernstein' ? STEINZEIT : Math.min(4, ...ARTEN.filter((q) => BAU[q].arbeit?.raus === k).map((q) => BAU[q].epoche ?? 0))])) as Record<Ware, number>;
/** Danach fragt ab 1500 niemand mehr. Wer noch etwas davon hat, sieht es weiterhin im Lager. */
export const URWAREN: readonly Ware[] = ['fell', 'bernstein', 'krug', 'oliven'];
export const bekannteWaren = (e: Epoche) => WAREN.filter((k) => ERFUNDEN[k] <= e && (e < 0 || !URWAREN.includes(k)));
