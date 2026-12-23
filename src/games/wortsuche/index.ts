import type { GameApi } from '../../core/types';
import { SeekIcon } from './Icon';
import { WordSeek } from './WordSeek';

/** Alles, was die Hülle von diesem Spiel sehen darf. */
export const wortsuche: GameApi = {
  id: 'wortsuche',
  title: 'Word Seek',
  accent: '#ffe45c',
  Icon: SeekIcon,
  iconVollflaechig: true,
  duellFaehig: true,
  Component: WordSeek,
};
