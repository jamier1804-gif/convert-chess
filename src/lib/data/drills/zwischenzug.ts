import type { Course } from '$lib/types';

export const zwischenzugCourse: Course = {
  id: "zwischenzug",
  title: "Zwischenzug",
  description: "The in-between move. Instead of recapturing, you play an unexpected intermediate move that completely changes the position. One of the hardest concepts to see — and to defend against.",
  fen: "4k3/8/2Q5/4r3/8/8/8/5RK1 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 4, y: 0 },
    { role: 'bR', x: 4, y: 3 },
    { role: 'wQ', x: 2, y: 2 },
    { role: 'wR', x: 5, y: 7 },
    { role: 'wK', x: 6, y: 7 },
  ],
};
