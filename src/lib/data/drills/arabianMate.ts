import type { Course } from '$lib/types';
import { arabianMateL1Drills } from './arabianMateL1';
import { arabianMateL2Drills } from './arabianMateL2';
import { arabianMateL3Drills } from './arabianMateL3';
import { arabianMateL4Drills } from './arabianMateL4';

export const arabianMateCourse: Course = {
  id: "arabian-mate",
  title: "Arabian Mate",
  description: "A knight and rook combine to trap the king in the corner. Learn this timeless pattern where two very different pieces work together perfectly.",
  fen: "7k/5N2/7R/8/8/8/8/6K1 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Pattern",
      description: "King in the corner, rook on the 7th rank, knight covers the escape squares. Recognise and execute the mate.",
      drills: arabianMateL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Setup",
      description: "One move to reposition the rook or knight, then the Arabian Mate lands.",
      drills: arabianMateL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "The Mating Net",
      description: "Longer sequences where you force the king into the corner before delivering the Arabian Mate.",
      drills: arabianMateL3Drills
    },
    {
      id: "level-4",
      title: "Level 4",
      subtitle: "Harder to Spot",
      description: "Messier positions, pattern less obvious. Spot the Arabian Mate yourself.",
      drills: arabianMateL4Drills
    }
  ]
};
