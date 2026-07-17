import type { Course } from '$lib/types';
import { bishopL1Drills } from '$lib/data/drills/bishopL1';
import { bishopL2Drills } from '$lib/data/drills/bishopL2';
import { bishopL3Drills } from '$lib/data/drills/bishopL3';
import { proPracticeL1Drills as proBishopPracticeL1Drills } from '$lib/data/drills/proBishopPracticeL1';

export const bishopEndgamesCourse: Course = {
  id: "bishop-endgames",
  title: "Bishop Endgames",
  description: "Same colour, opposite colour, double bishops. Master the diagonal and never misplay it again.",
  fen: "8/8/8/3k4/8/2B1B3/8/4K3 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "Bishops>Knights",
      description: "Learning why the Bishops are stronger than Knights in endgames, and how to use them to control key diagonals and outposts.",
      drills: bishopL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "General Theory & Complexity",
      description: "Chapters 9-20: Navigating 2-pawn majorities and complex minor piece coordination.",
      drills: bishopL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "Unbreakable Fortresses",
      description: "Chapters 21-25: How to set up and identify late-game fortresses that secure the draw.",
      drills: bishopL3Drills
    },

    {
  id: 'bishop-practice',
  title: 'Level 4',
  subtitle: 'Countdown',
  description: 'Test your bishop endgame technique against the clock.',
  drills: proBishopPracticeL1Drills
}
  ]
};