import type { Course } from '$lib/types';

export const operaMateCourse: Course = {
  id: "opera-mate",
  title: "Opera Mate",
  description: "A rook and bishop deliver checkmate down an open file while the king's own pawns seal its fate. One of the most elegant patterns in chess.",
  fen: "3Rk3/3p1pp1/4p3/8/3B4/8/8/4K3 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 4, y: 0 },
    { role: 'bP', x: 3, y: 1 },
    { role: 'bP', x: 5, y: 1 },
    { role: 'wR', x: 3, y: 0 },
    { role: 'wB', x: 3, y: 4 },
  ],
};
