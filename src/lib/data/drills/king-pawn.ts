import type { Course } from '$lib/types';
import { kingPawnL1Drills } from '$lib/data/drills/kingPawnL1';
import { kingPawnL2Drills } from '$lib/data/drills/kingPawnL2';
import { kingPawnL4Drills } from '$lib/data/drills/kingPawnL4';
import { kingPawnL5Drills } from '$lib/data/drills/kingPawnL5';
import { proPracticeL1Drills } from '$lib/data/drills/proPracticeL1';

export const kingPawnCourse: Course = {
  id: "king-pawn",
  title: "King & Pawn",
  description: "The foundation of all endgames. Master opposition, triangulation, and promotion.",
  fen: "8/8/4k3/8/4P3/8/4K3/8 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "King Leads, Pawn Follows",
      description: "Key squares, promotion technique, and why your King must always go first.",
      drills: kingPawnL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Battle of Kings",
      description: "How to use opposition to push the enemy King out of your way.",
      drills: kingPawnL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "Outsmart the King",
      description: "Triangulation and zugzwang — make it their turn to move when they don't want to.",
      drills: kingPawnL4Drills
    },
    {
      id: "level-4",
      title: "Level 4",
      subtitle: "Pawn Brawls",
      description: "Breakthroughs, shouldering the enemy King, and the deadly outside passed pawn.",
      drills: kingPawnL5Drills
    },
    {
      id: 'kp-practice',
      title: 'Level 5',
      subtitle: 'Countdown',
      description: 'Test your pawn endgame kills with real-world positions against the clock.',
      drills: proPracticeL1Drills
    }
  ]
};