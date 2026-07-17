import type { Course } from '$lib/types';
import { smotheredMateL1Drills } from './smotheredMateL1';
import { smotheredMateL2Drills } from './smotheredMateL2';
import { smotheredMateL3Drills } from './smotheredMateL3';

export const smotheredMateCourse: Course = {
  id: "smothered-mate",
  title: "Smothered Mate",
  description: "The knight's most spectacular trick — a king trapped by its own pieces, finished off by a leap. Learn the pattern, master the queen sacrifice, then find it in the wild.",
  fen: "5r1k/6pp/8/3Q2N1/8/8/6R1/4K3 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Pattern",
      description: "Classic smothered mate. Knight delivers checkmate, king is trapped by its own pieces. Clean positions where the pattern is clear.",
      drills: smotheredMateL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Sacrifice",
      description: "Queen sacrifice to force the smothered mate. The full Philidor's Legacy sequence — queen sacrifices to lure the rook, then knight delivers mate.",
      drills: smotheredMateL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "Longer Sequences",
      description: "Messier positions, the pattern is less obvious.",
      drills: smotheredMateL3Drills
    }
  ]
};
