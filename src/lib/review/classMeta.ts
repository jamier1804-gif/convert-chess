// How each move class looks and reads, matching Chess.com's palette and icons.
import type { MoveClass } from './types';

export interface ClassMeta {
  label: string;
  color: string;
  blurb: string;
  /** White glyph drawn on a 24×24 grid, on top of a filled circle. */
  icon: string;
}

const text = (t: string, size: number) =>
  `<text x="12" y="12.8" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="900" fill="#fff" font-family="Nunito Variable, Arial, sans-serif">${t}</text>`;

export const CLASS_META: Record<MoveClass, ClassMeta> = {
  brilliant: { label: 'Brilliant', color: '#26c2a3', blurb: 'a sound sacrifice that pays off', icon: text('!!', 14) },
  best: { label: 'Best', color: '#81b64c', blurb: 'the engine’s top choice', icon: '<path fill="#fff" d="m12 4.2 2.4 5 5.5.7-4 3.8 1 5.4-4.9-2.7-4.9 2.7 1-5.4-4-3.8 5.5-.7Z"/>' },
  excellent: { label: 'Excellent', color: '#96bc4b', blurb: 'almost as good as the best move', icon: '<path fill="#fff" d="M5 11h3v8H5Zm4.5 8v-7.6L13 5c1.4 0 2.3 1.1 2.1 2.4L14.6 10H19a1.5 1.5 0 0 1 1.5 1.8l-1.2 6A2 2 0 0 1 17.4 19Z"/>' },
  good: { label: 'Good', color: '#97af8b', blurb: 'a fine move', icon: '<path d="m6.5 12.5 3.8 3.8 7.2-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' },
  book: { label: 'Book', color: '#a88865', blurb: 'a known opening move', icon: '<path fill="#fff" d="M12 7.2c-1.5-1.2-3.8-1.7-6.5-1.5v11c2.7-.2 5 .3 6.5 1.5 1.5-1.2 3.8-1.7 6.5-1.5v-11c-2.7-.2-5 .3-6.5 1.5Z"/><path d="M12 7.5v10" stroke="#a88865" stroke-width="1.2"/>' },
  inaccuracy: { label: 'Inaccuracy', color: '#f7c631', blurb: 'a small slip', icon: text('?!', 12) },
  mistake: { label: 'Mistake', color: '#ffa459', blurb: 'it hands over a real advantage', icon: text('?', 16) },
  blunder: { label: 'Blunder', color: '#fa412d', blurb: 'it throws the game away', icon: text('??', 13) },
  missedwin: { label: 'Missed Win', color: '#dbac16', blurb: 'you let a winning position slip', icon: '<rect x="6" y="10.4" width="12" height="3.2" rx="1.6" fill="#fff"/>' },
};

/** The class as an SVG fragment in a 100×100 square, for drawing on a board square's corner. */
export function boardBadge(cls: MoveClass): string {
  const m = CLASS_META[cls];
  return `<svg x="66" y="-6" width="38" height="38" viewBox="-1 -1 26 26"><circle cx="12" cy="12" r="12.5" fill="#fff"/><circle cx="12" cy="12" r="11" fill="${m.color}"/>${m.icon}</svg>`;
}
