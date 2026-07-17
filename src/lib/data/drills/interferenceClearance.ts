import type { Course } from '$lib/types';

export const interferenceClearanceCourse: Course = {
  id: "interference-clearance",
  title: "Interference & Clearance",
  description: "Block a key line to cut off a defender, or clear a square to unleash your own piece. Advanced tactical motifs that separate good players from great ones.",
  fen: "4k3/8/4r3/8/8/6B1/8/4Q1K1 w - - 0 1",
  levels: [],
  comingSoon: true,
  preview: [
    { role: 'bK', x: 4, y: 0 },
    { role: 'bR', x: 4, y: 2 },
    { role: 'wQ', x: 4, y: 7 },
    { role: 'wB', x: 6, y: 5 },
    { role: 'wK', x: 6, y: 7 },
  ],
};
