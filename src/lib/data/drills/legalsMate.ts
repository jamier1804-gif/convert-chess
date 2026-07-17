import type { Course } from '$lib/types';

export const legalsMateCourse: Course = {
  id: "legals-mate",
  title: "Légal's Mate",
  description: "Sacrifice your queen to deliver checkmate with two knights and a bishop. One of the oldest traps in chess — 300 years old and still lethal.",
  fen: "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 4",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 4, y: 0 },
    { role: 'bN', x: 2, y: 2 },
    { role: 'wN', x: 3, y: 2 },
    { role: 'wB', x: 2, y: 4 },
    { role: 'wN', x: 2, y: 5 },
  ],
};
