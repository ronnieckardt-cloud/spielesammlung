import type { GameApi } from '../../core/types';
import { FlowMtb } from './FlowMtb';
import { MtbIcon } from './Icon';

/**
 * Die Strecken sind nummeriert und für alle gleich, ein Duell wäre also möglich. Freigeschaltet ist es noch
 * nicht: Dafür muss erst der Server dieses Spiel als duellfähig kennen.
 */
export const radfahren: GameApi = {
  id: 'radfahren',
  title: 'Flow MTB',
  accent: '#38d9a9',
  Icon: MtbIcon,
  iconVollflaechig: true,
  Component: FlowMtb,
};
