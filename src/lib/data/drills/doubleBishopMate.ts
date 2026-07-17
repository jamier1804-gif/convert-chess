import type { Course } from '$lib/types';

export const doubleBishopMateCourse: Course = {
  id: "double-bishop-mate",
  title: "Double Bishop Mate",
  description: "Two bishops on adjacent diagonals create an impenetrable mating net. Master the coordination technique to corner the king and deliver this decisive blow.",
  fen: "k7/1BB5/8/2K5/8/8/8/8 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 0, y: 0 },
    { role: 'wB', x: 1, y: 1 },
    { role: 'wB', x: 2, y: 1 },
    { role: 'wK', x: 2, y: 3 },
  ],
};
