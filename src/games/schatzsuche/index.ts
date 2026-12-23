import type { GameApi } from '../../core/types';
import { GemDig } from './GemDig';
import { SchatzIcon } from './Icon';

/** Alles, was die Hülle von diesem Spiel sehen darf. */
export const schatzsuche: GameApi = {
  id: 'schatzsuche',
  title: 'Gem Dig',
  accent: '#dd8fff',
  Icon: SchatzIcon,
  iconVollflaechig: true,
  duellFaehig: true,
  Component: GemDig,
};
