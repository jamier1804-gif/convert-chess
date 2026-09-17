// Arcade "juice": floating +points / combo popups. Any game can call popScore()
// on a correct answer or a combo; a single <ScorePopups/> in the root layout
// renders them, centred over the chessboard. Purely visual — never changes
// score math (Countdown feeds a leaderboard, so its scoring must stay untouched).

import { writable } from 'svelte/store';

export interface Pop {
  id: number;
  text: string;
  color?: string;
  big?: boolean;
  x: number;  // viewport px — centre of the board (fallback: screen centre)
  y: number;
  dx: number; // horizontal jitter so stacked pops don't overlap
}

export const pops = writable<Pop[]>([]);
let counter = 0;

// Center pops over the board so they read as part of the game, not mid-screen.
function anchorCenter(): { x: number; y: number } {
  for (const sel of ['.board', '.board-square', 'cg-container', '.cg-wrap']) {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
}

export function popScore(text: string, opts: { color?: string; big?: boolean; ttl?: number } = {}): void {
  if (typeof window === 'undefined') return;
  const id = ++counter;
  const dx = Math.round((Math.random() - 0.5) * 90);
  const { x, y } = anchorCenter();
  pops.update((list) => [...list.slice(-8), { id, text, color: opts.color, big: opts.big, dx, x, y }]);
  setTimeout(() => pops.update((list) => list.filter((p) => p.id !== id)), opts.ttl ?? 950);
}
