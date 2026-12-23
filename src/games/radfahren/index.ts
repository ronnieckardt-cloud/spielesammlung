import type { GameApi } from '../../core/types';
import { FlowMtb } from './FlowMtb';
import { MtbIcon } from './Icon';

/**
 * Die Strecken sind nummeriert und für alle gleich, deshalb geht auch ein Duell.
 */
export const radfahren: GameApi = {
  id: 'radfahren',
  title: 'Flow MTB',
  accent: '#38d9a9',
  Icon: MtbIcon,
  iconVollflaechig: true,
  duellFaehig: true,
  Component: FlowMtb,
};
