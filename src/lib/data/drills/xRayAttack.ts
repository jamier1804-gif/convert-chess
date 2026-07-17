import type { Course } from '$lib/types';

export const xRayAttackCourse: Course = {
  id: "x-ray-attack",
  title: "The X-Ray Attack",
  description: "A piece attacks through an enemy piece to hit a target behind it. Rooks, bishops, and queens become invisible lasers — learn to see through the board.",
  fen: "7k/8/7r/8/8/8/8/5K1R w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 7, y: 0 },
    { role: 'bR', x: 7, y: 2 },
    { role: 'wR', x: 7, y: 7 },
    { role: 'wK', x: 5, y: 7 },
  ],
};
