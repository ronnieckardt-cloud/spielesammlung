/** Die Fundorte. Alle acht Level ein neuer. `block`: Oberseite, Vorderseite, Lichtkante. */
export type Ort = { name: string; himmel: readonly [string, string, string]; fels: string; block: readonly [string, string, string]; boden: readonly [string, string]; licht: string };
const ORTE: readonly Ort[] = [
  { name: 'Alter Stollen', himmel: ['#5b3a24', '#33200f', '#140c06'], fels: '#24150a', block: ['#b9814d', '#7a4c27', '#e0ad76'], boden: ['#2f2015', '#38271a'], licht: '#ffc061' },
  { name: 'Eishöhle', himmel: ['#3b7fb8', '#1c4777', '#081a33'], fels: '#0d2a4d', block: ['#a9dcf2', '#5a9fc9', '#eafaff'], boden: ['#12304f', '#173a5e'], licht: '#8ff0ff' },
  { name: 'Dschungelruine', himmel: ['#3f7d4e', '#1d4a35', '#071d17'], fels: '#0b2b20', block: ['#8fb765', '#55773c', '#c3e08f'], boden: ['#17302a', '#1d3a32'], licht: '#c8ff8a' },
  { name: 'Vulkan', himmel: ['#8a2f22', '#45141a', '#16060c'], fels: '#260a10', block: ['#8d7d86', '#54454f', '#bdaeb5'], boden: ['#2c151a', '#371b20'], licht: '#ff7a3d' },
  { name: 'Kristallgrotte', himmel: ['#7440b8', '#3b1f75', '#120a2e'], fels: '#1d0f45', block: ['#b295e8', '#7153ad', '#ddcaff'], boden: ['#20143f', '#281a4d'], licht: '#e6a5ff' },
];
export const ortFuer = (level: number): Ort => ORTE[Math.floor((Math.max(1, level) - 1) / 8) % ORTE.length]!;
