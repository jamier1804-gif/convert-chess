import type { Course } from '$lib/types';
import { discoveredAttackL1Drills } from './discoveredAttackL1';
import { discoveredAttackL2Drills } from './discoveredAttackL2';
import { discoveredAttackL3Drills } from './discoveredAttackL3';
import { discoveredAttackL4Drills } from './discoveredAttackL4';
import { discoveredAttackL5Drills } from './discoveredAttackL5';

export const discoveredAttackCourse: Course = {
  id: "discovered-attack",
  title: "Discovered Attacks",
  description: "Move one piece, unleash another. Learn to use your own pieces as blockers — then pull them away at the perfect moment.",
  fen: "8/8/2p4k/R1B2q2/6p1/6P1/6KP/8 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Pattern",
      description: "Learn the core discovered attack and discovered check — where moving one piece reveals a devastating threat from another.",
      drills: discoveredAttackL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Double Attack",
      description: "The moving piece doesn't just step aside — it lands on an attacking square, creating two threats at once.",
      drills: discoveredAttackL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "Discovered Check",
      description: "The revealed piece gives check directly. The king must move while you execute the real plan.",
      drills: discoveredAttackL3Drills
    },
    {
      id: "level-4",
      title: "Level 4",
      subtitle: "Double Check",
      description: "Both pieces give check at once. The only legal response is a king move — the most forcing pattern in chess.",
      drills: discoveredAttackL4Drills
    },
    {
      id: "level-5",
      title: "Level 5",
      subtitle: "Harder Sequences",
      description: "These Disco's are harder to spot. Lets try find them.",
      drills: discoveredAttackL5Drills
    }
  ]
};
