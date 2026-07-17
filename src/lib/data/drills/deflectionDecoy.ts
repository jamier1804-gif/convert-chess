import type { Course } from '$lib/types';

export const deflectionDecoyCourse: Course = {
  id: "deflection-decoy",
  title: "Deflection & Decoy",
  description: "Force a key defender off its post or lure a piece to the wrong square. The foundation of combination play — learn to remove the guard.",
  fen: "5k2/5r2/5Q2/5R2/8/8/8/5K2 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 5, y: 0 },
    { role: 'bR', x: 5, y: 1 },
    { role: 'wQ', x: 5, y: 2 },
    { role: 'wR', x: 5, y: 3 },
    { role: 'wK', x: 5, y: 7 },
  ],
};
