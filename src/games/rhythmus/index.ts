import type { GameApi } from '../../core/types';
import { BeatParade } from './BeatParade';
import { RhythmusIcon } from './Icon';

/** Alles, was die Hülle von diesem Spiel sehen darf. Ein Level ist ein Lied, für alle dasselbe. */
export const rhythmus: GameApi = {
  id: 'rhythmus',
  title: 'Beat Parade',
  accent: '#ff5a55',
  Icon: RhythmusIcon,
  iconVollflaechig: true,
  duellFaehig: true,
  Component: BeatParade,
};
