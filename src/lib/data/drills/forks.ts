import type { Course } from '$lib/types';
import { forksL1Drills } from './forksL1';
import { forksL2Drills } from './forksL2';
import { forksL3Drills } from './forksL3';
import { forksL4Drills } from './forksL4';

export const forksCourse: Course = {
  id: "forks",
  title: "Forks",
  description: "Attack two pieces at once and win material. The most common tactic in chess — master the knight fork, queen fork, and every variation in between.",
  fen: "8/4k3/8/3N4/8/8/8/4K2r w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Knight Fork",
      description: "The classic knight fork. Knight attacks two pieces at once. Most common fork pattern at 800–1400 ELO.",
      drills: forksL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Pawn Fork",
      description: "Pawn advances and attacks two pieces simultaneously. Simple but missed constantly by club players.",
      drills: forksL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "The Royal Fork",
      description: "Knight forks king and queen simultaneously. Game-ending pattern.",
      drills: forksL3Drills
    },
    {
      id: "level-4",
      title: "Level 4",
      subtitle: "Advanced Fork ",
      description: "Messier positions, the fork is less obvious.",
      drills: forksL4Drills
    }
  ]
};
