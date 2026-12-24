import { naechster } from './pad';

/** Mit dem Controller durch Menüs: wandert von Knopf zu Knopf, ohne dass die Menüs selbst davon wissen. */
type Ziel = HTMLButtonElement | HTMLInputElement;
let gewaehlt: Ziel | null = null;
const RAHMEN = '3px solid #fff';
const ziele = (wurzel: HTMLElement): Ziel[] => {
  const feld = wurzel.querySelector<HTMLElement>('[data-pad="karte"]') ?? wurzel;
  return [...feld.querySelectorAll<Ziel>('button:not([disabled]), input[type="range"]')].filter((q) => { const k = q.getBoundingClientRect(); return k.width > 0 && getComputedStyle(q).visibility !== 'hidden'; });
};
export function padAbwaehlen(): void { if (gewaehlt) { gewaehlt.style.outline = ''; gewaehlt.style.outlineOffset = ''; gewaehlt = null; } }
function waehlen(q: Ziel): void {
  padAbwaehlen(); gewaehlt = q;
  // Weißer Rahmen mit dunklem Saum: auf hellen wie auf dunklen Knöpfen zu sehen.
  q.style.outline = RAHMEN; q.style.outlineOffset = '2px';
  q.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const haupt = (l: Ziel[]): Ziel | undefined => l.find((q) => q.dataset['haupt'] === 'ja') ?? l.find((q) => q.getAttribute('aria-label') !== 'Schließen') ?? l[0];
export function padSchritt(wurzel: HTMLElement, richtung: readonly [number, number]): void {
  const l = ziele(wurzel);
  if (gewaehlt && !l.includes(gewaehlt)) padAbwaehlen();
  if (gewaehlt instanceof HTMLInputElement && richtung[0]) {
    const q = gewaehlt; const [min, max] = [Number(q.min), Number(q.max)];
    // React hört nur auf Änderungen, die am eigenen Setzer vorbeigehen.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(q, String(Math.max(min, Math.min(max, Number(q.value) + (richtung[0] * (max - min)) / 10))));
    q.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (!gewaehlt) { const h = haupt(l); if (h) waehlen(h); return; }
  const kasten = l.map((q) => { const k = q.getBoundingClientRect(); return { x: k.left, y: k.top, b: k.width, h: k.height }; });
  const n = naechster(kasten, l.indexOf(gewaehlt), richtung);
  if (n >= 0) waehlen(l[n]!);
}
export function padDruck(wurzel: HTMLElement): void {
  const l = ziele(wurzel);
  const q = gewaehlt && l.includes(gewaehlt) ? gewaehlt : haupt(l);
  padAbwaehlen();
  if (q instanceof HTMLButtonElement) q.click();
}
export const padZurueck = (wurzel: HTMLElement): void => { const q = wurzel.querySelector<HTMLButtonElement>('button[aria-label="Schließen"], button[data-pad="zu"]'); padAbwaehlen(); q?.click(); };
