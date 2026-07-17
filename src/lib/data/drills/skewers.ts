import type { Course } from '$lib/types';

export const skewersCourse: Course = {
  id: "skewers",
  title: "Skewers",
  description: "The pin's dangerous cousin. Attack a high-value piece and win the one hiding behind it. Learn when to prefer a skewer over a simple capture.",
  fen: "k7/8/2r5/8/4B3/8/8/6K1 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 0, y: 0 },
    { role: 'bR', x: 2, y: 2 },
    { role: 'wB', x: 4, y: 4 },
    { role: 'wK', x: 6, y: 7 },
  ],
};
