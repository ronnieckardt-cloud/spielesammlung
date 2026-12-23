import type { GameApi } from '../../core/types';
import { GemDig } from './GemDig';
import { SchatzIcon } from './Icon';

/** Alles, was die Hülle von diesem Spiel sehen darf. `duellFaehig` erst, wenn der Server das Spiel kennt. */
export const schatzsuche: GameApi = {
  id: 'schatzsuche',
  title: 'Gem Dig',
  accent: '#dd8fff',
  Icon: SchatzIcon,
  iconVollflaechig: true,
  Component: GemDig,
};
