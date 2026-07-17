import type { Course } from '$lib/types';

export const overloadingCourse: Course = {
  id: "overloading",
  title: "Overloading",
  description: "Give one piece too many jobs and it fails at all of them. Learn to spot and exploit the defender that's stretched too thin.",
  fen: "r5k1/6p1/6Q1/r7/8/8/8/6K1 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 6, y: 0 },
    { role: 'bR', x: 0, y: 0 },
    { role: 'bP', x: 6, y: 1 },
    { role: 'wQ', x: 6, y: 2 },
    { role: 'bR', x: 0, y: 3 },
    { role: 'wK', x: 6, y: 7 },
  ],
};
