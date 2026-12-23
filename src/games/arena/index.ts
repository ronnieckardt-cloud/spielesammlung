import type { GameApi } from '../../core/types';
import { ArenaBrawler } from './ArenaBrawler';
import { ArenaIcon } from './Icon';

/** Alles, was die Hülle von diesem Spiel sehen darf. Kein Level: Räume und Kräfte fallen in jedem Lauf anders. */
export const arena: GameApi = {
  id: 'arena',
  title: 'Arena Brawler',
  accent: '#c4e62e',
  Icon: ArenaIcon,
  iconVollflaechig: true,
  Component: ArenaBrawler,
};
