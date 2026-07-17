import type { Course } from '$lib/types';

export const anastasiasMatesCourse: Course = {
  id: "anastasias-mate",
  title: "Anastasia's Mate",
  description: "A knight and rook team up to trap the king against the edge of the board while its own pawns block the escape. A stunning pattern from a 1903 novel.",
  fen: "6kp/6p1/5N2/8/7R/8/8/6K1 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 6, y: 0 },
    { role: 'bP', x: 7, y: 0 },
    { role: 'bP', x: 6, y: 1 },
    { role: 'wN', x: 5, y: 2 },
    { role: 'wR', x: 7, y: 4 },
  ],
};
