import type { Course } from '$lib/types';

export const underpromotionCourse: Course = {
  id: "underpromotion",
  title: "Underpromotion",
  description: "Sometimes promoting to a queen loses — and promoting to a knight wins. Master the rare but decisive moments when the unexpected promotion changes everything.",
  fen: "3r2k1/4P3/8/8/8/8/8/2K5 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 6, y: 0 },
    { role: 'bR', x: 3, y: 0 },
    { role: 'wP', x: 4, y: 1 },
    { role: 'wK', x: 2, y: 7 },
  ],
};
