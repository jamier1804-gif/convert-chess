import type { Course } from '$lib/types';

export const bodensMateCourse: Course = {
  id: "bodens-mate",
  title: "Boden's Mate",
  description: "Two criss-crossing bishops deliver checkmate to a king caught in the open. Learn to see the tell-tale diagonal structure that makes this queen sacrifice possible.",
  fen: "2k5/1pp5/8/5B2/B7/8/8/6K1 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 2, y: 0 },
    { role: 'bP', x: 1, y: 1 },
    { role: 'bP', x: 3, y: 1 },
    { role: 'wB', x: 5, y: 3 },
    { role: 'wB', x: 0, y: 4 },
  ],
};
