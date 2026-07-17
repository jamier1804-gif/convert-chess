import type { Course } from '$lib/types';

export const windmillCourse: Course = {
  id: "windmill",
  title: "The Windmill",
  description: "A rook and bishop alternate between discovered check and direct check, systematically stripping the enemy position bare. One of the most spectacular tactical sequences in chess.",
  fen: "6k1/6p1/6R1/8/8/8/1B4K1/8 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 6, y: 0 },
    { role: 'bP', x: 6, y: 1 },
    { role: 'wR', x: 6, y: 2 },
    { role: 'wB', x: 1, y: 6 },
    { role: 'wK', x: 6, y: 7 },
  ],
};
