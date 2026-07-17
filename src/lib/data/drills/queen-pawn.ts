import type { Course } from '$lib/types';
import { queenPawnL1Drills } from './queenPawnL1';
import { queenPawnL2Drills } from './queenPawnL2';
import { queenPawnL3Drills } from './queenPawnL3';
import { proPracticeL1Drills as proQueenPawnPracticeL1Drills } from './proQueenPawnPracticeL1';

export const queenVsPawnCourse: Course = {
  id: 'queen-vs-pawn',
  title: 'Queen Endgames',
  description: "Don't let a slippery pawn swindle you. Master the zig-zag technique and the critical exceptions.",
  fen: '8/k7/8/8/8/8/p7/5QK1 w - - 0 1', 
  levels: [
    {
      id: 'level-1',
      title: 'Basics',
      subtitle: 'Basics',
      description: 'Master foundation blockades and the "Winning Zones" that determine if a Rook pawn is a win or a draw.',
      drills: queenPawnL1Drills
    },
    {
      id: 'level-2',
      title: 'Bishop Pawn Side-Theory',
      subtitle: 'Bishop Pawn Side-Theory',
      description: 'The geometry of the Bishop pawn. Learn why the location of the defending King changes everything.',
      drills: queenPawnL2Drills
    },
    {
      id: 'level-3',
      title: 'Distance Mastery',
      subtitle: 'Distance Mastery',
      description: 'Avoid endgame swindles, master composed studies, and handle pawns that haven’t reached the 7th rank yet.',
      drills: queenPawnL3Drills
    },

    {
  id: 'queen-pawn-practice',
  title: 'Level 4',
  subtitle: 'Countdown',
  description: 'Test your Queen vs Pawn technique against the clock.',
  drills: proQueenPawnPracticeL1Drills
}
  ]
};