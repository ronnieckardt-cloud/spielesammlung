import type { GameApi } from '../../core/types';
import { SeekIcon } from './Icon';
import { WordSeek } from './WordSeek';

/** Alles, was die Hülle von diesem Spiel sehen darf. `duellFaehig` erst, wenn der Server das Spiel kennt. */
export const wortsuche: GameApi = {
  id: 'wortsuche',
  title: 'Word Seek',
  accent: '#ffe45c',
  Icon: SeekIcon,
  iconVollflaechig: true,
  Component: WordSeek,
};
