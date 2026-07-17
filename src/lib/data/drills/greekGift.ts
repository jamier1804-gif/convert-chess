import type { Course } from '$lib/types';
import { greekGiftL1Drills } from './greekGiftL1';
import { greekGiftL2Drills } from './greekGiftL2';
import { greekGiftL3Drills } from './greekGiftL3';
import { greekGiftL4Drills } from './greekGiftL4';

export const greekGiftCourse: Course = {
  id: "greek-gift",
  title: "The Greek Gift",
  description: "The most feared attacking sacrifice in chess. Learn to tear open the kingside with a bishop sacrifice, then deliver a mating attack that has crashed games for over 500 years.",
  fen: "rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQq - 0 1",
  levels: [
    {
      id: "level-1",
      title: "Level 1",
      subtitle: "The Classic",
      description: "The standard Greek Gift: Bxh7+ Kxh7 Ng5+ with a queen coming to h5. Clean positions where the sacrifice clearly works.",
      drills: greekGiftL1Drills
    },
    {
      id: "level-2",
      title: "Level 2",
      subtitle: "When Black Declines",
      description: "Black doesn't take the bishop — Kh8 instead of Kxh7. Different defensive try, player must adapt the attack.",
      drills: greekGiftL2Drills
    },
    {
      id: "level-3",
      title: "Level 3",
      subtitle: "The Conditions",
      description: "Verify the sacrifice works — positions with a slight twist or extra defensive resource to overcome.",
      drills: greekGiftL3Drills
    },
    {
      id: "level-4",
      title: "Level 4",
      subtitle: "Find It In The Wild",
      description: "Spot the Greek Gift yourself. Messier positions.",
      drills: greekGiftL4Drills
    }
  ]
};
