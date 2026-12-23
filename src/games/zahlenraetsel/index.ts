import type { GameApi } from '../../core/types';
import { ZahlenIcon } from './Icon';
import { PandaSudoku } from './PandaSudoku';

/** Alles, was die Hülle von diesem Spiel sehen darf. `duellFaehig` erst, wenn der Server das Spiel kennt. */
export const zahlenraetsel: GameApi = {
  id: 'zahlenraetsel',
  title: 'Panda Sudoku',
  accent: '#ae89fa',
  Icon: ZahlenIcon,
  iconVollflaechig: true,
  Component: PandaSudoku,
};
