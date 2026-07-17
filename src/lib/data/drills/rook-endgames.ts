import type { Course } from '$lib/types';
import { rookEndgameL1Drills } from './rookEndgamesL1';
import { rookEndgameL2Drills } from './rookEndgamesL2';
import { rookEndgameL3Drills } from './rookEndgamesL3';
import { rookEndgameL4Drills } from './rookEndgamesL4';
import { proPracticeL1Drills as proRookPracticeL1Drills } from './proRookPracticeL1';

export const rookEndgamesCourse: Course = {
  id: 'rook-endgames',
  title: 'Rook Endgames',
  description: "The endgame you'll face most. Learn Lucena, Philidor, and how to defend the impossible.",
  fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
  levels: [
    {
      id: 'level-1',
      title: 'Level 1',
      subtitle: 'The Lucena Position',
      description: "The most important position in rook endgames. Learn how to build a bridge and march your King to victory when you're up a passed pawn.",
      drills: rookEndgameL1Drills
    },
    {
      id: 'level-2',
      title: 'Level 2',
      subtitle: 'The Philidor Position',
      description: "You're down a pawn and fighting for a draw. Master the 6th-rank wall, the short-side defense, and the back-rank mosquito checks.",
      drills: rookEndgameL2Drills
    },
    {
      id: 'level-3',
      title: 'Level 3',
      subtitle: 'The Rook Pawn Curse',
      description: 'Everything you learned breaks when the pawn reaches the edge. Learn the corner prison, the b-file lockdown, and the 4-file rule.',
      drills: rookEndgameL3Drills
    },
    {
      id: 'level-4',
      title: 'Level 4',
      subtitle: 'Frontal Attacks',
      description: "When the enemy Rook parks directly in front of your pawn, forget trading — march your King in and shoulder it out of the way.",
      drills: rookEndgameL4Drills
    },
    {
      id: 'rook-practice',
      title: 'Level 5',
      subtitle: 'Countdown',
      description: 'Test your rook endgame technique against the clock.',
      drills: proRookPracticeL1Drills
    },
  ]
};
