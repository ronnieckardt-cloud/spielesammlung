import type { GameApi } from '../../core/types';
import { TurmbauIcon } from './Icon';
import { TowerStack } from './TowerStack';

/** Alles, was die Hülle von diesem Spiel sehen darf. Kein Level: Jede Runde ist derselbe Turm, nur kommt man weiter. */
export const turmbau: GameApi = {
  id: 'turmbau',
  title: 'Tower Stack',
  accent: '#8b98fb',
  Icon: TurmbauIcon,
  iconVollflaechig: true,
  Component: TowerStack,
};
