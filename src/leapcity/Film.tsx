import { Vorspann } from '../shell/Vorspann';
import { textBei } from './film/schnitt';

/** Der Vorspann von LEAP CITY: Flo am Schreibtisch, seine Idee, dann Weimar. */
export const Film = (p: { geladen: number; fertig: boolean; ton: boolean; onEnde: (geschafft: boolean) => void }) => (
  <Vorspann {...p} datei="leapcity" beschreibung="Vorspann: Flo hat am Schreibtisch eine Idee und springt danach durch Weimar" textBei={textBei} titel={<>LEAP <span style={{ color: '#ffb648' }}>CITY</span></>} farbe="#ffb648" baut="Weimar wird gebaut" los="Los geht’s" />
);
