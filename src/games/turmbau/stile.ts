/**
 * Die Baustile und der Himmel je Etappe. Beides wechselt gemeinsam: Man soll sehen, dass man weitergekommen ist.
 */
export type StilName = 'ziegel' | 'fachwerk' | 'glas' | 'eis' | 'gold' | 'neon' | 'bonbon';
export type Stil = { name: StilName; titel: string; toene: readonly string[]; sims: string; rau: number; metall: number };
export type Himmel = { oben: string; unten: string; nacht: number; licht: string; kraft: number };

export const STILE: readonly Stil[] = [
  { name: 'ziegel', titel: 'Backstein', toene: ['#e8835f', '#ea8c5c', '#ec965a', '#efa25a', '#f1ae5c'], sims: '#fff1dc', rau: 0.85, metall: 0 },
  { name: 'fachwerk', titel: 'Fachwerk', toene: ['#fff3d6', '#ffecc4', '#ffe5b4', '#ffdfa6', '#ffe5b4'], sims: '#8a4b2a', rau: 0.8, metall: 0 },
  { name: 'glas', titel: 'Glas', toene: ['#7fd6f5', '#74c8f4', '#6cb8f2', '#74c8f4', '#7fe0ee'], sims: '#f4fbff', rau: 0.12, metall: 0.25 },
  { name: 'eis', titel: 'Eis', toene: ['#e8fbff', '#d6f4ff', '#c4ecff', '#b8e2ff', '#c4ecff'], sims: '#ffffff', rau: 0.25, metall: 0 },
  { name: 'gold', titel: 'Gold', toene: ['#ffcf4a', '#ffc53a', '#ffba2c', '#ffc53a', '#ffd765'], sims: '#fff0b8', rau: 0.3, metall: 0.3 },
  { name: 'neon', titel: 'Neon', toene: ['#5b4bd6', '#6a45d8', '#7c40d8', '#8f3fd4', '#a03fca'], sims: '#2de2ff', rau: 0.4, metall: 0.2 },
  { name: 'bonbon', titel: 'Bonbon', toene: ['#ffc2dc', '#ffcad6', '#ffd6d0', '#ffe0cc', '#ffd2dc'], sims: '#ffffff', rau: 0.35, metall: 0 },
];

const HIMMEL: readonly Himmel[] = [
  { oben: '#2f8df0', unten: '#bfe8ff', nacht: 0, licht: '#fff2dc', kraft: 3 },
  { oben: '#1fa7d8', unten: '#d8f6f0', nacht: 0, licht: '#fff6e6', kraft: 3 },
  { oben: '#5a63d8', unten: '#ffc79a', nacht: 0.15, licht: '#ffd9ae', kraft: 2.9 },
  { oben: '#3b2f8f', unten: '#ff8f8a', nacht: 0.5, licht: '#ffc4b0', kraft: 2.7 },
  { oben: '#141a52', unten: '#5a4aa8', nacht: 0.85, licht: '#d8d4ff', kraft: 2.8 },
  { oben: '#070b26', unten: '#2a2170', nacht: 1, licht: '#cfd8ff', kraft: 2.7 },
  { oben: '#0a0a24', unten: '#7a2a78', nacht: 1, licht: '#ffd6f0', kraft: 2.8 },
  { oben: '#04121f', unten: '#0f6a68', nacht: 1, licht: '#d6fff4', kraft: 2.8 },
];

export const stilFuer = (etappe: number) => STILE[(etappe - 1) % STILE.length]!;
/** Nach der letzten Stufe bleibt es im Weltall, die drei letzten Farben wechseln sich ab. */
export const himmelFuer = (etappe: number) => (etappe <= HIMMEL.length ? HIMMEL[etappe - 1]! : HIMMEL[5 + ((etappe - 6) % 3)]!);
