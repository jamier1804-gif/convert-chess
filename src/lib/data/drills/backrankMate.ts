import type { Course } from '$lib/types';
import { backrankMateL1Drills } from './backrankMateL1';
import { backrankMateL2Drills } from './backrankMateL2';
import { backrankMateL3Drills } from './backrankMateL3';

export const backrankMateCourse: Course = {
  id: "backrank-mate",
  title: "Backrank Mate",
  description: "The most common checkmating pattern at every level. Learn to exploit the unguarded back rank before your opponent does.",
  fen: "6k1/5ppp/4r3/8/8/8/5PPP/R5K1 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Pattern",
      description: "King trapped on the back rank, rook or queen delivers mate. Clean positions where the pattern is obvious.",
      drills: backrankMateL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Setup",
      description: "Player must first remove a defender or deflect a piece before delivering the backrank mate. 2-step combinations.",
      drills: backrankMateL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "More Complex Setups",
      description: "Messier positions, less obvious.",
      drills: backrankMateL3Drills
    }
  ]
};
