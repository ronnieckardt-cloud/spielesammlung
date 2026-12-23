import type { GameApi } from './types';
import { platzhalter } from '../games/platzhalter';
import { farbsortierer } from '../games/farbsortierer';
import { blockblitz } from '../games/blockblitz';
import { reihenfall } from '../games/reihenfall';
import { geisterjagd } from '../games/geisterjagd';
import { quiz } from '../games/quiz';
import { gehirnjogging } from '../games/gehirnjogging';
import { wortspiel } from '../games/wortspiel';
import { schlange } from '../games/schlange';
import { mergeup } from '../games/mergeup';
import { bubblepop } from '../games/bubblepop';
import { paare } from '../games/paare';
import { messerwurf } from '../games/messerwurf';
import { viererreihe } from '../games/viererreihe';
import { farbringe } from '../games/farbringe';
import { halbieren } from '../games/halbieren';
import { verbinden } from '../games/verbinden';
import { tempo } from '../games/tempo';
import { kistenschieben } from '../games/kistenschieben';
import { laufen } from '../games/laufen';
import { radfahren } from '../games/radfahren';
import { minigolf } from '../games/minigolf';
import { turmbau } from '../games/turmbau';
import { schatzsuche } from '../games/schatzsuche';
import { wortsuche } from '../games/wortsuche';
import { zahlenraetsel } from '../games/zahlenraetsel';
import { rhythmus } from '../games/rhythmus';
import { arena } from '../games/arena';

/**
 * Die einzige Liste aller Spiele. Ein neues Spiel wird hier eingetragen —
 * und sonst nirgends. Die Reihenfolge ist die Reihenfolge im Menü.
 */
export const spiele: readonly GameApi[] = [
  platzhalter,
  farbsortierer,
  blockblitz,
  reihenfall,
  geisterjagd,
  quiz,
  gehirnjogging,
  wortspiel,
  schlange,
  mergeup,
  bubblepop,
  paare,
  messerwurf,
  viererreihe,
  farbringe,
  halbieren,
  verbinden,
  tempo,
  kistenschieben,
  laufen,
  radfahren,
  minigolf,
  turmbau,
  schatzsuche,
  wortsuche,
  zahlenraetsel,
  rhythmus,
  arena,
];

export function spielFinden(id: string): GameApi | undefined {
  return spiele.find((spiel) => spiel.id === id);
}
