import type { Course } from '$lib/types';
import { pinsL1Drills } from './pinsL1';
import { pinsL2Drills } from './pinsL2';
import { pinsL3Drills } from './pinsL3';
import { pinsL4Drills } from './pinsL4';

export const pinsCourse: Course = {
  id: "pins",
  title: "Pins",
  description: "Freeze a piece in place by threatening something more valuable behind it. Understand absolute and relative pins — and how to exploit them mercilessly.",
  fen: "4k3/8/2n5/8/B7/8/8/4K3 w - - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Absolute Pin",
      description: "Piece is pinned to the king — it literally cannot move. The pinned piece is attacked and cannot defend itself.",
      drills: pinsL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "The Relative Pin",
      description: "Piece is pinned to a more valuable piece behind it. Player exploits the pin by attacking the pinned piece again.",
      drills: pinsL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "Breaking the Pin",
      description: "Multi-move sequences where the pin is created first then exploited. Win material from a pin you create.",
      drills: pinsL3Drills
    },
    {
      id: "level-4",
      title: "Level 4",
      subtitle: "Complex Pins",
      description: "Messier positions, pin is less obvious.",
      drills: pinsL4Drills
    }
  ]
};
