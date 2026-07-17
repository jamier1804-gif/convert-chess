import type { Course } from '$lib/types';

export const basicMatingNetsCourse: Course = {
  id: "basic-mating-nets",
  title: "Basic Mating Nets",
  description: "The first thing every chess player must learn. Force checkmate with King & Queen, then King & Rook — the fundamental endgame wins.",
  fen: "8/8/8/8/8/3k4/8/3KQ3 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 7, y: 0 },
    { role: 'wQ', x: 5, y: 1 },
    { role: 'wK', x: 5, y: 2 },
  ],
};
