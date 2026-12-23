import type { GameApi } from '../../core/types';
import { MiniGolfIcon } from './Icon';
import { MiniGolf } from './MiniGolf';

/**
 * Alles, was die Hülle von diesem Spiel sehen darf. Ein Level ist ein Platz mit sechs Bahnen, für alle derselbe.
 */
export const minigolf: GameApi = {
  id: 'minigolf',
  title: 'Mini Golf',
  accent: '#3eea52',
  Icon: MiniGolfIcon,
  iconVollflaechig: true,
  duellFaehig: true,
  Component: MiniGolf,
};
